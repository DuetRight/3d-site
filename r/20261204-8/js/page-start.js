// js/page-start.js: the Start page's 3D (DESIGN-SPEC 3.4). Loaded only by DR.scene('https://duetright.github.io/3d-site/r/20261204-8/js/page-start.js?v=2ca35a37'), so only
// with WebGL. The garden gate at sunset: a cedar fence and arbor with a gold gate, a mailbox with a flag, a
// lantern that lights when the reader starts the form, Austin outside the fence with his phone, and Stan in the
// gateway after Send. It listens to dr:beat from js/ui-start.js (rest, lit, sent) and never changes layout.
import { THREE, clamp, ease } from './kit.js?v=8185848c';
import { NprStage, CameraRig, bootNpr } from './npr-stage.js?v=f79f1651';
import { U, wash, surface, glowDecal, addHull, setWash, seedWash } from './npr.js?v=90439136';
import { pnwWorld, mergeParts, T } from './world.js?v=17703942';

const miniMod = await import('./minis.js?v=30be5b7d').catch((e) => (console.warn('[dr] minis missing', e), null));

const section = document.querySelector('section.start');
const stageEl = section && section.querySelector('.stage');
const canvas = stageEl && stageEl.querySelector('.stage-canvas');
const rad = (d) => (d * Math.PI) / 180;
const motion = () => !document.documentElement.classList.contains('motion-off');

// one opaque layer of the sunset painting (the call the engine has already run)
// R2-L1: phones use the 1000 px copy, the same file the export preloads as Start's phone poster
const SUNSET = [{ name: 'sunset', art: matchMedia('(max-width: 760px)').matches ? 'wc-sound-sunset-1000.jpg' : 'wc-sound-sunset.jpg', depth: 120, gain: 0.13, slip: 0.25, zoom: 0.3,
  full: true, key: false, feather: [0.02, 0.03, 0.02, 0.12], grow: 1.2, order: -50, groundV: 0.9, mistV: [0.8, 0.72] }];
// one pose per device, written as fit windows (spec 2.3)
const POSES = {
  phone: { target: [0.05, 1.25, 0], yaw: 8, pitch: 7, fov: 28, anchor: [0, -0.10], fit: [4.75, 2.9] },
  desk: { target: [0.05, 1.2, 0.2], yaw: 10, pitch: 8, fov: 24, anchor: [0.02, -0.3], fit: [5.4, 3.6] },   // spec: anchor [0,-0.12], fit [6.2,4.1]; that left the lower 40% lawn
};
// after Send on desktop the camera eases in on the gateway, so the open gate and Stan fill more of the large stage
// (DESIGN-R3 section 1: the change was 5.7% of the desktop stage; phones already show it at 10%)
POSES.deskSent = { ...POSES.desk, target: [0.4, 1.15, 0.2], fit: [4.6, 3.05] };   // a little right of the gate, so Austin stays whole
// returning clients (returning-client spec 5): the camera eases in toward the open gate and the mailbox, Austin whole
POSES.phoneBack = { ...POSES.phone, target: [0.3, 1.15, 0.2], fit: [4.5, 2.7] };
POSES.deskBack = { ...POSES.desk, target: [0.35, 1.1, 0.3], fit: [4.5, 2.95] };
// after a returning client sends, the camera goes on in to the gateway, so Stan, the flag and Austin's folder fill the frame
POSES.phoneBackSent = { ...POSES.phone, target: [0.65, 1.1, 0], fit: [3.8, 2.3] };
POSES.deskBackSent = { ...POSES.desk, target: [0.6, 1.1, 0.2], fit: [3.9, 2.6] };
const fitPose = (P, w, h) => {
  const ppm = Math.min(w / P.fit[0], h / P.fit[1]);
  return { ...P, dist: h / (2 * ppm * Math.tan((P.fov * Math.PI) / 360)) };
};

const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const solid = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
};

// ---------------------------------------------------------------------------------------------
// The model. Fence along x on z = 0; the reader's garden is +z, the street and the Sound beyond.
// ---------------------------------------------------------------------------------------------
function buildGate() {
  const CEDAR = 0xb99468;
  const grainUp = { axis: [1, 0, 1], perUnit: 30, alpha: 0.22, width: 0.7, wobble: 1.4 };
  const grainAlong = { axis: [0, 1, 0], perUnit: 26, alpha: 0.2, width: 0.7, wobble: 1.4 };
  const cedarUp = wash(CEDAR, { partId: true, mottle: 0.8, scale: 1.8, streak: [0.3, 2.6], gaps: 0.55, hatch: grainUp });
  const cedarAlong = wash(CEDAR, { partId: true, mottle: 0.8, scale: 1.8, streak: [2.6, 0.3], gaps: 0.55, hatch: grainAlong });
  const g = { root: new THREE.Group(), paint: [] };
  const add = (obj, step, k = 1) => { g.root.add(obj); g.paint.push({ obj, step, k }); return obj; };

  // uprights: fence posts, arbor posts, 20 flat-topped pickets, the mailbox post
  const up = [];
  for (const x of [-2.10, -1.41, 1.41, 2.10]) up.push({ geo: BOX(0.10, 1.05, 0.10), matrix: T(x, 0.525, 0) });
  for (const x of [-0.72, 0.72]) up.push({ geo: BOX(0.14, 2.25, 0.14), matrix: T(x, 1.125, 0) });
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) up.push({ geo: BOX(0.07, 0.92, 0.02), matrix: T(s * (0.82 + i * 0.14), 0.54, 0.06) });
  up.push({ geo: BOX(0.09, 1.10, 0.09), matrix: T(1.55, 0.55, -0.55) });
  add(solid(mergeParts(up), cedarUp), 0);

  // along: rails, lintel, rafters, knee braces
  const along = [];
  for (const s of [-1, 1]) for (const y of [0.30, 0.80]) along.push({ geo: BOX(1.38, 0.07, 0.05), matrix: T(s * 1.41, y, 0.025) });
  along.push({ geo: BOX(1.90, 0.14, 0.14), matrix: T(0, 2.32, 0) });
  for (const x of [-0.8, -0.4, 0, 0.4, 0.8]) along.push({ geo: BOX(0.07, 0.10, 0.60), matrix: T(x, 2.44, 0) });
  for (const s of [-1, 1]) along.push({ geo: BOX(0.45, 0.06, 0.06), matrix: T(s * 0.49, 2.09, 0, 0, 0, s * rad(-45)) });
  add(solid(mergeParts(along), cedarAlong), 0);

  // the gold gate: a 0.07 frame and eight pickets, hung on the left post, swings toward the reader
  const leaf = [];
  for (const x of [0.035, 1.265]) leaf.push({ geo: BOX(0.07, 1.05, 0.04), matrix: T(x, 0.585, 0) });
  for (const y of [0.095, 1.075]) leaf.push({ geo: BOX(1.30, 0.07, 0.04), matrix: T(0.65, y, 0) });
  for (let i = 0; i < 8; i++) leaf.push({ geo: BOX(0.095, 0.91, 0.02), matrix: T(0.07 + 0.0725 + i * 0.145, 0.585, 0.03) });
  const gate = new THREE.Group();
  gate.position.set(-0.65, 0, 0);
  // the Start button's gold, about 12% lighter so it lands on #D4A853 after the shade glaze (engine.md 3.2)
  gate.add(solid(mergeParts(leaf), wash(0xecc062, { partId: true, mottle: 0.5, scale: 1.6, gaps: 0.25, ink: 0.8 })));
  add(gate, 1);

  // the blank plaque and the planter: one mesh with a colour per part (the mailbox is its own, below)
  const misc = solid(mergeParts([
    { geo: BOX(0.18, 0.12, 0.01), matrix: T(-0.72, 1.50, 0.075), color: 0xf3f0e4 },
    { geo: BOX(0.40, 0.35, 0.40), matrix: T(-1.15, 0.175, 0.45), color: 0xa3978c },
  ]), wash(0xffffff, { vertexColors: true, partId: true, mottle: 0.8, scale: 1.6, gaps: 0.4 }));
  addHull(misc);
  add(misc, 2);

  // the flag on its pivot: down rotation.x = 0, up -90 degrees. The box is turned 45 degrees on its post so the
  // camera sees both its rounded end and the side the flag is on (seen square-on, a flag is edge-on).
  const box = new THREE.Group();
  box.position.set(1.55, 0, -0.55);
  box.rotation.y = rad(-45);
  const flag = new THREE.Group();
  flag.position.set(0.11, 1.27, -0.18);
  const flagMesh = solid(mergeParts([
    { geo: BOX(0.016, 0.016, 0.24), matrix: T(0, 0, 0.12) },
    { geo: BOX(0.02, 0.10, 0.13), matrix: T(0, 0.05, 0.19) },
  ]), wash(0xff8a3d, { partId: true, mottle: 0.5, scale: 3, gaps: 0.2 }));
  flag.add(flagMesh);
  const half = new THREE.CylinderGeometry(0.10, 0.10, 0.46, 12, 1, false, -Math.PI / 2, Math.PI);
  const mailbox = solid(mergeParts([
    { geo: BOX(0.20, 0.22, 0.46), matrix: T(0, 1.21, 0) },
    { geo: half, matrix: T(0, 1.32, 0, 0, -Math.PI / 2) },
    { geo: BOX(0.12, 0.012, 0.12), matrix: T(0, 1.094, 0) },
  ]), wash(0x025965, { partId: true, mottle: 0.8, scale: 1.6, gaps: 0.3 }));
  addHull(mailbox);
  box.add(mailbox, flag);
  add(box, 2);

  // lantern on the right arbor post, facing +z: two bodies in one place, one shown at a time
  const lampAt = new THREE.Vector3(0.72, 1.75, 0.155);
  const lampOff = add(solid(BOX(0.12, 0.18, 0.12), wash(0x6f6a64, { mottle: 0.6, scale: 3 }), lampAt.x, lampAt.y, lampAt.z), 2);
  const lampOn = add(solid(BOX(0.12, 0.18, 0.12), surface('lamp'), lampAt.x, lampAt.y, lampAt.z), 2);
  lampOn.visible = false;
  add(solid(mergeParts([
    { geo: BOX(0.16, 0.03, 0.16), matrix: T(lampAt.x, lampAt.y + 0.105, lampAt.z) },
    { geo: BOX(0.04, 0.04, 0.06), matrix: T(lampAt.x, lampAt.y + 0.06, 0.08) },
  ]), surface('black', { partId: true })), 2);
  // the halo sits behind the post so it lights the water and the sky; over a gold sunset a gold glow vanishes,
  // so it is a pale warm cream. A second, small glow warms the dark cedar right round the lantern (a glow
  // reads on a dark surface: spec 2.4), so "lit" shows at a glance on a phone.
  const halo = glowDecal(0xfff2cf, 1.85, 1);       // UX round 3: 1.6 lit 7.5% of the desktop stage, under the 8% rule
  halo.position.set(0.72, 1.80, -0.40);
  const pool = glowDecal(0xffc24d, 0.62, 1);
  pool.position.set(0.72, 1.74, 0.072);
  const spill = glowDecal(0xffc65c, 2.5, 0.95);      // warm light on the lawn in front of the gate (round 3: 2.2)
  spill.rotation.x = -Math.PI / 2;
  spill.position.set(0.4, 0.012, 0.45);
  halo.visible = pool.visible = spill.visible = false;
  g.root.add(halo, pool, spill);

  // fern in the planter: six leaf cones
  const fern = [];
  for (let i = 0; i < 6; i++) fern.push({ geo: new THREE.ConeGeometry(0.055, 0.5, 6).translate(0, 0.25, 0), matrix: T(-1.15, 0.34, 0.45, rad(i * 60 + 15), rad(32 + (i % 2) * 10)) });
  const fernMesh = solid(mergeParts(fern, 0), surface('leaf', { partId: true, flat: true }));
  addHull(fernMesh);
  add(fernMesh, 3);

  // three stepping stones that fade into the paper toward the reader
  const stoneMat = wash(0xa3978c, { mottle: 0.8, gran: 0.8, scale: 2.4, gaps: 0.6, settle: 0 });
  [[0, 0.70, 1], [0.15, 1.50, 0.75], [-0.10, 2.30, 0.5]].forEach(([x, z, k]) => {
    const st = solid(new THREE.CylinderGeometry(0.225, 0.225, 0.03, 14), stoneMat, x, 0.015, z);
    addHull(st);
    add(st, 3, k);
  });

  Object.assign(g, { gate, flag, lampOff, lampOn, halo, pool, spill });
  return g;
}

// a stand-in figure (at most a few lines) for when js/minis.js is missing
function standIn(color) {
  const f = new THREE.Group(), m = wash(color, { soft: 0.06 });
  f.add(solid(new THREE.CapsuleGeometry(0.17, 0.9, 4, 8), m, 0, 0.62, 0), solid(new THREE.SphereGeometry(0.15, 10, 8), m, 0, 1.55, 0));
  f.userData.mini = { setPose() {}, wake() {}, update() { return false; } };
  return f;
}

// ---------------------------------------------------------------------------------------------
// The stage
// ---------------------------------------------------------------------------------------------
if (section && canvas) bootNpr(canvas, () => {
  const stage = new NprStage(canvas);
  const world = pnwWorld(stage, { layers: SUNSET, frame: { horizonV: 0.505, focusU: 0.72 }, plants: false, firs: false,
    footprint: { x: 0, z: 0, rx: 2.6, rz: 2.6 }, ground: { color: 0xa9a48c }, tufts: { count: 70, ring: 24, radius: 8 } });
  world.ready.then(() => stageEl.classList.add('is-live'));

  // the hour: sunset, sun behind and to the right
  stage.setSun({ dir: [0.5, 0.42, -0.76], radius: 5, center: [0, 0, 0] });
  U.uSkyTint.value.set(1.0, 0.96, 0.88);
  U.uGroundTint.value.set(1.0, 0.94, 0.84);
  U.uGlaze1.value.set(0.93, 0.90, 0.86);
  U.uGlazeS.value.set(0.70, 0.72, 0.80);

  const G = buildGate();
  stage.scene.add(G.root);

  // the people: Austin beside the mailbox outside the fence; Stan in the gateway after Send
  const standins = [];
  const person = (who, pose) => {
    if (!miniMod) { standins.push('minis.js (' + who + ')'); return standIn(who === 'austin' ? 0x5a4e46 : 0x34363a); }
    const f = miniMod.makeMini(who, { pose });
    f.userData.mini.update(1);                 // the kit opens a 6 s idle window at clock 0; start it at 1 so it is 5 s
    return f;
  };
  const austin = person('austin', 'hold-phone');
  austin.position.set(2.05, 0, -0.85);
  austin.rotation.y = rad(-25);
  const stan = person('stan', 'hold-tablet');
  stan.position.set(0.05, 0, -0.35);
  stan.visible = false;
  G.root.add(austin, stan);
  G.paint.push({ obj: austin, step: 2, k: 1 });
  const minis = miniMod ? miniMod.addMinis(stage, [austin, stan], { seconds: 5 }) : { wake() {} };

  seedWash(G.root);                            // the whole model at rest: the same washes on every visit

  // ---- camera: one pose per device, no move ----
  const rig = new CameraRig(stage);
  const pivot = new THREE.Vector3(0, 0, 0);
  let size = [1, 1], beat = 'rest';
  const poseFor = (b) => {
    const phone = DR.phone();
    if (b === 'back') return fitPose(phone ? POSES.phoneBack : POSES.deskBack, size[0], size[1]);
    if (b === 'back-sent') return fitPose(phone ? POSES.phoneBackSent : POSES.deskBackSent, size[0], size[1]);
    if (b === 'sent' && !phone) return fitPose(POSES.deskSent, size[0], size[1]);
    return fitPose(phone ? POSES.phone : POSES.desk, size[0], size[1]);
  };
  stage.onResize = (w, h) => {
    size = [w, h];
    const phone = DR.phone();
    if (phone) stage.look.deckle.set(0, 12, 0, 0); else stage.look.deckle.set(14, 14, 14, 14);
    const p = fitPose(phone ? POSES.phone : POSES.desk, w, h);
    world.fit(rig.restCamera(p), { pivot });      // the painting is fitted to the wide pose, so it covers the near ones
    rig.set(poseFor(beat), true);
  };
  stage.resize();

  // ---- tweens: a tiny list driven by the stage loop ----
  let tweens = [], settleResolve = null;
  const tween = (dur, delay, fn) => tweens.push({ t: -delay, dur, fn });
  const finish = () => { tweens = []; stage.shadowsDirty(); stage.invalidate(); const r = settleResolve; settleResolve = null; if (r) r(); };
  stage.onFrame((dt) => {
    if (!tweens.length) return false;
    for (const tw of tweens) { tw.t += dt; if (tw.t >= 0) tw.fn(clamp(tw.t / tw.dur)); }
    tweens = tweens.filter((tw) => tw.t < tw.dur);
    if (!tweens.length) { finish(); return false; }
    return true;
  });

  // ---- opener: ink first, then paint (1.2 s), staggered by step; skipped with motion off and on the low tier ----
  const low = () => stage.tier === 'low' || stage.path === 'direct';
  const paintAll = (t) => { for (const p of G.paint) setWash(p.obj, p.k * clamp(t * 1.25 - p.step * 0.08)); };
  const opener = motion() && !low();
  paintAll(opener ? 0 : 1);
  // Austin's pose follows the beat: his phone, a wave for a returning client, the folder once she has sent
  const austinPoseFor = (b) => (b === 'back' ? 'wave' : b === 'back-sent' ? 'hold-folder' : 'hold-phone');
  let austinTimer = 0;
  const austinHello = () => {
    if (!miniMod) return;
    const m = austin.userData.mini;
    if (!motion() || low()) { m.setPose(austinPoseFor(beat), { t: 0 }); stage.invalidate(); return; }
    m.setPose('wave'); minis.wake(5); stage.invalidate();
    clearTimeout(austinTimer);
    austinTimer = setTimeout(() => { if (m.pose !== austinPoseFor(beat)) m.setPose(austinPoseFor(beat), { t: 0.5 }); stage.invalidate(); }, 2000);
  };
  const austinTo = (b, animate, delay = 0) => {
    if (!miniMod) return;
    const m = austin.userData.mini, p = austinPoseFor(b);
    clearTimeout(austinTimer);
    if (!animate) { m.setPose(p, { t: 0 }); return; }
    austinTimer = setTimeout(() => { m.setPose(p, { t: 0.45 }); minis.wake(6); stage.invalidate(); }, delay * 1000);
  };
  world.ready.then(() => {
    if (!opener) { austinHello(); return; }
    let t = -0.4, done = false;                 // its own loop callback, so a beat never cuts it short
    stage.onFrame((dt) => {
      if (done) return false;
      t += dt;
      const k = clamp(t / 1.2);
      if (t >= 0) paintAll(ease.out(k));
      if (k < 1) return true;
      done = true; stage.shadowsDirty(); stage.invalidate();
      return false;
    });
    setTimeout(austinHello, 1300);
    stage.invalidate();
  });

  // ---- beats ----
  const ORDER = { rest: 0, lit: 1, back: 1.5, sent: 2, 'back-sent': 3 };
  const GOAL = {
    rest: { lit: 0, flag: 0, gate: 0, stan: 0, turn: 0 }, lit: { lit: 1, flag: 0, gate: 0, stan: 0, turn: 0 },
    sent: { lit: 1, flag: 1, gate: 1, stan: 1, turn: 0 },
    back: { lit: 1, flag: 0, gate: 1, stan: 0, turn: 1 }, 'back-sent': { lit: 1, flag: 1, gate: 1, stan: 1, turn: 1 },
  };
  const cur = { lit: 0, flag: 0, gate: 0, stan: 0, turn: 0 };
  const set = {
    lit(v) { G.lampOff.visible = v < 0.5; G.lampOn.visible = v >= 0.5; G.halo.visible = G.pool.visible = G.spill.visible = v > 0.001; G.halo.userData.wash = G.pool.userData.wash = G.spill.userData.wash = v; },
    flag(v) { G.flag.rotation.x = rad(-90) * v; },
    gate(v) { G.gate.rotation.y = rad(-68) * v; },   // spec -80: from the yaw-8 camera that is edge-on; -68 shows the gold face
    stan(v) { stan.visible = v > 0.001; setWash(stan, v); },
    // Austin turns to the reader and steps out from behind the mailbox, so the wave is seen
    turn(v) { austin.rotation.y = rad(-25 + 25 * v); austin.position.z = -0.85 + 0.5 * v; },
  };
  const put = (k, v) => { cur[k] = v; set[k](v); };
  let stanTimer = 0;
  const stanPose = (wave) => {
    if (!miniMod) return;
    const m = stan.userData.mini;
    clearTimeout(stanTimer);
    if (!wave) { m.setPose('hold-tablet', { t: 0 }); return; }
    m.setPose('wave'); minis.wake(5);
    stanTimer = setTimeout(() => { m.setPose('hold-tablet', { t: 0.5 }); stage.invalidate(); }, 2000);
  };

  function show(name, snap) {
    const goal = GOAL[name];
    if (!goal) return Promise.resolve();
    const prev = beat;
    // going back cuts, except "Worked with us before" -> "First time with us", which plays in reverse
    const back = ORDER[name] < ORDER[prev] && !(prev === 'back' && (name === 'rest' || name === 'lit'));
    beat = name;
    tweens = [];
    if (settleResolve) { const r = settleResolve; settleResolve = null; r(); }
    const animate = !snap && !back && motion();
    rig.set(poseFor(name), !animate);           // eases (rig damping) with the gate
    if (!animate) {
      for (const k of Object.keys(goal)) put(k, goal[k]);
      if (goal.stan) stanPose(false);
      austinTo(name, false);
      stage.shadowsDirty(); stage.invalidate();
      return Promise.resolve();
    }
    const from = { ...cur };
    const run = (k, dur, delay, fn = (x) => x) => { if (from[k] !== goal[k]) tween(dur, delay, (t) => put(k, from[k] + (goal[k] - from[k]) * fn(t))); };
    const closing = goal.gate < from.gate;      // back to First time: the gate shuts first, then the lantern goes out
    run('lit', 0.3, closing ? 0.7 : 0);
    run('flag', 0.4, 0, ease.out);
    run('gate', 0.8, closing ? 0 : 0.3, ease.inOut);
    run('turn', 0.6, closing ? 0 : 0.2, ease.inOut);
    if (austinPoseFor(name) !== austinPoseFor(prev)) austinTo(name, true, closing ? 0 : 0.3);
    if (from.stan !== goal.stan) { tween(0.6, from.gate >= 1 ? 0.35 : 1.0, (t) => { if (t > 0 && !stan.visible) stanPose(true); put('stan', t); }); }
    if (!tweens.length) { stage.invalidate(); return Promise.resolve(); }
    stage.invalidate();
    return new Promise((res) => { settleResolve = res; });
  }

  // slow phone: once the engine has given up pixel ratio, pooling and shadows, show the painting instead
  stage.onFrame(() => {
    if (stage.degraded === 2 && stage.slowFrames > 45) { DR.useStills(stageEl); setTimeout(() => stage.dispose(), 0); }
    return false;
  });

  Object.assign(window.__dr = window.__dr || { beats: ['rest'], beat: 'rest', go: () => Promise.resolve(), switches: [] }, { stage, world, rig, kit: null, standins, ready: world.ready });
  section.addEventListener('dr:beat', (e) => e.detail.wait(show(e.detail.name, e.detail.snap)));
  show(window.__dr.beat, true);                // the page may already be on a later beat
  return stage;
});
