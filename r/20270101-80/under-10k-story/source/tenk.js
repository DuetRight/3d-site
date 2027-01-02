// tenk.js: an invented small bathroom for "Can you renovate a bathroom for under $10k in Seattle?". A refresh with the walls closed, then what a renovation opens, waterproofs and tiles.
// Room frame, metres: x from the left wall, y up, z from the far wall toward the door. Far wall = long side of the tub. Right wall = shower head, toilet, vanity.
import { THREE, add, bx, poly, rect, wall, floorPlane, room, onWall, M, washMap, runRoom, surface, wash } from './roomkit.js';
import { interactive, lifter, studs, spray } from './interact.js';
import { plumbing, inWall, feed } from './pipes.js';
import { tiles, deckTub } from './fixtures.js';
import { angledHead, showerValve, glassPanel, squareDrain, oldToilet, vanity, oldVanity, roundMirror, mirrorCabinet, vanityLight, shadeLight, oldTubTrim, niche } from './live/js/parts2.js';
import { story } from './story.js';

const W = 1.60, D = 2.40, H = 2.10, TZ = 0.80, TOP = 1.95, VZ = 1.90, CZ = 1.18, tt = 0.005, BOARD = 0.012;
const HEAD = { z: 0.40, y: 1.84 }, VALVE = { z: 0.40, y: 1.08 }, NI = [0.29, 0.63, 1.016, 1.4224], FALL = 0.03, CURB = 0.1;

function build() {
  const A = room(), m = M(), K = interactive(A), F = A.fix, S = { fresh: 0, open: 0, wet: 0, shower: 0, cover: 0 }, moves = [];
  const act = (id, o) => K.act(id, { speed: 0.62, solo: true, ...o, run: (k) => { S[id] = k; for (const f of moves) f(); } }), on = (f) => { moves.push(f); f(); };
  const late = (k) => Math.max(0, k * 2 - 1), early = (k) => Math.min(1, k * 2), part = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a)));
  const paint = m.paint(0xddcfb4), blue = m.paint(0xbfd3d8), lid = m.lid, wood = m.wood(0xd2a873), orange = surface('membrane', { color: 0xf09a58, settle: 0, mottle: 0.8 }), seam = wash(0xd8742f, { settle: 0, mottle: 0.8, gran: 0.6, pool: 0.2, gaps: 0, ink: 0.9 });
  const old4 = washMap(tiles(1.08, 1.08, { tw: 0.108, th: 0.108, g: 0.0045, shift: 0, tones: ['#e6d3b4', '#dfcaa8', '#ebdabf', '#dac4a1'], grout: '#a8967a' }), { settle: 0, mottle: 0.5 });
  const glaze = washMap(tiles(1.08, 1.08, { tw: 0.108, th: 0.108, g: 0.0035, shift: 0, tones: ['#fbfaf6', '#f7f6f1', '#fdfcf9', '#f5f4ee'], grout: '#dedbd2' }), { settle: 0, mottle: 0.4 });
  const new12 = washMap(tiles(1.22, 1.016, { tw: 0.305, th: 0.1016, g: 0.004, shift: 0.5, tones: ['#cfe1da', '#c3d9d1', '#d8e7e1', '#bcd4cb'], grout: '#f1eee6' }), { settle: 0, mottle: 0.5 });
  const oldF = washMap(tiles(1.08, 1.08, { tw: 0.108, th: 0.108, g: 0.0045, shift: 0, tones: ['#d8cdb7', '#cfc3ab', '#dfd5c2', '#c9bca2'], grout: '#aa9e88', seed: 9 }), { settle: 0, mottle: 0.5 });
  const mosaic = washMap(tiles(0.8, 0.8, { tw: 0.05, th: 0.05, g: 0.004, shift: 0, tones: ['#9fb3b4', '#94a9ab', '#a9bbbb', '#8ba1a3'], grout: '#dcd9d0', seed: 3 }), { settle: 0, mottle: 0.5 });
  const away = (g, at, dir, fn, far) => lifter(g, at, dir, fn, far), mid = { far: [W / 2, 1, 0], right: [W, 1, TZ / 2], left: [0, 1, TZ / 2] }, out = { far: [0, 0, 1], right: [-1, 0, 0], left: [1, 0, 0] }, len = { far: W, right: TZ, left: TZ }, at0 = { far: 0, right: W, left: 0 };
  const three = (fn, far = 0.5) => ['far', 'right', 'left'].map((s) => away(A[s], mid[s], out[s], (g) => fn(g, s), far));

  // ---------- the room, and the framing behind the wet walls ----------
  K.part('room', 'The room', 'An example room, drawn to explain the work.', () => {
    wall(A.left, 'left', poly(rect(-0.1, D, 0, H)), 0, paint); wall(A.right, 'right', poly(rect(TZ, D, 0, H)), W, paint);
    bx(A.ceil, lid, -0.1, W + 0.1, H, H + 0.05, -0.1, D, 0, false);
    bx(A.floor, m.backer, -0.1, W + 0.1, -0.1, -0.006, -0.1, D + 0.02); floorPlane(A.floor, W, TZ - 0.03, D, 0, oldF);
  });
  K.part('sub', 'Subfloor', 'The wood under the tub. You only see it once the tub is out.', () => { const w = m.wood(0xc79a66); for (let i = 0; i < 5; i++) bx(A.floor, w, i * W / 5 + 0.001, (i + 1) * W / 5 - 0.001, -0.006, 0, 0, TZ - 0.03, 0, false); }, { act: 'open', inside: true });
  K.part('frame', 'Framing behind the wall', 'Once demolition starts, hidden issues like mold or rotten framing can show up.', () => {
    const back = m.paint(0xe2d6bf), f = onWall(A.far, 'far', -BOARD), r = onWall(A.right, 'right', W + BOARD);
    studs(f, wood, back, { x0: 0, x1: W, y0: 0.038, y1: H - 0.038, at: [0.02, NI[0] - 0.022, NI[1] + 0.022, 1.06, 1.42, 1.58] }); studs(r, wood, back, { x0: 0, x1: TZ, y0: 0.038, y1: H - 0.038, at: [0.02, 0.24, 0.56, TZ - 0.02] });
    for (const [g, L] of [[f, W], [r, TZ]]) { bx(g, wood, 0, L, 0, 0.038, -0.089, -0.002, 0.001); bx(g, wood, 0, L, H - 0.038, H, -0.089, -0.002, 0.001); }
    bx(A.far, wood, W + 0.0005, W + 0.1, 0, H, -0.1, -0.0005, 0.001);
    for (const y of [NI[2] - 0.042, NI[3] + 0.004]) bx(f, wood, NI[0] - 0.003, NI[1] + 0.003, y, y + 0.038, -0.089, -0.002, 0.001);
  }, { act: 'open', inside: true });
  K.part('rot', 'Rotten framing', 'It has to be fixed before anything new goes over it.', () => {
    const d = wash(0x5d4733, { mottle: 1.5, gran: 1.1, scale: 2.2, pool: 0.5, gaps: 0.1, settle: 0 }), mold = wash(0x6b6f58, { mottle: 1.6, gran: 1.3, scale: 3, pool: 0.5, gaps: 0.35, settle: 0 }), f = onWall(A.far, 'far', -BOARD);
    for (const [x, h] of [[1.06, 0.26], [1.42, 0.44]]) bx(f, d, x - 0.0205, x + 0.0205, 0.036, h, -0.0895, 0.0005, 0.002); bx(f, d, 0.94, W - 0.002, -0.0005, 0.0395, -0.0895, 0.0005, 0.002);
    for (const [x0, x1, y0, y1] of [[1.09, 1.385, 0.05, 0.24], [1.445, 1.55, 0.05, 0.36]]) { const s = new THREE.Shape(), cx = (x0 + x1) / 2, cy = y0, a = (x1 - x0) / 2, b = y1 - y0; for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.PI, k = 0.8 + 0.14 * Math.sin(i * 0.62 + x0 * 9) + 0.05 * Math.sin(i * 1.3); s[i ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * a, cy + Math.sin(t) * b * k); } add(f, new THREE.ShapeGeometry(s), mold, 0, 0, -0.084, false); }
    const s = new THREE.Shape(); for (let i = 0; i < 72; i++) { const t = i / 72 * 2 * Math.PI, k = 0.86 + 0.08 * Math.sin(t * 3 + 1) + 0.05 * Math.sin(t * 7); s[i ? 'lineTo' : 'moveTo'](1.3 + Math.cos(t) * 0.27 * k, -(0.16 + Math.sin(t) * 0.155 * k)); } add(A.floor, new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), d, 0, 0.0015, 0, false);
  }, { act: 'open', inside: true });

  // ---------- what is there now: tile on board, a tub, old fixtures ----------
  let old, skin = [], tub, trim;
  K.part('oldtile', 'The old tile', 'If it is failing, or there is moisture under it, cosmetic work only hides the problem.', () => {
    old = three((g, s) => { if (s !== 'left') wall(g, s, poly(rect(0, len[s], 0, H)), at0[s], paint, BOARD); wall(g, s, poly(rect(0, len[s], 0, TOP)), at0[s], old4, tt, tt); });
  });
  // refinishing: the same tile and the same tub, coated. It is drawn strip by strip, the way it is sprayed
  K.part('glaze', 'Refinished tub and tile', 'Also called reglazing. A clean, like-new look that buys a few more years before a full tile replacement.', () => {
    ['far', 'right', 'left'].forEach((s, i) => { const g = old[i].o.children[0], n = s === 'far' ? 10 : 1; for (let j = 0; j < n; j++) { const q = wall(g, s, poly(rect(j * len[s] / n, (j + 1) * len[s] / n, 0, TOP)), at0[s], glaze, 0.002, tt + 0.004); skin.push([q, s === 'far' ? j / 12 : 0.86, n > 1]); } if (n > 1) skin.push([wall(g, s, poly(rect(0, len[s], 0, TOP)), at0[s], glaze, 0.002, tt + 0.004), 0.84]); });
  }, { act: 'fresh' });
  let tubOld, tubNew, liner;
  K.part('tub', 'The tub', 'Leave it alone until the wet area can be done properly.', () => {
    tub = away(F, [W / 2, 0.25, 0.4], [0, 1, 0.5], (g) => { const mk = (o2, c, id) => { const o = new THREE.Group(); o.rotation.y = -Math.PI / 2; o.position.set(W - 0.006, 0.001, 0.006); g.add(o); deckTub(o, m, { w: 0.77, L: W - 0.012, h: 0.48, deep: 0.38, drain: m.chrome, ...o2 }); if (c) o.children[1].material = c; if (id) o.traverse((x) => { if (x.isMesh) x.userData.part = id; }); return o; };
      tubOld = mk({ apron: surface('almond', { color: 0xe2cfa9, settle: 0 }) }, wash(0xe8d8b8, { side: THREE.DoubleSide, bands: [0.3, 0.8], mottle: 0.5, gran: 0.3, pool: 0, gaps: 0, settle: 0 })); tubNew = mk({}, null, 'glaze'); liner = mk({}, null, 'panel'); }, 0.7);
    trim = away(old[1].o.children[0], [W, 1.2, 0.39], [-1, 0, 0], (g) => onWall(g, 'right', W - tt - 0.002, 0.39).add(oldTubTrim({ head: 1.84, valve: 0.9, spout: 0.66 })), 0.4); void trim;
  });
  const sw = (id, words, oldId, oldWords, parent, at, dir, o, n) => { let a, b; K.part(oldId, ...oldWords, () => { a = away(parent, at, dir, o, 0.5); }); K.part(id, ...words, () => { b = away(parent, at, dir, n, 0.5); }, { act: 'fresh' }); on(() => { a.set(early(S.fresh)); b.set(1 - late(S.fresh)); }); };
  const VAN = ['A stock vanity that fits', 'It often comes with an integrated sink. Measure carefully, because an awkward fit can throw off the whole room.'], LIG = ['A new light fixture', 'If the layout stays the same, swapping a fixture is usually a quick job for an electrician.'];
  K.part('toilet', 'The toilet stays', 'A refresh keeps everything where it is. No plumbing moves.', () => onWall(F, 'right', W, CZ).add(oldToilet({})));
  sw('vanity', VAN, 'oldvanity', VAN, F, [W - 0.25, 0.4, VZ], [-0.6, 1, 0], (g) => onWall(g, 'right', W, VZ).add(oldVanity({ w: 0.74, d: 0.5, H: 0.82 })), (g) => onWall(g, 'right', W - 0.003, VZ).add(vanity({ w: 0.74, d: 0.48, hardware: 'black', wood: 0x4d7f86 })));
  sw('light', LIG, 'oldlight', LIG, F, [W - 0.05, 1.8, VZ], [-1, 0.2, 0], (g) => onWall(g, 'right', W, VZ, 1.82).add(shadeLight({ w: 0.44 })), (g) => onWall(g, 'right', W - 0.003, VZ, 1.84).add(vanityLight({ w: 0.5, hardware: 'black' })));
  const MIR = ['A new mirror', 'Lighting and mirrors are among the most cost-effective things to change.'];
  sw('mirror', MIR, 'oldmirror', MIR, F, [W - 0.05, 1.35, VZ], [-1, 0.2, 0], (g) => onWall(g, 'right', W, VZ, 1.02).add(mirrorCabinet({ w: 0.5, h: 0.62, doors: 2 })), (g) => onWall(g, 'right', W - 0.003, VZ, 1.02).add(roundMirror({ r: 0.3, hardware: 'black' })));
  const coat = []; K.part('paint', 'Paint comes last', 'After the messy work, so you are not doing it twice.', () => {
    coat.push(away(A.right, [W, 1, (TZ + D) / 2], [-1, 0, 0], (g) => wall(g, 'right', poly(rect(TZ, D, 0, H)), W, blue, 0.002, 0.003), 0.5), away(A.left, [0, 1, (TZ + D) / 2], [1, 0, 0], (g) => wall(g, 'left', poly(rect(TZ, D, 0, H)), 0, blue, 0.002, 0.003), 0.5));
  }, { act: 'fresh' });

  // ---------- one-day panels: they go over what is there ----------
  const panel = wash(0xf4f6f6, { bands: [0.42, 0.95], mottle: 0.25, gran: 0.15, pool: 0.3, gaps: 0, settle: 0, ink: 0.8 }); let cover;
  K.part('panel', 'Panels and a liner over the old ones', 'Thin acrylic, installed over your existing surfaces. Think of it as a patch.', () => { cover = three((g, s) => { const n = s === 'far' ? 2 : 1; for (let j = 0; j < n; j++) wall(g, s, poly(rect(j * len[s] / n + 0.003, (j + 1) * len[s] / n - 0.003, 0.482, TOP + 0.03)), at0[s], panel, 0.006, tt + 0.008); }); }, { act: 'cover' });

  // ---------- waterproofing: one layer over walls, niche, pan and curb ----------
  const hole = [rect(...NI)], dish = (g, mat, y, th, z1 = TZ - 0.07) => { const e = new THREE.BoxGeometry(W - 0.006, th, z1 - 0.003, 24, 1, 16), P = e.attributes.position, U = e.attributes.uv; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), k = Math.max(Math.abs(x) / (W / 2), Math.abs(z) / (z1 / 2)), up = P.getY(i) > 0; if (up) P.setY(i, P.getY(i) + FALL * k); U.setXY(i, x + W / 2, -(z + z1 / 2)); } e.computeVertexNormals(); return add(g, e, mat, W / 2, y + th / 2, z1 / 2); };
  let wetW, pan, tileW, kit = [];
  K.part('mem', 'Waterproofing', 'A tiled shower is really a waterproofing system with tile on top of it.', () => {
    wetW = three((g, s) => { const h = s === 'far' ? hole : []; if (s !== 'left') wall(g, s, poly(rect(0, len[s], 0, H), h), at0[s], m.backer, BOARD); wall(g, s, poly(rect(0, len[s], 0, H - 0.03), h), at0[s], orange, 0.003, 0.003);
      if (s === 'far') { const [a, b, c, d] = NI, z = -0.082; bx(g, orange, a, b, c, d, z - 0.004, z, 0, false); for (const q of [[a - 0.004, a, c, d], [b, b + 0.004, c, d], [a, b, c - 0.004, c], [a, b, d, d + 0.004]]) bx(g, orange, ...q, z, 0.003, 0, false); } });
  }, { act: 'wet', inside: true, also: ['shower'] });
  K.part('band', 'Sealed corners', 'Most of the work that decides whether it lasts happens before you see a single tile.', () => {
    const f = wetW[0].o.children[0], r = wetW[1].o.children[0], e = 0.0045, w = 0.045, [a, b, c, d] = NI; bx(f, seam, W - w, W, 0, H - 0.03, 0.003, e, 0, false); bx(r, seam, W - e, W - 0.003, 0, H - 0.03, 0, w, 0, false); bx(f, seam, 0, W, 0, 0.1, 0.003, e, 0, false); bx(r, seam, W - e, W - 0.003, 0, 0.1, 0, TZ, 0, false);
    for (const q of [[a - w, a, c - w, d + w], [b, b + w, c - w, d + w], [a, b, c - w, c], [a, b, d, d + w]]) bx(f, seam, ...q, 0.003, e, 0, false);
  }, { act: 'wet', inside: true });
  K.part('pan', 'Sloped shower pan', 'Every part of it falls to the drain. The slope is drawn steeper than real.', () => { pan = away(F, [W / 2, 0.02, 0.4], [0, 1, 0], (g) => { dish(g, orange, 0.001, 0.02); bx(g, orange, 0.01, W - 0.01, 0, CURB, TZ - 0.075, TZ + 0.002, 0.004); const q = squareDrain({ s: 0.13, hardware: 'black' }); q.position.set(W / 2, 0.0225, (TZ - 0.07) / 2); g.add(q); }, 0.6); }, { act: 'wet', inside: true, also: ['shower'] });

  // ---------- the finished shower ----------
  K.part('tile', 'Tile walls to the ceiling', 'Tile work is usually the most expensive part, with demolition and professional installation.', () => { tileW = three((g, s) => wall(g, s, poly(rect(0, len[s], 0, H), s === 'far' ? hole : []), at0[s], new12, 0.004, 0.009)); }, { act: 'shower', inside: true });
  K.part('niche', 'A niche', 'Part of our smallest project, along with a sloped pan and a glass panel.', () => { const n = niche({ w: NI[1] - NI[0] - 0.004, h: NI[3] - NI[2] - 0.004, d: 0.075, hardware: 'black', tile: 0x7fa8a4, lit: false, shelf: false }); onWall(tileW[0].o.children[0], 'far', 0.009, (NI[0] + NI[1]) / 2, NI[2] + 0.002).add(n); }, { act: 'shower', inside: true });
  K.part('floor', 'Tiled pan and curb', 'Tile over the waterproof pan, sloped to the drain.', () => { kit.push(away(F, [W / 2, 0.03, 0.4], [0, 1, 0], (g) => { dish(g, mosaic, 0.022, 0.008); bx(g, m.quartz, 0.003, W - 0.003, 0.001, CURB + 0.012, TZ - 0.082, TZ + 0.01, 0.006); const d = squareDrain({ s: 0.13, hardware: 'black' }); d.position.set(W / 2, 0.0315, (TZ - 0.07) / 2); g.add(d); }, 0.6)); }, { act: 'shower', inside: true });
  K.part('head', 'Shower head and valve', 'Use licensed pros for anything that involves water or wiring.', () => { kit.push(away(tileW[1].o.children[0], [W, 1.5, 0.4], [-1, 0, 0], (g) => { onWall(g, 'right', W - 0.009, HEAD.z, HEAD.y).add(angledHead({ hardware: 'black' })); onWall(g, 'right', W - 0.009, VALVE.z, VALVE.y - 0.082).add(showerValve({ hardware: 'black' })); }, 0.4)); }, { act: 'shower', inside: true });
  K.part('glass', 'Semi-frameless glass panel', 'The last piece to go in.', () => { kit.push(away(F, [W - 0.4, 1, TZ], [0, 1, 0.3], (g) => { const q = glassPanel({ w: 0.82, h: 1.8, hardware: 'black', bar: 0.7 }), o = new THREE.Group(); o.position.set(W - 0.01, CURB + 0.013, TZ - 0.035); o.rotation.y = Math.PI; q.scale.z = -1; o.add(q); g.add(o); o.traverse((x) => { if (x.isMesh && x.material.transparent) x.renderOrder = 6; }); }, 0.5)); }, { act: 'shower', through: true, inside: true });

  { const R = inWall('right', W + BOARD), y = -0.11;
    plumbing(K, F, {
      runs: [...feed(R, 'right', VALVE.z, VALVE.y), { c: 'mix', p: [R(VALVE.z, VALVE.y + 0.06), R(VALVE.z, HEAD.y), R(HEAD.z, HEAD.y, 0.02)] }, ...feed(R, 'right', VZ, 0.56)],
      valves: [{ at: R(VALVE.z, VALVE.y), n: 'right' }], ears: [{ at: R(HEAD.z, HEAD.y), n: 'right' }],
      drains: [{ at: [W / 2, 0.02, 0.365], dir: [0, 1], len: 1.95 }], joins: [[[W - 0.05, 0.42, VZ], [W - 0.05, y - 0.02, VZ], [W / 2, y - 0.045, VZ]], [[W - 0.32, 0.02, CZ], [W - 0.32, y - 0.01, CZ], [W / 2, y - 0.03, CZ]]], view: 'room',
      words: { water: ['Water lines', 'Plumbing work in Seattle often requires a permit, especially when connections change or get added.'], valve: ['Shower valve in the wall', 'A bad plumbing job can leak inside your walls.'], drain: ['Drain', 'Use licensed pros for any work behind the walls.'], tell: { name: 'Behind the walls', line: 'Pipe routes are drawn, not measured.' } } });
    K.acts.get('plumb').solo = false; }
  const run = spray(F, { at: [W - 0.009 - 0.19, HEAD.y + 0.045, HEAD.z], dir: [-0.66, -0.75, 0], r: 0.06, floor: 0.045, n: 70, speed: 1.9, spread: 0.1 });
  K.act('water', { on: 'Turn the shower on', off: 'Turn the shower off', live: true, run: (k, time) => run(k, time) });

  act('fresh', { on: 'Refresh it', off: 'Back to how it was', solo: false, tell: { name: 'A refresh', line: 'Everything stays where it is, and the walls stay closed. You are updating what you can see.' } });
  act('open', { on: 'Open the walls', off: 'Close the walls', tell: { name: 'A renovation opens things up', line: 'Once demolition starts, hidden issues like mold or rotten framing can show up.' } });
  act('wet', { on: 'Waterproof it', off: 'Take it back out', tell: { name: 'Waterproofing', line: 'A tiled shower is really a waterproofing system with tile on top of it.' } });
  act('shower', { on: 'Build the shower', off: 'Back to the tub', tell: { name: 'Our smallest project', line: 'A tiled tub-to-walk-in-shower conversion.' } });
  act('cover', { on: 'Cover it with panels', off: 'Take the panels off', tell: { name: 'A one-day install', line: 'Prefab panels go over your existing surfaces.' } });
  on(() => {
    const gone = Math.max(part(S.open, 0, 0.6), part(S.wet, 0, 0.35), part(S.shower, 0, 0.35)), wet = Math.max(part(S.wet, 0.12, 0.5), part(S.shower, 0.05, 0.5)), reg = Math.max(S.fresh);
    for (const u of old) u.set(gone); tub.set(gone); { const k = part(reg, 0.08, 0.75); for (const [q, a, strip] of skin) q.visible = k > a && !(strip && k > 0.84); } liner.visible = S.cover > 0.4; tubNew.visible = reg > 0.42 && !liner.visible; tubOld.visible = !tubNew.visible && !liner.visible;
    coat.forEach((u) => u.set(1 - part(S.fresh, 0.45, 1))); for (const u of wetW) u.set(1 - wet); pan.set(1 - wet); tileW.forEach((u, i) => u.set(1 - part(S.shower, 0.5 + i * 0.06, 0.86 + i * 0.06))); kit.forEach((u, i) => u.set(1 - part(S.shower, 0.5 + i * 0.1, 0.8 + i * 0.1))); cover.forEach((u, i) => u.set(1 - part(S.cover, 0.05 + i * 0.12, 0.7 + i * 0.12)));
  });
  return { A, K };
}

runRoom({ build, W, D, H, center: [W / 2, D / 2], lim: [-46, 96], sunRoom: [-0.42, 0.84, 0.4],
  poses: {
    room: (p) => ({ yaw: -38, pitch: 24, fov: p ? 28 : 24, target: [0.84, 0.98, 1.1], fit: p ? [3.05, 3.4] : [3.9, 3.7] }),
    shower: (p) => ({ yaw: -30, pitch: 20, fov: 24, target: [0.9, 0.9, 0.5], fit: p ? [2.1, 2.7] : [2.9, 2.9] }),
    power: (p) => ({ yaw: -56, pitch: 15, fov: 24, target: [1.3, 1.1, 1.65], fit: p ? [2.1, 2.5] : [2.9, 2.7] }),
    low: (p) => ({ yaw: -26, pitch: 30, fov: 24, target: [0.95, 0.42, 0.35], fit: p ? [1.9, 2.0] : [2.5, 2.1] }),
  } });
story();

// ---------- the arrows beside the caption walk through every part. A part that belongs to one kind of work is shown in the scene that was drawn for it ----------
{
  const BEST = { oldtile: 'c1', tub: 'oldtub', toilet: 'refresh', oldvanity: 'c1', oldlight: 'c1', oldmirror: 'c1', glaze: 'reglaze', vanity: 'vanity', light: 'light', mirror: 'mirror', paint: 'paint', panel: 'panel', sub: 'opened', frame: 'frame', rot: 'rot', mem: 'pan', band: 'band', pan: 'slope', tile: 'tile', niche: 'niche', floor: 'tiled', head: 'head', glass: 'glass', 'p-water': 'pipes', 'p-valve': 'pipes', 'p-drain': 'pipes' };
  let turn = 0;
  const walk = (n) => {
    const { go } = window.__dr, L = go.list.filter((p) => BEST[p.id]), i = L.findIndex((p) => p.id === go.sel), p = L[i < 0 ? (n > 0 ? 0 : L.length - 1) : (i + n + L.length) % L.length], key = BEST[p.id], mine = ++turn, acts = [...go.acts.values()];
    window.DRStory.show(key); go.pick(p.id);
    const point = () => { if (mine !== turn || go.sel !== p.id || window.DRStory.now !== key) return; if (acts.some((a) => a.k !== (a.open ? 1 : 0))) setTimeout(point, 120); else go.show([p.id], 3600); }; setTimeout(point, 500);
  };
  document.querySelector('.under').addEventListener('click', (e) => { const b = e.target.closest('#pprev, #pnext'); if (!b || !window.__dr || !window.DRStory) return; e.stopPropagation(); walk(b.id === 'pnext' ? 1 : -1); }, true);
}

// ---------- the reader's place in the page. data-beat="key" on a paragraph or a card shows that scene as it passes the reading line, the way story.js does for whole chapters ----------
{
  const all = (q, e = document) => [...e.querySelectorAll(q)], chapters = all('.ch[data-ch]'), view = document.getElementById('view'); let last = '', asked = 0;
  const line = () => { const v = view.getBoundingClientRect(), side = getComputedStyle(document.querySelector('.grid')).gridTemplateColumns.split(' ').length > 1; return side ? innerHeight * 0.45 : v.bottom + (innerHeight - v.bottom) * 0.45; };
  const follow = () => {
    asked = 0; if (window.DRTourNow && window.DRTourNow.on) return; if (window.DRStory.talk) { last = ''; return; }   // a later version can read a part aloud beside the text: the 3D is then busy
    const y = line(), past = (e) => e.getBoundingClientRect().top <= y; let c = chapters[0]; for (const e of chapters) if (past(e)) c = e;
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) c = chapters[chapters.length - 1];
    let key = 'c' + c.dataset.ch; for (const e of all('[data-beat]', c)) if (past(e)) key = e.dataset.beat;
    if (key === last) return; last = key; if (window.DRStory.now !== key) window.DRStory.show(key);
  };
  addEventListener('scroll', () => { if (!asked) asked = requestAnimationFrame(follow); }, { passive: true }); follow();
  { const z = document.createElement('span'), o = document.getElementById('zout'); z.className = 'n-zoom'; o.before(z); z.append(o, document.getElementById('zin')); }   // minus and plus stay side by side when the row wraps
  for (const a of all('header a[href^="http"]')) { a.target = '_blank'; a.rel = 'noopener'; }   // inside a frame a plain link would load in the frame
}
