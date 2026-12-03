// scene-ladder.js: the published price ladder as one 3D bathroom.
// Parts in scope for the selected level are in color; everything that stays is a white model.
import {
  THREE, C, Stage, hasWebGL, markNoWebGL, motionOK, clamp, lerp, ease, damp,
  M, rbox, mesh, loadTex, contactShadow, makeGhostable, rainGlassMaterial,
} from './kit.js?v=5704ebd8';
import * as P from './bath-parts.js?v=df4427e5';

const MAT = P.MAT;

// Copy is from duetright.com (bathroom page + 2026-11-27 published ladder).
export const LEVELS = [
  {
    key: 'today', tab: 'Today', price: 'Your bathroom', unit: '',
    title: 'Start with the room you have',
    text: 'Most West Seattle bathrooms we open fall into one of these. Pick the closest one. The real number comes after we see what is behind the wall.',
    bullets: [],
  },
  {
    key: 'walkin', tab: 'Tub to walk-in', price: '$20K–$30K', unit: '',
    title: 'Tub to walk-in shower',
    text: 'The tub you have not used in years becomes a walk-in shower in the same footprint, if the drain and the floor allow it. The smallest bathroom project we take on.',
    bullets: ['Failing materials out, rebuilt on proper waterproofing', 'A niche or a bench if you want one', 'New fixtures and frameless glass'],
  },
  {
    key: 'curbless', tab: 'Curbless', price: '$24K–$35K', unit: '',
    title: 'Curbless walk-in shower',
    text: 'A custom sloped pan, full waterproofing and frameless glass. No curb to step over, and room for two heads if the layout says yes.',
    bullets: ['One continuous floor, no step, no lip', 'Linear drain along the wall', 'The room reads larger'],
  },
  {
    key: 'full', tab: 'Full renovation', price: 'From $30K', unit: '',
    title: 'Full bathroom renovation',
    text: 'Demo, waterproofing, a new toilet and drain, tile or microcement, lighting and ventilation. Materials and the vanity are included.',
    bullets: ['Materials and the vanity included', 'You choose what you see', 'We choose what is behind the wall'],
  },
  {
    key: 'upscale', tab: 'Upscale', price: '$120K+', unit: '',
    title: 'Upscale or expanded',
    text: 'Upscale or expanded bathrooms can reach $120,000 or more: seamless walls, frameless glass, heated floors, a double vanity and lighting you actually want to stand under.',
    bullets: ['Heated floors', 'Double vanity', 'Room to expand, with space for a soaking tub'],
  },
];

export function initLadder(canvas, onReady) {
  if (!hasWebGL()) { markNoWebGL(); return null; }
  try { return build(canvas, onReady); } catch (err) { console.error(err); markNoWebGL(); return null; }
}

function build(canvas) {
  const motion = motionOK();
  const stage = new Stage(canvas, { fov: 24, exposure: 1.0, envIntensity: 0.42 });
  const { scene, camera, renderer } = stage;
  window.__dr = { stage };
  const hi = stage.tier === 'high';
  const xL = -1.6, zB = -1.0, zF = 1.0, H = 2.45, WMIN = 3.2, WMAX = 3.2 * 8 / 6;
  const WIN = { x0: 0.14, x1: 0.7, y0: 1.35, y1: 2.0 };
  const root = new THREE.Group();
  scene.add(root);
  const state = { W: WMIN, Wt: WMIN };

  // part registry: { obj, ghost uniform, vis [5], ghostBy [5], v, g, p0 }
  const parts = [];
  function part(obj, vis, ghostBy, opts = {}) {
    const u = makeGhostable(obj);
    const rec = { obj, u, vis, ghostBy, v: vis[0], g: ghostBy[0], p0: obj.position.clone(), s0: obj.scale.clone(), drop: opts.drop ?? 0.6 };
    root.add(obj);
    parts.push(rec);
    return rec;
  }
  const ALL = [1, 1, 1, 1, 1];

  // ---------- room shell (always visible; ghosted unless the walls are in scope) ----------
  const wallMat = M(0xffffff, { r: 0.9 });
  const OLD_WALL = new THREE.Color(0xdcc7b6), NEW_WALL = new THREE.Color(0xe9eee8);
  const shell = new THREE.Group();
  const slabGeo = new THREE.BoxGeometry(1, 0.17, 2.124).translate(0.5, 0, 0);
  const slab = mesh(slabGeo, MAT.slab, -1.724, -0.115, -0.062, false, true);
  slab.userData.noGhost = true;
  shell.add(slab);
  // back wall pieces: left of window, below/above window, right of window (this one stretches with W)
  const wallBlock = (x0, x1, y0, y1) => mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.124).translate((x1 - x0) / 2, (y1 - y0) / 2, 0), wallMat, x0, y0, -1.062);
  shell.add(wallBlock(-1.724, WIN.x0, 0, H));
  shell.add(wallBlock(WIN.x0, WIN.x1, 0, WIN.y0));
  shell.add(wallBlock(WIN.x0, WIN.x1, WIN.y1, H));
  const rightBlock = mesh(new THREE.BoxGeometry(1, H, 0.124).translate(0.5, H / 2, 0), wallMat, WIN.x1, 0, -1.062);
  shell.add(rightBlock);
  const leftWall = mesh(new THREE.BoxGeometry(0.124, H, 2.0), wallMat, -1.662, H / 2, 0);
  shell.add(leftWall);
  const capBack = mesh(new THREE.BoxGeometry(1, 0.014, 0.124).translate(0.5, 0, 0), MAT.poche, -1.724, H + 0.007, -1.062, false, false);
  const capLeft = mesh(new THREE.BoxGeometry(0.124, 0.014, 2.0), MAT.poche, -1.662, H + 0.007, 0, false, false);
  const capFront = mesh(new THREE.BoxGeometry(0.124, H + 0.014, 0.014), MAT.poche, -1.662, H / 2, zF + 0.007, false, false);
  const capRight = mesh(new THREE.BoxGeometry(0.014, H + 0.014, 0.124), MAT.poche, 0, H / 2, -1.062, false, false);
  for (const c of [capBack, capLeft, capFront, capRight]) { c.userData.noGhost = true; shell.add(c); }
  const shellRec = part(shell, ALL, [0, 1, 1, 0, 0]);
  shellRec.drop = 0;
  const wallLive = leftWall.material; // cloned by makeGhostable, shared by every wall block
  let wallNew = 0;
  const shadow = contactShadow(7.5, 4.8, 0.5); shadow.position.set(0.4, -0.205, -0.05); root.add(shadow);

  const rainTime = { value: 0 }, rainStrength = { value: 0.8 };
  const view = loadTex('https://duetright.github.io/3d-site/r/20261203-1/assets/img/wc-sky-rainier.jpg?v=96ced604', () => stage.invalidate());
  const win = P.windowUnit(WIN.x1 - WIN.x0, WIN.y1 - WIN.y0, view, rainGlassMaterial(rainTime, rainStrength), 0.124);
  win.position.set(WIN.x0, WIN.y0, zB);
  part(win, ALL, [0, 1, 1, 0, 0]).drop = 0;

  // ---------- TODAY: the dated bathroom ----------
  const tilePal = ['#eadbcf', '#e6d5c8', '#ecdfd3', '#e2d0c2'];
  const oldShower = new THREE.Group();
  const tub = P.oldTub(1.6, 0.8, 0.5); tub.position.set(-0.8, 0, zB); oldShower.add(tub);
  const tB = P.tileField(1.6, 1.4, 0.107, { palette: tilePal, accent: '#9a5d58', accentRow: 6, seed: 4 });
  tB.group.position.set(xL, 0.5, zB); oldShower.add(tB.group);
  const tL = P.tileField(0.8, 1.4, 0.107, { palette: tilePal, accent: '#9a5d58', accentRow: 6, seed: 9 });
  tL.group.rotation.y = Math.PI / 2; tL.group.position.set(xL, 0.5, -0.2); oldShower.add(tL.group);
  const cur = P.showerCurtain(1.6, 1.95, 0.62, 0.62); cur.position.set(-0.8, 0, -0.2); oldShower.add(cur);
  part(oldShower, [1, 0, 0, 0, 0], [0, 0, 0, 0, 0]);

  const oldVan = new THREE.Group();
  const ov = P.oldVanity(0.74); ov.position.set(1.19, 0, zB); oldVan.add(ov);
  const om = P.oldMirrorAndLights(0.74, 1.05, 1.8); om.position.set(1.19, 0, zB); oldVan.add(om);
  part(oldVan, [1, 1, 1, 0, 0], [0, 1, 1, 0, 0]);
  const oldToi = P.toilet('old'); oldToi.position.set(0.42, 0, zB);
  part(oldToi, [1, 1, 1, 0, 0], [0, 1, 1, 0, 0]);
  const vinyl = P.vinylFloor(WMIN, 2.0); vinyl.position.set(0, -0.0105, 0);
  part(vinyl, [1, 1, 0, 0, 0], [0, 1, 0, 0, 0]).drop = 0;
  const ply = mesh(new THREE.BoxGeometry(1, 0.018, 2.0).translate(0.5, 0, 0), MAT.plywood, xL, -0.021, 0, false, true);
  ply.userData.noGhost = true; root.add(ply);

  // ---------- NEW SHOWER (levels 1-4) ----------
  MAT.microcement.map.repeat.set(1.4, 1.8);
  const showerWalls = new THREE.Group();
  showerWalls.add(P.panel(1.6, 2.2, 0.01, MAT.microcement));
  showerWalls.children[0].position.set(xL, 0, zB - 0.004);
  const swL = P.panel(0.8, 2.2, 0.01, MAT.microcement); swL.rotation.y = Math.PI / 2; swL.position.set(xL - 0.004, 0, -0.2); showerWalls.add(swL);
  const nb = P.niche(0.31, 0.35, 0.06, MAT.microcement); nb.position.set(-0.285, 1.15, zB + 0.07); showerWalls.add(nb);
  const bt = P.bottles(); bt.position.set(-0.285, 1.162, zB + 0.035); showerWalls.add(bt);
  const head = P.rainHead(0.32); head.position.set(-1.07, 2.05, zB + 0.006); showerWalls.add(head);
  const trim = P.valveTrim(); trim.position.set(-1.07, 1.05, zB + 0.006); showerWalls.add(trim);
  part(showerWalls, [0, 1, 1, 1, 1], [0, 0, 0, 0, 0]);

  // level 1: walk-in with a curb
  const curbShower = new THREE.Group();
  const pan = mesh(new THREE.BoxGeometry(1.6, 0.03, 0.8), MAT.microFloor, -0.8, 0.015, -0.6); curbShower.add(pan);
  const curb = mesh(rbox(1.6, 0.11, 0.1, 0.02), MAT.microcement, -0.8, 0.055, -0.25); curbShower.add(curb);
  const drainSq = mesh(rbox(0.1, 0.006, 0.1, 0.004), MAT.black, -0.8, 0.033, -0.6); curbShower.add(drainSq);
  part(curbShower, [0, 1, 0, 0, 0], [0, 0, 0, 0, 0]);
  const glassA = P.glassPanel(0.95, 1.95, 0.8); glassA.position.set(-1.125, 0.11, -0.25);
  part(glassA, [0, 1, 0, 0, 0], [0, 0, 0, 0, 0]);

  // levels 2-4: curbless + linear drain
  const curbless = new THREE.Group();
  curbless.add(mesh(new THREE.BoxGeometry(1.6, 0.008, 0.8), MAT.microFloor, -0.8, -0.004, -0.6, false, true));
  const ld = P.linearDrain(1.2); ld.position.set(-0.8, 0, -0.93); curbless.add(ld);
  part(curbless, [0, 0, 1, 1, 1], [0, 0, 0, 0, 0]).drop = 0.2;
  const glassB = P.glassPanel(0.95, 1.95, 0.8); glassB.position.set(-1.125, 0, -0.2);
  part(glassB, [0, 0, 1, 1, 1], [0, 0, 0, 0, 0]);
  const head2 = P.rainHead(0.32); head2.position.set(-0.55, 2.05, zB + 0.006);
  part(head2, [0, 0, 0, 0, 1], [0, 0, 0, 0, 0]);

  // new floor tile: covers up to WMAX; tiles past the current width shrink away
  const tw = WMIN / 6, cols = Math.round(WMAX / tw);
  const ft = P.floorTiles(xL, zB, cols, 5, tw, 0.4, (c, r) => c < 3 && r < 2, 6);
  const floorGroup = new THREE.Group(); floorGroup.add(ft.inst);
  const floorRec = part(floorGroup, [0, 0, 1, 1, 1], [0, 0, 0, 0, 0]);
  floorRec.drop = 0;
  const heat = P.heatLines(WMAX - 0.2, 1.6); heat.position.set(xL + WMAX / 2 + 0.05, 0.004, 0.12);
  root.add(heat);

  // level 3: full renovation fixtures
  const fullSet = new THREE.Group();
  const van = P.newVanity(0.74, 0.5); van.position.set(1.19, 0, zB); fullSet.add(van);
  const mir = P.roundMirror(0.3); mir.position.set(1.19, 1.47, zB); fullSet.add(mir);
  const vl = P.vanityLight(0.6, 3); vl.position.set(1.19, 1.9, zB); fullSet.add(vl);
  const pl = P.plant(); pl.position.set(1.43, 0.85, -0.76); fullSet.add(pl);
  part(fullSet, [0, 0, 0, 1, 0], [0, 0, 0, 0, 0]);
  const newToi = P.toilet('new'); newToi.position.set(0.42, 0, zB);
  part(newToi, [0, 0, 0, 1, 1], [0, 0, 0, 0, 0]);
  const extras = new THREE.Group();
  const towel = P.towelHook(); towel.rotation.y = Math.PI / 2; towel.position.set(xL, 1.45, 0.28); extras.add(towel);
  const bm = P.bathMat(0.7, 0.45); bm.position.set(-0.32, 0, 0.12); extras.add(bm);
  part(extras, [0, 0, 0, 1, 1], [0, 0, 0, 0, 0]);

  // level 4: expanded room
  const upSet = new THREE.Group();
  const dv = P.newVanity(1.5, 0.52, { sinks: 2, drawers: 2 }); dv.position.set(1.75, 0, zB); upSet.add(dv);
  for (const dx of [-0.38, 0.38]) {
    const m2 = P.roundMirror(0.27); m2.position.set(1.75 + dx, 1.47, zB); upSet.add(m2);
  }
  const vl2 = P.vanityLight(1.2, 5); vl2.position.set(1.75, 1.92, zB); upSet.add(vl2);
  const ftub = P.freestandingTub(); ftub.position.set(1.75, 0, 0.3); upSet.add(ftub);
  const pl2 = P.plant(5); pl2.position.set(2.42, 0.85, -0.76); upSet.add(pl2);
  part(upSet, [0, 0, 0, 0, 1], [0, 0, 0, 0, 0]);

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0xfff8ee, 0xd8cebe, 0.5); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff0dc, 3.0);
  key.position.set(4.8, 5.2, 1.4); key.target.position.set(0.2, 0.8, -0.4);
  scene.add(key, key.target);
  if (renderer.shadowMap.enabled) {
    key.castShadow = true;
    key.shadow.mapSize.set(hi ? 2048 : 1024, hi ? 2048 : 1024);
    Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 3.2, bottom: -2.4, near: 0.5, far: 16 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025;
  }
  const fill = new THREE.DirectionalLight(0xdce9ff, 0.55); fill.position.set(-1.5, 2.5, 5); scene.add(fill);
  MAT.warmGlow.emissiveIntensity = 1.6;

  // ---------- level switching ----------
  let level = 0;
  const setLevel = (i) => { level = clamp(i, 0, LEVELS.length - 1); state.Wt = level === 4 ? WMAX : WMIN; stage.invalidate(); };

  // ---------- camera: turntable + drag ----------
  let yawUser = 0, yawTarget = 0, dragging = false, lastX = 0;
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    yawTarget = clamp(yawTarget + (e.clientX - lastX) * 0.35, -38, 38);
    lastX = e.clientX; stage.invalidate();
  });
  const endDrag = () => { dragging = false; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  let fit = 1;
  stage.onResize = (w, h) => { const a = w / h; fit = a < 0.95 ? clamp(Math.pow(1.35 / a, 0.9), 1, 2.6) : clamp(Math.pow(1.0 / a, 0.8), 0.9, 2.2); };
  stage.resize();

  const camQ = new THREE.Vector3(), tmp = new THREE.Vector3();
  const first = { done: false };
  stage.onFrame((dt, time) => {
    let busy = false;
    const lam = motion && first.done ? 6 : 1000;
    state.W = damp(state.W, state.Wt, lam, dt);
    if (Math.abs(state.W - state.Wt) > 0.001) busy = true; else state.W = state.Wt;
    for (const p of parts) {
      const tv = p.vis[level], tg = p.ghostBy[level];
      p.v = damp(p.v, tv, lam, dt); p.g = damp(p.g, tg, lam * 0.8, dt);
      if (Math.abs(p.v - tv) > 0.002 || Math.abs(p.g - tg) > 0.002) busy = true;
      else { p.v = tv; p.g = tg; }
      p.u.value = p.g;
      p.obj.visible = p.v > 0.002;
      const s = Math.max(0.0001, ease.out(clamp(p.v)));
      p.obj.scale.copy(p.s0).multiplyScalar(p.drop ? s : 1);
      if (!p.drop) p.obj.visible = p.v > 0.5;
      p.obj.position.y = p.p0.y + (1 - ease.out(clamp(p.v))) * p.drop;
    }
    wallNew = damp(wallNew, level >= 3 ? 1 : 0, lam, dt);
    wallLive.color.copy(OLD_WALL).lerp(NEW_WALL, wallNew);
    // stretch the room with W
    const W = state.W;
    slab.scale.x = W + 0.124;
    rightBlock.scale.x = W + xL - WIN.x1;
    capBack.scale.x = W + 0.124;
    capRight.position.x = xL + W + 0.007;
    ply.scale.x = W;
    const kW = (W - WMIN) / (WMAX - WMIN);
    const m4 = new THREE.Matrix4();
    ft.base.forEach((b, i) => {
      const edge = xL + (b.c + 1) * tw;
      const s = edge <= W + xL + 0.01 ? 1 : 0.0001;
      m4.makeScale(s, s, s).setPosition(b.x, -0.006, b.z);
      ft.inst.setMatrixAt(i, m4);
    });
    ft.inst.instanceMatrix.needsUpdate = true;
    heat.material.opacity = level === 4 ? 0.55 * kW : 0;
    heat.visible = heat.material.opacity > 0.01;
    // camera
    yawUser = damp(yawUser, yawTarget, 8, dt);
    if (Math.abs(yawUser - yawTarget) > 0.01) busy = true;
    const sway = motion && hi && !dragging ? Math.sin(time * 0.3) * 3 : 0;
    const az = THREE.MathUtils.degToRad(40 + yawUser + sway), el = THREE.MathUtils.degToRad(20);
    const d = 8.1 * fit * (1 + kW * 0.24);
    camQ.set(xL + W / 2 + 0.05, 0.85, -0.3);
    tmp.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(d);
    camera.position.copy(camQ).add(tmp);
    camera.lookAt(camQ);
    if (motion && hi) rainTime.value = time;
    first.done = true;
    return busy || (motion && hi);
  });
  stage.invalidate();
  return { stage, setLevel, get level() { return level; } };
}
