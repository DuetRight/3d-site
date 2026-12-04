// js/page-bathrooms.js: the Bathrooms & Pricing 3D (DESIGN-SPEC 3.2). Loaded only by DR.scene, so only with WebGL.
// The shower on its floor island at dusk: a slab, one long back wall, the kit's alcove shower at its right end,
// the rest of a bathroom along the wall in ink, and an unnamed crew figure on the mat who turns the water on from
// the dry floor. Listens to dr:beat from js/ui-bathrooms.js and adds the 3D members to window.__dr.
import { THREE, ease, rbox } from './kit.js?v=8185848c';
import { NprStage, CameraRig, bootNpr } from './npr-stage.js?v=8d7e954a';
import { surface, SURFACE, wash, glowDecal, setWash, seedWash, watercolorize, bathPick, U, hexV3 } from './npr.js?v=90439136';
import { pnwWorld, mergeParts, T } from './world.js?v=17703942';
import { MAT, toilet } from './bath-parts.js?v=df4427e5';

const kitMod = await import('./shower-kit.js?v=165346ab').catch((e) => (console.warn('[dr] shower-kit missing', e), null));
const miniMod = await import('./minis.js?v=30be5b7d').catch((e) => (console.warn('[dr] minis missing', e), null));

const section = document.querySelector('.selector');
const stageEl = section.querySelector('.stage');
const canvas = stageEl.querySelector('canvas');
const LIFT = 0.12;
const LEVELS = ['walkin', 'curbless', 'full', 'upscale'];

// a box from its extents, as a mergeParts part
const bx = (x0, x1, y0, y1, z0, z1, color, id) => ({
  geo: new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), matrix: T((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), color, id,
});
const mesh = (geo, mat, name, cast = true) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; return m; };
const merged = (parts, mat, name) => mesh(mergeParts(parts), mat, name);
const VC = () => wash(0xffffff, { vertexColors: true, partId: true, mottle: 0.6, scale: 1.2, gaps: 0.4 });

bootNpr(canvas, async () => {
  const stage = new NprStage(canvas);
  const motion = DR.motion;

  // ---------------- the world: one opaque layer of the dusk painting, 3D firs as silhouettes ----------------
  const DUSK = [{ name: 'dusk', art: 'wc-evening-firs.jpg', depth: 120, gain: 0.13, slip: 0.25, zoom: 0.3, full: true,
    key: false, feather: [0.02, 0.03, 0.02, 0.12], grow: 1.2, order: -50, groundV: 0.9, mistV: [0.8, 0.72] }];
  const firs = [[-3.4, -1.2, 6.5], [-3.6, 0.8, 5.2], [5.6, -1.5, 7.0], [6.4, 1.0, 5.6], [1.0, -3.2, 7.4], [3.4, -3.6, 6.2]]
    .map(([x, z, h]) => ({ x, z, h, tint: 0x455454 }));
  const world = pnwWorld(stage, { layers: DUSK, frame: { horizonV: 0.78, focusU: 0.5 }, plants: false,
    footprint: { x: 1.1, z: 1.0, rx: 3.0, rz: 1.7 }, ground: { color: 0x565c50 }, tufts: { count: 60, ring: 30, radius: 9 }, firs });
  world.ready.then(() => stageEl.classList.add('is-live'));

  // dusk: the valve wall is lit, the white tile takes the low sun
  stage.setSun({ dir: [-0.35, 0.8, 0.5], radius: 4.5, center: [1.8, 0, 0.8] });
  U.uSkyTint.value.set(0.86, 0.93, 0.97);
  U.uGroundTint.value.set(1.0, 0.95, 0.86);
  U.uGlazeS.value.set(0.62, 0.70, 0.76);
  U.uHazeColor.value.copy(hexV3(0x4a6a6c));

  // ---------------- materials ----------------
  const M = {
    floor: surface('floorTile', { hatch: { ...SURFACE.floorTile.hatch, perUnit: 1 / 0.305 } }),
    wall: wash(0xe9e4d8, { mottle: 0.7, gran: 0.6, scale: 0.3, streak: [1, 0.5], pool: 0.6, gaps: 0.4 }),
    cap: wash(0x34363a, { mottle: 0.5, gran: 0.5, scale: 2.0, pool: 0.3 }),
    walnut: surface('oak', { color: 0x7a5a3c }),
    quartz: surface('stone', { color: 0xece7dd, mottle: 0.5 }),
    porcelain: surface('porcelain'),
    black: surface('black'),
    mirror: surface('mirror'),
    lamp: surface('lamp'),
    mat: surface('teal'),
    heat: surface('floorTile', { color: 0xe2d5bc, ink: 0.15, hatch: { ...SURFACE.floorTile.hatch, perUnit: 1 / 0.305 } }),
    water: wash(0xd9dfdc, { mottle: 0.7, scale: 1.0, streak: [2.4, 0.5], ink: 0.6 }),
  };

  const model = new THREE.Group(); model.name = 'bathroom-island'; model.position.y = LIFT;
  stage.scene.add(model);

  // floor slab, top at y 0, with a 0.04 recess over the shower footprint (a curbless pan sits just under the floor)
  const SX0 = 1.86, SX1 = 3.384, SD = 0.813;
  const slab = merged([
    bx(-0.25, SX0, -0.12, 0, -0.14, 2.35, 0xffffff, 0), bx(SX1, 3.75, -0.12, 0, -0.14, 2.35, 0xffffff, 0),
    bx(SX0, SX1, -0.12, 0, SD, 2.35, 0xffffff, 0), bx(SX0, SX1, -0.12, 0, -0.14, 0, 0xffffff, 0),
    bx(SX0, SX1, -0.12, -0.04, 0, SD, 0xffffff, 0),
  ], M.floor, 'slab');
  model.add(slab);

  // the shower (kit frame: head wall at x 0, valve wall at x W); a stand-in box if the kit is missing
  const standins = [];
  let showerG, kit = null;
  if (kitMod) {
    showerG = kitMod.makeShower({ footprint: 'alcove', finish: 'subway', threshold: 'curb', enclosure: 'glass', head: 'wallArm', cut: 'head', apron: false });
    kit = showerG.userData.kit;
  } else {
    showerG = new THREE.Group(); showerG.add(mesh(new THREE.BoxGeometry(1.524, 2.2, 0.813), M.wall, 'shower-standin'));
    showerG.children[0].position.set(0.762, 1.1, 0.406); standins.push('shower-kit');
  }
  showerG.position.set(SX0, 0, 0);
  model.add(showerG);

  // the rest of the bathroom along the wall: ink until "full"
  const room = new THREE.Group(); room.name = 'room'; model.add(room);
  const wallR = merged([bx(0, 1.75, 0, 2.2, -0.11, 0, 0xffffff, 1)], M.wall, 'room-wall');
  const capR = merged([bx(0, 1.75, 2.2, 2.23, -0.11, 0, 0xffffff, 1)], M.cap, 'room-cap');
  const vanity = (w, cx, basins) => {
    const g = new THREE.Group();
    g.add(merged([bx(cx - w / 2, cx + w / 2, 0.42, 0.82, 0, 0.48, 0x7a5a3c, 1)], M.walnut, 'vanity-body'));
    g.add(merged([bx(cx - w / 2 - 0.01, cx + w / 2 + 0.01, 0.82, 0.85, 0, 0.50, 0xffffff, 2)], M.quartz, 'vanity-top'));
    const fix = [];
    for (const bxc of basins) {
      fix.push(bx(bxc - 0.25, bxc + 0.25, 0.85, 0.862, 0.09, 0.44, 0xf6f4ee, 3));
      fix.push(bx(bxc - 0.015, bxc + 0.015, 0.85, 1.0, 0.04, 0.07, 0x3d3a38, 4), bx(bxc - 0.015, bxc + 0.015, 0.97, 1.0, 0.07, 0.17, 0x3d3a38, 4));
    }
    g.add(merged(fix, VC(), 'vanity-fixtures'));
    return g;
  };
  const mirrorAt = (cx, w, h) => {
    const g = new THREE.Group();
    g.add(merged([bx(cx - w / 2 - 0.02, cx + w / 2 + 0.02, 1.5 - h / 2 - 0.02, 1.5 + h / 2 + 0.02, 0, 0.015, 0xffffff, 1)], M.black, 'mirror-frame'));
    g.add(merged([bx(cx - w / 2, cx + w / 2, 1.5 - h / 2, 1.5 + h / 2, 0.015, 0.03, 0xffffff, 2)], M.mirror, 'mirror'));
    return g;
  };
  const barLight = (cx, w) => {
    const g = new THREE.Group();
    g.add(merged([bx(cx - w / 2, cx + w / 2, 1.99, 2.05, 0.02, 0.08, 0xffffff, 1)], M.lamp, 'bar-light'));
    const glow = glowDecal(0xf2c476, 0.62 * Math.max(1, w / 0.5) ** 0.5, 1); glow.position.set(cx, 1.55, 0.011); glow.name = 'glow';
    g.add(glow);
    return g;
  };
  const van1 = vanity(0.90, 1.12, [1.12]), mir1 = mirrorAt(1.12, 0.60, 0.80), light1 = barLight(1.12, 0.50);
  const wc = toilet('new'); watercolorize(wc, bathPick(MAT)); wc.position.set(0.30, 0, 0.0); wc.name = 'toilet';
  room.add(wallR, capR, van1, mir1, light1, wc);
  // left to right: the order the room takes its paint at "full"
  const ROOM = [wc, wallR, capR, van1, mir1, light1];

  const mat = merged([bx(2.925, 3.675, 0, 0.01, 0.96, 1.44, 0xffffff, 1)], M.mat, 'bath-mat');
  model.add(mat);

  // the upscale set: wider slab and wall, double vanity, soaking tub with a floor filler, heat strips, the bench
  const ext = new THREE.Group(); ext.name = 'upscale'; ext.visible = false; model.add(ext);
  ext.add(merged([bx(-1.60, -0.25, -0.12, 0, -0.14, 2.35, 0xffffff, 0)], M.floor, 'slab-ext'));
  ext.add(merged([bx(-1.60, 0, 0, 2.2, -0.11, 0, 0xffffff, 1)], M.wall, 'wall-ext'));
  ext.add(merged([bx(-1.60, 0, 2.2, 2.23, -0.11, 0, 0xffffff, 1)], M.cap, 'cap-ext'));
  const van2 = vanity(1.50, 0.92, [0.55, 1.29]), mir2 = new THREE.Group();
  mir2.add(mirrorAt(0.55, 0.50, 0.75), mirrorAt(1.29, 0.50, 0.75));
  const light2 = barLight(0.92, 1.1);
  const tub = new THREE.Group(); tub.name = 'soaking-tub';
  // the tub stands clear of the toilet (x -1.56..-0.84 against the toilet's -0.53), filler at its foot
  const shell = mesh(rbox(0.72, 0.56, 1.55, 0.25), M.porcelain, 'tub-shell'); shell.position.set(-1.20, 0.28, 1.35); tub.add(shell);
  tub.add(merged([bx(-1.43, -0.97, 0.556, 0.563, 0.78, 1.92, 0xffffff, 1)], M.water, 'tub-water'));
  tub.add(merged([bx(-1.215, -1.185, 0, 0.95, 2.19, 2.22, 0x3d3a38, 1), bx(-1.215, -1.185, 0.92, 0.95, 2.06, 2.22, 0x3d3a38, 1)], M.black, 'tub-filler'));
  // the heated floor: one faint warm wash over the tiles in front of the wall (not raised strips)
  const strips = merged([bx(-1.50, 1.80, 0.001, 0.004, 0.55, 2.28, 0xffffff, 1)], M.heat, 'heat-floor');
  strips.castShadow = false;
  ext.add(van2, mir2, light2, tub, strips);

  // the unnamed crew figure, on the mat at the kit's stand mark, facing the shower
  let fig = null;
  const standW = new THREE.Vector3(3.504, 0, 1.113), valveW = new THREE.Vector3(3.384, 1.10, 0.563);
  if (kit) {
    model.updateMatrixWorld(true);
    showerG.localToWorld(standW.copy(kit.anchors.stand)); model.worldToLocal(standW);
  }
  if (miniMod) {
    fig = miniMod.makeMini('crew', { pose: 'stand', prop: null, scale: 1, idle: false });
    fig.position.copy(standW); fig.rotation.y = Math.PI;
    model.add(fig);
  } else {
    fig = new THREE.Group(); const b = mesh(new THREE.CapsuleGeometry(0.18, 1.2, 4, 8), M.wall, 'figure-standin'); b.position.y = 0.8; fig.add(b);
    fig.position.copy(standW); model.add(fig); standins.push('minis');
  }
  const mini = fig.userData.mini || null;

  // ---------------- washes ----------------
  seedWash(model);
  const wv = new Map();                      // object -> its target wash (0 ink, 1 painted)
  let openK = (motion && stage.tier !== 'low') ? 0 : 1;   // the opener: everything starts as a drawing
  const setW = (obj, v) => { wv.set(obj, v); setWash(obj, v * openK); };
  const reWash = () => { for (const [o, v] of wv) setWash(o, v * openK); stage.invalidate(); };
  setW(slab, 1); setW(showerG, 1); setW(mat, 1); setW(fig, 1);
  for (const p of ROOM) setW(p, 0);
  setW(ext, 0);

  // ---------------- tweens on the stage loop ----------------
  const tweens = new Set();
  const tween = (dur, fn, { delay = 0, snap = false, curve = ease.inOut } = {}) => {
    if (snap || dur <= 0 || !motion) { fn(1); stage.shadowsDirty(); stage.invalidate(); return Promise.resolve(); }
    return new Promise((res) => { tweens.add({ t: -delay, dur, fn, res, curve }); stage.invalidate(); });
  };
  stage.onFrame((dt) => {
    if (!tweens.size) return false;
    for (const tw of [...tweens]) {
      tw.t += dt;
      if (tw.t < 0) continue;
      const k = Math.min(1, tw.t / tw.dur);
      tw.fn(tw.curve(k));
      if (k >= 1) { tweens.delete(tw); tw.res(); }
    }
    if (!tweens.size) stage.shadowsDirty();
    return true;
  });
  const fadeTo = (obj, to, o) => { const from = wv.get(obj) ?? 1; return tween(o.dur ?? 0.6, (k) => { wv.set(obj, from + (to - from) * k); setWash(obj, (from + (to - from) * k) * openK); }, o); };

  // the shower's own animations; a held (harness) water state freezes its streaks after 5 s (idle motion stops)
  let frozen = false;
  if (kit) {
    kit.stage = stage;
    stage.onFrame((dt, time) => { const busy = kit.update(frozen ? 0 : dt, time, stage.camera); return busy && !frozen; });
  }
  if (mini) stage.onFrame((dt, t) => mini.update(dt, t));

  // ---------------- camera: fit windows (2.3), one per level ----------------
  const POSE = {
    shower: { target: [2.72, 1.10, 0.75], phone: { anchor: [0.02, 0], fit: [3.1, 2.62] }, desk: { anchor: [0.02, -0.02], fit: [4.6, 3.3] } },
    full: { target: [1.80, 1.07, 0.85], phone: { anchor: [0, 0], fit: [4.75, 3.0] }, desk: { anchor: [0, -0.02], fit: [5.6, 3.6] } },
    upscale: { target: [1.15, 1.02, 0.90], phone: { anchor: [0, 0], fit: [6.2, 3.2] }, desk: { anchor: [0, -0.02], fit: [6.9, 4.2] } },
  };
  const windowOf = (level) => (level === 'full' ? 'full' : level === 'upscale' ? 'upscale' : 'shower');
  const pose = (key) => {
    const P = POSE[key], phone = DR.phone(), d = phone ? P.phone : P.desk, fov = phone ? 26 : 24;
    const ppm = Math.min(stage.width / d.fit[0], stage.height / d.fit[1]);
    return { target: P.target, yaw: phone ? -26 : -28, pitch: 20, fov, anchor: d.anchor, dist: stage.height / (2 * ppm * Math.tan(fov * Math.PI / 360)) };
  };
  const rig = new CameraRig(stage);
  const cur = { level: null, enclosure: 'glass', win: 'shower' };
  stage.onResize = () => {
    const phone = DR.phone();
    if (phone) stage.look.deckle.set(10, 10, 10, 10); else stage.look.deckle.set(14, 14, 14, 14);
    world.fit(rig.restCamera(pose('shower')), { pivot: new THREE.Vector3(2.6, 0, 0.6) });
    rig.set(pose(cur.win), true);
  };
  stage.resize();

  // ---------------- the valve moment ----------------
  let waterTok = 0, wet = false;
  const valveNow = () => (kit ? kit.valveWorld(new THREE.Vector3()) : model.localToWorld(valveW.clone()));
  const dry = (snap) => {
    waterTok++; frozen = false;
    if (!wet) return Promise.resolve();
    wet = false;
    if (!kit) return Promise.resolve();
    return Promise.all([tween(0.3, (k) => kit.valveTurn(1 - k), { snap }), tween(0.4, (k) => kit.spray(1 - k), { snap })]);
  };
  const water = (snap) => {
    const tok = ++waterTok; frozen = false; wet = true;
    if (mini) mini.setPose('reach', { target: valveNow(), t: snap || !motion ? 0 : 0.5, prop: null });
    if (!kit) return Promise.resolve();
    kit.ring(true);
    if (snap || !motion) {
      kit.valveTurn(1); kit.spray(1); stage.shadowsDirty(); stage.invalidate();
      // motion off: snap back after 3 s; the harness's held state stays wet, its streaks stop at 5 s
      setTimeout(() => { if (tok !== waterTok) return; if (snap) { frozen = true; stage.invalidate(); } else dry(true); }, snap ? 5000 : 3000);
      return Promise.resolve();
    }
    setTimeout(() => { if (tok === waterTok) dry(false); }, 3000);
    return Promise.all([
      tween(0.4, (k) => kit.valveTurn(k), { delay: 0.5 }),
      tween(0.8, (k) => kit.spray(k), { delay: 0.9, curve: ease.out }),
    ]);
  };

  // ---------------- beats ----------------
  let userMoved = false;
  const show = (name, snap) => {
    if (name === 'water') return water(snap);
    const [level, p] = name.split('-');
    if (!LEVELS.includes(level)) return Promise.resolve();
    const enc = p === 'pony' ? 'pony' : 'glass';
    const prev = cur.level;
    const back = prev && LEVELS.indexOf(level) < LEVELS.indexOf(prev), jump = prev && Math.abs(LEVELS.indexOf(level) - LEVELS.indexOf(prev)) > 1;
    snap = snap || !prev || back || jump;
    cur.level = level;
    const waits = [dry(snap)];
    if (kit) {
      if (kit.enclosure !== enc) { kit.setEnclosure(enc, { snap }); waits.push(new Promise((r) => setTimeout(r, snap ? 0 : 650))); }
      const thr = level === 'curbless' || level === 'upscale' ? 'curbless' : 'curb';
      if (kit.threshold !== thr) kit.setThreshold(thr, { snap });
      kit.setBench(level === 'upscale', { snap });
    }
    // the room: ink until "full", painted from left to right
    const painted = level === 'full' || level === 'upscale';
    ROOM.forEach((part, i) => { if ((wv.get(part) ?? 0) !== (painted ? 1 : 0)) waits.push(fadeTo(part, painted ? 1 : 0, { dur: 0.5, delay: painted ? i * 0.1 : 0, snap })); });
    // upscale: the extension appears in ink, then paints; the single vanity gives way to the double one
    const up = level === 'upscale';
    if (up !== ext.visible) {
      ext.visible = up; van1.visible = !up; mir1.visible = !up; light1.visible = !up;
      if (up) { wv.set(ext, 0); setWash(ext, 0); waits.push(fadeTo(ext, 1, { dur: 0.8, delay: 0.4, snap })); } else setW(ext, 0);
      const x0 = wc.position.x, x1 = up ? -0.30 : 0.30;
      waits.push(tween(0.6, (k) => { wc.position.x = x0 + (x1 - x0) * k; }, { snap }));
      stage.shadowsDirty();
    }
    const win = windowOf(level);
    if (win !== cur.win || snap) { cur.win = win; rig.set(pose(win), snap); }
    cur.enclosure = enc;
    if (mini && mini.pose === 'reach' && kit) mini.setPose('reach', { target: valveNow(), t: 0, prop: null });
    stage.invalidate();
    return Promise.all(waits);
  };

  Object.assign(window.__dr, { stage, world, rig, kit, standins, ready: world.ready });
  section.addEventListener('dr:beat', (e) => { if (e.detail.name !== 'water' || !e.detail.snap) userMoved = true; e.detail.wait(show(e.detail.name, e.detail.snap)); });
  show(window.__dr.beat === 'water' ? 'walkin' : window.__dr.beat, true);

  // ---------------- the opener: drawn first, then painted; then the valve moment plays once ----------------
  world.ready.then(() => {
    if (kit) kit.ring(true);
    if (openK >= 1) { reWash(); return; }
    tween(1.2, (k) => { openK = k; reWash(); }, { delay: 0.4, curve: ease.out }).then(() => {
      setTimeout(() => { if (!userMoved && motion) { userMoved = true; window.__dr.go('water'); } }, 1200);
    });
  });

  // a slow phone that is still slow after the engine has dropped everything it can: show the stills
  stage.onFrame(() => { if (stage.degraded === 2 && stage.slowFrames > 45) DR.useStills(stageEl); return false; });
  return stage;
});
