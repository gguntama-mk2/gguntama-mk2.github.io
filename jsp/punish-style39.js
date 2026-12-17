const PT_PN_CSS39=`
  :host { display: block; }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  input, select { -webkit-user-select: text; user-select: text; }
  button { font: inherit; color: inherit; }
  button:focus-visible, input:focus-visible, select:focus-visible, summary:focus-visible { outline: 2px solid var(--ok); outline-offset: 2px; }
  .wrappn { max-width: 1100px; margin: 0 auto; }
  .tabs { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 12px; }
  .tab { padding: 8px 16px; border: 1px solid var(--line); border-radius: 99px; background: transparent; color: var(--sub); font-size: .875rem; font-weight: 700; cursor: pointer; }
  .tab:hover { color: var(--text); border-color: var(--sub); }
  .tab[aria-selected="true"] { color: var(--text); border-color: var(--accent); background: var(--accent-soft); }
  .pt { margin: 4px 0 2px; font-size: 1.125rem; line-height: 1.4; }
  .pt small { color: var(--sub); font-size: .8125rem; font-weight: 500; margin-left: 6px; }
  .sub { margin: 0 0 12px; color: var(--sub); font-size: .8125rem; line-height: 1.75; }
  .sub .warn { color: var(--text); }
  .filters { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 16px; margin: 0 0 10px; }
  .fgrp { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
  .lbl { font-size: .8125rem; color: var(--sub); margin-right: 2px; }
  .chip { background: transparent; color: var(--sub); border: 1px solid var(--line); border-radius: 99px; padding: 4px 13px; font-size: .8125rem; cursor: pointer; white-space: nowrap; }
  .chip:hover { border-color: var(--sub); color: var(--text); }
  .chip[aria-pressed="true"] { color: var(--text); border-color: var(--accent); background: var(--accent-soft); font-weight: 700; }
  select, .search { background: var(--panel); color: var(--text); border: 1px solid var(--line); border-radius: 6px; padding: 5px 8px; font: inherit; font-size: .8125rem; }
  .search { border-radius: 8px; padding: 7px 12px; min-width: 14em; }
  .search::placeholder { color: var(--ph, var(--sub)); }
  select { cursor: pointer; max-width: 16em; }
  #pn-sort { max-width: 24em; }
  .stat { margin: 4px 0 10px; color: var(--sub); font-size: .8125rem; min-height: 1.4em; }
  .stat b { color: var(--text); }

  /* ---- 自キャラ：フレームごとの区画 ---- */
  .fr { margin: 0 0 14px; padding: 10px 12px 12px; background: var(--pt-neutral-card-bg,var(--panel)); border: 1px solid var(--line); border-radius: 12px; }
  .fr h3 { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 10px; margin: 0 0 8px; font-size: 1rem; }
  .fr h3 .n { font-size: 1.125rem; font-weight: 800; color: var(--accent); font-variant-numeric: tabular-nums; }
  .fr h3 small, .fr h3 .cnt { color: var(--sub); font-size: .75rem; font-weight: 400; }
  .chips { display: grid; grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr)); gap: 8px; }
  .fr .chips { align-items: start; }   /* 自キャラの表：カードは中身の高さのまま並べ、全部の枠の高さは下の --pch（いちばん高いカード）にそろえる */
  .fr .pc { box-sizing: border-box; min-height: var(--pch, 0px); }
  .pc { min-width: 0; padding: 7px 10px 8px; background: var(--panel2, var(--bg)); border: 1px solid var(--line); border-radius: 10px; }
  .pc.cd { border-style: dashed; }
  .pc .l1 { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; }
  .pc .cmd { font-size: .9375rem; font-weight: 800; letter-spacing: .02em; overflow-wrap: anywhere; }
  .pc.uk .cmd { font-weight: 700; }
  .pc .fr1 { color: var(--sub); font-size: .6875rem; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .pc .nm { display: block; margin: 1px 0 4px; color: var(--sub); font-size: .6875rem; line-height: 1.4; overflow-wrap: anywhere; min-height: 1.4em; }
  .pc .l3 { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; font-size: .75rem; }
  .pc .dm { font-weight: 700; font-variant-numeric: tabular-nums; }
  .bd { padding: 0 7px; border-radius: 99px; border: 1px solid var(--accent); color: var(--accent); font-size: .6875rem; font-weight: 700; line-height: 1.6; white-space: nowrap; }
  .bd.h { border-color: var(--line); color: var(--sub); font-weight: 500; max-width: 9em; overflow: hidden; text-overflow: ellipsis; }
  .bd.c { border-color: var(--sub); color: var(--text); font-weight: 700; }
  .bd.n { border-color: var(--line); color: var(--sub); font-weight: 500; white-space: normal; max-width: 100%; border-radius: 8px; line-height: 1.5; }
  /* タグ：ヒート発動技＝緑／ヒートスマッシュ＝技チェックシートと同じ赤／壁やられ(強)(中)＝文字色の枠／ギミック＝壁オレンジ・床青緑（ギミックはステージ一覧・技チェックシートと同じ色） */
  .bd.he { border-color: var(--kd-he, #10b981); background: color-mix(in srgb, var(--kd-he, #10b981) 28%, transparent); color: var(--text); }
  .bd.hs { border-color: var(--kd-hs, #ec4d63); background: color-mix(in srgb, var(--kd-hs, #ec4d63) 28%, transparent); color: var(--text); }
  .pc.he { border-left: 3px solid var(--kd-he, #10b981); }
  .pc.hs { border-left: 3px solid var(--kd-hs, #ec4d63); }
  .pc .l4 { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; margin-top: 4px; font-size: .75rem; }
  .bd.w, .bd.g { white-space: normal; max-width: 100%; border-radius: 8px; line-height: 1.5; }
  .bd.w { border-color: var(--sub); color: var(--text); }
  .bd.w.s { border-color: var(--text); background: color-mix(in srgb, var(--text) 16%, transparent); font-weight: 800; }
  .bd.g { border-color: #c2410c; background: #c2410c; color: #fff; }
  .bd.g.f { border-color: #0b7285; background: #0b7285; }
  .bd small { margin-left: 3px; font-size: .625rem; font-weight: 500; opacity: .9; }
  .at { display: flex; flex-wrap: wrap; gap: 3px; margin: 0 0 4px; }
  .ab { display: inline-block; padding: 0 6px; border-radius: 4px; font-size: .6875rem; font-weight: 800; line-height: 1.6; white-space: nowrap; }
  .ab.h { background: #d64545; color: #fff; }
  .ab.m { background: #f2c200; color: #2a2000; }
  .ab.sm { background: #8cc63f; color: #1a2600; }
  .ab.sl { background: #4fc3f7; color: #06293a; }
  .ab.l { background: #2f6fdb; color: #fff; }
  .ab.o { background: transparent; border: 1px solid var(--line); color: var(--sub); font-weight: 600; line-height: 1.45; }
  .lg { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 12px; margin: 0 0 12px; color: var(--sub); font-size: .75rem; }
  .lg .lgi { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 4px; }
  .lg .lgi .bd { cursor: default; }
  .pc.jp { cursor: pointer; border-color: var(--accent); border-style: solid; }   /* ジャンプリンクの枠は、条件付きの技（.cd＝点線）でも通常の実線 */
  .pc.jp:hover { background: var(--accent-soft); }
  .pc.jp:focus-visible { outline: 2px solid var(--ok); outline-offset: 2px; }
  .bd.j { background: var(--accent-soft); font-weight: 800; }
  .more { margin: 8px 0 0; padding: 5px 14px; border: 1px solid var(--line); border-radius: 99px; background: transparent; color: var(--accent); font-size: .8125rem; font-weight: 700; cursor: pointer; }
  .more:hover { border-color: var(--accent); }
  .none { margin: 0; color: var(--sub); font-size: .8125rem; }

  /* ---- 相手の技から調べる ---- */
  .gh { display: flex; align-items: baseline; gap: 10px; margin: 18px 0 8px; padding-bottom: 4px; border-bottom: 1px solid var(--line); font-size: 1rem; }
  .gh .n { font-size: 1.125rem; font-weight: 800; color: var(--accent); font-variant-numeric: tabular-nums; }
  .gh .cnt { color: var(--sub); font-size: .75rem; font-weight: 400; }
  .mv { display: grid; grid-template-columns: minmax(0, 17rem) minmax(0, 1fr); gap: 8px 14px; align-items: start; margin: 0 0 8px; padding: 9px 12px; background: var(--pt-neutral-card-bg,var(--panel)); border: 1px solid var(--line); border-radius: 12px; }
  .mv.done { opacity: .62; }
  .mv h3 { margin: 0; font-size: .9375rem; line-height: 1.4; overflow-wrap: anywhere; }
  .mv .mm { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin: 3px 0 0; font-size: .8125rem; }
  .mv .mm .cmd { font-weight: 800; overflow-wrap: anywhere; }
  .mv .gd { padding: 0 8px; border-radius: 4px; background: var(--accent-soft); color: var(--text); font-weight: 800; font-size: .75rem; }
  .mv .hh { color: var(--sub); font-size: .75rem; }
  .mv .chips { grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr)); }
  .mv .bst { min-width: 0; }
  .mv .bg + .bg { margin-top: 8px; }
  .mv .rg { margin: 0 0 4px; }
  /* 立ち状態（「s」が付かない技のあと）／しゃがみ状態（「s」が付く技のあと＝強制しゃがみ）の色分け */
  .bd.sS { border-color: var(--kd-st, #5b8def); background: color-mix(in srgb, var(--kd-st, #5b8def) 28%, transparent); color: var(--text); font-weight: 700; }
  .bd.sC { border-color: var(--kd-cr, #ff6ec7); background: color-mix(in srgb, var(--kd-cr, #ff6ec7) 28%, transparent); color: var(--text); font-weight: 700; }
  .mv.sS, .fr.sS { border-left: 4px solid var(--kd-st, #5b8def); }
  .mv.sC, .fr.sC { border-left: 4px solid var(--kd-cr, #ff6ec7); }
  .mv .bg.sS { padding-left: 8px; border-left: 3px solid var(--kd-st, #5b8def); }
  .mv .bg.sC { padding-left: 8px; border-left: 3px solid var(--kd-cr, #ff6ec7); }
  .chip[data-stance="stand"][aria-pressed="true"] { border-color: var(--kd-st, #5b8def); background: color-mix(in srgb, var(--kd-st, #5b8def) 28%, transparent); }
  .chip[data-stance="crouch"][aria-pressed="true"] { border-color: var(--kd-cr, #ff6ec7); background: color-mix(in srgb, var(--kd-cr, #ff6ec7) 28%, transparent); }
  .chk { display: inline-flex; align-items: center; gap: 6px; margin: 6px 0 0; color: var(--sub); font-size: .75rem; cursor: pointer; }
  .chk input { width: 16px; height: 16px; accent-color: var(--accent); }
  .empty { margin: 24px 0; padding: 22px 16px; text-align: center; border: 1px dashed var(--line); border-radius: 12px; color: var(--sub); }


  @media (max-width: 819px) {
    .tab { min-height: 40px; }
    .chip { min-height: 36px; }
    select, .search { min-height: 40px; font-size: .9375rem; max-width: none; }
    .search { font-size: 16px; min-width: 0; width: 100%; }
    .filters { display: grid; grid-template-columns: 1fr; gap: 8px; }
    .fgrp select { width: 100%; }
    .chips { grid-template-columns: repeat(auto-fill, minmax(min(100%, 9.25rem), 1fr)); }
    .pc .bd.h { max-width:100%; min-width:0; white-space:normal; overflow-wrap:anywhere; border-radius:8px; }
    .mv { grid-template-columns: 1fr; }
  }






















































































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
.pal button.dshbtn, .pal button.tchbtn, .pal button.hbbtn, .pal button.torbtn, .pal button.kkbtn { border-radius: 999px; }
.fld textarea, textarea.memo, .iodlg textarea, .memo textarea { border-radius: 16px; }
input[type="checkbox"] { border-radius: 8px; }
.bd.n, .bd.w, .bd.g, .ab, .mv .gd, .meta .k, mark { border-radius: 8px; }
.grip, .ggrip { border-radius: 10px; }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; } .btn:hover, .chip:hover, .fchip:hover, .tab:hover, .more:hover, .card:hover { transform: none !important; } }
/*POP-END*/

/* Punish_Check01: native checkbox in the isolated punish-list component. */
@media not (forced-colors:active) {
  .chk input[type="checkbox"][data-chk]:not(:disabled,[aria-disabled="true"]) {
    accent-color:#c9ccd0;
    color-scheme:dark;
  }
  /* Tag_UI01: leave existing move type colors unchanged. */
  .mv .bd {box-shadow:inset 0 1px 0 #ffffff28,inset 0 -1px 0 #0003;}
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

/* Compact02 M-only: uniform fixed-size move cards; long tags remain scrollable. */
.fr{margin:0 0 8px;padding:6px 7px 8px;border-radius:10px}
.fr h3{margin:0 0 5px;gap:4px 7px}
.fr .chips,.mv .chips{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;align-items:start}
.fr .pc,.mv .pc{box-sizing:border-box;min-height:132px!important;height:132px!important;max-height:132px!important;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;padding:6px;border-radius:8px;display:flex;flex-direction:column;gap:2px;background:var(--pt-neutral-inset-bg,var(--panel2,var(--bg)))}
.pc>*{flex:none;min-width:0}
.pc .l1{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:start;gap:3px;min-height:20px}
.pc .cmd{font-size:.8rem;line-height:1.2;overflow-wrap:anywhere}
.pc .fr1{font-size:.63rem;white-space:normal;text-align:right;max-width:5em}
.pc .nm{font-size:.69rem;line-height:1.25;min-height:0;margin:0;overflow-wrap:anywhere}
.pc .at,.pc .l3,.pc .l4{gap:2px 3px;margin:0;flex-wrap:wrap;align-items:center;line-height:1.2}
.pc :is(.bd,.ab){max-width:100%;min-width:0;white-space:normal;overflow-wrap:anywhere;font-size:.63rem;padding:1px 4px}
.pc .dm{font-size:.74rem}
@media(max-width:319px){.fr .chips,.mv .chips{grid-template-columns:minmax(0,1fr)}}

/* Compact03: no nested scrolling in a move card. Full content is available in a modal detail. */
.fr .pc.pn-compact,.mv .pc.pn-compact{height:152px!important;min-height:152px!important;max-height:152px!important;overflow:hidden!important;overscroll-behavior:auto!important;touch-action:pan-y;display:grid;grid-template-rows:minmax(0,1fr) 44px;gap:3px;padding:5px}
.pn-summary{min-height:0;min-width:0;overflow:hidden;touch-action:pan-y;display:flex;flex-direction:column;gap:2px}
.pn-summary>*{flex:none;min-width:0}
.pn-actions{display:flex;gap:3px;align-items:stretch;touch-action:pan-y}
.pn-action{box-sizing:border-box;min-width:0;min-height:44px;flex:1;white-space:normal;overflow-wrap:anywhere;line-height:1.1;font-size:.69rem;font-weight:700;padding:3px 2px;border:1px solid var(--line);border-radius:6px;background:var(--pt-neutral-card-bg,var(--panel));color:var(--text);touch-action:pan-y;cursor:pointer}
.pn-action[hidden]{display:none!important}
.pn-combo{border-color:var(--accent);color:var(--text);background:var(--accent-soft,var(--panel2))}
.pn-has-combo{border-color:var(--accent)}
.pn-detail{box-sizing:border-box;width:min(92vw,420px);max-height:80dvh;overflow:auto;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--text)}
.pn-detail::backdrop{background:#0009}
.pn-detail .pn-summary{overflow:visible;gap:5px}
.pn-detail .pn-summary .l1{display:flex;justify-content:space-between;gap:6px}
.pn-detail .pn-summary .nm{overflow-wrap:anywhere;color:var(--sub)}
.pn-detail>.pn-action{display:block;width:100%;margin-top:12px}

/* Compact04: PC-equivalent accent frame; the separate detail control remains. */
/* Compact06: the mobile metallic skin deliberately neutralizes --accent on the host. Use the existing inherited navigation theme token for semantic link frames only. */
#pn-body .pc.pn-compact.jp.pn-has-combo{border-color:var(--pt-m-jump-accent,var(--accent))!important;border-style:solid!important;box-shadow:inset 0 0 0 1px var(--pt-m-jump-accent,var(--accent))!important;cursor:pointer}
@media(forced-colors:active){#pn-body .pc.pn-compact.jp.pn-has-combo{border-color:LinkText!important;box-shadow:none!important}}
.pc.pn-compact.pn-has-combo .pn-summary:focus-visible{outline:2px solid var(--pt-m-jump-accent,var(--accent));outline-offset:-2px;border-radius:4px}
.pc.pn-compact.pn-has-combo .pn-summary{cursor:pointer;touch-action:pan-y}
.pn-preview-note{font-size:.75rem;line-height:1.4;color:var(--sub);margin:5px 0 7px}
`;
