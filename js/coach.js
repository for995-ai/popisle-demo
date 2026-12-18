// 翻頁島 · 新手引導 (first-time guide)
// Three short tips, each shown once, right where the student has to act:
//   1. on the map: tap an island and the paper boat sails there
//   2. at the dock: step into the pop-up book
//   3. in the book: after reading, open the hands-on mechanic (or ask the character)
// The rest of the screen dims a little and a ring marks the button; tapping it (or 知道了) moves on. 跳過引導 turns all tips off.
var Coach = (function () {
'use strict';
let A = null, cur = null;
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const store = () => {const s = A.state(); return s.coach || (s.coach = {});};
const visible = el => {if (!el || !el.isConnected) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(el).visibility !== 'hidden';};

function place() {
  if (!cur) return;
  if (!visible(cur.target)) {cur.ring.style.opacity = cur.tip.style.opacity = 0; cur.raf = requestAnimationFrame(place); return;}
  const r = cur.target.getBoundingClientRect(), pad = 6; cur.ring.style.opacity = cur.tip.style.opacity = 1;
  Object.assign(cur.ring.style, {left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px'});
  const tw = cur.tip.offsetWidth, th = cur.tip.offsetHeight, below = r.bottom + 16 + th < innerHeight - 8;
  const x = Math.max(10, Math.min(innerWidth - tw - 10, r.left + r.width / 2 - tw / 2)), y = below ? r.bottom + 16 : r.top - 16 - th;
  Object.assign(cur.tip.style, {left: x + 'px', top: Math.max(8, y) + 'px'}); cur.tip.classList.toggle('up', !below);
  cur.tip.style.setProperty('--ax', Math.max(18, Math.min(tw - 18, r.left + r.width / 2 - x)) + 'px');
  cur.raf = requestAnimationFrame(place);
}
function close(mark) {
  if (!cur) return; const c = cur; cur = null; cancelAnimationFrame(c.raf);
  if (mark) {store()[c.id] = 1; A.save();}
  c.target.removeEventListener('click', c.onTarget, true); c.ring.remove(); c.tip.remove();
}
function show(id, target, text, step) {
  const s = store(); if (!A || s.off || s[id] || !target) return false; if (cur) {if (cur.id === id) return true; close(false);}
  const ring = document.createElement('div'), tip = document.createElement('div');
  ring.className = 'coachring'; tip.className = 'coachtip'; tip.setAttribute('role', 'dialog');
  tip.innerHTML = `<div class="ck mono">新手引導 ${step} / 3</div><div class="ct">${esc(text)}</div><div class="cb"><button class="cskip">跳過引導</button><button class="cok">知道了</button></div>`;
  document.body.append(ring, tip);
  const onTarget = () => close(true);
  cur = {id, target, ring, tip, onTarget, raf: 0};
  target.addEventListener('click', onTarget, true);
  tip.querySelector('.cok').onclick = () => close(true);
  tip.querySelector('.cskip').onclick = () => {store().off = 1; close(true);};
  place(); return true;
}
// 1. the map: the first island on screen, or the "load the demo lessons" button when the sea is empty
function map() {
  const isl = [...document.querySelectorAll('.mlabel.alive')].find(visible);
  if (isl) return show('map', isl, '點一座島，紙船就會自己開過去。也可以用方向鍵或 WASD 開船，順路撈起海上發光的漂流瓶。', 1);
  const all = document.getElementById('mapAll'); if (visible(all)) show('map', all, '先按這裡載入範例課，海上就會長出島嶼。', 1);
}
// 2. docked at an island with a book
function dock(island) {if (island && island.alive) setTimeout(() => show('dock', document.getElementById('dockGo'), '按這裡，走進這座島的立體書。', 2), 450);}
// 3. the first question card in the book
function read(pill) {setTimeout(() => show('read', pill, `讀完${Play.where().text}的課文，點這裡玩這一頁的立體書機關。看不懂的地方，可以按課文上方的「🎭 問角色」。`, 3), 300);}
function bind(api) {A = api;}
const reset = () => {const s = A.state(); s.coach = {}; A.save();};
return {bind, map, dock, read, close, reset};
})();
