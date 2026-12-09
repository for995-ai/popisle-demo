// 翻頁島 PopIsle — AI endpoint for the self-hosted site (Vercel serverless function).
// The browser never sees the API key: it posts {prompt, images} here, this function calls the Claude API and returns {text}.
//
// Environment variables (Vercel → Project → Settings → Environment Variables):
//   ANTHROPIC_API_KEY   required. Your Claude API key from console.anthropic.com
//   AI_MODEL            optional. Default: claude-sonnet-5-5
//   ACCESS_CODE         optional. When set, the page asks for this code before it may use the AI
//                       (keeps strangers who find the demo link from spending your API credit)
//   RATE_PER_10MIN      optional. Calls one visitor may make per 10 minutes. Default 40
//   GEMINI_API_KEY      optional. When set, lesson illustrations are painted by Gemini (Google AI Studio key);
//                       Claude then looks at each picture and marks where the labelled parts are
//   GEMINI_IMAGE_MODEL  optional. Default: gemini-2.5-flash-image
//
// GET  /api/ai  → {ready, needCode, model, image}      (the page checks this on load)
// POST /api/ai  ← {prompt, images?: [{type, data}], maxTokens?}  → {text, truncated}
// POST /api/ai  ← {kind: 'image', prompt}                         → {image: 'data:image/...;base64,...'}

const MODEL = process.env.AI_MODEL || 'claude-sonnet-5-5', IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image';
const MAX_PROMPT = 60000, MAX_IMAGES = 3, MAX_IMAGE_B64 = 2400000;
const hits = new Map(); // per-instance, best effort

function limited(ip) {
  const now = Date.now(), win = 10 * 60 * 1000, max = +(process.env.RATE_PER_10MIN || 40);
  const list = (hits.get(ip) || []).filter(t => now - t < win); list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > max;
}
const send = (res, status, body) => {res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body));};

module.exports = async (req, res) => {
  const key = process.env.ANTHROPIC_API_KEY, code = process.env.ACCESS_CODE || '';
  if (req.method === 'GET') return send(res, 200, {ready: !!key, needCode: !!code, model: MODEL, image: !!(key && process.env.GEMINI_API_KEY)});
  if (req.method !== 'POST') return send(res, 405, {code: 'invalid_request', message: 'POST only'});
  if (!key) return send(res, 503, {code: 'not_configured', message: '伺服器還沒有設定 ANTHROPIC_API_KEY'});
  if (code && req.headers['x-access-code'] !== code) return send(res, 401, {code: 'need_code', message: 'AI 使用碼不正確'});
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '?').split(',')[0].trim();
  if (limited(ip)) return send(res, 429, {code: 'rate_limited', message: '使用太頻繁，請過幾分鐘再試'});

  let body = req.body;
  try {if (typeof body === 'string') body = JSON.parse(body); if (!body) {let raw = ''; for await (const c of req) raw += c; body = JSON.parse(raw || '{}');}} catch (e) {return send(res, 400, {code: 'invalid_request', message: 'JSON 格式錯誤'});}
  if (body.kind === 'image') return paint(res, String(body.prompt || ''));
  const prompt = String(body.prompt || ''), images = Array.isArray(body.images) ? body.images.slice(0, MAX_IMAGES) : [];
  if (!prompt.trim() || prompt.length > MAX_PROMPT) return send(res, 400, {code: 'prompt_too_large', message: '內容是空的或太長'});
  const content = [];
  for (const im of images) {
    if (!im || !/^image\/(jpeg|png|webp|gif)$/.test(im.type) || typeof im.data !== 'string' || im.data.length > MAX_IMAGE_B64) return send(res, 400, {code: 'image_rejected', message: '圖片格式或大小不符'});
    content.push({type: 'image', source: {type: 'base64', media_type: im.type, data: im.data}});
  }
  content.push({type: 'text', text: prompt});
  const maxTokens = Math.min(16000, Math.max(1000, +body.maxTokens || 12000));

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json'},
      body: JSON.stringify({model: MODEL, max_tokens: maxTokens, messages: [{role: 'user', content}]}),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const status = r.status === 429 || r.status === 529 ? 429 : 502;
      return send(res, status, {code: status === 429 ? 'rate_limited' : 'upstream_error', message: (j.error && j.error.message) || ('Claude API ' + r.status)});
    }
    const text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    if (!text.trim()) return send(res, 502, {code: 'empty_completion', message: 'AI 沒有回應內容'});
    return send(res, 200, {text, truncated: j.stop_reason === 'max_tokens', model: j.model || MODEL});
  } catch (e) {
    return send(res, 502, {code: 'upstream_error', message: String(e && e.message || e).slice(0, 200)});
  }
};

// Gemini paints one illustration. Asked for a wide picture first; if the model rejects the size option, asked again without it.
async function paint(res, prompt) {
  const gk = process.env.GEMINI_API_KEY; if (!gk) return send(res, 503, {code: 'not_configured', message: '伺服器還沒有設定 GEMINI_API_KEY'});
  if (!prompt.trim() || prompt.length > 4000) return send(res, 400, {code: 'prompt_too_large', message: '內容是空的或太長'});
  const call = cfg => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${IMAGE_MODEL}:generateContent`, {
    method: 'POST', headers: {'x-goog-api-key': gk, 'content-type': 'application/json'},
    body: JSON.stringify({contents: [{role: 'user', parts: [{text: prompt}]}], generationConfig: Object.assign({responseModalities: ['IMAGE']}, cfg)}),
  });
  try {
    let r = await call({imageConfig: {aspectRatio: '3:2'}}); if (r.status === 400) r = await call({});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {const status = r.status === 429 ? 429 : 502; return send(res, status, {code: status === 429 ? 'rate_limited' : 'upstream_error', message: (j.error && j.error.message) || ('Gemini API ' + r.status)});}
    const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [], part = parts.find(p => p.inlineData || p.inline_data), d = part && (part.inlineData || part.inline_data);
    if (!d || !d.data) return send(res, 502, {code: 'empty_completion', message: 'Gemini 沒有回傳圖片'});
    return send(res, 200, {image: `data:${d.mimeType || d.mime_type || 'image/png'};base64,${d.data}`, model: IMAGE_MODEL});
  } catch (e) {
    return send(res, 502, {code: 'upstream_error', message: String(e && e.message || e).slice(0, 200)});
  }
}
