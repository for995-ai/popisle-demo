// 翻頁島 · game layer and learner model
//  - XP and levels, 1–3 stars per island, a collection book of island cards
//  - Bayesian Knowledge Tracing (BKT): a mastery estimate for every concept of every lesson, updated after each first try
//  - 書精靈: a reading companion the student can ask; AI answers only from the lesson text (offline: text retrieval)
//  - AI marking of the open question against a three-part rubric (offline: a self-check list)
//  - a guided tour for judges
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
  else (L.quiz || []).forEach((q, i) => out.push({key: 'q' + i, name: String(q.tag || '提問 ' + (i + 1)).replace(/^Q\d+\s*·\s*/, '')}));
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
function xp(n, why) {
  const g = st(), before = levelOf(g.xp); g.xp += n; A.save(); hud();
  toast(`+${n} XP${why ? '　' + why : ''}`); if (levelOf(g.xp) > before) setTimeout(() => toast(`升級！Lv.${levelOf(g.xp)}`, 'lv'), 700);
}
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

// ---------------------------------------------------------------- tour for judges
const TOUR = [
  {t: '老師只給主題，AI 查課綱自編', d: '選年級、版本、科目，從課本目錄點一個單元。AI 先查課綱範圍，再寫課文、畫插圖、出題（離線版會載入預先做好的範例）。', go: 'teacher'},
  {t: '學習海圖：我的書架', d: '左上角切換年級與版本；老師發布的島，外觀由課程內容產生：插圖卡片、課名旗、科目植物。', go: 'map'},
  {t: '翻開立體書', d: '先看故事預告、猜一猜，再進入閱讀：左頁是課文和提問，右頁是會動的立體場景。', go: 'lesson'},
  {t: '找一找、問書精靈', d: '插圖上的名稱變成字母，直接在立體書上點出答案；讀不懂可以按「問書精靈」，AI 只根據課文回答、用提問引導。', go: 'read'},
  {t: '守島挑戰與收集冊', d: '測驗有 3 顆心和連擊，完成得到星星、經驗值和島嶼卡；收集冊顯示每個概念的掌握度（BKT）。', go: 'book'},
  {t: '老師後台', d: '看全班與個人的概念掌握度、學生問了書精靈什麼、答錯最多的題目，決定下一堂課要補哪裡。', go: 'dash'},
];
let tourAt = -1;
function tour(i) {
  tourAt = i; let el = $('tour'); if (!el) {el = document.createElement('div'); el.id = 'tour'; document.body.appendChild(el);}
  if (i < 0 || i >= TOUR.length) {el.classList.remove('show'); return;}
  const s = TOUR[i]; el.innerHTML = `<div class="k mono">評審導覽 ${i + 1} / ${TOUR.length}</div><h3>${s.t}</h3><p>${s.d}</p><div class="trow2"><button id="tourPrev"${i ? '' : ' disabled'}>←</button><button class="primary" id="tourGo">帶我看 →</button><button id="tourNext">${i < TOUR.length - 1 ? '下一步' : '結束'}</button><button id="tourX" title="關閉">✕</button></div><div class="tdots">${TOUR.map((x, k) => `<i class="${k === i ? 'on' : k < i ? 'done' : ''}"></i>`).join('')}</div>`;
  el.classList.add('show');
  $('tourPrev').onclick = () => tour(i - 1); $('tourNext').onclick = () => tour(i + 1); $('tourX').onclick = () => tour(-1); $('tourGo').onclick = () => A.tourGo(s.go);
}

function bind(api) {A = api; hud();}
return {bind, hud, xp, toast, answer, mastery, concepts, weakest, starsOf, starStr, hearts, openBook, spriteOpen, grade, rubricHTML, selfCheckHTML, RUBRIC, tour, get tourAt() {return tourAt;}, levelOf, bkt, retrieve};
})();
