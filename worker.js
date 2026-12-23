/* ==========================================================================
   رحال — Cloudflare Worker لتوصيل الطلبات على تليجرام
   --------------------------------------------------------------------------
   الفكرة: الصفحة بتبعت الطلب للـ Worker، والـ Worker هو اللي بيكلم تليجرام.
   كده توكن البوت مش موجود في الموقع خالص.

   خطوات النشر: افتح README.md وروح على قسم «توصيل الطلبات على تليجرام».
   ========================================================================== */

export default {
  async fetch(request, env) {
    // 1) CORS — بيسمح لموقعك يبعت للـ Worker ده
    const allowed = env.ALLOWED_ORIGIN || '*';
    const cors = {
      'Access-Control-Allow-Origin': allowed,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400'
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method !== 'POST') {
      return json({ ok: false, error: 'method_not_allowed' }, 405, cors);
    }

    // 2) لو حطيت ALLOWED_ORIGIN في الإعدادات، اقفل الباب على غيره
    if (env.ALLOWED_ORIGIN) {
      const origin = request.headers.get('Origin') || '';
      const referer = request.headers.get('Referer') || '';
      const allowedHost = env.ALLOWED_ORIGIN.replace(/^https?:\/\//, '').replace(/\/$/, '');
      const ok = origin.includes(allowedHost) || referer.includes(allowedHost);
      if (!ok) return json({ ok: false, error: 'forbidden_origin' }, 403, cors);
    }

    // 3) اقرأ النص
    let body;
    try {
      body = await request.json();
    } catch (e) {
      return json({ ok: false, error: 'bad_json' }, 400, cors);
    }

    const text = (body && body.text ? String(body.text) : '').trim();
    if (!text) return json({ ok: false, error: 'empty' }, 400, cors);
    if (text.length > 3500) return json({ ok: false, error: 'too_long' }, 413, cors);

    // 4) ابعت على تليجرام
    if (!env.TG_TOKEN || !env.TG_CHAT) {
      return json({ ok: false, error: 'worker_not_configured' }, 500, cors);
    }

    const tg = await fetch('https://api.telegram.org/bot' + env.TG_TOKEN + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: env.TG_CHAT,
        text: text,
        parse_mode: 'HTML',
        disable_web_page_preview: true
      })
    });

    const data = await tg.json().catch(() => ({}));
    if (!tg.ok || !data.ok) {
      return json({ ok: false, error: 'telegram_failed', detail: data.description || '' }, 502, cors);
    }

    return json({ ok: true, message_id: data.result && data.result.message_id }, 200, cors);
  }
};

function json(obj, status, cors) {
  return new Response(JSON.stringify(obj), {
    status: status,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, cors)
  });
}
