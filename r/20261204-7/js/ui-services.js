// js/ui-services.js: the Services page's HTML state (DESIGN-SPEC 3.3, 2.1, 2.5). Classic script, no imports.
// Five tabs drive the beats; the two "Pull the layers apart" buttons add the -open beats. Runs with or without WebGL.
// One home for prices (DESIGN-R3 4): dollar figures stay hidden; ?prices=1 shows them for the rest of the visit, ?prices=0 ends that.
(() => {
  if (document.documentElement.classList.contains('public')) return;   // a prototype test switch: the public pages ignore it
  try {
    const q = new URLSearchParams(location.search).get('prices');
    if (q === '1') sessionStorage.setItem('dr-prices', '1'); else if (q === '0') sessionStorage.removeItem('dr-prices');
    if (sessionStorage.getItem('dr-prices') !== '1') return;
  } catch (e) { return; }
  document.querySelectorAll('[data-prices-extra]').forEach((el) => { el.hidden = false; });
  document.querySelectorAll('[data-prices-button]').forEach((el) => { el.hidden = true; });
})();

(() => {
  const section = document.querySelector('.selector'), list = section.querySelector('[data-v2-tabs]');
  const tabs = DR.tabs(list);
  // Whole-house renovation taken off this page (Angelo, 2026-11-28 21:07): five tabs; #whole-house falls back to the first tab
  const beats = ['plan', 'microcement', 'microcement-open', 'leak', 'tile', 'tile-open', 'repairs'];
  const HASH = { bathroom: 'plan', microcement: 'microcement', leaks: 'leak', tile: 'tile', repairs: 'repairs' };
  const btns = [...section.querySelectorAll('[data-layers]')];
  const tabOf = (b) => b.replace(/-open$/, '');
  // round 3 fix: the stage chip names the sample in front with its tab's own words (aria-hidden: the selected tab says it)
  const chip = section.querySelector('[data-svc-chip]');
  const label = (name) => { const t = list.querySelector(`[data-beat="${tabOf(name)}"]`); if (chip && t) chip.textContent = t.textContent; };
  // the stage's key to the orange layer shows only while a sample is pulled apart (aria-hidden: the panel legend says it)
  const key = section.querySelector('[data-layer-key]');
  const emit = (name, snap) => {
    const waits = [];
    window.__dr.beat = name;
    label(name);
    btns.forEach((b) => {
      const on = name === b.dataset.layers + '-open';
      b.setAttribute('aria-pressed', String(on));
      b.textContent = on ? 'Put the layers back' : 'Pull the layers apart';
    });
    if (key) key.hidden = !/-open$/.test(name);
    section.dispatchEvent(new CustomEvent('dr:beat', { detail: { name, index: beats.indexOf(name), snap: !!snap, wait: (p) => waits.push(p) } }));
    return Promise.all(waits);                                  // resolves at once when there is no 3D
  };
  const go = (b, o = {}) => {
    const name = typeof b === 'number' ? beats[b] : b;
    if (!beats.includes(name)) return Promise.resolve();
    tabs.set(tabOf(name), { silent: true });
    return emit(name, o.snap);
  };
  window.__dr = { beats, beat: 'plan', go };
  // DESIGN-R3 1: every control that acts on the picture. `says` is found in the panel heading or the button label after the tap.
  window.__dr.switches = [
    { id: 'tab-microcement', control: '#tab-microcement', from: '', says: 'Microcement',
      change: 'from the canopy overview the camera comes in and the table turns the microcement sample to the front' },
    { id: 'tab-bathroom', control: '#tab-bathroom', from: "__dr.go('microcement',{snap:true})", says: 'Bathroom renovation',
      change: 'the table turns the drawing board with the plan sheet to the front' },
    { id: 'tab-leaks', control: '#tab-leaks', from: "__dr.go('microcement',{snap:true})", says: 'Shower leaks',
      change: 'the tiled corner turns to the front and its flap opens on the stain and the drip' },
    { id: 'tab-tile', control: '#tab-tile', from: "__dr.go('leak',{snap:true})", says: 'Tile installation',
      change: 'the teal tile wall offcut turns to the front' },
    { id: 'tab-repairs', control: '#tab-repairs', from: "__dr.go('tile',{snap:true})", says: 'Home repairs',
      change: 'the deck piece turns to the front, the grey board lifts out and a cedar board drops in' },
    { id: 'layers-microcement', control: '[data-layers="microcement"]', from: "__dr.go('microcement',{snap:true})", says: 'Put the layers back',
      change: 'the microcement sample fans out into its six layers, the orange membrane among them' },
    { id: 'layers-microcement-back', control: '[data-layers="microcement"]', from: "__dr.go('microcement-open',{snap:true})", says: 'Pull the layers apart',
      change: 'the six layers close back into one sample' },
    { id: 'layers-tile', control: '[data-layers="tile"]', from: "__dr.go('tile',{snap:true})", says: 'Put the layers back',
      change: 'the tile wall fans out into backer, orange membrane, thinset and tile' },
  ];
  // a tab the reader picked (DR.tabs dispatches only on a change)
  section.addEventListener('dr:select', (e) => { if (e.detail.name !== window.__dr.beat) emit(e.detail.name); });
  btns.forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.layers;
    go(window.__dr.beat === k + '-open' ? k : k + '-open');
    showStage();                                                // a phone: the button sits below the plate, so bring the plate back
  }));
  const showStage = () => {
    if (!DR.phone()) return;                                    // desktop: the stage is sticky beside the panel
    const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 62;
    const r = section.querySelector('.stage').getBoundingClientRect();
    if (r.top >= navH && r.bottom <= window.innerHeight - 60) return;
    const calm = document.documentElement.classList.contains('motion-off');
    window.scrollTo({ top: Math.max(0, Math.round(window.scrollY + r.top - navH - 8)), behavior: calm ? 'instant' : 'smooth' });
  };

  // a hash (#microcement, from Home) selects its tab and keeps the stage on screen: scroll to the section, not the panel
  const toTop = () => {
    const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 68;
    const y = window.scrollY + section.getBoundingClientRect().top - navH;
    window.scrollTo({ top: Math.max(0, Math.round(y)), behavior: 'instant' });
  };
  const fromHash = () => {
    const name = HASH[decodeURIComponent(location.hash.slice(1))];
    if (!name) return false;
    if (name !== window.__dr.beat) go(name);
    toTop();
    return true;
  };
  const first = HASH[decodeURIComponent(location.hash.slice(1))];
  if (first) {
    tabs.set(first, { silent: true });
    window.__dr.beat = first;                                   // the 3D starts on it (page-services reads __dr.beat)
    label(first);
    const settle = () => requestAnimationFrame(toTop);
    if (document.readyState === 'complete') settle(); else window.addEventListener('load', settle, { once: true });
    toTop();
  }
  window.addEventListener('hashchange', fromHash);
})();
