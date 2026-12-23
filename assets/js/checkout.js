/* ==========================================================================
   رحال — RAHAL
   checkout.js — صفحة الدفع: الحساب، التحقق، والإرسال على تليجرام
   ========================================================================== */

(function () {
  'use strict';

  var R = window.RAHAL;
  if (!R) return;
  var C = R.config;
  var L = R.L, money = R.money, esc = R.esc;

  /* كل محافظات مصر + منطقة الشحن */
  var GOVS = [
    { id: 'cairo', ar: 'القاهرة', en: 'Cairo', z: 'A' },
    { id: 'giza', ar: 'الجيزة', en: 'Giza', z: 'A' },
    { id: 'qalyubia', ar: 'القليوبية', en: 'Qalyubia', z: 'A' },
    { id: 'alexandria', ar: 'الإسكندرية', en: 'Alexandria', z: 'B' },
    { id: 'port-said', ar: 'بورسعيد', en: 'Port Said', z: 'B' },
    { id: 'suez', ar: 'السويس', en: 'Suez', z: 'B' },
    { id: 'ismailia', ar: 'الإسماعيلية', en: 'Ismailia', z: 'B' },
    { id: 'damietta', ar: 'دمياط', en: 'Damietta', z: 'B' },
    { id: 'dakahlia', ar: 'الدقهلية', en: 'Dakahlia', z: 'B' },
    { id: 'sharqia', ar: 'الشرقية', en: 'Sharqia', z: 'B' },
    { id: 'kafr-elsheikh', ar: 'كفر الشيخ', en: 'Kafr El Sheikh', z: 'B' },
    { id: 'gharbia', ar: 'الغربية', en: 'Gharbia', z: 'B' },
    { id: 'monufia', ar: 'المنوفية', en: 'Monufia', z: 'B' },
    { id: 'beheira', ar: 'البحيرة', en: 'Beheira', z: 'B' },
    { id: 'fayoum', ar: 'الفيوم', en: 'Fayoum', z: 'C' },
    { id: 'beni-suef', ar: 'بني سويف', en: 'Beni Suef', z: 'C' },
    { id: 'minya', ar: 'المنيا', en: 'Minya', z: 'C' },
    { id: 'asyut', ar: 'أسيوط', en: 'Asyut', z: 'C' },
    { id: 'sohag', ar: 'سوهاج', en: 'Sohag', z: 'C' },
    { id: 'qena', ar: 'قنا', en: 'Qena', z: 'C' },
    { id: 'luxor', ar: 'الأقصر', en: 'Luxor', z: 'C' },
    { id: 'aswan', ar: 'أسوان', en: 'Aswan', z: 'C' },
    { id: 'red-sea', ar: 'البحر الأحمر', en: 'Red Sea', z: 'C' },
    { id: 'new-valley', ar: 'الوادي الجديد', en: 'New Valley', z: 'C' },
    { id: 'matrouh', ar: 'مطروح', en: 'Matrouh', z: 'C' },
    { id: 'north-sinai', ar: 'شمال سيناء', en: 'North Sinai', z: 'C' },
    { id: 'south-sinai', ar: 'جنوب سيناء', en: 'South Sinai', z: 'C' }
  ];

  var state = { gov: null, payment: 'cod' };

  function qs(s, r) { return (r || document).querySelector(s); }
  function qsa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  function zoneOf(govId) {
    var g = GOVS.filter(function (x) { return x.id === govId; })[0];
    if (!g) return null;
    return C.shipping.zones[g.z] || C.shipping.zones.A;
  }

  function shippingFor(subtotal, govId) {
    if (C.shipping.freeOver > 0 && subtotal >= C.shipping.freeOver) return 0;
    var z = zoneOf(govId);
    if (!z) return null;
    return z.price;
  }

  function orderNumber() {
    var d = new Date();
    var yy = String(d.getFullYear()).slice(2);
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var dd = String(d.getDate()).padStart(2, '0');
    var rnd = String(Math.floor(1000 + Math.random() * 9000));
    return (C.shop.orderPrefix || 'RH') + '-' + yy + mm + dd + '-' + rnd;
  }

  /* ------------------------------------------------------ طرق الدفع */
  function paymentMethods() {
    var list = [];
    var p = C.payments || {};
    if (p.cod) list.push({ id: 'cod', title: L({ ar: 'الدفع عند الاستلام', en: 'Cash on delivery' }), sub: L({ ar: 'تدفع للمندوب لما الطلب يوصل.', en: 'Pay the courier when the order arrives.' }), detail: '' });
    if (p.instapay) list.push({ id: 'instapay', title: 'InstaPay', sub: L({ ar: 'حوّل على عنوان إنستاباي ده، وبعدها كمّل الطلب.', en: 'Send the amount to this InstaPay address, then place the order.' }), detail: p.instapay });
    if (p.vodafoneCash) list.push({ id: 'vodafone', title: 'Vodafone Cash', sub: L({ ar: 'حوّل المبلغ على المحفظة دي، وبعدها كمّل الطلب.', en: 'Send the amount to this wallet, then place the order.' }), detail: p.vodafoneCash });
    if (p.bankTransfer) list.push({ id: 'bank', title: L({ ar: 'تحويل بنكي', en: 'Bank transfer' }), sub: L({ ar: 'حوّل على الحساب ده، وبعدها كمّل الطلب.', en: 'Transfer to this account, then place the order.' }), detail: p.bankTransfer });
    return list;
  }

  function renderPayments() {
    var mount = qs('#payOptions');
    if (!mount) return;
    var methods = paymentMethods();
    if (!methods.length) methods = [{ id: 'cod', title: L({ ar: 'الدفع عند الاستلام', en: 'Cash on delivery' }), sub: '', detail: '' }];
    state.payment = methods[0].id;
    mount.innerHTML = methods.map(function (m, i) {
      return '<label class="pay-option">' +
        '<input type="radio" name="payment" value="' + esc(m.id) + '"' + (i === 0 ? ' checked' : '') + '>' +
        '<span>' +
          '<span class="pay-option__title">' + esc(m.title) + '</span>' +
          (m.sub ? '<span class="pay-option__sub">' + esc(m.sub) + '</span>' : '') +
          (m.detail ? '<span class="pay-detail is-open" data-detail="' + esc(m.id) + '">' + esc(m.detail) + '</span>' : '') +
        '</span>' +
      '</label>';
    }).join('');

    mount.addEventListener('change', function (e) {
      if (e.target.name !== 'payment') return;
      state.payment = e.target.value;
    });
  }

  /* ------------------------------------------------------ ملخص الطلب */
  function renderSummary() {
    var mount = qs('#orderSummary');
    if (!mount) return;
    var items = R.Cart.detailed();
    var sub = R.Cart.subtotal();
    var ship = shippingFor(sub, state.gov);
    var total = sub + (ship == null ? 0 : ship);
    var en = R.isEn();

    if (!items.length) {
      mount.innerHTML = '<div class="empty"><h2>' + esc(en ? 'Your cart is empty' : 'السلة فاضية') + '</h2>' +
        '<p style="margin-top:1.2rem"><a class="btn" href="shop.html">' + esc(en ? 'Start shopping' : 'اتفرج على الكولكشن') + '</a></p></div>';
      var form = qs('#checkoutForm');
      if (form) form.style.display = 'none';
      return;
    }

    mount.innerHTML =
      '<div class="summary">' +
        '<h2>' + esc(en ? 'Order summary' : 'ملخص الطلب') + '</h2>' +
        items.map(function (i) {
          return '<div class="summary__row" style="align-items:flex-start">' +
            '<span>' + esc(L(i.product.name)) + '<br><span class="cart-item__meta">' + esc(en ? 'Size' : 'مقاس') + ' ' + esc(i.size) + ' × ' + i.qty + '</span></span>' +
            '<b>' + money(i.line) + '</b>' +
          '</div>';
        }).join('') +
        '<div class="summary__row" style="border-top:1px solid var(--line);margin-top:0.6rem;padding-top:0.8rem"><span>' + esc(en ? 'Subtotal' : 'الإجمالي الفرعي') + '</span><b>' + money(sub) + '</b></div>' +
        '<div class="summary__row"><span>' + esc(en ? 'Shipping' : 'الشحن') + '</span><b>' + (ship == null ? esc(en ? 'By governorate' : 'حسب المحافظة') : (ship === 0 ? esc(en ? 'Free' : 'مجاني') : money(ship))) + '</b></div>' +
        '<div class="summary__total"><span>' + esc(en ? 'Total' : 'الإجمالي') + '</span><b>' + money(total) + '</b></div>' +
        '<p class="summary__note">' + esc(en ? 'Cash on delivery is paid to the courier. We confirm every order before it ships.' : 'الدفع عند الاستلام بيتدفع للمندوب. إحنا بنأكد كل طلب قبل ما يتبعت.') + '</p>' +
      '</div>';
  }

  function renderGovs() {
    var sel = qs('#gov');
    if (!sel) return;
    var en = R.isEn();
    var keep = sel.value;
    sel.innerHTML = '<option value="">' + esc(en ? 'Choose your governorate' : 'اختار المحافظة') + '</option>' +
      GOVS.map(function (g) {
        return '<option value="' + esc(g.id) + '"' + (keep === g.id ? ' selected' : '') + '>' + esc(en ? g.en : g.ar) + '</option>';
      }).join('');
  }

  /* ------------------------------------------------------ التحقق */
  function setError(fieldId, msg) {
    var field = qs('#' + fieldId);
    if (!field) return;
    var wrap = field.closest('.field');
    if (!wrap) return;
    var box = qs('.field-error', wrap);
    if (msg) {
      wrap.classList.add('has-error');
      if (box) box.textContent = msg;
    } else {
      wrap.classList.remove('has-error');
    }
  }

  function validate() {
    var en = R.isEn();
    var ok = true;
    var name = qs('#name').value.trim();
    var phone = qs('#phone').value.replace(/\s|-/g, '');
    var gov = qs('#gov').value;
    var address = qs('#address').value.trim();

    if (name.length < 3) { setError('name', en ? 'Write your full name.' : 'اكتب اسمك بالكامل.'); ok = false; }
    else setError('name', '');

    if (!/^01[0125][0-9]{8}$/.test(phone)) { setError('phone', en ? 'Write a correct Egyptian mobile number (11 digits, starts with 01).' : 'اكتب رقم موبايل مصري صح (١١ رقم، يبدأ بـ ٠١).'); ok = false; }
    else setError('phone', '');

    if (!gov) { setError('gov', en ? 'Choose your governorate.' : 'اختار المحافظة.'); ok = false; }
    else setError('gov', '');

    if (address.length < 10) { setError('address', en ? 'Write the address in detail so the courier can find you.' : 'اكتب العنوان بالتفصيل عشان المندوب يوصلك.'); ok = false; }
    else setError('address', '');

    return ok;
  }

  /* ------------------------------------------------------ نص الطلب */
  function buildOrder() {
    var items = R.Cart.detailed();
    var sub = R.Cart.subtotal();
    var govId = qs('#gov').value;
    var gov = GOVS.filter(function (g) { return g.id === govId; })[0];
    var ship = shippingFor(sub, govId) || 0;
    var total = sub + ship;
    var methods = paymentMethods();
    var method = methods.filter(function (m) { return m.id === state.payment; })[0] || methods[0];
    var en = R.isEn();

    var data = {
      num: orderNumber(),
      name: qs('#name').value.trim(),
      phone: qs('#phone').value.trim(),
      gov: gov ? (en ? gov.en : gov.ar) : '',
      address: qs('#address').value.trim(),
      notes: qs('#notes').value.trim(),
      items: items,
      sub: sub,
      ship: ship,
      total: total,
      payment: method ? method.title : '',
      lang: en ? 'EN' : 'AR',
      time: new Date().toLocaleString('en-GB', { hour12: false })
    };

    var lines = [];
    lines.push('NEW ORDER — RAHAL / طلب جديد');
    lines.push('Order: ' + data.num);
    lines.push('');
    if (data.name) lines.push('Name / الاسم: ' + data.name);
    if (data.phone) lines.push('Phone / الموبايل: ' + data.phone);
    if (data.gov) lines.push('Governorate / المحافظة: ' + data.gov);
    if (data.address) lines.push('Address / العنوان: ' + data.address);
    if (data.notes) lines.push('Notes / ملاحظات: ' + data.notes);
    lines.push('');
    lines.push('Items / المنتجات:');
    data.items.forEach(function (i, n) {
      lines.push('  ' + (n + 1) + ') ' + L(i.product.name) + ' — ' + i.size + ' × ' + i.qty + ' = ' + money(i.line));
    });
    lines.push('');
    lines.push('Subtotal / الإجمالي الفرعي: ' + money(data.sub));
    lines.push('Shipping / الشحن: ' + (data.ship === 0 ? 'FREE / مجاني' : money(data.ship)));
    lines.push('TOTAL / الإجمالي: ' + money(data.total));
    lines.push('Payment / الدفع: ' + data.payment);
    lines.push('');
    lines.push('Site language: ' + data.lang + ' · ' + data.time);

    data.text = lines.join('\n');
    return data;
  }

  /* ------------------------------------------------------ الإرسال */
  /* الإرسال نفسه موجود في app.js عشان يبقى متاح في كل الصفحات (صفحة الطلبات كمان) */
  function sendToTelegram(code, text) {
    if (R && typeof R.sendOnce === 'function') return R.sendOnce(code, text);
    return Promise.reject(new Error('no_sender'));
  }

  /* الطلب بيتحفظ على جهاز العميل قبل أي حاجة، حتى لو التليجرام وقع */
  function saveOrder(order) {
    if (!R.Orders) return null;
    return R.Orders.add({
      code: order.num,
      ts: Date.now(),
      items: (order.items || []).map(function (i) {
        return { id: i.id, size: i.size, qty: i.qty, price: i.product ? i.product.price : 0 };
      }),
      subtotal: order.sub,
      shipping: order.ship,
      total: order.total,
      gov: order.gov,
      payment: order.payment,
      name: order.name || '',
      phone: order.phone || '',
      address: order.address || '',
      status: 'new',
      notified: false,
      text: order.text
    });
  }

  function orderLinkBlock(order, en) {
    return '<div class="order-done__actions" style="margin-top:0.6rem">' +
      '<a class="btn btn--ghost btn--sm" href="orders.html">' + esc(en ? 'My orders' : 'طلباتي') + '</a>' +
      '<button class="btn btn--ghost btn--sm" type="button" id="copyOrderLink">' + esc(en ? 'Copy the order link' : 'انسخ لينك الطلب') + '</button>' +
    '</div>';
  }

  function wireOrderLink(order, saved) {
    var btn = qs('#copyOrderLink');
    if (!btn) return;
    var en = R.isEn();
    btn.addEventListener('click', function () {
      var o = saved || order;
      if (!o || !R.Orders) return;
      var link = R.Orders.link(o);
      var done = function () { btn.textContent = en ? 'Link copied' : 'اللينك اتنسخ'; setTimeout(function () { btn.textContent = en ? 'Copy the order link' : 'انسخ لينك الطلب'; }, 2200); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(done, function () { window.prompt(en ? 'Copy the order link' : 'انسخ لينك الطلب', link); });
      } else { window.prompt(en ? 'Copy the order link' : 'انسخ لينك الطلب', link); }
    });
  }

  function showDone(order, saved) {
    var en = R.isEn();
    var main = qs('#checkoutMain');
    main.innerHTML =
      '<section class="section"><div class="wrap" style="max-width:720px"><div class="order-done">' +
        '<h1>' + esc(en ? 'Order received' : 'وصلنا طلبك') + '</h1>' +
        '<p>' + esc(en ? 'We will call the number you gave us to confirm within a few hours.' : 'هنكلمك على رقم الموبايل اللي كتبته في خلال كام ساعة عشان نأكد الطلب.') + '</p>' +
        '<div class="order-done__num">' + esc(order.num) + '</div>' +
        '<p class="order-done__state" id="sendState" role="status" aria-live="polite"></p>' +
        '<p class="muted" style="font-size:0.85rem">' + esc(en ? 'Keep this number. Quote it if you message us about the order. It is saved on this device under My orders.' : 'خلي الرقم ده معاك. اذكره لو كلمتنا عن الطلب. والطلب محفوظ على الجهاز ده في (طلباتي).') + '</p>' +
        '<div class="order-done__actions">' +
          '<a class="btn" href="shop.html">' + esc(en ? 'Back to the shop' : 'ارجع للمتجر') + '</a>' +
        '</div>' +
        orderLinkBlock(order, en) +
      '</div></div></section>';
    R.Cart.clear();
    wireOrderLink(order, saved);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  var submitting = false;

  function sendOrder(order, saved) {
    var en = R.isEn();
    var box = qs('#sendState');
    if (box) box.textContent = en ? 'Sending the order to the shop…' : 'بنبعت الطلب للمتجر…';

    sendToTelegram(order.num, order.text).then(function () {
      if (saved) R.Orders.setNotified(order.num, true);
      if (box) { box.textContent = en ? 'The shop has it.' : 'الطلب وصل للمتجر.'; box.className = 'order-done__state is-ok'; }
    }).catch(function () {
      if (!box) return;
      box.className = 'order-done__state is-fail';
      box.innerHTML = '<span>' + esc(en
        ? 'The order has not reached the shop yet. It is saved here. Try again, or message us the number on Instagram.'
        : 'الطلب لسه ماوصلش للمتجر. محفوظ هنا. جرّب تبعته تاني، أو ابعتلنا الرقم على إنستجرام.') + '</span>' +
        '<button class="btn btn--sm" type="button" id="retrySend">' + esc(en ? 'Send it again' : 'ابعت تاني') + '</button>' +
        (R.instagramLink && R.instagramLink() ? '<a class="btn btn--ghost btn--sm" href="' + R.instagramLink() + '" target="_blank" rel="noopener">Instagram</a>' : '');
      var retry = qs('#retrySend');
      if (retry) retry.addEventListener('click', function () {
        retry.disabled = true;
        sendOrder(order, saved);
      });
    });
  }

  function submit(e) {
    e.preventDefault();
    if (submitting) return;

    if (!validate()) {
      var first = qs('.field.has-error .input, .field.has-error .select, .field.has-error .textarea');
      if (first) {
        first.scrollIntoView({ behavior: 'smooth', block: 'center' });
        first.focus({ preventScroll: true });
      }
      R.toast(R.isEn() ? 'Check the fields marked in red.' : 'بص على الحقول اللي مكتوب تحتها بالأحمر.', true);
      return;
    }
    // مصيدة السبام
    var hp = qs('#company');
    if (hp && hp.value) return;

    if (!R.Cart.detailed().length) {
      R.toast(R.isEn() ? 'Your cart is empty.' : 'السلة فاضية.', true);
      return;
    }

    submitting = true;
    var btn = qs('#placeOrder');
    if (btn) { btn.disabled = true; }

    var order = buildOrder();
    var saved = saveOrder(order);

    showDone(order, saved);   // الشاشة بتظهر على طول، مش مستنية الإرسال
    sendOrder(order, saved);  // والإرسال بيمشي في نفس اللحظة
  }

  var started = false;

  function init() {
    var form = qs('#checkoutForm');
    if (!form) return;
    R.loadProducts().then(function () {
      renderGovs();
      renderPayments();
      renderSummary();

      var gov = qs('#gov');
      if (gov && !gov.__coBound) {
        gov.__coBound = true;
        gov.addEventListener('change', function () {
          state.gov = gov.value;
          setError('gov', '');
          renderSummary();
        });
      }

      ['name', 'phone', 'address'].forEach(function (id) {
        var el = qs('#' + id);
        if (el && !el.__coBound) {
          el.__coBound = true;
          el.addEventListener('input', function () { setError(id, ''); });
        }
      });

      /* مستمع واحد على مستوى الصفحة: بيمسك الفورم مهما اتعاد بناؤه */
      if (!window.__coSubmitBound) {
        window.__coSubmitBound = true;
        document.addEventListener('submit', function (e) {
          var f = e.target;
          if (f && f.id === 'checkoutForm') submit(e);
        }, true);
      }
      if (!window.__coLangBound) {
        window.__coLangBound = true;
        document.addEventListener('rahal:lang', function () {
          if (!qs('#checkoutForm')) return;
          renderGovs(); renderPayments(); renderSummary();
        });
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
