// scene-process.js: the 12 real process steps as stations along a path through a little
// PNW landscape. Scrolling flies the camera from station to station.
import {
  THREE, C, Stage, hasWebGL, markNoWebGL, motionOK, clamp, lerp, ease, damp, sectionProgress, rng,
  M, rbox, mesh, canvasTex, loadTex, contactShadow,
} from './kit.js?v=8185848c';
import * as P from './bath-parts.js?v=df4427e5';

const MAT = P.MAT;
const section = document.querySelector('[data-stage="process"]');
const canvas = section && section.querySelector('canvas');
if (canvas) {
  if (!hasWebGL()) markNoWebGL();
  else { try { init(); } catch (err) { console.error(err); markNoWebGL(); } }
}

function init() {
  const motion = motionOK();
  const stage = new Stage(canvas, { fov: 32, exposure: 1.0, envIntensity: 0.45 });
  const { scene, camera, renderer } = stage;
  window.__dr = { stage, force: null };
  const hi = stage.tier === 'high';
  scene.fog = new THREE.Fog(0xf5f0e6, 9, 26);

  const PHASE = [C.teal, C.orange, C.gold];
  const phaseOf = (i) => (i < 5 ? 0 : i < 9 ? 1 : 2);

  // the path: an S-curve that wanders away from the camera
  const N = 12;
  const pts = [];
  for (let i = 0; i < N; i++) {
    const z = -i * 3.0;
    const x = Math.sin(i * 0.75) * 2.4;
    pts.push(new THREE.Vector3(x, 0, z));
  }
  const pre = pts[0].clone().add(new THREE.Vector3(0, 0, 4));
  const post = pts[N - 1].clone().add(new THREE.Vector3(0, 0, -5));
  const curve = new THREE.CatmullRomCurve3([pre, ...pts, post], false, 'centripetal');
  const uOf = (i) => {
    // parameter of station i on the extended curve (approximate by arc length lookup)
    const L = curve.getLength();
    const lens = curve.getLengths(400);
    let target = 0;
    { // arc length to station i = distance along points
      let acc = pre.distanceTo(pts[0]) * 1.0;
      for (let k = 0; k < i; k++) acc += pts[k].distanceTo(pts[k + 1]);
      target = acc;
    }
    let j = 0; while (j < lens.length - 1 && lens[j] < target) j++;
    return clamp(j / (lens.length - 1));
  };
  const U = Array.from({ length: N }, (_, i) => uOf(i));

  // ground
  const groundTex = canvasTex(512, 512, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    grd.addColorStop(0, '#f7f2e8'); grd.addColorStop(1, '#efe8da');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
  const ground = mesh(new THREE.PlaneGeometry(80, 80), M(0xffffff, { r: 1, map: groundTex }), 0, 0, -16, false, true);
  ground.rotation.x = -Math.PI / 2; scene.add(ground);

  // ribbon road with phase colors
  const SEG = 360, half = 0.42;
  const pos = new Float32Array((SEG + 1) * 2 * 3), col = new Float32Array((SEG + 1) * 2 * 3), idx = [];
  const tmpC = new THREE.Color(), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3();
  const lens = curve.getLengths(400);
  for (let s = 0; s <= SEG; s++) {
    const u = s / SEG;
    const p = curve.getPointAt(u), t = curve.getTangentAt(u);
    side.crossVectors(t, up).normalize().multiplyScalar(half);
    pos.set([p.x - side.x, 0.012, p.z - side.z], s * 6);
    pos.set([p.x + side.x, 0.012, p.z + side.z], s * 6 + 3);
    // phase by nearest station
    let st = 0; for (let i = 0; i < N; i++) if (u >= U[i] - 0.5 * (U[1] - U[0])) st = i;
    tmpC.set(PHASE[phaseOf(st)]).lerp(new THREE.Color(0xffffff), 0.35);
    col.set([tmpC.r, tmpC.g, tmpC.b], s * 6); col.set([tmpC.r, tmpC.g, tmpC.b], s * 6 + 3);
    if (s < SEG) { const a = s * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  rg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  rg.setIndex(idx); rg.computeVertexNormals();
  const road = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
  road.receiveShadow = true; scene.add(road);
  // dashed centre line
  const dashGeo = new THREE.PlaneGeometry(0.06, 0.32);
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  for (let s = 0; s < 140; s++) {
    const u = (s + 0.5) / 140;
    const p = curve.getPointAt(u), t = curve.getTangentAt(u);
    const d = new THREE.Mesh(dashGeo, dashMat);
    d.position.set(p.x, 0.016, p.z); d.rotation.x = -Math.PI / 2; d.rotation.z = -Math.atan2(t.x, -t.z) * -1 + 0;
    d.rotation.set(-Math.PI / 2, 0, Math.atan2(t.x, t.z));
    scene.add(d);
  }

  // firs (it is the Pacific Northwest)
  const rand = rng(31);
  const firMats = [M(0x5f7f6c, { r: 0.9, flat: true }), M(0x6f8f78, { r: 0.9, flat: true }), M(0x4f6f62, { r: 0.9, flat: true })];
  const trunk = M(0x7a5c44, { r: 0.9 });
  const coneGeo = [new THREE.ConeGeometry(0.55, 1.0, 7), new THREE.ConeGeometry(0.42, 0.85, 7), new THREE.ConeGeometry(0.28, 0.7, 7)];
  function fir(x, z, s) {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.4, 6), trunk, 0, 0.2, 0));
    const m = firMats[Math.floor(rand() * firMats.length)];
    g.add(mesh(coneGeo[0], m, 0, 0.75, 0)); g.add(mesh(coneGeo[1], m, 0, 1.25, 0)); g.add(mesh(coneGeo[2], m, 0, 1.7, 0));
    g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = rand() * 6;
    scene.add(g);
  }
  for (let i = 0; i < (hi ? 70 : 40); i++) {
    const u = rand();
    const p = curve.getPointAt(u), t = curve.getTangentAt(u);
    side.crossVectors(t, up).normalize();
    const off = (rand() > 0.5 ? 1 : -1) * (2.2 + rand() * 4.5);
    fir(p.x + side.x * off, p.z + side.z * off, 0.6 + rand() * 0.9);
  }

  // ---------- station icons ----------
  const icons = [];
  const paper = M(0xfffdfa, { r: 0.6 }), ink = M(C.char, { r: 0.6 }), gold = M(C.gold, { r: 0.35, m: 0.4 });
  const teal = M(C.teal, { r: 0.5 }), amber = M(C.amber, { r: 0.5 });
  const lines = (g, w, n, y0, x0 = 0, z = 0.011) => { for (let k = 0; k < n; k++) g.add(mesh(rbox(w * (k === n - 1 ? 0.6 : 1), 0.012, 0.002, 0.001), ink, x0 - (k === n - 1 ? w * 0.2 : 0), y0 - k * 0.05, z, false, false)); };
  function doc(withSeal) {
    const g = new THREE.Group();
    g.add(mesh(rbox(0.36, 0.46, 0.02, 0.008), paper, 0, 0.23, 0));
    lines(g, 0.24, 5, 0.38);
    if (withSeal) { const s = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 24), gold, 0.1, 0.08, 0.016); s.rotation.x = Math.PI / 2; g.add(s); }
    return g;
  }
  const build = [
    () => { // 01 in-home consultation: a little house + clipboard
      const g = new THREE.Group();
      g.add(mesh(rbox(0.5, 0.34, 0.4, 0.02), M(0xe9e1d2, { r: 0.8 }), 0, 0.17, 0));
      const roofShape = new THREE.Shape(); roofShape.moveTo(-0.3, 0); roofShape.lineTo(0, 0.22); roofShape.lineTo(0.3, 0); roofShape.closePath();
      const roof = mesh(new THREE.ExtrudeGeometry(roofShape, { depth: 0.46, bevelEnabled: false }), M(0x4f6f62, { r: 0.8 }), 0, 0.34, -0.23); g.add(roof);
      g.add(mesh(rbox(0.1, 0.18, 0.02, 0.005), teal, 0, 0.09, 0.205));
      g.add(mesh(rbox(0.08, 0.08, 0.02, 0.005), M(0xfff1cc, { emissive: 0xffd9a0, ei: 0.6 }), 0.15, 0.2, 0.205));
      return g;
    },
    () => { // 02 we work out what it takes: clipboard with a checklist
      const g = new THREE.Group();
      g.add(mesh(rbox(0.38, 0.5, 0.025, 0.02), M(0x9a7b55, { r: 0.6 }), 0, 0.25, 0));
      g.add(mesh(rbox(0.32, 0.42, 0.01, 0.005), paper, 0, 0.23, 0.016));
      g.add(mesh(rbox(0.14, 0.05, 0.04, 0.01), MAT.chrome, 0, 0.48, 0.02));
      for (let k = 0; k < 4; k++) {
        g.add(mesh(rbox(0.03, 0.03, 0.006, 0.004), k < 3 ? teal : ink, -0.1, 0.36 - k * 0.08, 0.024, false, false));
        g.add(mesh(rbox(0.16, 0.012, 0.004, 0.002), ink, 0.04, 0.36 - k * 0.08, 0.024, false, false));
      }
      return g;
    },
    () => { const g = doc(true); const pen = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 10), teal, 0.16, 0.12, 0.05); pen.rotation.z = 0.9; g.add(pen); return g; }, // 03 quote + agreement
    () => { // 04 you choose what you see: a fan of finish swatches
      const g = new THREE.Group();
      ['#e6dccb', '#6aa7a1', '#cfc1ab', '#2f3b39', '#dcc39d', '#f3efe7'].forEach((c, k) => {
        const sw = mesh(rbox(0.12, 0.42, 0.012, 0.01), M(c, { r: 0.6 }), 0, 0.21, 0.01 * k);
        const piv = new THREE.Group(); piv.add(sw); piv.rotation.z = (k - 2.5) * 0.22; piv.position.y = 0.02;
        g.add(piv);
      });
      return g;
    },
    () => { // 05 permits: document + stamp
      const g = doc(false);
      const mark = mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 28), M(0x2c9a63, { r: 0.6 }), -0.05, 0.12, 0.014, false, false); g.add(mark);
      const stamp = new THREE.Group();
      stamp.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 24), M(0x2c9a63, { r: 0.6 }), 0, 0, 0));
      stamp.add(mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.16, 12), M(0x8a5a32, { r: 0.6 }), 0, 0.1, 0));
      stamp.add(mesh(new THREE.SphereGeometry(0.05, 14, 10), M(0x8a5a32, { r: 0.6 }), 0, 0.2, 0));
      stamp.position.set(0.16, 0.06, 0.16); g.add(stamp);
      return g;
    },
    () => { // 06 materials arrive before we do: boxes on a pallet
      const g = new THREE.Group();
      const pallet = M(0xc7a678, { r: 0.8 });
      for (const z of [-0.16, 0, 0.16]) g.add(mesh(rbox(0.5, 0.04, 0.1, 0.005), pallet, 0, 0.02, z));
      const card = M(0xc9a26b, { r: 0.85 });
      [[-0.12, 0.13, 0, 0.22], [0.12, 0.13, 0, 0.22], [0, 0.33, 0, 0.2]].forEach(([x, y, z, s]) => {
        g.add(mesh(rbox(s, s * 0.85, s, 0.01), card, x, y, z));
        g.add(mesh(rbox(s * 0.2, s * 0.86, s * 1.01, 0.002), M(0xe8d3a8, { r: 0.8 }), x, y, z, false, false));
      });
      return g;
    },
    () => { // 07 start on the confirmed date: calendar
      const g = new THREE.Group();
      const tex = canvasTex(256, 256, (c, w, h) => {
        c.fillStyle = '#fffdfa'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#037887'; c.fillRect(0, 0, w, 56);
        c.fillStyle = '#ffffff'; c.font = '700 30px Inter, sans-serif'; c.textAlign = 'center'; c.fillText('START', w / 2, 40);
        for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) {
          const x = 22 + k * 38, y = 74 + r * 44;
          c.fillStyle = r === 2 && k === 3 ? '#D4A853' : '#ece6da';
          c.fillRect(x, y, 30, 34);
        }
      });
      g.add(mesh(rbox(0.42, 0.42, 0.03, 0.02), M(0xffffff, { r: 0.6, map: tex }), 0, 0.21, 0));
      for (const x of [-0.1, 0.1]) g.add(mesh(new THREE.TorusGeometry(0.02, 0.006, 8, 16), MAT.chrome, x, 0.42, 0));
      return g;
    },
    () => { // 08 daily updates with photos: a phone showing the job
      const g = new THREE.Group();
      const shot = loadTex('https://duetright.github.io/3d-site/r/20261211-4/assets/img/wc-bathroom.jpg?v=22260d5c', () => stage.invalidate());
      g.add(mesh(rbox(0.24, 0.46, 0.025, 0.03), ink, 0, 0.23, 0));
      const scr = mesh(new THREE.PlaneGeometry(0.2, 0.38), new THREE.MeshBasicMaterial({ map: shot, toneMapped: false }), 0, 0.235, 0.014, false, false);
      g.add(scr);
      const bubble = mesh(rbox(0.16, 0.07, 0.02, 0.03), teal, 0.17, 0.42, 0.04); g.add(bubble);
      return g;
    },
    () => { // 09 changes, approved in writing
      const g = doc(false);
      g.add(mesh(rbox(0.12, 0.03, 0.01, 0.005), amber, -0.05, 0.14, 0.016));
      g.add(mesh(rbox(0.03, 0.12, 0.01, 0.005), amber, -0.05, 0.14, 0.016));
      const chk = new THREE.Group();
      chk.add(mesh(rbox(0.05, 0.016, 0.012, 0.004), M(0x2c9a63, { r: 0.6 }), -0.02, 0, 0).rotateZ(-0.8));
      chk.add(mesh(rbox(0.1, 0.016, 0.012, 0.004), M(0x2c9a63, { r: 0.6 }), 0.03, 0.025, 0).rotateZ(0.8));
      chk.position.set(0.1, 0.12, 0.02); g.add(chk);
      return g;
    },
    () => { // 10 the walkthrough: a key
      const g = new THREE.Group();
      const ring = mesh(new THREE.TorusGeometry(0.09, 0.025, 12, 32), gold, 0, 0.36, 0); g.add(ring);
      g.add(mesh(rbox(0.04, 0.26, 0.03, 0.01), gold, 0, 0.16, 0));
      g.add(mesh(rbox(0.07, 0.03, 0.03, 0.008), gold, 0.04, 0.07, 0));
      g.add(mesh(rbox(0.05, 0.03, 0.03, 0.008), gold, 0.035, 0.12, 0));
      return g;
    },
    () => { // 11 30 days, then 90 days
      const g = new THREE.Group();
      ['30', '90'].forEach((n, k) => {
        const tex = canvasTex(128, 128, (c, w, h) => {
          c.fillStyle = '#fffdfa'; c.fillRect(0, 0, w, h);
          c.fillStyle = '#D4A853'; c.fillRect(0, 0, w, 28);
          c.fillStyle = '#1f2324'; c.font = '800 58px Inter, sans-serif'; c.textAlign = 'center'; c.fillText(n, w / 2, 96);
        });
        const cal = mesh(rbox(0.26, 0.26, 0.025, 0.02), M(0xffffff, { r: 0.6, map: tex }), (k - 0.5) * 0.3, 0.13 + k * 0.06, k * 0.03);
        cal.rotation.y = (k - 0.5) * -0.3;
        g.add(cal);
      });
      return g;
    },
    () => { // 12 a year of workmanship warranty: shield
      const g = new THREE.Group();
      const sh = new THREE.Shape();
      sh.moveTo(0, 0.0); sh.bezierCurveTo(0.2, 0.08, 0.22, 0.25, 0.2, 0.42); sh.lineTo(0, 0.48); sh.lineTo(-0.2, 0.42); sh.bezierCurveTo(-0.22, 0.25, -0.2, 0.08, 0, 0.0);
      g.add(mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }), teal, 0, 0, -0.025));
      const chk = new THREE.Group();
      chk.add(mesh(rbox(0.08, 0.028, 0.02, 0.006), gold, -0.03, 0, 0).rotateZ(-0.8));
      chk.add(mesh(rbox(0.15, 0.028, 0.02, 0.006), gold, 0.05, 0.04, 0).rotateZ(0.8));
      chk.position.set(0, 0.22, 0.045); g.add(chk);
      return g;
    },
  ];

  const stations = [];
  for (let i = 0; i < N; i++) {
    const p = curve.getPointAt(U[i]);
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.1, 48), M(0xfbf7ef, { r: 0.6 }), 0, 0.05, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.61, 0.61, 0.02, 48), M(PHASE[phaseOf(i)], { r: 0.5 }), 0, 0.005, 0, false, false));
    const icon = build[i]();
    icon.position.y = 0.1;
    icon.scale.setScalar(1.25);
    g.add(icon);
    const sh = contactShadow(1.8, 1.8, 0.35); sh.position.y = 0.003; g.add(sh);
    g.position.copy(p);
    scene.add(g);
    stations.push({ g, icon });
  }

  // lights
  scene.add(new THREE.HemisphereLight(0xfff8ee, 0xd8cebe, 0.6));
  const key = new THREE.DirectionalLight(0xfff0dc, 2.6);
  scene.add(key, key.target);
  if (renderer.shadowMap.enabled) {
    key.castShadow = true;
    key.shadow.mapSize.set(hi ? 2048 : 1024, hi ? 2048 : 1024);
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 30 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03;
  }
  const fill = new THREE.DirectionalLight(0xdce9ff, 0.45); fill.position.set(-4, 3, 4); scene.add(fill);

  stage.onResize = (w, h) => {
    if (w > 860) camera.setViewOffset(w, h, -Math.min(0.2 * w, 300), 0, w, h);
    else camera.setViewOffset(w, h, 0, h * 0.2, w, h);
  };
  stage.resize();

  let target = 0, shown = 0, progress = 0;
  const mapS = (p) => {
    const x = p * (N - 1);
    if (!motion) return Math.round(x);
    const i = Math.floor(x), f = x - i;
    return Math.min(N - 1, i + ease.smooth(clamp((f - 0.18) / 0.64)));
  };
  const onScroll = () => { progress = sectionProgress(section); target = mapS(progress); stage.invalidate(); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll(); shown = target;

  const look = new THREE.Vector3(), cp = new THREE.Vector3(), tg = new THREE.Vector3();
  stage.onFrame((dt, time) => {
    let busy = false;
    if (window.__dr.force !== null) target = shown = window.__dr.force;
    if (motion) { shown = damp(shown, target, 4.5, dt); if (Math.abs(shown - target) > 0.0005) busy = true; else shown = target; }
    else shown = target;
    const i0 = Math.floor(shown), f = shown - i0;
    const u = lerp(U[Math.min(i0, N - 1)], U[Math.min(i0 + 1, N - 1)], f);
    const p = curve.getPointAt(u), t = curve.getTangentAt(u);
    side.crossVectors(t, up).normalize();
    const narrow = stage.width / stage.height < 0.9;
    const back = narrow ? 5.6 : 4.6, lift = narrow ? 3.4 : 3.0, sideOff = narrow ? 1.2 : 1.9;
    cp.set(p.x - t.x * back + side.x * sideOff, lift, p.z - t.z * back + side.z * sideOff);
    camera.position.copy(cp);
    tg.set(p.x + t.x * 0.6, 0.45, p.z + t.z * 0.6);
    camera.lookAt(tg);
    key.position.set(p.x + 4, 7, p.z + 3); key.target.position.set(p.x, 0, p.z - 1); key.target.updateMatrixWorld();
    stations.forEach((s, i) => {
      const focus = clamp(1 - Math.abs(shown - i));
      s.icon.rotation.y = (motion && hi ? Math.sin(time * 0.6 + i) * 0.25 : 0) + (1 - focus) * 0.6 - 0.25;
      s.icon.position.y = 0.1 + focus * (0.08 + (motion && hi ? Math.sin(time * 1.4 + i) * 0.03 : 0));
      // face the camera a little
      s.g.rotation.y = Math.atan2(cp.x - s.g.position.x, cp.z - s.g.position.z) * 0.6;
    });
    return busy || (motion && hi);
  });
  stage.invalidate();
}
