// js/ui-quiz.js: the DuetRight Bathroom Style Explorer's HTML state. Made from release r/20261213-1. Classic script, no imports;
// runs with or without WebGL2. Owns the choice groups ([data-quiz-group] > [data-quiz-choice]), accessories, the peel toggle
// ([data-quiz-peel]), the camera views ([data-quiz-view]), the live summary card, the URL query and window.__dr. The 3D
// (js/pages/bathroom-style-quiz.js) only listens to dr:quiz { state, view, snap } on [data-quiz-story] and reads window.__dr.state.
// The query (?finish=&threshold=&enclosure=&accent=&head=&comfort=&hardware=&niche=&peel=) is read on load and rewritten (replaceState) on
// every change, so the address bar is always a shareable link. Honest guidance only: no prices are made up here; cost
// questions go to the Pricing page (/3d-staging/cost-explorer).
(() => {
  const section = document.querySelector('[data-quiz-story]');
  if (!section) return;

  // ---------- the choices, their names and what they mean ----------
  const GROUPS = {
    finish: ['subway', 'microcement'],
    threshold: ['curbless', 'curb', 'tub'],
    enclosure: ['glass', 'pony'],
    accent: ['none', 'back', 'pony', 'both'],
    head: ['wallArm', 'rain'],
    comfort: ['standard', 'accessible'],
    hardware: ['black', 'nickel', 'brass'],
  };
  const ORDER = Object.keys(GROUPS);
  const DEFAULTS = { finish: 'subway', threshold: 'curbless', enclosure: 'glass', accent: 'none', head: 'wallArm', comfort: 'standard', hardware: 'black', niche: true, peel: false };
  const NAMES = {
    subway: 'Subway Tile', microcement: 'Seamless Microcement',
    curbless: 'Curbless Entry', curb: 'Low-Threshold Curb', tub: 'Alcove Tub',
    glass: 'Frameless Glass Panel', pony: 'Half Wall + Glass',
    rain: 'Overhead Rain', wallArm: 'Angled Head',
    standard: 'Standard Setup', accessible: 'Grab Bar + Handheld',
    brass: 'Brushed Gold', black: 'Matte Black', nickel: 'Brushed Nickel',
  };
  // the buttons on the page win over the defaults, so the words live in the HTML
  section.querySelectorAll('[data-quiz-group]:not([data-quiz-group="accent"]) [data-quiz-choice]').forEach((b) => {
    const k = b.dataset.quizChoice, t = (b.textContent || '').trim();
    if (k in NAMES && t) NAMES[k] = t;
  });
  // The accent wall is an add-on: the back wall, the half wall, or both in the same second color.
  const halfWall = (s) => s.enclosure === 'pony' && s.threshold !== 'tub';
  const accentOf = (s) => ({ none: '', back: 'Accent on the back wall', pony: 'Accent on the half wall', both: 'Accent on the back wall and the half wall' })[s.accent];
  const accentPick = (s) => accentOf(s) || 'No accent wall';
  const VIEWS = ['front', 'detail', 'layers'];
  const VIEW_NAMES = { front: 'Full View', detail: 'Valve & Niche', layers: 'Behind the Wall' };
  section.querySelectorAll('[data-quiz-view]').forEach((b) => {
    const k = b.dataset.quizView, t = (b.textContent || '').trim();
    if (k in VIEW_NAMES && t) VIEW_NAMES[k] = t;
  });

  const detailLabel = VIEW_NAMES.detail;
  // ---------- state ----------
  const state = Object.assign({}, DEFAULTS);   // one live object: window.__dr.state always points at it
  let view = 'front';

  const valid = (g, v) => Object.hasOwn(GROUPS, g) && GROUPS[g].includes(v);
  const truthy = (v) => /^(1|true|yes|on)$/i.test(String(v || ''));
  const readQuery = (reset) => {
    if (reset) { Object.assign(state, DEFAULTS); view = 'front'; }
    let q;
    try { q = new URLSearchParams(location.search); } catch (e) { return; }
    ORDER.forEach((g) => { const v = q.get(g); if (v && valid(g, v)) state[g] = v; });
    const niche = q.get('niche');
    if (truthy(niche)) state.niche = true;
    else if (/^(0|false|off|no)$/i.test(niche)) state.niche = false;
    if (q.has('peel')) state.peel = truthy(q.get('peel'));
    const v = q.get('view');
    if (v && VIEWS.includes(v)) view = v;
    if (state.peel) view = 'layers';
    else if (view === 'layers') view = 'front';
  };

  const shareUrl = () => {
    let u;
    try { u = new URL(location.href); } catch (e) { return location.href; }
    ORDER.forEach((g) => u.searchParams.set(g, state[g]));
    u.searchParams.set('niche', state.niche ? '1' : '0');
    u.searchParams.set('peel', state.peel ? '1' : '0');
    u.searchParams.delete('view');
    return u.href;
  };
  const writeQuery = () => {
    try {
      const u = new URL(shareUrl());
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    } catch (e) { /* file:// or a sandboxed frame */ }
  };

  // ---------- the summary: honest architectural guidance, no prices ----------
  const titleOf = (s) => {
    const base = { curbless: 'Curbless walk-in shower', curb: 'Walk-in shower with a low curb', tub: 'Alcove tub-shower' }[s.threshold];
    const fin = { subway: 'in subway tile', microcement: 'in seamless microcement' }[s.finish];
    return `${base} ${fin}`;
  };
  const notesOf = (s) => {
    const out = [];
    const wp = {
      curbless: 'A curbless entry needs the shower floor recessed or sloped so water runs to the drain, with the waterproofing membrane carried past the wet area. That can mean changes to the floor framing, so we check the joists first.',
      curb: 'A low curb holds the water in, so the floor framing usually stays as it is. The waterproofing membrane wraps up and over the curb before the finish goes on.',
      tub: 'The tub holds the water. The walls above it get a waterproofing membrane behind the finish, lapped over the tub’s flange so water runs into the tub, not behind it.',
    }[s.threshold];
    const wpFin = s.finish === 'microcement'
      ? ' Microcement goes over that membrane too: the finish itself is not the waterproofing.'
      : '';
    out.push(['Waterproofing', wp + wpFin]);
    out.push(['Entry', {
      curbless: 'No step in, the easiest entry with a walker, a wheelchair or a sleepy morning.',
      curb: 'A low step in. Easy for most people, and simpler to build than a curbless floor.',
      tub: s.comfort === 'accessible'
        ? 'You step over the tub wall to shower. With a grab bar and a handheld it works, but if getting in and out is the worry, a curbless shower is usually the easier long-term choice. Ask us about it.'
        : 'You step over the tub wall to shower. Good if you want to keep a bath; harder for anyone unsteady on their feet.',
    }[s.threshold]]);
    out.push(['Finish care', {
      subway: 'Subway tile has grout lines to keep clean; a sealed or epoxy grout makes that easier, and a chipped tile can be swapped on its own.',
      microcement: 'Seamless microcement has no grout lines. It is sealed with a topcoat that wants gentle, pH-neutral cleaners and a fresh coat of sealer from time to time.',
    }[s.finish]]);
    out.push([s.enclosure === 'pony' ? 'Half wall' : 'Glass', {
      glass: s.threshold === 'tub'
        ? 'The glass slides along the tub rim, so you can step in without swinging a door into the room. A squeegee after showers keeps it clear.'
        : 'One fixed frameless panel keeps the room open and light. A squeegee after showers keeps it clear.',
      pony: s.threshold === 'tub'
        ? 'With an alcove tub, the tub rim already sets the enclosure line, so the model shows sliding tub glass above the rim. Switch to a curbless or curb walk-in shower to preview a half wall with glass.'
        : 'A half wall gives the shower some privacy, with clear glass on top so light still crosses the room.',
    }[s.enclosure]]);
    if (s.accent !== 'none') {
      const add = 'It is an add-on.';
      const need = ' Pick Half Wall + Glass with a walk-in shower to see it on the half wall.';
      out.push(['Accent wall', {
        back: `The back wall, between the two side walls, in a second color. ${add}`,
        pony: `The half wall in a second color. ${add}${halfWall(s) ? '' : need}`,
        both: `The back wall and the half wall in the same second color. ${add}${halfWall(s) ? '' : need}`,
      }[s.accent]]);
    }
    const headNote = s.threshold === 'tub'
      ? 'The shower head and the tub spout share one wall. The valve sits across from them, by the way in, so you can turn it on without getting wet.'
      : s.head === 'rain'
        ? 'An overhead rain head drops the water straight down, so it needs more room around you. The valve sits by the entry, across from the head, so you can turn it on without getting wet.'
        : 'An angled head throws the water into the shower, away from the way in. The valve sits by the entry, across from the head, so you can turn it on without getting wet.';
    out.push(['Shower head', headNote + (s.comfort === 'accessible' ? ' The handheld hangs on the same wall as the head. It is a second outlet, so the valve needs a diverter.' : '')]);
    out.push(['Comfort', {
      standard: 'Ask us to add blocking in the wall framing now, so a grab bar can go in later without opening the wall.',
      accessible: 'Solid blocking goes into the framing before the walls are closed, so the grab bar anchors into wood, not just the finish. A handheld on a slide bar works seated or standing.',
    }[s.comfort]]);
    if (s.peel) {
      out.push(['Behind the wall', 'From the room side: the finish, the waterproofing membrane, the board, then the studs with the pipes between them. You never see this part once the walls close.', 'is-peel']);
    }
    return out;
  };
  const accessories = (s) => s.niche ? 'Recessed Niche & Towel Warmer' : 'No recessed niche or towel warmer';
  const summary = () => {
    const s = Object.assign({}, state);
    const title = titleOf(s);
    const sub = [NAMES[s.enclosure], accentOf(s), NAMES[s.head], NAMES[s.comfort], NAMES[s.hardware], accessories(s)].filter(Boolean).join(' · ');
    const notes = notesOf(s);
    const picks = [...ORDER.map((g) => (g === 'accent' ? accentPick(s) : NAMES[s[g]])), accessories(s)];
    let costUrl = q('.quiz-cost a[href]')?.getAttribute('href') || (location.pathname.startsWith('/3d-staging/') ? '/3d-staging/cost-explorer' : '/cost-explorer');
    try { costUrl = new URL(costUrl, location.href).href; } catch (e) { /* keep the path */ }
    const text = [
      'DuetRight Bathroom Style Explorer',
      title,
      `Choices: ${picks.join(', ')}${s.peel ? ' (looked behind the wall)' : ''}`,
      '',
      ...notes.map(([k, v]) => `- ${k}: ${v}`),
      '',
      'We confirm these choices against the measurements of your room.',
      `Explore project scopes at ${costUrl}`,
      `This layout: ${shareUrl()}`,
    ].join('\n');
    return { title, sub, notes, picks, text, url: shareUrl() };
  };

  // ---------- the page ----------
  const q = (s) => section.querySelector(s);
  const label = q('[data-stage-label]');
  const titleEl = q('[data-quiz-summary-title]');
  const subEl = q('[data-quiz-summary-sub]');
  const listEl = q('[data-quiz-summary-list]');
  const announce = q('[data-quiz-announce]');
  const nicheBtn = q('[data-quiz-acc="niche"]');
  const peelBtn = q('[data-quiz-peel]');
  const copyBtn = q('[data-quiz-copy]');
  const askBtn = q('[data-quiz-ask]');
  const copyStatus = q('[data-quiz-copy-status]') || q('.quiz-copy-status');
  const groupEls = [...section.querySelectorAll('[data-quiz-group]')].filter((g) => GROUPS[g.dataset.quizGroup]);
  const viewBtns = [...section.querySelectorAll('[data-quiz-view]')].filter((b) => VIEWS.includes(b.dataset.quizView));
  const buttonsOf = (g) => [...g.querySelectorAll('[data-quiz-choice]')].filter((b) => valid(g.dataset.quizGroup, b.dataset.quizChoice));

  const paint = () => {
    groupEls.forEach((g) => {
      const cur = state[g.dataset.quizGroup];
      buttonsOf(g).forEach((b) => {
        const on = b.dataset.quizChoice === cur;
        b.setAttribute('aria-pressed', String(on));
        b.tabIndex = on ? 0 : -1;                               // one Tab stop per group; the arrows move inside it
      });
    });
    VIEW_NAMES.detail = state.niche ? detailLabel : 'Valve & Trim';
    viewBtns.forEach((b) => {
      if (b.dataset.quizView === 'detail') b.textContent = VIEW_NAMES.detail;
      const on = b.dataset.quizView === view;
      b.setAttribute('aria-pressed', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    if (nicheBtn) nicheBtn.setAttribute('aria-pressed', String(state.niche));
    section.dataset.niche = state.niche ? 'on' : 'off';
    if (peelBtn) peelBtn.setAttribute('aria-pressed', String(!!state.peel));
    if (label) { label.textContent = VIEW_NAMES[view] || ''; label.hidden = !VIEW_NAMES[view]; }
    section.dataset.view = view;
    ORDER.forEach((g) => { section.dataset[g] = state[g]; });
    section.dataset.peel = state.peel ? 'on' : 'off';

    const sm = summary();
    if (titleEl) titleEl.textContent = sm.title;
    if (subEl) subEl.textContent = sm.sub;
    if (listEl) {
      const frag = document.createDocumentFragment();
      sm.notes.forEach(([k, v, cls]) => {
        const li = document.createElement('li');
        if (cls) li.className = cls;
        const b = document.createElement('b');
        b.textContent = `${k}:`;
        li.append(b, ` ${v}`);
        frag.appendChild(li);
      });
      listEl.replaceChildren(frag);
    }
    return sm;
  };

  let ready = false, sayT = 0;
  const say = (msg) => {
    if (!announce || !ready) return;
    clearTimeout(sayT);
    sayT = setTimeout(() => { announce.textContent = msg; }, 250);   // one message after a burst of arrow keys
  };
  const emit = (snap) => {
    const dr = window.__dr;
    dr.state = state; dr.view = view;
    const sm = paint();
    if (ready) writeQuery();
    section.dispatchEvent(new CustomEvent('dr:quiz', { detail: { state: Object.assign({}, state), view, snap: !!snap } }));
    return sm;
  };

  // set('finish', 'microcement'), set({ finish: 'microcement', peel: true }, { snap: true })
  const set = (g, v, o) => {
    let patch = g, opts = v;
    if (typeof g === 'string') { patch = { [g]: v }; opts = o; }
    if (!patch || typeof patch !== 'object') return false;
    let changed = false;
    Object.keys(patch).forEach((k) => {
      if (k === 'niche') {
        if (typeof patch.niche === 'boolean' && state.niche !== patch.niche) {
          state.niche = patch.niche;
          changed = true;
        }
      } else if (k === 'peel') {
        const p = !!patch.peel;
        if (p !== state.peel) { state.peel = p; changed = true; }
        const nv = p ? 'layers' : (view === 'layers' ? 'front' : view);
        if (nv !== view) { view = nv; changed = true; }
      } else if (valid(k, patch[k]) && state[k] !== patch[k]) {
        state[k] = patch[k]; changed = true;
      }
    });
    if (!changed) return false;
    const sm = emit(opts && opts.snap);
    say(`Summary updated. ${sm.title}. ${sm.sub}.`);
    return true;
  };
  // the camera: Behind the Wall is the peel, so the two always agree
  const setView = (v, o) => {
    if (!VIEWS.includes(v)) return false;
    const peel = v === 'layers';
    if (v === view && peel === state.peel) return false;
    view = v;
    if (peel !== state.peel) state.peel = peel;
    emit(o && o.snap);
    say(`${VIEW_NAMES[v]}${peel ? ': looking behind the wall' : ''}.`);
    return true;
  };

  // keep anything already there
  window.__dr = Object.assign(window.__dr || {}, { state, set, view, setView, summary, shareUrl });

  // ---------- controls ----------
  groupEls.forEach((g) => {
    const name = g.dataset.quizGroup;
    g.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('[data-quiz-choice]');
      if (!b || !g.contains(b)) return;
      set(name, b.dataset.quizChoice);
    });
  });
  viewBtns.forEach((b) => b.addEventListener('click', () => setView(b.dataset.quizView)));
  if (nicheBtn) nicheBtn.addEventListener('click', () => set('niche', !state.niche));
  if (peelBtn) peelBtn.addEventListener('click', () => set('peel', !state.peel));

  // keyboard: inside a group (or the views) the arrows move and choose, like a radio group; Home / End jump
  const KEYS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
  const rove = (container, btns, choose) => {
    container.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const b = e.target.closest && e.target.closest('button');
      if (!b || !btns.includes(b)) return;
      const n = btns.length, i = btns.indexOf(b);
      let to;
      if (e.key in KEYS) to = (i + KEYS[e.key] + n) % n;
      else if (e.key === 'Home') to = 0;
      else if (e.key === 'End') to = n - 1;
      else return;
      e.preventDefault();
      const next = btns[to];
      choose(next);
      next.focus({ preventScroll: true });
    });
  };
  groupEls.forEach((g) => { const btns = buttonsOf(g); rove(g, btns, (b) => set(g.dataset.quizGroup, b.dataset.quizChoice)); });
  const viewsEl = q('[data-quiz-views]') || (viewBtns[0] && viewBtns[0].parentElement);
  if (viewsEl && viewBtns.length) rove(viewsEl, viewBtns, (b) => setView(b.dataset.quizView));

  // ---------- copy the summary and the link ----------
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
    statusT = setTimeout(() => {                               // cleared first, so a repeat message is read out again
      copyStatus.textContent = msg;
      statusT = setTimeout(() => { copyStatus.textContent = ''; }, 6000);
    }, 40);
  };
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const sm = summary();
      copyText(sm.text).then(
        () => status('Copied: your style summary and a link to this layout.'),
        () => status(`Copying didn't work here. Your link: ${sm.url}`),
      );
    });
  }

  // ---------- ask the site assistant about this layout ----------
  const askPrompt = () => {
    const s = state;
    const parts = [
      NAMES[s.threshold].toLowerCase(),
      NAMES[s.finish].toLowerCase(),
      NAMES[s.enclosure].toLowerCase(),
      accentPick(s).toLowerCase(),
      NAMES[s.head].toLowerCase(),
      s.comfort === 'accessible' ? 'a grab bar with a handheld' : 'the standard setup',
      NAMES[s.hardware] + ' hardware',
      s.niche ? 'a recessed niche and towel warmer' : 'no recessed niche or towel warmer',
    ];
    return `In the Bathroom Style Explorer I picked ${parts.join(', ')}. What should I know about waterproofing, upkeep and next steps for this layout in my bathroom?`;
  };
  if (askBtn) {
    askBtn.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;   // a new tab keeps the link
      e.preventDefault();
      const promptText = askPrompt();
      const ask = (window.DRASK = window.DRASK || {});
      ask.pendingPrefill = promptText;
      if (typeof ask.open === 'function') { ask.open(askBtn, { prefill: promptText, gesture: e.isTrusted }); return; }
      const opener = document.querySelector('.header-ask[data-ask-open]') || document.querySelector('[data-ask-open]');
      if (opener) {
        opener.click();
        // The delegated header click is synthetic. Preserve the original quiz press.
        ask.held = askBtn;
        ask.heldGesture = ask._heldGesture = e.isTrusted;
      }
      else if (askBtn.href) location.href = askBtn.href;
    });
  }

  // ---------- start ----------
  readQuery();
  emit(true);
  ready = true;
  // a later change of the address (back / forward on a pushed state from elsewhere) is read again
  window.addEventListener('popstate', () => {
    const before = JSON.stringify(state) + view;
    readQuery(true);
    if (JSON.stringify(state) + view !== before) emit(true);
  });
})();
