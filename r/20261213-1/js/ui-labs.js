// js/ui-labs.js: the DuetRight Labs page's HTML state (release r/20261213-1, SPEC-R20261213-1.md section 2). Classic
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

  // Hydrate Studio benches, AltMill MK2, updated dates and the secondary SO-101 arm embed when older static HTML is active.
  const ARM_EMBED_URL = 'https://duetright-labs.netlify.app/arm-embed.html';
  const LABS_WEB_URL = 'https://duetright-labs.netlify.app/';
  const LABS_BENCH_URL = 'https://duetright-labs.netlify.app/bench#studios';

  const makeNode = (tag, attrs, children) => {
    const el = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null) continue;
        if (k === 'className') el.className = v;
        else if (k === 'text') el.textContent = v;
        else el.setAttribute(k, String(v));
      }
    }
    if (children) {
      for (const child of children) {
        if (child != null) el.append(typeof child === 'string' ? document.createTextNode(child) : child);
      }
    }
    return el;
  };

  const BENCH_ADDITIONS = [
    {
      tag: 'On hand',
      title: '55W Laser Engraver',
      desc: 'Custom engraving on coated drinkware, layered wood and acrylic signs, slate pet portraits, coasters and gift sets.',
    },
    {
      tag: 'On hand',
      title: 'eufyMake E1 UV Printer',
      desc: 'Raised-ink flatbed UV printer for portraits on wood, acrylic art and custom shop objects.',
    },
    {
      tag: 'On hand',
      title: 'Canon imagePROGRAF PRO-310',
      desc: 'Fine-art printer up to 13" \u00d7 19" for photographs, artist editions and framing runs.',
    },
    {
      tag: 'Ordered Nov 2026',
      tagClass: 'labs-tag is-tracked',
      altmill: true,
      title: 'Sienci AltMill MK2 4\u00d74 + 2.2 kW ATC',
      desc: '49" \u00d7 49" closed-loop auto-squaring CNC router with 12-tool rack (spindle est. early January 2027; not cutting yet).',
    },
  ];

  const STUDIO_BENCHES = [
    {
      index: 'Bench 01 / 05',
      title: '3D printing',
      rig: 'Bambu Lab P1S & H3C',
      lines: [
        ['Architectural maquettes', 'Scale bathroom layouts, room models and tileable mockups'],
        ['Home objects & made to fit', 'Custom trays, brackets, organizers and vanity inserts'],
        ['Prototypes', 'Gripper fingers, shop jigs and test fixtures'],
      ],
    },
    {
      index: 'Bench 02 / 05',
      title: 'Laser engraving',
      rig: '55W Laser Engraver',
      lines: [
        ['Drinkware', 'Coated stainless tumblers, flasks and shop gifts'],
        ['Wood & acrylic', 'Custom signs, ornaments, tags and inlays'],
        ['Slate & gift sets', 'Coasters, boards and numbered editions'],
      ],
    },
    {
      index: 'Bench 03 / 05',
      title: 'CNC woodworking',
      rig: 'Sienci AltMill MK2 4\u00d74 + 2.2 kW ATC (ordered Nov 2026)',
      lines: [
        ['Signs', 'Carved hardwood house and studio plaques (spindle est. early Jan 2027)'],
        ['Relief maps', 'Layered topographic timber and terrain studies'],
        ['Built for a space', 'Custom trays, drawer inserts and layout templates'],
      ],
    },
    {
      index: 'Bench 04 / 05',
      title: 'Textured UV prints',
      rig: 'eufyMake E1 UV Printer',
      lines: [
        ['Portraits on wood', 'Layered matte and gloss relief directly on timber'],
        ['Acrylic art', 'Edge-to-edge architectural studies and shop plaques'],
        ['Custom objects', 'Raised-texture badges and sample boards'],
      ],
    },
    {
      index: 'Bench 05 / 05',
      title: 'Fine art prints',
      rig: 'Canon imagePROGRAF PRO-310',
      lines: [
        ['Photographs', 'Archival matte and baryta prints up to 13" \u00d7 19"'],
        ['Artist editions', 'Numbered architectural and studio print series'],
        ['Framing', 'Mounted and matted editions ready for installation'],
      ],
    },
  ];

  const updateDatesAndMakeBeat = () => {
    for (const t of document.querySelectorAll('.page-labs .labs-updated time, .page-labs #labs-status time')) {
      if (t.getAttribute('datetime') !== '2026-12-15') {
        t.setAttribute('datetime', '2026-12-15');
        t.textContent = 'December 15, 2026';
      }
    }
    const makeCard = document.querySelector('#make .beat-card');
    if (makeCard && makeCard.getAttribute('data-labs-studios') !== '1') {
      makeCard.setAttribute('data-labs-studios', '1');
      const lead = makeCard.querySelector('p:not(.labs-note):not(.more-link)');
      if (lead) {
        lead.textContent = 'We draw parts in Autodesk Fusion with AI help and print brackets, jigs and custom shop objects on Bambu Lab P1S and H3C printers, alongside our 55W laser, eufyMake E1 UV printer and Canon PRO-310.';
      }
      const note = makeCard.querySelector('p.labs-note');
      if (note) {
        note.replaceChildren(
          makeNode('b', { text: 'On order & backed (not cutting yet):' }),
          ' our Sienci AltMill MK2 4\u00d74 with a 2.2 kW ATC spindle (ordered November 2026; spindle and 12-tool rack estimated early January 2027) and the InfiMaker K1 5-axis CNC we backed on Kickstarter (estimated February 2027).'
        );
      }
    }
  };

  const ensureArmPlayground = () => {
    if (document.getElementById('labs-arm-playground')) return;
    const anchor = document.getElementById('labs-physical');
    const main = document.getElementById('main') || document.querySelector('.page-labs');
    if (!anchor && !main) return;
    const sec = makeNode('section', {
      className: 'section tight labs-sec labs-arm-playground',
      id: 'labs-arm-playground',
      'aria-labelledby': 'labs-arm-h',
    }, [
      makeNode('div', { className: 'wrap' }, [
        makeNode('div', { className: 'labs-head' }, [
          makeNode('span', { className: 'eyebrow', text: 'Interactive 3D' }),
          makeNode('h2', { id: 'labs-arm-h', text: 'Play with the SO-101 arm on our bench' }),
          makeNode('p', { text: 'Drag the 3D bench to orbit, switch between Live 3D and Blender Cycles 4K, test Tasks (Cap pickup, Pen trace, Kitting, Safety zone), or test the simulated E-STOP.' }),
        ]),
        makeNode('div', { className: 'labs-arm-frame-wrap' }, [
          makeNode('iframe', {
            className: 'labs-arm-iframe',
            id: 'labs-arm-iframe',
            src: ARM_EMBED_URL,
            title: 'Interactive 3D SO-101 robot arm on our Seattle bench',
            loading: 'lazy',
            allow: 'fullscreen',
          }),
        ]),
        makeNode('div', { className: 'labs-arm-foot' }, [
          makeNode('p', { className: 'labs-fine', text: 'Same hardware rack shown inside the full DuetRight Labs workcell.' }),
          makeNode('a', { className: 'text-link', href: LABS_WEB_URL, rel: 'noopener', text: 'Open full Labs workcell' }),
        ]),
      ]),
    ]);
    if (anchor) anchor.insertAdjacentElement('afterend', sec);
    else main.append(sec);
  };

  const buildStudioCard = (bench) => makeNode('li', { className: 'labs-card labs-studio-card' }, [
    makeNode('span', { className: 'labs-studio-index', text: bench.index }),
    makeNode('h4', { text: bench.title }),
    makeNode('p', { className: 'labs-studio-rig', text: bench.rig }),
    makeNode('ul', { className: 'labs-studio-lines' }, bench.lines.map(([label, detail]) => makeNode('li', null, [
      makeNode('strong', { text: label }),
      ' \u2014 ' + detail,
    ]))),
  ]);

  const ensureBenchStudiosAndCnc = () => {
    const benchSec = document.getElementById('labs-bench');
    if (!benchSec) return;
    const grid = benchSec.querySelector('ul.labs-grid');
    if (grid && !grid.querySelector('[data-labs-altmill="1"]')) {
      grid.classList.remove('five');
      grid.classList.add('is-rack');
      let infimakerCard = null;
      for (const li of grid.querySelectorAll('li.labs-card')) {
        const h3 = li.querySelector('h3');
        if (!h3) continue;
        if (h3.textContent.trim() === 'Bambu Lab P1S') {
          h3.textContent = 'Bambu Lab P1S & H3C';
          const p = li.querySelector('p');
          if (p) p.textContent = 'Enclosed 3D printers for brackets, grippers, architectural maquettes and home objects made to fit.';
        } else if (h3.textContent.trim() === 'InfiMaker K1') {
          infimakerCard = li;
        }
      }
      for (const item of BENCH_ADDITIONS) {
        const card = makeNode('li', {
          className: 'labs-card',
          'data-labs-altmill': item.altmill ? '1' : null,
        }, [
          makeNode('span', { className: item.tagClass || 'labs-tag', text: item.tag }),
          makeNode('h3', { text: item.title }),
          makeNode('p', { text: item.desc }),
        ]);
        if (infimakerCard) infimakerCard.before(card);
        else grid.append(card);
      }
    }

    const wrap = benchSec.querySelector('.wrap');
    if (wrap && !wrap.querySelector('[data-labs-studios="1"]')) {
      const studiosBlock = makeNode('div', {
        className: 'labs-studios',
        id: 'labs-studios',
        'data-labs-studios': '1',
      }, [
        makeNode('div', { className: 'labs-studios-head' }, [
          makeNode('span', { className: 'eyebrow', text: 'DuetRight Studios' }),
          makeNode('h3', { text: 'Made-to-order shop work across five studio benches' }),
          makeNode('p', { text: 'Alongside our Seattle bathroom renovations, DuetRight Studios runs five digital fabrication benches \u2014 custom home objects, signage, textured prints and framing built to order in West Seattle.' }),
        ]),
        makeNode('ul', { className: 'labs-studios-grid' }, STUDIO_BENCHES.map(buildStudioCard)),
        makeNode('div', { className: 'labs-studios-foot' }, [
          makeNode('p', { className: 'labs-fine', text: 'Every studio bench shares the same West Seattle hardware rack logged here.' }),
          makeNode('a', { className: 'text-link', href: LABS_BENCH_URL, rel: 'noopener', text: 'See full Studio bench notes' }),
        ]),
      ]);
      const cncHeading = document.getElementById('labs-cnc-h');
      if (cncHeading) cncHeading.before(studiosBlock);
      else wrap.append(studiosBlock);
    }

    const table = benchSec.querySelector('table.labs-table');
    const tbody = table?.querySelector('tbody');
    if (table && tbody && !tbody.querySelector('[data-labs-altmill="1"]')) {
      const cap = table.querySelector('caption');
      if (cap) cap.textContent = 'Five CNC machines on our bench and compared in 2026';
      const altRow = makeNode('tr', { className: 'is-ours', 'data-labs-altmill': '1' }, [
        makeNode('th', { scope: 'row', text: 'Sienci AltMill MK2 4\u00d74 + 2.2 kW ATC' }),
        makeNode('td', { text: '3 (49" \u00d7 49")' }),
        makeNode('td', { text: 'About $6,500 (machine + 2.2 kW ATC)' }),
        makeNode('td', { text: 'Closed-loop shop router, auto-squaring' }),
        makeNode('td', { text: 'Ordered November 2026 for DuetRight Studios woodworking. ATC spindle, 12-tool rack and dust shoe estimated early January 2027; not cutting yet.' }),
      ]);
      tbody.prepend(altRow);
      const fine = benchSec.querySelector('.labs-table-hint + .labs-fine') || benchSec.querySelector('.labs-fine');
      if (fine) {
        fine.textContent = 'Prices reflect maker quotes and retail pricing verified in late 2026, and can change. A Kickstarter pledge isn\'t a store purchase, and delivery dates can slip. Neither the Sienci AltMill MK2 4\u00d74 (ordered November 2026; ATC spindle estimated early January 2027) nor the InfiMaker K1 (estimated February 2027) is cutting parts yet. We\'re not affiliated with Sienci Labs, InfiMaker, Makera, Carbide 3D, Bambu Lab, eufyMake, Canon or Autodesk.';
      }
    }
  };

  const bindArmIframeSound = () => {
    const iframe = document.getElementById('labs-arm-iframe');
    if (!iframe) return;
    let targetOrigin = 'https://duetright-labs.netlify.app';
    try { targetOrigin = new URL(iframe.src, location.href).origin; } catch {}
    const pushSoundState = () => {
      if (!iframe.contentWindow) return;
      const toggle = document.querySelector('[data-sfx-toggle]');
      const muted = window.DRSound ? Boolean(window.DRSound.isMuted()) : toggle?.getAttribute('aria-pressed') !== 'true';
      try {
        iframe.contentWindow.postMessage({ type: 'dr-sound-state', muted, enabled: !muted }, targetOrigin);
      } catch {}
    };
    iframe.addEventListener('load', pushSoundState);
    const watchToggle = (btn) => {
      if (!btn || btn.dataset.labsSoundBound === '1') return;
      btn.dataset.labsSoundBound = '1';
      new MutationObserver(pushSoundState).observe(btn, { attributes: true, attributeFilter: ['aria-pressed'] });
    };
    const initialBtn = document.querySelector('[data-sfx-toggle]');
    if (initialBtn) {
      watchToggle(initialBtn);
    } else if (typeof MutationObserver === 'function') {
      const mo = new MutationObserver(() => {
        const btn = document.querySelector('[data-sfx-toggle]');
        if (btn) {
          watchToggle(btn);
          pushSoundState();
          mo.disconnect();
        }
      });
      mo.observe(document.documentElement, { childList: true, subtree: true });
    }
    window.addEventListener('storage', (e) => {
      if (e.key === 'dr-sound' || e.key === null) pushSoundState();
    });
  };

  const hydrateLabsExtras = () => {
    updateDatesAndMakeBeat();
    ensureArmPlayground();
    ensureBenchStudiosAndCnc();
    bindArmIframeSound();
  };

  hydrateLabsExtras();
  paint();
})();
