/* 組牌：牌庫清單＋我的牌組（自動儲存） */
(() => {
'use strict';
const { esc, modal, confirmBox, toast } = window.SDUI, S = window.SDStore, R = window.SDRules, A = window.SDApp;
const st = { idx: 0, fac: '', type: '', rar: '', q: '', tab: 'pool', more: 60 };
const TNAME = { scholar: '學者', souvenir: '小物', furniture: '家具' };

function render(v) {
  const s = S.get();
  if (st.idx >= s.decks.length) st.idx = s.cur || 0;
  if (!s.decks.length) { S.saveDeck(-1, { name: '新牌組', hero: 'lin', cards: [] }); st.idx = 0; }
  const D = () => S.get().decks[st.idx];
  v.innerHTML = `
  <div class="row between wrap gap deck-head"><h1 class="h-page">組牌</h1>
    <div class="tabs2" role="tablist"><button type="button" data-t="pool" aria-pressed="true">牌庫</button><button type="button" data-t="deck" aria-pressed="false">我的牌組 <b id="tcount"></b></button></div></div>
  <div class="deckgrid" data-tab="pool">
    <section class="panel pool" aria-label="牌庫">
      <div class="row gap wrap"><label class="search"><span class="sr">搜尋</span><input id="dq" type="search" placeholder="搜尋卡名或效果" value="${esc(st.q)}"></label></div>
      <div class="chips" id="dchips"></div>
      <ul class="plist" id="plist"></ul>
    </section>
    <section class="panel mine" aria-label="我的牌組">
      <div class="decktabs" id="dtabs"></div>
      <div class="row gap wrap"><label class="grow"><span class="sr">牌組名稱</span><input id="dname" class="text" maxlength="14"></label></div>
      <div class="heroes" id="heroes" role="group" aria-label="導師"></div>
      <div class="curve" id="curve" aria-label="費用曲線"></div>
      <div id="vmsg" class="vmsg"></div>
      <ul class="dlist" id="dlist"></ul>
      <div class="row gap wrap"><button type="button" class="btn soft" id="auto">自動補滿</button><button type="button" class="btn soft" id="clear">清空</button><button type="button" class="btn soft" id="dup">複製</button><button type="button" class="btn danger" id="del">刪除</button></div>
    </section>
  </div>`;
  const $ = s => v.querySelector(s);

  const chipsHtml = () => {
    const ch = (k, items) => `<div class="frow"><b>${{ fac: '學院', type: '種類', rar: '稀有度' }[k]}</b><div class="chips">${items.map(([x, t]) => `<button type="button" class="pchip" data-k="${k}" data-v="${x}" aria-pressed="${String(st[k]) === String(x)}">${t}</button>`).join('')}</div></div>`;
    return ch('fac', [['', '全部'], ...R.FACS.map(f => [f, R.FAC_NAME[f]])]) + ch('type', [['', '全部'], ['scholar', '學者'], ['souvenir', '小物'], ['furniture', '家具']]) + ch('rar', [['', '全部'], [0, '普通'], [1, '稀有'], [2, '史詩'], [3, '傳說']]);
  };
  const poolList = () => {
    const d = D(), q = st.q.trim();
    const L = R.COLLECT.filter(c => S.owned(c.id) > 0 && (!st.fac || c.fac === st.fac || c.fac2 === st.fac) && (!st.type || c.type === st.type) && (st.rar === '' || c.rar === +st.rar) && (!q || c.name.includes(q) || (c.text || '').includes(q) || (c.owner || '').includes(q)))
      .sort((a, b) => a.cost - b.cost || b.rar - a.rar || a.no - b.no);
    $('#plist').innerHTML = L.slice(0, st.more).map(c => {
      const n = R.count(d.cards, c.id), why = R.canAdd(d.cards, c.id, S.owned);
      return `<li class="prow" data-id="${c.id}" data-fac="${c.fac}"><button type="button" class="pinfo" data-z="${c.id}" aria-label="看 ${esc(c.name)} 的卡面"><span class="cost">${c.cost}</span><span class="pn"><b>${esc(c.name)}</b><small>${TNAME[c.type]}・${R.RAR_SHORT[c.rar]}${c.text ? '・' + esc(c.text) : ''}</small></span></button><span class="pc">${n}/${c.rar === 3 ? 1 : 2}</span><button type="button" class="pm" data-a="${c.id}" ${why ? `disabled title="${esc(why)}"` : ''} aria-label="加入 ${esc(c.name)}">＋</button></li>`;
    }).join('') + (L.length > st.more ? `<li class="more"><button type="button" class="btn soft sm" id="more">顯示更多（還有 ${L.length - st.more} 張）</button></li>` : '') || '<li class="empty">沒有符合的卡。收藏更多卡再來吧。</li>';
  };
  const deckPane = () => {
    const d = D(), s2 = S.get(), res = R.validate(d.cards, S.owned);
    $('#tcount').textContent = `${d.cards.length}/30`;
    $('#dtabs').innerHTML = s2.decks.map((x, i) => `<button type="button" class="dtab" data-i="${i}" aria-pressed="${i === st.idx}">${esc(x.name)}</button>`).join('') + '<button type="button" class="dtab add" data-i="new" aria-label="新增牌組">＋ 新牌組</button>';
    if (document.activeElement !== $('#dname')) $('#dname').value = d.name;
    $('#heroes').innerHTML = Object.values(R.HEROES).map(h => `<button type="button" class="hsel" data-h="${h.hero}" aria-pressed="${d.hero === h.hero}"><b>${esc(h.name)}</b><small>${esc(h.skill)}・${h.cost} 靈感</small></button>`).join('');
    const mx = Math.max(4, ...res.stats.curve);
    $('#curve').innerHTML = res.stats.curve.map((n, i) => `<div class="cv"><i style="height:${n / mx * 100}%"></i><b>${n || ''}</b><span>${i === 7 ? '7+' : i}</span></div>`).join('');
    const t = res.stats.types;
    $('#vmsg').innerHTML = `<p class="${res.ok ? 'ok' : ''}">${res.ok ? '牌組完成，可以對戰！' : esc(res.errors.join('；'))}</p><p class="muted sm">學者 ${t.scholar}・小物 ${t.souvenir}・家具 ${t.furniture}｜傳說 ${res.stats.legends}/2・史詩 ${res.stats.epics}/4</p>`;
    const g = {}; d.cards.forEach(id => g[id] = (g[id] || 0) + 1);
    $('#dlist').innerHTML = Object.keys(g).map(id => R.BY[id]).sort((a, b) => a.cost - b.cost || b.rar - a.rar).map(c =>
      `<li class="prow" data-fac="${c.fac}"><button type="button" class="pinfo" data-z="${c.id}"><span class="cost">${c.cost}</span><span class="pn"><b>${esc(c.name)}</b><small>${TNAME[c.type]}・${R.RAR_SHORT[c.rar]}</small></span></button><span class="pc">×${g[c.id]}</span><button type="button" class="pm" data-r="${c.id}" aria-label="移除 ${esc(c.name)}">－</button></li>`).join('') || '<li class="empty">還沒有卡。從牌庫按「＋」加入，或按「自動補滿」。</li>';
  };
  const refresh = () => { poolList(); deckPane(); };
  const save = () => S.saveDeck(st.idx, D());

  $('#dchips').innerHTML = chipsHtml();
  v.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.t) { v.querySelector('.deckgrid').dataset.tab = t.dataset.t; v.querySelectorAll('.tabs2 button').forEach(b => b.setAttribute('aria-pressed', b === t)); return; }
    if (t.dataset.k) { st[t.dataset.k] = t.dataset.v; st.more = 60; $('#dchips').innerHTML = chipsHtml(); poolList(); return; }
    if (t.id === 'more') { st.more += 60; poolList(); return; }
    if (t.dataset.z) { A.pages.collection.openCard(t.dataset.z, () => {}); return; }
    if (t.dataset.a) { const d = D(); if (!R.canAdd(d.cards, t.dataset.a, S.owned)) { d.cards.push(t.dataset.a); save(); refresh(); } return; }
    if (t.dataset.r) { const d = D(), i = d.cards.lastIndexOf(t.dataset.r); if (i >= 0) d.cards.splice(i, 1); save(); refresh(); return; }
    if (t.dataset.h) { D().hero = t.dataset.h; save(); deckPane(); return; }
    if (t.dataset.i) {
      if (t.dataset.i === 'new') { st.idx = S.saveDeck(-1, { name: '新牌組 ' + (S.get().decks.length + 1), hero: 'lin', cards: [] }); } else { st.idx = +t.dataset.i; S.get().cur = st.idx; S.commit(); }
      refresh(); return;
    }
    if (t.id === 'auto') { const d = D(); const fac = guessFac(d.cards); d.cards = R.autoFill(d.cards, { owned: S.owned, fac: fac || undefined, bias: .1 }); if (d.cards.length < 30) d.cards = R.autoFill(d.cards, { owned: S.owned, bias: .1 }); save(); refresh(); toast(d.cards.length === 30 ? '已補滿 30 張' : '你的收藏不夠補滿，再多開幾包吧'); return; }
    if (t.id === 'clear') { D().cards = []; save(); refresh(); return; }
    if (t.id === 'dup') { const d = D(); st.idx = S.saveDeck(-1, { name: (d.name + ' 複本').slice(0, 14), hero: d.hero, cards: d.cards.slice() }); refresh(); toast('已複製'); return; }
    if (t.id === 'del') { confirmBox(`刪除牌組「${D().name}」？`, '刪除', true).then(ok => { if (!ok) return; S.deleteDeck(st.idx); st.idx = S.get().cur; if (!S.get().decks.length) S.saveDeck(-1, { name: '新牌組', hero: 'lin', cards: [] }); render(v); }); }
  });
  $('#dname').addEventListener('input', e => { D().name = e.target.value.slice(0, 14) || '未命名'; save(); const b = v.querySelector(`.dtab[data-i="${st.idx}"]`); if (b) b.textContent = D().name; });
  $('#dq').addEventListener('input', e => { st.q = e.target.value; st.more = 60; poolList(); });
  refresh();
}
function guessFac(cards) { const c = {}; cards.forEach(id => { const f = R.BY[id].fac; c[f] = (c[f] || 0) + 1; }); const k = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; return R.FACS.includes(k) ? k : ''; }
A.pages.deck = { title: '組牌', render };
})();
