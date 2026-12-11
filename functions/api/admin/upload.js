import {
  requireAdmin,
  ensureSchema,
  base64ToBytes,
  readJson,
  json,
  fail
} from '../_lib.js';

const MAX_BYTES = 900 * 1024;
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];

export async function onRequestPost(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  const db = auth.db;

  try {
    await ensureSchema(db);
    const body = await readJson(context.request);
    if (!body || !body.data) return fail('No image supplied', 400);

    let base64 = String(body.data);
    let mime = String(body.mime || '').toLowerCase();

    const dataUrl = base64.match(/^data:([^;,]+);base64,(.+)$/);
    if (dataUrl) {
      mime = dataUrl[1].toLowerCase();
      base64 = dataUrl[2];
    }

    if (!ALLOWED_MIME.includes(mime)) {
      return fail('Unsupported image type. Use JPG, PNG, WEBP, GIF or AVIF.', 400);
    }

    let bytes;
    try {
      bytes = base64ToBytes(base64.replace(/\s+/g, ''));
    } catch (err) {
      return fail('Invalid image data', 400);
    }

    if (!bytes.length) return fail('Empty image', 400);
    if (bytes.length > MAX_BYTES) {
      return fail('Image is too large. Compress it below 900 KB.', 413);
    }

    const id = 'm_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
    const filename = String(body.filename || 'image').slice(0, 160);

    await db.prepare(
      'INSERT INTO media (id, filename, mime, size, data, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(
      id,
      filename,
      mime,
      bytes.length,
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      new Date().toISOString()
    ).run();

    return json({
      success: true,
      id,
      url: '/api/media/' + id,
      filename,
      mime,
      size: bytes.length
    }, 201);
  } catch (err) {
    return fail(err.message || 'Could not upload image', 500);
  }
}

export async function onRequestDelete(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;

  try {
    await ensureSchema(auth.db);
    const url = new URL(context.request.url);
    const id = String(url.searchParams.get('id') || '').trim();
    if (!id) return fail('No media id supplied', 400);
    await auth.db.prepare('DELETE FROM media WHERE id = ?').bind(id).run();
    return json({ success: true, deleted: id });
  } catch (err) {
    return fail(err.message || 'Could not delete image', 500);
  }
}
