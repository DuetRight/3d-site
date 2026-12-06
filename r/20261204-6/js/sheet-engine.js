// sheet-engine.js: the engine's own demo sheet for models.html (?m=engine).
// Variants: room · parts · homebase · paint-in · orbit · dolly · moves · checks. It is also the worked example of
// how to write a sheet: export default function (api) { api.variant(name, build) ... }.
import { THREE, M, rbox, mesh as kitMesh, clamp, lerp, canvasTex, loadTex } from './kit.js?v=8185848c';
import { U, wash, glass, decal, glowDecal, addHull, setWash, seedWash, watercolorize, surface, SURFACE, bathPick, hexV3 } from './npr.js?v=90439136';
import { mergeParts, T } from './world.js?v=17703942';
import {
  MAT, panel, panelWithHole, newVanity, toilet, rainHead, valveTrim, glassPanel, tileField, floorTiles,
  studWall, pipe, niche, freestandingTub, oldTub, plant,
} from './bath-parts.js?v=df4427e5';
import { buildHomeBase, buildVan } from './home-base.js?v=f6548017';

const rad = (d) => (d * Math.PI) / 180;
const strip = ({ color, ...rest }) => rest;
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// ---------------------------------------------------------------------------------------------
// The spike's test room: a room corner with a pony wall topped with glass, a floating vanity,
// a mirror and a sconce. Shower head on the left wall, valve by the entry, out of the spray.
// Every mesh gets userData.step (the order it is painted in, for the paint-in variant).
// ---------------------------------------------------------------------------------------------
function buildRoom() {
  const room = new THREE.Group();
  const S = {
    wall: surface('microcement'), floor: surface('floorTile'), rug: surface('teal'), wood: surface('oak'),
    stone: surface('stone'), dark: surface('black'), mirror: surface('mirror'), lamp: surface('lamp'),
    vase: surface('tealSmall'), glass: glass(),
  };
  let step = 0;
  const add = (geo, mat, x, y, z, o = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; if (o.ry) m.rotation.y = o.ry;
    m.castShadow = o.cast !== false; m.receiveShadow = o.receive !== false;
    m.userData.step = step;
    room.add(m);
    if (o.hull) addHull(m, 1.3);              // small closed parts: a silhouette line on the low tier
    return m;
  };
  const W = 2.9, D = 2.3, H = 2.4, t = 0.12, fy = 0.1;
  add(B(W, fy, D), S.floor, 0, fy / 2, 0);
  step = 1;
  add(B(W + t, H + fy, t), S.wall, -t / 2, (H + fy) / 2, -D / 2 - t / 2);            // back wall
  add(B(t, H + fy, D), S.wall, -W / 2 - t / 2, (H + fy) / 2, 0);                       // left wall
  // shower: 48 in pony wall topped with glass, open at the front
  step = 2;
  const ponyH = 1.22, ponyL = 1.3, ponyX = -W / 2 + 0.95 + t / 2, ponyZ = -D / 2 + ponyL / 2;
  add(B(t, ponyH, ponyL), S.wall, ponyX, fy + ponyH / 2, ponyZ);
  add(B(t + 0.03, 0.035, ponyL + 0.015), S.stone, ponyX, fy + ponyH + 0.0175, ponyZ);
  step = 3;
  add(B(0.012, 0.83, ponyL - 0.02), S.glass, ponyX, fy + ponyH + 0.035 + 0.415, ponyZ, { cast: false });
  // shower head on the left wall; the valve sits by the entry, out of the spray
  add(B(0.36, 0.024, 0.024), S.dark, -W / 2 + 0.18, fy + 2.05, -0.5, { hull: true });
  add(new THREE.CylinderGeometry(0.115, 0.115, 0.022, 20), S.dark, -W / 2 + 0.36, fy + 2.03, -0.5, { hull: true });
  add(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 16), S.dark, -W / 2 + 0.015, fy + 1.1, 0.02, { rz: Math.PI / 2, hull: true });
  add(B(0.03, 0.016, 0.09), S.dark, -W / 2 + 0.045, fy + 1.1, 0.02, { hull: true });
  // floating vanity on the back wall
  step = 4;
  const vx = 0.55, vw = 1.15, vd = 0.5, vy = fy + 0.42, vh = 0.42, vz = -D / 2 + vd / 2;
  add(B(vw, vh, vd), S.wood, vx, vy + vh / 2, vz);
  add(B(vw + 0.04, 0.045, vd + 0.03), S.stone, vx, vy + vh + 0.0225, vz + 0.005);
  for (const dy of [0.105, 0.315]) {
    add(B(vw - 0.04, 0.195, 0.02), S.wood, vx, vy + dy, vz + vd / 2 + 0.01);
    add(B(0.24, 0.014, 0.02), S.dark, vx, vy + dy + 0.045, vz + vd / 2 + 0.03, { hull: true });
  }
  step = 5;
  add(B(0.03, 0.03, 0.17), S.dark, vx, fy + 1.03, -D / 2 + 0.085, { hull: true });      // wall spout
  add(new THREE.CylinderGeometry(0.05, 0.035, 0.15, 14), S.vase, vx - 0.38, vy + vh + 0.045 + 0.075, vz - 0.02, { hull: true });
  // mirror and sconce
  add(B(0.62, 0.84, 0.03), S.dark, vx, fy + 1.62, -D / 2 + 0.015);
  add(B(0.565, 0.785, 0.012), S.mirror, vx, fy + 1.62, -D / 2 + 0.034, { cast: false });
  step = 6;
  add(B(0.07, 0.07, 0.03), S.dark, vx + 0.5, fy + 1.62, -D / 2 + 0.015);
  add(new THREE.CylinderGeometry(0.032, 0.032, 0.34, 12), S.lamp, vx + 0.5, fy + 1.62, -D / 2 + 0.07, { cast: false, hull: true });
  const glow = glowDecal(0xf2c476, 0.5, 0.8);
  glow.position.set(vx + 0.5, fy + 1.62, -D / 2 + 0.004);
  glow.userData.step = step;
  room.add(glow);
  step = 7;
  add(B(0.95, 0.014, 0.6), S.rug, vx, fy + 0.007, -0.1);
  // a stool and a folded towel built the v1 way (kit.js M() + rbox), then converted
  const stool = new THREE.Group();
  const oak = M(0xb48a52), teal = M(0x2f6d72);
  stool.add(kitMesh(rbox(0.36, 0.04, 0.28, 0.012), oak, 0, 0.42, 0));
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) stool.add(kitMesh(rbox(0.035, 0.42, 0.035, 0.008), oak, sx * 0.14, 0.21, sz * 0.1));
  stool.add(kitMesh(rbox(0.3, 0.05, 0.2, 0.02), teal, 0.01, 0.465, 0.01));
  stool.position.set(1.05, fy, 0.55); stool.rotation.y = 0.5;
  watercolorize(stool, (m0) => (m0 === oak ? { ...strip(SURFACE.oak), scale: 2.0 } : { ...strip(SURFACE.teal), scale: 3.0, gaps: 0.8 }));
  stool.traverse((o) => { if (o.isMesh) o.userData.step = 8; });
  room.add(stool);
  room.rotation.y = rad(-35);
  room.position.set(0.1, 0, 0);
  room.userData.steps = 9;
  return room;
}

// A small gabled house with a front porch: four draw calls (siding, roof, everything else, the lit window).
function buildHouse() {
  const g = new THREE.Group();
  const bw = 5.0, bd = 4.0, bh = 2.5, base = 0.35, pitch = 0.5, over = 0.38;
  const top = base + bh, rh = (bd / 2) * Math.tan(pitch);
  const gable = (sx) => {
    const x = (sx * bw) / 2, geo = new THREE.BufferGeometry();
    const A = [x, top, -bd / 2], Bv = [x, top, bd / 2], C = [x, top + rh, 0];
    geo.setAttribute('position', new THREE.Float32BufferAttribute(sx > 0 ? [...A, ...C, ...Bv] : [...A, ...Bv, ...C], 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute([sx, 0, 0, sx, 0, 0, sx, 0, 0], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(sx > 0 ? [0.2, 0.2, 0.5, 0.5, 0.8, 0.2] : [0.2, 0.2, 0.8, 0.2, 0.5, 0.5], 2));
    return geo;
  };
  const walls = new THREE.Mesh(mergeParts([
    { geo: B(bw, bh, bd), matrix: T(0, base + bh / 2, 0), id: 1 },
    { geo: gable(1), id: 1 }, { geo: gable(-1), id: 1 },
  ]), surface('siding', { id: 71, mist: true }));
  const slope = (bd / 2 + over) / Math.cos(pitch), zc = (bd / 2 + over) / 2, yc = top + rh - zc * Math.tan(pitch) + 0.05;
  const roof = new THREE.Mesh(mergeParts([
    { geo: B(bw + over * 2, 0.09, slope), matrix: T(0, yc, zc, 0, pitch), id: 1 },
    { geo: B(bw + over * 2, 0.09, slope), matrix: T(0, yc, -zc, 0, -pitch), id: 2 },
    { geo: B(bw * 0.96, 0.08, 1.9), matrix: T(0, top - 0.3, bd / 2 + 0.82, 0, 0.2), id: 3 },      // porch roof
  ]), surface('roof', { mist: true }));
  const cream = 0xf3f0e4, brick = 0xa3978c, dk = 0x5d5853, pane = 0x56605f;
  const eaveY = yc - zc * Math.tan(pitch) - 0.02, eaveZ = bd / 2 + over;
  const parts = [
    { geo: B(bw + 0.1, base, bd + 0.1), matrix: T(0, base / 2, 0), color: brick },
    { geo: B(bw * 0.92, 0.12, 1.5), matrix: T(0, base - 0.06, bd / 2 + 0.75), color: 0xa39d92 },   // porch floor
    { geo: B(1.3, 0.16, 0.34), matrix: T(-0.9, 0.08, bd / 2 + 1.67), color: 0xa39d92 },            // step
    { geo: B(0.5, 1.5, 0.5), matrix: T(1.45, top + rh - 0.15, -0.7), color: 0x8f857c },            // chimney
    { geo: B(0.62, 0.1, 0.62), matrix: T(1.45, top + rh + 0.62, -0.7), color: 0x7a726b },          // chimney cap
    { geo: B(bw + over * 2 + 0.04, 0.12, 0.05), matrix: T(0, eaveY, -eaveZ), color: cream },      // back fascia
    { geo: B(bw * 0.96 + 0.04, 0.12, 0.05), matrix: T(0, top - 0.49, bd / 2 + 1.76), color: cream }, // porch fascia
    { geo: B(0.94, 1.86, 0.04), matrix: T(-0.9, base + 0.93, bd / 2 + 0.02), color: cream },       // door trim
    { geo: B(0.78, 1.74, 0.04), matrix: T(-0.9, base + 0.89, bd / 2 + 0.045), color: dk },         // door
    { geo: B(1.1, 1.16, 0.04), matrix: T(1.15, base + 1.38, bd / 2 + 0.02), color: cream },        // window trim
    { geo: B(0.05, 0.94, 0.03), matrix: T(1.15, base + 1.38, bd / 2 + 0.075), color: cream },      // mullions
    { geo: B(0.88, 0.05, 0.03), matrix: T(1.15, base + 1.38, bd / 2 + 0.075), color: cream },
    { geo: B(0.04, 1.16, 1.1), matrix: T(bw / 2 + 0.02, base + 1.38, 0.2), color: cream },         // side window trim
    { geo: B(0.04, 0.94, 0.88), matrix: T(bw / 2 + 0.045, base + 1.38, 0.2), color: pane },        // side pane
    { geo: B(0.03, 0.94, 0.05), matrix: T(bw / 2 + 0.075, base + 1.38, 0.2), color: cream },
    { geo: B(0.04, 0.62, 0.74), matrix: T(bw / 2 + 0.02, top + 0.42, 0), color: cream },           // gable window trim
    { geo: B(0.04, 0.46, 0.58), matrix: T(bw / 2 + 0.045, top + 0.42, 0), color: pane },
  ];
  for (const x of [-2.1, 0.15, 2.1]) {
    parts.push({ geo: B(0.4, 0.95, 0.4), matrix: T(x, 0.475, bd / 2 + 1.3), color: brick });       // pier
    const ch = top - 0.55 - 0.95;
    parts.push({ geo: new THREE.CylinderGeometry(0.1, 0.17, ch, 4, 1, false), matrix: T(x, 0.95 + ch / 2, bd / 2 + 1.3, Math.PI / 4), color: cream }); // tapered column
  }
  parts.forEach((p, i) => { p.id = i + 1; });
  const trim = new THREE.Mesh(mergeParts(parts), surface('trim', { color: 0xffffff, vertexColors: true, partId: true, mist: true }));
  // the lit window is merged-in geometry too, so every part of the house shares one footing (its origin) for `mist`
  const lit = new THREE.Mesh(B(0.88, 0.94, 0.04).translate(1.15, base + 1.38, bd / 2 + 0.045), surface('litWindow', { mist: true }));
  for (const m of [walls, roof, trim, lit]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
  lit.castShadow = false;
  return g;
}

// ---------------------------------------------------------------------------------------------
// Full-size bath-parts.js pieces, converted with watercolorize(root, bathPick(MAT)).
// A back row of display boards and a front row of floor pieces.
// ---------------------------------------------------------------------------------------------
function buildParts(api) {
  const g = new THREE.Group();
  const put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
  const zB = -0.95;
  // 1. framing with supply lines
  const frame = put(studWall(1.6, 2.1, { openings: [{ x0: 0.56, x1: 1.04, y0: 1.2, y1: 1.7 }] }), -3.35, 0, zB);
  frame.add(pipe([[0.26, 0.06, 0.045], [0.26, 0.95, 0.045], [0.5, 1.02, 0.045], [1.3, 1.02, 0.045], [1.36, 1.4, 0.045], [1.36, 2.0, 0.045]], 0.011, MAT.pexRed, 48));
  frame.add(pipe([[0.34, 0.06, 0.045], [0.34, 0.86, 0.045], [0.6, 0.92, 0.045], [1.2, 0.92, 0.045], [1.26, 0.5, 0.045], [1.26, 0.08, 0.045]], 0.011, MAT.pexBlue, 48));
  // 2. a tiled board with the rain head
  const tb = new THREE.Group();
  tb.add(put(panel(1.2, 2.2, 0.03, MAT.backer), 0, 0, -0.03));
  const tiles = tileField(1.2, 2.2, 0.1, { palette: ['#e8d9cc', '#e2d1c2', '#eadfd3', '#dfcfc0'], seed: 3, jitter: 0.04 });
  tb.add(tiles.group);
  const head = rainHead(0.32); head.position.set(0.6, 2.02, 0.014); tb.add(head);
  put(tb, -1.5, 0, zB);
  // 3. a microcement board with the niche and the valve trim, and the floating vanity
  const mb = new THREE.Group();
  const skin = panelWithHole(1.95, 2.2, 0.1, MAT.microcement, [0.2, 0.53, 1.15, 1.5]);
  skin.position.z = -0.1; mb.add(skin);
  const nc = niche(0.33, 0.35, 0.09); nc.position.set(0.365, 1.15, 0); mb.add(nc);
  const valve = valveTrim(); valve.position.set(0.37, 0.8, 0); mb.add(valve);
  const van = newVanity(0.9, 0.5, { drawers: 2 }); van.position.set(1.32, 0, 0); mb.add(van);
  const pl = plant(4); pl.position.set(1.62, 0.865, 0.25); pl.scale.setScalar(0.9); mb.add(pl);
  put(mb, -0.05, 0, zB);
  // 4. a fixed glass panel
  put(glassPanel(0.95, 1.95, 0.5), 2.75, 0, zB + 0.25);
  // front row
  const ot = put(oldTub(1.6, 0.8, 0.5), -2.75, 0, 0.55);
  const back = panel(1.76, 1.2, 0.06, MAT.oldPaint); back.position.set(-0.88, 0, -0.06); ot.add(back);   // the wall its spout and knobs are on
  const ft = floorTiles(-1.75, 0.35, 5, 4, 0.3, 0.3, null, 5);
  ft.inst.position.y = 0.012;
  g.add(ft.inst);
  put(toilet('new'), -1.0, 0.012, 0.5);
  put(freestandingTub(), 1.75, 0, 1.0);
  const done = watercolorize(g, bathPick(MAT, (m0, mesh) => {
    if (mesh.isInstancedMesh && m0 !== MAT.floorTile) return strip(SURFACE.wallTile);
    return undefined;
  }));
  console.warn('[engine-sheet] ' + JSON.stringify({ variant: 'parts', materialsConverted: done.size, skipped: done.skipped.length }));
  api.stand(g, 0, 0, 0.012);
  return g;
}

// ---------------------------------------------------------------------------------------------
// home-base.js: the office, the van, Angelo holding Dante, Stan with Chopper, on their diorama
// base. Shown at one fifth size, like a model on the lawn. The logos are canvas textures with alpha.
// ---------------------------------------------------------------------------------------------
function buildHome(api) {
  const hb = buildHomeBase(() => api.invalidate());
  const van = buildVan(() => api.invalidate());
  van.position.set(hb.vanSpot.x, hb.vanSpot.y, hb.vanSpot.z);
  van.rotation.y = hb.vanSpot.rot;
  hb.group.add(van);
  const S = SURFACE;
  const byHex = new Map([
    [0x7d8084, strip(S.vanPaint)],                                           // van body
    [0x2f3a40, { ...strip(S.mirror), color: 0x4c5d62, ink: 0.8 }],           // window glass
    [0x1b1b1c, { ...S.rubber }], [0xc9ccce, { ...S.chrome }],                // tires, hubs
    [0x2a2b2d, { ...S.black }], [0x232527, { ...S.black }], [0x1d1e1f, { ...S.black, scale: 0.5, mottle: 1.0 }], [0x26282a, { ...S.black, scale: 0.6 }],
    [0xf3efe7, strip(S.trim)], [0xf7f4ee, strip(S.trim)],
    [0xb7804a, { ...strip(S.oak), hatch: { axis: [0, 1, 0], perUnit: 9, alpha: 0.24, width: 0.7, wobble: 0.6 } }], [0x8a5a32, strip(S.oak)], [0x6d5039, strip(S.oak)],
    [0x5f7a4f, { ...strip(S.leaf), scale: 1.6, ink: 0.7 }], [0x4f6f5c, { ...strip(S.leaf), scale: 0.5, ink: 0.7, color: 0x5a7d72 }],
    [0x1f2123, { ...S.cloth }], [0xb48f5c, { ...strip(S.cloth), color: 0xb48f5c }], [0x4e3322, strip(S.cloth)], [0x3b2a1e, strip(S.cloth)],
    [0xd8a682, strip(S.skin)], [0x2a1c15, { ...strip(S.cloth), scale: 5 }],
    [0x1d1a19, { ...strip(S.cloth), color: 0x2b2726, scale: 4 }], [0x9a5a2c, strip(S.skin)],
    [0xf4f1ea, strip(S.fur)], [0xf0e7d4, strip(S.trim)], [0x037887, { ...strip(S.teal), scale: 0.3 }],
  ]);
  const hexOf = (m) => new THREE.Color().copy(m.color).getHex(THREE.SRGBColorSpace);
  const done = watercolorize(hb.group, (m0, mesh) => {
    if (m0.map && mesh.geometry.type === 'CircleGeometry') return { map: 'keep', mottle: 0.5, gran: 0.9, scale: 0.2 };   // the lawn and the parking pad
    if (m0.map && !m0.isMeshBasicMaterial) return { ...strip(S.darkSiding) };                                           // board-and-batten siding
    return byHex.get(hexOf(m0)) || {};
  });
  const root = new THREE.Group();
  hb.group.scale.setScalar(0.2);
  root.add(hb.group);
  root.traverse((o) => { if (o.isMesh && !o.userData.nprHull) o.receiveShadow = true; });
  console.warn('[engine-sheet] ' + JSON.stringify({ variant: 'homebase', materialsConverted: done.size, skipped: done.skipped.length }));
  return root;
}

// ---------------------------------------------------------------------------------------------
// Checks: every way a wash can be fed, side by side. The top row is one teal (#037887) reached five
// ways with every texture effect off; the five swatches must come out the same colour.
// ---------------------------------------------------------------------------------------------
function buildChecks(api) {
  const g = new THREE.Group();
  const TEAL = 0x037887, tealCss = '#037887';
  const flat = { mottle: 0, gran: 0, pool: 0, gaps: 0, settle: 0, bleed: 0, lowEdge: 0, cast: 0, haze: 0 };
  const put = (m, x, y, z = 0) => { m.position.set(x, y, z); g.add(m); return m; };
  const board = put(new THREE.Mesh(B(5.2, 2.9, 0.08), surface('trim', { color: 0xf1ecdf })), 0, 1.5, -0.06);
  board.receiveShadow = true;
  const sw = () => new THREE.PlaneGeometry(0.62, 0.62);
  // 1. plain hex
  put(new THREE.Mesh(sw(), wash(TEAL, flat)), -2.0, 2.45);
  // 2. canvas texture tagged sRGB (the kit default)   3. the same pixels tagged as data (raw)
  put(new THREE.Mesh(sw(), wash(0xffffff, { ...flat, map: canvasTex(8, 8, (c, w, h) => { c.fillStyle = tealCss; c.fillRect(0, 0, w, h); }) })), -1.0, 2.45);
  put(new THREE.Mesh(sw(), wash(0xffffff, { ...flat, map: canvasTex(8, 8, (c, w, h) => { c.fillStyle = tealCss; c.fillRect(0, 0, w, h); }, { data: true }) })), 0, 2.45);
  // 4. instance colour written with THREE.Color (linear) on an InstancedMesh, tint: 'linear'
  const inst = new THREE.InstancedMesh(sw(), wash(0xffffff, { ...flat, tint: 'linear' }), 1);
  inst.setMatrixAt(0, new THREE.Matrix4()); inst.setColorAt(0, new THREE.Color(tealCss)); inst.frustumCulled = false;
  put(inst, 1.0, 2.45);
  // 5. vertex colours as raw display values
  const vg = sw(); const c3 = hexV3(TEAL);
  vg.setAttribute('color', new THREE.Float32BufferAttribute(new Array(4).fill([c3.x, c3.y, c3.z]).flat(), 3));
  put(new THREE.Mesh(vg, wash(0xffffff, { ...flat, vertexColors: true })), 2.0, 2.45);

  // middle row: images
  const again = () => api.invalidate();
  put(decal(loadTex('https://duetright.github.io/3d-site/r/20261204-6/assets/img/ba-ws-basement-after.jpg?v=7c35926d', again), 1.2, 0.8, { alpha: false, ink: 1, id: 5 }), -1.75, 1.45);   // a JPG photo, opaque (a fixed id: its hashed one happened to equal the board's, so it had no outline)
  const dark = put(new THREE.Mesh(B(1.5, 0.5, 0.03), surface('darkSiding')), 0, 1.45, 0.016);
  dark.receiveShadow = true;
  // the real logo on a canvas with alpha (as home-base.js makes it)
  const lc = document.createElement('canvas'); lc.width = 1024; lc.height = 270;
  const ltex = new THREE.CanvasTexture(lc); ltex.anisotropy = 4;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => { const k = Math.min(1024 / 228, 270 / 60) * 0.94; lc.getContext('2d').drawImage(img, (1024 - 228 * k) / 2, (270 - 60 * k) / 2, 228 * k, 60 * k); ltex.needsUpdate = true; again(); };
  img.src = 'https://duetright.github.io/3d-site/r/20261204-6/assets/logo-white.svg?v=23465c8a';
  put(decal(ltex, 1.36, 0.36), 0, 1.45, 0.034);
  put(decal(loadTex('https://duetright.github.io/3d-site/r/20261204-6/assets/img/wc-orca-pair.webp?v=832874b5', again), 1.3, 0.64), 1.75, 1.45);                                    // WebP with alpha

  // bottom row: instancing without colours, curved and faceted geometry, glass
  const cubes = new THREE.InstancedMesh(B(0.22, 0.22, 0.22), surface('oak'), 5);
  for (let i = 0; i < 5; i++) cubes.setMatrixAt(i, new THREE.Matrix4().makeRotationY(i * 0.5).setPosition(-2.25 + i * 0.3, 0.42 + (i % 2) * 0.24, 0.3));
  cubes.castShadow = true; cubes.receiveShadow = true; cubes.frustumCulled = false;
  g.add(cubes);
  const shelf = put(new THREE.Mesh(B(5.2, 0.06, 0.6), surface('oak')), 0, 0.28, 0.3); shelf.castShadow = true; shelf.receiveShadow = true;
  const ball = put(new THREE.Mesh(new THREE.SphereGeometry(0.2, 28, 18), surface('porcelain')), -0.45, 0.51, 0.3); ball.castShadow = true;
  const can = put(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.4, 28), surface('tealSmall')), 0.1, 0.51, 0.3); can.castShadow = true;
  const gem = put(new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), surface('leaf', { flat: true, ink: 1 })), 0.7, 0.53, 0.3); gem.castShadow = true;
  for (const m of [ball, can, gem]) addHull(m, 1.3);
  put(new THREE.Mesh(B(0.7, 0.9, 0.012), glass()), 1.5, 0.76, 0.3);                                                   // a pane with thickness
  const pane = put(new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), glass({ side: THREE.DoubleSide })), 2.25, 0.76, 0.3);   // a single plane
  pane.rotation.y = -0.5;
  api.stand(g, 0, 0, 0.0);
  // a mat lying exactly on the lawn (y = 0): it must not be painted over by the ground wash
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7).rotateX(-Math.PI / 2), surface('teal'));
  mat.position.set(-1.2, -g.position.y, 1.1); mat.receiveShadow = true;      // world y = 0 exactly
  g.add(mat);
  return g;
}

// ---------------------------------------------------------------------------------------------
// Moves: parts that slide, drop, turn and get laid one by one. Each keeps its wash and its ink line
// while it moves (a wash is seeded once per object, never from its live position). The second board
// shares the first one's material and stays put, as a twin to compare with. Also a pane of glass in
// open air. pose(t) puts everything where it is at time t (0 = before the build, 1 = finished).
// ---------------------------------------------------------------------------------------------
function buildMoves(api) {
  const g = new THREE.Group();
  const S = { wall: surface('microcement'), floor: surface('floorTile'), oak: surface('oak'), tile: surface('wallTile'), teal: surface('teal'), backer: surface('backer') };
  const put = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  put(B(4.6, 0.08, 2.3), S.floor, 0, 0.04, 0);
  const slider = put(B(1.25, 1.5, 0.06), S.wall, -1.55, 0.83, -0.95);         // slides in from the left
  put(B(1.25, 1.5, 0.06), S.wall, -0.2, 0.83, -0.95);                         // its twin: same material, never moves
  const dropper = put(B(0.9, 0.5, 0.45), S.oak, -0.2, 0.33, 0.15);            // drops in
  const turner = put(B(0.38, 0.46, 0.38), S.teal, -1.5, 0.31, 0.45);          // turns on the spot
  put(B(1.3, 1.0, 0.04), S.backer, 1.45, 0.58, -0.97);
  const cols = 4, rows = 3, n = cols * rows, size = 0.3;
  const tiles = new THREE.InstancedMesh(B(size - 0.012, size - 0.012, 0.02), S.tile, n);   // laid one by one
  tiles.castShadow = tiles.receiveShadow = true; tiles.frustumCulled = false;
  g.add(tiles);
  const pane = put(B(0.9, 1.45, 0.012), glass(), 1.85, 0.805, 0.85);          // glass in open air: nothing but lawn and painting behind it
  pane.rotation.y = -0.45;
  pane.castShadow = false;
  const M4 = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), Sc = new THREE.Vector3();
  const ease = (x) => x * x * (3 - 2 * x), seg = (t, a, b) => clamp((t - a) / (b - a));
  const pose = (t) => {
    slider.position.x = lerp(-3.4, -1.55, ease(seg(t, 0.0, 0.3)));
    dropper.position.y = lerp(2.1, 0.33, ease(seg(t, 0.2, 0.48)));
    turner.rotation.y = t * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const k = ease(seg(t, 0.42 + i * 0.04, 0.52 + i * 0.04));
      P.set(1.45 + ((i % cols) - (cols - 1) / 2) * size, 0.23 + Math.floor(i / cols) * size, -0.94 + (1 - k) * 0.7);
      Sc.setScalar(lerp(0.001, 1, k));
      tiles.setMatrixAt(i, M4.compose(P, Q, Sc));
    }
    tiles.instanceMatrix.needsUpdate = true;
    api.shadows();                                                            // things that cast shadow moved
  };
  pose(1);
  seedWash(g);                                                                // optional: seed the washes from the finished model, so they are the same whatever pose is drawn first
  return { root: g, pose, box: new THREE.Box3().setFromObject(g) };          // the box of the finished model: the camera does not follow the moving parts
}

// ---------------------------------------------------------------------------------------------
export default function sheet(api) {
  const { stage, rig } = api;
  let room = null, house = null;
  const sharedRoom = () => {
    if (!room) {
      room = new THREE.Group();
      const r = buildRoom();
      room.add(r);
      house = buildHouse();
      house.position.set(4.7, 0, -6.2); house.rotation.y = -0.5; house.scale.setScalar(0.4);
      room.add(house);
      room.userData.box = new THREE.Box3().setFromObject(r);
    }
    return room;
  };
  const roomSpec = (extra = {}) => { const root = sharedRoom(); return { root, box: root.userData.box, ...extra }; };

  api.variant('room', () => roomSpec({ note: 'The test room and a little house, from primitives. Drag to turn.' }), { label: 'Room' });

  api.variant('parts', () => ({
    root: buildParts(api),
    pose: { fill: 1.5, yaw: 12 },
    posePortrait: { fill: 1.0, yaw: 0 },
    note: 'bath-parts.js pieces at full size, converted with watercolorize(root, bathPick(MAT)).',
  }), { label: 'Bath parts' });

  api.variant('homebase', () => ({
    root: buildHome(api),
    pose: { pitch: 17, yaw: 8, fill: 1.25, lift: 0.35 },
    posePortrait: { fill: 1.05 },
    note: 'home-base.js converted: the office, the van and the team, at one fifth size.',
  }), { label: 'Home base' });

  // ---------- paint-in: the same shared materials, each part painted when its turn comes ----------
  api.variant('paint-in', () => {
    const root = new THREE.Group();
    const r = buildRoom();
    root.add(r);
    const meshes = [];
    r.traverse((o) => { if (o.isMesh && !o.userData.nprHull) meshes.push(o); });
    const N = r.userData.steps, span = 2.6;
    let t = api.motion ? 0 : 1, playing = api.motion, hold = 0;
    const apply = () => {
      for (const m of meshes) m.userData.wash = clamp((t * (N + span) - (m.userData.step ?? 0)) / span);
      stage.invalidate();
    };
    apply();
    const count = () => {
      const mats = new Set();
      stage.scene.traverse((o) => { if (o.isMesh && o.visible) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) mats.add(m); });
      const out = { variant: 'paint-in', t: +t.toFixed(3), meshes: meshes.length, roomMaterials: new Set(meshes.map((m) => m.material)).size, sceneMaterials: mats.size, programs: stage.renderer.info.programs.length };
      console.warn('[engine-sheet] ' + JSON.stringify(out));
      return out;
    };
    return {
      root,
      note: 'Paint-in: an ink drawing first, then each part takes its wash. No material is cloned.',
      views: {
        t: (x = 1) => { playing = false; t = clamp(x); apply(); count(); },
        play: () => { t = 0; hold = 0; playing = true; apply(); },
        count,
      },
      onShow: () => { if (api.motion) { t = 0; hold = 0; playing = true; } apply(); },
      tick: (dt) => {
        if (!playing) return false;
        if (t >= 1) { hold += dt; if (hold > 2.5) { t = 0; hold = 0; } apply(); return true; }
        t = Math.min(1, t + dt / 7);
        apply();
        return true;
      },
    };
  }, { label: 'Paint-in' });

  // ---------- orbit and dolly: the camera envelope of the painted world ----------
  api.variant('orbit', () => {
    let pinned = !api.motion, time = 0;
    return roomSpec({
      note: 'Orbit: the camera swings 40 degrees to each side. The paintings slip, their edges never show.',
      views: { a: (deg = 0) => { pinned = true; rig.set({ ...api.rest, yaw: api.rest.yaw + deg }, true); }, sway: () => { pinned = false; } },
      onShow: () => { pinned = !api.motion; time = 0; },
      tick: (dt) => {
        if (pinned) return false;
        time += dt;
        rig.set({ yaw: api.rest.yaw + Math.sin(time * 0.55) * 40 }, true);
        return true;
      },
    });
  }, { label: 'Orbit ±40°' });

  api.variant('dolly', () => {
    let pinned = !api.motion, time = 0;
    const at = (s) => rig.set({ ...api.rest, dist: api.rest.dist + lerp(4, -6.5, s), pitch: lerp(2, 34, s) }, true);
    return roomSpec({
      note: 'Dolly: 4 m back to 6.5 m in, while the camera tips from eye level to a 34 degree look-down.',
      views: { s: (x = 0.5) => { pinned = true; at(clamp(x)); }, sway: () => { pinned = false; } },
      onShow: () => { pinned = !api.motion; time = 0; },
      tick: (dt) => {
        if (pinned) return false;
        time += dt;
        at(0.5 - 0.5 * Math.cos(time * 0.5));
        return true;
      },
    });
  }, { label: 'Dolly + pitch' });

  // ---------- moves: parts in motion keep their wash (engine-review D1), and glass in open air (D4) ----------
  api.variant('moves', () => {
    const { root, pose, box } = buildMoves(api);
    let t = 1, playing = false, time = 0;
    return {
      root, box,
      pose: { yaw: -14, pitch: 13, fill: 1.3 },
      posePortrait: { yaw: -8, fill: 1.0 },
      note: 'Moving parts keep their wash: a board slides in, a box drops, a block turns, tiles are laid. And a pane of glass in open air.',
      views: {
        t: (x = 1) => { playing = false; t = clamp(x); pose(t); },                 // freeze the build at 0..1
        play: () => { time = 0; playing = true; },
        nudge: (mm = 0) => { playing = false; root.position.x = mm / 1000; root.updateMatrixWorld(true); api.shadows(); },   // QA: move the whole model by millimetres
      },
      onShow: () => { if (api.motion) { time = 0; playing = true; } else { t = 1; pose(1); } },
      onHide: () => { playing = false; },
      tick: (dt) => {
        if (!playing) return false;
        time += dt;
        t = clamp((time % 7.5) / 5.5);                                              // 5.5 s of building, 2 s of rest, again
        pose(t);
        return true;
      },
    };
  }, { label: 'Moves' });

  api.variant('checks', () => ({
    root: buildChecks(api),
    pose: { pitch: 4, yaw: 0, fill: 1.45, lift: 0.55, anchor: [0, -0.05] },
    posePortrait: { fill: 1.0 },
    note: 'Top row: one teal reached five ways (hex, sRGB map, raw map, instance colour, vertex colour). They must match.',
  }), { label: 'Checks' });

  api.view('ink', (v = 1) => stage.pipe.setInk(v));
  api.view('grain', (v = 0.035) => { U.uGrain.value = v; });
  api.view('roomWash', (v = 1) => { if (room) setWash(room, v); });
}
