// js/sheet-hello.js
// The smallest complete model sheet: a garden bench, a potted fir and a hanging lantern that glows.
// Copy this file to start a new sheet (js/sheet-<name>.js, shown at models.html?m=<name>).
//
//   http://localhost:8743/models.html?m=hello               the painted model
//   http://localhost:8743/models.html?m=hello&v=paint-in    an ink drawing that paints itself in
//
// Shoot it (see v2/BRIEF.md for the harness):
//   node tools/shoot.mjs --url "/models.html?m=hello" --out qa/shots/hello --settle 1300 --sheet \
//     --steps "painted=__dr.show('painted');turn=__dr.view('orbit',40);ink=__dr.show('paint-in').then(()=>__dr.view('paint',0));half=__dr.view('paint',0.5)"
// Add --mobile, &q=low, --reduced-motion and --no-webgl for the other runs. The harness's "ok" does not
// count console warnings. The stage reports a WebGL error on its own canvas as a console error (which
// "ok" does count), but read consoleWarnings in report.json too.
//
// The rules this file follows (v2/notes/engine.md, sections 3 and 7):
//   1. Every material comes from npr.js (surface, wash, glass, glowDecal). A stock three.js material
//      in the scene raises a WebGL error and draws nothing.
//   2. Colours are plain hex numbers: hex in, the same hex on screen.
//   3. A bare THREE.Mesh neither casts nor takes shadow: set both flags (solid() below does).
//   4. Curved parts (cylinders, cones) get addHull(), or they lose their outline on the low tier.
//   5. The lawn is at y = 0. Nothing may reach below it.
//   6. No idle animation when api.motion is false: show the finished state.
//   7. Every animation also has a view that takes a number, so the harness can freeze it.
//   8. Nothing here moves, but parts may: a wash is seeded once per mesh (from where the mesh stands
//      the first time it is drawn), so it keeps its pattern and its ink line while it slides, drops or
//      turns. (Fixed in the engine's fix round; it used to re-roll on every frame: engine-review D1.
//      models.html?m=engine&v=moves shows it.)

import { THREE } from './kit.js?v=5704ebd8';
import { SURFACE, surface, wash, glass, glowDecal, addHull, setWash } from './npr.js?v=90439136';

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------

/** A mesh that casts and takes shadow, centred on (x, y, z). */
function solid(geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** A box. Boxes get pooled pigment along their borders and keep their ink line on every tier. */
const box = (w, h, d, material, x, y, z) => solid(new THREE.BoxGeometry(w, h, d), material, x, y, z);

/** A curved part. addHull parents an outline to the mesh; it only shows on the low tier. */
function round(geometry, material, x, y, z) {
  const m = solid(geometry, material, x, y, z);
  addHull(m);
  return m;
}

// ---------------------------------------------------------------------------------------------
// Materials: make each one once and share it. Every mesh still gets its own ink outline.
// ---------------------------------------------------------------------------------------------

function materials() {
  return {
    // A named preset. Its grain lines are spaced along object-space y: right for an upright board.
    oak: surface('oak'),
    // The same oak for a board lying flat: any option overrides the preset. Here the grain lines are
    // spaced along z instead, so they run the length of a seat slat.
    oakFlat: surface('oak', { hatch: { ...SURFACE.oak.hatch, axis: [0, 0, 1] } }),
    steel: surface('black'),                    // matte black, never pure black
    // Your own colour: wash(hex, options). `soft` rounds the shade bands on curved things.
    terracotta: wash(0xb9694b, { mottle: 0.9, gran: 0.8, scale: 2.2, soft: 0.06 }),
    soil: wash(0x5b4a3d, { scale: 3, pool: 0, gaps: 0 }),
    bark: wash(0x7b5b40, { scale: 3, soft: 0.06 }),
    needles: surface('leaf', { color: 0x4f7867, scale: 3.5, soft: 0.06 }),
    flame: surface('lamp'),                     // mixes toward a light colour: it reads as lit
    pane: glass(),                              // needs a box or a plane
  };
}

// ---------------------------------------------------------------------------------------------
// The three pieces. Each is a Group with its origin on the ground, in metres, facing +z.
// ---------------------------------------------------------------------------------------------

/** A slatted garden bench, 1.45 m wide, seat 0.44 m high. */
function bench(mat) {
  const g = new THREE.Group();
  const SLAT = 1.36;                            // length of every slat
  const SEAT = 0.44;                            // top of the seat
  const TOP = 0.88;                             // top of the back
  const END = SLAT / 2 + 0.0225;                // x of the two steel end frames

  for (const x of [-END, END]) {
    g.add(box(0.045, 0.645, 0.045, mat.steel, x, 0.3225, 0.2));           // front leg, up to the armrest
    g.add(box(0.045, TOP, 0.045, mat.steel, x, TOP / 2, -0.22));          // back leg, carries the back
    g.add(box(0.04, 0.04, 0.375, mat.steel, x, SEAT - 0.05, -0.01));      // rail under the seat
    g.add(box(0.06, 0.025, 0.5, mat.steel, x, 0.6575, -0.01));            // armrest
  }
  g.add(box(SLAT, 0.035, 0.03, mat.steel, 0, SEAT - 0.05, 0.19));         // stretcher under the front slat

  for (const z of [-0.165, -0.05, 0.065, 0.18]) {                         // four seat slats, lying flat
    g.add(box(SLAT, 0.028, 0.095, mat.oakFlat, 0, SEAT - 0.014, z));
  }
  for (const y of [0.6, 0.715, 0.83]) {                                   // three back slats, upright
    g.add(box(SLAT, 0.085, 0.024, mat.oak, 0, y, -0.22));
  }
  return g;
}

/** A small fir in a terracotta pot, 1.5 m tall. */
function pottedFir(mat) {
  const g = new THREE.Group();
  g.add(round(new THREE.CylinderGeometry(0.21, 0.15, 0.3, 16), mat.terracotta, 0, 0.15, 0));     // pot
  g.add(round(new THREE.CylinderGeometry(0.225, 0.225, 0.045, 16), mat.terracotta, 0, 0.3, 0));  // rim
  g.add(round(new THREE.CylinderGeometry(0.19, 0.19, 0.012, 16), mat.soil, 0, 0.323, 0));        // soil
  g.add(round(new THREE.CylinderGeometry(0.022, 0.03, 0.2, 8), mat.bark, 0, 0.42, 0));           // trunk

  // Four tiers of needles, each a cone: [radius, height, y of its base].
  const tiers = [[0.34, 0.42, 0.46], [0.27, 0.38, 0.72], [0.2, 0.34, 0.96], [0.13, 0.3, 1.18]];
  tiers.forEach(([r, h, y], i) => {
    const tier = round(new THREE.ConeGeometry(r, h, 10), mat.needles, 0, y + h / 2, 0);
    tier.rotation.y = i * 0.7;                  // turn each tier so the facets do not line up
    g.add(tier);
  });
  return g;
}

/**
 * A steel post with an arm, and a lantern hanging from it. The post stands at the origin; the arm
 * reaches toward +x. userData.lamp is the centre of the lantern, where the glow belongs (group space).
 */
function lanternPost(mat) {
  const g = new THREE.Group();
  const HANG = 0.35;                            // how far along the arm the lantern hangs
  g.add(box(0.05, 2.0, 0.05, mat.steel, 0, 1.0, 0));                      // post
  g.add(box(0.43, 0.04, 0.04, mat.steel, 0.215, 1.96, 0));                // arm
  const brace = box(0.34, 0.03, 0.03, mat.steel, 0.12, 1.82, 0);          // diagonal brace
  brace.rotation.z = Math.PI / 4;
  g.add(brace);

  const lantern = new THREE.Group();            // origin: the top of its roof
  lantern.position.set(HANG, 1.8, 0);
  lantern.add(round(new THREE.CylinderGeometry(0.007, 0.007, 0.14, 6), mat.steel, 0, 0.07, 0));  // hanger
  const roof = round(new THREE.ConeGeometry(0.16, 0.1, 4), mat.steel, 0, -0.05, 0);              // a pyramid
  roof.rotation.y = Math.PI / 4;
  lantern.add(roof);
  lantern.add(box(0.24, 0.016, 0.24, mat.steel, 0, -0.108, 0));           // top plate
  for (const x of [-0.1, 0.1]) for (const z of [-0.1, 0.1]) {
    lantern.add(box(0.016, 0.26, 0.016, mat.steel, x, -0.246, z));        // four corner bars
  }
  lantern.add(box(0.24, 0.02, 0.24, mat.steel, 0, -0.386, 0));            // base
  lantern.add(round(new THREE.CylinderGeometry(0.05, 0.05, 0.17, 12), mat.flame, 0, -0.291, 0)); // the lit candle

  const panes = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.2), mat.pane);                 // glass: no shadow
  panes.position.y = -0.246;
  lantern.add(panes);

  g.add(lantern);
  g.userData.lamp = new THREE.Vector3(HANG, 1.8 - 0.246, 0);
  return g;
}

// ---------------------------------------------------------------------------------------------
// The model: built once, shared by both variants.
// ---------------------------------------------------------------------------------------------

function build(api) {
  const mat = materials();
  const root = new THREE.Group();

  // api.stand(obj, x, z) moves an object's origin to (x, z) and lifts it until its lowest point
  // rests on the lawn.
  const post = api.stand(lanternPost(mat), -1.3, -0.05);
  root.add(api.stand(bench(mat), 0, 0), api.stand(pottedFir(mat), 1.12, 0.02), post);

  // What the camera frames and what the grass keeps clear of. Measured before the glow is added,
  // so two soft discs of light do not push the camera back.
  const bounds = new THREE.Box3().setFromObject(root);

  // The glow. A lantern in mid-air has no wall to light, so one soft disc is kept turned to the
  // camera behind it, and a second lies on the lawn below as a pool of warm light.
  // glowDecal(hex, radius, opacity) is a one-sided plane facing +z. The radius is the outer edge of
  // a very soft falloff: half strength at about a third of it, nothing to see beyond two thirds.
  // Over pale paint (water, lawn) it needs an opacity near 1.
  const lamp = post.userData.lamp.clone().add(post.position);
  const halo = glowDecal(0xf2c476, 0.95, 1);
  const pool = glowDecal(0xf2c476, 1.9, 0.6);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(lamp.x, 0.012, lamp.z);     // a hair above the lawn
  root.add(halo, pool);

  // Before every drawn frame: turn the halo to the camera and keep it just behind the lantern and
  // its post, so it warms the picture behind them and leaves their ink black. (root is never rotated.)
  // stage.beforeDraw returns a function that takes the callback back; this one stays for the life of
  // the sheet, so it is registered once, here.
  const away = new THREE.Vector3();
  api.stage.beforeDraw((camera) => {
    away.subVectors(lamp, camera.position).normalize();
    halo.position.copy(lamp).addScaledVector(away, 0.45);
    halo.quaternion.copy(camera.quaternion);
  });

  return { root, bounds };
}

// ---------------------------------------------------------------------------------------------
// The sheet. The host (js/models.js) calls this once with its api.
// ---------------------------------------------------------------------------------------------

export default function sheet(api) {
  let model = null;                             // built the first time a variant is shown
  const get = () => model || (model = build(api));

  // Paint-in state: clock runs from a short hold (below 0) to 1.
  const HOLD = 0.2, SECONDS = 2.6;
  let clock = 1, playing = false;
  const ease = (x) => x * x * (3 - 2 * x);

  /** 0 = ink drawing on bare paper, 1 = painted. Only this model; the painted world stays. */
  function paint(t) {
    setWash(get().root, Math.min(1, Math.max(0, t)));
    // The host redraws after show() and after a view, but not after the last tick of an animation
    // (the one that returns false). Without this the finished state would never be drawn.
    api.invalidate();
  }

  // The camera. The host frames the model's bounds; these fields override its rest pose
  // (yaw, pitch, anchor, fov, and the framing options fill and lift).
  const pose = { yaw: -18, pitch: 12, fill: 1.0 };
  const posePortrait = { yaw: -12, anchor: [0, -0.26] };                  // further overrides on a phone: sit lower

  api.variant('painted', () => {
    const { root, bounds } = get();
    return {
      root, box: bounds, pose, posePortrait,
      note: 'Hello sheet: a bench, a potted fir and a lantern. Drag to turn.',
      onShow() { playing = false; paint(1); },
    };
  }, { label: 'Painted' });

  api.variant('paint-in', () => {
    const { root, bounds } = get();             // the same root as "painted"
    return {
      root, box: bounds, pose, posePortrait,
      note: api.motion ? 'The ink drawing first, then the paint.' : 'Motion is off: the finished painting.',
      onShow() {
        if (api.motion) { clock = -HOLD; playing = true; paint(0); }      // start from the drawing
        else { playing = false; paint(1); }                               // motion off: the finished state
      },
      onHide() { playing = false; paint(1); },
      tick(dt) {                                // dt in seconds; return true while animating
        if (!playing) return false;
        clock = Math.min(1, clock + dt / SECONDS);
        paint(ease(Math.max(0, clock)));
        playing = clock < 1;
        return playing;                         // false lets the loop go back to sleep
      },
    };
  }, { label: 'Paint-in' });

  // A view for every variant of this sheet: __dr.view('paint', 0.5) freezes the paint-in half way.
  api.view('paint', (t = 1) => { playing = false; paint(t); });
}
