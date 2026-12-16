// home-base.js: DuetRight's home base as a small diorama for the California Ave drive.
// The office on 32nd Ave SW, the van, Angelo and Stan, Chopper (Doberman) and Dante (held),
// styled after the team's own illustration and photos. Modeled in metres; the scene scales it.
// Front of the office faces local +z; local +x is to its right.
import { THREE, M as kitM, rbox, mesh, canvasTex, rng } from './kit.js?v=5ce0975c';

// Materials are shared by colour and settings (a material made with a texture stays its own), so mergeStatic
// below can join every part that looks the same: same picture, far fewer draw calls.
const mats = new Map();
const M = (color, o = {}) => {
  if (o.map) return kitM(color, o);
  const k = color + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, kitM(color, o));
  return mats.get(k);
};

const SKIN = 0xd8a682, HAIR = 0x2a1c15;
// Seeded, so two shots of home base match (code-map, research pass 2: it was unseeded).
let rand = rng(5);

// The real logo (assets/logo-white.svg, paths only) drawn onto a transparent canvas texture.
function logoTexture(onLoad, w = 1024, h = 270) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const img = new Image();
  img.crossOrigin = 'anonymous';   // go-live: assets come from another origin; without CORS the canvas is tainted and WebGL refuses it
  img.onload = () => {
    const g = c.getContext('2d');
    const s = Math.min(w / 228, h / 60) * 0.94;
    g.drawImage(img, (w - 228 * s) / 2, (h - 60 * s) / 2, 228 * s, 60 * s);
    tex.needsUpdate = true;
    if (onLoad) onLoad();
  };
  img.src = new URL('../assets/logo-white.svg?v=7ca3d0fe', import.meta.url).href;
  return tex;
}

function decal(tex, w, h) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
}

const glass = () => M(0x2f3a40, { r: 0.12, m: 0.4, envI: 1.2 });

// ---------- the van (BrightDrop-style electric van, DuetRight charcoal wrap) ----------
export function buildVan(onTexture) {
  const g = new THREE.Group();
  const L = 6.0, W = 2.1;
  const s = new THREE.Shape();
  s.moveTo(0, 0.42); s.lineTo(0, 2.55); s.quadraticCurveTo(0, 2.68, 0.2, 2.68);
  s.lineTo(4.55, 2.68); s.quadraticCurveTo(4.76, 2.66, 4.86, 2.5);
  s.lineTo(5.55, 1.55); s.quadraticCurveTo(5.62, 1.45, 5.76, 1.42);
  s.lineTo(5.95, 1.38); s.quadraticCurveTo(6.02, 1.36, 6.02, 1.2);
  s.lineTo(6.02, 0.55); s.quadraticCurveTo(6.0, 0.42, 5.85, 0.42); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 6 });
  geo.translate(-L / 2, 0, -W / 2);
  g.add(mesh(geo, M(0x31383b, { r: 0.72, m: 0.08 })));
  g.add(mesh(rbox(4.85, 0.075, W + 0.135, 0.015), M(0x037887, { r: 0.55, m: 0.08 }), -0.45, 1.06, 0));
  g.add(mesh(rbox(4.2, 0.07, 1.66, 0.02), M(0x1f2426, { r: 0.78 }), -0.62, 2.71, 0));
  // windshield on the sloped nose
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.02, W - 0.3), glass());
  const X = new THREE.Vector3(-0.593, 0.805, 0), Y = new THREE.Vector3(0, 0, 1), Z = new THREE.Vector3(0.805, 0.593, 0);
  ws.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  ws.position.set(5.2 - L / 2 + 0.805 * 0.075, 2.03 + 0.593 * 0.075, 0);
  g.add(ws);
  const logo = logoTexture(onTexture);
  for (const side of [1, -1]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.78), glass());
    win.position.set(4.42 - L / 2, 2.0, side * (W / 2 + 0.065)); if (side < 0) win.rotation.y = Math.PI;
    g.add(win);
    const d = decal(logo, 2.7, 0.71);
    d.position.set(1.95 - L / 2, 1.78, side * (W / 2 + 0.068)); if (side < 0) d.rotation.y = Math.PI;
    g.add(d);
    for (const wx of [1.0, 4.85]) {
      const tire = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 20), M(0x1b1b1c, { r: 0.8 }), wx - L / 2, 0.42, side * (W / 2 - 0.1));
      tire.rotation.x = Math.PI / 2; g.add(tire);
      const hub = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.31, 16), M(0xc9ccce, { r: 0.35, m: 0.6 }), wx - L / 2, 0.42, side * (W / 2 - 0.1), false, false);
      hub.rotation.x = Math.PI / 2; g.add(hub);
    }
    g.add(mesh(rbox(0.06, 0.18, 0.18, 0.02), M(0xc23a2e, { emissive: 0xff3a2a, ei: 0.5 }), -L / 2 - 0.02, 1.7, side * 0.86, false, false));
  }
  g.add(mesh(rbox(0.06, 0.07, W - 0.4, 0.02), M(0xffffff, { emissive: 0xfff6e0, ei: 1.2 }), L / 2 + 0.01, 1.29, 0, false, false));
  g.add(mesh(rbox(0.1, 0.42, W - 0.24, 0.04), M(0x2a2b2d, { r: 0.6 }), L / 2 - 0.02, 0.78, 0, false, false));
  return mergeStatic(g);
}

// ---------- the office ----------
function sidingTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#282d30'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 21) {
      g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x, 0, 4, h);
      g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 4, 0, 2, h);
    }
  }, { repeat: [1.6, 1] });
}

function office(onTexture) {
  const g = new THREE.Group();
  const W = 6.0, D = 4.2, F = 0.75, Hb = 2.75, rise = 0.4;
  const siding = M(0xffffff, { r: 0.9, map: sidingTex() });
  const dark = M(0x232527, { r: 0.85 }), white = M(0xf7f3ea, { r: 0.82 }), wood = M(0xc28a58, { r: 0.85 });
  g.add(mesh(new THREE.BoxGeometry(W - 0.12, F, D - 0.12), M(0x26282a, { r: 0.92 }), 0, F / 2, 0));
  g.add(mesh(new THREE.BoxGeometry(W, Hb, D), siding, 0, F + Hb / 2, 0));
  const wedge = new THREE.Shape(); wedge.moveTo(-D / 2, 0); wedge.lineTo(D / 2, 0); wedge.lineTo(D / 2, rise); wedge.closePath();
  const wg = new THREE.ExtrudeGeometry(wedge, { depth: W, bevelEnabled: false });
  wg.rotateY(-Math.PI / 2).translate(W / 2, F + Hb, 0);
  g.add(mesh(wg, siding));
  const roof = mesh(rbox(W + 0.7, 0.16, D + 0.9, 0.03), M(0x1d1e1f, { r: 0.7 }), 0, F + Hb + rise / 2 + 0.1, 0.2);
  roof.rotation.x = -Math.atan2(rise, D);              // shed roof, high at the front
  g.add(roof);
  // door, awning, light
  const dx = -1.65, front = D / 2;
  g.add(mesh(rbox(1.12, 2.2, 0.06, 0.02), white, dx, F + 1.1, front + 0.03));
  g.add(mesh(rbox(0.94, 2.05, 0.06, 0.02), M(0xf7f4ee, { r: 0.45 }), dx, F + 1.03, front + 0.06));
  g.add(mesh(new THREE.SphereGeometry(0.045, 12, 8), M(0xc9a454, { r: 0.3, m: 0.7 }), dx + 0.36, F + 1.0, front + 0.12));
  const awning = mesh(rbox(1.7, 0.05, 0.85, 0.02), M(0x2a2b2d, { r: 0.5, m: 0.3 }), dx, F + 2.48, front + 0.4);
  awning.rotation.x = 0.32; g.add(awning);
  for (const ax of [-0.7, 0.7]) {
    const br = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.75, 6), dark, dx + ax, F + 2.35, front + 0.3);
    br.rotation.x = 1.05; g.add(br);
  }
  g.add(mesh(rbox(0.16, 0.22, 0.12, 0.03), dark, dx + 0.85, F + 2.25, front + 0.07));
  g.add(mesh(new THREE.SphereGeometry(0.05, 10, 8), M(0xfff1cc, { emissive: 0xffd9a0, ei: 1.0 }), dx + 0.85, F + 2.2, front + 0.14, false, false));
  // window with a warm interior, and the sign above it
  const wx = 1.0, wy = F + 1.6;
  g.add(mesh(rbox(2.35, 1.5, 0.08, 0.02), white, wx, wy, front + 0.03));
  g.add(mesh(new THREE.PlaneGeometry(2.1, 1.26), M(0x8fa3a8, { r: 0.12, m: 0.2, emissive: 0xffd9a0, ei: 0.22 }), wx, wy, front + 0.075, false, false));
  g.add(mesh(rbox(0.07, 1.3, 0.04, 0.01), white, wx, wy, front + 0.09, false, false));
  const sign = decal(logoTexture(onTexture), 3.0, 0.79);
  sign.position.set(0.95, F + 2.72, front + 0.03);
  g.add(sign);
  g.add(mesh(rbox(0.36, 0.26, 0.16, 0.03), M(0x037887, { r: 0.65 }), dx + 0.95, F + 1.05, front + 0.09));
  // three wooden steps and a railing up to the door
  for (let i = 0; i < 3; i++) {
    const depth = 0.32 * (3 - i);
    g.add(mesh(new THREE.BoxGeometry(1.3, 0.25 * (i + 1), depth), wood, dx, 0.125 * (i + 1), front + depth / 2));
  }
  const rx = dx + 0.6;
  const post1 = mesh(new THREE.BoxGeometry(0.09, 1.15, 0.09), wood, rx, 0.25 + 0.57, front + 0.9);
  const post2 = mesh(new THREE.BoxGeometry(0.09, 1.0, 0.09), wood, rx, F + 0.5, front + 0.05);
  g.add(post1, post2);
  const rail = mesh(new THREE.BoxGeometry(0.08, 0.08, 1.05), wood, rx, (0.25 + 1.12 + F + 0.98) / 2, front + 0.47);
  rail.rotation.x = Math.atan2((0.25 + 1.12) - (F + 0.98), 0.85);
  g.add(rail);
  // shrubs by the steps
  const shrub = M(0x5f7a4f, { r: 0.9, flat: true });
  [[-2.75, 0.45, front + 0.35, 0.45], [-0.6, 0.35, front + 0.4, 0.32], [2.55, 0.4, front + 0.35, 0.4]].forEach(([x, y, z, r]) => g.add(mesh(new THREE.IcosahedronGeometry(r, 0), shrub, x, y, z)));
  return g;
}

// ---------- people and dogs ----------
// The approved home-base figure. Extra options are only used by the ?team=4 option (Austin, Mariia):
// shirt colour, a beard, long hair and a hand-held phone; the approved two are built exactly as before.
function person({ curly, holding, shirtColor = 0x26292c, pantsColor = 0xb48f5c, hairColor = HAIR, skinColor = SKIN, beard, long, phone, logo = true }) {
  const g = new THREE.Group();
  const shirt = M(shirtColor, { r: 0.92 }), pants = M(pantsColor, { r: 0.92 }), boot = M(0x4e3322, { r: 0.88 });
  const skin = M(skinColor, { r: 0.85 }), hair = M(hairColor, { r: 0.95 });
  for (const sx of [-0.11, 0.11]) {
    g.add(mesh(rbox(0.15, 0.14, 0.3, 0.05), boot, sx, 0.07, 0.04));
    g.add(mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.82, 12), pants, sx, 0.55, 0));
  }
  const belt = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 18), M(0x3b2a1e, { r: 0.6 }), 0, 0.97, 0); belt.scale.z = 0.62; g.add(belt);
  const torso = mesh(new THREE.CapsuleGeometry(0.19, 0.36, 6, 14), shirt, 0, 1.24, 0); torso.scale.z = 0.62; g.add(torso);
  if (logo) g.add(mesh(rbox(0.07, 0.045, 0.012, 0.005), M(0xf3efe7, { r: 0.6 }), -0.09, 1.38, 0.118, false, false));
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.25, 1.48, 0);
    arm.add(mesh(new THREE.CapsuleGeometry(0.06, 0.48, 4, 10), shirt, 0, -0.3, 0));
    arm.add(mesh(new THREE.SphereGeometry(0.058, 12, 10), skin, 0, -0.6, 0));
    if (holding) { arm.rotation.x = -1.05; arm.rotation.z = side * -0.55; } else if (phone && side > 0) { arm.rotation.x = -1.25; arm.rotation.z = -0.35; } else arm.rotation.z = side * 0.07;
    g.add(arm);
  }
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.12, 10), skin, 0, 1.6, 0));
  const head = mesh(new THREE.SphereGeometry(0.12, 20, 16), skin, 0, 1.75, 0.01); head.scale.y = 1.1; g.add(head);
  for (const ex of [-0.042, 0.042]) g.add(mesh(new THREE.SphereGeometry(0.012, 8, 6), M(0x1a1412, { r: 0.4 }), ex, 1.77, 0.118, false, false));
  g.add(mesh(new THREE.TorusGeometry(0.022, 0.0045, 4, 8, Math.PI * 0.65).rotateZ(-Math.PI / 2 - Math.PI * 0.325), M(0x1a1412, { r: 0.6 }), 0, 1.738, 0.124, false, false));
  if (curly) {
    const r = (a, b) => a + rand() * (b - a);
    for (let i = 0; i < 22; i++) {
      const th = r(0, Math.PI * 2), ph = r(0.1, 1.35);
      if (Math.cos(th) > 0.55 && ph > 0.75) continue; // keep the face clear
      const x = Math.sin(ph) * Math.sin(th) * 0.135, y = Math.cos(ph) * 0.14, z = Math.sin(ph) * Math.cos(th) * 0.135;
      g.add(mesh(new THREE.SphereGeometry(r(0.055, 0.075), 10, 8), hair, x, 1.77 + y, z - 0.01));
    }
  } else {
    const cap = mesh(new THREE.SphereGeometry(0.128, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, 0, 1.78, -0.008);
    cap.rotation.x = -0.28; g.add(cap);
  }
  if (long) {                                         // long hair: a fall down the back and a lock each side
    g.add(mesh(new THREE.CapsuleGeometry(0.11, 0.26, 4, 12), hair, 0, 1.56, -0.07));
    for (const sx of [-0.105, 0.105]) g.add(mesh(new THREE.CapsuleGeometry(0.045, 0.24, 4, 8), hair, sx, 1.6, 0.0));
  }
  if (beard) {                                        // a short beard along the jaw, the mouth left clear
    const b = mesh(new THREE.SphereGeometry(0.125, 18, 10, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.3), hair, 0, 1.75, 0.012);
    b.scale.y = 1.1; g.add(b);
  }
  if (phone) g.add(mesh(rbox(0.075, 0.14, 0.012, 0.01), M(0x1a1b1d, { r: 0.4 }), 0.2, 1.24, 0.42, false, false));
  return g;
}

function doberman() {
  const g = new THREE.Group();
  const coat = M(0x1d1a19, { r: 0.55 }), tan = M(0x9a5a2c, { r: 0.7 });
  const body = mesh(new THREE.CapsuleGeometry(0.15, 0.3, 6, 12), coat, 0, 0.34, -0.06); body.rotation.x = -0.9; g.add(body);
  for (const sx of [-0.1, 0.1]) {
    g.add(mesh(new THREE.SphereGeometry(0.13, 12, 10), coat, sx, 0.15, -0.16));
    g.add(mesh(new THREE.CapsuleGeometry(0.035, 0.34, 4, 8), coat, sx * 0.7, 0.2, 0.1));
    g.add(mesh(new THREE.SphereGeometry(0.045, 10, 8), tan, sx * 0.7, 0.03, 0.13));
  }
  g.add(mesh(new THREE.SphereGeometry(0.1, 12, 10), tan, 0, 0.46, 0.09));
  const neck = mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.22, 10), coat, 0, 0.62, 0.06); neck.rotation.x = 0.3; g.add(neck);
  g.add(mesh(new THREE.TorusGeometry(0.085, 0.014, 6, 16), M(0xcfd2d4, { r: 0.3, m: 0.8 }), 0, 0.6, 0.06).rotateX(Math.PI / 2 - 0.3));
  g.add(mesh(new THREE.SphereGeometry(0.095, 14, 12), coat, 0, 0.76, 0.1));
  const snout = mesh(new THREE.CapsuleGeometry(0.045, 0.12, 4, 8), coat, 0, 0.73, 0.22); snout.rotation.x = 1.45; g.add(snout);
  g.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), tan, 0, 0.7, 0.2));
  for (const ex of [-0.06, 0.06]) {
    const ear = mesh(new THREE.ConeGeometry(0.03, 0.14, 6), coat, ex, 0.88, 0.08); ear.rotation.z = -ex * 2; g.add(ear);
    g.add(mesh(new THREE.SphereGeometry(0.014, 6, 5), tan, ex * 0.7, 0.8, 0.17, false, false));
  }
  return g;
}

function fluffy() {
  const g = new THREE.Group();
  const fur = M(0xf4f1ea, { r: 0.95 });
  g.add(mesh(new THREE.SphereGeometry(0.14, 14, 12), fur, 0, 0, 0));
  g.add(mesh(new THREE.SphereGeometry(0.11, 14, 12), fur, 0, 0.15, 0.07));
  for (const ex of [-0.09, 0.09]) g.add(mesh(new THREE.SphereGeometry(0.055, 10, 8), fur, ex, 0.15, 0.04));
  for (const ex of [-0.035, 0.035]) g.add(mesh(new THREE.SphereGeometry(0.014, 8, 6), M(0x1a1412, { r: 0.4 }), ex, 0.18, 0.165, false, false));
  g.add(mesh(new THREE.SphereGeometry(0.02, 8, 6), M(0x1a1412, { r: 0.4 }), 0, 0.14, 0.18, false, false));
  const bandana = mesh(new THREE.ConeGeometry(0.1, 0.1, 3), M(0xa8322c, { r: 0.7 }), 0, 0.06, 0.1, false, false);
  bandana.rotation.x = Math.PI; g.add(bandana);
  return g;
}

// ---------- the diorama ----------
function baseTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#a9b884'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(${rand() > 0.5 ? '120,140,90' : '200,210,160'},${0.08 + rand() * 0.12})`;
      const r = 6 + rand() * 26; g.beginPath(); g.arc(rand() * w, rand() * h, r, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#b9b2a6';
    g.beginPath(); g.roundRect(w * 0.1, h * 0.18, w * 0.84, h * 0.62, 40); g.fill();
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rand() > 0.5 ? '90,86,80' : '235,230,220'},.2)`; g.fillRect(rand() * w, h * 0.18 + rand() * h * 0.62, 2, 2); }
    const leaf = ['#d9822b', '#c4561f', '#e3a13a'];
    for (let i = 0; i < 40; i++) { g.fillStyle = leaf[i % 3]; g.save(); g.translate(w * 0.12 + rand() * w * 0.8, h * 0.2 + rand() * h * 0.58); g.rotate(rand() * 6); g.fillRect(-4, -2, 8, 4); g.restore(); }
  });
}

// opts.team4 (?team=4, an option for Angelo to compare): Austin and Mariia join Angelo and Stan out front.
export function buildHomeBase(onTexture, opts = {}) {
  rand = rng(5);
  const g = new THREE.Group();
  const R = 13;
  const base = new THREE.Group();
  base.add(mesh(new THREE.CylinderGeometry(R, R + 0.4, 0.7, 64), M(0xf0e7d4, { r: 0.85 }), 0, 0.35, 0, false, true));
  base.add(mesh(new THREE.CylinderGeometry(R + 0.42, R + 0.42, 0.22, 64), M(0x037887, { r: 0.5 }), 0, 0.12, 0, false, false));
  const top = mesh(new THREE.CircleGeometry(R - 0.3, 64), M(0xffffff, { r: 0.95, map: baseTexture() }), 0, 0.71, 0, false, true);
  top.rotation.x = -Math.PI / 2; base.add(top);
  g.add(base);
  const site = new THREE.Group();
  site.position.y = 0.7;
  g.add(site);
  const off = office(onTexture);
  off.position.set(-2.2, 0, -4.4);
  site.add(off);
  const stan = person({ curly: false });
  stan.position.set(-1.9, 0, 0.5); stan.rotation.y = 0.25;
  const angelo = person({ curly: true, holding: true });
  angelo.position.set(-0.8, 0, 0.6); angelo.rotation.y = 0.05;
  const dante = fluffy(); dante.position.set(0, 1.2, 0.28); dante.rotation.y = 0.2; angelo.add(dante);
  const chopper = doberman(); chopper.position.set(-2.8, 0, 0.8); chopper.rotation.y = 0.5;
  const crew = [stan, angelo, chopper];
  if (opts.team4) {
    const austin = person({ curly: false, beard: true, phone: true, logo: false, shirtColor: 0x5a4e46, pantsColor: 0x3c4148, hairColor: 0x2b2826, skinColor: 0xe0ae8a });
    austin.position.set(0.35, 0, 0.75); austin.rotation.y = -0.1;
    const mariia = person({ curly: false, long: true, logo: false, shirtColor: 0x26324a, pantsColor: 0x2c2f36, hairColor: 0x7a4a33, skinColor: 0xeec0a6 });
    mariia.position.set(1.4, 0, 0.6); mariia.rotation.y = -0.3;
    crew.push(austin, mariia);
  }
  for (const who of crew) who.scale.setScalar(1.3); // the people read a little larger than life, like the illustration
  // r/20261204-1 (Angelo, 12/04): public mode shows the whole team again, as the prototype did (the go-live W1 gate is dropped)
  site.add(...crew);
  const firM = M(0x4f6f5c, { r: 0.9, flat: true });
  [[-7.5, -9.5, 1.25], [-4, -10.5, 1.0], [5.5, -9.8, 1.15], [9.5, -6.5, 0.9], [-10.2, -4.5, 0.85]].forEach(([x, z, s]) => {
    const t = new THREE.Group();
    t.add(mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.6, 6), M(0x6d5039, { r: 0.9 }), 0, 0.8, 0));
    t.add(mesh(new THREE.ConeGeometry(2.0, 4.2, 7), firM, 0, 3.4, 0));
    t.add(mesh(new THREE.ConeGeometry(1.5, 3.4, 7), firM, 0, 5.6, 0));
    t.add(mesh(new THREE.ConeGeometry(0.95, 2.6, 7), firM, 0, 7.4, 0));
    t.position.set(x, 0, z); t.scale.setScalar(s);
    site.add(t);
  });
  // where the van parks (local to the diorama): right of the office, nose toward the street
  const vanSpot = { x: 5.7, z: -3.4, rot: -0.24, y: 0.7 };
  mergeStatic(g);
  return { group: g, vanSpot };
}

// Merges a static group's meshes into one mesh per material and shadow setting, in the group's own space:
// the same picture in far fewer draw calls (the diorama drew about 140 on its own). Only for parts that never
// move relative to the group (the diorama, the van body, one stop icon).
export function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || Array.isArray(o.material)) return;
    const a = o.geometry.attributes;
    if (!a.position || !a.normal || !a.uv) return;
    const k = `${o.material.uuid}|${o.castShadow}|${o.receiveShadow}|${o.renderOrder}`;
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(o);
  });
  const m4 = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    const P = [], N = [], UV = [];
    for (const o of list) {
      m4.multiplyMatrices(inv, o.matrixWorld); n3.getNormalMatrix(m4);
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
      const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m4); P.push(v.x, v.y, v.z);
        v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize(); N.push(v.x, v.y, v.z);
        UV.push(uv.getX(i), uv.getY(i));
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    const out = new THREE.Mesh(geo, list[0].material);
    out.castShadow = list[0].castShadow; out.receiveShadow = list[0].receiveShadow; out.renderOrder = list[0].renderOrder;
    for (const o of list) o.parent.remove(o);
    root.add(out);
  }
  return root;
}
