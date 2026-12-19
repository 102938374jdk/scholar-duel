/* 讀書補給站 v2：每題像翻開一張卡。答對 → 連擊寶石亮一顆，5 顆滿 → 卡包掉下來；答錯 → 卡片翻面，看一小段詳解。
   第一次（guide.sup=0）由聚光燈帶著答完第 1 題。 */
(() => {
'use strict';
const { esc, icon, toast, sfx } = window.SDUI, S = window.SDStore, A = window.SDApp, G = window.SDGuide;
let timers = [];
const later = (f, ms) => { const t = setTimeout(f, ms); timers.push(t); return t; };

function pick(lastId) {
  const Q = window.SD_QUIZ, s = S.get().quiz;
  const w = Q.map(q => { const r = s[q.id]; return !r ? 3 : r.ng > r.ok ? 2.4 : 1 / (1 + r.ok); });
  let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
  for (; i < Q.length - 1; i++) { r -= w[i]; if (r <= 0) break; }
  let q = Q[i]; if (q.id === lastId) q = Q[(i + 1) % Q.length];
  return { q, order: q.opts.map((_, k) => k).sort(() => Math.random() - .5) };
}
/* 詳解縮成一小段（最多約 80 字，盡量斷在句號） */
function brief(t) {
  t = String(t || '').replace(/\s+/g, ' ').trim();
  if (t.length <= 84) return t;
  const cut = t.slice(0, 84), i = Math.max(cut.lastIndexOf('。'), cut.lastIndexOf('；'));
  return i > 28 ? cut.slice(0, i + 1) : cut + '…';
}
const isRight = (q, k) => q.ans === 'all' || (Array.isArray(q.ans) ? q.ans.includes(+k) : +k === q.ans);

function render(v) {
  const g0 = S.get().guide;
  let guided = !g0.sup && g0.step >= 6 && !g0.skip, cur = null;
  const L = 'ABCD';
  v.innerHTML = `<div class="sp">
    <div class="sp-top">
      <div class="sp-gems" id="gems" role="progressbar" aria-valuemin="0" aria-valuemax="5" aria-label="答對 5 題得 1 包卡包">${[0, 1, 2, 3, 4].map(i => `<i class="sp-gem"></i>`).join('')}<span class="sp-gp">${icon('pack')}</span></div>
      <p class="sp-day" id="day"></p>
    </div>
    <div class="sp-card" id="card"><div class="sp-in" id="in">
      <div class="sp-face sp-front"><small class="sp-topic" id="topic"></small><p class="sp-q" id="q"></p></div>
      <div class="sp-face sp-back"><b class="sp-res" id="res"></b><p class="sp-exp" id="exp"></p></div>
    </div></div>
    <div class="sp-opts" id="opts"></div>
    <div class="sp-act"><button type="button" class="cta-btn glow" id="nx" hidden>下一題</button></div>
    <div class="sp-drop" id="drop" hidden aria-hidden="true"><div class="kpack"><span class="kpack-top"></span><span class="kpack-body"><span class="kpack-star">${icon('spark')}</span><b>學者卡包</b></span></div></div>
  </div>`;
  const $ = s => v.querySelector(s);
  const paint = () => {
    const d = S.get().daily, n = d.answered % 5, cap = d.packsQ >= 10;
    v.querySelectorAll('.sp-gem').forEach((g, i) => g.classList.toggle('on', i < n));
    $('#gems').setAttribute('aria-valuenow', n);
    $('#day').textContent = cap ? '今天的卡包領滿了，繼續練習也有收穫' : `今日 ${d.packsQ} / 10 包`;
  };
  const deal = () => {
    cur = pick(cur && cur.q.id); cur.done = false;
    const q = cur.q, inn = $('#in');
    inn.className = 'sp-in'; void inn.offsetWidth; inn.classList.add('sp-dealt');
    $('#topic').textContent = q.topic || '';
    $('#q').textContent = q.q;
    $('#opts').innerHTML = cur.order.map((k, i) => `<button type="button" class="sp-opt" data-k="${k}"><i>${L[i]}</i><span>${esc(q.opts[k])}</span></button>`).join('');
    $('#nx').hidden = true; sfx('flip');
    $('#card').classList.remove('ok');
    if (guided) later(() => { if (!cur.done) G.spot($('#opts'), { text: '選一個你覺得對的答案！', pad: 8, round: 26 }); }, 750);
  };
  const answer = btn => {
    if (cur.done) return; cur.done = true; G.clear();
    const q = cur.q, ok = isRight(q, btn.dataset.k);
    v.querySelectorAll('.sp-opt').forEach(o => { o.disabled = true; if (isRight(q, o.dataset.k)) o.classList.add('right'); });
    if (!ok) btn.classList.add('wrong');
    const r = S.recordQuiz(q.id, ok, { supply: true });
    r.unlocked.forEach(n => toast(`「${n}」的閃卡版解鎖了！`, 'good'));
    paint();
    if (ok) {
      sfx('rare'); $('#card').classList.add('ok');
      const gem = v.querySelectorAll('.sp-gem.on'); const last = gem[gem.length - 1] || v.querySelector('.sp-gem'); if (last) { last.classList.remove('pop'); void last.offsetWidth; last.classList.add('pop'); }
    } else {
      $('#res').textContent = '再想想';
      const right = q.ans === 'all' ? '' : (Array.isArray(q.ans) ? q.ans : [q.ans]).map(k => L[cur.order.indexOf(+k)]).join('、');
      $('#exp').innerHTML = `${right ? `<span class="sp-ans">答案 ${right}</span>` : ''}${esc(brief(q.exp))}`;
      later(() => { $('#in').classList.add('flip'); sfx('flip'); }, 250);
    }
    if (r.packs) later(() => dropPack(), 500);
    const nx = $('#nx'); later(() => { nx.hidden = false; nx.focus({ preventScroll: true }); }, ok ? 450 : 900);
    if (guided) { g0.sup = 1; guided = false; S.commit(); later(() => G.spot(nx, { text: '答對 5 題，就能得到 1 包卡包！', pad: 12 }), ok ? 800 : 1200); }
  };
  const dropPack = () => {
    const d = $('#drop'); d.hidden = false; d.classList.remove('go'); void d.offsetWidth; d.classList.add('go'); sfx('unlock');
    later(() => { d.hidden = true; toast('得到 1 包卡包！', 'good'); }, 2100);
  };
  $('#opts').addEventListener('click', e => { const b = e.target.closest('.sp-opt'); if (b) answer(b); });
  $('#nx').addEventListener('click', () => { G.clear(); deal(); });
  paint(); deal();
}
A.pages.supply = { title: '補給站', render, destroy() { timers.forEach(clearTimeout); timers = []; G.clear(); } };
})();
