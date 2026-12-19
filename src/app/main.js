/* 外框與路由（hash）。頁面各自註冊在 SDApp.pages */
(() => {
'use strict';
const { $, esc } = window.SDUI, S = window.SDStore;
const pages = {};
const NAV = [['home', '首頁', '屋'], ['collection', '收藏冊', '冊'], ['packs', '卡包', '包'], ['deck', '組牌', '牌'], ['supply', '補給站', '讀'], ['battle', '對戰', '戰']];
let cur = null, curName = '';

function shell() {
  $('#app').innerHTML = `
  <header class="top"><div class="top-in">
    <a class="brand" href="#/home" aria-label="學者對決 首頁"><span class="brand-seal">學</span><span class="brand-t"><b>學者對決</b><small>知識家園卡牌</small></span></a>
    <nav class="nav" aria-label="主選單">${NAV.map(n => `<a href="#/${n[0]}" data-p="${n[0]}" class="${n[0] === 'battle' ? 'main' : ''}">${n[1]}</a>`).join('')}</nav>
    <div class="wallet"><a class="pill-stat" href="#/packs" title="未開卡包"><i>卡包</i><b id="w-packs">0</b></a><span class="pill-stat" title="墨點：分解多餘卡得到，可合成指定卡"><i>墨點</i><b id="w-ink">0</b></span></div>
  </div></header>
  <main id="view" tabindex="-1"></main>
  <nav class="tabbar" aria-label="主選單（手機）">${NAV.map(n => `<a href="#/${n[0]}" data-p="${n[0]}"><i aria-hidden="true">${n[2]}</i><span>${n[1]}</span></a>`).join('')}</nav>`;
  wallet(); S.subscribe(wallet);
}
function wallet() { const s = S.get(), a = $('#w-packs'), b = $('#w-ink'); if (a) { a.textContent = s.packs; b.textContent = s.ink; $('.pill-stat[href]').classList.toggle('has', s.packs > 0); } }
function route() {
  const name = (location.hash.replace(/^#\/?/, '').split('/')[0]) || 'home';
  const pg = pages[name] || pages.home;
  const old = $('#view'), view = old.cloneNode(false); old.replaceWith(view);
  if (cur && cur.destroy) { try { cur.destroy(); } catch (e) { console.error(e); } }
  document.querySelectorAll('.nav a,.tabbar a').forEach(a => a.classList.toggle('on', a.dataset.p === (pages[name] ? name : 'home')));
  view.className = 'view v-' + name; view.innerHTML = ''; cur = pg; curName = name;
  document.title = (pg.title ? pg.title + '・' : '') + '學者對決';
  try { pg.render(view); } catch (e) { console.error(e); view.innerHTML = '<div class="panel"><p>這一頁出了點問題，請重新整理。</p></div>'; }
  window.scrollTo(0, 0);
}
window.SDApp = { pages, route, go: n => { location.hash = '#/' + n; } };
window.addEventListener('hashchange', route);
window.addEventListener('DOMContentLoaded', () => { shell(); route(); });
})();
