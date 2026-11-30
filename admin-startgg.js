(function () {
  "use strict";
  var API = location.hostname === "www.project-t-god.com" ? "https://api.project-t-god.com" : "";
  function el(id) { return document.getElementById(id); }
  function get(path) {
    return fetch(API + path, { credentials: "include", headers: { Accept: "application/json" } }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; });
    });
  }
  function say(node, text, bad) { node.textContent = text; node.className = bad ? "err" : ""; }
  function msg(r) { return r.status === 401 ? "ログインしてください。" : r.status === 403 ? "管理者のみ使えます。" : r.status === 404 ? "この機能は現在、無効です。" : "確認できませんでした。"; }
  get("/api/v1/admin/startgg/status").then(function (r) {
    if (r.status !== 200) { say(el("status"), msg(r), true); return; }
    say(el("status"), "状態: 有効（読み取り専用・外部通信なし）／APIトークン設定: " + (r.body.token_configured ? "あり" : "なし"), false);
  }).catch(function () { say(el("status"), "サーバーに接続できません。", true); });
  el("go").addEventListener("click", function () {
    get("/api/v1/admin/startgg/parse?url=" + encodeURIComponent(el("u").value.trim())).then(function (r) {
      if (r.status === 200) say(el("out"), "大会: " + r.body.tournament_slug + " ／ イベント: " + (r.body.event_slug || "（指定なし）"), false);
      else say(el("out"), r.status === 422 && typeof r.body.detail === "string" ? r.body.detail : msg(r), true);
    }).catch(function () { say(el("out"), "サーバーに接続できません。", true); });
  });
  function li(text) { var n = document.createElement("li"); n.textContent = text; return n; }
  el("fetch").addEventListener("click", function () {
    var list = el("list"); while (list.firstChild) list.removeChild(list.firstChild);
    say(el("info"), "取得中…", false);
    get("/api/v1/admin/startgg/lookup?url=" + encodeURIComponent(el("u").value.trim())).then(function (r) {
      var b = r.body;
      if (r.status !== 200) { say(el("info"), typeof b.detail === "string" ? b.detail : msg(r), true); return; }
      say(el("info"), "大会: " + (b.tournament || "-") + (b.event ? " ／ イベント: " + b.event : "") + " ／ 開催: " + (b.starts_at || "-") + (b.num_entrants != null ? " ／ 参加者数: " + b.num_entrants : ""), false);
      (b.events || []).forEach(function (e) { list.appendChild(li("イベント: " + e.name + "（参加者 " + (e.num_entrants == null ? "-" : e.num_entrants) + "）")); });
      (b.standings || []).forEach(function (s) { list.appendChild(li(s.placement + "位 " + s.entrant)); });
      if (!(b.standings || []).length) (b.entrants || []).forEach(function (e) { list.appendChild(li(e.name)); });
    }).catch(function () { say(el("info"), "サーバーに接続できません。", true); });
  });
})();
