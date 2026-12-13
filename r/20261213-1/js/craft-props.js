// Small architectural models in metres, y up, front +z. Wall pieces start at the
// wall face, floor pieces at their feet. Each solid is one draw with per-part ink.
import * as THREE from 'three';
import { wash, glowDecal, hexV3, SURFACE } from './npr.js?v=3e922e6c';
import { mergeParts, T } from './world.js?v=5619d29e';

const HALF_PI = Math.PI / 2;
const TEAL = 0x037887, INK = 0x34363a, LINEN = 0xf7efdb, GOLD = 0xd4a853;
const metalColor = (finish) => finish === 'nickel' ? 0xb4c3c7 : finish === 'black' ? SURFACE.black.color : SURFACE.brass.color;
const block = (w, h, d, x, y, z, color) => ({ geo: new THREE.BoxGeometry(w, h, d), matrix: T(x, y, z), color });
const round = (r, h, x, y, z, color, bottom = r) =>
  ({ geo: new THREE.CylinderGeometry(r, bottom, h, 12), matrix: T(x, y, z), color });
const rod = (a, b, radius, color) => {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
  const dir = to.clone().sub(from);
  const geo = new THREE.CylinderGeometry(radius, radius, dir.length(), 8);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return { geo, matrix: new THREE.Matrix4().makeRotationFromQuaternion(turn).setPosition(from.lerp(to, 0.5)), color };
};

// mergeParts writes display-space colours. Keep the metal vertices contiguous so
// a new finish is a small buffer edit, with no shader, texture or geometry rebuild.
function model(name, pieces, { hardware, metal = [], cast = true, ...look } = {}) {
  const g = new THREE.Group();
  g.name = name;
  const tone = metalColor(hardware);
  const geo = mergeParts([...metal.map(p => ({ ...p, color: tone })), ...pieces], 0);
  const mat = wash(0xffffff, {
    vertexColors: true, partId: true, scale: 2.2, mottle: 0.65, gran: 0.55,
    pool: 0.4, gaps: 0.22, bleed: 0.65, ...look,
  });
  mat.userData.craft = true;
  const m = new THREE.Mesh(geo, mat);
  m.name = name + '-detail';
  m.castShadow = cast;
  m.receiveShadow = true;
  m.userData.metalVertices = metal.reduce((n, p) => n + p.geo.attributes.position.count, 0);
  g.add(m);
  return g;
}

// No shared materials or cached geometry. The quiz releases each entry itself
// on eviction. Other pages can release all of their props with one stage hook.
export function trackCraft(stage) {
  stage.onDispose(() => stage.scene.traverse(m => {
    if (!m.material?.userData?.craft) return;
    m.geometry.dispose();
    m.material.dispose();
  }));
}

// Origin at sill centre. The tiled returns fit the kit's 350 × 370 × 100 mm opening.
export function recessedNiche({ hardware = 'brass', lit = true } = {}) {
  const tile = 0xe7e4d8;
  const parts = [
    block(0.35, 0.37, 0.006, 0, 0.185, -0.095, 0x938f82),
    block(0.35, 0.012, 0.104, 0, 0.006, -0.042, tile),
    block(0.35, 0.009, 0.092, 0, 0.365, -0.046, tile),
  ];
  const metal = [];
  for (const side of [-1, 1]) {
    parts.push(block(0.009, 0.35, 0.092, side * 0.17, 0.186, -0.046, tile));
    metal.push(block(0.014, 0.37, 0.009, side * 0.179, 0.185, 0.003));
  }
  for (const y of [-0.003, 0.373]) metal.push(block(0.372, 0.012, 0.009, 0, y, 0.003));
  const glaze = [0xb9d0c8, 0xc8d9cf, 0x9ebfba];
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 3; i++) {
      parts.push(block(0.108, 0.084, 0.006, (i - 1) * 0.11, 0.056 + row * 0.087, -0.089, glaze[(i + row) % 3]));
    }
  }
  // Glazed soap and shampoo bottles, shoulders, paper labels and pump spouts.
  for (const [x, h, c] of [[-0.117, 0.158, 0xf5e9cc], [-0.039, 0.117, 0x306b68]]) {
    parts.push(round(0.032, h, x, 0.012 + h / 2, -0.042, c),
      round(0.014, 0.023, x, h + 0.0235, -0.042, c, 0.032),
      block(0.034, 0.037, 0.003, x, h * 0.55, -0.01, x < -0.1 ? TEAL : LINEN));
    metal.push(round(0.01, 0.021, x, h + 0.045, -0.042),
      block(0.034, 0.007, 0.012, x + 0.011, h + 0.059, -0.042));
  }
  for (let i = 0; i < 3; i++) {
    const y = 0.024 + 0.024 * i;
    parts.push(block(0.121, 0.023, 0.073, 0.084, y, -0.037, i === 1 ? 0xdbcdb1 : LINEN),
      rod([0.024, y, -0.003], [0.144, y, -0.003], 0.011, LINEN));
  }
  if (lit) parts.push(block(0.32, 0.011, 0.024, 0, 0.354, -0.027, 0xffefaf));
  const niche = model('recessed-niche', parts, { metal, hardware, cast: false });
  if (lit) {
    // Pigment on the tile, without a point light or an extra shadow pass.
    const glow = glowDecal(0xffd983, 0.21, 0.95);
    glow.name = 'niche-led';
    glow.material.userData.craft = true;
    glow.position.set(0, 0.335, -0.084);
    glow.scale.y = 0.82;
    niche.add(glow);
  }
  return niche;
}

// A real gap between each rib exposes the dark channel. The top is 5 mm above
// the origin, so it can sit on a sloped pan without coplanar surfaces.
export function linearDrain({ length = 0.72, hardware = 'nickel' } = {}) {
  const L = Number.isFinite(length) ? THREE.MathUtils.clamp(length, 0.12, 3) : 0.72;
  const n = Math.round(L / 0.035), pitch = L / n;
  const metal = [-1, 1].map(s => block(L, 0.004, 0.007, 0, 0.003, s * 0.0185));
  for (let i = 0; i <= n; i++) {
    const w = (i === 0 || i === n) ? 0.25 : 0.5;
    const x = i === 0 ? w / 2 : i === n ? n - w / 2 : i;
    metal.push(block(pitch * w, 0.003, 0.03, x * pitch - L / 2, 0.0035, 0));
  }
  return model('linear-drain', [block(L, 0.006, 0.044, 0, -0.002, 0, 0x191d20)],
    { metal, hardware, cast: false, streak: [0.3, 3], ink: 0.6 });
}

export function towelWarmer({ hardware = 'brass' } = {}) {
  const metal = [];
  for (const x of [-0.22, 0.22]) {
    metal.push(round(0.015, 0.68, x, 0.34, 0.069));
    for (const y of [0.06, 0.62]) {
      metal.push(rod([x, y, 0], [x, y, 0.069], 0.017), rod([x, y, 0], [x, y, 0.01], 0.029));
    }
  }
  for (const y of [0.04, 0.1, 0.16, 0.22, 0.37, 0.43, 0.49, 0.58, 0.64]) {
    metal.push(rod([-0.22, y, 0.069], [0.22, y, 0.069], 0.011));
  }
  // Two lengths of cotton wrap over the rail. A woven double stripe follows the hem.
  const cloth = [rod([-0.158, 0.493, 0.069], [0.105, 0.493, 0.069], 0.029, LINEN),
    block(0.263, 0.397, 0.016, -0.0265, 0.296, 0.046, 0xe5d6ba),
    block(0.263, 0.35, 0.018, -0.0265, 0.318, 0.095, LINEN)];
  for (const y of [0.175, 0.193]) cloth.push(block(0.263, 0.007, 0.002, -0.0265, y, 0.105, 0x749794));
  for (const x of [-0.132, 0.066]) cloth.push(round(0.01, 0.349, x, 0.318, 0.098, 0xf4e8cb));
  return model('towel-warmer', cloth, { hardware, metal, streak: [2.2, 0.55] });
}

export function waterproofSample() {
  // Stepped substrate, mortar, fleece sheet and a band folded through the inside corner.
  const sheet = SURFACE.membrane.color, tape = 0xffc665;
  const p = [
    block(0.5, 0.035, 0.33, 0, 0.0175, 0, 0xc69562),
    block(0.5, 0.018, 0.305, 0, 0.044, -0.0125, 0xb2ada4),
    block(0.5, 0.006, 0.28, 0, 0.056, -0.025, sheet),
    block(0.5, 0.266, 0.028, 0, 0.186, -0.151, 0xb2ada4),
    block(0.482, 0.244, 0.006, 0, 0.181, -0.134, sheet),
    block(0.482, 0.064, 0.004, 0, 0.091, -0.129, tape),
    block(0.482, 0.004, 0.064, 0, 0.061, -0.099, tape),
    block(0.054, 0.18, 0.004, -0.02, 0.213, -0.129, tape),
    block(0.145, 0.016, 0.18, -0.168, 0.071, 0.023, 0xe4d9c9),
    block(0.145, 0.18, 0.012, -0.168, 0.215, -0.125, 0xf6eee1),
  ];
  // Graduations every quarter inch, with a red witness mark at exactly 2 inches.
  const zero = 0.059, inch = 0.0254;
  p.push(block(0.09, 0.135, 0.01, 0.142, zero + 0.0675, -0.115, LINEN));
  for (let i = 0; i <= 12; i++) {
    const w = i === 8 ? 0.09 : i % 4 === 0 ? 0.042 : 0.02;
    p.push(block(w, i === 8 ? 0.005 : 0.002, 0.002, 0.097 + w / 2, zero + inch * i / 4, -0.109, i === 8 ? 0xb5392a : INK));
  }
  // The engraved 2″ is geometry, readable without fonts or a canvas texture.
  for (const y of [0.149, 0.166, 0.183]) p.push(block(0.023, 0.004, 0.002, 0.13, y, -0.109, INK));
  for (const s of [-1, 1]) p.push(block(0.004, 0.017, 0.002, 0.13 + s * 0.0095, 0.166 + s * 0.0085, -0.109, INK),
    block(0.004, 0.01, 0.002, 0.159 + s * 0.005, 0.179, -0.109, INK));
  return model('waterproof-sample', p);
}

export function floatingVanity({ hardware = 'black' } = {}) {
  const walnut = 0x785039;
  const p = [
    block(0.88, 0.28, 0.45, 0, 0.54, 0.225, walnut),
    block(0.88, 0.42, 0.02, 0, 0.61, 0.455, 0x523729),
  ];
  for (const s of [-1, 1]) p.push(block(0.02, 0.14, 0.45, s * 0.43, 0.75, 0.225, walnut));
  const metal = [];
  for (const y of [0.505, 0.715]) {
    for (let i = 0; i < 36; i++) {
      p.push(round(0.012, 0.199, (i - 17.5) * 0.024, y, 0.466, [0x936347, 0x86583a, 0x976a49][i % 3]));
    }
    metal.push(block(0.26, 0.012, 0.024, 0, y + 0.046, 0.489));
  }
  // A hole through the slab and an inward-facing porcelain bowl below its lip.
  const slab = new THREE.Shape();
  slab.moveTo(-0.45, 0); slab.lineTo(0.45, 0); slab.lineTo(0.45, -0.5); slab.lineTo(-0.45, -0.5); slab.closePath();
  const opening = new THREE.Path();
  opening.absellipse(0, -0.282, 0.23, 0.145, 0, Math.PI * 2, false);
  slab.holes.push(opening);
  p.push({ geo: new THREE.ExtrudeGeometry(slab, { bevelEnabled: false, depth: 0.03, curveSegments: 16 }),
    matrix: T(0, 0.82, 0, 0, -HALF_PI), color: 0xf4eee5 });
  const bowl = [[0.238, 0.822], [0.222, 0.77], [0.165, 0.731], [0.095, 0.718], [0.014, 0.716]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  p.push({ geo: new THREE.LatheGeometry(bowl, 32).scale(1, 1, 0.64), matrix: T(0, 0, 0.282), color: 0xe6ece8 });
  const neck = [[0.85, 0.068], [1.015, 0.068], [1.085, 0.095], [1.1, 0.185], [1.066, 0.243], [1.025, 0.245]]
    .map(([y, z]) => new THREE.Vector3(0, y, z));
  metal.push(round(0.02, 0.005, 0, 0.717, 0.282), round(0.025, 0.018, 0, 0.859, 0.068),
    { geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(neck), 20, 0.013, 10) },
    round(0.016, 0.02, 0, 1.022, 0.245), rod([0, 0.91, 0.068], [0.036, 0.91, 0.068], 0.014),
    rod([0.036, 0.91, 0.068], [0.059, 0.977, 0.068], 0.007));
  return model('floating-vanity', p, { hardware, metal, streak: [1.8, 0.45] });
}

export function laserScanTripod() {
  const p = [];
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI * 2 / 3;
    const at = (y) => {
      const r = 0.435 - 0.31 * y;
      return [Math.sin(angle) * r, y, Math.cos(angle) * r];
    };
    p.push(rod(at(0.03), at(0.72), 0.017, 0xbcc5c6), rod(at(0.64), at(1.18), 0.028, GOLD),
      rod(at(0.61), at(0.68), 0.033, INK), rod(at(0.004), at(0.075), 0.027, INK),
      rod([0, 0.47, 0], at(0.61), 0.009, INK));
  }
  p.push(round(0.017, 0.72, 0, 0.83, 0, INK), round(0.106, 0.042, 0, 1.18, 0, INK),
    round(0.084, 0.045, 0, 1.22, 0, 0xb8c6c6),
    block(0.182, 0.161, 0.15, 0, 1.323, 0, TEAL), block(0.185, 0.026, 0.155, 0, 1.405, 0, INK),
    block(0.043, 0.152, 0.025, 0, 1.34, 0.081, INK), block(0.012, 0.122, 0.004, 0, 1.34, 0.095, 0xb8ebbd),
    round(0.068, 0.041, 0, 1.438, 0, 0x215352), round(0.071, 0.009, 0, 1.44, 0, 0xb8ebbd),
    round(0.075, 0.02, 0, 1.467, 0, INK));
  // A roll of blue plans in a kraft tube, propped against the left leg.
  const tube = (y) => [-0.43 + 0.28 * y, y, -0.085 - 0.03 * y];
  p.push(rod(tube(0.015), tube(0.72), 0.054, 0xcda06c), rod(tube(0.016), tube(0.055), 0.058, INK),
    rod(tube(0.61), tube(0.653), 0.056, TEAL), rod(tube(0.72), tube(0.85), 0.047, 0x6097ae),
    rod(tube(0.85), tube(0.855), 0.043, LINEN), rod(tube(0.855), tube(0.858), 0.026, 0x3a6a79));
  return model('laser-scan-tripod', p, { gaps: 0.14 });
}

// A curved central rib with paired, tapering leaflets. One indexed surface per
// frond before merging keeps the individual silhouettes even on a small screen.
function fernFrond(span, height) {
  const points = [], indices = [];
  const mid = t => [span * t, height * t * (2.08 - 1.18 * t), 0];
  const quad = (a, b, c, d) => {
    const i = points.length / 3;
    points.push(...a, ...b, ...c, ...d);
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  for (let i = 0; i < 10; i++) {
    const t = i / 10, [x, y] = mid(t), [u, v] = mid(t + 0.1);
    quad([x, y, -0.004], [u, v, -0.004], [u, v, 0.004], [x, y, 0.004]);
    if (!i) continue;
    const w = (1 - t * t) * 0.073;
    for (const s of [-1, 1]) {
      quad([x, y, 0], [x + 0.018, y + 0.011, s * w * 0.6],
        [u + w * 0.56, v - w * 0.24, s * w], [u, v - 0.004, 0]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function cedarPlanter() {
  const p = [block(0.735, 0.28, 0.312, 0, 0.192, 0, 0x604335)];
  for (const s of [-1, 1]) {
    p.push(block(0.078, 0.05, 0.32, 0.308 * s, 0.025, 0, 0x755039),
      block(0.822, 0.028, 0.048, 0, 0.365, 0.17 * s, 0xca905c),
      block(0.045, 0.028, 0.292, 0.388 * s, 0.365, 0, 0xb97a4a));
    for (let i = 0; i < 3; i++) {
      const y = 0.1 + i * 0.101;
      p.push(block(0.794, 0.096, 0.021, 0, y, 0.167 * s, [0xa86945, 0xbf8154, 0xb87848][i]),
        block(0.031, 0.096, 0.314, 0.381 * s, y, 0, 0xa86840));
    }
  }
  for (const x of [-0.225, 0, 0.225]) for (let i = 0; i < 9; i++) {
    const tall = i % 3;
    p.push({ geo: fernFrond(0.295 - tall * 0.085, 0.23 + tall * 0.113),
      matrix: T(x, 0.326, 0, i * 2.4 + x * 6, 0, Math.sin(i + x * 3) * 0.18),
      color: [0x356954, 0x63895b, 0x93a86a][tall] });
  }
  return model('cedar-planter', p, { side: THREE.DoubleSide, ink: 0.58, scale: 3.5 });
}

// Dress the existing kit groups in place. Their visibility, transforms, wash,
// mirrors and the pan's 2% slope still belong to the page and the shower kit.
export function addShowerCraft(kit, { hardware = 'black', lit = true, warmer = false } = {}) {
  const { parts, meta, W, D } = kit;
  const replace = (slot, prop) => {
    // The kit owns the shared FINISH material. Only its old geometry is unique.
    for (const mesh of slot.children) mesh.geometry.dispose();
    slot.clear().add(prop);
  };
  if (parts.niche && meta.niche) {
    const n = meta.niche;
    const niche = recessedNiche({ hardware, lit });
    niche.scale.set(n.w / 0.35, n.h / 0.37, n.d / 0.1);
    niche.position.set(n.centre[0], n.sill, 0);
    replace(parts.niche, niche);
    if (warmer) {
      // Return the low valve wall toward the dry floor. The rail faces the room,
      // so it stays visible from the front and the valve remains reachable.
      const h = meta.tub ? 1 : meta.valve.pos[1] + 0.2;
      const wall = model('dry-return', [
        block(0.39, h, 0.10, W + meta.wallT + 0.195, h / 2, D - 0.05, 0xece6d8),
        block(0.39, 0.018, 0.104, W + meta.wallT + 0.195, h + 0.009, D - 0.05, INK),
      ]);
      const rack = towelWarmer({ hardware });
      rack.scale.x = 0.88;
      rack.position.set(W + 0.25, h - 0.8, D + 0.002);
      parts.niche.add(wall, rack);
      parts.warmer = rack;
    }
  }
  const dr = meta.drain;
  if (parts.drain && dr?.kind === 'linear') {
    const grate = linearDrain({ length: dr.z1 - dr.z0, hardware });
    grate.rotation.y = HALF_PI;
    grate.position.set(dr.x - W, 0, (dr.z0 + dr.z1) / 2);
    replace(parts.drain, grate);
  }
}

// FINISH.fixtures() is shared across builds. Edit only this kit's display-space
// colour buffers. The pony cap contains timber/quartz, channel (id 2) and glass.
const FIXTURES = new Set(['head', 'lever', 'valve-trim', 'spout', 'grab-bar', 'glass-hardware', 'tub-hardware', 'pony-cap']);
export function setShowerHardware(kit, hardware) {
  if (kit.hardware === hardware) return;
  const rgb = hexV3(metalColor(hardware));
  kit.inner.traverse(m => {
    if (!m.isMesh || (!m.userData.metalVertices && !FIXTURES.has(m.name))) return;
    const { color, aId } = m.geometry.attributes;
    const count = m.userData.metalVertices || color.count;
    for (let i = 0; i < count; i++) {
      if (m.name === 'pony-cap' && aId.getX(i) !== 2) continue;
      color.setXYZ(i, rgb.x, rgb.y, rgb.z);
    }
    color.needsUpdate = true;
  });
  kit.hardware = hardware;
}
