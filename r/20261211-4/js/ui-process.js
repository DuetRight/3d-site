// ui-process.js: Our Process page state (DESIGN-SPEC 2.1, 2.5, 4). Classic script, no imports.
// Runs on every load, with or without WebGL: window.__dr = { beats, beat, go }, the list toggle.
// The drive itself (js/scene-route.js) follows the scroll, as it always has.
(() => {
  const root = document.documentElement;
  const section = document.querySelector('[data-stage="route"]');
  if (!section) return;
  const steps = [...section.querySelectorAll('.stage-step')];
  const beats = ['home', 'overview', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
  const LAST = beats.length - 1;
  // UX round 2, P2: the home-base still while the 3D loads (css); site.js has already marked .no-webgl here
  if (!root.classList.contains('no-webgl')) section.classList.add('wants-still');
  const listOn = () => root.classList.contains('steps-as-list');
  const top = () => section.getBoundingClientRect().top + window.scrollY;
  const span = () => Math.max(0, section.offsetHeight - window.innerHeight);

  // phones: only the current beat's card shows; it holds its rest place (css/page-process.css), so no card
  // rides over the van between beats
  const mark = (name) => { const k = beats.indexOf(name); steps.forEach((s, i) => s.classList.toggle('is-cur', i === k)); };
  const emit = (name, snap) => {
    const waits = [];
    window.__dr.beat = name;
    mark(name);
    section.dispatchEvent(new CustomEvent('dr:beat', { detail: { name, index: beats.indexOf(name), snap: !!snap, wait: (p) => waits.push(p) } }));
    return Promise.all(waits);                     // at once when there is no 3D
  };
  // go(beat): a name ('home', 'overview', '1'..'12') or an index. Scrolls to the exact scroll position of that
  // state (its card sits at its rest place), then waits for the 3D to settle.
  const go = (b, o = {}) => {
    const name = typeof b === 'number' ? beats[b] : String(b), k = beats.indexOf(name);
    if (k < 0) return Promise.resolve();
    if (listOn()) steps[k].scrollIntoView({ block: 'start', behavior: 'instant' });
    else window.scrollTo({ top: Math.round(top() + (k / LAST) * span()), behavior: 'instant' });
    return emit(name, o.snap);
  };
  window.__dr = { beats, beat: 'home', go };

  // the reader scrolled: keep __dr.beat in step with the drive (no snap; the 3D follows the scroll itself)
  let q = false;
  const track = () => {
    q = false;
    if (listOn()) return;
    const p = Math.min(1, Math.max(0, -section.getBoundingClientRect().top / (span() || 1)));
    const name = beats[Math.round(p * LAST)];
    if (name !== window.__dr.beat) emit(name);
  };
  window.addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(track); } }, { passive: true });
  mark('home'); q = true; requestAnimationFrame(track);   // a reload mid-page lands on a later beat

  // "See all 12 steps as a list" <-> "Back to the drive"
  // test 2026-11-29: in the list, the chip goes with the stage and the hero button scrolls away, so a fixed
  // "Back to the drive" stays on screen (css: .list-back, shown only in list mode)
  const back = document.createElement('button');
  back.type = 'button'; back.className = 'list-back'; back.setAttribute('data-steps-list', '');
  document.body.appendChild(back);
  const btns = [...document.querySelectorAll('[data-steps-list]')];
  const label = () => btns.forEach((b) => {
    b.textContent = listOn() ? 'Back to the drive' : 'See all 12 steps as a list';
    b.setAttribute('aria-pressed', String(listOn()));
  });
  btns.forEach((b) => b.addEventListener('click', () => {
    requestAnimationFrame(() => window.dispatchEvent(new Event('scroll')));   // the phone call bar re-checks the pin
    if (!listOn()) {                               // the list starts at the top: the hero card, then 12 steps
      root.classList.add('steps-as-list');
      label();
      window.scrollTo({ top: Math.round(top()), behavior: 'instant' });
      // round 3 fix 1: then step 01 comes into view (smooth; snapped with motion off), so the tap shows the list
      const s1 = steps[beats.indexOf('1')];
      s1.setAttribute('tabindex', '-1');
      s1.focus({ preventScroll: true });
      s1.scrollIntoView({ block: 'start', behavior: root.classList.contains('motion-off') ? 'instant' : 'smooth' });
    } else {
      const k = Math.max(0, steps.findIndex((s) => s.getBoundingClientRect().bottom > window.innerHeight * 0.3));
      root.classList.remove('steps-as-list');
      root.classList.add('from-list');                 // a short wash brings the drive back (css), not a cut
      setTimeout(() => root.classList.remove('from-list'), 450);
      label();
      go(k, { snap: true });
      const hb = section.querySelector('.list-btn');
      if (k === 0 && hb) hb.focus({ preventScroll: true });
    }
  }));
  label();

  // DESIGN-R3 1: the controls that act on the picture. The desktop rail (site.js, hidden on phones) drives the van
  // to a stop; the list button swaps the drive for the twelve cards. `says` is found in the line below (rail) or
  // in the button's own label (list). `only: 'desktop'`: the rail does not exist on phones (site.css).
  const live = document.createElement('p');
  live.className = 'sr-only'; live.setAttribute('aria-live', 'polite'); live.dataset.stopLive = '';
  section.appendChild(live);
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.rail button');
    if (b) live.textContent = b.getAttribute('aria-label') || '';
  });
  const railSel = (k) => `.rail button[aria-label="${steps[k].dataset.label}"]`;
  const switches = beats.map((name, k) => ({
    id: 'stop-' + name,
    control: railSel(k),
    from: `__dr.go('${beats[k === 0 ? 1 : k - 1]}',{snap:true})`,
    says: steps[k].dataset.label.replace(/^\d\d /, ''),
    change: k === 0 ? 'the camera leaves the map and comes down to the office, the van and the team at home base'
      : k === 1 ? 'the camera rises from home base to the whole route down California Ave SW'
      : `the van drives on to stop ${String(k - 1).padStart(2, '0')}, its marker and street name come to the middle`,
    only: 'desktop',
  }));
  switches.push(
    { id: 'list-on', control: '.list-chip', from: "__dr.go('6',{snap:true})", says: 'Back to the drive',
      change: 'the map and the van leave; the twelve step cards stand in one column, step 01 in view' },
    { id: 'list-off', control: '.list-btn', from: "(document.documentElement.classList.contains('steps-as-list')||document.querySelector('.list-chip').click()),setTimeout(()=>scrollTo({top:0,behavior:'instant'}),1200)",
      says: 'See all 12 steps as a list', change: 'the cards go and the drive comes back at home base' },
  );
  window.__dr.switches = switches;
})();
