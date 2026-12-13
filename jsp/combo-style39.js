const PT_CB_CSS39=`  :host { display: block; }
  input, textarea, select { -webkit-user-select: text; user-select: text; }      /* ページ全体は文字を選択できない（閲覧アプリの「コメントを追加」の吹き出しが邪魔になるため）。入力欄だけは選択・コピーできる */
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  button { font: inherit; color: inherit; }
  button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible { outline: 2px solid var(--ok); outline-offset: 2px; }
  .ver { margin: 0 0 12px; color: var(--sub); font-size: .75rem; }

  /* ---- 操作バー ---- */
  .bar { display: flex; align-items: center; gap: 10px 14px; flex-wrap: wrap; margin-bottom: 10px; }
  .bar h2 { font-size: 1.125rem; margin: 0; flex: none; width: 7.5em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .search { flex: 1 1 220px; min-width: 180px; max-width: 360px; background: var(--panel); color: var(--text); border: 1px solid var(--line); border-radius: 6px; padding: 7px 12px; font: inherit; font-size: .8125rem; }
  .search::placeholder { color: var(--ph); }
  .btn { background: transparent; color: var(--sub); border: 1px solid var(--line); border-radius: 6px; padding: 6px 12px; font-size: .8125rem; cursor: pointer; white-space: nowrap; }
  .btn:hover { color: var(--text); border-color: var(--sub); }
  .btn.add { color: var(--text); font-weight: 700; border-color: var(--accent); background: var(--accent-soft); }
  .btn.add:hover { border-color: var(--text); }
  @media (max-width: 819px) {
    .search { flex: 1 1 100%; max-width: none; min-height: 44px; font-size: 16px; border-radius: 12px; padding: 8px 14px; }
    .bar { gap: 8px; }
    .btn { min-height: 40px; flex: 1 1 0; padding: 6px 8px; }
    .btn.add { flex: 1 1 100%; font-size: .9375rem; }
    .bar h2 { flex: 1 1 100%; width: auto; }
  }

  /* ---- 絞り込み・並び替え・表記 ---- */
  .filters { display: flex; align-items: center; gap: 8px 16px; flex-wrap: wrap; margin: 0 0 12px; }
  .fgrp { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .fgrp .lbl { font-size: .8125rem; color: var(--sub); margin-right: 2px; }
  .fchip { background: transparent; color: var(--sub); border: 1px solid var(--line); border-radius: 99px; padding: 4px 13px; font-size: .8125rem; cursor: pointer; white-space: nowrap; }
  .fchip:hover { border-color: var(--sub); color: var(--text); }
  .fchip[aria-pressed="true"] { color: var(--text); border-color: var(--accent); background: var(--accent-soft); font-weight: 700; }
  .filters select { background: var(--panel); color: var(--text); border: 1px solid var(--line); border-radius: 6px; padding: 5px 8px; font: inherit; font-size: .8125rem; cursor: pointer; max-width: 12em; }
  @media (max-width: 819px) {
    .filters { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 10px; }
    #cb-fMode, #cb-vWrap, #cb-fIcon, #cb-gWrap[hidden] + .fgrp { grid-column: 1 / -1; }
    .fgrp { gap: 6px 5px; }
    .fgrp:has(select) { flex-wrap: nowrap; min-width: 0; }
    .fgrp:has(select) .lbl { flex: none; font-size: .75rem; }
    .fchip { min-height: 36px; padding: 4px 10px; font-size: .75rem; }
    .filters select { min-height: 36px; font-size: 16px; flex: 1 1 0; min-width: 0; width: 100%; max-width: none; }
  }

  /* ---- 進み具合 ---- */
  .prog:not(:has(button:not([hidden]))) { display: none; }
  .prog { display: flex; align-items: center; gap: 8px 16px; flex-wrap: wrap; margin: 0 0 14px; font-size: .8125rem; color: var(--sub); }

  /* ---- コンボのカード ---- */
  .list { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 480px), 1fr)); gap: 12px; align-items: stretch; }
  .ghr { grid-column: 1 / -1; display: flex; align-items: center; margin: 10px 0 -2px; border-bottom: 1px solid var(--line); }
  .ghr:first-child { margin-top: 0; }
  .gh { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; gap: 8px; padding: 6px 4px; background: transparent; border: 0; color: var(--text); font-size: 1rem; font-weight: 800; cursor: pointer; text-align: left; }
  .gh .car { flex: none; width: 1em; color: var(--accent); transition: transform .15s; }
  .gh[aria-expanded="false"] .car { transform: rotate(-90deg); }
  .gh .gc { margin-left: auto; font-size: .75rem; font-weight: 600; color: var(--sub); font-variant-numeric: tabular-nums; }
  .combo { display: flex; flex-direction: column; gap: 8px; min-width: 0; padding: 12px 14px; background: var(--pt-neutral-card-bg,var(--panel)); border: 1px solid var(--line); border-radius: 10px; }
  .chead { display: flex; align-items: baseline; gap: 4px 10px; flex-wrap: wrap; }
  .cn { margin: 0; flex: 1 1 8em; min-width: 0; font-size: 1rem; font-weight: 800; line-height: 1.4; overflow-wrap: anywhere; }
  .cn.none { color: var(--sub); font-weight: 600; }
  .cno { flex: none; display: inline-flex; align-items: baseline; justify-content: center; gap: 2px; min-width: 3em; padding: 0 .6em; border: 1px solid var(--line); border-radius: 99px; background: var(--bg); color: var(--text); font-size: .8125rem; font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1.6; }      /* 通し番号：色分け（ジャンプリンク・動画・タグ）と紛れないよう、色のない丸いラベル */
  .cno small { color: var(--sub); font-size: .625rem; font-weight: 700; }
  .dmg { margin-left: auto; flex: none; font-size: 1.1875rem; font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1.2; }
  .dmg small { margin-right: .35em; color: var(--sub); font-size: .6875rem; font-weight: 700; }
  .cnicons { margin: -4px 0 -2px; font-size: .875rem; font-weight: 700; line-height: 2.3; overflow-wrap: anywhere; }
  .cnicons .ct { color: var(--sub); font-size: .8125rem; font-weight: 700; }
  .cmeta { display: flex; align-items: center; gap: 6px 8px; flex-wrap: wrap; font-size: .75rem; }
  .cmeta:empty { display: none; }
  .edtag { padding: 0 .65em; border: 1px dashed var(--sub); border-radius: 99px; color: var(--sub); font-weight: 700; white-space: nowrap; }
  .gtag { padding: 0 .65em; border: 1px solid var(--line); border-radius: 99px; color: var(--sub); font-weight: 700; }
  .tag { padding: 0 .65em; border: 1px solid color-mix(in srgb, var(--accent) 55%, transparent); border-radius: 99px; background: var(--accent-soft); color: var(--text); font-weight: 700; }
  .lv { color: var(--accent); letter-spacing: .06em; font-size: .8125rem; white-space: nowrap; }
  .lv i { font-style: normal; color: var(--line); }
  .recipe { padding: 6px 10px; background: var(--pt-neutral-inset-bg,var(--bg)); border: 1px solid var(--line); border-radius: 8px; font-size: .9375rem; font-weight: 700; line-height: 2.5; overflow-wrap: anywhere; }
  .recipe.raw { font-family: var(--font-ui); line-height: 1.7; padding: 9px 10px; }
  .recipe.empty { color: var(--sub); font-weight: 500; line-height: 1.7; padding: 9px 10px; }
  .recipe .ct { font-weight: 800; }
  .recipe .tor, .preview .tor, .cnicons .tor { display: inline-block; margin: 0 .15em; padding: 0 .55em; line-height: 1.55; border-radius: 999px; background: var(--tor-soft, rgba(74,222,128,.16)); border: 1px solid var(--tor, #4ade80); color: var(--tor, #4ade80); font-size: .875rem; font-weight: 800; vertical-align: middle; white-space: nowrap; }   /* T＝トルネード誘発（強k と同じカプセル型・緑） */
  .recipe .dsh, .preview .dsh, .cnicons .dsh { display: inline-block; margin: 0 .15em; padding: 0 .55em; line-height: 1.55; border-radius: 999px; background: var(--dsh-soft, rgba(34,211,238,.16)); border: 1px solid var(--dsh, #22d3ee); color: var(--dsh, #22d3ee); font-size: .875rem; font-weight: 800; vertical-align: middle; white-space: nowrap; }   /* 前ダッシュ（66）（強k・T と同じカプセル型・紫） */
  .recipe .sep { margin: 0 .3em; color: var(--accent); font-weight: 800; }
  .recipe .hb, .preview .hb, .cnicons .hb { display: inline-block; margin: 0 .15em; padding: 0 .55em; line-height: 1.55; border-radius: 999px; background: var(--hb-soft, rgba(250,204,21,.16)); border: 1px solid var(--hb, #facc15); color: var(--hb, #facc15); font-size: .875rem; font-weight: 800; vertical-align: middle; white-space: nowrap; }   /* HB＝ヒートバースト（強k・T・前ダッシュ と同じカプセル型） */
  .recipe .tch, .preview .tch, .cnicons .tch { display: inline-block; margin: 0 .15em; padding: 0 .55em; line-height: 1.55; border-radius: 999px; background: var(--std-soft, rgba(251,146,60,.16)); border: 1px solid var(--std, #fb923c); color: var(--std, #fb923c); font-size: .875rem; font-weight: 800; vertical-align: middle; white-space: nowrap; }   /* 立ち途中（強k・T・前ダッシュ・HB と同じカプセル型・橙） */
  .recipe .jst, .preview .jst, .cnicons .jst { display: inline-block; margin: 0 .15em; padding: 0 .55em; line-height: 1.55; border-radius: 999px; background: var(--jst-soft, rgba(191,181,71,.16)); border: 1px solid var(--jst, #bfb547); color: var(--jst, #bfb547); font-size: .875rem; font-weight: 800; vertical-align: middle; white-space: nowrap; }   /* ジャスト（強k・T・前ダッシュ・HB・立ち途中 と同じカプセル型。色味のない白に近い色） */
  .recipe .hld, .preview .hld, .cnicons .hld { display: inline-block; margin: 0 .15em; padding: 0 .55em; line-height: 1.55; border-radius: 999px; background: var(--hld-soft, rgba(103,243,212,.16)); border: 1px solid var(--hld, #67f3d4); color: var(--hld, #67f3d4); font-size: .875rem; font-weight: 800; vertical-align: middle; white-space: nowrap; }   /* ホールド（カプセル型のタグ。方向キーを長押しする「6^」のホールドとは別。色味のある色） */
  .recipe .kk, .preview .kk, .cnicons .kk { display: inline-block; margin: 0 .15em; padding: 0 .55em; line-height: 1.55; border-radius: 999px; background: var(--accent-soft); border: 1px solid var(--accent); color: var(--accent); font-size: .875rem; font-weight: 800; vertical-align: middle; white-space: nowrap; }
  .recipe .smv, .preview .smv, .cnicons .smv { display: inline-block; margin: 0 .15em; padding: 0 .55em; line-height: 1.55; border-radius: 999px; background: var(--mv-soft); border: 1px solid var(--mv); color: var(--mv); font-size: .875rem; font-weight: 800; vertical-align: middle; white-space: nowrap; }   /* 左横移動・右横移動・左横歩き・右横歩き・微歩き・バックステップ（強k・T・前ダッシュ・HB・立ち途中 と同じカプセル型。色は言葉ごとに別） */
  /* 言葉ごとの色（--mv-◯◯ は全体のスタイルでテーマごとに決めてある。ここの色は、それが無いときの代わり） */
  .smv-lm { --mv: var(--mv-lm, #a78bfa); --mv-soft: var(--mv-lm-soft, rgba(167,139,250,0.16)); }
  .smv-rm { --mv: var(--mv-rm, #60a5fa); --mv-soft: var(--mv-rm-soft, rgba(96,165,250,0.16)); }
  .smv-lw { --mv: var(--mv-lw, #e879f9); --mv-soft: var(--mv-lw-soft, rgba(232,121,249,0.16)); }
  .smv-rw { --mv: var(--mv-rw, #2dd4bf); --mv-soft: var(--mv-rw-soft, rgba(45,212,191,0.16)); }
  .smv-bs { --mv: var(--mv-bs, #a3e635); --mv-soft: var(--mv-bs-soft, rgba(163,230,53,0.16)); }
  .smv-mw { --mv: var(--mv-mw, #f87171); --mv-soft: var(--mv-mw-soft, rgba(248,113,113,0.16)); }
  .cnote { margin: 0; color: var(--sub); font-size: .8125rem; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere; }
  .cnote:empty { display: none; }
  .cfoot { display: flex; align-items: center; gap: 2px 18px; flex-wrap: wrap; margin-top: auto; padding-top: 4px; }
  .cfoot .acts { display: flex; align-items: center; gap: 6px; margin-left: auto; }
  .cfoot .edit, .cfoot .copy { padding: 4px 12px; }
  .cfoot .btn { flex: none; }
  .cfoot .edit, .cfoot .copy { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 40px; }
  .cfoot .edit svg, .cfoot .copy svg { flex: none; }
  .edhint { margin: 0 0 12px; }
  textarea.memo { display: block; width: 100%; min-height: 34px; resize: vertical; background: var(--pt-neutral-inset-bg,var(--bg)); color: var(--text); border: 1px solid var(--line); border-radius: 6px; padding: 6px 8px; font: inherit; font-size: .8125rem; line-height: 1.5; }
  textarea.memo::placeholder { color: var(--ph2); }
  @media (max-width: 819px) { textarea.memo { font-size: 16px; } }
  /* 動画つきのコンボ：枠は確定反撃表のジャンプリンク（.pc.jp）と同じ色。メモの上に「動画を再生」ボタン */
  .combo.hasvid:not(.arch) { border-color: var(--accent); }
  .cvid { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
  .btn.vid { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 40px; padding: 4px 16px; color: var(--text); font-weight: 700; border-color: var(--accent); background: var(--accent-soft); }
  .btn.vid:hover { border-color: var(--text); }
  .btn.vid svg { flex: none; color: var(--accent); }
  .vbox { align-self: stretch; }
  .vbox video { display: block; width: 100%; max-height: 70vh; border-radius: 8px; background: #000; }
  .vnote { margin: 6px 0 0; color: var(--sub); font-size: .8125rem; line-height: 1.6; }
  /* YouTube の動画：カードの中の小さなプレーヤー（ミニウィンドウ） */
  .vbox.yt { align-self: flex-start; width: min(100%, 480px); box-sizing: border-box; border: 2px solid var(--pop-edge, var(--line)); border-radius: 14px; background: var(--pt-neutral-card-bg,var(--panel)); overflow: hidden; }
  .ytbar { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 8px; padding: 6px 8px; }
  .ytbtn { display: inline-flex; align-items: center; justify-content: center; gap: 5px; min-height: 34px; padding: 2px 12px; border: 1px solid var(--line); border-radius: 999px; background: var(--panel); color: var(--text); font: inherit; font-size: .8125rem; font-weight: 700; cursor: pointer; }
  .ytbtn:hover { border-color: var(--text); }
  .ytbtn:focus-visible, .ytopen:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
  .ytbtn svg { flex: none; color: var(--accent); }
  .ytbar .ytopen { margin-left: auto; }
  .ytopen { color: var(--accent); font-size: .75rem; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
  .ytfr { position: relative; width: 100%; aspect-ratio: 16 / 9; background: #000; }
  .ytfr iframe, .vlb-frame iframe { position: absolute; inset: 0; display: block; width: 100%; height: 100%; border: 0; }
  .vbox.yt .vnote { margin: 0; padding: 8px 10px 10px; }
  /* 動画の拡大表示（ギャラリーの画像のライトボックスと同じ作り：暗い背景・枠の外側に余白・「✕」・スマホ版は「横向き」） */
  dialog.vlb { box-sizing: border-box; width: 100vw; height: 100vh; width: 100dvw; height: 100dvh; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; border-radius: 0; background: transparent; box-shadow: none; overflow: hidden; color: #f3f3f6; }
  dialog.vlb::backdrop { background: rgba(6, 7, 14, .9); }
  .vlb-stage { position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none; }
  .vlb-fig { position: relative; margin: 0; display: grid; justify-items: center; gap: 10px; max-width: 96vw; pointer-events: none; }
  .vlb-frame { position: relative; box-sizing: content-box; width: min(94vw, calc((100vh - 8.5rem) * 1.7778)); height: min(calc(94vw / 1.7778), calc(100vh - 8.5rem)); width: min(94vw, calc((100dvh - 8.5rem) * 1.7778)); height: min(calc(94vw / 1.7778), calc(100dvh - 8.5rem)); border-radius: 16px; overflow: hidden; background: #000; box-shadow: 0 0 0 2px var(--pop-edge, var(--line)), 0 10px 0 rgba(0, 0, 0, .35), 0 30px 60px -20px rgba(0, 0, 0, .8); pointer-events: auto; }
  .vlb-cap { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 4px 14px; margin: 0; color: #f3f3f6; font-size: .875rem; font-weight: 800; text-align: center; pointer-events: auto; }
  .vlb-cap .ytopen { color: #f3f3f6; opacity: .85; }
  .vlb-note { margin: 0; max-width: min(94vw, 40rem); color: #f3f3f6; text-align: center; pointer-events: auto; }
  .vlb-x, .vlb-rot { position: absolute; z-index: 2; display: grid; place-items: center; width: 2.75rem; height: 2.75rem; padding: 0; border: 2px solid var(--pop-edge, var(--line)); border-radius: 999px; background: var(--panel); color: var(--text); font: inherit; font-size: 1.25rem; font-weight: 800; line-height: 1; cursor: pointer; box-shadow: 0 3px 0 var(--pop-shadow, rgba(0, 0, 0, .5)); pointer-events: auto; -webkit-tap-highlight-color: transparent; }
  .vlb-x { top: calc(12px + env(safe-area-inset-top, 0px)); right: calc(12px + env(safe-area-inset-right, 0px)); }
  .vlb-rot { top: calc(12px + env(safe-area-inset-top, 0px)); left: calc(12px + env(safe-area-inset-left, 0px)); width: auto; grid-auto-flow: column; gap: 6px; padding: 0 14px 0 10px; font-size: .8125rem; }
  .vlb-rot svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  dialog.vlb.land .vlb-rot { background: var(--accent); border-color: var(--accent); color: var(--on); }
  .vlb-x:focus-visible, .vlb-rot:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
  @media (orientation: landscape) and (max-height: 600px) { .vlb-frame { width: min(calc(100vw - 1.5rem), calc((100vh - 1.5rem) * 1.7778)); height: min(calc((100vw - 1.5rem) / 1.7778), calc(100vh - 1.5rem)); width: min(calc(100dvw - 1.5rem), calc((100dvh - 1.5rem) * 1.7778)); height: min(calc((100dvw - 1.5rem) / 1.7778), calc(100dvh - 1.5rem)); } .vlb-cap, .vlb-rot { display: none; } }
  /* 縦長の画面で「横向き」を押したとき：画面を右へ90度回して、長いほうの辺いっぱいに使う（スマホ版） */
  @media (orientation: portrait) {
    dialog.vlb.land .vlb-stage { inset: auto; top: 0; left: 100vw; left: 100dvw; width: 100vh; width: 100dvh; height: 100vw; height: 100dvw; transform-origin: 0 0; transform: rotate(90deg); }
    dialog.vlb.land .vlb-frame { width: min(calc(100vh - 1.5rem), calc((100vw - 1.5rem) * 1.7778)); height: min(calc((100vh - 1.5rem) / 1.7778), calc(100vw - 1.5rem)); width: min(calc(100dvh - 1.5rem), calc((100dvw - 1.5rem) * 1.7778)); height: min(calc((100dvh - 1.5rem) / 1.7778), calc(100dvw - 1.5rem)); }
    dialog.vlb.land .vlb-fig { max-width: none; }
    dialog.vlb.land .vlb-cap, dialog.vlb.land .vlb-note { display: none; }
  }
  @media (prefers-reduced-motion: reduce) { dialog.vlb { transition: none; } }
  @media print { dialog.vlb { display: none !important; } }
  .fnote { margin: 6px 0 0; color: var(--sub); font-size: .75rem; line-height: 1.6; }
  input[type="checkbox"] { appearance: none; -webkit-appearance: none; width: 22px; height: 22px; margin: 0; border: 2px solid var(--sub); border-radius: 5px; background: transparent; cursor: pointer; display: grid; place-content: center; flex: none; }
  input[type="checkbox"]::after { content: ""; width: 10px; height: 5px; border-left: 3px solid var(--cb-on, var(--on)); border-bottom: 3px solid var(--cb-on, var(--on)); transform: rotate(-45deg) scale(0); margin-top: -2px; transition: transform .1s; }
  input[type="checkbox"]:checked { background: var(--accent); border-color: var(--accent); }
  input[type="checkbox"]:checked::after { transform: rotate(-45deg) scale(1); }
  .empty-msg { grid-column: 1 / -1; padding: 40px 12px; text-align: center; color: var(--sub); border: 1px dashed var(--line); border-radius: 10px; line-height: 1.8; }
  .empty-msg b { color: var(--text); }
  .warn { color: var(--warn); font-size: .8125rem; margin: 8px 0 0; display: none; }
  .note { color: var(--sub); font-size: .75rem; margin-top: 16px; }

  /* ---- 書き出し・読み込み／コンボの追加・編集（ダイアログ） ---- */
  dialog { background: var(--pt-neutral-card-bg,var(--panel)); color: var(--text); border: 1px solid var(--line); border-radius: 12px; padding: 20px; }
  dialog::backdrop { background: rgba(0, 0, 0, .55); }
  dialog h2 { margin: 0 0 10px; font-size: 1.125rem; }
  dialog p { margin: 0 0 10px; color: var(--sub); font-size: .8125rem; }
  dialog.iodlg { width: min(560px, 92vw); }
  .iodlg textarea { display: block; width: 100%; min-height: 120px; resize: vertical; background: var(--bg); color: var(--text); border: 1px solid var(--line); border-radius: 8px; padding: 10px; font-family: var(--font-ui); font-size: .75rem; }
  .iodlg textarea::placeholder { color: var(--ph); }
  .iodlg .stbox { margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--line); }
  .iodlg .stbox h3 { margin: 0 0 6px; font-size: .8125rem; font-weight: 800; color: var(--text); }
  .iodlg .stbox p { margin: 0 0 10px; font-size: .75rem; line-height: 1.7; color: var(--sub); }
  dialog .row { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; align-items: center; }
  dialog .row button { background: var(--panel); color: var(--text); border: 1px solid var(--line); border-radius: 6px; padding: 8px 16px; font-size: .8125rem; cursor: pointer; min-height: 40px; }
  dialog .row button.primary { background: var(--accent); border-color: var(--accent); color: var(--cb-on, var(--on)); font-weight: 700; }
  dialog .row button.danger { color: var(--danger); border-color: var(--danger); }
  dialog .msg { min-height: 1.4em; margin: 8px 0 0; color: var(--ok); font-size: .8125rem; }
  dialog .msg.err { color: var(--danger); }
  dialog.eddlg { width: min(960px, 96vw); max-height: 92vh; overflow: auto; }      /* コマンドのパレットを3つのまとまりに分けたので、幅を広げた（以前は 680px） */
  dialog.cfdlg { width: min(420px, 92vw); }
  .cfdlg p.cfmsg { color: var(--text); font-size: .875rem; line-height: 1.7; white-space: pre-line; }
  dialog .row button.danger.strong { background: color-mix(in srgb, var(--danger) 16%, transparent); font-weight: 800; }
  /* UI_Standard01 工程3：ダイアログのボタン並びを統一（右端＝決定、その左＝キャンセル、いちばん左＝削除・元に戻す）。ボタンの id と処理は今までのまま、見える順番だけ変える */
  #cb-grDlg .row, #cb-cfDlg .row { justify-content: flex-end; }
  #cb-grNo, #cb-cfNo { order: 1; } #cb-grOk, #cb-cfOk { order: 2; }
  #cb-edDel { order: 0; } #cb-edRevert { order: 1; margin-left: 0 !important; } #cb-edCancel { order: 2; margin-left: auto; } #cb-edSave { order: 3; }
  .fld { display: grid; gap: 4px; margin: 0 0 12px; min-width: 0; }
  .fld > label, .fld > .lbl { font-size: .75rem; font-weight: 700; color: var(--sub); }
  .fld input[type="text"], .fld select, .fld textarea { width: 100%; background: var(--bg); color: var(--text); border: 1px solid var(--line); border-radius: 8px; padding: 8px 10px; font: inherit; font-size: 16px; }
  .fld textarea { resize: vertical; line-height: 1.5; }
  .frow { display: grid; grid-template-columns: 1fr 1fr; gap: 0 12px; }
  .frow.one { grid-template-columns: 1fr; }
  .tagpick { display: flex; flex-wrap: wrap; gap: 6px; }
  .pal { display: grid; gap: 10px; }
  .pal .pg { margin: 0; padding: 8px 12px 12px; border: 1px solid var(--line); border-radius: 10px; background: color-mix(in srgb, var(--head) 55%, transparent); min-width: 0; }
  .pal .pgt { margin: 0 0 8px; font-size: .75rem; font-weight: 800; letter-spacing: .06em; color: var(--sub); }
  .pal .cmdbody { display: flex; flex-wrap: wrap; gap: 10px 20px; align-items: flex-start; }
  .pal .dirs { display: grid; grid-template-columns: repeat(3, 42px); gap: 4px; flex: none; }
  .pal .dirw { display: grid; gap: 6px; flex: none; align-content: start; }
  .pal .dirsb { display: flex; gap: 4px; }
  .pal .cmdr { display: grid; gap: 8px; flex: 1 1 300px; min-width: 0; }
  .pal .btns, .pal .syms, .pal .dels { display: flex; flex-wrap: wrap; gap: 4px; align-content: flex-start; align-items: center; }
  .pal .syms { padding-top: 8px; border-top: 1px dashed var(--line); }
  .pal .caps { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }      /* 狭い画面：2列 → 560px以上：3列 → 820px以上：6列（上の段＝状態・下の段＝移動が、それぞれ1行にそろう） */
  @media (min-width: 560px) { .pal .caps { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  @media (min-width: 820px) { .pal .caps { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
  .pal .caps + .caps { margin-top: 6px; }
  .pal .caps button.wide { width: 100%; min-width: 0; padding: 0 6px; white-space: nowrap; }
  @media (max-width: 900px) {
    .pal .caps button.wide { height:auto; min-height:42px; padding:4px 6px; white-space:normal; overflow-wrap:anywhere; line-height:1.25; }
  }
  .pal button.dlybtn { padding: 0 14px; border-radius: 999px; font-weight: 800; }   /* ディレイ：カプセルの段に並ぶ、色なしのカプセル型 */
  .pal button { min-width: 42px; height: 42px; padding: 0 4px; display: inline-flex; align-items: center; justify-content: center; background: var(--panel); border: 1px solid var(--line); border-radius: 8px; cursor: pointer; font-size: 13px; font-weight: 700; touch-action: manipulation; }
  .pal button:hover { border-color: var(--sub); }
  .pal button.dshbtn { padding: 0 14px; border-radius: 999px; border-color: var(--dsh, #22d3ee); background: var(--dsh-soft, rgba(34,211,238,.16)); color: var(--dsh, #22d3ee); font-weight: 800; }   /* 前ダッシュのボタン（一覧のタグと同じカプセル型・紫） */
  .pal button.tchbtn { padding: 0 14px; border-radius: 999px; border-color: var(--std, #fb923c); background: var(--std-soft, rgba(251,146,60,.16)); color: var(--std, #fb923c); font-weight: 800; }   /* 立ち途中のボタン：一覧のタグと同じカプセル型 */
  .pal button.jstbtn { padding: 0 14px; border-radius: 999px; border-color: var(--jst, #bfb547); background: var(--jst-soft, rgba(191,181,71,.16)); color: var(--jst, #bfb547); font-weight: 800; }   /* ジャストのボタン：一覧のタグと同じカプセル型 */
  .pal button.hldbtn { padding: 0 14px; border-radius: 999px; border-color: var(--hld, #67f3d4); background: var(--hld-soft, rgba(103,243,212,.16)); color: var(--hld, #67f3d4); font-weight: 800; }   /* ホールド（カプセル）のボタン：一覧のタグと同じカプセル型。コマンドの「ホールド」（方向を長押し）は色なしのまま */
  .pal button.hbbtn { padding: 0 16px; border-radius: 999px; border-color: var(--hb, #facc15); background: var(--hb-soft, rgba(250,204,21,.16)); color: var(--hb, #facc15); font-weight: 800; }   /* HB（ヒートバースト）のボタン：一覧のタグと同じカプセル型 */
  .pal button.smvbtn { padding: 0 14px; border-radius: 999px; border-color: var(--mv); background: var(--mv-soft); color: var(--mv); font-weight: 800; }   /* 横移動などのボタン：一覧のタグと同じカプセル型（言葉ごとに別の色） */
  .pal button.torbtn, .pal button.kkbtn { padding: 0 16px; border-radius: 999px; font-weight: 800; }
  .pal button.torbtn { border-color: var(--tor, #4ade80); background: var(--tor-soft, rgba(74,222,128,.16)); color: var(--tor, #4ade80); }   /* T（トルネード誘発）のボタン：一覧のタグと同じ緑のカプセル型 */
  .pal button.kkbtn { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); }   /* 強k のボタン：一覧のタグと同じ強調色のカプセル型 */
  .pal button:active { background: var(--accent-soft); border-color: var(--accent); }
  .pal button .ci { width: 30px; height: 30px; vertical-align: middle; margin: 0; }
  .pal .holdbtn[aria-pressed="true"] { background: var(--accent-soft); border-color: var(--accent); }
  .pal .wide { padding: 0 10px; min-width: 0; }
  .pal .sub { font-size: .6875rem; color: var(--sub); width: 100%; }
  .preview { min-height: 3.4em; padding: 4px 10px; background: var(--pt-neutral-inset-bg,var(--bg)); border: 1px dashed var(--line); border-radius: 8px; font-size: .9375rem; font-weight: 700; line-height: 2.5; overflow-wrap: anywhere; }
  .preview:empty::before { content: "アイコンの表示例"; color: var(--ph2); font-weight: 500; font-size: .8125rem; line-height: 2.8; }
  .preview .sep { margin: 0 .3em; color: var(--accent); font-weight: 800; }
  .preview .ct { font-weight: 800; }
  /* スマホ版：上のバーにキャラ名が出ているので、ここでは出さない */
  :host([data-sp]) .bar h2 { display: none; }

  /* ---- アーカイブ（過去のコンボ） ---- */
  #cb-vSel { max-width: 17em; }
  .avtag { padding: 0 .65em; border: 1px solid var(--std, #fb923c); border-radius: 99px; background: var(--std-soft, rgba(251, 146, 60, .16)); color: var(--std, #fb923c); font-weight: 800; white-space: nowrap; }
  .combo.arch { border-style: dashed; border-color: color-mix(in srgb, var(--std, #fb923c) 60%, var(--line)); }
  @media (max-width: 819px) { #cb-vSel { max-width: none; } }

  /* ---- 削除（ゴミ箱・選択して削除・一括バー・取り消し） ---- */
  .mvbar { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 14px; margin: 0 0 12px; padding: 8px 12px; border: 1px solid var(--accent); border-radius: 10px; background: var(--accent-soft); font-size: .8125rem; }
  .mvbar[hidden] { display: none; }
  .mvbar .mvt { font-weight: 700; color: var(--text); overflow-wrap: anywhere; }
  .progact { margin-left: auto; display: flex; align-items: center; gap: 8px 12px; flex-wrap: wrap; }
  .lnk { background: transparent; border: 0; padding: 4px 2px; color: var(--ok); font-size: .8125rem; text-decoration: underline; cursor: pointer; }
  .lnk.danger { color: var(--danger); }
  .selbtn { display: inline-flex; align-items: center; gap: 6px; }
  .selbtn svg { width: 16px; height: 16px; }
  .selbtn[aria-pressed="true"] { color: var(--text); border-color: var(--danger); background: color-mix(in srgb, var(--danger) 14%, transparent); }
  .btn.danger { color: var(--danger); border-color: var(--danger); }
  .btn.danger:not(:disabled) { background: color-mix(in srgb, var(--danger) 16%, transparent); font-weight: 800; }
  .btn:disabled { opacity: .4; cursor: default; }
  .cfoot .trash { display: inline-grid; place-items: center; width: 40px; height: 40px; padding: 0; border-color: transparent; }
  .cfoot .trash:hover { color: var(--danger); border-color: var(--danger); }
  .selchk { display: none; align-items: center; flex: none; align-self: center; min-width: 30px; min-height: 30px; cursor: pointer; }
  .list.selmode .selchk { display: inline-flex; }
  .list.selmode .combo { cursor: pointer; }
  .list.selmode { padding-bottom: 120px; }
  .selbox:checked { background: var(--danger); border-color: var(--danger); }
  .combo.sel { box-shadow: 0 0 0 2px var(--danger); }
  .bulk { position: fixed; left: 0; right: 0; bottom: 0; z-index: 35; display: flex; align-items: center; flex-wrap: wrap; gap: 8px; padding: 10px max(12px, calc((100% - 1000px) / 2)) calc(10px + env(safe-area-inset-bottom, 0px)); background: var(--pt-neutral-card-bg,var(--panel)); border-top: 1px solid var(--line); box-shadow: 0 -8px 24px rgba(0, 0, 0, .4); }
  .bulk .cnt { margin-right: auto; font-weight: 800; font-size: .9375rem; font-variant-numeric: tabular-nums; }
  .bulk .btn { min-height: 40px; }
  .toast { position: fixed; left: 12px; right: 12px; width: fit-content; margin: 0 auto; bottom: calc(84px + env(safe-area-inset-bottom, 0px)); z-index: 40; display: flex; align-items: center; gap: 12px; max-width: min(520px, calc(100vw - 24px)); padding: 10px 12px 10px 16px; background: var(--head); color: var(--text); border: 1px solid var(--line); border-radius: 12px; box-shadow: 0 8px 26px rgba(0, 0, 0, .5); font-size: .875rem; font-weight: 700; }
  .bulk:not([hidden]) ~ .toast { bottom: calc(var(--bulk-h, 61px) + 12px); }
  .toast .btn { flex: none; color: var(--ok); border-color: var(--ok); min-height: 36px; }
  @media (max-width: 819px) {
    .cfoot { column-gap: 12px; }
    .cfoot .edit, .cfoot .copy { padding: 4px 10px; }
    .progact { margin-left: 0; width: 100%; }
    .selbtn { flex: 1 1 auto; justify-content: center; min-height: 40px; }
    .bulk .cnt { flex: 1 1 50%; }
    .bulk #cb-selEnd { flex: 0 0 auto; }
    .bulk #cb-selAll, .bulk #cb-selNone { flex: 1 1 0; }
    .bulk #cb-selDel { flex: 2 1 0; }
  }

  /* ---- 一括操作（右端にまとめる） ---- */
.cbtools { margin-left: auto; display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 8px; max-width: 100%; }
.cbtools .pt-bulk { display: contents; }
.cbtools:not(:has(button:not([hidden]))), :host(.ro) .cbtools:not(:has(.pt-bulk)) { display: none; }
.cbtools button.btn { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; gap: 6px; box-sizing: border-box; height: 36px; min-height: 36px; margin: 0; padding: 0 14px; font-size: .8125rem; line-height: 1; white-space: nowrap; text-decoration: none; color: #fff; background: linear-gradient(180deg, #34363b, #101216); border: 1px solid #bfc3ca; border-radius: 999px; }
.cbtools button.btn:hover { filter: brightness(1.18); }
.cbtools button.btn[aria-pressed="true"] { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
.cbtools button.btn[hidden] { display: none; }
@media (forced-colors: active) { .cbtools button.btn { color: ButtonText; background: ButtonFace; border-color: ButtonText; } }
@media (max-width: 819px) { .cbtools { grid-column: 1 / -1; justify-self: end; } .cbtools button.btn { height: 40px; min-height: 40px; padding: 0 12px; } }
/* ---- ドラッグで並べ替え ---- */
  .list { position: relative; }
  .grip { flex: none; align-self: center; display: inline-grid; place-items: center; width: 32px; height: 36px; margin: -7px -2px -7px -8px; padding: 0; background: transparent; border: 0; border-radius: 6px; color: var(--sub); cursor: grab; touch-action: none; -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }
  .grip:hover { color: var(--text); background: var(--accent-soft); }
  .grip:active { cursor: grabbing; }
  .list.selmode .grip, .list.selmode .ggrip { display: none; }
  /* 分類の見出しの持ち手（コンボの持ち手と同じ見た目。見出しの行の左端） */
  .ggrip { flex: none; display: inline-grid; place-items: center; width: 32px; height: 36px; margin: 0 0 0 -4px; padding: 0; background: transparent; border: 0; border-radius: 6px; color: var(--sub); cursor: grab; touch-action: none; -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }
  .ggrip:hover { color: var(--text); background: var(--accent-soft); }
  .ggrip:active { cursor: grabbing; }
  .collsw { display: flex; gap: 8px; flex-wrap: wrap; margin: 14px 0 6px; } .collsw .fchip { font-weight: 700; padding: 8px 16px; } .collnote { margin: 0 0 8px; color: var(--sub); font-size: .85rem; }
  :host(.ro) #cb-addBtn, :host(.ro) #cb-catBtn, :host(.ro) #cb-selBtn, :host(.ro) #cb-actions, :host(.ro) #cb-dndNote, :host(.ro) #cb-edResetBtn, :host(.ro) #cb-restoreBtn, :host(.ro) #cb-commitBtn, :host(.ro) #cb-gorderBtn, :host(.ro) #cb-orderBtn, :host(.ro) #cb-grResetBtn, :host(.ro) .acts, :host(.ro) .grip, :host(.ro) .ggrip, :host(.ro) .ghedit, :host(.ro) .selbox, :host(.ro) textarea.memo, :host(.ro) #cb-uiBox, :host(.ro) #cb-bkBox { display: none !important; }
  :host(.cu) #cb-edResetBtn, :host(.cu) #cb-restoreBtn, :host(.cu) #cb-commitBtn, :host(.cu) #cb-bkBox { display: none !important; }
  .catrow.dragging { opacity: .45; } .catrow.dropb { box-shadow: 0 -3px 0 var(--accent); } .catrow.dropa { box-shadow: 0 3px 0 var(--accent); } .catlist.dnd { user-select: none; -webkit-user-select: none; }
  .ghr.dragging { opacity: .35; outline: 2px dashed var(--accent); outline-offset: -2px; }
  .ghr.ghost { position: fixed; left: 0; top: 0; z-index: 60; margin: 0; pointer-events: none; opacity: .96; background: var(--panel); border: 1px solid var(--accent); border-radius: 10px; box-shadow: 0 14px 34px rgba(0, 0, 0, .55); will-change: transform; }
  .list.gdrag .combo { display: none; }                    /* 見出しをドラッグしている間は、カードを隠して見出しだけにする */
  .ghr.moved { animation: cbmoved 1.2s ease-out; border-radius: 6px; }
  .list.dragging { -webkit-user-select: none; user-select: none; }
  .combo.dragging { opacity: .35; outline: 2px dashed var(--accent); outline-offset: -2px; }
  .combo.ghost { position: fixed; left: 0; top: 0; z-index: 60; margin: 0; overflow: hidden; pointer-events: none; opacity: .96; border-color: var(--accent); box-shadow: 0 14px 34px rgba(0, 0, 0, .55); will-change: transform; }
  .dropmark { position: absolute; z-index: 5; pointer-events: none; background: var(--accent); border-radius: 3px; box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 30%, transparent); }
  .combo.moved { animation: cbmoved 1.2s ease-out; }
  @keyframes cbmoved { 0% { box-shadow: 0 0 0 3px var(--accent); } 100% { box-shadow: 0 0 0 3px transparent; } }
  .dndnote { margin: -4px 0 12px; color: var(--sub); font-size: .75rem; }
  .sr { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  @media (max-width: 819px) { .grip { width: 40px; height: 40px; margin: -9px 0 -9px -10px; } .ggrip { width: 40px; height: 40px; margin: 0 0 0 -6px; } }
  @media (prefers-reduced-motion: reduce) { .combo.moved, .ghr.moved { animation: none; } }

/*POP-START*/
/* ポップ：丸い・ぷっくり・触ると弾む（値は document の --pop-* から引き継ぐ） */
.btn,
.chip,
.fchip,
.tab,
.more,
.rchip,
.empty button,
.kana button,
.updtools button,
dialog .row button,
.bb,
.sclear { border-radius: 999px; box-shadow: 0 3px 0 var(--pop-shadow, rgba(0, 0, 0, .5)); transition: transform .22s var(--pop-ease, ease), box-shadow .22s var(--pop-ease, ease); }
.btn:hover:not(:disabled),
.chip:hover:not(:disabled),
.fchip:hover:not(:disabled),
.tab:hover:not(:disabled),
.more:hover:not(:disabled),
.rchip:hover:not(:disabled),
.empty button:hover:not(:disabled),
.kana button:hover:not(:disabled),
.updtools button:hover:not(:disabled),
dialog .row button:hover:not(:disabled),
.bb:hover:not(:disabled),
.sclear:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 5px 0 var(--pop-shadow, rgba(0, 0, 0, .5)); }
.btn:active:not(:disabled),
.chip:active:not(:disabled),
.fchip:active:not(:disabled),
.tab:active:not(:disabled),
.more:active:not(:disabled),
.rchip:active:not(:disabled),
.empty button:active:not(:disabled),
.kana button:active:not(:disabled),
.updtools button:active:not(:disabled),
dialog .row button:active:not(:disabled),
.bb:active:not(:disabled),
.sclear:active:not(:disabled) { transform: translateY(2px); box-shadow: 0 1px 0 var(--pop-shadow, rgba(0, 0, 0, .5)); }
.combo, .ent, .fr, .notes, .legend, .upd, .empty, .empty-msg { border-radius: 22px; box-shadow: 0 4px 0 var(--pop-shadow, rgba(0, 0, 0, .5)); }
.recipe, .preview, .pal, .mv, .pc, .fact, .fl, .updv, .updv > summary, .gx .gpic { border-radius: 16px; }
.mvbar, .toast { border-radius: 22px; box-shadow: 0 4px 0 var(--pop-shadow, rgba(0, 0, 0, .5)); }
.dlg, dialog { border: 2px solid var(--pop-edge, var(--line)); border-radius: 28px; box-shadow: 0 8px 0 var(--pop-shadow, rgba(0, 0, 0, .5)), 0 30px 60px -10px rgba(0, 0, 0, .55); }
.search, select, .catsel, .filters select, .fld input[type="text"], .fld select, .nfp select { border-radius: 999px; }
.search { padding-left: 16px; }
.pal button { border-radius: 14px; }
.pal button.dshbtn, .pal button.tchbtn, .pal button.hbbtn, .pal button.torbtn, .pal button.kkbtn, .pal button.smvbtn, .pal button.jstbtn, .pal button.hldbtn { border-radius: 999px; }
.fld textarea, textarea.memo, .iodlg textarea, .memo textarea { border-radius: 16px; }
input[type="checkbox"] { border-radius: 8px; }
.bd.n, .bd.w, .bd.g, .ab, .mv .gd, .meta .k, mark { border-radius: 8px; }
.grip, .ggrip { border-radius: 10px; }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; } .btn:hover, .chip:hover, .fchip:hover, .tab:hover, .more:hover, .card:hover { transform: none !important; } }
/*POP-END*/

  /* ---- 2026-10-26：動画つきコンボへのジャンプ・消せる表示・分類の名前変更・分類プルダウンの編集 ---- */
  .vidbar { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 10px; margin: 0 0 12px; padding: 8px 12px; border: 1px solid var(--accent); border-radius: 10px; background: var(--accent-soft); font-size: .8125rem; }
  .vidbar[hidden] { display: none; }
  .vidbar .vt { flex: none; font-weight: 800; color: var(--text); }
  .vidbar .vt b { color: var(--accent); font-variant-numeric: tabular-nums; }
  .vidbar .vlinks { display: flex; flex-wrap: wrap; gap: 6px; flex: 1 1 auto; min-width: 0; }
  .vlink { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; min-height: 36px; padding: 4px 12px; border: 1px solid var(--accent); border-radius: 999px; background: var(--bg); color: var(--text); font: inherit; font-size: .8125rem; font-weight: 700; cursor: pointer; }
  .vlink:hover { background: var(--accent-soft); }
  .vlink:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
  .vlink .vno { flex: none; color: var(--accent); font-variant-numeric: tabular-nums; }
  .vlink .vn { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .vlink .vd { flex: none; color: var(--sub); font-weight: 600; font-variant-numeric: tabular-nums; }
  .vlink .vd:empty, .vlink .vno:empty { display: none; }
  .combo { scroll-margin-top: 84px; }
  .combo.vflash { animation: cbvflash 1.6s ease-out; }
  @keyframes cbvflash { 0% { box-shadow: 0 0 0 4px var(--accent); } 100% { box-shadow: 0 0 0 4px transparent; } }
  @media (prefers-reduced-motion: reduce) { .combo.vflash { animation: none; outline: 3px solid var(--accent); outline-offset: 2px; } }
  .edtagx, .lnk.xbtn { flex: none; width: 24px; height: 24px; padding: 0; display: inline-grid; place-items: center; border: 1px solid var(--line); border-radius: 50%; background: transparent; color: var(--sub); font-size: .8125rem; line-height: 1; cursor: pointer; text-decoration: none; }
  @media (pointer: coarse) { .edtagx, .lnk.xbtn { width: 32px; height: 32px; font-size: .9375rem; } }
  .edtagx { margin-left: -2px; }
  .edtagx:hover, .lnk.xbtn:hover { color: var(--text); border-color: var(--sub); background: var(--accent-soft); }
  .edtagx:focus-visible, .lnk.xbtn:focus-visible, .ghedit:focus-visible, .gtool:focus-visible { outline: 3px solid var(--accent); outline-offset: 1px; }
  .ghedit { flex: none; width: 36px; height: 36px; margin-left: 4px; display: inline-grid; place-items: center; border: 0; border-radius: 8px; background: transparent; color: var(--sub); cursor: pointer; }
  .ghedit:hover { color: var(--text); background: var(--accent-soft); }
  .grpick { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .grpick select { flex: 1 1 auto; min-width: 0; width: auto; }
  .gtool { flex: none; min-width: 40px; min-height: 40px; padding: 0 10px; display: inline-grid; place-items: center; border: 1px solid var(--line); border-radius: 8px; background: var(--panel); color: var(--text); font-size: .9375rem; line-height: 1; cursor: pointer; }
  .gtool:hover:not(:disabled) { border-color: var(--accent); background: var(--accent-soft); }
  .gtool:disabled { opacity: .4; cursor: default; }
  .gtool.wide { min-width: 0; font-size: .8125rem; font-weight: 700; }
  .grnew { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .grnew[hidden], .grnew:not(:has(:not([hidden]))) { display: none; }
  .grnew input { flex: 1 1 auto; min-width: 0; width: auto; }
  .uichk { display: flex; align-items: flex-start; gap: 8px; margin: 0 0 8px; font-size: .8125rem; line-height: 1.6; color: var(--text); cursor: pointer; }
  .uichk input { flex: none; margin-top: .3em; }
  dialog.catdlg { width: min(640px, 94vw); max-height: 92vh; overflow: auto; }
/* UI_Standard01 工程2：書き出し／分類の「閉じる」を右上へ（標準の閉じるボタンと同じ形。閉じる処理は今までの id のまま） */
#cb-ioClose, #cb-catClose { position: absolute; top: 12px; right: 12px; margin: 0 !important; width: 44px; height: 44px; display: grid; place-items: center; padding: 0; border: 2px solid var(--pop-edge, var(--line)); border-radius: 50%; background: var(--panel); color: var(--text); font-size: 1.125rem; line-height: 1; cursor: pointer; }
#cb-ioClose:hover, #cb-catClose:hover { background: var(--head); }
#cb-ioClose:focus-visible, #cb-catClose:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.iodlg h2, .catdlg h2 { padding-right: 56px; }
  .catscope { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 8px; }
  .catnote { margin: 0 0 10px; font-size: .75rem; line-height: 1.7; color: var(--sub); }
  .catnew { display: flex; gap: 6px; align-items: center; margin: 0 0 10px; }
  .catnew input { flex: 1 1 auto; min-width: 0; min-height: 40px; background: var(--bg); color: var(--text); border: 1px solid var(--line); border-radius: 8px; padding: 6px 10px; font-size: .875rem; font-family: var(--font-ui); }
  .catnew .btn { flex: none; min-height: 40px; }
  .cattools { display: flex; margin: 0 0 8px; }
  .cattools .btn:disabled { cursor: not-allowed; }
  .catlist, .catcombos { list-style: none; margin: 0; padding: 0; }
  .catlist { display: flex; flex-direction: column; gap: 6px; margin-bottom: 8px; }
  .catrow { border: 1px solid var(--line); border-radius: 8px; background: var(--pt-neutral-inset-bg,var(--bg)); padding: 6px 8px; }
  .cathd { display: flex; align-items: center; gap: 8px; min-height: 40px; }
  .cathd .catgpick { flex: none; width: 20px; height: 20px; }
  .catnm { font-weight: 800; font-size: .9375rem; color: var(--text); overflow-wrap: anywhere; }
  .catn { margin-right: auto; font-size: .75rem; color: var(--sub); overflow-wrap: anywhere; }
  .catsep { margin: 10px 0 2px; font-size: .8125rem; font-weight: 800; color: var(--sub); }
  .catother { background: transparent; border-style: dashed; }
  .catplus { font-weight: 800; color: var(--accent); border-color: var(--accent); }
  .catcombos { margin: 4px 0 2px; padding-left: 26px; display: flex; flex-direction: column; gap: 2px; }
  .catcombos label { display: flex; align-items: center; gap: 8px; min-height: 36px; font-size: .8125rem; color: var(--text); cursor: pointer; }
  .catcombos input { flex: none; width: 18px; height: 18px; }
  .catcn { min-width: 0; overflow-wrap: anywhere; }
  .catbulk { position: sticky; bottom: -20px; z-index: 2; display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin: 0 -20px; padding: 10px 20px; background: var(--pt-neutral-card-bg,var(--panel)); border-top: 1px solid var(--line); }
  .catbulk .cnt { margin-right: auto; font-weight: 800; font-size: .9375rem; font-variant-numeric: tabular-nums; }
  .catbulk .btn { min-height: 40px; }
  @media (max-width: 600px) { .catbulk .cnt { flex: 1 1 100%; } .catbulk .btn { flex: 1 1 0; } }
  .bklist { list-style: none; margin: 0 0 10px; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .bkrow { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding: 8px 10px; border: 1px solid var(--line); border-radius: 8px; background: var(--pt-neutral-inset-bg,var(--bg)); }
  .bktx { flex: 1 1 220px; min-width: 0; font-size: .8125rem; line-height: 1.5; color: var(--text); }
  .bktx small { display: block; color: var(--sub); font-size: .75rem; overflow-wrap: anywhere; }
  .bkbt { display: flex; gap: 6px; flex: none; }
  .bkbt button { background: var(--panel); color: var(--text); border: 1px solid var(--line); border-radius: 6px; padding: 6px 14px; font-size: .8125rem; cursor: pointer; min-height: 40px; }
  .bkbt button.danger { color: var(--danger); border-color: var(--danger); }
  .grdlg .fld { margin-top: 8px; }
  .frow.grow { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); }
  @media (max-width: 600px) { .frow.grow { grid-template-columns: minmax(0, 1fr); } }
  .pal .pg { border-radius: 16px; }      /* ポップなデザイン：枠の角を丸く */

  /* サイトに公開（管理者用） */
  .fld input[type="password"] { width: 100%; background: var(--bg); color: var(--text); border: 1px solid var(--line); border-radius: 999px; padding: 8px 10px; font: inherit; font-size: 16px; }
  .iodlg .pubbox summary { cursor: pointer; font-size: .8125rem; font-weight: 800; color: var(--text); padding: 2px 0; }
  .iodlg .pubbox details > p, .iodlg .pubbox details > .row, .iodlg .pubbox details > .msg { margin-top: 8px; }
  .iodlg .pubset { margin-top: 14px; }
  .iodlg .pubset summary { font-weight: 700; color: var(--sub); }
  .iodlg .pubset .fld { margin-top: 8px; }

/* UI_High01: combo number, group heading and drag handles. */
@media not (forced-colors:active) {
  .combo .cno {
    background-image:var(--pt-hi-metal,none);
    border-color:var(--pt-hi-edge,var(--line));
    box-shadow:var(--pt-hi-glint,none);
  }
  .ghr:not(.dragging,.ghost,.moved) {
    border-bottom-color:var(--pt-hi-separator,var(--line));
  }
  .ghr:not(.dragging,.ghost,.moved) > .gh:not(:hover,:focus-visible,:active,:disabled) {
    background-image:var(--pt-hi-metal,none);
    box-shadow:var(--pt-hi-inset,none);
  }
  :is(button.grip,button.ggrip):not(:hover,:focus-visible,:active,:disabled) {
    background-image:var(--pt-hi-metal,none);
    box-shadow:var(--pt-hi-inset,none);
  }
}

/* UI_Low01: isolated empty-state paint only. */
@media not (forced-colors:active) {
  :is(div.empty:not(.recipe),.empty-msg) {
    background:var(--pt-low-empty-bg,transparent);
    border-color:var(--pt-low-empty-edge,var(--line));
    color:var(--pt-low-empty-text,var(--sub));
    box-shadow:var(--pt-low-empty-glint,0 4px 0 var(--pop-shadow,rgba(0,0,0,.5)));
  }
}
`;
