/**
 * Glimpse Unified Analytics & Meta Pixel Tracker (tracker.js)
 * Tracks every customer step to BOTH Cloudflare D1 (/api/analytics/event)
 * AND Meta Pixel (1656239362300196):
 * - PAGE_VIEW (with UTM source/campaign & referrer attribution)
 * - PRODUCT_VIEW (product page views per perfume)
 * - ADD_TO_CART (every add-to-cart + upsell detection)
 * - UPSELL_CLICK (in-cart free-shipping upsell clicks)
 * - CHECKOUT_START (checkout initiation)
 * - PURCHASE_SUCCESS (verified /api/checkout completion)
 * - DWELL_TIME (time spent per page)
 */
(function () {
  'use strict';

  var ENDPOINT = '/api/analytics/event';
  var SESSION_STORAGE_KEY = 'glimpse_analytics_session_id';
  var UTM_STORAGE_KEY = 'glimpse_analytics_utm';
  var PIXEL_ID = '1656239362300196';
  var TIKTOK_PIXEL_ID = 'DCPGAGJC77U3NG9AOPD0';
  var CURRENCY = 'EGP';

  function getOrCreateSessionId() {
    var sid = null;
    try { sid = sessionStorage.getItem(SESSION_STORAGE_KEY); } catch (e) {}
    if (!sid) {
      var rand = Math.random().toString(36).substring(2, 10);
      var time = Date.now().toString(36);
      sid = 's_' + time + '_' + rand;
      try { sessionStorage.setItem(SESSION_STORAGE_KEY, sid); } catch (e) {}
    }
    return sid;
  }

  function readUtmParams() {
    var out = {};
    try {
      var saved = sessionStorage.getItem(UTM_STORAGE_KEY);
      if (saved) out = JSON.parse(saved) || {};
    } catch (e) {}
    try {
      var params = new URLSearchParams(window.location.search);
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach(function (k) {
        var v = params.get(k);
        if (v) out[k] = v.slice(0, 120);
      });
      if (params.get('fbclid') && !out.utm_source) out.utm_source = 'facebook';
      if (params.get('ttclid') && !out.utm_source) out.utm_source = 'tiktok';
      if (Object.keys(out).length) sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(out));
    } catch (e) {}
    return out;
  }

  var sessionId = getOrCreateSessionId();
  var utm = readUtmParams();
  var currentPage = window.location.pathname + window.location.search;

  function sendAnalytics(payload) {
    var bodyStr = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      try {
        var blob = new Blob([bodyStr], { type: 'application/json' });
        if (navigator.sendBeacon(ENDPOINT, blob)) return true;
      } catch (err) {}
    }
    if (window.fetch) {
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyStr,
        keepalive: true
      }).catch(function () {});
      return true;
    }
    return false;
  }

  function trackEvent(eventType, metadata, extraFields) {
    var payload = Object.assign({
      eventType: eventType,
      sessionId: sessionId,
      page: currentPage,
      referrer: document.referrer || '',
      dwellTime: 0,
      metadata: Object.assign({}, utm, metadata || {}),
      timestamp: new Date().toISOString()
    }, extraFields || {});
    return sendAnalytics(payload);
  }

  // 1. PAGE_VIEW
  var pageViewLogged = false;
  function trackPageView() {
    if (pageViewLogged) return;
    pageViewLogged = true;
    trackEvent('PAGE_VIEW', {
      title: document.title,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      language: navigator.language || ''
    });
  }

  // 2. DWELL_TIME
  var sessionStartTime = Date.now();
  var accumulatedDwellSeconds = 0;
  var isCurrentlyVisible = !document.hidden;

  function recordVisibleSegment() {
    if (isCurrentlyVisible) {
      var now = Date.now();
      var elapsed = Math.round((now - sessionStartTime) / 1000);
      if (elapsed > 0) accumulatedDwellSeconds += elapsed;
      sessionStartTime = now;
    }
  }

  function flushDwellTime() {
    recordVisibleSegment();
    if (accumulatedDwellSeconds < 1) return;
    trackEvent('DWELL_TIME', { totalSeconds: accumulatedDwellSeconds }, { dwellTime: accumulatedDwellSeconds });
    accumulatedDwellSeconds = 0;
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      isCurrentlyVisible = false;
      flushDwellTime();
    } else {
      isCurrentlyVisible = true;
      sessionStartTime = Date.now();
    }
  });
  window.addEventListener('pagehide', flushDwellTime);
  window.addEventListener('beforeunload', flushDwellTime);

  function trackAddToCart(item) {
    return trackEvent('ADD_TO_CART', {
      id: (item && item.id) || '',
      name: (item && item.name) || '',
      price: (item && item.price) || 0,
      qty: (item && item.qty) || 1
    });
  }

  function trackPurchaseSuccess(order) {
    return trackEvent('PURCHASE_SUCCESS', {
      orderNumber: (order && order.orderNumber) || '',
      total: (order && order.total) || 0,
      currency: CURRENCY,
      paymentMethod: (order && order.paymentMethod) || '',
      itemCount: (order && order.itemCount) || 0
    });
  }

  window.GlimpseTracker = {
    sessionId: sessionId,
    trackEvent: trackEvent,
    trackPageView: trackPageView,
    trackAddToCart: trackAddToCart,
    trackPurchaseSuccess: trackPurchaseSuccess,
    flushDwellTime: flushDwellTime
  };

  function onReady(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  onReady(trackPageView);

  // Meta Pixel bootstrap (deduplicated with <head>)
  if (!window.fbq) {
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = !0;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e);
      t.async = !0;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  }
  if (!window.__glimpseMetaPixelInit) {
    window.__glimpseMetaPixelInit = true;
    window.fbq('init', PIXEL_ID);
    window.fbq('track', 'PageView');
  }

  function safeFbq(eventName, params) {
    try { window.fbq('track', eventName, params || {}); } catch (e) {}
  }

  // TikTok Pixel bootstrap (deduplicated with <head>)
  if (!window.ttq) {
    !function (w, d, t) {
      w.TiktokAnalyticsObject = t;
      var ttq = w[t] = w[t] || [];
      ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie', 'holdConsent', 'revokeConsent', 'grantConsent'];
      ttq.setAndDefer = function (obj, fn) {
        obj[fn] = function () { obj.push([fn].concat(Array.prototype.slice.call(arguments, 0))); };
      };
      for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
      ttq.instance = function (id) {
        for (var e = ttq._i[id] || [], n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]);
        return e;
      };
      ttq.load = function (e, n) {
        var r = 'https://analytics.tiktok.com/i18n/pixel/events.js';
        ttq._i = ttq._i || {}; ttq._i[e] = []; ttq._i[e]._u = r;
        ttq._t = ttq._t || {}; ttq._t[e] = +new Date();
        ttq._o = ttq._o || {}; ttq._o[e] = n || {};
        var s = d.createElement('script'); s.type = 'text/javascript'; s.async = !0; s.src = r + '?sdkid=' + e + '&lib=' + t;
        var first = d.getElementsByTagName('script')[0]; first.parentNode.insertBefore(s, first);
      };
    }(window, document, 'ttq');
  }
  if (!window.__glimpseTikTokPixelInit) {
    window.__glimpseTikTokPixelInit = true;
    try {
      window.ttq.load(TIKTOK_PIXEL_ID);
      window.ttq.page();
    } catch (e) {}
  }

  function safeTtq(eventName, params) {
    try {
      if (window.ttq && typeof window.ttq.track === 'function') {
        window.ttq.track(eventName, params || {});
      }
    } catch (e) {}
  }

  function toTikTokContents(items) {
    return (Array.isArray(items) ? items : []).map(function (item) {
      return {
        content_id: String(item.id || ''),
        content_type: 'product',
        content_name: String(item.name || ''),
        price: num(item.price),
        quantity: num(item.quantity || item.qty) || 1
      };
    });
  }

  function num(v) {
    var n = Number(v);
    return isFinite(n) && n > 0 ? n : 0;
  }

  function parseAmount(text) {
    var cleaned = String(text == null ? '' : text).replace(/[^0-9.]/g, '');
    return num(parseFloat(cleaned));
  }

  function toContents(items) {
    return (Array.isArray(items) ? items : []).map(function (item) {
      var qty = num(item.quantity || item.qty) || 1;
      return {
        id: String(item.id || ''),
        item_name: String(item.name || ''),
        item_price: num(item.price),
        quantity: qty
      };
    });
  }

  var path = window.location.pathname.toLowerCase();
  var isProductPage = path.indexOf('product.html') !== -1 || path.indexOf('/product') !== -1;
  var isCheckoutPage = path.indexOf('checkout.html') !== -1 || path.indexOf('/checkout') !== -1;

  // 3. PRODUCT_VIEW + Meta ViewContent
  if (isProductPage) {
    var viewContentSent = false;
    function sendProductView() {
      if (viewContentSent) return true;
      var nameEl = document.getElementById('product-name');
      var priceEl = document.getElementById('product-price');
      if (!nameEl || !nameEl.textContent.trim()) return false;
      viewContentSent = true;

      var params = new URLSearchParams(window.location.search);
      var id = params.get('id') || 'oud-al-ameer';
      var name = nameEl.textContent.trim();
      var value = priceEl ? parseAmount(priceEl.textContent) : 0;

      trackEvent('PRODUCT_VIEW', { id: id, name: name, price: value });
      safeFbq('ViewContent', {
        content_ids: [id],
        content_name: name,
        content_type: 'product',
        value: value,
        currency: CURRENCY
      });
      safeTtq('ViewContent', {
        contents: [{
          content_id: id,
          content_type: 'product',
          content_name: name,
          price: value,
          quantity: 1
        }],
        value: value,
        currency: CURRENCY
      });
      return true;
    }

    onReady(function () {
      if (sendProductView()) return;
      var checks = 0;
      var timer = setInterval(function () {
        checks += 1;
        if (sendProductView() || checks > 40) clearInterval(timer);
      }, 100);
    });
  }

  // 4. ADD_TO_CART (both D1 analytics + Meta Pixel)
  if (window.GlimpseCart && typeof window.GlimpseCart.addToCart === 'function') {
    var originalAddToCart = window.GlimpseCart.addToCart;
    window.GlimpseCart.addToCart = function (item) {
      var result = originalAddToCart.apply(this, arguments);
      try {
        var p = item || {};
        var qty = num(p.qty) || 1;
        var unitPrice = num(p.price);
        trackAddToCart({ id: String(p.id || ''), name: String(p.name || ''), price: unitPrice, qty: qty });
        safeFbq('AddToCart', {
          content_ids: [String(p.id || '')],
          content_name: String(p.name || ''),
          content_type: 'product',
          value: unitPrice * qty,
          currency: CURRENCY,
          num_items: qty
        });
        safeTtq('AddToCart', {
          contents: [{
            content_id: String(p.id || ''),
            content_type: 'product',
            content_name: String(p.name || ''),
            price: unitPrice,
            quantity: qty
          }],
          value: unitPrice * qty,
          currency: CURRENCY
        });
      } catch (e) {}
      return result;
    };
  }

  // Track in-cart upsell clicks
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('.cart-upsell-add') : null;
    if (!btn) return;
    trackEvent('UPSELL_CLICK', {
      id: btn.getAttribute('data-upsell-id') || '',
      name: btn.getAttribute('data-upsell-name') || ''
    });
  }, true);

  // 5. CHECKOUT_START + Meta InitiateCheckout
  if (isCheckoutPage) {
    onReady(function () {
      var cart = (window.GlimpseCart && typeof window.GlimpseCart.getCart === 'function')
        ? window.GlimpseCart.getCart()
        : [];
      if (!Array.isArray(cart) || !cart.length) return;

      var contents = toContents(cart);
      var value = contents.reduce(function (sum, item) { return sum + item.item_price * item.quantity; }, 0);
      var numItems = contents.reduce(function (sum, item) { return sum + item.quantity; }, 0);

      trackEvent('CHECKOUT_START', { itemCount: numItems, subtotal: value });
      safeFbq('InitiateCheckout', {
        content_ids: contents.map(function (i) { return i.id; }),
        content_name: contents.map(function (i) { return i.item_name; }).join(', '),
        content_type: 'product',
        contents: contents,
        num_items: numItems,
        value: value,
        currency: CURRENCY
      });
      safeTtq('InitiateCheckout', {
        contents: toTikTokContents(cart),
        value: value,
        currency: CURRENCY
      });
    });
  }

  // 6. PURCHASE_SUCCESS + Meta Purchase
  function sendPurchase(backendPayload, result) {
    var items = (backendPayload && backendPayload.items) || [];
    var contents = toContents(items);
    var value = 0;
    if (result && result.total != null) value = num(result.total);
    if (!value && backendPayload && backendPayload.totalPrice != null) {
      value = parseAmount(String(backendPayload.totalPrice).replace(/EGP/gi, ''));
    }
    if (!value && window.glimpseCheckout && typeof window.glimpseCheckout.totals === 'function') {
      try { value = num(window.glimpseCheckout.totals().total); } catch (e) {}
    }
    var numItems = contents.reduce(function (sum, item) { return sum + item.quantity; }, 0);
    var orderNumber = (result && result.orderNumber) ||
      (document.getElementById('display-order-number') || {}).textContent || '';

    trackPurchaseSuccess({
      orderNumber: String(orderNumber).replace(/^#/, '').trim(),
      total: value,
      paymentMethod: (backendPayload && backendPayload.paymentMethod) || '',
      itemCount: numItems
    });
    safeFbq('Purchase', {
      content_ids: contents.map(function (i) { return i.id; }),
      content_name: contents.map(function (i) { return i.item_name; }).join(', '),
      content_type: 'product',
      contents: contents,
      num_items: numItems,
      value: value,
      currency: CURRENCY,
      order_id: String(orderNumber).replace(/^#/, '').trim()
    });
    var ttContents = toTikTokContents(items);
    safeTtq('PlaceAnOrder', {
      contents: ttContents,
      value: value,
      currency: CURRENCY
    });
    safeTtq('CompletePayment', {
      contents: ttContents,
      value: value,
      currency: CURRENCY
    });
  }

  if (isCheckoutPage && typeof window.fetch === 'function') {
    var originalFetch = window.fetch;
    window.fetch = function (input, init) {
      var url = typeof input === 'string'
        ? input
        : (input && typeof input.url === 'string' ? input.url : '');
      var isCheckoutRequest = String(url).indexOf('/api/checkout') !== -1;
      var requestPayload = null;

      if (isCheckoutRequest && init && init.body) {
        try {
          requestPayload = typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
        } catch (e) { requestPayload = null; }
      }

      return originalFetch.apply(this, arguments).then(function (response) {
        if (isCheckoutRequest && response && response.ok) {
          return response.clone().json().then(function (result) {
            if (result && result.success) sendPurchase(requestPayload, result);
          }).catch(function () {}).then(function () { return response; });
        }
        return response;
      });
    };
  }
})();
