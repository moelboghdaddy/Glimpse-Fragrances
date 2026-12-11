import { requireAdmin, ensureSchema, readJson, json, fail } from '../../_lib.js';

export async function onRequestPost(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  const db = auth.db;

  try {
    await ensureSchema(db);
    const body = await readJson(context.request);
    const ids = body && Array.isArray(body.ids) ? body.ids.map(String) : [];
    if (!ids.length) return fail('No product order supplied', 400);

    const now = new Date().toISOString();
    await db.batch(ids.map((id, index) =>
      db.prepare('UPDATE products SET sort_order = ?, updated_at = ? WHERE id = ?')
        .bind(index + 1, now, id)
    ));

    return json({ success: true, ids });
  } catch (err) {
    return fail(err.message || 'Could not reorder products', 500);
  }
}
