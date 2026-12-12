// js/ui-design.js: Design's HTML state (DESIGN-R3 1, 3); with or without WebGL. Owns __dr and dr:beat.
// A beat name carries the state: model[-90|-180|-270], compare[-pony], valve[-on][-pony].
(() => {
  const section = document.querySelector('[data-v2-story]');
  if (!section || !window.DR) return;
  const story = DR.story(section);
  // a turned model keeps the chosen enclosure and its paint (r3 fix 2): model[-90|-180|-270][-pony][-paint]
  const MODELS = ['model', 'model-90', 'model-180', 'model-270'];
  const beats = ['table', 'scan', 'model', 'compare', 'compare-pony', 'valve', 'valve-on', 'plans', 'built', 'plans-framing', 'plans-pipes',
    'model-90', 'model-180', 'model-270', 'valve-pony', 'valve-on-pony',
    ...MODELS.flatMap((m) => [`${m}-pony`, `${m}-paint`, `${m}-pony-paint`])];
  const st = { beat: 'table', enc: 'glass', water: false, turn: 0, paint: false, study: '' };
  // decision 7: the live page's Nov 15 study models at the plans step; the words are the files' own material names
  const STUDY = {
    '': { label: 'The plans', says: 'The four drawings on the sheet.', key: [] },
    framing: { label: 'Framing study · Nov 15', says: 'Framing and floor recess: what is there now, and what is new.', /* TODO(WAIT M14): curbless wording */
      key: [['Recorded framing', '#bd905d'], ['Proposed framing', '#3f9e9e'], ['Recessed plywood', '#e5c595']] },
    pipes: { label: 'Supply and waste study · Nov 15', says: 'Water supply and waste, inside the joists and studs.',
      key: [['Cold supply', '#2c8bc5'], ['Hot supply', '#da593a'], ['Waste', '#2c8179'], ['Joists and studs', '#d4ccbb']] },
  };
  const q = (s) => section.querySelector(s);
  const VIEWS = ['From the door: shower, vanity and toilet.', 'now looking into the shower.', 'now from the toilet side.', 'now between the door and the toilet.'];
  const SAYS = {
    glass: 'Glass only: one clear panel, the room stays open.',
    pony: 'Pony wall + glass: a half wall for privacy, glass on top.',
    w0: 'The valve is by the entry. Turn it on without getting wet.',
    w1: 'Water on under the head. The entry and the valve stay dry.',
    w2: 'Water off. The valve is by the entry, out of the spray.',
  };
  const LABEL = { table: '', scan: 'Measured', model: 'The new design, in ink', plans: 'The plans', built: 'Built' };
  const nameOf = () => {
    const b = st.beat;
    if (b === 'model') return (st.turn ? `model-${st.turn * 90}` : 'model') + (st.enc === 'pony' ? '-pony' : '') + (st.paint ? '-paint' : '');
    if (b === 'compare') return st.enc === 'pony' ? 'compare-pony' : 'compare';
    if (b === 'valve') return 'valve' + (st.water ? '-on' : '') + (st.enc === 'pony' ? '-pony' : '');
    if (b === 'plans') return st.study ? `plans-${st.study}` : 'plans';
    return b;
  };
  const label = q('[data-stage-label]');
  // M16: the legend names what the colour and the ink stand for. At compare and valve the colour is the reader's pick;
  // only compare also draws the other option in ink, so at the valve the ink half is hidden
  const lgInk = section.querySelectorAll('[data-legend-ink]');
  const put = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
  const paint = () => {
    const b = st.beat;
    let t = LABEL[b] || '';
    if (b === 'compare' || (b === 'model' && st.paint)) t = st.enc === 'pony' ? 'Pony wall + glass' : 'Glass only';
    if (b === 'valve') t = st.water ? 'Water on · valve by the entry' : 'Valve by the entry';
    if (b === 'plans') t = STUDY[st.study].label;
    section.querySelectorAll('[data-study]').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.study === st.study)));
    const key = q('[data-study-key]');
    if (key) { key.innerHTML = STUDY[st.study].key.map(([n, c]) => `<li><i style="background:${c}"></i>${n}</li>`).join(''); key.hidden = !st.study; }
    if (label) { label.textContent = t; label.hidden = !t; label.classList.toggle('is-water', b === 'valve'); }
    section.querySelectorAll('[data-enc]').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.enc === st.enc)));
    const wb = q('[data-water]');
    if (wb) { wb.setAttribute('aria-pressed', String(st.water)); wb.querySelector('span').textContent = st.water ? 'Turn the water off' : 'Turn the water on'; }
    const pick = b === 'compare' || b === 'valve';
    lgInk.forEach((el) => { el.hidden = b === 'valve'; });
    put(q('span[data-legend-ink]'), pick ? 'Line drawing: the other option' : 'Line drawing: the design');
    put(q('[data-legend-paint]'), pick ? 'Color: your pick' : 'Color: built');
    section.dataset.state = nameOf();
  };
  const say = (k, text) => { const el = q(`[data-caption="${k}"]`); if (el && el.textContent !== text) el.textContent = text; };
  const emit = (snap) => {
    const waits = [], name = nameOf();
    window.__dr.beat = name;
    paint();
    section.dispatchEvent(new CustomEvent('dr:beat', { detail: { name, index: beats.indexOf(name), snap: !!snap, wait: (p) => waits.push(p) } }));
    return Promise.all(waits);
  };
  const parse = (name) => {
    const p = name.split('-'), b = p[0];
    if (!['table', 'scan', 'model', 'compare', 'valve', 'plans', 'built'].includes(b)) return false;
    st.beat = b;
    if (b === 'model') { st.turn = (+p[1] || 0) / 90; st.enc = p.includes('pony') ? 'pony' : 'glass'; }
    st.paint = b === 'model' && p.includes('paint');
    if (b === 'compare') st.enc = p[1] === 'pony' ? 'pony' : 'glass';
    if (b === 'valve') { st.water = p.includes('on'); st.enc = p.includes('pony') ? 'pony' : 'glass'; }
    if (b === 'plans') st.study = p[1] === 'framing' || p[1] === 'pipes' ? p[1] : '';
    if (b !== 'valve') st.water = false;
    return true;
  };
  const captions = () => {
    say('turn', st.turn ? `${st.lastTurn < 0 ? 'Turned left' : 'Turned right'}: ${VIEWS[st.turn]}` : VIEWS[0]);
    say('enc', SAYS[st.enc]);
    say('water', st.water ? SAYS.w1 : st.wasOn ? SAYS.w2 : SAYS.w0);
    say('study', STUDY[st.study].says);
  };
  // phone (r3 fix 1): the picture follows the card whose control is on screen. The story picks the card whose top
  // has crossed its line; when that card shows no control but the control card before it still shows its buttons
  // under the stage, that card keeps the picture ("Turn the water on" never sits under the plans).
  const stageEl = q('.stage'), stageBottom = () => Math.max(document.querySelector('.site-header')?.getBoundingClientRect().bottom || 0, stageEl.getBoundingClientRect().bottom);   // H7: a stage that is not pinned can scroll away
  const shows = (b) => {
    const r = section.querySelector(`[data-beat="${b}"] .ctl-row`);
    if (!r) return false;
    const rr = r.getBoundingClientRect(), sb = stageBottom();
    return rr.height > 0 && rr.bottom > sb + 2 && rr.top < innerHeight;
  };
  const held = (b) => {
    if (!DR.phone() || shows(b)) return b;
    const names = story.beats;
    for (let j = names.indexOf(b) - 1; j >= 0; j--) if (section.querySelector(`[data-beat="${names[j]}"] .ctl-row`)) return shows(names[j]) ? names[j] : b;
    return b;
  };
  // test 2026-11-29: after a landing or a tap, the card's own words must be on screen and the control card before it
  // must not sit right under the picture (a mis-tap there switched the stage back). Never scrolls the card's own
  // buttons up under the stage (phone) or the header (desktop).
  const topLimit = () => (DR.phone() ? stageBottom() : (document.querySelector('.site-header')?.getBoundingClientRect().bottom || 0)) + 8;
  const keepInView = (b) => {
    const card = section.querySelector(`[data-beat="${b}"]`); if (!card) return;
    const own = card.querySelector('.ctl-row'); if (!own) return;
    const room = own.getBoundingClientRect().top - topLimit();     // how far up the card may still go
    if (room <= 0) return;
    let want = 0;
    if (DR.phone()) {                                              // the control card before: off the screen top, under the stage
      const names = story.beats;
      for (let j = names.indexOf(b) - 1; j >= 0; j--) {
        const r = section.querySelector(`[data-beat="${names[j]}"] .ctl-row`);
        if (!r) continue;
        const rb = r.getBoundingClientRect().bottom, sb = stageBottom();
        if (rb > sb - 2) want = Math.max(want, rb - sb + 6);
        break;
      }
    }
    const bar = document.querySelector('.cta-bar'), bt = bar && !bar.classList.contains('is-hidden') ? bar.getBoundingClientRect().top : innerHeight;
    let last = own; for (const el of card.querySelectorAll('.caption, [data-study-key]:not([hidden])')) if (el.getBoundingClientRect().height) last = el;
    want = Math.max(want, last.getBoundingClientRect().bottom - (Math.min(innerHeight, bt) - 12));
    if (want > 0) window.scrollBy(0, Math.ceil(Math.min(want, room)));
  };
  let picked = null;
  const pick = () => { const b = held(story.current); if (b !== picked) { picked = b; select(b); } };
  const go = (b, o = {}) => {
    const name = typeof b === 'number' ? beats[b] : b;
    if (!beats.includes(name) || !parse(name)) return Promise.resolve();
    if (st.beat === 'model') st.lastTurn = 1;
    st.wasOn = false;
    captions();
    story.set(st.beat, { silent: true });
    // phone: land a little lower when the card's caption would be cut by the screen bottom (at most 48 px, which
    // keeps the next card's top well under the story line)
    const cap = DR.phone() && section.querySelector(`[data-beat="${st.beat}"] .caption`);
    if (cap) {
      const bar = document.querySelector('.cta-bar'), bt = bar ? bar.getBoundingClientRect().top : innerHeight;
      const over = cap.getBoundingClientRect().bottom - (Math.min(innerHeight, bt) - 40);
      if (over > 0) scrollBy(0, Math.min(48, Math.ceil(over)));
    }
    // phone: land where the card before shows no control any more, so the landing keeps this beat (fix 1)
    const h = held(st.beat);
    if (h !== st.beat) {
      const r = section.querySelector(`[data-beat="${h}"] .ctl-row`).getBoundingClientRect();
      scrollBy(0, Math.ceil(r.bottom - stageBottom()) + 4);
    }
    keepInView(st.beat);
    picked = st.beat;
    return emit(o.snap);
  };
  window.__dr = { beats, beat: 'table', go };

  // the reader scrolled to another card: leaving the valve card turns the water off
  const select = (b) => {
    if (b === st.beat) return;
    if (st.water) { st.water = false; st.wasOn = false; captions(); }
    st.beat = b; st.paint = false;
    emit();
  };
  section.addEventListener('dr:select', () => pick());
  addEventListener('scroll', () => requestAnimationFrame(pick), { passive: true });

  // the three controls; each acts on its own card's beat (DESIGN-R3 1: seen, said, expected, kept)
  section.addEventListener('click', (e) => {
    const t = e.target.closest('[data-turn], [data-enc], [data-water], [data-study]');
    if (!t) return;
    if (t.dataset.turn) {   // turn what is on the stage: a painted shower stays painted, the chosen enclosure stays chosen
      const d = +t.dataset.turn;
      st.paint = st.beat === 'model' ? st.paint : ['compare', 'valve', 'built'].includes(st.beat);
      if (st.water) { st.water = false; st.wasOn = false; captions(); }
      st.beat = 'model'; st.lastTurn = d; st.turn = (st.turn + d + 4) % 4;
    }
    else if (t.dataset.enc) {   // at the valve card (phone: the buttons are still on screen) swap the valve's shower in place
      if (st.enc === t.dataset.enc && (st.beat === 'compare' || st.beat === 'valve')) return;
      if (st.beat !== 'valve') st.beat = 'compare';
      st.enc = t.dataset.enc;
    }
    else if (t.dataset.study !== undefined) {   // decision 7: what stands on the table at the plans step
      if (st.beat === 'plans' && st.study === t.dataset.study) return;
      if (st.water) { st.water = false; st.wasOn = false; }
      st.beat = 'plans'; st.study = t.dataset.study;
    }
    else { st.beat = 'valve'; st.wasOn = st.water; st.water = !st.water; }
    captions();
    if (t.dataset.study !== undefined) { picked = 'plans'; requestAnimationFrame(() => keepInView('plans')); }   // the colour key just appeared
    emit();
  });

  // DESIGN-R3 1: the switches this page claims to act on the picture
  window.__dr.switches = [
    { id: 'turn-right', control: '#turn-right', from: "__dr.go('model',{snap:true})", says: 'Turned right', change: 'the model turns until you look into the shower: head, niche, drain, the valve by the entry' },
    { id: 'turn-left', control: '#turn-left', from: "__dr.go('model',{snap:true})", says: 'Turned left', change: 'a quarter the other way: the toilet side' },
    { id: 'enc-pony', control: '#enc-pony', from: "__dr.go('compare',{snap:true})", says: 'Pony wall + glass', change: 'the pony wall one takes paint, comes forward, grows; glass goes to ink' },
    { id: 'enc-glass', control: '#enc-glass', from: "__dr.go('compare-pony',{snap:true})", says: 'Glass only', change: 'the glass one takes paint, comes forward, grows; pony goes to ink' },
    { id: 'water-on', control: '#water', from: "__dr.go('valve',{snap:true})", says: 'Water on', change: 'spray under the head, a wet patch under it, the entry dry' },
    { id: 'water-off', control: '#water', from: "__dr.go('valve-on',{snap:true})", says: 'Water off', change: 'the spray and the wet patch are gone' },
    { id: 'study-framing', control: '#study-framing', from: "__dr.go('plans',{snap:true})", says: 'Framing and floor recess', change: 'the camera comes in; the Nov 15 framing study stands on the table in brown, teal and tan' },
    { id: 'study-pipes', control: '#study-pipes', from: "__dr.go('plans-framing',{snap:true})", says: 'Water supply and waste', change: 'the framing study goes; the supply and waste study stands there: blue, red and green pipes' },
    { id: 'study-none', control: '#study-none', from: "__dr.go('plans-pipes',{snap:true})", says: 'The four drawings', change: 'the study goes; the camera goes back to the four drawings' },
  ];

  // deep links (design.html#compare). M25: the browser's own jump to the id can come after this landing and leave the
  // step under the phone stage, so land again after load (unless the reader has scrolled by then) and on hashchange
  const deep = () => { const h = location.hash.slice(1); if (beats.includes(h) && h !== 'table') go(h, { snap: true }); };
  if (beats.includes(location.hash.slice(1))) {
    let moved = false;
    for (const t of ['wheel', 'touchmove', 'keydown']) addEventListener(t, () => { moved = true; }, { once: true, passive: true });
    requestAnimationFrame(deep);
    const again = () => { if (!moved) requestAnimationFrame(deep); };
    if (document.readyState === 'complete') again(); else addEventListener('load', again, { once: true });
  }
  addEventListener('hashchange', () => requestAnimationFrame(deep));
  paint();
})();
