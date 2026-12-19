// js/ui-blog-mix.js: the Blog "mix" (2026-11-29, Angelo: "Build the mix", then "Make it the page"). Loaded by js/ui-blog.js
// on blog.html (and ?mix=1); not on ?next=1 (js/ui-blog-next.js, the tested record) or ?v=today (the page before). Classic script.
//
// What the simulated-client test asked for (qa/work/ux-blog-next/RESULT.md, expert-summary.md): keep ?next=1's
// "what's new" top, but never hide the guides people come for. From the one post list, at load:
//   - top: "N new posts in the last 30 days", the Newest row (3), "New" on posts under 30 days old (from today's date)
//   - chips: no badge (it read as "something new they sell"); the amber flags on the book's tabs stay (dr:news)
//   - each group: its "Start here" guides first (v2/notes/blog-start-here.json, Angelo's to change), then the rest
//     newest first. Every post shows, except in a group of 8 or more: 6 show, then "Show N more". The cap never hides
//     a Start-here guide or a New post.
//   - "Show N more" / "Show fewer" are plain text links. No reply-time line under "Send a request": Angelo,
//     2026-12-02, no time promises to clients ("Take it off")
//   - "More from us": posts with no group, same rule; nothing is drawn while it is empty
// &sample=1 adds the sample post #32 (off here: the mix is the page as it would be today).
(() => {
  const BASE = ((document.currentScript && document.currentScript.src) || (document.querySelector('script[src*="/js/"]') && document.querySelector('script[src*="/js/"]').src) || 'https://duetright.github.io/3d-site/r/20261213-1/js/site.js?v=2c6a2f3a').replace(/\/js\/[^/]+(?:\?.*)?$/, '/');
  const section = document.querySelector('[data-v2-story]');
  if (!section) return;
  const LIST = BASE + 'data/blog-live-index-2026-11-29.json';
  const PICKS = BASE + 'data/blog-start-here.json';
  const NEWEST = 3, CAP_FROM = 999, CAP = 6, NEW_DAYS = 30, DAY = 864e5;
  const Q = new URLSearchParams(document.documentElement.classList.contains('public') ? '' : location.search);   // public mode: no test switch
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const parse = (s) => { const m = /^([A-Za-z]+) (\d{1,2}), (\d{4})$/.exec(s || ''); const mo = m ? MONTHS.indexOf(m[1]) : -1; return mo < 0 ? null : new Date(+m[3], mo, +m[2]); };
  const fmt = (d) => `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isNew = (p) => { const age = Math.round((today - p.when) / DAY); return age >= 0 && age < NEW_DAYS; };

  const chips = [...section.querySelectorAll('[data-group]')];
  const GROUPS = chips.map((c) => c.dataset.group);
  const COLOR = Object.fromEntries(chips.map((c) => [c.dataset.group, (c.querySelector('i') || {}).style?.background || '']));
  const SAMPLE = { id: 'sample', title: 'Your next post (sample)', when: today, group: 'bathroom', sample: true };

  function card(p, { withGroup = false, labels = {}, start = false } = {}) {
    const tags = (start ? '<span class="tag-start">Start here</span>' : '') + (p.sample ? '<span class="tag-sample">Sample</span>' : '')
      + (isNew(p) ? '<span class="tag-new">New</span>' : '');
    const grp = withGroup && labels[p.group]
      ? `<span class="post-g"><i style="background:${COLOR[p.group]}" aria-hidden="true"></i>${esc(labels[p.group])}</span>` : '';
    const shownDate = p.updated && p.updated > p.when ? p.updated : p.when;
    const dateLabel = p.updated && p.updated > p.when ? `Updated ${fmt(p.updated)}` : fmt(p.when);
    const meta = `<span class="post-m"><span class="post-when">${grp}<time datetime="${iso(shownDate)}">${esc(dateLabel)}</time></span>`
      + (p.sample ? '<span class="post-none">Not a real post</span>' : '<span class="post-go">Read the post</span>') + '</span>';
    const title = `<span class="post-t">${tags ? `<span class="post-tags">${tags}</span>` : ''}${esc(p.title)}</span>`;
    return p.sample
      ? `<li><div class="post is-sample" data-post="${p.id}">${title}${meta}</div></li>`
      : `<li><a class="post" href="${esc(p.url)}" data-post="${p.id}">${title}${meta}</a></li>`;
  }

  // a group's list: every post, or in a group of 8 or more the first 6 (never hiding a guide or a New post)
  function list(ul, items, starts) {
    const keep = new Set(items.filter((p) => starts.has(p.id) || isNew(p)).map((p) => p.id));
    const capped = items.length >= CAP_FROM;
    let shown = 0;
    const html = items.map((p) => {
      const vis = !capped || keep.has(p.id) || shown < CAP;
      if (vis) shown++;
      return card(p, { start: starts.has(p.id) }).replace('<li>', vis ? '<li>' : '<li class="more" hidden>');
    }).join('');
    ul.innerHTML = html;
    ul.parentElement.querySelector(`.see-all[aria-controls="${ul.id}"]`)?.remove();
    const hidden = items.length - shown;
    if (!hidden) return 0;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'see-all is-text'; b.setAttribute('aria-controls', ul.id); b.setAttribute('aria-expanded', 'false');
    const label = () => { b.textContent = b.getAttribute('aria-expanded') === 'true' ? 'Show fewer' : `Show ${hidden} more`; };
    label();
    b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(open));
      ul.querySelectorAll('li.more').forEach((li) => { li.hidden = !open; });
      label();
      const smooth = document.documentElement.classList.contains('motion-off') ? 'instant' : 'smooth';
      if (open) {
        // bring the added posts up into the column (as ?next=1 does: a phone would show one or two under the link)
        const li = ul.querySelector('li.more');
        const st = section.querySelector('.stage');
        const top = DR.phone() && st ? Math.max(document.querySelector('.site-header')?.getBoundingClientRect().bottom || 0, st.getBoundingClientRect().bottom) + 12 : window.innerHeight * 0.16;
        const y = li ? li.getBoundingClientRect().top : 0;
        if (li && y > top + 24) window.scrollTo({ top: Math.round(window.scrollY + y - top), behavior: smooth });
        const first = ul.querySelector('li.more a, li.more .post'); if (first) first.focus({ preventScroll: true });
      } else if (b.getBoundingClientRect().bottom > window.innerHeight || b.getBoundingClientRect().top < 0) {
        b.scrollIntoView({ block: 'center', behavior: smooth });
      }
    });
    ul.after(b);
    return hidden;
  }

  // go-live W4 (2026-11-29): on Webflow the page also holds a Collection List of Blog Posts (contract below). When it is
  // there, the posts come from it, so a new post shows with no hand edit; the static cards and the JSON are the fallback.
  //   <div data-dr-posts>                                   Collection List wrapper (hidden; any classes)
  //     <div data-dr-post>                                  one Collection Item
  //       <a data-dr-link href="/blog/{slug}">              the item's page
  //       <span data-dr-title>{Name}</span>
  //       <span data-dr-date>{Published, "MMMM D, YYYY"}</span>   (ISO "2026-11-27" also read)
  //       <span data-dr-summary>{Summary}</span>             (optional)
  //       <img data-dr-cover src="{Main image}">            (optional)
  //       <span data-dr-tag>{Tag}</span> ...                (optional, nested list of tags)
  //       <span data-dr-problem>{Problem}</span>            (optional: a group id or label, once the CMS has that field)
  // A post already in the JSON keeps its group (matched by slug); a new one gets its group from Problem, then its tags,
  // then its title; with no match it goes to "More from us". Every post is in Newest by date; none is dropped.
  const GROUP_WORDS = [
    ['leaks', /\b(leak(?:s|ing|ed)?|ceiling|mold|mould|rot|water damage|shower pan|behind (the )?tile|odor|smell)\b/i],
    ['microcement', /\bmicro-?cement\b/i],
    ['shower', /\b(shower|walk-?in|curbless|tub[- ]to[- ]shower|niche)\b/i],
    ['tile', /\btiles?\b/i],
    ['kitchen', /\bkitchens?\b/i],
    ['bathroom', /\b(bathroom|bath|remodel|renovation|permit|cost)\b/i],
    ['contractor', /\bcontractors?\b/i],
    ['team', /\b(team|duetright|company|news|our story|claude|quickbooks|monty|deck|alley gate)\b/i],
  ];
  const slugOf = (u) => (String(u || '').split('#')[0].split('?')[0].replace(/\/+$/, '').split('/').pop() || '').toLowerCase();
  const parseAny = (s) => { const t = (s || '').trim(); const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(t); if (iso) return new Date(+iso[1], +iso[2] - 1, +iso[3]); const d = parse(t); if (d) return d; const m = /^([A-Za-z]{3})[a-z]* (\d{1,2}), (\d{4})$/.exec(t); const mo = m ? MONTHS.findIndex((x) => x.startsWith(m[1])) : -1; return mo < 0 ? null : new Date(+m[3], mo, +m[2]); };
  function cmsPosts(data, labels) {
    const items = [...document.querySelectorAll('[data-dr-posts] [data-dr-post]')];
    if (!items.length) return null;
    const known = new Map((data ? data.posts : []).map((p) => [slugOf(p.url), p]));
    const byLabel = Object.fromEntries(Object.entries(labels).map(([id, l]) => [l.toLowerCase(), id]));
    const out = [];
    for (const it of items) {
      const q = (k) => it.querySelector(`[data-dr-${k}]`);
      const link = q('link') || it.querySelector('a[href]');
      const url = link ? link.getAttribute('href') : '';
      const title = (q('title')?.textContent || link?.textContent || '').trim();
      const when = parseAny(q('date')?.textContent);
      if (!url || !title || !when) { console.warn('[dr] blog: a CMS item without a link, title or date was left out', { url, title }); continue; }
      const k = known.get(slugOf(url));
      let group = k ? k.group : null;
      if (!k) {
        const prob = (q('problem')?.textContent || '').trim().toLowerCase();
        const tags = [...it.querySelectorAll('[data-dr-tag]')].map((t) => t.textContent.trim()).filter(Boolean);
        if (prob) group = GROUPS.includes(prob) ? prob : byLabel[prob] || null;
        if (!group) for (const [g, re] of GROUP_WORDS) if (tags.some((t) => re.test(t))) { group = g; break; }
        if (!group) for (const [g, re] of GROUP_WORDS) if (re.test(title)) { group = g; break; }
      }
      const updated = parseAny(q('updated')?.textContent) || (k && k.updated ? parse(k.updated) : null);
      out.push({ id: k ? k.id : 'cms-' + slugOf(url), url, title: k && k.title_note ? k.title : title, when, updated, group, cms: !k });
    }
    return out.length ? out : null;
  }

  function render([data, pickFile]) {
    const labels = Object.fromEntries(((data && data.groups) || []).map((g) => [g.id, g.label]));
    const fromCms = cmsPosts(data, labels);
    const posts = fromCms || data.posts.map((p) => ({ id: p.id, url: p.url, title: p.title, when: parse(p.date), updated: p.updated ? parse(p.updated) : null, group: p.group })).filter((p) => p.when);
    if (Q.get('sample') === '1') posts.push(SAMPLE);
    const order = new Map(posts.map((p, i) => [p.id, i]));
    posts.sort((a, b) => (b.when - a.when) || (order.get(a.id) - order.get(b.id)));
    const picks = (pickFile && pickFile.picks) || {};

    // top: the Newest row (3), under the chips
    const hero = section.querySelector('.beat-hero');
    let box = hero.querySelector('.newest');
    if (!box) {
      box = document.createElement('div'); box.className = 'newest';
      box.innerHTML = '<h2 class="newest-h" id="newest-h">Newest</h2><ul class="posts" id="posts-newest" aria-labelledby="newest-h"></ul>';
      hero.appendChild(box);
    }
    box.querySelector('ul').innerHTML = posts.slice(0, NEWEST).map((p) => card(p, { withGroup: true, labels })).join('');

    // the groups: Start here first, then newest first
    const news = [], counts = {};
    for (const g of GROUPS) {
      const sec = section.querySelector(`#g-${g}`);
      if (!sec) continue;
      const mine = posts.filter((p) => p.group === g);
      const startIds = (picks[g] || []).filter((id) => mine.some((p) => p.id === id));
      const starts = new Set(startIds);
      const items = [...startIds.map((id) => mine.find((p) => p.id === id)), ...mine.filter((p) => !starts.has(p.id))];
      const ul = sec.querySelector('ul.posts');
      ul.id = `posts-${g}`;
      const hidden = list(ul, items, starts);
      counts[g] = { posts: mine.length, start: startIds.length, hidden };
      const eb = sec.querySelector('.eyebrow');   // count only (no "1 of 8")
      if (eb) eb.innerHTML = `<span class="g-dot" aria-hidden="true"></span>${mine.length} ${mine.length === 1 ? 'post' : 'posts'}`;
      const n = section.querySelector(`#chip-${g} .g-n`);
      if (n) n.textContent = mine.length;
      if (mine.some(isNew)) news.push(g);
    }

    // More from us: posts with no group; nothing at all while it is empty
    const loose = posts.filter((p) => !GROUPS.includes(p.group));
    document.querySelector('#more-from-us')?.remove();
    if (loose.length) {
      const s = document.createElement('section');
      s.className = 'section tight more-from-us'; s.id = 'more-from-us'; s.setAttribute('aria-labelledby', 'more-h');
      s.innerHTML = '<div class="wrap"><span class="eyebrow">Other posts</span><h2 id="more-h">More from us</h2><ul class="posts" id="posts-more"></ul></div>';
      section.after(s);
      list(s.querySelector('ul'), loose, new Set());
    }

    // the line under the lede: what's new, on the first screen. blog.html holds it empty and its room is kept, so filling
    // it moves nothing. Its link scrolls like the chips: Newest lands under the picture, not behind it.
    const fresh = posts.filter(isNew).length;
    let line = hero.querySelector('.news-line');
    if (!line) { line = document.createElement('p'); line.className = 'news-line'; (hero.querySelector('.lede') || hero.querySelector('h1')).after(line); }
    line.innerHTML = fresh ? `<a href="#newest-h">${fresh} new ${fresh === 1 ? 'post' : 'posts'} in the last 30 days <span aria-hidden="true">&darr;</span></a>` : '';
    line.querySelector('a')?.addEventListener('click', (e) => {
      const h = box.querySelector('#newest-h'), st = section.querySelector('.stage'), cs = st && getComputedStyle(st);
      if (!h) return;
      e.preventDefault();
      // under a sticky phone stage: its full height (a slim one keeps the rest as margin), else the page's scroll padding
      const top = DR.phone() && cs && cs.position === 'sticky' ? (parseFloat(cs.top) || 0) + st.offsetHeight + (parseFloat(cs.marginBottom) || 0) + 8
        : parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      window.scrollTo({ top: Math.round(window.scrollY + h.getBoundingClientRect().top - top), behavior: 'instant' });
      h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true });
    });
    section.dataset.newGroups = news.join(' ');
    section.dispatchEvent(new CustomEvent('dr:news', { detail: { groups: news } }));
    Object.assign(window.__dr, { mix: { counts, news, loose: loose.length, picks: !!pickFile, source: fromCms ? 'cms' : 'list', cmsNew: fromCms ? fromCms.filter((p) => p.cms).map((p) => [p.id, p.group]) : [] } });
    document.documentElement.dataset.blogMix = 'ready';
  }

  const get = (u) => fetch(u, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(`${u} ${r.status}`); return r.json(); });
  // the list file is still read for the groups of the posts we know; with the CMS list on the page, the page works without it
  const cmsOnPage = !!document.querySelector('[data-dr-posts] [data-dr-post]');
  Promise.all([get(LIST).catch((e) => { if (!cmsOnPage) throw e; console.warn('[dr] blog list not loaded; the CMS list alone is used', e); return null; }),
    get(PICKS).catch((e) => { console.warn('[dr] start-here picks not loaded; groups show newest first', e); return null; })])
    .then(render)
    .catch((e) => { console.warn('[dr] blog list not loaded; the page keeps its cards', e); document.documentElement.dataset.blogMix = 'failed'; });
})();
