// npr-stage.js: the stage for v2 scenes. A kit.js Stage whose frames go through the watercolor
// pipeline (js/npr.js), plus the camera rig the pages share. Notes for builders: v2/notes/engine.md.
//
// NprStage keeps kit's contract: onFrame(fn) callbacks return true while they need frames,
// invalidate(), resize() with the single onResize hook, renderNow(), sleep when idle and when off
// screen, tier, dpr and the adaptive pixel ratio. So window.__dr = { stage } works with the harness.
// On top of that: stage.look (this stage's own torn edge, paint-in and light), stage.dispose(), and
// WebGL errors on its canvas reported as console errors. A lost context is handled by kit's Stage
// (still picture up, loop stopped, back on restore); this class only redraws its noise and shadows.
//
// Exports: NprStage · CameraRig · bootNpr · nprSupported
import { THREE, Stage, markNoWebGL, motionOK, damp, clamp } from './kit.js?v=8185848c';
import { U, NprPipeline, NPR_HULL_LAYER } from './npr.js?v=90439136';

const Q = new URLSearchParams(location.search);
const rad = (d) => (d * Math.PI) / 180;

// The look needs WebGL2 (two colour attachments, flat varyings, textureGrad). Without it the
// browser is treated as having no WebGL at all: the page shows its static watercolor.
let _supported = null;
export function nprSupported() {
  if (_supported !== null) return _supported;
  _supported = false;
  if (Q.get('webgl') === '0') return false;
  try {
    const c = document.createElement('canvas');
    const gl = window.WebGL2RenderingContext && c.getContext('webgl2');
    if (gl) { _supported = true; const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); }
  } catch (e) { _supported = false; }
  return _supported;
}

const _size = new THREE.Vector2();

export class NprStage extends Stage {
  // opts: everything kit's Stage takes (tier, fov 24, near 1, far 400, shadows) plus
  //   path 'post' | 'direct'   default: paper pass on high and mid, direct on low (?path= overrides)
  //   depthEdges               default: high tier only
  //   pooling 0.5              pooled pigment in the paper pass (0 = off)
  //   sun { dir [x,y,z], radius 9, center [x,y,z] }   the one light; see setSun()
  //   pipeline { lineWidth, wobble, lifts, crease, poolRadius, colorWobble }
  constructor(canvas, opts = {}) {
    super(canvas, {
      fov: 24, near: 1, far: 400,
      ...opts,
      env: false,                               // no image-based light: the wash shader does the shading
      antialias: false,                         // the scene is drawn to a target; canvas MSAA would be waste
      toneMapping: THREE.NoToneMapping,         // display values in, display values out
      shadowAutoUpdate: false,                  // the shadow map is redrawn on demand: shadowsDirty()
      infoAutoReset: false,                     // draw calls are counted across every pass of a frame
      dprCaps: opts.dprCaps || { high: 2, mid: 2, low: 1 },   // the ink wants 2x on phones; _adapt takes it back if frames are slow
    });
    if (Q.has('dpr')) { this.dpr = parseFloat(Q.get('dpr')) || 1; this.dprFixed = true; this.renderer.setPixelRatio(this.dpr); }
    if (Q.get('shadows') === '0') this.renderer.shadowMap.enabled = false;
    this.path = opts.path || Q.get('path') || (this.tier === 'low' ? 'direct' : 'post');
    if (this.path === 'direct') this.camera.layers.enable(NPR_HULL_LAYER);   // hull outlines stand in for the paper pass's ink
    this.overlay = new THREE.Scene();           // drawn after the paper pass: in front of everything, no ink, no tooth
    this.pipe = new NprPipeline(this.renderer, {
      mode: this.path,
      depthEdges: opts.depthEdges ?? this.tier === 'high',
      pooling: opts.pooling ?? 0.5,
      ...(opts.pipeline || {}),
    });
    this.look = this.pipe.look;                 // this stage's own torn edge, paint-in and light (see NprPipeline)
    this._before = [];
    this._cleanup = [];
    this.frames = 0;
    this.degraded = 0;
    this._glSeen = new Set();
    this._glPrograms = -1;
    this._glAlways = Q.get('glcheck') === '1';
    if (_booting) _booting.push(this);
    // one sun: three.js only renders its shadow map, the wash shader does the rest
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.sun.castShadow = this.renderer.shadowMap.enabled;
    const sm = this.tier === 'high' ? 1024 : 512;
    this.sun.shadow.mapSize.set(sm, sm);
    this.scene.add(this.sun, this.sun.target);
    this.setSun(opts.sun || {});
    this.resize();
  }

  // dir: surface -> light, world space. radius: half-size of the square the shadow map covers,
  // centred on `center`. Keep it tight around the model: shadow detail is radius / map size.
  setSun({ dir, radius = 9, center = [0, 0, 0] } = {}) {
    if (dir) this.look.lightDir.set(dir[0], dir[1], dir[2]).normalize();
    const L = this.look.lightDir, s = this.sun;
    s.target.position.set(center[0], center[1], center[2]);
    s.position.copy(s.target.position).addScaledVector(L, radius * 1.6 + 2);
    const c = s.shadow.camera;
    c.left = -radius; c.right = radius; c.top = radius; c.bottom = -radius; c.near = 0.5; c.far = radius * 3.4 + 6;
    c.updateProjectionMatrix();
    s.shadow.bias = -0.0012;
    s.shadow.normalBias = Math.max(0.03, 3.2 * radius / s.shadow.mapSize.x);
    s.target.updateMatrixWorld(); s.updateMatrixWorld();
    this.sunRadius = radius;
    U.uSunInv.value = 1 / (2 * radius);
    this.shadowsDirty();
  }

  // Call after anything that casts a shadow has moved, appeared or gone.
  shadowsDirty() { this.renderer.shadowMap.needsUpdate = true; this.invalidate(); }

  // fn(camera) runs at the start of every frame that is drawn (pnwWorld registers itself here).
  // Returns a function that takes the callback back.
  beforeDraw(fn) {
    this._before.push(fn);
    return () => { const i = this._before.indexOf(fn); if (i >= 0) this._before.splice(i, 1); };
  }

  // fn() runs when the stage is disposed (pnwWorld frees its paintings this way).
  onDispose(fn) { this._cleanup.push(fn); return fn; }

  // Stops the loop and frees everything the stage made: render targets, shadow map, observers,
  // listeners, whatever registered with onDispose (the world, a rig's drag listeners) and the WebGL
  // context itself, so the GPU memory of the scene goes with it. The stage cannot be used afterwards.
  // Materials and geometry you built are yours: they are plain JS objects once the context is gone.
  dispose() {
    if (this.disposed) return;
    for (const fn of this._cleanup.splice(0)) { try { fn(); } catch (err) { console.warn(err); } }
    this._before.length = 0;
    this.onDrawn = null;
    this.pipe.dispose();
    if (this.sun.shadow) this.sun.shadow.dispose();
    super.dispose();
    try { this.renderer.forceContextLoss(); } catch (err) { /* already lost */ }
  }

  // After a lost context comes back (kit's Stage puts the canvas back and redraws): the noise target
  // is drawn again, the shadow map redrawn, and the WebGL error check runs on the next frame.
  _restored() {
    this.pipe.restore();
    this.renderer.shadowMap.needsUpdate = true;
    this._glPrograms = -1;
  }

  _sized(w, h) {
    if (!this.pipe) return;                     // kit's constructor resizes before the pipeline exists
    this.renderer.getDrawingBufferSize(_size);
    this.pipe.setSize(_size.x, _size.y, this.dpr, Math.min(w, h));
  }

  draw() {
    if (this.disposed) return;
    U.uSunInv.value = 1 / (2 * this.sunRadius);        // shared uniform, this stage's value
    for (const fn of this._before) fn(this.camera);
    const sm = this.renderer.shadowMap;
    const shadowFrame = sm.enabled && sm.needsUpdate;
    this.pipe.render(this.scene, this.camera, this.overlay);
    const i = this.renderer.info.render;
    if (shadowFrame) {
      // this frame also drew the shadow map; follow it with a plain one so renderer.info shows the steady cost
      this.shadowCalls = i.calls;
      if (!this._recount) { this._recount = true; setTimeout(() => { this._recount = false; this.invalidate(); }, 0); }
    } else { this.calls = i.calls; this.tris = i.triangles; }
    this.frames++;
    this._glCheck();
    if (this.onDrawn) this.onDrawn();
  }

  // Chrome prints WebGL errors as console warnings, which a test run's "ok" does not count. So the
  // stage asks for them itself and reports each kind once as a console error. gl.getError() waits
  // for the GPU, so it only runs on the first frames and on a frame that compiled a new shader
  // (a material that does not belong in the scene pass always does). ?glcheck=1 checks every frame.
  _glCheck() {
    const n = this.renderer.info.programs ? this.renderer.info.programs.length : 0;
    if (!this._glAlways && this.frames > 3 && n === this._glPrograms) return;
    this._glPrograms = n;
    const gl = this.renderer.getContext();
    for (let k = 0; k < 4; k++) {
      const e = gl.getError();
      if (e === gl.NO_ERROR || e === gl.CONTEXT_LOST_WEBGL) break;
      if (this._glSeen.has(e)) continue;
      this._glSeen.add(e);
      const name = e === gl.INVALID_OPERATION ? 'INVALID_OPERATION' : e === gl.INVALID_VALUE ? 'INVALID_VALUE' : e === gl.INVALID_ENUM ? 'INVALID_ENUM' : e === gl.INVALID_FRAMEBUFFER_OPERATION ? 'INVALID_FRAMEBUFFER_OPERATION' : e === gl.OUT_OF_MEMORY ? 'OUT_OF_MEMORY' : '0x' + e.toString(16);
      console.error(`[npr] WebGL error ${name} while drawing this stage (${this.path === 'post' ? 'paper pass' : 'direct'}). The usual cause: a material in stage.scene that does not come from js/npr.js or js/world.js. See v2/notes/engine.md, 3.1.`);
    }
  }

  // kit drops the pixel ratio when frames stay slow. Once that has bottomed out, drop the two
  // optional costs as well: pooled pigment first, then the shadow map.
  _adapt(dt, active) {
    super._adapt(dt, active);
    if (active && this.dpr <= 1 && this.slowFrames > 45 && this.degraded < 2) {
      this.slowFrames = 0;
      this.degraded++;
      if (this.degraded === 1) this.pipe.setPooling(0);
      else { this.renderer.shadowMap.enabled = false; this.sun.castShadow = false; }
    }
  }

  // World point -> canvas position in CSS px (for HTML labels). z < 0: behind the camera.
  toScreen(v, out = {}) {
    const p = _p.copy(v).project(this.camera);
    out.x = (p.x * 0.5 + 0.5) * this.width; out.y = (0.5 - p.y * 0.5) * this.height; out.z = p.z < 1 ? 1 : -1;
    return out;
  }
}
const _p = new THREE.Vector3();

// ---------------------------------------------------------------------------------------------
// CameraRig: an orbit camera in the terms the painted world understands.
//   target [x,y,z]  the point the camera looks at and orbits
//   yaw             degrees around the target (0 = looking toward -z, positive = camera moves to +x)
//   pitch           degrees of look-down (0 = eye level, verticals stay vertical)
//   dist            metres from the target
//   anchor [x,y]    where the target sits on the canvas, NDC (-1..1). A lens shift, so there is no
//                   keystone: at pitch 0 the horizon is at anchor y.
//   fov             vertical field of view, degrees
// set(pose) moves there with damping, set(pose, true) snaps. Motion off always snaps.
// ---------------------------------------------------------------------------------------------
const KEYS = ['yaw', 'pitch', 'dist', 'tx', 'ty', 'tz', 'ax', 'ay', 'fov'];
const EPS = { yaw: 0.01, pitch: 0.01, dist: 0.002, tx: 0.002, ty: 0.002, tz: 0.002, ax: 0.0005, ay: 0.0005, fov: 0.005 };
export class CameraRig {
  constructor(stage, pose = {}, o = {}) {
    this.stage = stage;
    this.camera = stage.camera;
    this.lambda = o.lambda ?? 5;
    this.v = { yaw: 0, pitch: 0, dist: 11.5, tx: 0, ty: 2.1, tz: 0, ax: 0, ay: 0.07, fov: stage.camera.fov };
    this.goal = { ...this.v };
    // r/20261204-3 (feel-3D items 2 and 3): look-offsets added on top of the pose, never written into goal, so a beat's
    // rig.set() and the offsets cannot fight. Named channels (scroll drift, pointer look, drag) are summed; the sum is
    // damped like the pose (lambda), so letting go of a drag springs back. yaw/pitch in degrees, dolly a share of dist.
    this.offs = {};
    this.ov = { yaw: 0, pitch: 0, dolly: 0 };
    this.set(pose, true);
    this._step = this._step.bind(this);
    this._off = stage.onFrame(this._step);
    this._drags = new Set();
    if (stage.onDispose) stage.onDispose(() => this.dispose());
  }

  // Takes the rig off its stage: its frame callback and every drag listener it added.
  dispose() { if (this._off) this._off(); this._off = null; for (const remove of [...this._drags]) remove(); }

  static flat(pose, out = {}) {
    for (const k of ['yaw', 'pitch', 'dist', 'fov']) if (pose[k] !== undefined) out[k] = pose[k];
    if (pose.target) { out.tx = pose.target[0]; out.ty = pose.target[1]; out.tz = pose.target[2]; }
    if (pose.anchor) { out.ax = pose.anchor[0]; out.ay = pose.anchor[1]; }
    return out;
  }

  set(pose, snap = false) {
    CameraRig.flat(pose, this.goal);
    if (snap || !motionOK()) { Object.assign(this.v, this.goal); this.apply(); }
    this.stage.invalidate();
    return this;
  }

  get pose() { const g = this.goal; return { yaw: g.yaw, pitch: g.pitch, dist: g.dist, target: [g.tx, g.ty, g.tz], anchor: [g.ax, g.ay], fov: g.fov }; }
  get settled() { return KEYS.every((k) => Math.abs(this.v[k] - this.goal[k]) <= EPS[k]); }

  // Writes a pose (default: the current one) into a camera (default: the stage camera).
  apply(v = this.v, cam = this.camera) {
    const o = v === this.v && cam === this.camera ? this.ov : { yaw: 0, pitch: 0, dolly: 0 };   // rest cameras: the pose alone
    const y = rad(v.yaw + o.yaw), p = rad(v.pitch + o.pitch), cp = Math.cos(p), dist = v.dist * (1 + o.dolly);
    cam.position.set(v.tx + Math.sin(y) * cp * dist, v.ty + Math.sin(p) * dist, v.tz + Math.cos(y) * cp * dist);
    cam.rotation.set(-p, y, 0, 'YXZ');
    cam.fov = v.fov;
    if (cam !== this.camera) { cam.aspect = this.camera.aspect; cam.near = this.camera.near; cam.far = this.camera.far; }
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = -v.ax;                  // lens shift: where the target sits on the canvas
    cam.projectionMatrix.elements[9] = -v.ay;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();
    return cam;
  }

  // A camera at a pose without moving the live one (for world.fit).
  restCamera(pose) {
    this._rest = this._rest || new THREE.PerspectiveCamera();
    return this.apply(CameraRig.flat(pose || {}, { ...this.goal }), this._rest);
  }

  _step(dt) {
    let moving = false;
    for (const k of KEYS) {
      const g = this.goal[k];
      if (Math.abs(this.v[k] - g) > EPS[k]) { this.v[k] = damp(this.v[k], g, this.lambda, dt); moving = true; }
      else this.v[k] = g;
    }
    const og = this.offGoal();
    for (const k of ['yaw', 'pitch', 'dolly']) {
      const e = k === 'dolly' ? 0.0004 : 0.01;
      if (Math.abs(this.ov[k] - og[k]) > e) { this.ov[k] = damp(this.ov[k], og[k], this.offLambda ?? this.lambda, dt); moving = true; }
      else this.ov[k] = og[k];
    }
    this.apply();                                              // every tick: kit's resize() rebuilds the projection
    return moving;
  }

  // The summed look-offset goal of every channel. No motion: none (the pose alone).
  offGoal() {
    const t = { yaw: 0, pitch: 0, dolly: 0 };
    if (!motionOK()) return t;
    for (const o of Object.values(this.offs)) { t.yaw += o.yaw || 0; t.pitch += o.pitch || 0; t.dolly += o.dolly || 0; }
    return t;
  }
  // Sets one channel (partial: {yaw, pitch, dolly}); snap jumps there without damping.
  offset(name, o, snap = false) {
    this.offs[name] = { ...(this.offs[name] || {}), ...o };
    if (snap) Object.assign(this.ov, this.offGoal());
    this.stage.invalidate();
    return this;
  }

  // Distance at which a sphere of radius r fills `fill` of the narrower side of the view.
  distanceFor(r, fill = 0.9, fov = this.goal.fov) {
    const vf = rad(fov) / 2, hf = Math.atan(Math.tan(vf) * this.camera.aspect);
    return r / Math.sin(Math.min(vf, hf) * fill);
  }

  // Frames a Box3 or an Object3D: looks at a point `lift` of the way up it, from far enough to fit it.
  // opts: fill 0.9, lift 0.5 (0 = its foot, 1 = its top), plus any pose field (yaw, pitch, anchor, fov), snap.
  frame(what, o = {}) {
    const box = what.isBox3 ? what : new THREE.Box3().setFromObject(what);
    const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    const { fill = 0.9, lift = 0.5, snap = false, ...pose } = o;
    const flat = CameraRig.flat(pose, {});
    const r = Math.max(0.3, size.length() / 2);
    this.set({ ...pose, target: [c.x, box.min.y + size.y * lift, c.z], dist: this.distanceFor(r, fill, flat.fov ?? this.goal.fov) }, snap);
    return this;
  }

  // r/20261204-1 (go-live DEFECTS 1): the pose that fits a world Box3 into a rectangle of the canvas.
  //   rect {x0, y0, x1, y1}  CSS px of the canvas the box must sit inside (the stage minus the text column, chip, rail)
  //   o: yaw, pitch, fov (default: the rig's), fill 0.94 of the rectangle, maxH (the box's projected height as a share
  //      of the canvas height, so a 2560 or 3440 screen doesn't blow the subject up), minH (a floor, same units)
  // The distance is found from the box's 8 projected corners (not a bounding sphere), every corner kept in front of
  // the camera; the lens shift (anchor) then puts the box's projected centre at the rectangle's centre. Returns a pose.
  fitPose(box, rect, o = {}) {
    const g = this.goal, yaw = rad(o.yaw ?? g.yaw), pitch = rad(o.pitch ?? g.pitch), fov = o.fov ?? g.fov;
    const fill = o.fill ?? 0.94, maxH = o.maxH ?? 1, minH = o.minH ?? 0;
    const W = Math.max(1, this.stage.width), H = Math.max(1, this.stage.height), t = Math.tan(rad(fov) / 2), asp = W / H;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const back = [sy * cp, sp, cy * cp], up = [-sy * sp, cp, -cy * sp], right = [cy, 0, -sy];
    const c = box.getCenter(new THREE.Vector3());
    const pts = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
      const r = [x - c.x, y - c.y, z - c.z], dot = (v) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2];
      pts.push([dot(right), dot(up), dot(back)]);
    }
    const near = this.camera.near || 0.1;
    const dMin = Math.max(...pts.map((q) => q[2])) + near * 2;
    const span = (d) => {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const [x, y, z] of pts) { const w = d - z; const X = x / w / (t * asp), Y = y / w / t; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
      return { x0, x1, y0, y1, w: ((x1 - x0) * W) / 2, h: ((y1 - y0) * H) / 2 };
    };
    const rw = Math.max(1, rect.x1 - rect.x0), rh = Math.max(1, rect.y1 - rect.y0);
    const ratio = (d) => { const s = span(d); return Math.max(s.w / (fill * rw), s.h / (fill * rh), s.h / (maxH * H)); };
    let lo = dMin, hi = dMin * 2 + 1;
    while (ratio(hi) > 1 && hi < 1e4) hi *= 2;
    if (ratio(lo) <= 1) hi = lo;
    else for (let i = 0; i < 48; i++) { const m = (lo + hi) / 2; if (ratio(m) > 1) lo = m; else hi = m; }
    let d = hi;
    if (minH > 0) {                                            // never smaller than minH of the canvas (a narrow free rect)
      while (span(d).h < minH * H && d > dMin * 1.02) d = Math.max(dMin * 1.02, d * 0.97);
    }
    const s = span(d);
    const ax = (rect.x0 + rect.x1) / W - 1 - (s.x0 + s.x1) / 2, ay = 1 - (rect.y0 + rect.y1) / H - (s.y0 + s.y1) / 2;
    return { yaw: o.yaw ?? g.yaw, pitch: o.pitch ?? g.pitch, fov, target: [c.x, c.y, c.z], dist: d, anchor: [ax, ay],
      px: { x0: ((s.x0 + ax + 1) * W) / 2, x1: ((s.x1 + ax + 1) * W) / 2, y0: ((1 - s.y1 - ay) * H) / 2, y1: ((1 - s.y0 - ay) * H) / 2 } };
  }

  // Drag to orbit. yaw: [min, max] in degrees, relative to the yaw the rig had when drag() was called.
  // pitch: [min, max] in degrees of look-down, absolute (not relative to anything). Touch drags only
  // turn (the page keeps its vertical scroll); a mouse also tilts when a pitch range is given.
  // Returns a function that removes the listeners.
  drag(el, o = {}) {
    const yawR = o.yaw || [-40, 40], pitchR = o.pitch || null, speed = o.speed ?? 0.28;
    const y0 = this.goal.yaw;
    let id = null, lx = 0, ly = 0;
    const down = (e) => { if (e.button > 0) return; id = e.pointerId; lx = e.clientX; ly = e.clientY; el.classList.add('is-dragging'); try { el.setPointerCapture(id); } catch (err) { /* synthetic event */ } };
    const move = (e) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
      const g = { yaw: clamp(this.goal.yaw - dx * speed, y0 + yawR[0], y0 + yawR[1]) };
      if (pitchR && e.pointerType === 'mouse') g.pitch = clamp(this.goal.pitch + dy * speed * 0.6, pitchR[0], pitchR[1]);
      this.set(g);
      if (o.onDrag) o.onDrag(this);
    };
    const up = (e) => { if (e.pointerId !== id) return; id = null; el.classList.remove('is-dragging'); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    const remove = () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); this._drags.delete(remove); };
    this._drags.add(remove);
    return remove;
  }
}

// r/20261204-3 (feel-3D item 3): look around a model without ever moving its pose. Desktop mouse: the view leans a few
// degrees toward the pointer (hover). drag: a sideways drag turns it up to +-maxYaw and springs back on release (offset
// only, so a beat change never snaps against it). Touch keeps the page's vertical scroll (touch-action: pan-y; a vertical
// swipe cancels the pointer). Off under reduced motion and on the low tier. Returns a remover.
//   o: hover (true), drag (false), touchDrag (false), maxYaw 15, speed 0.3 deg/px, hint (an element shown until first use),
//      notFrom (a selector: a press that starts on one of these never drags; default links, buttons, fields, tabs, cards)
export function lookAround(rig, el, o = {}) {
  const stage = rig.stage, ok = () => motionOK() && stage.tier !== 'low';
  const fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  const maxYaw = o.maxYaw ?? 15, speed = o.speed ?? 0.3;
  let id = null, x0 = 0, base = 0, used = false;
  const hint = o.hint || null;
  const firstUse = () => { if (used) return; used = true; if (hint) hint.classList.add('is-used'); };
  const onMove = (e) => {
    if (!ok()) return;
    if (id !== null && e.pointerId === id) {
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 4) firstUse();
      rig.offset('drag', { yaw: clamp(base - dx * speed, -maxYaw, maxYaw) });
      return;
    }
    if (o.hover !== false && fine && e.pointerType === 'mouse') {
      const r = el.getBoundingClientRect();
      const nx = clamp(((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1, -1, 1), ny = clamp(((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1, -1, 1);
      rig.offset('look', { yaw: -nx * 4, pitch: ny * 2 });
    }
  };
  const onDown = (e) => {
    if (!o.drag || !ok() || e.button > 0) return;
    if (e.pointerType !== 'mouse' && !o.touchDrag) return;
    if (e.target.closest && e.target.closest(o.notFrom || 'a, button, input, select, textarea, label, summary, [role="tab"], [role="slider"], .beat-card, .beat-hero, h1, h2, h3, p, li, blockquote, figure')) return;
    id = e.pointerId; x0 = e.clientX; base = (rig.offs.drag && rig.offs.drag.yaw) || 0;
    el.classList.add('is-dragging');
    try { el.setPointerCapture(id); } catch (err) { /* synthetic */ }
  };
  const onUp = (e) => { if (e.pointerId !== id) return; id = null; el.classList.remove('is-dragging'); rig.offset('drag', { yaw: 0 }); };
  const onLeave = (e) => { if (e.pointerType === 'mouse') rig.offset('look', { yaw: 0, pitch: 0 }); };
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('pointerleave', onLeave);
  if (o.drag && ok()) { el.classList.add('can-drag'); if (o.touchDrag) el.style.touchAction = 'pan-y'; }
  if (hint && (!o.drag || !ok() || (!fine && !o.touchDrag))) hint.hidden = true;
  const remove = () => {
    el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointerup', onUp);
    el.removeEventListener('pointercancel', onUp); el.removeEventListener('pointerleave', onLeave);
    rig.offset('drag', { yaw: 0 }); rig.offset('look', { yaw: 0, pitch: 0 }); rig._drags.delete(remove);
  };
  rig._drags.add(remove);
  return { remove, reset: () => { rig.offset('drag', { yaw: 0 }); } };
}

// The guard every v2 scene opens with:
//   bootNpr(canvas, () => { const stage = new NprStage(canvas); ...; return stage; });
// No WebGL2, or a scene that throws while it builds: <html> gets class "no-webgl" and the page's
// static watercolor shows instead of the canvas.
// A stage that init had already made when it threw is disposed, so nothing is left running behind
// the fallback. init may be async: a promise that rejects is handled the same way.
let _booting = null;
export function bootNpr(canvas, init) {
  if (!canvas || !nprSupported()) { markNoWebGL(); return null; }
  const made = [];
  const fail = (err) => { console.error(err); for (const s of made) { try { s.dispose(); } catch (e) { /* half built */ } } markNoWebGL(); return null; };
  const prev = _booting;
  _booting = made;
  try {
    const out = init(canvas);
    return out && typeof out.then === 'function' ? out.catch(fail) : out;
  } catch (err) { return fail(err); } finally { _booting = prev; }
}
