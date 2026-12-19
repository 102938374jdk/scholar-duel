/* 牌組 v2：畫面只留「牌組卡片列、這副牌的卡、費用曲線、一顆主按鈕」。換導師、改名、挑卡都收在「手動調整」裡。 */
(() => {
'use strict';
const { esc, icon, modal, confirmBox, toast, sfx } = window.SDUI, S = window.SDStore, R = window.SDRules, A = window.SDApp, C = window.SDCard, G = window.SDGuide;
const st = { idx: 0, q: '', fac: '', more: 50 };
const TNAME = { scholar: '學者', souvenir: '小物', furniture: '家具' };
let io = null;

function guessFac(cards) { const c = {}; cards.forEach(id => { const f = R.BY[id].fac; c[f] = (c[f] || 0) + 1; }); const k = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; return R.FACS.includes(k) ? k : ''; }
function autoFill(d) {
  const fac = guessFac(d.cards) || bestFac();
  let cards = R.autoFill(d.cards, { owned: S.owned, fac: fac || undefined, bias: .1 });
  if (cards.length < 30) cards = R.autoFill(cards, { owned: S.owned, bias: .1 });
  d.cards = cards;
}
function bestFac() { const c = {}; R.COLLECT.forEach(x => { if (S.owned(x.id) > 0) c[x.fac] = (c[x.fac] || 0) + 1; }); return Object.keys(c).sort((a, b) => c[b] - c[a])[0] || ''; }

function render(v) {
  const s = S.get();
  if (!s.decks.length) S.saveDeck(-1, { name: '我的牌組', hero: 'lin', cards: [] });
  if (st.idx >= S.get().decks.length || st.idx < 0) st.idx = S.get().cur || 0;
  const D = () => S.get().decks[st.idx];
  const draw = () => {
    const decks = S.get().decks, d = D(), res = R.validate(d.cards, S.owned), g = S.get().guide;
    const grp = {}; d.cards.forEach(id => { grp[id] = (grp[id] || 0) + 1; });
    const ids = Object.keys(grp).sort((a, b) => R.BY[a].cost - R.BY[b].cost || R.BY[b].rar - R.BY[a].rar || R.BY[a].no - R.BY[b].no);
    const mx = Math.max(4, ...res.stats.curve), fac = guessFac(d.cards);
    v.innerHTML = `<div class="dk">
      <div class="dk-rail" role="tablist" aria-label="我的牌組">${decks.map((x, i) => {
        const ok = R.validate(x.cards, S.owned).ok;
        return `<button type="button" class="dk-box f-${guessFac(x.cards) || 'mentor'}${i === st.idx ? ' on' : ''}${ok ? ' ok' : ''}" data-i="${i}" role="tab" aria-selected="${i === st.idx}"><b>${esc(x.name)}</b><span>${x.cards.length}/30</span></button>`;
      }).join('')}<button type="button" class="dk-box add" data-i="new" aria-label="新增牌組"><b>＋</b><span>新牌組</span></button></div>
      <div class="dk-main">
        <section class="dk-cards" aria-label="這副牌的卡">${ids.length ? ids.map(id => `<button type="button" class="dk-tile" data-id="${id}" aria-label="${esc(R.BY[id].name)} ×${grp[id]}，點一下拿掉 1 張"><span class="dk-slot" data-id="${id}"></span>${grp[id] > 1 ? `<em>×${grp[id]}</em>` : ''}</button>`).join('') : `<div class="dk-empty"><b>0</b><span>按「自動組牌」，幫你挑好 30 張</span></div>`}</section>
        <aside class="dk-side">
          <div class="dk-count${res.ok ? ' full' : ''}"><b>${d.cards.length}</b><span>/ 30</span></div>
          <div class="dk-curve" aria-label="費用曲線">${res.stats.curve.map((n, i) => `<div><i style="height:${n / mx * 100}%"></i><b>${n || ''}</b><span>${i === 7 ? '7+' : i}</span></div>`).join('')}</div>
          ${res.ok ? `<button type="button" class="cta-btn glow" id="done">完成</button>` : `<button type="button" class="cta-btn glow" id="auto">自動組牌</button>`}
          <div class="dk-sub">${res.ok ? '<button type="button" class="sub-btn" id="auto">重新自動組</button>' : ''}<button type="button" class="sub-btn" id="adj">手動調整</button></div>
        </aside>
      </div>
    </div>`;
    /* 只畫看得到的卡 */
    if (io) io.disconnect();
    io = new IntersectionObserver(es => es.forEach(e => { const el = e.target; if (e.isIntersecting && !el.firstChild) { const c = R.BY[el.dataset.id]; el.innerHTML = C.html(c, S.bestVer(c.id), { mini: true }); } }), { rootMargin: '200px' });
    v.querySelectorAll('.dk-slot').forEach(el => io.observe(el));
    if (!res.ok && !g.deckg && !g.skip) setTimeout(() => { const a = v.querySelector('#auto'); if (a && document.body.contains(a)) G.spot(a, { text: '按這裡，自動幫你組好 30 張牌！', pad: 12 }); }, 600);
  };
  const save = () => S.saveDeck(st.idx, D());
  v.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.i) { if (b.dataset.i === 'new') st.idx = S.saveDeck(-1, { name: '牌組 ' + (S.get().decks.length + 1), hero: 'lin', cards: [] }); else { st.idx = +b.dataset.i; S.get().cur = st.idx; S.commit(); } draw(); return; }
    if (b.classList.contains('dk-tile')) { const d = D(), i = d.cards.lastIndexOf(b.dataset.id); if (i >= 0) d.cards.splice(i, 1); save(); draw(); return; }
    if (b.id === 'auto') {
      G.clear(); const d = D(); autoFill(d); save(); sfx('unlock');
      const g = S.get().guide; if (!g.deckg) { g.deckg = 1; if (g.step < 8) g.step = 8; S.commit(); }
      draw(); toast(d.cards.length === 30 ? '組好了！' : '收藏還不夠補滿，再多開幾包吧'); return;
    }
    if (b.id === 'done') { save(); toast('牌組已儲存', 'good'); A.go('lobby'); return; }
    if (b.id === 'adj') adjust(draw, save, D);
  };
  draw();
}
/* 手動調整：改名、換導師、從收藏挑卡 */
function adjust(redraw, save, D) {
  const m = modal(`<div class="adj">
    <label class="adj-n"><span class="sr">牌組名稱</span><input id="dname" class="text" maxlength="14" value="${esc(D().name)}"></label>
    <div class="heroes" id="heroes" role="group" aria-label="導師"></div>
    <div class="adj-f"><label class="search"><span class="sr">搜尋</span><input id="dq" type="search" placeholder="搜尋卡名" value="${esc(st.q)}"></label>
      <div class="chips" id="dchips"></div></div>
    <p class="adj-c" id="cnt"></p>
    <ul class="plist" id="plist"></ul>
    <div class="row between"><button type="button" class="btn danger" id="del">刪除這副牌</button><button type="button" class="btn main" id="ok">好了</button></div>
  </div>`, { cls: 'wide', label: '手動調整牌組', onClose: redraw });
  const $ = q => m.body.querySelector(q);
  const heroes = () => { $('#heroes').innerHTML = Object.values(R.HEROES).map(h => `<button type="button" class="hsel" data-h="${h.hero}" aria-pressed="${D().hero === h.hero}"><b>${esc(h.name)}</b><small>${esc(h.skill)}・${h.cost} 靈感</small></button>`).join(''); };
  const chips = () => { $('#dchips').innerHTML = [['', '全部'], ...R.FACS.map(f => [f, R.FAC_NAME[f]])].map(([k, t]) => `<button type="button" class="pchip" data-f="${k}" aria-pressed="${st.fac === k}">${t}</button>`).join(''); };
  const pool = () => {
    const d = D(), q = st.q.trim();
    const L = R.COLLECT.filter(c => S.owned(c.id) > 0 && (!st.fac || c.fac === st.fac || c.fac2 === st.fac) && (!q || c.name.includes(q) || (c.text || '').includes(q)))
      .sort((a, b) => a.cost - b.cost || b.rar - a.rar || a.no - b.no);
    $('#cnt').textContent = `牌組 ${d.cards.length} / 30`;
    $('#plist').innerHTML = L.slice(0, st.more).map(c => {
      const n = R.count(d.cards, c.id), why = R.canAdd(d.cards, c.id, S.owned);
      return `<li class="prow" data-fac="${c.fac}"><span class="pinfo static"><span class="cost">${c.cost}</span><span class="pn"><b>${esc(c.name)}</b><small>${TNAME[c.type]}・${R.RAR_SHORT[c.rar]}${c.text ? '・' + esc(c.text) : ''}</small></span></span><span class="pc">${n}/${c.rar === 3 ? 1 : 2}</span><button type="button" class="pm" data-r="${c.id}" ${n ? '' : 'disabled'} aria-label="拿掉 ${esc(c.name)}">－</button><button type="button" class="pm" data-a="${c.id}" ${why ? `disabled title="${esc(why)}"` : ''} aria-label="加入 ${esc(c.name)}">＋</button></li>`;
    }).join('') + (L.length > st.more ? '<li class="more"><button type="button" class="btn soft sm" id="more">顯示更多</button></li>' : '') || '<li class="empty">沒有符合的卡</li>';
  };
  heroes(); chips(); pool();
  m.body.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.h) { D().hero = b.dataset.h; save(); heroes(); }
    else if (b.dataset.f != null) { st.fac = b.dataset.f; chips(); pool(); }
    else if (b.dataset.a) { const d = D(); if (!R.canAdd(d.cards, b.dataset.a, S.owned)) { d.cards.push(b.dataset.a); save(); pool(); } }
    else if (b.dataset.r) { const d = D(), i = d.cards.lastIndexOf(b.dataset.r); if (i >= 0) d.cards.splice(i, 1); save(); pool(); }
    else if (b.id === 'more') { st.more += 50; pool(); }
    else if (b.id === 'ok') m.close();
    else if (b.id === 'del') { if (await confirmBox(`刪除牌組「${D().name}」？`, '刪除', true)) { S.deleteDeck(st.idx); st.idx = S.get().cur; if (!S.get().decks.length) S.saveDeck(-1, { name: '我的牌組', hero: 'lin', cards: [] }); m.close(); } }
  });
  $('#dname').addEventListener('input', e => { D().name = e.target.value.slice(0, 14) || '未命名'; save(); });
  $('#dq').addEventListener('input', e => { st.q = e.target.value; st.more = 50; pool(); });
}
A.pages.deck = { title: '牌組', lock: 'deck', render, destroy() { if (io) { io.disconnect(); io = null; } G.clear(); } };
})();
