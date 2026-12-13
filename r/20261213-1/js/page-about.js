// js/page-about.js: the About page's 3D (2026-11-29). Loaded only by DR.scene; js/ui-about.js owns the HTML state and
// dispatches dr:beat. The model: DuetRight's office as a life-size open dollhouse on its lot in West Seattle, the city
// across the water behind it. Its front is two halves hinged at the corners; they swing open on the team inside.
//   rest   the office from the street, closed: dark board-and-batten, the sign over the window, the van in the drive,
//          Chopper on patrol at the front path
//   story  the front swings open on the two founders at the table (Angelo with a folder, Stan with his tablet)
//   team   the camera comes in; the rest of the team is there: Austin, Mariia, three crew (the unnamed figure stands
//          in for Vladimir, Serhii and Marina) and Dante on his bed
//   where  the camera rises over the street and the van drives out toward the city
//   how    the front closes, the porch light comes on, the door opens and Angelo waves from the steps
// Figures are prototype stand-ins (minis.js) until each person OKs their own likeness.
import { THREE, ease, motionOK, canvasTex } from './kit.js?v=5ce0975c';
import { NprStage, CameraRig, bootNpr, lookAround } from './npr-stage.js?v=a181e268';
import { wash, surface, glass, setWash, seedWash, decal, U, watercolorize } from './npr.js?v=3e922e6c';
import { pnwWorld, mergeParts, T } from './world.js?v=5619d29e';
import { cedarPlanter, waterproofSample, trackCraft } from './craft-props.js?v=0eb14605';

const miniMod = await import('./minis.js?v=754e810c').catch((e) => (console.warn('[dr] minis missing', e), null));
const homeMod = await import('./home-base.js?v=95baacd4').catch((e) => (console.warn('[dr] van missing', e), null));

const section = document.querySelector('[data-v2-story]');
const stageEl = section.querySelector('.stage');
const canvas = stageEl.querySelector('canvas');
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ORDER = { rest: 0, story: 1, team: 2, where: 3, how: 4 };

// the office (metres): 6.1 wide, 4.6 deep, the floor on a short foundation, 2.8 m walls, a gable roof
const W = 3.05, D = 2.3, F = 0.55, WH = 2.8, RISE = 1.45, FIG = 1.7;
const DARK = 0x3b3d40, BATTEN = 0x2f3134, WALL_IN = 0xeee7da, TRIM = 0xf3f0e4, FLOOR = 0xc4a27a, TEAL = 0x037887;
const OPEN = 1.75;              // how far each half of the front swings (100 degrees)

const bx = (x0, x1, y0, y1, z0, z1, color = 0xffffff, id) => ({ geo: new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), matrix: T((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), color, id });
const cyl = (rt, rb, h, x, y, z, color, id, seg = 18, rot = [0, 0, 0]) => ({ geo: new THREE.CylinderGeometry(rt, rb, h, seg), matrix: T(x, y, z, rot[0], rot[1], rot[2]), color, id });
const msh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name || ''; m.castShadow = true; m.receiveShadow = true; return m; };
const put = (parent, m, x, y, z) => { m.position.set(x, y, z); parent.add(m); return m; };
const merged = (parts, mat, name) => msh(mergeParts(parts.map((p, i) => ({ ...p, id: p.id ?? i + 1 }))), mat, name);
const VC = (o = {}) => wash(0xffffff, { vertexColors: true, partId: true, mottle: 0.6, scale: 1.4, gaps: 0.35, ...o });
const card = (pts, color, x = 0, y = 0, z = 0, d = 0.012) => {
  const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
  return { geo: g, matrix: T(x, y, z), color };
};

// the real logo (assets/logo-white.svg) on a transparent canvas, for the sign over the window
function logoTex(onLoad) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 270;
  const tex = new THREE.CanvasTexture(c);
  tex.premultiplyAlpha = true; tex.colorSpace = THREE.NoColorSpace;
  const img = new Image();
  img.crossOrigin = 'anonymous';   // go-live: assets from another origin (see home-base.js)
  img.onload = () => {
    const g = c.getContext('2d'); const s = Math.min(1024 / 228, 270 / 60) * 0.92;
    g.drawImage(img, (1024 - 228 * s) / 2, (270 - 60 * s) / 2, 228 * s, 60 * s);
    tex.needsUpdate = true; onLoad && onLoad();
  };
  img.src = new URL('../assets/logo-white.svg?v=7ca3d0fe', import.meta.url).href;
  return tex;
}

// one half of the front: the outside in dark board-and-batten, the inside painted, hinged at its outer corner.
// side -1 = the left half (the door), +1 = the right half (the window and the sign). Built from the hinge, inward.
function frontHalf(side, ink) {
  const g = new THREE.Group(); g.name = `front-${side < 0 ? 'left' : 'right'}`;
  const X = (a, b) => side < 0 ? [a, b] : [-b, -a];               // local x from the hinge, mirrored for the right half
  const parts = [];
  const slab = (a, b, y0, y1) => {
    const [x0, x1] = X(a, b);
    parts.push(bx(x0, x1, y0, y1, -0.12, -0.02, WALL_IN, 2));     // the inside face
    parts.push(bx(x0, x1, y0, y1, -0.02, 0, DARK, 3));            // the outside skin
    for (let x = Math.ceil(a / 0.4) * 0.4 + 0.2; x < b - 0.05; x += 0.4) {
      const [bx0, bx1] = X(x - 0.03, x + 0.03); parts.push(bx(bx0, bx1, y0, y1, 0, 0.025, BATTEN, 4));
    }
  };
  if (side < 0) {
    // the door's opening is 1.15 to 2.15 from the left corner, 2.1 high
    slab(0, 1.15, 0, WH); slab(1.15, 2.15, 2.1, WH); slab(2.15, W, 0, WH);
    parts.push(bx(1.08, 1.15, 0, 2.17, -0.13, 0.04, TRIM, 5), bx(2.15, 2.22, 0, 2.17, -0.13, 0.04, TRIM, 5), bx(1.08, 2.22, 2.1, 2.17, -0.13, 0.04, TRIM, 5));
    parts.push(bx(2.4, 2.56, 1.85, 2.08, 0.0, 0.09, 0x2c2b2e, 6));    // the porch lamp's housing, right of the door
  } else {
    // the window is 0.45 to 2.45 from the right corner, 0.9 to 2.2 up
    slab(0, 0.45, 0, WH); slab(0.45, 2.45, 0, 0.9); slab(0.45, 2.45, 2.2, WH); slab(2.45, W, 0, WH);
    const [a, b] = X(0.38, 2.52);
    parts.push(bx(a, b, 0.83, 0.9, -0.13, 0.06, TRIM, 5), bx(a, b, 2.2, 2.27, -0.13, 0.04, TRIM, 5));
    const [c0, c1] = X(0.38, 0.45), [d0, d1] = X(2.45, 2.52), [m0, m1] = X(1.42, 1.48);
    parts.push(bx(c0, c1, 0.83, 2.27, -0.13, 0.04, TRIM, 5), bx(d0, d1, 0.83, 2.27, -0.13, 0.04, TRIM, 5), bx(m0, m1, 0.9, 2.2, -0.08, -0.02, TRIM, 5));
    parts.push(bx(a, b, 0.0, 0.05, 0.0, 0.05, TRIM, 5));
  }
  g.add(merged(parts, VC({ mottle: 0.7, scale: 0.9 }), `front-${side}`));
  if (side > 0) {
    const pane = msh(new THREE.BoxGeometry(1.98, 1.28, 0.01), glass(), 'window'); pane.castShadow = false;
    put(g, pane, -1.45, 1.55, -0.05);
    const sign = decal(logoTex(() => ink()), 1.85, 0.49);
    put(g, sign, -1.45, 2.5, 0.03);
  }
  return g;
}

// ---------------------------------------------------------------------------------------------------------
bootNpr(canvas, async () => {
  const stage = new NprStage(canvas, { near: 0.1, far: 400 });
  trackCraft(stage);
  const motion = () => motionOK() && stage.tier !== 'low';
  const standins = [miniMod ? null : 'minis', homeMod ? null : 'van'].filter(Boolean);
  const ink = () => { stage.invalidate(); };

  // the world: Elliott Bay and the city from West Seattle (one opaque layer)
  const CITY = [{ name: 'city', art: 'wc-alki-skyline.jpg', depth: 260, gain: 0.13, slip: 0.25, zoom: 0.3, full: true,
    key: false, feather: [0.02, 0.03, 0.02, 0.12], grow: 1.2, order: -50, groundV: 0.9, mistV: [0.8, 0.72] }];
  const firList = [[-4.5, -7.6, 11.5], [-0.5, -8.2, 12.5], [3.5, -7.8, 10.5], [7.5, -6.4, 9.5], [11, -3.2, 8]]
    .map(([x, z, h], i) => ({ x, z, h, rot: i * 2.4, wide: 0.92 + (i % 3) * 0.04, lean: ((i % 5) - 2) * 0.006 }));
  const world = pnwWorld(stage, { layers: CITY, frame: { horizonV: 0.56, focusU: 0.7 }, plants: false, firs: firList,
    footprint: { x: 1.5, z: 2.5, rx: 9.5, rz: 8.5 }, ground: { color: 0xa9ab84 }, tufts: { count: 90, ring: 30, radius: 14 } });
  world.ready.then(() => stageEl.classList.add('is-live'));
  stage.setSun({ dir: [0.5, 0.78, 0.55], radius: 12, center: [1.5, 1.5, 1.5] });
  U.uSkyTint.value.set(1.0, 0.98, 0.93);
  U.uGroundTint.value.set(1.0, 0.96, 0.88);

  // ---------------- the lot: drive, path, sidewalk, street, a low hedge ----------------
  const lot = merged([
    bx(4.2, 6.7, 0, 0.02, -2.6, 7.2, 0xb9b2a6, 1),                    // the gravel drive
    bx(-1.95, -0.85, 0, 0.021, 3.2, 7.2, 0xd6cfbf, 2),                 // the path from the steps
    bx(-14, 22, 0, 0.022, 7.2, 8.3, 0xd3ccbd, 3),                      // the sidewalk
    bx(-14, 22, 0, 0.012, 8.3, 13.5, 0x6f6c69, 4),                     // the street
    ...[-12, -8, -4, 0, 4, 8, 12, 16, 20].map((x) => bx(x, x + 2, 0.012, 0.016, 10.85, 10.95, 0xf1e7c8, 5)),
    bx(-6.5, -2.2, 0, 0.55, 6.3, 6.9, 0x5f7a4f, 6), bx(-0.6, 3.9, 0, 0.5, 6.3, 6.9, 0x627d52, 6),
  ], VC({ mottle: 0.9, scale: 0.6, gaps: 0.5 }), 'lot');
  lot.castShadow = false;
  stage.scene.add(lot);

  // ---------------- the office ----------------
  const office = new THREE.Group(); office.name = 'office'; stage.scene.add(office);
  office.add(merged([
    bx(-W - 0.05, W + 0.05, 0, F, -D - 0.05, D + 0.05, 0x9a958c, 1),                  // the foundation
    bx(-W + 0.12, W - 0.12, F - 0.03, F, -D + 0.12, D - 0.02, FLOOR, 2),               // the floor
    bx(-W, W, F, F + WH, -D, -D + 0.12, DARK, 3), bx(-W + 0.12, W - 0.12, F, F + WH, -D + 0.12, -D + 0.14, WALL_IN, 4),
    bx(-W, -W + 0.12, F, F + WH, -D, D, DARK, 3), bx(-W + 0.12, -W + 0.14, F, F + WH, -D + 0.12, D, WALL_IN, 4),
    bx(W - 0.12, W, F, F + WH, -D, D, DARK, 3), bx(W - 0.14, W - 0.12, F, F + WH, -D + 0.12, D, WALL_IN, 4),
    ...Array.from({ length: 12 }, (_, i) => bx(W, W + 0.025, F, F + WH, -D + 0.2 + i * 0.4 - 0.03, -D + 0.2 + i * 0.4 + 0.03, BATTEN, 5)),
    card([[-W - 0.05, 0], [W + 0.05, 0], [0, RISE]], DARK, 0, F + WH, D - 0.06, 0.12),  // the front gable (fixed)
    card([[-W - 0.05, 0], [W + 0.05, 0], [0, RISE]], DARK, 0, F + WH, -D + 0.06, 0.12),
    bx(-W - 0.1, W + 0.1, F + WH - 0.1, F + WH, D - 0.12, D + 0.04, TRIM, 6),          // the beam over the opening
    ...[0, 1, 2].map((i) => bx(-2.05, -0.45, 0, F - i * 0.18, D + 0.04 + i * 0.3, D + 0.34 + i * 0.3, 0xa77f4f, 7)),   // three steps
  ], VC({ mottle: 0.7, scale: 0.9 }), 'office-shell'));
  // Below the swinging front, on the ground beside the path.
  put(office, cedarPlanter(), 0.18, 0, D + 0.59);

  // the roof: two slabs off the ridge; it casts no shadow, so the inside stays lit like a dollhouse
  const roofMat = surface('roof', { color: 0x55585c });
  const slope = Math.atan2(RISE + 0.25, D + 0.45), len = Math.hypot(RISE + 0.25, D + 0.45);
  for (const s of [-1, 1]) {
    const r = msh(new THREE.BoxGeometry(2 * W + 0.6, 0.12, len), roofMat, 'roof');
    r.castShadow = false;
    r.position.set(0, F + WH + RISE - (RISE + 0.25) / 2 + 0.02, s * (D + 0.45) / 2);
    r.rotation.x = s * slope;
    office.add(r);
  }
  // inside: the big table with plans and samples, a desk, a shelf of tile boards, the map on the back wall, Dante's bed
  office.add(merged([
    bx(-1.75, 0.35, F + 0.72, F + 0.77, -0.75, 0.3, 0xb48a52, 1),
    ...[[-1.68, -0.68], [0.28, -0.68], [-1.68, 0.23], [0.28, 0.23]].map(([x, z]) => bx(x - 0.035, x + 0.035, F, F + 0.72, z - 0.035, z + 0.035, 0x8a6a4a, 2)),
    bx(-1.45, -0.35, F + 0.77, F + 0.775, -0.6, 0.1, 0xf6f3ec, 3), bx(-1.3, -0.5, F + 0.776, F + 0.78, -0.45, -0.38, 0x5f9aa0, 4), bx(-1.3, -0.7, F + 0.776, F + 0.78, -0.2, -0.15, 0x5f9aa0, 4),
    bx(-0.2, 0.05, F + 0.77, F + 0.8, -0.5, -0.25, 0xb9ad96, 5), bx(-0.15, 0.1, F + 0.77, F + 0.79, -0.15, 0.1, 0x8fae9a, 5),
    bx(1.05, 2.75, F + 0.72, F + 0.76, -2.1, -1.4, 0xf3efe6, 6), bx(1.1, 1.16, F, F + 0.72, -2.05, -1.45, 0xd8d2c6, 6), bx(2.64, 2.7, F, F + 0.72, -2.05, -1.45, 0xd8d2c6, 6),
    bx(1.6, 2.2, F + 0.82, F + 1.18, -2.02, -1.98, 0x2c2b2e, 7), bx(1.86, 1.94, F + 0.76, F + 0.84, -2.02, -1.96, 0x2c2b2e, 7),
    bx(-2.9, -2.6, F, F + 1.9, -0.9, 0.9, 0xa77f4f, 8),
    ...[0.45, 0.95, 1.45].flatMap((y, r) => [-0.7, -0.25, 0.2, 0.62].map((z, c) => bx(-2.6, -2.56, F + y, F + y + 0.36, z - 0.18, z + 0.18, [0xeef1ee, 0xa9c6c9, 0xd9d2c2, 0x8fae9a, 0xc9bcae, 0xb9ad96][(r * 4 + c) % 6], 9))),
    cyl(0.42, 0.45, 0.14, 2.15, F + 0.07, 0.75, 0xa8322c, 10, 24), cyl(0.36, 0.36, 0.02, 2.15, F + 0.15, 0.75, 0xe9dfcf, 11, 24),
    cyl(0.16, 0.12, 0.34, 2.65, F + 0.17, -0.5, 0xb36b3a, 12, 14),
    bx(-0.88, 0.08, F + 0.97, F + 2.33, -D + 0.14, -D + 0.18, 0x8a6a4a, 13),          // the map's frame
  ], VC(), 'office-inside'));
  put(office, waterproofSample(), -1.48, F + 0.775, -0.51).rotation.y = 0.32;
  // the map of West Seattle on the back wall: a 400 px copy of the painting, plenty for a board this small
  const mapTex = new THREE.TextureLoader().load(new URL('../assets/img/wc-map-wseattle-400.jpg?v=f92d2efb', import.meta.url).href, ink);
  mapTex.colorSpace = THREE.SRGBColorSpace;
  const mapBoard = msh(new THREE.PlaneGeometry(0.83, 1.24), wash(0xffffff, { map: mapTex, mottle: 0.3, gaps: 0.1, scale: 1.2 }), 'wall-map');
  mapBoard.castShadow = false;
  put(office, mapBoard, -0.4, F + 1.65, -D + 0.19);

  // the two halves of the front, hinged at the corners
  const halves = { l: frontHalf(-1, ink), r: frontHalf(1, ink) };
  halves.l.position.set(-W, F, D); halves.r.position.set(W, F, D);
  office.add(halves.l, halves.r);
  // the front door in the left half (hinged on its left jamb) and the porch light
  const door = new THREE.Group(); door.position.set(1.15, 0, -0.06); halves.l.add(door);
  door.add(merged([bx(0, 1.0, 0, 2.1, -0.03, 0.03, TEAL, 1), bx(0.82, 0.88, 1.0, 1.08, 0.03, 0.06, 0xc49c4a, 2), bx(0.15, 0.85, 1.35, 1.85, 0.03, 0.035, 0x0f5a60, 3)], VC({ mottle: 0.8 }), 'door'));
  const lampOff = msh(new THREE.BoxGeometry(0.1, 0.14, 0.06), surface('trim', { color: 0xe9e2cf }), 'lamp-off');
  const lampOn = msh(new THREE.BoxGeometry(0.1, 0.14, 0.06), surface('lamp'), 'lamp-on');
  for (const l of [lampOff, lampOn]) { l.castShadow = false; put(halves.l, l, 2.48, 1.93, 0.1); }
  const setFront = (v) => { halves.l.rotation.y = -OPEN * v; halves.r.rotation.y = OPEN * v; };
  const setDoor = (v) => { door.rotation.y = -1.25 * v; lampOn.visible = v > 0.5; lampOff.visible = !lampOn.visible; };

  // ---------------- the van ----------------
  let van = null;
  if (homeMod) {
    van = homeMod.buildVan(ink);
    watercolorize(van);
    van.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    stage.scene.add(van);
  }
  // the drive out: forward down the drive, a right turn onto the street, away toward the city's side of the picture
  const PARK = [5.45, 0.9], TURN = [5.45, 7.9], R = 2.4;
  const vanAt = (v) => {
    const L1 = TURN[1] - PARK[1], L2 = (Math.PI / 2) * R, L3 = 8, s = clamp01(v) * (L1 + L2 + L3);
    if (s <= L1) return { x: PARK[0], z: PARK[1] + s, ry: -Math.PI / 2 };
    if (s <= L1 + L2) { const a = (s - L1) / R; return { x: PARK[0] + R - R * Math.cos(a), z: TURN[1] + R * Math.sin(a), ry: -Math.PI / 2 + a }; }
    return { x: PARK[0] + R + (s - L1 - L2), z: TURN[1] + R, ry: 0 };
  };
  const setVan = (v) => { if (!van) return; const p = vanAt(v); van.position.set(p.x, 0, p.z); van.rotation.y = p.ry; van.userData.v = v; };

  // ---------------- the team ----------------
  const people = [], figs = {};
  const fig = (key, who, pose, x, y, z, ry, o = {}) => {
    if (!miniMod) return null;
    const m = who === 'chopper' || who === 'dante' ? miniMod.makeDog(who, { pose: pose, idle: false }) : miniMod.makeMini(who, { pose, height: FIG, ...o });
    if (who === 'chopper' || who === 'dante') m.scale.setScalar(o.scale ?? 0.95);
    const hold = new THREE.Group(); hold.name = `fig-${key}`;
    hold.position.set(x, y, z); m.rotation.y = ry; hold.add(m);
    stage.scene.add(hold); figs[key] = hold;
    if (who !== 'chopper' && who !== 'dante') people.push(m);
    return hold;
  };
  fig('angelo', 'angelo', 'hold-folder', -1.45, F, 0.75, 0.35);
  fig('stan', 'stan', 'hold-tablet', 0.7, F, 0.55, -0.55);
  fig('austin', 'austin', 'hold-phone', 1.55, F, -1.0, -0.25);
  fig('mariia', 'mariia', 'hold-camera', 2.35, F, 1.45, -0.9);
  fig('crew1', 'crew', 'kneel', -2.15, F, 0.2, -1.35);
  fig('crew2', 'crew', 'stand', -1.05, F, -1.45, 0.15);
  fig('crew3', 'crew', 'stand', 0.25, F, -1.55, -0.2, { prop: 'tape' });
  fig('dante', 'dante', 'sit', 2.15, F + 0.16, 0.75, -0.6, { scale: 0.95 });
  fig('chopper', 'chopper', 'sit', 0.15, 0, 4.3, 0.15, { scale: 1.0 });
  fig('host', 'angelo', 'wave', -0.82, F, D + 0.22, 0.2);              // "how": on the top step, clear of the door's swing
  const people3 = miniMod ? miniMod.addMinis(stage, people, { seconds: 5 }) : { wake() {} };
  const INSIDE = ['angelo', 'stan', 'austin', 'mariia', 'crew1', 'crew2', 'crew3', 'dante'];
  const WHO = {
    rest: ['chopper'],
    story: ['angelo', 'stan', 'chopper'],
    team: [...INSIDE, 'chopper'],
    where: [...INSIDE, 'chopper'],
    how: INSIDE.filter((k) => k !== 'angelo').concat(['host', 'chopper']),
  };
  // a figure appears like the blog's pop-ups: it rises from flat, in ink first, then takes paint
  const setFig = (k, v) => {
    const f = figs[k]; if (!f) return;
    f.visible = v > 0.001;
    f.scale.set(1, 0.12 + 0.88 * v, 1);
    setWash(f, clamp01((v - 0.45) / 0.55));
    f.userData.v = v;
  };

  // one seed for every wash, with the whole model showing (DESIGN-SPEC 2.4)
  for (const f of Object.values(figs)) f.visible = true;
  lampOn.visible = lampOff.visible = true;
  seedWash(stage.scene);
  const STATE = {
    rest: { front: 0, door: 0, van: 0 }, story: { front: 1, door: 0, van: 0 }, team: { front: 1, door: 0, van: 0 },
    where: { front: 1, door: 0, van: 1 }, how: { front: 0, door: 1, van: 0 },
  };
  const snapTo = (name) => {
    const S = STATE[name];
    setFront(S.front); setDoor(S.door); setVan(S.van);
    for (const k of Object.keys(figs)) setFig(k, WHO[name].includes(k) ? 1 : 0);
  };
  snapTo('rest');

  // ---------------- camera (fit windows in metres at the target) ----------------
  const rig = new CameraRig(stage);
  const POSE = {
    rest:  { t: [1.6, 2.0, 1.8], yaw: 22, pitch: 13, phone: [15.5, 11.5], desk: [25, 13.5], ax: 0.56 },
    story: { t: [-0.2, F + 1.3, 0.9], yaw: 12, pitch: 11, phone: [8.8, 6.6], desk: [12.6, 6.9], ax: 0.58 },
    team:  { t: [0.15, F + 1.1, 0.2], yaw: 6, pitch: 14, phone: [7.4, 5.6], desk: [11.4, 6.3], ax: 0.5 },
    where: { t: [9.5, 1.0, 6.0], yaw: 30, pitch: 27, phone: [28, 21], desk: [34, 18.8], ax: 0.46 },
    how:   { t: [-0.2, 2.3, 3.0], yaw: -14, pitch: 8, phone: [8.6, 6.4], desk: [12.6, 6.9], ax: 0.5 },
  };
  const poseFor = (name) => {
    const P = POSE[name] || POSE.rest, phone = DR.phone();
    const fov = phone ? 30 : 24, fit = phone ? P.phone : P.desk;
    const ppm = Math.min(stage.width / fit[0], stage.height / fit[1]);
    return { target: P.t, yaw: P.yaw, pitch: P.pitch, fov, anchor: phone ? [0, -0.02] : [P.ax ?? 0.3, -0.03], dist: stage.height / (2 * ppm * Math.tan((fov * Math.PI) / 360)) };
  };
  let cur = null;
  stage.onResize = () => {
    if (DR.phone()) stage.look.deckle.set(8, 14, 8, 8); else stage.look.deckle.set(0, 20, 20, 16);
    world.fit(rig.restCamera(poseFor('rest')), { pivot: new THREE.Vector3(1.5, 0, 2.5) });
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
    if (!STATE[name]) return Promise.resolve();
    flush();
    const prev = cur;
    cur = name;
    const animate = motion() && !snap && prev !== null && prev !== name;
    rig.set(poseFor(name), !animate);
    if (!animate) { snapTo(name); stage.shadowsDirty(); stage.invalidate(); return Promise.resolve(); }
    const A = STATE[prev], B = STATE[name];
    const fwd = ORDER[name] > ORDER[prev];
    // the front swings first when it opens, last when it closes; the van drives while the camera moves
    const frontAt = B.front > A.front ? 0 : 0.5;
    if (A.front !== B.front) { const f0 = A.front; tw(frontAt, 1.1, (x) => setFront(lerp(f0, B.front, x))); }
    if (A.door !== B.door) { const d0 = A.door; tw(B.door ? 1.6 : 0, 0.6, (x) => setDoor(lerp(d0, B.door, x)), ease.out); }
    if (A.van !== B.van) { const v0 = van ? van.userData.v ?? A.van : 0; tw(0.3, B.van ? 2.6 : 1.6, (x) => setVan(lerp(v0, B.van, x))); }
    // who leaves folds away at once; who arrives rises after the front is open, one after another
    const gone = Object.keys(figs).filter((k) => (figs[k].userData.v ?? 0) > 0 && !WHO[name].includes(k));
    const come = Object.keys(figs).filter((k) => (figs[k].userData.v ?? 0) < 1 && WHO[name].includes(k));
    for (const k of gone) { const v0 = figs[k].userData.v; tw(0, 0.35, (x) => setFig(k, v0 * (1 - x))); }
    const start = B.front > A.front ? 0.8 : (B.door > A.door ? 1.7 : 0.3);      // the host steps out once the front has closed
    come.forEach((k, i) => { const v0 = figs[k].userData.v ?? 0; tw(start + i * (fwd ? 0.14 : 0.06), 0.7, (x) => setFig(k, lerp(v0, 1, x)), ease.out); });
    if (people.length) setTimeout(() => people3.wake(5), 1600);
    return run();
  }

  // the opener: the office drawn in ink, then painted (motion on, not on the low tier)
  const statics = [lot, office].concat(van ? [van] : []);
  world.ready.then(() => {
    if (!motion() || (cur && cur !== 'rest')) return;
    for (const o of statics) setWash(o, 0);
    stage.invalidate();
    tw(0.4, 1.2, (x) => { for (const o of statics) setWash(o, x); }, ease.out);
    stage.invalidate();
  });

  // a slow phone that has dropped everything it can gets the stills (DESIGN-SPEC 2.3)
  // r/20261204-3 (feel-3D item 3): desktop mouse leans the view a few degrees toward the pointer (no drag here)
  lookAround(rig, section, { hover: true, drag: false });
  stage.onFrame(() => { if (stage.degraded === 2 && stage.slowFrames > 45) { DR.useStills(stageEl); stage.dispose(); } return false; });

  Object.assign(window.__dr, { stage, world, rig, standins, ready: world.ready, office, halves, door, van, figs });
  section.addEventListener('dr:beat', (e) => e.detail.wait(show(e.detail.name, e.detail.snap)));
  show(window.__dr.beat, true);
  return stage;
});
