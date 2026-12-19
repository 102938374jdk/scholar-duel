/* 《學者對決》規則引擎：純邏輯，不碰 DOM，node 與瀏覽器共用。
   規則依 teacher-exam/tools/cards/sim.py；介面：newGame / legal / act / winner / clone */
(function (root) {
'use strict';
const HOME_HP = 25, BOARD = 5, FURN = 2, HAND = 8, GROW_MAX = 3, MAX_TURN = 60;
const TEA = { id: 'tea', type: 'souvenir', name: '一杯熱茶', fac: '-', rar: 0, cost: 0, tea: true,
  text: '本回合 +1 靈感、抽 1 張', eff: [{ on: 'play', ops: [{ op: 'mana', n: 1 }, { op: 'draw', n: 1 }] }] };
const HEROES = {
  lin:  { id: 'h_lin',  name: '林老師', skill: '班級經營', cost: 2, text: '1 位我方學者 +0/+2', ops: [{ op: 'buff', t: 'one', a: 0, h: 2 }] },
  kai:  { id: 'h_kai',  name: '阿凱',   skill: '舉手搶答', cost: 2, text: '對 1 個目標造成 1 點，並對敵方家園 1 點', ops: [{ op: 'dmg', t: 'one_any', n: 1 }, { op: 'dmg', t: 'hero', n: 1 }] },
  qing: { id: 'h_qing', name: '小晴',   skill: '整理筆記', cost: 3, text: '抽 1 張', ops: [{ op: 'draw', n: 1 }] },
  yu:   { id: 'h_yu',   name: '小宇',   skill: '安靜觀察', cost: 2, text: '召喚 1 位 1/2 學生', ops: [{ op: 'summon', n: 1, a: 1, h: 2 }] }
};
const heroKey = h => (h || 'lin').replace(/^[hm]_/, '');

/* ---------- 亂數（可複製） ---------- */
function rnd(st) { let t = (st.rng.s = (st.rng.s + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function rint(st, n) { return Math.floor(rnd(st) * n); }
function shuffle(st, a) { for (let i = a.length - 1; i > 0; i--) { const j = rint(st, i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

function emit(st, e) { st.ev.push(e); }

/* ---------- 建立 ---------- */
function newGame(o) {
  const by = {}; for (const c of o.cards) by[c.id] = c;
  const mk = (ids) => ids.map(id => { if (!by[id]) throw new Error('未知卡 ' + id); return by[id]; });
  const st = { rng: { s: (o.seed == null ? (Math.random() * 4294967296) >>> 0 : o.seed >>> 0) }, uid: 0, turn: 0, cur: 0, ev: [], over: false, win: null, by,
    p: [0, 1].map(() => ({ deck: [], hand: [], board: [], furn: [], hp: HOME_HP, mx: 0, mana: 0, fat: 0, played: [], hero: 'lin', heroUsed: false, quizUsed: false })) };
  st.p[0].deck = mk(o.deckA).slice(); st.p[1].deck = mk(o.deckB).slice();
  shuffle(st, st.p[0].deck); shuffle(st, st.p[1].deck);
  st.p[0].hero = heroKey(o.heroA); st.p[1].hero = heroKey(o.heroB);
  for (let k = 0; k < 3; k++) { draw(st, 0); draw(st, 1); }
  st.p[1].hand.push(TEA);
  st.ev = [];
  startTurn(st, 0);
  return st;
}
/* 教學用：直接擺好雙方手牌／牌庫／場面／家園耐久／起始靈感。spec[i] = {hand:[card], deck:[card], board:[card], hp, mx} */
function script(st, spec) {
  for (let i = 0; i < 2; i++) {
    const P = st.p[i], s = spec[i];
    P.hand = (s.hand || []).slice(); P.deck = (s.deck || []).slice(); P.board = []; P.furn = []; P.fat = 0; P.played = [];
    if (s.hp) P.hp = s.hp;
    (s.board || []).forEach(c => { const u = summon(st, i, c, false); if (u) u.sick = false; });
    P.mx = 0; P.mana = 0;
  }
  st.ev = []; st.turn = 0; startTurn(st, 0);
  const P0 = st.p[0]; if (spec[0].mx) { P0.mx = spec[0].mx; P0.mana = spec[0].mx; }
  st.ev = [];
}
function clone(st) {
  const u2 = u => Object.assign({}, u, { kw: new Set(u.kw) });
  return { rng: { s: st.rng.s }, uid: st.uid, turn: st.turn, cur: st.cur, ev: [], over: st.over, win: st.win, by: st.by,
    p: st.p.map(p => Object.assign({}, p, { deck: p.deck.slice(), hand: p.hand.slice(), played: p.played.slice(), board: p.board.map(u2), furn: p.furn.map(f => Object.assign({}, f)) })) };
}

/* ---------- 基本 ---------- */
function draw(st, i, n) {
  n = n == null ? 1 : n; const P = st.p[i];
  for (let k = 0; k < n; k++) {
    if (!P.deck.length) { P.fat++; P.hp -= P.fat; emit(st, { t: 'fatigue', p: i, n: P.fat }); continue; }
    const c = P.deck.pop();
    if (P.hand.length < HAND) { P.hand.push(c); emit(st, { t: 'draw', p: i, card: c }); } else emit(st, { t: 'burn', p: i, card: c });
  }
}
function aura(st, i) { return st.p[i].furn.filter(f => f.c.room === 'class').length; }
function effAtk(st, i, u) { let a = u.atk + aura(st, i); for (const v of st.p[i].board) if (v !== u && v.kw.has('inspire')) a++; return a; }
function dmgUnit(st, i, u, n, src) {
  if (n <= 0) return 0;
  if (u.shield) { u.shield = false; emit(st, { t: 'shield', p: i, uid: u.uid, on: false }); return 0; }
  u.hp -= n; emit(st, { t: 'damage', p: i, uid: u.uid, n, src }); return n;
}
function dmgHero(st, i, n) { st.p[i].hp -= n; emit(st, { t: 'damage', p: i, hero: true, n }); }
function healHero(st, i, n) { const P = st.p[i]; const v = Math.min(HOME_HP, P.hp + n) - P.hp; P.hp += v; if (v > 0) emit(st, { t: 'heal', p: i, n: v }); }
function cleanup(st) {
  for (let i = 0; i < 2; i++) {
    const P = st.p[i]; const dead = P.board.filter(u => u.hp <= 0);
    if (!dead.length) continue;
    P.board = P.board.filter(u => u.hp > 0);
    for (const u of dead) {
      emit(st, { t: 'death', p: i, uid: u.uid, card: u.c });
      for (const e of (u.c.eff || [])) if (e.on === 'death') run(st, i, e.ops, u, null);
    }
    cleanup(st); return;
  }
}
function summon(st, i, c, tok) {
  const P = st.p[i]; if (P.board.length >= BOARD) return null;
  const u = { uid: ++st.uid, c, atk: c.atk, hp: c.hp, max: c.hp, kw: new Set(c.kw || []), tok: !!tok, sick: !(c.kw || []).includes('charge'), stun: 0, shield: (c.kw || []).includes('shield'), att: 0, grown: 0 };
  P.board.push(u); emit(st, { t: 'summon', p: i, uid: u.uid, card: c, tok: !!tok, idx: P.board.length - 1 }); return u;
}
function findUnit(st, uid) { for (let i = 0; i < 2; i++) for (const u of st.p[i].board) if (u.uid === uid) return { u, p: i }; return null; }

/* ---------- 自動選目標（貪心，同 sim.py） ---------- */
function bestKill(st, i, n) {
  const en = st.p[1 - i].board; if (!en.length) return null;
  const k = en.filter(u => u.hp <= n && !u.shield);
  const sc = (u, f) => f(u);
  if (k.length) return k.reduce((b, u) => (effAtk(st, 1 - i, u) + u.hp > effAtk(st, 1 - i, b) + b.hp ? u : b));
  return en.reduce((b, u) => (effAtk(st, 1 - i, u) > effAtk(st, 1 - i, b) ? u : b));
}
const strongest = (arr) => arr.reduce((b, u) => (u.atk + u.hp > b.atk + b.hp ? u : b));
// 玩家指定的目標若合法（陣營、存活）就用，否則回傳 undefined（改走自動）
function tgtUnit(st, tgt, side, src) {
  if (tgt && tgt.kind === 'self') return src && side === st.cur && src.hp > 0 ? src : undefined;
  if (!tgt || tgt.kind !== 'unit') return undefined;
  const f = findUnit(st, tgt.uid); return f && f.p === side ? f.u : undefined;
}

function run(st, i, ops, src, tgt) {
  const P = st.p[i], E = st.p[1 - i];
  for (const o of ops) {
    const k = o.op, n = o.n == null ? 1 : o.n;
    if (k === 'dmg') {
      const t = o.t;
      if (t === 'all') { for (const u of E.board.slice()) dmgUnit(st, 1 - i, u, n, src && src.uid); }
      else if (t === 'hero') dmgHero(st, 1 - i, n);
      else if (t === 'rand') {
        const r = rint(st, E.board.length + 1);
        if (r === E.board.length) dmgHero(st, 1 - i, n); else dmgUnit(st, 1 - i, E.board[r], n, src && src.uid);
      } else {
        const pu = tgtUnit(st, tgt, 1 - i);
        if (pu) dmgUnit(st, 1 - i, pu, n, src && src.uid);
        else if (t === 'one_any' && tgt && tgt.kind === 'hero' && tgt.p === 1 - i) dmgHero(st, 1 - i, n);
        else {
          const u = bestKill(st, i, n);
          if (u && (t === 'one' || u.hp <= n)) dmgUnit(st, 1 - i, u, n, src && src.uid);
          else if (t === 'one_any') dmgHero(st, 1 - i, n);
        }
      }
      cleanup(st);
    } else if (k === 'heal') healHero(st, i, n);
    else if (k === 'buff') {
      const t = o.t; let tg;
      if (t === 'all') tg = P.board.slice();
      else if (t === 'self' && src) tg = [src];
      else { const pu = tgtUnit(st, tgt, i, src); tg = pu ? [pu] : (P.board.length ? [strongest(P.board)] : []); }
      for (const u of tg) {
        if (t === 'self' && src) { if (src.grown >= GROW_MAX) continue; src.grown++; }
        u.atk += o.a; u.hp += o.h; u.max += o.h; emit(st, { t: 'buff', p: i, uid: u.uid, a: o.a, h: o.h });
      }
    } else if (k === 'draw') draw(st, i, n);
    else if (k === 'summon') { for (let q = 0; q < n; q++) summon(st, i, { id: 'tok', art: ['yu', 'kai', 'qing'][st.uid % 3], type: 'scholar', name: '學生', fac: '-', rar: 0, cost: 0, atk: o.a, hp: o.h, kw: [], eff: [], tok: true, text: '' }, true); }
    else if (k === 'stun') {
      const pu = tgtUnit(st, tgt, 1 - i);
      const u = pu || (E.board.length ? E.board.reduce((b, v) => (effAtk(st, 1 - i, v) > effAtk(st, 1 - i, b) ? v : b)) : null);
      if (u) { u.stun = 2; emit(st, { t: 'stun', p: 1 - i, uid: u.uid }); }
    } else if (k === 'shield') {
      const pu = tgtUnit(st, tgt, i, src); const u = pu || (P.board.length ? strongest(P.board) : null);
      if (u) { u.shield = true; emit(st, { t: 'shield', p: i, uid: u.uid, on: true }); }
    } else if (k === 'mana') { P.mana += n; emit(st, { t: 'mana', p: i, n }); }
  }
}

/* ---------- 出牌 ---------- */
function playCard(st, i, idx, tgt) {
  const P = st.p[i], c = P.hand[idx];
  P.mana -= c.cost; P.hand.splice(idx, 1); P.played.push(c.id);
  emit(st, { t: 'play', p: i, card: c });
  if (c.type === 'scholar') {
    const u = summon(st, i, c, false);
    for (const e of c.eff) if (e.on === 'play') run(st, i, e.ops, u, tgt);
  } else if (c.type === 'souvenir') {
    for (const e of c.eff) {
      if (e.on === 'play') run(st, i, e.ops, null, tgt);
      else if (e.on === 'bond' && P.board.some(u => u.c.id === c.owner)) { emit(st, { t: 'bond', p: i, card: c }); run(st, i, e.ops, null, tgt); }
    }
  } else {
    const bonus = P.board.some(u => (u.c.secs || []).includes(c.sec)) ? 1 : 0;
    if (P.furn.length >= FURN) { const old = P.furn.shift(); emit(st, { t: 'furn_out', p: i, fid: old.fid }); }
    const f = { fid: ++st.uid, c, dur: c.dur + bonus }; P.furn.push(f);
    emit(st, { t: 'furn_in', p: i, fid: f.fid, card: c, dur: f.dur, bonus: !!bonus });
  }
}

/* ---------- 回合 ---------- */
function startTurn(st, i) {
  const P = st.p[i];
  st.cur = i;
  P.mx = Math.min(10, P.mx + 1); P.mana = P.mx; P.heroUsed = false; P.quizUsed = false;
  emit(st, { t: 'turn', p: i, turn: st.turn, mana: P.mana, mx: P.mx });
  if (st.turn > 0) draw(st, i);
  for (const f of P.furn.slice()) {
    emit(st, { t: 'furn_tick', p: i, fid: f.fid });
    for (const e of f.c.eff) run(st, i, e.ops, null, null);
    f.dur--; emit(st, { t: 'furn_dur', p: i, fid: f.fid, dur: f.dur });
  }
  for (const f of P.furn) if (f.dur <= 0) emit(st, { t: 'furn_out', p: i, fid: f.fid });
  P.furn = P.furn.filter(f => f.dur > 0);
  for (const u of P.board) { u.sick = false; u.att = 0; }
  checkWin(st);
}
function endTurn(st) {
  const i = st.cur, P = st.p[i];
  for (const u of P.board.slice()) {
    if (u.kw.has('grow') && u.grown < GROW_MAX) { u.grown++; u.atk++; u.hp++; u.max++; emit(st, { t: 'buff', p: i, uid: u.uid, a: 1, h: 1, grow: true }); }
    for (const e of (u.c.eff || [])) if (e.on === 'turn_end') run(st, i, e.ops, u, null);
    if (u.stun) u.stun--;
  }
  for (const u of st.p[1 - i].board) if (u.stun) u.stun--;
  emit(st, { t: 'turn_end', p: i });
  if (checkWin(st)) return;
  st.turn++;
  if (st.turn >= MAX_TURN) { st.over = true; st.win = value(st, 0) > value(st, 1) ? 0 : 1; st.byValue = true; emit(st, { t: 'win', p: st.win, byValue: true }); return; }
  startTurn(st, 1 - i);
}
function value(st, i) { const P = st.p[i]; return P.hp + P.board.reduce((s, u) => s + u.atk + u.hp, 0) * 1.5 + P.hand.length * 2; }
function checkWin(st) {
  if (st.over) return true;
  const a = st.p[0].hp, b = st.p[1].hp;
  if (a > 0 && b > 0) return false;
  st.over = true; st.win = (a <= 0 && b <= 0) ? -1 : (b <= 0 ? 0 : 1);
  emit(st, { t: 'win', p: st.win });
  return true;
}

/* ---------- 合法行動 ---------- */
const needOf = (o) => (o.op === 'dmg' && o.t === 'one') ? 'enemyUnit' : (o.op === 'dmg' && o.t === 'one_any') ? 'enemyAny' :
  (o.op === 'buff' && o.t === 'one') ? 'allyUnit' : (o.op === 'stun') ? 'enemyUnit' : (o.op === 'shield') ? 'allyUnit' : null;
function needOfOps(ops) { for (const o of ops) { const n = needOf(o); if (n) return n; } return null; }
function cardNeed(st, i, c) {
  const P = st.p[i]; let ops = [];
  if (c.type === 'furniture') return null;
  for (const e of c.eff) {
    if (e.on === 'play') ops = ops.concat(e.ops);
    else if (e.on === 'bond' && c.type === 'souvenir' && P.board.some(u => u.c.id === c.owner)) ops = ops.concat(e.ops);
  }
  return needOfOps(ops);
}
function targetList(st, i, need, card) {
  const arr = [];
  const E = st.p[1 - i], P = st.p[i];
  if (need === 'enemyUnit' || need === 'enemyAny') for (const u of E.board) arr.push({ kind: 'unit', p: 1 - i, uid: u.uid });
  if (need === 'enemyAny') arr.push({ kind: 'hero', p: 1 - i });
  if (need === 'allyUnit') { for (const u of P.board) arr.push({ kind: 'unit', p: i, uid: u.uid }); if (card && card.type === 'scholar' && P.board.length < BOARD) arr.push({ kind: 'self', p: i }); }
  return arr;
}
function heroOk(st, i, strict) {
  const P = st.p[i], h = P.hero;
  if (P.heroUsed || P.mana < HEROES[h].cost) return false;
  if (h === 'lin') return P.board.length > 0;
  if (h === 'yu') return P.board.length < BOARD;
  if (h === 'qing') return P.hand.length < (strict ? HAND - 1 : HAND);
  return true;
}
function canAttack(st, i, u) { return !u.sick && u.stun === 0 && u.att < (u.kw.has('windfury') ? 2 : 1) && effAtk(st, i, u) > 0 && u.hp > 0; }
function attackTargets(st, i, u) {
  const E = st.p[1 - i], taunts = E.board.filter(v => v.kw.has('taunt'));
  if (taunts.length) return taunts.map(v => ({ kind: 'unit', p: 1 - i, uid: v.uid }));
  return E.board.map(v => ({ kind: 'unit', p: 1 - i, uid: v.uid })).concat([{ kind: 'hero', p: 1 - i }]);
}
function legal(st) {
  if (st.over) return [];
  const i = st.cur, P = st.p[i], out = [];
  P.hand.forEach((c, idx) => {
    if (c.cost > P.mana) return;
    if (c.type === 'scholar' && P.board.length >= BOARD) return;
    const need = cardNeed(st, i, c);
    out.push({ type: 'play', handIdx: idx, card: c, need, targets: need ? targetList(st, i, need, c) : null });
  });
  if (heroOk(st, i, false)) {
    const h = P.hero; const need = needOfOps(HEROES[h].ops);
    out.push({ type: 'hero', need, targets: need ? targetList(st, i, need) : null });
  }
  for (const u of P.board) if (canAttack(st, i, u)) out.push({ type: 'attack', from: u.uid, targets: attackTargets(st, i, u) });
  out.push({ type: 'end' });
  return out;
}

/* ---------- 執行 ---------- */
function act(st, a) {
  if (st.over) return [];
  st.ev = []; const i = st.cur, P = st.p[i], E = st.p[1 - i];
  if (a.type === 'play') {
    const c = P.hand[a.handIdx];
    if (!c || c.cost > P.mana) throw new Error('不能出這張牌');
    if (c.type === 'scholar' && P.board.length >= BOARD) throw new Error('學者席已滿');
    playCard(st, i, a.handIdx, a.target || null);
  } else if (a.type === 'hero') {
    if (!heroOk(st, i, false)) throw new Error('導師技能不可用');
    const h = HEROES[P.hero]; P.mana -= h.cost; P.heroUsed = true;
    emit(st, { t: 'hero', p: i, hero: P.hero });
    run(st, i, h.ops, null, a.target || null);
  } else if (a.type === 'attack') {
    const f = findUnit(st, a.from); if (!f || f.p !== i) throw new Error('找不到攻擊者');
    const u = f.u; if (!canAttack(st, i, u)) throw new Error('不能攻擊');
    const taunts = E.board.filter(v => v.kw.has('taunt'));
    let tg = null;
    if (a.to && a.to.kind === 'unit') { const g = findUnit(st, a.to.uid); if (!g || g.p !== 1 - i) throw new Error('目標不存在'); tg = g.u; }
    if (taunts.length && !(tg && tg.kw.has('taunt'))) throw new Error('必須先攻擊守護');
    const at = effAtk(st, i, u); u.att++;
    emit(st, { t: 'attack', p: i, from: u.uid, to: tg ? tg.uid : 'hero', atk: at });
    if (!tg) { dmgHero(st, 1 - i, at); if (u.kw.has('lifesteal')) healHero(st, i, at); }
    else {
      const d = dmgUnit(st, 1 - i, tg, at, u.uid);
      if (u.kw.has('lifesteal')) healHero(st, i, d);
      dmgUnit(st, i, u, effAtk(st, 1 - i, tg), tg.uid);
      cleanup(st);
    }
  } else if (a.type === 'quiz') {
    if (P.quizUsed) throw new Error('本回合已用過學問一擊');
    P.quizUsed = true;
    const f = findUnit(st, a.uid);
    if (f && f.p === i && a.ok) { f.u.atk++; f.u.hp++; f.u.max++; emit(st, { t: 'buff', p: i, uid: f.u.uid, a: 1, h: 1, quiz: true }); }
  } else if (a.type === 'end') { checkWin(st); if (!st.over) endTurn(st); return st.ev; }
  else throw new Error('未知行動 ' + a.type);
  checkWin(st);
  return st.ev;
}
function winner(st) { return st.over ? st.win : null; }

const API = { newGame, script, summon, legal, act, winner, clone, value, effAtk, findUnit, targetList, cardNeed, heroOk, canAttack, attackTargets, rnd, rint, shuffle, HEROES, TEA, heroKey, HOME_HP, BOARD, FURN, HAND, GROW_MAX };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SDEngine = API;
})(typeof window !== 'undefined' ? window : globalThis);
