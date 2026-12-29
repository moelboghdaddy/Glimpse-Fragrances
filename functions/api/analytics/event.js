import { ensureSchema, json, fail } from '../_lib.js';

const ALLOWED = [
  'PAGE_VIEW',
  'PRODUCT_VIEW',
  'ADD_TO_CART',
  'UPSELL_CLICK',
  'CHECKOUT_START',
  'PURCHASE_SUCCESS',
  'DWELL_TIME'
];

function trimmed(value, max) {
  return String(value == null ? '' : value).slice(0, max);
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.DB) return fail('Tracking unavailable', 503);

  try {
    await ensureSchema(env.DB);

    const raw = await request.text();
    let data = {};
    try { data = raw ? JSON.parse(raw) : {}; } catch (err) { data = {}; }

    const eventType = trimmed(data.eventType || data.event_type, 40).toUpperCase();
    const sessionId = trimmed(data.sessionId || data.session_id, 80);
    const page = trimmed(data.page, 400);

    if (!ALLOWED.includes(eventType) || !sessionId || !page) {
      return fail('Missing required fields', 400);
    }

    const metadata = data.metadata && typeof data.metadata === 'object' ? data.metadata : {};
    const dwell = Math.max(0, Math.min(86400, parseInt(data.dwellTime, 10) || 0));

    await env.DB.prepare(`INSERT INTO analytics_events
      (event_type, session_id, page, referrer, dwell_time, metadata, country, user_agent, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(
        eventType,
        sessionId,
        page,
        trimmed(data.referrer, 500),
        dwell,
        JSON.stringify(metadata).slice(0, 4000),
        trimmed((request.cf && request.cf.country) || '', 8),
        trimmed(request.headers.get('User-Agent'), 400),
        new Date().toISOString()
      ).run();

    return new Response(null, { status: 204 });
  } catch (err) {
    return fail(err.message || 'Tracking unavailable', 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}
