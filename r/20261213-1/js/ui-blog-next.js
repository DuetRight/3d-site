// js/ui-blog-next.js: the Blog "as Angelo keeps writing" view (2026-11-29, plan: v2/notes/blog-new-posts-plan.md).
// Loaded by js/ui-blog.js only on blog.html?next=1; the default page never runs it. Classic script, no imports.
//
// One list feeds the page: the posts come from the list file (the prototype's stand-in for the Webflow Blog Posts
// collection), never from hand-edited cards. From that list, at load:
//   - "Newest": the newest 3 posts, always (a count, not a date window, so it never empties)
//   - each problem group: newest first, 3 shown, "See all N" opens the rest in place
//   - "New" on posts under 30 days old (worked out from today's date, so it stays true without edits), an amber dot
//     on the group's chip and an amber flag on its tab in the book (js/page-blog.js listens for dr:news)
//   - "More from us": posts with no group; nothing is drawn while it is empty
// &sample=0 hides the sample post #32 (it shows by default here, so Angelo can see a new post land).
(() => {
  const BASE = ((document.currentScript && document.currentScript.src) || (document.querySelector('script[src*="/js/"]') && document.querySelector('script[src*="/js/"]').src) || 'https://duetright.github.io/3d-site/r/20261213-1/js/site.js?v=648f796b').replace(/\/js\/[^/]+(?:\?.*)?$/, '/');
  const section = document.querySelector('[data-v2-story]');
  if (!section) return;
  const LIST = BASE + 'data/blog-live-index-2026-11-29.json';
  const NEWEST = 3, SHOW = 3, NEW_DAYS = 30, DAY = 864e5;
  const Q = new URLSearchParams(location.search);
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const parse = (s) => { const m = /^([A-Za-z]+) (\d{1,2}), (\d{4})$/.exec(s || ''); const mo = m ? MONTHS.indexOf(m[1]) : -1; return mo < 0 ? null : new Date(+m[3], mo, +m[2]); };
  const fmt = (d) => `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isNew = (p) => { const age = Math.round((today - p.when) / DAY); return age >= 0 && age < NEW_DAYS; };   // whole days, so a DST change can't shift it

  // the groups in page order, with their colours, from the chips the page already has
  const chips = [...section.querySelectorAll('[data-group]')];
  const GROUPS = chips.map((c) => c.dataset.group);
  const COLOR = Object.fromEntries(chips.map((c) => [c.dataset.group, (c.querySelector('i') || {}).style?.background || '']));

  // a sample new post, to show what happens when one lands (not a real post: no link)
  const SAMPLE = { id: 'sample', title: 'Your next post (sample)', when: today, group: 'bathroom', sample: true };

  function card(p, { withGroup = false, labels = {} } = {}) {
    const tags = (p.sample ? '<span class="tag-sample">Sample</span>' : '') + (isNew(p) ? '<span class="tag-new">New</span>' : '');
    const grp = withGroup && labels[p.group]
      ? `<span class="post-g"><i style="background:${COLOR[p.group]}" aria-hidden="true"></i>${esc(labels[p.group])}</span>` : '';
    const meta = `<span class="post-m"><span class="post-when">${grp}<time datetime="${iso(p.when)}">${esc(fmt(p.when))}</time></span>`
      + (p.sample ? '<span class="post-none">Not a real post</span>' : '<span class="post-go">Read the post</span>') + '</span>';
    const title = `<span class="post-t">${tags ? `<span class="post-tags">${tags}</span>` : ''}${esc(p.title)}</span>`;
    return p.sample
      ? `<li><div class="post is-sample" data-post="${p.id}">${title}${meta}</div></li>`
      : `<li><a class="post" href="${esc(p.url)}" data-post="${p.id}">${title}${meta}</a></li>`;
  }

  // a list that shows 3 and opens the rest in place
  function capped(ul, list, opts) {
    ul.innerHTML = list.map((p, i) => card(p, opts).replace('<li>', i < SHOW ? '<li>' : '<li class="more" hidden>')).join('');
    const old = ul.parentElement.querySelector(`.see-all[aria-controls="${ul.id}"]`);
    if (old) old.remove();
    if (list.length <= SHOW) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'see-all'; b.setAttribute('aria-controls', ul.id); b.setAttribute('aria-expanded', 'false');
    const label = () => { const open = b.getAttribute('aria-expanded') === 'true'; b.textContent = open ? 'Show fewer' : `See all ${list.length}`; };
    label();
    b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(open));
      ul.querySelectorAll('li.more').forEach((li) => { li.hidden = !open; });
      label();
      const smooth = document.documentElement.classList.contains('motion-off') ? 'instant' : 'smooth';
      if (open) {
        // bring the older posts up to fill the column (on a phone only one or two would show under the button)
        const li = ul.querySelector('li.more');
        const st = section.querySelector('.stage');
        const top = DR.phone() && st ? Math.max(document.querySelector('.site-header')?.getBoundingClientRect().bottom || 0, st.getBoundingClientRect().bottom) + 12 : window.innerHeight * 0.16;
        const y = li ? li.getBoundingClientRect().top : 0;
        if (li && y > top + 24) window.scrollTo({ top: Math.round(window.scrollY + y - top), behavior: smooth });
        const first = ul.querySelector('li.more a, li.more .post'); if (first) first.focus({ preventScroll: true });
      } else if (b.getBoundingClientRect().bottom > window.innerHeight || b.getBoundingClientRect().top < 0) {
        b.scrollIntoView({ block: 'center', behavior: smooth });     // the list got shorter: keep the button in view
      }
    });
    ul.after(b);
  }

  function render(data) {
    const labels = Object.fromEntries((data.groups || []).map((g) => [g.id, g.label]));
    const posts = data.posts.map((p) => ({ id: p.id, url: p.url, title: p.title, when: parse(p.date), group: p.group })).filter((p) => p.when);
    if (Q.get('sample') !== '0') posts.push(SAMPLE);
    // newest first; on the same day, the list's own order (the live blog's), as on the default page
    const order = new Map(posts.map((p, i) => [p.id, i]));
    const byNew = (a, b) => (b.when - a.when) || (order.get(a.id) - order.get(b.id));
    posts.sort(byNew);

    // Newest: the top 3, under the chips
    const hero = section.querySelector('.beat-hero');
    let box = hero.querySelector('.newest');
    if (!box) {
      box = document.createElement('div'); box.className = 'newest';
      box.innerHTML = '<h2 class="newest-h" id="newest-h">Newest</h2><ul class="posts" id="posts-newest" aria-labelledby="newest-h"></ul>';
      hero.appendChild(box);
    }
    box.querySelector('ul').innerHTML = posts.slice(0, NEWEST).map((p) => card(p, { withGroup: true, labels })).join('');

    // the groups
    const news = [];
    for (const g of GROUPS) {
      const mine = posts.filter((p) => p.group === g);
      const sec = section.querySelector(`#g-${g}`);
      if (!sec) continue;
      const ul = sec.querySelector('ul.posts');
      ul.id = `posts-${g}`;
      capped(ul, mine, {});
      const eb = sec.querySelector('.eyebrow');
      if (eb) eb.innerHTML = `<span class="g-dot" aria-hidden="true"></span>${mine.length} ${mine.length === 1 ? 'post' : 'posts'}`;
      const chip = section.querySelector(`#chip-${g}`);
      const n = chip && chip.querySelector('.g-n');
      if (n) n.textContent = mine.length;
      const fresh = mine.some(isNew);
      if (fresh) news.push(g);
      if (chip && fresh && !chip.querySelector('.g-new')) chip.insertAdjacentHTML('beforeend', '<span class="g-new">New</span>');
      if (chip && !fresh) chip.querySelector('.g-new')?.remove();
    }

    // More from us: posts with no group (no pop-up scene); nothing at all while it is empty
    const loose = posts.filter((p) => !GROUPS.includes(p.group));
    document.querySelector('#more-from-us')?.remove();
    if (loose.length) {
      const s = document.createElement('section');
      s.className = 'section tight more-from-us'; s.id = 'more-from-us'; s.setAttribute('aria-labelledby', 'more-h');
      s.innerHTML = '<div class="wrap"><span class="eyebrow">Other posts</span><h2 id="more-h">More from us</h2><ul class="posts" id="posts-more"></ul></div>';
      section.after(s);
      capped(s.querySelector('ul'), loose, {});
    }

    // one plain line under the lede, so the first screen says what's new (a phone shows no card there)
    const fresh = posts.filter(isNew).length;
    hero.querySelector('.news-line')?.remove();
    if (fresh) {
      const lede = hero.querySelector('.lede');
      const line = document.createElement('p'); line.className = 'news-line';
      line.innerHTML = `<a href="#newest-h">${fresh} new ${fresh === 1 ? 'post' : 'posts'} in the last 30 days <span aria-hidden="true">&darr;</span></a>`;
      (lede || hero.querySelector('h1')).after(line);
    }
    section.dataset.newGroups = news.join(' ');
    section.dispatchEvent(new CustomEvent('dr:news', { detail: { groups: news } }));
    Object.assign(window.__dr, { next: { posts: posts.map((p) => ({ id: p.id, group: p.group, date: iso(p.when), isNew: isNew(p), sample: !!p.sample })), news, loose: loose.length } });
    document.documentElement.dataset.blogNext = 'ready';
  }

  fetch(LIST, { cache: 'no-cache' })
    .then((r) => { if (!r.ok) throw new Error(`list ${r.status}`); return r.json(); })
    .then(render)
    .catch((e) => { console.warn('[dr] blog list not loaded; the page keeps its cards', e); document.documentElement.dataset.blogNext = 'failed'; });
})();
