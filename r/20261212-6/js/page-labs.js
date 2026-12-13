// js/page-labs.js: the DuetRight Labs page's 3D (r/20261212-6, SPEC-R20261212-6.md section 2). Loaded only by DR.scene;
// js/ui-labs.js owns the HTML state and dispatches dr:beat. The model: the Labs workbench in West Seattle, standing on a
// painted island with the Sound, Rainier and the firs behind it. One long butcher-block bench with everything on it:
//   bench    the whole workshop from the front: the twin SO-101 arms under their camera gantry, the P1S printer, the
//            blueprint corner, the kitting tray, and Angelo and Stan at the right end (Stan is the taller one)
//   arm      the physical-labor bench: the orange arm picks the bottle cap and sets it on the target, the white and
//            teal arm traces a loop on the joined 4-sheet A4 pad with a yellow pencil; two cameras look straight down
//   digital  front left: the open laptop, the 29-page deck-and-bench plan (unrolled sheet, roll, page stack), the
//            scale model of the cedar Trex deck with its built-in bench, and the teal and gold coordination puck
//   make     seen along the bench from its left end: the P1S prints the pencil bracket (bed drops, head rasters) and
//            the backed InfiMaker K1 5-axis CNC is only a see-through ink ghost on a dashed footprint, with a tag
//   proving  the gridded kitting tray: notched trowel, subway tile, orange membrane roll, brass valve body, and the
//            reliability dial. Its needle swings and comes back to rest on zero: no unattended runs are claimed yet.
//   crew     Angelo (folder) and Stan (tablet) beside the bench, a soft coffee-shop counter and awning painted in
// Every moving thing is a number in `live` (arm, print, dial, puck, ghost, shop); a beat is a set of those numbers and
// a camera fitted to that beat's own bounds inside the free part of the stage (right of the card column on desktop).
// Honest by construction: the dial rests on 0, the CNC is a ghost, and nothing here reads a private host or number.
import { THREE, ease, motionOK, clamp, lerp } from './kit.js?v=5ce0975c';
import { NprStage, CameraRig, lookAround, bootNpr } from './npr-stage.js?v=a181e268';
import { wash, surface, glass, glowDecal, setWash, seedWash, addHull, U } from './npr.js?v=3e922e6c';
import { pnwWorld, mergeParts, T } from './world.js?v=f6a486da';
import { makeMini, addMinis } from './minis.js?v=859318e6';

const section = document.querySelector('[data-v2-story]') || document.querySelector('.labs-story');
const stageEl = section ? section.querySelector('.stage') : null;
const canvas = stageEl ? stageEl.querySelector('canvas') : null;

const BEATS = ['bench', 'arm', 'digital', 'make', 'proving', 'crew'];
export const MOODS = Object.freeze({
  morning:   { dir: [-0.35, 0.82, 0.50], sky: [0.97, 0.99, 0.98],  ground: [0.99, 0.975, 0.92], glazeS: [0.76, 0.80, 0.82], lamp: false },
  afternoon: { dir: [0.46,  0.66, 0.54], sky: [1.00, 0.945, 0.85], ground: [1.00, 0.93,  0.81], glazeS: [0.71, 0.74, 0.80], lamp: false },
  lamp:      { dir: [0.15,  0.58, 0.56], sky: [0.74, 0.82,  0.92], ground: [1.00, 0.90,  0.74], glazeS: [0.56, 0.65, 0.76], lamp: true },
});
export const STATION_MAP = Object.freeze({
  'arm-bench': 'arm',
  'digital-corner': 'digital',
  'p1s-printer': 'make',
  'k1-cnc-ghost': 'make',
  'proving-tray': 'proving',
  founders: 'crew',
  bench: 'bench',
});
const DRX = () => window.DR || {};
const isPhone = () => (typeof DRX().phone === 'function' ? DRX().phone() : window.matchMedia('(max-width: 760px)').matches);
const seg01 = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const linear = (t) => t;

// the bench (metres): 4.8 long, 1.3 deep, its top 0.92 up. Bench things are drawn about twice life size, storybook scale
const BH = 0.92, BX = 2.4, BZ = 0.65;
const ORANGE = 0xff8a3d, TEAL = 0x037887, CERAMIC = 0xf1ece2, SERVO = 0x2c2b2e, ALU = 0xc3cacd, CHAR = 0x34363a, INK = 0x2c2b2e;

const bx = (x0, x1, y0, y1, z0, z1, color = 0xffffff, id) => ({ geo: new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), matrix: T((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), color, id });
// a box by size and centre, turned: rot is [ry, rx, rz], T()'s order
const rb = (w, h, d, x, y, z, color, id, rot = [0, 0, 0]) => ({ geo: new THREE.BoxGeometry(w, h, d), matrix: T(x, y, z, rot[0], rot[1], rot[2]), color, id });
const cyl = (rt, rbm, h, x, y, z, color, id, seg = 18, rot = [0, 0, 0]) => ({ geo: new THREE.CylinderGeometry(rt, rbm, h, seg), matrix: T(x, y, z, rot[0], rot[1], rot[2]), color, id });
const AX = [0, 0, Math.PI / 2], AZ = [0, Math.PI / 2, 0];        // a cylinder lying along x, along z
const msh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name || ''; m.castShadow = true; m.receiveShadow = true; return m; };
// a mesh placed in its parent (Object3D.add returns the parent, so add(...).position would move the parent)
const put = (parent, m, x, y, z) => { m.position.set(x, y, z); parent.add(m); return m; };
const merged = (parts, mat, name) => msh(mergeParts(parts.map((p, i) => ({ ...p, id: p.id ?? i + 1 }))), mat, name);
const VC = (o = {}) => wash(0xffffff, { vertexColors: true, partId: true, mottle: 0.6, scale: 1.4, gaps: 0.35, ...o });
const grp = (name, parent) => { const g = new THREE.Group(); g.name = name; if (parent) parent.add(g); return g; };

// ---------------------------------------------------------------------------------------------------------
// Drawn sheets: canvas textures (the pad, the plan, the laptop screen, the target, the dial, the tag, the pegboard)
// ---------------------------------------------------------------------------------------------------------
function paint(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
const sheet = (tex, o = {}) => wash(0xffffff, { map: tex, mottle: 0.3, gran: 0.4, gaps: 0.1, pool: 0.3, scale: 1.2, settle: 0, ...o });
function rnd(seed) { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
// a line drawn by hand: every point is nudged a little, the stroke is round
function hand(g, R, pts, o = {}) {
  const j = o.jitter ?? 1.6;
  g.lineWidth = o.width ?? 3; g.lineCap = 'round'; g.lineJoin = 'round'; if (o.color) g.strokeStyle = o.color;
  g.beginPath();
  pts.forEach(([x, y], i) => { const X = x + (R() - 0.5) * j, Y = y + (R() - 0.5) * j; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); });
  if (o.close) g.closePath();
  g.stroke();
}
const rectPts = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// the joined pad: four A4 sheets taped two by two, camera marks in the corners, earlier pen tests on three of them.
// The upper right sheet is left clear: that is where the white arm traces its loop (TRACE below).
const padTex = () => paint(1024, 726, (g, w, h) => {
  const R = rnd(11);
  g.fillStyle = '#fbf7ec'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(60,58,54,0.4)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  g.fillStyle = 'rgba(111,168,199,0.8)';
  for (const [x, y, flat] of [[w / 2, h * 0.2, 0], [w / 2, h * 0.8, 0], [w * 0.22, h / 2, 1], [w * 0.78, h / 2, 1], [w / 2, h / 2, 1]]) {
    if (flat) g.fillRect(x - 46, y - 13, 92, 26); else g.fillRect(x - 13, y - 46, 26, 92);
  }
  g.fillStyle = '#2c2b2e';
  for (const [x, y] of [[26, 26], [w - 26, 26], [26, h - 26], [w - 26, h - 26]]) g.fillRect(x - 11, y - 11, 22, 22);
  const pen = { color: 'rgba(58,60,66,0.9)', width: 5, jitter: 3 };
  const star = []; for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * 4 * Math.PI / 5; star.push([250 + Math.cos(a) * 108, 186 + Math.sin(a) * 108]); }
  hand(g, R, star, pen);
  hand(g, R, rectPts(165, 455, 345, 635), { ...pen, close: true });
  const loops = []; for (let i = 0; i <= 120; i++) { const t = i / 120; loops.push([585 + 370 * t + 24 * Math.sin(t * 12 * Math.PI), 520 - 36 * Math.cos(t * 12 * Math.PI)]); }
  hand(g, R, loops, { ...pen, jitter: 1.2 });
  const zig = []; for (let i = 0; i <= 14; i++) zig.push([590 + i * 26, 640 + (i % 2 ? 26 : -26)]);
  hand(g, R, zig, pen);
  g.strokeStyle = 'rgba(58,60,66,0.35)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(776, 280); g.lineTo(800, 280); g.moveTo(788, 268); g.lineTo(788, 292); g.stroke();
});

// the 29-page plan's cover sheet: the deck as 30 board rows, the L of the built-in bench, the steps, a cut map, a section
const planTex = () => paint(1024, 668, (g, w, h) => {
  const R = rnd(5);
  g.fillStyle = '#2b6a72'; g.fillRect(0, 0, w, h);
  const W = { color: 'rgba(255,253,246,0.94)', width: 3.2, jitter: 1.4 }, thin = { color: 'rgba(255,253,246,0.7)', width: 1.5, jitter: 1 };
  const lt = { color: 'rgba(160,226,228,0.95)', width: 3, jitter: 1.2 };
  hand(g, R, rectPts(70, 90, 640, 520), { ...W, close: true });
  for (let i = 1; i < 30; i++) { const y = 90 + i * (430 / 30); hand(g, R, [[112, y], [640, y]], i === 17 ? { ...lt, width: 4 } : thin); }
  hand(g, R, [[70, 132], [640, 132]], W); hand(g, R, [[112, 132], [112, 400], [70, 400]], W);                 // the built-in bench: an L along the back and the left
  for (let x = 90; x < 640; x += 34) hand(g, R, [[x, 96], [x + 16, 126]], thin);
  for (let y = 150; y < 396; y += 30) hand(g, R, [[76, y], [106, y + 16]], thin);
  hand(g, R, [[500, 520], [500, 590], [640, 590], [640, 520]], W); hand(g, R, [[500, 543], [640, 543]], thin); hand(g, R, [[500, 566], [640, 566]], thin);
  hand(g, R, [[70, 622], [640, 622]], lt); hand(g, R, [[70, 610], [70, 634]], lt); hand(g, R, [[640, 610], [640, 634]], lt);
  hand(g, R, [[36, 90], [36, 520]], lt); hand(g, R, [[24, 90], [48, 90]], lt); hand(g, R, [[24, 520], [48, 520]], lt);
  [250, 210, 250, 170, 250, 250, 120, 230, 250].forEach((len, i) => hand(g, R, rectPts(712, 96 + i * 26, 712 + len, 112 + i * 26), { ...(i === 6 ? lt : thin), close: true }));
  hand(g, R, [[720, 500], [720, 420], [900, 420], [900, 500]], W); hand(g, R, [[706, 420], [914, 420]], W); hand(g, R, [[900, 420], [912, 356]], W);
  hand(g, R, [[700, 500], [980, 500]], thin);
  hand(g, R, rectPts(712, 560, 980, 634), { ...W, close: true }); hand(g, R, [[712, 585], [980, 585]], thin); hand(g, R, [[712, 610], [980, 610]], thin); hand(g, R, [[880, 560], [880, 634]], thin);
  g.fillStyle = 'rgba(244,194,90,0.95)'; g.beginPath(); g.arc(648, 90 + 17 * (430 / 30), 9, 0, Math.PI * 2); g.fill();   // the one short board, caught
});

const screenTex = () => paint(512, 320, (g, w, h) => {
  g.fillStyle = '#103a40'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#037887'; g.fillRect(0, 0, w, 30);
  g.fillStyle = 'rgba(255,253,246,0.85)'; for (let i = 0; i < 3; i++) g.fillRect(14 + i * 22, 10, 12, 10);
  g.fillStyle = 'rgba(255,253,246,0.22)'; g.fillRect(14, 46, 130, 260);
  g.fillStyle = 'rgba(255,253,246,0.7)'; for (let i = 0; i < 9; i++) g.fillRect(26, 62 + i * 26, 60 + ((i * 37) % 50), 8);
  for (let i = 0; i < 15; i++) { g.fillStyle = i === 9 ? '#f4c25a' : (i % 2 ? '#c98a52' : '#b9773f'); g.fillRect(168, 50 + i * 17, i === 9 ? 270 : 320, 12); }
  g.strokeStyle = 'rgba(160,226,228,0.9)'; g.lineWidth = 3; g.strokeRect(160, 42, 336, 264);
});

const targetTex = () => paint(128, 128, (g, w) => {
  g.fillStyle = '#fbf7ec'; g.fillRect(0, 0, w, w);
  g.strokeStyle = '#037887'; g.lineWidth = 7;
  for (const r of [50, 30]) { g.beginPath(); g.arc(w / 2, w / 2, r, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = '#d4a853'; g.beginPath(); g.arc(w / 2, w / 2, 9, 0, Math.PI * 2); g.fill();
});

// the dial: eleven ticks over 270 degrees from lower left to lower right, a 0 at the start, the goal end in teal
const DIAL = { a0: (135 * Math.PI) / 180, sweep: (270 * Math.PI) / 180 };
const dialTex = () => paint(256, 256, (g, w) => {
  const c = w / 2;
  g.fillStyle = '#fbf6e9'; g.fillRect(0, 0, w, w);
  g.strokeStyle = 'rgba(3,120,135,0.85)'; g.lineWidth = 12;
  g.beginPath(); g.arc(c, c, 96, DIAL.a0 + DIAL.sweep * 0.7, DIAL.a0 + DIAL.sweep); g.stroke();
  g.strokeStyle = '#2c2b2e'; g.lineCap = 'round';
  for (let i = 0; i <= 10; i++) {
    const a = DIAL.a0 + (DIAL.sweep * i) / 10, r0 = i % 5 ? 84 : 76;
    g.lineWidth = i % 5 ? 4 : 7;
    g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a) * 102, c + Math.sin(a) * 102); g.stroke();
  }
  g.fillStyle = '#2c2b2e'; g.font = '700 34px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('0', c + Math.cos(DIAL.a0) * 54, c + Math.sin(DIAL.a0) * 54);
});

const tagTex = () => paint(384, 240, (g, w, h) => {
  g.fillStyle = '#dcbd8e'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(44,43,46,0.55)'; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, h - 20);
  g.fillStyle = '#fffdfa'; g.beginPath(); g.arc(40, 42, 13, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#2c2b2e'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 40px Inter, system-ui, sans-serif'; g.fillText('BACKED', w / 2 + 14, 78);
  g.font = '800 50px Inter, system-ui, sans-serif'; g.fillText('EST. FEB 2027', w / 2, 142);
  g.font = '600 27px Inter, system-ui, sans-serif'; g.fillText('not on the bench yet', w / 2, 198);
});

const pegTex = (rx, ry) => paint(32, 32, (g, w) => {
  g.fillStyle = '#eadfc8'; g.fillRect(0, 0, w, w);
  g.fillStyle = 'rgba(92,80,64,0.6)'; g.beginPath(); g.arc(w / 2, w / 2, 3.4, 0, Math.PI * 2); g.fill();
}, [rx, ry]);

// ---------------------------------------------------------------------------------------------------------
// The SO-101 arm: six joints as nested pivot groups (arm.userData.joints), links along each group's +y.
//   base -> pan (y) -> shoulder (x) -> elbow (x) -> wrist (x) -> roll (y) -> jaw (z)
// ---------------------------------------------------------------------------------------------------------
const ARM = { PAN_Y: 0.13, H0: 0.23, L1: 0.34, L2: 0.34, WR: 0.07, GRIP: 0.185, TIP: 0.205, PEN: 0.303, PEN_X: -0.038, PEN_Z: -0.04 };
function buildArm(name, C, mat) {
  const g = grp(name);
  g.add(merged([
    bx(-0.13, 0.13, 0, 0.022, -0.085, 0.085, 0x3a3c40, 1),                              // the base plate, an ear each side for a clamp
    bx(-0.075, 0.075, 0.022, 0.1, -0.075, 0.075, C.link, 2),
    bx(-0.06, 0.06, 0.1, ARM.PAN_Y, -0.06, 0.06, C.servo, 3),
    ...[-1, 1].flatMap((s, i) => [
      bx(s * 0.11 - 0.02, s * 0.11 + 0.02, 0.022, 0.05, -0.035, 0.035, INK, 4 + i * 3),   // clamp shoe
      cyl(0.008, 0.008, 0.08, s * 0.11, 0.09, 0, 0xc5cfd1, 5 + i * 3, 8),                 // its screw
      cyl(0.02, 0.02, 0.014, s * 0.11, 0.135, 0, INK, 6 + i * 3, 10),                     // and knob
    ]),
  ], mat, name + '-base'));
  const pan = grp('shoulder-pan', g); pan.position.y = ARM.PAN_Y;
  pan.add(merged([
    cyl(0.062, 0.066, 0.03, 0, 0.015, 0, C.link, 1, 20),
    bx(-0.07, -0.05, 0.03, 0.14, -0.04, 0.04, C.link, 2), bx(0.05, 0.07, 0.03, 0.14, -0.04, 0.04, C.link, 3),     // the yoke
    bx(-0.05, 0.05, 0.03, 0.07, -0.035, 0.035, C.servo, 4),
  ], mat, name + '-turret'));
  const shoulder = grp('shoulder-lift', pan); shoulder.position.y = ARM.H0 - ARM.PAN_Y;
  shoulder.add(merged([
    cyl(0.036, 0.036, 0.098, 0, 0, 0, C.cap, 1, 16, AX),
    bx(-0.032, 0.032, 0.0, ARM.L1 - 0.07, -0.024, 0.024, C.link, 2),                    // upper arm
    bx(-0.04, 0.04, ARM.L1 - 0.085, ARM.L1, -0.03, 0.03, C.servo, 3),
    cyl(0.034, 0.034, 0.094, 0, ARM.L1, 0, C.cap, 4, 16, AX),
  ], mat, name + '-upper-arm'));
  const elbow = grp('elbow', shoulder); elbow.position.y = ARM.L1;
  elbow.add(merged([
    bx(-0.028, 0.028, 0.02, ARM.L2 - 0.06, -0.021, 0.021, C.link, 1),                   // forearm
    bx(-0.036, 0.036, ARM.L2 - 0.075, ARM.L2, -0.027, 0.027, C.servo, 2),
    cyl(0.03, 0.03, 0.084, 0, ARM.L2, 0, C.cap, 3, 16, AX),
  ], mat, name + '-forearm'));
  const wrist = grp('wrist-flex', elbow); wrist.position.y = ARM.L2;
  wrist.add(merged([bx(-0.03, 0.03, 0.012, ARM.WR, -0.024, 0.024, C.link, 1)], mat, name + '-wrist'));
  const roll = grp('wrist-roll', wrist); roll.position.y = ARM.WR;
  const hand3 = [
    cyl(0.033, 0.033, 0.022, 0, 0.011, 0, C.cap, 1, 16),
    bx(-0.04, 0.04, 0.022, 0.085, -0.027, 0.027, C.servo, 2),                            // gripper servo
    bx(-0.046, -0.03, 0.07, ARM.TIP, -0.02, 0.02, C.link, 3),                            // the fixed finger
    bx(-0.03, -0.027, ARM.TIP - 0.05, ARM.TIP - 0.004, -0.018, 0.018, INK, 4),
  ];
  if (C.pencil) {
    // the printed bracket: two orange clips hold a yellow pencil beside the fixed finger, on the side toward the pad
    const px = ARM.PEN_X, pz = ARM.PEN_Z;
    hand3.push(
      bx(px - 0.02, px + 0.02, 0.1, 0.135, pz - 0.018, -0.02, ORANGE, 5), bx(px - 0.02, px + 0.02, 0.165, 0.195, pz - 0.018, -0.02, ORANGE, 6),
      cyl(0.011, 0.011, 0.2, px, 0.165, pz, 0xf2c230, 7, 6), cyl(0.0025, 0.011, 0.03, px, 0.28, pz, 0xe3c896, 8, 6),
      cyl(0.0008, 0.0025, 0.008, px, 0.299, pz, INK, 9, 6), cyl(0.0115, 0.0115, 0.014, px, 0.058, pz, 0xc5cfd1, 10, 8),
      cyl(0.011, 0.011, 0.016, px, 0.043, pz, 0xe58a8a, 11, 8),
    );
  }
  roll.add(merged(hand3, mat, name + '-gripper'));
  const jaw = grp('jaw', roll); jaw.position.set(-0.018, 0.088, 0);
  jaw.add(merged([bx(-0.008, 0.008, 0, 0.117, -0.02, 0.02, C.link, 1), bx(-0.011, -0.008, 0.067, 0.113, -0.018, 0.018, INK, 2)], mat, name + '-jaw'));
  g.userData.joints = { pan, shoulder, elbow, wrist, roll, jaw };
  g.userData.tool = C.pencil ? { len: ARM.WR + ARM.PEN, side: ARM.PEN_X, fwd: ARM.PEN_Z } : { len: ARM.WR + ARM.GRIP, side: 0, fwd: 0 };
  return g;
}
// Puts the arm's tool point on `tip` (the arm's own frame: x along the bench, y up from its foot, z toward the front).
// tilt: the tool leans outward by this much from straight down. Elbow up. Returns the six joint angles.
function solveArm(arm, tip, o = {}) {
  const J = arm.userData.joints, tool = arm.userData.tool, tilt = o.tilt ?? 0;
  const r0 = Math.hypot(tip[0], tip[2]), r = Math.sqrt(Math.max(1e-6, r0 * r0 - tool.side * tool.side));
  const pan = Math.atan2(tip[0], tip[2]) - Math.atan2(tool.side, r);
  let dr = r - tool.len * Math.sin(tilt) + tool.fwd * Math.cos(tilt);                      // the wrist pivot, from the shoulder pivot
  let dy = tip[1] + tool.len * Math.cos(tilt) + tool.fwd * Math.sin(tilt) - ARM.H0;
  let D = Math.hypot(dr, dy);
  const far = ARM.L1 + ARM.L2 - 0.004, near = 0.06;
  if (D > far) { dr *= far / D; dy *= far / D; D = far; } else if (D < near) { dr = near; dy = 0; D = near; }
  const a = Math.atan2(dr, dy);
  const t1 = a - Math.acos(clamp((ARM.L1 * ARM.L1 + D * D - ARM.L2 * ARM.L2) / (2 * ARM.L1 * D), -1, 1));
  const b = Math.atan2(dr - ARM.L1 * Math.sin(t1), dy - ARM.L1 * Math.cos(t1));
  const out = { pan, shoulder: t1, elbow: b - t1, wrist: Math.PI - tilt - b, roll: o.roll ?? 0, jaw: o.jaw ?? 0 };
  J.pan.rotation.y = out.pan; J.shoulder.rotation.x = out.shoulder; J.elbow.rotation.x = out.elbow; J.wrist.rotation.x = out.wrist;
  J.roll.rotation.y = out.roll; J.jaw.rotation.z = -out.jaw;
  arm.userData.angles = out;
  return out;
}
// keyframes [[k, value], ...] (numbers or [x, y, z]), eased between
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function track(keys, k) {
  if (k <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (k > keys[i][0]) continue;
    const t = ease.smooth(seg01(k, keys[i - 1][0], keys[i][0])), a = keys[i - 1][1], b = keys[i][1];
    return Array.isArray(a) ? mix3(a, b, t) : lerp(a, b, t);
  }
  return keys[keys.length - 1][1];
}

// ---------------------------------------------------------------------------------------------------------
bootNpr(canvas, async () => {
  const stage = new NprStage(canvas, { near: 0.1, far: 300 });
  const motionNow = () => motionOK() && stage.tier !== 'low';
  window.__dr = window.__dr || {};
  if (!BEATS.includes(window.__dr.beat)) window.__dr.beat = 'bench';

  // snapshot neutral global watercolor uniforms before applying a lighting mood so dispose never leaks them
  const defaultUniforms = {
    sky: U.uSkyTint.value.clone(),
    ground: U.uGroundTint.value.clone(),
    glazeS: U.uGlazeS.value.clone(),
  };
  const qMood = new URLSearchParams(location.search).get('mood');
  const initMood = Object.hasOwn(MOODS, qMood) ? qMood : Object.hasOwn(MOODS, window.__dr.mood) ? window.__dr.mood : 'morning';
  let curMood = initMood;
  let lampOn = !!MOODS[initMood].lamp;
  stage.setSun({ dir: MOODS[initMood].dir, radius: 5.2, center: [0.9, 0.6, 0] });
  U.uSkyTint.value.set(...MOODS[initMood].sky);
  U.uGroundTint.value.set(...MOODS[initMood].ground);
  U.uGlazeS.value.set(...MOODS[initMood].glazeS);

  // the world: the default Northwest layers (Rainier sky, the Sound and its ferry, the near shore), firs behind the bench
  const firList = [[-4.6, -4.2, 7.6], [-1.9, -6.4, 9.2], [1.6, -5.4, 8.2], [4.6, -7.0, 9.6], [8.8, -6.2, 8.6], [-7.8, -7.2, 9.0], [11.0, -9.0, 10.0], [6.6, -10.5, 9.4], [-10.5, -4.5, 8.0]]
    .map(([x, z, h], i) => ({ x, z, h, rot: i * 2.4, wide: 0.9 + ((i * 37) % 10) * 0.024, lean: (((i * 53) % 7) - 3) * 0.008 }));
  const world = pnwWorld(stage, { footprint: { x: 1.6, z: -0.2, rx: 5.4, rz: 2.2 }, firs: firList, tufts: { count: 120, ring: 40, radius: 13 } });
  world.ready.then(() => { if (!stage.disposed) stageEl.classList.add('is-live'); });
  const createdTex = [];
  const ownTex = (t) => { createdTex.push(t); return t; };

  const lab = grp('labs-workshop', stage.scene);
  const vc = VC(), vcFine = VC({ mottle: 0.5, scale: 2.4, gaps: 0.2 });
  const curved = [];                                            // round things: an ink outline on the low tier (addHull)

  // ---------------- 1. the bench and its backdrop ----------------
  const bench = grp('bench', lab);
  const oakTop = surface('oak', { hatch: { axis: [0, 0, 1], perUnit: 9, alpha: 0.18, width: 0.7, wobble: 0.6 }, streak: [2.6, 0.3], drip: [1.4, 0.25] });
  bench.add(merged([bx(-BX, BX, BH - 0.07, BH, -BZ, BZ)], oakTop, 'bench-top'));
  const LX = BX - 0.14, LZ = BZ - 0.1, steel = [];
  for (const x of [-LX, 0, LX]) for (const z of [-LZ, LZ]) steel.push(bx(x - 0.035, x + 0.035, 0, BH - 0.07, z - 0.035, z + 0.035));
  for (const z of [-LZ, LZ]) steel.push(bx(-LX, LX, BH - 0.13, BH - 0.07, z - 0.025, z + 0.025), bx(-LX, LX, 0.2, 0.25, z - 0.025, z + 0.025));
  for (const x of [-LX, 0, LX]) steel.push(bx(x - 0.025, x + 0.025, BH - 0.13, BH - 0.07, -LZ, LZ), bx(x - 0.025, x + 0.025, 0.2, 0.25, -LZ, LZ));
  bench.add(merged(steel, surface('black'), 'bench-frame'));
  bench.add(merged([
    bx(-LX + 0.03, LX - 0.03, 0.25, 0.28, -LZ + 0.03, LZ - 0.03, 0xc79f68, 1),            // the lower shelf
    bx(-1.95, -1.3, 0.28, 0.62, -0.32, 0.3, 0xc9a273, 2), bx(-1.95, -1.3, 0.621, 0.625, -0.05, 0.03, 0xe9dcc0, 3),   // a carton, taped
    bx(-1.05, -0.45, 0.28, 0.5, -0.3, 0.25, 0x2f6d72, 4), bx(-0.9, -0.6, 0.5, 0.53, -0.06, 0.0, INK, 5),            // a teal toolbox
    bx(0.45, 1.05, 0.28, 0.56, -0.28, 0.28, 0xd8d2c6, 6), bx(0.45, 1.05, 0.56, 0.6, -0.28, 0.28, 0x8f979b, 7),      // a filament dry box
    cyl(0.16, 0.16, 0.075, 1.55, 0.44, 0.02, ORANGE, 8, 20, AZ), cyl(0.05, 0.05, 0.08, 1.55, 0.44, 0.02, INK, 9, 12, AZ),
    cyl(0.16, 0.16, 0.075, 1.92, 0.44, -0.08, 0xe9e2cf, 10, 20, AZ), cyl(0.05, 0.05, 0.08, 1.92, 0.44, -0.08, INK, 11, 12, AZ),
  ], vc, 'bench-shelf'));
  // the pegboard behind it, in an oak frame that stands on the ground
  const PB = { y0: BH + 0.06, y1: BH + 1.15, z: -BZ - 0.06 };
  const oak = surface('oak');
  bench.add(merged([
    bx(-BX, -BX + 0.07, 0, PB.y1 + 0.06, PB.z - 0.035, PB.z + 0.035), bx(BX - 0.07, BX, 0, PB.y1 + 0.06, PB.z - 0.035, PB.z + 0.035),
    bx(-BX + 0.07, BX - 0.07, PB.y1, PB.y1 + 0.06, PB.z - 0.035, PB.z + 0.035), bx(-BX + 0.07, BX - 0.07, PB.y0 - 0.06, PB.y0, PB.z - 0.035, PB.z + 0.035),
  ], oak, 'pegboard-frame'));
  const pegW = 2 * BX - 0.14, pegH = PB.y1 - PB.y0;
  put(bench, msh(new THREE.BoxGeometry(pegW, pegH, 0.02), sheet(ownTex(pegTex(Math.round(pegW / 0.1), Math.round(pegH / 0.1))), { mottle: 0.7, gaps: 0.2 }), 'pegboard'), 0, (PB.y0 + PB.y1) / 2, PB.z);
  const pz = PB.z + 0.012;                                       // the board's face
  const tools = [
    bx(-2.2, -0.75, BH + 0.985, BH + 1.005, pz, pz + 0.05, 0xc5cfd1, 1),                   // the spool rail
    ...[[-1.98, TEAL], [-1.62, ORANGE], [-1.26, 0xe9e2cf], [-0.92, 0x4a4c4f]].flatMap(([x, c], i) => [
      cyl(0.125, 0.125, 0.07, x, BH + 0.86, pz + 0.05, c, 2 + i * 2, 22, AZ), cyl(0.045, 0.045, 0.08, x, BH + 0.86, pz + 0.05, INK, 3 + i * 2, 12, AZ)]),
    bx(-0.46, -0.42, BH + 0.4, BH + 0.95, pz, pz + 0.012, 0xb9c0c4, 12), bx(-0.46, -0.14, BH + 0.4, BH + 0.44, pz, pz + 0.012, 0xb9c0c4, 13),   // a framing square
    bx(0.2, 0.52, BH + 0.52, BH + 0.98, pz, pz + 0.014, 0x8a6a4a, 14), bx(0.225, 0.495, BH + 0.545, BH + 0.9, pz + 0.014, pz + 0.018, 0xfbf7ec, 15),  // the run log on a clipboard
    bx(0.31, 0.41, BH + 0.92, BH + 0.97, pz + 0.014, pz + 0.03, 0xc5cfd1, 16),
    ...[0.6, 0.66, 0.72, 0.78].map((y, i) => bx(0.25, 0.47 - (i % 2) * 0.05, BH + y, BH + y + 0.012, pz + 0.018, pz + 0.02, 0x8b98a0, 17)),
    ...[[1.46, ORANGE], [1.58, TEAL], [1.7, INK]].flatMap(([x, c], i) => [
      cyl(0.022, 0.018, 0.13, x, BH + 0.9, pz + 0.03, c, 20 + i * 2, 10), cyl(0.006, 0.006, 0.17, x, BH + 0.75, pz + 0.03, 0xc5cfd1, 21 + i * 2, 6)]),
    rb(0.4, 0.05, 0.012, 2.02, BH + 0.86, pz + 0.01, 0xc5cfd1, 26, [0, 0, 0.5]), cyl(0.045, 0.045, 0.014, 1.86, BH + 0.772, pz + 0.01, 0xc5cfd1, 27, 12, AZ),   // a wrench
    bx(0.6, 1.2, BH + 0.62, BH + 0.64, pz, pz + 0.14, 0xb48a52, 28),                       // a small shelf of bins
    bx(0.63, 0.8, BH + 0.64, BH + 0.76, pz + 0.02, pz + 0.13, TEAL, 29), bx(0.82, 0.99, BH + 0.64, BH + 0.76, pz + 0.02, pz + 0.13, 0xd4a853, 30),
    bx(1.01, 1.17, BH + 0.64, BH + 0.73, pz + 0.02, pz + 0.13, 0x8f979b, 31),
  ];
  bench.add(merged(tools, vc, 'pegboard-tools'));
  // warm shop-lamp pools on the bench top and pegboard, active only in mood === 'lamp' (excluded from raycast picking)
  const benchLampGlows = [
    [-1.05, BH + 0.006, 0.06, 1.5, 0.48, -Math.PI / 2],
    [0.95, BH + 0.006, 0.06, 1.5, 0.48, -Math.PI / 2],
    [0, BH + 0.62, PB.z + 0.024, 1.55, 0.34, 0],
  ].map(([x, y, z, r, op, rx], i) => {
    const g = glowDecal(0xf5c469, r, op);
    g.name = 'bench-lamp-glow-' + (i + 1);
    g.rotation.x = rx;
    g.castShadow = false;
    g.receiveShadow = false;
    g.userData.noPick = true;
    g.raycast = () => {};
    g.visible = false;
    return put(bench, g, x, y, z);
  });

  // ---------------- 2. the twin SO-101 arms, the pad, the cap, the camera gantry ----------------
  const armZone = grp('arm-bench', lab);
  const armMat = VC({ mottle: 0.7, scale: 2.2, gaps: 0.25 });
  const BASE_O = [-0.2, -0.36], BASE_W = [0.95, -0.36];          // where each arm is clamped (x, z)
  const armOrange = buildArm('so101-orange', { link: ORANGE, cap: 0x3a3c40, servo: SERVO }, armMat);
  const armWhite = buildArm('so101-white', { link: CERAMIC, cap: TEAL, servo: SERVO, pencil: true }, armMat);
  armOrange.position.set(BASE_O[0], BH, BASE_O[1]); armWhite.position.set(BASE_W[0], BH, BASE_W[1]);
  armZone.add(armOrange, armWhite);
  // the pad: four A4 sheets, two by two, joined with blue tape
  const PAD = { x: 0.48, z: 0.14, w: 0.74, d: 0.525, t: 0.004 };
  put(armZone, msh(new THREE.BoxGeometry(PAD.w, PAD.t, PAD.d), sheet(ownTex(padTex())), 'a4-pad'), PAD.x, BH + PAD.t / 2, PAD.z);
  // the loop the pencil draws: a ribbon of short strokes that shows as far as the pencil has come
  const TRACE = { x: 0.68, z: 0.08, rx: 0.12, rz: 0.075, n: 72, a0: -2.2 };
  const traceAt = (u) => { const a = TRACE.a0 + u * Math.PI * 2; return [TRACE.x + Math.cos(a) * TRACE.rx, TRACE.z + Math.sin(a) * TRACE.rz]; };
  const strokes = [];
  for (let i = 0; i < TRACE.n; i++) {
    const p = traceAt(i / TRACE.n), q = traceAt((i + 1) / TRACE.n);
    strokes.push(rb(Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.004, 0.0012, 0.007, (p[0] + q[0]) / 2, BH + PAD.t + 0.0008, (p[1] + q[1]) / 2, 0x3a3c42, 1, [-Math.atan2(q[1] - p[1], q[0] - p[0]), 0, 0]));
  }
  const traceLine = merged(strokes, VC({ ink: 0, gaps: 0, pool: 0, mottle: 0.2, lowEdge: 0 }), 'pencil-line');
  traceLine.castShadow = false; armZone.add(traceLine);
  const perStroke = traceLine.geometry.index.count / TRACE.n;
  // the bottle cap and the target it is carried to
  const CAP0 = [-0.16, 0.16], CAP1 = [-0.44, 0.04], CAP_Y = 0.011;
  put(armZone, msh(new THREE.BoxGeometry(0.17, 0.003, 0.17), sheet(ownTex(targetTex())), 'cap-target'), CAP1[0], BH + 0.0015, CAP1[1]);
  const cap = merged([cyl(0.03, 0.03, 0.022, 0, 0, 0, 0x2f6fb3, 1, 20), cyl(0.022, 0.022, 0.003, 0, 0.0125, 0, 0x5d98d6, 2, 16)], vcFine, 'bottle-cap');
  armZone.add(cap); curved.push(cap);
  // the gantry: aluminium extrusion over the arms, a camera on each short beam looking straight down at the cap and the pad
  const GY = BH + 1.06, GZ = -0.58, GX0 = -0.56, GX1 = 1.3;
  const CAMS = [[-0.3, 0.1], [0.5, 0.14]];
  const gan = [
    ...[GX0, GX1].flatMap((x, i) => [bx(x - 0.0225, x + 0.0225, BH, GY, GZ - 0.0225, GZ + 0.0225, ALU, 1 + i), bx(x - 0.06, x + 0.06, BH, BH + 0.012, GZ - 0.06, GZ + 0.06, 0x8f979b, 3 + i)]),
    bx(GX0 - 0.0225, GX1 + 0.0225, GY - 0.045, GY, GZ - 0.0225, GZ + 0.0225, ALU, 5),
    rb(0.03, 0.34, 0.03, GX0 + 0.115, GY - 0.16, GZ, 0xaab2b6, 6, [0, 0, 0.72]), rb(0.03, 0.34, 0.03, GX1 - 0.115, GY - 0.16, GZ, 0xaab2b6, 7, [0, 0, -0.72]),
  ];
  CAMS.forEach(([x, z], i) => {
    gan.push(
      bx(x - 0.02, x + 0.02, GY - 0.09, GY - 0.045, GZ, z + 0.05, ALU, 10 + i * 6),                 // the short beam
      bx(x - 0.055, x + 0.055, GY - 0.165, GY - 0.09, z - 0.05, z + 0.05, INK, 11 + i * 6),         // the camera
      cyl(0.03, 0.03, 0.045, x, GY - 0.187, z, 0x4a4c4f, 12 + i * 6, 16), cyl(0.021, 0.021, 0.006, x, GY - 0.212, z, 0x1d4f55, 13 + i * 6, 14),
      bx(x + 0.03, x + 0.045, GY - 0.11, GY - 0.097, z + 0.05, z + 0.053, 0x6fd08c, 14 + i * 6),
      bx(x - 0.006, x + 0.006, GY - 0.045, GY - 0.036, GZ, z, INK, 15 + i * 6),                     // its cable along the beam
    );
  });
  armZone.add(merged(gan, vcFine, 'camera-gantry'));

  // the two arms move on one number k: 0 = at rest (cap at its start, the pad's upper right sheet blank),
  // 1 = done (cap on the target, the loop drawn, the pencil still on the paper)
  const O_HOME = [0.0, 0.3, 0.3], O_END = [CAP1[0] - BASE_O[0], 0.16, CAP1[1] - BASE_O[1]];
  const oAt = (c, y) => [c[0] - BASE_O[0], y, c[1] - BASE_O[1]];
  const TIP_O = [[0, O_HOME], [0.14, oAt(CAP0, 0.17)], [0.24, oAt(CAP0, CAP_Y)], [0.31, oAt(CAP0, CAP_Y)], [0.42, oAt(CAP0, 0.19)],
    [0.62, oAt(CAP1, 0.19)], [0.74, oAt(CAP1, CAP_Y + 0.003)], [0.81, oAt(CAP1, CAP_Y + 0.003)], [1, O_END]];
  const TILT_O = [[0, 0.9], [0.14, 0.15], [0.81, 0.15], [1, 0.4]];
  const JAW_O = [[0, 0.75], [0.24, 0.75], [0.31, 0.5], [0.74, 0.5], [0.81, 0.78], [1, 0.78]];
  const ROLL_O = [[0, 0], [0.42, 0], [0.52, 0.4], [0.62, 0], [1, 0]];
  const LIFT_W = [[0, 0.1], [0.12, PAD.t + 0.002], [1, PAD.t + 0.002]];
  const setArms = (k) => {
    live.arm = k;
    const tip = track(TIP_O, k);
    solveArm(armOrange, tip, { tilt: track(TILT_O, k), jaw: track(JAW_O, k), roll: track(ROLL_O, k) });
    if (k < 0.31) cap.position.set(CAP0[0], BH + CAP_Y, CAP0[1]);
    else if (k < 0.78) cap.position.set(tip[0] + BASE_O[0], BH + tip[1], tip[2] + BASE_O[1]);
    else cap.position.set(CAP1[0], BH + CAP_Y + 0.003, CAP1[1]);
    const u = seg01(k, 0.12, 0.92), p = traceAt(u);
    solveArm(armWhite, [p[0] - BASE_W[0], track(LIFT_W, k), p[1] - BASE_W[1]], { tilt: 0.3, jaw: 0.02 });
    traceLine.geometry.setDrawRange(0, Math.round(u * TRACE.n) * perStroke);
    traceLine.visible = u > 0.001;
  };

  // ---------------- 3. the digital-labor corner ----------------
  const digital = grp('digital-corner', lab);
  // the plan: one sheet unrolled, its right end still on the roll; a second roll in its band; the rest of the 29 pages stacked
  const PLAN = { x: -1.2, z: 0.28, w: 0.86, d: 0.56 };
  put(digital, msh(new THREE.BoxGeometry(PLAN.w, 0.004, PLAN.d), sheet(ownTex(planTex()), { mottle: 0.5 }), 'plan-sheet'), PLAN.x, BH + 0.002, PLAN.z);
  const paper = [
    cyl(0.038, 0.038, PLAN.d, PLAN.x + PLAN.w / 2 + 0.02, BH + 0.038, PLAN.z, 0x2b6a72, 1, 16, AZ),
    cyl(0.02, 0.02, PLAN.d + 0.004, PLAN.x + PLAN.w / 2 + 0.02, BH + 0.038, PLAN.z, 0xfbf7ec, 2, 10, AZ),
    cyl(0.036, 0.036, 0.5, -1.57, BH + 0.036, -0.3, 0x2b6a72, 3, 16, AZ), cyl(0.0375, 0.0375, 0.03, -1.57, BH + 0.036, -0.3, 0xd4a853, 4, 16, AZ),
    cyl(0.018, 0.018, 0.504, -1.57, BH + 0.036, -0.3, 0xfbf7ec, 5, 10, AZ),
    bx(-0.97, -0.67, BH, BH + 0.036, -0.47, -0.26, 0xfbf7ec, 6), bx(-0.972, -0.668, BH + 0.036, BH + 0.039, -0.472, -0.258, 0x2b6a72, 7),   // the page stack, the cover on top
    bx(-0.86, -0.78, BH + 0.039, BH + 0.05, -0.478, -0.455, INK, 8),                                // its binder clip
    ...[0.01, 0.02, 0.03].map((y, i) => bx(-0.971, -0.669, BH + y - 0.0006, BH + y + 0.0006, -0.259, -0.2585, 0xb9b3a6, 9 + i)),
  ];
  digital.add(merged(paper, vc, 'plan-rolls'));
  // the scale model on the plan: a cedar Trex deck on short posts, the built-in bench along its back and left, two steps
  const DK = { x: -1.0, z: 0.3, w: 0.36, d: 0.24, y: BH + 0.004 };
  const deck = [bx(-0.18, 0.18, 0.018, 0.034, -0.12, 0.12, 0x6b4a33, 1)];
  for (const x of [-0.165, 0, 0.165]) for (const z of [-0.105, 0.105]) deck.push(bx(x - 0.008, x + 0.008, 0, 0.018, z - 0.008, z + 0.008, 0x5a3f2c, 2));
  const CEDAR = [0xb9773f, 0xc48549, 0xb06c38];
  for (let i = 0; i < 12; i++) deck.push(bx(-0.18, 0.18, 0.034, 0.042, -0.12 + i * 0.02 + 0.001, -0.12 + i * 0.02 + 0.019, CEDAR[i % 3], 10 + i));
  deck.push(
    bx(-0.18, 0.18, 0.075, 0.085, -0.12, -0.07, 0xc48549, 30), bx(-0.18, -0.13, 0.075, 0.085, -0.07, 0.07, 0xb9773f, 31),             // the seat: an L
    bx(-0.18, 0.18, 0.042, 0.075, -0.118, -0.108, 0xa9673a, 32), bx(-0.178, -0.168, 0.042, 0.075, -0.07, 0.07, 0xa9673a, 33),          // its skirt
    ...[-0.17, 0, 0.17].map((x, i) => bx(x - 0.006, x + 0.006, 0.042, 0.075, -0.082, -0.07, 0x8f5a34, 34 + i)),
    bx(-0.18, 0.18, 0.085, 0.13, -0.122, -0.112, 0xb06c38, 37),                                                                        // the back rest
    bx(0.07, 0.17, 0.0, 0.014, 0.12, 0.16, 0xb9773f, 38), bx(0.07, 0.17, 0.014, 0.028, 0.12, 0.14, 0xc48549, 39),                      // the steps
  );
  const deckModel = merged(deck, vcFine, 'deck-model'); put(digital, deckModel, DK.x, DK.y, DK.z);
  // the laptop, open, its screen showing the board map
  const LAP = { x: -1.2, z: -0.25, w: 0.44, d: 0.3 };
  const laptop = grp('laptop', digital); laptop.position.set(LAP.x, BH, LAP.z);
  laptop.add(merged([
    bx(-0.22, 0.22, 0, 0.016, -0.15, 0.15, 0xcfd4d6, 1), bx(-0.19, 0.19, 0.016, 0.018, -0.12, 0.03, 0x3a3d42, 2), bx(-0.06, 0.06, 0.016, 0.018, 0.055, 0.13, 0xb7bdc0, 3),
  ], vcFine, 'laptop-base'));
  const lid = grp('laptop-lid', laptop); lid.position.set(0, 0.016, -0.15); lid.rotation.x = -0.36;
  lid.add(merged([bx(-0.22, 0.22, 0, 0.29, -0.012, 0, 0xcfd4d6, 1), bx(-0.205, 0.205, 0.012, 0.278, 0, 0.002, 0x1f2325, 2)], vcFine, 'laptop-screen-back'));
  const screen = msh(new THREE.PlaneGeometry(0.39, 0.245), sheet(ownTex(screenTex()), { glow: [0x9fe2e4, 0.14], cast: 0.3, mottle: 0.2 }), 'laptop-screen');
  screen.castShadow = false; put(lid, screen, 0, 0.145, 0.0035);
  // the coordination puck: a dark disc, a teal ring, a gold core, three points on the ring, a glow on the bench
  const PUCK = { x: -0.8, z: -0.1 };
  const puck = grp('ai-puck', digital); puck.position.set(PUCK.x, BH, PUCK.z);
  const puckBody = merged([cyl(0.085, 0.09, 0.034, 0, 0.017, 0, 0x2f3236, 1, 28)], vcFine, 'puck-body'); puck.add(puckBody); curved.push(puckBody);
  const ringMat = wash(0x19a7b5, { glow: [0x5fd6dc, 0.55], gran: 0.3, mottle: 0.4, gaps: 0, pool: 0.4 });
  const goldMat = wash(0xd4a853, { glow: [0xf4c25a, 0.6], gran: 0.3, mottle: 0.4, gaps: 0, pool: 0.4 });
  const ring = msh(new THREE.CylinderGeometry(0.072, 0.072, 0.005, 28), ringMat, 'puck-ring'); ring.castShadow = false; put(puck, ring, 0, 0.0365, 0);
  const core = msh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 20), goldMat, 'puck-core'); core.castShadow = false; put(puck, core, 0, 0.041, 0);
  puck.add(merged([
    cyl(0.058, 0.058, 0.0052, 0, 0.0368, 0, 0x2f3236, 1, 24),
    ...[0, 1, 2].flatMap((i) => { const a = 0.5 + (i * Math.PI * 2) / 3, c = [0xfbf7ec, 0xf4c25a, 0x8fe0e4][i];
      return [cyl(0.011, 0.011, 0.009, Math.cos(a) * 0.066, 0.041, Math.sin(a) * 0.066, c, 2 + i, 10), rb(0.036, 0.003, 0.005, Math.cos(a) * 0.044, 0.0395, Math.sin(a) * 0.044, c, 5 + i, [-a, 0, 0])]; }),
  ], vcFine, 'puck-points'));
  const puckGlow = glowDecal(0x35c6d0, 0.3, 0.6); puckGlow.rotation.x = -Math.PI / 2; puckGlow.name = 'puck-glow'; put(digital, puckGlow, PUCK.x, BH + 0.004, PUCK.z);
  const setPuck = (v) => { live.puck = v; puckGlow.userData.wash = v * washAll; puckGlow.scale.setScalar(0.7 + 0.5 * v); core.position.y = 0.041 + 0.012 * v; };

  // ---------------- 4. design and make: the P1S, and the ghost of the K1 ----------------
  const printer = grp('p1s-printer', lab); printer.position.set(-2.0, BH, -0.25);
  const PW = 0.28, PD = 0.28, PH = 0.66, NOZ = 0.465, PART_H = 0.1;
  const post = (sx, sz, id) => bx(sx > 0 ? PW - 0.035 : -PW, sx > 0 ? PW : -PW + 0.035, 0.08, 0.6, sz > 0 ? PD - 0.035 : -PD, sz > 0 ? PD : -PD + 0.035, CHAR, id);
  printer.add(merged([
    bx(-PW, PW, 0.012, 0.08, -PD, PD, CHAR, 1), post(-1, -1, 2), post(1, -1, 3), post(-1, 1, 4), post(1, 1, 5),
    bx(-PW, PW, 0.6, PH, -PD, -PD + 0.04, CHAR, 6), bx(-PW, PW, 0.6, PH, PD - 0.04, PD, CHAR, 7),
    bx(-PW, -PW + 0.04, 0.6, PH, -PD + 0.04, PD - 0.04, CHAR, 8), bx(PW - 0.04, PW, 0.6, PH, -PD + 0.04, PD - 0.04, CHAR, 9),
    bx(-PW + 0.035, PW - 0.035, 0.08, 0.6, -PD, -PD + 0.012, 0x2a2c30, 10),
    bx(-PW, -PW + 0.012, 0.08, 0.6, -PD + 0.035, PD - 0.035, 0x2a2c30, 11), bx(PW - 0.012, PW, 0.08, 0.6, -PD + 0.035, PD - 0.035, 0x2a2c30, 12),
    bx(-PW + 0.05, -PW + 0.18, 0.61, 0.65, PD, PD + 0.006, 0x59616a, 13), bx(-PW + 0.065, -PW + 0.12, 0.62, 0.64, PD + 0.006, PD + 0.008, 0x5fd6dc, 14),
    bx(PW - 0.085, PW - 0.07, 0.28, 0.4, PD, PD + 0.014, 0x1f2023, 15),                              // the door handle
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => bx(sx * 0.22 - 0.03, sx * 0.22 + 0.03, 0, 0.012, sz * 0.22 - 0.03, sz * 0.22 + 0.03, INK, 16 + i)),
    cyl(0.11, 0.11, 0.055, -PW - 0.045, 0.4, -0.02, TEAL, 20, 22, AX), cyl(0.118, 0.118, 0.006, -PW - 0.075, 0.4, -0.02, INK, 21, 22, AX),   // the filament spool on its side
    cyl(0.118, 0.118, 0.006, -PW - 0.015, 0.4, -0.02, INK, 22, 22, AX),
    ...[-0.2, 0.2].map((x, i) => cyl(0.008, 0.008, 0.52, x, 0.34, -PD + 0.05, 0xc5cfd1, 23 + i, 8)),   // the bed's rods
    bx(-PW + 0.03, -PW + 0.05, 0.54, 0.56, -PD + 0.04, PD - 0.05, 0x8d949a, 25), bx(PW - 0.05, PW - 0.03, 0.54, 0.56, -PD + 0.04, PD - 0.05, 0x8d949a, 26),
  ], vc, 'p1s-frame'));
  // inside: warm light on the liner, the lamp bar under the front of the top frame
  const warm = wash(0xf0d7a0, { glow: [0xf8dc97, 0.6], gran: 0.3, mottle: 0.5, gaps: 0.1, pool: 0.3, cast: 0.3 });
  const liner = merged([
    bx(-PW + 0.036, PW - 0.036, 0.08, 0.6, -PD + 0.012, -PD + 0.016),
    bx(-PW + 0.012, -PW + 0.016, 0.08, 0.6, -PD + 0.036, PD - 0.036), bx(PW - 0.016, PW - 0.012, 0.08, 0.6, -PD + 0.036, PD - 0.036),
    bx(-PW + 0.03, PW - 0.03, 0.08, 0.084, -PD + 0.03, PD - 0.03),
    bx(-0.2, 0.2, 0.585, 0.6, PD - 0.075, PD - 0.045),
  ], warm, 'p1s-interior');
  liner.castShadow = false; printer.add(liner);
  // the bed (it drops as the part grows) with its warm plate and the orange bracket being printed
  const bed = grp('p1s-bed', printer);
  bed.add(merged([bx(-0.21, 0.21, -0.03, -0.012, -0.21, 0.21, 0x3a3d42, 1)], vcFine, 'p1s-bed-carriage'));
  const plate = msh(new THREE.BoxGeometry(0.4, 0.012, 0.4), wash(0xd2ac52, { glow: [0xf4c25a, 0.35], gran: 0.8, mottle: 0.9, scale: 3, gaps: 0.1, cast: 0.4 }), 'p1s-plate');
  plate.castShadow = false; put(bed, plate, 0, -0.006, 0);
  const part = grp('printed-bracket', bed);
  part.add(merged([
    bx(-0.06, 0.06, 0, 0.022, -0.03, 0.03, ORANGE, 1), bx(-0.06, -0.03, 0.022, PART_H, -0.03, 0.03, ORANGE, 2), bx(-0.03, 0.025, 0.068, PART_H, -0.03, 0.03, ORANGE, 3),
    bx(0.085, 0.125, 0, 0.034, -0.02, 0.02, ORANGE, 4),
  ], vcFine, 'printed-bracket-mesh'));
  // the XY gantry: a rail that runs front to back, the head on it runs side to side
  const railX = grp('p1s-x-rail', printer);
  railX.add(merged([bx(-PW + 0.05, PW - 0.05, 0.535, 0.56, -0.014, 0.014, 0x8d949a, 1)], vcFine, 'p1s-rail'));
  const head = grp('p1s-head', railX);
  head.add(merged([
    bx(-0.04, 0.04, 0.49, 0.585, -0.03, 0.05, 0x4b4f55, 1), bx(-0.028, 0.028, 0.505, 0.56, 0.05, 0.054, 0x8d949a, 2),
    cyl(0.004, 0.012, 0.025, 0, NOZ + 0.0125, 0.01, 0xc49c4a, 3, 10),
  ], vcFine, 'p1s-head-mesh'));
  const door = msh(new THREE.BoxGeometry(2 * PW - 0.07, 0.52, 0.008), glass(), 'p1s-door'); door.castShadow = false; put(printer, door, 0, 0.34, PD - 0.004);
  const lidGlass = msh(new THREE.BoxGeometry(2 * PW - 0.08, 0.006, 2 * PD - 0.08), glass(), 'p1s-top-glass'); lidGlass.castShadow = false; put(printer, lidGlass, 0, PH - 0.012, 0);
  // p: how much of the bracket is printed. The head rasters as p moves and parks at the back left when it is done.
  const setPrint = (p) => {
    live.print = p;
    const park = ease.smooth(seg01(p, 0.94, 1)), ph = p * 60;
    bed.position.y = NOZ - 0.002 - PART_H * p;
    part.scale.y = Math.max(0.02, p);
    head.position.x = lerp(-0.02 + 0.05 * Math.sin(ph), -0.15, park);
    railX.position.z = lerp(0.012 * Math.sin(ph * 0.23 + 1), -0.12, park);
  };

  // the K1: backed, not delivered. Boxes of see-through wash with drawn edges, on a dashed footprint, a tag on its front
  const ghost = grp('k1-cnc-ghost', lab); ghost.position.set(1.96, BH, -0.25);
  const GW = 0.33, GD = 0.28;
  const ghostMat = wash(0x7fa6aa, { opacity: 0.15, transparent: true, side: THREE.DoubleSide, edge: [2.4, 1, 1.4], rim: [8, 0.32], mottle: 0.9, gran: 0.3, scale: 0.8, pool: 1, gaps: 0, cast: 0 });
  const ghostMesh = merged([
    bx(-GW, GW, 0.004, 0.08, -GD, GD),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => bx(sx > 0 ? GW - 0.03 : -GW, sx > 0 ? GW : -GW + 0.03, 0.08, 0.56, sz > 0 ? GD - 0.03 : -GD, sz > 0 ? GD : -GD + 0.03)),
    bx(-GW, GW, 0.56, 0.6, -GD, GD),
    bx(-0.2, -0.15, 0.08, 0.46, -0.13, -0.05), bx(0.15, 0.2, 0.08, 0.46, -0.13, -0.05), bx(-0.2, 0.2, 0.4, 0.47, -0.14, -0.04),   // the bridge
    bx(-0.05, 0.05, 0.24, 0.46, -0.04, 0.05), bx(-0.02, 0.02, 0.17, 0.24, -0.01, 0.03),                                          // the spindle
    bx(-0.17, 0.17, 0.1, 0.13, -0.02, 0.14), bx(-0.2, -0.17, 0.08, 0.2, 0.0, 0.12), bx(0.17, 0.2, 0.08, 0.2, 0.0, 0.12),          // the tilting cradle
    bx(-0.06, 0.06, 0.13, 0.16, 0.0, 0.12),                                                                                       // the turntable
  ], ghostMat, 'k1-ghost-mesh');
  ghostMesh.castShadow = false; ghostMesh.receiveShadow = false; ghost.add(ghostMesh);
  const dashes = [];
  for (let i = 0; i < 7; i++) {
    const x = -GW - 0.04 + 0.02 + i * ((2 * GW + 0.08) / 7);
    for (const z of [-GD - 0.04, GD + 0.04]) dashes.push(bx(x, x + 0.055, 0.001, 0.003, z - 0.005, z + 0.005, 0x4f6266, 1));
  }
  for (let i = 0; i < 6; i++) {
    const z = -GD - 0.04 + 0.02 + i * ((2 * GD + 0.08) / 6);
    for (const x of [-GW - 0.04, GW + 0.04]) dashes.push(bx(x - 0.005, x + 0.005, 0.001, 0.003, z, z + 0.055, 0x4f6266, 1));
  }
  const footprint = merged(dashes, VC({ ink: 0, gaps: 0, pool: 0, mottle: 0.3, lowEdge: 0 }), 'k1-footprint'); footprint.castShadow = false; ghost.add(footprint);
  const k1TagTex = ownTex(tagTex());
  const tag = grp('k1-tag', ghost); tag.position.set(-0.13, 0.33, GD + 0.012); tag.rotation.z = -0.07;
  put(tag, msh(new THREE.BoxGeometry(0.25, 0.156, 0.006), sheet(k1TagTex, { mottle: 0.5 }), 'k1-tag-card'), 0, 0, 0);
  tag.add(merged([rb(0.004, 0.2, 0.004, -0.085, 0.15, 0, 0x8a6a4a, 1, [0, 0, -0.12])], vcFine, 'k1-tag-string'));
  // the same tag again on the end that faces down the bench, where the Design & Make view reads it
  const tagSide = grp('k1-tag-side', ghost); tagSide.position.set(-GW - 0.012, 0.36, 0.02); tagSide.rotation.set(0, -Math.PI / 2, 0.06);
  put(tagSide, msh(new THREE.BoxGeometry(0.3, 0.188, 0.006), sheet(k1TagTex, { mottle: 0.5 }), 'k1-tag-side-card'), 0, 0, 0);
  // v: 0 = an ink sketch of the machine, 1 = its pale wash is in as well. It never gets more solid than that.
  const setGhost = (v) => { live.ghost = v; ghostMesh.userData.wash = v * washAll; };

  // ---------------- 5. the proving-ground tray ----------------
  const tray = grp('proving-tray', lab);
  const TR = { x0: 1.42, x1: 2.3, z0: 0.11, z1: 0.57, y: BH };
  const cellX = (i) => TR.x0 + 0.11 + i * 0.22, ZF = 0.455, ZB = 0.225, ty = TR.y + 0.012;
  const trayParts = [
    bx(TR.x0, TR.x1, TR.y, ty, TR.z0, TR.z1, 0x8d999c, 1),
    bx(TR.x0, TR.x1, ty, ty + 0.03, TR.z0, TR.z0 + 0.012, 0x6f7c80, 2), bx(TR.x0, TR.x1, ty, ty + 0.03, TR.z1 - 0.012, TR.z1, 0x6f7c80, 3),
    bx(TR.x0, TR.x0 + 0.012, ty, ty + 0.03, TR.z0 + 0.012, TR.z1 - 0.012, 0x6f7c80, 4), bx(TR.x1 - 0.012, TR.x1, ty, ty + 0.03, TR.z0 + 0.012, TR.z1 - 0.012, 0x6f7c80, 5),
    ...[1, 2, 3].map((i) => bx(TR.x0 + i * 0.22 - 0.004, TR.x0 + i * 0.22 + 0.004, ty, ty + 0.018, TR.z0 + 0.012, TR.z1 - 0.012, 0x6f7c80, 5 + i)),
    bx(TR.x0 + 0.012, TR.x1 - 0.012, ty, ty + 0.018, 0.336, 0.344, 0x6f7c80, 9),
  ];
  tray.add(merged(trayParts, vc, 'tray'));
  const props = [
    // the notched trowel: blade, teeth along its far edge, shank, wooden handle
    rb(0.17, 0.004, 0.085, cellX(0), ty + 0.004, ZF + 0.01, 0xc5cfd1, 1, [0.3, 0, 0]),
    ...[0, 1, 2, 3, 4, 5].map((i) => rb(0.011, 0.004, 0.012, cellX(0) - 0.068 + i * 0.027 - 0.012, ty + 0.004, ZF - 0.04 - (i * 0.027 - 0.068) * 0.31, 0xc5cfd1, 2 + i, [0.3, 0, 0])),
    rb(0.012, 0.012, 0.07, cellX(0) + 0.02, ty + 0.018, ZF + 0.035, 0x8d949a, 9, [0.3, -0.35, 0]),
    cyl(0.015, 0.013, 0.1, cellX(0) + 0.035, ty + 0.045, ZF + 0.075, 0xb48a52, 10, 10, [0.3, Math.PI / 2 - 0.25, 0]),
    // subway tile: a stack of whites, a sage one on top, turned
    ...[0, 1, 2, 3, 4].map((i) => bx(cellX(1) - 0.078 + (i % 2) * 0.006, cellX(1) + 0.072 + (i % 2) * 0.006, ty + i * 0.016, ty + i * 0.016 + 0.014, ZF - 0.04, ZF + 0.035, 0xf3f0ea, 12 + i)),
    rb(0.15, 0.014, 0.075, cellX(1), ty + 0.087, ZF, 0x8fae9a, 18, [0.32, 0, 0]),
    // the orange membrane roll with a flap run out in front of it
    cyl(0.052, 0.052, 0.16, cellX(2), ty + 0.052, ZF - 0.03, 0xee8b45, 20, 18, AX), cyl(0.02, 0.02, 0.164, cellX(2), ty + 0.052, ZF - 0.03, 0x6b4a33, 21, 10, AX),
    bx(cellX(2) - 0.08, cellX(2) + 0.08, ty, ty + 0.003, ZF + 0.0, ZF + 0.09, 0xf09a58, 22),
    // the brass shower valve body: a core, two ports, the mixing stem
    cyl(0.036, 0.036, 0.07, cellX(3), ty + 0.045, ZF, 0xc49c4a, 24, 14), cyl(0.019, 0.019, 0.17, cellX(3), ty + 0.04, ZF, 0xc49c4a, 25, 12, AX),
    cyl(0.019, 0.019, 0.08, cellX(3), ty + 0.04, ZF - 0.05, 0xb48b3e, 26, 12, AZ), cyl(0.013, 0.013, 0.045, cellX(3), ty + 0.1, ZF, 0xd9b765, 27, 10),
    cyl(0.024, 0.024, 0.012, cellX(3), ty + 0.086, ZF, 0xb48b3e, 28, 12),
    // back row: microcement swatches, a tape measure, a hand tally counter (it reads zero)
    ...[0xb9ad96, 0xd8cab4, 0xa3978c].map((c, i) => bx(cellX(0) - 0.085 + i * 0.058, cellX(0) - 0.035 + i * 0.058, ty, ty + 0.012, ZB - 0.06, ZB + 0.06, c, 30 + i)),
    bx(cellX(1) - 0.045, cellX(1) + 0.045, ty, ty + 0.07, ZB - 0.02, ZB + 0.03, 0xf2c230, 34), bx(cellX(1) + 0.045, cellX(1) + 0.075, ty + 0.004, ty + 0.012, ZB - 0.008, ZB + 0.012, 0xc5cfd1, 35),
    cyl(0.04, 0.04, 0.05, cellX(2), ty + 0.04, ZB, 0xc5cfd1, 36, 16, AZ), bx(cellX(2) - 0.026, cellX(2) + 0.026, ty + 0.03, ty + 0.05, ZB + 0.025, ZB + 0.027, 0xfbf7ec, 37),
    ...[0, 1, 2, 3].map((i) => bx(cellX(2) - 0.021 + i * 0.012, cellX(2) - 0.015 + i * 0.012, ty + 0.034, ty + 0.046, ZB + 0.027, ZB + 0.028, INK, 38)),
    cyl(0.012, 0.012, 0.03, cellX(2), ty + 0.092, ZB, 0x4a4c4f, 39, 8),
  ];
  const trayProps = merged(props, vcFine, 'tray-props'); tray.add(trayProps);
  // the reliability dial, leaning back on its stand at the back right of the tray
  const dial = grp('reliability-dial', tray); dial.position.set(cellX(3), ty, ZB - 0.02);
  dial.add(merged([bx(-0.07, 0.07, 0, 0.03, -0.05, 0.05, CHAR, 1), bx(-0.012, 0.012, 0.03, 0.08, -0.03, -0.006, CHAR, 2)], vcFine, 'dial-stand'));
  const dialHead = grp('dial-head', dial); dialHead.position.set(0, 0.155, -0.005); dialHead.rotation.x = -0.32;
  const bezel = merged([cyl(0.1, 0.1, 0.034, 0, 0, 0, 0x2f6d72, 1, 28, AZ)], vcFine, 'dial-bezel'); dialHead.add(bezel); curved.push(bezel);
  const face = msh(new THREE.CircleGeometry(0.088, 32), sheet(ownTex(dialTex()), { mottle: 0.2, gaps: 0, pool: 0, border: 0 }), 'dial-face'); face.castShadow = false; put(dialHead, face, 0, 0, 0.0175);
  const needle = grp('dial-needle', dialHead); needle.position.z = 0.02;
  needle.add(merged([bx(-0.0035, 0.0035, -0.016, 0.07, 0, 0.003, 0xd2453a, 1), cyl(0.011, 0.011, 0.006, 0, 0, 0.002, INK, 2, 12, AZ)], vcFine, 'dial-needle-mesh'));
  // f: where the needle points along the scale, 0 (the first tick) to 1
  const setDial = (f) => { live.dial = f; needle.rotation.z = -(DIAL.a0 + DIAL.sweep * f + Math.PI / 2); };

  // ---------------- 6. the founders, and the coffee shop down the street ----------------
  const crew = grp('founders', lab);
  const angelo = makeMini('angelo', { pose: 'hold-folder', tall: true }); angelo.position.set(2.86, 0, 0.55); angelo.rotation.y = -0.35;
  const stan = makeMini('stan', { pose: 'hold-tablet', tall: true }); stan.position.set(3.45, 0, 0.26); stan.rotation.y = -0.5;
  crew.add(angelo, stan);
  const people = addMinis(stage, [angelo, stan], { seconds: 5 });
  // a main-street counter: wall, window, door, a striped awning, the counter with its machine and cups. Pale and
  // see-through (a transparent wash draws no ink), so it stays a soft silhouette; it is only painted in on `crew`.
  const shop = grp('coffee-shop', lab); shop.position.set(6.2, 0, -1.9); shop.rotation.y = -0.3;
  const AW = [0x7fb1b3, 0xf3efe4];
  const shopMesh = merged([
    bx(-1.5, 1.5, 0, 2.7, -0.5, -0.42, 0xe3d8c6, 1), bx(-1.6, 1.6, 2.7, 2.86, -0.56, -0.36, 0xb9b0a2, 2),
    bx(-1.2, 0.3, 1.0, 2.0, -0.42, -0.4, 0xc5dad6, 3), bx(0.55, 1.25, 0, 2.05, -0.42, -0.4, 0x7fb1b3, 4),
    bx(-1.25, 0.35, 0, 1.0, -0.05, 0.4, 0xcdb28d, 5), bx(-1.3, 0.4, 1.0, 1.06, -0.1, 0.45, 0xa98a66, 6),
    bx(-1.0, -0.45, 1.06, 1.42, 0.0, 0.3, 0xc3ccce, 7), bx(-0.9, -0.55, 1.42, 1.48, 0.04, 0.26, 0xa9b2b5, 8),
    ...[-0.25, -0.1, 0.07].map((x, i) => cyl(0.05, 0.038, 0.1, x, 1.11, 0.22, 0xfbf7ec, 9 + i, 10)),
    bx(-2.1, -1.75, 0, 0.75, 0.75, 0.8, 0xcdb28d, 12), cyl(0.17, 0.17, 0.04, 0.9, 0.62, 0.95, 0xa98a66, 13, 14), cyl(0.025, 0.025, 0.6, 0.9, 0.3, 0.95, 0x8f979b, 14, 8),
    ...[0, 1, 2, 3, 4, 5].map((i) => rb(0.5, 0.05, 1.0, -1.25 + i * 0.5, 2.3, 0.02, AW[i % 2], 15 + i, [0, 0.38, 0])),
    bx(-1.5, 1.5, 2.02, 2.14, 0.45, 0.48, 0x7fb1b3, 21),
    cyl(0.3, 0.3, 0.05, 1.72, 2.4, 0.1, 0xf3efe4, 22, 20, AX), bx(1.5, 1.72, 2.68, 2.72, 0.08, 0.12, 0x8f979b, 23),
  ], VC({ opacity: 0.88, mottle: 1.1, gaps: 0.2, scale: 0.6, gran: 0.8 }), 'coffee-shop-mesh');
  shopMesh.castShadow = false; shopMesh.receiveShadow = false; shop.add(shopMesh);
  const shopLampGlow = glowDecal(0xf5bf5b, 1.35, 0.52);
  shopLampGlow.name = 'coffee-shop-lamp-glow';
  shopLampGlow.castShadow = false;
  shopLampGlow.receiveShadow = false;
  shopLampGlow.userData.noPick = true;
  shopLampGlow.raycast = () => {};
  shopLampGlow.visible = false;
  put(shop, shopLampGlow, -0.45, 1.48, -0.36);
  const syncLampGlows = () => {
    for (const g of benchLampGlows) {
      g.visible = lampOn;
      g.userData.wash = lampOn ? washAll : 0;
    }
    shopLampGlow.visible = lampOn && live.shop > 0.001;
    shopLampGlow.userData.wash = lampOn ? live.shop * washAll : 0;
  };
  const setShop = (v) => {
    live.shop = v;
    shop.visible = v > 0.001;
    shopMesh.userData.wash = v * washAll;
    shopLampGlow.visible = lampOn && v > 0.001;
    shopLampGlow.userData.wash = lampOn ? v * washAll : 0;
  };

  for (const m of curved) addHull(m, 1.3);

  // ---------------- state: every moving thing is a number; a beat is a set of them ----------------
  const live = { arm: 0, print: 0.4, dial: 0, puck: 0.45, ghost: 0.55, shop: 0 };
  let washAll = 1;                                              // the opener's paint-in (the glow, the ghost and the shop keep their own share of it)
  const SET = { arm: setArms, print: setPrint, dial: setDial, puck: setPuck, ghost: setGhost, shop: setShop };
  const REST = { arm: 0, print: 0.4, dial: 0, puck: 0.45, ghost: 0.55, shop: 0 };
  const STATE = {
    bench: { ...REST }, arm: { ...REST, arm: 1 }, digital: { ...REST, puck: 1 }, make: { ...REST, print: 1, ghost: 1 },
    proving: { ...REST }, crew: { ...REST, shop: 1 },
  };
  const BASE_POSE = [[angelo, 'hold-folder'], [stan, 'hold-tablet']];
  const restPoses = () => { for (const [f, p] of BASE_POSE) if (f.userData.mini.pose !== p) f.userData.mini.setPose(p, { t: 0 }); };
  const snapTo = (name) => { const S = STATE[name]; for (const k of Object.keys(SET)) SET[k](S[k]); restPoses(); };

  // one seed for every wash, with the whole model showing and at rest (DESIGN-SPEC 2.4)
  shop.visible = true; traceLine.visible = true;
  snapTo('bench'); shop.visible = true;
  seedWash(stage.scene);
  snapTo('bench');

  // ---------------- camera: each beat is fitted to its own bounds inside the free part of the stage ----------------
  const rig = new CameraRig(stage);
  const B3 = (x0, x1, y0, y1, z0, z1) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
  // fov, fill and maxH are [desktop, phone]
  const CAM = {
    bench:   { box: B3(-2.45, 3.85, 0, 2.15, -0.75, 0.75), yaw: -14, pitch: 10, fov: [24, 30], fill: [0.98, 0.98], maxH: [0.78, 0.92] },
    arm:     { box: B3(-0.64, 1.4, BH - 0.05, BH + 1.09, -0.62, 0.48), yaw: 14, pitch: 16, fov: [26, 32], fill: [0.9, 0.96], maxH: [0.8, 0.94] },
    digital: { box: B3(-1.7, -0.62, BH - 0.04, BH + 0.36, -0.52, 0.6), yaw: -16, pitch: 24, fov: [26, 32], fill: [0.9, 0.96], maxH: [0.66, 0.9] },
    make:    { box: B3(-2.42, 2.34, BH - 0.05, BH + 0.74, -0.55, 0.1), yaw: -60, pitch: 12, fov: [36, 40], fill: [0.98, 0.98], maxH: [0.7, 0.9] },
    proving: { box: B3(1.38, 2.34, BH - 0.04, BH + 0.3, 0.06, 0.6), yaw: 16, pitch: 27, fov: [26, 32], fill: [0.88, 0.96], maxH: [0.6, 0.86] },
    crew:    { box: B3(2.35, 7.75, 0, 2.95, -2.5, 0.9), yaw: -4, pitch: 8, fov: [24, 30], fill: [0.94, 0.98], maxH: [0.76, 0.92] },
  };
  const freeRect = () => {
    const W = stage.width, H = stage.height;
    const sr = stageEl.getBoundingClientRect(), strip = stageEl.querySelector('[data-labs-stations]'), pr = strip ? strip.getBoundingClientRect() : null;
    // the station pills sit along the bottom of the picture: the model stays above them
    const floor = (y) => (pr && pr.height > 0 && pr.top - sr.top > H * 0.5 ? Math.min(y, pr.top - sr.top - 6) : y);
    if (isPhone()) return { x0: 10, x1: W - 10, y0: 44, y1: floor(H - 14) };
    const beatsEl = section.querySelector('.beats'), br = beatsEl ? beatsEl.getBoundingClientRect() : null;
    const colR = br && br.width < W * 0.7 ? br.right - sr.left : Math.min(520, 0.4 * W) + 40;      // the card column's right edge
    return { x0: Math.min(W * 0.6, colR + 32), x1: W - 64, y0: 76, y1: floor(H - 28) };
  };
  const lastFit = {};
  const poseFor = (name) => {
    const C = CAM[name] || CAM.bench, i = isPhone() ? 1 : 0;
    const f = rig.fitPose(C.box, freeRect(), { yaw: C.yaw, pitch: C.pitch, fov: C.fov[i], fill: C.fill[i], maxH: C.maxH[i] });
    lastFit[name] = f.px;
    return f;
  };
  let cur = null;
  stage.onResize = () => {
    if (isPhone()) stage.look.deckle.set(5, 9, 5, 5); else stage.look.deckle.set(0, 20, 20, 16);
    world.fit(rig.restCamera(poseFor('bench')), { pivot: new THREE.Vector3(1.0, 0, 0) });
    rig.set(poseFor(cur || window.__dr.beat || 'bench'), true);
  };
  stage.resize();

  // ---------------- tweens on the stage loop (dt arrives already scaled by PACE) ----------------
  let tweens = [], settle = null, clock = 0;
  const tw = (t0, dur, fn, curve = ease.inOut) => { tweens.push({ t0: clock + t0, dur, fn, curve }); };
  stage.onFrame((dt) => {
    clock += dt;
    if (!tweens.length) return false;
    if (!motionNow()) { flush(); return false; }
    tweens = tweens.filter((t) => { if (clock < t.t0) return true; const k = clamp((clock - t.t0) / t.dur, 0, 1); t.fn(t.curve(k), k); return k < 1; });
    stage.shadowsDirty();
    if (!tweens.length && settle) { const s = settle; settle = null; s(); }
    return true;
  });
  const flush = () => { const list = tweens; tweens = []; for (const t of list) t.fn(1, 1); if (settle) { const s = settle; settle = null; s(); } };
  const run = () => new Promise((res) => { settle = res; if (!tweens.length) { settle = null; res(); } stage.invalidate(); });

  // ---------------- show a beat ----------------
  function show(name, snap) {
    if (stage.disposed || !STATE[name]) return Promise.resolve();
    flush();
    const prev = cur;
    cur = name;
    const animate = motionNow() && !snap && prev !== null && prev !== name;
    rig.set(poseFor(name), !animate);
    if (!animate) { snapTo(name); stage.shadowsDirty(); stage.invalidate(); return Promise.resolve(); }
    const A = { ...live }, B = STATE[name];
    const to = (a, b, x) => (x >= 1 ? b : lerp(a, b, x));          // a tween ends on its exact value
    // the arms run their whole pick-and-trace once the camera is on its way; leaving, they go back to rest quickly
    if (B.arm > A.arm) tw(0.4, 4.4 * (B.arm - A.arm), (x) => setArms(to(A.arm, B.arm, x)), linear);
    else if (B.arm < A.arm) tw(0, 0.9, (x) => setArms(to(A.arm, B.arm, x)));
    // the print runs to the end of the bracket; leaving, the part is back to its half-printed state
    if (B.print > A.print) tw(0.5, 6 * (B.print - A.print), (x) => setPrint(to(A.print, B.print, x)), linear);
    else if (B.print < A.print) tw(0, 0.6, (x) => setPrint(to(A.print, B.print, x)));
    for (const k of ['puck', 'ghost']) if (B[k] !== A[k]) tw(0.3, 1.0, (x) => SET[k](to(A[k], B[k], x)));
    if (B.shop !== A.shop) tw(B.shop ? 0.5 : 0, B.shop ? 1.3 : 0.4, (x) => setShop(to(A.shop, B.shop, x)), ease.out);
    // the needle is tried and comes back to zero: nothing is claimed yet
    if (name === 'proving') tw(0.6, 2.2, (x, k) => setDial(k >= 1 ? 0 : 0.46 * Math.sin(Math.PI * k) ** 2 * (1 - 0.3 * k)), linear);
    else if (A.dial !== 0) tw(0, 0.3, (x) => setDial(to(A.dial, 0, x)));
    // Angelo waves once, then takes his folder up again
    if (name === 'crew') {
      let waved = false;
      tw(0.7, 0.05, () => { if (!waved) { waved = true; angelo.userData.mini.setPose('wave', { t: 0.45 }); people.wake(5); } }, linear);
      tw(2.4, 0.05, (x, k) => { if (k >= 1) angelo.userData.mini.setPose('hold-folder', { t: 0.5 }); }, linear);
    } else restPoses();
    return run();
  }

  // the opener: the workshop drawn in ink, then painted (motion on, not on the low tier)
  const paintAll = (x) => { washAll = x; setWash(lab, x); setPuck(live.puck); setGhost(live.ghost); setShop(live.shop); syncLampGlows(); };
  world.ready.then(() => {
    if (stage.disposed || !motionNow() || (cur && cur !== 'bench')) return;
    paintAll(0);
    stage.invalidate();
    tw(0.1, 0.85, (x) => paintAll(x), ease.out);
    stage.invalidate();
  });

  // lighting mood switching: morning, afternoon, lamp (zero ongoing frames once settled)
  const setMood = (name) => {
    if (stage.disposed) return;
    const key = Object.hasOwn(MOODS, name) ? name : 'morning';
    const m = MOODS[key];
    curMood = key;
    lampOn = !!m.lamp;
    stage.setSun({ dir: m.dir, radius: 5.2, center: [0.9, 0.6, 0] });
    U.uSkyTint.value.set(...m.sky);
    U.uGroundTint.value.set(...m.ground);
    U.uGlazeS.value.set(...m.glazeS);
    syncLampGlows();
    stage.shadowsDirty();
    stage.invalidate();
  };
  setMood(initMood);

  // click-to-inspect station raycasting: short clicks (< 6 px travel) select a station; drag-to-orbit never jumps
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let downActive = false, dragged = false, downId = null, downX = 0, downY = 0;
  const isVisibleInLab = (obj) => {
    for (let o = obj; o && o !== lab; o = o.parent) if (!o.visible) return false;
    return true;
  };
  const stationForHit = (obj) => {
    for (let o = obj; o && o !== lab; o = o.parent) {
      if (o.name && Object.hasOwn(STATION_MAP, o.name)) return STATION_MAP[o.name];
    }
    return null;
  };
  const onPointerDown = (e) => {
    if (stage.disposed || e.button > 0 || downActive) return;
    downActive = true;
    dragged = false;
    downId = e.pointerId;
    downX = e.clientX;
    downY = e.clientY;
  };
  const onPointerMove = (e) => {
    if (!downActive || (downId !== null && e.pointerId !== undefined && e.pointerId !== downId)) return;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) >= 6) dragged = true;
  };
  const onPointerCancel = (e) => {
    if (!downActive || (downId !== null && e.pointerId !== undefined && e.pointerId !== downId)) return;
    downActive = false;
    dragged = false;
    downId = null;
  };
  const onPointerUp = (e) => {
    if (!downActive) return;
    if (downId !== null && e.pointerId !== undefined && e.pointerId !== downId) return;
    const wasDragged = dragged;
    downActive = false;
    dragged = false;
    downId = null;
    if (stage.disposed || e.button > 0) return;
    if (wasDragged || Math.hypot(e.clientX - downX, e.clientY - downY) >= 6) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerNdc.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    stage.camera.updateMatrixWorld();
    raycaster.setFromCamera(pointerNdc, stage.camera);
    const hits = raycaster.intersectObjects(lab.children, true);
    for (const hit of hits) {
      const obj = hit.object;
      if (!obj || (obj.userData && (obj.userData.nprHull || obj.userData.noPick))) continue;
      if (!isVisibleInLab(obj)) continue;
      const name = stationForHit(obj);
      if (name) {
        section.dispatchEvent(new CustomEvent('dr:select', { detail: { name } }));
        break;
      }
    }
  };
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerCancel);
  // lookAround captures the pointer on stageEl, redirecting pointerup there; the latch ensures single-fire
  stageEl.addEventListener('pointermove', onPointerMove);
  stageEl.addEventListener('pointerup', onPointerUp);
  stageEl.addEventListener('pointercancel', onPointerCancel);

  // look around: hover leans the view, a sideways drag (mouse or finger) turns it and springs back. One set of pointer
  // listeners, on the stage; offsets only, so a beat's camera move never fights it. Vertical swipes still scroll the page.
  {
    let hint = stageEl.querySelector('.drag-hint');
    if (!hint) {
      hint = document.createElement('p');
      hint.className = 'drag-hint'; hint.setAttribute('aria-hidden', 'true'); hint.textContent = 'Drag to look around';
      stageEl.appendChild(hint);
    }
    lookAround(rig, stageEl, { hover: true, drag: true, touchDrag: true, maxYaw: 18, hint });
  }
  // a slow phone that has dropped everything it can gets the stills (DESIGN-SPEC 2.3)
  stage.onFrame(() => {
    if (stage.degraded === 2 && stage.slowFrames > 45) { if (typeof DRX().useStills === 'function') DRX().useStills(stageEl); stage.dispose(); }
    return false;
  });

  Object.assign(window.__dr, {
    stage, rig, world, ready: world.ready, standins: [], applyMood: setMood,
    lab: { root: lab, bench, armZone, digital, printer, ghost, tray, crew, shop },
    arms: { orange: armOrange, white: armWhite, solve: solveArm }, minis: { angelo, stan },
    live, set: SET, cams: CAM, fit: () => ({ free: freeRect(), box: lastFit[cur], W: stage.width, H: stage.height }),
  });
  const onBeat = (e) => {
    const d = e.detail || {}, p = show(d.name, d.snap);
    if (typeof d.wait === 'function') d.wait(p);
  };
  const onMood = (e) => {
    if (stage.disposed) return;
    const m = e && e.detail && e.detail.mood;
    if (typeof m === 'string' && Object.hasOwn(MOODS, m)) setMood(m);
  };
  const onHide = (e) => { if (!e.persisted) stage.dispose(); };
  section.addEventListener('dr:beat', onBeat);
  section.addEventListener('dr:mood', onMood);
  window.addEventListener('pagehide', onHide);
  stage.onDispose(() => {
    section.removeEventListener('dr:beat', onBeat);
    section.removeEventListener('dr:mood', onMood);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerCancel);
    stageEl.removeEventListener('pointermove', onPointerMove);
    stageEl.removeEventListener('pointerup', onPointerUp);
    stageEl.removeEventListener('pointercancel', onPointerCancel);
    window.removeEventListener('pagehide', onHide);
    U.uSkyTint.value.copy(defaultUniforms.sky);
    U.uGroundTint.value.copy(defaultUniforms.ground);
    U.uGlazeS.value.copy(defaultUniforms.glazeS);
    tweens = [];
    const resolvePending = settle;
    settle = null;
    if (resolvePending) resolvePending();
    createdTex.forEach((t) => t.dispose());
    stage.scene.remove(lab);
    const geos = new Set(), mats = new Set();
    lab.traverse((o) => {
      if (o.geometry) geos.add(o.geometry);
      if (o.userData && o.userData.nprHull) return;
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of ms) if (m) mats.add(m);
    });
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
    if (window.__dr && window.__dr.stage === stage) {
      for (const k of ['stage', 'rig', 'world', 'ready', 'standins', 'applyMood', 'lab', 'arms', 'minis', 'live', 'set', 'cams', 'fit']) delete window.__dr[k];
    }
  });
  show(window.__dr.beat, true);
  return stage;
});
