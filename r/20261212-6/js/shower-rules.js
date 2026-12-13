// shower-rules.js: the valve rule as pure logic (no three.js), so node can run it.
// Spec: v2/notes/shower-rules.md, sections (a.4), (b), (c), (d), (e). Notes: v2/notes/shower-kit.md.
//
// Kit frame (top view, as seen from the bathroom), metres, y up:
//   x runs along the front from 0 (the HEAD end) to W (the VALVE end); z runs from the back wall (0) to the
//   open front (D); y = 0 is the room floor. Three walls: back (z = 0), head (x = 0), valve (x = W).
//   The enclosure (fixed glass, or pony wall + glass) stands on the head half of the front; the entry is the
//   rest of the front; the valve is on the wall at x = W, by the entry. A tub is the one exception: head,
//   valve and spout stack on the wall at x = 0.
//   `mirror: true` is carried as a flag; the numbers here stay in the unmirrored frame (the kit flips the group).
//
// Exports: RULE · FOOTPRINT · PRESETS · resolveOptions(opts) · layoutShower(opts) · validateShower(meta)
//          · describe(opts) (= layoutShower) · checkShower(meta) (validateShower with `pass` aliases)

export const RULE = {
  X: 0.75,          // min horizontal distance, valve centre to the spray centre
  Y: 0.55,          // max horizontal distance, valve centre to the nearest point of the entry
  A: 0.95,          // min valve centre height
  B: 1.35,          // max valve centre height (lever)
  Bdigital: 1.60,   // max height of a digital control plate
  R: 0.75,          // arm reach from the dry standing point
  S: 0.25,          // clearance between the standing point and the edge of the spray disc
  sprayRadius: 0.45,
  minEntry: 0.56,
  headToValve: 1.0, // a.4 rule 5: seen 1.06 / 1.16 / 1.42, never less than 1 m
  endMargin: 0.25,  // the standing point is on the entry, at least this far from each end
  tubLo: 0.30, tubHi: 0.45,   // tub: valve centre between rim + 0.30 and rim + 0.45
  minSetback: 0.10, // valve centre at least this far behind the front line, so the trim sits on the wall (a.4 rule 2 says 0.2; the digital plate is 0.13)
};

// W along the front, D back to front. shower-rules (c).
export const FOOTPRINT = {
  alcove: { W: 1.524, D: 0.813 },        // tub-to-shower alcove (60 x 32 in)
  ponyCorner: { W: 1.468, D: 0.787 },    // the Design-page proposal (58 x 31 in)
  walkIn: { W: 1.570, D: 0.920 },        // the basement walk-in (62 x 36 in)
  walkInBench: { W: 1.520, D: 0.990 },   // the primary walk-in, widened from 1.34 so the bench and entry both fit
};

// Default fixed-glass width per footprint (shower-rules c, DESIGN-SPEC 2.4)
const GLASS_W = { alcove: 0.70, ponyCorner: 0.70, walkIn: 0.64, walkInBench: 0.75 };

export const PONY = {
  length: 0.812, top: 1.207, thick: 0.11, round: 0.2,           // the half wall
  capW: 0.114, capT: 0.027, capTop: 1.234, capLen: 0.609,       // wood cap
  glassLen: 0.607, glassT: 0.010, glassTop: 1.981,              // glass on the cap
};
export const GLASS = { thick: 0.012, height: 1.95, channel: 0.032, clipY: 1.85 };
export const TUB = { width: 0.81, rim: 0.48, valveUp: 0.38, spoutUp: 0.16, headY: 2.02, stationary: 0.70, slider: 0.75, rail: 1.936 };

// The canonical layouts of shower-rules (d), as kit options.
export const PRESETS = {
  alcoveGlass: { label: 'Alcove, glass only', footprint: 'alcove', enclosure: 'glass', threshold: 'curb', finish: 'subway', head: 'wallArm', valve: 'lever' },
  alcovePony: { label: 'Alcove, pony wall + glass', footprint: 'alcove', enclosure: 'pony', threshold: 'curb', finish: 'subway', head: 'wallArm', valve: 'lever' },
  ponyCorner: { label: 'Corner, pony wall + glass (Design page)', footprint: 'ponyCorner', enclosure: 'pony', threshold: 'curbless', finish: 'microcement', head: 'rain', valve: 'digital', handShower: true },
  walkIn: { label: 'Walk-in', footprint: 'walkIn', enclosure: 'glass', threshold: 'curb', finish: 'subway', head: 'wallArm', valve: 'lever' },
  walkInBench: { label: 'Walk-in with corner bench', footprint: 'walkInBench', enclosure: 'glass', threshold: 'curb', finish: 'subway', head: 'wallArm', valve: 'lever', valveY: 1.26, valveSetback: 0.22, bench: true },
  tub: { label: 'Tub (the exception)', type: 'tub', footprint: 'alcove', finish: 'subway', head: 'wallArm', valve: 'lever' },
};

const ALIAS = { head: { wall: 'wallArm', arm: 'wallArm' }, finish: { tile: 'subway' } };
const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);

// Normalise options: preset, aliases, defaults. Pure; returns a new object.
export function resolveOptions(opts = {}) {
  if (typeof opts === 'string') opts = { preset: opts };
  const base = opts.preset && PRESETS[opts.preset] ? { ...PRESETS[opts.preset] } : {};
  const o = { ...base, ...opts };
  delete o.label;
  o.type = o.type === 'tub' ? 'tub' : 'shower';
  let fp = o.footprint ?? 'alcove';
  let key = null, W, D;
  if (typeof fp === 'string') {
    if (!FOOTPRINT[fp]) throw new Error(`shower-rules: unknown footprint "${fp}"`);
    key = fp; ({ W, D } = FOOTPRINT[fp]);
  } else { W = num(fp.W, 1.524); D = num(fp.D, 0.813); }
  o.footprintKey = key; o.W = W; o.D = D;
  o.head = ALIAS.head[o.head] || o.head || 'wallArm';
  if (o.head !== 'wallArm' && o.head !== 'rain') o.head = 'wallArm';
  o.finish = ALIAS.finish[o.finish] || o.finish || 'subway';
  if (o.finish !== 'subway' && o.finish !== 'microcement') o.finish = 'subway';
  o.enclosure = o.enclosure === 'pony' ? 'pony' : 'glass';
  o.threshold = o.threshold === 'curbless' ? 'curbless' : 'curb';
  o.valve = o.valve === 'digital' ? 'digital' : 'lever';
  o.drain = o.drain === 'linear' || o.drain === 'point' ? o.drain : (o.finish === 'microcement' ? 'point' : 'linear');
  o.bench = !!o.bench;
  o.niche = o.niche !== false;
  o.grabBar = o.grabBar !== false;
  o.handShower = !!o.handShower;
  o.mirror = !!o.mirror;
  o.era = o.era === 'old' ? 'old' : 'new';
  o.wallT = num(o.wallT, 0.11);
  o.wallH = num(o.wallH, 2.2);
  o.glassW = num(o.glassW, GLASS_W[key] ?? 0.70);
  o.check = o.check !== false;
  return o;
}

const hd = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function nearestOnSeg(a, b, p) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz;
  const t = L2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2)) : 0;
  return [a[0] + dx * t, a[1] + dz * t];
}
const onSeg = (s, p, eps = 1e-6) => hd(nearestOnSeg(s.a, s.b, p), p) <= eps;

// The dry standing point: on the entry, at least RULE.endMargin from each end, within reach of the valve
// and clear of the spray disc. Returns the qualifying point nearest the valve, or null.
export function findDryPoint(meta) {
  const [e0, e1] = meta.entry, L = hd(e0, e1), m = RULE.endMargin;
  if (L < 2 * m) return null;
  const v = [meta.valve.pos[0], meta.valve.pos[2]], sc = meta.spray.centre, need = meta.spray.radius + RULE.S;
  let best = null, bestD = Infinity;
  for (let i = 0; i <= 40; i++) {
    const t = (m + (L - 2 * m) * (i / 40)) / L;
    const p = [e0[0] + (e1[0] - e0[0]) * t, e0[1] + (e1[1] - e0[1]) * t];
    const dv = hd(p, v);
    if (dv <= RULE.R && hd(p, sc) >= need && dv < bestD) { best = p; bestD = dv; }
  }
  return best;
}

// The metadata of one shower in the kit frame. Everything a page or the kit needs to place parts, and
// everything validateShower checks. Overrides for tests and the "v1 mistake": valveWall ('head'|'back'|'valve'),
// valveX / valveZ / valveY / valveSetback, headZ.
export function layoutShower(opts = {}) {
  const o = resolveOptions(opts);
  const { W, D } = o;
  const meta = {
    type: o.type, footprint: o.footprintKey, W, D, wallH: o.wallH, wallT: o.wallT, mirror: o.mirror,
    options: o,
    walls: {
      back: { a: [0, 0], b: [W, 0], normal: [0, 1] },
      head: { a: [0, 0], b: [0, D], normal: [1, 0] },
      valve: { a: [W, 0], b: [W, D], normal: [-1, 0] },
    },
    front: [[0, D], [W, D]],
  };
  const hz = num(o.headZ, D / 2);

  if (o.type === 'tub') {
    const rim = TUB.rim;
    meta.tub = { rim, width: Math.min(D, TUB.width), length: W };
    meta.head = o.head === 'rain'
      ? { wall: 'head', kind: 'rain', pos: [0.38, TUB.headY, hz], arm: 0.36, dia: 0.20 }
      : { wall: 'head', kind: o.head, pos: [0.12, TUB.headY, hz], dia: 0.16 };
    const vy = num(o.valveY, rim + TUB.valveUp);
    meta.valve = { wall: o.valveWall || 'head', kind: o.valve, pos: [0, vy, hz] };
    if (meta.valve.wall === 'valve') meta.valve.pos[0] = W;
    meta.spout = { wall: 'head', pos: [0, rim + TUB.spoutUp, hz], reach: 0.147 };
    meta.spray = { centre: [0.40, hz], radius: RULE.sprayRadius };
    // sliding glass across the whole front: stationary pane at the valve (head) end, slider beyond it
    meta.enclosure = [
      { kind: 'tubGlass', a: [0, D], b: [W, D], top: TUB.rail },
    ];
    meta.entry = [[TUB.stationary, D], [W, D]];
    meta.entryWidth = W - TUB.stationary;
    meta.dry = [Math.min(W - 0.3, TUB.stationary + 0.45), D + 0.3];
    meta.grabBar = o.grabBar === false ? null : { wall: 'back', centre: [W / 2, rim + 0.35, 0], length: 0.54 };
    meta.niche = o.niche ? { wall: 'back', centre: [W * 0.62, 1.14 + 0.185, 0], w: 0.35, h: 0.37, d: 0.10, sill: 1.14 } : null;
    meta.handShower = o.handShower ? { wall: 'head', pos: [0.02, 1.50, hz + 0.19] } : null;
    meta.drain = null; meta.bench = null; meta.curb = null; meta.threshold = 'tub';
    meta.stand = [W - 0.35, D + 0.32];
    return meta;
  }

  // ---- head and spray zone
  meta.head = o.head === 'rain'
    ? { wall: 'head', kind: 'rain', pos: [0.38, 1.98, hz], arm: 0.36, dia: 0.20 }
    : { wall: 'head', kind: 'wallArm', pos: [0.15, 1.93, hz], dia: 0.16 };
  meta.spray = { centre: [o.head === 'rain' ? 0.38 : 0.40, hz], radius: RULE.sprayRadius };

  // ---- enclosure and entry
  const encLen = o.enclosure === 'pony' ? PONY.length : o.glassW;
  meta.enclosure = o.enclosure === 'pony'
    ? [{ kind: 'pony', a: [0, D], b: [PONY.length, D], top: PONY.top }, { kind: 'ponyGlass', a: [0, D], b: [PONY.glassLen, D], top: PONY.glassTop }]
    : [{ kind: 'glass', a: [0, D], b: [o.glassW, D], top: GLASS.height }];
  meta.entry = [[encLen, D], [W, D]];
  meta.entryWidth = W - encLen;

  // ---- valve: on the valve wall, by the entry
  const digital = o.valve === 'digital';
  const setback = num(o.valveSetback, digital ? 0.13 : (o.footprintKey === 'walkIn' ? 0.45 : 0.25));
  const vy = num(o.valveY, digital ? 1.52 : 1.10);
  const wall = o.valveWall || 'valve';
  let vpos;
  if (wall === 'valve') vpos = [W, vy, D - setback];
  else if (wall === 'head') vpos = [0, vy, num(o.valveZ, hz)];          // the v1 mistake: under the head
  else vpos = [num(o.valveX, W / 2), vy, 0];
  if (typeof o.valveX === 'number' && wall === 'valve') vpos[0] = o.valveX;
  if (typeof o.valveZ === 'number' && wall !== 'head') vpos[2] = o.valveZ;
  meta.valve = { wall, kind: o.valve, pos: vpos, setback };

  // ---- threshold, drain, fixtures
  meta.threshold = o.threshold;
  meta.curb = o.threshold === 'curb' ? { w: 0.07, top: 0.043, a: [0, D], b: [W, D] } : null;
  meta.panTop = o.threshold === 'curb' ? 0.012 : -0.005;     // at x = W; the floor falls 2% toward the drain
  meta.drain = o.drain === 'linear'
    ? { kind: 'linear', x: 0.27, z0: 0.05, z1: D - 0.05, w: 0.044 }
    : { kind: 'point', x: o.head === 'rain' ? W / 2 : W / 2, z: D / 2, size: 0.10 };
  meta.grabBar = o.grabBar ? { wall: 'back', centre: [W * 0.5, 0.91, 0], length: 0.60 } : null;
  meta.niche = o.niche ? { wall: 'back', centre: [W * 0.5, 1.14 + 0.185, 0], w: 0.35, h: 0.37, d: 0.10, sill: 1.14 } : null;
  meta.bench = o.bench ? { corner: 'back-valve', legX: 0.36, legZ: 0.46, top: 0.475, t: 0.058 } : null;
  if (meta.bench && meta.grabBar) meta.grabBar.centre[0] = Math.min(meta.grabBar.centre[0], W - 0.36 - 0.34);
  meta.handShower = o.handShower ? { wall: 'head', pos: [0.02, 1.50, hz + 0.19] } : null;
  meta.dry = findDryPoint(meta);
  meta.stand = [W - 0.02 - 0.25, D + 0.32];
  return meta;
}
export const describe = layoutShower;

// The self-test of shower-rules (e). Returns { ok, pass, failed, checks: [{ name, ok, pass, value, limit }] }.
export function validateShower(meta) {
  const checks = [];
  const add = (name, ok, value, limit) => checks.push({ name, ok: !!ok, pass: !!ok, value: typeof value === 'number' ? +value.toFixed(3) : value, limit });
  const v = meta.valve, h = meta.head, sc = meta.spray.centre;
  const vxz = [v.pos[0], v.pos[2]];
  if (meta.type === 'tub') {
    const rim = meta.tub.rim;
    add('tub: valve on the head wall', v.wall === h.wall, v.wall, `== ${h.wall}`);
    add('tub: valve height above the rim', v.pos[1] >= rim + RULE.tubLo - 1e-6 && v.pos[1] <= rim + RULE.tubHi + 1e-6, v.pos[1] - rim, `${RULE.tubLo}..${RULE.tubHi}`);
    add('tub: spout below the valve', meta.spout.pos[1] < v.pos[1], meta.spout.pos[1], `< ${v.pos[1].toFixed(3)}`);
    add('tub: spout on the valve wall', meta.spout.wall === v.wall, meta.spout.wall, `== ${v.wall}`);
  } else {
    add('valve not on the head wall', v.wall !== h.wall, v.wall, `!= ${h.wall}`);
    add('valve to spray centre', hd(vxz, sc) >= RULE.X, hd(vxz, sc), `>= ${RULE.X}`);
    add('valve to head', hd(vxz, [h.pos[0], h.pos[2]]) >= RULE.headToValve, hd(vxz, [h.pos[0], h.pos[2]]), `>= ${RULE.headToValve}`);
    const ne = nearestOnSeg(meta.entry[0], meta.entry[1], vxz);
    add('valve to entry', hd(vxz, ne) <= RULE.Y, hd(vxz, ne), `<= ${RULE.Y}`);
    const top = v.kind === 'digital' ? RULE.Bdigital : RULE.B;
    add('valve height', v.pos[1] >= RULE.A && v.pos[1] <= top, v.pos[1], `${RULE.A}..${top}`);
    const D = meta.D, W = meta.W, e = 1e-6;
    add('valve inside the shower', v.pos[0] >= -e && v.pos[0] <= W + e && v.pos[2] >= -e && v.pos[2] <= D + e, `[${v.pos[0].toFixed(2)}, ${v.pos[2].toFixed(2)}]`, `x 0..${W.toFixed(3)}, z 0..${D.toFixed(3)}`);
    add('valve setback from the front', D - v.pos[2] >= RULE.minSetback - e, D - v.pos[2], `>= ${RULE.minSetback}`);
    const dry = findDryPoint(meta);
    add('dry standing point within reach', !!dry, dry ? `[${dry.map((n) => n.toFixed(2)).join(', ')}]` : 'none', `on the entry, <= ${RULE.R} to the valve, >= ${(meta.spray.radius + RULE.S).toFixed(2)} from the spray centre`);
    const nf = nearestOnSeg(meta.front[0], meta.front[1], sc);
    const encHit = meta.enclosure.some((s) => onSeg(s, nf, 1e-4));
    const entryHit = onSeg({ a: meta.entry[0], b: meta.entry[1] }, nf, 1e-4) && !encHit;
    add('enclosure faces the spray', encHit && !entryHit, `[${nf.map((n) => n.toFixed(2)).join(', ')}]`, 'on an enclosure segment');
    add('entry width', meta.entryWidth >= RULE.minEntry, meta.entryWidth, `>= ${RULE.minEntry}`);
  }
  const failed = checks.filter((c) => !c.ok).map((c) => c.name);
  return { ok: failed.length === 0, pass: failed.length === 0, failed, checks };
}
export const checkShower = (metaOrOpts) => validateShower(metaOrOpts && metaOrOpts.walls ? metaOrOpts : layoutShower(metaOrOpts));
