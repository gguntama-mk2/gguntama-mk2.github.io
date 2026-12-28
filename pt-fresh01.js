/* PROJECT T：いま見えている内容が古くなっていないかを確かめ、古いときだけ知らせる部品（公開用の組み立てで各ページに入る）。
   サーバーに聞くのは「機能ごとの公開中の目印」だけ。だれが見ているかは送らない。勝手に読み直さないので、書きかけの内容は消えない。 */
(function () {
  "use strict";
  var API = "https://api.project-t-god.com/api/v1/public-revisions";
  if (location.hostname !== "www.project-t-god.com" || window.top !== window.self) return;
  var GAP = 60e3, EVERY = 300e3, base = null, last = 0, busy = false, hidden = "";
  var NAMES = { community: "プレイヤー・大会・予定", kaitai: "解体新書", images: "画像", combo_videos: "コンボの動画", move_icons: "技のアイコン", move_media: "技の動画", checksheet: "技の情報", punish: "確定反撃" };
  var ask = function () {
    return fetch(API, { credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer" }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return j && j.schema === 1 && j.rev && typeof j.rev === "object" ? j.rev : null; }).catch(function () { return null; });
  };
  /* 画面に実際に出ているプレイヤー・大会の版（部品がまだ動いていなければ null） */
  function shown() { var p = window.PTCommunityPublished; return p && typeof p.version === "number" ? p.version : null; }
  function check() {
    if (busy || document.visibilityState === "hidden" || Date.now() - last < (base ? GAP : 0)) return;
    busy = true; last = Date.now();
    ask().then(function (rev) {
      busy = false;
      if (!rev) return;
      if (!base) base = rev;
      var old = Object.keys(NAMES).filter(function (k) { return rev[k] !== null && base[k] !== null && rev[k] !== undefined && base[k] !== undefined && rev[k] !== base[k]; });
      if (typeof rev.community === "number") {                 // 目印どうしではなく、画面に出ている版そのものと比べる
        var v = shown(); old = old.filter(function (k) { return k !== "community" || v === null; });
        if (v !== null && v !== rev.community) old.unshift("community");
      }
      if (old.length) tell("新しい内容が公開されました（" + old.map(function (k) { return NAMES[k]; }).join("、") + "）。いまの画面は古い内容です。", JSON.stringify(rev));
      else if (failed()) tell("技の情報を受け取れませんでした。いまの画面は、最新ではないことがあります。", "failed");
      else close();
    });
  }
  /* 技の情報を受け取れなかったとき（通信が切れたなど）：元のデータのまま出ていることを知らせる */
  function failed() { var o = window.PTOVR; return !!o && (typeof o.missing === "function" ? o.missing() === true : o.status === "failed"); }
  // A modal must remain actionable even on small screens where the notification
  // overlaps its header. Keep the pending notice, not an extra request.
  var pending = null, watch = null, renderedSig = null;
  var MODALS = 'dialog[open],[role="dialog"][aria-modal="true"],[role="alertdialog"][aria-modal="true"]';
  function modalVisible() {
    return Array.from(document.querySelectorAll(MODALS)).some(function (d) {
      if (d.closest('[hidden],[inert],[aria-hidden="true"]') || !d.getClientRects().length) return false;
      var style = getComputedStyle(d);
      return style.visibility !== "hidden" && style.visibility !== "collapse";
    });
  }
  function related(n) {
    return n.nodeType === 1 && (n.matches(MODALS) || !!n.querySelector(MODALS));
  }
  function startWatch() {
    if (watch) return;
    watch = new MutationObserver(function (changes) {
      if (!pending) return;
      // Ignore the notice's own DOM changes and unrelated card/table updates.
      if (changes.some(function (m) {
        if (m.type === "attributes") {
          return m.attributeName === "role" || m.attributeName === "aria-modal" ||
            m.attributeName === "open" || related(m.target);
        }
        return Array.from(m.addedNodes).concat(Array.from(m.removedNodes)).some(related);
      })) showPending();
    });
    watch.observe(document.body, {subtree:true,childList:true,attributes:true,
      attributeFilter:["role","aria-modal","aria-hidden","open","hidden","inert","class","style"]});
  }
  function removeBar() {
    var b = document.getElementById("pt-fresh-bar");
    if (b) b.remove();
    renderedSig = null;
  }
  function close() {
    pending = null;
    if (watch) { watch.disconnect(); watch = null; }
    removeBar();
  }
  function showPending() {
    if (!pending) return;
    var bar = document.getElementById("pt-fresh-bar"), blocked = modalVisible();
    if (blocked) {
      // Removing the notice also removes its controls from keyboard traversal.
      if (bar) removeBar();
      return;
    }
    if (bar && renderedSig === pending.sig) return;
    removeBar();
    render(pending.message, pending.sig);
  }
  function tell(message, sig) {
    if (sig === hidden || !document.body) return;
    pending = {message:message, sig:sig};
    startWatch();
    showPending();
  }
  function render(message, sig) {
    var bar = document.createElement("div"), t = document.createElement("span"), go = document.createElement("button"), no = document.createElement("button");
    bar.id = "pt-fresh-bar"; bar.setAttribute("role", "status");
    bar.style.cssText = "position:fixed;left:12px;right:12px;top:calc(12px + env(safe-area-inset-top,0px));z-index:2147483645;margin:0 auto;max-width:640px;padding:12px 16px;border-radius:12px;background:#17191c;color:#fff;border:1px solid #ffd873;font:14px/1.6 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.5);display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center";
    t.style.cssText = "flex:1 1 240px"; t.textContent = message;
    [go, no].forEach(function (b) { b.type = "button"; b.style.cssText = "min-height:36px;padding:4px 16px;border-radius:8px;border:1px solid #d5d7db;background:#2b2f36;color:#fff;font:inherit;cursor:pointer"; });
    go.style.background = "#ffd873"; go.style.color = "#17191c"; go.textContent = "読み直す"; no.textContent = "あとで";
    go.addEventListener("click", function () { location.reload(); });
    no.addEventListener("click", function () { hidden = sig; close(); });
    bar.appendChild(t); bar.appendChild(go); bar.appendChild(no); document.body.appendChild(bar); renderedSig = sig;
  }
  function start() { setTimeout(function () { check(); setInterval(check, EVERY); }, 8000); }
  document.addEventListener("visibilitychange", check);
  window.addEventListener("pageshow", function (e) { if (e.persisted) check(); });
  if (document.readyState === "complete") start(); else window.addEventListener("load", start, { once: true });
})();
