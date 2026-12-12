// scene-services.js: a "sample shelf". One 3D sample per service on the live site; scrolling
// dollies the camera from sample to sample while the text card on the left changes.
import {
  THREE, C, Stage, hasWebGL, markNoWebGL, motionOK, clamp, lerp, seg, ease, damp, sectionProgress, rng,
  M, rbox, mesh, contactShadow, texWood,
} from './kit.js?v=8185848c';
import * as P from './bath-parts.js?v=df4427e5';

const MAT = P.MAT;
const section = document.querySelector('[data-stage="services"]');
const canvas = section && section.querySelector('canvas');
if (canvas) {
  if (!hasWebGL()) markNoWebGL();
  else { try { init(); } catch (err) { console.error(err); markNoWebGL(); } }
}

function init() {
  const motion = motionOK();
  const stage = new Stage(canvas, { fov: 28, exposure: 1.0, envIntensity: 0.45 });
  const { scene, camera, renderer } = stage;
  window.__dr = { stage, force: null };
  const hi = stage.tier === 'high';
  const SP = 3.2; // spacing between samples
  const samples = [];
  const anims = [];

  function pedestal(x) {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.78, 0.82, 0.14, 64), M(0xfbf7ef, { r: 0.6 }), 0, -0.07, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.83, 0.83, 0.025, 64), M(C.teal, { r: 0.5 }), 0, -0.155, 0, false, false));
    const sh = contactShadow(2.6, 2.6, 0.45); sh.position.y = -0.17; g.add(sh);
    g.position.x = x;
    scene.add(g);
    return g;
  }

  // 1 · Bathroom renovation: a little finished shower corner
  function sBathroom() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(1.0, 0.05, 1.0), MAT.microFloor, 0, 0.025, 0));
    g.add(mesh(new THREE.BoxGeometry(1.0, 1.15, 0.05), MAT.microcement, 0, 0.6, -0.475));
    g.add(mesh(new THREE.BoxGeometry(0.05, 1.15, 0.95), MAT.microcement, -0.475, 0.6, 0.025));
    const head = P.rainHead(0.26); head.scale.setScalar(0.75); head.position.set(-0.1, 1.05, -0.45); g.add(head);
    const trim = P.valveTrim(); trim.scale.setScalar(0.7); trim.position.set(-0.1, 0.6, -0.45); g.add(trim);
    const ni = P.niche(0.22, 0.24, 0.04, MAT.microcement); ni.position.set(0.25, 0.62, -0.41); g.add(ni);
    const bt = P.bottles(); bt.scale.setScalar(0.6); bt.position.set(0.25, 0.632, -0.43); g.add(bt);
    const gl = P.glassPanel(0.55, 1.05, 0.5); gl.position.set(0.22, 0.05, 0.25); g.add(gl);
    const ld = P.linearDrain(0.6); ld.position.set(-0.05, 0.05, -0.38); g.add(ld);
    const towel = P.towelHook(); towel.scale.setScalar(0.6); towel.rotation.y = Math.PI / 2; towel.position.set(-0.45, 0.85, 0.3); g.add(towel);
    return g;
  }

  // 2 · Microcement: one seamless skin from floor to wall, trowel still on it
  function sMicro() {
    const g = new THREE.Group();
    const mat = MAT.microcement;
    g.add(mesh(new THREE.BoxGeometry(1.1, 0.06, 0.9), mat, 0, 0.03, 0.05));
    g.add(mesh(new THREE.BoxGeometry(1.1, 0.9, 0.06), mat, 0, 0.51, -0.37));
    const cove = mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 16, 1, false, 0, Math.PI / 2), mat, 0, 0.06, -0.34);
    cove.rotation.z = Math.PI / 2; cove.rotation.y = Math.PI; g.add(cove);
    const tr = P.trowel(); tr.rotation.x = -Math.PI / 2 + 0.05; tr.rotation.z = 0.4; tr.position.set(0.18, 0.075, 0.18); g.add(tr);
    // a stack of four finish swatches
    const tones = ['#e6dccb', '#cfc1ab', '#b9ab95', '#9c9387'];
    tones.forEach((t, i) => {
      const sw = mesh(rbox(0.22, 0.02, 0.16, 0.01), M(0xffffff, { r: 0.75, map: P.MAT.microcement.map }), -0.3, 0.075 + i * 0.022, 0.22);
      sw.material = sw.material.clone(); sw.material.color.set(t);
      sw.rotation.y = 0.2 * i - 0.3;
      g.add(sw);
    });
    return g;
  }

  // 3 · Shower leaks & water damage: wall section cut back layer by layer, with water on the membrane
  function sLeak() {
    const g = new THREE.Group();
    const studMat = MAT.stud;
    for (const x of [-0.42, 0.0, 0.42]) g.add(mesh(rbox(0.05, 1.1, 0.09, 0.004), studMat, x, 0.55, -0.25));
    g.add(mesh(rbox(0.95, 0.05, 0.09, 0.004), studMat, 0, 0.025, -0.25));
    g.add(mesh(new THREE.BoxGeometry(0.95, 0.95, 0.02), MAT.backer, 0, 0.475, -0.195));
    g.add(mesh(new THREE.BoxGeometry(0.95, 0.8, 0.006), MAT.membrane, 0, 0.4, -0.182));
    const tf = P.tileField(0.95, 0.55, 0.137, { palette: ['#f3f1ec', '#ebe8e1', '#f7f5f0'], seed: 3, thick: 0.012, grout: 0xd8d4cc });
    tf.group.position.set(-0.475, 0.0, -0.179); g.add(tf.group);
    // water beads on the exposed membrane + one drip that keeps falling
    const water = M(0x8ec5d6, { r: 0.05, transparent: true, opacity: 0.85 });
    const beads = [[-0.25, 0.68], [0.12, 0.74], [0.3, 0.62], [-0.05, 0.6]];
    for (const [x, y] of beads) {
      const b = mesh(new THREE.SphereGeometry(0.022, 16, 12), water, x, y, -0.172, false, false);
      b.scale.set(1, 1.25, 0.6); g.add(b);
    }
    const drip = mesh(new THREE.SphereGeometry(0.02, 14, 10), water, 0.12, 0.9, -0.165, false, false);
    drip.scale.set(1, 1.4, 1); g.add(drip);
    anims.push((t, focus) => {
      if (!motion) return false;
      const k = (t * 0.6) % 1;
      drip.position.y = 1.0 - ease.in(k) * 0.42;
      drip.visible = k < 0.95;
      return focus > 0.3;
    });
    // moisture meter
    const meter = new THREE.Group();
    meter.add(mesh(rbox(0.12, 0.2, 0.04, 0.015), M(0xffbb2f, { r: 0.5 }), 0, 0, 0));
    meter.add(mesh(rbox(0.08, 0.06, 0.01, 0.004), M(0x1f2324, { r: 0.4, emissive: 0x2f9a63, ei: 0.4 }), 0, 0.04, 0.022));
    meter.position.set(0.32, 0.12, 0.18); meter.rotation.set(-0.2, -0.5, 0.15);
    g.add(meter);
    return g;
  }

  // 4 · Tile installation: subway layout on a board, notched trowel, spacers
  function sTile() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(1.1, 0.03, 0.8), MAT.backer, 0, 0.015, 0));
    const inst = new THREE.InstancedMesh(rbox(0.29, 0.012, 0.09, 0.004, 2), M(0xffffff, { r: 0.25, envI: 1.2 }), 60);
    inst.castShadow = true; inst.receiveShadow = true;
    const m4 = new THREE.Matrix4(), col = new THREE.Color(), rand = rng(12);
    let n = 0;
    for (let r = 0; r < 7; r++) for (let c = -1; c < 4; c++) {
      const x = -0.5 + c * 0.3 + (r % 2 ? 0.15 : 0) + 0.15, z = -0.32 + r * 0.095;
      if (x < -0.48 || x > 0.48 || (r > 4 && c > 1)) continue;
      m4.makeTranslation(x, 0.036, z); inst.setMatrixAt(n, m4);
      col.set(['#5e9c98', '#6aa7a1', '#548f8b', '#79b1aa'][Math.floor(rand() * 4)]); inst.setColorAt(n, col);
      n++;
    }
    inst.count = n; g.add(inst);
    // notched trowel with thinset
    g.add(mesh(rbox(0.36, 0.006, 0.14, 0.004), M(0xcfd5d8, { r: 0.25, m: 0.9 }), 0.22, 0.075, 0.26).rotateY(-0.5));
    const th = mesh(rbox(0.3, 0.02, 0.18, 0.01), M(0xd9d6cf, { r: 0.95 }), 0.28, 0.04, 0.24); th.rotation.y = -0.5; g.add(th);
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Group();
      sp.add(mesh(rbox(0.05, 0.006, 0.012, 0.002), M(0xffbb2f, { r: 0.6 }), 0, 0, 0));
      sp.add(mesh(rbox(0.012, 0.006, 0.05, 0.002), M(0xffbb2f, { r: 0.6 }), 0, 0, 0));
      sp.position.set(-0.4 + i * 0.07, 0.035, 0.34); sp.rotation.y = i * 0.5;
      g.add(sp);
    }
    return g;
  }

  // 5 · Home repairs: a deck patch; the rotten board lifts out, a new one drops in
  function sRepair() {
    const g = new THREE.Group();
    const joist = M(0xffffff, { r: 0.85, map: texWood('#b8915e', 101, '90,60,30') });
    for (const z of [-0.3, 0.0, 0.3]) g.add(mesh(rbox(1.1, 0.12, 0.05, 0.004), joist, 0, 0.06, z));
    const board = M(0xffffff, { r: 0.7, map: texWood('#c99a62', 102, '110,70,35') });
    const rot = M(0x6b5a48, { r: 0.95 });
    const boards = [];
    for (let i = 0; i < 6; i++) {
      const b = mesh(rbox(0.16, 0.03, 0.85, 0.008), i === 3 ? rot : board, -0.45 + i * 0.18, 0.135, 0);
      g.add(b); boards.push(b);
    }
    const fresh = mesh(rbox(0.16, 0.03, 0.85, 0.008), M(0xffffff, { r: 0.6, map: texWood('#e0b77e', 103, '120,80,40') }), -0.45 + 3 * 0.18, 0.135, 0);
    g.add(fresh);
    const old = boards[3];
    const hammer = new THREE.Group();
    hammer.add(mesh(rbox(0.04, 0.3, 0.04, 0.01), M(0x8a5a32, { r: 0.6 }), 0, 0, 0));
    hammer.add(mesh(rbox(0.16, 0.05, 0.05, 0.01), MAT.black, 0, 0.15, 0));
    hammer.rotation.set(Math.PI / 2, 0, 0.6); hammer.position.set(0.32, 0.17, 0.3); g.add(hammer);
    anims.push((t, focus) => {
      const k = motion ? (t * 0.22) % 1 : 0.9;
      const out = seg(k, 0.1, 0.35), inn = seg(k, 0.45, 0.7);
      old.visible = out < 1;
      old.position.set(-0.45 + 3 * 0.18 + out * 0.6, 0.135 + Math.sin(out * Math.PI) * 0.35 + out * 0.2, 0);
      old.rotation.set(0, 0, out * 0.9);
      fresh.visible = inn > 0;
      fresh.position.y = 0.135 + (1 - ease.out(inn)) * 0.5;
      return motion && focus > 0.3;
    });
    return g;
  }

  // 6 · Whole-house renovation: a two-floor cutaway, rooms finished one at a time (no roof)
  function sHouse() {
    const g = new THREE.Group();
    const wall = M(0xf4efe7, { r: 0.9 }), floor = M(0xffffff, { r: 0.7, map: texWood('#d8b98d', 111, '120,80,40') });
    const slab = M(C.char, { r: 0.9 });
    const W = 1.1, D = 0.8, FH = 0.5;
    for (let f = 0; f < 2; f++) {
      const y = f * (FH + 0.04);
      g.add(mesh(new THREE.BoxGeometry(W, 0.04, D), slab, 0, y + 0.02, 0));
      g.add(mesh(new THREE.BoxGeometry(W, 0.012, D), floor, 0, y + 0.046, 0, false, true));
      g.add(mesh(new THREE.BoxGeometry(W, FH, 0.03), wall, 0, y + 0.04 + FH / 2, -D / 2 + 0.015));
      g.add(mesh(new THREE.BoxGeometry(0.03, FH, D), wall, -W / 2 + 0.015, y + 0.04 + FH / 2, 0));
      g.add(mesh(new THREE.BoxGeometry(0.02, FH, D * 0.7), wall, 0.05, y + 0.04 + FH / 2, -D * 0.15));
    }
    // rooms: kitchen + living downstairs, bath + bedroom upstairs
    const rooms = [];
    const room = (x, y, w, d) => {
      const r = mesh(new THREE.BoxGeometry(w, 0.006, d), M(C.gold, { r: 0.6, emissive: 0xffbb2f, ei: 0 }), x, y + 0.055, -0.05, false, false);
      g.add(r); rooms.push(r); return r;
    };
    room(-0.28, 0, 0.5, 0.6); room(0.32, 0, 0.5, 0.6); room(-0.28, FH + 0.04, 0.5, 0.6); room(0.32, FH + 0.04, 0.5, 0.6);
    g.add(mesh(rbox(0.36, 0.16, 0.12, 0.01), M(C.teal, { r: 0.5 }), -0.28, 0.14, -0.3));
    g.add(mesh(rbox(0.4, 0.02, 0.13, 0.005), MAT.quartz, -0.28, 0.23, -0.3));
    g.add(mesh(rbox(0.32, 0.1, 0.14, 0.03), M(0x9fb7b3, { r: 0.9 }), 0.32, 0.11, -0.25));
    const tub = mesh(rbox(0.3, 0.1, 0.14, 0.04), MAT.porcelain, -0.3, FH + 0.04 + 0.1, -0.28); g.add(tub);
    g.add(mesh(rbox(0.3, 0.08, 0.36, 0.02), M(0xe7dfd1, { r: 0.9 }), 0.32, FH + 0.04 + 0.09, -0.15));
    g.add(mesh(rbox(0.3, 0.03, 0.12, 0.01), M(C.teal, { r: 0.9 }), 0.32, FH + 0.04 + 0.14, -0.26));
    anims.push((t, focus) => {
      const k = motion ? (t * 0.35) % 4 : -1;
      rooms.forEach((r, i) => { r.material.emissiveIntensity = motion ? Math.max(0, 1 - Math.abs(k - i - 0.5) * 1.6) * 0.9 * focus : (i === 0 ? 0.6 : 0); });
      return motion && focus > 0.3;
    });
    return g;
  }

  const builders = [sBathroom, sMicro, sLeak, sTile, sRepair, sHouse];
  builders.forEach((b, i) => {
    const ped = pedestal(i * SP);
    const s = new THREE.Group();
    const inner = b();
    // flat samples lean back like a board on an easel so the camera can read them
    if (i === 3) { inner.rotation.x = 1.0; inner.position.set(0, 0.36, -0.05); }
    if (i === 4) { inner.rotation.x = 0.38; inner.position.set(0, 0.14, 0); }
    s.add(inner);
    ped.add(s);
    samples.push({ ped, s, base: -0.55 + (i % 2 ? 0.25 : 0) });
  });

  // lights
  scene.add(new THREE.HemisphereLight(0xfff8ee, 0xd8cebe, 0.55));
  const key = new THREE.DirectionalLight(0xfff0dc, 2.8);
  key.position.set(3.5, 5, 2.5);
  scene.add(key, key.target);
  if (renderer.shadowMap.enabled) {
    key.castShadow = true;
    key.shadow.mapSize.set(hi ? 2048 : 1024, hi ? 2048 : 1024);
    Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 16 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  }
  const fill = new THREE.DirectionalLight(0xdce9ff, 0.5); fill.position.set(-2, 2, 4); scene.add(fill);

  let shiftX = 0, shiftY = 0;
  stage.onResize = (w, h) => {
    if (w > 860) { shiftX = Math.min(0.2 * w, 300); camera.setViewOffset(w, h, -shiftX, 0, w, h); }
    else { camera.setViewOffset(w, h, 0, h * 0.18, w, h); }
  };
  stage.resize();

  const N = builders.length;
  let target = 0, shown = 0, progress = 0;
  const mapS = (p) => {
    // hold on each sample while its card is centred
    const x = p * (N - 1);
    const i = Math.floor(x), f = x - i;
    if (!motion) return Math.round(x);
    return i + ease.smooth(clamp((f - 0.2) / 0.6));
  };
  const onScroll = () => { progress = sectionProgress(section); target = mapS(progress); stage.invalidate(); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll(); shown = target;

  const look = new THREE.Vector3();
  const fitDist = () => clamp(Math.pow(1.5 / (stage.width / stage.height), 0.8), 1, 2.3);
  stage.onFrame((dt, time) => {
    let busy = false;
    if (window.__dr.force !== null) target = shown = window.__dr.force;
    if (motion) { shown = damp(shown, target, 5, dt); if (Math.abs(shown - target) > 0.0005) busy = true; else shown = target; }
    else shown = target;
    const x = shown * SP;
    const d = 5.6 * fitDist();
    camera.position.set(x + d * 0.36, 0.55 + d * 0.36, d * 0.92);
    look.set(x, 0.42, 0);
    camera.lookAt(look);
    samples.forEach((sm, i) => {
      const focus = clamp(1 - Math.abs(shown - i));
      const spin = motion && hi ? time * 0.18 : 0;
      sm.s.rotation.y = sm.base + focus * (0.5 + Math.sin(spin) * 0.25);
      sm.ped.position.y = focus * 0.06;
    });
    for (let i = 0; i < anims.length; i++) {
      const owner = [2, 4, 5][i] ?? 0;
      const focus = clamp(1 - Math.abs(shown - owner));
      if (anims[i](time, focus)) busy = busy || focus > 0.3;
    }
    return busy || (motion && hi);
  });
  stage.invalidate();
}
