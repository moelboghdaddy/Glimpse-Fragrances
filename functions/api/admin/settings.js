import {
  DEFAULT_SETTINGS,
  requireAdmin,
  ensureSchema,
  getSettings,
  setSetting,
  readJson,
  json,
  fail
} from '../_lib.js';

const SECRET_KEYS = new Set(['admin_password_hash', 'session_secret']);
const ALLOWED = new Set([
  'store_name',
  'store_email',
  'support_phone',
  'instagram',
  'instapay_address',
  'announcement',
  'currency',
  'shipping_fee',
  'free_shipping_min_qty',
  'free_shipping_threshold',
  'low_stock_threshold'
]);

export async function onRequestGet(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;

  try {
    await ensureSchema(auth.db);
    const all = await getSettings(auth.db);
    const settings = { ...DEFAULT_SETTINGS };
    for (const [key, value] of Object.entries(all)) {
      if (SECRET_KEYS.has(key) || key === 'schema_version') continue;
      settings[key] = value;
    }
    return json({ success: true, settings });
  } catch (err) {
    return fail(err.message || 'Could not load settings', 500);
  }
}

export async function onRequestPut(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  const db = auth.db;

  try {
    await ensureSchema(db);
    const body = await readJson(context.request);
    if (!body || typeof body !== 'object') return fail('Invalid JSON', 400);

    for (const [key, value] of Object.entries(body)) {
      if (!ALLOWED.has(key)) continue;
      await setSetting(db, key, String(value == null ? '' : value).slice(0, 500));
    }

    return json({ success: true });
  } catch (err) {
    return fail(err.message || 'Could not save settings', 500);
  }
}
