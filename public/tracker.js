/**
 * Glimpse Analytics Tracker (tracker.js)
 * Automatically tracks:
 * - PAGE_VIEW on initial script execution
 * - DWELL_TIME using navigator.sendBeacon on page visibility change or unload
 * 
 * Provides API for custom events:
 * - window.GlimpseTracker.trackAddToCart(item)
 * - window.GlimpseTracker.trackPurchaseSuccess(order)
 * - window.GlimpseTracker.trackEvent(eventType, metadata)
 */
(function () {
  'use strict';

  const ENDPOINT = '/api/analytics/event';
  const SESSION_STORAGE_KEY = 'glimpse_analytics_session_id';

  // 1. Session ID Management (persists across page navigations in the current tab/session)
  function getOrCreateSessionId() {
    let sid = null;
    try {
      sid = sessionStorage.getItem(SESSION_STORAGE_KEY);
    } catch (e) {}

    if (!sid) {
      const rand = Math.random().toString(36).substring(2, 10);
      const time = Date.now().toString(36);
      sid = `s_${time}_${rand}`;
      try {
        sessionStorage.setItem(SESSION_STORAGE_KEY, sid);
      } catch (e) {}
    }
    return sid;
  }

  const sessionId = getOrCreateSessionId();
  const currentPage = window.location.pathname + window.location.search;

  // 2. Transport Utility (Prefers navigator.sendBeacon, falls back to keepalive fetch)
  function sendAnalytics(payload) {
    const bodyStr = JSON.stringify(payload);

    if (navigator.sendBeacon) {
      try {
        const blob = new Blob([bodyStr], { type: 'application/json' });
        const queued = navigator.sendBeacon(ENDPOINT, blob);
        if (queued) return true;
      } catch (err) {
        // Fall through to fetch
      }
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

    // Fallback: synchronous XMLHttpRequest as last resort during unload
    try {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', ENDPOINT, false);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.send(bodyStr);
      return true;
    } catch (e) {
      return false;
    }
  }

  // 3. Generic Event Tracking
  function trackEvent(eventType, metadata, extraFields) {
    const payload = Object.assign({
      eventType: eventType,
      sessionId: sessionId,
      page: currentPage,
      referrer: document.referrer || '',
      dwellTime: 0,
      metadata: metadata || {},
      timestamp: new Date().toISOString()
    }, extraFields || {});

    return sendAnalytics(payload);
  }

  // 4. Automatic PAGE_VIEW Tracking
  let pageViewLogged = false;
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

  // 5. Automatic DWELL_TIME Tracking
  let sessionStartTime = Date.now();
  let accumulatedDwellSeconds = 0;
  let isCurrentlyVisible = !document.hidden;
  let dwellSent = false;

  function recordVisibleSegment() {
    if (isCurrentlyVisible) {
      const now = Date.now();
      const elapsed = Math.round((now - sessionStartTime) / 1000);
      if (elapsed > 0) {
        accumulatedDwellSeconds += elapsed;
      }
      sessionStartTime = now;
    }
  }

  function flushDwellTime() {
    recordVisibleSegment();
    if (accumulatedDwellSeconds < 1) return;

    trackEvent('DWELL_TIME', {
      totalSeconds: accumulatedDwellSeconds
    }, {
      dwellTime: accumulatedDwellSeconds
    });

    dwellSent = true;
    // Reset accumulated seconds after flush to prevent duplicate aggregation
    accumulatedDwellSeconds = 0;
  }

  // Handle visibility changes (tab switching or minimization)
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      isCurrentlyVisible = false;
      flushDwellTime();
    } else {
      isCurrentlyVisible = true;
      sessionStartTime = Date.now();
    }
  });

  // Handle page exit (closing tab, navigating away)
  window.addEventListener('pagehide', flushDwellTime);
  window.addEventListener('beforeunload', flushDwellTime);

  // 6. Specific E-Commerce Event Trackers
  function trackAddToCart(item) {
    return trackEvent('ADD_TO_CART', {
      id: item.id || '',
      name: item.name || '',
      price: item.price || 0,
      qty: item.qty || 1,
      image: item.image || ''
    });
  }

  function trackPurchaseSuccess(order) {
    return trackEvent('PURCHASE_SUCCESS', {
      orderNumber: order.orderNumber || '',
      subtotal: order.subtotal || 0,
      total: order.total || 0,
      currency: 'EGP',
      paymentMethod: order.paymentMethod || '',
      itemCount: Array.isArray(order.items) ? order.items.length : 0,
      items: order.items || [],
      customerName: order.customerName || '',
      phone: order.phone || ''
    });
  }

  // Expose Global Object
  window.GlimpseTracker = {
    sessionId: sessionId,
    trackEvent: trackEvent,
    trackPageView: trackPageView,
    trackAddToCart: trackAddToCart,
    trackPurchaseSuccess: trackPurchaseSuccess,
    flushDwellTime: flushDwellTime
  };

  // Trigger initial pageview
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', trackPageView);
  } else {
    trackPageView();
  }
})();

/* =========================================================================
   Meta Pixel (ID: 1656239362300196)
   Added alongside the internal Glimpse analytics above — no internal
   tracking payloads, endpoints or event names were changed.

   Standard events:
   - PageView          (automatic on every page that loads tracker.js)
   - ViewContent       (product.html, after product details render)
   - AddToCart         (when window.GlimpseCart.addToCart is called)
   - InitiateCheckout  (checkout.html with items in cart)
   - Purchase          (when /api/checkout responds with success)
   ========================================================================= */
(function () {
  'use strict';

  var PIXEL_ID = '1656239362300196';
  var CURRENCY = 'EGP';

  // Standard Meta Pixel bootstrap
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

  window.fbq('init', PIXEL_ID);
  window.fbq('track', 'PageView');

  function safeTrack(eventName, params) {
    try { window.fbq('track', eventName, params || {}); } catch (e) {}
  }

  function num(v) {
    var n = Number(v);
    return isFinite(n) && n > 0 ? n : 0;
  }

  function parseAmount(text) {
    var cleaned = String(text == null ? '' : text).replace(/[^0-9.]/g, '');
    return num(parseFloat(cleaned));
  }

  function onReady(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  var path = window.location.pathname.toLowerCase();
  var isProductPage = path.indexOf('product.html') !== -1 || path.indexOf('/product') !== -1;
  var isCheckoutPage = path.indexOf('checkout.html') !== -1 || path.indexOf('/checkout') !== -1;

  // 1) ViewContent — product page, once the product details have rendered
  if (isProductPage) {
    var viewContentSent = false;
    function sendViewContent() {
      if (viewContentSent) return true;
      var nameEl = document.getElementById('product-name');
      var priceEl = document.getElementById('product-price');
      if (!nameEl || !nameEl.textContent.trim()) return false;
      viewContentSent = true;

      var params = new URLSearchParams(window.location.search);
      var id = params.get('id') || 'portofino';
      var value = priceEl ? parseAmount(priceEl.textContent) : 0;

      safeTrack('ViewContent', {
        content_ids: [id],
        content_name: nameEl.textContent.trim(),
        content_type: 'product',
        value: value,
        currency: CURRENCY
      });
      return true;
    }

    onReady(function () {
      if (sendViewContent()) return;
      var checks = 0;
      var timer = setInterval(function () {
        checks += 1;
        if (sendViewContent() || checks > 40) clearInterval(timer);
      }, 100);
    });
  }

  // 2) AddToCart — wrap the existing cart API without changing its behaviour
  if (window.GlimpseCart && typeof window.GlimpseCart.addToCart === 'function') {
    var originalAddToCart = window.GlimpseCart.addToCart;
    window.GlimpseCart.addToCart = function (item) {
      var result = originalAddToCart.apply(this, arguments);
      try {
        var p = item || {};
        var qty = num(p.qty) || 1;
        var unitPrice = num(p.price);
        safeTrack('AddToCart', {
          content_ids: [String(p.id || '')],
          content_name: String(p.name || ''),
          content_type: 'product',
          value: unitPrice * qty,
          currency: CURRENCY,
          num_items: qty
        });
      } catch (e) {}
      return result;
    };
  }

  // Helper: build Meta contents array from cart/order items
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

  // 3) InitiateCheckout — entering checkout with items in the cart
  if (isCheckoutPage) {
    onReady(function () {
      var cart = (window.GlimpseCart && typeof window.GlimpseCart.getCart === 'function')
        ? window.GlimpseCart.getCart()
        : [];
      if (!Array.isArray(cart) || !cart.length) return;

      var contents = toContents(cart);
      var value = contents.reduce(function (sum, item) {
        return sum + item.item_price * item.quantity;
      }, 0);
      var numItems = contents.reduce(function (sum, item) {
        return sum + item.quantity;
      }, 0);

      safeTrack('InitiateCheckout', {
        content_ids: contents.map(function (i) { return i.id; }),
        content_name: contents.map(function (i) { return i.item_name; }).join(', '),
        content_type: 'product',
        contents: contents,
        num_items: numItems,
        value: value,
        currency: CURRENCY
      });
    });
  }

  // 4) Purchase — fires only when /api/checkout responds with success
  function sendPurchase(backendPayload, result) {
    var items = (backendPayload && backendPayload.items) || [];
    var contents = toContents(items);
    var value = 0;
    if (backendPayload && backendPayload.totalPrice != null) {
      value = parseAmount(String(backendPayload.totalPrice).replace(/EGP/gi, ''));
    }
    if (!value && window.glimpseCheckout && typeof window.glimpseCheckout.totals === 'function') {
      try { value = num(window.glimpseCheckout.totals().total); } catch (e) {}
    }
    var numItems = contents.reduce(function (sum, item) {
      return sum + item.quantity;
    }, 0);
    var orderNumber = (result && result.orderNumber) ||
      (document.getElementById('display-order-number') || {}).textContent || '';

    safeTrack('Purchase', {
      content_ids: contents.map(function (i) { return i.id; }),
      content_name: contents.map(function (i) { return i.item_name; }).join(', '),
      content_type: 'product',
      contents: contents,
      num_items: numItems,
      value: value,
      currency: CURRENCY,
      order_id: String(orderNumber).replace(/^#/, '').trim()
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
          requestPayload = typeof init.body === 'string'
            ? JSON.parse(init.body)
            : init.body;
        } catch (e) {
          requestPayload = null;
        }
      }

      return originalFetch.apply(this, arguments).then(function (response) {
        if (isCheckoutRequest && response && response.ok) {
          return response.clone().json().then(function (result) {
            if (result && result.success) sendPurchase(requestPayload, result);
          }).catch(function () {}).then(function () {
            return response;
          });
        }
        return response;
      });
    };
  }
})();
