// js/ui-pricing.js: Pricing's HTML state (DESIGN-R3 2). Classic script, works without WebGL. State { level, view }.
// Beats: 'before', a level, 'play-<level>'. Owns window.__dr; the only thing that dispatches dr:beat.
(() => {
  const BASE = ((document.currentScript && document.currentScript.src) || (document.querySelector('script[src*="/js/"]') && document.querySelector('script[src*="/js/"]').src) || 'https://duetright.github.io/3d-site/r/20261213-1/js/site.js?v=648f796b').replace(/\/js\/[^/]+(?:\?.*)?$/, '/');
  const sec = document.querySelector('.selector'), tl = sec.querySelector('[data-v2-tabs]'), tabs = DR.tabs(tl);
  const LV = ['walkin', 'curbless', 'full', 'upscale'];
  const beats = ['before', ...LV, ...LV.map((l) => 'play-' + l)];
  const $ = (s) => sec.querySelector(s);
  const chip = $('[data-price-chip]'), stateChip = $('[data-state-chip]'), lab = $('[data-stage-label]'), cap = $('[data-caption]');
  const bBefore = $('#sw-before'), bAfter = $('#sw-after'), bReplay = $('#sw-replay'), next = $('[data-next]');
  const encBtns = [...sec.querySelectorAll('[data-enc]')];
  // decision 6: Design's two enclosures and its words (the picture changes; the prices do not)
  const ENC = { glass: 'Glass only: one clear panel, the room stays open.', pony: 'Pony wall + glass: a half wall for privacy, glass on top.' };
  const CAP = {
    before: 'Today: the tub and tile you have now.',
    walkin: 'Tub out, walk-in shower in. The rest stays.',
    curbless: 'No step: one continuous floor into the shower.',
    full: 'The whole room: shower, vanity, toilet, floor, lighting.',
    upscale: 'A double vanity, a soaking tub and heated floors.',
  };
  const REST = { curbless: 'No step' };
  const ENCN = { glass: 'Glass only', pony: 'Pony wall + glass' };
  let encLabel = false;          // after an enclosure tap the picture's label names it, until the next level or view
  // the build plays only with a canvas and motion on; a deep link (#level) opens on that level's After
  const plays = DR.webgl && DR.motion;
  const h0 = location.hash.slice(1), deep = LV.includes(h0), b0 = plays && !deep;
  const st = { level: deep ? h0 : 'walkin', view: b0 ? 'before' : 'after', enc: 'glass' };
  const poster = sec.querySelector('[data-poster]');
  // M1: the HTML already asks for the public Before picture (the export preloads it); only a different one is set here
  if (poster && !(b0 && DR.public)) poster.src = DR.still(BASE + 'assets/stills/pricing-' + (b0 ? 'before' : st.level) + '.jpg');

  const name = () => (st.view === 'before' ? 'before' : st.level);
  let building = null;
  // t: a build step's name (in the state chip), '' = moving (chip hidden), null = at rest
  const label = (t) => {
    building = t;
    const s = t === null ? (st.view === 'after' && (encLabel ? ENCN[st.enc] : REST[st.level])) || '' : '';
    lab.textContent = s; lab.hidden = !s;
    stateChip.textContent = t === null ? (st.view === 'before' ? 'Before' : 'After') : t; stateChip.hidden = t === '';
    // round 3 matrix: the toggle never says After (or Before) ahead of the chip. While a build runs, the button it
    // is heading to is only outlined (.is-going); it is pressed when the picture is complete
    const rest = t === null, before = st.view === 'before';
    bBefore.setAttribute('aria-pressed', String(rest && before)); bAfter.setAttribute('aria-pressed', String(rest && !before));
    bBefore.classList.toggle('is-going', !rest && before); bAfter.classList.toggle('is-going', !rest && !before);
  };
  const mark = (k) => sec.querySelectorAll('.adds li').forEach((li) => li.classList.toggle('is-on', !!k && li.dataset.mark === k));
  const paint = () => {
    const tab = tl.querySelector(`[data-beat="${st.level}"]`);
    if (chip && tab) chip.textContent = tab.dataset.price;
    const before = st.view === 'before';
    bBefore.setAttribute('aria-pressed', String(before)); bAfter.setAttribute('aria-pressed', String(!before));
    cap.textContent = CAP[before ? 'before' : st.level];
    encBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.enc === st.enc)));
    sec.dataset.enc = st.enc;
    next.hidden = st.level === 'upscale';
    sec.dataset.level = st.level; sec.dataset.view = st.view;
    if (building === null) label(null);
  };
  const emit = (n, snap, replay) => {
    const waits = [];
    window.__dr.beat = n; label(snap ? null : '');
    sec.dispatchEvent(new CustomEvent('dr:beat', { detail: { name: n, index: beats.indexOf(n), snap: !!snap, replay: !!replay, state: { ...st }, wait: (p) => waits.push(p) } }));
    if (!waits.length) label(null);
    return Promise.all(waits);
  };
  const show = (snap, replay) => { encLabel = false; paint(); return emit(replay ? 'play-' + st.level : name(), snap, replay); };
  const go = (b, o = {}) => {
    const n = typeof b === 'number' ? beats[b] : b;
    if (!beats.includes(n)) return Promise.resolve();
    const replay = n.startsWith('play-');
    if (n === 'before') st.view = 'before';
    else { st.level = replay ? n.slice(5) : n; st.view = 'after'; }
    tabs.set(st.level, { silent: true });
    return show(o.snap, replay);
  };
  const switches = [];
  const add = (id, control, from, says, change) => switches.push({ id, control, from, says, change });
  LV.forEach((l, i) => {
    for (const j of [i - 1, i + 1]) if (LV[j]) add(`level-${l}-from-${LV[j]}`, `#tab-${l}`, `__dr.go('${LV[j]}',{snap:true})`, CAP[l].slice(0, 12), `${LV[j]} to ${l}`);
  });
  const g = (b) => `__dr.go('${b}',{snap:true})`;
  add('before', '#sw-before', g('walkin'), 'Today', 'shower back to the tub room');
  add('after', '#sw-after', g('before'), 'Tub out', 'tub room to walk-in shower');
  add('replay', '#sw-replay', g('before'), 'Tub out', 'the build plays again');
  add('before-full', '#sw-before', g('full'), 'Today', 'new room back to the old one');
  add('after-curbless', '#sw-after', g('curbless') + `.then(()=>${g('before')})`, 'No step', 'tub room to curbless shower');
  // decision 6: the enclosure at every level (from the glass one to the pony one, and back at the walk-in)
  LV.forEach((l) => add(`enc-pony-${l}`, '#enc-pony', g(l), 'Pony wall + glass', `${l}: the glass panel lifts out, the half wall with glass on top drops in`));
  add('enc-glass-walkin', '#enc-glass', `__dr.enc('pony',{snap:true}).then(()=>${g('walkin')})`, 'Glass only', 'walkin: the half wall lifts out, the glass panel drops in');
  // the enclosure: from the tub room it shows the shower (the After) with the one chosen
  const setEnc = (e, o = {}) => {
    if (e !== 'glass' && e !== 'pony') return Promise.resolve();
    const changed = st.enc !== e; st.enc = e;
    if (st.view === 'before') { st.view = 'after'; return show(o.snap); }
    encLabel = true; paint(); if (changed) cap.textContent = ENC[e];
    return emit(name(), o.snap);
  };
  window.__dr = { beats, beat: name(), go, state: st, switches, label, mark, enc: setEnc };

  sec.addEventListener('dr:select', (e) => {   // a tab was chosen (click or keys)
    if (!LV.includes(e.detail.name)) return;
    st.level = e.detail.name; st.view = 'after'; show(false);
  });
  bBefore.addEventListener('click', () => { st.view = 'before'; show(false); });
  bAfter.addEventListener('click', () => { st.view = 'after'; show(false); });
  bReplay.addEventListener('click', () => { st.view = 'after'; show(false, true); });
  // with motion off (the Motion switch, reduced motion, or the low tier) the build cannot play: no Replay then; Before and
  // After still show both ends (test 2026-11-29: Replay showed with motion off and did nothing)
  const syncReplay = () => {
    const s = window.__dr && window.__dr.stage;
    bReplay.hidden = document.documentElement.classList.contains('motion-off') || !!(s && s.tier === 'low');
  };
  syncReplay();
  new MutationObserver(syncReplay).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  sec.addEventListener('dr:beat', () => setTimeout(syncReplay, 0));
  encBtns.forEach((b) => b.addEventListener('click', () => setEnc(b.dataset.enc)));
  next.addEventListener('click', () => {
    const i = LV.indexOf(st.level);
    if (i < LV.length - 1) { tabs.set(LV[i + 1]); tl.querySelector(`[data-beat="${LV[i + 1]}"]`).focus(); }
  });
  // a later hash or an in-page level link plays it and brings the picture into view
  const toLevel = (l) => { go(l); sec.scrollIntoView({ behavior: 'instant', block: 'start' }); };
  addEventListener('hashchange', () => { const h = location.hash.slice(1); if (LV.includes(h)) toLevel(h); });
  document.querySelectorAll('[data-level-link]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); toLevel(a.dataset.levelLink); }));

  // "The projects we open most": a details list on phones, open cards on desktop
  const wide = matchMedia('(min-width: 761px)'), types = [...document.querySelectorAll('.types-list details')];
  // desktop: open cards, so their summaries are not controls (test 2026-11-29: 7 Tab stops that did nothing)
  const lay = () => types.forEach((d) => { d.open = wide.matches; const sm = d.querySelector('summary'); sm.tabIndex = wide.matches ? -1 : 0; sm.classList.toggle('is-static', wide.matches); });
  lay();
  if (wide.addEventListener) wide.addEventListener('change', lay);
  types.forEach((d) => d.querySelector('summary').addEventListener('click', (e) => { if (wide.matches) e.preventDefault(); }));

  tabs.set(st.level, { silent: true });
  paint();
})();
