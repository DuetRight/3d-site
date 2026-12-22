/* js/ask-first.js (2026-12-18): puts the newer chat panel (js/ask.js in this folder) in front of the one a page's own
   release would load. One script tag per page; nothing else on the page changes. The panel itself is still fetched only
   when somebody reaches for "Ask a question".

   Every loader on the site (js/site.js, js/dr3d-shell.js) stands down when DRASK.open exists, so a stand-in is put there
   until the real panel arrives. If a visitor was quicker and the older panel is already here or on its way, it stays. */
(() => {
  'use strict';
  const api = (window.DRASK = window.DRASK || {});
  const self = document.currentScript && document.currentScript.src;
  if (api.open || api.held || !self || document.querySelector('script[src*="/js/ask.js"]')) return;
  let loading = null;
  const load = () => (loading = loading || new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = self.replace(/ask-first\.js(?:\?.*)?$/, 'ask.js?v=2d11f034');
    s.onload = () => (api.open !== first ? ok() : s.onerror());
    s.onerror = () => { loading = null; s.remove(); no(new Error('panel')); };
    document.head.appendChild(s);
  }));
  function first(from, opts) {
    return load().then(() => api.open(from, opts), () => { if (from && from.href) location.href = from.href; });
  }
  first.first = true;
  api.open = first;
  const askOf = (e) => (e.target && e.target.closest ? e.target.closest('[data-ask-open]') : null);
  const waiting = () => api.open === first;
  document.addEventListener('pointerdown', (e) => { if (waiting() && askOf(e)) load().catch(() => {}); }, { passive: true });
  document.addEventListener('click', (e) => {
    const k = waiting() && askOf(e);
    if (!k || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault(); first(k, { gesture: e.isTrusted });
  });
  document.addEventListener('keydown', (e) => {
    const k = waiting() && e.key === ' ' && askOf(e);
    if (k) { e.preventDefault(); first(k, { gesture: e.isTrusted }); }
  });
})();
