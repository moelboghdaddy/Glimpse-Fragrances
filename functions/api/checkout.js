import {
  PRODUCT_NAMES,
  STOCK_LIMITS,
  ensureStockTable,
  getStockRows,
  reserveStock
} from './_stock.js';

const CHAT_IDS = ['1064909679', '5862823421'];

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store'
    }
  });
}

/*
 * Turn whatever the checkout page sent into [{ id, qty }].
 * Newer pages send `items`; older cached pages only send the `product`
 * string, so we still try to read quantities out of that.
 */
function normalizeLines(data) {
  const totals = new Map();

  const add = (id, qty) => {
    const cleanId = String(id || '').trim();
    if (!cleanId) return;
    const cleanQty = Math.max(1, Math.min(99, parseInt(qty, 10) || 1));
    totals.set(cleanId, (totals.get(cleanId) || 0) + cleanQty);
  };

  if (Array.isArray(data.items)) {
    for (const item of data.items) {
      add(item && (item.id || item.productId), item && (item.quantity ?? item.qty));
    }
  }

  if (totals.size === 0 && typeof data.product === 'string') {
    const idsByName = {};
    for (const [id, name] of Object.entries(PRODUCT_NAMES)) {
      idsByName[name.toLowerCase()] = id;
    }

    for (const part of data.product.split(',')) {
      const match = part.trim().match(/^(.*?)\s*\(x(\d+)\)$/i);
      if (!match) continue;
      const id = idsByName[match[1].trim().toLowerCase()];
      if (id) add(id, match[2]);
    }
  }

  return Array.from(totals, ([id, qty]) => ({ id, qty }));
}

function remainingById(rows) {
  const remaining = new Map();
  for (const row of rows) {
    remaining.set(
      row.product_id,
      Math.max(0, Number(row.stock_limit) - Number(row.sold))
    );
  }
  return remaining;
}

function buildItemsText(lines, rows) {
  if (!lines.length) return 'N/A';

  const remaining = remainingById(rows);
  return lines
    .map((line) => {
      const name = escapeHtml(PRODUCT_NAMES[line.id] || line.id);
      if (STOCK_LIMITS[line.id] && remaining.has(line.id)) {
        return `• ${name} ×${line.qty} — ${remaining.get(line.id)} left`;
      }
      return `• ${name} ×${line.qty}`;
    })
    .join('\n');
}

function buildStockText(rows) {
  const remaining = remainingById(rows);
  const ids = Object.keys(STOCK_LIMITS);

  return ids
    .map((id) => {
      const left = remaining.has(id) ? remaining.get(id) : 0;
      return `• ${escapeHtml(PRODUCT_NAMES[id])} — ${left} left`;
    })
    .join('\n');
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}

export async function onRequestPost(context) {
  try {
    const data = await context.request.json();

    const {
      fullName,
      phone,
      secondaryPhone,
      address,
      totalPrice,
      paymentMethod
    } = data;

    const lines = normalizeLines(data);
    const db = context.env.DB;

    let stockRows = [];
    let stockTracked = false;

    if (db) {
      try {
        await ensureStockTable(db);

        const reservation = await reserveStock(db, lines);
        if (!reservation.ok) {
          return jsonResponse(
            {
              success: false,
              error: 'out_of_stock',
              message: 'One or more items are no longer available.',
              outOfStock: reservation.outOfStock
            },
            409
          );
        }

        stockRows = await getStockRows(db);
        stockTracked = true;
      } catch (stockErr) {
        // Never lose a real order because stock tracking had a bad moment;
        // the Telegram message below flags that the counts are unavailable.
        console.error('Stock tracking error:', stockErr);
      }
    }

    const orderNumber = 'GLM-' + Math.floor(1000 + Math.random() * 9000);

    const stockSection = stockTracked
      ? `\n\n📊 <b>Stock left (after this order):</b>\n${buildStockText(stockRows)}`
      : '\n\n📊 <b>Stock left:</b> unavailable — please check the stock table';

    const telegramMessage =
      `💵 <b>NEW ORDER: ${escapeHtml(orderNumber)}</b>\n\n` +
      `👤 <b>Customer:</b> ${escapeHtml(fullName)}\n` +
      `📞 <b>Phone:</b> ${escapeHtml(phone)}\n` +
      (secondaryPhone ? `📱 <b>Alt Phone:</b> ${escapeHtml(secondaryPhone)}\n` : '') +
      `📍 <b>Address:</b> ${escapeHtml(address)}\n\n` +
      `📦 <b>Items:</b>\n${buildItemsText(lines, stockRows)}` +
      stockSection +
      `\n\n💳 <b>Payment:</b> ${escapeHtml(paymentMethod)}\n` +
      `💰 <b>Total:</b> ${escapeHtml(totalPrice)}`;

    const botToken = context.env.BOT_TOKEN;

    if (botToken && CHAT_IDS.length > 0) {
      const results = await Promise.allSettled(
        CHAT_IDS.map(async (chatId) => {
          const res = await fetch(
            `https://api.telegram.org/bot${botToken}/sendMessage`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chat_id: chatId,
                text: telegramMessage,
                parse_mode: 'HTML'
              })
            }
          );
          if (!res.ok) {
            throw new Error(`Chat ${chatId}: ${res.status} ${await res.text()}`);
          }
        })
      );
      results.forEach((result) => {
        if (result.status === 'rejected') {
          console.error('Telegram error:', result.reason);
        }
      });
    } else {
      console.error('BOT_TOKEN is missing. Check the secret in Cloudflare.');
    }

    return jsonResponse({ success: true, orderNumber });
  } catch (err) {
    return jsonResponse({ success: false, error: err.message }, 500);
  }
}
