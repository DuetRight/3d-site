/* js/returning-first.js (2026-12-24): the one loader of the returning-client "Welcome back" panel (js/returning.js in
   this folder), for every page of the site. Webflow serves it in the head of each page, as the registered site script
   "dr_returning_first" (the registered text is this file with the comments and spaces taken out; keep the two alike).

   What it does:
   - It sets DRRC.open before any page's own code runs. The two older loaders (the end of an older js/site.js on the 3D
     pages, the menu's embed on the plain pages) leave the panel alone once DRRC.open is there, so every page gets the
     panel of this folder whatever its own block asks for.
   - It asks for js/returning.js when a key (any element marked data-rc-open) is touched, pointed at or focused, when the
     page was opened with #returning, and on the 3D pages once the page has loaded and gone quiet. A press that comes
     before the file is there is held and opened as soon as it arrives. If the file cannot load, the key is the link it
     is in the markup (the Client Hub sign-in).
   - The nine service pages have a small "Returning client" card of their own, and their handler sits on the key itself.
     There the press is taken on its way down, so the page's card stays shut (js/ask-first.js does the same for Ask).
   Once js/returning.js is there it clears DRRC.first, and this file does nothing more. */
(function (w, d) {
  var rc = (w.DRRC = w.DRRC || {});
  if (rc.open) return;                                     // a panel, or this file, is here already
  var BASE = 'https://duetright.github.io/3d-site/r/20261224-10/', asked = 0;
  function keyOf(e) { var t = e.target; return t && t.closest ? t.closest('[data-rc-open]') : null; }
  function linked() { var h = location.hash; return h === '#returning' || (h === '#again' && d.documentElement.classList.contains('public')); }
  function load() {
    if (asked || !rc.first) return;
    asked = 1;
    var s = d.createElement('script');
    s.src = BASE + 'js/returning.js';
    s.onerror = function () { asked = 0; s.remove(); var k = rc.held; rc.held = null; rc.want = 0; if (k && k.href) location.href = k.href; };
    d.head.appendChild(s);
  }
  function hold(k, o) { rc.held = k || null; rc.heldGesture = !!(o && o.gesture); rc.want = 1; load(); }
  rc.first = 1;
  rc.open = hold;
  function press(e) {
    var k = rc.first && keyOf(e);
    if (!k || (e.type === 'click' ? e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button : e.key !== ' ')) return;
    e.preventDefault();
    if (d.querySelector('.dr3d[data-dr-page] > .return-panel')) e.stopImmediatePropagation();
    hold(k, { gesture: e.isTrusted });
  }
  w.addEventListener('click', press, true);
  w.addEventListener('keydown', press, true);
  ['pointerdown', 'pointerover', 'focusin'].forEach(function (t) {
    d.addEventListener(t, function (e) { if (keyOf(e)) { rc.warm = 1; load(); } }, { passive: true });
  });
  function hash() { if (linked()) load(); }
  w.addEventListener('hashchange', hash);
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', hash); else hash();
  function quiet() {
    if (!d.querySelector('.site-header [data-rc-open]')) return;
    if (w.requestIdleCallback) w.requestIdleCallback(load, { timeout: 6000 }); else setTimeout(load, 2500);
  }
  if (d.readyState === 'complete') quiet(); else w.addEventListener('load', quiet);
})(window, document);
