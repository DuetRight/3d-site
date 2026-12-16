// js/page-services.js: the Services 3D (DESIGN-SPEC 3.3). A round sample table that turns under a work canopy on a
// rainy craftsman street. Loaded only by DR.scene (never without WebGL). The HTML state lives in js/ui-services.js;
// this file listens to its dr:beat and adds { stage, world, rig, kit, standins, ready } to window.__dr.
import { THREE, ease, clamp, lerp, motionOK, PACE } from './kit.js?v=5ce0975c';
import { NprStage, CameraRig, bootNpr } from './npr-stage.js?v=a181e268';
import { wash, surface, glass, glowDecal, setWash, seedWash, U } from './npr.js?v=3e922e6c';
import { pnwWorld, mergeParts, T } from './world.js?v=5619d29e';
import { cedarPlanter, linearDrain, waterproofSample, trackCraft } from './craft-props.js?v=0eb14605';

const miniMod = await import('./minis.js?v=9cb48a83').catch((e) => (console.warn('[dr] minis missing', e), null));

const section = document.querySelector('.selector');
const stageEl = section.querySelector('.stage');
const canvas = stageEl.querySelector('canvas');
const rad = (d) => (d * Math.PI) / 180;
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// ---------- small builders ----------
// p(geo, matrix, colour): one part of a merged mesh (one draw call; every part keeps its ink line)
const p = (geo, matrix, color) => ({ geo, matrix, color });
const merged = (parts, o = {}) => new THREE.Mesh(mergeParts(parts), wash(0xffffff, { vertexColors: true, partId: true, mottle: 0.8, scale: 2.2, gran: 0.6, ...o }));
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const M = (...ms) => ms.reduce((a, b) => a.clone().multiply(b));      // compose matrices left to right

// ---------- the model ----------
function buildModel(minis) {
  const model = new THREE.Group(); model.name = 'services-model';
  const parts = { canopy: new THREE.Group(), table: new THREE.Group(), samples: [], figure: null, inkOnly: [] };

  // canopy: legs, beams and the two sawhorses in one mesh; roof and valance (canvas, seam hatch) in another
  const frame = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) frame.push(p(B(0.04, 2.1, 0.04), T(1.5 * sx, 1.05, 1.5 * sz), 0x6f6c68));
  for (const sz of [-1, 1]) frame.push(p(B(3.04, 0.05, 0.05), T(0, 2.1, 1.5 * sz), 0x6f6c68));
  for (const sx of [-1, 1]) frame.push(p(B(0.05, 0.05, 3.04), T(1.5 * sx, 2.1, 0), 0x6f6c68));
  for (const zb of [-0.45, 0.45]) {                                   // sawhorses under the turntable
    frame.push(p(B(1.4, 0.08, 0.08), T(0, 0.81, zb), 0xe3c896));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) frame.push(p(B(0.06, 0.86, 0.06), T(0.62 * sx, 0.41, zb + 0.09 * sz, 0, -0.21 * sz, 0.1 * sx), 0xd9bd8a));
  }
  parts.canopy.add(merged(frame, { scale: 1.5 }));
  const cloth = [
    p(new THREE.ConeGeometry(2.12, 0.8, 4, 1), T(0, 2.5, 0, rad(45)), 0xf1e9d6),
    p(B(3.0, 0.25, 0.012), T(0, 1.975, -1.5), 0xf1e9d6),
    p(B(0.012, 0.25, 3.0), T(-1.5, 1.975, 0), 0xf1e9d6),
    p(B(0.012, 0.25, 3.0), T(1.5, 1.975, 0), 0xf1e9d6),
  ];
  parts.canopy.add(merged(cloth, { mottle: 0.7, scale: 0.6, hatch: { axis: [1, 0, 1], perUnit: 1.4, alpha: 0.22, width: 0.7, wobble: 0.1 } }));
  // bulbs along the back beam and their warm glow (first thing to cut if time runs short)
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 8), surface('lamp', { id: 41 }), 8);
  for (let i = 0; i < 8; i++) bulbs.setMatrixAt(i, T(-1.2 + (2.4 * i) / 7, 2.02, -1.47));
  parts.canopy.add(bulbs);
  const glow = glowDecal(0xf8dc97, 1.2, 1); glow.position.set(0, 1.95, -1.485); parts.canopy.add(glow);

  const planter = cedarPlanter();
  planter.position.set(1.33, 0, 0.53);
  planter.rotation.y = rad(-48);
  parts.canopy.add(planter);
  parts.planter = planter;

  // turntable: round top r 1.10, top at y 0.90, plank hatch; carries the five samples, SLOT degrees apart
  // (the sixth, Whole-house, was taken off on Angelo's ask, 2026-11-28 21:07)
  const turntable = new THREE.Group(); turntable.name = 'turntable';
  turntable.add(mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.05, 28), wash(0xc9a877, { mottle: 0.9, scale: 1.2, settle: 0, hatch: { axis: [1, 0, 0], perUnit: 1 / 0.18, alpha: 0.3, width: 0.7, wobble: 0.04 } }), 0, 0.875, 0));
  parts.table.add(turntable);
  const holder = (i) => { const g = new THREE.Group(), a = rad(SLOT * i); g.position.set(0.74 * Math.sin(a), 0.9, 0.74 * Math.cos(a)); g.rotation.y = a; turntable.add(g); return g; };

  // 01 plan: a drawing board on a 55 degree easel with the plan sheet; a pop-up room corner in ink only; a tape
  {
    const g = holder(0), tilt = rad(-35), board = T(0, 0.232, -0.12, 0, tilt);
    g.add(merged([
      p(B(0.56, 0.42, 0.012), board, 0xc8a878),
      p(B(0.58, 0.02, 0.035), T(0, 0.05, 0.01), 0xb8935f),                         // ledge
      p(B(0.02, 0.5, 0.02), M(T(-0.29, 0.21, -0.1, 0, tilt)), 0xb8935f),            // two legs
      p(B(0.02, 0.5, 0.02), M(T(0.29, 0.21, -0.1, 0, tilt)), 0xb8935f),
      p(B(0.02, 0.42, 0.02), T(0, 0.2, -0.3, 0, rad(17)), 0xb8935f),               // strut
      // the plan's walls, drawn heavier on the sheet
      p(B(0.36, 0.008, 0.003), M(board, T(0, 0.12, 0.011)), 0x3a3a3c), p(B(0.36, 0.008, 0.003), M(board, T(0, -0.12, 0.011)), 0x3a3a3c),
      p(B(0.008, 0.24, 0.003), M(board, T(-0.18, 0, 0.011)), 0x3a3a3c), p(B(0.008, 0.24, 0.003), M(board, T(0.18, 0, 0.011)), 0x3a3a3c),
      p(B(0.008, 0.12, 0.003), M(board, T(0.04, 0.06, 0.011)), 0x3a3a3c),
    ], { scale: 2.6 }));
    const sheet = new THREE.Mesh(B(0.5, 0.36, 0.004), wash(0xf8f5ee, { mottle: 0.4, scale: 3, gaps: 0.2, hatch: { axis: [1, 0, 0], axis2: [0, 1, 0], perUnit: 12, alpha: 0.32, width: 0.6, wobble: 0.03 } }));
    sheet.applyMatrix4(M(board, T(0, 0, 0.008)));
    g.add(sheet);
    const pop = merged([
      p(B(0.24, 0.12, 0.006), T(-0.08, 0.06, 0.14), 0xffffff),
      p(B(0.006, 0.12, 0.2), T(-0.2, 0.06, 0.24), 0xffffff),
      p(B(0.1, 0.06, 0.08), T(-0.13, 0.03, 0.2), 0xffffff),
      p(new THREE.RingGeometry(0.112, 0.12, 12, 1, Math.PI, Math.PI / 2), T(0.04, 0.003, 0.14, 0, -Math.PI / 2), 0xffffff),
    ], { side: THREE.DoubleSide, mottle: 0.3 });
    g.add(pop); parts.inkOnly.push(pop);
    if (minis) { const tape = minis.makeProp('tape'); tape.position.set(0.17, 0.02, 0.24); tape.rotation.y = 0.6; g.add(tape); }
    parts.samples.push({ g, beat: 'plan' });
  }

  // 02 microcement: a standing sample leaning back 8 degrees; six layers that fan out
  const fanLayers = (g, specs, origin, tilt, w, h) => {
    const box = new THREE.Group(); box.position.copy(origin); box.rotation.x = tilt; g.add(box);
    const total = specs.reduce((s, q) => s + q.t, 0);
    let z = -total / 2;
    return specs.map((q) => {
      const m = new THREE.Mesh(B(w, h, q.t), q.mat);
      const rest = new THREE.Vector3(0, h / 2, z + q.t / 2); z += q.t;
      m.position.copy(rest); box.add(m);
      return { m, rest, still: !!q.still };
    });
  };
  const fan = (layers, v) => {
    const moving = layers.filter((L) => !L.still), n = moving.length;
    moving.forEach((L, i) => L.m.position.set(L.rest.x, L.rest.y + (n - 1 - i) * 0.06 * v, L.rest.z + i * 0.11 * v));
  };
  {
    const g = holder(1);
    const mc = (c) => wash(c, { mottle: 0.7, gran: 0.6, scale: 0.9, streak: [1, 0.5], settle: 0.6 });
    const layers = fanLayers(g, [
      { t: 0.03, mat: wash(0xa9a59c, { mottle: 0.9, gran: 0.9, scale: 1.2 }) },
      { t: 0.008, mat: surface('membrane') },
      { t: 0.004, mat: wash(0xefe9dc, { mottle: 0.5, scale: 1.5 }) },
      { t: 0.006, mat: mc(0xc2b49d) },
      { t: 0.006, mat: mc(0xd2c4ad) },
      { t: 0.003, mat: glass({ color: 0xd8d2c6, opacity: 0.18 }) },
    ], new THREE.Vector3(0, 0.035, -0.02), rad(-8), 0.6, 0.75);
    g.add(merged([
      p(B(0.08, 0.035, 0.24), T(-0.22, 0.0175, 0), 0x8f8a82), p(B(0.08, 0.035, 0.24), T(0.22, 0.0175, 0), 0x8f8a82),
      p(B(0.08, 0.01, 0.08), T(-0.22, 0.005, 0.25), 0xc2b49d), p(B(0.08, 0.01, 0.08), T(-0.12, 0.005, 0.25), 0xd2c4ad), p(B(0.08, 0.01, 0.08), T(-0.02, 0.005, 0.25), 0xe0d4c0),
    ], { scale: 2.4 }));
    if (minis) { const tr = minis.makeProp('trowel'); tr.position.set(0.17, 0.03, 0.24); tr.rotation.set(-Math.PI / 2, 0, 0.5); g.add(tr); }
    parts.samples.push({ g, beat: 'microcement', layers, fan: 0, set(v) { this.fan = v; fan(layers, v); } });
  }

  // 03 leak: an L-shaped corner offcut; a flap in the subway skin opens on a stain, a drip, a moisture meter
  {
    const g = holder(2), sk = -0.193, white = 0xf3f0e8;
    const st = [
      p(B(0.56, 0.02, 0.4), T(0, 0.01, 0.012), 0xe3c896),                 // floor: plywood, backer, six tiles
      p(B(0.56, 0.012, 0.4), T(0, 0.026, 0.012), 0xb5b2a8),
    ];
    for (let ix = 0; ix < 3; ix++) for (let iz = 0; iz < 2; iz++) st.push(p(B(0.18, 0.01, 0.192), T(-0.186 + ix * 0.186, 0.037, -0.084 + iz * 0.196), white));
    st.push(
      p(B(0.038, 0.6, 0.089), T(-0.2, 0.3, -0.2555), 0xe3c896), p(B(0.038, 0.6, 0.089), T(0.2, 0.3, -0.2555), 0xe3c896),   // studs
      p(B(0.56, 0.6, 0.012), T(0, 0.3, -0.204), 0xb5b2a8),                                                           // backer
      p(B(0.2, 0.24, 0.002), T(0, 0.33, -0.1975), 0x6b5a45),                                                        // the stain behind the flap
      p(B(0.04, 0.15, 0.002), T(0.02, 0.12, -0.1872), 0x8a7a62),                                                    // and where it runs down to the joint
      p(B(0.07, 0.03, 0.14), T(0.17, 0.057, 0.09), 0xc9a34a), p(B(0.05, 0.004, 0.06), T(0.17, 0.073, 0.11), 0x3d3a38),   // moisture meter
      p(B(0.004, 0.004, 0.03), T(0.155, 0.057, 0.175), 0xc5cfd1), p(B(0.004, 0.004, 0.03), T(0.185, 0.057, 0.175), 0xc5cfd1),
      p(new THREE.SphereGeometry(0.012, 8, 6), T(0.02, 0.06, -0.182), 0x5f8581),                                      // one drip, drawn still
    );
    g.add(merged(st, { scale: 2.4 }));
    const drain = linearDrain({ length: 0.30, hardware: 'nickel' });
    drain.position.set(-0.082, 0.042, 0.148);
    g.add(drain);
    const SUBWAY = { axis: [0, 1, 0], perUnit: 1 / 0.076, alpha: 0.3, width: 0.6, wobble: 0.03 };
    const sub = wash(white, { mottle: 0.5, scale: 1.6, gaps: 0.3, hatch: SUBWAY });
    g.add(merged([
      p(B(0.15, 0.553, 0.01), T(-0.205, 0.3235, sk), white), p(B(0.15, 0.553, 0.01), T(0.205, 0.3235, sk), white),
      p(B(0.26, 0.153, 0.01), T(0, 0.1235, sk), white), p(B(0.26, 0.14, 0.01), T(0, 0.53, sk), white),
    ], { mottle: 0.5, scale: 1.6, gaps: 0.3, hatch: SUBWAY }));
    const hinge = new THREE.Group(); hinge.position.set(-0.13, 0.33, sk); g.add(hinge);
    hinge.add(mesh(B(0.26, 0.26, 0.01), sub, 0.13, 0, 0.001));
    parts.samples.push({ g, beat: 'leak', flap: 0, dur: 0.5, set(v) { this.flap = v; hinge.rotation.y = rad(-70) * v; } });
  }

  // 04 tile: an upright wall offcut, studs, backer, membrane, thinset, tile; a trowel and spacers
  {
    const g = holder(3);
    g.add(merged([
      p(B(0.038, 0.8, 0.089), T(-0.22, 0.4, -0.07), 0xe3c896), p(B(0.038, 0.8, 0.089), T(0.22, 0.4, -0.07), 0xe3c896),
      ...[-0.2, -0.13, -0.06, 0.06, 0.13, 0.2].map((x, k) => p(B(0.022, 0.004, 0.022), T(x, 0.002, 0.2 + (k % 2) * 0.05, rad(45)), 0xf3f0e8)),
    ], { scale: 2 }));
    const layers = fanLayers(g, [
      { t: 0.012, mat: surface('backer') },
      { t: 0.008, mat: surface('membrane') },
      { t: 0.005, mat: wash(0xd9d6cf, { mottle: 0.6, scale: 1.4 }) },
      { t: 0.01, mat: surface('teal', { scale: 1.6, hatch: { axis: [1, 0, 0], axis2: [0, 1, 0], perUnit: 10, alpha: 0.42, width: 0.9, wobble: 0.02 } }) },
    ], new THREE.Vector3(0, 0, -0.008), 0, 0.6, 0.8);
    if (minis) { const tr = minis.makeProp('trowel'); tr.position.set(-0.05, 0.03, 0.25); tr.rotation.set(-Math.PI / 2, 0, -0.4); g.add(tr); }
    // A stepped corner sample next to the tile fan, outside its travel.
    const corner = waterproofSample();
    corner.scale.setScalar(0.49);
    corner.position.set(0.442, 0, 0.05);
    corner.rotation.y = rad(-20);
    g.add(corner);
    parts.samples.push({ g, beat: 'tile', layers, fan: 0, set(v) { this.fan = v; fan(layers, v); } });
  }

  // 05 repairs: a deck piece; the grey board lifts out and is set down in front, a cedar board drops in
  {
    const g = holder(4), xs = [-0.215, -0.0717, 0.0717, 0.215];
    g.add(merged([
      p(B(0.56, 0.08, 0.04), T(0, 0.04, -0.13), 0xa88a6a), p(B(0.56, 0.08, 0.04), T(0, 0.04, 0.13), 0xa88a6a),
      p(B(0.13, 0.03, 0.4), T(xs[0], 0.095, 0), 0xb39274), p(B(0.13, 0.03, 0.4), T(xs[2], 0.095, 0), 0xb08d6c), p(B(0.13, 0.03, 0.4), T(xs[3], 0.095, 0), 0xb59676),
      p(B(0.3, 0.09, 0.016), T(0.1, 0.155, -0.19), 0xf3f0e4),                   // 0.3 m of baseboard
      p(B(0.05, 0.004, 0.07), T(-0.215, 0.112, 0.12), 0xc49c4a),               // a hinge
    ], { scale: 2.2 }));
    const grain = (c) => wash(c, { mottle: 0.9, scale: 2.2, streak: [2.6, 0.3], hatch: { axis: [1, 0, 0], perUnit: 40, alpha: 0.16, width: 0.6, wobble: 1.4 } });
    const grey = mesh(B(0.13, 0.03, 0.4), grain(0x8d8a80), xs[1], 0.095, 0);
    const cedar = mesh(B(0.13, 0.03, 0.4), grain(0xc08a55), xs[1], 0.095, 0);
    g.add(grey, cedar);
    const s = ease.inOut;
    parts.samples.push({ g, beat: 'repairs', deck: 0, dur: 0.8, set(v) {
      this.deck = v;
      const a = s(clamp(v / 0.6)), b = s(clamp((v - 0.45) / 0.55));
      grey.position.set(lerp(xs[1], 0, a), 0.095 + 0.3 * Math.sin(Math.PI * a) - 0.08 * a, lerp(0, 0.29, a));
      grey.rotation.y = Math.PI / 2 * a;
      cedar.visible = v > 0.45;
      cedar.position.y = 0.095 + 0.35 * (1 - b);
    } });
  }

  // one unnamed crew figure behind the table (Our own tile setters ...): cap, no beard
  if (minis) {
    const f = minis.makeMini('crew', { pose: 'stand', prop: 'trowel' });
    f.position.set(-0.95, 0, -0.75); f.rotation.y = rad(20);      // spec 3.3: behind the table; shown in the overview only (show() hides him in the close poses)
    parts.figure = f;
  }

  // rain, drawn still (round 2 SV1): about twenty slanted ink strokes, 2 px or wider on a phone, behind and beside the canopy
  // (never under it), where they cross the painted houses and the canopy's dark edges; shown in the overview only
  const rain = [], rnd = mulberry(7);
  while (rain.length < 20) {
    const x = -3 + 6 * rnd(), z = -3.6 + 5.6 * rnd(), y = 0.5 + 2.3 * rnd();
    if (z > -1.9 && Math.abs(x) < 1.75) continue;                   // not under or in front of the canopy
    if (z > 0.6 && Math.abs(x) < 2.2) continue;                     // nothing between the camera and the table
    rain.push([x, y, z]);
  }
  const drops = new THREE.InstancedMesh(B(0.022, 0.42, 0.022), wash(0x3f5d5b, { opacity: 0.78, transparent: true, depthWrite: false, mottle: 0.2, id: 77 }), rain.length);
  rain.forEach(([x, y, z], i) => drops.setMatrixAt(i, T(x, y, z, 0, 0, rad(12))));
  parts.rain = drops;

  parts.samples.forEach((s) => s.set && s.set(0));
  model.add(parts.canopy, parts.table, drops);
  if (parts.figure) model.add(parts.figure);
  parts.turntable = turntable;
  return { model, parts };
}

function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- poses (DESIGN-SPEC 2.3: fit windows, not rig.frame) ----------
const POSES = {
  // round 2 SV1: closer, so the canopy spans about 85% of the phone plate and the ground under the legs is a strip (was fit [5.0, 4.2] / [6.4, 3.6])
  overview: { target: [0, 1.38, 0], yaw: 12, pitch: 8, phone: { anchor: [0.04, 0.02], fit: [4.5, 3.4] }, desk: { anchor: [0.02, 0], fit: [4.3, 3.45] } },
  // round 3 fix (phone): the canopy's valance and bulbs stay along the top and the painting slides its houses and Rainier in
  // behind the sample (focus 0.62). Was target y 1.28, pitch 15, fit [1.65, 1.25], focus 0.32: bare paper, no canopy.
  sample: { target: [0, 1.28, 0.74], yaw: 10, pitch: 15, phone: { anchor: [0, 0.02], fit: [2.0, 1.55], target: [0, 1.45, 0.74], pitch: 12, focus: 0.62 }, desk: { anchor: [0, 0.02], fit: [2.5, 1.6] } },    // fix round: was [3.2, 1.9], a roof over a 95 px sample
  open: { target: [0, 1.42, 1.01], yaw: 40, pitch: 15, phone: { anchor: [0.02, 0], fit: [1.9, 1.55], focus: 0.62 },   // round 3 fix: focus as the sample pose
    desk: { anchor: [0.02, 0], fit: [2.7, 1.8] } },
};
const IDX = { plan: 0, microcement: 1, 'microcement-open': 1, leak: 2, tile: 3, 'tile-open': 3, repairs: 4 };
const SLOT = 72;                                                // five samples on the turntable, 72 degrees apart

bootNpr(canvas, () => {
  const stage = new NprStage(canvas, { shadows: false });
  const low = stage.tier === 'low';
  // round 3 fix: the painting's focus follows the pose (a close pose may slide the painted houses in behind the sample)
  let focusNow = 0.32, focusGoal = 0.32;
  const world = pnwWorld(stage, {
    layers: [{ name: 'street', art: 'wc-craftsman-street.jpg', depth: 120, gain: 0.13, slip: 0.25, zoom: 0.3, full: true,
      // fix round: a lower paper value clears the sheet's grain (bare paper reads as the page), a long bottom feather
      // melts the wet street into a paler ground wash, and focusU puts the canopy on the bare left end of the row
      key: [0.5, 0.9], paper: 0xe2dac6, feather: [0.02, 0.03, 0.02, 0.24], grow: 1.2, order: -50, groundV: 0.86, mistV: [0.8, 0.72] }],
    frame: { horizonV: 0.42, focusU: () => focusNow }, footprint: { x: 0, z: 0, rx: 2.0, rz: 2.0 },
    ground: { color: 0xc4cbc5, opacity: 0.62 }, plants: false, firs: false, tufts: false, damp: true,
  });
  world.ready.then(() => stageEl.classList.add('is-live'));
  // overcast
  U.uGlaze1.value.set(0.9, 0.92, 0.93); U.uSkyTint.value.set(0.94, 0.97, 1.0); U.uGroundTint.value.set(0.98, 0.97, 0.94);
  U.uGrain.value = 0.01;                                        // fix round: at 0.035 the tooth read as grey speckle over the bare paper (probe: qa/shots/v2-services-fix-probe2)
  stage.setSun({ radius: 3 });

  const { model, parts } = buildModel(miniMod);
  stage.scene.add(model);
  trackCraft(stage);
  seedWash(model);                                              // at rest, before the first frame
  const standins = miniMod ? [] : ['crew figure and hand props (minis.js missing)'];
  const minis = miniMod && parts.figure ? miniMod.addMinis(stage, [parts.figure], { seconds: 5 }) : null;

  // paint-in: canopy, table, samples, figure in that order; the pop-up stays ink
  let paintV = 1;
  const groups = [[parts.canopy, 0], [parts.table, 1], [parts.figure, 3]];
  const paint = (v = paintV) => {
    paintV = v;
    for (const [g, step] of groups) if (g) setWash(g, clamp(v * 1.3 - step * 0.1));
    for (const s of parts.samples) setWash(s.g, clamp(v * 1.3 - 0.2));
    for (const m of parts.inkOnly) setWash(m, 0);
    stage.invalidate();
  };

  const rig = new CameraRig(stage);
  const phone = () => DR.phone();
  let current = 'overview';
  const pose = (name) => {
    const P = POSES[name], d = phone() ? P.phone : P.desk, fov = phone() ? 28 : 24;
    const ppm = Math.min(stage.width / d.fit[0], stage.height / d.fit[1]);
    return { target: d.target || P.target, yaw: d.yaw ?? P.yaw, pitch: d.pitch ?? P.pitch, fov, anchor: d.anchor, dist: stage.height / (2 * ppm * Math.tan((fov * Math.PI) / 360)) };
  };
  const focusOf = (name) => (phone() ? POSES[name].phone : POSES[name].desk).focus ?? 0.32;
  const refit = () => world.fit(rig.restCamera(pose('overview')), { pivot: new THREE.Vector3(0, 0, 0) });
  stage.onResize = () => {
    if (phone()) stage.look.deckle.set(10, 10, 10, 10); else stage.look.deckle.set(14, 14, 14, 14);
    rig.set(pose(current), true);
    focusNow = focusGoal = focusOf(current);
    refit();
  };
  stage.resize();

  // ---------- tweens (one small timeline; superseded ones resolve at once) ----------
  const tweens = new Set();
  const instantNow = () => !motionOK() || low;
  const tween = (dur, fn, instant) => new Promise((res) => {
    if (instant || instantNow() || dur <= 0) { fn(1); stage.invalidate(); res(); return; }
    tweens.add({ t: 0, dur, fn, res }); stage.invalidate();
  });
  stage.onFrame((dt) => {
    if (stage.degraded === 2 && stage.slowFrames > 45) { stage.dispose(); DR.useStills(stageEl); return false; }
    if (!tweens.size) return false;
    for (const tw of [...tweens]) {
      tw.t += dt;
      const k = Math.min(1, tw.t / tw.dur);
      tw.fn(k);
      if (k >= 1) { tweens.delete(tw); tw.res(); }
    }
    if (!tweens.size) stage.invalidate();
    return true;
  });
  // the painting's focus eases with the camera (same feel as the rig's damping), never a cut
  stage.onFrame((dt) => {
    if (focusNow === focusGoal) return false;
    focusNow = Math.abs(focusGoal - focusNow) < 0.002 ? focusGoal : focusGoal + (focusNow - focusGoal) * Math.exp(-6 * dt);
    refit();
    return true;
  });
  const stopTweens = () => { for (const tw of tweens) tw.res(); tweens.clear(); };
  const settled = () => new Promise((res) => {
    const t0 = performance.now();
    const check = () => (rig.settled && !tweens.size) || performance.now() - t0 > 3000 / PACE ? res() : requestAnimationFrame(check);
    check();
  });

  // the sample's own move: fan for 02/04 (to 0 or 1), the flap / deck play once from 0
  const valueOf = (s) => s.fan ?? s.flap ?? s.deck ?? 0;
  const restTo = (s, to, dur, instant) => {
    const from = valueOf(s);
    if (from === to) return Promise.resolve();
    return tween(dur, (k) => { s.set(lerp(from, to, ease.inOut(k))); }, instant);
  };

  let token = 0, first = true, tapped = false;
  const show = async (name, snap) => {
    const my = ++token;
    const i = IDX[name] ?? 0, open = /-open$/.test(name), instant = !!snap || instantNow();
    if (!first) tapped = true;
    first = false;
    stopTweens();
    current = open ? 'open' : name === 'plan' && !tapped ? 'overview' : 'sample';
    rig.set(pose(current), instant);
    focusGoal = focusOf(current);
    if (instant) { focusNow = focusGoal; refit(); }
    if (parts.figure) parts.figure.visible = current === 'overview';   // never peeking round a sample or a fan
    parts.planter.visible = current === 'overview';
    parts.rain.visible = current === 'overview';                     // the strokes would cut across a close sample
    if (minis) minis.wake();
    const jobs = [];
    parts.samples.forEach((s, k) => { if (k !== i && valueOf(s)) jobs.push(restTo(s, 0, 0.45, instant)); });
    const s = parts.samples[i];
    if (s.fan !== undefined && !open && s.fan) jobs.push(restTo(s, 0, 0.7, instant));
    // the turntable turns the short way (0.6 s)
    const tt = parts.turntable, from = tt.rotation.y;
    let to = rad(-SLOT * i), d = ((to - from + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    to = from + d;
    const turning = Math.abs(d) > 1e-4;
    if (turning && s.set && s.fan === undefined) s.set(0);         // a move that plays once starts from rest
    jobs.push(turning ? tween(0.6, (k) => { tt.rotation.y = lerp(from, to, ease.inOut(k)); }, instant) : Promise.resolve());
    if (open) jobs.push(restTo(s, 1, 0.7, instant));
    await Promise.all(jobs);
    if (my !== token) return;
    if (!open && s.dur && valueOf(s) < 1) {
      if (!turning) s.set(0);
      await restTo(s, 1, s.dur, instant);
    }
    if (my !== token) return;
    stage.invalidate();
    await settled();
  };

  // opener: ink first, then painted (skipped with motion off and on the low tier)
  if (!instantNow()) {
    paint(0);
    let t = -1;
    const off = stage.onFrame((dt) => {
      if (t < 0) return false;
      t = Math.min(1, t + dt / 1.2);
      paint(ease.out(t));
      if (t >= 1) { off(); return false; }
      return true;
    });
    world.ready.then(() => setTimeout(() => { t = 0; stage.invalidate(); }, 400));
  } else paint(1);

  Object.assign(window.__dr, { stage, world, rig, kit: null, standins, ready: world.ready, parts, poses: POSES });
  section.addEventListener('dr:beat', (e) => e.detail.wait(show(e.detail.name, e.detail.snap)));
  show(window.__dr.beat, true);
  return stage;
});
