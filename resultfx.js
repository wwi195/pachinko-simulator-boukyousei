// RUSHリザルト・退店画面の豪華表示（SAOと同じ仕組みを全機種で共通化）
// 豪華な数字（1万/2万/3万/5万発で段階）・ソシャゲ風タイトル・最高出玉ランキング ベスト3・お金の立体文字
(function () {
  if (document.fonts && document.fonts.load) {
    document.fonts.load('20px PachiNum', '0123456789,球個連').catch(() => {});
    document.fonts.load('20px PachiDigit', '0123456789,').catch(() => {});
  }

  function tier(n) {
    if (n >= 50000) return 'tier5';
    if (n >= 30000) return 'tier3';
    if (n >= 20000) return 'tier2';
    if (n >= 10000) return 'tier1';
    return '';
  }
  function chainTier(n) {
    if (n >= 50) return 'tier5';
    if (n >= 30) return 'tier3';
    if (n >= 20) return 'tier2';
    if (n >= 10) return 'tier1';
    return '';
  }
  function num(n, unit) {
    const chars = [...Number(n).toLocaleString()].map((c, i) =>
      `<span class="pd${c === ',' ? ' comma' : ''}" style="--i:${i}">${c}</span>`).join('');
    return `<span class="rr-val gold payout">${chars}<span class="pd unit">${unit}</span></span>`;
  }
  function money(text, unit, cls) {
    return `<span class="rr-val money ${cls}"><span class="m-num">${text}</span><span class="m-unit">${unit}</span></span>`;
  }
  // 長いRUSH名は枠に収まるよう文字を小さくする（英字は全角の約0.65文字分で計算）
  function fit(name) {
    const units = [...name].reduce((a, c) => a + (c.charCodeAt(0) < 256 ? 0.68 : 1.05), 0);
    const px = Math.floor(290 / units);
    return px < 34 ? ` style="font-size:${Math.max(16, px)}px"` : '';
  }
  // 光の色は #rrggbbaa で渡す（画像化の仕組みが color-mix に対応していないため）
  function title(t) {
    const style = `--gt-c1:${t.c1};--gt-c2:${t.c2};--gt-c3:${t.c3};--gt-glow:${t.glow};--gt-glow-a:${t.glow}73;--gt-glow-b:${t.glow}38;--gt-edge:${t.edge}`;
    return `<div class="gacha-title" style="${style}">
    <span class="gt-rays"></span>
    <span class="gt-ribbon">RESULT</span>
    <span class="gt-name" data-text="${t.name}"${fit(t.name)}>${t.name}</span>
  </div>`;
  }

  // ---- 最高出玉ランキング（TOTAL＝表示出玉の多い順、ベスト3、この端末だけに保存）----
  function load(key) {
    try {
      const list = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(list) ? list.filter((r) => r && typeof r.renchan === 'number') : [];
    } catch (e) { return []; }
  }
  function save(key, list) { try { localStorage.setItem(key, JSON.stringify(list)); } catch (e) {} }
  const sortKey = (r) => (r.total != null ? r.total : r.balls);
  // 以前の機種別ランキング（{balls, renchan, date}）があれば最初に1回だけ引き継ぐ
  function migrate(key, legacy) {
    if (!legacy || localStorage.getItem(key) != null) return;
    const old = legacy().filter((r) => r && typeof r.renchan === 'number' && typeof r.balls === 'number');
    old.sort((a, b) => sortKey(b) - sortKey(a));
    save(key, old.slice(0, 3));
  }
  const recorded = new WeakMap();
  // token（RUSHの状態オブジェクト）ごとに1回だけ記録する（画面の描き直しで二重に入らないように）
  function record(key, token, balls, renchan, total) {
    if (!token || typeof token !== 'object') return { list: load(key), entry: null, madeList: false };
    if (recorded.has(token)) return recorded.get(token);
    const list = load(key);
    const d = new Date();
    const entry = { balls: Math.round(balls), total: Math.round(total), yen: Math.round(balls * 4), renchan,
      date: `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}` };
    list.push(entry);
    list.sort((a, b) => sortKey(b) - sortKey(a));
    const trimmed = list.slice(0, 3);
    save(key, trimmed);
    const res = { list: trimmed, entry, madeList: trimmed.includes(entry) };
    recorded.set(token, res);
    return res;
  }
  function rankList(list, hl) {
    if (list.length === 0) return `<div class="rr-label" style="text-align:center;">まだ記録がありません</div>`;
    return list.slice(0, 3).map((r, i) => {
      const isNew = r === hl;
      const total = sortKey(r);
      const yen = r.yen != null ? r.yen : Math.round(r.balls * 4);
      return `<div class="rank-row rank-row-${i + 1} payout-row compact ${tier(total)}${isNew ? ' rank-new' : ''}">
      <div class="rank-left">
        <span class="rank-top"><span class="rank-pos rank-${i + 1}">${i + 1}<small>位</small></span>${isNew ? '<span class="rank-newmark">🆕</span>' : ''}</span>
        <span class="rank-chain ${chainTier(r.renchan)}">${r.renchan}<small>連</small></span>
      </div>
      <div class="rank-right">
        <div class="rank-total">${num(total, '個')}</div>
        <div class="rank-actual">獲得 ${r.balls.toLocaleString()}球</div>
        <div class="rank-bottom"><span class="rank-yen">（${yen.toLocaleString()}円）</span><span class="rank-date">${r.date}</span></div>
      </div>
    </div>`;
    }).join('');
  }
  function rankCard(res) {
    return `<div class="rush-result-box rank-card">
      <p class="rr-section">🏆 最高出玉ランキング ベスト3</p>
      ${res && res.madeList ? '<p class="rank-madelist">ランクイン！</p>' : ''}
      ${rankList(res ? res.list : [], res ? res.entry : null)}
    </div>`;
  }
  // リザルト上部：TOTAL（表示出玉）を主役に、連チャン数と獲得出玉の2列
  function head(total, chain, actual, note = '初当たり含む') {
    return `<div class="rc-total payout-row ${tier(total)}">
      <span class="rr-label">TOTAL</span>
      ${num(total, '個')}
    </div>
    <div class="rc-split">
      <span class="rr-label rc-label">連チャン数</span>
      <span class="rr-label rc-label">獲得出玉</span>
      <span class="rc-val payout-row ${chainTier(chain)}">${num(chain, '連')}</span>
      <span class="rc-val"><span class="rr-val">${Math.round(actual).toLocaleString()}球</span></span>
      ${note ? `<span class="rc-note">${note}</span>` : ''}
    </div>`;
  }
  window.FX = { tier, chainTier, num, money, title, load, migrate, record, rankList, rankCard, head };
})();
