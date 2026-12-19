/* 設定面板：卡背、頭像框、稱號、音效、重看教學、存檔（匯出／匯入／清除） */
(() => {
'use strict';
const { esc, icon, toast, confirmBox, sfx } = window.SDUI, S = window.SDStore, R = window.SDRules, A = window.SDApp;
const KIND = [['back', '卡背', '圖鑑達 10%'], ['frame', '頭像框', '圖鑑達 25%'], ['title', '稱號', '圖鑑達 50%／100%']];
function row(kind, label, need) {
  const s = S.get(), have = S.cosmetics(kind), cur = s.cosm[kind] || '';
  const all = [];
  R.FACS.forEach(f => {
    const ids = kind === 'title' ? [[f + ':0', S.COSM.title[f][0], 50], [f + ':1', S.COSM.title[f][1], 100]] : [[f, S.COSM[kind][f], kind === 'back' ? 10 : 25]];
    ids.forEach(([id, name, m]) => all.push({ id, name, f, m, on: have.some(h => h.id === id) }));
  });
  return `<section class="st-sec"><h2>${label}</h2><div class="st-grid" data-k="${kind}">
    <button type="button" class="st-opt${cur === '' ? ' sel' : ''}" data-id="" aria-pressed="${cur === ''}"><i class="st-sw st-none"></i><b>預設</b></button>
    ${all.map(o => o.on
      ? `<button type="button" class="st-opt${cur === o.id ? ' sel' : ''}" data-id="${o.id}" data-f="${o.f}" aria-pressed="${cur === o.id}"><i class="st-sw st-${kind}" data-f="${o.f}">${kind === 'title' ? '' : ''}</i><b>${esc(o.name)}</b></button>`
      : `<button type="button" class="st-opt off" data-hint="${R.FAC_NAME[o.f]}圖鑑達 ${o.m}% 解鎖"><i class="st-sw st-${kind}" data-f="${o.f}"></i><span class="lk">${icon('lock')}</span><b>${esc(o.name)}</b><small>${R.FAC_NAME[o.f].slice(0, 1)} ${o.m}%</small></button>`).join('')}
  </div></section>`;
}
function render(v) {
  const draw = () => {
    const s = S.get();
    v.innerHTML = `<div class="st">
      ${KIND.map(k => row(k[0], k[1], k[2])).join('')}
      <section class="st-sec"><h2>一般</h2><div class="st-list">
        <button type="button" class="st-row" id="mute"><b>音效</b><span>${s.set.mute ? '關' : '開'}</span></button>
        <button type="button" class="st-row" id="replay"><b>重看教學</b><span>從開場開始</span></button>
      </div></section>
      <section class="st-sec"><h2>存檔</h2>
        <details class="st-det"><summary>匯出・匯入・清除</summary>
          <p class="st-note">存檔在這個瀏覽器裡。換電腦或清除瀏覽器資料前，請先匯出。</p>
          <textarea id="ex" readonly rows="3" aria-label="存檔文字"></textarea>
          <div class="st-btns"><button type="button" class="sub-btn dk" id="cp">複製</button><button type="button" class="sub-btn dk" id="dl">下載檔案</button></div>
          <textarea id="im" rows="3" placeholder="貼上匯出的存檔文字" aria-label="貼上存檔文字"></textarea>
          <div class="st-btns"><button type="button" class="sub-btn dk" id="imb">匯入（取代目前存檔）</button><span id="imm" class="st-err"></span></div>
          <div class="st-btns"><button type="button" class="sub-btn dk danger" id="rs">清除存檔重新開始</button></div>
        </details></section>
    </div>`;
    const $ = q => v.querySelector(q);
    $('#ex').value = S.exportText();
    v.querySelectorAll('.st-grid').forEach(g => g.addEventListener('click', e => {
      const b = e.target.closest('.st-opt'); if (!b) return;
      if (b.dataset.hint) { toast(b.dataset.hint); return; }
      S.setCosm(g.dataset.k, b.dataset.id); sfx('light'); const y = scrollY; draw(); scrollTo(0, y);
    }));
    $('#mute').onclick = () => { s.set.mute = s.set.mute ? 0 : 1; S.commit(); draw(); };
    $('#replay').onclick = () => { S.replayGuide(); A.go('lobby'); };
    $('#cp').onclick = async () => { try { await navigator.clipboard.writeText($('#ex').value); toast('已複製'); } catch (e) { $('#ex').select(); toast('請按 Ctrl+C 複製'); } };
    $('#dl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([$('#ex').value], { type: 'application/json' })); a.download = 'scholar-duel-save.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    $('#imb').onclick = async () => { const t = $('#im').value.trim(); if (!t) { $('#imm').textContent = '請先貼上文字'; return; } if (!(await confirmBox('匯入會取代目前的存檔，確定嗎？', '匯入', true))) return; const err = S.importText(t); if (err) $('#imm').textContent = err; else { toast('匯入完成'); A.go('lobby'); } };
    $('#rs').onclick = async () => { if (await confirmBox('真的要清除全部存檔嗎？卡片、牌組與紀錄都會消失。', '清除', true)) { S.reset(); toast('已重新開始'); A.go('lobby'); } };
  };
  draw();
}
A.pages.save = { title: '設定', render };
})();
