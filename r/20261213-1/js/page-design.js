// js/page-design.js: the Design page's 3D (DESIGN-R3 3). Loaded only by DR.scene; js/ui-design.js owns the HTML
// state and dispatches dr:beat. The model: a design table outdoors by the water, a sheet of paper on it, the
// tools, and a quarter-size model of one small bathroom built from the shower kit. Ink while it is a design,
// paint when it is built. Beats: table, scan, model[-90..], compare[-pony], valve[-on][-pony], plans, built.
import { THREE, ease, motionOK, canvasTex } from './kit.js?v=5ce0975c';
import { NprStage, CameraRig, bootNpr, lookAround } from './npr-stage.js?v=a181e268';
import { wash, surface, SURFACE, glass, decal, glowDecal, setWash, seedWash, U, hexV3 } from './npr.js?v=3e922e6c';
import { pnwWorld, mergeParts, T } from './world.js?v=5619d29e';
import { addShowerCraft, floatingVanity, trackCraft } from './craft-props.js?v=0eb14605';

const kitMod = await import('./shower-kit.js?v=f1312d0d').catch((e) => (console.warn('[dr] shower-kit missing', e), null));
const miniMod = await import('./minis.js?v=9cb48a83').catch((e) => (console.warn('[dr] minis missing', e), null));

const section = document.querySelector('[data-v2-story]');
const stageEl = section.querySelector('.stage');
const canvas = stageEl.querySelector('canvas');
const Q = new URLSearchParams(location.search);
const rad = (d) => (d * Math.PI) / 180;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const S = 0.28;                 // the room model's scale (about a quarter of life size)
const BIG = 0.36, SMALL = 0.25; // the two compare showers: chosen, other
const DESIGN = 0.1;             // the wash of a model while it is a design: white with ink lines (0.42 read as stains)
const TABLE_AT = [0.7, -0.8, -0.35];
// decision 7: the study models on the table: scale, turn, footprint centre. The pipes are a few mm at table scale, so
// that study is a little bigger and turned with its pipe wall (z -2.5 in the file) toward the camera
const STUDY = { framing: { s: 0.2, ry: 0 }, pipes: { s: 0.24, ry: Math.PI }, cx: 1.66, cz: -1.22 };   // the figure at the table: x, z, turn (placed so he is whole in the first screen)
// the four turn stops (model, model-90, -180, -270 keep their names): stop 1 looks into the shower's open front at
// 30 deg (at 90 the camera saw only the backs of its walls); stops 2 and 3 stay on the side that shows the shower
// (r3 fix 5: 180 showed blank wall backs): 300 the toilet side, 330 between the door and the toilet
const TURN = [0, 30, 300, 330];

// a box from its extents, as a mergeParts part
const bx = (x0, x1, y0, y1, z0, z1, color = 0xffffff, id) => ({ geo: new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), matrix: T((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), color, id });
const cyl = (rt, rb, h, x, y, z, color, id, seg = 20, rot = [0, 0, 0]) => ({ geo: new THREE.CylinderGeometry(rt, rb, h, seg), matrix: T(x, y, z, rot[0], rot[1], rot[2]), color, id });
const msh = (geo, mat, name, cast = true) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; return m; };
const merged = (parts, mat, name, cast) => msh(mergeParts(parts.map((p, i) => ({ ...p, id: p.id ?? i + 1 }))), mat, name, cast);
const VC = (o = {}) => wash(0xffffff, { vertexColors: true, partId: true, mottle: 0.6, scale: 1.4, gaps: 0.35, ...o });

// ---------------------------------------------------------------------------------------------------------
// Drawings on the sheet: plain ink on transparent canvas, no words (the words are HTML beside the stage)
// ---------------------------------------------------------------------------------------------------------
const INK = '#2c2b2e', TEAL = '#037887';
function sheetTex(draw, w = 512, h = 352) {
  return canvasTex(w, h, (g) => {
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = INK; g.fillStyle = INK;
    g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12);            // the drawing's border
    g.lineWidth = 1.5; g.strokeRect(w - 120, h - 40, 108, 28);      // a title block, left blank
    draw(g, w, h);
  });
}
const line = (g, pts, wd = 2, col = INK) => { g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const rect = (g, x, y, w, h, wd = 2, fill) => { if (fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); } g.strokeStyle = INK; g.lineWidth = wd; g.strokeRect(x, y, w, h); };
// plan of the room in life metres: x 0..2.4 along the back wall, z 0..1.7 toward the door; 150 px per metre
function planTex(old) {
  return sheetTex((g) => {
    const X = (m) => 70 + m * 150, Z = (m) => 50 + m * 150;
    g.lineWidth = 9; g.strokeStyle = INK;
    g.beginPath(); g.moveTo(X(1.15), Z(1.7)); g.lineTo(X(0), Z(1.7)); g.lineTo(X(0), Z(0)); g.lineTo(X(2.4), Z(0)); g.lineTo(X(2.4), Z(1.7)); g.lineTo(X(1.95), Z(1.7)); g.stroke();
    line(g, [[X(1.95), Z(1.7)], [X(1.95) - 70, Z(1.7) - 70]], 2); g.beginPath(); g.arc(X(1.95), Z(1.7), 99, Math.PI * 1.0, Math.PI * 1.25); g.stroke();
    if (old) {
      rect(g, X(0), Z(0), 1.524 * 150, 0.76 * 150, 3);
      g.beginPath(); g.roundRect(X(0.12), Z(0.1), 1.3 * 150, 0.56 * 150, 30); g.stroke();
      rect(g, X(1.7), Z(0), 0.66 * 150, 0.5 * 150, 3); g.beginPath(); g.ellipse(X(2.03), Z(0.24), 34, 22, 0, 0, 7); g.stroke();
    } else {
      line(g, [[X(1.524), Z(0)], [X(1.524), Z(0.813)]], 7);
      line(g, [[X(0), Z(0.813)], [X(0.7), Z(0.813)]], 3, TEAL);
      line(g, [[X(0), Z(0.813) + 3], [X(1.524), Z(0.813) + 3]], 1.5);
      g.beginPath(); g.arc(X(1.43), Z(0.56), 12, 0, 7); g.fillStyle = '#D4A853'; g.fill(); g.stroke();
      rect(g, X(1.7), Z(0), 0.66 * 150, 0.48 * 150, 3); g.beginPath(); g.ellipse(X(2.03), Z(0.22), 30, 20, 0, 0, 7); g.stroke();
    }
    rect(g, X(2.4) - 0.2 * 150, Z(1.02), 0.2 * 150, 0.42 * 150, 3); g.beginPath(); g.ellipse(X(2.4) - 0.42 * 150, Z(1.23), 32, 24, 0, 0, 7); g.stroke();
    for (const [a, b] of [[0, 2.4]]) { line(g, [[X(a), 26], [X(b), 26]], 1.5); line(g, [[X(a), 18], [X(a), 34]], 1.5); line(g, [[X(b), 18], [X(b), 34]], 1.5); }
  });
}
function elevationTex() {            // the shower divider: full glass beside a half wall with glass on top
  return sheetTex((g) => {
    const base = 300, k = 120;
    line(g, [[30, base], [480, base]], 3);
    for (const [x0, pony] of [[70, false], [290, true]]) {
      if (pony) { rect(g, x0, base - 1.207 * k, 0.812 * k * 1.4, 1.207 * k, 3, '#d6cdbd'); rect(g, x0 - 4, base - 1.234 * k, 0.812 * k * 1.4 + 8, 0.03 * k + 3, 2, '#8a6a4a'); rect(g, x0 + 10, base - 1.981 * k, 0.607 * k * 1.4, (1.981 - 1.234) * k, 2, 'rgba(159,196,192,.45)'); }
      else rect(g, x0, base - 1.95 * k, 0.7 * k * 1.6, 1.95 * k, 2, 'rgba(159,196,192,.45)');
      line(g, [[x0 - 16, base], [x0 - 16, base - (pony ? 1.207 : 1.95) * k]], 1.5);
      line(g, [[x0 - 22, base - (pony ? 1.207 : 1.95) * k], [x0 - 10, base - (pony ? 1.207 : 1.95) * k]], 1.5);
    }
  });
}
function framingTex() {              // studs, the joists under the floor, hot and cold lines to the valve wall
  return sheetTex((g) => {
    line(g, [[30, 70], [480, 70]], 3); line(g, [[30, 250], [480, 250]], 3);
    for (let x = 40; x <= 470; x += 48) line(g, [[x, 70], [x, 250]], 4);
    for (let x = 40; x <= 470; x += 64) rect(g, x - 6, 262, 12, 52, 2, '#e3c896');
    line(g, [[40, 200], [420, 200], [420, 150]], 4, '#c44a3c'); line(g, [[40, 214], [436, 214], [436, 150]], 4, '#3a6fb0');
    g.beginPath(); g.arc(428, 142, 14, 0, 7); g.fillStyle = '#c49c4a'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
    line(g, [[428, 128], [428, 90], [70, 90], [70, 110]], 3, '#b87333');
  });
}
function detailTex() {               // wall board, membrane band, sloped tray, tile: a section through the corner
  return sheetTex((g) => {
    rect(g, 90, 40, 36, 250, 2, '#b5b2a8');
    rect(g, 126, 40, 8, 250, 1.5, '#ee8b45');
    rect(g, 134, 40, 14, 230, 1.5, '#f3efe6');
    g.fillStyle = '#d9bf8c'; g.beginPath(); g.moveTo(90, 290); g.lineTo(470, 290); g.lineTo(470, 330); g.lineTo(90, 330); g.fill(); rect(g, 90, 290, 380, 40, 2);
    g.fillStyle = '#c9bcae'; g.beginPath(); g.moveTo(134, 290); g.lineTo(470, 290); g.lineTo(470, 276); g.lineTo(134, 262); g.closePath(); g.fill(); g.stroke();
    line(g, [[126, 262], [470, 276]], 5, '#ee8b45');
    line(g, [[148, 254], [470, 268]], 6, '#f3efe6'); line(g, [[148, 248], [470, 262]], 1.5);
    rect(g, 110, 236, 50, 34, 2.5);
  });
}

// ---------------------------------------------------------------------------------------------------------
bootNpr(canvas, async () => {
  const stage = new NprStage(canvas, { near: 0.05, far: 200 });
  trackCraft(stage);
  const motion = () => motionOK() && stage.tier !== 'low';
  const standins = [];

  // the world: one opaque layer of the Water Taxi painting (Seacrest, the skyline); firs at the sides
  const TAXI = [{ name: 'taxi', art: 'wc-water-taxi.jpg', depth: 120, gain: 0.13, slip: 0.25, zoom: 0.3, full: true,
    key: false, feather: [0.02, 0.03, 0.02, 0.12], grow: 1.2, order: -50, groundV: 0.9, mistV: [0.8, 0.72] }];
  const firs = [[-3.2, -2.6, 6.2], [-4.6, -0.6, 5.0], [3.6, -3.2, 6.8], [4.8, -1.0, 5.4], [-1.2, -4.6, 7.4]].map(([x, z, h]) => ({ x, z, h }));
  const world = pnwWorld(stage, { layers: TAXI, frame: { horizonV: 0.513, focusU: 0.58 }, plants: false,
    footprint: { x: 0.2, z: 0, rx: 1.7, rz: 1.1 }, ground: { color: 0x98a174 }, tufts: { count: 70, ring: 26, radius: 8 }, firs });
  world.ready.then(() => stageEl.classList.add('is-live'));
  // a bright morning by the water: light from the front left, a cool sky
  stage.setSun({ dir: [-0.4, 0.82, 0.42], radius: 2.6, center: [0.3, 0.6, 0] });
  U.uSkyTint.value.set(0.93, 0.97, 1.0);
  U.uHazeColor.value.copy(hexV3(0x7fa3a6));

  // ---------------- the table, the sheet, the tools ----------------
  const top = new THREE.Group(); top.name = 'table-top'; top.position.set(0, 0.76, 0); top.rotation.x = 0.05;
  const legs = merged([[-0.92, -0.47], [0.92, -0.47], [-0.92, 0.47], [0.92, 0.47]].map(([x, z]) => bx(x - 0.035, x + 0.035, 0, 0.74, z - 0.035, z + 0.035)), surface('oak'), 'table-legs');
  stage.scene.add(legs, top);
  const oakTop = surface('oak', { hatch: { ...SURFACE.oak.hatch, axis: [0, 0, 1], perUnit: 16 } });
  top.add(merged([bx(-1.0, 1.0, -0.05, 0, -0.55, 0.55), bx(-1.0, 1.0, -0.1, -0.05, -0.5, -0.47), bx(-1.0, 1.0, -0.1, -0.05, 0.47, 0.5)], oakTop, 'table'));
  const SH = { x0: -0.78, x1: 0.56, z0: -0.39, z1: 0.48 };
  const sheet = merged([bx(SH.x0, SH.x1, 0, 0.004, SH.z0, SH.z1)], wash(0xfbf8f1, { mottle: 0.25, scale: 0.6, gaps: 0.1, settle: 0, cast: 1 }), 'sheet');
  top.add(sheet);
  const tools = merged([
    // scale ruler (three-sided) and pencil on the front of the sheet
    { ...cyl(0.016, 0.016, 0.34, 0.18, 0.016, 0.43, 0xf0ead8, 1, 3, [0, 0, Math.PI / 2]) },
    { ...cyl(0.006, 0.006, 0.17, -0.12, 0.01, 0.42, 0xFFBB2F, 2, 6, [0.35, 0, Math.PI / 2]) },
    { ...cyl(0.0, 0.006, 0.02, -0.2, 0.01, 0.392, 0x3d3a38, 3, 6, [0.35, 0, -Math.PI / 2]) },
    // sample chips: tile (white, teal, sage) and microcement (warm grey, sand) fanned at the right
    bx(0.66, 0.74, 0.004, 0.012, -0.34, -0.26, 0xf3efe6, 4), bx(0.7, 0.78, 0.012, 0.02, -0.31, -0.23, 0x2f6d72, 5),
    bx(0.75, 0.83, 0.004, 0.012, -0.28, -0.2, 0x9fb59a, 6), bx(0.66, 0.76, 0.004, 0.011, -0.16, -0.08, 0xd8cab4, 7),
    bx(0.79, 0.89, 0.004, 0.011, -0.15, -0.07, 0xb9ad96, 8),
    // the tablet: frame and screen
    bx(0.62, 0.9, 0, 0.012, 0.02, 0.22, 0x34363a, 9),
  ], VC(), 'tools');
  top.add(tools);
  const rolls = merged([cyl(0.034, 0.034, 0.7, -0.45, 0.034, -0.48, 0xf4efe2, 1, 18, [0, 0, Math.PI / 2]), cyl(0.028, 0.028, 0.56, -0.82, 0.028, -0.3, 0xeee6d3, 2, 18, [0.9, 0, Math.PI / 2])], wash(0xffffff, { vertexColors: true, partId: true, mottle: 0.4, scale: 3 }), 'rolls');
  top.add(rolls);
  const screen = decal(canvasTex(256, 180, (g) => {
    g.fillStyle = '#1f3b3e'; g.fillRect(0, 0, 256, 180); g.strokeStyle = '#9fd2d6'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(50, 120); g.lineTo(128, 150); g.lineTo(206, 120); g.lineTo(206, 60); g.lineTo(128, 30); g.lineTo(50, 60); g.closePath(); g.stroke();
    g.beginPath(); g.moveTo(50, 60); g.lineTo(128, 90); g.lineTo(206, 60); g.moveTo(128, 90); g.lineTo(128, 150); g.stroke();
  }), 0.26, 0.18, { alpha: false });
  screen.rotation.x = -Math.PI / 2; screen.position.set(0.76, 0.0125, 0.12); top.add(screen);
  const statics = [legs, top.children.find((c) => c.name === 'table'), sheet, tools, rolls, screen];

  // the old room's plan, in ink on the sheet, where the model will stand (the hero)
  const RC = { x: -0.11, z: 0.04 };                       // the room's centre on the sheet (top-local)
  const oldPlan = decal(planTex(true), 0.86, 0.59); oldPlan.rotation.x = -Math.PI / 2; oldPlan.position.set(RC.x, 0.0045, RC.z); top.add(oldPlan);
  // the four drawings of the plans beat, laid out on the sheet
  const plans = new THREE.Group(); plans.name = 'plans'; top.add(plans);
  [[planTex(false), -0.42, -0.15], [elevationTex(), 0.12, -0.15], [framingTex(), -0.42, 0.24], [detailTex(), 0.12, 0.24]].forEach(([tx, x, z]) => {
    const d = decal(tx, 0.5, 0.344); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.005, z); plans.add(d);
  });

  // ---------------- decision 7 (2026-11-29): the live Design page's study models (Nov 15) on the table at "plans" ----------------
  // framing-study.glb and rough-in-study.glb, read by js/glb-lite.js; one merged mesh each in the files' own colours
  const studies = {};
  try {
    const { readGlb } = await import('./glb-lite.js?v=41b25dcc');
    const got = await Promise.all(['framing-study', 'rough-in-study'].map((n) => readGlb(new URL(`../assets/models/live-study/${n}.glb`, import.meta.url).href)));
    [['framing', got[0]], ['pipes', got[1]]].forEach(([key, g]) => {
      // the joists and studs are the setting of the pipe study, so they go pale and the pipes keep their colour
      const pale = (c) => { const a = new THREE.Color(c), b = new THREE.Color(0xf4efe6); return a.lerp(b, 0.62).getHex(); };
      const m = merged(g.parts.map((pt, i) => ({ geo: pt.geo, color: pt.material === 'Joists and studs' ? pale(pt.color) : pt.color, id: i + 1 })), VC({ mottle: 0.35, gaps: 0.2 }), `study-${key}-parts`);
      m.position.set(-STUDY.cx, 0, -STUDY.cz);          // life metres: x 0..3.4, z -2.5..0, floor at y 0 (the recess and waste below it)
      const g2 = new THREE.Group(); g2.name = `study-${key}`; g2.add(m);
      const at = STUDY[key]; g2.scale.setScalar(at.s); g2.position.set(RC.x, 0.006 + 0.29 * at.s, RC.z); g2.rotation.y = at.ry;
      g2.visible = false; top.add(g2); studies[key] = g2;
    });
  } catch (e) { console.warn('[dr] study models', e); standins.push('study models'); }

  // ---------------- the room model (life metres inside `room`, scaled S) ----------------
  // kit frame: x along the back wall from the head end, z toward the door; the shower is the room's left end
  const LIFT = 0.004 + 0.06 * S;                          // the room's floor board stands on the sheet (no coplanar faces)
  const turn = new THREE.Group(); turn.name = 'turntable'; turn.position.set(RC.x, LIFT, RC.z); top.add(turn);
  const room = new THREE.Group(); room.scale.setScalar(S); room.position.set(-1.2 * S, 0, -0.85 * S); turn.add(room);
  const W = 1.524, D = 0.813;
  const M = {
    wall: wash(0xe9e4d8, { mottle: 0.7, gran: 0.6, scale: 0.3, streak: [1, 0.5], pool: 0.6, gaps: 0.4 }),
    cap: wash(0x34363a, { mottle: 0.5, scale: 2.0, pool: 0.3 }),
    floor: surface('floorTile', { hatch: { ...SURFACE.floorTile.hatch, perUnit: 1 / 0.305 } }),
    vinyl: surface('floorTile', { color: 0xd8c9a8, hatch: { axis: [1, 0, 0], axis2: [0, 0, 1], perUnit: 1 / 0.3, alpha: 0.18, width: 0.7, wobble: 0.02 } }),
    lamp: surface('lamp'),
    mat: surface('teal'),
  };
  // shell: floor with the shower footprint left open, the back wall past the shower, a low wall on the right
  const shell = new THREE.Group(); shell.name = 'shell'; room.add(shell);
  shell.add(merged([bx(-0.11, 2.51, -0.06, 0, D, 1.78), bx(W, 2.51, -0.06, 0, -0.11, D)], M.floor, 'floor'));
  shell.add(merged([bx(W + 0.11, 2.51, 0, 2.2, -0.11, 0), bx(2.4, 2.51, 0, 0.95, 0, 1.78)], M.wall, 'walls'));
  shell.add(merged([bx(W + 0.11, 2.51, 2.2, 2.23, -0.11, 0), bx(2.4, 2.51, 0.95, 0.98, 0, 1.78)], M.cap, 'caps'));
  // the room as it is: an old tub, an oak vanity with a yellowed top, an almond toilet, a beige floor
  const old = new THREE.Group(); old.name = 'old-room'; room.add(old);
  let oldK = null;
  try { const g = kitMod.makeShower({ type: 'tub', era: 'old', footprint: 'alcove', cut: 'head', apron: false }); oldK = g.userData.kit; old.add(g); }
  catch (e) { console.warn('[dr] old tub stand-in', e); old.add(merged([bx(0, W, 0, 0.5, 0, D)], M.wall, 'tub-standin')); standins.push('old tub'); }
  old.add(merged([bx(-0.11, 2.4, 0, 0.012, D, 1.7), bx(W + 0.11, 2.4, 0, 0.012, 0, D)], M.vinyl, 'vinyl'));
  old.add(merged([
    bx(1.72, 2.36, 0, 0.8, 0, 0.52, 0xb8874f, 1), bx(1.7, 2.38, 0.8, 0.84, 0, 0.54, 0xe6d6a8, 2), bx(1.72, 2.36, 0.84, 0.94, 0, 0.03, 0xe6d6a8, 2),
    bx(1.8, 2.28, 1.1, 1.75, 0, 0.012, 0xc9d6d2, 3), bx(1.78, 2.3, 1.8, 1.87, 0, 0.06, 0xc5cfd1, 4),
    bx(2.18, 2.4, 0.6, 0.98, 1.06, 1.42, 0xe6dac2, 5), cyl(0.15, 0.13, 0.4, 1.98, 0.2, 1.24, 0xe6dac2, 6), cyl(0.2, 0.2, 0.04, 1.96, 0.42, 1.24, 0xd9c6a4, 7),
  ], VC(), 'old-furniture'));
  // the new design: floating vanity, mirror, bar light, toilet, a teal mat at the shower's entry
  const newF = new THREE.Group(); newF.name = 'new-furniture'; room.add(newF);
  const vanity = floatingVanity({ hardware: 'black' });
  vanity.position.x = 2.04;
  vanity.scale.x = 0.75;
  newF.add(vanity);
  newF.add(merged([
    bx(1.82, 2.26, 1.15, 1.82, 0, 0.015, 0x3d3a38, 5), bx(1.84, 2.24, 1.17, 1.8, 0.015, 0.03, 0xc9d6d2, 6),
    bx(2.22, 2.4, 0.3, 0.75, 1.02, 1.42, 0xf6f4ee, 7), cyl(0.17, 0.16, 0.4, 1.98, 0.2, 1.22, 0xf6f4ee, 8), cyl(0.185, 0.185, 0.03, 1.97, 0.415, 1.22, 0xf6f4ee, 9),
  ], VC(), 'new-furniture'));
  newF.add(merged([bx(1.85, 2.21, 1.9, 1.96, 0.02, 0.08)], M.lamp, 'bar-light'));
  newF.add(merged([bx(0.92, 1.6, 0, 0.012, D + 0.1, D + 0.52)], M.mat, 'mat'));
  const glow = glowDecal(0xf2c476, 0.75, 1); glow.position.set(2.03, 1.55, 0.012); room.add(glow);

  // the scan: a band of light and the measured points it leaves (one instanced draw call)
  const ptsAt = [];
  for (let x = 0.1; x < 2.4; x += 0.2) for (let y = 0.15; y < 2.2; y += 0.25) ptsAt.push([x, y, 0.015]);
  for (let x = 0.1; x < 2.4; x += 0.2) for (let z = 0.1; z < 1.7; z += 0.2) ptsAt.push([x, x < W && z < D ? 0.5 : 0.02, z]);
  for (let z = 0.1; z < 1.7; z += 0.2) for (let y = 0.15; y < 0.95; y += 0.25) ptsAt.push([2.385, y, z]);
  for (let z = 0.1; z < D; z += 0.2) for (let y = 0.6; y < 2.2; y += 0.25) ptsAt.push([0.015, y, z]);
  ptsAt.sort((a, b) => a[0] - b[0]);
  const pts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), wash(0x037887, { id: 91, mottle: 0.2, ink: 0.3, cast: 0 }), ptsAt.length);
  const mtx = new THREE.Matrix4();
  ptsAt.forEach((p, i) => pts.setMatrixAt(i, mtx.makeTranslation(p[0], p[1], p[2])));
  pts.castShadow = false; pts.name = 'points'; room.add(pts);
  const band = msh(new THREE.PlaneGeometry(1.95, 2.45), glass({ color: 0xD4A853, opacity: 0.38, sheen: 0, side: THREE.DoubleSide }), 'scan-band', false);
  band.rotation.y = Math.PI / 2; band.position.set(0, 1.22, 0.88); band.visible = false; room.add(band);

  // ---------------- the two showers (kit frame), each in a wrapper with its scale figure and its water ----------------
  const card = wash(0xfbfaf6, { mottle: 0.2, scale: 2, gaps: 0.1, cast: 0.6 });
  function figure() {        // a white card figure, no face; the arm lifts to the valve
    const f = new THREE.Group(); f.name = 'scale-figure';
    f.add(merged([bx(-0.13, -0.02, 0, 0.82, -0.015, 0.015), bx(0.02, 0.13, 0, 0.82, -0.015, 0.015), bx(-0.17, 0.17, 0.8, 1.42, -0.015, 0.015),
      cyl(0.11, 0.11, 0.03, 0, 1.56, 0, 0xffffff, 9, 24, [0, Math.PI / 2, 0]), bx(0.17, 0.24, 0.85, 1.4, -0.015, 0.015)], card, 'card'));
    const arm = new THREE.Group(); arm.position.set(-0.2, 1.38, 0); f.add(arm);
    arm.add(merged([bx(-0.035, 0.035, -0.6, 0, -0.015, 0.015)], card, 'arm'));
    f.userData.arm = arm;
    return f;
  }
  function water(k) {        // bold, page-made water at the head end: a falling sheet, streaks, a wet patch in strong teal
    const g = new THREE.Group(); g.name = 'water';
    const h = k.anchors.head, c = k.anchors.sprayCentre;
    const cone = msh(new THREE.CylinderGeometry(0.1, 0.4, h.y - 0.05, 28, 1, true),
      wash(0x3d9fb8, { transparent: true, opacity: 0.68, mottle: 1.1, scale: 2.5, streak: [5, 0.25], drip: [4, 0.3], depthWrite: false, side: THREE.DoubleSide, cast: 0, ink: 0 }), 'spray-sheet', false);
    cone.position.set(c.x, (h.y - 0.05) / 2, c.z); g.add(cone);
    const st = [];
    for (let i = 0; i < 28; i++) { const a = i * 2.4, r = 0.06 + ((i * 37) % 23) / 23 * 0.28, y = 0.15 + ((i * 53) % 17) / 17 * (h.y - 0.6); st.push(bx(c.x + Math.cos(a) * r - 0.014, c.x + Math.cos(a) * r + 0.014, y, y + 0.32, c.z + Math.sin(a) * r - 0.014, c.z + Math.sin(a) * r + 0.014, 0x1f86a3, 1)); }
    g.add(merged(st, wash(0xffffff, { vertexColors: true, partId: true, id: 92, mottle: 0.4, ink: 0.5, cast: 0 }), 'spray-streaks', false));
    const floorY = 0.045;
    const patch = msh(new THREE.CylinderGeometry(0.43, 0.43, 0.008, 36), wash(0x16708a, { mottle: 0.9, scale: 2.2, gaps: 0.25, settle: 0, ink: 0.25, cast: 0 }), 'wet-patch', false);
    patch.position.set(c.x, floorY, c.z); patch.rotation.z = 0.02; g.add(patch);
    g.visible = false;
    return g;
  }
  const showers = {};
  for (const enc of ['glass', 'pony']) {
    const wrap = new THREE.Group(); wrap.name = `wrap-${enc}`; top.add(wrap);
    let kit = null, g;
    try { g = kitMod.makeShower({ footprint: 'alcove', finish: 'microcement', drain: 'linear', threshold: 'curb', enclosure: enc, head: 'wallArm', cut: 'head', apron: false }); kit = g.userData.kit; } /* TODO(WAIT M14): stays 'curb' until the curbless call is made */
    catch (e) { console.warn('[dr] shower stand-in', e); g = new THREE.Group(); g.add(merged([bx(0, W, 0, 2.2, 0, D)], M.wall, 'shower-standin')); standins.push(`shower ${enc}`); }
    wrap.add(g);
    const fig = figure(), wat = kit ? water(kit) : new THREE.Group();
    const stand = kit ? kit.anchors.stand : new THREE.Vector3(W + 0.12, 0, D + 0.3);
    fig.position.set(stand.x, 0, stand.z); fig.rotation.y = -0.55;
    // a floor board under each shower on the sheet, the footprint left open for the pan; hidden while it stands in the room
    const base = merged([bx(-0.11, W + 0.5, -0.06, 0, D, D + 0.62), bx(W, W + 0.5, -0.06, 0, -0.11, D), bx(-0.11, W, -0.06, -0.035, -0.11, D)], M.floor, 'base');
    wrap.add(fig, wat, base); wrap.userData.base = base;
    if (kit) { addShowerCraft(kit); kit.stage = stage; }
    showers[enc] = { enc, wrap, kit, g, fig, wat };
  }
  // the half wall a clear step darker than the tile, with a strong drawn edge (DESIGN-R3 3)
  const PK = showers.pony.kit;
  if (PK && PK.parts.pony && kitMod.FINISH) {
    const from = kitMod.FINISH.ponyMicro(), pm = wash(0xa98f6c, { mottle: 0.5, scale: 1.2, gaps: 0.2, edge: [2.4, 1, 0.6] });
    PK.parts.pony.traverse((o) => { if (o.isMesh && o.material === from) o.material = pm; });
  }
  // kit animations on the stage loop; the spray's idle stops 6 s after the last input (DESIGN-SPEC 2.3)
  let sprayIdleUntil = 0, clock = 0;
  for (const s of Object.values(showers)) if (s.kit) stage.onFrame((dt, time) => s.kit.update(clock < sprayIdleUntil ? dt : 0, time, stage.camera) && clock < sprayIdleUntil);

  // ---------------- people: Stan at the table with the tablet (Angelo's decision 5, 2026-11-29); Angelo and the crew join at "built" ----------------
  // ?table=none shows the empty table (the earlier default), ?table=angelo puts Angelo there instead. Whoever stands at the
  // table is not repeated in the "built" group: the one who scans and draws is the one who is there when it is built.
  const people = new THREE.Group(); people.name = 'people'; stage.scene.add(people);
  const crowd = [];
  let tableFig = null;
  if (miniMod) {
    const pick = Q.get('table');
    const atTable = pick === 'none' ? null : pick === 'angelo' ? 'angelo' : 'stan';
    // with Stan at the table, Angelo takes the free place at the right end (he would stand right behind Stan otherwise)
    const angeloAt = atTable === 'stan' ? [1.25, -0.95, -0.55] : [0.62, -1.12, -0.25];
    const at = [['angelo', ...angeloAt], ['stan', 1.25, -0.95, -0.55], ['crew', -0.95, -1.05, 0.35]].filter(([who]) => who !== atTable);
    for (const [who, x, z, ry] of at) { const m = miniMod.makeMini(who, { pose: 'stand', prop: null }); m.position.set(x, 0, z); m.rotation.y = ry; people.add(m); crowd.push(m); }
    if (atTable) {
      tableFig = miniMod.makeMini(atTable, { pose: 'hold-tablet' }); tableFig.name = 'table-figure';
      tableFig.position.set(TABLE_AT[0], 0, TABLE_AT[1]); tableFig.rotation.y = TABLE_AT[2]; stage.scene.add(tableFig); crowd.push(tableFig);
    }
    miniMod.addMinis(stage, crowd, { seconds: 5 });
  } else standins.push('minis');
  people.userData.base = people.position.clone();

  // ---------------- state of each beat ----------------
  // every moving thing is an entry: visible, wash, sink (scale y), and for the showers a pose (in the room, or on the sheet)
  const E = {};
  const reg = (name, o, kind) => { E[name] = { o, kind, cur: { v: o.visible, w: 1, sy: 1, x: 0 } }; };
  reg('oldPlan', oldPlan, 'fade'); reg('plans', plans, 'fade'); reg('shell', shell, 'sink'); reg('old', old, 'sink');
  reg('newF', newF, 'sink'); reg('pts', pts, 'fade'); reg('glow', glow, 'fade'); reg('people', people, 'walk');
  reg('glass', showers.glass.wrap, 'pose'); reg('pony', showers.pony.wrap, 'pose'); reg('turn', turn, 'spin'); E.turn.cur.r = 0;
  if (tableFig) reg('tableFig', tableFig, 'fade');   // at the table and at "built"; out of the close-ups, where he loomed half cut behind the model
  for (const k of Object.keys(studies)) reg(`study-${k}`, studies[k], 'fade');
  if (world.firs) reg('firs', world.firs, 'fade');   // the firs leave the desktop "built" view (pale under the veil)
  const roomOff = new THREE.Vector3(-1.2 * S, 0, -0.85 * S);
  const inRoom = (a) => ({ p: [RC.x + Math.cos(a) * roomOff.x + Math.sin(a) * roomOff.z, LIFT, RC.z - Math.sin(a) * roomOff.x + Math.cos(a) * roomOff.z], s: S, r: a });
  const onSheet = (enc, chosen) => {
    const s = chosen ? BIG : SMALL, cx = enc === 'glass' ? -0.47 : 0.21, z0 = chosen ? -0.02 : -0.3;
    return { p: [cx - (W / 2) * s, 0.004 + 0.06 * s, z0], s, r: 0 };
  };
  let ang = 0, turnIdx = 0;

  function target(name) {
    const [b] = name.split('-');
    const enc = name.includes('pony') ? 'pony' : 'glass', other = enc === 'glass' ? 'pony' : 'glass';
    const t = {}, off = { v: false };
    for (const k of Object.keys(E)) t[k] = off;
    t.oldPlan = b === 'table' || b === 'scan' ? { v: true, w: 1 } : off;
    t.turn = { v: true, r: ang };
    if (E.firs) t.firs = b === 'built' && !DR.phone() ? off : { v: true, w: 1 };
    if (E.tableFig) t.tableFig = b === 'table' || b === 'built' ? { v: true, w: 1 } : off;
    if (b === 'scan') { t.shell = { v: true, w: 0 }; t.old = { v: true, w: 0 }; t.pts = { v: true, w: 1 }; }
    if (b === 'model' || b === 'built') {
      const w = b === 'built' || name.includes('paint') ? 1 : DESIGN;   // a model turned from a painted shower stays painted
      t.shell = { v: true, w }; t.newF = { v: true, w };
      t[enc] = { v: true, w, pose: inRoom(ang) };
      if (b === 'built') { t.glow = { v: true, w: 1 }; t.people = { v: true, w: 1 }; }
    }
    if (b === 'compare') { t[enc] = { v: true, w: 1, pose: onSheet(enc, true) }; t[other] = { v: true, w: 0, pose: onSheet(other, false) }; }
    if (b === 'valve') t[enc] = { v: true, w: 1, pose: onSheet(enc, true) };
    if (b === 'plans') { t.plans = { v: true, w: 1 }; const sk = name.split('-')[1]; if (sk && E[`study-${sk}`]) t[`study-${sk}`] = { v: true, w: 1 }; }
    return { t, b, enc, water: b === 'valve' && name.includes('-on') };
  }

  // apply one entry's state (sink and walk are the ways in and out; poses are interpolated by the caller)
  const applyE = (e, s) => {
    const o = e.o;
    if (e.kind === 'spin') { o.rotation.y = s.r; e.cur = { ...s }; return; }
    o.visible = s.v;
    if (o === glow) o.userData.wash = s.w; else setWash(o, s.w);
    if (e.kind === 'sink') o.scale.set(1, Math.max(0.02, s.sy), 1);
    if (e.kind === 'walk') o.position.set(people.userData.base.x + s.x, 0, people.userData.base.z);
    if (e.kind === 'pose' && s.pose) { const P = s.pose; o.position.set(P.p[0], P.p[1], P.p[2]); o.scale.set(P.s, P.s * Math.max(0.03, s.sy), P.s); o.rotation.y = P.r; o.userData.base.visible = P.s !== S; }
    e.cur = { ...s };
  };
  const poseLerp = (A, B, k) => {
    if (A.room && B.room) return inRoom(lerp(A.r, B.r, k));
    return { p: A.p.map((v, i) => lerp(v, B.p[i], k)), s: lerp(A.s, B.s, k), r: lerp(A.r, B.r, k) };
  };
  const tagRoom = (P, a) => (P && P.r === a && P.s === S ? { ...P, room: true } : P);

  // ---------------- tweens on the stage loop ----------------
  let tweens = [], settle = null;
  const tw = (t0, dur, fn, curve = ease.inOut) => { tweens.push({ t0: clock + t0, dur, fn, curve }); };
  stage.onFrame((dt) => {
    clock += dt;
    if (!tweens.length) return false;
    tweens = tweens.filter((t) => { if (clock < t.t0) return true; const k = clamp01((clock - t.t0) / t.dur); t.fn(t.curve(k), k); return k < 1; });
    stage.shadowsDirty();
    if (!tweens.length && settle) { const s = settle; settle = null; s(); }
    return true;
  });
  const flush = () => { const list = tweens; tweens = []; for (const t of list) t.fn(1, 1); if (settle) { const s = settle; settle = null; s(); } };
  const run = () => new Promise((res) => { settle = res; if (!tweens.length) { settle = null; res(); } stage.invalidate(); });

  // ---------------- the water ----------------
  let wetEnc = null;
  const setWater = (enc, on, snap) => {
    for (const s of Object.values(showers)) {
      const want = on && s.enc === enc, k = s.kit;
      if (!k) continue;
      const was = wetEnc === s.enc;
      if (want === was && !snap) continue;
      const arm = s.fig.userData.arm;
      const set = (v) => { k.valveTurn(v); k.spray(v); s.wat.visible = v > 0.01; setWash(s.wat, v); s.wat.scale.set(1, 0.25 + 0.75 * v, 1); s.wat.position.y = 0; arm.rotation.z = -2.35 * Math.min(1, v * 1.6); };
      if (snap || !motion()) set(want ? 1 : 0);
      else if (want) tw(0, 1.1, (e) => set(e), ease.out);
      else tw(0, 0.5, (e) => set(1 - e));
    }
    wetEnc = on ? enc : null;
    sprayIdleUntil = on && motion() ? clock + 6 : 0;
  };

  // ---------------- show a beat ----------------
  let cur = null;
  function show(name, snap) {
    const [b] = name.split('-');
    const ti = b === 'model' ? ((+name.split('-')[1] || 0) / 90) : snap ? 0 : turnIdx;
    flush();
    // the turn: a quarter (or half) the short way round; a snapped beat lands on its own angle
    if (snap || cur === null) ang = rad(TURN[ti]);
    else if (ti !== turnIdx) {   // right turns go up, left turns go down, always the way the button says
      const d = (ti - turnIdx + 4) % 4, up = ((TURN[ti] - TURN[turnIdx]) % 360 + 360) % 360;
      ang += rad(d === 3 ? up - 360 : d === 2 && up > 180 ? up - 360 : up);
    }
    turnIdx = ti;
    const { t, enc, water: wet } = target(name);
    const animate = motion() && !snap && cur !== null;
    const prevB = cur ? cur.split('-')[0] : null;
    cur = name;
    const scanPlay = b === 'scan' && animate && prevB !== 'scan';
    for (const [k, e] of Object.entries(E)) {
      if (scanPlay && (k === 'shell' || k === 'old' || k === 'pts')) continue;
      const to = { sy: 1, x: 0, w: 1, r: 0, ...t[k] };
      if (to.pose) to.pose = tagRoom(to.pose, ang);
      const from = { ...e.cur };
      if (!to.v) Object.assign(to, { w: 0, sy: e.kind === 'walk' ? 1 : 0.02, x: e.kind === 'walk' ? 1.4 : 0, pose: to.pose || from.pose });
      if (!from.v) Object.assign(from, { w: 0, sy: e.kind === 'walk' ? 1 : 0.02, x: e.kind === 'walk' ? 1.4 : 0, pose: from.pose && from.v ? from.pose : to.pose });
      if (!animate) { applyE(e, { ...to, v: !!t[k].v }); continue; }
      if (!from.v && !to.v) continue;
      const order = { oldPlan: 0, old: 0.1, pts: 0, shell: 0.05, newF: 0.35, glass: 0.2, pony: 0.3, plans: 0.55, glow: 0.9, people: 0.7 }[k] || 0;
      const delay = (to.v ? order : order * 0.3) + (k === 'shell' && prevB === 'scan' && b === 'model' ? 0.5 : 0);
      e.o.visible = true;
      tw(delay, e.kind === 'walk' ? (to.v ? 1.3 : 0.45) : 0.9, (x) => {
        const s = { v: true, w: lerp(from.w, to.w, x), sy: lerp(from.sy, to.sy, x), x: lerp(from.x, to.x, x), r: lerp(from.r || 0, to.r, x) };
        if (from.pose && to.pose) s.pose = poseLerp(from.pose, to.pose, x);
        applyE(e, s);
        if (x >= 1) applyE(e, { ...to, v: !!t[k].v });
      });
    }
    // the scan: the old room stands pale, a band of light sweeps it and leaves points and ink lines
    band.visible = false;
    if (scanPlay) {
      for (const k of ['shell', 'old']) applyE(E[k], { v: true, w: 0.55, sy: E[k].cur.v ? E[k].cur.sy : 0.02 });
      tw(0, 0.6, (x) => { for (const k of ['shell', 'old']) applyE(E[k], { v: true, w: 0.55, sy: Math.max(E[k].cur.sy, x) }); });
      pts.visible = true; pts.count = 0; setWash(pts, 1); E.pts.cur = { v: true, w: 1, sy: 1, x: 0 };
      tw(0.7, 1.5, (x, raw) => {
        band.visible = raw < 1; band.position.x = -0.15 + 2.75 * x;
        pts.count = Math.round(ptsAt.length * clamp01(x * 1.06));
        for (const k of ['shell', 'old']) applyE(E[k], { v: true, w: 0.55 * (1 - x), sy: 1 });
      }, (k) => k);
    } else pts.count = ptsAt.length;
    // the valve: ring on the chosen shower, the figure at the valve, the water as asked
    for (const s of Object.values(showers)) if (s.kit) s.kit.ring(b === 'valve' && s.enc === enc);
    setWater(enc, wet, !animate);
    // A snapped go() can be read back before the next render. Update the
    // transformed parents now so the kit's world-to-local checks see this pose.
    if (!animate) {
      old.updateWorldMatrix(true, false);
      for (const s of Object.values(showers)) s.wrap.updateWorldMatrix(true, false);
    }
    rig.set(poseFor(name), !animate);
    stage.shadowsDirty(); stage.invalidate();
    return animate ? run() : Promise.resolve();
  }

  // ---------------- camera (DESIGN-SPEC 2.3 pose(): fit windows in metres at the target) ----------------
  const rig = new CameraRig(stage);
  const entryOf = (enc) => {
    const P = onSheet(enc, true), v = new THREE.Vector3(P.p[0] + W * 0.62 * P.s, P.p[1] + 1.08 * P.s, P.p[2] + D * 0.8 * P.s);
    top.updateMatrixWorld(true); return top.localToWorld(v).toArray();
  };
  const POSE = {
    // phone: a little wider and higher than before so Stan at the table is whole in the first screen (decision 5)
    table: { t: [0.05, 0.94, 0.02], tPhone: [0.1, 0.95, -0.2], yaw: -14, pitch: 31, phone: [2.8, 1.9], desk: [4.65, 2.65] },
    scan: { t: [RC.x, 0.92, RC.z], yaw: -20, pitch: 27, phone: [1.38, 1.0], desk: [3.5, 2.0] },
    model: { t: [RC.x, 0.92, RC.z], yaw: -20, pitch: 27, phone: [1.38, 1.0], desk: [2.3, 1.32] },   // desk: closer (round 3)
    // turn stop 1 ("looking into the shower"): the camera also comes in to the shower (round 3)
    'model-90': { t: [-0.22, 0.98, 0.0], yaw: -20, pitch: 25, phone: [1.15, 0.86], desk: [2.05, 1.2] },
    compare: { t: [-0.13, 0.9, 0.02], yaw: -10, pitch: 22, phone: [2.0, 1.32], desk: [3.3, 1.85] },
    valve: { yaw: -32, pitch: 27, phone: [1.22, 1.06], desk: [1.8, 1.02] },
    'valve-pony': { yaw: -30, pitch: 31, phone: [1.22, 1.06], desk: [1.8, 1.02] },
    plans: { t: [-0.15, 0.78, 0.05], yaw: -6, pitch: 35, phone: [1.42, 0.98], desk: [2.7, 1.55] },
    // decision 7: a study model on the table, the camera in to it
    'plans-framing': { t: [-0.11, 1.02, 0.04], yaw: -18, pitch: 26, phone: [1.35, 1.15], desk: [2.6, 1.5] },
    'plans-pipes': { t: [0.02, 1.0, 0.36], yaw: -12, pitch: 22, phone: [0.95, 0.8], desk: [1.7, 1.0] },   // the pipe wall, close
    built: { t: [0.05, 1.05, -0.3], yaw: -12, pitch: 18, phone: [3.3, 2.4], desk: [8.4, 4.9] },
  };
  const poseFor = (name) => {
    const [b] = name.split('-'), phone = DR.phone();
    const key = b === 'valve' && name.includes('pony') ? 'valve-pony' : b === 'model' && name.split('-')[1] === '90' ? 'model-90' : b === 'plans' && name.split('-')[1] ? `plans-${name.split('-')[1]}` : b;
    const P = POSE[key] || POSE.table;
    const target = b === 'valve' ? entryOf(name.includes('pony') ? 'pony' : 'glass') : phone && P.tPhone ? P.tPhone : P.t;
    const fov = phone ? 30 : 24, fit = phone ? P.phone : P.desk;
    const anchor = phone ? [0, -0.02] : [b === 'built' || b === 'valve' ? 0.36 : 0.3, -0.04];
    const ppm = Math.min(stage.width / fit[0], stage.height / fit[1]);
    return { target, yaw: P.yaw, pitch: P.pitch, fov, anchor, dist: stage.height / (2 * ppm * Math.tan((fov * Math.PI) / 360)) };
  };
  stage.onResize = () => {
    if (DR.phone()) stage.look.deckle.set(8, 14, 8, 8); else stage.look.deckle.set(0, 20, 20, 16);
    world.fit(rig.restCamera(poseFor('table')), { pivot: new THREE.Vector3(0, 0, 0) });
    rig.set(poseFor(cur || window.__dr.beat || 'table'), true);
  };
  stage.resize();

  // one seed for every wash, with the whole model at rest (DESIGN-SPEC 2.4)
  for (const e of Object.values(E)) e.o.visible = true;
  for (const s of Object.values(showers)) { const P = onSheet(s.enc, true); s.wrap.position.set(...P.p); s.wrap.scale.setScalar(P.s); s.wat.visible = true; }
  seedWash(stage.scene);
  for (const s of Object.values(showers)) s.wat.visible = false;
  pts.count = ptsAt.length;

  // the opener: the table drawn first, then painted (motion on, not on the low tier)
  world.ready.then(() => {
    if (!motion() || (cur && cur !== 'table')) return;
    for (const o of statics) setWash(o, 0);
    stage.invalidate();
    tw(0.4, 1.2, (x) => { for (const o of statics) setWash(o, x); }, ease.out);
    stage.invalidate();
  });

  // a slow phone that has dropped everything it can gets the stills (DESIGN-SPEC 2.3)
  // r/20261204-3 (feel-3D item 3): hover leans the view; a sideways drag (mouse or finger) turns the bathroom up to
  // 15 deg and springs back. Vertical swipes still scroll the page (touch-action: pan-y). Hint until the first drag.
  {
    const hint = document.createElement('p');
    hint.className = 'drag-hint'; hint.setAttribute('aria-hidden', 'true'); hint.textContent = 'Drag to look around';
    stageEl.appendChild(hint);
    lookAround(rig, stageEl, { hover: true, drag: true, touchDrag: true, maxYaw: 15, hint });
  }
  stage.onFrame(() => { if (stage.degraded === 2 && stage.slowFrames > 45) { DR.useStills(stageEl); stage.dispose(); } return false; });

  const kitNow = () => showers[(cur || '').includes('pony') ? 'pony' : 'glass'].kit;
  Object.assign(window.__dr, { stage, world, rig, standins, ready: world.ready, showers, tableFig, studies,
    kits: { old: oldK, glass: showers.glass.kit, pony: showers.pony.kit }, get kit() { return kitNow(); },
    selfTests: () => Object.fromEntries(Object.entries({ old: oldK, glass: showers.glass.kit, pony: showers.pony.kit }).map(([k, v]) => [k, v ? v.selfTest().ok : null])) });
  section.addEventListener('dr:beat', (e) => e.detail.wait(show(e.detail.name, e.detail.snap)));
  show(window.__dr.beat, true);
  return stage;
});
