// js/page-van.js: the van page's 3D, loaded by DR.scene; ui-van.js owns the HTML, sends dr:beat. State (spec 10):
// door, runner, bath (0..5 s), away, slide, open[3], map, lamps, head; apply() draws them.
import { THREE, PACE, clamp, lerp, seg, ease } from './kit.js?v=8185848c';
import { NprStage, CameraRig, bootNpr, lookAround } from './npr-stage.js?v=f79f1651';
import { pnwWorld, ART_ASPECT } from './world.js?v=17703942';
import { setWash } from './npr.js?v=90439136';
import { bindShower } from './shower-kit.js?v=165346ab';
import { LOOKS, applyLook, buildStreet, buildLola, buildBath, buildCrates, CRATE_NAMES, buildMapSet } from './scene-van.js?v=697c408d';

const section = document.querySelector('[data-v2-story]');
const stageEl = section.querySelector('.stage');
const canvas = stageEl.querySelector('canvas');
const root = document.documentElement;
const Q = new URLSearchParams(location.search);
const snd = window.__dr.sound || new Proxy({}, { get: (o, k) => (k === 'on' || k === 'tapAt' ? 0 : () => 0) }); // js/van-sound.js; without it the page is silent
const STILLS = Q.get('stills') === '1'; // the still renderer (V11): frame each beat inside the still-safe box
const rad = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI;
const shapeOf = (w, h) => (w <= 760 && h > 500 ? 'tall' : w > 760 && w <= h ? 'mid' : 'wide');

// the cover-match camera (10). REF: a pose per shape, FROZEN at V03 (the stills are these frames; change = new
// stills). a0 = reference stage w / h; (px, py) = the poster's background-position.
const REF = {
  tall: { target: [0.15, 1.30, 0], yaw: 28, pitch: 5, fov: 26, dist: 21.45, anchor: [0.017, -0.117], a0: 390 / 540, px: 0.5, py: 0.57 },
  mid: { target: [0.15, 1.30, 0], yaw: 28, pitch: 5, fov: 26, dist: 30.84, anchor: [0.405, -0.111], a0: 768 / 956, px: 1, py: 0.56 },
  wide: { target: [0.15, 1.30, 0], yaw: 28, pitch: 5, fov: 26, dist: 17.14, anchor: [0.466, -0.081], a0: 1440 / 832, px: 1, py: 0.56 },
};
// the live frame = the still shown with background-size: cover at (px, py); a = stage width / height
function coverPose(R, a) {
  const t0 = Math.tan(rad(R.fov) / 2);
  if (a <= R.a0) {
    const xc = (2 * R.px - 1) * (1 - a / R.a0);
    return { ...R, anchor: [(R.anchor[0] - xc) * R.a0 / a, R.anchor[1]] };
  }
  const yc = (1 - 2 * R.py) * (1 - R.a0 / a);
  return { ...R, fov: deg(2 * Math.atan(t0 * R.a0 / a)), anchor: [R.anchor[0], (R.anchor[1] - yc) * a / R.a0] };
}

// the other beats: a box fitted into the free part of the stage (section 10)
// maxH by screen: phone upright, phone on its side, tablet upright, laptop, 2560 and up
const box = (x0, x1, y0, y1, z0, z1) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
const FIT = {
  open: { box: box(1.2, 6.4, 0, 2.75, -1.1, 1.1), yaw: 40, pitch: 8, fill: 0.92, maxH: [0.80, 0.80, 0.70, 0.66, 0.56] },
  bath: { box: box(4.2, 6.95, 0, 2.35, -0.95, 0.7), yaw: 34, pitch: 10, fill: 0.90, maxH: [0.86, 0.84, 0.74, 0.70, 0.60] },
  crates: { box: box(4.2, 7.0, 0, 2.0, -0.6, 0.5), yaw: 22, pitch: 14, fill: 0.90, maxH: [0.80, 0.80, 0.70, 0.66, 0.56] },
  nearTall: { box: box(-2.0, 0.5, 0, 0.3, -0.6, 2.7), yaw: 8, pitch: 52, fill: 0.94, maxH: [0.90, 0.88, 0.80, 0.78, 0.66] },
  nearMid: { box: box(-2.0, 0.5, 0, 0.3, -0.6, 2.7), yaw: 14, pitch: 50, fill: 0.94, maxH: [0.90, 0.88, 0.80, 0.78, 0.66] },
  nearWide: { box: box(-2.0, 1.2, 0, 0.3, -0.7, 2.6), yaw: 14, pitch: 50, fill: 0.94, maxH: [0.90, 0.88, 0.80, 0.78, 0.66] },
  turn: { box: box(-3.05, 3.05, 0, 2.72, -1.1, 1.1), yaw: -32, pitch: 7, fill: 0.90, maxH: [0.60, 0.70, 0.50, 0.50, 0.42] },
};
// a crate open: a box around it and all three labels (S-14; Kitchens' as before), yaw by crate
[4.75, 5.6, 6.45].forEach((cx, i) => {
  FIT[`crate${i}`] = { box: box(Math.min(cx - 1.15, 4.45), Math.max(cx + 1.15, 6.75), 0, 2.0, -0.6, 0.5), yaw: [16, 22, 28][i], pitch: 14, fill: 0.90, maxH: FIT.crates.maxH };
});

// reduced motion: no stage at all, the stills of each beat (section 13)
if (!DR.motion) DR.useStills(stageEl);
else bootNpr(canvas, () => {
  const stage = new NprStage(canvas, { near: 0.2, far: 400 });
  const look = LOOKS[root.dataset.vanLook] ? root.dataset.vanLook : 'day';
  const L = applyLook(look);
  const shape0 = shapeOf(innerWidth, innerHeight);
  const R0 = REF[shape0];
  const R = (s) => s * PACE; // real seconds -> stage seconds (the stage clock runs at PACE)
  // Angelo 12/10: "the animation is a little bit too fast". The build plays TEMPO times longer (5.0 s -> 7.0 s) and
  // the tour holds each stop TEMPO times longer; ?tourpace= still sets the tour's own number
  const TEMPO = 1.4;

  // the world: the hour's painting, cropped like the camera (C, minHeight; fixed at load from the load shape)
  const C = Math.max(1.16, (0.5 * ART_ASPECT) / R0.a0);
  const HORIZON_MAX = 4;
  const focusU = (a) => L.frame.focusU + (a < R0.a0 ? ((2 * R0.px - 1) * (1 - a / R0.a0)) / (2 * C) : 0);
  const world = pnwWorld(stage, {
    layers: L.layers, frame: { ...L.frame, cover: C, minHeight: (C * R0.a0) / ART_ASPECT, horizonMax: HORIZON_MAX, focusU },
    footprint: { x: 1.5, z: 0, rx: 6.5, rz: 2.4 }, ground: L.ground, tufts: false, plants: false, firs: false,
  });
  world.ready.then(() => stageEl.classList.add('is-live'));
  stage.look.deckleShape.w = 0; // no torn sheet edge: the picture runs edge to edge like the still
  stage.setSun({ dir: L.sun, radius: 7, center: [1.5, 0, 0] });

  // the street set: the street, Lola, the bathroom
  const streetSet = new THREE.Group(); streetSet.name = 'street-set';
  stage.scene.add(streetSet);
  const street = buildStreet(look);
  streetSet.add(street.root);
  const lola = buildLola(look, { tier: stage.tier, onTexture: () => stage.invalidate() });
  streetSet.add(lola.root);
  const crates = buildCrates();
  lola.root.add(crates.root);
  const bath = buildBath();
  lola.root.add(bath.runner.root);
  streetSet.add(bath.root);
  bindShower(stage, bath.kit);
  Object.defineProperty(lola, 'visible', { get: () => lola.root.visible, set: (v) => { lola.root.visible = v; } });
  // the map set (moment 4): hidden until near
  const mapSet = buildMapSet();
  stage.scene.add(mapSet.root);

  // the kit is the bathrooms crate's scene (section 8): it moves into that crate at 0.55 once the bathroom washed out
  const KS = 0.55, kitHome = bath.shower.position.clone(), kc = bath.kitBox.getCenter(new THREE.Vector3());
  let kitIn = false;
  const kitTo = (inCrate) => {
    if (kitIn === inCrate) return;
    kitIn = inCrate;
    const s = bath.shower;
    if (inCrate) { crates.kitSlot.add(s); s.position.set(-kc.x * KS, 0.06 - bath.kitBox.min.y * KS, -kc.z * KS); s.scale.setScalar(KS); }
    else { bath.root.add(s); s.position.copy(kitHome); s.scale.setScalar(1); }
  };
  // the bathroom washing out (state.away): each mesh's finished wash x (1 - away); the kit skips it in its crate
  const fade = [], padParts = new Set([bath.pad, bath.root.getObjectByName('bath-pad-trim')]);
  bath.set(5);
  bath.root.traverse((m) => { if (m.isMesh) { let k = false; for (let p = m; p; p = p.parent) if (p === bath.shower) k = true; fade.push([m, m.userData.wash ?? 1, k]); } });
  bath.set(0);

  const rig = new CameraRig(stage);
  rig.offLambda = 4; // section 11: a drag springs back a little slower than a beat move
  const screenKind = () => {
    const w = innerWidth, h = innerHeight, s = shapeOf(w, h);
    return s === 'tall' ? 0 : h <= 500 ? 1 : s === 'mid' ? 2 : w >= 2000 ? 4 : 3;
  };
  // the free part of the stage: phones the whole stage; from 761 px right of the card column
  const freeRect = () => {
    const W = stage.width, H = stage.height, s = shapeOf(innerWidth, innerHeight);
    const beatsEl = section.querySelector('.beats'), sr = stageEl.getBoundingClientRect();
    const colR = beatsEl ? beatsEl.getBoundingClientRect().right - sr.left : Math.min(520, 0.4 * W) + 40;
    if (STILLS) {
      if (s === 'tall') return { x0: 0.11 * W, x1: 0.89 * W, y0: 0.30 * H, y1: 0.84 * H };
      if (s === 'mid') return { x0: 0.45 * W, x1: 0.97 * W, y0: 0.20 * H, y1: 0.90 * H };
      return { x0: Math.max(colR + 32, 0.50 * W), x1: 0.96 * W, y0: 0.24 * H, y1: 0.88 * H };
    }
    if (DR.phone()) return { x0: 10, x1: W - 10, y0: 56, y1: H - 14 };
    return { x0: Math.max(colR + 32, 0.42 * W), x1: 0.96 * W, y0: 0.10 * H, y1: 0.94 * H };
  };
  const fit = (k) => { const F = FIT[k]; return rig.fitPose(F.box, freeRect(), { yaw: F.yaw, pitch: F.pitch, fov: 26, fill: F.fill, maxH: F.maxH[screenKind()] }); };
  const arrivePose = () => coverPose(REF[shapeOf(innerWidth, innerHeight)], stage.width / Math.max(1, stage.height));
  // camKey: the build clock's camera ('open' t 0, 'bath' t 1.3); camCrate: the crate framed (-1: all three)
  let cur = null, camKey = null, camCrate = -1;
  const poseFor = (name) => {
    if (name === 'build') return fit(camKey === 'open' ? 'open' : 'bath');
    if (name === 'arrive' && camKey) return fit(camKey);
    if (name === 'crates') return fit(camCrate >= 0 ? `crate${camCrate}` : 'crates');
    if (name === 'near') { const s = shapeOf(innerWidth, innerHeight); return fit(s === 'tall' ? 'nearTall' : s === 'mid' ? 'nearMid' : 'nearWide'); }
    if (name === 'turn') return fit('turn');
    return arrivePose();
  };
  const camTo = (k, snap) => { camKey = k; rig.set(poseFor(cur || 'arrive'), !!snap); };
  stage.onResize = () => {
    world.fit(rig.restCamera(arrivePose()), { pivot: new THREE.Vector3(1.5, 0, 0) });
    rig.set(poseFor(cur || window.__dr.beat || 'arrive'), true);
  };
  stage.resize();

  const state = { beat: null, door: 0, runner: 0, bath: 0, away: 0, slide: 0, open: [0, 0, 0], map: 0, lamps: 0, head: 0 };
  let blink = 0, winkV = 0;
  let faded = 0, onMap = false;
  let gone = false;
  const leave = () => lola.settle('stop');
  function apply() {
    lola.door.set(state.door);
    bath.runner.set(state.runner);
    kitTo(state.slide > 0.001 || state.away > 0.999);
    bath.set(state.bath);
    if (state.away > 0 || faded > 0) { for (const [m, w, k] of fade) if (!(k && kitIn) && !padParts.has(m)) m.userData.wash = w * (1 - state.away); faded = state.away; }
    if (state.away > 0.999) bath.extras.visible = false;
    crates.slide(state.slide, leave);
    for (let i = 0; i < 3; i++) crates.open(i, state.open[i]);
    // the kit's water runs only where it can be seen
    if (kitIn && state.open[0] < 0.3 || state.map >= 0.5) bath.kit.spray(0);
    // one set is on (they swap while everything is washed out)
    const m = state.map >= 0.5;
    if (m !== onMap) {
      onMap = m;
      streetSet.visible = !m; world.group.visible = !m; if (world.overlayGroup) world.overlayGroup.visible = !m;
      world.setPaintings(!m); mapSet.root.visible = m;
    }
    // section 19.2: as the door passes 0.2 the cargo strip lights, the interior paints in, the warm spill grows
    state.lamps = ease.smooth(seg(state.door, 0.2, 0.5));
    const base = L.lamps.glow;
    lola.setLamps({ tail: base + blink * (base > 0.5 ? -0.8 : 1 - base), head: Math.max(base, state.head) * (1 - 0.9 * winkV), cab: L.lamps.cab ? 1 : 0, cargo: state.lamps, spill: state.lamps });
    snd.water(state.bath >= 4.85 && state.away < 0.2 && !m);
    stage.shadowsDirty();
  }
  // each beat's numbers; near keeps the street as it is, crates opens the chosen crate (openIdx)
  const TARGET = {
    arrive: { door: 0, runner: 0, bath: 0, away: 0, slide: 0, head: 0 },
    build: { door: 1, runner: 1, bath: 5, away: 0, slide: 0, head: 0 },
    crates: { door: 1, runner: 1, bath: 5, away: 1, slide: 1, head: 0 },
    near: null,
    turn: { door: 0, runner: 0, bath: 0, away: 0, slide: 0, head: 1 },
  };
  let openIdx = -1;
  const wantOpen = (name) => [0, 1, 2].map((i) => (name === 'crates' && i === openIdx ? 1 : 0));

  let tweens = [], settle = null, tclock = 0, flushing = false;
  const tw = (t0, dur, fn, curve = ease.inOut, w) => { tweens.push({ t0: tclock + t0, dur, fn, curve, w }); };
  stage.onFrame((dt) => {
    tclock += dt;
    if (!tweens.length) return false;
    // keep tweens added on the way (R-1)
    const list = tweens; tweens = [];
    tweens = list.filter((t) => { if (tclock < t.t0) return true; const k = clamp((tclock - t.t0) / t.dur); t.fn(t.curve(k), k); return k < 1; }).concat(tweens);
    stage.shadowsDirty();
    if (!tweens.length && settle) { const s = settle; settle = null; s(); }
    return true;
  });
  // flush spares the wake-up blink (w; R-2)
  const flush = () => { flushing = true; const list = tweens; tweens = list.filter((t) => t.w); for (const t of list) if (!t.w) t.fn(1, 1); flushing = false; if (settle) { const s = settle; settle = null; s(); } };
  const run = () => new Promise((res) => { settle = res; if (!tweens.length) { settle = null; res(); } stage.invalidate(); });
  // at(t, fn): fn once, t real seconds from now (or at once on a flush)
  const at = (t, fn) => tw(R(t), R(0.001), (k, raw) => { if (raw >= 1) fn(); }, (k) => k);
  // sfx(t, name, land): a sound t s from now, its stop `land` s after that; a jump (flush) plays none
  const sfx = (t, name, land) => { if (snd.on) at(t, () => { if (!flushing) snd.hit(name, land); }); };
  stage.onFrame((dt) => lola.update(dt / PACE));

  // Angelo and Stan take part (Angelo 12/10: "add Stan and me in there, participating in that animation"). By the
  // bathroom Stan kneels and tiles beside the entry (the shower's own stand mark: outside it, clear of the sight line
  // to the valve) and Angelo looks on by the vanity; with the fixtures on, Stan stands and turns the water on from
  // there (the card: "so you can turn the water on before you step in") while Angelo points up at the head; then
  // both wave, and stand at ease. At turn they wave by Lola's cab. Arrive's closed van has nobody (the stills are
  // that frame). crewWant() reads what each one does from the state numbers; crewStep() takes him there: paint out,
  // move, paint in. A jump (a snap, Watch again) lands him at once: crewNow(). minis.js loads behind the scene:
  // without it the page is as it was.
  const CREW_T = { stan: 1.6, angelo: 2.1, up: 4.35 }; // build clock: each one paints in; Stan stands for the valve
  const AT_EASE = 2.3; // stage s from a wave's start to standing at ease (3.8 s on the wall, as on Home)
  bath.shower.updateMatrixWorld(true);
  const standAt = bath.shower.localToWorld(bath.kit.anchors.stand.clone()), headAt = bath.shower.localToWorld(bath.kit.anchors.head.clone());
  const valveAt = new THREE.Vector3();
  const MARKS = {
    stan: { bath: [standAt.x + 0.17, standAt.y, standAt.z], cab: [-2.2, 0.15, 1.95] }, // 0.17 m into the entry: his arm clears the wall's end
    angelo: { bath: [6.6, 0.06, 0.45], cab: [-2.85, 0.15, 1.95] },
  };
  let crew = null, crewMinis = null, crewLand = true, crewB = 0, crewBack = false;
  function crewWant(c) {
    if (state.map >= 0.5 || state.slide > 0.001) return null;
    const b = state.bath, M = MARKS[c.who], stan = c.who === 'stan';
    const hello = stan ? { pose: 'hold-tablet-wave', rest: 'hold-tablet', prop: 'tablet' } : { pose: 'wave', rest: 'stand', prop: 'folder' };
    // turn: the lights are on, the door is shut, the bathroom is packed. They come to the cab at turn only, and stay
    // while those numbers hold (turn to build leaves the lights on: they paint out as the door starts up)
    if (state.head >= 0.5 && state.door < 0.02 && b < 0.02) return state.beat === 'turn' || c.at === M.cab && c.w > 0 ? { at: M.cab, wash: 1, yaw: -32, ...hello } : null;
    if (crewBack) return null; // the build running backwards (0.8 s): they are out of it
    const wash = ease.smooth(seg(b, CREW_T[c.who], CREW_T[c.who] + 0.35)) * (1 - ease.smooth(seg(state.away, 0, 0.6)));
    if (wash <= 0) return null;
    const at = M.bath, up = b >= CREW_T.up;
    if (b >= 5) return { at, wash, yaw: stan ? 38 : 55, ...hello };
    if (stan) return up ? { at, wash, yaw: 90, pose: 'reach', prop: 'tablet', target: bath.kit.valveWorld(valveAt) } : { at, wash, yaw: 90, pose: 'kneel', prop: 'trowel' };
    return { at, wash, yaw: -8, pose: up ? 'point' : 'stand', prop: 'folder', target: up ? headAt : null };
  }
  function crewStep(dt) {
    if (!crew) return false;
    const land = crewLand, b = state.bath;
    crewLand = false;
    if (land) crewBack = false; else if (b !== crewB) crewBack = b < crewB;
    crewB = b;
    let busy = false, drawn = land;
    for (const c of crew) {
      const W = crewWant(c);
      // a new place: only once he is painted out of the old one
      if (W && c.at !== W.at && (c.w <= 0 || land)) {
        c.at = W.at; c.w = 0; c.key = null;
        c.fig.position.set(W.at[0], W.at[1], W.at[2]);
      }
      const here = !!W && c.at === W.at;
      if (here) {
        const key = W.pose + ' ' + W.prop, y1 = rad(W.yaw), y0 = c.fig.rotation.y;
        if (key !== c.key) {
          const fresh = land || c.key === null;
          if (fresh || W.target) c.fig.rotation.y = y1; // an aimed arm is set from where he stands
          c.mini.setPose(W.pose, { t: fresh ? 0 : 0.3, prop: W.prop, target: W.target || undefined });
          c.ease = W.rest && !STILLS ? AT_EASE : 0; // the stills keep the hands up
          crewMinis.wake(W.rest ? 5 : 3);
          c.key = key; drawn = true;
        } else if (y0 !== y1) {
          // he turns on the spot
          c.fig.rotation.y = land || Math.abs(y1 - y0) < 0.004 ? y1 : y0 + (y1 - y0) * (1 - Math.exp(-dt * 14));
          busy = drawn = true;
        }
        if (c.ease > 0) { c.ease -= dt; busy = true; if (c.ease <= 0) c.mini.setPose(W.rest, { t: 0.45, prop: W.prop }); }
      }
      // the paint: out in 0.25 s, in in 0.45 s (real), or at once
      const goal = here ? W.wash : 0, w = land ? goal : c.w + clamp(goal - c.w, -dt / R(0.25), dt / R(0.45));
      if (w !== c.w || land) { c.w = w; c.fig.visible = w > 0.002; setWash(c.fig, w); drawn = true; }
      if (w !== goal) busy = true;
      if (!here && w <= 0) { c.key = null; c.ease = 0; } // gone: when he paints in again he starts over (and waves again)
    }
    if (drawn) stage.shadowsDirty();
    return busy;
  }
  // a jump in the numbers (a snap, the clock back at 0): they are where those numbers put them, now
  const crewNow = () => { crewLand = true; crewStep(0); };
  const crewReady = world.ready.then((v) => import('./minis.js?v=2440d2c8').then((m) => {
    if (stage.disposed) return;
    crew = ['angelo', 'stan'].map((who) => {
      const fig = m.makeMini(who, { pose: 'stand', tall: true });
      fig.visible = false; streetSet.add(fig);
      if (STILLS) fig.userData.mini.setIdle(false);
      return { who, fig, mini: fig.userData.mini, at: null, w: 0, key: null, ease: 0 };
    });
    crewMinis = m.addMinis(stage, crew.map((c) => c.fig), { seconds: 5 });
    crewNow(); stage.invalidate();
  }).catch((e) => console.warn('[dr] minis missing', e)).then(() => v)); // window.__dr.ready: world.ready's own value, once they are in

  // the build clock (sections 7, 10): t runs 0 to 5.0 in 5.0 x TEMPO real seconds, one pure function of t
  const caption = section.querySelector('[data-van-caption]');
  const again = section.querySelector('[data-van-again]');
  const setCaption = (on) => { if (!caption) return; if (on) caption.hidden = false; caption.classList.toggle('is-on', !!on); };
  const setAgain = (on) => { if (again) again.hidden = !on; };
  function buildAt(t) {
    state.door = ease.out(seg(t, 0, 0.9));
    state.runner = ease.inOut(seg(t, 0.7, 1.5));
    state.bath = t;
    apply();
  }
  let clock = null;
  function stepClock(t0, t1) {
    if (t0 < 0.9 && t1 >= 0.9) lola.settle('stop');
    if (t0 < 1.3 && t1 >= 1.3) camTo('bath');
    if (t0 < 4.3 && t1 >= 4.3 && cur === 'arrive') setCaption(true);
    buildAt(t1);
  }
  function endClock() {
    if (!clock) return;
    const c = clock; clock = null;
    stepClock(c.t, 5);
    setAgain(cur === 'arrive' || cur === 'build');
    c.done();
  }
  stage.onFrame((dt) => {
    if (!clock) return false;
    const t0 = clock.t;
    clock.t = Math.min(5, t0 + dt / PACE / TEMPO);
    stepClock(t0, clock.t); snd.clock(t0, clock.t, TEMPO);
    if (clock.t >= 5) { endClock(); snd.built(); }
    return true;
  });
  stage.onFrame((dt) => crewStep(dt));
  // from the closed van: the door rolls up, the runner rolls out, the bathroom builds; the camera moves with it
  function startClock() {
    flush();
    if (clock) { const c = clock; clock = null; c.done(); }
    setCaption(false); setAgain(false);
    buildAt(0); crewNow();
    camTo('open');
    let done;
    const promise = new Promise((r) => { done = r; });
    clock = { t: 0, done, promise };
    stage.invalidate();
    return promise;
  }

  const builtNow = () => state.bath >= 5 && state.door >= 1;
  let snapping = false; // a snap is setting every number: a crate choice made inside it is only recorded
  function snapTo(name) {
    if (name === 'near') state.map = 1;
    else {
      Object.assign(state, TARGET[name] || TARGET.arrive);
      state.map = 0;
      // crates is never shown with all three shut (the stills have Kitchens open; live, Bathrooms opens, Angelo 12/10)
      if (name === 'crates' && openIdx < 0) { snapping = true; window.__dr.crate(STILLS ? 'kitchens' : 'bathrooms'); snapping = false; }
    }
    state.open = wantOpen(name);
    camCrate = name === 'crates' ? openIdx : -1;
    stage.look.washAll = 1;
    apply(); crewNow();
  }

  // moves (spec 8-10, real s): to crates door up 0.8, bathroom out 0.5, SLIDE (1.5, not 0.9: a whip); back: crate
  // shuts 0.35, slide in, bathroom in or door down 0.8; map: all washes out 0.45, sets swap, in 0.7
  const SLIDE = 1.5;
  let autoOpen = 0;
  function swap(mid) {
    const w0 = stage.look.washAll;
    sfx(0, 'wash-out');
    tw(0, R(0.45), (k) => { stage.look.washAll = lerp(w0, 0, k); });
    at(0.45, () => { mid(); apply(); });
    tw(R(0.45), R(0.7), (k) => { stage.look.washAll = k; });
  }
  // the crates have landed: open the chosen one, or Bathrooms by itself 1.2 s later if none was chosen
  function landed() {
    if (cur !== 'crates' || state.map >= 0.5) return;
    if (openIdx >= 0) { openCrate(openIdx); return; }
    clearTimeout(autoOpen);
    autoOpen = setTimeout(() => { if (cur === 'crates' && window.__dr.chosen == null) window.__dr.crate('bathrooms'); }, 1200);
  }
  function plan(name) {
    const T = TARGET[name];
    if (name === 'near') {
      if (state.map >= 0.5) return 0;
      loadMap();
      swap(() => { state.map = 1; mapT = 0; mapSet.at(0); });
      if (snd.on) at(0.7, () => { if (!flushing) snd.play('ferry-far'); });
      return 1.15;
    }
    if (state.map >= 0.5) {
      swap(() => { Object.assign(state, T); state.open = wantOpen(name); state.map = 0; camCrate = name === 'crates' ? openIdx : -1; });
      if (name === 'crates' && openIdx < 0) at(1.15, landed);
      if (name === 'turn') sfx(0.35, 'van-door-down', 0.8);
      return 1.15;
    }
    const S = { ...state, open: state.open.slice() };
    const want = wantOpen(name);
    const move = (t, dur, keys, curve) => {
      const F = {}; for (const k of Object.keys(keys)) { F[k] = S[k]; S[k] = keys[k]; }
      tw(R(t), R(dur), (k) => { for (const key of Object.keys(keys)) state[key] = lerp(F[key], keys[key], k); apply(); }, curve);
    };
    let t = 0;
    // 1. a crate that should not stay open closes
    S.open.forEach((v, i) => { if (v > want[i]) { tw(0, R(0.35), (k) => { state.open[i] = lerp(v, want[i], k); apply(); }); S.open[i] = want[i]; t = 0.3; } });
    if (T.slide > S.slide) {
      // 2a. out: door up, the bathroom washes out (if built), the slide
      if (S.door < 1 || S.runner < 1) { if (S.door < 1) sfx(t, 'van-door-up', 0.8); move(t, 0.8, { door: 1, runner: 1, head: T.head }, ease.inOut); t += 0.8; }
      if (S.away < 1) {
        if (S.bath < 5) { at(t, () => { state.bath = 5; state.away = 1; apply(); }); S.bath = 5; S.away = 1; }
        else { sfx(t, 'wash-out'); move(t, 0.5, { away: 1 }, ease.smooth); t += 0.5; }
      }
      sfx(t, 'crates-slide', 1.38); // the last crate is home at 1.35
      move(t, SLIDE, { slide: 1 }, (k) => k);
      t += SLIDE;
      at(t, landed);
      return t;
    }
    // 2b. in: the crates slide back into the van
    if (T.slide < S.slide) { sfx(t, 'crates-slide', 1.38); move(t, SLIDE, { slide: 0 }, (k) => k); t += SLIDE; }
    // 3. the bathroom: washes back in (build), or goes away unseen while it is washed out (arrive, turn)
    if (T.away < S.away) {
      if (T.bath >= 5 && S.bath >= 5) { move(t, 0.5, { away: 0 }, ease.smooth); t += 0.5; }
      else { at(t, () => { state.away = 0; state.bath = T.bath; apply(); }); S.away = 0; S.bath = T.bath; }
    }
    // 4. the door, the runner and the build, reversed (0.8 s), and the headlights
    const rest = {};
    for (const k of ['door', 'runner', 'bath', 'head']) if (S[k] !== T[k]) rest[k] = T[k];
    if (Object.keys(rest).length) { if (rest.door === 0) sfx(t, 'van-door-down', 0.8); move(t, 0.8, rest, ease.inOut); t += 0.8; }
    return t;
  }
  function show(name, snap) {
    const prev = cur;
    cur = name; state.beat = name;
    if (prev !== null) snd.beat(name, snap);
    clearTimeout(autoOpen); winkOff();
    if (name !== 'arrive') setCaption(false);
    if (snap || prev === null || prev === name && !clock) {
      flush(); if (clock) { const c = clock; clock = null; c.done(); }
      camKey = null; snapTo(name);
      setCaption(false); setAgain(name === 'build');
      rig.set(poseFor(name), true);
      stage.shadowsDirty();
      return Promise.resolve();
    }
    if (name === 'build' && state.map < 0.5 && state.slide < 0.001 && state.away < 0.001) {
      setAgain(false);
      if (clock) { camKey = clock.t >= 1.3 ? 'bath' : 'open'; rig.set(poseFor(name)); return clock.promise; }
      flush();
      if (builtNow()) { camKey = 'bath'; rig.set(poseFor(name)); setAgain(true); return Promise.resolve(); }
      return startClock();
    }
    // other moves: the clock ends, then the plan; the camera goes at once
    endClock(); flush();
    camKey = name === 'build' ? 'bath' : null;
    if (name === 'crates') camCrate = -1;
    setAgain(false);
    plan(name);
    rig.set(poseFor(name));
    return run().then(() => {
      if (cur === 'build' && name === 'build') setAgain(true);
      if (cur === 'turn' && name === 'turn') armWink();
    });
  }

  // moment 3: a crate opens (one at a time; the open one closes 0.35 s while the next opens 0.6 s)
  function openCrate(i) {
    const F = state.open.slice();
    for (let j = 0; j < 3; j++) if (j !== i && F[j] > 0) tw(0, R(0.35), (k) => { state.open[j] = lerp(F[j], 0, k); apply(); });
    if (F[i] < 1) tw(0, R(0.6), (k) => { state.open[i] = lerp(F[i], 1, k); apply(); }, (k) => k);
    camCrate = i; rig.set(poseFor('crates'));
    if (F[i] < 1) snd.crate(i);
    stage.invalidate();
    return new Promise((res) => at(0.6, res));
  }
  section.addEventListener('dr:crate', (e) => {
    const i = CRATE_NAMES.indexOf(e.detail.name);
    if (i < 0 || gone) return;
    openIdx = i; clearTimeout(autoOpen);
    if (snapping || cur !== 'crates' || state.map >= 0.5 || state.slide < 0.999) return;
    e.detail.wait(openCrate(i));
  });

  // moment 5: the headlights wink once, 1.2 s after the camera has settled at her nose
  let winkTimer = 0, winkPoll = 0;
  const winkOff = () => { clearTimeout(winkTimer); clearInterval(winkPoll); if (winkV) { winkV = 0; apply(); } };
  function armWink() {
    winkOff();
    const t0 = performance.now();
    winkPoll = setInterval(() => {
      if (cur !== 'turn') { clearInterval(winkPoll); return; }
      if (rig.settled || performance.now() - t0 > 4000) { clearInterval(winkPoll); winkTimer = setTimeout(wink, 1200); }
    }, 50);
  }
  function wink() {
    if (cur !== 'turn') return;
    snd.wink();
    // off in 0.12 s, dark for 0.1 s, back on in 0.28 s
    tw(0, R(0.5), (k, raw) => { const t = raw * 0.5; winkV = raw >= 1 ? 0 : t < 0.12 ? t / 0.12 : t < 0.22 ? 1 : 1 - (t - 0.22) / 0.28; apply(); }, (k) => k);
    stage.invalidate();
  }

  // moment 4: the map's clock (orcas and the loop), only while near is the beat and the map is in
  let mapT = 0, mapFrozen = false, mapLoad = null;
  const loadMap = () => { if (!live) return null; return (mapLoad ||= mapSet.load(innerWidth <= 760).then(() => { mapSet.at(mapT); stage.invalidate(); })); };
  stage.onFrame((dt) => {
    if (cur !== 'near' || !onMap || stage.look.washAll < 1 || mapFrozen || !mapSet.loaded) return false;
    mapT += dt / PACE;
    mapSet.at(mapT);
    return true;
  });
  // mapAt(t): the map clock frozen at t (seconds after the map is in; null lets it run again)
  const mapAt = (t) => { mapFrozen = t !== null && t !== undefined; if (mapFrozen) { mapT = t; mapSet.at(t); } stage.invalidate(); };

  // moment 1 (10, 19.1): the opening starts it (van-sound.js: a tap, or by itself after a while); without the opening,
  // autoplay 3 s after is-live, sooner with a tap or the first scroll; a beat change cancels it
  let auto = DR.motion && !STILLS && Q.get('auto') !== '0' ? 'wait' : 'off', autoTimer = 0, live = false, early = false;
  const startAuto = () => {
    if (auto !== 'wait' || cur !== 'arrive') return;
    if (!live) { early = true; return; }
    clearTimeout(autoTimer);
    auto = 'playing'; snd.lift('scroll');
    startClock().then(() => { if (auto === 'playing') { auto = 'done'; tour(); } });
  };
  const cancelAuto = () => { if (auto === 'wait') { auto = 'off'; clearTimeout(autoTimer); } };
  addEventListener('scroll', () => { if (!snd.tapAt) startAuto(); }, { passive: true, once: true });
  world.ready.then(() => {
    live = true;
    if (!STILLS && cur === 'arrive') setTimeout(wake, 1350);
    if (snd.tapAt) soundShow(); else if (auto === 'wait' && !snd.auto()) { if (early) startAuto(); else autoTimer = setTimeout(startAuto, 3000); }
    if (cur !== 'arrive') loadMap(); else setTimeout(loadMap, 3000); // the map: when the visitor reaches build, or 3 s idle
  });
  // the wake-up: two tail blinks (0.18 s, 0.12 s apart), a 12 mm drop and spring back
  let woke = -1e4;
  function wake() {
    if (cur !== 'arrive' || clock && clock.t > 0.4 || performance.now() - woke < 1500) return;
    woke = performance.now();
    lola.settle('wake');
    tw(0, R(0.48), (k, raw) => { const t = raw * 0.48; blink = t < 0.18 ? Math.sin((Math.PI * t) / 0.18) : t < 0.3 ? 0 : t < 0.48 ? Math.sin((Math.PI * (t - 0.3)) / 0.18) : 0; if (raw >= 1) blink = 0; apply(); }, (k) => k, 1);
    stage.invalidate();
  }
  // Watch again: back to the closed van, then the clock
  if (again) again.addEventListener('click', () => { camKey = null; snd.say('vo-replay'); startClock(); });

  // the tour (12/07): after the autoplay the page glides through build, crates, near, turn; input, a resize, the tab
  // hidden or leaving the page stops it for good
  const TO = window.__dr.tour, stopEl = section.querySelector('[data-van-stop]'), pace = +Q.get('tourpace') || TEMPO;
  let tt = 0;
  const tw0 = innerWidth, th0 = innerHeight;
  if (auto === 'wait' && Q.get('tour') !== '0' && !location.hash && scrollY <= 4 && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') TO.state = 'waiting'; else TO.reason = 'off';
  const tourUI = (on) => { stageEl.classList.toggle('is-tour', on); if (stopEl) stopEl.hidden = !on; };
  const tourEnd = (s, why) => { if (!/^(wait|runn)ing$/.test(TO.state)) return; clearTimeout(tt); window.__dr.glideStop(); Object.assign(TO, { state: s, reason: why }); tourUI(false); };
  // with sound on a stop also lasts until its line has ended
  const hold = (s) => new Promise((r) => { const k = () => { if (snd.busy()) tt = setTimeout(k, 100); else r(); }; tt = setTimeout(k, s * 1000 * pace); });
  const until = (f) => new Promise((r) => { const k = () => (f() ? r() : (tt = setTimeout(k, 50))); k(); });
  const to = (n) => { TO.step = n; return window.__dr.glide(n); };
  async function tour() {
    if (TO.state !== 'waiting' || auto !== 'done' || document.hidden) return;
    if (scrollY > 4 || cur !== 'arrive' || !builtNow()) return tourEnd('stopped', 'moved');
    TO.state = 'running'; TO.step = 'arrive'; tourUI(true);
    await hold(2.2); await to('build'); await hold(3.2); await to('crates');
    await until(() => Math.max(...state.open) >= 1); window.__dr.lineUp(1); await hold(2.6);
    section.querySelector('[data-crate="tile"]').click(); await hold(2.6);
    await to('near'); await until(() => onMap && stage.look.washAll >= 1); await hold(6.5);
    await to('turn'); await until(() => !onMap && stage.look.washAll >= 1);
    tourEnd('done', 'end');
  }
  // a touch stops the tour, but not the first tap if it may turn the sound on (van-sound.js holds it; dr:moved = it was a drag)
  const stopIt = (e) => { if (!(e.target && e.target.closest && e.target.closest('[data-van-sound], .van-open')) && !snd.holds(e)) tourEnd('stopped', e.type); };
  section.addEventListener('dr:moved', stopIt);
  // the opening lifted without sound: the silent show (Start without sound, reached with the Tab key: the tour too)
  section.addEventListener('dr:start', (e) => { if (e.detail === 'quiet' && TO.reason !== 'off') Object.assign(TO, { state: 'waiting', step: null, reason: null }); startAuto(); });
  // the first sound tap while arrive is the beat: the show from the top, the door 1.5 s after the horn, then the tour
  function soundShow() {
    if (!live || gone || cur !== 'arrive') return;
    clearTimeout(autoTimer); clearTimeout(tt); window.__dr.glideStop(); tourUI(false);
    if (TO.reason !== 'off') Object.assign(TO, { state: 'waiting', step: null, reason: null });
    auto = 'wait';
    const c = clock; clock = null; flush(); if (c) c.done();
    setCaption(false); setAgain(false);
    if (state.bath > 0 || state.door > 0) { camKey = null; buildAt(0); crewNow(); rig.set(poseFor('arrive')); }
    setTimeout(wake, 400);              // her tail lights blink with the horn
    if (scrollY > 4) scrollTo({ top: 0, behavior: 'smooth' });
    snd.ready.then(() => { if (auto !== 'wait') return; clearTimeout(autoTimer); autoTimer = setTimeout(startAuto, Math.max(300, snd.tapAt + 1500 - performance.now())); });
  }
  section.addEventListener('dr:sound', soundShow);
  for (const e of ['pointerdown', 'touchstart', 'wheel', 'keydown', 'orientationchange']) addEventListener(e, stopIt, { capture: true, passive: true });
  addEventListener('resize', (e) => { if (innerWidth !== tw0 || Math.abs(innerHeight - th0) > 120) stopIt(e); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tour(); else if (TO.state === 'running') tourEnd('stopped', 'hidden'); });
  addEventListener('pagehide', () => tourEnd('stopped', 'pagehide')); // no tour after Back (T-1)
  if (stopEl) stopEl.addEventListener('click', stopIt);

  // input: the finger turn, the turn buttons, a tap on the stage (section 11)
  const hint = stageEl.querySelector('.drag-hint');
  lookAround(rig, stageEl, { hover: true, drag: true, touchDrag: true, maxYaw: 30, hint });
  section.addEventListener('dr:turn', (e) => rig.offset('keys', { yaw: e.detail.yaw }));
  // a tap = press and release within 10 px and 400 ms, not on a control (arrive: starts the build; crates: onTap)
  const taps = [];
  const onTap = (fn) => taps.push(fn);
  let press = null;
  stageEl.addEventListener('pointerdown', (e) => { press = e.target.closest('button, a') ? null : { x: e.clientX, y: e.clientY, t: performance.now() }; });
  stageEl.addEventListener('pointerup', (e) => {
    const p = press; press = null;
    if (!p || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10 || performance.now() - p.t > 400) return;
    const r = stageEl.getBoundingClientRect(), at = { x: e.clientX - r.left, y: e.clientY - r.top };
    for (const fn of taps) if (fn(at)) return;
  });
  onTap(() => { if (cur === 'arrive' && auto === 'wait') { if (!snd.armed()) startAuto(); return true; } return false; }); // armed: this tap starts the show with sound
  // in crates: a tap within 56 px of a crate's centre on screen presses that crate's button (nearest wins)
  const CV = new THREE.Vector3();
  onTap((p) => {
    if (cur !== 'crates' || state.slide < 0.999 || onMap) return false;
    let best = -1, bd = 56;
    for (let i = 0; i < 3; i++) { const s = stage.toScreen(crates.centre(i, CV)); const d = Math.hypot(s.x - p.x, s.y - p.y); if (d < bd) { bd = d; best = i; } }
    const btn = best >= 0 && section.querySelector(`[data-crate="${CRATE_NAMES[best]}"]`);
    if (!btn) return false;
    tourEnd('stopped', 'crate');
    btn.click();
    return true;
  });

  // a slow phone gets the stills (DESIGN-SPEC 2.3); the HTML runs the beats alone (V12)
  stage.onFrame(() => {
    if (!gone && stage.degraded === 2 && stage.slowFrames > 45) {
      gone = true; auto = 'off'; clock = null; tweens = []; clearTimeout(autoOpen); clearTimeout(autoTimer); winkOff(); setCaption(false); setAgain(false); tourEnd('stopped', 'stills');
      DR.useStills(stageEl); stage.dispose();
    }
    return false;
  });

  // test hooks: where a box (default: Lola) lands on the stage, CSS px
  const measure = (o = lola.box) => {
    const b = o.isBox3 ? o : new THREE.Box3().setFromObject(o), p = new THREE.Vector3();
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
      const s = stage.toScreen(p.set(x, y, z)); x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); y0 = Math.min(y0, s.y); y1 = Math.max(y1, s.y);
    }
    return { x0, x1, y0, y1, W: stage.width, H: stage.height, fov: stage.camera.fov, horizonNdc: world.frame ? world.frame.horizonNdc : null };
  };
  // clockAt(t): the build clock frozen at t, the camera snapped to its pose
  const clockAt = (t) => {
    flush(); if (clock) { const c = clock; clock = null; c.done(); }
    setCaption(false);
    buildAt(clamp(t, 0, 5)); crewNow();
    camKey = t >= 1.3 ? 'bath' : 'open';
    rig.set(poseFor(cur || 'arrive'), true);
    stage.invalidate();
  };
  Object.assign(window.__dr, {
    stage, world, rig, ready: crewReady, tempo: TEMPO, state, lola, kit: bath.kit, bath, crates, shape0, streetSet, street, REF, coverPose, measure,
    clockAt, apply, onTap, mapSet, mapAt, loadMap,
  });
  Object.defineProperties(window.__dr, {
    clock: { get: () => (clock ? clock.t : null), configurable: true },
    auto: { get: () => auto, configurable: true },
    crew: { get: () => crew, configurable: true },
  });
  section.addEventListener('dr:beat', (e) => {
    if (gone) return;
    if (e.detail.name !== 'arrive' || e.detail.snap) cancelAuto();
    if (e.detail.name !== 'arrive') loadMap();
    e.detail.wait(show(e.detail.name, e.detail.snap));
  });
  show(window.__dr.beat, true);
  return stage;
});
