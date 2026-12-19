/* 大廳（取代首頁）：全畫面「收藏館」。中央展示櫃、右側一顆會發亮的「下一步」、左上圖鑑完成度、下方四個入口。 */
(() => {
'use strict';
const { esc, icon, modal, toast, pityHTML } = window.SDUI, S = window.SDStore, R = window.SDRules, A = window.SDApp, C = window.SDCard, G = window.SDGuide;
let off = null;

/* 目前最該做的一件事 */
function nextAction(s) {
  const g = s.guide, d = s.daily;
  if (g.step === 1 && s.packs > 0) return { ic: 'pack', t: '開新手包', sub: '5 張・必有閃卡', to: 'packs' };
  if (g.step === 2) return { ic: 'dex', t: '看看圖鑑', sub: '5 張新卡', to: 'dex' };
  if (s.packs > 0) return { ic: 'pack', t: '開卡包', sub: s.packs + ' 包', to: 'packs' };
  if (S.unlocked('deck') && !g.deckg && !g.skip) return { ic: 'deck', t: '組你的牌組', sub: '自動組牌，一鍵完成', to: 'deck' };
  if (A.pages.bounty && S.unlocked('supply') && S.bountyReady() > 0) return { ic: 'bounty', t: '領取懸賞', sub: S.bountyReady() + ' 個懸賞完成了', to: 'bounty' };
  if (g.step >= 3 && g.step <= 5) return { ic: 'battle', t: '教學對戰 ' + (g.step - 2), sub: ['出牌與攻擊', '靈感與守護', '小物與羈絆'][g.step - 3] + '・贏了得 1 包', to: 'battle' };
  if (d.wins < 3) return { ic: 'battle', t: '去對戰贏卡包', sub: '今日勝場卡包 ' + d.wins + '/3', to: 'battle' };
  if (S.unlocked('supply') && d.packsQ < 10) return { ic: 'supply', t: '去補給站答題', sub: '再答對 ' + (5 - d.answered % 5) + ' 題得 1 包', to: 'supply' };
  return { ic: 'battle', t: '自由對戰', sub: '練練新牌組', to: 'battle' };
}
/* 展示櫃：先放玩家自選（之後開放），不然自動挑最閃、最稀有的 */
function showcase(s, n) {
  const own = R.COLLECT.filter(c => S.owned(c.id) > 0);
  const w = c => { const v = S.bestVer(c.id); return (v === 'gold' ? 9 : v === 'full' ? 7 : v === 'holo' ? 5 : 0) + c.rar * 2 + (c.type === 'scholar' ? .5 : 0); };
  const pick = (s.showcase || []).filter(id => S.owned(id) > 0).map(id => R.BY[id]);
  own.sort((a, b) => w(b) - w(a));
  for (const c of own) { if (pick.length >= n) break; if (!pick.includes(c)) pick.push(c); }
  return pick.slice(0, n);
}
function settings() {
  const s = S.get();
  const m = modal(`<h3 class="dlg-h">設定</h3><div class="set-list">
    <button type="button" class="set-row" data-a="mute"><b>音效</b><span class="set-val">${s.set.mute ? '關' : '開'}</span></button>
    <button type="button" class="set-row" data-a="replay"><b>重看教學</b><span class="set-val">從開場開始</span></button>
    <button type="button" class="set-row" data-a="save"><b>存檔管理</b><span class="set-val">匯出・匯入・清除</span></button></div>`, { cls: 'small', label: '設定' });
  m.body.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'mute') { s.set.mute = s.set.mute ? 0 : 1; S.commit(); b.querySelector('.set-val').textContent = s.set.mute ? '關' : '開'; return; }
    m.close();
    if (b.dataset.a === 'replay') { S.replayGuide(); A.route(); } else A.go('save');
  });
}
function render(v) {
  S.syncUnlocks();                               /* 先把該開的功能開好，入口才不會晚一步 */
  S.syncMilestones().forEach((m, i) => setTimeout(() => { window.SDUI.prize(`${R.FAC_NAME[m.fac]}圖鑑 ${m.m}%！獲得${m.text}`); window.SDUI.sfx('unlock'); }, 700));
  const s = S.get(), g = s.guide, st = S.dexStat(), act = nextAction(s);
  const pct = st.have / st.total * 100, wide = innerWidth >= 1100;
  const cards = showcase(s, wide && st.have >= 5 ? 5 : 3), slots = wide && st.have >= 5 ? 5 : 3;
  const mid = (slots - 1) / 2;
  const order = cards.length >= slots ? cards.map((c, i) => i).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid)) : null;
  const seat = new Array(slots).fill(null);
  if (order) cards.forEach((c, i) => { seat[order[i]] = c; }); else cards.forEach((c, i) => { seat[i] = c; });   /* 最好的放正中間 */
  const nFresh = Object.keys(s.fresh).length, need = Math.max(0, S.DECK_NEED - st.have);
  const NAV = [
    ['dex', 'dex', '圖鑑', '開新手包就解鎖', nFresh ? '新 ' + nFresh : ''],
    ['battle', 'battle', '對戰', '看過圖鑑就解鎖', ''],
    ['supply', 'supply', '補給站', '完成 3 場教學對戰', ''],
    ['deck', 'deck', '牌組', '再收集 ' + need + ' 張卡', '']
  ];
  const hasBounty = !!A.pages.bounty && S.unlocked('supply');
  v.innerHTML = `
  <div class="lobby" data-slots="${slots}">
    <div class="lb-room" aria-hidden="true"><i class="lb-arch a"></i><i class="lb-arch b"></i><i class="lb-arch c"></i><i class="lb-beam"></i><i class="lb-floor"></i></div>
    <header class="lb-top">
      <a class="lb-me" ${S.unlocked('dex') ? 'href="#/dex"' : ''} aria-label="圖鑑完成度 ${pct.toFixed(1)}%，閃卡 ${st.shiny} 張">
        <span class="lb-ava">學</span>
        <span class="lb-pct"><small>${esc(S.titleName() || '圖鑑')}</small><b>${pct < 10 ? pct.toFixed(1) : Math.round(pct)}<i>%</i></b></span>
        <span class="lb-shiny">${icon('spark')}<b>${st.shiny}</b></span>
      </a>
      <div class="lb-tr">
        ${hasBounty ? `<a class="lb-round${S.bountyReady() ? ' ready' : ''}" href="#/bounty" aria-label="懸賞${S.bountyReady() ? '，有可領取' : ''}">${icon('bounty')}${S.bountyReady() ? '<i class="lb-dot"></i>' : ''}</a>` : `<button type="button" class="lb-round locked" data-hint="懸賞板：完成教學後開放" aria-label="懸賞（未開放）">${icon('bounty')}<span class="lk">${icon('lock')}</span></button>`}
        <button type="button" class="lb-round" id="gear" aria-label="設定">${icon('gear')}</button>
      </div>
    </header>
    <section class="lb-case" aria-label="展示櫃">
      <div class="case-row" id="case">${seat.map((c, i) => `<div class="case-seat${i === Math.round(mid) ? ' is-mid' : ''}" style="--i:${i - mid}">${c ? `<div class="case-sway" style="--d:${(i * -1.7).toFixed(1)}s">${C.html(c, S.bestVer(c.id), { tilt: true })}</div>` : '<div class="case-empty"><b>?</b></div>'}<i class="case-ped"></i></div>`).join('')}</div>
      <div class="case-shelf" aria-hidden="true"></div>
    </section>
    <aside class="lb-cta">
      <a class="cta glow" id="cta" href="#/${act.to}"><span class="cta-ic">${icon(act.ic)}</span><span class="cta-tx"><b>${esc(act.t)}</b><small>${esc(act.sub)}</small></span></a>
      ${g.step >= 3 ? pityHTML(S) : ''}
    </aside>
    <nav class="lb-nav" aria-label="功能">${NAV.map(([k, ic, t, hint, badge]) => S.unlocked(k)
      ? `<a class="nt" href="#/${k}">${icon(ic)}<b>${t}</b>${badge ? `<em class="nt-badge">${badge}</em>` : ''}</a>`
      : `<button type="button" class="nt locked" data-hint="${esc(t + '：' + hint)}">${icon(ic)}<span class="lk">${icon('lock')}</span><b>${t}</b><small>${esc(hint)}</small></button>`).join('')}</nav>
  </div>`;
  v.querySelector('#gear').addEventListener('click', () => A.go('save'));
  v.addEventListener('click', e => {
    const l = e.target.closest('[data-hint]'); if (l) { toast(l.dataset.hint); return; }
    const card = e.target.closest('#case .card'); if (card && A.pages.dex.openCard && S.unlocked('dex')) A.pages.dex.openCard(card.dataset.id);
  });
  if (off) off(); off = C.delegate(v.querySelector('#case'));
  G.lobby(v, v.querySelector('#cta'));
}
A.pages.lobby = { title: '大廳', bare: true, render, destroy() { if (off) off(); off = null; G.clear(); } };
})();
