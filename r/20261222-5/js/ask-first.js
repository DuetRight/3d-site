/* js/ask-first.js (2026-12-22): one script tag puts Morgan, the "Ask a question" chat panel (js/ask.js in this folder),
   on a page. Nothing else on the page changes, and the panel is fetched only when somebody reaches for it.

   Two kinds of page carry it:
   1. Pages whose own release already has a loader for the panel (js/site.js, js/dr3d-shell.js). Those loaders stand down
      when DRASK.open exists, so a stand-in is put there until the real panel arrives.
   2. The nine service pages (js/shared/chrome.js), where "Ask a question" opens a small contact card of their own
      (.ask-panel). Their handler sits on the button itself, so the press is taken before it gets there. If the panel
      can't load, the press is handed back and the page shows its own card, as it did before. */
(() => {
  'use strict';
  const api = (window.DRASK = window.DRASK || {});
  const self = document.currentScript && document.currentScript.src;
  if (api.open || api.held || !self || document.querySelector('script[src*="/js/ask.js"]')) return;
  let loading = null, handBack = false;
  const load = () => (loading = loading || new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = self.replace(/ask-first\.js(?:\?.*)?$/, 'ask.js?v=8c39ba30');
    s.onload = () => (api.open !== first ? ok() : s.onerror());
    s.onerror = () => { loading = null; s.remove(); no(new Error('panel')); };
    document.head.appendChild(s);
  }));
  function first(from, opts) {
    return load().then(() => api.open(from, opts), () => {
      if (opts && opts.fallback) opts.fallback(); else if (from && from.href) location.href = from.href;
    });
  }
  first.first = true;
  api.open = first;
  const askOf = (e) => (e.target && e.target.closest ? e.target.closest('[data-ask-open]') : null);
  const waiting = () => api.open === first;
  const plain = (e) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button);
  const ownCard = () => document.querySelector('.dr3d[data-dr-page] > .ask-panel');

  // 2. the service pages
  function take(e, k) {
    e.preventDefault(); e.stopImmediatePropagation();
    const menu = k.closest('.menu-panel'), shut = menu && menu.querySelector('[data-close]');
    if (shut) shut.click();                                   // the menu steps aside first; the button that opened it is where the visitor returns to
    api.open(menu ? document.querySelector('.menu-trigger') : k, {
      gesture: e.isTrusted, place: k.getAttribute('data-ask-place') || 'page',
      fallback: () => {                                       // hand the press back to the button's own handler, and to nobody above it
        k.closest('.dr3d').addEventListener('click', (x) => x.stopPropagation(), { once: true });
        handBack = true; try { k.click(); } finally { handBack = false; }
      },
    });
  }
  window.addEventListener('click', (e) => { const k = !handBack && plain(e) && askOf(e); if (k && ownCard()) take(e, k); }, true);
  window.addEventListener('keydown', (e) => { const k = e.key === ' ' && plain(e) && askOf(e); if (k && ownCard()) take(e, k); }, true);

  // 1. the rest
  document.addEventListener('pointerdown', (e) => { if (waiting() && askOf(e)) load().catch(() => {}); }, { passive: true });
  document.addEventListener('click', (e) => {
    const k = waiting() && askOf(e);
    if (!k || e.defaultPrevented || !plain(e)) return;
    e.preventDefault(); first(k, { gesture: e.isTrusted });
  });
  document.addEventListener('keydown', (e) => {
    const k = waiting() && e.key === ' ' && askOf(e);
    if (k) { e.preventDefault(); first(k, { gesture: e.isTrusted }); }
  });
})();
