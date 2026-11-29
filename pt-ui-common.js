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
