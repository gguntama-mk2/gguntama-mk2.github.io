(function () {
  'use strict';
  var el = document.getElementById('ptLoad');
  if (!el) return;
  var done = false;
  function hide() {
    if (done) return;
    done = true;
    el.classList.add('off');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 400);
  }
  function settle() {
    // Two frames after the page's own scripts have run, so the finished layout is what appears.
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (document.readyState === 'complete') { hide(); return; }
        window.addEventListener('load', hide, { once: true });
        setTimeout(hide, 1500);
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', settle, { once: true });
  else settle();
  setTimeout(hide, 8000);
})();
