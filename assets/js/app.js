/* ==========================================================================
   رحال — RAHAL
   app.js — الهيدر والفوتر واللغة والسلة وكروت المنتجات
   ========================================================================== */

(function () {
  'use strict';

  var C = window.RAHAL_CONFIG || {};
  var DICT = window.RAHAL_I18N || {};
  var LS_LANG = 'rahal.lang';
  var LS_CART = 'rahal.cart.v1';

  /* ---------------------------------------------------------------- أدوات */
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function getLang() {
    var l = null;
    try { l = localStorage.getItem(LS_LANG); } catch (e) {}
    return l === 'en' ? 'en' : 'ar';
  }

  function isEn() { return getLang() === 'en'; }

  /* نص بلغتين: L({ar:'...', en:'...'}) */
  function L(obj) {
    if (obj == null) return '';
    if (typeof obj === 'string') return obj;
    return (isEn() ? obj.en : obj.ar) || obj.ar || obj.en || '';
  }

  function t(key) { return isEn() ? (DICT[key] || '') : ''; }

  function money(n) {
    var v = Math.round(Number(n) || 0);
    var cur = isEn() ? 'EGP' : 'ج.م';
    return v.toLocaleString('en-US') + ' ' + cur;
  }

  function digits(n) { return String(n == null ? '' : n); }

  function instagramLink() {
    var u = (C.contact && C.contact.instagram || '').replace(/^@/, '');
    return u ? 'https://instagram.com/' + u : '';
  }
  function emailLink() {
    var e = C.contact && C.contact.email || '';
    return e ? 'mailto:' + e : '';
  }

  /* --------------------------------------------------------------- اللغة */
  function applyStaticLang() {
    var en = isEn();
    qsa('[data-i18n]').forEach(function (node) {
      var key = node.getAttribute('data-i18n');
      if (!node.hasAttribute('data-ar')) node.setAttribute('data-ar', node.innerHTML);
      node.innerHTML = en ? (DICT[key] != null ? DICT[key] : node.getAttribute('data-ar')) : node.getAttribute('data-ar');
    });
    qsa('[data-i18n-ph]').forEach(function (node) {
      var key = node.getAttribute('data-i18n-ph');
      if (!node.hasAttribute('data-ar-ph')) node.setAttribute('data-ar-ph', node.getAttribute('placeholder') || '');
      node.setAttribute('placeholder', en ? (DICT[key] || node.getAttribute('data-ar-ph')) : node.getAttribute('data-ar-ph'));
    });
    qsa('[data-i18n-aria]').forEach(function (node) {
      var key = node.getAttribute('data-i18n-aria');
      if (!node.hasAttribute('data-ar-aria')) node.setAttribute('data-ar-aria', node.getAttribute('aria-label') || '');
      node.setAttribute('aria-label', en ? (DICT[key] || node.getAttribute('data-ar-aria')) : node.getAttribute('data-ar-aria'));
    });
    document.documentElement.lang = en ? 'en' : 'ar';
    document.documentElement.dir = en ? 'ltr' : 'rtl';
  }

  function setLang(lang) {
    try { localStorage.setItem(LS_LANG, lang); } catch (e) {}
    applyStaticLang();
    renderTop();
    renderFooter();
    document.dispatchEvent(new CustomEvent('rahal:lang'));
  }

  /* ------------------------------------------------------- الهيدر والفوتر */
  var NAV = [
    { href: 'shop.html', ar: 'المتجر', en: 'Shop', key: 'nav.shop' },
    { href: 'shipping-returns.html', ar: 'الشحن', en: 'Shipping', key: 'nav.shipping' },
    { href: 'size-guide.html', ar: 'المقاسات', en: 'Sizes', key: 'nav.size' },
    { href: 'contact.html', ar: 'تواصل', en: 'Contact', key: 'nav.contact' },
    { href: 'orders.html', ar: 'الطلبات', en: 'Orders', key: 'nav.orders' }
  ];

  function currentPage() {
    var p = location.pathname.split('/').pop() || 'index.html';
    return p;
  }

  function cartCount() {
    return Cart.read().reduce(function (n, i) { return n + (Number(i.qty) || 0); }, 0);
  }

  function renderTop() {
    var mount = qs('#site-top');
    if (!mount) return;
    var en = isEn();
    var page = currentPage();
    var count = cartCount();

    var logo = en
      ? { src: 'images/logo-en-big.png', w: 520, h: 223 }
      : { src: 'images/logo-ar-big.png', w: 600, h: 311 };

    var navHtml = NAV.map(function (n) {
      var label = en ? n.en : n.ar;
      var cur = (page === n.href || (page === '' && n.href === 'index.html')) ? ' aria-current="page"' : '';
      return '<a href="' + n.href + '"' + cur + '>' + esc(label) + '</a>';
    }).join('');

    mount.innerHTML =
      '<header class="site-header">' +
        '<div class="wrap site-header__inner">' +
          '<a class="brand" href="index.html" aria-label="' + (en ? 'Rahal' : 'رحال') + '">' +
            '<img class="brand__logo" src="' + logo.src + '" alt="رحال" width="' + logo.w + '" height="' + logo.h + '" fetchpriority="high">' +
          '</a>' +
          '<div class="header-actions">' +
            '<button class="icon-btn menu-btn" type="button" id="menuBtn" aria-label="' + (en ? 'Menu' : 'القائمة') + '" aria-haspopup="true" aria-expanded="false" aria-controls="siteMenu">' +
              '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="19" r="1.9"/></svg>' +
            '</button>' +
            '<a class="icon-btn" href="cart.html" aria-label="' + (en ? 'Cart' : 'السلة') + '">' +
              '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM3 2h2.2l1 5h12.4l1.6 7.2a2 2 0 0 1-2 2.4H8.1a2 2 0 0 1-2-1.6L4.3 4H3V2Z"/></svg>' +
              '<span class="cart-count" id="cartCount" data-empty="' + (count === 0) + '">' + digits(count) + '</span>' +
            '</a>' +
            '<button class="icon-btn" type="button" id="langBtn" aria-label="' + (en ? 'Switch to Arabic' : 'التبديل للإنجليزي') + '">' +
              (en ? 'ع' : 'EN') +
            '</button>' +
            '<div class="site-menu" id="siteMenu" tabindex="-1" hidden>' +
              '<nav aria-label="' + (en ? 'Main' : 'القائمة') + '">' +
                NAV.map(function (n) {
                  var label = en ? n.en : n.ar;
                  var cur = (page === n.href || (page === '' && n.href === 'index.html')) ? ' aria-current="page"' : '';
                  return '<a class="site-menu__link" href="' + n.href + '"' + cur + '>' + esc(label) + '</a>';
                }).join('') +
              '</nav>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</header>';

    var lb = qs('#langBtn');
    if (lb) lb.addEventListener('click', function () { setLang(isEn() ? 'ar' : 'en'); });

    initMenu();
    initIntroControls();
  }

  /* ------------------------------------------------- قائمة الثلاث نقاط */
  var menuBound = false;

  function menuNodes() {
    return { btn: qs('#menuBtn'), panel: qs('#siteMenu') };
  }

  function menuClose(focusBtn) {
    var n = menuNodes();
    if (!n.btn || !n.panel) return;
    n.panel.hidden = true;
    n.btn.setAttribute('aria-expanded', 'false');
    if (focusBtn) n.btn.focus();
  }

  function menuOpen() {
    var n = menuNodes();
    if (!n.btn || !n.panel) return;
    n.panel.hidden = false;
    n.btn.setAttribute('aria-expanded', 'true');
    n.panel.focus();
  }

  function menuDocClick(e) {
    var n = menuNodes();
    if (!n.btn || !n.panel || n.panel.hidden) return;
    if (n.panel.contains(e.target) || n.btn.contains(e.target)) return;
    menuClose(false);
  }

  function menuKey(e) {
    var n = menuNodes();
    if (!n.btn || !n.panel || n.panel.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); menuClose(true); return; }
    if (e.key !== 'Tab') return;
    var items = [n.btn].concat(Array.prototype.slice.call(n.panel.querySelectorAll('a')));
    var i = items.indexOf(document.activeElement);
    if (e.shiftKey) {
      if (i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
    } else if (i === items.length - 1) {
      e.preventDefault(); items[0].focus();
    }
  }

  function initMenu() {
    var n = menuNodes();
    if (!n.btn || !n.panel) return;
    n.btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (n.panel.hidden) menuOpen(); else menuClose(true);
    });
    n.panel.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) menuClose(false);
    });
    if (!menuBound) {
      document.addEventListener('click', menuDocClick);
      document.addEventListener('keydown', menuKey);
      menuBound = true;
    }
  }

  function renderFooter() {
    var mount = qs('#site-footer');
    if (!mount) return;
    var en = isEn();
    var logo = en
      ? { src: 'images/logo-en-big.png', w: 520, h: 223 }
      : { src: 'images/logo-ar-big.png', w: 600, h: 311 };
    var ig = instagramLink(), mail = emailLink(), wa = (C.contact && C.contact.whatsapp) ? 'https://wa.me/' + C.contact.whatsapp.replace(/\D/g, '') : '';
    var tt = (C.contact && C.contact.tiktok) ? 'https://www.tiktok.com/@' + String(C.contact.tiktok).replace(/^@/, '') : '';
    var pays = [];
    if (C.payments && C.payments.cod) pays.push(en ? 'Cash on delivery' : 'الدفع عند الاستلام');
    if (C.payments && C.payments.vodafoneCash) pays.push('Vodafone Cash');
    if (C.payments && C.payments.instapay) pays.push('InstaPay');
    if (C.payments && C.payments.bankTransfer) pays.push(en ? 'Bank transfer' : 'تحويل بنكي');

    var contactLinks = '';
    if (tt) contactLinks += '<li><a href="' + tt + '" target="_blank" rel="noopener">TikTok</a></li>';
    if (ig) contactLinks += '<li><a href="' + ig + '" target="_blank" rel="noopener">Instagram</a></li>';
    if (wa) contactLinks += '<li><a href="' + wa + '" target="_blank" rel="noopener">WhatsApp</a></li>';
    if (mail) contactLinks += '<li><a href="' + mail + '">' + esc(C.contact.email) + '</a></li>';
    if (!contactLinks) contactLinks = '<li><a href="contact.html">' + (en ? 'Contact page' : 'صفحة التواصل') + '</a></li>';

    mount.innerHTML =
      '<footer class="site-footer">' +
        '<div class="wrap footer__grid">' +
          '<div class="footer__brand">' +
            '<img class="brand__logo brand__logo--footer" src="' + logo.src + '" alt="رحال" width="' + logo.w + '" height="' + logo.h + '" loading="lazy">' +
            '<ul class="footer__facts">' +
              '<li>' + (en ? 'Egyptian brand' : 'براند مصري') + '</li>' +
              '<li>' + (en ? 'Oversized tees' : 'تيشيرتات أوفرسايز') + '</li>' +
              '<li>' + (en ? 'Arabic calligraphy' : 'بخط عربي') + '</li>' +
            '</ul>' +
            '<div class="pay-row">' + pays.map(function (p) { return '<span class="pay-chip">' + esc(p) + '</span>'; }).join('') + '</div>' +
          '</div>' +
          '<div class="footer__col">' +
            '<h4>' + (en ? 'Shop' : 'المتجر') + '</h4>' +
            '<ul>' +
              '<li><a href="shop.html">' + (en ? 'All products' : 'كل المنتجات') + '</a></li>' +
              '<li><a href="size-guide.html">' + (en ? 'Size guide' : 'دليل المقاسات') + '</a></li>' +
              '<li><a href="cart.html">' + (en ? 'Your cart' : 'سلتك') + '</a></li>' +
              '<li><a href="orders.html">' + (en ? 'My orders' : 'طلباتي') + '</a></li>' +
            '</ul>' +
          '</div>' +
          '<div class="footer__col">' +
            '<h4>' + (en ? 'Help' : 'مساعدة') + '</h4>' +
            '<ul>' +
              '<li><a href="shipping-returns.html">' + (en ? 'Shipping & returns' : 'الشحن والإرجاع') + '</a></li>' +
              '<li><a href="contact.html">' + (en ? 'Contact us' : 'كلّمنا') + '</a></li>' +
            '</ul>' +
          '</div>' +
          '<div class="footer__col">' +
            '<h4>' + (en ? 'Contact' : 'تواصل') + '</h4>' +
            '<ul>' + contactLinks + '</ul>' +
          '</div>' +
        '</div>' +
        '<div class="wrap footer__bottom">' +
          '<span>© ' + new Date().getFullYear() + ' Rahal — ' + (en ? 'All rights reserved.' : 'كل الحقوق محفوظة.') + '</span>' +
          '<span>' + (en ? 'Made in Egypt' : 'صُنع في مصر') + '</span>' +
        '</div>' +
      '</footer>';
  }

  /* ------------------------------------------------------------ المنتجات */
  var PRODUCTS = null;
  var productsPromise = null;

  function loadProducts() {
    if (productsPromise) return productsPromise;
    productsPromise = fetch('data/products.json', { cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('products.json ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var list = (data && data.products) || [];
        PRODUCTS = list.filter(function (p) { return !p.draft; });
        return PRODUCTS;
      })
      .catch(function (err) {
        console.error('Rahal: could not load products', err);
        // لو الصفحة مفتوحة من غير سيرفر (file://) بنقرا النسخة المدمجة
        return loadProductsFallback();
      });
    return productsPromise;
  }

  function loadProductsFallback() {
    if (window.RAHAL_PRODUCTS) {
      PRODUCTS = ((window.RAHAL_PRODUCTS && window.RAHAL_PRODUCTS.products) || []).filter(function (p) { return !p.draft; });
      return PRODUCTS;
    }
    return new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = 'data/products.js';
      s.onload = function () {
        PRODUCTS = ((window.RAHAL_PRODUCTS && window.RAHAL_PRODUCTS.products) || []).filter(function (p) { return !p.draft; });
        resolve(PRODUCTS);
      };
      s.onerror = function () { PRODUCTS = []; resolve(PRODUCTS); };
      document.head.appendChild(s);
    });
  }

  function getProduct(id) {
    if (!PRODUCTS) return null;
    for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].id === id) return PRODUCTS[i];
    return null;
  }

  /* أبعاد الصور الأصلية — بتتقرأ زي ما هي، مفيش قص ولا تكبير */
  var IMG_DIMS = {
    'images/tee-starry-1.jpg': [687, 744],
    'images/tee-starry-2.jpg': [1184, 1280],
    'images/tee-starry-3.jpg': [444, 361],
    'images/tee-starry-5.jpg': [450, 357],
    'images/tee-money-1.jpg': [693, 696],
    'images/tee-money-2.jpg': [704, 715],
    'images/tee-money-3.jpg': [406, 384],
    'images/tee-money-5.jpg': [416, 388],
    'images/tee-lucky-1.jpg': [700, 719],
    'images/tee-lucky-2.jpg': [706, 725],
    'images/tee-lucky-3.jpg': [452, 381],
    'images/tee-lucky-5.jpg': [454, 377],
  };

  function dimAttr(src) {
    var d = IMG_DIMS[src];
    return d ? ' width="' + d[0] + '" height="' + d[1] + '"' : '';
  }

  function productCard(p) {
    var name = L(p.name);
    var imgs = (p.images || []).slice(0, 2);
    return '' +
      '<article class="p-card">' +
        '<a class="p-card__media" href="product.html?id=' + encodeURIComponent(p.id) + '" aria-label="' + esc(name) + '">' +
          '<img src="' + esc(imgs[0] || 'images/placeholder.svg') + '" alt="' + esc(name) + '" loading="lazy"' + dimAttr(imgs[0]) + '>' +
          (imgs[1] ? '<img class="is-second" src="' + esc(imgs[1]) + '" alt="" loading="lazy"' + dimAttr(imgs[1]) + '>' : '') +
        '</a>' +
        '<div class="p-card__body">' +
          '<h3 class="p-card__name"><a href="product.html?id=' + encodeURIComponent(p.id) + '">' + esc(name) + '</a></h3>' +
          '<div class="p-card__price">' + money(p.price) + '</div>' +
        '</div>' +
      '</article>';
  }

  function renderGrid(mount, list) {
    if (!mount) return;
    mount.innerHTML = list.map(productCard).join('');
  }

  /* --------------------------------------------------------------- السلة */
  var Cart = {
    read: function () {
      try {
        var raw = localStorage.getItem(LS_CART);
        var arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
      } catch (e) { return []; }
    },
    write: function (items) {
      try { localStorage.setItem(LS_CART, JSON.stringify(items)); } catch (e) {}
      updateCount();
      document.dispatchEvent(new CustomEvent('rahal:cart'));
    },
    key: function (id, size) { return id + '::' + size; },
    add: function (id, size, qty) {
      var items = Cart.read();
      var k = Cart.key(id, size);
      var found = false;
      for (var i = 0; i < items.length; i++) {
        if (Cart.key(items[i].id, items[i].size) === k) {
          items[i].qty = Math.min(99, (Number(items[i].qty) || 0) + (Number(qty) || 1));
          found = true;
        }
      }
      if (!found) items.push({ id: id, size: size, qty: Math.max(1, Number(qty) || 1) });
      Cart.write(items);
    },
    setQty: function (id, size, qty) {
      var items = Cart.read();
      var k = Cart.key(id, size);
      items = items.map(function (i) {
        if (Cart.key(i.id, i.size) === k) i.qty = Math.max(1, Math.min(99, Number(qty) || 1));
        return i;
      });
      Cart.write(items);
    },
    remove: function (id, size) {
      var k = Cart.key(id, size);
      Cart.write(Cart.read().filter(function (i) { return Cart.key(i.id, i.size) !== k; }));
    },
    clear: function () { Cart.write([]); },
    detailed: function () {
      return Cart.read().map(function (i) {
        var p = getProduct(i.id);
        return {
          id: i.id,
          size: i.size,
          qty: Number(i.qty) || 1,
          product: p,
          line: p ? p.price * (Number(i.qty) || 1) : 0
        };
      }).filter(function (i) { return !!i.product; });
    },
    subtotal: function () {
      return Cart.detailed().reduce(function (n, i) { return n + i.line; }, 0);
    }
  };


  /* -------------------------------------------------------- الطلبات المحفوظة
     الطلب بيتحفظ على جهاز العميل في مفتاح لوحده (غير السلة)،
     عشان يقدر يرجع له بعد ما يقفل المتصفح أو بعد يومين. */
  var LS_ORDERS = 'rahal.orders.v1';
  var linkOrder = null;

  function b64u(str) {
    return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64u(str) {
    return decodeURIComponent(escape(atob(String(str).replace(/-/g, '+').replace(/_/g, '/'))));
  }
  function normCode(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function isPreviewBuild() {
    return (document.body && document.body.getAttribute('data-page') === 'preview') || !!qs('.pv-bar');
  }
  function goPage(page) {
    if (isPreviewBuild()) location.hash = '#/' + page;
    else location.href = page + '.html';
  }
  function dateLabel(ts) {
    try {
      return new Date(ts).toLocaleDateString(isEn() ? 'en-GB' : 'ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch (e) { return ''; }
  }
  function copyText(txt, okMsg) {
    var done = function () { toast(okMsg); };
    var fallback = function () {
      var ta = document.createElement('textarea');
      ta.value = txt;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { ta.setSelectionRange(0, 99999); } catch (e) {}
      try { document.execCommand('copy'); done(); } catch (e) { window.prompt('', txt); }
      document.body.removeChild(ta);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, fallback);
    } else { fallback(); }
  }

  var Orders = {
    read: function () {
      try {
        var raw = localStorage.getItem(LS_ORDERS);
        var arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
      } catch (e) { return []; }
    },
    write: function (list) {
      try { localStorage.setItem(LS_ORDERS, JSON.stringify(list.slice(0, 30))); } catch (e) {}
      document.dispatchEvent(new CustomEvent('rahal:orders'));
    },
    add: function (o) {
      if (!o || !o.code) return null;
      var list = Orders.read().filter(function (x) { return x && normCode(x.code) !== normCode(o.code); });
      list.unshift(o);
      Orders.write(list);
      return o;
    },
    setStatus: function (code, status) {
      var want = normCode(code);
      var list = Orders.read().map(function (o) {
        if (normCode(o.code) === want) { o.status = status; o.statusTs = Date.now(); }
        return o;
      });
      Orders.write(list);
      return Orders.find(code);
    },
    setCancelNotified: function (code, val) {
      var want = normCode(code);
      var list = Orders.read().map(function (o) {
        if (normCode(o.code) === want) o.cancelNotified = !!val;
        return o;
      });
      Orders.write(list);
      return Orders.find(code);
    },
    setNotified: function (code, val) {
      var want = normCode(code);
      var list = Orders.read().map(function (o) {
        if (normCode(o.code) === want) o.notified = !!val;
        return o;
      });
      Orders.write(list);
      return Orders.find(code);
    },
    find: function (code) {
      var want = normCode(code);
      if (!want) return null;
      var hit = Orders.read().filter(function (o) { return normCode(o.code) === want; })[0];
      return hit || null;
    },
    pack: function (o) {
      return {
        c: o.code,
        t: o.ts,
        i: (o.items || []).map(function (i) { return [i.id, i.size, Number(i.qty) || 1, Number(i.price) || 0]; }),
        s: o.subtotal,
        sh: o.shipping,
        tot: o.total,
        g: o.gov || '',
        p: o.payment || '',
        st: o.status || 'new',
        nm: o.name || '',
        ph: o.phone || '',
        ad: o.address || '',
        n: o.notified === true ? 1 : 0,
        cn: o.cancelNotified === true ? 1 : 0,
        x: o.text || ''
      };
    },
    unpack: function (p) {
      if (!p || !p.c) return null;
      return {
        code: p.c,
        ts: p.t || Date.now(),
        items: (p.i || []).map(function (a) {
          return { id: a[0], size: a[1], qty: Number(a[2]) || 1, price: Number(a[3]) || 0 };
        }),
        subtotal: Number(p.s) || 0,
        shipping: Number(p.sh) || 0,
        total: Number(p.tot) || 0,
        gov: p.g || '',
        payment: p.p || '',
        status: p.st || 'new',
        name: p.nm || '',
        phone: p.ph || '',
        address: p.ad || '',
        notified: p.n === 1,
        cancelNotified: p.cn === 1,
        text: p.x || '',
        fromLink: true
      };
    },
    /* لينك فيه الطلب نفسه، عشان يفتح على أي جهاز تاني من غير سيرفر */
    link: function (o) {
      var base = location.href.split('#')[0].split('?')[0];
      if (!isPreviewBuild()) base = base.replace(/[^/]*$/, '') + 'orders.html';
      return base + '#o=' + b64u(JSON.stringify(Orders.pack(o)));
    },
    fromLink: function (str) {
      var m = String(str || '').match(/#?o=([A-Za-z0-9_-]{8,})/);
      if (!m) return null;
      try { return Orders.unpack(JSON.parse(unb64u(m[1]))); } catch (e) { return null; }
    }
  };

  function updateCount() {
    var el = qs('#cartCount');
    if (!el) return;
    var n = cartCount();
    el.textContent = digits(n);
    el.setAttribute('data-empty', n === 0 ? 'true' : 'false');
  }

  /* --------------------------------------------------------------- Toast */
  var toastTimer = null;
  function toast(msg, isError) {
    var el = qs('#toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.className = 'toast' + (isError ? ' toast--error' : '');
    requestAnimationFrame(function () { el.classList.add('is-open'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-open'); }, 3200);
  }

  /* ------------------------------------------------------- صفحة الرئيسية */
  function initHome() {
    initIntro();

    var grid = qs('#featuredGrid');
    var feature = qs('#featureBlock');
    var mosaic = qs('#designGrid');

    loadProducts().then(function (list) {
      var live = list.filter(function (p) { return p.featured !== false; });
      if (grid) renderGrid(grid, live.slice(0, 6));
      renderFeature(feature, live[0]);
      renderMosaic(mosaic, live);
    });
  }

  /* القطعة المختارة في الرئيسية: صورة كبيرة + المقاس + أضف للسلة */
  function renderFeature(mount, p) {
    if (!mount || !p) return;
    var en = isEn();
    var name = L(p.name);
    var imgs = p.images || [];
    var sizes = p.sizes || [];
    var url = 'product.html?id=' + encodeURIComponent(p.id);
    var start = null;

    mount.innerHTML =
      '<a class="feature__media" href="' + url + '">' +
        '<img src="' + esc(imgs[1] || imgs[0]) + '" alt="' + esc(name) + '" loading="lazy" width="1000" height="1250">' +
      '</a>' +
      '<div class="feature__body">' +
        '<h2 class="feature__title">' + esc(name) + '</h2>' +
        '<div class="feature__price">' + money(p.price) + '</div>' +
        (L(p.line) ? '<p class="feature__line">' + esc(L(p.line)) + '</p>' : '') +
        '<div class="feature__sizes">' + sizes.map(function (s) {
          return '<button type="button" class="size-opt" data-size="' + esc(s) + '" aria-pressed="false">' + esc(s) + '</button>';
        }).join('') + '</div>' +
        '<button class="btn" type="button" id="featureAdd">' + esc(en ? 'Add to cart' : 'أضف للسلة') + '</button>' +
        '<a class="feature__more" href="' + url + '">' + esc(en ? 'Full details' : 'التفاصيل الكاملة') + ' <span aria-hidden="true">→</span></a>' +
      '</div>';

    var chosen = start;
    qsa('.size-opt', mount).forEach(function (b) {
      b.addEventListener('click', function () {
        qsa('.size-opt', mount).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        chosen = b.getAttribute('data-size');
      });
    });
    var addBtn = qs('#featureAdd', mount);
    if (addBtn) addBtn.addEventListener('click', function () {
      if (!chosen) {
        toast(L({ ar: 'اختار المقاس الأول', en: 'Pick a size first' }));
        var sz = qs('.feature__sizes', mount);
        if (sz) {
          sz.classList.add('size-row--need');
          sz.scrollIntoView({ block: 'center', behavior: 'smooth' });
          setTimeout(function () { sz.classList.remove('size-row--need'); }, 1600);
        }
        return;
      }
      Cart.add(p.id, chosen, 1);
      toast(L({ ar: 'اتضاف للسلة', en: 'Added to cart' }));
    });
  }

  /* التصاميم: صف صور بأسماء فوقها */
  function renderMosaic(mount, list) {
    if (!mount) return;
    var en = isEn();
    mount.innerHTML = list.map(function (p) {
      var imgs = p.images || [];
      return '<a class="mosaic__tile" href="product.html?id=' + encodeURIComponent(p.id) + '">' +
        '<img src="' + esc(imgs[1] || imgs[0]) + '" alt="' + esc(L(p.name)) + '" loading="lazy" width="1000" height="1250">' +
        '<span class="mosaic__cap">' +
          '<span class="mosaic__name">' + esc(L(p.subtitle) || L(p.name)) + '</span>' +
          '<span class="mosaic__cta">' + esc(en ? 'See it' : 'شوفه') + '</span>' +
        '</span>' +
      '</a>';
    }).join('');
  }


  /* ------------------------------------------------------- صفحة الطلبات */
  function orderLinesHtml(o, en) {
    return (o.items || []).map(function (i) {
      var p = getProduct(i.id);
      var name = p ? L(p.name) : i.id;
      var unit = Number(i.price) || (p ? p.price : 0);
      return '<li class="order-line"><span>' + esc(name) + ' · ' + esc(en ? 'Size' : 'مقاس') + ' ' +
        esc(i.size) + ' × ' + digits(Number(i.qty) || 1) + '</span><b>' + money(unit * (Number(i.qty) || 1)) + '</b></li>';
    }).join('');
  }

  var ordersRender = null;
  var cancelPending = null;

  /* إلغاء الطلب بيوصل على نفس البوت اللي الطلبات بتروح عليه */
  /* ---------------------------------------------------------------- تليجرام
     رسالة واحدة لكل طلب، ومهلة قصيرة: لو ماوصلتش في ٦ ثواني بنقول للعميل
     ونخليه يبعت تاني بدل ما يقعد مستني. */

  var SENT_KEY = 'rahal.sent.v1';
  var inflight = {};

  function sentMap() {
    try { return JSON.parse(localStorage.getItem(SENT_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function markSent(code, on) {
    var m = sentMap();
    if (on) m[code] = Date.now(); else delete m[code];
    try { localStorage.setItem(SENT_KEY, JSON.stringify(m)); } catch (e) {}
  }

  /* الإرسال الخام: بيرجع Promise، وبيرمي error لو فشل أو عدّت المهلة */
  function sendTelegram(text) {
    var tg = C.telegram || {};
    var body = String(text || '');
    var url = '';
    var payload = null;

    if (tg.workerUrl) {
      url = tg.workerUrl;
      payload = JSON.stringify({ text: body });
    } else if (tg.directBotToken && tg.directChatId) {
      url = 'https://api.telegram.org/bot' + tg.directBotToken + '/sendMessage';
      payload = JSON.stringify({ chat_id: tg.directChatId, text: body, disable_web_page_preview: true });
    } else {
      return Promise.reject(new Error('telegram_not_configured'));
    }

    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var done = false;
    var timer = setTimeout(function () {
      if (done) return;
      done = true;
      if (ctrl) { try { ctrl.abort(); } catch (e) {} }
    }, 6000);

    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,                 // التنقل أو قفل الصفحة مش بيلغي الطلب
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false }; }).then(function (j) {
        clearTimeout(timer);
        if (done && !r.ok) throw new Error('telegram_timeout');
        if (r.ok && j && j.ok) return j;
        throw new Error('telegram: ' + ((j && j.description) || r.status));
      });
    }).catch(function (err) {
      clearTimeout(timer);
      done = true;
      throw err;
    });
  }

  /* رسالة واحدة للطلب: نفس الكود مايتبعتش مرتين، ولا في نفس اللحظة ولا بعدين */
  function sendOnce(code, text) {
    var key = String(code || '').trim();
    if (!key) return Promise.reject(new Error('no_order_code'));
    if (sentMap()[key]) return Promise.resolve({ ok: true, skipped: 'already_sent' });
    if (inflight[key]) return inflight[key];
    var p = sendTelegram(text).then(function (r) {
      markSent(key, true);
      delete inflight[key];
      return r;
    }, function (err) {
      delete inflight[key];
      throw err;
    });
    inflight[key] = p;
    return p;
  }

  function notifyCancel(o) {
    var lines = [];
    lines.push('ORDER CANCELLED — RAHAL / إلغاء طلب');
    lines.push('Order: ' + o.code);
    lines.push('');
    if (o.name) lines.push('Name / الاسم: ' + o.name);
    if (o.phone) lines.push('Phone / الموبايل: ' + o.phone);
    if (o.gov) lines.push('Governorate / المحافظة: ' + o.gov);
    if (o.address) lines.push('Address / العنوان: ' + o.address);
    if (o.name || o.phone || o.gov || o.address) lines.push('');
    lines.push('Total: ' + money(o.total));
    lines.push('Items: ' + (o.items || []).map(function (i) {
      var p = getProduct(i.id);
      return (p ? L(p.name) : i.id) + ' ' + i.size + ' ×' + i.qty;
    }).join(', '));
    lines.push('Status / الحالة: CANCELLED / ملغي');
    lines.push('Time: ' + new Date().toLocaleString('en-GB', { hour12: false }));
    /* مفتاح مختلف عن مفتاح الطلب نفسه، عشان الإلغاء مايتلغيش كتكرار */
    return sendOnce(o.code + ':cancel', lines.join('\n'));
  }

  function sendCancel(o, en) {
    return notifyCancel(o).then(function () {
      Orders.setCancelNotified(o.code, true);
      if (ordersRender) ordersRender();
    }).catch(function () {
      Orders.setCancelNotified(o.code, false);
      if (ordersRender) ordersRender();
      toast(en ? 'Cancelled here, but we could not tell the shop. Tap send again.' : 'اتلغى عندك، بس الإلغاء ماوصلناش. دوس «ابعت الإلغاء تاني».', true);
    });
  }

  function orderCardHtml(o, en, saved) {
    var qty = (o.items || []).reduce(function (n, i) { return n + (Number(i.qty) || 0); }, 0);
    var pieces = en ? (qty === 1 ? 'piece' : 'pieces') : (qty === 1 ? 'قطعة' : 'قطع');
    var status = o.status || 'new';
    var cancelled = status === 'cancelled';
    var chip = '<span class="order-status order-status--' + (cancelled ? 'off' : 'on') + '">' +
      esc(en ? (cancelled ? 'Cancelled' : 'Received') : (cancelled ? 'ملغي' : 'اتسجل')) + '</span>' +
      (o.notified === false && !cancelled
        ? '<span class="order-status order-status--wait" title="' + esc(en ? 'Not delivered to the shop yet' : 'لسه ماوصلش للمتجر') + '">' + esc(en ? 'Not sent' : 'محتاج يتبعت') + '</span>'
        : '');
    return '<article class="order-card' + (cancelled ? ' is-cancelled' : '') + '" id="ord-' + esc(normCode(o.code)) + '">' +
      '<header class="order-card__head">' +
        '<div>' +
          '<div class="order-card__code">' + esc(o.code) + ' ' + chip + '</div>' +
          '<div class="order-card__meta">' + esc(dateLabel(o.ts)) + ' · ' + digits(qty) + ' ' + esc(pieces) + '</div>' +
        '</div>' +
        '<div class="order-card__total">' + money(o.total) + '</div>' +
      '</header>' +
      '<details class="order-card__details">' +
        '<summary>' + esc(en ? 'What was in it' : 'اللي كان في الطلب') + '</summary>' +
        '<ul class="order-lines">' + orderLinesHtml(o, en) + '</ul>' +
        '<div class="order-lines__sum">' +
          '<div><span>' + esc(en ? 'Subtotal' : 'الإجمالي الفرعي') + '</span><b>' + money(o.subtotal) + '</b></div>' +
          '<div><span>' + esc(en ? 'Shipping' : 'الشحن') + '</span><b>' + (o.shipping ? money(o.shipping) : esc(en ? 'Free' : 'مجاني')) + '</b></div>' +
          '<div class="order-lines__total"><span>' + esc(en ? 'Total' : 'الإجمالي') + '</span><b>' + money(o.total) + '</b></div>' +
        '</div>' +
      '</details>' +
      (cancelPending === o.code ?
        '<div class="order-cancel">' +
          '<p class="order-cancel__ask">' + esc(en ? 'Cancel this order? We will be told straight away and it will show as cancelled here.' : 'متأكد إنك عايز تلغي الطلب ده؟ هيوصلنا إلغاء فورًا وهيظهر هنا إنه ملغي.') + '</p>' +
          '<div class="order-cancel__row">' +
            '<button class="btn btn--sm" type="button" data-act="cancel-yes" data-code="' + esc(o.code) + '">' +
              esc(en ? 'Yes, cancel it' : 'أيوه، الغيه') + '</button>' +
            '<button class="btn btn--ghost btn--sm" type="button" data-act="cancel-no" data-code="' + esc(o.code) + '">' +
              esc(en ? 'Keep it' : 'لا، سيبه') + '</button>' +
          '</div>' +
        '</div>' : '') +
      (cancelled && o.cancelNotified === false
        ? '<p class="order-cancel__fail">' + esc(en ? 'Cancelled here, but the shop has not been told yet.' : 'اتلغى عندك، بس الإلغاء لسه ماوصلش للمتجر.') + '</p>' +
          '<button class="btn btn--sm" type="button" data-act="resend-cancel" data-code="' + esc(o.code) + '">' +
            esc(en ? 'Send the cancellation again' : 'ابعت الإلغاء تاني') + '</button>'
        : '') +
      '<div class="order-card__actions">' +
        '<button class="btn btn--sm" type="button" data-act="reorder" data-code="' + esc(o.code) + '">' +
          esc(en ? 'Add it to the cart again' : 'أضف للسلة تاني') + '</button>' +
        '<button class="btn btn--ghost btn--sm" type="button" data-act="link" data-code="' + esc(o.code) + '">' +
          esc(en ? 'Copy the order link' : 'انسخ لينك الطلب') + '</button>' +
        (saved && !cancelled && cancelPending !== o.code ?
          '<button class="btn btn--ghost btn--sm order-card__cancel" type="button" data-act="cancel" data-code="' + esc(o.code) + '">' +
            esc(en ? 'Cancel the order' : 'إلغاء الطلب') + '</button>' : '') +
        (o.notified === false && !cancelled
          ? '<button class="btn btn--sm" type="button" data-act="resend" data-code="' + esc(o.code) + '">' +
              esc(en ? 'Send it again' : 'ابعت الطلب تاني') + '</button>'
          : '') +
        (saved ? '' : '<button class="btn btn--ghost btn--sm" type="button" data-act="save" data-code="' + esc(o.code) + '">' +
          esc(en ? 'Keep it on this device' : 'احفظه على الجهاز ده') + '</button>') +
      '</div>' +
    '</article>';
  }

  function initOrders() {
    var root = qs('#ordersRoot');
    if (!root) return;

    function orderOf(code) {
      var hit = Orders.find(code);
      if (hit) return hit;
      if (linkOrder && normCode(linkOrder.code) === normCode(code)) return linkOrder;
      return null;
    }

    function render() {
      ordersRender = render;
      var en = isEn();
      var hashOrder = Orders.fromLink(location.hash);
      if (hashOrder) linkOrder = hashOrder;
      var list = Orders.read();
      var html = '';

      html += '<form class="orders-lookup" id="orderLookup" novalidate>' +
        '<label class="opt-label" for="orderCode">' + esc(en ? 'Got an order code?' : 'عندك كود طلب؟') + '</label>' +
        '<div class="orders-lookup__row">' +
          '<input class="input" id="orderCode" type="text" autocomplete="off" spellcheck="false" placeholder="RH-251223-4821">' +
          '<button class="btn" type="submit">' + esc(en ? 'Find it' : 'دوّر') + '</button>' +
        '</div>' +
        '<p class="orders-lookup__hint">' + esc(en ? 'Paste the order link, or type the code from your order.' : 'الصق لينك الطلب، أو اكتب الكود اللي في طلبك.') + '</p>' +
        '<p class="orders-lookup__msg" id="orderLookupMsg" role="status" aria-live="polite"></p>' +
      '</form>';

      html += '<div id="orderFound"></div>';

      if (!list.length) {
        html += '<div class="empty orders-empty">' +
          '<h2>' + esc(en ? 'No saved orders on this device yet' : 'مفيش طلبات محفوظة على الجهاز ده لسه') + '</h2>' +
          '<p>' + esc(en ? 'Every order you place is saved here automatically.' : 'أي طلب تعمله بيتحفظ هنا لوحده.') + '</p>' +
          '<p style="margin-top:1.4rem"><a class="btn" href="shop.html">' + esc(en ? 'Shop the collection' : 'اتفرج على الكولكشن') + '</a></p>' +
        '</div>';
      } else {
        html += '<div class="section__head orders-head">' +
          '<h2 class="section__title">' + esc(en ? 'Saved orders' : 'طلباتك المحفوظة') + '</h2>' +
        '</div>' +
        '<div class="orders-list">' + list.map(function (o) { return orderCardHtml(o, en, true); }).join('') + '</div>';
      }

      root.innerHTML = html;

      var form = qs('#orderLookup', root);
      if (form) form.addEventListener('submit', function (e) { e.preventDefault(); lookup(qs('#orderCode', root).value); });

      if (linkOrder) {
        if (Orders.find(linkOrder.code)) {
          var savedEl = qs('#orderLookupMsg');
          if (savedEl) savedEl.textContent = en ? 'That order is saved on this device below.' : 'الطلب ده محفوظ على الجهاز ده تحت.';
          flash(linkOrder.code);
          linkOrder = null;
        } else {
          showFound(linkOrder);
        }
      }
    }

    function flash(code) {
      var el = qs('#ord-' + normCode(code));
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('is-flash');
      setTimeout(function () { el.classList.remove('is-flash'); }, 2400);
    }

    function hideFound() {
      var box = qs('#orderFound');
      if (box) box.innerHTML = '';
    }

    function showFound(o) {
      var box = qs('#orderFound');
      if (!box) return;
      var en = isEn();
      box.innerHTML = '<div class="order-found">' +
        '<p class="order-found__tag">' + esc(en ? 'Found from the link' : 'الطلب اللي في اللينك') + '</p>' +
        orderCardHtml(o, en, false) +
      '</div>';
      box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function lookup(raw) {
      var en = isEn();
      var msg = qs('#orderLookupMsg');
      var v = String(raw || '').trim();
      if (!v) {
        if (msg) msg.textContent = en ? 'Type the code first.' : 'اكتب الكود الأول.';
        return;
      }
      var fromLink = Orders.fromLink(v);
      if (fromLink) {
        var inp = qs('#orderCode', root);
        if (inp) inp.value = fromLink.code;   // the raw link never stays in the field
        if (Orders.find(fromLink.code)) {
          linkOrder = null;
          hideFound();
          if (msg) msg.textContent = en ? 'That order is already saved below.' : 'الطلب ده محفوظ عندك تحت.';
          flash(fromLink.code);
          return;
        }
        linkOrder = fromLink;
        if (msg) msg.textContent = '';
        showFound(fromLink);
        return;
      }
      var hit = Orders.find(v);
      if (hit) {
        if (msg) msg.textContent = '';
        flash(hit.code);
        return;
      }
      if (msg) {
        msg.innerHTML = esc(en
          ? 'No order with that code on this device. If the order was placed on another phone, message us the order number and we will look it up.'
          : 'مفيش طلب بالكود ده على الجهاز ده. لو الطلب اتعمل من موبايل تاني، ابعتلنا رقم الطلب من صفحة كلّمنا وهنراجعه لك.') +
          ' <a class="link-underline" href="contact.html">' + esc(en ? 'Contact us' : 'كلّمنا') + '</a>';
      }
    }

    root.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!b || !root.contains(b)) return;
      var o = orderOf(b.getAttribute('data-code'));
      if (!o) return;
      var act = b.getAttribute('data-act');
      var en = isEn();

      if (act === 'cancel') {
        cancelPending = o.code;
        render();
        var cEl = qs('#ord-' + normCode(o.code));
        if (cEl) cEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (act === 'cancel-no') {
        cancelPending = null;
        render();
      } else if (act === 'cancel-yes') {
        cancelPending = null;
        Orders.setStatus(o.code, 'cancelled');
        render();
        toast(en ? 'Order cancelled' : 'الطلب اتلغى');
        sendCancel(o, en);
      } else if (act === 'resend-cancel') {
        b.disabled = true;
        sendCancel(o, en);
      } else if (act === 'reorder') {
        (o.items || []).forEach(function (i) { Cart.add(i.id, i.size, i.qty); });
        toast(en ? 'Added to your cart' : 'اتضاف للسلة');
        setTimeout(function () { goPage('cart'); }, 600);
      } else if (act === 'resend') {
        b.disabled = true;
        var label0 = b.textContent;
        b.textContent = en ? 'Sending…' : 'بيتبعت…';
        sendOnce(o.code, o.text || '')
          .then(function () {
            Orders.setNotified(o.code, true);
            toast(en ? 'Sent to the shop' : 'وصل للمتجر');
            render();
          })
          .catch(function () {
            toast(en ? 'Still not going through. Message us the order number on Instagram.' : 'لسه ماوصلش. ابعتلنا رقم الطلب على إنستجرام.', true);
            b.disabled = false;
            b.textContent = label0;
          });
      } else if (act === 'link') {
        copyText(Orders.link(o), en ? 'Link copied' : 'اللينك اتنسخ');
      } else if (act === 'save') {
        Orders.add(o);
        linkOrder = null;
        toast(en ? 'Saved on this device' : 'اتحفظ على الجهاز ده');
        render();
        var msgEl = qs('#orderLookupMsg');
        if (msgEl) msgEl.textContent = en ? 'That order is saved on this device below.' : 'الطلب ده محفوظ على الجهاز ده تحت.';
        flash(o.code);
      }
    });

    document.addEventListener('rahal:lang', render);
    render();
  }

  /* -------------------------------------------------------- صفحة المتجر */
  function initShop() {
    var grid = qs('#shopGrid');
    loadProducts().then(function (list) { renderGrid(grid, list); });
  }

  /* -------------------------------------------------------- صفحة المنتج */
  function initProduct() {
    var params = new URLSearchParams(location.search);
    var id = params.get('id');
    var root = qs('#productRoot');
    if (!root) return;

    loadProducts().then(function () {
      var p = getProduct(id) || PRODUCTS[0];
      if (!p) {
        root.innerHTML = '<div class="empty"><h2>' + esc(L({ ar: 'المنتج مش موجود', en: 'Product not found' })) + '</h2><p><a class="link-underline" href="shop.html">' + esc(L({ ar: 'ارجع للمتجر', en: 'Back to shop' })) + '</a></p></div>';
        return;
      }
      renderProduct(p, root);
      var rel = qs('#relatedGrid');
      if (rel) {
        var others = PRODUCTS.filter(function (x) { return x.id !== p.id; });
        if (others.length) renderGrid(rel, others);
        else { var relSec = qs('#relatedSection'); if (relSec) relSec.style.display = 'none'; }
      }
    });
  }

  function renderProduct(p, root) {
    var en = isEn();
    var name = L(p.name);
    var line = L(p.line);
    var desc = L(p.desc);
    var details = ((p.details && (isEn() ? p.details.en : p.details.ar)) || []);
    var images = p.images && p.images.length ? p.images : ['images/placeholder.svg'];
    var sizes = p.sizes || [];
    var note = L({ ar: C.shop.orderNoteAr, en: C.shop.orderNoteEn });

    document.title = name + ' — Rahal';

    var sizeBtns = sizes.map(function (s, i) {
      return '<button type="button" class="size-opt" data-size="' + esc(s) + '" aria-pressed="false">' + esc(s) + '</button>';
    }).join('');

    root.innerHTML =
      '<div class="product-layout">' +
        '<div class="gallery">' +
          '<div class="gallery__main" id="galleryMain" tabindex="0" role="group" aria-roledescription="' + (en ? 'image gallery' : 'معرض صور') + '" aria-label="' + esc(en ? 'Product images' : 'صور المنتج') + '">' +
            '<div class="gallery__track" id="galleryTrack">' +
              images.map(function (src, i) {
                return '<div class="gallery__slide"><img src="' + esc(src) + '" alt="' + esc(name + (images.length > 1 ? ' — ' + (i + 1) : '')) + '"' + (i === 0 ? ' fetchpriority="high"' : ' loading="lazy"') + ' draggable="false"></div>';
              }).join('') +
            '</div>' +
            '<button type="button" class="gallery__nav gallery__nav--prev" id="galPrev" aria-label="' + esc(en ? 'Previous image' : 'الصورة اللي قبلها') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
            '<button type="button" class="gallery__nav gallery__nav--next" id="galNext" aria-label="' + esc(en ? 'Next image' : 'الصورة اللي بعدها') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' +
            (images.length > 1 ? '<span class="gallery__count" id="galCount">1/' + images.length + '</span>' : '') +
          '</div>' +
          '<div class="gallery__thumbs" id="thumbs">' +
            images.map(function (src, i) {
              return '<button type="button" data-src="' + esc(src) + '" aria-pressed="' + (i === 0 ? 'true' : 'false') + '" aria-label="' + (en ? 'Image ' : 'صورة ') + (i + 1) + '"><img src="' + esc(src) + '" alt="" loading="lazy"></button>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="p-info">' +
          '<h1 class="p-info__title">' + esc(name) + '</h1>' +
          '<div class="p-info__price">' + money(p.price) + (p.compareAt ? ' <del>' + money(p.compareAt) + '</del>' : '') + '</div>' +
          (line ? '<p class="p-info__line">' + esc(line) + '</p>' : '') +
          (note ? '<div class="p-note">' + esc(note) + '</div>' : '') +
          '<div class="opt-label"><span>' + esc(en ? 'Size' : 'المقاس') + '</span></div>' +
          '<div class="size-row" id="sizeRow">' + sizeBtns + '</div>' +
          '<div class="buy-row">' +
            '<button class="btn" type="button" id="addBtn">' + esc(en ? 'Add to cart' : 'أضف للسلة') + '</button>' +
          '</div>' +
          '<p class="p-meta">' + esc(en
            ? 'Ships in 2–6 business days · Cash on delivery · 14-day size exchange'
            : 'الشحن 2–6 أيام عمل · الدفع عند الاستلام · تبديل المقاس خلال 14 يوم') + '</p>' +
          '<div class="accordion">' +
            '<details><summary>' + esc(en ? 'Details' : 'التفاصيل') + '</summary><div class="accordion__body">' +
              '<p>' + esc(desc) + '</p>' +
              (details.length ? '<ul>' + details.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' : '') +
              '<p><a class="link-underline" href="size-guide.html">' + esc(en ? 'Size guide' : 'دليل المقاسات') + '</a></p>' +
            '</div></details>' +
            '<details><summary>' + esc(en ? 'Shipping & returns' : 'الشحن والإرجاع') + '</summary><div class="accordion__body">' +
              '<p>' + esc(en ? 'Ships to every governorate in 2 to 6 business days. Cash on delivery available.' : 'الشحن لكل محافظات مصر في ٢–٦ أيام عمل. الدفع عند الاستلام متاح.') + '</p>' +
              '<p>' + esc(en ? '14 days to exchange a size. If a piece arrives faulty, we cover the shipping both ways.' : '١٤ يوم لتبديل المقاس. لو القطعة فيها عيب من عندنا، إحنا بنتحمل الشحن رايح جاي.') + '</p>' +
              '<p><a class="link-underline" href="shipping-returns.html">' + esc(en ? 'Full policy' : 'السياسة كاملة') + '</a></p>' +
            '</div></details>' +
          '</div>' +
        '</div>' +
      '</div>';

    // المعرض: تقليب بالأسهم + سحب بالإصبع + كيبورد، ومتزامن مع الصور الصغيرة
    var main = qs('#galleryMain');
    var track = qs('#galleryTrack');
    var thumbs = qsa('#thumbs button');
    var countEl = qs('#galCount');
    var rtl = (document.documentElement.getAttribute('dir') || 'rtl') === 'rtl';
    var total = images.length;
    var idx = 0;
    var dragPct = 0;

    function dirSign() { return rtl ? 1 : -1; }

    function paint(animate) {
      track.classList.toggle('is-dragging', animate === false);
      track.style.transform = 'translate3d(' + (dirSign() * idx * 100 + dragPct) + '%,0,0)';
      thumbs.forEach(function (b, i) { b.setAttribute('aria-pressed', i === idx ? 'true' : 'false'); });
      if (countEl) countEl.textContent = (idx + 1) + '/' + total;
      if (main) main.setAttribute('aria-valuetext', (idx + 1) + '/' + total);
    }

    function go(n) {
      idx = ((n % total) + total) % total;
      dragPct = 0;
      paint(true);
    }

    paint(true);

    if (total > 1) {
      var startX = 0, startY = 0, lastX = 0, lastT = 0, vel = 0, width = 1;
      var dragging = false, moved = false;

      main.addEventListener('pointerdown', function (e) {
        if (e.button != null && e.button !== 0) return;
        if (e.target.closest && e.target.closest('.gallery__nav')) return;
        dragging = true; moved = false;
        startX = lastX = e.clientX; startY = e.clientY; lastT = Date.now(); vel = 0;
        width = main.getBoundingClientRect().width || 1;
        track.classList.add('is-dragging');
        try { if (main.setPointerCapture) main.setPointerCapture(e.pointerId); } catch (err) {}
      });

      main.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        var dx = e.clientX - startX;
        var dy = e.clientY - startY;
        if (!moved) {
          if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
            dragging = false; dragPct = 0; paint(true); return;
          }
          if (Math.abs(dx) > 6) moved = true; else return;
        }
        var now = Date.now();
        if (now > lastT) { vel = (e.clientX - lastX) / (now - lastT); lastX = e.clientX; lastT = now; }
        dragPct = (dx / width) * 100;
        var past = (idx === 0 && dragPct * dirSign() < 0) || (idx === total - 1 && dragPct * dirSign() > 0);
        if (past) dragPct *= 0.35;
        paint(false);
        if (e.cancelable) e.preventDefault();
      });

      function endDrag(e) {
        if (!dragging) return;
        dragging = false;
        track.classList.remove('is-dragging');
        var dx = (e && e.clientX != null ? e.clientX : startX) - startX;
        var far = Math.abs(dragPct) > 18 || Math.abs(vel) > 0.4;
        var step = 0;
        if (moved && far && Math.abs(dx) > 6) {
          var forward = rtl ? dx > 0 : dx < 0;
          step = forward ? 1 : -1;
        }
        if (step) go(idx + step); else { dragPct = 0; paint(true); }
      }

      main.addEventListener('pointerup', endDrag);
      main.addEventListener('pointercancel', endDrag);

      qs('#galNext').addEventListener('click', function () { go(idx + 1); });
      qs('#galPrev').addEventListener('click', function () { go(idx - 1); });

      document.addEventListener('keydown', function (e) {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        var t = e.target;
        if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(rtl ? idx + 1 : idx - 1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); go(rtl ? idx - 1 : idx + 1); }
      });
    }

    thumbs.forEach(function (b, i) {
      b.addEventListener('click', function () { go(i); });
    });

    // المقاس
    var chosen = null;
    qsa('#sizeRow .size-opt').forEach(function (b) {
      b.addEventListener('click', function () {
        qsa('#sizeRow .size-opt').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        chosen = b.getAttribute('data-size');
      });
    });

    qs('#addBtn').addEventListener('click', function () {
      if (!chosen) {
        toast(L({ ar: 'اختار المقاس الأول', en: 'Pick a size first' }));
        var row = qs('#sizeRow');
        if (row) {
          row.classList.add('size-row--need');
          row.scrollIntoView({ block: 'center', behavior: 'smooth' });
          setTimeout(function () { row.classList.remove('size-row--need'); }, 1600);
        }
        return;
      }
      Cart.add(p.id, chosen, 1);
      toast(L({ ar: 'اتضاف للسلة', en: 'Added to cart' }));
    });
  }

  /* --------------------------------------------------------- صفحة السلة */
  function initCart() {
    var list = qs('#cartList');
    var summary = qs('#cartSummary');
    if (!list || !summary) return;

    if (!initCart.bound) {
      initCart.bound = true;
      document.addEventListener('rahal:cart', function () { if (initCart.render) initCart.render(); });
    }

    function render() {
      loadProducts().then(function () {
        var items = Cart.detailed();
        var en = isEn();
        var layout = qs('#cartLayout');
        var emptyBox = qs('#cartEmpty');
        if (!items.length) {
          if (layout) layout.style.display = 'none';
          if (emptyBox) {
            emptyBox.style.display = 'block';
            emptyBox.innerHTML =
              '<div class="empty">' +
                '<h2>' + esc(en ? 'Your cart is empty' : 'السلة فاضية') + '</h2>' +
                '<p>' + esc(en ? 'Pick a piece and come back.' : 'اختار حاجة وارجع تاني.') + '</p>' +
                '<p style="margin-top:1.4rem"><a class="btn" href="shop.html">' + esc(en ? 'Start shopping' : 'اتفرج على الكولكشن') + '</a></p>' +
              '</div>';
          }
          return;
        }
        if (layout) layout.style.display = '';
        if (emptyBox) { emptyBox.style.display = 'none'; emptyBox.innerHTML = ''; }
        var sub = Cart.subtotal();
        var freeOver = (C.shipping && C.shipping.freeOver) || 0;
        var left = Math.max(0, freeOver - sub);
        var pct = freeOver > 0 ? Math.min(100, (sub / freeOver) * 100) : 100;

        list.innerHTML = items.map(function (i) {
          var p = i.product;
          return '<li class="cart-item">' +
            '<a href="product.html?id=' + encodeURIComponent(p.id) + '"><img class="cart-item__img" src="' + esc((p.images || [])[0] || 'images/placeholder.svg') + '" alt="' + esc(L(p.name)) + '" width="84" height="104"></a>' +
            '<div>' +
              '<div class="cart-item__top">' +
                '<div>' +
                  '<div class="cart-item__name"><a href="product.html?id=' + encodeURIComponent(p.id) + '">' + esc(L(p.name)) + '</a></div>' +
                  '<div class="cart-item__meta">' + esc(en ? 'Size' : 'مقاس') + ' ' + esc(i.size) + ' · ' + esc(L(p.colors)) + '</div>' +
                '</div>' +
                '<div class="cart-item__price">' + money(i.line) + '</div>' +
              '</div>' +
              '<div class="cart-item__bottom">' +
                '<div class="qty">' +
                  '<button type="button" data-act="minus" data-id="' + esc(p.id) + '" data-size="' + esc(i.size) + '" aria-label="' + (en ? 'Less' : 'أقل') + '">−</button>' +
                  '<input type="number" inputmode="numeric" min="1" max="99" value="' + i.qty + '" data-act="qty" data-id="' + esc(p.id) + '" data-size="' + esc(i.size) + '" aria-label="' + (en ? 'Quantity' : 'الكمية') + '">' +
                  '<button type="button" data-act="plus" data-id="' + esc(p.id) + '" data-size="' + esc(i.size) + '" aria-label="' + (en ? 'More' : 'أكتر') + '">+</button>' +
                '</div>' +
                '<button type="button" class="cart-remove" data-act="remove" data-id="' + esc(p.id) + '" data-size="' + esc(i.size) + '">' + esc(en ? 'Remove' : 'امسح') + '</button>' +
              '</div>' +
            '</div>' +
          '</li>';
        }).join('');

        summary.innerHTML =
          '<div class="summary">' +
            '<h2>' + esc(en ? 'Order summary' : 'ملخص الطلب') + '</h2>' +
            '<div class="freebar">' +
              '<div class="freebar__label">' + (left > 0
                ? esc((en ? 'Another ' + money(left) + ' for free shipping' : 'باقي ' + money(left) + ' وتاخد شحن مجاني'))
                : esc(en ? 'You got free shipping' : 'الشحن عليك مجاني')) + '</div>' +
              '<div class="freebar__track"><div class="freebar__fill" style="width:' + pct + '%"></div></div>' +
            '</div>' +
            '<div class="summary__row"><span>' + esc(en ? 'Subtotal' : 'الإجمالي الفرعي') + '</span><b>' + money(sub) + '</b></div>' +
            '<div class="summary__row"><span>' + esc(en ? 'Shipping' : 'الشحن') + '</span><b>' + (left > 0 ? esc(en ? 'from ' + money(C.shipping.zones.A.price) : 'من ' + money(C.shipping.zones.A.price)) : (en ? 'Free' : 'مجاني')) + '</b></div>' +
            '<div class="summary__total"><span>' + esc(en ? 'Total' : 'الإجمالي') + '</span><b>' + money(sub) + '</b></div>' +
            (left > 0 ? '<p class="summary__note">' + esc(en ? 'Shipping is added at checkout based on your governorate.' : 'الشحن بيتضاف في صفحة الدفع حسب المحافظة.') + '</p>' : '') +
            '<a class="btn btn--block" href="checkout.html" style="margin-top:1rem">' + esc(en ? 'Continue to checkout' : 'كمّل الطلب') + '</a>' +
            '<a class="btn btn--ghost btn--block" href="shop.html" style="margin-top:0.5rem">' + esc(en ? 'Keep shopping' : 'كمّل تسوق') + '</a>' +
            '<p class="orders-more" style="text-align:center"><a class="link-underline" href="orders.html">' + esc(en ? 'Your saved orders' : 'طلباتك السابقة') + '</a></p>' +
          '</div>';
      });
    }

    list.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var id = b.getAttribute('data-id'), size = b.getAttribute('data-size');
      var act = b.getAttribute('data-act');
      var items = Cart.read();
      var cur = items.filter(function (i) { return i.id === id && i.size === size; })[0];
      if (act === 'remove') Cart.remove(id, size);
      if (act === 'minus' && cur) Cart.setQty(id, size, cur.qty - 1);
      if (act === 'plus' && cur) Cart.setQty(id, size, cur.qty + 1);
    });
    list.addEventListener('change', function (e) {
      var inp = e.target.closest('[data-act="qty"]');
      if (!inp) return;
      Cart.setQty(inp.getAttribute('data-id'), inp.getAttribute('data-size'), inp.value);
    });

    initCart.render = render;
    document.addEventListener('rahal:lang', render);
    render();
  }

  /* ------------------------------------------------- الانترو (النجوم) */
  /* منقول من الكود القديم بنفس القيم: 2500 نجمة، نفس الحركة والشفافية */
  function prefersReduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function initIntro() {
    var canvas = qs('#introStars');
    if (!canvas || canvas.getAttribute('data-ready') === '1') return;
    var box = canvas.parentNode;
    var w = box.clientWidth || window.innerWidth;
    var h = box.clientHeight || window.innerHeight;
    if (!w || !h) return;
    canvas.setAttribute('data-ready', '1');
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var stars = [];
    for (var i = 0; i < 2500; i++) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        radius: Math.random() * 1.6,
        opacity: Math.random(),
        speed: (Math.random() * 0.015) + 0.005
      });
    }

    function frame() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (var j = 0; j < stars.length; j++) {
        var s = stars[j];
        s.opacity += s.speed;
        if (s.opacity >= 1 || s.opacity <= 0.05) s.speed *= -1;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,' + s.opacity + ')';
        ctx.fill();
      }
    }

    // تقليل الحركة: بنرسم اللقطة النهائية مرة واحدة من غير حركة
    if (prefersReduced()) { frame(); return; }
    (function loop() { frame(); requestAnimationFrame(loop); })();
  }

  function introScroll() {
    var header = qs('.site-header');
    if (!header || !header.classList.contains('site-header--intro')) return;
    var hero = qs('.intro');
    if (hero && window.scrollY > hero.offsetHeight - 100) header.classList.add('is-active');
    else header.classList.remove('is-active');
  }

  function initIntroControls() {
    var header = qs('.site-header');
    if (!header) return;
    if (!qs('.intro') || prefersReduced()) return;
    header.classList.add('site-header--intro');
    introScroll();
    window.addEventListener('load', introScroll);
    setTimeout(introScroll, 500);
  }

  if (!window.__rahalIntroScrollBound) {
    window.__rahalIntroScrollBound = true;
    window.addEventListener('scroll', introScroll, { passive: true });
  }
  window.__rahalIntroScroll = introScroll;

  /* ------------------------------------------------------------ تشغيل */
  function renderPage() {
    var page = document.body.getAttribute('data-page');
    if (page === 'home') initHome();
    if (page === 'orders') initOrders();
    if (page === 'shop') initShop();
    if (page === 'product') initProduct();
    if (page === 'cart') initCart();
  }

  function boot() {
    applyStaticLang();
    renderTop();
    renderFooter();
    updateCount();

    renderPage();

    document.addEventListener('rahal:cart', updateCount);
    document.addEventListener('rahal:lang', renderPage);

    // Google Analytics (لو محطوط في الإعدادات)
    var ga = C.analytics && C.analytics.gaId;
    if (ga) {
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ga);
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', ga);
    }
  }

  window.RAHAL = {
    L: L, t: t, money: money, esc: esc, toast: toast,
    Cart: Cart, Orders: Orders, loadProducts: loadProducts, getProduct: getProduct, sendTelegram: sendTelegram, sendOnce: sendOnce, instagramLink: instagramLink,
    isEn: isEn, config: C,
    initHome: initHome, initShop: initShop, initProduct: initProduct,
    initCart: initCart, initOrders: initOrders, applyStaticLang: applyStaticLang
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
