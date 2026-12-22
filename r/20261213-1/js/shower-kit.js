// shower-kit.js: the parametric shower, drawn in watercolor and ink. Every material comes from npr.js.
// Rules (pure, node-testable): ./shower-rules.js. Notes: v2/notes/shower-kit.md. Spec: v2/notes/shower-rules.md
// (a.4, b, c, d, e) and v2/DESIGN-SPEC.md 2.4.
//
// Kit frame (metres, y up): x along the front from the HEAD end (0) to the VALVE end (W); z from the back wall (0)
// to the open front (D); y = 0 is the room floor. Head on the wall at x = 0, enclosure on the head half of the
// front, entry on the rest, valve on the wall at x = W by the entry. Tub: head, valve and spout on the x = 0 wall.
// A page positions and rotates the returned group.
//
//   const s = buildShower({ footprint: 'walkIn', enclosure: 'pony' });   // { group, parts, meta, check, kit }
//   stage.scene.add(s.group); bindShower(stage, s);                       // or call s.kit.update(dt, t, camera) yourself
//   setSpray(s, true);  valvePosition(s);  dryPosition(s);  boundsOf(s);  costOf(s)
//   const g = makeShower(opts); g.userData.kit.setEnclosure('pony');     // the DESIGN-SPEC 2.4 form of the same thing
//
// buildShower / makeShower THROW if the shower breaks the valve rule (unless check: false), so no page can regress.
import { THREE, motionOK } from './kit.js?v=5ce0975c';
import { wash, surface, SURFACE, glass, glowDecal, addHull } from './npr.js?v=3e922e6c';
import { mergeParts, T } from './world.js?v=5619d29e';
import { RULE, PONY, GLASS, TUB, resolveOptions, layoutShower, validateShower } from './shower-rules.js?v=439138cb';
export { RULE, FOOTPRINT, PRESETS, PONY, layoutShower, validateShower, describe, checkShower } from './shower-rules.js?v=439138cb';

const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const strip = ({ color, ...rest }) => rest;
const rad = (d) => (d * Math.PI) / 180;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const Y0 = -0.06;                       // walls and the pony wall start this far below the room floor
const box = (x0, x1, y0, y1, z0, z1, color, id) => ({ geo: B(x1 - x0, y1 - y0, z1 - z0), matrix: T((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), color, id });
const CYL = (r, h, seg = 16) => new THREE.CylinderGeometry(r, r, h, seg);

// ------------------------------------------------------------------------------------------------
// Materials: one shared instance per kind (cached), so every shower on a page shares programs.
// ------------------------------------------------------------------------------------------------
const CACHE = new Map();
const once = (k, f) => { if (!CACHE.has(k)) CACHE.set(k, f()); return CACHE.get(k); };
const SUBWAY = { mottle: 0.4, gran: 0.5, scale: 0.4, pool: 0.7, gaps: 0.4, settle: 0.4, bleed: 0.6, hatch: { axis: [1, 0, 0], axis2: [0, 0.305 / 0.076, 0], perUnit: 1 / 0.305, alpha: 0.24, width: 0.7, wobble: 0.02 } };
const SUBWAY_OFFSET = { ...SUBWAY, hatch: { ...SUBWAY.hatch, brick: 0.5 } };
const MICRO = () => ({ ...strip(SURFACE.microcement), mottle: 0.7, gran: 0.6, scale: 0.35, streak: [1, 0.5], settle: 0.6 });
const COLOR = { black: 0x3d3a38, cap: 0x34363a, metal: 0xb9c1c1, display: 0x24474c, glassEdge: 0x4e6a6c, teak: 0xc8ac88, gold: 0xd4a853 };
export const FINISH = {
  // white 3 x 12 subway, stacked: joints every 0.305 along the wall and 0.076 up it (object-space hatch)
  subway: () => once('subway', () => wash(0xf3efe6, SUBWAY)),
  // the same tile laid offset: every other course starts half a tile along (opts.tileLay: 'offset')
  subwayOffset: () => once('subwayOffset', () => wash(0xf3efe6, SUBWAY_OFFSET)),
  microcement: () => once('microcement', () => wash(0xd8cab4, MICRO())),
  // the pony wall's face: one step darker than the walls behind it, with a drawn edge, so the half wall reads
  // apart from the back wall on a phone (review 5)
  ponySubway: () => once('ponySubway', () => wash(0xe2dacb, { ...SUBWAY, edge: [1.6, 0.85, 0.6] })),
  ponySubwayOffset: () => once('ponySubwayOffset', () => wash(0xe2dacb, { ...SUBWAY_OFFSET, edge: [1.6, 0.85, 0.6] })),
  ponyMicro: () => once('ponyMicro', () => wash(0xc6b497, { ...MICRO(), edge: [1.6, 0.85, 0.6] })),
  floorTile: () => once('floorTile', () => surface('floorTile', { color: 0xd3cbbb, hatch: { axis: [1, 0, 0], axis2: [0, 0, 1], perUnit: 1 / 0.3, alpha: 0.3, width: 0.8, wobble: 0.02 } })),
  roomFloor: () => once('roomFloor', () => surface('floorTile', { color: 0xc9bea9, mottle: 0.7 })),
  vinyl: () => once('vinyl', () => surface('floorTile', { color: 0xd8c9a8, hatch: { axis: [1, 0, 0], axis2: [0, 0, 1], perUnit: 1 / 0.3, alpha: 0.18, width: 0.7, wobble: 0.02 } })),
  datedTile: () => once('datedTile', () => wash(0xe8d9cc, { ...strip(SURFACE.wallTile), ink: 1, hatch: { axis: [1, 0, 0], axis2: [0, 1, 0], perUnit: 10, alpha: 0.3, width: 0.7, wobble: 0.02 } })),
  cap: () => once('cap', () => wash(COLOR.cap, { ...strip(SURFACE.black), mottle: 0.5 })),
  black: () => once('black', () => surface('black')),
  fixtures: () => once('fixtures', () => wash(0xffffff, { ...strip(SURFACE.black), vertexColors: true, partId: true })),
  teak: () => once('teak', () => surface('oak', { color: 0xffffff, scale: 2.0, partId: true, vertexColors: true })),
  quartz: () => once('quartz', () => surface('stone', { color: 0xece7dd, mottle: 0.5 })),
  // the curb: light stone with an always-on drawn edge, so its top and front edges are inked (UX round 2, SK2)
  curb: () => once('curb', () => surface('stone', { color: 0xffffff, mottle: 0.5, vertexColors: true, edge: [1.7, 1, 0.5] })),
  quartzCap: () => once('quartzCap', () => surface('stone', { color: 0xffffff, mottle: 0.5, vertexColors: true, partId: true })),
  porcelain: () => once('porcelain', () => surface('porcelain', { id: 31 })),
  almond: () => once('almond', () => surface('almond', { id: 32 })),
  glass: () => once('glass', () => glass()),
  lumber: () => once('lumber', () => surface('lumber', { color: 0xffffff, partId: true, vertexColors: true })),
  plywood: () => once('plywood', () => surface('lumber', { color: 0xd9bf8c, hatch: { axis: [1, 0, 1], perUnit: 14, alpha: 0.12, width: 0.6, wobble: 1.8 } })),
  backer: () => once('backer', () => surface('backer')),
  mortar: () => once('mortar', () => surface('backer', { color: 0xa7a296 })),
  membrane: () => once('membrane', () => surface('membrane')),
  plumbing: () => once('plumbing', () => wash(0xffffff, { ...strip(SURFACE.pex), vertexColors: true, partId: true })),
  curtain: () => once('curtain', () => surface('fabric', { color: 0xdfd6c4, side: THREE.DoubleSide, mottle: 0.9, scale: 1.5 })),
  // clear water blue-teal with full ink, so the streaks read on a phone and behind the glass (UX round 2, SK1)
  spray: () => once('spray', () => wash(0x3f9db4, { mottle: 0.3, gran: 0.3, scale: 3, pool: 0, gaps: 0, settle: 0, ink: 1, cast: 0 })),
  ring: () => once('ring', () => wash(COLOR.gold, { mottle: 0.4, gran: 0.3, scale: 3, pool: 0, gaps: 0, glow: [0xf2c96a, 0.35], cast: 0, soft: 0.06 })),
};
const finishMat = (o) => (o.type === 'tub' && o.era === 'old' ? FINISH.datedTile() : o.finish === 'microcement' ? FINISH.microcement() : o.tileLay === 'offset' ? FINISH.subwayOffset() : FINISH.subway());

function M(geo, material, { cast = true, receive = true, name = '' } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = cast; m.receiveShadow = receive; m.name = name;
  return m;
}
const G = (name) => { const g = new THREE.Group(); g.name = name; return g; };

// A wall's own frame: it runs along local +x (u), its inside face is local z = 0, it goes back to z = -t.
function wallFrame(name, W, D) {
  if (name === 'back') return { pos: [0, 0, 0], ry: 0 };
  if (name === 'head') return { pos: [0, 0, D], ry: Math.PI / 2 };       // u = D - z
  return { pos: [W, 0, 0], ry: -Math.PI / 2 };                           // valve wall: u = z
}
// Matrix for a fixture on a wall: `along` is world x on the back wall and world z on the side walls; local +z = out of the wall.
function onWall(name, W, along, y, out = 0) {
  if (name === 'back') return T(along, y, out, 0);
  if (name === 'head') return T(out, y, along, Math.PI / 2);
  return T(W - out, y, along, -Math.PI / 2);
}

// Wall heights after the cut. A wall that carries the head or the valve is never removed.
function resolveCut(cut, o, meta) {
  const H = o.wallH, out = { back: H, head: H, valve: H, headFin: false };
  let c = cut;
  if (!c || c === 'none') return out;
  if (c === 'head') c = { head: 'fin' };
  if (c === 'front') c = { head: 'low', valve: 'low' };
  const tubHead = o.type === 'tub';
  for (const k of ['back', 'head', 'valve']) {
    const v = c[k];
    if (v === undefined || v === 'full') continue;
    if (k === 'head' && (v === 'fin' || v === 'none' || (v === 'low' && !tubHead))) { out.headFin = true; out.head = 0.15; continue; }
    let h = v === 'low' ? 1.0 : v === 'none' ? 0 : typeof v === 'number' ? v : H;
    if (k === 'valve' && o.type !== 'tub') h = Math.max(h, meta.valve.pos[1] + 0.2);
    if (k === 'head' && tubHead) h = Math.max(h, TUB.headY + 0.2);
    out[k] = Math.min(H, Math.max(0, h));
  }
  return out;
}

// A slab of wall (local u, y, z) with an optional rectangular hole; returns box parts.
function slab(u0, u1, y0, y1, z0, z1, hole, out = []) {
  if (u1 - u0 < 1e-4 || y1 - y0 < 1e-4) return out;
  if (!hole || hole.u1 <= u0 || hole.u0 >= u1 || hole.y0 >= y1 || hole.y1 <= y0) { out.push(box(u0, u1, y0, y1, z0, z1, undefined, 1)); return out; }
  const a = Math.max(u0, hole.u0), b = Math.min(u1, hole.u1), c = Math.max(y0, hole.y0), d = Math.min(y1, hole.y1);
  if (a > u0) out.push(box(u0, a, y0, y1, z0, z1, undefined, 1));
  if (b < u1) out.push(box(b, u1, y0, y1, z0, z1, undefined, 1));
  if (c > y0) out.push(box(a, b, y0, c, z0, z1, undefined, 1));
  if (d < y1) out.push(box(a, b, d, y1, z0, z1, undefined, 1));
  return out;
}

// ------------------------------------------------------------------------------------------------
// The builder
// ------------------------------------------------------------------------------------------------
export function makeShower(opts = {}) {
  const o = resolveOptions(opts);
  const motion = opts.motion ?? motionOK();
  let meta = layoutShower(o);
  const { W, D } = meta, t = o.wallT, tub = o.type === 'tub';
  const hz = meta.head.pos[2];
  const cut = resolveCut(o.cut, o, meta);

  const group = G('shower');
  const inner = G('shower-inner');
  if (o.mirror) { inner.scale.x = -1; inner.position.x = W; }
  group.add(inner);

  const parts = {
    walls: null, caps: null, floor: null, pan: null, curb: null, drain: null, glass: null, pony: null, cap: null, head: null,
    valve: null, lever: null, ring: null, niche: null, grabBar: null, bench: null, rough: null, membrane: null, spray: null,
    tub: null, curtain: null, apron: null, handShower: null,
    layers: null,
  };

  // ---------- walls ----------
  const wallNames = ['back', 'head', 'valve'];
  const nicheOn = !!meta.niche && cut.back >= meta.niche.sill + meta.niche.h + 0.12;
  const barOn = !!meta.grabBar && cut.back >= 1.05;
  // wall pieces in local u: { u0, u1, h }
  const pieces = {
    back: cut.back > 0 ? [{ u0: -t, u1: W + t, h: cut.back }] : [],
    head: cut.headFin ? [{ u0: 0, u1: D, h: 0.15 }, { u0: D - hz - 0.175, u1: D - hz + 0.175, h: o.wallH }] : [{ u0: 0, u1: D, h: cut.head }],
    valve: cut.valve > 0 ? [{ u0: 0, u1: D, h: cut.valve }] : [],
  };
  if (pieces.head[0].h <= 0) pieces.head = [];
  const hole = nicheOn ? { u0: meta.niche.centre[0] - meta.niche.w / 2, u1: meta.niche.centre[0] + meta.niche.w / 2, y0: meta.niche.sill, y1: meta.niche.sill + meta.niche.h } : null;
  const holeOf = (name) => (name === 'back' ? hole : null);
  const fmat = finishMat(o);

  // solid finish (or, with layers, the thin finish layer): rebuilt by setPeel
  const FT = 0.008, MT = 0.003, BT = 0.0127;               // finish, membrane, backer thickness
  const LZ = { finish: [-FT, 0], membrane: [-FT - MT, -FT], backer: [-FT - MT - BT, -FT - MT], framing: [-Math.max(t, 0.113), -FT - MT - BT] };   // studs keep their real depth behind a thin skin
  const PEEL = { framing: 0, backer: 0.22, membrane: 0.42, finish: 0.62 };
  const wallMeshes = { finish: {}, membrane: {}, backer: {}, framing: {} };
  let layered = false, peelT = 0;

  function keepRange(name, u0, u1, f) {
    const k = 1 - peelT * f, L = u1 - u0;
    if (name === 'back') return [u0, u0 + L * k];                 // peel away from the head end
    return [u1 - L * k, u1];                                       // side walls: keep the front (valve) / back (head)
  }
  function wallGeo(name, layer) {
    const ps = [], z = layer === 'solid' ? [-t, 0] : LZ[layer];
    const h0 = holeOf(name);
    for (const p of pieces[name]) {
      let [a, b] = layer === 'solid' ? [p.u0, p.u1] : keepRange(name, p.u0, p.u1, PEEL[layer]);
      if (name === 'back' && layer !== 'solid' && layer !== 'framing') { a = Math.max(a, 0); b = Math.min(b, W); }  // corners belong to the side walls' layers
      slab(a, b, Y0, p.h, z[0], z[1], h0, ps);
      if (h0 && (layer === 'solid' || layer === 'finish') && h0.u0 >= a && h0.u1 <= b && h0.y1 <= p.h) {
        const dep = meta.niche.d;
        ps.push(box(h0.u0, h0.u1, h0.y0, h0.y1, -dep - 0.012, -dep, undefined, 1));                         // niche back
        if (layer === 'finish') {                                                                            // its sides, through the thin layers
          ps.push(box(h0.u0 - 0.01, h0.u0, h0.y0, h0.y1, -dep, 0, undefined, 1), box(h0.u1, h0.u1 + 0.01, h0.y0, h0.y1, -dep, 0, undefined, 1));
          ps.push(box(h0.u0, h0.u1, h0.y0 - 0.01, h0.y0, -dep, 0, undefined, 1), box(h0.u0, h0.u1, h0.y1, h0.y1 + 0.01, -dep, 0, undefined, 1));
        }
      }
    }
    return ps.length ? mergeParts(ps) : null;
  }
  function framingGeo(name) {
    const ps = [], [z0, z1] = LZ.framing, s = 0.038;
    const h0 = holeOf(name);
    for (const p of pieces[name]) {
      ps.push(box(p.u0, p.u1, Y0, Y0 + s, z0, z1, 0xe3c896, ps.length + 1));
      ps.push(box(p.u0, p.u1, p.h - 2 * s, p.h, z0, z1, 0xe3c896, ps.length + 1));
      const us = [];
      for (let u = p.u0 + s / 2; u < p.u1 - s / 2; u += 0.406) us.push(u);
      us.push(p.u1 - s / 2);
      for (const u of us) {
        if (h0 && u + s / 2 > h0.u0 && u - s / 2 < h0.u1 && p.h > h0.y1) {
          ps.push(box(u - s / 2, u + s / 2, Y0 + s, h0.y0 - s, z0, z1, 0xe3c896, ps.length + 1));
          ps.push(box(u - s / 2, u + s / 2, h0.y1 + s, p.h - 2 * s, z0, z1, 0xe3c896, ps.length + 1));
        } else ps.push(box(u - s / 2, u + s / 2, Y0 + s, p.h - 2 * s, z0, z1, 0xe3c896, ps.length + 1));
      }
      if (h0 && p.h > h0.y1) {
        ps.push(box(h0.u0 - 0.02, h0.u1 + 0.02, h0.y0 - s, h0.y0, z0, z1, 0xd9bb86, ps.length + 1));
        ps.push(box(h0.u0 - 0.02, h0.u1 + 0.02, h0.y1, h0.y1 + s, z0, z1, 0xd9bb86, ps.length + 1));
      }
      const block = (y) => ps.push(box(p.u0 + s, p.u1 - s, y - 0.045, y + 0.045, z0 + 0.01, z1 - 0.01, 0xd9bb86, ps.length + 1));
      if (name === 'back' && barOn && p.h > 1.0) block(meta.grabBar.centre[1]);
      if (name === 'valve' && !tub && p.h > meta.valve.pos[1]) block(meta.valve.pos[1] - 0.12);
      if (name === 'head' && tub && p.h > 1.0) block(meta.valve.pos[1] - 0.12);
    }
    return ps.length ? mergeParts(ps) : null;
  }
  function placeWall(mesh, name) {
    const f = wallFrame(name, W, D);
    mesh.position.set(...f.pos); mesh.rotation.y = f.ry;
    mesh.userData.wall = name;
    return mesh;
  }

  const walls = G('walls');
  inner.add(walls);
  parts.walls = walls;
  function buildSolidWalls() {
    for (const n of wallNames) {
      const g = wallGeo(n, 'solid');
      if (g) walls.add(placeWall(M(g, fmat, { name: 'wall-' + n }), n));
    }
  }
  // dark caps on every wall top (crispness rule); not on layered walls, whose layers show at the top
  function buildCaps() {
    const ps = [];
    for (const n of wallNames) {
      const f = wallFrame(n, W, D), m = T(f.pos[0], 0, f.pos[2], f.ry);
      for (const p of pieces[n]) {
        const q = box(p.u0, p.u1, p.h, p.h + 0.03, -t - 0.002, 0.002);
        q.matrix = m.clone().multiply(q.matrix); q.id = ps.length + 1;
        ps.push(q);
      }
    }
    const caps = M(mergeParts(ps), FINISH.cap(), { name: 'caps' });
    caps.receiveShadow = false;
    inner.add(caps);
    return caps;
  }
  if (o.layers) layered = true;
  if (!layered) buildSolidWalls();
  parts.caps = layered ? null : buildCaps();

  // ---------- floor: pan on a slope (linear drain) or flat (point drain); tub: the room floor only ----------
  const slope = !tub && meta.drain && meta.drain.kind === 'linear' ? Math.atan(0.02) : 0;
  const floorG = G('floor');
  floorG.position.set(W, tub ? 0 : meta.panTop, 0);
  floorG.rotation.z = slope;
  inner.add(floorG);
  parts.floor = floorG;
  const panMat = tub ? null : o.finish === 'microcement' ? FINISH.microcement() : FINISH.floorTile();
  const FLZ = { finish: [-0.012, 0], membrane: [-0.018, -0.012], backer: [-0.056, -0.018], framing: [-0.075, -0.056] };
  const floorMeshes = {};
  function floorGeo(layer) {
    if (layer === 'solid') return mergeParts([box(-W, 0, -0.075, 0, 0, D)]);
    const k = 1 - peelT * PEEL[layer];
    const [y0, y1] = FLZ[layer];
    return mergeParts([box(-W, -W + W * k, y0, y1, 0, D)]);
  }
  if (!tub) {
    if (!layered) { parts.pan = M(floorGeo('solid'), panMat, { name: 'pan' }); floorG.add(parts.pan); }
    // drain
    const dr = meta.drain, dps = [];
    if (dr.kind === 'linear') {
      dps.push(box(dr.x - W - dr.w / 2, dr.x - W + dr.w / 2, -0.002, 0.003, dr.z0, dr.z1, COLOR.black, 1));
      for (let z = dr.z0 + 0.04; z < dr.z1 - 0.02; z += 0.06) dps.push(box(dr.x - W - dr.w / 2 + 0.006, dr.x - W + dr.w / 2 - 0.006, 0.003, 0.0045, z, z + 0.012, 0x56524f, dps.length + 1));
    } else {
      dps.push(box(dr.x - W - dr.size / 2, dr.x - W + dr.size / 2, -0.002, 0.003, dr.z - dr.size / 2, dr.z + dr.size / 2, COLOR.black, 1));
      for (let i = -1; i <= 1; i++) dps.push(box(dr.x - W - 0.035, dr.x - W + 0.035, 0.003, 0.0045, dr.z + i * 0.025 - 0.005, dr.z + i * 0.025 + 0.005, 0x56524f, dps.length + 1));
    }
    parts.drain = G('drain');
    parts.drain.add(M(mergeParts(dps), FINISH.fixtures(), { name: 'drain', cast: false }));
    floorG.add(parts.drain);
  }

  // ---------- curb ----------
  const curbG = G('curb');
  inner.add(curbG);
  if (!tub) {
    // a raised bar (UX round 2, SK2): a light 2 mm top skin over a slightly darker body, every face edge inked.
    // Still 43 mm, like the low white curb in assets/img/ba-ws-basement-after.jpg
    curbG.add(M(mergeParts([box(0, W, Y0, 0.041, D - 0.07, D, 0xd6cebf, 1), box(0, W, 0.041, 0.043, D - 0.07, D, 0xffffff, 2)]), FINISH.curb(), { name: 'curb' }));
    parts.curb = curbG;
  }
  // UX round 2 (SK2): a curbless TILE pan runs its joints out across the entry. Its top rises over the last 0.07 (where
  // the curb stood) to lie flush on the room floor, then runs on to the next joint past D + 0.2, so the grid crosses the
  // entry with no line. Same mesh (a geometry swap when the curb has gone), so no new draw call. Microcement: no joints.
  const tileRun = !tub && panMat === FINISH.floorTile();
  let runGeo = null, plainGeo = null;
  function panRunGeo() {
    const ext = (Math.ceil((D + 0.2) / 0.3 - 0.5) + 0.5) * 0.3 - D;        // joints sit at (n + 0.5) * 0.3 (nprLine)
    const rows = [0, D - 0.07, D, D + ext], step = (D + ext) / 3, s = Math.sin(slope), c = Math.cos(slope);
    const g = new THREE.BoxGeometry(W, 0.075, D + ext, 1, 1, 3).translate(-W / 2, -0.0375, (D + ext) / 2);
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const j = Math.round(P.getZ(i) / step), x = P.getX(i);
      P.setZ(i, rows[j]);
      if (j >= 2) P.setY(i, P.getY(i) + (0.002 + 0.005 - x * s) / c);   // flush: kit y 0.002 with the floor group at -0.005
    }
    g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }

  // ---------- the room floor apron (optional): a base under everything and a strip in front ----------
  if (o.apron) {
    const a = typeof o.apron === 'object' ? o.apron : {}, front = a.front ?? 0.75, side = a.side ?? 0.25;
    const ps = [
      box(-t - side, W + t + side, -0.12, Y0, -t, D + front, undefined, 1),
      box(-t - side, W + t + side, Y0, 0, D, D + front, undefined, 1),
      box(-t - side, -t, Y0, 0, -t, D, undefined, 1), box(W + t, W + t + side, Y0, 0, -t, D, undefined, 1),
    ];
    if (tub) ps.push(box(0, W, Y0, 0, 0, D, undefined, 1));
    parts.apron = M(mergeParts(ps), tub && o.era === 'old' ? FINISH.vinyl() : FINISH.roomFloor(), { name: 'apron' });
    inner.add(parts.apron);
  }

  // ---------- enclosures: glass only, and pony wall + glass (both built, one shown) ----------
  const fixtures = FINISH.fixtures();
  const zG = D - 0.035;
  const glassG = G('glass');
  const ponyG = G('pony');
  if (!tub) {
    glassG.position.y = o.threshold === 'curb' ? 0.043 : 0;
    const gw = o.glassW, gh = GLASS.height;
    const pane = M(B(gw, gh, GLASS.thick).translate(gw / 2, gh / 2, zG), FINISH.glass(), { name: 'glass-pane', cast: false, receive: false });
    pane.renderOrder = 2;
    const hw = mergeParts([
      box(0, gw, 0, GLASS.channel, zG - 0.014, zG + 0.014, COLOR.black, 1),
      box(0, 0.035, GLASS.clipY - 0.025, GLASS.clipY + 0.025, zG - 0.012, zG + 0.012, COLOR.black, 2),
    ]);
    glassG.add(pane, M(hw, fixtures, { name: 'glass-hardware' }));
    inner.add(glassG);
    parts.glass = glassG;

    // pony: half wall with a rounded free end, wood cap, glass on the cap
    const L = PONY.length, top = PONY.top, r = PONY.round, th = PONY.thick, zP = D - th / 2;
    const sh = new THREE.Shape();
    sh.moveTo(0, Y0); sh.lineTo(L, Y0); sh.lineTo(L, top - r); sh.quadraticCurveTo(L, top, L - r, top); sh.lineTo(0, top); sh.lineTo(0, Y0);
    // front face 2 mm behind the front line: flush with the curb's front face it z-fought (ragged ink at the foot)
    const bodyGeo = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, D - th - 0.002);
    const body = M(bodyGeo, o.finish === 'microcement' ? FINISH.ponyMicro() : o.tileLay === 'offset' ? FINISH.ponySubwayOffset() : FINISH.ponySubway(), { name: 'pony-body' });
    addHull(body, 1.3);                                  // its outline on the low tier (extrusions get no drawn box edges)
    const capMesh = M(mergeParts([
      box(0, PONY.capLen, top, PONY.capTop, zP - PONY.capW / 2, zP + PONY.capW / 2, o.finish === 'microcement' ? COLOR.teak : 0xece7dd, 1),
      box(0, PONY.glassLen, PONY.capTop, PONY.capTop + 0.02, zP - PONY.capW / 2 + 0.004, zP - PONY.capW / 2 + 0.03, COLOR.black, 2),
      // the pane's free edge and top edge, drawn dark so the glass on the cap reads on a phone (review 5)
      box(PONY.glassLen - 0.008, PONY.glassLen, PONY.capTop + 0.02, PONY.glassTop, zP - PONY.capW / 2 + 0.011, zP - PONY.capW / 2 + 0.023, COLOR.glassEdge, 3),
      box(0, PONY.glassLen, PONY.glassTop - 0.008, PONY.glassTop, zP - PONY.capW / 2 + 0.011, zP - PONY.capW / 2 + 0.023, COLOR.glassEdge, 4),
    ]), o.finish === 'microcement' ? FINISH.teak() : FINISH.quartzCap(), { name: 'pony-cap' });   // teak with microcement, quartz with tile
    const zPg = zP - PONY.capW / 2 + 0.017;
    const pg = M(B(PONY.glassLen, PONY.glassTop - PONY.capTop, PONY.glassT).translate(PONY.glassLen / 2, (PONY.glassTop + PONY.capTop) / 2, zPg), FINISH.glass(), { name: 'pony-glass', cast: false, receive: false });
    pg.renderOrder = 2;
    parts.cap = G('cap'); parts.cap.add(capMesh);
    // the half wall in the rough-in stage: plates and studs at 0.406 in lumber (review 4), hidden until setBuild('rough')
    const s = 0.038, sd = 0.089, z0 = D - th / 2 - 0.002 - sd / 2, z1 = z0 + sd, sps = [];
    sps.push(box(0, L, Y0, Y0 + s, z0, z1, 0xe3c896, 1), box(0, L, top - 2 * s, top, z0, z1, 0xe3c896, 2));
    for (const u of [s / 2, 0.406, L - s / 2]) sps.push(box(u - s / 2, u + s / 2, Y0 + s, top - 2 * s, z0, z1, 0xe3c896, sps.length + 1));
    const studs = M(mergeParts(sps), FINISH.lumber(), { name: 'pony-studs' });
    studs.visible = false;
    ponyG.add(body, parts.cap, pg, studs);
    ponyG.userData.body = body;
    ponyG.userData.studs = studs;
    ponyG.userData.glass = pg;
    inner.add(ponyG);
    parts.pony = ponyG;
  }
  const enc = { glass: o.enclosure === 'glass' ? 1 : 0, pony: o.enclosure === 'pony' ? 1 : 0 };
  function applyEnclosure() {
    glassG.scale.y = Math.max(1e-3, enc.glass); glassG.visible = enc.glass > 0.002;
    ponyG.scale.y = Math.max(1e-3, enc.pony); ponyG.visible = enc.pony > 0.002;
  }
  if (!tub) applyEnclosure();

  // ---------- head (and the hand shower, mounted with the head) ----------
  const headG = G('head');
  inner.add(headG);
  parts.head = headG;
  const anchorHead = new THREE.Object3D(); anchorHead.name = 'anchor-head';
  {
    const hp = meta.head.pos, ps = [];
    const push = (geo, local, wallM, color = COLOR.black) => ps.push({ geo, matrix: wallM.clone().multiply(local), color, id: ps.length + 1 });
    if (meta.head.kind === 'rain') {
      const yA = hp[1] + 0.12, wm = onWall('head', W, hp[2], yA);
      push(CYL(0.032, 0.012, 18), T(0, 0, 0.006, 0, Math.PI / 2), wm);
      push(CYL(0.011, hp[0], 10), T(0, 0, hp[0] / 2, 0, Math.PI / 2), wm);
      push(CYL(0.011, 0.1, 10), T(0, -0.05, hp[0]), wm);
      push(CYL(meta.head.dia / 2, 0.016, 28), T(0, -0.12 + 0.008, hp[0]), wm);
    } else {
      const yA = hp[1] + (tub ? 0.12 : 0.13), out = hp[0], wm = onWall('head', W, hp[2], yA);
      push(CYL(0.03, 0.012, 18), T(0, 0, 0.006, 0, Math.PI / 2), wm);
      const dy = -(yA - hp[1]) + 0.025, dz = out - 0.025, len = Math.hypot(dy, dz);
      push(CYL(0.011, len, 10), T(0, dy / 2, 0.012 + dz / 2, 0, Math.atan2(dz, dy)), wm);
      push(CYL(0.08, 0.034, 26), T(0, hp[1] - yA, out, 0, rad(-50)), wm);
      push(CYL(0.068, 0.006, 26), T(0, hp[1] - yA - 0.014, out + 0.012, 0, rad(-50)), wm, 0x5a5652);
    }
    if (meta.handShower) {
      const hs = meta.handShower.pos, wm = onWall('head', W, hs[2], 0);
      push(CYL(0.011, 0.62, 10), T(0, 1.42, 0.035), wm);
      push(B(0.03, 0.03, 0.035), T(0, 1.13, 0.018), wm); push(B(0.03, 0.03, 0.035), T(0, 1.71, 0.018), wm);
      push(CYL(0.02, 0.2, 12), T(0, 1.5, 0.06, 0, rad(-12)), wm);
      push(CYL(0.034, 0.03, 18), T(0, 1.61, 0.085, 0, rad(-60)), wm);
    }
    headG.add(M(mergeParts(ps), fixtures, { name: 'head' }));
    anchorHead.position.set(hp[0], hp[1], hp[2]);
    inner.add(anchorHead);
  }

  // ---------- valve (by the entry) ----------
  const valveG = G('valve');
  inner.add(valveG);
  parts.valve = valveG;
  const leverPivot = new THREE.Group();
  {
    const v = meta.valve, along = v.wall === 'back' ? v.pos[0] : v.pos[2];
    const wm = onWall(v.wall, W, along, v.pos[1]);
    const ps = [];
    const push = (geo, local, color = COLOR.black) => ps.push({ geo, matrix: wm.clone().multiply(local), color, id: ps.length + 1 });
    if (v.kind === 'digital') {
      push(B(0.205, 0.086, 0.012), T(0, 0, 0.006));
      push(B(0.075, 0.042, 0.004), T(-0.045, 0, 0.013), COLOR.display);
      for (let i = 0; i < 3; i++) push(B(0.016, 0.016, 0.006), T(0.03 + i * 0.024, 0, 0.014), COLOR.metal);
    } else {
      push(CYL(0.077, 0.012, 28), T(0, 0, 0.006, 0, Math.PI / 2));
      push(CYL(0.025, 0.04, 16), T(0, 0, 0.026, 0, Math.PI / 2));
      leverPivot.matrixAutoUpdate = true;
      const f = new THREE.Matrix4().copy(wm), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
      f.decompose(p, q, s);
      leverPivot.position.copy(p); leverPivot.quaternion.copy(q);
      const lever = M(mergeParts([box(0, 0.085, -0.009, 0.009, 0.034, 0.05, COLOR.black, 1), box(0.07, 0.09, -0.011, 0.011, 0.03, 0.054, COLOR.black, 2)]), fixtures, { name: 'lever' });
      leverPivot.add(lever);
      parts.lever = lever;
    }
    valveG.add(M(mergeParts(ps), fixtures, { name: 'valve-trim' }));
    if (v.kind !== 'digital') valveG.add(leverPivot);
    if (tub) {      // the spout under it, on the same wall
      const sp = meta.spout.pos, sm = onWall('head', W, sp[2], sp[1]);
      const sps = [box(-0.025, 0.025, -0.02, 0.02, 0, 0.15, COLOR.black, 1), box(-0.025, 0.025, -0.045, -0.015, 0.12, 0.15, COLOR.black, 2)];
      for (const q of sps) q.matrix = sm.clone().multiply(q.matrix);
      valveG.add(M(mergeParts(sps), fixtures, { name: 'spout' }));
    }
  }
  const anchorValve = new THREE.Object3D(); anchorValve.name = 'anchor-valve';
  anchorValve.position.set(...meta.valve.pos);
  inner.add(anchorValve);

  // ---------- niche trim, grab bar, bench ----------
  if (nicheOn) {
    const n = meta.niche, x0 = n.centre[0] - n.w / 2, x1 = n.centre[0] + n.w / 2, y0 = n.sill, y1 = n.sill + n.h, e = 0.014;
    parts.niche = G('niche');
    parts.niche.add(M(mergeParts([
      box(x0 - e, x1 + e, y0 - e, y0, 0, 0.004, COLOR.metal, 1), box(x0 - e, x1 + e, y1, y1 + e, 0, 0.004, COLOR.metal, 2),
      box(x0 - e, x0, y0, y1, 0, 0.004, COLOR.metal, 3), box(x1, x1 + e, y0, y1, 0, 0.004, COLOR.metal, 4),
    ]), fixtures, { name: 'niche-trim', cast: false }));
    inner.add(parts.niche);
  }
  if (barOn) {
    const g = meta.grabBar, L = g.length, cx = g.centre[0], y = g.centre[1];
    const ps = [{ geo: CYL(0.017, L - 0.04, 16), matrix: T(cx, y, 0.075, 0, 0, Math.PI / 2), color: COLOR.black, id: 1 }];
    for (const s of [-1, 1]) {
      ps.push({ geo: CYL(0.013, 0.075, 12), matrix: T(cx + s * (L / 2 - 0.02), y, 0.0375, 0, Math.PI / 2), color: COLOR.black, id: 2 });
      ps.push({ geo: CYL(0.041, 0.01, 20), matrix: T(cx + s * (L / 2 - 0.02), y, 0.005, 0, Math.PI / 2), color: COLOR.black, id: 3 + (s > 0 ? 1 : 0) });
    }
    parts.grabBar = G('grabBar');
    parts.grabBar.add(M(mergeParts(ps), fixtures, { name: 'grab-bar' }));
    inner.add(parts.grabBar);
  }
  {
    const lx = 0.36, lz = 0.46, top = 0.475, th = 0.058;
    const s = new THREE.Shape();
    s.moveTo(W, 0); s.lineTo(W - lx, 0); s.lineTo(W, lz); s.lineTo(W, 0);
    const geo = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, top, 0);
    parts.bench = G('bench');
    const seat = M(geo, FINISH.quartz(), { name: 'bench' });
    addHull(seat, 1.3);
    parts.bench.add(seat);
    parts.bench.visible = !tub && o.bench;
    if (!tub) inner.add(parts.bench); else parts.bench = null;
  }

  // ---------- the tub (the exception): shell, sliding glass (new) or curtain (old) ----------
  if (tub) {
    const rim = TUB.rim, d = meta.tub.width, z0 = D - d;
    const ps = [
      box(0, W, 0, 0.08, z0, D, undefined, 1),                     // bottom
      box(0, W, 0, rim, D - 0.09, D, undefined, 1),                // front apron and rim
      box(0, W, 0, rim, z0, z0 + 0.07, undefined, 1),              // back rim
      box(0, 0.13, 0, rim, z0, D, undefined, 1),                   // drain end
      box(W - 0.07, W, 0, rim, z0, D, undefined, 1),               // far end
    ];
    parts.tub = G('tub');
    parts.tub.add(M(mergeParts(ps), o.era === 'old' ? FINISH.almond() : FINISH.porcelain(), { name: 'tub' }));
    inner.add(parts.tub);
    if (o.era === 'old') {
      const rod = mergeParts([{ geo: CYL(0.012, W, 12), matrix: T(W / 2, 1.95, D - 0.03, 0, 0, Math.PI / 2), color: COLOR.metal, id: 1 }]);
      const cw = W * 0.55, ch = 1.6, cg = new THREE.PlaneGeometry(cw, ch, 28, 1);
      const P = cg.attributes.position;
      for (let i = 0; i < P.count; i++) P.setZ(i, 0.025 * Math.sin((P.getX(i) / cw) * Math.PI * 14));
      cg.computeVertexNormals();
      cg.translate(W - cw / 2 - 0.02, 1.93 - ch / 2, D - 0.04);
      cg.userData.nprBorder = 3;
      parts.curtain = G('curtain');
      parts.curtain.add(M(rod, fixtures, { name: 'rod' }), M(cg, FINISH.curtain(), { name: 'curtain' }));
      inner.add(parts.curtain);
    } else {
      const y0 = rim + 0.005, y1 = TUB.rail - 0.03, zs = D - 0.05, zm = D - 0.025;
      const panes = mergeParts([box(0, TUB.stationary, y0, y1, zs - 0.005, zs + 0.005, undefined, 1), box(W - TUB.slider, W, y0, y1, zm - 0.005, zm + 0.005, undefined, 2)]);
      const pane = M(panes, FINISH.glass(), { name: 'tub-glass', cast: false, receive: false });
      pane.renderOrder = 2;
      const hw = mergeParts([
        { geo: CYL(0.012, W, 12), matrix: T(W / 2, TUB.rail, D - 0.035, 0, 0, Math.PI / 2), color: COLOR.black, id: 1 },
        { geo: CYL(0.037, 0.014, 16), matrix: T(W - TUB.slider + 0.12, TUB.rail - 0.035, zm, 0, Math.PI / 2), color: COLOR.black, id: 2 },
        { geo: CYL(0.037, 0.014, 16), matrix: T(W - 0.12, TUB.rail - 0.035, zm, 0, Math.PI / 2), color: COLOR.black, id: 3 },
        { geo: CYL(0.011, 0.44, 10), matrix: T(W - TUB.slider + 0.06, 1.24, zm + 0.03), color: COLOR.black, id: 4 },
      ]);
      parts.glass = G('glass');
      parts.glass.add(pane, M(hw, fixtures, { name: 'tub-hardware' }));
      inner.add(parts.glass);
    }
  }

  // ---------- layers (framing, backer, membrane, finish) and the rough-in plumbing: built on demand ----------
  const layerGroups = { framing: G('layer-framing'), backer: G('layer-backer'), membrane: G('layer-membrane'), finish: walls };
  let layersBuilt = false;
  function buildLayerGeos(which) {
    for (const n of wallNames) {
      if (!pieces[n].length) continue;
      for (const layer of which) {
        const geo = layer === 'framing' ? framingGeo(n) : wallGeo(n, layer);
        let m = wallMeshes[layer][n];
        if (!geo) continue;
        if (m) { m.geometry.dispose(); m.geometry = geo; }
        else {
          const mat = layer === 'framing' ? FINISH.lumber() : layer === 'backer' ? FINISH.backer() : layer === 'membrane' ? FINISH.membrane() : fmat;
          m = placeWall(M(geo, mat, { name: `${layer}-${n}` }), n);
          wallMeshes[layer][n] = m;
          layerGroups[layer].add(m);
        }
      }
    }
    if (!tub) {
      for (const layer of which) {
        const geo = floorGeo(layer);
        if (floorMeshes[layer]) { floorMeshes[layer].geometry.dispose(); floorMeshes[layer].geometry = geo; }
        else {
          const mat = layer === 'framing' ? FINISH.plywood() : layer === 'backer' ? FINISH.mortar() : layer === 'membrane' ? FINISH.membrane() : panMat;
          floorMeshes[layer] = M(geo, mat, { name: `${layer}-floor` });
          floorG.add(floorMeshes[layer]);
          if (layer === 'finish') parts.pan = floorMeshes[layer];
        }
      }
    }
  }
  function ensureLayers() {
    if (layersBuilt) return;
    layersBuilt = true;
    for (const k of ['framing', 'backer', 'membrane']) inner.add(layerGroups[k]);
    buildLayerGeos(['framing', 'backer', 'membrane']);
    if (layered) buildLayerGeos(['finish']);
    // the pony wall's carcass in orange (shown in the membrane stage)
    if (parts.pony) {
      const pm = M(parts.pony.userData.body.geometry.clone(), FINISH.membrane(), { name: 'pony-membrane' });
      addHull(pm, 1.3);
      pm.visible = false;
      parts.pony.add(pm);
      parts.pony.userData.membrane = pm;
    }
    // rough-in: hot and cold to the valve, the outlet from the valve up and across to the head
    const ps = [], RED = 0xd2453a, BLUE = 0x3a6fb0, OUT = 0xbf7a45, r = 0.008;
    const zc = (LZ.framing[0] + LZ.framing[1]) / 2;            // cavity centre, wall-local
    const run = (a, b, color) => {                              // an axis-aligned pipe between two kit points
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
      ps.push(box(Math.min(a[0], b[0]) - r, Math.max(a[0], b[0]) + r, Math.min(a[1], b[1]) - r, Math.max(a[1], b[1]) + r, Math.min(a[2], b[2]) - r, Math.max(a[2], b[2]) + r, color, ps.length + 1));
      return dx + dy + dz;
    };
    const path = (pts, color) => { for (let i = 1; i < pts.length; i++) run(pts[i - 1], pts[i], color); };
    const v = meta.valve.pos, hp = meta.head.pos;
    if (!tub) {
      const zb = zc, xv = W - zc;                                // back-wall cavity z, valve-wall cavity x
      path([[0.06, 0.0, zb], [0.06, 0.30, zb], [xv, 0.30, zb], [xv, 0.30, v[2] + 0.03], [xv, v[1] - 0.06, v[2] + 0.03]], RED);
      path([[0.12, 0.0, zb], [0.12, 0.40, zb], [xv - 0.04, 0.40, zb], [xv - 0.04, 0.40, v[2] - 0.03], [xv - 0.04, v[1] - 0.06, v[2] - 0.03]], BLUE);
      path([[xv, v[1] + 0.06, v[2]], [xv, 2.06, v[2]], [xv, 2.06, zb], [zc, 2.06, zb], [zc, 2.06, hp[2]], [zc, hp[1] + 0.13, hp[2]]], OUT);
      ps.push(box(xv - 0.035, xv + 0.035, v[1] - 0.07, v[1] + 0.07, v[2] - 0.045, v[2] + 0.045, 0xc49c4a, ps.length + 1));
    } else {
      const x = -zc;                                              // so that -x = zc, the head (plumbing) wall's cavity
      path([[-x, 0.0, v[2] + 0.04], [-x, v[1] - 0.06, v[2] + 0.04]], RED);
      path([[-x, 0.0, v[2] - 0.04], [-x, v[1] - 0.06, v[2] - 0.04]], BLUE);
      path([[-x, v[1] + 0.06, v[2]], [-x, hp[1] + 0.12, v[2]]], OUT);
      path([[-x, v[1] - 0.06, v[2]], [-x, meta.spout.pos[1], v[2]]], OUT);
      ps.push(box(-x - 0.035, -x + 0.035, v[1] - 0.07, v[1] + 0.07, v[2] - 0.045, v[2] + 0.045, 0xc49c4a, ps.length + 1));
    }
    parts.rough = G('rough');
    parts.rough.add(M(mergeParts(ps), FINISH.plumbing(), { name: 'rough-in' }));
    inner.add(parts.rough);
    parts.membrane = layerGroups.membrane;
    parts.layers = layerGroups;
  }
  ensureLayers();                         // always, hidden until setBuild / setPeel / layers, so parts.rough and parts.membrane exist

  // ---------- spray: ink streaks from the head down into the spray disc, and a damp patch under it ----------
  // UX round 2 (SK1): 30 streaks 16 mm wide (they were 18 at 5 mm, half a CSS pixel on a phone), and a damp patch
  // that shows: darker, stronger, lying on the pan's own slope, and kept to 0.9 of the spray disc (nothing wet by the valve)
  const N = 30;
  const sprayG = G('spray');
  inner.add(sprayG);
  sprayG.visible = false;
  parts.spray = sprayG;
  const streaks = new THREE.InstancedMesh(B(0.016, 0.17, 0.016), FINISH.spray(), N);
  streaks.frustumCulled = false; streaks.castShadow = false; streaks.receiveShadow = false; streaks.name = 'spray-streaks';
  sprayG.add(streaks);
  const damp = glowDecal(0x2f6f80, meta.spray.radius * 0.9, 1.6);
  damp.rotation.x = -Math.PI / 2;
  const floorAt = (x) => (tub ? 0.085 : meta.panTop - (W - x) * Math.tan(slope));
  // in the floor group, so it follows the pan's 2% slope and its threshold drop
  damp.position.set(meta.spray.centre[0] - W, tub ? 0.085 : 0.003, meta.spray.centre[1]);
  damp.name = 'spray-damp';
  floorG.add(damp);
  damp.visible = false;
  const seeds = [];
  {
    let s = 7;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const hp = meta.head.pos, src = meta.head.kind === 'rain' ? 0.075 : 0.05;
    for (let i = 0; i < N; i++) {
      const a = rnd() * Math.PI * 2, r0 = Math.sqrt(rnd()) * src, r1 = Math.sqrt(rnd()) * meta.spray.radius * 0.8, b = rnd() * Math.PI * 2;
      const start = new THREE.Vector3(hp[0] + Math.cos(a) * r0, hp[1] - 0.03, hp[2] + Math.sin(a) * r0);
      const cx = meta.spray.centre[0] + Math.cos(b) * r1, cz = meta.spray.centre[1] + Math.sin(b) * r1;
      const end = new THREE.Vector3(cx, floorAt(cx) + 0.065, cz);
      seeds.push({ start, end, phase: i / N + rnd() * 0.05 });
    }
  }
  let sprayOn = 0, sprayTime = 0;
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _d = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
  function placeStreaks() {
    const n = Math.round(N * Math.min(1, sprayOn));
    streaks.count = n;
    for (let i = 0; i < n; i++) {
      const sd = seeds[i], u = (sd.phase + sprayTime * 1.4) % 1;
      _d.subVectors(sd.end, sd.start);
      _p.copy(sd.start).addScaledVector(_d, u);
      _q.setFromUnitVectors(UP, _d.clone().normalize());
      _s.set(1, 0.7 + 0.6 * u, 1);
      _m.compose(_p, _q, _s);
      streaks.setMatrixAt(i, _m);
    }
    streaks.instanceMatrix.needsUpdate = true;
    damp.scale.setScalar(Math.max(0.001, Math.min(1, sprayOn)));
    sprayG.visible = sprayOn > 0.001;
    damp.visible = sprayG.visible;
  }

  // ---------- the gold ring that marks the valve ----------
  const ringMesh = M(new THREE.TorusGeometry(0.15, 0.009, 8, 40), FINISH.ring(), { name: 'valve-ring', cast: false, receive: false });
  {
    const v = meta.valve, n = v.wall === 'valve' ? [-1, 0, 0] : v.wall === 'head' ? [1, 0, 0] : [0, 0, 1];
    ringMesh.position.set(v.pos[0] + n[0] * 0.1, v.pos[1], v.pos[2] + n[2] * 0.1);
    ringMesh.userData.normal = new THREE.Vector3(...n);
  }
  ringMesh.visible = false;
  inner.add(ringMesh);
  parts.ring = ringMesh;
  let ringT = -1;

  // ------------------------------------------------------------------------------------------------
  // The kit api
  // ------------------------------------------------------------------------------------------------
  const tweens = new Map();
  const kit = {
    opts: o, W, D, group, inner, parts, stage: null, motion,
    get meta() { return meta; },
    enclosure: tub ? null : o.enclosure, threshold: tub ? null : o.threshold, build: 'finish', peel: 0,
    anchors: {},
  };
  const dirty = () => { if (kit.stage) { kit.stage.shadowsDirty(); kit.stage.invalidate(); } };
  // kit.check follows the scene: every setter's tween re-runs the read-back self-test when it lands (review 7)
  const recheck = () => { kit.check = kit.selfTest(); if (!kit.check.ok && o.check) console.error(`shower-kit: valve rule failed after a change (${kit.check.failed.join(', ')})`); };
  function tween(key, dur, fn, snap) {
    if (snap || !motion || dur <= 0) { tweens.delete(key); fn(1); dirty(); if (kit.check) recheck(); return; }
    tweens.set(key, { t: 0, dur, fn });
    dirty();
  }
  const toKit = (v) => v.applyMatrix4(inner.matrix);
  function refreshAnchors() {
    inner.updateMatrix();
    const a = kit.anchors;
    a.valve = toKit(new THREE.Vector3(...meta.valve.pos));
    a.head = toKit(new THREE.Vector3(...meta.head.pos));
    a.sprayCentre = toKit(new THREE.Vector3(meta.spray.centre[0], 0, meta.spray.centre[1]));
    a.stand = toKit(new THREE.Vector3(W + 0.12, 0, D + 0.30));   // DESIGN-SPEC 2.4 fix round: beside the entry, clear of the sight line to the ring
    a.entryMid = toKit(new THREE.Vector3((meta.entry[0][0] + meta.entry[1][0]) / 2, 0, D));
    a.dry = meta.dry ? toKit(new THREE.Vector3(meta.dry[0], 0, meta.dry[1])) : null;
  }
  refreshAnchors();

  // The self-test of shower-rules (e), run on positions read back from the built scene graph.
  kit.selfTest = () => {
    group.updateMatrixWorld(true);
    const invInner = new THREE.Matrix4().copy(inner.matrixWorld).invert();
    const local = (obj) => obj.getWorldPosition(new THREE.Vector3()).applyMatrix4(invInner);
    const v = local(anchorValve), h = local(anchorHead);
    const trim = valveG.children[0];
    const tb = new THREE.Box3().setFromObject(trim).applyMatrix4(invInner), tc = tb.getCenter(new THREE.Vector3());
    const wallOf = (p) => { const d = { head: Math.abs(p.x), valve: Math.abs(p.x - W), back: Math.abs(p.z) }; return Object.keys(d).sort((a, b) => d[a] - d[b])[0]; };
    const m2 = JSON.parse(JSON.stringify({ ...meta, options: undefined }));
    m2.valve.pos = [v.x, v.y, v.z];
    m2.valve.wall = wallOf(tc);
    m2.head.pos = [h.x, h.y, h.z];
    m2.head.wall = 'head';
    m2.spray.centre = [h.x + (meta.head.kind === 'rain' ? 0 : 0.25), h.z];
    if (!tub) {
      const encObj = kit.enclosure === 'pony' ? ponyG.userData.body : glassG.children[0];
      const eb = new THREE.Box3().setFromObject(encObj).applyMatrix4(invInner);
      m2.entry = [[eb.max.x, D], [W, D]];
      m2.entryWidth = W - eb.max.x;
      m2.enclosure = [{ kind: kit.enclosure, a: [Math.max(0, eb.min.x), D], b: [eb.max.x, D] }];
      // the trim must actually sit on the wall the layout says
      if (Math.abs(tc.x - (m2.valve.wall === 'valve' ? W : m2.valve.wall === 'head' ? 0 : tc.x)) > 0.06) m2.valve.wall = 'off-wall';
    } else {
      const sp = valveG.children.find((c) => c.name === 'spout');
      const sb = new THREE.Box3().setFromObject(sp).applyMatrix4(invInner);
      m2.spout.pos = [sb.min.x, sb.getCenter(new THREE.Vector3()).y, sb.getCenter(new THREE.Vector3()).z];
      m2.spout.wall = wallOf(new THREE.Vector3(sb.min.x, 0, sb.getCenter(new THREE.Vector3()).z));
    }
    const res = validateShower(m2);
    res.layout = validateShower(meta).ok;
    res.ok = res.ok && res.layout; res.pass = res.ok;
    return res;
  };

  kit.setEnclosure = (name, { snap = false } = {}) => {
    if (tub || (name !== 'glass' && name !== 'pony')) return kit;
    const next = layoutShower({ ...o, enclosure: name });
    const res = validateShower(next);
    if (o.check && !res.ok) throw new Error(`shower-kit: valve rule failed (${res.failed.join(', ')})`);
    const was = [meta, kit.enclosure];
    meta = next; kit.enclosure = name; refreshAnchors();
    // read back from the built meshes as well, before anything moves (the enclosure's x extent does not tween)
    const back = kit.selfTest();
    if (o.check && !back.ok) { [meta, kit.enclosure] = was; refreshAnchors(); throw new Error(`shower-kit: valve rule failed (${back.failed.join(', ')})`); }
    kit.check = back;
    const from = { ...enc }, to = { glass: name === 'glass' ? 1 : 0, pony: name === 'pony' ? 1 : 0 };
    tween('enclosure', 0.6, (k) => { enc.glass = from.glass + (to.glass - from.glass) * k; enc.pony = from.pony + (to.pony - from.pony) * k; applyEnclosure(); }, snap);
    return kit;
  };
  const thr = { k: o.threshold === 'curbless' ? 1 : 0 };
  function applyThreshold() {
    const k = thr.k;
    curbG.position.y = -0.11 * k; curbG.visible = k < 0.999;
    floorG.position.y = 0.012 + (-0.005 - 0.012) * k;
    glassG.position.y = 0.043 * (1 - k);
    if (tileRun && parts.pan && !layered) {
      const run = k >= 0.999;
      if (run && !runGeo) { plainGeo = parts.pan.geometry; runGeo = panRunGeo(); }
      if (runGeo) { parts.pan.geometry = run ? runGeo : plainGeo; parts.pan.userData.spareGeo = run ? plainGeo : runGeo; }   // spare: for disposers
    }
  }
  kit.setThreshold = (name, { snap = false } = {}) => {
    if (tub || (name !== 'curb' && name !== 'curbless')) return kit;
    meta = layoutShower({ ...o, enclosure: kit.enclosure, threshold: name }); kit.threshold = name; refreshAnchors();
    const from = thr.k, to = name === 'curbless' ? 1 : 0;
    tween('threshold', 0.4, (k) => { thr.k = from + (to - from) * k; applyThreshold(); }, snap);
    return kit;
  };
  if (!tub) applyThreshold();
  kit.setBench = (on, { snap = false } = {}) => {
    if (!parts.bench) return kit;
    const from = parts.bench.visible ? parts.bench.scale.y : 0, to = on ? 1 : 0;
    parts.bench.visible = true;
    tween('bench', 0.4, (k) => { const s = from + (to - from) * k; parts.bench.scale.set(1, Math.max(1e-3, s), 1); parts.bench.visible = s > 0.002; }, snap);
    return kit;
  };
  // build stage: 'rough' (studs and pipes), 'membrane' (backer + orange on the wet walls, valve wall still open), 'finish'
  kit.setBuild = (name) => {
    if (!['rough', 'membrane', 'finish'].includes(name)) return kit;
    if (name !== 'finish') ensureLayers();
    kit.build = name;
    const fin = name === 'finish';
    if (layersBuilt) {
      layerGroups.framing.visible = !fin || layered;
      parts.rough.visible = !fin;
      for (const n of wallNames) {
        const wet = n !== 'valve' || tub;
        if (wallMeshes.backer[n]) wallMeshes.backer[n].visible = fin ? layered : name === 'membrane' && wet;
        if (wallMeshes.membrane[n]) wallMeshes.membrane[n].visible = fin ? layered : name === 'membrane' && wet;
      }
      for (const k of ['framing', 'backer', 'membrane']) if (floorMeshes[k]) floorMeshes[k].visible = fin ? layered : (k === 'framing' || name === 'membrane');
    }
    walls.visible = fin;
    if (parts.caps) parts.caps.visible = fin;
    if (parts.pan) parts.pan.visible = fin;
    if (parts.pony) {
      const u = parts.pony.userData;
      if (u.membrane) u.membrane.visible = name === 'membrane';
      u.studs.visible = name === 'rough';
      u.body.visible = fin;
      parts.cap.visible = fin; u.glass.visible = fin;      // the cap and the glass on it go on last
    }
    if (parts.tub && !fin) parts.tub.visible = name === 'membrane' ? true : true;
    dirty();
    return kit;
  };
  // peel: 0 = layers aligned (looks finished), 1 = each layer stops short so all four show (finish shortest)
  kit.setPeel = (v, { snap = false } = {}) => {
    ensureLayers();
    if (!layered) {                         // the solid finish is replaced by a thin finish layer for good
      layered = true;
      while (walls.children.length) { const m = walls.children.pop(); m.geometry.dispose(); }
      if (runGeo) { runGeo.dispose(); plainGeo.dispose(); runGeo = null; }
      if (parts.pan) { floorG.remove(parts.pan); parts.pan.geometry.dispose(); parts.pan = null; }
      if (parts.caps) { inner.remove(parts.caps); parts.caps.geometry.dispose(); parts.caps = null; }
      buildLayerGeos(['finish']);
      kit.setBuild(kit.build);
    }
    const from = peelT, to = Math.max(0, Math.min(1, v));
    tween('peel', 0.8, (k) => { peelT = from + (to - from) * k; kit.peel = peelT; buildLayerGeos(['backer', 'membrane', 'finish']); }, snap);
    return kit;
  };
  kit.valveTurn = (v = 1) => { leverPivot.rotation.z = -rad(60) * Math.max(0, Math.min(1, v)); dirty(); return kit; };
  kit.spray = (v = 1) => { sprayOn = Math.max(0, Math.min(1, v)); placeStreaks(); if (kit.stage) kit.stage.invalidate(); return kit; };
  kit.ring = (on = true) => { ringMesh.visible = !!on; ringT = on ? 0 : -1; if (!motion) ringT = 99; ringMesh.scale.setScalar(1); dirty(); return kit; };
  kit.update = (dt = 0, time = 0, camera = null) => {
    let busy = false;
    for (const [k, tw] of tweens) {
      tw.t = Math.min(1, tw.t + dt / tw.dur);
      tw.fn(ease(tw.t));
      if (tw.t >= 1) { tweens.delete(k); recheck(); }
      busy = true;
    }
    if (busy && kit.stage) kit.stage.shadowsDirty();
    // kit.sprayStill = true (pricing, round 3): the streaks stay drawn where they are and the loop may sleep
    if (sprayOn > 0 && motion && !kit.sprayStill) { sprayTime += dt; placeStreaks(); busy = true; }
    if (ringMesh.visible) {
      if (camera) {   // half-way between the wall's normal and the camera, so it reads round without cutting into the wall
        ringMesh.updateWorldMatrix(true, false);
        const at = ringMesh.getWorldPosition(new THREE.Vector3());
        const toCam = camera.getWorldPosition(_p).sub(at).normalize();
        const nW = ringMesh.userData.normal.clone().transformDirection(inner.matrixWorld);
        ringMesh.lookAt(at.add(nW.add(toCam).normalize()));
      }
      if (ringT >= 0 && ringT < 1.8) {
        ringT += dt;
        ringMesh.scale.setScalar(1 + 0.22 * Math.sin(Math.min(1, ringT / 1.8) * Math.PI * 6) * (1 - ringT / 1.8));
        busy = true;
      } else ringMesh.scale.setScalar(1);
    }
    return busy;
  };
  kit.valveWorld = (target = new THREE.Vector3()) => anchorValve.getWorldPosition(target);
  kit.dryWorld = (target = new THREE.Vector3()) => {
    if (!meta.dry) return null;
    inner.updateWorldMatrix(true, false);
    return target.set(meta.dry[0], 0, meta.dry[1]).applyMatrix4(inner.matrixWorld);
  };
  kit.box = (target = new THREE.Box3()) => {
    const was = [sprayG.visible, ringMesh.visible];
    sprayG.visible = false; ringMesh.visible = false;
    target.makeEmpty();
    group.updateMatrixWorld(true);
    group.traverseVisible((m) => { if (m.isMesh && !m.isInstancedMesh && m !== damp) target.expandByObject(m, false); });
    [sprayG.visible, ringMesh.visible] = was;
    return target;
  };
  kit.cost = () => costOf(group);

  // the build stage and the starting states
  if (opts.build && opts.build !== 'finish') kit.setBuild(opts.build);
  else kit.setBuild('finish');
  if (opts.peel) kit.setPeel(opts.peel, { snap: true });
  if (opts.spray) kit.spray(opts.spray === true ? 1 : opts.spray);

  // ---------- refuse a shower that breaks the rule ----------
  const check = kit.selfTest();
  kit.check = check;
  if (o.check && !check.ok) throw new Error(`shower-kit: valve rule failed (${check.failed.join(', ') || 'layout'})`);
  group.userData.kit = kit;
  return group;
}

// The task's form: { group, parts, meta, check, kit }.
export function buildShower(opts = {}) {
  const group = makeShower(opts);
  const kit = group.userData.kit;
  return { group, parts: kit.parts, get meta() { return kit.meta; }, get check() { return kit.check; }, kit };
}

const kitOf = (s) => (s && s.kit) || (s && s.userData && s.userData.kit) || (s && s.selfTest ? s : null);
export function setSpray(shower, on = true) { const k = kitOf(shower); if (k) { k.spray(on === true ? 1 : on === false ? 0 : on); if (k.stage) k.stage.invalidate(); } return k; }
export function valvePosition(shower, target) { return kitOf(shower).valveWorld(target); }
export function dryPosition(shower, target) { return kitOf(shower).dryWorld(target); }
export function boundsOf(shower, target) { return kitOf(shower).box(target); }
// Hooks a shower into a stage: shadows and redraws follow its changes, and its animations run on the stage's loop.
export function bindShower(stage, shower) {
  const k = kitOf(shower);
  k.stage = stage;
  stage.onFrame((dt, time) => k.update(dt, time, stage.camera));
  return k;
}
// Draw calls and triangles this shower adds to a plain frame (visible meshes only).
export function costOf(root) {
  root = (root && root.group) || root;
  let calls = 0, tris = 0;
  root.traverseVisible((m) => {
    if (!m.isMesh) return;
    if (m.isInstancedMesh && m.count === 0) return;
    calls++;
    const g = m.geometry, n = g.index ? g.index.count : g.attributes.position.count;
    tris += (n / 3) * (m.isInstancedMesh ? m.count : 1);
  });
  return { calls, tris: Math.round(tris) };
}
