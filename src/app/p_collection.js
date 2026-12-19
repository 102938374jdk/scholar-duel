/* 收藏冊：分頁（每頁 24 張），只有游標下那張卡跑 3D */
(() => {
'use strict';
const { esc, modal, confirmBox, toast } = window.SDUI, S = window.SDStore, R = window.SDRules, A = window.SDApp, C = window.SDCard;
const PER = 24;
const F = { fac: '', type: '', rar: '', cost: '', own: false, q: '', page: 0 };
const COSTS = ['0', '1', '2', '3', '4', '5', '6', '7+'];

function list() {
  const q = F.q.trim();
  return window.SD_CARDS.filter(c => (!F.fac || c.fac === F.fac) && (!F.type || c.type === F.type) && (F.rar === '' || c.rar === +F.rar)
    && (F.cost === '' || (F.cost === '7' ? c.cost >= 7 : c.cost === +F.cost)) && (!F.own || S.owned(c.id) > 0)
    && (!q || c.name.includes(q) || (c.owner || '').includes(q) || (c.text || '').includes(q)));
}
const chips = (key, items) => items.map(([v, t]) => `<button type="button" class="pchip" data-k="${key}" data-v="${v}" aria-pressed="${String(F[key]) === String(v)}">${t}</button>`).join('');

function tile(c) {
  const n = S.owned(c.id), ver = n ? S.bestVer(c.id) : 'normal';
  return `<div class="tile${n ? '' : ' locked'}" data-id="${c.id}">${C.html(c, ver, { tilt: false })}${n ? `<span class="cnt">×${n}</span>` : '<span class="cnt lock">未擁有</span>'}</div>`;
}
function render(v) {
  v.innerHTML = `
  <section class="panel filters">
    <div class="row between wrap gap"><h1 class="h-page">收藏冊</h1><label class="search"><span class="sr">搜尋</span><input id="q" type="search" placeholder="搜尋卡名或效果" value="${esc(F.q)}"></label></div>
    <div class="fgrid">
      <div class="frow"><b>學院</b><div class="chips">${chips('fac', [['', '全部'], ...R.FACS.map(f => [f, R.FAC_NAME[f]]), ['mentor', '導師']])}</div></div>
      <div class="frow"><b>種類</b><div class="chips">${chips('type', [['', '全部'], ['scholar', '學者'], ['souvenir', '紀念小物'], ['furniture', '家具'], ['mentor', '導師']])}</div></div>
      <div class="frow"><b>稀有度</b><div class="chips">${chips('rar', [['', '全部'], [0, '普通'], [1, '稀有'], [2, '史詩'], [3, '傳說']])}</div></div>
      <div class="frow"><b>費用</b><div class="chips">${chips('cost', [['', '全部'], ...COSTS.map((t, i) => [i === 7 ? '7' : i, t])])}</div></div>
    </div>
    <div class="row between wrap gap"><button type="button" class="pchip" id="own" aria-pressed="${F.own}">只看已擁有</button><div class="row gap wrap"><span class="muted" id="cnt"></span><button type="button" class="btn soft sm" id="spare">一鍵分解多餘卡</button></div></div>
  </section>
  <div id="grid" class="cgrid" aria-live="polite"></div>
  <div class="pager" id="pager"></div>`;
  const grid = v.querySelector('#grid');
  const draw = () => {
    const L = list(), pages = Math.max(1, Math.ceil(L.length / PER)); F.page = Math.min(F.page, pages - 1);
    grid.innerHTML = L.slice(F.page * PER, F.page * PER + PER).map(tile).join('') || '<p class="empty panel">沒有符合條件的卡。</p>';
    v.querySelector('#cnt').textContent = `共 ${L.length} 張・已擁有 ${L.filter(c => S.owned(c.id) > 0).length}`;
    v.querySelector('#pager').innerHTML = pages > 1 ? `<button type="button" class="btn soft sm" data-pg="-1" ${F.page === 0 ? 'disabled' : ''}>上一頁</button><span>第 ${F.page + 1} / ${pages} 頁</span><button type="button" class="btn soft sm" data-pg="1" ${F.page >= pages - 1 ? 'disabled' : ''}>下一頁</button>` : '';
    v.querySelectorAll('.pchip[data-k]').forEach(b => b.setAttribute('aria-pressed', String(F[b.dataset.k]) === b.dataset.v));
  };
  v.addEventListener('click', e => {
    const b = e.target.closest('.pchip[data-k]');
    if (b) { F[b.dataset.k] = b.dataset.v; if (b.dataset.k === 'fac' && b.dataset.v === 'mentor') F.type = 'mentor'; F.page = 0; draw(); return; }
    if (e.target.closest('#own')) { F.own = !F.own; v.querySelector('#own').setAttribute('aria-pressed', F.own); F.page = 0; draw(); return; }
    const pg = e.target.closest('[data-pg]'); if (pg) { F.page += +pg.dataset.pg; draw(); window.scrollTo({ top: v.querySelector('#grid').offsetTop - 70 }); return; }
    if (e.target.closest('#spare')) { spareAll(draw); return; }
    const t = e.target.closest('.tile'); if (t) openCard(t.dataset.id, draw);
  });
  v.querySelector('#q').addEventListener('input', e => { F.q = e.target.value; F.page = 0; draw(); });
  A.pages.collection._off = C.delegate(grid);
  draw();
}
async function spareAll(draw) {
  let n = 0, ink = 0; R.COLLECT.forEach(c => { const k = S.spare(c.id); n += k; ink += k * R.INK_DECOMP[c.rar]; });
  if (!n) { toast('沒有多餘的卡（每張保留 2 份）'); return; }
  if (await confirmBox(`把每張卡超過 2 份的部分分解掉？共 ${n} 張，可得 ${ink} 墨點。`, '分解')) { const r = S.decomposeAllSpare(); toast(`分解 ${r.n} 張，墨點 +${r.ink}`); draw(); }
}
/* 大圖視窗 */
function openCard(id, onChange) {
  const c = R.BY[id], isM = c.type === 'mentor';
  const m = modal('<div class="zoom"></div>', { cls: 'wide', label: c.name });
  const box = m.body.firstChild;
  let ver = S.owned(id) ? S.bestVer(id) : 'normal';
  const paint = () => {
    const n = isM ? 1 : S.owned(id), e = S.get().coll[id] || {};
    const vers = isM ? ['normal', 'holo', 'full'] : S.versions(id);
    const prog = S.get().holoProg[id] || 0;
    const lbl = { normal: '普通版', holo: '閃卡', full: '全圖閃', gold: '傳說金箔' };
    box.innerHTML = `
    <div class="zoom-card" id="zc">${C.html(c, ver, { tilt: true })}</div>
    <div class="zoom-info">
      <h2 class="zname">${esc(c.name)}</h2>
      <p class="muted">${C.KIND[c.type]}・${isM ? '導師' : R.FAC_NAME[c.fac] + (c.fac2 ? '／' + R.FAC_NAME[c.fac2] : '') + '・' + R.RAR_NAME[c.rar]}・${isM ? '' : '費用 ' + c.cost}</p>
      <p class="ztext">${esc(c.text || '')}</p>
      ${isM ? '' : `<p class="own-line"><b>${n ? '擁有 ' + n + ' 張' : '尚未擁有'}</b></p>`}
      <div class="seg" role="group" aria-label="卡面版本">${vers.map(x => { const ok = isM || S.hasVer(id, x) || (x === 'normal'); const has = isM ? true : S.hasVer(id, x); return `<button type="button" data-v="${x}" aria-pressed="${ver === x}" ${!isM && !has ? 'class="off"' : ''}>${lbl[x]}${!isM && !has ? '（未取得）' : ''}</button>`; }).join('')}</div>
      ${c.type === 'scholar' && !isM ? `<p class="muted sm">閃卡解鎖：答對這位學者的相關題 ${Math.min(5, prog)}/5${prog >= 5 ? '（已達成）' : ''}${n ? '' : '（需先擁有此卡）'}</p>` : ''}
      <div class="row gap wrap"><button type="button" class="btn soft" id="flip">翻到背面看課本重點</button>
      ${isM ? '' : `<button type="button" class="btn soft" id="craft">用 ${R.INK_CRAFT[c.rar]} 墨點合成 1 張</button>${S.spare(id) ? `<button type="button" class="btn soft" id="deco">分解多餘 ${S.spare(id)} 張（+${S.spare(id) * R.INK_DECOMP[c.rar]}）</button>` : ''}`}</div>
      <p class="muted sm">墨點 ${S.get().ink}・版本只差外觀，數值完全相同。</p>
    </div>`;
    const card = box.querySelector('.card'); C.bind(card, { flip: true });
    const lock = !isM && !S.hasVer(id, ver) && ver !== 'normal';
    if (!isM && !n) box.querySelector('#zc').classList.add('locked');
    box.querySelector('.seg').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; if (!isM && b.classList.contains('off')) { toast('還沒取得這個版本'); return; } ver = b.dataset.v; if (!isM && n) S.setPref(id, ver); card.dataset.ver = C.okVer(c, ver); box.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === ver)); });
    box.querySelector('#flip').addEventListener('click', () => { const f = card.classList.toggle('is-flipped'); card.setAttribute('aria-pressed', f); });
    const cr = box.querySelector('#craft'); if (cr) cr.addEventListener('click', () => { if (S.craft(id)) { toast('合成成功：' + c.name); paint(); onChange(); } else toast('墨點不夠'); });
    const de = box.querySelector('#deco'); if (de) de.addEventListener('click', () => { const k = S.spare(id); const ink = S.decompose(id, k); toast(`分解 ${k} 張，墨點 +${ink}`); paint(); onChange(); });
    void lock; void e;
  };
  paint();
}
A.pages.collection = { title: '收藏冊', render, destroy() { if (A.pages.collection._off) A.pages.collection._off(); }, openCard };
})();
