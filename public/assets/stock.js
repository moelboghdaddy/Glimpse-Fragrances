/* Glimpse — hidden stock status.
   The API only ever returns in-stock booleans; quantities stay server-side. */
(function () {
  'use strict';

  var ENDPOINT = '/api/stock';
  var cache = null;
  var pending = null;

  function load() {
    if (cache) return Promise.resolve(cache);
    if (pending) return pending;

    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = controller
      ? setTimeout(function () { controller.abort(); }, 4000)
      : null;

    pending = fetch(ENDPOINT, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal: controller ? controller.signal : undefined
    })
      .then(function (res) {
        return res.ok ? res.json() : null;
      })
      .then(function (data) {
        cache = data && data.inStock ? data.inStock : null;
        return cache;
      })
      .catch(function () {
        return null;
      })
      .then(function (status) {
        if (timer) clearTimeout(timer);
        pending = null;
        return status;
      });

    return pending;
  }

  function cardId(card) {
    var href = card.getAttribute('href') || '';
    var match = href.match(/[?&]id=([^&]+)/);
    if (!match) return null;
    try {
      return decodeURIComponent(match[1]);
    } catch (err) {
      return match[1];
    }
  }

  function setCardState(card, inStock) {
    card.classList.toggle('out-of-stock', !inStock);

    var badge = card.querySelector('.oos-badge');

    if (!inStock) {
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'oos-badge';
        badge.textContent = 'Out of Stock';
        card.insertBefore(badge, card.firstChild);
      }
    } else if (badge) {
      badge.remove();
    }
  }

  function reorderCards(container) {
    if (!container) return;

    var cards = Array.prototype.filter.call(
      container.children,
      function (card) { return card.classList.contains('product-card'); }
    );

    var available = cards.filter(function (card) {
      return !card.classList.contains('out-of-stock');
    });
    var soldOut = cards.filter(function (card) {
      return card.classList.contains('out-of-stock');
    });

    available.concat(soldOut).forEach(function (card) {
      container.appendChild(card);
    });
  }

  function applyToCards() {
    return load().then(function (status) {
      if (!status) return null;

      var cards = document.querySelectorAll('.products .product-card');
      for (var i = 0; i < cards.length; i++) {
        var id = cardId(cards[i]);
        if (id && Object.prototype.hasOwnProperty.call(status, id)) {
          setCardState(cards[i], !!status[id]);
        }
      }

      reorderCards(document.querySelector('.products'));
      return status;
    });
  }

  window.GlimpseStock = {
    load: load,
    applyToCards: applyToCards
  };
})();
