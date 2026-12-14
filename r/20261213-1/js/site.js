// site.js: shared page behaviour (no Three.js here). Mobile menu, motion switch,
// reveal-on-scroll, CSS-3D tilt cards, before/after slider, story progress rail, prototype form.
(() => {
  const root = document.documentElement;
  const BASE = ((document.currentScript && document.currentScript.src) || (document.querySelector('script[src*="/js/"]') && document.querySelector('script[src*="/js/"]').src) || 'https://duetright.github.io/3d-site/r/20261213-1/js/site.js').replace(/\/js\/[^/]+(?:\?.*)?$/, '/');
  // v2: the reduced-motion class normally comes from the inline script in <head>; repeat it here (same rule)
  // so a page without that script still gets it. Idempotent on every page that has it.
  if (!root.classList.contains('motion-off')) {
    try { const m = localStorage.getItem('dr-motion'); if (m === 'off' || (m !== 'on' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) root.classList.add('motion-off'); } catch (e) { /* private mode */ }
  }
  const motionOn = () => !root.classList.contains('motion-off');
  // public mode (go-live W1): html.public from ?public=1 (head script) or the Webflow export; stills without people
  const pub = root.classList.contains('public');
  const still = (p) => (pub && p ? p.replace('/assets/stills/', '/assets/stills-public/') : p);
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  // ---------- mobile menu ----------
  const header = document.querySelector('.site-header');
  const menuBtn = document.querySelector('.menu-btn');
  if (header && menuBtn) {
    const setOpen = (open, fromGesture = false) => {
      const was = header.classList.contains('open');
      header.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.textContent = open ? 'Close' : 'Menu';
      if (fromGesture && was !== open) window.DRSound?.play?.(open ? 'slide' : 'settle');
    };
    menuBtn.addEventListener('click', (e) => setOpen(!header.classList.contains('open'), e.isTrusted));
    // keyboard (test 2026-11-29): Escape closes the open menu; Tab from Close goes into the menu, not to the page behind
    // it (the links come before the button in the page, so a plain Tab skipped them)
    const menuLinks = () => [...header.querySelectorAll('#nav a, #nav button')].filter((el) => el.offsetParent !== null);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && header.classList.contains('open')) { setOpen(false, e.isTrusted); menuBtn.focus(); }
    });
    menuBtn.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || e.shiftKey || !header.classList.contains('open')) return;
      const first = menuLinks()[0];
      if (first) { e.preventDefault(); first.focus(); }
    });
    // the last menu item hands Tab back to Close, so focus stays in the open menu
    header.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || e.shiftKey || !header.classList.contains('open')) return;
      const list = menuLinks();
      if (list.length && e.target === list[list.length - 1]) { e.preventDefault(); menuBtn.focus(); }
    });
    // test 2026-12-03: a tap outside the open menu, a menu link, and coming Back to the page (back/forward cache) close it
    document.addEventListener('pointerdown', (e) => { if (header.classList.contains('open') && !header.contains(e.target)) setOpen(false, e.isTrusted); });
    header.querySelectorAll('#nav a').forEach((a) => a.addEventListener('click', () => setOpen(false, false)));
    window.addEventListener('pageshow', (e) => { if (e.persisted) setOpen(false, false); });
  }

  // ---------- skip links: focus the target here, so a site-wide smooth-scroll handler cannot delay it ----------
  document.querySelectorAll('a.skip[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const t = document.getElementById(a.hash.slice(1));
    if (!t) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
    t.focus({ preventScroll: true });
    t.scrollIntoView({ block: 'start', behavior: motionOn() ? 'smooth' : 'auto' });
    history.replaceState(null, '', a.hash);
  }));

  // ---------- motion switch (persists; overrides the OS setting either way) ----------
  // test 2026-12-03: the name stays "Reduce motion" and aria-pressed carries the state (pressed = motion off)
  document.querySelectorAll('[data-motion-toggle]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(!motionOn())); /* TODO(WAIT M8, L19): Motion v1 off on every page (window.__drMotion in the export boot script) is not decided */
    btn.addEventListener('click', () => {
      try { localStorage.setItem('dr-motion', motionOn() ? 'off' : 'on'); } catch (e) { /* private mode */ }
      location.reload();
    });
  });

  // ---------- reveal on scroll ----------
  const reveals = document.querySelectorAll('.reveal');
  if (motionOn() && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach((el) => io.observe(el));
  } else reveals.forEach((el) => el.classList.add('in'));

  // ---------- CSS-3D tilt ----------
  if (motionOn() && finePointer) {
    document.querySelectorAll('[data-tilt]').forEach((el) => {
      const max = parseFloat(el.dataset.tilt) || 8;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--ry', `${(x * max).toFixed(2)}deg`);
        el.style.setProperty('--rx', `${(-y * max).toFixed(2)}deg`);
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
  }

  // ---------- before / after ----------
  document.querySelectorAll('[data-ba]').forEach((wrap) => {
    const frame = wrap.querySelector('.ba-frame');
    const range = wrap.querySelector('.ba-range');
    const imgB = wrap.querySelector('img.before'), imgA = wrap.querySelector('img.after');
    const title = wrap.querySelector('[data-ba-title]'), desc = wrap.querySelector('[data-ba-desc]');
    if (!frame || !range) return;                       // v2: a half-built pair must not stop the rest of this file
    const set = (v) => frame.style.setProperty('--pos', `${v}%`);
    range.addEventListener('input', () => set(range.value));
    set(range.value);
    // v2: "Before" and "After" are 44 px buttons (data-ba-set="100" | "0")
    wrap.querySelectorAll('[data-ba-set]').forEach((b) => b.addEventListener('click', () => { range.value = b.dataset.baSet; set(range.value); }));
    // 2026-12-06, Angelo 12/06: drag the handle on phones and tablets too, not only tap. Where the range ignores the
    // pointer (760 px and under, or a touch screen: css/v2.css), a finger moved sideways on the picture drags the
    // divider, which stays under the finger. Up and down still scrolls the page (touch-action: pan-y): the drag starts
    // only after 6 px sideways and more sideways than up or down. A mouse there drags from the press, as the range
    // does. Presses on Before / After stay button presses. The range's 'input' event keeps the buttons and keys in step.
    const put = (v, trusted) => {
      const prev = Number(range.value);
      range.value = v;
      const num = Number(range.value);
      range.dispatchEvent(new Event('input', { bubbles: true }));
      if (trusted && ((prev < 50 && num >= 50) || (prev > 50 && num <= 50))) window.DRSound?.play('wipe');
    };
    const at = (e) => { const r = frame.getBoundingClientRect(); return Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)); };
    let drag = null;
    frame.addEventListener('pointerdown', (e) => {
      if ((drag && drag.on) || e.target === range || e.target.closest('[data-ba-set]') || (e.pointerType === 'mouse' && e.button !== 0)) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, on: e.pointerType === 'mouse' };
      if (drag.on) { try { frame.setPointerCapture(e.pointerId); } catch (_) { /* pointer gone */ } put(at(e), e.isTrusted); }
    });
    frame.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.on) {
        const dx = Math.abs(e.clientX - drag.x), dy = Math.abs(e.clientY - drag.y);
        if (dx < 6 || dx <= dy) return;
        drag.on = true;
        try { frame.setPointerCapture(e.pointerId); } catch (_) { /* pointer gone */ }
      }
      put(at(e), e.isTrusted);
    });
    const end = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
    frame.addEventListener('pointerup', end);
    frame.addEventListener('pointercancel', end);
    if (motionOn() && finePointer) {
      frame.addEventListener('pointermove', (e) => {
        const r = frame.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        frame.style.setProperty('--ry', `${(x * 7).toFixed(2)}deg`);
        frame.style.setProperty('--rx', `${(-y * 5).toFixed(2)}deg`);
      });
      frame.addEventListener('pointerleave', () => { frame.style.setProperty('--rx', '0deg'); frame.style.setProperty('--ry', '0deg'); });
    }
    wrap.querySelectorAll('.ba-thumbs button').forEach((b) => {
      b.addEventListener('click', () => {
        wrap.querySelectorAll('.ba-thumbs button').forEach((o) => o.setAttribute('aria-pressed', 'false'));
        b.setAttribute('aria-pressed', 'true');
        if (imgB) { imgB.removeAttribute('data-src'); imgB.src = b.dataset.before; imgB.alt = b.dataset.altBefore || ''; }
        if (imgA) { imgA.removeAttribute('data-src'); imgA.src = b.dataset.after; imgA.alt = b.dataset.altAfter || ''; }
        if (title) title.textContent = b.dataset.title || '';
        if (desc) desc.textContent = b.dataset.desc || '';
        const note = wrap.querySelector('[data-ba-note]'); if (note) note.hidden = !b.hasAttribute('data-note');   // M12: the blur note goes with its pair
        range.value = 50; set(50);
      });
    });
  });

  // ---------- story progress rail (for sticky 3D scroll stories) ----------
  document.querySelectorAll('[data-story]').forEach((story) => {
    const steps = [...story.querySelectorAll('.stage-step')];
    if (steps.length < 2) return;
    const rail = document.createElement('nav');
    rail.className = 'rail';
    rail.setAttribute('aria-label', story.dataset.story || 'Story steps');
    steps.forEach((s, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', s.dataset.label || `Step ${i + 1}`);
      b.addEventListener('click', () => {
        const r = s.getBoundingClientRect();
        window.scrollTo({ top: window.scrollY + r.top + r.height / 2 - window.innerHeight / 2, behavior: motionOn() ? 'smooth' : 'auto' });
      });
      rail.appendChild(b);
    });
    rail.inert = true;
    document.body.appendChild(rail);
    const btns = [...rail.children];
    const update = () => {
      const r = story.getBoundingClientRect();
      const inView = r.top < window.innerHeight * 0.5 && r.bottom > window.innerHeight * 0.5;
      rail.classList.toggle('show', inView);
      rail.inert = !inView;                                  // hidden rail: no Tab stops (test 2026-11-29)
      story.classList.toggle('scrolled', window.scrollY - story.offsetTop > 40);
      let cur = 0, best = Infinity;
      steps.forEach((s, i) => {
        const sr = s.getBoundingClientRect();
        const d = Math.abs(sr.top + sr.height / 2 - window.innerHeight / 2);
        if (d < best) { best = d; cur = i; }
      });
      btns.forEach((b, i) => { if (i === cur) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      story.dispatchEvent(new CustomEvent('story:step', { detail: { index: cur } }));
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  });

  // ---------- reviews band parallax ----------
  const bands = document.querySelectorAll('.reviews-band .bg');
  if (bands.length && motionOn()) {
    const upd = () => bands.forEach((bg) => {
      const r = bg.parentElement.getBoundingClientRect();
      const p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
      bg.style.setProperty('--py', `${(p * -60).toFixed(1)}px`);
    });
    window.addEventListener('scroll', upd, { passive: true });
    upd();
  }

  // ---------- exploded layer stacks ----------
  document.querySelectorAll('[data-explode]').forEach((btn) => {
    const card = btn.closest('.stack-card');
    btn.addEventListener('click', () => {
      const open = card.classList.toggle('open');
      btn.setAttribute('aria-pressed', String(open));
      btn.textContent = open ? 'Put the layers back' : 'Pull the layers apart';
    });
  });

  // ---------- prototype form: never sends anything ----------
  document.querySelectorAll('form[data-proto]').forEach((form) => {
    const params = new URLSearchParams(location.search);
    const type = params.get('type');
    if (type) {
      const input = form.querySelector(`input[name="type"][value="${CSS.escape(type)}"]`);
      if (input) input.checked = true;
    }
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const note = document.querySelector('.proto-sent');
      if (note) { note.classList.add('show'); note.focus(); }
    });
  });

  // =====================================================================================================
  // v2 shell: window.DR (DESIGN-SPEC 2.1, 2.3, 2.5). Additive: it acts only on v2 markup
  // ([data-v2-story], [data-v2-tabs], .stage, .cta-bar, [data-ba-set]) and on body.v2, so the v1 pages,
  // process.html and process-v1.html behave as before. Page scripts run after this file.
  // =====================================================================================================
  const params = new URLSearchParams(location.search);
  const isV2 = !!(document.body && document.body.classList.contains('v2'));
  const phoneMQ = window.matchMedia('(max-width: 760px)');
  const navH = () => parseFloat(getComputedStyle(root).getPropertyValue('--nav-h')) || 68;
  const later = (fn) => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn, { once: true }) : setTimeout(fn, 0));
  if (params.get('poster') === '1') root.classList.add('poster-mode');

  // WebGL2 test: one context, released at once. ?webgl=0 (the harness's --no-webgl) forces false.
  let glOK;
  const testGL = () => {
    if (glOK !== undefined) return glOK;
    glOK = false;
    if (params.get('webgl') === '0') return glOK;
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (gl) { glOK = true; const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); }
    } catch (e) { glOK = false; }
    return glOK;
  };

  // DR.scene(url): the only way a v2 page requests three.js. No WebGL: nothing is imported.
  // test 2026-12-03 (was go-live W5: after the page's own load, which the Webflow runtime, jQuery and GSAP hold back on
  // a slow phone): the 3D starts once the page is parsed and has painted once; it then fades in over the poster
  // go-live W5: img[data-src] (photos lower on the page) load after the page's own load, as they come within 600 px of
  // the screen. Chrome starts loading="lazy" images up to 2,500 px away on a slow connection, which held up Home's load.
  const lazyImgs = [...document.querySelectorAll('img[data-src]')];
  if (lazyImgs.length) {
    const show = (img) => { if (img.dataset.src) img.src = img.dataset.src; img.removeAttribute('data-src'); };   // a thumb tap may have set it already
    const start = () => {
      if (!('IntersectionObserver' in window)) { lazyImgs.forEach(show); return; }
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }), { rootMargin: '600px 0px' });
      lazyImgs.forEach((i) => io.observe(i));
    };
    if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true });
  }
  // html.loaded: lower-band paintings (css/v2.css) start after the page's own load
  if (document.readyState === 'complete') root.classList.add('loaded'); else window.addEventListener('load', () => root.classList.add('loaded'), { once: true });
  const afterPaint = () => new Promise((res) => later(() => requestAnimationFrame(() => setTimeout(res, 0))));
  const scene = (url) => {
    if (!testGL()) return Promise.resolve(null);
    return afterPaint().then(() => import(new URL(url, document.baseURI).href)).catch((err) => {
      console.error('[dr] page scene failed to load:', url, err);
      root.classList.add('no-webgl');
      return null;
    });
  };

  // DR.story(section): beats of a [data-v2-story]. The active beat is the last card whose top has crossed the
  // trigger line: 55% of the viewport on desktop; on phones 200 px under the stage's bottom edge, or 110 px
  // above the viewport's bottom if that is higher. Dispatches dr:select { name, index } on the section.
  const story = (section) => {
    if (!section) return null;
    if (section.drCtl) return section.drCtl;
    const beats = [...section.querySelectorAll('.beat[data-beat]')];
    const names = beats.map((b) => b.dataset.beat);
    const stage = section.querySelector('.stage');
    // a sticky card (Home, desktop) reads its unstuck place: its beat's top plus the beat's top padding
    const top = (b) => {
      const c = b.querySelector('.beat-card') || b;
      if (c !== b && getComputedStyle(c).position === 'sticky') return b.getBoundingClientRect().top + (parseFloat(getComputedStyle(b).paddingTop) || 0);
      return c.getBoundingClientRect().top;
    };
    const sticky = () => !!stage && getComputedStyle(stage).position === 'sticky';
    const line = (afterJump) => {
      const vh = window.innerHeight;
      if (!phoneMQ.matches) return vh * 0.55;
      let bottom = navH();
      if (stage) bottom = afterJump ? (sticky() ? navH() + stage.offsetHeight : navH()) : Math.max(navH(), stage.getBoundingClientRect().bottom);
      return Math.min(bottom + 200, vh - 110);
    };
    // phones: "1 of 4" at the right of each story card's eyebrow (the hero is not counted)
    const counted = beats.filter((b) => !b.classList.contains('beat-hero'));
    counted.forEach((b, i) => {
      const eb = b.querySelector('.eyebrow');
      if (eb && !eb.querySelector('.beat-count')) {
        const s = document.createElement('span');
        s.className = 'beat-count'; s.textContent = `${i + 1} of ${counted.length}`;
        eb.appendChild(s);
      }
    });
    // desktop dot rail
    let railBtns = [];
    const labelled = beats.filter((b) => b.dataset.label);
    const rail = labelled.length > 1 ? document.createElement('nav') : null;
    const targetTop = (idx) => {
      if (idx === 0 && (names[0] === 'hero' || beats[0].classList.contains('beat-hero'))) {
        return Math.max(0, window.scrollY + section.getBoundingClientRect().top - navH());
      }
      return Math.max(0, window.scrollY + top(beats[idx]) - (line(true) - 8));
    };
    if (rail) {
      rail.className = 'rail v2-rail';
      rail.setAttribute('aria-label', section.getAttribute('aria-label') || 'Story steps');
      labelled.forEach((b) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-label', b.dataset.label);
        btn.addEventListener('click', () => window.scrollTo({ top: Math.round(targetTop(beats.indexOf(b))), behavior: motionOn() ? 'smooth' : 'instant' }));
        rail.appendChild(btn);
      });
      rail.inert = true;
      document.body.appendChild(rail);
      railBtns = [...rail.children];
    }
    let cur = -1, lockT = 0;
    const apply = (idx, notify) => {
      if (idx === cur) return;
      cur = idx;
      beats.forEach((b, i) => b.classList.toggle('is-active', i === idx));
      railBtns.forEach((btn, i) => { if (labelled[i] === beats[idx]) btn.setAttribute('aria-current', 'step'); else btn.removeAttribute('aria-current'); });
      if (notify) section.dispatchEvent(new CustomEvent('dr:select', { bubbles: true, detail: { name: names[idx], index: idx } }));
    };
    const update = () => {
      if (rail) {
        const r = section.getBoundingClientRect(), mid = window.innerHeight * 0.5;
        const on = r.top < mid && r.bottom > mid;
        rail.classList.toggle('show', on);
        rail.inert = !on;                                    // hidden rail: no Tab stops (test 2026-11-29)
      }
      if (!beats.length || performance.now() < lockT) return;
      const L = line(false);
      let idx = 0;
      beats.forEach((b, i) => { if (top(b) <= L) idx = i; });
      apply(idx, true);
    };
    let queued = false;
    const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    // set(name | index, { silent }): jump the scroll so that card's top sits 8 px above the line
    const set = (name, o = {}) => {
      const idx = typeof name === 'number' ? name : names.indexOf(name);
      if (idx < 0 || idx >= beats.length) return false;
      window.scrollTo({ top: Math.round(targetTop(idx)), behavior: 'instant' });
      lockT = performance.now() + 120;                    // the scroll event of this jump must not re-pick
      apply(idx, !o.silent);
      return true;
    };
    const ctl = { get current() { return names[cur < 0 ? 0 : cur]; }, get index() { return cur < 0 ? 0 : cur; }, beats: names, set, update };
    section.drCtl = ctl;
    later(update);                                         // after the page's ui script has its listener
    return ctl;
  };

  // DR.tabs(el): role="tablist" behaviour for [data-v2-tabs]; dr:select { name: the tab's data-beat, index }.
  const tabs = (el) => {
    if (!el) return null;
    if (el.drCtl) return el.drCtl;
    const list = el.getAttribute('role') === 'tablist' ? el : (el.querySelector('[role="tablist"]') || el);
    const tabEls = [...list.querySelectorAll('[role="tab"]')];
    const nameOf = (t) => t.dataset.beat || t.id;
    const panelOf = (t) => document.getElementById(t.getAttribute('aria-controls') || '');
    let cur = Math.max(0, tabEls.findIndex((t) => t.getAttribute('aria-selected') === 'true'));
    const apply = (idx, notify, focus) => {
      const changed = idx !== cur;
      cur = idx;
      tabEls.forEach((t, i) => {
        const on = i === idx;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const p = panelOf(t);
        if (p) p.hidden = !on;
      });
      if (focus) tabEls[idx].focus();
      if (notify && changed) el.dispatchEvent(new CustomEvent('dr:select', { bubbles: true, detail: { name: nameOf(tabEls[idx]), index: idx } }));
    };
    tabEls.forEach((t, i) => t.addEventListener('click', () => apply(i, true)));
    list.addEventListener('keydown', (e) => {
      const i = tabEls.indexOf(document.activeElement);
      if (i < 0) return;
      const n = tabEls.length;
      const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      apply((to + n) % n, true, true);
    });
    if (tabEls.length) apply(cur, false);
    const set = (name, o = {}) => {
      const idx = typeof name === 'number' ? name : tabEls.findIndex((t) => nameOf(t) === name);
      if (idx < 0 || idx >= tabEls.length) return false;
      apply(idx, !o.silent);
      return true;
    };
    const ctl = { get current() { return tabEls[cur] ? nameOf(tabEls[cur]) : null; }, get index() { return cur; }, beats: tabEls.map(nameOf), set };
    el.drCtl = ctl;
    return ctl;
  };

  // DR.stills(stageEl): without WebGL (or in stills mode) show the still of each beat that has one.
  const stillsMode = (stageEl) => root.classList.contains('no-webgl') || stageEl.classList.contains('use-stills');
  const stills = (stageEl) => {
    if (!stageEl) return null;
    if (stageEl.drStills) return stageEl.drStills;
    const section = stageEl.closest('section') || stageEl.parentElement;
    const img = stageEl.querySelector('.stage-still');
    let shownUrl = null, timer = 0;
    // r/20261204-1 (go-live DEFECTS 0): a stage marked data-still-fit has its stills rendered from the page itself at
    // five sizes (stills-public/fit/<size>/), each the same picture the 3D draws there: wide 2560x1372, ultra 3440x1372,
    // tablet 1536x1924 (portrait), phone 1560x1350, short (a phone under 700 px tall) 1500x800. The stage's own shape picks one; the old 960x720
    // stills stay for every other stage.
    const fitSize = () => {
      const r = stageEl.getBoundingClientRect();
      if (phoneMQ.matches) return r.height <= 230 || r.width / Math.max(1, r.height) > 1.5 ? 'short' : 'phone';   // short 1.875:1, phone 1.16:1
      const k = r.width / Math.max(1, r.height);
      return k > 2.2 ? 'ultra' : k < 1.2 ? 'tablet' : 'wide';             // tablet: a portrait stage (768 x 962)
    };
    const fitUrl = (u) => {
      if (!u || !stageEl.hasAttribute('data-still-fit')) return u;
      // the folder segment only (no quoted assets/ path here: the exporter turns those into absolute release URLs)
      return u.replace(/\/stills(-public)?\//, `/stills-public/fit/${fitSize()}/`);
    };
    let lastName = null;
    const show = (name) => {
      lastName = name || lastName;
      if (!img || !name || !section) return;
      const src = section.querySelector(`[data-beat="${CSS.escape(name)}"][data-still]`);
      if (!src) return;                                   // a beat without a still keeps the picture that is showing
      // public mode (go-live W1): the stills without people, and their own words where the figures were described
      const url = fitUrl(still(src.getAttribute('data-still'))), alt = (pub && src.getAttribute('data-still-alt-public')) || src.getAttribute('data-still-alt') || '';
      section.classList.add('has-still');
      if (url === shownUrl) return;
      shownUrl = url;
      const swap = () => {
        img.onload = () => img.classList.remove('is-fading');
        img.src = url; img.alt = alt; img.hidden = false;
      };
      clearTimeout(timer);
      if (img.hidden || !motionOn()) { img.classList.remove('is-fading'); swap(); return; }
      img.classList.add('is-fading');
      timer = setTimeout(swap, 150);
    };
    if (section) section.addEventListener('dr:beat', (e) => { if (stillsMode(stageEl)) show(e.detail && e.detail.name); });
    if (stageEl.hasAttribute('data-still-fit')) {               // a resize that changes the size picks the other picture
      let t = 0;
      addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (stillsMode(stageEl) && lastName) show(lastName); }, 200); });
    }
    const ctl = { show: (name) => show(name || (window.__dr && window.__dr.beat)) };
    stageEl.drStills = ctl;
    return ctl;
  };

  // DR.useStills(stageEl): slow phone or lost context: hide the canvas, show poster and stills.
  const useStills = (stageEl) => {
    if (!stageEl) return null;
    stageEl.classList.add('use-stills');
    root.classList.add('dr-stills');
    const s = stills(stageEl);
    if (s) s.show();
    return s;
  };

  window.DR = {
    get webgl() { return testGL(); },
    get motion() { return motionOn(); },
    phone: () => phoneMQ.matches || root.classList.contains('poster-mode'),
    scene, story, tabs, stills, useStills, public: pub, still,
  };

  if (!isV2) return;                                      // everything below wires v2 pages only

  if (!testGL()) root.classList.add('no-webgl');
  const stages = [...document.querySelectorAll('.stage')];
  if (root.classList.contains('poster-mode') && stages[0]) stages[0].classList.add('poster-stage');
  document.querySelectorAll('[data-v2-story]').forEach(story);
  document.querySelectorAll('[data-v2-tabs]').forEach(tabs);
  stages.forEach((st) => {
    stills(st);
    const cv = st.querySelector('.stage-canvas');
    if (cv) cv.addEventListener('webglcontextlost', () => { console.warn('[dr] WebGL context lost: showing the stills'); useStills(st); });
  });
  later(() => stages.forEach((st) => { if (stillsMode(st)) stills(st).show(); }));

  // fixed prototype badge (desktop): marked .is-tucked while it would cover the closing card's heading; a page's
  // own CSS decides what tucked looks like (Pricing hides it). Prototype chrome never sits on a headline.
  const badge = document.querySelector('.proto-badge');
  const bandH = document.querySelector('.cta-band h2');
  if (badge && bandH) {
    let qb = false;
    const tuck = () => {
      qb = false;
      if (getComputedStyle(badge).position !== 'fixed') { badge.classList.remove('is-tucked'); return; }
      const a = badge.getBoundingClientRect(), h = bandH.getBoundingClientRect();
      badge.classList.toggle('is-tucked', a.left < h.right && a.right > h.left && a.top < h.bottom && a.bottom > h.top);
    };
    const onB = () => { if (!qb) { qb = true; requestAnimationFrame(tuck); } };
    window.addEventListener('scroll', onB, { passive: true });
    window.addEventListener('resize', onB);
    later(tuck);
  }

  // phone CTA bar: hidden while a primary CTA or the CTA band is on screen, while a story stage or the
  // Process drive is pinned (unless it has data-bar="keep"), and while a text field or the form has focus (keyboard up)
  const bar = document.querySelector('.cta-bar');
  if (bar) {
    const seen = new Set();
    const watch = [...document.querySelectorAll('[data-cta-primary], .cta-band, .site-footer')];
    // a story or drive with data-bar="keep" keeps the bar while pinned (test 2026-11-29: on the Blog the bar never showed;
    // test 2026-12-03: on a phone the pinned stories of Home, Design and Our Process left no request button)
    const pins = [...document.querySelectorAll('[data-v2-story]:not([data-bar="keep"]), .stage-section[data-story]:not([data-bar="keep"])')];
    let ioReady = !watch.length || !('IntersectionObserver' in window), pinned = false, typing = false;
    const render = () => bar.classList.toggle('is-hidden', !ioReady || seen.size > 0 || pinned || typing);
    const checkPin = () => {
      pinned = pins.some((s) => {
        const st = s.querySelector('.stage, .stage-sticky');
        if (!st) return false;
        const cs = getComputedStyle(st);
        if (cs.position !== 'sticky') return false;
        const t = parseFloat(cs.top) || 0, r = s.getBoundingClientRect();
        return r.top <= t + 1 && r.bottom >= t + st.offsetHeight - 1;
      });
      render();
    };
    if (!ioReady) {
      const io = new IntersectionObserver((entries) => {
        for (const e of entries) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); }
        ioReady = true; render();
      });
      watch.forEach((el) => io.observe(el));
    }
    // test 2026-12-03: an iframe with focus is the request form (Jobber), so it counts as typing
    const isText = (el) => !!el && (el.tagName === 'IFRAME' || el.tagName === 'TEXTAREA' || el.isContentEditable ||
      (el.tagName === 'INPUT' && !/^(radio|checkbox|submit|button|reset|range|color|file|image|hidden)$/i.test(el.type)));
    const recheck = () => setTimeout(() => { typing = isText(document.activeElement); render(); }, 0);
    document.addEventListener('focusin', (e) => { typing = isText(e.target); render(); });
    document.addEventListener('focusout', recheck);
    // a tap into the iframe may send this page no focusin, but its window blurs (and gets focus back after)
    window.addEventListener('blur', recheck);
    window.addEventListener('focus', recheck);
    let q = false;
    window.addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; checkPin(); }); } }, { passive: true });
    window.addEventListener('resize', checkPin);
    bar.classList.add('is-hidden');
    checkPin();
  }

  // ---------- returning clients: the gold key (design 2026-12-10) ----------
  // Every [data-rc-open] opens the "Welcome back" panel of js/returning.js. That file is asked for once the page has
  // loaded and gone quiet, or at once when a key is touched, pointed at or focused; a click that comes before it is
  // there is held and opened as soon as it arrives. If it cannot load, the key is the link it is in the markup (the
  // Client Hub sign-in). A link or a QR code can open the panel too: any page with #returning.
  {
    const rc = (window.DRRC = window.DRRC || {});
    const keyOf = (e) => (e.target && e.target.closest ? e.target.closest('[data-rc-open]') : null);
    const linked = () => location.hash === '#returning' || (pub && location.hash === '#again');
    let asked = false;
    const load = () => {
      if (asked || rc.open) return;
      asked = true;
      const s = document.createElement('script');
      s.src = BASE + 'js/returning.js?v=f77b2146';
      s.onerror = () => { asked = false; s.remove(); const k = rc.held; rc.held = null; if (k && k.href) location.href = k.href; };
      document.head.appendChild(s);
    };
    // Preserve the triggering gesture through the asynchronous Ask -> Returning handoff.
    rc.fromAsk = (key, gesture) => {
      if (rc.open) return rc.open(key, { gesture });
      rc.held = key; rc.heldGesture = gesture; load();
    };
    if (document.querySelector('[data-rc-open]') || linked()) {
      document.addEventListener('click', (e) => {
        const k = keyOf(e);
        if (!k || rc.open || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
        e.preventDefault(); rc.held = k; rc.heldGesture = e.isTrusted; load();
      });
      document.addEventListener('keydown', (e) => {
        const k = e.key === ' ' && keyOf(e);
        if (!k || rc.open) return;
        e.preventDefault(); rc.held = k; rc.heldGesture = e.isTrusted; load();
      });
      const warm = (e) => { if (keyOf(e)) load(); };
      ['pointerdown', 'pointerover', 'focusin'].forEach((t) => document.addEventListener(t, warm, { passive: true }));
      window.addEventListener('hashchange', () => { if (linked()) load(); });
      const idle = () => (window.requestIdleCallback ? requestIdleCallback(load, { timeout: 6000 }) : setTimeout(load, 2500));
      if (linked()) load();
      else if (document.readyState === 'complete') idle();
      else window.addEventListener('load', idle);
    }
  }

  // ---------- "Ask a question": the chat panel (2026-12-11) ----------
  // Every [data-ask-open] opens the panel of js/ask.js. That file is asked for only when one of them is pressed, so a
  // visitor who never asks pays nothing for it. If it cannot load, the button is the link it is in the markup (Contact).
  if (document.querySelector('[data-ask-open]')) {
    const aq = (window.DRASK = window.DRASK || {});
    let asked = false;
    const load = () => {
      if (asked || aq.open) return;
      asked = true;
      const s = document.createElement('script');
      s.src = BASE + 'js/ask.js?v=2c1c1e15';
      s.onerror = () => { asked = false; s.remove(); const k = aq.held; aq.held = null; if (k && k.href) location.href = k.href; };
      document.head.appendChild(s);
    };
    const askOf = (e) => (e.target && e.target.closest ? e.target.closest('[data-ask-open]') : null);
    document.addEventListener('keydown', (e) => {
      const k = e.key === ' ' && askOf(e);
      if (!k || aq.open) return;
      e.preventDefault(); aq.held = k; aq.heldGesture = aq._heldGesture = e.isTrusted; load();
    });
    document.addEventListener('pointerdown', (e) => { if (askOf(e)) load(); }, { passive: true });
    document.addEventListener('click', (e) => {
      const k = askOf(e);
      if (!k || aq.open || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault(); aq.held = k; aq.heldGesture = aq._heldGesture = e.isTrusted; load();
    });
  }
})();
