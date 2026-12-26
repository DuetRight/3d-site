// What is on the path: obstacles, snacks and power-ups, laid out the same way every time for a chapter.
import * as THREE from 'three';
import { OBSTACLES } from './chapter.js';
import { rng } from './assets.js';
import { LANE, SIZE } from './player.js';

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const AHEAD = 150, BEHINDKEEP = 9;
const SNACK_SCALE = 1.55;

export class Course {
  constructor(world) {
    this.world = world;
    this.group = new THREE.Group();
    world.scene.add(this.group);
    this.pool = new Map();
    this.items = []; this.active = []; this.next = 0;
    this.time = 0;
  }

  clear() {
    for (const it of this.active) this.release(it);
    this.items = []; this.active = []; this.next = 0;
  }

  take(model) {
    const free = this.pool.get(model);
    let m = free && free.pop();
    if (!m) { m = this.world.lib.mesh(model, this.world.mat.prop); m.userData.model = model; }
    m.visible = true; m.rotation.set(0, 0, 0); m.scale.setScalar(1);
    this.group.add(m);
    return m;
  }

  release(it) {
    if (!it.mesh) return;
    this.group.remove(it.mesh);
    const k = it.mesh.userData.model;
    if (!this.pool.has(k)) this.pool.set(k, []);
    this.pool.get(k).push(it.mesh);
    it.mesh = null;
  }

  speedAt(ch, d) { return lerp(ch.speed[0], ch.speed[1], clamp(d / (ch.length - 40), 0, 1)); }

  // Lay out a chapter. Every row leaves a way through; snacks point at it.
  build(ch, opt = {}) {
    this.clear();
    const R = rng((opt.seed ?? ch.seed) * 7919 + 13);
    const L = ch.length, end = L - 38, items = [];
    const hard = clamp((ch.n - 1) / 5, 0, 1);
    const O = ch.obs;
    const lanes = [-1, 0, 1];
    const others = (a) => lanes.filter((l) => l !== a);
    const ob = (model, lane, d) => items.push({ kind: 'ob', model, def: OBSTACLES[model], d, lane, x: OBSTACLES[model].wide ? 0 : lane * LANE });
    const snack = (lane, d, y = 0.5) => items.push({ kind: 'sn', model: R.pick(ch.snacks), d, lane, x: lane * LANE, y });
    const line = (lane, d0, n, y = 0.5, step = 1.5) => { const m = R.pick(ch.snacks); for (let i = 0; i < n; i++) items.push({ kind: 'sn', model: m, d: d0 + i * step, lane, x: lane * LANE, y }); };
    const arc = (lane, d, v) => {
      const m = R.pick(ch.snacks);
      for (let i = -2; i <= 2; i++) {
        const dx = i * v * 0.14;
        const h = 1.5 - 12.5 * (dx / v) * (dx / v);
        items.push({ kind: 'sn', model: m, d: d + dx, lane, x: lane * LANE, y: Math.max(0.5, h + 0.4 * SIZE) });
      }
    };
    const weave = (a, b, d0, d1) => {            // a line that drifts from lane a to lane b
      const m = R.pick(ch.snacks), n = Math.max(3, Math.round((d1 - d0) / 1.6));
      for (let i = 0; i < n; i++) { const t = i / (n - 1); items.push({ kind: 'sn', model: m, d: lerp(d0, d1, t), lane: t < 0.5 ? a : b, x: lerp(a, b, t * t * (3 - 2 * t)) * LANE, y: 0.5 }); }
    };

    let d = 34, row = 0, lastSafe = 0, sincePower = 40;
    const tutorial = ch.n === 1 && !opt.endless;
    while (d < end) {
      const t = d / end, v = this.speedAt(ch, d);
      const gap = lerp(ch.gap[0], ch.gap[1], t) * v;
      let extra = 0, safe = lastSafe, drew = false;
      const want = R();
      let kind;
      if (tutorial && row === 0) kind = 'post';
      else if (tutorial && row === 1) kind = 'log';
      else if (tutorial && row === 2) kind = 'bar';
      else {
        const w = [
          ['hop', 3.0], ['post', 2.4 - hard], ['low', 2.2], ['gate', 1.4 + t + hard], ['log', 1.0 + hard * 0.6], ['bar', 1.0 + hard * 0.6],
          ['mix', 0.8 + t + hard], ['hopgate', (t + hard) * 1.1], ['rollgate', (t + hard) * 1.0], ['slalom', 0.5 + (t + hard) * 0.9], ['twohop', 0.4 + (t + hard) * 0.7],
        ];
        let sum = 0; for (const e of w) sum += Math.max(0, e[1]);
        let r = want * sum; kind = w[0][0];
        for (const e of w) { r -= Math.max(0, e[1]); if (r <= 0) { kind = e[0]; break; } }
      }
      if (tutorial && row < 3) items.push({ kind: 'hint', d: d - v * 2.6, text: ['steer', 'jump', 'roll'][row] });
      const a = R.pick(lanes);
      const J = () => R.pick(O.J), X = () => R.pick(O.X), Rr = () => R.pick(O.R);
      const snackHere = R.chance(0.82) || (tutorial && row < 3);
      switch (kind) {
        case 'hop':
          ob(J(), a, d); safe = a;
          if (snackHere) { arc(a, d, v); drew = true; }
          break;
        case 'post': {
          const lane = tutorial && row === 0 ? 0 : a;
          ob(X(), lane, d); safe = R.pick(others(lane));
          if (snackHere) { weave(lane, safe, d - Math.min(gap * 0.6, 10), d - 1.5); line(safe, d, 3); drew = true; }
          break;
        }
        case 'low':
          ob(Rr(), a, d); safe = a;
          if (snackHere) { line(a, d - 3, 5, 0.32); drew = true; }
          break;
        case 'gate': {
          const [b, c] = others(a);
          ob(X(), b, d); ob(R.chance(0.5) ? X() : J(), c, d); safe = a;
          if (snackHere) { line(a, d - 4.5, 6); drew = true; }
          break;
        }
        case 'log':
          ob(R.pick(O.JW), 0, d); safe = tutorial && row === 1 ? 0 : a;
          if (snackHere) { arc(safe, d, v); drew = true; }
          break;
        case 'bar':
          ob(R.pick(O.RW), 0, d); safe = tutorial && row === 2 ? 0 : a;
          if (snackHere) { line(safe, d - 3, 5, 0.32); drew = true; }
          break;
        case 'mix': {
          const [b, c] = others(a);
          ob(J(), a, d); ob(X(), b, d); safe = c;
          if (snackHere) { if (R.chance(0.5)) arc(a, d, v); else line(c, d - 3, 5); drew = true; }
          break;
        }
        case 'hopgate': {
          const [b, c] = others(a);
          ob(X(), b, d); ob(X(), c, d); ob(J(), a, d); safe = a;
          arc(a, d, v); drew = true;
          break;
        }
        case 'rollgate': {
          const [b, c] = others(a);
          ob(X(), b, d); ob(X(), c, d); ob(Rr(), a, d); safe = a;
          line(a, d - 3, 5, 0.32); drew = true;
          break;
        }
        case 'slalom': {
          const b = R.pick(others(a)), d2 = d + gap * 0.62;
          ob(X(), a, d); ob(X(), b, d2); safe = others(a).find((l) => l !== b);
          const mid = others(a).find((l) => l !== b);
          if (snackHere) { weave(a === 0 ? b : 0, mid, d - 5, d + 1); line(mid, d + 2.5, Math.max(3, Math.round((d2 - d) / 1.5))); drew = true; }
          extra = gap * 0.62;
          break;
        }
        case 'twohop': {
          const d2 = d + Math.max(v * 0.86, 7.2);
          ob(J(), a, d); ob(J(), a, d2); safe = a;
          arc(a, d, v); arc(a, d2, v); drew = true;
          extra = d2 - d;
          break;
        }
      }
      // a lone snack line now and then, between rows
      if (!drew && R.chance(0.5)) line(R.pick(lanes), d - gap * 0.5, 4);
      sincePower += gap + extra;
      if (sincePower > lerp(120, 95, hard) && d + gap + extra < end - 10) {
        items.push({ kind: 'pw', type: 'auto', model: null, d: d + extra + gap * 0.52, lane: safe, x: safe * LANE, y: 0.62 });
        sincePower = 0;
      }
      lastSafe = safe;
      d += (gap + extra) * R.range(0.94, 1.1);
      row++;
    }
    // a last sweep of snacks up to the landmark
    for (const l of lanes) line(l, end + 4 + (l === 0 ? 0 : 3), l === 0 ? 9 : 5, 0.5, 1.7);
    items.sort((p, q) => p.d - q.d);
    this.items = items;
    this.totalSnacks = items.filter((i) => i.kind === 'sn').length;
    return items;
  }

  // Spawn, animate, collide. Returns what happened this frame.
  update(dt, player, game) {
    const out = [];
    this.time += dt;
    const d = player.d, items = this.items;
    while (this.next < items.length && items[this.next].d < d + AHEAD) {
      const it = items[this.next++];
      if (it.kind === 'hint') { this.active.push(it); continue; }
      if (it.kind === 'pw') {
        it.type = game.hearts < game.maxHearts && this.time - (this.lastHeart ?? -99) > 8 ? 'heart' : (player.shield || (it.d * 7.3) % 1 < 0.5 ? 'salmon' : 'lid');
        if (it.type === 'heart') this.lastHeart = this.time;
        it.model = { heart: 'pw_heart', salmon: 'pw_salmon', lid: 'pw_lid' }[it.type];
      }
      it.mesh = this.take(it.model);
      it.mesh.position.set(it.x, it.kind === 'ob' ? 0 : it.y, -it.d);
      if (it.kind !== 'ob') it.mesh.scale.setScalar(it.kind === 'sn' ? SNACK_SCALE : 1.7);
      it.phase = (it.d * 0.37) % 6.28;
      this.active.push(it);
    }
    const px = player.x, py = player.y - player.ground, ph = player.height;
    const cy = player.y + 0.45 * SIZE;
    for (let i = this.active.length - 1; i >= 0; i--) {
      const it = this.active[i];
      if (it.d < d - BEHINDKEEP || it.gone) { this.release(it); this.active.splice(i, 1); continue; }
      if (it.kind === 'hint') {
        if (!it.shown && it.d <= d) { it.shown = true; out.push({ type: 'hint', text: it.text }); }
        continue;
      }
      const m = it.mesh;
      if (it.kind === 'ob') {
        if (it.knock != null) {             // tipped over after a bump
          it.knock += dt;
          const k = Math.min(1, it.knock / 0.45);
          m.rotation.x = -1.35 * (1 - (1 - k) * (1 - k));
          m.position.z = -it.d - k * 0.9;
          continue;
        }
        const def = it.def;
        if (!it.hit && Math.abs(it.d - d) < def.d + 0.3 * SIZE + 0.05 && Math.abs(it.x - px) < def.w + 0.26 * SIZE) {
          let hit;
          if (def.type === 'J') hit = py < def.top - 0.12;
          else if (def.type === 'R') hit = py + ph > def.gap + 0.03 && py < def.top;
          else hit = py < def.top;
          if (hit) { it.hit = true; out.push({ type: 'hit', it }); }
        } else if (!it.passed && it.d < d - def.d - 0.4) {
          it.passed = true;
          if (!it.hit) out.push({ type: 'pass', it });
        }
        continue;
      }
      // snacks and power-ups float, turn, and fly to him during a rush
      if (it.got != null) {
        it.got += dt;
        const k = it.got / 0.22;
        m.scale.setScalar((it.kind === 'sn' ? SNACK_SCALE : 1.7) * Math.max(0, 1 + 0.5 * k - 1.9 * k * k));
        m.position.y += dt * 3.2;
        if (k >= 1) it.gone = true;
        continue;
      }
      const ahead = it.d - d;
      if (game.rush > 0 && it.kind === 'sn' && ahead < 11 && ahead > -1.5) it.pull = true;
      if (it.pull) {
        const f = 1 - Math.exp(-dt * 11);
        it.x += (px - it.x) * f; it.y += (cy - it.y) * f; it.d += (d + 0.2 - it.d) * f * 0.9;
      }
      m.position.set(it.x, it.y + Math.sin(this.time * 2.6 + it.phase) * 0.06, -it.d);
      m.rotation.y = this.time * (it.kind === 'sn' ? 1.9 : 2.6) + it.phase;
      if (Math.abs(it.d - d) < 0.8 && Math.abs(it.x - px) < 0.82 && Math.abs(it.y - cy) < 0.95) {
        it.got = 0;
        out.push({ type: it.kind === 'sn' ? 'snack' : 'power', it });
      }
    }
    return out;
  }

  knock(it) { it.knock = 0; }

  // What is the next thing in each lane? Used by the self-playing test run.
  lookahead(d, range = 30) {
    return this.items.filter((it) => it.kind === 'ob' && it.d > d && it.d < d + range && !it.hit);
  }
}
