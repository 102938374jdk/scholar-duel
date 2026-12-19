/* =====《學者對決》卡面模組（window.SDCard）：組卡面＋立體互動 =====
   插圖沿用知識家園的紙藝繪圖（h3Char／h3SouvArt／h3FurnArt／kPersonArt），這裡只負責版型、背景剪紙與箔光。 */
(() => {
'use strict';

/* ---------- 設定 ---------- */
const FAC = {
  chi: { n: '文學院', c: '#c8452f', sub: '國文' },
  edu: { n: '哲思院', c: '#3d4f9e', sub: '教育' },
  dev: { n: '心理院', c: '#1f8f84', sub: '發展' },
  cur: { n: '課程院', c: '#c9952a', sub: '課程' },
  mentor: { n: '導師', c: '#8a6a58', sub: '' }
};
const KW = {
  taunt: ['守護', '對手必須先攻擊它'], charge: ['搶答', '上場當回合就能攻擊'], windfury: ['連問', '每回合可攻擊兩次'],
  grow: ['成長', '回合結束時 +1/+1（最多 3 次）'], lifesteal: ['共感', '造成多少傷害，家園回復多少'],
  shield: ['信念', '抵擋第一次傷害'], inspire: ['鼓舞', '其他我方學者 +1 攻擊']
};
const RAR = [['普通', '●'], ['稀有', '◆'], ['史詩', '★'], ['傳說', '★★']];
const KIND = { scholar: '學者', souvenir: '紀念小物', furniture: '家具', mentor: '導師' };
const VERS = [['normal', '普通版'], ['holo', '閃卡'], ['full', '全圖閃'], ['gold', '金箔']];
/* 第一次打開時每張卡先擺不同版本，一眼看得到差別 */
const FIRST = { s_bowlby: 'holo', s_aristotle: 'full', s_libai: 'gold', s_dewey: 'gold', s_piaget: 'full', s_confucius: 'gold', s_socrates: 'gold', s_vygotsky: 'gold', s_maslow: 'gold', s_sushi: 'holo', v_libai: 'holo', f_pyramid: 'full', m_lin: 'holo' };
const MAX_TILT = 15;

const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const uri = svg => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const svgTile = (w, h, inner) => uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`);

/* ---------- 小圖示 ---------- */
/* 學院方印裡的白色圖騰：毛筆／火炬／新芽／三角板／小屋（全部原創） */
const SEAL = {
  chi: '<path d="M16.5 3.2l4.300 4.300-8.300 8.300-4.300-4.300z"/><path d="M7.300 12.600l4.100 4.100c-1.200 2.700-4 4-8 4 0-4 1.300-6.800 3.900-8.100z"/>',
  edu: '<path d="M12 2.300c3.700 3.500 5.500 6.500 5.500 9.100a5.500 5.500 0 0 1-11 0c0-1.700.8-3.400 2.400-5 .3 1.500 1 2.500 2 2.900-.4-2.500 0-4.800 1.100-7z"/><rect x="8" y="18.800" width="8" height="2.900" rx="1.300"/>',
  dev: '<path d="M10.800 21.500v-7.400C7 14 4.400 11.700 3.800 7.500c4.100-.3 6.800 1.300 8 4.500.7-4.500 3.600-7.100 8.400-7.600.2 5.100-2.400 8.300-7 9.100v8z"/>',
  cur: '<path fill-rule="evenodd" d="M3.800 20.500V4.500l16.400 16zM7.300 17.200h4.600L7.300 12.700z"/>',
  mentor: '<path d="M12 3.200l8.800 7.700h-2.600v9.400h-4.400v-5.600h-3.600v5.600H5.800v-9.400H3.200z"/>'
};
const sealSvg = f => `<svg viewBox="0 0 24 24" fill="#fffdf6" aria-hidden="true">${SEAL[f]}</svg>`;

/* 鋪在外框／全圖底的學院紋樣（白色剪紙） */
const PAT = {
  chi: svgTile(60, 60, '<g fill="#fff"><path d="M6 22q0-6 6-6q2-5 7-3q5-2 6 4q5 0 5 5z"/><path d="M34 50q0-5 5-5q2-4 6-2.500q4-1.500 5 3.500q4 0 4 4z"/><circle cx="46" cy="14" r="2.200"/><circle cx="50.500" cy="17" r="2.200"/><circle cx="48.800" cy="22" r="2.200"/><circle cx="43.200" cy="22" r="2.200"/><circle cx="41.500" cy="17" r="2.200"/><circle cx="14" cy="44" r="1.500"/></g>'),
  edu: svgTile(60, 60, '<g fill="#fff"><path d="M15 4q1 9 10 10q-9 1-10 10q-1-9-10-10q9-1 10-10z"/><path d="M44 32q.8 7 8 8q-7.200.8-8 8q-.8-7.200-8-8q7.200-.8 8-8z"/><path d="M45 8l4 5-4 5-4-5z"/><path d="M14 40l3 4-3 4-3-4z"/><circle cx="30" cy="28" r="1.600"/><circle cx="56" cy="56" r="1.400"/></g>'),
  dev: svgTile(60, 60, '<g fill="#fff"><path d="M6 22Q8 6 26 6Q24 22 6 22z"/><path d="M34 52Q36 38 52 38Q50 52 34 52z"/><path d="M40 20Q41 11 51 11Q50 20 40 20z"/><path d="M10 50Q11 43 19 43Q18 50 10 50z"/><circle cx="30" cy="30" r="1.800"/></g>'),
  cur: svgTile(60, 60, '<g fill="#fff"><path d="M8 24L18 6l10 18z"/><path d="M36 52l8-14 8 14z"/><path d="M42 10h4v5h5v4h-5v5h-4v-5h-5v-4h5z"/><rect x="9" y="38" width="12" height="12" rx="2" fill="none" stroke="#fff" stroke-width="2.600"/><circle cx="31" cy="31" r="1.800"/></g>'),
  mentor: svgTile(60, 60, '<g fill="#fff"><path d="M15 6l10 9h-3v9H8v-9H5z"/><path d="M44 50q-9-6-9-11.500a4.500 4.500 0 0 1 9-1.500a4.500 4.500 0 0 1 9 1.500q0 5.500-9 11.500z"/><circle cx="45" cy="14" r="3"/><circle cx="14" cy="44" r="2"/></g>')
};
/* 全圖閃的浮雕紋：菱格細線，當遮罩用 */
const ETCH = svgTile(40, 40, '<g fill="none" stroke="#000" stroke-width="1.500"><path d="M0 20L20 0L40 20L20 40Z"/><path d="M20 9l11 11-11 11-11-11z"/></g><circle cx="20" cy="20" r="2.200"/><circle cx="0" cy="0" r="2"/><circle cx="40" cy="0" r="2"/><circle cx="0" cy="40" r="2"/><circle cx="40" cy="40" r="2"/>');
/* 閃粉：固定亂數撒的小點與小星 */
const GLIT = (() => {
  let s = 20261219, o = '';
  const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 46; i++) {
    const x = (r() * 120).toFixed(1), y = (r() * 120).toFixed(1), a = (.35 + r() * .65).toFixed(2), q = r();
    o += q > .8 ? `<path transform="translate(${x} ${y}) scale(${(.5 + r() * .7).toFixed(2)})" d="M0-4Q.6-.6 4 0Q.6.6 0 4Q-.6.6-4 0Q-.6-.6 0-4Z" fill="#fff" opacity="${a}"/>`
      : `<circle cx="${x}" cy="${y}" r="${(.35 + r() * .7).toFixed(2)}" fill="#fff" opacity="${a}"/>`;
  }
  return svgTile(120, 120, o);
})();

/* ---------- 背景剪紙 ---------- */
/* 一片剪紙＝投影＋白邊＋本體（顏色吃卡片的 CSS 變數） */
const cut = (d, fill, w) => `<path d="${d}" transform="translate(1 1.900)" fill="#2e2018" opacity=".16"/><path d="${d}" fill="#fffdf6" stroke="#fffdf6" stroke-width="${w || 1.8}" stroke-linejoin="round"/><path d="${d}" style="fill:${fill}"/>`;
const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${cut('M0 12q0-7 7-7q2-6 9-4q6-3 9 4q7 0 7 7z', '#fffaf0', 1.4)}</g>`;
const star4 = (x, y, s, f) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-6Q.9-.9 6 0Q.9.9 0 6Q-.9.9-6 0Q-.9-.9 0-6Z" fill="${f || '#fffdf6'}"/>`;
const leaf = (x, y, s, rot, fill) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${cut('M0 0Q2-16 20-16Q18 0 0 0Z', fill, 1.6)}<path d="M2-2Q9-9 16-13" fill="none" stroke="#fffdf6" stroke-width="1" stroke-linecap="round" opacity=".8"/></g>`;
const burst = () => { let d = ''; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, b = a + Math.PI / 16; d += `M80 52L${(80 + 150 * Math.cos(a)).toFixed(1)} ${(52 + 150 * Math.sin(a)).toFixed(1)}L${(80 + 150 * Math.cos(b)).toFixed(1)} ${(52 + 150 * Math.sin(b)).toFixed(1)}Z`; } return `<path class="burst" d="${d}" fill="#fffdf6" opacity=".34"/>`; };
const HILLS = cut('M-12 78Q20 60 52 71T110 65T172 73V112H-12Z', 'var(--cl)') + cut('M-12 87Q30 72 70 83T172 79V112H-12Z', 'var(--cx)') + cut('M-12 97Q40 86 90 93T172 91V112H-12Z', 'var(--c)');

/* 全圖閃用的滿版場景（100×140，鋪滿整張卡）：天空＋光芒＋學院小配件＋一路疊到卡底的剪紙山丘 */
function fullScene(c, deco) {
  const id = 'f' + c.id, f = c.fac;
  let s = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--ct)"/><stop offset=".55" style="stop-color:var(--cl)"/><stop offset="1" style="stop-color:var(--cx)"/></linearGradient></defs><rect x="-6" y="-6" width="112" height="152" fill="url(#${id})"/>`;
  if (c.type === 'furniture') { for (let x = -4; x < 106; x += 10) s += `<rect x="${x}" y="-6" width="3.6" height="80" fill="#fffdf6" opacity=".26"/>`; }
  s += `<g transform="translate(-12 -4) scale(.775)">${burst()}</g>`;
  if (f === 'mentor') s += `<g transform="translate(-6 14) scale(.7)">` + cut('M22 14H138V70H22Z', '#c9925f', 2) + `<rect x="26" y="18" width="108" height="48" rx="2" fill="#4f7f6c"/><path d="M34 30h30M34 38h44M100 54q8-10 16 0t12 0" fill="none" stroke="#fffdf6" stroke-width="1.6" stroke-linecap="round" opacity=".75"/></g>`;
  else s += `<circle cx="50.8" cy="46.2" r="26" fill="#2e2018" opacity=".1"/><circle cx="50" cy="45" r="26" fill="#fffdf6"/><circle cx="50" cy="45" r="23" style="fill:var(--ct)"/>`;
  s += `<g transform="translate(-12 13) scale(.775)">${deco}</g>`;
  if (c.type === 'furniture') s += cut('M-6 66H106V146H-6Z', 'var(--cl)') + `<path d="M-6 66H106V69H-6Z" fill="#fffdf6" opacity=".7"/><ellipse cx="50.6" cy="72.2" rx="32" ry="5" fill="#2e2018" opacity=".14"/><ellipse cx="50" cy="71" rx="32" ry="5" fill="#fffdf6"/><ellipse cx="50" cy="71" rx="30" ry="4" style="fill:var(--c)"/>` + cut('M-6 100Q30 94 60 99T106 96V146H-6Z', 'var(--cx)') + cut('M-6 120Q34 113 66 118T106 115V146H-6Z', 'var(--c)');
  else s += cut('M-6 70Q14 60 34 67T70 63T106 68V146H-6Z', 'var(--cl)') + cut('M-6 79Q22 70 48 77T106 73V146H-6Z', 'var(--cx)') + cut('M-6 92Q28 84 58 90T106 87V146H-6Z', 'var(--c)') + cut('M-6 112Q30 104 62 110T106 106V146H-6Z', 'var(--cd)') + `<path d="M-6 128Q34 121 66 126T106 123V146H-6Z" fill="#2e2018" opacity=".22"/>`;
  return `<svg viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg>`;
}

function scene(c) {
  const f = c.fac, id = 'g' + c.id;
  let far = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--ct)"/><stop offset="1" style="stop-color:var(--cl)"/></linearGradient></defs><rect class="sky" x="-12" y="-12" width="184" height="124" fill="url(#${id})"/>`;
  far += `<g class="rays">${burst()}</g>`;
  far += `<circle cx="81" cy="53.500" r="33" fill="#2e2018" opacity=".12"/><circle cx="80" cy="52" r="33" fill="#fffdf6"/><circle cx="80" cy="52" r="29.500" style="fill:var(--ct)"/>`;
  let mid = '';
  if (c.type === 'furniture') {
    /* 房間：壁紙直紋＋踢腳板＋地板＋小地毯 */
    let stripes = ''; for (let x = -8; x < 170; x += 14) stripes += `<rect x="${x}" y="-12" width="5" height="90" fill="#fffdf6" opacity=".28"/>`;
    far = `<rect class="sky" x="-12" y="-12" width="184" height="124" style="fill:var(--ct)"/><g class="sky">${stripes}</g><g class="rays">${burst()}</g>`;
    mid = cut('M-12 76H172V112H-12Z', 'var(--cl)') + `<path d="M-12 76H172V80H-12Z" fill="#fffdf6" opacity=".7"/>` + `<ellipse cx="81" cy="91.500" rx="46" ry="8.500" fill="#2e2018" opacity=".14"/><ellipse cx="80" cy="90" rx="46" ry="8.500" fill="#fffdf6"/><ellipse cx="80" cy="90" rx="43.500" ry="7" style="fill:var(--c)"/><ellipse cx="80" cy="90" rx="36" ry="4.800" fill="none" stroke="#fffdf6" stroke-width="1" stroke-dasharray="2 2.400" opacity=".85"/>`;
  } else if (c.type === 'souvenir') {
    /* 展示桌：扇貝邊桌巾 */
    let sc = 'M-12 84'; for (let x = -12; x < 172; x += 12) sc += `q6 7 12 0`; sc += 'V112H-12Z';
    mid = cut('M-12 78H172V112H-12Z', 'var(--cl)') + cut(sc.replace('M-12 84', 'M-12 90'), 'var(--c)');
  } else if (f === 'mentor') {
    /* 教室：黑板＋小三角旗 */
    far = `<rect class="sky" x="-12" y="-12" width="184" height="124" style="fill:var(--ct)"/><g class="rays">${burst()}</g><g class="sky">` + cut('M22 14H138V70H22Z', '#c9925f', 2) + `<rect x="26" y="18" width="108" height="48" rx="2" fill="#4f7f6c"/><path d="M34 30h30M34 38h44M100 54q8-10 16 0t12 0" fill="none" stroke="#fffdf6" stroke-width="1.600" stroke-linecap="round" opacity=".75"/></g>`;
    mid = cut('M-12 84H172V112H-12Z', 'var(--cl)');
  } else {
    mid = HILLS;
  }
  /* 各學院的小配件 */
  let deco = '';
  if (f === 'chi') deco = cloud(6, 16, .9) + cloud(118, 24, 1.05) + cloud(126, 6, .6) + `<path d="M30 44q3-3 6 0q3-3 6 0M44 36q2.500-2.500 5 0q2.500-2.500 5 0" fill="none" style="stroke:var(--cd)" stroke-width="1.200" stroke-linecap="round" opacity=".6"/>`;
  if (f === 'edu') deco = star4(22, 22, 1.2) + star4(138, 18, 1) + star4(34, 50, .6) + star4(126, 46, .7) + star4(146, 60, .5) + star4(12, 62, .5)
    + (c.type === 'scholar' ? [16, 136].map(x => `<g transform="translate(${x} 0)">` + cut('M0 100V46h8v54z', '#fffaf0', 1.4) + cut('M-3 46v-4h14v4z', '#fffaf0', 1.4) + `<path d="M2.700 50v46M5.300 50v46" stroke="#c9b79a" stroke-width=".7"/></g>`).join('') : '');
  if (f === 'dev') deco = leaf(10, 70, 1.5, -18, 'var(--cx)') + leaf(150, 72, 1.5, -142, 'var(--cx)') + leaf(24, 30, .7, 20, 'var(--c)') + leaf(132, 24, .8, -160, 'var(--c)') + leaf(140, 44, .5, 30, 'var(--cx)');
  if (f === 'cur' || f === 'mentor') { /* 小三角旗 */
    const pal = ['#c8452f', '#fffaf0', '#3d4f9e', '#fffaf0', '#1f8f84', '#fffaf0', '#c9952a', '#fffaf0', '#c8452f'];
    let fl = ''; for (let i = 0; i < 9; i++) { const x = -4 + i * 19, y = 4 + Math.sin(i / 8 * Math.PI) * 7; fl += `<g transform="translate(${x} ${y.toFixed(1)})">${cut('M0 0h13l-6.500 11z', pal[i], 1.3)}</g>`; }
    deco = `<path d="M-12 2Q80 22 172 2" fill="none" stroke="#6e4b3a" stroke-width=".9" opacity=".6"/>` + fl + (f === 'cur' ? star4(20, 44, .7, '#fffdf6') + star4(142, 40, .8, '#fffdf6') : '');
  }
  far += deco;

  /* 主角 */
  let chr = '', prop = '';
  const G0 = typeof H3G0 === 'string' ? H3G0 : '';
  if (c.type === 'scholar') {
    chr = `<svg viewBox="-50 -12 200 128" aria-hidden="true">${h3Char(c.art, '', '')}</svg>`;
    if (c.souv) prop = `<svg viewBox="0 0 160 100" aria-hidden="true">${h3IconG(c.souv, 112, 55, .52, true)}</svg>`;
  } else if (c.type === 'souvenir') {
    chr = `<svg viewBox="0 0 160 100" aria-hidden="true">${h3IconG(c.art, 80 - 32 * 1.12, 50 - 34 * 1.12, 1.12, true)}</svg>`;
  } else if (c.type === 'furniture') {
    chr = `<svg viewBox="0 0 160 100" aria-hidden="true">${h3FurnG(c.art, 80 - 32 * 1.22, 50 - 36 * 1.22, 1.22)}</svg>`;
  } else {
    chr = `<svg viewBox="0 0 160 100" aria-hidden="true"><g transform="translate(${80 - 32 * 1.18} 8) scale(1.18)"><g ${G0}>${h3Cut(kPersonArt(c.art, 'talk'), 5.4, .8)}</g></g></svg>`;
  }
  /* 傳說專屬圖騰徽章（金箔版才顯示，取代右下的小物） */
  let tot = '';
  if (c.type === 'scholar' && c.rar === 3 && typeof cardTotemG === 'function' && cardTotemArt(c.art)) {
    let sc2 = 'M0 -17'; for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 6.2832 - 1.5708, b = (i + 1) / 12 * 6.2832 - 1.5708; sc2 += `Q${(21.5 * Math.cos(a)).toFixed(1)} ${(21.5 * Math.sin(a)).toFixed(1)} ${(17 * Math.cos(b)).toFixed(1)} ${(17 * Math.sin(b)).toFixed(1)}`; }
    tot = `<svg viewBox="0 0 160 100" aria-hidden="true"><g transform="translate(124 66)"><path d="${sc2}Z" transform="translate(1.2 2.2)" fill="#2e2018" opacity=".22"/><path d="${sc2}Z" fill="#fffdf6" stroke="#fffdf6" stroke-width="2.4" stroke-linejoin="round"/><path d="${sc2}Z" fill="#d9b24a"/><circle r="14.5" fill="#fff8e2"/><circle r="14.5" fill="none" stroke="#b98a22" stroke-width=".8" stroke-dasharray="1.6 1.8"/></g>${cardTotemG(c.art, 124 - 32 * .38, 66 - 32.5 * .38, .38)}</svg>`;
  }
  const full = fullScene(c, deco);
  const wrap = s => `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg>`;
  return { far: wrap(far), mid: wrap(mid), chr, prop, tot, full };
}

const CORNER = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M0 0H21Q21 8.500 12.500 8.500Q8.500 8.500 8.500 12.500Q8.500 21 0 21Z" fill="#fffdf6"/><path d="M1.600 1.600H17.500Q16.500 6.300 11.500 6.800Q7 7.300 6.500 11.800Q6 16.500 1.600 17.500Z" style="fill:var(--cd)"/><circle cx="5.200" cy="5.200" r="1.700" fill="#fffdf6"/></svg>`;
const STAMP = (() => { let d = ''; const n = 14; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI, m = (a + b) / 2; const p = (t, r) => `${(50 + r * Math.cos(t)).toFixed(1)} ${(50 + r * Math.sin(t)).toFixed(1)}`; d += (i ? '' : `M${p(a, 43)}`) + `Q${p(m, 53)} ${p(b, 43)}`; } d += 'Z';
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${d}" transform="translate(2.500 5)" fill="#2e2018" opacity=".28"/><path d="${d}" fill="#fffdf6" stroke="#fffdf6" stroke-width="6" stroke-linejoin="round"/><path d="${d}" style="fill:var(--cd)"/><circle cx="50" cy="50" r="34" style="fill:var(--c)"/><circle cx="50" cy="50" r="34" fill="none" stroke="#fffdf6" stroke-width="1.600" stroke-dasharray="3 3.400" opacity=".9"/></svg>`; })();
/* 卡背紋章：一本打開的書，飛出四學院色的小卡 */
const CREST = (() => {
  const cols = ['#c8452f', '#3d4f9e', '#1f8f84', '#c9952a'], rot = [-36, -12, 12, 36];
  let cards = ''; rot.forEach((r, i) => { cards += `<g transform="rotate(${r} 60 84)"><rect x="52.500" y="14" width="17" height="24" rx="3" fill="#2e2018" opacity=".3"/><rect x="51" y="11" width="17" height="24" rx="3" fill="${cols[i]}" stroke="#fffdf6" stroke-width="2.200"/><path d="M59.500 17.500q.6 4.500 5 5.500q-4.400.8-5 5.500q-.6-4.700-5-5.500q4.400-1 5-5.500z" fill="#fffdf6"/></g>`; });
  return `<svg viewBox="0 0 120 105" aria-hidden="true"><circle cx="60" cy="54" r="46" fill="#fffdf6" opacity=".1"/><circle cx="60" cy="54" r="46" fill="none" stroke="#fffdf6" stroke-width="1" stroke-dasharray="2 3" opacity=".6"/>${cards}`
    + `<path d="M16 63V96Q42 91 60 102Q78 91 104 96V63" fill="#2e2018" opacity=".3" transform="translate(1.500 3)"/><path d="M16 63V96Q42 91 60 102Q78 91 104 96V63Q78 60 60 70Q42 60 16 63Z" style="fill:var(--c)" stroke="#fffdf6" stroke-width="2.400" stroke-linejoin="round"/>`
    + `<path d="M60 66Q42 55 21 59V90Q42 86 60 96Z" fill="#fffaf0"/><path d="M60 66Q78 55 99 59V90Q78 86 60 96Z" fill="#f6ead2"/><path d="M28 68Q40 65.500 52 70M28 75Q40 72.500 52 77M28 82Q40 79.500 52 84M68 70Q80 65.500 92 68M68 77Q80 72.500 92 75M68 84Q80 79.500 92 82" fill="none" stroke="#b9a58a" stroke-width="1.300" stroke-linecap="round"/></svg>`;
})();

/* ---------- 文字區 ---------- */
const secLabel = secs => {
  if (!secs || !secs.length) return '';
  const show = secs.slice(0, 3).map((s, i) => { const [sub, a, b] = s.split('-'); const p = FAC[sub] ? FAC[sub].sub : sub; const prev = i ? secs[i - 1].split('-')[0] : ''; return (sub !== prev ? (i ? '／' : '') + p + ' ' : '、') + a + '-' + b; }).join('');
  return show + (secs.length > 3 ? ` 等 ${secs.length} 節` : '');
};
const secOne = s => { const [sub, a, b] = s.split('-'); return (FAC[sub] ? FAC[sub].sub : sub) + ' ' + a + '-' + b; };
const lines = text => text ? text.split('；').map(t => { const i = t.indexOf('：'); const tr = i > 0 ? t.slice(0, i) : ''; return `<div class="sk-line">${tr ? `<span class="chip ${tr === '羈絆' ? 'bond' : 'tr'}">${esc(tr)}</span>` : ''}<span>${esc(i > 0 ? t.slice(i + 1) : t)}</span></div>`; }).join('') : '';

function skillBlock(c) {
  let top = '', name = c.skill, body = lines(c.text), atk = '';
  if (c.type === 'scholar') {
    top = c.kw.map(k => `<div class="kw"><span class="chip">${KW[k][0]}</span><span>${KW[k][1]}</span></div>`).join('');
    if (!body) body = `<div class="sk-line"><span>${c.kw.length ? esc(c.kw.map(k => KW[k][0]).join('＋')) + '就是他的絕招。' : '沒有特殊效果，靠扎實的數值正面交鋒。'}</span></div>`;
    if (!name && !c.text) name = '論辯';
    atk = `<div class="sk-atk"><b>${c.atk}</b><i>論點</i></div>`;
  } else if (c.type === 'souvenir') {
    top = `<div class="kw"><span class="chip">一次性</span><span>${esc(c.owner)}在場時觸發「羈絆」</span></div>`;
  } else if (c.type === 'furniture') {
    top = `<div class="kw"><span class="chip">持續</span><span>${c.dur} 回合；對應節次的學者在場時耐久 +1</span></div>`;
  } else {
    top = `<div class="kw"><span class="chip">導師</span><span>開局選一位當「我」</span></div>`;
  }
  return `${top}${top ? '<div class="sk-rule"></div>' : ''}<div class="sk-main"><div class="sk-txt">${name ? `<div class="sk-name">${esc(name)}</div>` : ''}${body}</div>${atk}</div>`;
}

function cardHTML(c) {
  const F = FAC[c.fac], F2 = c.fac2 && FAC[c.fac2], sc = scene(c), L = c.name.length;
  const rar = c.rar >= 0 ? RAR[c.rar] : ['導師', '導師'];
  let stat = '';
  if (c.type === 'scholar') stat = `<span class="hd-stat"><i>信念</i><b>${c.hp}</b></span>`;
  else if (c.type === 'furniture') stat = `<span class="hd-stat"><i>耐久</i><b>${c.dur}</b></span>`;
  else stat = `<span class="hd-tag">${c.type === 'mentor' ? '導師' : '小物'}</span>`;
  const sec1 = c.secs && c.secs.length ? secOne(c.secs[0]) + (c.secn && c.secn[0] ? ' ' + c.secn[0] : '') : '';
  const info1 = c.type === 'mentor' ? '<span class="fac">導師</span><span class="sec">四位導師之一・技能每回合限用一次</span>'
    : `<span class="fac">${F.n}</span>${F2 ? `<span class="fac b">${F2.n}</span>` : ''}<span class="sec">${esc(c.type === 'souvenir' ? '來自 ' + c.owner + '的知識小屋' : sec1)}</span>${c.type !== 'souvenir' && c.secs.length > 1 ? `<span class="more">＋${c.secs.length - 1} 節</span>` : ''}`;
  const backTitle = c.type === 'furniture' ? '家具小記' : c.type === 'mentor' ? '導師小記' : (c.type === 'souvenir' ? c.owner : c.name) + '・課本重點';
  const keys = c.key && c.key.length ? c.key : [c.intro, '對應節次：' + sec1, '讀完對應節次就能解鎖這件家具的普通版卡片。'];
  const no = c.type === 'mentor' ? `導師 ${c.no}/4` : String(c.no).padStart(3, '0') + '/' + (window.SD_TOTAL||881);
  return `<div class="card__shadow"></div>
<div class="card__tilt"><div class="card__flip">
 <div class="face front">
  <i class="fx fx-goldframe gold"></i><i class="fx fx-goldfili"></i>
  <div class="frame-pat"></div>
  <div class="inner"></div>
  <div class="fullart"><span class="fa-scene">${sc.full}</span><span class="fa-pat"></span></div>
  <div class="fx fx-ring"><i></i><u></u></div>
  <i class="fx fx-full rainbow spot"></i><i class="fx fx-etch spot"></i><i class="fx fx-glit"></i>
  <div class="body">
   <div class="hd">
    <div class="hd-name"><span class="hd-kind">${KIND[c.type]}・${c.type === 'mentor' ? '國中導師' : rar[0]}</span><span class="hd-title${L >= 7 ? ' xlong' : L >= 6 ? ' long' : ''}">${esc(c.name)}</span></div>
    ${stat}<span class="seal${F2 ? ' two' : ''}"${F2 ? ` style="--c2:${F2.c}"` : ''}>${sealSvg(c.fac)}</span>
   </div>
   <div class="win">
    <div class="win-clip">
     <span class="lay lay-far">${sc.far}</span><span class="lay-pat"></span><span class="lay lay-mid">${sc.mid}</span>
     ${sc.prop ? `<span class="lay lay-prop">${sc.prop}</span>` : ''}${sc.tot ? `<span class="lay lay-tot">${sc.tot}</span>` : ''}<span class="lay lay-chr">${sc.chr}</span>
    </div>
    <div class="win-frame"></div>
    <div class="fx fx-band"><i class="${'rainbow spot'}"></i><u></u></div>
    <span class="win-corner tl">${CORNER}</span><span class="win-corner tr">${CORNER}</span><span class="win-corner bl">${CORNER}</span><span class="win-corner br">${CORNER}</span>
   </div>
   <div class="sk">${skillBlock(c)}</div>
   <div class="info"><div class="info-top">${info1}</div><div class="info-intro">${esc(c.intro || '')}</div></div>
   <div class="ft"><span>插畫：知識家園</span><span class="rar">${rar[1]}</span><span class="no">${no}</span></div>
  </div>
  <i class="glare"></i><i class="glare2"></i>
 </div>
 <div class="face back">
  <div class="bk">
   <div class="bk-crest">${CREST}</div>
   <div class="bk-title"><b>學者對決</b><i>知識家園卡牌</i></div>
   <div class="bk-note"><h3>${esc(backTitle)}</h3><ol>${keys.map(k => `<li>${esc(k)}</li>`).join('')}</ol></div>
   <div class="bk-foot">${esc(c.name)}・${no}</div>
  </div>
  <i class="glare"></i>
 </div>
 <div class="stamp">${STAMP}<b>${c.cost}</b><i>${c.type === 'mentor' ? '技能費' : '靈感'}</i></div>
</div></div>`;
}

/* ---------- 立體互動 ---------- */
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const live = new Map(); /* 正在動的卡：el → {px,py,act,tx,ty,ta} */
let raf = 0;
function apply(el, s) {
  const st = el.style;
  st.setProperty('--px', s.px.toFixed(4)); st.setProperty('--py', s.py.toFixed(4));
  st.setProperty('--mx', (s.px * 100).toFixed(2) + '%'); st.setProperty('--my', (s.py * 100).toFixed(2) + '%');
  st.setProperty('--act', s.act.toFixed(3));
  if (!reduce.matches) {
    st.setProperty('--rx', ((.5 - s.py) * 2 * MAX_TILT).toFixed(2));
    st.setProperty('--ry', ((s.px - .5) * 2 * MAX_TILT).toFixed(2));
  }
}
function tick() {
  raf = 0;
  live.forEach((s, el) => {
    const k = s.ta ? .22 : .12;
    s.px += (s.tx - s.px) * k; s.py += (s.ty - s.py) * k; s.act += (s.ta - s.act) * k;
    if (!s.ta && Math.abs(s.px - .5) < .002 && Math.abs(s.py - .5) < .002 && s.act < .01) {
      s.px = s.py = .5; s.act = 0; apply(el, s); el.classList.remove('is-active'); live.delete(el); return;
    }
    apply(el, s);
  });
  if (live.size) raf = requestAnimationFrame(tick);
}
function aim(el, px, py) {
  let s = live.get(el);
  if (!s) { s = { px: .5, py: .5, act: 0 }; live.set(el, s); el.classList.add('is-active'); }
  s.tx = Math.min(1, Math.max(0, px)); s.ty = Math.min(1, Math.max(0, py)); s.ta = 1;
  if (!raf) raf = requestAnimationFrame(tick);
}
function release(el) { const s = live.get(el); if (s) { s.tx = s.ty = .5; s.ta = 0; if (!raf) raf = requestAnimationFrame(tick); } }
function fromEvent(el, e) { const r = el.getBoundingClientRect(); aim(el, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }

function bind(el) {
  let down = null, dragged = false;
  el.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') fromEvent(el, e); });
  el.addEventListener('pointermove', e => { if (e.pointerType !== 'touch' || down) fromEvent(el, e); if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) dragged = true; });
  el.addEventListener('pointerleave', () => { release(el); down = null; });
  el.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; dragged = false; if (e.pointerType === 'touch') fromEvent(el, e); });
  el.addEventListener('pointerup', e => { if (e.pointerType === 'touch') release(el); down = null; });
  el.addEventListener('pointercancel', () => { release(el); down = null; });
  const flip = () => { const f = el.classList.toggle('is-flipped'); el.setAttribute('aria-pressed', f); };
  el.addEventListener('click', () => { if (!dragged) flip(); dragged = false; });
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
}

/* ---------- 對外介面 ---------- */
const VER_NAME = { normal: '普通版', holo: '閃卡', full: '全圖閃', gold: '傳說金箔' };
/* 每個學院的剪紙紋樣、箔光紋理放在 CSS 變數（只注入一次，卡片本身不再帶長字串） */
(() => {
  const st = document.createElement('style'); st.id = 'sd-card-vars';
  st.textContent = Object.keys(PAT).map(f => `.card[data-fac=${f}]{--pat:${PAT[f]}}`).join('\n') + `\n.card{--etch:${ETCH}}`;
  document.head.appendChild(st);
})();

/* 合法版本：金箔只有傳說卡有 */
function okVer(c, v) { return VER_NAME[v] && (v !== 'gold' || c.rar === 3) ? v : 'normal'; }

/* 卡片外層屬性（字串版，給 innerHTML 組裝用）。opts：{mini, flipped, blank, tilt, cls, label} */
function html(c, version, opts) {
  opts = opts || {};
  const v = okVer(c, version);
  let inner;
  try { inner = cardHTML(c); } catch (e) { inner = `<div class="card__tilt"><div class="card__flip"><div class="face front"><div class="body" style="padding:8cqw"><b>${esc(c.name || '?')}</b></div></div></div></div>`; }
  let style = '';
  if (c.fac2 && FAC[c.fac2]) style += `--c2:${FAC[c.fac2].c};`;
  if (c.type === 'scholar' && c.rar === 3 && typeof cardTotemTile === 'function') { const t = cardTotemTile(c.art); if (t) style += `--tot:${t.replace(/"/g, "'")};`; }
  const cls = ['card', opts.mini ? 'is-mini' : '', opts.flipped ? 'is-flipped' : '', opts.blank ? 'is-blank' : '', opts.cls || ''].filter(Boolean).join(' ');
  const attrs = opts.tilt ? ` tabindex="0" role="button" aria-pressed="${!!opts.flipped}" aria-label="${esc((opts.label || c.name) + '（' + KIND[c.type] + '）')}"` : '';
  return `<div class="${cls}" data-fac="${c.fac}" data-rar="${c.rar}" data-type="${c.type}" data-id="${c.id}" data-ver="${v}"${attrs}${style ? ` style="${esc(style).replace(/&quot;/g, '&quot;')}"` : ''}>${inner}</div>`;
}
function el(c, version, opts) { const t = document.createElement('template'); t.innerHTML = html(c, version, opts).trim(); return t.content.firstChild; }
function setVersion(card, c, v) { card.dataset.ver = okVer(c, v); }

/* 單張綁定：傾斜（滑鼠／觸控）＋點一下翻面（opts.flip，預設 true） */
function bindCard(el, opts) {
  opts = opts || {};
  let down = null, dragged = false;
  el.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') fromEvent(el, e); });
  el.addEventListener('pointermove', e => { if (e.pointerType !== 'touch' || down) fromEvent(el, e); if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) dragged = true; });
  el.addEventListener('pointerleave', () => { release(el); down = null; });
  el.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; dragged = false; if (e.pointerType === 'touch') fromEvent(el, e); });
  el.addEventListener('pointerup', e => { if (e.pointerType === 'touch') release(el); down = null; });
  el.addEventListener('pointercancel', () => { release(el); down = null; });
  if (opts.flip !== false) {
    const flip = () => { const f = el.classList.toggle('is-flipped'); el.setAttribute('aria-pressed', f); if (opts.onFlip) opts.onFlip(f); };
    el.addEventListener('click', () => { if (!dragged) flip(); dragged = false; });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  }
}

/* 容器委派：只有游標下那張卡會動（收藏冊／手牌用，不必逐張綁事件）。回傳解除函式 */
function delegate(root, opts) {
  opts = opts || {};
  const sel = opts.sel || '.card';
  let cur = null;
  const find = e => { const t = e.target.closest && e.target.closest(sel); return t && root.contains(t) ? t : null; };
  const over = e => { if (e.pointerType === 'touch') return; const t = find(e); if (t === cur) return; if (cur) release(cur); cur = t; if (cur) fromEvent(cur, e); };
  const move = e => { if (cur && e.pointerType !== 'touch') fromEvent(cur, e); };
  const leave = () => { if (cur) release(cur); cur = null; };
  root.addEventListener('pointerover', over); root.addEventListener('pointermove', move); root.addEventListener('pointerleave', leave);
  return () => { root.removeEventListener('pointerover', over); root.removeEventListener('pointermove', move); root.removeEventListener('pointerleave', leave); leave(); };
}
/* 陀螺儀：回傳 {on(), off()}，手機傾斜時畫面正中央那張卡跟著動 */
let gyOn = false, gyBase = null, gyCard = null;
function onTilt(e) {
  if (e.beta == null || e.gamma == null) return;
  if (!gyBase) gyBase = { b: e.beta, g: e.gamma };
  const t = document.elementFromPoint(innerWidth / 2, innerHeight / 2), card = t && t.closest('.card');
  if (card !== gyCard) { if (gyCard) release(gyCard); gyCard = card; }
  if (card) aim(card, .5 + (e.gamma - gyBase.g) / 50, .5 + (e.beta - gyBase.b) / 50);
}
async function gyro(on) {
  if (!on) { removeEventListener('deviceorientation', onTilt); if (gyCard) release(gyCard); gyOn = false; gyCard = gyBase = null; return false; }
  try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') return false; } catch (err) { return false; }
  addEventListener('deviceorientation', onTilt); gyOn = true; return true;
}
window.SDCard = { html, el, bind: bindCard, delegate, setVersion, okVer, release, gyro, FAC, KW, RAR, KIND, VER_NAME, secOne, secLabel, esc };
})();
