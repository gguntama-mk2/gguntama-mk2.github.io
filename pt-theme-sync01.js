/* PROJECT T Theme_Sync01 — presentation only. Existing writers own persistence. */
(() => {
  'use strict';
  const root = document.documentElement;
  const analytics = root.dataset.ptStandalone === 'analytics';
  const key = 'tekken-checksheet-theme';
  const colors = Object.freeze({gold:'#0d0d10',navy:'#1a1c2c',heat:'#15110e',steel:'#0f141a',jade:'#0e1815',dojo:'#f3efe6'});
  const valid = value => Object.prototype.hasOwnProperty.call(colors, value);
  if (!analytics && (!root.hasAttribute('data-theme') || !/\/(?:pc|m|sp|match-stats|m-stats)\.html$/.test(location.pathname))) return;
  if (root.dataset.ptThemeSync === '1') return;
  root.dataset.ptThemeSync = '1';
  let active = valid(root.dataset.theme) ? root.dataset.theme : 'gold';
  function apply(value) {
    active = valid(value) ? value : 'gold';
    if (root.dataset.theme !== active) root.dataset.theme = active;
    const select = document.getElementById(analytics ? 'a-menu-theme' : 'theme');
    if (select && select.value !== active) select.value = active;
    if (analytics) {
      const dialog = document.getElementById('a-menu-dialog');
      if (dialog) dialog.dataset.menuTheme = active;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.content = colors[active];
    }
  }
  function restore() {
    try { apply(localStorage.getItem(key)); }
    catch (_) { apply(active); }
  }
  // Analytics gets its theme before the first stylesheet. No inline script or CSP relaxation.
  restore();
  function bind() {
    // Existing analytics/common menu change handlers remain the only storage writers.
    const select = document.getElementById(analytics ? 'a-menu-theme' : 'theme');
    if (select) select.addEventListener('change', () => {
      if (valid(select.value)) apply(select.value);
    });
    restore();
    window.addEventListener('pageshow', restore);
    window.addEventListener('storage', event => {
      if (event.key !== key && event.key !== null) return;
      try { if (event.storageArea !== localStorage) return; }
      catch (_) { return; }
      // Read latest value, not a possibly queued stale storage event.
      restore();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind, {once:true});
  else bind();
})();
