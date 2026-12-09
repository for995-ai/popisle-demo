// 翻頁島 · 示範課（國中、高中 × 國文、數學、英文）
// Six finished lessons in the same shape Custom.fromTopic returns, so they play exactly like a teacher's lesson:
// a page of text, one hands-on mechanic per page, a character to interview, and the island challenge.
//   國文 uses public-domain classics (陶淵明〈桃花源記〉、蘇軾〈赤壁賦〉) with plain-language translations.
//   數學 and 英文 are original texts written for this demo.
// Every illustration is a small hand-written SVG; js/paper.js redraws it with hand-made lines and paper texture.
var DEMOS = (function () {
'use strict';
const INK = '#3b2f2a', svg = b => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300" width="960" height="600">${b}</svg>`;
const O = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`, O2 = `stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;
const TX = (size, col) => `font-size="${size || 19}" font-weight="700" font-family="sans-serif" fill="${col || INK}"`;
// a label (a name the student may have to drag back) with an optional leader line [x1, y1, x2, y2]
const lab = (t, x, y, ln) => (ln ? `<line x1="${ln[0]}" y1="${ln[1]}" x2="${ln[2]}" y2="${ln[3]}" ${O2}/>` : '') + `<text x="${x}" y="${y}" text-anchor="middle" ${TX(19)}>${t}</text>`;
// plain words on the picture (longer than a label, never turned into a marker)
const words = (t, x, y, size, col, anchor) => `<text data-w="1" x="${x}" y="${y}" text-anchor="${anchor || 'middle'}" ${TX(size || 17, col)}>${t}</text>`;
const C = {paper: '#f3e9d2', peach: '#f2b8bd', peach2: '#e38f98', leaf: '#93b26f', leaf2: '#5f8a52', water: '#9cc4cf', water2: '#6f9fb3', bark: '#8a5a3c', ochre: '#d9a45b', brick: '#b5523b', sky: '#cfe0e3', night: '#33405e', moon: '#f3d27c', stone: '#b9b2a4', wood: '#c08a55', cream: '#fbf4e2', red: '#c9553f', gold: '#e2b64f', blue: '#6c8fbf', green: '#7fae7a', pink: '#e9a7b0'};
const sc = (sky, ground, mid) => ({sky, ground, back: [], mid, front: []});

// ---------------------------------------------------------------- shared little drawings
const peachTree = (x, y, s) => {s = s || 1; const b = (dx, dy, r, c) => `<circle cx="${x + dx * s}" cy="${y + dy * s}" r="${r * s}" fill="${c}" ${O2}/>`;
  return `<path d="M${x - 4 * s} ${y + 46 * s} C${x - 2 * s} ${y + 25 * s} ${x - 6 * s} ${y + 10 * s} ${x} ${y} C${x + 4 * s} ${y + 14 * s} ${x + 5 * s} ${y + 28 * s} ${x + 6 * s} ${y + 46 * s}Z" fill="${C.bark}" ${O2}/>` +
    b(-16, -6, 17, C.peach) + b(14, -8, 18, C.peach) + b(0, -22, 19, C.peach) + b(-4, 4, 14, '#f6cdd1') + `<circle cx="${x - 8 * s}" cy="${y - 14 * s}" r="${3 * s}" fill="${C.peach2}"/><circle cx="${x + 12 * s}" cy="${y - 4 * s}" r="${3 * s}" fill="${C.peach2}"/><circle cx="${x + 2 * s}" cy="${y - 28 * s}" r="${3 * s}" fill="${C.peach2}"/>`;};
const petals = pts => pts.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2.4" transform="rotate(${r} ${x} ${y})" fill="${C.peach}" ${O2}/>`).join('');
const tuft = (x, y) => `<path d="M${x - 10} ${y} Q${x - 8} ${y - 14} ${x - 3} ${y - 18} M${x} ${y} Q${x + 1} ${y - 16} ${x + 2} ${y - 22} M${x + 9} ${y} Q${x + 9} ${y - 12} ${x + 14} ${y - 16}" fill="none" stroke="${C.leaf2}" stroke-width="2.4" stroke-linecap="round"/>`;
const house = (x, y, w, roof) => `<rect x="${x}" y="${y}" width="${w}" height="${w * .62}" fill="${C.cream}" ${O}/><path d="M${x - 8} ${y + 2} L${x + w / 2} ${y - w * .42} L${x + w + 8} ${y + 2}Z" fill="${roof || C.brick}" ${O}/><rect x="${x + w * .4}" y="${y + w * .28}" width="${w * .2}" height="${w * .34}" fill="${C.wood}" ${O2}/>`;
const person = (x, y, body, hat) => `<path d="M${x - 13} ${y + 34} C${x - 12} ${y + 14} ${x - 8} ${y + 6} ${x} ${y + 6} C${x + 8} ${y + 6} ${x + 12} ${y + 14} ${x + 13} ${y + 34}Z" fill="${body}" ${O}/><circle cx="${x}" cy="${y - 2}" r="8.5" fill="#f2d3b3" ${O}/>` + (hat === 'straw' ? `<path d="M${x - 17} ${y - 3} L${x} ${y - 19} L${x + 17} ${y - 3}Z" fill="${C.ochre}" ${O}/>` : hat === 'scholar' ? `<rect x="${x - 7}" y="${y - 17}" width="14" height="9" rx="2" fill="${INK}"/>` : `<path d="M${x - 9} ${y - 4} Q${x} ${y - 16} ${x + 9} ${y - 4}" fill="${INK}"/>`);
const boat = (x, y, w) => `<path d="M${x - w / 2} ${y} Q${x} ${y + 22} ${x + w / 2} ${y} L${x + w / 2 - 6} ${y - 4} L${x - w / 2 + 6} ${y - 4}Z" fill="${C.wood}" ${O}/>`;
const weight = (x, y) => `<path d="M${x - 9} ${y} L${x + 9} ${y} L${x + 7} ${y - 13} L${x - 7} ${y - 13}Z" fill="#a8a39a" ${O2}/><rect x="${x - 3}" y="${y - 18}" width="6" height="5" rx="1" fill="#a8a39a" ${O2}/>`;
const bee = (x, y, s, rot) => {s = s || 1; return `<g transform="translate(${x} ${y}) rotate(${rot || 0}) scale(${s})"><ellipse cx="-4" cy="-13" rx="11" ry="7" fill="#eef4f6" fill-opacity=".85" ${O2}/><ellipse cx="7" cy="-12" rx="10" ry="6" fill="#eef4f6" fill-opacity=".85" ${O2}/><ellipse cx="0" cy="0" rx="17" ry="11" fill="${C.gold}" ${O}/><path d="M-5 -10 Q-8 0 -5 10 M4 -10 Q1 0 4 10" fill="none" stroke="${INK}" stroke-width="4"/><circle cx="19" cy="-1" r="7" fill="${INK}"/><path d="M-17 0 L-24 1" ${O2}/></g>`;};
const hexes = (x0, y0, cols, rows, r, fillFn) => {let o = ''; const w = r * Math.sqrt(3); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {const cx = x0 + i * w + (j % 2) * w / 2, cy = y0 + j * r * 1.5, f = fillFn ? fillFn(i, j) : '#f0c867';
  o += `<polygon points="${[0, 1, 2, 3, 4, 5].map(k => {const a = Math.PI / 3 * k + Math.PI / 6; return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1);}).join(' ')}" fill="${f}" ${O2}/>`;} return o;};

// ================================================================= 國中國文〈桃花源記〉
const TH1 = svg(`
<path d="M0 120 C60 90 110 100 160 80 C220 60 280 88 330 70 C390 50 440 72 480 60 L480 150 L0 170Z" fill="#c9d8b4" ${O2}/>
<path d="M40 300 C120 250 170 232 228 204 C276 180 318 142 348 98 L372 102 C350 150 314 192 268 218 C212 250 172 276 132 300Z" fill="${C.water}" ${O}/>
<path d="M150 266 Q180 256 200 250 M250 214 Q270 204 286 194 M310 160 Q322 150 332 136" fill="none" stroke="#f4fbfd" stroke-width="2.4" stroke-linecap="round"/>
${peachTree(62, 196, 1)}${peachTree(112, 160, .92)}${peachTree(160, 128, .82)}${peachTree(206, 104, .7)}
${peachTree(330, 214, 1)}${peachTree(388, 176, .95)}${peachTree(430, 134, .85)}${peachTree(296, 96, .62)}
${petals([[90, 120, 20], [140, 96, -30], [250, 150, 40], [300, 190, 10], [360, 140, -20], [230, 250, 60], [190, 196, -10], [420, 220, 30], [275, 120, 70]])}
${boat(222, 238, 70)}${person(214, 204, '#7c8f6a', 'straw')}<path d="M236 214 L262 250" ${O}/>
${tuft(380, 262)}${tuft(410, 270)}${tuft(440, 258)}${tuft(30, 230)}
${lab('桃花林', 96, 72, [100, 78, 118, 124])}${lab('溪', 330, 270, [322, 256, 300, 226])}${lab('漁人', 150, 290, [166, 276, 200, 238])}${lab('芳草', 432, 292, [420, 278, 410, 262])}`);
const TH2 = svg(`
<path d="M0 300 L0 80 C30 50 70 40 110 60 C140 72 160 100 176 140 C188 170 196 220 200 300Z" fill="${C.stone}" ${O}/>
<path d="M30 110 C50 100 70 104 90 96 M40 160 C70 150 100 156 130 150 M30 220 C70 214 110 222 150 214" fill="none" stroke="#8f887b" stroke-width="2"/>
<ellipse cx="104" cy="196" rx="20" ry="27" fill="#4b4038" ${O}/><ellipse cx="106" cy="200" rx="11" ry="16" fill="#f7e7b0"/>
<path d="M126 190 L150 180 M128 202 L154 202 M126 214 L150 224" stroke="#f3d77a" stroke-width="3" stroke-linecap="round"/>
<path d="M200 262 C240 250 280 254 320 246" fill="none" stroke="#d9c49a" stroke-width="9" stroke-linecap="round"/>
<rect x="206" y="226" width="92" height="56" fill="#b9cf86" ${O}/><rect x="300" y="226" width="96" height="56" fill="#dcc977" ${O}/><rect x="398" y="226" width="76" height="56" fill="#a9c47c" ${O}/>
<path d="M214 240 H290 M214 254 H290 M214 268 H290 M308 240 H388 M308 254 H388 M308 268 H388" stroke="#7f9a55" stroke-width="1.6"/>
${house(236, 150, 46)}${house(318, 138, 52, '#8f5a44')}
<ellipse cx="420" cy="196" rx="40" ry="16" fill="${C.water}" ${O}/><path d="M402 196 Q414 190 426 196" fill="none" stroke="#f4fbfd" stroke-width="2"/>
<path d="M440 160 L444 70 M452 162 L458 80 M462 164 L470 92" stroke="${C.leaf2}" stroke-width="5" stroke-linecap="round"/>
<path d="M444 90 l-14 -6 M446 110 l14 -8 M456 100 l-14 -4 M460 120 l14 -6 M468 112 l-12 -4" stroke="${C.leaf}" stroke-width="4" stroke-linecap="round"/>
<circle cx="292" cy="210" r="7" fill="#fbf4e2" ${O2}/><path d="M298 206 l6 -3" ${O2}/><circle cx="366" cy="212" r="6" fill="${C.ochre}" ${O2}/>
${lab('小口', 58, 252, [70, 240, 92, 214])}${lab('良田', 250, 298, [250, 284, 250, 270])}${lab('美池', 424, 240, [424, 226, 424, 212])}${lab('桑竹', 412, 54, [424, 60, 444, 76])}${lab('屋舍', 270, 112, [282, 118, 300, 140])}`);
const TH3 = svg(`
<path d="M300 40 C330 20 380 22 400 40 C430 30 470 50 470 80 C480 110 450 130 420 124 C400 140 350 140 330 124 C300 130 280 110 286 88 C270 70 284 48 300 40Z" fill="#eef0ec" ${O}/>
<path d="M330 92 Q350 80 370 92 Q390 80 410 92" fill="none" stroke="#c9ccc4" stroke-width="2.4"/>
<path d="M20 286 C90 270 120 230 170 224 C230 216 250 180 300 170 C340 162 360 148 380 130" fill="none" stroke="#d9c49a" stroke-width="16" stroke-linecap="round" stroke-dasharray="1 0"/>
<path d="M20 286 C90 270 120 230 170 224 C230 216 250 180 300 170 C340 162 360 148 380 130" fill="none" stroke="${INK}" stroke-width="1.6" stroke-dasharray="6 8"/>
${peachTree(120, 200, .6)}${peachTree(250, 150, .55)}${peachTree(330, 196, .55)}
<path d="M114 188 l14 4 M244 140 l14 4 M326 186 l14 4" stroke="${C.red}" stroke-width="4" stroke-linecap="round"/>
<rect x="18" y="150" width="70" height="54" fill="#d8c3a0" ${O}/><path d="M12 152 L53 122 L94 152Z" fill="${C.brick}" ${O}/><rect x="42" y="176" width="22" height="28" fill="${C.wood}" ${O2}/>
${person(170, 236, '#7c8f6a', 'straw')}${person(200, 230, '#6c7ea6', 'scholar')}${person(224, 234, '#9a6a5a', 'scholar')}
<text x="372" y="110" text-anchor="middle" font-size="40" font-weight="700" font-family="serif" fill="#9aa0a6">?</text>
${words('郡城', 54, 226, 16)}${words('沿路做的記號', 196, 112, 15, C.red)}${words('桃花源在哪裡？', 418, 172, 15, '#7a7f86')}`);

const taohua = {
  id: 'demo-cn-jh', demo: true, stage: '國中', grade: '八上', edition: '不指定', subject: '國文', origin: 'demo', by: 'demo', title: '桃花源記',
  source: '陶淵明〈桃花源記〉（原文為古典作品）。白話翻譯與教材設計為本平台示範。',
  goals: ['讀懂「緣溪行」「豁然開朗」「屋舍儼然」等文言詞語', '說出漁人進入桃花源到再也找不到的經過', '思考作者藉桃花源寄託了什麼理想'],
  intro: ['一千六百多年前，一個漁人划著小船，沿溪而上。', '他看見一片沒有盡頭的桃花林，還有一個透著光的小洞口。', '洞的另一邊，藏著一個誰也找不到的村子。'],
  hook: '漁人明明沿路做了記號，為什麼後來再也找不到桃花源？',
  predict: {q: '你猜，漁人為什麼再也找不到桃花源？', opts: ['桃花源是作者心中的理想世界，不在地圖上', '記號被大雨沖掉了', '村人把洞口封起來了'], hit: '理想|不在|心中|找不到'},
  pages: [
    {title: '忽逢桃花林', text: '晉太元中，武陵人捕魚為業。緣溪行，忘路之遠近。忽逢桃花林，夾岸數百步，中無雜樹，芳草鮮美，落英繽紛。漁人甚異之。復前行，欲窮其林。',
      plain: '東晉太元年間，有個武陵人以捕魚為生。他沿著溪流划船，忘了走了多遠。忽然遇到一片桃花林，夾著兩岸綿延幾百步，中間沒有別的樹，青草鮮嫩美麗，落花紛紛。漁人覺得很奇怪，又往前划，想走到林子的盡頭。',
      terms: [{w: '緣溪行', d: '沿著溪流前進。「緣」是沿著、順著。'}, {w: '落英繽紛', d: '落花繁多交雜的樣子。「英」是花。'}],
      narration: ['一個漁人沿著溪流划船，划著划著，竟然忘了路有多遠。', '忽然，兩岸開滿桃花，花瓣像雨一樣落下來。'],
      art: {name: '溪邊桃花林', desc: '溪流穿過兩岸的桃花林，漁人坐小船划向上游，花瓣飄落', labels: ['桃花林', '溪', '漁人', '芳草'], svg: TH1}, scene: sc('day', 'water', ['🌸', '🛶']), play: {type: 'label'},
      q: {stem: '「落英繽紛」描寫的是什麼景象？', opts: ['落下的花瓣繁多交雜', '英雄紛紛落馬', '花朵開得又大又紅', '樹葉紛紛變黃掉落'], ans: 0, ok: '答對了！「英」是花，「繽紛」是繁多交雜，花瓣紛紛飄落。', hint: '「英」在這裡不是英雄，想想「落英」和桃花林有什麼關係。'}},
    {title: '豁然開朗', text: '林盡水源，便得一山。山有小口，彷彿若有光。便捨船，從口入。初極狹，纔通人。復行數十步，豁然開朗。土地平曠，屋舍儼然，有良田、美池、桑竹之屬。阡陌交通，雞犬相聞。',
      plain: '桃林在溪水源頭的地方結束，眼前出現一座山。山上有個小洞口，好像透著光。漁人就下了船，從洞口走進去。起初非常窄，只能讓一個人通過。又走了幾十步，眼前忽然變得開闊明亮。土地平坦寬廣，房屋整整齊齊，有肥沃的田地、美麗的池塘，還有桑樹、竹子之類。田間小路交錯相通，到處聽得到雞鳴狗叫。',
      terms: [{w: '豁然開朗', d: '由狹窄昏暗，一下子變得開闊明亮。'}, {w: '屋舍儼然', d: '房屋排列得整整齊齊。'}, {w: '阡陌交通', d: '田間小路縱橫交錯、彼此相通。'}],
      narration: ['漁人鑽進窄窄的洞口，只容得下一個人。', '走了幾十步，眼前忽然一亮！'],
      art: {name: '洞口外的村莊', desc: '左邊是有發光小洞口的山，右邊是整齊的房屋、良田、池塘和竹子', labels: ['小口', '良田', '美池', '桑竹', '屋舍'], svg: TH2}, scene: sc('day', 'grass', ['🏡', '🌾']),
      play: {type: 'slider', stem: '拉動拉桿，跟著漁人從洞口往裡走。', left: '洞口', right: '洞內深處', states: [{e: '🕳️', t: '山有小口，彷彿若有光：洞口小小的，裡面好像透出光來。'}, {e: '🚶', t: '初極狹，纔通人：通道非常狹窄，只容得下一個人。'}, {e: '🌄', t: '復行數十步，豁然開朗：眼前忽然變得開闊明亮！'}],
        q: {stem: '「豁然開朗」前後，漁人感覺到的空間有什麼變化？', opts: ['由窄暗變得寬闊明亮', '由寬闊變得狹窄', '一直都很狹窄'], ans: 0}, ok: '答對了！先窄後寬、先暗後亮，這樣的對比讓桃花源一出場就令人驚喜。'},
      q: {stem: '「屋舍儼然」的意思是？', opts: ['房屋整整齊齊', '房屋很嚴肅', '房屋非常高大', '房屋都很破舊'], ans: 0, ok: '沒錯！「儼然」形容整齊的樣子。', hint: '想想「儼然」和後面「良田、美池」一起出現，是在稱讚還是批評？'}},
    {title: '不復得路', text: '停數日，辭去。此中人語云：「不足為外人道也。」既出，得其船，便扶向路，處處誌之。及郡下，詣太守，說如此。太守即遣人隨其往，尋向所誌，遂迷，不復得路。',
      plain: '漁人住了幾天，告辭離開。村裡的人對他說：「這裡的事不值得對外面的人說啊。」漁人出來後，找到他的船，就沿著原來的路回去，一路到處做記號。到了郡城，拜見太守，報告了這些事。太守立刻派人跟著他去，尋找先前做的記號，結果卻迷了路，再也找不到那條路了。',
      terms: [{w: '不足為外人道也', d: '不值得對外面的人說。表示村人不希望被打擾。'}, {w: '處處誌之', d: '到處做記號。「誌」是做標記。'}],
      narration: ['漁人一路做記號，帶著太守的人回來找。', '可是，桃花源再也找不到了。'],
      art: {name: '尋不到的路', desc: '一條沿路做了紅色記號的小徑，漁人帶著官差前進，遠方的村子被雲霧遮住', labels: [], svg: TH3}, scene: sc('sunset', 'grass', ['🧭', '🌫️']),
      play: {type: 'order', stem: '把漁人離開桃花源之後的經過，排回正確的順序。', items: ['辭別村人，離開桃花源', '找到船，沿原路回去', '一路上處處做記號', '到郡城拜見太守', '太守派人跟著去找', '迷了路，再也找不到'], ok: '順序正確！做了記號卻找不到，讓桃花源更像一場夢。'},
      q: {stem: '漁人沿路做了記號，卻再也找不到桃花源。作者最可能想表達什麼？', opts: ['桃花源是心中的理想世界，現實中難以尋得', '漁人的記號做得太少', '太守派的人不認真', '桃花源的人搬家了'], ans: 0, ok: '答對了！找不到，正說明桃花源是作者寄託理想的地方。', hint: '想一想：作者為什麼要讓故事以「不復得路」結束？'}},
  ],
  exam: [
    {tag: '字詞', q: '「便扶向路」的「扶」，意思最接近？', opts: ['沿著、順著', '攙扶', '幫助', '扶養'], ans: 0, why: '「扶向路」是沿著先前來的路回去。'},
    {tag: '因果', q: '村人說「不足為外人道也」，最可能的原因是？', opts: ['希望保持與世隔絕的安寧生活', '討厭漁人', '怕漁人說謊', '想要漁人保守寶藏的秘密'], ans: 0, why: '桃花源的人避亂隱居，不希望外人打擾。'},
    {tag: '遷移', q: '下列哪一句的「世外桃源」用得最恰當？', opts: ['這座山中小村寧靜美好，簡直是世外桃源', '捷運站人擠人，真是世外桃源', '他考試考差了，真是世外桃源', '颱風天停電，真是世外桃源'], ans: 0, why: '「世外桃源」比喻遠離紛擾、安樂美好的地方。'},
  ],
  open: '如果你是漁人，你會把桃花源的事告訴太守嗎？說說你的理由。', model: '我不會說。村人已經表明不希望被打擾，說出去可能讓他們的平靜生活被破壞；尊重別人的選擇，比滿足好奇心更重要。',
  reveal: {title: '桃花源，在心裡', body: '陶淵明生在戰亂的時代。他用一個找得到、卻回不去的村子，寫出人們心中沒有戰爭、安居樂業的理想世界。', summary: ['漁人沿溪發現桃花林，穿過狹窄的洞口後豁然開朗', '村中屋舍儼然、阡陌交通，人們安居樂業', '漁人處處做記號，卻再也找不到路，桃花源成為理想的象徵']},
  role: {name: '漁人', emoji: '🎣', persona: '樸實又好奇的武陵漁夫，說話直率，對那段奇遇念念不忘', hello: '我是武陵的漁人。我曾經走進一個誰也找不到的村子……你想知道那是什麼地方嗎？', mission: '問出漁人的三個秘密',
    secrets: [
      {fact: '我沿著溪划船，忽然遇到一大片桃花林。划到溪水的源頭，看見山上有個透著光的小洞口。', ask: '你是怎麼找到的？', keys: ['找到', '怎麼去', '桃花', '洞', '溪', '發現']},
      {fact: '洞裡先很窄，走幾十步就豁然開朗：田地平坦、房屋整齊，雞犬相聞，大家過得很安樂。', ask: '村子裡是什麼樣子？', keys: ['村子', '樣子', '房子', '屋', '田', '生活', '裡面']},
      {fact: '我出來時一路做了記號，可是帶太守的人回去，卻迷了路，再也找不到了。', ask: '你還回得去嗎？', keys: ['回去', '找不到', '記號', '太守', '再去', '路', '迷']},
    ]},
};

// ================================================================= 國中數學〈一元一次方程式〉
const MA1 = svg(`
<path d="M200 284 L280 284 L252 258 L228 258Z" fill="${C.wood}" ${O}/><rect x="234" y="120" width="12" height="140" fill="${C.wood}" ${O}/>
<rect x="80" y="112" width="320" height="10" rx="4" fill="${C.wood}" ${O}/><circle cx="240" cy="117" r="9" fill="${C.gold}" ${O}/><path d="M240 100 L232 112 L248 112Z" fill="${C.red}" ${O2}/>
<path d="M96 122 L70 200 M96 122 L122 200 M384 122 L358 200 M384 122 L410 200" ${O2}/>
<path d="M54 200 Q96 222 138 200Z" fill="${C.stone}" ${O}/><path d="M342 200 Q384 222 426 200Z" fill="${C.stone}" ${O}/>
<rect x="64" y="166" width="30" height="30" rx="3" fill="${C.blue}" ${O}/><path d="M71 173 L87 189 M87 173 L71 189" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>
${weight(106, 198)}${weight(124, 198)}${weight(115, 180)}
${weight(354, 198)}${weight(372, 198)}${weight(390, 198)}${weight(408, 198)}${weight(363, 180)}${weight(381, 180)}${weight(399, 180)}
${words('x + 3', 96, 242, 22)}${words('=', 240, 242, 26)}${words('7', 384, 242, 22)}
${lab('左盤', 96, 72, [96, 78, 96, 110])}${lab('右盤', 384, 72, [384, 78, 384, 110])}${lab('砝碼', 452, 160, [440, 166, 414, 180])}`);
const MA2 = svg(`
<rect x="30" y="24" width="420" height="250" rx="8" fill="#8a5a3c" ${O}/><rect x="44" y="38" width="392" height="222" rx="4" fill="#3f5b4b" ${O2}/>
${words('2x + 5 = 17', 240, 84, 30, '#f4f1e6')}
<path d="M178 92 C210 120 270 120 300 98" fill="none" stroke="#f3d77a" stroke-width="3" stroke-dasharray="6 6"/><path d="M292 92 L302 98 L292 106" fill="none" stroke="#f3d77a" stroke-width="3" stroke-linecap="round"/>
${words('移項，加變減', 240, 132, 18, '#f3d77a')}
${words('2x = 17 − 5', 240, 172, 28, '#f4f1e6')}${words('2x = 12', 240, 210, 28, '#f4f1e6')}${words('x = 6', 240, 248, 30, '#ffe6a0')}
<path d="M300 236 Q330 246 350 228" fill="none" stroke="#f3d77a" stroke-width="3" stroke-linecap="round"/>
<rect x="380" y="262" width="40" height="10" rx="3" fill="#f4f1e6" ${O2}/>`);
const MA3 = svg(`
<rect x="20" y="200" width="440" height="80" rx="6" fill="${C.wood}" ${O}/><path d="M20 222 H460" stroke="#8a5a3c" stroke-width="2"/>
<g transform="rotate(-12 90 176)"><rect x="40" y="170" width="110" height="12" rx="4" fill="${C.red}" ${O2}/><path d="M150 170 L166 176 L150 182Z" fill="#f2d3b3" ${O2}/></g>
<g transform="rotate(-6 90 186)"><rect x="40" y="182" width="110" height="12" rx="4" fill="${C.blue}" ${O2}/><path d="M150 182 L166 188 L150 194Z" fill="#f2d3b3" ${O2}/></g>
<g transform="rotate(2 90 196)"><rect x="40" y="192" width="110" height="12" rx="4" fill="${C.green}" ${O2}/><path d="M150 192 L166 198 L150 204Z" fill="#f2d3b3" ${O2}/></g>
<rect x="196" y="96" width="108" height="112" rx="5" fill="${C.ochre}" ${O}/><path d="M212 96 V208" stroke="#8a5a3c" stroke-width="3"/><path d="M226 124 H290 M226 140 H290 M226 156 H280" stroke="#8a5a3c" stroke-width="2"/>
<path d="M278 82 L318 70 L330 94 L290 106Z" fill="${C.cream}" ${O2}/>${words('45 元', 304, 94, 15)}
<path d="M350 60 L440 60 L440 196 L430 188 L420 196 L410 188 L400 196 L390 188 L380 196 L370 188 L360 196 L350 188Z" fill="${C.cream}" ${O}/>
${words('收據', 395, 86, 16)}<path d="M362 100 H428 M362 116 H428 M362 132 H428" stroke="#c9b48e" stroke-width="2"/>${words('共 120 元', 395, 172, 17, C.red)}
${words('3 枝筆', 96, 244, 17)}${words('筆記本', 250, 244, 17)}`);

const equation = {
  id: 'demo-math-jh', demo: true, stage: '國中', grade: '七上', edition: '不指定', subject: '數學', origin: 'demo', by: 'demo', title: '一元一次方程式',
  source: '本平台原創示範教材，依國中數學「一元一次方程式」單元範圍撰寫。',
  goals: ['用天平說明等量公理：等號兩邊做相同的運算，等式仍成立', '會用移項解一元一次方程式，並代回檢驗', '能從應用題找出相等的關係，列出方程式'],
  intro: ['天平的兩邊，一邊放著神秘的盒子 x，一邊放著砝碼。', '天平平衡了。那盒子到底有多重？', '今天，我們要學會讓 x 自己現身。'],
  hook: '不用打開盒子，你能算出 x 是多少嗎？',
  predict: {q: '左盤是 x 和 3 顆砝碼，右盤是 7 顆砝碼，天平平衡。你猜 x 等於幾顆砝碼？', opts: ['4 顆', '10 顆', '3 顆'], hit: '4|四'},
  pages: [
    {title: '天平與等量公理', text: '方程式就像一座平衡的天平：等號兩邊一樣重。左盤放了 x 和 3 顆砝碼，右盤放了 7 顆砝碼，寫成 x + 3 = 7。兩邊同時拿走 3 顆砝碼，天平依然平衡，左盤剩下 x，右盤剩下 4 顆，所以 x = 4。這就是等量公理：等號兩邊同加、同減、同乘或同除以一個數（除數不為 0），等式仍然成立。', plain: '',
      terms: [{w: '方程式', d: '含有未知數的等式，例如 x + 3 = 7。'}, {w: '等量公理', d: '等式兩邊同加、同減、同乘或同除以（不為 0 的）同一個數，等式仍成立。'}],
      narration: ['一邊是神秘的盒子加上三顆砝碼，一邊是七顆砝碼。', '兩邊一起拿走三顆，天平還是平衡的。'],
      art: {name: '平衡的天平', desc: '天平左盤是 x 盒子和 3 顆砝碼，右盤是 7 顆砝碼', labels: ['左盤', '右盤', '砝碼'], svg: MA1}, scene: sc('indoor', 'floor', ['⚖️']),
      play: {type: 'slider', stem: '拉動拉桿，從天平兩邊同時拿走砝碼。', left: '原本', right: '各拿走 3 顆', states: [{e: '⚖️', t: 'x + 3 = 7：左盤是 x 和 3 顆砝碼，右盤是 7 顆，天平平衡。'}, {e: '➖', t: '兩邊各拿走 1 顆、2 顆……只要拿得一樣多，天平始終平衡。'}, {e: '✅', t: '兩邊各拿走 3 顆：左盤只剩 x，右盤剩 4 顆，所以 x = 4。'}],
        q: {stem: '如果只從「左盤」拿走 3 顆砝碼，天平會怎樣？', opts: ['不平衡，往右盤那邊傾斜', '仍然平衡', '不平衡，往左盤那邊傾斜'], ans: 0}, ok: '答對了！只動一邊就不平衡了。所以解方程式時，兩邊要做一樣的事。'},
      q: {stem: '解 x + 3 = 7 時，兩邊同減 3 依據的是？', opts: ['等量公理', '交換律', '分配律', '四捨五入'], ans: 0, ok: '沒錯！等號兩邊同減一個數，等式仍成立。', hint: '回想天平：兩邊一起拿走相同的砝碼，為什麼還平衡？'}},
    {title: '移項', text: '解 2x + 5 = 17 時，可以兩邊同減 5，得到 2x = 12，再兩邊同除以 2，得到 x = 6。熟練之後，可以把這個過程簡化成「移項」：把 +5 從等號左邊移到右邊，變成 −5；把乘以 2 移到右邊，變成除以 2。移項一定要變號，加變減、乘變除。最後把 x = 6 代回原式檢驗：2 × 6 + 5 = 17，答案正確。', plain: '',
      terms: [{w: '移項', d: '把一項從等號一邊搬到另一邊，同時改變運算：加變減、減變加、乘變除、除變乘。'}, {w: '檢驗', d: '把算出的答案代回原式，看左右兩邊是否相等。'}],
      narration: ['加五搬過去，就變成減五。', '最後別忘了，把答案代回去檢查。'],
      art: {name: '黑板上的移項', desc: '黑板上寫著 2x+5=17 的解題過程，箭頭表示 +5 移項變成 −5', labels: [], svg: MA2}, scene: sc('indoor', 'floor', ['🧮']),
      play: {type: 'order', stem: '把解 3x − 4 = 11 的步驟排好。', items: ['寫出原式：3x − 4 = 11', '把 −4 移項到右邊：3x = 11 + 4', '計算右邊：3x = 15', '兩邊同除以 3：x = 5', '代回檢驗：3 × 5 − 4 = 11'], ok: '順序正確！先移項、再計算、最後檢驗，一步都不能少。'},
      q: {stem: '解 4x + 2 = 18，把 +2 移項後的式子是？', opts: ['4x = 18 − 2', '4x = 18 + 2', '4x = 18 × 2', 'x = 18 − 2 − 4'], ans: 0, ok: '答對了！+2 移到右邊變成 −2。', hint: '移項一定要變號：加變成什麼？'}},
    {title: '列方程式解應用題', text: '小安買了 3 枝筆和一本 45 元的筆記本，一共付了 120 元。每枝筆多少元？先設每枝筆 x 元，3 枝筆就是 3x 元。依照「筆的錢 + 筆記本的錢 = 總共的錢」列出方程式：3x + 45 = 120。移項得 3x = 75，所以 x = 25，每枝筆 25 元。解應用題的關鍵，是找出題目中相等的關係。', plain: '',
      terms: [{w: '設每枝筆 x 元', d: '把不知道的量用 x 表示，並寫清楚 x 代表什麼。'}, {w: '相等的關係', d: '題目中「哪兩個量一樣多」，就是列方程式的依據。'}],
      narration: ['三枝筆加一本筆記本，一共一百二十元。', '找出相等的關係，方程式就寫出來了。'],
      art: {name: '文具店的收據', desc: '櫃台上有 3 枝筆、一本標價 45 元的筆記本，收據寫著共 120 元', labels: [], svg: MA3}, scene: sc('indoor', 'floor', ['✏️', '📒']),
      play: {type: 'flap', stem: '先判斷每一句話對不對，再翻開紙片看說明。', flaps: [{front: '設未知數時，要寫清楚 x 代表什麼。', ans: 0, back: '對。例如「設每枝筆 x 元」，算出來的答案才有意義。'}, {front: '3x + 45 = 120 是說：3 枝筆比總價多 45 元。', ans: 1, back: '錯。意思是：筆的錢加上筆記本的 45 元，等於總共 120 元。'}, {front: '算出 x = 25 後，可以代回題目檢查是否合理。', ans: 0, back: '對。3 × 25 + 45 = 120，答案正確。'}]},
      q: {stem: '小安的題目中，「相等的關係」是哪一個？', opts: ['筆的錢 + 筆記本的錢 = 總共的錢', '筆的錢 = 筆記本的錢', '3 枝筆 = 45 元', '120 元 = 筆記本的錢'], ans: 0, ok: '答對了！把這個關係寫成式子，就是 3x + 45 = 120。', hint: '題目最後說「一共付了 120 元」，這 120 元是由哪些錢加起來的？'}},
  ],
  exam: [
    {tag: '字詞', q: '下列哪一個是「一元一次方程式」？', opts: ['2x + 1 = 9', 'x + y = 5', 'x² = 4', '3 + 4 = 7'], ans: 0, why: '只有一個未知數，且未知數的次方是 1：2x + 1 = 9。'},
    {tag: '因果', q: '解 5x − 3 = 22，正確答案是？', opts: ['x = 5', 'x = 19/5', 'x = 4', 'x = 25'], ans: 0, why: '移項得 5x = 25，兩邊同除以 5，x = 5。'},
    {tag: '遷移', q: '班遊每人車資相同，20 人共付 3000 元，再加上保險費每人 15 元。設每人車資 x 元，總花費 3300 元，正確的方程式是？', opts: ['20x + 20 × 15 = 3300', '20x + 15 = 3300', 'x + 15 = 3300', '20 × 15 + x = 3300'], ans: 0, why: '每人花費是 x + 15 元，20 人就是 20x + 20 × 15 = 3300。'},
  ],
  open: '在生活中找一個可以用方程式解決的問題，寫出你設的未知數和方程式。', model: '例如：手搖飲一杯 x 元，買 4 杯再加 20 元外送費共 240 元，列式 4x + 20 = 240，解得 x = 55。',
  reveal: {title: 'x 就是 4！', body: '兩邊同時拿走 3 顆砝碼，天平依然平衡：左邊只剩 x，右邊剩 4 顆。等量公理讓我們不用打開盒子，也能找出未知數。', summary: ['等量公理：等號兩邊做相同的運算，等式仍成立', '移項要變號：加變減、乘變除，最後代回檢驗', '應用題：先設未知數，再找出相等的關係列式']},
  role: {name: '天平爺爺', emoji: '⚖️', persona: '公正、愛講道理的老天平，說話慢條斯理，最討厭不公平', hello: '咳咳，我是天平爺爺。只要兩邊一樣重，我就站得穩穩的。想知道怎麼讓 x 自己現身嗎？', mission: '問出天平爺爺的三個秘密',
    secrets: [
      {fact: '我的規矩很簡單：兩邊同加、同減、同乘或同除以一樣的數，我就一定保持平衡。這叫等量公理。', ask: '你怎麼保持平衡？', keys: ['平衡', '等量', '公理', '兩邊', '規矩']},
      {fact: '移項時記得變號：加變減、減變加，乘變除、除變乘。搬過等號，就要換一身衣服。', ask: '移項要注意什麼？', keys: ['移項', '變號', '搬', '注意', '符號']},
      {fact: '解應用題前，先寫清楚 x 代表什麼，再找出題目裡「哪兩個量一樣多」，方程式就出來了。', ask: '應用題怎麼列式？', keys: ['應用題', '列式', '題目', '設', '關係']},
    ]},
};

// ================================================================= 國中英文 A Night at the Night Market
const stallAwning = (x, w, c1) => {let o = `<rect x="${x}" y="96" width="${w}" height="104" fill="${C.cream}" ${O}/>`; const n = 5, sw = w / n; for (let k = 0; k < n; k++) o += `<path d="M${x + k * sw} 70 L${x + (k + 1) * sw} 70 L${x + (k + 1) * sw} 96 Q${x + (k + .5) * sw} 108 ${x + k * sw} 96Z" fill="${k % 2 ? '#fbf4e2' : c1}" ${O2}/>`; return o;};
const lantern = (x, y) => `<line x1="${x}" y1="${y - 14}" x2="${x}" y2="${y - 6}" ${O2}/><ellipse cx="${x}" cy="${y + 6}" rx="11" ry="13" fill="${C.red}" ${O2}/><rect x="${x - 5}" y="${y - 8}" width="10" height="4" fill="${C.gold}"/><path d="M${x} ${y + 19} V${y + 26}" stroke="${C.gold}" stroke-width="2.4"/>`;
const EN1 = svg(`
<circle cx="430" cy="38" r="20" fill="${C.moon}" ${O}/>
<path d="M0 34 Q120 56 240 36 Q360 16 480 40" fill="none" ${O2}/>${lantern(60, 50)}${lantern(150, 48)}${lantern(240, 42)}${lantern(330, 34)}
${stallAwning(20, 130, C.red)}${stallAwning(170, 130, C.gold)}${stallAwning(320, 140, C.blue)}
${words('臭豆腐', 85, 140, 18)}${words('珍珠奶茶', 235, 140, 18)}${words('烤玉米', 390, 140, 18)}
<rect x="40" y="160" width="90" height="30" fill="${C.wood}" ${O2}/><rect x="190" y="160" width="90" height="30" fill="${C.wood}" ${O2}/><rect x="340" y="160" width="100" height="30" fill="${C.wood}" ${O2}/>
<path d="M70 150 q4 -10 0 -18 M84 150 q4 -10 0 -18" fill="none" stroke="#c9ccc4" stroke-width="2"/>
${person(180, 230, C.pink, '')}${person(212, 226, C.blue, '')}${person(300, 232, '#8d7b6a', '')}${person(80, 236, C.green, '')}${person(410, 234, '#a98fbf', '')}
${words('Mia', 180, 290, 15)}${words('Ben', 214, 290, 15)}`);
const EN2 = svg(`
<rect x="24" y="40" width="250" height="56" rx="6" fill="${C.cream}" ${O}/>${words('Grilled Corn', 149, 66, 22)}${words('60 dollars', 149, 88, 17, C.red)}
<path d="M40 96 V120 M258 96 V120" ${O2}/>
<ellipse cx="96" cy="210" rx="64" ry="18" fill="#fbf4e2" ${O}/>
<rect x="58" y="176" width="26" height="24" rx="3" fill="#d9a45b" ${O2}/><rect x="86" y="172" width="26" height="26" rx="3" fill="#e0b06a" ${O2}/><rect x="114" y="178" width="24" height="22" rx="3" fill="#d39a50" ${O2}/>
<path d="M76 164 q6 -14 0 -26 M100 160 q6 -14 0 -26 M124 166 q6 -14 0 -26" fill="none" stroke="#b9b2a4" stroke-width="2.4" stroke-linecap="round"/>
<path d="M210 140 L256 140 L250 258 L216 258Z" fill="#ead9bf" ${O}/><rect x="206" y="130" width="54" height="12" rx="3" fill="${C.cream}" ${O2}/><path d="M238 130 L252 96" stroke="${C.red}" stroke-width="5" stroke-linecap="round"/>
<circle cx="224" cy="244" r="5" fill="${INK}"/><circle cx="236" cy="246" r="5" fill="${INK}"/><circle cx="230" cy="234" r="5" fill="${INK}"/><circle cx="242" cy="236" r="5" fill="${INK}"/>
<g transform="rotate(-24 380 200)"><ellipse cx="380" cy="200" rx="56" ry="20" fill="${C.gold}" ${O}/><path d="M340 192 H420 M336 200 H424 M340 208 H420" stroke="#b98a2f" stroke-width="1.8"/><path d="M320 200 Q300 184 286 196 Q300 212 320 204Z" fill="${C.green}" ${O2}/></g>
${lab('tofu', 96, 268, [96, 254, 96, 228])}${lab('tea', 300, 150, [290, 144, 258, 150])}${lab('pearls', 300, 268, [276, 258, 246, 244])}${lab('corn', 430, 268, [420, 254, 398, 222])}${lab('sign', 330, 60, [316, 62, 276, 66])}`);
const bubble = (x, y, w, h, t, tail) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#fffaf0" ${O}/><path d="M${tail[0]} ${y + h - 1} L${tail[1]} ${y + h + 18} L${tail[2]} ${y + h - 1}" fill="#fffaf0" ${O}/>${words(t, x + w / 2, y + h / 2 + 6, 16)}`;
const EN3 = svg(`
<rect x="250" y="160" width="200" height="110" fill="${C.wood}" ${O}/><path d="M240 160 L460 160 L450 140 L250 140Z" fill="${C.blue}" ${O}/>
${person(380, 112, '#c98f6a', '')}<path d="M360 142 L330 162" ${O}/><g transform="rotate(-30 318 168)"><ellipse cx="318" cy="168" rx="22" ry="8" fill="${C.gold}" ${O2}/></g>
${person(150, 150, C.blue, '')}${person(110, 156, C.pink, '')}
${bubble(20, 30, 200, 44, 'How much is the corn?', [120, 140, 156])}${bubble(270, 20, 190, 44, "It's 60 dollars.", [360, 372, 390])}
${bubble(40, 92, 160, 40, "I'd like one, please.", [140, 150, 164])}`);

const nightMarket = {
  id: 'demo-en-jh', demo: true, stage: '國中', grade: '七下', edition: '不指定', subject: '英文', origin: 'demo', by: 'demo', title: 'A Night at the Night Market',
  source: '本平台原創示範教材（英文閱讀），依國中英語常用字彙與句型撰寫。',
  goals: ['讀懂夜市主題的短文，認識 stall、lantern、bubble tea 等字彙', '會用 How much is it? 和 I\'d like ..., please. 問價錢、買東西', '能用英文簡單介紹一樣臺灣小吃'],
  intro: ['It is Friday night in Taiwan.', 'Mia takes her cousin Ben to a busy night market.', 'What will Ben try first?'],
  hook: 'Ben wants to buy grilled corn. What should he say to the vendor?',
  predict: {q: '你猜 Ben 想問玉米多少錢時，最適合說哪一句？', opts: ['How much is the corn?', 'How old is the corn?', 'Where is the corn?'], hit: 'How much|much'},
  pages: [
    {title: 'Welcome!', text: 'It is Friday night. Mia and her cousin Ben go to the night market near Mia\'s home. The market is busy and bright. There are many food stalls, red lanterns, and lots of people. "Wow, it smells so good!" says Ben. He is visiting Taiwan for the first time.',
      plain: '星期五晚上，Mia 和她的表哥 Ben 去 Mia 家附近的夜市。夜市熱鬧又明亮，有很多小吃攤、紅燈籠和人潮。「哇，好香喔！」Ben 說。這是他第一次來臺灣。',
      terms: [{w: 'night market', d: '夜市'}, {w: 'food stalls', d: '小吃攤（stall 是攤位）'}, {w: 'lanterns', d: '燈籠'}],
      narration: ['It is Friday night. The night market is busy and bright.', 'Wow, it smells so good!'],
      art: {name: 'Night market', desc: '夜市的三個小吃攤、紅燈籠和人群，Mia 和 Ben 在中間', labels: [], svg: EN1}, scene: sc('night', 'floor', ['🏮']),
      play: {type: 'flap', stem: '先判斷 True 或 False，再翻開紙片看說明。', choices: ['True', 'False'], flaps: [{front: 'Mia and Ben go to the night market on Friday.', ans: 0, back: 'True. "It is Friday night."'}, {front: 'Ben lives in Taiwan.', ans: 1, back: 'False. He is visiting Taiwan for the first time.'}, {front: 'The night market is quiet and dark.', ans: 1, back: 'False. It is busy and bright.'}]},
      q: {stem: 'Why is the night market exciting for Ben?', opts: ['It is his first time in Taiwan.', 'He works at a food stall.', 'He lives near the market.', 'He does not like food.'], ans: 0, ok: 'Right! He is visiting Taiwan for the first time.', hint: 'Look at the last sentence of the page.'}},
    {title: 'Yummy Food', text: 'First, they stop at a stall with stinky tofu. Ben makes a funny face. "It smells strange, but it tastes great!" says Mia. Next, they buy two cups of bubble tea. The tea is sweet, and the pearls are chewy. Then Ben sees a sign: "Grilled Corn – 60 dollars." He wants to try it, too.',
      plain: '首先，他們停在一個賣臭豆腐的攤位。Ben 做了個鬼臉。「聞起來怪怪的，但吃起來超好吃！」Mia 說。接著，他們買了兩杯珍珠奶茶。奶茶甜甜的，珍珠很有嚼勁。然後 Ben 看到一塊招牌：「烤玉米—60 元。」他也想吃吃看。',
      terms: [{w: 'stinky tofu', d: '臭豆腐'}, {w: 'bubble tea', d: '珍珠奶茶'}, {w: 'chewy', d: '有嚼勁的、Q 的'}],
      narration: ['It smells strange, but it tastes great!', 'The tea is sweet, and the pearls are chewy.'],
      art: {name: 'Yummy food', desc: '一盤冒煙的臭豆腐、一杯珍珠奶茶、一根烤玉米和招牌', labels: ['tofu', 'tea', 'pearls', 'corn', 'sign'], svg: EN2}, scene: sc('night', 'floor', ['🧋', '🌽']), play: {type: 'label'},
      q: {stem: 'What does "chewy" describe in the story?', opts: ['the pearls', 'the sign', 'the tofu smell', 'Ben\'s face'], ans: 0, ok: 'Yes! "The pearls are chewy."', hint: 'Find the word "chewy" in the text. What comes before it?'}},
    {title: 'How Much Is It?', text: 'Ben walks to the corn stall. Ben: "Excuse me. How much is the corn?" Vendor: "It\'s 60 dollars." Ben: "I\'d like one, please." Vendor: "Here you are. Enjoy!" Ben: "Thank you!" Ben takes a big bite and smiles. "I love night markets!"',
      plain: 'Ben 走到烤玉米攤。Ben：「不好意思，玉米多少錢？」老闆：「60 元。」Ben：「請給我一根。」老闆：「給你，好好享用！」Ben：「謝謝！」Ben 咬了一大口，笑了。「我愛夜市！」',
      terms: [{w: 'How much is the corn?', d: '玉米多少錢？問價錢的句型：How much is ...?'}, {w: 'I\'d like one, please.', d: '請給我一個。I\'d like = I would like，有禮貌地表示想要。'}],
      narration: ['Excuse me. How much is the corn?', 'I would like one, please.'],
      art: {name: 'At the corn stall', desc: 'Ben 在烤玉米攤問價錢，老闆遞出玉米，旁邊有對話泡泡', labels: [], svg: EN3}, scene: sc('night', 'floor', ['🌽', '💬']),
      play: {type: 'order', stem: '把 Ben 買玉米的對話排回正確的順序。', items: ['Ben: Excuse me. How much is the corn?', 'Vendor: It\'s 60 dollars.', 'Ben: I\'d like one, please.', 'Vendor: Here you are. Enjoy!', 'Ben: Thank you!'], ok: 'Great job! 問價錢 → 回答 → 點餐 → 交貨 → 道謝。'},
      q: {stem: 'Which sentence is the most polite way to buy one?', opts: ['I\'d like one, please.', 'Give me one!', 'One. Now.', 'I don\'t want it.'], ans: 0, ok: 'Correct! "I\'d like ..., please." is polite.', hint: 'Look for the sentence with "please".'}},
  ],
  exam: [
    {tag: '字詞', q: '"There are many food stalls." 的 stalls 意思是？', opts: ['攤位', '樓梯', '星星', '故事'], ans: 0, why: 'stall 是攤位，food stall 就是小吃攤。'},
    {tag: '因果', q: 'Why does Ben make a funny face at the stinky tofu?', opts: ['Because it smells strange.', 'Because it is too cold.', 'Because it is very expensive.', 'Because he is angry at Mia.'], ans: 0, why: 'Mia says, "It smells strange, but it tastes great!"'},
    {tag: '遷移', q: '你想在飲料店問一杯紅茶多少錢，應該怎麼說？', opts: ['How much is the black tea?', 'How many is the black tea?', 'What time is the black tea?', 'Where is the black tea?'], ans: 0, why: '問價錢用 How much is ...?'},
  ],
  open: 'Write two sentences in English to introduce your favorite Taiwanese snack.', model: 'My favorite snack is bubble tea. It is sweet, and the pearls are chewy.',
  reveal: {title: 'How much is the corn?', body: 'Ben 用 "How much is the corn?" 問價錢，再用 "I\'d like one, please." 有禮貌地點餐。學會這兩句，在夜市就能自己買東西了。', summary: ['night market 夜市、food stall 小吃攤、lantern 燈籠', '問價錢：How much is ...? 回答：It\'s ... dollars.', '有禮貌地點餐：I\'d like ..., please.']},
  role: {name: 'Auntie Lin', emoji: '👵', persona: '熱情的夜市烤玉米攤老闆娘。用簡單的英文回答，每句後面加上括號中文，鼓勵學生用英文問問題', hello: 'Hello! I\'m Auntie Lin. Welcome to my corn stall! （哈囉！我是林阿姨，歡迎來我的烤玉米攤！）Ask me anything in English!', mission: '用英文問出 Auntie Lin 的三個秘密',
    secrets: [
      {fact: 'I sell grilled corn. I brush it with a sweet and salty sauce. Yummy! （我賣烤玉米，刷上甜甜鹹鹹的醬，超好吃！）', ask: 'What do you sell?', keys: ['sell', 'food', 'corn', 'what', '賣', '什麼']},
      {fact: 'To ask the price, say "How much is it?" It\'s 60 dollars! （問價錢就說 How much is it? 一根 60 元！）', ask: 'How much is the corn?', keys: ['how much', 'price', 'cost', 'dollar', '多少', '價錢']},
      {fact: 'To buy something politely, say "I\'d like one, please." （有禮貌地買東西，就說 I\'d like one, please.）', ask: 'How can I buy one?', keys: ['buy', 'like', 'want', 'order', 'please', '買']},
    ]},
};

// ================================================================= 高中國文〈赤壁賦〉
const CB1 = svg(`
<circle cx="392" cy="56" r="24" fill="${C.moon}" ${O}/><path d="M300 150 C340 104 380 96 420 110 C450 120 470 140 480 150Z" fill="#9aa9b8" ${O}/>
<path d="M0 30 L60 20 C80 60 70 110 96 150 C110 180 104 220 120 300 L0 300Z" fill="#b5523b" ${O}/>
<path d="M20 60 L50 54 M14 110 L66 102 M24 170 L84 164 M30 230 L96 226" stroke="#8c3b2a" stroke-width="2.4"/>
<path d="M120 170 C200 160 300 164 480 156 L480 300 L120 300Z" fill="${C.water}" ${O2}/>
<path d="M150 210 Q200 204 250 210 M300 236 Q350 230 400 236 M200 270 Q260 264 320 270" fill="none" stroke="#f4fbfd" stroke-width="2.4" stroke-linecap="round"/>
<path d="M360 196 Q392 190 420 196" fill="none" stroke="${C.moon}" stroke-width="5" stroke-linecap="round"/>
<path d="M130 150 Q200 142 280 150 M140 128 Q220 120 300 130" fill="none" stroke="#e9eef2" stroke-width="5" stroke-linecap="round" stroke-opacity=".8"/>
${boat(236, 230, 110)}${person(214, 198, '#6c7ea6', 'scholar')}${person(252, 196, '#e8dfcf', 'scholar')}
<rect x="226" y="210" width="10" height="8" rx="2" fill="${C.gold}" ${O2}/>
${lab('赤壁', 46, 290, null)}${lab('東山', 440, 140, [430, 128, 410, 118])}${lab('月', 444, 40, [434, 46, 414, 52])}${lab('舟', 300, 284, [292, 270, 270, 240])}`);
const CB2 = svg(`
<path d="M0 220 C120 210 360 214 480 206 L480 300 L0 300Z" fill="${C.water}" ${O2}/>
${boat(240, 230, 260)}
${person(170, 180, '#6c7ea6', 'scholar')}${person(310, 176, '#e8dfcf', 'scholar')}
<rect x="318" y="168" width="56" height="5" rx="2" fill="${C.wood}" ${O2} transform="rotate(14 318 170)"/>
<path d="M384 176 q14 -6 22 4 q8 10 22 2 M386 196 q16 -4 24 6 q8 10 24 0 M380 156 q12 -8 22 0 q10 8 22 -2" fill="none" stroke="${C.blue}" stroke-width="2.2" stroke-linecap="round"/>
<circle cx="200" cy="212" r="6" fill="${C.gold}" ${O2}/><circle cx="60" cy="44" r="20" fill="${C.moon}" ${O}/>
${words('嗚嗚然', 430, 136, 18, C.blue)}${words('如怨如慕　如泣如訴', 240, 286, 17, '#fffaf0')}`);
const CB3 = svg(`
<path d="M10 210 C80 190 140 230 220 212 C300 194 340 236 470 214 L470 270 C340 290 300 250 220 268 C140 286 80 246 10 266Z" fill="${C.water}" ${O}/>
<path d="M40 238 L90 236 M84 230 L96 236 L84 242 M180 240 L230 238 M224 232 L236 238 L224 244 M320 242 L370 240 M364 234 L376 240 L364 246" fill="none" stroke="#f4fbfd" stroke-width="2.6" stroke-linecap="round"/>
<path d="M60 70 A22 22 0 1 0 60 114 A15 22 0 1 1 60 70Z" fill="${C.moon}" ${O}/><path d="M160 70 A22 22 0 0 1 160 114Z" fill="${C.moon}" ${O}/><path d="M160 70 A22 22 0 0 0 160 114" fill="none" ${O2} stroke-dasharray="3 4"/>
<circle cx="260" cy="92" r="22" fill="${C.moon}" ${O}/><path d="M360 70 A22 22 0 0 0 360 114Z" fill="${C.moon}" ${O}/><path d="M360 70 A22 22 0 0 1 360 114" fill="none" ${O2} stroke-dasharray="3 4"/>
<path d="M440 70 A22 22 0 1 1 440 114 A15 22 0 1 0 440 70Z" fill="${C.moon}" ${O}/>
${words('盈虛者如彼', 250, 44, 18)}${words('逝者如斯', 240, 296, 18)}${words('而卒莫消長也', 250, 150, 16, '#7a6a4a')}`);

const chibi = {
  id: 'demo-cn-sh', demo: true, stage: '高中', grade: '高二上', edition: '不指定', subject: '國文', origin: 'demo', by: 'demo', title: '赤壁賦（節選）',
  source: '蘇軾〈赤壁賦〉節選（原文為古典作品）。白話翻譯與教材設計為本平台示範。',
  goals: ['讀懂「清風徐來，水波不興」「渺滄海之一粟」等文句', '說出全文「樂 → 悲 → 喜」的情感轉折', '理解蘇軾以「變與不變」看待人生的豁達'],
  intro: ['宋神宗元豐五年的秋夜，被貶到黃州的蘇軾和朋友泛舟赤壁。', '清風、明月、江水，本該是快樂的夜晚。', '一陣悲涼的簫聲，卻讓大家沉默了。'],
  hook: '人生這麼短，江水卻流不完。蘇軾怎麼回答這個悲傷的問題？',
  predict: {q: '你猜蘇軾會怎麼安慰悲傷的朋友？', opts: ['換個角度看，人和萬物都有不變的一面', '勸朋友多喝酒忘記煩惱', '說人生本來就很悲慘'], hit: '不變|角度|無盡'},
  pages: [
    {title: '泛舟赤壁', text: '壬戌之秋，七月既望，蘇子與客泛舟，遊於赤壁之下。清風徐來，水波不興。舉酒屬客，誦明月之詩，歌窈窕之章。少焉，月出於東山之上，徘徊於斗牛之間。白露橫江，水光接天。',
      plain: '壬戌年秋天，七月十六日，我和客人坐船，在赤壁下遊玩。清風緩緩吹來，江面不起波浪。我舉起酒杯勸客人喝酒，吟誦〈月出〉的詩篇。不久，月亮從東山升起，在斗宿和牛宿之間徘徊。白茫茫的水氣籠罩江面，水光和天色連成一片。',
      terms: [{w: '既望', d: '農曆十六日。「望」是十五日。'}, {w: '清風徐來，水波不興', d: '清風緩緩吹來，江面平靜不起波浪。'}, {w: '白露橫江', d: '白茫茫的水氣籠罩整個江面。'}],
      narration: ['秋夜，清風徐徐，江面平靜得像一面鏡子。', '月亮從東山升起，水光和天空連成一片。'],
      art: {name: '赤壁月夜', desc: '紅色的赤壁峭壁下，一葉小舟載著兩人，月亮從東山升起，江上水氣瀰漫', labels: ['赤壁', '東山', '月', '舟'], svg: CB1}, scene: sc('night', 'water', ['🌕', '⛵']), play: {type: 'label'},
      q: {stem: '「清風徐來，水波不興」營造出怎樣的氣氛？', opts: ['平靜、悠閒', '緊張、危急', '熱鬧、喧嘩', '悲傷、絕望'], ans: 0, ok: '答對了！風輕、浪靜，是悠閒愉快的開場。', hint: '「徐」是慢慢地，「不興」是不起。這樣的江面感覺如何？'}},
    {title: '客有吹洞簫者', text: '客有吹洞簫者，倚歌而和之，其聲嗚嗚然，如怨如慕，如泣如訴；餘音嫋嫋，不絕如縷。客曰：「寄蜉蝣於天地，渺滄海之一粟。哀吾生之須臾，羨長江之無窮。」',
      plain: '客人中有一位會吹洞簫，隨著歌聲吹簫應和。簫聲嗚嗚咽咽，像在怨恨、像在思慕，像在哭泣、像在傾訴；尾音細長婉轉，像一縷細絲不斷。客人說：「我們像蜉蝣一樣寄生在天地間，渺小得像大海裡的一粒米。哀嘆生命短暫，羨慕長江流不完。」',
      terms: [{w: '如怨如慕，如泣如訴', d: '簫聲像怨恨、像思慕，像哭泣、像傾訴，形容悲涼。'}, {w: '渺滄海之一粟', d: '渺小得像大海中的一粒小米。'}, {w: '須臾', d: '片刻，很短的時間。'}],
      narration: ['簫聲嗚嗚咽咽，像在哭泣，又像在傾訴。', '客人嘆息：人生太短，長江卻永遠流不完。'],
      art: {name: '簫聲', desc: '小船上一位客人吹著洞簫，聲音像波紋一樣散開，氣氛悲涼', labels: [], svg: CB2}, scene: sc('night', 'water', ['🎶', '🌕']),
      play: {type: 'flap', stem: '先判斷每一句話對不對，再翻開紙片看說明。', flaps: [{front: '簫聲「如怨如慕，如泣如訴」，讓氣氛由樂轉悲。', ans: 0, back: '對。悲涼的簫聲，引出客人對人生的感慨。'}, {front: '「渺滄海之一粟」是說人生很偉大。', ans: 1, back: '錯。是說人在天地間渺小得像大海裡的一粒米。'}, {front: '客人羨慕長江「無窮」，是在感嘆人生短暫。', ans: 0, back: '對。「哀吾生之須臾，羨長江之無窮」。'}]},
      q: {stem: '客人悲傷的主要原因是？', opts: ['人生短暫、人很渺小', '船快要翻了', '酒喝完了', '找不到回家的路'], ans: 0, ok: '答對了！「寄蜉蝣於天地」「哀吾生之須臾」都在說人生短暫渺小。', hint: '找找客人說的話裡，哪些詞在比較「人」和「天地、長江」？'}},
    {title: '變與不變', text: '蘇子曰：「客亦知夫水與月乎？逝者如斯，而未嘗往也；盈虛者如彼，而卒莫消長也。蓋將自其變者而觀之，則天地曾不能以一瞬；自其不變者而觀之，則物與我皆無盡也，而又何羨乎！」',
      plain: '我說：「你也知道江水和月亮嗎？江水不停地流走，卻從來沒有真正流失；月亮有圓有缺，最終卻沒有增加或減少。如果從變的角度來看，天地連一眨眼的時間都不曾停止變化；如果從不變的角度來看，萬物和我們都是無窮無盡的，又何必羨慕呢！」',
      terms: [{w: '逝者如斯', d: '流去的像這江水一樣。'}, {w: '盈虛者如彼', d: '有圓有缺的像那月亮一樣。'}, {w: '自其不變者而觀之', d: '從不變的角度來看。'}],
      narration: ['江水一直流，卻始終是這條長江。', '換個角度看，萬物和我，都是無窮無盡的。'],
      art: {name: '水與月', desc: '下方是流動的江水，上方是一排由缺到圓再到缺的月亮', labels: [], svg: CB3}, scene: sc('night', 'water', ['🌗', '🌊']),
      play: {type: 'slider', stem: '拉動拉桿，換一個角度看江水和月亮。', left: '變的角度', right: '不變的角度', states: [{e: '🌊', t: '自其變者而觀之：江水一直流走，月亮有圓有缺，天地連一眨眼都不曾停止變化。'}, {e: '🌗', t: '可是江水不停地流，始終是這條長江；月亮有盈有虛，終究沒有變多或變少。'}, {e: '🌕', t: '自其不變者而觀之：萬物和我都是無窮無盡的，又何必羨慕長江呢！'}],
        q: {stem: '蘇子用水與月，想讓客人明白什麼？', opts: ['換個角度看，人生不必只有悲哀', '長江比人生更偉大', '月亮一定會越來越小'], ans: 0}, ok: '答對了！角度一換，悲哀就化成了豁達。'},
      q: {stem: '「自其不變者而觀之，則物與我皆無盡也」表現蘇軾怎樣的人生態度？', opts: ['豁達樂觀', '消極悲觀', '憤怒不平', '貪圖享樂'], ans: 0, ok: '沒錯！他把悲傷轉化成豁達。', hint: '這句話之後，蘇軾說「而又何羨乎」，語氣是安慰還是抱怨？'}},
  ],
  exam: [
    {tag: '字詞', q: '「舉酒屬客」的「屬」，意思是？', opts: ['勸（酒）', '屬於', '囑咐別人做事', '連接'], ans: 0, why: '「屬」音ㄓㄨˇ，勸酒的意思。'},
    {tag: '因果', q: '全文的情感變化，最恰當的是？', opts: ['樂 → 悲 → 喜', '悲 → 樂 → 悲', '喜 → 怒 → 樂', '一直都很悲傷'], ans: 0, why: '泛舟之樂 → 簫聲與人生之悲 → 變與不變的豁達之喜。'},
    {tag: '遷移', q: '同學比賽落選後很沮喪。下列哪一句最接近蘇軾的想法？', opts: ['這次結果會變，但你練習得到的能力不會消失', '輸了就代表你沒有天分', '乾脆以後都不要參加', '只要贏了才有價值'], ans: 0, why: '從「不變」的角度看：能力與經驗是留得住的。'},
  ],
  open: '你有沒有「換個角度看，心情就不一樣」的經驗？用〈赤壁賦〉的「變與不變」說說看。', model: '段考考差時，我先覺得很挫折；但從不變的角度看，我讀過的內容和找出的弱點都還在，下次就知道要加強哪裡。',
  reveal: {title: '換個角度，就是豁達', body: '客人只看到「變」：人生短暫、渺小。蘇軾教他也看「不變」：江水流不盡、明月沒消長，萬物和我都無窮無盡。悲傷就化成了豁達。', summary: ['開頭：清風明月下泛舟赤壁，心情愉悅', '轉折：簫聲悲涼，客人感嘆人生短暫渺小', '結論：從不變的角度看，物與我皆無盡，何必羨慕']},
  role: {name: '蘇軾', emoji: '🖌️', persona: '被貶黃州卻依然豁達幽默的東坡居士，說話溫和，愛用身邊的景物打比方', hello: '在下蘇軾，字子瞻。那年秋夜，我和朋友在赤壁下泛舟……你想知道那晚發生了什麼嗎？', mission: '問出蘇軾的三個秘密',
    secrets: [
      {fact: '那晚清風徐來，水波不興。我們舉杯誦詩，看月亮從東山升起，水光接天，好不快樂。', ask: '那天晚上是什麼景色？', keys: ['景色', '晚上', '風景', '月', '泛舟', '快樂']},
      {fact: '後來朋友吹起洞簫，聲音如泣如訴。他感嘆人生像蜉蝣一樣短，像滄海一粟一樣渺小。', ask: '朋友為什麼難過？', keys: ['難過', '悲', '簫', '朋友', '客', '為什麼']},
      {fact: '我告訴他：從變的角度看，天地沒有一刻不變；從不變的角度看，萬物和我都無窮無盡，又何必羨慕長江呢？', ask: '你怎麼安慰他？', keys: ['安慰', '變', '不變', '回答', '怎麼', '羨']},
    ]},
};

// ================================================================= 高中數學〈三角比〉
const grid = (() => {let g = ''; for (let x = 40; x <= 440; x += 40) g += `<line x1="${x}" y1="20" x2="${x}" y2="280" stroke="#c7d6de" stroke-width="1"/>`; for (let y = 20; y <= 280; y += 40) g += `<line x1="40" y1="${y}" x2="440" y2="${y}" stroke="#c7d6de" stroke-width="1"/>`; return g;})();
const TR1 = svg(`${grid}
<path d="M80 250 L400 250 L400 66Z" fill="#f6e7c4" ${O}/><path d="M80 250 L400 66" stroke="${C.red}" stroke-width="5" stroke-linecap="round"/><path d="M400 250 L400 66" stroke="${C.blue}" stroke-width="5" stroke-linecap="round"/><path d="M80 250 L400 250" stroke="${C.green}" stroke-width="5" stroke-linecap="round"/>
<rect x="380" y="230" width="20" height="20" fill="none" ${O2}/><path d="M130 250 A50 50 0 0 0 123 225" fill="none" ${O}/>
${lab('θ', 150, 238, null)}${lab('斜邊', 210, 140, [222, 146, 238, 160])}${lab('對邊', 446, 160, [432, 156, 404, 156])}${lab('鄰邊', 240, 284, [240, 270, 240, 254])}${lab('直角', 446, 236, [432, 236, 404, 240])}`);
const TR2 = svg(`${grid}
<path d="M80 250 A240 240 0 0 1 320 10" fill="none" stroke="#8f887b" stroke-width="2" stroke-dasharray="5 6"/>
<path d="M80 250 L287.8 130" stroke="${C.red}" stroke-width="4" stroke-linecap="round"/><path d="M287.8 130 L287.8 250" stroke="${C.blue}" stroke-width="5" stroke-linecap="round"/><path d="M80 250 L287.8 250" stroke="${C.green}" stroke-width="5" stroke-linecap="round"/>
<circle cx="287.8" cy="130" r="6" fill="${C.red}" ${O2}/><circle cx="249.7" cy="80.3" r="4" fill="#8f887b"/><circle cx="200" cy="42.2" r="4" fill="#8f887b"/>
<path d="M120 250 A40 40 0 0 0 114.6 230" fill="none" ${O2}/>
${words('30°', 300, 124, 16, C.red, 'start')}${words('45°', 258, 76, 15, '#8f887b', 'start')}${words('60°', 208, 38, 15, '#8f887b', 'start')}
${words('sin θ', 330, 196, 20, C.blue, 'start')}${words('cos θ', 184, 278, 20, C.green)}${words('斜邊 = 1', 160, 176, 18, C.red)}`);
const TR3 = svg(`
<path d="M10 260 H470" ${O}/><path d="M10 260 L470 260 L470 290 L10 290Z" fill="#b9cf86" ${O2}/>
<rect x="396" y="60" width="8" height="200" fill="#9aa0a6" ${O}/><path d="M404 64 L452 76 L404 92Z" fill="${C.red}" ${O}/>
${person(80, 216, C.blue, '')}<path d="M88 212 L400 64" stroke="${INK}" stroke-width="1.8" stroke-dasharray="6 6"/>
<path d="M128 212 A40 40 0 0 0 125 194" fill="none" ${O2}/>${words('30°', 140, 206, 16, C.red, 'start')}
<path d="M88 276 H400" stroke="${C.green}" stroke-width="3"/><path d="M88 270 V282 M400 270 V282" stroke="${C.green}" stroke-width="3"/>${words('20 公尺', 244, 286, 16, '#3f6a3a')}
<path d="M418 100 V250" stroke="${C.blue}" stroke-width="3" stroke-dasharray="4 4"/>${words('高 = ?', 452, 186, 17, C.blue)}`);

const trig = {
  id: 'demo-math-sh', demo: true, stage: '高中', grade: '高一下', edition: '不指定', subject: '數學', origin: 'demo', by: 'demo', title: '三角比',
  source: '本平台原創示範教材，依高中數學「直角三角形的三角比」單元範圍撰寫。',
  goals: ['分辨直角三角形中某個銳角的對邊、鄰邊和斜邊', '說出 sin、cos、tan 的定義，並知道角度變大時的變化', '會用三角比估算測不到的高度'],
  intro: ['學校的旗桿有多高？你手上只有一把捲尺。', '爬上去量？太危險了。', '只要一個角度和一段距離，三角比就能幫你算出來。'],
  hook: '站在離旗桿 20 公尺的地方，仰角 30 度。不爬上去，你能算出旗桿多高嗎？',
  predict: {q: '你猜，要算出旗桿的高度，最需要知道什麼？', opts: ['一個角度和一段距離', '旗桿的顏色', '旗子的大小'], hit: '角度|距離|仰角'},
  pages: [
    {title: '對邊、鄰邊、斜邊', text: '在直角三角形中，選定一個銳角 θ。對著 θ 的邊叫做對邊，靠著 θ（但不是斜邊）的邊叫做鄰邊，對著直角的最長邊叫做斜邊。三角比就是這些邊長之間的比值：正弦 sin θ = 對邊 ÷ 斜邊，餘弦 cos θ = 鄰邊 ÷ 斜邊，正切 tan θ = 對邊 ÷ 鄰邊。', plain: '',
      terms: [{w: '斜邊', d: '直角所對的邊，是直角三角形中最長的邊。'}, {w: '對邊', d: '角 θ 正對面的邊。'}, {w: '鄰邊', d: '和角 θ 相鄰、但不是斜邊的那條邊。'}],
      narration: ['先選定一個角，三條邊就有了名字。', '對邊、鄰邊、斜邊，比一比，就是三角比。'],
      art: {name: '直角三角形', desc: '方格紙上的直角三角形，標出角 θ、直角、斜邊、對邊和鄰邊', labels: ['θ', '斜邊', '對邊', '鄰邊', '直角'], svg: TR1}, scene: sc('indoor', 'floor', ['📐']), play: {type: 'label'},
      q: {stem: 'sin θ 的定義是？', opts: ['對邊 ÷ 斜邊', '鄰邊 ÷ 斜邊', '對邊 ÷ 鄰邊', '斜邊 ÷ 對邊'], ans: 0, ok: '答對了！sin θ = 對邊 ÷ 斜邊。', hint: '回課文找「正弦」那一句。'}},
    {title: '角度變大會怎樣', text: '固定斜邊長為 1，讓 θ 從 0° 慢慢變大到 90°。三角形的對邊越來越長，鄰邊越來越短，所以 sin θ 從 0 增加到 1，cos θ 從 1 減少到 0。幾個特別角要記住：sin 30° = 1/2，sin 45° = √2/2，sin 60° = √3/2；cos 的值剛好倒過來。', plain: '',
      terms: [{w: 'sin 30° = 1/2', d: '30° 角的對邊是斜邊的一半。'}, {w: 'sin 45° = √2/2', d: '45° 時對邊和鄰邊一樣長。'}],
      narration: ['角度越大，對邊越長，sin 就越大。', '同時鄰邊越短，cos 就越小。'],
      art: {name: '角度變化', desc: '斜邊長 1 的三角形在四分之一圓上，標出 30°、45°、60° 與 sin、cos', labels: [], svg: TR2}, scene: sc('indoor', 'floor', ['📈']),
      play: {type: 'slider', stem: '拉動拉桿，讓角度 θ 變大，觀察 sin θ 和 cos θ。', left: '30°', right: '60°', states: [{e: '30°', t: 'θ = 30°：對邊是斜邊的一半，sin 30° = 1/2，cos 30° = √3/2。'}, {e: '45°', t: 'θ = 45°：對邊和鄰邊一樣長，sin 45° = cos 45° = √2/2。'}, {e: '60°', t: 'θ = 60°：對邊變長、鄰邊變短，sin 60° = √3/2，cos 60° = 1/2。'}],
        q: {stem: 'θ 從 30° 增加到 60°，cos θ 會怎麼變？', opts: ['變小', '變大', '不變'], ans: 0}, ok: '答對了！鄰邊越來越短，cos θ 就越來越小。'},
      q: {stem: '在 0° 到 90° 之間，θ 越大，sin θ 會？', opts: ['越大', '越小', '先大後小', '不變'], ans: 0, ok: '沒錯！對邊越來越長，sin θ 從 0 增加到 1。', hint: '固定斜邊時，角度變大，對邊變長還是變短？'}},
    {title: '測量看不到的高度', text: '站在離旗桿底部 20 公尺的地方，抬頭看旗桿頂端，仰角是 30°。旗桿高度是這個 30° 角的對邊，地面距離 20 公尺是鄰邊，所以 tan 30° = 旗桿高 ÷ 20。tan 30° 約等於 0.577，旗桿高約 0.577 × 20 ≈ 11.5 公尺（先忽略眼睛離地的高度）。', plain: '',
      terms: [{w: '仰角', d: '從水平方向往上看到目標時，視線與水平線的夾角。'}, {w: 'tan 30°', d: '30° 角的對邊 ÷ 鄰邊，約等於 0.577。'}],
      narration: ['抬頭一看，仰角三十度。', '一個角度加上一段距離，高度就算出來了。'],
      art: {name: '測量旗桿', desc: '一個人站在離旗桿 20 公尺處，以 30 度仰角看旗桿頂端，標出距離與未知高度', labels: [], svg: TR3}, scene: sc('day', 'grass', ['🚩']),
      play: {type: 'order', stem: '把測量旗桿高度的步驟排好。', items: ['畫出直角三角形', '找出已知：鄰邊 20 公尺、仰角 30°', '選用 tan（對邊 ÷ 鄰邊）', '列式：高 = 20 × tan 30°', '計算：約 11.5 公尺'], ok: '順序正確！畫圖、找已知、選三角比、列式、計算。'},
      q: {stem: '已知鄰邊和角度、要求對邊時，最適合用哪一個三角比？', opts: ['tan', 'sin', 'cos', '都不行'], ans: 0, ok: '答對了！tan θ = 對邊 ÷ 鄰邊，正好連起已知和所求。', hint: '哪一個三角比同時包含「對邊」和「鄰邊」？'}},
  ],
  exam: [
    {tag: '字詞', q: '直角三角形中，直角所對的邊叫做？', opts: ['斜邊', '對邊', '鄰邊', '高'], ans: 0, why: '直角所對的邊是斜邊，也是最長的邊。'},
    {tag: '因果', q: '某直角三角形中，角 θ 的對邊 3、鄰邊 4、斜邊 5，cos θ 等於？', opts: ['4/5', '3/5', '3/4', '5/4'], ans: 0, why: 'cos θ = 鄰邊 ÷ 斜邊 = 4/5。'},
    {tag: '遷移', q: '一座斜坡長 10 公尺，與地面夾角 30°。坡頂比地面高幾公尺？', opts: ['5 公尺', '10 公尺', '約 8.7 公尺', '約 17.3 公尺'], ans: 0, why: '高度是對邊，斜坡是斜邊：高 = 10 × sin 30° = 5 公尺。'},
  ],
  open: '在校園裡找一個量不到高度的東西，說說你會怎麼用三角比測量它。', model: '我想量體育館的高度：站在離牆 30 公尺處，用量角器量出仰角，再用 高 = 30 × tan（仰角）＋ 眼睛高度，就能估算。',
  reveal: {title: '旗桿約 11.5 公尺', body: '仰角 30° 的對邊是旗桿高，鄰邊是 20 公尺。用 tan 30° = 高 ÷ 20，算出高約 11.5 公尺。不用爬上去，一個角度和一段距離就夠了。', summary: ['對邊、鄰邊、斜邊：先選定角，再替三條邊命名', 'sin = 對 ÷ 斜，cos = 鄰 ÷ 斜，tan = 對 ÷ 鄰', '測量高度：找出仰角與距離，用 tan 列式計算']},
  role: {name: '測量師阿量', emoji: '📏', persona: '走遍山林、愛用三角比量東西的測量師，講話爽朗，喜歡出小謎題', hello: '嘿！我是測量師阿量。山多高、河多寬，我不用走過去也量得出來。想知道我的秘密武器嗎？', mission: '問出阿量的三個測量秘密',
    secrets: [
      {fact: '先選定一個角，三條邊就有名字：對著角的是對邊，靠著角的是鄰邊，最長、對著直角的是斜邊。', ask: '三條邊怎麼分？', keys: ['邊', '對邊', '鄰邊', '斜邊', '分', '名字']},
      {fact: '我的口訣：sin 是對邊比斜邊，cos 是鄰邊比斜邊，tan 是對邊比鄰邊。', ask: 'sin、cos、tan 怎麼記？', keys: ['sin', 'cos', 'tan', '記', '口訣', '定義']},
      {fact: '量高度時，我量出仰角和水平距離，用 高 = 距離 × tan（仰角），再加上眼睛的高度。', ask: '你怎麼量山有多高？', keys: ['高', '量', '測量', '仰角', '山', '旗桿']},
    ]},
};

// ================================================================= 高中英文 Tiny Workers: Why Bees Matter
const BE1 = svg(`
<path d="M60 40 Q240 -6 420 40 L450 270 Q240 300 30 270Z" fill="#d9a45b" ${O}/>
${hexes(92, 74, 9, 7, 17, (i, j) => (i + j * 3) % 7 === 0 ? '#fbf4e2' : (i * 2 + j) % 5 === 0 ? '#e9b44c' : '#f0c867')}
${bee(170, 150, 1.25, -10)}${bee(330, 120, 1, 20)}${bee(290, 220, 1, -30)}
<path d="M122 236 q8 -6 14 0 q6 6 14 0" fill="none" stroke="#fbf4e2" stroke-width="3" stroke-linecap="round"/>
${lab('queen', 170, 206, [170, 192, 170, 166])}${lab('worker', 392, 168, [376, 160, 346, 130])}${lab('honeycomb', 116, 290, [116, 276, 130, 250])}${lab('hive', 450, 34, [440, 40, 420, 50])}`);
const BE2 = svg(`
${hexes(40, 60, 9, 6, 22, () => '#f0c867')}
<path d="M200 90 L200 190 M200 140 C150 90 130 190 200 190 M200 140 C250 90 270 190 200 190" fill="none" stroke="${C.red}" stroke-width="3.4" stroke-dasharray="7 6" stroke-linecap="round"/>
${bee(200, 140, 1.15, -90)}
<circle cx="420" cy="50" r="22" fill="${C.gold}" ${O}/><path d="M420 14 V22 M420 78 V86 M384 50 H392 M448 50 H456 M396 26 l6 6 M438 68 l6 6 M444 26 l-6 6 M402 68 l-6 6" stroke="${C.gold}" stroke-width="3" stroke-linecap="round"/>
<path d="M200 96 L200 30" stroke="${INK}" stroke-width="2" stroke-dasharray="4 4"/><path d="M260 214 L430 250" stroke="${C.blue}" stroke-width="3" stroke-linecap="round"/>
<circle cx="446" cy="252" r="12" fill="${C.pink}" ${O2}/><circle cx="446" cy="252" r="4" fill="${C.gold}"/>
${words('waggle run', 120, 284, 18, C.red)}${words('distance', 350, 270, 17, C.blue)}`);
const flower = (x, y, c) => `<path d="M${x} ${y + 8} Q${x - 6} ${y + 50} ${x} ${y + 96}" fill="none" stroke="${C.leaf2}" stroke-width="3.4"/>` + [0, 72, 144, 216, 288].map(a => `<ellipse cx="${x + Math.cos(a * Math.PI / 180) * 13}" cy="${y + Math.sin(a * Math.PI / 180) * 13}" rx="11" ry="7" transform="rotate(${a} ${x + Math.cos(a * Math.PI / 180) * 13} ${y + Math.sin(a * Math.PI / 180) * 13})" fill="${c}" ${O2}/>`).join('') + `<circle cx="${x}" cy="${y}" r="7" fill="${C.gold}" ${O2}/>`;
const BE3 = svg(`
${flower(70, 120, C.pink)}${flower(200, 140, '#fbf4e2')}${bee(136, 86, 1, 10)}
<circle cx="118" cy="104" r="2.4" fill="${C.gold}"/><circle cx="110" cy="96" r="2" fill="${C.gold}"/><circle cx="150" cy="104" r="2.4" fill="${C.gold}"/><circle cx="160" cy="112" r="2" fill="${C.gold}"/>
<path d="M240 130 L290 130" stroke="${INK}" stroke-width="2.4"/><path d="M282 122 L292 130 L282 138" fill="none" ${O2}/>
<circle cx="326" cy="100" r="22" fill="${C.red}" ${O}/><path d="M326 78 Q330 70 336 68" ${O2}/><ellipse cx="382" cy="104" rx="14" ry="20" fill="#c08a55" ${O}/><path d="M382 88 V120" stroke="#8a5a3c" stroke-width="1.6"/>
<circle cx="436" cy="96" r="9" fill="#5b6fa6" ${O2}/><circle cx="448" cy="110" r="9" fill="#5b6fa6" ${O2}/><circle cx="432" cy="114" r="9" fill="#5b6fa6" ${O2}/>
${words('apple', 326, 148, 15)}${words('almond', 382, 148, 15)}${words('blueberry', 438, 148, 15)}${words('pollination', 270, 112, 14, '#7a6a4a')}
<path d="M300 220 Q360 200 420 240" fill="none" stroke="#9aa0a6" stroke-width="2" stroke-dasharray="5 5"/>${words('fewer bees → fewer fruits', 330, 266, 16, C.red)}`);

const bees = {
  id: 'demo-en-sh', demo: true, stage: '高中', grade: '高一下', edition: '不指定', subject: '英文', origin: 'demo', by: 'demo', title: 'Tiny Workers: Why Bees Matter',
  source: '本平台原創示範教材（英文閱讀），依高中英文閱讀程度撰寫。科學內容參考一般生物學知識。',
  goals: ['讀懂說明文的段落主旨：蜂群分工、搖擺舞、授粉', '認識 colony、pollen、nectar、pollination 等字彙', '能用英文說明蜜蜂對農作物的重要性'],
  intro: ['A single bee weighs less than a paper clip.', 'But together, bees help feed the world.', 'How can such tiny insects matter so much?'],
  hook: 'If bees disappeared, what would happen to the fruit on your table?',
  predict: {q: '你猜，蜜蜂對人類最重要的貢獻是什麼？', opts: ['幫植物授粉，讓作物結出果實', '只有做蜂蜜', '吃掉害蟲'], hit: 'pollin|授粉|果實'},
  pages: [
    {title: 'Life in the Hive', text: 'A honeybee colony can have tens of thousands of bees, but only one queen. The queen lays eggs, while the worker bees do almost everything else: they clean the hive, feed the young, guard the entrance, and fly out to collect nectar and pollen. Each bee has a job, and the colony works like a well-organized team.',
      plain: '一個蜜蜂群可以有好幾萬隻蜜蜂，卻只有一隻蜂后。蜂后負責產卵，工蜂則幾乎包辦其他所有工作：打掃蜂巢、餵養幼蟲、守衛入口，以及飛出去採集花蜜和花粉。每隻蜜蜂都有自己的工作，整個蜂群就像一支組織良好的團隊。',
      terms: [{w: 'colony', d: '（動物的）群體，蜂群'}, {w: 'queen', d: '蜂后'}, {w: 'nectar', d: '花蜜'}, {w: 'pollen', d: '花粉'}],
      narration: ['A colony has tens of thousands of bees, but only one queen.', 'Each bee has a job.'],
      art: {name: 'Inside the hive', desc: '蜂巢剖面：六角形蜂巢格、蜂后和工蜂', labels: ['queen', 'worker', 'honeycomb', 'hive'], svg: BE1}, scene: sc('day', 'grass', ['🐝']), play: {type: 'label'},
      q: {stem: 'What is the main idea of this paragraph?', opts: ['Bees in a colony have different jobs and work as a team.', 'The queen does all the work.', 'Bees live alone.', 'Bees only make honey.'], ans: 0, ok: 'Right! The last sentence sums it up: the colony works like a team.', hint: 'Look at the last sentence of the paragraph.'}},
    {title: 'The Waggle Dance', text: 'When a worker finds a good patch of flowers, she returns to the hive and performs a "waggle dance." The direction of the dance tells other bees which way to fly, and the length of the waggle shows how far away the flowers are. The scientist Karl von Frisch studied this dance and shared the 1973 Nobel Prize for his work on animal behavior.',
      plain: '當一隻工蜂找到一片好花叢，她會回到蜂巢跳「搖擺舞」。舞蹈的方向告訴其他蜜蜂往哪裡飛，搖擺的長短則表示花有多遠。科學家卡爾・馮・弗里希研究這種舞蹈，並因動物行為的研究共同獲得 1973 年的諾貝爾獎。',
      terms: [{w: 'waggle dance', d: '搖擺舞（蜜蜂傳遞花朵位置的舞蹈）'}, {w: 'direction', d: '方向'}, {w: 'patch', d: '一小片（地方）'}],
      narration: ['She returns to the hive and performs a waggle dance.', 'The longer the waggle, the farther the flowers.'],
      art: {name: 'The waggle dance', desc: '蜂巢表面上，一隻蜜蜂跳八字形的搖擺舞，遠方有太陽和花', labels: [], svg: BE2}, scene: sc('day', 'grass', ['🐝', '🌼']),
      play: {type: 'slider', stem: 'Pull the lever to move the flowers farther away.（把花移得更遠）', left: 'near', right: 'far', states: [{e: '🌼', t: 'Flowers are close: the waggle run is short.（花很近：搖擺的時間很短）'}, {e: '🌻', t: 'Farther away: the waggle run gets longer.（更遠：搖擺得更久）'}, {e: '🌸', t: 'Very far: a long waggle run tells bees to fly a long way.（很遠：搖擺得很長）'}],
        q: {stem: 'What does the length of the waggle tell other bees?', opts: ['How far away the flowers are', 'What color the flowers are', 'How old the queen is'], ans: 0}, ok: 'Correct! A longer waggle means the flowers are farther away.'},
      q: {stem: 'What does the direction of the dance tell other bees?', opts: ['Which way to fly', 'How many flowers there are', 'When to sleep', 'Who the queen is'], ans: 0, ok: 'Yes! The direction tells them which way to fly.', hint: 'Find the word "direction" in the text.'}},
    {title: 'Why Bees Matter', text: 'As bees move from flower to flower, they carry pollen and help plants make fruit and seeds. This is called pollination. Many crops, such as apples, almonds, and blueberries, depend on bees. However, bee numbers are falling in many places because of habitat loss, pesticides, and disease. Planting flowers and using fewer chemicals can help.',
      plain: '蜜蜂在花朵間穿梭時，會帶著花粉，幫助植物結出果實和種子，這叫做授粉。許多作物，例如蘋果、杏仁和藍莓，都依賴蜜蜂。然而，因為棲地消失、農藥和疾病，許多地方的蜜蜂數量正在減少。多種花、少用化學藥劑都能幫上忙。',
      terms: [{w: 'pollination', d: '授粉'}, {w: 'crops', d: '農作物'}, {w: 'pesticides', d: '農藥、殺蟲劑'}, {w: 'habitat loss', d: '棲地消失'}],
      narration: ['Bees carry pollen from flower to flower.', 'Without bees, many fruits would disappear.'],
      art: {name: 'Pollination', desc: '蜜蜂帶著花粉在花間飛，箭頭連到蘋果、杏仁、藍莓', labels: [], svg: BE3}, scene: sc('day', 'grass', ['🍎', '🫐']),
      play: {type: 'flap', stem: 'True or False? 判斷後翻開紙片。', choices: ['True', 'False'], flaps: [{front: 'Bees only make honey; they do not help plants.', ans: 1, back: 'False. They carry pollen and help plants make fruit and seeds.'}, {front: 'Almonds depend on bees for pollination.', ans: 0, back: 'True. Almond trees need bees to carry pollen.'}, {front: 'Pesticides can be one reason bee numbers are falling.', ans: 0, back: 'True. Habitat loss, pesticides, and disease all harm bees.'}]},
      q: {stem: 'Which is NOT a reason bee numbers are falling?', opts: ['Too many flowers', 'Habitat loss', 'Pesticides', 'Disease'], ans: 0, ok: 'Right! Planting flowers actually helps bees.', hint: 'The text lists three reasons. Which option is not one of them?'}},
  ],
  exam: [
    {tag: '字詞', q: 'In the text, "pollination" means ...', opts: ['moving pollen so plants can make fruit and seeds', 'making honey', 'building a hive', 'flying in a circle'], ans: 0, why: '"This is called pollination." It refers to carrying pollen to help plants make fruit and seeds.'},
    {tag: '因果', q: 'Why does a worker bee perform a waggle dance?', opts: ['To tell other bees where the flowers are', 'To scare away enemies', 'To feed the queen', 'To clean the hive'], ans: 0, why: 'The direction and length of the dance show the way and the distance to the flowers.'},
    {tag: '遷移', q: 'Which action would help bees the most?', opts: ['Planting flowers and using fewer pesticides', 'Cutting down more trees', 'Spraying more chemicals', 'Building more parking lots'], ans: 0, why: 'The text says planting flowers and using fewer chemicals can help.'},
  ],
  open: 'In two or three English sentences, explain why bees matter to people.', model: 'Bees matter because they pollinate many crops. Without them, we would have fewer apples, almonds, and blueberries.',
  reveal: {title: 'No bees, fewer fruits', body: '蜜蜂在花間傳遞花粉，讓蘋果、杏仁、藍莓等作物結果。蜜蜂變少，我們餐桌上的水果也會變少。多種花、少用農藥，就能幫助牠們。', summary: ['A colony has one queen and many workers with different jobs', 'The waggle dance shows direction and distance to flowers', 'Bees pollinate many crops; habitat loss and pesticides threaten them']},
  role: {name: 'Bea the Bee', emoji: '🐝', persona: '活潑的工蜂 Bea。用簡單易懂的英文回答（高中程度），重要句子後面加上括號中文，鼓勵學生用英文發問', hello: 'Bzzz! Hi, I\'m Bea, a worker bee. （嗡嗡！我是工蜂 Bea。）I have three secrets about my life. Ask me in English!', mission: '用英文問出 Bea 的三個秘密',
    secrets: [
      {fact: 'I am a worker bee. I clean the hive, feed the young, guard the door, and collect nectar and pollen. （我是工蜂，打掃、餵幼蟲、守門、採花蜜花粉。）', ask: 'What do you do every day?', keys: ['job', 'do', 'work', 'every day', 'what', '工作']},
      {fact: 'When I find flowers, I do a waggle dance. Its direction shows the way, and its length shows the distance. （找到花就跳搖擺舞，方向代表路線，長短代表距離。）', ask: 'How do you tell friends about flowers?', keys: ['dance', 'tell', 'friends', 'flower', 'where', '舞']},
      {fact: 'I carry pollen from flower to flower. That is pollination, and it helps apples and almonds grow! （我在花間傳花粉，這就是授粉，幫助蘋果、杏仁長出來！）', ask: 'Why are bees important?', keys: ['important', 'why', 'matter', 'pollen', 'pollination', 'fruit', '重要']},
    ]},
};

return [taohua, equation, nightMarket, chibi, trig, bees];
})();
