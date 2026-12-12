// scene-map.js: the live site's watercolor Seattle map, laid out as a 3D paper map on a
// table, with a gold pin on home base in West Seattle.
import {
  THREE, C, Stage, hasWebGL, markNoWebGL, motionOK, clamp, lerp, ease, damp,
  M, rbox, mesh, loadTex, contactShadow,
} from './kit.js?v=8185848c';

const wrap = document.querySelector('[data-stage="map"]');
const canvas = wrap && wrap.querySelector('canvas');
if (canvas) {
  if (!hasWebGL()) markNoWebGL();
  else { try { init(); } catch (err) { console.error(err); markNoWebGL(); } }
}

function init() {
  const motion = motionOK();
  const stage = new Stage(canvas, { fov: 30, exposure: 1.0, envIntensity: 0.4 });
  const { scene, camera, renderer } = stage;
  window.__dr = { stage };
  const hi = stage.tier === 'high';

  // map: 1100 x 1650 px image -> 4 x 6 world units, lying on the table
  const MW = 4, MH = 6;
  const tex = loadTex('https://duetright.github.io/3d-site/r/20261212-2/assets/img/wc-map-wseattle.jpg?v=2b98d9f7', () => stage.invalidate());
  const paper = new THREE.Group();
  const top = mesh(new THREE.PlaneGeometry(MW, MH, 1, 1), M(0xffffff, { r: 0.92, map: tex }), 0, 0.031, 0, false, true);
  top.rotation.x = -Math.PI / 2;
  paper.add(top);
  paper.add(mesh(new THREE.BoxGeometry(MW, 0.03, MH), M(0xf1e6cf, { r: 0.95 }), 0, 0.015, 0, true, true));
  const sh = contactShadow(MW * 1.5, MH * 1.3, 0.45); sh.position.y = -0.005; paper.add(sh);
  scene.add(paper);

  // image px -> world (x right, z down the image)
  const toWorld = (px, py) => new THREE.Vector3((px / 1100 - 0.5) * MW, 0.031, (py / 1650 - 0.5) * MH);
  const home = toWorld(395, 1095);

  // pin
  const pin = new THREE.Group();
  const gold = M(C.gold, { r: 0.3, m: 0.5 });
  const head = mesh(new THREE.SphereGeometry(0.13, 32, 20), gold, 0, 0.62, 0);
  pin.add(head);
  const cone = mesh(new THREE.ConeGeometry(0.11, 0.5, 32), gold, 0, 0.36, 0); cone.rotation.x = Math.PI; pin.add(cone);
  const dot = mesh(new THREE.SphereGeometry(0.05, 20, 14), M(0xfffdfa, { r: 0.4 }), 0, 0.66, 0.1); pin.add(dot);
  pin.position.copy(home);
  scene.add(pin);
  const ringMat = new THREE.MeshBasicMaterial({ color: C.teal, transparent: true, opacity: 0.6, depthWrite: false });
  const rings = [0, 1].map(() => {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.2, 48), ringMat.clone());
    r.rotation.x = -Math.PI / 2; r.position.copy(home); r.position.y += 0.004;
    scene.add(r); return r;
  });
  const pinShadow = contactShadow(0.5, 0.5, 0.5); pinShadow.position.copy(home); pinShadow.position.y += 0.003; scene.add(pinShadow);

  // a few 3D firs standing on West Seattle's green belts
  const firM = M(0x5f7f6c, { r: 0.9, flat: true }), trunkM = M(0x7a5c44, { r: 0.9 });
  [[300, 1180], [250, 1300], [460, 1250], [330, 1420], [210, 1110], [470, 1410], [380, 1300]].forEach(([x, y], i) => {
    const p = toWorld(x, y);
    const f = new THREE.Group();
    f.add(mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.08, 6), trunkM, 0, 0.04, 0));
    f.add(mesh(new THREE.ConeGeometry(0.08, 0.16, 7), firM, 0, 0.14, 0));
    f.add(mesh(new THREE.ConeGeometry(0.06, 0.13, 7), firM, 0, 0.22, 0));
    f.position.copy(p); f.scale.setScalar(0.55 + (i % 3) * 0.12);
    scene.add(f);
  });

  scene.add(new THREE.HemisphereLight(0xfff8ee, 0xd8cebe, 0.7));
  const key = new THREE.DirectionalLight(0xfff0dc, 2.4);
  key.position.set(3, 6, 2); key.target.position.copy(home);
  scene.add(key, key.target);
  if (renderer.shadowMap.enabled) {
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 20 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  }

  // camera: settles in from a high overview of the city to West Seattle
  let px = 0, py = 0, sx = 0, sy = 0;
  if (motion && window.matchMedia('(pointer: fine)').matches) {
    wrap.addEventListener('pointermove', (e) => {
      const r = wrap.getBoundingClientRect();
      px = ((e.clientX - r.left) / r.width - 0.5) * 2; py = ((e.clientY - r.top) / r.height - 0.5) * 2;
      stage.invalidate();
    });
    wrap.addEventListener('pointerleave', () => { px = 0; py = 0; stage.invalidate(); });
  }
  let intro = motion ? 0 : 1;
  const look = new THREE.Vector3();
  stage.onFrame((dt, time) => {
    let busy = false;
    if (intro < 1) { intro = Math.min(1, intro + dt / 2.6); busy = true; }
    const e = ease.inOut(intro);
    sx = damp(sx, px, 3, dt); sy = damp(sy, py, 3, dt);
    if (Math.abs(sx - px) > 0.002 || Math.abs(sy - py) > 0.002) busy = true;
    const aspect = stage.width / stage.height;
    const fit = clamp(Math.pow(1.1 / aspect, 0.7), 0.9, 1.8);
    look.set(lerp(0, home.x + 0.35, e), 0, lerp(0, home.z - 0.2, e));
    const dist = lerp(11, 6.6, e) * fit;
    const az = THREE.MathUtils.degToRad(lerp(0, 16, e) + sx * 6 + (motion && hi ? Math.sin(time * 0.25) * 2 : 0));
    const el = THREE.MathUtils.degToRad(lerp(80, 50, e) - sy * 4);
    camera.position.set(look.x + Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, look.z + Math.cos(az) * Math.cos(el) * dist);
    camera.lookAt(look);
    // pin bob + ripples
    const bob = motion ? Math.sin(time * 2.2) * 0.05 : 0;
    pin.position.y = home.y + 0.02 + bob + (1 - e) * 1.2;
    pin.rotation.y = motion ? time * 0.6 : 0;
    rings.forEach((r, i) => {
      const k = motion ? ((time * 0.5 + i * 0.5) % 1) : 0.4;
      r.scale.setScalar(1 + k * 3.2);
      r.material.opacity = (1 - k) * 0.55 * e;
    });
    return busy || (motion && stage.tier !== 'low');
  });
  stage.invalidate();
}
