// process-icons.js: the 12 process-step icons (house, clipboard, quote, swatches, permit,
// boxes, calendar, phone, change order, key, 30/90, shield). Copied from the v1 forest-road
// scene (scene-process.js, left untouched so v1 keeps working) for the v2 California Ave drive.
import { THREE, C, M, rbox, mesh, canvasTex, loadTex } from './kit.js?v=8185848c';
import * as P from './bath-parts.js?v=df4427e5';

export function makeIcons(onTexture) {
  const MAT = P.MAT;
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
  return [
    () => { // 01 in-home consultation: a little house
      const g = new THREE.Group();
      g.add(mesh(rbox(0.5, 0.34, 0.4, 0.02), M(0xe9e1d2, { r: 0.8 }), 0, 0.17, 0));
      const roofShape = new THREE.Shape(); roofShape.moveTo(-0.3, 0); roofShape.lineTo(0, 0.22); roofShape.lineTo(0.3, 0); roofShape.closePath();
      g.add(mesh(new THREE.ExtrudeGeometry(roofShape, { depth: 0.46, bevelEnabled: false }), M(0x4f6f62, { r: 0.8 }), 0, 0.34, -0.23));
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
      g.add(mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 28), M(0x2c9a63, { r: 0.6 }), -0.05, 0.12, 0.014, false, false));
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
          c.fillStyle = r === 2 && k === 3 ? '#D4A853' : '#ece6da';
          c.fillRect(22 + k * 38, 74 + r * 44, 30, 34);
        }
      });
      g.add(mesh(rbox(0.42, 0.42, 0.03, 0.02), M(0xffffff, { r: 0.6, map: tex }), 0, 0.21, 0));
      for (const x of [-0.1, 0.1]) g.add(mesh(new THREE.TorusGeometry(0.02, 0.006, 8, 16), MAT.chrome, x, 0.42, 0));
      return g;
    },
    () => { // 08 daily updates with photos: a phone showing the job
      const g = new THREE.Group();
      const shot = loadTex('https://duetright.github.io/3d-site/r/20261211-1/assets/img/ba-ws-basement-after.jpg?v=7c35926d', onTexture);
      g.add(mesh(rbox(0.24, 0.46, 0.025, 0.03), ink, 0, 0.23, 0));
      g.add(mesh(new THREE.PlaneGeometry(0.2, 0.38), new THREE.MeshBasicMaterial({ map: shot, toneMapped: false }), 0, 0.235, 0.014, false, false));
      g.add(mesh(rbox(0.16, 0.07, 0.02, 0.03), teal, 0.17, 0.42, 0.04));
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
      g.add(mesh(new THREE.TorusGeometry(0.09, 0.025, 12, 32), gold, 0, 0.36, 0));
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
}
