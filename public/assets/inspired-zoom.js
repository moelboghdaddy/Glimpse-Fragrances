/* Original-fragrance thumbnail: hover/touch pop + animated tap-to-zoom preview. */
(function () {
  'use strict';

  var SELECTOR = '[data-inspire-zoom]';
  var box = null;
  var boxImg = null;
  var boxName = null;
  var inner = null;
  var lastFocus = null;
  var activeThumb = null;
  var closing = false;

  function buildBox() {
    if (box) return;

    box = document.createElement('div');
    box.className = 'inspire-lightbox';
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Original fragrance preview');

    inner = document.createElement('div');
    inner.className = 'inspire-lightbox-inner';
    inner.style.position = 'relative';

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'inspire-lightbox-close';
    closeBtn.setAttribute('aria-label', 'Close preview');
    closeBtn.textContent = '×';
    closeBtn.style.cssText = 'position:absolute;top:8px;right:10px;width:30px;height:30px;border:none;background:transparent;color:#666;font-size:22px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;';
    closeBtn.addEventListener('click', function (event) {
      event.stopPropagation();
      close();
    });

    boxImg = document.createElement('img');
    boxImg.className = 'inspire-lightbox-img';
    boxImg.alt = '';

    var cap = document.createElement('div');
    cap.className = 'inspire-lightbox-cap';

    var kicker = document.createElement('span');
    kicker.className = 'inspire-lightbox-kicker';
    kicker.textContent = 'Original fragrance';

    boxName = document.createElement('span');
    boxName.className = 'inspire-lightbox-name';

    var hint = document.createElement('span');
    hint.style.cssText = 'display:block;margin-top:8px;font-style:normal;font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:#999;';
    hint.textContent = 'Tap anywhere to close';

    cap.appendChild(kicker);
    cap.appendChild(boxName);
    cap.appendChild(hint);
    inner.appendChild(closeBtn);
    inner.appendChild(boxImg);
    inner.appendChild(cap);
    box.appendChild(inner);
    document.body.appendChild(box);

    box.addEventListener('click', close);
    inner.addEventListener('click', function (event) {
      event.stopPropagation();
      close();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' || event.key === 'Esc') close();
    });
  }

  function clearAnimations() {
    if (!box) return;
    box.getAnimations().forEach(function (a) { a.cancel(); });
    inner.getAnimations().forEach(function (a) { a.cancel(); });
  }

  /* Grow the preview card out of the thumbnail so the zoom reads as one motion. */
  function zoomFromThumb(thumb) {
    if (!inner.animate) return;

    var tr = thumb.getBoundingClientRect();
    var ir = inner.getBoundingClientRect();
    var dx = (tr.left + tr.width / 2) - (ir.left + ir.width / 2);
    var dy = (tr.top + tr.height / 2) - (ir.top + ir.height / 2);
    var scale = Math.max(0.08, Math.min(0.6, tr.height / ir.height));

    inner.animate([
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + scale + ')', opacity: 0.3 },
      { transform: 'translate(0, 0) scale(1)', opacity: 1 }
    ], {
      duration: 460,
      easing: 'cubic-bezier(.18, .86, .28, 1.06)'
    });

    box.animate([
      { opacity: 0 },
      { opacity: 1 }
    ], { duration: 280, easing: 'ease-out' });
  }

  function open(thumb) {
    buildBox();

    var src = thumb.getAttribute('data-src') || thumb.currentSrc || thumb.src;
    var name = thumb.getAttribute('data-name') || thumb.getAttribute('alt') || '';
    boxImg.src = src;
    boxImg.alt = name;
    boxName.textContent = name;

    clearAnimations();
    closing = false;
    activeThumb = thumb;
    lastFocus = document.activeElement;
    box.hidden = false;
    document.documentElement.classList.add('inspire-zoom-open');
    zoomFromThumb(thumb);
  }

  function close() {
    if (!box || box.hidden || closing) return;

    closing = true;
    var thumb = activeThumb;
    activeThumb = null;
    var finished = false;

    function finish() {
      if (finished) return;
      finished = true;
      box.hidden = true;
      boxImg.removeAttribute('src');
      document.documentElement.classList.remove('inspire-zoom-open');
      closing = false;
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    }

    if (!inner.animate || !thumb || !thumb.isConnected) {
      finish();
      return;
    }

    var tr = thumb.getBoundingClientRect();
    var ir = inner.getBoundingClientRect();
    var dx = (tr.left + tr.width / 2) - (ir.left + ir.width / 2);
    var dy = (tr.top + tr.height / 2) - (ir.top + ir.height / 2);
    var scale = Math.max(0.08, Math.min(0.6, tr.height / ir.height));

    clearAnimations();
    var shrink = inner.animate([
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + scale + ')', opacity: 0 }
    ], {
      duration: 280,
      easing: 'cubic-bezier(.4, 0, .7, .32)',
      fill: 'forwards'
    });
    box.animate([
      { opacity: 1 },
      { opacity: 0 }
    ], { duration: 280, easing: 'ease-in', fill: 'forwards' });

    var fallback = setTimeout(finish, 360);
    shrink.onfinish = function () {
      clearTimeout(fallback);
      finish();
    };
  }

  function enhance() {
    var thumbs = document.querySelectorAll(SELECTOR);
    for (var i = 0; i < thumbs.length; i++) {
      var thumb = thumbs[i];
      if (thumb.getAttribute('data-inspire-ready') === 'true') continue;
      thumb.setAttribute('data-inspire-ready', 'true');
      thumb.setAttribute('role', 'button');
      thumb.setAttribute('tabindex', '0');
      thumb.setAttribute('title', 'Tap to zoom');
    }
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var thumb = target.closest(SELECTOR);
    if (!thumb) return;
    event.preventDefault();
    event.stopPropagation();
    open(thumb);
  }, true);

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'Spacebar') return;
    var target = event.target;
    if (!target || !target.closest) return;
    var thumb = target.closest(SELECTOR);
    if (!thumb) return;
    event.preventDefault();
    open(thumb);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enhance);
  } else {
    enhance();
  }
})();
