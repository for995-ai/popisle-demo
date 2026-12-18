// 翻頁島 · 立體書機關 (hands-on pop-up mechanics)
// Four kinds of things the student does with the book instead of only answering multiple choice:
//   label   drag the names back onto the 3D pop-up picture (or tap a name, then tap its letter)
//   order   drag paper strips into the right order (or tap two strips to swap them)
//   slider  pull a paper tab and watch the 3D scene and the result change, then answer one question
//   flap    decide true / false (or one of two choices) for each flap, then the flap opens and explains
// The AI picks one per page when it writes a lesson; the built-in sample lessons carry hand-written ones.
// Play.render() only builds the DOM and reports what happens; app.js decides what the 3D book does.
var Play = (function () {
'use strict';
const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const S = x => String(x == null ? '' : x).trim();
const NAMES = {label: '拖拉標籤', order: '排順序', slider: '拉桿實驗', flap: '翻翻看'};
const ICON = {label: '🏷️', order: '🔢', slider: '🎚️', flap: '🃏'};
const OK = {label: '全部放對了！名稱都回到圖上了。', order: '順序完全正確！', slider: '答對了！你親手做了一次實驗。', flap: '全部翻完了！'};

/** Check a mechanic written by the AI (or by hand). Returns a clean copy, or null when it is not usable. */
function norm(m) {
  if (!m || typeof m !== 'object') return null; const type = S(m.type);
  if (type === 'label') return {type};
  if (type === 'order') {
    const items = (Array.isArray(m.items) ? m.items : []).map(S).filter(Boolean).map(x => x.slice(0, 40)).slice(0, 6);
    if (items.length < 3 || new Set(items).size !== items.length) return null;
    return {type, stem: S(m.stem) || '把卡片排成正確的順序。', items, ok: S(m.ok)};
  }
  if (type === 'slider') {
    const states = (Array.isArray(m.states) ? m.states : []).filter(x => x && S(x.t)).slice(0, 4).map(x => ({e: S(x.e).slice(0, 4) || '•', t: S(x.t).slice(0, 60)}));
    if (states.length < 2) return null; const q = m.q;
    const okq = q && Array.isArray(q.opts) && q.opts.length >= 2 && +q.ans >= 0 && +q.ans < q.opts.length;
    return {type, stem: S(m.stem) || '拉動拉桿，觀察結果的變化。', left: S(m.left).slice(0, 6) || '少', right: S(m.right).slice(0, 6) || '多', states, q: okq ? {stem: S(q.stem) || '你發現了什麼？', opts: q.opts.slice(0, 4).map(S), ans: +q.ans} : null, ok: S(m.ok)};
  }
  if (type === 'flap') {
    const choices = Array.isArray(m.choices) && m.choices.length === 2 ? m.choices.map(S) : ['對', '錯'];
    const flaps = (Array.isArray(m.flaps) ? m.flaps : []).filter(x => x && S(x.front)).slice(0, 4).map(x => ({front: S(x.front).slice(0, 50), back: S(x.back).slice(0, 70), ans: +x.ans === 1 ? 1 : 0}));
    if (flaps.length < 2) return null;
    return {type, stem: S(m.stem) || '先判斷，再翻開紙片看答案。', choices, flaps, ok: S(m.ok)};
  }
  return null;
}
/** No mechanic from the AI: put the sentences of the page back in order (works offline, for any text). */
function fallback(text) {
  const ss = S(text).split(/(?<=[。！？])/).map(x => x.trim()).filter(x => x.length > 3);
  if (ss.length < 3 || ss.length > 6 || ss.some(x => x.length > 40)) return null;
  return {type: 'order', stem: '把這一頁的句子排回課文的順序。', items: ss, ok: '順序正確！你已經掌握這一頁的來龍去脈。'};
}
// a shuffle that never returns the original order
// where the 3D book is relative to the text: beside it on wide screens, above it when the page is stacked (phones, portrait tablets)
function where() {try {const s = document.getElementById('stage').getBoundingClientRect(), l = document.getElementById('leafPage').getBoundingClientRect(); return s.bottom <= l.top + 20 ? {book: '上面', text: '下面'} : {book: '右邊', text: '左邊'};} catch (e) {return {book: '右邊', text: '左邊'};}}
function shuffled(n) {
  const a = Array.from({length: n}, (_, i) => i);
  for (let t = 0; t < 8; t++) {for (let i = n - 1; i > 0; i--) {const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]];} if (a.some((x, i) => x !== i)) break;}
  if (a.every((x, i) => x === i)) a.reverse(); return a;
}

// ---------------------------------------------------------------- order
function order(m, el, h) {
  const n = m.items.length; let cur = shuffled(n), sel = -1, tries = 0, solved = false;
  el.innerHTML = `<div class="pl-hint">按住卡片上下拖曳，或先點一張、再點另一張交換位置。</div><div class="pl-order"></div><button class="bq-sub pl-check">檢查順序</button><div class="pl-msg"></div>`;
  const box = el.querySelector('.pl-order'), msg = el.querySelector('.pl-msg');
  const draw = () => {
    box.innerHTML = cur.map((k, pos) => `<div class="pl-strip${pos === sel ? ' sel' : ''}" data-pos="${pos}"><i>${pos + 1}</i><span>${esc(m.items[k])}</span><b>⠿</b></div>`).join('');
    box.querySelectorAll('.pl-strip').forEach(s => s.onpointerdown = down);
  };
  function down(e) {
    if (solved || (e.button != null && e.button > 0)) return; e.preventDefault();
    const s = e.currentTarget, pos = +s.dataset.pos, rects = [...box.children].map(c => c.getBoundingClientRect()), y0 = e.clientY; let moved = false, to = pos;
    try {s.setPointerCapture(e.pointerId);} catch (err) {}
    s.onpointermove = ev => {
      const dy = ev.clientY - y0; if (!moved && Math.abs(dy) < 6) return; moved = true; s.classList.add('drag'); s.style.transform = `translateY(${dy}px)`;
      const cy = rects[pos].top + rects[pos].height / 2 + dy; to = rects.filter((r, i) => i !== pos && r.top + r.height / 2 < cy).length;
      [...box.children].forEach((c, i) => {if (i === pos) return; const shift = i > pos && i <= to ? -1 : i < pos && i >= to ? 1 : 0; c.style.transform = shift ? `translateY(${shift * (rects[pos].height + 6)}px)` : '';});
    };
    s.onpointerup = s.onpointercancel = () => {
      s.onpointermove = s.onpointerup = s.onpointercancel = null;
      if (moved) {const k = cur.splice(pos, 1)[0]; cur.splice(to, 0, k); sel = -1; h.tick && h.tick();}
      else if (sel < 0) sel = pos; else if (sel === pos) sel = -1; else {[cur[sel], cur[pos]] = [cur[pos], cur[sel]]; sel = -1; h.tick && h.tick();}
      msg.textContent = ''; draw();
    };
  }
  el.querySelector('.pl-check').onclick = () => {
    if (solved) return; tries++; const right = cur.filter((k, i) => k === i).length;
    draw(); [...box.children].forEach((c, i) => c.classList.add(cur[i] === i ? 'right' : 'wrong'));
    if (right === n) {solved = true; el.querySelector('.pl-check').style.display = 'none'; h.done(tries === 1);}
    else {msg.textContent = `有 ${right} 張的位置正確（綠色）。紅色的再調整看看，可以回課文找線索。`; h.no();}
  };
  draw(); return {};
}

// ---------------------------------------------------------------- slider (a pull tab)
function slider(m, el, h) {
  const n = m.states.length, seen = new Set([0]); let solved = false, asked = false, tries = 0;
  el.innerHTML = `<div class="pl-view"><div class="pl-emo"></div><div class="pl-txt"></div></div>
    <div class="pl-pull"><span>${esc(m.left)}</span><div class="pl-rail"><input type="range" min="0" max="100" value="0" aria-label="拉桿"><div class="pl-ticks">${m.states.map(() => '<i></i>').join('')}</div></div><span>${esc(m.right)}</span></div>
    <div class="pl-hint pl-left"></div><div class="pl-q"></div>`;
  const inp = el.querySelector('input'), emo = el.querySelector('.pl-emo'), txt = el.querySelector('.pl-txt'), left = el.querySelector('.pl-left'), ticks = [...el.querySelectorAll('.pl-ticks i')];
  let last = -1;
  const show = () => {
    const v = +inp.value / 100, i = Math.min(n - 1, Math.floor(v * n)); h.live(v); inp.style.setProperty('--v', (v * 100) + '%');
    if (i !== last) {last = i; emo.textContent = m.states[i].e; txt.textContent = m.states[i].t; emo.classList.remove('pop'); void emo.offsetWidth; emo.classList.add('pop'); seen.add(i); h.state(i);}
    ticks.forEach((t, k) => t.classList.toggle('on', seen.has(k)));
    const rest = n - seen.size; left.textContent = rest ? `把拉桿往右拉，還有 ${rest} 種結果還沒看到。` : (m.q ? '三種結果都看過了，回答下面的問題。' : ''); if (!rest) ask();
  };
  function ask() {
    if (asked) return; asked = true; if (!m.q) {solved = true; h.done(true); return;}
    const q = el.querySelector('.pl-q'); q.innerHTML = `<div class="pl-qs">${esc(m.q.stem)}</div>` + m.q.opts.map((o, k) => `<button class="bq-opt" data-k="${k}"><b>${'ABCD'[k]}</b><span>${esc(o)}</span></button>`).join('');
    q.querySelectorAll('.bq-opt').forEach(b => b.onclick = () => {
      if (solved) return; const k = +b.dataset.k; tries++;
      if (k === m.q.ans) {solved = true; b.classList.add('right'); q.querySelectorAll('.bq-opt').forEach(x => x.disabled = true); h.done(tries === 1);}
      else {b.classList.add('wrong'); b.disabled = true; h.no('再拉一次拉桿，比較兩端的結果有什麼不同。');}
    });
  }
  inp.oninput = show; show(); return {};
}

// ---------------------------------------------------------------- flaps
function flap(m, el, h) {
  let opened = 0, right = 0;
  el.innerHTML = `<div class="pl-flaps">${m.flaps.map((f, i) => `<div class="pl-flap" data-i="${i}"><div class="in"><div class="fr"><p>${esc(f.front)}</p><div class="ch">${m.choices.map((c, k) => `<button data-c="${k}">${esc(c)}</button>`).join('')}</div></div><div class="bk"><b></b><p>${esc(f.back)}</p></div></div></div>`).join('')}</div><div class="pl-msg"></div>`;
  el.querySelectorAll('.pl-flap').forEach(card => {
    const i = +card.dataset.i, f = m.flaps[i];
    card.querySelectorAll('.ch button').forEach(b => b.onclick = () => {
      if (card.classList.contains('open')) return; const c = +b.dataset.c, ok = c === f.ans; opened++; if (ok) right++;
      card.classList.add('open', ok ? 'right' : 'wrong'); card.querySelector('.bk b').textContent = ok ? `✓ 你選「${m.choices[c]}」，答對了` : `✗ 答案是「${m.choices[f.ans]}」`;
      h.flapped(i, ok, c);
      if (opened === m.flaps.length) {el.querySelector('.pl-msg').textContent = `翻開 ${m.flaps.length} 張，判斷對了 ${right} 張。`; h.done(right === m.flaps.length);}
    });
  });
  return {};
}

// ---------------------------------------------------------------- labels onto the 3D picture
// names: the label names. h.drop(name, x, y) answers 'ok' | 'bad' | 'near' | 'miss' for a drop at a screen point.
function label(m, el, h, names) {
  const order = shuffled(names.length).map(i => names[i]); let left = names.length, mistakes = 0, sel = null;
  el.innerHTML = `<div class="pl-hint">按住名稱，拖到${where().book}立體書上對應的<b>字母圓圈</b>放開。<br>也可以先點名稱，再點圖上的字母。</div><div class="pl-chips">${order.map(nm => `<button class="pl-chip" data-n="${esc(nm)}">${esc(nm)}</button>`).join('')}</div><div class="pl-msg"></div>`;
  const msg = el.querySelector('.pl-msg');
  const result = (chip, r) => {
    if (r === 'ok') {chip.classList.remove('sel', 'shake'); chip.classList.add('done'); chip.disabled = true; msg.textContent = `「${chip.dataset.n}」放對了！`; left--; h.ok(); if (!left) h.done(mistakes === 0);}
    else if (r === 'bad') {mistakes++; chip.classList.remove('shake'); void chip.offsetWidth; chip.classList.add('shake'); msg.textContent = `「${chip.dataset.n}」不在這個位置。回課文找線索，再試一次。`; h.no();}
    else if (r === 'near') msg.textContent = '要放在字母圓圈上喔。';
  };
  el.querySelectorAll('.pl-chip').forEach(chip => {
    chip.onpointerdown = e => {
      if (chip.disabled || (e.button != null && e.button > 0)) return; e.preventDefault(); const x0 = e.clientX, y0 = e.clientY; let ghost = null;
      try {chip.setPointerCapture(e.pointerId);} catch (err) {}
      chip.onpointermove = ev => {
        if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return;
        if (!ghost) {ghost = document.createElement('div'); ghost.className = 'pl-ghost'; ghost.textContent = chip.dataset.n; document.body.appendChild(ghost); chip.classList.add('lift');}
        ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; h.hover && h.hover(ev.clientX, ev.clientY);
      };
      chip.onpointerup = chip.onpointercancel = ev => {
        chip.onpointermove = chip.onpointerup = chip.onpointercancel = null; chip.classList.remove('lift');
        if (ghost) {ghost.remove(); h.hover && h.hover(null); result(chip, h.drop(chip.dataset.n, ev.clientX, ev.clientY));}
        else {el.querySelectorAll('.pl-chip').forEach(c => c.classList.toggle('sel', c === chip && sel !== chip)); sel = sel === chip ? null : chip; msg.textContent = sel ? `現在點${where().book}圖上「${sel.dataset.n}」的字母。` : '';}
      };
    };
  });
  // a tap on the picture while a name is selected
  return {tapAt(x, y) {if (!sel) return false; const c = sel, r = h.drop(c.dataset.n, x, y); if (r === 'ok' || r === 'bad') {sel = null; el.querySelectorAll('.pl-chip').forEach(b => b.classList.remove('sel'));} result(c, r); return true;}};
}

/** Build a mechanic into el. Hooks h: done(first), ok(), no(text), tick(), live(v), state(i), flapped(i, ok, choice), drop(name, x, y), hover(x, y). */
function render(m, el, h, names) {
  const noop = () => {}; h = Object.assign({ok: noop, no: noop, tick: noop, live: noop, state: noop, flapped: noop, drop: () => 'miss'}, h);
  el.className = 'pl is-' + m.type;
  if (m.type === 'order') return order(m, el, h);
  if (m.type === 'slider') return slider(m, el, h);
  if (m.type === 'flap') return flap(m, el, h);
  if (m.type === 'label') return label(m, el, h, names || []);
  return {};
}
const okText = m => m.ok || OK[m.type] || '完成！';
// the text that tells the AI what it may choose (inserted into the lesson schema)
const SCHEMA = `"play": 這一頁的「立體書機關」，讓學生動手操作，從下面挑「最適合這一頁內容」的一種：
     {"type": "label"}（這一頁的插圖有 3~5 個標示名稱、適合讓學生把名稱拖回圖上時）
     {"type": "order", "stem": 操作說明(30字內), "items": [3~5 個依「正確順序」排列的步驟、階段或層次，每個 18 字內]}（內容有先後、流程、由小到大時）
     {"type": "slider", "stem": 操作說明(30字內), "left": 拉桿左端(4字內), "right": 拉桿右端(4字內), "states": [3 個由左到右的 {"e": 一個 emoji, "t": 拉到這裡時會發生什麼(36字內)}], "q": {"stem": 拉完之後的問題, "opts": [3 個選項], "ans": 正解索引}}（有「變多/變少、變強/變弱會造成不同結果」的因果關係時）
     {"type": "flap", "stem": 操作說明(30字內), "flaps": [3 個 {"front": 一句判斷句(26字內，要用學生常見的迷思), "ans": 0 表示這句正確、1 表示這句錯誤, "back": 翻開後的說明(36字內)}]}（容易有迷思概念時）
     同一課的各頁請盡量用不同種類的機關，內容必須和這一頁的課文一致`;
return {norm, fallback, render, okText, where, NAMES, ICON, SCHEMA};
})();
