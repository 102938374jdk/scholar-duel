/* =====《學者對決》傳說專屬紙藝圖騰（27 位） =====
   資料表 CARD_TOTEMS：教育家 id → { who 姓名, n 圖騰名, why 與理論的關係, art() 64×64 畫格內的圖形 }
   繪圖函式：
     cardTotemArt(id)        → 圖形字串（放進帶描邊的 <g> 裡用）
     cardTotemG(id,x,y,s)    → 放進別的 SVG 的 <g>（含剪紙白邊；x,y＝64×64 畫格左上角）
     cardTotem(id,size)      → 獨立的 <svg> 圖示
     cardTotemTile(id)       → 白色剪影鋪磚（CSS url(...)，給金箔版背景浮動紋樣用）
   畫法沿用知識家園：每個圖形自己帶 fill，描邊由外層 <g> 統一給；有 h3Cut／H3G0 就用它們的剪紙四層。 */
const CARD_TOTEMS = (() => {
  const C = '#fbf0d9', I = '#fffaf0', D = '#c9925f', E = '#9a6642', R = '#e28b73', O = '#f0a868', Y = '#f3cd6e', G = '#a5cf9b', F = '#6dab78',
    B = '#97c2e3', U = '#bbaade', P = '#f4b6be', S = '#b9c2cf', N = '#4d4759';
  const p = (d, f) => `<path d="${d}" fill="${f}"/>`;
  const c = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const l = (d, o) => `<path d="${d}" stroke-opacity="${o || .45}"/>`;                      /* 細線（裝飾） */
  const k = (d, col, w) => `<path d="${d}" stroke="${col}" stroke-opacity="1" stroke-width="${w}"/>`; /* 色線 */
  const ln = (d, col, w) => `<path d="${d}" stroke-width="${w + 2.2}" stroke-opacity=".7"/>` + k(d, col, w); /* 有外框的粗色線 */
  const star = (x, y, s, f) => { let d = ''; for (let i = 0; i < 10; i++) { const t = i * .6283 - 1.5708, r = i % 2 ? s * .45 : s; d += (i ? 'L' : 'M') + (x + r * Math.cos(t)).toFixed(1) + ' ' + (y + r * Math.sin(t)).toFixed(1); } return p(d + 'Z', f); };
  const gear = (x, y, r1, r2, n, f) => { let d = ''; for (let i = 0; i < n * 4; i++) { const t = i / (n * 4) * 6.2832, r = (i % 4 < 2) ? r2 : r1; d += (i ? 'L' : 'M') + (x + r * Math.cos(t)).toFixed(1) + ' ' + (y + r * Math.sin(t)).toFixed(1); } return p(d + 'Z', f); };
  const wedge = (x, y, r0, r1, a0, a1, f) => { const q = (r, a) => (x + r * Math.cos(a)).toFixed(1) + ' ' + (y + r * Math.sin(a)).toFixed(1); return p(`M${q(r0, a0)}L${q(r1, a0)}A${r1} ${r1} 0 0 1 ${q(r1, a1)}L${q(r0, a1)}A${r0} ${r0} 0 0 0 ${q(r0, a0)}Z`, f); };
  const RAINBOW = [R, O, Y, G, F, B, U, P];

  return {
    socrates: { who: '蘇格拉底', n: '問號油燈', why: '產婆術：用一個個提問點亮對方自己的思考', art: () =>
      p('M8 40Q10 51 26 51H40Q52 51 56 41L47 38Q40 34 30 36Q16 35 8 40Z', D) + l('M50 40Q60 38 57 47Q55 51 49 48', .7) + p('M24 51H42L45 57H21Z', E)
      + p('M9 38Q4 31 9 25Q14 31 9 38Z', O) + ln('M26 20Q26 9 35 9Q44 9 44 17Q44 22 38 24Q35 25 35 28', Y, 4) + c(35, 32.5, 2.6, Y) },
    plato: { who: '柏拉圖', n: '洞穴與火光', why: '洞穴寓言：走出洞口才看見真實的理型', art: () =>
      p('M6 56Q6 12 32 12Q58 12 58 56Z', N) + p('M20 56Q20 28 32 28Q44 28 44 56Z', Y) + c(32, 41, 4, E) + p('M26 56Q26 46 32 46Q38 46 38 56Z', E)
      + c(14, 34, 1.5, Y) + c(50, 30, 1.5, Y) + c(46, 22, 1.1, Y) },
    comenius: { who: '康米紐斯', n: '地球與圖畫書', why: '泛智論：把一切知識教給一切人，《世界圖解》', art: () =>
      c(32, 22, 14, B) + p('M24 16Q30 12 33 17Q30 22 26 22Z', G) + p('M34 24Q40 22 42 27Q38 33 34 30Z', G) + l('M18 22H46M32 8Q24 22 32 36M32 8Q40 22 32 36', .35)
      + p('M32 44Q22 38 8 41V56Q22 53 32 59Z', I) + p('M32 44Q42 38 56 41V56Q42 53 32 59Z', I) + k('M8 56Q22 53 32 59Q42 53 56 56', R, 2.4) },
    rousseau: { who: '盧梭', n: '大樹與新芽', why: '自然主義：順著兒童的天性，像植物一樣自然長大', art: () =>
      c(49, 14, 7, Y) + p('M28 58V40H36V58Z', E) + c(22, 34, 11, F) + c(42, 34, 11, F) + c(32, 24, 13, G) + l('M8 58H56', .6)
      + l('M51 58V50', .7) + p('M51 51Q51 45 57 45Q57 51 51 51Z', G) },
    dewey: { who: '杜威', n: '齒輪與鐵鎚', why: '做中學：動手操作，經驗不斷改造', art: () =>
      gear(25, 38, 13, 17.5, 8, Y) + c(25, 38, 5.5, I) + p('M31 47L50 19L55 22.5L36 50.5Z', D) + p('M42 15L58 26L62 20.5L46 9.5Z', S) },
    freire: { who: '弗雷勒', n: '對話泡泡', why: '提問教育：師生對話，取代囤積式的灌輸', art: () =>
      p('M12 10H38Q42 10 42 14V28Q42 32 38 32H22L14 39V32H12Q8 32 8 28V14Q8 10 12 10Z', R) + k('M21 18Q21 15 25 15Q29 15 29 18.5Q29 21 25 22.5V24', I, 2.6) + c(25, 28, 1.6, I)
      + p('M26 32H52Q56 32 56 36V48Q56 52 52 52H50V58L43 52H26Q22 52 22 48V36Q22 32 26 32Z', B) + c(32, 42, 2, I) + c(39, 42, 2, I) + c(46, 42, 2, I) },
    piaget: { who: '皮亞傑', n: '天平積木', why: '認知平衡：同化與調適之間取得平衡', art: () =>
      p('M22 58H42L39 53H25Z', E) + p('M30.5 53V16H33.5V53Z', D) + p('M9 17H55V20.5H9Z', D) + c(32, 15, 3.4, Y) + l('M12 20L7 38M12 20L17 38M52 20L47 38M52 20L57 38', .5)
      + p('M8 30H16V38H8Z', R) + p('M52 29L57 38H47Z', B) + p('M4 38H20Q18 45 12 45Q6 45 4 38Z', Y) + p('M44 38H60Q58 45 52 45Q46 45 44 38Z', Y) },
    vygotsky: { who: '維高斯基', n: '鷹架', why: '近側發展區：有人搭鷹架，就能搆到更高', art: () =>
      p('M24 58V44H40V58Z', Y) + p('M26 44V32H38V44Z', O) + p('M28 32V22H36V32Z', R) + star(32, 14, 5.5, Y)
      + ln('M14 58V8M50 58V8M14 26H50M14 42H50M14 58L50 42', D, 2.2) },
    erikson: { who: '艾瑞克森', n: '八格生命環', why: '心理社會發展八階段，每一格是一個人生課題', art: () => {
      let o = ''; for (let i = 0; i < 8; i++) o += wedge(32, 32, 9, 25, i * .7854 - 1.5708, (i + 1) * .7854 - 1.5708, RAINBOW[i]); return o + c(32, 32, 6, I); } },
    kohlberg: { who: '柯爾伯格', n: '六級階梯', why: '道德發展三期六段，一階一階往上', art: () => {
      const col = [G, F, Y, O, P, R]; let o = ''; for (let i = 0; i < 6; i++) { const x = 6 + i * 8.6, h = 8 + i * 7; o += p(`M${x} 58V${58 - h}H${(x + 8.6).toFixed(1)}V58Z`, col[i]); } return o + star(53, 8.5, 5, Y); } },
    gardner: { who: '迦納', n: '八瓣智能花', why: '多元智能：八種智能各有一片花瓣', art: () => {
      let o = ''; for (let i = 0; i < 8; i++) o += `<ellipse cx="32" cy="17.5" rx="6" ry="11" fill="${RAINBOW[i]}" transform="rotate(${i * 45} 32 32)"/>`; return o + c(32, 32, 7, Y); } },
    skinner: { who: '史金納', n: '增強箱', why: '操作制約：壓桿得到獎賞，行為就被增強', art: () =>
      p('M8 14H56V54H8Z', S) + p('M13 19H51V49H13Z', I) + p('M13 36H25V40H13Z', E) + c(26.5, 38, 3, R) + c(44, 26, 3.6, Y) + l('M36 49V43H48V49', .6) + c(42, 46.2, 2.3, O)
      + star(52, 9, 4.5, Y) },
    bandura: { who: '班杜拉', n: '不倒翁與眼睛', why: '觀察學習：波波玩偶實驗，看著楷模就學會', art: () =>
      p('M40 58Q28 58 28 44Q28 30 40 26Q52 30 52 44Q52 58 40 58Z', I) + p('M28.5 45Q40 49 51.5 45V50Q40 54 28.5 50Z', R) + c(40, 20, 8, I) + c(40, 21.5, 2.2, R) + p('M34 14L40 4L46 14Z', B)
      + p('M3 37Q13 27 23 37Q13 47 3 37Z', I) + c(13, 37, 4.5, B) + c(13, 37, 2, N) },
    ausubel: { who: '奧蘇貝爾', n: '知識之橋', why: '前導組織：在舊知識與新知識之間先搭一座橋', art: () =>
      p('M4 58V34H18V58Z', G) + p('M46 58V26H60V58Z', B) + l('M18 42Q32 32 46 36', .5) + ln('M16 34Q32 22 48 26', D, 3.2) + k('M19 54q3.5-3 7 0t7 0t7 0t6 0', B, 1.8)
      + l('M54 26V13', .7) + p('M54 13L61 16L54 19Z', R) },
    bruner: { who: '布魯納', n: '螺旋', why: '螺旋課程：同一個概念一圈一圈加深加廣', art: () => {
      let d = ''; for (let i = 0; i <= 66; i++) { const t = i / 66 * 2.75 * 6.2832, r = 3 + i / 66 * 21; d += (i ? 'L' : 'M') + (32 + r * Math.cos(t)).toFixed(1) + ' ' + (33 + r * Math.sin(t)).toFixed(1); }
      return ln(d, O, 3.6) + c(32, 33, 3.4, Y) + star(52, 10, 5, Y); } },
    gagne: { who: '蓋聶', n: '教學事件檢核板', why: '學習條件：九大教學事件，一項一項打勾', art: () =>
      p('M12 12H52V58H12Z', D) + p('M16 17H48V54H16Z', I) + p('M25 8H39V16H25Z', S)
      + [26, 36, 46].map(y => k(`M20 ${y}l3 3l5-6.5`, F, 2.4) + l(`M32 ${y + 1}H44`, .4)).join('') },
    maslow: { who: '馬斯洛', n: '五層金字塔', why: '需求層次：從生理需求一路到自我實現', art: () => {
      const ys = [8, 20, 29, 38, 47, 56], col = [U, B, G, Y, R], w = y => 26 * (y - 8) / 48; let o = '';
      for (let i = 0; i < 5; i++) { const a = ys[i], b = ys[i + 1]; o += p(`M${(32 - w(a)).toFixed(1)} ${a}H${(32 + w(a)).toFixed(1)}L${(32 + w(b)).toFixed(1)} ${b}H${(32 - w(b)).toFixed(1)}Z`, col[i]); } return o; } },
    tyler: { who: '泰勒', n: '靶心與箭', why: '目標模式：先訂目標，再選經驗、組織、評鑑', art: () =>
      c(28, 36, 22, R) + c(28, 36, 15.5, I) + c(28, 36, 9.5, R) + c(28, 36, 4, Y) + ln('M28 36L53 11', E, 2.2) + p('M49 7H58V16Z', B) },
    eisner: { who: '艾斯納', n: '留白畫框', why: '空無課程：沒被教的，也是一種課程', art: () =>
      `<path fill-rule="evenodd" d="M8 10H50V52H8ZM15 17V45H43V17Z" fill="${Y}"/><path d="M20 22H38V40H20Z" stroke-dasharray="3 3" stroke-opacity=".5"/>`
      + p('M40 44L56 28L59.5 31.5L43.5 47.5Z', D) + p('M40 44L43.5 47.5Q40 54 33 55Q35 48 40 44Z', U) },
    bloom: { who: '布魯姆', n: '六階梯與燈泡', why: '認知分類：記憶、理解、應用、分析、評鑑、創造', art: () => {
      const col = [R, O, Y, G, B, U]; let o = c(32, 13, 8, Y) + p('M28.5 20H35.5V24H28.5Z', S) + ln('M20 58L26 26M44 58L38 26', D, 2.2);
      for (let i = 0; i < 6; i++) { const y = 54 - i * 5, t = (58 - y) / 32 * 6; o += k(`M${(21.2 + t).toFixed(1)} ${y}H${(42.8 - t).toFixed(1)}`, col[i], 3); } return o; } },
    confucius: { who: '孔子', n: '杏壇', why: '有教無類：在杏樹下的講壇，誰來都教', art: () =>
      p('M8 58V50H56V58Z', D) + p('M14 50V45H50V50Z', C) + p('M30 45Q31 36 28 28L33 27Q35 36 35 45Z', E) + l('M30 30Q22 27 19 20M33 28Q40 25 45 18', .7)
      + c(18, 18, 6.5, P) + c(46, 16, 6.5, P) + c(24, 27, 5, P) + c(41, 27, 5, P) + c(32, 14, 8.5, P) + c(32, 14, 1.8, Y) + c(18, 18, 1.4, Y) + c(46, 16, 1.4, Y) },
    mencius: { who: '孟子', n: '山與浩然之氣', why: '浩然之氣：至大至剛，充塞於天地之間', art: () =>
      p('M4 58L24 26L34 40L42 30L60 58Z', G) + p('M24 26L29 34L24 37L19.5 33.5Z', I)
      + ln('M12 19Q12 8 24 8Q36 8 36 16Q36 22 29 22Q24 22 24 17.5Q24 14.5 28 14.5', B, 2.8) + ln('M40 14Q48 10 56 16', B, 2.8) },
    quyuan: { who: '屈原', n: '蘭草與江水', why: '離騷：以香草自比，行吟江畔', art: () =>
      p('M30 48Q14 36 8 16Q24 28 32 48Z', F) + p('M33 48Q44 32 58 24Q50 40 35 49Z', G) + p('M31 48Q30 28 38 10Q40 30 34 48Z', G)
      + c(21, 14, 4.5, U) + c(28.5, 11, 4.5, U) + c(25, 19, 4.5, P) + c(25, 14.5, 2, Y) + p('M4 51Q11 45 18 51T32 51T46 51T60 51V58H4Z', B) },
    libai: { who: '李白', n: '月與酒壺', why: '詩仙：舉杯邀明月，對影成三人', art: () =>
      p('M44 6A16 16 0 1 0 58 28A12.5 12.5 0 1 1 44 6Z', Y) + p('M22 22H30V28Q40 32 40 44Q40 58 26 58Q12 58 12 44Q12 32 22 28Z', I) + p('M12.5 42Q26 46 39.500 42V47Q26 51 12.5 47Z', U)
      + p('M21 16H31V22H21Z', R) + p('M44 48H58Q57 57 51 57Q45 57 44 48Z', C) + c(12, 12, 1.6, Y) + c(24, 7, 1.2, Y) },
    dufu: { who: '杜甫', n: '茅屋', why: '詩史：茅屋為秋風所破，仍想著天下寒士', art: () =>
      p('M14 58V36H50V58Z', C) + p('M28 58V44H36V58Z', E) + p('M40 42H46V48H40Z', B) + p('M6 38L32 14L58 38Q45 34 32 34Q19 34 6 38Z', Y) + l('M20 30L24 24M32 30V22M44 30L40 24', .5)
      + k('M42 9Q50 5 55 9Q57.5 11 55 13M47 17Q54 14 59 17', B, 1.8) },
    hanyu: { who: '韓愈', n: '卷軸與筆', why: '師說：文以載道，倡古文、尊師道', art: () =>
      p('M10 20H46V52H10Z', I) + p('M7 16H49V22H7Z', D) + p('M7 50H49V56H7Z', D) + l('M38 27V45M31 27V45M24 27V41M17 27V45', .4)
      + p('M42 40L57 8L61 10L46 42Z', E) + p('M41 40L47 43Q46 52 38 56Q38 47 41 40Z', N) },
    sushi: { who: '蘇軾', n: '斗笠竹杖', why: '東坡豁達：竹杖芒鞋輕勝馬，一蓑煙雨任平生', art: () =>
      k('M10 8L8 14M21 5L19 11M44 5L42 11M12 46L10 52M24 48L22 54M36 48L34 54', B, 1.8) + ln('M48 58L56 14', F, 2.6)
      + p('M6 36L30 12L54 36Q30 44 6 36Z', Y) + l('M30 12V40M30 12L18 39M30 12L42 39', .4) }
  };
})();

const cardTotemArt = id => (CARD_TOTEMS[id] ? CARD_TOTEMS[id].art() : '');
const CARD_TOTEM_G0 = typeof H3G0 === 'string' ? H3G0 : 'stroke="#6e4b3a" stroke-opacity=".62" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" fill="none"';
const cardTotemCut = (inner, w, k) => (typeof h3Cut === 'function' ? h3Cut(inner, w, k) : inner);
const cardTotemG = (id, x, y, s) => { const a = cardTotemArt(id); s = s || 1; return a ? `<g transform="translate(${x},${y}) scale(${s})"><g ${CARD_TOTEM_G0}>${cardTotemCut(a, (4.6 / s + 1).toFixed(1), .8 / s)}</g></g>` : ''; };
const cardTotem = (id, size) => { const a = cardTotemArt(id), w = size || 64; return a ? `<svg viewBox="-4 -3 72 72" width="${w}" height="${w}" aria-hidden="true" focusable="false"><g ${CARD_TOTEM_G0}>${cardTotemCut(a, 6.4)}</g></svg>` : ''; };
/* 白色剪影鋪磚：兩個圖騰錯位排，當背景紋樣 */
const cardTotemTile = id => { const a = cardTotemArt(id); if (!a) return '';
  const g = (x, y) => `<g transform="translate(${x} ${y}) scale(.62)" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none">${a}</g>`;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><style>*{stroke:#fff!important;stroke-opacity:1!important}[fill]:not([fill=none]){fill:#fff!important}</style>${g(5, 5)}${g(55, 55)}</svg>`)}")`; };
