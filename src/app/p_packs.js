/* 開包儀式：卡包抖動 → 撕開 → 5 張背面排開（越稀有卡背光越強）→ 一張張翻 → 閃卡全螢幕閃光 → 一顆「下一步」 */
(() => {
'use strict';
const { esc, icon, pityHTML, sfx } = window.SDUI, S = window.SDStore, R = window.SDRules, A = window.SDApp, C = window.SDCard, G = window.SDGuide;
let off = null, timers = [];
const later = (f, ms) => { const t = setTimeout(f, ms); timers.push(t); return t; };
const shiny = r => r.ver !== 'normal';
/* 光的強度 0～3：翻開前就看得到，越稀有越亮 */
const glow = r => { const rar = R.BY[r.id].rar; return r.ver === 'gold' || r.ver === 'full' || rar === 3 ? 3 : shiny(r) || rar === 2 ? 2 : rar === 1 ? 1 : 0; };

function idle(v) {
  const s = S.get(), n = s.packs, starter = !s.guide.starter && n > 0, guided = s.guide.step === 1 && !s.guide.skip;
  if (!n) {
    const to = s.guide.step >= 6 && s.daily.wins >= 3 && S.unlocked('supply') ? ['supply', '去補給站答題'] : ['battle', '去對戰贏卡包'];
    v.innerHTML = `<div class="pk"><div class="pk-stage"><div class="kpack empty" aria-hidden="true"><span class="kpack-top"></span><span class="kpack-body"><span class="kpack-star">${icon('spark')}</span><b>學者卡包</b></span></div></div>
      <p class="pk-say">卡包開完了</p><a class="cta-btn glow" href="#/${to[0]}">${to[1]}</a>${pityHTML(S)}</div>`;
    return;
  }
  v.innerHTML = `<div class="pk">
    <div class="pk-stage"><i class="pk-halo" aria-hidden="true"></i>
      <button type="button" class="kpack${starter ? ' starter' : ''}" id="pack" aria-label="撕開卡包"><span class="kpack-top"></span><span class="kpack-body"><span class="kpack-star">${icon('spark')}</span><b>${starter ? '新手包' : '學者卡包'}</b><i>${starter ? '必有閃卡' : '5 張'}</i></span></button>
      ${n > 1 ? `<span class="pk-n" aria-label="還有 ${n} 包">×${n}</span>` : ''}
    </div>
    ${guided ? '' : '<p class="pk-say">點卡包，撕開它！</p>'}
    ${starter ? '' : pityHTML(S)}
  </div>`;
  const pack = v.querySelector('#pack');
  let busy = false;
  pack.addEventListener('click', () => {
    if (busy) return; busy = true; G.clear();
    pack.classList.add('shake');
    later(() => { sfx('tear'); pack.classList.add('torn'); v.querySelector('.pk').classList.add('opening'); }, 520);
    later(() => reveal(v), 1150);
  });
  if (guided) later(() => G.spot(pack, { text: '點卡包，撕開它！', pad: 16, round: 26 }), 350);
}
function reveal(v) {
  const res = S.openPack(); if (!res) { idle(v); return; }
  const s = S.get(), guided = s.guide.step === 1 && !s.guide.skip;
  let left = res.length;
  v.innerHTML = `<div class="pk rv">
    <div class="deal5" id="deal">${res.map((r, i) => `<div class="ds g${glow(r)}${shiny(r) ? ' shiny' : ''}" data-i="${i}" style="--d:${i * 110}ms"><i class="ds-glow" aria-hidden="true"></i><i class="ds-rays" aria-hidden="true"></i>${C.html(R.BY[r.id], r.ver, { tilt: true, flipped: true, blank: true, label: '還沒翻開的卡' })}</div>`).join('')}</div>
    <p class="pk-say" id="say">${guided ? '' : '點卡片，一張張翻開'}</p>
    <button type="button" class="sub-btn" id="all"${guided ? ' hidden' : ''}>全部翻開</button>
    <div class="rv-sum" id="sum" hidden></div>
  </div><i class="flash" id="flash" aria-hidden="true"></i>`;
  const deal = v.querySelector('#deal'), flash = v.querySelector('#flash');
  const done = () => {
    const nw = res.filter(r => r.isNew).length, sh = res.filter(shiny).length, ink = res.reduce((a, r) => a + r.ink, 0), st = S.get(), g = st.guide;
    v.querySelector('#all').hidden = true; v.querySelector('#say').hidden = true;
    let main, sub = '';
    if (g.step === 1) { S.setStep(2); S.syncUnlocks(); main = ['dex', '收進圖鑑']; }
    else if (st.packs > 0) { main = ['', `再開一包（剩 ${st.packs}）`]; sub = '<a class="sub-btn" href="#/lobby">回大廳</a>'; }
    else if (g.step >= 4 && g.step <= 5 && !g.skip) { main = ['battle', '下一場教學對戰']; sub = '<a class="sub-btn" href="#/dex">看圖鑑</a>'; }
    else { main = ['lobby', '回大廳']; sub = '<a class="sub-btn" href="#/dex">看圖鑑</a>'; }
    const sum = v.querySelector('#sum'); sum.hidden = false;
    sum.innerHTML = `<div class="sum-chips"><span class="chip new">新卡 <b>${nw}</b></span>${sh ? `<span class="chip sh">${icon('spark')}閃卡 <b>${sh}</b></span>` : ''}${ink ? `<span class="chip">閃粉 <b>+${ink}</b></span>` : ''}</div>
      <div class="sum-act">${main[0] ? `<a class="cta-btn glow" id="next" href="#/${main[0]}">${main[1]}</a>` : `<button type="button" class="cta-btn glow" id="next">${main[1]}</button>`}${sub}</div>`;
    if (!main[0]) sum.querySelector('#next').addEventListener('click', () => idle(v));
    if (g.step === 2 && main[0] === 'dex') later(async () => { if (!document.body.contains(v)) return; if (await G.unlock('dex')) A.go('dex'); }, 900);
  };
  const flip = slot => {
    const card = slot.querySelector('.card'); if (!card.classList.contains('is-flipped')) return;
    G.clear();
    card.classList.remove('is-flipped', 'is-blank'); card.setAttribute('aria-pressed', 'false');
    const r = res[+slot.dataset.i]; card.setAttribute('aria-label', R.BY[r.id].name);
    slot.classList.add('shown'); if (guided && left === res.length) v.querySelector('#say').textContent = '繼續翻！最後一張在發光';
    if (shiny(r)) { sfx('shiny'); flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go'); if (r.ver !== 'holo') flash.classList.add('gold'); }
    else sfx(glow(r) >= 2 ? 'rare' : 'flip');
    if (r.isNew) slot.insertAdjacentHTML('beforeend', '<em class="ds-tag">新</em>');
    else if (r.ink) slot.insertAdjacentHTML('beforeend', `<em class="ds-tag ink">閃粉 +${r.ink}</em>`);
    if (r.pity) slot.insertAdjacentHTML('beforeend', '<em class="ds-tag pity">保底</em>');
    if (--left === 0) later(done, shiny(r) ? 1000 : 550);
  };
  deal.addEventListener('click', e => { const sl = e.target.closest('.ds'); if (sl) flip(sl); });
  deal.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const sl = e.target.closest('.ds'); if (sl) { e.preventDefault(); flip(sl); } } });
  v.querySelector('#all').addEventListener('click', () => { [...deal.children].forEach((sl, i) => later(() => flip(sl), i * 220)); });
  if (off) off(); off = C.delegate(deal);
  if (guided) later(() => { if (left === res.length) G.spot(deal.children[0], { text: '點一下，把卡片翻開！', pad: 8, round: 16 }); }, 900);
}
A.pages.packs = { title: '開卡包', lock: 'packs', render: idle, destroy() { if (off) off(); off = null; timers.forEach(clearTimeout); timers = []; G.clear(); } };
})();
