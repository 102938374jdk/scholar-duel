/* 共用小工具：跳出視窗、提示、確認框（不用 alert/confirm）、紙藝圖示、保底條、音效（window.SDUI） */
(() => {
'use strict';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];

/* 提示佇列：一次一個、固定在畫面上緣、每個 1.8 秒 */
const tq = []; let tbusy = false;
function toast(msg, kind) { tq.push([msg, kind]); if (!tbusy) tnext(); }
function tnext() {
  const it = tq.shift(); if (!it) { tbusy = false; return; }
  tbusy = true;
  let box = $('#toasts'); if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
  const t = document.createElement('div'); t.className = 'toast' + (it[1] ? ' ' + it[1] : ''); t.textContent = it[0]; box.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => { t.remove(); tnext(); }, 250); }, 1800);
}
/* 大獎小彈窗：一次一個、按「好」關閉 */
const pq = []; let pbusy = false;
function prize(msg) { pq.push(msg); if (!pbusy) pnext(); }
function pnext() {
  const m = pq.shift(); if (!m) { pbusy = false; return; }
  pbusy = true;
  const d = modal(`<div class="sd-prize"><b>獲得獎勵</b><p>${esc(m)}</p><button type="button" class="cta-btn glow" data-ok>好</button></div>`, { label: '獎勵', cls: 'sd-prize-dlg', onClose: () => setTimeout(pnext, 150) });
  d.el.querySelector('[data-ok]').onclick = d.close;
}
let lastFocus = null;
/* 開視窗：回傳 {el, body, close}。opts：{cls, label, onClose} */
function modal(inner, opts) {
  opts = opts || {};
  lastFocus = document.activeElement;
  const ov = document.createElement('div'); ov.className = 'overlay ' + (opts.ovCls || '');
  ov.innerHTML = `<div class="dlg ${opts.cls || ''}" role="dialog" aria-modal="true" aria-label="${esc(opts.label || '視窗')}"><button type="button" class="dlg-x" aria-label="關閉">×</button><div class="dlg-body">${inner}</div></div>`;
  document.body.appendChild(ov); document.body.classList.add('no-scroll');
  const api = { el: ov, body: $('.dlg-body', ov), close() { document.removeEventListener('keydown', key); ov.remove(); if (!$('.overlay')) document.body.classList.remove('no-scroll'); if (opts.onClose) opts.onClose(); if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) { /* 略 */ } } };
  const key = e => { if (e.key === 'Escape' && ov === [...$$('.overlay')].pop()) api.close(); };
  document.addEventListener('keydown', key);
  ov.addEventListener('pointerdown', e => { if (e.target === ov) api.close(); });
  $('.dlg-x', ov).addEventListener('click', api.close);
  setTimeout(() => { const f = $('.dlg-body button, .dlg-body input, .dlg-x', ov); if (f && !opts.noFocus) f.focus({ preventScroll: true }); }, 30);
  return api;
}
/* 自製確認框，回傳 Promise<boolean> */
function confirmBox(msg, okLabel, danger) {
  return new Promise(res => {
    let done = false;
    const m = modal(`<h3 class="dlg-h">${esc(msg)}</h3><div class="row end"><button type="button" class="btn soft" data-a="no">取消</button><button type="button" class="btn ${danger ? 'danger' : 'main'}" data-a="ok">${esc(okLabel || '確定')}</button></div>`, { cls: 'small', label: '確認', onClose: () => { if (!done) res(false); } });
    m.body.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; done = true; res(b.dataset.a === 'ok'); m.close(); });
  });
}
const pad = (n, k) => String(n).padStart(k || 2, '0');

/* ---------- 紙藝圖示（viewBox 48，貼紙白邊由 CSS 的 .ic 處理） ---------- */
const P = {
  dex: '<path d="M6 10q9-4 18 1v29q-9-5-18-1z" fill="#3d4f9e"/><path d="M42 10q-9-4-18 1v29q9-5 18-1z" fill="#5a6dc0"/><path d="M11 17q5-2 9 0M11 23q5-2 9 0M28 17q5-2 9 0" stroke="#fffdf6" stroke-width="2.4" stroke-linecap="round" fill="none"/><path d="M30 24l2.2 4.4 4.8.7-3.5 3.4.8 4.8-4.3-2.3-4.3 2.3.8-4.8-3.5-3.4 4.8-.7z" fill="#ffd66b"/>',
  battle: '<path d="M9 7l5 1 17 19-5 5L8 13z" fill="#e0664a"/><path d="M39 7l-5 1-17 19 5 5L40 13z" fill="#c8452f"/><path d="M12 30l8 8-3 3-3-2-4 4-4-4 4-4-2-3z" fill="#6e4b3a"/><path d="M36 30l-8 8 3 3 3-2 4 4 4-4-4-4 2-3z" fill="#4a3428"/>',
  supply: '<path d="M8 20h26v10q0 10-13 10T8 30z" fill="#1f8f84"/><path d="M34 22h4q5 0 5 5t-5 5h-5v-4h4q1.5 0 1.5-1.5T37 25h-3z" fill="#14625b"/><path d="M15 15q-3-4 0-7M22 15q-3-4 0-7M29 15q-3-4 0-7" stroke="#9fd8cd" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M14 27l5 5 9-9" stroke="#fffdf6" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  deck: '<rect x="6" y="13" width="22" height="30" rx="4" fill="#8f660e" transform="rotate(-12 17 28)"/><rect x="13" y="9" width="22" height="30" rx="4" fill="#c9952a"/><rect x="21" y="8" width="22" height="30" rx="4" fill="#f1d58c" transform="rotate(12 32 23)"/><circle cx="33" cy="23" r="5" fill="#c9952a" transform="rotate(12 32 23)"/>',
  pack: '<path d="M11 8l3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3v32l-3-3-3 3-3-3-3 3-3-3-3 3-3-3-3 3z" fill="#d65a41"/><path d="M11 14h26v4H11z" fill="#8e2a1c" opacity=".5"/><path d="M24 20l2.6 5.2 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4.1 5.8-.8z" fill="#fffdf6"/>',
  bounty: '<path d="M10 8h24q4 0 4 4v24q0 4 4 4H16q-4 0-4-4V12q0-4-4-4z" fill="#f1d58c"/><path d="M10 8q4 0 4 4v4H6v-4q0-4 4-4z" fill="#c9952a"/><path d="M18 17h14M18 23h14M18 29h8" stroke="#8f660e" stroke-width="2.6" stroke-linecap="round"/><circle cx="33" cy="33" r="6" fill="#c8452f"/>',
  lock: '<path d="M15 21v-6a9 9 0 0118 0v6" fill="none" stroke="#6e4b3a" stroke-width="5" stroke-linecap="round"/><rect x="9" y="20" width="30" height="22" rx="6" fill="#4a3428"/><circle cx="24" cy="29" r="3.4" fill="#f1d58c"/><path d="M24 30v6" stroke="#f1d58c" stroke-width="3" stroke-linecap="round"/>',
  gear: '<path d="M24 5l4 1 1 5 4 2 5-2 3 4-3 4 1 4 5 2v5l-5 2-1 4 3 4-3 4-5-2-4 2-1 5-4 1-4-1-1-5-4-2-5 2-3-4 3-4-1-4-5-2v-5l5-2 1-4-3-4 3-4 5 2 4-2 1-5z" fill="#6e4b3a" transform="translate(2.4 2.4) scale(.9)"/><circle cx="24" cy="24" r="7" fill="#fbf0d9"/>',
  spark: '<path d="M24 3q2 15 21 21q-19 6-21 21q-2-15-21-21q19-6 21-21z" fill="#ffd66b"/><path d="M24 14q1 7 10 10q-9 3-10 10q-1-7-10-10q9-3 10-10z" fill="#fffdf6"/>',
  crown: '<path d="M6 36l-2-22 11 9 9-15 9 15 11-9-2 22z" fill="#c9952a"/><path d="M6 36h36v6H6z" fill="#8f660e"/><circle cx="24" cy="27" r="3.4" fill="#fffdf6"/>',
  back: '<path d="M28 9L13 24l15 15" fill="none" stroke="#4a3428" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>',
  flip: '<path d="M10 22a14 14 0 0126-6M38 26a14 14 0 01-26 6" fill="none" stroke="#4a3428" stroke-width="4.6" stroke-linecap="round"/><path d="M37 6v11H26zM11 42V31h11z" fill="#4a3428"/>',
  gift: '<rect x="7" y="20" width="34" height="22" rx="4" fill="#c8452f"/><rect x="5" y="13" width="38" height="10" rx="4" fill="#e0664a"/><path d="M21 13h6v29h-6z" fill="#ffd66b"/><path d="M24 13q-10-10-12-3t12 3q10-10 12-3t-12 3z" fill="#ffd66b"/>',
  hand: '<path d="M19 44q-8-5-9-13l-3-9q-1-4 2.500-4.500T14 21l2 5V8q0-4 3.500-4T23 8v12q4-3 7 0q4-2 6 1q5-1 5 5v8q0 8-6 14z" fill="#fffdf6" stroke="#4a3428" stroke-width="2.6" stroke-linejoin="round"/>'
};
const icon = (n, cls) => `<svg class="ic ${cls || ''}" viewBox="0 0 48 48" aria-hidden="true">${P[n] || ''}</svg>`;

/* ---------- 保底進度條（大廳與開包畫面共用） ---------- */
function pityHTML(S) {
  const p = S.pityLeft();
  const bar = (k, n, max, left, name) => `<div class="pity-row ${k}" title="${name}保底"><span class="pity-ic">${icon(k === 'h' ? 'spark' : 'crown')}</span><span class="pity-bar"><i style="transform:scaleX(${(n / (max - 1)).toFixed(3)})"></i></span><span class="pity-n">再 <b>${left}</b> 包必出${name}</span></div>`;
  return `<div class="pity" aria-label="保底進度">${bar('h', p.holoN, S.PITY.holo, p.holo, '閃卡')}${bar('s', p.ssrN, S.PITY.ssr, p.ssr, '傳說')}</div>`;
}

/* ---------- 音效（WebAudio 小合成，不用音檔；設定可關） ---------- */
let AC = null, muted = () => false;
function tone(freq, t0, dur, type, vol) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(0, AC.currentTime + t0); g.gain.linearRampToValueAtTime(vol || .12, AC.currentTime + t0 + .012); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + t0 + dur);
  o.connect(g); g.connect(AC.destination); o.start(AC.currentTime + t0); o.stop(AC.currentTime + t0 + dur + .02);
}
function noise(t0, dur, vol) {
  const n = Math.floor(AC.sampleRate * dur), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = buf; g.gain.value = vol || .1; s.connect(g); g.connect(AC.destination); s.start(AC.currentTime + t0);
}
function sfx(name) {
  if (muted()) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    if (name === 'tear') { noise(0, .32, .16); tone(180, .02, .2, 'triangle', .06); }
    else if (name === 'flip') { noise(0, .06, .07); tone(520, 0, .09, 'triangle', .07); }
    else if (name === 'rare') [660, 880, 1109].forEach((f, i) => tone(f, i * .07, .3, 'triangle', .09));
    else if (name === 'shiny') [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, i * .075, .55, 'sine', .11));
    else if (name === 'unlock') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .5, 'triangle', .1));
    else if (name === 'light') tone(880 + Math.random() * 200, 0, .25, 'sine', .08);
    else tone(440, 0, .08, 'triangle', .06);
  } catch (e) { /* 沒聲音也沒關係 */ }
}
window.SDUI = { esc, $, $$, toast, prize, modal, confirmBox, pad, icon, pityHTML, sfx, setMuted: f => { muted = f; } };
})();
