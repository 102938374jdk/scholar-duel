/* 對戰入口：選牌組＋電腦難度＋學問一擊；戰鬥本體由 src/battle 提供（SDBattle.start） */
(() => {
'use strict';
const { esc, toast } = window.SDUI, S = window.SDStore, R = window.SDRules, A = window.SDApp;
const st = { deck: null, fac: '', level: 'normal', quiz: true };
const LV = [['easy', '簡單', '隨機出牌，適合新手'], ['normal', '普通', '會算費用與場面'], ['hard', '困難', '會預演出牌組合']];
let loading = null;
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
function render(v) {
  const s = S.get();
  const ok = s.decks.map((d, i) => ({ d, i, v: R.validate(d.cards, S.owned) }));
  if (st.deck == null || !ok[st.deck]) st.deck = s.cur;
  const sel = ok[st.deck], valid = sel && sel.v.ok;
  v.innerHTML = `
  <section class="panel setup">
    <h1 class="h-page">對戰</h1>
    <div class="sgroup"><h2>我的牌組</h2><div class="decksel">${ok.map(o => `<button type="button" class="dsel" data-d="${o.i}" aria-pressed="${o.i === st.deck}" ${o.v.ok ? '' : 'data-bad="1"'}><b>${esc(o.d.name)}</b><small>${o.v.ok ? esc((R.HEROES[o.d.hero] || {}).name || '') + '・30 張' : '未完成（' + o.d.cards.length + '/30）'}</small></button>`).join('')}</div>${valid ? '' : '<p class="warn">這副牌還沒組好，請到<a href="#/deck">組牌</a>補滿 30 張。</p>'}</div>
    <div class="sgroup"><h2>對手學院</h2><div class="chips">${[['', '隨機'], ...R.FACS.map(f => [f, R.FAC_NAME[f]])].map(([k, t]) => `<button type="button" class="pchip" data-f="${k}" aria-pressed="${st.fac === k}">${t}</button>`).join('')}</div></div>
    <div class="sgroup"><h2>電腦難度</h2><div class="lvsel">${LV.map(([k, t, d]) => `<button type="button" class="dsel" data-l="${k}" aria-pressed="${st.level === k}"><b>${t}</b><small>${d}</small></button>`).join('')}</div></div>
    <div class="sgroup"><h2>學問一擊</h2><label class="switch"><input type="checkbox" id="qz" ${st.quiz ? 'checked' : ''}><span class="knob" aria-hidden="true"></span><span>出學者後可答 1 題，答對該卡 +1/+1（答錯不扣）</span></label></div>
    <div class="row center"><button type="button" class="btn main big" id="go" ${valid ? '' : 'disabled'}>開始對戰</button></div>
  </section>
  <section id="stage" class="stage" hidden></section>`;
  v.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.d != null) st.deck = +b.dataset.d; else if (b.dataset.f != null) st.fac = b.dataset.f; else if (b.dataset.l) st.level = b.dataset.l; else if (b.id === 'go') { start(v); return; } else return;
    const y = scrollY; render(v); scrollTo(0, y);
  };
  v.querySelector('#qz').addEventListener('change', e => { st.quiz = e.target.checked; });
}
async function start(v) {
  const s = S.get(), d = s.decks[st.deck]; if (!d) return;
  s.cur = st.deck; S.commit();
  const stage = v.querySelector('#stage'), setup = v.querySelector('.setup');
  const ai = R.buildAIDeck(st.fac || R.FACS[Math.floor(Math.random() * 4)], st.level);
  const okb = await loadBattle();
  setup.hidden = true; stage.hidden = false; stage.innerHTML = '';
  if (!okb || !window.SDBattle) {
    stage.innerHTML = `<div class="panel center"><h2>對戰製作中</h2><p class="muted">對戰畫面還沒完成，牌組與對手都已準備好（對手：${esc(R.FAC_NAME[ai.fac])}・${st.level}）。</p><button type="button" class="btn main" id="back">回到設定</button></div>`;
    stage.querySelector('#back').onclick = () => { setup.hidden = false; stage.hidden = true; };
    return;
  }
  const host = document.createElement('div'); host.className = 'battle-host'; stage.appendChild(host);
  document.body.classList.add('in-battle');
  window.SDBattle.start(host, { deckA: d.cards.slice(), heroA: d.hero, deckB: ai.deck, heroB: ai.hero, aiLevel: st.level, quiz: st.quiz, save: S }, result => {
    document.body.classList.remove('in-battle');
    const win = result === true || !!(result && (result.win === true || result.won === true || result.winner === 0 || result.winner === 'A'));
    const pk = S.reward(win);
    toast(win ? (pk ? '勝利！獲得 1 包卡包' : '勝利！（今日的勝場卡包已領滿）') : '這次輸了，再接再厲', win ? 'good' : '');
    stage.hidden = true; stage.innerHTML = ''; setup.hidden = false; render(v);
  });
}
A.pages.battle = { title: '對戰', render, destroy() { document.body.classList.remove('in-battle'); } };
})();
