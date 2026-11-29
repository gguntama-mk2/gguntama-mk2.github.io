(() => {
  'use strict';

  const root = document.documentElement;
  const isStats = location.pathname.endsWith('/match-stats.html');
  const isMobile = isStats
    ? new URLSearchParams(location.search).get('from') === 'sp'
    : location.pathname.endsWith('/sp.html');

  const version = isMobile ? 'sp' : 'pc';
  const links = document.querySelector('.mn-links');

  if (!links) return;

  // プレイヤーの直前にVS戦績を追加
  let stats = links.querySelector('[data-pt-stats]');

  if (!stats) {
    stats = document.createElement('button');
    stats.type = 'button';
    stats.dataset.ptStats = '1';
    stats.innerHTML =
      '<span class="en">VS STATS</span><b>VS戦績</b>';

    const players = links.querySelector('[data-go="players"]');
    if (!players) return;

    links.insertBefore(stats, players);
  }

  stats.addEventListener('click', () => {
    window.MN?.close();
    if (!isStats) {
      location.href = 'match-stats.html?from=' + version;
    }
  });

  // VS戦績ページ専用の接続
  if (isStats) {
    links.querySelectorAll('[aria-current]').forEach(b => {
      b.removeAttribute('aria-current');
    });
    stats.setAttribute('aria-current', 'page');

    const allowed = new Set([
      'login', 'home', 'sheet', 'combo', 'punish',
      'vs', 'players', 'tournaments', 'update',
      'glossary', 'stage', 'gallery', 'download',
      'guide', 'privacy', 'price'
    ]);

    links.addEventListener('click', e => {
      const b = e.target.closest('[data-go]');
      if (!b || !allowed.has(b.dataset.go)) return;

      window.MN?.close();
      location.href = version + '.html#' + b.dataset.go;
    });

    // 現行サイトと同じテーマ設定
    const theme = document.getElementById('theme');
    const key = 'tekken-checksheet-theme';
    const themes = new Set([
      'gold', 'navy', 'heat', 'steel', 'jade', 'dojo'
    ]);

    function applyTheme(value) {
      if (!themes.has(value)) value = 'gold';
      root.dataset.theme = value;
      if (theme) theme.value = value;
    }

    function restoreTheme() {
      let value = root.dataset.theme || 'gold';
      try {
        value = localStorage.getItem(key) || value;
      } catch (_) {}
      applyTheme(value);
    }

    theme?.addEventListener('change', () => {
      applyTheme(theme.value);
      try {
        localStorage.setItem(key, theme.value);
      } catch (_) {}
    });

    window.addEventListener('pageshow', restoreTheme);
    restoreTheme();
  }
})();

// UI_Standard07：開いている画面（メニュー・詳細・動画・確認）の有無から pt-ui-overlay-open を決める。
// 1つ閉じても、他が開いていれば外さない（毎回、全部の状態を数え直す）。
(() => {
  'use strict';
  const root = document.documentElement;
  const SEL = '#mn.on, dialog[open], .pt-lb, html.chd-on';
  const SHADOW = '.vs-side-open, #vbox.lb, .lbopen';
  let raf = 0;
  const hosts = new Set();

  function anyOpen() {
    if (document.querySelector(SEL)) return true;
    for (const h of ['vsHost', 'cbHost']) {
      const sr = document.getElementById(h)?.shadowRoot;
      if (sr && sr.querySelector(SHADOW)) return true;
    }
    return false;
  }

  function sync() {
    raf = 0;
    root.classList.toggle('pt-ui-overlay-open', anyOpen());
  }

  function schedule() {
    if (!raf) raf = requestAnimationFrame(sync);
  }

  const mo = new MutationObserver(schedule);
  const opts = { attributes: true, attributeFilter: ['class', 'open', 'hidden'], childList: true, subtree: true };

  function watch() {
    mo.observe(document.body, opts);
    mo.observe(root, { attributes: true, attributeFilter: ['class'] });
    for (const h of ['vsHost', 'cbHost']) {
      const sr = document.getElementById(h)?.shadowRoot;
      if (sr && !hosts.has(sr)) {
        hosts.add(sr);
        mo.observe(sr, opts);
      }
    }
    schedule();
  }

  if (document.body) watch();
  else document.addEventListener('DOMContentLoaded', watch);
  window.addEventListener('pageshow', schedule);
  // Shadow DOM モジュールは後から作られるため、少し遅れてもう一度つなぐ
  [800, 2500, 6000].forEach(t => setTimeout(watch, t));
})();

// UI_Final01：保存に失敗したときの共通通知（PTUINotice）。技チェックシート・コンボ集・確定反撃表で共通。
// 成功時は何も出さない（今までどおり）。エラーは自動で消さず、押すと閉じる。
(() => {
  'use strict';
  let state = null;
  let box = null;

  function paint(channel, view) {
    if (view.kind === 'idle') {
      box?.remove();
      box = null;
      return;
    }
    if (!box) {
      box = document.createElement('button');
      box.type = 'button';
      box.id = 'ptSaveNotice';
      box.className = 'pt-ui-toast pt-ui-notice';
      box.setAttribute('role', 'alert');
      box.style.pointerEvents = 'auto';
      box.style.cursor = 'pointer';
      box.addEventListener('click', () => state.clear(channel));
      document.body.appendChild(box);
    }
    box.dataset.kind = view.kind;
    box.textContent = view.message;
  }

  window.PTUISave = Object.freeze({
    fail() {
      const notice = window.PTUIExtra?.notice;
      if (!notice || !document.body) return;
      state ||= notice.createNoticeState(
        paint, (f, ms) => setTimeout(f, ms), t => clearTimeout(t));
      const token = state.begin('save', '保存中');
      state.set('save', token, 'error',
        '保存できませんでした。ブラウザの保存設定や空き容量を確認してください（押すと閉じます）');
    }
  });
})();

// UI_NavFix01：上部のページ移動ボタンを常に2段にする（列数＝表示中の項目数の半分・切り上げ）。
// js/28.js・jsp/27.js の自動調整と同じ計算。VS戦績ページとスマホ版にも適用し、項目の増減にも追従する。
(() => {
  'use strict';
  document.querySelectorAll('nav.pagenav').forEach(nav => {
    function fit() {
      const n = [...nav.querySelectorAll(':scope > [data-go]')]
        .filter(b => getComputedStyle(b).display !== 'none').length;
      if (n) nav.style.setProperty('--pt-nav-cols', String(Math.ceil(n / 2)));
    }
    new MutationObserver(fit).observe(nav, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['hidden', 'class']
    });
    window.addEventListener('resize', fit);
    window.addEventListener('pageshow', fit);
    fit();
  });
})();

// Close_UI02：コンボ集・VS・ステージは Shadow DOM の中なので、閉じるボタンの見た目をここから入れる（画像は共通CSSの変数を使う）。
(() => {
  'use strict';
  const CSS = '@media not (forced-colors: active){:is(button#cb-ioClose,button#cb-catClose,button.vlb-x,button.vs-side-close){background:transparent var(--pt-close-art) center/contain no-repeat!important;border-color:transparent!important;border-radius:0!important;box-shadow:none!important;color:transparent!important;text-shadow:none!important}:is(button#cb-ioClose,button#cb-catClose,button.vlb-x,button.vs-side-close):hover{filter:brightness(1.2)}:is(button#cb-ioClose,button#cb-catClose,button.vlb-x,button.vs-side-close):active{filter:brightness(.88)}:is(button#cb-ioClose,button#cb-catClose,button.vlb-x,button.vs-side-close):focus-visible{outline:2px solid var(--accent,#f4c858);outline-offset:2px}}button.pt-close-x::before{content:"";display:inline-block;width:20px;height:20px;margin-right:6px;vertical-align:-5px;background:var(--pt-close-art) center/contain no-repeat}';
  function apply() {
    for (const id of ['cbHost', 'vsHost', 'sgHost']) {
      const sr = document.getElementById(id)?.shadowRoot;
      if (!sr || sr.querySelector('style[data-pt-close]')) continue;
      const style = document.createElement('style');
      style.dataset.ptClose = '';
      style.textContent = CSS;
      sr.appendChild(style);
    }
  }
  // あとから読み込まれる画面は、そのスクリプトの読み込み完了時に反映する
  document.addEventListener('load', e => { if (e.target?.tagName === 'SCRIPT') apply(); }, true);
  window.addEventListener('pageshow', apply);
  apply();
})();
