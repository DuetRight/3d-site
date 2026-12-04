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
})();
