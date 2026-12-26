/* js/ask.js: the "Ask a question" chat panel (2026-12-11).

   Every element marked data-ask-open opens it. The loader at the end of js/site.js asks for this file when one of them is
   pressed; without it each one is the link it is in the markup (the Contact page).

   Who answers: DuetRight's agent at ElevenLabs, through their own browser library (js/el-client-1.42.0.js, the official
   @elevenlabs/client 1.42.0 file, unchanged, MIT). The agent is public and only takes connections from the sites on its own
   allowlist, so there is no key here. The library is asked for when the panel opens, and nothing is sent to ElevenLabs
   before the visitor sends a first message (or taps "Talk instead", which is also when the browser asks for the microphone).

   What the visitor is told: the notice is the first thing in the panel, before any conversation exists.

   What Morgan is told besides the visitor's words (2026-12-24): which page is open, as pageNote() puts it together from what
   everyone can read there, so "this project" or "this article" means something. Never a form or what is typed in one, and
   never the part of the address after "?".

   What is kept: nothing. The conversation lives in this page's memory and is gone with the page. What is said never goes to
   analytics (events say only that something happened), only allowlisted destinations become links, and the panel carries data-clarity-mask,
   so the session recorder masks it. The text box belongs to no form, so GA4 has no form to count.

   How the panel opens, closes, follows a phone's keyboard and keeps the page behind it still: the same way as the
   returning-client panel. js/returning.js says why each of those steps is there. */
(() => {
  'use strict';
  const api = (window.DRASK = window.DRASK || {});
  if (api.open && !api.open.first) return;                                  // already here

  const BASE = ((document.currentScript && document.currentScript.src) || (document.querySelector('script[src*="/js/"]') && document.querySelector('script[src*="/js/"]').src) || 'https://duetright.github.io/3d-site/r/20261225-41/js/ask.js').replace(/\/js\/[^/]+(?:\?.*)?$/, '/');
  const AGENT = 'agent_4901m9g756bvffnsscn5ts2qf1q8';
  const SDK = BASE + 'js/el-client-1.42.0.js?v=58debba4';
  const TEL = '+12064138156', TEL_SHOWN = '(206) 413-8156', MAIL = 'info@duetright.com';
  const NOTICE = "Morgan is a virtual assistant (AI), not a person. Chats are recorded and may be shared with our service providers.";
  const CONNECT_MS = 20000, GREET_MS = 1500, REPLY_MS = 45000, LINGER_MS = 120000;
  const doc = document;
  const ua = navigator.userAgent || '';
  const PHONE = /iPhone|iPod|Windows Phone/.test(ua) || (/Android/.test(ua) && /Mobile/.test(ua));
  const TOUCH = PHONE || /iPad|Android/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const shown = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const ICON = {
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    send: '<path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
  };
  const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON[n]}</svg>`;

  // ---------- state ----------
  let root = null, panel = null, log = null, input = null, sendBtn = null, voiceBar = null, talkBtn = null, under = null;
  let opener = null, place = '', layout = 'sheet', isOpen = false, busy = false, inerted = [], hideT = 0, lastW = 0, pageY = 0, panned = false, backT = 0;
  // the conversation: conv is the live session; turn changes whenever one starts or is dropped, so an answer that
  // belongs to an earlier one is recognised and ignored
  let conv = null, mode = 'text', turn = 0, waiting = false, replyT = 0, lingerT = 0, writing = null;
  let greeted = false, sentAny = false, onFirst = null;
  let noteState = 'fresh', lastText = '', lastBubble = null;             // the page note: 'fresh', 'sent' (no answer has come since) or 'off'

  const track = (what, more) => { try { if (typeof window.gtag === 'function') window.gtag('event', 'ask_' + what, Object.assign({ link_location: place || 'link' }, more)); } catch (e) { /* measuring never breaks the panel */ } };

  // ---------- files ----------
  let cssReady = null, sdkReady = null;
  const loadCss = () => (cssReady = cssReady || new Promise((resolve) => {
    const l = doc.createElement('link');
    l.rel = 'stylesheet'; l.href = BASE + 'css/ask.css?v=8ae9d2fe';
    l.onload = () => resolve(true);
    l.onerror = () => { cssReady = null; l.remove(); resolve(false); };
    doc.head.appendChild(l);
  }));
  const loadSdk = () => (sdkReady = sdkReady || new Promise((resolve, reject) => {
    if (window.ElevenLabsClient) { resolve(window.ElevenLabsClient); return; }
    const s = doc.createElement('script');
    s.src = SDK;
    s.onload = () => (window.ElevenLabsClient ? resolve(window.ElevenLabsClient) : s.onerror());
    s.onerror = () => { sdkReady = null; s.remove(); reject(new Error('library')); };
    doc.head.appendChild(s);
  }));

  // ---------- the conversation on screen ----------
  const toEnd = () => { log.scrollTop = log.scrollHeight; };
  const put = (el, before) => { log.insertBefore(el, before || writing); toEnd(); return el; };
  const plain = (t) => String(t == null ? '' : t).replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  const STAGED = new Set('/ /home /services /our-design /cost-explorer /process /blog /about /start /van /labs /bathroom-style-quiz /style-quiz'.split(' '));
  const LOCAL = new Set('/transformations /contact /reviews /warranty /financing /care /service-areas /angelo /stan /what-is-microcement'.split(' '));
  const DETAIL = /^\/(?:(?:blog|design-projects|services|bathroom-renovation)\/|(?:bathroom|microcement|tub-to-shower|seattle|shower|small-bathroom|walk-in|accessible|home)-)[a-z0-9][a-z0-9_-]*$/i;
  const HOSTS = new Set(['duetright.com', 'www.duetright.com', 'v2duetright.webflow.io']);

  function messageHref(raw, staging) {
    if (raw === TEL_SHOWN || raw === 'tel:' + TEL) return 'tel:' + TEL;
    if (raw.toLowerCase() === MAIL || raw.toLowerCase() === 'mailto:' + MAIL) return 'mailto:' + MAIL;
    if (/[\s\\\x00-\x1f\x7f]/.test(raw)) return null;
    if (/^(?:www\.)?duetright\.com(?=[/?#]|$)/i.test(raw)) raw = 'https://' + raw;      // Morgan writes addresses as people say them (2026-12-18)
    const absolute = /^https?:\/\/[^/]/i.test(raw);
    if (!absolute && !/^\/(?!\/)/.test(raw)) return null;
    let url;
    try { url = new URL(raw, 'https://duetright.com'); } catch { return null; }
    if (!HOSTS.has(url.hostname) || url.username || url.password || url.port) return null;
    if (!absolute && raw.split(/[?#]/, 1)[0] !== url.pathname) return null;
    const path = url.pathname.replace(/\/$/, '') || '/';
    if (!absolute && !STAGED.has(path) && !LOCAL.has(path) && !DETAIL.test(path)
        && !/^\/3d-staging(?:\/[a-z0-9_-]+)+$/i.test(path)) return null;
    if (staging && STAGED.has(path)) return '/3d-staging' + (path === '/' ? '/home' : path) + url.search + url.hash;
    return absolute ? url.href : raw;
  }

  // Only emit text, strong and validated anchors. Consume rejected destinations whole so
  // neither a path inside a phishing URL nor a link-looking Markdown label gets a second pass.
  function formatMessageNodes(text, opts = {}) {
    const d = opts.doc || doc, fragment = d.createDocumentFragment();
    const source = String(text ?? '');
    if (opts.isAssistant === false) {
      fragment.appendChild(d.createTextNode(source));
      return fragment;
    }
    const staging = opts.isStaging ?? window.location.pathname.startsWith('/3d-staging/');
    const write = (parent, value) => { if (value) parent.appendChild(d.createTextNode(value)); };
    const link = (parent, label, raw) => {
      const href = messageHref(raw, staging);
      if (!href) return write(parent, label);
      const a = d.createElement('a');
      a.className = 'aq-msg-link';
      a.setAttribute('href', href);
      a.textContent = label;
      parent.appendChild(a);
    };
    function render(parent, value, bold) {
      const tokens = /\[([^\[\]\n]+)\]\(((?:[^()\n]|\([^()\n]*\))*)\)|\*\*([^*\n]+)\*\*|(?:^|(?<=[\s([{"'“‘]))(?:\(206\) 413-8156(?!\d)|info@duetright\.com(?![\w@-]|\.\w)|(?:https?:\/\/|\/|(?:www\.)?duetright\.com(?![\w@-]))[^\s<>"'“”‘’*]*)/gi;
      let start = 0;
      for (const m of value.matchAll(tokens)) {
        write(parent, value.slice(start, m.index));
        if (m[1] !== undefined) link(parent, m[1], m[2]);
        else if (m[3] !== undefined && !bold) {
          const strong = d.createElement('strong');
          render(strong, m[3], true);
          parent.appendChild(strong);
        } else {
          const raw = m[0].replace(/[.,;)\]?!]+$/, '');
          link(parent, raw, raw);
          write(parent, m[0].slice(raw.length));
        }
        start = m.index + m[0].length;
      }
      write(parent, value.slice(start));
    }
    render(fragment, source, false);
    return fragment;
  }
  api._format = formatMessageNodes;

  // ---------- the page the visitor has open ----------
  const NOTE_MAX = 12000;
  const NOT_READ = 'script,style,noscript,template,iframe,object,svg,canvas,video,audio,form,nav,footer,dialog,button,select,textarea,input,[class^="toc_"],[class*="content_share"],'
    + '[aria-hidden="true"],.site-header,.nav_wrap,.footer_wrap,.ask-panel,.menu-panel,.cta-bar,.aq,.w-condition-invisible,.w-dyn-empty,.aq-sr,.sr-only,.w-embed-hidden';
  const INLINE = /^(?:A|ABBR|B|BDI|BR|CITE|CODE|DATA|DFN|EM|FONT|I|KBD|LABEL|MARK|Q|S|SMALL|SPAN|STRONG|SUB|SUP|TIME|U|VAR|WBR)$/;
  const FOLDED = 'details,[class*="faq"],[class*="accordion"],.w-tab-pane,.w-dropdown-list';
  function pageWords() {
    const h1 = doc.querySelector('h1');
    const from = ['.page_main', 'main', '.dr3d'].map((s) => doc.querySelector(s)).find((el) => el && (!h1 || el.contains(h1)) && el.textContent.trim().length > 200) || doc.body;
    const lines = [], seen = new Set();
    let now = '', size = 0, mark = '';
    const flush = () => {
      const t = now.replace(/[\u00ad\u200b\ufeff]/g, '').replace(/\s+/g, ' ').replace(/ ([.,;:!?)\u2019])/g, '$1').trim();
      now = '';
      if (!/[\p{L}\p{N}]/u.test(t) || seen.has(t)) return;
      seen.add(t); lines.push([mark, t]); size += t.length + mark.length + 1;
    };
    (function walk(el) {
      for (const n of el.childNodes) {
        if (n.nodeType === 3) { now += n.data; continue; }
        if (n.nodeType !== 1 || n.matches(NOT_READ)) continue;
        if (n.tagName === 'BR') { now += ' '; continue; }
        const st = getComputedStyle(n);
        if (st.display === 'none' && !n.closest(FOLDED)) continue;
        const flows = INLINE.test(n.tagName) && /^(?:inline|contents)/.test(st.display);
        if (flows && st.display.startsWith('inline-')) { now += ' '; walk(n); now += ' '; continue; }
        const head = /^H([1-4])$/.exec(n.tagName);
        if (flows) { walk(n); continue; }
        flush(); if (head) mark = '#'.repeat(+head[1]) + ' ';
        walk(n);
        flush(); if (head) mark = '';
      }
    })(from);
    flush();
    // too long: every heading stays, and each part under one gives up the end of its text in the same measure
    if (size > NOTE_MAX) {
      const heads = lines.reduce((t, l) => t + (l[0] ? l[1].length + 5 : 0), 0), share = Math.max(0.05, (NOTE_MAX - heads - 200) / Math.max(1, size - heads));
      const out = []; let part = [], len = 0;
      const close = () => { let left = Math.floor(len * share); for (const l of part) { if (left <= 0) { out.push(['', '…']); break; } out.push(['', l[1].length > left ? l[1].slice(0, left).replace(/\s+\S*$/, '') + '…' : l[1]]); left -= l[1].length; } part = []; len = 0; };
      for (const l of lines) { if (l[0]) { close(); out.push(l); } else { part.push(l); len += l[1].length; } }
      close();
      return out.map((l) => l[0] + l[1]).join('\n').slice(0, NOTE_MAX);
    }
    return lines.map((l) => l[0] + l[1]).join('\n');
  }
  function pageNote() {
    const path = window.location.pathname.replace(/^\/3d-staging(?=\/)/, '').replace(/^\/home$/, '/');
    let words = '';
    try { words = pageWords(); } catch (e) { /* the name and the address are enough */ }
    return 'PAGE NOTE from the website, not from the visitor. This is the page they have open.\n'
      + 'Page title: ' + plain(doc.title).slice(0, 200) + '\nAddress: https://duetright.com' + path + '\n'
      + (words ? 'What the page says:\n' + words + '\n' : '') + 'END OF PAGE NOTE';
  }
  api._note = pageNote;
  function tellPage(c) {
    if (noteState === 'off') return;
    try { c.sendContextualUpdate(pageNote()); noteState = 'sent'; } catch (e) { noteState = 'off'; }
  }

  // Suggested questions. Every one of them has been put to Morgan, with the note of the page it stands on.
  function chipsForPath(pathname) {
    const path = (pathname || window.location.pathname).toLowerCase().replace(/^\/3d-staging\//, '/').replace(/\/$/, '');
    if (/^\/labs(?:\/|$)/.test(path)) return [
      "What's on the Labs bench right now?", "Are robots for sale yet?", "How does DuetRight test workflows?",
    ];
    if (path === '/walk-in-dual-shower-seattle') return [
      "How much room do two showers need?", "Can both rain heads run at once?", "Where would the controls go?",
    ];
    if (path === '/seattle-bathroom-waterproofing' || path === '/shower-leak-water-damage-seattle') return [
      "How do you trace a shower leak?", "What does a 24-hour flood test show?", "Can you check my shower pan?",
    ];
    if (path === '/bathroom-remodel-seattle-wa') return [
      "What does a full bathroom renovation cost?", "How does a project go, start to finish?", "Can we stay home while you work?",
    ];
    if (path === '/tub-to-shower-conversion') return [
      "What does a tub-to-shower conversion cost?", "How long does it take?", "Should I keep a tub?",
    ];
    if (path === '/seattle-shower-glass') return [
      "Is frameless glass worth it?", "Can you put new glass on my old shower?", "When do you measure the glass?",
    ];
    if (path === '/seattle-bathroom-lighting') return [
      "Which lights work in a shower?", "Can you add a bathroom fan?", "Do I need a permit for new lights?",
    ];
    if (path === '/small-bathroom-renovation-seattle') return [
      "What fits in a 5-by-8 bathroom?", "Do I need to move walls?", "Show me a small bathroom you renovated",
    ];
    if (path === '/microcement-flooring') return [
      "Can microcement go over my tile floor?", "How do you prep the subfloor?", "How do I care for the finish?",
    ];
    if (path === '/microcement-bathroom' || path === '/what-is-microcement' || path === '/microcement-shower') return [
      "What goes under the finish coat?", "How is a wet room waterproofed?", "Show me a microcement bathroom",
    ];
    if (/^\/microcement(?:[-/]|$)/.test(path)) return [
      "Microcement vs. subway tile?", "How is microcement waterproofed?", "Show real bathroom projects",
    ];
    if (path === '/accessible-bathroom-renovation-seattle') return [
      "What makes a bathroom easier to use?", "Can grab bars go in later?", "What does a curbless shower cost?",
    ];
    if (path === '/services/tile-installation' || path === '/blog/does-smaller-tile-cost-more-to-install') return [
      "How do you price tile work?", "Can I supply my own tile?", "Does smaller tile cost more?",
    ];
    if (path === '/home-renovation-seattle-wa' || path === '/services') return [
      "What kinds of repairs do you do?", "How do you price a repair?", "What does a full bathroom renovation cost?",
    ];
    if (path === '/cost-explorer' || path === '/blog/seattle-bathroom-remodel-cost' || path === '/blog/can-you-renovate-a-bathroom-for-under-10k-in-seattle') return [
      "What does a new shower cost?", "What moves the price?", "What does the price leave out?",
    ];
    if (path === '/process' || path === '/blog/how-long-does-a-bathroom-remodel-take-in-seattle') return [
      "How does a project go, start to finish?", "How long does a bathroom take?", "Can we stay home while you work?",
    ];
    if (path === '/blog/do-i-need-a-permit-to-remodel-a-bathroom-in-seattle') return [
      "Do I need a permit for a new shower?", "Who files the permit?", "How long does a permit take?",
    ];
    if (path === '/warranty') return [
      "What does the warranty cover?", "How long does it last?", "How do I ask for a warranty repair?",
    ];
    if (path === '/financing') return [
      "How does financing work?", "Does checking affect my credit?", "How else can I pay?",
    ];
    if (path === '/care') return [
      "What does DuetRight Care include?", "What does it cost?", "How do I join the early list?",
    ];
    if (path === '/contact') return [
      "What are your office hours?", "Can I text you?", "What happens after I reach out?",
    ];
    if (path === '/start' || path === '/home-consult-bathroom') return [
      "What happens after I send this?", "Which photos should I send?", "What happens at the consultation?",
    ];
    if (path === '/reviews') return [
      "What do clients say about you?", "Where can I read more reviews?", "What does the warranty cover?",
    ];
    if (path === '/angelo' || path === '/stan') return [
      "How did DuetRight start?", path === '/stan' ? "Can I book a call with Stan?" : "Can I book a call with Angelo?", "What does a new shower cost?",
    ];
    if (/^\/(?:about|austin|mariia)$/.test(path)) return [
      "Who would I work with?", "How did DuetRight start?", "Can I meet the dogs?",
    ];
    if (path === '/dante' || path === '/chopper') return [
      "Who are Dante and Chopper?", "Is microcement okay with dogs?", "What does DuetRight do?",
    ];
    if (path === '/van') return [
      "Who is Lola?", "What does DuetRight do?", "Do you work in my neighborhood?",
    ];
    if (/^\/(?:bathroom-renovation\/|service-areas(?:\/|$))/.test(path)) return [
      "Do you work in my neighborhood?", "How long does a shower renovation take?", "See before & after projects",
    ];
    if (/^\/(?:bathroom|deck|kitchen|staircase)-planner$/.test(path) || path === '/materials' || path === '/remodel-suite' || path === '/waterproofing-lab') return [
      "What can I do on this page?", "Can you price what I plan here?", "How do I start a project?",
    ];
    if (path === '/our-design' || path === '/3dmodels') return [
      "How do you design a bathroom?", "Can I see my own room in 3D?", "Show me a finished project",
    ];
    if (/-3d-model$/.test(path)) return [
      "What am I looking at here?", "Can I see my own room in 3D?", "What does a full bathroom renovation cost?",
    ];
    if (/-bathroom-design$/.test(path) || path === '/design-projects/bathroom-in-design') return [
      "What makes this design different?", "What would a bathroom like this cost?", "Can you design mine in 3D?",
    ];
    if (/^\/design-projects\/[a-z0-9_-]+$/.test(path)) return [
      "What changed in this project?", "How long did it take?", "What would one like this cost?",
    ];
    if (/^\/blog\/(?:protect-your-shower|mushroom-|shower-smell-|tub-leak-|when-shower-tile-)/.test(path)) return [
      "What are the signs in this article?", "How do you trace a shower leak?", "What should I send you first?",
    ];
    if (/^\/blog\/[a-z0-9_-]+$/.test(path)) return [
      "What's the short version?", "How much does a new shower cost?", "How do I start a project?",
    ];
    if (path === '/bricks') return [
      "What can I do on this page?", "What does DuetRight do?", "How do I start a project?",
    ];
    if (path === '/transformations') return [
      "Show me a tub-to-shower conversion", "What does a new shower cost?", "How long does a bathroom take?",
    ];
    if (/^\/(?:bathroom-)?style-quiz(?:\/|$)/.test(path)) return [
      "Compare curbless vs. curb entry", "How do I choose between tile and microcement?", "What ballpark budget fits this scope?",
    ];
    return ["How much does a new shower cost?", "Show real before & after projects", "How do I book a project consult?"];
  }
  api._chips = chipsForPath;

  function mountChips() {
    if (log.querySelector('.aq-msg, .aq-chips') || input.value) return;
    const chips = doc.createElement('div');
    chips.className = 'aq-chips';
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', 'Send a suggested question');
    for (const chipText of chipsForPath()) {
      const chip = doc.createElement('button');
      chip.type = 'button';
      chip.className = 'aq-chip';
      chip.textContent = chipText;
      chip.addEventListener('click', () => {
        input.value = chipText;
        grow();
        chips.remove();
        send();
        (TOUCH ? log : input).focus({ preventScroll: true });
      });
      chips.appendChild(chip);
    }
    log.insertBefore(chips, writing);
  }

  function bubble(who, text, before) {
    if (who === 'you') log.querySelector('.aq-chips')?.remove();
    const el = doc.createElement('div'), sr = doc.createElement('span');
    el.className = 'aq-msg ' + (who === 'you' ? 'is-you' : 'is-us');
    sr.className = 'aq-sr'; sr.textContent = who === 'you' ? 'You: ' : 'Morgan: ';
    el.append(sr, formatMessageNodes(text, { isAssistant: who !== 'you' }));
    return put(el, before);
  }
  function line(text) {
    const last = writing.previousElementSibling;
    if (last && last.className === 'aq-line' && last.textContent === text) return;
    const el = doc.createElement('p');
    el.className = 'aq-line'; el.textContent = text;
    put(el);
  }
  const setWaiting = (on) => {
    waiting = on; writing.hidden = !on;
    sendBtn.setAttribute('aria-disabled', String(on));
    clearTimeout(replyT);
    if (on) toEnd();
  };
  const startHref = () => { const a = doc.querySelector('.header-cta[href], a[href$="/start"]'); return a ? a.getAttribute('href') : '/start'; };
  function unavailable(why) {
    const old = log.querySelector('.aq-off'); if (old) old.remove();
    const el = doc.createElement('div');
    el.className = 'aq-off';
    el.innerHTML = '<p>Chat isn\'t available right now. The office can help.</p><div class="aq-rows">'
      + (PHONE ? `<a class="aq-row" href="tel:${TEL}"><b>Call, Mon–Fri, 9–5</b><span>${TEL_SHOWN}</span></a><a class="aq-row" href="mailto:${MAIL}"><b>Email</b><span>${MAIL}</span></a>`
        : `<div class="aq-row"><b>Call, Mon–Fri, 9–5</b><span class="aq-sel">${TEL_SHOWN}</span></div><div class="aq-row"><b>Email</b><span class="aq-sel">${MAIL}</span></div>`)
      + '<a class="aq-row" data-aq-start><b>New project</b><span>Go to the Start page</span></a></div>';
    el.querySelector('[data-aq-start]').href = startHref();
    put(el);
    track('unavailable', { reason: why });
  }

  // ---------- the conversation itself ----------
  const voiceUi = (state) => {
    const on = !!state;
    voiceBar.hidden = !on; talkBtn.hidden = on || !canTalk;
    if (on) { voiceBar.setAttribute('data-mode', state); voiceBar.firstElementChild.textContent = { wait: 'Connecting…', listening: 'Listening', speaking: 'Speaking' }[state] || 'Listening'; }
  };
  // The site's own sounds (DRSound) are asked only for what they have: a missing sound must never keep the panel shut.
  // The 3D stories in the blog posts have a sound of their own (DRStorySound), with one switch: off.
  const sfx = (name, how) => { try { window.DRSound?.play?.(name, how); } catch (e) { /* no sound then */ } };
  let hushed = null;                                      // a story that was talking when a voice call began
  const hush = () => { try { const s = window.DRStorySound; window.DRSound?.hold?.('ask-voice'); if (s && s.off === false) { s.off = true; hushed = s; } } catch (e) { /* no sound then */ } };
  const unhush = () => { try { window.DRSound?.release?.('ask-voice'); if (hushed) hushed.off = false; } catch (e) { /* no sound then */ } hushed = null; };
  const canTalk = !!(window.AudioContext && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  // lets go of the session that is live or still being set up; a late one ends itself when it arrives (connect())
  function drop() {
    turn++; clearTimeout(lingerT);
    const c = conv; conv = null; onFirst = null;
    if (c) { try { Promise.resolve(c.endSession()).catch(() => {}); } catch (e) { /* already gone */ } }
    if (root) { setWaiting(false); voiceUi(null); }
    unhush();
  }
  function connect(kind) {
    if (kind === 'text' && mode === 'voice') { if (root) voiceUi(null); unhush(); }
    const mine = ++turn;
    mode = kind; sentAny = false;
    const live = () => mine === turn;
    let timer = 0;
    const timeout = new Promise((_, no) => { timer = setTimeout(() => no(new Error('timeout')), CONNECT_MS); });
    const started = loadSdk().then((E) => {
      if (!live()) throw new Error('dropped');
      const o = {
        agentId: AGENT,
        onMessage: (m) => { if (live()) heard(m); },
        onModeChange: (m) => { if (live() && mode === 'voice' && conv) voiceUi(m.mode); },
        onDisconnect: (d) => { if (live() && conv) ended(d || {}); },
      };
      if (kind === 'text') o.overrides = { conversation: { textOnly: true } };
      else o.connectionType = 'websocket';               // the agent's list of allowed sites is not matched over WebRTC, the library's own default (2026-12-11)
      return E.Conversation.startSession(o);
    });
    started.then((c) => { if (!live()) { try { Promise.resolve(c.endSession()).catch(() => {}); } catch (e) { /* gone */ } } }, () => {});
    return Promise.race([started, timeout]).then((c) => {
      clearTimeout(timer);
      if (!live()) throw new Error('dropped');
      conv = c;
      tellPage(c);
      return c;
    }, (e) => { clearTimeout(timer); if (live()) turn++; else e = new Error('dropped'); throw e; });
  }
  function heard(m) {
    const text = plain(m && m.message);
    if (!text) return;
    if (m.role === 'user' || m.source === 'user') { if (mode === 'voice') bubble('you', text); return; }   // typed words are on screen already
    if (mode === 'text' && !sentAny) {
      // the agent's own greeting: once per page, above what the visitor has just asked
      if (!greeted) { greeted = true; const mineEls = log.querySelectorAll('.is-you'); bubble('us', text, mineEls[mineEls.length - 1]); }
      if (onFirst) onFirst();
      return;
    }
    greeted = true;
    if (noteState === 'sent') noteState = 'fresh';
    setWaiting(false);
    bubble('us', text);
  }
  function ended(d) {
    const was = waiting, spoke = mode === 'voice';
    conv = null; turn++;
    setWaiting(false); voiceUi(null);
    unhush();
    // the line went down on the first question: the page note is the only unusual thing in it, so ask once more without it
    if (was && !spoke && noteState === 'sent' && lastBubble) {
      noteState = 'off'; track('retry');
      const el = lastBubble; input.value = input.value.trim() ? lastText + '\n' + input.value : lastText; el.remove(); send();
      return;
    }
    if (was || d.reason === 'error') unavailable('dropped');
    else line(spoke ? 'The call has ended. You can keep typing here.' : 'This chat has ended. Send another message to start a new one.');
  }
  // the words go back into the box, so trying again is one press
  const giveBack = (el, text) => { el.remove(); input.value = input.value.trim() ? text + '\n' + input.value : text; grow(); };

  async function send() {
    const text = input.value.trim();
    if (waiting || !text) { if (!text) input.focus({ preventScroll: true }); return; }
    if (mode === 'voice' && !conv) drop();
    const off = log.querySelector('.aq-off'); if (off) off.remove();
    const mine = bubble('you', text);
    input.value = ''; grow(); setWaiting(true);
    lastText = text; lastBubble = mine;
    let at = turn;
    try {
      if (!conv) {
        const p = connect('text'); at = turn;
        // the agent opens every conversation; its greeting is let through before the question goes out
        const first = new Promise((ok) => { onFirst = ok; });
        await p;
        track('start', { mode: 'text' });
        await Promise.race([first, new Promise((ok) => setTimeout(ok, GREET_MS))]);
        onFirst = null;
        if (at !== turn || !conv) throw new Error('dropped');
      }
      sentAny = true;
      conv.sendUserMessage(text);
      replyT = setTimeout(() => { if (at === turn && waiting) { drop(); giveBack(mine, text); unavailable('no_reply'); } }, REPLY_MS);
    } catch (e) {
      if (String(e && e.message) === 'dropped') return;   // the visitor moved on (closed, or went to voice)
      drop(); giveBack(mine, text);
      unavailable(/timeout|library/.test(String(e && e.message)) ? e.message : 'connect');
    }
  }

  async function talk() {
    if (mode === 'voice' && (conv || !voiceBar.hidden)) return;
    drop();
    mode = 'voice';
    const off = log.querySelector('.aq-off'); if (off) off.remove();
    voiceUi('wait'); voiceBar.querySelector('button').focus({ preventScroll: true });
    hush();
    const at = turn + 1;
    let mic = null;
    const letGo = () => { if (mic) mic.getTracks().forEach((t) => t.stop()); mic = null; };
    try {
      // asked for here, on the tap, so a "no" is told apart from a connection that fails
      // (held until the library has the microphone itself, so a browser does not ask twice)
      mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (turn !== at - 1) return;
      await connect('voice');
      letGo();
      voiceUi('listening'); track('start', { mode: 'voice' });
    } catch (e) {
      if (String(e && e.message) === 'dropped' || turn > at + 1) return;
      drop();
      if (e && /^(NotAllowed|NotFound|NotReadable|Security|Overconstrained)/.test(e.name || '')) line('The microphone is off for this page. You can type your question instead.');
      else unavailable('voice');
      if (!TOUCH) input.focus({ preventScroll: true });
    } finally { letGo(); }
  }
  const hangUp = () => { drop(); line('The call has ended. You can keep typing here.'); input.focus({ preventScroll: true }); };

  // ---------- build once ----------
  const grow = () => { input.style.height = ''; const h = input.scrollHeight + 3; if (h > 50) input.style.height = Math.min(120, h) + 'px'; };
  function build() {
    if (root) return;
    root = doc.createElement('div');
    root.className = 'aq'; root.hidden = true;
    root.setAttribute('data-clarity-mask', 'true');
    root.innerHTML = '<div class="aq-scrim" data-aq-close></div>'
      + '<div class="aq-panel" role="dialog" aria-modal="true" aria-labelledby="aq-title" aria-describedby="aq-notice" tabindex="-1"><span class="aq-arrow" aria-hidden="true"></span>'
      + `<div class="aq-head"><h2 class="aq-title" id="aq-title" tabindex="-1">Morgan, DuetRight assistant</h2><button class="aq-x" type="button" data-aq-close aria-label="Close">${svg('x')}</button></div>`
      + `<div class="aq-log" role="log" aria-live="polite" aria-label="Conversation" tabindex="0"><p class="aq-notice" id="aq-notice">${NOTICE}</p><p class="aq-line aq-writing" hidden>Writing…</p></div>`
      + '<div class="aq-voice" data-mode="wait" hidden><span role="status"></span><button class="aq-end" type="button" data-aq-end>End call</button></div>'
      + `<div class="aq-compose"><label class="aq-sr" for="aq-input">Your question</label><textarea class="aq-input" id="aq-input" rows="1" maxlength="1000" enterkeyhint="send" autocomplete="off" placeholder="Type your question"></textarea><button class="aq-send" type="button" data-aq-send aria-label="Send" aria-disabled="false">${svg('send')}</button></div>`
      + `<div class="aq-foot"><button class="aq-link" type="button" data-aq-note><span>Already a client? <b>Reach the team</b></span></button><button class="aq-link aq-talk" type="button" data-aq-talk>${svg('mic')}Talk instead</button></div>`
      + '</div><div class="aq-edge" aria-hidden="true"></div>';
    doc.body.appendChild(root);
    under = doc.createElement('div');
    under.className = 'aq-under'; under.hidden = true; under.setAttribute('aria-hidden', 'true');
    doc.body.insertBefore(under, root);
    panel = root.querySelector('.aq-panel'); log = root.querySelector('.aq-log'); input = root.querySelector('.aq-input');
    sendBtn = root.querySelector('.aq-send'); voiceBar = root.querySelector('.aq-voice'); talkBtn = root.querySelector('.aq-talk'); writing = root.querySelector('.aq-writing');
    talkBtn.hidden = !canTalk;

    root.addEventListener('click', (e) => {
      const t = e.target.closest('[data-aq-close], [data-aq-send], [data-aq-talk], [data-aq-end], [data-aq-note]');
      if (!t) return;
      if (t.hasAttribute('data-aq-close')) close({ gesture: e.isTrusted });
      else if (t.hasAttribute('data-aq-send')) send();
      else if (t.hasAttribute('data-aq-talk')) { track('talk'); talk(); }
      else if (t.hasAttribute('data-aq-end')) hangUp();
      else note(e.isTrusted);
    });
    // a press on Send must not take the cursor (and a phone's keyboard) away from the box
    sendBtn.addEventListener('pointerdown', (e) => { if (doc.activeElement === input) e.preventDefault(); });
    input.addEventListener('input', grow);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
    input.addEventListener('focus', () => setTimeout(fit, 350));

    // the page behind stays where it is
    const canScroll = (el, dy) => {
      for (; el && el !== root; el = el.parentElement) {
        if ((el === log || el === input) && el.scrollHeight > el.clientHeight + 1 && (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1)) return true;
      }
      return false;
    };
    root.addEventListener('wheel', (e) => { if (!e.ctrlKey && !canScroll(e.target, e.deltaY)) e.preventDefault(); }, { passive: false });
    root.addEventListener('touchmove', (e) => {
      if (e.touches.length > 1) return;
      const box = e.target === input ? input : log.contains(e.target) ? log : null;
      if (!box || box.scrollHeight <= box.clientHeight + 1) e.preventDefault();
    }, { passive: false });
  }

  // ---------- where the panel sits ----------
  const inView = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight / 2 && r.right > 0 && r.left < window.innerWidth; };
  const BARS = '.site-header, .nav_wrap';                 // the top bar of the newer pages, and of the older ones
  const pickLayout = () => (window.innerWidth <= 760 || window.innerHeight <= 500 ? 'sheet'
    : opener && shown(opener) && opener.closest(BARS) && inView(opener) ? 'pop' : opener && shown(opener) && opener.classList.contains('dr-ask-pin') ? 'corner' : 'card');
  const placePop = () => {
    const k = opener.getBoundingClientRect(), r = root.getBoundingClientRect(), w = Math.min(412, r.width - 24);
    const cx = k.left + k.width / 2 - r.left, left = Math.max(12, Math.min(cx - w / 2, r.width - w - 12));
    root.style.setProperty('--aq-x', left.toFixed(1) + 'px');
    root.style.setProperty('--aq-y', Math.round(k.bottom - r.top + 10) + 'px');
    root.style.setProperty('--aq-ax', Math.max(24, Math.min(cx - left, w - 24)).toFixed(1) + 'px');
  };
  const keysUp = () => { const vv = window.visualViewport; return !!vv && Math.abs(vv.scale - 1) < 0.01 && vv.height < window.innerHeight - 100; };
  const pageBack = () => {
    panned = false;
    if (Math.abs(window.scrollY - pageY) < 2) return;
    try { window.scrollTo({ left: window.scrollX, top: pageY, behavior: 'instant' }); } catch (e) { window.scrollTo(window.scrollX, pageY); }
  };
  const placeUnder = () => {
    const vv = window.visualViewport;
    if (!isOpen || layout !== 'sheet' || !vv || Math.abs(vv.scale - 1) > 0.01) { under.hidden = true; return; }
    under.hidden = false;
    under.style.top = '0px'; under.style.height = '0px';
    const edge = root.getBoundingClientRect().bottom, room = doc.documentElement.scrollHeight - window.scrollY - edge;
    under.style.top = Math.round(edge - under.getBoundingClientRect().top - 1) + 'px';
    under.style.height = Math.max(0, Math.min(window.innerHeight, Math.floor(room))) + 'px';
  };
  function fit() {
    if (!isOpen) return;
    const vv = window.visualViewport, atEnd = log.scrollTop + log.clientHeight > log.scrollHeight - 40;
    if (vv && Math.abs(vv.scale - 1) < 0.01) { root.style.setProperty('--aq-top', vv.offsetTop + 'px'); root.style.setProperty('--aq-h', vv.height + 'px'); }
    else { root.style.removeProperty('--aq-top'); root.style.removeProperty('--aq-h'); }
    const up = keysUp();
    root.classList.toggle('is-keys', up);
    if (up) { if (Math.abs(window.scrollY - pageY) > 2) panned = true; } else if (panned) pageBack();
    if (window.innerWidth !== lastW) { lastW = window.innerWidth; layout = pickLayout(); root.setAttribute('data-aq-layout', layout); }
    if (layout === 'pop') placePop();
    placeUnder();
    if (atEnd && log.querySelector('.aq-msg')) toEnd();
  }

  // ---------- open and close ----------
  const lock = (on) => {
    if (on) {
      inerted = [...doc.body.children].filter((el) => el !== root && el !== under && !el.inert && !/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(el.tagName));
      inerted.forEach((el) => { el.inert = true; });
    } else { inerted.forEach((el) => { el.inert = false; }); inerted = []; }
  };
  const barAsk = () => [...doc.querySelectorAll('.site-header [data-ask-open], .nav_wrap [data-ask-open], .dr-ask-pin')].find(shown) || null;
  function applyPrefill(pre) {
    input.value = plain(pre).slice(0, 1000);
    grow();
    log.querySelector('.aq-chips')?.remove();
    input.focus({ preventScroll: true });
  }
  function open(from, opts = {}) {
    const gesture = Boolean(opts?.gesture);
    const pre = plain(
      (opts && typeof opts.prefill === 'string' && opts.prefill)
      || (typeof api.pendingPrefill === 'string' && api.pendingPrefill) || ''
    );
    api.pendingPrefill = '';
    if (isOpen || busy) {
      if (pre) loadCss().then(ok => { if (ok && isOpen) applyPrefill(pre); });
      return;
    }
    busy = true;
    const from0 = from && from.nodeType === 1 ? from : null;
    place = opts?.place || (from0 ? from0.getAttribute('data-ask-place') || 'page' : 'link');
    const menu = doc.querySelector('.site-header.open .menu-btn, .nav_wrap .w-nav-button.w--open');
    if (menu) menu.click();
    opener = from0 && shown(from0) ? from0 : barAsk() || from0;
    loadCss().then((ok) => {
      busy = false;
      if (!ok) { if (typeof opts?.fallback === 'function') opts.fallback(); else if (from0 && from0.href) location.href = from0.href; return; }
      build();
      clearTimeout(hideT); clearTimeout(backT); clearTimeout(lingerT);
      if (panned) pageBack();
      pageY = window.scrollY; isOpen = true;
      lastW = window.innerWidth; layout = pickLayout();
      root.setAttribute('data-aq-layout', layout);
      root.hidden = false;
      if (gesture) sfx('slide', { allowInert: true });
      lock(true); fit();
      if (log.querySelector('.aq-msg')) toEnd();
      if (opener && opener.hasAttribute('data-ask-open')) { opener.setAttribute('role', 'button'); opener.setAttribute('aria-haspopup', 'dialog'); opener.setAttribute('aria-expanded', 'true'); }
      void root.offsetWidth;
      root.classList.add('is-open');
      if (pre) applyPrefill(pre);
      else {
        mountChips();
        // On touch screens keep the keyboard clear of the notice until the visitor starts typing.
        (TOUCH ? root.querySelector('.aq-title') : input).focus({ preventScroll: true });
      }
      loadSdk().catch(() => {});                          // ready by the time the question is typed; Send asks again if this failed
      track('open');
    });
  }
  function close(opts = {}) {
    if (!isOpen) return;
    isOpen = false;
    if (mode === 'voice') drop();                         // nobody is listened to behind a closed panel
    else if (conv || waiting) lingerT = setTimeout(drop, LINGER_MS);
    root.classList.remove('is-open', 'is-keys');
    under.hidden = true;
    lock(false);
    if (opts.gesture && !opts.silent) sfx('settle', { delayOkMs: 120 });
    hideT = setTimeout(() => { root.hidden = true; }, 320);
    if (opener && opener.hasAttribute('data-ask-open')) opener.setAttribute('aria-expanded', 'false');   // a Menu button that is only where the visitor returns to keeps its own state
    const back = [opener, barAsk(), doc.querySelector('.menu-btn, .menu-trigger, .nav_wrap .w-nav-button')].find(shown);
    if (back) back.focus({ preventScroll: true });
    else if (root.contains(doc.activeElement)) doc.activeElement.blur();
    // the phone bar steps aside while the box is typed in: when it is back, so is the focus (unless it has moved on)
    if (opener && back !== opener) {
      const from = opener; let n = 10;
      (function wait() {
        const a = doc.activeElement;
        if (isOpen || (a && a !== back && a !== doc.body)) return;
        if (shown(from)) from.focus({ preventScroll: true }); else if (n--) setTimeout(wait, 100);
      })();
    }
    opener = null;
    if (panned) { let n = 8; (function wait() { if (isOpen) return; if (keysUp() && n--) { backT = setTimeout(wait, 120); return; } pageBack(); })(); }
  }
  // "Already a client?": the returning-client panel takes over. Pressing the gold key works whether js/returning.js is
  // there yet or not (the loader in js/site.js holds the press until it is).
  function note(gesture) {
    track('note');
    close({ silent: true });
    const key = [...doc.querySelectorAll('.site-header [data-rc-open], .nav_wrap [data-rc-open]'), ...doc.querySelectorAll('[data-rc-open]')].find(shown) || doc.querySelector('[data-rc-open]');
    if (!key) return;
    // Removing inert resumes the audio context asynchronously. Give it a frame
    // before the next panel locks the page again. Never block navigation on audio.
    const deadline = performance.now() + 120;
    function handoff() {
      const state = gesture && window.DRSound?.getState?.();
      if (state?.enabled && state.contextState === 'suspended' && performance.now() < deadline) {
        setTimeout(handoff, 12);
        return;
      }
      if (window.DRRC?.fromAsk) window.DRRC.fromAsk(key, gesture);
      else if (window.DRRC?.open) window.DRRC.open(key, { gesture });
      else key.click();
    }
    handoff();
  }

  doc.addEventListener('keydown', (e) => {
    if (!isOpen) {
      const k = e.key === ' ' && e.target.closest ? e.target.closest('[data-ask-open]') : null;
      if (k) { e.preventDefault(); open(k, { gesture: e.isTrusted }); }
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close({ gesture: e.isTrusted }); return; }
    if (e.key === 'Tab') {
      const f = [...panel.querySelectorAll('a[href], button, textarea, .aq-log')].filter(shown);
      const a = doc.activeElement, inside = panel.contains(a);
      if (e.shiftKey ? (!inside || a === f[0] || a.tabIndex < 0) : (!inside || a === f[f.length - 1])) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
      return;
    }
    const step = { ArrowUp: -60, ArrowDown: 60, PageUp: -0.8, PageDown: 0.8, ' ': 0.8, Home: -1e5, End: 1e5 }[e.key];
    if (!step || e.target === input || (e.key === ' ' && /^(BUTTON|A)$/.test(e.target.tagName))) return;
    e.preventDefault();
    log.scrollTop += Math.abs(step) < 1 ? step * log.clientHeight : step;
  }, true);
  doc.addEventListener('click', (e) => {
    const k = e.target.closest ? e.target.closest('[data-ask-open]') : null;
    if (!k || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    open(k, { gesture: e.isTrusted });
  });
  window.addEventListener('resize', fit);
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', fit); window.visualViewport.addEventListener('scroll', fit); }
  window.addEventListener('scroll', () => { if (isOpen) placeUnder(); }, { passive: true });
  window.addEventListener('pagehide', drop);

  api.open = open;
  api.close = close;
  if (api.held) {
    const k = api.held, gesture = api._heldGesture === true;
    api.held = null; api.heldGesture = api._heldGesture = false;
    open(k, { gesture });
  }
})();
