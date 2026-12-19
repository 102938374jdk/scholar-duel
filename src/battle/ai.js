/* 電腦對手：easy 隨機偏出牌／normal 同 sim.py 貪心／hard 普通＋一步模擬。
   用法：SDAI.next(state, level) 回傳下一個行動（交給 SDEngine.act）；SDAI.playTurn 一次打完整回合。 */
(function (root) {
'use strict';
const E = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./engine.js') : root.SDEngine;
const memos = new WeakMap();
function memo(st) {
  let m = memos.get(st);
  if (!m || m.turn !== st.turn) { m = { turn: st.turn, stage: 0, n: 0, tea: false, k: 0 }; memos.set(st, m); }
  return m;
}
const rr = (st) => E.rnd(st);

/* ----- 是否值得出（同 sim.useful） ----- */
function useful(st, i, c) {
  const P = st.p[i];
  if (c.type === 'scholar') return P.board.length < E.BOARD;
  if (c.tea) return false;
  if (c.type === 'furniture') return true;
  const ops = [].concat(...c.eff.filter(e => e.on === 'play').map(e => e.ops));
  const k = ops[0].op;
  if (k === 'buff' || k === 'shield') return P.board.length > 0;
  if (k === 'stun') return st.p[1 - i].board.length > 0;
  if (k === 'heal' && ops.length === 1) return P.hp <= E.HOME_HP - ops[0].n + 1;
  if (k === 'summon') return P.board.length < E.BOARD;
  if (k === 'dmg' && ops[0].t === 'all') return st.p[1 - i].board.length >= 2;
  return true;
}
function combos(arr, r) {
  const out = [];
  (function rec(s, cur) { if (cur.length === r) { out.push(cur.slice()); return; } for (let k = s; k < arr.length; k++) { cur.push(arr[k]); rec(k + 1, cur); cur.pop(); } })(0, []);
  return out;
}
const playAct = (P, c, target) => ({ type: 'play', handIdx: P.hand.indexOf(c), target });

/* ----- 出牌階段（普通） ----- */
function mainNormal(st, m) {
  const i = st.cur, P = st.p[i];
  if (!m.tea) { m.tea = true; const t = P.hand.find(c => c.tea); if (t) return playAct(P, t); }
  if (m.n >= 12) { m.stage = 1; return null; }
  const cand = P.hand.filter(c => c.cost <= P.mana && useful(st, i, c));
  if (!cand.length) {
    const tea = P.hand.find(c => c.tea);
    if (tea && P.hand.some(c => c.cost === P.mana + 1 && useful(st, i, c))) { m.n++; return playAct(P, tea); }
    m.stage = 1; return null;
  }
  let best = null, bv = -1;
  for (let r = 1; r <= Math.min(4, cand.length); r++) for (const comb of combos(cand, r)) {
    const tc = comb.reduce((s, c) => s + c.cost, 0); if (tc > P.mana) continue;
    const v = tc * 10 + comb.reduce((s, c) => s + c.rar, 0);
    if (v > bv) { bv = v; best = comb; }
  }
  const order = best.slice().sort((a, b) => ((a.type !== 'scholar') - (b.type !== 'scholar')) || (a.cost - b.cost));
  m.n++; return playAct(P, order[0]);
}
function heroNormal(st, m) {
  m.stage = 2;
  if (E.heroOk(st, st.cur, true)) return { type: 'hero' };
  return null;
}
function attackNormal(st, m) {
  const i = st.cur, P = st.p[i], En = st.p[1 - i];
  if (En.hp <= 0 || P.hp <= 0) { m.stage = 3; return null; }
  for (const u of P.board) {
    if (!E.canAttack(st, i, u)) continue;
    const a = E.effAtk(st, i, u);
    const taunts = En.board.filter(v => v.kw.has('taunt'));
    let tg = null;
    if (taunts.length) tg = taunts.reduce((b, v) => (v.hp < b.hp ? v : b));
    else {
      const lethal = P.board.reduce((s, v) => s + (!v.sick && v.stun === 0 ? E.effAtk(st, i, v) * (v.kw.has('windfury') ? 2 : 1) : 0), 0);
      if (lethal < En.hp) {
        const good = En.board.filter(v => {
          const va = E.effAtk(st, 1 - i, v);
          const kills = v.hp <= a && !v.shield, survive = u.hp > va || u.shield;
          return kills && (survive || va + v.hp >= a + u.hp);
        });
        const threat = En.board.reduce((s, v) => s + E.effAtk(st, 1 - i, v), 0);
        if (good.length && (P.hp <= 15 || threat >= 4 || rr(st) < 0.5))
          tg = good.reduce((b, v) => (E.effAtk(st, 1 - i, v) + v.hp > E.effAtk(st, 1 - i, b) + b.hp ? v : b));
      }
    }
    return { type: 'attack', from: u.uid, to: tg ? { kind: 'unit', uid: tg.uid } : { kind: 'hero' } };
  }
  m.stage = 3; return null;
}

/* ----- 困難：一步模擬 ----- */
function score(st, me) {
  if (st.over) return st.win === me ? 1e4 : -1e4;
  const P = st.p[me], En = st.p[1 - me];
  return E.value(st, me) - E.value(st, 1 - me) + P.furn.length * 3 + P.board.filter(u => u.kw.has('taunt')).length * 1 - (En.hp <= 6 ? 0 : 0);
}
function trial(st, a) { const c = E.clone(st); try { E.act(c, a); } catch (e) { return null; } return c; }
function mainHard(st, m) {
  const i = st.cur, P = st.p[i];
  if (!m.tea) { m.tea = true; const t = P.hand.find(c => c.tea); if (t) return playAct(P, t); }
  if (m.n >= 12) { m.stage = 1; return null; }
  const opts = [];
  const seen = new Set();
  for (const c of P.hand) {
    if (c.cost > P.mana || c.tea || !useful(st, i, c) || seen.has(c)) continue;
    seen.add(c);
    const need = E.cardNeed(st, i, c); const tl = need ? E.targetList(st, i, need, c) : [null];
    for (const t of (tl.length ? tl : [null])) opts.push({ a: playAct(P, c, t || undefined), cost: c.cost });
  }
  const tea = P.hand.find(c => c.tea);
  if (!opts.length) {
    if (tea && P.hand.some(c => c.cost === P.mana + 1 && useful(st, i, c))) { m.n++; return playAct(P, tea); }
    m.stage = 1; return null;
  }
  let best = null, bs = -Infinity;
  for (const o of opts) { const c = trial(st, o.a); if (!c) continue; const s = score(c, i) + o.cost * 2.5; if (s > bs) { bs = s; best = o; } }
  if (!best) { m.stage = 1; return null; }
  m.n++; return best.a;
}
function heroHard(st, m) {
  m.stage = 2; const i = st.cur;
  if (!E.heroOk(st, i, true)) return null;
  const hn = E.legal(st).find(a => a.type === 'hero');
  if (!hn) return null;
  if (!hn.targets || !hn.targets.length) return { type: 'hero' };
  let best = null, bs = -Infinity;
  for (const t of hn.targets) { const c = trial(st, { type: 'hero', target: t }); if (!c) continue; const s = score(c, i); if (s > bs) { bs = s; best = t; } }
  return { type: 'hero', target: best || undefined };
}
function attackHard(st, m) {
  const i = st.cur, P = st.p[i];
  if (st.p[1 - i].hp <= 0 || P.hp <= 0) { m.stage = 3; return null; }
  const base = score(st, i);
  let best = null, bs = -Infinity;
  for (const u of P.board) {
    if (!E.canAttack(st, i, u)) continue;
    for (const t of E.attackTargets(st, i, u)) {
      const a = { type: 'attack', from: u.uid, to: t };
      const c = trial(st, a); if (!c) continue;
      const s = score(c, i); if (s > bs) { bs = s; best = a; }
    }
  }
  if (!best || bs < base - 4) { m.stage = 3; return null; }
  return best;
}

/* ----- 簡單：隨機合法行動、偏出牌 ----- */
function nextEasy(st) {
  const m = memo(st); m.k++;
  const L = E.legal(st); const plays = L.filter(a => a.type === 'play');
  const pickT = (a) => (a.targets && a.targets.length ? a.targets[Math.floor(rr(st) * a.targets.length)] : undefined);
  const r = rr(st);
  if (m.k < 25) {
    if (plays.length && r < 0.7) { const a = plays[Math.floor(rr(st) * plays.length)]; return { type: 'play', handIdx: a.handIdx, target: pickT(a) }; }
    const at = L.filter(a => a.type === 'attack');
    if (at.length && r < 0.9) { const a = at[Math.floor(rr(st) * at.length)]; return { type: 'attack', from: a.from, to: a.targets[Math.floor(rr(st) * a.targets.length)] }; }
    const h = L.find(a => a.type === 'hero');
    if (h && r < 0.95) return { type: 'hero', target: pickT(h) };
  }
  return { type: 'end' };
}

function next(st, level) {
  if (level === 'easy') return nextEasy(st);
  const m = memo(st);
  const hard = level === 'hard';
  for (let guard = 0; guard < 8; guard++) {
    let a = null;
    if (m.stage === 0) a = hard ? mainHard(st, m) : mainNormal(st, m);
    else if (m.stage === 1) a = hard ? heroHard(st, m) : heroNormal(st, m);
    else if (m.stage === 2) a = hard ? attackHard(st, m) : attackNormal(st, m);
    else return { type: 'end' };
    if (a) return a;
  }
  return { type: 'end' };
}
function playTurn(st, level, cb) {
  const t = st.turn, evs = [];
  for (let k = 0; k < 120 && !st.over && st.turn === t; k++) {
    const a = next(st, level); const ev = E.act(st, a); evs.push(...ev); if (cb) cb(a, ev);
  }
  return evs;
}
/* 電腦牌組：依學院組 30 張（學者 18、小物 6、家具 6，每種最多 2、傳說 1），同 sim.py */
function buildDeck(cards, fac, rand) {
  rand = rand || Math.random;
  const pl = cards.filter(c => c.fac === fac || c.fac2 === fac), deck = [];
  const lim = { scholar: 18, souvenir: 6, furniture: 6 }, cap = { 3: 2, 2: 4 }, cnt = {};
  for (const t in lim) {
    const cs = pl.filter(c => c.type === t);
    for (let i = cs.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const x = cs[i]; cs[i] = cs[j]; cs[j] = x; }
    let got = 0;
    for (const c of cs) {
      if (got >= lim[t]) break;
      if (cap[c.rar] && (cnt[c.rar] || 0) >= cap[c.rar]) continue;
      if (t === 'scholar' && c.cost >= 6 && deck.filter(id => cards.find(x => x.id === id).cost >= 6).length >= 4) continue;
      const k = c.rar === 3 ? 1 : Math.min(2, lim[t] - got);
      for (let q = 0; q < k; q++) deck.push(c.id); got += k; cnt[c.rar] = (cnt[c.rar] || 0) + 1;
    }
  }
  return deck;
}
const API = { next, playTurn, useful, buildDeck };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SDAI = API;
})(typeof window !== 'undefined' ? window : globalThis);
