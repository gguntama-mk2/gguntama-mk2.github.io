/* PROJECT T：来場者の数を数える部品（全ページ共通。公開用の組み立てで各ページに入る）。
   送るのは「どのページか・PCかスマホか・今日はじめてか・どのサイトから来たか（サイト名だけ）・ダウンロードなどを押したか」だけ。
   名前・ID・Cookie・入力した内容は送らない。同じ人かどうかの判断は、このブラウザの中だけで行う。
   数えたくない端末は、アドレスの後ろに ?ptcount=off を付けて 1 回開く（戻すときは ?ptcount=on）。 */
(function () {
  "use strict";
  var KEY = "pt-visit1", OFF = "pt-visit-off", URL_ = "https://api.project-t-god.com/api/v1/visit", SITE = "www.project-t-god.com";
  if (location.hostname !== SITE || window.top !== window.self || navigator.webdriver) return;
  var get = function (s, k) { try { return s.getItem(k); } catch (e) { return null; } };
  var put = function (s, k, v) { try { s.setItem(k, v); return s.getItem(k) === v; } catch (e) { return false; } };
  var sw = /[?&]ptcount=(on|off)(?:&|$)/.exec(location.search);
  if (sw) {
    if (sw[1] === "off") put(localStorage, OFF, "1"); else try { localStorage.removeItem(OFF); } catch (e) { /* 保存できないブラウザ */ }
    var note = document.createElement("div");
    note.setAttribute("role", "status");
    note.textContent = sw[1] === "off" ? "この端末は、来場者の数に入れません。" : "この端末を、来場者の数に入れます。";
    note.style.cssText = "position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:2147483647;padding:12px 18px;border-radius:10px;background:#17191c;color:#fff;border:1px solid #d5d7db;font:15px/1.5 system-ui,sans-serif";
    var show = function () { document.body.appendChild(note); setTimeout(function () { note.remove(); }, 5000); };
    if (document.body) show(); else document.addEventListener("DOMContentLoaded", show, { once: true });
  }
  if (get(localStorage, OFF) === "1") return;

  var FILES = { "pc.html": "*", "m.html": "*", "sp.html": "*", "match-stats.html": "stats", "m-stats.html": "stats", "statistics.html": "statistics", "m-statistics.html": "statistics",
    "analytics.html": "analytics", "m-analytics.html": "analytics", "analytics-history-bf28.html": "analytics-old", "m-analytics-history-bf28.html": "analytics-old",
    "live.html": "live", "live-m.html": "live", "tools.html": "tools", "m-tools.html": "tools", "community-polls.html": "polls", "m-community-polls.html": "polls",
    "kaitai.html": "kaitai", "about.html": "about", "privacy.html": "privacy", "terms.html": "terms" };
  var file = location.pathname.split("/").pop(), kind = FILES[file];
  if (!kind) {                                         // 入口（index.html）は数えず、来た場所だけを開いた先のページへ渡す（このタブの中だけ）
    if ((file === "" || file === "index.html") && !get(sessionStorage, KEY)) put(sessionStorage, KEY + "-from", outside());
    return;
  }
  var root = document.documentElement;
  var phone = /^(m|sp|live-m|m-.*)\.html$/.test(file) || /iPhone|iPod|Android.+Mobile/.test(navigator.userAgent || "");
  var pageOf = function () { return kind === "*" ? (root.getAttribute("data-page") || "sheet") : kind; };

  /* 日本時間の日付・週（月曜始まり）・月 */
  function marks() {
    var t = new Date(Date.now() + 9 * 3600e3), day = t.toISOString().slice(0, 10), mon = new Date(t.getTime() - ((t.getUTCDay() + 6) % 7) * 864e5);
    return { d: day, w: mon.toISOString().slice(0, 10), m: day.slice(0, 7) };
  }
  function send(b, key, page) {
    var now = marks(), old = null;
    try { old = JSON.parse(get(localStorage, KEY)); } catch (e) { old = null; }
    if (!old || typeof old !== "object") old = {};
    var today = old.d === now.d, seen = today && Array.isArray(old.p) ? old.p : [];
    var next = { d: page || today ? now.d : old.d, w: page ? now.w : old.w, m: page ? now.m : old.m, p: seen.indexOf(key) < 0 ? seen.concat(key).slice(0, 60) : seen };
    if (!page && !today) next.p = [];
    /* 印を残せないブラウザでは、同じ人を何度も「はじめて」と数えないよう、見た回数だけを送る */
    if (put(localStorage, KEY, JSON.stringify(next))) {
      if (seen.indexOf(key) < 0) b.q = 1;
      if (page && !today) { b.n = 1; if (old.w !== now.w) b.w = 1; if (old.m !== now.m) b.m = 1; if (!old.d) b.a = 1; }
    }
    b.v = 1; b.d = phone ? "sp" : "pc";
    try {
      fetch(URL_, { method: "POST", body: JSON.stringify(b), credentials: "omit", keepalive: true, cache: "no-store", referrerPolicy: "no-referrer" }).catch(function () { });
    } catch (e) { /* 送れなくても、ページの動きには影響させない */ }
  }
  function outside() {                                 // 来た場所のサイト名だけ（アドレスの続きは使わない）
    try { var h = new URL(document.referrer).hostname.toLowerCase(); return h === SITE ? "" : h || "direct"; } catch (e) { return "direct"; }
  }
  function from() {
    if (get(sessionStorage, KEY)) return null;
    put(sessionStorage, KEY, "1");
    return get(sessionStorage, KEY + "-from") || outside();
  }
  var last = null, timer = 0;
  function page() {
    var p = pageOf();
    if (p === last) return;
    last = p;
    var b = { p: p }, r = from();
    if (r && (r === "direct" || /^(?=.{3,80}$)[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(r))) b.r = r;
    send(b, p, true);
  }
  function start() {
    if (document.prerendering) { document.addEventListener("prerenderingchange", start, { once: true }); return; }
    if (document.visibilityState === "hidden") { document.addEventListener("visibilitychange", start, { once: true }); return; }
    page();
    if (kind === "*") new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(page, 700); }).observe(root, { attributes: true, attributeFilter: ["data-page"] });
  }
  /* 押されたもの：Recorder のダウンロード、戦績ジェネレーターの「URLをコピー」 */
  function click(e) {
    if (!e.isTrusted || (e.type === "auxclick" && e.button !== 1)) return;
    var path = e.composedPath ? e.composedPath() : [e.target], tools = false, copy = false;
    for (var i = 0; i < path.length; i++) {
      var el = path[i];
      if (!el || el.nodeType !== 1) continue;
      if (el.tagName === "A") {
        var m = /^https:\/\/github\.com\/gguntama-mk2\/gguntama-mk2\.github\.io\/releases\/download\/(recorder-[A-Za-z0-9.-]{1,40})\/[^\/]+\.exe$/.exec(el.href);
        if (m) { var k = "dl:" + m[1].toLowerCase(); send({ e: k }, k, false); return; }
      }
      if (el.tagName === "BUTTON" && el.textContent === "URLをコピー") copy = true;
      if (el.id === "ptToolsObs") tools = true;
    }
    if (tools && copy && e.type === "click") send({ e: "gen:copy" }, "gen:copy", false);
  }
  window.addEventListener("click", click, true);
  window.addEventListener("auxclick", click, true);
  if (document.readyState === "complete") setTimeout(start, 0); else window.addEventListener("load", function () { setTimeout(start, 0); }, { once: true });
})();
