// Short material sounds for deliberate 3D choices. The van has its own soundtrack and controls.
(() => {
  const isVan = () => document.body?.classList.contains('page-van') || document.querySelector('[data-van-sound]');
  if (isVan() || window.DRSFX) return;
  const BASE = ((document.currentScript && document.currentScript.src) || (document.querySelector('script[src*="/js/"]') && document.querySelector('script[src*="/js/"]').src) || 'https://duetright.github.io/3d-site/r/20261212-6/js/site-sfx.js').replace(/\/js\/[^/]+(?:\?.*)?$/, '/');

  const _map = {
    tile:  { url: BASE + 'assets/audio/van/tile-tap.mp3?v=e2a2b0f5', gain: 0.30,
             alt: BASE + 'assets/audio/van/tile-tap-b.mp3?v=f7da706f' },
    glass: { url: BASE + 'assets/audio/van/glass-slide.mp3?v=f08632c1', gain: 0.24, stop: 0.55 },
    board: { url: BASE + 'assets/audio/van/board-set.mp3?v=2757ea85', gain: 0.28, stop: 0.55 },
    water: { url: BASE + 'assets/audio/van/water-on.mp3?v=0473861d', gain: 0.22, stop: 0.48 },
    wash:  { url: BASE + 'assets/audio/van/wash-out.mp3?v=f6475fec', gain: 0.26, stop: 0.45 },
    latch: { url: BASE + 'assets/audio/van/crate-open.mp3?v=5f774e2b', gain: 0.25, stop: 0.40 },
    pin:   { url: BASE + 'assets/audio/van/pop.mp3?v=9d2b8968', gain: 0.26 },
  };

  const root = document.documentElement;
  let enabled = false, gesture = false, held = false, gone = false, alternate = false;
  let ctx, master, filter, button, label, audible;
  try { enabled = localStorage.getItem('dr-sfx') === 'on'; } catch { /* private browsing */ }
  const on = () => enabled && !held && !gone && !document.hidden && !root.classList.contains('motion-off');
  const buffers = new Map(), last = new Map(), playing = new Set();

  function sync() {
    held = !!document.querySelector('#main[inert], [inert] #main, .dr3d[inert], [inert] .dr3d');
    if (audible === on()) return; // the story rail also changes inert as it scrolls
    audible = on();
    if (!audible) {
      last.clear(); // also invalidate any clicks still waiting on a download
      for (const source of playing) {
        try { source.stop(ctx.currentTime + (document.hidden ? 0 : 0.06)); } catch { /* already ended */ }
      }
      playing.clear();
    }
    if (master && !gone) master.gain.setTargetAtTime(audible ? 1 : 0, ctx.currentTime, 0.012);
  }

  function set(value) {
    enabled = !!value;
    if (!enabled) gesture = false;
    try { localStorage.setItem('dr-sfx', enabled ? 'on' : 'off'); } catch { /* keep the in-page setting */ }
    sync();
    paint();
  }

  function load(url) {
    if (!buffers.has(url)) {
      const pending = fetch(url).then(response => {
        if (!response.ok) throw new Error('Unavailable sound');
        return response.arrayBuffer();
      }).then(raw => ctx.decodeAudioData(raw)).catch(error => {
        buffers.delete(url); // allow a retry on the next deliberate choice
        throw error;
      });
      buffers.set(url, pending);
    }
    return buffers.get(url);
  }

  async function play(name) {
    if (!gesture || !on() || !Object.hasOwn(_map, name)) return;
    const at = performance.now();
    if (at - (last.get(name)?.at ?? -Infinity) < 120) return;
    const hit = { at };
    last.set(name, hit);
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain();
        filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 5500;
        filter.Q.value = -3;
        filter.connect(master);
        master.connect(ctx.destination);
      }
      const cue = _map[name], url = cue.alt && alternate ? cue.alt : cue.url;
      if (cue.alt) alternate = !alternate;
      const resume = ctx.state === 'running' ? null : ctx.resume();
      const [buffer] = await Promise.all([load(url), resume]);
      if (!on() || last.get(name) !== hit || performance.now() - at > 600) return;
      const source = ctx.createBufferSource(), gain = ctx.createGain(), t = ctx.currentTime;
      source.buffer = buffer;
      source.connect(gain);
      gain.connect(filter);
      gain.gain.value = cue.gain;
      if (cue.stop) {
        const end = t + Math.min(cue.stop, buffer.duration);
        gain.gain.setValueAtTime(cue.gain, Math.max(t, end - 0.06));
        gain.gain.linearRampToValueAtTime(0, end);
        source.start(t);
        source.stop(end);
      } else source.start(t);
      playing.add(source);
      source.onended = () => {
        playing.delete(source);
        try { source.disconnect(); gain.disconnect(); } catch {}
      };
    } catch { /* Audio is optional. A failed cue must never interrupt the controls. */ }
  }

  function material(key) {
    switch (key) {
      case 'subway': case 'tile': return 'tile';
      case 'glass': case 'pony': return 'glass';
      case 'layers': case 'membrane': case 'sealed': case 'reveal': case 'compare': return 'wash';
      case 'leak': case 'leaks': case 'water': case 'rain': case 'shower': case 'valve': return 'water';
      case 'repairs': case 'craft': case 'microcement': case 'backsplash': case 'framing':
      case 'curbless': case 'curb': case 'tub': case 'standard': case 'accessible': return 'board';
      case 'lamp': case 'sconces': case 'bright': case 'warm': return 'latch';
      default: return 'pin';
    }
  }

  const excluded = 'a, header, footer, nav, [data-aq-panel], .aq, .rc, [inert], [disabled], [aria-disabled="true"]';
  function cueForElement(el) {
    if (!el?.closest || el.closest(excluded)) return null;
    const choice = el.closest('[data-quiz-peel], [data-quiz-view], [data-quiz-choice], [data-labs-mood], [data-labs-beat], .dr3d-shell-ctrl button[data-dr-variant]');
    if (choice) {
      const d = choice.dataset;
      if ('quizPeel' in d) return 'wash';
      if ('quizView' in d) return 'pin';
      if ('quizChoice' in d) return material(d.quizChoice || d.quizGroup || choice.value);
      if ('labsMood' in d) return 'latch';
      if ('labsBeat' in d) {
        if (['arm', 'make'].includes(d.labsBeat)) return 'latch';
        if (d.labsBeat === 'proving') return 'tile';
        return ['digital', 'crew', 'bench'].includes(d.labsBeat) ? 'pin' : null;
      }
      return material(d.drVariant);
    }

    // A story beat can wrap a whole article. Do not inherit its cue on a link, prose or unrelated button.
    if (!el.closest('#main') || !el.closest('.story, .selector, .hero, [data-v2-story], .beat-hero')) return null;
    const control = el.closest('[data-beat-btn], [data-level], [data-finish], [data-cut], button[data-beat], ' +
      '[role="button"][data-beat], button[data-enc], button[data-water], button[data-turn], button[data-study], ' +
      'button[data-layers], button[data-view], button[data-replay]');
    if (!control) return el.matches('.story [data-beat]') ? material(el.dataset.beat) : null;
    const d = control.dataset;
    if ('water' in d) return 'water';
    if ('layers' in d || 'view' in d || 'replay' in d) return 'wash';
    return material(d.enc || d.study || d.beatBtn || d.level || d.finish || d.cut || d.beat || control.value);
  }

  const previous = new WeakMap();
  function remember(e) {
    if (!e.isTrusted || !on()) return;
    gesture = true;
    if (e.target.matches?.('input[data-dr-reveal]')) previous.set(e.target, Number(e.target.value));
  }

  function paint() {
    if (!button) return;
    button.setAttribute('aria-pressed', String(enabled));
    label.textContent = enabled ? 'Sound FX on' : 'Sound FX off';
  }

  function mount() {
    const stage = document.querySelector('.stage');
    const host = stage || document.querySelector('.dr3d-topic-banner .dr-caption');
    if (!host || gone || button || isVan()) return;
    button = document.createElement('button');
    button.hidden = true; // no unstyled control while the stylesheet is in flight
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = BASE + 'css/site-sfx.css?v=eb12bf64';
    css.onload = () => { button.hidden = false; };
    document.head.append(css);
    button.type = 'button';
    button.className = 'dr-sfx-btn';
    button.setAttribute('data-sfx-toggle', '');
    button.innerHTML = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M3 9h4l5-4v14l-5-4H3z"/><path class="sfx-off" d="m16 10 5 5m0-5-5 5"/><path class="sfx-on" d="M16 8q4 4 0 8m3-11q7 7 0 14"/></svg>';
    label = document.createElement('span');
    button.append(label);
    paint();
    button.addEventListener('click', e => {
      set(!enabled);
      gesture = enabled && e.isTrusted;
    });
    host.append(button);

    const section = stage?.closest('.story');
    if (section && stage.dataset.stage === 'labs') {
      // page-labs dispatches a non-bubbling {name} synchronously from pointerup on the canvas
      // or its capturing stage. DR.story scroll selections bubble and include an index.
      let pick;
      section.addEventListener('pointerup', e => {
        if (e.isTrusted && (e.target === stage || e.target.matches('canvas'))) pick = e;
      }, true);
      section.addEventListener('dr:select', e => {
        if (pick?.eventPhase && !e.bubbles && e.detail?.name && e.detail.index == null) play('latch');
      });
    }
    sync();
  }

  function init() {
    if (isVan() || window.DRSFX) return;
    window.DRSFX = { on, set, play, cueForElement, _map };
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, subtree: true, attributeFilter: ['inert'] });
    const motion = new MutationObserver(sync);
    motion.observe(root, { attributes: true, attributeFilter: ['class'] });
    const late = new MutationObserver(() => { mount(); if (button) late.disconnect(); });
    mount();
    if (!button) {
      sync();
      late.observe(document.body, { childList: true, subtree: true });
    }

    for (const event of ['pointerdown', 'keydown']) document.addEventListener(event, remember, true);
    document.addEventListener('click', e => {
      if (!e.isTrusted || !on()) return;
      gesture = true;
      const cue = cueForElement(e.target);
      if (cue) play(cue);
    }, true);
    document.addEventListener('input', e => {
      const el = e.target;
      if (!e.isTrusted || !el.matches('input[data-dr-reveal]') || el.closest(excluded)) return;
      if (on()) gesture = true;
      const prev = previous.get(el), val = Number(el.value);
      previous.set(el, val);
      if ((prev < 50 && val >= 50) || (prev > 50 && val <= 50)) play('wash');
    }, true);
    document.addEventListener('visibilitychange', () => {
      sync();
      if (document.hidden && ctx && !gone) ctx.suspend().catch(() => {});
    });
    window.addEventListener('pagehide', e => {
      if (e.persisted) return;
      gone = true;
      observer.disconnect();
      motion.disconnect();
      late.disconnect();
      if (ctx) ctx.close().catch(() => {});
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
