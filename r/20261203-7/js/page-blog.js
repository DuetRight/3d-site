// js/page-blog.js: the Blog page's 3D (2026-11-29). Loaded only by DR.scene; js/ui-blog.js owns the HTML state and
// dispatches dr:beat. The model: a big open pop-up book on a wooden reading stand by Alki Point, one coloured index tab
// per problem group on its edge. Beat "rest" shows the title spread (a paper house and firs); each group's beat turns
// the page, that problem pops up from the spread (ink first, then paint) and its tab lifts. Nothing here reads a post.
import { THREE, ease, motionOK, canvasTex } from './kit.js?v=5704ebd8';
import { NprStage, CameraRig, bootNpr } from './npr-stage.js?v=95cab777';
import { wash, surface, glass, setWash, seedWash, decal, U } from './npr.js?v=90439136';
import { pnwWorld, mergeParts, T } from './world.js?v=17703942';

const miniMod = await import('./minis.js?v=084a48b1').catch((e) => (console.warn('[dr] minis missing', e), null));

const section = document.querySelector('[data-v2-story]');
const stageEl = section.querySelector('.stage');
const canvas = stageEl.querySelector('canvas');
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;

// the groups in page order with their tab colours (the same as the chips' swatches in blog.html)
const GROUPS = [...section.querySelectorAll('[data-group]')].map((c) => c.dataset.group);
const COLOR = { leaks: 0x3a6fb0, shower: 0x037887, microcement: 0xb9ad96, tile: 0x8fae9a, bathroom: 0xd4a853, kitchen: 0xc0704a, contractor: 0x7a6a5c, team: 0x6b7f99 };
const ORDER = Object.fromEntries(['rest', ...GROUPS].map((g, i) => [g, i]));

// the book: page width (x, from the spine), page depth (z), the V of the open spread, the stand's tilt
const PW = 0.95, PD = 1.3, V = 0.06, TILT = 0.34, H = 0.62, TOP = 0.03;
const FIG = 0.58;               // a person on a spread (about a third of life size)

const bx = (x0, x1, y0, y1, z0, z1, color = 0xffffff, id) => ({ geo: new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), matrix: T((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), color, id });
// rot is [ry, rx, rz], T()'s order
const cyl = (rt, rb, h, x, y, z, color, id, seg = 18, rot = [0, 0, 0]) => ({ geo: new THREE.CylinderGeometry(rt, rb, h, seg), matrix: T(x, y, z, rot[0], rot[1], rot[2]), color, id });
const msh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name || ''; m.castShadow = true; m.receiveShadow = true; return m; };
// a mesh placed in its parent (Object3D.add returns the parent, so add(...).position would move the parent)
const put = (parent, m, x, y, z) => { m.position.set(x, y, z); parent.add(m); return m; };
const merged = (parts, mat, name) => msh(mergeParts(parts.map((p, i) => ({ ...p, id: p.id ?? i + 1 }))), mat, name);
const VC = (o = {}) => wash(0xffffff, { vertexColors: true, partId: true, mottle: 0.6, scale: 1.4, gaps: 0.35, ...o });
// a flat paper cut-out standing up (a pop-up card): points in metres, x right, y up; 12 mm of card
const card = (pts, color, x = 0, y = 0, z = 0, d = 0.012) => {
  const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
  return { geo: g, matrix: T(x, y, z), color };
};
const fir = (h, w) => [[0, h], [w * 0.32, h * 0.62], [w * 0.18, h * 0.62], [w * 0.44, h * 0.3], [w * 0.26, h * 0.3], [w * 0.5, 0.0], [-w * 0.5, 0], [-w * 0.26, h * 0.3], [-w * 0.44, h * 0.3], [-w * 0.18, h * 0.62], [-w * 0.32, h * 0.62]];

// ---------------------------------------------------------------------------------------------------------
// The pop-ups: each is built standing on the spread (y 0 = the paper), facing the reader (+z), centred on the gutter
// ---------------------------------------------------------------------------------------------------------
const people = [];
function person(who, pose, x, z, ry) {
  if (!miniMod) return null;
  const m = miniMod.makeMini(who, { pose, height: FIG });
  m.position.set(x, 0, z); m.rotation.y = ry;
  people.push(m);
  return m;
}
const POP = {
  // the title spread: layered cards, a ridge of mountains, a house between two firs, a band of water
  rest(g) {
    g.add(merged([
      card([[-0.62, 0], [-0.44, 0.22], [-0.3, 0.14], [-0.12, 0.36], [0.04, 0.2], [0.2, 0.32], [0.36, 0.16], [0.5, 0.26], [0.64, 0]], 0xb9c5cb, 0, 0, -0.34),
      card([[-0.15, 0.31], [-0.12, 0.36], [-0.08, 0.32]], 0xfbf8f1, 0, 0, -0.33),
      card([[0.16, 0.29], [0.2, 0.32], [0.24, 0.28]], 0xfbf8f1, 0, 0, -0.33),
      card([[-0.66, 0], [0.66, 0], [0.66, 0.07], [-0.66, 0.07]], 0x5f9aa0, 0, 0, -0.2),
      card(fir(0.42, 0.2), 0x5f7a5e, -0.36, 0, -0.06),
      card(fir(0.34, 0.17), 0x6e8a68, 0.38, 0, -0.04),
      card([[-0.15, 0], [0.15, 0], [0.15, 0.17], [0.0, 0.3], [-0.15, 0.17]], 0xf3efe4, 0, 0, 0.0),
      card([[-0.19, 0.16], [0.0, 0.33], [0.19, 0.16], [0.17, 0.14], [0.0, 0.29], [-0.17, 0.14]], 0x4a4c4f, 0, 0, 0.008),
      card([[-0.035, 0], [0.035, 0], [0.035, 0.1], [-0.035, 0.1]], 0x037887, 0, 0, 0.012),
      card([[0.06, 0.08], [0.11, 0.08], [0.11, 0.13], [0.06, 0.13]], 0xf2c25a, 0, 0, 0.012),
      card([[-0.11, 0.08], [-0.06, 0.08], [-0.06, 0.13], [-0.11, 0.13]], 0xf2c25a, 0, 0, 0.012),
      card([[-0.7, 0], [0.7, 0], [0.7, 0.035], [0.4, 0.05], [0.1, 0.03], [-0.3, 0.05], [-0.7, 0.03]], 0x8fa77e, 0, 0, 0.16),
    ], VC({ mottle: 0.8 }), 'pop-rest'));
  },
  // a drip at a shower pan: the tiled corner, the head, drops, a dark stain and a small mushroom in the corner
  leaks(g) {
    g.add(merged([
      bx(-0.36, 0.36, 0, 0.05, -0.24, 0.24, 0xd9d2c2), bx(-0.36, 0.36, 0.05, 0.09, 0.2, 0.24, 0xe6dfd2),
      bx(-0.36, 0.36, 0, 0.62, -0.27, -0.24, 0xeee8dc), bx(-0.39, -0.36, 0, 0.62, -0.27, 0.24, 0xe8e1d4),
      cyl(0.008, 0.008, 0.09, -0.12, 0.54, -0.2, 0xc5cfd1, 20, 8, [0, Math.PI / 2, 0]), cyl(0.045, 0.03, 0.02, -0.12, 0.52, -0.15, 0xc5cfd1, 21),
      cyl(0.11, 0.11, 0.004, 0.17, 0.052, 0.05, 0x6b5a3a, 22, 20), cyl(0.07, 0.07, 0.004, -0.1, 0.053, -0.05, 0x8fb7da, 23, 20),
      cyl(0.016, 0.02, 0.07, 0.2, 0.085, 0.1, 0xf1e9d8, 24, 10), { geo: new THREE.SphereGeometry(0.05, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), matrix: T(0.2, 0.115, 0.1), color: 0x9a6b42, id: 25 },
    ], VC(), 'pop-leaks'));
    const drops = [0.44, 0.35, 0.26, 0.17].map((y, i) => ({ geo: new THREE.SphereGeometry(0.018, 10, 8).scale(1, 1.5, 1), matrix: T(-0.12 + (i % 2) * 0.03, y, -0.15 + i * 0.01), color: 0x4f8fcf, id: 30 + i }));
    g.add(merged(drops, VC({ mottle: 0.3 }), 'pop-leaks-drops'));
  },
  // a walk-in shower: three walls, glass over the head end, the entry open, the valve on the wall by the entry
  shower(g) {
    const W = 0xd8cab4;
    g.add(merged([
      bx(-0.42, 0.42, 0, 0.03, -0.22, 0.2, 0xc9bca6), bx(-0.42, 0.42, 0, 0.64, -0.25, -0.22, W), bx(-0.45, -0.42, 0, 0.64, -0.25, 0.2, 0xcfc1a9), bx(0.42, 0.45, 0, 0.64, -0.25, 0.2, 0xcfc1a9),
      bx(-0.18, -0.02, 0.3, 0.42, -0.225, -0.215, 0xb9ad96, 10), bx(-0.3, 0.3, 0.03, 0.035, -0.19, -0.165, 0x6f6a64, 11),
      cyl(0.008, 0.008, 0.12, -0.28, 0.58, -0.17, 0xc5cfd1, 12, 8, [0, Math.PI / 2, 0]), cyl(0.06, 0.06, 0.012, -0.28, 0.57, -0.11, 0xc5cfd1, 13, 20),
      cyl(0.03, 0.03, 0.012, 0.3, 0.3, -0.214, 0xc49c4a, 14, 18, [0, Math.PI / 2, 0]), cyl(0.006, 0.006, 0.05, 0.3, 0.3, -0.2, 0xc49c4a, 15, 6, [0, 0, Math.PI / 2]),
    ], VC(), 'pop-shower'));
    put(g, msh(new THREE.BoxGeometry(0.42, 0.58, 0.008), glass(), 'pop-shower-glass'), -0.21, 0.32, 0.195);   // on the floor's front edge, over the head end
  },
  // a trowel on a smooth wall: mosaic on the left, finished microcement on the right, a crew member at the seam
  microcement(g) {
    const parts = [bx(-0.46, 0.46, 0, 0.62, -0.27, -0.24, 0xc9bcae), bx(0.0, 0.46, 0, 0.62, -0.24, -0.226, 0xd8cab4, 2), bx(-0.46, 0.46, 0, 0.02, -0.24, 0.22, 0xcfc4b2, 3)];
    for (let r = 0; r < 12; r++) for (let c = 0; c < 9; c++) parts.push(bx(-0.455 + c * 0.05, -0.455 + c * 0.05 + 0.044, 0.005 + r * 0.051, 0.005 + r * 0.051 + 0.045, -0.24, -0.232, (r + c) % 3 ? 0xeef1ee : 0xa9c6c9, 10));
    parts.push(cyl(0.06, 0.05, 0.11, 0.33, 0.075, 0.06, 0xa3978c, 4), cyl(0.055, 0.055, 0.006, 0.33, 0.128, 0.06, 0xd8cab4, 5));
    g.add(merged(parts, VC(), 'pop-microcement'));
    const m = person('crew', 'kneel', 0.02, -0.06, Math.PI + 0.75);
    if (m) g.add(m);
  },
  // tile: a sample board with 3x6 beside 3x12, stacks of both on the floor, a laid patch in running bond
  tile(g) {
    const parts = [bx(-0.4, 0.4, 0.02, 0.56, -0.3, -0.28, 0xb48a52), bx(-0.42, 0.42, 0, 0.02, -0.32, -0.24, 0x8a6a4a)];
    for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) { const o = r % 2 ? 0.045 : 0; const x0 = -0.37 + o + c * 0.09; if (x0 + 0.086 < -0.02) parts.push(bx(x0, x0 + 0.086, 0.05 + r * 0.068, 0.05 + r * 0.068 + 0.064, -0.28, -0.272, 0xf3f0ea, 2)); }
    for (let r = 0; r < 7; r++) for (let c = 0; c < 2; c++) { const o = r % 2 ? 0.09 : 0; const x0 = 0.02 + o + c * 0.18; if (x0 + 0.176 < 0.39) parts.push(bx(x0, x0 + 0.176, 0.05 + r * 0.068, 0.05 + r * 0.068 + 0.064, -0.28, -0.272, 0x8fae9a, 3)); }
    for (let i = 0; i < 7; i++) parts.push(bx(-0.42 + (i % 2) * 0.006, -0.24 + (i % 2) * 0.006, i * 0.018, i * 0.018 + 0.016, 0.0, 0.09, 0xf3f0ea, 4));
    for (let i = 0; i < 5; i++) parts.push(bx(0.16 - (i % 2) * 0.006, 0.44 - (i % 2) * 0.006, i * 0.018, i * 0.018 + 0.016, 0.02, 0.11, 0x8fae9a, 5));
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x0 = -0.2 + (r % 2 ? 0.045 : 0) + c * 0.092; parts.push(bx(x0, x0 + 0.088, 0, 0.008, 0.13 + r * 0.047, 0.13 + r * 0.047 + 0.044, 0xf3f0ea, 6)); }
    g.add(merged(parts, VC(), 'pop-tile'));
  },
  // a small bathroom: two walls, a tub on the back wall, a toilet, a vanity with a round mirror
  bathroom(g) {
    g.add(merged([
      bx(-0.46, 0.46, 0, 0.02, -0.27, 0.24, 0xd9d2c2), bx(-0.46, 0.46, 0, 0.6, -0.3, -0.27, 0xeee6d8), bx(-0.49, -0.46, 0, 0.6, -0.3, 0.24, 0xe6ddcc),
      bx(-0.46, 0.04, 0.02, 0.19, -0.27, -0.02, 0xf6f4ee, 2), bx(-0.43, 0.01, 0.17, 0.192, -0.24, -0.05, 0xc9d6d2, 3),
      bx(0.12, 0.24, 0.02, 0.2, -0.27, -0.2, 0xf6f4ee, 4), cyl(0.05, 0.04, 0.1, 0.18, 0.07, -0.13, 0xf6f4ee, 5, 16), cyl(0.055, 0.055, 0.015, 0.18, 0.125, -0.13, 0xf3efe6, 6, 16),
      bx(0.29, 0.45, 0.02, 0.21, -0.27, -0.13, 0xb48a52, 7), bx(0.28, 0.46, 0.21, 0.225, -0.27, -0.12, 0xf3efe6, 8),
      cyl(0.065, 0.065, 0.01, 0.37, 0.36, -0.265, 0xc9d6d2, 9, 24, [0, Math.PI / 2, 0]), cyl(0.004, 0.004, 0.08, -0.2, 0.42, -0.25, 0xc5cfd1, 10, 6, [0, Math.PI / 2, 0]),
      bx(-0.34, 0.08, 0.021, 0.025, 0.02, 0.17, 0x2f6d72, 11),
    ], VC(), 'pop-bathroom'));
  },
  // a small kitchen: an L of cabinets, a counter, uppers, and a doorway in the back wall beside them
  kitchen(g) {
    const CAB = 0x9fb59a, TOPC = 0xf0ebe0;
    g.add(merged([
      bx(-0.46, 0.46, 0, 0.02, -0.27, 0.22, 0xc4a77f), bx(-0.46, 0.06, 0, 0.62, -0.3, -0.27, 0xf1ece2), bx(0.3, 0.46, 0, 0.62, -0.3, -0.27, 0xf1ece2), bx(0.06, 0.3, 0.5, 0.62, -0.3, -0.27, 0xf1ece2),
      bx(-0.49, -0.46, 0, 0.62, -0.3, 0.22, 0xebe4d6),
      bx(-0.46, 0.04, 0.02, 0.24, -0.27, -0.13, CAB, 2), bx(-0.46, -0.32, 0.02, 0.24, -0.13, 0.12, CAB, 3),
      bx(-0.46, 0.05, 0.24, 0.26, -0.27, -0.12, TOPC, 4), bx(-0.46, -0.31, 0.24, 0.26, -0.12, 0.13, TOPC, 5),
      bx(-0.46, 0.04, 0.38, 0.54, -0.27, -0.2, CAB, 6), bx(0.06, 0.08, 0, 0.5, -0.3, -0.25, 0xb48a52, 7), bx(0.28, 0.3, 0, 0.5, -0.3, -0.25, 0xb48a52, 8),
      bx(-0.3, -0.14, 0.255, 0.262, -0.24, -0.15, 0xc5cfd1, 9), bx(0.36, 0.46, 0.02, 0.5, -0.27, -0.12, 0xdcdad5, 10),
    ], VC(), 'pop-kitchen'));
  },
  // choosing a contractor: Stan with his tablet and Austin waving, at a front door, facing you
  contractor(g) {
    g.add(merged([
      card([[-0.42, 0], [0.42, 0], [0.42, 0.5], [0.0, 0.66], [-0.42, 0.5]], 0xf3efe4, 0, 0, -0.26),
      card([[-0.46, 0.49], [0.0, 0.69], [0.46, 0.49], [0.44, 0.46], [0.0, 0.645], [-0.44, 0.46]], 0x4a4c4f, 0, 0, -0.25),
      card([[-0.09, 0], [0.09, 0], [0.09, 0.36], [-0.09, 0.36]], 0x037887, 0, 0, -0.248),
      card([[0.18, 0.2], [0.32, 0.2], [0.32, 0.34], [0.18, 0.34]], 0xf2c25a, 0, 0, -0.248),
      card([[-0.32, 0.2], [-0.18, 0.2], [-0.18, 0.34], [-0.32, 0.34]], 0xf2c25a, 0, 0, -0.248),
      bx(-0.5, 0.5, 0, 0.012, -0.24, 0.2, 0xb3a68f),
    ], VC({ mottle: 0.8 }), 'pop-contractor'));
    for (const m of [person('stan', 'hold-tablet', -0.2, 0.0, 0.25), person('austin', 'wave', 0.2, 0.0, -0.25)]) if (m) g.add(m);
  },
  // from our team: the office in West Seattle, Angelo waving, Mariia with her camera, Chopper sitting
  team(g) {
    g.add(merged([
      bx(-0.3, 0.3, 0, 0.36, -0.32, -0.08, 0xf3f0e4), card([[-0.35, 0], [0.35, 0], [0.0, 0.17]], 0x3b3d3f, 0, 0.36, -0.2, 0.28),
      bx(-0.05, 0.05, 0, 0.2, -0.08, -0.07, 0x037887, 3), bx(-0.24, -0.12, 0.17, 0.28, -0.08, -0.072, 0xf2c25a, 4), bx(0.12, 0.24, 0.17, 0.28, -0.08, -0.072, 0xf2c25a, 5),
      bx(-0.12, 0.12, 0.25, 0.31, -0.08, -0.068, 0x2c2b2e, 6), bx(-0.1, 0.1, 0.275, 0.285, -0.068, -0.065, 0xffbb2f, 7),
      bx(-0.5, 0.5, 0, 0.012, -0.08, 0.22, 0xa3978c, 8),
    ], VC(), 'pop-team'));
    for (const m of [person('angelo', 'wave', -0.24, 0.06, 0.3), person('mariia', 'hold-camera', 0.26, 0.04, -0.35)]) if (m) g.add(m);
    if (miniMod) { const d = miniMod.makeDog('chopper', { idle: false }); d.scale.setScalar(0.3); d.position.set(-0.08, 0, 0.12); d.rotation.y = 0.2; g.add(d); }
  },
};

// the printed lines on each page of a spread (no words): a band in the group's colour on the left page's head
function pageTex(color, left) {
  return canvasTex(380, 520, (g, w, h) => {
    g.fillStyle = 'rgba(44,43,46,0.28)';
    const x0 = left ? 34 : 150, x1 = left ? 230 : w - 34;
    if (left && color !== null) { g.fillStyle = '#' + color.toString(16).padStart(6, '0'); g.fillRect(34, 40, 150, 26); g.fillStyle = 'rgba(44,43,46,0.28)'; }
    for (let y = left ? 96 : 60, i = 0; y < h - 40; y += 22, i++) {
      const end = x1 - ((i * 37) % 5 === 0 ? 60 : (i * 13) % 40);
      g.fillRect(x0, y, Math.max(20, end - x0), 5);
    }
  });
}

// ---------------------------------------------------------------------------------------------------------
bootNpr(canvas, async () => {
  const stage = new NprStage(canvas, { near: 0.05, far: 200 });
  const motion = motionOK() && stage.tier !== 'low';
  const standins = miniMod ? [] : ['minis'];

  // the world: one opaque layer of the Alki Point lighthouse at sunset
  const ALKI = [{ name: 'alki', art: 'wc-alki-lighthouse.jpg', depth: 120, gain: 0.13, slip: 0.25, zoom: 0.3, full: true,
    key: false, feather: [0.02, 0.03, 0.02, 0.12], grow: 1.2, order: -50, groundV: 0.9, mistV: [0.8, 0.72] }];
  const world = pnwWorld(stage, { layers: ALKI, frame: { horizonV: 0.59, focusU: 0.8 }, plants: false, firs: false,
    footprint: { x: 0, z: 0, rx: 1.7, rz: 1.3 }, ground: { color: 0xa3a37e }, tufts: { count: 70, ring: 24, radius: 8 } });
  world.ready.then(() => stageEl.classList.add('is-live'));
  stage.setSun({ dir: [0.42, 0.8, 0.44], radius: 2.2, center: [0, 0.6, 0] });
  U.uSkyTint.value.set(1.0, 0.97, 0.9);
  U.uGroundTint.value.set(1.0, 0.95, 0.86);

  // ---------------- the stand ----------------
  const oak = surface('oak');
  const stand = merged([
    ...[[-0.82, -0.5, 0.74], [0.82, -0.5, 0.74], [-0.82, 0.46, 0.37], [0.82, 0.46, 0.37]].map(([x, z, h]) => bx(x - 0.035, x + 0.035, 0, h, z - 0.035, z + 0.035)),
    bx(-0.82, 0.82, 0.12, 0.17, -0.52, -0.48), bx(-0.82, 0.82, 0.1, 0.15, 0.44, 0.48),
  ], oak, 'stand');
  stage.scene.add(stand);

  // ---------------- the book ----------------
  const book = new THREE.Group(); book.name = 'book';
  book.position.set(0, H, 0); book.rotation.x = TILT;
  stage.scene.add(book);
  book.add(merged([bx(-1.0, 1.0, -0.09, -0.06, -0.62, 0.62)], oak, 'stand-top'));
  // a lip along the front of the stand's top holds the book
  book.add(merged([bx(-0.9, 0.9, -0.09, 0.02, 0.62, 0.67)], oak, 'stand-lip'));
  const halves = {};
  const teal = surface('teal');
  const pageMat = wash(0xfbf6ea, { mottle: 0.3, scale: 0.7, gaps: 0.15, settle: 0 });
  for (const side of [-1, 1]) {
    const h = new THREE.Group(); h.rotation.z = side * V; book.add(h);
    const x0 = side < 0 ? -PW - 0.04 : 0, x1 = side < 0 ? 0 : PW + 0.04;
    h.add(merged([bx(x0, x1, -0.06, -0.03, -PD / 2 - 0.04, PD / 2 + 0.04)], teal, 'cover'));
    put(h, msh(new THREE.BoxGeometry(PW, TOP + 0.03, PD), pageMat, 'pages'), side * PW / 2, (TOP - 0.03) / 2, 0);
    halves[side] = h;
  }
  book.add(merged([cyl(0.045, 0.045, PD + 0.08, 0, -0.065, 0, 0x2f6d72, 1, 16, [0, Math.PI / 2, 0])], teal, 'spine'));   // under the pages: only its round ends show

  // the printed lines: one texture pair per spread, swapped when the page turns
  const texes = {};
  for (const g of ['rest', ...GROUPS]) texes[g] = [pageTex(g === 'rest' ? 0x037887 : COLOR[g], true), pageTex(null, false)];
  // decal() prepares only the texture it is made with (premultiplied, no colour space); the swapped-in ones match it
  for (const pair of Object.values(texes)) for (const t of pair) { t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; }
  const print = {};
  for (const side of [-1, 1]) {
    const d = decal(texes.rest[side < 0 ? 0 : 1], PW - 0.08, PD - 0.08);
    d.rotation.x = -Math.PI / 2; d.position.set(side * PW / 2, TOP + 0.001, 0);
    halves[side].add(d); print[side] = d;
  }
  const setSpread = (g) => { print[-1].material.uniforms.uMap.value = texes[g][0]; print[1].material.uniforms.uMap.value = texes[g][1]; };

  // the index tabs: one per group on the right page's fore-edge, the group's colour
  const tabs = {};
  GROUPS.forEach((g, i) => {
    const t = merged([bx(0, 0.07, -0.006, 0.006, -0.05, 0.05, COLOR[g])], VC({ mottle: 0.4 }), `tab-${g}`);
    t.position.set(PW - 0.02, TOP - 0.012, -PD / 2 + 0.16 + i * 0.14);
    t.userData.base = t.position.clone();
    halves[1].add(t); tabs[g] = t;
  });
  // ?next=1: an amber flag on the tab of a group with a post under 30 days old (js/ui-blog-next.js sends dr:news)
  const flags = {};
  for (const g of GROUPS) {
    const f = merged([
      cyl(0.006, 0.006, 0.2, 0.06, 0.1, 0, 0xf3efe6, 1, 8),
      card([[0, 0], [0.15, 0.045], [0, 0.09]], 0xffbb2f, 0.066, 0.105, 0, 0.006),
    ], VC({ mottle: 0.3 }), `flag-${g}`);
    f.visible = false; tabs[g].add(f); flags[g] = f;
  }
  const setNews = (list) => { for (const g of GROUPS) flags[g].visible = list.includes(g); stage.shadowsDirty(); stage.invalidate(); };
  const setTab = (g, v) => { const t = tabs[g]; if (!t) return; t.position.set(t.userData.base.x + 0.05 * v, t.userData.base.y + 0.04 * v, t.userData.base.z); t.rotation.z = -0.5 * v; };

  // the turning leaf: a single page hinged on the spine, shown only while it turns
  const leaf = new THREE.Group(); leaf.position.set(0, TOP, 0); leaf.visible = false; book.add(leaf);
  put(leaf, msh(new THREE.BoxGeometry(PW - 0.02, 0.006, PD - 0.02), pageMat, 'leaf'), PW / 2, 0.003, 0);

  // the pop-ups, each in a hinge group on the gutter (rotation.x lays it back flat onto the spread)
  const pops = {};
  for (const g of ['rest', ...GROUPS]) {
    const hinge = new THREE.Group(); hinge.name = `pop-${g}`; hinge.position.set(0, TOP + 0.002, -0.08);
    POP[g](hinge);
    book.add(hinge); pops[g] = hinge;
  }
  const people3 = miniMod ? miniMod.addMinis(stage, people, { seconds: 5 }) : { wake() {} };
  const setPop = (g, v) => {
    const p = pops[g]; if (!p) return;
    p.visible = v > 0.001;
    p.rotation.x = -1.45 * (1 - v);
    p.scale.set(1, 0.15 + 0.85 * v, 1);
    setWash(p, clamp01((v - 0.55) / 0.45));
    p.userData.v = v;
  };

  // one seed for every wash, with the whole model at rest (DESIGN-SPEC 2.4)
  for (const p of Object.values(pops)) p.visible = true;
  for (const f of Object.values(flags)) f.visible = true;
  seedWash(stage.scene);
  setNews((section.dataset.newGroups || '').split(' ').filter(Boolean));
  for (const g of Object.keys(pops)) setPop(g, g === 'rest' ? 1 : 0);
  for (const g of GROUPS) setTab(g, 0);

  // ---------------- camera (fit windows in metres at the target) ----------------
  const rig = new CameraRig(stage);
  const at = (y, z) => { book.updateMatrixWorld(true); return book.localToWorld(new THREE.Vector3(0, y, z)).toArray(); };
  const POSE = {
    rest: { y: 0.18, z: 0.0, yaw: -10, pitch: 22, phone: [2.75, 1.95], desk: [5.7, 3.15], ax: 0.52 },   // desktop: the book and its pop-up clear the hero text at 1024-1440 (Sky check 2026-11-29)
    group: { y: 0.28, z: -0.08, yaw: -8, pitch: 19, phone: [1.75, 1.3], desk: [3.0, 1.75] },
  };
  const poseFor = (name) => {
    const P = name === 'rest' ? POSE.rest : POSE.group, phone = DR.phone();
    const fov = phone ? 30 : 24, fit = phone ? P.phone : P.desk;
    const ppm = Math.min(stage.width / fit[0], stage.height / fit[1]);
    return { target: at(P.y, P.z), yaw: P.yaw, pitch: P.pitch, fov, anchor: phone ? [0, -0.04] : [P.ax ?? 0.32, -0.04], dist: stage.height / (2 * ppm * Math.tan((fov * Math.PI) / 360)) };
  };
  let cur = null;
  stage.onResize = () => {
    if (DR.phone()) stage.look.deckle.set(8, 14, 8, 8); else stage.look.deckle.set(0, 20, 20, 16);
    world.fit(rig.restCamera(poseFor('rest')), { pivot: new THREE.Vector3(0, 0, 0) });
    rig.set(poseFor(cur || window.__dr.beat || 'rest'), true);
  };
  stage.resize();

  // ---------------- tweens on the stage loop ----------------
  let tweens = [], settle = null, clock = 0;
  const tw = (t0, dur, fn, curve = ease.inOut) => { tweens.push({ t0: clock + t0, dur, fn, curve }); };
  stage.onFrame((dt) => {
    clock += dt;
    if (!tweens.length) return false;
    tweens = tweens.filter((t) => { if (clock < t.t0) return true; const k = clamp01((clock - t.t0) / t.dur); t.fn(t.curve(k), k); return k < 1; });
    stage.shadowsDirty();
    if (!tweens.length && settle) { const s = settle; settle = null; s(); }
    return true;
  });
  const flush = () => { const list = tweens; tweens = []; for (const t of list) t.fn(1, 1); if (settle) { const s = settle; settle = null; s(); } };
  const run = () => new Promise((res) => { settle = res; if (!tweens.length) { settle = null; res(); } stage.invalidate(); });

  // ---------------- show a beat ----------------
  function show(name, snap) {
    if (!pops[name]) return Promise.resolve();
    flush();
    const prev = cur;
    cur = name;
    const animate = motion && !snap && prev !== null && prev !== name;
    rig.set(poseFor(name), !animate);
    if (!animate) {
      for (const g of Object.keys(pops)) setPop(g, g === name ? 1 : 0);
      for (const g of GROUPS) setTab(g, g === name ? 1 : 0);
      leaf.visible = false; setSpread(name);
      stage.shadowsDirty(); stage.invalidate();
      return Promise.resolve();
    }
    // the old pop-up folds flat, the page turns (forward to the left, back to the right), the new one rises in ink and takes paint
    const fwd = ORDER[name] > ORDER[prev];
    const from = pops[prev].userData.v ?? 1;
    tw(0, 0.4, (x) => setPop(prev, from * (1 - x)));
    tw(0.2, 0.75, (x) => {
      leaf.visible = x < 1;
      leaf.rotation.z = fwd ? lerp(V, Math.PI - V, x) : lerp(Math.PI - V, V, x);
      if (x >= 0.5 && leaf.userData.at !== name) { leaf.userData.at = name; setSpread(name); }
    });
    tw(0, 0.45, (x) => { if (tabs[prev]) setTab(prev, 1 - x); });
    tw(0.75, 0.45, (x) => setTab(name, x), ease.out);
    tw(0.8, 0.9, (x) => setPop(name, x), ease.out);
    if (people.length) setTimeout(() => people3.wake(5), 1700);
    leaf.userData.at = null;
    return run();
  }

  // the opener: the book drawn in ink, then painted (motion on, not on the low tier)
  const statics = [stand, book];
  world.ready.then(() => {
    if (!motion || (cur && cur !== 'rest')) return;
    for (const o of statics) setWash(o, 0);
    for (const g of GROUPS) setPop(g, 0);
    stage.invalidate();
    tw(0.4, 1.2, (x) => { for (const o of statics) setWash(o, x); for (const g of GROUPS) setPop(g, 0); setPop(cur || 'rest', 1); setWash(pops[cur || 'rest'], x); }, ease.out);
    stage.invalidate();
  });

  // a slow phone that has dropped everything it can gets the stills (DESIGN-SPEC 2.3)
  stage.onFrame(() => { if (stage.degraded === 2 && stage.slowFrames > 45) { DR.useStills(stageEl); stage.dispose(); } return false; });

  Object.assign(window.__dr, { stage, world, rig, standins, ready: world.ready, book, pops, tabs, flags });
  section.addEventListener('dr:news', (e) => setNews(e.detail.groups || []));
  section.addEventListener('dr:beat', (e) => e.detail.wait(show(e.detail.name, e.detail.snap)));
  show(window.__dr.beat, true);
  return stage;
});
