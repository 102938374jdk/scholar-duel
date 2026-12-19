/* 存檔與玩家狀態（window.SDStore）。localStorage 鍵：sduel-save */
(() => {
'use strict';
const R = window.SDRules, BY = R.BY;
const KEY = 'sduel-save';
const VER_ORDER = ['gold', 'full', 'holo', 'normal'];
const subs = [];
let S = null;

const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
function fresh() {
  const s = { v: 1, coll: {}, decks: [], ink: 0, packs: 3, stats: { w: 0, l: 0 }, quiz: {}, holoProg: {}, pref: {}, daily: { date: today(), answered: 0, wins: 0, packsQ: 0 }, cur: 0, last: null, created: Date.now() };
  S = s;
  const heroes = { chi: 'kai', edu: 'lin', dev: 'qing', cur: 'yu' };
  R.FACS.forEach(f => {
    const deck = R.starterDeck(f);
    deck.forEach(id => { const e = s.coll[id] || (s.coll[id] = { n: 0, holo: 0, full: 0, gold: 0 }); e.n++; });
    s.decks.push({ name: R.FAC_NAME[f] + '入門牌組', hero: heroes[f], cards: deck });
  });
  return s;
}
function normalize(s) {
  s.coll = s.coll || {}; s.decks = s.decks || []; s.quiz = s.quiz || {}; s.holoProg = s.holoProg || {}; s.pref = s.pref || {};
  s.stats = s.stats || { w: 0, l: 0 }; s.ink = s.ink | 0; s.packs = s.packs | 0;
  const t = today();
  if (!s.daily || s.daily.date !== t) s.daily = { date: t, answered: 0, wins: 0, packsQ: 0 };
  s.daily.wins |= 0; s.daily.packsQ |= 0; s.daily.answered |= 0;
  Object.keys(s.coll).forEach(id => { if (!BY[id]) delete s.coll[id]; });
  s.decks.forEach(d => { d.cards = (d.cards || []).filter(id => BY[id]); if (!R.HEROES[d.hero]) d.hero = 'lin'; });
  if (s.cur >= s.decks.length) s.cur = 0;
  return s;
}
function load() {
  try { const t = localStorage.getItem(KEY); if (t) { S = normalize(JSON.parse(t)); return S; } } catch (e) { /* 壞檔：重新開始 */ }
  fresh(); persist(); return S;
}
function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { return false; } }
function commit() { persist(); subs.forEach(f => { try { f(S); } catch (e) { console.error(e); } }); }
const get = () => S || load();
const subscribe = f => { subs.push(f); return () => { const i = subs.indexOf(f); if (i >= 0) subs.splice(i, 1); }; };

/* ----- 收藏 ----- */
const owned = id => { if (BY[id] && BY[id].type === 'mentor') return 1; const e = get().coll[id]; return e ? e.n : 0; };
function hasVer(id, v) {
  const e = get().coll[id]; if (!e || e.n < 1) return v === 'normal' ? false : false;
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
/* 加 1 張。ver：'normal'|'holo'|'full'|'gold'。傳說的閃卡＝金箔。回傳 {isNew, ink}（版本重複就轉成墨點 ×3） */
function addCard(id, ver) {
  const s = get(), c = BY[id];
  if (ver === 'holo' && c.rar === 3) ver = 'gold';
  const e = s.coll[id] || (s.coll[id] = { n: 0, holo: 0, full: 0, gold: 0 });
  const isNew = e.n === 0; e.n++;
  let ink = 0;
  if (ver !== 'normal') { if (e[ver]) { ink = R.INK_DECOMP[c.rar] * 3; s.ink += ink; } else e[ver] = 1; }
  if (c.type === 'scholar' && (s.holoProg[id] || 0) >= 5) e[c.rar === 3 ? 'gold' : 'holo'] = 1;
  return { isNew, ink };
}
function rarityRoll(slotRare, rng) {
  const r = rng();
  if (slotRare) return r < .05 ? 3 : r < .25 ? 2 : 1;
  return r < .01 ? 2 : r < .23 ? 1 : 0;
}
const byRar = [0, 1, 2, 3].map(r => R.COLLECT.filter(c => c.rar === r));
function openPack(rng) {
  rng = rng || Math.random;
  const s = get(); if (s.packs < 1) return null;
  s.packs--;
  const out = [];
  for (let i = 0; i < 5; i++) {
    const rar = rarityRoll(i === 4, rng), arr = byRar[rar], c = arr[Math.floor(rng() * arr.length)];
    const r = rng(), ver = r < 1 / 60 ? 'full' : r < 1 / 60 + 1 / 8 ? (c.rar === 3 ? 'gold' : 'holo') : 'normal';
    const a = addCard(c.id, ver);
    out.push({ id: c.id, ver, isNew: a.isNew, ink: a.ink });
  }
  /* 稀有的放到最後翻 */
  out.sort((a, b) => BY[a.id].rar - BY[b.id].rar || (a.ver !== 'normal') - (b.ver !== 'normal'));
  commit();
  return out;
}
function decompose(id, k) {
  const s = get(), e = s.coll[id]; if (!e) return 0;
  k = Math.min(k, e.n); if (k <= 0) return 0;
  e.n -= k; const ink = k * R.INK_DECOMP[BY[id].rar]; s.ink += ink;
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
  if (s.ink < cost) return false;
  s.ink -= cost; addCard(id, 'normal'); commit(); return true;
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
      if (d.answered % 5 === 0 && d.packsQ < 10) { d.packsQ++; s.packs++; res.packs = 1; }
    }
  }
  commit(); return res;
}
function reward(win) {
  const s = get(), d = s.daily; s.stats[win ? 'w' : 'l']++;
  let pack = 0; if (win && d.wins < 3) { d.wins++; s.packs++; pack = 1; }
  commit(); return pack;
}
/* ----- 牌組 ----- */
function saveDeck(i, deck) { const s = get(); if (i == null || i < 0) { s.decks.push(deck); i = s.decks.length - 1; } else s.decks[i] = deck; s.cur = i; commit(); return i; }
function deleteDeck(i) { const s = get(); s.decks.splice(i, 1); if (s.cur >= s.decks.length) s.cur = Math.max(0, s.decks.length - 1); commit(); }
/* ----- 匯出匯入 ----- */
const exportText = () => JSON.stringify(get());
function importText(t) {
  let o; try { o = JSON.parse(t); } catch (e) { return '不是有效的存檔文字'; }
  if (!o || o.v !== 1 || typeof o.coll !== 'object' || !Array.isArray(o.decks)) return '存檔格式不符';
  S = normalize(o); commit(); return '';
}
function reset() { fresh(); commit(); }
load();
window.SDStore = { get, commit, subscribe, today, owned, hasVer, versions, bestVer, setPref, addCard, openPack, decompose, spare, decomposeAllSpare, craft, quizFor, recordQuiz, reward, saveDeck, deleteDeck, exportText, importText, reset, VER_ORDER };
})();
