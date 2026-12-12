// js/ui-about.js: the About page's HTML state (2026-11-29, Angelo: "we are missing the page about us"). Classic
// script, no imports; runs with or without WebGL. Owns the story beats and window.__dr; the 3D (js/page-about.js) only
// listens. Beats: rest (the office, closed) · story (its front opens on the two founders) · team (everyone inside) ·
// where (the van heads out across Seattle) · how (the front closes, the door opens and someone waves you in).
(() => {
  const section = document.querySelector('[data-v2-story]');
  if (!section) return;
  const beatEls = [...section.querySelectorAll('.beat[data-beat]')];
  const beats = beatEls.map((b) => b.dataset.beat);
  const LABEL = Object.fromEntries(beatEls.map((b) => [b.dataset.beat, b.dataset.stage || '']));
  const label = section.querySelector('[data-stage-label]');
  const story = DR.story(section);
  let cur = 'rest';

  const paint = () => {
    if (label) { label.textContent = LABEL[cur] || ''; label.hidden = !LABEL[cur]; }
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
  window.__dr = { beats, beat: 'rest', go };

  // the reader scrolled to another beat: the office follows
  section.addEventListener('dr:select', (e) => {
    const name = e.detail && e.detail.name;
    if (!name || name === cur) return;
    cur = name;
    emit();
  });

  // DESIGN-R3 1: every beat change moves the camera and names the beat on the stage; each is also measured (statediff)
  window.__dr.switches = beats.slice(1).map((b, i) => ({
    id: `beat-${b}`, control: `[data-beat="${b}"]`, from: `__dr.go('${beats[i]}',{snap:true})`, says: LABEL[b],
    change: {
      story: 'the front of the office swings open on Angelo and Stan at the table',
      team: 'the camera comes in and the rest of the team appears inside: Austin, Mariia, the crew and Dante',
      where: 'the camera rises over the street and the van drives out toward the city',
      how: 'the front closes, the porch light comes on, the door opens and Angelo waves from the steps',
    }[b],
  }));

  // deep links (about.html#team)
  const h = location.hash.slice(1);
  if (beats.includes(h) && h !== 'rest') requestAnimationFrame(() => go(h, { snap: true }));
  paint();
})();
