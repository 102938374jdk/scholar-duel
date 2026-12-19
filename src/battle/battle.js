/* 《學者對決》對戰畫面。window.SDBattle.start(container, opts, onEnd)
   opts: {deckA, heroA, deckB, heroB, aiLevel:'easy'|'normal'|'hard', quiz:bool, save, first:'me'|'ai', debug}
   onEnd({win, turns, log})。只用 transform／opacity 做動畫；不用 alert／confirm。 */
(function () {
'use strict';
const E = window.SDEngine, AI = window.SDAI;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const FACN = { chi: '文學院', edu: '哲思院', dev: '心理院', cur: '課程院', mentor: '導師', '-': '' };
const KW = { taunt: ['守', '守護', '對手必須先攻擊它'], charge: ['搶', '搶答', '上場當回合就能攻擊'], windfury: ['連', '連問', '每回合可攻擊兩次'],
  grow: ['長', '成長', '回合結束時 +1/+1（最多 3 次）'], lifesteal: ['感', '共感', '造成多少傷害，家園回復多少'], shield: ['信', '信念', '抵擋第一次傷害'], inspire: ['鼓', '鼓舞', '其他我方學者 +1 攻擊'] };
const NEED = { enemyUnit: '選擇 1 位敵方學者', enemyAny: '選擇 1 個目標（敵方學者或敵方家園）', allyUnit: '選擇 1 位我方學者' };
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const TIME = reduce ? 0.3 : 1;

/* ---------- 圖 ---------- */
function artSVG(c) {
  try {
    if ((c.tok || c.id === 'tok') && c.art) { try { return `<svg viewBox="42 -2 76 66" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g transform="translate(${80 - 32 * 1.18} 8) scale(1.18)"><g ${H3G0}>${h3Cut(kPersonArt(c.art, 'talk'), 5.4, .8)}</g></g></svg>`; } catch (e) { /* 改用剪影 */ } }
    if (c.tok || c.id === 'tok') return `<svg viewBox="0 0 100 70" aria-hidden="true"><circle cx="50" cy="30" r="14" fill="#fffdf6" stroke="#6e4b3a" stroke-width="2"/><path d="M26 66c0-16 11-24 24-24s24 8 24 24z" fill="#fffdf6" stroke="#6e4b3a" stroke-width="2"/></svg>`;
    if (c.type === 'scholar') return `<svg viewBox="-12 -14 124 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${h3Char(c.art, '', '')}</svg>`;
    if (c.type === 'souvenir') return `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${h3IconG(c.art, 80 - 32 * 1.12, 50 - 34 * 1.12, 1.12, true)}</svg>`;
    if (c.type === 'furniture') return `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${h3FurnG(c.art, 80 - 32 * 1.22, 50 - 36 * 1.22, 1.22)}</svg>`;
  } catch (e) { /* 缺繪圖腳本時改用文字 */ }
  return `<b class="u-fb">${esc((c.name || '?')[0])}</b>`;
}
function heroArt(key) {
  try {
    const c = (window.SD_CARDS || []).find(x => x.hero === key || x.id === 'm_' + key);
    if (c) return `<svg viewBox="42 -2 76 66" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g transform="translate(${80 - 32 * 1.18} 8) scale(1.18)"><g ${H3G0}>${h3Cut(kPersonArt(c.art, 'talk'), 5.4, .8)}</g></g></svg>`;
  } catch (e) { /* ignore */ }
  const H = E.HEROES[key]; return `<b class="u-fb">${esc(H ? H.name[0] : '?')}</b>`;
}
function bestVer(save, c) {
  const e = save && save.coll && save.coll[c.id]; if (!e) return 'normal';
  return e.gold ? 'gold' : e.full ? 'full' : e.holo ? 'holo' : 'normal';
}
function cardHTML(c, ver, big) {
  if (c.tea) return `<div class="card tea-card is-mini"><b>一杯熱茶</b><i>${c.cost}</i><span>本回合 +1 靈感<br>抽 1 張</span></div>`;
  if (c.id === 'tok' || c.tok) return `<div class="card tea-card is-mini"><b>學生</b><i>0</i><span>${c.atk}/${c.hp}</span></div>`;
  if (window.SDCard) return window.SDCard.html(c, ver || 'normal', big ? {} : { mini: true });
  return `<div class="card tea-card is-mini"><b>${esc(c.name)}</b><i>${c.cost}</i><span>${esc(c.text || '')}</span></div>`;
}

/* ---------- 開始 ---------- */
function start(container, opts, onEnd) {
  opts = opts || {};
  const cards = window.SD_CARDS, store = opts.save || null;
  const save = store && store.recordQuiz ? store.get() : store;   // 相容 SDStore 或純物件
  const level = opts.aiLevel || 'normal';
  const useQuiz = !!opts.quiz && Array.isArray(window.SD_QUIZ) && window.SD_QUIZ.length > 0;
  const meFirst = opts.first === 'me' ? true : opts.first === 'ai' ? false : Math.random() < 0.5;
  const hi = meFirst ? 0 : 1, oi = 1 - hi;
  const facs = ['chi', 'edu', 'dev', 'cur'];
  const deckMe = opts.deckA, deckAi = opts.deckB && opts.deckB.length ? opts.deckB : AI.buildDeck(cards, facs[Math.floor(Math.random() * 4)]);
  const heroAi = opts.heroB || ['h_lin', 'h_kai', 'h_qing', 'h_yu'][Math.floor(Math.random() * 4)];
  const st = E.newGame({ deckA: meFirst ? deckMe : deckAi, deckB: meFirst ? deckAi : deckMe, heroA: meFirst ? opts.heroA : heroAi, heroB: meFirst ? heroAi : opts.heroA, seed: opts.seed, cards });
  const byId = {}; cards.forEach(c => byId[c.id] = c); byId.tea = E.TEA;

  container.innerHTML = '';
  const root = document.createElement('div'); root.className = 'sdb'; container.appendChild(root);
  root.innerHTML = `
<div class="sdb-table">
 <div class="row row-opp">
  <section class="pane pane-opp" aria-label="對手">
   <div class="hero" data-hero="${oi}" tabindex="-1"><div class="hero-av"></div><div class="hero-info"><b class="hero-name"></b><span class="hero-skill"></span></div><div class="home" title="家園耐久"><i class="home-ico"></i><span class="home-t">家園耐久</span><b class="hp">25</b></div></div>
   <div class="meta"><div class="mana" title="靈感"><span class="gems"></span><b class="mana-n"></b></div><span class="deck-n"></span></div>
   <div class="ohand" aria-hidden="true"></div>
  </section>
  <div class="lane lane-opp"><div class="furn-row"></div><div class="board-row"></div></div>
 </div>
 <div class="strip">
  <div class="turn-ind"><b class="ti-main"></b><span class="ti-sub"></span></div>
  <div class="insp" aria-live="polite"><div class="insp-t"></div></div>
  <div class="prompt" hidden><span class="pr-t"></span><span class="pr-b"></span></div>
  <button type="button" class="pill end-btn" data-act="end">結束回合</button>
 </div>
 <div class="row row-me">
  <section class="pane pane-me" aria-label="我方">
   <div class="hero" data-hero="${hi}" tabindex="-1"><div class="hero-av"></div><div class="hero-info"><b class="hero-name"></b><span class="hero-skill"></span></div><div class="home" title="家園耐久"><i class="home-ico"></i><span class="home-t">家園耐久</span><b class="hp">25</b></div></div>
   <div class="meta"><div class="mana" title="靈感"><span class="gems"></span><b class="mana-n"></b></div><span class="deck-n"></span></div>
   <button type="button" class="pill hero-btn" data-act="hero"></button>
  </section>
  <div class="lane lane-me"><div class="board-row"></div><div class="furn-row"></div></div>
 </div>
 <div class="sdb-hand" aria-label="手牌"></div>
</div>
<aside class="sdb-side"><div class="pv"><div class="pv-card"></div><p class="pv-hint">滑過卡片可放大，滑鼠在大卡上移動會傾斜</p></div><div class="log" aria-label="戰鬥紀錄"></div></aside>
<div class="tools"><button type="button" class="pill sm" data-act="log">紀錄</button><button type="button" class="pill sm" data-act="resign">投降</button></div>
<div class="sdfx" aria-hidden="true"></div>
<div class="modal" hidden></div>`;
  const $ = s => root.querySelector(s);
  const $$ = s => Array.from(root.querySelectorAll(s));
  const fxL = $('.sdfx'), handEl = $('.sdb-hand'), logEl = $('.log'), modal = $('.modal');
  const lane = { [hi]: $('.lane-me'), [oi]: $('.lane-opp') };
  const pane = { [hi]: $('.pane-me'), [oi]: $('.pane-opp') };
  const boardSlots = {}, furnSlots = {};
  [hi, oi].forEach(p => {
    const br = lane[p].querySelector('.board-row'), fr = lane[p].querySelector('.furn-row');
    br.innerHTML = '<div class="slot"></div>'.repeat(5); fr.innerHTML = '<div class="fslot"></div>'.repeat(2);
    boardSlots[p] = Array.from(br.children); furnSlots[p] = Array.from(fr.children);
  });
  // 導師
  [hi, oi].forEach(p => {
    const k = st.p[p].hero, H = E.HEROES[k];
    pane[p].querySelector('.hero-av').innerHTML = heroArt(k);
    pane[p].querySelector('.hero-name').textContent = (p === hi ? '你・' : '對手・') + H.name;
    pane[p].querySelector('.hero-skill').textContent = H.skill + '：' + H.text;
  });
  $('.hero-btn').innerHTML = `<span>導師技能</span><i class="gem-c">${E.HEROES[st.p[hi].hero].cost}</i>`;
  $('.hero-btn').title = E.HEROES[st.p[hi].hero].skill + '：' + E.HEROES[st.p[hi].hero].text;

  let busy = true, destroyed = false, mode = null, turnsMine = 0, finished = false;
  const unitEls = new Map(), furnEls = new Map(), names = {}, logLines = [];
  let handItems = [];          // [{card, el}]
  let ohandN = -1;

  const myTurn = () => !st.over && st.cur === hi && !busy;
  const nameOf = uid => names[uid] || '學者';
  const who = p => p === hi ? '你' : '對手';

  /* ---------- 紀錄 ---------- */
  function addLog(txt, cls) {
    logLines.push(txt);
    const d = document.createElement('div'); d.className = 'ln' + (cls ? ' ' + cls : ''); d.textContent = txt; logEl.appendChild(d);
    while (logEl.children.length > 120) logEl.removeChild(logEl.firstChild);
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
        case 'furn_in': addLog(`${who(e.p)}擺上家具〈${e.card.name}〉${e.bonus ? '（對應學者在場，耐久 +1）' : ''}`); break;
        case 'win': addLog(e.p < 0 ? '平手。' : e.p === hi ? '你贏了！' : '對手贏了。', 'ln-turn'); break;
        default: break;
      }
    }
  }

  /* ---------- 建立 DOM ---------- */
  function statChips(u) {
    return [...u.kw].map(k => KW[k] ? `<i class="ukw ukw-${k}" title="${KW[k][1]}：${KW[k][2]}">${KW[k][0]}</i>` : '').join('');
  }
  function makeUnit(u, p) {
    const c = u.c, el = document.createElement('div');
    el.className = 'unit'; el.dataset.uid = u.uid; el.dataset.p = p; el.dataset.fac = c.fac || '-'; el.dataset.cid = c.id;
    el.innerHTML = `<div class="u-in"><div class="u-art">${artSVG(c)}</div><div class="u-name${c.name.length >= 6 ? " nlong" : ""}"><span>${esc(c.name)}</span></div><div class="u-kw"></div></div><b class="u-atk"></b><b class="u-hp"></b><i class="u-sick">睡</i><i class="u-stun">暈</i><i class="u-shield"></i>`;
    el._u = {}; return el;
  }
  function updateUnit(el, u, p) {
    const a = E.effAtk(st, p, u), s = el._u;
    const aE = el.querySelector('.u-atk'), hE = el.querySelector('.u-hp');
    if (s.a !== a) { aE.textContent = a; if (s.a != null) bump(aE); s.a = a; }
    if (s.h !== u.hp) { hE.textContent = u.hp; if (s.h != null) bump(hE); s.h = u.hp; }
    aE.classList.toggle('up', a > u.c.atk); hE.classList.toggle('dn', u.hp < u.max); hE.classList.toggle('up', u.hp > u.c.hp && u.hp >= u.max);
    el.classList.toggle('is-sick', u.sick && !u.stun); el.classList.toggle('is-stun', u.stun > 0); el.classList.toggle('is-shield', !!u.shield);
    const kws = [...u.kw].join(','); if (s.k !== kws) { el.querySelector('.u-kw').innerHTML = statChips(u); s.k = kws; }
    el.title = '';
  }
  function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  function makeFurn(f) {
    const c = f.c, el = document.createElement('div');
    el.className = 'furn'; el.dataset.fid = f.fid; el.dataset.fac = c.fac; el.dataset.cid = c.id;
    el.innerHTML = `<div class="f-art">${artSVG(c)}</div><div class="f-name">${esc(c.name)}</div><b class="f-dur"></b>`;
    el._f = {}; return el;
  }

  /* ---------- 畫面同步 ---------- */
  function renderHeroes() {
    for (const p of [hi, oi]) {
      const P = st.p[p], pn = pane[p];
      const hp = pn.querySelector('.hp'); if (hp.textContent !== String(Math.max(0, P.hp))) { hp.textContent = Math.max(0, P.hp); bump(hp); }
      pn.querySelector('.home').classList.toggle('low', P.hp <= 8);
      const g = pn.querySelector('.gems'); const mx = Math.max(P.mx, 1);
      let h = ''; for (let i = 0; i < 10; i++) h += `<i class="${i < P.mana ? 'on' : i < P.mx ? 'used' : ''}"></i>`;
      if (g._h !== h + P.mana) { g.innerHTML = h; g._h = h + P.mana; }
      pn.querySelector('.mana-n').textContent = `${P.mana}/${P.mx}`;
      pn.querySelector('.deck-n').textContent = `牌庫 ${P.deck.length}`;
      pn.classList.toggle('is-cur', st.cur === p && !st.over);
    }
    const n = st.p[oi].hand.length;
    if (n !== ohandN) { ohandN = n; $('.ohand').innerHTML = '<i></i>'.repeat(n); $('.ohand').style.setProperty('--n', n); }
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
  }
  function renderHand() {
    const hand = st.p[hi].hand, old = handItems, out = []; let j = 0;
    for (const c of hand) {
      let k = -1; for (let q = j; q < old.length; q++) if (old[q].card === c && !old[q].gone) { k = q; break; }
      if (k >= 0) { for (let q = j; q < k; q++) old[q].el.remove(); out.push(old[k]); j = k + 1; }
      else {
        const el = document.createElement('div'); el.className = 'hc enter';
        el.innerHTML = cardHTML(c, bestVer(save, c));
        handEl.appendChild(el); out.push({ card: c, el }); setTimeout(() => el.classList.remove('enter'), 700);
      }
    }
    for (let q = j; q < old.length; q++) old[q].el.remove();
    handItems = out; layoutHand();
  }
  function layoutHand() {
    const n = handItems.length, W = handEl.clientWidth;
    const cw = handItems[0] ? handItems[0].el.offsetWidth || 100 : 100;
    const step = n > 1 ? Math.min(cw * 0.82, (W - cw - 16) / (n - 1)) : 0;
    handItems.forEach((it, i) => {
      const m = i - (n - 1) / 2;
      it.el.style.setProperty('--x', (m * step).toFixed(1) + 'px');
      it.el.style.setProperty('--r', (m * (n > 6 ? 2.4 : 3.2)).toFixed(2) + 'deg');
      it.el.style.setProperty('--y', (Math.abs(m) * Math.abs(m) * 1.6).toFixed(1) + 'px');
      it.el.style.zIndex = i + 1; it.el.dataset.i = i;
    });
  }
  function render() {
    renderHeroes(); renderBoards(); renderHand(); refreshUI();
  }

  /* ---------- 可操作提示 ---------- */
  let L = null;
  function legalNow() {
    L = { play: {}, hero: null, attack: {}, end: true };
    if (!myTurn()) return L;
    for (const a of E.legal(st)) { if (a.type === 'play') L.play[a.handIdx] = a; else if (a.type === 'hero') L.hero = a; else if (a.type === 'attack') L.attack[a.from] = a; }
    return L;
  }
  function refreshUI() {
    legalNow();
    const mine = myTurn();
    handItems.forEach((it, i) => {
      it.el.classList.toggle('playable', !!L.play[i]);
      it.el.classList.toggle('sel', !!mode && mode.idx === i && (mode.t === 'hand' || mode.t === 'target') && mode.k === 'play');
    });
    for (const [uid, el] of unitEls) {
      const mineU = +el.dataset.p === hi;
      el.classList.toggle('can-act', mine && mineU && !!L.attack[uid]);
      el.classList.toggle('sel', !!mode && mode.t === 'attack' && mode.uid === uid);
      el.classList.remove('tgt');
    }
    $$('.hero').forEach(h => h.classList.remove('tgt'));
    if (mode && mode.targets) for (const t of mode.targets) {
      if (t.kind === 'self') continue;
      const el = t.kind === 'unit' ? unitEls.get(t.uid) : $(`.hero[data-hero="${t.p}"]`);
      if (el) el.classList.add('tgt');
    }
    const hb = $('.hero-btn'); hb.disabled = !(mine && L.hero); hb.classList.toggle('ready', mine && !!L.hero);
    const anyAct = mine && (Object.keys(L.play).length || L.hero || Object.keys(L.attack).length);
    const eb = $('.end-btn'); eb.disabled = !mine; eb.classList.toggle('pulse', mine && !anyAct);
    root.classList.toggle('my-turn', mine);
    $('.ti-main').textContent = st.over ? '對戰結束' : (st.cur === hi ? '你的回合' : '對手的回合');
    $('.ti-sub').textContent = `第 ${Math.floor(st.turn / 2) + 1} 輪`;
    renderPrompt();
  }
  function renderPrompt() {
    const pr = $('.prompt'), insp = $('.insp');
    if (!mode) { pr.hidden = true; insp.hidden = false; return; }
    pr.hidden = false; insp.hidden = true;
    let t = '', b = '';
    if (mode.t === 'hand') {
      const c = mode.card;
      if (mode.a) { t = `打出〈${c.name}〉？`; b = `<button type="button" class="pill go" data-act="play">出牌（${c.cost} 靈感）</button>`; }
      else t = `〈${c.name}〉：${c.cost > st.p[hi].mana ? `靈感不足（需要 ${c.cost}）` : '現在不能出'}`;
      b += `<button type="button" class="pill sm" data-act="zoom">看大圖</button>`;
    } else if (mode.t === 'target') {
      t = NEED[mode.need] + (mode.k === 'hero' ? '' : `（〈${mode.card.name}〉）`); b = mode.targets.some(x => x.kind === 'self') ? '<button type="button" class="pill go sm" data-act="self">選剛出場的自己</button>' : '';
    } else if (mode.t === 'attack') { t = '選擇攻擊目標（家園或敵方學者）'; }
    b += `<button type="button" class="pill sm" data-act="cancel">取消</button>`;
    pr.querySelector('.pr-t').textContent = t; pr.querySelector('.pr-b').innerHTML = b;
  }
  function setMode(m) { mode = m; refreshUI(); }

  /* ---------- 檢視（滑過／點選） ---------- */
  let pvId = null;
  function inspectText(el) {
    const cid = el.dataset.cid, c = byId[cid]; if (!c) return;
    const uid = el.dataset.uid && +el.dataset.uid, f = uid ? E.findUnit(st, uid) : null;
    let head = `<b>${esc(c.name)}</b>`;
    if (c.type === 'scholar') head += ` <em>${f ? E.effAtk(st, f.p, f.u) : c.atk}/${f ? f.u.hp : c.hp}</em>`;
    if (c.type === 'furniture') head += ` <em>耐久 ${el._f ? el._f.d : c.dur}</em>`;
    const kws = (c.kw || []).map(k => `<i class="kw-t">${KW[k][1]}</i>`).join('');
    let flags = ''; if (f) { if (f.u.sick && !f.u.stun) flags += '<i class="kw-t f">剛上場</i>'; if (f.u.stun) flags += '<i class="kw-t f">暈眩</i>'; if (f.u.shield) flags += '<i class="kw-t f">信念</i>'; }
    $('.insp-t').innerHTML = `${head}${kws}${flags}<span>${esc(c.text || '')}</span>`;
    $('.insp').hidden = false;
    showPreview(c);
  }
  function showPreview(c) {
    if (pvId === c.id) return; pvId = c.id;
    const box = $('.pv-card'); box.innerHTML = cardHTML(c, bestVer(save, c), true);
    const cardEl = box.querySelector('.card'); if (cardEl && window.SDCard && !c.tea && c.id !== 'tok') window.SDCard.bind(cardEl, { flip: true });
  }
  root.addEventListener('pointerover', e => {
    const t = e.target.closest('.unit,.furn,.hc'); if (!t || mode) return;
    if (t.classList.contains('hc')) { const it = handItems.find(x => x.el === t); if (it) { $('.insp-t').innerHTML = `<b>${esc(it.card.name)}</b><span>${esc(it.card.text || '')}</span>`; $('.insp').hidden = false; showPreview(it.card); } return; }
    inspectText(t);
  });
  if (window.SDCard && window.SDCard.delegate) window.SDCard.delegate(handEl, { sel: '.card' });

  /* ---------- 特效（只用 transform／opacity） ---------- */
  const rect = el => { const r = el.getBoundingClientRect(), b = root.getBoundingClientRect(); return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height, cx: r.left - b.left + r.width / 2, cy: r.top - b.top + r.height / 2 }; };
  function anim(el, kf, o) { try { return el.animate(kf, Object.assign({ fill: 'forwards', easing: 'cubic-bezier(.2,.8,.3,1)' }, o, { duration: (o.duration || 400) * TIME })).finished.catch(() => {}); } catch (e) { return Promise.resolve(); } }
  function floatText(target, text, cls) {
    if (!target) return; const r = rect(target);
    const d = document.createElement('div'); d.className = 'fnum ' + (cls || ''); d.textContent = text;
    d.style.left = r.cx + 'px'; d.style.top = (r.cy - r.h * .1) + 'px'; fxL.appendChild(d);
    anim(d, [{ transform: 'translate(-50%,-30%) scale(.5)', opacity: 0 }, { transform: 'translate(-50%,-80%) scale(1.25)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-190%) scale(1)', opacity: 0 }], { duration: 1000 }).then(() => d.remove());
  }
  const heroEl = p => $(`.hero[data-hero="${p}"]`);
  function shake(el) { if (el) anim(el, [{ transform: 'translateX(0)' }, { transform: 'translateX(-5px) rotate(-2deg)' }, { transform: 'translateX(5px) rotate(2deg)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 320 }); }
  async function lunge(fromUid, to) {
    const a = unitEls.get(fromUid), t = to === 'hero' ? null : unitEls.get(to); if (!a) return;
    const tgt = t || heroEl(+a.dataset.p === hi ? oi : hi); if (!tgt) return;
    const ra = rect(a), rt = rect(tgt), dx = (rt.cx - ra.cx) * .72, dy = (rt.cy - ra.cy) * .72;
    a.style.zIndex = 30;
    await anim(a, [{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${-dx * .08}px,${-dy * .08}px) scale(1.04)`, offset: .22 }, { transform: `translate(${dx}px,${dy}px) scale(1.14)`, offset: .5 }, { transform: 'translate(0,0) scale(1)' }], { duration: 480, easing: 'ease-in-out' });
    a.style.zIndex = '';
  }
  function shatter(el) {
    if (!el) return; const r = rect(el);
    el.style.visibility = 'hidden';
    const polys = ['polygon(0 0,100% 0,50% 52%)', 'polygon(100% 0,100% 100%,52% 50%)', 'polygon(100% 100%,0 100%,50% 48%)', 'polygon(0 100%,0 0,48% 50%)'];
    const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    polys.forEach((pg, i) => {
      const c = el.cloneNode(true); c.className = 'unit ghost'; c.style.cssText = `position:absolute;left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;clip-path:${pg};margin:0`;
      fxL.appendChild(c);
      anim(c, [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${dirs[i][0] * r.w * .5 + (Math.random() - .5) * 20}px,${dirs[i][1] * r.h * .5 + 40}px) rotate(${(Math.random() - .5) * 70}deg)`, opacity: 0 }], { duration: 760 }).then(() => c.remove());
    });
  }
  async function reveal(card, p) {
    const f = rect($('.sdb-table')); const d = document.createElement('div'); d.className = 'reveal'; d.innerHTML = cardHTML(card, p === hi ? bestVer(save, card) : 'normal');
    d.style.left = (f.w / 2) + 'px'; d.style.top = (f.h * 0.46) + 'px'; fxL.appendChild(d);
    const dir = p === hi ? 80 : -80;
    const long = p === hi ? 520 : 900;
    await anim(d, [{ transform: `translate(-50%,calc(-50% + ${dir}px)) scale(.55) rotate(${p === hi ? 4 : -4}deg)`, opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1) rotate(0)', opacity: 1, offset: .22 }, { transform: 'translate(-50%,-50%) scale(1.02)', opacity: 1, offset: .8 }, { transform: 'translate(-50%,-56%) scale(.9)', opacity: 0 }], { duration: long });
    d.remove();
  }
  function banner(text, sub) {
    const d = document.createElement('div'); d.className = 'banner'; d.innerHTML = `<b>${esc(text)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`; fxL.appendChild(d);
    anim(d, [{ transform: 'translate(-50%,-50%) scaleX(.3)', opacity: 0 }, { transform: 'translate(-50%,-50%) scaleX(1)', opacity: 1, offset: .2 }, { transform: 'translate(-50%,-50%) scaleX(1)', opacity: 1, offset: .75 }, { transform: 'translate(-50%,-50%) scaleX(1.05)', opacity: 0 }], { duration: 1100 }).then(() => d.remove());
  }
  function confetti() {
    const cols = ['#c8452f', '#3d4f9e', '#1f8f84', '#c9952a', '#fffaf0'];
    for (let i = 0; i < 28; i++) {
      const d = document.createElement('i'); d.className = 'conf'; d.style.background = cols[i % 5]; d.style.left = (Math.random() * 100) + '%'; fxL.appendChild(d);
      anim(d, [{ transform: 'translateY(-20px) rotate(0)', opacity: 1 }, { transform: `translateY(${root.clientHeight + 40}px) rotate(${Math.random() * 720 - 360}deg)`, opacity: .9 }], { duration: 1800 + Math.random() * 1400, easing: 'ease-in' }).then(() => d.remove());
    }
  }
  async function animate(ev) {
    for (const e of ev) {
      if (destroyed) return;
      switch (e.t) {
        case 'turn': banner(e.p === hi ? '你的回合' : '對手的回合', `第 ${Math.floor(e.turn / 2) + 1} 輪`); if (e.turn > 0) await sleep(520 * TIME); break;
        case 'play': {
          const it = handItems.find(x => x.card === e.card && !x.gone && e.p === hi); if (it) { it.gone = true; it.el.classList.add('leaving'); }
          await reveal(e.card, e.p); break;
        }
        case 'hero': { const h = heroEl(e.p); floatText(h, E.HEROES[e.hero].skill, 'f-gold'); await sleep(260 * TIME); break; }
        case 'attack': await lunge(e.from, e.to); break;
        case 'damage': { const el = e.hero ? heroEl(e.p) : unitEls.get(e.uid); floatText(el, '-' + e.n, 'dmg'); shake(el); break; }
        case 'heal': floatText(heroEl(e.p), '+' + e.n, 'heal'); break;
        case 'buff': floatText(unitEls.get(e.uid), `+${e.a}/+${e.h}`, 'f-gold'); break;
        case 'stun': floatText(unitEls.get(e.uid), '暈眩', 'misc'); break;
        case 'shield': if (e.on) floatText(unitEls.get(e.uid), '信念', 'misc'); else { const el = unitEls.get(e.uid); floatText(el, '擋下', 'misc'); shake(el); } break;
        case 'mana': floatText(pane[e.p].querySelector('.gems') || pane[e.p], '+' + e.n + ' 靈感', 'f-gold'); break;
        case 'fatigue': floatText(heroEl(e.p), '疲勞 -' + e.n, 'dmg'); break;
        case 'death': shatter(unitEls.get(e.uid)); await sleep(140 * TIME); break;
        case 'furn_tick': { const el = furnEls.get(e.fid); if (el) anim(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 300 }); break; }
        default: break;
      }
    }
    await sleep(160 * TIME);
  }

  /* ---------- 執行行動 ---------- */
  async function perform(a) {
    mode = null;
    let ev;
    try { ev = E.act(st, a); } catch (err) { console.warn('行動失敗', err.message); render(); return false; }
    logEvents(ev);
    busy = true; refreshUI();
    await animate(ev);
    if (a.type === 'end' && ev.some(x => x.t === 'turn_end' && x.p === hi)) turnsMine++;
    render();
    return ev;
  }
  async function after() {
    if (destroyed) return;
    if (st.over) return finish();
    if (st.cur === hi) { busy = false; refreshUI(); }
    else await aiTurn();
  }
  async function aiTurn() {
    busy = true; refreshUI();
    await sleep(500 * TIME);
    for (let k = 0; k < 150 && !destroyed && !st.over && st.cur === oi; k++) {
      const a = AI.next(st, level);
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
    // 學問一擊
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
      modal.innerHTML = `<div class="dlg quiz"><h3>學問一擊</h3><p class="q-sub">回答一題，答對〈${esc(card.name)}〉 +1/+1（答錯不扣）</p><div class="q-ask"><button type="button" class="pill go" data-q="go">挑戰</button><button type="button" class="pill" data-q="skip">略過</button></div><div class="q-body" hidden></div></div>`;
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
          const i = +b.dataset.i, ok = q.ans === 'all' || i === q.ans;
          const body = d.querySelector('.q-body');
          body.querySelectorAll('.opt').forEach((o, k) => { o.disabled = true; if (q.ans === 'all' || k === q.ans) o.classList.add('right'); else if (k === i) o.classList.add('wrong'); });
          body.insertAdjacentHTML('beforeend', `<div class="q-res ${ok ? 'ok' : 'ng'}"><b>${ok ? '答對了！' : '再接再厲'}</b><p>${esc(q.exp || '')}</p><button type="button" class="pill go" data-q="next">繼續</button></div>`);
          body._ok = ok; d.dataset.ok = ok ? 1 : 0; return;
        }
        if (b.dataset.q === 'next') done(d.dataset.ok === '1', true);
      });
    });
  }

  /* ---------- 結束 ---------- */
  function finish() {
    if (finished) return; finished = true; busy = true; mode = null; refreshUI();
    const win = st.win === hi, draw = st.win === -1;
    const result = { win, draw, turns: turnsMine, log: logLines.slice(), byValue: !!st.byValue, hp: st.p[hi].hp };
    if (win) confetti();
    const cls = draw ? 'is-draw' : win ? 'is-win' : 'is-lose';
    setTimeout(() => {
      if (destroyed) return;
      modal.hidden = false;
      modal.innerHTML = `<div class="dlg end ${cls}"><div class="seal-big">${draw ? '和' : win ? '勝' : '敗'}</div><h3>${draw ? '平手！雙方家園同時倒下' : win ? '你守住了知識家園！' : '家園失守了…'}</h3><p>${st.byValue ? '六十回合未分勝負，依場面計分。' : ''}共進行 ${turnsMine} 個回合，剩餘家園耐久 ${Math.max(0, st.p[hi].hp)}。</p><div class="q-ask"><button type="button" class="pill go" data-e="leave">${esc(opts.endLabel || '離開對戰')}</button></div></div>`;
      modal.querySelector('[data-e]').addEventListener('click', () => { if (onEnd) onEnd(result); });
    }, win ? 900 : 700);
    ctrl.result = result;
  }

  /* ---------- 輸入 ---------- */
  function hcIndex(el) { const it = handItems.findIndex(x => x.el === el.closest('.hc')); return it; }
  function selectHand(i) {
    const it = handItems[i], a = L.play[i];
    if (a && a.need) {
      if (a.targets.length) return setMode({ t: 'target', k: 'play', a, idx: i, card: it.card, need: a.need, targets: a.targets });
      return setMode({ t: 'hand', k: 'play', idx: i, card: it.card, a, noTarget: true });
    }
    setMode({ t: 'hand', k: 'play', idx: i, card: it.card, a });
  }
  function doTarget(t) {
    const a = mode.a; mode = null;
    if (a.type === 'play') humanAct({ type: 'play', handIdx: a.handIdx, target: t });
    else if (a.type === 'hero') humanAct({ type: 'hero', target: t });
  }
  function sameT(t, el) {
    if (t.kind === 'hero') return el.classList.contains('hero') && +el.dataset.hero === t.p;
    return el.classList.contains('unit') && +el.dataset.uid === t.uid;
  }
  root.addEventListener('click', e => {
    const actBtn = e.target.closest('[data-act]');
    if (actBtn) return onAct(actBtn.dataset.act);
    if (!myTurn()) return;
    const hc = e.target.closest('.hc');
    if (hc) {
      if (dragged) { dragged = false; return; }
      const i = hcIndex(hc);
      if (mode && mode.t === 'hand' && mode.idx === i && mode.a) return humanAct({ type: 'play', handIdx: i, target: undefined });
      return selectHand(i);
    }
    const unit = e.target.closest('.unit'), hero = e.target.closest('.hero');
    const tgtEl = unit || hero;
    if (mode && mode.targets && tgtEl) {
      const t = mode.targets.find(x => sameT(x, tgtEl));
      if (t) {
        if (mode.t === 'attack') { const from = mode.uid; mode = null; return humanAct({ type: 'attack', from, to: t }); }
        return doTarget(t);
      }
    }
    if (unit && +unit.dataset.p === hi) {
      const uid = +unit.dataset.uid;
      if (mode && mode.t === 'attack' && mode.uid === uid) return setMode(null);
      if (L.attack[uid]) return setMode({ t: 'attack', uid, targets: L.attack[uid].targets });
    }
    if (mode && !e.target.closest('.prompt')) setMode(null);
  });
  function onAct(a) {
    if (a === 'end') { if (myTurn()) humanAct({ type: 'end' }); }
    else if (a === 'cancel') setMode(null);
    else if (a === 'self') { if (mode && mode.targets) { const t = mode.targets.find(x => x.kind === 'self'); if (t) doTarget(t); } }
    else if (a === 'play') { if (mode && mode.a) humanAct({ type: 'play', handIdx: mode.idx }); }
    else if (a === 'zoom') { if (mode && mode.card) zoom(mode.card); }
    else if (a === 'hero') {
      if (!myTurn() || !L.hero) return;
      const h = L.hero; if (h.need && h.targets.length) setMode({ t: 'target', k: 'hero', a: h, need: h.need, targets: h.targets, card: null });
      else humanAct({ type: 'hero' });
    } else if (a === 'log') root.classList.toggle('show-log');
    else if (a === 'resign') resignDlg();
  }
  function zoom(c) {
    modal.hidden = false;
    modal.innerHTML = `<div class="dlg zoom"><div class="zc">${cardHTML(c, bestVer(save, c), true)}</div><button type="button" class="pill" data-z="x">關閉</button></div>`;
    const ce = modal.querySelector('.card'); if (ce && window.SDCard && !c.tea) window.SDCard.bind(ce, { flip: true });
    modal.querySelector('[data-z]').onclick = () => { modal.hidden = true; modal.innerHTML = ''; };
  }
  function resignDlg() {
    if (finished) return;
    modal.hidden = false;
    modal.innerHTML = `<div class="dlg"><h3>要投降嗎？</h3><p>這局會算作落敗。</p><div class="q-ask"><button type="button" class="pill" data-r="no">繼續打</button><button type="button" class="pill go" data-r="yes">投降</button></div></div>`;
    modal.querySelector('[data-r=no]').onclick = () => { modal.hidden = true; modal.innerHTML = ''; };
    modal.querySelector('[data-r=yes]').onclick = () => { modal.hidden = true; modal.innerHTML = ''; st.p[hi].hp = 0; st.over = true; st.win = oi; addLog('你投降了。', 'ln-turn'); finish(); };
  }
  document.addEventListener('keydown', keyH);
  function keyH(e) { if (!root.isConnected) return document.removeEventListener('keydown', keyH); if (e.key === 'Escape') { if (!modal.hidden && modal.querySelector('.zoom')) { modal.hidden = true; modal.innerHTML = ''; } else if (mode) setMode(null); } }

  /* 拖曳出牌：往上拖過手牌區即出牌（或進入選目標） */
  let dragged = false, drag = null;
  handEl.addEventListener('pointerdown', e => {
    const hc = e.target.closest('.hc'); if (!hc || !myTurn()) return;
    drag = { el: hc, x: e.clientX, y: e.clientY, on: false, i: hcIndex(hc), id: e.pointerId };
  });
  window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on && Math.hypot(dx, dy) > 14 && dy < 0) { drag.on = true; drag.el.classList.add('dragging'); try { drag.el.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } }
    if (drag.on) { drag.el.style.setProperty('--dx', dx + 'px'); drag.el.style.setProperty('--dy', dy + 'px'); root.classList.toggle('drop-ready', e.clientY < lane[hi].getBoundingClientRect().bottom - 10); }
  }
  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (!d.on) return;
    dragged = true; setTimeout(() => { dragged = false; }, 60);
    const dy = e.clientY - d.y; d.el.classList.remove('dragging'); d.el.style.removeProperty('--dx'); d.el.style.removeProperty('--dy'); root.classList.remove('drop-ready');
    if (e.clientY < lane[hi].getBoundingClientRect().bottom - 10) {
      const a = L.play[d.i];
      if (!a) return selectHand(d.i);
      if (a.need && a.targets.length) return setMode({ t: 'target', k: 'play', a, idx: d.i, card: handItems[d.i].card, need: a.need, targets: a.targets });
      humanAct({ type: 'play', handIdx: d.i });
    }
  }
  window.addEventListener('resize', layoutHand);

  /* ---------- 啟動 ---------- */
  const ctrl = {
    state: st, root, hi, oi,
    destroy() { destroyed = true; document.removeEventListener('keydown', keyH); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); window.removeEventListener('resize', layoutHand); root.remove(); },
    get busy() { return busy; }, get mode() { return mode; }, result: null
  };
  window.__sdb = ctrl;   // 供測試讀取狀態
  (async function boot() {
    const ev0 = st.ev.slice(); // 開局事件（導師、第一回合）
    $('.sdb-hand').innerHTML = '';
    names[0] = '';
    render();
    logEvents(ev0);
    addLog(meFirst ? '你先攻（第一回合不抽牌）。' : '對手先攻，你後攻，多拿一杯熱茶。', 'ln-turn');
    banner(meFirst ? '你先攻' : '對手先攻', '學者對決');
    await sleep(1200 * TIME);
    after();
  })();
  return ctrl;
}
window.SDBattle = { start };
})();
