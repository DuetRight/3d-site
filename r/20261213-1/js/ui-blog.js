// js/ui-blog.js: the Blog page's HTML state (2026-11-29, Angelo: "Yes, add Blog"). Classic script, no imports; runs
// with or without WebGL. Owns the story beats (rest + one per problem group), the chip row and window.__dr; the 3D
// (js/page-blog.js) only listens. The posts are never copied: every card is a plain link to its live duetright.com URL.
(() => {
  const BASE = ((document.currentScript && document.currentScript.src) || (document.querySelector('script[src*="/js/"]') && document.querySelector('script[src*="/js/"]').src) || 'https://duetright.github.io/3d-site/r/20261213-1/js/site.js?v=2c6a2f3a').replace(/\/js\/[^/]+(?:\?.*)?$/, '/');
  const section = document.querySelector('[data-v2-story]');
  if (!section) return;
  const q = (s) => section.querySelector(s);
  const chips = [...section.querySelectorAll('[data-group]')];
  const groups = chips.map((c) => c.dataset.group);
  const beats = ['rest', ...groups];
  const LABEL = Object.fromEntries(chips.map((c) => [c.dataset.group, c.textContent.replace(/\d+$/, '').trim()]));
  const label = q('[data-stage-label]');
  const story = DR.story(section);
  let cur = 'rest';

  const paint = () => {
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.group === cur)));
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
  // phones: the book becomes a slim strip once the list starts, so the posts get the screen (2026-12-03). The CSS moves
  // the height it gives up into its margin, so no post moves. The test line is the full stage's (as DR.story draws
  // it), so the switch can't flip itself back.
  const stage = q('.stage'), first = q('.beat-group');
  const slim = (want) => {
    const cs = stage && first && DR.phone() ? getComputedStyle(stage) : null;
    let on = false;
    if (cs && cs.position === 'sticky') {
      const full = stage.offsetHeight + (parseFloat(cs.marginBottom) || 0);
      on = want ?? (first.getBoundingClientRect().top <= Math.min((parseFloat(cs.top) || 0) + full + 200, window.innerHeight - 110));
    }
    section.classList.toggle('is-slim', on);
  };
  let slimQ = false;
  const onSlim = () => { if (!slimQ) { slimQ = true; requestAnimationFrame(() => { slimQ = false; slim(); }); } };
  window.addEventListener('scroll', onSlim, { passive: true });
  window.addEventListener('resize', onSlim);
  onSlim();

  const go = (b, o = {}) => {
    const name = typeof b === 'number' ? beats[b] : b;
    if (!beats.includes(name)) return Promise.resolve();
    cur = name;
    slim(name !== 'rest');                                      // first, so the jump below lands under the strip
    story.set(name, { silent: true });
    return emit(o.snap);
  };
  window.__dr = { beats, beat: 'rest', go };

  // the reader scrolled to another group: the book turns to it
  section.addEventListener('dr:select', (e) => {
    const name = e.detail && e.detail.name;
    if (!name || name === cur) return;
    cur = name;
    emit();
  });

  // a chip turns the book to its group and brings that group's posts up under the picture
  section.addEventListener('click', (e) => {
    const c = e.target.closest('[data-group]');
    if (!c) return;
    go(c.dataset.group);
    const h = q(`#g-${c.dataset.group} h2`);
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  });

  // DESIGN-R3 1: the switches this page claims to act on the picture (statediff: each chip against the rest state)
  window.__dr.switches = groups.map((g) => ({
    id: `chip-${g}`, control: `#chip-${g}`, from: "__dr.go('rest',{snap:true})", says: LABEL[g],
    change: 'the camera comes in, the page turns, that problem pops up from the spread and its tab lifts; the label names it',
  }));

  // UX test options (2026-11-29, Angelo: test before deciding). ?all=1 shows "All posts" with pictures at the foot of
  // the page (variant C). ?posts=here opens the two mocked posts inside the new design instead of on duetright.com (B).
  const Q = new URLSearchParams(document.documentElement.classList.contains('public') ? '' : location.search);   // public mode: no test switch
  if (Q.get('all') === '1') document.querySelectorAll('[data-variant="all"]').forEach((el) => { el.hidden = false; });
  if (Q.get('posts') === 'here') {
    const HERE = { p01: 'blog/mushroom-in-shower-wood-mat-shower-pan/', p15: 'blog/tub-to-shower-conversion-seattle/' };
    document.querySelectorAll('[data-post]').forEach((a) => {
      const to = HERE[a.dataset.post];
      if (!to) return;
      a.href = to;
      const go = a.querySelector('.post-go'); if (go) go.textContent = 'Read the post';
    });
  }

  // ?next=1: the page as posts keep coming (Newest row, show 3 + See all, New tags; js/ui-blog-next.js)
  // The page (2026-11-29, Angelo: "Make it the page") is the mix: the cards come out of tools/blog-cards.py in its order
  // (Start-here guides first, every post), and js/ui-blog-mix.js adds Newest, New tags and the Bathroom fold at load.
  // ?next=1 keeps the tested "as posts keep coming" view; ?v=today puts back the page from before, for comparison.
  const load = (src) => { const s = document.createElement('script'); s.src = src; document.body.appendChild(s); };
  if (Q.get('next') === '1') load(BASE + 'js/ui-blog-next.js?v=15f10027');
  else if (Q.get('v') === 'today') {
    // today's page: every group newest first (ties in the list's order, which is the post id order), no Start-here tags
    section.querySelectorAll('.newest, .news-line').forEach((el) => el.remove());   // and no Newest row or news line
    section.querySelectorAll('.beat-group ul.posts').forEach((ul) => {
      const key = (li) => [li.querySelector('time')?.getAttribute('datetime') || '', li.querySelector('[data-post]')?.dataset.post || ''];
      [...ul.children].sort((a, b) => { const [da, ia] = key(a), [db, ib] = key(b); return da === db ? ia.localeCompare(ib, 'en', { numeric: true }) : (da < db ? 1 : -1); })
        .forEach((li) => ul.appendChild(li));
      ul.querySelectorAll('.post-tags').forEach((t) => t.remove());
    });
  } else load(BASE + 'js/ui-blog-mix.js?v=56d249c3');                            // the default, and ?mix=1

  // deep links (blog.html#leaks or #g-leaks)
  const h = location.hash.slice(1).replace(/^g-/, '');
  if (groups.includes(h)) requestAnimationFrame(() => go(h, { snap: true }));
  paint();
})();
