/* 對戰入口。引導步驟 3～5 直接進教學對戰；之後是「選對手 → 開始」。戰鬥本體由 src/battle 提供（SDBattle.start） */
(() => {
'use strict';
const { esc, icon, toast } = window.SDUI, S = window.SDStore, R = window.SDRules, A = window.SDApp;
const st = { pick: null, level: 'easy' };
const LV = [['easy', '簡單', '', 0], ['normal', '普通', 'ai1', 3], ['hard', '困難', 'ai2', 10]];
let loading = null, host = null;
function loadBattle() {
  if (window.SDBattle) return Promise.resolve(true);
  if (loading) return loading;
  const add = src => new Promise(res => { const s = document.createElement('script'); s.src = src; s.onload = () => res(true); s.onerror = () => res(false); document.head.appendChild(s); });
  loading = (async () => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'src/battle/battle.css'; document.head.appendChild(css);
    for (const f of ['engine', 'ai', 'battle']) { if (!(await add('src/battle/' + f + '.js'))) { loading = null; return false; } }
    return !!window.SDBattle;
  })();
  return loading;
}
/* 可用的牌組：自己組好的＋四副借用牌組（還沒有牌組的新手也能打） */
function choices() {
  const s = S.get(), out = [];
  s.decks.forEach((d, i) => { if (R.validate(d.cards, S.owned).ok) out.push({ k: 'd' + i, name: d.name, hero: d.hero, cards: () => d.cards.slice(), mine: i }); });
  R.FACS.forEach((f, i) => out.push({ k: 'l' + f, name: '借用・' + R.FAC_NAME[f], hero: R.HERO_OF[f], cards: () => R.starterDeck(f, R.mulberry(1000 + i)) }));
  return out;
}
function render(v, args) {
  const s = S.get(), g = s.guide;
  const t = +args[0] || (g.step >= 3 && g.step <= 5 && !g.skip ? g.step - 2 : 0);
  if (t >= 1 && t <= 3) { launch(v, { tutorial: t }); return; }
  const ch = choices();
  if (!ch.find(c => c.k === st.pick)) st.pick = (ch.find(c => c.mine === s.cur) || ch[0]).k;
  if (!S.unlocked({ normal: 'ai1', hard: 'ai2' }[st.level] || 'battle')) st.level = 'easy';
  v.innerHTML = `<div class="bt">
    <div class="bt-row" role="group" aria-label="對手">${LV.map(([k, name, key, need]) => {
      const ok = !key || S.unlocked(key);
      return ok ? `<button type="button" class="foe" data-l="${k}" aria-pressed="${st.level === k}"><span class="foe-ic">${icon(k === 'hard' ? 'crown' : 'battle')}</span><b>${name}</b></button>`
        : `<button type="button" class="foe locked" data-hint="再贏 ${Math.max(1, need - s.stats.w)} 場就解鎖${name}電腦"><span class="foe-ic">${icon('lock')}</span><b>${name}</b><small>再贏 ${Math.max(1, need - s.stats.w)} 場</small></button>`;
    }).join('')}</div>
    <div class="bt-decks" role="group" aria-label="我的牌組">${ch.map(c => `<button type="button" class="pchip" data-k="${c.k}" aria-pressed="${st.pick === c.k}">${esc(c.name)}</button>`).join('')}</div>
    <button type="button" class="cta-btn glow big" id="go">開始對戰</button>
    <div class="bt-tut"><span>教學</span>${[1, 2, 3].map(n => `<a class="pchip" href="#/battle/${n}">${n}</a>`).join('')}</div>
  </div>`;
  v.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.hint) { toast(b.dataset.hint); return; }
    if (b.dataset.l) st.level = b.dataset.l; else if (b.dataset.k) st.pick = b.dataset.k; else if (b.id === 'go') { launch(v, {}); return; } else return;
    render(v, args);
  };
}
function fail(v, tutorial) {
  closeHost();
  v.onclick = null;
  v.innerHTML = `<div class="bt"><div class="bt-wip"><span class="foe-ic">${icon('battle')}</span><h2>對戰製作中</h2><p>${tutorial ? '教學對戰 ' + tutorial + ' 還在排練，很快就能玩。' : '對戰畫面暫時開不起來。'}</p><a class="cta-btn glow" href="#/lobby">回大廳</a></div></div>`;
}
function closeHost() { document.body.classList.remove('in-battle'); if (host) { host.remove(); host = null; } }
async function launch(v, o) {
  const s = S.get(), tut = o.tutorial || 0;
  v.onclick = null; v.innerHTML = '<div class="bt"><p class="bt-load">洗牌中…</p></div>';
  const okb = await loadBattle();
  if (!document.body.contains(v)) return;
  if (!okb || !window.SDBattle) { fail(v, tut); return; }
  let opts;
  if (tut) opts = { tutorial: tut, save: S };
  else {
    const c = choices().find(x => x.k === st.pick); if (c.mine != null) { s.cur = c.mine; S.commit(); }
    const ai = R.buildAIDeck(R.FACS[Math.floor(Math.random() * 4)], st.level);
    opts = { deckA: c.cards(), heroA: c.hero, deckB: ai.deck, heroB: ai.hero, aiLevel: st.level, quiz: s.stats.w + s.stats.l >= 7, save: S };
  }
  closeHost();
  host = document.createElement('div'); host.className = 'battle-host'; document.body.appendChild(host);
  document.body.classList.add('in-battle');
  const end = result => {
    closeHost();
    const win = result === true || !!(result && (result.win === true || result.won === true));
    if (tut) {
      if (win) { const pk = S.tutorialWin(tut); toast(pk ? '勝利！獲得 1 包卡包' : '勝利！', 'good'); A.go('lobby'); }
      else { toast('差一點！再試一次'); A.go(S.get().guide.step >= 6 ? 'battle' : 'lobby'); }
      return;
    }
    const pk = S.reward(win);
    toast(win ? (pk ? '勝利！獲得 1 包卡包' : '勝利！（今日的勝場卡包領滿了）') : '這次輸了，再接再厲', win ? 'good' : '');
    A.go('lobby');
  };
  try {
    window.SDBattle.start(host, opts, end);
    if (!host || !host.firstChild) throw new Error('對戰沒有畫面');
  } catch (e) { console.warn('對戰無法開始：', e && e.message); fail(v, tut); }
}
A.pages.battle = { title: '對戰', lock: 'battle', render, destroy() { closeHost(); } };
})();
