/*
 * Glimpse shared backend library.
 * D1 schema, seeding, auth (PBKDF2 + signed cookie), settings and helpers.
 * Used by the public storefront APIs and the /api/admin APIs.
 */

export const SCHEMA_VERSION = 2;

export const DEFAULT_SETTINGS = {
  store_name: 'Glimpse Parfums',
  currency: 'EGP',
  shipping_fee: '100',
  free_shipping_min_qty: '2',
  free_shipping_threshold: '0',
  low_stock_threshold: '3',
  support_phone: '',
  instagram: 'glimpse.fragrances',
  instapay_address: 'moelboghdady20@instapay',
  announcement: '',
  store_email: ''
};

export const PRODUCT_STATUSES = ['active', 'draft', 'archived'];

export const seedProducts = [
  {
    id: 'portofino',
    name: 'Portofino',
    price: 799, old_price: 1100, badge: 'Unisex',
    size: '50 ML · Eau de Parfum · Unisex',
    inspired: 'Inspired by Louis Vuitton Imagination',
    inspired_image: 'assets/originals/imagination.webp',
    hours_text: 'LASTS 10+ HRS On Clothes',
    images: ['assets/Portofino no notes.webp', 'assets/portofino notes.webp', 'assets/portofino 3.webp'],
    description: 'This is what Portofino feels like.\n\nA private yacht waiting by the shore, crisp linen against your skin, and the warm breeze of an endless summer.\n\nPortofino is fresh, magnetic, and undeniably refined. It leaves behind the kind of scent that turns heads without asking for attention — clean, sophisticated, and effortlessly seductive.',
    feels_like: ['Money', 'Yacht', 'Italian elegance'],
    when_to_use: ['Summer', 'Everyday use', 'Perfect for special occasions'],
    notes: { top: ['Lemon', 'Orange Zest', 'Citron'], heart: ['Ginger'], base: ['Chinese Black Tea', 'Mint'] },
    longevity: {
      skinLabel: '6–9 HRS', skinPercent: 54, clothesLabel: '10+ HRS', clothesPercent: 21,
      sillageLabel: '3–5 HRS', sillageDots: 2,
      note: 'For the first 3–5 hours it projects at a moderate, noticeable level, leaving a fresh citrus-spicy trail around you, before settling into a soft, clean skin scent built on ambroxan and black tea.',
      compareType: 'match',
      compareText: '99% Longevity & Projection Similarity to the original fragrance (Louis Vuitton Imagination)',
      source: 'Based on reviews of the original fragrance (Louis Vuitton Imagination) from Reddit and Fragrantica.'
    },
    stock_limit: 0, sold: 0, status: 'active', sort_order: 1
  },
  {
    id: 'tropical-chill',
    name: 'Tropical Chill',
    price: 799, old_price: 1100, badge: 'Unisex',
    size: '50 ML · Eau de Parfum · Unisex',
    inspired: 'Inspired by Louis Vuitton Pacific Chill',
    inspired_image: 'assets/originals/pacific-chill.webp',
    hours_text: 'LASTS 10+ HRS On Clothes',
    images: ['assets/tc no notes.webp', 'assets/tc notes.webp', 'assets/tc beach.webp'],
    description: 'A fruity, herbal escape layered with fig, black currant, and apricot over a soft basil base. Tropical Chill is easy, warm-weather luxury — vivid without being loud.',
    feels_like: ['Freedom', 'Summer nights', 'Effortless charm'],
    when_to_use: ['Spring', 'Daytime', 'Casual outings'],
    notes: { top: ['Citron', 'Mint', 'Black Currant'], heart: ['Apricot', 'Basil'], base: ['Figs'] },
    longevity: {
      skinLabel: '8–12 HRS', skinPercent: 71, clothesLabel: '10+ HRS', clothesPercent: 21,
      sillageLabel: '3–5 HRS', sillageDots: 2,
      note: 'Projects at a moderate level for the first 3–5 hours, filling an airy "scent bubble" of mint, citrus, and blackcurrant around you.',
      compareType: 'upgrade',
      compareText: 'Lasts and projects better than the original fragrance (Louis Vuitton Pacific Chill)',
      source: 'Based on reviews of the original fragrance (Louis Vuitton Pacific Chill) from Reddit and Fragrantica.'
    },
    stock_limit: 2, sold: 0, status: 'active', sort_order: 2
  },
  {
    id: 'cold-fire',
    name: 'Cold Fire',
    price: 799, old_price: 1100, badge: 'For Him',
    size: '50 ML · Eau de Parfum · For Him',
    inspired: 'Inspired by Bvlgari Tygar',
    inspired_image: 'assets/originals/tygar.webp',
    hours_text: 'LASTS 48+ HRS On Clothes',
    images: ['assets/cold fire.webp', 'assets/cold fire notes.webp', 'assets/cold fire in studio.webp'],
    description: 'Cold Fire is our take on a modern classic — a citrus-woody signature built for a man who wants to look put together without trying too hard.\n\nIt opens sharp and confident, a burst of grapefruit that settles into a warm, spiced heart. What lingers is deep, smooth, and unmistakably refined — the kind of scent that belongs at the office as much as it does at a summer wedding.',
    feels_like: ['Confidence', 'Classic elegance', 'Understated power'],
    when_to_use: ['Summer', 'Formal occasions', 'Business'],
    notes: { top: ['Grapefruit'], heart: ['Ginger', 'Ambrette Seeds'], base: ['Ambroxan', 'Musk', 'Patchouli', 'Vetiver'] },
    longevity: {
      skinLabel: '10–12+ HRS', skinPercent: 86, clothesLabel: '48+ HRS', clothesPercent: 100,
      sillageLabel: '8–9 HRS', sillageDots: 3,
      note: 'Projects at a strong level for 8–9 hours — noticeable without being overly loud, and performs especially well in warm weather.',
      compareType: 'upgrade',
      compareText: 'Lasts and projects better than the original fragrance (Bvlgari Tygar)',
      source: 'Based on reviews of the original fragrance (Bvlgari Tygar) from Reddit and Fragrantica.',
      tip: '<strong>Good to know — the Ambroxan Effect:</strong> Cold Fire relies heavily on ambroxan, so some people experience anosmia (nose-blindness) to it over time — meaning you might stop smelling it on yourself while others around you can still detect a strong scent trail.'
    },
    stock_limit: 0, sold: 0, status: 'active', sort_order: 3
  },
  {
    id: 'oud-al-ameer',
    name: 'Oud Al-Ameer',
    price: 799, old_price: 1100, badge: 'Unisex',
    size: '50 ML · Eau de Parfum · Unisex',
    inspired: 'Inspired by Maison Crivelli Oud Maracujá',
    inspired_image: 'assets/originals/oud-maracuja.webp',
    hours_text: 'LASTS 48+ HRS On Clothes',
    images: ['assets/Oud Al-Ameer.webp', 'assets/Oud Al-Ameer notes.webp', 'assets/Oud Al-Ameer vibe.webp'],
    description: "It's a rich, dark oud fragrance with a surprisingly juicy fruity opening. You get that exotic fruity sweetness first, then the oud starts becoming more prominent, giving it a deep, woody and luxurious character. As it dries down, amber and vanilla make it warmer, smoother and slightly sweet. It's powerful and elegant without smelling like a basic traditional oud.",
    feels_like: ['Rich & dark', 'Juicy fruity opening', 'Luxurious oud'],
    when_to_use: ['Winter', 'Autumn', 'Evening & nighttime', 'Weddings & formal events'],
    notes: { top: ['Fruity Notes', 'Passion Fruit / Exotic Fruity Accord'], heart: ['Oud — the dominant character'], base: ['Amber', 'Vanilla'] },
    longevity: {
      skinLabel: '8–12 HRS', skinPercent: 72, clothesLabel: '48+ HRS', clothesPercent: 100,
      sillageLabel: '5–9 HRS', sillageDots: 3,
      note: 'Projects for 5–9 hours — a noticeable oud-and-fruit trail that stays present well into the wear, then settles into a warm amber-vanilla skin scent.',
      compareType: 'upgrade',
      compareText: 'Lasts and projects better than the original fragrance (Maison Crivelli Oud Maracujá)',
      source: 'Based on aggregated reviews of the original fragrance (Maison Crivelli Oud Maracujá) and our own wear testing.'
    },
    stock_limit: 2, sold: 0, status: 'active', sort_order: 4
  },
  {
    id: 'chilled-apple',
    name: 'Chilled Apple',
    price: 799, old_price: 1100, badge: 'Unisex',
    size: '50 ML · Eau de Parfum · Unisex',
    inspired: 'Inspired by KILIAN PARIS Apple Brandy on the Rocks',
    inspired_image: 'assets/originals/apple-brandy.webp',
    hours_text: 'LASTS 10+ HRS On Clothes',
    images: ['assets/Chilled Apple.webp?v=3', 'assets/Chilled Apple notes.webp', 'assets/Chilled Apple vibe.webp'],
    description: "Imagine biting into a fresh, crisp apple straight out of the fridge, then mixing that freshness with the smooth, slightly boozy smell of apple brandy. There's a cool citrus opening, followed by juicy apple and warm cedarwood. As it dries down, smooth vanilla makes it clean, balanced, and refined.",
    feels_like: ['Crisp & cool', 'Juicy apple', 'Smooth & boozy'],
    when_to_use: ['All seasons', 'Evening', 'Special occasions', 'Smart-casual'],
    notes: { top: ['Apple', 'Bergamot'], heart: ['Cedarwood'], base: ['Vanilla'] },
    longevity: {
      skinLabel: '6–9 HRS', skinPercent: 54, clothesLabel: '10+ HRS', clothesPercent: 21,
      sillageLabel: '5–7 HRS', sillageDots: 2,
      note: 'For the first 5–7 hours it projects at a moderate, noticeable level, before settling into a soft, clean skin scent built on apple, vanilla and clean woods.',
      compareType: 'match',
      compareText: '96% Longevity & Projection Similarity to the original fragrance (KILIAN PARIS Apple Brandy on the Rocks)',
      source: 'Based on our blend profile and wear testing of the original fragrance (KILIAN PARIS Apple Brandy on the Rocks).'
    },
    stock_limit: 9, sold: 0, status: 'active', sort_order: 5
  },
  {
    id: 'bold-and-sweet',
    name: 'Bold & Sweet',
    price: 799, old_price: 1100, badge: 'Unisex',
    size: '50 ML · Eau de Parfum · Unisex',
    inspired: 'Inspired by Parfums de Marly Althaïr',
    inspired_image: 'assets/originals/althair.webp',
    hours_text: 'LASTS 24+ HRS On Clothes',
    images: ['assets/Bold & Sweet.webp?v=3', 'assets/Bold & Sweet notes.webp', 'assets/Bold & Sweet vibe.webp'],
    description: "It's a warm, creamy vanilla fragrance with a fresh citrus opening. At first you get bright bergamot and mandarin with a little aromatic spice, then the cinnamon and orange blossom come through. As it dries down, the vanilla becomes the star—smooth, slightly sweet and almost caramel-like, with praline and soft woods giving it a rich, luxurious finish.",
    feels_like: ['Warm & creamy', 'Sweet & cozy', 'Luxurious finish'],
    when_to_use: ['Autumn & winter', 'Weddings & formal events', 'Parties', 'Romantic occasions'],
    notes: { top: ['Bergamot', 'Mandarin'], heart: ['Orange Blossom', 'Cinnamon', 'Cardamom'], base: ['Bourbon Vanilla', 'Guaiac Wood', 'Praline'] },
    longevity: {
      skinLabel: '6–9 HRS', skinPercent: 54, clothesLabel: '24+ HRS', clothesPercent: 100,
      sillageLabel: '5–7 HRS', sillageDots: 2,
      note: 'For the first 5–7 hours it projects at a moderate, noticeable level, before settling into a soft, creamy skin scent built on vanilla, praline and soft woods.',
      compareType: 'match',
      compareText: '97% Longevity & Projection Similarity to the original fragrance (Parfums de Marly Althaïr)',
      source: 'Based on our blend profile and wear testing of the original fragrance (Parfums de Marly Althaïr).'
    },
    stock_limit: 8, sold: 0, status: 'active', sort_order: 6
  }
];

/* ------------------------------------------------------------------ */
/* Responses                                                           */
/* ------------------------------------------------------------------ */

export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders
    }
  });
}

export function fail(message, status = 400, extra = {}) {
  return json({ success: false, error: message, ...extra }, status);
}

export function corsJson(data, status = 200) {
  return json(data, status, {
    'Access-Control-Allow-Origin': '*'
  });
}

export async function readJson(request) {
  try {
    const text = await request.text();
    if (!text) return {};
    return JSON.parse(text);
  } catch (err) {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Encoding / crypto helpers                                           */
/* ------------------------------------------------------------------ */

const enc = new TextEncoder();

export function bytesToBase64(bytes) {
  let binary = '';
  const arr = new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) binary += String.fromCharCode(arr[i]);
  return btoa(binary);
}

export function base64ToBytes(b64) {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

export function base64url(bytes) {
  return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomHex(bytes = 24) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, b => b.toString(16).padStart(2, '0')).join('');
}

export function timingSafeEqual(a, b) {
  const sa = String(a);
  const sb = String(b);
  if (sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  return diff === 0;
}

// Cloudflare Workers caps PBKDF2 at 100,000 iterations.
const PBKDF2_ITERATIONS = 100000;

export async function hashPassword(password, saltB64 = null, iterations = PBKDF2_ITERATIONS) {
  const salt = saltB64 ? base64ToBytes(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    key,
    256
  );
  return `pbkdf2$${iterations}$${bytesToBase64(salt)}$${bytesToBase64(bits)}`;
}

export async function verifyPassword(password, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = parseInt(parts[1], 10) || PBKDF2_ITERATIONS;
  if (iterations > PBKDF2_ITERATIONS) return false;
  const candidate = await hashPassword(password, parts[2], iterations);
  return timingSafeEqual(candidate, stored);
}

async function hmac(secret, message) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return base64url(new Uint8Array(sig));
}

export const SESSION_COOKIE = 'glimpse_admin';
const SESSION_SECONDS = 7 * 24 * 3600;

export function parseIntSetting(raw, fallback) {
  if (raw === null || raw === undefined || raw === '') return fallback;
  const n = parseInt(raw, 10);
  return Number.isFinite(n) ? n : fallback;
}

export async function getSetting(db, key) {
  const row = await db.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first();
  return row ? row.value : null;
}

export async function setSetting(db, key, value) {
  await db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).bind(key, String(value ?? '')).run();
}

export async function getSettings(db) {
  const result = await db.prepare('SELECT key, value FROM settings').all();
  const out = {};
  for (const row of result.results || []) out[row.key] = row.value;
  return out;
}

export async function getSessionSecret(db) {
  let secret = await getSetting(db, 'session_secret');
  if (!secret) {
    secret = randomHex(32);
    await setSetting(db, 'session_secret', secret);
  }
  return secret;
}

export async function createSessionToken(db) {
  const secret = await getSessionSecret(db);
  const exp = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const payload = `${exp}.${randomHex(12)}`;
  const sig = await hmac(secret, payload);
  return `${payload}.${sig}`;
}

export async function verifySessionToken(db, token) {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [expStr, nonce, sig] = parts;
  const exp = parseInt(expStr, 10);
  if (!exp || exp * 1000 < Date.now()) return null;
  const secret = await getSessionSecret(db);
  const expected = await hmac(secret, `${expStr}.${nonce}`);
  if (!timingSafeEqual(expected, sig)) return null;
  return { exp };
}

export function parseCookies(request) {
  const header = request.headers.get('Cookie') || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

export function sessionCookie(token, secure = true) {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly;${secure ? ' Secure;' : ''} SameSite=Strict; Max-Age=${SESSION_SECONDS}`;
}

export function clearSessionCookie(secure = true) {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly;${secure ? ' Secure;' : ''} SameSite=Strict; Max-Age=0`;
}

export function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') ||
    (request.headers.get('X-Forwarded-For') || '').split(',')[0].trim() ||
    'unknown';
}

export async function requireAdmin(context) {
  const { request, env } = context;
  if (!env.DB) return { ok: false, response: fail('Database unavailable', 503) };
  const db = env.DB;
  try {
    await ensureSchema(db);
    const cookies = parseCookies(request);
    const session = await verifySessionToken(db, cookies[SESSION_COOKIE]);
    if (!session) return { ok: false, response: fail('Unauthorized', 401) };
    if (request.method !== 'GET' && request.method !== 'HEAD' &&
      request.headers.get('X-Admin') !== '1') {
      return { ok: false, response: fail('Missing admin header', 403) };
    }
    return { ok: true, db };
  } catch (err) {
    return { ok: false, response: fail(err.message || 'Server error', 500) };
  }
}

/* ------------------------------------------------------------------ */
/* Schema                                                              */
/* ------------------------------------------------------------------ */

let schemaPromise = null;

export async function ensureSchema(db) {
  if (!db) throw new Error('No database');
  if (!schemaPromise) {
    schemaPromise = initSchema(db).catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}

async function initSchema(db) {
  await migrateLegacyOrders(db);
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      price INTEGER NOT NULL DEFAULT 0,
      old_price INTEGER,
      badge TEXT DEFAULT 'Unisex',
      size TEXT DEFAULT '',
      inspired TEXT DEFAULT '',
      inspired_image TEXT DEFAULT '',
      hours_text TEXT DEFAULT '',
      images TEXT NOT NULL DEFAULT '[]',
      description TEXT DEFAULT '',
      feels_like TEXT NOT NULL DEFAULT '[]',
      when_to_use TEXT NOT NULL DEFAULT '[]',
      notes TEXT NOT NULL DEFAULT '{}',
      longevity TEXT NOT NULL DEFAULT '{}',
      stock_limit INTEGER NOT NULL DEFAULT 0,
      sold INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE,
      customer_name TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      alt_phone TEXT DEFAULT '',
      address TEXT DEFAULT '',
      items TEXT NOT NULL DEFAULT '[]',
      subtotal INTEGER NOT NULL DEFAULT 0,
      shipping INTEGER NOT NULL DEFAULT 0,
      discount_code TEXT DEFAULT '',
      discount_amount INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL DEFAULT 0,
      payment_method TEXT DEFAULT 'COD',
      status TEXT NOT NULL DEFAULT 'new',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id TEXT,
      name TEXT,
      price INTEGER NOT NULL DEFAULT 0,
      qty INTEGER NOT NULL DEFAULT 1
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      session_id TEXT,
      page TEXT,
      referrer TEXT,
      dwell_time INTEGER DEFAULT 0,
      metadata TEXT DEFAULT '{}',
      country TEXT DEFAULT '',
      user_agent TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS discounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      type TEXT NOT NULL DEFAULT 'percent',
      value INTEGER NOT NULL DEFAULT 0,
      min_subtotal INTEGER NOT NULL DEFAULT 0,
      usage_limit INTEGER NOT NULL DEFAULT 0,
      used_count INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      expires_at TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT ''
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS media (
      id TEXT PRIMARY KEY,
      filename TEXT DEFAULT '',
      mime TEXT DEFAULT 'image/jpeg',
      size INTEGER DEFAULT 0,
      data BLOB NOT NULL,
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS admin_auth (
      ip TEXT PRIMARY KEY,
      fails INTEGER NOT NULL DEFAULT 0,
      blocked_until TEXT DEFAULT '',
      updated_at TEXT NOT NULL
    )`),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(phone)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_events_created ON analytics_events(created_at)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_events_session ON analytics_events(session_id)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_items_product ON order_items(product_id)')
  ]);

  const versionRow = await db.prepare("SELECT value FROM settings WHERE key = 'schema_version'").first();
  const version = parseInt(versionRow && versionRow.value, 10) || 0;

  if (version < 1) {
    await seedDatabase(db);
  }
  if (version < 2) {
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      const row = await db.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first();
      if (!row) await setSetting(db, key, value);
    }
    const ca = await db.prepare("SELECT notes FROM products WHERE id = 'chilled-apple'").first();
    if (ca && String(ca.notes || '').includes('Pineapple')) {
      const cleanCa = seedProducts.find(p => p.id === 'chilled-apple');
      if (cleanCa) {
        await db.prepare(
          "UPDATE products SET notes = ?, description = ?, updated_at = ? WHERE id = 'chilled-apple'"
        ).bind(JSON.stringify(cleanCa.notes), cleanCa.description, new Date().toISOString()).run();
      }
    }
    await setSetting(db, 'schema_version', String(SCHEMA_VERSION));
  }
}

/*
 * Older deployments created an `orders` table with `items` / `total_amount`
 * TEXT columns. Rebuild it into the current shape, preserving every row.
 */
async function migrateLegacyOrders(db) {
  const info = await db.prepare('PRAGMA table_info(orders)').all();
  const columns = (info.results || []).map((row) => row.name);
  if (!columns.length || columns.includes('total')) return;

  const legacy = await db.prepare('SELECT * FROM orders ORDER BY id').all();
  const rows = legacy.results || [];

  await db.batch([
    db.prepare('DROP INDEX IF EXISTS idx_orders_created'),
    db.prepare('DROP INDEX IF EXISTS idx_orders_phone'),
    db.prepare('ALTER TABLE orders RENAME TO orders_legacy'),
    db.prepare(`CREATE TABLE orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE,
      customer_name TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      alt_phone TEXT DEFAULT '',
      address TEXT DEFAULT '',
      items TEXT NOT NULL DEFAULT '[]',
      subtotal INTEGER NOT NULL DEFAULT 0,
      shipping INTEGER NOT NULL DEFAULT 0,
      discount_code TEXT DEFAULT '',
      discount_amount INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL DEFAULT 0,
      payment_method TEXT DEFAULT 'COD',
      status TEXT NOT NULL DEFAULT 'new',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`)
  ]);

  for (const row of rows) {
    const total = parseLegacyAmount(row.total_amount);
    const items = parseLegacyItems(row.items, total);
    const created = normalizeLegacyDate(row.created_at);
    await db.prepare(`INSERT INTO orders
      (id, order_number, customer_name, phone, alt_phone, address, items, subtotal,
       shipping, discount_code, discount_amount, total, payment_method, status, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, '', 0, ?, ?, 'new', '', ?, ?)`)
      .bind(
        row.id,
        row.order_number || '',
        row.customer_name || '',
        row.phone || '',
        row.alt_phone || '',
        row.address || '',
        JSON.stringify(items),
        total,
        total,
        row.payment_method || 'COD',
        created,
        created
      ).run();
    await db.prepare('DELETE FROM order_items WHERE order_id = ?').bind(row.id).run();
    for (const item of items) {
      await db.prepare('INSERT INTO order_items (order_id, product_id, name, price, qty) VALUES (?, ?, ?, ?, ?)')
        .bind(row.id, item.id || '', item.name || '', item.price || 0, item.qty || 1).run();
    }
  }

  await db.prepare('DROP TABLE IF EXISTS orders_legacy').run();
}

function parseLegacyAmount(value) {
  const digits = String(value == null ? '' : value).replace(/[^\d.]/g, '');
  const num = parseFloat(digits);
  return Number.isFinite(num) ? Math.round(num) : 0;
}

function parseLegacyItems(raw, total) {
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) {
        return parsed.map((item) => ({
          id: item.id || item.product_id || '',
          name: item.name || item.id || 'Item',
          price: Number(item.price) || 0,
          qty: Number(item.qty) || 1
        }));
      }
    } catch (err) {
      // Legacy rows stored a plain text description instead of JSON.
    }
  }
  const label = typeof raw === 'string' && raw.trim() ? raw.trim() : 'Legacy order';
  return [{ id: '', name: label, price: total, qty: 1 }];
}

function normalizeLegacyDate(value) {
  const text = String(value || '').trim();
  if (!text) return new Date().toISOString();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(text)) return text.replace(' ', 'T') + '.000Z';
  return text;
}

async function seedDatabase(db) {
  const now = new Date().toISOString();
  const existing = await db.prepare('SELECT COUNT(*) AS c FROM products').first();
  const count = existing ? Number(existing.c) : 0;

  if (count === 0) {
    let stockRows = [];
    try {
      const result = await db.prepare('SELECT product_id, sold, stock_limit FROM stock_levels').all();
      stockRows = result.results || [];
    } catch (err) { /* stock_levels may not exist */ }

    const stockById = new Map(stockRows.map(r => [r.product_id, r]));

    for (const p of seedProducts) {
      const prev = stockById.get(p.id);
      const limit = prev ? Number(prev.stock_limit) : p.stock_limit;
      const sold = prev ? Number(prev.sold) : p.sold;

      await db.prepare(`INSERT INTO products (
        id, name, price, old_price, badge, size, inspired, inspired_image, hours_text,
        images, description, feels_like, when_to_use, notes, longevity,
        stock_limit, sold, status, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(
          p.id, p.name, p.price, p.old_price, p.badge, p.size, p.inspired, p.inspired_image,
          p.hours_text, JSON.stringify(p.images), p.description, JSON.stringify(p.feels_like),
          JSON.stringify(p.when_to_use), JSON.stringify(p.notes), JSON.stringify(p.longevity),
          limit, sold, p.status, p.sort_order, now, now
        ).run();
    }
  }

  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    const row = await db.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first();
    if (!row) await setSetting(db, key, value);
  }

  const secretRow = await db.prepare("SELECT value FROM settings WHERE key = 'session_secret'").first();
  if (!secretRow) await setSetting(db, 'session_secret', randomHex(32));
}

/* ------------------------------------------------------------------ */
/* Product helpers                                                     */
/* ------------------------------------------------------------------ */

export function parseJson(value, fallback) {
  if (value == null) return fallback;
  try { return JSON.parse(value); } catch (err) { return fallback; }
}

/*
 * Product images are shipped as WebP. Older rows still reference the original
 * PNG/JPG files, so map those known asset paths on the way out.
 */
const WEBP_ASSETS = new Set([
  'assets/bold & sweet',
  'assets/bold & sweet notes',
  'assets/bold & sweet vibe',
  'assets/bold & sweet with notes',
  'assets/chilled apple',
  'assets/chilled apple notes',
  'assets/chilled apple vibe',
  'assets/chilled apple with notes',
  'assets/oud al-ameer',
  'assets/oud al-ameer - no notes',
  'assets/oud al-ameer - with notes',
  'assets/oud al-ameer notes',
  'assets/oud al-ameer vibe',
  'assets/originals/althair',
  'assets/originals/apple-brandy',
  'assets/originals/imagination',
  'assets/originals/oud-maracuja',
  'assets/originals/pacific-chill',
  'assets/originals/tygar'
]);

export function webpAsset(url) {
  const value = String(url == null ? '' : url);
  if (!value) return value;
  const match = value.match(/^([^?#]+)\.(png|jpe?g)(\?.*)?$/i);
  if (!match) return value;
  if (!WEBP_ASSETS.has(match[1].toLowerCase())) return value;
  return match[1] + '.webp' + (match[3] ? '?v=3' : '');
}

export function serializeProduct(row, admin = false) {
  if (!row) return null;
  const images = parseJson(row.images, []).map(webpAsset);
  const price = Number(row.price) || 0;
  const oldPrice = row.old_price == null ? null : Number(row.old_price);
  const limit = Number(row.stock_limit) || 0;
  const sold = Number(row.sold) || 0;
  const remaining = Math.max(0, limit - sold);
  const active = row.status === 'active';

  const base = {
    id: row.id,
    name: row.name,
    price,
    priceText: `${price.toLocaleString('en-US')} EGP`,
    oldPrice,
    oldPriceText: oldPrice ? `${oldPrice.toLocaleString('en-US')} EGP` : '',
    badge: row.badge || 'Unisex',
    size: row.size || '',
    inspired: row.inspired || '',
    inspiredImage: webpAsset(row.inspired_image || ''),
    hoursText: row.hours_text || '',
    images,
    image: images[0] || '',
    description: row.description || '',
    feelsLike: parseJson(row.feels_like, []),
    whenToUse: parseJson(row.when_to_use, []),
    notes: parseJson(row.notes, {}),
    longevity: parseJson(row.longevity, {}),
    inStock: active && limit > 0 && sold < limit,
    status: row.status || 'active',
    sortOrder: Number(row.sort_order) || 0
  };

  if (admin) {
    base.stockLimit = limit;
    base.sold = sold;
    base.remaining = remaining;
    base.createdAt = row.created_at;
    base.updatedAt = row.updated_at;
  }

  return base;
}

/* Shape expected by product.html's rendering code. */
export function productForStorefront(row) {
  const p = serializeProduct(row);
  return {
    id: p.id,
    name: p.name,
    images: p.images.length ? p.images : ['assets/logo.webp'],
    inspired: p.inspired,
    inspiredImage: p.inspiredImage,
    smellSimilarity: 96,
    price: p.priceText,
    priceText: p.priceText,
    priceValue: p.price,
    oldPrice: p.oldPriceText,
    oldPriceText: p.oldPriceText,
    image: p.image,
    hoursText: p.hoursText,
    badge: p.badge,
    size: p.size,
    inStock: p.inStock,
    desc: p.description,
    feelsLike: p.feelsLike,
    whenToUse: p.whenToUse,
    notes: p.notes,
    longevity: p.longevity
  };
}

export function publicProduct(row) {
  const p = serializeProduct(row);
  return {
    id: p.id,
    name: p.name,
    price: p.price,
    priceText: p.priceText,
    oldPrice: p.oldPrice,
    oldPriceText: p.oldPriceText,
    badge: p.badge,
    inspired: p.inspired,
    inspiredImage: p.inspiredImage,
    hoursText: p.hoursText,
    images: p.images,
    image: p.image,
    inStock: p.inStock,
    sortOrder: p.sortOrder
  };
}

/* Remaining stock map (admin/telegram only). */
export async function stockRows(db) {
  const result = await db.prepare(
    'SELECT id, name, stock_limit, sold, status, sort_order FROM products ORDER BY sort_order, name'
  ).all();
  return result.results || [];
}

export function remainingMap(rows) {
  const map = new Map();
  for (const row of rows) {
    map.set(row.id, Math.max(0, Number(row.stock_limit) - Number(row.sold)));
  }
  return map;
}
