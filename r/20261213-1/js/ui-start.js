// js/ui-start.js: the Start page's HTML state (DESIGN-SPEC 3.4, 2.1, 2.5; returning-client spec). Classic script,
// no imports; runs with or without WebGL. Owns the two forms, the switch between them, the beats (rest, lit, sent,
// back, back-sent) and window.__dr; the 3D only listens.
// Privacy: the switch is only the visitor's own claim. Nothing typed is looked up, sent or shown back from any
// record; photos stay in this page's memory; "Remember me" (opt-in) keeps a first name and a phone or email in
// this browser's localStorage only.
(() => {
  const section = document.querySelector('section.start');
  // go-live W6 + W9 (2026-11-29): public mode (?public=1, the Webflow export) shows the live Jobber request form instead
  // of the prototype forms, which the export leaves out (data-proto-only); the returning path is prototype only
  // (decision 9). The 3D stays at rest. B2 (12/03): the export ships the form inline in the slot, so it shows without
  // this file; here only extras, and one copy of the template for the local ?public=1 preview (no test switch: L18).
  if (section && window.DR && DR.public) {
    section.classList.add('is-public');
    const slot = document.getElementById('request-form'), tpl = document.getElementById('jobber-embed');
    const embed = tpl && tpl.content.firstElementChild;
    if (slot) {
      slot.hidden = false;
      if (embed && !document.getElementById(embed.id)) slot.append(tpl.content.cloneNode(true));
      // B4 + M2: the bar's "Go to the form", the header button and the menu's Start link scroll to the form and move
      // focus to it, with no reload, so nothing typed is lost; the site's own smooth scroll is kept out of it
      const header = document.querySelector('.site-header'), menuBtn = document.querySelector('.menu-btn');
      document.querySelectorAll('a[href="#request-form"]').forEach((a) => a.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        if (header && header.classList.contains('open') && menuBtn) menuBtn.click();
        slot.scrollIntoView({ block: 'start', behavior: document.documentElement.classList.contains('motion-off') ? 'instant' : 'smooth' });
        slot.focus({ preventScroll: true });
      }));
    }
    window.__dr = { beats: ['rest'], beat: 'rest', go: () => Promise.resolve(), switches: [] };
    return;
  }
  const form = document.getElementById('start-form');
  const again = document.getElementById('again-form');
  if (!section || !form || !again) return;
  const ask = section.querySelector('.start-ask'), done = section.querySelector('.start-done');
  const sentMsg = done.querySelector('.proto-sent'), afterSend = section.querySelectorAll('[data-after-send]');
  const F = form.elements, A = again.elements;
  const MSG = 'Add a phone number or an email so we can reply.';
  const MSG_AGAIN = 'Add the phone number or email we have for you.';
  const beats = ['rest', 'lit', 'sent', 'back', 'back-sent'];
  const BACK = { back: true, 'back-sent': true };
  const SENT = { sent: true, 'back-sent': true };
  const motion = () => !document.documentElement.classList.contains('motion-off');
  const modeBtns = [...section.querySelectorAll('.mode-btn')];
  const barSend = document.querySelector('[data-bar-send]');
  const PUBLIC = !!(window.DR && DR.public);
  let mode = 'first';
  if (barSend) barSend.textContent = 'Send my project';         // the prototype's bar sends (see the #request-form links below)

  const emit = (name, snap) => {
    const waits = [];
    window.__dr.beat = name;
    section.dispatchEvent(new CustomEvent('dr:beat', { detail: { name, index: beats.indexOf(name), snap: !!snap, wait: (p) => waits.push(p) } }));
    return Promise.all(waits);                                  // resolves at once when there is no 3D
  };

  // ---------------------------------------------------------------------------------------------
  // photos: one list in page memory, shown in whichever form is on screen; never uploaded, never stored
  // ---------------------------------------------------------------------------------------------
  const MAX_PHOTOS = 10;
  const photos = [];                                            // { file, url } (url is a local blob: URL)
  const renderPhotos = () => {
    section.querySelectorAll('[data-photos]').forEach((box) => {
      const list = box.querySelector('.ph-list'), count = box.querySelector('.ph-count');
      list.textContent = '';
      photos.forEach((p, i) => {
        const li = document.createElement('li');
        const img = document.createElement('img');
        img.src = p.url; img.alt = 'Photo ' + (i + 1) + ' you added'; img.width = 64; img.height = 64;
        const rm = document.createElement('button');
        rm.type = 'button'; rm.className = 'ph-rm'; rm.setAttribute('aria-label', 'Remove photo ' + (i + 1)); rm.textContent = '×';
        rm.addEventListener('click', () => { URL.revokeObjectURL(p.url); photos.splice(photos.indexOf(p), 1); renderPhotos(); });
        li.append(img, rm);
        list.append(li);
      });
      count.textContent = photos.length ? photos.length + ' of ' + MAX_PHOTOS + ' added' : '';
      box.querySelector('.ph-add').classList.toggle('is-full', photos.length >= MAX_PHOTOS);
    });
  };
  section.querySelectorAll('.ph-input').forEach((input) => {
    input.addEventListener('change', () => {
      for (const file of input.files || []) {
        if (photos.length >= MAX_PHOTOS) break;
        if (!/^image\//.test(file.type)) continue;
        photos.push({ file, url: URL.createObjectURL(file) });
      }
      input.value = '';                                         // the list above holds them; the input holds nothing
      renderPhotos();
    });
  });

  // ---------------------------------------------------------------------------------------------
  // the two forms: what both share is carried across the switch (name, phone or email, note, day, time)
  // ---------------------------------------------------------------------------------------------
  const val = (el) => (el && el.value ? el.value.trim() : '');
  const radio = (els, name) => { const r = [...els].find((e) => e.name === name && e.type === 'radio' && e.checked); return r ? r.value : ''; };
  const setRadio = (els, name, v) => { for (const e of els) if (e.name === name && e.type === 'radio') e.checked = e.value === v; };
  let carried = '';                                             // the phone or email last carried into the returning form
  const carry = (to) => {
    if (to === 'back') {
      const full = [val(F.first), val(F.last)].filter(Boolean).join(' ');
      if (full && full !== val(A.name)) A.name.value = full;
      const c = val(F.phone) || val(F.email);
      // an empty field takes it, and so does one still holding what we carried last time; one they typed themselves
      // stays (test 2026-11-29: an empty field was taken for "already carried", so the phone was lost)
      if (c && (!val(A.contact) || val(A.contact) === carried)) { A.contact.value = c; carried = c; }
      if (val(F.message)) A.note.value = F.message.value;
      if (val(F.day)) A.day.value = F.day.value;
      if (radio(F, 'time')) setRadio(A, 'time', radio(F, 'time'));
    } else {
      const n = val(A.name);
      if (n && n !== [val(F.first), val(F.last)].filter(Boolean).join(' ')) {
        const i = n.indexOf(' ');
        F.first.value = i < 0 ? n : n.slice(0, i);
        F.last.value = i < 0 ? '' : n.slice(i + 1).trim();
      }
      const c = val(A.contact);
      if (c && c !== val(F.phone) && c !== val(F.email)) { const to = c.includes('@') ? F.email : F.phone; if (!val(to)) to.value = c; }
      if (val(A.note)) F.message.value = A.note.value;
      if (val(A.day)) F.day.value = A.day.value;
      if (radio(A, 'time')) setRadio(F, 'time', radio(A, 'time'));
    }
    check(); checkAgain(); ticks();
  };

  // one of phone and email is required (first form); the returning form takes one field that is either
  const check = () => { F.phone.setCustomValidity(!val(F.phone) && !val(F.email) ? MSG : ''); };
  const checkAgain = () => {
    const c = val(A.contact), digits = c.replace(/\D/g, '');
    A.contact.setCustomValidity(!c || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c) || digits.length >= 10 ? '' : MSG_AGAIN);
  };
  // a tick on each group of the first form once its required fields are filled
  const ticks = () => {
    form.querySelectorAll('.grp').forEach((g) => {
      const req = [...g.querySelectorAll('input, select, textarea')].filter((el) => !el.disabled && (el.required || el === F.phone));
      g.classList.toggle('is-done', req.length > 0 && req.every((el) => el.validity.valid));
    });
  };
  F.phone.addEventListener('input', check);
  F.email.addEventListener('input', check);
  A.contact.addEventListener('input', checkAgain);
  form.addEventListener('input', ticks);
  form.addEventListener('change', ticks);

  // "Please specify" when How'd you hear is Other; company and coupon open on a small link
  const specify = form.querySelector('[data-specify]');
  F.heard.addEventListener('change', () => {
    const on = F.heard.value === 'Other';
    specify.hidden = !on; F.heardOther.disabled = !on;
    ticks();
  });
  form.querySelectorAll('[data-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.getAttribute('data-open'));
      input.closest('.field').hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      btn.hidden = true;
      input.focus();
    });
  });
  // a second address only when the visitor says so
  const elsewhere = again.querySelector('.elsewhere');
  A.elsewhere.addEventListener('change', () => {
    const on = A.elsewhere.checked;
    elsewhere.hidden = !on;
    elsewhere.querySelectorAll('input').forEach((el) => { el.disabled = !on; });
  });
  // dates: from today on
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  [F.day, F.day2, A.day].forEach((el) => { el.min = today; });

  // ---------------------------------------------------------------------------------------------
  // Remember me on this phone (opt-in): first name + phone or email, in this browser only
  // ---------------------------------------------------------------------------------------------
  const KEY = 'dr-again';
  const recall = () => { try { const r = JSON.parse(localStorage.getItem(KEY) || 'null'); return r && r.first && r.contact ? r : null; } catch (e) { return null; } };
  const keep = (r) => { try { if (r) localStorage.setItem(KEY, JSON.stringify(r)); else localStorage.removeItem(KEY); } catch (e) { /* private mode */ } };
  const remembered = again.querySelector('.remembered');
  const showRemembered = () => {
    const r = recall();
    const on = !!r && (!val(A.name) || val(A.name) === r.first) && (!val(A.contact) || val(A.contact) === r.contact);
    if (on) { A.name.value = r.first; A.contact.value = r.contact; A.remember.checked = true; remembered.querySelector('.rem-name').textContent = r.first; checkAgain(); }
    remembered.hidden = !on;
    again.classList.toggle('is-remembered', on);
  };
  const notMe = (forget) => {
    if (forget) { keep(null); A.remember.checked = false; }
    A.name.value = ''; A.contact.value = '';
    remembered.hidden = true; again.classList.remove('is-remembered');
    checkAgain();
    A.name.focus();
  };
  again.querySelector('[data-not-me]').addEventListener('click', () => notMe(false));
  again.querySelector('[data-forget]').addEventListener('click', () => notMe(true));

  // ---------------------------------------------------------------------------------------------
  // the mode: First time with us | Worked with us before. The hash follows (#again), the page does not jump.
  // ---------------------------------------------------------------------------------------------
  const applyMode = (m) => {
    if (m === mode) return;
    carry(m);
    mode = m;
    const back = m === 'back';
    section.classList.toggle('is-back', back);
    modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === m)));
    if (barSend && !PUBLIC) barSend.textContent = back ? 'Send my request' : 'Send my project';
    try { history.replaceState(history.state, '', back ? '#again' : location.pathname + location.search); } catch (e) { /* file: */ }
    if (back) showRemembered();
  };

  // the thank-you: the same for everyone, nothing from any record; one line by what was chosen
  const firstName = () => {
    const n = mode === 'back' ? val(A.name).split(/\s+/)[0] : val(F.first);
    return n || '';
  };
  const setHTML = (name) => {
    const sent = !!SENT[name];
    if (sent) {
      sentMsg.querySelector('.sent-name').textContent = firstName() ? ', ' + firstName() : '';
      const need = mode === 'back' ? radio(A, 'need') : '';
      const line = need === 'warranty' ? 'warranty' : need === 'quote' ? 'quote' : 'visit';
      sentMsg.querySelectorAll('.sent-line').forEach((el) => { el.hidden = el.getAttribute('data-line') !== line; });
    }
    ask.hidden = sent;
    done.hidden = !sent;
    afterSend.forEach((el) => { el.hidden = !sent; });
    // after a warranty or quote request the visit-and-quote steps do not apply; the list keeps only what does
    const need = sent && mode === 'back' ? radio(A, 'need') : '';
    const kind = need === 'warranty' ? 'warranty' : need === 'quote' ? 'quote' : 'visit';
    const next = section.querySelector('.start-next');
    if (next) {
      let shown = 0;
      next.querySelectorAll('[data-next]').forEach((el) => {
        const fits = el.getAttribute('data-next').split(' ').includes(kind);
        if (!fits) el.hidden = true; else if (!el.hasAttribute('data-after-send') || sent) { el.hidden = false; shown++; }
      });
      next.hidden = sent && shown === 0;
    }
    sentMsg.classList.toggle('show', sent);
    document.body.classList.toggle('is-sent', sent);
  };

  // scroll the top of the section into view (the banner sits right under the header), then resolve
  const toTop = () => new Promise((resolve) => {
    const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 62;
    const y = Math.max(0, Math.round(section.getBoundingClientRect().top + window.scrollY - navH));
    if (!motion() || Math.abs(window.scrollY - y) < 2) { window.scrollTo({ top: y, behavior: 'instant' }); resolve(); return; }
    let t = 0;
    const end = () => { clearTimeout(t); window.removeEventListener('scrollend', end); resolve(); };
    window.addEventListener('scrollend', end);
    t = setTimeout(end, 700);
    window.scrollTo({ top: y, behavior: 'smooth' });
  });

  const go = (b, o = {}) => {
    const name = typeof b === 'number' ? beats[b] : b;
    if (!beats.includes(name)) return Promise.resolve();
    applyMode(BACK[name] ? 'back' : 'first');
    setHTML(name);
    if (!SENT[name]) return emit(name, o.snap);
    // after sending: the confirmation sits under the banner; scroll there and focus it, and only then open the gate
    const scrolled = toTop();
    sentMsg.focus({ preventScroll: true });
    return scrolled.then(() => { sentMsg.focus({ preventScroll: true }); return emit(name, o.snap); });
  };
  window.__dr = { beats, beat: 'rest', go };
  // without WebGL the stage shows the still of the beat (site.js swaps it on every dr:beat); start on rest's
  const stageEl = section.querySelector('.stage');
  if (document.documentElement.classList.contains('no-webgl') && window.DR && DR.stills && stageEl) DR.stills(stageEl).show('rest');

  // the switch itself
  modeBtns.forEach((btn) => btn.addEventListener('click', () => {
    const m = btn.getAttribute('data-mode');
    if (m === mode || SENT[window.__dr.beat]) return;
    go(m === 'back' ? 'back' : 'rest');
  }));
  // a link to start.html#again on this page (header, menu, footer) flips the switch without a reload
  const header = document.querySelector('.site-header'), menuBtn = document.querySelector('.menu-btn');
  document.querySelectorAll('a[href="/start#again"]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    if (header && header.classList.contains('open') && menuBtn) menuBtn.click();
    if (SENT[window.__dr.beat]) { location.hash = 'again'; location.reload(); return; }
    toTop().then(() => { if (mode !== 'back') go('back'); });
  }));
  // the bar, the header button and the menu's Start link point at the public page's form slot (#request-form), which
  // is hidden here: the bar sends the form on screen, as it always has in the prototype; the other two scroll to it
  document.querySelectorAll('a[href="#request-form"]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    if (header && header.classList.contains('open') && menuBtn) menuBtn.click();
    const f = mode === 'back' ? again : form;
    if (a === barSend) f.querySelector('.send-btn').click();
    else f.scrollIntoView({ block: 'start', behavior: motion() ? 'smooth' : 'instant' });
  }));
  window.addEventListener('hashchange', () => {
    if (SENT[window.__dr.beat] || PUBLIC) return;
    if (location.hash === '#again' && mode !== 'back') go('back');
  });
  // any link with #again (emails, texts, the van QR later) opens Start in returning mode (not in public mode: decision 9)
  if (location.hash === '#again' && !PUBLIC) go('back', { snap: true });


  // the controls that act on the picture (DESIGN-R3 section 1). A test fills the required fields with made-up
  // values; the prototype sends nothing. The lantern (lit on the first tap in the form) stays a quiet touch.
  const DAY = "new Date(Date.now()+7*864e5).toISOString().slice(0,10)";
  const FILL = "(function(){var f=document.getElementById('start-form').elements;f.first.value='Test';f.last.value='Person';f.phone.value='2065550100';" +
    "f.message.value='A test.';f.street.value='1 Test St';f.zip.value='98126';f.day.value=" + DAY + ";f.heard.value='Google Search';f.phone.dispatchEvent(new Event('input',{bubbles:true}))})();";
  const FILL_BACK = "(function(){var f=document.getElementById('again-form').elements;f.need[0].checked=true;f.name.value='Test Person';f.contact.value='2065550100';" +
    "f.contact.dispatchEvent(new Event('input',{bubbles:true}))})();";
  window.__dr.switches = [
    { id: 'send', control: '#start-form .send-btn',
      from: FILL + "__dr.go('lit',{snap:true});scrollTo(0,0)", says: 'We have it',
      change: 'the page returns to the gate; the mailbox flag goes up, the gold gate swings open and Stan steps into the gateway and waves' },
    { id: 'returning-on', control: '#mode-back',
      from: "__dr.go('rest',{snap:true});scrollTo(0,0)", says: 'A shorter form',
      change: 'the lantern lights, the gold gate swings open toward you, Austin turns and waves, and the camera moves in to the gate and the mailbox' },
    { id: 'returning-off', control: '#mode-first',
      from: "__dr.go('back',{snap:true});scrollTo(0,0)", says: 'Tell us about your project',
      change: 'the gate swings shut, the lantern goes out, Austin goes back to his phone and the camera pulls back' },
    { id: 'returning-send', control: '#again-form .send-btn',
      from: "__dr.go('back',{snap:true});" + FILL_BACK + "scrollTo(0,0)", says: 'We have it',
      change: 'the mailbox flag goes up, Austin holds up a folder and Stan steps into the open gateway and waves' },
  ];

  // lit: the first focus or change in any field turns the lantern on
  const light = () => { if (window.__dr.beat === 'rest') emit('lit'); };
  form.addEventListener('focusin', light);
  form.addEventListener('change', light);
  form.addEventListener('input', light);

  // validation runs before the browser validates; a submit that skipped the buttons is held here, before
  // site.js's handler; the prototype sends nothing
  document.querySelectorAll('button[type="submit"], input[type="submit"]').forEach((btn) => {
    if (btn.form !== form && btn.form !== again) return;
    btn.addEventListener('click', (e) => {
      if (btn.form === form) check(); else checkAgain();
      if (e.isTrusted) window.DRSound?.play(btn.form.checkValidity() ? 'set' : 'knock');
    });
  });
  for (const current of [form, again]) {
    // Native validation can prevent submit entirely, including on Enter.
    current.addEventListener('invalid', (e) => {
      if (e.isTrusted || navigator.userActivation?.isActive) window.DRSound?.play('knock');
    }, true);
    current.addEventListener('submit', (e) => {
      if (current === form) check(); else checkAgain();
      if (current.checkValidity()) return;
      e.preventDefault(); e.stopImmediatePropagation();
      window.DRSound?.play('knock');
      current.reportValidity();
    }, true);
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    go('sent');
    window.DRSound?.play('chime', { delayOkMs: 120 });
  });
  again.addEventListener('submit', (e) => {
    e.preventDefault();
    keep(A.remember.checked ? { first: val(A.name).split(/\s+/)[0], contact: val(A.contact) } : null);
    go('back-sent');
    window.DRSound?.play('chime', { delayOkMs: 120 });
  });
  check(); checkAgain(); ticks(); renderPhotos();
})();
