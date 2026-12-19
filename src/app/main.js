/* 外框與路由（hash）。v2：沒有網頁式導覽列——大廳是全畫面場景，其他畫面只有左上角一顆「返回」。
   頁面各自註冊在 SDApp.pages：{title, lock?, back?, bare?, render(view, args), destroy()} */
(() => {
'use strict';
const { $, esc, icon, toast } = window.SDUI, S = window.SDStore;
const pages = {};
const ALIAS = { home: 'lobby', collection: 'dex' };
const LOCK = { deck: 'deck', supply: 'supply' };            // 舊畫面的解鎖條件
let cur = null;
window.SDUI.setMuted(() => !!S.get().set.mute);

function shell() {
  $('#app').innerHTML = `
  <div class="bg" aria-hidden="true"><i class="bg-a"></i><i class="bg-b"></i><i class="bg-c"></i></div>
  <header class="hud" id="hud" hidden>
    <button type="button" class="hud-back" id="hud-back" aria-label="返回">${icon('back')}</button>
    <h1 class="hud-title" id="hud-title"></h1>
    <a class="hud-packs" id="hud-packs" href="#/packs" aria-label="未開卡包" hidden>${icon('pack')}<b></b></a>
  </header>
  <main id="view" tabindex="-1"></main>`;
  $('#hud-back').addEventListener('click', () => { if (cur && cur.back && cur.back() === true) return; go('lobby'); });
  S.subscribe(hud); hud(); S.subscribe(cosm); cosm();
}
function cosm() { const c = S.get().cosm || {}; document.body.dataset.back = c.back || ''; document.body.dataset.frame = c.frame || ''; }
function hud() { const a = $('#hud-packs'); if (!a) return; const n = S.get().packs; a.hidden = !n || (cur === pages.packs); a.querySelector('b').textContent = n; }
function parse() {
  const seg = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  let name = seg[0] || 'lobby'; name = ALIAS[name] || name;
  return { name: pages[name] ? name : 'lobby', args: seg.slice(1) };
}
function route() {
  let { name, args } = parse();
  let pg = pages[name];
  const lock = pg.lock || LOCK[name];
  if (lock && !S.unlocked(lock)) { name = 'lobby'; pg = pages.lobby; args = []; if (location.hash !== '#/lobby') { history.replaceState(null, '', '#/lobby'); } }
  const old = $('#view'), view = old.cloneNode(false); old.replaceWith(view);
  if (cur && cur.destroy) { try { cur.destroy(); } catch (e) { console.error(e); } }
  cur = pg;
  document.body.dataset.page = name;
  view.className = 'view v-' + name + (pg.bare ? ' bare' : '');
  $('#hud').hidden = !!pg.bare; $('#hud-title').textContent = pg.title || ''; hud();
  document.title = (pg.title && name !== 'lobby' ? pg.title + '・' : '') + '學者對決';
  try { pg.render(view, args); } catch (e) { console.error(e); view.innerHTML = '<div class="panel"><p>這一頁出了點問題，請重新整理。</p></div>'; }
  window.scrollTo(0, 0);
}
function go(n) { const h = '#/' + n; if (location.hash === h) route(); else location.hash = h; }
window.SDApp = { pages, hooks: {}, route, go, setTitle: t => { $('#hud-title').textContent = t; } };
window.addEventListener('hashchange', route);
window.addEventListener('DOMContentLoaded', () => { shell(); route(); });
})();
