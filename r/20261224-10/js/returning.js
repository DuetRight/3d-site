/* js/returning.js: the returning-client "Welcome back" panel (design "Returning client button", 2026-12-10; since
   2026-12-11 the note sends from the page itself; since 2026-12-24 through one form for the whole site).

   Every element marked data-rc-open opens it: the gold key in the top bar, "Returning client" in the Menu, in the
   footer and in the phone bar, and the line above Start's form. Without this file each of those is the plain link it
   is in the markup (the Client Hub sign-in), so nothing is lost if it does not load.

   What the panel is: a short note that goes to the office from the page itself, and the other ways to reach the office
   (call, text, email, the Client Hub). A phone gets call and text links. A computer or a tablet gets the number and the
   email address with a Copy button, so nothing on it tries to open another program (Angelo, 2026-12-11).
   What it is not: a look-up. The page never checks a name, a phone number or an email against anything and never says
   whether someone is a client. The visitor says so by opening it; the office matches them on its side.

   How the note travels. The site has ONE Webflow form for it, named "Returning client note", on one small page of its
   own (NOTE_PAGE below). A form on a published page is what Webflow takes notes for: they land in the site's form
   submissions, and Webflow mails each one to the office, as it does the Contact page's (Site settings, Forms). Every
   page uses that same form, so no page has to carry a Form Block and a new page needs nothing:
   - The first time the panel is wanted, this file reads NOTE_PAGE (a plain page read, same site) and takes three things
     from the form in it: the page id, the form's element id and the spam check's site key. While that page is not
     published there is nothing to read, and the panel offers the other ways only. So the note is switched on and off
     by publishing that one page or putting it in Draft, with no change to any code. (NOTE_PAGE itself, like any page
     that carries a form of that name, needs no read: the three things are in its own markup.)
   - The panel then shows the spam check itself (Cloudflare Turnstile, with the site's own key, asked for only now, so
     no page pays for it up front) and at Send posts the note to Webflow's form address exactly as Webflow's own form
     code would: the form's name and ids, the site's domain, the page it was sent from, and the fields Type ("Returning
     client"), Name, Phone or email and Note, with the spam check's answer (post() below). A note reaches the office
     marked twice as a returning client's.
   - The Form Block on NOTE_PAGE is never shown and never submitted there (that page's styles hide it). It only has to
     be on a published page, with fields of those four names.
   The visitor types in the panel's own fields, and "Sent" shows only once Webflow's server has answered that it has
   the note; anything else says it did not go through and keeps the note. (From 2026-12-11 to 2026-12-24 the design
   was a Form Block on every page, moved into the panel and sent by Webflow's own form code. It never went live.)

   What the host page's own tools may learn from it. duetright.com runs Google Analytics and a session recorder
   (Microsoft Clarity) on every page, and the site's own form counter (web_form_success, Webflow footer code) reports to
   both and to Ahrefs. Four rules keep a returning client's note from being counted as a new lead, and their words out:
   - GA4 counts a submitted form as a lead (form_submit is a key event in this property), and its Enhanced Measurement
     counts form_start when a field of a form is first used. The fields a person types in belong to no form, and the
     note goes without a submit event (it is posted from here), so GA4 has no form to count.
   - web_form_success counts a Webflow form as sent once its "done" block shows. The panel has no such block, and the
     Form Block on NOTE_PAGE is never submitted, so a note is never counted there.
   - The visitor's words never go into the page's markup: they are read from the panel's fields as the note is sent.
   - The panel carries data-clarity-mask, so the recorder masks every word in it, the remembered first name included.

   "Remember me" is the visitor's choice (unticked until they tick it) and lives only in this browser's localStorage,
   under 'dr-again', the key js/ui-start.js already uses: { first, name, contact }. It is kept once the note is sent.

   Stands alone: it needs nothing from js/site.js or the 3D pages' styles, so the same file serves the plain pages too
   (the ones on Webflow's own menu; since 2026-12-12 the gold key is there as well, see nav-key.html).

   Who brings it in. Since 2026-12-24 one small loader does, for every page of the site: js/returning-first.js, which
   Webflow serves in the head of each page (a registered site script). It asks for this file at the first touch of a
   key, on a link to #returning, and on the 3D pages once the page has gone quiet. It also sets DRRC.open before any
   page's own code runs, which makes the two older loaders stand down (the one at the end of an older js/site.js and
   the one in the menu's embed both leave the panel alone once DRRC.open is there), so every page gets this version
   whatever its own block asks for, and the pages whose block has a key but no loader get the panel too. */
(() => {
  'use strict';
  const rc = (window.DRRC = window.DRRC || {});
  if (rc.open && !rc.first) return;                      // already here (rc.first: only the small loader is, so far)
  const SELF = document.currentScript && document.currentScript.src;      // this file's own address: its stylesheet lies next to it
  const BASE = (rc.base || SELF || 'https://duetright.github.io/3d-site/r/20261224-10/js/returning.js').replace(/\/js\/[^/]+(?:\?.*)?$/, '/');

  const HUB = 'https://clienthub.getjobber.com/client_hubs/bb4ccb62-99d4-4d26-ba4a-7bb1e1269a16/login/new?source=share_login';
  const TEL = '+12064138156', TEL_SHOWN = '(206) 413-8156', MAIL = 'info@duetright.com';
  const STORE = 'dr-again';
  const FORM_NAME = 'Returning client note';            // the name the office sees on each note (Webflow form submissions)
  const NOTE_PAGE = rc.notePage || '/returning-client-note';   // the one page that holds the site's form of that name
  const TURNSTILE = 'https://challenges.cloudflare.com/turnstile/v0/api.js';   // Cloudflare's spam check, the address Webflow's own form code asks for
  const doc = document, html = doc.documentElement;

  // ---------- which device: a phone calls and texts from a link; everything else gets the number to copy ----------
  const ua = navigator.userAgent || '';
  const PHONE = /iPhone|iPod|Windows Phone/.test(ua) || (/Android/.test(ua) && /Mobile/.test(ua));
  const TABLET = !PHONE && (/iPad|Android/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1));
  const DEVICE = PHONE ? 'phone' : TABLET ? 'tablet' : 'computer';

  // ---------- small helpers ----------
  const ICON = {
    key: '<circle cx="8" cy="16" r="4.5"/><path d="M11.2 12.8 20 4M16.6 7.4l2.6 2.6M13.6 10.4l2 2"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    text: '<path d="M4 5h16v11H9l-5 4z"/>',
    hub: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16.5l4.5-4.5L10 7.5M14.5 12H3.5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  };
  const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON[name]}</svg>`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shown = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const topKey = () => [...doc.querySelectorAll('.site-header [data-rc-open], .w-nav [data-rc-open], [data-rc-pin]')].find((k) => shown(k) && (!k.closest('.w-nav') || inView(k))) || null;   // the key in the top bar (the Menu holds one too), or the one that stays when a plain page's bar has scrolled away

  // what this browser remembers, if the visitor asked it to (never sent anywhere by this file)
  const recall = () => { try { const r = JSON.parse(localStorage.getItem(STORE) || 'null'); return r && r.first && r.contact ? r : null; } catch (e) { return null; } };
  const keep = (r) => { try { if (r) localStorage.setItem(STORE, JSON.stringify(r)); else localStorage.removeItem(STORE); return true; } catch (e) { return false; } };

  // GA4, if the page has it: one event per action, no personal data (link_location is where the key was: header, bar...)
  const track = (what, more) => { try { if (typeof window.gtag === 'function') window.gtag('event', 'returning_' + what, Object.assign({ link_location: place || 'link' }, more)); } catch (e) { /* measuring never breaks the panel */ } };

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
  let top = null, box = null, other = null, sentBox = null;        // the panel's parts: head, the note, the other ways, "Thanks"
  let opener = null, place = '', layout = 'sheet', view = 'home';
  let isOpen = false, busy = false, handing = false, memMode = false, started = false, inerted = [], hideT = 0, lastW = 0;
  let pageY = 0, panned = false, backT = 0;
  let wf = null, sending = '', waitT = 0, guardT = 0, thanks = null;   // the spam check's holder with what the site's form says of itself, and where a Send stands
  let noteWay = null, builtFor = null, sendNo = 0;                    // how a note can go from this page, what the panel was built for, and which Send is the latest
  const draft = { name: '', contact: '', note: '', remember: false };

  // ---------- the stylesheet: asked for once, and the panel waits for it ----------
  let cssReady = null;
  const loadCss = () => {
    if (cssReady) return cssReady;
    cssReady = new Promise((resolve) => {
      const l = doc.createElement('link');
      l.rel = 'stylesheet'; l.href = BASE + 'css/returning.css?v=d9ec0012'; l.setAttribute('data-rc-css', '');
      l.onload = () => resolve(true);
      l.onerror = () => { cssReady = null; l.remove(); resolve(false); };
      doc.head.appendChild(l);
    });
    return cssReady;
  };

  // ---------- markup ----------
  const headHtml = (title, eyebrow, icon) => `<div class="rc-head"><span class="rc-key-disc${icon === 'check' ? ' is-done' : ''}">${svg(icon || 'key')}</span><div class="rc-head-t"><p class="rc-eyebrow">${eyebrow || 'Returning client'}</p><h2 class="rc-title" id="rc-title" tabindex="-1">${title}</h2></div></div>`;
  const statusHtml = () => { const s = office(); return `<p class="rc-status" data-state="${s}">${OFFICE_LINE[s]}</p>`; };
  const SEND = 'Send my note', FINE = 'Goes straight to our office.';

  // the top: who the panel greets, or the thanks once a note has gone
  const topHtml = (mem) => {
    if (view === 'sent') return headHtml(thanks && thanks.first ? `Thanks, ${esc(thanks.first)}.` : 'Thanks.', 'Note sent', 'check');
    const title = mem ? `Welcome back,${layout === 'sheet' ? '<br>' : ' '}${esc(mem.first)}.` : 'Welcome back.';
    const intro = !box ? 'Call, text or email us, whatever is easiest.'
      : mem ? `This ${DEVICE} remembers you. Just tell us what you need.` : 'Tell us what you need. No project form and no account.';
    return `${headHtml(title)}<p class="rc-p">${intro}</p>${statusHtml()}`;
  };

  // the note: the panel's own fields (they belong to no form), then the holder of the spam check's box (own() puts it
  // in before the error line), then Send. Built once, so what was typed stays through a turned phone or a resized
  // window, and the spam check is never taken out of the page again.
  const noteHtml = () => `<div class="rc-form">
      <div class="rc-pair">
        <div class="rc-field"><label class="rc-label" for="rc-name">Your name</label><input class="rc-input" id="rc-name" name="name" type="text" autocomplete="name" autocapitalize="words" enterkeyhint="next" maxlength="80"></div>
        <div class="rc-field"><label class="rc-label" for="rc-contact">Phone or email</label><input class="rc-input" id="rc-contact" name="contact" type="text" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" maxlength="120" aria-describedby="rc-contact-hint"><p class="rc-hint" id="rc-contact-hint">So the office can match you to your project.</p></div>
      </div>
      <div class="rc-field"><label class="rc-label" for="rc-note">What do you need?</label><textarea class="rc-input" id="rc-note" name="note" rows="3" maxlength="2000"></textarea></div>
      <p class="rc-err" role="alert" hidden></p>
      <div class="rc-sendrow"><label class="rc-check"><input type="checkbox" name="remember"><span class="rc-check-t"></span></label><button class="rc-send" type="button" data-rc-send>${SEND}</button></div>
      <p class="rc-fine" aria-live="polite">${FINE}</p>
      <button class="rc-link rc-forget" type="button" data-rc-forget hidden></button>
    </div>`;

  // the other ways to reach the office: links on a phone; the number and the address to copy anywhere else
  const otherHtml = () => (PHONE
    ? `<div class="rc-trio">
        <a class="rc-mini" href="tel:${TEL}" data-rc-act="call">${svg('phone')}Call</a>
        <a class="rc-mini" href="sms:${TEL}" data-rc-act="text">${svg('text')}Text</a>
        <a class="rc-mini" href="${HUB}" rel="noopener" data-rc-act="hub">${svg('hub')}Client hub</a>
      </div>
      <a class="rc-mail" href="mailto:${MAIL}" data-rc-act="email">${svg('mail')}<span>Or email ${MAIL}</span></a>`
    : `<div class="rc-rows">
        <div class="rc-row"><b>Call or text</b><span class="rc-val">${TEL_SHOWN}</span><button class="rc-copy" type="button" data-rc-copy="tel" aria-label="Copy the phone number">Copy</button></div>
        <div class="rc-row"><b>Email</b><span class="rc-val">${MAIL}</span><button class="rc-copy" type="button" data-rc-copy="mail" aria-label="Copy the email address">Copy</button></div>
        <a class="rc-row" href="${HUB}" rel="noopener" data-rc-act="hub"><b>Client hub</b><span>Estimates and invoices <span aria-hidden="true">→</span></span></a>
      </div>`);

  // after Send, once Webflow's server has the note
  const sentHtml = () => `<p class="rc-p is-big">Your note is with the office. We'll get back to you.</p>
      ${thanks.kept ? `<div class="rc-kept"><span class="rc-key-disc">${svg('key')}</span><span>This ${DEVICE} will remember you. Next time it is one field.</span></div>` : ''}
      <p class="rc-p">Need us sooner? Call ${PHONE ? `<a href="tel:${TEL}" data-rc-act="call">${TEL_SHOWN}</a>` : `<span class="rc-nw">${TEL_SHOWN}</span>`}, <span class="rc-nw">Mon–Fri, 9–5</span>.</p>
      <button class="rc-done" type="button" data-rc-close>Done</button>`;

  // ---------- what carries the note (see the top of this file) ----------
  // The site's form as a page's markup shows it: found by its name and by nothing else, since other pages have forms
  // of their own (Contact, the newsletter, the Style Quiz), which must be left alone. What it says of itself: the
  // site, the form's page and element ids, and the spam check's site key ('' if the form has the check switched off).
  const formIn = (where, site) => {
    const f = where.querySelector(`form[data-name="${FORM_NAME}"][data-wf-page-id][data-wf-element-id]`);
    return f ? { site, page: f.getAttribute('data-wf-page-id'), el: f.getAttribute('data-wf-element-id'), key: f.hasAttribute('data-wf-no-turnstile') ? '' : f.getAttribute('data-turnstile-sitekey') || '' } : null;
  };
  // How a note can go from this page: what the site's form says of itself, read from this page if it carries the form
  // and from NOTE_PAGE otherwise, or null (no form to be had: the other ways only). Asked once. Only a try that got no
  // answer (the network, a server error, 6 s) is made again at the next open.
  const findNote = () => {
    if (noteWay) return noteWay;
    const site = html.getAttribute('data-wf-site');
    if (!site || typeof fetch !== 'function') return (noteWay = Promise.resolve(null));
    const here = formIn(doc, site);
    if (here || typeof DOMParser !== 'function') return (noteWay = Promise.resolve(here));
    const stop = typeof AbortController === 'function' ? new AbortController() : null;
    const t = setTimeout(() => { if (stop) stop.abort(); }, 6000);
    const mine = (noteWay = fetch(NOTE_PAGE, { credentials: 'same-origin', signal: stop ? stop.signal : undefined })
      .then((r) => { if (r.status >= 500) throw new Error('later'); return r.ok ? r.text() : ''; })
      .then((text) => (text ? formIn(new DOMParser().parseFromString(text, 'text/html'), site) : null))
      .catch(() => { if (noteWay === mine) noteWay = null; return null; })
      .then((way) => { clearTimeout(t); return way; }));
    return mine;
  };

  // All the panel needs of its own is a place for the spam check's box, which is empty unless Cloudflare wants a tick:
  // a form element with nothing to send in it, so a screen reader finds the check by its name, and nothing in it can
  // be submitted.
  function own(way) {
    const w = doc.createElement('div');
    w.className = 'rc-wf';
    w.innerHTML = '<form method="post" novalidate aria-label="Spam check"></form>';
    const form = w.firstChild;
    form.addEventListener('submit', (e) => { e.preventDefault(); e.stopPropagation(); }, true);   // only Send sends, through send()
    box.insertBefore(w, box.querySelector('.rc-err'));
    wf = { box: w, form, way, token: '', widget: null, spot: null, wait: false, stop: null };
  }
  // The spam check for the site's form. Cloudflare's script is asked for when the panel with the note first opens (a
  // page with a form of its own has it already), and the check is drawn into the panel with the site's key, the way
  // Webflow's form code draws it into a form. Its answer (a token) comes by itself in most browsers; it is good for
  // one note, and Cloudflare renews it before it gets old. A browser that blocks Cloudflare never gets one: Send says so.
  function spamCheck() {
    if (!wf || !wf.way || !wf.way.key || wf.widget != null || wf.wait) return;
    const mine = wf;
    if (!mine.spot) { mine.spot = doc.createElement('div'); mine.form.appendChild(mine.spot); }
    const draw = () => {
      mine.wait = false;
      try {
        mine.widget = window.turnstile.render(mine.spot, {
          sitekey: mine.way.key,
          callback: (token) => { mine.token = token; },
          'error-callback': () => { mine.token = ''; },
          'expired-callback': () => { mine.token = ''; },
        });
      } catch (e) { mine.widget = null; }
    };
    if (window.turnstile) { draw(); return; }
    if (!doc.querySelector(`script[src^="${TURNSTILE}"]`)) {
      const s = doc.createElement('script');
      s.src = TURNSTILE;
      s.onerror = () => s.remove();                         // asked for again at the next open or Send
      doc.head.appendChild(s);
    }
    mine.wait = true;
    let n = 150;                                           // 15 s, as long as a Send waits for the check
    (function wait() { if (window.turnstile) draw(); else if (n--) setTimeout(wait, 100); else mine.wait = false; })();
  }
  // a fresh check after each try, so a second note can go (a token is good once)
  const again = () => {
    if (!wf || !wf.way || wf.widget == null || !window.turnstile) return;
    wf.token = '';
    try { window.turnstile.reset(wf.widget); } catch (e) { /* the next Send waits for the check and says so if it does not come */ }
  };

  // ---------- build once ----------
  // way: how a note can go from this page (findNote()); without one the panel has the other ways only
  const build = (way) => {
    if (root) return;
    builtFor = way || null;
    root = doc.createElement('div');
    root.className = 'rc';
    root.hidden = true;
    root.setAttribute('data-clarity-mask', 'true');        // the host page's session recorder masks every word in here
    const note = !!way;
    root.innerHTML = '<div class="rc-scrim" data-rc-close></div>'
      + '<div class="rc-panel" role="dialog" aria-modal="true" aria-labelledby="rc-title" tabindex="-1">'
      + '<span class="rc-arrow" aria-hidden="true"></span><span class="rc-grab" aria-hidden="true"></span>'
      + `<button class="rc-icon-btn rc-x" type="button" data-rc-close aria-label="Close">${svg('x')}</button>`
      + `<div class="rc-scroll"><div class="rc-view"><div class="rc-top"></div>${note ? noteHtml() : ''}<div class="rc-other"></div><div class="rc-sent" hidden></div></div></div>`
      + '<p class="rc-sr" role="status"></p></div>'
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
    top = scroller.querySelector('.rc-top');
    box = scroller.querySelector('.rc-form');
    other = scroller.querySelector('.rc-other');
    sentBox = scroller.querySelector('.rc-sent');
    other.innerHTML = otherHtml();
    if (box) own(way);

    root.addEventListener('click', (e) => {
      const t = e.target.closest('[data-rc-close], [data-rc-act], [data-rc-forget], [data-rc-send], [data-rc-copy]');
      if (!t) return;
      if (t.hasAttribute('data-rc-close')) close({ gesture: e.isTrusted });
      else if (t.hasAttribute('data-rc-act')) track(t.getAttribute('data-rc-act'));          // a real link: the browser does the rest
      else if (t.hasAttribute('data-rc-forget')) forget();
      else if (t.hasAttribute('data-rc-send')) send();
      else if (t.hasAttribute('data-rc-copy')) copy(t);
    });
    const typed = (e) => {
      const el = e.target;
      if (!el.name || !(el.name in draft)) return;                                          // the panel's own fields only
      draft[el.name] = el.type === 'checkbox' ? el.checked : el.value;
      if (el.getAttribute('aria-invalid') === 'true' && String(el.value).trim()) {
        el.removeAttribute('aria-invalid');
        const err = box && box.querySelector('.rc-err');
        if (err && err.getAttribute('data-for') === el.name) { err.hidden = true; err.textContent = ''; }
      }
      if (!started && el.type !== 'checkbox') { started = true; track('note_start'); }
    };
    root.addEventListener('input', typed);
    root.addEventListener('change', typed);
    // Return in a one-line field goes on to the next field (its key says "next"); only the gold button sends the note,
    // and Return on the tick box, which stands for the button as it does in any form
    root.addEventListener('keydown', (e) => {
      const el = e.target;
      if (e.key !== 'Enter' || e.isComposing || el.tagName !== 'INPUT') return;
      if (el.type === 'checkbox') { e.preventDefault(); send(); return; }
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
    // once the sheet's own content has moved, the handle steps aside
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
    : opener && opener.closest('.site-header, .w-nav, [data-rc-pin]') && shown(opener) && inView(opener) ? 'pop' : 'card');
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
  // A pinned row over the top of the panel (there is none since 2026-12-11; a sticky .rc-notebar would be one) covers
  // a field under it, so everything is kept below such a row, and below the close button otherwise. Where the room is
  // too small for both neighbours, the one the cursor is travelling towards wins; the wishes further down give way first.
  const typable = (el) => !!el && /^(INPUT|TEXTAREA)$/.test(el.tagName) && el.type !== 'checkbox' && el.classList.contains('rc-input') && scroller.contains(el);
  const fields = () => [...scroller.querySelectorAll('input.rc-input, textarea.rc-input')].filter(shown);
  let goingBack = false;
  const settle = (el) => {
    const H = scroller.clientHeight, max = scroller.scrollHeight - H;
    if (max < 1) return;
    const box0 = scroller.getBoundingClientRect(), y0 = scroller.scrollTop - box0.top;
    const span = (n) => { const r = n.getBoundingClientRect(); return [r.top + y0, r.bottom + y0]; };
    const bar = scroller.querySelector('.rc-notebar');
    const head = bar && getComputedStyle(bar).position === 'sticky' ? bar.getBoundingClientRect().bottom - box0.top : 0;   // what a pinned title row covers
    let lo = 0, hi = max;
    const narrow = (a, b) => { const l = Math.max(lo, a), h = Math.min(hi, b); if (l > h) return false; lo = l; hi = h; return true; };
    const middle = (n) => { if (!n) return; const [t, b] = span(n), c = (t + b) / 2; narrow(c + 8 - H, c - 8 - head); };
    const [t0, b0] = span(el);
    if (!narrow(b0 + 6 - H, t0 - 6 - head)) lo = hi = Math.max(0, Math.min(max, t0 - 10 - head));   // the field itself, focus ring and all (taller than the room: its top)
    const all = fields(), i = all.indexOf(el);
    (goingBack ? [all[i - 1], all[i + 1]] : [all[i + 1], all[i - 1]]).forEach(middle);         // the middles of its neighbours
    narrow(b0 + 14 - H, t0 - 10 - head) || narrow(b0 + 12 - H, max);                          // a little air around it, or at least its whole focus ring above the panel's bottom edge
    const blk = el.closest('.rc-field');                                                       // its label and its hint
    if (blk) { const [t, b] = span(blk); narrow(b + 8 - H, t - 6 - head); }
    if (!head) narrow(0, t0 - 58);                                                             // no title row: clear of the close button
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
        const a = doc.activeElement, stays = !!a && scroller.contains(a) && !top.contains(a) && !sentBox.contains(a);   // a field keeps the cursor
        layout = next; render();
        if (!stays) focusTitle();
      }
    }
    if (layout === 'pop') placePop();
    placeUnder();
    const a = doc.activeElement;
    if (typable(a)) settle(a);
  }

  // The panel's parts are built once (build()); this fills in what changes: the greeting, the fields a remembered
  // visitor does not need, the words that change with the room, and "Thanks" after a note has gone.
  function render() {
    const mem = recall();
    memMode = !!mem;
    const sent = view === 'sent' && !!thanks, sheet = layout === 'sheet';
    root.setAttribute('data-rc-layout', layout);
    root.setAttribute('data-rc-view', sent ? 'sent' : 'home');
    top.innerHTML = topHtml(mem);
    if (box) {
      box.hidden = sent;
      box.querySelector('.rc-pair').hidden = memMode;
      box.querySelector('.rc-check').hidden = memMode;
      const fg = box.querySelector('[data-rc-forget]');
      fg.hidden = !memMode;
      fg.textContent = mem ? `Not ${mem.first}? Forget this ${DEVICE}` : '';
      // a phone's sheet labels its fields over them and shows examples in them; a card names them in the field, and a
      // screen reader still hears each label
      const hint = sheet ? ['Jamie Lee', '(206) 555-0142', "We're ready to do the upstairs bathroom next. Can someone call me?"] : ['Your name', 'Phone or email', 'What do you need?'];
      ['#rc-name', '#rc-contact', '#rc-note'].forEach((id, i) => { box.querySelector(id).placeholder = hint[i]; });
      box.querySelectorAll('.rc-label').forEach((l) => l.classList.toggle('rc-sr', !sheet));
      box.querySelector('.rc-hint').hidden = !sheet;
      box.querySelector('.rc-check-t').textContent = sheet ? `Remember me on this ${DEVICE}` : 'Remember me here';
    }
    other.hidden = sent;
    sentBox.hidden = !sent;
    sentBox.innerHTML = sent ? sentHtml() : '';
    scroller.scrollTop = 0;
    panel.classList.remove('is-scrolled');
    live.textContent = '';
    if (layout === 'pop') placePop();
  }
  const focusTitle = () => { const t = scroller.querySelector('#rc-title'); if (t) t.focus({ preventScroll: true }); };

  // ---------- Send ----------
  // Send waits, at most 15 s, for the spam check to have passed (most visitors never see the check; Cloudflare shows a
  // box to tick only when it is unsure, and then a person gets three minutes for it). Then the note is posted to the
  // site's form (post()). A Send with no answer in 30 s counts as not sent.
  const NEED = [['name', 'Add your name, so the office knows who is writing.'], ['contact', 'Add a phone number or an email, so the office can match you to your project.'], ['note', 'Tell us what you need first.']];
  const FAIL = {
    check: "The spam check didn't finish in this browser, so the note wasn't sent.",
    server: "That didn't go through.",
    timeout: "That didn't go through.",
  };
  const AFTER = PHONE ? ` Please try again in a moment, or call or text ${TEL_SHOWN}.` : ` Please try again in a moment, or call or text ${TEL_SHOWN}, or email ${MAIL}.`;
  const asking = () => wf.form.getBoundingClientRect().height > 20;     // Cloudflare's box is showing (the form holds nothing else that takes room)
  const fine = (t) => { const p = box && box.querySelector('.rc-fine'); if (p) p.textContent = t; };
  const busyUi = (on) => {
    const b = box && box.querySelector('.rc-send');
    if (!b) return;
    b.textContent = on ? 'Sending…' : SEND;
    b.classList.toggle('is-busy', on);
    if (on) b.setAttribute('aria-disabled', 'true'); else { b.removeAttribute('aria-disabled'); fine(FINE); }
  };
  const errOut = () => { const err = box && box.querySelector('.rc-err'); if (err) { err.hidden = true; err.textContent = ''; err.removeAttribute('data-for'); } };
  function send() {
    if (!wf || sending) return;
    const err = box.querySelector('.rc-err');
    if (memMode && !recall()) {                            // forgotten in another tab meanwhile: the name and number are asked for again
      render();
      box.querySelector('#rc-name').focus();
      return;
    }
    let bad = null;
    NEED.forEach(([n, msg]) => {
      const el = box.querySelector(`[name="${n}"]`);
      if (!el || !shown(el)) return;
      const blank = !el.value.trim();
      if (blank) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
      if (blank && !bad) bad = [el, msg];
    });
    if (bad) { err.textContent = bad[1]; err.setAttribute('data-for', bad[0].name); err.hidden = false; bad[0].focus(); return; }
    errOut();
    const mem = memMode ? recall() : null;
    const words = { name: (mem ? mem.name || mem.first : draft.name).trim(), contact: (mem ? mem.contact : draft.contact).trim(), note: draft.note.trim() };
    track('note_send');
    sending = 'wait';
    busyUi(true);
    spamCheck();                                         // drawn when the panel opened; asked for again here if that did not work
    const t0 = Date.now();
    let slow = null;                                     // which line the fine print shows while Send waits
    const step = () => {
      if (sending !== 'wait') return;
      if (!wf.way.key || wf.token) {                       // the check has passed (or the form has it switched off)
        const no = ++sendNo;
        sending = 'send';
        guardT = setTimeout(() => { if (sending === 'send' && no === sendNo) finish('timeout'); }, 30000);
        post(words, no);
        return;
      }
      const ms = Date.now() - t0, box2 = asking();
      if (ms > (box2 ? 180000 : 15000)) { finish('check'); return; }   // a box to tick gets time for a person
      if (ms > 2500 && slow !== box2) { slow = box2; fine(box2 ? 'One more step: tick the box above, so we know this is not spam.' : 'Checking this is not spam…'); }
      waitT = setTimeout(step, 200);
    };
    step();
  }
  // The site's form. Webflow's form address takes a note the way Webflow's own form code posts one (webflow.js,
  // "forms"; read 2026-12-24): the form's name, its page and element ids, the site's domain, the page the note was
  // sent from, then the fields, each field name encoded once more, the spam check's answer among them, and two flags
  // that are always false here (test: the Designer; dolphin: a form that asks for passwords). All of it in one
  // form-encoded body, put together the way jQuery does it for Webflow, byte for byte. The page and collection that
  // Webflow adds for a form on a blog post are left empty: the form stands on a plain page. The answer is a small JSON,
  // and code 200 in it means the note is in the site's form submissions. No cookie goes with it.
  function post(words, no) {
    const way = wf.way, enc = encodeURIComponent, parts = [];
    const add = (k, v) => parts.push(`${enc(k)}=${enc(v == null ? '' : v)}`);
    const field = (k, v) => add(`fields[${enc(k)}]`, v);
    add('name', FORM_NAME); add('pageId', way.page); add('elementId', way.el);
    add('domain', html.getAttribute('data-wf-private-hosting') === 'true' ? null : html.getAttribute('data-wf-domain'));
    add('collectionId', null); add('itemSlug', null);
    add('source', location.href); add('test', false);
    field('Type', 'Returning client'); field('Name', words.name); field('Phone or email', words.contact); field('Note', words.note);
    if (way.key) field('cf-turnstile-response', wf.token);
    add('dolphin', false);
    const answer = (how) => { if (sending === 'send' && no === sendNo) finish(how); };
    wf.stop = typeof AbortController === 'function' ? new AbortController() : null;
    fetch(`https://webflow.com/api/v1/form/${way.site}`, {
      method: 'POST', mode: 'cors', credentials: 'omit', signal: wf.stop ? wf.stop.signal : undefined,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', Accept: 'application/json, text/javascript, */*; q=0.01' },
      body: parts.join('&').replace(/%20/g, '+'),
    }).then((r) => r.json()).then((a) => answer(a && a.code === 200 ? 'sent' : 'server'), () => answer('server'));
  }
  function finish(how) {
    clearTimeout(waitT); clearTimeout(guardT);
    sending = '';
    if (wf.stop) { try { wf.stop.abort(); } catch (e) { /* it has ended by itself */ } wf.stop = null; }   // a Send that ran out of time is given up
    again();                                              // a fresh spam check, so a second note can go
    busyUi(false);
    if (how === 'sent') {
      const mem = memMode ? recall() : null;
      let kept = false;
      if (!mem && draft.remember) { const name = draft.name.trim(); kept = keep({ first: name.split(/\s+/)[0].slice(0, 24), name, contact: draft.contact.trim() }); }
      thanks = { first: mem ? mem.first : draft.name.trim().split(/\s+/)[0].slice(0, 24), kept };
      draft.note = '';
      box.querySelector('#rc-note').value = '';
      track('note_sent');
      view = 'sent';                                      // closed meanwhile: the "Thanks" waits for the next open
      if (isOpen) { render(); focusTitle(); live.textContent = 'Sent.'; }
      return;
    }
    track('note_failed', { reason: how });
    const err = box.querySelector('.rc-err');
    err.textContent = FAIL[how] + AFTER;
    err.hidden = false;
  }

  // ---------- the small buttons ----------
  function forget() {
    keep(null); draft.name = ''; draft.contact = ''; draft.remember = false;
    if (box) { box.querySelector('#rc-name').value = ''; box.querySelector('#rc-contact').value = ''; box.querySelector('[name="remember"]').checked = false; }
    view = 'home'; render(); focusTitle();
    live.textContent = `This ${DEVICE} no longer remembers you.`;
  }
  function copy(btn) {
    const what = btn.getAttribute('data-rc-copy'), text = what === 'tel' ? TEL_SHOWN : MAIL;
    const said = (ok) => {
      btn.textContent = ok ? 'Copied' : 'Copy';
      live.textContent = ok ? `Copied ${text}.` : 'Copying is blocked here. Select the text to copy it.';
      clearTimeout(btn.rcT);
      btn.rcT = setTimeout(() => { btn.textContent = 'Copy'; }, 2400);
    };
    const old = () => {
      const t = doc.createElement('textarea');
      t.value = text; t.setAttribute('readonly', ''); t.className = 'rc-sr';
      root.appendChild(t); t.select();
      let ok = false;
      try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
      t.remove(); btn.focus({ preventScroll: true }); said(ok);
    };
    track(what === 'tel' ? 'copy_phone' : 'copy_email');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => said(true), old);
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

  function open(from, opts = {}) {
    const gesture = Boolean(opts?.gesture);
    if (isOpen || busy) return;
    busy = true;
    const from0 = from && from.nodeType === 1 ? from : null;
    place = from0 ? from0.getAttribute('data-rc-place') || 'page' : 'link';
    const menu = doc.querySelector('.site-header.open .menu-btn, .w-nav-button.w--open')
      || (from0 && from0.closest('.menu-panel') ? from0.closest('.menu-panel').querySelector('[data-close]') : null);   // a service page's Menu has a Close button
    if (menu) menu.click();                                          // the open Menu closes first
    // the panel belongs to what opened it. A key in the Menu is gone once the Menu has closed, and a link to
    // #returning has no key at all: both use the key in the top bar
    opener = from0 && shown(from0) ? from0 : topKey() || from0;
    // the stylesheet, and how a note can go from this page. The panel does not wait for the second longer than 2.5 s:
    // it opens with the other ways, and the next time it opens the note is there if its page has answered meanwhile.
    // The 2.5 s are counted in tenths, and the count never ends on a tenth that came late: while a page is busy with
    // itself (a 3D page starting up) nothing can open anyway, and the note page's answer, often there already and
    // only waiting its turn, is taken before the count is over.
    const way = findNote(), soon = new Promise((resolve) => {
      let n = 25, at = Date.now();
      (function tenth() { const now = Date.now(), late = now - at > 250; at = now; if (n-- > 0 || late) setTimeout(tenth, 100); else resolve(); })();
    });
    Promise.all([loadCss(), Promise.race([way, soon])]).then(([ok, how]) => {
      busy = false;
      if (!ok) { if (opener && opener.href) location.href = opener.href; return; }    // no styles: the key stays the link it is
      if (root && !builtFor && how) { root.remove(); under.remove(); root = null; }   // built without the note before, and now it can go
      build(how);
      clearTimeout(hideT); clearTimeout(backT);
      if (panned) pageBack();                                        // the last close was still waiting for the keyboard to go
      pageY = window.scrollY;
      isOpen = true; started = false;
      if (!sending) errOut();                                        // an old "did not go through" belongs to the last visit
      lastW = window.innerWidth; layout = pickLayout();
      root.hidden = false;
      render();
      spamCheck();                                                   // the site's form: its spam check starts now, while the visitor writes
      if (gesture) window.DRSound?.play('slide', { allowInert: true });
      lock(true); fit();
      if (opener) { dress(opener); opener.setAttribute('aria-expanded', 'true'); }
      void root.offsetWidth;                                         // the first frame is the closed state, so the panel slides in
      root.classList.add('is-open');
      focusTitle();
      track('open');
    });
  }
  function close(opts = {}) {
    if (!isOpen) return;
    isOpen = false;
    if (view === 'sent') { view = 'home'; thanks = null; }          // the "Thanks" has been seen; next time the panel starts at the note
    root.classList.remove('is-open');
    under.hidden = true;
    lock(false);
    if (opts.gesture && !opts.silent) window.DRSound?.play('settle', { delayOkMs: 120 });
    hideT = setTimeout(() => { root.hidden = true; }, 320);         // the parts stay built: what was typed is there next time
    if (opener) opener.setAttribute('aria-expanded', 'false');
    if (/^#(returning|again)$/.test(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* the address keeps its #returning */ } }
    const back = [opener, topKey(), doc.querySelector('.menu-btn, .w-nav-button, .menu-trigger'), ...doc.querySelectorAll('[data-rc-open]')].find(shown);
    if (back) { handing = true; try { back.focus({ preventScroll: true }); } finally { handing = false; } }   // the focus goes back to the key: nothing is fetched for that
    opener = null;
    // the keyboard may still be on its way down: the page behind goes back once the keys are gone
    if (panned) { let n = 8; (function wait() { if (isOpen) return; if (keysUp() && n--) { backT = setTimeout(wait, 120); return; } pageBack(); })(); }
  }

  doc.addEventListener('keydown', (e) => {
    if (!isOpen) {
      // a key is a link dressed as a button, so Space opens it too
      const k = e.key === ' ' && e.target.closest ? e.target.closest('[data-rc-open]') : null;
      if (k) { e.preventDefault(); open(k, { gesture: e.isTrusted }); }
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close({ gesture: e.isTrusted }); return; }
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
    open(k, { gesture: e.isTrusted });
  });
  // The nine service pages have a small "Returning client" card of their own, and their handler sits on the key
  // itself. There the press is taken on its way down, before it gets to the key, so the page's card stays shut and
  // this panel opens instead (js/ask-first.js does the same for "Ask a question").
  const ownCard = () => doc.querySelector('.dr3d[data-dr-page] > .return-panel');
  window.addEventListener('click', (e) => {
    const k = e.target.closest ? e.target.closest('[data-rc-open]') : null;
    if (!k || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button || !ownCard()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    open(k, { gesture: e.isTrusted });
  }, true);
  // a key pointed at, touched or focused: the stylesheet is asked for ahead of the press, and under a finger or the
  // keyboard the note's page too, so the panel is there at once
  ['pointerover', 'pointerdown', 'focusin'].forEach((t) => doc.addEventListener(t, (e) => {
    if (isOpen || handing || !e.target.closest || !e.target.closest('[data-rc-open]')) return;
    loadCss();
    if (t !== 'pointerover') findNote();
  }, { passive: true }));
  window.addEventListener('resize', fit);
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', fit); window.visualViewport.addEventListener('scroll', fit); }
  window.addEventListener('scroll', () => { if (isOpen) placeUnder(); }, { passive: true });

  // a link or a QR code can open the panel: any page with #returning (and #again on the public site)
  const asked = () => location.hash === '#returning' || (location.hash === '#again' && html.classList.contains('public'));
  window.addEventListener('hashchange', () => { if (asked()) open(null, { gesture: navigator.userActivation?.isActive }); });

  doc.querySelectorAll('[data-rc-open]').forEach(dress);
  rc.open = open;
  rc.close = close;
  rc.office = office;                                     // for the checks: the hours line for any moment
  rc.first = false;                                       // from here on the small loader leaves every key to this file
  // what the loader held while this file was on its way: a press on a key, or a call of DRRC.open with no key
  const held = rc.held, wanted = !!rc.want, gesture = rc.heldGesture === true;
  rc.held = null; rc.want = false; rc.heldGesture = false;
  if (held || wanted) open(held || null, { gesture }); else if (asked()) open(null); else if (rc.warm) loadCss();
})();
