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

  // 1. プレイヤー
  const idIn = h("input", { class: "ptt-in", type: "text", inputmode: "latin", autocomplete: "off", spellcheck: "false", placeholder: "例：2nej-JmmR-jqe4", "aria-label": "TEKKEN ID", maxlength: "40" });
  idIn.value = S.id;
  idIn.addEventListener("input", () => { S.id = normId(idIn.value); changed(); });
  const srcSeg = seg("src", [["live", "あなたの戦績"], ["demo", "見本の数字"]]);
  // 2. プリセット
  const preSel = h("select", { class: "ptt-in", "aria-label": "プリセット" });
  function fillPresets() {
    const p = load(KEY, {}); preSel.replaceChildren(h("option", { value: "", text: "（保存した設定を選ぶ）" }), ...Object.keys(p).sort().map(n => h("option", { value: n, text: n })));
  }
  preSel.addEventListener("change", () => {
    const p = load(KEY, {})[preSel.value]; if (!p) return;
    S = T.parse("?" + p.q); css = p.css || ""; cssIn.value = css; idIn.value = S.id; seaSel.value = S.sea; ffSel.value = S.ff; fnIn.value = S.fn; syncFont(); fsIn.value = S.fs; nSel.value = String(S.n);
    mount.querySelectorAll(".ptt-seg").forEach(b => b._sync && b._sync()); syncChecks(); changed(); say("「" + preSel.value + "」を読み込みました。");
  });
  const savePre = h("button", { type: "button", class: "ptt-btn", text: "名前を付けて保存", on: { click: () => {
    const name = (window.prompt("設定の名前（例：ランクマ配信用）", preSel.value || "") || "").trim().slice(0, 40); if (!name) return;
    const p = load(KEY, {}); p[name] = { q: T.build(S), css }; if (Object.keys(p).length > 30) { say("保存できるのは30件までです。"); return; }
    say(save(KEY, p) ? "「" + name + "」を保存しました（このブラウザだけ）。" : "保存できませんでした。"); fillPresets(); preSel.value = name;
  } } });
  const delPre = h("button", { type: "button", class: "ptt-btn", text: "選んだ設定を削除", on: { click: () => {
    const n = preSel.value; if (!n) return; if (!window.confirm("「" + n + "」を削除しますか。")) return;
    const p = load(KEY, {}); delete p[n]; save(KEY, p); fillPresets(); say("「" + n + "」を削除しました。");
  } } });
  // 5. 範囲
  const fmt = d => d ? d.replace(/-/g, "/").replace(/\/0/g, "/") : "";
  const seaSel = h("select", { class: "ptt-in", "aria-label": "シーズン" },
    h("option", { value: "cur", text: "今のシーズン（今はシーズン" + T.seasonNow() + "）" }),
    ...T.SEASONS.map(x => h("option", { value: x[0], text: "シーズン" + x[0] + "（" + fmt(x[1]) + "〜" + fmt(x[2]) + "）" })));
  seaSel.value = S.sea; seaSel.addEventListener("change", () => { S.sea = seaSel.value; changed(); });
  // 6. 表示項目
  const checks = h("div", { class: "ptt-checks" });
  for (const [k, label] of T.ITEMS) {
    const cb = h("input", { type: "checkbox", value: k });
    cb.addEventListener("change", () => { const s = new Set(S.items); cb.checked ? s.add(k) : s.delete(k); S.items = T.ITEMS.map(i => i[0]).filter(x => s.has(x)); changed(); });
    checks.append(h("label", null, cb, label));
  }
  function syncChecks() { checks.querySelectorAll("input").forEach(cb => { cb.checked = S.items.includes(cb.value); }); }
  syncChecks();
  // 7. 細かい設定
  const nSel = h("select", { class: "ptt-in", "aria-label": "直近の試合数" }, ...[5, 10, 15, 20].map(n => h("option", { value: String(n), text: n + " 試合" })));
  nSel.value = String(S.n); nSel.addEventListener("change", () => { S.n = Number(nSel.value); changed(); });
  // 8. 行の分け方
  const chips = h("div", { class: "ptt-chips", "aria-label": "表示の並びと改行" });
  function blockKeys() {
    const has = k => S.items.includes(k), out = [];
    if (has("name") || has("face")) out.push(["name", has("name") ? "名前" : "顔"]);
    for (const k of ["rank", "power", "pdelta"]) if (has(k)) out.push([k, T.ITEMS.find(i => i[0] === k)[1].replace("鉄拳力の今日の増減", "今日の増減")]);
    if (has("wl") || has("rate") || has("games")) for (const r of S.rng) out.push(["r_" + r, T.RANGES.find(x => x[0] === r)[1] + "の戦績"]);
    for (const k of ["streak", "best", "matchup", "recent", "upd"]) if (has(k)) out.push([k, { streak: "連勝・連敗", best: "最大連勝", matchup: "相性", recent: "直近の試合", upd: "更新時刻" }[k]]);
    return out;
  }
  function drawChips() {
    const keys = blockKeys(); chips.replaceChildren();
    if (S.f === "tall" || S.f === "bar") { chips.append(h("span", { class: "ptt-note", text: S.f === "tall" ? "縦長は1項目ずつ改行します。" : "横帯は1行で表示します。" })); return; }
    keys.forEach(([k, label], i) => {
      chips.append(h("span", { class: "ptt-chip", text: label }));
      if (i < keys.length - 1) {
        const on = S.br.includes(k);
        chips.append(h("button", { type: "button", class: "ptt-brk", "aria-pressed": String(on), title: on ? "ここで改行中（押すと戻す）" : "ここで改行する", text: on ? "↵" : "・", on: { click: () => {
          const s = new Set(S.br); s.has(k) ? s.delete(k) : s.add(k); S.br = [...s]; changed();
        } } }));
        if (on) chips.append(h("span", { class: "ptt-nl" }));
      }
    });
  }
  // 9. 文字と背景
  const fsIn = h("input", { class: "ptt-in", type: "number", min: "10", max: "60", step: "1", "aria-label": "文字サイズ" }); fsIn.value = S.fs;
  fsIn.addEventListener("change", () => { S.fs = Math.min(60, Math.max(10, parseInt(fsIn.value, 10) || 20)); fsIn.value = S.fs; changed(); });
  const chk = (key, label) => { const cb = h("input", { type: "checkbox" }); cb.checked = S[key]; cb.addEventListener("change", () => { S[key] = cb.checked; changed(); }); return h("label", { class: "ptt-chk" }, cb, label); };
  const ffSel = h("select", { class: "ptt-in", "aria-label": "フォント" }, ...T.FONTS.map(f => h("option", { value: f[0], text: f[1] })));
  const fnIn = h("input", { class: "ptt-in", type: "text", maxlength: "40", spellcheck: "false", "aria-label": "フォント名", placeholder: "例：Rounded M+ 1c" });
  const syncFont = () => { fnIn.hidden = S.ff !== "custom"; };
  ffSel.value = S.ff; fnIn.value = S.fn; syncFont();
  ffSel.addEventListener("change", () => { S.ff = ffSel.value; syncFont(); changed(); });
  fnIn.addEventListener("input", () => { S.fn = T.cleanFont(fnIn.value); changed(); });
  // 10. カスタム CSS
  const cssIn = h("textarea", { class: "ptt-in ptt-css", spellcheck: "false", "aria-label": "カスタム CSS", placeholder: "例：.nm{ color:#ffd27a; }" });
  cssIn.addEventListener("input", () => { css = cssIn.value.slice(0, 20000); sendCss(); });

  // プレビューと URL
  const frame = h("iframe", { title: "表示のプレビュー", loading: "lazy", referrerpolicy: "no-referrer" });
  let realPreview = false;
  const pvNote = h("small", { text: "数字は見本です" });
  const realBtn = h("button", { type: "button", class: "ptt-btn", text: "あなたの戦績で確かめる", on: { click: () => {
    if (realPreview) { realPreview = false; changed(); say("プレビューを見本の数字に戻しました。"); return; }
    if (!S.id) { say("先に TEKKEN ID を入れてください。"); idIn.focus(); return; }
    realPreview = true; changed(); say("あなたの戦績を読み込んでいます。初めての ID は、表示まで2〜3分かかります。");
  } } });
  const sizeNote = h("p", { class: "ptt-note" });
  const urlIn = h("input", { class: "ptt-in", type: "text", readonly: true, "aria-label": "OBS 用 URL" });
  const copyBtn = h("button", { type: "button", class: "ptt-btn primary", text: "コピー", on: { click: async () => {
    try { await navigator.clipboard.writeText(urlIn.value); say("URL をコピーしました。"); } catch (_) { urlIn.select(); say("URL を選びました。Ctrl＋C でコピーしてください。"); }
  } } });
  const openLink = h("a", { class: "ptt-btn", target: "_blank", rel: "noopener noreferrer", text: "新しいタブで開く" });
  const cssCopy = h("button", { type: "button", class: "ptt-btn", text: "CSS をコピー", on: { click: async () => { try { await navigator.clipboard.writeText(css); say("CSS をコピーしました。"); } catch (_) { cssIn.select(); } } } });

  function overlayUrl(preview) {
    const s = Object.assign({}, S, { id: S.id });
    if (preview) s.src = realPreview ? "live" : "demo";
    if (!s.id) s.src = "demo";
    return new URL("obs-overlay.html?" + T.build(s), location.href).href;
  }
  function sendCss() { try { frame.contentWindow && frame.contentWindow.postMessage({ type: "ptobs-css", css }, location.origin); } catch (_) {} }
  frame.addEventListener("load", () => {
    sendCss();
    setTimeout(() => { try { const el = frame.contentDocument.getElementById("ptObs"); if (el) { const w = Math.ceil(el.offsetWidth) + 8, hh = Math.ceil(el.offsetHeight) + 8; sizeNote.textContent = "OBS のソースに入れる大きさの目安：幅 " + w + " × 高さ " + hh; frame.style.width = w + "px"; frame.style.height = Math.max(160, hh + 16) + "px"; } } catch (_) {} }, 400);
  });
  let timer = 0;
  function changed() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const url = overlayUrl(false); urlIn.value = url; openLink.href = url;
      const pv = overlayUrl(true); if (frame.src !== pv) frame.src = pv;
      drawChips(); save(LAST, T.build(S));
      const real = realPreview && !!S.id; pvNote.textContent = real ? "あなたの戦績です" : "数字は見本です"; realBtn.textContent = real ? "見本の数字に戻す" : "あなたの戦績で確かめる";
      if (!S.id) say("TEKKEN ID を入れると、あなたの戦績の URL になります（今は見本の数字です）。");
    }, 250);
  }

  mount.replaceChildren(h("div", { class: "ptt-grid" },
    h("div", null,
      sec("1. プレイヤー", "TEKKEN ID（Polaris ID）", h("div", { class: "ptt-row" }, idIn), h("p", { class: "ptt-note", text: "ゲーム内の「プレイヤー情報」に出る ID です。ハイフンはあってもなくても大丈夫です。" }), h("div", { class: "ptt-row" }, h("span", { class: "ptt-note", text: "数字の出どころ：" }), srcSeg), h("p", { class: "ptt-note", text: "PROJECT T にログインして TEKKEN ID を登録していれば、ここに自動で入ります。" })),
      sec("2. プリセット", "このブラウザに保存", h("div", { class: "ptt-row" }, preSel, savePre, delPre)),
      sec("3. 形", null, seg("f", [["wide", "横長"], ["tall", "縦長"], ["bar", "横帯（1行）"], ["text", "文字だけ"]])),
      sec("4. 見た目", null, seg("look", [["std", "標準"], ["outline", "縁取り文字"], ["mini", "ミニ"], ["big", "大きい数字"]])),
      sec("5. 戦績の範囲", "複数選べます", seg("rng", T.RANGES.map(r => [r[0], r[0] === "last" ? "直近N戦" : r[1]]), true),
        h("div", { class: "ptt-row" }, h("span", { class: "ptt-note", text: "シーズン：" }), seaSel),
        h("p", { class: "ptt-note", text: "数えるのはランクマッチだけです。シーズンと全期間は、公開されている対戦記録の最初（2024年3月27日）から数えます。数え終わるまでは「集計中」と出ます（サーバーに登録した TEKKEN ID は、登録後の分だけ先に出て「登録後・集計中」と付きます）。" })),
      sec("6. 表示項目", null, checks),
      sec("7. 細かい設定", null, h("div", { class: "ptt-row" }, h("span", { class: "ptt-note", text: "直近の試合数" }), nSel, h("span", { class: "ptt-note", text: "日の区切り" }), seg("day", [["0", "0時"], ["5", "5時"]]))),
      sec("8. 行の分け方", "印を押すと、そこで次の行へ", chips),
      sec("9. 文字と背景", null, h("div", { class: "ptt-row" }, h("span", { class: "ptt-note", text: "文字サイズ（px）" }), fsIn, h("span", { class: "ptt-note", text: "背景" }), seg("bg", [["dark", "暗い"], ["light", "明るい"], ["none", "なし"]])),
        h("div", { class: "ptt-row" }, h("span", { class: "ptt-note", text: "フォント" }), ffSel, fnIn),
        h("p", { class: "ptt-note", text: "配信する PC に入っているフォントで表示されます。入っていないときは標準のフォントになります。" }),
        h("div", { class: "ptt-row" }, chk("tr", "背景を半透明にする"), chk("col", "勝ち＝青・負け＝赤で色分けする"))),
      sec("10. 上級者向け：見た目の書き換え（カスタム CSS）", "OBS のソースの「カスタム CSS」に貼ります", cssIn, h("div", { class: "ptt-row" }, cssCopy))
    ),
    h("div", null,
      h("div", { class: "ptt-sec" }, h("h3", null, "見え方（プレビュー）", pvNote), h("div", { class: "ptt-pv" }, frame), sizeNote, h("div", { class: "ptt-row" }, realBtn)),
      sec("OBS 用 URL", null, h("div", { class: "ptt-url" }, urlIn, copyBtn), h("div", { class: "ptt-row" }, openLink), msg,
        h("ol", { class: "ptt-steps" }, h("li", { text: "上の URL をコピーします。" }), h("li", { text: "OBS の「ソース」で「＋」→「ブラウザ」を選びます。" }), h("li", { text: "URL 欄に貼り、幅と高さに上の目安を入れます。" }), h("li", { text: "設定を変えたら、URL を貼り直します。" })),
        h("p", { class: "ptt-note", text: "URL に合言葉や鍵は入りません。戦績は公開されている対戦記録から数え、数分遅れることがあります。" }))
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
      say("ログイン中の TEKKEN ID を入れました。");
    } catch (_) {}
  }
  fillPresets(); changed(); fromLogin();
})();
