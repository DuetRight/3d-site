// js/page-home.js: Home's 3D (DESIGN-SPEC 3.1). Loaded only by DR.scene; js/ui-home.js owns the HTML state and
// dispatches dr:beat. The model: a craftsman house whose bay front swings open on a bathroom that comes out
// (an old tub room) and is built again (curbless microcement shower, pony wall + glass, valve by the entry).
// Model metres inside `house` (scaled 0.8); camera targets and the world are in world metres.
import { THREE, motionOK } from './kit.js?v=5ce0975c';
import { NprStage, CameraRig, bootNpr, lookAround } from './npr-stage.js?v=a181e268';
import { wash, glass, surface, SURFACE, glowDecal, setWash, seedWash, watercolorize, bathPick, U } from './npr.js?v=3e922e6c';
import { pnwWorld, mergeParts, T } from './world.js?v=5619d29e';
import { addShowerCraft, cedarPlanter, floatingVanity, towelWarmer, trackCraft } from './craft-props.js?v=0eb14605';
import { MAT, oldVanity, oldMirrorAndLights, toilet } from './bath-parts.js?v=6c43c4c7';

import('./minis.js?v=9cb48a83').catch(() => {});   // M23: the figures load alongside the shower kit; the await below reuses this load
const kitMod = await import('./shower-kit.js?v=f1312d0d').catch((e) => (console.warn('[dr] shower-kit missing', e), null));
const miniMod = await import('./minis.js?v=9cb48a83').catch((e) => (console.warn('[dr] minis missing', e), null));

const section = document.querySelector('[data-v2-story]');
const stageEl = section.querySelector('.stage');
const canvas = stageEl.querySelector('canvas');
const rad = (d) => (d * Math.PI) / 180;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const strip = ({ color, ...rest }) => rest;
const BEATS = ['hero', 'tub', 'open', 'membrane', 'reveal'];
// decision 3 (Angelo 2026-11-29): he tapped "B: Hide them", then typed "A: keep us" a few minutes later, so
// Angelo and Stan stay on Home's lawn by default; ?lawn=0 hides them
const lawnOff = new URLSearchParams(location.search).get('lawn') === '0';

// ---------------------------------------------------------------------------------------------------------
// Materials (all from the engine)
// ---------------------------------------------------------------------------------------------------------
const MATS = {
  siding: wash(0x4a4b48, { ...strip(SURFACE.siding), mottle: 0.6, gaps: 0.25, hatch: { ...SURFACE.siding.hatch, alpha: 0.42 } }),
  trim: surface('trim'),
  stone: surface('stone', { color: 0xa3978c }),
  roof: surface('roof', { color: 0x62625f, mottle: 0.5, gaps: 0.2, hatch: { ...SURFACE.roof.hatch, axis: [1, 0, 0] } }),
  door: wash(0x2b5f63, { mottle: 0.8, scale: 1.2 }),
  lit: surface('litWindow'),
  atticGlass: wash(0x5e7473, { mottle: 0.6, scale: 2 }),
  paint: wash(0xf3eee6, { mottle: 0.2, scale: 0.3, gaps: 0.05, cast: 0, bands: [0.42, 0.8] }),
  inside: surface('trim', { cast: 0, mottle: 0.25, gaps: 0.05 }),
  plywood: surface('lumber', { color: 0xd9bf8c, cast: 0, hatch: { axis: [1, 0, 0], perUnit: 14, alpha: 0.12, width: 0.6, wobble: 1.8 } }),
  vinyl: surface('floorTile', { color: 0xd8c9a8, cast: 0, hatch: { axis: [1, 0, 0], axis2: [0, 0, 1], perUnit: 1 / 0.3, alpha: 0.18, width: 0.7, wobble: 0.02 } }),
  tile: surface('floorTile', { color: 0xe3dac9, cast: 0, bands: [0.42, 0.8], hatch: { axis: [1, 0, 0], axis2: [0, 0, 1], perUnit: 1 / 0.6, alpha: 0.3, width: 0.8, wobble: 0.02 } }),
  oak: surface('oak', { cast: 0 }),
  stoneTop: surface('stone', { cast: 0 }),
  black: surface('black', { cast: 0 }),
  mirror: surface('mirror', { cast: 0 }),
  lamp: surface('lamp', { cast: 0 }),
  towel: surface('fabric', { color: 0x037887, cast: 0, bands: [0.42, 0.8], mottle: 0.8, gaps: 0.2 }),
  bathMat: surface('fabric', { color: 0xdfd4c0, cast: 0, bands: [0.42, 0.8], mottle: 0.45, gaps: 0.1 }),
};
// the toilet turned three-quarters to the camera, so tank, seat and bowl read (H6; was -PI/2, side-on)
const LOO_TURN = -Math.PI / 2 + 0.75;
const B = (x0, x1, y0, y1, z0, z1) => ({ geo: new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), matrix: T((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2) });
const mesh = (parts, mat, { cast = true, receive = true, step = 0 } = {}) => {
  const m = new THREE.Mesh(mergeParts(parts.map((p, i) => ({ ...p, id: p.id ?? i + 1 }))), mat);
  m.castShadow = cast; m.receiveShadow = receive; m.userData.step = step;
  return m;
};
const frame = (x0, x1, y0, y1, w, z0, z1) => [B(x0 - w, x1 + w, y1, y1 + w, z0, z1), B(x0 - w, x1 + w, y0 - w, y0, z0, z1), B(x0 - w, x0, y0, y1, z0, z1), B(x1, x1 + w, y0, y1, z0, z1)];

// ---------------------------------------------------------------------------------------------------------
// The house (model metres): front wall on z = 0, x 0..6, z -5..0, floor level 0.30
// ---------------------------------------------------------------------------------------------------------
function buildHouse() {
  const house = new THREE.Group();
  house.name = 'house';
  // foundation: recessed 0.05 under the bay room
  const stone = [B(0, 6, 0, 0.25, -5, 0), B(0, 6, 0.25, 0.3, -5, -2.02), B(0, 0.12, 0.25, 0.3, -2.02, 0), B(2.58, 6, 0.25, 0.3, -2.02, 0), B(0.12, 2.58, 0.25, 0.3, -0.12, 0)];
  stone.push(B(4.3, 4.9, 3.6, 5.6, -3.7, -3.1));                                      // chimney
  stone.push(B(4.24, 4.96, 5.52, 5.6, -3.76, -3.04));                                 // chimney cap
  for (const x of [3.5, 5.8]) stone.push(B(x - 0.21, x + 0.21, 0.3, 1.1, 1.09, 1.51)); // porch piers
  stone.push(B(3.35, 5.95, 0, 0.26, 0.05, 1.45));                                     // porch skirt
  house.add(mesh(stone, MATS.stone, { step: 0 }));

  // siding: walls, fixed front with door and window openings, the front gable
  const sid = [
    B(0, 0.12, 0.3, 3, -5, -2.14), B(0, 0.01, 0.3, 3, -2.14, -1.233), B(0, 0.12, 0.3, 3, -1.233, 0),   // left (a skin where the kit's head wall stands)
    B(5.88, 6, 0.3, 3, -5, 0), B(0, 6, 0.3, 3, -5, -4.88),
    B(2.7, 4.05, 0.3, 3, -0.12, 0), B(4.95, 5.15, 0.3, 3, -0.12, 0), B(5.85, 5.88, 0.3, 3, -0.12, 0),
    B(4.05, 4.95, 2.35, 3, -0.12, 0), B(5.15, 5.85, 0.3, 1.2, -0.12, 0), B(5.15, 5.85, 2.3, 3, -0.12, 0),
  ];
  const tri = new THREE.Shape([new THREE.Vector2(-0.05, 3), new THREE.Vector2(6.05, 3), new THREE.Vector2(3, 4.9)]);
  const gable = new THREE.ExtrudeGeometry(tri, { depth: 0.12, bevelEnabled: false });
  sid.push({ geo: gable, matrix: T(0, 0, -0.12) });
  // the attic window hole is faked by its casing and pane standing proud of the gable
  house.add(mesh(sid, MATS.siding, { step: 1 }));

  // trim: corner boards, casings, porch deck, steps, columns, beam, knee braces
  const trim = [
    B(-0.02, 0, 0.3, 3, -5, 0), B(6, 6.02, 0.3, 3, -5, 0),
    ...frame(4.05, 4.95, 0.3, 2.35, 0.08, 0, 0.025).slice(0, 1), B(3.97, 4.05, 0.3, 2.35, 0, 0.025), B(4.95, 5.03, 0.3, 2.35, 0, 0.025),
    ...frame(5.15, 5.85, 1.2, 2.3, 0.08, 0, 0.025),
    ...frame(2.75, 3.25, 3.6, 4.1, 0.07, 0, 0.03),
    B(3.3, 6, 0.26, 0.3, 0, 1.5), B(4.05, 4.95, 0.1, 0.2, 1.5, 1.8), B(4.05, 4.95, 0, 0.1, 1.8, 2.1), B(4.05, 4.95, 0, 0.1, 1.5, 1.8),
    B(3.3, 6, 2.5, 2.68, 1.21, 1.39),
    B(3.65, 4.05, 0.9, 0.96, 1.26, 1.34), B(3.65, 4.05, 0.38, 0.43, 1.26, 1.34),
    B(4.95, 5.65, 0.9, 0.96, 1.26, 1.34), B(4.95, 5.65, 0.38, 0.43, 1.26, 1.34),
    ...[3.79, 3.94, 5.08, 5.23, 5.38, 5.53].map((x) => B(x - 0.02, x + 0.02, 0.43, 0.9, 1.28, 1.32)),
    B(-0.05, 6.05, 2.95, 3.03, -0.14, 0.03),                                                   // band under the gable
  ];
  for (const x of [3.5, 5.8]) trim.push({ geo: new THREE.CylinderGeometry(0.141, 0.198, 1.4, 4, 1), matrix: T(x, 1.8, 1.3, Math.PI / 4) });
  for (const [x, s] of [[0.35, 1], [5.65, -1]]) trim.push({ geo: new THREE.BoxGeometry(0.07, 0.55, 0.07), matrix: T(x, 3.22, 0.03, 0, 0, s * 0.7) });
  house.add(mesh(trim, MATS.trim, { step: 2 }));

  const planter = cedarPlanter();
  planter.position.set(5.47, 0.30, 0.39);
  planter.userData.step = 2;
  house.add(planter);

  // roof: two slabs (ridge along z at x 3.0, y 4.9; eaves y 3.0; overhang 0.45 sides, 0.40 front and back) + porch roof
  const run = 3.45, rise = 1.9, L = Math.hypot(run, rise), a = Math.atan2(rise, run);
  const roof = [];
  for (const s of [-1, 1]) {
    const cy = 3.95 + Math.cos(a) * 0.05;
    roof.push({ geo: new THREE.BoxGeometry(L + 0.06, 0.1, 5.8), matrix: T(s < 0 ? 1.275 - Math.sin(a) * 0.05 : 4.725 + Math.sin(a) * 0.05, cy, -2.5, 0, 0, -s * a) });
  }
  const pb = Math.atan2(0.28, 2.0);
  roof.push({ geo: new THREE.BoxGeometry(3.1, 0.08, Math.hypot(2, 0.28)), matrix: T(4.65, 2.9, 0.9, 0, pb, 0) });
  house.add(mesh(roof, MATS.roof, { step: 3 }));

  // door, lit window, attic pane, porch lantern
  house.add(mesh([
    B(4.05, 4.95, 0.3, 2.35, -0.08, -0.04),
    B(4.39, 4.42, 1.7, 2.15, -0.032, -0.024),
    B(4.58, 4.61, 1.7, 2.15, -0.032, -0.024),
    B(4.18, 4.82, 1.66, 1.7, -0.04, -0.015),
  ], MATS.door, { step: 2 }));
  house.add(mesh([B(5.15, 5.85, 1.2, 2.3, -0.07, -0.04), B(4.22, 4.78, 1.7, 2.15, -0.042, -0.032)], MATS.lit, { step: 2, cast: false }));
  house.add(mesh([
    B(4.8, 4.89, 1.18, 1.24, -0.04, 0.02),       // front-door lever handle
    B(3.74, 3.84, 1.82, 1.98, 0, 0.03),          // porch lantern backplate
    B(3.77, 3.81, 1.92, 1.96, 0.03, 0.13),       // porch lantern arm
    B(3.7, 3.88, 1.96, 2.0, 0.07, 0.21),         // porch lantern cap
    B(3.72, 3.86, 1.72, 1.76, 0.09, 0.19),       // porch lantern base
  ], MATS.black, { step: 2, cast: false }));
  house.add(mesh([B(3.73, 3.85, 1.76, 1.96, 0.1, 0.18)], MATS.lamp, { step: 2, cast: false }));
  const gPorch = glowDecal(0xf4c474, 0.42, 0.52); gPorch.position.set(3.79, 1.86, 0.04); house.add(gPorch);
  house.add(mesh([B(2.75, 3.25, 3.6, 4.1, -0.03, 0.005)], MATS.atticGlass, { step: 3, cast: false }));
  const g1 = glowDecal(0xf2c476, 0.5, 0.8); g1.position.set(5.5, 1.75, 0.03); house.add(g1);

  // the bay room shell: partitions, ceiling, lining of the left wall in front of the shower
  const shell = [
    B(1.698, 2.7, 0.3, 3, -2.14, -2.02), B(0.12, 1.698, 0.3, 3, -2.14, -2.13),
    B(2.58, 2.7, 0.3, 3, -2.14, -0.12), B(0.12, 2.7, 3.0, 3.1, -2.14, -0.12),
    B(0.12, 0.135, 0.3, 3, -1.233, -0.12),
  ];
  const shellMesh = mesh(shell, MATS.paint, { cast: false, step: 1 });
  house.add(shellMesh);

  // floors: plywood subfloor (whole room except the shower footprint), vinyl (old), floor tile (new)
  const floorParts = (y0, y1) => [B(0.12, 2.58, y0, y1, -1.233, -0.12), B(1.588, 2.58, y0, y1, -2.02, -1.233)];
  const plywood = mesh(floorParts(0.25, 0.27), MATS.plywood, { cast: false });
  const vinyl = mesh(floorParts(0.27, 0.3), MATS.vinyl, { cast: false });
  const tile = mesh(floorParts(0.27, 0.3), MATS.tile, { cast: false });
  house.add(plywood, vinyl, tile);

  // the hinged bay front: pivot at (2.70, 0, 0); closed rotation.y = 0, open rad(100)
  const pivot = new THREE.Group(); pivot.position.set(2.7, 0, 0); pivot.name = 'bay-panel';
  const px = (x) => x - 2.7;
  const panel = [
    B(px(0.12), px(0.95), 0.3, 3, -0.12, 0), B(px(1.75), px(2.7), 0.3, 3, -0.12, 0),
    B(px(0.95), px(1.75), 0.3, 1.85, -0.12, 0), B(px(0.95), px(1.75), 2.45, 3, -0.12, 0),
  ];
  pivot.add(mesh(panel, MATS.siding));
  pivot.add(mesh([B(px(0.12), px(2.7), 0.3, 3, -0.135, -0.12), ...frame(px(0.95), px(1.75), 1.85, 2.45, 0.07, 0, 0.025)], MATS.inside, { cast: false }));
  pivot.add(mesh([B(px(0.95), px(1.75), 1.85, 2.45, -0.08, -0.05)], MATS.lit, { cast: false }));
  const g2 = glowDecal(0xf2c476, 0.5, 0.8); g2.position.set(px(1.35), 2.15, 0.035); pivot.add(g2);
  house.add(pivot);

  return { house, pivot, plywood, vinyl, tile };
}

// ---------------------------------------------------------------------------------------------------------
// Furniture (model metres, on the room floor y 0.30)
// ---------------------------------------------------------------------------------------------------------
const wc = (g) => { watercolorize(g, bathPick(MAT)); return g; };
function buildOldFurniture() {
  const vanity = wc(oldVanity(0.74, 0.8, 0.52)); vanity.position.set(2.15, 0.3, -2.02);
  const mirror = wc(oldMirrorAndLights(0.74, 1.05, 1.8)); mirror.position.set(2.15, 0.3, -2.02);
  const loo = wc(toilet('old')); loo.position.set(2.26, 0.3, -0.7); loo.rotation.y = LOO_TURN;
  return { vanity, mirror, loo };
}
function buildNewFurniture() {
  const vanity = floatingVanity({ hardware: 'black' });
  vanity.scale.set(0.86, 1.06, 0.9);
  vanity.position.set(2.14, 0.3, -2.02);
  const mirror = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.014, 40), MATS.mirror); disc.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.01, 8, 48), MATS.black); rim.position.z = 0.008;
  mirror.add(disc, rim); mirror.position.set(2.14, 1.85, -2.005);
  const sconceG = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.02), MATS.black); plate.position.z = 0.01;
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 20), MATS.lamp); shade.position.set(0, 0.02, 0.08);
  sconceG.add(plate, shade); sconceG.position.set(2.5, 1.9, -2.02);
  const glow = glowDecal(0xf2c476, 1.1, 1); glow.position.set(2.42, 1.9, -2.012);
  const mirrorGlow = glowDecal(0xf4c77b, 0.86, 0.86); mirrorGlow.position.set(2.14, 1.85, -2.014);
  const bathMat = mesh([B(0.62, 1.42, 0.3, 0.315, -1.04, -0.54)], MATS.bathMat, { cast: false });
  const loo = wc(toilet('new')); loo.position.set(2.26, 0.3, -0.7); loo.rotation.y = LOO_TURN;
  for (const m of [disc, rim, plate, shade]) { m.castShadow = false; m.receiveShadow = true; }
  // Keep the teal hand towel (H2) over the cotton bath towel on the dry side of the vanity.
  const towel = towelWarmer({ hardware: 'black' });
  towel.rotation.y = -Math.PI / 2;
  towel.position.set(2.58, 0.98, -1.29);
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.285, 0.024), MATS.towel);
  cloth.position.set(-0.024, 0.379, 0.117);
  towel.add(cloth);
  return { vanity, mirror, sconce: sconceG, glow, mirrorGlow, loo, towel, bathMat };
}

// a stand-in when a kit is missing (DESIGN-SPEC 2.4): a grey box with the footprint
function standinBox(W, D, H) {
  const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), surface('backer'));
  m.position.set(W / 2, H / 2, D / 2); g.add(m); g.userData.kit = null; return g;
}

// ---------------------------------------------------------------------------------------------------------
bootNpr(canvas, () => {
  const stage = new NprStage(canvas);
  const world = pnwWorld(stage, {
    footprint: { x: 2.4, z: -1.8, rx: 3.5, rz: 3.4 },
    firs: [[-3.2, -2.5, 9], [-5.5, -6, 11], [7.4, -5.5, 10], [9.5, -9, 12], [2.5, -8.5, 10.5], [-9, -9, 12], [6.5, -11, 11]].map(([x, z, h]) => ({ x, z, h })),
  });
  world.ready.then(() => stageEl.classList.add('is-live'));
  // r/20261204-3 (feel-3D item 4, NOT ON until Angelo picks it from before/after stills): stronger form shading and depth
  // haze. ?look=2 (or <html data-look="2">) turns it on: a lower, more sideways sun so side walls are darker than
  // fronts, deeper shade glazes, the room's cast shadow back (softer bands), and a paper-coloured haze that starts just
  // behind the subject, so the firs and the far street fall back. Palette unchanged (the glazes multiply the same washes).
  const LOOK2 = /[?&]look=2(&|$)/.test(location.search) || document.documentElement.dataset.look === '2';
  stage.setSun({ dir: LOOK2 ? [-0.7, 0.6, 0.2] : [-0.25, 0.85, 0.46], radius: 6, center: [2.4, 0, -1.8] });
  if (LOOK2) {
    U.uGlaze1.value.set(0.88, 0.89, 0.885);
    U.uGlaze2.value.set(0.80, 0.82, 0.83);
    U.uHazeColor.value.set(1, 253 / 255, 250 / 255);
  }
  trackCraft(stage);
  const motion = () => motionOK() && stage.tier !== 'low';
  const standins = [];

  const { house, pivot, plywood, vinyl, tile } = buildHouse();
  house.scale.setScalar(0.8);
  stage.scene.add(house);

  // the two bathrooms in the bay (kit frame origin at the head-end back corner)
  const KIT_AT = [0.12, 0.3, -2.02];
  let oldG, newG;
  try { oldG = kitMod.makeShower({ type: 'tub', era: 'old', footprint: 'ponyCorner', wallH: 2.7, apron: false }); }
  catch (e) { console.warn('[dr] old tub stand-in', e); oldG = standinBox(1.468, 0.787, 0.5); standins.push('old tub'); }
  try { newG = kitMod.makeShower({ footprint: 'ponyCorner', threshold: 'curbless', enclosure: 'pony', finish: 'microcement', head: 'rain', drain: 'linear', wallH: 2.7, apron: false }); }
  catch (e) { console.warn('[dr] new shower stand-in', e); newG = standinBox(1.468, 0.787, 2.7); standins.push('new shower'); }
  for (const g of [oldG, newG]) { g.position.set(...KIT_AT); house.add(g); }
  const oldK = oldG.userData.kit, newK = newG.userData.kit;
  // Home's finished room, lighter and crisper than the kit's microcement (fix round, review 3): pale walls with
  // a calm wash, a pony wall one clear step darker with a strong drawn edge, glass with more ink. Only this
  // kit's meshes change; the kit's cached materials are left as they are.
  // UX round 2 (H2, H3): inside the house the roof's cast shadow and the two shade glazes turned the walls grey and
  // the membrane rust brown. The room's finishes take no cast shadow and only the turned-away faces take a glaze
  // (bands raised), so the finished room reads light and warm, the pony wall a clear step darker, the membrane orange.
  const indoor = LOOK2 ? { cast: 0.55, bands: [0.35, 0.75] } : { cast: 0, bands: [0.42, 0.8] };
  if (newK && kitMod.FINISH) {
    const F = kitMod.FINISH, calm = { ...strip(SURFACE.microcement), mottle: 0.35, gran: 0.3, scale: 0.35, streak: [1, 0.5], settle: 0.25, gaps: 0.15, pool: 0.5, bleed: 0.8, ...indoor };
    const swap = new Map([
      [F.microcement(), wash(0xf4e9d6, calm)],
      [F.ponyMicro(), wash(0xb9a083, { ...calm, mottle: 0.3, edge: [2.6, 1, 0.6] })],
      [F.glass(), glass({ color: 0x86b3b0, opacity: 0.34, edge: [4.4, 1, 1.2], rim: [18, 0.75], sheen: 0.6, cast: 0 })],
      [F.membrane(), wash(0xf58a2e, { mottle: 0.3, gran: 0.4, scale: 0.5, streak: [1, 1], drip: [1, 1], pool: 0.35, gaps: 0.1, settle: 0.2, bleed: 0.6, ...indoor })],
    ]);
    if (F.floorTile) swap.set(F.floorTile(), surface('floorTile', { color: 0xe6dccb, ...indoor, hatch: { axis: [1, 0, 0], axis2: [0, 0, 1], perUnit: 1 / 0.3, alpha: 0.26, width: 0.8, wobble: 0.02 } }));
    newG.traverse((o) => { if (o.isMesh && swap.has(o.material)) o.material = swap.get(o.material); });
  }
  // the old curtain is pushed back to the far end, so the tub reads from the front
  if (oldK && oldK.parts.curtain) {
    const cm = oldK.parts.curtain.children.find((m) => m.name === 'curtain');
    if (cm) { const f = 0.5, x1 = oldK.W - 0.02; cm.scale.x = f; cm.position.x = x1 * (1 - f); }
  }
  if (oldK) kitMod.bindShower(stage, oldK);
  if (newK) {
    addShowerCraft(newK);
    kitMod.bindShower(stage, newK);
  }
  const OF = buildOldFurniture(), NF = buildNewFurniture();
  const oldFurn = new THREE.Group(); oldFurn.add(OF.vanity, OF.mirror, OF.loo); house.add(oldFurn);
  const newFurn = new THREE.Group(); newFurn.add(NF.vanity, NF.mirror, NF.sconce, NF.glow, NF.mirrorGlow, NF.loo, NF.towel, NF.bathMat); house.add(newFurn);

  // miniatures: Angelo, Stan and Chopper on the lawn (children of the house, so they share its 0.8), Stan at the tub
  let angelo = null, stanLawn = null, stanKneel = null, chopper = null, minis = null;
  if (miniMod) {
    // side by side on the lawn, so each has his own height (minis.js `tall`: Stan is the taller one, Angelo 2026-12-10);
    // at the tub Stan kneels alone and is the standard figure
    angelo = miniMod.makeMini('angelo', { pose: 'stand', tall: true }); angelo.position.set(-1.0, 0, 0.6); angelo.rotation.y = rad(-16);
    stanLawn = miniMod.makeMini('stan', { pose: 'hold-tablet', tall: true }); stanLawn.position.set(-0.2, 0, 1.1); stanLawn.rotation.y = rad(-22);
    stanKneel = miniMod.makeMini('stan', { pose: 'kneel', prop: 'tape' }); stanKneel.position.set(1.38, 0.3, -0.92); stanKneel.rotation.y = Math.PI + 0.75;
    chopper = miniMod.makeDog('chopper', { pose: 'sit', scale: 0.72 }); chopper.position.set(0.65, 0, 1.45); chopper.rotation.y = rad(-26);
    house.add(angelo, stanLawn, stanKneel, chopper);
    minis = miniMod.addMinis(stage, [angelo, stanLawn, stanKneel, chopper], { seconds: 10 });
  } else standins.push('minis');

  // the six demo chunks (old room), each flies as one piece
  const P = oldK ? oldK.parts : {};
  const chunks = [
    [P.tub], [P.walls, P.caps, P.niche, P.grabBar, P.floor], [P.curtain, P.head, P.valve], [OF.vanity, OF.mirror], [OF.loo], [vinyl],
  ].map((list) => list.filter(Boolean).map((o) => ({ o, p: o.position.clone(), r: o.rotation.clone() })));
  if (!oldK) chunks[0].push({ o: oldG, p: oldG.position.clone(), r: oldG.rotation.clone() });
  const resetChunks = () => { for (const c of chunks) for (const e of c) { e.o.position.copy(e.p); e.o.rotation.copy(e.r); e.o.visible = true; setWash(e.o, 1); } };

  const NP = newK ? newK.parts : {};
  const fixtures = [NP.head, NP.valve, NP.niche, NP.grabBar].filter(Boolean);
  const finishWalls = [NP.walls, NP.caps, NP.floor, NP.curb, NP.drain].filter(Boolean);
  const furniture = [NF.vanity, NF.mirror, NF.loo, NF.sconce, NF.towel, NF.bathMat];

  // ---------- camera (DESIGN-SPEC 2.3 pose(); 3.1 table) ----------
  const rig = new CameraRig(stage);
  const POSE = {
    A: { phone: { target: [2.0, 1.9, -0.8], yaw: -16, pitch: 9, fov: 30, anchor: [0.04, -0.02], fit: [7.4, 5.9] },
         desk: { target: [2.0, 1.9, -0.8], yaw: -16, pitch: 9, fov: 24, anchor: [0.44, -0.14], fit: [14.4, 8.3] } },
    B: { phone: { target: [1.12, 1.3, -0.86], yaw: -16, pitch: 10, fov: 30, anchor: [-0.1, 0.02], fit: [3.5, 2.7] },   // fix round: wider, so the siding corner and the swung panel stay in
         desk: { target: [0.86, 1.1, -0.86], yaw: -16, pitch: 10, fov: 24, anchor: [0.26, -0.16], fit: [6.6, 3.8] } },
  };
  // r/20261204-1 (go-live DEFECTS 1): each beat is fitted to the real bounds of what it shows (the house with Angelo
  // and Stan for the hero, the bathroom bay for the story beats) inside the free part of the stage: right of the card
  // column, under the chip, left of the rail, above the deckle. The fixed fit/anchor above sized it by the stage alone,
  // so 1920 and wider pushed the house under the column and off the top. POSE keeps each beat's yaw, pitch and fov.
  const FIT = { A: { phone: { fill: 0.94, maxH: 0.9 }, desk: { fill: 0.94, maxH: 0.72 } },     // r/20261204-3 item 5: desk 0.72 (was 0.62)
                B: { phone: { fill: 0.98, maxH: 1 }, desk: { fill: 0.86, maxH: 0.8, padR: 0.06 } } };   // story: r-2's 0.8 cap; fill 0.86 and padR (go-live note 1: the swung panel, outside the room box, reached the right edge at 1920)
  let boxes = null;
  const getBoxes = () => {
    if (boxes) return boxes;
    house.updateMatrixWorld(true);
    const hero = new THREE.Box3().setFromObject(house);
    const room = new THREE.Box3();
    for (const o of [oldG, newG, oldFurn, newFurn, stanKneel]) if (o) room.expandByObject(o);
    boxes = { A: hero, B: room };
    return boxes;
  };
  const freeRect = () => {
    const W = stage.width, H = stage.height;
    if (device() === 'phone') return { x0: 10, x1: W - 10, y0: 48, y1: H - 16 };
    const beatsEl = section.querySelector('.beats'), sr = stageEl.getBoundingClientRect();
    const colR = beatsEl ? beatsEl.getBoundingClientRect().right - sr.left : Math.min(520, 0.4 * W) + 40;
    return { x0: Math.min(W * 0.6, colR + 32), x1: W - 64, y0: 76, y1: H - 28 };   // (story beats take padR off x1 in pose())
  };
  // r/20261204-3 (feel-3D item 2): each story beat has its own camera, so the house and room turn between beats:
  // yaw, look-down and lens per beat, still fitted to the same bounds inside the free rect (so nothing leaves the frame).
  // Look-down stays 10-12 deg (the plan's 14-18 showed more roof; Angelo 12/04: no roof focus)
  const BEAT_CAM = {
    tub: { yaw: -26, pitch: 11, fov: { desk: 28, phone: 34 } },
    open: { yaw: -8, pitch: 12, fov: { desk: 26, phone: 32 } },
    membrane: { yaw: -22, pitch: 12, fov: { desk: 30, phone: 36 } },
    reveal: { yaw: -18, pitch: 10, fov: { desk: 28, phone: 34 } },
  };
  const pose = (key, beat) => {
    const P = POSE[key][device()], B = beat && BEAT_CAM[beat];
    const o = B ? { yaw: B.yaw, pitch: B.pitch, fov: B.fov[device()] } : { yaw: P.yaw, pitch: P.pitch, fov: P.fov };
    const F = FIT[key][device()], r = freeRect();
    if (F.padR) r.x1 -= F.padR * stage.width;
    const f = rig.fitPose(getBoxes()[key], r, { ...o, ...F });
    lastFit[beat || key] = f.px;
    return f;
  };
  const lastFit = {};
  const device = () => (DR.phone() ? 'phone' : 'desk');
  const poseFor = (beat) => (beat === 'hero' ? pose('A') : pose('B', BEAT_CAM[beat] ? beat : null));
  const restPose = () => {
    const a = pose('A'), b = pose('B');
    const avg = (u, v) => u.map((x, i) => (x + v[i]) / 2);
    return { target: avg(a.target, b.target), yaw: -16, pitch: 9.5, fov: a.fov, anchor: avg(a.anchor, b.anchor), dist: (a.dist + b.dist) / 2 };
  };
  let cur = null;
  stage.onResize = () => {
    if (DR.phone()) stage.look.deckle.set(5, 9, 5, 5); else stage.look.deckle.set(0, 20, 20, 16);   // r/20261204-3 item 5: a lighter phone edge (was 8, 14, 8, 8)
    world.fit(rig.restCamera(restPose()), { pivot: new THREE.Vector3(2.4, 0, -1.8) });
    rig.set(poseFor(cur || window.__dr.beat || 'hero'), true);
    if (world.layers.front) world.layers.front.visible = !(cur && cur !== 'hero');   // r/20261204-1: phone too
  };
  stage.resize();

  // ---------- tweens on the stage loop ----------
  let tweens = [], clock = 0, settle = null;
  const tw = (t0, dur, fn) => { tweens.push({ t0: clock + t0, dur, fn }); };
  stage.onFrame((dt) => {
    clock += dt;
    if (!tweens.length) return false;
    tweens = tweens.filter((t) => { const k = clamp01((clock - t.t0) / t.dur); if (clock >= t.t0) t.fn(k); return k < 1; });
    stage.shadowsDirty();
    if (!tweens.length && settle) { const s = settle; settle = null; s(); }
    return true;
  });
  const flush = () => { for (const t of tweens) t.fn(1); tweens = []; if (settle) { const s = settle; settle = null; s(); } };
  const run = () => new Promise((res) => { settle = res; if (!tweens.length) { settle = null; res(); } stage.invalidate(); });
  const vis = (list, on) => { for (const o of [].concat(list)) if (o) o.visible = on; };
  const washTo = (list, v) => { for (const o of [].concat(list)) if (o) setWash(o, v); };

  // ---------- the state of each beat, snapped ----------
  function setState(name) {
    const i = BEATS.indexOf(name);
    setWash(house, 1);
    pivot.rotation.y = i === 0 ? 0 : rad(100);
    vis([angelo, stanLawn, chopper], i === 0 && !lawnOff); washTo([angelo, stanLawn, chopper], 1);
    vis(stanKneel, i === 1); washTo(stanKneel, 1);
    resetChunks();
    vis([oldG, oldFurn], i <= 1); vis(vinyl, i <= 1);
    vis(newG, i >= 2); vis(newFurn, i >= 2); vis(tile, i >= 4);
    washTo(tile, 1);
    if (newK) {
      newK.setBuild(i <= 2 ? 'rough' : i === 3 ? 'membrane' : 'finish');
      washTo([NP.rough, NP.layers && NP.layers.framing, NP.layers && NP.layers.backer, NP.layers && NP.layers.membrane], 1);
      washTo(finishWalls, 1);
      washTo(fixtures, i >= 4 ? 1 : 0);
      washTo(NP.pony, i >= 3 ? 1 : 0);
      newK.ring(i >= 2);
    }
    washTo(furniture, i >= 4 ? 1 : 0);
    NF.glow.userData.wash = i >= 4 ? 1 : 0;
    NF.mirrorGlow.userData.wash = i >= 4 ? 1 : 0;
    stage.shadowsDirty(); stage.invalidate();
  }

  // ---------- the forward transitions ----------
  const PLAY = {
    hero() {                                                   // the opener: ink first, then paint (house only)
      washTo(house, 0);
      const meshes = house.children.filter((c) => c.isMesh || c.userData.step != null || c === pivot || c === angelo || c === stanLawn || c === chopper);
      tw(0.15, 0.95, (k) => {
        for (const m of meshes) setWash(m, easeOut(clamp01(k * 1.25 - (m.userData.step || 0) * 0.08)));
        if (k >= 1) setState('hero');
      });
    },
    close() {
      setState('tub');
      vis([angelo, stanLawn, chopper], !lawnOff); washTo([angelo, stanLawn, chopper], 0);
      tw(0, 0.7, (k) => { pivot.rotation.y = rad(100) * (1 - easeOut(k)); });
      tw(0, 0.3, (k) => { washTo(stanKneel, 1 - k); if (k >= 1) vis(stanKneel, false); });
      tw(0.25, 0.45, (k) => { washTo([angelo, stanLawn, chopper], k); if (k >= 1) setState('hero'); });
    },
    tub() {
      setState('hero');
      vis([oldG, oldFurn], true);
      washTo([oldG, oldFurn], 0); vis(stanKneel, true); washTo(stanKneel, 0);
      tw(0, 0.9, (k) => { pivot.rotation.y = rad(100) * easeOut(k); });
      tw(0.3, 0.6, (k) => washTo([oldG, oldFurn, vinyl], k));
      tw(0, 0.3, (k) => { washTo([angelo, stanLawn, chopper], 1 - k); if (k >= 1) vis([angelo, stanLawn, chopper], false); });
      tw(0.3, 0.6, (k) => washTo(stanKneel, k));
    },
    open() {
      setState('tub');
      vis(newG, true); vis(newFurn, true);
      if (newK) { newK.setBuild('rough'); washTo([NP.rough, NP.layers && NP.layers.framing], 0); washTo(fixtures, 0); washTo(NP.pony, 0); }
      washTo(furniture, 0); NF.glow.userData.wash = 0; NF.mirrorGlow.userData.wash = 0;
      tw(0, 0.3, (k) => { washTo(stanKneel, 1 - k); if (k >= 1) vis(stanKneel, false); });
      chunks.forEach((c, n) => tw(n * 0.08, 0.5, (k) => {
        const e = easeOut(k);
        for (const it of c) {
          it.o.position.set(it.p.x, it.p.y + 0.5 * e, it.p.z + 1.2 * e);
          it.o.rotation.set(it.r.x, it.r.y, it.r.z + 0.3 * e);
          setWash(it.o, 1 - k);
          if (k >= 1) it.o.visible = false;
        }
      }));
      tw(0.6, 0.8, (k) => washTo([NP.rough, NP.layers && NP.layers.framing], k));
      tw(0.9, 0.01, () => { if (newK) newK.ring(true); });
      tw(1.39, 0.01, (k) => { if (k >= 1) { vis([oldG, oldFurn, vinyl], false); resetChunks(); vis([oldG, oldFurn, vinyl], false); } });
    },
    membrane() {
      setState('open');
      if (newK) {
        newK.setBuild('membrane');
        washTo([NP.layers.backer, NP.layers.membrane, NP.pony], 0);
        tw(0, 0.4, (k) => washTo(NP.layers.backer, k));
        tw(0.25, 0.55, (k) => washTo(NP.layers.membrane, k));
        tw(0.4, 0.5, (k) => washTo(NP.pony, k));
      }
    },
    reveal() {
      setState('membrane');
      if (newK) { newK.setBuild('finish'); washTo([...finishWalls, NP.pony, ...fixtures], 0); }
      vis(tile, true); washTo(tile, 0);
      tw(0, 0.4, (k) => washTo(tile, k));
      tw(0, 0.5, (k) => washTo(finishWalls, k));
      tw(0.3, 0.5, (k) => washTo(NP.pony, k));
      tw(0.6, 0.4, (k) => washTo(fixtures, k));
      tw(0.8, 0.4, (k) => washTo(furniture, k));
      tw(1.0, 0.4, (k) => { NF.glow.userData.wash = k; NF.mirrorGlow.userData.wash = k; });
      tw(1.0, 0.01, () => { if (newK) newK.ring(true); });
    },
  };

  function show(name, snap) {
    if (!BEATS.includes(name)) return Promise.resolve();
    const i = BEATS.indexOf(name), j = BEATS.indexOf(cur);
    const first = cur === null;
    flush();
    cur = name;
    if (name !== 'hero') { if (hello) hello.leave(); } else if (!first) greet();      // back at the top: they say hello again
    if (world.layers.front) world.layers.front.visible = name === 'hero';   // r/20261204-1: phone too (go-live DEFECTS 1)
    if (!motion() || snap) { setState(name); rig.set(poseFor(name), true); return Promise.resolve(); }
    if ((first && name === 'hero') || (!first && i > j)) {
      PLAY[name]();
      rig.set(poseFor(name), first);
      return run();
    }
    if (!first && i === 0 && j > 0) {
      PLAY.close();
      rig.set(poseFor('hero'), false);
      return run();
    }
    setState(name);
    rig.set(poseFor(name), first);
    return Promise.resolve();
  }

  // one seed for every wash, with the whole model at rest (DESIGN-SPEC 2.4)
  setState('reveal'); vis([oldG, oldFurn, vinyl, angelo, stanLawn, stanKneel, chopper], true);
  seedWash(house);
  setState('hero');

  // Angelo waves once on load
  let loadWave = 0;
  world.ready.then(() => {
    if (!angelo || !motion() || lawnOff) return;
    angelo.userData.mini.setPose('wave'); minis.wake(3);
    loadWave = setTimeout(() => { loadWave = 0; if (!hello || !hello.on) angelo.userData.mini.setPose('stand'); }, 2400);
  });

  // ---------- hello (Angelo, 2026-12-10): as the visitor scrolls, the two on the lawn wave and say who they are ----------
  // On the first scroll of the hero beat Angelo waves, then Stan looks up from his tablet and waves with his free hand,
  // and each gets a speech bubble: "Hi, I'm Angelo", "Hi, I'm Stan". The bubbles are HTML in .stage-ui, placed over the
  // two heads before every drawn frame, so they follow the camera's drift and lean. They stay while the hero beat shows,
  // go when the house opens, and the greeting plays again when the visitor comes back to the top. Motion off or the low
  // tier: the raised hands and the bubbles appear and nothing animates. No WebGL, or a slow phone gone to the stills:
  // no bubbles (data-3d-only). ?lawn=0: no figures, so no greeting.
  const hello = (() => {
    const ui = stageEl.querySelector('.stage-ui');
    if (!angelo || !stanLawn || lawnOff || !ui) return null;
    const who = [{ fig: angelo, name: 'Angelo', wave: 'wave', rest: 'stand' }, { fig: stanLawn, name: 'Stan', wave: 'hold-tablet-wave', rest: 'hold-tablet' }];
    // px: bubble to hair, tail length and foot, corner radius, how far a head sits in from its bubble's inner end (and
    // the least a tail's tip may), the space kept between the two bubbles, and to the picture's edge
    const GAP = 4, TAIL = 8, TAIL_W = 10, R = 10, INSET = 20, TIP = 6, APART = 4, EDGE = 4;
    let layer = null, on = false, stale = false, sized = false, timers = [], wakeClock = 0;
    const later = (ms, fn) => timers.push(setTimeout(fn, ms));
    const stop = () => { for (const t of timers) clearTimeout(t); timers = []; };
    const build = () => {
      layer = document.createElement('div');
      layer.className = 'hello'; layer.setAttribute('aria-hidden', 'true'); layer.setAttribute('data-3d-only', '');
      for (const p of who) {
        p.el = document.createElement('div'); p.el.className = 'hello-b';
        p.el.innerHTML = `<div class="hello-in"><svg aria-hidden="true" focusable="false"><path/></svg><p>Hi, I'm <b>${p.name}</b></p></div>`;
        p.box = p.el.firstChild; p.svg = p.box.firstChild; p.path = p.svg.firstChild; p.text = p.box.lastChild;
        layer.appendChild(p.el);
      }
      ui.appendChild(layer);
      window.addEventListener('resize', () => { sized = false; }, { passive: true });
    };
    const measure = () => {
      for (const p of who) { p.w = p.text.offsetWidth; p.h = p.text.offsetHeight; p.svg.setAttribute('width', p.w); p.svg.setAttribute('height', p.h + TAIL + 2); p.d = ''; }
      sized = true;
    };
    // one ink outline: a rounded box whose tail leaves the bottom edge at bx and ends at (tx, ty), its sides bowed in a little
    const n1 = (v) => Math.round(v * 10) / 10;
    const outline = (w, h, bx, tx, ty) => {
      const i = 0.75, x1 = w - i, y1 = h - i, t = TAIL_W / 2, cx = bx + (tx - bx) * 0.5, cy = n1(y1 + (ty - y1) * 0.45);
      return `M${i + R},${i}H${x1 - R}A${R},${R} 0 0 1 ${x1},${i + R}V${y1 - R}A${R},${R} 0 0 1 ${x1 - R},${y1}` +
        `H${n1(bx + t)}Q${n1(cx + t * 0.3)},${cy} ${tx},${ty}Q${n1(cx - t * 0.3)},${cy} ${n1(bx - t)},${y1}` +
        `H${i + R}A${R},${R} 0 0 1 ${i},${y1 - R}V${i + R}A${R},${R} 0 0 1 ${i + R},${i}Z`;
    };
    const top = new THREE.Vector3(), at = {};
    const half = (v) => Math.round(v * 2) / 2;
    // the bay's lit window, left casing (model metres in the hinged panel's frame): the bubbles keep off it where they can
    const LIT = [[0.88 - 2.7, 2.52, 0.03], [0.88 - 2.7, 1.78, 0.03]];
    const place = () => {
      if (!on) return;
      if (!sized) measure();
      for (const p of who) {
        const m = p.fig.userData.mini;
        p.fig.updateWorldMatrix(true, true);
        stage.toScreen(m.parts.bones.neck.localToWorld(top.set(0, 0.262 * m.height, 0)), at);      // just over the hair
        p.hx = at.x; p.hy = at.y;
        p.y = Math.round(Math.max(EDGE, p.hy - GAP - TAIL - p.h));
      }
      const [a, s] = who;
      const x0 = DR.phone() ? EDGE : Math.max(EDGE, freeRect().x0 - 14), x1 = stage.width - EDGE;
      // Angelo's bubble sits to the left of his head and Stan's to the right of his, each tail over its own head; then
      // they are kept APART and inside the picture (on desktop, right of the card column)
      let ax = a.hx + INSET - a.w, sx = s.hx - INSET;
      const lack = APART - (sx - ax - a.w);
      if (lack > 0) { ax -= lack / 2; sx += lack / 2; }
      if (ax < x0) { ax = x0; sx = Math.max(sx, ax + a.w + APART); }
      if (sx + s.w > x1) { sx = x1 - s.w; ax = Math.min(ax, sx - APART - a.w); }
      // on a phone Stan's bubble would sit on the lit window: the pair slides left, as far as the picture's edge and
      // his own head allow
      pivot.updateWorldMatrix(true, false);
      const l0 = stage.toScreen(pivot.localToWorld(top.set(...LIT[0])), {}), l1 = stage.toScreen(pivot.localToWorld(top.set(...LIT[1])), {});
      const over = sx + s.w - (Math.min(l0.x, l1.x) - 3);
      if (over > 0 && s.y < l1.y && s.y + s.h > l0.y) {
        const slide = Math.min(over, sx - a.w - APART - x0, sx - (s.hx - s.w + TIP), sx - APART - (a.hx + TIP));   // the edge, his head, Angelo's head
        if (slide > 0) { sx -= slide; ax = Math.min(ax, sx - APART - a.w); }
      }
      a.x = Math.round(ax); s.x = Math.round(sx);
      for (const p of who) {
        const tx = half(Math.max(TIP, Math.min(p.w - TIP, p.hx - p.x))), ty = half(Math.max(p.h + 3, p.hy - GAP - p.y));   // the tail's tip, in the bubble's own px
        const bx = Math.max(R + TAIL_W / 2 + 1, Math.min(p.w - R - TAIL_W / 2 - 1, tx));
        const d = outline(p.w, p.h, bx, tx, ty);
        if (d !== p.d) { p.d = d; p.path.setAttribute('d', d); p.box.style.transformOrigin = `${tx}px ${ty}px`; }   // it pops from the tip
        p.el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
      }
    };
    stage.beforeDraw(place);
    stage.onFrame((dt) => {
      if (!on || cur !== 'hero' || !motion() || stage.disposed) return false;
      wakeClock += dt;
      if (wakeClock >= 2.5) { wakeClock = 0; minis.wake(4); }
      return false;
    });
    const play = () => {
      if (on) return;
      if (!layer) build();
      stop();
      if (loadWave) { clearTimeout(loadWave); loadWave = 0; }
      on = true; wakeClock = 0;
      const [a, s] = who;
      if (stale) stale = false;   // returning from another beat: blend straight into waving
      if (!motion()) {
        // nothing moves: the hands are up and the bubbles are there (these two's idle switch goes off first, so no
        // wave is played and none idles)
        for (const p of who) { const m = p.fig.userData.mini; m.setIdle(false); m.setPose(p.wave, { t: 0 }); p.el.classList.add('is-on'); }
        if (chopper) chopper.userData.mini.setIdle(false);
        place(); stage.shadowsDirty(); stage.invalidate();
        return;
      }
      // Keep Angelo and Stan waving while the visitor stays on the hero beat; leave() fades them out when the bay opens.
      const wave = (p) => { const m = p.fig.userData.mini; m.setIdle(true); m.setPose(p.wave, { t: 0.3 }); minis.wake(12); stage.invalidate(); };
      place();
      wave(a); later(150, () => a.el.classList.add('is-on'));
      later(450, () => wave(s)); later(600, () => s.el.classList.add('is-on'));
    };
    const leave = () => {
      if (!on) return;
      stop();
      on = false; stale = true; wakeClock = 0;
      for (const p of who) p.el.classList.remove('is-on');
    };
    return { play, leave, place, get on() { return on; }, who };
  })();
  // live: the painted world is on screen. asked: the visitor has scrolled (or came back to
  // the hero beat) before that, so the greeting is owed.
  let live = false, asked = false;
  function greet() { asked = true; if (hello && live && !stage.disposed && cur === 'hero') hello.play(); }
  window.addEventListener('scroll', () => { if (hello && !hello.on && cur === 'hero' && window.scrollY > 2) greet(); }, { passive: true });

  // a slow phone that has already dropped everything gets the stills (DESIGN-SPEC 2.3)
  stage.onFrame(() => { if (stage.frames > 180 && stage.degraded === 2 && stage.slowFrames > 120) { DR.useStills(stageEl); stage.dispose(); } return false; });

  // r/20261204-3 (feel-3D items 2 and 3): while a beat's card scrolls past, the camera drifts +-3 deg and dollies 3%
  // (a look-offset, so it never fights the beat's pose); desktop mouse: the view leans toward the pointer, and a sideways
  // mouse drag turns it (springs back). Phones: the drift only (the stage is the scroll surface there). Off with reduced
  // motion and on the low tier (offGoal and lookAround check both).
  rig.offLambda = 4;
  // the world writes its haze range (just behind the model) before every draw; look 2 then pulls it in: closer and shorter
  if (LOOK2) stage.beforeDraw(() => { const s = U.uHaze.value.x; U.uHaze.value.set(s - 2, s + 26); });
  const lowTier = stage.tier === 'low';
  const drift = () => {
    if (lowTier || !cur) return;
    const card = section.querySelector(`.beat[data-beat="${cur}"]`);
    if (!card) return;
    const r = card.getBoundingClientRect(), vh = window.innerHeight;
    const p = Math.round(Math.max(-1, Math.min(1, (vh / 2 - (r.top + r.height / 2)) / (vh / 2))) * 100) / 100;
    if (!motionOK() || p === lastP) return;          // nothing to move: no redraw
    lastP = p;
    rig.offset('scroll', { yaw: 3 * p, dolly: -0.03 * p });
  };
  let driftRaf = 0, lastP = null;
  window.addEventListener('scroll', () => { if (!driftRaf) driftRaf = requestAnimationFrame(() => { driftRaf = 0; drift(); }); }, { passive: true });
  if (!lowTier) lookAround(rig, section, { hover: true, drag: !DR.phone(), touchDrag: false, maxYaw: 12 });

  Object.assign(window.__dr, { stage, world, rig, kit: newK, kits: { old: oldK, new: newK }, standins, ready: world.ready, house, hello, fit: () => ({ free: freeRect(), box: lastFit, W: stage.width, H: stage.height }) });
  section.addEventListener('dr:beat', (e) => e.detail.wait(show(e.detail.name, e.detail.snap)));
  show(window.__dr.beat, false);
  world.ready.then(() => { live = true; if (asked || window.scrollY > 2) greet(); });
  return stage;
});
