// permits.js: an invented small bathroom for the Seattle permit guide. Four kinds of work, one at a time: a new look, moved pipes, new wires, moved walls.
// Room frame, metres: x from the left wall, y up, z from the far wall toward the door. Far wall = long side of the tub. Right wall = shower head, toilet, vanity.
import { THREE, add, bx, rod, tube, poly, rect, wall, floorPlane, room, onWall, M, washMap, runRoom, doubleHung, outlet, surface, wash } from './roomkit.js';
import { interactive, lifter, studs, spray } from './interact.js';
import { plumbing, inWall, feed } from './pipes.js';
import { tiles, deckTub } from './fixtures.js';
import { angledHead, showerValve, glassPanel, squareDrain, toilet, oldToilet, vanity, oldVanity, roundMirror, mirrorCabinet, vanityLight, shadeLight, oldTubTrim } from './live/js/parts2.js';
import { story } from './story.js';

const W = 1.60, D = 2.40, H = 2.10, TZ = 0.80, TOP = 1.95, VZ = 1.90, CZ = 1.18, tt = 0.005, BOARD = 0.012, WIN = [0.42, 1.18, 1.12, 1.78], MID = 0.9;
const HEAD = { z: 0.40, y: 1.84 }, VALVE = { z: 0.40, y: 1.08 }, FAN = [W / 2, 1.02], OUT = { z: 2.24, y: 1.1 };

function build() {
  const A = room(), m = M(), K = interactive(A), F = A.fix, S = { look: 0, pipes: 0, wires: 0, walls: 0 }, moves = [];
  const act = (id, o) => K.act(id, { speed: 0.62, solo: true, ...o, run: (k) => { S[id] = k; for (const f of moves) f(); } }), on = (f) => { moves.push(f); f(); };
  const late = (k) => Math.max(0, k * 2 - 1), early = (k) => Math.min(1, k * 2), part = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a)));
  const paint = m.paint(0xece2cf), green = m.paint(0xb5d0c2), lid = m.lid;
  const old4 = washMap(tiles(1.08, 1.08, { tw: 0.108, th: 0.108, g: 0.0045, shift: 0, tones: ['#ece7da', '#e6e0d1', '#efeade', '#e2dbca'], grout: '#c9c0ad' }), { settle: 0, mottle: 0.5 });
  const new12 = washMap(tiles(1.22, 1.016, { tw: 0.305, th: 0.1016, g: 0.004, shift: 0.5, tones: ['#cfe1da', '#c3d9d1', '#d8e7e1', '#bcd4cb'], grout: '#f1eee6' }), { settle: 0, mottle: 0.5 });
  const oldF = washMap(tiles(1.08, 1.08, { tw: 0.108, th: 0.108, g: 0.0045, shift: 0, tones: ['#d8cdb7', '#cfc3ab', '#dfd5c2', '#c9bca2'], grout: '#aa9e88', seed: 9 }), { settle: 0, mottle: 0.5 });
  const newF = washMap(tiles(1.22, 1.22, { tw: 0.305, th: 0.305, g: 0.005, shift: 0.5, tones: ['#9fb3b4', '#94a9ab', '#a9bbbb', '#8ba1a3'], grout: '#dcd9d0', cloud: ['120,142,146', '190,204,204', 0.2], seed: 3 }), { settle: 0, mottle: 0.5 });
  const away = (g, at, dir, fn, far) => lifter(g, at, dir, fn, far);

  // ---------- the walls ----------
  K.part('room', 'The room', 'An example room to show the difference. It is not a ruling on your project.', () => {
    wall(A.left, 'left', poly([[-0.1, 0], [D, 0], [D, H], [-0.1, H]]), 0, paint);
    wall(A.far, 'far', poly([[-0.1, 0], [W + 0.1, 0], [W + 0.1, H], [-0.1, H]], [rect(...WIN)]), 0, paint);
    bx(A.ceil, lid, -0.1, W + 0.1, H, H + 0.05, -0.1, D, 0, false);
    bx(A.floor, m.backer, -0.1, W + 0.1, -0.1, -0.006, -0.1, D + 0.02); floorPlane(A.floor, W, TZ - 0.03, D, 0, oldF);
  });
  const hole = [rect(...WIN)];
  K.part('oldtile', 'The old tile', 'Re-tiling floors or walls changes the look, not the systems behind it.', () => {
    wall(A.far, 'far', poly(rect(0, W, 0, TOP), hole), 0, old4, tt, tt); wall(A.left, 'left', poly(rect(0, TZ, 0, TOP)), 0, old4, tt, tt);
  });
  // the piece of the far wall where the window goes, and the right wall in three pieces. They come off when a wall is opened
  let plug, p1, p2, p3;
  K.part('oldtile', '', '', () => { plug = away(A.far, [(WIN[0] + WIN[1]) / 2, (WIN[2] + WIN[3]) / 2, 0], [0, 0, 1], (g) => { K.seam(wall(g, 'far', poly(rect(...WIN)), 0, old4, tt, tt)); K.seam(wall(g, 'far', poly(rect(...WIN)), 0, paint, 0.03)); }, 0.6); });
  K.part('room', '', '', () => {
    p1 = away(A.right, [W, 1.05, TZ / 2], [-1, 0, 0], (g) => { K.seam(wall(g, 'right', poly(rect(0, TZ, 0, H)), W, paint, BOARD)); }, 0.55);
    p2 = away(A.right, [W, 1.5, (TZ + D) / 2], [-1, 0.1, 0], (g) => { K.seam(wall(g, 'right', poly(rect(TZ, D, MID, H)), W, paint, BOARD)); }, 0.6);
    p3 = new THREE.Group(); A.right.add(p3); K.seam(wall(p3, 'right', poly(rect(TZ, D, 0, MID)), W, paint, BOARD));
  });
  K.part('oldtile', '', '', () => K.seam(wall(p1.o.children[0], 'right', poly(rect(0, TZ, 0, TOP)), W, old4, tt, tt)));
  K.part('frame', 'Moved wall', 'Moving or removing a wall needs a construction permit, even when the wall holds nothing up.', () => {
    const g = onWall(A.right, 'right', W + BOARD), w = m.wood(0xd2a873), at = []; for (let i = 0; i < 7; i++) at.push(0.02 + i * (D - 0.04) / 6);
    studs(g, w, m.paint(0xe2d6bf), { x0: 0, x1: D, y0: 0.038, y1: H - 0.038, at }); bx(g, w, 0, D, 0, 0.038, -0.089, -0.002, 0.001); bx(g, w, 0, D, H - 0.038, H, -0.089, -0.002, 0.001);
  }, { act: 'walls', also: ['wires'], inside: true });
  K.part('window', 'New or larger window', 'It changes the outside of the building, so it needs a construction permit.', () => {
    const [a, b, c, d] = WIN, g = onWall(A.far, 'far', 0, a, c), w = b - a, h = d - c; doubleHung(g, m, w, h, { back: 0.06 });
    for (const [x0, x1, y0, y1] of [[-0.06, 0.004, -0.05, h + 0.06], [w - 0.004, w + 0.06, -0.05, h + 0.06], [0, w, h - 0.004, h + 0.06], [-0.075, w + 0.075, -0.05, 0.004]]) bx(g, m.trim, x0, x1, y0, y1, -0.02, 0.022, 0.003);
  }, { act: 'walls', inside: true });

  // ---------- a new look: tile, floor and paint come in over the old ones ----------
  const fresh = [];
  K.part('tile', 'New tile, same spot', 'Re-tiling floors or walls changes the look, not the systems behind it.', () => {
    fresh.push([away(A.far, [W / 2, 1, 0], [0, 0, 1], (g) => wall(g, 'far', poly(rect(0, W, 0, TOP)), 0, new12, 0.004, tt + 0.005), 0.5), 0.1],
      [away(A.right, [W, 1, TZ / 2], [-1, 0, 0], (g) => wall(g, 'right', poly(rect(0, TZ, 0, TOP)), W, new12, 0.004, tt + 0.005), 0.5), 0.2],
      [away(A.left, [0, 1, TZ / 2], [1, 0, 0], (g) => wall(g, 'left', poly(rect(0, TZ, 0, TOP)), 0, new12, 0.004, tt + 0.005), 0.5), 0.2],
      [away(A.floor, [W / 2, 0, (TZ + D) / 2], [0, 1, 0], (g) => floorPlane(g, W, TZ - 0.03, D, 0.005, newF), 0.5), 0]);
  }, { act: 'look' });
  K.part('paint', 'Paint', 'Painting and refinishing surfaces is cosmetic work.', () => {
    fresh.push([away(A.right, [W, 1, (TZ + D) / 2], [-1, 0, 0], (g) => wall(g, 'right', poly(rect(TZ, D, 0, H)), W, green, 0.002, 0.003), 0.5), 0.3], [away(A.left, [0, 1, (TZ + D) / 2], [1, 0, 0], (g) => wall(g, 'left', poly(rect(TZ, D, 0, H)), 0, green, 0.002, 0.003), 0.5), 0.3]);
  }, { act: 'look' });

  // ---------- fixtures: the old ones leave, the new ones stand in the same spot ----------
  const sw = (id, words, oldId, oldWords, parent, at, dir, o, n) => { let a, b; K.part(oldId, ...oldWords, () => { a = away(parent, at, dir, o, 0.5); }); K.part(id, ...words, () => { b = away(parent, at, dir, n, 0.5); }, { act: 'look' }); on(() => { a.set(early(S.look)); b.set(1 - late(S.look)); }); };
  const VAN = ['New vanity and faucet, same spot', 'The cabinet usually needs no permit. Swapping the sink or faucet is a plumbing question, so ask Public Health first.'], TOI = ['New toilet, same spot', 'A plumbing question, even in the same spot. Ask Public Health first.'], LIG = ['Light fixture swap', 'Fine as long as you are not touching the wiring.'];
  sw('vanity', VAN, 'oldvanity', VAN, F, [W - 0.25, 0.4, VZ], [-0.6, 1, 0], (g) => onWall(g, 'right', W, VZ).add(oldVanity({ w: 0.74, d: 0.5, H: 0.82 })), (g) => onWall(g, 'right', W - 0.003, VZ).add(vanity({ w: 0.74, d: 0.48, hardware: 'black', wood: 0x4d7f86 })));
  sw('toilet', TOI, 'oldtoilet', TOI, F, [W - 0.3, 0.35, CZ], [-0.6, 1, 0], (g) => onWall(g, 'right', W, CZ).add(oldToilet({})), (g) => onWall(g, 'right', W - 0.003, CZ).add(toilet({ hardware: 'black' })));
  { const g2 = p2.o.children[0]; sw('light', LIG, 'oldlight', LIG, g2, [W - 0.05, 1.5, VZ], [-1, 0.2, 0], (g) => { onWall(g, 'right', W, VZ, 1.02).add(mirrorCabinet({ w: 0.5, h: 0.62, doors: 2 })); onWall(g, 'right', W, VZ, 1.82).add(shadeLight({ w: 0.44 })); }, (g) => onWall(g, 'right', W - 0.003, VZ, 1.84).add(vanityLight({ w: 0.5, hardware: 'black' })));
    K.part('vanity', '', '', () => { const b = away(g2, [W - 0.02, 1.35, VZ], [-1, 0.2, 0], (g) => onWall(g, 'right', W - 0.003, VZ, 1.02).add(roundMirror({ r: 0.3, hardware: 'black' })), 0.5); on(() => b.set(1 - late(S.look))); }); }

  // ---------- moved pipes: the tub leaves, a walk-in shower takes its place ----------
  let tub, trim, kit = [];
  K.part('tub', 'Tub', 'Replacing it in place is one thing. Turning it into a shower is another.', () => {
    tub = away(F, [W / 2, 0.25, 0.4], [0, 1, 0.5], (g) => { const o = new THREE.Group(); o.rotation.y = -Math.PI / 2; o.position.set(W - 0.006, 0.001, 0.006); g.add(o); deckTub(o, m, { w: 0.77, L: W - 0.012, h: 0.48, deep: 0.38, drain: m.chrome }); }, 0.7);
    trim = away(p1.o.children[0], [W, 1.2, 0.39], [-1, 0, 0], (g) => onWall(g, 'right', W - tt, 0.39).add(oldTubTrim({ head: 1.84, valve: 0.9, spout: 0.66 })), 0.4);
  }, { act: 'pipes' });
  K.part('shower', 'Tub to walk-in shower', 'This one needs a plumbing permit. The city requires a 2-inch drain for a shower, and many older tubs have 1½ inches.', () => {
    kit.push(away(F, [W / 2, 0.02, 0.4], [0, 1, 0], (g) => { bx(g, m.quartz, 0.006, W - 0.006, 0, 0.022, 0.006, TZ, 0.004); bx(g, m.quartz, 0.006, W - 0.006, 0, 0.055, TZ - 0.07, TZ + 0.005, 0.006); const d = squareDrain({ s: 0.13, hardware: 'black' }); d.position.set(W / 2, 0.0225, 0.38); g.add(d); }, 0.6));
    kit.push(away(p1.o.children[0], [W, 1.5, 0.4], [-1, 0, 0], (g) => { onWall(g, 'right', W - tt, HEAD.z, HEAD.y).add(angledHead({ hardware: 'black' })); onWall(g, 'right', W - tt, VALVE.z, VALVE.y - 0.082).add(showerValve({ hardware: 'black' })); }, 0.4));
  }, { act: 'pipes' });
  K.part('glass', 'Shower glass', 'Turning a tub into a walk-in shower needs a plumbing permit.', () => { kit.push(away(F, [W - 0.4, 1, TZ], [0, 1, 0.3], (g) => { const q = glassPanel({ w: 0.82, h: 1.84, hardware: 'black', bar: 0.7 }), o = new THREE.Group(); o.position.set(W - tt, 0.055, TZ - 0.03); o.rotation.y = Math.PI; q.scale.z = -1; o.add(q); g.add(o); o.traverse((x) => { if (x.isMesh && x.material.transparent) x.renderOrder = 6; }); }, 0.5)); }, { act: 'pipes', through: true });
  { const R = inWall('right', W + BOARD), y = -0.11;
    plumbing(K, F, {
      runs: [...feed(R, 'right', VALVE.z, VALVE.y), { c: 'mix', p: [R(VALVE.z, VALVE.y + 0.06), R(VALVE.z, HEAD.y), R(HEAD.z, HEAD.y, 0.02)] }, ...feed(R, 'right', VZ, 0.56)],
      valves: [{ at: R(VALVE.z, VALVE.y), n: 'right' }], ears: [{ at: R(HEAD.z, HEAD.y), n: 'right' }],
      drains: [{ at: [W / 2, 0.02, 0.38], dir: [0, 1], len: 1.95 }], joins: [[[W - 0.05, 0.42, VZ], [W - 0.05, y - 0.02, VZ], [W / 2, y - 0.045, VZ]], [[W - 0.32, 0.02, CZ], [W - 0.32, y - 0.01, CZ], [W / 2, y - 0.03, CZ]]], view: 'shower',
      words: { water: ['Moved plumbing lines', 'Moving a sink, toilet or shower means a plumbing permit, from Public Health – Seattle & King County.'], valve: ['Shower valve in the wall', 'Moving a sink, toilet or shower means a plumbing permit.'], drain: ['2-inch drain', 'What a shower needs. Many older tubs have 1½ inches.'], tell: { name: 'Moved plumbing lines', line: 'Pipe routes are drawn, not measured.' } } });
    K.acts.get('plumb').solo = false; }
  const run = spray(F, { at: [W - tt - 0.19, HEAD.y + 0.045, HEAD.z], dir: [-0.66, -0.75, 0], r: 0.06, floor: 0.024, n: 70, speed: 1.9, spread: 0.1 });
  K.act('water', { on: 'Turn the shower on', off: 'Turn the shower off', live: true, run: (k, time) => run(k, time) });

  // ---------- new wires ----------
  const yellow = wash(0xe9b92f, { mottle: 0.3, gran: 0.3, ink: 0.7, pool: 0.2, gaps: 0 }), blue = wash(0x3f79a8, { mottle: 0.4, gaps: 0, ink: 0.6 }), foil = surface('chrome', { color: 0xc3cac8, ink: 0.6 });
  K.part('cable', 'New wiring', 'Rewiring or extending a circuit is electrical work and needs a permit.', () => {
    const x = W + 0.004, t = H - 0.09, z = OUT.z; tube(F, yellow, [[x, OUT.y + 0.05, z], [x, 1.5, z], [x, t - 0.06, z], [x, t, z - 0.06], [x, t, 1.8], [x, t, 1.3], [x, t, FAN[1] + 0.07], [x - 0.004, t + 0.05, FAN[1] + 0.01], [x - 0.05, H + 0.07, FAN[1]], [W - 0.3, H + 0.07, FAN[1]], [FAN[0] + 0.14, H + 0.07, FAN[1]]], 0.0095);
    for (const q of [[t, 2.0], [t, 1.6], [t, 1.24]]) bx(F, m.dark, x - 0.012, x, q[0] - 0.014, q[0] + 0.014, q[1] - 0.005, q[1] + 0.005, 0.002);
  }, { act: 'wires', inside: true, view: 'power' });
  K.part('outlet', 'New outlet', 'New outlets and extended circuits need an electrical permit. Bathroom outlets must be GFCI-protected, permit or not.', () => { const g = onWall(F, 'right', W, OUT.z, OUT.y); bx(g, blue, -0.045, 0.045, -0.055, 0.055, -0.05, 0.004, 0.004); outlet(g, m, 0, 0, 0.005); }, { act: 'wires', inside: true, view: 'power' });
  K.part('fan', 'New or moved fan', 'It has to vent outdoors, and a new or relocated fan means electrical work.', () => { const [x, z] = FAN, w = m.wood(0xd2a873);
    for (const q of [z - 0.2, z + 0.2]) bx(F, w, -0.06, W + 0.1, H, H + 0.14, q - 0.019, q + 0.019, 0.002);
    bx(F, m.metal, x - 0.14, x + 0.14, H + 0.004, H + 0.15, z - 0.14, z + 0.14, 0.004); bx(F, m.trim, x - 0.17, x + 0.17, H - 0.016, H + 0.002, z - 0.17, z + 0.17, 0.005); for (let i = -4; i <= 4; i++) bx(F, m.dark, x + i * 0.032 - 0.005, x + i * 0.032 + 0.005, H - 0.019, H - 0.015, z - 0.13, z + 0.13, 0, false); }, { act: 'wires', inside: true });
  K.part('duct', 'Fan duct', 'It has to vent outdoors.', () => { const [x, z] = FAN, y = H + 0.235; tube(F, foil, [[x, H + 0.14, z], [x, H + 0.19, z - 0.01], [x, y, z - 0.07], [x, y, z - 0.3], [x, y, 0.2], [x, y, -0.16]], 0.052); rod(F, m.trim, [x, y, -0.16], [x, y, -0.2], 0.066); for (let i = 0; i < 9; i++) rod(F, foil, [x, y, z - 0.16 - i * 0.11], [x, y, z - 0.166 - i * 0.11], 0.0545); }, { act: 'wires', inside: true });

  act('look', { on: 'Change the look', off: 'Back to the old look', tell: { name: 'A new look', line: 'Paint, cabinets, trim, and new tile on the floor or walls.' } });
  act('pipes', { on: 'Move the pipes', off: 'Back to the tub', view: 'room', tell: { name: 'Tub to walk-in shower', line: 'This one needs a plumbing permit. The city requires a 2-inch drain for a shower, and many older tubs have 1½ inches.' } });
  act('wires', { on: 'Add wiring', off: 'Close the wall', tell: { name: 'New wiring', line: 'Rewiring or extending a circuit is electrical work and needs a permit.' } });
  act('walls', { on: 'Move a wall', off: 'Close the walls', tell: { name: 'Moved wall', line: 'Moving or removing a wall needs a construction permit, even when the wall holds nothing up.' } });
  on(() => {
    K.seams(S.walls > 0.001 || S.wires > 0.001); plug.set(part(S.walls, 0.1, 0.7)); p1.set(part(S.walls, 0, 0.6)); p2.set(Math.max(part(S.walls, 0.15, 0.8), S.wires)); { const k = part(S.walls, 0.3, 0.9); p3.scale.y = Math.max(0.0001, 1 - k); p3.visible = k < 0.999; }
    for (const [u, d] of fresh) u.set(1 - part(S.look, d, d + 0.65)); tub.set(early(S.pipes)); trim.set(early(S.pipes)); kit.forEach((u, i) => u.set(1 - part(S.pipes, 0.35 + i * 0.1, 0.8 + i * 0.1)));
  });
  return { A, K };
}

runRoom({ build, W, D, H, center: [W / 2, D / 2], lim: [-46, 96], sunRoom: [-0.42, 0.84, 0.4],
  poses: {
    room: (p) => ({ yaw: -38, pitch: 24, fov: p ? 28 : 24, target: [0.84, 0.98, 1.1], fit: p ? [3.05, 3.4] : [3.9, 3.7] }),
    shower: (p) => ({ yaw: -30, pitch: 20, fov: 24, target: [0.9, 0.86, 0.55], fit: p ? [2.1, 2.7] : [2.9, 2.9] }),
    power: (p) => ({ yaw: -56, pitch: 15, fov: 24, target: [1.3, 1.24, 1.55], fit: p ? [2.2, 2.5] : [3.0, 2.8] }),
    window: (p) => ({ yaw: -24, pitch: 14, fov: 24, target: [0.95, 1.16, 0.3], fit: p ? [2.1, 2.3] : [2.9, 2.6] }),
  } });
story();

// ---------- the arrows beside the caption walk through every part. A part behind the tile is shown in the scene that was drawn for it, with all that stands in front of it out of the way; the others are left to the kit ----------
{
  const BEST = { tile: 'tile', paint: 'paint', vanity: 'vanity', toilet: 'toilet', light: 'light', oldtile: 'oldtile', oldvanity: 'oldvanity', oldtoilet: 'oldtoilet', oldlight: 'oldlight', tub: 'old', shower: 'shower', glass: 'glass', 'p-water': 'water', 'p-valve': 'valve', 'p-drain': 'drain', cable: 'cable', outlet: 'outlet', fan: 'fan', duct: 'duct', frame: 'frame', window: 'window' };
  const still = () => document.documentElement.classList.contains('motion-off'); let turn = 0;   // a device set to less motion: no layer closes slowly
  const walk = (n) => {
    const { go } = window.__dr, L = go.list, i = L.findIndex((p) => p.id === go.sel), p = L[i < 0 ? (n > 0 ? 0 : L.length - 1) : (i + n + L.length) % L.length], key = BEST[p.id], mine = ++turn, acts = [...go.acts.values()];
    if (!key) {                                            // in plain sight: the closed shower. Where to look is worked out with every layer shut, then they shut in their own time
      if (window.DRStory.now !== 'c1') window.DRStory.show('c1');
      const shut = acts.filter((a) => !a.open && a.k > 0).map((a) => [a, a.k]); for (const [a] of shut) { a.k = 0; a.run(0, 0, 0); } go.step(0, p.id); if (!still()) for (const [a, k] of shut) { a.k = k; a.run(a.live ? k : k * k * (3 - 2 * k), 0, 0); } return;
    }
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
