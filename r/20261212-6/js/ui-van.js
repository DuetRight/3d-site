// js/ui-van.js: the van page's HTML state (spec 2, 11, 12, 15), with or without WebGL: beats, __dr, crates, stills
// by shape, turn buttons (dr:turn), campaign tags. page-van.js only listens.
(() => {
  // campaign tags (15): Start links get the visitor's utm_* tags (else utm_source=van_page); never Home or tel links
  (() => {
    const keep = [...new URLSearchParams(location.search)].filter(([k]) => /^utm_/i.test(k));
    const tags = keep.length ? keep : [['utm_source', 'van_page']];
    for (const a of document.querySelectorAll('a[href]')) {
      let u; try { u = new URL(a.getAttribute('href'), document.baseURI); } catch (e) { continue; }
      if (u.origin !== location.origin || !/(^|\/)start(\.html)?\/?$/.test(u.pathname)) continue;
      for (const [k, v] of tags) if (!u.searchParams.has(k)) u.searchParams.set(k, v);
      a.href = u.href;
    }
  })();

  const section = document.querySelector('[data-v2-story]');
  if (!section) return;
  const root = document.documentElement;
  const stageEl = section.querySelector('.stage');
  const beatEls = [...section.querySelectorAll('.beat[data-beat]')];
  const beats = beatEls.map((b) => b.dataset.beat);
  const story = DR.story(section);
  let cur = beats[0];

  // the screen's shape, the same test as the look script in van.html (section 3)
  const shapeNow = () => (innerWidth <= 760 && innerHeight > 500 ? 'tall' : innerWidth > 760 && innerWidth <= innerHeight ? 'mid' : 'wide');

  const paint = () => { section.dataset.state = cur; };
  const emit = (snap) => {
    const waits = [];
    window.__dr.beat = cur;
    paint();
    section.dispatchEvent(new CustomEvent('dr:beat', { detail: { name: cur, index: beats.indexOf(cur), snap: !!snap, wait: (p) => waits.push(p) } }));
    return Promise.all(waits); // resolves at once when there is no 3D
  };
  // pinned phones: the card lands under the stage (html's scroll-padding-top, page-van.css), not under the bar
  const pinned = () => innerWidth <= 760 && stageEl && getComputedStyle(stageEl).position === 'sticky';
  const spt = () => parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
  const place = (name) => {
    story.set(name, { silent: true });
    const b = beatEls[beats.indexOf(name)];
    // layout scroll, not scrollIntoView (iOS aligns that to the visual viewport, T-2)
    if (pinned() && name !== beats[0]) scrollTo({ top: scrollY + (b.querySelector('.beat-card') || b).getBoundingClientRect().top - spt(), behavior: 'instant' });
  };
  const go = (b, o = {}) => {
    const name = typeof b === 'number' ? beats[b] : b;
    if (!beats.includes(name)) return Promise.resolve();
    cur = name;
    place(name);
    return emit(o.snap);
  };

  // the crates: three HTML buttons are the control (keyboard, screen readers, the stills)
  const crateBtns = [...section.querySelectorAll('[data-crate]')];
  const crateLine = section.querySelector('.van-crate-line');
  let chosen = null;
  const crate = (name) => {
    const btn = crateBtns.find((b) => b.dataset.crate === name);
    if (!btn) return Promise.resolve();
    chosen = name;
    for (const b of crateBtns) b.setAttribute('aria-pressed', String(b === btn));
    if (crateLine) crateLine.textContent = btn.dataset.line || '';
    // pressed before crates is the beat: crates first (S-5)
    if (cur !== 'crates') go('crates');
    const waits = [];
    section.dispatchEvent(new CustomEvent('dr:crate', { detail: { name, wait: (p) => waits.push(p) } }));
    return Promise.all(waits);
  };
  // phones: the crate's line comes up above the bar (S-7)
  const lineUp = (t) => { // t: the tour, also on short landscape (T-3)
    if (!(pinned() || t && innerHeight <= 500) || !crateLine) return;
    const d = crateLine.getBoundingClientRect().bottom - (bar && bar.offsetHeight && !bar.classList.contains('is-hidden') ? bar.getBoundingClientRect().top : innerHeight) + 8;
    if (d > 0) scrollBy({ top: d, behavior: root.classList.contains('motion-off') ? 'instant' : 'smooth' }); // 12/07: no jump
  };
  for (const b of crateBtns) b.addEventListener('click', () => { crate(b.dataset.crate); lineUp(); });

  // the tour's move: an eased 0.8 s scroll to where go() puts the card; the beat changes on the way
  let gl = 0;
  const glide = (name) => new Promise((res) => {
    const b = beatEls[beats.indexOf(name)], c = b.querySelector('.beat-card') || b, y0 = scrollY, t0 = performance.now();
    const line = pinned() ? spt() : innerWidth > 760 ? innerHeight * 0.55 - 8 : Math.min((parseFloat(getComputedStyle(root).getPropertyValue('--nav-h')) || 68) + 200, innerHeight - 110) - 8;
    const y1 = Math.max(y0, Math.min(root.scrollHeight - innerHeight, Math.round(y0 + c.getBoundingClientRect().top - line)));
    const f = (t) => {
      const k = Math.min(1, (t - t0) / 800);
      scrollTo({ top: y0 + (y1 - y0) * (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2), behavior: 'instant' });
      if (k < 1) gl = requestAnimationFrame(f); else { if (cur !== name) go(name); else place(name); res(); }
    };
    gl = requestAnimationFrame(f);
  });

  window.__dr = {
    beats, beat: cur, go, crate, glide, lineUp, glideStop: () => cancelAnimationFrame(gl), tour: { state: 'idle', step: null, reason: null },
    get chosen() { return chosen; },
    get look() { return root.dataset.vanLook || 'day'; },
    get shape() { return shapeNow(); },
  };

  // stills: each beat's picture in the shape that fits the screen (section 12)
  const tallOf = new Map(beatEls.map((b) => [b, b.getAttribute('data-still')]));
  let shape = null;
  const pickStills = (force) => {
    const s = shapeNow();
    if (s === shape && !force) return false;
    shape = s;
    root.setAttribute('data-van-shape', s);
    for (const b of beatEls) {
      const c = b.dataset.beat === 'arrive'
        ? section.querySelector(`[data-van-poster="${root.dataset.vanLook || 'day'}-${s}"]`)
        : b.querySelector(`:scope > [data-van-still="${s}"]`);
      b.setAttribute('data-still', c ? c.getAttribute('data-src') : tallOf.get(b));
    }
    return true;
  };
  const stillsOn = () => root.classList.contains('no-webgl') || (stageEl && stageEl.classList.contains('use-stills'));
  // no WebGL the look script missed (site.js found none): day stills, unless ?hour= is given
  const poster = stageEl && stageEl.querySelector('.stage-poster');
  const dayWhenNoGL = () => {
    if (!root.classList.contains('no-webgl') || /[?&]hour=/.test(location.search) || !root.dataset.vanLook || root.dataset.vanLook === 'day') return;
    root.setAttribute('data-van-look', 'day');
    const c = section.querySelector(`[data-van-poster="day-${shapeNow()}"]`);
    if (c && poster) poster.style.setProperty('--van-poster', `url("${c.getAttribute('data-src')}")`);
  };
  // the look script (an async module) may run before or after this file
  new MutationObserver(() => { dayWhenNoGL(); if (pickStills(true) && stillsOn() && stageEl) DR.stills(stageEl).show(); })
    .observe(root, { attributes: true, attributeFilter: ['data-van-look'] });
  dayWhenNoGL();
  pickStills();
  // a turned phone keeps its moment (S-8); 1.5 s after, a scroll not made by the visitor (iOS) is undone
  let rt = 0, was = null, hold = 0, held = null;
  const turned = () => {
    if (was === null) was = cur;
    clearTimeout(rt);
    rt = setTimeout(() => {
      const b = was, s = pickStills(); was = null;
      if (s && stillsOn() && stageEl) DR.stills(stageEl).show();
      if (!s || b === beats[0]) { if (story.current !== cur) { cur = story.current; emit(); } return; }
      hold = performance.now() + 1500; held = b;
      if (b === cur) place(b); else go(b);
      for (const t of [500, 1200]) setTimeout(story.update, t);
    }, 200);
  };
  addEventListener('resize', turned);
  addEventListener('orientationchange', turned);
  for (const e of ['pointerdown', 'wheel', 'keydown']) addEventListener(e, () => { hold = 0; }, { capture: true, passive: true });

  // the bar hides while the gold Start or the footer's is in sight below the stage (S-1: site.js counted it behind it)
  const bar = document.querySelector('.cta-bar'), head = document.querySelector('.site-header');
  const golds = [section.querySelector('[data-cta-primary]'), document.querySelector('.site-footer a[href*="start"]')].filter(Boolean);
  const barFix = () => {
    if (!bar) return;
    const top = Math.max(stageEl ? stageEl.getBoundingClientRect().bottom : 0, head ? head.getBoundingClientRect().bottom : 0);
    const hide = golds.some((e) => { const g = e.getBoundingClientRect(); return Math.min(g.bottom, innerHeight) - Math.max(g.top, top) > g.height / 2; });
    if (bar.classList.contains('is-hidden') !== hide) bar.classList.toggle('is-hidden', hide);
  };
  if (bar) new MutationObserver(barFix).observe(bar, { attributes: true, attributeFilter: ['class'] });
  let bq = false;
  addEventListener('scroll', () => { if (!bq) { bq = true; requestAnimationFrame(() => { bq = false; barFix(); }); } }, { passive: true });
  addEventListener('resize', barFix);
  // Tab into the pinned stage never scrolls the page (S-4; Chrome scrolls first)
  let ky = null;
  addEventListener('keydown', (e) => { if (e.key === 'Tab') { ky = scrollY; setTimeout(() => { ky = null; }); } }, true);
  if (stageEl) stageEl.addEventListener('focusin', () => { if (ky !== null && scrollY !== ky) scrollTo({ top: ky, behavior: 'instant' }); });

  // the reader scrolled to another beat: the van follows
  section.addEventListener('dr:select', (e) => {
    const name = e.detail && e.detail.name;
    if (!name || name === cur) return;
    if (shapeNow() !== shape) { if (was === null) was = cur; return; }
    if (performance.now() < hold) { place(held); return; }
    cur = name;
    emit();
  });

  // turn buttons (section 11): 15 degrees a press, up to 30 either way; arrows while one has focus
  let turnYaw = 0;
  const turnTo = (y) => {
    turnYaw = Math.max(-30, Math.min(30, y));
    section.dispatchEvent(new CustomEvent('dr:turn', { detail: { yaw: turnYaw } }));
  };
  for (const b of section.querySelectorAll('[data-van-turn]')) {
    const dir = Number(b.dataset.vanTurn) || 0;
    b.addEventListener('click', () => turnTo(turnYaw + 15 * dir));
    b.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      turnTo(turnYaw + (e.key === 'ArrowLeft' ? -15 : 15));
    });
  }
  section.addEventListener('dr:beat', () => { if (turnYaw) turnTo(0); });

  // the switches: each beat and crate changes the picture (statediff, 8% of the stage)
  const LINE = Object.fromEntries(crateBtns.map((b) => [b.dataset.crate, b.dataset.line || '']));
  const CHANGE = {
    build: 'the rear door rolls up, a runner rolls out and a walk-in shower builds itself on the street',
    crates: 'the bathroom washes out and three crates slide out of the van; the Bathrooms crate opens',
    near: 'the street washes out and the painted Seattle map washes in, two orcas and a small van on a loop',
    turn: 'the street comes back, the crates go in, the door rolls down and the camera goes to her nose',
  };
  const H2 = (b) => { const h = section.querySelector(`[data-beat="${b}"] h2`); return h ? h.textContent.trim() : ''; };
  window.__dr.switches = beats.slice(1).map((b, i) => ({
    id: `beat-${b}`, control: `[data-beat="${b}"]`, from: `__dr.go('${beats[i]}',{snap:true})`, says: H2(b), change: CHANGE[b],
  })).concat(['bathrooms', 'kitchens', 'tile'].map((c, i, all) => ({
    id: `crate-${c}`, control: `[data-crate="${c}"]`,
    from: `__dr.go('crates',{snap:true}).then(()=>__dr.crate('${all[(i + 1) % all.length]}'))`,
    says: LINE[c], change: `the ${c} crate opens and its small scene rises out of it; the open one closes`,
  })));

  // deep links (van.html#crates)
  const h = location.hash.slice(1);
  if (beats.includes(h) && h !== beats[0]) requestAnimationFrame(() => go(h, { snap: true }));
  paint();
})();
