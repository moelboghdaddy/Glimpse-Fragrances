import { ensureSchema } from '../_lib.js';

export async function onRequestGet(context) {
  const { params, env } = context;
  if (!env.DB) return new Response('Unavailable', { status: 503 });

  try {
    await ensureSchema(env.DB);
    const row = await env.DB.prepare(
      'SELECT mime, data, size FROM media WHERE id = ?'
    ).bind(String(params.id || '')).first();

    if (!row || !row.data) return new Response('Not found', { status: 404 });

    /* D1 returns BLOB columns as a plain number array locally (and as an
       ArrayBuffer in some runtimes), so normalise to bytes before responding. */
    const data = row.data;
    let bytes;
    if (data instanceof ArrayBuffer) {
      bytes = new Uint8Array(data);
    } else if (ArrayBuffer.isView(data)) {
      bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    } else if (Array.isArray(data)) {
      bytes = Uint8Array.from(data);
    } else if (typeof data === 'string') {
      const binary = atob(data);
      bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    } else {
      return new Response('Not found', { status: 404 });
    }

    return new Response(bytes, {
      headers: {
        'Content-Type': row.mime || 'application/octet-stream',
        'Content-Length': String(bytes.byteLength),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  } catch (err) {
    return new Response('Error', { status: 500 });
  }
}
