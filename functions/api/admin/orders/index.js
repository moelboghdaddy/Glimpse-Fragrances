import { requireAdmin, ensureSchema, getSetting, parseIntSetting, readJson, json, fail } from '../../_lib.js';
import { dbAll, dbOne, parseOrder } from '../_util.js';
import { reserveStock, releaseStock } from '../../_stock.js';

export async function onRequestGet(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  const db = auth.db;

  try {
    await ensureSchema(db);
    const url = new URL(context.request.url);
    const status = String(url.searchParams.get('status') || '').trim();
    const q = String(url.searchParams.get('q') || '').trim();
    const limit = Math.min(200, Math.max(1, parseInt(url.searchParams.get('limit'), 10) || 50));
    const offset = Math.max(0, parseInt(url.searchParams.get('offset'), 10) || 0);

    const where = [];
    const binds = [];
    if (status && status !== 'all') {
      where.push('status = ?');
      binds.push(status);
    }
    if (q) {
      where.push('(LOWER(order_number) LIKE ? OR LOWER(customer_name) LIKE ? OR phone LIKE ?)');
      const like = `%${q.toLowerCase()}%`;
      binds.push(like, like, `%${q}%`);
    }
    const whereSql = where.length ? ' WHERE ' + where.join(' AND ') : '';

    const totalRow = await dbOne(db, `SELECT COUNT(*) AS c FROM orders${whereSql}`, binds);
    const rows = await dbAll(
      db,
      `SELECT * FROM orders${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
      [...binds, limit, offset]
    );

    const countsRows = await dbAll(
      db,
      'SELECT status, COUNT(*) AS c FROM orders GROUP BY status'
    );
    const counts = { all: 0, new: 0, confirmed: 0, shipped: 0, delivered: 0, cancelled: 0 };
    for (const row of countsRows) {
      counts[row.status] = Number(row.c) || 0;
      counts.all += Number(row.c) || 0;
    }

    const revenueRow = await dbOne(
      db,
      `SELECT COALESCE(SUM(total),0) AS revenue FROM orders${whereSql}${
        whereSql ? ' AND ' : ' WHERE '
      }status != 'cancelled'`,
      binds
    );

    return json({
      success: true,
      orders: rows.map(parseOrder),
      total: Number(totalRow && totalRow.c) || 0,
      counts,
      revenue: Number(revenueRow && revenueRow.revenue) || 0,
      limit,
      offset
    });
  } catch (err) {
    return fail(err.message || 'Could not load orders', 500);
  }
}

export async function onRequestPost(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  const db = auth.db;

  try {
    await ensureSchema(db);
    const body = await readJson(context.request);
    if (!body) return fail('Invalid JSON', 400);

    const customerName = String(body.customerName || '').trim().slice(0, 120);
    const phone = String(body.phone || '').trim().slice(0, 40);
    const altPhone = String(body.altPhone || '').trim().slice(0, 40);
    const address = String(body.address || '').trim().slice(0, 400);
    const notes = String(body.notes || '').trim().slice(0, 1000);
    const paymentMethod = String(body.paymentMethod || 'COD').trim().slice(0, 30);
    const status = ['new', 'confirmed', 'shipped', 'delivered'].includes(body.status) ? body.status : 'confirmed';

    if (!customerName || !phone || !address) {
      return fail('الاسم ورقم الهاتف والعنوان مطلوبين.', 400);
    }

    const rawItems = Array.isArray(body.items) ? body.items : [];
    const mergedLines = new Map();
    for (const i of rawItems) {
      const id = String(i && i.id || '').trim();
      if (!id) continue;
      const qty = Math.max(1, Math.min(99, parseInt(i.qty, 10) || 1));
      mergedLines.set(id, (mergedLines.get(id) || 0) + qty);
    }
    const lines = Array.from(mergedLines, ([id, qty]) => ({ id, qty }));
    if (!lines.length) return fail('اختر منتج واحد على الأقل.', 400);

    const placeholders = lines.map(() => '?').join(',');
    const rowsRes = await db.prepare(
      `SELECT id, name, price FROM products WHERE id IN (${placeholders})`
    ).bind(...lines.map(l => l.id)).all();
    const map = new Map((rowsRes.results || []).map(r => [r.id, r]));

    const items = [];
    for (const line of lines) {
      const prod = map.get(line.id);
      if (!prod) return fail('منتج غير موجود: ' + line.id, 404);
      items.push({ id: line.id, name: prod.name, price: Number(prod.price) || 0, qty: line.qty });
    }

    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const totalQty = items.reduce((s, i) => s + i.qty, 0);
    const shippingFee = parseIntSetting(await getSetting(db, 'shipping_fee'), 100);
    const freeMinQty = parseIntSetting(await getSetting(db, 'free_shipping_min_qty'), 2);
    const freeThreshold = parseIntSetting(await getSetting(db, 'free_shipping_threshold'), 0);
    const customShipping = body.shipping !== undefined && body.shipping !== '' ? Math.max(0, parseInt(body.shipping, 10) || 0) : null;
    const qualifiesFree = (freeMinQty > 0 && totalQty >= freeMinQty) || (freeThreshold > 0 && subtotal >= freeThreshold);
    const shipping = customShipping !== null ? customShipping : (qualifiesFree ? 0 : shippingFee);
    const discountAmount = Math.max(0, Math.min(subtotal, parseInt(body.discountAmount, 10) || 0));
    const total = Math.max(0, subtotal - discountAmount + shipping);

    const reservation = await reserveStock(db, lines);
    if (!reservation.ok) {
      return json({
        success: false,
        error: 'out_of_stock',
        message: 'المخزون غير كافي لإتمام الطلب.',
        outOfStock: reservation.outOfStock
      }, 409);
    }

    const orderNumber = 'GLM-' + Date.now().toString(36).slice(-6).toUpperCase() +
      Math.floor(Math.random() * 36).toString(36).toUpperCase();
    const now = new Date().toISOString();

    try {
      const inserted = await db.prepare(`INSERT INTO orders
        (order_number, customer_name, phone, alt_phone, address, items, subtotal, shipping,
         discount_code, discount_amount, total, payment_method, status, notes, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        RETURNING id`)
        .bind(
          orderNumber, customerName, phone, altPhone, address,
          JSON.stringify(items), subtotal, shipping, discountAmount ? 'MANUAL' : '',
          discountAmount, total, paymentMethod, status, notes, now, now
        ).first();
      const orderId = inserted && (inserted.id || inserted.ID);
      if (!orderId) throw new Error('Order insert failed');

      await db.batch(
        items.map(item => db.prepare(
          'INSERT INTO order_items (order_id, product_id, name, price, qty) VALUES (?, ?, ?, ?, ?)'
        ).bind(orderId, item.id, item.name, item.price, item.qty))
      );

      const created = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
      return json({ success: true, order: parseOrder(created) }, 201);
    } catch (err) {
      await releaseStock(db, lines);
      throw err;
    }
  } catch (err) {
    return fail(err.message || 'تعذر إنشاء الطلب.', 500);
  }
}
