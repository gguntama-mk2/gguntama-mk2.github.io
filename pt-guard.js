/* 1) http で開かれたら https に切り替える  2) よそのサイトの枠の中では表示しない（なりすまし画面・誤クリックの防止） */
(function () {
  "use strict";
  if (location.protocol === "http:" && location.hostname === "www.project-t-god.com") {
    location.replace("https://" + location.host + location.pathname + location.search + location.hash);
    return;
  }
  if (window.top === window.self) return;
  var same = false;
  try { same = window.top.location.origin === location.origin; } catch (e) { same = false; }
  if (same) return;
  document.documentElement.style.setProperty("display", "none", "important");
  try { window.top.location.replace(location.href); } catch (e) { /* 移動できないときは、隠したままにする */ }
})();
