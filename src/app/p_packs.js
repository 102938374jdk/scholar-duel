/* 開卡包：一張張翻開 */
(() => {
'use strict';
const { esc, toast } = window.SDUI, S = window.SDStore, R = window.SDRules, A = window.SDApp, C = window.SDCard;
const GLOW = r => r.ver === 'gold' || R.BY[r.id].rar === 3 ? 'ssr' : r.ver === 'full' ? 'full' : R.BY[r.id].rar === 2 ? 'sr' : r.ver !== 'normal' ? 'holo' : '';
let off = null;

function idle(v) {
  const n = S.get().packs;
  v.innerHTML = `
  <section class="panel packstage">
    <h1 class="h-page">開卡包</h1>
    <div class="packart ${n ? '' : 'empty'}" aria-hidden="true"><div class="pk-in"><svg viewBox="0 0 64 64" width="64" height="64"><path d="M32 6l7 14 15 2-11 11 3 15-14-8-14 8 3-15L10 22l15-2z" fill="#fffdf6"/></svg><b>知識家園</b><i>卡包</i><small>5 張・保證 1 張稀有以上</small></div></div>
    <p class="big-n center">${n ? `你有 <b>${n}</b> 包待開` : '目前沒有卡包'}</p>
    <div class="row center gap wrap">
      ${n ? '<button type="button" class="btn main big" id="open">開一包</button>' : '<a class="btn main big" href="#/supply">去讀書補給站答題</a><a class="btn soft big" href="#/battle">贏一場對戰</a>'}
    </div>
    <p class="muted center sm">機率：傳說約 1/20 包・史詩約 1/4 包；閃卡 1/8、全圖閃 1/60。重複的閃版會轉成墨點。</p>
  </section>`;
  const b = v.querySelector('#open'); if (b) b.addEventListener('click', () => reveal(v));
}
function reveal(v) {
  const res = S.openPack(); if (!res) { idle(v); return; }
  let left = res.length;
  v.innerHTML = `
  <section class="panel packstage">
    <div class="row between wrap gap"><h1 class="h-page">開卡包</h1><button type="button" class="btn soft sm" id="all">全部翻開</button></div>
    <p class="muted center" id="tip">點卡片翻開（越後面的越稀有）</p>
    <div class="deal" id="deal">${res.map((r, i) => `<div class="deal-slot ${GLOW(r)}" data-i="${i}" style="--d:${i * 90}ms">${C.html(R.BY[r.id], r.ver, { tilt: true, flipped: true, blank: true, label: '未翻開的卡' })}<span class="glowfx" aria-hidden="true"></span></div>`).join('')}</div>
    <div id="sum"></div>
  </section>`;
  const deal = v.querySelector('#deal');
  const done = () => {
    const nw = res.filter(r => r.isNew).length, ink = res.reduce((a, r) => a + r.ink, 0), s = S.get();
    v.querySelector('#tip').textContent = '開包完成';
    v.querySelector('#all').hidden = true;
    v.querySelector('#sum').innerHTML = `<div class="summary"><p><b>新卡 ${nw} 張</b>${ink ? `・重複閃版轉成墨點 +${ink}` : ''}</p><div class="row center gap wrap">${s.packs ? `<button type="button" class="btn main" id="again">再開一包（剩 ${s.packs}）</button>` : '<a class="btn main" href="#/supply">去補給站再賺卡包</a>'}<a class="btn soft" href="#/collection">看收藏冊</a><a class="btn soft" href="#/deck">去組牌</a></div></div>`;
    const ag = v.querySelector('#again'); if (ag) ag.addEventListener('click', () => reveal(v));
  };
  const flip = slot => {
    const card = slot.querySelector('.card'); if (!card.classList.contains('is-flipped')) return;
    card.classList.remove('is-flipped', 'is-blank'); card.setAttribute('aria-pressed', 'false');
    slot.classList.add('shown'); const r = res[+slot.dataset.i];
    if (r.isNew) slot.insertAdjacentHTML('beforeend', '<span class="newtag">新</span>');
    if (r.ink) slot.insertAdjacentHTML('beforeend', `<span class="newtag ink">墨 +${r.ink}</span>`);
    if (--left === 0) setTimeout(done, 500);
  };
  deal.addEventListener('click', e => { const s = e.target.closest('.deal-slot'); if (s) flip(s); });
  deal.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const s = e.target.closest('.deal-slot'); if (s) { e.preventDefault(); flip(s); } } });
  v.querySelector('#all').addEventListener('click', () => { [...deal.children].forEach((s, i) => setTimeout(() => flip(s), i * 160)); });
  if (off) off(); off = C.delegate(deal);
}
A.pages.packs = { title: '開卡包', render: idle, destroy() { if (off) off(); off = null; } };
})();
