/* pf-hero.js — 全機種共通：ヘッダーを「持ち玉・最高出玉・大当たり回数」の3つに絞り、
   細かい数字は「くわしいデータ」タブへ。通算RUSH成績・ほかのシミュレーターもタブに収納。
   連チャン中のTOTALは5,000個・10,000個で段階的に強調。結果画面などから次へ進んだら一番上へ。
   既存の要素は消さずに移動するだけなので、各機種の script.js はそのまま動く。 */
(function () {
  // <script src="pf-hero.js" data-header="off"> ならヘッダーは触らない（独自ヘッダーの機種・v2用）
  const OPTS = (document.currentScript && document.currentScript.dataset) || {};
  const $ = (s, r = document) => r.querySelector(s);
  const num = (t) => { const m = String(t || '').replace(/,/g, '').match(/\d+/); return m ? +m[0] : 0; };
  const fmt = (n) => n.toLocaleString();
  let best = 0;

  function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }

  function tabsBox() {
    let tabs = $('#pf-tabs');
    if (!tabs) {
      tabs = el('<div id="pf-tabs"></div>');
      const main = $('#main-screen');
      main.parentNode.insertBefore(tabs, main.nextSibling);
    }
    return tabs;
  }

  // 通算RUSH成績をタブへ（どの機種でも）
  function rushTab() {
    const rsb = $('#rush-stats-bar');
    if (!rsb || !$('#main-screen') || rsb.closest('details.pf-rush')) return;
    const t = el('<details class="pf-tab pf-rush"><summary>🏆 通算RUSH成績</summary><div class="pf-tab-body"></div></details>');
    t.querySelector('.pf-tab-body').appendChild(rsb);
    tabsBox().appendChild(t);
  }

  function setupHeader() {
    const header = $('#header');
    const mochi = $('#mochi-dama');
    const hits = $('#total-hit-count');
    if (!header || !mochi || !hits || header.dataset.pfHero) return;
    header.dataset.pfHero = '1';

    // ① 今のヘッダーの中身を、まるごと「くわしいデータ」タブへ移す
    const data = el('<details class="pf-tab pf-data"><summary>📊 くわしいデータ</summary><div class="pf-tab-body"></div></details>');
    const body = data.querySelector('.pf-tab-body');
    // ヘッダー下に残す小さい行（モード・回転数・残り回数）
    const sub = el('<div class="pf-hero-sub"></div>');
    const badge = $('#mode-badge');
    const spins = $('#current-spins');
    const rest = $('#rush-count');
    while (header.firstChild) body.appendChild(header.firstChild);
    if (badge) sub.appendChild(badge);
    if (spins) {
      const s = el('<span class="pf-hsub"><b></b>回転</span>');
      s.querySelector('b').appendChild(spins);
      sub.appendChild(s);
    }
    if (rest) {
      const lbl = rest.parentElement && rest.parentElement.querySelector('[class*="label"]');
      const s = el('<span class="pf-hsub"></span>');
      s.append((lbl ? lbl.textContent.trim() : '残り') + ' ');
      const b = document.createElement('b'); b.appendChild(rest); s.appendChild(b);
      sub.appendChild(s);
    }

    // ② 大きく見せる3つの数字
    const hero = el(`<div class="pf-hero">
      <div class="pf-hs pf-mochi"><div class="pf-hs-label">持ち玉</div><div class="pf-hs-val"><span id="pf-mochi">0</span><small>玉</small></div></div>
      <div class="pf-hs pf-best"><div class="pf-hs-label">最高出玉</div><div class="pf-hs-val"><span id="pf-best">―</span><small>個</small></div></div>
      <div class="pf-hs pf-hits"><div class="pf-hs-label">大当たり</div><div class="pf-hs-val"><span id="pf-hits">0</span><small>回</small></div></div>
    </div>`);
    header.appendChild(hero);
    header.appendChild(sub);
    header.classList.add('pf-hero-on');

    tabsBox().appendChild(data);


    const sync = () => {
      $('#pf-mochi').textContent = fmt(num(mochi.textContent));
      $('#pf-hits').textContent = fmt(num(hits.textContent));
      $('#pf-best').textContent = best > 0 ? fmt(best) : '―';
    };
    new MutationObserver(sync).observe(mochi, { childList: true, characterData: true, subtree: true });
    new MutationObserver(sync).observe(hits, { childList: true, characterData: true, subtree: true });
    window.__pfSync = sync;
    sync();
  }

  // 最高出玉＝RUSH結果（結果カード）に出る出玉の最高値。リセットで0に戻す
  function hookBest() {
    const RC = window.ResultCards;
    if (!RC || RC.__pfHooked) return;
    RC.__pfHooked = true;
    if (typeof RC.chain === 'function') {
      const orig = RC.chain;
      RC.chain = function (n, balls) {
        if (+balls > best) { best = Math.round(+balls); window.__pfSync && window.__pfSync(); }
        return orig.apply(this, arguments);
      };
    }
    if (typeof RC.reset === 'function') {
      const origR = RC.reset;
      RC.reset = function () { best = 0; window.__pfSync && window.__pfSync(); return origR.apply(this, arguments); };
    }
  }

  // ⑩ 連チャン中のTOTAL：5,000個〜目立たせる、10,000個〜金色で特大
  function tierTotals() {
    if (OPTS.header === 'off') return; // 独自ヘッダーの機種は独自の強調表示を使う
    const main = $('#main-screen');
    if (!main) return;
    const cands = main.querySelectorAll('p, div, span');
    cands.forEach((e) => {
      if (e.children.length > 3) return;
      const t = e.textContent.trim();
      if (!/^(TOTAL|累計|獲得出玉|確変中獲得出玉|RUSH中獲得出玉|総獲得)/.test(t) || t.length > 30) return;
      if (e.parentElement && e.parentElement.closest('.pf-lv2, .pf-lv3')) return;
      const n = num(t.replace(/^[^\d]*/, ''));
      if (n > best) { best = n; window.__pfSync && window.__pfSync(); }
      e.classList.remove('pf-lv2', 'pf-lv3');
      if (n >= 10000) e.classList.add('pf-lv3'); else if (n >= 5000) e.classList.add('pf-lv2');
      const chain = e.previousElementSibling;
      if (chain && /連チャン中|連目/.test(chain.textContent)) {
        chain.classList.remove('pf-lv2', 'pf-lv3');
        if (n >= 10000) chain.classList.add('pf-lv3'); else if (n >= 5000) chain.classList.add('pf-lv2');
      }
    });
  }

  // ⑪ 下にスクロールして「次へ」などを押したら、画面が切り替わった時に一番上へ戻す
  function scrollTopOnNext() {
    const main = $('#main-screen');
    if (!main) return;
    let armed = false;
    main.addEventListener('click', (ev) => {
      if (!ev.target.closest('button')) return;
      armed = window.scrollY > main.offsetTop + 40;
    }, true);
    new MutationObserver(() => {
      tierTotals();
      if (armed) { armed = false; window.scrollTo({ top: 0, behavior: 'smooth' }); }
    }).observe(main, { childList: true });
  }

  // ⑬ ページ下の「ほかのシミュレーター」を閉じたタブに
  function foldNav() {
    const wrap = (nav) => {
      if (nav.closest('details.pf-fold')) return;
      const d = document.createElement('details');
      d.className = 'pf-fold';
      d.innerHTML = '<summary>🎰 ほかのシミュレーター</summary>';
      nav.parentNode.insertBefore(d, nav);
      d.appendChild(nav);
    };
    const found = $('nav.pf-nav');
    if (found) return wrap(found);
    const obs = new MutationObserver(() => { const n = $('nav.pf-nav'); if (n) { obs.disconnect(); wrap(n); } });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  // 機種名の横に「画面を整える」ボタン：ズームを元に戻して一番上へ
  function fitButton() {
    const bar = $('#title-bar');
    if (!bar || $('#pf-fit')) return;
    const btn = document.createElement('button');
    btn.id = 'pf-fit';
    btn.type = 'button';
    btn.setAttribute('aria-label', '画面を整える（ズームを戻して一番上へ）');
    btn.innerHTML = '<span class="pf-fit-ico">⤢</span><span class="pf-fit-txt">整える</span>';
    btn.addEventListener('click', () => {
      const vp = document.querySelector('meta[name="viewport"]');
      if (vp) {
        const orig = vp.getAttribute('content');
        // 一瞬だけ拡大を禁止すると、スマホの拡大がリセットされる（すぐ元に戻すので、その後もピンチ拡大はできる）
        vp.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1');
        setTimeout(() => vp.setAttribute('content', orig), 400);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    const other = bar.querySelector('button');
    if (other) {
      // すでにボタン（演出ON/OFFなど）がある機種は、その隣に並べる
      btn.classList.add('pf-fit-inline');
      bar.classList.add('pf-has-inline-fit');
      other.parentNode.insertBefore(btn, other);
      return;
    }
    bar.classList.add('pf-has-fit');
    bar.appendChild(btn);
    // 機種名がボタンに重ならないように：はみ出す時だけ文字を少し小さく（2段指定がない機種は1行に収める）
    const split = !!bar.querySelector('.tb-l');
    if (!split) bar.classList.add('pf-one-line');
    const over = () => {
      if (!split) return bar.scrollWidth > bar.clientWidth + 1;
      const limit = btn.getBoundingClientRect().left - 4;
      return [...bar.querySelectorAll('.tb-l')].some((e) => e.getBoundingClientRect().right > limit);
    };
    const fit = () => {
      bar.style.fontSize = '';
      let fs = parseFloat(getComputedStyle(bar).fontSize);
      while (over() && fs > 10) { fs -= 0.5; bar.style.fontSize = fs + 'px'; }
    };
    fit();
    window.addEventListener('resize', fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  }

  function init() { hookBest(); if (OPTS.header !== 'off') setupHeader(); rushTab(); fitButton(); scrollTopOnNext(); tierTotals(); foldNav(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
