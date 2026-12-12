/* js/ask.js: the "Ask a question" chat panel (2026-12-11).

   Every element marked data-ask-open opens it. The loader at the end of js/site.js asks for this file when one of them is
   pressed; without it each one is the link it is in the markup (the Contact page).

   Who answers: DuetRight's agent at ElevenLabs, through their own browser library (js/el-client-1.42.0.js, the official
   @elevenlabs/client 1.42.0 file, unchanged, MIT). The agent is public and only takes connections from the sites on its own
   allowlist, so there is no key here. The library is asked for when the panel opens, and nothing is sent to ElevenLabs
   before the visitor sends a first message (or taps "Talk instead", which is also when the browser asks for the microphone).

   What the visitor is told: the notice is the first thing in the panel, before any conversation exists.

   What is kept: nothing. The conversation lives in this page's memory and is gone with the page. What is said never goes to
   analytics (events say only that something happened), never into an attribute, and the panel carries data-clarity-mask,
   so the session recorder masks it. The text box belongs to no form, so GA4 has no form to count.

   How the panel opens, closes, follows a phone's keyboard and keeps the page behind it still: the same way as the
   returning-client panel. js/returning.js says why each of those steps is there. */
(() => {
  'use strict';
  const api = (window.DRASK = window.DRASK || {});
  if (api.open) return;                                  // already here

  const AGENT = 'agent_4901m9g756bvffnsscn5ts2qf1q8';
  const SDK = 'https://duetright.github.io/3d-site/r/20261211-8/js/el-client-1.42.0.js?v=00d4bd98';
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

  const track = (what, more) => { try { if (typeof window.gtag === 'function') window.gtag('event', 'ask_' + what, Object.assign({ link_location: place || 'link' }, more)); } catch (e) { /* measuring never breaks the panel */ } };

  // ---------- files ----------
  let cssReady = null, sdkReady = null;
  const loadCss = () => (cssReady = cssReady || new Promise((resolve) => {
    const l = doc.createElement('link');
    l.rel = 'stylesheet'; l.href = 'https://duetright.github.io/3d-site/r/20261211-8/css/ask.css?v=e4eea6b3';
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
  const plain = (t) => String(t == null ? '' : t).replace(/\r\n?/g, '\n').replace(/\*\*(.+?)\*\*/g, '$1').replace(/\n{3,}/g, '\n\n').trim();
  function bubble(who, text, before) {
    const el = doc.createElement('div'), sr = doc.createElement('span');
    el.className = 'aq-msg ' + (who === 'you' ? 'is-you' : 'is-us');
    sr.className = 'aq-sr'; sr.textContent = who === 'you' ? 'You: ' : 'Morgan: ';
    el.append(sr, plain(text));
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
  const canTalk = !!(window.AudioContext && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  // lets go of the session that is live or still being set up; a late one ends itself when it arrives (connect())
  function drop() {
    turn++; clearTimeout(lingerT);
    const c = conv; conv = null; onFirst = null;
    if (c) { try { Promise.resolve(c.endSession()).catch(() => {}); } catch (e) { /* already gone */ } }
    if (root) { setWaiting(false); voiceUi(null); }
  }
  function connect(kind) {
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
    setWaiting(false);
    bubble('us', text);
  }
  function ended(d) {
    const was = waiting, spoke = mode === 'voice';
    conv = null; turn++;
    setWaiting(false); voiceUi(null);
    if (was || d.reason === 'error') unavailable('dropped');
    else line(spoke ? 'The call has ended. You can keep typing here.' : 'This chat has ended. Send another message to start a new one.');
  }
  // the words go back into the box, so trying again is one press
  const giveBack = (el, text) => { el.remove(); input.value = input.value.trim() ? text + '\n' + input.value : text; grow(); };

  async function send() {
    const text = input.value.trim();
    if (waiting || !text) { if (!text) input.focus({ preventScroll: true }); return; }
    const off = log.querySelector('.aq-off'); if (off) off.remove();
    const mine = bubble('you', text);
    input.value = ''; grow(); setWaiting(true);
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
    const off = log.querySelector('.aq-off'); if (off) off.remove();
    voiceUi('wait'); voiceBar.querySelector('button').focus({ preventScroll: true });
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
      + `<div class="aq-foot"><button class="aq-link" type="button" data-aq-note><span>Already a client? <b>Send the team a note</b></span></button><button class="aq-link aq-talk" type="button" data-aq-talk>${svg('mic')}Talk instead</button></div>`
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
      if (t.hasAttribute('data-aq-close')) close();
      else if (t.hasAttribute('data-aq-send')) send();
      else if (t.hasAttribute('data-aq-talk')) { track('talk'); talk(); }
      else if (t.hasAttribute('data-aq-end')) hangUp();
      else note();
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
  const pickLayout = () => (window.innerWidth <= 760 || window.innerHeight <= 500 ? 'sheet' : opener && opener.closest('.site-header') && shown(opener) && inView(opener) ? 'pop' : 'card');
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
  const barAsk = () => [...doc.querySelectorAll('.site-header [data-ask-open]')].find(shown) || null;
  function open(from) {
    if (isOpen || busy) return;
    busy = true;
    const from0 = from && from.nodeType === 1 ? from : null;
    place = from0 ? from0.getAttribute('data-ask-place') || 'page' : 'link';
    const menu = doc.querySelector('.site-header.open .menu-btn');
    if (menu) menu.click();
    opener = from0 && shown(from0) ? from0 : barAsk() || from0;
    loadCss().then((ok) => {
      busy = false;
      if (!ok) { if (from0 && from0.href) location.href = from0.href; return; }
      build();
      clearTimeout(hideT); clearTimeout(backT); clearTimeout(lingerT);
      if (panned) pageBack();
      pageY = window.scrollY; isOpen = true;
      lastW = window.innerWidth; layout = pickLayout();
      root.setAttribute('data-aq-layout', layout);
      root.hidden = false;
      lock(true); fit();
      if (log.querySelector('.aq-msg')) toEnd();
      if (opener) { opener.setAttribute('role', 'button'); opener.setAttribute('aria-haspopup', 'dialog'); opener.setAttribute('aria-expanded', 'true'); }
      void root.offsetWidth;
      root.classList.add('is-open');
      // a computer starts in the box; a phone or a tablet starts at the title, so its keyboard does not cover the notice
      (TOUCH ? root.querySelector('.aq-title') : input).focus({ preventScroll: true });
      loadSdk().catch(() => {});                          // ready by the time the question is typed; Send asks again if this failed
      track('open');
    });
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    if (mode === 'voice') drop();                         // nobody is listened to behind a closed panel
    else if (conv || waiting) lingerT = setTimeout(drop, LINGER_MS);
    root.classList.remove('is-open', 'is-keys');
    under.hidden = true;
    lock(false);
    hideT = setTimeout(() => { root.hidden = true; }, 320);
    if (opener) opener.setAttribute('aria-expanded', 'false');
    const back = [opener, barAsk(), doc.querySelector('.menu-btn')].find(shown);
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
  function note() {
    track('note');
    close();
    const key = [...doc.querySelectorAll('.site-header [data-rc-open]'), ...doc.querySelectorAll('[data-rc-open]')].find(shown) || doc.querySelector('[data-rc-open]');
    if (key) key.click();
  }

  doc.addEventListener('keydown', (e) => {
    if (!isOpen) {
      const k = e.key === ' ' && e.target.closest ? e.target.closest('[data-ask-open]') : null;
      if (k) { e.preventDefault(); open(k); }
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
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
    open(k);
  });
  window.addEventListener('resize', fit);
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', fit); window.visualViewport.addEventListener('scroll', fit); }
  window.addEventListener('scroll', () => { if (isOpen) placeUnder(); }, { passive: true });
  window.addEventListener('pagehide', drop);

  api.open = open;
  api.close = close;
  if (api.held) { const k = api.held; api.held = null; open(k); }
})();
