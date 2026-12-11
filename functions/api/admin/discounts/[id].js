import { requireAdmin, ensureSchema, readJson, json, fail } from '../../_lib.js';
import { toInt } from '../_util.js';

function serializeDiscount(row) {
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

export async function onRequestPatch(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  const db = auth.db;

  try {
    await ensureSchema(db);
    const id = toInt(context.params.id, 0);
    const row = await db.prepare('SELECT * FROM discounts WHERE id = ?').bind(id).first();
    if (!row) return fail('Discount not found', 404);

    const body = await readJson(context.request);
    if (!body) return fail('Invalid JSON', 400);
    const pick = (key, fallback) => (body[key] === undefined ? fallback : body[key]);

    let code = String(pick('code', row.code)).trim().toUpperCase().replace(/\s+/g, '');
    if (!code) return fail('Discount code is required', 400);
    if (code.length > 40) return fail('Discount code is too long', 400);

    if (code !== row.code) {
      const clash = await db.prepare('SELECT id FROM discounts WHERE code = ? AND id != ?')
        .bind(code, id).first();
      if (clash) return fail('That discount code already exists', 409);
    }

    const type = pick('type', row.type) === 'fixed' ? 'fixed' : 'percent';
    const value = Math.max(0, toInt(pick('value', row.value), 0));
    if (value <= 0) return fail('Discount value must be greater than 0', 400);
    if (type === 'percent' && value > 100) return fail('Percentage cannot exceed 100', 400);

    const activeRaw = pick('active', row.active);
    const active = activeRaw === false || activeRaw === 0 ? 0 : 1;

    await db.prepare(`UPDATE discounts SET code = ?, type = ?, value = ?, min_subtotal = ?,
      usage_limit = ?, active = ?, expires_at = ? WHERE id = ?`)
      .bind(
        code,
        type,
        value,
        Math.max(0, toInt(pick('minSubtotal', row.min_subtotal), 0)),
        Math.max(0, toInt(pick('usageLimit', row.usage_limit), 0)),
        active,
        String(pick('expiresAt', row.expires_at || '')).slice(0, 40),
        id
      ).run();

    const updated = await db.prepare('SELECT * FROM discounts WHERE id = ?').bind(id).first();
    return json({ success: true, discount: serializeDiscount(updated) });
  } catch (err) {
    return fail(err.message || 'Could not update discount', 500);
  }
}

export async function onRequestDelete(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  const db = auth.db;

  try {
    await ensureSchema(db);
    const id = toInt(context.params.id, 0);
    const row = await db.prepare('SELECT id FROM discounts WHERE id = ?').bind(id).first();
    if (!row) return fail('Discount not found', 404);

    await db.prepare('DELETE FROM discounts WHERE id = ?').bind(id).run();
    return json({ success: true, deleted: id });
  } catch (err) {
    return fail(err.message || 'Could not delete discount', 500);
  }
}
