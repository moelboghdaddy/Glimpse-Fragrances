/*
 * Small helpers shared by the /api/admin endpoints.
 */

import { webpAsset } from '../_lib.js';

export function toInt(value, fallback = 0) {
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}

export function toList(value) {
  if (Array.isArray(value)) {
    return value.map(v => String(v).trim()).filter(Boolean);
  }
  return String(value == null ? '' : value)
    .split(/[\n,]/)
    .map(v => v.trim())
    .filter(Boolean);
}

export function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export async function uniqueProductId(db, base, ignoreId = '') {
  let root = slugify(base) || 'product';
  let candidate = root;
  let n = 2;
  while (true) {
    const row = await db.prepare('SELECT id FROM products WHERE id = ?').bind(candidate).first();
    if (!row || row.id === ignoreId) return candidate;
    candidate = `${root}-${n++}`;
  }
}

export function normalizeLongevity(input, fallback = {}) {
  const src = input && typeof input === 'object' ? input : {};
  const base = fallback && typeof fallback === 'object' ? fallback : {};
  const pick = (key, def) => (src[key] === undefined ? (base[key] === undefined ? def : base[key]) : src[key]);
  return {
    skinLabel: String(pick('skinLabel', '')),
    skinPercent: Math.max(0, Math.min(100, toInt(pick('skinPercent', 0), 0))),
    clothesLabel: String(pick('clothesLabel', '')),
    clothesPercent: Math.max(0, Math.min(100, toInt(pick('clothesPercent', 0), 0))),
    sillageLabel: String(pick('sillageLabel', '')),
    sillageDots: Math.max(0, Math.min(4, toInt(pick('sillageDots', 0), 0))),
    note: String(pick('note', '')),
    compareType: String(pick('compareType', 'match')),
    compareText: String(pick('compareText', '')),
    source: String(pick('source', '')),
    tip: String(pick('tip', ''))
  };
}

export function normalizeNotes(input, fallback = {}) {
  const src = input && typeof input === 'object' ? input : {};
  const base = fallback && typeof fallback === 'object' ? fallback : {};
  const pick = key => (src[key] === undefined ? base[key] : src[key]);
  return {
    top: toList(pick('top')),
    heart: toList(pick('heart')),
    base: toList(pick('base'))
  };
}

export function productFields(body, existing = null) {
  const src = body && typeof body === 'object' ? body : {};
  const prev = existing || {};
  const pick = (key, def) => (src[key] === undefined ? (prev[key] === undefined ? def : prev[key]) : src[key]);

  return {
    name: String(pick('name', 'Untitled')).trim().slice(0, 120) || 'Untitled',
    price: Math.max(0, toInt(pick('price', 0), 0)),
    old_price: src.oldPrice === undefined && src.old_price === undefined
      ? (prev.old_price == null ? null : toInt(prev.old_price, 0))
      : (() => {
        const raw = pick('oldPrice', pick('old_price', 0));
        if (raw === '' || raw === null || raw === undefined) return null;
        const n = toInt(raw, 0);
        return n > 0 ? n : null;
      })(),
    badge: String(pick('badge', 'Unisex')).slice(0, 30),
    size: String(pick('size', '50 ML · Eau de Parfum · Unisex')).slice(0, 120),
    inspired: String(pick('inspired', '')).slice(0, 160),
    inspired_image: webpAsset(String(pick('inspiredImage', pick('inspired_image', ''))).slice(0, 500)),
    hours_text: String(pick('hoursText', pick('hours_text', ''))).slice(0, 80),
    images: Array.isArray(pick('images', []))
      ? pick('images', []).map(img => webpAsset(String(img))).filter(Boolean).slice(0, 12)
      : [],
    description: String(pick('description', '')).slice(0, 6000),
    feels_like: toList(pick('feelsLike', pick('feels_like', []))),
    when_to_use: toList(pick('whenToUse', pick('when_to_use', []))),
    notes: normalizeNotes(src.notes, prev.notes),
    longevity: normalizeLongevity(src.longevity, prev.longevity),
    stock_limit: Math.max(0, toInt(pick('stockLimit', pick('stock_limit', 0)), 0)),
    sold: Math.max(0, toInt(pick('sold', 0), 0)),
    status: ['active', 'draft', 'archived'].includes(String(pick('status', 'active')))
      ? String(pick('status', 'active'))
      : 'active',
    sort_order: toInt(pick('sortOrder', pick('sort_order', 0)), 0)
  };
}

export function parseOrder(row) {
  let items = [];
  try { items = JSON.parse(row.items || '[]'); } catch (err) { items = []; }
  return {
    id: row.id,
    orderNumber: row.order_number,
    customerName: row.customer_name,
    phone: row.phone,
    altPhone: row.alt_phone || '',
    address: row.address || '',
    items,
    subtotal: toInt(row.subtotal),
    shipping: toInt(row.shipping),
    discountCode: row.discount_code || '',
    discountAmount: toInt(row.discount_amount),
    total: toInt(row.total),
    paymentMethod: row.payment_method || 'COD',
    status: row.status || 'new',
    notes: row.notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export async function dbAll(db, sql, binds = []) {
  const stmt = db.prepare(sql);
  const res = binds.length ? await stmt.bind(...binds).all() : await stmt.all();
  return res.results || [];
}

export async function dbOne(db, sql, binds = []) {
  const stmt = db.prepare(sql);
  return binds.length ? stmt.bind(...binds).first() : stmt.first();
}
