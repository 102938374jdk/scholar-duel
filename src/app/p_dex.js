/* 圖鑑 v2：書架（四學院各一冊＋導師與家具冊）→ 每冊依課本章節分頁 → 每格是卡或紙剪影，格下有版本小圓點。
   效能：只有捲到看得到的格子才畫卡面（IntersectionObserver），離開畫面就收掉。 */
(() => {
'use strict';
const { esc, icon, modal, toast, sfx } = window.SDUI, S = window.SDStore, R = window.SDRules, A = window.SDApp, C = window.SDCard, G = window.SDGuide;
const CH = window.SD_CHAPTERS || {};
const BOOKS = [['chi', '文學院', '文'], ['edu', '哲思院', '哲'], ['dev', '心理院', '心'], ['cur', '課程院', '課'], ['extra', '導師與家具', '師']];
const MS = [10, 25, 50, 75, 100];
const VL = { normal: '普通', holo: '閃卡', full: '全圖閃', gold: '金箔' };
let io = null, off = null, shown = [], timers = [];
const mem = {};                                  // 每冊上次看到哪一章

const chapOf = c => (c.secs && c.secs[0] ? c.secs[0].split('-').slice(0, 2).join('-') : '');
const num = id => id.split('-').map(x => +x || 0);
let cache = null;
/* 冊 → 章（頁）→ 節 → 卡 */
function build() {
  if (cache) return cache;
  cache = {};
  R.FACS.forEach(f => {
    const pages = {};
    R.COLLECT.filter(c => c.fac === f && c.type !== 'furniture').forEach(c => { const k = chapOf(c) || f + '-0'; (pages[k] || (pages[k] = [])).push(c); });
    cache[f] = Object.keys(pages).sort((a, b) => { const pa = a.split('-')[0] === f ? 0 : 1, pb = b.split('-')[0] === f ? 0 : 1; return pa - pb || num(a)[1] - num(b)[1]; }).map(k => {
      const secs = {}; pages[k].forEach(c => { const sk = c.secs[0] || k; (secs[sk] || (secs[sk] = { id: sk, title: (c.secn && c.secn[0]) || '', cards: [] })).cards.push(c); });
      const list = Object.values(secs).sort((a, b) => num(a.id)[2] - num(b.id)[2]);
      list.forEach(x => x.cards.sort((a, b) => a.no - b.no));
      return { id: k, title: CH[k] || '其他', cards: pages[k], secs: list };
    });
  });
  const mentors = window.SD_CARDS.filter(c => c.type === 'mentor');
  cache.extra = [{ id: 'mentor', title: '四位導師', cards: mentors, secs: [{ id: 'mentor', title: '', cards: mentors }], free: true }].concat(R.FACS.map(f => {
    const cards = R.COLLECT.filter(c => c.type === 'furniture' && c.fac === f).sort((a, b) => a.no - b.no);
    return { id: 'furn-' + f, title: R.FAC_NAME[f] + '家具', cards, secs: [{ id: 'furn-' + f, title: '', cards }] };
  }));
  return cache;
}
const bookCards = k => build()[k].reduce((a, p) => a.concat(p.free ? [] : p.cards), []);
const haveN = list => list.reduce((n, c) => n + (S.owned(c.id) > 0), 0);
const freshN = list => { const f = S.get().fresh; return list.reduce((n, c) => n + (f[c.id] ? 1 : 0), 0); };

/* ---------- 書架 ---------- */
function shelf(v) {
  const st = S.dexStat(), pct = st.have / st.total * 100;
  v.innerHTML = `<div class="dx-shelf">
    <div class="dx-total"><div class="dx-ring" style="--p:${pct.toFixed(2)}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="r0"/><circle cx="60" cy="60" r="52" class="r1" pathLength="100" stroke-dasharray="${pct.toFixed(2)} 100"/></svg><b>${pct < 10 ? pct.toFixed(1) : Math.round(pct)}<i>%</i></b></div>
      <div class="dx-tn"><b>${st.have}</b><span>/ ${st.total} 張</span><em>${icon('spark')}${st.shiny}</em></div></div>
    <div class="dx-books">${BOOKS.map(([k, name, g]) => {
      const list = bookCards(k), h = haveN(list), f = freshN(list), p = h / list.length * 100;
      return `<a class="bk f-${k}${h === list.length ? ' done' : ''}" href="#/dex/${k}" aria-label="${name}，已收集 ${h}/${list.length}">
        <span class="bk-seal">${g}</span><b class="bk-name">${name}</b>
        <span class="bk-bar"><i style="transform:scaleX(${(p / 100).toFixed(3)})"></i></span><span class="bk-n"><b>${h}</b> / ${list.length}</span>
        ${f ? `<em class="bk-new">新 ${f}</em>` : ''}</a>`;
    }).join('')}</div>
  </div>`;
}

/* ---------- 一冊 ---------- */
function slot(c) {
  const own = S.owned(c.id) > 0, isM = c.type === 'mentor', fresh = S.get().fresh[c.id];
  const vers = isM ? [] : S.versions(c.id);
  return `<button type="button" class="sl ${own ? 'own' : 'miss'} t-${c.type}" data-id="${c.id}" data-fac="${c.fac}" aria-label="${own ? esc(c.name) : '還沒收集的卡'}">
    <span class="sl-card">${own ? '' : '<b>?</b>'}</span>
    <span class="sl-dots">${vers.map(x => `<i class="d-${x}${own && S.hasVer(c.id, x) ? ' on' : ''}" title="${VL[x]}"></i>`).join('')}</span>
    <span class="sl-name">${own ? esc(c.name) : 'No.' + String(c.no).padStart(3, '0')}</span>${fresh ? '<em class="sl-new">新</em>' : ''}</button>`;
}
function book(v, k, chap) {
  const pages = build()[k], B = BOOKS.find(b => b[0] === k);
  let pi = pages.findIndex(p => p.id === chap);
  if (pi < 0) { pi = pages.findIndex(p => p.id === mem[k]); if (pi < 0) { pi = pages.findIndex(p => freshN(p.cards)); if (pi < 0) pi = Math.max(0, pages.findIndex(p => haveN(p.cards) > 0)); } }
  const pg = pages[pi]; mem[k] = pg.id;
  const all = bookCards(k), h = haveN(all), pct = h / all.length * 100;
  const ph = pg.free ? pg.cards.length : haveN(pg.cards), done = ph === pg.cards.length;
  A.setTitle('圖鑑・' + B[1]);
  v.innerHTML = `<div class="dx-book f-${k}">
    <aside class="dx-side">
      <div class="dx-ms" aria-label="${B[1]}完成度 ${Math.floor(pct)}%"><b>${Math.floor(pct)}<i>%</i></b>
        <div class="ms-track"><i class="ms-fill" style="transform:scaleX(${(pct / 100).toFixed(3)})"></i>${k === 'extra' ? '' : MS.map(m => `<span class="ms-node${pct >= m ? ' on' : ''}" style="left:${m}%" data-hint="${m}%：${esc(S.msName(k, m))}${pct >= m ? '（已獲得）' : ''}" role="button" tabindex="0">${icon('gift')}</span>`).join('')}</div></div>
      <nav class="dx-tabs" aria-label="章節">${pages.map((p, i) => { const n = p.free ? p.cards.length : haveN(p.cards), f = freshN(p.cards); return `<a class="ct${i === pi ? ' on' : ''}${n === p.cards.length ? ' done' : ''}" href="#/dex/${k}/${p.id}" ${i === pi ? 'aria-current="page"' : ''}><b>${esc(p.title)}</b><span>${n}/${p.cards.length}</span>${f ? '<em></em>' : ''}</a>`; }).join('')}</nav>
    </aside>
    <section class="dx-page${done ? ' done' : ''}" aria-label="${esc(pg.title)}">
      ${done ? '<i class="pg-c tl"></i><i class="pg-c tr"></i><i class="pg-c bl"></i><i class="pg-c br"></i>' : ''}
      <header class="pg-head"><div class="pg-t"><small>第 ${pi + 1} / ${pages.length} 頁</small><h2>${esc(pg.title)}</h2></div>
        ${done ? `<span class="pg-badge">${icon('crown')}章節完成</span>` : `<span class="pg-n"><b>${ph}</b> / ${pg.cards.length}</span>`}</header>
      ${pg.secs.map(sc => `${sc.title ? `<h3 class="sec-h"><span>${esc(C.secOne ? C.secOne(sc.id) : sc.id)}</span>${esc(sc.title)}<i>${haveN(sc.cards)}/${sc.cards.length}</i></h3>` : ''}<div class="sl-grid">${sc.cards.map(slot).join('')}</div>`).join('')}
      <footer class="pg-nav">${pi > 0 ? `<a class="sub-btn" href="#/dex/${k}/${pages[pi - 1].id}">上一頁</a>` : '<span></span>'}${pi < pages.length - 1 ? `<a class="sub-btn" href="#/dex/${k}/${pages[pi + 1].id}">下一頁</a>` : '<span></span>'}</footer>
    </section>
  </div>`;
  const on = v.querySelector('.ct.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  /* 只畫看得到的格子 */
  io = new IntersectionObserver(es => es.forEach(e => {
    const box = e.target.firstElementChild, c = R.BY[e.target.dataset.id];
    if (e.isIntersecting) { if (!box.firstChild) box.innerHTML = C.html(c, c.type === 'mentor' ? 'normal' : S.bestVer(c.id), { mini: true }); }
    else if (box.firstChild) box.innerHTML = '';
  }), { rootMargin: '240px 0px' });
  v.querySelectorAll('.sl.own').forEach(el => io.observe(el));
  shown = pg.cards.filter(c => S.get().fresh[c.id]).map(c => c.id);
  v.querySelector('.dx-page').addEventListener('click', e => { const sl = e.target.closest('.sl'); if (sl) openCard(sl.dataset.id); });
  v.querySelector('.ms-track').addEventListener('click', e => { const n = e.target.closest('[data-hint]'); if (n) toast(n.dataset.hint); });
}

/* ---------- 放大看卡 ---------- */
function openCard(id) {
  const c = R.BY[id], isM = c.type === 'mentor', own = isM || S.owned(id) > 0;
  const fac = isM ? '導師' : R.FAC_NAME[c.fac];
  const m = modal('<div class="zm-in"></div>', { cls: 'zm', ovCls: 'zm-ov', label: own ? c.name : '還沒收集的卡' });
  const box = m.body.firstChild;
  if (!own) {
    box.innerHTML = `<div class="zm-card"><div class="zm-miss t-${c.type}" data-fac="${c.fac}"><b>?</b></div></div>
      <div class="zm-side"><h2 class="zm-name">？？？</h2><p class="zm-meta">${fac}・No.${String(c.no).padStart(3, '0')}</p>
      <p class="zm-hint">${c.secn && c.secn[0] ? '藏在「' + esc(c.secn[0]) + '」這一節，開卡包有機會遇見。' : '開卡包有機會遇見。'}</p></div>`;
    return;
  }
  let ver = isM ? 'normal' : S.bestVer(id);
  const vers = isM ? [] : S.versions(id), n = isM ? 0 : S.owned(id);
  const fi = isM ? null : S.foilInfo(id), inCase = S.get().showcase.includes(id);
  const foilBtn = !S.unlocked('foil') ? `<button type="button" class="zm-btn off" data-hint="閃粉上箔：收集到 3 張重複卡就解鎖">${icon('lock')}上箔</button>`
    : fi ? `<button type="button" class="zm-btn foil" id="foil">${icon('spark')}上箔<em>${S.get().dust >= fi.cost ? '' : '差 '}${S.get().dust >= fi.cost ? fi.cost : fi.cost - S.get().dust}</em></button>` : '<span class="zm-max">已是最高版本</span>';
  const caseBtn = !S.unlocked('showcase') ? `<button type="button" class="zm-btn off" data-hint="展示櫃：圖鑑收集到 5% 就解鎖">${icon('lock')}展示櫃</button>`
    : `<button type="button" class="zm-btn${inCase ? ' on' : ''}" id="case">${icon('gift')}${inCase ? '撤下展示櫃' : '放上展示櫃'}</button>`;
  box.innerHTML = `<div class="zm-card" id="zc">${C.html(c, ver, { tilt: true })}</div>
    <div class="zm-side"><h2 class="zm-name">${esc(c.name)}</h2><p class="zm-meta">${fac}${isM ? '' : '・' + R.RAR_NAME[c.rar] + '・×' + n}</p>
      ${vers.length ? `<div class="zm-vers" role="group" aria-label="卡面版本">${vers.map(x => S.hasVer(id, x) ? `<button type="button" class="zv d-${x}" data-v="${x}" aria-pressed="${ver === x}">${VL[x]}</button>` : `<button type="button" class="zv off" data-hint="還沒取得「${VL[x]}」版本">${icon('lock')}${VL[x]}</button>`).join('')}</div>` : ''}
      <div class="zm-act"><button type="button" class="zm-btn" id="flip">${icon('flip')}翻面看小檔案</button>${isM ? '' : foilBtn + caseBtn}</div>
      ${isM ? '' : `<p class="zm-dust">${icon('spark')}閃粉 <b>${S.get().dust}</b></p>`}</div>`;
  const card = box.querySelector('.card'); C.bind(card, { flip: true });
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.hint) { toast(b.dataset.hint); return; }
    if (b.dataset.v) { ver = b.dataset.v; S.setPref(id, ver); card.dataset.ver = C.okVer(c, ver); box.querySelectorAll('.zv[data-v]').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === ver)); sfx('flip'); }
    else if (b.id === 'flip') { const f = card.classList.toggle('is-flipped'); card.setAttribute('aria-pressed', f); sfx('flip'); }
    else if (b.id === 'foil') A.hooks.foil(id, m);
    else if (b.id === 'case') { const on = S.toggleShowcase(id); b.classList.toggle('on', on); b.lastChild.textContent = on ? '撤下展示櫃' : '放上展示櫃'; toast(on ? '放上展示櫃了（展示櫃 ' + S.get().showcase.length + '/' + S.showcaseCap() + '）' : '已撤下', on ? 'good' : ''); sfx('light'); }
  });
}

/* ---------- 引導步驟 2：新卡一格一格亮起 ---------- */
function firstLook(v) {
  const s = S.get(), st = S.dexStat();
  let ids = Object.keys(s.fresh); if (!ids.length) ids = R.COLLECT.filter(c => S.owned(c.id) > 0).map(c => c.id);
  ids = ids.slice(0, 5);
  v.innerHTML = `<div class="dn">
    <p class="dn-count" aria-live="polite"><b id="dn-n">0</b><span> / ${st.total}</span></p>
    <div class="dn-row">${ids.map(id => `<div class="dn-slot t-${R.BY[id].type}" data-id="${id}" data-fac="${R.BY[id].fac}"><span class="sl-card"><b>?</b></span><i class="dn-burst" aria-hidden="true"></i></div>`).join('')}</div>
    <div class="dn-end" id="dn-end" hidden><p class="dn-say">還有 <b>${st.total - st.have}</b> 張等你收集！</p><button type="button" class="cta-btn glow big" id="dn-go">繼續</button></div>
  </div>`;
  const slots = [...v.querySelectorAll('.dn-slot')];
  slots.forEach((el, i) => timers.push(setTimeout(() => {
    const c = R.BY[el.dataset.id];
    el.querySelector('.sl-card').innerHTML = C.html(c, S.bestVer(c.id), { mini: true });
    el.classList.add('lit'); sfx(S.bestVer(c.id) !== 'normal' ? 'shiny' : 'light');
    v.querySelector('#dn-n').textContent = i + 1;
  }, 700 + i * 520)));
  timers.push(setTimeout(() => { v.querySelector('#dn-n').textContent = st.have; v.querySelector('#dn-end').hidden = false; }, 900 + slots.length * 520));
  v.querySelector('#dn-go').addEventListener('click', async () => {
    S.seenCards(ids); S.setStep(3); S.syncUnlocks();
    const go = await G.unlock('battle');
    A.go(go ? 'battle' : 'lobby');
  });
}
function render(v, args) {
  const s = S.get();
  if (s.guide.step === 2 && !s.guide.skip) { A.setTitle('圖鑑'); firstLook(v); return; }
  if (args[0] && build()[args[0]]) book(v, args[0], args[1]); else { A.setTitle('圖鑑'); shelf(v); }
}
function destroy() {
  if (io) { io.disconnect(); io = null; } if (off) { off(); off = null; }
  timers.forEach(clearTimeout); timers = [];
  if (shown.length) { const ids = shown; shown = []; S.seenCards(ids); }
}
/* 在一冊裡按返回＝回書架 */
function back() { const h = location.hash.replace(/^#\/?/, '').split('/'); if (h.length > 1 && h[1] && S.get().guide.step !== 2) { A.go('dex'); return true; } return false; }
A.pages.dex = { title: '圖鑑', lock: 'dex', render, destroy, back, openCard };
/* 閃粉上箔：閃光動畫後換成新版本 */
A.hooks.foil = (id, m) => {
  const r = S.foil(id); if (!r.ok) { toast(r.why); return; }
  const wrap = m.body.querySelector('.zm-card'), card = wrap.querySelector('.card');
  wrap.classList.add('foiling'); sfx('shiny');
  setTimeout(() => { card.dataset.ver = C.okVer(R.BY[id], r.to); }, 420);
  setTimeout(() => { m.close(); openCard(id); toast('上箔成功：' + VL[r.to], 'good'); }, 1500);
};
A.pages.collection = A.pages.dex;                /* 舊畫面（牌組）還用這個名字叫放大視窗 */
})();
