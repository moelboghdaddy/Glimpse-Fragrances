import {
  requireAdmin,
  ensureSchema,
  serializeProduct,
  readJson,
  json,
  fail,
  parseJson
} from '../../_lib.js';
import { productFields } from '../_util.js';

function existingForFields(row) {
  return {
    name: row.name,
    price: row.price,
    old_price: row.old_price,
    badge: row.badge,
    size: row.size,
    inspired: row.inspired,
    inspired_image: row.inspired_image,
    hours_text: row.hours_text,
    images: parseJson(row.images, []),
    description: row.description,
    feels_like: parseJson(row.feels_like, []),
    when_to_use: parseJson(row.when_to_use, []),
    notes: parseJson(row.notes, {}),
    longevity: parseJson(row.longevity, {}),
    stock_limit: row.stock_limit,
    sold: row.sold,
    status: row.status,
    sort_order: row.sort_order
  };
}

export async function onRequestGet(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;

  try {
    await ensureSchema(auth.db);
    const row = await auth.db.prepare('SELECT * FROM products WHERE id = ?')
      .bind(String(context.params.id || '')).first();
    if (!row) return fail('Product not found', 404);
    return json({ success: true, product: serializeProduct(row, true) });
  } catch (err) {
    return fail(err.message || 'Could not load product', 500);
  }
}

export async function onRequestPatch(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  const db = auth.db;

  try {
    await ensureSchema(db);
    const id = String(context.params.id || '');
    const row = await db.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
    if (!row) return fail('Product not found', 404);

    const body = await readJson(context.request);
    if (!body) return fail('Invalid JSON', 400);

    const fields = productFields(body, existingForFields(row));
    const now = new Date().toISOString();

    await db.prepare(`UPDATE products SET
      name = ?, price = ?, old_price = ?, badge = ?, size = ?, inspired = ?,
      inspired_image = ?, hours_text = ?, images = ?, description = ?,
      feels_like = ?, when_to_use = ?, notes = ?, longevity = ?,
      stock_limit = ?, sold = ?, status = ?, sort_order = ?, updated_at = ?
      WHERE id = ?`)
      .bind(
        fields.name, fields.price, fields.old_price, fields.badge, fields.size, fields.inspired,
        fields.inspired_image, fields.hours_text, JSON.stringify(fields.images), fields.description,
        JSON.stringify(fields.feels_like), JSON.stringify(fields.when_to_use),
        JSON.stringify(fields.notes), JSON.stringify(fields.longevity),
        fields.stock_limit, fields.sold, fields.status, fields.sort_order, now, id
      ).run();

    const updated = await db.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
    return json({ success: true, product: serializeProduct(updated, true) });
  } catch (err) {
    return fail(err.message || 'Could not update product', 500);
  }
}

export async function onRequestDelete(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  const db = auth.db;

  try {
    await ensureSchema(db);
    const id = String(context.params.id || '');
    const row = await db.prepare('SELECT id FROM products WHERE id = ?').bind(id).first();
    if (!row) return fail('Product not found', 404);

    await db.prepare('DELETE FROM products WHERE id = ?').bind(id).run();
    return json({ success: true, deleted: id });
  } catch (err) {
    return fail(err.message || 'Could not delete product', 500);
  }
}
