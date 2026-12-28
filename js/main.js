import * as THREE from 'three';
import { makeWorld, makeSwarm, makePath, makeCurtain, glowSprite, V, C, S, SS, clamp, lerp, lin, win } from './world.js';
import { makeShapes } from './shapes.js';
import { makeHill, hh } from './hill.js';
import { makeTablet, makePress, makeTransistor, makeTape, makeChip } from './objects.js';
import { makeNet, makeGlobe, makeProtein, makeZeta, makeLoop, makeColumns, makeYears } from './minds.js';
import { makeRing } from './ring.js';
import { makeMirror } from './mirror.js';
import { direct, POS, ANCH } from './director.js';
import { labelList, makeLabels } from './labels.js';
import { makeUI } from './ui.js';
import { loadPeople } from './people.js';
import { loadSurf } from './surf.js';
import { loadEnv, loadEarth } from './env.js';
import { loadNature } from '../nature/nature.js';

if (window.__still) document.body.classList.add('still');
const $ = (q) => document.querySelector(q), P = new URLSearchParams(location.search);
const small = Math.min(innerWidth, innerHeight) < 600, phone = P.has('phone') || (small && matchMedia('(pointer:coarse)').matches) || /iPhone|Android.*Mobile/.test(navigator.userAgent);
const still = !!window.__still, tick = () => new Promise((r) => setTimeout(r, 0));

async function boot() {
  const ui = makeUI(); let got = 0; const step = (k, s) => ui.load(k, s);
  step(.04, 'Lighting the fire');
  const J = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); }), B = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.arrayBuffer(); });
  const [data, tl, fb, lb] = await Promise.all([J('data.json'), J('timeline.json'), B('figs.bin.json'), B('land.bin.json'), document.fonts.load('40px Marcellus'), document.fonts.load('500 40px Figtree')]);
  const figs = {}; for (const k in data.figs) { let [o, nv, ni] = data.figs[k]; const p16 = new Int16Array(fb, o, nv * 3), p = new Float32Array(nv * 3); for (let i = 0; i < nv * 3; i++) p[i] = p16[i] / 32767 * 2; o += Math.ceil(nv * 6 / 4) * 4; const n8 = new Int8Array(fb, o, nv * 3), n = new Float32Array(nv * 3); for (let i = 0; i < nv * 3; i++) n[i] = n8[i] / 127; o += Math.ceil(nv * 3 / 4) * 4; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(fb, o, ni).slice(), 1)); figs[k] = g; }
  const canvas = $('#gl'), W = makeWorld(canvas, phone), { scene, camera } = W; step(.10, 'Waking everyone up'); let lo = 0; const mark = (p) => p.then((r) => { step(.10 + .10 * ++lo / 5, 'Waking everyone up'); return r; });
  const [people, nat, , envs, earth, cat] = await Promise.all([mark(loadPeople('ppl/', ['elder', 'warm', 'afro', 'girl', 'long', 'mom', 'son', 'scarf', 'k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7', 'scribe', 'printer'], { low: phone })), mark(loadNature('nature/', { small: phone })), mark(loadSurf('surf/', ['dirt', 'rock', 'bark', 'dark_wood', 'wood', 'wood_planks', 'leather', 'sandstone', 'slate_shingles', 'plaster', 'metal', 'brass', 'gold', 'steel', 'granite', 'stone', 'concrete'], phone)), mark(loadEnv('env/', ['night', 'workshop', 'lab', 'studio', 'dawn'], W.renderer)), mark(loadEarth('earth/', phone)), fetch('pic/cat.jpg').then((r) => r.blob()).then(createImageBitmap)]);
  W.envs = envs;
  const ctx = { people, nat, envs, earth, cat, POS, phone, figs, data, cue: tl.cue, dur: tl.dur, skyU: W.skyU, hh };
  step(.2, 'Growing the hill'); await tick();
  const path = makePath(ANCH); ctx.path = path; scene.add(path.mesh); const curtain = makeCurtain(path.curve); scene.add(curtain.mesh);
  const hill = makeHill(ctx); ctx.hands = hill.hands; ctx.orbAt = hill.orbAt; ctx.homes = hill.homes;
  step(.32, 'Pressing the clay'); await tick();
  const st = { fire: hill, tablet: makeTablet(ctx), press: makePress(ctx), trans: makeTransistor(ctx), tape: makeTape(ctx) };
  step(.45, 'Counting 2,300 switches'); await tick();
  Object.assign(st, { chip: makeChip(ctx), net: makeNet(ctx), globe: makeGlobe(ctx), protein: makeProtein(ctx), zeta: makeZeta(ctx) }); step(.58, 'Folding a protein'); await tick();
  Object.assign(st, { loop: makeLoop(ctx), cols: makeColumns(ctx), years: makeYears(ctx), ring: makeRing(ctx) });
  for (const k in st) { st[k].g.position.copy(POS[k === 'years' ? 'ring' : k]); scene.add(st[k].g); }
  st.zeta.g.updateMatrixWorld(true); ctx.zetaPos = st.zeta.g.position.clone(); ctx.zetaRot = st.zeta.g.rotation.toArray().slice(0, 3);
  const zt = V(); ctx.zetaTip = (t, o) => { const k = Math.pow(lin(tl.cue.nov - .6, tl.cue.riemann + .2, t), .8), i = Math.min(data.zeta.length - 1, k * (data.zeta.length - 1)), a = data.zeta[Math.floor(i)]; return o.set(a[0], a[1], k * st.zeta.LEN).applyMatrix4(st.zeta.g.matrixWorld); };
  ctx.zetaZero = (i) => zt.set(0, 0, data.zeros[i] / 60 * st.zeta.LEN).applyMatrix4(st.zeta.g.matrixWorld);
  const D = direct(ctx); W.mirror = makeMirror(W, phone); W.mirror.floors.push(...D.floors);
  step(.68, 'Gathering the light'); await tick();
  const side = phone ? 176 : 256, land = new Int16Array(lb), pts = makeShapes(side * side, { figs, land, data }); { const z = pts.zeta; for (let i = 2; i < z.length; i += 4) z[i] *= st.zeta.LEN / 60; }
  const swarm = makeSwarm(pts, D.shapes, side); scene.add(swarm.pts);
  const glow = glowSprite(.9, 0xffa23c, 1), core = new THREE.Mesh(new THREE.SphereGeometry(.028, 16, 12), new THREE.MeshBasicMaterial({ color: C(0xffd092).multiplyScalar(10) })); scene.add(glow, core);
  const nodes = ANCH.slice(0, 11).map((p, i) => { const g = glowSprite(1, i < 3 ? 0xffa040 : i < 8 ? 0x7fc8ff : 0xffd890, .8); g.material.uniforms.star.value = .3; g.position.copy(p); scene.add(g); return g; });
  const list = labelList(ctx), labels = makeLabels($('#labels'), $('#lines'), list);

  // ---------- state ----------
  const G = { t: 0, now: 0, mode: 'idle', yaw: 0, pit: 0, zoom: 1, ex: null, W, D, tl, st, ctx, scene, frames: 0, q: 1 }; window.__sing = G;
  const pose = { p: V(), l: V(), f: 42 }, tmp = V(), foc = V(), Y = V(0, 1, 0);
  let vw = 1, vh = 1; function resize() { vw = innerWidth; vh = innerHeight; const cap = phone ? 1.25e6 : 2.6e6, pr = P.has('pr') ? +P.get('pr') : Math.min(devicePixelRatio || 1, 2, Math.sqrt(cap / (vw * vh))) * G.q; W.size(vw, vh, pr); G.pr = pr; } addEventListener('resize', resize); resize();

  function frame(t, now) {
    const ex = G.ex, free = !!ex; ctx.t = t;
    D.camera(t, vw / vh, pose);
    if (free) { pose.l.copy(ex.look); const a = ex.yaw + G.yaw, b = clamp(ex.pit + G.pit, ex.minp ?? -1.2, 1.35), d = ex.dist * G.zoom * (vw < vh ? 1.45 : 1); pose.p.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(d).add(ex.look); pose.f = 42; if (ex.id === 'fire' || ex.id === 'morning') pose.p.y = Math.max(pose.p.y, hh(pose.p.x, pose.p.z) + .5); }
    else if (G.yaw || G.pit) { tmp.copy(pose.p).sub(pose.l); const r = tmp.length(); let a = Math.atan2(tmp.x, tmp.z) + G.yaw, b = clamp(Math.asin(tmp.y / r) + G.pit, -1.3, 1.4); pose.p.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(r).add(pose.l); }
    if (G.mode === 'idle') { const a = Math.sin(now * .07) * .22; tmp.copy(pose.p).sub(pose.l).applyAxisAngle(Y, a); pose.p.copy(pose.l).add(tmp); }
    if (!free && D.LIVE.fire.some((r) => t >= r[0] && t < r[1])) pose.p.y = Math.max(pose.p.y, hh(pose.p.x, pose.p.z) + (vw < vh ? 1.25 : .75)); camera.position.copy(pose.p); camera.fov = pose.f; camera.near = t > 186 && t < 189.42 ? .02 : .06; camera.lookAt(pose.l); const F = G.film; if (F && F.r) { const d = F.r * pose.p.distanceTo(pose.l) * 2 * Math.tan(pose.f * Math.PI / 360); tmp.set(F.ax * d, F.ay * d, 0).applyQuaternion(camera.quaternion); camera.position.add(tmp); camera.lookAt(pose.l); }
    // keep the subject above the captions
    const lift = F ? F.lift : G.mode === 'idle' ? (vw < 700 ? -.10 : 0) : free ? (vw < 700 ? -.02 : .05) : vw < vh ? .07 : .035, sh = vw >= 900 ? (G.mode === 'idle' ? -.14 : free ? -.11 : 0) : 0; camera.setViewOffset(vw, vh, sh * vw + (F ? F.jx : 0), lift * vh + (F ? F.jy : 0), vw, vh);
    camera.updateMatrixWorld(); foc.copy(pose.l);
    D.light(t, W, foc); D.sky(t, W); W.skyU.uSkyT.value = now; const px = W.main.height / (2 * Math.tan(pose.f * Math.PI / 360));
    if (t > 189.42) W.key.target.position.set(0, 0, 0), W.key.position.sub(foc);
    D.spark(t, G.sp = G.sp || V()); ctx.sparkPos = G.sp;
    for (const k in st) { const on = free ? ex.show.includes(k) : D.LIVE[k].some((r) => t >= r[0] && t < r[1]); st[k].g.visible = on; if (on) st[k].upd(t, now, { free: free && k === ex.id0, city: ex && ex.city }, k === 'fire' ? px : camera); }
    if (st.fire.g.visible) st.fire.upd(t, now, px);
    swarm.u.T.value = now; swarm.u.px.value = px; swarm.set(D.SW, t);
    D.spark(t, G.sp = G.sp || V());  const dist = camera.position.distanceTo(G.sp); const far = Math.max(1, dist / 9), hide = (t > 150.5 && t < 184 ? .6 : 1) * (t > 186.5 && t < 189.42 ? 1 - S(186.5, 188, t) : 1);
    W.spark.position.copy(G.sp); { const w = win(208.2, 209.4, 215.8, 216.6, t); W.spark.intensity *= 1 + 60 * w; W.spark.distance = 40 + 20 * w; } core.position.copy(G.sp); core.scale.setScalar(far * hide + .0001); glow.position.copy(G.sp); glow.quaternion.copy(camera.quaternion); glow.material.uniforms.s.value = (.44 + .04 * Math.sin(now * 5.1) + .03 * Math.sin(now * 13)) * Math.pow(far, .92) * hide * (t < 3.2 ? .55 : 1) * (t > 230 ? lerp(1, .75, S(230, 236, t)) : 1); glow.material.uniforms.T.value = now; glow.visible = core.visible = t < 58.0 || t > 0;
    const hu = D.headAt(t); path.u.head.value = hu + .0006; path.u.T.value = now; path.u.minw.value = t > 216 && t < 219.5 ? .0026 : .0013; path.u.mv.value = clamp((D.headAt(t + .15) - D.headAt(t - .5)) * 60); const near = S(14, 44, dist); path.u.a.value = (free || t < 24 ? 0 : t > 189.42 && t < 216.1 ? 0 : t > 219.4 ? 0 : t > 216 ? S(216.1, 217.2, t) * 2.2 : t > 151 && t < 190 ? 1 - S(151, 153, t) : near * .85 * (1 - win(84, 84.8, 90.6, 91.4, t)) * (1 - win(119.8, 120.6, 143, 143.8, t))); path.mesh.visible = path.u.a.value > .001 && !(t >= 185 && t < 189.42);
    { const c = free ? 0 : Math.max(1.0 * win(143.6, 145.6, 149.6, 151.4, t), .9 * win(216.2, 217.6, 218.9, 219.5, t), .55 * win(114.2, 115.6, 117.2, 118.2, t)); curtain.u.k.value = c; curtain.u.T.value = now; curtain.u.head.value = hu; curtain.mesh.visible = c > .002; }
    nodes.forEach((n, i) => { const v = path.mesh.visible && D.UA[i] <= hu + .001; const d = camera.position.distanceTo(n.position); n.visible = v && d > 32; n.quaternion.copy(camera.quaternion); n.material.uniforms.s.value = d * .022; n.material.uniforms.k.value = .9 * S(32, 60, d); });
    W.mirror.set(t, free ? ex.id : null); D.rays(t, W, camera, free ? ex.id : null); W.finU.flash.value = free ? 0 : D.flash(t); W.finU.sd.value = still ? 1 : (now * 60 % 97); W.draw(F ? F.rt : null); if (F && !F.last) return;
    labels(t, camera, vw, vh, F ? F.safe : ui.safe(G.mode, vw, vh), free || G.mode === 'paused'); G.frames++;
  }
  G.frame = frame; G.vis = (m) => { G.mode = m; };
  // ---------- warm up: compile everything once on a small picture ----------
  step(.78, 'Warming up'); await tick();
  if (!still) { const keep = Object.values(st).map((s) => s.g.visible); Object.values(st).forEach((s) => { s.g.visible = true; }); W.size(64, 64, 1); try { await W.renderer.compileAsync(scene, camera); } catch (e) { /* older browsers compile on first use */ }
    const stops = [1, 8, 30, 38, 50, 56, 63, 67, 72, 80, 86, 90, 96, 101, 107, 126, 134, 141, 154, 172, 193, 200, 212, 236]; for (let i = 0; i < stops.length; i++) { frame(stops[i], 1); step(.8 + .16 * (i + 1) / stops.length, 'Warming up'); if (i % 2) await tick(); } resize(); }
  ui.ready(G, { frame, D, list, POS, ANCH, hh, resize, phone });
}
boot().catch((e) => { console.error(e); const m = $('#load'); if (m) { m.classList.add('bad'); m.querySelector('p').textContent = /webgl|context/i.test(String(e)) ? 'This browser can’t draw 3D. Try Chrome, Safari or Edge with graphics acceleration on.' : 'Something did not load. Please reload the page.'; } });
