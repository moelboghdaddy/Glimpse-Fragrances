import { clearSessionCookie } from '../_lib.js';

export async function onRequestPost() {
  return new Response(JSON.stringify({ success: true }), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'Set-Cookie': clearSessionCookie()
    }
  });
}
