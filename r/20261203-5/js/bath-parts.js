// bath-parts.js: procedural bathroom pieces shared by the home build scene and the
// price-ladder scene. Units are meters. Wall-mounted pieces have their origin at the
// bottom-centre of the face that touches the wall and extend toward +z.
import {
  THREE, C, M, rbox, mesh, group, rng,
  texMicrocement, texWood, texVinyl, texNoise, texCementBoard, texMembrane, canvasTex,
} from './kit.js?v=5704ebd8';

const cache = {};
const once = (k, make) => cache[k] || (cache[k] = make());

export const MAT = {
  get almond() { return once('almond', () => M(0xe8ddc6, { r: 0.32 })); },
  get almondDark() { return once('almondDark', () => M(0xd6c9ae, { r: 0.4 })); },
  get chrome() { return once('chrome', () => M(0xe4e8ea, { r: 0.16, m: 1, envI: 1.3 })); },
  get honeyOak() { return once('honeyOak', () => M(0xffffff, { r: 0.5, map: texWood('#c98a3f', 21, '110,60,20') })); },
  get honeyOakPanel() { return once('honeyOakPanel', () => M(0xf2e4cc, { r: 0.5, map: texWood('#d39548', 22, '110,60,20') })); },
  get marble() { return once('marble', () => M(0xe9dcc4, { r: 0.28 })); },
  get oldPaint() { return once('oldPaint', () => M(0xdcc7b6, { r: 0.85, map: texNoise('#e3cfbf', 31, 0.05) })); },
  // Illustrated mirror: pale blue-grey gradient with two diagonal glints (a true mirror reflects
  // the dark studio environment and reads as a black hole).
  get mirror() {
    return once('mirror', () => M(0xffffff, {
      r: 0.12, m: 0.0, envI: 0.6,
      map: canvasTex(256, 256, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#eef4f4'); g.addColorStop(0.55, '#cfdcdf'); g.addColorStop(1, '#b7c8cc');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.fillStyle = 'rgba(255,255,255,.55)';
        c.beginPath(); c.moveTo(w * 0.15, h); c.lineTo(w * 0.35, h); c.lineTo(w, h * 0.3); c.lineTo(w, h * 0.12); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,.35)';
        c.beginPath(); c.moveTo(w * 0.45, h); c.lineTo(w * 0.52, h); c.lineTo(w, h * 0.55); c.lineTo(w, h * 0.47); c.closePath(); c.fill();
      }),
    }));
  },
  get stud() { return once('stud', () => M(0xffffff, { r: 0.9, map: texWood('#ecd3a4', 41, '150,105,55') })); },
  get plywood() { return once('plywood', () => M(0xffffff, { r: 0.92, map: texWood('#d8b886', 42, '150,105,55') })); },
  get sheath() { return once('sheath', () => M(0xffffff, { r: 0.95, map: texWood('#a88a5e', 43, '90,60,30') })); },
  get pexRed() { return once('pexRed', () => M(0xd2453a, { r: 0.45 })); },
  get pexBlue() { return once('pexBlue', () => M(0x2f6fb5, { r: 0.45 })); },
  get abs() { return once('abs', () => M(0x2a2a2a, { r: 0.55 })); },
  get brass() { return once('brass', () => M(0xc9a24a, { r: 0.32, m: 0.85 })); },
  get backer() { return once('backer', () => M(0xffffff, { r: 0.95, map: texCementBoard(51) })); },
  get drywall() { return once('drywall', () => M(0xe9e5dc, { r: 0.92 })); },
  get membrane() { return once('membrane', () => M(0xffffff, { r: 0.8, map: texMembrane(61) })); },
  get microcement() { return once('microcement', () => M(0xffffff, { r: 0.78, map: texMicrocement('#d9ccb7', 71) })); },
  get microFloor() { return once('microFloor', () => M(0xffffff, { r: 0.72, map: texMicrocement('#cfc1ab', 72) })); },
  get paint() { return once('paint', () => M(0xf4efe7, { r: 0.9, map: texNoise('#f5f0e8', 81, 0.035) })); },
  get floorTile() { return once('floorTile', () => M(0xffffff, { r: 0.5 })); },
  get grout() { return once('grout', () => M(0xbdb6aa, { r: 0.95 })); },
  get oak() { return once('oak', () => M(0xffffff, { r: 0.55, map: texWood('#dcc39d', 91, '130,95,55') })); },
  get quartz() { return once('quartz', () => M(0xf7f5f0, { r: 0.22 })); },
  get black() { return once('black', () => M(0x252525, { r: 0.42, m: 0.35 })); },
  get porcelain() { return once('porcelain', () => M(0xf8f8f5, { r: 0.18, envI: 1.2 })); },
  get glass() {
    return once('glass', () => {
      const m = new THREE.MeshPhysicalMaterial({
        color: 0xe4f1f1, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.2,
        envMapIntensity: 1.4, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.05,
      });
      return m;
    });
  },
  get towel() { return once('towel', () => M(C.teal, { r: 0.95 })); },
  get leaf() { return once('leaf', () => M(0x8aa58a, { r: 0.8, side: THREE.DoubleSide })); },
  get stem() { return once('stem', () => M(0x6f7f62, { r: 0.8 })); },
  get ceramic() { return once('ceramic', () => M(0xefe9df, { r: 0.4 })); },
  get bathMat() { return once('bathMat', () => M(0xe7dfcf, { r: 1 })); },
  get warmGlow() { return once('warmGlow', () => M(0xfff4e0, { r: 0.4, emissive: 0xffd9a0, ei: 0 })); },
  get poche() { return once('poche', () => M(C.char, { r: 0.9 })); },
  get slab() { return once('slab', () => M(0x5b5a5c, { r: 0.9 })); },
};

// ---------- small helpers ----------
export function panel(w, h, t, mat, originBottomLeft = true) {
  const g = new THREE.BoxGeometry(w, h, t);
  if (originBottomLeft) g.translate(w / 2, h / 2, t / 2);
  return mesh(g, mat);
}

// Wall surface split around an opening. Returns a group of panels in local wall space
// (x along the wall, y up, z out of the wall face).
export function panelWithHole(w, h, t, mat, hole) {
  const gr = new THREE.Group();
  if (!hole) { gr.add(panel(w, h, t, mat)); return gr; }
  const [hx0, hx1, hy0, hy1] = hole;
  const add = (x, y, pw, ph) => { if (pw > 0.001 && ph > 0.001) { const p = panel(pw, ph, t, mat); p.position.set(x, y, 0); gr.add(p); } };
  add(0, 0, hx0, h);
  add(hx1, 0, w - hx1, h);
  add(hx0, 0, hx1 - hx0, hy0);
  add(hx0, hy1, hx1 - hx0, h - hy1);
  return gr;
}

// ---------- the dated "before" bathroom ----------
export function oldTub(L = 1.6, Dp = 0.8, Ht = 0.5) {
  const g = new THREE.Group();
  g.add(mesh(rbox(L, Ht, Dp, 0.035), MAT.almond, 0, Ht / 2, Dp / 2));
  const basin = mesh(rbox(L - 0.16, 0.014, Dp - 0.18, 0.006), MAT.almondDark, 0.0, Ht + 0.001, Dp / 2 + 0.02);
  g.add(basin);
  // spout + two knobs on the wall at the left end
  const spout = mesh(rbox(0.05, 0.05, 0.16, 0.015), MAT.chrome, -L / 2 + 0.25, Ht + 0.18, 0.09);
  g.add(spout);
  for (const dx of [-0.1, 0.1]) {
    const k = mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.06, 18), MAT.chrome, -L / 2 + 0.25 + dx, Ht + 0.42, 0.03);
    k.rotation.x = Math.PI / 2; g.add(k);
  }
  return g;
}

// Instanced tile field on a wall plane (local XY, facing +z, origin bottom-left).
export function tileField(w, h, size, opts = {}) {
  const gap = opts.gap ?? 0.004;
  const cols = Math.max(1, Math.round(w / size)), rows = Math.max(1, Math.round(h / size));
  const tw = w / cols, th = h / rows;
  const geo = rbox(tw - gap, th - gap, opts.thick ?? 0.01, 0.003, 2);
  const inst = new THREE.InstancedMesh(geo, M(0xffffff, { r: opts.rough ?? 0.32, envI: 1.1 }), cols * rows);
  inst.castShadow = false; inst.receiveShadow = true;
  const rand = rng(opts.seed || 1);
  const pal = (opts.palette || ['#e8d9cc']).map((c) => new THREE.Color(c));
  const accent = opts.accent ? new THREE.Color(opts.accent) : null;
  const base = [];
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  let i = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (c + 0.5) * tw, y = (r + 0.5) * th, z = (opts.thick ?? 0.01) / 2;
      m4.makeTranslation(x, y, z);
      inst.setMatrixAt(i, m4);
      if (accent && r === opts.accentRow) col.copy(accent);
      else col.copy(pal[Math.floor(rand() * pal.length)]).offsetHSL(0, 0, (rand() - 0.5) * (opts.jitter ?? 0.03));
      inst.setColorAt(i, col);
      base.push({ x, y, z, r, c, rnd: rand() });
      i++;
    }
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  const grout = panel(w, h, 0.004, M(opts.grout || 0xcdbfb2, { r: 0.95 }));
  const g = group(grout, inst);
  return { group: g, inst, base, cols, rows, tw, th };
}

export function showerCurtain(L = 1.6, top = 1.95, bottom = 0.6, bunch = 0.6) {
  const g = new THREE.Group();
  const rod = mesh(new THREE.CylinderGeometry(0.012, 0.012, L, 12), MAT.chrome, 0, top, 0);
  rod.rotation.z = Math.PI / 2; g.add(rod);
  const tex = canvasTex(256, 64, (c, w, h) => {
    c.fillStyle = '#e6d6ce'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { c.fillStyle = 'rgba(160,110,105,.35)'; c.fillRect(x, 0, 8, h); }
  }, { repeat: [3, 1] });
  const geo = new THREE.PlaneGeometry(bunch, top - bottom - 0.03, 48, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin((pos.getX(i) / bunch) * Math.PI * 9) * 0.035);
  geo.computeVertexNormals();
  const cur = mesh(geo, M(0xffffff, { r: 0.9, map: tex, side: THREE.DoubleSide }), -L / 2 + bunch / 2 + 0.02, (top + bottom) / 2 - 0.01, 0);
  g.add(cur);
  return g;
}

export function oldVanity(w = 0.74, h = 0.8, d = 0.52) {
  const g = new THREE.Group();
  g.add(mesh(rbox(w - 0.06, 0.09, d - 0.08, 0.005), M(0x3a2f25, { r: 0.9 }), 0, 0.045, (d - 0.08) / 2));
  g.add(mesh(rbox(w, h - 0.12, d - 0.03, 0.01), MAT.honeyOak, 0, 0.09 + (h - 0.12) / 2, (d - 0.03) / 2));
  for (const s of [-1, 1]) {
    const door = mesh(rbox(w / 2 - 0.05, h - 0.24, 0.024, 0.008), MAT.honeyOakPanel, s * (w / 4), 0.09 + (h - 0.12) / 2, d - 0.03 + 0.01);
    g.add(door);
    const knob = mesh(new THREE.SphereGeometry(0.016, 14, 10), MAT.brass, s * 0.05, 0.09 + (h - 0.12) * 0.62, d - 0.003);
    g.add(knob);
  }
  g.add(mesh(rbox(w + 0.04, 0.035, d + 0.01, 0.01), MAT.marble, 0, h + 0.0, d / 2));
  g.add(mesh(rbox(w + 0.04, 0.1, 0.02, 0.006), MAT.marble, 0, h + 0.06, 0.01));
  const bowl = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.006, 40), MAT.almondDark, 0, h + 0.0185, d / 2 + 0.03);
  bowl.scale.z = 0.62; g.add(bowl);
  g.add(mesh(rbox(0.05, 0.06, 0.05, 0.012), MAT.chrome, 0, h + 0.05, 0.08));
  const sp = mesh(rbox(0.03, 0.025, 0.13, 0.01), MAT.chrome, 0, h + 0.07, 0.14); g.add(sp);
  for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.022, 14, 10), MAT.chrome, s * 0.1, h + 0.04, 0.08));
  return g;
}

export function oldMirrorAndLights(w = 0.74, y0 = 1.05, y1 = 1.8) {
  const g = new THREE.Group();
  const mir = mesh(rbox(w, y1 - y0, 0.012, 0.004), MAT.mirror, 0, (y0 + y1) / 2, 0.008);
  g.add(mir);
  const bar = mesh(rbox(w, 0.07, 0.05, 0.015), MAT.chrome, 0, y1 + 0.09, 0.03);
  g.add(bar);
  const bulbMat = M(0xfff6e2, { r: 0.3, emissive: 0xfff1cc, ei: 0.35 });
  for (let i = 0; i < 4; i++) {
    const b = mesh(new THREE.SphereGeometry(0.042, 18, 12), bulbMat, -w / 2 + w * (i + 0.5) / 4, y1 + 0.09, 0.085, false, false);
    g.add(b);
  }
  return g;
}

export function toilet(style = 'new') {
  const g = new THREE.Group();
  const mat = style === 'old' ? MAT.almond : MAT.porcelain;
  if (style === 'old') {
    g.add(mesh(rbox(0.46, 0.36, 0.19, 0.03), mat, 0, 0.62, 0.1));
    g.add(mesh(rbox(0.48, 0.04, 0.21, 0.015), mat, 0, 0.82, 0.1));
    const base = mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.3, 28), mat, 0, 0.15, 0.36);
    base.scale.z = 1.2; g.add(base);
    const bowl = mesh(new THREE.SphereGeometry(0.2, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat, 0, 0.4, 0.38);
    bowl.scale.set(1, 0.6, 1.25); g.add(bowl);
    const seat = mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.035, 32), MAT.almondDark, 0, 0.415, 0.38);
    seat.scale.z = 1.22; g.add(seat);
    const lid = mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.025, 32), mat, 0, 0.445, 0.37);
    lid.scale.z = 1.18; g.add(lid);
    g.add(mesh(rbox(0.04, 0.02, 0.06, 0.008), MAT.chrome, -0.17, 0.74, 0.2));
  } else {
    g.add(mesh(rbox(0.42, 0.38, 0.17, 0.04), mat, 0, 0.6, 0.09));
    g.add(mesh(rbox(0.08, 0.012, 0.04, 0.004), MAT.black, 0, 0.795, 0.11));
    const base = mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.4, 40), mat, 0, 0.2, 0.39);
    base.scale.z = 1.45; g.add(base);
    const seat = mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.03, 40), mat, 0, 0.415, 0.4);
    seat.scale.z = 1.42; g.add(seat);
  }
  return g;
}

export function vinylFloor(w, d) {
  const m = mesh(new THREE.PlaneGeometry(w, d), M(0xffffff, { r: 0.6, map: texVinyl(11) }), 0, 0, 0, false, true);
  m.rotation.x = -Math.PI / 2;
  return m;
}

// ---------- behind the wall ----------
// Stud wall in local space: x along the wall (0..L), y up, z from 0 (sheathing side) to depth.
export function studWall(L, H, { spacing = 0.406, depth = 0.089, skip = [], openings = [] } = {}) {
  const g = new THREE.Group();
  const t = 0.038;
  const plate = (x0, x1, y) => g.add(mesh(rbox(x1 - x0, t, depth, 0.003), MAT.stud, (x0 + x1) / 2, y, depth / 2));
  plate(0, L, t / 2);
  plate(0, L, H - t / 2);
  plate(0, L, H - t * 1.5);
  const xs = [];
  for (let x = t / 2; x < L - t / 2; x += spacing) xs.push(x);
  xs.push(L - t / 2);
  for (const x of xs) {
    if (skip.some(([a, b]) => x > a && x < b)) continue;
    const op = openings.find((o) => x > o.x0 - 0.01 && x < o.x1 + 0.01);
    if (op) {
      // cripple studs below sill and above header
      const s1 = op.y0 - t * 2; if (s1 > 0.05) g.add(mesh(rbox(t, s1, depth, 0.003), MAT.stud, x, t + s1 / 2, depth / 2));
      const top0 = op.y1 + 0.14, top1 = H - t * 2; if (top1 - top0 > 0.05) g.add(mesh(rbox(t, top1 - top0, depth, 0.003), MAT.stud, x, (top0 + top1) / 2, depth / 2));
      continue;
    }
    g.add(mesh(rbox(t, H - t * 3, depth, 0.003), MAT.stud, x, t + (H - t * 3) / 2, depth / 2));
  }
  for (const o of openings) {
    for (const x of [o.x0 - t / 2, o.x1 + t / 2]) g.add(mesh(rbox(t, H - t * 3, depth, 0.003), MAT.stud, x, t + (H - t * 3) / 2, depth / 2));
    g.add(mesh(rbox(o.x1 - o.x0, 0.14, depth, 0.003), MAT.stud, (o.x0 + o.x1) / 2, o.y1 + 0.07, depth / 2));
    g.add(mesh(rbox(o.x1 - o.x0, t, depth, 0.003), MAT.stud, (o.x0 + o.x1) / 2, o.y0 - t / 2, depth / 2));
  }
  return g;
}

export function pipe(points, radius, mat, segs = 64) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.1);
  const geo = new THREE.TubeGeometry(curve, segs, radius, 10, false);
  const m = mesh(geo, mat, 0, 0, 0, true, false);
  const total = geo.index.count;
  m.userData.grow = (e) => {
    const n = Math.floor(total * e / 6) * 6;
    geo.setDrawRange(0, n);
    m.visible = n > 0;
  };
  return m;
}

export function valveBody() {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.09, 0.11, 0.07, 0.01), MAT.brass, 0, 0, 0));
  const s = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.06, 14), MAT.brass, 0, 0, 0.05);
  s.rotation.x = Math.PI / 2; g.add(s);
  return g;
}

// ---------- finish pieces ----------
export function floorTiles(x0, z0, cols, rows, tw, td, skipFn, seed = 5) {
  const geo = rbox(tw - 0.004, 0.012, td - 0.004, 0.003, 2);
  const inst = new THREE.InstancedMesh(geo, MAT.floorTile, cols * rows);
  inst.receiveShadow = true; inst.castShadow = false;
  const rand = rng(seed);
  const base = [];
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  let i = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (skipFn && skipFn(c, r)) continue;
    const x = x0 + (c + 0.5) * tw, z = z0 + (r + 0.5) * td;
    m4.makeTranslation(x, -0.006, z);
    inst.setMatrixAt(i, m4);
    col.set('#cfc7ba').offsetHSL(0, 0, (rand() - 0.5) * 0.04);
    inst.setColorAt(i, col);
    base.push({ x, z, r, c });
    i++;
  }
  inst.count = i;
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  return { inst, base };
}

export function newVanity(w = 0.74, d = 0.5, opts = {}) {
  const g = new THREE.Group();
  const y0 = opts.float ?? 0.36, ch = 0.46;
  g.add(mesh(rbox(w, ch, d, 0.012), MAT.oak, 0, y0 + ch / 2, d / 2));
  const nd = opts.drawers ?? 2;
  for (let i = 0; i < nd; i++) {
    const dh = (ch - 0.03) / nd;
    const y = y0 + 0.015 + dh * (i + 0.5);
    g.add(mesh(rbox(w - 0.03, dh - 0.012, 0.02, 0.006), MAT.oak, 0, y, d + 0.004));
    g.add(mesh(rbox(Math.min(0.32, w * 0.4), 0.014, 0.022, 0.006), MAT.black, 0, y + dh * 0.22, d + 0.022));
  }
  const top = y0 + ch + 0.015;
  g.add(mesh(rbox(w + 0.01, 0.03, d + 0.012, 0.006), MAT.quartz, 0, top, d / 2));
  const sinks = opts.sinks ?? 1;
  for (let s = 0; s < sinks; s++) {
    const sx = sinks === 1 ? 0 : (s === 0 ? -w / 4 : w / 4);
    const bowlTex = canvasTex(128, 128, (c, W, H) => {
      const grd = c.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, W / 2);
      grd.addColorStop(0, '#d9d6cf'); grd.addColorStop(0.75, '#eeece7'); grd.addColorStop(1, '#f7f5f0');
      c.fillStyle = grd; c.fillRect(0, 0, W, H);
    });
    const bowl = mesh(new THREE.CircleGeometry(0.19, 40), M(0xffffff, { r: 0.25, map: bowlTex }), sx, top + 0.0155, d / 2 + 0.03, false, true);
    bowl.rotation.x = -Math.PI / 2; bowl.scale.y = 0.68; g.add(bowl);
    const base = mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.03, 16), MAT.black, sx, top + 0.03, 0.07);
    g.add(base);
    const neck = mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.24, 14), MAT.black, sx, top + 0.15, 0.07);
    g.add(neck);
    const arm = mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.15, 14), MAT.black, sx, top + 0.27, 0.135);
    arm.rotation.x = Math.PI / 2; g.add(arm);
    const lever = mesh(rbox(0.012, 0.012, 0.08, 0.004), MAT.black, sx + 0.035, top + 0.2, 0.07);
    lever.rotation.z = -0.5; g.add(lever);
  }
  return g;
}

export function roundMirror(r = 0.3) {
  const g = new THREE.Group();
  const glow = mesh(new THREE.CircleGeometry(r + 0.05, 48), M(0xfff4e0, { r: 0.6, emissive: 0xffd7a0, ei: 0 }), 0, 0, 0.006, false, false);
  g.add(glow);
  g.userData.glow = glow.material;
  const disc = mesh(new THREE.CylinderGeometry(r, r, 0.012, 48), MAT.mirror, 0, 0, 0.022);
  disc.rotation.x = Math.PI / 2; g.add(disc);
  const ring = mesh(new THREE.TorusGeometry(r, 0.008, 10, 64), MAT.black, 0, 0, 0.03);
  g.add(ring);
  return g;
}

export function sconce() {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.06, 0.12, 0.02, 0.006), MAT.black, 0, 0, 0.01));
  g.add(mesh(rbox(0.018, 0.018, 0.07, 0.006), MAT.black, 0, 0, 0.05));
  const shade = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 24), MAT.warmGlow, 0, 0.02, 0.1, false, false);
  g.add(shade);
  g.userData.glow = MAT.warmGlow;
  return g;
}

export function rainHead(arm = 0.3) {
  const g = new THREE.Group();
  const a = mesh(new THREE.CylinderGeometry(0.012, 0.012, arm, 14), MAT.black, 0, 0, arm / 2);
  a.rotation.x = Math.PI / 2; g.add(a);
  g.add(mesh(rbox(0.05, 0.04, 0.02, 0.006), MAT.black, 0, 0, 0.01));
  g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 10), MAT.black, 0, -0.03, arm));
  g.add(mesh(rbox(0.25, 0.014, 0.25, 0.01), MAT.black, 0, -0.065, arm));
  return g;
}

export function valveTrim() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.012, 32), MAT.black, 0, 0, 0.006).rotateX(Math.PI / 2));
  const lever = mesh(rbox(0.02, 0.1, 0.02, 0.007), MAT.black, 0, -0.03, 0.03);
  g.add(lever);
  return g;
}

export function linearDrain(L = 1.2) {
  const g = new THREE.Group();
  g.add(mesh(rbox(L, 0.006, 0.065, 0.002), MAT.black, 0, 0.003, 0));
  const slots = M(0x111111, { r: 0.6 });
  for (let i = 0; i < 18; i++) g.add(mesh(rbox(L / 22, 0.002, 0.03, 0.0008), slots, -L / 2 + (i + 0.5) * (L / 18), 0.0065, 0, false, false));
  return g;
}

export function glassPanel(w = 0.95, h = 1.95, barLen = 0.5) {
  const g = new THREE.Group();
  const gl = mesh(rbox(w, h, 0.01, 0.004), MAT.glass, 0, h / 2 + 0.012, 0, false, false);
  gl.renderOrder = 2;
  g.add(gl);
  g.add(mesh(rbox(w, 0.012, 0.03, 0.003), MAT.black, 0, 0.006, 0));
  g.add(mesh(rbox(0.012, 0.012, barLen, 0.004), MAT.black, -w / 2 + 0.2, h - 0.05, -barLen / 2));
  return g;
}

// Black bar light with square shades, like the one in our West Seattle microcement job.
export function vanityLight(w = 0.62, n = 3) {
  const g = new THREE.Group();
  g.add(mesh(rbox(w, 0.025, 0.02, 0.006), MAT.black, 0, 0, 0.012));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + w * (i + 0.5) / n;
    g.add(mesh(rbox(0.016, 0.06, 0.016, 0.004), MAT.black, x, 0.03, 0.04));
    g.add(mesh(rbox(0.07, 0.06, 0.07, 0.008), MAT.black, x, 0.08, 0.06));
    g.add(mesh(rbox(0.06, 0.01, 0.06, 0.003), MAT.warmGlow, x, 0.048, 0.06, false, false));
  }
  g.userData.glow = MAT.warmGlow;
  return g;
}

export function towelHook(color = C.teal) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 12).rotateX(Math.PI / 2), MAT.black, 0, 0, 0.03));
  const towelMat = color === C.teal ? MAT.towel : M(color, { r: 0.95 });
  const t1 = mesh(rbox(0.34, 0.6, 0.03, 0.014), towelMat, 0, -0.29, 0.055);
  t1.rotation.x = 0.05; g.add(t1);
  const t2 = mesh(rbox(0.3, 0.45, 0.025, 0.012), towelMat, 0.01, -0.22, 0.08);
  t2.rotation.x = 0.08; g.add(t2);
  const stripe = mesh(rbox(0.341, 0.03, 0.031, 0.005), M(0xf3ead8, { r: 0.95 }), 0, -0.52, 0.056);
  stripe.rotation.x = 0.05; g.add(stripe);
  return g;
}

export function plant(seed = 3) {
  const g = new THREE.Group();
  const vase = mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.16, 24), MAT.ceramic, 0, 0.08, 0);
  g.add(vase);
  const rand = rng(seed);
  const leafGeo = new THREE.CircleGeometry(0.022, 10);
  for (let s = 0; s < 6; s++) {
    const ang = rand() * Math.PI * 2, lean = 0.15 + rand() * 0.25, len = 0.22 + rand() * 0.18;
    const p0 = new THREE.Vector3(0, 0.15, 0);
    const p1 = new THREE.Vector3(Math.cos(ang) * lean * 0.3, 0.15 + len * 0.6, Math.sin(ang) * lean * 0.3);
    const p2 = new THREE.Vector3(Math.cos(ang) * lean, 0.15 + len, Math.sin(ang) * lean);
    const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
    g.add(mesh(new THREE.TubeGeometry(curve, 12, 0.003, 5, false), MAT.stem, 0, 0, 0, false, false));
    for (let k = 0; k < 7; k++) {
      const p = curve.getPoint(0.25 + (k / 7) * 0.75);
      const leaf = mesh(leafGeo, MAT.leaf, p.x, p.y, p.z, false, false);
      leaf.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
      leaf.scale.setScalar(0.8 + rand() * 0.5);
      g.add(leaf);
    }
  }
  return g;
}

export function bathMat(w = 0.75, d = 0.48) {
  const tex = canvasTex(256, 160, (c, W, H) => {
    c.fillStyle = '#e8e0d0'; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(3,120,135,.55)'; c.fillRect(0, 22, W, 10); c.fillRect(0, H - 32, W, 10);
  });
  return mesh(rbox(w, 0.014, d, 0.006), M(0xffffff, { r: 1, map: tex }), 0, 0.007, 0, false, true);
}

export function niche(w = 0.33, h = 0.35, d = 0.09, finishMat = MAT.microcement) {
  const g = new THREE.Group();
  const back = mesh(rbox(w, h, 0.01, 0.002), finishMat, 0, h / 2, -d + 0.005);
  g.add(back);
  g.add(mesh(rbox(w, 0.012, d, 0.002), finishMat, 0, 0.006, -d / 2));
  g.add(mesh(rbox(w, 0.012, d, 0.002), finishMat, 0, h - 0.006, -d / 2));
  g.add(mesh(rbox(0.012, h, d, 0.002), finishMat, -w / 2 + 0.006, h / 2, -d / 2));
  g.add(mesh(rbox(0.012, h, d, 0.002), finishMat, w / 2 - 0.006, h / 2, -d / 2));
  return g;
}

export function bottles() {
  const g = new THREE.Group();
  const specs = [[0x9b6a2f, 0.035, 0.16], [0xf1ece3, 0.03, 0.13], [0x2f3b39, 0.028, 0.11]];
  specs.forEach(([c, r, h], i) => {
    const b = mesh(new THREE.CylinderGeometry(r, r, h, 18), M(c, { r: 0.3 }), -0.08 + i * 0.075, h / 2, 0);
    g.add(b);
    g.add(mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.03, 12), MAT.black, -0.08 + i * 0.075, h + 0.015, 0));
  });
  return g;
}

// Window: frame + sill + watercolor view + rain glass. Origin = bottom-left of opening at wall face.
export function windowUnit(w, h, viewTex, rainMat, depth = 0.14) {
  const g = new THREE.Group();
  const frameMat = M(0xf7f5ef, { r: 0.5 });
  const t = 0.045;
  g.add(mesh(rbox(w + t * 2, t, depth, 0.006), frameMat, w / 2, -t / 2, -depth / 2 + 0.02));
  g.add(mesh(rbox(w + t * 2, t, depth, 0.006), frameMat, w / 2, h + t / 2, -depth / 2 + 0.02));
  g.add(mesh(rbox(t, h, depth, 0.006), frameMat, -t / 2, h / 2, -depth / 2 + 0.02));
  g.add(mesh(rbox(t, h, depth, 0.006), frameMat, w + t / 2, h / 2, -depth / 2 + 0.02));
  g.add(mesh(rbox(0.02, h, 0.03, 0.004), frameMat, w / 2, h / 2, -depth + 0.06));
  g.add(mesh(rbox(w + t * 2 + 0.06, 0.03, 0.09, 0.008), frameMat, w / 2, -0.015 - t, 0.04));
  const view = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.2, h * 1.6), new THREE.MeshBasicMaterial({ map: viewTex, toneMapped: false }));
  view.position.set(w / 2, h / 2, -depth - 0.25);
  view.userData.noGhost = true;
  g.add(view);
  // side reveals so the view only shows through the opening
  const reveal = M(0xefeae0, { r: 0.9 });
  g.add(mesh(new THREE.BoxGeometry(w + 0.02, 0.02, depth + 0.3), reveal, w / 2, h + 0.01, -depth / 2 - 0.15, false, false));
  g.add(mesh(new THREE.BoxGeometry(w + 0.02, 0.02, depth + 0.3), reveal, w / 2, -0.01, -depth / 2 - 0.15, false, false));
  g.add(mesh(new THREE.BoxGeometry(0.02, h, depth + 0.3), reveal, -0.01, h / 2, -depth / 2 - 0.15, false, false));
  g.add(mesh(new THREE.BoxGeometry(0.02, h, depth + 0.3), reveal, w + 0.01, h / 2, -depth / 2 - 0.15, false, false));
  if (rainMat) {
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), rainMat);
    glass.position.set(w / 2, h / 2, -depth + 0.05);
    glass.userData.noGhost = true;
    glass.renderOrder = 3;
    g.add(glass);
  }
  return g;
}

export function freestandingTub() {
  const g = new THREE.Group();
  const pts = [];
  const prof = [[0.0, 0.0], [0.24, 0.0], [0.3, 0.04], [0.34, 0.25], [0.37, 0.52], [0.385, 0.58], [0.35, 0.585], [0.33, 0.55], [0.3, 0.3], [0.0, 0.26]];
  for (const [r, y] of prof) pts.push(new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, 64);
  const tub = mesh(geo, MAT.porcelain, 0, 0.0, 0);
  tub.scale.set(2.05, 1, 1.0);
  g.add(tub);
  const filler = new THREE.Group();
  filler.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 14), MAT.black, 0, 0.45, 0));
  const spout = pipe([[0, 0.9, 0], [0, 0.98, 0.06], [0, 0.94, 0.16]], 0.016, MAT.black, 16);
  filler.add(spout);
  filler.position.set(0.86, 0, -0.1);
  g.add(filler);
  return g;
}

// Warm serpentine lines suggesting in-floor heat (shown in the upscale tier).
export function heatLines(w, d) {
  const tex = canvasTex(512, 320, (c, W, H) => {
    c.clearRect(0, 0, W, H);
    c.strokeStyle = 'rgba(255,138,61,0.95)'; c.lineWidth = 6; c.lineJoin = 'round';
    c.beginPath();
    const rows = 9;
    for (let i = 0; i <= rows; i++) {
      const y = 20 + (H - 40) * i / rows;
      if (i === 0) c.moveTo(20, y);
      c.lineTo(i % 2 === 0 ? W - 20 : 20, y);
      if (i < rows) c.lineTo(i % 2 === 0 ? W - 20 : 20, 20 + (H - 40) * (i + 1) / rows);
    }
    c.stroke();
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2;
  m.userData.noGhost = true;
  return m;
}

export function trowel() {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.26, 0.11, 0.006, 0.01), M(0xcfd5d8, { r: 0.25, m: 0.9 }), 0, 0, 0));
  g.add(mesh(rbox(0.16, 0.02, 0.03, 0.006), MAT.black, 0, 0, 0.022));
  g.add(mesh(rbox(0.12, 0.035, 0.035, 0.014), M(0x8a5a32, { r: 0.6 }), 0, 0, 0.055));
  return g;
}
