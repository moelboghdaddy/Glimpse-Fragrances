import {
  requireAdmin,
  ensureSchema,
  serializeProduct,
  readJson,
  json,
  fail
} from '../../_lib.js';
import { productFields, uniqueProductId, dbAll, dbOne } from '../_util.js';

export async function onRequestGet(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  const db = auth.db;

  try {
    await ensureSchema(db);
    const url = new URL(context.request.url);
    const status = url.searchParams.get('status') || 'all';
    const q = String(url.searchParams.get('q') || '').trim();

    const where = [];
    const binds = [];
    if (['active', 'draft', 'archived'].includes(status)) {
      where.push('status = ?');
      binds.push(status);
    }
    if (q) {
      where.push('(LOWER(name) LIKE ? OR LOWER(id) LIKE ? OR LOWER(inspired) LIKE ?)');
      const like = `%${q.toLowerCase()}%`;
      binds.push(like, like, like);
    }

    const rows = await dbAll(
      db,
      `SELECT * FROM products${where.length ? ' WHERE ' + where.join(' AND ') : ''}
       ORDER BY sort_order, name`,
      binds
    );

    return json({ success: true, products: rows.map(row => serializeProduct(row, true)) });
  } catch (err) {
    return fail(err.message || 'Could not load products', 500);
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

    const fields = productFields(body, null);
    const id = body.id ? await uniqueProductId(db, body.id) : await uniqueProductId(db, fields.name);

    const maxRow = await dbOne(db, 'SELECT COALESCE(MAX(sort_order),0) AS m FROM products');
    if (!body.sortOrder && !body.sort_order) {
      fields.sort_order = (Number(maxRow && maxRow.m) || 0) + 1;
    }

    const now = new Date().toISOString();
    await db.prepare(`INSERT INTO products (
      id, name, price, old_price, badge, size, inspired, inspired_image, hours_text,
      images, description, feels_like, when_to_use, notes, longevity,
      stock_limit, sold, status, sort_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(
        id, fields.name, fields.price, fields.old_price, fields.badge, fields.size,
        fields.inspired, fields.inspired_image, fields.hours_text,
        JSON.stringify(fields.images), fields.description,
        JSON.stringify(fields.feels_like), JSON.stringify(fields.when_to_use),
        JSON.stringify(fields.notes), JSON.stringify(fields.longevity),
        fields.stock_limit, fields.sold, fields.status, fields.sort_order, now, now
      ).run();

    const row = await db.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
    return json({ success: true, product: serializeProduct(row, true) }, 201);
  } catch (err) {
    return fail(err.message || 'Could not create product', 500);
  }
}
