// js/ui-home.js: Home's HTML state (DESIGN-SPEC 2.1, 2.5, 3.1). Classic script, no imports; runs with or without WebGL.
// Owns window.__dr = { beats, beat, go, switches } and is the only thing that dispatches dr:beat.

// One home for prices (DESIGN-R3 4): dollar figures are [data-prices-extra][hidden] by default; ?prices=1 shows them
// (remembered for the visit in sessionStorage 'dr-prices'), ?prices=0 forgets it. Runs before the rest of the page.
(() => {
  if (document.documentElement.classList.contains('public')) return;   // L18: the public page ignores ?prices
  try {
    const q = new URLSearchParams(location.search).get('prices');
    if (q === '1') sessionStorage.setItem('dr-prices', '1');
    else if (q === '0') sessionStorage.removeItem('dr-prices');
    if (sessionStorage.getItem('dr-prices') !== '1') return;
  } catch (e) { return; }
  document.querySelectorAll('[data-prices-extra]').forEach((el) => el.removeAttribute('hidden'));
  document.querySelectorAll('[data-prices-button]').forEach((el) => el.setAttribute('hidden', ''));
  document.documentElement.classList.add('prices-on');
})();

// The before-and-after photo pair (DESIGN-R3 1): the pressed button is marked and the hint says what is shown.
(() => {
  const wrap = document.querySelector('.ba-section [data-ba]');
  if (!wrap) return;
  const btns = [...wrap.querySelectorAll('[data-ba-set]')], hint = wrap.querySelector('[data-ba-hint]');
  const says = { 100: 'Before: framed glass shower and an almond sink.', 0: 'After: walk-in shower with a recessed niche, grab bar and new vanity.' };
  const mark = (b) => btns.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  btns.forEach((b) => b.addEventListener('click', () => { mark(b); if (hint) hint.textContent = says[b.dataset.baSet]; }));
  const range = wrap.querySelector('.ba-range');
  if (range) range.addEventListener('input', () => mark(null));
})();

(() => {
  const section = document.querySelector('[data-v2-story]');
  if (!section || !window.DR) return;
  const story = DR.story(section);
  const beats = ['hero', 'tub', 'open', 'membrane', 'reveal'];
  const emit = (name, snap) => {
    const waits = [];
    window.__dr.beat = name;
    section.dispatchEvent(new CustomEvent('dr:beat', { detail: { name, index: beats.indexOf(name), snap: !!snap, wait: (p) => waits.push(p) } }));
    return Promise.all(waits);                                  // resolves at once when there is no 3D
  };
  const go = (b, o = {}) => {
    const name = typeof b === 'number' ? beats[b] : b;
    if (!beats.includes(name)) return Promise.resolve();
    story.set(name, { silent: true });
    return emit(name, o.snap);
  };
  // Controls that act on a picture (DESIGN-R3 1). The 3D stage has none: it follows the scroll, and the reveal
  // card's enclosure link goes to design.html#compare. The photo pair's two buttons are the page's switches.
  const toBa = "document.querySelector('.ba-section').scrollIntoView({block:'center'})";
  const switches = [
    { id: 'ba-after', control: '.ba-section .ba-label.a', from: `${toBa};document.querySelector('.ba-section .ba-label.b').click()`,
      says: 'After:', change: 'the before photo slides away and the finished walk-in shower fills the frame' },
    { id: 'ba-before', control: '.ba-section .ba-label.b', from: `${toBa};document.querySelector('.ba-section .ba-label.a').click()`,
      says: 'Before:', change: 'the finished shower slides away and the old framed shower and almond sink fill the frame' },
  ];
  window.__dr = { beats, beat: 'hero', go, switches };
  section.addEventListener('dr:select', (e) => { if (e.detail.name !== window.__dr.beat) emit(e.detail.name); });   // the reader scrolled
  // 12/10: site.js makes the story before this script runs. After a reload part-way down the browser restores the
  // scroll first, so the story can pick its card and send dr:select before anyone listens here; the stage then stayed
  // on the hero beat until the next card (and Home's greeting played there). Start on the story's card: the scene and
  // the stills read window.__dr.beat when they start.
  if (story.current !== 'hero' && beats.includes(story.current)) window.__dr.beat = story.current;
})();

// The painted West Seattle map with the two orcas (r/20261204-3, Angelo 12/04). The live /van timeline (brand-art.md 2.6),
// ported from GSAP to the Web Animations API: started once when 35% of the map is on screen, then the orcas loop and the
// page's scroll tilts the map back into a tabletop (the breach turned upright out of the water). Reduced motion, no
// IntersectionObserver or no WAAPI: the flat map with the pin and the card (the markup's own state); nothing is armed.
(() => {
  const fig = document.querySelector('[data-drmap]');
  if (!fig) return;
  const localStorageBlocked = () => { try { window.localStorage.getItem('dr-motion'); return false; } catch (e) { return true; } };
  const root = document.documentElement;
  const cam = fig.querySelector('.cam'), map = fig.querySelector('img.map'), water = fig.querySelector('.water');
  const pin = fig.querySelector('.pin'), hq = fig.querySelector('.hq'), haze = fig.querySelector('.haze');
  const breach = fig.querySelector('.slot.breach'), breachImg = breach && breach.querySelector('img');
  const pairImg = fig.querySelector('.slot.pair img'), splash = fig.querySelector('.splash');
  if (hq) hq.addEventListener('click', () => { if (typeof window.gtag === 'function') window.gtag('event', 'open_google_maps', { link_location: 'home_map' }); });
  // the sharper map where the frame is drawn wider than the 700 px file (most desktops, 3x phones)
  const sharp = () => {
    if (!map || /-1100\.webp/.test(map.currentSrc || map.src)) return;
    if (fig.getBoundingClientRect().width * (window.devicePixelRatio || 1) > 720) map.src = map.src.replace('-700.webp', '-1100.webp');
  };
  sharp();
  // the page switch, and the OS setting read directly too (the head script skips it when site storage is blocked)
  const osReduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const motionOn = () => !root.classList.contains('motion-off') && !(osReduce && localStorageBlocked());
  if (!motionOn() || !('IntersectionObserver' in window) || !cam.animate) return;
  // GSAP's eases, as cubic-beziers
  const E = { p2io: 'cubic-bezier(.45,0,.55,1)', p2o: 'cubic-bezier(.33,1,.68,1)', p2i: 'cubic-bezier(.32,0,.67,0)',
    so: 'cubic-bezier(.61,1,.88,1)', si: 'cubic-bezier(.12,0,.39,0)', p1io: 'cubic-bezier(.37,0,.63,1)' };
  fig.classList.add('is-armed');
  const fill = { fill: 'forwards' };
  let tiltOn = false, loops = [];
  // motion switched off before or during the intro: stop where it is and show the flat map with the pin and the card
  const stopIntro = (...anims) => {
    anims.forEach((a) => a && a.cancel());
    fig.classList.remove('is-armed'); water.style.visibility = 'hidden'; cam.style.filter = 'none'; cam.style.transform = '';
    pairImg.style.transform = '';   // the fin pair back in view, as the flat map's own markup
  };
  const play = async () => {
    // 1. the water sheet drains off the map while the map settles (1.7 s)
    const settle = cam.animate([{ transform: 'translateY(7%) scale(.95)', filter: 'blur(6px)' }, { transform: 'none', filter: 'blur(0)' }], { duration: 1700, easing: E.p2io, ...fill });
    const drain = water.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(104%)' }], { duration: 1700, easing: E.p2io, ...fill });
    await drain.finished.catch(() => {});
    if (!motionOn()) return stopIntro(settle, drain);
    water.style.visibility = 'hidden';
    settle.cancel(); cam.style.filter = 'none';
    // 2. zoom to the office (1.3 s), the pin drops with a bounce (0.8 s), the card fades in, then back out (1.6 s)
    const zin = cam.animate([{ transform: 'scale(1)' }, { transform: 'scale(2.1)' }], { duration: 1300, easing: E.p2io, ...fill });
    await zin.finished.catch(() => {});
    if (!motionOn()) return stopIntro(zin);
    fig.classList.remove('is-armed');
    pin.animate([{ transform: 'translateY(-60px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: .55 },
      { transform: 'translateY(-12px)', offset: .75 }, { transform: 'translateY(0)', offset: .9 }, { transform: 'translateY(-3px)', offset: .95 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 800, easing: 'ease-out' });
    hq.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 450, easing: 'ease-out', fill: 'backwards' });
    await new Promise((r) => setTimeout(r, 900));
    if (!motionOn()) return stopIntro(zin);
    const out = cam.animate([{ transform: 'scale(2.1)' }, { transform: 'scale(1)' }], { duration: 1600, easing: E.p2io, ...fill });
    await out.finished.catch(() => {});
    zin.cancel(); out.cancel(); cam.style.transform = '';
    if (!motionOn()) return stopIntro();
    // 3. breach, every 7 s: up from the water upright (0.85 s), back down (0.8 s); the splash ring 0.15 s before it is gone
    const BR = 850 + 800 + 7000;
    breach.style.visibility = 'visible';
    loops.push(breachImg.animate([
      { transform: 'translateY(105%) rotate(-28deg)', easing: E.p2o },
      { transform: 'translateY(-8%) rotate(0deg)', offset: 850 / BR, easing: E.p2i },
      { transform: 'translateY(105%) rotate(30deg)', offset: 1650 / BR },
      { transform: 'translateY(105%) rotate(30deg)' }], { duration: BR, iterations: Infinity }));
    loops.push(splash.animate([
      { transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(.3)', opacity: 0, offset: 1500 / BR },
      { transform: 'scale(.3)', opacity: .95, offset: 1501 / BR, easing: E.p1io }, { transform: 'scale(1.8)', opacity: 0, offset: 2600 / BR },
      { transform: 'scale(1.8)', opacity: 0 }], { duration: BR, iterations: Infinity }));
    // 4. the fin pair, 3.5 s later and every 6 s: up (1.4 s), held (2.2 s), down (1.6 s)
    const FP = 1400 + 2200 + 1600 + 6000;
    loops.push(pairImg.animate([
      { transform: 'translateY(105%)', easing: E.so }, { transform: 'translateY(0)', offset: 1400 / FP },
      { transform: 'translateY(0)', offset: 3600 / FP, easing: E.si }, { transform: 'translateY(105%)', offset: 5200 / FP },
      { transform: 'translateY(105%)' }], { duration: FP, delay: 3500, iterations: Infinity, fill: 'backwards' }));
    if (!shown || !motionOn()) loops.forEach((a) => a.pause());   // made off screen, or the switch went off: wait
    tiltOn = true; tick();
  };
  pairImg.style.transform = 'translateY(105%)';
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect(); sharp();
    if (motionOn()) play(); else stopIntro();
  }, { threshold: 0.35 });
  io.observe(fig);
  // The tilt: once the intro is done, the map leans back as its section moves up the screen (0 deg with the map's top at
  // 85% of the screen height, 40 deg by the time its middle reaches 35%). Eased toward the target; rAF only while shown.
  const MAX = 40;
  let cur = 0, want = 0, raf = 0, shown = false;
  const target = () => {
    const r = fig.getBoundingClientRect(), vh = window.innerHeight;
    const a = vh * 0.85, b = vh * 0.35 - r.height / 2;            // top positions for 0 and MAX
    return MAX * Math.min(1, Math.max(0, (a - r.top) / Math.max(1, a - b)));
  };
  const apply = (t) => {
    cam.style.transform = t > 0.05 ? `rotateX(${t.toFixed(2)}deg) scale(${(1 + t * 0.0045).toFixed(4)})` : '';
    breach.style.transform = t > 0.05 ? `rotateX(${(-t).toFixed(2)}deg)` : '';   // the breaching orca stands upright
    haze.style.opacity = (t / MAX).toFixed(3);
    fig.style.setProperty('--tilt', t.toFixed(2));
  };
  const step = () => {
    raf = 0;
    if (!tiltOn || !shown || !motionOn()) { if (!motionOn()) { cur = 0; apply(0); } return; }
    want = target();
    cur += (want - cur) * 0.12;
    if (Math.abs(want - cur) < 0.02) cur = want;
    apply(cur);
    if (cur !== want) raf = requestAnimationFrame(step);
  };
  const tick = () => { if (!raf) raf = requestAnimationFrame(step); };
  new IntersectionObserver((es) => {
    shown = es.some((e) => e.isIntersecting);
    loops.forEach((a) => (shown ? a.play() : a.pause()));
    if (shown) tick();
  }).observe(fig);
  window.addEventListener('scroll', tick, { passive: true });
  window.addEventListener('resize', tick, { passive: true });
  // the page's own motion switch (header) turned off mid-visit: the orcas stop and the map lies flat again
  new MutationObserver(() => { if (!motionOn()) { loops.forEach((x) => x.pause()); cur = 0; apply(0); } else if (shown) { loops.forEach((x) => x.play()); tick(); } })
    .observe(root, { attributes: true, attributeFilter: ['class'] });
  window.__drMap = { state: () => ({ tilt: cur, want, tiltOn, loops: loops.length, armed: fig.classList.contains('is-armed') }) };
})();
