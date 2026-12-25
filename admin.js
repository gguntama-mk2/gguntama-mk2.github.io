/* PROJECT T 管理者ページ（admin.html）
   ・ログインは PROJECT T の通常のログイン（Cookie）。管理者かどうかは、サーバーの /api/v1/me の is_admin（毎回サーバーが DB で判定）。
     ここでの表示切り替えは見た目だけで、権限のもとではない（書き込み API は、サーバーが毎回、管理者・CSRF・Origin を確かめる）。
   ・技チェックシートの列・タグ・技の元データは、同じサイトの pc.html（?ptpreview=1）を iframe で読み、その COLS / INFO_TAGS / CHARACTERS / moveInfo を直接使う（二重に定義しない）。
   ・編集 → 下書き保存 → プレビュー → 公開。公開するまで一般のサイトには出ない。保存・公開は expected_version で同時編集を検知する。
   ・画面に出す文字はすべて textContent で入れる（HTML として解釈しない）。 */
(function () {
  "use strict";
  var API = location.hostname === "www.project-t-god.com" ? "https://api.project-t-god.com" : "";
  var MULTI = { hit: 1, counter: 1, wall: 1, gimmick: 1 };       // 複数行で入れる列
  var EXTRA_T = [["whf", "追撃可能（壁際のみ）・ヒット側"], ["whc", "コンボ始動（壁際のみ）・ヒット側"], ["wcf", "追撃可能（壁際のみ）・カウンター側"], ["wcc", "コンボ始動（壁際のみ）・カウンター側"]];
  var ACTION_JA = { admin_grant: "管理者を付与", admin_grant_noop: "管理者の付与（すでに管理者）", admin_revoke: "管理者を解除", admin_revoke_noop: "管理者の解除（管理者ではなかった）",
    admin_revoke_denied_self: "自分の解除を拒否", admin_revoke_denied_last: "最後の管理者の解除を拒否", admin_bootstrap: "初期設定で管理者に", admin_account_deleted: "管理者が退会",
    admin_delete_account_denied_last: "最後の管理者の退会を拒否", checksheet_save_draft: "下書きを保存", checksheet_publish: "公開", checksheet_revert: "公開済みに戻す", checksheet_remove_override: "上書きを削除（元データへ）",
    checksheet_rebase: "最新の元データに合わせて保存", checksheet_save_denied_base_changed: "元データが更新されたため、下書きを保存できません。", checksheet_publish_denied_base_changed: "公開を拒否（元データが更新済み）", cloud_review_update: "クラウド解析の調査状況を更新", "combo_videos.set": "コンボ動画を登録", "combo_videos.reset": "コンボ動画の登録を解除" };
  var HIST_JA = { save_draft: "下書きを保存", publish: "公開", revert_to_published: "公開済みに戻す", remove_override: "上書きを削除", rebase: "最新の元データに合わせて保存" };
  var FIELD_JA = { name: "技名", y: "読み", t: "タグ", tg: "取得・消費", ss: "強化状態", off: "対象外" };
  // 元データが更新されたときの案内（固定の文言）
  var MSG_BASE = ["元の技チェックシートデータが更新されています。", "この編集データは以前の元データをもとに作成されています。", "最新データへ統合してから公開してください。"];
  var MSG_PUBLISH_CONFIRM = "この内容を一般公開の技チェックシートへ反映します。よろしいですか？";
  var MSG_GRANT_CONFIRM = "このユーザーへ管理者権限を付与しますか？";

  var S = { me: null, csrf: "", tab: "sheet", cols: [], tags: [], chars: [], win: null, spWin: null, ovr: {}, cur: null, dirty: false, colCache: {}, chEdit: null, pvTimer: 0, pageHash: {} };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function h(tag, attrs) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === "class") e.className = v; else if (k === "text") e.textContent = v;
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v); else if (k === "value") e.value = v;
      else e.setAttribute(k, v === true ? "" : v);
    });
    (function add(list) {
      list.forEach(function (c) {
        if (c == null || c === false) return;
        if (Array.isArray(c)) return add(c);
        e.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
      });
    })(Array.prototype.slice.call(arguments, 2));
    return e;
  }
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  // サーバーの日時は UTC（末尾に Z が付かない形）なので、UTC として読んでから、ブラウザの時刻（日本なら日本時間）で表示する
  var fmtAt = function (s) { if (!s) return ""; try { var t = /(Z|[+-]\d\d:?\d\d)$/.test(s) ? s : s + "Z"; return new Date(t).toLocaleString("ja-JP", { hour12: false }); } catch (_) { return s; } };
  var fmtAgo = function (s) {
    if (!s) return "";
    try {
      var t = /(Z|[+-]\d\d:?\d\d)$/.test(s) ? s : s + "Z", sec = Math.max(0, (Date.now() - new Date(t).getTime()) / 1000);
      if (sec < 90) return "たった今";
      if (sec < 3600) return Math.floor(sec / 60) + "分前";
      if (sec < 86400) return Math.floor(sec / 3600) + "時間前";
      if (sec < 86400 * 60) return Math.floor(sec / 86400) + "日前";
      return Math.floor(sec / 86400 / 30) + "か月前";
    } catch (_) { return ""; }
  };
  var shortId = function (s) { return s ? s.slice(0, 8) + "…" : "（初期設定／退会済み）"; };
  // 元データの指紋（base_hash）。サーバーの checksheet_base.py と、まったく同じ文字列を SHA-256 にかける：
  //   {"char_id":…,"moves":[…]} を、キーを並べ替え・空白なし・日本語そのままの JSON にする（配列の順は意味を持つので、そのまま）
  function canon(v) {
    if (v === null || typeof v !== "object") return JSON.stringify(v);
    if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
    return "{" + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined; }).map(function (k) { return JSON.stringify(k) + ":" + canon(v[k]); }).join(",") + "}";
  }
  async function baseHashOf(id, moves) {
    var buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canon({ char_id: id, moves: moves })));
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
  }
  var short8 = function (s) { return s ? s.slice(0, 8) : "（なし）"; };

  // ------------------------------------------------------------ API
  async function api(path, opt) {
    opt = opt || {};
    var method = opt.method || "GET", read = method === "GET", init = { method: method, credentials: "include", headers: {} };
    if (!read) { init.headers["Content-Type"] = "application/json"; init.headers["X-CSRF-Token"] = S.csrf; init.body = JSON.stringify(opt.body || {}); }
    if (typeof AbortController !== "function") throw new Error("この環境では通信の時間制限が使えません");
    if (read && opt.fresh) init.cache = "no-store";
    var ac = new AbortController(), to = setTimeout(function () { ac.abort(); }, read ? 45000 : 120000);
    init.signal = ac.signal;
    var r, raw, data = null, bad = false;
    try { r = await fetch(API + path, init); raw = await r.text(); if (ac.signal.aborted) throw new Error("aborted"); }
    catch (fe) {
      var status = r && r.status, denied = status === 401 || status === 403;
      var ne = new Error(denied ? "HTTP " + status : !read ? "操作が完了したか確認できません。同じ操作を再送せず、最新の状態を確認してください。" : ac.signal.aborted ? "サーバーからの応答が時間内にありませんでした。" : "通信できませんでした");
      ne.status = status; ne.transient = read && !denied && (!status || r.ok || status === 502 || status === 503 || status === 504); ne.unknownWrite = !read && !denied; throw ne;
    } finally { clearTimeout(to); }
    try { data = JSON.parse(raw); } catch (_) { bad = true; }
    if (r.ok && (bad || data === null || typeof data !== "object")) {
      var je = new Error(read ? "サーバーの応答を読み取れませんでした。" : "操作が完了したか確認できません。同じ操作を再送せず、最新の状態を確認してください。"); je.unknownWrite = !read; throw je;
    }
    // 明示的なCSRF拒否のみ従来どおり再認証。通信断・本文失敗・結果不明は再送しない。
    if (r.status === 403 && !read && !opt.retried && data && /CSRF/.test(String(data.detail))) {
      var principal = S.me && S.me.project_t_id;
      var current = await api("/api/v1/me");
      if (!principal || current.project_t_id !== principal || current.is_admin !== true || typeof current.csrf_token !== "string") {
        var auth = new Error("同じ管理者アカウントで再ログインしてください。編集内容は保持しています。"); auth.status = 403; throw auth;
      }
      S.me = current; S.csrf = current.csrf_token;
      return api(path, Object.assign({}, opt, { retried: true }));
    }
    if (!r.ok) {
      var d = data && data.detail, e = new Error(typeof d === "string" ? d : (d && d.message) || ("HTTP " + r.status));
      e.status = r.status; e.detail = d;
      if (!read && r.status >= 500) { e.unknownWrite = true; e.message += "。操作が完了したか確認できません。同じ操作を再送せず、最新の状態を確認してください。"; }
      throw e;
    }
    return data;
  }
  async function loadMe() { var me = await api("/api/v1/me"); if (!me || typeof me !== "object" || typeof me.csrf_token !== "string") throw new Error("ログイン情報の応答が不正です"); S.me = me; S.csrf = me.csrf_token || ""; return me; }
  // 開いた直後だけ、サーバーが眠っていて（無料プラン）つながらないことがある。通信エラー・502/503/504 のときは、案内を出して自動でやり直す（401・403 などはやり直さない）
  async function loadMeRetry() {
    for (var n = 0; ; n++) {
      try { return await loadMe(); }
      catch (e) {
        var transient = e && (e.transient === true || e.status === 502 || e.status === 503 || e.status === 504);      // 通信エラー・時間切れ・502/503/504 だけ。それ以外（プログラムの誤り等）はやり直さない
        if (!transient || n >= 5) throw e;
        app.replaceChildren(h("div", { class: "center card" }, h("h2", { text: "サーバーに接続しています…" }), h("p", { text: "サーバーが眠っているときは、起きるまで1分ほどかかることがあります。自動でやり直しています。（" + (n + 1) + "回目）" })));
        await new Promise(function (ok) { setTimeout(ok, 2000 * Math.pow(2, Math.min(n, 3))); });
      }
    }
  }

  // ------------------------------------------------------------ 確認ダイアログ（画面の中に出す。文字は textContent）
  // opt: { title, body:[要素/文字], actions:[{label, value, cls}] } → 押されたボタンの value を返す（Esc・外側クリックは null）。最初に焦点が当たるのは「キャンセル」側
  function modal(opt) {
    return new Promise(function (resolve) {
      var prev = document.activeElement, done = false;
      var finish = function (v) { if (done) return; done = true; document.removeEventListener("keydown", onKey, true); back.remove(); if (prev && prev.focus) { try { prev.focus(); } catch (_) {} } resolve(v); };
      var onKey = function (ev) { if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); finish(null); } };
      var btns = (opt.actions || []).map(function (a) {
        return h("button", { type: "button", class: "btn" + (a.cls ? " " + a.cls : ""), "data-act": a.act || String(a.value), text: a.label, onclick: function () { finish(a.value); } });
      });
      var box = h("div", { class: "modal", role: "dialog", "aria-modal": "true", "aria-labelledby": "ptModalTitle", id: "ptModal" },
        h("h2", { id: "ptModalTitle", text: opt.title }), h("div", { class: "mbody" }, opt.body || []), h("div", { class: "row mact" }, btns));
      var back = h("div", { class: "modal-back", onclick: function (ev) { if (ev.target === back) finish(null); } }, box);
      document.addEventListener("keydown", onKey, true);
      document.body.appendChild(back);
      var first = btns.filter(function (b) { return b.dataset.act === "cancel"; })[0] || btns[btns.length - 1];
      if (first) first.focus();
    });
  }
  var confirmModal = function (title, lines, okLabel, danger) {
    return modal({ title: title, body: lines.map(function (t) { return typeof t === "string" ? h("p", { text: t }) : t; }),
      actions: [{ label: "キャンセル", value: false, act: "cancel" }, { label: okLabel, value: true, act: "ok", cls: danger ? "danger" : "primary" }] });
  };

  // ------------------------------------------------------------ 起動
  var app = $("#app");
  var sec = { sheet: h("section", { id: "secSheet" }), users: h("section", { id: "secUsers", hidden: true }), audit: h("section", { id: "secAudit", hidden: true }), media: h("section", { id: "secMedia", hidden: true }), icons: h("section", { id: "secIcons", hidden: true }), combo: h("section", { id: "secCombo", hidden: true }), px: h("section", { id: "secPx", hidden: true }), players: h("section", { id: "secPlayers", hidden: true }), tournaments: h("section", { id: "secTournaments", hidden: true }), publish: h("section", { id: "secPublish", hidden: true }), cloud: h("section", { id: "secCloud", hidden: true }) };
  sec.net = h("section", { id: "secNet", class: "net-panel", hidden: true });
  sec.poll = $("#secPoll");
  sec.live = $("#secLive"); sec.tools = $("#secTools");
  sec.kaitai = h("section", { id: "secKaitai", hidden: true });
  async function boot() {
    // 他のページの中に埋め込まれて（クリックジャッキング）、管理者に気づかれず「公開」などを押させられないよう、枠の中では動かさない
    if (window.top !== window.self) { app.replaceChildren(h("div", { class: "center card" }, h("h2", { text: "このページは、他のページの中では使えません" }), h("p", null, h("a", { href: location.href, target: "_top", rel: "noopener", text: "新しいページとして開く" })))); return; }
    try { await loadMeRetry(); }
    catch (e) {
      if (e.status === 401) return showLogin();
      return showMsg("サーバーにつながりませんでした", "しばらくしてから、もう一度開いてください。（" + e.message + "）");
    }
    if (!S.me.is_admin) return showMsg("このページは管理者専用です", "このアカウントには管理者の権限がありません。");
    $("#who").replaceChildren(
      h("span", { class: "who-name", text: "ログイン中：" + (S.me.display_name || "（名前なし）") }),
      h("span", { class: "who-id", text: "PROJECT T ID " + S.me.project_t_id }),
      copyUserIdButton(S.me.project_t_id, "PROJECT T IDをコピー"));
    $("#tabs").hidden = false; loadChoiceEdit();
    $("#tabs").addEventListener("click", function (ev) { var b = ev.target.closest("button[data-tab]"); if (b) setTab(b.dataset.tab); });
    app.replaceChildren(sec.sheet, sec.net, sec.users, sec.audit, sec.media, sec.icons, sec.combo, sec.px, sec.players, sec.tournaments, sec.publish, sec.cloud, sec.poll, sec.live, sec.tools, sec.kaitai);
    window.PTAdminMoveMedia.mount(sec.media, { csrf: function () { return S.csrf; }, characters: function () { return effChars(); }, catalogReady: catalogReady });
    window.PTAdminMoveIcons.mount(sec.icons, { csrf: function () { return S.csrf; }, characters: function () { return effChars(); }, catalogReady: catalogReady, win: function () { return S.win; } });
    window.PTAdminComboVideos.mount(sec.combo, { csrf: function () { return S.csrf; } });      // コンボ動画登録（コンボ集のコンボに YouTube の動画を登録）
    var comCtx = { characters: function () { return S.chars || []; }, api: api };
    window.PTAdminCommunity.mountPlayers(sec.players, comCtx); window.PTAdminCommunity.mountTournaments(sec.tournaments, comCtx);
    window.PTAdminModal = confirmModal; window.PTAdminCommunityPublish.mount(sec.publish, { api: api, csrf: function () { return S.csrf; } });
    window.PTAdminPxImages.mount(sec.px, { csrf: function () { return S.csrf; }, characters: function () { return S.chars || []; }, win: function () { return S.win; } });
    window.PTAdminCloudAnalysis.mount(sec.cloud, { csrf: function () { return S.csrf; } });
    window.PTAdminKaitai.mount(sec.kaitai, { csrf: function () { return S.csrf; }, characters: function () { return S.chars || []; } });   // 解体新書（キャラ攻略の記事の編集。編集機能は管理者ページだけ）
    window.PTAdminLive.mount(sec.live, {api:api, active:function(){return S.tab === "live";}, principal:function(){return S.me && S.me.is_admin === true ? S.me.project_t_id : null;},
      refreshIdentity:async function(expected){
        var current=await api("/api/v1/me",{fresh:true});
        if(!expected || current.project_t_id!==expected || current.is_admin!==true || typeof current.csrf_token!=="string" || !current.csrf_token){var err=new Error("同じ管理者アカウントで再ログインしてください");err.status=403;throw err;}
        S.me=current;S.csrf=current.csrf_token;
      },
      reauthUrl:function(provider){if(provider!=="google"&&provider!=="discord")throw Error("provider");return API+"/auth/"+provider+"/start?mode=login&return_to="+encodeURIComponent(location.origin+location.pathname+"#live");}
    });
    buildSheetSkeleton();
    if (window.PTCurrentNet) window.PTCurrentNet.enable(sec.net, S.me, API);
    setTab(location.hash === "#live" ? "live" : location.hash === "#poll" ? "poll" : location.hash === "#tools" ? "tools" : "sheet");
    openUserFromHash();
    window.addEventListener("hashchange", openUserFromHash);
  }
  function showMsg(title, text) { app.replaceChildren(h("div", { class: "center card" }, h("h2", { text: title }), h("p", { text: text }), h("p", null, h("a", { href: "pc.html#home", text: "サイトに戻る" })))); }
  function showLogin() {
    var back = encodeURIComponent(location.origin + location.pathname);
    app.replaceChildren(h("div", { class: "center card" }, h("h2", { text: "ログインが必要です" }), h("p", { text: "PROJECT T のアカウントでログインしてください。管理者の権限があるアカウントだけが使えます。" }),
      h("p", { class: "row", style: "justify-content:center" },
        h("a", { class: "btn primary", href: API + "/auth/discord/start?mode=login&return_to=" + back, text: "Discord でログイン" }),
        h("a", { class: "btn", href: API + "/auth/google/start?mode=login&return_to=" + back, text: "Google でログイン" }))));
  }
  // 公開IDに結び付く登録画面には、公開中の技だけを渡す。
  function effChars() {
    if (!S.ovMoves) return [];
    return (S.chars || []).map(function (c) {
      return Object.prototype.hasOwnProperty.call(S.ovMoves, c.id) ?
        Object.assign({}, c, { moves: S.ovMoves[c.id].moves, catalogVersion: S.ovMoves[c.id].version }) : Object.assign({}, c, { catalogVersion: null });
    });
  }
  function syncMoveTabs() {
    var moves = effChars();
    window.PTAdminMoveIcons.updateCharacters(moves);
    window.PTAdminMoveMedia.updateCharacters(moves);
  }
  function loadOverlays() {
    if (!S.chars.length || S._overlayRead) return;
    var gen = baseSeq, token = S._overlayToken || 0;
    S._overlayRead = api("/api/v1/checksheet/overrides", {fresh:true}).then(function (r) {
      if (gen !== baseSeq || token !== (S._overlayToken || 0)) return;
      if (!r || r.schema !== 1 || !r.characters || Array.isArray(r.characters) || typeof r.characters !== "object")
        throw new Error("公開技表の応答が不正です");
      var moves = Object.create(null);
      Object.keys(r.characters).forEach(function (id) {
        if (!Array.isArray(r.characters[id].moves)) throw new Error("公開技表の技一覧が不正です");
        if (!Number.isSafeInteger(r.characters[id].version)) throw new Error("公開技表の版が不正です");
        moves[id] = r.characters[id];
      });
      var same = S.ovMoves && Object.keys(moves).length === Object.keys(S.ovMoves).length &&
        Object.keys(moves).every(function(id){return S.ovMoves[id] && S.ovMoves[id].version === moves[id].version;});
      S.ovMoves = moves;
      if (!same) syncMoveTabs();
    }).catch(function(e) {
      if (gen !== baseSeq || token !== (S._overlayToken || 0)) return;
      S.ovMoves = null;
      ["icons", "media"].forEach(function(k) {
        var old = sec[k].querySelector(".pt-public-moves-error"); if (old) old.remove();
        sec[k].prepend(h("p", {class:"pt-public-moves-error", role:"alert",text:"公開技表を取得できませんでした。タブを開き直してください。" }));
      });
    }).finally(function() {
      if (gen === baseSeq && token === (S._overlayToken || 0)) S._overlayRead = null;
    });
  }
  function catalogReady() { return !!S.ovMoves && !S._overlayRead; }
  function reloadMoveTabs() {
    ["icons","media"].forEach(function(k) { var el=sec[k].querySelector(".pt-public-moves-error"); if(el) el.remove(); });
    loadOverlays();
  }
  function setTab(t) {
    if (t === "net" && (!window.PTCurrentNet || !window.PTCurrentNet.allowed())) return;
    if (S.tab === "poll" && t !== "poll" && window.PTPollAdminTab) window.PTPollAdminTab.leave();
    S.tab = t;
    Object.keys(sec).forEach(function (k) { sec[k].hidden = k !== t; });
    document.querySelectorAll("#tabs button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.tab === t)); });
    if (t === "poll" && window.PTPollAdminTab) window.PTPollAdminTab.enter();
    if (t === "live") window.PTAdminLive.enter();
    if (t === "kaitai") window.PTAdminKaitai.enter();
    if (t === "net") window.PTCurrentNet.open();
    if (t === "icons" || t === "media") reloadMoveTabs();
    if (t === "users") loadUsers(); else if (t === "audit") loadAudit(); else if (t === "cloud") window.PTAdminCloudAnalysis.refresh(); else if (t === "publish") window.PTAdminCommunityPublish.refresh();
  }
  window.addEventListener("beforeunload", function (e) { if (S.dirty || S._sheetPending || S._unknownSheet) { e.preventDefault(); e.returnValue = ""; } });

  // ------------------------------------------------------------ 技チェックシート：骨組み
  var D = {};   // よく使う要素
  function buildSheetSkeleton() {
    D.banner = h("div", { id: "banner" });
    D.chars = h("div", { id: "chars" });
    D.charQ = h("input", { type: "search", id: "ptSheetCharSearch", class: "pt-sheet-char-q", "aria-label": "キャラクターを検索", placeholder: "キャラ名で検索（日本語・英語）", autocomplete: "off", spellcheck: "false", oninput: function () { applyCharFilter(); } });
    D.charCount = h("span", { class: "chd-count", role: "status", "aria-live": "polite" });
    D.tool = h("div", { class: "card pt-sheet-toolbar", id: "tool" });
    D.diff = h("div", { class: "card", id: "diffBox", hidden: true });
    D.editor = h("div", { class: "editor card", id: "editor" });
    D.hist = h("div", { class: "card", id: "hist" });
    D.pcFrame = h("iframe", { id: "pvPC", title: "PC版プレビュー（元データの読み込み）", src: "about:blank" });
    D.spFrame = null;
    D.spBox = h("div", { id: "spBox" });
    D.pvBox = h("div", { class: "card" }, h("div", { class: "row" }, h("b", { text: "プレビュー" }), h("span", { class: "muted", text: "実際のサイトの技チェックシートに、編集中の内容をその場で映します（保存・公開はされません）" }),
      h("label", { class: "chk" }, h("input", { type: "checkbox", onchange: function (ev) { toggleSP(ev.target.checked); } }), "スマホ版も見る")),
      h("div", { class: "pv" }, D.pcFrame, D.spBox));
    D.charPicker = h("select", { id: "ptSheetCharPicker", "aria-label": "編集するキャラクターを選ぶ", onchange: function (ev) {
      var id = ev.target.value;
      if (!id || (S.cur && id === S.cur.id)) return;
      ev.target.value = S.cur ? S.cur.id : "";
      guardThen(function () { openChar(id); });
    } });
    sec.sheet.replaceChildren(D.banner, h("div", { class: "card pt-sheet-character-panel" },
      h("div", { class: "pt-sheet-mobile-picker" }, h("label", { for: "ptSheetCharPicker", text: "編集するキャラクター" }), D.charPicker),
      h("div", { class: "pt-sheet-char-caption", text: "キャラクターを選ぶ" }), h("div", { class: "pt-sheet-char-search" }, D.charQ, D.charCount), D.chars),
      D.tool, D.diff, D.editor, D.hist, D.pvBox);
    D.chars.textContent = "元データ（サイトの技表）を読み込んでいます…（数十秒かかることがあります）";
    // Start immediately; do not depend on the iframe load event (images/optional assets may delay it).
    startBaseLoad(null);
  }
  function toggleSP(on) {
    if (!on) { D.spBox.replaceChildren(); D.spFrame = null; S.spWin = null; return; }
    D.spFrame = h("iframe", { id: "pvSP", title: "スマホ版プレビュー", src: "sp.html?ptpreview=1#sheet" });
    D.spFrame.addEventListener("load", function () { S.spWin = D.spFrame.contentWindow; postPreview(); });
    D.spBox.replaceChildren(D.spFrame);
  }
  var baseSeq = 0;
  function baseDelay(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  // The iframe is for metadata and preview only. Never read the lazy moves getter here.
  async function waitBaseReady(W, my, token) {
    var t0 = Date.now();
    for (;;) {
      if (my !== baseSeq) return false;
      try {
        if (new URLSearchParams(W.location.search).get("ptadminload") === token &&
            W.document.readyState !== "loading" &&
            W.PTAdminPreviewData && W.PTAdminPreviewData.ready() === true) return true;
      } catch (_) {}
      if (Date.now() - t0 > 60000) throw new Error("プレビューの初期化が時間切れになりました");
      await baseDelay(100);
    }
  }
  async function readBaseJSON(path, my) {
    for (var attempt = 0; attempt < 3; attempt++) {
      if (my !== baseSeq) throw new Error("読み込みが切り替わりました");
      var ac = new AbortController(), timer = setTimeout(function () { ac.abort(); }, 15000), retry = true;
      try {
        var r = await fetch(path, { cache: "reload", credentials: "omit", signal: ac.signal });
        if (!r.ok) { retry = r.status === 408 || r.status === 429 || r.status >= 500; throw new Error("HTTP " + r.status); }
        var data = await r.json();
        if (ac.signal.aborted || my !== baseSeq) throw new Error("読み込みが切り替わりました");
        return data;
      } catch (e) {
        if (!retry || attempt === 2 || my !== baseSeq) throw new Error(path + "：" + e.message);
      } finally { clearTimeout(timer); }
      await baseDelay(500 * (attempt + 1));
    }
  }
  async function readBaseSnapshot(W, my) {
    var metadata = W.PTAdminPreviewData.metadata();
    var cols = metadata.cols, tags = metadata.tags, meta = metadata.characters;
    var manifest = await readBaseJSON("checksheet-base.json", my), entries = manifest && manifest.characters;
    if (!manifest || manifest.algo !== "sha256-canon-v1" || !entries || !meta.length ||
        Object.keys(entries).length !== meta.length || new Set(meta.map(function(c){return c.id;})).size !== meta.length) throw new Error("技データ一覧と照合用の識別情報（ハッシュの台帳）が一致しません。");
    var chars = [], hashes = Object.create(null);
    for (var i = 0; i < meta.length; i += 6) {
      var chunk = await Promise.all(meta.slice(i, i + 6).map(async function (c) {
        if (!/^[a-z0-9-]+$/.test(c.id) || !Number.isInteger(c.n) || c.n < 0 || !Object.prototype.hasOwnProperty.call(entries,c.id)) throw new Error("キャラクター一覧が不正です");
        var expected = entries[c.id];
        if (!expected || expected.moves !== c.n || !/^[a-f0-9]{64}$/.test(expected.hash)) throw new Error(c.name + "：技数または指紋台帳が一致しません");
        var moves = c.n === 0 ? [] : await readBaseJSON("c/" + encodeURIComponent(c.id) + ".json", my);
        if (!Array.isArray(moves) || moves.length !== c.n || moves.some(function(m){return !m || !Number.isInteger(m.k) || m.k < 0;}) || new Set(moves.map(function(m){return m.k;})).size !== moves.length) throw new Error(c.name + "：技データが不足または不正です");
        var hash = await baseHashOf(c.id, moves);
        if (hash !== expected.hash) throw new Error(c.name + "：技データの版が一致しません");
        hashes[c.id] = hash;
        return {id:c.id,en:c.en,name:c.name,moves:moves};
      }));
      if (my !== baseSeq) throw new Error("読み込みが切り替わりました");
      chars = chars.concat(chunk);
      D.chars.textContent = "元データを読み込んでいます…（" + chars.length + "/" + meta.length + "キャラ）";
    }
    return {cols:cols,tags:tags,chars:chars,hashes:hashes};
  }
  async function initialRead(path, valid) {
    for (var n=0;;n++) {
      if (!valid()) throw new Error("読み込みが切り替わりました");
      try { return await api(path); }
      catch(e) {
        if (!valid() || n>=2 || !(e.transient === true || [502,503,504].indexOf(e.status)>=0)) throw e;
        await baseDelay(1000*(n+1));
      }
    }
  }
  function baseFailure(e, my, keep) {
    if (my !== baseSeq) return;
    D.charPicker.disabled=true; D.charPicker.replaceChildren();
    D.tool.replaceChildren(); D.editor.replaceChildren(); D.hist.replaceChildren(); D.diff.hidden=true;
    S.cur=null; S.pageHash={}; S.win=null;
    D.chars.textContent = "元データを読み込めませんでした。編集は停止しています。";
    banner("err", e.message, [{label:"元データを読み込み直す",cls:"primary",fn:function(){startBaseLoad(keep);}}]);
  }
  function startBaseLoad(keep) {
    var my=++baseSeq, token=String(Date.now())+"-"+my;
    S.cur=null; S.win=null; S.pageHash={}; S.ovMoves=null; S._overlayRead=null; syncMoveTabs();
    D.charPicker.disabled=true; D.charPicker.replaceChildren();
    D.tool.replaceChildren(); D.editor.replaceChildren(); D.hist.replaceChildren(); D.diff.hidden=true;
    D.chars.textContent="元データ（サイトの技表）を読み込んでいます…"; banner("");
    D.pcFrame.src="pc.html?ptpreview=1&ptadminload="+token+"#sheet";
    onBaseLoaded(my,token,keep);
  }
  // コンボ（COMBOS）だけ取れなかったとき：技表など他の機能は使えるまま、コンボ動画の画面だけ空にして案内を出し、揃うまで裏で待って、揃ったら入れ替える
  function comboNote(text) {
    var el = document.getElementById("ptComboNote");
    if (!text) { if (el) el.remove(); return; }
    if (!el) { el = h("p", { id: "ptComboNote", class: "pt-note", role: "status" }); sec.combo.insertBefore(el, sec.combo.firstChild); }
    el.textContent = text;
  }
  async function lateCombos(W, my) {
    comboNote("コンボの元データを読み込み中です。技表など他の機能は、そのまま使えます。（自動で待っています）");
    var t0 = Date.now();
    while (my === baseSeq && Date.now() - t0 < 60000) {
      await new Promise(function (ok) { setTimeout(ok, 2000); });
      if (my !== baseSeq) return;
      try {
        var previewCombos = W.PTAdminPreviewData.combos();
        if (previewCombos) {
          var chars = S.chars.map(function (c) { return { id: c.id, name: c.name }; });
          window.PTAdminComboVideos.updateData({ characters: chars, combos: previewCombos.combos, rev: previewCombos.rev });
          comboNote(""); return;
        }
      } catch (e) {}
    }
    if (my === baseSeq) comboNote("コンボの元データを読み込めませんでした。コンボ動画の登録は、いまは使えません。技表のほうの「元データを読み込み直す」で、もう一度試せます。");
  }
  async function onBaseLoaded(my, token, keep) {
    var W = D.pcFrame.contentWindow;
    try {
      if (!(await waitBaseReady(W,my,token))) return;
      if (!(window.crypto && crypto.subtle)) throw new Error("この環境では元データの指紋を計算できません。httpsで開いてください。");
      var snapshot = await readBaseSnapshot(W,my);
      if (my !== baseSeq) return;
      var r = await initialRead("/api/v1/admin/checksheet",function(){return my===baseSeq;});
      if (my !== baseSeq) return;
      if (!r || !Array.isArray(r.characters)) throw new Error("技チェックシート一覧の応答が不正です");
      var ov = {}; r.characters.forEach(function(c){ov[c.char_id]=c;});
      S.cols=snapshot.cols; S.tags=snapshot.tags; S.chars=snapshot.chars; S.pageHash=snapshot.hashes; S.ovr=ov; S.win=W;
      // Optional tabs must not interrupt a successfully loaded sheet.
      if (S.tab === "media" || S.tab === "icons") loadOverlays();
      try { window.PTAdminPxImages.updateCharacters(S.chars); } catch(e){console.error("[admin] px",e);}
      try { var previewCombos = W.PTAdminPreviewData.combos(); if (!previewCombos) throw new Error("Combos pending"); window.PTAdminComboVideos.updateData({characters:S.chars.map(function(c){return {id:c.id,name:c.name};}),combos:previewCombos.combos,rev:previewCombos.rev}); comboNote(""); }
      catch(e){ try { window.PTAdminComboVideos.updateData({characters:S.chars,combos:{},rev:0}); lateCombos(W,my); } catch(x){console.error("[admin] combo",x);} }
      D.charPicker.disabled=false;
      renderChars();
      await openChar(keep && baseOf(keep) ? keep : S.chars[0].id);
    } catch(e) { baseFailure(e,my,keep); }
  }
  function reloadBase() {
    if (S._sheetPending) { banner("warn", "保存・公開処理が完了するまでお待ちください。"); return; }
    if (S.dirty) { banner("warn", "未保存の編集があります。先に下書きを保存するか、現在のキャラを読み込み直してから元データを更新してください。",
      [{ label:"現在のキャラを読み込み直す", fn:function() { guardThen(function() { openChar(S.cur.id); }); } }]); return; }
    startBaseLoad(S.cur && S.cur.id);
  }
  async function refreshOverview(my) {      // my：元データの読み込みの世代（古い世代の返事では、共有の状態もバナーも変えない）
    try { var r = await api("/api/v1/admin/checksheet"); if (my !== undefined && my !== baseSeq) return; var ov = {}; r.characters.forEach(function (c) { ov[c.char_id] = c; }); S.ovr = ov; }
    catch (e) { if (my !== undefined && my !== baseSeq) return; banner("err", "一覧を取得できませんでした：" + e.message); }
  }
  function banner(kind, text, actions) {
    D.banner.replaceChildren();
    if (!text) return;
    var b = h("div", { class: "banner " + (kind || "") }, Array.isArray(text) ? text.map(function (t) { return h("div", { text: t }); }) : text);
    (actions || []).forEach(function (a) { b.appendChild(document.createTextNode(" ")); b.appendChild(h("button", { type: "button", class: "btn" + (a.cls ? " " + a.cls : ""), text: a.label, onclick: a.fn })); });
    D.banner.appendChild(b);
  }
  // キャラ選択に出す技の数：開いているキャラ＝編集中の数／ほかのキャラ＝保存済みの下書き（なければ公開中）の数／上書きなし＝元データの数
  function moveCount(c) {
    if (S.cur && S.cur.id === c.id && Array.isArray(S.cur.moves)) return S.cur.moves.length;
    var saved = S.ovr[c.id];
    return saved && Number.isSafeInteger(saved.moves_count) ? saved.moves_count : c.moves.length;
  }
  function updateCharCounts() {
    if (!S.chars || !D.chars) return;
    S.chars.forEach(function (c) {
      var n = moveCount(c), el = D.chars.querySelector('.pt-cc[data-char="' + c.id + '"]'); if (el && el.textContent !== n + "技") el.textContent = n + "技";
      if (D.charPicker) { var o = D.charPicker.querySelector('option[value="' + c.id + '"]'); if (o) { var t = c.name + "（" + c.en + "） · " + n + "技"; if (o.textContent !== t) o.textContent = t; } }
    });
  }
  function renderChars() {
    D.chars.replaceChildren();
    if (D.charPicker) {
      var oldValue = D.charPicker.value;
      D.charPicker.replaceChildren();
      S.chars.forEach(function (c) {
        var opt = h("option", { value: c.id, text: c.name + "（" + c.en + "） · " + moveCount(c) + "技" });
        D.charPicker.appendChild(opt);
      });
      var selectedId = S.cur ? S.cur.id : oldValue;
      if (selectedId && S.chars.some(function (x) { return x.id === selectedId; })) D.charPicker.value = selectedId;
    }
    S.chars.forEach(function (c) {
      var o = S.ovr[c.id], badge = null, stale = null;
      if (o) badge = h("span", { class: "badge " + (o.has_unpublished_changes ? "draft" : "pub"), text: o.has_unpublished_changes ? "未公開の変更" : "公開中" });
      if (o && o.base_status === "changed") stale = h("span", { class: "badge stale", title: "サイトの元データが、この編集のもとにした版から更新されています。最新の元データで編集し直してください", text: "元データ更新あり" });
      else if (o && o.public_live === false) stale = h("span", { class: "badge stale", text: "公開中の上書きは一時停止" });
      D.chars.appendChild(h("button", { type: "button", "data-char": c.id, "aria-pressed": String(!!S.cur && S.cur.id === c.id), onclick: function () { guardThen(function () { openChar(c.id); }); } }, c.name + "（" + c.en + "）", " ", h("span", { class: "pt-cc", "data-char": c.id, text: moveCount(c) + "技" }), badge, stale));
    });    applyCharFilter();
  }
  // キャラクター検索（共通部品 pt-ui-characters.js：日本語・英語、全角半角、大文字小文字、ひらがなカタカナを区別せず探す）。見えるボタンを隠すだけで、キャラのID・順番・編集状態は変えない
  function applyCharFilter() {
    if (!D.chars || !D.charQ || !D.charCount) return;
    var chars = S.chars || [], L = window.PTUICharacters, raw = D.charQ.value, shown = 0;
    chars.forEach(function (c) {
      var b = D.chars.querySelector('button[data-char="' + c.id + '"]'); if (!b) return;
      var ok = L && typeof L.matches === "function" ? L.matches({ id: c.id, en: c.en, jp: c.name }, raw) : true;
      b.hidden = !ok; if (ok) shown++;
    });
    D.charCount.textContent = chars.length ? (raw.trim() ? shown + "件 / 全" + chars.length + "件" : "全" + chars.length + "件") : "";
  }
  function guardThen(fn) {
    if (S._sheetPending) return;
    if (S.dirty && !confirm("保存していない変更があります。次のデータを取得できた場合、いまの編集を破棄しますか？")) return;
    fn();
  }

  // ------------------------------------------------------------ キャラを開く
  function baseOf(id) { return S.chars.find(function (c) { return c.id === id; }); }
  function syncHeaderHeight() { var hd = document.querySelector("header"); if (hd) document.documentElement.style.setProperty("--hh", hd.offsetHeight + "px"); }
  window.addEventListener("resize", syncHeaderHeight); window.addEventListener("load", syncHeaderHeight); setTimeout(syncHeaderHeight, 300); setTimeout(syncHeaderHeight, 1500);
  // Header dimensions can change after authentication or tab visibility updates.
  var adminHeader = document.querySelector("header");
  if (adminHeader && typeof ResizeObserver === "function") { new ResizeObserver(syncHeaderHeight).observe(adminHeader); }
  syncHeaderHeight();
  async function openChar(id) {
    var base = baseOf(id); if (!base) return;
    banner("", "読み込み中…");
    var r, seq = (S._openSeq = (S._openSeq || 0) + 1), gen = baseSeq, edit = S._editSeq, write = S._writeSeq;      // 続けて別のキャラを開いたとき・元データを読み直したときは、古い応答を捨てる
    try { r = await initialRead("/api/v1/admin/checksheet/" + encodeURIComponent(id), function(){return seq===S._openSeq && gen===baseSeq && edit===S._editSeq && write===S._writeSeq;}); }
    catch (e) { if (seq === S._openSeq && gen === baseSeq && edit === S._editSeq && write === S._writeSeq) banner("err", "読み込めませんでした：" + e.message, [{label:"再試行",fn:function(){guardThen(function(){openChar(id);});}}]); return; }
    if (seq !== S._openSeq || gen !== baseSeq || edit !== S._editSeq || write !== S._writeSeq || !S.pageHash || !(id in S.pageHash) || !baseOf(id)) return;
    if (!r || typeof r.exists !== "boolean" || !Number.isSafeInteger(r.version) || (r.exists && !Array.isArray(r.moves))) {
      banner("err", "技表の応答が不正です。現在の編集内容は保持しています。"); return false;
    }
    S.dirty = false; S._unknownSheet = null;
    var pageHash = S.pageHash[id];
    S.cur = { id: id, name: base.name, version: r.exists ? r.version : 0, exists: r.exists,
      pageHash: pageHash,                                            // この画面が読み込んだ元データの指紋
      contentBase: r.exists ? r.saved_base_hash : pageHash,          // いま編集している内容が、どの元データをもとにしているか（保存・公開のとき、サーバーへ送る）
      savedBase: r.exists ? r.saved_base_hash : null,                // サーバーに保存してある下書きの、もとの元データ
      currentHash: r.current_base_hash, manifestOk: !!r.manifest_ok, // サーバーが確かめた「いま公開されている元データ」の指紋
      moves: clone(r.exists ? r.moves : base.moves), serverMoves: r.exists ? clone(r.moves) : null,
      published: r.published ? { version: r.published.version, moves: r.published.moves, at: r.published.at, by: r.published.by, live: r.published.public_live, baseStatus: r.published.base_status } : null,
      remap: normRemap(r.pending_remap),                             // 技番号を振り直した下書きの記録（公開するとき、アイコン設定・技動画を新しい番号へ移す）
      updatedBy: r.updated_by, updatedAt: r.updated_at, sel: 0, filter: "", hist: [], ref: null };
    banner("");
    D.diff.hidden = true;
    S.colCache = {}; loadChoiceEdit();                            // 候補の追加・削除は、他の端末での変更も拾うため、キャラを開くたびに取り直す
    renderChars(); renderAll(); loadHistory(); schedulePreview(0);
    notifyBase(); return true;
  }
  function renderAll() { renderTool(); renderEditor(); }

  // ------------------------------------------------------------ 元データの更新（base_hash）
  // current＝編集のもとにした元データが、いまの元データと同じ／changed＝元データが更新された／stale＝この画面が読み込んだ元データが古い／unknown＝いまの指紋を確かめられない
  function baseState() {
    var c = S.cur;
    if (!c.manifestOk || !c.currentHash) return "unknown";
    if (c.pageHash !== c.currentHash) return "stale";
    if (c.contentBase !== c.currentHash) return "changed";
    return "current";
  }
  function baseActions() {
    var st = baseState();
    if (st === "changed") return [{ label: "最新データとの差分を見る", fn: function () { showDiff(); } }, { label: "最新データをベースに再編集", cls: "primary", fn: function () { rebase(); } }];
    if (st === "stale") return [{ label: "元データを読み込み直す", cls: "primary", fn: reloadBase }];
    return [];
  }
  function notifyBase(okMsg) {       // okMsg があれば、その一文を先頭に付けて出す（元データの注意が、操作完了の表示で消えないように）
    var c = S.cur, st = baseState(), lines = [];
    if (st === "changed") lines = MSG_BASE.slice();
    else if (st === "stale") lines = ["この画面が読み込んだ元データと、サーバーが確認した最新の元データが食い違っています。", "元データを読み込み直してから、編集してください。", "読み込み直しても直らないときは、サイトの checksheet-base.json が、pc.html／sp.html と同時に公開されていない可能性があります。"];
    else if (st === "unknown") lines = ["サイトの元データの最新の状態を確認できません。下書きの保存はできますが、確認できるまで公開はできません。"];
    if (c.published && c.published.live === false) lines.push("いま公開中の上書きは、元データの更新により、一般のサイトでは一時的に表示されていません（元データのまま表示されています）。");
    if (lines.length) banner(st === "unknown" ? "" : "warn", okMsg ? [okMsg].concat(lines) : lines, baseActions());
    else if (okMsg) banner("ok", okMsg);
  }
  // 保存・公開の前に呼ぶ。続けてよいときだけ true。更新されていれば、案内を出して false（警告だけで進めさせない）
  async function ensureBaseOk() {
    var st = baseState();
    if (st === "current" || st === "unknown") return true;
    if (st === "stale") {
      var s = await modal({ title: "元データを読み込み直してください", body: [h("p", { text: "この画面が読み込んだ元データと、サーバーが確認した最新の元データが食い違っています。" }), h("p", { text: "読み込み直してから、編集してください。" }), h("p", { class: "muted", text: "読み込み直しても直らないときは、サイトの checksheet-base.json が pc.html／sp.html と同時に公開されていない可能性があります。" })],
        actions: [{ label: "キャンセル", value: null, act: "cancel" }, { label: "元データを読み込み直す", value: "reload", cls: "primary", act: "reload" }] });
      if (s === "reload") reloadBase();
      return false;
    }
    var v = await modal({ title: "元データが更新されています", body: MSG_BASE.map(function (t) { return h("p", { text: t }); }),
      actions: [{ label: "最新データとの差分を見る", value: "diff", act: "diff" }, { label: "最新データをベースに再編集", value: "rebase", cls: "primary", act: "rebase" }, { label: "キャンセル", value: null, act: "cancel" }] });
    if (v === "diff") showDiff(); else if (v === "rebase") rebase();
    return false;
  }
  // 最新の元データをベースに、編集をやり直す（自動で混ぜ合わせはしない）。これまでの編集は「参照用」に残し、差分画面から技ごとに取り込める
  async function rebase() {
    var c = S.cur;
    if (baseState() === "stale") { return ensureBaseOk(); }
    var ok = await confirmModal("最新の元データをベースに再編集", ["編集画面を、いまの最新の元データで作り直します。", "これまでの編集内容は消さずに参照用に残します。差分の画面から、必要な技だけを取り込み直してください。", "（保存するまで、サーバーには何も反映されません）"], "再編集を始める", false);
    if (!ok || S.cur !== c || (S._sheetPending && S._sheetPending !== "base-check")) return;
    c.ref = clone(c.moves); c.moves = clone(baseOf(c.id).moves); c.contentBase = c.pageHash; c.sel = 0; c.remap = null; S.colCache = {};
    touch(); renderAll();
    banner("warn", ["最新の元データをベースに、編集画面を作り直しました。以前の編集内容は参照用に残してあります。", "必要な編集を取り込み直してから、「下書きを保存」→「公開する」の順に進んでください。元データと同じ内容にしたいときは「上書きを削除」を使ってください。"],
      [{ label: "以前の編集との差分を見る", fn: function () { showDiff(); } }]);
    showDiff();
  }
  function fieldLabel(k) { return FIELD_JA[k] || k; }
  function colLabel(id) { var c = S.cols.filter(function (x) { return x.id === id; })[0]; return c ? c.label : (id === "ci" ? "コマンド表示用(ci)" : id); }
  function fieldDiffs(x, y) {
    var out = [], same = function (p, q) { return JSON.stringify(p) === JSON.stringify(q); };
    Object.keys(Object.assign({}, x, y)).forEach(function (k) {
      if (k === "k" || k === "a") return;
      if (!same(x[k], y[k])) out.push({ label: fieldLabel(k), key: k, l: x[k], r: y[k] });
    });
    var ax = x.a || {}, ay = y.a || {};
    Object.keys(Object.assign({}, ax, ay)).forEach(function (k) { if (!same(ax[k], ay[k])) out.push({ label: colLabel(k), col: k, l: ax[k], r: ay[k] }); });
    return out;
  }
  function diffMoves(left, right) {
    var ml = {}, mr = {};
    left.forEach(function (m) { ml[m.k] = m; }); right.forEach(function (m) { mr[m.k] = m; });
    var changed = [];
    left.forEach(function (m) { if (m.k in mr) { var f = fieldDiffs(m, mr[m.k]); if (f.length) changed.push({ l: m, r: mr[m.k], fields: f }); } });
    var kl = left.filter(function (m) { return m.k in mr; }).map(function (m) { return m.k; }).join(","), kr = right.filter(function (m) { return m.k in ml; }).map(function (m) { return m.k; }).join(",");
    return { onlyL: left.filter(function (m) { return !(m.k in mr); }), onlyR: right.filter(function (m) { return !(m.k in ml); }), changed: changed, reordered: kl !== kr };
  }
  var vtxt = function (v) { if (v === undefined) return "（なし）"; var s = typeof v === "string" ? v : JSON.stringify(v); s = s.replace(/\n/g, " ⏎ "); return s.length > 160 ? s.slice(0, 160) + "…" : (s === "" ? "（空）" : s); };
  // 差分画面。再編集の前：左＝編集データ／右＝最新の元データ（読むだけ）。再編集のあと：左＝以前の編集内容／右＝いまの編集（技ごとに取り込める）
  function showDiff() {
    var c = S.cur, after = !!c.ref;
    var L = after ? c.ref : c.moves, R = after ? c.moves : baseOf(c.id).moves;
    var d = diffMoves(L, R), box = D.diff;
    var ln = after ? "以前の編集内容" : "あなたの編集データ", rn = after ? "いまの編集（最新の元データがもと）" : "最新の元データ";
    box.hidden = false;
    var head = h("div", { class: "row" }, h("b", { text: "差分：" + ln + "　と　" + rn }), h("span", { class: "muted", text: after ? "必要な技だけ「取り込む」で、いまの編集に反映します" : "読むだけの画面です（ここでは何も変わりません）" }), h("span", { style: "flex:1" }),
      h("button", { type: "button", class: "btn", id: "diffClose", text: "閉じる", onclick: function () { box.hidden = true; } }));
    var parts = [head];
    var sect = function (title, n) { return h("div", { class: "dsec", text: title + "（" + n + "）" }); };
    var mv = function (m, btn) { return h("div", { class: "drow" }, h("span", { class: "k", text: "#" + m.k }), " ", h("span", { text: m.name }), (m.a && m.a.command) ? h("span", { class: "muted", text: "　" + m.a.command }) : null, btn ? [" ", btn] : null); };
    if (d.reordered) parts.push(h("div", { class: "banner warn", text: "技の並び順が違います。並び順は、指紋（元データの照合）の対象です。" }));
    if (!d.onlyL.length && !d.onlyR.length && !d.changed.length && !d.reordered) parts.push(h("div", { class: "muted", text: "違いはありません。" }));
    if (d.onlyL.length) {
      parts.push(sect(rn + "に無い技（" + ln + "だけにある）", d.onlyL.length));
      d.onlyL.forEach(function (m) { parts.push(mv(m, after ? h("button", { type: "button", class: "btn", "data-take": m.k, "data-pt-action": "add", text: "取り込む（追加）", onclick: function () { c.moves.push(clone(m)); afterTake(); } }) : null)); });
    }
    if (d.onlyR.length) {
      parts.push(sect(ln + "に無い技（" + rn + "だけにある）", d.onlyR.length));
      d.onlyR.forEach(function (m) { parts.push(mv(m, after ? h("button", { type: "button", class: "btn", "data-take": m.k, "data-pt-action": "delete", text: "この技を削除", onclick: function () { c.moves = c.moves.filter(function (x) { return x.k !== m.k; }); c.sel = Math.min(c.sel, Math.max(0, c.moves.length - 1)); afterTake(); } }) : null)); });
    }
    if (d.changed.length) {
      parts.push(sect("内容が違う技", d.changed.length));
      d.changed.forEach(function (x) {
        var useField = function (f) {      // 項目ごとに、以前の編集の値だけをいまの編集へ反映する（技の中のほかの項目は、最新の元データのまま）
          var i = c.moves.findIndex(function (m) { return m.k === x.l.k; }); if (i < 0) return;
          var m = c.moves[i];
          if (f.col) { m.a = m.a || {}; if (f.l === undefined) delete m.a[f.col]; else m.a[f.col] = clone(f.l); }
          else if (f.l === undefined) delete m[f.key]; else m[f.key] = clone(f.l);
          afterTake();
        };
        var tbl = h("table", null, h("thead", null, h("tr", null, h("th", { text: "項目" }), h("th", { text: ln }), h("th", { text: rn }), after ? h("th", { text: "" }) : null)),
          h("tbody", null, x.fields.map(function (f) { return h("tr", null, h("td", { text: f.label }), h("td", { text: vtxt(f.l) }), h("td", { text: vtxt(f.r) }),
            after ? h("td", null, h("button", { type: "button", class: "btn", "data-take-field": x.l.k + ":" + (f.col || f.key), text: "この項目だけ以前の値にする", onclick: function () { useField(f); } })) : null); })));
        var take = after ? h("button", { type: "button", class: "btn", "data-take": x.l.k, text: "技ごと取り込む（全項目を以前の内容にする）", onclick: function () { var i = c.moves.findIndex(function (m) { return m.k === x.l.k; }); if (i >= 0) c.moves[i] = clone(x.l); afterTake(); } }) : null;
        parts.push(h("details", { open: d.changed.length <= 5 }, h("summary", null, "#" + x.l.k + " " + x.l.name + "　", h("span", { class: "muted", text: x.fields.map(function (f) { return f.label; }).join("・") }), take ? [" ", take] : null), h("div", { class: "tw" }, tbl)));
      });
    }
    box.replaceChildren.apply(box, parts);
    function afterTake() { touch(); renderEditor(); showDiff(); }
    return d;
  }

  // ------------------------------------------------------------ ツールバー
  function status() {
    var c = S.cur;
    if (!c.exists) return "上書きなし（サイトの元データのまま）";
    var s = "下書き 版" + c.version + (c.published ? "／公開中 版" + c.published.version : "／まだ公開していません");
    if (c.published && JSON.stringify(c.published.moves) !== JSON.stringify(S.dirty ? c.moves : (c.serverMoves || c.moves))) s += "（未公開の変更あり）";
    return s;
  }
  var BASE_BADGE = { current: "元データ：最新と一致", changed: "元データ：更新あり（再編集が必要）", stale: "元データ：この画面が古い", unknown: "元データ：最新を確認できません" };
  // 「下書きを保存」は一般のサイトには出ない。「公開する」を押したときだけ、一般公開の技チェックシートに反映される
  function renderTool() {
    var c = S.cur; D.tool.replaceChildren();
    if (!c) return;
    var blocked = !!(S._sheetPending || S._unknownSheet), st = baseState(), rebasePending = c.exists && c.contentBase !== c.savedBase;
    var heading = h("div", { class: "pt-sheet-tool-heading" },
      h("b", { text: c.name }), h("span", { class: "muted", text: status() + (S._sheetPending ? "　処理中" : "") + (S.dirty ? "　● 未保存の変更あり" : "") }),
      h("span", { class: "badge " + (st === "current" ? "pub" : "stale"), id: "baseBadge", "data-state": st, text: BASE_BADGE[st] }));
    var mainActions = h("div", { class: "pt-sheet-primary-actions" },
      h("button", { type: "button", class: "btn", id: "btnSave", text: "下書きを保存", disabled: blocked || (!S.dirty && c.exists && !rebasePending),
        title: "通常の項目編集は保存競合時も手元の変更を優先します。技番号の変更は自動統合しません。一般のサイトには公開するまで反映されません。", onclick: function () { saveDraft(); } }),
      h("button", { type: "button", class: "btn primary", id: "btnPublish", text: "公開する", disabled: blocked || (!c.exists && !S.dirty),
        title: "一般公開の技チェックシートに反映します", onclick: publish }));
    var extraActions = h("div", { class: "pt-sheet-extra-actions" },
      h("button", { type: "button", class: "btn", "data-pt-action": "import", text: "元データを読み込む", disabled: blocked,
        title: "サイトの最新技データを下書きとして読み込みます", onclick: loadBase }),
      h("button", { type: "button", class: "btn", "data-pt-action": "undo", text: "公開済みに戻す", disabled: blocked || !c.published,
        title: "下書きを公開中の内容に戻します", onclick: revert }),
      h("button", { type: "button", class: "btn danger", "data-pt-action": "delete", text: "上書きを削除", disabled: blocked || !c.exists,
        title: "上書きを削除し元データに戻します", onclick: removeOverride }));
    var more = h("details", { class: "pt-sheet-more" },
      h("summary", { text: "その他の操作（元データ・復元・削除）" }), extraActions);
    var pend = remapOut(c), nmove = pend && pend.map ? Object.keys(pend.map).length : 0;
    D.tool.append(heading, mainActions, more);
    if (nmove) D.tool.appendChild(h("p", { class: "pt-sheet-tool-note", id: "remapNote", text: "技番号の振り直し（" + nmove + " 件の番号が変わります）は、まだ公開されていません。「公開する」と同時に、アイコン設定・技動画も新しい番号へ移ります。" }));
    D.tool.appendChild(h("p", { class: "muted pt-sheet-tool-note",
        text: "下書きを保存してもサイトは変わりません。「公開する」で一般公開に反映されます。" }));
  }
  async function loadBase() {
    var c = S.cur;
    if (baseState() === "stale") return ensureBaseOk();
    var ok = await confirmModal("元データを読み込む", ["元データ（サイトに埋め込まれた最新の技の一覧）を、下書きとして読み込みます。", "いまの編集内容は置き換わります（保存するまで反映されません）。"], "読み込む", false);
    if (!ok || S.cur !== c || S._sheetPending) return;
    c.moves = clone(baseOf(c.id).moves); c.contentBase = c.pageHash; c.sel = 0; c.remap = null; touch(); renderAll(); banner(""); notifyBase();
  }
  function diffSummary(from, to) {
    var a = {}, b = {}, add = 0, del = 0, chg = 0;
    (from || []).forEach(function (m) { a[m.k] = JSON.stringify(m); }); (to || []).forEach(function (m) { b[m.k] = JSON.stringify(m); });
    Object.keys(b).forEach(function (k) { if (!(k in a)) add++; else if (a[k] !== b[k]) chg++; });
    Object.keys(a).forEach(function (k) { if (!(k in b)) del++; });
    return "追加 " + add + "／変更 " + chg + "／削除 " + del;
  }
  function explain(e) {
    if (e.unknownWrite) {
      S._unknownSheet = S.cur.id;
      banner("err", e.message, [{label:"サーバーの保存版を読み直す",fn:function(){
        guardThen(function(){ openChar(S.cur.id); });
      }}]);
      return;
    }
    var d = e.detail && typeof e.detail === "object" ? e.detail : null, code = d && (d.code || d.error);
    if (e.status === 409 && code === "version_conflict") {
      banner("err", "保存版は他の操作で変更されました（版" + d.current_version + "）。技番号・公開内容または安全な統合条件が一致しないため、現在の編集を保持しています。", [
        { label: "最新の保存版を読み直す", fn: function () { guardThen(function(){ openChar(S.cur.id); }); } }]);
      return;
    }
    if (e.status === 409 && code === "base_changed") {
      S.cur.currentHash = d.current_base_hash || S.cur.currentHash;
      S.cur.manifestOk = true; S.cur.savedBase = d.saved_base_hash || S.cur.savedBase;
      notifyBase(); return;
    }
    if (e.status === 503 && code === "base_unverifiable") S.cur.manifestOk = false;
    banner("err", e.message);
  }
  async function sheetWrite(run) {
    if (!S.cur || S._sheetPending || S._unknownSheet) return;
    S._sheetPending = "base-check";
    S._writeSeq = (S._writeSeq || 0) + 1;
    // disabled is also supported by Safari versions without the inert attribute.
    var locked = [D.editor,D.hist,D.diff].reduce(function(all,area){
      return all.concat(Array.from(area.querySelectorAll("button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)")));
    },[]);
    locked.forEach(function(el){el.disabled=true;}); D.charPicker.disabled=true;
    renderTool();
    try { return await run(S.cur); }
    catch(e) { explain(e); }
    finally {
      S._sheetPending = null;
      locked.forEach(function(el){el.disabled=false;});
      D.charPicker.disabled=false; renderTool();
      if(S.cur&&S.cur._mergedEditor){delete S.cur._mergedEditor;S.colCache={};renderEditor();schedulePreview(0);}
    }
  }
  function checkWriteReply(r, version, exact) {
    if (!r || r.ok !== true || typeof r.changed !== "boolean" || !Number.isSafeInteger(r.version) ||
        (exact ? r.version !== version : r.version < version || (r.changed && r.version <= version))) {
      var e = new Error("応答の版を確認できません。再送せず、保存版を読み直してください。");
      e.unknownWrite = true; throw e;
    }
  }
  // Only existing, unchanged move IDs in the same order are eligible for automatic conflict handling.
  // No renumbering, deletion, addition, source rebase, or changed published identity may be inferred.
  function sheetSame(a,b){return a===undefined||b===undefined?a===b:canon(a)===canon(b);}
  function stableSheetIds(c, lists) {
    if(!lists.length||lists.some(function(a){return !Array.isArray(a);}))return false;
    var ids=lists[0].map(function(m){return m&&m.k;});
    if(ids.some(function(k){return !Number.isSafeInteger(k)||k<0||reservedMoveId(c,k);})||new Set(ids).size!==ids.length)return false;
    return lists.every(function(a){return a.length===ids.length&&a.every(function(m,i){return !!m&&m.k===ids[i];});});
  }
  function mergeSheetFields(c,base,local,remote){
    if(!stableSheetIds(c,[base,local,remote]))return null;
    return remote.map(function(row,i){
      var old=base[i], next=local[i], fields=new Map(Object.entries(clone(row)));
      new Set([...Object.keys(old),...Object.keys(next)]).forEach(function(key){
        if(key==="k"||sheetSame(old[key],next[key]))return;
        // Answer columns are independent fields, not one atomic object.
        if(key==="a"&&next.a&&typeof next.a==="object"&&!Array.isArray(next.a)&&
           (old.a===undefined||(old.a&&typeof old.a==="object"&&!Array.isArray(old.a)))&&
           (row.a===undefined||(row.a&&typeof row.a==="object"&&!Array.isArray(row.a)))){
          var before=old.a||{}, answers=new Map(Object.entries(clone(row.a||{})));
          new Set([...Object.keys(before),...Object.keys(next.a)]).forEach(function(col){
            if(sheetSame(before[col],next.a[col]))return;
            if(Object.prototype.hasOwnProperty.call(next.a,col))answers.set(col,clone(next.a[col]));else answers.delete(col);
          });
          fields.set(key,Object.fromEntries(answers));return;
        }
        if(Object.prototype.hasOwnProperty.call(next,key))fields.set(key,clone(next[key]));else fields.delete(key);
      });
      return Object.fromEntries(fields);
    });
  }
  function sheetVersionConflict(e){
    var d=e&&e.detail;return !!e&&!e.unknownWrite&&e.status===409&&d&&(d.code||d.error)==="version_conflict"&&Number.isSafeInteger(d.current_version)&&d.current_version>0;
  }
  async function readCompatibleSheet(c,e,local){
    if(!sheetVersionConflict(e)||!c.exists||c.remap||baseState()!=="current"||!Array.isArray(c.serverMoves))throw e;
    var r=await api("/api/v1/admin/checksheet/"+encodeURIComponent(c.id),{fresh:true});
    if(S.cur!==c||!r||r.exists!==true||!Number.isSafeInteger(r.version)||r.version<e.detail.current_version||r.version<=c.version||
       !r.manifest_ok||r.saved_base_hash!==c.contentBase||r.current_base_hash!==c.contentBase||r.pending_remap!=null)throw e;
    var live=c.published?c.published.moves:baseOf(c.id).moves;
    // A changed public version can have moved registered media even if the numeric IDs look the same.
    if(!!r.published!==!!c.published||(r.published&&(r.published.version!==c.published.version||r.published.base_hash!==c.contentBase||!sheetSame(r.published.moves,live))))throw e;
    if(!stableSheetIds(c,[live,c.serverMoves,local,r.moves]))throw e;
    return r;
  }
  async function writeDraft(c,forPublish) {
    var moves = clone(c.moves), hash = c.contentBase, remap = remapOut(c), expected = c.version;
    var path="/api/v1/admin/checksheet/"+encodeURIComponent(c.id), r, merged=false;
    banner("", "保存中…");
    try{r=await api(path,{method:"POST",body:{moves:moves,expected_version:expected,base_hash:hash,remap:remap}});}
    catch(e){
      var latest=await readCompatibleSheet(c,e,moves);
      var combined=mergeSheetFields(c,c.serverMoves,moves,latest.moves);
      // A publish approval is for the displayed content only. Do not publish another tab's unseen draft.
      if(!combined||(forPublish&&!sheetSame(combined,moves)))throw e;
      expected=latest.version; moves=combined;
      banner("","承認した変更を最新版に統合して保存しています…");
      r=await api(path,{method:"POST",body:{moves:moves,expected_version:expected,base_hash:hash,remap:null}});
      merged=true;
    }
    checkWriteReply(r, expected, false);
    if(merged){c.moves=clone(moves);c._mergedEditor=true;}
    c.version = r.version; c.exists = true; c.serverMoves = moves; c.savedBase = hash;
    c.remap = remap; c.ref = null; S.dirty = false;
    if (r.base_status === "current") { c.currentHash = hash; c.manifestOk = true; }
    return r;
  }
  function saveDraft() {
    return sheetWrite(async function(c){
      if (!(await ensureBaseOk())) return;
      S._sheetPending = "writing";
      var r = await writeDraft(c);
      await refreshOverview(); renderChars(); loadHistory();
      banner("ok", r.changed ? "下書きを保存しました（版" + r.version + "）。公開するまで、一般のサイトには出ません。" : "変更はありませんでした。");
    });
  }
  function publish() {
    return sheetWrite(async function(c){
      if (!(await ensureBaseOk())) return;
      S._sheetPending = "writing";
      var before = c.published ? c.published.moves : baseOf(c.id).moves;
      var pend = remapOut(c), npend = pend && pend.map ? Object.keys(pend.map).length : 0;
      var ok = await confirmModal("公開の確認", [MSG_PUBLISH_CONFIRM, "対象：" + c.name, "公開前との違い：" + diffSummary(before, c.moves)].concat(
        npend ? ["技番号の振り直し（" + npend + " 件）と、アイコン設定・技動画の対応も反映されます。"] : [],
        ["一般のサイトに出るまで、最大1分ほどかかります。"]), "公開する", false);
      if (!ok) return;
      if (S.dirty || !c.exists || c.contentBase !== c.savedBase) await writeDraft(c,true);
      var expected = c.version, path="/api/v1/admin/checksheet/"+encodeURIComponent(c.id)+"/publish", r;
      try{r=await api(path,{method:"POST",body:{expected_version:expected}});}
      catch(e){
        var latest=await readCompatibleSheet(c,e,c.moves);
        if(!sheetSame(latest.moves,c.moves)||!sheetSame(c.serverMoves,c.moves))throw e;
        expected=latest.version;
        r=await api(path,{method:"POST",body:{expected_version:expected}});
      }
      checkWriteReply(r, expected, true);
      if (!Number.isSafeInteger(r.published_version) || r.published_version > expected ||
          r.published_version < 1 || (r.changed && r.published_version !== expected)) checkWriteReply(null, expected, true);
      c.version=expected;
      c.published = { version:r.published_version, moves:clone(c.serverMoves || c.moves), live:true, baseStatus:"current" };
      c.remap = null;
      S.ovMoves = null; S._overlayRead = null; S._overlayToken = (S._overlayToken || 0) + 1;
      if (S.tab === "icons" || S.tab === "media") reloadMoveTabs();
      if (r.remapped) { window.PTAdminMoveIcons.reload(); window.PTAdminMoveMedia.reload(); }
      await refreshOverview(); renderChars(); loadHistory();
      banner("ok", r.changed ? "公開しました（版" + expected + "）。" : "すでに公開済みの内容です。");
    });
  }
  function revert() {
    return sheetWrite(async function(c){
      if (!(await confirmModal("公開済みに戻す", ["下書きを、公開中の内容に戻します。", "いまの下書きの変更は（履歴の保存分を除き）失われます。"], "公開中の内容に戻す", true))) return;
      await replaceSheet(c, "revert", "公開中の内容に戻しました。");
    });
  }
  function removeOverride() {
    return sheetWrite(async function(c){
      if (!(await confirmModal("上書きの削除", ["「" + c.name + "」の上書きを削除します。", "サイトは元データの表示に戻ります。履歴は残ります。"], "上書きを削除する", true))) return;
      await replaceSheet(c, "delete", "上書きを削除しました（元データに戻りました）。");
    });
  }
  async function replaceSheet(c, action, text) {
    S._sheetPending = "writing";
    var r = await api("/api/v1/admin/checksheet/" + encodeURIComponent(c.id) + "/" + action, {method:"POST", body:{expected_version:c.version}});
    checkWriteReply(r, action === "delete" ? 0 : c.version, action === "delete");
    if (action === "delete") { S.ovMoves = null; S._overlayRead = null; S._overlayToken = (S._overlayToken || 0) + 1; if (S.tab === "icons" || S.tab === "media") reloadMoveTabs(); }
    await refreshOverview();
    if (await openChar(c.id)) notifyBase(text);
    else {
      S._unknownSheet = c.id;
      banner("warn","サーバーで変更されましたが、保存版を再取得できません。現在の編集は保持しています。", [
        {label:"保存版を読み直す",fn:function(){guardThen(function(){openChar(c.id);});}}
      ]);
    }
  }

  // ------------------------------------------------------------ 履歴
  async function loadHistory() {
    var c = S.cur, hseq = (S._histSeq = (S._histSeq || 0) + 1), gen = baseSeq; D.hist.replaceChildren(h("b", { text: "変更履歴" }), " ", h("span", { class: "muted", text: "新しい順（最大40件）。「読み込む」で、その版の下書きを編集画面に出します（保存するまで反映されません）" }));
    try {
      var r = await api("/api/v1/admin/checksheet/" + encodeURIComponent(c.id) + "/history");
      if (hseq !== S._histSeq || S.cur !== c || gen !== baseSeq) return;
      if (!r || !Array.isArray(r.history)) throw new Error("履歴の応答が不正です");
      var ul = h("ul", { class: "hist" });
      if (!r.history.length) ul.appendChild(h("li", { class: "muted", text: "まだ履歴はありません" }));
      r.history.forEach(function (x) {
        ul.appendChild(h("li", null, "版" + x.version + "　" + (HIST_JA[x.action] || x.action) + "　" + fmtAt(x.at) + "　", h("code", { text: shortId(x.actor) }), " ", h("span", { class: "muted", title: "この版のもとにした元データの指紋（先頭8文字）", text: "元データ " + short8(x.base_hash) }), " ",
          x.has_snapshot ? h("button", { type: "button", class: "btn", "data-pt-action": "import", text: "読み込む", onclick: function () { if (hseq === S._histSeq && S.cur === c && gen === baseSeq) loadSnapshot(x.id); } }) : null));
      });
      D.hist.appendChild(ul);
    } catch (e) { if (hseq === S._histSeq && S.cur === c && gen === baseSeq) D.hist.appendChild(h("p", { class: "muted", text: "履歴を取得できませんでした：" + e.message })); }
  }
  async function loadSnapshot(hid) {
    var cc = S.cur; if (!cc || S._sheetPending) return;
    var seq = (S._snapshotSeq = (S._snapshotSeq || 0) + 1), gen = baseSeq, opening = S._openSeq, history = S._histSeq, edit = S._editSeq, write = S._writeSeq, version = cc.version, dirty = S.dirty;
    function valid() { return seq === S._snapshotSeq && cc === S.cur && gen === baseSeq && opening === S._openSeq && history === S._histSeq && edit === S._editSeq && write === S._writeSeq && version === cc.version && dirty === S.dirty; }
    if (!(await confirmModal("履歴を読み込む", ["この版の内容を編集画面に読み込みます。", "いまの編集内容は置き換わります（保存するまで反映されません）。"], "読み込む", false)) || !valid()) return;
    try {
      var r = await api("/api/v1/admin/checksheet/" + encodeURIComponent(cc.id) + "/history/" + encodeURIComponent(hid));
      if (!valid()) return;
      if (!r || !Array.isArray(r.moves)) return banner("warn", "この履歴には内容の保存がありません。");
      cc.moves = clone(r.moves); cc.contentBase = r.base_hash || null; cc.sel = 0; cc.remap = null; touch(); renderAll();
      banner(""); notifyBase();
    } catch (e) { if (valid()) banner("err", e.message); }
  }

  // ------------------------------------------------------------ 編集画面
  function touch() { S._editSeq = (S._editSeq || 0) + 1; S.dirty = true; renderTool(); updateCharCounts(); schedulePreview(450); }
  // ---- 技番号の振り直しの記録：{ map: { 公開中の番号: 新しい番号 }, fresh: [公開中の技に結びつかない新しい技の番号] }。
  //      アイコン設定・技動画は番号で技に結びついているので、サーバーが「公開する」と同時に、この記録のとおり新しい番号へ移す
  function normRemap(raw) {
    if (!raw || typeof raw !== "object") return null;
    var map = {}, n = 0; Object.keys(raw.map || {}).forEach(function (a) { map[a] = raw.map[a]; n++; });
    var fresh = Array.isArray(raw.fresh) ? raw.fresh.slice() : [];
    return n || fresh.length ? { map: map, fresh: fresh } : null;
  }
  function liveKs(c) {                          // 一般のサイトに出ている技の番号（まだ公開していなければ元データの番号）
    var o = {}; ((c.published ? c.published.moves : baseOf(c.id).moves) || []).forEach(function (m) { o[m.k] = true; }); return o;
  }
  function originOf(c) {                        // 下書きの技が、サイトに出ているどの番号の技か（新しい技は null）を返す関数
    var rm = c.remap || {}, map = rm.map || {}, inv = {}, src = {}, fresh = {}, live = liveKs(c);
    Object.keys(map).forEach(function (a) { inv[map[a]] = +a; src[a] = true; });
    (rm.fresh || []).forEach(function (k) { fresh[k] = true; });
    return function (m) { if (m.k in inv) return inv[m.k]; if (fresh[m.k]) return null; return live[m.k] && !src[m.k] ? m.k : null; };
  }
  function remapOut(c) {                        // 保存するとき送る形。いま下書きにある技の番号に合わないもの（削除した技など）は外す
    var rm = normRemap(c.remap); if (!rm) return null;
    var ks = {}; c.moves.forEach(function (m) { ks[m.k] = true; });
    var map = {}, n = 0; Object.keys(rm.map).forEach(function (a) { if (ks[rm.map[a]]) { map[a] = rm.map[a]; n++; } });
    var fresh = rm.fresh.filter(function (k) { return ks[k]; });
    var out = {}; if (n) out.map = map; if (fresh.length) out.fresh = fresh;
    return n || fresh.length ? out : null;
  }
  function nextK() {
    var m = -1; S.cur.moves.forEach(function (x) { m = Math.max(m, x.k); }); baseOf(S.cur.id).moves.forEach(function (x) { m = Math.max(m, x.k); });
    if (S.cur.published) S.cur.published.moves.forEach(function (x) { m = Math.max(m, x.k); });
    return m + 1;
  }
  function reservedMoveId(c, k) {
    // The confirmed-punish catalog excludes these permanent Asuka gaps.
    return c.id === "asuka" && (k === 40 || k === 120);
  }
  function moveIdPlan(c, destination) {
    var origin = originOf(c);
    return c.moves.map(function (move) {
      return { m: move, from: move.k, to: destination(move), o: origin(move) };
    });
  }
  function applyMoveIdPlan(c, plan) {
    var map = {}, fresh = [];
    plan.forEach(function (row) {
      if (row.o === null) fresh.push(row.to);
      else if (row.o !== row.to) map[row.o] = row.to;
      row.m.k = row.to;
    });
    c.remap = normRemap({ map: map, fresh: fresh });
    touch();
  }
  async function repairReservedMoveId(c, move) {
    var from = move.k, to = nextK(), edit = S._editSeq;
    while (reservedMoveId(c, to)) to++;
    var ok = await confirmModal("欠番に入った技を修正", [
      move.name + " の技番号を #" + from + " から #" + to + " に移します。",
      "登録されたアイコン・技動画も公開時に移ります。端末に保存されたこの技のチェック・メモ・ブックマークには旧番号が残ります。"
    ], "技番号を移す", false);
    if (!ok || S.cur !== c || S._sheetPending || S._unknownSheet || S._editSeq !== edit || move.k !== from || c.moves.indexOf(move) < 0) return;
    applyMoveIdPlan(c, moveIdPlan(c, function (item) { return item === move ? to : item.k; }));
    renderEditor();
  }
  function renderEditor() {
    var c = S.cur;
    var oldList = D.editor.querySelector("#mlist"), keepTop = oldList && S.listFor === (c && c.id) ? oldList.scrollTop : 0, keepY = window.pageYOffset;
    D.editor.replaceChildren();
    if (!c) return;
    S.listFor = c.id;
    var baseK = {}; baseOf(c.id).moves.forEach(function (m) { baseK[m.k] = JSON.stringify(m); });
    var list = h("div", { id: "mlist" });
    var picker = h("select", { id: "ptSheetMovePicker", "aria-label": "編集する技を選ぶ",
      onchange: function (ev) { if (!ev.target.value) return; c.sel = Number(ev.target.value); renderEditor(); } });
    var search = h("input", { type: "search", id: "ptSheetMoveSearch", placeholder: "技名・コマンド・kで検索",
      value: c.filter || "", "aria-label": "技を検索", oninput: function (ev) { c.filter = ev.target.value; updateFilteredMoves(); } });
    var matches = h("div", { class: "pt-sheet-matches", role: "status" });
    c.moves.forEach(function (m, i) {
      var cmd = (m.a && m.a.command) || "";
      var cls = !(m.k in baseK) ? "new" : (baseK[m.k] !== JSON.stringify(m) ? "chg" : "");
      list.appendChild(h("button", { type: "button", "data-index": i, "aria-pressed": String(i === c.sel),
        onclick: function () { c.sel = i; renderEditor(); } },
        h("span", { class: "k", text: "#" + m.k }), h("span", { class: cls, text: m.name }),
        cmd ? h("div", { class: "muted", text: cmd }) : null));
    });
    function updateFilteredMoves() {
      var q = (c.filter || "").normalize("NFKC").toLowerCase().trim(), options = [], count = 0, selected = "";
      Array.prototype.forEach.call(list.children, function (btn, i) {
        var m = c.moves[i], cmd = (m.a && m.a.command) || "";
        var show = !q || (String(m.k) + " " + m.name + " " + cmd + " " + (m.y || "")).normalize("NFKC").toLowerCase().indexOf(q) >= 0;
        btn.hidden = !show;
        if (show) {
          count++; options.push(h("option", { value: i, text: "#" + m.k + " · " + m.name + (cmd ? " / " + cmd : "") }));
          if (i === c.sel) selected = String(i);
        }
      });
      picker.replaceChildren.apply(picker, [h("option", { value: "", text: count ? "技を選択…" : "該当する技がありません" })].concat(options));
      picker.value = selected;
      matches.textContent = count + " / " + c.moves.length + " 技";
    }
    var left = h("div", { class: "mleft" },
      h("label", { class: "pt-sheet-move-search-label", for: "ptSheetMoveSearch", text: "技を検索" }),
      search, matches,
      h("div", { class: "pt-sheet-mobile-picker" },
        h("label", { for: "ptSheetMovePicker", text: "編集する技" }), picker),
      h("div", { class: "row pt-sheet-list-actions" },
        h("button", { type: "button", class: "btn", "data-pt-action": "add", "data-pt-plus": "1", text: "＋技を追加", onclick: addMove }),
        h("button", { type: "button", class: "btn", id: "ptSheetOrderBtn", text: "並び順を変更", title: "技の並び順を入れ替える専用画面を開きます", onclick: openOrder }),
        missingBase().length ? h("select", { "aria-label": "元データから技を復元", onchange: function (ev) { restoreBase(+ev.target.value); } },
          h("option", { value: "", text: "元データから復元…" }),
          missingBase().map(function (m) { return h("option", { value: m.k, text: "#" + m.k + " " + m.name }); })) : null),
      list, h("div", { class: "muted pt-sheet-legend", text: "● 元データから変更　＋新規（元データに無い）" }));
    updateFilteredMoves();
    D.editor.append(left, h("div", { class: "pt-sheet-form-area" },
      c.moves[c.sel] ? form(c.moves[c.sel]) :
        h("div", { class: "muted", text: c.moves.length ? "左の一覧から技を選んでください" : "このキャラクターの技はまだありません。「＋技を追加」から作れます。" })));
    list.scrollTop = keepTop;
    var on = list.querySelector('[aria-pressed="true"]');
    if (on && !on.hidden && (on.offsetTop < list.scrollTop || on.offsetTop + on.offsetHeight > list.scrollTop + list.clientHeight))
      list.scrollTop = Math.max(0, on.offsetTop - Math.round(list.clientHeight / 3));
    if (Math.abs(window.pageYOffset - keepY) > 1) window.scrollTo(window.pageXOffset, keepY);
  }
  function missingBase() { var have = {}; S.cur.moves.forEach(function (m) { have[m.k] = 1; }); return baseOf(S.cur.id).moves.filter(function (m) { return !have[m.k]; }); }
  function restoreBase(k) { var m = baseOf(S.cur.id).moves.find(function (x) { return x.k === k; }); if (!m) return; S.cur.moves.push(clone(m)); S.cur.sel = S.cur.moves.length - 1; touch(); renderEditor(); }
  function addMove() { var c = S.cur; c.moves.push({ k: nextK(), name: "新しい技", a: {}, off: [] }); c.sel = c.moves.length - 1; c.filter = ""; touch(); renderEditor(); }

  // ------------------------------------------------------------ 並び順の変更（専用画面）
  // 並べ替えで変わるのは配列の順番だけ。技の固定ID（k）は変えない：チェック・メモ・ブックマーク・アイコン・動画はkに結びついているので、並べ替えで外れない
  // 固定IDを書き換える操作では、確認後に公開中の素材との対応を記録する。
  function openOrder() {
    var c = S.cur; if (!c) return;
    var undo = [], selMove = c.moves[c.sel] || null, flashMove = null, matchAt = -1, drag = null, scrollTimer = 0, lastY = 0, busy = false;
    var back = h("div", { class: "modal-back pt-ord-back" });
    var list = h("div", { class: "pt-ord-list", id: "ptOrdList" });
    var meta = h("span", { class: "muted pt-ord-meta" });
    var undoBtn = h("button", { type: "button", class: "btn", id: "ptOrdUndo", text: "直前に戻す", disabled: true, onclick: function () { var s = undo.pop(); if (!s) return; restore(s); } });
    var search = h("input", { type: "search", id: "ptOrdSearch", placeholder: "技名・コマンド・kで探す（Enterで次へ）", "aria-label": "技を探す",
      oninput: function () { matchAt = -1; findNext(); }, onkeydown: function (ev) { if (ev.key === "Enter") { ev.preventDefault(); findNext(); } } });
    var baseBtn = h("button", { type: "button", class: "btn", id: "ptOrdBase", text: "元データの並びに戻す", title: "元データの順番に並べ直します（新しく足した技は最後）", onclick: function () { if (confirm("元データの並び順に戻します（新しく足した技は最後に置きます）。\n「直前に戻す」で取り消せます。")) toBaseOrder(); } });
    var renumBtn = h("button", { type: "button", class: "btn", id: "ptOrdRenumber", text: "技番号を並び順どおりに振り直す", title: "技番号（#〇〇）を、いまの並び順どおりに振り直します", onclick: renumber });
    // 元に戻せる形で記録する：技の中身（オブジェクト）と、そのときのkを組にして持つ
    function snap() { var sn = c.moves.map(function (m) { return { m: m, k: m.k }; }); sn.remap = c.remap ? clone(c.remap) : null; return sn; }
    function restore(sn) { sn.forEach(function (e) { e.m.k = e.k; }); c.moves = sn.map(function (e) { return e.m; }); c.remap = sn.remap ? clone(sn.remap) : null; fixSel(); touch(); draw(); }
    function fixSel() { var si = selMove ? c.moves.indexOf(selMove) : -1; c.sel = si < 0 ? 0 : si; }
    function setOrder(list2) {                      // list2：並べ替えたあとの技（オブジェクト）の配列
      if (list2.length === c.moves.length && list2.every(function (m, i) { return m === c.moves[i]; })) return;
      undo.push(snap()); if (undo.length > 50) undo.shift();
      c.moves = list2; fixSel(); touch(); draw();
    }
    function moveTo(from, to) {
      var n = c.moves.length; to = Math.max(0, Math.min(n - 1, to)); if (from === to || from < 0 || from >= n) return;
      var arr = c.moves.slice(), m = arr.splice(from, 1)[0]; arr.splice(to, 0, m); flashMove = m; setOrder(arr);
      var row = list.children[to]; if (row) row.scrollIntoView({ block: "nearest" });
    }
    function toBaseOrder() {
      var pos = {}; baseOf(c.id).moves.forEach(function (m, i) { pos[m.k] = i; });
      var inBase = c.moves.filter(function (m) { return m.k in pos; }).sort(function (a, b) { return pos[a.k] - pos[b.k]; });
      var extra = c.moves.filter(function (m) { return !(m.k in pos); });
      setOrder(inBase.concat(extra));
    }
    // 番号を振り直したあとは、kで元データと突き合わせられないので、「元データの並びに戻す」は使えない
    function baseUsable() {
      var by = {}; baseOf(c.id).moves.forEach(function (m) { by[m.k] = m.name; });
      var hit = 0, same = 0; c.moves.forEach(function (m) { if (m.k in by) { hit++; if (by[m.k] === m.name) same++; } });
      return !hit || same / hit >= 0.9;
    }
    function findNext() {
      var q = search.value.normalize("NFKC").toLowerCase().trim().replace(/^#/, ""); if (!q) { matchAt = -1; return; }
      var n = c.moves.length;
      for (var d = 1; d <= n; d++) {
        var i = (matchAt + d + n) % n, m = c.moves[i], cmd = (m.a && m.a.command) || "";
        if ((String(m.k) + " " + m.name + " " + cmd + " " + (m.y || "")).normalize("NFKC").toLowerCase().indexOf(q) >= 0) {
          matchAt = i; flashMove = m; draw();
          var row = list.children[i]; if (row) row.scrollIntoView({ block: "center" });
          return;
        }
      }
    }
    // ---- 技番号の振り直し：並び順どおりに 0, 1, 2… を付ける
    async function renumber() {
      if (busy) return; busy = true; renumBtn.disabled = true;
      try {
        var nextId = 0;
        var plan = moveIdPlan(c, function () {
          while (reservedMoveId(c, nextId)) nextId++;
          return nextId++;
        });
        var changed = plan.filter(function (x) { return x.from !== x.to; });
        if (!changed.length) { await confirmModal("技番号の振り直し", ["技番号はすでに現在の並び順どおりです。"], "閉じる", false); return; }
        // 公開中の番号から変わる技（visitor の端末に保存されたチェック等と、アイコン設定・動画の登録に関わる）
        var moving = plan.filter(function (x) { return x.o !== null && x.o !== x.to; }), movingSrc = {}, landing = {};
        moving.forEach(function (x) { movingSrc[x.o] = true; landing[x.to] = true; }); plan.forEach(function (x) { if (x.o === null) landing[x.to] = true; });
        // ① アイコン設定・動画の登録は、公開するときに技へ付いたまま新しい番号へ移る。ここでは件数を知らせるだけ（確認できなくても止めない）
        var nIcon = 0, nVideo = 0, nStale = 0, known = true;
        try {
          var ic = await api("/api/v1/admin/move-icons"), md = await api("/api/v1/admin/move-media");
          var pick = function (r) { var e = r && (r.entries || r.items) || []; return Array.isArray(e) ? e : Object.keys(e).map(function (k) { return e[k]; }); };
          var tally = function (list, kind) {
            pick(list).forEach(function (e) {
              if (e.character_id !== c.id) return;
              if (movingSrc[e.site_k]) { if (kind === "icon") nIcon++; else nVideo++; }
              else if (landing[e.site_k]) nStale++;      // 削除した技などに残った登録：新しい番号に別の技が来るので整理される
            });
          };
          tally(ic, "icon"); tally(md, "video");
        } catch (e) { known = false; }
        // ② 公開中の技の番号が変わる場合は、訪問者の端末に保存されたチェック等への影響を伝える
        var sample = changed.slice(0, 4).map(function (x) { return "#" + x.from + " → #" + x.to + "　" + x.m.name; });
        var lines = ["技番号を、いまの並び順どおりに #0〜#" + plan[plan.length - 1].to + " へ振り直します。", "番号が変わる技：" + changed.length + " / " + c.moves.length + " 件（例）"].concat(sample, [changed.length > 4 ? "…ほか " + (changed.length - 4) + " 件" : ""].filter(Boolean));
        if (c.id === "asuka") lines.push("欠番 #40・#120 は飛ばします。");
        if (nIcon || nVideo) lines.push("アイコン設定 " + nIcon + " 件・技動画 " + nVideo + " 件は、技に付いたまま新しい番号へ移ります。移るのは「公開する」を押した瞬間で、それまでサイトは今の番号・今の登録のままです。");
        else if (!known) lines.push("アイコン設定・技動画の登録状況は確認できませんでしたが、登録がある技は、公開するときに自動で新しい番号へ移ります。");
        if (nStale) lines.push("削除した技などに残っていた登録 " + nStale + " 件は、その番号に別の技が来るため、公開するときに整理されます。");
        lines.push(moving.length
          ? "【注意】サイトに出ている技のうち " + moving.length + " 件は番号が変わります。公開後、訪問者の端末に保存済みの「チェック・メモ・ブックマーク」は、その番号の別の技に付いたり、外れたりします（取り戻せません）。"
          : "この番号は、まだ公開されていません。訪問者のチェック等には影響しません。");
        lines.push("保存・公開するまでサイトには反映されません。保存前なら「直前に戻す」で取り消せます。");
        var ok = await confirmModal("技番号の振り直し", lines, "振り直す", !!moving.length);
        if (!ok) return;
        undo.push(snap()); if (undo.length > 50) undo.shift();
        applyMoveIdPlan(c, plan);
        draw();
      } finally { busy = false; renumBtn.disabled = false; }
    }
    function btn(label, title, fn, off) { return h("button", { type: "button", class: "btn pt-ord-b", text: label, title: title, "aria-label": title, disabled: off ? true : null, onclick: fn }); }
    function draw() {
      var n = c.moves.length, top = list.scrollTop;
      list.replaceChildren();
      c.moves.forEach(function (m, i) {
        var cmd = (m.a && m.a.command) || "";
        var pos = h("input", { type: "number", class: "pt-ord-pos", min: "1", max: String(n), value: String(i + 1), "aria-label": m.name + " の位置（1〜" + n + "）",
          onchange: function (ev) { var v = parseInt(ev.target.value, 10); if (!isFinite(v)) { ev.target.value = String(i + 1); return; } moveTo(i, v - 1); ev.target.value = String(Math.max(1, Math.min(n, v))); },
          onkeydown: function (ev) { if (ev.key === "Enter") ev.target.blur(); } });
        var handle = h("span", { class: "pt-ord-handle", title: "つかんでドラッグ", "aria-hidden": "true", text: "⋮⋮", onpointerdown: function (ev) { startDrag(ev, i); } });
        list.appendChild(h("div", { class: "pt-ord-row" + (m === flashMove ? " flash" : "") + (m === selMove ? " sel" : ""), "data-i": i, "data-k": m.k },
          handle, pos,
          h("span", { class: "pt-ord-k", text: "#" + m.k }),
          h("span", { class: "pt-ord-name" }, h("span", { text: m.name }), cmd ? h("span", { class: "muted pt-ord-cmd", text: cmd }) : null),
          h("span", { class: "pt-ord-acts" },
            btn("先頭へ", "先頭へ移動", function () { moveTo(i, 0); }, i === 0),
            btn("↑", "1つ上へ", function () { moveTo(i, i - 1); }, i === 0),
            btn("↓", "1つ下へ", function () { moveTo(i, i + 1); }, i === n - 1),
            btn("最後へ", "最後へ移動", function () { moveTo(i, n - 1); }, i === n - 1))));
      });
      list.scrollTop = top; flashMove = null;
      undoBtn.disabled = !undo.length;
      var nextId = 0;
      var inOrder = c.moves.every(function (m) {
        while (reservedMoveId(c, nextId)) nextId++;
        return m.k === nextId++;
      }), bu = baseUsable();
      baseBtn.disabled = !bu; baseBtn.title = bu ? "元データの順番に並べ直します（新しく足した技は最後）" : "技番号を振り直したため、元データとは突き合わせられません";
      renumBtn.disabled = busy;
      meta.textContent = n + " 技　／　技番号は、" + (inOrder ? "並び順どおり（#0〜#" + (n - 1) + "）です" : "並び順と一致していません（振り直せます）");
    }
    // ドラッグ：つかんだ行を離した位置に差し込む。マウス・指・ペンのどれでも動く（つかむのは左の「⋮⋮」だけなので、一覧のスクロールは邪魔しない）
    function startDrag(ev, from) {
      if (ev.button != null && ev.button !== 0) return;
      ev.preventDefault();
      var handle = ev.currentTarget; try { handle.setPointerCapture(ev.pointerId); } catch (_) {}
      var rows = Array.prototype.slice.call(list.children);
      drag = { from: from, ins: from, rows: rows, el: rows[from] }; drag.el.classList.add("dragging"); lastY = ev.clientY;
      var move = function (e) { lastY = e.clientY; place(); };
      var end = function () {
        handle.removeEventListener("pointermove", move); handle.removeEventListener("pointerup", end); handle.removeEventListener("pointercancel", cancel);
        clearInterval(scrollTimer); scrollTimer = 0;
        var d = drag; drag = null; if (!d) return;
        d.rows.forEach(function (r) { r.classList.remove("dragging", "ins-before", "ins-after"); });
        var to = d.ins > d.from ? d.ins - 1 : d.ins; if (to !== d.from) moveTo(d.from, to);
      };
      var cancel = function () { if (drag) drag.ins = drag.from; end(); };
      handle.addEventListener("pointermove", move); handle.addEventListener("pointerup", end); handle.addEventListener("pointercancel", cancel);
      scrollTimer = setInterval(function () {      // 一覧の上端・下端に近づいたら、自動でスクロール
        var r = list.getBoundingClientRect(), dy = lastY < r.top + 40 ? -14 : lastY > r.bottom - 40 ? 14 : 0;
        if (dy) { list.scrollTop += dy; place(); }
      }, 30);
      place();
    }
    function place() {
      if (!drag) return;
      var ins = drag.rows.length;
      for (var i = 0; i < drag.rows.length; i++) { var r = drag.rows[i].getBoundingClientRect(); if (lastY < r.top + r.height / 2) { ins = i; break; } }
      drag.ins = ins;
      drag.rows.forEach(function (r, i) { r.classList.toggle("ins-before", i === ins); r.classList.toggle("ins-after", ins === drag.rows.length && i === drag.rows.length - 1); });
    }
    function close() { document.removeEventListener("keydown", onKey, true); clearInterval(scrollTimer); back.remove(); renderEditor(); }
    function onKey(ev) {
      var all = document.querySelectorAll(".modal-back"); if (all[all.length - 1] !== back) return;      // 確認画面が前に出ているときは、そちらに任せる
      if (ev.key === "Escape" && !drag) { ev.preventDefault(); ev.stopPropagation(); close(); }
    }
    document.addEventListener("keydown", onKey, true);
    var panel = h("div", { class: "modal pt-ord-panel" },
      h("h2", { text: c.name + "：技の並び順を変更" }),
      h("p", { class: "muted pt-ord-note", text: "左の「⋮⋮」をつかんで動かすか、ボタン・位置の数字で移動できます。並び順を変えても、技の番号（#〇〇）は変わらないので、チェック・メモ・アイコン・動画はそのままです。「下書きを保存」→「公開する」で反映されます。" }),
      h("div", { class: "row pt-ord-tools" }, search, undoBtn, baseBtn),
      h("div", { class: "row pt-ord-tools" }, renumBtn, h("span", { class: "muted pt-ord-note", text: "番号がぐちゃぐちゃになったとき用。公開中の技の番号が変わると、訪問者の端末のチェック等がずれます（実行前に確認が出ます）。" })),
      meta, list,
      h("div", { class: "row mact" }, h("button", { type: "button", class: "btn primary pt-close-pin", id: "ptOrdClose", text: "閉じる", onclick: close })));
    back.appendChild(panel); back.addEventListener("mousedown", function (ev) { if (ev.target === back) close(); });
    document.body.appendChild(back); draw();
    var sr = list.querySelector(".sel"); if (sr) sr.scrollIntoView({ block: "center" });
    document.getElementById("ptOrdClose").focus();
  }

  // ------------------------------------------------------------ 候補の並び：数字 → 英語 → 日本語
  // 数字（+8・-4・±0・15F など）＝数の小さい順（マイナス → ±0 → プラス）／英語（D・WP・LPorRP など）＝ABC順／日本語＝あいうえお順（記号は日本語の先頭側）
  function choiceKey(v) {
    var t = String(v).normalize("NFKC").trim(), m = /^([+\-−±])?\s*(\d+(?:\.\d+)?)/.exec(t);
    if (m) { var n = parseFloat(m[2]); if (m[1] === "-" || m[1] === "−") n = -n; else if (m[1] === "±") n = 0; return { g: 0, n: n, s: t }; }
    if (/^[A-Za-z]/.test(t)) return { g: 1, n: 0, s: t };
    return { g: 2, n: 0, s: t };
  }
  function cmpChoice(a, b) {
    var x = choiceKey(a), y = choiceKey(b);
    if (x.g !== y.g) return x.g - y.g;
    if (x.g === 0 && x.n !== y.n) return x.n - y.n;
    return x.s.localeCompare(y.s, x.g === 2 ? "ja" : "en", { numeric: true, sensitivity: "base" }) || (x.s < y.s ? -1 : x.s > y.s ? 1 : 0);
  }
  // 絞り込み用：全角・半角、大文字・小文字、ひらがな・カタカナの違いを無視する
  function fold(s) { return String(s).normalize("NFKC").toLowerCase().replace(/[ァ-ヶ]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0x60); }); }
  // 候補の追加・削除（サーバーに保存。ヒット・カウンター・壁やられ・ギミックだけ）。取れなかったとき（chEdit が null）は、追加・削除の操作を出さず、候補は今までどおり
  function normChoiceEdit(d) {
    var out = {}, isStr = function (x) { return typeof x === "string" && x; };
    Object.keys(MULTI).forEach(function (c) { var x = (d && d.columns && d.columns[c]) || {}; out[c] = { added: Array.isArray(x.added) ? x.added.filter(isStr) : [], removed: Array.isArray(x.removed) ? x.removed.filter(isStr) : [] }; });
    return out;
  }
  async function loadChoiceEdit() {
    try { S.chEdit = normChoiceEdit(await api("/api/v1/admin/checksheet-choices")); }
    catch (_) { S.chEdit = null; }
    S.colCache = {};
  }
  function choiceOp(op, col, v) {                  // 追加（削除の取り消しも）／削除（プルダウンから外すだけ。技に入っている値は変えない）。v は 1件（文字列）かまとめて（配列）
    return api("/api/v1/admin/checksheet-choices/" + op, { method: "POST", body: Array.isArray(v) ? { column: col, values: v } : { column: col, value: v } }).then(function (d) { S.chEdit = normChoiceEdit(d); S.colCache = {}; return d; });
  }
  function choices(colId) {                       // [{ v: 値, n: 使われている数, add: 追加した候補か }] を、数字→英語→日本語の順で
    if (S.colCache[colId]) return S.colCache[colId];
    var cnt = {}, add = function (v) { if (v) cnt[v] = (cnt[v] || 0) + 1; };
    var feed = function (moves) { moves.forEach(function (m) { var v = m.a && m.a[colId]; if (typeof v !== "string") return; if (MULTI[colId]) v.split("\n").forEach(function (l) { add(l.trim()); }); else add(v.trim()); }); };
    S.chars.forEach(function (c) { feed(c.moves); });     // 元データの、全キャラの「同じ列」の値だけ
    feed(S.cur.moves);
    var ed = S.chEdit && S.chEdit[colId], gone = {}, plus = {};
    if (ed) { ed.removed.forEach(function (v) { gone[v] = 1; }); ed.added.forEach(function (v) { plus[v] = 1; }); }
    var top = Object.keys(cnt).filter(function (v) { return !gone[v]; }).sort(function (a, b) { return cnt[b] - cnt[a] || a.localeCompare(b, "ja"); }).slice(0, 500);   // 多すぎる列は、よく使われるもの500件まで（削除した候補は数えない）
    if (ed) ed.added.forEach(function (v) { if (!gone[v] && top.indexOf(v) < 0) top.push(v); });                                                                      // 追加した候補は、件数に関係なく必ず出す
    return (S.colCache[colId] = top.sort(cmpChoice).map(function (v) { return { v: v, n: cnt[v] || 0, add: !!plus[v] && !cnt[v] }; }));
  }
  // ------------------------------------------------------------ 検索欄つきの候補プルダウン
  var PK = null;
  function closePicker() { if (!PK) return; var p = PK; PK = null; document.removeEventListener("keydown", p.onKey, true); window.removeEventListener("scroll", p.onScroll, true); window.removeEventListener("resize", p.onResize); p.back.remove(); if (p.anchor && p.anchor.focus) { try { p.anchor.focus({ preventScroll: true }); } catch (_) {} } }
  // editCol＝候補の追加・削除をさせる列（ヒット・カウンター・壁やられ・ギミック）。省くと、選ぶだけのプルダウン
  function openPicker(anchor, opts, onPick, title, editCol) {
    closePicker();
    var LIMIT = 500, toItem = function (o) { return { v: o.v, n: o.n, add: !!o.add, f: fold(o.v) }; };
    var items = opts.map(toItem), shown = [], curAll = [], hi = 0, trash = false, pend = null, busy = false, note = "", sheet = false, w0 = window.innerWidth;
    var multi = false, sel = {}, ask = false;               // multi＝まとめて選ぶ（チェックボックス）モード／sel＝チェックした候補／ask＝まとめて削除の確認中
    var ed = editCol && S.chEdit && S.chEdit[editCol] ? editCol : null;
    var back = h("div", { class: "pt-pk-back" });
    var q = h("input", { type: "search", class: "pt-pk-q", placeholder: "ことばを入力して候補を絞り込み", "aria-label": (title || "候補") + "を絞り込む", autocomplete: "off", spellcheck: "false" });
    var list = h("div", { class: "pt-pk-list", role: "listbox", "aria-label": title || "候補" }), info = h("div", { class: "pt-pk-info muted" });
    var kids = [q, info], newInp = null, addBtn = null, trashBtn = null, multiBtn = null, bar = null;
    if (ed) {
      bar = h("div", { class: "pt-pk-bar" }); bar.hidden = true; kids.push(bar);
    }
    kids.push(list);
    if (ed) {
      newInp = h("input", { type: "text", class: "pt-pk-new", placeholder: "新しい候補を入力して「追加」", maxlength: "200", "aria-label": (title || "候補") + "に新しい候補を追加", autocomplete: "off", spellcheck: "false" });
      addBtn = h("button", { type: "button", class: "btn pt-pk-add", text: "追加", onclick: function () { submitNew(); } });
      multiBtn = h("button", { type: "button", class: "btn pt-pk-multi", onclick: function () { multi = !multi; sel = {}; ask = false; pend = null; note = ""; draw(true); } });
      trashBtn = h("button", { type: "button", class: "btn pt-pk-trash", onclick: function () { trash = !trash; pend = null; ask = false; sel = {}; note = ""; q.value = ""; hi = 0; draw(); } });
      kids.push(h("div", { class: "pt-pk-foot" }, h("div", { class: "pt-pk-addrow" }, newInp, addBtn), h("div", { class: "pt-pk-links" }, multiBtn, trashBtn)));
    }
    var pop = h("div", { class: "pt-pk", role: "dialog", "aria-label": (title || "候補") + "の選択" }, kids);
    function removedItems() { return S.chEdit[ed].removed.slice().sort(cmpChoice).map(function (v) { return { v: v, n: 0, add: false, f: fold(v) }; }); }
    function picked() { return Object.keys(sel); }
    // チェックの付け外しでは一覧を作り直さない（スクロールの位置を保つ）
    function refreshSel() {
      Array.prototype.forEach.call(list.children, function (row) { if (row._v === undefined) return; var on = !!sel[row._v]; row.classList.toggle("picked", on); var c = row.querySelector(".pt-pk-chk"); if (c) c.checked = on; });
      drawBar();
    }
    function toggle(v) { if (sel[v]) delete sel[v]; else sel[v] = true; ask = false; refreshSel(); }
    function drawBar() {
      if (!bar) return;
      bar.hidden = !multi; if (!multi) return;
      var n = picked().length; bar.replaceChildren();
      if (ask && !trash) {
        bar.append(h("div", { class: "pt-pk-ctext" }, h("b", { text: "選んだ " + n + " 件" }), "を、この候補の一覧から消しますか？（すでに技に入っている値は、そのまま残ります）"),
          h("div", { class: "pt-pk-cbtns" },
            h("button", { type: "button", class: "btn danger pt-pk-bulk-ok", text: "まとめて消す", onclick: function () { removeMany(); } }),
            h("button", { type: "button", class: "btn pt-pk-bulk-no", text: "やめる", onclick: function () { ask = false; drawBar(); } })));
        bar.classList.add("asking"); return;
      }
      bar.classList.remove("asking");
      bar.append(h("button", { type: "button", class: "btn pt-pk-selall", text: "表示中をすべて選ぶ", onclick: function () { curAll.forEach(function (it) { sel[it.v] = true; }); ask = false; refreshSel(); } }),
        h("button", { type: "button", class: "btn pt-pk-selnone", text: "選択を外す", onclick: function () { sel = {}; ask = false; refreshSel(); } }),
        h("span", { class: "pt-pk-count", text: "選んだ " + n + " 件" }),
        trash ? h("button", { type: "button", class: "btn primary pt-pk-bulk-restore", text: "選んだ " + n + " 件を戻す", disabled: n ? null : true, onclick: function () { restoreMany(); } })
              : h("button", { type: "button", class: "btn danger pt-pk-bulk-del", text: "選んだ " + n + " 件を削除", disabled: n ? null : true, onclick: function () { ask = true; drawBar(); } }));
    }
    // keep＝一覧のスクロール位置を保つ（削除の確認・削除のあとなど）。検索のことばを変えたときなどは先頭へ戻す
    function draw(keep) {
      var top0 = list.scrollTop, w = fold(q.value).trim().split(/\s+/).filter(Boolean), src = trash ? removedItems() : items;
      var all = src.filter(function (it) { return w.every(function (x) { return it.f.indexOf(x) >= 0; }); });
      curAll = all; shown = all.slice(0, LIMIT); if (hi >= shown.length) hi = Math.max(0, shown.length - 1);
      var live = {}; src.forEach(function (it) { live[it.v] = 1; }); Object.keys(sel).forEach(function (v) { if (!live[v]) delete sel[v]; });      // 一覧から無くなった候補のチェックは外す
      list.replaceChildren();
      shown.forEach(function (it, i) {
        var row, chk = ed && multi ? h("input", { type: "checkbox", class: "pt-pk-chk", checked: sel[it.v] ? true : null, "aria-label": "「" + it.v + "」を選ぶ", onclick: function (ev) { ev.stopPropagation(); }, onchange: function () { toggle(it.v); } }) : null;
        if (ed && !trash && pend === it.v) {          // 削除していいか、その場で確かめる
          row = h("div", { class: "pt-pk-item pt-pk-confirm", "data-i": i },
            h("div", { class: "pt-pk-ctext" }, h("b", { text: "「" + it.v + "」" }), "を、この候補の一覧から消しますか？" + (it.n ? "（すでに " + it.n + " 件の技に入っている値は、そのまま残ります）" : "")),
            h("div", { class: "pt-pk-cbtns" },
              h("button", { type: "button", class: "btn danger pt-pk-del-ok", text: "消す", onclick: function (ev) { ev.stopPropagation(); removeValue(it.v); } }),
              h("button", { type: "button", class: "btn pt-pk-del-no", text: "やめる", onclick: function (ev) { ev.stopPropagation(); pend = null; draw(true); } })));
        } else if (trash) {
          row = h("div", { class: "pt-pk-item" + (multi && sel[it.v] ? " picked" : ""), "data-i": i, onclick: multi ? function () { toggle(it.v); } : null }, chk, h("span", { class: "pt-pk-v", text: it.v }),
            multi ? null : h("button", { type: "button", class: "btn pt-pk-restore", text: "戻す", "aria-label": "「" + it.v + "」を候補に戻す", onclick: function (ev) { ev.stopPropagation(); addValue(it.v, false); } }));
        } else {
          row = h("div", { class: "pt-pk-item" + (i === hi ? " on" : "") + (multi && sel[it.v] ? " picked" : ""), role: "option", "aria-selected": String(i === hi), "data-i": i,
            onclick: function () { if (multi) toggle(it.v); else pick(it); }, onmousemove: function () { if (hi !== i) { hi = i; mark(); } } },
            chk, h("span", { class: "pt-pk-v", text: it.v }), it.add ? h("span", { class: "pt-pk-tag", text: "追加" }) : null, h("span", { class: "pt-pk-n muted", text: it.n > 1 ? "×" + it.n : "" }),
            ed ? h("button", { type: "button", class: "pt-pk-del", text: "削除", title: "この候補を一覧から消す", "aria-label": "「" + it.v + "」を候補から削除", onclick: function (ev) { ev.stopPropagation(); pend = it.v; ask = false; draw(true); var cf = list.querySelector(".pt-pk-confirm"); if (cf) cf.scrollIntoView({ block: "nearest" }); } }) : null);
        }
        row._v = it.v; list.appendChild(row);
      });
      var head = note ? note + "　" : "";
      info.textContent = head + (trash ? (!src.length ? "削除した候補はありません" : !all.length ? "一致する候補がありません" : "削除した候補 " + all.length + " 件（" + (multi ? "チェックして「戻す」" : "「戻す」") + "で、候補に戻せます）")
        : !items.length ? "候補がありません" : !all.length ? "一致する候補がありません（入力欄には、そのまま自由に書けます）" : (all.length > LIMIT ? all.length + " 件中、先頭の " + LIMIT + " 件を表示（ことばを足すと絞れます）" : all.length + " 件") + "　数字 → 英語 → 日本語の順");
      if (ed) {
        var nr = S.chEdit[ed].removed.length; trashBtn.textContent = trash ? "← 候補の一覧に戻る" : "削除した候補を見る（" + nr + " 件）"; trashBtn.hidden = !trash && !nr;
        multiBtn.textContent = (trash ? "まとめて戻す" : "まとめて削除") + (multi ? "をやめる" : "（チェックで選ぶ）"); multiBtn.hidden = !src.length; multiBtn.setAttribute("aria-pressed", String(multi));
        drawBar();
      }
      list.scrollTop = keep ? top0 : 0;
    }
    function mark() { Array.prototype.forEach.call(list.children, function (e, i) { e.classList.toggle("on", i === hi); e.setAttribute("aria-selected", String(i === hi)); }); var e = list.children[hi]; if (e) e.scrollIntoView({ block: "nearest" }); }
    function pick(it) { var f = onPick; closePicker(); f(it.v); }
    // ---- 追加・削除（サーバーに保存して、全端末で同じ候補にする）
    function reload() { items = choices(ed).map(toItem); }
    function setBusy(b) { busy = b; pop.classList.toggle("busy", b); addBtn.disabled = b; }
    async function run(fn) { if (busy) return; setBusy(true); try { await fn(); } finally { if (PK && PK.pop === pop) setBusy(false); } }
    function submitNew() {
      var v = newInp.value.trim();
      if (!v) { note = "追加する候補を入力してください"; draw(true); newInp.focus(); return; }
      if (v.length > 200) { note = "長すぎます（200文字までです）"; draw(true); return; }
      var dup = items.filter(function (it) { return it.v === v; })[0];
      if (dup) { note = "「" + v + "」は、すでに候補にあります"; trash = false; sel = {}; ask = false; q.value = v; hi = 0; draw(); return; }
      addValue(v, true);
    }
    function addValue(v, fromInput) {
      return run(async function () {
        var back0 = S.chEdit[ed].removed.indexOf(v) >= 0;
        try { await choiceOp("add", ed, v); } catch (e) { note = "追加できませんでした：" + e.message; draw(true); return; }
        if (!PK || PK.pop !== pop) return;
        reload(); pend = null; note = "「" + v + "」を" + (back0 ? "候補に戻しました" : "候補に追加しました");
        if (fromInput) { newInp.value = ""; trash = false; sel = {}; ask = false; q.value = v; hi = 0; }        // 追加した候補がすぐ見えるよう、絞り込み欄にも入れる
        draw(!fromInput);
        if (!trash) { var at = shown.map(function (it) { return it.v; }).indexOf(v); if (at >= 0) { hi = at; mark(); } }
      });
    }
    function removeValue(v) {
      return run(async function () {
        try { await choiceOp("remove", ed, v); } catch (e) { note = "削除できませんでした：" + e.message; pend = null; draw(true); return; }
        if (!PK || PK.pop !== pop) return;
        reload(); pend = null; delete sel[v]; note = "「" + v + "」を候補から削除しました（下の「削除した候補を見る」で戻せます）"; draw(true);
      });
    }
    function removeMany() {                                   // チェックした候補を、まとめて削除（サーバーへは1回で保存）
      var vs = picked(); if (!vs.length) return;
      return run(async function () {
        try { await choiceOp("remove", ed, vs); } catch (e) { note = "削除できませんでした：" + e.message; ask = false; draw(true); return; }
        if (!PK || PK.pop !== pop) return;
        reload(); pend = null; sel = {}; ask = false; note = vs.length + " 件を候補から削除しました（下の「削除した候補を見る」で戻せます）"; draw(true);
      });
    }
    function restoreMany() {                                  // 削除した候補のうち、チェックしたものをまとめて戻す
      var vs = picked(); if (!vs.length) return;
      return run(async function () {
        try { await choiceOp("add", ed, vs); } catch (e) { note = "戻せませんでした：" + e.message; draw(true); return; }
        if (!PK || PK.pop !== pop) return;
        reload(); sel = {}; note = vs.length + " 件を候補に戻しました"; draw(true);
      });
    }
    function place() {
      var r = anchor.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight;
      sheet = vw <= 640;
      if (sheet) { pop.style.cssText = "left:8px;right:8px;bottom:8px;max-height:" + Math.round(vh * 0.72) + "px"; back.classList.add("sheet"); return; }
      var w = Math.min(Math.max(r.width, 360), vw - 16), left = Math.max(8, Math.min(r.left, vw - w - 8)), below = vh - r.bottom - 8, above = r.top - 8;
      var down = below >= 260 || below >= above, room = (down ? below : above) - 4, h2 = Math.max(160, Math.min(ed ? 520 : 380, room)), top = down ? Math.min(r.bottom + 4, vh - h2 - 8) : Math.max(8, r.top - 4 - h2);
      pop.style.cssText = "left:" + left + "px;top:" + top + "px;width:" + w + "px;max-height:" + h2 + "px";
    }
    var t0 = Date.now(), typing = function (ev) { return ev.isComposing || ev.keyCode === 229; };       // 日本語入力の変換を確定する Enter は、操作として扱わない
    var p = { back: back, pop: pop, anchor: anchor, close: closePicker,
      onScroll: function (ev) { if (sheet || Date.now() - t0 < 400) return; if (!pop.contains(ev.target)) closePicker(); },       // 開いた直後の（ボタンを画面内に出すための）スクロールでは閉じない／スマホは画面下の固定表示なので、キーボードによるずれでは閉じない
      onResize: function () { if (sheet && window.innerWidth === w0) { place(); return; } closePicker(); },                          // スマホでキーボードが出て縦の長さだけ変わったときは閉じない
      onKey: function (ev) {
        if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); closePicker(); }
        else if (ev.key === "ArrowDown") { ev.preventDefault(); if (!trash && hi < shown.length - 1) { hi++; mark(); } }
        else if (ev.key === "ArrowUp") { ev.preventDefault(); if (!trash && hi > 0) { hi--; mark(); } }
        else if (ev.key === "Enter" && !typing(ev) && document.activeElement === q) { ev.preventDefault(); if (!trash && !multi && shown[hi]) pick(shown[hi]); }
        else if (ev.key === "Enter" && !typing(ev) && newInp && document.activeElement === newInp) { ev.preventDefault(); submitNew(); }
      } };
    PK = p; q.addEventListener("input", function () { hi = 0; pend = null; ask = false; note = ""; draw(); });
    back.addEventListener("mousedown", function (ev) { if (ev.target === back) { ev.preventDefault(); closePicker(); } });
    back.appendChild(pop); document.body.appendChild(back); place(); draw();
    document.addEventListener("keydown", p.onKey, true); window.addEventListener("scroll", p.onScroll, true); window.addEventListener("resize", p.onResize);
    q.focus();
  }
  function setAns(m, col, v) { m.a = m.a || {}; if (v === "") delete m.a[col]; else m.a[col] = v; touch(); }
  function form(m) {
    var c = S.cur, i = c.sel, g = h("div", { class: "grid" });
    var field = function (label, ctrl, extra) { g.append(h("div", { class: "lab", text: label }), ctrl, extra || h("span")); };
    field("技名", h("input", { value: m.name, oninput: function (ev) { m.name = ev.target.value; touch(); var b = $("#mlist button[aria-pressed=true] span:nth-child(2)"); if (b) b.textContent = m.name; } }));
    field("読み", h("input", { value: m.y || "", oninput: function (ev) { if (ev.target.value) m.y = ev.target.value; else delete m.y; touch(); } }));
    g.append(h("div", { class: "lab muted", text: "各列の答え" }), h("div", { class: "muted", text: "入力欄の候補は、全キャラの「同じ列」に今ある値です（自由に書き換えられます）。ヒット・カウンター・壁やられ・ギミックは、候補の追加・削除もできます" }), h("div", { class: "muted", text: "対象外" }));
    S.cols.concat([{ id: "ci", label: "コマンド表示用(ci)" }]).forEach(function (col) {
      var v = (m.a && m.a[col.id]) || "", ctrl;
      var offBox = h("label", { class: "chk off" }, h("input", { type: "checkbox", checked: (m.off || []).indexOf(col.id) >= 0 ? true : null, onchange: function (ev) { m.off = (m.off || []).filter(function (x) { return x !== col.id; }); if (ev.target.checked) m.off.push(col.id); touch(); } }), "対象外");
      if (col.id === "ci") offBox = h("span");
      if (MULTI[col.id]) {
        var ta = h("textarea", { rows: "2", oninput: function (ev) { setAns(m, col.id, ev.target.value); } }); ta.value = v;
        var addBtn = h("button", { type: "button", class: "btn pt-pk-btn", "data-col": col.id, text: "候補から行を追加…（検索できます）", onclick: function (ev) {
          openPicker(ev.currentTarget, choices(col.id), function (val) { ta.value = ta.value ? ta.value.replace(/\n+$/, "") + "\n" + val : val; setAns(m, col.id, ta.value); }, col.label, col.id); } });
        ctrl = h("div", null, ta, addBtn);
      } else {
        var inp = h("input", { value: v, oninput: function (ev) { setAns(m, col.id, ev.target.value); } });
        var pkBtn = h("button", { type: "button", class: "btn pt-pk-btn", "data-col": col.id, text: "候補 ▾", title: "候補から選ぶ（検索できます）", "aria-label": col.label + "の候補を開く",
          onclick: function (ev) { openPicker(ev.currentTarget, choices(col.id), function (val) { inp.value = val; setAns(m, col.id, val); }, col.label); } });
        ctrl = h("div", { class: "pt-pk-field" }, inp, pkBtn);
      }
      field(col.label, ctrl, offBox);
    });
    // タグ
    var tg = h("div", { class: "tags" }), auto = autoTags(m), tokens = (m.t || "").split(/[,，\s]+/).filter(Boolean);
    var known = {}; S.tags.forEach(function (t) { known[t.id] = 1; }); EXTRA_T.forEach(function (t) { known[t[0]] = 1; });
    var stateOf = function (id) { return tokens.indexOf("-" + id) >= 0 ? "off" : tokens.indexOf(id) >= 0 ? "on" : "auto"; };
    var all = S.tags.map(function (t) { return [t.id, t.label, t.full]; }).concat(EXTRA_T.map(function (t) { return [t[0], t[1], t[1]]; }));
    all.forEach(function (t) {
      if (t[0] === "gn" || t[0] === "gu") return;     // 取得・消費は下の「取得・消費」欄（tg）で入れる
      var sel = h("select", { onchange: function (ev) { setTag(m, t[0], ev.target.value); } },
        h("option", { value: "auto", text: "自動付与" }), h("option", { value: "on", text: "付与" }), h("option", { value: "off", text: "解除" }));
      sel.value = stateOf(t[0]);
      tg.appendChild(h("div", { class: "t", title: t[2] }, sel, h("span", { text: t[1] + (auto[t[0]] ? "（自動判定あり）" : "") })));
    });
    g.append(h("div", { class: "lab", text: "タグ（t）" }), tg, h("span"));
    var other = tokens.filter(function (x) { return !known[x.replace(/^-/, "")]; }).join(",");
    field("その他のタグ指定", h("input", { value: other, placeholder: "例：dl,wy（上にない指定。英数字とカンマ）", onchange: function (ev) { setOtherTokens(m, ev.target.value); } }));
    var ta2 = h("textarea", { rows: "2", placeholder: "1行に1つ。例：スネークアイを取得／ガンマチャージを消費", oninput: function (ev) { var v = ev.target.value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean).join("|"); if (v) m.tg = v; else delete m.tg; touch(); } });
    ta2.value = (m.tg || "").split("|").join("\n");
    field("取得・消費（tg）", ta2);
    field("強化状態（ss）", h("input", { value: m.ss || "", placeholder: "例：スネークアイ保有時", oninput: function (ev) { if (ev.target.value) m.ss = ev.target.value; else delete m.ss; touch(); } }));
    var bm = baseOf(c.id).moves.find(function (x) { return x.k === m.k; });
    return h("div", null, g, h("div", { class: "row", style: "margin-top:12px" },
      h("span", { class: "muted", text: "固定ID k=" + m.k + (bm ? "" : "（元データに無い新しい技）") }), h("span", { style: "flex:1" }),
      reservedMoveId(c, m.k) ? h("button", { type: "button", class: "btn", text: "欠番に入った技を修正", onclick: function () { repairReservedMoveId(c, m); } }) : null,
      h("button", { type: "button", class: "btn", text: "↑", title: "上へ", disabled: i === 0, onclick: function () { move(i, -1); } }),
      h("button", { type: "button", class: "btn", text: "↓", title: "下へ", disabled: i === c.moves.length - 1, onclick: function () { move(i, 1); } }),
      h("button", { type: "button", class: "btn", text: "複製", onclick: function () { var n = clone(m); n.k = nextK(); n.name = m.name + "（コピー）"; c.moves.splice(i + 1, 0, n); c.sel = i + 1; touch(); renderEditor(); } }),
      bm ? h("button", { type: "button", class: "btn", text: "この技を元データに戻す", onclick: function () { if (confirm("この技を元データの内容に戻します。")) { c.moves[i] = clone(bm); touch(); renderEditor(); } } }) : null,
      h("button", { type: "button", class: "btn danger", "data-pt-action": "delete", text: "削除", onclick: function () { if (!confirm("「" + m.name + "」を削除します（保存・公開するまで反映されません）。")) return; c.moves.splice(i, 1); c.sel = Math.min(i, c.moves.length - 1); touch(); renderEditor(); } })));
  }
  function move(i, d) { var a = S.cur.moves, j = i + d; if (j < 0 || j >= a.length) return; var t = a[i]; a[i] = a[j]; a[j] = t; S.cur.sel = j; touch(); renderEditor(); }
  function autoTags(m) { try { var o = clone(m); delete o.t; var r = {}; S.win.moveInfo(o).tags.forEach(function (t) { r[t.id] = 1; }); return r; } catch (_) { return {}; } }
  function effectiveTags(m) { try { var r = {}; S.tags.forEach(function (t) { r[t.id] = false; }); S.win.moveInfo(clone(m)).tags.forEach(function (t) { r[t.id] = true; }); return r; } catch (_) { return {}; } }
  function setTag(m, id, state) {
    var tokens = (m.t || "").split(/[,，\s]+/).filter(Boolean).filter(function (x) { return x !== id && x !== "-" + id; });
    if (state === "on") tokens.push(id); else if (state === "off") tokens.push("-" + id);
    if (tokens.length) m.t = tokens.join(","); else delete m.t;
    touch(); renderEditor();
  }
  function setOtherTokens(m, text) {
    var known = {}; S.tags.forEach(function (t) { known[t.id] = 1; }); EXTRA_T.forEach(function (t) { known[t[0]] = 1; });
    var keep = (m.t || "").split(/[,，\s]+/).filter(Boolean).filter(function (x) { return known[x.replace(/^-/, "")]; });
    var extra = text.split(/[,，\s]+/).filter(Boolean);
    if (extra.some(function (x) { return !/^-?[A-Za-z0-9]+$/.test(x); })) { banner("warn", "タグ指定は、英数字とカンマ（先頭に - を付けると解除する指定）だけで書いてください。"); return; }
    var all = extra.concat(keep); if (all.length) m.t = all.join(","); else delete m.t;
    touch(); renderEditor();
  }

  // ------------------------------------------------------------ プレビュー
  function schedulePreview(ms) { clearTimeout(S.pvTimer); S.pvTimer = setTimeout(postPreview, ms); }
  function postPreview() {
    var c = S.cur; if (!c) return;
    var msg = { type: "pt-preview", char: c.id, moves: c.moves };
    [S.win, S.spWin].forEach(function (w) { if (w) { try { w.postMessage(msg, location.origin); } catch (_) {} } });
  }

  // ------------------------------------------------------------ 管理者の一覧
  // Desktop: comparison table / Mobile: each account as a full-width card.
  // Keeping the toolbar mounted preserves the keyboard/focus while filtering on phones.
  var USERS_PAGE_SIZES = [25, 50, 100], usersRequest = 0, usersSearchTimer = null;
  function usersPageSize() { return USERS_PAGE_SIZES.indexOf(S.usersLimit) >= 0 ? S.usersLimit : 50; }
  var ACT_LABEL = { active: "アクティブ", recent: "最近", dormant: "休眠", unknown: "記録なし" };
  var ACT_CLASS = { active: "badge pub", recent: "badge", dormant: "badge stale", unknown: "badge" };
  var ACT_TIP = { active: "7日以内に利用", recent: "30日以内に利用（7日より前）", dormant: "30日以上利用なし", unknown: "利用の記録がありません（記録の開始前から使っていない、またはまだ一度も使っていない）" };
  var USERS_SORTS = [
    ["default|", "標準（管理者が先・登録順）"], ["last_access|desc", "最終アクセス：新しい順"], ["last_access|asc", "最終アクセス：古い順"],
    ["created|desc", "登録日：新しい順"], ["created|asc", "登録日：古い順"], ["name|asc", "名前：昇順"], ["name|desc", "名前：降順"], ["id|asc", "PROJECT T ID順"]];
  var USERS_STATUS = [["all", "全員"], ["active", "アクティブ"], ["recent", "最近"], ["dormant", "休眠"], ["unknown", "記録なし"], ["unknown_used", "記録なし・利用歴あり"], ["unknown_never", "記録なし・未使用"], ["contact", "要連絡"]];
  var USERS_PROVIDERS = [["", "すべて"], ["discord", "Discord"], ["google", "Google"]];
  function activityBadge(u) {
    var a = u.activity || "unknown", d = u.unknown_detail;
    if (a === "unknown" && d) {
      var used = d.past_use === "used";
      return h("span", { class: "badge", title: used ? "最終アクセスの記録はありませんが、Recorder端末" + d.devices + "台・試合" + d.matches + "件の利用歴があります（記録の開始前から使っていた可能性）" : "登録だけで、端末も試合の記録もありません（一度も使っていない可能性）",
        text: used ? "記録なし・利用歴あり" : "記録なし・未使用" });
    }
    return h("span", { class: ACT_CLASS[a] || "badge", title: ACT_TIP[a] || "", text: ACT_LABEL[a] || "記録なし" });
  }
  function accessText(u) {
    if (!u.last_access_at) {
      var d = u.unknown_detail;
      return h("span", { class: "muted", text: d && d.past_use === "used" && d.trace_at ? "記録なし（形跡：" + fmtAt(d.trace_at) + "）" : "記録なし" });
    }
    return h("span", { title: "サイト：" + (fmtAt(u.last_site_at) || "記録なし") + "　Recorder：" + (fmtAt(u.last_recorder_at) || "記録なし"),
      text: fmtAgo(u.last_access_at) + "（" + fmtAt(u.last_access_at) + "）" });
  }
  var usersNote = function (kind, text) {
    if (S.usersMsg) S.usersMsg.replaceChildren(text ? h("div", { class: "banner " + kind, text: text }) : "");
  };
  async function copyAdminText(value, button) {
    try {
      if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(value);
      button.textContent = "コピー済み";
      button.setAttribute("aria-label", "コピーしました");
      setTimeout(function () {
        if (button.isConnected) { button.textContent = "コピー"; button.setAttribute("aria-label", "IDをコピー"); }
      }, 1600);
    } catch (_) { usersNote("err", "コピーできませんでした。IDを長押ししてコピーしてください。"); }
  }
  function copyUserIdButton(value, label) {
    var b = h("button", { type: "button", class: "btn pt-copy", "aria-label": label, title: label,
      text: "コピー", onclick: function () { copyAdminText(value, b); } });
    return b;
  }
  function identityStatus(u) {
    if (!u.tekken_id) return h("span", { class: "badge", text: "未連携" });
    return h("span", { class: u.tekken_id_enabled ? "badge pub" : "badge stale", text: u.tekken_id_enabled ? "有効" : "無効" });
  }
  function roleAction(u, mine) {
    if (u.is_admin && mine)
      return h("button", { type: "button", class: "btn", disabled: true, title: "自分自身の管理者権限は解除できません", text: "自分の権限は変更不可" });
    return u.is_admin
      ? h("button", { type: "button", class: "btn danger", "data-revoke": u.project_t_id, text: "管理者を解除",
          onclick: function () { changeRole(u.project_t_id, "revoke"); } })
      : h("button", { type: "button", class: "btn", "data-grant": u.project_t_id, text: "管理者にする",
          onclick: function () { changeRole(u.project_t_id, "grant"); } });
  }
  function noteBadges(u) {
    var out = [];
    if (u.contact_needed) out.push(h("span", { class: "badge stale", text: "要連絡" }));
    if (u.has_note) out.push(h("span", { class: "badge", text: "メモあり" }));
    return out;
  }
  function detailButton(u) {
    return h("button", { type: "button", class: "btn", "data-detail": u.project_t_id, text: "詳細", onclick: function () { openUserDetail(u.project_t_id); } });
  }
  function userField(label, content, extraClass) {
    return h("div", { class: "pt-user-field" + (extraClass ? " " + extraClass : "") },
      h("dt", { text: label }), h("dd", null, content));
  }
  function userCard(u) {
    var mine = u.project_t_id === S.me.project_t_id;
    return h("article", { class: "pt-user-card", "aria-label": (u.display_name || "名前なし") + " のアカウント" },
      h("div", { class: "pt-user-head" },
        h("div", null, h("div", { class: "pt-user-name", text: u.display_name || "（名前なし）" }), noteBadges(u),
          mine ? h("div", { class: "pt-user-self", text: "ログイン中のアカウント" }) : null),
        h("span", { class: u.is_admin ? "badge pub" : "badge", text: u.is_admin ? "管理者" : "一般" })),
      h("dl", { class: "pt-user-fields" },
        userField("TEKKEN ID", h("div", { class: "pt-user-id-row" },
          u.tekken_id ? h("code", { text: u.tekken_id }) : h("span", { class: "muted", text: "未連携" }),
          u.tekken_id ? identityStatus(u) : null,
          u.tekken_id ? copyUserIdButton(u.tekken_id, "TEKKEN IDをコピー") : null)),
        userField("PROJECT T ID", h("div", { class: "pt-user-id-row" },
          h("code", { text: u.project_t_id }), copyUserIdButton(u.project_t_id, "PROJECT T IDをコピー"))),
        h("div", { class: "pt-user-extra" },
          userField("ログイン方法", u.providers && u.providers.length ? u.providers.join("・") : "不明"),
          userField("登録日", fmtAt(u.created_at) || "不明"),
          userField("最終アクセス", accessText(u)),
          userField("状態", activityBadge(u)))),
      h("div", { class: "pt-user-action" }, detailButton(u), roleAction(u, mine)));
  }
  function userRow(u) {
    var mine = u.project_t_id === S.me.project_t_id;
    return h("tr", null,
      h("td", null, h("code", { text: u.project_t_id })),
      h("td", null, u.tekken_id ? h("code", { text: u.tekken_id }) : h("span", { class: "muted", text: "未連携" })),
      h("td", null, identityStatus(u)),
      h("td", null, (u.display_name || "（名前なし）") + " ", noteBadges(u)),
      h("td", { text: (u.providers || []).join("・") }),
      h("td", { text: fmtAt(u.created_at) }),
      h("td", null, accessText(u)),
      h("td", null, activityBadge(u)),
      h("td", null, h("span", { class: u.is_admin ? "badge pub" : "badge", text: u.is_admin ? "管理者" : "一般" })),
      h("td", null, h("div", { class: "pt-row-actions" }, detailButton(u), roleAction(u, mine))));
  }
  // ブロックしたIDを入力した人の連携アカウント（Google・Discord・YouTube）。押すと、その人の PROJECT T ID の詳細（ユーザー管理）へ飛ぶ
  function jumpToUser(pid) { setTab("users"); return openUserDetail(pid); }
  function userHash(pid) { return "#user=" + encodeURIComponent(pid); }
  function accountLinks(people) {
    if (!people.length) return [h("span", {class:"muted", text:"—"})];
    return people.map(function (p) {
      var accts = p.accounts && p.accounts.length ? p.accounts : [{kind:"連携なし", name:""}];
      var box = h("div", {class:"pt-block-person"});
      accts.forEach(function (a) {
        var label = a.kind + (a.name ? "：" + a.name : "");
        if (!p.exists) { box.appendChild(h("span", {class:"muted", text:label + "（ユーザー削除済み）"})); box.appendChild(document.createTextNode(" ")); return; }
        box.appendChild(h("a", {href:userHash(p.project_t_id), class:"pt-block-acct", "data-pt-user":p.project_t_id,
          title:"PROJECT T ID " + p.project_t_id + (p.display_name ? "（" + p.display_name + "）" : "") + " の詳細を開く", text:label,
          onclick:function (ev) { ev.preventDefault(); history.replaceState(null, "", userHash(p.project_t_id)); jumpToUser(p.project_t_id); }}));
        box.appendChild(document.createTextNode(" "));
      });
      return box;
    });
  }
  function openUserFromHash() {
    var m = /^#user=([A-Za-z0-9_-]{1,64})$/.exec(location.hash);
    if (m) jumpToUser(decodeURIComponent(m[1]));
    return !!m;
  }

  function buildTekkenBlocks() {
    var id = h("input", {type:"text", maxlength:"80", "aria-label":"TEKKEN ID", placeholder:"TEKKEN ID"});
    var memo = h("textarea", {maxlength:"1000", "aria-label":"非公開メモ", placeholder:"非公開メモ（任意）"});
    var list = h("div"), msg = h("p", {role:"status"}), busy = false;
    var path = "/api/v1/admin/tekken-blocks";
    async function run(action, body) {
      if (busy) return;
      busy = true; msg.textContent = "";
      try {
        if (action) await api(path + action, {method:"POST", body:body});
        var data = await api(path, {fresh:true});
        list.replaceChildren();
        // 表にする：TEKKEN ID｜名前（メモ）｜ブロックした日｜入力回数｜入力日時①②…（新しい順。①が最新）｜解除。入力のあるIDを上に、最後の入力が新しい順
        var blocks = data.blocks.slice().sort(function (a, b) {
          return (b.last_attempt_at || "").localeCompare(a.last_attempt_at || "") || (a.tekken_id < b.tekken_id ? -1 : 1);
        });
        if (blocks.length) {
          var cols = 0; blocks.forEach(function (r) { cols = Math.max(cols, (r.attempts || []).length); });
          var head = [h("th", {text:"TEKKEN ID"}), h("th", {text:"名前（メモ）"}), h("th", {text:"ブロックした日"}), h("th", {text:"入力回数"}), h("th", {text:"連携しようとしたアカウント"})];
          for (var k = 0; k < cols; k++) head.push(h("th", {text:"入力日時" + String.fromCharCode(0x2460 + k)}));
          head.push(h("th", {text:""}));
          var body = blocks.map(function (row) {
            var hist = row.attempts || [];
            var tds = [h("td", null, h("code", {text:row.tekken_id})), h("td", {text:row.note || ""}), h("td", {text:fmtAt(row.created_at)}),
              h("td", {text:String(row.attempt_count || 0), "data-pt-block-attempts":row.tekken_id}), h("td", {"data-pt-block-accounts":row.tekken_id}, accountLinks(row.people || []))];
            for (var k = 0; k < cols; k++) {
              var x = hist[k];
              tds.push(x ? h("td", {title:x.via + "　" + (x.display_name || "名前なし") + "　" + (x.project_t_id || "不明")},
                fmtAt(x.at), h("div", {class:"muted", text:x.via + (x.display_name ? "・" + x.display_name : "")})) : h("td", {text:""}));
            }
            tds.push(h("td", null, h("button", {type:"button", text:"解除", onclick:function () {
              if (confirm("このIDの登録制限を解除しますか？")) run("/delete", {tekken_id:row.tekken_id});
            }})));
            return h("tr", null, tds);
          });
          var shown = cols < 10 ? "" : "（入力日時は、新しい10件まで）";
          list.appendChild(h("p", {class:"muted", text:"入力日時は新しい順で、①が最新です。入力のあるIDを上に並べています。" + shown}));
          list.appendChild(h("div", {class:"tw"}, h("table", {"data-pt-block-table":"1"}, h("thead", null, h("tr", null, head)), h("tbody", null, body))));
        }
        if (!data.blocks.length) list.textContent = "登録なし";
        if (action === "") return;
        if (action === "/add") { id.value = ""; memo.value = ""; }
      } catch(e) { list.replaceChildren(); msg.textContent = e.message; }
      finally { busy = false; }
    }
    var add = h("button", {type:"button", text:"ブロック登録", onclick:async function () {
      if (busy || !id.value.trim() || !confirm("このIDの新規登録を拒否しますか？")) return;
      busy = true;
      try { await api(path, {method:"POST", body:{tekken_id:id.value,note:memo.value}}); id.value=""; memo.value=""; }
      catch(e) { msg.textContent=e.message; busy=false; return; }
      busy=false; await run(null);
    }});
    return h("details", {class:"card", ontoggle:function(ev){if(ev.target.open) run(null);}},
      h("summary", {text:"TEKKEN ID登録ブロック"}), id, memo, add,
      h("button", {type:"button",text:"一覧更新",onclick:function(){run(null);}}), msg, list);
  }
  function buildUsersUI() {
    var input = h("input", { type: "search", id: "ptUsersSearch", autocomplete: "off",
      placeholder: "名前・PROJECT T ID・TEKKEN ID・連携名（空白で複数語）", "aria-label": "ユーザーを検索",
      oninput: function (ev) {
        S.usersQuery = ev.target.value.trim();
        S.usersOffset = 0;
        clearTimeout(usersSearchTimer);
        usersSearchTimer = setTimeout(function () { loadUsers(); }, 320);
      },
      onkeydown: function (ev) {
        if (ev.key === "Enter") {
          ev.preventDefault(); clearTimeout(usersSearchTimer);
          S.usersQuery = ev.target.value.trim(); S.usersOffset = 0;
          loadUsers();
        }
      } });
    input.value = S.usersQuery || "";
    var chips = {};
    var chipButtons = USERS_STATUS.map(function (s) {
      var b = h("button", { type: "button", class: "btn pt-chip", "data-status": s[0], "aria-pressed": s[0] === (S.usersStatus || "all") ? "true" : "false",
        text: s[1], onclick: function () { setUsersStatus(s[0]); } });
      chips[s[0]] = b; return b;
    });
    var sortSelect = h("select", { id: "ptUsersSort", "aria-label": "並び替え", onchange: function (ev) {
      var v = ev.target.value.split("|"); S.usersSort = v[0]; S.usersOrder = v[1] || ""; S.usersOffset = 0; loadUsers(undefined, true);
    } }, USERS_SORTS.map(function (o) { return h("option", { value: o[0], text: o[1] }); }));
    sortSelect.value = (S.usersSort || "default") + "|" + (S.usersOrder || "");
    var grantInput = h("input", { type: "text", id: "grantId", autocomplete: "off",
      placeholder: "PROJECT T ID（36文字）", "aria-label": "管理者にするPROJECT T ID" });
    var grantBtn = h("button", { type: "button", class: "btn", id: "grantBtn", text: "管理者権限を付与",
      onclick: function () { var v = grantInput.value.trim(); if (v) changeRole(v, "grant"); } });
    grantInput.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); grantBtn.click(); } });
    var counter = h("span", { class: "pt-users-count" });
    var warning = h("div", { class: "banner warn", id: "adminCountWarn", hidden: true });
    var message = h("div", { id: "usersMsg", role: "status", "aria-live": "polite" });
    var resultLabel = h("p", { class: "pt-users-result-label", role: "status" });
    var provSelect = h("select", { id: "ptUsersProv", "aria-label": "ログイン方法で絞り込み", onchange: function (ev) {
      S.usersProvider = ev.target.value; S.usersOffset = 0; loadUsers(undefined, true);
    } }, USERS_PROVIDERS.map(function (o) { return h("option", { value: o[0], text: o[1] }); }));
    provSelect.value = S.usersProvider || "";
    var limitSelect = h("select", { id: "ptUsersLimit", "aria-label": "表示件数", onchange: function (ev) {
      S.usersLimit = parseInt(ev.target.value, 10); S.usersOffset = 0; loadUsers(undefined, true);
    } }, USERS_PAGE_SIZES.map(function (n) { return h("option", { value: String(n), text: n + "件" }); }));
    limitSelect.value = String(usersPageSize());
    var statsPanel = buildStatsPanel();
    var tableBody = h("tbody");
    var sortHeads = {};
    var table = h("table", { "aria-label": "管理者とTEKKEN IDの一覧" },
      h("thead", null, h("tr", null,
        [["PROJECT T ID"], ["TEKKEN ID"], ["連携状態"], ["名前", "name"], ["ログイン方法"], ["登録日", "created"], ["最終アクセス", "last_access"], ["状態"], ["権限"], ["操作"]].map(function (c) {
          if (!c[1]) return h("th", { text: c[0] });
          var b = h("button", { type: "button", class: "pt-sort-head", "data-sort": c[1], "data-label": c[0], text: c[0], onclick: function () { toggleUsersSort(c[1]); } });
          sortHeads[c[1]] = b;
          return h("th", { "aria-sort": "none" }, b);
        }))),
      tableBody);
    var cards = h("div", { class: "pt-users-cards", "aria-label": "ユーザー一覧" });
    var empty = h("p", { class: "pt-users-empty", hidden: true, text: "該当するユーザーはいません。" });
    var pages = h("div", { class: "pt-users-pagination" });
    S.usersMsg = message;
    S.usersUI = { chips: chips, sortSelect: sortSelect, sortHeads: sortHeads, search: input, count: counter, warn: warning, msg: message,
      label: resultLabel, tbody: tableBody, cards: cards, empty: empty, pages: pages };
    sec.users.replaceChildren(h("div", { class: "card" },
      h("div", { class: "pt-users-title" }, h("h2", { text: "ユーザー管理" }), counter),
      warning, message, buildTekkenBlocks(),
      h("div", { class: "pt-users-controls" },
        h("div", { class: "pt-users-search" }, h("label", { for: "ptUsersSearch", text: "ユーザーを検索" }), input),
        h("details", { class: "pt-users-grant" },
          h("summary", { text: "管理者を追加する" }),
          h("div", { class: "row" }, grantInput, grantBtn))),
      h("div", { class: "pt-users-filters" },
        h("div", { class: "pt-users-chips", role: "group", "aria-label": "状態で絞り込み" }, chipButtons),
        h("div", { class: "pt-users-sort" }, h("label", { for: "ptUsersSort", text: "並び替え" }), sortSelect),
        h("div", { class: "pt-users-sort" }, h("label", { for: "ptUsersProv", text: "ログイン方法" }), provSelect),
        h("div", { class: "pt-users-sort" }, h("label", { for: "ptUsersLimit", text: "表示件数" }), limitSelect)),
      statsPanel,
      h("details", { class: "pt-users-policy" },
        h("summary", { text: "管理者の運用ルール" }),
        h("p", { text: "管理者アカウントは二段階認証（2FA）を有効にし、アカウントを共有せず、必要以上に権限を付与しないでください。自分自身と最後の管理者は解除できません。" })),
      resultLabel,
      h("div", { class: "pt-users-desktop tw" }, table), cards, empty, pages));
  }
  // ---- 推移グラフ（新規登録・サイトを使った人数）
  var SVGNS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs) { var e = document.createElementNS(SVGNS, tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); return e; }
  function barChart(title, days, values, color, note) {
    var W = 640, H = 170, L = 30, B = 22, T = 8, max = Math.max.apply(null, values.concat([1])), n = values.length, bw = (W - L - 6) / n;
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": title, class: "pt-chart" });
    [0, 0.5, 1].forEach(function (f) {
      var y = T + (H - T - B) * (1 - f), g = svgEl("line", { x1: L, x2: W, y1: y, y2: y, stroke: "currentColor", "stroke-opacity": "0.15" }); svg.appendChild(g);
      var tx = svgEl("text", { x: L - 4, y: y + 4, "text-anchor": "end", "font-size": "10", fill: "currentColor", "fill-opacity": "0.7" }); tx.textContent = Math.round(max * f); svg.appendChild(tx);
    });
    values.forEach(function (v, i) {
      var hgt = (H - T - B) * v / max, r = svgEl("rect", { x: L + i * bw + 1, y: H - B - hgt, width: Math.max(1, bw - 2), height: hgt, fill: color });
      var tt = svgEl("title"); tt.textContent = days[i] + "：" + v + "人"; r.appendChild(tt); svg.appendChild(r);
    });
    [0, Math.floor(n / 2), n - 1].forEach(function (i) {
      var tx = svgEl("text", { x: L + i * bw + bw / 2, y: H - 6, "text-anchor": i === 0 ? "start" : i === n - 1 ? "end" : "middle", "font-size": "10", fill: "currentColor", "fill-opacity": "0.7" });
      tx.textContent = days[i].slice(5); svg.appendChild(tx);
    });
    return h("div", { class: "pt-chart-box" }, h("h4", { text: title }), svg, note ? h("p", { class: "muted", text: note }) : null);
  }
  function buildStatsPanel() {
    var body = h("div", { class: "pt-stats-body" }), range = 30;
    var sel = h("select", { "aria-label": "期間", onchange: function (ev) { range = parseInt(ev.target.value, 10); load(); } },
      [14, 30, 90].map(function (n) { return h("option", { value: String(n), text: "直近" + n + "日", selected: n === 30 }); }));
    async function load() {
      body.replaceChildren(h("p", { class: "muted", text: "読み込み中…" }));
      try {
        var s = await api("/api/v1/admin/users/stats?days=" + range), sum = s.registered.reduce(function (a, b) { return a + b; }, 0);
        body.replaceChildren(
          h("p", { text: "この期間の新規登録：" + sum + "人　／　登録の合計：" + s.users_total + "人" }),
          barChart("日ごとの新規登録（人）", s.days, s.registered, "#4aa3ff"),
          barChart("日ごとにサイトを使った人数（人）", s.days, s.active, "#3ecf8e",
            s.active_since ? "この記録は " + s.active_since + " から始まっています（それより前は数えていません）。" : "記録はこれから貯まります。"));
      } catch (e) { body.replaceChildren(h("p", { class: "err", text: "取得できませんでした：" + e.message })); }
    }
    var d = h("details", { class: "pt-users-stats", ontoggle: function () { if (d.open) load(); } },
      h("summary", { text: "登録・利用の推移（グラフ）" }), h("div", { class: "row" }, h("label", { text: "期間 " }), sel), body);
    return d;
  }
  // ---- ユーザー詳細（ダイアログ）とメモ
  async function openUserDetail(pid) {
    var dlg = document.getElementById("ptUserDetail");
    if (!dlg) {
      dlg = h("dialog", { id: "ptUserDetail", class: "pt-detail", "aria-label": "ユーザー詳細" });
      document.body.appendChild(dlg);
      dlg.addEventListener("click", function (ev) { if (ev.target === dlg) dlg.close(); });
    }
    dlg.replaceChildren(h("p", { text: "読み込み中…" }));
    if (!dlg.open) dlg.showModal();
    try {
      var d = await api("/api/v1/admin/users/" + encodeURIComponent(pid) + "/detail");
      renderUserDetail(dlg, d);
    } catch (e) {
      dlg.replaceChildren(h("p", { class: "err", text: "取得できませんでした：" + e.message }), h("button", { type: "button", class: "btn pt-close-pin", "aria-label": "閉じる", text: "閉じる", onclick: function () { dlg.close(); } }));
    }
  }
  function renderUserDetail(dlg, d) {
    function kv(k, v) { return h("div", { class: "pt-user-field" }, h("dt", { text: k }), h("dd", null, v)); }
    var accounts = (d.accounts || []).map(function (a) { return a.provider + (a.username ? "（" + a.username + "）" : "") + "　連携：" + (fmtAt(a.linked_at) || "不明"); });
    var devs = (d.devices || []).map(function (x) { return h("li", { text: x.name + (x.enabled ? "" : "（無効）") + "　登録：" + (fmtAt(x.created_at) || "不明") + "　最終通信：" + (fmtAt(x.last_seen_at) || "なし") }); });
    var ta = h("textarea", { rows: "4", maxlength: "1000", "aria-label": "管理者メモ", placeholder: "運営用のメモ（本人には見えません・1000文字まで）" }); ta.value = d.note || "";
    var cb = h("input", { type: "checkbox", id: "ptNoteContact" }); cb.checked = !!d.contact_needed;
    var msg = h("p", { class: "muted", role: "status" });
    var save = h("button", { type: "button", class: "btn", "data-pt-action": "save", text: "メモを保存", onclick: async function () {
      save.disabled = true; msg.textContent = "保存中…";
      try { await api("/api/v1/admin/users/" + encodeURIComponent(d.project_t_id) + "/note", { method: "PUT", body: { note: ta.value, contact_needed: cb.checked } });
        msg.textContent = "保存しました。"; loadUsers(undefined, true); }
      catch (e) { msg.textContent = "保存できませんでした：" + e.message; }
      save.disabled = false;
    } });
    dlg.replaceChildren(
      h("h3", { text: (d.display_name || "（名前なし）") + " の詳細" }),
      h("dl", { class: "pt-user-fields" },
        kv("PROJECT T ID", h("code", { text: d.project_t_id })),
        kv("TEKKEN ID", d.tekken_id ? d.tekken_id + "（" + (d.tekken_id_enabled ? "有効" : "無効") + "）" : "未連携"),
        kv("権限", d.is_admin ? "管理者" : "一般"),
        kv("登録日", fmtAt(d.created_at) || "不明"),
        kv("最終アクセス", accessText(d)), kv("状態", activityBadge(d)),
        kv("サイトを使った日数", String(d.active_days || 0) + "日（記録開始以降）"),
        kv("試合の記録", d.match_count + "件" + (d.last_match_at ? "（最新の登録：" + fmtAt(d.last_match_at) + "）" : "")),
        kv("録画", d.recording_count + "件")),
      h("h4", { text: "ログイン方法" }), accounts.length ? h("ul", null, accounts.map(function (a) { return h("li", { text: a }); })) : h("p", { class: "muted", text: "なし" }),
      h("h4", { text: "Recorder 端末" }), devs.length ? h("ul", null, devs) : h("p", { class: "muted", text: "なし" }),
      h("h4", { text: "管理者メモ" }), ta,
      h("label", { class: "pt-note-contact", for: "ptNoteContact" }, cb, " 連絡が必要"),
      d.note_updated_at ? h("p", { class: "muted", text: "最終更新：" + fmtAt(d.note_updated_at) }) : null,
      h("div", { class: "row" }, save, h("button", { type: "button", class: "btn pt-close-pin", "aria-label": "閉じる", text: "閉じる", onclick: function () { dlg.close(); } })), msg);
  }
  function setUsersStatus(s) { S.usersStatus = s; S.usersOffset = 0; loadUsers(undefined, true); }
  function toggleUsersSort(col) {
    // 同じ列をもう一度押すと、昇順と降順が入れ替わる。別の列は、最終アクセスと登録日は新しい順、名前は昇順から
    var firstDesc = col === "last_access" || col === "created";
    if (S.usersSort === col) S.usersOrder = S.usersOrder === "asc" ? "desc" : "asc";
    else { S.usersSort = col; S.usersOrder = firstDesc ? "desc" : "asc"; }
    S.usersOffset = 0; loadUsers(undefined, true);
  }
  function syncUsersControls(r) {
    var ui = S.usersUI, sc = r.status_counts || {}, all = (sc.active || 0) + (sc.recent || 0) + (sc.dormant || 0) + (sc.unknown || 0);
    USERS_STATUS.forEach(function (s) {
      var b = ui.chips[s[0]], n = s[0] === "all" ? all : (sc[s[0]] || 0);
      b.textContent = s[1] + " " + n;
      b.setAttribute("aria-pressed", s[0] === (S.usersStatus || "all") ? "true" : "false");
    });
    var key = (S.usersSort || "default") + "|" + (S.usersOrder || ""), has = USERS_SORTS.some(function (o) { return o[0] === key; });
    ui.sortSelect.value = has ? key : "";                                          // 見出しの押下で、選択肢にない組み合わせになったとき
    Object.keys(ui.sortHeads).forEach(function (c) {
      var th = ui.sortHeads[c].parentNode, on = S.usersSort === c, dir = on ? (S.usersOrder || "desc") : "";
      th.setAttribute("aria-sort", on ? (dir === "asc" ? "ascending" : "descending") : "none");
      ui.sortHeads[c].textContent = ui.sortHeads[c].getAttribute("data-label") + (on ? (dir === "asc" ? " ▲" : " ▼") : "");
    });
  }
  async function loadUsers(q, keepNote, offset) {
    if (!S.usersUI) buildUsersUI();
    if (typeof q === "string") {
      S.usersQuery = q.trim();
      S.usersOffset = 0;
      S.usersUI.search.value = q;
    }
    if (typeof offset === "number") S.usersOffset = Math.max(0, offset);
    if (!keepNote) usersNote("", "");
    var ui = S.usersUI, seq = ++usersRequest;
    ui.label.textContent = "ユーザーを読み込み中…";
    var query = (S.usersQuery || "").slice(0, 64), skip = S.usersOffset || 0;
    try {
      var url = "/api/v1/admin/users?limit=" + usersPageSize() + "&offset=" + skip + (query ? "&q=" + encodeURIComponent(query) : "")
        + (S.usersStatus && S.usersStatus !== "all" ? "&status=" + encodeURIComponent(S.usersStatus) : "")
        + (S.usersProvider ? "&provider=" + encodeURIComponent(S.usersProvider) : "")
        + (S.usersSort && S.usersSort !== "default" ? "&sort=" + encodeURIComponent(S.usersSort) + (S.usersOrder ? "&order=" + encodeURIComponent(S.usersOrder) : "") : "");
      var r = await api(url);
      if (seq !== usersRequest) return;
      ui.count.textContent = (query || S.usersProvider || (S.usersStatus && S.usersStatus !== "all")) ? "該当 " + r.total + " 人 ／ 管理者 " + r.admins + " 人" : "登録 " + r.total + " 人 ／ 管理者 " + r.admins + " 人";
      syncUsersControls(r);
      ui.warn.hidden = r.admins >= 2;
      if (!ui.warn.hidden) ui.warn.textContent = "管理者が" + r.admins + "人だけです。予備の管理者をもう1人置くことをおすすめします。";
      ui.tbody.replaceChildren.apply(ui.tbody, r.users.map(userRow));
      ui.cards.replaceChildren.apply(ui.cards, r.users.map(userCard));
      ui.empty.hidden = r.users.length !== 0;
      ui.label.textContent = r.total ? (skip + 1) + "～" + (skip + r.users.length) + " 件を表示（全 " + r.total + " 件）" : "検索結果はありません";
      var page = Math.floor(skip / usersPageSize()) + 1, totalPages = Math.max(1, Math.ceil(r.total / usersPageSize()));
      ui.pages.replaceChildren(
        h("button", { type: "button", class: "btn", disabled: skip === 0, text: "前のページ",
          onclick: function () { loadUsers(undefined, false, skip - usersPageSize()); } }),
        h("span", { class: "muted", text: page + " / " + totalPages + " ページ" }),
        h("button", { type: "button", class: "btn", disabled: skip + r.users.length >= r.total, text: "次のページ",
          onclick: function () { loadUsers(undefined, false, skip + usersPageSize()); } }));
    } catch (e) {
      if (seq === usersRequest) {
        ui.label.textContent = "ユーザーを取得できませんでした";
        usersNote("err", e.message);
      }
    }
  }
  // 付与・解除前には対象アカウントを必ずサーバーから読み直す。
  async function changeRole(pid, act) {
    var u;
    try { u = await api("/api/v1/admin/users/" + encodeURIComponent(pid)); }
    catch (e) { return usersNote("err", e.status === 404 ? "その PROJECT T ID のユーザーは見つかりませんでした。" : e.message); }
    var has = function (p) { return (u.providers || []).indexOf(p) >= 0 ? "連携あり" : "連携なし"; };
    var others = (u.providers || []).filter(function (p) { return p !== "discord" && p !== "google"; });
    var dl = h("dl", { class: "who-dl", id: "targetInfo" },
      h("dt", { text: "PROJECT T ID" }), h("dd", null, h("code", { text: u.project_t_id })),
      h("dt", { text: "TEKKEN ID" }), h("dd", { text: u.tekken_id || "未連携" }),
      h("dt", { text: "連携状態" }), h("dd", { text: u.tekken_id ? (u.tekken_id_enabled ? "有効" : "無効") : "未連携" }),
      h("dt", { text: "表示名" }), h("dd", { text: u.display_name || "（名前なし）" }),
      h("dt", { text: "Discord" }), h("dd", { text: has("discord") }),
      h("dt", { text: "Google" }), h("dd", { text: has("google") }),
      others.length ? [h("dt", { text: "その他" }), h("dd", { text: others.join("・") })] : null,
      h("dt", { text: "いまの権限" }), h("dd", { text: u.is_admin ? "管理者" : "一般" }));
    if (act === "grant" && u.is_admin) return usersNote("ok", "このユーザーは、すでに管理者です。");
    if (act === "revoke" && !u.is_admin) return usersNote("ok", "このユーザーは、管理者ではありません。");
    var ok = act === "grant"
      ? await confirmModal("管理者権限の付与", [MSG_GRANT_CONFIRM, dl, "管理者は技チェックシートを編集・公開できます。付与先は二段階認証（2FA）を有効にしたアカウントにしてください。"], "管理者権限を付与する", true)
      : await confirmModal("管理者権限の解除", ["このユーザーから管理者権限を外しますか？", dl], "管理者権限を解除する", true);
    if (!ok) return;
    try {
      var result = await api("/api/v1/admin/users/" + encodeURIComponent(u.project_t_id) + "/" + act, { method: "POST" });
      usersNote("ok", result.changed ? (act === "grant" ? "管理者にしました。" : "管理者から外しました。") : "変更はありませんでした（すでにその状態です）。");
    } catch (e) { usersNote("err", e.message); }
    loadUsers(undefined, true);
  }

  // ------------------------------------------------------------ 操作の記録
  async function loadAudit() {
    var box = sec.audit; box.replaceChildren(h("div", { class: "muted", text: "読み込み中…" }));
    try {
      var r = await api("/api/v1/admin/audit?limit=200"), tb = h("tbody");
      r.entries.forEach(function (a) {
        var det = a.details ? Object.keys(a.details).map(function (k) { return k + "=" + a.details[k]; }).join(" ") : "";
        var tr = h("tr", null, h("td", { text: fmtAt(a.at) }), h("td", { text: ACTION_JA[a.action] || a.action }), h("td", null, h("code", { text: shortId(a.actor) })),
          h("td", null, a.target ? h("code", { text: shortId(a.target) }) : ""), h("td", { text: (a.object_type || "") + (a.object_id && a.object_type === "checksheet" ? "：" + a.object_id : "") }), h("td", { text: det }));
        ["日時","操作","した人","された人","対象","詳細"].forEach(function (label, i) { tr.children[i].dataset.label = label; });
        tb.appendChild(tr);
      });
      box.replaceChildren(h("div", { class: "card" }, h("b", { text: "操作の記録（新しい順・最大200件）" }),
        h("div", { class: "tw" }, h("table", { class: "pt-mobile-table" }, h("thead", null, h("tr", null, ["日時", "操作", "した人", "された人", "対象", "詳細"].map(function (t) { return h("th", { text: t }); }))), tb))));
    } catch (e) { box.replaceChildren(h("div", { class: "banner err", text: e.message })); }
  }

  // 後ろに並ぶ部品（defer）がすべて読み込まれてから起動する。先に /api/v1/me が返ると、部品が無いまま組み立てて画面が空になる
  if (document.readyState === "complete") boot(); else document.addEventListener("DOMContentLoaded", function () { boot(); }, { once: true });
})();
