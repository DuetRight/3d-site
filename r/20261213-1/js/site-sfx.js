// DuetRight Unified Sound-UX engine (dr-sound v1.0) for duetright-3d-site.
// Classic script: zero inline styles/HTML, zero pre-gesture audio fetches, strict <= -18 dBFS graph.
(() => {
  'use strict';
  const isVan = () => Boolean(document.body?.classList.contains('page-van') || document.querySelector('[data-van-sound]'));
  if (isVan() || window.DRSFX || window.DRSound?.hostOwned) return;

  const BASE = ((document.currentScript && document.currentScript.src) || (document.querySelector('script[src*="/js/"]') && document.querySelector('script[src*="/js/"]').src) || 'https://duetright.github.io/3d-site/r/20261213-1/js/site-sfx.js').replace(/\/js\/[^/]+(?:\?.*)?$/, '/');
  const CSS_VER = '6c66a197';
  const STEMS = {
    'tile-tap':     BASE + 'assets/audio/van/tile-tap.mp3?v=e2a2b0f5',
    'tile-tap-b':   BASE + 'assets/audio/van/tile-tap-b.mp3?v=f7da706f',
    'crate-open':   BASE + 'assets/audio/van/crate-open.mp3?v=5f774e2b',
    'board-set':    BASE + 'assets/audio/van/board-set.mp3?v=2757ea85',
    'glass-slide':  BASE + 'assets/audio/van/glass-slide.mp3?v=f08632c1',
    'wash-out':     BASE + 'assets/audio/van/wash-out.mp3?v=f6475fec',
    'water-on':     BASE + 'assets/audio/van/water-on.mp3?v=0473861d',
    'crates-slide': BASE + 'assets/audio/van/crates-slide.mp3?v=91c20d07',
    'pop':          BASE + 'assets/audio/van/pop.mp3?v=9d2b8968',
  };
  const config = { water: true, crate: false };

  // Stem, cooldown in ms, maximum audible seconds, playback rate, voice trim.
  const cues = {
    tap: ['tile-tap', 110, .2], notch: ['tile-tap-b', 125, .2, 1.25, 10 ** (-8 / 20)],
    set: ['board-set', 120, .55], slide: ['glass-slide', 140, .55],
    settle: ['wash-out', 140, .45], latch: ['crate-open', 130, .4],
    chime: ['pop', 2000, .35], knock: ['board-set', 1500, .14, .78],
    water: ['water-on', 180, .48], wipe: ['wash-out', 160, .6], crate: ['crates-slide', 180, .6],
  }
  const aliases = {
    tile: 'tap', glass: 'slide', board: 'set', wash: 'wipe', pin: 'tap',
    ceramic: 'tap', cedar: 'set', brass: 'latch', brush: 'slide', step: 'notch', send: 'chime', softError: 'knock',
    'tile-tap': 'tap', 'tile-tap-b': 'tap', 'board-set': 'set', 'glass-slide': 'slide',
    'crate-open': 'latch', 'wash-out': 'settle', 'water-on': 'water', 'crates-slide': 'crate', pop: 'chime',
  }
  const instant = ['tile-tap', 'tile-tap-b', 'crate-open']
  const later = ['board-set', 'glass-slide', 'wash-out', 'pop']
  if (config.water) later.push('water-on')
  if (config.crate) later.push('crates-slide')
  const maxVoices = 2, volume = .125
  const key = 'dr-sound', shared = /(^|\.)duetright\.com$/.test(location.hostname)
  const buffers = new Map(), loads = new Map(), times = new Map(), voices = []
  const holds = new Set(), roots = new Set(), media = new Set(), toggles = new Set()
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const saveData = () => navigator.connection?.saveData === true
  const events = new AbortController()
  const { signal } = events
  let ctx, filter, master, mutedOutput, lastCue = null, lastRejectedReason = null
  let recent = [], last = -Infinity, cuesPlayed = 0, alternate = false, densityAttenuated = false
  let generation = 0, sampleFetches = 0

  function read(name) {
    try { return localStorage.getItem(name) } catch { return null }
  }
  function cookie() {
    try { return document.cookie.match(/(?:^|;\s*)dr_sound=(on|off)(?:;|$)/)?.[1] } catch { return null }
  }
  function persist(value) {
    try { localStorage.setItem(key, value) } catch { /* Session only. */ }
    if (shared) {
      try {
        document.cookie = 'dr_sound=' + value + '; Domain=.duetright.com; Path=/; Max-Age=604800; SameSite=Lax; Secure'
      } catch { /* Cookies blocked. */ }
    }
  }
  function restore() {
    const local = read(key)
    const sharedValue = shared && cookie()
    if (sharedValue) {
      // Reading another subdomain's choice must not extend its expiration.
      if (local !== sharedValue) {
        try { localStorage.setItem(key, sharedValue) } catch { /* Cookie only. */ }
      }
      return sharedValue === 'on'
    }
    // An expired shared cookie must not resurrect a stale opt-in.
    if (local !== null) return !shared && local === 'on'
    let value = ['dr-labs-sound', 'dr-site-sfx', 'dr-sfx'].map(read).find(v => v === 'on' || v === 'off')
    const legacy = read('dr-sound-muted')
    if (!value && (legacy === '1' || legacy === '0')) value = legacy === '1' ? 'off' : 'on'
    if (value) persist(value)
    return value === 'on'
  }
  let enabled = restore()

  const inertPage = () => document.querySelector('#main[inert], [inert] #main, .dr3d[inert], [inert] .dr3d')
  function isSuppressed() {
    const reasons = new Set(holds)
    if (document.hidden) reasons.add('hidden')
    if (inertPage()) reasons.add('inert')
    const sources = new Set(media)
    for (const root of roots) {
      for (const el of root.querySelectorAll('audio,video')) sources.add(el)
    }
    for (const el of sources) {
      if (!el.paused && !el.ended && !el.error && !el.muted && el.volume > 0) reasons.add(el.localName)
    }
    return { suppressed: reasons.size > 0, reasons: [...reasons] }
  }
  const locked = () => document.hidden || inertPage() ||
    holds.has('pagehide') || holds.has('mic') || holds.has('ask-voice')
  function sync() {
    const { reasons } = isSuppressed()
    if (reasons.includes('video')) {
      for (const guide of media) if (guide.localName === 'audio' && !guide.paused) guide.pause()
    }
    // The opening slide alone may finish under the panel. Other holds take priority.
    const opening = enabled && !saveData() && reasons.length === 1 && reasons[0] === 'inert' &&
      voices.some(voice => voice.allowInert)
    const mute = !enabled || saveData() || (reasons.length > 0 && !opening)
    if (mute) generation++
    if (!master || signal.aborted) return
    if (mute !== mutedOutput || opening) {
      mutedOutput = mute
      const now = ctx.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setValueAtTime(master.gain.value, now)
      master.gain.linearRampToValueAtTime(mute ? 0 : volume, now + .008)
      // A brief hold or suspended context must not replay the tail on release.
      if (mute || opening) {
        for (const voice of voices) {
          if (opening && voice.allowInert) continue
          voice.allowInert = false
          voice.source.stop(now + .009)
        }
      }
    }
    if (locked() && !opening) ctx.suspend().catch(() => {})
    else if (!mute && ctx.state === 'suspended') ctx.resume().catch(() => {})
  }
  function hold(reason) { holds.add(reason); sync() }
  function release(reason) { holds.delete(reason); sync() }
  function watch(target, collection) {
    collection.add(target)
    const types = ['play', 'playing', 'pause', 'ended', 'volumechange', 'emptied', 'error']
    function update(event) {
      if (!(event.target instanceof HTMLMediaElement)) return
      sync()
    }
    for (const type of types) target.addEventListener(type, update, { capture: true, signal })
    sync()
    return () => {
      for (const type of types) target.removeEventListener(type, update, true)
      collection.delete(target)
      sync()
    }
  }
  const registerMedia = el => watch(el, media)
  const observeRoot = root => watch(root, roots)
  observeRoot(document)
  const inert = new MutationObserver(sync)
  inert.observe(document, { subtree: true, attributeFilter: ['inert'] })
  document.addEventListener('visibilitychange', sync, { signal })
  navigator.connection?.addEventListener?.('change', sync, { signal })
  window.addEventListener('pagehide', event => {
    hold('pagehide')
    if (!event.persisted) destroy()
  }, { signal })
  window.addEventListener('pageshow', () => release('pagehide'), { signal })

  function load(stem) {
    if (saveData() || signal.aborted || loads.has(stem)) return
    sampleFetches++
    const url = STEMS[stem]
    loads.set(stem, fetch(url, { signal }).then(response => {
      if (!response.ok) throw new Error('Sample unavailable')
      return response.arrayBuffer()
    }).then(bytes => ctx.decodeAudioData(bytes)).then(buffer => buffers.set(stem, buffer))
      .catch(() => { /* A missing sample stays silent. */ }))
  }
  let idlePending = false
  function unlock() {
    if (!enabled || saveData() || locked() || signal.aborted) return
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)()
        filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.value = 5800
        filter.Q.value = .707
        const comp = ctx.createDynamicsCompressor()
        comp.threshold.value = -20
        comp.knee.value = 12
        comp.ratio.value = 6
        comp.attack.value = .003
        comp.release.value = .08
        master = ctx.createGain()
        mutedOutput = isSuppressed().suppressed
        master.gain.value = mutedOutput ? 0 : volume
        filter.connect(comp).connect(master).connect(ctx.destination)
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {})
      instant.forEach(load)
      if (!idlePending && later.some(stem => !loads.has(stem))) {
        idlePending = true
        const remaining = () => {
          idlePending = false
          if (enabled) later.forEach(load)
        }
        if (window.requestIdleCallback) window.requestIdleCallback(remaining, { timeout: 500 })
        else setTimeout(remaining, 0)
      }
    } catch { /* No audio device. */ }
  }
  for (const type of ['pointerdown', 'keydown']) {
    document.addEventListener(type, event => {
      if (!event.isTrusted) return
      unlock()
      const el = event.target
      if (el.matches?.(sliders) && !el.closest(excluded)) previous.set(el, Number(el.value))
    },
      { passive: true, capture: true, signal })
  }

  function reject(reason) { lastRejectedReason = reason; return false }
  function play(name, opts = {}) {
    const cue = Object.hasOwn(aliases, name) ? aliases[name] : name
    if (!Object.hasOwn(cues, cue)) return reject('unknown')
    const blocked = isSuppressed().reasons.some(reason => reason !== 'inert' || !opts.allowInert)
    if (blocked) return reject('suppressed')
    if (!enabled || signal.aborted || saveData()) return reject('muted')
    if ((cue === 'notch' || cue === 'wipe') && (motion.matches || document.documentElement.classList.contains('motion-off'))) return reject('motion')
    const [stem, cooldown, cap, rate = 1, level = 1] = cues[cue]
    const tap = cue === 'tap'
    const buffer = buffers.get(tap && alternate ? 'tile-tap-b' : stem)
    if (!buffer) {
      if (ctx && cue === 'crate') load(stem)
      return reject('unavailable')
    }
    // Closing a modal may race both the inert observer and an asynchronous resume.
    // Spend one shared delay budget, and never wait here for a decode.
    const time = performance.now()
    const budget = Math.min(600, opts.delayOkMs || 0)
    const ticket = generation
    const retry = () => {
      const left = budget - (performance.now() - time)
      if (ticket === generation && left >= 0 && ctx.state === 'running') {
        play(cue, { ...opts, delayOkMs: left })
      }
    }
    if (ctx.state !== 'running') {
      if (ctx.state === 'suspended' && budget > 0 && !locked()) ctx.resume().then(retry).catch(() => {})
      return reject('unavailable')
    }
    if (time - (times.get(cue) ?? -Infinity) < cooldown) return reject('cooldown')
    const gap = 45 - (time - last)
    if (gap > 0) {
      // Fast API responses can beat the global gap after a valid submit.
      if (gap <= budget) setTimeout(retry, Math.ceil(gap) + 1)
      return reject('gap')
    }
    if (time - last >= 2000) { densityAttenuated = false; recent = [] }
    recent = recent.filter(at => time - at < 3000)
    if (recent.length >= 6) densityAttenuated = true
    const now = ctx.currentTime
    if (voices.length >= maxVoices) {
      const oldest = voices.shift()
      oldest.gain.cancelScheduledValues(now)
      oldest.gain.setValueAtTime(oldest.gain.value, now)
      oldest.gain.linearRampToValueAtTime(.0001, now + .07)
      oldest.source.stop(now + .075)
    }
    const source = ctx.createBufferSource(), node = ctx.createGain()
    source.buffer = buffer
    const speed = rate * Math.max(.5, Math.min(2, opts.pitch ?? (tap ? .97 + Math.random() * .06 : 1)))
    source.playbackRate.value = speed
    const duration = Math.min(buffer.duration / speed, cap)
    const jitter = tap ? 10 ** ((Math.random() * 3 - 1.5) / 20) : 1
    const gain = level * jitter * Math.max(0, Math.min(1, opts.intensity ?? 1)) * (densityAttenuated ? .5 : 1)
    node.gain.setValueAtTime(gain, now)
    node.gain.setValueAtTime(gain, now + Math.max(0, duration - .012))
    node.gain.linearRampToValueAtTime(.0001, now + duration)
    source.connect(node).connect(filter)
    const voice = { source, gain: node.gain, allowInert: Boolean(opts.allowInert) }
    voices.push(voice)
    source.onended = () => {
      const index = voices.indexOf(voice)
      if (index >= 0) voices.splice(index, 1)
      source.disconnect()
      node.disconnect()
      if (voice.allowInert) sync()
    }
    if (mutedOutput) sync()
    source.start(now)
    source.stop(now + duration)
    if (tap) alternate = !alternate
    recent.push(time)
    times.set(cue, time)
    last = time
    lastCue = cue
    lastRejectedReason = null
    cuesPlayed++
    return true
  }

  function apply(value) {
    enabled = value
    for (const render of toggles) render()
    sync()
  }
  window.addEventListener('storage', event => {
    if (event.storageArea && event.storageArea !== localStorage) return
    if (event.key === key || event.key === null) apply(event.newValue === 'on')
  }, { signal })
  function setEnabled(value, { silent = false, fromGesture = false } = {}) {
    const changed = enabled !== Boolean(value)
    apply(Boolean(value))
    persist(enabled ? 'on' : 'off')
    const gesture = fromGesture || navigator.userActivation?.isActive
    if (gesture) unlock()
    if (gesture && enabled && changed && !silent && loads.has('crate-open') && !isSuppressed().suppressed) {
      // Only the opt-in confirmation may wait for its own decode.
      const start = performance.now(), ticket = generation, count = cuesPlayed
      loads.get('crate-open').then(() => {
        const left = 600 - (performance.now() - start)
        if (generation === ticket && count === cuesPlayed && left >= 0) play('latch', { delayOkMs: left })
      })
    }
    return enabled
  }
  function bindToggle(el, { label = el } = {}) {
    function render() {
      label.textContent = enabled ? 'Sound on' : 'Sound off'
      el.setAttribute('aria-label', label.textContent)
      el.setAttribute('aria-pressed', String(enabled))
      el.title = label.textContent
    }
    const click = event => setEnabled(!enabled, { fromGesture: event.isTrusted })
    toggles.add(render)
    render()
    el.addEventListener('click', click, { signal })
    return () => { toggles.delete(render); el.removeEventListener('click', click) }
  }
  function getState() {
    return {
      enabled, muted: !enabled, unlocked: ctx?.state === 'running', ...isSuppressed(),
      contextState: ctx?.state || 'idle', activeVoices: voices.length, maxVoices,
      lowpassQ: filter?.Q.value, buffersLoaded: buffers.size, sampleFetches, cuesPlayed,
      densityAttenuated: densityAttenuated && performance.now() - last < 2000, lastCue, lastRejectedReason,
    }
  }
  function destroy() {
    if (signal.aborted) return
    events.abort()
    late.disconnect()
    inert.disconnect()
    generation++
    ctx?.close().catch(() => {})
  }

  window.DRSound = {
    hostOwned: true, play, setEnabled, setMuted: (value, opts) => !setEnabled(!value, opts),
    isEnabled: () => enabled, isMuted: () => !enabled, bindToggle, hold, release, isSuppressed,
    registerMedia, observeRoot, acquireLock: hold, releaseLock: release, getState, destroy,
  }
  window.DRSFX = {
    on: () => enabled && !isSuppressed().suppressed && !saveData() && !signal.aborted,
    set: setEnabled, play, cueForElement, registerMedia, observeRoot, hold, release, getState, _map: STEMS,
  }

  function material(key) {
    switch (key) {
      case 'subway': case 'tile': return 'tap';
      case 'glass': case 'pony': return 'slide';
      case 'layers': case 'membrane': case 'sealed': case 'reveal': case 'compare': return 'wipe';
      case 'leak': case 'leaks': case 'water': case 'rain': case 'shower': case 'valve': return 'water';
      case 'repairs': case 'craft': case 'microcement': case 'backsplash': case 'framing':
      case 'curbless': case 'curb': case 'tub': case 'standard': case 'accessible': return 'set';
      case 'brass': case 'black': case 'nickel': case 'lamp': case 'sconces': case 'bright': case 'warm': return 'latch';
      default: return 'tap';
    }
  }

  const excluded = 'a, header, footer, nav, [data-aq-panel], .aq, .rc, [inert], [disabled], [aria-disabled="true"]';
  function cueForElement(el) {
    if (!el?.closest || el.closest(excluded)) return null;
    if (el.closest('[data-ba-set]')) return 'tap';
    const mode = el.closest('#mode-back, #mode-first');
    if (mode) return mode.getAttribute('aria-pressed') === 'true' ? null : 'latch';
    const choice = el.closest('[data-quiz-peel], [data-quiz-view], [data-quiz-acc], [data-quiz-choice], [data-labs-mood], [data-labs-beat], .dr3d-shell-ctrl button[data-dr-variant]');
    if (choice) {
      const d = choice.dataset;
      if ('quizPeel' in d) return 'wipe';
      if ('quizView' in d) return 'tap';
      if ('quizAcc' in d) return 'latch';
      if ('quizChoice' in d) return material(d.quizChoice || d.quizGroup || choice.value);
      if ('labsMood' in d) return 'latch';
      if ('labsBeat' in d) {
        if (['arm', 'make'].includes(d.labsBeat)) return 'latch';
        if (d.labsBeat === 'proving') return 'tap';
        return ['digital', 'crew', 'bench'].includes(d.labsBeat) ? 'tap' : null;
      }
      return material(d.drVariant);
    }

    if (!el.closest('#main') || !el.closest('.story, .selector, .hero, [data-v2-story], .beat-hero')) return null;
    const control = el.closest('[data-beat-btn], [data-level], [data-finish], [data-cut], button[data-beat], ' +
      '[role="button"][data-beat], button[data-enc], button[data-water], button[data-turn], button[data-study], ' +
      'button[data-layers], button[data-view], button[data-replay]');
    if (!control) return null;
    const d = control.dataset;
    if ('water' in d) return control.getAttribute?.('aria-pressed') === 'true' ? 'settle' : 'water';
    if ('layers' in d || 'view' in d || 'replay' in d) return 'wipe';
    return material(d.enc || d.turn || d.study || d.beatBtn || d.level || d.finish || d.cut || d.beat || control.value);
  }

  function svgEl(tag, attrs) {
    const el = typeof document.createElementNS === 'function'
      ? document.createElementNS('http://www.w3.org/2000/svg', tag)
      : document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, String(v));
    return el;
  }

  let button;
  function mount() {
    const stage = document.querySelector('.stage, .stage-sticky');
    const host = stage || document.querySelector('.dr3d-topic-banner .dr-caption');
    if (!host || signal.aborted || button || isVan()) return;

    button = document.createElement('button');
    button.hidden = true;
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = BASE + 'css/site-sfx.css?v=' + CSS_VER;
    css.onload = () => { if (button) button.hidden = false; };
    document.head.append(css);

    button.type = 'button';
    button.className = 'dr-sfx-btn';
    button.setAttribute('data-sfx-toggle', '');

    const icon = svgEl('svg', {
      'aria-hidden': 'true', width: 18, height: 18, viewBox: '0 0 24 24',
      fill: 'none', stroke: 'currentColor', 'stroke-width': 2,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    });
    icon.append(
      svgEl('path', { d: 'M3 9h4l5-4v14l-5-4H3z' }),
      svgEl('path', { class: 'sfx-off', d: 'm16 10 5 5m0-5-5 5' }),
      svgEl('path', { class: 'sfx-on', d: 'M16 8q4 4 0 8m3-11q7 7 0 14' })
    );
    const label = document.createElement('span');
    label.className = 'dr-sfx-label';
    button.append(icon, label);

    bindToggle(button, { label });
    host.append(button);

    const section = stage?.closest('.story');
    if (section && stage.dataset?.stage === 'labs') {
      let pick;
      section.addEventListener('pointerup', (e) => {
        if (e.isTrusted && (e.target === stage || e.target.matches('canvas'))) pick = e;
      }, { capture: true, signal });
      section.addEventListener('dr:select', (e) => {
        if (pick?.eventPhase && !e.bubbles && e.detail?.name && e.detail.index == null) play('latch');
      }, { signal });
    }

  }
  const late = new MutationObserver(() => { mount(); if (button) late.disconnect(); });
  mount();
  if (!button) late.observe(document.documentElement, { childList: true, subtree: true });

  const previous = new WeakMap();
  const sliders = 'input[data-dr-reveal], input.ba-range';
  document.addEventListener('click', e => {
    if (!e.isTrusted) return;
    const cue = cueForElement(e.target);
    if (!cue) return;
    const preset = e.target.closest('[data-ba-set]');
    const range = preset?.closest('[data-ba]')?.querySelector('.ba-range');
    if (range) previous.set(range, Number(preset.dataset.baSet));
    play(cue);
  }, { capture: true, signal });
  document.addEventListener('input', e => {
    const el = e.target;
    if (!e.isTrusted || !el.matches?.(sliders) || el.closest(excluded)) return;
    const prev = previous.get(el) ?? Number(el.getAttribute('value') ?? 50);
    const val = Number(el.value);
    previous.set(el, val);
    if ((prev < 50 && val >= 50) || (prev > 50 && val <= 50)) play('wipe');
  }, { capture: true, signal });
})();
