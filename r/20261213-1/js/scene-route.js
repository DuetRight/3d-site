// scene-route.js: Our Process v2. The 12 real process steps as stops on a drive down
// California Ave SW, north to south, across a drawn map of West Seattle.
// Coastline, streets, parks, the avenue, its cross streets and home base come from
// OpenStreetMap (© OpenStreetMap contributors, ODbL), simplified by tools/build_ws_map.py.
// 1 scene unit = 100 m. x = east, z = south.
import {
  THREE, C, Stage, tier, hasWebGL, markNoWebGL, motionOK, clamp, lerp, ease, damp, sectionProgress, rng,
  M, mesh, contactShadow, texSoftDot,
} from './kit.js?v=5ce0975c';
import { makeIcons } from './process-icons.js?v=fee72587';
import { addProcessCraft } from './page-process.js?v=5b0fc0c3';
import { buildHomeBase, buildVan, mergeStatic } from './home-base.js?v=4bee2b65';

const section = document.querySelector('[data-stage="route"]');
const canvas = section && section.querySelector('canvas');
if (canvas) {
  if (!hasWebGL()) { markNoWebGL(); section.classList.remove('is-loading'); }
  else boot().catch((err) => { console.error(err); markNoWebGL(); section.classList.remove('is-loading'); });
}

function loadImage(url) {
  return new Promise((res, rej) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = rej; im.src = url; });
}

async function boot() {
  // QA 2026-12-03: the map painting starts with the data, not after it (same tier rule as init); a failed load gives null
  const mapImg = loadImage(tier() === 'high' ? new URL('../assets/img/ws-map-2048.jpg?v=bfd9247b', import.meta.url).href : new URL('../assets/img/ws-map-1024.jpg?v=9f008ab2', import.meta.url).href).catch(() => null);
  const [data, hImg] = await Promise.all([
    fetch(new URL('../assets/data/ws-map.json?v=aedebeed', import.meta.url).href).then((r) => { if (!r.ok) throw new Error('map data ' + r.status); return r.json(); }),
    loadImage(new URL('../assets/img/ws-height.png?v=9603ef01', import.meta.url).href),
  ]);
  if (document.fonts && document.fonts.load) {
    try { await Promise.all([document.fonts.load('700 20px Inter'), document.fonts.load('italic 600 20px Inter')]); } catch (e) { /* labels fall back to system fonts */ }
  }
  await init(data, hImg, mapImg);
}

const PLATEAU = 0.9;               // top of the bluff, scene units (90 m)
const UNITS_PER_MI = 16.09344;
const PHASE_NAMES = ['Before the work', 'During the work', 'After the work'];
const pad2 = (n) => String(n).padStart(2, '0');
const deg = (d) => (d * Math.PI) / 180;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function heightSampler(img, W, H) {
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const px = g.getImageData(0, 0, img.width, img.height).data;
  const w = img.width, h = img.height;
  return (x, z) => {
    const u = clamp(x / W + 0.5) * (w - 1), v = clamp(z / H + 0.5) * (h - 1);
    const i = Math.min(w - 2, Math.floor(u)), j = Math.min(h - 2, Math.floor(v)), fu = u - i, fv = v - j;
    const a = px[(j * w + i) * 4], b = px[(j * w + i + 1) * 4], c0 = px[((j + 1) * w + i) * 4], d = px[((j + 1) * w + i + 1) * 4];
    return (((a * (1 - fu) + b * fu) * (1 - fv) + (c0 * (1 - fu) + d * fu) * fv) / 255) * PLATEAU;
  };
}

function densify(pts, step) {
  const out = [];
  for (let k = 0; k < pts.length; k++) {
    const [x, z] = pts[k];
    if (out.length) {
      const [px, pz] = out[out.length - 1];
      const n = Math.ceil(Math.hypot(x - px, z - pz) / step);
      for (let j = 1; j < n; j++) out.push([px + ((x - px) * j) / n, pz + ((z - pz) * j) / n]);
    }
    out.push([x, z]);
  }
  return out;
}
const pairs = (flat) => { const o = []; for (let k = 0; k < flat.length; k += 2) o.push([flat[k], flat[k + 1]]); return o; };

// Merges simple geometries into one non-indexed geometry with a per-part vertex colour.
function mergeColored(parts) {
  const pos = [], nor = [], col = [];
  for (const [geo, color] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.computeVertexNormals();
    const c = new THREE.Color(color);
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(c.r, c.g, c.b); }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}

// Unit "soft block": footprint -0.5..0.5, height 0..1, chamfered top edge, a roof-ish darker top.
function softBlockGeometry() {
  const c = 0.16, t = 1 - 0.12;
  const B = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
  const I = [[-0.5 + c, -0.5 + c], [0.5 - c, -0.5 + c], [0.5 - c, 0.5 - c], [-0.5 + c, 0.5 - c]];
  const pos = [], col = [];
  const tri = (a, b, d, shade) => { pos.push(...a, ...b, ...d); for (let k = 0; k < 3; k++) col.push(shade, shade, shade); };
  for (let k = 0; k < 4; k++) {
    const a = B[k], b = B[(k + 1) % 4], ia = I[k], ib = I[(k + 1) % 4];
    const a0 = [a[0], 0, a[1]], b0 = [b[0], 0, b[1]], a1 = [a[0], t, a[1]], b1 = [b[0], t, b[1]];
    tri(a0, a1, b0, 1); tri(b0, a1, b1, 1);                                   // wall
    const ia1 = [ia[0], 1, ia[1]], ib1 = [ib[0], 1, ib[1]];
    tri(a1, ia1, b1, 0.95); tri(b1, ia1, ib1, 0.95);                          // chamfer
  }
  const T = I.map(([x, z]) => [x, 1, z]);
  tri(T[0], T[2], T[1], 0.86); tri(T[0], T[3], T[2], 0.86);                   // roof plane
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  // flip any triangle whose normal points into the block, so every face is lit from outside
  const p = g.attributes.position.array, n = g.attributes.normal.array;
  for (let i = 0; i < p.length; i += 9) {
    const cx = (p[i] + p[i + 3] + p[i + 6]) / 3, cy = (p[i + 1] + p[i + 4] + p[i + 7]) / 3 - 0.45, cz = (p[i + 2] + p[i + 5] + p[i + 8]) / 3;
    if (n[i] * cx + n[i + 1] * cy + n[i + 2] * cz < 0) {
      for (let k = 0; k < 3; k++) { const a = i + 3 + k, b = i + 6 + k; [p[a], p[b]] = [p[b], p[a]]; }
    }
  }
  g.computeVertexNormals();
  return g;
}

// go-live W5: a plain block for phones (4 walls and a darker roof, 10 triangles; the soft block has 22)
function plainBlockGeometry() {
  const pos = [], col = [];
  const tri = (a, b, d, shade) => { pos.push(...a, ...b, ...d); for (let k = 0; k < 3; k++) col.push(shade, shade, shade); };
  const B = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
  for (let k = 0; k < 4; k++) {
    const a = B[k], b = B[(k + 1) % 4];
    const a0 = [a[0], 0, a[1]], b0 = [b[0], 0, b[1]], a1 = [a[0], 1, a[1]], b1 = [b[0], 1, b[1]];
    tri(a0, b0, a1, 1); tri(b0, b1, a1, 1);
  }
  const T = B.map(([x, z]) => [x, 1, z]);
  tri(T[0], T[2], T[1], 0.86); tri(T[0], T[3], T[2], 0.86);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const p = g.attributes.position.array;                     // every face lit from outside (as softBlockGeometry does)
  for (let i = 0; i < p.length; i += 9) {
    const cx = (p[i] + p[i + 3] + p[i + 6]) / 3, cy = (p[i + 1] + p[i + 4] + p[i + 7]) / 3 - 0.45, cz = (p[i + 2] + p[i + 5] + p[i + 8]) / 3;
    const n = g.attributes.normal.array;
    if (n[i] * cx + n[i + 1] * cy + n[i + 2] * cz < 0) for (let k = 0; k < 3; k++) { const a = i + 3 + k, b = i + 6 + k; [p[a], p[b]] = [p[b], p[a]]; }
  }
  g.computeVertexNormals();
  return g;
}

// Text label drawn to a canvas, shown as a sprite at a constant size on screen.
function makeLabel(text, style) {
  const S = 3;
  const st = Object.assign({ size: 14, weight: 700, italic: false, color: '#424143', halo: 'rgba(255,250,240,.92)', bg: null, track: 0, upper: false, padX: 10, padY: 6 }, style);
  const str = st.upper ? text.toUpperCase() : text;
  const font = `${st.italic ? 'italic ' : ''}${st.weight} ${st.size * S}px Inter, "Avenir Next", system-ui, sans-serif`;
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  g.font = font;
  if ('letterSpacing' in g) g.letterSpacing = `${st.track * st.size * S}px`;
  const lines = str.split('\n');                     // '\n' makes a stacked label (the phone's home-base label)
  const tw = Math.max(...lines.map((l) => g.measureText(l).width));
  const lh = st.size * 1.25 * S;
  const w = Math.ceil(tw + (st.padX * 2 + 6) * S), h = Math.ceil(lh * lines.length + (st.padY * 2 + 4) * S);
  c.width = w; c.height = h;
  g.font = font;
  if ('letterSpacing' in g) g.letterSpacing = `${st.track * st.size * S}px`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (st.bg) {
    const r = h / 2 - 3 * S;
    g.fillStyle = 'rgba(15,52,56,.18)';
    g.beginPath(); g.roundRect(3 * S, 4 * S, w - 6 * S, h - 7 * S, r); g.fill();
    g.fillStyle = st.bg;
    g.beginPath(); g.roundRect(3 * S, 2 * S, w - 6 * S, h - 7 * S, r); g.fill();
  }
  const ty = st.bg ? h / 2 - 1.5 * S : h / 2;
  lines.forEach((l, i) => {
    const ly = ty + (i - (lines.length - 1) / 2) * lh;
    if (st.halo) { g.lineJoin = 'round'; g.lineWidth = 4 * S; g.strokeStyle = st.halo; g.strokeText(l, w / 2, ly); }
    g.fillStyle = st.color; g.fillText(l, w / 2, ly);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false });
  const sp = new THREE.Sprite(mat);
  sp.renderOrder = 20;
  sp.userData.px = [w / S, h / S];
  return sp;
}

function badgeSprite(n, color) {
  const S = 3, R = 15;
  const c = document.createElement('canvas');
  c.width = c.height = (R * 2 + 8) * S;
  const g = c.getContext('2d');
  const m = c.width / 2;
  g.fillStyle = 'rgba(15,52,56,.22)'; g.beginPath(); g.arc(m, m + 2 * S, R * S, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fffdfa'; g.beginPath(); g.arc(m, m, R * S, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#' + new THREE.Color(color).getHexString(); g.beginPath(); g.arc(m, m, (R - 2.5) * S, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff'; g.font = `800 ${14 * S}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(n), m, m + 0.5 * S);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false }));
  sp.renderOrder = 21;
  sp.userData.px = [c.width / S, c.height / S];
  return sp;
}

// Level 1 finish (DESIGN-SPEC 4) is on unless ?finish=0 put .finish-off on <html> (process.html, head script).
// With it off the scene renders exactly as approved: approved fog and label inks, no miniatures at the stops.
const FINISH = !document.documentElement.classList.contains('finish-off');
const INK = '#2c2b2e';
const PARAMS = new URLSearchParams(location.search);
const IDLE_MS = 5000;              // idle motion (chevrons, pulses, icon sway) stops 5 s after the last input
// QA 2026-12-03: the drive is built in steps that hand the main thread back to the browser, not in one long task
const nextTask = () => (window.scheduler && scheduler.yield ? scheduler.yield() : new Promise((r) => setTimeout(r, 0)));

async function init(data, hImg, mapImg) {
  const motion = motionOK();
  const q = tier();
  const stage = new Stage(canvas, { tier: q, fov: 36, near: 0.1, far: 700, exposure: 1.0, envIntensity: 0.36, shadows: q === 'high' });
  const { scene, camera, renderer } = stage;
  const draw = stage.draw; stage.draw = () => {};   // no frames while the drive is built in steps (the lights come last)
  const hi = stage.tier === 'high', lo = stage.tier === 'low';
  const W = data.meta.w, H = data.meta.h;
  const hAt = heightSampler(hImg, W, H);
  const HX = data.home.x, HZ = data.home.z, HY = hAt(HX, HZ);   // 4005 32nd Ave SW
  const clearOfHome = (x, z) => Math.hypot(x - HX, z - HZ) > 0.8;
  const timeU = { value: 0 };
  const rand = rng(11);
  window.__dr = Object.assign(window.__dr || {}, { stage, force: null, data });   // ui-process.js made beats, beat, go
  // a lost GPU context (E9) leaves a blank stage: show the static route picture instead, as without WebGL
  // (kept after a restore too: three.js does not re-upload this scene's textures, so the picture is the safe twin)
  canvas.addEventListener('webglcontextlost', () => { section.classList.add('ctx-lost'); }, false);
  scene.fog = new THREE.Fog(FINISH ? 0xfffdfa : 0xf4efe6, 400, 800);
  const inkLineMat = new THREE.LineBasicMaterial({ color: 0x2c2b2e, transparent: true, opacity: 0.42 });
  const addInkEdges = (root, threshold = 26) => {
    const targets = [];
    root.traverse((o) => {
      if (!o.isMesh || o.userData.noInk || o.material?.transparent || o.geometry?.type === 'PlaneGeometry' || o.geometry?.type === 'CircleGeometry') return;
      targets.push(o);
    });
    for (const o of targets) {
      const eg = new THREE.EdgesGeometry(o.geometry, threshold);
      if (eg.attributes.position && eg.attributes.position.count > 0) {
        const lines = new THREE.LineSegments(eg, inkLineMat);
        lines.renderOrder = (o.renderOrder || 0) + 1;
        o.add(lines);
      } else {
        eg.dispose();
      }
    }
  };

  // ---------- the drawn map: watercolor washes on a relief of the peninsula ----------
  // the painting was requested in boot(), with the data; the stage stays hidden until it is in (or failed)
  const tex = new THREE.Texture(); tex.colorSpace = THREE.SRGBColorSpace;
  let mapReady = false;
  mapImg.then((im) => { if (im) { tex.image = im; tex.needsUpdate = true; } mapReady = true; stage.invalidate(); });
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  // go-live W5 (2026-11-29): phones and mid desktops draw the map inside the 80k triangle budget (DESIGN-SPEC 12):
  // a coarser relief, fewer and simpler trees and blocks, fewer points along the streets. The high tier is as before.
  const ST = hi ? 1 : lo ? 6 : 5;
  const tgeo = new THREE.PlaneGeometry(W, H, Math.max(8, Math.round((hImg.width - 1) / ST)), Math.max(8, Math.round((hImg.height - 1) / ST)));
  const tp = tgeo.attributes.position;
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = -tp.getY(i); tp.setXYZ(i, x, hAt(x, z), z); }
  tgeo.computeVertexNormals();
  const tmat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.93, metalness: 0 });
  tmat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = timeU;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vH; varying vec2 vXZ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vH = position.y; vXZ = position.xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; varying float vH; varying vec2 vXZ;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float wet = 1.0 - smoothstep(0.004, 0.03, vH);
        float wv = sin(vXZ.x * 2.1 + uTime * 0.6 + sin(vXZ.y * 1.3)) * sin(vXZ.y * 2.7 - uTime * 0.45 + sin(vXZ.x * 0.9));
        diffuseColor.rgb += wet * wv * 0.022;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.5, wet);');
  };
  const terrain = new THREE.Mesh(tgeo, tmat);
  terrain.receiveShadow = true;
  scene.add(terrain);
  scene.add(mesh(new THREE.BoxGeometry(W, 0.56, H), M(0xeee4cf, { r: 0.95 }), 0, -0.32, 0, false, false)); // paper edge, kept below the water
  const sheetShadow = contactShadow(W * 1.25, H * 1.15, 0.28); sheetShadow.position.y = -0.62; scene.add(sheetShadow);
  await nextTask();

  // ---------- streets (ribbons that follow the relief) ----------
  function ribbons(sets) {
    const P = [], Cc = [], N = [], I = [];
    let base = 0;
    for (const { lines, flags, width, lift, color } of sets) {
      const col = new THREE.Color(color);
      lines.forEach((flat, li) => {
        const pts = densify(pairs(flat), hi ? 0.25 : 1.5);
        const n = pts.length;
        if (n < 2) return;
        const bridge = flags && flags[li];
        for (let k = 0; k < n; k++) {
          const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)];
          let tx = b[0] - a[0], tz = b[1] - a[1];
          const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
          let mit = 1;
          if (k > 0 && k < n - 1) {
            const sx = pts[k + 1][0] - pts[k][0], sz = pts[k + 1][1] - pts[k][1], sl = Math.hypot(sx, sz) || 1;
            mit = 1 / Math.max(0.5, (tx * sx + tz * sz) / sl);
          }
          const nx = -tz * width * 0.5 * mit, nz = tx * width * 0.5 * mit;
          const [x, z] = pts[k];
          let y = hAt(x, z);
          if (bridge) y = Math.max(y, 0.3);
          y += lift;
          P.push(x + nx, y, z + nz, x - nx, y, z - nz);
          Cc.push(col.r, col.g, col.b, col.r, col.g, col.b);
          N.push(0, 1, 0, 0, 1, 0);
          if (k < n - 1) { const v = base + k * 2; I.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); }
        }
        base += n * 2;
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
    g.setIndex(base > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
    return g;
  }
  const roadMat = (order) => {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 - order, polygonOffsetUnits: -2 - order });
    return m;
  };
  const R = data.roads, Bf = data.bridges;
  const casing = new THREE.Mesh(ribbons([
    { lines: R.art, flags: Bf.art, width: 0.17, lift: 0.014, color: 0xd8b47a },
    { lines: R.hwy, flags: Bf.hwy, width: 0.24, lift: 0.014, color: 0xc49a61 },
  ]), roadMat(1));
  const fill = new THREE.Mesh(ribbons([
    { lines: R.res, flags: Bf.res, width: 0.085, lift: 0.012, color: 0xfcf7ec },
    { lines: R.art, flags: Bf.art, width: 0.115, lift: 0.017, color: 0xfffaf0 },
    { lines: R.hwy, flags: Bf.hwy, width: 0.17, lift: 0.017, color: 0xf8ecd4 },
  ]), roadMat(2));
  casing.renderOrder = 1; fill.renderOrder = 2;
  casing.receiveShadow = fill.receiveShadow = true;
  scene.add(casing, fill);

  // ferry lanes out of Fauntleroy, dashed on the water
  const ferryMat = new THREE.LineDashedMaterial({ color: 0xf2fbf8, dashSize: 0.35, gapSize: 0.28, transparent: true, opacity: 0.75 });
  for (const f of data.ferries) {
    const pts = pairs(f).map(([x, z]) => new THREE.Vector3(x, 0.02, z));
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ferryMat);
    line.computeLineDistances(); scene.add(line);
  }

  // ---------- California Ave SW: the route ----------
  const route = densify(pairs(data.route), 0.08);
  const RS = [0];
  for (let k = 1; k < route.length; k++) RS.push(RS[k - 1] + Math.hypot(route[k][0] - route[k - 1][0], route[k][1] - route[k - 1][1]));
  const LEN = RS[RS.length - 1];
  const routeAt = (s) => {
    s = clamp(s, 0, LEN);
    let lo2 = 0, hi2 = RS.length - 1;
    while (hi2 - lo2 > 1) { const mid = (lo2 + hi2) >> 1; if (RS[mid] <= s) lo2 = mid; else hi2 = mid; }
    const t = RS[hi2] === RS[lo2] ? 0 : (s - RS[lo2]) / (RS[hi2] - RS[lo2]);
    return [lerp(route[lo2][0], route[hi2][0], t), lerp(route[lo2][1], route[hi2][1], t)];
  };
  const headingAt = (s) => { // compass heading of travel, radians clockwise from north
    const a = routeAt(s - 1.4), b = routeAt(s + 1.4);
    return Math.atan2(b[0] - a[0], -(b[1] - a[1]));
  };
  const project = (x, z) => { let best = 0, bd = 1e9; route.forEach(([px, pz], k) => { const d = (px - x) ** 2 + (pz - z) ** 2; if (d < bd) { bd = d; best = k; } }); return RS[best]; };
  const S = data.stops.map((st) => project(st.x, st.z));
  const B1 = (S[4] + S[5]) / 2, B2 = (S[8] + S[9]) / 2;
  const phaseOf = (k) => (k < 5 ? 0 : k < 9 ? 1 : 2); // k = 0-based stop index
  const PHASE = [C.teal, C.orange, C.gold];

  {
    const P = [], AS = [], AD = [], I = [];
    const halfW = 0.32;
    route.forEach(([x, z], k) => {
      const a = route[Math.max(0, k - 1)], b = route[Math.min(route.length - 1, k + 1)];
      let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const y = hAt(x, z) + 0.03;
      P.push(x - tz * halfW, y, z + tx * halfW, x + tz * halfW, y, z - tx * halfW);
      AS.push(RS[k], RS[k]); AD.push(-1, 1);
      if (k < route.length - 1) { const v = k * 2; I.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('aS', new THREE.Float32BufferAttribute(AS, 1));
    g.setAttribute('aSide', new THREE.Float32BufferAttribute(AD, 1));
    g.setIndex(I);
    var routeU = {
      uProg: { value: 0 }, uTime: timeU, uMotion: { value: motion ? 1 : 0 }, uB1: { value: B1 }, uB2: { value: B2 },
      uC0: { value: new THREE.Color(C.teal) }, uC1: { value: new THREE.Color(C.orange) }, uC2: { value: new THREE.Color(C.gold) },
      uDone: { value: new THREE.Color(0x9aa7a4) },
    };
    const routeMat = new THREE.ShaderMaterial({
      uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), routeU),
      vertexShader: `
        attribute float aS; attribute float aSide;
        varying float vS; varying float vSide;
        #include <fog_pars_vertex>
        void main() {
          vS = aS; vSide = aSide;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `
        uniform float uProg; uniform float uTime; uniform float uMotion; uniform float uB1; uniform float uB2;
        uniform vec3 uC0; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uDone;
        varying float vS; varying float vSide;
        #include <fog_pars_fragment>
        void main() {
          vec3 ph = vS < uB1 ? uC0 : (vS < uB2 ? uC1 : uC2);
          float ahead = smoothstep(uProg - 0.05, uProg + 0.05, vS);
          float a = abs(vSide);
          float core = 1.0 - smoothstep(0.24, 0.29, a);
          float rim = (1.0 - smoothstep(0.31, 0.37, a)) * (1.0 - core);
          float glow = pow(max(0.0, 1.0 - a), 2.4) * (0.10 + 0.30 * ahead);
          vec3 col = mix(uDone, ph, ahead);
          float ch = fract((vS - uTime * 0.7 * uMotion) * 1.3 + a * 1.6);
          float chev = ahead * core * (smoothstep(0.0, 0.05, ch) - smoothstep(0.12, 0.18, ch));
          col = mix(col, vec3(1.0), chev * 0.55);
          vec3 c = mix(ph, vec3(1.0), rim);
          c = mix(c, col, core);
          gl_FragColor = vec4(c, clamp(core + rim + glow, 0.0, 1.0));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
      transparent: true, depthWrite: false, fog: true,
      polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
    });
    const rib = new THREE.Mesh(g, routeMat);
    rib.renderOrder = 4;
    scene.add(rib);
  }
  await nextTask();

  // ---------- trees (instanced low-poly firs in the parks and greenbelts) ----------
  {
    const parts = hi ? [
      [new THREE.CylinderGeometry(0.04, 0.06, 0.3, 5, 1, true).translate(0, 0.15, 0), 0x755942],
      [new THREE.ConeGeometry(0.27, 0.62, 6, 1, true).translate(0, 0.52, 0), 0x4b6b5c],
      [new THREE.ConeGeometry(0.19, 0.48, 6, 1, true).translate(0, 0.88, 0), 0x5b7c68],
    ] : [[new THREE.ConeGeometry(0.25, 1.05, 6, 1, true).translate(0, 0.62, 0), 0x527362]];   // W5: one cone, 6 triangles
    const geo = mergeColored(parts);
    const all = data.trees;
    const keep = hi ? 1 : lo ? 0.2 : 0.25;
    const idx = [];
    for (let k = 0; k < all.length; k += 3) if (rand() < keep && clearOfHome(all[k], all[k + 1])) idx.push(k);
    const inst = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, flatShading: true }), idx.length);
    const m4 = new THREE.Matrix4(), qn = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), cc = new THREE.Color();
    const up = new THREE.Vector3(0, 1, 0);
    idx.forEach((k, i) => {
      const x = all[k], z = all[k + 1], s = all[k + 2] * 0.24;
      ps.set(x, hAt(x, z) - 0.01, z); qn.setFromAxisAngle(up, rand() * 6.28); sc.set(s, s * (0.9 + rand() * 0.35), s);
      inst.setMatrixAt(i, m4.compose(ps, qn, sc));
      const v = 0.82 + rand() * 0.26; cc.setRGB(v * (0.96 + rand() * 0.08), v, v * (0.94 + rand() * 0.08)); inst.setColorAt(i, cc);
    });
    inst.castShadow = true; inst.receiveShadow = true;
    scene.add(inst);
  }

  // ---------- soft blocks: houses and main-street buildings along the drive ----------
  {
    const all = data.blocks;
    const keep = hi ? 1 : lo ? 0.22 : 0.3;
    const idx = [];
    for (let k = 0; k < all.length; k += 7) if (rand() < keep && clearOfHome(all[k], all[k + 1])) idx.push(k);
    const palette = ['#f4ede0', '#eae0cd', '#dee6df', '#f1e6d4', '#e4d5c0', '#d7e3e0', '#ece4d6', '#d4e0dc', '#e9dcc7', '#f6f1e6', '#d9d0c1'].map((h) => new THREE.Color(h));
    const inst = new THREE.InstancedMesh(hi ? softBlockGeometry() : plainBlockGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93 }), idx.length);
    const m4 = new THREE.Matrix4(), qn = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    idx.forEach((k, i) => {
      const [x, z, along, depth, h, rot, c] = all.slice(k, k + 7);
      ps.set(x, hAt(x, z) - 0.03, z); qn.setFromAxisAngle(up, rot); sc.set(depth, h + 0.03, along);
      inst.setMatrixAt(i, m4.compose(ps, qn, sc));
      inst.setColorAt(i, palette[c % palette.length]);
    });
    inst.castShadow = true; inst.receiveShadow = true;
    scene.add(inst);
  }
  await nextTask();

  // ---------- the twelve stops ----------
  const builders = makeIcons(() => stage.invalidate());
  addProcessCraft(builders);
  const paperM = M(0xfffdfa, { r: 0.88 }), postM = M(0x3d4a4c, { r: 0.72 });
  const sprites = [];
  // the discs, posts and soft shadows never move: one group for all twelve, merged below (fewer draw calls)
  const stopBase = new THREE.Group(), phaseM = PHASE.map((c) => M(c, { r: 0.75 }));
  let shadowM = null;
  const stops = data.stops.map((st, i) => {
    const s = S[i];
    const [x, z] = routeAt(s);
    const th = headingAt(s);
    const rx = Math.cos(th), rz = Math.sin(th);             // the right-hand side of travel (west, heading south)
    const gx = x + rx * 0.5, gz = z + rz * 0.5, gy = hAt(gx, gz);
    const g = new THREE.Group();
    g.position.set(gx, gy, gz);
    stopBase.add(mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.04, 40), paperM, gx, gy + 0.02, gz));
    stopBase.add(mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.02, 40), phaseM[phaseOf(i)], gx, gy + 0.006, gz, false, false));
    stopBase.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 8), postM, gx, gy + 0.33, gz));
    const icon = mergeStatic(builders[i]());
    icon.position.y = 0.72;
    addInkEdges(icon, 26);
    g.add(icon);
    const sh = contactShadow(0.7, 0.7, 0.35); sh.position.set(gx, gy + 0.004, gz);
    if (shadowM) sh.material = shadowM; else shadowM = sh.material;
    stopBase.add(sh);
    scene.add(g);
    const badge = badgeSprite(i + 1, PHASE[phaseOf(i)]);
    badge.position.set(gx, gy + 0.66, gz);
    scene.add(badge); sprites.push({ sp: badge, kind: 'badge' });
    const chip = makeLabel(st.street, { size: 13, weight: 700, color: '#ffffff', bg: '#0f3438', halo: null, padX: 9, padY: 5 });
    chip.center.set(1.04, 0.5);                               // right-aligned, ending just east of the avenue
    chip.position.set(x - rx * 0.42, hAt(x, z) + 0.08, z - rz * 0.42);
    scene.add(chip); sprites.push({ sp: chip, kind: 'chip', stop: i });
    // stop 01's house is a deep box: with Stan at its door (FINISH minis) it rides higher, so his head shows under it
    return { g, icon, s, street: st.street, lift: FINISH && i === 0 ? 0.1 : 0 };
  });
  const stopBaseMerged = mergeStatic(stopBase);
  addInkEdges(stopBaseMerged, 28);
  scene.add(stopBaseMerged);
  await nextTask();

  // ---------- home base: the office on 32nd Ave SW (position from the OpenStreetMap address points) ----------
  const DIO = 0.04;                                   // diorama scale: 4x life size, like the stop icons
  const homeBase = buildHomeBase(() => stage.invalidate(), { team4: PARAMS.get('team') === '4' });
  const home = homeBase.group;
  home.position.set(HX, HY, HZ);
  home.rotation.y = Math.PI / 2;                      // the office faces east, onto 32nd Ave SW
  home.scale.setScalar(DIO);
  addInkEdges(home, 26);
  scene.add(home);
  home.updateMatrixWorld(true);
  const homePin = new THREE.Group();                  // a gold pin that marks it from far away
  {
    const gold = M(C.gold, { r: 0.3, m: 0.45 });
    homePin.add(mesh(new THREE.SphereGeometry(0.24, 32, 20), gold, 0, 1.38, 0));
    const cone = mesh(new THREE.ConeGeometry(0.18, 1.0, 32), gold, 0, 0.86, 0); cone.rotation.x = Math.PI; homePin.add(cone);
    homePin.add(mesh(new THREE.SphereGeometry(0.085, 20, 14), M(0xfffdfa, { r: 0.4 }), 0, 1.42, 0.17));
    homePin.position.set(HX, HY + 0.15, HZ);
    scene.add(homePin);
    // phones get the same words on two lines above the pin, so the label stays inside a 390 px screen (matrix 2026-11-28)
    [['Home base · 4005 32nd Ave SW', false], ['Home base\n4005 32nd Ave SW', true]].forEach(([t, onNarrow]) => {
      const lab = makeLabel(t, { size: 13, weight: 700, color: FINISH ? INK : '#1f2324', bg: '#fbe7b5', halo: null, padX: 10, padY: 5 });
      lab.position.set(HX + (onNarrow ? 0 : 0.25), HY + 1.6, HZ);
      if (onNarrow) lab.center.set(0.38, -0.05);         // on a phone it sits above the pin, clear of stops 04-05
      scene.add(lab); sprites.push({ sp: lab, kind: 'home', eastward: !onNarrow, onNarrow });
    });
  }
  const homeRings = [0, 1].map(() => {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.62, 64), new THREE.MeshBasicMaterial({ color: C.gold, transparent: true, opacity: 0.5, depthWrite: false }));
    r.rotation.x = -Math.PI / 2; r.position.set(HX, HY + 0.03, HZ); r.renderOrder = 5;
    scene.add(r); return r;
  });
  // the van: parked at home base, then it drives the route
  const van = buildVan(() => stage.invalidate());
  van.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  addInkEdges(van, 24);
  scene.add(van);
  const vs = homeBase.vanSpot;
  const vanParkedAt = home.localToWorld(new THREE.Vector3(vs.x, vs.y, vs.z));
  const vanParkedRot = home.rotation.y + vs.rot;
  await nextTask();

  // ---------- map labels ----------
  const STY = {
    region: { size: 22, weight: 800, upper: true, track: 0.32, color: 'rgba(15,52,56,.62)', halo: 'rgba(255,250,240,.6)' },
    district: { size: 12, weight: 700, upper: true, track: 0.16, color: FINISH ? INK : '#3b3a3c', halo: 'rgba(255,250,240,.95)' },
    water: { size: 15, weight: 600, italic: true, color: '#eef8f5', halo: 'rgba(16,82,98,.55)' },
    park: { size: 11.5, weight: 600, italic: true, color: '#3f5f3a', halo: 'rgba(250,246,232,.92)' },
    cape: { size: 11, weight: 600, italic: true, color: '#2c5a60', halo: 'rgba(250,246,232,.85)' },
  };
  const calXAt = (z) => { let best = route[0]; for (const p of route) if (Math.abs(p[1] - z) < Math.abs(best[1] - z)) best = p; return best[0]; };
  for (const lb of data.labels) {
    if (lb.k === 'region') continue;
    const sp = makeLabel(lb.t, STY[lb.k] || STY.district);
    let x = lb.x;
    const y = lb.k === 'water' ? 0.15 : hAt(lb.x, lb.z) + 0.35;
    let eastward = false;
    if (lb.k === 'district' && Math.abs(lb.x - calXAt(lb.z)) < 2.5) {
      x = calXAt(lb.z) + 0.45;           // names that sit on the avenue read to its east, clear of the stop pins
      eastward = true;
    }
    sp.position.set(x, y, lb.z);
    scene.add(sp); sprites.push({ sp, kind: lb.k, eastward });
  }
  const stopDistrict = stops.map((st) => {
    const [x, z] = routeAt(st.s);
    const d = data.labels.filter((l) => l.k === 'district').map((l) => [Math.hypot(l.x - x, l.z - z), l.t]).sort((a, b) => a[0] - b[0])[0];
    return d && d[0] < 2.5 ? d[1] : '';
  });
  await nextTask();

  // ---------- "you are here": a glow and a pulse under the van ----------
  const marker = new THREE.Group();
  {
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: texSoftDot(), color: 0x2fb3c2, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = 0.012; glow.renderOrder = 6; marker.add(glow);
    const sh = contactShadow(0.7, 0.7, 0.45); sh.position.y = 0.006; marker.add(sh);
  }
  scene.add(marker);
  const pulse = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.26, 48), new THREE.MeshBasicMaterial({ color: C.teal, transparent: true, opacity: 0.5, depthWrite: false }));
  pulse.rotation.x = -Math.PI / 2; pulse.renderOrder = 6;
  scene.add(pulse);

  // ---------- light ----------
  scene.add(new THREE.HemisphereLight(0xfff9f0, 0xd8ccb5, 0.92));
  const key = new THREE.DirectionalLight(0xfff4e2, 1.95);
  scene.add(key, key.target);
  const camFill = new THREE.DirectionalLight(0xdce9ec, 0.52);   // soft light from the viewer's side, so the near faces never go black
  scene.add(camFill, camFill.target);
  if (renderer.shadowMap.enabled) {
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.5, far: 40 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
  }

  // ---------- camera ----------
  let sprK = 0.001, narrow = false;
  stage.onResize = (w, h) => {
    narrow = w <= 860;
    if (!narrow) camera.setViewOffset(w, h, -Math.min(0.14 * w, 220), 0, w, h); // subject sits between the card and the HUD
    else camera.setViewOffset(w, h, 0, h * 0.23, w, h);
    sprK = (2 * Math.tan(deg(camera.fov) / 2)) / h;
    for (const { sp } of sprites) sp.scale.set(sp.userData.px[0] * sprK, sp.userData.px[1] * sprK, 1);
  };
  stage.resize();

  const r0 = routeAt(0), r1 = routeAt(LEN);
  const ovT = new THREE.Vector3((r0[0] + r1[0]) / 2 * 0.6 + HX * 0.4, 0, (r0[1] + r1[1]) / 2 - 1.5);
  const OV = { heading: Math.PI * 2, pitch: deg(57) };   // north up (2π, so both swings take the short way)
  const HOME = { heading: deg(292), pitch: deg(14), dist: 1.08 };   // from the street side, a little south
  const homeT = new THREE.Vector3(HX - 0.11, HY + 0.07, HZ + 0.005);
  const fwd = (th) => [Math.sin(th), -Math.cos(th)];
  const cam = new THREE.Vector3();
  const place = (T, heading, pitch, dist) => {
    const [fx, fz] = fwd(heading);
    cam.set(T.x - fx * Math.cos(pitch) * dist, T.y + Math.sin(pitch) * dist, T.z - fz * Math.cos(pitch) * dist);
    camera.position.copy(cam); camera.lookAt(T);
  };
  const ovDist = () => {
    const vfov = deg(camera.fov);
    const aspect = stage.width / stage.height;
    const lz = (r1[1] - r0[1]) + 8;
    const share = narrow ? 0.58 : 0.74;
    const byH = (lz * Math.sin(OV.pitch)) / (2 * Math.tan(vfov / 2) * share);
    const byW = 26 / (2 * Math.tan(vfov / 2) * aspect * (narrow ? 0.95 : 0.55));
    return Math.max(byH, byW);
  };

  // ---------- scroll → state: 0 = home base, 1 = route overview, 2..13 = stops 1..12 ----------
  const titles = [...section.querySelectorAll('.stage-step[data-stop] h2')].map((h) => h.textContent.trim());
  const LAST = 13;
  const mapV = (p) => {
    const x = p * LAST;
    if (!motion) return Math.round(x);
    const i = Math.floor(x), f = x - i;
    return Math.min(LAST, i + ease.smooth(clamp((f - 0.16) / 0.68)));
  };
  let vT = 0, vS = 0, lastInput = performance.now();
  const poke = () => { lastInput = performance.now(); stage.invalidate(); };
  const onScroll = () => { vT = mapV(sectionProgress(section)); poke(); };
  window.addEventListener('scroll', onScroll, { passive: true });
  for (const ev of ['pointerdown', 'keydown', 'resize']) window.addEventListener(ev, poke, { passive: true });
  onScroll(); vS = vT;
  // __dr.go (ui-process.js) jumps the scroll and dispatches dr:beat; its promise resolves when the drive settles
  const waiters = [];
  section.addEventListener('dr:beat', (e) => {
    onScroll();
    if (e.detail.snap || !motion) vS = vT;
    e.detail.wait(new Promise((res) => { waiters.push(res); setTimeout(res, 3000); }));
  });

  // ---------- heads-up display (decorative; the step cards carry the real text) ----------
  const hud = section.querySelector('[data-hud]');
  const hudEls = hud && {
    main: hud.querySelector('[data-hud-main]'), sub: hud.querySelector('[data-hud-sub]'),
    meta: hud.querySelector('[data-hud-meta]'), fill: hud.querySelector('[data-hud-fill]'),
  };
  if (hud) {
    hud.style.setProperty('--b1', (((B1 - S[0]) / (S[11] - S[0])) * 100).toFixed(1) + '%');
    hud.style.setProperty('--b2', (((B2 - S[0]) / (S[11] - S[0])) * 100).toFixed(1) + '%');
  }
  const miles = (u) => (u / UNITS_PER_MI).toFixed(1);
  const lenMi = data.meta.route_mi.toFixed(1);
  let hudKey = '';
  const setHud = (w, s) => { // w: 0 = overview, k = stop k
    if (!hudEls) return;
    let mode, main, sub, meta;
    const k = clamp(Math.round(w), 1, 12);
    if (w < 0.5) {
      mode = 'overview'; main = 'Route overview'; sub = `California Ave SW · ${lenMi} mi · 12 stops`; meta = 'North end to SW Thistle St';
    } else if (Math.abs(w - Math.round(w)) < 0.2 || w > 11.8) {
      mode = 'stop'; main = `Stop ${pad2(k)} · ${stops[k - 1].street}`; sub = titles[k - 1] || '';
      meta = `${PHASE_NAMES[phaseOf(k - 1)]}${stopDistrict[k - 1] ? ' · ' + stopDistrict[k - 1] : ''}`;
    } else {
      const nxt = clamp(Math.ceil(w), 1, 12), d = Math.max(0, S[nxt - 1] - s);
      mode = 'drive'; main = 'Continue south on California Ave SW';
      sub = `Next: stop ${pad2(nxt)}, ${stops[nxt - 1].street} · ${d < 0.8 ? 'under 0.1' : miles(d)} mi`;
      meta = `${PHASE_NAMES[phaseOf(nxt - 1)]} · ${miles(s - S[0])} of ${miles(S[11] - S[0])} mi`;
    }
    const keyS = mode + main + sub + meta;
    if (keyS !== hudKey) {
      hudKey = keyS;
      hud.dataset.mode = mode;
      hudEls.main.textContent = main; hudEls.sub.textContent = sub; hudEls.meta.textContent = meta;
    }
    hudEls.fill.style.transform = `scaleX(${(w < 0.5 ? 0 : clamp((s - S[0]) / (S[11] - S[0]))).toFixed(4)})`;
  };

  // ---------- frame ----------
  const T = new THREE.Vector3(), Tc = new THREE.Vector3();
  const endPt = routeAt(S[11]);
  const fauntleroy = data.labels.find((l) => l.t === 'Fauntleroy') || { x: endPt[0] - 6, z: endPt[1] + 6 };
  const endDir = [fauntleroy.x - endPt[0], fauntleroy.z - endPt[1]];
  { const l = Math.hypot(endDir[0], endDir[1]) || 1; endDir[0] /= l; endDir[1] /= l; }
  const endHeading = Math.atan2(endDir[0], -endDir[1]);
  const shadowCam = key.shadow.camera;
  let ready = false;
  stage.onFrame((dt, time) => {
    let busy = false;
    timeU.value = time;
    if (window.__dr.force !== null) vT = vS = window.__dr.force;
    if (motion) { vS = damp(vS, vT, 3.6, dt); if (Math.abs(vS - vT) > 0.0005) busy = true; else vS = vT; } else vS = vT;
    const v = vS;
    const w = v - 1;                                   // drive state: 0 = overview, k = stop k
    const i = clamp(Math.floor(w), 1, 12), f = clamp(w - i);
    const s = w <= 1 ? S[0] : lerp(S[i - 1], S[Math.min(i, 11)], f);
    const near = 1 - clamp(Math.abs(w - Math.round(w)) * 2.6);
    const focus = w < 0.75 ? 0 : near;
    const [mx, mz] = routeAt(s);
    const th = headingAt(s);
    const my = hAt(mx, mz);

    // chase camera behind the van, nav style; leans toward each stop on arrival
    const [fx, fz] = fwd(th);
    const endW = smooth(11, 12, w);                    // last stop: pull back and look toward Fauntleroy
    Tc.set(mx + fx * 1.3 + endDir[0] * endW, my + 0.12, mz + fz * 1.3 + endDir[1] * endW);
    const fitK = narrow ? 1.3 : 1;
    const chase = {
      heading: lerp(th + 0.34 + focus * 0.12, endHeading, endW * 0.85),   // three-quarter view: the van's logo side shows
      pitch: lerp(deg(44), deg(39), focus) + endW * deg(5),
      dist: lerp(9.2, 8.0, focus) * fitK * (1 + endW * 0.35),
    };
    // home base → overview (0..1), overview → first stop (1..2), then the drive
    const od = ovDist();
    let heading, pitch, dist;
    if (v <= 1) {
      const e1 = ease.inOut(clamp(v));
      T.lerpVectors(homeT, ovT, e1);
      heading = lerp(HOME.heading, OV.heading, e1);
      pitch = lerp(HOME.pitch, OV.pitch, e1);
      dist = Math.exp(lerp(Math.log(HOME.dist * (narrow ? 1.45 : 1)), Math.log(od), e1));
    } else {
      const e2 = ease.inOut(clamp(v - 1));
      T.lerpVectors(ovT, Tc, e2);
      heading = lerp(OV.heading, chase.heading, e2);
      pitch = lerp(OV.pitch, chase.pitch, e2);
      dist = Math.exp(lerp(Math.log(od), Math.log(chase.dist), e2));
    }
    place(T, heading, pitch, dist);
    const eDrive = v <= 1 ? 0 : ease.inOut(clamp(v - 1));
    const homeW = 1 - smooth(0, 0.55, v);
    scene.fog.near = lerp(lerp(420, 11, eDrive * eDrive), 1.7, homeW);
    scene.fog.far = lerp(lerp(900, 34, eDrive * eDrive), 7.5, homeW);

    // route progress, the van and its glow
    routeU.uProg.value = w < 0.5 ? -1 : s;
    const driving = v > 1.3;
    if (driving) {
      van.position.set(mx, my + 0.012, mz);
      van.rotation.set(0, Math.PI / 2 - th, 0);
      van.scale.setScalar(0.1 * lerp(3.2, 1, eDrive));     // larger than the home base diorama, to read from the chase camera
    } else {
      van.position.copy(vanParkedAt);
      van.rotation.set(0, vanParkedRot, 0);
      van.scale.setScalar(DIO);
    }
    marker.visible = pulse.visible = driving;
    marker.position.set(mx, my + 0.02, mz);
    marker.scale.setScalar(lerp(3.2, 1, eDrive));
    const pk = motion ? (time * 0.7) % 1 : 0.35;
    pulse.position.set(mx, my + 0.03, mz);
    pulse.scale.setScalar((1 + pk * 2.2) * lerp(3.2, 1, eDrive));
    pulse.material.opacity = (1 - pk) * 0.5;
    const far = smooth(4, 30, dist);                   // 0 at the home base close-up, 1 from high up
    homeRings.forEach((r, j) => {
      const k2 = motion ? ((time * 0.45 + j * 0.5) % 1) : 0.4;
      r.scale.setScalar((1 + k2 * 1.6) * lerp(1, 2.4, far)); r.material.opacity = (1 - k2) * 0.5 * far;
    });
    homePin.visible = far > 0.02;
    homePin.scale.setScalar(lerp(0.3, 1.9, far));

    // stops: the one you are at grows and turns. From high up (the overview) the icons and figures are a few
    // pixels each, and the numbered badges carry the stops: they are left out there (a draw call each).
    const near3D = dist < 24;
    stops.forEach((st, k) => {
      st.g.visible = near3D;
      const fk = w < 0.75 ? 0 : clamp(1 - Math.abs(w - (k + 1)) * 1.4);
      st.icon.scale.setScalar(lerp(0.85, 1.35, fk) * lerp(2.0, 1, eDrive));
      st.icon.rotation.y = -th - 0.35 + (motion && hi ? Math.sin(time * 0.7 + k) * 0.25 : 0) + (1 - fk) * 0.5;
      st.icon.position.y = 0.86 + st.lift + fk * (0.12 + (motion && hi ? Math.sin(time * 1.4 + k) * 0.03 : 0));
    });

    // labels: all of them in the overview, nearby ones while driving, none at home base
    const overviewA = smooth(22, 50, dist);
    const awayA = smooth(3, 8, dist);
    const eastIsRight = Math.cos(heading) >= 0;        // screen-right is east when the camera faces north
    for (const it of sprites) {
      const d = Math.hypot(it.sp.position.x - T.x, it.sp.position.z - T.z);
      if (it.eastward) it.sp.center.x = eastIsRight ? -0.04 : 1.04;
      let a;
      if (it.kind === 'chip') a = (1 - overviewA) * (1 - smooth(2.5, 5.5, Math.abs(S[it.stop] - s))) * (w < 0.75 ? 0 : 1);
      else if (it.kind === 'badge') a = awayA;
      else if (it.kind === 'home') a = it.onNarrow === narrow ? Math.max(overviewA, 1 - smooth(10, 16, d)) * awayA : 0;
      else if (it.kind === 'park') a = (1 - overviewA) * (1 - smooth(6, 10, d)) * awayA;
      else if (it.kind === 'cape') a = Math.max(overviewA * 0.9, 1 - smooth(6, 10, d)) * awayA;
      else a = Math.max(overviewA, 1 - smooth(11, 19, d)) * awayA;
      it.sp.material.opacity = a;
      it.sp.visible = a > 0.01;
    }

    // sun follows the view; tighter shadows up close
    key.target.position.copy(T);
    key.position.set(T.x + lerp(-5, 4, homeW), T.y + 9, T.z + lerp(4, 6, homeW));   // light the office front at home base
    key.target.updateMatrixWorld();
    camFill.position.copy(camera.position).add(new THREE.Vector3(0, 2, 0));
    camFill.target.position.copy(T); camFill.target.updateMatrixWorld();
    if (renderer.shadowMap.enabled) {
      const b = lerp(1.4, 8, smooth(1.5, 7, dist));
      if (Math.abs(shadowCam.right - b) > 0.01) {
        Object.assign(shadowCam, { left: -b, right: b, top: b, bottom: -b });
        shadowCam.updateProjectionMatrix();
      }
    }

    setHud(w, s);
    if (!ready && mapReady) { ready = true; section.classList.remove('is-loading'); }   // shown once the map painting is in (or failed)
    if (!busy) while (waiters.length) waiters.shift()();
    return busy || (motion && hi && performance.now() - lastInput < IDLE_MS);
  });
  if (FINISH) addStopMinis(stage, stops, S, headingAt).catch((e) => console.warn('[dr] stop miniatures skipped', e));
  stage.draw = draw;
  stage.invalidate();
}

// ---------- miniatures at their real steps (DESIGN-SPEC 4): js/minis.js, material 'standard' ----------
// 01 Stan with his tablet; 02, 03, 09 Austin with the tablet; 05 Angelo with the permit folder; 07, 08 Austin
// with his phone. Nobody at 04, 06, 10, 11, 12 (?stop10=stan puts Stan at the walkthrough, pointing).
const STOP_MINIS = { 1: ['stan', 'hold-tablet'], 2: ['austin', 'hold-tablet'], 3: ['austin', 'hold-tablet'], 5: ['angelo', 'hold-folder'],
  7: ['austin', 'hold-phone'], 8: ['austin', 'hold-phone'], 9: ['austin', 'hold-tablet'] };
async function addStopMinis(stage, stops, S, headingAt) {
  const mod = await import('./minis.js?v=9cb48a83').catch((e) => (console.warn('[dr] minis missing', e), null));
  if (!mod) return;
  const who = { ...STOP_MINIS };
  if (PARAMS.get('stop10') === 'stan') who[10] = ['stan', 'point'];
  const FIG = 1.0;                                   // figure height at its stop, scene units (spec: >= 80 px on a phone)
  const figs = [];
  for (const [n, [name, pose]] of Object.entries(who)) {
    const st = stops[n - 1];
    const face = -headingAt(S[n - 1]) - 0.4;          // turned to the chase camera, like the icon
    const fig = mod.makeMini(name, { pose, material: 'standard', idle: false, scale: FIG / 1.75 });
    fig.rotation.y = face;
    const off = n === '1' ? 0.34 : 0.17;               // stop 01's house is a deep box: Stan stands clear of it, at its door side
    fig.position.set(-Math.cos(face) * off, 0.04, Math.sin(face) * off + 0.02);   // on the disc, left of the post (phones: clear of the edge)
    fig.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    st.g.add(fig);
    if (pose === 'point') { st.g.updateMatrixWorld(true); fig.userData.mini.setPose('point', { t: 0, target: st.icon.getWorldPosition(new THREE.Vector3()) }); }
    figs.push(fig);
  }
  mod.addMinis(stage, figs, { input: false });
  stage.invalidate();
}
