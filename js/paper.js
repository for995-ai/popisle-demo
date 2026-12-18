// 翻頁島 · 手作紙雕插圖渲染 (hand-made paper art)
// Every lesson illustration is written as a small SVG (by hand, by Claude, or Claude's labels over a Gemini picture).
// Drawn as-is, flat SVG looks computer-made. PaperArt redraws it the way a person would make it with paper and pencils:
//   - outlines with a slight hand wobble (rough.js, MIT, https://github.com/rough-stuff/rough), the same wobble every time
//   - solid paper colours with a light coloured-pencil hatch on top, so large shapes are not flat digital fills
//   - fibre grain on everything that is painted
//   - labels in 霞鶩文楷 (LXGW WenKai TC, SIL OFL), a book typeface with a handwritten warmth
// Art direction follows the "paper and ink, made by hand" idea from Anthropic's canvas-design skill: muted earth colours,
// imperfect edges, texture instead of gradients. Falls back to the plain SVG when rough.js is not loaded.
var PaperArt = (function () {
'use strict';
const W = 960, H = 600, FONT = '"LXGW WenKai TC", "Noto Serif TC", "PingFang TC", "Microsoft JhengHei", serif';
const ok = () => typeof rough !== 'undefined' && typeof document !== 'undefined';
let host = null, queue = Promise.resolve(), grainPat = null;
const seedOf = (s, i) => {let h = 2166136261; for (let k = 0; k < s.length; k++) h = Math.imul(h ^ s.charCodeAt(k), 16777619); return ((h ^ (i * 2654435761)) >>> 0) % 2147483646 + 1;};

function grain(ctx) {
  if (!grainPat) {const c = document.createElement('canvas'); c.width = c.height = 192; const x = c.getContext('2d'), d = x.createImageData(192, 192); let s = 7;
    for (let i = 0; i < d.data.length; i += 4) {s = (s * 16807) % 2147483647; const v = 128 + ((s % 1000) / 1000 - .5) * 120; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255;}
    x.putImageData(d, 0, 0); for (let k = 0; k < 60; k++) {s = (s * 16807) % 2147483647; x.strokeStyle = `rgba(${s % 2 ? 255 : 60},${s % 2 ? 255 : 50},${s % 2 ? 250 : 40},.16)`; x.lineWidth = .6; x.beginPath(); const a = s % 192, b = (s >> 8) % 192; x.moveTo(a, b); x.quadraticCurveTo(a + 6, b + (s % 7) - 3, a + 10 + (s % 9), b + (s % 5) - 2); x.stroke();}
    grainPat = ctx.createPattern(c, 'repeat');}
  return grainPat;
}
// parse a CSS colour into [r, g, b, a]
const probe = (() => {let c = null; return col => {if (!c) {c = document.createElement('canvas').getContext('2d');} c.fillStyle = '#000'; c.fillStyle = col; const v = c.fillStyle; if (v[0] === '#') return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16), 1]; const m = v.match(/[\d.]+/g) || [0, 0, 0, 1]; return [+m[0], +m[1], +m[2], m[3] == null ? 1 : +m[3]];};})();
const hex = ([r, g, b]) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const shade = (col, k) => {const c = probe(col); return hex(c.map((v, i) => i < 3 ? (k < 0 ? v * (1 + k) : v + (255 - v) * k) : v));};

function paint(svgText, base) {
  if (!host) {host = document.createElement('div'); host.setAttribute('aria-hidden', 'true'); host.style.cssText = 'position:absolute;left:-10000px;top:0;width:480px;height:300px;overflow:hidden;opacity:0;pointer-events:none';}
  if (!host.parentNode) document.body.appendChild(host);
  host.innerHTML = svgText; const svg = host.querySelector('svg'); if (!svg) throw new Error('no svg');
  svg.setAttribute('width', 480); svg.setAttribute('height', 300); if (!svg.getAttribute('viewBox')) svg.setAttribute('viewBox', '0 0 480 300');
  const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d'), rc = rough.canvas(c);
  if (base) ctx.drawImage(base, 0, 0, W, H);
  const all = [...svg.querySelectorAll('rect,circle,ellipse,line,polyline,polygon,path,text')], key = svgText.length + ':' + svgText.slice(0, 200);
  all.forEach((el, i) => {
    if (el.closest('defs,clipPath,mask,pattern,symbol,marker,linearGradient,radialGradient')) return;
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return;
    const m = el.getCTM && el.getCTM(); if (!m) return; ctx.setTransform(2 * m.a, 2 * m.b, 2 * m.c, 2 * m.d, 2 * m.e, 2 * m.f);
    const colour = v => {if (!v || v === 'none') return null; if (v.startsWith('url(')) {const id = (v.match(/#([^"')]+)/) || [])[1], g = id && svg.getElementById ? svg.querySelector('#' + CSS.escape(id)) : null, stop = g && g.querySelector('stop'); return stop ? (getComputedStyle(stop).stopColor || '#999') : null;} return v;};
    const fill = colour(cs.fill), stroke = colour(cs.stroke), sw = parseFloat(cs.strokeWidth) || 1, alpha = (+cs.opacity || 1), fa = (+cs.fillOpacity || 1) * alpha, sa = (+cs.strokeOpacity || 1) * alpha;
    const tag = el.nodeName.toLowerCase(), A = n => parseFloat(el.getAttribute(n)) || 0;
    if (tag === 'text') {
      const fs = parseFloat(cs.fontSize) || 16, wt = +cs.fontWeight >= 600 || cs.fontWeight === 'bold' ? 700 : 400, anchor = el.getAttribute('text-anchor') || cs.textAnchor;
      ctx.font = `${wt} ${fs}px ${FONT}`; ctx.textAlign = anchor === 'middle' ? 'center' : anchor === 'end' ? 'right' : 'left'; ctx.textBaseline = 'alphabetic';
      const tx = A('x'), ty = A('y'), t = el.textContent || '';
      if (stroke && sw) {ctx.globalAlpha = sa; ctx.lineWidth = sw; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.strokeText(t, tx, ty);}
      ctx.globalAlpha = fa; ctx.fillStyle = fill || '#000'; ctx.fillText(t, tx, ty); ctx.globalAlpha = 1; return;
    }
    const size = (() => {try {const b = el.getBBox(); return Math.max(b.width, b.height);} catch (e) {return 50;}})();
    const dash = cs.strokeDasharray && cs.strokeDasharray !== 'none' ? cs.strokeDasharray.split(/[ ,]+/).map(parseFloat).filter(x => !isNaN(x)) : null;
    const o = {seed: seedOf(key, i), roughness: size < 14 ? .35 : size < 40 ? .7 : 1.05, bowing: size < 30 ? .4 : .9, stroke: stroke || 'none', strokeWidth: sw * .95, disableMultiStroke: sw < 2.2 || size < 20,
      fill: fill || undefined, fillStyle: 'solid', preserveVertices: size < 20, strokeLineDash: dash || undefined, curveStepCount: 11};
    let shape = null;
    if (tag === 'rect') {const x = A('x'), y = A('y'), w = A('width'), h = A('height'), rx = Math.min(A('rx') || A('ry'), w / 2, h / 2);
      shape = rx > .5 ? ['path', `M${x + rx} ${y}H${x + w - rx}Q${x + w} ${y} ${x + w} ${y + rx}V${y + h - rx}Q${x + w} ${y + h} ${x + w - rx} ${y + h}H${x + rx}Q${x} ${y + h} ${x} ${y + h - rx}V${y + rx}Q${x} ${y} ${x + rx} ${y}Z`] : ['rectangle', x, y, w, h];}
    else if (tag === 'circle') shape = ['circle', A('cx'), A('cy'), 2 * A('r')];
    else if (tag === 'ellipse') shape = ['ellipse', A('cx'), A('cy'), 2 * A('rx'), 2 * A('ry')];
    else if (tag === 'line') shape = ['line', A('x1'), A('y1'), A('x2'), A('y2')];
    else if (tag === 'polyline' || tag === 'polygon') {const n = (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(parseFloat), pts = []; for (let k = 0; k + 1 < n.length; k += 2) pts.push([n[k], n[k + 1]]); if (pts.length < 2) return; shape = [tag === 'polygon' ? 'polygon' : 'linearPath', pts];}
    else if (tag === 'path') {const d = el.getAttribute('d'); if (!d) return; shape = ['path', d];}
    if (!shape) return; const [fn, ...args] = shape, closed = fn !== 'line' && fn !== 'linearPath';
    const draw = opts => {try {rc[fn](...args, opts);} catch (e) {}};
    if (fill && closed) {ctx.globalAlpha = fa; draw({...o, stroke: 'none'});
      if (size > 26 && fa > .6) {ctx.globalAlpha = .2 * fa; draw({...o, seed: o.seed + 7, stroke: 'none', fill: shade(fill, -.32), fillStyle: 'hachure', hachureAngle: -38, hachureGap: Math.max(3.2, size / 30), fillWeight: .55, roughness: 1.3});}}
    if (stroke && sw > 0) {ctx.globalAlpha = sa; draw({...o, fill: undefined});}
    ctx.globalAlpha = 1;
  });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // paper fibre on everything painted (the transparent background stays clean for the paper-cut edge)
  ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = .11; ctx.fillStyle = grain(ctx); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  host.innerHTML = ''; return c;
}
let fontReady = null;
const fontsFor = text => {try {return Promise.race([document.fonts.load(`400 20px "LXGW WenKai TC"`, text || '字'), new Promise(r => setTimeout(r, 2500))]);} catch (e) {return Promise.resolve();}};
/** Render an SVG string (and an optional base picture under it) to a 960 x 600 hand-made canvas. Calls run one at a time. */
function render(svgText, base) {
  const texts = (svgText.match(/>([^<>]{1,40})<\/text>/g) || []).join('');
  // one picture at a time, with a pause between them so the page stays responsive on slow computers
  const job = queue.then(() => new Promise(r => (window.requestIdleCallback || setTimeout)(() => r(), {timeout: 120}))).then(() => fontsFor(texts)).then(() => paint(svgText, base));
  queue = job.catch(() => {}); return job;
}
return {ok, render, shade, FONT};
})();
