import { ensureSchema, getSetting, json, fail } from './_lib.js';

export async function onRequestGet(context) {
  const { env } = context;
  if (!env.DB) return fail('Store unavailable', 503);
  try {
    await ensureSchema(env.DB);
    const keys = [
      'store_name',
      'currency',
      'shipping_fee',
      'free_shipping_threshold',
      'instagram',
      'support_phone',
      'announcement'
    ];
    const out = {};
    for (const key of keys) out[key] = (await getSetting(env.DB, key)) || '';
    return json({ success: true, settings: out });
  } catch (err) {
    return fail(err.message || 'Store unavailable', 500);
  }
}
