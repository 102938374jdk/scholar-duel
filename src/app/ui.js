/* 共用小工具：跳出視窗、提示、確認框（不用 alert/confirm）（window.SDUI） */
(() => {
'use strict';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];

function toast(msg, kind) {
  let box = $('#toasts'); if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
  const t = document.createElement('div'); t.className = 'toast' + (kind ? ' ' + kind : ''); t.textContent = msg; box.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 2600);
}
let lastFocus = null;
/* 開視窗：回傳 {el, body, close}。opts：{cls, label, onClose} */
function modal(inner, opts) {
  opts = opts || {};
  lastFocus = document.activeElement;
  const ov = document.createElement('div'); ov.className = 'overlay';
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
window.SDUI = { esc, $, $$, toast, modal, confirmBox, pad };
})();
