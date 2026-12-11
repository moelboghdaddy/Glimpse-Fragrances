import {
  ensureSchema,
  parseCookies,
  verifySessionToken,
  SESSION_COOKIE,
  json,
  fail
} from '../_lib.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env.DB) return json({ success: true, authenticated: false });
  try {
    await ensureSchema(env.DB);
    const cookies = parseCookies(request);
    const session = await verifySessionToken(env.DB, cookies[SESSION_COOKIE]);
    return json({ success: true, authenticated: !!session, expires: session ? session.exp : null });
  } catch (err) {
    return fail(err.message || 'Session error', 500);
  }
}
