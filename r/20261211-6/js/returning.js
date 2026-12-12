/* js/returning.js: the returning-client "Welcome back" panel (design "Returning client button", 2026-12-10).

   Every element marked data-rc-open opens it: the gold key in the top bar, "Returning client" in the Menu, in the
   footer and in the phone bar, and the line above Start's form. Without this file each of those is the plain link it
   is in the markup (the Client Hub sign-in), so nothing is lost if it does not load.

   What the panel is: four ways to reach the office (call, text, a quick note, the Client Hub) and the email address.
   What it is not: a look-up. The page never checks a name, a phone number or an email against anything and never says
   whether someone is a client. The visitor says so by opening it; the office matches them on its side.

   The quick note is a hand-off in this version: the gold button opens the visitor's own texting app (phones) or
   email (everything else) with the note already written, and they press send there. Nothing is posted from the page,
   so nothing here says "sent".

   What the host page's own tools may learn from it (2026-12-10): duetright.com runs Google Analytics and a session
   recorder (Microsoft Clarity) on every page. Three rules keep a client's words out of both:
   - The note is not a <form> and nothing is ever submitted. GA4 counts a submitted form as a lead there (form_submit
     is a key event); a returning client's note is not a new lead, so there is no form for it to count.
   - What the visitor wrote (name, number, note) is never put into the page outside the fields they typed it in: not
     in a link's href, not in any other attribute. The hand-off link is made, followed and dropped without being
     attached to the document, so no click listener on the page ever sees it (launch() below).
   - The panel carries data-clarity-mask, so the recorder masks every word in it, the remembered first name included.

   "Remember me" is the visitor's choice (unticked until they tick it) and lives only in this browser's localStorage,
   under 'dr-again', the key js/ui-start.js already uses: { first, name, contact }.

   Stands alone: it needs nothing from js/site.js or the 3D pages' styles, so the same file serves a plain page too.
   The small loader at the end of js/site.js brings it in when the page is idle, or at the first touch of a key. */
(() => {
  'use strict';
  const rc = (window.DRRC = window.DRRC || {});
  if (rc.open) return;                                   // already here

  const HUB = 'https://clienthub.getjobber.com/client_hubs/bb4ccb62-99d4-4d26-ba4a-7bb1e1269a16/login/new?source=share_login';
  const TEL = '+12064138156', TEL_SHOWN = '(206) 413-8156', MAIL = 'info@duetright.com';
  const STORE = 'dr-again';
  const doc = document, html = doc.documentElement;

  // ---------- which device: it picks the hand-off (a phone texts, everything else emails) and the wording ----------
  const ua = navigator.userAgent || '';
  const PHONE = /iPhone|iPod|Windows Phone/.test(ua) || (/Android/.test(ua) && /Mobile/.test(ua));
  const TABLET = !PHONE && (/iPad|Android/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1));
  const DEVICE = PHONE ? 'phone' : TABLET ? 'tablet' : 'computer';
  const VIA = PHONE ? 'text' : 'email';

  // ---------- small helpers ----------
  const ICON = {
    key: '<circle cx="8" cy="16" r="4.5"/><path d="M11.2 12.8 20 4M16.6 7.4l2.6 2.6M13.6 10.4l2 2"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    text: '<path d="M4 5h16v11H9l-5 4z"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    hub: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16.5l4.5-4.5L10 7.5M14.5 12H3.5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
  };
  const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON[name]}</svg>`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shown = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const topKey = () => [...doc.querySelectorAll('.site-header [data-rc-open], .w-nav [data-rc-open]')].find(shown) || null;   // the key in the top bar (the Menu holds one too)

  // what this browser remembers, if the visitor asked it to (never sent anywhere by this file)
  const recall = () => { try { const r = JSON.parse(localStorage.getItem(STORE) || 'null'); return r && r.first && r.contact ? r : null; } catch (e) { return null; } };
  const keep = (r) => { try { if (r) localStorage.setItem(STORE, JSON.stringify(r)); else localStorage.removeItem(STORE); return true; } catch (e) { return false; } };

  // GA4, if the page has it: one event per action, no personal data (link_location is where the key was: header, bar...)
  const track = (what) => { try { if (typeof window.gtag === 'function') window.gtag('event', 'returning_' + what, { link_location: place || 'link' }); } catch (e) { /* measuring never breaks the panel */ } };

  // ---------- the office hours line: Mon-Fri, 9-5 Pacific ----------
  // 'open' and 'closed' are plain clock facts. On a day the office may be closed (the list below) and when the clock
  // cannot be read, the line only gives the hours ('hours') and claims neither.
  const quietDay = (m, d, wd) => {
    const nth = Math.ceil(d / 7);                                    // the n-th of this weekday in the month
    return (m === 1 && (d <= 2 || (wd === 1 && nth === 3)))          // New Year; Martin Luther King Jr. Day
      || (m === 2 && wd === 1 && nth === 3)                          // Presidents' Day
      || (m === 5 && wd === 1 && d >= 25)                            // Memorial Day
      || (m === 6 && d === 19)                                       // Juneteenth
      || (m === 7 && d >= 3 && d <= 5)                               // Independence Day and the weekday it moves to
      || (m === 9 && wd === 1 && nth === 1)                          // Labor Day
      || (m === 10 && wd === 1 && nth === 2)                         // Indigenous Peoples' Day
      || (m === 11 && (d === 11 || (wd === 4 && nth === 4) || (wd === 5 && Math.ceil((d - 1) / 7) === 4 && d >= 23)))   // Veterans Day; Thanksgiving and the Friday after
      || (m === 12 && d >= 24);                                      // Christmas Eve to New Year's Eve
  };
  const office = (now) => {
    try {
      const p = {};
      new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hour12: false })
        .formatToParts(now || new Date()).forEach((x) => { p[x.type] = x.value; });
      const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), mins = (+p.hour % 24) * 60 + +p.minute;
      if (wd < 0 || !(mins >= 0)) return 'hours';
      if (quietDay(+p.month, +p.day, wd)) return 'hours';
      return wd >= 1 && wd <= 5 && mins >= 540 && mins < 1020 ? 'open' : 'closed';
    } catch (e) { return 'hours'; }
  };
  const OFFICE_LINE = { open: 'Office open now, Mon–Fri, 9–5', closed: 'Office closed now. Open Mon–Fri, 9–5.', hours: 'Office hours: Mon–Fri, 9–5' };

  // ---------- state ----------
  let root = null, panel = null, scroller = null, live = null, under = null;
  let opener = null, place = '', layout = 'sheet', view = 'home';
  let isOpen = false, busy = false, memMode = false, started = false, sent = null, inerted = [], hideT = 0, lastW = 0;
  let pageY = 0, panned = false, backT = 0;
  const draft = { name: '', contact: '', note: '', remember: false };

  // ---------- the stylesheet: asked for once, and the panel waits for it ----------
  let cssReady = null;
  const loadCss = () => {
    if (cssReady) return cssReady;
    cssReady = new Promise((resolve) => {
      const l = doc.createElement('link');
      l.rel = 'stylesheet'; l.href = 'https://duetright.github.io/3d-site/r/20261211-6/css/returning.css?v=68634fd8'; l.setAttribute('data-rc-css', '');
      l.onload = () => resolve(true);
      l.onerror = () => { cssReady = null; l.remove(); resolve(false); };
      doc.head.appendChild(l);
    });
    return cssReady;
  };

  // ---------- markup ----------
  const headHtml = (title) => `<div class="rc-head"><span class="rc-key-disc">${svg('key')}</span><div class="rc-head-t"><p class="rc-eyebrow">Returning client</p><h2 class="rc-title" id="rc-title" tabindex="-1">${title}</h2></div></div>`;
  const statusHtml = () => { const s = office(); return `<p class="rc-status" data-state="${s}">${OFFICE_LINE[s]}</p>`; };
  const sendHtml = () => `<button class="rc-send" type="button" data-rc-send>${VIA === 'text' ? 'Text it to the team' : 'Email it to the team'}</button>`;
  const fineHtml = (more) => {
    const alt = PHONE ? '<button class="rc-link" type="button" data-rc-alt="email">Email it instead</button>' : TABLET ? '<button class="rc-link" type="button" data-rc-alt="text">Text it instead</button>' : '';
    return `<p class="rc-fine">Opens your ${VIA === 'text' ? 'texting app' : 'email'} with the note written. Add photos there if you like, then press send.</p>`
      + (alt || more ? `<div class="rc-foot">${alt}${more || ''}</div>` : '');
  };
  const ERR = '<p class="rc-err" role="alert" hidden></p>';
  const nameField = (sr) => `<div class="rc-field"><label class="${sr ? 'rc-sr' : 'rc-label'}" for="rc-name">Your name</label><input class="rc-input" id="rc-name" name="name" type="text" autocomplete="name" autocapitalize="words" enterkeyhint="next" maxlength="80" placeholder="${sr ? 'Your name' : 'Jamie Lee'}"></div>`;
  const contactField = (sr) => `<div class="rc-field"><label class="${sr ? 'rc-sr' : 'rc-label'}" for="rc-contact">Phone or email</label><input class="rc-input" id="rc-contact" name="contact" type="text" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" maxlength="120" placeholder="${sr ? 'Phone or email' : '(206) 555-0142'}"${sr ? '' : ' aria-describedby="rc-contact-hint"'}>${sr ? '' : '<p class="rc-hint" id="rc-contact-hint">So the office can match you to your project.</p>'}</div>`;
  const noteField = (label, sr, rows, hint) => `<div class="rc-field"><label class="${sr ? 'rc-sr' : 'rc-label'}" for="rc-note">${label}</label><textarea class="rc-input" id="rc-note" name="note" rows="${rows}" maxlength="800" placeholder="${hint}"></textarea></div>`;
  const forgetHtml = (mem) => `<button class="rc-link" type="button" data-rc-forget>Not ${esc(mem.first)}? Forget this ${DEVICE}</button>`;

  // the first screen. Phones: four tiles (or, when this phone remembers the visitor, one field). Wider screens: three
  // rows and the note right under them.
  const homeView = (mem) => {
    const sheet = layout === 'sheet';
    const title = mem ? `Welcome back,${sheet ? '<br>' : ' '}${esc(mem.first)}.` : 'Welcome back.';
    if (sheet && !mem) {
      return `<div class="rc-view" data-rc-view="home">${headHtml(title)}
        <p class="rc-p">You're already a client, so there is no form to fill in. Pick what's easiest.</p>${statusHtml()}
        <div class="rc-tiles">
          <a class="rc-tile" href="tel:${TEL}" data-rc-act="call">${svg('phone')}<b>Call</b><span>${TEL_SHOWN}</span></a>
          <a class="rc-tile" href="sms:${TEL}" data-rc-act="text">${svg('text')}<b>Text</b><span>Same number</span></a>
          <button class="rc-tile is-main" type="button" data-rc-go="note">${svg('pen')}<b>Quick note</b><span>Three short fields</span></button>
          <a class="rc-tile" href="${HUB}" rel="noopener" data-rc-act="hub">${svg('hub')}<b>Client hub</b><span>Estimates, invoices</span></a>
        </div>
        <a class="rc-mail" href="mailto:${MAIL}" data-rc-act="email">${svg('mail')}<span>Or email ${MAIL}</span></a></div>`;
    }
    if (sheet) {
      return `<div class="rc-view" data-rc-view="home">${headHtml(title)}
        <p class="rc-p">This ${DEVICE} remembers you. Just tell us what you need.</p>
        <div class="rc-form">${noteField('What do you need?', false, 4, 'Type your note here')}${ERR}${sendHtml()}${fineHtml()}</div>
        <div class="rc-trio">
          <a class="rc-mini" href="tel:${TEL}" data-rc-act="call">${svg('phone')}Call</a>
          <a class="rc-mini" href="sms:${TEL}" data-rc-act="text">${svg('text')}Text</a>
          <a class="rc-mini" href="${HUB}" rel="noopener" data-rc-act="hub">${svg('hub')}Client hub</a>
        </div>${forgetHtml(mem)}</div>`;
    }
    return `<div class="rc-view" data-rc-view="home">${headHtml(title)}${statusHtml()}
      <div class="rc-rows">
        <a class="rc-row" href="tel:${TEL}" data-rc-act="call"><b>Call or text</b><span>${TEL_SHOWN}</span></a>
        <a class="rc-row" href="mailto:${MAIL}" data-rc-act="email"><b>Email</b><span>${MAIL}</span></a>
        <a class="rc-row" href="${HUB}" rel="noopener" data-rc-act="hub"><b>Client hub</b><span>Estimates and invoices <span aria-hidden="true">→</span></span></a>
      </div>
      <div class="rc-form">
        <p class="rc-sub">${mem ? `This ${DEVICE} remembers you. Just tell us what you need.` : 'Or send a quick note. No form, no account.'}</p>
        ${mem ? '' : `<div class="rc-pair">${nameField(true)}${contactField(true)}</div>`}
        ${noteField('What do you need?', true, 3, 'What do you need?')}${ERR}
        <div class="rc-sendrow">${mem ? '' : '<label class="rc-check"><input type="checkbox" name="remember">Remember me here</label>'}${sendHtml()}</div>
        ${fineHtml(mem ? forgetHtml(mem) : '')}
      </div></div>`;
  };

  // phones: the quick note has its own screen
  const noteView = () => `<div class="rc-view" data-rc-view="note">
      <div class="rc-notebar"><button class="rc-icon-btn" type="button" data-rc-go="home" aria-label="Back">${svg('back')}</button><h2 class="rc-title" id="rc-title" tabindex="-1">Quick note</h2><span class="rc-notebar-end" aria-hidden="true"></span></div>
      <p class="rc-lead">Tell us what you need. No project form and no account.</p>
      <div class="rc-form">${nameField(false)}${contactField(false)}
        ${noteField('What do you need?', false, 3, 'We&#39;re ready to do the upstairs bathroom next. Can someone call me?')}
        <label class="rc-check"><input type="checkbox" name="remember">Remember me on this ${DEVICE}</label>
        ${ERR}${sendHtml()}${fineHtml()}
      </div></div>`;

  // after the hand-off: the note is in the visitor's own app, not sent yet, and the screen says exactly that
  const readyView = () => {
    const t = sent.via === 'text';
    return `<div class="rc-view rc-ready" data-rc-view="ready">
      <span class="rc-ready-ico">${svg(t ? 'text' : 'mail')}</span>
      <h2 class="rc-title" id="rc-title" tabindex="-1">Your note is ready.</h2>
      <p class="rc-p is-big">It is waiting in your ${t ? 'texting app' : 'email'}. Press send there and the office has it.</p>
      ${sent.kept ? `<div class="rc-kept"><span class="rc-key-disc">${svg('key')}</span><span>This ${DEVICE} will remember you. Next time it is one field.</span></div>` : ''}
      <div class="rc-acts"><p class="rc-acts-h">Nothing opened?</p>
        <button class="rc-link" type="button" data-rc-again="url">Try again</button>
        ${t ? '<button class="rc-link" type="button" data-rc-again="mail">Email it instead</button>' : (PHONE || TABLET) ? '<button class="rc-link" type="button" data-rc-again="sms">Text it instead</button>' : ''}
        <button class="rc-link" type="button" data-rc-copy>Copy the note</button>
        <p class="rc-note-live" role="status"></p>
      </div>
      <p class="rc-p">Need us sooner? Call <a href="tel:${TEL}" data-rc-act="call">${TEL_SHOWN}</a>, <span class="rc-nw">Mon–Fri, 9–5</span>.</p>
      <button class="rc-done" type="button" data-rc-close>Done</button></div>`;
  };

  // ---------- build once ----------
  const build = () => {
    if (root) return;
    root = doc.createElement('div');
    root.className = 'rc';
    root.hidden = true;
    root.setAttribute('data-clarity-mask', 'true');        // the host page's session recorder masks every word in here
    root.innerHTML = '<div class="rc-scrim" data-rc-close></div>'
      + '<div class="rc-panel" role="dialog" aria-modal="true" aria-labelledby="rc-title" tabindex="-1">'
      + '<span class="rc-arrow" aria-hidden="true"></span><span class="rc-grab" aria-hidden="true"></span>'
      + `<button class="rc-icon-btn rc-x" type="button" data-rc-close aria-label="Close">${svg('x')}</button>`
      + '<div class="rc-scroll"></div><p class="rc-sr" role="status"></p></div>'
      + '<div class="rc-edge" aria-hidden="true"></div>';
    doc.body.appendChild(root);
    // the sheet's paper below the part of the screen the visitor can see lies on the page itself (css/returning.css says why)
    under = doc.createElement('div');
    under.className = 'rc-under';
    under.hidden = true;
    under.setAttribute('aria-hidden', 'true');
    doc.body.insertBefore(under, root);
    panel = root.querySelector('.rc-panel');
    scroller = root.querySelector('.rc-scroll');
    live = panel.querySelector('p.rc-sr');

    root.addEventListener('click', (e) => {
      const t = e.target.closest('[data-rc-close], [data-rc-go], [data-rc-act], [data-rc-forget], [data-rc-send], [data-rc-alt], [data-rc-again], [data-rc-copy]');
      if (!t) return;
      if (t.hasAttribute('data-rc-close')) close();
      else if (t.hasAttribute('data-rc-go')) { view = t.getAttribute('data-rc-go'); render(); focusTitle(); }
      else if (t.hasAttribute('data-rc-act')) track(t.getAttribute('data-rc-act'));          // a real link: the browser does the rest
      else if (t.hasAttribute('data-rc-forget')) {
        keep(null); draft.name = ''; draft.contact = ''; draft.remember = false;
        view = 'home'; render(); focusTitle(); live.textContent = `This ${DEVICE} no longer remembers you.`;
      }
      else if (t.hasAttribute('data-rc-send')) handOff(t.closest('.rc-form'), VIA);
      else if (t.hasAttribute('data-rc-alt')) handOff(t.closest('.rc-form'), t.getAttribute('data-rc-alt'));
      else if (t.hasAttribute('data-rc-again')) { if (sent) launch(sent[t.getAttribute('data-rc-again')]); }
      else if (t.hasAttribute('data-rc-copy')) copyNote();
    });
    const typed = (e) => {
      const el = e.target;
      if (!el.name || !(el.name in draft)) return;
      draft[el.name] = el.type === 'checkbox' ? el.checked : el.value;
      if (el.getAttribute('aria-invalid') === 'true' && String(el.value).trim()) {
        el.removeAttribute('aria-invalid');
        const box = el.closest('.rc-form'), err = box && box.querySelector('.rc-err');
        if (err && err.getAttribute('data-for') === el.name) { err.hidden = true; err.textContent = ''; }
      }
      if (!started && el.type !== 'checkbox') { started = true; track('note_start'); }
    };
    root.addEventListener('input', typed);
    root.addEventListener('change', typed);
    // Return in a one-line field goes on to the next field (its key says "next"); only the gold button hands the note
    // off, and Return on the tick box, which stands for the button as it does in any form (this one is not a <form>)
    root.addEventListener('keydown', (e) => {
      const el = e.target;
      if (e.key !== 'Enter' || e.isComposing || el.tagName !== 'INPUT') return;
      if (el.type === 'checkbox') { e.preventDefault(); handOff(el.closest('.rc-form'), VIA); return; }
      if (!typable(el)) return;
      e.preventDefault();
      const all = fields(), next = all[all.indexOf(el) + 1];
      if (next) next.focus();
    });
    // a field under the phone's keyboard is brought back into view once the keyboard has settled
    root.addEventListener('focusin', (e) => {
      if (!typable(e.target)) return;
      if (!typable(e.relatedTarget)) goingBack = false;                                       // a tap on a field is not a step back
      setTimeout(fit, 350);
    });
    // and the sheet is lined up for the field the cursor is moving to before it gets there (settle() says why)
    root.addEventListener('focusout', (e) => {
      const to = e.relatedTarget;
      if (!isOpen || !typable(to)) return;
      goingBack = typable(e.target) && !!(e.target.compareDocumentPosition(to) & 2);        // 2: the new field comes before the old one
      settle(to);
    });
    // once the sheet's own content has moved, the handle steps aside and the pinned title row gets its hairline
    scroller.addEventListener('scroll', () => { panel.classList.toggle('is-scrolled', scroller.scrollTop > 1); }, { passive: true });

    // the page behind stays where it is: wheel and finger moves that the panel itself cannot use are swallowed
    const canScroll = (el, dy) => {
      for (; el && el !== root; el = el.parentElement) {
        if ((el === scroller || el.tagName === 'TEXTAREA') && el.scrollHeight > el.clientHeight + 1 && (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1)) return true;
      }
      return false;
    };
    root.addEventListener('wheel', (e) => { if (!e.ctrlKey && !canScroll(e.target, e.deltaY)) e.preventDefault(); }, { passive: false });
    root.addEventListener('touchmove', (e) => {
      if (e.touches.length > 1) return;                                                    // a pinch is the visitor's zoom
      const inText = e.target.tagName === 'TEXTAREA' && e.target.scrollHeight > e.target.clientHeight + 1;
      if (!inText && (!scroller.contains(e.target) || scroller.scrollHeight <= scroller.clientHeight + 1)) e.preventDefault();
    }, { passive: false });
  };

  // ---------- which layout, and where the card hangs ----------
  const inView = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight / 2 && r.right > 0 && r.left < window.innerWidth; };
  const pickLayout = () => (window.innerWidth <= 760 || window.innerHeight <= 500 ? 'sheet'
    : opener && opener.closest('.site-header, .w-nav') && shown(opener) && inView(opener) ? 'pop' : 'card');
  const placePop = () => {
    const k = opener.getBoundingClientRect(), r = root.getBoundingClientRect(), w = Math.min(404, r.width - 24);
    const cx = k.left + k.width / 2 - r.left, left = Math.max(12, Math.min(cx - w / 2, r.width - w - 12));
    root.style.setProperty('--rc-x', left.toFixed(1) + 'px');
    root.style.setProperty('--rc-y', Math.round(k.bottom - r.top + 10) + 'px');
    root.style.setProperty('--rc-ax', Math.max(24, Math.min(cx - left, w - 24)).toFixed(1) + 'px');
  };
  // The field being typed in stays in view, and so do the fields before and after it. The arrows on an iPhone's
  // keyboard only move to a field whose middle point shows inside the scrolling panel: a field under the keyboard is
  // fine, one cut off by the panel's edge is not. Each arrow is switched on or off once, when a field gets the cursor,
  // after the last field's focusout and before the new field's focus; scrolling later does not wake it up (Simulator,
  // iOS 27.2, 2026-12-10). So the panel is lined up inside focusout, and again whenever the keyboard has moved. The
  // panel moves as little as it can: what already fits stays where it is.
  // On a phone the quick note's title row is pinned over the top of the panel (css/returning.css) and a field under it is
  // a covered field, so everything is kept below that row. Where the room is too small for both neighbours, the one the
  // cursor is travelling towards wins; the wishes further down the list give way first.
  const typable = (el) => !!el && /^(INPUT|TEXTAREA)$/.test(el.tagName) && el.type !== 'checkbox' && scroller.contains(el);
  const fields = () => [...scroller.querySelectorAll('input.rc-input, textarea.rc-input')];
  let goingBack = false;
  const settle = (el) => {
    const H = scroller.clientHeight, max = scroller.scrollHeight - H;
    if (max < 1) return;
    const box = scroller.getBoundingClientRect(), y0 = scroller.scrollTop - box.top;
    const span = (n) => { const r = n.getBoundingClientRect(); return [r.top + y0, r.bottom + y0]; };
    const bar = scroller.querySelector('.rc-notebar');
    const head = bar && getComputedStyle(bar).position === 'sticky' ? bar.getBoundingClientRect().bottom - box.top : 0;   // what the pinned title row covers
    let lo = 0, hi = max;
    const narrow = (a, b) => { const l = Math.max(lo, a), h = Math.min(hi, b); if (l > h) return false; lo = l; hi = h; return true; };
    const middle = (n) => { if (!n) return; const [t, b] = span(n), c = (t + b) / 2; narrow(c + 8 - H, c - 8 - head); };
    const [top, bottom] = span(el);
    if (!narrow(bottom + 6 - H, top - 6 - head)) lo = hi = Math.max(0, Math.min(max, top - 10 - head));   // the field itself, focus ring and all (taller than the room: its top)
    const all = fields(), i = all.indexOf(el);
    (goingBack ? [all[i - 1], all[i + 1]] : [all[i + 1], all[i - 1]]).forEach(middle);         // the middles of its neighbours
    narrow(bottom + 14 - H, top - 10 - head) || narrow(bottom + 12 - H, max);                  // a little air around it, or at least its whole focus ring above the panel's bottom edge
    const block = el.closest('.rc-field');                                                     // its label and its hint
    if (block) { const [t, b] = span(block); narrow(b + 8 - H, t - 6 - head); }
    if (!head) narrow(0, top - 58);                                                            // no title row: clear of the close button
    const y = Math.max(lo, Math.min(hi, scroller.scrollTop));
    if (Math.abs(y - scroller.scrollTop) > 0.5) scroller.scrollTop = y;
  };
  // A phone's keyboard slides the page behind the panel along to show the field being typed in. Once the keys are
  // gone the page goes back to where the visitor left it. (On iOS 27 the keys in the top bar also stopped answering
  // taps until the page had moved again; Simulator, 2026-12-10.)
  const keysUp = () => { const vv = window.visualViewport; return !!vv && Math.abs(vv.scale - 1) < 0.01 && vv.height < window.innerHeight - 100; };
  const pageBack = () => {
    panned = false;
    if (Math.abs(window.scrollY - pageY) < 2) return;
    try { window.scrollTo({ left: window.scrollX, top: pageY, behavior: 'instant' }); } catch (e) { window.scrollTo(window.scrollX, pageY); }
  };
  // The strip of paper under the sheet (css/returning.css says why it lies on the page). It starts at the sheet's
  // lower edge and stops at the end of the page.
  const placeUnder = () => {
    const vv = window.visualViewport;
    if (!isOpen || layout !== 'sheet' || !vv || Math.abs(vv.scale - 1) > 0.01) { under.hidden = true; return; }
    under.hidden = false;
    under.style.top = '0px'; under.style.height = '0px';
    const edge = root.getBoundingClientRect().bottom;
    const room = doc.documentElement.scrollHeight - window.scrollY - edge;
    under.style.top = Math.round(edge - under.getBoundingClientRect().top - 1) + 'px';
    under.style.height = Math.max(0, Math.min(window.innerHeight, Math.floor(room))) + 'px';
  };
  // follows the part of the screen the visitor can see (a phone's keyboard takes the lower half), and a turned phone
  // or a resized window gets the layout that fits it, with what was typed kept
  function fit() {
    if (!isOpen) return;
    const vv = window.visualViewport;
    if (vv && Math.abs(vv.scale - 1) < 0.01) { root.style.setProperty('--rc-top', vv.offsetTop + 'px'); root.style.setProperty('--rc-h', vv.height + 'px'); }
    else { root.style.removeProperty('--rc-top'); root.style.removeProperty('--rc-h'); }
    if (keysUp()) { if (Math.abs(window.scrollY - pageY) > 2) panned = true; } else if (panned) pageBack();
    if (window.innerWidth !== lastW) {
      lastW = window.innerWidth;
      const next = pickLayout();
      if (next !== layout) {
        const a = doc.activeElement, name = a && scroller.contains(a) ? a.getAttribute('name') : null;
        layout = next; render();
        const again = name && scroller.querySelector(`[name="${name}"]`);
        if (again) again.focus({ preventScroll: true }); else focusTitle();
      }
    }
    if (layout === 'pop') placePop();
    placeUnder();
    const a = doc.activeElement;
    if (typable(a)) settle(a);
  }

  function render() {
    const mem = recall();
    memMode = !!mem;
    if (layout !== 'sheet' && view === 'note') view = 'home';        // wider screens have the note on the first screen
    root.setAttribute('data-rc-layout', layout);
    root.setAttribute('data-rc-view', view);
    scroller.innerHTML = view === 'ready' && sent ? readyView() : view === 'note' ? noteView() : homeView(mem);
    scroller.scrollTop = 0;
    panel.classList.remove('is-scrolled');
    live.textContent = '';
    // what was typed before comes back (a turned phone or a resized window redraws the panel)
    scroller.querySelectorAll('input[name], textarea[name]').forEach((el) => { if (el.type === 'checkbox') el.checked = !!draft[el.name]; else el.value = draft[el.name] || ''; });
    if (layout === 'pop') placePop();
  }
  const focusTitle = () => { const t = scroller.querySelector('#rc-title'); if (t) t.focus({ preventScroll: true }); };

  // ---------- the hand-off ----------
  // The words go to the visitor's own texting app or email, addressed to the office. The first line tells the reader
  // three things at once: a returning client, who, and what they need (so it is not read as a cold lead).
  const compose = (note) => {
    const mem = memMode ? recall() : null;
    const name = (mem ? mem.name || mem.first : draft.name).trim(), contact = (mem ? mem.contact : draft.contact).trim();
    const text = `Returning client ${name}: ${note}\nReach me at ${contact}`;
    const body = `${note}\n\n${name}\n${contact}\n\nSent from the Returning client button on duetright.com`;
    return {
      text,
      sms: `sms:${TEL}?&body=${encodeURIComponent(text)}`,
      mail: `mailto:${MAIL}?subject=${encodeURIComponent('Returning client: ' + name)}&body=${encodeURIComponent(body).replace(/%0A/g, '%0D%0A')}`,
    };
  };
  const NEED = [['name', 'Add your name, so the office knows who is writing.'], ['contact', 'Add a phone number or an email, so the office can match you to your project.'], ['note', 'Tell us what you need first.']];
  // The visitor's own app opens here. The link is made, followed and dropped without ever being put in the page, so
  // what it carries (a name, a number, the note) is in no attribute and in no click that a script on the host page
  // can read: its analytics and its session recorder learn that a button was pressed, and none of the words.
  const launch = (uri) => { if (!uri) return; const a = doc.createElement('a'); a.href = uri; a.click(); };
  function handOff(form, via) {
    if (!form) return;
    if (memMode && !recall()) {
      if (layout === 'sheet') view = 'note';
      render();
      const el = scroller.querySelector('#rc-name');
      if (el) el.focus();
      return;
    }
    let bad = null;
    NEED.forEach(([n, msg]) => {
      const el = form.querySelector(`[name="${n}"]`);
      if (!el) return;
      const empty = !el.value.trim();
      if (empty) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
      if (empty && !bad) bad = [el, msg];
    });
    const err = form.querySelector('.rc-err');
    if (bad) { err.textContent = bad[1]; err.setAttribute('data-for', bad[0].name); err.hidden = false; bad[0].focus(); return; }
    err.hidden = true; err.textContent = '';
    let kept = false;
    const rem = form.querySelector('[name="remember"]');
    if (rem && rem.checked) {
      const name = draft.name.trim();
      kept = keep({ first: name.split(/\s+/)[0].slice(0, 24), name, contact: draft.contact.trim() });
    }
    const c = compose(draft.note.trim());
    sent = { via, url: via === 'text' ? c.sms : c.mail, sms: c.sms, mail: c.mail, text: c.text, kept };
    track('note_' + via);
    launch(sent.url);
    view = 'ready'; render(); focusTitle();
  }
  function copyNote() {
    const said = (ok) => { const el = scroller.querySelector('.rc-note-live'); if (el) el.textContent = ok ? 'Copied. Paste it into a text or an email to us.' : 'Copying is blocked here. You can call or email us instead.'; };
    const old = () => {
      const t = doc.createElement('textarea');
      t.value = sent.text; t.setAttribute('readonly', ''); t.className = 'rc-sr';
      root.appendChild(t); t.select();
      let ok = false;
      try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
      t.remove(); said(ok);
    };
    if (!sent) return;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(sent.text).then(() => said(true), old);
    else old();
  }

  // ---------- open and close ----------
  // While the panel is open the rest of the page is inert: no focus, no clicks, nothing read out behind it.
  const lock = (on) => {
    if (on) {
      inerted = [...doc.body.children].filter((el) => el !== root && el !== under && !el.inert && !/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(el.tagName));
      inerted.forEach((el) => { el.inert = true; });
    } else { inerted.forEach((el) => { el.inert = false; }); inerted = []; }
  };
  const dress = (k) => { if (k.getAttribute('role') === 'button') return; k.setAttribute('role', 'button'); k.setAttribute('aria-haspopup', 'dialog'); k.setAttribute('aria-expanded', 'false'); };

  function open(from) {
    if (isOpen || busy) return;
    busy = true;
    const from0 = from && from.nodeType === 1 ? from : null;
    place = from0 ? from0.getAttribute('data-rc-place') || 'page' : 'link';
    const menu = doc.querySelector('.site-header.open .menu-btn, .w-nav-button.w--open');
    if (menu) menu.click();                                          // the open Menu closes first
    // the panel belongs to what opened it. A key in the Menu is gone once the Menu has closed, and a link to
    // #returning has no key at all: both use the key in the top bar
    opener = from0 && shown(from0) ? from0 : topKey() || from0;
    loadCss().then((ok) => {
      busy = false;
      if (!ok) { if (opener && opener.href) location.href = opener.href; return; }    // no styles: the key stays the link it is
      build();
      clearTimeout(hideT); clearTimeout(backT);
      if (panned) pageBack();                                        // the last close was still waiting for the keyboard to go
      pageY = window.scrollY;
      isOpen = true; view = 'home'; sent = null; started = false;
      lastW = window.innerWidth; layout = pickLayout();
      root.hidden = false;
      render(); lock(true); fit();
      if (opener) { dress(opener); opener.setAttribute('aria-expanded', 'true'); }
      void root.offsetWidth;                                         // the first frame is the closed state, so the panel slides in
      root.classList.add('is-open');
      focusTitle();
      track('open');
    });
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    root.classList.remove('is-open');
    under.hidden = true;
    lock(false);
    if (sent) { draft.note = ''; sent = null; }                      // a handed-off note is not offered again
    hideT = setTimeout(() => { root.hidden = true; scroller.innerHTML = ''; }, 320);
    if (opener) opener.setAttribute('aria-expanded', 'false');
    if (/^#(returning|again)$/.test(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* the address keeps its #returning */ } }
    const back = [opener, topKey(), doc.querySelector('.menu-btn'), ...doc.querySelectorAll('[data-rc-open]')].find(shown);
    if (back) back.focus({ preventScroll: true });
    opener = null;
    // the keyboard may still be on its way down: the page behind goes back once the keys are gone
    if (panned) { let n = 8; (function wait() { if (isOpen) return; if (keysUp() && n--) { backT = setTimeout(wait, 120); return; } pageBack(); })(); }
  }

  doc.addEventListener('keydown', (e) => {
    if (!isOpen) {
      // a key is a link dressed as a button, so Space opens it too
      const k = e.key === ' ' && e.target.closest ? e.target.closest('[data-rc-open]') : null;
      if (k) { e.preventDefault(); open(k); }
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'Tab') {
      const f = [...panel.querySelectorAll('a[href], button:not([disabled]), input, textarea')].filter(shown);
      if (!f.length) return;
      const a = doc.activeElement, inside = panel.contains(a);
      if (e.shiftKey ? (!inside || a === f[0]) : (!inside || a === f[f.length - 1])) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
      return;
    }
    // the page behind does not scroll from the keyboard either; the panel takes the keys it can use
    const step = { ArrowUp: -60, ArrowDown: 60, PageUp: -0.8, PageDown: 0.8, ' ': 0.8, Home: -1e5, End: 1e5 }[e.key];
    if (!step || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || (e.key === ' ' && /^(BUTTON|A)$/.test(e.target.tagName))) return;
    e.preventDefault();
    scroller.scrollTop += Math.abs(step) < 1 ? step * scroller.clientHeight : step;
  }, true);

  doc.addEventListener('click', (e) => {
    const k = e.target.closest ? e.target.closest('[data-rc-open]') : null;
    if (!k || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    open(k);
  });
  window.addEventListener('resize', fit);
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', fit); window.visualViewport.addEventListener('scroll', fit); }
  window.addEventListener('scroll', () => { if (isOpen) placeUnder(); }, { passive: true });

  // a link or a QR code can open the panel: any page with #returning (and #again on the public site)
  const asked = () => location.hash === '#returning' || (location.hash === '#again' && html.classList.contains('public'));
  window.addEventListener('hashchange', () => { if (asked()) open(null); });

  doc.querySelectorAll('[data-rc-open]').forEach(dress);
  rc.open = open;
  rc.close = close;
  rc.office = office;                                     // for the checks: the hours line for any moment
  const held = rc.held;
  rc.held = null;
  if (held) open(held); else if (asked()) open(null);
})();
