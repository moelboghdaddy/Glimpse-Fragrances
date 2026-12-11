import {
  ensureSchema,
  getSetting,
  setSetting,
  hashPassword,
  verifyPassword,
  timingSafeEqual,
  createSessionToken,
  sessionCookie,
  clientIp,
  readJson,
  json,
  fail
} from '../_lib.js';

const MAX_FAILS = 5;
const BLOCK_MINUTES = 15;

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.DB) return fail('Database unavailable', 503);

  try {
    await ensureSchema(env.DB);
    const body = await readJson(request);
    const password = body && body.password;
    if (!password) return fail('Password required', 400);

    const ip = clientIp(request);
    const nowIso = new Date().toISOString();
    const attempt = await env.DB.prepare('SELECT * FROM admin_auth WHERE ip = ?').bind(ip).first();

    if (attempt && attempt.blocked_until && attempt.blocked_until > nowIso) {
      return fail('Too many attempts. Try again later.', 429);
    }

    let stored = await getSetting(env.DB, 'admin_password_hash');
    let ok = false;

    if (stored) {
      ok = await verifyPassword(password, stored);
    } else {
      const fallback = env.ADMIN_PASSWORD;
      if (!fallback) {
        return fail('Admin password is not configured. Set the ADMIN_PASSWORD secret.', 500);
      }
      ok = timingSafeEqual(String(password), String(fallback));
      if (ok) {
        stored = await hashPassword(password);
        await setSetting(env.DB, 'admin_password_hash', stored);
      }
    }

    if (!ok) {
      const fails = (attempt ? Number(attempt.fails) : 0) + 1;
      const blockedUntil = fails >= MAX_FAILS
        ? new Date(Date.now() + BLOCK_MINUTES * 60000).toISOString()
        : '';
      await env.DB.prepare(`INSERT INTO admin_auth (ip, fails, blocked_until, updated_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(ip) DO UPDATE SET fails = excluded.fails,
          blocked_until = excluded.blocked_until, updated_at = excluded.updated_at`)
        .bind(ip, fails, blockedUntil, nowIso).run();
      return fail('Incorrect password', 401);
    }

    await env.DB.prepare('DELETE FROM admin_auth WHERE ip = ?').bind(ip).run();

    const token = await createSessionToken(env.DB);
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        'Set-Cookie': sessionCookie(token, new URL(request.url).protocol === 'https:')
      }
    });
  } catch (err) {
    return fail(err.message || 'Login failed', 500);
  }
}
