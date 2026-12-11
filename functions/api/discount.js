import { ensureSchema, readJson, json, fail } from './_lib.js';

/*
 * Public discount check used by checkout to preview a code before submitting.
 * Returns the amount only — never usage counts or internal ids.
 */
export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.DB) return fail('Store unavailable', 503);

  try {
    await ensureSchema(env.DB);
    const body = await readJson(request);
    if (!body) return fail('Invalid JSON', 400);

    const code = String(body.code || '').trim().toUpperCase();
    const subtotal = Math.max(0, parseInt(body.subtotal, 10) || 0);
    if (!code) return fail('Enter a discount code', 400);

    const discount = await env.DB.prepare(
      'SELECT * FROM discounts WHERE code = ? AND active = 1'
    ).bind(code).first();

    if (!discount) return fail('That discount code is not valid.', 422);
    if (discount.expires_at && new Date(discount.expires_at).getTime() < Date.now()) {
      return fail('That discount code has expired.', 422);
    }
    if (Number(discount.usage_limit) > 0 && Number(discount.used_count) >= Number(discount.usage_limit)) {
      return fail('That discount code has been used up.', 422);
    }
    if (subtotal < Number(discount.min_subtotal || 0)) {
      return fail('This code needs a minimum order of ' + Number(discount.min_subtotal).toLocaleString('en-US') + ' EGP.', 422);
    }

    const amount = discount.type === 'percent'
      ? Math.round((subtotal * Number(discount.value || 0)) / 100)
      : Number(discount.value || 0);

    return json({
      success: true,
      code,
      type: discount.type,
      value: Number(discount.value) || 0,
      amount: Math.max(0, Math.min(amount, subtotal))
    });
  } catch (err) {
    return fail(err.message || 'Could not check discount', 500);
  }
}
