/* ==========================================================================
   رحال — لوحة إضافة المنتجات (admin.html)
   بتشتغل من الموقع ومن الملف المحلي. التوكن بيتحفظ على الجهاز بس.
   ========================================================================== */
(function () {
  'use strict';

  var LS = {
    token: 'rahal.gh.token',
    owner: 'rahal.gh.owner',
    repo: 'rahal.gh.repo',
    branch: 'rahal.gh.branch'
  };
  var DEFAULT_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };
  var store = {
    get: function (k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  var staged = [];      // كروت لسه مااتنشرتش
  var products = null;  // المنتجات الحالية من الموقع/جيتهاب
  var seq = 0;

  /* ------------------------------------------------------------ الإعدادات */
  function settings() {
    return {
      token: $('#ghToken').value.trim(),
      owner: $('#ghOwner').value.trim(),
      repo: $('#ghRepo').value.trim(),
      branch: ($('#ghBranch').value.trim() || 'main')
    };
  }
  function loadSettings() {
    $('#ghToken').value = store.get(LS.token);
    $('#ghOwner').value = store.get(LS.owner) || 'rahaleg';
    $('#ghRepo').value = store.get(LS.repo) || '';
    $('#ghBranch').value = store.get(LS.branch) || 'main';
  }
  function saveSettings() {
    var s = settings();
    store.set(LS.token, s.token);
    store.set(LS.owner, s.owner);
    store.set(LS.repo, s.repo);
    store.set(LS.branch, s.branch);
    status(s.token ? 'الإعدادات اتحفظت على الجهاز.' : 'اتحفظت، بس لسه مفيش توكن — هتقدر تنزّل الملفات بس.', !!s.token);
  }

  /* --------------------------------------------------------------- الحالة */
  function status(msg, ok) {
    var el = $('#saveStatus');
    el.textContent = msg || '';
    el.className = 'admin-status' + (ok === true ? ' is-ok' : ok === false ? ' is-fail' : '');
  }

  /* ------------------------------------------------------ قراءة المنتجات */
  function loadProducts() {
    return fetch('data/products.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('json'); return r.json(); })
      .catch(function () {
        return (window.RAHAL_PRODUCTS && window.RAHAL_PRODUCTS.products)
          ? { updated: '', products: window.RAHAL_PRODUCTS.products }
          : { updated: '', products: [] };
      })
      .then(function (data) {
        products = data && data.products ? data : { updated: '', products: [] };
        renderExisting();
        return products;
      });
  }

  /* ------------------------------------------------------------ الصور */
  function readAsDataURL(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(fr.result); };
      fr.onerror = rej;
      fr.readAsDataURL(file);
    });
  }

  function addFiles(files, card) {
    var list = Array.prototype.slice.call(files || []).filter(function (f) { return /^image\//.test(f.type); });
    if (!list.length) return;
    if (!card) {
      card = newCard();
      staged.unshift(card);
    }
    var jobs = list.map(function (f) {
      return readAsDataURL(f).then(function (url) {
        card.files.push({ name: f.name, type: f.type, file: f, url: url });
      });
    });
    Promise.all(jobs).then(function () { render(); });
  }

  function newCard(fromProduct) {
    seq += 1;
    return {
      key: 'c' + seq,
      id: fromProduct ? fromProduct.id : '',
      files: [],
      images: fromProduct ? (fromProduct.images || []).slice() : [],
      name: fromProduct ? (fromProduct.name && (fromProduct.name.ar || fromProduct.name.en)) || '' : '',
      price: fromProduct ? String(fromProduct.price || '') : '',
      sizes: fromProduct ? (fromProduct.sizes || DEFAULT_SIZES).slice() : DEFAULT_SIZES.slice(),
      desc: fromProduct ? ((fromProduct.desc && fromProduct.desc.ar) || '') : '',
      category: fromProduct ? (fromProduct.category || 'tee') : 'tee',
      editing: !!fromProduct,
      removed: []
    };
  }

  function countOf(card) { return card.images.length + card.files.length; }

  /* ------------------------------------------------------------- الرسم */
  function render() {
    var box = $('#stagedList');
    if (!staged.length) {
      box.innerHTML = '<p class="muted admin-empty">مفيش حاجة مستنية. ضيف صور فوق وهتظهر هنا.</p>';
      return;
    }
    box.innerHTML = staged.map(function (c) {
      var thumbs = c.images.map(function (src, i) {
        return '<span class="admin-thumb"><img src="' + esc(src) + '" alt="">' +
          '<button type="button" data-act="rm-img" data-key="' + c.key + '" data-i="' + i + '" aria-label="امسح الصورة">×</button></span>';
      }).join('') + c.files.map(function (f, i) {
        return '<span class="admin-thumb"><img src="' + esc(f.url) + '" alt="">' +
          '<button type="button" data-act="rm-file" data-key="' + c.key + '" data-i="' + i + '" aria-label="امسح الصورة">×</button></span>';
      }).join('');

      return '<article class="admin-card" data-key="' + c.key + '">' +
        '<header class="admin-card__head">' +
          '<span class="admin-count">' + countOf(c) + ' صورة</span>' +
          '<button type="button" class="admin-remove" data-act="rm-card" data-key="' + c.key + '">امسح الكارت</button>' +
        '</header>' +
        '<div class="admin-thumbs">' + (thumbs || '<span class="admin-thumb admin-thumb--empty">مفيش صور</span>') + '</div>' +
        '<div class="admin-card__grid">' +
          '<label class="field field--wide"><span class="field__label">اسم المنتج</span>' +
            '<input class="input" data-f="name" data-key="' + c.key + '" value="' + esc(c.name) + '" placeholder="تيشيرت رحال الأسود"></label>' +
          '<label class="field"><span class="field__label">السعر (ج.م)</span>' +
            '<input class="input" data-f="price" data-key="' + c.key + '" value="' + esc(c.price) + '" inputmode="numeric" placeholder="650"></label>' +
          '<label class="field"><span class="field__label">القسم</span>' +
            '<select class="select" data-f="category" data-key="' + c.key + '">' +
              ['tee', 'hoodie', 'cap', 'other'].map(function (v) {
                return '<option value="' + v + '"' + (c.category === v ? ' selected' : '') + '>' + v + '</option>';
              }).join('') +
            '</select></label>' +
          '<div class="field field--wide"><span class="field__label">المقاسات</span>' +
            '<div class="admin-sizes">' + DEFAULT_SIZES.map(function (s) {
              var on = c.sizes.indexOf(s) !== -1;
              return '<button type="button" class="size-opt' + (on ? ' is-on' : '') + '" aria-pressed="' + on + '" data-act="size" data-key="' + c.key + '" data-size="' + s + '">' + s + '</button>';
            }).join('') + '</div></div>' +
          '<label class="field field--wide"><span class="field__label">وصف (اختياري)</span>' +
            '<textarea class="textarea" data-f="desc" data-key="' + c.key + '" rows="2" placeholder="قطن تقيل، طبعة على الصدر">' + esc(c.desc) + '</textarea></label>' +
        '</div>' +
        '<label class="admin-addmore">' +
          '<input type="file" accept="image/*" multiple hidden data-act="more" data-key="' + c.key + '">' +
          '<span class="btn btn--ghost btn--sm">+ صور للكارت ده</span>' +
        '</label>' +
      '</article>';
    }).join('');
  }

  function renderExisting() {
    var box = $('#existingList');
    if (!box) return;
    var list = (products && products.products) || [];
    if (!list.length) { box.innerHTML = '<p class="muted">مفيش منتجات.</p>'; return; }
    box.innerHTML = list.map(function (p) {
      var img = (p.images && p.images[0]) || '';
      return '<div class="admin-existing__row">' +
        (img ? '<img src="' + esc(img) + '" alt="">' : '') +
        '<div class="admin-existing__txt"><b>' + esc((p.name && p.name.ar) || p.id) + '</b>' +
          '<span class="muted">' + esc(p.price) + ' ج.م · ' + esc((p.images || []).length) + ' صورة</span></div>' +
        '<button class="btn btn--ghost btn--sm" type="button" data-act="edit" data-id="' + esc(p.id) + '">تعديل</button>' +
        '<button class="btn btn--ghost btn--sm admin-del" type="button" data-act="del" data-id="' + esc(p.id) + '">مسح</button>' +
      '</div>';
    }).join('');
  }

  /* --------------------------------------------------------- الأحداث */
  function cardByKey(k) {
    return staged.filter(function (c) { return c.key === k; })[0];
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!b) return;
    var act = b.getAttribute('data-act');
    var key = b.getAttribute('data-key');
    var card = key ? cardByKey(key) : null;

    if (act === 'rm-card') { staged = staged.filter(function (c) { return c.key !== key; }); render(); }
    else if (act === 'rm-img') { card.images.splice(Number(b.getAttribute('data-i')), 1); render(); }
    else if (act === 'rm-file') { card.files.splice(Number(b.getAttribute('data-i')), 1); render(); }
    else if (act === 'size') {
      var s = b.getAttribute('data-size');
      var i = card.sizes.indexOf(s);
      if (i === -1) card.sizes.push(s); else card.sizes.splice(i, 1);
      card.sizes.sort(function (a, b2) { return DEFAULT_SIZES.indexOf(a) - DEFAULT_SIZES.indexOf(b2); });
      render();
    }
    else if (act === 'edit') {
      var id = b.getAttribute('data-id');
      var p = (products.products || []).filter(function (x) { return x.id === id; })[0];
      if (p) { staged.unshift(newCard(p)); render(); status('فتحت "' + ((p.name && p.name.ar) || p.id) + '" للتعديل.'); }
    }
    else if (act === 'del') {
      var did = b.getAttribute('data-id');
      var dp = (products.products || []).filter(function (x) { return x.id === did; })[0];
      if (!dp) return;
      if (!confirm('تمسح "' + ((dp.name && dp.name.ar) || did) + '" من الموقع؟')) return;
      products.products = products.products.filter(function (x) { return x.id !== did; });
      renderExisting();
      status('المنتج اتشال من القايمة — دوس «احفظ وانشر» عشان يتمسح من الموقع.', null);
    }
  });

  document.addEventListener('input', function (e) {
    var el = e.target;
    var f = el.getAttribute && el.getAttribute('data-f');
    if (!f) return;
    var card = cardByKey(el.getAttribute('data-key'));
    if (!card) return;
    card[f] = el.value;
  });

  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.getAttribute && el.getAttribute('data-act') === 'more') {
      addFiles(el.files, cardByKey(el.getAttribute('data-key')));
    }
  });

  function initDrop() {
    var zone = $('#dropZone');
    var input = $('#fileInput');
    $('#pickBtn').addEventListener('click', function () { input.click(); });
    input.addEventListener('change', function () { addFiles(input.files, null); input.value = ''; });
    ['dragenter', 'dragover'].forEach(function (ev) {
      zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.add('is-over'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.remove('is-over'); });
    });
    zone.addEventListener('drop', function (e) {
      if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files, null);
    });
  }

  /* ------------------------------------------------------- جيتهاب */
  function b64(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function dataUrlToB64(url) { return String(url).split(',')[1] || ''; }

  function ghHeaders(token) {
    return {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json'
    };
  }
  function apiUrl(s, path) {
    return 'https://api.github.com/repos/' + s.owner + '/' + s.repo + '/contents/' + path;
  }

  function ghGet(s, path) {
    return fetch(apiUrl(s, path) + '?ref=' + encodeURIComponent(s.branch), { headers: ghHeaders(s.token), cache: 'no-store' })
      .then(function (r) {
        if (r.status === 404) return null;
        if (!r.ok) return r.json().then(function (j) { throw new Error('GitHub: ' + (j.message || r.status)); });
        return r.json();
      });
  }

  function ghPut(s, path, contentB64, message, sha) {
    var body = { message: message, content: contentB64, branch: s.branch };
    if (sha) body.sha = sha;
    return fetch(apiUrl(s, path), { method: 'PUT', headers: ghHeaders(s.token), body: JSON.stringify(body) })
      .then(function (r) {
        if (r.ok) return r.json();
        return r.json().then(function (j) { throw new Error('GitHub: ' + (j.message || r.status)); });
      });
  }

  function decodeB64Utf8(b64str) {
    var bin = atob(String(b64str).replace(/\n/g, ''));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  /* الملف اللي الموقع بيقراه لو اتفتح من غير سيرفر */
  function productsJs(data) {
    return '/* نسخة من data/products.json عشان المتجر يشتغل لما تفتح الملفات من غير سيرفر */\n' +
      'window.RAHAL_PRODUCTS = ' + JSON.stringify(data, null, 2) + ';\n';
  }

  function slug(name) {
    var latin = String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (latin.length >= 3) return latin.slice(0, 32);
    return 'p-' + Date.now().toString(36);
  }

  /* -------------------------------------------------- بناء المنتجات */
  function cardToProduct(card, data) {
    var price = Number(String(card.price).replace(/[^\d.]/g, ''));
    var name = String(card.name || '').trim();
    var id = card.id || (card.category + '-' + slug(name));
    var sizes = card.sizes.length ? card.sizes : DEFAULT_SIZES.slice();
    var existing = (data.products || []).filter(function (p) { return p.id === id; })[0];

    var p = existing || {
      id: id,
      category: card.category || 'tee',
      price: price,
      compareAt: null,
      sizes: sizes,
      colors: { ar: 'أبيض', en: 'White' },
      images: [],
      name: { ar: name, en: '' },
      subtitle: { ar: '', en: '' },
      badge: null,
      desc: { ar: '', en: '' },
      details: { ar: [], en: [] },
      featured: true,
      draft: false,
      line: { ar: '', en: '' }
    };
    p.category = card.category || p.category || 'tee';
    p.price = price;
    p.sizes = sizes;
    p.name = { ar: name, en: (p.name && p.name.en) || '' };
    p.desc = { ar: String(card.desc || ''), en: (p.desc && p.desc.en) || '' };
    p.line = { ar: String(card.desc || ''), en: (p.line && p.line.en) || '' };
    return p;
  }

  function validateCards() {
    var bad = [];
    staged.forEach(function (c) {
      if (!String(c.name).trim()) bad.push('اسم المنتج');
      if (!(Number(String(c.price).replace(/[^\d.]/g, '')) > 0)) bad.push('السعر');
    });
    return bad;
  }

  /* ------------------------------------------------------- الحفظ */
  function publish() {
    var s = settings();
    var bad = validateCards();
    if (staged.some(function (c) { return countOf(c) === 0; })) {
      status('فيه كارت من غير صور.', false);
      return;
    }
    if (bad.length) {
      status('ناقص: ' + bad.filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' و '), false);
      return;
    }
    if (!s.token || !s.owner || !s.repo) {
      status('مفيش توكن أو اسم ريبو — استخدم «نزّل الملفات» بدلها.', false);
      return;
    }

    status('بيترفع…', null);
    var btn = $('#saveBtn');
    btn.disabled = true;

    ghGet(s, 'data/products.json')
      .then(function (file) {
        var data = file ? JSON.parse(decodeB64Utf8(file.content)) : { updated: '', products: [] };
        var sha = file ? file.sha : null;
        var chain = Promise.resolve();

        staged.forEach(function (card) {
          var p = cardToProduct(card, data);
          chain = chain.then(function () {
            var jobs = card.files.map(function (f, i) {
              var ext = (f.name.match(/\.(\w+)$/) || [, 'jpg'])[1].toLowerCase();
              var path = 'images/' + p.id + '-bot-' + Date.now() + '-' + i + '.' + ext;
              return ghGet(s, path).then(function (ex) {
                return ghPut(s, path, dataUrlToB64(f.url), 'صورة منتج: ' + (p.name.ar || p.id), ex && ex.sha);
              }).then(function () {
                if (p.images.indexOf(path) === -1) p.images.push(path);
              });
            });
            return Promise.all(jobs);
          }).then(function () {
            var idx = data.products.map(function (x) { return x.id; }).indexOf(p.id);
            if (idx === -1) data.products.unshift(p); else data.products[idx] = p;
          });
        });

        return chain.then(function () {
          data.updated = new Date().toISOString().slice(0, 10);
          return ghPut(s, 'data/products.json', b64(JSON.stringify(data, null, 2) + '\n'), 'منتجات جديدة من لوحة الإضافة', sha);
        }).then(function () {
          return ghGet(s, 'data/products.js');
        }).then(function (js) {
          return ghPut(s, 'data/products.js', b64(productsJs(data)), 'تحديث data/products.js', js && js.sha);
        }).then(function () { return data; });
      })
      .then(function (data) {
        products = data;
        staged = [];
        render(); renderExisting();
        status('اترفع، هيظهر على الموقع خلال دقيقة.', true);
      })
      .catch(function (err) {
        status('ما اترفعش: ' + (err && err.message ? err.message : err), false);
      })
      .then(function () { btn.disabled = false; });
  }

  /* ------------------------------------------------ تنزيل الملفات (بدون توكن) */
  function crc32(bytes) {
    var table = crc32.table;
    if (!table) {
      table = crc32.table = new Uint32Array(256);
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
        table[n] = c >>> 0;
      }
    }
    var crc = 0 ^ -1;
    for (var i = 0; i < bytes.length; i++) crc = (crc >>> 8) ^ table[(crc ^ bytes[i]) & 0xFF];
    return (crc ^ -1) >>> 0;
  }

  function zipStore(files) {
    var enc = new TextEncoder();
    var chunks = [], central = [], offset = 0;
    var now = new Date();
    var time = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() / 2)) & 0xFFFF;
    var date = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;

    files.forEach(function (f) {
      var nameBytes = enc.encode(f.name);
      var data = f.data;
      var crc = crc32(data);
      var local = new Uint8Array(30 + nameBytes.length);
      var dv = new DataView(local.buffer);
      dv.setUint32(0, 0x04034b50, true);
      dv.setUint16(4, 20, true);
      dv.setUint16(6, 0, true);
      dv.setUint16(8, 0, true);
      dv.setUint16(10, time, true);
      dv.setUint16(12, date, true);
      dv.setUint32(14, crc, true);
      dv.setUint32(18, data.length, true);
      dv.setUint32(22, data.length, true);
      dv.setUint16(26, nameBytes.length, true);
      dv.setUint16(28, 0, true);
      local.set(nameBytes, 30);
      chunks.push(local, data);

      var cd = new Uint8Array(46 + nameBytes.length);
      var dv2 = new DataView(cd.buffer);
      dv2.setUint32(0, 0x02014b50, true);
      dv2.setUint16(4, 20, true);
      dv2.setUint16(6, 20, true);
      dv2.setUint16(8, 0, true);
      dv2.setUint16(10, 0, true);
      dv2.setUint16(12, time, true);
      dv2.setUint16(14, date, true);
      dv2.setUint32(16, crc, true);
      dv2.setUint32(20, data.length, true);
      dv2.setUint32(24, data.length, true);
      dv2.setUint16(28, nameBytes.length, true);
      dv2.setUint32(42, offset, true);
      cd.set(nameBytes, 46);
      central.push(cd);
      offset += local.length + data.length;
    });

    var cdSize = central.reduce(function (n, c) { return n + c.length; }, 0);
    var end = new Uint8Array(22);
    var dv3 = new DataView(end.buffer);
    dv3.setUint32(0, 0x06054b50, true);
    dv3.setUint16(8, files.length, true);
    dv3.setUint16(10, files.length, true);
    dv3.setUint32(12, cdSize, true);
    dv3.setUint32(16, offset, true);

    return new Blob(chunks.concat(central, [end]), { type: 'application/zip' });
  }

  function dataUrlToBytes(url) {
    var bin = atob(dataUrlToB64(url));
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function download() {
    var bad = validateCards();
    if (staged.length && bad.length) {
      status('ناقص: ' + bad.filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' و '), false);
      return;
    }
    var data = products ? JSON.parse(JSON.stringify(products)) : { updated: '', products: [] };
    var zipFiles = [];

    staged.forEach(function (card) {
      var p = cardToProduct(card, data);
      card.files.forEach(function (f, i) {
        var ext = (f.name.match(/\.(\w+)$/) || [, 'jpg'])[1].toLowerCase();
        var path = 'images/' + p.id + '-bot-' + Date.now() + '-' + i + '.' + ext;
        if (p.images.indexOf(path) === -1) p.images.push(path);
        zipFiles.push({ name: path, data: dataUrlToBytes(f.url) });
      });
      var idx = data.products.map(function (x) { return x.id; }).indexOf(p.id);
      if (idx === -1) data.products.unshift(p); else data.products[idx] = p;
    });

    data.updated = new Date().toISOString().slice(0, 10);
    var enc = new TextEncoder();
    zipFiles.push({ name: 'data/products.json', data: enc.encode(JSON.stringify(data, null, 2) + '\n') });
    zipFiles.push({ name: 'data/products.js', data: enc.encode(productsJs(data)) });

    var blob = zipStore(zipFiles);
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'rahal-products.zip';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    status('نزّل الملفات — فكها في جذر الريبو واعمل commit.', true);
  }

  /* ------------------------------------------------------------ تشغيل */
  function init() {
    loadSettings();
    initDrop();
    render();
    loadProducts();
    $('#saveBtn').addEventListener('click', publish);
    $('#downloadBtn').addEventListener('click', download);
    $('#saveSettings').addEventListener('click', saveSettings);
    $('#tokenLink').addEventListener('click', function () {
      var s = settings();
      if (s.owner && s.repo) {
        this.href = 'https://github.com/settings/personal-access-tokens/new?name=rahal-admin&contents=write&expires_in=90';
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
