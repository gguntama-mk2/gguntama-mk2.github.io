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
})();
