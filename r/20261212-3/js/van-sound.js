// js/van-sound.js: the van page's sound (plan: qa/work/van-sound/sound-plan.md): the opening, the button, the engine, the
// cue table. Sound starts by itself where the browser lets a page play before a touch (Angelo 12/12: "it should play
// automatically"). iPhones, and Chrome on a first visit, never do: there the opening asks for the one touch, "Tap to
// start". Nobody taps: it lifts, the show runs silent, and the first tap on the story turns the sound on. page-van.js
// calls window.__dr.sound from its own moves, so a sound starts with the move it belongs to; every call does nothing
// while sound is off.
(() => {
  const section = document.querySelector('[data-v2-story]'), btn = section && section.querySelector('[data-van-sound]');
  const D = window.__dr;
  if (!btn || !D) return;
  const main = document.getElementById('main');

  // file: [url, gain, stop] (stop = seconds into the file where the door shuts, the board knocks, the glass clinks)
  const F = {
    'ferry-near': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/ferry-near.mp3?v=1987b93c', 0.8],
    'vo-arrive': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/vo-arrive.mp3?v=1e046d56', 1],
    'van-door-up': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/van-door-up.mp3?v=10bcd4c2', 1, 1.26],
    'music-soft': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/music-soft.mp3?v=418b39b2', 0.22],
    'sound-ambience': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/sound-ambience.mp3?v=eb250f41', 0.55],
    'van-runner': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/van-runner.mp3?v=e3810299', 0.9, 0.785],
    'board-set': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/board-set.mp3?v=8533405b', 1, 0.9],
    'tile-tap': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/tile-tap.mp3?v=55a52437', 0.98, 0.03],
    'tile-tap-b': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/tile-tap-b.mp3?v=f3ef25f3', 1, 0.02],
    'glass-slide': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/glass-slide.mp3?v=12f68740', 1, 0.82],
    'water-on': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/water-on.mp3?v=7d6b3116', 0.82, 0.465],
    'shower': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/shower.mp3?v=cc05052a', 0.25],
    'vo-done': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/vo-done.mp3?v=301cc45f', 1],
    'vo-build': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/vo-build.mp3?v=b8ab1775', 1],
    'wash-out': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/wash-out.mp3?v=a8d8c148', 0.8, 0.28],
    'crates-slide': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/crates-slide.mp3?v=2a407138', 1, 1.495],
    'vo-crates': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/vo-crates.mp3?v=0aa91c38', 1],
    'crate-open': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/crate-open.mp3?v=88d4017c', 0.92, 0.39],
    'vo-bathrooms': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/vo-bathrooms.mp3?v=17360397', 1],
    'vo-tile': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/vo-tile.mp3?v=832c9424', 1],
    'ferry-far': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/ferry-far.mp3?v=d3496d3e', 0.45],
    'vo-home': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/vo-home.mp3?v=c1456276', 1],
    'van-door-down': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/van-door-down.mp3?v=4275a60c', 1, 0.8],
    'vo-wink': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/vo-wink.mp3?v=bea49c69', 1],
    'vo-close': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/vo-close.mp3?v=f3b68bd3', 1],
    'vo-replay': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/vo-replay.mp3?v=934fc590', 1],
    'pop': ['https://duetright.github.io/3d-site/r/20261212-3/assets/audio/van/pop.mp3?v=a81c21e0', 0.7],
  };
  // the build: [sound, clock value its stop lands on]. The door, the board and the glass ease out and look finished
  // about 0.2 s before their clock end, so their stops land a little before it
  const BUILD = [['van-door-up', 0.86], ['van-runner', 1.46], ['board-set', 2.61], ['tile-tap', 3.45], ['tile-tap-b', 3.65], ['tile-tap', 3.85], ['glass-slide', 4.42], ['water-on', 4.85]];
  const LEVEL = { crates: [0.22, 0.3], turn: [0.28, 0.3] }, USUAL = [0.22, 0.55]; // song, ambience by beat

  let ctx = null, master = null, bed = null, fx = null, voice = null;
  let state = 'ask';                    // ask (not started yet), on, off (muted, or paused by a hidden tab)
  let held = false;                     // a panel (Ask a question, Returning client) is open over the page
  const buf = {}, loops = {}, said = new Set(), shots = [], log = [];
  const on = () => state === 'on' && !held;
  const now = () => ctx.currentTime;
  const ramp = (p, v, s) => { const t = now(), a = p.value; p.cancelScheduledValues(t); p.setValueAtTime(a, t); p.linearRampToValueAtTime(v, t + s); };
  const note = (name) => { log.push({ name, t: +(performance.now() / 1000).toFixed(3), clock: D.clock == null ? null : +D.clock.toFixed(3), beat: D.beat }); };

  // ---------- files: the horn, line 1 and the door first, then the song and the ambience, then the rest in tour order ----------
  async function get(name) {
    try {
      const r = await fetch(F[name][0]);
      if (!r.ok) return;
      const raw = await r.arrayBuffer();
      buf[name] = await new Promise((ok, no) => ctx.decodeAudioData(raw, ok, no));
      if (want[name]) { const w = want[name]; delete want[name]; w(); }
    } catch (e) { /* that sound stays silent */ }
  }
  const want = {}, all = Object.keys(F);
  const when = (name, fn) => { if (buf[name]) fn(); else want[name] = fn; };
  let first3 = null, lead = null;       // lead: the horn, line 1 and the door are in, or 3 s have passed (a slow connection)
  const soon = () => (first3 ||= Promise.all(all.slice(0, 3).map(get)));
  async function load() {
    lead = Promise.race([soon(), new Promise((r) => setTimeout(r, 3000))]);
    await first3;
    await Promise.all(all.slice(3, 5).map(get));
    for (let i = 5; i < all.length; i += 4) await Promise.all(all.slice(i, i + 4).map(get));
  }

  // ---------- the engine ----------
  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    // the limiter; the browser's compressor adds make-up gain (1.7 dB at these numbers), the last gain takes it off
    const out = gain(0.821, ctx.destination), lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12;
    lim.connect(out);
    master = gain(1, lim); bed = gain(1, master); fx = gain(1, master); voice = gain(1, master);
    ctx.onstatechange = () => { if (state === 'on' && !held && ctx.state !== 'running' && ctx.state !== 'closed') pauseAll(); }; // a phone call
  }
  function source(name, to, gain, at = 0, skip = 0, loop = false) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), t = now() + at;
    s.buffer = buf[name]; s.loop = loop;
    g.gain.value = gain;
    if (skip > 0.01) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.04); }
    s.connect(g); g.connect(to); s.start(t, skip);
    return { name, s, g, end: t + s.buffer.duration - skip };
  }
  const cut = (x, s) => { ramp(x.g.gain, 0, s); try { x.s.stop(now() + s + 0.05); } catch (e) { /* over already */ } x.end = now(); };
  // hit(name, land): the file's stop falls `land` seconds from now: it starts late, or that much into the file.
  // At most two at once; half as loud when its stop falls under a spoken line
  function hit(name, land) {
    if (!on() || !buf[name]) return;
    const [, gain, stop = 0] = F[name], d = (land == null ? stop : land) - stop, at = Math.max(0, d), t = now();
    for (let i = shots.length - 1; i >= 0; i--) if (shots[i].end <= t) shots.splice(i, 1);
    if (shots.length > 1) cut(shots.shift(), 0.08);
    const under = talk && talk.end > t + at + stop;
    shots.push(source(name, fx, gain * (under ? 0.5 : 1), at, Math.max(0, -d)));
    note(name);
  }
  // one-off sounds outside the two-at-once rule: the ferry horns, the pop
  function play(name) { if (on() && buf[name]) { source(name, fx, F[name][1]); note(name); } }
  function loop(name, level, fade, skip = 0) {
    const L = loops[name] || (loops[name] = { level: 0, x: null });
    L.level = level;
    if (!ctx) return;
    if (L.x) { ramp(L.x.g.gain, level, fade); return; }
    if (level > 0) when(name, () => { if (L.x || !L.level) return; L.x = source(name, bed, 0, 0, skip, true); ramp(L.x.g.gain, L.level, fade); note(name); });
  }

  // ---------- Stan's lines: one at a time, each once a visit; the song and the ambience dip under them ----------
  let talk = null, next = null, nt = 0;
  // say(line, { delay, ok, polite, then }): ok() false at its turn = the moment has passed; polite = never cuts another line
  function say(name, o = {}) {
    if (!on()) return;
    if (said.has(name)) { if (o.then) say(o.then, { ok: o.ok }); return; }
    next = { name, o, due: now() + (o.delay || 0) };
    clearTimeout(nt); nt = setTimeout(turn, (o.delay || 0) * 1000);
  }
  function turn() {
    const n = next;
    if (!n) return;
    const again = (s) => { clearTimeout(nt); nt = setTimeout(turn, s * 1000); };
    if (!on() || (n.o.ok && !n.o.ok())) { next = null; return; }
    const left = talk ? talk.end - now() : 0;
    if (left > 0) {
      if (left <= 1.5) return again(left + 0.12);
      if (n.o.polite) { next = null; return; }
      cut(talk, 0.2); talk = null;
      return again(0.22);
    }
    if (!buf[n.name]) { if (now() - n.due > 4) { next = null; duck(false); } else again(0.1); return; }
    next = null; said.add(n.name);
    const me = talk = source(n.name, voice, F[n.name][1]);
    note(n.name); duck(true);
    me.s.onended = () => {
      if (talk !== me) return;
      talk = null;
      if (!next) duck(false);
      if (n.o.then) say(n.o.then, { delay: 0.3, ok: n.o.ok });
    };
  }
  function line(beat) {
    const l = { build: ['vo-build', 0.35], crates: ['vo-crates', 0.35], near: ['vo-home', 1.2] }[beat];
    if (l) say(l[0], { delay: l[1], ok: () => D.beat === beat });
  }
  const duck = (yes) => ramp(bed.gain, yes ? 0.4 : 1, yes ? 0.15 : 0.6);
  function hush() { clearTimeout(nt); next = null; if (talk) { cut(talk, 0.2); talk = null; } duck(false); }

  // ---------- the button: a chip in the sky's corner ----------
  const root = document.documentElement, label = btn.querySelector('.vs-t');
  function paint() {
    btn.dataset.state = state;
    btn.setAttribute('aria-pressed', String(state === 'on'));
    label.textContent = state === 'on' ? 'Sound on' : state === 'off' ? 'Sound off' : 'Tap for sound';
  }
  const tell = (name, data) => { try { if (typeof window.gtag === 'function') window.gtag('event', name, data); } catch (e) { /* no analytics */ } };

  // ---------- the opening: "Tap to start" over the first view (the look script in van.html has it up at the first paint) ----------
  const cover = section.querySelector('.van-open'), HOLD = 8000; // ms it waits for a tap; then the show starts without sound
  const opening = () => root.getAttribute('data-van-open') === 'up';
  // lift(how): tap, auto (the browser lets us play), quiet (Start without sound), wait (nobody tapped), scroll, stills
  function lift(how) {
    if (!opening()) return;
    root.setAttribute('data-van-open', 'lift');           // it fades (page-van.css), and still takes the second tap of a double tap
    setTimeout(() => root.removeAttribute('data-van-open'), 800);
    if (cover && cover.contains(document.activeElement)) btn.focus({ preventScroll: true });
    tell('van_open_' + how, { ms: Math.round(performance.now()) });
    if (/^(quiet|wait|scroll)$/.test(how)) section.dispatchEvent(new CustomEvent('dr:start', { detail: how }));
  }
  // a hidden tab or an open panel holds it, and 4 s more once that is over
  let wt = 0, under = false;
  const wait = (ms) => { clearTimeout(wt); wt = setTimeout(() => {
    if (!opening()) return;
    if (document.hidden || (main && main.closest('[inert]'))) { under = true; wait(400); } else if (under) { under = false; wait(4000); } else lift('wait');
  }, ms); };
  const session = (type) => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) { /* older phones */ } };
  function levels(fade) { const L = LEVEL[D.beat] || USUAL; loop('music-soft', L[0], fade); loop('sound-ambience', L[1], fade, 21); }
  // muted with the button: this tab remembers, so a reload stays quiet until a tap
  const MUTE = 'dr-van-sound';
  let muted = false;
  try { muted = sessionStorage.getItem(MUTE) === 'off'; } catch (e) { /* no storage */ }
  const keep = (off) => { muted = off; try { if (off) sessionStorage.setItem(MUTE, 'off'); else sessionStorage.removeItem(MUTE); } catch (e) { /* no storage */ } };
  // start(how): open (the opening), auto (by itself), tap (the first tap on the story), drag (a drag or a turn button: join
  // in, no new show), button
  function start(how) {
    const first = state === 'ask';
    if (first && !lead) load();
    state = 'on'; session('playback');                      // iPhone: plays with the ring switch on silent, like a video
    ctx.resume();
    ramp(master.gain, 1, 0.1);
    levels(2);
    if (first && D.beat === 'arrive' && how !== 'drag') {   // the show, from the top
      api.tapAt = performance.now();
      api.ready = lead.then(() => { api.tapAt = performance.now(); play('ferry-near'); say('vo-arrive', { delay: 1.4, ok: () => D.beat === 'arrive' }); });
      section.dispatchEvent(new CustomEvent('dr:sound'));
    } else if (!first) play('pop');
    else line(D.beat);                                      // joined on the way: this stop's line
    if (api.wet) loop('shower', F.shower[1], 0.6);
    shown(how, first);
  }
  function shown(how, first) {
    paint(); lift(how === 'auto' ? how : 'tap');
    tell('van_sound', { state, beat: D.beat, first, how });
  }
  function tap(how) {
    if (state === 'on') { state = 'off'; keep(true); hush(); ramp(master.gain, 0, 0.25); shown(how, false); return; } // quiet within 0.25 s
    if (!ctx) { try { build(); } catch (e) { btn.hidden = true; lift('quiet'); return; } }
    keep(false); start(how);
  }
  btn.addEventListener('click', () => tap('button'));
  if (cover) {
    cover.querySelector('[data-van-go]').addEventListener('click', () => { if (opening()) tap('open'); });
    cover.querySelector('[data-van-quiet]').addEventListener('click', () => { if (opening()) { keep(true); lift('quiet'); } });
    const away = () => { if (scrollY > 2) lift('scroll'); };
    addEventListener('scroll', away, { passive: true }); away();   // a reload halfway down the page is there already
    setTimeout(() => wait(0), 14000);   // the 3D never came: the picture and the words are the page
  }

  // ---------- without the button ----------
  const armed = () => state === 'ask' && !muted && !!main && !main.closest('[inert]') && !/\b(motion-off|no-webgl|dr-stills)\b/.test(root.className);
  // does the browser let the page play now? A context that gets to run says yes. Called inside the touch's own event
  const allowed = (ms) => new Promise((ok) => {
    const t0 = performance.now(), look = () => (ctx.state === 'running' ? ok(true) : performance.now() - t0 > ms ? ok(false) : setTimeout(look, 20));
    try { if (!ctx) build(); ctx.resume().catch(() => {}); look(); } catch (e) { ok(false); }
  });
  // by itself: asked once the page has loaded and is in front (not after Back, not while Chrome pre-loads it); the show
  // starts when the scene is up
  let may = false, up = false, gone = false;
  const byItself = () => { if (gone || !may || !up || document.hidden || !armed() || D.beat !== 'arrive') return false; start('auto'); return true; };
  const askNow = async () => {
    if (gone || may || document.hidden || !armed() || (performance.getEntriesByType('navigation')[0] || {}).type === 'back_forward') return;
    const yes = await allowed(400);
    if (!armed()) return;
    if (!yes) { if (opening() && !(navigator.connection || {}).saveData) soon(); return; }   // the horn and the hello are there when the tap comes
    may = true; if (!lead) load(); byItself();
  };
  if (document.readyState === 'complete') askNow(); else addEventListener('load', () => setTimeout(askNow), { once: true });
  // the first touch on the story: a tap is the button (links, and Stop the tour, keep their own job); a drag joins in
  let from = null, trying = false;
  async function touched(e) {
    const t = e.target, c = t.closest && t.closest('a, button, input, select, textarea, label');
    if (trying) { if (ctx) ctx.resume().catch(() => {}); return; }   // the click that follows a touchend: one more try for the same tap
    if (!t.closest || !armed() || (c && !c.matches('[data-crate], [data-van-turn], [data-van-again]'))) return;
    const at = spot(e), f = from, drag = !f || Math.hypot(at.x - f.x, at.y - f.y) > 10 || !!(c && c.matches('[data-van-turn]'));
    trying = true;
    if (!drag) session('playback');
    const yes = await allowed(drag ? 250 : 800);
    trying = false;
    if (!yes || !armed()) { if (state === 'ask') session('auto'); return; }
    const join = drag || (D.beat === 'arrive' && !t.closest('.stage') && !/^(wait|runn)ing$/.test(D.tour.state));
    start(join ? 'drag' : 'tap');
    if (f && D.chosen !== f.was) api.crate(['bathrooms', 'kitchens', 'tile'].indexOf(D.chosen));   // the tap opened a crate: its line
  }
  // the tour goes on under a tap that may turn the sound on; a drag or a scroll still stops it (page-van.js asks holds)
  let tap0 = null;
  const spot = (e) => { const p = e.changedTouches ? e.changedTouches[0] : e; return { x: p.clientX, y: p.clientY }; };
  const moved = () => { if (tap0) { tap0 = null; section.dispatchEvent(new CustomEvent('dr:moved')); } };
  function holds(e) {
    const t = e.target;
    if (!/^(pointerdown|touchstart)$/.test(e.type) || !t || !t.closest || !section.contains(t) || t.closest('a, button') || !armed()) return false;
    tap0 ||= spot(e);
    return true;
  }
  for (const n of ['pointermove', 'touchmove']) addEventListener(n, (e) => { if (!tap0) return; const p = spot(e); if (Math.hypot(p.x - tap0.x, p.y - tap0.y) > 10) moved(); }, { capture: true, passive: true });
  addEventListener('pointercancel', moved, true);
  for (const n of ['pointerup', 'touchend']) addEventListener(n, () => { tap0 = null; }, { capture: true, passive: true });
  for (const n of ['touchstart', 'mousedown']) section.addEventListener(n, (e) => { from = { ...spot(e), was: D.chosen }; }, { capture: true, passive: true });
  section.addEventListener('touchend', touched, { capture: true, passive: true });   // an iPhone counts this one, and sends no click for plain words
  section.addEventListener('click', (e) => { if (e.detail) touched(e); }, true);     // detail 0: the keyboard, or our own click()

  // a hidden tab or a locked phone: everything stops and waits for the next tap
  function pauseAll() { if (state !== 'on') return; hush(); state = 'off'; master.gain.cancelScheduledValues(0); master.gain.value = 0; ctx.suspend(); paint(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseAll(); else if (may) byItself(); else askNow(); });
  addEventListener('pagehide', () => { gone = true; pauseAll(); });   // Back can bring this very page back: then nothing starts by itself
  // a panel over the page (it can listen and speak itself): the page goes quiet and gives the microphone back
  if (main) new MutationObserver(() => {
    const h = !!main.closest('[inert]');   // on the live site the panel marks a parent of #main, not #main itself
    if (!ctx || h === held) return;
    if (h) { if (state === 'on') hush(); held = true; ctx.suspend(); session('auto'); }
    else { held = false; if (state === 'on') { session('playback'); ctx.resume(); } }
  }).observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['inert'] });

  const api = D.sound = {
    tapAt: 0, ready: null, wet: false, log, hit, play, say, lift,
    get on() { return on(); },
    get state() { return state; },
    armed, holds,                        // armed(): the next tap on the story turns the sound on
    get opening() { return opening(); },
    // the scene is up: true if the sound started by itself, or the opening is up (it starts the show, with a tap or without)
    auto() { up = true; if (byItself()) return true; if (scrollY > 2) lift('scroll'); if (!opening()) return false; wait(Math.max(2500, HOLD - performance.now())); return true; },
    get ctx() { return ctx; },
    // a line is playing, or due: the tour waits for it (plus 0.3 s)
    busy: () => on() && ctx.state === 'running' && (!!next || (!!talk && talk.end + 0.3 > now())),
    // the build clock went from a to b (one unit = tempo seconds)
    clock(a, b, tempo) {
      if (!on()) return;
      for (const [name, land] of BUILD) { const t = Math.max(0, land - (F[name][2] || 0) / tempo); if ((a < t || (a === 0 && t === 0)) && b >= t) hit(name, (land - b) * tempo); }
    },
    built: () => say('vo-done', { delay: 0.1, polite: true, ok: () => D.beat === 'arrive' || D.beat === 'build' }),
    beat(name, snap) {
      if (name !== 'arrive') lift('scroll');
      if (state === 'ask') return;
      levels(1.2);
      if (!snap) line(name);
    },
    crate(i) { hit('crate-open'); const l = [['vo-bathrooms'], 0, ['vo-tile']][i]; if (l) say(l[0], { ok: () => D.beat === 'crates' }); },
    wink: () => say('vo-wink', { then: 'vo-close', ok: () => D.beat === 'turn' }),
    water(yes) { if (yes === api.wet) return; api.wet = yes; if (state !== 'ask') loop('shower', yes ? F.shower[1] : 0, yes ? 0.4 : 0.35); },
  };
  // the 3D gave way to the stills (a slow phone, a lost context): the button is gone, so the sound goes too
  const flat = () => { if (/\b(motion-off|no-webgl|dr-stills)\b/.test(root.className)) { pauseAll(); lift('stills'); } };
  new MutationObserver(flat).observe(root, { attributes: true, attributeFilter: ['class', 'data-van-open'] });
  flat();
  paint();
})();
