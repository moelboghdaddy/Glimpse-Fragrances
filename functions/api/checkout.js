import {
  ensureSchema,
  getSetting,
  parseIntSetting,
  readJson,
  json,
  fail
} from './_lib.js';
import { reserveStock, releaseStock, getStockRows } from './_stock.js';

const CHAT_IDS = ['1064909679', '5862823421'];

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

function normalizeLines(data) {
  const totals = new Map();

  const add = (id, qty) => {
    const cleanId = String(id || '').trim();
    if (!cleanId) return;
    const cleanQty = Math.max(1, Math.min(99, parseInt(qty, 10) || 1));
    totals.set(cleanId, (totals.get(cleanId) || 0) + cleanQty);
  };

  if (Array.isArray(data.items)) {
    for (const item of data.items) {
      add(item && (item.id || item.productId), item && (item.quantity ?? item.qty));
    }
  }

  return Array.from(totals, ([id, qty]) => ({ id, qty }));
}

function remainingMap(rows) {
  const map = new Map();
  for (const row of rows) {
    map.set(row.id, Math.max(0, Number(row.stock_limit) - Number(row.sold)));
  }
  return map;
}

function discountAmountFor(discount, subtotal) {
  if (!discount || !Number(discount.active)) return 0;
  if (discount.expires_at && new Date(discount.expires_at).getTime() < Date.now()) return 0;
  if (subtotal < Number(discount.min_subtotal || 0)) return 0;
  if (Number(discount.usage_limit) > 0 && Number(discount.used_count) >= Number(discount.usage_limit)) return 0;
  const raw = discount.type === 'percent'
    ? Math.round((subtotal * Number(discount.value || 0)) / 100)
    : Number(discount.value || 0);
  return Math.max(0, Math.min(raw, subtotal));
}

async function sendTelegram(env, message) {
  const botToken = env.BOT_TOKEN;
  if (!botToken) {
    console.error('BOT_TOKEN is missing. Check the secret in Cloudflare.');
    return;
  }
  const results = await Promise.allSettled(
    CHAT_IDS.map(async (chatId) => {
      const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text: message, parse_mode: 'HTML' })
      });
      if (!res.ok) throw new Error(`Chat ${chatId}: ${res.status} ${await res.text()}`);
    })
  );
  results.forEach((result) => {
    if (result.status === 'rejected') console.error('Telegram error:', result.reason);
  });
}

function buildItemLines(items, remaining) {
  if (!items.length) return 'N/A';
  return items.map((item) => {
    const name = escapeHtml(item.name);
    if (remaining && remaining.has(item.id)) {
      return `• ${name} ×${item.qty} — ${remaining.get(item.id)} left`;
    }
    return `• ${name} ×${item.qty}`;
  }).join('\n');
}

function buildStockLines(rows) {
  return rows
    .filter((row) => Number(row.stock_limit) > 0)
    .map((row) => {
      const left = Math.max(0, Number(row.stock_limit) - Number(row.sold));
      return `• ${escapeHtml(row.name)} — ${left} left`;
    })
    .join('\n');
}

function orderMessage({ orderNumber, fullName, phone, secondaryPhone, address, items, rows, paymentMethod, subtotal, shipping, discountCode, discountAmount, total }) {
  const remaining = remainingMap(rows);
  const stockLines = buildStockLines(rows);
  return (
    `💵 <b>NEW ORDER: ${escapeHtml(orderNumber)}</b>\n\n` +
    `👤 <b>Customer:</b> ${escapeHtml(fullName)}\n` +
    `📞 <b>Phone:</b> ${escapeHtml(phone)}\n` +
    (secondaryPhone && secondaryPhone !== 'None provided' ? `📱 <b>Alt Phone:</b> ${escapeHtml(secondaryPhone)}\n` : '') +
    `📍 <b>Address:</b> ${escapeHtml(address)}\n\n` +
    `📦 <b>Items:</b>\n${buildItemLines(items, remaining)}` +
    `\n\n💰 <b>Subtotal:</b> ${escapeHtml(subtotal)} EGP` +
    `\n🚚 <b>Shipping:</b> ${shipping === 0 ? 'FREE (2+ bottles)' : escapeHtml(shipping) + ' EGP'}` +
    (discountCode ? `\n🏷️ <b>Discount:</b> ${escapeHtml(discountCode)} (−${escapeHtml(discountAmount)} EGP)` : '') +
    `\n💳 <b>Payment:</b> ${escapeHtml(paymentMethod)}` +
    `\n🧾 <b>Total:</b> ${escapeHtml(total)} EGP` +
    (stockLines ? `\n\n📊 <b>Stock left (after this order):</b>\n${stockLines}` : '')
  );
}

export async function onRequestPost(context) {
  const { env, request } = context;
  const data = await readJson(request);
  if (!data) return fail('Invalid JSON', 400);

  const {
    fullName,
    phone,
    secondaryPhone,
    address,
    paymentMethod,
    discountCode
  } = data;

  if (!fullName || !phone || !address) {
    return fail('Missing customer details', 400);
  }

  const lines = normalizeLines(data);
  if (!lines.length) return fail('Cart is empty', 400);

  let orderNumber = '';

  // No DB: still send the order to Telegram so a sale is never lost.
  if (!env.DB) {
    orderNumber = 'GLM-' + Date.now().toString(36).slice(-6).toUpperCase();
    await sendTelegram(env, orderMessage({
      orderNumber, fullName, phone, secondaryPhone, address, items: lines.map(l => ({ ...l, name: l.id })),
      rows: [], paymentMethod, subtotal: data.totalPrice || '', shipping: '', discountCode: '', discountAmount: 0,
      total: data.totalPrice || ''
    }));
    return json({ success: true, orderNumber });
  }

  try {
    await ensureSchema(env.DB);

    const ids = lines.map(l => l.id);
    const placeholders = ids.map(() => '?').join(',');
    const rowsResult = await env.DB.prepare(
      `SELECT id, name, price, stock_limit, sold, status FROM products WHERE id IN (${placeholders})`
    ).bind(...ids).all();

    const products = new Map((rowsResult.results || []).map(row => [row.id, row]));

    for (const line of lines) {
      const product = products.get(line.id);
      if (!product) return fail('unknown_product', 409, { item: line.id });
    }

    const items = lines.map(line => {
      const product = products.get(line.id);
      return {
        id: line.id,
        name: product.name,
        price: Number(product.price) || 0,
        qty: line.qty
      };
    });

    // Time-based order number with a uniqueness check.
    for (let attempt = 0; attempt < 8; attempt++) {
      const candidate = 'GLM-' + Date.now().toString(36).slice(-6).toUpperCase() +
        Math.floor(Math.random() * 36).toString(36).toUpperCase();
      const exists = await env.DB.prepare('SELECT id FROM orders WHERE order_number = ?')
        .bind(candidate).first();
      if (!exists) { orderNumber = candidate; break; }
    }
    if (!orderNumber) {
      orderNumber = 'GLM-' + crypto.randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase();
    }

    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const totalQty = items.reduce((sum, item) => sum + item.qty, 0);
    const shippingFee = parseIntSetting(await getSetting(env.DB, 'shipping_fee'), 100);
    const freeMinQty = parseIntSetting(await getSetting(env.DB, 'free_shipping_min_qty'), 2);
    const freeThreshold = parseIntSetting(await getSetting(env.DB, 'free_shipping_threshold'), 0);

    let discount = null;
    let appliedDiscount = 0;
    const cleanCode = String(discountCode || '').trim().toUpperCase();
    if (cleanCode) {
      discount = await env.DB.prepare(
        'SELECT * FROM discounts WHERE code = ? AND active = 1'
      ).bind(cleanCode).first();
      if (!discount) {
        return json({
          success: false,
          error: 'invalid_discount',
          message: 'That discount code is not valid.'
        }, 422);
      }
      appliedDiscount = discountAmountFor(discount, subtotal);
      if (!appliedDiscount) {
        return json({
          success: false,
          error: 'discount_not_applicable',
          message: 'That discount code cannot be used for this order.'
        }, 422);
      }
    }

    const qualifiesFreeShipping =
      (freeMinQty > 0 && totalQty >= freeMinQty) ||
      (freeThreshold > 0 && subtotal - appliedDiscount >= freeThreshold);
    const shipping = subtotal > 0 && !qualifiesFreeShipping
      ? shippingFee
      : 0;
    const total = Math.max(0, subtotal - appliedDiscount + shipping);

    const reservation = await reserveStock(env.DB, lines);
    if (!reservation.ok) {
      return json({
        success: false,
        error: 'out_of_stock',
        message: 'One or more items are no longer available.',
        outOfStock: reservation.outOfStock
      }, 409);
    }

    const now = new Date().toISOString();

    try {
      const inserted = await env.DB.prepare(`INSERT INTO orders
        (order_number, customer_name, phone, alt_phone, address, items, subtotal, shipping,
         discount_code, discount_amount, total, payment_method, status, notes, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', '', ?, ?)
        RETURNING id`)
        .bind(
          orderNumber, String(fullName).slice(0, 120), String(phone).slice(0, 40),
          String(secondaryPhone || '').slice(0, 40), String(address).slice(0, 400),
          JSON.stringify(items), subtotal, shipping, discount ? cleanCode : '',
          appliedDiscount, total, String(paymentMethod || 'COD').slice(0, 30), now, now
        ).first();

      const orderId = inserted && (inserted.id || inserted.ID);
      if (!orderId) throw new Error('Order insert failed');

      await env.DB.batch(
        items.map(item => env.DB.prepare(
          'INSERT INTO order_items (order_id, product_id, name, price, qty) VALUES (?, ?, ?, ?, ?)'
        ).bind(orderId, item.id, item.name, item.price, item.qty))
      );

      if (discount) {
        await env.DB.prepare(
          'UPDATE discounts SET used_count = used_count + 1 WHERE id = ?'
        ).bind(discount.id).run();
      }

      orderNumber = (inserted.order_number) || orderNumber;
    } catch (orderErr) {
      await releaseStock(env.DB, lines);
      throw orderErr;
    }

    const stockLeft = await getStockRows(env.DB);
    await sendTelegram(env, orderMessage({
      orderNumber, fullName, phone, secondaryPhone, address, items: items.map(i => ({ id: i.id, name: i.name, qty: i.qty })),
      rows: stockLeft, paymentMethod, subtotal, shipping, discountCode: discount ? cleanCode : '',
      discountAmount: appliedDiscount, total
    }));

    return json({
      success: true,
      orderNumber,
      subtotal,
      shipping,
      discount: appliedDiscount,
      total
    });
  } catch (err) {
    console.error('Checkout error:', err);
    // As a last resort, still surface the order to Telegram.
    try {
      await sendTelegram(env, orderMessage({
        orderNumber, fullName, phone, secondaryPhone, address,
        items: lines.map(l => ({ ...l, name: l.id })), rows: [],
        paymentMethod, subtotal: '', shipping: '', discountCode: '', discountAmount: 0,
        total: data.totalPrice || ''
      }));
    } catch (e) { /* ignore */ }
    return fail('Could not place order', 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}
