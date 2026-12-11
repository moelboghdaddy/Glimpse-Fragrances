import {
  ensureSchema,
  publicProduct,
  productForStorefront,
  json,
  fail
} from './_lib.js';

function sortForStorefront(rows) {
  return rows.slice().sort((a, b) => {
    const aStock = Number(a.stock_limit) > 0 && Number(a.sold) < Number(a.stock_limit);
    const bStock = Number(b.stock_limit) > 0 && Number(b.sold) < Number(b.stock_limit);
    if (aStock !== bStock) return aStock ? -1 : 1;
    return (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0);
  });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  if (!env.DB) return fail('Store unavailable', 503);

  try {
    await ensureSchema(env.DB);
    const result = await env.DB.prepare(
      "SELECT * FROM products WHERE status = 'active' ORDER BY sort_order, name"
    ).all();
    const rows = sortForStorefront(result.results || []);

    if (url.searchParams.get('format') === 'js') {
      const map = {};
      const order = [];
      for (const row of rows) {
        map[row.id] = productForStorefront(row);
        order.push(row.id);
      }
      const body =
        'window.GLIMPSE_PRODUCTS = ' + JSON.stringify(map) + ';\n' +
        'window.GLIMPSE_PRODUCT_ORDER = ' + JSON.stringify(order) + ';';
      return new Response(body, {
        headers: {
          'Content-Type': 'application/javascript; charset=utf-8',
          'Cache-Control': 'no-store, max-age=0'
        }
      });
    }

    return json({
      success: true,
      products: rows.map(publicProduct)
    });
  } catch (err) {
    return fail(err.message || 'Store unavailable', 500);
  }
}
