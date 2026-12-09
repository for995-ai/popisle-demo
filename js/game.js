// 翻頁島 · game layer and learner model
//  - XP and levels, 1–3 stars per island, a collection book of island cards
//  - Bayesian Knowledge Tracing (BKT): a mastery estimate for every concept of every lesson, updated after each first try
//  - 書精靈: a reading companion the student can ask; AI answers only from the lesson text (offline: text retrieval)
//  - AI marking of the open question against a three-part rubric (offline: a self-check list)
var Game = (function () {
'use strict';
let A = null; // the app's hooks, set by bind()
const $ = id => document.getElementById(id), esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const st = () => {const S = A.state(); if (!S.game) S.game = {xp: 0, mastery: {}, asked: {}, graded: {}}; return S.game;};

// ---------------------------------------------------------------- BKT
// p(L0) prior mastery, p(T) learning on each opportunity, p(S) slip, p(G) guess (4 options → .25)
const BKT = {L0: .25, T: .18, S: .1, G: .25};
function bkt(p, correct, guess) {
  const G = guess || BKT.G, post = correct ? p * (1 - BKT.S) / (p * (1 - BKT.S) + (1 - p) * G) : p * BKT.S / (p * BKT.S + (1 - p) * (1 - G));
  return post + (1 - post) * BKT.T;
}
const SKILL = {'字詞': '字詞理解', '因果': '因果推理', '遷移': '生活遷移', '理解': '內容理解'};
/** The concepts of a lesson, in order: one per reading question (page or sample-lesson question) + one per test skill. */
function concepts(L) {
  const out = [];
  if (L.paged) L.pages.forEach((p, i) => out.push({key: 'p' + i, name: p.title}));
  else {(L.quiz || []).forEach((q, i) => out.push({key: 'q' + i, name: String(q.tag || '提問 ' + (i + 1)).replace(/^Q\d+\s*·\s*/, '')})); (L.play || []).forEach((m, j) => out.push({key: 'm' + j, name: m.skill || (typeof Play !== 'undefined' ? Play.NAMES[m.type] : '動手操作')}));}
  [...new Set((L.exam || []).map(q => q.tag))].forEach(t => out.push({key: 'x:' + t, name: SKILL[t] || t}));
  return out;
}
function mastery(L) {const m = st().mastery[L.id] || {}; return concepts(L).map(c => ({...c, p: m[c.key] == null ? null : m[c.key]}));}
/** Record one answer. Only first tries move the model (a retry after a hint is not independent evidence). */
function answer(L, key, correct, first, nOpts) {
  if (!first) return; const g = st(), m = g.mastery[L.id] || (g.mastery[L.id] = {});
  m[key] = bkt(m[key] == null ? BKT.L0 : m[key], correct, nOpts ? 1 / nOpts : BKT.G); A.save();
}
/** The question that practises the weakest concept (for "複習一題"). */
function weakest(L) {
  const ms = mastery(L), pool = [];
  if (L.paged) L.pages.forEach((p, i) => pool.push({key: 'p' + i, q: p.q.stem, opts: p.q.opts, ans: p.q.ans, why: p.q.ok}));
  else (L.quiz || []).forEach((q, i) => pool.push({key: 'q' + i, q: q.stem, opts: q.opts, ans: q.ans, why: q.ok}));
  (L.exam || []).forEach(q => pool.push({key: 'x:' + q.tag, q: q.q, opts: q.opts, ans: q.ans, why: q.why}));
  const p = k => {const c = ms.find(c => c.key === k); return c && c.p != null ? c.p : .5;};
  pool.sort((a, b) => p(a.key) - p(b.key) || Math.random() - .5);
  const lowest = pool.filter(x => p(x.key) === p(pool[0].key)); return lowest[Math.floor(Math.random() * lowest.length)];
}

// ---------------------------------------------------------------- XP, levels, stars
const levelOf = xp => Math.floor(Math.sqrt(xp / 50)) + 1, xpFor = lv => 50 * (lv - 1) * (lv - 1);
function hud() {const g = st(), lv = levelOf(g.xp), a = xpFor(lv), b = xpFor(lv + 1), el = $('navLv'); if (el) {el.innerHTML = `<b>Lv.${lv}</b><i><s style="width:${Math.round((g.xp - a) / (b - a) * 100)}%"></s></i><span>${g.xp} XP</span>`;}}
// where the student last touched: rewards pop up right there, so the feedback is on the thing they did
let lastPt = null; addEventListener('pointerdown', e => {lastPt = {x: e.clientX, y: e.clientY, t: performance.now()};}, true);
const here = () => lastPt && performance.now() - lastPt.t < 2500 ? lastPt : null;
function float(text, x, y, cls) {const el = document.createElement('div'); el.className = 'xpf ' + (cls || ''); el.textContent = text; el.style.left = x + 'px'; el.style.top = y + 'px'; document.body.appendChild(el); setTimeout(() => el.remove(), 1300);}
const CF = ['#e0644f', '#e8c46a', '#6fd3a0', '#7fa8d9', '#c98fd8', '#fff'];
function confetti(x, y, n) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const p = x == null ? (here() || {x: innerWidth / 2, y: innerHeight / 2}) : {x, y};
  for (let i = 0; i < (n || 28); i++) {const el = document.createElement('i'), a = Math.random() * Math.PI * 2, r = 80 + Math.random() * 160, t = .8 + Math.random() * .7; el.className = 'cf'; el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; el.style.background = CF[i % CF.length];
    el.style.setProperty('--x', Math.cos(a) * r + 'px'); el.style.setProperty('--y', Math.sin(a) * r * .7 + 140 * t + 'px'); el.style.setProperty('--r', (Math.random() * 900 - 450) + 'deg'); el.style.setProperty('--t', t + 's'); document.body.appendChild(el); setTimeout(() => el.remove(), t * 1000 + 100);}
}
function xp(n, why) {
  const g = st(), before = levelOf(g.xp); g.xp += n; A.save(); hud(); const p = here();
  if (p) float(`+${n} XP`, p.x, p.y - 24); toast(`+${n} XP${why ? '　' + why : ''}`);
  if (levelOf(g.xp) > before) setTimeout(() => {toast(`升級！Lv.${levelOf(g.xp)}`, 'lv'); float(`升級！Lv.${levelOf(g.xp)}`, innerWidth / 2, innerHeight * .4, 'lv'); confetti(innerWidth / 2, innerHeight * .4, 60); if (A.onLevel) A.onLevel(levelOf(g.xp));}, 700);
  setTimeout(checkQuests, 900);
}

// ---------------------------------------------------------------- voyage quests (shown on the map)
// each quest checks the saved state; finishing one pays out once. Three are shown at a time, in order.
const QUESTS = [
  {id: 'isl1', t: '守住第一座島（完成測驗）', xp: 30, ok: (g, S) => Object.keys(S.done).length >= 1},
  {id: 'bot1', t: '開船撈起一個漂流瓶', xp: 20, ok: g => (g.bottles || 0) >= 1},
  {id: 'play3', t: '完成 3 個立體書機關', xp: 25, ok: g => (g.plays || 0) >= 3},
  {id: 'role1', t: '問出一位角色的全部秘密', xp: 30, ok: g => Object.values(g.roles || {}).some(r => r && r.length && r.every(Boolean) && r.length >= 2)},
  {id: 'star3', t: '在一座島拿到 ★★★', xp: 30, ok: (g, S) => Object.values(S.done).some(d => d.stars >= 3)},
  {id: 'bot3', t: '撈起 3 個漂流瓶', xp: 30, ok: g => (g.bottles || 0) >= 3},
  {id: 'isl3', t: '守住 3 座島', xp: 50, ok: (g, S) => Object.keys(S.done).length >= 3},
  {id: 'lv4', t: '升到 Lv.4，紙船換上金帆', xp: 40, ok: g => levelOf(g.xp) >= 4},
  {id: 'play10', t: '完成 10 個立體書機關', xp: 40, ok: g => (g.plays || 0) >= 10},
];
function quests() {const g = st(), done = g.quests || {}; return QUESTS.filter(q => !done[q.id]).slice(0, 3).map(q => ({...q, met: q.ok(g, A.state())}));}
function checkQuests() {
  const g = st(), S = A.state(); g.quests = g.quests || {}; let paid = false;
  for (const q of QUESTS.filter(q => !g.quests[q.id]).slice(0, 3)) if (q.ok(g, S)) {g.quests[q.id] = 1; paid = true; g.xp += q.xp; toast(`航海任務完成：${q.t}　+${q.xp} XP`, 'lv'); confetti(innerWidth / 2, innerHeight * .3, 50);}
  if (paid) {A.save(); hud(); if (A.onQuest) A.onQuest();}
}
function count(key, n) {const g = st(); g[key] = (g[key] || 0) + (n || 1); A.save(); setTimeout(checkQuests, 400);}
function toast(text, kind) {
  let box = $('toasts'); if (!box) {box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box);}
  const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.textContent = text; box.appendChild(t); setTimeout(() => t.classList.add('out'), 1900); setTimeout(() => t.remove(), 2500);
}
const starsOf = (right, n, hearts) => right === n && hearts === 3 ? 3 : right >= Math.ceil(n / 2) ? 2 : 1;
const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);

// ---------------------------------------------------------------- the island challenge (final test) wording
const hearts = h => '❤️'.repeat(Math.max(0, h)) + '🤍'.repeat(Math.max(0, 3 - h));

// ---------------------------------------------------------------- collection book
function openBook() {
  const g = st(), S = A.state(), all = A.lessons().filter(l => S.gen[l.id]), lv = levelOf(g.xp), got = all.filter(l => S.done[l.id]).length, stars = all.reduce((s, l) => s + ((S.done[l.id] || {}).stars || 0), 0);
  let ov = $('bookOv'); if (!ov) {ov = document.createElement('div'); ov.id = 'bookOv'; ov.className = 'overlay'; document.body.appendChild(ov); ov.onclick = e => {if (e.target === ov) ov.classList.remove('show');};}
  ov.innerHTML = `<div class="obox wide"><div class="ohead"><div><div class="k mono">Collection · 我的收集冊</div><h2>Lv.${lv}　·　${g.xp} XP　·　★ ${stars}　·　島嶼卡 ${got}/${all.length}</h2></div><button class="oclose" aria-label="關閉">✕</button></div>
    ${all.length ? `<div class="cgrid">${all.map(L => {const d = S.done[L.id], ms = mastery(L).filter(c => c.p != null);
      return `<div class="ccard${d ? '' : ' locked'}"><div class="cimg" style="background-image:url('${A.cardImage(L)}')">${d ? '' : '<span>🔒 完成這座島解鎖</span>'}</div>
        <div class="cbody"><div class="k mono">${esc(L.subject)} · ${esc(L.lessonNo || '')}</div><b>〈${esc(L.title)}〉</b><div class="cstars">${starStr((d || {}).stars || 0)}</div>
        ${ms.length ? ms.map(c => `<div class="mrow"><span>${esc(c.name)}</span><i><s class="${c.p >= .8 ? 'ok' : c.p < .45 ? 'bad' : ''}" style="width:${Math.round(c.p * 100)}%"></s></i><em>${Math.round(c.p * 100)}%</em></div>`).join('') : '<div class="mnone">還沒有作答紀錄</div>'}</div></div>`;}).join('')}</div>
      <div class="onote">掌握度由「貝氏知識追蹤（BKT）」估計：每次第一次作答都會更新這個概念「已經學會」的機率。綠色 ≥ 80% 表示大致掌握；紅色 < 45% 會優先出現在「複習一題」。</div>` : '<div class="onote">還沒有島嶼。先到海圖載入範例，或請老師上傳教材。</div>'}</div>`;
  ov.querySelector('.oclose').onclick = () => ov.classList.remove('show'); ov.classList.add('show');
}

// ---------------------------------------------------------------- 書精靈 (ask the book)
const SPRITE_PROMPT = (L, pg, q, grade) => `你是立體書裡的「書精靈」，陪臺灣${grade || '國中'}的學生讀課文。只能根據下面的課文回答，用臺灣繁體中文，口氣親切，80 字以內。
規則：
- 課文裡找得到答案時，引導學生回到課文的關鍵句，可以直接說明，但不要長篇大論。
- 如果學生問的是這一頁的練習題答案，不要直接說出選項，改用一個提示性的問題引導他自己想。
- 課文沒有提到的，就說「課文沒有提到」，可以補一句簡短、正確的常識，並提醒去問老師。
- 和學習無關或不適當的問題，溫和地把話題帶回課文。
課名：〈${L.title}〉${pg.title ? '　這一頁：' + pg.title : ''}
這一頁的課文：${pg.text}
${pg.q ? '這一頁的練習題（不要洩漏答案）：' + pg.q + '\n' : ''}學生的問題：${q}`;
const grams = s => {const t = String(s).replace(/[\s，。、；：！？「」『』（）()《》〈〉,.!?;:]/g, ''), out = new Set(); for (let i = 0; i < t.length - 1; i++) out.add(t.slice(i, i + 2)); return out;};
/** Offline: the sentence of the lesson that shares the most character pairs with the question, plus any glossary hit. */
function retrieve(L, pg, q) {
  const gq = grams(q), terms = Object.values(L.gloss || {}).filter(g => g && q.includes(g[0]));
  if (terms.length) return `「${terms[0][0]}」：${terms[0][1]}`;
  const pool = [pg.text].concat(L.paged ? L.pages.map(p => p.text || '') : []).join('。').split(/(?<=[。！？])/).map(s => s.trim()).filter(s => s.length > 4);
  let best = null, bs = 0; for (const s of pool) {const g = grams(s); let n = 0; gq.forEach(x => {if (g.has(x)) n++;}); const sc = n / Math.sqrt(g.size + 1); if (sc > bs) {bs = sc; best = s;}}
  return best && bs > .25 ? `我在課文找到這句，答案的線索就在裡面：「${best}」` : '課文裡好像沒有直接提到這件事。可以換個問法，或把問題記下來問老師喔！';
}
function spriteOpen(L, pg) {
  const box = $('sprite'); if (!box) return; box.classList.add('show'); const inp = $('spriteIn'); setTimeout(() => inp.focus(), 50);
  const sugg = (L.paged ? (pg.keyTerms || []) : Object.values(L.gloss || {}).map(g => g[0])).slice(0, 3);
  $('spriteSug').innerHTML = sugg.map(w => `<button class="sug">${esc(w)}是什麼意思？</button>`).join('') + '<button class="sug">這一頁的重點是什麼？</button>';
  $('spriteSug').querySelectorAll('.sug').forEach(b => b.onclick = () => {inp.value = b.textContent; ask(L, pg);});
  $('spriteGo').onclick = () => ask(L, pg); inp.onkeydown = e => {if (e.key === 'Enter') ask(L, pg);};
}
async function ask(L, pg) {
  const inp = $('spriteIn'), q = inp.value.trim().slice(0, 120); if (!q) return; inp.value = '';
  const log = $('spriteLog'), me = document.createElement('div'); me.className = 'sp me'; me.textContent = q; log.appendChild(me);
  const ans = document.createElement('div'); ans.className = 'sp bot'; ans.textContent = '……'; log.appendChild(ans); log.scrollTop = log.scrollHeight;
  const g = st(); (g.asked[L.id] || (g.asked[L.id] = [])).push(q); if (g.asked[L.id].length > 30) g.asked[L.id].shift(); A.save(); A.record(`問書精靈：「${q}」`);
  const sample = A.sample(), text = pg.text || '';
  if (sample) {
    try {const r = await sample(SPRITE_PROMPT(L, {title: pg.title, text, q: pg.qStem}, q, A.gradeName(L)), {modelTier: 'quick', cache: false}); ans.textContent = (r.text || '').trim().slice(0, 240) || retrieve(L, pg, q); ans.classList.add('ai');}
    catch (e) {ans.textContent = retrieve(L, pg, q) + '（AI 暫時沒有回應，先用課文回答你）';}
  } else ans.textContent = retrieve(L, pg, q);
  log.scrollTop = log.scrollHeight; if (g.asked[L.id].length === 1) xp(5, '第一次發問');
}

// ---------------------------------------------------------------- open question: AI marking with a rubric
const RUBRIC = ['說出自己的想法和原因', '用到這一課的內容或關鍵詞', '連結到生活或自己的經驗'];
const GRADE_PROMPT = (L, q, model, answer) => `你是臺灣國中老師，用下面三項規準評一題開放題的學生回答，每項 0、1、2 分：
1. ${RUBRIC[0]}　2. ${RUBRIC[1]}　3. ${RUBRIC[2]}
只輸出 JSON：{"scores": [三個整數], "good": 一句具體稱讚(30字內), "next": 一句具體的改進建議(40字內)}
語氣鼓勵、具體，不要批評學生本人；回答太短或離題就給低分並溫和說明。
課名：〈${L.title}〉　題目：${q}　參考答案：${model || '（無）'}
學生的回答：${answer}`;
async function grade(L, q, model, answer) {
  const sample = A.sample(); if (!sample) return null;
  const r = await sample(GRADE_PROMPT(L, q, model, answer), {modelTier: 'quick', cache: false}), t = r.text || '', a = t.indexOf('{'), b = t.lastIndexOf('}');
  const j = JSON.parse(t.slice(a, b + 1)), sc = (j.scores || []).slice(0, 3).map(x => Math.max(0, Math.min(2, Math.round(+x || 0))));
  while (sc.length < 3) sc.push(0); return {scores: sc, good: String(j.good || ''), next: String(j.next || '')};
}
const rubricHTML = (sc, good, next) => `<div class="rub">${RUBRIC.map((r, i) => `<div class="rr"><span>${r}</span><b>${'●'.repeat(sc[i])}${'○'.repeat(2 - sc[i])}</b></div>`).join('')}${good ? `<div class="rg">👍 ${esc(good)}</div>` : ''}${next ? `<div class="rn">💡 ${esc(next)}</div>` : ''}</div>`;
const selfCheckHTML = () => `<div class="rub self"><div class="rk">寫完了？用這三點檢查自己：</div>${RUBRIC.map((r, i) => `<label class="rc"><input type="checkbox" data-i="${i}"> ${r}</label>`).join('')}</div>`;

function bind(api) {A = api; hud();}
return {bind, hud, xp, toast, float, confetti, quests, checkQuests, count, QUESTS, answer, mastery, concepts, weakest, starsOf, starStr, hearts, openBook, spriteOpen, grade, rubricHTML, selfCheckHTML, RUBRIC, levelOf, bkt, retrieve};
})();
