/* PROJECT T：来場者の数を数える部品（全ページ共通。公開用の組み立てで各ページに入る）。
   送るのは「どのページか・PCかスマホか・今日はじめてか・どのサイトから来たか（サイト名だけ）・ダウンロードや便利ツールの保存・コピーなどを押したか」だけ。
   名前・ID・Cookie・入力した内容は送らない。同じ人かどうかの判断は、このブラウザの中だけで行う。
   ログイン中の人だけ、別に「どのページを・いつ・どれだけの時間見たか」を自分の API へ送る（下の trail。お知らせを出したあとから。ログインしていなければ残らない）。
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
  /* ログイン中の閲覧の記録。アドレスの全文や入力した内容は送らない。画面を見ていない時間は数えない */
  var trail = (function () {
    var TRAIL = "https://api.project-t-god.com/api/v1/trail", SEEN = "pt-trail-notice1", WAIT = "pt-trail-wait", LOGOUT_WAIT = 600e3;
    var cur = null, shown = 0, hiddenAt = 0;
    var ready = function () { return get(localStorage, SEEN) === "1"; };
    function secs() { return cur ? Math.floor((cur.ms + (shown ? Date.now() - shown : 0)) / 1000) : 0; }
    function post(v, t) {
      var n = ready() ? 1 : 0;
      try {
        return fetch(TRAIL, { method: "POST", body: JSON.stringify({ v: 1, k: v.k, p: v.p, d: phone ? "sp" : "pc", t: Math.min(t, 86400), n: n }), credentials: "include", keepalive: true, cache: "no-store", referrerPolicy: "no-referrer" })
          .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j) answer(j.on === true, n); }).catch(function () { });
      } catch (e) { /* 送れなくても、ページの動きには影響させない */ }
    }
    function answer(on, n) {
      if (!on) { put(sessionStorage, WAIT, String(Date.now())); cur = null; return; }      // ログインしていない：10分は送らない
      try { sessionStorage.removeItem(WAIT); } catch (e) { /* 保存できないブラウザ */ }
      if (!n) notice();
    }
    function key() { var a = new Uint8Array(10), o = ""; crypto.getRandomValues(a); for (var i = 0; i < 10; i++) o += ("0" + a[i].toString(16)).slice(-2); return o; }
    function open(p) {
      close();
      if (p !== "login" && Date.now() - Number(get(sessionStorage, WAIT) || 0) < LOGOUT_WAIT) return;
      cur = { k: key(), p: p, ms: 0, sent: 0 }; shown = document.visibilityState === "hidden" ? 0 : Date.now();
      post(cur, 0);
    }
    function close() { if (!cur) return; pause(); cur = null; }
    function pause() {
      if (!cur) return;
      if (shown) { cur.ms += Date.now() - shown; shown = 0; }
      var t = secs();
      if (t > cur.sent && ready()) { cur.sent = t; post(cur, t); }
    }
    function resume() {
      if (!cur || shown) return;
      if (Date.now() - hiddenAt > 1800e3) { open(cur.p); return; }                          // 30分以上あいたら、新しい閲覧として数える
      shown = Date.now();
    }
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") { hiddenAt = Date.now(); pause(); } else resume(); });
    window.addEventListener("pagehide", function () { hiddenAt = Date.now(); pause(); });
    window.addEventListener("pageshow", function (e) { if (e.persisted) resume(); });
    /* お知らせ：プライバシーポリシーの改定。出したあとから記録を始める */
    function notice() {
      if (document.getElementById("pt-trail-notice")) return;
      var box = document.createElement("div"), a = document.createElement("a"), b = document.createElement("button"), t = document.createElement("p");
      box.id = "pt-trail-notice"; box.setAttribute("role", "region"); box.setAttribute("aria-label", "お知らせ");
      box.style.cssText = "position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:2147483646;margin:0 auto;max-width:640px;padding:14px 16px;border-radius:12px;background:#17191c;color:#fff;border:1px solid #d5d7db;font:14px/1.65 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.5)";
      t.style.cssText = "margin:0 0 10px"; t.textContent = "プライバシーポリシーを改定しました。サイトの改善と安全のため、ログイン中に開いたページの種類・日時・見ていた時間を、アカウントと結び付けて最長90日間保存します。見られるのは運営者だけです。";
      a.href = "privacy.html"; a.textContent = "くわしく見る"; a.style.cssText = "color:#ffd873;margin-right:16px;text-decoration:underline";
      b.type = "button"; b.textContent = "閉じる"; b.style.cssText = "min-height:36px;padding:4px 18px;border-radius:8px;border:1px solid #d5d7db;background:#2b2f36;color:#fff;font:inherit;cursor:pointer";
      b.addEventListener("click", function () { box.remove(); });
      box.appendChild(t); box.appendChild(a); box.appendChild(b); document.body.appendChild(box);
      if (put(localStorage, SEEN, "1") && cur) { cur.ms = 0; cur.sent = 0; cur.k = key(); shown = document.visibilityState === "hidden" ? 0 : Date.now(); post(cur, 0); }
    }
    return { open: open };
  })();
  var last = null, timer = 0;
  function page() {
    var p = pageOf();
    if (p === last) return;
    last = p;
    var b = { p: p }, r = from();
    if (r && (r === "direct" || /^(?=.{3,80}$)[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(r))) b.r = r;
    send(b, p, true);
    trail.open(p);
  }
  function start() {
    if (document.prerendering) { document.addEventListener("prerenderingchange", start, { once: true }); return; }
    if (document.visibilityState === "hidden") { document.addEventListener("visibilitychange", start, { once: true }); return; }
    page();
    if (kind === "*") new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(page, 700); }).observe(root, { attributes: true, attributeFilter: ["data-page"] });
  }
  /* 押されたもの：Recorder のダウンロード */
  function click(e) {
    if (!e.isTrusted || (e.type === "auxclick" && e.button !== 1)) return;
    var path = e.composedPath ? e.composedPath() : [e.target];
    for (var i = 0; i < path.length; i++) {
      var el = path[i];
      if (!el || el.nodeType !== 1 || el.tagName !== "A") continue;
      var m = /^https:\/\/github\.com\/gguntama-mk2\/gguntama-mk2\.github\.io\/releases\/download\/(recorder-[A-Za-z0-9.-]{1,40})\/[^\/]+\.exe$/.exec(el.href);
      if (m) { var k = "dl:" + m[1].toLowerCase(); send({ e: k }, k, false); return; }
    }
  }
  /* 便利ツール：どのツールを開いたか、結果を保存・コピー・変換したか（ツールの種類だけ。作った内容・入力した文字は送らない）。
     ツールは枠（iframe）の中で動くため、枠の中の「押した」をここで受け取る。戦績ジェネレーターの「URLをコピー」は、前からの名前（gen:copy）で数える */
  var TOOLS = { "2": "generator", "6": "input", "7": "profile", "9": "tier", "10": "matchup", "11": "standings", "12": "thumbnail", "21": "usage", "22": "rank", "41": "notation" };
  var USE = /^(?:(?:PNG|JPEG)保存|画像をコピー|投稿文をコピー|画像付き共有を開く|X投稿画面を開く|表示専用(?:HTMLを保存|URLを生成)|共有URL|共有コード(?:を)?(?:生成|コピー)|共有内容コピー|設定共有URL生成|QR生成|コピー$|変換$|変換結果を使って逆変換)/;
  function tools() {
    var frame = document.getElementById("pt57Frame"), tool = "", seen = [];
    if (!frame) return;
    window.addEventListener("message", function (e) {
      if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data || e.data.pt31 !== "view") return;
      var next = Object.prototype.hasOwnProperty.call(TOOLS, e.data.id) ? TOOLS[e.data.id] : "";
      if (next === tool) return;
      tool = next;
      trail.open(tool ? "tool-" + tool : "tools");
      if (tool) send({ e: "tool:" + tool + ":open" }, "tool:" + tool + ":open", false);
    });
    function pressed(e) {
      if (!e.isTrusted || !tool || !e.target || !e.target.closest) return;
      var b = e.target.closest("button"), t = b && !b.disabled ? b.textContent.trim() : "";
      if (tool === "generator" ? t !== "URLをコピー" : !USE.test(t)) return;
      var k = tool === "generator" ? "gen:copy" : "tool:" + tool + ":use";
      send({ e: k }, k, false);
    }
    function watch(f) {                                // 枠と、その中の枠（戦績ジェネレーター）を見る
      var d; try { d = f.contentDocument; } catch (e) { return; }
      if (!d || seen.indexOf(d) >= 0) return;
      seen.push(d);
      d.addEventListener("click", pressed, true);
      d.addEventListener("load", function (e) { if (e.target && e.target.tagName === "IFRAME") watch(e.target); }, true);
      Array.prototype.forEach.call(d.querySelectorAll("iframe"), watch);
    }
    frame.addEventListener("load", function () { watch(frame); });
    if (frame.contentDocument && frame.contentDocument.readyState !== "loading" && frame.contentDocument.URL !== "about:blank") watch(frame);
  }
  if (kind === "tools") { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tools, { once: true }); else tools(); }
  window.addEventListener("click", click, true);
  window.addEventListener("auxclick", click, true);
  if (document.readyState === "complete") setTimeout(start, 0); else window.addEventListener("load", function () { setTimeout(start, 0); }, { once: true });
})();
