import {
  requireAdmin,
  ensureSchema,
  readJson,
  json,
  fail
} from '../../_lib.js';
import { dbAll, parseOrder } from '../_util.js';
import { reserveStock, releaseStock } from '../../_stock.js';

const STATUSES = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled'];

async function loadOrder(db, id) {
  const row = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
  if (!row) return null;
  const items = await dbAll(db, 'SELECT product_id, name, price, qty FROM order_items WHERE order_id = ?', [id]);
  const order = parseOrder(row);
  if (items.length) {
    order.items = items.map(item => ({
      id: item.product_id,
      name: item.name,
      price: Number(item.price) || 0,
      qty: Number(item.qty) || 0
    }));
  }
  return order;
}

export async function onRequestGet(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;

  try {
    await ensureSchema(auth.db);
    const order = await loadOrder(auth.db, String(context.params.id || ''));
    if (!order) return fail('Order not found', 404);
    return json({ success: true, order });
  } catch (err) {
    return fail(err.message || 'Could not load order', 500);
  }
}

export async function onRequestPatch(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  const db = auth.db;

  try {
    await ensureSchema(db);
    const id = String(context.params.id || '');
    const row = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
    if (!row) return fail('Order not found', 404);

    const body = await readJson(context.request);
    if (!body) return fail('Invalid JSON', 400);

    const order = parseOrder(row);
    const nextStatus = body.status === undefined ? order.status : String(body.status);
    if (!STATUSES.includes(nextStatus)) return fail('Invalid status', 400);

    const lines = (order.items || []).map(item => ({ id: item.id, qty: Number(item.qty) || 1 }));
    let restocked = false;

    if (nextStatus === 'cancelled' && order.status !== 'cancelled') {
      await releaseStock(db, lines);
      restocked = true;
    } else if (nextStatus !== 'cancelled' && order.status === 'cancelled' && lines.length) {
      const reservation = await reserveStock(db, lines);
      if (!reservation.ok) {
        return json({
          success: false,
          error: 'out_of_stock',
          message: 'Not enough stock to reopen this order.',
          outOfStock: reservation.outOfStock
        }, 409);
      }
    }

    const now = new Date().toISOString();
    const customerName = body.customerName === undefined ? order.customerName : String(body.customerName).slice(0, 120);
    const phone = body.phone === undefined ? order.phone : String(body.phone).slice(0, 40);
    const altPhone = body.altPhone === undefined ? order.altPhone : String(body.altPhone).slice(0, 40);
    const address = body.address === undefined ? order.address : String(body.address).slice(0, 400);
    const notes = body.notes === undefined ? order.notes : String(body.notes).slice(0, 1000);

    await db.prepare(`UPDATE orders SET status = ?, customer_name = ?, phone = ?, alt_phone = ?,
      address = ?, notes = ?, updated_at = ? WHERE id = ?`)
      .bind(nextStatus, customerName, phone, altPhone, address, notes, now, id).run();

    const updated = await loadOrder(db, id);
    return json({ success: true, order: updated, restocked });
  } catch (err) {
    return fail(err.message || 'Could not update order', 500);
  }
}

export async function onRequestDelete(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.response;
  const db = auth.db;

  try {
    await ensureSchema(db);
    const id = String(context.params.id || '');
    const row = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
    if (!row) return fail('Order not found', 404);

    const order = parseOrder(row);
    if (order.status !== 'cancelled') {
      await releaseStock(db, (order.items || []).map(item => ({ id: item.id, qty: Number(item.qty) || 1 })));
    }
    await db.prepare('DELETE FROM order_items WHERE order_id = ?').bind(id).run();
    await db.prepare('DELETE FROM orders WHERE id = ?').bind(id).run();

    return json({ success: true, deleted: Number(id) || id });
  } catch (err) {
    return fail(err.message || 'Could not delete order', 500);
  }
}
