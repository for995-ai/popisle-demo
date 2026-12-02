// Units (lessons / chapters) a teacher can pick, by subject → grade → edition.
// Every list here was copied from a school's published course plan (課程計畫) for that edition; the source is kept with it.
// Editions revise their books, so each list notes the school year of the plan it came from. Anything not listed here
// is offered by the AI instead (marked "AI 建議，請核對") — see Custom.listUnits.
var Units = (function () {
'use strict';
const L = (src, groups) => ({src, groups});   // groups: [[groupName, [lesson, ...]], ...]
const DATA = {
  '國文': {
    '七上': {
      '康軒': L('彰化縣彰德國中 115 學年度課程計畫', [['時間如歌', ['一、夏夜', '二、生之歌選', '三、吃冰的滋味']], ['人物刻畫', ['四、差不多先生傳', '五、論語選', '六、那默默的一群']], ['童年記憶', ['七、兒時記趣', '八、紙船印象', '九、下雨天，真好', '十、鬧元宵']]]),
      '翰林': L('彰化縣芬園國中 115 學年度課程計畫', [['第一冊', ['第一課 夏夜', '第二課 無心的錯誤', '第三課 母親的教誨', '第四課 論語選', '第五課 背影', '第六課 心囚', '第七課 兒時記趣', '第八課 朋友相交', '第九課 音樂家與職籃巨星', '第十課 玫瑰淚']]]),
      '南一': L('桃園市永豐高中國中部 114 學年度課程計畫', [['第一冊', ['第一課 夏夜', '第二課 老師的十二樣見面禮', '第三課 鮭魚產卵，力爭上游', '第四課 吃冰的滋味', '第五課 絕句選', '第六課 飛翔的舞者', '第七課 牛背上的呀喝', '第八課 論語選', '第九課 紙船印象', '第十課 故鄉的桂花雨']]]),
    },
    '七下': {
      '翰林': L('彰化縣芬園國中 115 學年度課程計畫', [['第二冊', ['第一課 聲音鐘', '第二課 孩子的鐘塔', '第三課 紙船印象', '第四課 小詩選', '第五課 近體詩選', '第六課 石虎是我們的龍貓', '第七課 五柳先生傳', '第八課 摩登土產鳳梨酥', '第九課 謝天', '第十課 貓的天堂']]]),
      '南一': L('桃園市永豐高中國中部 114 學年度課程計畫', [['第二冊', ['第一課 視力與偏見', '第二課 背影', '第三課 土芭樂的生存之道', '第四課 溪頭的竹子', '第五課 律詩選', '第六課 劉墉寓言作品選', '第七課 負荷', '第八課 兒時記趣', '第九課 謝天', '第十課 示愛']], ['自學', ['自學一 賣油翁', '自學二 食蔥有時']]]),
    },
  },
  '社會': {
    '七上': {
      '康軒': L('彰化縣北斗國中 115 學年度課程計畫', [['地理', ['第1課 位置、地圖與座標系統', '第2課 位置對臺灣的影響', '第3課 臺灣的地形', '第4課 臺灣的海域', '第5課 臺灣的氣候', '第6課 臺灣的水文']], ['歷史', ['第1課 史前文化與原住民族', '第2課 大航海時代各方勢力在臺灣', '第3課 大航海時代臺灣原住民與外來者', '第4課 清帝國時期的行政治理', '第5課 清帝國時期的農商發展', '第6課 清帝國時期的社會與文化']], ['公民', ['第1課 人性尊嚴與人權保障', '第2課 性別平等', '第3課 我們都是一家人', '第4課 平權家庭', '第5課 校園生活中的公共參與', '第6課 社區與部落']]]),
      '翰林': L('彰化縣萬興國中 114 學年度課程計畫', [['地理', ['第一章 認識位置與地圖', '第二章 世界中的臺灣', '第三章 地形', '第四章 海岸與島嶼', '第五章 天氣與氣候', '第六章 水文']], ['歷史', ['第一章 史前臺灣與原住民文化', '第二章 大航海時代各方勢力的競逐', '第三章 大航海時代臺灣原住民與外來者', '第四章 清帝國統治政策的變遷', '第五章 清帝國時期農商業的發展', '第六章 清帝國時期社會文化的變遷']], ['公民', ['第一章 公民與公民德性', '第二章 人性尊嚴與人權保障', '第三章 家庭生活', '第四章 變遷中的家庭', '第五章 學生權利與校園生活', '第六章 部落與公民參與']]]),
    },
  },
};
// 自然: the three editions teach the same scope in the same semester (see curriculum.js); chapter titles differ by edition
const NATURE = sem => L('108 課綱自然領域學習內容，康軒、南一、翰林排在同一學期（章名依版本略有不同）', [[sem === '七上' ? '第一冊（生物）' : '第二冊（生物）', Curri.INDEX.filter(e => e.subject === '自然' && e.grade === sem).map(e => e.unit)]]);
const strip = s => s.replace(/^(第[一二三四五六七八九十\d]+[課章]|[一二三四五六七八九十]+、|自學[一二三]|語文常識[一二三])\s*/, '').trim();
/**
 * Lists for a grade / edition / subject.
 * Returns {lists: [{edition, src, groups}], verified: true} or null when nothing verified is on file.
 * With edition "不指定", every edition on file is returned (so the teacher can still pick a lesson).
 */
function lookup(grade, edition, subject) {
  if (subject === '自然' && (grade === '七上' || grade === '七下')) return {lists: [{edition: '三版本共同', ...NATURE(grade)}], verified: true};
  const g = ((DATA[subject] || {})[grade]) || {}, eds = edition && edition !== '不指定' ? [edition] : Object.keys(g);
  const lists = eds.filter(e => g[e]).map(e => ({edition: e, ...g[e]}));
  return lists.length ? {lists, verified: true} : null;
}
return {DATA, lookup, strip};
})();
