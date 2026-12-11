import { requireAdmin, ensureSchema, json, fail } from '../../_lib.js';
import { dbAll, dbOne, parseOrder } from '../_util.js';

export async function onRequestGet(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  const db = auth.db;

  try {
    await ensureSchema(db);
    const url = new URL(context.request.url);
    const status = String(url.searchParams.get('status') || '').trim();
    const q = String(url.searchParams.get('q') || '').trim();
    const limit = Math.min(200, Math.max(1, parseInt(url.searchParams.get('limit'), 10) || 50));
    const offset = Math.max(0, parseInt(url.searchParams.get('offset'), 10) || 0);

    const where = [];
    const binds = [];
    if (status && status !== 'all') {
      where.push('status = ?');
      binds.push(status);
    }
    if (q) {
      where.push('(LOWER(order_number) LIKE ? OR LOWER(customer_name) LIKE ? OR phone LIKE ?)');
      const like = `%${q.toLowerCase()}%`;
      binds.push(like, like, `%${q}%`);
    }
    const whereSql = where.length ? ' WHERE ' + where.join(' AND ') : '';

    const totalRow = await dbOne(db, `SELECT COUNT(*) AS c FROM orders${whereSql}`, binds);
    const rows = await dbAll(
      db,
      `SELECT * FROM orders${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
      [...binds, limit, offset]
    );

    const countsRows = await dbAll(
      db,
      'SELECT status, COUNT(*) AS c FROM orders GROUP BY status'
    );
    const counts = { all: 0, new: 0, confirmed: 0, shipped: 0, delivered: 0, cancelled: 0 };
    for (const row of countsRows) {
      counts[row.status] = Number(row.c) || 0;
      counts.all += Number(row.c) || 0;
    }

    const revenueRow = await dbOne(
      db,
      `SELECT COALESCE(SUM(total),0) AS revenue FROM orders${whereSql}${
        whereSql ? ' AND ' : ' WHERE '
      }status != 'cancelled'`,
      binds
    );

    return json({
      success: true,
      orders: rows.map(parseOrder),
      total: Number(totalRow && totalRow.c) || 0,
      counts,
      revenue: Number(revenueRow && revenueRow.revenue) || 0,
      limit,
      offset
    });
  } catch (err) {
    return fail(err.message || 'Could not load orders', 500);
  }
}
