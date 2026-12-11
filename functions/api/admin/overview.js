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
              COALESCE(SUM(subtotal),0) AS subtotal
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
      `SELECT event_type, COUNT(*) AS c FROM analytics_events
       WHERE created_at >= ? GROUP BY event_type`, [start]);
    const events = {};
    for (const row of eventRows) events[row.event_type] = num(row.c);

    const customersRow = await one(db,
      'SELECT COUNT(DISTINCT phone) AS c FROM orders WHERE phone != \'\'');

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
       GROUP BY oi.product_id, oi.name ORDER BY revenue DESC, qty DESC LIMIT 8`, [start]);

    const topPages = await all(db,
      `SELECT page, COUNT(*) AS views, COUNT(DISTINCT session_id) AS visitors
       FROM analytics_events WHERE event_type = 'PAGE_VIEW' AND created_at >= ?
       GROUP BY page ORDER BY views DESC LIMIT 10`, [start]);

    const referrers = await all(db,
      `SELECT CASE WHEN referrer = '' THEN 'Direct' ELSE referrer END AS source,
              COUNT(*) AS views, COUNT(DISTINCT session_id) AS visitors
       FROM analytics_events WHERE event_type = 'PAGE_VIEW' AND created_at >= ?
       GROUP BY source ORDER BY views DESC LIMIT 8`, [start]);

    const countries = await all(db,
      `SELECT country, COUNT(DISTINCT session_id) AS visitors
       FROM analytics_events WHERE event_type = 'PAGE_VIEW' AND created_at >= ? AND country != ''
       GROUP BY country ORDER BY visitors DESC LIMIT 8`, [start]);

    const metaRows = await all(db,
      `SELECT metadata FROM analytics_events
       WHERE event_type = 'PAGE_VIEW' AND created_at >= ? LIMIT 10000`, [start]);
    const devices = { mobile: 0, tablet: 0, desktop: 0, unknown: 0 };
    for (const row of metaRows) {
      let width = 0;
      try {
        const meta = JSON.parse(row.metadata || '{}');
        width = Number(meta.viewportWidth) || 0;
      } catch (err) { /* ignore */ }
      if (!width) devices.unknown += 1;
      else if (width < 640) devices.mobile += 1;
      else if (width < 1024) devices.tablet += 1;
      else devices.desktop += 1;
    }

    const statusRows = await all(db,
      'SELECT status, COUNT(*) AS c FROM orders GROUP BY status');
    const statuses = { new: 0, confirmed: 0, shipped: 0, delivered: 0, cancelled: 0 };
    for (const row of statusRows) statuses[row.status] = num(row.c);

    const threshold = parseInt(await getSetting(db, 'low_stock_threshold'), 10) || 3;
    const lowStock = await all(db,
      `SELECT id, name, stock_limit, sold,
              CASE WHEN stock_limit > sold THEN stock_limit - sold ELSE 0 END AS remaining
       FROM products
       WHERE status = 'active' AND stock_limit > 0 AND stock_limit - sold <= ?
       ORDER BY remaining ASC, name LIMIT 12`, [threshold]);

    const recentOrders = await all(db,
      `SELECT id, order_number, customer_name, phone, total, status, payment_method, created_at,
              items, discount_code, discount_amount, shipping, subtotal
       FROM orders ORDER BY id DESC LIMIT 8`);

    const orders = num(orderTotals.orders);
    const revenue = num(orderTotals.revenue);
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
        units: num(unitsRow.units),
        discount: num(orderTotals.discount),
        customers: num(customersRow.c)
      },
      compare: {
        revenue: pctChange(revenue, prevRevenue),
        orders: pctChange(orders, prevOrders),
        aov: pctChange(orders ? revenue / orders : 0, prevOrders ? prevRevenue / prevOrders : 0),
        units: pctChange(num(unitsRow.units), num(prevUnits.units)),
        sessions: pctChange(sessions, prevSessionCount)
      },
      traffic: {
        sessions,
        views: num(viewsRow.views),
        visitors: sessions,
        bounceRate: sessions ? Math.round((num(bounceRow.bounced) / sessions) * 100) : 0,
        avgDwell: Math.round(num(dwellRow.avg)),
        addToCart: events.ADD_TO_CART || 0,
        purchases: events.PURCHASE_SUCCESS || 0,
        checkoutStarts: events.CHECKOUT_START || 0,
        conversion: sessions ? Math.round((orders / sessions) * 10000) / 100 : 0
      },
      events,
      series,
      topProducts,
      topPages,
      referrers,
      countries,
      devices,
      statuses,
      lowStock,
      recentOrders: recentOrders.map(o => ({
        ...o,
        items: (() => { try { return JSON.parse(o.items || '[]'); } catch (e) { return []; } })()
      }))
    });
  } catch (err) {
    return fail(err.message || 'Could not load analytics', 500);
  }
}
