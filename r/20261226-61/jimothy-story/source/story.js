// The raccoon story: our own game model, on the street from our own game, following the page.
import * as THREE from 'three';
import { makeShared, PaperRenderer } from './npr.js';
import { loadGLB, PropLibrary } from './assets.js';
import { World } from './world.js';
import { Player, LANE } from './player.js';
import { Course } from './course.js';
import { YARD, L, DAY, DUSK } from './chapter.js';

const BASE = new URL('.', import.meta.url).href, MODELS = new URL('../../20261226-60/jimothy-story/', import.meta.url).href;
const root = document.getElementById('story-jimothy-fan-page-snack-run');
const $ = (s, r = root) => r.querySelector(s), $$ = (s, r = root) => [...r.querySelectorAll(s)];
const R = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mqR = matchMedia('(prefers-reduced-motion:reduce)'), mqP = matchMedia('(max-width:860px)');
let reduced = mqR.matches; mqR.addEventListener?.('change', () => { reduced = mqR.matches; dirty(); });

/* who: where he stands (x, metres from the foot of the stairs), which way he looks, what he does.
   cam: turn, height angle, distance, and what it looks at. n and t are the words beside the model. */
const face = (az) => az * R + Math.PI;
const SPOT = [0, -7];
const VIEWS = {
  hello: { n: 'Jimothy', t: 'Golden hour in the yard. He has nowhere to be.', who: [...SPOT, face(14), 'Sit'], cam: [22, 6, 3.5, 0.12, 0.62, -7.2] },
  yard: { n: 'The yard', t: 'The first stop in our game: a lawn, a street and a flight of stairs.', who: [...SPOT, face(40), 'Idle'], cam: [34, 15, 15, 0.6, 1.5, -3.5] },
  head: { n: 'Small head, iconic mask', t: 'Neck: not detected.', who: [...SPOT, face(8), 'Idle'], cam: [20, 5, 2.0, 0.02, 0.5, -6.75] },
  body: { n: 'Round, compressed rear', t: 'Original factory shape.', who: [...SPOT, face(-62), 'Idle'], cam: [28, 8, 2.9, 0, 0.42, -7] },
  tail: { n: 'Stubby ringed tail', t: 'He keeps it up when he walks.', who: [...SPOT, face(196), 'Idle'], cam: [22, 10, 2.3, 0, 0.45, -6.85] },
  legs: { n: 'Long legs, all business', t: 'And quick with them.', who: [...SPOT, face(-50), 'Walk'], cam: [30, 1.5, 2.6, 0, 0.36, -7] },
  game: { n: 'Snack Run, the first stop', t: 'He is running it by himself right now. Take over with the button.', run: true },
  stairs: { n: 'The stairs', t: 'A lawn, a flight of stairs, and a neighbor with a phone.', who: [0, 4.9, face(38), 'Sit'], from: [0, -4.5], cam: [33, 13, 10.5, -0.7, 1.35, -0.6] },
  far: { n: 'From a distance', t: 'This is close enough. Admire him from here.', who: [0, 4.9, face(20), 'Sit'], cam: [16, 7, 19, -0.8, 2.6, 0], dusk: 1 },
  van: { n: 'Our van', t: 'The day job, parked at the curb.', who: [-3.4, -13.2, face(52), 'Sit'], cam: [50, 7, 7.8, -4.9, 1.2, -13.9] },
};
const ORDER = ['hello', 'yard', 'head', 'body', 'tail', 'legs', 'game', 'stairs', 'far', 'van'];
const TOUR = [
  ['hello', 'Meet Jimothy', 'If you live in Seattle, you have probably met Jimothy already. He is the Ballard raccoon who went viral in July.'],
  ['head', 'How to spot him', 'Small head, iconic mask. Neck: not detected.'],
  ['body', 'How to spot him', 'Round, with a compressed rear. Original factory shape.'],
  ['tail', 'How to spot him', 'A stubby ringed tail.'],
  ['legs', 'How to spot him', 'Long legs, all business.'],
  ['game', 'The game', 'In Snack Run you are Jimothy. Jump the bins, slide under the branches, eat the snacks.'],
  ['stairs', 'The video', 'The original video shows him crossing a lawn and taking the stairs. Kiana Hall filmed it, so watch it where it was posted.'],
  ['far', 'From a distance', 'Please don’t approach or feed him. He is healthy, wild, and doing great without our help.'],
  ['van', 'Why we built this', 'Because we live here too. Neighborhoods are why we do this work.'],
];

/* ---------- words first: they work with no 3D at all ---------- */
const secs = $$('.ch'), nav = $('.prog'), beats = $$('[data-beat]');
for (const s of secs) {
  s.id = s.id || 'j-' + s.dataset.ch;
  const a = document.createElement('a'); a.href = '#' + s.id; a.textContent = s.dataset.nav; nav.append(a);
}
const links = [...nav.children];
let curBeat = null, cur = 'hello';
function onScroll() {
  const vh = innerHeight, line = mqP.matches ? vh * 0.72 : vh * 0.52;
  let s = 0; secs.forEach((e, i) => { if (e.getBoundingClientRect().top < line) s = i; });
  links.forEach((a, i) => { if (i === s) { if (!a.hasAttribute('aria-current')) { a.setAttribute('aria-current', 'true'); nav.scrollTo({ left: a.offsetLeft - 60, behavior: reduced ? 'auto' : 'smooth' }); } } else a.removeAttribute('aria-current'); });
  let b = beats[0]; for (const e of beats) if (e.getBoundingClientRect().top < line) b = e;
  if (b && b !== curBeat) { curBeat = b; if (!full) see(b.dataset.beat); }
}
let tick = 0;
addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; onScroll(); }); }, { passive: true });
addEventListener('resize', onScroll);

// the site's own bar can change height, and chapter links must land below the parts that stay on top
const bar = document.querySelector('.site-header') || document.querySelector('.nav_wrap');
function barFit() { const on = bar && /sticky|fixed/.test(getComputedStyle(bar).position); if (on) root.style.setProperty('--hh', bar.offsetHeight + 'px'); else root.style.removeProperty('--hh'); }
barFit(); addEventListener('resize', barFit);
root.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'), s = a && document.getElementById(a.hash.slice(1)); if (!s) return;
  e.preventDefault(); e.stopPropagation();
  const jump = () => { const under = $('.under'), top = parseFloat(getComputedStyle(under).top) + under.offsetHeight + 8; const pad = parseFloat(getComputedStyle(s).paddingTop); return s.getBoundingClientRect().top + pad + scrollY - top - 14; };
  scrollTo({ top: Math.max(0, jump()), behavior: reduced ? 'auto' : 'smooth' }); history.replaceState(null, '', a.hash);
});

const big = $('#big');
root.addEventListener('click', (e) => {
  const t = e.target.closest('[data-see],[data-view],[data-play],[data-tour],img[data-full]'); if (!t) return;
  if (t.dataset.see) see(t.dataset.see); else if (t.dataset.view) see(t.dataset.view);
  else if ('play' in t.dataset) startRun(t); else if ('tour' in t.dataset) startTour(t);
  else if (t.matches('img')) { $('img', big).src = t.currentSrc || t.src; $('img', big).alt = t.alt; big.showModal(); }
});
big.addEventListener('click', () => big.close());
$('#pprev').onclick = () => see(ORDER[(ORDER.indexOf(cur) + ORDER.length - 1) % ORDER.length]);
$('#pnext').onclick = () => see(ORDER[(ORDER.indexOf(cur) + 1) % ORDER.length]);
$('#zin').onclick = () => { zoom = clamp(zoom * 0.82, 0.55, 1.7); dirty(); };
$('#zout').onclick = () => { zoom = clamp(zoom / 0.82, 0.55, 1.7); dirty(); };

function see(id) {
  const v = VIEWS[id]; if (!v) return;
  const same = cur === id && ready; cur = id;
  $('#pname').textContent = v.n + '.'; $('#pline').textContent = ' ' + v.t;
  $$('[data-view],[data-see]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.view || b.dataset.see) === id)));
  if (ready) goTo(v, same); else pending = id;
}

/* ---------- the 3D ---------- */
const canvas = $('#model'), stage = $('.stage'), view = $('#view');
let ready = false, pending = 'hello', full = null, zoom = 1, spin = 0, tilt = 0;
let paper, shared, world, player, course, camera, lib;
const cam = { p: new THREE.Vector3(), l: new THREE.Vector3(), tp: new THREE.Vector3(), tl: new THREE.Vector3(), cut: true };
const who = { x: SPOT[0], d: L + SPOT[1], yaw: face(14), way: [], clip: 'Sit' };
let mode = 'still', run = null, dusk = 0, duskTo = 0, paint = 0, T = 0, need = 2;
const dirty = () => { need = 2; kick(); };

const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const ca = new THREE.Color(), cb = new THREE.Color();
function applyDusk(k) {
  const p = {};
  for (const key in DAY) {
    const a = DAY[key], b = DUSK[key];
    if (typeof a === 'string') { ca.set(a); cb.set(b); p[key] = ca.clone().lerp(cb, k); }
    else if (Array.isArray(a)) p[key] = mix(a, b, k); else p[key] = a + (b - a) * k;
  }
  world.applyPalette(p);
}

function clip(name) {
  who.clip = name;
  if (name === 'Cheer') player.play('Cheer', 0.15, { restart: true }); else player.play(name, 0.25);
  if (name === 'Walk') player.current.setEffectiveTimeScale(0.9);
}
const height = (d) => world.heightAt(d);

function goTo(v, same) {
  duskTo = v.dusk || 0;
  if (v.run) { if (mode !== 'run') begin(true); spin = tilt = 0; dirty(); return; }
  if (mode === 'run') { mode = 'still'; course.clear(); place(v.from || v.who, v.who[2], 'Idle'); paint = reduced ? 1 : 0.35; cam.cut = true; }
  const [x, dd, yaw, act] = v.who, d = L + dd;
  if (!same) { spin = tilt = 0; }
  if (v.from && !same) { const [fx, fd] = v.from; if (who.d < L) place([fx, fd], 0, 'Idle'); }
  who.yawTo = yaw; who.act = act; who.way = [];
  const dist = Math.hypot(x - who.x, d - who.d);
  if (reduced || dist > 20) place([x, dd], yaw, act);
  else if (dist > 0.25) {
    if ((d > L) !== (who.d > L) || (who.d > L && dist > 1)) who.way.push([0, L - 0.4]);
    who.way.push([x, d]);
  } else if (who.clip !== act || same) clip(same && act !== 'Walk' ? 'Cheer' : act);
  if (same && act !== 'Walk') who.cheer = 1.4;
  aim(v); if (reduced) cam.cut = true; dirty();
}
function place(p, yaw, act) { who.x = p[0]; who.d = L + p[1]; who.yaw = yaw; who.way = []; who.act = act; who.yawTo = yaw; clip(act); }

let aimed = null;
function aim(v) { aimed = v.cam; }
function camTarget() {
  const tall = camera.aspect < 0.8 ? 1.32 : camera.aspect < 1.02 ? 1.12 : 1;
  const [az, el, dist, x, y, dd] = aimed, a = az * R + spin, e = clamp(el * R + tilt, 0.02, 1.2), r = dist * tall * zoom;
  cam.tl.set(x, y, -(L + dd));
  cam.tp.set(x + Math.sin(a) * Math.cos(e) * r, Math.max(0.16, y + Math.sin(e) * r), -(L + dd) + Math.cos(a) * Math.cos(e) * r);
}

function still(dt) {
  if (who.way.length) {
    const [x, d] = who.way[0], dx = x - who.x, dz = d - who.d, dist = Math.hypot(dx, dz);
    const left = dist + (who.way[1] ? Math.hypot(who.way[1][0] - x, who.way[1][1] - d) : 0);
    const fast = left > 5.5, v = fast ? 4.6 : 1.9, step = v * dt;
    if (player.clip !== (fast ? 'Run' : 'Walk')) player.play(fast ? 'Run' : 'Walk', 0.15);
    player.current.setEffectiveTimeScale(fast ? 0.75 : 0.95);
    const yaw = Math.atan2(-dx, dz); turn(yaw, dt, 9);
    if (dist <= step) { who.x = x; who.d = d; who.way.shift(); if (!who.way.length) clip(who.act); }
    else { who.x += dx / dist * step; who.d += dz / dist * step; }
  } else {
    turn(who.yawTo ?? who.yaw, dt, 5);
    if (who.cheer > 0) { who.cheer -= dt; if (who.cheer <= 0) clip(who.act); }
  }
  const y = who.d > L - 0.5 ? height(who.d) : 0;
  player.root.position.set(who.x, y, -who.d); player.root.rotation.set(0, who.yaw, 0);
  player.model.visible = true; player.mixer.update(dt);
  player.blob.position.set(who.x, y + 0.03, -who.d + 0.05); player.blob.scale.set(0.74, 1, 0.74);
  camTarget();
  const k = 1 - Math.exp(-dt * 2.6);
  if (cam.cut) { cam.p.copy(cam.tp); cam.l.copy(cam.tl); cam.cut = false; } else { cam.p.lerp(cam.tp, k); cam.l.lerp(cam.tl, k); }
  camera.position.copy(cam.p); camera.lookAt(cam.l);
  world.update(L - 70, camera, T);
}
function turn(to, dt, k) { let d = to - who.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); who.yaw += d * (1 - Math.exp(-dt * k)); }

/* ---------- the run: the first stop of the game, by hand or by itself ---------- */
const JW = 0.35;
function begin(auto) {
  mode = 'run'; duskTo = 0;
  course.build(YARD, { seed: 11 }); course.clear2?.();
  player.reset(auto ? 14 : 0); player.play('Run', 0);
  run = { auto, snacks: 0, bumps: 0, v: 0, end: 0, t: 0, game: { hearts: 3, maxHearts: 3, rush: 0 } };
  course.items = course.items.filter((i) => i.kind !== 'pw');
  run.total = course.items.filter((i) => i.kind === 'sn').length;
  paint = reduced ? 1 : 0.3; cam.cut = true; spin = tilt = 0;
}
function steer(k) {
  if (!run || run.end || run.auto) return;
  if (k === 'left') player.steer(-1); else if (k === 'right') player.steer(1); else if (k === 'jump') player.jump(); else if (k === 'roll') player.roll();
}
function pilot() {                          // he plays it himself while you read
  const v = run.v, ahead = course.lookahead(player.d, 15), by = (l) => ahead.filter((o) => o.def.wide || o.lane === l).sort((a, b) => a.d - b.d)[0];
  const me = by(player.lane);
  if (!me) return;
  const gap = me.d - player.d;
  if (me.def.type === 'X') { const l = [-1, 0, 1].filter((n) => Math.abs(n - player.lane) === 1).sort((a, b) => ((by(b)?.def.type !== 'X') - (by(a)?.def.type !== 'X')) || Math.abs(a) - Math.abs(b))[0]; if (gap < 11) player.steer(l - player.lane); }
  else if (me.def.type === 'J') { if (gap < v * JW + 0.2) player.jump(); }
  else if (gap < v * 0.22 + 0.5 && !player.rolling) player.roll();
}
function runStep(dt) {
  run.t += dt;
  const want = run.end ? 0 : course.speedAt(YARD, player.d) * (player.hitT > 0 ? 0.35 : 1);
  run.v += (want - run.v) * (1 - Math.exp(-dt * (player.hitT > 0 ? 9 : 3)));
  if (run.auto) pilot();
  player.d += run.v * dt;
  const stop = L + 4.9;
  if (player.d > L - 9 && !run.end) { player.lane = 0; }
  if (player.d >= stop && !run.end) { player.d = stop; run.end = 0.001; run.v = 0; player.locked = true; player.play('Cheer', 0.15); if (!run.auto) finish(); }
  if (run.end) { run.end += dt; run.v = 0; if (run.auto && run.end > 3) return begin(true); if (run.end > 3.2 && player.clip === 'Cheer') player.play('Sit', 0.3); }
  player.update(dt, Math.max(run.v, 3), height(player.d));
  for (const ev of course.update(dt, player, run.game)) {
    if (ev.type === 'snack') { run.snacks++; hud(); }
    else if (ev.type === 'hit') { course.knock(ev.it); if (player.invuln <= 0) { run.bumps++; player.bump(); player.invuln = 1.1; hud(); } }
  }
  const px = player.x, gy = player.ground, air = player.y - gy, pz = -player.d, tall = camera.aspect < 0.8;
  if (run.end) { player.yaw += (2.75 - player.yaw) * (1 - Math.exp(-dt * 4)); cam.tp.set(px + 0.7, player.y + 0.95, pz + (tall ? 3.9 : 3.3)); cam.tl.set(px - 0.05, player.y + (tall ? 0.62 : 0.55), pz - 1); }
  else if (run.auto) { cam.tp.set(px * 0.7 + 1.9, gy + 1.75 + air * 0.3, pz + 4.4); cam.tl.set(px * 0.7 - 0.5, gy + 0.55 + air * 0.2, pz - 3.5); }
  else if (tall) { cam.tp.set(px * 0.72, gy + 2.7 + air * 0.3, pz + 5.8); cam.tl.set(px * 0.6, gy + 0.9 + air * 0.2, pz - 5); }
  else { cam.tp.set(px * 0.6, gy + 2.3 + air * 0.32, pz + 4.9); cam.tl.set(px * 0.45, gy + 0.85 + air * 0.2, pz - 5.5); }
  const k = cam.cut ? 1 : 1 - Math.exp(-dt * (run.end ? 2.4 : 9)); cam.cut = false;
  cam.p.lerp(cam.tp, k); cam.l.lerp(cam.tl, k);
  if (!run.end) cam.p.z = pz + (run.auto ? 4.4 : tall ? 5.8 : 4.9);
  camera.position.copy(cam.p); camera.lookAt(cam.l);
  world.update(player.d, camera, T);
}

/* ---------- full window: the picture on top, a strip of its own below for words and buttons ---------- */
let strip = null, back = null;
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const btn = (txt, fn, cls, label) => { const b = el('button', cls, txt); b.type = 'button'; b.onclick = fn; if (label) b.setAttribute('aria-label', label); return b; };
function open(kind, from) {
  if (full) close(true);
  full = kind; back = from || document.activeElement;
  document.documentElement.classList.add('gt-on'); view.classList.add('gt-lift'); stage.classList.add('gt-host');
  strip = el('div', 'gt j-' + kind); strip.setAttribute('role', 'region'); strip.setAttribute('aria-label', kind === 'run' ? 'Snack Run controls' : 'Tour controls');
  strip.append(el('div', 'gt-card')); stage.append(strip);
  addEventListener('keydown', keys, true);
  new ResizeObserver((_, o) => { if (!strip) return o.disconnect(); fit(); }).observe(strip.firstChild);
  fit(); requestAnimationFrame(() => strip?.classList.add('on'));
  return strip.firstChild;
}
function fit() { stage.style.setProperty('--gt-strip', strip.firstChild.offsetHeight + 'px'); size(); }
function close(quiet) {
  if (!full) return;
  const was = full; full = null; clearTimeout(tour.timer); removeEventListener('keydown', keys, true);
  strip?.remove(); strip = null;
  document.documentElement.classList.remove('gt-on'); view.classList.remove('gt-lift'); stage.classList.remove('gt-host'); stage.style.removeProperty('--gt-strip');
  size(); if (quiet) return;
  if (was === 'run') { mode = 'none'; }
  see(curBeat?.dataset.beat || 'hello'); back?.focus?.({ preventScroll: true });
}
function keys(e) {
  if (e.key === 'Escape') { e.preventDefault(); return close(); }
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (full === 'run') {
    const k = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'jump', w: 'jump', ' ': 'jump', ArrowDown: 'roll', s: 'roll' }[e.key];
    if (k && !run?.end) { e.preventDefault(); if (!e.repeat) steer(k); }
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); tourStep(tour.i + (e.key === 'ArrowLeft' ? -1 : 1)); }
}

function startRun(from) {
  if (!ready) { waiting = () => startRun(from); return; }
  const card = open('run', from);
  const row = el('div', 'gt-row'), w = el('div', 'gt-w');
  const t = el('div', 'gt-t', 'Snack Run, the first stop'), n = el('span'); n.id = 'j-n'; t.append(n);
  w.append(t, el('p', 'gt-cap s', mqP.matches ? 'Swipe the picture, or use the buttons.' : 'Arrow keys, swipes, or the buttons. Jump the bins, roll under the sawhorses, go around the tall ones.'));
  row.append(w);
  const pad = el('div', 'j-pad');
  for (const [k, l, s] of [['left', 'Left', '‹'], ['jump', 'Jump', ''], ['roll', 'Roll', ''], ['right', 'Right', '›']]) {
    const b = btn(s ? s : l, null, 'j-' + k, l); b.addEventListener('pointerdown', (e) => { e.preventDefault(); steer(k); }); b.addEventListener('click', (e) => { if (e.detail === 0) steer(k); }); pad.append(b);
  }
  row.append(pad, btn('Close', () => close(), 'j-x')); card.append(row);
  begin(false); hud(); $('.j-jump', card).focus({ preventScroll: true }); fit(); dirty();
}
function hud() { const n = strip && $('#j-n', strip); if (n && full === 'run') n.textContent = run.snacks + (run.snacks === 1 ? ' snack' : ' snacks') + (run.bumps ? ', ' + run.bumps + (run.bumps === 1 ? ' bump' : ' bumps') : ''); }
function finish() {
  if (full !== 'run') return;
  const card = strip.firstChild; card.textContent = '';
  const row = el('div', 'gt-row'), w = el('div', 'gt-w');
  w.append(el('div', 'gt-t', 'He made it to the stairs'), Object.assign(el('p', 'gt-cap s'), { textContent: `${run.snacks} of ${run.total} snacks${run.bumps ? `, ${run.bumps} ${run.bumps === 1 ? 'bump' : 'bumps'}` : ', no bumps'}. The whole game has six stops.` }));
  w.setAttribute('role', 'status');
  const a = el('a', 'j-go', 'Play the whole game'); a.href = 'https://www.duetright.com/jimothy';
  const again = btn('Run again', () => startRun(back));
  row.append(w, a, again, btn('Close', () => close(), 'j-x')); card.append(row); fit(); a.focus({ preventScroll: true });
}

const tour = { i: 0, timer: 0, on: true };
function startTour(from) {
  if (!ready) { waiting = () => startTour(from); return; }
  const card = open('tour', from);
  const row = el('div', 'gt-row'), w = el('div', 'gt-w'), t = el('div', 'gt-t'), c = el('p', 'gt-cap s'); w.append(t, c); w.setAttribute('aria-live', 'polite');
  const pause = btn('Pause', () => { tour.on = !tour.on; pause.textContent = tour.on ? 'Pause' : 'Play'; tour.on ? next() : clearTimeout(tour.timer); });
  row.append(w, btn('Back', () => tourStep(tour.i - 1)), pause, btn('Next', () => tourStep(tour.i + 1), 'j-next'), btn('Close', () => close(), 'j-x'));
  const bar = el('div', 'gt-bar'); TOUR.forEach((s, i) => { const b = btn('', () => tourStep(i), '', `Stop ${i + 1}: ${s[1]}`); b.append(el('b')); bar.append(b); });
  card.append(row, bar); tour.t = t; tour.c = c; tour.bar = bar; tour.on = !reduced; if (reduced) pause.hidden = true;
  tourStep(0); $('.j-next', card).focus({ preventScroll: true });
}
function next() { clearTimeout(tour.timer); if (tour.on && full === 'tour') tour.timer = setTimeout(() => tourStep(tour.i + 1), 2600 + TOUR[tour.i][2].length * 62); }
function tourStep(i) {
  if (i >= TOUR.length) return close(); if (i < 0) i = 0;
  tour.i = i; const s = TOUR[i]; tour.t.textContent = s[1]; tour.t.append(el('span', '', `${i + 1} of ${TOUR.length}`)); tour.c.textContent = s[2];
  [...tour.bar.children].forEach((b, n) => b.style.setProperty('--f', n <= i ? 1 : 0)); see(s[0]); fit(); next();
}

/* ---------- hands on the model ---------- */
let drag = null;
canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, done: false }; canvas.setPointerCapture?.(e.pointerId); canvas.classList.add('is-dragging'); });
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  if (mode === 'run' && full === 'run') {
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.done && Math.max(Math.abs(dx), Math.abs(dy)) > 26) { drag.done = true; steer(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'jump' : 'roll')); }
    return;
  }
  spin -= (e.clientX - drag.x) * 0.008; if (e.pointerType !== 'touch' || full) tilt = clamp(tilt + (e.clientY - drag.y) * 0.005, -0.3, 0.9); drag.x = e.clientX; drag.y = e.clientY; dirty();
});
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { drag = null; canvas.classList.remove('is-dragging'); });
canvas.addEventListener('keydown', (e) => { if (full) return; const k = { ArrowLeft: -0.22, ArrowRight: 0.22 }[e.key]; if (k) { e.preventDefault(); spin += k; dirty(); } });

/* ---------- the loop: only while the picture is on screen ---------- */
let raf = 0, last = 0, seen = true, slow = 0, cap = 1.75, W = 0, HH = 0;
function size() {
  if (!paper) return;
  const r = canvas.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height); if (w < 2 || h < 2) return;
  const d = Math.min(devicePixelRatio || 1, mqP.matches ? Math.min(cap, 1.6) : cap);
  W = w; HH = h; paper.setSize(w, h, d); camera.aspect = w / h; camera.fov = mode === 'run' && w / h < 0.8 ? 62 : 42; camera.updateProjectionMatrix(); need = 2; kick();
}
const kick = () => { if (!raf && ready && seen && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
function frame(now) {
  raf = 0; const gap = last ? now - last : 16; last = now; const dt = Math.min(0.05, gap / 1000);
  step(reduced && mode !== 'run' ? 0 : reduced && run?.auto ? 0 : dt);
  if (gap > 40) slow++; else slow = Math.max(0, slow - 0.5);
  if (slow > 45 && cap > 0.8) { cap = Math.max(0.8, cap * 0.78); slow = 0; size(); }
  if (reduced && !(mode === 'run' && !run.auto) && --need <= 0) return;
  if (seen && !document.hidden) raf = requestAnimationFrame(frame);
}
function step(dt) {
  T += dt;
  const fov = mode === 'run' ? (camera.aspect < 0.8 ? 62 : 50) : 42; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (Math.abs(duskTo - dusk) > 0.002) { dusk = reduced ? duskTo : dusk + (duskTo - dusk) * (1 - Math.exp(-dt * 1.8)); applyDusk(dusk); }
  if (paint < 1) paint = reduced ? 1 : Math.min(1, paint + dt / 1.5);
  const e = 1 - (1 - paint) * (1 - paint); paper.paper.uPaint.value.set(e, Math.min(1, paint * 1.4));
  if (mode === 'run') runStep(dt); else still(dt);
  paper.render(world.scene, camera);
}

let waiting = null;
async function boot() {
  shared = makeShared(); paper = new PaperRenderer(canvas, shared, { maxDpr: 2 });
  camera = new THREE.PerspectiveCamera(42, 1, 0.3, 700);
  const [jim, yard] = await Promise.all([loadGLB(MODELS + 'jimothy.glb'), loadGLB(MODELS + 'yard.glb')]);
  lib = new PropLibrary(); lib.add(yard);
  world = new World(shared, lib); world.load(YARD);
  player = new Player(jim, world.mat.actor, world.mat.blob); world.scene.add(player.root, player.blob);
  course = new Course(world); applyDusk(0);
  ready = true; size(); place(VIEWS.hello.who, VIEWS.hello.who[2], 'Sit'); aim(VIEWS.hello); mode = 'still';
  see(pending); cam.cut = true; paint = reduced ? 1 : 0;
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; kick(); }).observe(canvas);
  document.addEventListener('visibilitychange', kick);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.add('no-webgl'); close(); });
  step(0); canvas.classList.add('wc-ready'); stage.classList.add('j-ready'); kick();
  if (waiting) { const f = waiting; waiting = null; f(); }
  root.jimothy = { see, step, begin, startRun, get run() { return run; }, get player() { return player; }, get cam() { return cam; }, VIEWS, aim, place, size, set cut(v) { cam.cut = v; }, set paint(v) { paint = v; }, stop() { cancelAnimationFrame(raf); raf = 1; } };
}
onScroll(); see(cur);
boot().catch((e) => { console.warn('The 3D view could not start.', e); root.classList.add('no-webgl'); });
