/*
 * Hidden stock tracking shared by the stock + checkout Pages Functions.
 * Quantities live only in D1 (products table) and are never exposed publicly.
 */

import { ensureSchema, stockRows, remainingMap } from './_lib.js';

/* Public-facing booleans only — no quantities ever leave here. */
export async function getStockStatus(db) {
  await ensureSchema(db);
  const rows = await stockRows(db);

  const status = {};
  for (const row of rows) {
    if (row.status !== 'active') continue;
    status[row.id] = Number(row.stock_limit) > 0 && Number(row.sold) < Number(row.stock_limit);
  }
  return status;
}

export async function getStockRows(db) {
  await ensureSchema(db);
  return stockRows(db);
}

/*
 * Reserve quantities for an order.
 * Returns { ok: true } or { ok: false, outOfStock: [{ id, name }] }.
 * Quantities are never included in the failure payload.
 */
export async function reserveStock(db, lines) {
  await ensureSchema(db);

  const rows = await stockRows(db);
  const byId = new Map(rows.map(row => [row.id, row]));

  const blocked = [];
  for (const line of lines) {
    const row = byId.get(line.id);
    if (!row || row.status !== 'active' || Number(row.stock_limit) <= 0) {
      blocked.push({ id: line.id, name: row ? row.name : line.id });
    }
  }
  if (blocked.length) return { ok: false, outOfStock: blocked };

  const updates = lines.map((line) =>
    db.prepare(
      `UPDATE products
       SET sold = sold + ?, updated_at = ?
       WHERE id = ? AND status = 'active' AND sold + ? <= stock_limit`
    ).bind(line.qty, new Date().toISOString(), line.id, line.qty)
  );

  const results = await db.batch(updates);

  const failed = [];
  const applied = [];
  for (let i = 0; i < lines.length; i++) {
    const changes = Number(
      results[i] && (results[i].meta ? results[i].meta.changes : results[i].changes)
    ) || 0;
    if (changes > 0) applied.push(lines[i]);
    else failed.push(lines[i]);
  }

  if (failed.length) {
    const undo = applied.map((line) =>
      db.prepare('UPDATE products SET sold = sold - ? WHERE id = ?').bind(line.qty, line.id)
    );
    if (undo.length) await db.batch(undo);

    return {
      ok: false,
      outOfStock: failed.map((line) => {
        const row = byId.get(line.id);
        return { id: line.id, name: row ? row.name : line.id };
      })
    };
  }

  return { ok: true };
}

export async function releaseStock(db, lines) {
  if (!lines.length) return;
  await ensureSchema(db);
  await db.batch(
    lines.map((line) =>
      db.prepare('UPDATE products SET sold = MAX(0, sold - ?), updated_at = ? WHERE id = ?')
        .bind(line.qty, new Date().toISOString(), line.id)
    )
  );
}

export async function getRemaining(db) {
  const rows = await getStockRows(db);
  return remainingMap(rows);
}
