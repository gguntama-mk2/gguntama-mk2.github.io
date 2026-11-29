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

// Tab_Filter01: reuse the existing lazy-loaded shadow-root pattern.
(()=>{
  const css="\n/* Tab_Filter01: selection controls only. */\n@media not (forced-colors:active){\n:is(button.fchip[aria-pressed]:not(#cb-collAdmin,#cb-collUser,#cb-modeNow,#cb-modePast),button.chip[data-stance],button.chip[data-launch],button.chip[data-nocond],button.chip[data-scope],button.chip[data-view],button.chip[data-f],button.chip[data-result],button.chip[data-video],button.chip[data-source],button[data-ins-n],button[data-ins-axis],button#cb-collAdmin,button#cb-collUser,button#cb-modeNow,button#cb-modePast,button.tab[role=\"tab\"][data-mode]){--pt-tf-ring:#b8bac0;--pt-tf-line:transparent;background:linear-gradient(155deg,#292c31,#101114 55%,#08090b)!important;color:#f4f4f5!important;border-color:var(--pt-tf-ring)!important;border-left-color:var(--pt-tf-left,var(--pt-tf-ring))!important;border-radius:var(--pt-tf-radius,999px)!important;box-shadow:inset 0 0 0 1px var(--pt-tf-ring),inset 0 2px 2px #ffffff30,inset 0 -3px 0 var(--pt-tf-tab-line,transparent)!important}\n:is(button.fchip[aria-pressed]:not(#cb-collAdmin,#cb-collUser,#cb-modeNow,#cb-modePast),button.chip[data-stance],button.chip[data-launch],button.chip[data-nocond],button.chip[data-scope],button.chip[data-view],button.chip[data-f],button.chip[data-result],button.chip[data-video],button.chip[data-source],button[data-ins-n],button[data-ins-axis],button#cb-collAdmin,button#cb-collUser,button#cb-modeNow,button#cb-modePast,button.tab[role=\"tab\"][data-mode]):is([aria-pressed=\"true\"],[aria-selected=\"true\"],.is-current){--pt-tf-ring:var(--pt-tf-accent,var(--accent,#e8c471));--pt-tf-line:var(--pt-tf-ring);background:linear-gradient(155deg,#35332c,#161718 55%,#090a0c)!important}\n:is(button#cb-collAdmin,button#cb-collUser,button#cb-modeNow,button#cb-modePast,button.tab[role=\"tab\"][data-mode]){--pt-tf-radius:5px;--pt-tf-tab-line:var(--pt-tf-line)}\n:is(button.fchip[aria-pressed]:not(#cb-collAdmin,#cb-collUser,#cb-modeNow,#cb-modePast),button.chip[data-stance],button.chip[data-launch],button.chip[data-nocond],button.chip[data-scope],button.chip[data-view],button.chip[data-f],button.chip[data-result],button.chip[data-video],button.chip[data-source],button[data-ins-n],button[data-ins-axis],button#cb-collAdmin,button#cb-collUser,button#cb-modeNow,button#cb-modePast,button.tab[role=\"tab\"][data-mode]):hover:not(:disabled){background:linear-gradient(155deg,#3b3e43,#181b20 55%,#101114)!important}\n:is(button.fchip[aria-pressed]:not(#cb-collAdmin,#cb-collUser,#cb-modeNow,#cb-modePast),button.chip[data-stance],button.chip[data-launch],button.chip[data-nocond],button.chip[data-scope],button.chip[data-view],button.chip[data-f],button.chip[data-result],button.chip[data-video],button.chip[data-source],button[data-ins-n],button[data-ins-axis],button#cb-collAdmin,button#cb-collUser,button#cb-modeNow,button#cb-modePast,button.tab[role=\"tab\"][data-mode]):focus-visible{outline:2px solid var(--pt-tf-accent,var(--accent,#e8c471));outline-offset:2px}\nbutton.chip[data-stance=\"stand\"]{--pt-tf-accent:var(--kd-st,#5b8def)}button.chip[data-stance=\"crouch\"]{--pt-tf-accent:var(--kd-cr,#ff6ec7)}button.chip[data-f] .n{color:#d3d5d9!important}\n}\n";
  function apply(){for(const id of ['cbHost','pnHost','vsHost','glHost','sgHost']){const sr=document.getElementById(id)?.shadowRoot;if(!sr||sr.querySelector('style[data-pt-tab-filter]'))continue;const st=document.createElement('style');st.dataset.ptTabFilter='';st.textContent=css;sr.appendChild(st);}}
  document.addEventListener('load',e=>{if(e.target?.tagName==='SCRIPT')apply();},true);
  window.addEventListener('pageshow',apply);
  apply();
})();

// Action_UI01: lazy shadow controls, styling only.
(()=>{
 const css="\n/* Action_UI01: explicit action controls only. */\n@media not (forced-colors:active){\n:is(button#cb-edSave,button#cb-pubSave,button#vs-memo-save){--pt-act-top:#22558e;--pt-act-bottom:#06192f;--pt-act-ring:#63afff;--pt-act-icon:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 3h12l4 4v14H3V3h2zm3 1v6h8V4M7 20v-7h10v7'/%3E%3C/svg%3E\")}\n:is(button#cb-catBtn,button.ghedit){--pt-act-top:#34363b;--pt-act-bottom:#101216;--pt-act-ring:#d3d5d9;--pt-act-icon:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 16L16 4l4 4L8 20l-5 1zM14 6l4 4'/%3E%3C/svg%3E\")}\n:is(button#cb-addBtn,button#cb-catNewBtn,button#cb-edGroupAdd){--pt-act-top:#34363b;--pt-act-bottom:#101216;--pt-act-ring:#e1b75e;--pt-act-icon:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 4v16M4 12h16'/%3E%3C/svg%3E\")}\n:is(button#vs-cal-apply){--pt-act-top:#85252b;--pt-act-bottom:#300b10;--pt-act-ring:#ff7777;--pt-act-icon:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 12l5 5L20 6'/%3E%3C/svg%3E\")}\n:is(button#cb-edSave,button#cb-pubSave,button#vs-memo-save,button#cb-catBtn,button.ghedit,button#cb-addBtn,button#cb-catNewBtn,button#cb-edGroupAdd,button#vs-cal-apply):not(:disabled):not([aria-disabled=\"true\"]){background:linear-gradient(135deg,transparent 83%,#ffffff66 83.5%,#ffffff25 86%,transparent 86.5%),linear-gradient(180deg,#ffffff40 0%,#ffffff12 8%,#ffffff05 46%,#00000022 49%,transparent 53%,#00000035 92%,#ffffff1c 100%),radial-gradient(ellipse at 48% 0%,#ffffff18,transparent 68%),linear-gradient(155deg,var(--pt-act-top),var(--pt-act-bottom) 78%)!important;color:#fff!important;border-color:#bfc3ca!important;border-radius:6px!important;box-shadow:inset 0 0 0 1px #06080b,inset 0 2px 0 #ffffffa0,inset 0 3px 2px #ffffff29,inset 0 -2px 0 var(--pt-act-ring),inset 0 -4px 4px #0008,0 1px 1px #0006!important}\n:is(button#cb-edSave,button#cb-pubSave,button#vs-memo-save,button#cb-catBtn,button.ghedit,button#cb-addBtn,button#cb-catNewBtn,button#cb-edGroupAdd,button#vs-cal-apply):not(:disabled):not([aria-disabled=\"true\"]):hover{filter:brightness(1.18)}\n:is(button#cb-edSave,button#cb-pubSave,button#vs-memo-save,button#cb-catBtn,button.ghedit,button#cb-addBtn,button#cb-catNewBtn,button#cb-edGroupAdd,button#vs-cal-apply):not(:disabled):not([aria-disabled=\"true\"]):active{filter:brightness(.88)}\n:is(button#cb-edSave,button#cb-pubSave,button#vs-memo-save,button#cb-catBtn,button.ghedit,button#cb-addBtn,button#cb-catNewBtn,button#cb-edGroupAdd,button#vs-cal-apply):focus-visible{outline:2px solid var(--pt-act-ring);outline-offset:2px}\n@media(min-width:720px){:is(button#cb-edSave,button#cb-pubSave,button#vs-memo-save,button#cb-catBtn,button.ghedit,button#cb-addBtn,button#cb-catNewBtn,button#cb-edGroupAdd,button#vs-cal-apply):not(:disabled):not([aria-disabled=\"true\"]):not(button#cb-addBtn,button.ghedit)::before{content:\"\";display:inline-block;vertical-align:-.34em;box-sizing:border-box;width:1.45em;height:1.45em;margin-inline-end:.36em;border:1px solid var(--pt-act-ring);border-radius:50%;background:var(--pt-act-icon) center/62% no-repeat,radial-gradient(ellipse at 30% 12%,#ffffff65,transparent 55%),linear-gradient(155deg,var(--pt-act-top),var(--pt-act-bottom));box-shadow:0 0 0 1px #9da1a8,inset 0 1px 1px #ffffff85,inset 0 -1px 2px #0009;pointer-events:none}}\n}\n";
 function apply(){for(const id of ['cbHost','vsHost']){const sr=document.getElementById(id)?.shadowRoot;if(!sr||sr.querySelector('style[data-pt-action-ui]'))continue;const st=document.createElement('style');st.dataset.ptActionUi='';st.textContent=css;sr.appendChild(st);}}
 document.addEventListener('load',e=>{if(e.target?.tagName==='SCRIPT')apply();},true);window.addEventListener('pageshow',apply);apply();
})();
