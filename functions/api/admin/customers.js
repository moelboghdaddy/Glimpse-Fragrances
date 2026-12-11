import { requireAdmin, ensureSchema, json, fail } from '../_lib.js';
import { dbAll, dbOne } from './_util.js';

export async function onRequestGet(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  const db = auth.db;

  try {
    await ensureSchema(db);
    const url = new URL(context.request.url);
    const q = String(url.searchParams.get('q') || '').trim();
    const limit = Math.min(500, Math.max(1, parseInt(url.searchParams.get('limit'), 10) || 200));

    const where = ["phone != ''"];
    const binds = [];
    if (q) {
      where.push('(LOWER(customer_name) LIKE ? OR phone LIKE ?)');
      const like = `%${q.toLowerCase()}%`;
      binds.push(like, `%${q}%`);
    }

    const rows = await dbAll(
      db,
      `SELECT phone, MAX(customer_name) AS name, COUNT(*) AS orders,
              COALESCE(SUM(total),0) AS spent, MIN(created_at) AS first_order,
              MAX(created_at) AS last_order, MAX(address) AS address,
              MAX(payment_method) AS payment_method
       FROM orders WHERE ${where.join(' AND ')}
       GROUP BY phone ORDER BY spent DESC, last_order DESC LIMIT ?`,
      [...binds, limit]
    );

    const summary = await dbOne(db,
      `SELECT COUNT(DISTINCT phone) AS customers,
              COALESCE(SUM(total),0) AS spent,
              COALESCE(SUM(CASE WHEN orders > 1 THEN 1 ELSE 0 END),0) AS repeat_customers
       FROM (
         SELECT phone, COUNT(*) AS orders, SUM(total) AS total
         FROM orders WHERE phone != '' GROUP BY phone
       )`);

    return json({
      success: true,
      customers: rows.map(row => ({
        phone: row.phone,
        name: row.name || '',
        address: row.address || '',
        orders: Number(row.orders) || 0,
        spent: Number(row.spent) || 0,
        averageOrder: Number(row.orders) ? Math.round(Number(row.spent) / Number(row.orders)) : 0,
        firstOrder: row.first_order,
        lastOrder: row.last_order,
        paymentMethod: row.payment_method || 'COD'
      })),
      summary: {
        customers: Number(summary && summary.customers) || 0,
        spent: Number(summary && summary.spent) || 0,
        repeatCustomers: Number(summary && summary.repeat_customers) || 0
      }
    });
  } catch (err) {
    return fail(err.message || 'Could not load customers', 500);
  }
}
