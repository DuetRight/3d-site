// What happens when: stations, camera, spark, light, swarm and labels, all tied to the voice.
import { V, C, S, SS, clamp, lerp, lin, win } from './world.js';
import { hh } from './hill.js';
import { DBL } from './minds.js';

export const POS = { fire: V(0, 0, 0), tablet: V(34, 5, -4), press: V(64, 8, 3), trans: V(94, 13, -4), tape: V(110, 17.4, 2), chip: V(126, 21, 3), net: V(156, 33, -4), globe: V(184, 50, 3), protein: V(208, 72, -3), zeta: V(228, 99, 3), loop: V(246, 132, -2), cols: V(252, 131, -2), ring: V(276, 205, 0) };
export const ANCH = [V(0, 1.4, 0), V(34, 7.6, -4), V(64, 11.9, 3), V(94, 15.6, -4), V(126, 23.2, 3), V(156, 37, -4), V(184, 56.6, 3), V(208, 74.4, -3), V(228, 102, 3), V(246, 134.5, -2), V(262, 164, -1), V(271.2, 205, 0)];
const at = (st, a) => POS[st].clone().add(V(...a));

export function direct(ctx) {
  const Q = ctx.cue, hands = ctx.hands, head = (a) => at('fire', a);
  // ---------- when each place is awake ----------
  const LIVE = { fire: [[-1, 27.2], [188.9, 222.27], [225.45, 999]], tablet: [[24, 40.6], [222.26, 223.33]], press: [[31, 46.5], [223.31, 224.37]], trans: [[42.8, 53.4]], tape: [[50.9, 60]], chip: [[57, 70.4], [224.35, 225.47]], net: [[67.8, 84.4]], globe: [[82.2, 90]], protein: [[90.8, 103.6]], zeta: [[101.6, 116.6]], loop: [[117.6, 135.4]], cols: [[133.8, 144.7]], years: [[150.6, 158]], ring: [[114, 119.5], [142, 189.5]] };

  // ---------- camera: [station, start, blend, from, look, to, look, fov, ease] ----------
  const cams = [], cam = (st, t, bl, p0, l0, p1, l1, fov = 40, ez = 0) => cams.push({ t, bl, p0: at(st, p0), l0: at(st, l0), p1: at(st, p1), l1: at(st, l1), fov, ez, k: 1 });
  cam('fire', 0, 0, [-3.4, 1.5, 6.4], [.6, 1.75, 0], [-2.6, 1.4, 5.6], [.4, 1.7, 0], 42);
  cam('fire', 3.0, 1.6, [.9, 1.75, 2.1], [0, 1.35, 0], [.6, 2.15, 1.8], [0, 1.86, 0], 36);
  cam('fire', 6.1, 1.9, [-3.6, 2.3, 6.0], [.1, .95, -.2], [-1.6, 2.0, 6.4], [.1, .95, -.3], 40);
  cam('fire', 10.0, 2.2, [2.2, 1.35, 3.3], [-.1, .82, -1.1], [.6, 1.25, 3.5], [0, .82, -1.1], 38);
  cam('fire', 14.7, 1.8, [-1.5, 1.7, 2.7], [-1.0, .85, -.9], [2.6, 2.0, 3.9], [.7, .95, -.6], 38);
  cam('fire', 17.9, 1.9, [-1, 2.6, 8.4], [0, 2.6, 0], [-1.6, 2.4, 9.2], [0, 3.6, 0], 46);
  cam('fire', 20.4, 1.8, [-5.4, 4.4, 5.6], [-.6, .5, -1.0], [-6.8, 5.8, 7.4], [-.6, .4, -1.1], 42);
  cam('tablet', 24.1, 2.0, [3.4, 1.0, 5.6], [0, .1, 0], [1.5, .3, 4.7], [0, 0, 0], 40);
  cam('tablet', 29.5, 1.8, [-1.6, .3, 6.4], [-.8, .05, 0], [-3.4, .8, 8.0], [-1.0, .15, 0], 40);
  cam('press', 31.8, 2.0, [4.4, 1.1, 7.4], [.1, .4, 0], [2.6, .7, 6.0], [0, .3, 0], 40);
  cam('press', 36.3, 1.4, [4.2, 1.5, 7.4], [1.4, .8, 0], [12, 6.0, 15], [9.5, 5.4, 0], 44);
  cam('fire', 39.4, 2.4, [44, 20, 62], [44, 10, 0], [66, 21, 66], [64, 13, 0], 44);
  cam('trans', 43.2, 2.2, [4.2, 2.0, 7.6], [0, .2, 0], [2.6, 1.0, 5.8], [-.1, .1, 0], 40);
  cam('trans', 48.9, 1.6, [1.7, .35, 3.6], [0, -.2, 0], [.7, 0, 3.2], [0, -.25, 0], 36);
  cam('tape', 51.4, 1.6, [-3.4, .8, 13], [0, .2, 0], [0, .3, 11.4], [0, .1, 0], 42);
  cam('chip', 57.8, 1.7, [6.6, 7.6, 10], [0, -.4, 0], [3.2, 4.6, 6.4], [0, -.2, 0], 40);
  cam('chip', 61.2, 1.9, [1.7, 1.5, 2.9], [0, -.1, .1], [-.5, 1.0, 2.4], [0, -.1, -.05], 38);
  cam('chip', 64.0, 1.6, [.5, 7, 17], [0, 1, -14], [9, 24, 62], [0, 0, -14], 46);
  cam('net', 68.5, 2.0, [1.6, .6, 13.6], [-.2, .2, 2], [.4, .4, 12.6], [-.2, .2, 2], 40);
  cam('net', 73.2, 1.8, [-8, 3.2, 13], [-3, .1, 0], [3.8, 1.9, 14.4], [1.4, 0, 0], 42);
  cam('net', 76.0, 1.8, [-3.4, 1.4, 16.8], [0, .4, 4.6], [1.8, .7, 16.2], [0, .4, 4.6], 42);
  cam('globe', 82.7, 1.9, [-3, 3, 19], [0, 0, 0], [1.5, .8, 16.5], [0, 0, 0], 40);
  cam('globe', 87.7, 1.9, [0, .3, 15], [0, 0, 0], [0, .2, 13.4], [0, 0, 0], 42);
  cam('protein', 91.3, 2.1, [-2.2, .9, 9.8], [0, .1, 0], [.8, .4, 7.6], [0, 0, 0], 40);
  cam('protein', 97.0, 2.0, [2, 7, 21], [0, 0, 0], [6, 11, 30], [0, 0, 0], 44);
  cam('protein', 99.6, 1.9, [3, 5.5, 18], [0, 0, 0], [-1.5, 3.0, 14.5], [0, 0, 0], 42);
  cam('zeta', 102.1, 2.0, [2.6, 3.4, 11.4], [3.2, .6, 3], [8, 5.4, 15.5], [5.0, 1.6, 4.4], 42);
  cam('zeta', 108.0, 2.0, [-4.6, 3.8, 11.5], [4, 1.3, 3.6], [-6.4, 4.4, 14.4], [4.4, 1.6, 4], 42);
  cam('fire', 114.0, 2.5, [66, 96, 292], [142, 104, 0], [92, 100, 280], [148, 108, 0], 46);
  cam('loop', 118.2, 2.3, [-6.2, -.5, 6.4], [-7.2, -1.9, 0], [-7.0, -1.2, 4.6], [-7.4, -2.05, 0], 30);
  cam('loop', 124.4, 2.0, [-5.6, .2, 8], [-6, -1.7, 0], [-4.4, .4, 8.6], [-5.4, -1.6, 0], 33);
  cam('loop', 129.5, 1.6, [-3.4, .9, 10], [-2.8, -.7, 0], [-2.6, 1.1, 10.4], [-2.2, -.5, 0], 38);
  cam('loop', 131.6, 1.6, [0, 1.8, 13.5], [1.2, .5, 0], [2.4, 2.6, 19.5], [3.6, 1.5, 0], 42);
  cam('cols', 134.2, 1.6, [-1.6, 1.0, 4.4], [.5, .15, 0], [.2, 1.1, 5.4], [1.5, .2, 0], 42);
  cam('cols', 138.4, 2.0, [1.2, 1.5, 7.0], [2.6, .25, 0], [1.0, 5.4, 33], [6.4, 6.9, 0], 42, 1);
  cam('fire', 143.6, 2.6, [120, 78, 220], [182, 98, 0], [150, 92, 200], [200, 118, 0], 46);
  cam('fire', 146.4, 2.4, [196, 104, 92], [244, 134, 0], [214, 196, 88], [268, 196, 0], 48);
  cam('ring', 149.8, 2.8, [-84.48, 16.64, 53.76], [0, 0, 0], [-72.96, 12.8, 39.68], [0, 0, 0], 42);
  cam('ring', 156.0, 2.6, [-69.12, 8.96, 17.92], [0, 0, 0], [-55.04, 4.352, 6.4], [0, 0, 0], 40);
  cam('ring', 161.2, 2.6, [-58.88, 19.2, -15.36], [0, 1, 0], [-56.32, 15.36, -25.6], [0, 1, 0], 42);
  cam('ring', 165.2, 2.2, [-66.56, 8.96, -7.68], [0, 2.5, 0], [-62.72, 6.4, 0], [0, 2.5, 0], 44);
  cam('ring', 170.0, 2.0, [-58.88, 2.56, 6.4], [-12, 0, 0], [-55.04, 1.024, 0], [-12, 0, 0], 42);
  cam('ring', 176.8, 2.2, [-60.16, 5.12, 6.4], [0, 0, 0], [-62.72, 6.4, 11.52], [0, 0, 0], 42);
  cam('ring', 179.8, 2.2, [-56.32, 3.84, 6.4], [0, 0, 0], [-43.52, 2.048, 2.56], [0, .2, 0], 42);
  cam('ring', 185.6, 1.6, [-42.24, 1.92, 2.304], [0, .2, 0], [-1.6, 0, 0], [6, 0, 0], 46, 2);
  cam('fire', 189.42, 0, [-6.4, 2.6, .9], [9, 4.0, -.6], [-4.4, 2.1, .4], [8, 3.6, -.3], 46);
  cam('fire', 195.2, 2.0, [-5.9, 1.35, 5.0], [-2.7, 1.45, 1.5], [-6.5, 1.25, 4.5], [-2.6, 1.6, 1.6], 42);
  cam('fire', 198.4, 2.2, [-3, 4.4, 5], [40, 1.5, -5], [6, 7.6, 3], [58, 1.5, -7], 40);
  cam('fire', 201.3, 2.1, [-6.6, 1.5, 3], [10, 7.2, -.6], [-8.4, 1.7, 3.4], [10, 7.4, -.6], 48);
  cam('fire', 207.4, 2.4, [4.9, 1.3, 3.3], [22, 4.9, .4], [3.4, 1.45, 3.9], [22, 5.3, .2], 48);
  cam('fire', 212.9, 2.0, [5.6, 1.35, 3.0], [20, 4.5, .3], [6.4, 1.42, 2.6], [20, 4.7, .3], 47);
  cam('fire', 216.2, 2.2, [-26, 3, 92], [92, 62, 0], [-20, 3, 80], [88, 58, 0], 62);
  cam('fire', 218.8, 1.6, [-2.8, 1.35, 1.6], [2.3, 1.7, 0], [-1.6, 1.2, .9], [2.6, 1.2, -.05], 42);
  cam('fire', Q.f_fire, 0, [.95, 1.2, 2.5], [0, 1.0, 0], [.85, 1.25, 2.3], [0, 1.1, 0], 36);
  cam('tablet', Q.f_word, 0, [1.0, .5, 4.4], [0, .1, 0], [.9, .5, 4.1], [0, .1, 0], 38);
  cam('press', Q.f_page, 0, [5.4, 3.4, 9.6], [4.6, 2.8, 0], [5.8, 3.6, 9.2], [5, 3, 0], 42);
  cam('chip', Q.f_machine, 0, [1.4, 1.5, 3.0], [0, 0, 0], [1.2, 1.4, 2.8], [0, 0, 0], 38);
  cam('fire', Q.hands, 0, [.1, 1.12, .9], [2.92, .93, -.05], [-.7, 1.15, .95], [2.95, .98, -.05], 34);
  cam('fire', 230.7, 3.0, [-1.4, 1.2, 1.05], [2.9, 1.15, -.05], [-3.7, 1.36, 1.7], [2.9, 1.25, -.05], 36);
  cam('fire', 237.8, 3.0, [-3.8, 1.36, 1.72], [2.9, 1.3, -.05], [-4.6, 1.42, 1.95], [2.9, 1.95, -.05], 38);
  const FOLLOW = new Set([24.1, 31.8, 43.2, 51.4, 57.8, 68.5, 82.7, 91.3, 102.1, 118.2, 218.8]), PK = { 3: 1.3, 51.4: 1.55, 69.4: 1.5, 68.5: 1.55, 73.2: 1.3, 76: 1.95, 87.7: 1.25, 134.2: 1.1 }, sp = V();
  const END = ctx.dur, tp = V(), tl = V(), a = { p: V(), l: V(), f: 40 }, b = { p: V(), l: V(), f: 40 };
  const pose = (i, t, o, asp) => { const c = cams[i], e = i + 1 < cams.length ? cams[i + 1].t + cams[i + 1].bl : END; let k = clamp((t - c.t) / (e - c.t)); k = c.ez === 2 ? Math.pow(k, 3.2) : c.ez === 1 ? k * k * (3 - 2 * k) : k * (1.25 - .25 * k); o.p.lerpVectors(c.p0, c.p1, k); o.l.lerpVectors(c.l0, c.l1, k); o.f = c.fov; if (asp < 1) { const q = clamp((1 - asp) / .54); o.f = lerp(o.f, Math.min(o.f * 1.34, 62), q); const near = c.ez === 2 ? 1 - S(c.t, c.t + 2.6, t) : 1; o.p.sub(o.l).multiplyScalar(lerp(1, 1.38 * (PK[c.t] || 1), q * near)).add(o.l); } return o; };
  function camera(t, asp, out) { let i = cams.length - 1; while (i > 0 && t < cams[i].t) i--; pose(i, t, a, asp); const c = cams[i]; if (c.bl && i) { const k = SS(c.t, c.t + c.bl, t); if (k < 1) { pose(i - 1, t, b, asp); const d = b.p.distanceTo(a.p), da = b.p.distanceTo(b.l), db = a.p.distanceTo(a.l); if (FOLLOW.has(c.t)) { spark(t, sp); const w = S(0, .3, k) * (1 - S(.62, 1, k)); b.p.sub(b.l); a.p.sub(a.l); a.p.lerpVectors(b.p, a.p, k); a.l.lerpVectors(b.l, a.l, k).lerp(sp, w); a.p.add(a.l); a.f = lerp(b.f, a.f, k); out.p.copy(a.p); out.l.copy(a.l); out.f = a.f; return out; } a.p.lerpVectors(b.p, a.p, k); a.l.lerpVectors(b.l, a.l, k); if (d > 14) { a.p.z += Math.sin(k * Math.PI) * Math.min(d * .16, 9); } a.f = lerp(b.f, a.f, k); } }
    out.p.copy(a.p); out.l.copy(a.l); out.f = a.f; return out; }

  // ---------- the spark ----------
  const h = hands.map((p) => p), lh = V(2.92, .98, -.05), SK = [];
  const k = (t, p) => SK.push({ t, p: Array.isArray(p) ? V(...p) : p }), go = (t0, i, t1, j) => { SK.push({ t: t0, p: ANCH[i], tr: [i, j] }); SK.push({ t: t1, p: ANCH[j] }); };
  k(0, [0, .55, 0]); k(3.2, [0, .8, 0]); k(6, [0, 1.78, 0]); k(9.4, [.1, 2.3, .1]); k(13.6, [-.4, 1.5, .3]); k(14.7, h[4]); k(15.4, h[4]); k(15.9, h[0]); k(16.3, h[0]); k(16.9, h[1]); k(17.3, h[1]); k(17.9, h[2]); k(18.2, h[2]); k(18.8, h[3]); k(19.4, h[3]); k(20.6, [-1.3, 1.1, -1.0]); k(23.6, [-1.3, 1.15, -1.0]); go(24.3, 0, 26, 1); SK.at(-1).p = at('tablet', [-.9, 1.4, .8]); k(26.3, at('tablet', [-1.0, 1.4, .75])); k(28.4, at('tablet', [.9, .1, .8])); k(30.4, at('tablet', [.6, -.6, .9])); k(31, at('tablet', [0, 1.9, .6])); go(31.7, 1, 33.4, 2); k(34.0, at('press', [0, .9, .8])); k(34.8, at('press', [0, -.1, .8])); k(36.4, at('press', [.6, .1, .9])); k(39.2, at('press', [12, 7.4, 1.5])); k(40.4, ANCH[2]); go(43.2, 2, 45.4, 3); k(46.4, at('trans', [.8, 2.0, .7])); k(49.1, at('trans', [.2, .2, .7])); k(49.8, at('trans', [0, -.62, .42])); k(51.4, at('trans', [0, -.62, .42])); k(52.8, at('tape', [-6.2, 1.2, .5])); k(55.8, at('tape', [-6.1, .1, .4])); k(57.2, at('tape', [5.6, .1, .4])); k(57.8, at('tape', [6.6, 2, .5])); k(59.3, at('chip', [0, 2.4, 0])); k(61.6, at('chip', [0, .35, 0])); k(64.4, at('chip', [0, .5, 0])); k(66.0, at('chip', [0, 7, -6])); k(68.2, at('chip', [0, 9, -8])); go(68.7, 4, 70.4, 5); k(71, at('net', [-4.6, 2.9, 3.4])); k(73.3, at('net', [2.6, -1.2, 3.4])); k(74.6, at('net', [-6.4, 0, 0])); k(76, at('net', [6.4, 0, .2])); k(77.4, at('net', [-6.0, 2.2, 5])); k(79.2, at('net', [-6.3, .95, 4.9])); k(82.6, at('net', [6.3, .95, 4.9])); go(82.9, 5, 84.5, 6); k(85, at('globe', [-1.6, 3.6, 4.4])); k(87.6, at('globe', [2.8, 2.2, 4.6])); k(89.2, at('globe', [-5.8, 1, .4])); k(90.2, at('globe', [5.8, 1, .4])); k(91.2, at('globe', [5.6, -1, .6])); go(91.5, 6, 93.2, 7); k(95.2, at('protein', [-2.4, 1.6, .8])); k(98.0, at('protein', [1.6, .8, 1.2])); k(100.2, at('protein', [.9, .3, 0])); k(102, at('protein', [.9, .3, 0])); go(102.4, 7, 103.9, 8); SK.at(-1).p = null; k(104.2, null); k(108.4, null); k(113.2, null); go(114.2, 8, 116, 0); SK.at(-1).p = ANCH[0]; SK.at(-1).fly = 1; go(116.2, 0, 120.3, 9); k(121.4, at('loop', [-7.6, -1.0, .6])); k(124.5, at('loop', [-7.6, -1.2, .8])); k(126.8, at('loop', [-7.6, -2.2, 0])); k(129.2, at('loop', [-4.9, -1.5, .4])); k(130.0, at('loop', [-4.9, -1.5, .4])); k(131.4, at('loop', [-1.6, -.4, 0])); k(132, at('loop', [-1.6, -.4, 0])); k(133.4, at('loop', [3, 1.2, -.4])); k(134.6, at('loop', [10, 4, -1.5]));
  k(135.6, at('cols', [-1.4, .6, .4])); for (let i = 0; i < 8; i++) k(Q.double + DBL[i] + .35, at('cols', [i * 1.75, .16 * 2 ** i + .5, .2])); k(143.8, at('cols', [12.25, 22, .2])); k(144.6, ANCH[8].clone().lerp(ANCH[9], .5)); go(145.2, 9, 149.6, 11); k(150.6, at('ring', [-13, 1.2, 3])); SK.at(-1).orb = 1; k(184.5, at('ring', [-13, 1.2, 3])); SK.at(-1).orb = 1; k(186.4, at('ring', [-20, .8, 0])); k(189.41, at('ring', [2, 0, 0])); k(189.42, [3, 2.0, 0]); k(192, [6.2, 4.5, 0]); k(194.8, [6.4, 4.4, .3]); k(196, [-2.5, 1.9, 1.95]); k(198.4, [-2.5, 2.1, 1.95]); k(201.2, [14, 9, -3]); k(203, [12, 9.5, -1]); k(206.8, [12, 8, -1]); k(209, [27, 11.5, 0]); k(216.0, [27, 11.5, 0]); SK.push({ t: 216.6, p: ANCH[11], tr: [11, 0], fast: 1 }); SK.push({ t: 219.6, p: ANCH[0] }); k(220.9, lh); k(Q.f_fire - .001, lh); k(Q.f_fire, [0, 1.15, .2]); k(Q.f_word - .001, [0, 1.25, .2]); k(Q.f_word, at('tablet', [0, .15, .8])); k(Q.f_page - .001, at('tablet', [0, .2, .8])); k(Q.f_page, at('press', [4.8, 3.1, .6])); k(Q.f_machine - .001, at('press', [5.2, 3.3, .6])); k(Q.f_machine, at('chip', [0, .45, 0])); k(Q.hands - .001, at('chip', [0, .5, 0])); k(Q.hands, lh); k(238.2, lh); k(242.6, [2.9, 2.1, -.05]); k(247.7, [2.9, 2.9, -.05]);
  // starting points on the path, in path length
  const cv = ctx.path.curve, UA = ANCH.map((_, i) => { const t = i / (ANCH.length - 1); const L = cv.getLengths(), n = L.length - 1; return L[Math.round(t * n)] / L[n]; });
  ctx.UA = UA; const zq = V();
  function spark(t, out) { let i = SK.length - 1; while (i > 0 && t < SK[i].t) i--; const a = SK[i], b = SK[Math.min(i + 1, SK.length - 1)]; const f = SS(a.t, b.t, t), A = a.p || ctx.zetaTip(t, zq), B = b.p || ctx.zetaTip(t, zq); if (a.tr) { const e = a.fast ? S(a.t, b.t, t) : f; cv.getPointAt(lerp(UA[a.tr[0]], UA[a.tr[1]], e), out); if (B !== ANCH[a.tr[1]]) out.lerp(B, S(.6, 1, e)); if (a.tr[0] === 8 && a.tr[1] === 0) { cv.getPointAt(lerp(UA[8], 0, f), out); } } else if (a.orb && b.orb) { const w = (t - a.t) * .42; out.copy(POS.ring).add(V(-Math.cos(w) * 13, 1.4 * Math.sin(w * .7), Math.sin(w) * 13 + 3 * (1 - S(0, 3, t - a.t)))); } else { out.lerpVectors(A, B, f); if (!a.p !== !b.p) { /* joins the curve */ } } return out; }
  /** How far the glowing path has been drawn (0..1 of its length). */
  const HK = [[0, 0], [24.3, 0], [26, 1], [31.7, 1], [33.4, 2], [43.2, 2], [45.4, 3], [57.5, 3], [59.6, 4], [68.7, 4], [70.4, 5], [83.2, 5], [84.6, 6], [91.5, 6], [93.2, 7], [102.4, 7], [103.9, 8], [118, 8], [120.3, 9], [145.2, 9], [149.6, 11], [999, 11]];
  const headAt = (t) => { let i = HK.length - 1; while (i > 0 && t < HK[i][0]) i--; const a = HK[i], b = HK[Math.min(i + 1, HK.length - 1)]; return lerp(UA[a[1]], UA[b[1]], SS(a[0], b[0], t)); };

  // ---------- light ----------
  const N = { key: [0x8fb0ff, .55, [-4, 9, 5]], hemi: .28, spark: 5, lamp: [0xff8a3a, 0, [0, 1, 0]], env: .22, fog: [0x050a16, .012], ex: 1, bl: .5, haze: 0x000000 };
  const L = (t, o) => ({ t, ...N, ...o });
  const LK = [
    L(0, { lamp: [0xffa058, 19, [0, 1.1, 0]], key: [0x86a6ff, .42, [-6, 9, -7]], hemi: .20, spark: 1.6, fog: [0x060c1a, .009] }),
    L(24.6, { key: [0xffc890, 1.9, [-6, 5, 4]], hemi: .16, spark: 2.6, env: .2, haze: 0x0a0502 }),
    L(32.6, { key: [0xffd9ae, 2.1, [5, 6, 5]], hemi: .3, spark: 6, env: .35, haze: 0x0a0603 }),
    L(39.4, { bl: .6 }),
    L(44.8, { key: [0xd8ecff, 1.9, [4, 7, 5]], hemi: .22, env: .8, spark: 1.4, haze: 0x02060c }),
    L(58.2, { key: [0xffeedd, 1.5, [6, 8, 3]], hemi: .25, env: .5, spark: 1.2, haze: 0x02060c }),
    L(64.4, { fog: [0x030814, .012], bl: .55, haze: 0x020816 }),
    L(69.4, { key: [0xbfe0ff, 1.2, [3, 7, 6]], env: .6, haze: 0x03081a }),
    L(92.0, { key: [0xffffff, 2.0, [4, 7, 6]], hemi: .5, env: .6, spark: 5, haze: 0x021210 }),
    L(103, { haze: 0x090418 }), L(114.6, { bl: .7, haze: 0x030712 }),
    L(119.4, { key: [0xdfeeff, 1.6, [4, 7, 6]], env: 1.0, spark: 8, haze: 0x0a0604 }),
    L(134.6, { key: [0xdfeeff, 1, [4, 9, 6]], env: .6, haze: 0x04081a, spark: 9 }), L(143.6, { bl: .7 }), L(150, { bl: .5, haze: 0x000000 }),
    L(189.42, { key: [0xffa07a, 1.7, [30, 7, -9]], hemi: .85, spark: 6, env: 1.0, lamp: [0xff7a2a, 2.0, [0, .5, 0]], fog: [0x2b2338, .0042], ex: 1.12, bl: .45 }),
    L(Q.f_fire, { cut: 1, lamp: [0xffa058, 19, [0, 1.1, 0]], key: [0x86a6ff, .42, [-6, 9, -7]], hemi: .20, spark: 3, fog: [0x060c1a, .009] }),
    L(Q.f_word, { cut: 1, key: [0xffc890, 1.9, [-6, 5, 4]], hemi: .16, spark: 2, env: .2 }), L(Q.f_page, { cut: 1, key: [0xffd9ae, 2.1, [5, 6, 5]], hemi: .3, spark: 6, env: .35 }), L(Q.f_machine, { cut: 1, key: [0xffeedd, 1.5, [6, 8, 3]], hemi: .25, env: .5, spark: 1.2 }),
    L(Q.hands, { cut: 1, key: [0xffa882, 1.2, [30, 5, -8]], hemi: .75, spark: 3.2, env: .7, lamp: [0xff7a2a, 1.4, [0, .5, 0]], fog: [0x3a2b3c, .0045], ex: 1.12, bl: .45 }),
    L(230.9, { slow: 5, key: [0xffc27a, 3.6, [30, 5.2, -7.5]], hemi: .8, spark: 3, env: .8, lamp: [0xff7a2a, .6, [0, .5, 0]], fog: [0x7a4c3c, .0036], ex: 1.0, bl: .42 }),
  ];
  const ca = C(0), cb = C(0), mixc = (a, b, k, o) => o.copy(ca.set(a)).lerp(cb.set(b), k), va = V(), vb = V();
  function light(t, W, focus) { let i = LK.length - 1; while (i > 0 && t < LK[i].t) i--; const b = LK[i], a = LK[Math.max(0, i - 1)], k = b.cut || i === 0 || b.t === 189.42 ? 1 : S(b.t, b.t + (b.slow || 1.5), t), m = (q) => lerp(a[q], b[q], k);
    mixc(a.key[0], b.key[0], k, W.key.color); W.key.intensity = lerp(a.key[1], b.key[1], k); va.set(...a.key[2]).lerp(vb.set(...b.key[2]), k); W.key.position.copy(focus).add(va.normalize().multiplyScalar(26)); W.key.target.position.copy(focus);
    W.rim.position.copy(focus).add(vb.set(-va.x * .6, 5, -14)); W.rim.target.position.copy(focus); W.rim.intensity = t > 189.4 && !(t > Q.f_fire && t < Q.hands) ? .15 : (t > 43 && t < 69) || (t >= Q.f_machine && t < Q.hands) ? .06 : t > 24 && t < 43 ? .22 : .7;
    W.hemi.intensity = m('hemi'); { const dk = t >= 189.42 && !(t >= Q.f_fire && t < Q.hands); W.hemi.userData.c0 = W.hemi.userData.c0 || W.hemi.color.clone(); if (dk) W.hemi.color.set(0xe8b7a6); else W.hemi.color.copy(W.hemi.userData.c0); } W.spark.intensity = m('spark'); mixc(a.lamp[0], b.lamp[0], k, W.lamp.color); W.lamp.intensity = lerp(a.lamp[1], b.lamp[1], k); W.lamp.castShadow = !ctx.phone && W.lamp.intensity > 8; W.lamp.position.set(...a.lamp[2]).lerp(vb.set(...b.lamp[2]), k);
    { const n = t < 24.6 || (t >= Q.f_fire && t < Q.f_word) ? 'night' : t < 44 || (t >= Q.f_word && t < Q.f_machine) ? 'workshop' : t >= 189.42 && !(t >= Q.f_fire && t < Q.hands) ? 'dawn' : t < 69 || (t >= Q.f_machine && t < Q.hands) ? 'lab' : 'studio', e = W.envs[n]; W.scene.environment = e.env; W.scene.environmentIntensity = m('env') * .32 / Math.max(e.lum, .03); } mixc(a.fog[0], b.fog[0], k, W.scene.fog.color); W.scene.fog.density = lerp(a.fog[1], b.fog[1], k); W.finU.ex.value = m('ex'); W.finU.bl.value = m('bl'); mixc(a.haze, b.haze, k, W.skyU.uHaze.value); }

  // ---------- the swarm's story: [start, seconds, shape, curl] ----------
  const up = (o) => (o ? 1 : 0), R0 = POS, HRT = V(6.6, 4.5, 0);
  const shapes = {
    dust: { c: [0xffb060, 0x7fb8ff], size: .011, a: .30, j: .5, p: V(0, 0, 0) },
    dustT: { of: 'dust', c: [0xffb060, 0xd98a4a], size: .008, a: .16, j: .4, at: () => ({ p: at('tablet', [0, -5, 0]), s: .5 }) },
    person: { c: [0xffa040, 0xffd9a0], size: .012, a: .10, j: .015, at: (t) => ({ p: at('tablet', [-2.35, -1.66, .3]), r: [0, .7, 0], s: 1.62, rev: 9 }) },
    gone: { of: 'dust', c: [0xffa040, 0xffd9a0], size: .012, a: .26, j: .7, at: (t) => ({ p: at('tablet', [-3, -1 + (t - 30) * .2, 0]), s: .22 }) },
    stream: { c: [0xffb860, 0xfff0cf], size: .013, a: .22, j: .25, at: () => ({ p: at('press', [0, .3, 0]) }) },
    lattice: { c: [0x8fd8ff, 0x3a7fe0], size: .006, a: .06, j: .006, at: () => ({ p: at('trans', [0, -.62, -2.6]), s: .82 }) },
    askT: { of: 'ask', c: [0x9fd8ff, 0xffd090], size: .045, a: .13, j: .05, at: () => ({ p: at('tape', [0, .4, -7]), s: 6.2 }) },
    city: { c: [0x66c8ff, 0xffa040], size: .16, a: .75, j: .02, at: (t) => ({ p: at('chip', [((t * 5) % 6), -1, ((t * 5) % 6)]) }) },
    netdust: { of: 'dust', c: [0x66b8ff, 0xffb860], size: .03, a: .20, j: .4, at: () => ({ p: at('net', [0, -8, 0]), s: .7 }) },
    globe: { c: [0x4aa8ff, 0xffd48a], size: .020, a: .42, j: .004, at: (t) => ({ p: at('globe', [0, 0, 0]), r: [.42, 1.9 - (t - 84) * .20, 0], s: 5.02, rev: t < 83 ? 0 : S(83.9, 87.0, t) * 1.1 }) },
    waves: { c: [0x58b8ff, 0xffae4a], size: .020, a: .6, j: .03, at: (t) => ({ p: at('globe', [0, 0, 0]), rev: .4 + lin(87.8, 90.4, t) * .8 }) },
    halo: { of: 'orb', c: [0x5fe0b8, 0xffd48a], size: .024, a: .20, j: .3, at: () => ({ p: at('protein', [0, 0, 0]), s: 2.9 }) },
    galaxy: { c: [0x4ad8c0, 0xffc060], size: .052, a: 1.5, j: .01, at: (t) => ({ p: at('protein', [0, 0, 0]), r: [.1, t * .11, .06] }) },
    cell: { c: [0x46c8ff, 0xffb450], size: .042, a: .8, j: .03, at: (t) => ({ p: at('protein', [0, 0, 0]), r: [.1, t * .16, 0], s: 1.02 }) },
    zeta: { c: [0x5a86ff, 0xc07aff], size: .026, a: .5, j: .03, at: (t) => ({ p: ctx.zetaPos, r: ctx.zetaRot, s: 1, rev: Math.pow(lin(Q.nov - .6, Q.riemann + .2, t), .8) * 1.05 + (t > Q.riemann ? .1 : 0) }) },
    climb: { c: [0x66b8ff, 0xffd48a], size: .16, a: .14, j: .3, at: (t) => ({ p: V(269.4, 152, 0), r: [0, -t * .5, 0], s: .60 }) },
    far: { of: 'dust', c: [0x7fb8ff, 0xffd48a], size: .5, a: .16, j: 1, at: () => ({ p: V(140, 10, -10), s: 4 }) },
    gears: { of: 'orb', c: [0xffb050, 0x7fd0ff], size: .012, a: .07, j: .4, at: () => ({ p: at('loop', [1, 0, -2]), s: 9 }) },
    disc: { c: [0xffd9a0, 0xff7a30], size: .10, a: .30, j: .1, at: (t) => ({ p: at('ring', [0, 0, 0]), r: [-.1, -t * .22, .1], s: 5.4 }) },
    crowd: { c: [0xffb452, 0x6cc4ff], size: .042, a: 1.1, j: .02, at: () => ({ p: at('ring', [-24, -.2, 0]), r: [0, -Math.PI / 2, 0], s: 1.0 }) },
    seed0: { of: 'seeds', c: [0xffe0b0, 0xffa060], size: .022, a: .5, j: .4, at: () => ({ p: V(5, 3, 0), s: 7 }) },
    heart: { c: [0xff8a6a, 0x9ff5d0], size: .026, a: .55, j: .012, at: (t) => { const b = Math.pow(Math.abs(Math.sin((t - 191) * 3.4)), 10); return { p: HRT, r: [0, -Math.PI / 2 + .5 * Math.sin((t - 191) * .5), 0], s: 1.45 * (1 + .06 * b) }; } },
    book: { c: [0xfff0c8, 0xffb04a], size: .014, a: .16, j: .008, at: (t) => ({ p: V(-2.72, hh(-3.4, 1.5) + .82, 1.86), r: [0, 1.1 + .0 * t, 0], s: .40 }) },
    wind: { c: [0xffd48a, 0xffffff], size: .14, a: .14, j: .5, at: (t) => ({ p: V(78, -5, -12), r: [0, Math.PI, 0], rev: lin(198.5, 200.6, t) * 1.15 }) },
    ask: { c: [0xffe0a8, 0x9fd8ff], size: .05, a: .20, j: .04, at: () => ({ p: V(16, 8.6, -.8), r: [0, -Math.PI / 2, 0], s: 4.2 }) },
    stars: { c: [0xffe6bf, 0x8fc8ff], size: .075, a: .75, j: .03, at: (t) => ({ p: V(20, 10.4, -1), r: [.35, t * .12, .95], s: .92, a: .30 * (1 - .8 * win(205.9, 206.4, 207.3, 208, t)) }) },
    orb: { c: [0xffd48a, 0xffffff], size: .055, a: .26, j: .06, at: (t) => ({ p: ctx.orbAt, r: [.2, t * .3, 0], s: 3.0 }) },
    seeds: { c: [0xffe2b0, 0xffa060], size: .008, a: .16, j: .5, at: () => ({ p: V(2, 2, 0), s: 6 }) },
    dawn: { of: 'dust', c: [0xffe2b0, 0xffb080], size: .010, a: .14, j: .9, at: (t) => ({ p: V(4, (t - 231) * .10, 0), s: .55 }) },
    out: { of: 'dust', c: [0, 0], size: .02, a: 0 },
  };
  const SW = [[-1, 1, 'dust'], [24.4, 1.6, 'dustT', 3], [28.4, 1.5, 'person', 1], [30.9, 1.9, 'gone', 1.2], [35.8, 1.8, 'stream', 3], [44.4, 2, 'lattice', 3], [52.2, 2.4, 'askT', 3], [58.4, 2.0, 'out', 4], [64.2, 1.9, 'city', 6], [69.0, 1.8, 'netdust', 5], [82.9, 1.7, 'globe', 4], [87.5, 1.4, 'waves', 3], [91.6, 1.8, 'halo', 4], [96.7, 1.9, 'galaxy', 3], [99.6, 2.0, 'cell', 3], [102.6, 1.6, 'zeta', 3], [114.4, 1.8, 'far', 12], [119.4, 2, 'gears', 5], [134.2, 1.8, 'far', 6], [150.0, 2.4, 'disc', 6], [169.6, 2.0, 'crowd', 4], [177.0, 2.4, 'disc', 6], [189.42, .02, 'seed0', 0], [190.6, 1.8, 'heart', 2], [194.7, 1.4, 'book', 1.4], [197.9, 1.5, 'wind', 4], [200.9, 1.7, 'ask', 4], [203.5, 1.9, 'stars', 3], [207.8, 2.2, 'orb', 4], [216.0, 1.6, 'dawn', 3], [Q.f_fire - .01, .005, 'out', 0], [Q.f_page, .005, 'stream', 0], [Q.f_machine, .005, 'out', 0], [Q.hands, .005, 'seeds', 0], [230.8, 4, 'dawn', 2]];

  // ---------- sky ----------
  function sky(t, W) { const u = W.skyU, fl = t >= Q.f_fire && t < Q.hands; const hill = t >= 189.42 && !fl; let d = 0; if (hill) d = lerp(.36, .50, lin(189.4, 230, t)); d = hill ? lerp(d, 1, S(229.5, 236.5, t)) : 0; u.uDawn.value = d; u.uCloud.value = hill ? .9 : 0; const y = hill ? lerp(-.085, .075, SS(229.6, 239, t)) : -.2; u.uSun.value.set(1, y, -.25).normalize(); u.uRot.value = t < 27 ? t * .006 + .55 * SS(16.2, 20.6, t) : .4 + t * .002; u.uStar.value = 1.15; }
  const flash = (t) => Math.max(t < 189.42 ? Math.pow(S(188.0, 189.42, t), 2) : Math.exp(-(t - 189.42) * 2.3), ...[Q.f_fire, Q.f_word, Q.f_page, Q.f_machine, Q.hands].map((c) => t >= c ? .42 * Math.exp(-(t - c) * 9) : 0), t > Q.riemann ? .30 * Math.exp(-(t - Q.riemann - .1) * 3) : 0);
  const fade = (t) => t < 0 ? 0 : S(ctx.dur - 1.0, ctx.dur, t) * 0;
  // ---------- dark glass floors, and rays of light ----------
  const floors = [
    { p: at('net', [0, -3.45, 0]), R: 34, k: (t) => S(69.0, 71, t) * (1 - S(82.6, 84, t)), free: ['net'], soft: .9, amt: 2.6 },
    { p: at('zeta', [4.4, -3.5, 4]), R: 34, k: (t) => S(102.4, 104.4, t) * (1 - S(114.2, 116, t)), free: ['zeta'], soft: .8, amt: 2.4 },
    { p: at('loop', [0, -2.88, 0]), R: 30, k: (t) => S(118.4, 120, t) * (1 - S(133.8, 134.8, t)), free: ['loop'], soft: .6, amt: 2.0 },
    { p: at('cols', [6, -.012, 0]), R: 44, k: (t) => S(134.7, 135.6, t) * (1 - S(144, 146, t)), free: ['cols'], soft: .8, amt: 1.4 },
  ];
  const rp = V();
  function rays(t, W, cam, free) { const hill = t >= 189.42 && !(t >= Q.f_fire && t < Q.hands); let k = 0; if (hill && !(free && free !== 'morning')) { rp.copy(W.skyU.uSun.value).multiplyScalar(400).add(cam.position); k = .55 * S(231.5, 236.5, t); } else if (t > 178 && t < 189.42) { rp.copy(POS.ring); k = .5 * S(180.5, 186, t); } else if (t > 32.8 && t < 42) { rp.set(-5.65, 2.35, -3.36).add(POS.press); k = .5 * S(32.8, 33.8, t) * (1 - S(39.5, 41.5, t)); } if (k > .001) { rp.project(cam); if (rp.z > 1) k = 0; W.ray.s.set(rp.x * .5 + .5, rp.y * .5 + .5); k *= 1 - S(.7, 1.3, Math.max(Math.abs(rp.x), Math.abs(rp.y))); } W.ray.k = k; }
  return { floors, rays, LIVE, cams, camera, spark, headAt, light, shapes, SW, sky, flash, fade, UA };
}
