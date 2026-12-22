/* 閘門（獨立運作，不依賴遊戲本體）：進入畫面 → 登入 → 申請／等待／被拒 → 下載本體（進度條）→ 呼叫 window.SDBoot()。
   只靠 window.SDNet 與 vendor/fonts.css。 */
(() => {
'use strict';
const root = document.getElementById('gate');
document.body.classList.add('g-on');
const N = () => window.SDNet;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const gateOn = () => !(N() && N().gateRequired && N().gateRequired() === false);
const LERR = { offline: '現在連不上登入服務', 'auth/invalid-credential': '帳號或密碼不對', 'auth/wrong-password': '帳號或密碼不對', 'auth/user-not-found': '找不到這個帳號', 'auth/invalid-email': '帳號格式不對', 'auth/too-many-requests': '試太多次了，晚點再試', 'auth/popup-closed-by-user': '已取消', 'auth/popup-blocked': '瀏覽器擋住了登入視窗', empty: '請輸入帳號和密碼' };
const FAC = ['c0', 'c1', 'c2', 'c3'];
const X = [6, 26, 50, 72, 90, 4, 24, 47, 70, 90, 5, 89], Y = [5, 9, 2, 8, 4, 80, 84, 86, 82, 79, 40, 43], RO = [-18, 12, 6, -10, 20, -24, 16, -6, 28, -14, 9, -12], SC = [1, .8, .7, .9, 1, .85, .75, .7, .95, 1, .9, .9];
const cards = X.map((x, i) => `<i class="g-card ${FAC[i % 4]}" style="--x:${x}%;--y:${Y[i]}%;--r:${RO[i]}deg;--s:${SC[i]};--d:${(i * -1.3).toFixed(1)}s;--t:${7 + i % 4 * 1.6}s"></i>`).join('');
root.innerHTML = `<div class="g-fog" aria-hidden="true"></div><div class="g-cards" aria-hidden="true">${cards}</div>
  <div class="g-mid" id="g-mid"><div class="g-logo" id="g-logo"><span class="g-seal">學</span><h1>學者對決</h1></div><div class="g-box" id="g-box"></div></div><p class="g-who" id="g-who" aria-live="polite"></p>`;
const $ = q => root.querySelector(q);
let openT = 0, phase = 'splash', acc = null, offs = [], busy = false;
const clearOffs = () => { offs.forEach(f => { try { f(); } catch (e) { /* 略 */ } }); offs = []; };
const offTag = on => { let e = $('#g-off'); if (!on) { if (e) e.remove(); return; } if (!e) { e = document.createElement('span'); e.id = 'g-off'; e.className = 'g-off'; e.textContent = '離線模式'; root.appendChild(e); } };
const box = html => { $('#g-box').innerHTML = html; };
const who = () => { const e = $('#g-who'); if (!e) return; const u = N() && N().user && N().user(); e.textContent = u ? '以 ' + u.name + ' 登入' : ''; };

function splash() {
  phase = 'splash';
  box('<p class="g-say">把散落的學者卡，收回你的圖鑑吧！</p><button type="button" class="g-btn main big" id="in-go">點一下開始</button>');
  $('#in-go').onclick = () => { if (gateOn()) startGate(); else loadGame(); };
  setTimeout(() => { const b = $('#in-go'); if (b) b.focus({ preventScroll: true }); }, 60);
}
function draw() {
  if (phase !== 'gate') return;
  const n = N(), st = n && n.status ? n.status() : {}, u = n && n.user && n.user();
  who();
  if (!n || st.mode === 'offline') { box('<p class="g-t">需要連線並登入才能遊玩</p><p class="g-n">請連上網路，並用網址（http／https）開啟遊戲，直接開檔案無法登入。</p><button type="button" class="g-btn main" data-g="retry">重新檢查</button>'); return; }
  if (!u) {
    box(`<p class="g-t">先登入教檢網帳號</p><form class="g-form" id="gl" autocomplete="on"><label class="g-fl"><span>帳號名稱或 email</span><input id="gi" class="g-in" autocomplete="username" required></label><label class="g-fl"><span>密碼</span><input id="gp" type="password" class="g-in" autocomplete="current-password" required></label>
      <div class="g-row"><button type="submit" class="g-btn main" id="gok">登入</button><button type="button" class="g-btn" data-g="google">用 Google 登入</button></div><p class="g-err" id="gerr" role="alert"></p></form>
      <p class="g-n">還沒帳號？<a href="${esc(n.texamUrl ? n.texamUrl() : '#')}" target="_blank" rel="noopener">到教檢網註冊</a></p>`);
    $('#gl').onsubmit = async e => { e.preventDefault(); $('#gok').disabled = true; $('#gerr').textContent = '登入中…'; const x = await n.signIn($('#gi').value, $('#gp').value); if (!(x && x.ok)) { const b = $('#gok'); if (b) b.disabled = false; const er = $('#gerr'); if (er) er.textContent = LERR[x && x.reason] || '登入失敗'; } };
    return;
  }
  if (!acc) { box('<div class="g-spin" aria-hidden="true"><i></i><i></i><i></i></div><p class="g-n">確認遊玩資格中…</p>'); return; }
  offTag(!!(acc && acc.offline));
  if (acc.st === 'ok') {
    phase = 'open'; clearOffs(); box('<p class="g-t open">核准了，歡迎！</p>'); $('#g-logo').classList.add('unlock');
    openT = setTimeout(loadGame, 900);
    Promise.resolve(acc.admin || (N().isAdmin && N().isAdmin())).then(ok => { if (!ok || phase !== 'open') return; clearTimeout(openT); box('<p class="g-t open">核准了，歡迎！</p><button type="button" class="g-btn main" data-g="enter">進入遊戲</button><a href="#" class="g-n" data-g="admin">管理：發佈遊戲本體</a>'); }).catch(() => {});
    return;
  }
  if (acc.st === 'pending') { box('<div class="g-spin" aria-hidden="true"><i></i><i></i><i></i></div><p class="g-t">已送出申請，等站長核准</p><p class="g-n">這個畫面會自動更新，核准後直接進入。你也可以先關掉，之後再回來。</p><button type="button" class="g-btn" data-g="withdraw">撤回申請</button>'); return; }
  if (acc.st === 'no') {
    const wait = acc.at && acc.at > Date.now();
    box(`<p class="g-t">這次申請沒有通過</p>${acc.note ? `<p class="g-note">站長附註：${esc(acc.note)}</p>` : ''}<p class="g-n">${wait ? '可以在 ' + esc(new Date(acc.at).toLocaleString('zh-TW')) + ' 之後再申請。' : '你可以補充說明後再申請一次。'}</p>${wait ? '' : '<button type="button" class="g-btn main" data-g="again">再申請一次</button>'}`); return;
  }
  box('<p class="g-t">申請遊玩資格</p><p class="g-n">《學者對決》需要站長核准才能玩。送出申請後，等站長看過就會開通。</p><label class="g-fl"><span>留言給站長（選填）</span><input id="gm" class="g-in" maxlength="80" placeholder="例如：我是哪個班的同學"></label><button type="button" class="g-btn main" data-g="apply">送出申請</button><p class="g-err" id="gerr" role="alert"></p>');
}
async function refresh() {
  const n = N(); if (!n || !n.access || !n.user()) { acc = null; draw(); return; }
  try { acc = await n.access(); } catch (e) { acc = null; }
  if (acc && acc.ok === false) acc = { st: 'none' };
  draw();
}
function startGate() {
  phase = 'gate'; acc = null; draw(); refresh();
  const n = N();
  if (n && n.onUser) offs.push(n.onUser(() => { acc = null; draw(); refresh(); }));
  if (n && n.onAccess) offs.push(n.onAccess(a => { if (a && a.st) { acc = a; draw(); } else refresh(); }));
}
$('#g-box').addEventListener('click', async e => {
  const b = e.target.closest('[data-g]'); if (!b) return; const k = b.dataset.g, n = N();
  if (k === 'retry') { if (n && n.init) await n.init(); draw(); refresh(); }
  else if (k === 'google') { const x = await n.signInGoogle(); if (!(x && x.ok)) { const er = $('#gerr'); if (er) er.textContent = LERR[x && x.reason] || '登入失敗'; } }
  else if (k === 'apply' || k === 'again') {
    const m = $('#gm'); b.disabled = true; const x = await n.apply(m ? m.value : '');
    if (x && x.ok) { acc = { st: 'pending' }; draw(); }
    else if (x && x.reason === 'pending') { acc = { st: 'pending' }; draw(); }
    else if (x && x.reason === 'already') { acc = { st: 'ok' }; draw(); }
    else if (x && x.reason === 'wait') { acc = { st: 'no', note: x.note || '', at: x.until || Date.now() + 3600000 }; draw(); }
    else { b.disabled = false; const er = $('#gerr'); if (er) er.textContent = x && x.reason === 'offline' ? '現在連不上，稍後再試' : '送出失敗，稍後再試'; }
  } else if (k === 'withdraw') { await n.withdraw(); acc = { st: 'none' }; draw(); }
  else if (k === 'reload') { loadGame(); }
  else if (k === 'enter') { loadGame(); }
  else if (k === 'admin') { e.preventDefault(); adminPanel(); }
  else if (k === 'pub') {
    const fl = $('#pk-f').files; if (!fl || !fl.length) return; b.disabled = true; const m = $('#pk-m'), bar = $('.g-bar'); bar.hidden = false; m.textContent = '發佈中…';
    const x = await n.admin.publishPkg(fl, p => { const f = typeof p === 'number' ? p : p && p.total ? p.done / p.total : 0; $('#g-fill').style.transform = 'scaleX(' + (f > 1 ? f / 100 : f) + ')'; });
    b.disabled = false; if (x && x.ok) $('#g-fill').style.transform = 'scaleX(1)'; m.textContent = x && x.ok ? '發佈完成' : '發佈失敗：' + ((x && x.reason === 'notadmin') ? '你不是管理員' : (x && x.reason) || '未知'); pkgVer();
  }
  else if (k === 'regate') { busy = false; startGate(); }
});

async function pkgVer() { const e = $('#pk-v'); if (!e) return; try { const i = await N().admin.pkgInfo(); e.textContent = '目前線上版本：' + (i && (i.version || i.ver || i.v) ? (i.version || i.ver || i.v) : '尚未發佈'); } catch (er) { e.textContent = '目前線上版本：讀不到'; } }
function adminPanel() {
  phase = 'admin'; busy = false; clearTimeout(openT);
  box('<p class="g-t">發佈遊戲本體</p><p class="g-n" id="pk-v">目前線上版本：讀取中…</p><p class="g-n">選擇 dist_pkg 資料夾裡的全部檔案（meta.json 與 part_*.json）。</p><input type="file" id="pk-f" class="g-in" multiple><div class="g-bar" hidden><i id="g-fill"></i></div><p class="g-n" id="pk-m" role="status"></p><div class="g-row"><button type="button" class="g-btn main" data-g="pub">發佈</button><button type="button" class="g-btn" data-g="enter">進入遊戲</button></div>');
  pkgVer();
}
async function loadGame() {
  if (busy) return; busy = true; phase = 'load'; clearOffs();
  box('<p class="g-t">準備遊戲中…</p><div class="g-bar" role="progressbar" aria-label="下載進度"><i id="g-fill"></i></div><p class="g-n" id="g-pct">0%</p>');
  const prog = p => { let f = typeof p === 'number' ? p : p && p.total ? p.done / p.total : p && p.pct != null ? p.pct : 0; if (f > 1) f /= 100; f = Math.max(0, Math.min(1, f || 0)); const el = $('#g-fill'); if (el) el.style.transform = 'scaleX(' + f + ')'; const t = $('#g-pct'); if (t) t.textContent = Math.round(f * 100) + '%'; };
  let r;
  try { r = await N().loadGame(prog); } catch (e) { r = { ok: false, reason: 'error', message: e && e.message }; }
  if (r && r.ok === false) { busy = false; const MSG = { offline: '連不上網路，請檢查連線後再試', guest: '登入已失效，請重新登入', denied: '你的帳號沒有遊玩資格（可能已被撤銷）', nopkg: '遊戲本體還沒有發佈，請聯絡站長', hash: '下載的檔案驗證失敗，請重新整理再試', error: '下載出了問題，請稍後再試' };
    if (r.reason === 'nopkg') { let adm = false; try { adm = N().isAdmin ? await N().isAdmin() : false; } catch (e) { /* 略 */ } if (adm) { box('<p class="g-t">遊戲本體還沒發佈</p><p class="g-n">你是管理員，先發佈本體再進遊戲。</p><button type="button" class="g-btn main" data-g="admin">發佈遊戲本體</button>'); return; } }
    box(`<p class="g-t">下載失敗</p><p class="g-n">${esc(MSG[r.reason] || MSG.error)}</p><button type="button" class="g-btn main" data-g="${r.reason === 'guest' || r.reason === 'denied' ? 'regate' : 'reload'}">${r.reason === 'guest' || r.reason === 'denied' ? '回到登入' : '重試'}</button>`); return; }
  prog(1);
  if (typeof window.SDBoot !== 'function') { box('<p class="g-t">遊戲載入失敗</p><button type="button" class="g-btn main" data-g="reload">重試</button>'); busy = false; return; }
  window.SDBoot();
  try { if (N().onRevoked) N().onRevoked(() => location.reload()); } catch (e) { /* 略 */ }
  root.classList.add('g-out'); document.body.classList.remove('g-on');
  setTimeout(() => { root.hidden = true; root.innerHTML = ''; }, 600);
}
try { if (N() && N().init) Promise.resolve(N().init()).catch(e => console.warn(e)); } catch (e) { console.warn(e); }
window.SDGate = { splash };
if (N() && N().onUser) N().onUser(who);
splash();
})();
