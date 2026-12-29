/* PROJECT T 便利ツール：OBS 戦績表示の作成画面（tools-obs01・03・05）。設定はこのブラウザにだけ保存。
   通信は、ログイン中なら登録済みの TEKKEN ID を読むことだけ（入力欄が空のとき）。 */
(function () {
  "use strict";
  const T = window.PTObs, mount = document.getElementById("ptToolsObs");
  if (!T || !mount) return;
  const KEY = "pt-obs-presets-v1", LAST = "pt-obs-last-v1";
  const h = (tag, attrs, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) { if (v == null || v === false) continue; if (k === "text") e.textContent = v; else if (k === "on") for (const [ev, fn] of Object.entries(v)) e.addEventListener(ev, fn); else e.setAttribute(k, v === true ? "" : v); }
    for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(String(c)));
    return e;
  };
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const normId = v => String(v || "").replace(/[\s-]/g, "").slice(0, 40);

  let S = T.parse("?" + (load(LAST, "") || "src=live"));
  let css = "";
  const msg = h("p", { class: "ptt-msg", role: "status" });
  const say = t => { msg.textContent = t; };

  function seg(key, opts, multi) {
    const box = h("div", { class: "ptt-seg", role: "group" });
    const sync = () => box.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(multi ? S[key].includes(b.value) : String(S[key]) === b.value)));
    for (const [v, label] of opts) box.append(h("button", { type: "button", value: v, text: label, on: { click: () => {
      if (multi) { const s = new Set(S[key]); s.has(v) ? s.delete(v) : s.add(v); S[key] = opts.map(o => o[0]).filter(x => s.has(x)); }
      else S[key] = typeof S[key] === "number" ? Number(v) : v;
      sync(); changed();
    } } }));
    box._sync = sync; sync(); return box;
  }
  const sec = (title, note, ...body) => h("div", { class: "ptt-sec" }, h("h3", null, title, note ? h("small", { text: note }) : null), ...body);

  // 1. プレイヤー設定
  const idIn = h("input", { class: "ptt-in", type: "text", inputmode: "latin", autocomplete: "off", spellcheck: "false", placeholder: "例：2nej-JmmR-jqe4", "aria-label": "TEKKEN ID", maxlength: "40" });
  idIn.value = S.id;
  idIn.addEventListener("input", () => { S.id = normId(idIn.value); changed(); });
  const srcSeg = seg("src", [["live", "実際の戦績"], ["demo", "サンプルデータ"]]);
  // 2. プリセット
  const preSel = h("select", { class: "ptt-in", "aria-label": "プリセット" });
  function fillPresets() {
    const p = load(KEY, {}); preSel.replaceChildren(h("option", { value: "", text: "保存済みの設定を選択" }), ...Object.keys(p).sort().map(n => h("option", { value: n, text: n })));
  }
  preSel.addEventListener("change", () => {
    const p = load(KEY, {})[preSel.value]; if (!p) return;
    S = T.parse("?" + p.q); css = p.css || ""; cssIn.value = css; idIn.value = S.id; seaSel.value = S.sea; chSel.value = S.ch; ffSel.value = S.ff; fnIn.value = S.fn; syncFont(); fsIn.value = S.fs; nSel.value = String(S.n); minIn.value=S.minmatch;h2hSel.value=S.h2hr;
    mount.querySelectorAll(".ptt-seg").forEach(b => b._sync && b._sync()); syncChecks(); syncColors(); changed(); say("「" + preSel.value + "」を読み込みました。");
  });
  const savePre = h("button", { type: "button", class: "ptt-btn", text: "名前を付けて保存", on: { click: () => {
    const name = (window.prompt("プリセット名を入力してください（例：ランクマ配信用）", preSel.value || "") || "").trim().slice(0, 40); if (!name) return;
    const p = load(KEY, {}); p[name] = { q: T.build(S), css }; if (Object.keys(p).length > 30) { say("プリセットは最大30件まで保存できます。"); return; }
    say(save(KEY, p) ? "「" + name + "」をこのブラウザに保存しました。" : "設定を保存できませんでした。"); fillPresets(); preSel.value = name;
  } } });
  const delPre = h("button", { type: "button", class: "ptt-btn", text: "選択した設定を削除", on: { click: () => {
    const n = preSel.value; if (!n) return; if (!window.confirm("「" + n + "」を削除しますか？")) return;
    const p = load(KEY, {}); delete p[n]; save(KEY, p); fillPresets(); say("「" + n + "」を削除しました。");
  } } });
  // 5. 範囲
  const fmt = d => d ? d.replace(/-/g, "/").replace(/\/0/g, "/") : "";
  const seaSel = h("select", { class: "ptt-in", "aria-label": "シーズン" },
    h("option", { value: "cur", text: "現在のシーズン（シーズン" + T.seasonNow() + "）" }),
    ...T.SEASONS.map(x => h("option", { value: x[0], text: "シーズン" + x[0] + "（" + fmt(x[1]) + "〜" + fmt(x[2]) + "）" })));
  seaSel.value = S.sea; seaSel.addEventListener("change", () => { S.sea = seaSel.value; changed(); });
  // 6. 表示項目
  const checks = h("div", { class: "ptt-checks" });
  for (const [k, label] of T.ITEMS) {
    const cb = h("input", { type: "checkbox", value: k });
    cb.addEventListener("change", () => { const s = new Set(S.items); cb.checked ? s.add(k) : s.delete(k); S.items = T.ITEMS.map(i => i[0]).filter(x => s.has(x)); if(k.startsWith("x_")){const br=new Set(S.br);cb.checked?br.add(k):br.delete(k);S.br=[...br];} changed(); });
    checks.append(h("label", null, cb, label));
  }
  function syncChecks() { checks.querySelectorAll("input").forEach(cb => { cb.checked = S.items.includes(cb.value); }); }
  syncChecks();
  // 使用キャラクター（自動：直近の試合のキャラ／手動：選んだキャラを固定で表示）
  const chSel = h("select", { class: "ptt-in", "aria-label": "使用キャラクター" },
    h("option", { value: "", text: "自動（直近の試合の使用キャラ）" }),
    ...T.ROWS.slice().sort((x, y) => String(x[1]).localeCompare(String(y[1]), "en")).map(r => h("option", { value: String(r[0]), text: "手動：" + r[1] + "（" + r[3] + "）" })));   // 英語名の a→z 順
  chSel.value = S.ch; chSel.addEventListener("change", () => { S.ch = chSel.value; changed(); });
  // 7. 集計・表示設定
  const nSel = h("select", { class: "ptt-in", "aria-label": "直近の対象試合数" }, ...[5, 10, 15, 20].map(n => h("option", { value: String(n), text: n + " 試合" })));
  nSel.value = String(S.n); nSel.addEventListener("change", () => { S.n = Number(nSel.value); changed(); });
  const minIn=h("input",{class:"ptt-in",type:"number",min:"1",max:"100","aria-label":"最低試合数"}); minIn.value=S.minmatch;
  minIn.addEventListener("change",()=>{S.minmatch=Math.max(1,Math.min(100,parseInt(minIn.value,10)||5));minIn.value=S.minmatch;changed();});
  const h2hSel=h("select",{class:"ptt-in","aria-label":"同一相手の集計範囲"},h("option",{value:"all",text:"全期間（既定）"}),h("option",{value:"selected",text:"選択した集計期間"}));
  h2hSel.value=S.h2hr;h2hSel.addEventListener("change",()=>{S.h2hr=h2hSel.value;changed();});
  // 8. 改行設定
  const chips = h("div", { class: "ptt-chips", "aria-label": "表示項目の改行設定" });
  function blockKeys() {
    const has = k => S.items.includes(k), out = [];
    if (has("name") || has("face")) out.push(["name", has("name") ? "プレイヤー名" : "使用キャラ"]);
    for (const k of ["rank", "power", "pdelta"]) if (has(k)) out.push([k, T.ITEMS.find(i => i[0] === k)[1].replace("本日の鉄拳力増減", "鉄拳力増減")]);
    if (has("wl") || has("rate") || has("games")) for (const r of S.rng) out.push(["r_" + r, T.RANGES.find(x => x[0] === r)[1] + "の戦績"]);
    for (const r of T.RANGES) if (has("c_" + r[0])) out.push(["c_" + r[0], "キャラ別・" + r[1]]);
    for (const k of ["streak", "best", "matchup", "recent", "upd"]) if (has(k)) out.push([k, { streak: "連勝・連敗", best: "最多連勝", matchup: "対キャラ勝率", recent: "対戦履歴", upd: "最終確認時刻" }[k]]);
    for (const [k,label] of T.ITEMS) if(k.startsWith("x_") && has(k)) out.push([k,label]);
    return out;
  }
  function drawChips() {
    const all = blockKeys(), lab = new Map(all), ks = T.orderKeys(all.map(x => x[0]), S.ord), brk = S.f === "wide" || S.f === "text";
    chips.replaceChildren();
    if (!brk) chips.append(h("span", { class: "ptt-note ptt-nl", text: S.f === "tall" ? "縦長レイアウトでは、項目ごとに改行されます。" : "横帯レイアウトでは、すべての項目を1行で表示します。" }));
    const move = (i, d) => { const a = ks.slice(), j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; S.ord = a; changed(); };
    ks.forEach((k, i) => {
      chips.append(h("span", { class: "ptt-cg" },
        h("button", { type: "button", class: "ptt-mv", title: "この項目を前へ", "aria-label": lab.get(k) + "を前へ", text: "◀", disabled: i === 0, on: { click: () => move(i, -1) } }),
        h("span", { class: "ptt-chip", text: lab.get(k) }),
        h("button", { type: "button", class: "ptt-mv", title: "この項目を後ろへ", "aria-label": lab.get(k) + "を後ろへ", text: "▶", disabled: i === ks.length - 1, on: { click: () => move(i, 1) } })));
      if (brk && i < ks.length - 1) {
        const on = S.br.includes(k);
        chips.append(h("button", { type: "button", class: "ptt-brk", "aria-pressed": String(on), title: on ? "この位置の改行を解除" : "この位置で改行", text: on ? "↵" : "・", on: { click: () => {
          const s = new Set(S.br); s.has(k) ? s.delete(k) : s.add(k); S.br = [...s]; changed();
        } } }));
        if (on) chips.append(h("span", { class: "ptt-nl" }));
      }
    });
    if (S.ord.length) chips.append(h("span", { class: "ptt-nl" }), h("button", { type: "button", class: "ptt-btn", text: "並び順をもとに戻す", on: { click: () => { S.ord = []; changed(); } } }));
  }
  // 9. フォント・背景
  const fsIn = h("input", { class: "ptt-in", type: "number", min: "10", max: "60", step: "1", "aria-label": "文字サイズ" }); fsIn.value = S.fs;
  fsIn.addEventListener("change", () => { S.fs = Math.min(60, Math.max(10, parseInt(fsIn.value, 10) || 20)); fsIn.value = S.fs; changed(); });
  const chk = (key, label) => { const cb = h("input", { type: "checkbox" }); cb.checked = S[key]; cb.addEventListener("change", () => { S[key] = cb.checked; changed(); }); return h("label", { class: "ptt-chk" }, cb, label); };
  const ffSel = h("select", { class: "ptt-in", "aria-label": "フォント" }, ...T.FONTS.map(f => h("option", { value: f[0], text: f[1] })));
  const fnIn = h("input", { class: "ptt-in", type: "text", maxlength: "40", spellcheck: "false", "aria-label": "フォント名", placeholder: "例：Rounded M+ 1c" });
  const syncFont = () => { fnIn.hidden = S.ff !== "custom"; };
  ffSel.value = S.ff; fnIn.value = S.fn; syncFont();
  ffSel.addEventListener("change", () => { S.ff = ffSel.value; syncFont(); changed(); });
  fnIn.addEventListener("input", () => { S.fn = T.cleanFont(fnIn.value); changed(); });
  // 色の設定：カラーパレットで自由に選ぶ（空＝標準の色）。よく使う色は、ボタン 1 回で選べる
  const SWATCH = ["#ffffff", "#eef0f2", "#a3a7ad", "#000000", "#ffd27a", "#ffe14d", "#ff8a3d", "#ff4f7b", "#d73737", "#b57bff", "#3478e6", "#5ad1e6", "#7dff8a"];
  const clrSyncs = [];
  const colorRow = ([key, label, def]) => {
    const inp = h("input", { type: "color", class: "ptt-clr", "aria-label": label });
    const state = h("span", { class: "ptt-note" });
    const sync = () => { inp.value = S[key] ? "#" + S[key] : def; state.textContent = S[key] ? "" : "（標準）"; };
    const setC = v => { S[key] = v; sync(); changed(); };
    inp.addEventListener("input", () => setC(inp.value.slice(1).toLowerCase()));
    const sw = h("span", { class: "ptt-sw" }, ...SWATCH.map(c => h("button", { type: "button", class: "ptt-swb", title: c, "aria-label": label + "を" + c + "にする", style: "background:" + c, on: { click: () => setC(c.slice(1)) } })));
    clrSyncs.push(sync); sync();
    return h("div", { class: "ptt-crow" }, h("span", { class: "ptt-clab", text: label }), inp, sw, h("button", { type: "button", class: "ptt-btn", text: "標準に戻す", on: { click: () => setC("") } }), state);
  };
  const boIn = h("input", { type: "range", min: "0", max: "100", step: "5", "aria-label": "背景の透明度" }), boTx = h("span", { class: "ptt-note" });
  const boSync = () => { const v = S.bo === "" ? (S.tr ? 74 : 100) : S.bo; boIn.value = String(v); boTx.textContent = S.bo === "" ? v + "%（標準）" : v + "%"; };
  boIn.addEventListener("input", () => { S.bo = Number(boIn.value); boSync(); changed(); }); boSync();
  const clrAll = h("button", { type: "button", class: "ptt-btn", text: "すべての色を標準に戻す", on: { click: () => { for (const c of T.COLORS) S[c[0]] = ""; S.bo = ""; clrSyncs.forEach(f => f()); boSync(); changed(); } } });
  const syncColors = () => { clrSyncs.forEach(f => f()); boSync(); };
  // 10. カスタムCSS
  const cssIn = h("textarea", { class: "ptt-in ptt-css", spellcheck: "false", "aria-label": "カスタムCSS", placeholder: "例：.nm{ color:#ffd27a; }" });
  cssIn.addEventListener("input", () => { css = cssIn.value.slice(0, 20000); sendCss(); });

  // プレビューと URL
  const frame = h("iframe", { title: "戦績表示プレビュー", loading: "lazy", referrerpolicy: "no-referrer" });
  let realPreview = false;
  const pvNote = h("small", { text: "サンプル表示" });
  const realBtn = h("button", { type: "button", class: "ptt-btn", text: "実際の戦績でプレビュー", on: { click: () => {
    if (realPreview && S.src==="live") { realPreview = false; changed(); say("サンプル表示に切り替えました。"); return; }
    if (!S.id) { say("TEKKEN IDを入力してください。"); idIn.focus(); return; }
    realPreview = true; S.src="live"; srcSeg._sync(); changed(); say("戦績を取得しています。初回は表示まで数分かかる場合があります。");
  } } });
  const sizeNote = h("p", { class: "ptt-note" });
  const pvBox = h("div", { class: "ptt-pv" }, frame);
  const urlIn = h("input", { class: "ptt-in", type: "text", readonly: true, "aria-label": "表示用URL" });
  const copyBtn = h("button", { type: "button", class: "ptt-btn primary", text: "URLをコピー", on: { click: async () => {
    try { await navigator.clipboard.writeText(urlIn.value); say("URLをコピーしました。"); } catch (_) { urlIn.select(); say("URLを選択しました。コピー操作（Ctrl+Cなど）を行ってください。"); }
  } } });
  const openLink = h("a", { class: "ptt-btn", target: "_blank", rel: "noopener noreferrer", text: "新しいタブで開く" });
  const cssCopy = h("button", { type: "button", class: "ptt-btn", text: "CSSをコピー", on: { click: async () => { try { await navigator.clipboard.writeText(css); say("CSSをコピーしました。"); } catch (_) { cssIn.select(); } } } });

  function overlayUrl(preview) {
    const s = Object.assign({}, S, { id: S.id });
    if (preview) s.src = realPreview && S.src==="live" ? "live" : "demo";
    if (!s.id) s.src = "demo";
    return new URL("obs-overlay.html?" + T.build(s), location.href).href;
  }
  // プレビューの大きさ：表示の大きさに合わせる。2 列のときは、右の列が画面に収まるように、必要なら縮小して表示する（スクロールしなくてよいように）
  let size = null;
  function fit() {
    if (!size) return;
    const [w, hh] = size, fh = Math.max(160, hh + 16), col = frame.closest(".ptt-grid > div");
    frame.style.zoom = "1"; frame.style.width = w + "px"; frame.style.height = fh + "px";
    let z = 1;
    if (col && window.matchMedia("(min-width: 981px)").matches) {
      const other = col.offsetHeight - pvBox.offsetHeight;      // プレビューの枠以外の高さ
      z = Math.max(0.4, Math.min(1, (window.innerHeight - 24 - other) / (fh + 2)));
    }
    // Only the embedded PT57 editor: fit the entire overlay to its actual column.
    // Keep the original CSS pixel dimensions and the generated OBS URL unchanged.
    if (document.documentElement.hasAttribute("data-pt57-obs-editor") && pvBox.clientWidth > 0) {
      z = Math.min(z, Math.max(1, pvBox.clientWidth - 2) / w);
    }
    frame.style.zoom = String(z);
    sizeNote.textContent = "推奨サイズ：幅 " + w + " × 高さ " + hh + " px" + (z < 1 ? "（画面に収めるため " + Math.round(z * 100) + "% に縮小して表示しています）" : "");
  }
  function applySize(w, hh) { size = [w, hh]; fit(); }
  window.addEventListener("resize", fit);
  window.addEventListener("message", e => { if (e.source === frame.contentWindow && e.origin === location.origin && e.data && e.data.type === "ptobs-size" && e.data.w > 0 && e.data.h > 0) applySize(Math.min(4000, e.data.w), Math.min(4000, e.data.h)); });
  function sendCss() { try { frame.contentWindow && frame.contentWindow.postMessage({ type: "ptobs-css", css }, location.origin); } catch (_) {} }
  frame.addEventListener("load", () => {
    sendCss();
    setTimeout(() => { try { const el = frame.contentDocument.getElementById("ptObs"); if (el) applySize(Math.ceil(el.offsetWidth) + 8, Math.ceil(el.offsetHeight) + 8); } catch (_) {} }, 400);
  });
  let timer = 0;
  function changed() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const url = overlayUrl(false); urlIn.value = url; openLink.href = url;
      const pv = overlayUrl(true); if (frame.src !== pv) frame.src = pv;
      drawChips(); save(LAST, T.build(S));
      const real = realPreview && !!S.id && S.src==="live"; pvNote.textContent = real ? "実際の戦績" : "サンプル表示"; realBtn.textContent = real ? "サンプル表示に戻す" : "実際の戦績でプレビュー";
      if (!S.id) say("TEKKEN IDが未入力のため、サンプル表示用URLを作成しています。");
    }, 250);
  }

  mount.replaceChildren(h("div", { class: "ptt-grid" },
    h("div", null,
      sec("1. プレイヤー設定", "TEKKEN ID（Polaris ID）", h("div", { class: "ptt-row" }, idIn), h("p", { class: "ptt-note", text: "ゲーム内の「プレイヤー情報」に表示されるTEKKEN IDを入力してください。ハイフンの有無は問いません。" }), h("div", { class: "ptt-row" }, h("span", { class: "ptt-note", text: "表示データ：" }), srcSeg), h("p", { class: "ptt-note", text: "PROJECT Tにログイン済みで、TEKKEN IDを登録している場合は自動入力されます。" })),
      sec("2. プリセット", "このブラウザに保存", h("div", { class: "ptt-row" }, preSel, savePre, delPre)),
      sec("3. レイアウト", null, seg("f", [["wide", "横長"], ["tall", "縦長"], ["bar", "横帯（1行）"], ["text", "テキストのみ"]])),
      sec("4. 表示スタイル", null, h("p", { class: "ptt-note", text: "枠あり（戦績表示に枠と背景がつきます）" }), seg("look", T.LOOKS.filter(x => x[2]).map(x => [x[0], x[1]])), h("p", { class: "ptt-note", text: "枠なし（枠と背景をなくして、文字だけを表示します）" }), seg("look", T.LOOKS.filter(x => !x[2]).map(x => [x[0], x[1]]))),
      sec("5. 集計期間", "複数選択可", seg("rng", T.RANGES.map(r => [r[0], r[0] === "last" ? "直近の試合" : r[1]]), true),
        h("div", { class: "ptt-row" }, h("span", { class: "ptt-note", text: "シーズン：" }), seaSel),
        h("p", { class: "ptt-note", text: "集計対象はランクマッチのみです。シーズン別・全期間の戦績は、2024年3月27日以降の公開対戦記録を基に集計します。取得はシーズン3を先に進め、シーズン2・1を並行して進めます。集計完了までは「集計中（進捗率）」と表示します。登録済みのTEKKEN IDでは、保存済みの戦績を暫定表示し、集計完了後に確定値へ切り替えます（保存済みの戦績がある場合）。本日・直近の試合・表示開始後の戦績は、取得済みの対戦記録を対象とします。" })),
      sec("6. 表示項目", null, checks,
        h("div", { class: "ptt-row" }, h("span", { class: "ptt-note", text: "使用キャラクター（顔の表示）：" }), chSel),
        h("p", { class: "ptt-note", text: "「自動」は直近の試合で使ったキャラを表示します。「手動」を選ぶと、選んだキャラを固定で表示します（「使用キャラの顔」にチェックが入っているとき）。" })),
      sec("7. 集計・表示設定", null, h("div", { class: "ptt-row" }, h("span", { class: "ptt-note", text: "直近の対象試合数" }), nSel, h("span", { class: "ptt-note", text: "日付の切り替え時刻（日本時間）" }), seg("day", [["0", "0時"], ["5", "5時"]])), h("div",{class:"ptt-row"},h("span",{class:"ptt-note",text:"ランキング最低試合数"}),minIn,h("span",{class:"ptt-note",text:"同一相手の集計範囲"}),h2hSel),h("p",{class:"ptt-note",text:"昇降格は直近2試合の同一キャラの段位差のみ。プレイ時間は15分以内の試合間隔の合計（推定）。新項目は取得済みの公開記録のみを使用します。未登録IDは表示開始後の既存定期取得で観測した分のみ。全期間の未確認区間を明示します。"})),
      sec("8. 配置・改行設定", "◀▶で項目の並び順を入れ替え／項目間のボタンで改行を切り替え", chips,
        h("div", { class: "ptt-row" }, h("span", { class: "ptt-note", text: "行の寄せ方：" }), seg("al", [["l", "左寄せ"], ["c", "中央"], ["r", "右寄せ"]]))),
      sec("9. フォント・背景", null, h("div", { class: "ptt-row" }, h("span", { class: "ptt-note", text: "文字サイズ（px）" }), fsIn, h("span", { class: "ptt-note", text: "背景" }), seg("bg", [["dark", "ダーク"], ["light", "ライト"], ["none", "なし"]])),
        h("div", { class: "ptt-row" }, h("span", { class: "ptt-note", text: "フォント" }), ffSel, fnIn),
        h("p", { class: "ptt-note", text: "配信に使用するPCにインストール済みのフォントが適用されます。指定したフォントがない場合は標準フォントで表示されます。" }),
        h("div", { class: "ptt-row" }, chk("tr", "背景を半透明にする"), chk("col", "勝敗を色分けする（勝：青／敗：赤）"))),
      sec("色の設定", "文字・背景などを、カラーパレットから自由に選べます", ...T.COLORS.map(colorRow),
        h("div", { class: "ptt-crow" }, h("span", { class: "ptt-clab", text: "背景の透明度" }), boIn, boTx),
        h("p", { class: "ptt-note", text: "背景の色と透明度は、背景があるスタイル（枠あり）のときに使われます。「勝ちの色」「負けの色」は、「勝敗を色分けする」がオンのときに使われます。縁取りの色は、縁取り文字のスタイルで使われます。" }),
        h("div", { class: "ptt-row" }, clrAll)),
      sec("10. カスタムCSS（上級者向け）", "配信ソフトのブラウザソースにある「カスタムCSS」欄に貼り付けます", cssIn, h("div", { class: "ptt-row" }, cssCopy)),
      sec("表示用URL", null, h("div", { class: "ptt-url" }, urlIn, copyBtn), h("div", { class: "ptt-row" }, openLink), msg,
        h("ol", { class: "ptt-steps" }, h("li", { text: "作成されたURLをコピーします。" }), h("li", { text: "OBSの「ソース」から「＋」→「ブラウザ」を選択します。" }), h("li", { text: "「URL」欄に貼り付け、推奨サイズを「幅」と「高さ」に入力します。" }), h("li", { text: "このページで設定を変更した場合は、OBSのURLも更新してください。" })),
        h("p", { class: "ptt-note", text: "URLにパスワードや認証情報は含まれません。公開対戦記録を基に表示するため、最新の戦績が反映されるまで数分かかる場合があります。" }))
    ),
    h("div", null,
      h("div", { class: "ptt-sec" }, h("h3", null, "プレビュー", pvNote), pvBox, sizeNote, h("div", { class: "ptt-row" }, realBtn, h("button", { type: "button", class: "ptt-btn primary", text: "URLをコピー", on: { click: () => copyBtn.click() } })))
    )));
  // ログインページで登録した TEKKEN ID：入力欄が空のときだけ入れる（二度手間にしない）
  async function fromLogin() {
    if (S.id) return;
    try {
      const res = await fetch("https://api.project-t-god.com/api/v1/me/tekken-id", { credentials: "include", cache: "no-store", headers: { Accept: "application/json" } });
      if (!res.ok) return;
      const j = await res.json(), shown = j && j.registered && typeof j.tekken_id === "string" ? j.tekken_id.trim().slice(0, 40) : "";
      if (!shown || S.id || idIn.value.trim()) return;
      S.id = normId(shown); idIn.value = shown; S.src = "live"; srcSeg._sync(); changed();
      say("登録済みのTEKKEN IDを自動入力しました。");
    } catch (_) {}
  }
  fillPresets(); changed(); fromLogin();
})();
