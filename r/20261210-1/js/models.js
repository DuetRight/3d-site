// models.js: the model sheet host (models.html). One NprStage inside the painted world; a sheet
// module adds named variants and views to it. How to write a sheet: v2/notes/engine.md, section 7.
//
//   models.html?m=<sheet>&v=<variant>      loads ./sheet-<sheet>.js and shows that variant
//   ?world=0   hide the paintings          ?q=low|mid|high   quality tier        ?hud=0   no readout
//   ?path=post|direct   ?dpr=2   ?shadows=0   (see npr-stage.js)
//
// Harness hook: window.__dr = { stage, world, rig, show(variant), view(name, ...args), variants(), ready }
//   --steps "room=__dr.show('room');turn=__dr.view('orbit', 40);back=__dr.view('rest')"
// Built-in views: rest · orbit(deg) · dolly(metres) · pitch(deg) · pose({ yaw, pitch, dist, target, anchor, fov }) · wash(0..1) · bench()
import { THREE, markNoWebGL, motionOK } from './kit.js?v=8185848c';
import { NprStage, CameraRig, nprSupported } from './npr-stage.js?v=f79f1651';
import { U } from './npr.js?v=90439136';
import { pnwWorld } from './world.js?v=17703942';

const Q = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const clean = (s, d) => (/^[a-z0-9-]+$/.test(s || '') ? s : d);
const sheetName = clean(Q.get('m'), 'engine');
const noteEl = $('sheet-note'), hudEl = $('sheet-hud'), tabsEl = $('sheet-tabs'), varsEl = $('sheet-variants');
const canvas = $('sheet-canvas'), stageEl = $('sheet-stage');
const note = (t) => { noteEl.textContent = t || ''; };

for (const a of tabsEl.querySelectorAll('a')) if (a.dataset.sheet === sheetName) a.setAttribute('aria-current', 'page');

// Which sheets exist. The local server lists the js folder, so a missing sheet is known without a
// failed request (no console error). On a host without listings this returns null and the import is tried.
async function listSheets() {
  try {
    const res = await fetch('https://duetright.github.io/3d-site/r/20261210-1/js/', { cache: 'no-store' });
    if (!res.ok) return null;
    const text = await res.text();
    const found = new Set();
    for (const m of text.matchAll(/sheet-([a-z0-9-]+)\.js/g)) found.add(m[1]);
    return found;
  } catch (e) { return null; }
}

async function main() {
  const built = await listSheets();
  if (built) for (const a of tabsEl.querySelectorAll('a')) if (!built.has(a.dataset.sheet)) { a.classList.add('is-missing'); a.title = 'Not built yet'; }

  if (!nprSupported()) {
    markNoWebGL();
    note('This browser cannot draw the 3D models, so here is the painting on its own.');
    return;
  }

  // ---------- stage, camera, world ----------
  const stage = new NprStage(canvas);
  const rig = new CameraRig(stage, {});
  const world = pnwWorld(stage, {});
  if (Q.get('world') === '0') world.setPaintings(false);
  const portrait = () => stage.width / stage.height < 0.8;
  const defaults = () => (portrait()
    ? { fov: 30, pitch: 14, yaw: 0, anchor: [0, -0.12], fill: 1.15, lift: 0.5 }
    : { fov: 24, pitch: 14, yaw: 0, anchor: [0, -0.2], fill: 1.15, lift: 0.5 });

  const variants = new Map(), sheetViews = new Map();
  let current = null, restPose = null;

  // What a sheet gets. See v2/notes/engine.md for each field.
  const api = {
    THREE, stage, world, rig, U,
    tier: stage.tier, low: stage.path === 'direct', motion: motionOK(), groundY: 0,
    get rest() { return restPose; },                       // the current variant's rest pose (after it is shown)
    variant(name, build, opts = {}) { variants.set(name, { name, build, label: opts.label || name, ...opts }); return api; },
    view(name, fn) { sheetViews.set(name, fn); return api; },
    // Puts an object on the ground at (x, z): its lowest point lands on the ground, plus `lift`.
    stand(obj, x = 0, z = 0, lift = 0) {
      obj.position.x = x; obj.position.z = z;
      obj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj);
      if (isFinite(box.min.y)) obj.position.y += api.groundY + lift - box.min.y;
      obj.updateMatrixWorld(true);
      return obj;
    },
    // Frames the camera on a Box3 or an object. opts: fill, lift, yaw, pitch, anchor, fov, snap.
    frame(what, opts = {}) { const o = { ...defaults(), ...opts }; rig.frame(what, o); return rig.pose; },
    note,
    invalidate: () => stage.invalidate(),
    shadows: () => stage.shadowsDirty(),
  };

  function footprintOf(box) {
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    return { x: c.x, z: c.z, rx: Math.max(0.8, s.x / 2 + 0.15), rz: Math.max(0.8, s.z / 2 + 0.15) };
  }
  // Camera, sun and grass for the current variant. Runs on show and whenever the canvas changes shape.
  function compose(snap = true) {
    if (!current) return;
    const v = current;
    v.root.updateMatrixWorld(true);
    const box = v.box || new THREE.Box3().setFromObject(v.root);
    if (!isFinite(box.min.x)) return;
    const pose = { ...defaults(), ...(v.pose || {}), ...(portrait() ? v.posePortrait || {} : {}) };
    rig.frame(box, { ...pose, snap });
    restPose = rig.pose;
    world.fit(rig.restCamera(restPose), { pivot: new THREE.Vector3(restPose.target[0], api.groundY, restPose.target[2]) });
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    stage.setSun({ radius: Math.max(4, Math.hypot(s.x, s.z) * 0.5 + s.y * 0.6 + 1), center: [c.x, api.groundY, c.z] });
  }

  async function show(name) {
    const v = variants.get(name);
    if (!v) return false;
    if (!v.root) {
      let out = null;
      try { out = await v.build(api); }
      catch (err) { console.error(err); note(`Variant "${name}" could not be built: ${err.message}`); return false; }
      const spec = out && out.isObject3D ? { root: out } : (out || {});
      Object.assign(v, spec);
      if (!v.root) { v.root = new THREE.Group(); }
      stage.scene.add(v.root);
    }
    if (current && current !== v) { current.root.visible = false; if (current.onHide) current.onHide(); }
    v.root.visible = true;
    current = v;
    v.root.updateMatrixWorld(true);
    const box = v.box || new THREE.Box3().setFromObject(v.root);
    world.setFootprint(v.footprint || (isFinite(box.min.x) ? footprintOf(box) : {}));
    compose(true);
    if (v.onShow) v.onShow();
    for (const b of varsEl.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.variant === name));
    note(v.note || '');
    const u = new URL(location.href); u.searchParams.set('m', sheetName); u.searchParams.set('v', name);
    history.replaceState(null, '', u);
    stage.shadowsDirty();
    return true;
  }

  // Named views. A variant's own views win, then the sheet's, then these built-in ones.
  const builtin = {
    rest: () => rig.set(restPose, true),
    orbit: (deg = 0) => rig.set({ ...restPose, yaw: restPose.yaw + deg }, true),
    dolly: (m = 0) => rig.set({ ...restPose, dist: Math.max(1.5, restPose.dist + m) }, true),
    pitch: (deg = 14) => rig.set({ ...restPose, pitch: deg }, true),
    pose: (p = {}) => rig.set({ ...restPose, ...p }, true),
    wash: (t = 1) => { stage.look.washAll = t; },
    // QA: wall-clock ms per frame, GPU-synced with a 1 px readback after every frame. Prints
    // "[engine-bench] {json}" as a console warning, so it lands in the harness's report.json.
    bench: (n = 40) => {
      const gl = stage.renderer.getContext(), px = new Uint8Array(4);
      const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const timeIt = (fn) => { for (let i = 0; i < 6; i++) fn(); sync(); const t0 = performance.now(); for (let i = 0; i < n; i++) { fn(); sync(); } return +((performance.now() - t0) / n).toFixed(2); };
      const s = stage.renderer.getDrawingBufferSize(new THREE.Vector2());
      const out = { sheet: sheetName, variant: current && current.name, tier: stage.tier, path: stage.path, px: `${s.x}x${s.y}`, mp: +((s.x * s.y) / 1e6).toFixed(2), dpr: stage.dpr, readback: timeIt(() => {}), frame: timeIt(() => stage.draw()), calls: stage.calls, tris: stage.tris, shadowFrameCalls: stage.shadowCalls || 0, shadows: stage.renderer.shadowMap.enabled };
      console.warn('[engine-bench] ' + JSON.stringify(out));
      return out;
    },
  };
  function view(name, ...args) {
    const fn = (current && current.views && current.views[name]) || sheetViews.get(name) || builtin[name];
    if (!fn) return false;
    fn(...args);
    stage.invalidate();
    return true;
  }

  // the current variant may animate: tick(dt, time) returns true while it needs frames
  stage.onFrame((dt, t) => (current && current.tick ? !!current.tick(dt, t) : false));
  stage.onResize = () => compose(true);

  // ---------- input: drag or arrow keys to orbit (all the way round: this is an inspection page) ----------
  rig.drag(canvas, { yaw: [-720, 720], pitch: [0, 35] });
  stageEl.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    rig.set({ yaw: rig.goal.yaw + (e.key === 'ArrowLeft' ? 10 : -10) });
  });

  // ---------- readout ----------
  const hud = Q.get('hud') !== '0';
  let hudAt = 0;
  const writeHud = () => {
    if (!hud || stage.calls === undefined) return;
    const s = stage.renderer.getDrawingBufferSize(new THREE.Vector2());
    hudEl.innerHTML = `<b>${sheetName}${current ? ' · ' + current.name : ''}</b> · tier ${stage.tier} · ${stage.path === 'post' ? 'paper pass' : 'direct'}`
      + ` · ${s.x}×${s.y} @${stage.dpr}x · ${stage.calls} draw calls · ${(stage.tris / 1000).toFixed(1)}k triangles`;
  };
  stage.onDrawn = () => { const now = performance.now(); if (now - hudAt > 250) { hudAt = now; writeHud(); } else { clearTimeout(stage._hudT); stage._hudT = setTimeout(writeHud, 260); } };

  let resolveReady;
  const ready = new Promise((r) => { resolveReady = r; });
  window.__dr = { stage, world, rig, show, view, variants: () => [...variants.keys()], ready, api };

  // ---------- the sheet ----------
  if (built && !built.has(sheetName)) {
    note(`The "${sheetName}" sheet is not built yet.`);
    resolveReady(false);
    return;
  }
  let mod = null;
  try { mod = await import(`./sheet-${sheetName}.js`); }
  catch (err) {
    if (built) console.error(err);                           // the file exists but does not load: show why
    note(`The "${sheetName}" sheet is not built yet.`);
    resolveReady(false);
    return;
  }
  try { await mod.default(api); }
  catch (err) { console.error(err); note(`The "${sheetName}" sheet stopped while it was setting up: ${err.message}`); }
  for (const v of variants.values()) {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.variant = v.name; b.textContent = v.label; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => show(v.name));
    varsEl.appendChild(b);
  }
  const first = variants.has(clean(Q.get('v'), '')) ? Q.get('v') : variants.keys().next().value;
  if (first) await show(first);
  resolveReady(true);
}

main().catch((err) => { console.error(err); markNoWebGL(); note('The model sheet could not start.'); });
