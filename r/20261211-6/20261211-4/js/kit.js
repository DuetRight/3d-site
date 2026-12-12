// kit.js: shared Three.js helpers for the DuetRight 3D prototype.
// Quality tiers, reduced-motion awareness, on-demand rendering (the loop sleeps when
// nothing moves or the canvas is off-screen), procedural textures and small geometry helpers.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { THREE };

// Live-site palette (duetright.com tokens) plus a few material tones.
export const C = {
  teal: 0x037887, tealDark: 0x025965, deep: 0x0f3438, gold: 0xd4a853, amber: 0xffbb2f, orange: 0xff8a3d,
  paper: 0xfffdfa, cream: 0xfdf9f2, sand: 0xf4efe6, mist: 0xeef3f1, char: 0x424143, ink: 0x1f2324,
};

const mq = (q) => window.matchMedia(q).matches;
const params = new URLSearchParams(location.search);

export function motionOK() {
  return !document.documentElement.classList.contains('motion-off');
}

// 'high' | 'mid' | 'low'. Override for testing with ?q=low
export function tier() {
  const q = params.get('q');
  if (q === 'low' || q === 'mid' || q === 'high') return q;
  const small = mq('(max-width: 760px)');
  const coarse = mq('(pointer: coarse)');
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 8;
  if (cores <= 2 || mem <= 2) return 'low';
  if (small || coarse || cores <= 4 || mem <= 4) return 'mid';
  return 'high';
}

export function hasWebGL() {
  if (params.get('webgl') === '0') return false;
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

// Marks the document so CSS can show the static watercolor fallback instead of the canvas.
export function markNoWebGL() { document.documentElement.classList.add('no-webgl'); }

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ease = {
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  smooth: (t) => t * t * (3 - 2 * t),
  back: (t) => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
};
// r/20261204-1 (Angelo, 12/04: "the animations move so fast"): one pace for every 3D clock. The stage hands its frame
// callbacks dt * PACE, so every tween, damp, camera rig, figure blend and idle runs at this fraction of its written
// speed (0.6: a 1.2 s change takes 2 s). Motion off still snaps, as before. Wall-clock players (Pricing) apply it too.
export const PACE = 0.6;
// r/20261204-1: the most pixels a stage's drawing buffer may hold (3840 x 2160); see Stage.resize
export const MAX_PIXELS = 3840 * 2160;
export const damp = (cur, target, lambda, dt) => lerp(cur, target, 1 - Math.exp(-lambda * dt));

// 0..1 progress of a tall scroll section (its scrollable length = height - viewport).
export function sectionProgress(el) {
  const r = el.getBoundingClientRect();
  const total = el.offsetHeight - window.innerHeight;
  return total > 0 ? clamp(-r.top / total) : 0;
}

export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Stage {
  // opts (all optional): tier, fov, near, far, exposure, shadows, env, envIntensity.
  // Opt-in, used by the v2 watercolor stage (js/npr-stage.js); the defaults are the v1 behaviour:
  //   antialias (bool) · toneMapping (THREE constant) · dprCaps { high, mid, low }
  //   shadowAutoUpdate: false (shadow map redrawn only when renderer.shadowMap.needsUpdate is set)
  //   infoAutoReset: false (renderer.info counts across every pass of a frame; the caller resets it)
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.tier = opts.tier || tier();
    const caps = opts.dprCaps || { high: 2, mid: 1.5, low: 1 };
    this.dprMax = caps[this.tier] ?? 1;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.dprMax);
    const r = new THREE.WebGLRenderer({
      canvas, antialias: opts.antialias ?? this.tier !== 'low', alpha: true, powerPreference: 'high-performance',
    });
    r.setPixelRatio(this.dpr);
    r.setClearColor(0x000000, 0);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = opts.toneMapping ?? THREE.NeutralToneMapping;
    r.toneMappingExposure = opts.exposure ?? 1.0;
    r.shadowMap.enabled = opts.shadows !== false && this.tier !== 'low';
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    if (opts.shadowAutoUpdate === false) { r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true; }
    if (opts.infoAutoReset === false) r.info.autoReset = false;
    this.renderer = r;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(opts.fov || 35, 1, opts.near || 0.05, opts.far || 200);
    if (opts.env !== false) {
      this._makeEnv();
      this.scene.environmentIntensity = opts.envIntensity ?? 0.55;
    }
    this.updaters = [];
    this.visible = true;
    this.pageVisible = !document.hidden;
    this.dirty = true;
    this.running = false;
    this.time = 0;
    this.slowFrames = 0;
    this.io = new IntersectionObserver((entries) => {
      for (const e of entries) this.visible = e.isIntersecting;
      if (this.visible) this.invalidate();
    }, { rootMargin: '120px' });
    this.io.observe(canvas);
    this._onVisibility = () => {
      this.pageVisible = !document.hidden;
      if (this.pageVisible) this.invalidate();
    };
    document.addEventListener('visibilitychange', this._onVisibility);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this._tick = this._tick.bind(this);
    // A lost WebGL context (memory pressure, a phone app switch): stop drawing, show the page's still
    // picture, and come back if the browser restores the context. See v2/notes/engine.md, section 11.
    this.contextLost = false;
    this._onLost = (e) => this._lost(e);
    this._onRestored = () => this._back();
    canvas.addEventListener('webglcontextlost', this._onLost, false);
    canvas.addEventListener('webglcontextrestored', this._onRestored, false);
    this.resize();
  }

  _makeEnv() {
    const pm = new THREE.PMREMGenerator(this.renderer);
    this._envRT = pm.fromScene(new RoomEnvironment(), 0.04);   // after a restore the old one died with its context
    this.scene.environment = this._envRT.texture;
    pm.dispose();
  }

  // The still picture that stands in for this canvas, the way the page shows it without WebGL:
  // a v2 .stage goes to DR.useStills (poster, then the beat's still); a v1-style .stage-section
  // (Our Process) gets class ctx-lost, which its CSS answers with the static picture.
  _lost(e) {
    if (this.disposed) return;                           // dispose() lets go of the context on purpose
    if (e && e.preventDefault) e.preventDefault();       // without this the browser never gives it back
    if (this.contextLost) return;
    this.contextLost = true;
    this.running = false;
    const st = this.canvas.closest('.stage'), sec = this.canvas.closest('.stage-section');
    const DR = window.DR;
    // site.js already warns for the .stage canvases it wires on a v2 page; say it once, not twice
    const shellSays = !!(st && DR && DR.useStills && document.body && document.body.classList.contains('v2') && this.canvas.classList.contains('stage-canvas'));
    if (!shellSays) console.warn('[kit] WebGL context lost: the 3D stopped, showing the still picture instead');
    this._lostUI = null;
    if (st && DR && DR.useStills) {
      // site.js's own listener runs first and has already added use-stills, so "already in stills" can
      // only be told from the stage: a page that gave up on slow frames did so after degraded reached 2
      const had = shellSays ? this.degraded >= 2 : st.classList.contains('use-stills');
      DR.useStills(st);
      const img = st.querySelector('.stage-still');      // hidden again by an earlier restore: show it
      if (img && img.hidden && img.getAttribute('src')) img.hidden = false;
      this._lostUI = { st, had };
    } else if (sec) {
      const had = sec.classList.contains('ctx-lost');
      sec.classList.add('ctx-lost');
      this._lostUI = { sec, had };
    } else { markNoWebGL(); this._lostUI = { doc: true }; }
  }

  // three.js has rebuilt its own state by now (its listener runs first); remake what was drawn once
  // and put the canvas back. If that fails the still stays up.
  _back() {
    if (this.disposed || !this.contextLost) return;
    try { if (this._envRT) this._makeEnv(); this._restored(); } catch (err) {
      console.warn('[kit] the WebGL context came back but the scene could not be rebuilt; the still stays', err);
      return;
    }
    this.contextLost = false;
    const ui = this._lostUI || {};
    this._lostUI = null;
    const root = document.documentElement;
    if (ui.st && !ui.had) {
      ui.st.classList.remove('use-stills');
      const img = ui.st.querySelector('.stage-still');
      if (img && !root.classList.contains('no-webgl')) img.hidden = true;   // the canvas is see-through at its torn edge
      if (!document.querySelector('.stage.use-stills')) root.classList.remove('dr-stills');
    }
    if (ui.sec && !ui.had) ui.sec.classList.remove('ctx-lost');
    if (ui.doc) root.classList.remove('no-webgl');
    this.resize();                                       // redraws, once the canvas is on screen again
  }

  // Hook for subclasses: rebuild whatever lived only on the GPU after a restored context.
  _restored() {}

  resize() {
    const w = Math.max(1, this.canvas.clientWidth), h = Math.max(1, this.canvas.clientHeight);
    // r/20261204-1 (go-live DEFECTS 1): a pixel budget of one 4K frame. A DPR-2 screen at 2560 or 3440 would otherwise
    // draw 14 to 19 million pixels through every paint pass; 1920 at DPR 2 is under it and keeps its 2x. ?dpr= (the
    // render tools) is left as asked.
    if (!this.dprFixed) {
      const cap = Math.max(1, Math.sqrt(MAX_PIXELS / (w * h)));
      const want = Math.min(this.dprWant ?? this.dpr, cap);
      if (this.dprWant === undefined) this.dprWant = this.dpr;
      if (Math.abs(want - this.dpr) > 0.01) { this.dpr = want; this.renderer.setPixelRatio(want); }
    }
    this.renderer.setSize(w, h, false);
    this.width = w; this.height = h;
    this._sized(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.onResize) this.onResize(w, h);
    this.invalidate();
  }

  // Hooks for subclasses. _sized runs whenever the drawing buffer changes size (resize, or the
  // pixel ratio adapting); draw renders one frame. v1 stages use these defaults.
  _sized() {}
  draw() { this.renderer.render(this.scene, this.camera); }

  // fn(dt, time) returns true while it still needs frames (an animation is settling). dt and time are
  // in seconds (dt is clamped to 0.0001..0.05). Returns a function that takes the callback back.
  onFrame(fn) {
    this.updaters.push(fn);
    return () => { const i = this.updaters.indexOf(fn); if (i >= 0) this.updaters.splice(i, 1); };
  }

  // Stops the loop, drops the observers and the visibility listener, and frees the renderer.
  // The stage cannot be used afterwards. (Added for the v2 stage; v1 pages never call it.)
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.canvas.removeEventListener('webglcontextlost', this._onLost, false);
    this.canvas.removeEventListener('webglcontextrestored', this._onRestored, false);
    this.io.disconnect();
    this.ro.disconnect();
    document.removeEventListener('visibilitychange', this._onVisibility);
    this.updaters.length = 0;
    this.onResize = null;
    this.renderer.dispose();
  }

  invalidate() {
    this.dirty = true;
    if (!this.running && this.visible && this.pageVisible && !this.disposed && !this.contextLost) {
      this.running = true;
      this.last = performance.now();
      requestAnimationFrame(this._tick);
    }
  }

  _tick(now) {
    if (!this.visible || !this.pageVisible || this.disposed || this.contextLost) { this.running = false; return; }
    const real = Math.min(0.05, Math.max(0.0001, (now - this.last) / 1000));
    const dt = real * PACE;   // r/20261204-1: calm pace (scene time only; the frame-rate test below uses the real frame time)
    this.last = now;
    this.time += dt;
    let active = false;
    for (const fn of this.updaters) if (fn(dt, this.time)) active = true;
    if (this.disposed) { this.running = false; return; }      // a callback disposed the stage
    if (active || this.dirty) {
      this.draw();
      this.dirty = false;
      this._adapt(real, active);
    }
    if (active) requestAnimationFrame(this._tick);
    else this.running = false;
  }

  // Debug/QA: step the scene synchronously (rAF does not fire in a hidden tab).
  renderNow(steps = 90) {
    if (this.contextLost || this.disposed) return;
    for (let i = 0; i < steps; i++) { this.time += 1 / 60; for (const fn of this.updaters) fn(1 / 60, this.time); }
    this.draw();
    this.dirty = false;
  }

  // Drops the pixel ratio a notch if frames stay slow while animating.
  _adapt(dt, active) {
    if (!active) return;
    if (dt > 1 / 38) this.slowFrames++; else this.slowFrames = Math.max(0, this.slowFrames - 1);
    if (this.slowFrames > 45 && this.dpr > 1) {
      this.dpr = Math.max(1, this.dpr - 0.25);
      this.dprWant = this.dpr;                                 // a later resize never climbs back above what was dropped
      this.renderer.setPixelRatio(this.dpr);
      this.renderer.setSize(this.width, this.height, false);
      this._sized(this.width, this.height);
      this.slowFrames = 0;
    }
  }
}

// ---------- geometry + material helpers ----------
const rbCache = new Map();
export function rbox(w, h, d, r = 0.015, s = 3) {
  const rr = Math.max(0.0005, Math.min(r, Math.min(w, h, d) / 2 - 0.0005));
  const key = [w, h, d, rr, s].map((v) => +(+v).toFixed(4)).join(',');
  let g = rbCache.get(key);
  if (!g) { g = new RoundedBoxGeometry(w, h, d, s, rr); rbCache.set(key, g); }
  return g;
}
export function box(w, h, d) { return new THREE.BoxGeometry(w, h, d); }

export function M(color, o = {}) {
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: o.r ?? 0.72,
    metalness: o.m ?? 0,
    map: o.map || null,
    transparent: !!o.transparent,
    opacity: o.opacity ?? 1,
    side: o.side ?? THREE.FrontSide,
  });
  if (o.emissive !== undefined) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.ei ?? 1; }
  if (o.envI !== undefined) m.envMapIntensity = o.envI;
  if (o.flat) m.flatShading = true;
  return m;
}

export function mesh(geo, mat, x = 0, y = 0, z = 0, cast = true, receive = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

export function group(...children) {
  const g = new THREE.Group();
  for (const c of children) if (c) g.add(c);
  return g;
}

// ---------- canvas textures ----------
export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.repeat[0], o.repeat[1]); }
  t.anisotropy = 4;
  return t;
}

function blotches(g, w, h, rand, n, tones, aMin, aMax, rMin, rMax) {
  for (let i = 0; i < n; i++) {
    const x = rand() * w, y = rand() * h, r = rMin + rand() * (rMax - rMin);
    const tone = tones[Math.floor(rand() * tones.length)];
    const a = aMin + rand() * (aMax - aMin);
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, `rgba(${tone},${a})`);
    grd.addColorStop(1, `rgba(${tone},0)`);
    g.fillStyle = grd;
    // wrap so the texture tiles
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
      if (x + dx + r < 0 || x + dx - r > w || y + dy + r < 0 || y + dy - r > h) continue;
      g.save(); g.translate(dx, dy); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
    }
  }
}

// Hand-troweled microcement: soft mottling + faint trowel arcs.
export function texMicrocement(base = '#d8cab4', seed = 7) {
  const rand = rng(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    blotches(g, w, h, rand, 140, ['255,250,240', '150,130,105', '235,225,205'], 0.03, 0.1, 30, 120);
    g.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const x = rand() * w, y = rand() * h, r = 40 + rand() * 120, a0 = rand() * Math.PI * 2;
      g.strokeStyle = `rgba(${rand() > 0.5 ? '255,252,245' : '120,100,80'},${0.03 + rand() * 0.05})`;
      g.lineWidth = 6 + rand() * 18;
      g.beginPath(); g.arc(x, y, r, a0, a0 + 0.5 + rand() * 0.9); g.stroke();
    }
  }, { repeat: [1, 1] });
}

export function texWood(base = '#d6b386', seed = 3, dark = '120,80,40') {
  const rand = rng(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) {
      const x0 = rand() * w, amp = 2 + rand() * 6, freq = 0.01 + rand() * 0.02, ph = rand() * 6;
      g.strokeStyle = `rgba(${dark},${0.04 + rand() * 0.1})`;
      g.lineWidth = 0.6 + rand() * 2.2;
      g.beginPath();
      for (let y = 0; y <= h; y += 8) {
        const x = x0 + Math.sin(y * freq + ph) * amp;
        if (y === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }
    blotches(g, w, h, rand, 30, ['255,240,210', dark], 0.03, 0.07, 20, 70);
  }, { repeat: [1, 1] });
}

// Dated sheet vinyl: beige faux-tile grid with speckle.
export function texVinyl(seed = 11) {
  const rand = rng(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#e4d6bc'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, rand, 80, ['200,180,150', '245,238,220'], 0.05, 0.14, 10, 50);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(${rand() > 0.5 ? '150,120,90' : '255,255,255'},${0.15 + rand() * 0.3})`;
      g.fillRect(rand() * w, rand() * h, 1.5, 1.5);
    }
    g.strokeStyle = 'rgba(160,130,100,.45)'; g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
      g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke();
      g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke();
    }
  }, { repeat: [3, 2] });
}

export function texNoise(base = '#efebe3', seed = 5, amt = 0.06, size = 256) {
  const rand = rng(seed);
  return canvasTex(size, size, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    blotches(g, w, h, rand, 50, ['255,255,255', '120,110,100'], amt * 0.4, amt, 10, 60);
  }, { repeat: [1, 1] });
}

export function texCementBoard(seed = 9) {
  const rand = rng(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#b9b6ad'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i++) {
      g.fillStyle = `rgba(${rand() > 0.5 ? '90,88,80' : '235,232,222'},${0.2 + rand() * 0.4})`;
      g.fillRect(rand() * w, rand() * h, 1 + rand() * 1.5, 1 + rand() * 1.5);
    }
  }, { repeat: [2, 2] });
}

// Orange waterproofing membrane fabric (fleece weave look).
export function texMembrane(seed = 13) {
  const rand = rng(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f7893c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      g.strokeStyle = `rgba(${rand() > 0.5 ? '255,190,130' : '200,90,30'},${0.12 + rand() * 0.2})`;
      g.lineWidth = 1;
      const x = rand() * w, y = rand() * h, a = rand() * Math.PI;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6); g.stroke();
    }
  }, { repeat: [2, 2] });
}

export function texContactShadow() {
  return canvasTex(256, 256, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grd.addColorStop(0, 'rgba(40,40,36,0.55)');
    grd.addColorStop(0.45, 'rgba(40,40,36,0.25)');
    grd.addColorStop(1, 'rgba(40,40,36,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
}

export function texSoftDot() {
  return canvasTex(64, 64, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
}

const texLoader = new THREE.TextureLoader();
export function loadTex(url, onLoad) {
  const t = texLoader.load(url, onLoad);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Soft drop shadow under a floating model (cheap, no shadow map needed).
export function contactShadow(w, d, opacity = 0.7) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: texContactShadow(), transparent: true, opacity, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = -1;
  return m;
}

// Adds a per-group "ghost" uniform: 0 = true colors, 1 = white architectural model.
// Every material under the group is cloned so groups can ghost independently.
const GHOST_RGB = 'vec3(0.925, 0.918, 0.895)';
export function makeGhostable(root) {
  const u = { value: 0 };
  const done = new Map();
  root.traverse((o) => {
    if (!o.isMesh || !o.material || o.userData.noGhost) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const cloned = mats.map((m0) => {
      if (done.has(m0)) return done.get(m0);
      if (m0.isShaderMaterial) return m0;
      const m = m0.clone();
      done.set(m0, m);
      m.userData.ghostU = u;
      const prevCompile = m0.onBeforeCompile;
      m.onBeforeCompile = (shader, renderer) => {
        if (prevCompile && prevCompile !== THREE.Material.prototype.onBeforeCompile) prevCompile.call(m, shader, renderer);
        shader.uniforms.uGhost = u;
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float uGhost;')
          .replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, ${GHOST_RGB}, uGhost);`)
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= (1.0 - uGhost);');
      };
      const prevKey = m0.customProgramCacheKey ? m0.customProgramCacheKey() : '';
      m.customProgramCacheKey = () => 'ghost|' + prevKey;
      return m;
    });
    o.material = Array.isArray(o.material) ? cloned : cloned[0];
  });
  return u;
}

// Wavy "applied by hand" reveal for wall/floor finishes, swept in world space so several
// panels (e.g. around a niche) reveal as one surface. Fragments past uReveal are discarded.
// opts: { axis: 'x'|'z', min, max, other: 'x'|'y'|'z', flip }
export function revealMaterial(base, u, opts = {}) {
  const axis = opts.axis || 'x', other = opts.other || 'y';
  const min = (opts.min ?? 0).toFixed(4), span = ((opts.max ?? 1) - (opts.min ?? 0)).toFixed(4);
  const m = base.clone();
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uReveal = u;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vRW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uReveal;\nvarying vec3 vRW;')
      .replace('void main() {', `void main() {
        float coord = (vRW.${axis} - ${min}) / ${span};
        ${opts.flip ? 'coord = 1.0 - coord;' : ''}
        float o = vRW.${other};
        float wob = sin(o * 9.0) * 0.025 + sin(o * 23.0 + 1.3) * 0.012;
        if (coord + wob > uReveal * 1.1 - 0.04) discard;`);
  };
  m.customProgramCacheKey = () => `reveal-${axis}-${other}-${min}-${span}-${opts.flip ? 1 : 0}`;
  return m;
}

// Window glass with drifting raindrops (Seattle, naturally).
export function rainGlassMaterial(timeU, strengthU) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: timeU, uStrength: strengthU },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      varying vec2 vUv; uniform float uTime; uniform float uStrength;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      void main(){
        vec2 uv = vUv * vec2(9.0, 4.0);
        vec2 id = floor(uv);
        float rnd = h(id);
        float speed = 0.18 + rnd * 0.35;
        vec2 g = fract(vec2(uv.x, uv.y + uTime * speed + rnd * 7.0)) - 0.5;
        float drop = smoothstep(0.08, 0.0, length(g * vec2(1.6, 0.9)));
        float trail = smoothstep(0.03, 0.0, abs(g.x)) * smoothstep(-0.5, 0.2, g.y) * 0.25;
        float a = (drop + trail) * step(0.45, rnd) * uStrength;
        vec3 col = mix(vec3(0.85, 0.92, 0.95), vec3(1.0), drop);
        gl_FragColor = vec4(col, a * 0.65 + 0.06 * uStrength);
      }`,
  });
}
