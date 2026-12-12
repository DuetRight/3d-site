// js/scene-van.js: the van page's builders (spec 5-9, 14), pure; page-van.js owns stage, clock, camera.
// Metres, y up; Lola's centre at the origin, nose -x, rear door x +3.0, lettered side +z toward the camera.
import { THREE, canvasTex, clamp, lerp, seg, ease } from './kit.js?v=8185848c';
import { wash, surface, SURFACE, decal, glowDecal, setWash, watercolorize, bathPick, hexV3, U } from './npr.js?v=90439136';
import { mergeParts, T } from './world.js?v=17703942';
import { makeShower } from './shower-kit.js?v=165346ab';
import { MAT, newVanity, roundMirror, trowel } from './bath-parts.js?v=df4427e5';

const PHONE = matchMedia('(max-width: 760px)').matches;

// The looks by hour (14): painting, frame, ground, sun, tints, lamps, the street's multiplier.
const STREET = { name: 'street', art: PHONE ? 'van-street-1000.jpg' : 'wc-craftsman-street.jpg', depth: 120, gain: 0.13, slip: 0.25, zoom: 0.3, full: true,
  key: [0.5, 0.9], paper: 0xe2dac6, feather: [0.02, 0.03, 0.02, 0.24], grow: 1.2, order: -50, groundV: 0.86, mistV: [0.8, 0.72] };
// Start's SUNSET and Pricing's DUSK, as they are
const SUNSET = { name: 'sunset', art: PHONE ? 'wc-sound-sunset-1000.jpg' : 'wc-sound-sunset.jpg', depth: 120, gain: 0.13, slip: 0.25, zoom: 0.3,
  full: true, key: false, feather: [0.02, 0.03, 0.02, 0.12], grow: 1.2, order: -50, groundV: 0.9, mistV: [0.8, 0.72] };
const DUSK = { name: 'dusk', art: 'wc-evening-firs.jpg', depth: 120, gain: 0.13, slip: 0.25, zoom: 0.3, full: true,
  key: false, feather: [0.02, 0.03, 0.02, 0.12], grow: 1.2, order: -50, groundV: 0.9, mistV: [0.8, 0.72], opacity: PHONE ? 0.74 : 0.9 };

export const LOOKS = {
  morning: {
    layers: [STREET], frame: { horizonV: 0.42, focusU: 0.5 }, ground: { color: 0xc4cbc5, opacity: 0.62 },
    sun: [-0.72, 0.36, 0.48],
    tints: { uSkyTint: [1.0, 0.95, 0.90], uGroundTint: [1.0, 0.95, 0.88], uGlaze1: [0.94, 0.91, 0.88] },
    lamps: { glow: 0.15, spill: 0.35 }, street: [1, 1, 1],
  },
  day: {
    layers: [STREET], frame: { horizonV: 0.42, focusU: 0.5 }, ground: { color: 0xc4cbc5, opacity: 0.62 },
    sun: [-0.35, 0.82, 0.5],
    tints: { uGlaze1: [0.9, 0.92, 0.93], uSkyTint: [0.94, 0.97, 1.0], uGroundTint: [0.98, 0.97, 0.94] },
    lamps: { glow: 0, spill: 0.25 }, street: [1, 1, 1],
  },
  evening: {
    layers: [SUNSET], frame: { horizonV: 0.505, focusU: 0.72 }, ground: { color: 0xa9a48c },
    sun: [0.5, 0.42, -0.76],
    tints: { uSkyTint: [1.0, 0.96, 0.88], uGroundTint: [1.0, 0.94, 0.84], uGlaze1: [0.93, 0.90, 0.86], uGlazeS: [0.70, 0.72, 0.80] },
    lamps: { glow: 0.7, spill: 0.6 }, street: [1.0, 0.93, 0.85],
  },
  night: {
    layers: [DUSK], frame: { horizonV: 0.78, focusU: 0.5 }, ground: { color: 0x5f6658 },
    sun: [-0.35, 0.8, 0.5],
    tints: { uSkyTint: [0.88, 0.94, 0.97], uGroundTint: [1.0, 0.96, 0.88], uGlazeS: [0.64, 0.71, 0.76], uHazeColor: 0x4f6e70 },
    lamps: { glow: 1.0, spill: 0.85, cab: true }, street: [0.62, 0.68, 0.74],
  },
};

// the shared paint uniforms for a look (global: set once)
export function applyLook(look) {
  const L = LOOKS[look] || LOOKS.day;
  for (const [k, v] of Object.entries(L.tints)) {
    if (!U[k]) continue;
    if (typeof v === 'number') U[k].value.copy(hexV3(v)); else U[k].value.set(v[0], v[1], v[2]);
  }
  return L;
}

// The street (section 5): one merged mesh and a soft blob under her
const bx = (x0, x1, y0, y1, z0, z1, color, id) => ({ geo: new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), matrix: T((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), color, id });
const tint = (hex, m) => { const c = new THREE.Color(hex); return new THREE.Color(c.r * m[0], c.g * m[1], c.b * m[2]).getHex(); };

export function buildStreet(look) {
  const m = (LOOKS[look] || LOOKS.day).street;
  const parts = [
    bx(-60, 60, -0.02, 0, -6, 1.25, tint(0x6f6c69, m), 1),
    bx(-60, 60, 0, 0.15, 1.25, 1.4, tint(0xbdb6a6, m), 2),
    bx(-60, 60, 0, 0.15, 1.4, 3.6, tint(0xd3ccbd, m), 3),
    bx(-60, 60, 0, 0.15, -7.5, -6, tint(0xa9b59a, m), 4),
    bx(-60, 60, 0, 0.14, 3.6, 30, tint(0xa7b298, m), 7),
  ];
  for (let x = -40.5; x < 41; x += 1.5) parts.push(bx(x - 0.02, x + 0.02, 0.15, 0.153, 1.4, 3.6, tint(0xb9b2a2, m), 5));
  for (let i = 0; i < 6; i++) { const x = -11 + i * 4.4; parts.push(bx(x - 0.8, x + 0.8, 0, 0.004, -2.66, -2.54, tint(0xf1e7c8, m), 6)); }
  const street = new THREE.Mesh(mergeParts(parts), wash(0xffffff, { vertexColors: true, partId: true, mottle: 0.9, scale: 0.6, gaps: 0.4 }));
  street.name = 'street';
  street.receiveShadow = true;
  const blob = glowDecal(0x23282b, 2.6, 0.34);
  blob.rotation.x = -Math.PI / 2;
  blob.scale.set(1.35, 0.55, 1);
  blob.position.set(0, 0.01, 0);
  blob.renderOrder = -6;
  blob.name = 'van-blob';
  const g = new THREE.Group(); g.name = 'street-set-ground';
  g.add(street, blob);
  return { root: g, street, blob };
}


// The QR (6.1): the real code, 41 rows of 11 hex digits (1 = dark); built/qr-check.py decodes it with zbarimg.
const QR_ROWS = [
  '1fd522c487f', '105f6b01641', '175c7da335d', '1747924155d', '175a96e5a5d', '104a71a4041', '1fd5555557f', '00082348100', '13f14836b97', '0ebd46ee232', '0ee2d86a484',
  '0028ba30b0b', '1b5302161c3', '0195af84637', '11efbb3e0e1', '020881616af', '1becc11a28a', '16205b86792', '15ddee2e3f9', '0120739acdf', '0bf236bb36c', '023b6ae2614',
  '097299b2024', '1f0a196695b', '064e7733365', '0e0ffceb175', '03516297329', '163ce23621c', '06d0d76865a', '110089f405a', '1e4341ada9d', '1a9e405f366', '1be108153fc',
  '001f2a2e11a', '1fdca1abf5e', '105fa73a91a', '175aebe8ff8', '1759b46f122', '1744d78e8b5', '1044a44429d', '1fd9c528758',
];
export const QR = {
  url: 'https://www.duetright.com/?utm_source=van&utm_medium=qr-code&utm_campaign=van_wrap_v2',
  rows: QR_ROWS,
  bits: (r) => BigInt('0x' + QR_ROWS[r]).toString(2).padStart(41, '0'),
};

// The lettering (6.1): one 2048 x 864 canvas over x -0.85..2.95, y 0.85..2.45 (low tier: half)
const FONT = 'Inter, "Inter Fallback", system-ui, sans-serif';
function drawSide(g, w) {
  const k = w / 2048;
  g.clearRect(0, 0, w, w * 864 / 2048);
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.fillStyle = '#8FD0EE'; g.font = `italic 600 ${92 * k}px ${FONT}`;
  g.fillText('Builders of the Future', 130 * k, 560 * k);
  g.fillStyle = '#FFFFFF'; g.font = `600 ${64 * k}px ${FONT}`;
  g.fillText('duetright.com • 206-413-8156', 130 * k, 680 * k);
  g.font = `500 ${44 * k}px ${FONT}`; g.textAlign = 'center';
  g.fillText('Your neighbors are', 1785 * k, 330 * k);
  g.fillText('upgrading... curious?', 1785 * k, 384 * k);
  const c = 6 * k, x0 = 1650 * k, y0 = 420 * k;
  g.fillStyle = '#FFFFFF'; g.fillRect(x0, y0, 45 * c, 45 * c);
  g.fillStyle = '#1f2324';
  for (let r = 0; r < 41; r++) {
    const row = QR.bits(r);
    for (let q = 0; q < 41; q++) if (row[q] === '1') g.fillRect(x0 + (q + 2) * c, y0 + (r + 2) * c, c, c);
  }
}

// the logo file in a canvas, sharp on a 2560 screen (as buildVan)
function logoTexture(onLoad, w = 1024, h = 270) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const img = new Image();
  img.crossOrigin = 'anonymous'; // go-live: assets come from another origin; a tainted canvas is refused by WebGL
  img.onload = () => {
    const s = Math.min(w / 228, h / 60) * 0.94;
    c.getContext('2d').drawImage(img, (w - 228 * s) / 2, (h - 60 * s) / 2, 228 * s, 60 * s);
    tex.needsUpdate = true;
    if (onLoad) onLoad();
  };
  img.src = 'https://duetright.github.io/3d-site/r/20261211-9/assets/logo-white.svg?v=23465c8a';
  return tex;
}

// Lola (6): buildVan's silhouette mirrored; hollow lit cargo box, ten-slat roll-up door, crates stowed.
const BODY = 0x3f4347, ROCKER = 0x2e3134, ROOF = 0x4a4e52, BUMPER = 0x3d3a38, ARCH = 0x1f2324;
const PAINT = (() => { const { color, ...o } = SURFACE.vanPaint; return o; })();

export function buildLola(look = 'day', o = {}) {
  const L = LOOKS[look] || LOOKS.day;
  const root = new THREE.Group(); root.name = 'lola';
  const body = new THREE.Group(); body.name = 'lola-body';
  root.add(body);
  const paint = wash(0xffffff, { ...PAINT, vertexColors: true, partId: true });
  const add = (m, cast = true) => { m.castShadow = cast; m.receiveShadow = true; body.add(m); return m; };

  // the cab and the cargo sides' chamfer corners: extrusions
  const cab = new THREE.Shape();
  [[-0.9, 0.42], [-0.9, 2.68], [-1.55, 2.68], [-1.86, 2.5], [-2.55, 1.55], [-2.76, 1.42], [-2.95, 1.38], [-3.02, 1.2], [-3.02, 0.55], [-2.85, 0.42]]
    .forEach(([x, y], i) => (i ? cab.lineTo(x, y) : cab.moveTo(x, y)));
  cab.closePath();
  const cabGeo = new THREE.ExtrudeGeometry(cab, { depth: 2.04, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 4 });
  cabGeo.translate(0, 0, -1.02);
  const tri = new THREE.Shape(); tri.moveTo(2.8, 2.55); tri.lineTo(3.0, 2.55); tri.lineTo(2.8, 2.68); tri.closePath();
  const triGeo = new THREE.ExtrudeGeometry(tri, { depth: 0.05, bevelEnabled: false });
  const arch = new THREE.CircleGeometry(0.5, 22, 0, Math.PI);
  const curved = [{ geo: cabGeo, color: BODY, id: 1 }, { geo: triGeo, matrix: T(0, 0, 1.0), color: BODY, id: 2 }, { geo: triGeo, matrix: T(0, 0, -1.05), color: BODY, id: 3 }];
  for (const x of [2.0, -1.85]) {
    curved.push({ geo: arch, matrix: T(x, 0.42, 1.064), color: ARCH, id: 4 });
    curved.push({ geo: arch, matrix: T(x, 0.42, -1.064, Math.PI, 0, 0, [-1, 1, 1]), color: ARCH, id: 4 });
  }
  const shell = add(new THREE.Mesh(mergeParts(curved, 0), wash(0xffffff, { ...PAINT, vertexColors: true, partId: true, side: THREE.DoubleSide })));
  shell.name = 'lola-cab';

  // the cargo box
  const box = [
    bx(-0.9, 3.0, 0.42, 0.62, -1.05, 1.05, BODY, 1),
    bx(-0.9, 2.8, 2.63, 2.68, -1.05, 1.05, ROOF, 2),
    { geo: new THREE.BoxGeometry(0.2385, 0.05, 2.1), matrix: T(2.886, 2.594, 0, 0, 0, -0.576), color: ROOF, id: 2 },
    bx(-0.9, 2.8, 0.42, 2.68, 1.0, 1.05, BODY, 3), bx(2.8, 3.0, 0.42, 2.55, 1.0, 1.05, BODY, 3),
    bx(-0.9, 2.8, 0.42, 2.68, -1.05, -1.0, BODY, 3), bx(2.8, 3.0, 0.42, 2.55, -1.05, -1.0, BODY, 3),
    bx(-0.95, -0.9, 0.62, 2.63, -1.0, 1.0, BODY, 5),
    bx(2.94, 3.0, 0.62, 2.55, 0.9, 1.0, BODY, 6), bx(2.94, 3.0, 0.62, 2.55, -1.0, -0.9, BODY, 6),
    bx(2.94, 3.0, 2.52, 2.58, -0.9, 0.9, BODY, 7),
    bx(-2.8, 3.0, 0.42, 0.6, 1.05, 1.062, ROCKER, 8), bx(-2.8, 3.0, 0.42, 0.6, -1.062, -1.05, ROCKER, 8),
    bx(2.98, 3.08, 0.36, 0.52, -1.0, 1.0, BUMPER, 9),
    bx(-3.12, -2.96, 0.38, 0.62, -1.0, 1.0, BUMPER, 10),
  ];
  add(new THREE.Mesh(mergeParts(box), paint)).name = 'lola-box';

  // glass: windshield on the nose slope, one side window each side, a pale glint
  const glassMat = wash(0x1c2226, { glow: [0xf2c476, 0], mottle: 0.8, gran: 0.4, pool: 0.4, gaps: 0.2, side: THREE.DoubleSide });
  const n = new THREE.Vector3(-0.809, 0.588, 0), along = new THREE.Vector3(-0.588, -0.809, 0);
  const wsM = new THREE.Matrix4().makeBasis(along, new THREE.Vector3(0, 0, 1), n).setPosition(-2.205 + n.x * 0.035, 2.025 + n.y * 0.035, 0);
  const win = new THREE.Shape(); [[-1.15, 1.6], [-2.41, 1.6], [-1.87, 2.35], [-1.15, 2.35]].forEach(([x, y], i) => (i ? win.lineTo(x, y) : win.moveTo(x, y))); win.closePath();
  const winGeo = new THREE.ShapeGeometry(win);
  const glassGeo = mergeParts([
    { geo: new THREE.PlaneGeometry(1.1, 1.9), matrix: wsM, id: 1 },
    { geo: winGeo, matrix: T(0, 0, 1.066), id: 2 },
    { geo: winGeo, matrix: T(0, 0, -1.066, Math.PI, 0, 0, [-1, 1, 1]), id: 3 },
  ], 0);
  add(new THREE.Mesh(glassGeo, glassMat), false).name = 'lola-glass';
  const glint = wash(0x9fb6c2, { opacity: 0.35, transparent: true, side: THREE.DoubleSide, lowEdge: 0 });
  const g1 = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 1.0), glint); g1.applyMatrix4(wsM.clone().multiply(T(0.1, 0, 0.004, 0, 0, 0.5)));
  const g2 = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.72), glint); g2.position.set(-1.62, 1.97, 1.07); g2.rotation.z = 0.62;
  body.add(g1, g2);

  // wheels: tyre + hub, four meshes sharing one material
  const wheelMat = wash(0xffffff, { ...(({ color, ...r }) => r)(SURFACE.rubber), vertexColors: true, partId: true });
  const wheelGeo = mergeParts([
    { geo: new THREE.CylinderGeometry(0.42, 0.42, 0.28, 20), matrix: T(0, 0, 0, 0, Math.PI / 2), color: 0x2f2e2f, id: 1 },
    { geo: new THREE.CylinderGeometry(0.2, 0.2, 0.3, 12), matrix: T(0, 0, 0, 0, Math.PI / 2), color: 0x8d9296, id: 2 },
  ], 2);
  const wheels = [];
  for (const x of [2.0, -1.85]) for (const z of [0.93, -0.93]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat); w.position.set(x, 0.42, z); w.castShadow = true; w.receiveShadow = true; w.name = 'lola-wheel';
    root.add(w); wheels.push(w);
  }

  // lights: tail, head bar, cab glass, cargo strip, the warm spill
  const tailMat = wash(0xc2463c, { glow: [0xff5a3c, 0], mottle: 0.4, gran: 0.3, pool: 0.3, gaps: 0.1 });
  const tail = [0.95, -0.95].map((z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.1), tailMat); m.position.set(3.01, 1.55, z); m.name = 'lola-tail'; return add(m, false); });
  const head = add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 1.7), surface('lamp', { glow: [0xf8dc97, 0] })), false);
  head.position.set(-3.06, 1.25, 0); head.name = 'lola-head';
  const cargo = add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.04, 0.04), surface('lamp', { glow: [0xf8dc97, 0] })), false);
  cargo.position.set(1.55, 2.59, 0); cargo.name = 'lola-cargo-light';
  const spill = glowDecal(0xf2c476, 2.2, 1);
  spill.rotation.x = -Math.PI / 2; spill.position.set(4.1, 0.065, 0); spill.name = 'lola-spill'; spill.visible = false;
  // a hotter core where the light leaves the door (at night the brightest thing)
  const core = glowDecal(0xfff0c8, 1.1, 1); core.position.set(-0.45, 0, 0.001); core.scale.set(1, 1.35, 1); spill.add(core);
  root.add(spill);
  const glowOf = (m, v) => { const u = m.uniforms.uGlow.value; if (u.w !== v) { u.w = v; m.uniformsNeedUpdate = true; } };
  const lamps = { tail: 0, head: 0, cab: 0, cargo: 0, spill: 0 };
  function setLamps(v = {}) {
    Object.assign(lamps, v);
    glowOf(tailMat, clamp(lamps.tail));
    glowOf(head.material, 0.9 * clamp(lamps.head));
    glowOf(glassMat, 0.32 * clamp(lamps.cab));
    glowOf(cargo.material, 0.95 * clamp(lamps.cargo));
    const s = clamp(lamps.spill);
    spill.visible = s > 0.002; spill.userData.wash = s * L.lamps.spill; core.userData.wash = s * Math.min(1, L.lamps.spill * 1.15);
    spill.scale.setScalar(lerp(0.4, 1, s));
    interior.userData.wash = lerp(0.4, 1, clamp(lamps.cargo));
    glowOf(interior.material, clamp(lamps.cargo) * lerp(0.16, 0.5, L.lamps.glow));
  }

  // the interior (one mesh)
  const LINER = 0xd9d6cf, FLOOR = 0x8a8f93, SHELF = 0xe3c896, TILEBOX = 0xe9e4d8, BIN = 0x2f6d72, LEVEL = 0xffbb2f;
  const ip = [
    bx(-0.88, 2.94, 0.62, 2.61, 0.985, 1.0, LINER, 1), bx(-0.88, 2.94, 0.62, 2.61, -1.0, -0.985, LINER, 1),
    bx(-0.88, 2.94, 2.61, 2.63, -0.985, 0.985, LINER, 2), bx(-0.9, -0.885, 0.62, 2.61, -0.985, 0.985, LINER, 3),
    bx(-0.88, 2.94, 0.62, 0.628, -0.985, 0.985, FLOOR, 4),
  ];
  for (const y of [1.1, 1.55, 2.0]) ip.push(bx(-0.86, 1.46, y - 0.04, y, -0.985, -0.585, SHELF, 5));
  for (const x of [-0.84, 0.3, 1.42]) ip.push(bx(x, x + 0.04, 0.628, 2.3, -0.985, -0.96, SHELF, 6));
  const items = [
    [-0.74, -0.38, 1.1, 0.22, TILEBOX], [-0.28, 0.12, 1.1, 0.18, TILEBOX], [0.42, 0.86, 1.1, 0.24, BIN],
    [-0.76, -0.34, 1.55, 0.24, BIN], [-0.22, 0.14, 1.55, 0.2, TILEBOX], [0.4, 0.78, 1.55, 0.18, TILEBOX],
    [-0.72, -0.36, 2.0, 0.2, TILEBOX], [-0.24, 0.2, 2.0, 0.24, BIN], [0.46, 1.3, 2.0, 0.06, LEVEL],
  ];
  items.forEach(([x0, x1, y, h, c], i) => ip.push(bx(x0, x1, y, y + h, c === LEVEL ? -0.8 : -0.95, c === LEVEL ? -0.74 : -0.62, c, 10 + i)));
  const interior = new THREE.Mesh(mergeParts(ip), wash(0xffffff, { vertexColors: true, partId: true, mottle: 0.8, gran: 0.6, scale: 0.9, gaps: 0.4, glow: [0xf6d08e, 0] }));
  interior.name = 'lola-interior'; interior.receiveShadow = true; interior.userData.wash = 0.4;
  body.add(interior);

  // lettering: logo and canvas decals, +z side only
  const logo = decal(logoTexture(o.onTexture), 2.7, 0.71);
  logo.position.set(0.45, 2.0, 1.052); logo.renderOrder = 4; logo.name = 'lola-logo';
  const low = o.tier === 'low';
  const sideTex = canvasTex(low ? 1024 : 2048, low ? 432 : 864, (g, w) => drawSide(g, w));
  sideTex.anisotropy = 8;
  const side = decal(sideTex, 3.8, 1.603);
  side.position.set(1.05, 1.65, 1.052); side.renderOrder = 4; side.name = 'lola-lettering';
  body.add(logo, side);
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load(`600 64px Inter`), document.fonts.load(`italic 600 92px Inter`), document.fonts.load(`500 44px Inter`)])
      .then(() => { drawSide(sideTex.image.getContext('2d'), sideTex.image.width); sideTex.needsUpdate = true; if (o.onTexture) o.onTexture(); })
      .catch(() => {});
  }

  // the roll-up door (section 6.2): ten slats on the real path
  const slatGeo = new THREE.BoxGeometry(0.03, 0.19, 1.80);
  const slatMat = wash(ROOF, { ...PAINT, ink: 0.6 }); // lighter ink: ten ribs read as one door, not ten boxes
  const slats = [];
  for (let i = 0; i < 10; i++) {
    const s = new THREE.Mesh(slatGeo, slatMat); s.name = 'lola-slat'; s.castShadow = true; s.receiveShadow = true;
    body.add(s); slats.push(s);
  }
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.07), surface('black'));
  strap.position.set(0.024, -0.04, 0); slats[0].add(strap);
  const Lv = 1.78, r = 0.12, arc = r * Math.PI / 2;
  const door = {
    slats, v: 0,
    set(v) {
      door.v = v = clamp(v);
      slats.forEach((s, i) => {
        const d = i * 0.19 + 0.095 + v * 1.90;
        if (d <= Lv) { s.position.set(2.97, 0.62 + d, 0); s.rotation.z = 0; }
        else if (d <= Lv + arc) { const a = (d - Lv) / r; s.position.set(2.97 - r * (1 - Math.cos(a)), 0.62 + Lv + r * Math.sin(a), 0); s.rotation.z = a; }
        else { s.position.set(2.85 - (d - Lv - arc), 2.52, 0); s.rotation.z = Math.PI / 2; }
      });
    },
  };
  door.set(0);

  // the springs: a 12 mm drop when she wakes, a 6 mm bounce when the door stops or a crate leaves
  let bounce = null;
  const settle = (kind = 'stop') => { bounce = { kind, t: 0 }; };
  const update = (dt) => {
    if (!bounce) return false;
    bounce.t += dt;
    const t = bounce.t, wake = bounce.kind === 'wake';
    const done = t >= (wake ? 0.5 : 1.2);
    body.position.y = done ? 0 : wake ? -0.012 * (t / 0.1) * Math.exp(1 - t / 0.1) : -0.006 * Math.sin((t * Math.PI * 2) / 0.42) * Math.exp(-3.2 * t);
    if (done) bounce = null;
    return !done;
  };

  setLamps({ tail: L.lamps.glow, head: L.lamps.glow, cab: L.lamps.cab ? 1 : 0, cargo: 0, spill: 0 });
  const vanBox = new THREE.Box3(new THREE.Vector3(-3.12, 0, -1.066), new THREE.Vector3(3.08, 2.68, 1.066));
  return { root, body, door, wheels, lights: { tail, head, cab: glassMat, cargo, spill }, interior, box: vanBox, lamps, setLamps, settle, update };
}

// The bathroom (7): runner, tiled pad, the kit's shower (valve wall van side), panel, vanity, mirror.
export const MEMBRANE_TINT = null; // the owner's switch: 0x037887 paints the waterproofing teal (today the kit's orange)
const wc = (g) => { watercolorize(g, bathPick(MAT)); return g; };

function buildRunner() {
  const root = new THREE.Group(); root.name = 'runner';
  const KRAFT = 0xc9a877, STRIPE = 0x037887, W = 1.7, TH = 0.012;
  // a unit strip (x 0..1) scaled to the length out
  const geo = mergeParts([
    bx(0, 1, 0, TH, -W / 2, W / 2, KRAFT, 1),
    bx(0, 1, TH, TH + 0.002, -W / 2 + 0.06, -W / 2 + 0.095, STRIPE, 2),
    bx(0, 1, TH, TH + 0.002, W / 2 - 0.095, W / 2 - 0.06, STRIPE, 3),
  ]);
  const mat = wash(0xffffff, { vertexColors: true, partId: true, mottle: 0.9, gran: 0.8, scale: 0.8, gaps: 0.3, hatch: { axis: [0, 0, 1], perUnit: 14, alpha: 0.12, width: 0.6, wobble: 0.4 } });
  // the path: van floor (x 2.55), sill (3.0), ramp to the street (3.75), flat to 4.1
  const P = [[2.55, 0.628], [3.0, 0.628], [3.75, 0.02], [4.1, 0.02]];
  const segs = [];
  let total = 0;
  for (let i = 1; i < P.length; i++) {
    const [x0, y0] = P[i - 1], [x1, y1] = P[i], len = Math.hypot(x1 - x0, y1 - y0);
    const m = new THREE.Mesh(geo, mat); m.position.set(x0, y0, 0); m.rotation.z = Math.atan2(y1 - y0, x1 - x0);
    m.receiveShadow = true; m.name = 'runner-strip'; root.add(m);
    segs.push({ m, at: total, len, x0, y0, dx: (x1 - x0) / len, dy: (y1 - y0) / len });
    total += len;
  }
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, W, 22), wash(KRAFT, { mottle: 0.9, gran: 0.8, scale: 1.2, gaps: 0.3 }));
  roll.rotation.x = Math.PI / 2; roll.castShadow = true; roll.receiveShadow = true; roll.name = 'runner-roll';
  root.add(roll);
  const set = (v) => {
    v = clamp(v);
    const s = v * total;
    let lead = segs[0];
    for (const g of segs) {
      const out = clamp(s - g.at, 0, g.len);
      g.m.visible = out > 1e-4; g.m.scale.x = Math.max(1e-4, out);
      if (s >= g.at) lead = g;
    }
    const along = Math.min(s - lead.at, lead.len), rr = lerp(0.18, 0.03, v);
    roll.visible = v < 0.999;
    roll.scale.set(rr, 1, rr);
    roll.position.set(lead.x0 + lead.dx * along - lead.dy * rr, lead.y0 + lead.dy * along + lead.dx * rr + TH, 0);
    roll.rotation.y = -s / 0.1;
  };
  set(0);
  return { root, set, total };
}

export function buildBath() {
  const root = new THREE.Group(); root.name = 'bath';
  const runner = buildRunner();

  // the pad: tile on a thin base, a trim edge
  const pad = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.06, 1.7), surface('floorTile'));
  pad.position.set(5.5, 0.03, -0.15); pad.receiveShadow = true; pad.name = 'bath-pad';
  const trim = new THREE.Mesh(mergeParts([
    bx(4.03, 6.97, 0, 0.066, 0.68, 0.72, 0xf3f0e4, 1), bx(4.03, 6.97, 0, 0.066, -1.02, -0.98, 0xf3f0e4, 1),
    bx(4.03, 4.07, 0, 0.066, -1.0, 0.7, 0xf3f0e4, 2), bx(6.93, 6.97, 0, 0.066, -1.0, 0.7, 0xf3f0e4, 2),
  ]), wash(0xffffff, { ...(({ color, ...r }) => r)(SURFACE.trim), vertexColors: true, partId: true }));
  trim.receiveShadow = true; trim.name = 'bath-pad-trim';
  root.add(pad, trim);

  // the shower: valve wall on the van side, open front toward the camera
  const V = new THREE.Vector3(), B3 = new THREE.Box3();
  let shower = null, mirror = true;
  for (const m of [true, false]) {
    const g = makeShower({ footprint: 'walkIn', finish: 'subway', threshold: 'curbless', enclosure: 'glass', head: 'rain', mirror: m, cut: 'head', apron: false, wallH: 2.2 });
    g.position.set(4.35, 0.06, -0.85);
    root.add(g); root.updateMatrixWorld(true);
    const k = g.userData.kit;
    if (k.valveWorld(V).x < k.box(B3).getCenter(new THREE.Vector3()).x) { shower = g; mirror = m; break; }
    root.remove(g);
  }
  if (!shower) throw new Error('scene-van: the valve wall is not on the van side with either mirror value');
  const kit = shower.userData.kit, P = kit.parts, Ly = P.layers;
  if (MEMBRANE_TINT !== null) {
    const c = hexV3(MEMBRANE_TINT);
    shower.traverse((m) => { if (m.isMesh && m.name.startsWith('membrane')) m.material.uniforms.uColor.value.copy(c); });
  }

  const extras = new THREE.Group(); extras.name = 'bath-extras';
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.87, 2.2, 0.1), surface('trim'));
  panel.position.set(6.415, 0.06 + 1.1, -0.9); panel.castShadow = true; panel.receiveShadow = true; panel.name = 'bath-panel';
  const vanity = wc(newVanity(0.6, 0.45, { float: 0.42 })); vanity.position.set(6.42, 0.06, -0.85); vanity.name = 'bath-vanity';
  const mirrorG = wc(roundMirror(0.26)); mirrorG.position.set(6.42, 1.62, -0.85); mirrorG.name = 'bath-mirror';
  extras.add(panel, vanity, mirrorG);
  root.add(extras);
  extras.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });

  // the build clock (section 7)
  const byPrefix = (grp, pre) => { const out = []; if (grp) grp.traverse((m) => { if (m.isMesh && m.name.startsWith(pre)) out.push(m); }); return out; };
  const floorOf = { framing: byPrefix(P.floor, 'framing'), backer: byPrefix(P.floor, 'backer'), membrane: byPrefix(P.floor, 'membrane') };
  const finishParts = [P.walls, P.caps, P.curb, P.drain].filter(Boolean);
  const panMeshes = []; if (P.floor) P.floor.traverse((m) => { if (m.isMesh && !/^(framing|backer|membrane)/.test(m.name)) panMeshes.push(m); });
  const washAll = (list, v) => { for (const o of [].concat(list).flat(2)) if (o) setWash(o, v); };
  let stageNow = null, ringOn = false;
  const build = (name) => { if (stageNow !== name) { kit.setBuild(name); stageNow = name; } };
  const FIN = 3.45;
  function set(t) {
    t = clamp(t, 0, 5);
    root.visible = t >= 1.2;
    washAll([pad, trim], ease.smooth(seg(t, 1.2, 1.6)));
    shower.visible = t >= 1.5;
    extras.visible = t >= 3.9;
    if (!shower.visible) { if (ringOn) { kit.ring(false); ringOn = false; } kit.spray(0); kit.valveTurn(0); return; }
    build(t < 2.05 ? 'rough' : t < FIN ? 'membrane' : 'finish');
    const fr = ease.out(seg(t, 1.5, 2.2));
    washAll([Ly.framing, P.rough, floorOf.framing], fr);
    Ly.framing.position.y = P.rough.position.y = lerp(-0.25, 0, fr);
    // board drops onto the wet walls (the valve wall stays open, as on site)
    const bk = ease.out(seg(t, 2.05, 2.7));
    washAll([Ly.backer, floorOf.backer], bk);
    Ly.backer.position.y = lerp(0.45, 0, bk);
    const mOn = t >= 2.85;
    Ly.membrane.visible = mOn;
    for (const m of floorOf.membrane) if (!mOn) m.visible = false;
    washAll([Ly.membrane, floorOf.membrane], ease.smooth(seg(t, 2.85, 3.3)));
    // tile, with the niche and the grab bar
    washAll([...finishParts, ...panMeshes, P.niche, P.grabBar], ease.smooth(seg(t, FIN, 4.1)));
    for (const o of [P.niche, P.grabBar]) if (o) o.visible = t >= FIN;
    const gl = ease.out(seg(t, 3.9, 4.5));
    P.glass.visible = t >= 3.9; P.glass.position.x = 0.6 * (1 - gl); washAll(P.glass, gl);
    const ex = seg(t, 3.9, 4.5);
    vanity.scale.setScalar(lerp(0.85, 1, ease.back(ex)));
    washAll(extras, ease.smooth(ex));
    // fixtures, the gold ring, the lever, the water
    P.head.visible = P.valve.visible = t >= FIN;
    washAll([P.head, P.valve], ease.smooth(seg(t, 4.4, 4.8)));
    if ((t >= 4.6) !== ringOn) { ringOn = t >= 4.6; kit.ring(ringOn); }
    kit.valveTurn(ease.inOut(seg(t, 4.7, 5.0)));
    kit.spray(ease.out(seg(t, 4.85, 5.0)));
  }
  // the kit's box, finished, in its own frame
  set(5); root.updateMatrixWorld(true);
  const kb = kit.box(new THREE.Box3()), sp = shower.position;
  const kitBox = new THREE.Box3(kb.min.clone().sub(sp), kb.max.clone().sub(sp));
  set(0);
  return { root, runner, kit, shower, mirror, extras, pad, set, kitBox };
}

// The crates (section 8): slats, straps, label (C10); they slide out onto the pad, one opens at a time.
const CRATES = [
  { name: 'bathrooms', words: ['BATHROOMS'], stow: [1.0, 0], pad: [4.75, -0.1], out: 2 },
  { name: 'kitchens', words: ['KITCHENS'], stow: [1.9, -0.45], pad: [5.6, -0.1], out: 1 },
  { name: 'tile', words: ['TILE +', 'MICROCEMENT'], stow: [1.9, 0.45], pad: [6.45, -0.1], out: 0 },
];
export const CRATE_NAMES = CRATES.map((c) => c.name);
const STAGGER = 0.14, SHARE = 1 - 2 * STAGGER;

// the small kitchen (one merged mesh)
function crateKitchen() {
  const OAK = 0xb48a52, STONE = 0xcfc7b7, WALL = 0xe9e4da, SPLASH = 0xf4f1ea, JOINT = 0xcfc8ba, TEAL = 0x037887;
  const zW = -0.3, zF = zW + 0.05;
  const ps = [
    bx(-0.75, 0.75, 0, 0.03, -0.32, 0.3, 0xc9a26b, 1),
    bx(-0.75, 0.75, 0.03, 1.13, zW, zF, WALL, 2),
    bx(-0.75, 0.75, 0.42, 0.72, zF, zF + 0.006, SPLASH, 3),
  ];
  // 5 x 12 tiles, running bond
  for (let r = 1; r < 5; r++) ps.push(bx(-0.75, 0.75, 0.42 + r * 0.06 - 0.002, 0.42 + r * 0.06 + 0.002, zF + 0.006, zF + 0.009, JOINT, 4));
  for (let r = 0; r < 5; r++) for (let c = 1; c < 12; c++) {
    const x = -0.75 + (c + (r % 2 ? 0.5 : 0)) * 0.125;
    if (x < 0.74) ps.push(bx(x - 0.002, x + 0.002, 0.42 + r * 0.06, 0.42 + (r + 1) * 0.06, zF + 0.006, zF + 0.009, JOINT, 4));
  }
  for (const cx of [-0.48, 0, 0.48]) {
    ps.push(bx(cx - 0.23, cx + 0.23, 0.03, 0.43, zF, zF + 0.3, OAK, 5));
    ps.push(bx(cx - 0.002, cx + 0.002, 0.06, 0.4, zF + 0.3, zF + 0.304, 0x7d5a32, 6));
    for (const s of [-1, 1]) ps.push(bx(cx + s * 0.07 - 0.05, cx + s * 0.07 + 0.05, 0.36, 0.372, zF + 0.304, zF + 0.316, TEAL, 7));
  }
  ps.push(bx(-0.75, 0.75, 0.43, 0.46, zF, zF + 0.33, STONE, 8));
  for (const cx of [-0.48, 0.48]) ps.push(bx(cx - 0.23, cx + 0.23, 0.78, 1.08, zF, zF + 0.16, OAK, 9));
  ps.push(bx(-0.15, 0.15, 0.46, 0.463, zF + 0.06, zF + 0.26, 0x5d6366, 10));
  ps.push(bx(-0.012, 0.012, 0.46, 0.66, zF + 0.03, zF + 0.054, 0xa9b2b5, 11));
  ps.push(bx(-0.012, 0.012, 0.636, 0.66, zF + 0.03, zF + 0.15, 0xa9b2b5, 11));
  const m = new THREE.Mesh(mergeParts(ps), wash(0xffffff, { vertexColors: true, partId: true, mottle: 0.9, gran: 0.7, scale: 1.4, pool: 0.6, gaps: 0.4 }));
  m.castShadow = true; m.receiveShadow = true; m.name = 'crate-kitchen';
  const g = new THREE.Group(); g.name = 'scene-kitchens'; g.add(m);
  return g;
}

// tile and microcement: half-and-half wall and floor, a trowel
function crateTile() {
  const g = new THREE.Group(); g.name = 'scene-tile';
  const zW = -0.3, zF = zW + 0.05, H = 1.0, Y0 = 0.03, ch = H / 6;
  const ps = [bx(-0.65, 0, Y0, Y0 + H, zW, zF, 0xc9bcae, 1)];
  for (let r = 0; r < 6; r++) {
    const off = r % 2 ? 0.165 : 0, y0 = Y0 + r * ch + 0.005, y1 = Y0 + (r + 1) * ch - 0.005;
    for (let x = -0.65 - off; x < 0; x += 0.33) {
      const a = Math.max(-0.65, x + 0.005), b = Math.min(-0.003, x + 0.325);
      if (b - a > 0.02) ps.push(bx(a, b, y0, y1, zF, zF + 0.012, 0xf6f4ee, 2 + ((r * 7 + Math.round(x * 10)) % 5)));
    }
  }
  const tile = new THREE.Mesh(mergeParts(ps), wash(0xffffff, { ...(({ color, ...r }) => r)(SURFACE.porcelain), vertexColors: true, partId: true }));
  const MC = 0xcdc3b2;
  const micro = new THREE.Mesh(mergeParts([bx(0, 0.65, Y0, Y0 + H, zW, zF, MC, 1), bx(0, 0.65, 0, Y0, zF, zF + 0.5, MC, 2)]),
    wash(0xffffff, { ...(({ color, ...r }) => r)(SURFACE.microcement), vertexColors: true, partId: true }));
  const floor = new THREE.Mesh(new THREE.BoxGeometry(0.65, Y0, 0.5), surface('floorTile'));
  floor.position.set(-0.325, Y0 / 2, zF + 0.25);
  // the trowel stands, its blade leaning on the microcement
  const tr = trowel(); watercolorize(tr, bathPick(MAT));
  tr.scale.setScalar(2);
  tr.rotation.set(-0.22, 0, -0.18);
  tr.position.set(0.33, Y0 + 0.12, zF + 0.05);
  for (const m of [tile, micro, floor]) { m.castShadow = true; m.receiveShadow = true; }
  tile.name = 'crate-tile-subway'; micro.name = 'crate-tile-micro'; floor.name = 'crate-tile-floor';
  g.add(tile, micro, floor, tr);
  tr.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}
function crateGeo() {
  const ps = [], S = 0.8, H = 0.62, T2 = 0.02, n = 5, h = H / n;
  for (let i = 0; i < n; i++) {
    const y0 = i * h + 0.006, y1 = (i + 1) * h - 0.006;
    ps.push(bx(-S / 2, S / 2, y0, y1, S / 2 - T2, S / 2, 0xe3c896, 1 + i), bx(-S / 2, S / 2, y0, y1, -S / 2, -S / 2 + T2, 0xe3c896, 1 + i));
    ps.push(bx(-S / 2, -S / 2 + T2, y0, y1, -S / 2, S / 2, 0xe3c896, 1 + i), bx(S / 2 - T2, S / 2, y0, y1, -S / 2, S / 2, 0xe3c896, 1 + i));
  }
  ps.push(bx(-S / 2, S / 2, 0, 0.02, -S / 2, S / 2, 0xd6b886, 8));
  for (const x of [-1, 1]) for (const z of [-1, 1]) ps.push(bx(x * S / 2 - 0.03, x * S / 2 + 0.03, 0, H, z * S / 2 - 0.03, z * S / 2 + 0.03, 0x2f6d72, 9));
  return mergeParts(ps);
}
function crateLabel(lines) {
  return canvasTex(256, 96, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#1f2324'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if ('letterSpacing' in g) g.letterSpacing = '2px';
    let px = 34;
    g.font = `700 ${px}px ${FONT}`;
    const widest = () => Math.max(...lines.map((l) => g.measureText(l).width));
    while (widest() > w - 16 && px > 18) { px -= 1; g.font = `700 ${px}px ${FONT}`; }
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * px * 1.08));
  });
}
export function buildCrates() {
  const root = new THREE.Group(); root.name = 'crates';
  const geo = crateGeo();
  const mat = wash(0xffffff, { ...(({ color, ...r }) => r)(SURFACE.lumber), vertexColors: true, partId: true });
  // the lid: hinged on its far edge (local z 0..0.8)
  const lidGeo = mergeParts([bx(-0.4, 0.4, 0, 0.03, 0, 0.8, 0xe3c896, 1), bx(-0.4, 0.4, 0.03, 0.036, 0.34, 0.46, 0x2f6d72, 2)]);
  const scenes = { kitchens: crateKitchen(), tile: crateTile() };
  const crates = CRATES.map((c) => {
    const group = new THREE.Group(); group.name = `crate-${c.name}`;
    const body = new THREE.Mesh(geo, mat); body.castShadow = true; body.receiveShadow = true;
    const lid = new THREE.Group(); lid.position.set(0, 0.62, -0.4);
    const board = new THREE.Mesh(lidGeo, mat); board.castShadow = true; board.receiveShadow = true; lid.add(board);
    const tex = crateLabel(c.words);
    const label = decal(tex, 0.6, 0.225); label.position.set(0, 0.36, 0.402); label.renderOrder = 4;
    const slot = new THREE.Group(); slot.name = `crate-slot-${c.name}`; slot.visible = false;
    if (scenes[c.name]) slot.add(scenes[c.name]);
    group.add(body, lid, label, slot);
    group.position.set(c.stow[0], 0.628, c.stow[1]);
    root.add(group);
    const P = [[c.stow[0], 0.628], [2.62, 0.628], [3.0, 0.6], [3.82, 0.035], [4.18, 0.06], [c.pad[0], 0.06]];
    const at = [0];
    for (let i = 1; i < P.length; i++) at.push(at[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return { name: c.name, group, lid, label, slot, out: c.out, P, at, len: at[at.length - 1], u: 0,
      stow: new THREE.Vector3(c.stow[0], 0.628, c.stow[1]), pad: new THREE.Vector3(c.pad[0], 0.06, c.pad[1]) };
  });
  const kitBase = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.62), surface('floorTile'));
  kitBase.position.set(0, 0.03, 0); kitBase.castShadow = true; kitBase.receiveShadow = true; kitBase.name = 'crate-kit-base';
  const kitSlot = new THREE.Group(); kitSlot.name = 'crate-kit';
  crates[0].slot.add(kitBase, kitSlot);

  // a point on a crate's path at s, and its slope
  const pathAt = (c, s) => {
    s = clamp(s, 0, c.len);
    let i = 1; while (i < c.P.length - 1 && c.at[i] < s) i++;
    const k = (s - c.at[i - 1]) / Math.max(1e-6, c.at[i] - c.at[i - 1]);
    return [lerp(c.P[i - 1][0], c.P[i][0], k), lerp(c.P[i - 1][1], c.P[i][1], k)];
  };
  // slide(v): crate k over v k*STAGGER .. +SHARE; onLeave(i) as it crosses the sill
  function slide(v, onLeave) {
    for (let i = 0; i < crates.length; i++) {
      const c = crates[i], u = ease.inOut(seg(v, c.out * STAGGER, c.out * STAGGER + SHARE)), s = u * c.len;
      const sill = c.at[2];
      if (onLeave && c.u * c.len < sill && s >= sill) onLeave(i);
      c.u = u;
      const [x, y] = pathAt(c, s), a = pathAt(c, s - 0.15), b = pathAt(c, s + 0.15);
      const z = lerp(c.stow.z, c.pad.z, ease.smooth(seg(s, 0.3, c.at[4])));
      c.group.position.set(x, y, z);
      c.group.rotation.z = Math.atan2(b[1] - a[1], Math.max(1e-6, b[0] - a[0]));
    }
  }
  // open(i, v): lid up 100 degrees (v 0..0.4); the scene pops up (v 0.3..1)
  function open(i, v) {
    const c = crates[i];
    v = clamp(v);
    c.lid.rotation.x = -(100 * Math.PI / 180) * ease.inOut(seg(v, 0, 0.4));
    const s = seg(v, 0.3, 1), e = ease.back(s);
    c.slot.visible = s > 0;
    c.slot.position.y = lerp(0.2, 0.7, e);
    c.slot.scale.setScalar(Math.max(0.001, lerp(0.2, 1, e)));
    setWash(c.slot, ease.smooth(s));
  }
  const centre = (i, out = new THREE.Vector3()) => crates[i].group.localToWorld(out.set(0, 0.31, 0));
  return { root, crates, slide, open, centre, scenes, kitSlot, kitBase };
}

// The map (9): map on a board, orcas rising through it, a small Lola on a loop. A shape, not a route.
// Map point (u, v) from the top-left: x = (u - 0.5) * 4, z = (v - 0.5) * 6.
const MX = (u) => (u - 0.5) * 4, MZ = (v) => (v - 0.5) * 6, MAP_Y = 0.03;
const LOOP = [[0.30, 0.62], [0.40, 0.64], [0.44, 0.72], [0.44, 0.82], [0.36, 0.88], [0.31, 0.85], [0.27, 0.74], [0.24, 0.66]];
export const ORCA = {
  // rise, hold, sink, period, first rise (s); size (m); place (u, v)
  breach: { up: 0.7, hold: 0.5, down: 0.9, every: 8.65, first: 2.6, w: 0.68, h: 0.66, uv: [0.095, 0.545] },
  pair: { up: 1.4, hold: 2.2, down: 1.6, every: 11, first: 1.0, w: 0.76, h: 0.375, uv: [0.305, 0.485] },
};
export const LAP = 14;
// an orca at map clock t: 0 under, 1 up; and the breach arc's phase
export function orcaAt(o, t) {
  if (t < o.first) return { k: 0, p: 0, since: -1 };
  const p = (t - o.first) % o.every;
  if (p < o.up) return { k: ease.out(p / o.up), p: -1 + p / o.up, since: p };
  if (p < o.up + o.hold) return { k: 1, p: 0, since: p };
  if (p < o.up + o.hold + o.down) { const q = (p - o.up - o.hold) / o.down; return { k: 1 - ease.in(q), p: q, since: p }; }
  return { k: 0, p: 1, since: p };
}

export function buildMapSet() {
  const root = new THREE.Group(); root.name = 'map-set'; root.visible = false;
  const board = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.03, 6.3), wash(0xf1e6cf, { mottle: 0.8, gran: 0.7, scale: 0.6, gaps: 0.3 }));
  board.position.y = 0.015; board.receiveShadow = true; board.name = 'map-board';
  root.add(board);

  // orcas: a pivot on the water line, tilted back 35 degrees
  const mkOrca = (o, name) => {
    const pivot = new THREE.Group(); pivot.name = `orca-${name}`;
    pivot.position.set(MX(o.uv[0]), MAP_Y, MZ(o.uv[1]));
    pivot.rotation.x = -35 * Math.PI / 180;
    const ring = glowDecal(0xffffff, 0.4, 0.5);
    ring.rotation.x = -Math.PI / 2; ring.position.set(MX(o.uv[0]), MAP_Y + 0.004, MZ(o.uv[1])); ring.visible = false; ring.name = `orca-ring-${name}`;
    ring.renderOrder = 3;
    root.add(pivot, ring);
    return { o, pivot, ring, mesh: null };
  };
  const orcas = { breach: mkOrca(ORCA.breach, 'breach'), pair: mkOrca(ORCA.pair, 'pair') };

  // small Lola: one merged box van, nose toward +x
  const mini = new THREE.Mesh(mergeParts([
    bx(-0.13, 0.07, 0.012, 0.105, -0.048, 0.048, BODY, 1),
    bx(0.07, 0.13, 0.012, 0.075, -0.046, 0.046, BODY, 2),
    bx(-0.128, 0.068, 0.105, 0.112, -0.046, 0.046, 0x8d9296, 3),
    bx(-0.12, 0.06, 0.06, 0.07, 0.048, 0.051, 0xf4f1ea, 4), bx(-0.12, 0.06, 0.06, 0.07, -0.051, -0.048, 0xf4f1ea, 4),
    bx(-0.1, -0.06, 0, 0.03, -0.05, 0.05, 0x1f2324, 5), bx(0.06, 0.1, 0, 0.03, -0.05, 0.05, 0x1f2324, 5),
  ]), wash(0xffffff, { ...PAINT, vertexColors: true, partId: true }));
  mini.castShadow = true; mini.receiveShadow = true; mini.name = 'map-lola';
  root.add(mini);
  const curve = new THREE.CatmullRomCurve3(LOOP.map(([u, v]) => new THREE.Vector3(MX(u), MAP_Y, MZ(v))), true, 'centripetal');
  // 24 gold dashes behind her (solid paint: glow vanished on the sand)
  const dashes = [];
  const dashGeo = new THREE.BoxGeometry(0.075, 0.006, 0.026), dashMat = wash(0xffbb2f, { mottle: 0.5, gran: 0.4, pool: 0, gaps: 0, ink: 0.7, glow: [0xffd36b, 0.25] });
  for (let i = 0; i < 24; i++) {
    const u = (i + 0.5) / 24, p = curve.getPointAt(u), t = curve.getTangentAt(u);
    const d = new THREE.Mesh(dashGeo, dashMat);
    d.rotation.y = Math.atan2(-t.z, t.x);
    d.position.set(p.x, MAP_Y + 0.004, p.z); d.name = 'map-dash'; d.userData.u = u;
    root.add(d); dashes.push(d);
  }

  // the picture and the orcas load late (page-van.js decides when)
  let loading = null;
  const set = { root, loaded: false };
  set.load = (phone) => {
    if (loading) return loading;
    const L = new THREE.TextureLoader(); L.setCrossOrigin('anonymous');
    const get = (url) => new Promise((res) => {
      const tex = L.load(url, () => res(tex), undefined, () => res(null));
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    });
    loading = Promise.all([get(`https://duetright.github.io/3d-site/r/20261211-9/assets/img/pnw-map-wseattle-${phone ? 700 : 1100}.webp`), get('https://duetright.github.io/3d-site/r/20261211-9/assets/img/wc-orca-breach.webp?v=1cf50918'), get('https://duetright.github.io/3d-site/r/20261211-9/assets/img/wc-orca-pair.webp?v=832874b5')]).then(([map, breach, pair]) => {
      if (map) {
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(4, 6), wash(0xffffff, { map, mottle: 0.3, gaps: 0.1, scale: 1.2 }));
        plane.rotation.x = -Math.PI / 2; plane.position.y = MAP_Y + 0.001; plane.receiveShadow = true; plane.name = 'map-picture';
        root.add(plane);
      }
      for (const [o, tex] of [[orcas.breach, breach], [orcas.pair, pair]]) {
        if (!tex) continue;
        const m = decal(tex, o.o.w, o.o.h, { order: 2 }); m.name = `orca-${o === orcas.pair ? 'pair' : 'breach'}-picture`;
        m.receiveShadow = false; m.position.y = -o.o.h / 2 - 0.02; o.mesh = m;
        if (o === orcas.breach) { const hinge = new THREE.Group(); hinge.add(m); o.pivot.add(hinge); o.hinge = hinge; m.position.y = o.o.h / 2; hinge.position.y = -o.o.h - 0.02; }
        else o.pivot.add(m);
      }
      set.loaded = true;
      set.at(set.t || 0);
      return set;
    });
    return loading;
  };
  // every moving part at map clock t (pure)
  const P = new THREE.Vector3(), Tn = new THREE.Vector3();
  set.t = 0;
  set.at = (t) => {
    set.t = t;
    for (const [name, o] of Object.entries(orcas)) {
      const s = orcaAt(o.o, t);
      if (o.mesh) {
        if (name === 'breach') {
          // up at a slant, upright at the top, down the other way (Home's breach arc)
          o.hinge.position.y = lerp(-o.o.h - 0.02, -0.06, s.k);
          o.hinge.rotation.z = s.p < 0 ? 0.45 * s.p : 0.5 * s.p;
          o.mesh.visible = s.k > 0.001;
        } else {
          o.mesh.position.y = lerp(-o.o.h / 2 - 0.02, o.o.h / 2 - 0.03, s.k);
          o.mesh.visible = s.k > 0.001;
        }
      }
      // the ring: 1.2 s from the surface, wider and fainter
      const r = s.since >= 0 ? seg(s.since, 0.15, 1.35) : 1;
      o.ring.visible = s.since >= 0 && r > 0 && r < 1;
      o.ring.scale.setScalar(lerp(0.6, 1.6, ease.out(r)));
      o.ring.userData.wash = (1 - r) * (1 - r);
      if (name === 'pair') o.ring.scale.x *= 1.5;
    }
    const u = (t / LAP) % 1;
    curve.getPointAt(u, P); curve.getTangentAt(u, Tn);
    mini.position.copy(P);
    mini.rotation.y = Math.atan2(-Tn.z, Tn.x);
    for (const d of dashes) {
      const age = (u - d.userData.u + 1) % 1;
      const lit = t >= d.userData.u * LAP && age > 0.012 && age < 0.6 ? 1 - age / 0.6 : 0;
      d.visible = lit > 0.02;
      d.scale.set(lerp(0.25, 1, Math.min(1, lit * 1.6)), 1, lerp(0.5, 1, lit));
    }
  };
  set.curve = curve; set.orcas = orcas; set.mini = mini; set.dashes = dashes;
  set.at(0);
  return set;
}
