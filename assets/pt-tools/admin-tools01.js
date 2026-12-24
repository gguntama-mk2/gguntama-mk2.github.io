/* PROJECT T 管理者ページ：便利ツール管理（tools-obs01・03）
   表示の確認と、配信者から届いた URL の読み解きだけを行う。保存・公開の操作はしない。 */
(function () {
  "use strict";
  const sec = document.getElementById("secTools"), T = window.PTObs;
  if (!sec || !T) return;
  const h = (tag, attrs, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) { if (v == null || v === false) continue; if (k === "text") e.textContent = v; else if (k === "on") for (const [ev, fn] of Object.entries(v)) e.addEventListener(ev, fn); else e.setAttribute(k, v === true ? "" : v); }
    for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(String(c)));
    return e;
  };
  const card = (title, desc, ...body) => h("section", { class: "card" }, h("h2", { text: title }), desc ? h("p", { class: "muted", text: desc }) : null, ...body);
  const css = h("style", { text: "#secTools .ptta-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}#secTools input[type=text],#secTools select,#secTools textarea{min-height:36px;max-width:100%;box-sizing:border-box}#secTools textarea{width:100%;min-height:70px;font-family:ui-monospace,Consolas,monospace}#secTools .ptta-pv{border:1px solid #666;border-radius:10px;background:#2e3034;overflow:auto}#secTools .ptta-pv iframe{display:block;width:100%;height:360px;border:0;background:transparent}#secTools table{width:100%;border-collapse:collapse}#secTools td,#secTools th{border-bottom:1px solid #444;padding:4px 6px;text-align:left;vertical-align:top;overflow-wrap:anywhere}#secTools .ptta-warn{color:#ffd27a}#secTools ul{margin:4px 0;padding-left:1.3em}" });

  // 1. ツールの一覧
  const list = card("便利ツールの一覧", "公開ページで見えるツールです。",
    h("table", null, h("thead", null, h("tr", null, h("th", { text: "ツール" }), h("th", { text: "ページ" }), h("th", { text: "データ" }))),
      h("tbody", null, h("tr", null, h("td", { text: "OBS 戦績表示" }),
        h("td", null, h("a", { href: "tools.html#secToolsObs", target: "_blank", rel: "noopener", text: "PC版" }), " / ", h("a", { href: "m-tools.html#secToolsObs", target: "_blank", rel: "noopener", text: "M版" })),
        h("td", { text: "公開の対戦記録。PROJECT T のサーバーがまとめて読み、ID ごとに直近の分を返す（メモリだけで、保存しない）。" })))));

  // 2. 表示の確認
  const idIn = h("input", { type: "text", placeholder: "TEKKEN ID（Polaris ID）", autocomplete: "off", spellcheck: "false", maxlength: "40" });
  const srcSel = h("select", { "aria-label": "数字の出どころ" }, h("option", { value: "demo", text: "見本の数字" }), h("option", { value: "live", text: "その人の戦績" }));
  const fSel = h("select", { "aria-label": "形" }, ...[["wide", "横長"], ["tall", "縦長"], ["bar", "横帯"], ["text", "文字だけ"]].map(o => h("option", { value: o[0], text: o[1] })));
  const frame = h("iframe", { title: "表示の確認", referrerpolicy: "no-referrer" });
  const show = () => {
    const s = T.parse(""); s.id = idIn.value.replace(/[\s-]/g, "").slice(0, 40); s.src = s.id ? srcSel.value : "demo"; s.f = fSel.value;
    frame.src = "obs-overlay.html?" + T.build(s);
  };
  const check = card("表示の確認", "問い合わせがあったときに、その ID で表示がどう見えるかを確かめます。「その人の戦績」を選ぶと、初めての ID はサーバーが直近6時間分を順に読むので、少し時間がかかります。",
    h("div", { class: "ptta-row" }, idIn, srcSel, fSel, h("button", { type: "button", class: "btn", text: "表示する", on: { click: show } })),
    h("div", { class: "ptta-pv" }, frame));

  // 3. 届いた URL の読み解き
  const urlIn = h("textarea", { placeholder: "配信者から届いた OBS 用 URL を貼る", spellcheck: "false" });
  const out = h("div");
  const label = (list, keys) => keys.map(k => (list.find(x => x[0] === k) || [k, k])[1]).join("・") || "（なし）";
  const read = () => {
    out.replaceChildren();
    let u; try { u = new URL(urlIn.value.trim()); } catch (_) { out.append(h("p", { class: "ptta-warn", text: "URL として読めませんでした。" })); return; }
    const ours = (u.hostname === location.hostname) && /\/obs-overlay\.html$/.test(u.pathname);
    const s = T.parse(u.search);
    const rows = [["TEKKEN ID", s.id || "（未入力：見本の数字）"], ["数字の出どころ", s.src === "live" ? "その人の戦績" : "見本の数字"],
      ["形", { wide: "横長", tall: "縦長", bar: "横帯", text: "文字だけ" }[s.f]], ["見た目", { std: "標準", outline: "縁取り文字", mini: "ミニ", big: "大きい数字" }[s.look]],
      ["戦績の範囲", label(T.RANGES, s.rng)], ["表示項目", label(T.ITEMS, s.items)], ["直近の試合数", s.n + " 試合"], ["日の区切り", s.day + " 時"],
      ["シーズン", s.sea === "cur" ? "今のシーズン" : "シーズン" + s.sea], ["フォント", s.ff === "custom" ? (s.fn || "（名前なし：標準）") : (T.FONTS.find(f => f[0] === s.ff) || ["", "標準"])[1]], ["文字サイズ", s.fs + " px"], ["背景", { dark: "暗い", light: "明るい", none: "なし" }[s.bg] + (s.tr ? "・半透明" : "")], ["色分け", s.col ? "する" : "しない"]];
    if (!ours) out.append(h("p", { class: "ptta-warn", text: "PROJECT T の OBS 表示の URL ではないようです（場所：" + u.hostname + u.pathname + "）。" }));
    out.append(h("table", null, h("tbody", null, ...rows.map(r => h("tr", null, h("th", { text: r[0] }), h("td", { text: r[1] }))))));
  };
  const decode = card("届いた URL の読み解き", "配信者から「表示がおかしい」と URL が届いたときに、どの設定になっているかを一覧で見ます。URL はどこにも送りません。",
    urlIn, h("div", { class: "ptta-row" }, h("button", { type: "button", class: "btn", text: "読み解く", on: { click: read } })), out);

  // 4. これから足せる管理機能（サーバーの変更が要るもの）
  const plan = card("これから足せる管理機能", "次の機能はサーバー側の変更が要るため、まだ動きません。",
    h("ul", null, h("li", { text: "ツールごとの公開・非公開の切り替えと、便利ツールページのお知らせ文" }),
      h("li", { text: "サーバーの読み込みの様子（見ている ID の数・今日の読み込み回数）の表示" }),
      h("li", { text: "どれくらい使われているかの数（ID は残さない形）" })));

  sec.replaceChildren(css, list, check, decode, plan);
})();
