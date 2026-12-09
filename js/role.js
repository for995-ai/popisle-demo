// 翻頁島 · 角色對話任務 (talk to the lesson's character)
// Every island has a character: 孔明, 小水滴滴滴, 張騫, or one the AI picks for a teacher's lesson (a person, or a thing
// that speaks for itself, like 心臟). The character keeps three "secrets", the key points of the lesson. The student's
// mission is to ask the right questions until all three are told.
//   With AI: Claude plays the character, answers only from the lesson text, and says which secret it just told.
//   Offline: the question is matched against each secret's trigger words and character pairs.
// The replies are typed out and spoken; the speed button (0.75× – 1.5×) changes both.
var Role = (function () {
'use strict';
let A = null, cur = null; // A: app hooks (bind); cur: the open conversation
const $ = id => document.getElementById(id), S = x => String(x == null ? '' : x).trim();
const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const grams = s => {const t = String(s).replace(/[\s，。、；：！？「」『』（）()《》〈〉,.!?;:]/g, ''), out = new Set(); for (let i = 0; i < t.length - 1; i++) out.add(t.slice(i, i + 2)); return out;};

/** Clean a role written by the AI. Returns null when it is not usable. */
function norm(r) {
  if (!r || typeof r !== 'object' || !S(r.name)) return null;
  const secrets = (Array.isArray(r.secrets) ? r.secrets : []).filter(s => s && S(s.fact)).slice(0, 3).map(s => ({fact: S(s.fact).slice(0, 80), ask: S(s.ask).slice(0, 20), keys: (Array.isArray(s.keys) ? s.keys : []).map(S).filter(k => k && k.length <= 8).slice(0, 5)}));
  if (secrets.length < 2) return null;
  const en = /^[\x20-\x7e]+$/.test(S(r.name));
  return {name: S(r.name).slice(0, en ? 16 : 8), emoji: S(r.emoji).slice(0, 4) || '🙂', persona: S(r.persona).slice(0, 40), hello: S(r.hello).slice(0, 80) || `你好，我是${S(r.name)}。`, mission: S(r.mission).slice(0, 20) || `問出${S(r.name)}的秘密`, secrets};
}
/** A role for a lesson without one (offline lessons, older lessons): an island guide who knows one point per page. */
function fallback(L) {
  const pages = (L.pages || []).slice(0, 3), plain = segs => (Array.isArray(segs) ? segs.map(x => x[1]).join('') : S(segs));
  const secrets = pages.map(p => {const t = plain(p.text), first = (t.split(/(?<=[。！？])/)[0] || t).slice(0, 70), kt = (p.keyTerms || []).filter(Boolean);
    return {fact: first, ask: (kt[0] ? kt[0] + '是什麼？' : p.title + '在說什麼？').slice(0, 20), keys: [...kt.slice(0, 3), p.title].filter(Boolean)};});
  return {name: '島嶼導遊', emoji: '🧭', persona: '熱心、愛出謎題的島嶼導遊', hello: `歡迎來到〈${L.title}〉島！我知道這座島的 ${secrets.length} 個秘密，問對問題，我就告訴你。`, mission: `問出導遊的 ${secrets.length} 個秘密`, secrets};
}

// ---------------------------------------------------------------- matching (offline)
function match(q, role, got) {
  let best = -1, bs = 0; const gq = grams(q.toLowerCase()), ql = q.toLowerCase();
  role.secrets.forEach((s, i) => {
    if (got[i]) return; let sc = s.keys.filter(k => ql.includes(String(k).toLowerCase())).length * 1.2; const g = grams((s.fact + s.ask).toLowerCase()); let n = 0; gq.forEach(x => {if (g.has(x)) n++;}); sc += n / Math.sqrt(gq.size + 1);
    if (sc > bs) {bs = sc; best = i;}
  });
  return bs >= 1 ? best : -1;
}
const HMM = ['嗯……', '這個嘛，', '問得好！', '哈哈，'];
function offline(L, role, q, got) {
  const k = match(q, role, got);
  if (k >= 0) return {reply: role.secrets[k].fact, reveal: k};
  if (/你是誰|你叫什麼|介紹/.test(q)) return {reply: role.hello, reveal: -1};
  const nxt = role.secrets.findIndex((s, i) => !got[i]), hint = nxt >= 0 && role.secrets[nxt].ask ? `不如問問我：「${role.secrets[nxt].ask}」` : '';
  let found = ''; try {const r = A.retrieve(L, q); const m = r.match(/「(.+)」/); if (m && /課文找到/.test(r)) found = `課文裡有一句：「${m[1]}」`;} catch (e) {}
  return {reply: HMM[Math.floor(Math.random() * HMM.length)] + (found || '這件事我可說不準。') + hint, reveal: -1};
}

// ---------------------------------------------------------------- AI
const PROMPT = (L, role, text, hist, q, got, grade) => `你在一本立體書互動課程裡扮演「${role.name}」，和臺灣${grade || '國中'}的學生對話。課名〈${L.title}〉。
角色設定：${role.persona || '親切、生動'}。用第一人稱、符合角色的身分和口吻，臺灣繁體中文，每次回答 70 字以內，口語、生動，適合國中生。
規則：
- 你也是學生讀這一課的小幫手：學生問課文裡看不懂的地方（字詞、句子、重點），就根據課文、用角色的口吻簡單說明；如果問的是練習題或測驗的答案，不要直接說出，改用一個提示引導他自己想。
- 只談和這一課有關的內容。內容必須符合下面的課文，不可以編造課文以外的史實、數字或細節；不確定的事，就用角色的口吻說自己不清楚。
- 學生問到和某個「秘密」有關的事，就用角色的口吻把那個秘密說出來（一次只說一個）。學生還沒問到時不要直接說出秘密，可以給一點暗示，鼓勵他繼續問。
- 學生說了不適當、或和課程無關的話，用角色的口吻溫和地把話題帶回這一課。
還沒說出的秘密：
${role.secrets.map((s, i) => got[i] ? '' : `${i + 1}. ${s.fact}`).filter(Boolean).join('\n') || '（都說完了，自由聊這一課的內容）'}
課文：${text.slice(0, 1400)}
${hist.length ? '剛才的對話：\n' + hist.slice(-6).map(h => (h.me ? '學生：' : role.name + '：') + h.t).join('\n') + '\n' : ''}學生：${q}
只輸出 JSON，不要其他文字：{"reply": 你的回答, "reveal": 這次說出的秘密編號（沒有就填 0）}`;
async function think(L, role, q, got, hist) {
  const sample = A.sample(), text = A.lessonText(L);
  if (sample) {
    try {
      const r = await sample(PROMPT(L, role, text, hist, q, got, A.gradeName(L)), {modelTier: 'quick', cache: false}), t = r.text || '', a = t.indexOf('{'), b = t.lastIndexOf('}');
      const j = JSON.parse(t.slice(a, b + 1)), reply = S(j.reply).slice(0, 200), k = Math.round(+j.reveal || 0) - 1;
      if (reply) return {reply, reveal: k >= 0 && k < role.secrets.length && !got[k] ? k : -1, ai: true};
    } catch (e) {}
  }
  return offline(L, role, q, got);
}

// ---------------------------------------------------------------- the conversation window
function portrait(role) {
  if (role.paint) {try {const c = A.figure(role.paint); if (c) {c.className = 'rl-fig'; return c;}} catch (e) {}}
  const d = document.createElement('div'); d.className = 'rl-emo'; d.textContent = role.emoji || '🙂'; return d;
}
const speedText = () => `${A.speed() < 1 ? '🐢' : A.speed() > 1 ? '🐇' : '🗣️'} ${A.speed()}×`;
function ui() {
  let ov = $('roleOv'); if (ov) return ov;
  ov = document.createElement('div'); ov.id = 'roleOv'; ov.className = 'overlay';
  ov.innerHTML = `<div class="rl-box"><div class="rl-side"><div class="rl-por" id="rlPor"></div><div class="rl-name" id="rlName"></div><div class="rl-mis" id="rlMis"></div></div>
    <div class="rl-main"><div class="rl-head"><span class="mono" id="rlTag">角色對話任務</span><span class="grow"></span><button class="rl-spd" id="rlSpd" title="說話速度：放慢或加快"></button><button class="rl-x" id="rlX" aria-label="關閉">✕</button></div>
    <div class="rl-log" id="rlLog"></div><div class="rl-sug" id="rlSug"></div>
    <div class="rl-row"><input id="rlIn" maxlength="100" placeholder="問問看……"><button class="primary" id="rlGo">問</button></div></div></div>`;
  document.body.appendChild(ov);
  ov.onclick = e => {if (e.target === ov) close();}; $('rlX').onclick = close;
  $('rlSpd').onclick = () => {A.cycleSpeed(); $('rlSpd').textContent = speedText();};
  $('rlGo').onclick = () => send($('rlIn').value); $('rlIn').onkeydown = e => {if (e.key === 'Enter' && !e.isComposing) send($('rlIn').value);};
  return ov;
}
function progress() {
  const {role, got} = cur, n = role.secrets.length, k = got.filter(Boolean).length;
  $('rlMis').innerHTML = `<div class="k mono">任務</div><b>${esc(role.mission)}</b><div class="rl-keys">${role.secrets.map((s, i) => `<i class="${got[i] ? 'on' : ''}" title="${got[i] ? esc(s.fact) : '還沒問出來'}">${got[i] ? '🔓' : '🔒'}</i>`).join('')}</div><div class="rl-cnt">${k}/${n}${k === n ? '　任務完成！' : ''}</div>`;
  const sug = role.secrets.map((s, i) => !got[i] && s.ask ? s.ask : null).filter(Boolean).slice(0, 2);
  $('rlSug').innerHTML = (k < n ? sug : ['還有什麼想告訴我的嗎？']).concat(cur.hist.length ? [] : ['你是誰？']).map(t => `<button class="sug">${esc(t)}</button>`).join('');
  $('rlSug').querySelectorAll('.sug').forEach(b => b.onclick = () => send(b.textContent));
}
function bubble(cls, text) {const d = document.createElement('div'); d.className = 'rl-b ' + cls; d.textContent = text; $('rlLog').appendChild(d); $('rlLog').scrollTop = $('rlLog').scrollHeight; return d;}
// type the reply out, at the chosen speed; a tap on the bubble shows it all at once
function typeOut(el, text, my) {
  return new Promise(res => {
    let i = 0; const cps = 22 * A.speed(), t0 = performance.now(); el.textContent = ''; el.classList.add('typing');
    const fin = () => {el.textContent = text; el.classList.remove('typing'); el.onclick = null; res();};
    el.onclick = () => {i = text.length;};
    const step = now => {if (!cur || cur.my !== my) return fin(); i = Math.max(i, Math.floor((now - t0) / 1000 * cps)); if (i >= text.length) return fin(); el.textContent = text.slice(0, i); $('rlLog').scrollTop = $('rlLog').scrollHeight; requestAnimationFrame(step);};
    requestAnimationFrame(step);
  });
}
async function say(text) {
  const c = cur, my = ++c.my, b = bubble('bot', ''); $('rlPor').classList.add('talk');
  A.speak(text, c.role.voice); await typeOut(b, text, my); if (cur === c && c.my === my) $('rlPor').classList.remove('talk');
}
async function send(raw) {
  const q = S(raw).slice(0, 100); if (!q || !cur || cur.busy) return; const c = cur; $('rlIn').value = ''; c.busy = true; $('rlGo').disabled = true;
  bubble('me', q); c.hist.push({me: 1, t: q}); A.record(`問${c.role.name}：「${q}」`);
  const wait = bubble('bot wait', '……');
  const r = await think(c.L, c.role, q, c.got, c.hist); wait.remove(); if (cur !== c) return;
  c.hist.push({me: 0, t: r.reply}); say(r.reply); c.busy = false; $('rlGo').disabled = false; // the next question can be asked while the reply is still being typed
  if (r.reveal >= 0 && !c.got[r.reveal]) {
    c.got[r.reveal] = 1; const n = c.got.filter(Boolean).length, all = n === c.role.secrets.length; c.save();
    const tag = document.createElement('div'); tag.className = 'rl-secret'; tag.innerHTML = `🔓 秘密 ${n}/${c.role.secrets.length}：${esc(c.role.secrets[r.reveal].fact)}`; $('rlLog').appendChild(tag); $('rlLog').scrollTop = $('rlLog').scrollHeight;
    A.sfx('ok'); A.xp(8, '問出一個秘密'); try {const r = tag.getBoundingClientRect(); Game.confetti(r.left + r.width / 2, r.top, all ? 70 : 24);} catch (e) {} A.record(`問出${c.role.name}的秘密 ${n}`);
    if (all) {const d = document.createElement('div'); d.className = 'rl-done'; d.innerHTML = `🏅 任務完成：${esc(c.role.mission)}`; $('rlLog').appendChild(d); $('rlLog').scrollTop = $('rlLog').scrollHeight; A.sfx('chime'); A.xp(25, '對話任務完成'); A.done(c.L);}
  }
  progress(); if (!matchMedia('(pointer: coarse)').matches) $('rlIn').focus();
}
function open(L) {
  const role = L.role; if (!role) return; ui(); const g = A.store(); const saved = g[L.id] || [];
  cur = {L, role, got: role.secrets.map((_, i) => saved[i] ? 1 : 0), hist: [], my: 0, busy: false, save() {A.store()[L.id] = cur.got.slice(); A.save();}};
  $('rlPor').innerHTML = ''; $('rlPor').appendChild(portrait(role)); $('rlName').textContent = role.name; $('rlTag').textContent = `角色對話任務 · 〈${L.title}〉`;
  $('rlLog').innerHTML = ''; $('rlSpd').textContent = speedText(); $('rlGo').disabled = false; $('roleOv').classList.add('show'); progress();
  const done = cur.got.every(Boolean); say(done ? `又見面了！秘密都告訴你了，還有什麼想問的嗎？` : role.hello);
  if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => $('rlIn').focus(), 60);
}
function close() {const ov = $('roleOv'); if (ov) ov.classList.remove('show'); if (cur) {cur.my++; cur = null; A.stop();}}
const doneOf = L => {if (!L || !L.role) return false; const s = A.store()[L.id] || []; return L.role.secrets.every((_, i) => s[i]);};
const countOf = L => {if (!L || !L.role) return 0; const s = A.store()[L.id] || []; return L.role.secrets.filter((_, i) => s[i]).length;};
// the text that tells the AI what character to create (inserted into the lesson schema)
const SCHEMA = `"role": {"name": 最適合和學生對話的角色（課文裡的人物，或把課文裡的事物擬人化，例如「小水滴」「心臟」，6字內）, "emoji": 代表這個角色的一個 emoji, "persona": 角色的個性與說話方式(24字內), "hello": 角色用第一人稱說的開場白，帶一點懸念(40字內), "mission": 給學生的對話任務名稱（例如「問出心臟的三個秘密」，16字內）, "secrets": [3 個 {"fact": 角色用第一人稱說出的一個課文重點(45字內，必須符合課文), "ask": 會問出這個秘密的提問範例(14字內), "keys": [2~4 個學生問到就會觸發的關鍵詞]}]}`;
function bind(api) {A = api;}
return {bind, norm, fallback, open, close, doneOf, countOf, match, offline, SCHEMA, get isOpen() {return !!cur;}};
})();
