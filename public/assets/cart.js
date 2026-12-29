/* Glimpse — shared cart logic with Free Shipping on 2+ bottles and in-stock pair upsell. */
(function () {
  const CART_KEY = 'glimpse_cart';
  let FREE_SHIPPING_MIN_QTY = 2;
  let SHIPPING_FEE = 100;

  // Sync live shipping settings from admin panel without blocking UI
  fetch('/api/settings', { headers: { Accept: 'application/json' } })
    .then(r => r.ok ? r.json() : null)
    .then(data => {
      if (!data || !data.settings) return;
      const s = data.settings;
      if (s.shipping_fee !== '' && s.shipping_fee != null) {
        const fee = parseInt(s.shipping_fee, 10);
        if (!isNaN(fee) && fee >= 0) SHIPPING_FEE = fee;
      }
      if (s.free_shipping_min_qty !== '' && s.free_shipping_min_qty != null) {
        const minQty = parseInt(s.free_shipping_min_qty, 10);
        if (!isNaN(minQty) && minQty >= 0) FREE_SHIPPING_MIN_QTY = minQty;
      }
      renderCart();
    })
    .catch(() => {});

  const PRODUCT_IMAGES = {
    'portofino': 'assets/Portofino no notes.webp',
    'tropical-chill': 'assets/tc no notes.webp',
    'cold-fire': 'assets/cold fire.webp',
    'oud-al-ameer': 'assets/Oud Al-Ameer.webp',
    'chilled-apple': 'assets/Chilled Apple.webp?v=3',
    'bold-and-sweet': 'assets/Bold & Sweet.webp?v=3'
  };

  const IN_STOCK_FALLBACK = {
    'oud-al-ameer': {
      id: 'oud-al-ameer',
      name: 'Oud Al-Ameer',
      price: 799,
      sub: '48+ hrs · Oud Maracujá',
      image: 'assets/Oud Al-Ameer.webp',
      inStock: true
    },
    'bold-and-sweet': {
      id: 'bold-and-sweet',
      name: 'Bold & Sweet',
      price: 799,
      sub: '24+ hrs · PDM Althaïr',
      image: 'assets/Bold & Sweet.webp?v=3',
      inStock: true
    },
    'chilled-apple': {
      id: 'chilled-apple',
      name: 'Chilled Apple',
      price: 799,
      sub: '10+ hrs · Kilian Apple Brandy',
      image: 'assets/Chilled Apple.webp?v=3',
      inStock: true
    },
    'tropical-chill': {
      id: 'tropical-chill',
      name: 'Tropical Chill',
      price: 799,
      sub: '10+ hrs · LV Pacific Chill',
      image: 'assets/tc no notes.webp',
      inStock: true
    }
  };

  const PAIR_PREFERENCE = {
    'oud-al-ameer': ['bold-and-sweet', 'chilled-apple', 'tropical-chill'],
    'bold-and-sweet': ['oud-al-ameer', 'chilled-apple', 'tropical-chill'],
    'chilled-apple': ['bold-and-sweet', 'oud-al-ameer', 'tropical-chill'],
    'tropical-chill': ['oud-al-ameer', 'bold-and-sweet', 'chilled-apple']
  };

  function getDisplayImage(item) {
    return PRODUCT_IMAGES[item.id] || item.image || 'assets/logo.webp';
  }

  function getCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveCart(cart) {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {}
    renderCart();
  }

  function addToCart(item) {
    const cart = getCart();
    const existing = cart.find(i => i.id === item.id);
    if (existing) {
      existing.qty += (Number(item.qty) || 1);
    } else {
      cart.push(Object.assign({}, item, { qty: Number(item.qty) || 1 }));
    }
    saveCart(cart);
  }

  function removeFromCart(id) {
    saveCart(getCart().filter(i => i.id !== id));
  }

  function setQty(id, qty) {
    const cart = getCart();
    const item = cart.find(i => i.id === id);
    if (item) item.qty = Math.max(1, qty);
    saveCart(cart);
  }

  function clearCart() {
    saveCart([]);
  }

  function formatPrice(n) {
    return Number(n || 0).toLocaleString('en-US') + ' EGP';
  }

  function getSubtotal() {
    return getCart().reduce((sum, i) => sum + (Number(i.price) || 0) * (Number(i.qty) || 1), 0);
  }

  function getCount() {
    return getCart().reduce((sum, i) => sum + (Number(i.qty) || 1), 0);
  }

  function qualifiesFreeShipping(qtyOverride) {
    if (FREE_SHIPPING_MIN_QTY <= 0) return false;
    const count = typeof qtyOverride === 'number' ? qtyOverride : getCount();
    return count >= FREE_SHIPPING_MIN_QTY;
  }

  function getUpsellCandidate(cart) {
    if (!cart || cart.length === 0) return null;
    const inCartIds = new Set(cart.map(i => i.id));
    const live = window.GLIMPSE_PRODUCTS || {};
    const primaryId = cart[0].id;
    const order = PAIR_PREFERENCE[primaryId] || ['oud-al-ameer', 'bold-and-sweet', 'chilled-apple', 'tropical-chill'];

    for (let i = 0; i < order.length; i++) {
      const id = order[i];
      if (inCartIds.has(id)) continue;
      const liveItem = live[id];
      if (liveItem && liveItem.inStock === false) continue;
      const fallback = IN_STOCK_FALLBACK[id];
      if (!fallback && !liveItem) continue;
      const livePrice = liveItem ? Number(liveItem.priceValue != null ? liveItem.priceValue : liveItem.price) : NaN;
      return {
        id: id,
        name: (liveItem && liveItem.name) || fallback.name,
        price: (!isNaN(livePrice) && livePrice > 0) ? livePrice : (fallback ? fallback.price : 799),
        sub: fallback ? fallback.sub : (liveItem.inspired || '50 ml Eau de Parfum'),
        image: PRODUCT_IMAGES[id] || (liveItem && liveItem.image) || (fallback && fallback.image) || 'assets/logo.webp'
      };
    }
    return null;
  }

  function ensureEnhancedMarkup(panel) {
    if (!panel) return;
    // Wrap h4 in header with close button
    if (!panel.querySelector('.cart-panel-head')) {
      const h4 = panel.querySelector('h4');
      if (h4) {
        const head = document.createElement('div');
        head.className = 'cart-panel-head';
        h4.parentNode.insertBefore(head, h4);
        head.appendChild(h4);

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'cart-close-btn';
        closeBtn.setAttribute('aria-label', 'Close cart');
        closeBtn.textContent = '×';
        closeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          closeCart();
        });
        head.appendChild(closeBtn);
      }
    }

    // Add Free Shipping Progress Bar right below header
    if (!panel.querySelector('#cart-free-ship')) {
      const head = panel.querySelector('.cart-panel-head');
      const bar = document.createElement('div');
      bar.id = 'cart-free-ship';
      bar.className = 'cart-free-ship';
      bar.innerHTML =
        '<div class="cart-free-ship-text" id="cart-free-ship-text"></div>' +
        '<div class="cart-free-ship-track"><div class="cart-free-ship-fill" id="cart-free-ship-fill"></div></div>';
      if (head && head.nextSibling) {
        panel.insertBefore(bar, head.nextSibling);
      } else {
        panel.prepend(bar);
      }
    }

    // Add Upsell Container right before subtotal row
    if (!panel.querySelector('#cart-upsell')) {
      const subtotalRow = panel.querySelector('.cart-subtotal-row');
      const upsell = document.createElement('div');
      upsell.id = 'cart-upsell';
      upsell.className = 'cart-upsell';
      upsell.style.display = 'none';
      if (subtotalRow) {
        panel.insertBefore(upsell, subtotalRow);
      }
    }
  }

  function openCart() {
    const panel = document.getElementById('cart-panel');
    if (panel) panel.classList.add('open');
  }

  function closeCart() {
    const panel = document.getElementById('cart-panel');
    if (panel) panel.classList.remove('open');
  }

  function renderCart() {
    const cart = getCart();
    const panel = document.getElementById('cart-panel');
    ensureEnhancedMarkup(panel);

    const badge = document.getElementById('cart-badge');
    const itemsEl = document.getElementById('cart-items');
    const emptyEl = document.getElementById('cart-empty');
    const subtotalEl = document.getElementById('cart-subtotal-value');
    const checkoutBtn = document.getElementById('cart-checkout-btn');
    const shipNote = panel ? panel.querySelector('.cart-shipping-note') : null;
    const freeBar = document.getElementById('cart-free-ship');
    const freeText = document.getElementById('cart-free-ship-text');
    const freeFill = document.getElementById('cart-free-ship-fill');
    const upsellEl = document.getElementById('cart-upsell');

    const count = getCount();
    const isFree = qualifiesFreeShipping(count);

    if (badge) {
      badge.textContent = count;
      badge.style.display = count > 0 ? 'flex' : 'none';
    }

    if (!itemsEl) return;

    // Update Free Shipping progress bar
    if (freeBar && freeText && freeFill) {
      if (FREE_SHIPPING_MIN_QTY <= 0) {
        freeBar.style.display = 'none';
      } else {
        freeBar.style.display = 'block';
        freeBar.classList.toggle('unlocked', isFree);
        const left = Math.max(0, FREE_SHIPPING_MIN_QTY - count);
        const pct = Math.min(100, Math.round((count / FREE_SHIPPING_MIN_QTY) * 100));
        if (count === 0) {
          freeText.innerHTML = '<span>Free shipping on <strong>' + FREE_SHIPPING_MIN_QTY + '+ bottles</strong></span><span>0 / ' + FREE_SHIPPING_MIN_QTY + '</span>';
          freeFill.style.width = '0%';
        } else if (left > 0) {
          freeText.innerHTML = '<span>Add <strong>' + left + ' more ' + (left === 1 ? 'bottle' : 'bottles') + '</strong> for <span class="ship-accent">FREE SHIPPING</span></span><span>' + count + ' / ' + FREE_SHIPPING_MIN_QTY + '</span>';
          freeFill.style.width = pct + '%';
        } else {
          freeText.innerHTML = '<span><strong>FREE SHIPPING</strong> unlocked</span><span>✓</span>';
          freeFill.style.width = '100%';
        }
      }
    }

    if (cart.length === 0) {
      itemsEl.innerHTML = '';
      if (emptyEl) emptyEl.style.display = 'block';
      if (checkoutBtn) checkoutBtn.classList.add('disabled');
      if (upsellEl) { upsellEl.style.display = 'none'; upsellEl.innerHTML = ''; }
      if (shipNote) {
        shipNote.textContent = FREE_SHIPPING_MIN_QTY > 0
          ? SHIPPING_FEE + ' EGP flat shipping · Free on ' + FREE_SHIPPING_MIN_QTY + '+ bottles'
          : SHIPPING_FEE + ' EGP flat shipping';
        shipNote.classList.remove('is-free');
      }
    } else {
      if (emptyEl) emptyEl.style.display = 'none';
      if (checkoutBtn) checkoutBtn.classList.remove('disabled');
      itemsEl.innerHTML = cart.map(i => `
        <div class="cart-item" data-id="${i.id}">
          <img src="${getDisplayImage(i)}" alt="${i.name}" onerror="this.onerror=null; this.src='assets/logo.webp';">
          <div class="cart-item-info">
            <div class="cart-item-name">${i.name}</div>
            <div class="cart-item-price">${formatPrice(i.price)}</div>
            <div class="cart-item-qty">
              <button type="button" class="cart-qty-btn" data-action="minus" data-id="${i.id}" aria-label="Decrease quantity">–</button>
              <span>${i.qty}</span>
              <button type="button" class="cart-qty-btn" data-action="plus" data-id="${i.id}" aria-label="Increase quantity">+</button>
            </div>
          </div>
          <button type="button" class="cart-remove" data-id="${i.id}" aria-label="Remove item">×</button>
        </div>
      `).join('');

      if (shipNote) {
        if (isFree) {
          shipNote.textContent = 'Free shipping applied (' + FREE_SHIPPING_MIN_QTY + '+ bottles)';
          shipNote.classList.add('is-free');
        } else {
          shipNote.textContent = FREE_SHIPPING_MIN_QTY > 0
            ? '+ ' + SHIPPING_FEE + ' EGP shipping · Free on ' + FREE_SHIPPING_MIN_QTY + '+ bottles'
            : '+ ' + SHIPPING_FEE + ' EGP shipping at checkout';
          shipNote.classList.remove('is-free');
        }
      }

      // Show clean 1-click complementary upsell when 1 bottle away from Free Shipping
      if (upsellEl) {
        const candidate = (FREE_SHIPPING_MIN_QTY > 0 && count === FREE_SHIPPING_MIN_QTY - 1) ? getUpsellCandidate(cart) : null;
        if (candidate) {
          upsellEl.style.display = 'block';
          upsellEl.innerHTML =
            '<div class="cart-upsell-label">Add 1 more to unlock free shipping</div>' +
            '<div class="cart-upsell-card">' +
              '<img src="' + candidate.image + '" alt="' + candidate.name + '" onerror="this.onerror=null; this.src=\'assets/logo.webp\';">' +
              '<div class="cart-upsell-meta">' +
                '<div class="cart-upsell-name">' + candidate.name + '</div>' +
                '<div class="cart-upsell-sub">' + candidate.sub + ' · ' + formatPrice(candidate.price) + '</div>' +
              '</div>' +
              '<button type="button" class="cart-upsell-add" data-upsell-id="' + candidate.id + '" data-upsell-name="' + candidate.name + '">+ Add</button>' +
            '</div>';
        } else {
          upsellEl.style.display = 'none';
          upsellEl.innerHTML = '';
        }
      }
    }

    if (subtotalEl) subtotalEl.textContent = formatPrice(getSubtotal());
    document.dispatchEvent(new CustomEvent('cart:updated'));
  }

  // Event delegation for qty +/-, remove, and upsell inside cart panel (stopPropagation prevents auto-close!)
  document.addEventListener('click', (e) => {
    const minus = e.target.closest ? e.target.closest('[data-action="minus"]') : null;
    const plus = e.target.closest ? e.target.closest('[data-action="plus"]') : null;
    const remove = e.target.closest ? e.target.closest('.cart-remove') : null;
    const upsellBtn = e.target.closest ? e.target.closest('.cart-upsell-add') : null;

    if (minus) {
      e.stopPropagation();
      const item = getCart().find(i => i.id === minus.dataset.id);
      if (item) { item.qty <= 1 ? removeFromCart(item.id) : setQty(item.id, item.qty - 1); }
      return;
    }
    if (plus) {
      e.stopPropagation();
      const item = getCart().find(i => i.id === plus.dataset.id);
      if (item) setQty(item.id, item.qty + 1);
      return;
    }
    if (remove) {
      e.stopPropagation();
      removeFromCart(remove.dataset.id);
      return;
    }
    if (upsellBtn) {
      e.stopPropagation();
      const id = upsellBtn.getAttribute('data-upsell-id');
      const live = (window.GLIMPSE_PRODUCTS && window.GLIMPSE_PRODUCTS[id]) || null;
      const fallback = IN_STOCK_FALLBACK[id] || null;
      if (live || fallback) {
        const livePrice = live ? Number(live.priceValue != null ? live.priceValue : live.price) : NaN;
        addToCart({
          id: id,
          name: (live && live.name) || fallback.name,
          price: (!isNaN(livePrice) && livePrice > 0) ? livePrice : (fallback ? fallback.price : 799),
          image: PRODUCT_IMAGES[id] || (live && live.image) || (fallback && fallback.image) || 'assets/logo.webp',
          qty: 1
        });
      }
    }
  });

  // Open / close the dropdown panel
  document.addEventListener('DOMContentLoaded', () => {
    renderCart();
    const toggle = document.getElementById('cart-toggle');
    const panel = document.getElementById('cart-panel');
    if (toggle && panel) {
      toggle.addEventListener('click', (e) => {
        e.stopPropagation();
        panel.classList.toggle('open');
      });
      document.addEventListener('click', (e) => {
        const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
        const insidePanel = path.includes(panel) || panel.contains(e.target);
        const insideToggle = path.includes(toggle) || toggle.contains(e.target);
        if (!insidePanel && !insideToggle) {
          panel.classList.remove('open');
        }
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeCart();
      });
    }
  });

  function generateOrderNumber() {
    const ts = Date.now().toString(36).toUpperCase();
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    return 'GL-' + ts + rand;
  }

  function flyToCart(imgSrc, startRect) {
    const cartBtn = document.getElementById('cart-toggle');
    if (!cartBtn) return;
    const endRect = cartBtn.getBoundingClientRect();

    const flyer = document.createElement('img');
    flyer.src = imgSrc;
    Object.assign(flyer.style, {
      position: 'fixed',
      left: startRect.left + 'px',
      top: startRect.top + 'px',
      width: startRect.width + 'px',
      height: startRect.height + 'px',
      objectFit: 'contain',
      borderRadius: '6px',
      zIndex: '9999',
      pointerEvents: 'none',
      transition: 'transform .55s cubic-bezier(.4,0,.2,1), opacity .55s ease'
    });
    document.body.appendChild(flyer);
    flyer.getBoundingClientRect();

    const dx = (endRect.left + endRect.width / 2) - (startRect.left + startRect.width / 2);
    const dy = (endRect.top + endRect.height / 2) - (startRect.top + startRect.height / 2);

    requestAnimationFrame(() => {
      flyer.style.transform = `translate(${dx}px, ${dy}px) scale(0.12)`;
      flyer.style.opacity = '0.2';
    });

    flyer.addEventListener('transitionend', () => {
      flyer.remove();
      cartBtn.classList.add('cart-bump');
      setTimeout(() => cartBtn.classList.remove('cart-bump'), 350);
    });
  }

  window.GlimpseCart = {
    getCart, saveCart, addToCart, removeFromCart, setQty, clearCart, getSubtotal, getCount, renderCart,
    qualifiesFreeShipping, openCart, closeCart,
    formatPrice, generateOrderNumber, flyToCart, getDisplayImage
  };
})();
