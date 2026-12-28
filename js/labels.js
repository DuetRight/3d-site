// Labels that draw themselves: a dot on the thing, a line, then two to four words.
import { V, C, S, SS, clamp, lerp, lin } from './world.js';
import { POS, ANCH } from './director.js';
import { DBL } from './minds.js';
const at = (st, a) => (t) => POS[st].clone().add(V(...a));
const fmt = (n) => Math.round(n).toLocaleString('en-US');

export function labelList(ctx) {
  const Q = ctx.cue, h = ctx.hands, L = [], add = (t0, t1, p, text, sub, off = [90, -70], o = {}) => L.push({ t0, t1, p: typeof p === 'function' ? p : () => p, text, sub, off, ...o });
  const sp = (t) => ctx.sparkPos;
  add(Q.eye + .9, 5.9, sp, 'this spark', '', [84, -58], { ring: 26 });
  add(Q.fire + 1.5, 9.8, V(0, 1.1, 0), 'fire', 'used about 1 million years ago', [120, -110]);
  add(Q.warm + 1.0, 14.6, h[1].clone().add(V(.1, .35, -.6)), 'warmth', '', [-70, -90]);
  add(Q.warm + 1.9, 14.6, V(0, .9, 0), 'light', '', [120, -40]);
  add(Q.warm + 2.9, 14.6, h[2].clone().add(V(.3, .0, -.4)), 'a place to sit together', '', [70, -110]);
  add(Q.hand + 1.0, 18.4, sp, 'hand to hand', '', [70, -80], { ring: 20 });
  add(Q.voice + 2.2, 25.0, V(-1.55, 1.05, -1.25).add(V(2.4, 0, 2.4)), 'as far as a voice', '', [110, 60]);
  add(Q.clay + .9, 29.3, at('tablet', [-.75, .9, .4]), 'words in clay', 'about 5,000 years ago', [-120, -90]);
  add(Q.outlive + .2, 33.0, at('tablet', [.6, .4, .4]), 'the words stay', '', [120, -80]);
  add(Q.outlive + 1.1, 32.6, at('tablet', [-2.6, .5, .3]), 'the writer is gone', '', [-60, -100]);
  add(Q.press + .6, 36.3, at('press', [0, -.45, .7]), 'movable type', 'Gutenberg Bible, around 1455', [130, 90]);
  add(Q.fly + .7, 39.4, at('press', [9.5, 5.4, 0]), 'page after page', '', [90, -110]);
  add(Q.sooner + 1.0, 44.4, ANCH[0], 'fire', '1,000,000 years ago', [-20, -110], { node: 1 });
  add(Q.sooner + 1.7, 44.4, ANCH[1], 'writing', '5,000 years ago', [-40, -130], { node: 1 });
  add(Q.sooner + 2.6, 44.4, ANCH[2], 'printing', '570 years ago', [-60, -110], { node: 1 });
  add(Q.transistor + .4, 52.0, at('trans', [.1, -.62, .3]), 'a tiny switch', 'the first transistor, December 1947', [130, 70]);
  add(Q.y1947 + 1.4, 49.0, at('trans', [.5, .3, .3]), 'gold foil', '', [110, -90]);
  add(Q.y1947 + 2.2, 49.0, at('trans', [-.9, -.85, .75]), 'germanium', '', [-110, 60]);
  add(Q.turing + .9, 58.0, at('tape', [-4.4, .95, 0]), 'Alan Turing, 1950', 'asked in the journal Mind', [40, -110]);
  add(Q.chip + 1.9, 63.8, at('chip', [.6, .05, -.4]), (t) => fmt(lerp(0, 2300, S(Q.chip + 1.9, Q.chip + 4.0, t))) + ' switches', 'Intel 4004, 1971. Every one is drawn here.', [70, -190], { big: 1 });
  add(Q.billion + .3, 69.2, at('chip', [0, 5, -24]), (t) => fmt(Math.exp(lerp(Math.log(2300), Math.log(336e9), SS(Q.billion + .3, Q.billion + 3.0, t)))), 'switches in one processor today', [0, -120], { big: 1, noline: 1 });
  add(Q.rules + .7, 73.4, at('net', [-4.2, 2.3, 3.2]), 'rules by hand', '', [-20, -80]);
  add(Q.learn + .6, 76.2, at('net', [-7, 1.2, 0]), 'examples', '', [-70, -100]);
  add(Q.learn + 1.8, 76.2, at('net', [6.4, 0, 0]), 'its answer', '', [60, 90]);
  add(Q.attn + 1.1, 83.4, at('net', [0, 3.2, 4.6]), 'the transformer', 'June 2017', [0, -46], { noline: 1 });
  add(Q.attn + 3.4, 83.4, at('net', [-1.9, -.9, 4.6]), 'every word weighs every other', '', [-50, 120]);
  add(Q.chat + 1.0, 87.7, at('globe', [-1.9, 3.1, 3.4]), 'open to the public', 'ChatGPT, November 2022', [-120, -90]);
  add(Q.chat + 2.6, 87.7, at('globe', [3.2, 1.0, 3.7]), 'about 100 million people', 'estimate for January 2023', [110, 90]);
  add(Q.back + .7, 92.0, at('globe', [-3.4, 1.4, 0]), 'we ask', '', [-50, -100]);
  add(Q.back + 1.7, 92.0, at('globe', [3.4, -1.4, 0]), 'it answers', '', [50, 100]);
  add(Q.protein + .5, 97.4, at('protein', [.9, .6, .3]), 'a protein folds', 'ubiquitin, drawn from its measured shape', [110, -100]);
  add(Q.protein + 2.4, 99.9, at('protein', [-5, 2, 3]), '200 million shapes', 'predicted by AlphaFold', [-70, -100], { big: 1 });
  add(Q.living + .8, 103.3, at('protein', [3.2, 2.2, 2.8]), 'inside living things', '', [90, -90]);
  add(Q.nov + 1.4, 108.0, (t) => ctx.zetaZero(1), 'it returns to zero', 'the zeta function', [-90, -110]);
  add(Q.riemann + .3, 114.6, (t) => ctx.zetaZero(5), 'proved', 'computer-checked, November 2026; journal review still ahead', [70, -165], { big: 1 });
  add(Q.puzzle + .8, 114.6, (t) => ctx.zetaZero(12), (t) => fmt(lerp(0, 167, S(Q.puzzle + .8, Q.puzzle + 2.4, t))) + ' years', 'of waiting, since 1859', [90, 90]);
  add(Q.what + .7, 119.3, POS.ring, 'the singularity?', '', [-140, 20], { big: 1 });
  add(Q.good + .9, 124.4, at('loop', [-7.6, -2.2, 0]), 'I. J. Good, 1965', 'he called it an intelligence explosion', [100, -120]);
  add(Q.build + 1.2, 129.8, at('loop', [-7.6, -2.2, 0]), 'a machine', '', [-60, 90]);
  add(Q.build + 3.2, 129.8, at('loop', [-4.9, -1.5, .4]), 'designs a better one', '', [50, -110]);
  add(Q.b2 + .5, 131.9, at('loop', [-1.6, -.4, 0]), 'a better one', '', [40, -130]);
  add(Q.b3 + .5, 134.6, at('loop', [3, 1.2, -.4]), 'a better one', '', [-30, -150]);
  add(Q.double + 1.4, 143.9, at('cols', [1.75, .3, .5]), 'twice as long', '', [-60, -80]);
  add(Q.double + 4.6, 143.9, at('cols', [7, 2.4, .6]), 'about every 7 months', 'task length since 2019, measured by METR', [-90, -150]);
  add(Q.climb + 1.0, 150.0, (t) => ctx.sparkPos, 'like a wall', '', [-120, -10]);
  add(Q.physics + 1.0, 156.2, at('ring', [0, 5.2, 0]), 'equations stop working', '', [120, -110]);
  add(Q.vinge + .9, 161.4, at('ring', [0, 3.2, 3.6]), 'Vernor Vinge, 1993', 'gave the future this name', [90, -120]);
  add(Q.vinge + 3.0, 165.2, at('ring', [0, -.4, -1.5]), 'we cannot see in', '', [-110, 100]);
  add(Q.kurz + .4, 170.0, at('ring', [0, 8.6, -10]), 'around 2045', 'forecast: Ray Kurzweil', [-40, -70]);
  add(Q.survey + 1.4, 177.0, at('ring', [-24, 2.0, -3]), 'yes by 2047', 'half the odds', [-70, -90]);
  add(Q.survey + 2.0, 177.0, at('ring', [-24, 2.0, 3]), 'later, or never', 'half the odds', [70, -90]);
  add(Q.forecast + .3, 180.2, at('ring', [0, 5.6, 0]), 'forecasts, not dates', '', [100, -90]);
  add(Q.farsee + .4, 185.8, at('ring', [0, .6, 0]), 'as far as we can see', '', [110, -130]);
  add(Q.ill + .7, 195.0, V(6.6, 4.9, .8), 'caught before it hurts', '', [110, -90]);
  add(Q.teach + .4, 198.6, V(-2.72, 1.75, 1.86), 'a patient teacher', '', [90, -90]);
  add(Q.energy + .3, 201.4, V(60, 14, -34), 'clean energy', '', [-60, -70]);
  add(Q.energy + 1.2, 201.4, (t) => V(ctx.homes[3].x, hh1(ctx.homes[3]), ctx.homes[3].z), 'every home', '', [40, 100]);
  add(Q.ask + 1.0, 205.9, V(16, 8.6, 1.6), 'questions still to ask', '', [100, 90]);
  add(Q.promise + .1, 207.7, V(20, 10.4, -1), 'not promised', '', [100, 80]);
  add(Q.cond + .7, 213.1, ctx.orbAt.clone().add(V(-3, 0, 0)), 'the machine', '', [-90, -40]);
  add(Q.cond + 2.6, 213.1, ctx.orbAt.clone().lerp(V(12, 1.2, 0), .55), 'under our control', 'Good’s own condition, 1965', [110, 30]);
  add(Q.upto + .1, 216.1, V(12.2, 1.6, 2.4), 'up to us', '', [70, -100]);
  add(Q.look + .7, 219.0, (t) => ctx.path.curve.getPointAt(.52), 'the whole journey', '', [-90, -100]);
  add(Q.same + .1, 221.2, sp, 'the same spark', '', [90, -80], { ring: 26 });
  add(Q.f_fire + .05, Q.f_word, sp, 'fire', '', [80, -60], { fast: 1 });
  add(Q.f_word + .05, Q.f_page, sp, 'word', '', [80, -60], { fast: 1 });
  add(Q.f_page + .05, Q.f_machine, sp, 'page', '', [80, -60], { fast: 1 });
  add(Q.f_machine + .05, Q.hands, sp, 'machine', '', [80, -60], { fast: 1 });
  add(Q.hands + .4, 230.4, sp, 'our hands', '', [80, -90], { ring: 26 });
  add(Q.morning + 1.0, 233.6, V(40, 3.2, -10), 'morning', '', [80, -80]);
  add(Q.ago + .5, 237.6, V(0, .5, 0), 'someone kept it alive', '', [-60, -120]);
  return L;
  function hh1(q) { return ctx.hh(q.x, q.z) + 1.6; }
}

export function makeLabels(host, svg, list, small) {
  const NS = 'http://www.w3.org/2000/svg', items = list.map((l) => { const d = document.createElement('div'); d.className = 'lab' + (l.big ? ' big' : ''); d.innerHTML = '<b></b>' + (l.sub ? '<span></span>' : ''); if (l.sub) d.lastChild.textContent = l.sub; const b = d.firstChild; if (typeof l.text === 'string') b.textContent = l.text; host.append(d); const g = document.createElementNS(NS, 'g'), a = document.createElementNS(NS, 'path'), c = document.createElementNS(NS, 'circle'), r = document.createElementNS(NS, 'circle'); a.setAttribute('class', 'ln'); c.setAttribute('class', 'dot'); r.setAttribute('class', 'rg'); g.append(a, c, r); svg.append(g); d.style.display = g.style.display = 'none'; return { l, d, b, g, a, c, r, on: false, w: 0, h: 0, tx: '' }; });
  const p = V(), placed = [];
  return function upd(t, cam, W, H, safe, force) {
    placed.length = 0; const k0 = W < 700 ? .62 : 1;
    for (const it of items) { const l = it.l; let on = t >= l.t0 && t < l.t1 + .35; let x = 0, y = 0; if (on) { p.copy(l.p(t)).project(cam); if (p.z > 1 || p.z < -1) on = false; x = (p.x * .5 + .5) * W; y = (-p.y * .5 + .5) * H; if (x < -60 || x > W + 60 || y < -60 || y > H + 60) on = false; }
      if (on !== it.on) { it.on = on; it.d.style.display = on ? '' : 'none'; it.g.style.display = on ? '' : 'none'; it.w = 0; } if (!on) continue;
      const v = l.fast ? .22 : 1, a = force ? 1 : lin(l.t0, l.t0 + .55 * v, t), b = force ? 1 : S(l.t0 + .3 * v, l.t0 + .75 * v, t), o = force ? 1 : 1 - S(l.t1, l.t1 + .35, t);
      const s = typeof l.text === 'function' ? l.text(t) : l.text; if (s !== it.tx) { it.tx = s; it.b.textContent = s; it.w = 0; } if (!it.w || l.big) { it.w = it.d.offsetWidth; it.h = it.d.offsetHeight; }
      let lx = x + l.off[0] * k0, ly = y + l.off[1] * k0; let right = l.off[0] > 10 ? 1 : l.off[0] < -10 ? -1 : 0; let bx = right > 0 ? lx : right < 0 ? lx - it.w : lx - it.w / 2, by = ly - it.h / 2;
      const wx = bx; bx = clamp(bx, safe.l, Math.max(safe.l, W - safe.r - it.w)); by = clamp(by, safe.t, H - safe.b - it.h);
      if (Math.abs(bx - wx) > 4) right = 0; for (const q of placed) { if (bx < q.x + q.w + 8 && bx + it.w + 8 > q.x && by < q.y + q.h + 6 && by + it.h + 6 > q.y) { const dn = q.y + q.h + 8, upy = q.y - it.h - 8; by = (by > q.y && dn + it.h < H - safe.b) || upy < safe.t ? dn : upy; } } placed.push({ x: bx, y: by, w: it.w, h: it.h });
      it.d.style.transform = `translate(${bx.toFixed(1)}px,${(by + (1 - b) * 8).toFixed(1)}px)`; it.d.style.opacity = b * o;
      const ex = right > 0 ? Math.max(bx - 7, Math.min(x, bx)) : right < 0 ? bx + it.w + 7 : clamp(x, bx + 8, bx + it.w - 8), ey = right ? by + it.h / 2 : by > y ? by - 5 : by + it.h + 5; const inBox = x > bx - 4 && x < bx + it.w + 4 && y > by && y < by + it.h;
      if (l.noline || inBox) it.a.setAttribute('d', ''); else { const mx = right ? lerp(x, ex, .55) : x; const sx = l.ring ? x + Math.sign(ex - x || 1) * l.ring * .7 : x, sy = l.ring ? y + Math.sign(ey - y || 1) * l.ring * .7 : y; const len = Math.hypot(mx - sx, ey - sy) + Math.abs(ex - mx); it.a.setAttribute('d', `M${sx.toFixed(1)} ${sy.toFixed(1)}L${mx.toFixed(1)} ${ey.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}`); it.a.style.strokeDasharray = len; it.a.style.strokeDashoffset = len * (1 - S(.1, 1, a)); }
      it.g.style.opacity = o; if (l.noline) { it.c.setAttribute('r', 0); it.r.setAttribute('r', 0); continue; }
      if (l.ring) { it.c.setAttribute('r', 0); it.r.setAttribute('cx', x); it.r.setAttribute('cy', y); it.r.setAttribute('r', l.ring); const cl = l.ring * 6.284; it.r.style.strokeDasharray = cl; it.r.style.strokeDashoffset = cl * (1 - S(0, .8, a)); } else { it.r.setAttribute('r', 0); it.c.setAttribute('cx', x); it.c.setAttribute('cy', y); it.c.setAttribute('r', 3.6 * S(0, .3, a) * (1 + .8 * Math.exp(-a * 5))); } }
  };
}
