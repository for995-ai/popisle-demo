// AI connection for every place the page can run.
//   claude.ai artifact → Claude through the viewer's account (window.claude.use('sample'))
//   self-hosted site (Vercel) → our own /api/ai endpoint, which keeps the API key on the server
//   GitHub Pages / opened from disk → no AI; the app falls back to its offline path
// Every route returns the same thing: an async function sample(prompt, {images, onText}) → {text}.
var AIConn = (function () {
'use strict';
const CODE_KEY = 'popisle-ai-code';
let code = ''; try {code = localStorage.getItem(CODE_KEY) || '';} catch (e) {}
const state = {via: 'none', needCode: false, model: '', image: false};

// shrink a photo before upload: long side 1568px, JPEG — keeps requests small and fast
function toJpeg(blob) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(blob), im = new Image();
    im.onload = () => {const k = Math.min(1, 1568 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok({type: 'image/jpeg', data: c.toDataURL('image/jpeg', .85).split(',')[1]});};
    im.onerror = () => {URL.revokeObjectURL(url); no({code: 'image_rejected', message: '圖片讀不出來'});};
    im.src = url;
  });
}
async function remote(prompt, opts) {
  opts = opts || {};
  const imgs = opts.images ? await Promise.all([].slice.call(opts.images.length != null ? opts.images : [opts.images]).slice(0, 3).map(toJpeg)) : [];
  let r;
  try {r = await fetch('api/ai', {method: 'POST', headers: {'Content-Type': 'application/json', 'X-Access-Code': code}, body: JSON.stringify({prompt, images: imgs}), signal: opts.signal});}
  catch (e) {throw {code: e && e.name === 'AbortError' ? 'cancelled' : 'upstream_error', message: '連不上 AI 伺服器'};}
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {if (j.code === 'need_code') {setCode(''); state.needCode = true; if (api.onNeedCode) api.onNeedCode();} throw {code: j.code || 'upstream_error', message: j.message || ('HTTP ' + r.status)};}
  if (opts.onText) try {opts.onText({text: j.text, delta: j.text});} catch (e) {}
  return {text: j.text, truncated: !!j.truncated};
}
function setCode(c) {code = c || ''; try {code ? localStorage.setItem(CODE_KEY, code) : localStorage.removeItem(CODE_KEY);} catch (e) {}}

/** Resolve to a sample() function, or null when no AI is reachable from here. */
async function connect() {
  if (window.claude && window.claude.use) {
    try {const s = await window.claude.use('sample'); if (s) {state.via = 'claude'; return s;}} catch (e) {}
    return null; // inside claude.ai the page cannot reach other servers anyway
  }
  if (location.protocol === 'file:' || /\.github\.io$/.test(location.hostname)) return null; // static hosting: no server to ask
  try {
    const r = await fetch('api/ai', {method: 'GET', cache: 'no-store'});
    if (!r.ok || !/json/.test(r.headers.get('content-type') || '')) return null;
    const j = await r.json(); if (!j.ready) return null;
    state.via = 'server'; state.needCode = !!j.needCode && !code; state.model = j.model || ''; state.image = !!j.image;
    return remote;
  } catch (e) {return null;}
}
/** Gemini paints a picture through our server (only on the self-hosted site). Resolves to a data: URL. */
async function image(prompt) {
  if (state.via !== 'server' || !state.image) throw {code: 'not_available', message: '沒有設定 Gemini'};
  const r = await fetch('api/ai', {method: 'POST', headers: {'Content-Type': 'application/json', 'X-Access-Code': code}, body: JSON.stringify({kind: 'image', prompt})});
  const j = await r.json().catch(() => ({})); if (!r.ok || !j.image) throw {code: j.code || 'upstream_error', message: j.message || ('HTTP ' + r.status)}; return j.image;
}
const api = {connect, setCode, state, image, get hasCode() {return !!code;}, onNeedCode: null};
return api;
})();
