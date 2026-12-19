/* 牌組規則、自動組牌、電腦對手牌組（window.SDRules） */
(() => {
'use strict';
const CARDS = window.SD_CARDS;
const BY = Object.create(null); CARDS.forEach(c => { BY[c.id] = c; });
const COLLECT = CARDS.filter(c => c.type !== 'mentor');
const HEROES = {}; CARDS.filter(c => c.type === 'mentor').forEach(c => { HEROES[c.hero] = c; });
const FACS = ['chi', 'edu', 'dev', 'cur'];
const FAC_NAME = { chi: '文學院', edu: '哲思院', dev: '心理院', cur: '課程院', mentor: '導師' };
const RAR_NAME = ['普通', '稀有', '史詩', '傳說'];
const RAR_SHORT = ['N', 'R', 'SR', 'SSR'];
const DECK_SIZE = 30;

function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const count = (deck, id) => deck.reduce((n, x) => n + (x === id), 0);
function stats(deck) {
  const kinds = {}, types = { scholar: 0, souvenir: 0, furniture: 0 }, curve = [0, 0, 0, 0, 0, 0, 0, 0];
  deck.forEach(id => { const c = BY[id]; if (!c) return; kinds[id] = 1; types[c.type]++; curve[Math.min(7, c.cost)]++; });
  const ids = Object.keys(kinds);
  return { types, curve, legends: ids.filter(i => BY[i].rar === 3).length, epics: ids.filter(i => BY[i].rar === 2).length };
}
/* 能不能再加一張 id？回傳 null＝可以，否則回傳原因 */
function canAdd(deck, id, owned) {
  const c = BY[id]; if (!c || c.type === 'mentor') return '不能放進牌組';
  if (deck.length >= DECK_SIZE) return '牌組已滿 30 張';
  const n = count(deck, id);
  if (n >= (c.rar === 3 ? 1 : 2)) return c.rar === 3 ? '傳說卡同名只能 1 張' : '同名最多 2 張';
  if (owned != null && n >= owned(id)) return '你沒有更多這張卡';
  if (n === 0) {
    const s = stats(deck);
    if (c.rar === 3 && s.legends >= 2) return '傳說卡最多 2 種';
    if (c.rar === 2 && s.epics >= 4) return '史詩卡最多 4 種';
  }
  return null;
}
function validate(deck, owned) {
  const errs = [], s = stats(deck);
  if (deck.length !== DECK_SIZE) errs.push('需要剛好 30 張（目前 ' + deck.length + '）');
  const seen = {};
  deck.forEach(id => { seen[id] = (seen[id] || 0) + 1; });
  Object.keys(seen).forEach(id => {
    const c = BY[id]; if (!c) { errs.push('有不存在的卡'); return; }
    if (seen[id] > (c.rar === 3 ? 1 : 2)) errs.push(c.name + ' 超過同名上限');
    if (owned && seen[id] > owned(id)) errs.push('你沒有足夠的「' + c.name + '」');
  });
  if (s.legends > 2) errs.push('傳說卡最多 2 種');
  if (s.epics > 4) errs.push('史詩卡最多 4 種');
  return { ok: !errs.length, errors: errs, count: deck.length, stats: s };
}

/* 自動補滿。opts：fac（偏好學院，可不給＝全部）、owned(id)→張數（不給＝無限）、maxRar、rng、bias（稀有度偏好，正＝愛稀有）、pool */
const TCUR = [5, 6, 6, 5, 4, 4];            // 費用 0-1, 2, 3, 4, 5, 6+ 的目標張數
const TTYPE = { scholar: 18, souvenir: 7, furniture: 5 };
const bucket = c => c.cost <= 1 ? 0 : Math.min(5, c.cost - 1);
function autoFill(deck, opts) {
  opts = opts || {};
  const rng = opts.rng || Math.random, owned = opts.owned || null, maxRar = opts.maxRar == null ? 3 : opts.maxRar, bias = opts.bias || 0;
  const pool = (opts.pool || COLLECT).filter(c => c.rar <= maxRar && (!opts.fac || c.fac === opts.fac || c.fac2 === opts.fac));
  deck = deck.slice();
  const cur = [0, 0, 0, 0, 0, 0], ty = { scholar: 0, souvenir: 0, furniture: 0 };
  deck.forEach(id => { const c = BY[id]; cur[bucket(c)]++; ty[c.type]++; });
  let guard = 400;
  while (deck.length < DECK_SIZE && guard-- > 0) {
    let best = null, bs = -1e9;
    for (const c of pool) {
      if (canAdd(deck, c.id, owned)) continue;
      const nb = Math.max(0, TCUR[bucket(c)] - cur[bucket(c)]) / TCUR[bucket(c)];
      const nt = Math.max(0, TTYPE[c.type] - ty[c.type]) / TTYPE[c.type];
      const sc = nb * 2 + nt * 1.6 + c.rar * bias + (count(deck, c.id) === 1 ? .35 : 0) + rng() * 1.4;
      if (sc > bs) { bs = sc; best = c; }
    }
    if (!best) break;
    deck.push(best.id); cur[bucket(best)]++; ty[best.type]++;
  }
  return deck;
}
/* 入門牌組：N/R 為主＋1 張 SR 學者 */
function starterDeck(fac, rng) {
  rng = rng || Math.random;
  const srs = COLLECT.filter(c => c.type === 'scholar' && c.rar === 2 && (c.fac === fac || c.fac2 === fac) && c.cost >= 4 && c.cost <= 6);
  const first = srs.length ? [srs[Math.floor(rng() * srs.length)].id] : [];
  return autoFill(first, { fac, maxRar: 1, rng, bias: 0 }).slice(0, DECK_SIZE);
}
const HERO_OF = { chi: 'kai', edu: 'lin', dev: 'qing', cur: 'yu' };
/* 電腦對手牌組：依難度與學院自動組。level：'easy' | 'normal' | 'hard'（也接受 0/1/2、簡單/普通/困難）。回傳 {deck, hero} */
function buildAIDeck(fac, level, rng) {
  rng = rng || Math.random;
  if (!FACS.includes(fac)) fac = FACS[Math.floor(rng() * 4)];
  const L = { 0: 'easy', 1: 'normal', 2: 'hard', '簡單': 'easy', '普通': 'normal', '困難': 'hard' }[level] || level || 'normal';
  const cfg = { easy: { maxRar: 1, bias: -.2 }, normal: { maxRar: 2, bias: .05 }, hard: { maxRar: 3, bias: .22 } }[L] || { maxRar: 2, bias: .05 };
  const deck = autoFill([], { fac, maxRar: cfg.maxRar, bias: cfg.bias, rng });
  return { deck, hero: HERO_OF[fac] || 'lin', fac };
}
const INK_DECOMP = [5, 20, 80, 300], INK_CRAFT = [40, 100, 400, 1600];
window.SDRules = { BY, COLLECT, HEROES, FACS, FAC_NAME, RAR_NAME, RAR_SHORT, DECK_SIZE, INK_DECOMP, INK_CRAFT, HERO_OF, mulberry, count, stats, canAdd, validate, autoFill, starterDeck, buildAIDeck };
window.buildAIDeck = buildAIDeck;
})();
