import { requireAdmin, ensureSchema, getSetting, json, fail } from '../_lib.js';

const DAY = 86400000;

async function one(db, sql, binds = []) {
  const stmt = db.prepare(sql);
  return binds.length ? stmt.bind(...binds).first() : stmt.first();
}

async function all(db, sql, binds = []) {
  const stmt = db.prepare(sql);
  const res = binds.length ? await stmt.bind(...binds).all() : await stmt.all();
  return res.results || [];
}

function num(value) {
  return Number(value) || 0;
}

function pctChange(current, previous) {
  if (!previous) return current ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function cleanSource(rawRef) {
  const r = String(rawRef || '').trim();
  if (!r) return 'دخول مباشر (Direct)';
  try {
    const host = new URL(r).hostname.toLowerCase().replace(/^www\./, '');
    if (host.includes('instagram') || host === 'l.instagram.com') return 'Instagram';
    if (host.includes('facebook') || host.includes('fb.com') || host.includes('fb.me')) return 'Facebook';
    if (host.includes('tiktok')) return 'TikTok';
    if (host.includes('google')) return 'Google';
    if (host.includes('whatsapp') || host.includes('wa.me')) return 'WhatsApp';
    if (host.includes('glimpsefragrances.shop')) return 'تصفح داخلي';
    return host;
  } catch (e) {
    return r.slice(0, 40);
  }
}

function detectDevice(meta, ua) {
  const w = Number(meta && meta.viewportWidth) || 0;
  if (w > 0) {
    if (w < 640) return 'mobile';
    if (w < 1024) return 'tablet';
    return 'desktop';
  }
  const s = String(ua || '').toLowerCase();
  if (!s) return 'unknown';
  if (/ipad|tablet/.test(s)) return 'tablet';
  if (/mobile|iphone|android/.test(s)) return 'mobile';
  return 'desktop';
}

export async function onRequestGet(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  const db = auth.db;

  try {
    await ensureSchema(db);

    const url = new URL(context.request.url);
    const days = Math.min(3650, Math.max(0, parseInt(url.searchParams.get('days'), 10) || 30));
    const now = Date.now();
    const start = days > 0 ? new Date(now - days * DAY).toISOString() : '1970-01-01T00:00:00.000Z';
    const prevStart = days > 0 ? new Date(now - days * 2 * DAY).toISOString() : start;

    const orderTotals = await one(db,
      `SELECT COUNT(*) AS orders, COALESCE(SUM(total),0) AS revenue,
              COALESCE(SUM(discount_amount),0) AS discount,
              COALESCE(SUM(subtotal),0) AS subtotal,
              SUM(CASE WHEN shipping = 0 THEN 1 ELSE 0 END) AS free_shipping_orders
       FROM orders WHERE status != 'cancelled' AND created_at >= ?`, [start]);

    const prevTotals = await one(db,
      `SELECT COUNT(*) AS orders, COALESCE(SUM(total),0) AS revenue
       FROM orders WHERE status != 'cancelled' AND created_at >= ? AND created_at < ?`,
      [prevStart, start]);

    const unitsRow = await one(db,
      `SELECT COALESCE(SUM(oi.qty),0) AS units
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       WHERE o.status != 'cancelled' AND o.created_at >= ?`, [start]);

    const prevUnits = await one(db,
      `SELECT COALESCE(SUM(oi.qty),0) AS units
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       WHERE o.status != 'cancelled' AND o.created_at >= ? AND o.created_at < ?`,
      [prevStart, start]);

    const paymentRows = await all(db,
      `SELECT COALESCE(NULLIF(UPPER(payment_method), ''), 'COD') AS method,
              COUNT(*) AS orders, COALESCE(SUM(total),0) AS revenue
       FROM orders WHERE status != 'cancelled' AND created_at >= ?
       GROUP BY method ORDER BY orders DESC`, [start]);

    const sessionsRow = await one(db,
      `SELECT COUNT(DISTINCT session_id) AS sessions FROM analytics_events
       WHERE event_type = 'PAGE_VIEW' AND created_at >= ?`, [start]);
    const prevSessions = await one(db,
      `SELECT COUNT(DISTINCT session_id) AS sessions FROM analytics_events
       WHERE event_type = 'PAGE_VIEW' AND created_at >= ? AND created_at < ?`, [prevStart, start]);

    const viewsRow = await one(db,
      `SELECT COUNT(*) AS views FROM analytics_events
       WHERE event_type = 'PAGE_VIEW' AND created_at >= ?`, [start]);

    const bounceRow = await one(db,
      `SELECT COUNT(*) AS bounced FROM (
         SELECT session_id FROM analytics_events WHERE created_at >= ?
         GROUP BY session_id HAVING COUNT(*) = 1
       )`, [start]);

    const dwellRow = await one(db,
      `SELECT COALESCE(AVG(dwell_time),0) AS avg FROM analytics_events
       WHERE event_type = 'DWELL_TIME' AND dwell_time > 0 AND created_at >= ?`, [start]);

    const eventRows = await all(db,
      `SELECT event_type, COUNT(*) AS c, COUNT(DISTINCT session_id) AS sessions
       FROM analytics_events
       WHERE created_at >= ? GROUP BY event_type`, [start]);
    const events = {};
    const eventSessions = {};
    for (const row of eventRows) {
      events[row.event_type] = num(row.c);
      eventSessions[row.event_type] = num(row.sessions);
    }

    const customersRow = await one(db,
      "SELECT COUNT(DISTINCT phone) AS c FROM orders WHERE phone != ''");

    const revenueSeries = await all(db,
      `SELECT date(created_at) AS d, COALESCE(SUM(total),0) AS revenue, COUNT(*) AS orders
       FROM orders WHERE status != 'cancelled' AND created_at >= ?
       GROUP BY d ORDER BY d`, [start]);
    const viewSeries = await all(db,
      `SELECT date(created_at) AS d, COUNT(*) AS views,
              COUNT(DISTINCT session_id) AS sessions
       FROM analytics_events WHERE event_type = 'PAGE_VIEW' AND created_at >= ?
       GROUP BY d ORDER BY d`, [start]);

    const seriesMap = new Map();
    const span = days > 0 ? days : 30;
    for (let i = span - 1; i >= 0; i--) {
      const key = new Date(now - i * DAY).toISOString().slice(0, 10);
      seriesMap.set(key, { date: key, revenue: 0, orders: 0, views: 0, sessions: 0 });
    }
    for (const row of revenueSeries) {
      if (!seriesMap.has(row.d)) seriesMap.set(row.d, { date: row.d, revenue: 0, orders: 0, views: 0, sessions: 0 });
      const entry = seriesMap.get(row.d);
      entry.revenue = num(row.revenue);
      entry.orders = num(row.orders);
    }
    for (const row of viewSeries) {
      if (!seriesMap.has(row.d)) seriesMap.set(row.d, { date: row.d, revenue: 0, orders: 0, views: 0, sessions: 0 });
      const entry = seriesMap.get(row.d);
      entry.views = num(row.views);
      entry.sessions = num(row.sessions);
    }
    const series = Array.from(seriesMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    const topProducts = await all(db,
      `SELECT oi.product_id AS id, oi.name AS name, SUM(oi.qty) AS qty,
              SUM(oi.qty * oi.price) AS revenue
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       WHERE o.status != 'cancelled' AND o.created_at >= ?
       GROUP BY oi.product_id, oi.name ORDER BY revenue DESC, qty DESC LIMIT 12`, [start]);

    const topPages = await all(db,
      `SELECT page, COUNT(*) AS views, COUNT(DISTINCT session_id) AS visitors
       FROM analytics_events WHERE event_type = 'PAGE_VIEW' AND created_at >= ?
       GROUP BY page ORDER BY views DESC LIMIT 10`, [start]);

    const countries = await all(db,
      `SELECT country, COUNT(DISTINCT session_id) AS visitors
       FROM analytics_events WHERE event_type = 'PAGE_VIEW' AND created_at >= ? AND country != ''
       GROUP BY country ORDER BY visitors DESC LIMIT 8`, [start]);

    // Analyze PAGE_VIEW metadata for devices, clean referrers, and UTM campaigns
    const pvRows = await all(db,
      `SELECT session_id, referrer, metadata, user_agent FROM analytics_events
       WHERE event_type = 'PAGE_VIEW' AND created_at >= ? LIMIT 10000`, [start]);
    const devices = { mobile: 0, tablet: 0, desktop: 0, unknown: 0 };
    const refMap = new Map();
    const utmMap = new Map();

    for (const row of pvRows) {
      let meta = {};
      try { meta = JSON.parse(row.metadata || '{}'); } catch (err) {}
      const dev = detectDevice(meta, row.user_agent);
      devices[dev] = (devices[dev] || 0) + 1;

      const src = cleanSource(row.referrer);
      if (src !== 'تصفح داخلي') {
        if (!refMap.has(src)) refMap.set(src, { source: src, views: 0, sessions: new Set() });
        const refEntry = refMap.get(src);
        refEntry.views += 1;
        if (row.session_id) refEntry.sessions.add(row.session_id);
      }

      const utmSource = String(meta.utm_source || '').trim();
      const utmCampaign = String(meta.utm_campaign || '').trim();
      if (utmSource || utmCampaign) {
        const key = (utmSource || 'unknown') + ' · ' + (utmCampaign || 'عام');
        if (!utmMap.has(key)) utmMap.set(key, { campaign: key, views: 0, sessions: new Set() });
        const u = utmMap.get(key);
        u.views += 1;
        if (row.session_id) u.sessions.add(row.session_id);
      }
    }

    const referrers = Array.from(refMap.values())
      .map(r => ({ source: r.source, views: r.views, visitors: r.sessions.size }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 8);

    const campaigns = Array.from(utmMap.values())
      .map(u => ({ campaign: u.campaign, views: u.views, visitors: u.sessions.size }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 8);

    // Product engagement funnel: PRODUCT_VIEW + ADD_TO_CART + Sales per perfume
    const engRows = await all(db,
      `SELECT event_type, metadata FROM analytics_events
       WHERE event_type IN ('PRODUCT_VIEW', 'ADD_TO_CART') AND created_at >= ? LIMIT 10000`, [start]);
    const prodStatsMap = new Map();
    const ensureProdStat = (id, name) => {
      const k = String(id || name || 'unknown').toLowerCase();
      if (!prodStatsMap.has(k)) {
        prodStatsMap.set(k, { id: id || k, name: name || id || k, views: 0, addToCart: 0, qty: 0, revenue: 0 });
      }
      const entry = prodStatsMap.get(k);
      if (name && entry.name === entry.id) entry.name = name;
      return entry;
    };
    for (const row of engRows) {
      let meta = {};
      try { meta = JSON.parse(row.metadata || '{}'); } catch (e) {}
      if (!meta.id && !meta.name) continue;
      const entry = ensureProdStat(meta.id, meta.name);
      if (row.event_type === 'PRODUCT_VIEW') entry.views += 1;
      if (row.event_type === 'ADD_TO_CART') entry.addToCart += 1;
    }
    for (const p of topProducts) {
      const entry = ensureProdStat(p.id, p.name);
      entry.qty += num(p.qty);
      entry.revenue += num(p.revenue);
    }
    const productStats = Array.from(prodStatsMap.values())
      .sort((a, b) => (b.revenue - a.revenue) || (b.addToCart - a.addToCart) || (b.views - a.views))
      .slice(0, 10);

    // Live recent activity feed (latest 20 events)
    const rawRecent = await all(db,
      `SELECT event_type, page, metadata, country, user_agent, created_at
       FROM analytics_events ORDER BY id DESC LIMIT 20`);
    const recentActivity = rawRecent.map(row => {
      let meta = {};
      try { meta = JSON.parse(row.metadata || '{}'); } catch (e) {}
      return {
        eventType: row.event_type,
        page: row.page,
        detail: meta.name || meta.orderNumber || meta.title || '',
        device: detectDevice(meta, row.user_agent),
        country: row.country || '',
        createdAt: row.created_at
      };
    });

    const statusRows = await all(db,
      'SELECT status, COUNT(*) AS c FROM orders GROUP BY status');
    const statuses = { new: 0, confirmed: 0, shipped: 0, delivered: 0, cancelled: 0 };
    for (const row of statusRows) statuses[row.status] = num(row.c);

    // Fix: include active products with stock_limit <= 0 (Out of Stock) in alerts!
    const threshold = parseInt(await getSetting(db, 'low_stock_threshold'), 10) || 3;
    const lowStock = await all(db,
      `SELECT id, name, stock_limit, sold,
              CASE WHEN stock_limit > sold THEN stock_limit - sold ELSE 0 END AS remaining
       FROM products
       WHERE status = 'active' AND (stock_limit <= 0 OR stock_limit - sold <= ?)
       ORDER BY remaining ASC, name LIMIT 12`, [threshold]);

    const recentOrders = await all(db,
      `SELECT id, order_number, customer_name, phone, total, status, payment_method, created_at,
              items, discount_code, discount_amount, shipping, subtotal
       FROM orders ORDER BY id DESC LIMIT 8`);

    const orders = num(orderTotals.orders);
    const revenue = num(orderTotals.revenue);
    const units = num(unitsRow.units);
    const freeShipOrders = num(orderTotals.free_shipping_orders);
    const sessions = num(sessionsRow.sessions);
    const prevOrders = num(prevTotals.orders);
    const prevRevenue = num(prevTotals.revenue);
    const prevSessionCount = num(prevSessions.sessions);

    return json({
      success: true,
      range: { days, start },
      totals: {
        revenue,
        orders,
        aov: orders ? Math.round(revenue / orders) : 0,
        units,
        upt: orders ? Math.round((units / orders) * 100) / 100 : 0,
        discount: num(orderTotals.discount),
        customers: num(customersRow.c),
        freeShippingOrders: freeShipOrders,
        freeShippingRate: orders ? Math.round((freeShipOrders / orders) * 100) : 0
      },
      prev: {
        revenue: prevRevenue,
        orders: prevOrders,
        sessions: prevSessionCount
      },
      compare: {
        revenue: pctChange(revenue, prevRevenue),
        orders: pctChange(orders, prevOrders),
        aov: pctChange(orders ? revenue / orders : 0, prevOrders ? prevRevenue / prevOrders : 0),
        units: pctChange(units, num(prevUnits.units)),
        sessions: pctChange(sessions, prevSessionCount)
      },
      traffic: {
        sessions,
        views: num(viewsRow.views),
        visitors: sessions,
        bounceRate: sessions ? Math.round((num(bounceRow.bounced) / sessions) * 100) : 0,
        avgDwell: Math.round(num(dwellRow.avg)),
        productViews: events.PRODUCT_VIEW || 0,
        addToCart: events.ADD_TO_CART || 0,
        upsellClicks: events.UPSELL_CLICK || 0,
        checkoutStarts: events.CHECKOUT_START || 0,
        purchases: Math.max(events.PURCHASE_SUCCESS || 0, orders),
        conversion: sessions ? Math.round((orders / sessions) * 10000) / 100 : 0
      },
      events,
      series,
      topProducts,
      productStats,
      topPages,
      referrers,
      campaigns,
      paymentBreakdown: paymentRows.map(r => ({
        method: r.method,
        orders: num(r.orders),
        revenue: num(r.revenue)
      })),
      countries,
      devices,
      statuses,
      lowStock,
      recentActivity,
      recentOrders: recentOrders.map(o => ({
        ...o,
        items: (() => { try { return JSON.parse(o.items || '[]'); } catch (e) { return []; } })()
      }))
    });
  } catch (err) {
    return fail(err.message || 'Could not load analytics', 500);
  }
}
