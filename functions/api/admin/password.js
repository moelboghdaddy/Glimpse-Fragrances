import {
  requireAdmin,
  ensureSchema,
  getSetting,
  setSetting,
  hashPassword,
  verifyPassword,
  timingSafeEqual,
  createSessionToken,
  sessionCookie,
  readJson,
  json,
  fail
} from '../_lib.js';

export async function onRequestPost(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  const db = auth.db;

  try {
    await ensureSchema(db);
    const body = await readJson(context.request);
    if (!body) return fail('Invalid JSON', 400);

    const current = String(body.currentPassword || '');
    const next = String(body.newPassword || '');
    if (!current) return fail('Current password is required', 400);
    if (next.length < 8) return fail('New password must be at least 8 characters', 400);

    const stored = await getSetting(db, 'admin_password_hash');
    let ok = false;
    if (stored) ok = await verifyPassword(current, stored);
    else if (context.env.ADMIN_PASSWORD) ok = timingSafeEqual(current, String(context.env.ADMIN_PASSWORD));
    if (!ok) return fail('Current password is incorrect', 401);

    await setSetting(db, 'admin_password_hash', await hashPassword(next));
    await setSetting(db, 'session_secret', crypto.randomUUID() + crypto.randomUUID());

    const token = await createSessionToken(db);
    return new Response(JSON.stringify({ success: true }), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        'Set-Cookie': sessionCookie(token, new URL(context.request.url).protocol === 'https:')
      }
    });
  } catch (err) {
    return fail(err.message || 'Could not change password', 500);
  }
}
