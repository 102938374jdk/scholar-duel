/* 每日懸賞板：3 個懸賞、每天換。完成的亮起「領取」，一次只有一顆發亮。 */
(() => {
'use strict';
const { esc, icon, toast, sfx } = window.SDUI, S = window.SDStore, R = window.SDRules, A = window.SDApp;
const IC = { foilrate: 'spark', epic: 'crown', win: 'battle', quiz: 'supply', open: 'pack', shiny: 'spark' };
const GO = { foilrate: ['packs', '去開卡包'], epic: ['packs', '去開卡包'], open: ['packs', '去開卡包'], shiny: ['packs', '去開卡包'], win: ['battle', '去對戰'], quiz: ['supply', '去補給站'] };
const rw = x => x.rw.k === 'pack' ? `${icon('pack')}<b>${x.rw.n}</b><small>包</small>` : `${icon('spark')}<b>${x.rw.n}</b><small>閃粉</small>`;
function render(v) {
  const draw = () => {
    const b = S.ensureBounty(), list = b.list, firstReady = list.findIndex(x => x.prog >= x.goal && !x.claimed);
    const open = list.find(x => x.prog < x.goal), all = list.every(x => x.claimed);
    v.innerHTML = `<div class="bn">
      <p class="bn-sub">每天 0 點換新</p>
      <ul class="bn-list">${list.map((x, i) => {
        const done = x.prog >= x.goal;
        return `<li class="bn-note${x.claimed ? ' got' : done ? ' ready' : ''}" data-i="${i}">
          <span class="bn-ic" data-fac="${x.fac || ''}">${icon(IC[x.t])}</span>
          <div class="bn-tx"><b>${esc(S.bountyText(x))}</b>
            <span class="bn-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${x.goal}" aria-valuenow="${x.prog}"><i style="transform:scaleX(${(x.prog / x.goal).toFixed(3)})"></i></span><small>${x.prog} / ${x.goal}</small></div>
          <span class="bn-rw">${rw(x)}</span>
          ${x.claimed ? '<span class="bn-done">已領取</span>' : done ? `<button type="button" class="${i === firstReady ? 'cta-btn glow' : 'sub-btn dk'} bn-claim" data-c="${i}">領取</button>` : '<span class="bn-todo">進行中</span>'}
        </li>`;
      }).join('')}</ul>
      ${firstReady < 0 && !all && open ? `<a class="cta-btn glow" href="#/${GO[open.t][0]}">${GO[open.t][1]}</a>` : ''}
      ${all ? '<p class="bn-all">今天的懸賞全部完成了！明天再來</p>' : ''}
    </div>`;
    v.querySelectorAll('.bn-claim').forEach(btn => btn.addEventListener('click', () => {
      const r = S.claimBounty(+btn.dataset.c); if (!r) return;
      sfx('unlock'); toast(r.k === 'pack' ? `得到 ${r.n} 包卡包！` : `得到 ${r.n} 閃粉！`, 'good');
      const li = btn.closest('.bn-note'); li.classList.add('claimed-pop'); setTimeout(draw, 500);
    }));
  };
  draw();
}
A.pages.bounty = { title: '每日懸賞', lock: 'supply', render };
})();
