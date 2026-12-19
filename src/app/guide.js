/* 循序引導（window.SDGuide）：聚光燈遮罩、解鎖彈窗、開場畫面、步驟引擎。
   進度存在存檔 guide.step：0 開場 → 1 開新手包 → 2 看圖鑑 → 3～5 教學對戰 1～3 → 6 補給站 → 7 等牌組解鎖 → 8 完成 */
(() => {
'use strict';
const { esc, icon, sfx } = window.SDUI, S = window.SDStore;
let live = null;

/* ---------- 聚光燈：只有 target 亮著、也只有它點得到 ---------- */
function clear() { if (live) { live.close(); live = null; } }
function spot(target, opts) {
  clear(); opts = opts || {};
  const el = document.createElement('div'); el.className = 'gd';
  el.innerHTML = `<i class="gd-m"></i><i class="gd-m"></i><i class="gd-m"></i><i class="gd-m"></i>
    <div class="gd-hole"><i></i></div><div class="gd-hand">${icon('hand')}</div>
    <p class="gd-say" role="status">${esc(opts.text || '')}</p>
    ${opts.onSkip ? '<button type="button" class="gd-skip">略過教學</button>' : ''}`;
  document.body.appendChild(el);
  const m = el.querySelectorAll('.gd-m'), hole = el.querySelector('.gd-hole'), hand = el.querySelector('.gd-hand'), say = el.querySelector('.gd-say');
  const pad = opts.pad == null ? 10 : opts.pad;
  let dead = false, n = 0;
  const lay = () => {
    if (dead) return;
    if (!document.body.contains(target)) { api.close(); return; }
    const r = target.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    const x = Math.max(0, r.left - pad), y = Math.max(0, r.top - pad), w = Math.min(W, r.right + pad) - x, h = Math.min(H, r.bottom + pad) - y;
    const set = (e, l, t, ww, hh) => { e.style.cssText = `left:${l}px;top:${t}px;width:${Math.max(0, ww)}px;height:${Math.max(0, hh)}px`; };
    set(m[0], 0, 0, W, y); set(m[1], 0, y + h, W, H - y - h); set(m[2], 0, y, x, h); set(m[3], x + w, y, W - x - w, h);
    hole.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${opts.round || Math.min(40, h / 2)}px`;
    /* 泡泡：上面放得下就放上面，不然放下面；左右不超出畫面 */
    const sw = Math.min(340, W - 24); say.style.width = sw + 'px';
    const sh = say.offsetHeight || 60, above = y - sh - 26 > 8;
    const sx = Math.min(W - sw - 12, Math.max(12, x + w / 2 - sw / 2));
    say.style.left = sx + 'px'; say.style.top = (above ? y - sh - 26 : y + h + 26) + 'px';
    say.dataset.at = above ? 'above' : 'below';
    say.style.setProperty('--ax', Math.min(sw - 30, Math.max(30, x + w / 2 - sx)) + 'px');
    /* 手指：固定指在目標的左下角（不蓋到旁邊的文字） */
    hand.style.left = Math.max(4, Math.min(W - 60, x + 14)) + 'px'; hand.style.top = Math.min(H - 62, y + h - 10) + 'px';
    hand.dataset.at = 'below';
  };
  const tick = () => { lay(); if (!dead && n++ < 40) requestAnimationFrame(tick); };
  const api = { el, close() { if (dead) return; dead = true; removeEventListener('resize', lay); removeEventListener('scroll', lay, true); el.remove(); if (live === api) live = null; } };
  addEventListener('resize', lay); addEventListener('scroll', lay, true);
  tick();
  if (opts.onSkip) el.querySelector('.gd-skip').addEventListener('click', () => { api.close(); opts.onSkip(); });
  target.addEventListener('click', () => api.close(), { once: true });
  live = api; return api;
}

/* ---------- 解鎖彈窗：大圖示＋一句話＋「試試看」 ---------- */
const UNLOCK = {
  dex: { ic: 'dex', t: '圖鑑', s: '收到的每一張卡，都會在這裡亮起來。', go: 'dex', btn: '去看看' },
  battle: { ic: 'battle', t: '對戰', s: '想要更多卡包？打贏對手！', go: 'battle', btn: '試試看' },
  supply: { ic: 'supply', t: '補給站', s: '答對 5 題，就能再拿 1 包卡。', go: 'supply', btn: '試試看' },
  deck: { ic: 'deck', t: '牌組', s: '卡夠多了，組一副自己的牌吧！', go: 'deck', btn: '試試看' },
  ai1: { ic: 'battle', t: '普通電腦', s: '新對手登場：它會算費用、看場面。', go: 'battle', btn: '去挑戰' },
  foil: { ic: 'spark', t: '上箔', s: '用閃粉，把喜歡的卡升級成閃卡！', go: 'dex', btn: '去看看' },
  showcase: { ic: 'gift', t: '展示櫃', s: '挑你最得意的卡，放在大廳。', go: 'dex', btn: '去挑卡' },
  ai2: { ic: 'crown', t: '困難電腦', s: '最強的對手來了，贏它需要好牌組。', go: 'battle', btn: '去挑戰' }
};
/* 回傳 Promise<boolean>：true＝按了主按鈕 */
function unlock(key, over) {
  const u = Object.assign({}, UNLOCK[key] || {}, over || {});
  S.markSeen(key);
  return new Promise(res => {
    clear();
    const el = document.createElement('div'); el.className = 'ul'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '解鎖：' + u.t);
    el.innerHTML = `<div class="ul-rays" aria-hidden="true"></div>
      <div class="ul-box">
        <span class="ul-tag">解鎖</span>
        <div class="ul-ic">${icon(u.ic)}</div>
        <h2 class="ul-t">${esc(u.t)}</h2>
        <p class="ul-s">${esc(u.s)}</p>
        <button type="button" class="cta-btn glow" data-a="go">${esc(u.btn || '試試看')}</button>
        <button type="button" class="ul-later" data-a="no">等一下</button>
      </div>`;
    document.body.appendChild(el); sfx('unlock');
    el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; el.remove(); res(b.dataset.a === 'go'); });
    setTimeout(() => { const b = el.querySelector('[data-a=go]'); if (b) b.focus({ preventScroll: true }); }, 60);
  });
}

/* ---------- 開場（步驟 0） ---------- */
function intro(host, onStart) {
  const facs = ['chi', 'edu', 'dev', 'cur'];
  const X = [6, 26, 50, 72, 90, 4, 24, 47, 70, 90, 5, 89], Y = [5, 9, 2, 8, 4, 80, 84, 86, 82, 79, 40, 43], RO = [-18, 12, 6, -10, 20, -24, 16, -6, 28, -14, 9, -12], SC = [1, .8, .7, .9, 1, .85, .75, .7, .95, 1, .9, .9];
  const cards = X.map((x, i) => `<i class="in-card f-${facs[i % 4]}" style="--x:${x}%;--y:${Y[i]}%;--r:${RO[i]}deg;--s:${SC[i]};--d:${(i * -1.3).toFixed(1)}s;--t:${7 + i % 4 * 1.6}s"></i>`).join('');
  const el = document.createElement('div'); el.className = 'intro';
  el.innerHTML = `<div class="in-fog" aria-hidden="true"></div><div class="in-cards" aria-hidden="true">${cards}</div>
    <div class="in-mid"><div class="in-logo"><span class="in-seal">學</span><h1>學者對決</h1></div>
    <p class="in-say">把散落的學者卡，收回你的圖鑑吧！</p>
    <button type="button" class="cta-btn glow big" id="in-go">開始</button></div>`;
  host.appendChild(el);
  el.querySelector('#in-go').addEventListener('click', () => { sfx('unlock'); el.classList.add('out'); setTimeout(() => { el.remove(); onStart(); }, 520); });
}

/* ---------- 大廳的步驟引擎：開場 → 解鎖彈窗（一次一個）→ 聚光燈 ---------- */
const SAY = {
  1: '送你一包新手包，打開看看！', 2: '你的卡都收進圖鑑了，去看看！',
  3: '想要更多卡包？打贏對手！', 4: '再學一招：靈感與守護。', 5: '最後一課：紀念小物與羈絆。'
};
async function lobby(view, cta) {
  const s = S.get(), g = s.guide, A = window.SDApp;
  if (g.step === 0) {
    intro(view, () => {
      if (g.starter) g.step = 3; else { g.step = 1; s.packs += 1; }
      S.commit(); A.route();
    });
    return;
  }
  const todo = S.syncUnlocks().filter(k => { if (UNLOCK[k]) return true; S.markSeen(k); return false; });
  /* 引導期間，圖鑑與對戰的彈窗由流程自己帶（開完新手包、看完圖鑑時），這裡只補漏 */
  for (const k of todo) {
    if ((k === 'dex' && g.step <= 2) || (k === 'battle' && g.step <= 3 && !g.legacy)) { S.markSeen(k); continue; }
    if (!document.body.contains(view)) return;
    const go = await unlock(k);
    if (k === 'supply' && g.step === 6) S.setStep(7);
    if (go) { A.go(UNLOCK[k].go); return; }
  }
  if (!document.body.contains(view)) return;
  if (g.step === 7 && S.unlocked('deck')) S.setStep(8);
  if (!g.skip && g.step >= 1 && g.step <= 5 && cta) {
    const text = s.packs > 0 && g.step >= 3 ? '贏到卡包了，快打開！' : SAY[g.step];
    spot(cta, { text, onSkip: () => { S.skipGuide(); A.route(); } });
  }
}
window.SDGuide = { spot, clear, unlock, intro, lobby, UNLOCK };
})();
