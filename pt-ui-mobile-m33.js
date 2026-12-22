(() => {
  'use strict';

  const root = document.documentElement;
  const isStats = location.pathname.endsWith('/m-stats.html');
  const isMobile = isStats
    ? new URLSearchParams(location.search).get('from') === 'sp'
    : location.pathname.endsWith('/m.html');

  const version = isMobile ? 'sp' : 'pc';
  const links = document.querySelector('.mn-links');

  if (!links) return;

  // プレイヤーの直前にVS戦績を追加
  const nativeStats = links.querySelector('[data-go="stats"]');
  let stats = nativeStats || links.querySelector('[data-pt-stats]');
  if (nativeStats) {
    links.querySelectorAll('[data-pt-stats]').forEach(b => {
      if (b !== nativeStats) b.remove();
    });
  }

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

  // Native navigation already handles data-go=stats on PC/SP.
  if (!nativeStats) stats.addEventListener('click', () => {
    window.MN?.close();
    if (!isStats) {
      location.href = 'm-stats.html?from=sp&ptmobile=1';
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
      location.href = 'm.html?ptmobile=1#' + b.dataset.go;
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
  const SEL = '#mn.on, dialog[open], .pt-lb, html.chd-on, html.pt-info-on';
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
        '保存できませんでした。ブラウザの保存設定や空き容量を確認してください。この通知を押すと閉じます。');
    }
  });
})();

// UI_NavFix01：上部のページ移動ボタンを常に2段にする（列数＝表示中の項目数の半分・切り上げ）。
// js/28.js・jsp/27.js の自動調整と同じ計算。VS戦績ページとスマホ版にも適用し、項目の増減にも追従する。
(() => {
  'use strict';
  document.querySelectorAll('nav.pagenav').forEach(nav => {
    let fitFrame=0;
    function fit() {
      fitFrame=0;
      const n = [...nav.querySelectorAll(':scope > [data-go]')]
        .filter(b => getComputedStyle(b).display !== 'none').length;
      const cols=String(Math.ceil(n / 2));
      if (n && nav.style.getPropertyValue('--pt-nav-cols')!==cols) nav.style.setProperty('--pt-nav-cols',cols);
    }
    function scheduleFit(){if(!fitFrame)fitFrame=requestAnimationFrame(fit);}
    new MutationObserver(scheduleFit).observe(nav, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['hidden', 'class']
    });
    window.addEventListener('resize', scheduleFit);
    window.addEventListener('pageshow', scheduleFit);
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
  function apply(){for(const id of ['cbHost','pnHost','vsHost','glHost','sgHost']){const sr=document.getElementById(id)?.shadowRoot;if(!sr||sr.querySelector('style[data-pt-tab-filter]'))continue;const st=document.createElement('style');st.dataset.ptTabFilter='';st.textContent=(id==='cbHost'||id==='pnHost')?css.replaceAll('var(--accent,#e8c471)','var(--pt-cb-accent,var(--accent,#e8c471))'):css;sr.appendChild(st);}}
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

// Action_UI03: lazy views, presentation only.
(()=>{const css="\n/* Action_UI03: explicit additional action skins. */\n@media not (forced-colors:active){\n:is(#cb-ioBtn,#cb-ioExport){--pt-a3-top:#343a43;--pt-a3-bottom:#0a1018;--pt-a3-ring:#c8cbd0;--pt-a3-icon:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 3h9v9M21 3L10 14M9 6H3v15h15v-6'/%3E%3C/svg%3E\")}\n:is(#cb-ioImport){--pt-a3-top:#343a43;--pt-a3-bottom:#0a1018;--pt-a3-ring:#c8cbd0;--pt-a3-icon:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 3v12m-5-5 5 5 5-5M4 14v7h16v-7'/%3E%3C/svg%3E\")}\n:is(#cb-toastUndo,#cb-catUndo,#cb-edRevert){--pt-a3-top:#343a43;--pt-a3-bottom:#0a1018;--pt-a3-ring:#c8cbd0;--pt-a3-icon:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M9 4l-6 6 6 6M3 10h12a6 6 0 0 1 0 12'/%3E%3C/svg%3E\")}\n:is(#cb-grNo,#cb-cfNo,#cb-edCancel){--pt-a3-top:#343a43;--pt-a3-bottom:#0a1018;--pt-a3-ring:#c8cbd0;--pt-a3-icon:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12h14'/%3E%3C/svg%3E\")}\n:is(#cb-selDel,#cb-catSelDel,#cb-edDel,#vs-delsel,button[data-del][aria-label=\"この履歴を削除\"]){--pt-a3-top:#752329;--pt-a3-bottom:#26080b;--pt-a3-ring:#ff7777;--pt-a3-icon:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'/%3E%3C/svg%3E\")}\n:is(#cb-stReset){--pt-a3-top:#752329;--pt-a3-bottom:#26080b;--pt-a3-ring:#ff7777;--pt-a3-icon:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 10a8 8 0 1 0-2 8M20 3v7h-7'/%3E%3C/svg%3E\")}\n:is(#cb-pubGo){--pt-a3-top:#186044;--pt-a3-bottom:#06271c;--pt-a3-ring:#62e6ab;--pt-a3-icon:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M2 12h20M12 2c-6 6-6 14 0 20 6-6 6-14 0-20'/%3E%3C/svg%3E\")}\n:is(button.rset[data-rset]){--pt-a3-top:#343a43;--pt-a3-bottom:#0a1018;--pt-a3-ring:#c8cbd0;--pt-a3-icon:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 10a8 8 0 1 0-2 8M20 3v7h-7'/%3E%3C/svg%3E\")}\n:is(#vs-play){--pt-a3-top:#343a43;--pt-a3-bottom:#0a1018;--pt-a3-ring:#c8cbd0;--pt-a3-icon:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 5l9 7-9 7zM16 5v14M20 5v14'/%3E%3C/svg%3E\")}\n:is(a.pt-btn.primary[href*=\"/releases/download/\"]){--pt-a3-top:#343a43;--pt-a3-bottom:#0a1018;--pt-a3-ring:#c8cbd0;--pt-a3-icon:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4'/%3E%3C/svg%3E\")}\n:is(#cb-ioBtn,#cb-ioExport,#cb-ioImport,#cb-toastUndo,#cb-catUndo,#cb-edRevert,#cb-grNo,#cb-cfNo,#cb-edCancel,#cb-selDel,#cb-catSelDel,#cb-edDel,#vs-delsel,button[data-del][aria-label=\"この履歴を削除\"],#cb-stReset,#cb-pubGo,button.rset[data-rset],#vs-play,a.pt-btn.primary[href*=\"/releases/download/\"]):not(:disabled):not([aria-disabled=\"true\"]){background:linear-gradient(135deg,transparent 84%,#ffffff66 84.5%,#ffffff22 87%,transparent 87.5%),linear-gradient(180deg,#ffffff40 0%,#ffffff12 9%,#ffffff05 46%,#00000024 49%,transparent 53%,#00000035 92%,#ffffff1c 100%),linear-gradient(155deg,var(--pt-a3-top),var(--pt-a3-bottom) 78%)!important;color:#fff!important;border-color:#c1c5cc!important;box-shadow:inset 0 0 0 1px #06080b,inset 0 2px 0 #ffffffa0,inset 0 -2px 0 var(--pt-a3-ring),inset 0 -4px 4px #0008!important}\n:is(#cb-ioBtn,#cb-ioExport,#cb-ioImport,#cb-toastUndo,#cb-catUndo,#cb-edRevert,#cb-grNo,#cb-cfNo,#cb-edCancel,#cb-selDel,#cb-catSelDel,#cb-edDel,#vs-delsel,button[data-del][aria-label=\"この履歴を削除\"],#cb-stReset,#cb-pubGo,button.rset[data-rset],#vs-play,a.pt-btn.primary[href*=\"/releases/download/\"]):not(:disabled):not([aria-disabled=\"true\"]):hover{filter:brightness(1.12)}\n:is(#cb-ioBtn,#cb-ioExport,#cb-ioImport,#cb-toastUndo,#cb-catUndo,#cb-edRevert,#cb-grNo,#cb-cfNo,#cb-edCancel,#cb-selDel,#cb-catSelDel,#cb-edDel,#vs-delsel,button[data-del][aria-label=\"この履歴を削除\"],#cb-stReset,#cb-pubGo,button.rset[data-rset],#vs-play,a.pt-btn.primary[href*=\"/releases/download/\"]):focus-visible{outline:2px solid var(--pt-a3-ring);outline-offset:2px}\n@media(min-width:820px){:is(#cb-ioBtn,#cb-ioExport,#cb-ioImport,#cb-toastUndo,#cb-catUndo,#cb-edRevert,#cb-grNo,#cb-cfNo,#cb-edCancel,#cb-selDel,#cb-catSelDel,#cb-edDel,#vs-delsel,button[data-del][aria-label=\"この履歴を削除\"],#cb-stReset,#cb-pubGo,button.rset[data-rset],#vs-play,a.pt-btn.primary[href*=\"/releases/download/\"]):not(:disabled):not([aria-disabled=\"true\"]):not(#expAllB,#colAllB,#vs-play,button.rset,button.pt-pk-del,button[data-del],#secNet button[data-act=\"delslot\"],.pt-lb-ctl > button)::before{content:\"\";display:inline-block;vertical-align:-.32em;box-sizing:border-box;width:1.4em;height:1.4em;margin-inline-end:.32em;border:1px solid var(--pt-a3-ring);border-radius:50%;background:var(--pt-a3-icon) center/67% no-repeat,radial-gradient(ellipse at 30% 12%,#ffffff55,transparent 55%),linear-gradient(155deg,var(--pt-a3-top),var(--pt-a3-bottom));box-shadow:0 0 0 1px #aeb2b9,inset 0 1px 1px #ffffff80;pointer-events:none}}\nbutton.favbtn[data-fav][aria-pressed]:not(:disabled){background:linear-gradient(#42464f,#10141b 50%,#080b10)!important;color:transparent!important;border-color:#bfc3ca!important;box-shadow:inset 0 1px 1px #ffffff80!important;font-size:0!important;position:relative;padding:0}button.favbtn[data-fav][aria-pressed]:not(:disabled)::before{content:\"☆\";font-size:1.25rem;color:#e0e2e7;line-height:1;position:absolute;inset:0;display:grid;place-items:center;margin:0;pointer-events:none}button.favbtn[data-fav][aria-pressed=\"true\"]:not(:disabled){background:linear-gradient(#5d4923,#181208)!important;border-color:#ebc66e!important}button.favbtn[data-fav][aria-pressed=\"true\"]:not(:disabled)::before{content:\"★\";color:#ffe098}button.calbtn[data-popup=\"vs-pop-cal\"]:not(:disabled){background:linear-gradient(#404650,#11141a 55%,#07090c)!important;border-color:#c0c4cc!important;box-shadow:inset 0 1px 1px #ffffff80!important}\n}\n";function apply(){for(const id of ['cbHost','vsHost','dlHost']){const sr=document.getElementById(id)?.shadowRoot;if(!sr||sr.querySelector('style[data-pt-action03]'))continue;const st=document.createElement('style');st.dataset.ptAction03='';st.textContent=css;sr.appendChild(st);}}document.addEventListener('load',e=>{if(e.target?.tagName==='SCRIPT')apply();},true);window.addEventListener('pageshow',apply);apply();})();

// Search_UI01: style existing lazy views without changing their controls.
(()=>{const css="\n/* Search_UI01: metallic fields; native controls retained. */\n@media not (forced-colors:active){\n:is(input:not([type]),input[type=\"text\"],input[type=\"search\"],input[type=\"number\"],input[type=\"email\"],input[type=\"url\"],input[type=\"tel\"],select,textarea):not(:disabled,[aria-disabled=\"true\"],[aria-invalid=\"true\"],:invalid){background-color:#111316!important;color:#f2f2f3!important;caret-color:#f2f2f3;border-color:#a6a9ae!important;border-radius:999px!important;box-shadow:inset 0 1px 1px #ffffff70,inset 0 0 0 1px #08090b,inset 0 -1px 1px #ffffff22!important;color-scheme:dark}\n:is(input:not([type]),input[type=\"text\"],input[type=\"search\"],input[type=\"number\"],input[type=\"email\"],input[type=\"url\"],input[type=\"tel\"],select,textarea):not(:disabled,[aria-disabled=\"true\"],[aria-invalid=\"true\"],:invalid):not(select){background-image:linear-gradient(165deg,#303237 0%,#191b1e 28%,#0d0f12 72%,#151719 100%)!important}\n:is(input:not([type]),input[type=\"text\"],input[type=\"search\"],input[type=\"number\"],input[type=\"email\"],input[type=\"url\"],input[type=\"tel\"],select,textarea):not(:disabled,[aria-disabled=\"true\"],[aria-invalid=\"true\"],:invalid):is(textarea,select[multiple],select[size]:not([size=\"1\"])){border-radius:10px!important}\n:is(input:not([type]),input[type=\"text\"],input[type=\"search\"],input[type=\"number\"],input[type=\"email\"],input[type=\"url\"],input[type=\"tel\"],select,textarea):not(:disabled,[aria-disabled=\"true\"],[aria-invalid=\"true\"],:invalid):is(input,textarea)::placeholder{color:#b9bbc0!important;opacity:1}\n:is(input:not([type]),input[type=\"text\"],input[type=\"search\"],input[type=\"number\"],input[type=\"email\"],input[type=\"url\"],input[type=\"tel\"],select,textarea):not(:disabled,[aria-disabled=\"true\"],[aria-invalid=\"true\"],:invalid):focus{border-color:#e0e2e6!important;outline:2px solid #d4d6da;outline-offset:1px}\n:is(input:not([type]),input[type=\"text\"],input[type=\"search\"],input[type=\"number\"],input[type=\"email\"],input[type=\"url\"],input[type=\"tel\"],select,textarea):not(:disabled,[aria-disabled=\"true\"],[aria-invalid=\"true\"],:invalid):is(input[type=\"search\"]){background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none'%3E%3Ccircle cx='12' cy='12' r='11' fill='%2317191c' stroke='%23c6c8cc'/%3E%3Ccircle cx='10.5' cy='10.5' r='4.5' stroke='%23f2f2f2' stroke-width='1.7'/%3E%3Cpath d='m14 14 4 4' stroke='%23f2f2f2' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E\"),linear-gradient(165deg,#303237 0%,#191b1e 28%,#0d0f12 72%,#151719 100%)!important;background-repeat:no-repeat!important;background-position:left .55em center,center!important;background-size:1.4em 1.4em,100% 100%!important;padding-inline-start:2.35em!important}\n}\n";function apply(){for(const id of ['cbHost','pnHost','vsHost','glHost','sgHost','lgHost']){const sr=document.getElementById(id)?.shadowRoot;if(!sr||sr.querySelector('style[data-pt-search-ui]'))continue;const st=document.createElement('style');st.dataset.ptSearchUi='';st.textContent=css;sr.appendChild(st);}}document.addEventListener('load',e=>{if(e.target?.tagName==='SCRIPT')apply();},true);window.addEventListener('pageshow',apply);apply();})();

// Panel_UI01: style lazy shadow panels only.
(()=>{const css="\n/* Panel_UI01: decorative metal frame; no geometry or event changes. */\n@media not (forced-colors:active){\n:is(dialog.iodlg,dialog.catdlg,dialog.cfdlg,dialog.eddlg,#vs-side > .vs-side-head,#vs-side > .vbox,#vs-side > .vs-detail-info,.popover){border-color:#c3c5ca!important;background-color:#111316!important;background-image:radial-gradient(circle at 40% 30%,#fff 0 9%,#c8c9cc 10% 23%,#676a70 24% 45%,#121417 48% 58%,#e0e1e4 60% 70%,#777a80 72% 77%,transparent 80%),radial-gradient(circle at 40% 30%,#fff 0 9%,#c8c9cc 10% 23%,#676a70 24% 45%,#121417 48% 58%,#e0e1e4 60% 70%,#777a80 72% 77%,transparent 80%),radial-gradient(circle at 40% 30%,#fff 0 9%,#c8c9cc 10% 23%,#676a70 24% 45%,#121417 48% 58%,#e0e1e4 60% 70%,#777a80 72% 77%,transparent 80%),radial-gradient(circle at 40% 30%,#fff 0 9%,#c8c9cc 10% 23%,#676a70 24% 45%,#121417 48% 58%,#e0e1e4 60% 70%,#777a80 72% 77%,transparent 80%),linear-gradient(135deg,#bfc2c8 0%,#f1f2f3 23%,#5c6067 25%,#a6a9af 42%,#292c31 44%,transparent 47%),linear-gradient(225deg,#bfc2c8 0%,#f1f2f3 23%,#5c6067 25%,#a6a9af 42%,#292c31 44%,transparent 47%),linear-gradient(45deg,#bfc2c8 0%,#f1f2f3 23%,#5c6067 25%,#a6a9af 42%,#292c31 44%,transparent 47%),linear-gradient(315deg,#bfc2c8 0%,#f1f2f3 23%,#5c6067 25%,#a6a9af 42%,#292c31 44%,transparent 47%),linear-gradient(180deg,#f1f2f3,#7b7e85 40%,#d4d6d9),linear-gradient(180deg,#f1f2f3,#7b7e85 40%,#d4d6d9),linear-gradient(90deg,#e4e5e7,#74777e 50%,#d0d2d5),linear-gradient(90deg,#e4e5e7,#74777e 50%,#d0d2d5),var(--pt-panel-interior,linear-gradient(145deg,#303236 0%,#1d2024 22%,#141619 22.5%,#0d0f12 62%,#1b1d21 62.5%,#101215 100%))!important;background-repeat:no-repeat!important;background-position:left 3px top 3px,right 3px top 3px,left 3px bottom 3px,right 3px bottom 3px,left top,right top,left bottom,right bottom,left top,right top,left top,left bottom,center!important;background-size:9px 9px,9px 9px,9px 9px,9px 9px,21px 21px,21px 21px,21px 21px,21px 21px,2px 100%,2px 100%,100% 2px,100% 2px,100% 100%!important;background-origin:padding-box!important;background-clip:padding-box!important}\n.vlb-frame,.ga-lb-img{box-shadow:0 0 0 2px #c3c5ca,0 0 0 4px #555960,0 10px 0 #0006,0 30px 60px -20px #000c!important}\n}\n";function apply(){for(const id of ['cbHost','vsHost','gaHost']){const sr=document.getElementById(id)?.shadowRoot;if(!sr||sr.querySelector('style[data-pt-panel-ui]'))continue;const st=document.createElement('style');st.dataset.ptPanelUi='';st.textContent=css;sr.appendChild(st);}}document.addEventListener('load',e=>{if(e.target?.tagName==='SCRIPT')apply();},true);window.addEventListener('pageshow',apply);apply();})();

// Table_UI01: apply presentation only to existing lazy shadow roots.
(()=>{const css="/* Table_UI01: decoration only; preserve semantic colours and geometry. */\n@media not (forced-colors:active){\n.ins table thead th:not([aria-sort=\"ascending\"],[aria-sort=\"descending\"]),.scroll table thead th:not(.ck,[aria-sort=\"ascending\"],[aria-sort=\"descending\"]){background-image:linear-gradient(180deg,rgba(255,255,255,.19),rgba(255,255,255,.045) 46%,rgba(0,0,0,.10) 49%,rgba(0,0,0,.16) 96%,rgba(255,255,255,.18))!important;background-color:var(--pt-table-head,#25272b)!important;}\n #pn-body :is(.fr,.mv):not(.done,.sS,.sC),#pn-body .pc:not(.jp,.cd,.he,.hs,.uk){background-image:linear-gradient(180deg,rgba(255,255,255,.10),transparent 30%,transparent 80%,rgba(0,0,0,.09));}\n#pn-body :is(.fr,.mv):not(.done,.sS,.sC),#pn-body .pc:not(.jp,.cd,.he,.hs,.uk){border-color:#92959b;}\n@media(max-width:819px){.scroll table thead tr{background-image:linear-gradient(180deg,rgba(255,255,255,.19),rgba(255,255,255,.045) 46%,rgba(0,0,0,.10) 49%,rgba(0,0,0,.16) 96%,rgba(255,255,255,.18));}\n}\n}\n";function apply(){for(const id of ["pnHost","vsHost"]){const sr=document.getElementById(id)?.shadowRoot;if(!sr||sr.querySelector("style[data-pt-table-ui]"))continue;const st=document.createElement("style");st.dataset.ptTableUi="";st.textContent=css;sr.appendChild(st);}}document.addEventListener("load",e=>{if(e.target?.tagName==="SCRIPT")apply();},true);window.addEventListener("pageshow",apply);apply();})();

// InfoDrawer01: move the live PC move-sheet controls, never clone them.
(() => {
  'use strict';
  const root = document.documentElement;
  const sheet = document.getElementById('viewSheet');
  const jump = document.getElementById('jumpNav');
  const info = document.getElementById('infoChips');
  const main = document.getElementById('mn');
  const mainTab = document.getElementById('mnTab');
  if (!sheet || !jump || !info || !document.getElementById('chdLaunch') ||
      !main || !mainTab || !sheet.contains(jump) || !sheet.contains(info) ||
      document.getElementById('ptInfoDrawer')) return;
  const launch = document.createElement('button');
  launch.type = 'button';
  launch.id = 'ptInfoLaunch';
  launch.textContent = '技の表示設定';
  launch.setAttribute('aria-label', '技の表示設定・ジャンプメニューを開く');
  launch.setAttribute('aria-controls', 'ptInfoDrawer');
  launch.setAttribute('aria-expanded', 'false');
  launch.setAttribute('aria-haspopup', 'dialog');
  const scrim = document.createElement('div');
  scrim.id = 'ptInfoScrim';
  scrim.hidden = true;
  const drawer = document.createElement('aside');
  drawer.id = 'ptInfoDrawer';
  drawer.hidden = true;
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-labelledby', 'ptInfoTitle');
  drawer.innerHTML = '<div class="chd-hd"><h2 id="ptInfoTitle">技の表示設定</h2><button type="button" class="pt-ui-close" aria-label="閉じる">✕</button></div><div class="pt-info-body"><h3>技へジャンプ</h3></div>';
  const closeBtn = drawer.querySelector('.pt-ui-close');
  const body = drawer.querySelector('.pt-info-body');
  document.body.append(launch, scrim, drawer);
  body.append(jump, info);
  const isSheet = () => !root.dataset.page || root.dataset.page === 'sheet';
  const mainOpen = () => main.classList.contains('on');
  let opened = false;
  function close(restore = true) {
    if (!opened) return;
    opened = false;
    drawer.hidden = true;
    scrim.hidden = true;
    root.classList.remove('pt-info-on');
    launch.setAttribute('aria-expanded', 'false');
    if (restore && !launch.hidden && !mainOpen()) launch.focus({preventScroll:true});
  }
  function open() {
    if (opened || !isSheet() || mainOpen() || root.classList.contains('chd-on') || document.querySelector('dialog[open]')) return;
    opened = true;
    drawer.hidden = false;
    scrim.hidden = false;
    root.classList.add('pt-info-on');
    launch.setAttribute('aria-expanded', 'true');
    closeBtn.focus({preventScroll:true});
  }
  function sync() {
    const blocked = !isSheet() || mainOpen() || root.classList.contains('chd-on') || !!document.querySelector('dialog[open]');
    launch.hidden = blocked;
    if (blocked) close(false);
  }
  launch.addEventListener('click', open);
  closeBtn.addEventListener('click', () => close());
  scrim.addEventListener('click', () => close());
  scrim.addEventListener('wheel', e => e.preventDefault(), {passive:false});
  scrim.addEventListener('touchmove', e => e.preventDefault(), {passive:false});
  mainTab.addEventListener('click', () => close(false), true);
  // Close before the existing jump handler calculates scrolling; keep the same button and handler.
  jump.addEventListener('click', e => {
    const b = e.target.closest('button.jchip');
    if (!opened || !b || b.disabled) return;
    if (jump.classList.contains('sorted')) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    close();
  }, true);
  document.addEventListener('keydown', e => {
    if (!opened || mainOpen() || root.classList.contains('chd-on')) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
    if (e.key !== 'Tab') return;
    const f = [...drawer.querySelectorAll('button:not(:disabled)'),mainTab].filter(b => b.getClientRects().length && !b.closest('[hidden]') && !(jump.classList.contains('sorted') && jump.contains(b)));
    if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    e.preventDefault();
    const next = i < 0 ? (e.shiftKey ? f.length-1 : 0) : (i + (e.shiftKey ? -1 : 1) + f.length) % f.length;
    f[next].focus();
  }, true);
  const observer = new MutationObserver(sync);
  observer.observe(root, {attributes:true, attributeFilter:['data-page','class']});
  observer.observe(main, {attributes:true, attributeFilter:['class']});
  for (const d of document.querySelectorAll('dialog')) observer.observe(d, {attributes:true, attributeFilter:['open']});
  sync();
})();

// UI_Remain01: paint only, scoped to existing controls in five lazy views.
(() => {
  'use strict';
  const targets = {
    lgHost: {
      normal: '#login-discord,#login-google,#discord-connect,#google-connect,#youtube-connect,#lg-del-cancel,#lg-tid-edit,#lg-tid-cancel,#lg-tid-rm-cancel',
      primary: '#lg-tid-save',
      danger: '#lg-logout,#lg-delete-open,#lg-del-go,#discord-disconnect,#google-disconnect,#youtube-disconnect,#lg-tid-remove,#lg-tid-rm-go'
    },
    hoHost: {normal: 'button.btn[data-go],.foot button[data-go]', card: 'button.card[data-go]'},
    cbHost: {
      normal: 'button.btn.vid[aria-expanded="false"],button.ytzoom,button.ytclose,#cb-selEnd,#cb-selAll,#cb-selNone,#cb-catSelEnd,#cb-catSelAll,#cb-catSelNone',
      danger: '#cb-selBtn,#cb-catSelBtn',
      // UI_Final02: retain the common skin when the video is open.
      lead: 'button.btn.vid[aria-expanded="true"]',
      key: '#cb-pal button:not(.dshbtn,.tchbtn,.hbbtn,.rabtn,.hdbtn,.torbtn,.kkbtn,.smvbtn,.jstbtn,.hldbtn)'
    },
    pnHost: {normal: 'button.chip[data-bulk],button.more[data-more],button.more[data-next]'},
    // UI_Remain02: existing page-specific controls; keep previously styled controls untouched.
    glHost: {normal: 'button.rchip[data-j],button.more[data-more],.kana button[data-row],button[data-reset]'},
    sgHost: {normal: 'button.bb[data-nav],button[data-reset]', card: 'button.card[data-i]'},
    dlHost: {normal: 'button.pt-btn[data-pt-go="guide"]'},
    gdHost: {normal: 'button.pt-btn:not(.primary),a.pt-btn:not(.primary),.pt-toc a[href^="#"]', lead: ':is(button,a).pt-btn.primary'},
    prHost: {normal: 'button.chip[data-to]'},
    pcHost: {card: 'a.lk.pic:not(.primary)', leadCard: 'a.lk.pic.primary'},
    vsHost: {
      normal: 'button[data-days],button[data-cal-days],#vs-cal-clear',
      primary: '#vs-cal-apply',
      field: '.field:not(:has(.charopt[aria-pressed="true"],.rankopt[aria-pressed="true"])) > button.selectlike:not(.active,[aria-expanded="true"])',
      clear: 'button.clearmini[data-clear]'
    }
  };
  const guard = ':not(:disabled,[aria-disabled="true"],[hidden])';
  const idle = ':not(:active,:hover,:focus-visible)';
  const paint = (selector, top, bottom, edge) => selector ? `
    :is(${selector})${guard} {
      background:linear-gradient(135deg,transparent 84%,#ffffff66 84.5%,#ffffff22 87%,transparent 87.5%),linear-gradient(180deg,#ffffff40 0%,#ffffff12 9%,#ffffff05 46%,#00000024 49%,transparent 53%,#00000035 92%,#ffffff1c 100%),linear-gradient(155deg,${top},${bottom} 78%)!important;
      color:#fff!important;border-color:${edge}!important;
      box-shadow:inset 0 0 0 1px #06080b,inset 0 2px 0 #ffffffa0,inset 0 -2px 0 ${edge},inset 0 -4px 4px #0008!important;
    }
    :is(${selector})${guard}:hover {filter:brightness(1.12);}
    :is(${selector})${guard}:active {filter:brightness(.88);}
    :is(${selector})${guard}:focus-visible {outline:2px solid ${edge};outline-offset:2px;}
  ` : '';
  function cssFor(t) {
    let css = paint(t.normal,'#343a43','#0a1018','#c1c5cc') +
      paint(t.primary,'#22558e','#06192f','#63afff') +
      paint(t.danger,'#752329','#26080b','#ff7777');
    if (t.danger && t === targets.cbHost) css += `
      :is(#cb-selBtn,#cb-catSelBtn)[aria-pressed="true"]${guard} {background:linear-gradient(155deg,#963239,#380d12)!important;border-color:#ffb1b1!important;box-shadow:inset 0 0 0 2px #ffb1b1,inset 0 -3px 4px #0008!important;}
    `;
    if (t.lead) css += paint(t.lead,'#343a43','#0a1018','#e1b75e');
    if (t.leadCard) css += `:is(${t.leadCard})${guard}${idle} {box-shadow:inset 0 0 0 1px var(--accent),inset 0 1px 0 #ffffff25;}`;
    if (t.card) css += `:is(${t.card})${guard}${idle} {border-color:#a7aab0;box-shadow:inset 0 0 0 1px #777a80,inset 0 1px 0 #ffffff25,0 5px 0 var(--pop-shadow,rgba(0,0,0,.5));}`;
    if (t.key) css += `:is(${t.key})${guard}${idle} {background:linear-gradient(160deg,#303236,#141619 32%,#0d0f12 72%,#1b1d21);color:#f3f3f4;border-color:#a7aab0;box-shadow:inset 0 1px 0 #ffffff40,inset 0 -1px 0 #0005;}`;
    if (t.field) css += `:is(${t.field})${guard}${idle} {background:var(--pt-hi-metal,var(--panel));border-color:var(--pt-hi-edge,var(--pop-edge,var(--line)));box-shadow:var(--pt-hi-glint,0 3px 0 var(--pop-shadow,rgba(0,0,0,.5)));}`;
    if (t.clear) css += `:is(${t.clear})${guard}${idle} {color:var(--pt-low-empty-text,var(--sub));text-decoration-color:var(--pt-hi-edge,currentColor);}`;
    return '@media not (forced-colors:active) {\n' + css + '\n}';
  }
  function apply() {
    for (const [id, t] of Object.entries(targets)) {
      const sr = document.getElementById(id)?.shadowRoot;
      if (!sr || sr.querySelector('style[data-pt-remain01]')) continue;
      const st = document.createElement('style');
      st.dataset.ptRemain01 = '';
      st.textContent = cssFor(t);
      sr.appendChild(st);
    }
    if (!document.querySelector('style[data-pt-remain02-light]')) {
      const st = document.createElement('style');
      st.dataset.ptRemain02Light = '';
      st.textContent = cssFor({normal:'#updHost .updtools button,.ga-lb button.ga-lb-nav,.ga-lb button.ga-lb-rot[aria-pressed="false"]'});
      document.head.appendChild(st);
    }
  }
  document.addEventListener('load', e => { if (e.target?.tagName === 'SCRIPT') apply(); }, true);
  window.addEventListener('pageshow', apply);
  apply();
})();
