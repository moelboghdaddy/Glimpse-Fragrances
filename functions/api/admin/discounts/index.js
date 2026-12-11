import { requireAdmin, ensureSchema, readJson, json, fail } from '../../_lib.js';
import { dbAll, toInt } from '../_util.js';

export function serializeDiscount(row) {
  if (!row) return null;
  const expires = row.expires_at || '';
  const expired = expires ? new Date(expires).getTime() < Date.now() : false;
  const exhausted = Number(row.usage_limit) > 0 && Number(row.used_count) >= Number(row.usage_limit);
  return {
    id: row.id,
    code: row.code,
    type: row.type,
    value: Number(row.value) || 0,
    minSubtotal: Number(row.min_subtotal) || 0,
    usageLimit: Number(row.usage_limit) || 0,
    usedCount: Number(row.used_count) || 0,
    active: !!Number(row.active),
    expiresAt: expires,
    createdAt: row.created_at,
    expired,
    exhausted,
    live: !!Number(row.active) && !expired && !exhausted
  };
}

export async function onRequestGet(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;

  try {
    await ensureSchema(auth.db);
    const rows = await dbAll(auth.db, 'SELECT * FROM discounts ORDER BY id DESC');
    return json({ success: true, discounts: rows.map(serializeDiscount) });
  } catch (err) {
    return fail(err.message || 'Could not load discounts', 500);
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

    const code = String(body.code || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!code) return fail('Discount code is required', 400);
    if (code.length > 40) return fail('Discount code is too long', 400);

    const type = body.type === 'fixed' ? 'fixed' : 'percent';
    const value = Math.max(0, toInt(body.value, 0));
    if (value <= 0) return fail('Discount value must be greater than 0', 400);
    if (type === 'percent' && value > 100) return fail('Percentage cannot exceed 100', 400);

    const existing = await db.prepare('SELECT id FROM discounts WHERE code = ?').bind(code).first();
    if (existing) return fail('That discount code already exists', 409);

    const now = new Date().toISOString();
    const result = await db.prepare(`INSERT INTO discounts
      (code, type, value, min_subtotal, usage_limit, used_count, active, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?) RETURNING id`)
      .bind(
        code,
        type,
        value,
        Math.max(0, toInt(body.minSubtotal, 0)),
        Math.max(0, toInt(body.usageLimit, 0)),
        body.active === false || body.active === 0 ? 0 : 1,
        String(body.expiresAt || '').slice(0, 40),
        now
      ).first();

    const row = await db.prepare('SELECT * FROM discounts WHERE id = ?')
      .bind(result && (result.id || result.ID)).first();
    return json({ success: true, discount: serializeDiscount(row) }, 201);
  } catch (err) {
    return fail(err.message || 'Could not create discount', 500);
  }
}
