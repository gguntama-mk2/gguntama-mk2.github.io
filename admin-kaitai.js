/* PROJECT T 管理者ページ：解体新書（キャラクターの攻略を文章・画像・動画で伝える読み物）の管理と編集。
   - 一覧（下書き・公開中・並べ替え・複製・削除）、記事の設定（キャラクター・要約・タグ・表紙）、本文のエディター（admin-kaitai-editor.js）
   - 保存先はサーバー（/api/v1/admin/kaitai/…）。管理者のログイン・Origin・CSRF・監査ログ・本文の無害化は、すべてサーバー側
   - 公開すると、公開サイトの「解体新書」ページ（kaitai.html）に出る。上部のリンクは作っていない（URL を知っている人だけが開ける）
   - 編集機能は、この管理者ページの中だけにある（公開サイトには置かない） */
(function () {
  "use strict";
  var Core = window.PTKaitaiCore, API = Core.API;
  var ctx, root, view = {}, items = [], images = [], limits = {};
  var cur = null;          // 編集中の記事 { id, rev, ... }
  var editor = null, mounted = false, dirtyFlag = false, autoTimer = 0, listFilter = { st: "", ch: "", q: "" };
  var DRAFT_KEY = "pt-kaitai-draft-v1:";

  function h(tag, attrs) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k]; if (v == null || v === false) return;
      if (k === "text") e.textContent = v; else if (k === "class") e.className = v;
      else if (k === "on") Object.keys(v).forEach(function (ev) { e.addEventListener(ev, v[ev]); });
      else e.setAttribute(k, v === true ? "" : v);
    });
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c == null) continue; e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); }
    return e;
  }
  function fmt(ts) { if (!ts) return "—"; try { return new Date(ts * 1000).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", hour12: false, month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }); } catch (_) { return String(ts); } }
  function chName(id) { if (!id) return "全般"; var c = (ctx.characters() || []).filter(function (x) { return x.id === id; })[0]; return c ? (c.name || c.jp || id) : id; }

  async function request(path, init) {
    init = init || {};
    var headers = Object.assign({}, init.headers || {});
    var write = init.method === "POST";
    if (write) { headers["X-CSRF-Token"] = ctx.csrf(); if (typeof init.body === "string") headers["Content-Type"] = "application/json"; }
    var res = await fetch(API + path, Object.assign({ credentials: "include" }, init, { headers: headers }));
    var body = await res.json().catch(function () { return {}; });
    if (!res.ok) { var e = new Error(typeof body.detail === "string" ? body.detail : "HTTP " + res.status); e.status = res.status; throw e; }
    return body;
  }
  function post(path, obj) { return request(path, { method: "POST", body: JSON.stringify(obj) }); }

  /* ---------- 通知・ダイアログ ---------- */
  var toastBox, toastTimer;
  function say(text, state) {
    if (!toastBox) return;
    toastBox.textContent = text; toastBox.dataset.state = state || "neutral"; toastBox.hidden = !text;
    clearTimeout(toastTimer); if (text && state !== "bad") toastTimer = setTimeout(function () { toastBox.hidden = true; }, 4000);
  }
  function modal(o) {
    return new Promise(function (resolve) {
      var back = h("div", { class: "ktad-modal-back" }), box = h("div", { class: "ktad-modal " + (o.wide ? "wide" : ""), role: "dialog", "aria-modal": "true", "aria-label": o.title });
      var closeIt = function (v) { back.remove(); document.removeEventListener("keydown", onKey, true); resolve(v); };
      function onKey(e) { if (e.key === "Escape") { e.stopPropagation(); closeIt(o.cancelValue); } }
      document.addEventListener("keydown", onKey, true);
      box.appendChild(h("h3", { text: o.title }));
      if (o.note) box.appendChild(h("p", { class: "ktad-note", text: o.note }));
      var body = h("div", { class: "ktad-modal-body" }); box.appendChild(body);
      if (o.render) o.render(body, closeIt);
      var acts = h("div", { class: "ktad-modal-acts" });
      (o.actions || []).forEach(function (a) { acts.appendChild(h("button", { type: "button", class: "ktad-btn " + (a.cls || ""), text: a.label, on: { click: function () { a.run ? a.run(closeIt, body) : closeIt(a.value); } } })); });
      box.appendChild(acts); back.appendChild(box);
      back.addEventListener("mousedown", function (e) { if (e.target === back && o.dismiss !== false) closeIt(o.cancelValue); });
      document.body.appendChild(back);
      var first = box.querySelector("input,select,textarea,button.primary"); if (first) first.focus();
    });
  }
  function ask(o) {
    var inputs = {};
    return modal({ title: o.title, note: o.note, cancelValue: null,
      render: function (body) {
        o.fields.forEach(function (f) {
          var inp = h("input", { type: "text", value: f.value || "", placeholder: f.placeholder || "", class: "ktad-inp" }), err = h("div", { class: "ktad-err" });
          inputs[f.key] = { el: inp, err: err, f: f };
          body.appendChild(h("label", { class: "ktad-fld" }, h("span", { text: f.label }), inp, err));
          inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); var b = body.parentNode.querySelector("button.primary"); if (b) b.click(); } });
        });
      },
      actions: [{ label: "キャンセル", value: null }, { label: o.ok || "決定", cls: "primary", run: function (close) {
        var out = {}, bad = false;
        Object.keys(inputs).forEach(function (k) { var i = inputs[k], v = i.el.value.trim(), m = i.f.validate ? i.f.validate(v) : ""; i.err.textContent = m || ""; if (m) bad = true; out[k] = v; });
        if (!bad) close(out);
      } }] });
  }
  function confirmBox(title, text, okLabel, danger) {
    return modal({ title: title, note: text, cancelValue: false, actions: [{ label: "キャンセル", value: false }, { label: okLabel || "OK", value: true, cls: danger ? "danger" : "primary" }] });
  }

  /* ---------- 画像（取り込み・一覧） ---------- */
  async function loadImages(force) {
    if (!force && images.length) return images;
    var r = await request("/api/v1/admin/kaitai/images"); images = r.items || []; if (editor) editor.setLibrary(images); return images;
  }
  async function uploadImage(file) {
    if (file.size > 8 * 1024 * 1024) throw new Error("8MBまでの画像を選んでください");
    var fd = new FormData(); fd.append("image", file, file.name || "image"); fd.append("name", (file.name || "").slice(0, 80));
    var r = await request("/api/v1/admin/kaitai/image", { method: "POST", body: fd });
    var it = Object.assign({ used_by: [] }, r.item); images = images.filter(function (x) { return x.sha !== it.sha; }); images.unshift(it);
    if (editor) editor.setLibrary(images);
    return it;
  }
  function pickImage(cb) {
    loadImages(true).catch(function () {}).then(function () {
      modal({ title: "画像を選ぶ", wide: true, cancelValue: null, actions: [{ label: "閉じる", value: null }],
        render: function (body, close) {
          var up = h("button", { type: "button", class: "ktad-btn primary", text: "パソコンから取り込む", on: { click: function () {
            var inp = h("input", { type: "file", accept: "image/*", multiple: true });
            inp.addEventListener("change", async function () { for (var i = 0; i < inp.files.length; i++) { try { var it = await uploadImage(inp.files[i]); if (inp.files.length === 1) { close(null); cb(it); return; } } catch (e) { say("画像を取り込めませんでした：" + e.message, "bad"); } } grid(); });
            inp.click(); } } });
          var g = h("div", { class: "ktad-imgs" });
          function grid() { g.replaceChildren(); if (!images.length) g.appendChild(h("p", { class: "ktad-note", text: "画像はまだありません。" })); images.forEach(function (it) { g.appendChild(h("button", { type: "button", class: "ktad-img", title: it.name || "", on: { click: function () { close(null); cb(it); } } }, h("img", { src: API + "/api/v1/kaitai/file/" + it.sha, alt: "", loading: "lazy" }), h("span", { text: (it.name || "画像").slice(0, 18) }))); }); }
          body.append(up, g); grid();
        } });
    });
  }
  async function libraryView() {
    try { await loadImages(true); } catch (e) { say("画像の一覧を読み込めませんでした：" + e.message, "bad"); return; }
    modal({ title: "画像ライブラリ", wide: true, cancelValue: null, actions: [{ label: "閉じる", value: null }],
      render: function (body) {
        var info = h("p", { class: "ktad-note" }), g = h("div", { class: "ktad-imgs big" });
        function draw() {
          var total = images.reduce(function (s, x) { return s + (x.size || 0); }, 0);
          info.textContent = "登録 " + images.length + " 枚　合計 " + (total / 1048576).toFixed(1) + " MB（上限 約220MB）　※記事で使われている画像は消せません";
          g.replaceChildren();
          images.forEach(function (it) {
            var del = h("button", { type: "button", class: "ktad-mini danger", text: "削除", on: { click: async function () {
              if (!await confirmBox("この画像を消しますか？", (it.name || "画像") + " を完全に消します。元に戻せません。", "消す", true)) return;
              try { await post("/api/v1/admin/kaitai/image/remove", { sha: it.sha }); images = images.filter(function (x) { return x.sha !== it.sha; }); draw(); if (editor) editor.setLibrary(images); } catch (e) { say(e.message, "bad"); }
            } } });
            if (it.used_by && it.used_by.length) del.disabled = true;
            g.appendChild(h("div", { class: "ktad-imgc" }, h("img", { src: API + "/api/v1/kaitai/file/" + it.sha, alt: "", loading: "lazy" }), h("div", { class: "ktad-imgm", text: (it.name || "画像") + "　" + (it.w || "?") + "×" + (it.h || "?") + "　" + Math.round((it.size || 0) / 1024) + "KB" }), h("div", { class: "ktad-imgm", text: it.used_by && it.used_by.length ? "使用中（" + it.used_by.length + "記事）" : "未使用" }), del));
          });
        }
        var up = h("button", { type: "button", class: "ktad-btn primary", text: "画像を取り込む", on: { click: function () {
          var inp = h("input", { type: "file", accept: "image/*", multiple: true });
          inp.addEventListener("change", async function () { for (var i = 0; i < inp.files.length; i++) { try { await uploadImage(inp.files[i]); } catch (e) { say("画像を取り込めませんでした：" + e.message, "bad"); } } draw(); }); inp.click(); } } });
        body.append(up, info, g); draw();
      } });
  }

  /* ---------- 一覧 ---------- */
  function buildShell() {
    toastBox = h("div", { class: "ktad-toast", role: "status", "aria-live": "polite", hidden: true });
    view.list = h("div", { class: "ktad-list" });
    view.edit = h("div", { class: "ktad-edit", hidden: true });
    root = h("div", { class: "ktad" }, toastBox, view.list, view.edit);
    ctx.host.replaceChildren(root);
  }
  async function loadList() {
    try { var r = await request("/api/v1/admin/kaitai"); items = r.items || []; limits = r.limits || {}; drawList(); }
    catch (e) { view.list.replaceChildren(h("div", { class: "ktad-err-box", text: "解体新書の一覧を読み込めませんでした：" + e.message })); }
  }
  function drawList() {
    var head = h("div", { class: "ktad-head" },
      h("div", {}, h("h2", { text: "解体新書" }), h("p", { class: "ktad-note", text: "キャラクターの攻略を、文章・画像・動画で伝える読み物を書きます。公開すると公開サイトの解体新書ページ（kaitai.html）に出ます。上部リンクはまだ作っていません。" })),
      h("div", { class: "ktad-headbtn" },
        h("button", { type: "button", class: "ktad-btn primary", text: "＋ 新しい記事", on: { click: function () { openEditor(null); } } }),
        h("button", { type: "button", class: "ktad-btn", text: "画像ライブラリ", on: { click: libraryView } }),
        h("a", { class: "ktad-btn", href: "kaitai.html", target: "_blank", rel: "noopener", text: "公開ページを開く" }),
        h("button", { type: "button", class: "ktad-btn", text: "更新", on: { click: loadList } })));
    var st = h("select", { class: "ktad-inp", "aria-label": "状態" }); [["", "すべての状態"], ["published", "公開中"], ["draft", "下書き"]].forEach(function (o) { st.appendChild(new Option(o[1], o[0])); }); st.value = listFilter.st;
    var ch = h("select", { class: "ktad-inp", "aria-label": "キャラクター" }); ch.appendChild(new Option("すべてのキャラクター", ""));
    var used = {}; items.forEach(function (a) { used[a.character_id || "-"] = 1; });
    Object.keys(used).forEach(function (c) { ch.appendChild(new Option(c === "-" ? "全般" : chName(c), c)); }); ch.value = listFilter.ch;
    var q = h("input", { type: "search", class: "ktad-inp", placeholder: "タイトル・タグで探す", value: listFilter.q, "aria-label": "探す" });
    var tbody = h("div", { class: "ktad-rows" });
    function rows() {
      listFilter.st = st.value; listFilter.ch = ch.value; listFilter.q = q.value.trim().toLowerCase();
      tbody.replaceChildren();
      var shown = items.filter(function (a) {
        if (listFilter.st && a.status !== listFilter.st) return false;
        if (listFilter.ch && (a.character_id || "-") !== listFilter.ch) return false;
        return !listFilter.q || ((a.title || "") + " " + (a.tags || []).join(" ")).toLowerCase().indexOf(listFilter.q) >= 0;
      });
      if (!shown.length) tbody.appendChild(h("div", { class: "ktad-empty", text: items.length ? "条件に合う記事がありません。" : "まだ記事がありません。「＋ 新しい記事」から始めます。" }));
      shown.forEach(function (a) {
        var idx = items.indexOf(a);
        var up = h("button", { type: "button", class: "ktad-mini", text: "↑", title: "上へ", on: { click: function () { move(idx, -1); } } }), dn = h("button", { type: "button", class: "ktad-mini", text: "↓", title: "下へ", on: { click: function () { move(idx, 1); } } });
        tbody.appendChild(h("div", { class: "ktad-row" },
          h("div", { class: "ktad-cv" }, a.cover ? h("img", { src: API + "/api/v1/kaitai/file/" + a.cover, alt: "", loading: "lazy" }) : h("span", { text: "📖" })),
          h("div", { class: "ktad-main" },
            h("div", { class: "ktad-t" }, h("span", { class: "ktad-badge " + a.status, text: a.status === "published" ? "公開中" : "下書き" }), h("b", { text: a.title || "（タイトルなし）" })),
            h("div", { class: "ktad-m", text: chName(a.character_id) + "　版 " + a.rev + "　更新 " + fmt(a.updated_at) + "　" + Math.round((a.size || 0) / 1000) + "k文字" + ((a.tags || []).length ? "　# " + a.tags.join(" # ") : "") })),
          h("div", { class: "ktad-acts" }, up, dn,
            h("button", { type: "button", class: "ktad-btn", text: "編集", on: { click: function () { openEditor(a.id); } } }),
            a.status === "published" ? h("a", { class: "ktad-btn", href: "kaitai.html?a=" + a.id, target: "_blank", rel: "noopener", text: "公開ページ" }) : null,
            h("button", { type: "button", class: "ktad-btn", text: "複製", on: { click: function () { duplicate(a.id); } } }),
            h("button", { type: "button", class: "ktad-btn danger", text: "削除", on: { click: function () { remove(a); } } }))));
      });
    }
    [st, ch].forEach(function (x) { x.addEventListener("change", rows); }); q.addEventListener("input", rows);
    view.list.replaceChildren(head, h("div", { class: "ktad-filters" }, st, ch, q), tbody); rows();
  }
  async function move(idx, dir) {
    var j = idx + dir; if (j < 0 || j >= items.length) return;
    var ids = items.map(function (a) { return a.id; }); var t = ids[idx]; ids[idx] = ids[j]; ids[j] = t;
    try { await post("/api/v1/admin/kaitai/reorder", { ids: ids }); await loadList(); } catch (e) { say(e.message, "bad"); }
  }
  async function duplicate(id) {
    try {
      var a = (await request("/api/v1/admin/kaitai/article/" + id)).article;
      await post("/api/v1/admin/kaitai/save", { title: (a.title + "（コピー）").slice(0, 120), summary: a.summary, character_id: a.character_id, tags: a.tags, cover: a.cover, body: a.body, status: "draft" });
      say("複製しました（下書き）", "ok"); loadList();
    } catch (e) { say("複製できませんでした：" + e.message, "bad"); }
  }
  async function remove(a) {
    if (!await confirmBox("この記事を消しますか？", "「" + (a.title || "タイトルなし") + "」を消します。公開中の場合は、公開ページからも見えなくなります。", "消す", true)) return;
    try { await post("/api/v1/admin/kaitai/delete", { id: a.id }); say("消しました", "ok"); loadList(); } catch (e) { say("消せませんでした：" + e.message, "bad"); }
  }

  /* ---------- 編集画面 ---------- */
  var F = {};   // 記事の設定の入力欄
  function metaPanel() {
    F.char = h("select", { class: "ktad-inp", "aria-label": "キャラクター" }); F.char.appendChild(new Option("全般（キャラクターを決めない）", ""));
    (ctx.characters() || []).slice().sort(function (a, b) { return String(a.name || a.id).localeCompare(String(b.name || b.id), "ja"); }).forEach(function (c) { F.char.appendChild(new Option(c.name || c.id, c.id)); });
    F.summary = h("textarea", { class: "ktad-inp", rows: 2, maxlength: 300, placeholder: "一覧に出す短い説明（300文字まで）" });
    F.tags = h("input", { type: "text", class: "ktad-inp", placeholder: "タグ（カンマ区切り・10個まで）例：初心者, コンボ, 立ち回り" });
    F.cover = h("div", { class: "ktad-cover" });
    F.status = h("select", { class: "ktad-inp", "aria-label": "公開の状態" }); [["draft", "下書き（公開しない）"], ["published", "公開する"]].forEach(function (o) { F.status.appendChild(new Option(o[1], o[0])); });
    [F.char, F.summary, F.tags, F.status].forEach(function (x) { x.addEventListener("input", markDirty); x.addEventListener("change", markDirty); });
    return h("details", { class: "ktad-meta", open: true }, h("summary", { text: "記事の設定（キャラクター・要約・タグ・表紙・公開）" }),
      h("div", { class: "ktad-metag" },
        h("label", { class: "ktad-fld" }, h("span", { text: "キャラクター" }), F.char),
        h("label", { class: "ktad-fld" }, h("span", { text: "公開の状態" }), F.status),
        h("label", { class: "ktad-fld wide" }, h("span", { text: "要約" }), F.summary),
        h("label", { class: "ktad-fld wide" }, h("span", { text: "タグ" }), F.tags),
        h("div", { class: "ktad-fld wide" }, h("span", { text: "表紙の画像（一覧に出る）" }), F.cover)));
  }
  function drawCover() {
    F.cover.replaceChildren();
    if (cur.cover) F.cover.appendChild(h("img", { src: API + "/api/v1/kaitai/file/" + cur.cover, alt: "表紙" }));
    F.cover.appendChild(h("button", { type: "button", class: "ktad-btn", text: cur.cover ? "表紙を変える" : "表紙を選ぶ", on: { click: function () { pickImage(function (it) { cur.cover = it.sha; markDirty(); drawCover(); }); } } }));
    if (cur.cover) F.cover.appendChild(h("button", { type: "button", class: "ktad-btn", text: "表紙を外す", on: { click: function () { cur.cover = ""; markDirty(); drawCover(); } } }));
  }
  function markDirty() { dirtyFlag = true; if (view.state) view.state.textContent = "未保存の変更があります"; if (view.state) view.state.dataset.s = "dirty"; }
  function markClean(msg) { dirtyFlag = false; if (editor) editor.markClean(); if (view.state) { view.state.textContent = msg || "保存済み"; view.state.dataset.s = "clean"; } clearDraft(); }
  function anyDirty() { return dirtyFlag; }
  function draftKey() { return DRAFT_KEY + (cur && cur.id ? cur.id : "new"); }
  function clearDraft() { try { localStorage.removeItem(draftKey()); } catch (_) {} }
  function collect() {
    return { id: cur.id || undefined, rev: cur.rev, title: view.title.value.trim(), summary: F.summary.value.trim(), character_id: F.char.value,
      tags: F.tags.value.split(/[,、，]/).map(function (s) { return s.trim(); }).filter(Boolean), cover: cur.cover || "", status: F.status.value, body: editor.getHTML(), note: view.note ? view.note.value.trim().slice(0, 60) : "" };
  }
  function autosave() {
    if (!dirtyFlag || !cur) return;
    try { localStorage.setItem(draftKey(), JSON.stringify({ at: Math.floor(Date.now() / 1000), base: cur.updated_at || 0, d: collect() })); if (view.auto) view.auto.textContent = "手元に自動保存 " + new Date().toLocaleTimeString("ja-JP", { hour12: false }); } catch (_) {}
  }
  async function save(opt) {
    opt = opt || {};
    var d = collect();
    if (opt.status) { d.status = opt.status; F.status.value = opt.status; }
    if (d.status === "published" && !d.title) { say("公開するにはタイトルが必要です", "bad"); view.title.focus(); return false; }
    if (opt.force) d.force = true;
    view.saveBtn.disabled = view.pubBtn.disabled = true; say("保存中…");
    try {
      var r = await post("/api/v1/admin/kaitai/save", d);
      cur = r.article; if (view.note) view.note.value = ""; markClean("保存しました（版 " + cur.rev + "）"); say(d.status === "published" ? "公開しました" : "保存しました", "ok");
      view.pubBtn.textContent = cur.status === "published" ? "非公開に戻す" : "公開して保存"; view.openBtn.hidden = cur.status !== "published" || !cur.id;
      view.openBtn.href = "kaitai.html?a=" + cur.id; view.idNote.textContent = "ID " + cur.id + "　版 " + cur.rev;
      return true;
    } catch (e) {
      if (e.status === 409 && /先に保存/.test(e.message)) {
        var c = await modal({ title: "別の場所で先に保存されています", note: e.message + "　このまま上書きしますか？（上書きしても、前の版は「履歴」から戻せます）", cancelValue: "cancel", actions: [{ label: "やめる", value: "cancel" }, { label: "上書きして保存", value: "force", cls: "danger" }] });
        if (c === "force") return save(Object.assign({}, opt, { force: true }));
      } else say("保存できませんでした：" + e.message, "bad");
      return false;
    } finally { view.saveBtn.disabled = view.pubBtn.disabled = false; }
  }
  async function openEditor(id) {
    var a;
    if (id) { try { a = (await request("/api/v1/admin/kaitai/article/" + id)).article; } catch (e) { say("記事を読み込めませんでした：" + e.message, "bad"); return; } }
    else a = { id: "", rev: 0, title: "", summary: "", character_id: "", tags: [], cover: "", body: "", status: "draft" };
    cur = a; dirtyFlag = false;
    view.list.hidden = true; view.edit.hidden = false;
    view.title = h("input", { type: "text", class: "ktad-title", maxlength: 120, placeholder: "記事のタイトル", value: a.title || "", "aria-label": "タイトル" });
    view.title.addEventListener("input", markDirty);
    view.state = h("span", { class: "ktad-state", text: id ? "保存済み" : "新しい記事" }); view.auto = h("span", { class: "ktad-auto" });
    view.idNote = h("span", { class: "ktad-auto", text: a.id ? "ID " + a.id + "　版 " + a.rev : "" });
    view.saveBtn = h("button", { type: "button", class: "ktad-btn primary", text: "保存 (Ctrl+S)", on: { click: function () { save(); } } });
    view.pubBtn = h("button", { type: "button", class: "ktad-btn gold", text: a.status === "published" ? "非公開に戻す" : "公開して保存", on: { click: async function () {
      var toDraft = cur.status === "published" && F.status.value === "published";
      if (!toDraft) { var list = articleChecks(); if (list.length && !(await showCheck(list, true))) return; }
      save({ status: toDraft ? "draft" : "published" }); } } });
    view.note = h("input", { type: "text", class: "ktad-notein", maxlength: 60, placeholder: "この版の名前（任意）", "aria-label": "この版の名前（履歴に残るメモ）", title: "保存するときに、履歴に残す名前です（例：対策を追加）" });
    var checkBtn = h("button", { type: "button", class: "ktad-btn", text: "公開前の点検", title: "空の見出し・画像の説明・リンクなどを調べます", on: { click: function () { showCheck(articleChecks(), false); } } });
    view.openBtn = h("a", { class: "ktad-btn", href: a.id ? "kaitai.html?a=" + a.id : "#", target: "_blank", rel: "noopener", text: "公開ページで見る", hidden: !(a.id && a.status === "published") });
    var histBtn = h("button", { type: "button", class: "ktad-btn", text: "履歴", on: { click: showHistory } });
    var fsBtn = h("button", { type: "button", class: "ktad-btn", text: "全画面", on: { click: function () { view.edit.classList.toggle("full"); fsBtn.textContent = view.edit.classList.contains("full") ? "全画面を終える" : "全画面"; if (editor) window.dispatchEvent(new Event("resize")); } } });
    var back = h("button", { type: "button", class: "ktad-btn", text: "← 一覧へ", on: { click: leaveEditor } });
    var bar = h("div", { class: "ktad-ebar" }, back, view.title, view.state, view.auto, view.idNote, h("span", { class: "ktad-fill" }), histBtn, checkBtn, fsBtn, view.note, view.saveBtn, view.pubBtn, view.openBtn);
    var host = h("div", { class: "ktad-ehost" });
    view.edit.replaceChildren(bar, metaPanel(), host);
    F.char.value = a.character_id || ""; F.summary.value = a.summary || ""; F.tags.value = (a.tags || []).join(", "); F.status.value = a.status || "draft"; drawCover();
    editor = window.PTKaitaiEditor.create(host, { onChange: function () { if (editor && editor.isDirty()) markDirty(); }, onSave: function () { save(); }, ask: ask, confirm: confirmBox, say: say, uploadImage: uploadImage, pickImage: pickImage, refreshLibrary: function (f) { return loadImages(f).catch(function (e) { say("画像の一覧を読み込めませんでした：" + e.message, "bad"); }); }, preview: showPreview });
    editor.setHTML(a.body || ""); editor.markClean();
    if (!a.id && !a.body) { /* 新しい記事：空のまま */ }
    loadImages(true).catch(function () {});
    clearInterval(autoTimer); autoTimer = setInterval(autosave, 5000);
    // 手元の自動保存があれば、戻すか聞く
    try {
      var raw = localStorage.getItem(draftKey());
      if (raw) {
        var dr = JSON.parse(raw);
        if (dr && dr.d && (dr.d.body !== (a.body || "") || dr.d.title !== (a.title || "")) && dr.base >= (a.updated_at || 0) - 1) {
          var ok = await confirmBox("保存していない編集が見つかりました", "このパソコンに、" + new Date(dr.at * 1000).toLocaleString("ja-JP", { hour12: false }) + " に自動で控えた編集があります。復元しますか？", "復元する");
          if (ok) { view.title.value = dr.d.title || ""; F.summary.value = dr.d.summary || ""; F.char.value = dr.d.character_id || ""; F.tags.value = (dr.d.tags || []).join(", "); cur.cover = dr.d.cover || ""; F.status.value = dr.d.status || "draft"; drawCover(); editor.setHTML(dr.d.body || ""); markDirty(); }
          else clearDraft();
        } else clearDraft();
      }
    } catch (_) {}
  }
  async function leaveEditor() {
    if (dirtyFlag) { var c = await modal({ title: "保存していない変更があります", note: "保存せずに一覧へ戻ると、変更はこの画面から消えます（自動の控えはこのパソコンに残ります）。", cancelValue: "stay", actions: [{ label: "編集を続ける", value: "stay" }, { label: "保存して戻る", value: "save", cls: "primary" }, { label: "保存せずに戻る", value: "leave", cls: "danger" }] }); if (c === "stay") return; if (c === "save") { if (!await save()) return; } }
    closeEditor(); loadList();
  }
  function closeEditor() { clearInterval(autoTimer); if (editor) { editor.destroy(); editor = null; } view.edit.replaceChildren(); view.edit.classList.remove("full"); view.edit.hidden = true; view.list.hidden = false; cur = null; dirtyFlag = false; }

  /* ---------- プレビュー・履歴 ---------- */
  function showPreview(html) {
    var titleText = view.title ? view.title.value : "";
    modal({ title: "プレビュー（公開ページと同じ見た目）", wide: true, cancelValue: null, dismiss: true, actions: [{ label: "閉じる", value: null }],
      render: function (body) {
        var dev = h("div", { class: "ktad-dev" }); var wrap = h("div", { class: "ktad-prevwrap" }), page = h("div", { class: "ktad-prev kt-art-main" });
        [["", "パソコン"], ["820px", "タブレット"], ["390px", "スマホ"]].forEach(function (o, i) { dev.appendChild(h("button", { type: "button", class: "ktad-mini" + (i === 0 ? " on" : ""), text: o[1], on: { click: function () { page.style.maxWidth = o[0] || "none"; Array.prototype.forEach.call(dev.children, function (b) { b.classList.remove("on"); }); this.classList.add("on"); } } })); });
        var bodyEl = h("div"); page.append(h("h1", { text: titleText || "（タイトル未入力）" }), bodyEl); Core.render(bodyEl, html); wrap.appendChild(page); body.append(dev, wrap);
      } });
  }
  /* ---------- 公開前の点検 ---------- */
  function articleChecks() {
    var d = collect(), list = editor ? editor.check() : [];
    if (!d.title) list.unshift({ lv: "error", msg: "タイトルがありません" });
    if (!d.summary) list.push({ lv: "warn", msg: "要約（一覧に出す説明）が空です" });
    if (!d.character_id) list.push({ lv: "warn", msg: "キャラクターが選ばれていません" });
    if (!d.cover) list.push({ lv: "warn", msg: "カバー画像がありません（一覧の見た目が寂しくなります）" });
    return list;
  }
  function showCheck(list, forPublish) {
    var acts = forPublish ? [{ label: "戻って直す", value: false }, { label: "このまま公開して保存", value: true, cls: "gold" }] : [{ label: "閉じる", value: false }];
    return modal({ title: forPublish ? "公開の前に、確認してください" : "公開前の点検", wide: false, cancelValue: false, actions: acts,
      note: list.length ? "次の点が見つかりました。直さなくても公開はできます。" : "", 
      render: function (body) {
        var ul = h("ul", { class: "ktad-checklist" });
        if (!list.length) ul.appendChild(h("li", { class: "ok" }, h("b", { text: "問題なし" }), "気になる点は見つかりませんでした。"));
        list.forEach(function (x) { ul.appendChild(h("li", { class: x.lv }, h("b", { text: x.lv === "error" ? "直したほうがよい" : "確認" }), x.msg)); });
        body.appendChild(ul);
      } });
  }
  /* ---------- 版の比較（いまの編集内容との違い） ---------- */
  function blockList(html) {
    var box = h("div"); box.appendChild(Core.sanitize(html || ""));
    return Array.prototype.map.call(box.children, function (e) {
      var t = e.textContent.replace(/\s+/g, " ").trim().slice(0, 90), tag = e.tagName.toLowerCase();
      var label = e.querySelector && e.querySelector("img") && !t ? "［画像］" : (/^h[2-4]$/.test(tag) ? "［見出し］" : tag === "table" ? "［表］" : /^(ul|ol)$/.test(tag) ? "［リスト］" : "") + (t || (tag === "hr" ? "（区切り線）" : "（文字なし）"));
      return { k: e.outerHTML, l: label };
    });
  }
  function diffBlocks(a, b) {
    var n = a.length, m = b.length, L = [], i, j;
    for (i = 0; i <= n; i++) { L[i] = new Array(m + 1).fill(0); }
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) L[i][j] = a[i].k === b[j].k ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    var out = []; i = 0; j = 0;
    while (i < n && j < m) { if (a[i].k === b[j].k) { out.push({ t: "same" }); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) out.push({ t: "del", l: a[i++].l }); else out.push({ t: "add", l: b[j++].l }); }
    while (i < n) out.push({ t: "del", l: a[i++].l }); while (j < m) out.push({ t: "add", l: b[j++].l });
    return out;
  }
  function showCompare(rev, past) {
    var now = collect(), A = blockList(past.body), B = blockList(now.body);
    if (A.length > 600 || B.length > 600) { say("ブロックが多すぎて比べられません", "bad"); return; }
    var rows = diffBlocks(A, B);
    modal({ title: "版 " + rev + " と、いまの編集内容の違い", wide: true, cancelValue: null, actions: [{ label: "閉じる", value: null }],
      render: function (body) {
        body.appendChild(h("p", { class: "ktad-note", text: "赤＝その版にあって、いまは無いブロック　緑＝いま増えたブロック（文字が変わったブロックは、赤と緑の両方に出ます）" }));
        var box = h("div", { class: "ktad-diff" }), same = 0, changed = 0;
        if ((past.title || "") !== now.title) { box.appendChild(h("div", { class: "del", text: "題名（その版）：" + (past.title || "（なし）") })); box.appendChild(h("div", { class: "add", text: "題名（いま）：" + (now.title || "（なし）") })); changed++; }
        function flush() { if (same) { box.appendChild(h("div", { class: "same", text: "…… 変わらないブロック " + same + " 個 ……" })); same = 0; } }
        rows.forEach(function (r) { if (r.t === "same") { same++; return; } flush(); changed++; box.appendChild(h("div", { class: r.t, text: (r.t === "del" ? "－ " : "＋ ") + r.l })); });
        flush(); if (!changed) box.appendChild(h("div", { class: "same", text: "違いはありません。" }));
        body.appendChild(box);
      } });
  }
  async function showHistory() {
    if (!cur || !cur.id) { say("保存すると、履歴が使えるようになります"); return; }
    try {
      var r = await request("/api/v1/admin/kaitai/revisions/" + cur.id);
      modal({ title: "履歴（過去の版）", wide: true, cancelValue: null, actions: [{ label: "閉じる", value: null }],
        render: function (body, close) {
          if (!r.items.length) body.appendChild(h("p", { class: "ktad-note", text: "履歴はまだありません。" }));
          r.items.forEach(function (x) {
            body.appendChild(h("div", { class: "ktad-hrow" }, h("div", { class: "ktad-main" }, h("b", { text: "版 " + x.rev + "　" + fmt(x.at) }), h("div", { class: "ktad-m", text: (x.title || "（タイトルなし）") + "　" + (x.status === "published" ? "公開" : "下書き") + "　" + Math.round((x.size || 0) / 1000) + "k文字" + (x.note ? "　" + x.note : "") })),
              h("button", { type: "button", class: "ktad-btn", text: "いまと比べる", on: { click: async function () { var d = (await request("/api/v1/admin/kaitai/revision/" + cur.id + "/" + x.rev)).revision; showCompare(x.rev, d); } } }),
              h("button", { type: "button", class: "ktad-btn", text: "プレビュー", on: { click: async function () { var d = (await request("/api/v1/admin/kaitai/revision/" + cur.id + "/" + x.rev)).revision; showPreview(d.body); } } }),
              h("button", { type: "button", class: "ktad-btn primary", text: "この版を編集画面に読み込む", on: { click: async function () { var d = (await request("/api/v1/admin/kaitai/revision/" + cur.id + "/" + x.rev)).revision; close(null); view.title.value = d.title || ""; F.summary.value = d.summary || ""; F.tags.value = (d.tags || []).join(", "); F.char.value = d.character_id || ""; cur.cover = d.cover || ""; drawCover(); editor.setHTML(d.body || ""); markDirty(); say("版 " + x.rev + " を読み込みました。保存すると、これが最新になります", "ok"); } } })));
          });
        } });
    } catch (e) { say("履歴を読み込めませんでした：" + e.message, "bad"); }
  }

  window.addEventListener("beforeunload", function (e) { if (dirtyFlag) { e.preventDefault(); e.returnValue = ""; } });
  window.PTAdminKaitai = {
    mount: function (host, c) { ctx = Object.assign({ host: host }, c); if (!mounted) { mounted = true; buildShell(); } },
    enter: function () { if (!mounted) return; if (cur) return; loadList(); },
    isDirty: anyDirty
  };
})();
