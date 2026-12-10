/*
 * Hidden stock tracking shared by the stock + checkout Pages Functions.
 *
 * Counts live only in D1 and are only ever exposed to the owner (Telegram
 * notification). The public stock endpoint returns booleans, never numbers.
 */

export const STOCK_LIMITS = {
  'chilled-apple': 9,
  'bold-and-sweet': 8,
  'oud-al-ameer': 2,
  'tropical-chill': 2
};

export const PRODUCT_NAMES = {
  'portofino': 'Portofino',
  'tropical-chill': 'Tropical Chill',
  'cold-fire': 'Cold Fire',
  'oud-al-ameer': 'Oud Al-Ameer',
  'chilled-apple': 'Chilled Apple',
  'bold-and-sweet': 'Bold & Sweet'
};

// These two are intentionally not for sale (no stock allocated yet).
export const ALWAYS_OUT_OF_STOCK = ['portofino', 'cold-fire'];

const TABLE = 'stock_levels';

export async function ensureStockTable(db) {
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS ${TABLE} (
      product_id TEXT PRIMARY KEY,
      sold INTEGER NOT NULL DEFAULT 0,
      stock_limit INTEGER NOT NULL
    )`
  ).run();

  const seeds = Object.entries(STOCK_LIMITS).map(([id, limit]) =>
    db.prepare(
      `INSERT INTO ${TABLE} (product_id, sold, stock_limit)
       VALUES (?, 0, ?)
       ON CONFLICT(product_id) DO UPDATE SET stock_limit = excluded.stock_limit`
    ).bind(id, limit)
  );

  if (seeds.length) await db.batch(seeds);
}

export async function getStockRows(db) {
  const result = await db.prepare(
    `SELECT product_id, sold, stock_limit FROM ${TABLE}`
  ).all();
  return result.results || [];
}

/* Public-facing booleans only — no quantities ever leave here. */
export async function getStockStatus(db) {
  await ensureStockTable(db);
  const rows = await getStockRows(db);

  const status = {};
  for (const id of Object.keys(PRODUCT_NAMES)) status[id] = true;
  for (const id of ALWAYS_OUT_OF_STOCK) status[id] = false;

  for (const row of rows) {
    if (row.product_id in status) {
      status[row.product_id] = Number(row.sold) < Number(row.stock_limit);
    }
  }

  for (const id of ALWAYS_OUT_OF_STOCK) status[id] = false;
  return status;
}

/*
 * Reserve quantities for an order.
 * Returns { ok: true } or { ok: false, outOfStock: [{ id, name }] }.
 * Quantities are never included in the failure payload.
 */
export async function reserveStock(db, lines) {
  const blocked = lines.filter((line) => ALWAYS_OUT_OF_STOCK.includes(line.id));
  if (blocked.length) {
    return {
      ok: false,
      outOfStock: blocked.map((line) => ({
        id: line.id,
        name: PRODUCT_NAMES[line.id] || line.id
      }))
    };
  }

  const tracked = lines.filter((line) => STOCK_LIMITS[line.id] && line.qty > 0);
  if (!tracked.length) return { ok: true };

  await ensureStockTable(db);

  const updates = tracked.map((line) =>
    db.prepare(
      `UPDATE ${TABLE}
       SET sold = sold + ?
       WHERE product_id = ? AND sold + ? <= stock_limit`
    ).bind(line.qty, line.id, line.qty)
  );

  const results = await db.batch(updates);

  const failed = [];
  const applied = [];
  for (let i = 0; i < tracked.length; i++) {
    const changes = Number(
      results[i] && (results[i].meta ? results[i].meta.changes : results[i].changes)
    ) || 0;
    if (changes > 0) applied.push(tracked[i]);
    else failed.push(tracked[i]);
  }

  if (failed.length) {
    // Undo any lines that were reserved before the failing one so a partial
    // multi-item order never eats stock.
    const undo = applied.map((line) =>
      db.prepare(
        `UPDATE ${TABLE} SET sold = sold - ? WHERE product_id = ?`
      ).bind(line.qty, line.id)
    );
    if (undo.length) await db.batch(undo);

    return {
      ok: false,
      outOfStock: failed.map((line) => ({
        id: line.id,
        name: PRODUCT_NAMES[line.id] || line.id
      }))
    };
  }

  return { ok: true };
}
