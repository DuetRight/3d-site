/* js/ask-first.js (2026-12-22, third kind of page 2026-12-24): one script tag puts Morgan, the "Ask a question" chat panel (js/ask.js in this folder),
   on a page. Nothing else on the page changes (kind 3 gets its button from here), and the panel is fetched only when somebody reaches for it.

   Three kinds of page carry it:
   1. Pages whose own release already has a loader for the panel (js/site.js, js/dr3d-shell.js). Those loaders stand down
      when DRASK.open exists, so a stand-in is put there until the real panel arrives.
   2. The nine service pages (js/shared/chrome.js), where "Ask a question" opens a small contact card of their own
      (.ask-panel). Their handler sits on the button itself, so the press is taken before it gets there. If the panel
      can't load, the press is handed back and the page shows its own card, as it did before.
   3. The older pages with the shared Webflow menu (.nav_wrap: blog posts, project pages, Contact and so on). They have no
      "Ask a question" in the bar, so it is added here: in the top bar where there is room, in the phone menu, and as a small
      button in the corner while the one in the bar can't be seen. Each is a link to Contact until the panel is there. */
(() => {
  'use strict';
  const api = (window.DRASK = window.DRASK || {});
  const self = document.currentScript && document.currentScript.src;
  if (api.open || api.held || !self || document.querySelector('script[src*="/js/ask.js"]')) return;
  let loading = null, handBack = false;
  const load = () => (loading = loading || new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = self.replace(/ask-first\.js(?:\?.*)?$/, 'ask.js?v=84f7a624');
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

  // 3. the older pages
  const ICO = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 5h16v11H10l-5 4v-4H4z'/%3E%3Cpath d='M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01'/%3E%3C/svg%3E")`;
  const WIDE = '(min-width: 1430px)';                         // from here the bar has room for it
  const CSS = `
a.dr-ask { display: none; box-sizing: border-box; margin: 0; text-decoration: none; white-space: nowrap; -webkit-tap-highlight-color: transparent; }
.dr-ask-ico { display: block; flex: none; width: 20px; height: 20px; background: currentColor; -webkit-mask: ${ICO} center / contain no-repeat; mask: ${ICO} center / contain no-repeat; }
@media ${WIDE} {
.nav_wrap a.dr-ask-bar { display: inline-flex; align-items: center; flex: none; gap: 8px; height: 42px; padding: 0 13px 0 11px; border: 1px solid rgba(255, 255, 255, .6); border-radius: 5px; color: #fff; font-size: 14px; font-weight: 600; line-height: 1; }
.nav_wrap a.dr-ask-bar:hover { border-color: #fff; background: rgba(255, 255, 255, .1); }
.nav_wrap a.dr-ask-bar[aria-expanded="true"] { border-color: #fff; background: rgba(255, 255, 255, .16); }
.nav_wrap a.dr-ask-bar:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
}
@media (max-width: 991px) {
.nav_wrap a.dr-ask-menu { display: flex; align-items: center; gap: 10px; color: #fff; white-space: normal; }
.nav_wrap a.dr-ask-menu .dr-ask-ico { width: 24px; height: 24px; margin: 0 2px; }
.nav_wrap a.dr-ask-menu:focus-visible { outline: 3px solid #fff; outline-offset: -3px; }
}
a.dr-ask.dr-ask-pin {
position: fixed; z-index: 996; right: calc(16px + env(safe-area-inset-right, 0px)); bottom: calc(16px + env(safe-area-inset-bottom, 0px));
display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 50px; min-width: 50px; padding: 0 18px 0 15px; border: 2px solid #037887; border-radius: 999px;
background: #FFFDFA; color: #025965; font-family: Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-size: 15px; font-weight: 700; line-height: 1; letter-spacing: normal;
box-shadow: 0 6px 20px rgba(15, 52, 56, .28); visibility: hidden; opacity: 0; transform: translateY(12px); transition: opacity .18s ease, transform .18s ease, visibility 0s linear .18s;
}
a.dr-ask.dr-ask-pin.is-on { visibility: visible; opacity: 1; transform: none; transition-delay: 0s; }
a.dr-ask.dr-ask-pin:hover { background: #E8F1EF; color: #025965; }
a.dr-ask.dr-ask-pin:focus-visible { outline: 3px solid #025965; outline-offset: 3px; }
a.dr-ask-pin .dr-ask-ico { width: 22px; height: 22px; }
@media (max-width: 599px) { a.dr-ask.dr-ask-pin.is-small { width: 50px; padding: 0; } a.dr-ask-pin.is-small .dr-ask-t { display: none; } }
@media (prefers-reduced-motion: reduce) { a.dr-ask.dr-ask-pin { transition: none; } }
@media print { a.dr-ask { display: none !important; } }`;
  function older() {
    const nav = document.querySelector('.nav_wrap');
    if (!nav || document.querySelector('.site-header, .dr3d[data-dr-page], .dr-ask, .nav_wrap [data-ask-open]')) return;
    const make = (cls, place) => {
      const a = document.createElement('a');
      a.className = cls; a.href = '/contact';
      a.setAttribute('data-ask-open', ''); a.setAttribute('data-ask-place', place);
      a.innerHTML = '<span class="dr-ask-ico" aria-hidden="true"></span><span class="dr-ask-t">Ask a question</span>';
      a.setAttribute('aria-label', 'Ask a question');
      return a;
    };
    const style = document.createElement('style');
    style.setAttribute('data-dr-ask-style', ''); style.textContent = CSS;
    document.head.appendChild(style);
    const right = nav.querySelector('.navbar_menu-right'), left = nav.querySelector('.navbar_menu-left');
    let bar = null;
    if (right) { bar = make('dr-ask dr-ask-bar', 'header'); right.insertBefore(bar, right.querySelector('a.dr-key') || right.lastElementChild); }
    if (left) left.appendChild(make('navbar_link dr-ask dr-ask-menu', 'menu'));
    const pin = make('dr-ask dr-ask-pin', 'pin');
    document.body.appendChild(pin);
    let navSeen = true, queued = false;
    const set = () => {
      queued = false;
      pin.classList.toggle('is-on', !(navSeen && bar && bar.getClientRects().length));
      pin.classList.toggle('is-small', window.scrollY > 300);  // on a phone the words give way to the page once it is being read
    };
    const later = () => { if (!queued) { queued = true; requestAnimationFrame(set); } };
    if ('IntersectionObserver' in window) new IntersectionObserver((e) => { navSeen = e[e.length - 1].isIntersecting; later(); }).observe(nav);
    window.addEventListener('scroll', later, { passive: true });
    window.addEventListener('resize', later);
    set();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', older); else older();
})();
