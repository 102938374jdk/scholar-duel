/* 存檔與玩家狀態（window.SDStore）。localStorage 鍵：sduel-save
   v2：多了引導進度 guide、功能解鎖 unlock、保底計數 pity、新卡標籤 fresh。v1 存檔會自動升級（不會被清掉）。 */
(() => {
'use strict';
const R = window.SDRules, BY = R.BY;
const KEY = 'sduel-save';
const VER_ORDER = ['gold', 'full', 'holo', 'normal'];
const PITY = { holo: 10, ssr: 40 };
const DECK_NEED = 40;                         // 擁有幾張不同的卡才解鎖牌組
const subs = [];
let S = null;

const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
/* 新玩家：一張卡都沒有，從開場引導開始（新手包在引導步驟 1 送） */
function fresh() {
  S = { v: 2, coll: {}, decks: [], dust: 0, dups: 0, packs: 0, stats: { w: 0, l: 0 }, quiz: {}, holoProg: {}, pref: {}, daily: { date: today(), answered: 0, wins: 0, packsQ: 0 }, cur: 0, last: null, created: Date.now(),
    guide: { step: 0, starter: 0, tw: 0, skip: 0, sup: 0, deckg: 0 }, unlock: {}, seen: {}, pity: { holo: 0, ssr: 0 }, fresh: {}, opened: 0, set: {}, ms: {}, showcase: [], cosm: { back: '', frame: '', title: '' }, bounty: null };
  return S;
}
function normalize(s) {
  s.coll = s.coll || {}; s.decks = s.decks || []; s.quiz = s.quiz || {}; s.holoProg = s.holoProg || {}; s.pref = s.pref || {};
  s.stats = s.stats || { w: 0, l: 0 }; s.packs = s.packs | 0;
  /* 墨點 → 閃粉（1:1） */
  s.dust = (s.dust | 0) + (s.ink | 0); delete s.ink; s.dups |= 0;
  s.ms = s.ms || {}; s.showcase = (s.showcase || []).filter(id => BY[id]); s.cosm = s.cosm || { back: '', frame: '', title: '' };
  /* v1 → v2：視為已完成引導 0～2，原本能用的功能全部保持開啟 */
  if (!s.guide) {
    s.guide = { step: 6, starter: 1, tw: 14, skip: 0, legacy: 1, sup: 1, deckg: 1 };
    s.unlock = { packs: 1, dex: 1, battle: 1, supply: 1, deck: 1, ai1: 1, ai2: 1 };
    s.seen = { packs: 1, dex: 1, battle: 1, supply: 1, deck: 1, ai1: 1, ai2: 1 };
  }
  s.v = 2;
  s.unlock = s.unlock || {}; s.seen = s.seen || {}; s.fresh = s.fresh || {}; s.set = s.set || {};
  s.pity = s.pity || { holo: 0, ssr: 0 }; s.pity.holo |= 0; s.pity.ssr |= 0; s.opened |= 0;
  s.guide.step |= 0; s.guide.tw |= 0; s.guide.sup |= 0; s.guide.deckg |= 0;
  const t = today();
  if (!s.daily || s.daily.date !== t) s.daily = { date: t, answered: 0, wins: 0, packsQ: 0 };
  s.daily.wins |= 0; s.daily.packsQ |= 0; s.daily.answered |= 0;
  Object.keys(s.coll).forEach(id => { if (!BY[id]) delete s.coll[id]; });
  if (!s.bounty || s.bounty.date !== t) s.bounty = genBounty(t);
  Object.keys(s.fresh).forEach(id => { if (!BY[id]) delete s.fresh[id]; });
  s.decks.forEach(d => { d.cards = (d.cards || []).filter(id => BY[id]); if (!R.HEROES[d.hero]) d.hero = 'lin'; });
  if (s.cur >= s.decks.length) s.cur = 0;
  return s;
}
function load() {
  try { const t = localStorage.getItem(KEY); if (t) { S = normalize(JSON.parse(t)); persist(); return S; } } catch (e) { /* 壞檔：重新開始 */ }
  fresh(); persist(); return S;
}
function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { return false; } }
function commit() { persist(); subs.forEach(f => { try { f(S); } catch (e) { console.error(e); } }); }
const get = () => S || load();
const subscribe = f => { subs.push(f); return () => { const i = subs.indexOf(f); if (i >= 0) subs.splice(i, 1); }; };

/* ----- 收藏 ----- */
const owned = id => { if (BY[id] && BY[id].type === 'mentor') return 1; const e = get().coll[id]; return e ? e.n : 0; };
function hasVer(id, v) {
  const e = get().coll[id]; if (!e || e.n < 1) return false;
  if (v === 'normal') return true;
  if (v === 'gold') return BY[id].rar === 3 && !!(e.gold || e.holo);
  return !!e[v];
}
const versions = id => ['normal', 'holo', 'full', 'gold'].filter(v => (v !== 'holo' || BY[id].rar !== 3) && (v !== 'gold' || BY[id].rar === 3));
function bestVer(id) {
  const p = get().pref[id]; if (p && hasVer(id, p)) return p;
  return VER_ORDER.find(v => hasVer(id, v)) || 'normal';
}
function setPref(id, v) { get().pref[id] = v; commit(); }
/* 圖鑑統計：{have, total, shiny}（導師不算） */
function dexStat(list) {
  const s = get(); let have = 0, shiny = 0;
  (list || R.COLLECT).forEach(c => { const e = s.coll[c.id]; if (e && e.n > 0) { have++; if (e.holo || e.full || e.gold) shiny++; } });
  return { have, total: (list || R.COLLECT).length, shiny };
}
/* 加 1 張。ver：'normal'|'holo'|'full'|'gold'。傳說的閃卡＝金箔。
   牌組用不到的重複卡自動化成閃粉：同名上限 2 張（傳說 1 張）；重複的閃版也換閃粉（閃卡 ×3）。回傳 {isNew, ink（＝這次得到的閃粉）} */
function addCard(id, ver) {
  const s = get(), c = BY[id];
  if (ver === 'holo' && c.rar === 3) ver = 'gold';
  const e = s.coll[id] || (s.coll[id] = { n: 0, holo: 0, full: 0, gold: 0 });
  const isNew = e.n === 0, cap = c.rar === 3 ? 1 : 2;
  const value = R.INK_DECOMP[c.rar] * (ver !== 'normal' ? 3 : 1);
  const newFlag = ver !== 'normal' && !e[ver];
  let dust = 0;
  if (e.n < cap) { e.n++; if (newFlag) e[ver] = 1; }
  else if (newFlag) e[ver] = 1;
  else dust = value;
  if (isNew) s.fresh[id] = 1;
  if (dust) { s.dust += dust; s.dups++; }
  if (c.type === 'scholar' && (s.holoProg[id] || 0) >= 5) e[c.rar === 3 ? 'gold' : 'holo'] = 1;
  return { isNew, ink: dust };
}
function rarityRoll(slotRare, rng) {
  const r = rng();
  if (slotRare) return r < .05 ? 3 : r < .25 ? 2 : 1;
  return r < .01 ? 2 : r < .23 ? 1 : 0;
}
const byRar = [0, 1, 2, 3].map(r => R.COLLECT.filter(c => c.rar === r));
/* 新手包：固定 5 張（四學院都有）、最後一張保證是閃卡 */
function starterCards() {
  const want = ['s_taoyuanming', 's_montessori', 'f_tea', 's_kohler', 's_adler'];
  const out = want.filter(id => BY[id] && BY[id].type !== 'mentor');
  for (const c of R.COLLECT) { if (out.length >= 5) break; if (!out.includes(c.id) && c.rar <= 1) out.push(c.id); }
  return out.slice(0, 5).map((id, i) => ({ id, ver: i === 4 ? 'holo' : 'normal' }));
}
const P_HOLO = 1 / 20, P_FULL = 1 / 150;       // 每張卡的閃卡率、全圖閃率
/* 擲一包（不碰存檔）。p＝保底計數（會被修改）；mods.holoFac＝今日閃卡率 ×2 的學院 */
function rollPack(p, rng, mods) {
  p.holo++; p.ssr++;
  const roll = [];
  for (let i = 0; i < 5; i++) {
    const rar = rarityRoll(i === 4, rng), arr = byRar[rar], c = arr[Math.floor(rng() * arr.length)];
    const mul = mods && mods.holoFac === c.fac ? 2 : 1, r = rng();
    roll.push({ id: c.id, ver: r < P_FULL ? 'full' : r < P_FULL + P_HOLO * mul ? 'holo' : 'normal' });
  }
  if (p.ssr >= PITY.ssr && !roll.some(x => BY[x.id].rar === 3)) { const arr = byRar[3]; roll[4] = { id: arr[Math.floor(rng() * arr.length)].id, ver: roll[4].ver, pity: 'ssr' }; }
  if (p.holo >= PITY.holo && !roll.some(x => x.ver !== 'normal')) { roll[4].ver = 'holo'; roll[4].pity = roll[4].pity || 'holo'; }
  if (roll.some(x => x.ver !== 'normal')) p.holo = 0;
  if (roll.some(x => BY[x.id].rar === 3)) p.ssr = 0;
  return roll;
}
/* 開一包。保底：連續 10 包沒閃卡 → 這包必出閃卡；連續 40 包沒傳說 → 這包必出傳說。新手包不算保底。 */
function openPack(rng) {
  rng = rng || Math.random;
  const s = get(); if (s.packs < 1) return null;
  s.packs--; s.opened++;
  let roll, starter = false;
  if (!s.guide.starter) { s.guide.starter = 1; starter = true; roll = starterCards(); }
  else roll = rollPack(s.pity, rng, todayMods());
  const out = roll.map(x => {
    const ver = x.ver === 'holo' && BY[x.id].rar === 3 ? 'gold' : x.ver;
    const a = addCard(x.id, ver);
    return { id: x.id, ver, isNew: a.isNew, ink: a.ink, pity: x.pity || '' };
  });
  if (!starter) {
    bev('open', null, 1);
    out.forEach(r => { const c = BY[r.id]; if (r.ver !== 'normal') { bev('shiny', null, 1); bev('foilrate', c.fac, 1); } if (c.rar >= 2) bev('epic', c.fac, 1); });
  }
  /* 稀有的放到最後翻 */
  const w = x => BY[x.id].rar * 2 + (x.ver !== 'normal' ? 3 : 0) + (x.ver === 'full' ? 2 : 0);
  out.sort((a, b) => w(a) - w(b));
  out.starter = starter;
  commit();
  return out;
}
/* 模擬 n 包（不動存檔），回報閃卡與保底統計 */
function simPacks(n, seed) {
  const rng = R.mulberry(seed || 7), p = { holo: 0, ssr: 0 };
  const o = { packs: n, shinyCards: 0, shinyPacks: 0, full: 0, legend: 0, pityHolo: 0, pitySsr: 0, gapMax: 0 };
  let gap = 0;
  for (let i = 0; i < n; i++) {
    const roll = rollPack(p, rng, null), sh = roll.filter(x => x.ver !== 'normal').length;
    o.shinyCards += sh; o.full += roll.filter(x => x.ver === 'full').length; o.legend += roll.filter(x => BY[x.id].rar === 3).length;
    if (sh) { o.shinyPacks++; gap = 0; } else { gap++; o.gapMax = Math.max(o.gapMax, gap); }
    if (roll.some(x => x.pity === 'holo')) o.pityHolo++;
    if (roll.some(x => x.pity === 'ssr')) o.pitySsr++;
  }
  o.packsPerShiny = +(n / o.shinyCards).toFixed(2); o.packsPerShinyPack = +(n / o.shinyPacks).toFixed(2);
  return o;
}
/* 保底還差幾包 */
const pityLeft = () => { const p = get().pity; return { holo: Math.max(1, PITY.holo - p.holo), ssr: Math.max(1, PITY.ssr - p.ssr), holoN: Math.min(PITY.holo - 1, p.holo), ssrN: Math.min(PITY.ssr - 1, p.ssr) }; };
function decompose(id, k) {
  const s = get(), e = s.coll[id]; if (!e) return 0;
  k = Math.min(k, e.n); if (k <= 0) return 0;
  e.n -= k; const ink = k * R.INK_DECOMP[BY[id].rar]; s.dust += ink;
  if (e.n === 0) { e.holo = e.full = e.gold = 0; }
  s.decks.forEach(d => { let over = R.count(d.cards, id) - e.n; while (over-- > 0) d.cards.splice(d.cards.lastIndexOf(id), 1); });
  commit(); return ink;
}
const spare = id => Math.max(0, owned(id) - 2);                   // 保留 2 張（一般牌組上限）
function decomposeAllSpare() {
  let total = 0, n = 0; Object.keys(get().coll).forEach(id => { const k = spare(id); if (k) { total += decompose(id, k); n += k; } });
  return { ink: total, n };
}
function craft(id) {
  const s = get(), c = BY[id], cost = R.INK_CRAFT[c.rar];
  if (s.dust < cost) return false;
  s.dust -= cost; addCard(id, 'normal'); commit(); return true;
}
/* 新卡標籤：看過就清掉 */
function seenCards(ids) { const s = get(); let ch = false; ids.forEach(id => { if (s.fresh[id]) { delete s.fresh[id]; ch = true; } }); if (ch) commit(); }

/* ----- 引導與解鎖 ----- */
const unlocked = k => !!get().unlock[k];
/* 依目前進度補上該開的功能；回傳「剛解鎖、還沒跳過彈窗」的清單 */
function syncUnlocks() {
  const s = get(), g = s.guide, u = s.unlock, add = [];
  const on = k => { if (!u[k]) { u[k] = 1; add.push(k); } };
  if (g.step >= 1) on('packs');
  if (g.step >= 2) on('dex');
  if (g.step >= 3) on('battle');
  if (g.step >= 6) on('supply');
  if (g.step >= 6 && dexStat().have >= DECK_NEED) on('deck');
  if (s.stats.w >= 3 && g.step >= 6) on('ai1');
  if (s.stats.w >= 10 && g.step >= 6) on('ai2');
  if (g.step >= 6 && s.dups >= 3) on('foil');
  if (g.step >= 6 && dexStat().have / R.COLLECT.length >= .05) on('showcase');
  if (add.length) commit();
  return Object.keys(u).filter(k => !s.seen[k]);
}
function markSeen(k) { get().seen[k] = 1; commit(); }
function setStep(n) { get().guide.step = n; commit(); }
/* 教學對戰 n（1～3）打贏：第一次給 1 包，並推進引導 */
function tutorialWin(n) {
  const s = get(), g = s.guide, bit = 1 << n; let pack = 0;
  if (!(g.tw & bit)) { g.tw |= bit; s.packs++; pack = 1; }
  if (g.step === n + 2) g.step = n + 3;
  commit(); return pack;
}
function skipGuide() { const g = get().guide; g.skip = 1; if (g.step < 6) g.step = 6; commit(); }
function replayGuide() { const g = get().guide; g.skip = 0; g.replay = 1; g.step = 0; delete g.legacy; g.sup = 0; g.deckg = 0; commit(); }

/* ----- 閃粉上箔 ----- */
const FOIL = [60, 150, 500, 1500];             // 普通→閃卡（傳說＝金箔）；閃卡→全圖閃 ×3
function foilInfo(id) {
  const c = BY[id]; if (!c || c.type === 'mentor' || owned(id) < 1) return null;
  const first = c.rar === 3 ? 'gold' : 'holo';
  if (!hasVer(id, first)) return { to: first, cost: FOIL[c.rar] };
  if (!hasVer(id, 'full')) return { to: 'full', cost: FOIL[c.rar] * 3 };
  return null;
}
function foil(id) {
  const f = foilInfo(id); if (!f) return { ok: false, why: '這張已經是最高版本了' };
  const s = get(); if (s.dust < f.cost) return { ok: false, why: '閃粉不夠，還差 ' + (f.cost - s.dust) };
  s.dust -= f.cost; s.coll[id][f.to] = 1; s.pref[id] = f.to; commit(); return { ok: true, to: f.to, cost: f.cost };
}

/* ----- 每日懸賞（每天換 3 個，種子＝日期） ----- */
const FACN = R.FAC_NAME;
function hashStr(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function genBounty(date) {
  const rng = R.mulberry(hashStr(date)), pick = a => a[Math.floor(rng() * a.length)];
  const f = () => pick(R.FACS);
  const T = {
    foilrate: () => ({ t: 'foilrate', fac: f(), goal: 1, rw: { k: 'dust', n: 80 } }),
    epic: () => ({ t: 'epic', fac: f(), goal: 1, rw: { k: 'pack', n: 1 } }),
    win: () => ({ t: 'win', goal: 2, rw: { k: 'pack', n: 1 } }),
    quiz: () => ({ t: 'quiz', goal: 10, rw: { k: 'dust', n: 100 } }),
    open: () => ({ t: 'open', goal: 3, rw: { k: 'dust', n: 60 } }),
    shiny: () => ({ t: 'shiny', goal: 1, rw: { k: 'pack', n: 1 } })
  };
  const keys = Object.keys(T).sort(() => rng() - .5).slice(0, 3);
  return { date, list: keys.map(k => Object.assign(T[k](), { prog: 0, claimed: 0 })) };
}
function ensureBounty() { const s = get(), t = today(); if (!s.bounty || s.bounty.date !== t) { s.bounty = genBounty(t); commit(); } return s.bounty; }
function bev(t, fac, n) {
  const b = get().bounty; if (!b) return;
  b.list.forEach(x => { if (x.t === t && (!x.fac || x.fac === fac)) x.prog = Math.min(x.goal, x.prog + (n || 1)); });
}
const todayMods = () => { const b = ensureBounty(), x = b.list.find(y => y.t === 'foilrate'); return x ? { holoFac: x.fac } : null; };
const bountyReady = () => ensureBounty().list.filter(x => x.prog >= x.goal && !x.claimed).length;
function claimBounty(i) {
  const s = get(), x = ensureBounty().list[i]; if (!x || x.claimed || x.prog < x.goal) return null;
  x.claimed = 1; if (x.rw.k === 'pack') s.packs += x.rw.n; else s.dust += x.rw.n; commit(); return x.rw;
}
function bountyText(x) {
  return { foilrate: `今日${FACN[x.fac] || ''}閃卡率 ×2：開出 1 張${FACN[x.fac] || ''}閃卡`, epic: `收集任一張${FACN[x.fac] || ''}史詩以上的卡`, win: '贏 2 場對戰', quiz: '補給站答對 10 題', open: '開 3 包卡包', shiny: '開出 1 張閃卡' }[x.t];
}

/* ----- 學院里程碑：10／25／50／75／100% ----- */
const MS = [10, 25, 50, 75, 100];
const COSM = {
  back: { chi: '朱紅卷軸', edu: '靛藍星空', dev: '青綠新芽', cur: '金黃方格' },
  frame: { chi: '朱砂框', edu: '靛青框', dev: '翠綠框', cur: '金箔框' },
  title: { chi: ['文壇新秀', '文學大家'], edu: ['思辨學徒', '哲思宗師'], dev: ['成長見證者', '心理智者'], cur: ['課程設計師', '課程總監'] }
};
const MSR = { 10: { k: 'back', t: '卡背' }, 25: { k: 'frame', t: '頭像框' }, 50: { k: 'title', n: 0, t: '稱號' }, 75: { k: 'slot', t: '展示櫃 +1 格' }, 100: { k: 'title', n: 1, t: '滿冊稱號' } };
const facCards = f => R.COLLECT.filter(c => c.fac === f && c.type !== 'furniture');
const msPct = f => { const st = dexStat(facCards(f)); return st.have / st.total * 100; };
function msName(f, m) { const r = MSR[m]; return r.k === 'back' ? '卡背「' + COSM.back[f] + '」' : r.k === 'frame' ? '頭像框「' + COSM.frame[f] + '」' : r.k === 'title' ? '稱號「' + COSM.title[f][r.n] + '」' : '展示櫃 +1 格'; }
/* 補發達成的里程碑；回傳這次剛達成的 [{fac, m, text}] */
function syncMilestones() {
  const s = get(), out = [];
  R.FACS.forEach(f => { const p = msPct(f); MS.forEach(m => { if (p >= m && !s.ms[f + m]) { s.ms[f + m] = 1; out.push({ fac: f, m, text: msName(f, m) }); } }); });
  if (out.length) commit(); return out;
}
/* 已解鎖的卡背／頭像框／稱號：[{id, name, from}] */
function cosmetics(kind) {
  const s = get(), out = [];
  R.FACS.forEach(f => {
    if (kind === 'back' && s.ms[f + 10]) out.push({ id: f, name: COSM.back[f], from: f });
    if (kind === 'frame' && s.ms[f + 25]) out.push({ id: f, name: COSM.frame[f], from: f });
    if (kind === 'title') { if (s.ms[f + 50]) out.push({ id: f + ':0', name: COSM.title[f][0], from: f }); if (s.ms[f + 100]) out.push({ id: f + ':1', name: COSM.title[f][1], from: f }); }
  });
  return out;
}
function setCosm(kind, id) { get().cosm[kind] = id || ''; commit(); }
const titleName = () => { const t = get().cosm.title; if (!t) return ''; const [f, n] = t.split(':'); return COSM.title[f] ? COSM.title[f][+n] : ''; };
/* 展示櫃：容量 3 起跳，每個學院 75% +1（最多 5） */
const showcaseCap = () => Math.min(5, 3 + R.FACS.filter(f => get().ms[f + 75]).length);
function toggleShowcase(id) {
  const s = get(), i = s.showcase.indexOf(id);
  if (i >= 0) s.showcase.splice(i, 1);
  else { if (s.showcase.length >= showcaseCap()) s.showcase.shift(); s.showcase.push(id); }
  commit(); return i < 0;
}

/* ----- 題庫與學習 ----- */
let qIndex = null;
function qMap() {
  if (qIndex) return qIndex;
  const scholars = R.COLLECT.filter(c => c.type === 'scholar'), bySec = {};
  scholars.forEach(c => c.secs.forEach(sc => (bySec[sc] || (bySec[sc] = [])).push(c.id)));
  qIndex = {};
  (window.SD_QUIZ || []).forEach(q => {
    const set = new Set(); q.secs.forEach(sc => (bySec[sc] || []).forEach(i => set.add(i)));
    if (!set.size) { const txt = q.q + q.opts.join('') + q.exp; scholars.forEach(c => { if (c.name.length >= 2 && txt.includes(c.name)) set.add(c.id); }); }
    qIndex[q.id] = [...set];
  });
  return qIndex;
}
/* 某學者的相關題 */
function quizFor(card) {
  const m = qMap(); return (window.SD_QUIZ || []).filter(q => (m[q.id] || []).includes(card.id));
}
/* 答題紀錄。opts.supply＝在補給站答的（算今日進度與卡包）。回傳 {packs:新得卡包, unlocked:[卡名]} */
function recordQuiz(qid, ok, opts) {
  const s = get(), q = s.quiz[qid] || (s.quiz[qid] = { ok: 0, ng: 0, last: 0 });
  q[ok ? 'ok' : 'ng']++; q.last = Date.now();
  const res = { packs: 0, unlocked: [] };
  if (ok) {
    (qMap()[qid] || []).forEach(id => {
      const n = (s.holoProg[id] = (s.holoProg[id] || 0) + 1);
      if (n === 5) {
        const e = s.coll[id];
        if (e && e.n > 0) { e[BY[id].rar === 3 ? 'gold' : 'holo'] = 1; res.unlocked.push(BY[id].name); }
      }
    });
    if (opts && opts.supply) {
      const d = s.daily; d.answered++;
      bev('quiz', null, 1);
      if (d.answered % 5 === 0 && d.packsQ < 10) { d.packsQ++; s.packs++; res.packs = 1; }
    }
  }
  commit(); return res;
}
function reward(win) {
  const s = get(), d = s.daily; s.stats[win ? 'w' : 'l']++;
  let pack = 0; if (win && d.wins < 3) { d.wins++; s.packs++; pack = 1; }
  if (win) bev('win', null, 1);
  commit(); return pack;
}
/* ----- 牌組 ----- */
function saveDeck(i, deck) { const s = get(); if (i == null || i < 0) { s.decks.push(deck); i = s.decks.length - 1; } else s.decks[i] = deck; s.cur = i; commit(); return i; }
function deleteDeck(i) { const s = get(); s.decks.splice(i, 1); if (s.cur >= s.decks.length) s.cur = Math.max(0, s.decks.length - 1); commit(); }
/* ----- 匯出匯入 ----- */
const exportText = () => JSON.stringify(get());
function importText(t) {
  let o; try { o = JSON.parse(t); } catch (e) { return '不是有效的存檔文字'; }
  if (!o || (o.v !== 1 && o.v !== 2) || typeof o.coll !== 'object' || !Array.isArray(o.decks)) return '存檔格式不符';
  if (o.v === 1) { delete o.guide; delete o.unlock; }
  S = normalize(o); commit(); return '';
}
function reset() { fresh(); commit(); }
load();
window.SDStore = { get, commit, subscribe, today, owned, hasVer, versions, bestVer, setPref, dexStat, addCard, openPack, pityLeft, PITY, DECK_NEED, simPacks, foilInfo, foil, FOIL, ensureBounty, claimBounty, bountyReady, bountyText, MS, MSR, COSM, msPct, msName, syncMilestones, cosmetics, setCosm, titleName, showcaseCap, toggleShowcase, facCards, decompose, spare, decomposeAllSpare, craft, seenCards,
  unlocked, syncUnlocks, markSeen, setStep, tutorialWin, skipGuide, replayGuide, quizFor, recordQuiz, reward, saveDeck, deleteDeck, exportText, importText, reset, VER_ORDER };
})();
