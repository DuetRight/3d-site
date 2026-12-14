/* js/returning.js: the returning-client "Welcome back" panel (design "Returning client button", 2026-12-10; since
   2026-12-11 the note sends from the page itself).

   Every element marked data-rc-open opens it: the gold key in the top bar, "Returning client" in the Menu, in the
   footer and in the phone bar, and the line above Start's form. Without this file each of those is the plain link it
   is in the markup (the Client Hub sign-in), so nothing is lost if it does not load.

   What the panel is: a short note that goes to the office from the page itself, and the other ways to reach the office
   (call, text, email, the Client Hub). A phone gets call and text links. A computer or a tablet gets the number and the
   email address with a Copy button, so nothing on it tries to open another program (Angelo, 2026-12-11).
   What it is not: a look-up. The page never checks a name, a phone number or an email against anything and never says
   whether someone is a client. The visitor says so by opening it; the office matches them on its side.

   How the note travels. Each page that offers the note carries one Webflow Form Block, added in the Designer right after
   the page's Code Embed (the 3D pages have no other form). Webflow's own form code takes it when the page loads: its
   spam check (Cloudflare Turnstile, when the site has it on) and the code that sends a form to the site's form
   submissions, which Webflow mails to the office inbox (info@duetright.com), as it does the Contact page's form. This
   file moves that Form Block into the panel, empties it and gives it four hidden fields, Type ("Returning client"),
   Name, Phone or email and Note, and names the form "Returning client note": a note reaches the office marked twice as
   a returning client's. The visitor types in the panel's own fields; at Send the words are copied into the hidden ones
   and Webflow's code sends them. "Sent" shows only once Webflow's server has the note; anything else says it did not go
   through and keeps the note. A page without the Form Block (or whose Form Block Webflow's code did not take) offers the
   other ways only.

   What the host page's own tools may learn from it. duetright.com runs Google Analytics and a session recorder
   (Microsoft Clarity) on every page, and the site's own form counter (web_form_success, Webflow footer code) reports to
   both and to Ahrefs. Four rules keep a returning client's note from being counted as a new lead, and their words out:
   - GA4 counts a submitted form as a lead (form_submit is a key event in this property), and its Enhanced Measurement
     counts form_start when a field of a form is first used. The fields a person types in belong to no form, and the
     note goes without a submit event (Webflow's own sending code is called directly), so GA4 has no form to count.
   - web_form_success counts a Webflow form as sent once its "done" block shows. That block never shows here
     (css/returning.css, css/v2.css), so a note is never counted there.
   - The visitor's words never go into an attribute: the hidden fields are text fields, whose values stay out of the
     markup. That also keeps Webflow's own guard against forms that ask for passwords (it reads the form's markup) from
     reading a note that says "login".
   - The panel carries data-clarity-mask, so the recorder masks every word in it, the remembered first name included.

   "Remember me" is the visitor's choice (unticked until they tick it) and lives only in this browser's localStorage,
   under 'dr-again', the key js/ui-start.js already uses: { first, name, contact }. It is kept once the note is sent.

   Stands alone: it needs nothing from js/site.js or the 3D pages' styles, so the same file serves the plain pages too
   (the ones on Webflow's own menu; since 2026-12-12 the gold key is there as well, see nav-key.html). On the 3D pages
   the small loader at the end of js/site.js brings it in when the page is idle, or at the first touch of a key; on the
   plain pages the loader in the menu's embed does, at the first touch. */
(() => {
  'use strict';
  const rc = (window.DRRC = window.DRRC || {});
  if (rc.open) return;                                   // already here
  const SELF = document.currentScript && document.currentScript.src;      // this file's own address: its stylesheet lies next to it
  const BASE = (SELF || (document.querySelector('script[src*="/js/"]') && document.querySelector('script[src*="/js/"]').src) || 'https://duetright.github.io/3d-site/r/20261213-1/js/returning.js').replace(/\/js\/[^/]+(?:\?.*)?$/, '/');

  const HUB = 'https://clienthub.getjobber.com/client_hubs/bb4ccb62-99d4-4d26-ba4a-7bb1e1269a16/login/new?source=share_login';
  const TEL = '+12064138156', TEL_SHOWN = '(206) 413-8156', MAIL = 'info@duetright.com';
  const STORE = 'dr-again';
  const FORM_NAME = 'Returning client note';            // the name the office sees on each note (Webflow form submissions)
  const doc = document, html = doc.documentElement;
  const D3 = !!doc.querySelector('.site-header');         // a 3D page (its own top bar), not a plain page of the site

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
  let isOpen = false, busy = false, memMode = false, started = false, inerted = [], hideT = 0, lastW = 0;
  let pageY = 0, panned = false, backT = 0;
  let wf = null, sending = '', waitT = 0, guardT = 0, thanks = null;   // the Webflow Form Block, and where a Send stands
  const draft = { name: '', contact: '', note: '', remember: false };

  // ---------- the stylesheet: asked for once, and the panel waits for it ----------
  let cssReady = null;
  const loadCss = () => {
    if (cssReady) return cssReady;
    cssReady = new Promise((resolve) => {
      const l = doc.createElement('link');
      l.rel = 'stylesheet'; l.href = BASE + 'css/returning.css?v=8cc4d6a5'; l.setAttribute('data-rc-css', '');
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

  // the note: the panel's own fields (they belong to no form), then the Webflow Form Block that carries the words (see
  // the top of this file; adopt() puts it in before the error line), then Send. Built once, so what was typed stays
  // through a turned phone or a resized window, and the Form Block's spam check is never taken out of the page again.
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

  // ---------- the Webflow Form Block that carries the note (see the top of this file) ----------
  // Found by its name. On a 3D page, whose only form it is, also as the Form Block that follows the page's Code Embed.
  // Never that way on a plain page: those have forms of their own (Contact, the newsletter), which must be left alone.
  const carrierBox = () => { const f = doc.querySelector(`.w-form form[data-name="${FORM_NAME}"]`); return f ? f.closest('.w-form') : D3 ? doc.querySelector('.w-embed ~ .w-form') : null; };
  // Webflow's own record of a form, once its form code has taken the form: the code that sends it hangs there
  const wfState = (form) => { try { const $ = window.jQuery, st = $ && $.data ? $.data(form, '.w-form') : null; return st && typeof st.handler === 'function' ? st : null; } catch (e) { return null; } };
  function adopt() {
    const w = carrierBox(), form = w && w.querySelector('form');
    const ok = !!form && !!w.querySelector(':scope > .w-form-done') && !!w.querySelector(':scope > .w-form-fail');
    if (!ok) { box.remove(); box = null; return; }                 // nothing to send with: the panel offers the other ways only
    // Webflow's sample fields go; the spam check's box, if Webflow has already put it in, stays
    [...form.children].forEach((el) => { if (!el.querySelector('[name="cf-turnstile-response"]')) el.remove(); });
    form.insertAdjacentHTML('afterbegin', '<input type="hidden" name="Type" data-name="Type" value="Returning client">'
      + '<input type="text" name="Name" data-name="Name" hidden autocomplete="off">'
      + '<input type="text" name="Phone or email" data-name="Phone or email" hidden autocomplete="off">'
      + '<textarea name="Note" data-name="Note" hidden></textarea>');
    form.setAttribute('data-name', FORM_NAME);
    form.id = 'returning-client-note';
    form.setAttribute('name', 'returning-client-note');
    form.setAttribute('method', 'post');                    // were a browser ever to send it by itself, no word would go into an address
    form.setAttribute('novalidate', '');
    form.setAttribute('data-wf-turnstile-reset', 'true');   // Webflow asks for a fresh spam check after each note, so a second one can go
    form.setAttribute('aria-label', 'Spam check');          // all a person can meet in it: Cloudflare's box, when it shows
    form.addEventListener('submit', (e) => { e.preventDefault(); e.stopPropagation(); }, true);   // only Send sends, through send()
    w.classList.add('rc-wf');
    box.insertBefore(w, box.querySelector('.rc-err'));
    wf = { box: w, form, done: w.querySelector(':scope > .w-form-done'), fail: w.querySelector(':scope > .w-form-fail'),
      name: form.querySelector('[name="Name"]'), contact: form.querySelector('[name="Phone or email"]'), note: form.querySelector('[name="Note"]') };
    const mo = new MutationObserver(heard);
    mo.observe(wf.done, { attributes: true, attributeFilter: ['style'] });
    mo.observe(wf.fail, { attributes: true, attributeFilter: ['style'] });
  }

  // ---------- build once ----------
  const build = () => {
    if (root) return;
    root = doc.createElement('div');
    root.className = 'rc';
    root.hidden = true;
    root.setAttribute('data-clarity-mask', 'true');        // the host page's session recorder masks every word in here
    const note = !!carrierBox();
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
    if (box) adopt();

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
      if (!el.name || !(el.name in draft)) return;                                          // the panel's own fields (the Form Block's are named Name, Note...)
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
  // Send waits, at most 15 s, for Webflow's form code to have taken the form and for its spam check to have passed
  // (most visitors never see the check; Cloudflare shows a box to tick only when it is unsure). Then the words go into
  // the hidden fields and Webflow's own sending code runs. Its answer comes back as its "done" or "failed" block
  // changing (heard()); a Send with no answer in 30 s counts as not sent.
  const NEED = [['name', 'Add your name, so the office knows who is writing.'], ['contact', 'Add a phone number or an email, so the office can match you to your project.'], ['note', 'Tell us what you need first.']];
  const FAIL = {
    check: "The spam check didn't finish in this browser, so the note wasn't sent.",
    code: "Sending from this page isn't working right now.",
    server: "That didn't go through.",
    timeout: "That didn't go through.",
  };
  const AFTER = PHONE ? ` Please try again in a moment, or call or text ${TEL_SHOWN}.` : ` Please try again in a moment, or call or text ${TEL_SHOWN}, or email ${MAIL}.`;
  const checkNeeded = () => wf.form.hasAttribute('data-turnstile-sitekey') && !wf.form.hasAttribute('data-wf-no-turnstile');
  const checked = () => { const t = wf.form.querySelector('input[name="cf-turnstile-response"]'); return !!(t && t.value); };
  const asking = () => wf.form.getBoundingClientRect().height > 20;     // Cloudflare's box is showing (the form holds nothing else that takes room)
  const empty = () => { wf.name.value = ''; wf.contact.value = ''; wf.note.value = ''; };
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
    const t0 = Date.now();
    let slow = null;                                     // which line the fine print shows while Send waits
    const step = () => {
      if (sending !== 'wait') return;
      const st = wfState(wf.form);
      if (st && (!checkNeeded() || checked())) {
        wf.name.value = words.name; wf.contact.value = words.contact; wf.note.value = words.note;
        wf.done.style.display = 'none'; wf.fail.style.display = 'none';      // so the answer shows as a change
        sending = 'send';
        guardT = setTimeout(() => { if (sending === 'send') finish('timeout'); }, 30000);
        // Webflow's code reads the fields as it is called, so the words leave them as soon as it returns
        try { st.evt = null; st.handler(st); } catch (e) { finish('code'); } finally { empty(); }
        return;
      }
      const ms = Date.now() - t0, box2 = !!wf && asking();
      if (ms > (box2 ? 180000 : 15000)) { finish(st ? 'check' : 'code'); return; }   // a box to tick gets time for a person
      if (ms > 2500 && slow !== box2) { slow = box2; fine(box2 ? 'One more step: tick the box above, so we know this is not spam.' : 'Checking this is not spam…'); }
      waitT = setTimeout(step, 200);
    };
    step();
  }
  // Webflow shows its "done" block once its server has the note, and its "failed" block otherwise (neither is ever in
  // sight: css/returning.css). Either one turning on is the answer to Send.
  function heard() {
    if (sending !== 'send') return;
    if (wf.done.style.display === 'block') finish('sent');
    else if (wf.fail.style.display === 'block') finish('server');
  }
  function finish(how) {
    clearTimeout(waitT); clearTimeout(guardT);
    sending = '';
    empty();
    wf.form.style.display = '';                           // Webflow hides its form once a note has gone; the spam check's box lives in it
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
      isOpen = true; started = false;
      if (!sending) errOut();                                        // an old "did not go through" belongs to the last visit
      lastW = window.innerWidth; layout = pickLayout();
      root.hidden = false;
      render();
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
    const back = [opener, topKey(), doc.querySelector('.menu-btn, .w-nav-button'), ...doc.querySelectorAll('[data-rc-open]')].find(shown);
    if (back) back.focus({ preventScroll: true });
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
  const held = rc.held, gesture = rc.heldGesture === true;
  rc.held = null; rc.heldGesture = false;
  if (held) open(held, { gesture }); else if (asked()) open(null);
})();
