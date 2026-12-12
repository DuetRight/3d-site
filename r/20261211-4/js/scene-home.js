// scene-home.js: the home hero. A bathroom diorama that takes itself apart and rebuilds
// as you scroll: before -> demo -> framing, plumbing, membrane -> microcement + tile -> reveal.
import {
  THREE, C, Stage, hasWebGL, markNoWebGL, motionOK, clamp, lerp, seg, ease, damp, sectionProgress, rng,
  M, rbox, mesh, loadTex, contactShadow, revealMaterial, rainGlassMaterial, texSoftDot,
} from './kit.js?v=8185848c';
import * as P from './bath-parts.js?v=df4427e5';

const MAT = P.MAT;
const section = document.querySelector('[data-stage="home"]');
const canvas = section && section.querySelector('canvas');

if (canvas) {
  if (!hasWebGL()) markNoWebGL();
  else {
    try { init(); } catch (err) { console.error(err); markNoWebGL(); }
  }
}

function init() {
  const motion = motionOK();
  const stage = new Stage(canvas, { fov: 24, exposure: 1.0, envIntensity: 0.42 });
  const { scene, camera, renderer } = stage;
  window.__dr = { stage };
  const hi = stage.tier === 'high';

  // Room: x -1.6..1.6, z -1.0..1.0, floor at y = 0. Back wall behind z = -1, left wall behind x = -1.6.
  const W = 3.2, H = 2.45, xL = -1.6, xR = 1.6, zB = -1.0, zF = 1.0;
  const WIN = { x0: 0.14, x1: 0.7, y0: 1.35, y1: 2.0 };
  const SH = { x0: -1.6, x1: 0.0, z0: -1.0, z1: -0.2 };
  const root = new THREE.Group();
  scene.add(root);
  const tracks = [];
  const add = (o) => { root.add(o); return o; };
  const onLeftWall = (o, zFront, y = 0, xOff = 0) => { o.rotation.y = Math.PI / 2; o.position.set(xL + xOff, y, zFront); return add(o); };

  // ---------- track helpers (each pushes a function of the global build time t) ----------
  const flyOut = (o, a, b, dir = [0, 0.5, 1.1], spin = [0.25, 0.5, 0]) => {
    const p0 = o.position.clone(), r0 = o.rotation.clone(), s0 = o.scale.clone();
    tracks.push((t) => {
      const k = seg(t, a, b), e = ease.in(k);
      o.visible = k < 0.999;
      if (!o.visible) return;
      o.position.set(p0.x + dir[0] * e, p0.y + dir[1] * Math.sin(k * Math.PI * 0.85) + dir[1] * 0.3 * e, p0.z + dir[2] * e);
      o.rotation.set(r0.x + spin[0] * e, r0.y + spin[1] * e, r0.z + spin[2] * e);
      o.scale.copy(s0).multiplyScalar(Math.max(0.001, 1 - ease.in(seg(k, 0.45, 1))));
    });
  };
  const dropIn = (o, a, b, h = 0.9) => {
    const p0 = o.position.clone(), s0 = o.scale.clone();
    tracks.push((t) => {
      const k = seg(t, a, b);
      o.visible = k > 0.001;
      if (!o.visible) return;
      o.position.y = p0.y + (1 - ease.out(k)) * h;
      o.scale.copy(s0).multiplyScalar(lerp(0.7, 1, ease.back(k)));
    });
  };
  const popIn = (o, a, b) => {
    const s0 = o.scale.clone();
    tracks.push((t) => {
      const k = seg(t, a, b);
      o.visible = k > 0.001;
      if (o.visible) o.scale.copy(s0).multiplyScalar(Math.max(0.001, ease.back(k)));
    });
  };
  const slideIn = (o, a, b, off = [0, 0, 0.5]) => {
    const p0 = o.position.clone();
    tracks.push((t) => {
      const k = seg(t, a, b), e = 1 - ease.out(k);
      o.visible = k > 0.001;
      if (o.visible) o.position.set(p0.x + off[0] * e, p0.y + off[1] * e, p0.z + off[2] * e);
    });
  };
  const unroll = (o, a, b, axis = 'y') => {
    tracks.push((t) => {
      const k = seg(t, a, b);
      o.visible = k > 0.001;
      if (o.visible) o.scale[axis] = Math.max(0.001, ease.inOut(k));
    });
  };
  const grow = (m, a, b) => tracks.push((t) => m.userData.grow(ease.inOut(seg(t, a, b))));
  const shownFrom = (o, a) => tracks.push((t) => { o.visible = t >= a; });

  // ---------- structure (always there) ----------
  add(mesh(new THREE.BoxGeometry(W + 0.124, 0.17, 2.124), MAT.slab, -0.062, -0.115, -0.062, false, true));
  const ply = mesh(new THREE.BoxGeometry(W, 0.018, 2.0), MAT.plywood, 0, -0.021, 0, false, true);
  MAT.plywood.map.repeat.set(3, 2);
  add(ply);
  // back wall: sheathing + studs
  const sheathB = P.panelWithHole(3.304, H, 0.02, MAT.sheath, [WIN.x0 + 1.704, WIN.x1 + 1.704, WIN.y0, WIN.y1]);
  sheathB.position.set(-1.704, 0, -1.124); add(sheathB);
  const studsB = P.studWall(3.324, H, { openings: [{ x0: WIN.x0 + 1.724, x1: WIN.x1 + 1.724, y0: WIN.y0, y1: WIN.y1 }] });
  studsB.position.set(-1.724, 0, -1.104); add(studsB);
  // left wall: sheathing + studs (local x runs from the front edge toward the back)
  const sheathL = P.panel(2.124, H, 0.02, MAT.sheath); onLeftWall(sheathL, zF, 0, -0.124);
  const studsL = P.studWall(2.015, H, {}); onLeftWall(studsL, zF, 0, -0.104);
  // section caps (the "cut" edges of the dollhouse)
  add(mesh(new THREE.BoxGeometry(3.324, 0.014, 0.124), MAT.poche, -0.062, H + 0.007, -1.062, false, false));
  add(mesh(new THREE.BoxGeometry(0.124, 0.014, 2.0), MAT.poche, -1.662, H + 0.007, 0, false, false));
  add(mesh(new THREE.BoxGeometry(0.124, H + 0.014, 0.014), MAT.poche, -1.662, H / 2, zF + 0.007, false, false));
  add(mesh(new THREE.BoxGeometry(0.014, H + 0.014, 0.124), MAT.poche, xR + 0.007, H / 2, -1.062, false, false));
  const shadow = contactShadow(6.2, 4.6, 0.5); shadow.position.set(-0.1, -0.205, -0.05); add(shadow);

  // window (stays the whole time; it's Seattle, so it rains on it)
  const rainTime = { value: 0 }, rainStrength = { value: 0.55 };
  const view = loadTex('https://duetright.github.io/3d-site/r/20261211-4/assets/img/wc-sky-rainier.jpg?v=96ced604', () => stage.invalidate());
  const win = P.windowUnit(WIN.x1 - WIN.x0, WIN.y1 - WIN.y0, view, rainGlassMaterial(rainTime, rainStrength), 0.14);
  win.position.set(WIN.x0, WIN.y0, zB); add(win);

  // ---------- BEFORE: the dated bathroom ----------
  const oldWallBack = P.panelWithHole(W, H, 0.015, MAT.oldPaint, [WIN.x0 - xL, WIN.x1 - xL, WIN.y0, WIN.y1]);
  oldWallBack.position.set(xL, 0, -1.015); add(oldWallBack);
  oldWallBack.children.forEach((pnl, i) => flyOut(pnl, 0.13 + i * 0.015, 0.21 + i * 0.012, [0, -0.2, 0.9], [-0.7, 0, 0.05]));
  const oldWallL1 = P.panel(1.0, H, 0.015, MAT.oldPaint); onLeftWall(oldWallL1, zF, 0, -0.015);
  const oldWallL2 = P.panel(1.0, H, 0.015, MAT.oldPaint); onLeftWall(oldWallL2, 0, 0, -0.015);
  flyOut(oldWallL1, 0.15, 0.22, [0.9, -0.2, 0], [0, 0, -0.6]);
  flyOut(oldWallL2, 0.14, 0.21, [0.9, -0.2, 0], [0, 0, -0.6]);

  const tilePal = ['#eadbcf', '#e6d5c8', '#ecdfd3', '#e2d0c2'];
  const tilesB = P.tileField(1.6, 1.4, 0.107, { palette: tilePal, accent: '#9a5d58', accentRow: 6, seed: 4, jitter: 0.02 });
  tilesB.group.position.set(xL, 0.5, zB); add(tilesB.group);
  const tilesL = P.tileField(0.8, 1.4, 0.107, { palette: tilePal, accent: '#9a5d58', accentRow: 6, seed: 9, jitter: 0.02 });
  tilesL.group.rotation.y = Math.PI / 2; tilesL.group.position.set(xL, 0.5, SH.z1); add(tilesL.group);
  const tileTrack = (tf, a0, spread) => {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    let last = '';
    tracks.push((t) => {
      const state = t < a0 ? 'pre' : t > a0 + spread + 0.06 ? 'post' : 'mid';
      if (state === last && state !== 'mid') return;
      last = state;
      tf.base.forEach((b, i) => {
        const st = a0 + b.rnd * spread, k = seg(t, st, st + 0.055), e = ease.in(k);
        v.set(b.x + (b.rnd - 0.5) * 0.25 * e, b.y - (b.y + 0.45) * e * e, b.z + 0.45 * e + 0.2 * b.rnd * e);
        e3.set(e * (2 + b.rnd * 2), e * (b.rnd - 0.5) * 2, e * (b.rnd - 0.5) * 3);
        q.setFromEuler(e3);
        const sc = k >= 1 ? 0.0001 : 1 - ease.in(seg(k, 0.6, 1));
        s.set(sc, sc, sc);
        m4.compose(v, q, s);
        tf.inst.setMatrixAt(i, m4);
      });
      tf.inst.instanceMatrix.needsUpdate = true;
      tf.group.children[0].visible = t < a0 + spread * 0.9;
      tf.group.visible = t < a0 + spread + 0.06;
    });
  };
  tileTrack(tilesB, 0.02, 0.08);
  tileTrack(tilesL, 0.03, 0.08);

  const tub = P.oldTub(1.6, 0.8, 0.5); tub.position.set(-0.8, 0, zB); add(tub);
  flyOut(tub, 0.1, 0.18, [0.3, 0.6, 1.8], [0.15, 0.25, 0]);
  const curtain = P.showerCurtain(1.6, 1.95, 0.62, 0.62); curtain.position.set(-0.8, 0, SH.z1); add(curtain);
  flyOut(curtain, 0.0, 0.06, [0, 0.8, 0.3], [0, 0, 0.2]);
  const oldVan = P.oldVanity(0.74); oldVan.position.set(1.19, 0, zB); add(oldVan);
  flyOut(oldVan, 0.07, 0.14, [0.6, 0.5, 1.6], [0.1, -0.5, 0]);
  const oldMir = P.oldMirrorAndLights(0.74, 1.05, 1.8); oldMir.position.set(1.19, 0, zB); add(oldMir);
  flyOut(oldMir, 0.05, 0.11, [0.4, 0.6, 1.2], [0.2, 0, 0.1]);
  const oldToi = P.toilet('old'); oldToi.position.set(0.42, 0, zB); add(oldToi);
  flyOut(oldToi, 0.08, 0.15, [0.4, 0.5, 1.7], [0.2, 0.6, 0]);
  const vinyl = P.vinylFloor(W, 2.0); vinyl.position.set(0, -0.0105, 0); add(vinyl);
  {
    const p0 = vinyl.position.clone();
    tracks.push((t) => {
      const k = seg(t, 0.16, 0.24), e = ease.in(k);
      vinyl.visible = k < 0.999;
      vinyl.scale.set(1, Math.max(0.001, 1 - e), 1);
      vinyl.position.set(p0.x, p0.y + e * 0.02, p0.z + 1.0 * e);
    });
  }
  // dust
  const dustN = hi ? 140 : 70;
  const dustGeo = new THREE.BufferGeometry();
  const dustBase = new Float32Array(dustN * 3), dustPos = new Float32Array(dustN * 3);
  const rr = rng(77);
  for (let i = 0; i < dustN; i++) { dustBase[i * 3] = -1.5 + rr() * 2.6; dustBase[i * 3 + 1] = rr() * 1.6; dustBase[i * 3 + 2] = -0.95 + rr() * 1.4; }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({ size: 0.06, map: texSoftDot(), color: 0xd9ccb6, transparent: true, opacity: 0, depthWrite: false });
  const dust = new THREE.Points(dustGeo, dustMat); dust.frustumCulled = false; add(dust);
  tracks.push((t) => {
    const k = seg(t, 0.03, 0.27);
    dustMat.opacity = motion ? Math.sin(k * Math.PI) * 0.7 : 0;
    dust.visible = dustMat.opacity > 0.01;
    if (!dust.visible) return;
    for (let i = 0; i < dustN; i++) {
      dustPos[i * 3] = dustBase[i * 3] + Math.sin(i + k * 6) * 0.08;
      dustPos[i * 3 + 1] = dustBase[i * 3 + 1] + k * (0.4 + (i % 7) * 0.08);
      dustPos[i * 3 + 2] = dustBase[i * 3 + 2] + Math.cos(i * 1.7 + k * 5) * 0.08;
    }
    dustGeo.attributes.position.needsUpdate = true;
  });

  // ---------- BEHIND THE WALL: blocking, plumbing, backer, membrane ----------
  const blockMat = MAT.stud;
  const blk1 = mesh(rbox(0.37, 0.14, 0.089, 0.003), blockMat, -0.284, 0.9, -1.0595); add(blk1); popIn(blk1, 0.25, 0.29);
  const blk2 = mesh(rbox(0.37, 0.14, 0.089, 0.003), blockMat, 1.19, 0.95, -1.0595); add(blk2); popIn(blk2, 0.26, 0.3);
  const nicheFrame = new THREE.Group();
  nicheFrame.add(mesh(rbox(0.31, 0.038, 0.089, 0.003), blockMat, -0.285, 1.13, -1.0595));
  nicheFrame.add(mesh(rbox(0.31, 0.038, 0.089, 0.003), blockMat, -0.285, 1.52, -1.0595));
  add(nicheFrame); popIn(nicheFrame, 0.26, 0.3);

  const zc = -1.06; // centre of the stud cavity
  const red = P.pipe([[-1.11, -0.02, zc], [-1.11, 0.5, zc], [-1.11, 1.02, zc]], 0.011, MAT.pexRed, 40); add(red); red.userData.grow(1);
  const blue = P.pipe([[-1.03, -0.02, zc], [-1.03, 0.5, zc], [-1.03, 1.02, zc]], 0.011, MAT.pexBlue, 40); add(blue); blue.userData.grow(1);
  const riser = P.pipe([[-1.07, 1.1, zc], [-1.07, 1.6, zc], [-1.07, 2.02, zc], [-1.07, 2.05, -1.0]], 0.011, MAT.pexRed, 40); add(riser); riser.userData.grow(1);
  const vent = P.pipe([[0.98, -0.02, zc + 0.005], [0.98, 1.2, zc + 0.005], [0.98, H - 0.02, zc + 0.005]], 0.032, MAT.abs, 30); add(vent); vent.userData.grow(1);
  const tSup = P.pipe([[0.24, -0.02, zc], [0.24, 0.17, zc], [0.24, 0.17, -0.99]], 0.009, MAT.pexBlue, 20); add(tSup); tSup.userData.grow(1);
  const vSupR = P.pipe([[1.1, -0.02, zc], [1.1, 0.52, zc], [1.1, 0.52, -0.99]], 0.009, MAT.pexRed, 20); add(vSupR); vSupR.userData.grow(1);
  const vSupB = P.pipe([[1.28, -0.02, zc], [1.28, 0.52, zc], [1.28, 0.52, -0.99]], 0.009, MAT.pexBlue, 20); add(vSupB); vSupB.userData.grow(1);
  const vDrain = P.pipe([[1.19, 0.0, zc], [1.19, 0.45, zc], [1.19, 0.45, -0.99]], 0.02, MAT.abs, 20); add(vDrain); vDrain.userData.grow(1);
  const valve = P.valveBody(); valve.position.set(-1.07, 1.05, zc); add(valve);
  const flange = mesh(new THREE.TorusGeometry(0.075, 0.016, 10, 28), MAT.abs, 0.42, -0.012, -0.66); flange.rotation.x = Math.PI / 2; add(flange); popIn(flange, 0.33, 0.36);

  // backer board in the shower, raw drywall everywhere else
  const NICHE = { x0: -0.44, x1: -0.13, y0: 1.15, y1: 1.5 };
  const nicheHoleB = [NICHE.x0 - xL, NICHE.x1 - xL, NICHE.y0, NICHE.y1];
  const backerB = P.panelWithHole(1.6, 2.2, 0.012, MAT.backer, nicheHoleB); backerB.position.set(xL, 0, -1.015); add(backerB);
  slideIn(backerB, 0.36, 0.42, [0, 0, 0.6]);
  const backerL = P.panel(0.8, 2.2, 0.012, MAT.backer); onLeftWall(backerL, SH.z1, 0, -0.015); slideIn(backerL, 0.37, 0.43, [0.6, 0, 0]);
  const dryMat = M(0xe4ded3, { r: 0.92 });
  const dryB = P.panelWithHole(1.6, H, 0.015, dryMat, [WIN.x0, WIN.x1, WIN.y0, WIN.y1]); dryB.position.set(0, 0, -1.015); add(dryB);
  slideIn(dryB, 0.53, 0.59, [0, 0, 0.6]);
  const dryBTop = P.panel(1.6, H - 2.2, 0.015, dryMat); dryBTop.position.set(xL, 2.2, -1.015); add(dryBTop); slideIn(dryBTop, 0.53, 0.59, [0, 0, 0.6]);
  const dryL = P.panel(1.2, H, 0.015, dryMat); onLeftWall(dryL, zF, 0, -0.015); slideIn(dryL, 0.54, 0.6, [0.6, 0, 0]);
  const dryLTop = P.panel(0.8, H - 2.2, 0.015, dryMat); onLeftWall(dryLTop, SH.z1, 2.2, -0.015); slideIn(dryLTop, 0.54, 0.6, [0.6, 0, 0]);
  tracks.push((t) => { dryMat.color.set(0xe4ded3).lerp(new THREE.Color(0xe9eee8), ease.inOut(seg(t, 0.64, 0.74))); });
  // baseboards make the painted wall planes readable
  const baseMat = M(0xfbfaf6, { r: 0.5 });
  const bbB = mesh(rbox(1.6, 0.09, 0.016, 0.004), baseMat, 0.8, 0.045, zB + 0.008); add(bbB);
  const bbL = mesh(rbox(0.016, 0.09, 1.2, 0.004), baseMat, xL + 0.008, 0.045, 0.4); add(bbL);
  shownFrom(bbB, 0.72); shownFrom(bbL, 0.72);

  // orange waterproofing membrane: walls, then the floor pan
  MAT.membrane.map.repeat.set(3, 4);
  const memB = P.panelWithHole(1.6, 2.2, 0.003, MAT.membrane, nicheHoleB); memB.position.set(xL, 0, -1.003); add(memB); unroll(memB, 0.41, 0.46);
  const memL = P.panel(0.8, 2.2, 0.003, MAT.membrane); onLeftWall(memL, SH.z1, 0, -0.003); unroll(memL, 0.43, 0.48);
  const memF = mesh(new THREE.BoxGeometry(1.6, 0.003, 0.8).translate(0, 0, 0.4), MAT.membrane, -0.8, -0.0105, SH.z0, false, true); add(memF); unroll(memF, 0.45, 0.5, 'z');
  const drain = P.linearDrain(1.2); drain.position.set(-0.8, 0.0, -0.93); add(drain); popIn(drain, 0.47, 0.5);

  // ---------- FINISH: floor tile + hand-troweled microcement ----------
  const uRevB = { value: 0 }, uRevL = { value: 0 }, uRevF = { value: 0 };
  MAT.microcement.map.repeat.set(1.4, 1.8);
  const mcB = P.panelWithHole(1.6, 2.2, 0.004, revealMaterial(MAT.microcement, uRevB, { axis: 'x', min: xL, max: SH.x1, other: 'y' }), nicheHoleB);
  mcB.position.set(xL, 0, -1.0); add(mcB);
  const mcL = P.panel(0.8, 2.2, 0.004, revealMaterial(MAT.microcement, uRevL, { axis: 'z', min: SH.z0, max: SH.z1, other: 'y' }));
  onLeftWall(mcL, SH.z1, 0, 0.0);
  const mcF = mesh(new THREE.BoxGeometry(1.6, 0.008, 0.8), revealMaterial(MAT.microFloor, uRevF, { axis: 'x', min: xL, max: SH.x1, other: 'z' }), -0.8, -0.004, -0.6, false, true);
  add(mcF);
  const nicheBox = P.niche(NICHE.x1 - NICHE.x0, NICHE.y1 - NICHE.y0, 0.085, MAT.microcement);
  nicheBox.position.set((NICHE.x0 + NICHE.x1) / 2, NICHE.y0, -0.996); add(nicheBox);
  tracks.push((t) => {
    uRevF.value = ease.inOut(seg(t, 0.52, 0.57));
    uRevB.value = seg(t, 0.55, 0.63);
    uRevL.value = seg(t, 0.62, 0.7);
    mcF.visible = uRevF.value > 0.001; mcB.visible = uRevB.value > 0.001; mcL.visible = uRevL.value > 0.001;
    nicheBox.visible = t > 0.6;
  });
  const trow = P.trowel(); add(trow);
  tracks.push((t) => {
    const kb = seg(t, 0.55, 0.63), kl = seg(t, 0.62, 0.7);
    trow.visible = motion && ((kb > 0 && kb < 1) || (kl > 0 && kl < 1));
    if (!trow.visible) return;
    if (kb > 0 && kb < 1) {
      trow.rotation.set(0, 0, Math.sin(kb * 40) * 0.5);
      trow.position.set(xL + 1.6 * kb * 1.05, 1.1 + 0.85 * Math.sin(kb * 44), zB + 0.04);
    } else {
      trow.rotation.set(0, Math.PI / 2, Math.sin(kl * 40) * 0.5);
      trow.position.set(xL + 0.04, 1.1 + 0.85 * Math.sin(kl * 44), SH.z0 + 0.8 * kl * 1.05);
    }
  });
  const ft = P.floorTiles(xL, zB, 6, 5, W / 6, 0.4, (c, r) => c < 3 && r < 2, 6);
  add(ft.inst);
  {
    const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    let last = '';
    tracks.push((t) => {
      const st = t < 0.5 ? 'pre' : t > 0.66 ? 'post' : 'mid';
      if (st === last && st !== 'mid') return;
      last = st;
      ft.base.forEach((b, i) => {
        const a = 0.5 + ((b.c + (4 - b.r)) / 10) * 0.12, k = seg(t, a, a + 0.035);
        v.set(b.x, -0.006 + (1 - ease.out(k)) * 0.55, b.z);
        const sc = k <= 0 ? 0.0001 : lerp(0.8, 1, ease.out(k));
        s.set(sc, sc, sc);
        m4.compose(v, q, s);
        ft.inst.setMatrixAt(i, m4);
      });
      ft.inst.instanceMatrix.needsUpdate = true;
      ft.inst.visible = t > 0.5;
    });
  }

  // ---------- REVEAL: fixtures + light ----------
  const van = P.newVanity(0.74, 0.5); van.position.set(1.19, 0, zB); add(van); dropIn(van, 0.75, 0.81, 1.0);
  const toi = P.toilet('new'); toi.position.set(0.42, 0, zB); add(toi); dropIn(toi, 0.77, 0.82, 0.9);
  const mir = P.roundMirror(0.3); mir.position.set(1.19, 1.47, zB); add(mir); slideIn(mir, 0.79, 0.84, [0, 0.5, 0.2]);
  const vl = P.vanityLight(0.6, 3); vl.position.set(1.19, 1.9, zB); add(vl); slideIn(vl, 0.8, 0.85, [0, 0.4, 0.2]);
  const head = P.rainHead(0.32); head.position.set(-1.07, 2.05, -0.996); add(head); popIn(head, 0.81, 0.85);
  const trim = P.valveTrim(); trim.position.set(-1.07, 1.05, -0.996); add(trim); popIn(trim, 0.81, 0.85);
  const glass = P.glassPanel(0.95, 1.95, 0.8); glass.position.set(-1.125, 0, SH.z1); add(glass); slideIn(glass, 0.83, 0.89, [1.2, 0, 0]);
  const towel = P.towelHook(); onLeftWall(towel, 0.28, 1.45, 0.0); popIn(towel, 0.86, 0.9);
  const pl = P.plant(); pl.position.set(1.43, 0.85, -0.76); add(pl); popIn(pl, 0.87, 0.92);
  const bm = P.bathMat(0.7, 0.45); bm.position.set(-0.32, 0, 0.12); add(bm); popIn(bm, 0.88, 0.92);
  const bot = P.bottles(); bot.position.set(-0.285, NICHE.y0 + 0.012, -1.04); add(bot); popIn(bot, 0.88, 0.92);

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0xfff8ee, 0xd8cebe, 0.9); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff0dc, 2.2);
  key.position.set(4.4, 5.2, 1.3); key.target.position.set(-0.3, 0.8, -0.5);
  scene.add(key, key.target);
  if (renderer.shadowMap.enabled) {
    key.castShadow = true;
    key.shadow.mapSize.set(hi ? 2048 : 1024, hi ? 2048 : 1024);
    Object.assign(key.shadow.camera, { left: -2.8, right: 2.8, top: 2.8, bottom: -2.2, near: 0.5, far: 14 });
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025;
    key.shadow.camera.updateProjectionMatrix();
  }
  const fill = new THREE.DirectionalLight(0xdce9ff, 0.55); fill.position.set(-1.5, 2.5, 5); scene.add(fill);
  const mirLight = new THREE.PointLight(0xffd6a0, 0, 2.6, 2); mirLight.position.set(1.19, 1.55, -0.55); scene.add(mirLight);
  const showerLight = new THREE.PointLight(0xfff0dc, 0, 2.6, 2); showerLight.position.set(-0.8, 1.9, -0.5); scene.add(showerLight);
  const coolKey = new THREE.Color(0xe6efe9), warmKey = new THREE.Color(0xfff0dc);
  tracks.push((t) => {
    const w = ease.inOut(seg(t, 0.84, 1.0));
    key.color.copy(coolKey).lerp(warmKey, Math.max(w, 0.35));
    key.intensity = lerp(2.6, 3.2, w);
    hemi.intensity = lerp(0.42, 0.52, w);
    mirLight.intensity = w * 1.3;
    showerLight.intensity = w * 0.5;
    if (mir.userData.glow) mir.userData.glow.emissiveIntensity = w * 1.6;
    MAT.warmGlow.emissiveIntensity = w * 2.2;
    rainStrength.value = lerp(0.55, 1.0, w);
  });

  // ---------- camera ----------
  // az = degrees from +z toward +x, el = degrees above the target, d = distance (before aspect fit)
  const KEYS = [
    { t: 0.0, az: 38, el: 18, d: 11.0, q: [-0.2, 0.95, -0.4] },
    { t: 0.22, az: 38, el: 16, d: 10.2, q: [-0.3, 0.95, -0.5] },
    { t: 0.36, az: 40, el: 15, d: 9.6, q: [0.0, 1.0, -0.5] },
    { t: 0.5, az: 44, el: 15, d: 9.4, q: [0.0, 1.0, -0.5] },
    { t: 0.64, az: 38, el: 15, d: 9.4, q: [-0.1, 1.0, -0.5] },
    { t: 0.8, az: 30, el: 16, d: 10.2, q: [0.05, 1.0, -0.5] },
    { t: 1.0, az: 42, el: 19, d: 11.4, q: [-0.2, 0.95, -0.42] },
  ];
  const camQ = new THREE.Vector3(), tmp = new THREE.Vector3();
  const cam = { az: 0, el: 0, d: 0 };
  function cameraAt(t) {
    let i = 0;
    while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
    const a = KEYS[i], b = KEYS[i + 1];
    const k = ease.smooth(clamp((t - a.t) / (b.t - a.t)));
    cam.az = lerp(a.az, b.az, k); cam.el = lerp(a.el, b.el, k); cam.d = lerp(a.d, b.d, k);
    camQ.set(lerp(a.q[0], b.q[0], k), lerp(a.q[1], b.q[1], k), lerp(a.q[2], b.q[2], k));
  }
  let fitScale = 1;
  const tune = { dist: 1.0, shiftX: 0.25, shiftY: 0.27 };
  window.__dr.tune = tune;
  // Fit the room into the space the text cards leave free: right of the card on desktop,
  // above the bottom card on phones. 4.4 m = the room's on-screen width, 11.4 = hero distance.
  stage.onResize = (w, h) => {
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    if (w > 860) {
      const cardRight = Math.min(600, 40 + 0.42 * w);
      const avail = (w - cardRight) * 1.05;
      fitScale = tune.dist * clamp((4.4 * h) / (1.8 * tanHalf * avail) / 11.4, 1, 2.2);
      camera.setViewOffset(w, h, -cardRight / 2, 0, w, h);
    } else {
      fitScale = tune.dist * clamp((4.4 * h) / (1.9 * tanHalf * w) / 11.4, 1, 2.8);
      camera.setViewOffset(w, h, 0, h * tune.shiftY, w, h);
    }
  };
  stage.resize();

  // ---------- scroll -> build time ----------
  // [scroll progress, build time]; flat spots hold each state while its card is centred.
  const MAP = [[0, 1], [0.05, 1], [0.17, 0], [0.23, 0], [0.37, 0.25], [0.43, 0.25], [0.57, 0.5], [0.63, 0.5], [0.77, 0.75], [0.83, 0.75], [0.96, 1], [1, 1]];
  const SNAP = [[0, 1], [0.2, 0], [0.4, 0.25], [0.6, 0.5], [0.8, 0.75], [1, 1]];
  function mapT(p) {
    if (!motion) {
      let best = SNAP[0];
      for (const s of SNAP) if (Math.abs(s[0] - p) < Math.abs(best[0] - p)) best = s;
      return best[1];
    }
    for (let i = 0; i < MAP.length - 1; i++) {
      const [p0, t0] = MAP[i], [p1, t1] = MAP[i + 1];
      if (p <= p1) return lerp(t0, t1, ease.smooth(clamp((p - p0) / (p1 - p0))));
    }
    return 1;
  }
  let progress = sectionProgress(section);
  let target = mapT(progress), shown = target;
  const onScroll = () => {
    progress = sectionProgress(section);
    target = mapT(progress);
    stage.invalidate();
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  // pointer parallax (fine pointers only)
  let px = 0, py = 0, sx = 0, sy = 0;
  if (motion && window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => {
      px = (e.clientX / window.innerWidth - 0.5) * 2;
      py = (e.clientY / window.innerHeight - 0.5) * 2;
      stage.invalidate();
    }, { passive: true });
  }

  const applyTracks = (t) => { for (const f of tracks) f(t); };
  applyTracks(shown);
  const idle = motion && stage.tier !== 'low';
  window.__dr.force = null;
  stage.onFrame((dt, time) => {
    let busy = false;
    if (window.__dr.force !== null) { target = shown = window.__dr.force; }
    if (motion) {
      shown = damp(shown, target, 5.5, dt);
      if (Math.abs(shown - target) < 0.0004) shown = target; else busy = true;
    } else shown = target;
    applyTracks(shown);
    cameraAt(shown);
    // orbit offsets: pointer parallax + a slow idle sway while the finished room is on screen
    sx = damp(sx, px, 3, dt); sy = damp(sy, py, 3, dt);
    if (Math.abs(sx - px) > 0.002 || Math.abs(sy - py) > 0.002) busy = true;
    const heroIdle = idle && progress < 0.06 && shown > 0.97;
    const sway = heroIdle ? Math.sin(time * 0.35) * 4 : 0;
    const az = THREE.MathUtils.degToRad(cam.az + sx * 4 + sway), el = THREE.MathUtils.degToRad(cam.el - sy * 2.5);
    const d = cam.d * fitScale;
    tmp.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(d);
    camera.position.copy(camQ).add(tmp);
    camera.lookAt(camQ);
    if (idle) { rainTime.value = time; }
    return busy || heroIdle || (idle && stage.visible);
  });
  stage.invalidate();
}
