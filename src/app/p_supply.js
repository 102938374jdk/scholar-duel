/* 讀書補給站：答題得卡包 */
(() => {
'use strict';
const { esc, toast } = window.SDUI, S = window.SDStore, R = window.SDRules, A = window.SDApp;
const st = { fac: '', cur: null };
const SUBJ = [['', '全部'], ['edu', '教育理念'], ['chi', '國語文'], ['dev', '發展輔導'], ['cur', '課程教學'], ['jz', '教甄']];
const prefix = id => id.startsWith('jz') ? 'jz' : (id.split('-')[1] || '');
function pick() {
  const Q = window.SD_QUIZ.filter(q => !st.fac || prefix(q.id) === st.fac);
  const s = S.get().quiz, last = st.cur && st.cur.id;
  /* 少做的、錯過的優先 */
  const w = Q.map(q => { const r = s[q.id]; return !r ? 3 : r.ng > r.ok ? 2.4 : 1 / (1 + r.ok); });
  let tot = w.reduce((a, b) => a + b, 0), r = Math.random() * tot, i = 0;
  for (; i < Q.length - 1; i++) { r -= w[i]; if (r <= 0) break; }
  let q = Q[i]; if (q.id === last && Q.length > 1) q = Q[(i + 1) % Q.length];
  const idx = q.opts.map((_, k) => k).sort(() => Math.random() - .5);
  return { q, order: idx, done: false };
}
function render(v) {
  const draw = () => {
    const s = S.get(), d = s.daily, into = d.answered % 5, capped = d.packsQ >= 10, c = st.cur;
    v.innerHTML = `
    <section class="panel sup-top">
      <div class="row between wrap gap"><h1 class="h-page">讀書補給站</h1><div class="chips">${SUBJ.map(([k, t]) => `<button type="button" class="pchip" data-f="${k}" aria-pressed="${st.fac === k}">${t}</button>`).join('')}</div></div>
      <div class="sup-prog"><div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${into}"><i style="width:${capped ? 100 : into * 20}%"></i></div>
      <p>${capped ? '今天的卡包領滿 10 包了，明天再來！（仍可練習，答對會累積閃卡進度）' : `答對 <b>${into}</b>/5　再 ${5 - into} 題得 1 包`}　<span class="muted">今日 ${d.packsQ}/10 包・未開 ${s.packs} 包</span></p></div>
    </section>
    <section class="panel qbox" id="qbox"></section>`;
    const box = v.querySelector('#qbox');
    if (!c) { box.innerHTML = '<p class="center">準備好了嗎？每答對 5 題就能領一包卡。答錯會顯示詳解，不扣分。</p><div class="row center"><button type="button" class="btn main big" id="start">開始答題</button></div>'; box.querySelector('#start').onclick = () => { st.cur = pick(); draw(); }; }
    else {
      const q = c.q, L = 'ABCD';
      box.innerHTML = `<p class="qmeta muted">${esc(q.topic || '')}</p><p class="qtext">${esc(q.q)}</p><div class="opts">${c.order.map((k, i) => `<button type="button" class="opt" data-k="${k}"><i>${L[i]}</i><span>${esc(q.opts[k])}</span></button>`).join('')}</div><div id="fb"></div>`;
      const fb = box.querySelector('#fb');
      box.querySelector('.opts').addEventListener('click', e => {
        const b = e.target.closest('.opt'); if (!b || c.done) return; c.done = true;
        const isR = k => q.ans === 'all' || (Array.isArray(q.ans) ? q.ans.includes(+k) : +k === q.ans);
        const ok = isR(b.dataset.k);
        box.querySelectorAll('.opt').forEach(o => { o.disabled = true; if (isR(o.dataset.k)) o.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        const r = S.recordQuiz(q.id, ok, { supply: true });
        fb.innerHTML = `<div class="fbk ${ok ? 'good' : 'bad'}"><b>${ok ? '答對了！' : '答錯了，沒關係'}</b>${r.packs ? ' <span class="gain">得到 1 包卡包！</span>' : ''}<p>${esc(q.exp || '')}</p>${q.fix ? `<p class="muted sm">${esc(q.fix)}</p>` : ''}</div><div class="row end"><button type="button" class="btn main" id="nx">下一題</button></div>`;
        r.unlocked.forEach(n => toast(`「${n}」的閃卡版解鎖了！`));
        if (r.packs) toast('得到 1 包卡包', 'good');
        fb.querySelector('#nx').onclick = () => { st.cur = pick(); draw(); };
        fb.querySelector('#nx').focus({ preventScroll: true });
        /* 只更新進度條，不整頁重畫 */
        const d2 = S.get().daily, i2 = d2.answered % 5;
        v.querySelector('.sup-prog').innerHTML = `<div class="meter"><i style="width:${d2.packsQ >= 10 ? 100 : i2 * 20}%"></i></div><p>答對 <b>${i2}</b>/5　再 ${5 - i2} 題得 1 包　<span class="muted">今日 ${d2.packsQ}/10 包・未開 ${S.get().packs} 包</span></p>`;
      });
    }
    v.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { st.fac = b.dataset.f; st.cur = pick(); draw(); });
  };
  draw();
}
A.pages.supply = { title: '讀書補給站', render };
})();
