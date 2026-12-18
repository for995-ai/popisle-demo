// 翻頁島 · 試用研究模式 (classroom trial: pre-test, post-test, SUS)
// For a real trial with students. Turn it on in 老師後台, or open the page with ?study=1.
//   - before a lesson: the island challenge's questions as a short pre-test (no feedback, no score shown)
//   - the island challenge itself is the post-test (first answers only)
//   - after the first finished island: the System Usability Scale (10 items, standard Chinese wording) and two questions on enjoyment
//   - time spent per lesson
// Everything stays on this device. The teacher dashboard shows a summary and exports a CSV (Excel-ready) per device.
var Study = (function () {
'use strict';
let A = null;
const $ = id => document.getElementById(id), esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const st = () => {const s = A.state(); return s.study || (s.study = {on: false, pid: '', rows: [], sus: {}});};
const SUS = ['我想我會願意經常使用這個系統。', '我覺得這個系統過於複雜。', '我認為這個系統很容易使用。', '我想我會需要有人協助才能使用這個系統。', '我覺得這個系統的各項功能整合得很好。',
  '我覺得這個系統太不一致。', '我想大部分的人能很快學會使用這個系統。', '我覺得這個系統使用起來很笨拙。', '我對使用這個系統很有信心。', '我需要學習很多東西才能開始使用這個系統。'];
const EXTRA = ['和讀課本相比，用立體書學比較有趣。', '我想繼續用這個方式學下一課。'];
const susScore = a => a && a.length === 10 && a.every(Boolean) ? a.reduce((s, v, i) => s + (i % 2 ? 5 - v : v - 1), 0) * 2.5 : null;
const rowOf = (pid, id) => st().rows.find(r => r.pid === pid && r.id === id);

function overlay(html) {let ov = $('studyOv'); if (!ov) {ov = document.createElement('div'); ov.id = 'studyOv'; ov.className = 'overlay'; document.body.appendChild(ov);} ov.innerHTML = `<div class="obox studybox">${html}</div>`; ov.classList.add('show'); return ov;}
const closeOv = () => {const ov = $('studyOv'); if (ov) ov.classList.remove('show');};

const on = () => !!st().on;
const needPre = L => on() && !!(L && L.exam && L.exam.length) && !rowOf(st().pid, L.id);
/** The pre-test: the island challenge's questions, answered before learning. Resolves when done (or skipped). */
function pre(L) {
  return new Promise(res => {
    const s = st(), qs = L.exam, ans = []; let i = 0;
    const start = () => {
      const pid = s.pid;
      const step = () => {
        if (i >= qs.length) {s.rows.push({pid, id: L.id, title: L.title, subject: L.subject || '', pre: ans.slice(), post: [], t0: Date.now(), t1: 0, stars: 0}); A.save(); A.record && A.record(`試用研究：${pid} 完成前測 ${ans.filter(Boolean).length}/${qs.length}`); closeOv(); return res();}
        const q = qs[i];
        const ov = overlay(`<div class="k mono">Pre-test · 學前小測驗　${i + 1} / ${qs.length}</div><h2>${esc(q.q)}</h2><p class="fine">還沒學也沒關係，憑直覺選一個。這不會計分，也不會顯示答案。</p>${q.opts.map((o, k) => `<button class="bq-opt" data-k="${k}">${'ABCD'[k]}　${esc(o)}</button>`).join('')}`);
        ov.querySelectorAll('.bq-opt').forEach(b => b.onclick = () => {ans.push(+b.dataset.k === q.ans ? 1 : 0); i++; step();});
      };
      step();
    };
    if (s.pid) return start();
    const ov = overlay(`<div class="k mono">Trial · 試用研究</div><h2>請輸入你的編號</h2><p class="fine">老師會給你一個編號（例如 S01）。開始前先做 ${qs.length} 題學前小測驗，學完再做一次，比較看看學到多少。</p><input id="stPid" maxlength="16" placeholder="例如 S01" style="width:100%;padding:12px;font-size:17px;border-radius:12px;margin:8px 0"><button class="primary" id="stGo" style="width:100%">開始</button>`);
    const go = () => {const v = $('stPid').value.trim().slice(0, 16); if (!v) return $('stPid').focus(); s.pid = v; A.save(); start();};
    $('stGo').onclick = go; $('stPid').onkeydown = e => {if (e.key === 'Enter') go();}; setTimeout(() => $('stPid').focus(), 50);
  });
}
/** First answer to each island-challenge question = the post-test. */
function post(L, i, ok) {if (!on()) return; const r = rowOf(st().pid, L.id); if (!r || r.t1 || r.post[i] != null) return; r.post[i] = ok ? 1 : 0; A.save();}
/** The island is finished: stop the clock, then (once per student) the usability questionnaire. */
function after(L, info) {
  if (!on()) return; const s = st(), r = rowOf(s.pid, L.id); if (r && !r.t1) {r.t1 = Date.now(); r.stars = info.stars || 0; r.secrets = info.secrets || 0; r.plays = info.plays || 0; A.save();}
  if (!s.sus[s.pid]) setTimeout(sus, 2600);
}
function sus() {
  const s = st(), a = new Array(10).fill(0), x = [0, 0];
  const scale = (name, k) => `<div class="likert" data-g="${name}" data-k="${k}">${[1, 2, 3, 4, 5].map(v => `<button data-v="${v}">${v}</button>`).join('')}</div>`;
  const ov = overlay(`<div class="k mono">Feedback · 使用感受（約 1 分鐘）</div><h2>你覺得翻頁島好用嗎？</h2><p class="fine">1 = 非常不同意，5 = 非常同意。沒有標準答案，照你的感覺選。</p>
    <ol class="suslist">${SUS.map((t, k) => `<li><span>${t}</span>${scale('s', k)}</li>`).join('')}${EXTRA.map((t, k) => `<li class="ex"><span>${t}</span>${scale('x', k)}</li>`).join('')}</ol>
    <textarea id="stNote" rows="2" maxlength="300" placeholder="想對我們說的話（選填）：最喜歡什麼？哪裡卡住？" style="width:100%;border-radius:12px;padding:10px;margin-top:6px"></textarea>
    <div class="fine" id="stMiss"></div><button class="primary" id="stSend" style="width:100%;margin-top:8px">送出</button>`);
  ov.querySelectorAll('.likert').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => {g.querySelectorAll('button').forEach(o => o.classList.toggle('on', o === b)); (g.dataset.g === 's' ? a : x)[+g.dataset.k] = +b.dataset.v;}));
  $('stSend').onclick = () => {
    const miss = a.map((v, k) => v ? 0 : k + 1).filter(Boolean); if (miss.length) {$('stMiss').textContent = `還有第 ${miss.join('、')} 題沒選喔。`; return;}
    s.sus[s.pid] = {a: a.slice(), fun: x[0], more: x[1], note: $('stNote').value.trim().slice(0, 300), score: susScore(a), at: Date.now()}; A.save();
    A.record && A.record(`試用研究：${s.pid} 完成使用感受問卷，SUS ${susScore(a)}`); overlay(`<h2>謝謝你！🎉</h2><p>你的回饋會幫助我們把翻頁島做得更好。</p><button class="primary" id="stEnd" style="width:100%">繼續探索</button>`); $('stEnd').onclick = closeOv;
  };
}

// ---------------------------------------------------------------- teacher side
const pct = (a, n) => n ? Math.round(a / n * 100) : null;
function summary() {
  const s = st(), rows = s.rows.filter(r => r.t1), pre = rows.reduce((t, r) => t + r.pre.filter(Boolean).length, 0), post = rows.reduce((t, r) => t + r.post.filter(Boolean).length, 0),
    n = rows.reduce((t, r) => t + r.pre.length, 0), sus = Object.values(s.sus).map(v => v.score).filter(v => v != null), fun = Object.values(s.sus).map(v => v.fun).filter(Boolean);
  return {students: new Set(s.rows.map(r => r.pid)).size, lessons: rows.length, pre: pct(pre, n), post: pct(post, n), sus: sus.length ? Math.round(sus.reduce((a, b) => a + b, 0) / sus.length * 10) / 10 : null, susN: sus.length,
    fun: fun.length ? Math.round(fun.reduce((a, b) => a + b, 0) / fun.length * 10) / 10 : null, mins: rows.length ? Math.round(rows.reduce((t, r) => t + (r.t1 - r.t0), 0) / rows.length / 6000) / 10 : null};
}
function csv() {
  const s = st(), head = ['編號', '課程代碼', '課名', '科目', '前測答對', '後測答對', '題數', '前測%', '後測%', '進步(百分點)', '學習分鐘', '星數', '問出角色秘密', 'SUS分數', ...SUS.map((_, k) => 'SUS' + (k + 1)), '比讀課本有趣', '想繼續學', '回饋', '完成時間'];
  const q = v => {const t = String(v == null ? '' : v); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;};
  const lines = s.rows.map(r => {const f = s.sus[r.pid] || {}, a = r.pre.filter(Boolean).length, b = r.post.filter(Boolean).length, n = r.pre.length;
    return [r.pid, r.id, r.title, r.subject, a, r.t1 ? b : '', n, pct(a, n), r.t1 ? pct(b, n) : '', r.t1 ? pct(b, n) - pct(a, n) : '', r.t1 ? Math.round((r.t1 - r.t0) / 6000) / 10 : '', r.stars || '', r.secrets == null ? '' : r.secrets, f.score == null ? '' : f.score, ...(f.a || new Array(10).fill('')), f.fun || '', f.more || '', f.note || '', r.t1 ? new Date(r.t1).toLocaleString('zh-TW') : ''].map(q).join(',');});
  return '\ufeff' + [head.map(q).join(','), ...lines].join('\r\n');
}
function download() {
  const text = csv(), name = `翻頁島試用資料_${new Date().toISOString().slice(0, 10)}.csv`;
  try {const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type: 'text/csv;charset=utf-8'})); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => {URL.revokeObjectURL(a.href); a.remove();}, 1000); return true;} catch (e) {return false;}
}
/** The panel at the top of the teacher dashboard. */
function panel() {
  const s = st(), m = summary(), cell = (v, unit, label) => `<div class="stc"><b>${v == null ? '—' : v + unit}</b><span>${label}</span></div>`;
  return `<div class="box studypanel"><div class="sph"><div><b>試用研究模式</b>　<span class="fine">讓學生試用時收集前測、後測和 SUS 使用性問卷，資料存在這台裝置，可匯出 CSV。</span></div><button id="stToggle" class="${s.on ? 'primary' : ''}">${s.on ? '已開啟' : '開啟'}</button></div>
    ${s.on || s.rows.length ? `<div class="stgrid">${cell(m.students, ' 人', '受試學生')}${cell(m.lessons, ' 課', '完成課數')}${cell(m.pre, '%', '前測答對率')}${cell(m.post, '%', '後測答對率')}${cell(m.pre != null && m.post != null ? (m.post - m.pre >= 0 ? '+' : '') + (m.post - m.pre) : null, '', '進步（百分點）')}${cell(m.sus, '', `SUS 平均（${m.susN} 份）`)}${cell(m.fun, ' / 5', '比讀課本有趣')}${cell(m.mins, ' 分', '每課平均時間')}</div>
    <div class="stbtns"><span class="fine">目前受試者：<b>${esc(s.pid || '（尚未輸入）')}</b></span><button id="stNext">換下一位受試者</button><button id="stCsv">⬇ 匯出 CSV</button><button id="stCopy">複製資料</button><button id="stClear">清除試用資料</button></div>
    <div class="fine">SUS 68 分是一般水準，80 分以上屬於優良。多台裝置試用時，請在每台匯出 CSV 再合併。也可以把網址加上 <code>?study=1</code>，學生打開就自動進入試用模式。</div>` : ''}</div>`;
}
function bindPanel(refresh) {
  const s = st(), b = id => $(id);
  if (b('stToggle')) b('stToggle').onclick = () => {s.on = !s.on; A.save(); refresh();};
  if (b('stNext')) b('stNext').onclick = () => {if (!confirmLike('換下一位：這台裝置的學習進度（星星、XP）會歸零，試用資料會保留。')) return; s.pid = ''; A.resetProgress(); A.save(); refresh();};
  if (b('stCsv')) b('stCsv').onclick = () => {if (!download()) A.toast('這個環境不能直接下載，請改用「複製資料」，貼到 Excel。');};
  if (b('stCopy')) b('stCopy').onclick = () => {navigator.clipboard.writeText(csv().slice(1)).then(() => A.toast('已複製，可以直接貼到 Excel 或 Google 試算表。'), () => A.toast('複製失敗，請改用匯出 CSV。'));};
  if (b('stClear')) b('stClear').onclick = () => {if (!confirmLike('確定要清除這台裝置的所有試用資料？清除後無法復原。')) return; s.rows = []; s.sus = {}; s.pid = ''; A.save(); refresh();};
}
// a two-tap confirm instead of window.confirm (dialogs are blocked in some embedded views)
let armed = null;
function confirmLike(msg) {if (armed === msg) {armed = null; return true;} armed = msg; A.toast(msg + '　再按一次確認。'); setTimeout(() => {if (armed === msg) armed = null;}, 4000); return false;}
function bind(api) {A = api; try {if (new URLSearchParams(location.search).get('study') === '1') {st().on = true; A.save();}} catch (e) {}}
return {bind, on, needPre, pre, post, after, panel, bindPanel, summary, csv, susScore};
})();
