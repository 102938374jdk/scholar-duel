/* 《學者對決》對戰畫面 v2：一眼看懂、循序引導。
   window.SDBattle.start(host, opts, onEnd)
   opts: {tutorial:1|2|3, deckA, heroA, deckB, heroB, aiLevel, quiz, save, hints, first, reward, endLabel}
   onEnd({win, draw, turns, log, tutorial})。動畫只用 transform／opacity；不用 alert／confirm。 */
(function () {
'use strict';
const E = window.SDEngine, AI = window.SDAI;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const TIME = reduce ? 0.3 : 1;
const NEED = { enemyUnit: '點一位敵方學者', enemyAny: '點一個目標（敵方學者或家園）', allyUnit: '點一位我方學者' };
const KWN = { taunt: '守護', charge: '搶答', windfury: '連問', grow: '成長', lifesteal: '共感', shield: '信念', inspire: '鼓舞' };
const KWD = { taunt: '對手必須先攻擊它', charge: '上場當回合就能攻擊', windfury: '每回合可攻擊兩次', grow: '回合結束時 +1/+1（最多 3 次）', lifesteal: '造成多少傷害，家園回復多少', shield: '抵擋第一次傷害', inspire: '其他我方學者 +1 攻擊' };
const KWORDER = ['taunt', 'shield', 'charge', 'windfury', 'lifesteal', 'grow', 'inspire'];
/* 關鍵字小圖示（24×24 路徑） */
const KWI = {
  taunt: '<path d="M4 20V9l3-1V5h2v3h2V5h2v3h2V5h2v3l3 1v11z"/>',
  charge: '<path d="M13 2 5 14h6l-1 8 9-13h-6z"/>',
  windfury: '<path d="M3 5l8 7-8 7v-4l4-3-4-3zM12 5l8 7-8 7v-4l4-3-4-3z"/>',
  grow: '<path d="M12 3 4 14h5v7h6v-7h5z"/>',
  lifesteal: '<path d="M12 21C5 15 3 11.500 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 11.500 19 15 12 21z"/>',
  shield: '<path d="M12 2 4 5v6c0 5 3.500 9 8 11 4.500-2 8-6 8-11V5z"/>',
  inspire: '<path d="m12 2 3 7 7 .6-5.300 4.700 1.700 7.200L12 17.800 5.600 21.500l1.700-7.200L2 9.600 9 9z"/>'
};
const kwIcon = k => `<i class="kwi kwi-${k}" title="${KWN[k]}：${KWD[k]}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${KWI[k]}</svg></i>`;
const topKw = kws => { const a = [...kws]; for (const k of KWORDER) if (a.includes(k)) return k; return null; };

/* ---------- 圖 ---------- */
function personArt(art) {
  return `<svg viewBox="42 -2 76 66" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g transform="translate(${80 - 32 * 1.18} 8) scale(1.18)"><g ${H3G0}>${h3Cut(kPersonArt(art, 'talk'), 5.4, .8)}</g></g></svg>`;
}
function artSVG(c) {
  try {
    if ((c.tok || c.id === 'tok') && c.art) return personArt(c.art);
    if (c.type === 'scholar') return `<svg viewBox="-12 -14 124 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${h3Char(c.art, '', '')}</svg>`;
    if (c.type === 'souvenir') return `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${h3IconG(c.art, 80 - 32 * 1.12, 50 - 34 * 1.12, 1.12, true)}</svg>`;
    if (c.type === 'furniture') return `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${h3FurnG(c.art, 80 - 32 * 1.22, 50 - 36 * 1.22, 1.22)}</svg>`;
  } catch (e) { /* 缺繪圖腳本 */ }
  return `<b class="u-fb">${esc((c.name || '?')[0])}</b>`;
}
function heroArt(key) {
  try { const c = (window.SD_CARDS || []).find(x => x.hero === key || x.id === 'm_' + key); if (c) return personArt(c.art); } catch (e) { /* ignore */ }
  const H = E.HEROES[key]; return `<b class="u-fb">${esc(H ? H.name[0] : '?')}</b>`;
}
function bestVer(save, c) {
  const e = save && save.coll && save.coll[c.id]; if (!e) return 'normal';
  return e.gold ? 'gold' : e.full ? 'full' : e.holo ? 'holo' : 'normal';
}
function fullCard(c, ver) {
  if (c.tea) return `<div class="card tea-card is-mini"><b>一杯熱茶</b><i>${c.cost}</i><span>本回合 +1 靈感<br>抽 1 張</span></div>`;
  if (c.id === 'tok' || c.tok) return `<div class="card tea-card is-mini"><b>學生</b><i>0</i><span>${c.atk}/${c.hp}</span></div>`;
  if (window.SDCard) return window.SDCard.html(c, ver || 'normal', {});
  return `<div class="card tea-card is-mini"><b>${esc(c.name)}</b><i>${c.cost}</i><span>${esc(c.text || '')}</span></div>`;
}
const swordB = n => `<span class="b-atk"><b>${n}</b></span>`;
const shieldB = n => `<span class="b-hp"><b>${n}</b></span>`;

/* ---------- 教學設定 ---------- */
function tutorialSetup(n, by) {
  const B = id => by[id];
  const dummy = (o) => Object.assign({}, B('s_terman'), o);
  const filler = [].concat(...Array(8).fill([B('s_bass')]));
  if (n === 1) return { first: 'me', hero: 'lin', noHero: true, hp: [10, 10], mx: 2,
    spec: [{ hand: [B('s_zhuangzi'), B('s_bass'), B('s_kerschensteiner')], deck: filler, hp: 10, mx: 2 }, { hand: [], deck: filler, hp: 10, board: [dummy({ atk: 1, hp: 2, name: '見習生' })] }] };
  if (n === 2) return { first: 'me', hero: 'lin', noHero: true,
    spec: [{ hand: [B('s_lortie'), B('s_bass'), B('s_spranger')], deck: filler, hp: 10, mx: 2 },
      { hand: [], deck: filler, hp: 8, board: [Object.assign({}, B('s_kerschensteiner'), { kw: ['taunt'], atk: 1, hp: 3, name: '守門員' }), dummy({ atk: 1, hp: 2, name: '見習生' })] }] };
  return { first: 'me', hero: 'lin', noHero: true,
    spec: [{ hand: [B('v_kerschensteiner'), B('s_kerschensteiner'), B('s_bass')], deck: filler, hp: 10, mx: 2 }, { hand: [], deck: filler, hp: 6, board: [dummy({ atk: 1, hp: 2, name: '見習生' })] }] };
}

/* ---------- 開始 ---------- */
function start(container, opts, onEnd) {
  opts = opts || {};
  const cards = window.SD_CARDS, store = opts.save || null;
  const save = store && store.recordQuiz ? store.get() : store;
  const byId = {}; cards.forEach(c => byId[c.id] = c); byId.tea = E.TEA;
  const tutN = opts.tutorial ? +opts.tutorial : 0;
  const tutCfg = tutN ? tutorialSetup(tutN, byId) : null;
  const level = opts.aiLevel || 'normal';
  const useQuiz = !tutN && !!opts.quiz && Array.isArray(window.SD_QUIZ) && window.SD_QUIZ.length > 0;
  const useHints = !tutN && opts.hints !== false && !!opts.hints;
  const meFirst = tutN ? true : opts.first === 'me' ? true : opts.first === 'ai' ? false : Math.random() < 0.5;
  const hi = meFirst ? 0 : 1, oi = 1 - hi;
  const facs = ['chi', 'edu', 'dev', 'cur'];
  let st;
  if (tutN) {
    const fl = tutCfg.spec[0].deck.map(c => c.id);
    st = E.newGame({ deckA: fl, deckB: fl, heroA: 'h_lin', heroB: 'h_lin', seed: opts.seed, cards });
    E.script(st, tutCfg.spec);
  } else {
    const deckMe = opts.deckA, deckAi = opts.deckB && opts.deckB.length ? opts.deckB : AI.buildDeck(cards, facs[Math.floor(Math.random() * 4)]);
    const heroAi = opts.heroB || ['h_lin', 'h_kai', 'h_qing', 'h_yu'][Math.floor(Math.random() * 4)];
    st = E.newGame({ deckA: meFirst ? deckMe : deckAi, deckB: meFirst ? deckAi : deckMe, heroA: meFirst ? opts.heroA : heroAi, heroB: meFirst ? heroAi : opts.heroA, seed: opts.seed, cards });
  }
  const noHero = !!tutN || opts.noHero;

  container.innerHTML = '';
  const root = document.createElement('div'); root.className = 'sdb' + (tutN ? ' is-tut' : ''); container.appendChild(root);
  const heroBar = p => `<div class="hero" data-hero="${p}"><div class="hero-av"></div><div class="hero-t"><b class="hero-name"></b><div class="home" title="家園耐久"><i class="home-ico"></i><b class="hp">25</b></div></div></div>`;
  root.innerHTML = `
<div class="sdb-table">
 <header class="topbar">
  ${heroBar(oi)}
  <div class="top-mid"><div class="mana mana-opp" title="對手靈感"><span class="gems"></span></div><div class="ohand" aria-hidden="true"></div></div>
  <button type="button" class="pill sm log-btn" data-act="log">紀錄</button>
 </header>
 <main class="field">
  <div class="furn-row furn-opp"></div>
  <div class="board-row board-opp"></div>
  <div class="mid">
   <span class="turn-pill"></span>
   <div class="prompt" hidden><span class="pr-t"></span><span class="pr-b"></span></div>
   <button type="button" class="pill end-btn" data-act="end">結束回合</button>
  </div>
  <div class="board-row board-me"></div>
  <div class="furn-row furn-me"></div>
 </main>
 <footer class="botbar">
  ${heroBar(hi)}
  <div class="mana mana-me" title="靈感：出牌要花費"><span class="mana-l">靈感</span><span class="gems"></span><b class="mana-n"></b></div>
  <button type="button" class="pill hero-btn" data-act="hero" ${noHero ? 'hidden' : ''}></button>
 </footer>
 <div class="sdb-hand" aria-label="手牌"></div>
</div>
<aside class="logpanel" hidden><div class="log"></div><div class="lp-b"><button type="button" class="pill sm" data-act="resign">投降</button><button type="button" class="pill sm" data-act="log">關閉</button></div></aside>
<div class="pvf" hidden></div>
<div class="coach" aria-live="polite"><div class="spot" hidden></div><div class="hand-trail" hidden>${'<svg viewBox="0 0 32 32"><path d="M11 4a3 3 0 0 1 6 0v10l6 1.500a3 3 0 0 1 2.300 3.500L24 27H11l-5-8a2.500 2.500 0 0 1 4-3l1 1.500z" fill="#fffaf0" stroke="#4a3428" stroke-width="2" stroke-linejoin="round"/></svg>'}</div><div class="arrow" hidden><svg viewBox="0 0 32 32"><path d="M16 29 4 13h8V3h8v10h8z" fill="#fffaf0" stroke="#4a3428" stroke-width="2.200" stroke-linejoin="round"/></svg></div><div class="bub" hidden><span class="bub-t"></span><button type="button" class="pill sm go" data-act="coach-ok" hidden>知道了</button></div></div>
<div class="sdfx" aria-hidden="true"></div>
<div class="modal" hidden></div>`;
  const $ = (s, r) => (r || root).querySelector(s);
  const $$ = s => Array.from(root.querySelectorAll(s));
  const fxL = $('.sdfx'), handEl = $('.sdb-hand'), logEl = $('.log'), modal = $('.modal'), pvf = $('.pvf');
  const rowOf = { [hi]: $('.board-me'), [oi]: $('.board-opp') }, furnOf = { [hi]: $('.furn-me'), [oi]: $('.furn-opp') };
  const heroOf = { [hi]: $('.botbar .hero'), [oi]: $('.topbar .hero') };
  const manaOf = { [hi]: $('.mana-me'), [oi]: $('.mana-opp') };
  const boardSlots = {}, furnSlots = {};
  [hi, oi].forEach(p => {
    rowOf[p].innerHTML = '<div class="slot"></div>'.repeat(5); boardSlots[p] = Array.from(rowOf[p].children);
    furnOf[p].innerHTML = '<div class="fslot"></div>'.repeat(2); furnSlots[p] = Array.from(furnOf[p].children);
    heroOf[p].querySelector('.hero-av').innerHTML = heroArt(st.p[p].hero);
    heroOf[p].querySelector('.hero-name').textContent = (p === hi ? '你・' : '對手・') + E.HEROES[st.p[p].hero].name;
  });
  $('.hero-btn').innerHTML = `<span>導師技能</span><i class="gem-c">${E.HEROES[st.p[hi].hero].cost}</i>`;
  $('.hero-btn').title = E.HEROES[st.p[hi].hero].skill + '：' + E.HEROES[st.p[hi].hero].text;
  if (tutN) { root.classList.add('no-furn'); }

  let busy = true, destroyed = false, mode = null, turnsMine = 0, finished = false, L = null;
  const unitEls = new Map(), furnEls = new Map(), names = {}, logLines = [];
  let handItems = [], ohandN = -1;
  const myTurn = () => !st.over && st.cur === hi && !busy;
  const nameOf = uid => names[uid] || '學者';
  const who = p => p === hi ? '你' : '對手';

  /* ---------- 紀錄 ---------- */
  function addLog(txt, cls) {
    logLines.push(txt);
    const d = document.createElement('div'); d.className = 'ln' + (cls ? ' ' + cls : ''); d.textContent = txt; logEl.appendChild(d);
    while (logEl.children.length > 150) logEl.removeChild(logEl.firstChild);
    logEl.scrollTop = logEl.scrollHeight;
  }
  function logEvents(ev) {
    for (const e of ev) {
      switch (e.t) {
        case 'turn': addLog(`—— 第 ${Math.floor(e.turn / 2) + 1} 輪・${who(e.p)}的回合 ——`, 'ln-turn'); break;
        case 'play': addLog(`${who(e.p)}打出〈${e.card.name}〉`, e.p === hi ? 'ln-me' : 'ln-op'); break;
        case 'summon': names[e.uid] = e.card.name; if (e.tok) addLog(`${who(e.p)}召喚 1 位學生`); break;
        case 'attack': addLog(`${nameOf(e.from)} 攻擊 ${e.to === 'hero' ? '家園' : nameOf(e.to)}`); break;
        case 'damage': addLog(e.hero ? `${who(e.p)}的家園受到 ${e.n} 點傷害` : `${nameOf(e.uid)} 受到 ${e.n} 點傷害`); break;
        case 'heal': addLog(`${who(e.p)}的家園回復 ${e.n}`); break;
        case 'death': addLog(`${e.card.name} 被擊倒`); break;
        case 'buff': addLog(`${nameOf(e.uid)} ${e.quiz ? '答對！' : ''}+${e.a}/+${e.h}`); break;
        case 'stun': addLog(`${nameOf(e.uid)} 下回合不能攻擊`); break;
        case 'shield': if (e.on) addLog(`${nameOf(e.uid)} 獲得信念`); break;
        case 'draw': if (e.p === hi) addLog(`抽到〈${e.card.name}〉`); break;
        case 'burn': addLog(`${who(e.p)}手牌已滿，〈${e.card.name}〉被燒掉`); break;
        case 'fatigue': addLog(`${who(e.p)}牌庫抽乾，疲勞 ${e.n} 點`); break;
        case 'hero': addLog(`${who(e.p)}使用導師技能：${E.HEROES[e.hero].skill}`); break;
        case 'furn_in': addLog(`${who(e.p)}擺上家具〈${e.card.name}〉`); break;
        case 'bond': addLog(`羈絆發動！〈${e.card.name}〉`); break;
        case 'win': addLog(e.p < 0 ? '平手。' : e.p === hi ? '你贏了！' : '對手贏了。', 'ln-turn'); break;
        default: break;
      }
    }
  }

  /* ---------- 場上學者：大頭像＋劍形攻擊＋盾形信念＋1 個關鍵字 ---------- */
  function makeUnit(u, p) {
    const c = u.c, el = document.createElement('div');
    el.className = 'unit'; el.dataset.uid = u.uid; el.dataset.p = p; el.dataset.fac = c.fac || '-'; el.dataset.cid = c.id;
    el.innerHTML = `<div class="u-in"><div class="u-art">${artSVG(c)}</div></div><div class="u-kwbox"></div><span class="u-bd l">${swordB(0)}</span><span class="u-bd r">${shieldB(0)}</span><i class="u-sick" title="剛上場，下回合才能攻擊">Z</i><i class="u-stun" title="暈眩">暈</i><i class="u-shield"></i><i class="u-lock" aria-hidden="true"></i>`;
    el._u = {}; return el;
  }
  function updateUnit(el, u, p) {
    const a = E.effAtk(st, p, u), s = el._u;
    const aE = el.querySelector('.b-atk b'), hE = el.querySelector('.b-hp b');
    if (s.a !== a) { aE.textContent = a; if (s.a != null) bump(aE); s.a = a; }
    if (s.h !== u.hp) { hE.textContent = u.hp; if (s.h != null) bump(hE); s.h = u.hp; }
    el.querySelector('.b-atk').classList.toggle('up', a > u.c.atk);
    el.querySelector('.b-hp').classList.toggle('dn', u.hp < u.max); el.querySelector('.b-hp').classList.toggle('up', u.hp >= u.max && u.hp > u.c.hp);
    el.classList.toggle('is-sick', u.sick && !u.stun); el.classList.toggle('is-stun', u.stun > 0); el.classList.toggle('is-shield', !!u.shield);
    const k = topKw(u.kw) || ''; if (s.k !== k) { el.querySelector('.u-kwbox').innerHTML = k ? kwIcon(k) : ''; s.k = k; }
  }
  function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  function makeFurn(f) {
    const c = f.c, el = document.createElement('div');
    el.className = 'furn'; el.dataset.fid = f.fid; el.dataset.fac = c.fac; el.dataset.cid = c.id;
    el.innerHTML = `<div class="f-art">${artSVG(c)}</div><b class="f-dur"></b>`; el._f = {}; return el;
  }

  /* ---------- 手牌：精簡卡 ---------- */
  function compactCard(c) {
    const kw = (c.kw && c.kw.length) ? topKw(c.kw) : null;
    let stat = '', tag = '';
    if (c.type === 'scholar') stat = `<span class="u-bd l">${swordB(c.atk)}</span><span class="u-bd r">${shieldB(c.hp)}</span>`;
    else if (c.type === 'souvenir') tag = `<em class="cc-type">${c.tea ? '一次性' : '小物'}</em>${c.owner ? '<u class="cc-bond">羈絆</u>' : ''}`;
    else tag = `<em class="cc-type">家具</em>`;
    const art = c.tea ? '<b class="u-fb">茶</b>' : artSVG(c);
    return `<div class="cc" data-fac="${c.fac || '-'}" data-type="${c.type}"><i class="cc-cost">${c.cost}</i><div class="cc-art">${art}</div><div class="cc-name">${esc(c.name)}</div>${stat}${tag}${kw ? `<span class="cc-kw">${kwIcon(kw)}</span>` : ''}</div>`;
  }
  function renderHand() {
    const hand = st.p[hi].hand, old = handItems, out = []; let j = 0;
    for (const c of hand) {
      let k = -1; for (let q = j; q < old.length; q++) if (old[q].card === c && !old[q].gone) { k = q; break; }
      if (k >= 0) { for (let q = j; q < k; q++) old[q].el.remove(); out.push(old[k]); j = k + 1; }
      else {
        const el = document.createElement('div'); el.className = 'hc enter'; el.dataset.cid = c.id; el.innerHTML = compactCard(c);
        handEl.appendChild(el); out.push({ card: c, el }); setTimeout(() => { el.classList.remove('enter'); coachUpdate(); }, 720);
      }
    }
    for (let q = j; q < old.length; q++) old[q].el.remove();
    handItems = out; layoutHand();
  }
  function layoutHand() {
    const n = handItems.length, W = handEl.clientWidth, cw = handItems[0] ? handItems[0].el.offsetWidth || 90 : 90;
    const step = n > 1 ? Math.min(cw * 1.06, (W - cw - 12) / (n - 1)) : 0;
    handItems.forEach((it, i) => {
      const m = i - (n - 1) / 2;
      it.el.style.setProperty('--x', (m * step).toFixed(1) + 'px'); it.el.style.setProperty('--r', (m * 1.6).toFixed(2) + 'deg'); it.el.style.setProperty('--y', (m * m * 1.2).toFixed(1) + 'px');
      it.el.style.zIndex = i + 1; it.el.dataset.i = i;
    });
  }

  /* ---------- 畫面同步 ---------- */
  function renderHeroes() {
    for (const p of [hi, oi]) {
      const P = st.p[p], hp = heroOf[p].querySelector('.hp');
      if (hp.textContent !== String(Math.max(0, P.hp))) { hp.textContent = Math.max(0, P.hp); bump(hp); }
      heroOf[p].querySelector('.home').classList.toggle('low', P.hp <= 8);
      const g = manaOf[p].querySelector('.gems'); let h = '';
      const nG = p === hi ? 10 : Math.max(P.mx, 1);
      for (let i = 0; i < nG; i++) h += `<i class="${i < P.mana ? 'on' : i < P.mx ? 'used' : ''}"></i>`;
      if (g._h !== h) { g.innerHTML = h; g._h = h; }
      heroOf[p].classList.toggle('is-cur', st.cur === p && !st.over);
    }
    manaOf[hi].querySelector('.mana-n').textContent = `${st.p[hi].mana}/${st.p[hi].mx}`;
    const n = st.p[oi].hand.length;
    if (n !== ohandN) { ohandN = n; $('.ohand').innerHTML = '<i></i>'.repeat(n); }
  }
  function renderBoards() {
    const seen = new Set();
    for (const p of [hi, oi]) st.p[p].board.forEach((u, k) => {
      let el = unitEls.get(u.uid), fresh = false;
      if (!el) { el = makeUnit(u, p); unitEls.set(u.uid, el); fresh = true; names[u.uid] = u.c.name; }
      updateUnit(el, u, p);
      const slot = boardSlots[p][k]; if (el.parentNode !== slot) slot.appendChild(el);
      if (fresh) { el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 600); }
      seen.add(u.uid);
    });
    for (const [uid, el] of unitEls) if (!seen.has(uid)) { el.remove(); unitEls.delete(uid); }
    const fs = new Set();
    for (const p of [hi, oi]) st.p[p].furn.forEach((f, k) => {
      let el = furnEls.get(f.fid), fresh = false;
      if (!el) { el = makeFurn(f); furnEls.set(f.fid, el); fresh = true; }
      const d = el.querySelector('.f-dur'); if (el._f.d !== f.dur) { d.textContent = f.dur; if (el._f.d != null) bump(d); el._f.d = f.dur; }
      const slot = furnSlots[p][k]; if (el.parentNode !== slot) slot.appendChild(el);
      if (fresh) { el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 600); }
      fs.add(f.fid);
    });
    for (const [fid, el] of furnEls) if (!fs.has(fid)) { el.remove(); furnEls.delete(fid); }
    root.classList.toggle('has-furn', furnEls.size > 0);
  }
  function render() { renderHeroes(); renderBoards(); renderHand(); refreshUI(); }

  /* ---------- 可操作提示 ---------- */
  function legalNow() {
    L = { play: {}, hero: null, attack: {} };
    if (!myTurn()) return L;
    for (const a of E.legal(st)) { if (a.type === 'play') L.play[a.handIdx] = a; else if (a.type === 'hero') L.hero = a; else if (a.type === 'attack') L.attack[a.from] = a; }
    return L;
  }
  function ownerOnBoard(c) { return c.owner && st.p[hi].board.some(u => u.c.id === c.owner); }
  function refreshUI() {
    legalNow();
    const mine = myTurn(), mana = st.p[hi].mana;
    handItems.forEach((it, i) => {
      const c = it.card;
      it.el.classList.toggle('playable', !!L.play[i]);
      it.el.classList.toggle('poor', mine && c.cost > mana);
      it.el.classList.toggle('sel', !!mode && mode.idx === i && mode.k === 'play');
      it.el.classList.toggle('bond-on', !!ownerOnBoard(c));
    });
    const tg = mode && mode.targets ? mode.targets : null;
    const taunt = st.p[oi].board.some(u => u.kw.has('taunt'));
    for (const [uid, el] of unitEls) {
      const mineU = +el.dataset.p === hi;
      el.classList.toggle('can-act', mine && mineU && !!L.attack[uid] && !(mode && mode.t === 'attack'));
      el.classList.toggle('sel', !!mode && mode.t === 'attack' && mode.uid === uid);
      el.classList.remove('tgt', 'locked');
    }
    $$('.hero').forEach(h => h.classList.remove('tgt', 'locked'));
    if (tg) for (const t of tg) {
      if (t.kind === 'self') continue;
      const el = t.kind === 'unit' ? unitEls.get(t.uid) : heroOf[t.p]; if (el) el.classList.add('tgt');
    }
    if (mode && mode.t === 'attack' && taunt) {
      for (const u of st.p[oi].board) if (!u.kw.has('taunt')) { const el = unitEls.get(u.uid); if (el) el.classList.add('locked'); }
      heroOf[oi].classList.add('locked');
    }
    const hb = $('.hero-btn'); hb.disabled = !(mine && L.hero); hb.classList.toggle('ready', mine && !!L.hero);
    const anyAct = mine && (Object.keys(L.play).length || L.hero || Object.keys(L.attack).length);
    const eb = $('.end-btn'); eb.disabled = !mine; eb.classList.toggle('pulse', mine && !anyAct && !mode);
    root.classList.toggle('my-turn', mine);
    const tp = $('.turn-pill'); tp.textContent = st.over ? '結束' : st.cur === hi ? '你的回合' : '對手回合…'; tp.classList.toggle('me', st.cur === hi && !st.over);
    renderPrompt(); coachUpdate();
  }
  function renderPrompt() {
    const pr = $('.prompt'), tp = $('.turn-pill');
    if (!mode) { pr.hidden = true; tp.hidden = false; return; }
    pr.hidden = false; tp.hidden = true;
    let t = '', b = '';
    if (mode.t === 'hand') {
      t = mode.a ? `點場地，或按「出牌」` : mode.card.cost > st.p[hi].mana ? `靈感不夠（要 ${mode.card.cost}，只有 ${st.p[hi].mana}）` : '現在不能出';
      if (mode.a) b = `<button type="button" class="pill go sm" data-act="play">出牌</button>`;
    } else if (mode.t === 'target') {
      t = NEED[mode.need]; if (mode.targets.some(x => x.kind === 'self')) b = '<button type="button" class="pill go sm" data-act="self">選剛出場的自己</button>';
    } else if (mode.t === 'attack') t = st.p[oi].board.some(u => u.kw.has('taunt')) ? '有「守護」擋路，要先打它' : '點紅框的目標';
    b += `<button type="button" class="pill sm" data-act="cancel">取消</button>`;
    pr.querySelector('.pr-t').textContent = t; pr.querySelector('.pr-b').innerHTML = b;
  }
  function setMode(m) { mode = m; if (!m || m.t === 'attack' || m.t === 'target' || innerWidth < 760) hidePv(); else if (m.card) showPv(m.card, handItems[m.idx] ? handItems[m.idx].el : null, true); refreshUI(); }

  /* ---------- 浮出的完整卡（滑過／長按） ---------- */
  let pvId = null, pvHold = false;
  function showPv(c, anchor, isHand) {
    if (!c || c.id === 'tok') { return hidePv(); }
    if (mode && (mode.t === 'attack' || mode.t === 'target')) return hidePv();
    const narrow = innerWidth < 760; pvf.classList.toggle('center', narrow);
    if (narrow && !pvHold) return;   // 手機只有長按才開，且不遮蔽操作
    if (pvId !== c.id + (isHand ? 'h' : 'b')) {
      pvId = c.id + (isHand ? 'h' : 'b'); pvf.innerHTML = `<div class="pv-in">${fullCard(c, bestVer(save, c))}</div>`;
    }
    pvf.hidden = false;
    if (narrow) { pvf.style.transform = 'none'; return; }
    const r = anchor ? anchor.getBoundingClientRect() : null, W = innerWidth, H = innerHeight;
    const w = pvf.offsetWidth || 200, h = pvf.offsetHeight || 280;
    let x, y;
    if (W < 760 || !r) { x = (W - w) / 2; y = Math.max(8, root.getBoundingClientRect().top + 8); if (isHand && r) y = Math.max(8, r.top - h - 10); }
    else if (isHand) { x = r.left + r.width / 2 - w / 2; y = r.top - h - 12; }
    else { x = r.right + 14; y = r.top + r.height / 2 - h / 2; if (x + w > W - 8) x = r.left - w - 14; }
    x = Math.max(8, Math.min(W - w - 8, x)); y = Math.max(8, Math.min(H - h - 8, y));
    pvf.style.transform = `translate(${x}px,${y}px)`;
  }
  function hidePv() { pvf.hidden = true; pvId = null; pvHold = false; }
  pvf.addEventListener('click', hidePv);
  root.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch' || drag || innerWidth < 760) return;
    if (mode && (mode.t === 'attack' || mode.t === 'target')) return;
    const t = e.target.closest('.unit,.furn,.hc'); if (!t) return hidePvSoft();
    if (t.classList.contains('hc')) { const it = handItems.find(x => x.el === t); if (it) showPv(it.card, t, true); return; }
    const c = byId[t.dataset.cid]; if (t.classList.contains('unit')) { const f = E.findUnit(st, +t.dataset.uid); showPv(f ? f.u.c : c, t, false); } else showPv(c, t, false);
  });
  root.addEventListener('pointerout', e => { if (e.pointerType === 'touch') return; if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('.unit,.furn,.hc')) hidePvSoft(); });
  function hidePvSoft() { if (pvHold) return; if (!(mode && mode.card) || innerWidth < 760) hidePv(); else if (mode.card) showPv(mode.card, handItems[mode.idx] ? handItems[mode.idx].el : null, true); }
  // 長按（手機）
  let lp = null;
  root.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return; const t = e.target.closest('.unit,.furn,.hc'); if (!t) return;
    lp = setTimeout(() => { lp = null; if (drag && drag.on || mode && (mode.t === 'attack' || mode.t === 'target')) return; pvHold = true; if (t.classList.contains('hc')) { const it = handItems.find(x => x.el === t); if (it) showPv(it.card, t, true); } else { const f = t.dataset.uid && E.findUnit(st, +t.dataset.uid); showPv(f ? f.u.c : byId[t.dataset.cid], t, false); } }, 420);
  });
  const endLP = () => { if (lp) { clearTimeout(lp); lp = null; } };
  window.addEventListener('pointerup', endLP); window.addEventListener('pointercancel', endLP);

  /* ---------- 特效 ---------- */
  const rect = el => { const r = el.getBoundingClientRect(), b = root.getBoundingClientRect(); return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height, cx: r.left - b.left + r.width / 2, cy: r.top - b.top + r.height / 2 }; };
  function anim(el, kf, o) { try { return el.animate(kf, Object.assign({ fill: 'forwards', easing: 'cubic-bezier(.2,.8,.3,1)' }, o, { duration: (o.duration || 400) * TIME })).finished.catch(() => {}); } catch (e) { return Promise.resolve(); } }
  function floatText(target, text, cls) {
    if (!target) return; const r = rect(target);
    const d = document.createElement('div'); d.className = 'fnum ' + (cls || ''); d.textContent = text;
    const isU = target.classList.contains('unit') || target.classList.contains('furn');
    d.style.left = r.cx + 'px'; d.style.top = (isU ? r.y + 4 : r.cy) + 'px'; fxL.appendChild(d);
    anim(d, [{ transform: 'translate(-50%,-40%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-100%) scale(1.3)', opacity: 1, offset: .2 }, { transform: 'translate(-50%,-115%) scale(1.1)', opacity: 1, offset: .6 }, { transform: 'translate(-50%,-170%) scale(1)', opacity: 0 }], { duration: 1000 }).then(() => d.remove());
  }
  function shake(el) { if (el) anim(el, [{ transform: 'translateX(0)' }, { transform: 'translateX(-9px) rotate(-3deg)' }, { transform: 'translateX(9px) rotate(3deg)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 380 }); }
  function flash(el) { if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 500); } }
  async function lunge(fromUid, to) {
    const a = unitEls.get(fromUid), t = to === 'hero' ? null : unitEls.get(to); if (!a) return;
    const tgt = t || heroOf[+a.dataset.p === hi ? oi : hi]; if (!tgt) return;
    const ra = rect(a), rt = rect(tgt), dx = (rt.cx - ra.cx) * .72, dy = (rt.cy - ra.cy) * .72;
    a.style.zIndex = 30;
    await anim(a, [{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${-dx * .1}px,${-dy * .1}px) scale(1.05)`, offset: .22 }, { transform: `translate(${dx}px,${dy}px) scale(1.2)`, offset: .5 }, { transform: 'translate(0,0) scale(1)' }], { duration: 500, easing: 'ease-in-out' });
    a.style.zIndex = '';
  }
  function shatter(el) {
    if (!el) return; const r = rect(el); el.style.visibility = 'hidden';
    const polys = ['polygon(0 0,100% 0,50% 52%)', 'polygon(100% 0,100% 100%,52% 50%)', 'polygon(100% 100%,0 100%,50% 48%)', 'polygon(0 100%,0 0,48% 50%)'], dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    polys.forEach((pg, i) => {
      const c = el.cloneNode(true); c.className = 'unit ghost'; c.style.cssText = `position:absolute;left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;clip-path:${pg};margin:0`;
      fxL.appendChild(c);
      anim(c, [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${dirs[i][0] * r.w * .55 + (Math.random() - .5) * 24}px,${dirs[i][1] * r.h * .55 + 50}px) rotate(${(Math.random() - .5) * 80}deg)`, opacity: 0 }], { duration: 800 }).then(() => c.remove());
    });
  }
  async function reveal(card, p) {
    const f = rect($('.sdb-table')); const d = document.createElement('div'); d.className = 'reveal'; d.innerHTML = fullCard(card, p === hi ? bestVer(save, card) : 'normal');
    d.style.left = (f.w / 2) + 'px'; d.style.top = (f.h * 0.44) + 'px'; fxL.appendChild(d);
    const dir = p === hi ? 80 : -80;
    await anim(d, [{ transform: `translate(-50%,calc(-50% + ${dir}px)) scale(.5)`, opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .2 }, { transform: 'translate(-50%,-50%) scale(1.03)', opacity: 1, offset: .8 }, { transform: 'translate(-50%,-56%) scale(.9)', opacity: 0 }], { duration: p === hi ? 520 : 950 });
    d.remove();
  }
  function banner(text, sub, cls) {
    const d = document.createElement('div'); d.className = 'banner ' + (cls || ''); d.innerHTML = `<b>${esc(text)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`; fxL.appendChild(d);
    anim(d, [{ transform: 'translate(-50%,-50%) scaleX(.3)', opacity: 0 }, { transform: 'translate(-50%,-50%) scaleX(1)', opacity: 1, offset: .2 }, { transform: 'translate(-50%,-50%) scaleX(1)', opacity: 1, offset: .75 }, { transform: 'translate(-50%,-50%) scaleX(1.05)', opacity: 0 }], { duration: 1100 }).then(() => d.remove());
  }
  function confetti() {
    const cols = ['#c8452f', '#3d4f9e', '#1f8f84', '#c9952a', '#fffaf0'];
    for (let i = 0; i < 30; i++) {
      const d = document.createElement('i'); d.className = 'conf'; d.style.background = cols[i % 5]; d.style.left = (Math.random() * 100) + '%'; fxL.appendChild(d);
      anim(d, [{ transform: 'translateY(-20px) rotate(0)', opacity: 1 }, { transform: `translateY(${root.clientHeight + 40}px) rotate(${Math.random() * 720 - 360}deg)`, opacity: .9 }], { duration: 1800 + Math.random() * 1400, easing: 'ease-in' }).then(() => d.remove());
    }
  }
  async function animate(ev) {
    for (const e of ev) {
      if (destroyed) return;
      switch (e.t) {
        case 'turn': if (e.turn > 0 || !tutN) banner(e.p === hi ? '你的回合' : '對手的回合', null, e.p === hi ? 'me' : 'op'); if (e.turn > 0) await sleep(560 * TIME); break;
        case 'play': {
          const it = handItems.find(x => x.card === e.card && !x.gone && e.p === hi); if (it) { it.gone = true; it.el.classList.add('leaving'); }
          await reveal(e.card, e.p); break;
        }
        case 'bond': banner('羈絆發動！', e.card.name, 'bond'); await sleep(400 * TIME); break;
        case 'hero': floatText(heroOf[e.p], E.HEROES[e.hero].skill, 'f-gold'); await sleep(260 * TIME); break;
        case 'attack': await lunge(e.from, e.to); break;
        case 'damage': { const el = e.hero ? heroOf[e.p] : unitEls.get(e.uid); floatText(el, '-' + e.n, 'dmg'); shake(el); flash(el); break; }
        case 'heal': floatText(heroOf[e.p], '+' + e.n, 'heal'); break;
        case 'buff': floatText(unitEls.get(e.uid), `+${e.a}/+${e.h}`, 'f-gold'); break;
        case 'stun': floatText(unitEls.get(e.uid), '暈眩', 'misc'); break;
        case 'shield': if (e.on) floatText(unitEls.get(e.uid), '信念', 'misc'); else { const el = unitEls.get(e.uid); floatText(el, '擋下', 'misc'); shake(el); } break;
        case 'mana': floatText(manaOf[e.p], '+' + e.n + ' 靈感', 'f-gold'); break;
        case 'fatigue': floatText(heroOf[e.p], '疲勞 -' + e.n, 'dmg'); break;
        case 'death': shatter(unitEls.get(e.uid)); await sleep(160 * TIME); break;
        case 'furn_tick': { const el = furnEls.get(e.fid); if (el) anim(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 300 }); break; }
        default: break;
      }
    }
    await sleep(180 * TIME);
  }

  /* ---------- 教練（教學引導＋新手提示泡泡） ---------- */
  const coachEl = $('.coach'), spot = $('.spot'), arrow = $('.arrow'), bub = $('.bub'), trail = $('.hand-trail');
  let cstep = null, trailAnim = null, hintSeen = {}, hintCur = null, hintTimer = 0, tutFlags = {}, infoDone = {};
  if (useHints) hintSeen = (save && save.hintSeen) || {};
  const firstPlayable = (pref) => {
    const idxs = Object.keys(L.play).map(Number).sort((a, b) => a - b);
    if (pref) { const f = idxs.find(i => pref(handItems[i].card)); if (f != null) return f; }
    return idxs[0];
  };
  /* 教學步驟：回傳 {text, focus:Element, to:Element?, ok:fn(target)->bool, info:bool, side} */
  function tutStep() {
    if (!myTurn() || modal && !modal.hidden) return null;
    const P = st.p[hi], En = st.p[oi];
    const eb = $('.end-btn');
    const lane = rowOf[hi];
    // 模式中
    if (mode && mode.t === 'attack') {
      const taunt = En.board.find(u => u.kw.has('taunt'));
      const tgtU = taunt || En.board[0];
      if (tgtU) { const el = unitEls.get(tgtU.uid); return { text: taunt ? '對手有「守護」擋路，只能先打它！' : '再點對手的學者', focus: el, ok: t => el.contains(t) }; }
      return { text: '沒人擋路了，點對手的家園！', focus: heroOf[oi], ok: t => heroOf[oi].contains(t) };
    }
    if (mode && mode.t === 'target') {
      const t0 = mode.targets.find(x => x.kind === 'unit');
      if (t0) { const el = unitEls.get(t0.uid); return { text: '小物的效果要選目標：點這位敵方學者', focus: el, ok: t => el.contains(t) }; }
    }
    if (mode && mode.t === 'hand' && mode.a) {
      const hc = handItems[mode.idx].el;
      return { text: '點一下場地，卡就上場了', focus: lane, to: null, ok: t => lane.contains(t) || hc.contains(t) || !!t.closest('.prompt [data-act=play]') };
    }
    // 教學 2：靈感說明（一次）
    if (tutN === 2 && !infoDone.mana) {
      const poor = handItems.findIndex(it => it.card.cost > P.mana);
      if (poor >= 0 && st.turn === 0) return { text: `靈感是出牌的錢：你現在有 ${P.mana} 顆。費用 ${handItems[poor].card.cost} 的牌變灰了，先不能出`, focus: manaOf[hi], info: true, key: 'mana', ok: t => !!t.closest('.bub') };
    }
    if (tutN === 3 && !infoDone.bond) {
      const sv = handItems.findIndex(it => it.card.type === 'souvenir');
      if (sv >= 0 && ownerOnBoard(handItems[sv].card) && L.play[sv]) { const el = handItems[sv].el; return { text: '紀念小物：本人在場時，「羈絆」會發光，多一個效果！', focus: el, info: true, key: 'bond', ok: t => !!t.closest('.bub') }; }
    }
    // 攻擊優先
    const atkIds = Object.keys(L.attack).map(Number);
    if (atkIds.length) { const el = unitEls.get(atkIds[0]); return { text: '點你的學者，讓他去攻擊', focus: el, ok: t => el.contains(t) }; }
    // 出牌
    let idx;
    if (tutN === 3) {
      const scholarIdx = Object.keys(L.play).map(Number).find(i => handItems[i].card.type === 'scholar' && handItems[i].card.id === 's_kerschensteiner');
      const souvIdx = Object.keys(L.play).map(Number).find(i => handItems[i].card.type === 'souvenir');
      idx = P.board.some(u => u.c.id === 's_kerschensteiner') ? (souvIdx != null ? souvIdx : firstPlayable()) : (scholarIdx != null ? scholarIdx : firstPlayable());
    } else idx = firstPlayable();
    if (idx != null) {
      const hc = handItems[idx].el, c = handItems[idx].card;
      return { text: c.type === 'souvenir' ? '把紀念小物拖到場上（或點它再點場地）' : '把卡片拖到場上（或點它再點場地）', focus: hc, to: lane, ok: t => hc.contains(t) || lane.contains(t) || !!t.closest('.prompt'), drag: true };
    }
    return { text: '沒事可做了，點「結束回合」', focus: eb, ok: t => eb.contains(t) };
  }
  /* 一般對戰的情境提示 */
  function hintStep() {
    if (!useHints || !myTurn() || mode || modal && !modal.hidden) return null;
    const P = st.p[hi];
    const mk = (key, text, focus, extra) => hintSeen[key] ? null : Object.assign({ key, text, focus, hint: true }, extra);
    const atkIds = Object.keys(L.attack).map(Number);
    if (Object.keys(L.play).length) { const i = firstPlayable(); const h = mk('play', '發光的牌可以出：拖到場上，或點牌再點場地', handItems[i].el, { to: rowOf[hi], drag: true }); if (h) return h; }
    if (atkIds.length) { const h = mk('attack', '點你的學者，再點紅框的目標來攻擊', unitEls.get(atkIds[0])); if (h) return h; }
    if (!Object.keys(L.play).length && !atkIds.length && !L.hero) { const h = mk('end', '沒事可做了，點「結束回合」', $('.end-btn')); if (h) return h; }
    return null;
  }
  function coachHide() {
    spot.hidden = true; arrow.hidden = true; bub.hidden = true; trail.hidden = true; if (trailAnim) { trailAnim.cancel(); trailAnim = null; }
    root.classList.remove('coaching'); cstep = null;
  }
  function placeBubble(r, text, okBtn, focusEl) {
    bub.hidden = false; bub.querySelector('.bub-t').textContent = text; bub.querySelector('[data-act=coach-ok]').hidden = !okBtn;
    const R = root.getBoundingClientRect(), bw = Math.min(300, R.width - 24); bub.style.width = bw + 'px';
    const bh = bub.offsetHeight || 70; let x = r.cx - bw / 2, y;
    const below = r.cy < R.height * 0.5; y = below ? r.y + r.h + 56 : r.y - bh - 56;
    if (!below && focusEl && focusEl.classList.contains('hc')) { const m = rect(manaOf[hi]); y = Math.min(y, m.y - bh - 10); }
    x = Math.max(8, Math.min(R.width - bw - 8, x)); y = Math.max(8, Math.min(R.height - bh - 8, y));
    bub.style.transform = `translate(${x}px,${y}px)`;
    return below;
  }
  function coachUpdate() {
    if (destroyed || finished) return;
    if (drag && drag.on) { coachHide(); return; }
    legalNow();
    let s = tutN ? tutStep() : hintStep();
    if (!s || !s.focus || !s.focus.isConnected) { coachHide(); return; }
    cstep = s; root.classList.add('coaching');
    const r = rect(s.focus), pad = 7;
    spot.hidden = false; spot.style.width = (r.w + pad * 2) + 'px'; spot.style.height = (r.h + pad * 2) + 'px'; spot.style.transform = `translate(${r.x - pad}px,${r.y - pad}px)`;
    spot.classList.toggle('soft', !!s.hint);
    const below = placeBubble(r, s.text, !!s.info, s.focus);
    // 箭頭
    arrow.hidden = false; const R = root.getBoundingClientRect();
    arrow.style.transform = `translate(${r.cx - 18}px,${below ? r.y + r.h + 6 : r.y - 42}px) rotate(${below ? 0 : 180}deg)`;
    arrow.classList.toggle('flip', !below);
    // 拖曳示意
    if (s.drag && s.to && s.focus) {
      const t = rect(s.to); trail.hidden = false;
      trail.style.transform = `translate(${r.cx - 16}px,${r.cy - 16}px)`;
      if (trailAnim) trailAnim.cancel();
      trailAnim = trail.animate([{ transform: `translate(${r.cx - 16}px,${r.cy - 16}px) scale(1)`, opacity: 0 }, { transform: `translate(${r.cx - 16}px,${r.cy - 16}px) scale(1)`, opacity: 1, offset: .15 }, { transform: `translate(${t.cx - 16}px,${t.cy - 16}px) scale(1)`, opacity: 1, offset: .75 }, { transform: `translate(${t.cx - 16}px,${t.cy - 16}px) scale(.9)`, opacity: 0 }], { duration: 1800 * Math.max(TIME, .5), iterations: Infinity, easing: 'ease-in-out' });
      arrow.hidden = true;
    } else { trail.hidden = true; if (trailAnim) { trailAnim.cancel(); trailAnim = null; } }
    if (s.hint) {
      if (hintCur !== s.key) { hintCur = s.key; clearTimeout(hintTimer); hintTimer = setTimeout(() => { hintSeen[s.key] = 1; persistHints(); coachUpdate(); }, 7000); }
    }
  }
  function persistHints() { if (save) { save.hintSeen = Object.assign(save.hintSeen || {}, hintSeen); if (store && store.commit) store.commit(); } }
  function dismissHint() { if (cstep && cstep.hint) { hintSeen[cstep.key] = 1; persistHints(); hintCur = null; clearTimeout(hintTimer); coachUpdate(); } }
  // 教學：擋掉不在亮區內的操作
  function blocked(target) {
    if (!tutN || !cstep || cstep.hint) return false;
    if (target.closest('.modal') || target.closest('.logpanel')) return false;
    if (cstep.ok(target)) return false;
    nudge(); return true;
  }
  function nudge() { spot.classList.remove('nudge'); void spot.offsetWidth; spot.classList.add('nudge'); bub.classList.remove('nudge'); void bub.offsetWidth; bub.classList.add('nudge'); }

  /* ---------- 執行行動 ---------- */
  async function perform(a) {
    mode = null; hidePv();
    let ev;
    try { ev = E.act(st, a); } catch (err) { console.warn('行動失敗', err.message); render(); return false; }
    logEvents(ev); busy = true; refreshUI();
    await animate(ev);
    if (a.type === 'end' && ev.some(x => x.t === 'turn_end' && x.p === hi)) turnsMine++;
    render();
    return ev;
  }
  async function after() {
    if (destroyed) return;
    if (st.over) return finish();
    if (st.cur === hi) { busy = false; refreshUI(); } else await aiTurn();
  }
  async function aiTurn() {
    busy = true; refreshUI(); await sleep(500 * TIME);
    for (let k = 0; k < 150 && !destroyed && !st.over && st.cur === oi; k++) {
      const a = tutN ? { type: 'end' } : AI.next(st, level);
      const ok = await perform(a);
      if (!ok) { await perform({ type: 'end' }); break; }
      if (a.type === 'end') break;
      await sleep(260 * TIME);
    }
    return after();
  }
  async function humanAct(a) {
    if (!myTurn()) return;
    const ev = await perform(a);
    if (!ev) { busy = false; refreshUI(); return; }
    if (st.over) return finish();
    if (a.type === 'end') return after();
    if (useQuiz && a.type === 'play' && !st.p[hi].quizUsed) {
      const s = ev.find(x => x.t === 'summon' && !x.tok && x.p === hi);
      if (s) { busy = true; refreshUI(); await offerQuiz(s.uid, s.card); busy = false; if (st.over) return finish(); refreshUI(); return; }
    }
    busy = false; refreshUI();
  }

  /* ---------- 學問一擊 ---------- */
  function pickQuiz(card) {
    const Q = window.SD_QUIZ, secs = card.secs || [];
    let pool = Q.filter(q => q.secs && q.secs.some(s => secs.includes(s)));
    if (!pool.length) pool = Q.filter(q => q.secs && q.secs.some(s => s.startsWith(card.fac)));
    if (!pool.length) pool = Q;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function offerQuiz(uid, card) {
    return new Promise(resolve => {
      const q = pickQuiz(card);
      const done = async (ok, answered) => {
        if (answered) {
          if (store && store.recordQuiz) store.recordQuiz(q.id, ok);
          else if (save) { save.quiz = save.quiz || {}; const r = save.quiz[q.id] || { ok: 0, ng: 0, last: 0 }; if (ok) r.ok++; else r.ng++; r.last = Date.now(); save.quiz[q.id] = r; }
          const ev = E.act(st, { type: 'quiz', uid, ok }); logEvents(ev); await animate(ev); render();
        }
        modal.hidden = true; modal.innerHTML = ''; resolve();
      };
      modal.hidden = false;
      modal.innerHTML = `<div class="dlg quiz"><h3>學問一擊</h3><p class="q-sub">答對〈${esc(card.name)}〉 +1/+1（答錯不扣）</p><div class="q-ask"><button type="button" class="pill go" data-q="go">挑戰</button><button type="button" class="pill" data-q="skip">略過</button></div><div class="q-body" hidden></div></div>`;
      const d = modal.querySelector('.dlg');
      d.addEventListener('click', e => {
        const b = e.target.closest('[data-q]'); if (!b) return;
        if (b.dataset.q === 'skip') return done(false, false);
        if (b.dataset.q === 'go') {
          d.querySelector('.q-ask').hidden = true; const body = d.querySelector('.q-body'); body.hidden = false;
          body.innerHTML = `<p class="q-q">${esc(q.q)}</p><div class="q-opts">${q.opts.map((o, i) => `<button type="button" class="opt" data-q="a" data-i="${i}"><i>${'ABCD'[i] || i + 1}</i><span>${esc(o)}</span></button>`).join('')}</div>`;
          d.scrollTop = 0; return;
        }
        if (b.dataset.q === 'a') {
          const i = +b.dataset.i, ok = q.ans === 'all' || i === q.ans, body = d.querySelector('.q-body');
          body.querySelectorAll('.opt').forEach((o, k) => { o.disabled = true; if (q.ans === 'all' || k === q.ans) o.classList.add('right'); else if (k === i) o.classList.add('wrong'); });
          body.insertAdjacentHTML('beforeend', `<div class="q-res ${ok ? 'ok' : 'ng'}"><b>${ok ? '答對了！' : '再接再厲'}</b><p>${esc(q.exp || '')}</p><button type="button" class="pill go" data-q="next">繼續</button></div>`);
          d.dataset.ok = ok ? 1 : 0; return;
        }
        if (b.dataset.q === 'next') done(d.dataset.ok === '1', true);
      });
    });
  }

  /* ---------- 結束：卡包飛進右上角 ---------- */
  const PACK = '<div class="pack"><i class="pk-star"></i><b>學者卡包</b></div>';
  function finish() {
    if (finished) return; finished = true; busy = true; mode = null; coachHide(); refreshUI();
    const win = st.win === hi, draw = st.win === -1;
    const result = { win, draw, turns: turnsMine, log: logLines.slice(), byValue: !!st.byValue, hp: st.p[hi].hp, tutorial: tutN || 0 };
    if (win) confetti();
    const giveReward = win && opts.reward !== false;
    setTimeout(async () => {
      if (destroyed) return;
      const cls = draw ? 'is-draw' : win ? 'is-win' : 'is-lose';
      modal.hidden = false;
      modal.innerHTML = `<div class="dlg end ${cls}"><div class="seal-big">${draw ? '和' : win ? '勝' : '敗'}</div><h3>${tutN && win ? `教學 ${tutN} 完成！` : draw ? '平手！雙方家園同時倒下' : win ? '你守住了知識家園！' : '家園失守了…'}</h3>${giveReward ? '<p class="rw-t">獲得 1 包卡包</p><div class="packslot"></div>' : ''}<div class="q-ask"><button type="button" class="pill go" data-e="leave" ${giveReward ? 'disabled' : ''}>${esc(opts.endLabel || (win ? '收下' : '離開'))}</button></div></div>`;
      const btn = modal.querySelector('[data-e]');
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        const pk = modal.querySelector('.pack');
        if (pk) {   // 卡包飛進右上角
          const r = pk.getBoundingClientRect(), b = root.getBoundingClientRect();
          const c = pk.cloneNode(true); c.style.cssText = `position:absolute;left:${r.left - b.left}px;top:${r.top - b.top}px;z-index:95;margin:0`; root.appendChild(c); pk.style.visibility = 'hidden';
          await anim(c, [{ transform: 'translate(0,0) scale(1) rotate(0)', opacity: 1 }, { transform: `translate(${b.width - r.left + b.left - 70}px,${-(r.top - b.top) + 10}px) scale(.25) rotate(25deg)`, opacity: .9 }], { duration: 750, easing: 'cubic-bezier(.5,0,.8,.4)' });
          c.remove();
        }
        if (onEnd) onEnd(result);
      });
      if (giveReward) {
        const slot = modal.querySelector('.packslot'); slot.innerHTML = PACK; const pk = slot.firstChild;
        await anim(pk, [{ transform: 'translateY(-160px) scale(.3) rotate(-20deg)', opacity: 0 }, { transform: 'translateY(0) scale(1.15) rotate(6deg)', opacity: 1, offset: .5 }, { transform: 'translateY(0) scale(1) rotate(-3deg)', opacity: 1, offset: .75 }, { transform: 'translateY(0) scale(1) rotate(0)', opacity: 1 }], { duration: 900 });
        await anim(pk, [{ transform: 'translateX(0) rotate(0)' }, { transform: 'translateX(-6px) rotate(-4deg)' }, { transform: 'translateX(6px) rotate(4deg)' }, { transform: 'translateX(0)' }], { duration: 400, fill: 'none' });
        btn.disabled = false;
      }
    }, win ? 900 : 700);
    ctrl.result = result;
  }

  /* ---------- 輸入 ---------- */
  const hcIndex = el => handItems.findIndex(x => x.el === el.closest('.hc'));
  function selectHand(i) {
    const it = handItems[i], a = L.play[i];
    if (a && a.need && a.targets.length) return setMode({ t: 'target', k: 'play', a, idx: i, card: it.card, need: a.need, targets: a.targets });
    setMode({ t: 'hand', k: 'play', idx: i, card: it.card, a });
  }
  function doTarget(t) {
    const a = mode.a; mode = null;
    if (a.type === 'play') humanAct({ type: 'play', handIdx: a.handIdx, target: t }); else if (a.type === 'hero') humanAct({ type: 'hero', target: t });
  }
  const sameT = (t, el) => t.kind === 'hero' ? el.classList.contains('hero') && +el.dataset.hero === t.p : el.classList.contains('unit') && +el.dataset.uid === t.uid;
  root.addEventListener('click', e => {
    if (blocked(e.target)) { e.stopPropagation(); return; }
    if (cstep && cstep.hint) dismissHint();
    const actBtn = e.target.closest('[data-act]');
    if (actBtn) return onAct(actBtn.dataset.act);
    if (!myTurn()) return;
    const hc = e.target.closest('.hc');
    if (hc) {
      if (dragged) { dragged = false; return; }
      const i = hcIndex(hc);
      if (!L.play[i]) { poorHint(i); }
      if (mode && mode.t === 'hand' && mode.idx === i && mode.a) return humanAct({ type: 'play', handIdx: i, target: undefined });
      return selectHand(i);
    }
    const unit = e.target.closest('.unit'), hero = e.target.closest('.hero'), tgtEl = unit || hero;
    if (mode && mode.targets && tgtEl) {
      if (tgtEl.classList.contains('locked')) { floatText(tgtEl, '要先打守護', 'misc'); return; }
      const t = mode.targets.find(x => sameT(x, tgtEl));
      if (t) { if (mode.t === 'attack') { const from = mode.uid; mode = null; return humanAct({ type: 'attack', from, to: t }); } return doTarget(t); }
    }
    if (mode && mode.t === 'hand' && mode.a && (e.target.closest('.board-me') || e.target.closest('.furn-me'))) return humanAct({ type: 'play', handIdx: mode.idx });
    if (unit && +unit.dataset.p === hi) {
      const uid = +unit.dataset.uid;
      if (mode && mode.t === 'attack' && mode.uid === uid) return setMode(null);
      if (L.attack[uid]) return setMode({ t: 'attack', uid, targets: L.attack[uid].targets });
      if (unit.classList.contains('is-sick')) floatText(unit, '剛上場，下回合才能攻擊', 'misc');
    }
    if (mode && !e.target.closest('.prompt')) setMode(null);
  });
  function poorHint(i) {
    const c = handItems[i].card, P = st.p[hi];
    if (c.cost > P.mana) { floatText(manaOf[hi], `靈感不夠：要 ${c.cost}，有 ${P.mana}`, 'misc'); shake(manaOf[hi]); }
  }
  function onAct(a) {
    if (a === 'end') { if (myTurn()) humanAct({ type: 'end' }); }
    else if (a === 'cancel') setMode(null);
    else if (a === 'play') { if (mode && mode.a) humanAct({ type: 'play', handIdx: mode.idx }); }
    else if (a === 'self') { if (mode && mode.targets) { const t = mode.targets.find(x => x.kind === 'self'); if (t) doTarget(t); } }
    else if (a === 'hero') {
      if (!myTurn() || !L.hero) return;
      const h = L.hero; if (h.need && h.targets.length) setMode({ t: 'target', k: 'hero', a: h, need: h.need, targets: h.targets, card: null }); else humanAct({ type: 'hero' });
    } else if (a === 'log') { const lp = $('.logpanel'); lp.hidden = !lp.hidden; }
    else if (a === 'resign') resignDlg();
    else if (a === 'coach-ok') { if (cstep && cstep.key) { infoDone[cstep.key] = 1; coachUpdate(); } }
  }
  function resignDlg() {
    if (finished) return;
    modal.hidden = false;
    modal.innerHTML = `<div class="dlg"><h3>要投降嗎？</h3><p>這局會算作落敗。</p><div class="q-ask"><button type="button" class="pill" data-r="no">繼續打</button><button type="button" class="pill go" data-r="yes">投降</button></div></div>`;
    modal.querySelector('[data-r=no]').onclick = () => { modal.hidden = true; modal.innerHTML = ''; };
    modal.querySelector('[data-r=yes]').onclick = () => { modal.hidden = true; modal.innerHTML = ''; $('.logpanel').hidden = true; st.p[hi].hp = 0; st.over = true; st.win = oi; addLog('你投降了。', 'ln-turn'); finish(); };
  }
  document.addEventListener('keydown', keyH);
  function keyH(e) { if (!root.isConnected) return document.removeEventListener('keydown', keyH); if (e.key === 'Escape' && mode) setMode(null); }

  /* 拖曳出牌：把卡拖到場地上放開 */
  let dragged = false, drag = null;
  handEl.addEventListener('pointerdown', e => {
    const hc = e.target.closest('.hc'); if (!hc || !myTurn()) return;
    if (blocked(hc)) { e.stopPropagation(); return; }
    drag = { el: hc, x: e.clientX, y: e.clientY, on: false, i: hcIndex(hc), id: e.pointerId };
  });
  window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
  const overField = y => y < rowOf[hi].getBoundingClientRect().bottom + 20;
  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on && Math.hypot(dx, dy) > 14 && dy < 0) { drag.on = true; drag.el.classList.add('dragging'); hidePv(); coachHide(); if (lp) { clearTimeout(lp); lp = null; } try { drag.el.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } }
    if (drag.on) { drag.el.style.setProperty('--dx', dx + 'px'); drag.el.style.setProperty('--dy', dy + 'px'); root.classList.toggle('drop-ready', overField(e.clientY) && !!L.play[drag.i]); }
  }
  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; if (!d.on) return;
    dragged = true; setTimeout(() => { dragged = false; }, 60);
    d.el.classList.remove('dragging'); d.el.style.removeProperty('--dx'); d.el.style.removeProperty('--dy'); root.classList.remove('drop-ready');
    if (overField(e.clientY)) {
      const a = L.play[d.i];
      if (!a) { poorHint(d.i); return selectHand(d.i); }
      if (a.need && a.targets.length) return setMode({ t: 'target', k: 'play', a, idx: d.i, card: handItems[d.i].card, need: a.need, targets: a.targets });
      humanAct({ type: 'play', handIdx: d.i });
    }
  }
  const onResize = () => { layoutHand(); coachUpdate(); };
  window.addEventListener('resize', onResize);

  /* ---------- 啟動 ---------- */
  const ctrl = {
    state: st, root, hi, oi,
    destroy() { destroyed = true; clearTimeout(hintTimer); document.removeEventListener('keydown', keyH); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); window.removeEventListener('resize', onResize); window.removeEventListener('pointerup', endLP); root.remove(); },
    get busy() { return busy; }, get mode() { return mode; }, get step() { return cstep; }, result: null
  };
  window.__sdb = ctrl;
  (async function boot() {
    names[0] = ''; render(); logEvents(st.ev.slice());
    addLog(meFirst ? '你先攻（第一回合不抽牌）。' : '對手先攻，你後攻，多拿一杯熱茶。', 'ln-turn');
    if (!tutN) banner(meFirst ? '你先攻' : '對手先攻', '學者對決');
    await sleep((tutN ? 400 : 1200) * TIME);
    after();
  })();
  return ctrl;
}
window.SDBattle = { start };
})();
