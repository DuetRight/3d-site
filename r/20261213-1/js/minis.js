// minis.js: the team miniatures for v2 (Angelo, Stan, Austin, Mariia, an unnamed crew member, Chopper, Dante).
// Design: v2/notes/minis.md (sections 2 to 5) and v2/DESIGN-SPEC.md 2.4. Notes on this kit: v2/notes/minis-kit.md.
//
// Storybook figures about 4.5 heads tall (head 22% of the height), the same height for all four people
// (but see `tall`), identity from silhouette (hair, beard, top, prop), two ink dot eyes and a smile. Hair is seeded.
// Every figure faces +z with its origin between the feet. Its own left is +x.
//
// Each figure is ONE skinned mesh with rigid weights (one bone per part), so a pose is a set of bone
// rotations and costs nothing to change. The engine's wash() has no skinning, so the wash material gets
// three.js's own skinning chunks inserted here (they are inert on anything that is not a SkinnedMesh).
// Props are one small merged mesh each, placed from the hand bone. Person: 2 draw calls, dog: 1.
//
//   makeMini(who, { pose, prop, scale, height, tall, face, material, idle, target, arm }) -> THREE.Group
//     arm ('auto' | 'left' | 'right', default 'auto'): which arm aims in 'point' and 'reach'; auto = the target's side
//     tall (true | a ratio, default off): the person's own height beside the others. Off, every figure is one height;
//       a page that stands two people side by side whose difference is known gives both `tall: true` (TEAM[who].tall).
//     group.userData.mini = { who, setPose(name, { t, target, prop, arm }), setProp(name), update(dt, time),
//                             wake(seconds), parts, pose, prop, setFaceAuto(px) }
//   makeDog('chopper' | 'dante', { pose: 'sit' | 'stand' | 'held', scale, material, idle }) -> THREE.Group
//   makeProp(name, { material, scale }) -> THREE.Mesh (a loose prop, origin at its grip)
//   addMinis(stage, list) -> { wake(seconds), add(fig), remove(fig), list }
import { THREE, M, rbox, clamp, motionOK } from './kit.js?v=5ce0975c';
import { wash, addHull, registerNpr, nprState } from './npr.js?v=3e922e6c';
import { mergeParts, T } from './world.js?v=5619d29e';

const PI = Math.PI;
const INK = 0x2c2b2e;
const WHITE = 0xf6f3ec;

// ---------------------------------------------------------------------------------------------
// Who is who. Colours are display-space hex (minis.md section 4). Proportions are fractions of the height.
// ---------------------------------------------------------------------------------------------
// Corrected from the measured headshots (minis.md section 0): skins in one narrow band, lighter than the look
// because the wash darkens (4.2); Angelo's hair one dark brown, no grey; Austin's own lit skin, a soft-black jaw
// beard, a lighter warm shirt, build 1.03, no logo; only Angelo and Stan wear the DuetRight logo; no glasses.
// Two pigments were then set by measuring the render (median of skin pixels, minis.md 4.2 rule 4): Austin's
// #f8c4a2 rendered L* 80 against his own lit photo's 72, so #ecb996 (same golden undertone); the crew's #f4c5aa
// rendered L* 63 under its cap's shadow, darker than every named person, so #ffd6be (and a smaller, higher brim).
export const TEAM = {
  angelo: { label: 'Angelo', hair: 'mop', hairColor: 0x2b1e17, skin: 0xf5c5ae, top: 'tee-short', topColor: 0x34363a, logo: true,
            legs: 0xb48f5c, shoes: 0x5a3b27, build: 0.97, shoulder: 0.135, smile: 'wide', prop: 'folder', seed: 7 },
  // tall: Stan is the taller of the two founders (Angelo, 2026-12-10: "Stan is actually taller than Angelo, and that's
  // good to show the difference"). Their heights are not on file, so 1.13 is a clear storybook step, not a measurement.
  stan:   { label: 'Stan', hair: 'quiff', hairColor: 0x6a452e, skin: 0xfdcdba, top: 'tee-long', topColor: 0x34363a, logo: true, ears: true,
            legs: 0xb48f5c, shoes: 0x5a3b27, build: 1.0, shoulder: 0.14, beltTape: true, smile: 'grin', prop: 'tablet', seed: 11, tall: 1.13 },
  austin: { label: 'Austin', hair: 'short', hairColor: 0x2b2826, skin: 0xecb996, top: 'shirt', topColor: 0x5a4e46, logo: false, ears: true,
            legs: 0x3c4656, shoes: 0x4a3326, build: 1.03, shoulder: 0.138, beard: 'jaw', beardColor: 0x352d27, smile: 'soft',
            prop: 'phone', seed: 5 },
  mariia: { label: 'Mariia', hair: 'long-wavy', hairColor: 0x8a5a3d, hair2: 0xa9734d, part: 0x6b4433, skin: 0xffdac8, top: 'blazer', topColor: 0x262b3d,
            inner: WHITE, legs: 0x2f3340, shoes: 0xf3efe7, belt: 0x2f3340, build: 0.93, shoulder: 0.125, smile: 'soft',
            prop: 'camera', seed: 3 },
};
// The one unnamed figure (DESIGN-SPEC 2.4): a cap instead of hair, charcoal tee, khaki, knee pads, no beard, no logo.
// Its skin is never darker than the named people's (minis.md section 7, risk 3).
export const CREW = { label: 'Crew', hair: 'cap', hairColor: 0x3b2c22, cap: 0x34363a, skin: 0xffd6be, top: 'tee-short', topColor: 0x34363a,
                      logo: false, legs: 0xb48f5c, shoes: 0x5a3b27, build: 1.0, shoulder: 0.135, kneePads: true, padColor: 0x4d5056,
                      smile: 'soft', prop: 'trowel', seed: 19 };
export const DOGS = {
  chopper: { label: 'Chopper', coat: 0x2e2a28, tan: 0xa0643a, collar: 0xc9ccce, nose: 0x3a2a22 },
  dante:   { label: 'Dante', fur: 0xefe9df, muzzle: 0xe6dfd3, patch: 0x8c7f72, collar: 0xa9794f },
};
export const POSES = ['stand', 'wave', 'point', 'hold-tablet', 'hold-folder', 'hold-phone', 'hold-camera', 'hold-dog', 'kneel', 'reach'];
export const POSE_ALIASES = { 'kneel-with-trowel': 'kneel', 'reach-valve': 'reach' };
export const PROPS = ['tablet', 'folder', 'phone', 'camera', 'tape', 'trowel'];
const POSE_PROP = { 'hold-tablet': 'tablet', 'hold-tablet-wave': 'tablet', 'hold-folder': 'folder', 'hold-phone': 'phone', 'hold-camera': 'camera', 'hold-dog': null, kneel: 'trowel' };

// ---------------------------------------------------------------------------------------------
// Materials. One shared wash for every figure (vertex colours + part ids), one for props, one skinned hull.
// ---------------------------------------------------------------------------------------------
function skinPatch(src) {
  const out = src
    .replace('#include <common>', '#include <common>\n#include <skinning_pars_vertex>')
    .replace('#include <defaultnormal_vertex>', '#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <defaultnormal_vertex>')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n#include <skinning_vertex>');
  if (!out.includes('skinning_vertex') || !out.includes('skinnormal_vertex') || !out.includes('skinning_pars_vertex')) {
    throw new Error('minis: the engine shader changed; skinning could not be added');
  }
  return out;
}
const MAT = {};
function figWash() {
  if (!MAT.fig) {
    MAT.fig = wash(0xffffff, { vertexColors: true, partId: true, border: 0, mottle: 0.7, gran: 0.5, scale: 2.0, settle: 0.3,
                               bleed: 0.8, pool: 0, gaps: 0, soft: 0.06, ink: 0.9, lowEdge: 0 });
    MAT.fig.vertexShader = skinPatch(MAT.fig.vertexShader);
    MAT.fig.needsUpdate = true;
  }
  return MAT.fig;
}
function propWash() {
  if (!MAT.prop) MAT.prop = wash(0xffffff, { vertexColors: true, partId: true, mottle: 0.5, gran: 0.5, scale: 3.0, settle: 0.2,
                                             bleed: 0.6, pool: 0.5, gaps: 0.3, soft: 0.04, ink: 0.9 });
  return MAT.prop;
}
// The engine's low-tier hull material, cloned with skinning. Its uniforms object is shared, so U stays live.
function hullSkin() {
  if (!MAT.hull) {
    const probe = addHull(new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01)), 1.4);
    const base = probe.material;
    const m = new THREE.ShaderMaterial({
      uniforms: base.uniforms, defines: { ...base.defines }, vertexShader: skinPatch(base.vertexShader),
      fragmentShader: base.fragmentShader, side: THREE.BackSide,
    });
    MAT.hull = registerNpr(m);
  }
  return MAT.hull;
}
function stdFig() {
  if (!MAT.std) { MAT.std = M(0xffffff, { r: 0.82 }); MAT.std.vertexColors = true; }
  return MAT.std;
}

// display-space colours (what mergeParts writes) to linear, for MeshStandardMaterial
function toLinear(geo) {
  const c = geo.attributes.color;
  const f = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  for (let i = 0; i < c.array.length; i++) c.array[i] = f(c.array[i]);
  c.needsUpdate = true;
}
// smooth normals for the hull (the engine's own routine is private; same rule: average by position)
function smoothN(geo) {
  const P = geo.attributes.position, N = geo.attributes.normal, acc = new Map();
  const key = (i) => `${Math.round(P.getX(i) * 1e4)},${Math.round(P.getY(i) * 1e4)},${Math.round(P.getZ(i) * 1e4)}`;
  for (let i = 0; i < P.count; i++) { const k = key(i), a = acc.get(k) || [0, 0, 0]; a[0] += N.getX(i); a[1] += N.getY(i); a[2] += N.getZ(i); acc.set(k, a); }
  const out = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; out[i * 3] = a[0] / l; out[i * 3 + 1] = a[1] / l; out[i * 3 + 2] = a[2] / l; }
  geo.setAttribute('nprN', new THREE.BufferAttribute(out, 3));
}

// ---------------------------------------------------------------------------------------------
// Geometry helpers (unit height; the whole figure is scaled by `height` when merged)
// ---------------------------------------------------------------------------------------------
function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const sph = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
const cap = (r, len, cs = 2, rs = 8) => new THREE.CapsuleGeometry(r, Math.max(0.0001, len), cs, rs);
const flat = (w, h, d) => new THREE.BoxGeometry(w, h, d);                 // tiny parts: 12 triangles
const cyl = (rt, rb, h, rs = 12) => new THREE.CylinderGeometry(rt, rb, h, rs);
const box = (w, h, d, r) => rbox(w, h, d, r ?? Math.min(w, h, d) * 0.3, 1);
const S3 = (x, y, z) => [x, y, z];

// Builds a skinned figure from parts [{ geo, m (Matrix4), c (hex), id, bone }] and bones
// [{ name, parent, at: [x, y, z] (absolute, unit height) }].
function skinned(parts, boneDefs, h, material) {
  const S = new THREE.Matrix4().makeScale(h, h, h);
  const geo = mergeParts(parts.map((p) => ({ geo: p.geo, matrix: S.clone().multiply(p.m), color: p.c, id: p.id })), 0);
  const index = new Map(boneDefs.map((b, i) => [b.name, i]));
  const nV = geo.attributes.position.count;
  const si = new Uint16Array(nV * 4), sw = new Float32Array(nV * 4);
  let o = 0;
  for (const p of parts) {
    const n = p.geo.attributes.position.count, bi = index.get(p.bone) ?? 0;
    for (let i = 0; i < n; i++) { si[(o + i) * 4] = bi; sw[(o + i) * 4] = 1; }
    o += n;
    if (p.geo.type !== 'RoundedBoxGeometry') p.geo.dispose();          // kit's rbox geometries are cached: leave them
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  const bones = boneDefs.map((b) => { const bone = new THREE.Bone(); bone.name = b.name; return bone; });
  boneDefs.forEach((b, i) => {
    const parent = b.parent ? boneDefs[index.get(b.parent)] : null;
    bones[i].position.set((b.at[0] - (parent ? parent.at[0] : 0)) * h, (b.at[1] - (parent ? parent.at[1] : 0)) * h, (b.at[2] - (parent ? parent.at[2] : 0)) * h);
    bones[i].userData.rest = bones[i].position.clone();
    if (parent) bones[index.get(b.parent)].add(bones[i]);
  });
  const std = material === 'standard';
  if (std) toLinear(geo); else smoothN(geo);
  const body = new THREE.SkinnedMesh(geo, std ? stdFig() : figWash());
  body.add(bones[0]);
  body.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  body.bind(skeleton);
  body.castShadow = true; body.receiveShadow = true; body.frustumCulled = false;
  let hull = null;
  if (!std) {
    hull = new THREE.SkinnedMesh(geo, hullSkin());
    hull.bind(skeleton, body.bindMatrix);
    hull.castShadow = false; hull.receiveShadow = false; hull.frustumCulled = false;
    hull.userData.nprHull = true;
    hull.visible = !!nprState.direct;
  }
  const byName = {};
  bones.forEach((b) => { byName[b.name] = b; });
  return { body, hull, skeleton, bones: byName, geo };
}

// ---------------------------------------------------------------------------------------------
// People
// ---------------------------------------------------------------------------------------------
const HEAD_Y = 0.865, HEAD_R = 0.105;
function headZ(x, y, r = HEAD_R) { const dy = (y - HEAD_Y) / 1.05; return Math.sqrt(Math.max(0, r * r - x * x - dy * dy)); }

// Austin's beard as one patch on a head-shaped ellipsoid (centred on the head, unit height): its upper edge is a
// curve, 0.794 under the mouth rising to 0.87 at the ears where it meets the hair (the sideburn), and its lower
// edge runs from the jaw under each ear (0.80) to 0.014 H under the chin (0.741). A plane-cut shell gave a straight
// edge and, from the side, read as a mask pulled down.
function beardGeo(cols = 18, rows = 7) {
  const R = [0.108 * 1.02, 0.108 * 1.15, 0.108];                 // ellipsoid radii x, y, z (a little off the face)
  const pos = [], idx = [];
  for (let j = 0; j <= cols; j++) {
    const phi = (0.09 + 0.82 * (j / cols)) * PI, c = Math.abs(Math.cos(phi)), a = c * c;   // stops just in front of the ears; c: 1 at the ears, 0 at the chin front
    const sm = (e0, e1) => { const t = clamp((c - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
    // minis.md's edge (0.794 under the mouth, about 0.82 mid-cheek, 0.842 by the ear), plus a narrow sideburn that
    // rises to the hair (0.87) just in front of each ear. Tried and dropped: the edge high along the whole cheek
    // (0.837 mid-cheek) covered the cheeks, a mask from the front and a black box from the side.
    const top = 0.794 + 0.006 * sm(0.15, 0.45) + 0.042 * c ** 1.3 + 0.032 * sm(0.82, 0.97), bot = 0.741 + (0.8 - 0.741) * a;
    for (let i = 0; i <= rows; i++) {
      const y = top + (bot - top) * (i / rows), dy = clamp((y - HEAD_Y) / R[1], -1, 1), rho = Math.sqrt(1 - dy * dy);
      pos.push(-Math.cos(phi) * rho * R[0], y - HEAD_Y, Math.sin(phi) * rho * R[2] + (1 - a) * 0.004);
    }
  }
  for (let j = 0; j < cols; j++) for (let i = 0; i < rows; i++) {
    const A = j * (rows + 1) + i, B = A + rows + 1;
    idx.push(A, A + 1, B, B, A + 1, B + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal, P = g.attributes.position;            // face outward
  if (n.getX(rows * 4) * P.getX(rows * 4) + n.getZ(rows * 4) * P.getZ(rows * 4) < 0) { g.setIndex(idx.map((_, k) => idx[k - (k % 3) + [0, 2, 1][k % 3]])); g.computeVertexNormals(); }
  return g;
}

// UX round 2: a scalp whose lower edge is a hairline, not a level rim. edge: [[azimuth from the front (rad),
// absolute height], ...], symmetric, linear between keys; the shell covers everything above that curve. A tilted
// sphere cap has a level, even edge all round, and at a 33 px head that read as a knit cap (Angelo walk 2): a
// hairline dips at the temples, comes down in front of the ears and lifts over them. The shell thins to r0 at the
// edge (hair lies on the skin there; a thick level rim is a beanie's), and `bumps` [[dx, dy, dz, amount, width]]
// raise the volume in one surface (separate lobes drew ink rings and read as a beret on top).
function scalpGeo(r, sy, edge, { r0 = r, bumps = [] } = {}, cols = 32, rows = 9) {
  const at = (a) => {
    for (let k = 1; k < edge.length; k++) if (a <= edge[k][0]) { const [a0, y0] = edge[k - 1], [a1, y1] = edge[k]; return y0 + (y1 - y0) * ((a - a0) / (a1 - a0)); }
    return edge[edge.length - 1][1];
  };
  const B = bumps.map(([x, y, z, amt, w]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, amt, w]; });
  const pos = [], idx = [];
  for (let j = 0; j <= cols; j++) {
    const phi = -PI + (2 * PI * j) / cols, th = Math.acos(clamp((at(Math.abs(phi)) - HEAD_Y) / (r0 * sy), -1, 1));
    for (let i = 0; i <= rows; i++) {
      const u = i / rows, t = th * u, dx = Math.sin(t) * Math.sin(phi), dy = Math.cos(t), dz = Math.sin(t) * Math.cos(phi);
      let rr = r + (r0 - r) * u * u * u;
      for (const [bx, by, bz, amt, w] of B) { const a = Math.acos(clamp(dx * bx + dy * by + dz * bz, -1, 1)) / w; rr += amt * Math.exp(-a * a) * (1 - u ** 4); }
      pos.push(rr * dx, rr * sy * dy, rr * dz);
    }
  }
  for (let j = 0; j < cols; j++) for (let i = 0; i < rows; i++) { const A = j * (rows + 1) + i, B = A + rows + 1; idx.push(A, B, A + 1, A + 1, B, B + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const k = (cols / 2) * (rows + 1) + rows, n = g.attributes.normal, P = g.attributes.position;   // the front edge: face outward
  if (n.getX(k) * P.getX(k) + n.getY(k) * P.getY(k) + n.getZ(k) * P.getZ(k) < 0) { g.setIndex(idx.map((_, q) => idx[q - (q % 3) + [0, 2, 1][q % 3]])); g.computeVertexNormals(); }
  return g;
}

function hairParts(cfg, add) {
  const hc = cfg.hairColor, R = rng(cfg.seed || 1), cy = HEAD_Y;
  // a scalp shell `len` (share of a sphere from the top) tilted back by `tilt`: the front hairline rises
  // to r cos(len - tilt) above the head centre, the back drops to r cos(len + tilt), the sides stay at r cos(len)
  const shell = (r, tilt, len) => new THREE.SphereGeometry(r, 14, 6, 0, PI * 2, 0, PI * len).rotateX(-tilt);
  const lobe = (r, x, y, z, s3, c = hc, id = 14, bone = 'hair', rz = 0) => add(sph(r), T(x, y, z, 0, 0, rz, s3), c, id, bone);
  // corrected recipes (minis.md section 2, measured from the headshots): every hairline at 0.925 H or higher, so
  // each figure has a forehead; positions below are absolute heights (unit figure), curls are small spheres
  const curl = (r, x, y, z, s3, c = hc, id = 14, bone = 'hair') => add(sph(r, 8, 5), T(x, y, z, 0, 0, 0, s3), c, id, bone);
  // the back of the head down to the nape (y about 0.78), behind the ears: a tilted shell alone leaves the lower
  // back of the skull bare from the side (seen in the engine at a 80 degree turn)
  const nape = (r, end = 0.78) => add(new THREE.SphereGeometry(r, 12, 5, PI * 1.08, PI * 0.84, PI * 0.3, PI * 0.78 - PI * 0.3).scale(1, 1.05, 1),
    T(0, cy + (end - (cy - r * 1.05 * Math.cos(PI * 0.22))), 0), hc, 14, 'hair');
  if (cfg.hair === 'mop') {
    // Angelo: eighteen small curls in a wide, low cloud, parted (nothing at x = 0 on the hairline, so the forehead
    // is open), fuller on his own left (+x). One dark brown: no grey. No strand capsules (antennae, horns).
    const j = () => (R() - 0.5) * 0.012;
    const S = S3(1.15, 0.9, 1.0);
    // the shells are a little larger than the skull (scaled 1.05 in y, like the head) so the scalp never shows
    add(shell(0.114, 0.6, 0.5).scale(1, 1.05, 1), T(0, cy, 0), hc, 14, 'hair');                // front edge 0.93, back at the nape 0.80
    nape(0.113);
    curl(0.034, j(), 0.965 + j(), 0.01, S);                                                     // halo: one on top, five down each side
    const halo = [[0.061, 0.956, 0.035], [0.111, 0.929, 0.037], [0.140, 0.891, 0.038], [0.143, 0.848, 0.037], [0.119, 0.808, 0.032]];
    for (const s of [1, -1]) {
      halo.forEach(([x, y, r], i) => curl(r, s * x + j(), y + j(), (i % 2 ? -0.045 : -0.012) + (i === 0 ? 0.02 : 0) + j() * 0.5, S));   // beside the head, not in front of it (in front, they shaded his cheeks: L* 63 against 79 on the forehead)
      curl(0.028, s * 0.048 + j(), 0.948 + j(), 0.060, S);                                      // the hairline pair either side of the part
      curl(0.040, s * 0.070 + j(), 0.850 + j(), -0.085, S);                                     // back
    }
    curl(0.042, j(), 0.900 + j(), -0.100, S);
    curl(0.024, 0.172 + j(), 0.922 + j(), -0.010, S);                                           // two more on his left: fuller, uneven
    curl(0.024, 0.100 + j(), 0.975 + j(), -0.015, S);
  } else if (cfg.hair === 'quiff') {
    // Stan: short and tapered off a raised hairline (front edge 0.933, sides 0.879 just above the ears), and the
    // quiff brushed up at the front, sitting above the hairline so it shows (never a bowl cut)
    // UX round 2: at a 30 to 36 px head the old level shell in near-black read as a cap (the crew figure's sign).
    // Now a hairline (temples, short sideburns in front of the ears, lifted over them) in a clear brown, and the
    // quiff raised in the same shell above the brow (a separate lobe drew an ink ring: a beret on top).
    add(scalpGeo(0.114, 1.07, [[0, 0.936], [0.32, 0.938], [0.62, 0.942], [1.0, 0.912], [1.3, 0.868], [1.45, 0.866], [1.62, 0.892], [1.95, 0.872], [2.5, 0.83], [PI, 0.80]],
                 { r0: 0.107, bumps: [[0.04, 0.88, 0.44, 0.026, 0.68], [0.0, 0.98, 0.10, 0.018, 0.85]] }),     // the quiff, up off the brow, then smooth crown volume behind it
        T(0, cy, 0), hc, 14, 'hair');
    nape(0.111);
  } else if (cfg.hair === 'short') {
    // Austin: soft-black hair off a high hairline (front edge 0.93). No sideburn capsules (headphones). Measured by
    // eye in the engine: two matching curls side by side read as sunglasses pushed up, so the front is one uneven
    // wave, off-centre.
    // UX round 2: the level shell read as a beanie at a 33 px head. Now a hairline (temples, down to the beard's
    // sideburn in front of each ear, lifted over the ears) and thick hair standing above the dome, uneven.
    add(scalpGeo(0.113, 1.06, [[0, 0.93], [0.3, 0.934], [0.6, 0.944], [1.0, 0.91], [1.3, 0.87], [1.45, 0.87], [1.62, 0.89], [1.95, 0.872], [2.5, 0.83], [PI, 0.80]],
                 { r0: 0.107, bumps: [[-0.2, 0.75, 0.62, 0.032, 0.4], [0.25, 0.8, 0.5, 0.024, 0.38], [0, 1, 0.05, 0.026, 0.5], [-0.5, 0.85, 0.1, 0.018, 0.33], [0.5, 0.82, -0.1, 0.018, 0.33]] }),
        T(0, cy, 0), hc, 14, 'hair');                                                         // thick, uneven top: an off-centre front wave and tufts
    nape(0.111);
  } else if (cfg.hair === 'long-wavy') {
    // Mariia: centre part and an open forehead (no fringe); an A-line of staggered curls each side, widest at the
    // chest, every third curl and the ends lighter; a back panel with end curls
    const h2 = cfg.hair2 ?? hc;
    add(shell(0.116, 0.55, 0.5).scale(1, 1.06, 1), T(0, cy, 0), hc, 14, 'hair');               // front edge 0.93
    add(cap(0.004, 0.035).rotateX(-1.0), T(0, 0.961, 0.061), cfg.part ?? hc, 14, 'hair');     // the part: one short dark line from the hairline back over the top
    const side = [[0.108, 0.900, 0.040], [0.124, 0.850, 0.042], [0.116, 0.800, 0.040], [0.132, 0.750, 0.041], [0.124, 0.700, 0.038], [0.138, 0.655, 0.034]];
    for (const s of [1, -1]) {
      const b = s > 0 ? 'curtainL' : 'curtainR';
      side.forEach(([x, y, r], i) => {
        const z = 0.020 + (0.025 * i) / (side.length - 1);                                     // temple to chest, in front of the shoulder
        const light = i % 3 === 2 || i === side.length - 1;
        curl(r, s * (x + (i % 2 ? 0.006 : -0.004)), y, z, S3(1, 1, 0.65), light ? h2 : hc, 14, i < 2 ? 'hair' : b);
        // an outer, staggered row behind it: volume, so the curls read as a mass of hair and not as two braids
        if (i % 2 === 0 || i === side.length - 1) curl(r * 0.92, s * (x + 0.036), y - 0.022, z - 0.03, S3(1, 1.05, 0.7), i % 4 === 0 ? h2 : hc, 14, i < 2 ? 'hair' : b);
      });
      curl(0.04, s * 0.09, 0.936, -0.008, S3(1.1, 0.85, 1.0));                                 // volume each side of the part (higher, they read as two bumps)
    }
    add(cap(0.10, 0.16, 3, 10), T(0, 0.76, -0.065, 0, 0, 0, S3(1, 1, 0.5)), hc, 14, 'hair');     // back panel
    for (let i = 0; i < 5; i++) curl(0.036, (i - 2) * 0.05, 0.63, -0.065, S3(1, 1, 0.7), i % 2 ? hc : h2, 14);
  } else if (cfg.hair === 'cap') {
    // a ball cap: crown, button and a forward brim (no one else wears headwear)
    add(sph(0.103), T(0, cy - 0.004, -0.014, 0, 0, 0, S3(1.05, 1, 1.03)), cfg.hairColor, 14, 'hair');   // short hair under the cap
    // worn a little higher, brim tipped up: with the forehead the faces now have, a low brim shaded the face so
    // the crew figure measured darker than every named person (L* 66 against 71 to 80)
    add(shell(0.118, 0.28, 0.44), T(0, cy + 0.016, -0.002), cfg.cap, 24, 'hair');
    lobe(0.012, 0, cy + 0.132, 0.0, S3(1, 0.6, 1), cfg.cap, 24);
    add(cyl(0.08, 0.08, 0.014, 16).scale(1, 1, 0.68), T(0, cy + 0.066, 0.1, 0, 0.45), cfg.cap, 25, 'hair');              // brim, short and tipped up
  }
}

function personParts(cfg) {
  const parts = [];
  const add = (geo, m, c, id, bone) => { parts.push({ geo, m, c, id, bone }); };
  const B = cfg.build ?? 1, sh = cfg.shoulder ?? 0.135, top = cfg.topColor, skin = cfg.skin;
  // legs, knees, shoes
  for (const s of [1, -1]) {
    const L = s > 0 ? 'L' : 'R', x = s * 0.056;
    add(cap(0.047, 0.17), T(x, 0.34, 0), cfg.legs, s > 0 ? 2 : 3, 'leg' + L);
    add(cap(0.043, 0.16), T(x, 0.145, 0), cfg.legs, s > 0 ? 2 : 3, 'knee' + L);
    add(box(0.088, 0.052, 0.15, 0.022), T(x, 0.026, 0.022), cfg.shoes, 1, 'foot' + L);
    if (cfg.kneePads) add(flat(0.075, 0.07, 0.03), T(x, 0.235, 0.04), cfg.padColor, 26, 'knee' + L);
  }
  add(sph(0.1), T(0, 0.43, 0, 0, 0, 0, S3(1.1 * B, 0.6, 0.68)), cfg.legs, 4, 'hip');
  add(cyl(0.113, 0.113, 0.03, 14), T(0, 0.455, 0, 0, 0, 0, S3(B * 1.02, 1, 0.65)), cfg.belt ?? cfg.shoes, 5, 'hip');
  if (cfg.beltTape) add(flat(0.04, 0.04, 0.026), T(-0.112 * B, 0.452, 0.035, -0.5), 0xffbb2f, 23, 'hip');
  // torso
  add(cap(0.115, 0.09, 3, 10), T(0, 0.585, 0, 0, 0, 0, S3(1.05 * B, 1, 0.62)), top, 6, 'spine');
  if (cfg.top === 'blazer') {
    add(cyl(0.12, 0.124, 0.07, 14), T(0, 0.465, 0, 0, 0, 0, S3(1.05 * B, 1, 0.66)), top, 6, 'spine');                  // blazer hem over the hips
    add(new THREE.ConeGeometry(0.052, 0.13, 3).rotateX(PI).rotateY(PI / 3), T(0, 0.675, 0.052, 0, -0.18, 0, S3(1, 1, 0.35)), cfg.inner, 21, 'spine'); // the white V
  }
  if (cfg.top === 'shirt') {
    for (const s of [1, -1]) add(new THREE.ConeGeometry(0.024, 0.045, 3), T(s * 0.03, 0.718, 0.058, s * 0.5, 2.5, s * 0.5), top, 20, 'spine');  // collar points
    add(flat(0.008, 0.2, 0.006), T(0, 0.6, 0.071), 0x2a2321, 21, 'spine');                                           // placket line
  }
  if (cfg.logo) {
    // the DuetRight print (Angelo and Stan only): one white dash on the wearer's LEFT chest (+x) from x 0.012, at
    // y 0.655, 0.085 wide and 0.012 tall, its first 0.014 split off as the icon (minis.md 4.4; it was a short
    // name-tag block). Three pieces, each laid on the curved chest so the outer end does not stand off it.
    const y = 0.655, rr = Math.sqrt(0.115 * 0.115 - (y - 0.63) * (y - 0.63));          // the torso capsule's top cap at this height
    const a = rr * 1.05 * B, bz = rr * 0.62;
    for (const [x0, w] of [[0.012, 0.014], [0.03, 0.034], [0.064, 0.033]]) {
      const x = x0 + w / 2, z = bz * Math.sqrt(Math.max(0, 1 - (x / a) ** 2));
      const ry = Math.atan2(bz * bz * x, a * a * Math.max(z, 1e-3));
      add(flat(w, 0.012, 0.006), T(x, y, z + 0.001, ry, -0.2), WHITE, 17, 'spine');
    }
  }
  // neck and head (one id: no line across the neck), face: eyes 0.857, a forehead of 0.055 H or more above them
  add(cyl(0.037, 0.042, 0.07, 10), T(0, 0.752, -0.004), skin, 13, 'neck');
  add(sph(HEAD_R, 14, 10), T(0, HEAD_Y, 0, 0, 0, 0, S3(1, 1.05, 1)), skin, 13, 'neck');
  for (const s of [1, -1]) {
    const ex = s * 0.036, ey = 0.857;
    add(sph(0.012, 6, 4), T(ex, ey, headZ(ex, ey) + 0.0015, 0, 0, 0, S3(1, 1.15, 0.55)), INK, 15, 'neck');
    if (cfg.ears) add(sph(0.016, 8, 6), T(s * 0.104, 0.86, -0.004, 0, 0, 0, S3(0.6, 1, 0.8)), skin, 13, 'neck');   // small ears (Stan, Austin)
  }
  if (cfg.beard) {
    // Austin: a neat band along the jaw: its top edge runs from the ears down to 0.794 under the mouth, so
    // cheeks, mouth corners and the smile stay on skin; it ends
    // 0.014 H under the chin. No moustache: a bar reads as a toothbrush moustache and links read as tusks.
    // Shares the face's id 13: no ink line round it (at 70 px that line alone darkened the lower face).
    // Seen from the side in the engine, a plane-cut band read as a mask pulled down, and separate sideburns as
    // headphones: beardGeo() is one patch whose top edge curves up to the hair in front of each ear.
    const bc = cfg.beardColor ?? cfg.hairColor;
    add(beardGeo(), T(0, HEAD_Y, 0), bc, 13, 'neck');
  }
  // one face for everyone (minis.md 4.1): the ink arc, lowest point at 0.812 (0.805 above Austin's beard), drawn
  // on skin and on the head's id, so the paper pass draws no outline round it
  // UX round 2, 'grin' (Stan): seen from above with his head bowed over the tablet, the wide arc flattened into a
  // dark bar under the eyes and read as a moustache on the Home lawn (36 px head). A narrower, deeper U set lower
  // keeps the skin between eyes and mouth clear and stays a smile when foreshortened.
  const grin = cfg.smile === 'grin', wide = cfg.smile === 'wide';
  const sr = grin ? 0.02 : wide ? 0.028 : 0.023, arc = grin ? 0.84 * PI : wide ? 0.62 * PI : 0.56 * PI, sy = grin ? 0.798 : cfg.beard ? 0.805 : 0.812;
  const smile = new THREE.TorusGeometry(sr, grin ? 0.0046 : wide ? 0.0052 : 0.0048, 3, grin ? 11 : 9, arc).rotateZ(-PI / 2 - arc / 2);
  add(smile, T(0, sy + sr, headZ(0, sy + 0.008) + 0.002), INK, 13, 'smile');
  hairParts(cfg, add);
  // arms: shoulder -> elbow -> hand
  for (const s of [1, -1]) {
    const L = s > 0 ? 'L' : 'R', x = s * sh * B;
    if (cfg.top === 'tee-short') {
      add(cap(0.042, 0.035), T(x, 0.668, 0), top, s > 0 ? 7 : 8, 'shoulder' + L);
      add(cap(0.031, 0.09), T(x, 0.615, 0), skin, s > 0 ? 9 : 10, 'shoulder' + L);
      add(cap(0.03, 0.095), T(x, 0.5, 0), skin, s > 0 ? 9 : 10, 'elbow' + L);
      add(sph(0.035), T(x, 0.418, 0.004), skin, s > 0 ? 9 : 10, 'hand' + L);
    } else {
      add(cap(0.037, 0.095), T(x, 0.632, 0), top, s > 0 ? 7 : 8, 'shoulder' + L);
      add(cap(0.034, 0.09), T(x, 0.502, 0), top, s > 0 ? 7 : 8, 'elbow' + L);
      add(sph(0.035), T(x, 0.418, 0.004), skin, s > 0 ? 11 : 12, 'hand' + L);
    }
  }
  return parts;
}

function personBones(cfg) {
  const B = cfg.build ?? 1, sh = (cfg.shoulder ?? 0.135) * B;
  const b = [
    { name: 'root', at: [0, 0, 0] },
    { name: 'hip', parent: 'root', at: [0, 0.44, 0] },
    { name: 'spine', parent: 'hip', at: [0, 0.46, 0] },
    { name: 'neck', parent: 'spine', at: [0, 0.75, 0] },
    { name: 'hair', parent: 'neck', at: [0, HEAD_Y, 0] },
    { name: 'curtainL', parent: 'hair', at: [0.1, 0.87, 0.02] },
    { name: 'curtainR', parent: 'hair', at: [-0.1, 0.87, 0.02] },
    { name: 'smile', parent: 'neck', at: [0, 0.83, 0.1] },
  ];
  for (const s of [1, -1]) {
    const L = s > 0 ? 'L' : 'R', x = s * sh;
    b.push({ name: 'shoulder' + L, parent: 'spine', at: [x, 0.7, 0] }, { name: 'elbow' + L, parent: 'shoulder' + L, at: [x, 0.565, 0] },
           { name: 'hand' + L, parent: 'elbow' + L, at: [x, 0.44, 0] });
    b.push({ name: 'leg' + L, parent: 'hip', at: [s * 0.056, 0.43, 0] }, { name: 'knee' + L, parent: 'leg' + L, at: [s * 0.056, 0.24, 0] },
           { name: 'foot' + L, parent: 'knee' + L, at: [s * 0.056, 0.052, 0] });
  }
  return b;
}

// ---------------------------------------------------------------------------------------------
// Props: origin at the grip, main face toward +z, long axis +y (unit height of a person)
// ---------------------------------------------------------------------------------------------
function propParts(name) {
  const p = [];
  const add = (geo, m, c, id) => p.push({ geo, matrix: m, color: c, id });
  if (name === 'tablet') {
    add(box(0.112, 0.152, 0.012, 0.008), T(0, 0.07, 0), 0x2f2e30, 1);
    add(flat(0.096, 0.13, 0.004), T(0, 0.07, 0.006), 0xeef3f1, 2);
    for (let i = 0; i < 3; i++) add(flat(0.06 - i * 0.012, 0.005, 0.002), T(-0.008 + i * 0.006, 0.11 - i * 0.02, 0.0085), 0x9fb3b4, 3);
  } else if (name === 'folder') {
    add(box(0.104, 0.134, 0.012, 0.004), T(0, 0.065, 0), 0xe8d6a4, 1);
    add(flat(0.038, 0.018, 0.008), T(0.022, 0.138, 0.0), 0x037887, 2);
    add(flat(0.07, 0.004, 0.002), T(0, 0.09, 0.0065), 0xb59b62, 3);
  } else if (name === 'phone') {
    add(box(0.044, 0.084, 0.009, 0.006), T(0, 0.035, 0), 0x2f2e30, 1);
    add(flat(0.036, 0.07, 0.003), T(0, 0.035, -0.005), 0xfbe9b8, 2);                       // the screen faces the holder (-z)
  } else if (name === 'camera') {
    add(box(0.075, 0.048, 0.036, 0.008), T(0, 0.012, 0), 0x2f2e30, 1);
    add(cyl(0.019, 0.019, 0.032, 14).rotateX(PI / 2), T(0.008, 0.01, 0.032), 0x4a4a4c, 2);
    add(cyl(0.014, 0.014, 0.004, 12).rotateX(PI / 2), T(0.008, 0.01, 0.049), 0x8fa3a8, 3);
    add(flat(0.022, 0.012, 0.02), T(-0.022, 0.042, 0), 0x2f2e30, 4);
  } else if (name === 'tape') {
    add(box(0.045, 0.045, 0.028, 0.01), T(0, 0.0, 0), 0xffbb2f, 1);
    add(flat(0.11, 0.004, 0.014), T(0.075, -0.018, 0), 0xf6d77c, 2);
    add(flat(0.006, 0.012, 0.016), T(0.13, -0.014, 0), 0x6b6b6b, 3);
  } else if (name === 'trowel') {
    add(cyl(0.011, 0.012, 0.06, 10).rotateX(PI / 2), T(0, 0, 0.0), 0xb48a52, 1);                 // handle along z
    add(flat(0.008, 0.03, 0.008), T(0, -0.018, 0.032), 0x6b6b6b, 2);                       // tang
    add(flat(0.075, 0.004, 0.11), T(0, -0.034, 0.075), 0xb9c2c4, 3);                       // blade, flat
  }
  return p;
}
const PROP_GEO = new Map();
function propGeometry(name, h, std) {
  const key = name + '|' + h.toFixed(4) + (std ? '|s' : '');
  let g = PROP_GEO.get(key);
  if (!g) {
    const S = new THREE.Matrix4().makeScale(h, h, h);
    g = mergeParts(propParts(name).map((q) => ({ ...q, matrix: S.clone().multiply(q.matrix) })), 3);
    if (std) toLinear(g);
    PROP_GEO.set(key, g);
  }
  return g;
}
export function makeProp(name, opts = {}) {
  if (!PROPS.includes(name)) throw new Error('minis: unknown prop ' + name);
  const std = opts.material === 'standard', h = (opts.height ?? 1.75);
  const m = new THREE.Mesh(propGeometry(name, h, std), std ? M(0xffffff, { r: 0.7 }) : propWash());
  if (std) m.material.vertexColors = true;
  m.castShadow = true; m.receiveShadow = true;
  if (opts.scale) m.scale.setScalar(opts.scale);
  m.name = 'prop-' + name;
  return m;
}

// How a prop sits in each pose. hand: which hand. frame 'spine': rot (and off) are in the torso's frame;
// 'hand': in the hand bone's frame. off is in unit height.
const HOLD = {
  tablet: { 'hold-tablet': { hand: 'R', frame: 'spine', off: [0.05, -0.04, 0.03], rot: [-0.55, 0.15, 0] },
            'hold-tablet-wave': { hand: 'R', frame: 'spine', off: [0.05, -0.04, 0.03], rot: [-0.55, 0.15, 0] } },
  folder: { 'hold-folder': { hand: 'R', frame: 'spine', off: [0.07, -0.05, 0.035], rot: [-0.35, 0, 0] } },
  phone:  { 'hold-phone':  { hand: 'R', frame: 'spine', off: [0.0, 0.0, 0.0], rot: [0.05, -0.25, 0.0] } },
  camera: { 'hold-camera': { hand: 'R', frame: 'spine', off: [0.04, -0.005, 0.03], rot: [0, 0, 0] } },
  tape:   { kneel: { hand: 'R', frame: 'spine', off: [0, -0.01, 0.02], rot: [0, 0, 0] } },
  trowel: { kneel: { hand: 'R', frame: 'spine', off: [0, 0.0, 0.0], rot: [0.5, 0, 0] } },
};
// anything else: carried at the side in the left hand (or the right hand while the left points)
const CARRY = {
  tablet: { off: [0.012, 0.0, 0.0], rot: [0, -1.1, PI] }, folder: { off: [0.012, 0.0, 0], rot: [0, -1.1, PI] },
  phone: { off: [0.004, -0.02, 0.012], rot: [-0.3, -0.6, 0] }, camera: { off: [0.0, -0.045, 0.01], rot: [0, -0.4, 0] },
  tape: { off: [0.0, -0.02, 0.0], rot: [0, -1.2, 0] }, trowel: { off: [0, -0.005, 0.0], rot: [1.3, 0, 0] },
};

// ---------------------------------------------------------------------------------------------
// Poses: Euler [x, y, z] per bone (radians), plus hip drop (unit height). Figure faces +z; x < 0 swings
// a limb forward; z > 0 swings it toward +x (the wearer's left).
// ---------------------------------------------------------------------------------------------
const P = {
  stand: { shoulderL: [0.02, 0, 0.08], shoulderR: [0.02, 0, -0.08], elbowL: [-0.14, 0, 0], elbowR: [-0.14, 0, 0] },
  wave: { shoulderL: [0.02, 0, 0.08], elbowL: [-0.14, 0, 0], shoulderR: [-0.12, 0, -1.92], elbowR: [-0.18, 0, -1.22], neck: [0, 0, 0.06] },
  point: { shoulderL: [0.05, 0, 0.62], elbowL: [0, 0, -1.55], neck: [0, 0, 0] },
  'hold-tablet': { shoulderR: [-0.35, 0, -0.12], elbowR: [-1.25, 0, 0.15], shoulderL: [-0.5, 0, 0.12], elbowL: [-0.75, 0, -0.75], neck: [0.12, 0, 0] },
  // the tablet stays in the right hand; the head comes up from it and the LEFT arm waves (wave's right arm, mirrored).
  // Not in POSES: the model sheet shows hold-tablet and wave.
  'hold-tablet-wave': { shoulderR: [-0.35, 0, -0.12], elbowR: [-1.25, 0, 0.15], shoulderL: [-0.12, 0, 1.92], elbowL: [-0.18, 0, 1.22], neck: [0, 0, -0.06] },
  'hold-folder': { shoulderR: [-0.35, 0, -0.1], elbowR: [-1.2, 0, 0.45], shoulderL: [-0.35, 0, 0.1], elbowL: [-1.2, 0, -0.45], neck: [0.1, 0, 0] },
  'hold-phone': { shoulderR: [-1.35, 0, -0.55], elbowR: [-1.1, 0, 0.0], shoulderL: [0.02, 0, 0.08], elbowL: [-0.14, 0, 0], neck: [0, -0.15, 0] },
  'hold-camera': { shoulderR: [-0.55, 0, -0.18], elbowR: [-1.55, 0, 0.5], shoulderL: [-0.55, 0, 0.18], elbowL: [-1.55, 0, -0.5], neck: [0.12, 0, 0] },
  'hold-dog': { shoulderR: [-1.0, 0, 0.42], elbowR: [-0.55, 0, 0], shoulderL: [-1.0, 0, -0.42], elbowL: [-0.55, 0, 0], neck: [0.08, 0, 0] },
  kneel: {
    hipDrop: 0.215,
    legL: [-1.66, 0, 0], kneeL: [1.66, 0, 0], footL: [0, 0, 0],
    legR: [0.42, 0, 0], kneeR: [1.15, 0, 0], footR: [0, 0, 0],
    spine: [0.22, 0, 0], neck: [0.15, 0, 0],
    shoulderR: [-1.05, 0, -0.05], elbowR: [-0.35, 0, 0], shoulderL: [-0.55, 0, 0.12], elbowL: [-0.7, 0, 0],
  },
  reach: { shoulderL: [0.02, 0, 0.1], elbowL: [-0.14, 0, 0], spine: [0, 0, 0] },
};

// the waving poses: the elbow that swings, and its direction
const WAVE = { wave: ['elbowR', 1], 'hold-tablet-wave': ['elbowL', -1] };

const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _e = new THREE.Euler();
const DOWN = new THREE.Vector3(0, -1, 0);
const bump = (p) => (p <= 0 || p >= 1 ? 0 : 0.5 - 0.5 * Math.cos(p * 2 * PI));   // 0 -> 1 -> 0 over p in [0, 1]

export function makeMini(who, opts = {}) {
  const base = who === 'crew' ? CREW : TEAM[who];
  if (!base) throw new Error('minis: unknown figure ' + who);
  const cfg = { ...base, ...(opts.override || {}) };
  const h = opts.height ?? 1.75;
  const material = opts.material === 'standard' ? 'standard' : 'wash';
  const root = new THREE.Group();
  root.name = 'mini-' + who;
  const rig = skinned(personParts(cfg), personBones(cfg), h, material);
  root.add(rig.body);
  if (rig.hull) root.add(rig.hull);
  const bones = rig.bones;
  const carry = new THREE.Object3D();
  carry.position.set(0, (0.585 - 0.46) * h, 0.15 * h);
  bones.spine.add(carry);
  if (opts.scale) root.scale.setScalar(opts.scale);
  // tall: a taller person, not a bigger figure. The body is scaled up from the feet (bodyK) and the head scaled back at
  // the neck (0.75 of the height), so the head, the face and the prop keep the standard size, and so does `height`.
  const tall = opts.tall === true ? (cfg.tall ?? 1) : (opts.tall || 1), bodyK = 1 + (tall - 1) / 0.75;
  if (tall !== 1) { bones.root.scale.setScalar(bodyK); bones.neck.scale.setScalar(1 / bodyK); }

  const names = Object.keys(bones);
  const cur = {}, from = {}, goal = {};
  for (const n of names) { cur[n] = new THREE.Quaternion(); from[n] = new THREE.Quaternion(); goal[n] = new THREE.Quaternion(); }
  let hipCur = 0, hipFrom = 0, hipGoal = 0, blend = 1, blendDur = 0.5;
  let poseName = 'stand', targetLocal = null, propName = null, propMesh = null;
  const hidden = isPublic() && !PUBLIC_OK.includes(who);                       // public mode: only figures their person OK'd are drawn
  let armOpt = opts.arm || 'auto', aimSide = 'R';                              // point / reach: which arm aims
  const allow = { idle: opts.idle !== false && motionOK(), motion: motionOK() };
  let clock = 0, awakeUntil = allow.idle ? 6 : 0, env = 0, wavePlay = 0, dirty = true, faceHidden = false;
  const seed = (cfg.seed || 1) * 1.37;

  const localTarget = (t) => {
    if (!t) return null;
    root.updateMatrixWorld(true);
    return root.worldToLocal(_v.copy(t)).divideScalar(h * bodyK).clone();  // unit-height figure space (the body's own units)
  };
  function aimArm(side, tgt, out) {                                            // straight arm at a figure-space target
    const sh = (cfg.shoulder ?? 0.135) * (cfg.build ?? 1);
    const sp = _v2.set(side === 'R' ? -sh : sh, 0.7 - hipGoal, 0);
    const dir = _v.copy(tgt).sub(sp).normalize();
    _q2.copy(goal.hip).multiply(goal.spine).invert();
    dir.applyQuaternion(_q2);
    out.setFromUnitVectors(DOWN, dir);
  }
  // the pose tables are written for the right arm; for the left, read each bone's mirror twin (L <-> R, y and z negated)
  const twin = (n) => (/L$/.test(n) ? n.slice(0, -1) + 'R' : /R$/.test(n) ? n.slice(0, -1) + 'L' : n);
  function computeGoal(name) {
    const d = P[name] || P.stand;
    const aims = name === 'point' || name === 'reach';
    const tgt = aims ? (targetLocal || new THREE.Vector3(-0.45, 0.75, 0.6)) : null;
    // DESIGN-SPEC 2.4 (review round): arm 'auto' takes the arm on the target's side, so it never crosses the body
    // or goes through a wall; 'left' / 'right' force one. +x is the wearer's left.
    aimSide = !aims ? 'R' : armOpt === 'left' ? 'L' : armOpt === 'right' ? 'R' : (tgt.x > 0.02 ? 'L' : 'R');
    const mir = aimSide === 'L';
    for (const n of names) {
      const e = d[mir ? twin(n) : n];
      if (e) goal[n].setFromEuler(_e.set(e[0], mir ? -e[1] : e[1], mir ? -e[2] : e[2], 'XYZ')); else goal[n].identity();
    }
    hipGoal = d.hipDrop || 0;
    if (aims) {
      if (name === 'reach') {
        goal.spine.setFromEuler(_e.set(0.06, 0, clamp(-tgt.x * 0.2, -0.1, 0.1)));
      }
      aimArm(aimSide, tgt, goal['shoulder' + aimSide]);
      goal['elbow' + aimSide].setFromEuler(_e.set(name === 'point' ? -0.08 : -0.03, 0, 0));
      // point: the head turns at most about 20 degrees, so the face stays toward the viewer (fix round)
      const lim = name === 'point' ? 0.6 : 0.85, k = name === 'point' ? 0.6 : 0.8;
      const yaw = clamp(Math.atan2(tgt.x, Math.max(0.05, tgt.z)), -lim, lim), pitch = clamp(-(tgt.y - 0.87) * 0.6, -0.3, 0.35);
      goal.neck.setFromEuler(_e.set(pitch, yaw * k, 0, 'YXZ'));
    }
  }
  function setProp(name) {
    if (propMesh) { root.remove(propMesh); propMesh = null; }
    propName = name && PROPS.includes(name) ? name : null;
    if (propName) { propMesh = makeProp(propName, { material, height: h }); propMesh.visible = !hidden; root.add(propMesh); }
    dirty = true;
  }
  function placeProp() {
    if (!propMesh) return;
    const hold = (HOLD[propName] || {})[poseName];
    const handSide = hold ? hold.hand : (aimSide === 'L' && (poseName === 'point' || poseName === 'reach') ? 'R' : 'L');   // carried in the free hand
    const hand = bones['hand' + handSide];
    root.updateMatrixWorld(true);
    _m.copy(root.matrixWorld).invert();
    _m2.multiplyMatrices(_m, hand.matrixWorld);                                  // hand in root space
    const hp = new THREE.Vector3(0, -0.024 * h, 0).applyMatrix4(_m2);            // the grip sits in the palm
    let q;
    let spec = hold || CARRY[propName];
    if (!hold && handSide === 'R') spec = { off: [-spec.off[0], spec.off[1], spec.off[2]], rot: [spec.rot[0], -spec.rot[1], -spec.rot[2]] };   // mirrored carry
    if (hold && hold.frame === 'spine') {
      _m2.multiplyMatrices(_m, bones.spine.matrixWorld);
      if (tall !== 1) _m2.extractRotation(_m2);                                  // a scaled body: its turn only
      q = new THREE.Quaternion().setFromRotationMatrix(_m2);
    } else {
      q = new THREE.Quaternion().setFromRotationMatrix(_m2.extractRotation(_m2));
    }
    const off = new THREE.Vector3(...spec.off).multiplyScalar(h).applyQuaternion(q);
    q.multiply(_q.setFromEuler(_e.set(spec.rot[0], spec.rot[1], spec.rot[2])));
    propMesh.position.copy(hp).add(off);
    propMesh.quaternion.copy(q);
    propMesh.visible = poseName !== 'hold-dog' && !hidden;
  }

  function setPose(name, o = {}) {
    name = POSE_ALIASES[name] || name;
    if (!P[name]) throw new Error('minis: unknown pose ' + name);
    if (o.target) targetLocal = localTarget(o.target);
    else if (name !== poseName) targetLocal = null;
    if (o.arm) armOpt = o.arm;
    poseName = name;
    if (o.prop !== undefined) setProp(o.prop);
    else if (name in POSE_PROP && POSE_PROP[name] !== propName) setProp(POSE_PROP[name]);
    for (const n of names) from[n].copy(cur[n]);
    hipFrom = hipCur;
    computeGoal(name);
    const t = o.t ?? 0.5;
    blendDur = t;
    blend = !allow.motion || t <= 0 ? 1 : 0;
    if (WAVE[name] && allow.idle) wavePlay = 2.0;
    dirty = true;
    if (blend >= 1) apply(0);
    return api;
  }

  // idle: small additive rotations per bone, scaled by env (fades in on wake, out when the window ends)
  const add = {};
  function idle(t) {
    for (const n of names) add[n] = null;
    const sc = { hair: 1, tape: 0 };
    const k = (p, period) => ((t + seed * period) % period) / period;
    if (who === 'angelo') {
      sc.hair = 1 + 0.03 * Math.sin(t * 2 * PI * 0.6 + seed);
      const g = bump(clamp(((t + seed) % 7.5) / 1.2));
      add.neck = [0.22 * g, 0, 0];
    } else if (who === 'stan') {
      const nod = (t + seed) % 7;
      add.neck = [0.1 * (bump(clamp(nod / 0.5)) + bump(clamp((nod - 0.5) / 0.5))), 0, 0];
    } else if (who === 'austin') {
      if (poseName === 'hold-phone') { const s = bump(clamp(((t + seed) % 9) / 1.1)); add.shoulderR = [-0.14 * s, 0, 0]; add.neck = [0, -0.08 * s, 0]; }
      else add.neck = [0.08 * bump(clamp(((t + seed) % 8) / 1.0)), 0, 0];
    } else if (who === 'mariia') {
      const sway = 0.035 * Math.sin(t * 2 * PI * 0.4 + seed);
      add.curtainL = [0, 0, sway]; add.curtainR = [0, 0, sway];
      if (poseName === 'hold-camera') { const s = bump(clamp(((t + seed) % 8) / 0.6)); add.shoulderR = [-0.05 * s, 0, 0]; add.shoulderL = [-0.05 * s, 0, 0]; }
    } else if (who === 'crew') {
      if (poseName === 'kneel') { const s = Math.sin(t * 2 * PI * 0.5 + seed); add.shoulderR = [0, 0.16 * s, 0]; }
      else add.neck = [0.06 * bump(clamp(((t + seed) % 6) / 1.2)), 0, 0];
    }
    if (who !== 'crew' && poseName === 'kneel' && propName === 'trowel') { const s = Math.sin(t * 2 * PI * 0.5 + seed); add.shoulderR = [0, 0.16 * s, 0]; }   // a named one tiling works the trowel too (the van page)
    if (WAVE[poseName]) {
      const [bone, side] = WAVE[poseName], w = Math.sin(t * 2 * PI * 2);
      const on = wavePlay > 0 ? Math.min(1, wavePlay / 0.3) : bump(clamp(((t + seed) % 5) / 2));   // a played wave eases out over its last 0.3 s (it stopped mid-swing)
      add[bone] = [0, 0, 0.3 * side * w * on];
    }
    void k;
    return sc;
  }

  const tmpQ = new THREE.Quaternion();
  function apply(dt) {
    const e = blend >= 1 ? 1 : (blend * blend * (3 - 2 * blend));
    const sc = env > 0 || wavePlay > 0 ? idle(clock) : { hair: 1, tape: 0 };
    for (const n of names) {
      cur[n].copy(from[n]).slerp(goal[n], e);
      const a = add[n];
      const w = Math.max(env, wavePlay > 0 && WAVE[poseName] && n === WAVE[poseName][0] ? 1 : 0);
      if (a && w > 0) bones[n].quaternion.copy(cur[n]).multiply(tmpQ.setFromEuler(_e.set(a[0] * w, a[1] * w, a[2] * w)));
      else bones[n].quaternion.copy(cur[n]);
    }
    hipCur = hipFrom + (hipGoal - hipFrom) * e;
    bones.hip.position.y = bones.hip.userData.rest.y - hipCur * h;
    bones.hair.scale.y = 1 + (sc.hair - 1) * env;
    bones.smile.scale.setScalar(faceHidden ? 0.001 : 1);
    placeProp();
    void dt;
  }

  function update(dt = 0, time) {
    void time;
    clock += dt;
    let moving = false;
    if (blend < 1) { blend = Math.min(1, blend + dt / Math.max(0.01, blendDur)); moving = true; }
    if (wavePlay > 0) { wavePlay = Math.max(0, wavePlay - dt); moving = true; }
    if (allow.idle) {
      const want = clock < awakeUntil ? 1 : 0;
      if (env !== want) { env = want ? Math.min(1, env + dt / 0.5) : Math.max(0, env - dt / 0.6); moving = true; }
      else if (env > 0) moving = true;
    } else env = 0;
    if (moving || dirty) { apply(dt); dirty = false; }
    return moving;
  }

  const api = {
    who, label: cfg.label, cfg, height: h, tall,
    get pose() { return poseName; }, get prop() { return propName; },
    setPose, setProp, update,
    wake(seconds = 6) { if (allow.idle) { awakeUntil = Math.max(awakeUntil, clock + seconds); } },
    setIdle(on) { allow.idle = !!on && motionOK(); if (!allow.idle) { env = 0; dirty = true; } },
    setMotion(on) { allow.motion = !!on; },
    // face 'auto': hide the smile when the figure is under `px` pixels tall on screen
    setFaceHidden(hidden) { if (hidden !== faceHidden) { faceHidden = hidden; bones.smile.scale.setScalar(hidden ? 0.001 : 1); return true; } return false; },
    face: opts.face ?? 'auto',
    parts: { body: rig.body, hull: rig.hull, skeleton: rig.skeleton, bones, carry, get prop() { return propMesh; }, handR: bones.handR, handL: bones.handL, head: bones.neck },
    stats() { const g = rig.geo; return { calls: 1 + (propMesh ? 1 : 0), tris: g.index.count / 3 + (propMesh ? propMesh.geometry.index.count / 3 : 0) }; },
  };
  root.userData.mini = api;
  const pn = POSE_ALIASES[opts.pose] || opts.pose || 'stand';
  const startProp = opts.prop !== undefined ? opts.prop : (pn in POSE_PROP ? POSE_PROP[pn] : cfg.prop);
  setPose(pn, { t: 0, target: opts.target, prop: startProp });
  apply(0);
  // public mode (go-live W1): no person is shown until they OK their own figure. The figure still exists, so every page's
  // poses, tweens and positions keep working; only its body (with the props on its bones) and outline are not drawn.
  if (hidden) { rig.body.visible = false; if (rig.hull) rig.hull.visible = false; if (propMesh) propMesh.visible = false; root.userData.hidden = true; }
  return root;
}
// html.public: set by ?public=1 (head script) or by the Webflow export
export const isPublic = () => typeof document !== 'undefined' && document.documentElement.classList.contains('public');
// r/20261204-1 (Angelo, 12/04): the "each OKs their own figure" gate is dropped. Public mode draws every figure, as the
// prototype always did. The list stays as the one switch should a figure ever need hiding again.
export const PUBLIC_OK = ['angelo', 'stan', 'austin', 'mariia', 'crew'];

// ---------------------------------------------------------------------------------------------
// Dogs: one skinned mesh each; the pose (sit, stand, held) picks the geometry, bones carry the idles.
// ---------------------------------------------------------------------------------------------
function chopperParts(pose, D) {
  const p = [];
  const add = (geo, m, c, id, bone = 'body') => p.push({ geo, m, c, id, bone });
  const coat = D.coat, tan = D.tan;
  let headAt;
  if (pose === 'stand') {
    add(cap(0.14, 0.34, 4, 12).rotateX(PI / 2), T(0, 0.56, -0.02, 0, -0.08), coat, 1);
    add(sph(0.1), T(0, 0.55, 0.26, 0, 0, 0, S3(1, 1.05, 0.8)), tan, 2);
    for (const [x, z] of [[0.08, 0.2], [-0.08, 0.2], [0.08, -0.22], [-0.08, -0.22]]) {
      add(cap(0.036, 0.36), T(x, 0.25, z), coat, 3);
      add(sph(0.044), T(x, 0.035, z + 0.02, 0, 0, 0, S3(1, 0.8, 1.25)), tan, 2);
    }
    add(sph(0.12), T(0, 0.58, -0.22, 0, 0, 0, S3(1.05, 1, 1)), coat, 1);
    add(cap(0.07, 0.18), T(0, 0.74, 0.27, 0, 0.6), coat, 1);
    add(new THREE.TorusGeometry(0.078, 0.013, 6, 18), T(0, 0.73, 0.27, 0, PI / 2 - 0.6), D.collar, 4);
    add(cap(0.02, 0.1), T(0, 0.62, -0.38, 0, -0.9), coat, 1, 'tail');
    headAt = [0, 0.86, 0.33];
  } else {
    add(cap(0.14, 0.28, 4, 12), T(0, 0.36, -0.05, 0, 0.35), coat, 1);
    for (const s of [1, -1]) {
      add(sph(0.13), T(s * 0.1, 0.15, -0.16), coat, 1);
      add(cap(0.036, 0.32), T(s * 0.068, 0.2, 0.11), coat, 3);
      add(sph(0.046), T(s * 0.068, 0.032, 0.14, 0, 0, 0, S3(1, 0.8, 1.25)), tan, 2);
      add(sph(0.06), T(s * 0.05, 0.46, 0.12, 0, 0, 0, S3(1, 1.2, 0.7)), tan, 2);             // the two tan chest patches
    }
    add(cyl(0.075, 0.09, 0.22, 12), T(0, 0.62, 0.06, 0, 0.3), coat, 1);
    add(new THREE.TorusGeometry(0.086, 0.014, 6, 18), T(0, 0.6, 0.07, 0, PI / 2 - 0.3), D.collar, 4);
    headAt = [0, 0.7, 0.09];
  }
  // head (bone 'head'): a little larger than life, ears up, tan brows and muzzle
  const [hx, hy, hz] = headAt;
  add(sph(0.108, 14, 10), T(hx, hy + 0.08, hz + 0.01), coat, 5, 'head');
  add(cap(0.05, 0.11), T(hx, hy + 0.045, hz + 0.14, 0, 1.45), coat, 5, 'head');
  add(cap(0.042, 0.09), T(hx, hy + 0.02, hz + 0.14, 0, 1.5, 0, S3(1.05, 1, 0.9)), tan, 6, 'head');
  add(sph(0.024), T(hx, hy + 0.06, hz + 0.243), D.nose ?? 0x1f1c1b, 7, 'head');
  for (const s of [1, -1]) {
    add(sph(0.013, 6, 4), T(hx + s * 0.046, hy + 0.105, hz + 0.105, 0, 0, 0, S3(1, 1, 0.6)), INK, 8, 'head');
    add(sph(0.021), T(hx + s * 0.046, hy + 0.135, hz + 0.095, 0, 0, 0, S3(1.1, 0.8, 0.6)), tan, 6, 'head');
    add(new THREE.ConeGeometry(0.027, 0.18, 8), T(hx + s * 0.066, hy + 0.24, hz - 0.01, 0, 0, -s * 0.16), coat, 9, s > 0 ? 'earL' : 'earR');
  }
  const bones = [
    { name: 'body', at: [0, 0, 0] },
    { name: 'head', parent: 'body', at: [hx, hy, hz] },
    { name: 'earL', parent: 'head', at: [hx + 0.066, hy + 0.15, hz - 0.01] },
    { name: 'earR', parent: 'head', at: [hx - 0.066, hy + 0.15, hz - 0.01] },
    { name: 'tail', parent: 'body', at: pose === 'stand' ? [0, 0.6, -0.33] : [0, 0.1, -0.28] },
  ];
  return { parts: p, bones };
}
function danteParts(pose, D) {
  const p = [];
  const add = (geo, m, c, id, bone = 'body') => p.push({ geo, m, c, id, bone });
  const fur = D.fur;
  let headAt;
  if (pose === 'stand') {
    add(cap(0.11, 0.16, 3, 10).rotateX(PI / 2), T(0, 0.2, 0), fur, 1);
    for (const [x, z] of [[0.06, 0.09], [-0.06, 0.09], [0.06, -0.09], [-0.06, -0.09]]) add(cap(0.03, 0.06), T(x, 0.06, z), fur, 2);
    headAt = [0, 0.3, 0.14];
  } else {
    add(sph(0.14, 12, 9), T(0, 0.135, -0.02, 0, 0, 0, S3(1, 1, 1.08)), fur, 1);
    for (const s of [1, -1]) add(cap(0.032, 0.05), T(s * 0.055, 0.05, 0.1), fur, 2);
    headAt = [0, 0.24, 0.05];
  }
  add(new THREE.TorusGeometry(0.07, 0.011, 6, 16), T(headAt[0], headAt[1] - 0.025, headAt[2] - 0.005, 0, PI / 2 - 0.25), D.collar, 3);
  add(flat(0.022, 0.018, 0.01), T(headAt[0], headAt[1] - 0.01, headAt[2] + 0.07, 0, -0.25), 0x2a2829, 10);
  add(new THREE.TorusGeometry(0.009, 0.0025, 4, 10), T(headAt[0], headAt[1] - 0.026, headAt[2] + 0.074), 0xc9ccce, 10);
  const [hx, hy, hz] = headAt;
  add(sph(0.112, 14, 10), T(hx, hy + 0.08, hz + 0.01), fur, 4, 'head');
  add(sph(0.05), T(hx, hy + 0.04, hz + 0.105, 0, 0, 0, S3(1.25, 0.95, 0.95)), D.muzzle, 5, 'head');      // the scruffy beard
  add(sph(0.019), T(hx, hy + 0.065, hz + 0.15), 0x1f1c1b, 6, 'head');
  // small, soft dark fur under the nose (a marking in the photo; never so big it reads as dirt), and the collar's
  // black buckle and steel ring (minis.md section 0, change 10)
  if (D.patch) add(sph(0.017, 8, 5), T(hx, hy + 0.036, hz + 0.142, 0, 0, 0, S3(1.2, 0.8, 0.6)), D.patch, 5, 'head');
  for (const s of [1, -1]) {
    add(sph(0.0135, 6, 4), T(hx + s * 0.042, hy + 0.105, hz + 0.105, 0, 0, 0, S3(1, 1, 0.6)), INK, 7, 'head');
    add(sph(0.05), T(hx + s * 0.098, hy + 0.07, hz - 0.0, 0, 0, s * 0.25, S3(0.6, 1.1, 0.85)), 0xe7dfd2, 8, s > 0 ? 'earL' : 'earR');
  }
  const tailAt = pose === 'stand' ? [0, 0.27, -0.17] : [0, 0.1, -0.15];
  add(sph(0.045), T(tailAt[0], tailAt[1] + 0.03, tailAt[2] - 0.01, 0, 0, 0, S3(0.9, 1.2, 0.9)), fur, 9, 'tail');
  const bones = [
    { name: 'body', at: [0, 0, 0] },
    { name: 'head', parent: 'body', at: [hx, hy, hz] },
    { name: 'earL', parent: 'head', at: [hx + 0.098, hy + 0.12, hz] },
    { name: 'earR', parent: 'head', at: [hx - 0.098, hy + 0.12, hz] },
    { name: 'tail', parent: 'body', at: tailAt },
  ];
  return { parts: p, bones };
}

export function makeDog(who, opts = {}) {
  const D = DOGS[who];
  if (!D) throw new Error('minis: unknown dog ' + who);
  const material = opts.material === 'standard' ? 'standard' : 'wash';
  const root = new THREE.Group();
  root.name = 'dog-' + who;
  const allow = { idle: opts.idle !== false && motionOK() };
  let rig = null, poseName = null, clock = 0, awakeUntil = allow.idle ? 6 : 0, env = 0;
  const seed = who === 'chopper' ? 2.1 : 4.3;
  function build(pose) {
    if (rig) { root.remove(rig.body); if (rig.hull) root.remove(rig.hull); rig.geo.dispose(); }
    const spec = who === 'chopper' ? chopperParts(pose === 'stand' ? 'stand' : 'sit', D) : danteParts(pose === 'stand' ? 'stand' : 'sit', D);
    rig = skinned(spec.parts, spec.bones, 1, material);
    root.add(rig.body);
    if (rig.hull) root.add(rig.hull);
    poseName = pose;
  }
  function apply() {
    const b = rig.bones, t = clock;
    if (who === 'chopper') {
      const ear = (ph) => 0.15 * bump(clamp((((t + seed + ph) % 5) / 0.9)));
      b.earL.rotation.set(0, 0, -ear(0) * env);
      b.earR.rotation.set(0, 0, ear(2.2) * env);
      b.head.rotation.set(0, 0.4 * bump(clamp(((t + seed) % 6.5) / 1.8)) * env, 0);
    } else {
      const wag = bump(clamp(((t + seed) % 6) / 1.2));
      b.tail.rotation.set(0, 0.5 * Math.sin(t * 2 * PI * 3) * wag * env, 0);
      b.head.rotation.set(0, 0, 0.3 * bump(clamp(((t + seed + 3) % 7) / 1.6)) * env);
    }
  }
  function setPose(name) { if (name !== poseName) { build(name || 'sit'); apply(); } return api; }
  function update(dt = 0) {
    clock += dt;
    let moving = false;
    if (allow.idle) {
      const want = clock < awakeUntil ? 1 : 0;
      if (env !== want) { env = want ? Math.min(1, env + dt / 0.5) : Math.max(0, env - dt / 0.6); moving = true; }
      else if (env > 0) moving = true;
    } else if (env !== 0) { env = 0; moving = true; }
    if (moving) apply();
    return moving;
  }
  const api = {
    who, label: D.label, get pose() { return poseName; }, setPose, update,
    wake(seconds = 6) { if (allow.idle) awakeUntil = Math.max(awakeUntil, clock + seconds); },
    setIdle(on) { allow.idle = !!on && motionOK(); },
    get parts() { return { body: rig.body, hull: rig.hull, bones: rig.bones }; },
    stats() { return { calls: 1, tris: rig.geo.index.count / 3 }; },
  };
  build(opts.pose || 'sit');
  if (opts.scale) root.scale.setScalar(opts.scale);
  root.userData.mini = api;
  return root;
}

// ---------------------------------------------------------------------------------------------
// One updater for every figure on a stage. Idles run for `seconds` after wake() (and after any pointer,
// key, wheel or scroll input), then stop so the page sleeps. None on the low tier or with motion off.
// face 'auto': the smile goes below `facePx` pixels of figure height.
// ---------------------------------------------------------------------------------------------
export function addMinis(stage, list = [], o = {}) {
  const figs = new Set(list);
  const idleOK = () => motionOK() && stage.tier !== 'low' && !nprState.direct;
  const facePx = o.facePx ?? 80, seconds = o.seconds ?? 6;
  const shown = (obj) => { for (let p = obj; p; p = p.parent) { if (!p.visible) return false; if (p === stage.scene) return true; } return false; };
  for (const f of figs) if (!idleOK()) f.userData.mini.setIdle(false);
  const head = new THREE.Vector3(), foot = new THREE.Vector3();
  const faces = (cam) => {
    void cam;
    let changed = false;
    for (const f of figs) {
      const m = f.userData.mini;
      if (!m.setFaceHidden || m.face !== 'auto' || !shown(f)) continue;
      f.getWorldPosition(foot);
      head.set(0, m.height, 0); f.localToWorld(head);
      foot.project(stage.camera); head.project(stage.camera);                      // works on kit's plain Stage too
      const px = Math.abs(foot.y - head.y) * 0.5 * stage.height;
      if (m.setFaceHidden(px < facePx)) changed = true;
    }
    return changed;
  };
  if (stage.beforeDraw) stage.beforeDraw(faces);
  let shadowAt = 0, wasMoving = false;
  stage.onFrame((dt, t) => {
    let moving = false;
    for (const f of figs) {
      if (!shown(f)) continue;
      if (f.userData.mini.update(dt, t)) moving = true;
    }
    // idles are small: the shadow map follows four times a second, and once more when everything stops
    shadowAt += dt;
    if (stage.shadowsDirty && ((moving && shadowAt > 0.25) || (!moving && wasMoving))) { stage.shadowsDirty(); shadowAt = 0; }
    wasMoving = moving;
    if (!stage.beforeDraw && faces()) stage.invalidate();
    return moving;
  });
  const wake = (s = seconds) => {
    if (!idleOK()) return;
    for (const f of figs) f.userData.mini.wake(s);
    stage.invalidate();
  };
  if (o.input !== false) {
    const opt = { passive: true };
    for (const ev of ['pointerdown', 'wheel', 'keydown', 'touchstart']) window.addEventListener(ev, () => wake(), opt);
    window.addEventListener('scroll', () => wake(), opt);
  }
  return {
    wake, list: figs,
    add(f) { figs.add(f); if (!idleOK()) f.userData.mini.setIdle(false); stage.invalidate(); },
    remove(f) { figs.delete(f); },
  };
}
