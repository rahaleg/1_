#!/usr/bin/env node
/* ==========================================================================
   رحال — إضافة المنتجات من تليجرام
   --------------------------------------------------------------------------
   بيقرا رسايل البوت الجديدة، وكل رسالة فيها صورة + كابشن بتتحول لمنتج في
   data/products.json (وبالتالي على الموقع بعد ما GitHub Pages يعمل نشر).

   الاستخدام العادي (من الـ workflow):
     TG_TOKEN=... TG_CHAT=... node scripts/telegram-products.mjs

   تجربة من غير شبكة (بتقرا التحديثات من ملف وتطبع الرد بدل ما تبعته):
     node scripts/telegram-products.mjs --fixture scripts/fixtures/updates.json --offline --root /tmp/test
   ========================================================================== */

import { readFileSync, writeFileSync, copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildProductsJs } from './build-products-js.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, def = null) => {
  const i = args.indexOf('--' + name);
  if (i === -1) return def;
  const v = args[i + 1];
  return v && !v.startsWith('--') ? v : true;
};
const ROOT = opt('root') || join(HERE, '..');
const FIXTURE = opt('fixture');
const OFFLINE = !!opt('offline', false);

const TOKEN = process.env.TG_TOKEN || '';
const CHAT = String(process.env.TG_CHAT || '');
const API = 'https://api.telegram.org/bot' + TOKEN;
const STATE_FILE = join(ROOT, 'data/telegram-state.json');
const PRODUCTS_FILE = join(ROOT, 'data/products.json');

const DEFAULT_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

/* ------------------------------------------------------------------ أدوات */
const readJson = (p, def) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return def; } };
const writeJson = (p, v) => writeFileSync(p, JSON.stringify(v, null, 2) + '\n', 'utf8');
const log = (...a) => console.log('[products]', ...a);

function state() { return readJson(STATE_FILE, { offset: 0 }); }
function saveState(offset) { writeJson(STATE_FILE, { offset, note: 'آخر رسالة اتقرأت من البوت. الملف ده بيتحدّث لوحده من الـ workflow — متعدّلوش بإيدك.' }); }

async function api(method, params) {
  const r = await fetch(API + '/' + method, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params || {})
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) throw new Error(method + ': ' + ((j && j.description) || r.status));
  return j.result;
}

/* الرد على تليجرام — في وضع التجربة بيطبع بس */
const replies = [];
async function reply(text) {
  replies.push(text);
  if (OFFLINE) { log('REPLY (not sent):', text.replace(/\n/g, ' | ')); return; }
  try { await api('sendMessage', { chat_id: CHAT, text, disable_web_page_preview: true }); }
  catch (e) { log('could not reply:', e.message); }
}

/* ------------------------------------------------------- قراءة الكابشن */
const KEYS = {
  name: ['name', 'اسم', 'الاسم', 'اسم المنتج'],
  price: ['price', 'سعر', 'السعر'],
  sizes: ['sizes', 'size', 'مقاسات', 'المقاسات', 'مقاس'],
  desc: ['desc', 'description', 'وصف', 'الوصف'],
  category: ['category', 'قسم', 'القسم'],
  subtitle: ['subtitle', 'sub', 'وصف قصير']
};

function keyOf(raw) {
  const k = String(raw || '').trim().toLowerCase();
  for (const canon of Object.keys(KEYS)) {
    if (KEYS[canon].some((alias) => alias.toLowerCase() === k)) return canon;
  }
  return null;
}

/* بيقبل شكلين:
   1) سطر لكل حاجة:   name: تيشيرت جديد   /  price: 650
   2) سطر واحد بخط فاصل:  تيشيرت جديد | 650 | S,M,L | الوصف
   ولو مفيش اسم/سعر بيرجع ناقص إيه بالظبط. */
export function parseCaption(caption) {
  const text = String(caption || '').replace(/\r/g, '').trim();
  const out = {};
  if (!text) return { ok: false, missing: ['الاسم', 'السعر'] };

  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const kv = lines.filter((l) => /^[^:：]{1,20}[:：]/.test(l));
  if (kv.length >= 1 && kv.length === lines.length) {
    for (const line of lines) {
      const m = line.match(/^([^:：]{1,20})[:：]\s*(.*)$/);
      if (!m) continue;
      const canon = keyOf(m[1]);
      if (canon) out[canon] = m[2].trim();
    }
  } else {
    /* الشكل المختصر: السطر الأول فيه الاسم | السعر | المقاسات، وأي سطر بعده وصف */
    const first = lines[0] || '';
    const rest = lines.slice(1).join('\n').trim();
    const parts = first.split(/\s*[|｜]\s*/).map((s) => s.trim());
    if (parts[0]) out.name = parts[0];
    if (parts[1]) out.price = parts[1];
    if (parts[2]) out.sizes = parts[2];
    const desc = [parts[3], rest].filter(Boolean).join('\n');
    if (desc) out.desc = desc;
  }

  const missing = [];
  if (!out.name) missing.push('الاسم');
  const price = Number(String(out.price || '').replace(/[^\d.]/g, ''));
  if (!out.price || !isFinite(price) || price <= 0) missing.push('السعر');
  return { ok: missing.length === 0, missing, data: out, price };
}

function parseSizes(raw) {
  if (!raw) return null;
  const list = String(raw).split(/[,،\s]+/).map((s) => s.trim().toUpperCase()).filter(Boolean);
  return list.length ? list : null;
}

/* --------------------------------------------------------------- المنتج */
function slugFromName(name) {
  const latin = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (latin.length >= 3) return latin.slice(0, 32);
  return 'p-' + Date.now().toString(36);
}

function upsertProduct(store, data, price, imagePath) {
  const name = data.name;
  const sizes = parseSizes(data.sizes) || DEFAULT_SIZES;
  const category = (data.category || 'tee').trim();
  let p = store.products.find((x) => (x.name && (x.name.ar === name || x.name.en === name)));
  const isNew = !p;
  if (isNew) {
    p = {
      id: category + '-' + slugFromName(name),
      category,
      price,
      compareAt: null,
      sizes,
      colors: { ar: 'أبيض', en: 'White' },
      images: [],
      name: { ar: name, en: '' },
      subtitle: { ar: data.subtitle || '', en: data.subtitle || '' },
      badge: null,
      desc: { ar: data.desc || '', en: data.desc || '' },
      details: { ar: [], en: [] },
      featured: true,
      draft: false,
      line: { ar: data.desc || '', en: data.desc || '' }
    };
    store.products.unshift(p);
  } else {
    p.price = price;
    if (data.sizes) p.sizes = sizes;
    if (data.desc) { p.desc = { ar: data.desc, en: data.desc }; p.line = { ar: data.desc, en: data.desc }; }
    if (data.subtitle) p.subtitle = { ar: data.subtitle, en: data.subtitle };
    if (data.category) p.category = category;
  }
  if (imagePath && !p.images.includes(imagePath)) p.images.push(imagePath);
  return { product: p, isNew };
}

/* ------------------------------------------------------------- الصور */
async function savePhoto(msg, productId) {
  const photos = (msg.photo || []).slice().sort((a, b) => (b.file_size || 0) - (a.file_size || 0));
  if (!photos.length) return null;
  const best = photos[0];
  const idx = 1;
  const file = 'images/' + productId + '-bot-' + Date.now() + '.jpg';

  if (OFFLINE) {
    const src = join(HERE, 'fixtures', 'sample.jpg');
    mkdirSync(join(ROOT, 'images'), { recursive: true });
    copyFileSync(src, join(ROOT, file));
    return file;
  }
  const info = await api('getFile', { file_id: best.file_id });
  const url = 'https://api.telegram.org/file/bot' + TOKEN + '/' + info.file_path;
  const r = await fetch(url);
  if (!r.ok) throw new Error('download failed: ' + r.status);
  const buf = Buffer.from(await r.arrayBuffer());
  mkdirSync(join(ROOT, 'images'), { recursive: true });
  writeFileSync(join(ROOT, file), buf);
  return file;
}

/* --------------------------------------------------------------- main */
async function main() {
  const st = state();
  let updates;
  if (FIXTURE) {
    updates = readJson(join(process.cwd(), FIXTURE), []);
    if (!Array.isArray(updates)) updates = updates.updates || [];
  } else {
    if (!TOKEN || !CHAT) throw new Error('TG_TOKEN و TG_CHAT لازم يكونوا متظبطين');
    updates = await api('getUpdates', { offset: st.offset || 0, timeout: 0, allowed_updates: ['message'] });
  }

  const store = readJson(PRODUCTS_FILE, { updated: '', products: [] });
  let lastId = st.offset || 0;
  let changed = false;

  for (const u of updates) {
    lastId = Math.max(lastId, (u.update_id || 0) + 1);
    const msg = u.message || u.edited_message;
    if (!msg) continue;
    if (String(msg.chat && msg.chat.id) !== CHAT) { log('ignored message from', msg.chat && msg.chat.id); continue; }

    const caption = msg.caption || msg.text || '';
    if (!msg.photo) {
      if (/^\/(start|help|مساعدة)/i.test(String(msg.text || ''))) {
        await reply(HELP_TEXT);
      } else {
        await reply('ابعت صورة المنتج ومعاها الكابشن. مثال:\n' + EXAMPLE_TEXT);
      }
      continue;
    }

    const parsed = parseCaption(caption);
    if (!parsed.ok) {
      await reply('مش هينفع أضيف المنتج — ناقص: ' + parsed.missing.join(' و ') + '\n\nمثال:\n' + EXAMPLE_TEXT);
      continue;
    }

    try {
      const { product, isNew } = upsertProduct(store, parsed.data, parsed.price, null);
      const img = await savePhoto(msg, product.id);
      if (img) product.images.push(img);
      changed = true;
      await reply(
        (isNew ? 'اتضاف منتج جديد: ' : 'اتحدّث المنتج: ') + product.name.ar + '\n' +
        'السعر: ' + product.price + ' ج.م\n' +
        'المقاسات: ' + product.sizes.join(', ') + (parsed.data.sizes ? '' : ' (الافتراضي)') + '\n' +
        'الصور: ' + product.images.length + '\n' +
        'هيظهر على الموقع خلال دقيقتين بعد النشر.'
      );
    } catch (e) {
      await reply('حصلت مشكلة وأنا بضيف "' + parsed.data.name + '": ' + e.message);
    }
  }

  if (changed) {
    store.updated = new Date().toISOString().slice(0, 10);
    writeJson(PRODUCTS_FILE, store);
    buildProductsJs(ROOT);
    log('products.json updated, products.js rebuilt');
  }
  saveState(lastId);
  log('done. offset=' + lastId + ' replies=' + replies.length);
}

const EXAMPLE_TEXT =
  'تيشيرت رحال الأسود | 650 | S,M,L,XL\n' +
  'أو:\n' +
  'name: تيشيرت رحال الأسود\nprice: 650\nsizes: S,M,L,XL\ndesc: قطن تقيل، طبعة على الصدر';

const HELP_TEXT =
  'ابعت صورة المنتج ومعاها الكابشن بالشكل ده:\n\n' + EXAMPLE_TEXT +
  '\n\nالاسم والسعر مطلوبين. المقاسات لو مبعتهاش تبقى S,M,L,XL,XXL.';

main().catch(async (e) => {
  log('ERROR', e.message);
  try { await reply('الـ workflow وقف: ' + e.message); } catch {}
  process.exit(1);
});
