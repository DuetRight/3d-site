// js/page-pricing.js: the Pricing 3D (DESIGN-R3 2). Loaded only by DR.scene, so only with WebGL.
// One small bathroom at dusk. Stage 0 is today's room (an almond tub with a curtain, dated tile, an old oak vanity,
// an old toilet, a beige floor); stages 1 to 4 are the Afters of the four levels. Each level is a list of beats
// (a few keys tweened together, a camera, a stage label); a change of state plays the beats between, forward or in
// reverse, skipped levels fast. Listens to dr:beat from js/ui-pricing.js and adds the 3D members to window.__dr.
import { THREE, ease, rbox, PACE, motionOK } from './kit.js?v=5ce0975c';
import { NprStage, CameraRig, bootNpr, lookAround } from './npr-stage.js?v=a181e268';
import { surface, SURFACE, wash, decal, glowDecal, setWash, seedWash, watercolorize, bathPick, U, hexV3 } from './npr.js?v=3e922e6c';
import { pnwWorld, mergeParts, T } from './world.js?v=5619d29e';
import { addShowerCraft, floatingVanity, trackCraft } from './craft-props.js?v=0eb14605';
import { MAT, toilet } from './bath-parts.js?v=6c43c4c7';

const kitMod = await import('./shower-kit.js?v=f1312d0d').catch((e) => (console.warn('[dr] shower-kit missing', e), null));
const miniMod = await import('./minis.js?v=9cb48a83').catch((e) => (console.warn('[dr] minis missing', e), null));

const section = document.querySelector('.selector');
const stageEl = section.querySelector('.stage');
const canvas = stageEl.querySelector('canvas');
const LIFT = 0.12;
const LV = ['walkin', 'curbless', 'full', 'upscale'];
const CAM = { walkin: 'alcove', curbless: 'entry', full: 'room', upscale: 'wide' };

const bx = (x0, x1, y0, y1, z0, z1, color = 0xffffff, id = 1) => ({
  geo: new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), matrix: T((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), color, id,
});
const mesh = (geo, mat, name, cast = true) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; return m; };
const merged = (parts, mat, name, cast = true) => mesh(mergeParts(parts), mat, name, cast);
const grp = (name, ...kids) => { const g = new THREE.Group(); g.name = name; kids.forEach((k) => k && g.add(k)); return g; };
const VC = (o = {}) => wash(0xffffff, { vertexColors: true, partId: true, mottle: 0.6, scale: 1.2, gaps: 0.4, ...o });
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const seg = (v, a, b) => clamp01((v - a) / (b - a));

bootNpr(canvas, async () => {
  const stage = new NprStage(canvas);
  trackCraft(stage);
  const phone0 = DR.phone();

  // ---------------- the world: the dusk painting, a stop lighter on phones (B8), 3D firs as silhouettes ----------------
  const DUSK = [{ name: 'dusk', art: 'wc-evening-firs.jpg', depth: 120, gain: 0.13, slip: 0.25, zoom: 0.3, full: true,
    key: false, feather: [0.02, 0.03, 0.02, 0.12], grow: 1.2, order: -50, groundV: 0.9, mistV: [0.8, 0.72], opacity: phone0 ? 0.74 : 0.9 }];
  const firs = [[-4.6, -1.4, 6.5], [-4.9, 0.9, 5.2], [6.2, -1.6, 7.0], [7.0, 1.0, 5.6], [0.4, -3.4, 7.4], [3.6, -3.8, 6.2]]
    .map(([x, z, h]) => ({ x, z, h, tint: 0x4d5c5a }));
  const world = pnwWorld(stage, { layers: DUSK, frame: { horizonV: 0.78, focusU: 0.5 }, plants: false,
    footprint: { x: 0.9, z: 1.0, rx: 3.6, rz: 1.8 }, ground: { color: 0x5f6658 }, tufts: { count: 60, ring: 30, radius: 9 }, firs });
  world.ready.then(() => stageEl.classList.add('is-live'));
  stage.setSun({ dir: [-0.35, 0.8, 0.5], radius: 5.5, center: [1.0, 0, 0.9] });
  U.uSkyTint.value.set(0.88, 0.94, 0.97);
  U.uGroundTint.value.set(1.0, 0.96, 0.88);
  U.uGlazeS.value.set(0.64, 0.71, 0.76);
  U.uHazeColor.value.copy(hexV3(0x4f6e70));

  // ---------------- materials: today's room is tired and muted; what a level builds is in full colour ----------------
  const hatch = (per, alpha = 0.26) => ({ axis: [1, 0, 0], axis2: [0, 0, 1], perUnit: per, alpha, width: 0.75, wobble: 0.02 });
  const M = {
    vinyl: surface('floorTile', { color: 0xcdb991, mottle: 0.7, hatch: hatch(1 / 0.3, 0.16) }),
    floor: surface('floorTile', { hatch: { ...SURFACE.floorTile.hatch, perUnit: 1 / 0.305 } }),
    oldTile: wash(0xc9b998, { ...(({ color, ...r }) => r)(SURFACE.wallTile), ink: 1, mottle: 0.7, hatch: { axis: [1, 0, 0], axis2: [0, 1, 0], perUnit: 10, alpha: 0.3, width: 0.7, wobble: 0.02 } }),
    oldPaint: wash(0xb9b49a, { mottle: 0.8, gran: 0.6, scale: 0.3, streak: [1, 0.5], pool: 0.6, gaps: 0.4 }),
    wall: wash(0xece6da, { mottle: 0.7, gran: 0.6, scale: 0.3, streak: [1, 0.5], pool: 0.6, gaps: 0.4 }),
    cap: wash(0x34363a, { mottle: 0.5, gran: 0.5, scale: 2.0, pool: 0.3 }),
    oldOak: surface('oak', { color: 0x8c6a46, mottle: 0.8 }),
    yellowed: surface('stone', { color: 0xe0cf98, mottle: 0.6 }),
    walnut: surface('oak', { color: 0x7a5a3c }),
    quartz: surface('stone', { color: 0xf1ece2, mottle: 0.5 }),
    black: surface('black'),
    mirror: surface('mirror'),
    oldMirror: surface('mirror', { color: 0xb7bcb4 }),
    lamp: surface('lamp'),
    mat: surface('teal'),
    porcelain: surface('porcelain'),
    water: wash(0xcfe0de, { mottle: 0.7, scale: 1.0, streak: [2.4, 0.5], ink: 0.6 }),
    joist: surface('lumber', { color: 0xffffff, partId: true, vertexColors: true }),
  };

  const model = grp('pricing-room'); model.position.y = LIFT;
  stage.scene.add(model);

  // ---------------- footprint: the alcove at the right end of the back wall ----------------
  const SX0 = 1.86, SW = 1.524, SX1 = SX0 + SW, SD = 0.813, STRIP = 0.45;
  const floorParts = () => [
    bx(-0.25, SX0, -0.12, 0, -0.14, 2.35), bx(SX1, 3.75, -0.12, 0, -0.14, 2.35), bx(SX0, SX1, -0.12, 0, SD + STRIP, 2.35),
    bx(SX0, SX1, -0.12, 0, -0.14, 0), bx(SX0, SX1, -0.12, -0.06, 0, SD),
  ];
  const oldFloor = merged(floorParts(), M.vinyl, 'floor-old');
  const newFloor = merged(floorParts(), M.floor, 'floor-new');
  const stripG = grp('floor-strip',
    merged([bx(SX0, SX1, -0.12, 0, SD, SD + STRIP)], M.vinyl, 'strip-old'),
    merged([bx(SX0, SX1, -0.12, 0, SD, SD + STRIP)], M.floor, 'strip-new'));
  model.add(oldFloor, newFloor, stripG);

  // the floor in section at the entry (curbless): tile flush with the room floor, falling 2% to the linear drain,
  // the membrane under it, the mortar bed, a recessed subfloor and the joists; faces the camera (+z) at the entry line
  const section3 = (() => {
    const ps = [], W = SW, drainX = 0.27, top = (x) => -0.001 - (W - Math.max(x, drainX)) * 0.028;   // 2%, drawn a little steeper so it reads
    const n = 8, layer = (y0f, y1f, color, id) => {
      for (let i = 0; i < n; i++) {
        const a = (W * i) / n, b = (W * (i + 1)) / n, ya = y0f((a + b) / 2), yb = y1f((a + b) / 2);
        ps.push(bx(SX0 + a, SX0 + b, Math.min(ya, yb), Math.max(ya, yb), SD - 0.02, SD + 0.004, color, id));
      }
    };
    layer((x) => top(x), (x) => top(x) - 0.012, 0xd3cbbb, 1);                       // tile
    layer((x) => top(x) - 0.012, (x) => top(x) - 0.017, 0xee8b45, 2);              // membrane
    layer((x) => top(x) - 0.017, () => -0.072, 0xa7a296, 3);                       // mortar bed, thicker at the entry
    ps.push(bx(SX0, SX1, -0.09, -0.072, SD - 0.02, SD + 0.004, 0xd9bf8c, 4));       // recessed subfloor
    for (let x = SX0 + 0.05; x < SX1; x += 0.406) ps.push(bx(x - 0.02, x + 0.02, -0.12, -0.09, SD - 0.3, SD + STRIP, 0xe3c896, 5 + ps.length));
    ps.push(bx(SX0 + drainX - 0.03, SX0 + drainX + 0.03, -0.045, top(drainX) - 0.004, SD - 0.02, SD + 0.006, 0x3d3a38, 40));   // the drain body
    ps.push(bx(SX0, SX1, -0.12, -0.1, SD, SD + STRIP, 0xd9bf8c, 41));               // the opened bay's floor
    return merged(ps, M.joist, 'floor-section', false);
  })();
  section3.visible = false;
  model.add(section3);

  // ---------------- the walls of the room (left of the alcove), today's and new; the cut stub at the left end ----------------
  const oldWall = grp('wall-old',
    merged([bx(-0.25, 1.75, -0.06, 1.2, -0.11, 0)], M.oldTile, 'wall-old-tile'),
    merged([bx(-0.25, 1.75, 1.2, 2.2, -0.11, 0)], M.oldPaint, 'wall-old-paint'));
  const newWall = merged([bx(-0.25, 1.75, -0.06, 2.2, -0.11, 0)], M.wall, 'wall-new');
  const capR = merged([bx(-0.25, 1.75, 2.2, 2.23, -0.115, 0.004)], M.cap, 'wall-cap');
  // the left end: a short full-height return, so "the wall moves out" can be seen at Upscale
  const stub = grp('stub',
    merged([bx(-0.11, 0, -0.06, 2.2, -0.11, 0.62)], M.oldPaint, 'stub-old'),
    merged([bx(-0.11, 0, -0.06, 2.2, -0.11, 0.62)], M.wall, 'stub-new'),
    merged([bx(-0.115, 0.004, 2.2, 2.23, -0.115, 0.624)], M.cap, 'stub-cap'));
  stub.position.x = -0.25;
  model.add(oldWall, newWall, capR, stub);

  // ---------------- today's furniture ----------------
  const oldVan = grp('vanity-old',
    merged([bx(0.74, 1.50, 0.0, 0.80, 0.02, 0.52), bx(0.76, 1.12, 0.12, 0.74, 0.52, 0.535, 0x7c5c3a, 2), bx(1.14, 1.48, 0.12, 0.74, 0.52, 0.535, 0x7c5c3a, 3)], M.oldOak, 'vanity-old-body'),
    merged([bx(0.72, 1.52, 0.80, 0.835, 0.0, 0.55), bx(0.72, 1.52, 0.835, 0.93, 0.0, 0.02, 0xffffff, 2)], M.yellowed, 'vanity-old-top'),
    merged([bx(0.97, 1.27, 0.835, 0.845, 0.16, 0.42, 0xe3d6b9, 1), bx(1.11, 1.13, 0.835, 0.97, 0.05, 0.08, 0xb9b6ad, 2), bx(1.11, 1.13, 0.95, 0.97, 0.08, 0.17, 0xb9b6ad, 3)], VC(), 'vanity-old-sink'));
  const oldMir = merged([bx(0.80, 1.44, 1.12, 1.86, 0.0, 0.012)], M.oldMirror, 'mirror-old');
  const oldLoo = toilet('old'); watercolorize(oldLoo, bathPick(MAT)); oldLoo.position.set(0.30, 0, 0.0); oldLoo.name = 'toilet-old';
  model.add(oldVan, oldMir, oldLoo);

  // ---------------- the new room (Full): walnut vanity, quartz top, framed mirror, bar light, new toilet ----------------
  const vanity = (w, cx, basins, name) => {
    const g = grp(name);
    g.add(merged([bx(cx - w / 2, cx + w / 2, 0.42, 0.82, 0, 0.48, 0x7a5a3c, 1)], M.walnut, name + '-body'));
    g.add(merged([bx(cx - w / 2 - 0.01, cx + w / 2 + 0.01, 0.82, 0.85, 0, 0.50)], M.quartz, name + '-top'));
    const fix = [];
    for (const b of basins) fix.push(bx(b - 0.25, b + 0.25, 0.85, 0.862, 0.09, 0.44, 0xf6f4ee, 3), bx(b - 0.015, b + 0.015, 0.85, 1.0, 0.04, 0.07, 0x3d3a38, 4), bx(b - 0.015, b + 0.015, 0.97, 1.0, 0.07, 0.17, 0x3d3a38, 4));
    g.add(merged(fix, VC(), name + '-fixtures'));
    return g;
  };
  const mirrorAt = (cx, w, h, name) => grp(name,
    merged([bx(cx - w / 2 - 0.02, cx + w / 2 + 0.02, 1.5 - h / 2 - 0.02, 1.5 + h / 2 + 0.02, 0, 0.015)], M.black, name + '-frame'),
    merged([bx(cx - w / 2, cx + w / 2, 1.5 - h / 2, 1.5 + h / 2, 0.015, 0.03)], M.mirror, name + '-glass'));
  const glowAt = (cx, w) => { const gl = glowDecal(0xf2c476, 0.62 * Math.max(1, w / 0.5) ** 0.5, 1); gl.position.set(cx, 1.55, 0.011); gl.name = 'glow'; return gl; };
  const newVan = grp('vanity-new', floatingVanity({ hardware: 'black' }));
  newVan.position.x = 1.12;
  const newMir = grp('mirror-new', mirrorAt(1.12, 0.60, 0.80, 'mirror1'), merged([bx(0.87, 1.37, 1.99, 2.05, 0.02, 0.08)], M.lamp, 'bar-light'));
  const glow1 = glowAt(1.12, 0.5);
  const newLoo = toilet('new'); watercolorize(newLoo, bathPick(MAT)); newLoo.position.set(0.30, 0, 0.0); newLoo.name = 'toilet-new';
  model.add(newVan, newMir, glow1, newLoo);

  // ---------------- Upscale: the room grows to the left; double vanity, soaking tub, warm floor strips ----------------
  const EXT = 1.6;
  const ext = grp('ext',
    merged([bx(-EXT, 0, -0.12, 0, -0.14, 2.35)], M.floor, 'floor-ext'),
    merged([bx(-EXT, 0, -0.06, 2.2, -0.11, 0)], M.wall, 'wall-ext'),
    merged([bx(-EXT, 0, 2.2, 2.23, -0.115, 0.004)], M.cap, 'cap-ext'));
  ext.position.x = -0.25;
  const van2 = vanity(1.50, 0.92, [0.55, 1.29], 'vanity-double');
  const mir2 = grp('mirror-double', mirrorAt(0.55, 0.50, 0.75, 'm2a'), mirrorAt(1.29, 0.50, 0.75, 'm2b'), merged([bx(0.37, 1.47, 1.99, 2.05, 0.02, 0.08)], M.lamp, 'bar-light2'));
  const glow2 = glowAt(0.92, 1.1);
  const soak = grp('soaking-tub');
  { const shell = mesh(rbox(0.74, 0.56, 1.55, 0.25), M.porcelain, 'tub-shell'); shell.position.set(-1.25, 0.28, 1.30); soak.add(shell);
    soak.add(merged([bx(-1.47, -1.03, 0.556, 0.563, 0.73, 1.87)], M.water, 'tub-water'));
    soak.add(merged([bx(-1.265, -1.235, 0, 0.95, 2.14, 2.17), bx(-1.265, -1.235, 0.92, 0.95, 2.01, 2.17)], M.black, 'tub-filler')); }
  const strips = [];
  // the warm floor: five soft amber bands under the tile (a decal: no drawn edge, so they never read as planks)
  const heatTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 32; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 32); g.addColorStop(0, 'rgba(240,150,60,0)'); g.addColorStop(0.5, 'rgba(240,150,60,0.85)'); g.addColorStop(1, 'rgba(240,150,60,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 32); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  for (let i = 0; i < 5; i++) { const s = decal(heatTex, 2.3, 0.2, { alpha: true }); s.rotation.x = -Math.PI / 2; s.position.set(0.50, 0.004, 0.78 + i * 0.30); s.name = 'heat-' + i; s.castShadow = false; strips.push(s); }
  const heat = grp('heat', ...strips);
  model.add(ext, van2, mir2, glow2, soak, heat);

  // ---------------- the two kits: today's tub (the valve-under-the-head exception) and the new shower ----------------
  const standins = [];
  let tubG = null, tubKit = null, showerG = null, kit = null;
  if (kitMod) {
    tubG = kitMod.makeShower({ type: 'tub', era: 'old', footprint: 'alcove', mirror: true, cut: { valve: 0.15 }, apron: false });
    tubKit = tubG.userData.kit;
    for (const m of tubKit.parts.walls.children) m.material = M.oldTile;     // the page's own tired tile
    showerG = kitMod.makeShower({ footprint: 'alcove', finish: 'subway', threshold: 'curb', enclosure: 'glass', head: 'wallArm', cut: 'head', apron: false });
    kit = showerG.userData.kit;
    addShowerCraft(kit);
  } else {
    tubG = grp('tub-standin', mesh(new THREE.BoxGeometry(SW, 0.5, SD), M.porcelain, 'tub-box')); tubG.children[0].position.set(SW / 2, 0.25, SD / 2);
    showerG = grp('shower-standin', mesh(new THREE.BoxGeometry(SW, 2.2, 0.11), M.wall, 'shower-box')); showerG.children[0].position.set(SW / 2, 1.1, -0.055);
    standins.push('shower-kit');
  }
  tubG.position.set(SX0, 0, 0); showerG.position.set(SX0, 0, 0);
  model.add(tubG, showerG);
  const P = kit ? kit.parts : {}, TP = tubKit ? tubKit.parts : {};
  const curbMesh = P.curb ? P.curb.children[0] : null;

  const mat = merged([bx(3.04, 3.74, 0, 0.012, 1.09, 1.55)], M.mat, 'bath-mat');
  model.add(mat);

  // the unnamed crew figure: at the valve on the dry mat (walk-in), then inside the entry with nothing to step over
  let fig = null;
  const standW = new THREE.Vector3(3.504, 0, 1.113), inW = new THREE.Vector3(SX0 + 0.40, 0, 0.40), offW = new THREE.Vector3(4.6, 0, 1.75);
  if (kit) { model.updateMatrixWorld(true); showerG.localToWorld(standW.copy(kit.anchors.stand)); model.worldToLocal(standW); }
  if (miniMod) { fig = miniMod.makeMini('crew', { pose: 'stand', prop: null, scale: 1, idle: false }); }
  else { fig = grp('figure-standin', mesh(new THREE.CapsuleGeometry(0.18, 1.2, 4, 8), M.wall, 'figure-body')); fig.children[0].position.y = 0.8; standins.push('minis'); }
  fig.position.copy(standW); fig.rotation.y = Math.PI;
  model.add(fig);
  const mini = fig.userData.mini || null;

  // ---------------- washes: one map, applied in insertion order (the whole model first), times the opener ----------------
  seedWash(model);
  const wv = new Map();
  // round 3 fix 1: a deep link (#curbless...) opens on the finished After, so it gets no paint-in either
  let openK = (motionOK() && stage.tier !== 'low' && window.__dr.state.view === 'before') ? 0 : 1, washDirty = true;
  const setW = (obj, v) => { if (obj) { wv.set(obj, v); washDirty = true; } };
  setW(model, 1);
  stage.beforeDraw(() => { if (!washDirty) return; washDirty = false; for (const [o, v] of wv) setWash(o, v * openK); });

  // ---------------- keys: each one is a number 0..1 and a function that shows it ----------------
  const lift = (obj, v, h = 0.6) => { if (!obj) return; obj.visible = v > 0.004; obj.position.y = (obj.userData.y0 ?? (obj.userData.y0 = obj.position.y)) + (1 - v) * h; };
  // a swap: 0 = today's part in place, 0.5 = gone, 1 = the new one in; out lifts away, in drops in and paints
  const swap = (oldO, newO, v, h = 0.5) => {
    const a = seg(v, 0, 0.5), b = seg(v, 0.5, 1);
    if (oldO) { lift(oldO, 1 - a, h); oldO.visible = a < 0.995; setW(oldO, 1 - a * 0.6); }
    if (newO) { lift(newO, b, h); newO.visible = b > 0.004; setW(newO, b); }
  };
  const fade = (oldO, newO, v) => {      // in place: today's part un-paints to ink, the new one paints in
    const a = seg(v, 0, 0.5), b = seg(v, 0.5, 1);
    if (oldO) { oldO.visible = v < 0.5; setW(oldO, 1 - a); }
    if (newO) { newO.visible = v >= 0.5; setW(newO, b); }
  };
  const wallsScale = (k, v) => {
    if (!k) return;
    const s = Math.max(1e-3, v);
    k.parts.walls.scale.y = s; if (k.parts.caps) k.parts.caps.scale.y = s;
  };
  const glassBase = () => (kit && kit.threshold === 'curb' ? 0.043 : 0);
  let encRun = null;          // decision 6: an enclosure swap under way { from, to, t, done }
  const V = {};
  const APPLY = {
    curtain: (v) => { if (TP.curtain) { TP.curtain.visible = v > 0.004; TP.curtain.position.y = (1 - v) * 0.9; TP.curtain.position.x = (1 - v) * 0.5; } },
    tub: (v) => { if (TP.tub) lift(TP.tub, v, 0.9); },
    oldTiles: (v) => { if (!tubKit) { tubG.visible = v > 0.01; return; }
      wallsScale(tubKit, v); TP.walls.visible = v > 0.004; if (TP.caps) TP.caps.visible = v > 0.004;
      for (const k of ['head', 'valve', 'grabBar', 'niche']) if (TP[k]) TP[k].visible = v > 0.85;   // the tub's own fixtures go with its tile
      if (TP.ring) TP.ring.visible = false; },
    studs: (v) => { showerG.visible = v > 0.004; if (kit) { for (const g of [P.rough, P.layers && P.layers.framing, P.floor]) setW(g, v); } else setW(showerG, v); },
    membrane: () => applyBuild(),
    tile: () => applyBuild(),
    // decision 6: the chosen enclosure drops in (glass only, or the pony wall with glass on top); the other stays out
    glass: (v) => {
      if (!kit) { if (P.glass) P.glass.visible = v > 0.004; return; }
      const pony = kit.enclosure === 'pony', on = pony ? P.pony : P.glass, off = pony ? P.glass : P.pony;
      if (encRun) return;                                   // the swap below owns both while it runs
      if (off) off.visible = false;
      if (on) { on.visible = v > 0.004; on.position.y = (pony ? 0 : glassBase()) + (1 - v) * 1.1; }
    },
    fix: (v) => { for (const k of ['head', 'valve', 'niche']) if (P[k]) { P[k].visible = v > 0.004; setW(P[k], v); } },
    fig: (v) => { fig.visible = v > 0.004; setW(fig, v); mat.visible = v > 0.004; setW(mat, v); water(); figPose(); },
    curbUp: (v) => { if (curbMesh) { curbMesh.position.y = v * 0.4; curbMesh.visible = v < 0.98; } },
    section: (v) => { section3.visible = v > 0.004; stripG.position.y = -0.13 * v; stripG.visible = v < 0.97; },
    flush: (v) => { if (kit) { const t = v >= 0.5 ? 'curbless' : 'curb'; if (kit.threshold !== t) kit.setThreshold(t, { snap: true }); APPLY.glass(V.glass ?? 1); } },
    bench: (v) => { if (P.bench) { P.bench.visible = v > 0.004; P.bench.scale.set(1, Math.max(1e-3, v), 1); } },
    bar: (v) => { if (P.grabBar) { P.grabBar.visible = v > 0.004; P.grabBar.position.z = (1 - v) * 0.3; setW(P.grabBar, v); } },
    figIn: (v) => {   // 0..0.5: steps aside out of the low camera's way; 0.5..1: walks in over the flush floor
      if (v <= 0.5) fig.position.lerpVectors(standW, offW, ease.inOut(v * 2)); else fig.position.lerpVectors(offW, inW, ease.inOut(v * 2 - 1));
      figPose(); water(); },
    floor: (v) => { fade(oldFloor, newFloor, v); fade(stripG.children[0], stripG.children[1], v); },
    wall: (v) => { fade(oldWall, newWall, v); fade(stub.children[0], stub.children[1], v); },
    vanity: (v) => swap(oldVan, newVan, v),
    mirror: (v) => swap(oldMir, newMir, v),
    toilet: (v) => swap(oldLoo, newLoo, v),
    light: (v) => { glow1.visible = v > 0.004 && V.double < 0.5; setW(glow1, v); },
    grow: (v) => { ext.visible = v > 0.004; ext.scale.x = Math.max(1e-3, v); stub.position.x = -0.25 - EXT * v; },
    loo2: (v) => { newLoo.position.x = 0.30 - 0.65 * ease.inOut(v); },
    double: (v) => { swap(newVan, van2, v); swap(newMir, mir2, v); glow1.visible = v < 0.5 && V.light > 0.004; glow2.visible = v > 0.75; setW(glow2, seg(v, 0.75, 1)); },
    soak: (v) => lift(soak, v, 0.8),
    heat: (v) => strips.forEach((s, i) => { const k = clamp01(v * strips.length - i); s.visible = k > 0.004; setW(s, k); }),
  };
  function applyBuild() {
    if (!kit) return;
    if ((V.tile ?? 0) >= 1) { if (kit.build !== 'finish') kit.setBuild('finish'); }
    else {
      const want = (V.membrane ?? 0) >= 0.5 || (V.tile ?? 0) > 0 ? 'membrane' : 'rough';
      if (kit.build !== want) kit.setBuild(want);
      const t = V.tile ?? 0;
      P.walls.visible = t > 0.004; if (P.caps) P.caps.visible = t > 0.004; if (P.pan) P.pan.visible = t > 0.004;
      wallsScale(kit, t);
      if (P.curb) P.curb.visible = t > 0.004 || kit.threshold === 'curb';
      setW(P.layers && P.layers.membrane, seg(V.membrane ?? 0, 0, 0.6));
    }
    if ((V.tile ?? 0) >= 1) wallsScale(kit, 1);
    if (P.curb) P.curb.visible = kit.threshold === 'curb' && (V.tile ?? 0) > 0.004;
  }
  // round 3: at the walk-in rest the figure has turned the water on from the dry mat (the kit's spray and wet patch);
  // it stays on, and after 6 s the streaks hold still so the loop can sleep. Off as soon as the figure leaves the valve.
  let wOn = false, wTimer = 0;
  function water() {
    if (!kit) return;
    const k = (V.figIn ?? 0) < 0.25 ? seg(V.fig ?? 0, 0.5, 1) : 0;
    kit.ring(k > 0); kit.spray(k);
    if ((k >= 1) !== wOn) { wOn = k >= 1; clearTimeout(wTimer); kit.sprayStill = false; if (wOn) wTimer = setTimeout(() => { kit.sprayStill = true; }, 6000); }
  }
  function figPose() {
    if (!mini) return;
    const want = V.fig > 0.5 && V.figIn < 0.05 ? 'reach' : 'stand';
    if (mini.pose !== want || want === 'reach') mini.setPose(want, { target: kit ? kit.valveWorld(new THREE.Vector3()) : undefined, t: 0, prop: null });
  }
  const setKey = (k, v) => { V[k] = v; APPLY[k](v); };

  // ---------------- the levels as beats ----------------
  const B = (dur, keys = {}, o = {}) => ({ dur, keys, ...o });
  // round 3 fix (r3-fix-plan Pricing 1): "tub out, shower in" in 1.75 s (the open wall seen about 0.3 s); every other
  // level's difference in 1.2 s, the camera moving at the same time as the parts. The layer-by-layer story is Home's.
  // Round 3 fix 2: the figure no longer walks into the curbless shower; it stays on the dry mat at the valve.
  const SEGS = [
    [ // walkin: the tub comes out, the wall is open to the studs, the shower goes in, the valve by the entry
      B(0.15, { curtain: 0 }, { label: 'The tub comes out', mark: 'out' }),
      B(0.3, { tub: 0 }, { label: 'The tub comes out', mark: 'out' }),
      B(0.25, { oldTiles: 0, studs: 1 }, { label: 'Open to the studs', mark: 'out' }),
      B(0.15, {}, { label: 'Open to the studs', mark: 'out' }),
      B(0.35, { membrane: 1, tile: 1 }, { label: 'Walk-in shower in', mark: 'wet' }),
      B(0.3, { glass: 1, fix: 1 }, { label: 'Walk-in shower in', mark: 'tile' }),
      B(0.25, { fig: 1 }, { label: 'Valve by the entry', mark: 'valve' }),
    ],
    [ // curbless: the camera goes down to the entry, the curb lifts away, the floor opens in section and closes flush
      B(0.3, { curbUp: 1 }, { label: 'The curb comes out', mark: 'step' }),
      B(0.25, { section: 1 }, { label: 'The pan sits flush', mark: 'pan' }),
      B(0.15, {}, { label: 'The pan sits flush', mark: 'pan' }),
      B(0.2, { section: 0 }, { label: 'One continuous floor', mark: 'step' }),
      B(0.05, { flush: 1 }, { label: 'One continuous floor', mark: 'step' }),
      B(0.25, { bench: 1, bar: 1 }, { label: 'Bench and grab bar', mark: 'bar' }),
    ],
    [ // full: the rest of the room, one part after another, then the light comes on
      B(0.25, { vanity: 1 }, { label: 'New vanity', mark: 'vanity' }),
      B(0.2, { mirror: 1 }, { label: 'New mirror', mark: 'vanity' }),
      B(0.25, { toilet: 1 }, { label: 'New toilet', mark: 'toilet' }),
      B(0.3, { floor: 1, wall: 1 }, { label: 'New floor and walls', mark: 'floor' }),
      B(0.2, { light: 1 }, { label: 'The light comes on', mark: 'floor' }),
    ],
    [ // upscale: the wall moves out, then the double vanity, the soaking tub and the warm floor, one at a time
      B(0.35, { grow: 1, loo2: 1 }, { label: 'The wall moves out', mark: 'wall' }),
      B(0.3, { double: 1 }, { label: 'Double vanity', mark: 'double' }),
      B(0.25, { soak: 1 }, { label: 'Soaking tub', mark: 'soak' }),
      B(0.3, { heat: 1 }, { label: 'Heated floor', mark: 'heat' }),
    ],
  ];
  const KEYS = Object.keys(APPLY);
  const VAL = [Object.fromEntries(KEYS.map((k) => [k, 0]))];
  Object.assign(VAL[0], { curtain: 1, tub: 1, oldTiles: 1 });
  SEGS.forEach((beats, i) => {
    const v = { ...VAL[i] };
    for (const b of beats) { b.from = {}; for (const k in b.keys) { b.from[k] = v[k]; v[k] = b.keys[k]; } }
    VAL.push(v);
  });
  Object.assign(V, VAL[VAL.length - 1]);

  // ---------------- camera: fit windows, one per level ----------------
  const POSE = {
    alcove: { target: [2.05, 1.02, 0.85], yaw: -16, pitch: 16, phone: { anchor: [0.0, -0.04], fit: [4.3, 2.75] }, desk: { anchor: [0.0, -0.05], fit: [5.0, 3.2] } },
    // round 3: the phone fit was [2.3, 1.3]; the figure inside filled a third of the frame with its head cut off
    // round 3 fix 2: the figure now stands on the dry mat at the valve; a little wider so its head clears the price chip
    entry: { target: [2.85, 0.36, 0.95], yaw: -14, pitch: 12, phone: { anchor: [0, -0.28], fit: [3.3, 2.2] }, desk: { anchor: [0, -0.24], fit: [3.4, 1.85] } },
    room: { target: [1.70, 1.05, 0.90], yaw: -24, pitch: 20, phone: { anchor: [0, 0], fit: [4.9, 3.0] }, desk: { anchor: [0, -0.03], fit: [5.8, 3.6] } },
    wide: { target: [0.85, 1.0, 1.0], yaw: -22, pitch: 24, phone: { anchor: [0, 0.02], fit: [6.7, 3.4] }, desk: { anchor: [0, -0.02], fit: [7.6, 4.3] } },
    // decision 6: an enclosure change comes in to the shower front (the swap alone is under 8% of the wide views)
    shower: { target: [2.4, 1.08, 0.85], yaw: -8, pitch: 12, phone: { anchor: [0, -0.04], fit: [2.5, 2.0] }, desk: { anchor: [0, -0.03], fit: [3.0, 1.85] } },
  };
  const pose = (key) => {
    const p = POSE[key], phone = DR.phone(), d = phone ? p.phone : p.desk, fov = phone ? 26 : 24;
    const ppm = Math.min(stage.width / d.fit[0], stage.height / d.fit[1]);
    return { target: [p.target[0], p.target[1] + LIFT, p.target[2]], yaw: p.yaw, pitch: p.pitch, fov, anchor: d.anchor, dist: stage.height / (2 * ppm * Math.tan(fov * Math.PI / 360)) };
  };
  const rig = new CameraRig(stage, {}, { lambda: 8 });    // round 3 fix 1: the camera lands with the parts (was 5)
  const cur = { idx: 0, level: LV[0], cam: 'alcove' };
  const camTo = (c, snap) => { cur.cam = c; rig.set(pose(c), snap || !motionOK()); };
  stage.onResize = () => {
    stage.look.deckle.set(...(DR.phone() ? [10, 10, 10, 10] : [14, 14, 14, 14]));
    world.fit(rig.restCamera(pose('alcove')), { pivot: new THREE.Vector3(2.2, 0, 0.8) });
    rig.set(pose(cur.cam), true);
  };
  stage.resize();
  // round 3: when the engine drops the pixel ratio mid-build (slow frames), the canvas showed one frame without its torn
  // edge (the room ran to the canvas edge). Draw again at once at the new size. Belongs in kit.js Stage._adapt.
  { const adapt = stage._adapt.bind(stage);
    stage._adapt = (dt, active) => { const d0 = stage.dpr; adapt(dt, active); if (stage.dpr !== d0) stage.draw(); }; }

  // ---------------- the player: beats in order, forward or reversed; a second tap finishes at once ----------------
  let run = null;
  const ui = window.__dr;
  // quiet: a new run follows at once, so the chip keeps its build state (never "After" for a frame in between)
  const finish = (quiet) => {
    if (!run) return;
    const r = run; run = null;
    for (let i = r.i; i < r.list.length; i++) for (const k in r.list[i].to) setKey(k, r.list[i].to[k]);
    camTo(r.endCam, true);
    cur.idx = r.target; if (!quiet) { ui.label(null); ui.mark(null); }
    stage.shadowsDirty(); stage.invalidate(); r.done();
  };
  const snapTo = (idx, level, quiet) => {
    finish(quiet);
    for (const k of KEYS) setKey(k, VAL[idx][k]);
    cur.idx = idx; cur.level = level; camTo(CAM[level], true);
    if (!quiet) { ui.label(null); ui.mark(null); }
    stage.shadowsDirty(); stage.invalidate();
    return Promise.resolve();
  };
  const play = (to, level) => {
    const from = cur.idx, list = [];
    if (to === from) { camTo(CAM[level]); cur.level = level; ui.label(null); return Promise.resolve(); }
    const dir = to > from ? 1 : -1, segs = [];
    for (let i = from; i !== to; i += dir) segs.push(dir > 0 ? i : i - 1);
    const total = (s) => SEGS[s].reduce((a, b) => a + b.dur, 0);
    // round 3 fix 1: one level forward plays at 1x (1.2 s; the walk-in build 1.75 s), back at 2.2x; a skip takes
    // 1.25 s in all (the plan's limit is 1.5 s; frames and the tap's own latency need the margin), the chosen
    // level's own part at most 0.75 s of it
    const between = segs.slice(0, -1), lastNat = total(segs[segs.length - 1]);
    let lastSpeed = dir > 0 ? 1 : 2.2, fast = 1;
    if (between.length) {
      lastSpeed = Math.max(lastSpeed, lastNat / 0.75);
      fast = Math.max(1, between.reduce((a, s) => a + total(s), 0) / (1.25 - lastNat / lastSpeed));
    }
    segs.forEach((s, n) => {
      const last = n === segs.length - 1, speed = last ? lastSpeed : fast;
      const beats = dir > 0 ? SEGS[s] : [...SEGS[s]].reverse();
      beats.forEach((b, j) => {
        const to = dir > 0 ? b.keys : b.from, fromV = dir > 0 ? b.from : b.keys;
        // round 3 fix 1: the camera starts for the end pose at once, together with the parts, in every direction
        const cam = n === 0 && j === 0 ? CAM[level] : null;
        list.push({ dur: b.dur / speed, to, from: fromV, cam, label: last && dir > 0 ? b.label : null, mark: dir > 0 ? b.mark : null });
      });
    });
    return new Promise((done) => {
      run = { list, i: 0, t: 0, started: false, target: to, level, endCam: CAM[level], done };
      cur.level = level; stage.invalidate();
    });
  };
  // round 3 fix 1: builds keep wall-clock time on a slow device (the engine clamps dt to 0.05 s, which stretched a
  // 1.2 s change past 2 s at 15 frames a second); the camera's damping is scaled the same way
  let lastNow = 0;
  stage.onFrame(() => {
    const now = performance.now(), g = now - lastNow; lastNow = now;
    rig.lambda = 8 * (g > 250 ? 1 : Math.max(1, g / 50));
    return false;
  });
  stage.onFrame((dt) => {
    if (!run) return false;
    const r = run, now = performance.now();
    if (r.last !== undefined) dt = Math.min(0.25, (now - r.last) / 1000) * PACE;   // r/20261204-1: the site's calm pace
    r.last = now; r.t += dt;
    // round 3 fix 1: as many beats per frame as the time covers (a fast skip has beats shorter than a frame)
    while (run === r) {
      const b = r.list[r.i];
      if (!r.started) { r.started = true; if (b.cam) camTo(b.cam); ui.label(b.label || ''); ui.mark(b.mark); }
      const k = Math.min(1, r.t / Math.max(1e-3, b.dur)), e = ease.inOut(k);
      for (const key in b.to) setKey(key, b.from[key] + (b.to[key] - b.from[key]) * e);
      if (k < 1) break;
      r.i++; r.t = Math.max(0, r.t - b.dur); r.started = false;      // the overshoot carries into the next beat
      stage.shadowsDirty();
      if (r.i >= r.list.length) { run = null; cur.idx = r.target; camTo(r.endCam); ui.label(null); ui.mark(null); r.done(); }
    }
    return true;
  });

  // ---------------- decision 6: glass only / pony wall + glass, at any level with the shower in ----------------
  const ENC_DUR = 0.9;
  const encG = (e) => (e === 'pony' ? P.pony : P.glass);
  const encBase = (e) => (e === 'pony' ? 0 : glassBase());
  const endEnc = () => {
    if (!encRun) return;
    const r = encRun; encRun = null;
    const g = encG(r.from); if (g) { g.scale.y = 1e-3; g.visible = false; g.position.y = encBase(r.from); setW(g, 1); }   // full paint for its next time in
    const h = encG(r.to); if (h) h.scale.y = 1;
    APPLY.glass(V.glass ?? 0); setW(h, 1); figPose();
    stage.shadowsDirty(); stage.invalidate(); r.done();
  };
  const setEnc = (e, snap) => {
    if (!kit || kit.enclosure === e) return Promise.resolve();
    endEnc();
    const from = kit.enclosure;
    kit.setEnclosure(e, { snap: true });                  // throws (and keeps the old one) if the valve rule fails
    if (snap || !motionOK() || (V.glass ?? 0) < 0.5) { APPLY.glass(V.glass ?? 0); figPose(); stage.shadowsDirty(); stage.invalidate(); return Promise.resolve(); }
    return new Promise((done) => { encRun = { from, to: e, t: 0, done }; stage.invalidate(); });
  };
  stage.onFrame((dt) => {
    if (!encRun) return false;
    const r = encRun; r.t += Math.min(dt, 0.05);
    const k = Math.min(1, r.t / ENC_DUR), a = ease.inOut(seg(k, 0, 0.45)), b = ease.inOut(seg(k, 0.4, 1));
    const out = encG(r.from), inn = encG(r.to);
    if (out) { out.scale.y = 1; out.visible = a < 0.995; out.position.y = encBase(r.from) + a * 1.1; setW(out, 1 - a * 0.7); }
    if (inn) { inn.scale.y = 1; inn.visible = b > 0.004; inn.position.y = encBase(r.to) + (1 - b) * 1.1; setW(inn, b); }
    if (k >= 1) endEnc();
    return true;
  });

  // ---------------- beats from the ui ----------------
  let userMoved = false, opener = 0;
  const show = (d) => {
    const st = d.state || { level: 'walkin', view: 'after' };
    const level = LV.includes(st.level) ? st.level : 'walkin', to = st.view === 'before' ? 0 : LV.indexOf(level) + 1;
    // decision 6: a change of enclosure alone (same level, same view) is the swap; with a build, the build drops the new one in
    const enc = st.enc === 'pony' ? 'pony' : 'glass';
    if (kit && kit.enclosure !== enc) {
      const alone = !run && cur.idx === to && to > 0 && !d.replay;
      const p = setEnc(enc, d.snap || !motionOK() || !alone);
      if (alone) { cur.level = level; camTo('shower', d.snap); ui.label(null); stage.invalidate(); return p; }
    }
    if (d.snap || !motionOK()) return snapTo(to, level);
    if (d.replay) { snapTo(0, level, true); return play(to, level); }      // Replay always plays (a build under way is finished first)
    if (run) { const same = run.target === to && run.level === level; finish(!same); if (same) return Promise.resolve(); }
    return play(to, level);
  };
  for (const k of KEYS) setKey(k, VAL[VAL.length - 1][k]);        // every key once (records home positions), then today's room
  const first = ui.state.view === 'before' ? 0 : LV.indexOf(ui.state.level) + 1;
  snapTo(first, ui.state.level);

  Object.assign(window.__dr, { stage, world, rig, kit, kits: { tub: tubKit, shower: kit }, standins, ready: world.ready,
    get playing() { return !!run; }, get stageIndex() { return cur.idx; }, get enclosure() { return kit ? kit.enclosure : null; } });
  section.addEventListener('dr:beat', (e) => { userMoved = true; e.detail.wait(show(e.detail)); });   // any request (a tap, a hash, the harness) cancels the opener

  // ---------------- the opener: today's room paints in, holds about 1 s under "Before", then the level builds once ----------------
  const startOpener = () => {
    if (opener) return; opener = 1;
    const go = () => setTimeout(() => { if (!userMoved && ui.state.view === 'before') ui.go(ui.state.level); }, 1000 / PACE);
    if (openK >= 1) { washDirty = true; if (motionOK() && ui.state.view === 'before') go(); return; }
    const t0 = performance.now();
    const off = stage.onFrame(() => {
      openK = Math.min(1, 0.35 + (performance.now() - t0) / (700 / PACE)); washDirty = true;
      if (openK >= 1) { off(); go(); }
      return openK < 1;
    });
    stage.invalidate();
  };
  world.ready.then(() => {
    if (!('IntersectionObserver' in window)) return startOpener();
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); startOpener(); } }, { threshold: 0.35 });
    io.observe(stageEl);
  });

  // a slow phone that is still slow after the engine has dropped everything it can: show the stills
  // r/20261204-3 (feel-3D item 3): hover leans the view; a sideways drag (mouse or finger) turns the bathroom up to
  // 15 deg and springs back. Vertical swipes still scroll the page (touch-action: pan-y). Hint until the first drag.
  {
    const hint = document.createElement('p');
    hint.className = 'drag-hint'; hint.setAttribute('aria-hidden', 'true'); hint.textContent = 'Drag to look around';
    stageEl.appendChild(hint);
    lookAround(rig, stageEl, { hover: true, drag: true, touchDrag: true, maxYaw: 15, hint });
  }
  stage.onFrame(() => { if (stage.degraded === 2 && stage.slowFrames > 45) { stage.dispose(); DR.useStills(stageEl); } return false; });
  return stage;
});
