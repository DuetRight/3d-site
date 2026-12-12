// js/ui-bathrooms.js: the Bathrooms page's HTML state (DESIGN-SPEC 3.2). Classic script, no imports.
// State { level, enclosure, water }; the beat is the level, plus '-pony' with the pony wall; 'water' is the valve moment.
// Owns window.__dr = { beats, beat, go } and is the only thing that dispatches dr:beat. Works without WebGL.
(() => {
  const sec = document.querySelector('.selector'), tl = sec.querySelector('[data-v2-tabs]'), tabs = DR.tabs(tl);
  const LV = ['walkin', 'curbless', 'full', 'upscale'];
  const beats = [...LV, ...LV.map((l) => l + '-pony'), 'water'];
  const st = { level: 'walkin', enclosure: 'glass', water: false };
  const chip = sec.querySelector('[data-price-chip]'), cap = sec.querySelector('[data-valve-caption]');
  const btn = sec.querySelector('[data-water]'), next = sec.querySelector('[data-next]');
  const radios = [...sec.querySelectorAll('input[name="enclosure"]')];
  const CAP = {
    glass: cap.textContent,
    pony: 'A half wall gives the shower some privacy. Clear glass above it lets you see across the room.',
  };
  const name = () => st.level + (st.enclosure === 'pony' ? '-pony' : '');
  const paint = () => {
    const tab = tl.querySelector(`[data-beat="${st.level}"]`);
    if (chip && tab) chip.textContent = tab.dataset.price;
    cap.textContent = CAP[st.enclosure];
    radios.forEach((r) => { r.checked = r.value === st.enclosure; });
    next.hidden = st.level === 'upscale';
    sec.dataset.level = st.level; sec.dataset.enclosure = st.enclosure;
  };
  let waterTimer = 0;
  const setWater = (on) => {
    st.water = on; btn.setAttribute('aria-pressed', String(on));
    if (!on && window.__dr.beat === 'water') window.__dr.beat = name();
  };
  const emit = (n, snap) => {
    const waits = [];
    window.__dr.beat = n;
    sec.dispatchEvent(new CustomEvent('dr:beat', { detail: { name: n, index: beats.indexOf(n), snap: !!snap, state: { ...st }, wait: (p) => waits.push(p) } }));
    return Promise.all(waits);                                        // resolves at once when there is no 3D
  };
  const show = (snap) => { clearTimeout(waterTimer); setWater(false); paint(); return emit(name(), snap); };
  // the valve moment: the 3D runs it for 3 s and ends dry; with { snap } (the harness) it holds the wet state
  const water = (snap) => {
    clearTimeout(waterTimer);
    setWater(true);
    const p = emit('water', snap);
    if (!snap) waterTimer = setTimeout(() => setWater(false), 3000);
    return p;
  };
  const go = (b, o = {}) => {
    const n = typeof b === 'number' ? beats[b] : b;
    if (n === 'water') return water(!!o.snap);
    if (!beats.includes(n)) return Promise.resolve();
    const [lv, pony] = n.split('-');
    st.level = lv; st.enclosure = pony ? 'pony' : 'glass';
    tabs.set(lv, { silent: true });
    return show(o.snap);
  };
  window.__dr = { beats, beat: 'walkin', go, state: st };

  sec.addEventListener('dr:select', (e) => {                         // a tab was chosen (click or keys)
    if (!LV.includes(e.detail.name)) return;
    st.level = e.detail.name; show(false);
  });
  radios.forEach((r) => r.addEventListener('change', () => { if (r.checked) { st.enclosure = r.value; show(false); } }));
  btn.addEventListener('click', () => { if (st.water) { show(false); } else water(false); });
  next.addEventListener('click', () => {
    const i = LV.indexOf(st.level);
    if (i < LV.length - 1) { tabs.set(LV[i + 1]); tl.querySelector(`[data-beat="${LV[i + 1]}"]`).focus(); }
  });

  // "The projects we open most": a details list on phones, open cards on desktop
  const wide = matchMedia('(min-width: 761px)'), types = [...document.querySelectorAll('.types-list details')];
  const lay = () => types.forEach((d) => { d.open = wide.matches; });
  lay();
  if (wide.addEventListener) wide.addEventListener('change', lay);
  types.forEach((d) => d.querySelector('summary').addEventListener('click', (e) => { if (wide.matches) e.preventDefault(); }));

  // a beat name in the hash (#curbless, #full-pony) opens on that beat
  const h = location.hash.slice(1);
  if (beats.includes(h) && h !== 'water') {
    const [lv, pony] = h.split('-');
    st.level = lv; st.enclosure = pony ? 'pony' : 'glass'; tabs.set(lv, { silent: true }); window.__dr.beat = name();
  }
  paint();
})();
