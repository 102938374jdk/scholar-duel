/* 存檔管理：匯出／匯入／清除 */
(() => {
'use strict';
const { esc, toast, confirmBox } = window.SDUI, S = window.SDStore, A = window.SDApp;
A.pages.save = {
  title: '存檔管理',
  render(v) {
    v.innerHTML = `
    <section class="panel savebox">
      <h1 class="h-page">存檔管理</h1>
      <p class="muted">存檔放在這台電腦的瀏覽器裡（localStorage）。換電腦或清除瀏覽器資料前，請先匯出。</p>
      <h2>匯出</h2>
      <textarea id="ex" readonly rows="4" aria-label="存檔文字"></textarea>
      <div class="row gap wrap"><button type="button" class="btn soft" id="cp">複製文字</button><button type="button" class="btn soft" id="dl">下載成檔案</button></div>
      <h2>匯入</h2>
      <textarea id="im" rows="4" placeholder="貼上先前匯出的存檔文字" aria-label="貼上存檔文字"></textarea>
      <div class="row gap wrap"><button type="button" class="btn main" id="imb">匯入（會取代目前存檔）</button><span id="imm" class="warn"></span></div>
      <h2>清除</h2>
      <p class="muted">清除後會變成新玩家：送 4 副入門牌組與 3 包卡。</p>
      <div class="row"><button type="button" class="btn danger" id="rs">清除存檔重新開始</button></div>
    </section>`;
    const $ = s => v.querySelector(s), ex = $('#ex'); ex.value = S.exportText();
    $('#cp').onclick = async () => { try { await navigator.clipboard.writeText(ex.value); toast('已複製'); } catch (e) { ex.select(); toast('請按 Ctrl+C 複製'); } };
    $('#dl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ex.value], { type: 'application/json' })); a.download = 'scholar-duel-save.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    $('#imb').onclick = async () => { const t = $('#im').value.trim(); if (!t) { $('#imm').textContent = '請先貼上文字'; return; } if (!(await confirmBox('匯入會取代目前的存檔，確定嗎？', '匯入', true))) return; const err = S.importText(t); if (err) $('#imm').textContent = err; else { toast('匯入完成'); A.route(); } };
    $('#rs').onclick = async () => { if (await confirmBox('真的要清除全部存檔嗎？卡片、牌組與紀錄都會消失。', '清除', true)) { S.reset(); toast('已重新開始'); A.go('home'); } };
  }
};
})();
