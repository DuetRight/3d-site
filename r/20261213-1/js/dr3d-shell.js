// Progressive enhancement for Webflow CMS and service pages. Keep the original content in place.
const BASE = new URL('..', import.meta.url).href;
const ASSETS = {
  'css/dr-reset.css': BASE + 'css/dr-reset.css?v=79c20bc3',
  'css/site.css': BASE + 'css/site.css?v=5f52a892',
  'css/v2.css': BASE + 'css/v2.css?v=54779341',
  'css/dr3d-shell.css': BASE + 'css/dr3d-shell.css?v=9f5095f8',
  'js/ask.js': BASE + 'js/ask.js?v=2c1c1e15',
  'js/returning.js': BASE + 'js/returning.js?v=f77b2146',
  'js/site.js': BASE + 'js/site.js?v=2c6a2f3a',
  'js/site-sfx.js': BASE + 'js/site-sfx.js?v=a816e81f',
};
const BLOG_AUDIO_SRC = 'https://duetright-blog-audio.netlify.app/embed/blog-audio-player.js';
const doc = typeof document !== 'undefined' ? document : null;
const script = doc ? [...doc.scripts].find(s => s.src === import.meta.url) : null;
const curPath = typeof location !== 'undefined' ? location.pathname : '/';
const mode = script?.dataset.drMode || (curPath.startsWith('/3d-staging/') ? 'staging' : 'live');
const route = slug => mode === 'staging' ? '/3d-staging/' + slug : slug === 'home' ? '/' : '/' + slug;
const root = doc ? doc.documentElement : null;
const $ = selector => (doc ? doc.querySelector(selector) : null);

function loadStyles() {
  for (const name of ['dr-reset', 'site', 'v2', 'dr3d-shell']) {
    const href = ASSETS['css/' + name + '.css'];
    const baseHref = href.split(/[?#]/)[0];
    if ([...document.querySelectorAll('link[rel~="stylesheet"]')].some(l => l.href.split(/[?#]/)[0] === baseHref)) continue;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.append(link);
  }
}

function loadClassic(name) {
  const api = name === 'ask' ? 'DRASK' : name === 'returning' ? 'DRRC' : name === 'site' ? 'DR' : name === 'site-sfx' ? 'DRSFX' : '';
  const ready = () => (name === 'site' ? Boolean(window.DR) : name === 'site-sfx' ? Boolean(window.DRSFX || window.DRSound?.hostOwned) : Boolean(api && window[api]?.open));
  if (ready()) return Promise.resolve();
  const src = ASSETS['js/' + name + '.js'] || (BASE + 'js/' + name + '.js');
  const baseSrc = src.split(/[?#]/)[0];
  let tag = [...document.scripts].find(s => s.src.split(/[?#]/)[0] === baseSrc);
  if (tag?.dataset.drLoaded === '1') return Promise.resolve();
  return new Promise((resolve, reject) => {
    const created = !tag;
    if (created) tag = document.createElement('script');
    let done = false, poll = 0;
    const finish = () => { if (done) return; done = true; clearInterval(poll); tag.dataset.drLoaded = '1'; resolve(); };
    const fail = () => { if (done) return; done = true; clearInterval(poll); tag.remove(); reject(new Error('Could not load ' + name)); };
    tag.addEventListener('load', finish, { once: true });
    tag.addEventListener('error', fail, { once: true });
    if (!created) poll = setInterval(() => { if (ready()) finish(); }, 30);
    if (created) { tag.src = src; document.head.append(tag); }
  });
}

function chromePart(markup) {
  const part = document.createElement('div');
  part.className = 'dr3d';
  part.dataset.drShell = '';
  part.innerHTML = markup;
  return part;
}

// Same anchors, fallback destinations and panel triggers as the full-page embeds.
function mountChrome() {
  const header = chromePart(`
<a class="skip" href="#dr-topic">Skip to content</a>
<header class="site-header" data-dr-shell>
  <div class="wrap">
    <a class="logo" href="${route('home')}" aria-label="DuetRight home"><img src="${BASE}assets/logo-white.svg?v=7ca3d0fe" alt="DuetRight" width="228" height="60"></a>
    <nav class="nav" id="nav" aria-label="Main">
      <a href="${route('services')}">Services</a>
      <a href="${route('our-design')}">Design</a>
      <a href="${route('cost-explorer')}">Pricing</a>
      <a href="${route('process')}">Our Process</a>
      <a href="${route('blog')}">Blog</a>
      <a href="${route('about')}">About</a>
      <a class="m-only" href="${route('labs')}">Labs</a>
      <a class="m-only" href="tel:+12064138156">Call (206) 413-8156</a>
      <a class="m-only m-cta" href="${route('start')}">Start Your Project</a>
      <a class="m-only m-ask" href="/contact" data-ask-open data-ask-place="menu">Ask a question</a>
      <a class="m-only m-key" href="https://clienthub.getjobber.com/client_hubs/bb4ccb62-99d4-4d26-ba4a-7bb1e1269a16/login/new?source=share_login" rel="noopener" data-rc-open data-rc-place="menu">Returning client</a>
      <a class="m-only" href="https://clienthub.getjobber.com/client_hubs/bb4ccb62-99d4-4d26-ba4a-7bb1e1269a16/login/new?source=share_login" rel="noopener">Client Login</a>
      <button class="m-only motion-btn" type="button" data-motion-toggle aria-pressed="false">Reduce motion</button>
    </nav>
    <div class="header-right">
      <a class="header-phone" href="tel:+12064138156">(206) 413-8156</a>
      <a class="header-ask" href="/contact" data-ask-open data-ask-place="header" aria-label="Ask a question"><span class="ask-ico" aria-hidden="true"></span><span class="ask-t">Ask a<br>question</span></a>
      <a class="header-key" href="https://clienthub.getjobber.com/client_hubs/bb4ccb62-99d4-4d26-ba4a-7bb1e1269a16/login/new?source=share_login" rel="noopener" data-rc-open data-rc-place="header" title="Returning client"><span class="key-disc" aria-hidden="true"></span><span class="key-t">Returning client</span></a>
      <a class="btn btn-gold header-cta" href="${route('start')}">Start Your Project</a>
    </div>
    <a class="header-tel" href="tel:+12064138156" aria-label="Call DuetRight, (206) 413-8156"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.1.37 2.3.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg></a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
  </div>
</header>`);
  const footer = chromePart(`
<footer class="site-footer" data-dr-shell>
  <div class="wrap">
    <div class="cols">
      <div>
        <a class="logo" href="${route('home')}" aria-label="DuetRight home"><img src="${BASE}assets/logo-white.svg?v=7ca3d0fe" alt="DuetRight" width="228" height="60"></a>
        <p>Seattle bathroom renovations from our home base in West Seattle.</p>
        <p>4005 32nd Ave SW, Seattle, WA 98126<br>Mon–Fri, 9–5</p>
        <p><a href="tel:+12064138156">(206) 413-8156</a><br><a href="mailto:info@duetright.com">info@duetright.com</a></p>
      </div>
      <div>
        <h2>Pages</h2>
        <ul>
          <li><a href="${route('home')}">Home</a></li>
          <li><a href="${route('services')}">Services</a></li>
          <li><a href="${route('our-design')}">Design</a></li>
          <li><a href="${route('cost-explorer')}">Pricing</a></li>
          <li><a href="${route('process')}">Our Process</a></li>
          <li><a href="${route('blog')}">Blog</a></li>
          <li><a href="${route('about')}">About</a></li>
          <li><a href="${route('labs')}">Labs</a></li>
          <li><a href="${route('start')}">Start Your Project</a></li>
          <li><a href="https://clienthub.getjobber.com/client_hubs/bb4ccb62-99d4-4d26-ba4a-7bb1e1269a16/login/new?source=share_login" rel="noopener">Client Login</a></li>
          <li><a href="https://clienthub.getjobber.com/client_hubs/bb4ccb62-99d4-4d26-ba4a-7bb1e1269a16/login/new?source=share_login" rel="noopener" data-rc-open data-rc-place="footer">Returning client</a></li>
        </ul>
      </div>
      <div>
        <h2>Services</h2>
        <ul>
          <li><a href="/bathroom-remodel-seattle-wa">Bathroom Renovation</a></li>
          <li><a href="/microcement-bathroom">Microcement Bathroom</a></li>
          <li><a href="/what-is-microcement">What is microcement?</a></li>
          <li><a href="/services/tile-installation">Tile Installation</a></li>
        </ul>
      </div>
      <div>
        <h2>More</h2>
        <ul>
          <li><a href="/care">DuetRight Care</a></li>
          <li><a href="/reviews">Reviews</a></li>
          <li><a href="/financing">Financing</a></li>
          <li><a href="/service-areas">Service Areas</a></li>
          <li><a href="/transformations">Transformations</a></li>
          <li><a href="/contact">Contact</a></li>
          <li><a href="/contact" data-ask-open data-ask-place="footer">Ask a question</a></li>
          <li><a href="/warranty">Warranty</a></li>
        </ul>
      </div>
      <div>
        <h2>Follow</h2>
        <ul>
          <li><a href="https://www.facebook.com/duetrightcom" rel="noopener">Facebook</a></li>
          <li><a href="https://www.instagram.com/weduetright" rel="noopener">Instagram</a></li>
          <li><a href="https://www.youtube.com/@WeDuetRight" rel="noopener">YouTube</a></li>
        </ul>
        <button type="button" class="dr-motion" data-motion-toggle aria-pressed="false">Reduce motion</button>
      </div>
    </div>
    <div class="legal"><span>© 2026 DuetRight LLC · <a class="lni" href="https://secure.lni.wa.gov/verify/Detail.aspx?UBI=605022733&amp;LIC=DUETRL*770DW&amp;SAW=" rel="noopener">License #DUETRL*770DW</a> · <span class="nw">Bond #A270088576</span> · <span class="nw">Insurance Policy #NXT44H7KV3-03-GL</span></span><span class="inline-ok"><a href="/privacy-policy">Privacy Policy</a> · <a href="/terms">Terms</a></span></div>
  </div>
</footer>
<nav class="cta-bar cta-bar-3 is-hidden" aria-label="Quick actions">
  <a class="btn btn-call" href="tel:+12064138156" aria-label="Call DuetRight, (206) 413-8156"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.1.37 2.3.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>Call</a>
  <a class="btn btn-call bar-ask" href="/contact" data-ask-open data-ask-place="bar" aria-label="Ask a question"><span class="ask-ico" aria-hidden="true"></span><span class="ask-t">Ask a<br>question</span></a>
  <a class="btn btn-call bar-key" href="https://clienthub.getjobber.com/client_hubs/bb4ccb62-99d4-4d26-ba4a-7bb1e1269a16/login/new?source=share_login" rel="noopener" data-rc-open data-rc-place="bar"><span class="key-disc" aria-hidden="true"></span><span>Returning<br>client</span></a>
  <a class="btn btn-gold" href="${route('start')}">Send a request</a>
</nav>`);
  document.body.prepend(header);
  document.body.append(footer);
  for (const a of document.querySelectorAll('[data-dr-shell] a[href]')) {
    if (a.origin === location.origin && a.pathname === location.pathname) a.setAttribute('aria-current', 'page');
  }
  return { header, footer };
}

// site.js normally binds these controls at startup. An already running copy may predate the shell.
function bindLateChrome({ header, footer }) {
  const menu = header.querySelector('.menu-btn'), bar = header.querySelector('.site-header');
  const set = open => {
    bar.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.textContent = open ? 'Close' : 'Menu';
  };
  menu.addEventListener('click', () => set(!bar.classList.contains('open')));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && bar.classList.contains('open')) { set(false); menu.focus(); }
  });
  document.addEventListener('click', e => {
    if (!bar.contains(e.target) || e.target.closest('a')) set(false);
  });
  footer.querySelector('.cta-bar').classList.remove('is-hidden');
  for (const part of [header, footer]) {
    part.querySelectorAll('[data-motion-toggle]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(root.classList.contains('motion-off')));
      btn.addEventListener('click', () => {
        const off = root.classList.toggle('motion-off');
        for (const p of [header, footer]) p.querySelectorAll('[data-motion-toggle]').forEach(b => b.setAttribute('aria-pressed', String(off)));
        try { localStorage.setItem('dr-motion', off ? 'off' : 'on'); } catch { return; }
        location.reload();
      });
    });
    part.addEventListener('click', e => {
      const a = e.target.closest('[data-ask-open], [data-rc-open]');
      if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const ask = a.hasAttribute('data-ask-open'), api = ask ? 'DRASK' : 'DRRC';
      if (window[api]?.open) return; // the panel itself delegates clicks
      e.preventDefault();
      e.stopPropagation();
      loadClassic(ask ? 'ask' : 'returning').then(() => window[api].open(a, { gesture: e.isTrusted })).catch(() => location.assign(a.href));
    });
  }
}

function repairContents() {
  const wrapper = '.toc, [data-toc], .table-of-contents, .toc_wrap, .toc_links_wrap, [fs-toc-element="table"], [fs-toc-element="link"]';
  const scope = wrapper + ', .w-richtext, [fs-toc-element="contents"], main, article, .article-body';
  const placeholder = 'This is some text inside of a div block.';
  const slots = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode;
    if (!text.nodeValue.trim() || !placeholder.includes(text.nodeValue.trim())) continue;
    let el = text.parentElement;
    if (!el.closest(scope) || el.closest('script, style, template, code, pre')) continue;
    while (el && el.textContent.trim().length < placeholder.length && !el.matches(scope)) el = el.parentElement;
    if (el && el.textContent.trim() === placeholder) slots.add(el);
  }
  if (!slots.size) return;
  const headings = [...document.querySelectorAll(':is(main, article, .article-body, .w-richtext, [fs-toc-element="contents"]) :is(h2, h3)')]
    .filter(h => h.textContent.trim() && !h.closest(wrapper + ', nav, footer, [hidden], [data-dr-shell]'));
  const used = new Set();
  for (const slot of slots) {
    const parent = slot.closest(wrapper);
    if (headings.length < 2 || (parent && used.has(parent))) {
      slot.textContent = '';
      const empty = slot.closest('.toc_wrap, .toc, [data-toc], .table-of-contents') || parent || slot;
      (headings.length < 2 ? empty : slot).hidden = true;
      continue;
    }
    if (parent) used.add(parent);
    const list = document.createElement('span');
    list.dataset.drToc = '';
    for (const h of headings) {
      const label = h.textContent.trim();
      if (!h.id) {
        const slug = label.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
        let id = slug, suffix = 2;
        while (document.getElementById(id)) id = slug + '-' + suffix++;
        h.id = id;
      }
      const a = document.createElement('a');
      a.href = '#' + encodeURIComponent(h.id);
      a.textContent = label;
      if (h.tagName === 'H3') a.className = 'dr-subhead';
      list.append(a);
    }
    const anchor = slot.closest('a');
    if (anchor && anchor.textContent.trim() === placeholder) anchor.replaceWith(list);
    else slot.replaceChildren(list);
  }
}

export const art = {
  bathroom: ['home-reveal', 'Shower finishes'],
  glass: ['design-compare-glass', 'Frameless glass & wet-room sightlines'],
  lighting: ['design-model-paint', 'Wet-room & vanity lighting'],
  compare: ['services-microcement', 'Microcement vs. subway tile'],
  kitchen: ['blog-kitchen', 'Kitchen tile & carpentry details'],
  dual: ['dual-shower', 'Dual-station walk-in wet room'],
  staircase: ['spanish-staircase', 'Hand-set Spanish tile entry steps'],
  thermal: ['thermal-forensics', 'Thermal scan & 24-hour flood test'],
  condo: ['small-condo-bath', 'Space-smart Seattle condo bathroom'],
  microcementStack: ['microcement-layers', '6-layer waterproof microcement system'],
  deck: ['deck-bench', 'Trex deck & built-in bench framing'],
  microcement: ['services-microcement', 'Microcement and tile'],
  leaks: ['services-leak', 'Behind the shower wall'],
  tile: ['services-tile', 'Tile and cedar samples'],
  repairs: ['services-repairs', 'Deck and tile details'],
  transformations: ['pricing-walkin', 'From tub to walk-in shower'],
  accessible: ['pricing-curbless', 'Accessible curbless showers'],
  map: ['about-where', 'Seattle neighborhoods we serve'],
  founder: ['minis-lineup', 'Meet the DuetRight founders'],
  care: ['about-how', 'Built to last, backed by DuetRight'],
};

const AREA_RE = /(ballard|capitol-hill|queen-anne|west-seattle)/i;

// These projects share a model and its still across service, portfolio and blog pages.
// Match the slug before trying broad keywords from the CMS title (e.g. tile, leak).
const MODEL_ROUTES = {
  dual: /dual-shower/,
  staircase: /spanish-tile-staircase/,
  thermal: /^\/(?:seattle-bathroom-waterproofing|shower-leak-water-damage-seattle)$|thermal-camera|mushroom-in-shower|tub-leak|hidden-mold/,
  condo: /^\/small-bathroom-renovation-seattle$|small-bathroom-remodel-in-queen-anne|4-week-capitol-hill-bathroom-renovation/,
  microcementStack: /^\/(?:microcement-(?:bathroom|flooring|shower)|what-is-microcement)$|microcement-(?:over-tile|shower-pan-over-mosaic-tile|tub-to-shower-conversion)/,
  deck: /deck-plan-with-claude/,
};

export function detectRouteMeta(opts = {}) {
  const pathname = String(opts.pathname ?? (typeof location !== 'undefined' ? location.pathname : '/'));
  const heading = String(opts.h1 ?? ($('h1')?.textContent || ''));
  const titleText = String(opts.title ?? (doc ? doc.title : ''));
  const topicOpt = opts.topic ?? script?.dataset.drTopic ?? 'auto';
  const blog = topicOpt === 'blog' || (topicOpt === 'auto' && /^\/(?:3d-staging\/)?blog\/[^/]/.test(pathname));
  const combined = [pathname, heading, titleText].join(' ').toLowerCase();
  const path = pathname.toLowerCase().replace(/^\/3d-staging\//, '/').replace(/\/$/, '');
  const model = Object.keys(MODEL_ROUTES).find(key => MODEL_ROUTES[key].test(path));

  let subject;
  if (Object.hasOwn(art, topicOpt)) {
    subject = topicOpt;
  } else if (model) {
    subject = model;
  } else if (!blog) {
    if (/^\/(?:3d-staging\/)?(?:angelo|stan)\b/i.test(pathname)) subject = 'founder';
    else if (/^\/(?:3d-staging\/)?(?:service-areas|bathroom-renovation\/)/i.test(pathname)) subject = 'map';
    else if (/^\/(?:3d-staging\/)?(?:warranty|reviews|financing|care)\b/i.test(pathname)) subject = 'care';
    else if (/^\/(?:3d-staging\/)?(?:transformations|tub-to-shower-conversion)\b/i.test(pathname)) subject = 'transformations';
    else if (/^\/(?:3d-staging\/)?seattle-shower-glass\b/i.test(pathname)) subject = 'glass';
    else if (/^\/(?:3d-staging\/)?seattle-bathroom-lighting\b/i.test(pathname)) subject = 'lighting';
    else if (/^\/(?:3d-staging\/)?microcement-vs-tile\b/i.test(pathname)) subject = 'compare';
    else if (/^\/(?:3d-staging\/)?design-projects\/.*kitchen/i.test(pathname)) subject = 'kitchen';
    else if (/^\/(?:3d-staging\/)?design-projects\//i.test(pathname)) {
      if (/leak|smell|thermal|water/i.test(combined)) subject = 'leaks';
      else if (/tile|staircase/i.test(combined)) subject = 'tile';
      else subject = 'transformations';
    } else if (/accessible/i.test(combined)) subject = 'accessible';
    else if (/leak|water.damage|waterproof|mold/.test(combined)) subject = 'leaks';
    else if (/deck|bench|carpentry/.test(combined)) subject = 'repairs';
    else if (/microcement|micro-cement/.test(combined)) subject = 'microcement';
    else if (/\btiles?\b|grout/.test(combined)) subject = 'tile';
    else if (/repair|maintenance|handyman/.test(combined)) subject = 'repairs';
    else subject = 'bathroom';
  } else {
    if (/kitchen/.test(combined)) subject = 'kitchen';
    else if (/leak|water.damage|waterproof|mold/.test(combined)) subject = 'leaks';
    else if (/deck|bench|carpentry/.test(combined)) subject = 'repairs';
    else if (/microcement|micro-cement/.test(combined)) subject = 'microcement';
    else if (/\btiles?\b|grout/.test(combined)) subject = 'tile';
    else if (/\bai\b|claude|quickbooks|contractor|robot|business/.test(combined)) subject = 'contractor';
    else if (/repair|maintenance|handyman/.test(combined)) subject = 'repairs';
    else subject = 'bathroom';
  }

  let area = opts.area || script?.dataset.drArea || '';
  if (!area && subject === 'map') {
    const m = pathname.match(AREA_RE);
    area = m ? m[1].toLowerCase() : 'west-seattle';
  }
  let who = opts.who || script?.dataset.drWho || '';
  if (!who && subject === 'founder') who = /\/stan\b/i.test(pathname) ? 'stan' : 'angelo';
  const finish = /microcement/i.test(pathname) ? 'microcement' : '';
  const file = blog && !Object.hasOwn(MODEL_ROUTES, subject)
    ? 'blog-' + (subject === 'repairs' ? 'rest' : subject)
    : art[subject][0];
  const baseTitle = blog ? 'From the project notebook' : art[subject][1];
  const label = subject === 'founder' ? (who === 'stan' ? 'Meet Stan, Co-Founder' : 'Meet Angelo, Co-Founder') : baseTitle;
  return { blog, subject, area, who, finish, file, title: label };
}

function mountBanner() {
  const meta = detectRouteMeta();
  const { blog, subject, area, who, finish, file, title } = meta;
  const banner = chromePart(
    '<div class="dr3d-shell-stage"><img alt="" class="dr-painting"><canvas class="dr3d-shell-canvas wc-wait" aria-hidden="true"></canvas></div>' +
    '<div class="dr-caption"><p class="dr-topic-title"></p><div class="dr3d-shell-ctrl" role="group" hidden></div></div>');
  banner.classList.add('dr3d-topic-banner');
  banner.id = 'dr-topic';
  banner.dataset.drTopic = blog ? 'blog' : subject;
  banner.dataset.drSubject = subject;
  if (area) banner.dataset.drArea = area;
  if (who) banner.dataset.drWho = who;
  if (finish) banner.dataset.drFinish = finish;
  banner.querySelector('img').src = BASE + 'assets/stills-public/' + file + '.jpg';
  banner.querySelector('.dr-topic-title').textContent = title;
  banner.querySelector('[role="group"]').setAttribute('aria-label', title);
  if (subject === 'map') {
    const nav = document.createElement('nav');
    nav.className = 'dr-neighborhoods';
    nav.setAttribute('aria-label', 'Bathroom renovation by neighborhood');
    for (const label of ['West Seattle', 'Ballard', 'Queen Anne', 'Capitol Hill']) {
      const link = document.createElement('a');
      link.href = '/bathroom-renovation/' + label.toLowerCase().replace(' ', '-');
      link.textContent = label;
      if (curPath.replace(/^\/3d-staging/, '').replace(/\/$/, '') === link.pathname) link.setAttribute('aria-current', 'page');
      nav.append(link);
    }
    banner.querySelector('.dr-caption').append(nav);
  }
  const main = $('main');
  if (main) main.prepend(banner);
  else {
    const content = $('article, [role="main"], .article-body, .service-page, .w-richtext');
    if (content) content.before(banner);
    else document.body.firstElementChild.after(banner);
    banner.classList.add('dr-no-main');
  }
  return banner;
}

function loadBlogAudio() {
  if (!doc) return;
  const host = typeof location !== 'undefined' ? location.hostname : '';
  if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/.test(host) && script?.dataset.drAudioPreview !== '1') return;
  if ($('[data-dr-blog-audio]')?.shadowRoot) return;
  if ([...doc.scripts].some(s => s.src.split(/[?#]/)[0] === BLOG_AUDIO_SRC)) return;
  const tag = doc.createElement('script');
  tag.defer = true;
  tag.src = BLOG_AUDIO_SRC;
  doc.head.append(tag);
}

async function start() {
  if ($('.dr3d-topic-banner[data-dr-shell]') || $('.dr3d:not([data-dr-shell])')) return;
  loadStyles();
  for (const el of [root, document.body]) el.classList.add('public', 'v2', 'dr3d-shelled');
  repairContents();
  const chrome = mountChrome();
  const banner = mountBanner();
  if (banner.dataset.drTopic === 'blog') loadBlogAudio();
  if (window.DR) bindLateChrome(chrome);
  else {
    try { await loadClassic('site'); }
    catch { bindLateChrome(chrome); return; }
  }
  if (window.DR?.webgl === false || root.classList.contains('no-webgl')) return;
  // The embeds supply this before module evaluation. Also support a standalone module tag.
  if (!$('script[type="importmap"]')) {
    const map = document.createElement('script');
    map.type = 'importmap';
    map.textContent = JSON.stringify({ imports: {
      three: BASE + 'vendor/three/three.module.min.js?v=4ac71bf9',
      'three/addons/': BASE + 'vendor/three/addons/',
    } });
    document.head.append(map);
  }
  try {
    const { mountAmbient } = await import('./scene-ambient.js?v=cb1f26c4');
    await mountAmbient(banner);
    loadClassic('site-sfx').catch(() => {});
  } catch (error) { console.warn('[dr] Keeping the watercolor still', error); }
}
if (doc) {
  window.DR3D_DETECT = detectRouteMeta;
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
}
