// js/ui-labs.js: the DuetRight Labs page's HTML state (release r/20261212-6, SPEC-R20261212-6.md section 2). Classic
// script, no imports; runs with or without WebGL2. Owns the six workshop stations (bench, arm, digital, make, proving,
// crew), the station pills on the stage and window.__dr; the 3D (js/page-labs.js) only listens to dr:beat.
// Stations change three ways, all through go(): the reader scrolls a card past the line (DR.story -> dr:select), taps a
// pill ([data-labs-beat]), or uses ArrowLeft / ArrowRight (Home / End) on the pills or while nothing else has focus.
// A hash (#arm, #digital, #make, #proving, #crew) opens that station on load and on hashchange.
// Workshop v2: beside the stations, the Workshop Lighting pills ([data-labs-mood] morning / afternoon / lamp) set
// window.__dr.mood and dispatch dr:mood { mood, snap } on the section (?mood= picks one on load and is kept in the
// address), and [data-labs-copy] copies the address, station and light included, with a polite status line.
(() => {
  const section = document.querySelector('[data-v2-story]');
  if (!section) return;
  const BEATS = ['bench', 'arm', 'digital', 'make', 'proving', 'crew'];
  const NAMES = { bench: 'Overview', arm: 'SO-101 Arm', digital: 'Digital Labor', make: 'Design & Make', proving: 'Proving Ground', crew: 'Main Street Crew' };
  // the cards on the page win over the defaults (a card's data-label), so the words live in the HTML
  section.querySelectorAll('.beat[data-beat]').forEach((b) => { if (b.dataset.label && NAMES[b.dataset.beat]) NAMES[b.dataset.beat] = b.dataset.label; });
  const beats = BEATS.filter((b) => section.querySelector(`.beat[data-beat="${b}"]`));
  if (!beats.length) return;

  const q = (s) => section.querySelector(s);
  const label = q('[data-stage-label]');
  const strip = q('[data-labs-stations]');
  const dock = q('[data-labs-dock]');
  const pills = [...section.querySelectorAll('[data-labs-beat]')].filter((p) => beats.includes(p.dataset.labsBeat));

  // DR.story comes from js/site.js. Without it (a blocked script), the pills still scroll to their card.
  const story = (window.DR && typeof DR.story === 'function' && DR.story(section)) || {
    set: (name) => {
      const el = q(`.beat[data-beat="${name}"]`);
      if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
      return !!el;
    },
  };
  let cur = beats[0];

  // keep the pressed pill in view inside its own strip (phones scroll the dock sideways), never the page
  const scrollerOf = () => [strip, dock].find((el) => el && el.scrollWidth > el.clientWidth + 1) || null;
  const reveal = (pill) => {
    const sc = scrollerOf();
    if (!sc || !pill || !sc.contains(pill)) return;
    const pr = pill.getBoundingClientRect(), sr = sc.getBoundingClientRect();
    const left = sc.scrollLeft + (pr.left - sr.left) - (sc.clientWidth - pr.width) / 2;
    const motion = !(window.DR && DR.motion === false) && !document.documentElement.classList.contains('motion-off');
    sc.scrollTo({ left: Math.max(0, left), behavior: motion ? 'smooth' : 'auto' });
  };
  const paint = () => {
    pills.forEach((p) => {
      const on = p.dataset.labsBeat === cur;
      p.setAttribute('aria-pressed', String(on));
      p.tabIndex = on ? 0 : -1;                                 // one Tab stop for the strip; arrows move inside it
    });
    reveal(pills.find((p) => p.dataset.labsBeat === cur));
    if (label) { label.textContent = NAMES[cur] || ''; label.hidden = !NAMES[cur]; }
    section.dataset.state = cur;
  };
  const emit = (snap) => {
    const waits = [];
    window.__dr.beat = cur;
    paint();
    section.dispatchEvent(new CustomEvent('dr:beat', { detail: { name: cur, index: beats.indexOf(cur), snap: !!snap, wait: (p) => waits.push(p) } }));
    return Promise.all(waits);                                  // resolves at once when there is no 3D
  };
  const go = (b, o = {}) => {
    const name = typeof b === 'number' ? beats[b] : b;
    if (!beats.includes(name)) return Promise.resolve();
    cur = name;
    story.set(name, { silent: true });
    return emit(o.snap);
  };
  // page-labs.js adds window.__dr.stage; keep anything already there
  window.__dr = Object.assign(window.__dr || {}, { beats: beats.slice(), beat: cur, go });

  // ---------- Workshop Lighting (Workshop v2) ----------
  const MOODS = ['morning', 'afternoon', 'lamp'];
  const MOOD_NAMES = { morning: 'Morning Light', afternoon: 'Afternoon', lamp: 'Shop Lamp' };
  const moodsEl = q('[data-labs-moods]');
  const moodBtns = [...section.querySelectorAll('[data-labs-mood]')].filter((b) => MOODS.includes(b.dataset.labsMood));
  moodBtns.forEach((b) => { const t = (b.textContent || '').trim(); if (t) MOOD_NAMES[b.dataset.labsMood] = t; });
  const moodFromQuery = () => {
    try { const m = new URLSearchParams(location.search).get('mood'); return MOODS.includes(m) ? m : null; } catch (e) { return null; }
  };
  const pressed = moodBtns.find((b) => b.getAttribute('aria-pressed') === 'true');
  let mood = moodFromQuery() || (pressed && pressed.dataset.labsMood) || MOODS[0];
  const paintMood = () => {
    moodBtns.forEach((b) => {
      const on = b.dataset.labsMood === mood;
      b.setAttribute('aria-pressed', String(on));
      b.tabIndex = on ? 0 : -1;                                 // one Tab stop for the lighting; arrows move inside it
    });
    section.dataset.mood = mood;
  };
  // the light goes into the address (?mood=), so a copied link opens the same bench in the same light
  const rememberMood = () => {
    try {
      const u = new URL(location.href);
      if (mood === MOODS[0]) u.searchParams.delete('mood'); else u.searchParams.set('mood', mood);
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    } catch (e) { /* file:// or sandboxed */ }
  };
  const setMood = (m, o = {}) => {
    if (!MOODS.includes(m)) return false;
    const changed = m !== mood;
    mood = m;
    window.__dr.mood = mood;
    paintMood();
    if (changed && !o.silent) rememberMood();
    if (changed || o.force) section.dispatchEvent(new CustomEvent('dr:mood', { detail: { mood, snap: !!o.snap } }));
    return changed;
  };
  moodBtns.forEach((b) => b.addEventListener('click', () => setMood(b.dataset.labsMood)));
  if (moodsEl) {
    moodsEl.addEventListener('keydown', (e) => {
      const b = e.target.closest && e.target.closest('[data-labs-mood]');
      if (!b || e.altKey || e.ctrlKey || e.metaKey) return;
      const n = moodBtns.length, i = moodBtns.indexOf(b);
      const to = { ArrowRight: (i + 1) % n, ArrowDown: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
      if (to === undefined || i < 0) return;
      e.preventDefault();
      const next = moodBtns[to];
      setMood(next.dataset.labsMood);
      next.focus({ preventScroll: true });
      reveal(next);
    });
  }
  Object.assign(window.__dr, { mood, setMood, moods: MOODS.slice() });
  paintMood();
  requestAnimationFrame(() => setMood(mood, { force: true, snap: true, silent: true }));   // page-labs.js may already listen

  // ---------- Copy station link ----------
  const copyBtn = q('[data-labs-copy]');
  const copyStatus = q('.labs-copy-status');
  const copyText = (text) => {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise((res, rej) => {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      if (ok) res(); else rej(new Error('copy failed'));
    });
  };
  let statusT = 0;
  const status = (msg) => {
    if (!copyStatus) return;
    clearTimeout(statusT);
    copyStatus.textContent = '';
    statusT = setTimeout(() => {                               // cleared first, so a repeat message is read again
      copyStatus.textContent = msg;
      reveal(copyStatus);
      statusT = setTimeout(() => { copyStatus.textContent = ''; }, 5000);
    }, 40);
  };
  const shareUrl = () => {
    try {
      const u = new URL(location.href);
      if (mood === MOODS[0]) u.searchParams.delete('mood'); else u.searchParams.set('mood', mood);
      u.hash = cur === beats[0] ? '' : `#${cur}`;
      return u.href;
    } catch (e) { return location.href; }
  };
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const href = shareUrl();
      const where = `${NAMES[cur] || 'Overview'}, ${MOOD_NAMES[mood] || ''}`.replace(/, $/, '');
      copyText(href).then(() => status(`Link copied: ${where}`), () => status('Copy didn\u2019t work here. The address bar has the link.'));
    });
  }

  // the reader scrolled to another station: the bench follows
  section.addEventListener('dr:select', (e) => {
    const name = e.detail && e.detail.name;
    if (!name || name === cur || !beats.includes(name)) return;
    cur = name;
    emit();
  });

  // a pill brings its station's card under the picture; focus stays on the pill, so the arrows keep working
  const remember = (name) => {
    try { history.replaceState(null, '', name === beats[0] ? location.pathname + location.search : `#${name}`); } catch (e) { /* file:// or sandboxed */ }
  };
  pills.forEach((p) => p.addEventListener('click', () => { go(p.dataset.labsBeat); remember(p.dataset.labsBeat); }));

  // keyboard: on a pill the arrows move along the strip (roving focus); with nothing focused (body) they step the
  // stations while the story is on screen. Typing in a field, links and other controls keep their own keys.
  const step = (key, from) => {
    const n = beats.length, i = beats.indexOf(from);
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[key];
    return to === undefined ? null : beats[Math.min(n - 1, Math.max(0, to))];
  };
  if (strip) {
    strip.addEventListener('keydown', (e) => {
      const pill = e.target.closest && e.target.closest('[data-labs-beat]');
      if (!pill || e.altKey || e.ctrlKey || e.metaKey) return;
      const name = step(e.key, pill.dataset.labsBeat);
      if (!name) return;
      e.preventDefault();
      if (name !== cur) { go(name); remember(name); }
      const next = pills.find((p) => p.dataset.labsBeat === name);
      if (next) next.focus({ preventScroll: true });
    });
  }
  const inView = () => {
    const r = section.getBoundingClientRect();
    return r.top < window.innerHeight * 0.5 && r.bottom > window.innerHeight * 0.5;
  };
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const a = document.activeElement;
    const free = !a || a === document.body || a === document.documentElement || (section.contains(a) && !a.matches('a, button, input, select, textarea, [contenteditable], [tabindex]:not([tabindex="-1"])'));
    if (!free || !inView()) return;
    const name = step(e.key, cur);
    if (!name || name === cur) return;
    e.preventDefault();
    go(name);
    remember(name);
  });

  // DESIGN-R3 1: the switches this page claims to act on the picture (statediff: each pill against the station before)
  window.__dr.switches = beats.slice(1).map((b, i) => ({
    id: `labs-${b}`, control: `[data-labs-beat="${b}"]`, from: `__dr.go('${beats[i]}',{snap:true})`, says: NAMES[b],
    change: {
      arm: 'the camera comes in on the twin SO-101 arms, the camera bar, the bottle cap and the joined A4 drawing pad',
      digital: 'the camera turns to the laptop, the 29-page deck-and-bench plan and the cedar deck scale model',
      make: 'the camera moves to the P1S printer at work and the ghosted K1 5-axis CNC beside it',
      proving: 'the camera drops to the kitting tray: trowel, tile samples, membrane roll, valve body and the tally dial',
      crew: 'the camera pulls back to Angelo and Stan beside the bench, the coffee-shop counter behind them',
    }[b] || '',
  }));

  // deep links (labs#arm), on load and when an in-page link changes the hash
  const fromHash = () => {
    try {
      const h = decodeURIComponent(location.hash.slice(1));
      return beats.includes(h) ? h : null;
    } catch (e) { return null; }
  };
  const h0 = fromHash();
  if (h0 && h0 !== beats[0]) requestAnimationFrame(() => go(h0, { snap: true }));
  window.addEventListener('hashchange', () => { const h = fromHash(); if (h && h !== cur) go(h, { snap: true }); });
  paint();
})();
