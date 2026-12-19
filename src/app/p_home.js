/* 首頁 */
(() => {
'use strict';
const { esc } = window.SDUI, S = window.SDStore, R = window.SDRules, A = window.SDApp;
A.pages.home = {
  title: '首頁',
  render(v) {
    const s = S.get(), d = s.daily;
    const total = R.COLLECT.length, have = R.COLLECT.filter(c => S.owned(c.id) > 0).length;
    const deck = s.decks[s.cur], valid = deck && R.validate(deck.cards, S.owned).ok;
    const into = d.answered % 5, capped = d.packsQ >= 10;
    /* 展示卡：優先挑一張有閃版的傳說／史詩 */
    const own = R.COLLECT.filter(c => S.owned(c.id) > 0);
    const pick = own.filter(c => S.bestVer(c.id) !== 'normal' && c.rar >= 2)[0] || own.filter(c => c.rar >= 1)[0] || own[0];
    v.innerHTML = `
    <section class="hero panel">
      <div class="hero-txt">
        <p class="eyebrow">教檢教甄 × 卡牌對戰</p>
        <h1>學者對決</h1>
        <p class="lead">召集教育家，守護你的知識家園。答題換卡包、組一副 30 張的牌組，和電腦來一場對決。</p>
        <div class="row gap wrap">
          ${valid ? `<a class="btn main big" href="#/battle">繼續對戰<small>${esc(deck.name)}</small></a>` : `<a class="btn main big" href="#/deck">先組一副牌<small>需要 30 張</small></a>`}
          <a class="btn soft big" href="#/packs">開卡包<small>${s.packs} 包待開</small></a>
        </div>
      </div>
      <div class="hero-card" id="hcard"></div>
    </section>
    <section class="trio">
      <article class="panel stat">
        <h2>今日補給</h2>
        <div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${into}"><i style="width:${capped ? 100 : into * 20}%"></i></div>
        <p class="big-n">${capped ? '今天的卡包領滿了' : `再答對 ${5 - into} 題 得 1 包`}</p>
        <p class="muted">今日已得 ${d.packsQ}/10 包・答對 ${d.answered} 題</p>
        <a class="btn soft" href="#/supply">去讀書補給站</a>
      </article>
      <article class="panel stat">
        <h2>我的收藏</h2>
        <div class="meter"><i style="width:${(have / total * 100).toFixed(1)}%"></i></div>
        <p class="big-n">${have}<span> / ${total} 張</span></p>
        <p class="muted">墨點 ${s.ink}・可合成想要的卡</p>
        <a class="btn soft" href="#/collection">翻收藏冊</a>
      </article>
      <article class="panel stat">
        <h2>戰績</h2>
        <p class="big-n">${s.stats.w}<span> 勝　</span>${s.stats.l}<span> 敗</span></p>
        <p class="muted">今日前 3 場勝利各得 1 包（已 ${d.wins}/3）</p>
        <a class="btn soft" href="#/battle">挑戰電腦</a>
      </article>
    </section>
    <section class="panel how">
      <h2>怎麼玩</h2>
      <ol class="steps">
        <li><b>答題得卡包</b><span>在讀書補給站每答對 5 題領 1 包。</span></li>
        <li><b>開包收集</b><span>每包 5 張，閃卡、全圖閃與傳說金箔會發光。</span></li>
        <li><b>組牌對戰</b><span>30 張牌＋1 位導師，先打光對手家園耐久者獲勝。</span></li>
      </ol>
      <p class="foot-link"><a href="#/save">存檔管理（匯出・匯入・清除）</a></p>
    </section>`;
    if (pick) {
      const box = v.querySelector('#hcard');
      box.innerHTML = window.SDCard.html(pick, S.bestVer(pick.id), { tilt: true });
      window.SDCard.bind(box.firstChild);
    }
  }
};
})();
