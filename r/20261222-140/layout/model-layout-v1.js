/* The same buttons in the same place on every public 3D model. Version 1, December 22, 2026.
   The page's code already has its own buttons in the six rows (data-ml="1" to "6"). This script only does what the page's code can't:
   1. The buttons a model makes for itself (‹ part ›, "Turn it around", "Take it apart", "Accent wall") go into their rows as soon as they exist.
   2. "More views" goes to the end of the view row.
   3. On a phone, a row that slides sideways always shows a cut button at its edge.
   It never makes, renames or replaces a button, so each one keeps its id, class, data and code. Without this script the page still works. */
(function () {
  'use strict';
  var D = document, W = window;
  function list(root, s) { return Array.prototype.slice.call(root.querySelectorAll(s)); }

  // ---- 1. what the model makes for itself (".explore")
  function place(root) {
    var now = root.mlPlaced, all = list(root, '.explore:not(.ml-x)'), x = all.filter(function (e) { return !now || e !== now.x; })[0] || all[0];
    if (now && now.x === x) return;
    if (now) { now.bits.forEach(function (b) { b.remove(); }); if (x) now.x.remove(); root.mlPlaced = null; }      // the model was built again: the old buttons have no code any more
    if (!x) return;
    var bits = [], line = x.querySelector('.row:not(.mode)'), part = x.querySelector('.part'), home = root.querySelector('[data-ml="5"]');
    if (!line || !part || !home) return;
    function put(n, e, first) {
      var r = root.querySelector('[data-ml="' + n + '"]'); if (!r) return;
      var w = D.createElement('div'); w.className = 'explore ml-x'; w.append(e); if (first) r.prepend(w); else r.append(w); bits.push(w);
    }
    if (!root.classList.contains('project-player')) list(x, '.mode').forEach(function (m) { put(m.classList.contains('places') ? 3 : 1, m, !m.classList.contains('places')); });
    list(line, ':scope > *').forEach(function (e) { if (!e.matches('[data-step],.count,.part')) put(e.matches('label,[aria-pressed]') ? 4 : 3, e); });      // a slider or a switch changes the model, "Turn it around" turns the view
    line.querySelector('[data-step="-1"]').after(part);
    x.classList.add('ml-part'); x.style.gridColumn = '';
    var say = home.querySelector('.caption'); if (say) say.after(x); else home.prepend(x);      // the lighting page writes into the first line of text it finds, so its own line stays first
    root.mlPlaced = { x: x, bits: bits };
  }

  // ---- 2. "More views" is the last one of the view row
  function more(root) {
    var d = root.querySelector('.camera-more'), c = d && d.closest('.camera-actions'), end = root.querySelector('.ml-tools');
    if (!c || !end) return;
    var lead = c.querySelector('button'), mine = list(d, 'button');
    function same() { d.hidden = c.hidden; mine.forEach(function (b) { b.disabled = lead.disabled; }); }
    end.append(d); same();
    new MutationObserver(same).observe(c, { attributes: true, subtree: true, attributeFilter: ['hidden', 'disabled'] });
  }

  // ---- the signature designs write their row under the model again and again: "Person" goes into row 4, the second tour button goes
  function rail(root) {
    var r = root.querySelector('.sg-rail'), home = root.querySelector('.sg-do'); if (!r || !home) return;
    var t = r.querySelector('[data-a="tour"]'), p = r.querySelector('#person'), old = home.querySelector('#person'), on = old && D.activeElement === old;
    if (t) t.remove(); if (!p) return;
    if (old) old.remove(); home.prepend(p); if (on) p.focus({ preventScroll: true });
  }

  // ---- the design tool writes its view row again and again, with + before −. Everywhere else − comes first
  function minus(root) {
    var v = root.querySelector('#views'), p = v && v.querySelector('[data-act="plus"]'), m = v && v.querySelector('[data-act="minus"]');
    if (p && m && p.nextElementSibling === m) { if (D.activeElement === m) m.after(p); else p.before(m); }
  }

  // ---- on a phone the design tool writes its three rooms above the model, again and again. They go under it, before "Today" and "New"
  function rooms(root) {
    var s = root.querySelector('#sigs'), v = root.querySelector('#views'), on = D.activeElement;
    if (!s || !v || s.parentNode !== root || v.nextElementSibling === s) return;
    s.dataset.ml = 2; v.after(s); if (s.contains(on)) on.focus({ preventScroll: true });
  }

  // ---- the design tool's tour changes the height of its box, and the browser can move the page for it. After the tour the page stands where it stood before
  function back(root) {
    var rail = root.id === 'viewer' && root.querySelector('#rail'), y = null, on = false, away = false; if (!rail) return;
    D.addEventListener('click', function (e) { away = !root.contains(e.target); if (!on && e.target.closest('#startb')) y = W.scrollY; }, true);
    new MutationObserver(function () {
      var now = !!rail.querySelector('[data-val="tour"][aria-pressed="true"]'), to = y, n = 4, r = root.getBoundingClientRect();
      if (now === on) return; on = now; if (on) return; y = null;
      if (to === null || away || r.bottom < 0 || r.top > innerHeight) return;      // a choice beside the model ended it, or somebody reads another part of the page
      (function put() { if (Math.abs(W.scrollY - to) > 1) W.scrollTo({ top: to, behavior: 'instant' }); if (--n) requestAnimationFrame(put); })();
    }).observe(rail, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
  }

  // ---- 3. a cut button at the edge says "there is more"
  function cut(row) {
    if (row.scrollLeft > 2) return;
    row.style.removeProperty('--ml-gap');
    if (!row.clientWidth || row.scrollWidth <= row.clientWidth + 2 || getComputedStyle(row).overflowX === 'visible') return;
    var edge = row.getBoundingClientRect().right, all = list(row, 'button,select,label,summary,a').filter(function (e) { return e.offsetWidth; });
    function at(n, gaps) {
      return gaps.some(function (g) {
        row.style.setProperty('--ml-gap', g + 'px');
        return all.some(function (e) { var r = e.getBoundingClientRect(); return r.left < edge - 20 && r.right > edge + n; });
      });
    }
    if (!(row.closest('.project-player') && at(18, [8, 11, 14, 17, 20, 23, 5, 26, 29, 32]))) at(12, [8, 11, 14, 17, 20, 5]);      // on the pages with tabs the cut goes through the word, not only through the empty end of the button
  }

  function start(root) {
    var asked = 0, rows = function () { return list(root, '.ml-slide,.drawing-states,.point-buttons'); };
    function cuts() { asked = 0; rows().forEach(cut); }
    function ask() { if (!asked) asked = requestAnimationFrame(cuts); }
    more(root); place(root); rail(root); minus(root); rooms(root); back(root); ask();
    new MutationObserver(function (all) {
      if (all.some(function (m) { return m.type === 'childList'; })) { place(root); rail(root); minus(root); rooms(root); }
      if (all.some(function (m) { return m.target.closest && m.target.closest('.ml-slide,.drawing-states,.drawing-ui'); })) ask();
    }).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    addEventListener('resize', ask); addEventListener('load', ask); if (D.fonts && D.fonts.ready) { D.fonts.ready.then(ask); if (D.fonts.addEventListener) D.fonts.addEventListener('loadingdone', ask); }
  }
  function go() { list(D, '.ml-root').forEach(function (r) { if (!r.mlOn) { r.mlOn = 1; start(r); } }); }
  go(); if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', go);
  W.DuetRightLayout = { version: 1, go: go };
})();
