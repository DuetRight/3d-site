// One small, demand-rendered watercolor per CMS page. Coordinates are in metres.
import { THREE, motionOK, loadTex } from './kit.js?v=5ce0975c';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { NprStage, CameraRig, lookAround, bootNpr } from './npr-stage.js?v=a181e268';
import { wash, watercolorize, seedWash, decal, glowDecal, bathPick, U } from './npr.js?v=3e922e6c';
import { pnwWorld, mergeParts, T } from './world.js?v=5619d29e';
import { makeShower, bindShower } from './shower-kit.js?v=f1312d0d';
import { pipe, trowel, towelHook, newVanity, roundMirror, sconce, plant, MAT } from './bath-parts.js?v=6c43c4c7';
import {
  dualShower, spanishStaircase, thermalForensics, smallCondoBath, microcementLayers, deckBench,
} from './scene-models-extra.js?v=702ac5c2';

// Each project has its own view even when embedded in a notebook post.
const projects = {
  dual: { build: dualShower, yaw: 12, pitch: 5 },
  staircase: { build: spanishStaircase, yaw: 19, pitch: 12 },
  thermal: { build: thermalForensics, yaw: 24, pitch: 32 },
  condo: { build: smallCondoBath, yaw: 18, pitch: 22 },
  microcementStack: { build: microcementLayers, yaw: -22, pitch: 16 },
  deck: { build: deckBench, yaw: 19, pitch: 29 },
};

const box = (x, y, z, w, h, d, color, pitch = 0, roll = 0) =>
  ({ geo: new THREE.BoxGeometry(w, h, d), matrix: T(x, y, z, 0, pitch, roll), color });
const cone = (x, y, z, r, h, s, color) =>
  ({ geo: new THREE.ConeGeometry(r, h, s), matrix: T(x, y, z), color });
const cyl = (x, y, z, rt, rb, h, s, color) =>
  ({ geo: new THREE.CylinderGeometry(rt, rb, h, s), matrix: T(x, y, z), color });
function painted(parts, name) {
  const mesh = new THREE.Mesh(mergeParts(parts), wash(0xffffff, {
    vertexColors: true, partId: true, scale: 1.25, mottle: .9, gran: .6,
  }));
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = name;
  return mesh;
}

function cedarDeck() {
  const cedar = [0xce9266, 0xe0ae7d, 0xbd7d50, 0xd69e6d];
  const boards = [];
  for (let i = 0; i < 10; i++) boards.push(box(0, .18, -.81 + .18 * i, 2.8, .07, .17, cedar[i % 4]));
  for (const x of [-1.26, -.42, .42, 1.26]) boards.push(box(x, .075, 0, .11, .15, 1.78, 0x965b3e));
  for (const x of [-1, 1]) {
    boards.push(box(x, .71, -.7, .105, 1, .105, 0x8e543a), box(x, .44, -.27, .105, .45, .105, 0x935e45),
      box(x, .6, -.46, .11, .09, .6, 0xb37d51));
  }
  for (let i = 0; i < 3; i++) {
    boards.push(box(0, .68, -.58 + .17 * i, 2.42, .07, .16, cedar[i]),
      box(0, .81 + .17 * i, -.63, 2.42, .15, .065, cedar[3 - i]));
  }
  return painted(boards, 'Cedar boards and slatted bench');
}

function tileSample() {
  const layers = [
    box(0, .12, 0, 2.4, .24, 1.8, 0xb68051),
    box(-.08, .30, -.06, 2.24, .12, 1.68, 0xb7aca0),
    box(-.16, .392, -.12, 2.08, .065, 1.56, 0xee8b45),
    box(-.24, .47, -.18, 1.92, .09, 1.44, 0xe7e0cb),
  ];
  const colors = [0x578b86, 0x8eb9af, 0x387370, 0xb3cabe, 0x6e9e9b];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    if (i + j > 5) continue;
    layers.push(box(-1.01 + .38 * i, .56, -.72 + .36 * j, .36, .09, .34, colors[(i + j * 3) % 5]));
  }
  const sample = painted(layers, 'Tile, mortar, waterproofing and substrate');
  const tool = trowel();
  watercolorize(tool);
  tool.position.set(.32, .57, .33);
  tool.scale.setScalar(2.35);
  tool.rotation.set(-Math.PI / 2, 0, .55);
  sample.add(tool);
  return sample;
}

// Only shower-kit's original washes are cached. A replacement wash (finishCompare),
// decals and the material of a leak trace all belong to this banner.
const sharedWashes = new WeakSet();
function alcove(options = {}) {
  const shower = makeShower({ preset: 'alcoveGlass', cut: { valve: 'low' }, ...options });
  shower.traverse(o => { if (o.material?.userData.npr) sharedWashes.add(o.material); });
  const { W, D } = shower.userData.kit;
  shower.position.set(-W / 2, .085, -D / 2);
  return shower;
}

function leakTrace(shower) {
  const path = pipe([[1.19, 1.47, .035], [1.25, 1.04, .04], [1.12, .71, .04],
    [1.18, .06, .04], [1.30, .05, .38], [1.34, .05, .71]], .025, wash(0x027890, { ink: 1 }));
  path.name = 'Water entering behind the finish';
  shower.add(path);
  return path;
}

function laptop() {
  const parts = [
    box(0, .05, 0, 1.92, .1, 1.15, 0x496064),
    box(0, .69, -.53, 1.92, 1.32, .1, 0x24484d),
    box(0, .70, -.47, 1.76, 1.14, .04, 0xe1efea),
    box(0, .105, .32, .63, .01, .34, 0xb4ceca),
  ];
  for (let i = 0; i < 4; i++) {
    parts.push(box(0, .115, -.34 + i * .115, 1.65, .03, .08, 0xa9b7b9),
      box(-.56 + .16 * i, .72, -.42, .075, .24 + i * .14, .055, i === 3 ? 0xd4a853 : 0x037887));
  }
  for (let i = 0; i < 5; i++) parts.push(box(.46, .42 + .14 * i, -.42, .55 - (i % 2) * .19, .06, .05, 0x628c89));
  return painted(parts, 'Project planning laptop');
}

function popUp(subject) {
  const parts = [];
  for (const sign of [-1, 1]) {
    const roll = sign * .085;
    parts.push(box(sign * .93, .12, 0, 1.86, .10, 2.20, 0x025965, 0, roll));
    for (let i = 0; i < 4; i++) parts.push(box(sign * .9, .19 + i * .04, 0, 1.79, .04, 2.08,
      i === 3 ? 0xfff7df : i % 2 ? 0xe1cca7 : 0xf1e4c8, 0, roll));
    for (let i = 0; i < 4; i++) parts.push(box(sign * 1.42, .38, -.2 + .18 * i, .45 + (i % 2) * .14, .012, .036, 0x9bad9e, 0, roll));
  }
  parts.push(box(-.45, .32, .92, .21, .025, .72, 0xd4a853, 0, -.085));
  const book = painted(parts, 'Open project notebook');
  const pop = new THREE.Group();
  pop.position.y = .36;
  book.add(pop);
  if (subject === 'repairs') pop.add(cedarDeck());
  else if (subject === 'tile') pop.add(tileSample());
  else if (subject === 'contractor') pop.add(laptop());
  else {
    const shower = alcove({ finish: subject === 'microcement' ? 'microcement' : 'subway' });
    if (subject === 'leaks') { shower.userData.kit.setPeel(1, { snap: true }); leakTrace(shower); }
    pop.add(shower);
    pop.scale.setScalar(.84);
  }
  return book;
}

function pills(controls, variants, initial, select) {
  const buttons = [];
  function choose(key) {
    select(key);
    for (const btn of buttons) btn.setAttribute('aria-pressed', String(btn.dataset.drVariant === key));
  }
  for (const [key, label] of Object.entries(variants)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.drVariant = key;
    button.textContent = label;
    button.addEventListener('click', () => choose(key));
    buttons.push(button);
    controls.append(button);
  }
  choose(initial);
}

function glassShowcase(stage, group, controls) {
  const shower = alcove({ preset: 'walkIn', enclosure: 'glass', threshold: 'curbless', head: 'rain', grabBar: false });
  group.add(shower);
  const kit = bindShower(stage, shower);
  let peeled = false;
  pills(controls, { glass: 'Frameless Glass', pony: 'Pony Wall + Glass', layers: 'Waterproof Layers' }, 'glass', key => {
    const snap = !motionOK();
    if (key !== 'layers' && key !== kit.enclosure) kit.setEnclosure(key, { snap });
    if (peeled !== (key === 'layers')) {
      peeled = key === 'layers';
      kit.setPeel(peeled ? 1 : 0, { snap });
    }
    stage.shadowsDirty();
  });
}

function lightingShowcase(stage, group, controls) {
  const shower = alcove({ preset: 'walkIn', threshold: 'curbless', finish: 'microcement', head: 'rain' });
  shower.position.x -= .7;
  group.add(shower);
  const vanity = new THREE.Group();
  vanity.position.set(.895, .085, shower.position.z);
  const mirror = roundMirror(.35), towel = towelHook();
  mirror.position.y = 1.55;
  towel.position.set(.48, .77, .51);
  towel.scale.setScalar(.7);
  vanity.add(newVanity(1.28), mirror, towel);
  const halos = [];
  for (const x of [-.52, .52]) {
    const lamp = sconce();
    lamp.position.set(x, 1.55, 0);
    vanity.add(lamp);
    const halo = glowDecal(0xffc15c, .46);
    halo.position.set(x, 1.57, .15);
    halos.push(halo);
  }
  watercolorize(vanity, bathPick(MAT));
  const taskLight = glowDecal(0xfffbe4, .62);
  taskLight.position.set(0, 1.6, .055);
  vanity.add(...halos, taskLight, painted([
    box(0, 1.07, -.055, 1.4, 2.26, .11, 0xddd8c8),
    box(0, -.04, .46, 1.4, .08, .92, 0xc7b293),
  ], 'Plaster wall and vanity floor'));
  group.add(vanity);

  const neutral = [U.uSkyTint, U.uGroundTint, U.uGlazeS].map(u => u.value.toArray());
  const tint = ([sky, ground, shadow]) => {
    U.uSkyTint.value.fromArray(sky);
    U.uGroundTint.value.fromArray(ground);
    U.uGlazeS.value.fromArray(shadow);
  };
  stage.onDispose(() => tint(neutral));
  const moods = {
    day: { dir: [-.45, .85, .55], colors: neutral },
    warm: { dir: [.85, .28, .52], colors: [[1, .85, .69], [1, .77, .58], [.67, .56, .53]] },
    bright: { dir: [.08, .42, 1], colors: [[1.06, 1.06, 1.04], [1, 1.02, 1.04], [.87, .91, .94]] },
  };
  pills(controls, { day: 'Daylight', warm: 'Warm Sconces', bright: 'Bright Vanity' }, 'day', key => {
    if (stage.disposed) return;
    tint(moods[key].colors);
    for (const halo of halos) halo.visible = key === 'warm';
    taskLight.visible = key === 'bright';
    stage.setSun({ dir: moods[key].dir, radius: 3.6, center: [0, 1, 0] });
  });
}

function comparison(stage, group, controls, frame) {
  const before = alcove({ preset: 'tub', era: 'old', grabBar: false, niche: false });
  const after = alcove({ finish: 'microcement', threshold: 'curbless', head: 'rain', handShower: true });
  const towel = towelHook();
  watercolorize(towel);
  towel.position.set(1.18, 1.62, .02);
  after.add(towel);
  group.add(before, after);
  return splitReveal(stage, controls, frame, after, before, {
    startLabel: 'Before', endLabel: 'After', label: 'Before and After walk-in shower comparison', unit: 'after',
  });
}

function finishCompare(stage, group, controls, frame) {
  // Build the layered meshes up front so setPeel preserves the scissor callbacks on each mesh.
  const options = { preset: 'walkIn', threshold: 'curbless', head: 'rain', drain: 'linear', grabBar: false, layers: true };
  const micro = alcove({ ...options, finish: 'microcement' });
  const tile = alcove({ ...options, finish: 'subway' });
  // Give the 3 x 12 joints enough ink to read at banner scale. Leave the kit's shared wash alone.
  const subway = wash(0xf3efe6, {
    scale: .65, mottle: .4, gran: .5,
    hatch: { axis: [1, 0, 0], axis2: [0, 4, 0], perUnit: 1 / .305, alpha: .44, width: 1, wobble: .02 },
  });
  for (const wall of tile.userData.kit.parts.walls.children) wall.material = subway;
  group.add(micro, tile);
  const kits = [micro, tile].map(room => bindShower(stage, room));
  const row = document.createElement('div');
  row.className = 'dr-finish-range';
  const layers = document.createElement('button');
  layers.type = 'button';
  layers.dataset.drVariant = 'layers';
  layers.textContent = 'Waterproof Layers';
  layers.setAttribute('aria-pressed', 'false');
  layers.addEventListener('click', () => {
    const on = layers.getAttribute('aria-pressed') !== 'true';
    layers.setAttribute('aria-pressed', String(on));
    // Keep the two halves aligned even when the slider brings a hidden half back into view.
    for (const kit of kits) kit.setPeel(on ? 1 : 0, { snap: !motionOK() });
  });
  controls.append(row, layers);
  return splitReveal(stage, row, frame, micro, tile, {
    startLabel: 'Microcement', endLabel: 'Subway Tile',
    label: 'Compare microcement on the left with subway tile on the right', unit: 'microcement',
  });
}

// Both rooms use the same camera, depth buffer and watercolor pass. Clip each draw,
// including transparent glass and low-tier outlines, without modifying shared kit materials.
function splitReveal(stage, controls, frame, leftRoom, rightRoom, { startLabel, endLabel, label, unit }) {
  let split = .5;
  for (const room of [leftRoom, rightRoom]) {
    room.traverse(m => {
      if (!m.isMesh) return;
      m.onBeforeRender = renderer => {
        const width = renderer.domElement.width, ratio = renderer.getPixelRatio();
        const edge = Math.round(width * split);
        const left = room === leftRoom ? 0 : edge, right = room === leftRoom ? edge : width;
        renderer.setScissor(left / ratio, 0, (right - left) / ratio, stage.height);
        renderer.setScissorTest(true);
      };
      m.onAfterRender = renderer => renderer.setScissorTest(false);
    });
  }
  const range = document.createElement('input');
  range.type = 'range';
  range.min = '0';
  range.max = '100';
  range.value = '50';
  range.dataset.drReveal = '';
  range.setAttribute('aria-label', label);
  controls.append(startLabel, range, endLabel);
  const update = () => {
    const value = range.valueAsNumber;
    // Keep the wipe over the model, even on a wide canvas with large painted margins.
    const span = Math.min(1, stage.height / stage.width * .95);
    split = .5 + (value / 100 - .5) * span;
    rightRoom.visible = value < 100;
    leftRoom.visible = value > 0;
    if (!rightRoom.visible || !leftRoom.visible) split = value / 100;
    frame.toggleAttribute('data-split', rightRoom.visible && leftRoom.visible);
    frame.style.setProperty('--dr-split', (split * 100) + '%');
    range.setAttribute('aria-valuetext', value + '% ' + unit);
    stage.invalidate();
  };
  range.addEventListener('input', update);
  update();
  return update;
}

function kitchenDiorama(stage, group, controls) {
  const sage = 0x6f9486, quartz = 0xebe5d9, brass = 0xc99749, iron = 0x364447;
  // Shaker doors, recessed plinth and a small overhang on each run.
  function cabinets(width, depth, count) {
    const parts = [
      box(0, .05, 0, width - .08, .1, depth - .1, 0x405e56),
      box(0, .49, 0, width, .78, depth, 0x496e65),
      box(0, .91, 0, width + .04, .06, depth + .08, quartz),
    ];
    const w = width / count, z = depth / 2;
    for (let i = 0; i < count; i++) {
      const x = (i + .5) * w - width / 2;
      parts.push(box(x, .49, z + .014, w - .015, .76, .03, sage),
        box(x, .49, z + .031, w - .12, .63, .01, 0x638779),
        box(x, .79, z + .055, .15, .025, .035, brass));
    }
    return painted(parts, 'Sage joinery and quartz');
  }
  const back = cabinets(3.3, .6, 6), side = cabinets(1.72, .6, 3), island = cabinets(1.78, .82, 4);
  back.position.z = -.89;
  side.rotation.y = Math.PI / 2;
  side.position.set(-1.35, 0, .31);
  island.position.set(.43, 0, .8);
  group.add(back, side, island);
  const fittings = [
    box(0, 1.15, -1.265, 3.32, 2.3, .1, 0xf4eadd),
    box(-1.72, 1.15, 0, .1, 2.3, 2.43, 0xe8decb),
    box(.43, .949, .82, .71, .018, .46, 0xbac9c6),
    box(.43, .96, .82, .63, .01, .39, 0x536d70),
    cyl(.43, 1, .54, .032, .046, .12, 12, brass),
    box(.83, .95, -.86, .81, .02, .48, iron),
    box(.83, 1.79, -.98, .94, .095, .5, iron),
    box(.83, 1.76, -.725, .94, .028, .018, brass),
    box(.83, 2.05, -1.07, .44, .5, .28, 0x536363),
    box(-.49, 1.77, -1.07, 1.44, .055, .29, 0xbb8757),
    box(-.47, 1.22, -1.09, .35, .56, .045, 0xc39966, 0, .1),
    box(-.5, 1.51, -1.09, .08, .2, .04, 0xc39966, 0, .1),
  ];
  for (const x of [.62, 1.04]) for (const z of [-.97, -.75]) {
    fittings.push(cyl(x, .967, z, .09, .09, .016, 20, 0x839698));
  }
  for (let i = 0; i < 3; i++) fittings.push(cyl(-.62 + .21 * i, 1.91, -1.06, .078, .076, .22, 16, i === 1 ? sage : quartz));
  const herbs = plant();
  watercolorize(herbs);
  herbs.position.set(-1.34, .94, .76);
  const faucet = pipe([[.43, .97, .54], [.43, 1.27, .54], [.43, 1.35, .61], [.43, 1.35, .74],
    [.43, 1.27, .81], [.43, 1.2, .81]], .023, wash(brass), 32);
  group.add(painted(fittings, 'Range, hood and open shelving'), faucet, herbs);

  // A running bond with cut end tiles. Step back the right edge to expose the trowel ridges,
  // membrane and backer below without moving the cabinets or the remaining tiles.
  const tileColors = [0xfffbec, 0xf0ede3, 0xe7eee9, 0xf4f6ed, 0xe1e7df];
  function backsplash(width, cut) {
    const parts = [box(0, 1.34, 0, width, .8, .022, 0xa29986)];
    const stop = cut ? .24 : width / 2;
    const span = width / 2 + stop;
    parts.push(box(cut ? -.08 : 0, 1.34, .018, width - (cut ? .16 : 0), .8, .014, 0xdb8347),
      box((stop - width / 2) / 2, 1.34, .034, span, .8, .018, 0xb6afa0));
    if (cut) for (let x = -.56; x < stop; x += .044) {
      parts.push(box(x, 1.34, .048, .019, .79, .012, 0xd6cebb));
    }
    for (let row = 0; row < 6; row++) {
      const edge = cut ? -.44 + .13 * (row % 2) : stop;
      let x = -width / 2;
      for (let col = 0; x < edge - .01; col++) {
        const w = Math.min(edge - x, col === 0 && row % 2 ? .13 : .26);
        parts.push(box(x + w / 2, .94 + (row + .5) * .8 / 6, .066, w - .007, .126, .023,
          tileColors[(col * 3 + row) % tileColors.length]));
        x += w;
      }
    }
    return painted(parts, cut ? 'Tile, combed mortar, membrane and backer' : 'Hand-set subway tile');
  }
  const full = backsplash(3.3, false), cut = backsplash(3.3, true), corner = backsplash(2.32, false);
  full.position.z = cut.position.z = -1.203;
  corner.rotation.y = Math.PI / 2;
  corner.position.set(-1.658, 0, .04);
  group.add(full, cut, corner);
  pills(controls, { finish: 'Finished Backsplash', layers: 'Tile & Substrate' }, 'finish', key => {
    full.visible = key === 'finish';
    cut.visible = !full.visible;
    stage.shadowsDirty();
  });
}

function miniatureLola() {
  const body = 0x41494e, teal = 0x0398a5;
  const parts = [
    box(0, .099, 0, .166, .109, .36, body),
    box(0, .177, -.055, .166, .097, .25, body),
    box(0, .169, .093, .156, .077, .084, 0x9cbfc6),
    box(0, .211, .079, .166, .021, .09, body),
    box(0, .116, 0, .17, .035, .362, teal),
    box(0, .228, -.063, .168, .006, .06, teal),
    box(0, .068, .181, .16, .03, .012, 0x253437),
  ];
  for (const sign of [-1, 1]) {
    parts.push(box(sign * .055, .091, .182, .04, .022, .012, 0xffeac5));
    for (const z of [-.112, .114]) {
      parts.push({ geo: new THREE.CylinderGeometry(.045, .045, .032, 16), matrix: T(sign * .08, .045, z, 0, 0, Math.PI / 2), color: 0x212931 },
        { geo: new THREE.CylinderGeometry(.022, .022, .006, 12), matrix: T(sign * .098, .045, z, 0, 0, Math.PI / 2), color: 0xb3bbb5 });
    }
  }
  return painted(parts, 'Lola the DuetRight van');
}

function seattleMap(stage, group, controls, initialArea) {
  const MW = 2.6, MH = 3.9;
  const toMap = (px, py) => new THREE.Vector3((px / 1100 - 0.5) * MW, 0.056, (py / 1650 - 0.5) * MH);
  const AREAS = {
    'west-seattle': [395, 1095],
    ballard: [380, 260],
    'queen-anne': [475, 520],
    'capitol-hill': [735, 625],
  };

  const slab = painted([box(0, 0.025, 0, MW, 0.05, MH, 0xf1e6cf)], 'Seattle service area map board');
  const mapTex = loadTex(new URL('../assets/img/wc-map-wseattle.jpg?v=a046c618', import.meta.url).href, () => stage.invalidate());
  stage.onDispose(() => mapTex.dispose());
  const mapTop = decal(mapTex, MW, MH, { alpha: false, ink: 1, id: 7, mottle: 0.25, gran: 0.35 });
  mapTop.rotation.x = -Math.PI / 2;
  mapTop.position.y = 0.055;
  group.add(slab, mapTop);

  // Evergreen watercolor fir clusters on West Seattle, Discovery Park, Volunteer Park & Green Lake
  const treePts = [[305, 1185], [440, 1235], [220, 1120], [185, 325], [245, 370], [760, 505], [790, 560], [640, 220], [585, 260]];
  const treeParts = [];
  treePts.forEach(([px, py], i) => {
    const p = toMap(px, py), s = 0.85 + (i % 3) * 0.14;
    treeParts.push(
      cyl(p.x, p.y + 0.035 * s, p.z, 0.012 * s, 0.016 * s, 0.07 * s, 7, 0x7a5c44),
      cone(p.x, p.y + 0.11 * s, p.z, 0.062 * s, 0.13 * s, 7, 0x527462),
      cone(p.x, p.y + 0.175 * s, p.z, 0.045 * s, 0.10 * s, 7, 0x628672)
    );
  });
  group.add(painted(treeParts, 'Seattle evergreen clusters'));

  // West Seattle home base disc + arched route tubes to north neighborhoods
  const wsPos = toMap(...AREAS['west-seattle']);
  const homeDisc = painted([cyl(wsPos.x, 0.065, wsPos.z, 0.085, 0.09, 0.02, 24, 0x037887)], 'West Seattle home base');
  group.add(homeDisc);

  const routeMat = wash(0x037887, { ink: 1 });
  const routes = {};
  for (const [key, coords] of Object.entries(AREAS)) {
    if (key === 'west-seattle') continue;
    const dst = toMap(...coords);
    const mid = wsPos.clone().lerp(dst, 0.5);
    mid.y = 0.24;
    const arc = pipe([
      [wsPos.x, 0.07, wsPos.z],
      [mid.x, mid.y, mid.z],
      [dst.x, 0.07, dst.z],
    ], 0.018, routeMat, 48);
    arc.name = 'Route to ' + key;
    group.add(arc);
    routes[key] = arc;
  }

  // Gold neighborhood pin + teal ring indicator
  const pin = new THREE.Group();
  pin.name = 'Neighborhood pin';
  const coneMesh = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.32, 24), wash(0xd4a853, { mottle: 0.4, gran: 0.3 }));
  coneMesh.rotation.x = Math.PI;
  coneMesh.position.y = 0.20;
  coneMesh.castShadow = true;
  const sphereHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), wash(0xd4a853, { mottle: 0.35 }));
  sphereHead.position.y = 0.36;
  sphereHead.castShadow = true;
  const gleam = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), wash(0xfffdfa, { mottle: 0.2 }));
  gleam.position.set(0, 0.39, 0.085);
  pin.add(coneMesh, sphereHead, gleam);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.14, 0.18, 32),
    wash(0x037887, { ink: 0.9, pool: 0.1, gaps: 0 })
  );
  ring.rotation.x = -Math.PI / 2;
  group.add(pin, ring);

  const lola = miniatureLola();
  lola.scale.setScalar(1.22);
  group.add(lola);
  let path = null, progress = 1;
  const heading = new THREE.Vector3();
  function placeVan() {
    if (!path) {
      lola.position.copy(wsPos);
      lola.position.x += .46;
      lola.rotation.set(0, 1.18, 0);
      return;
    }
    const t = .04 + .65 * THREE.MathUtils.smoothstep(progress, 0, 1);
    path.getPointAt(t, lola.position);
    lola.position.y += .018;
    path.getTangentAt(t, heading);
    lola.lookAt(heading.add(lola.position));
  }
  stage.onFrame(dt => {
    if (!path || progress >= 1) return false;
    progress = motionOK() ? Math.min(1, progress + dt / .95) : 1;
    placeVan();
    stage.shadowsDirty();
    return progress < 1;
  });
  const startKey = Object.hasOwn(AREAS, initialArea) ? initialArea : 'west-seattle';
  pills(controls, {
    'west-seattle': 'West Seattle',
    ballard: 'Ballard',
    'queen-anne': 'Queen Anne',
    'capitol-hill': 'Capitol Hill',
  }, startKey, key => {
    const p = toMap(...AREAS[key]);
    pin.position.set(p.x, 0.056, p.z);
    ring.position.set(p.x, 0.06, p.z);
    for (const [k, r] of Object.entries(routes)) r.visible = k === key;
    path = routes[key]?.geometry.parameters.path;
    progress = path && motionOK() ? 0 : 1;
    placeVan();
    stage.shadowsDirty();
  });
}

async function founderPortrait(stage, group, controls, initialWho) {
  const { makeMini, makeDog, addMinis } = await import('./minis.js?v=754e810c');
  if (stage.disposed) return;
  const plinth = painted([
    box(0, 0.05, 0, 2.2, 0.10, 1.35, 0xcab89c),
    box(0, 0.13, 0, 2.02, 0.06, 1.18, 0xb88456),
  ], 'Studio plinth');
  group.add(plinth);

  const primaryWho = initialWho === 'stan' ? 'stan' : 'angelo';
  const partnerWho = primaryWho === 'stan' ? 'angelo' : 'stan';
  const planPose = primaryWho === 'stan' ? 'hold-tablet' : 'hold-folder';
  const partnerPlanPose = partnerWho === 'stan' ? 'hold-tablet' : 'hold-folder';

  const primary = makeMini(primaryWho, { pose: 'wave', tall: true, height: 1.05 });
  primary.position.set(-0.08, 0.16, 0.08);
  primary.rotation.y = 0.16;

  const partner = makeMini(partnerWho, { pose: partnerPlanPose, tall: true, height: 1.05 });
  partner.position.set(0.56, 0.16, -0.06);
  partner.rotation.y = -0.22;

  const chopper = makeDog('chopper', { pose: 'sit', scale: 0.92 });
  chopper.position.set(-0.58, 0.16, 0.18);
  chopper.rotation.y = 0.35;

  const dante = makeDog('dante', { pose: 'sit', scale: 0.92 });
  dante.position.set(0.92, 0.16, 0.16);
  dante.rotation.y = -0.35;

  group.add(primary, partner, chopper, dante);
  const crewCtrl = addMinis(stage, [primary, partner, chopper, dante], { seconds: 4 });

  pills(controls, { wave: 'Say Hello', plans: 'Project Plans', crew: 'Meet the Crew' }, 'wave', key => {
    const showCrew = key === 'crew';
    partner.visible = showCrew;
    dante.visible = showCrew;
    chopper.visible = true;
    primary.userData.mini.setPose(key === 'plans' ? planPose : 'wave', { t: 0 });
    partner.userData.mini.setPose(partnerPlanPose, { t: 0 });
    crewCtrl.wake(4);
    stage.shadowsDirty();
    stage.invalidate();
  });
}

function accessibleShower(stage, group, controls) {
  const models = {
    subway: alcove({ threshold: 'curbless', grabBar: true, handShower: true }),
    microcement: alcove({ finish: 'microcement', threshold: 'curbless', grabBar: true, handShower: true }),
  };
  for (const shower of Object.values(models)) { group.add(shower); bindShower(stage, shower); }
  let active = 'subway';
  pills(controls, { subway: 'Curbless + Grab Bar', microcement: 'Microcement', layers: 'Waterproof Layers' }, 'subway', key => {
    if (key !== 'layers') active = key;
    for (const [name, shower] of Object.entries(models)) shower.visible = name === active;
    const kit = models[active].userData.kit;
    if (key === 'layers' || kit.parts.layers) kit.setPeel(key === 'layers' ? 1 : 0, { snap: !motionOK() });
    stage.shadowsDirty();
  });
}

function craftCare(stage, group, controls) {
  const models = {
    craft: alcove({ finish: 'microcement', threshold: 'curbless', head: 'rain', handShower: true }),
    tile: alcove({ threshold: 'curbless', head: 'rain', handShower: true }),
  };
  for (const shower of Object.values(models)) { group.add(shower); bindShower(stage, shower); }
  const plaque = painted([
    box(1.38, 0.24, 0.42, 0.26, 0.30, 0.04, 0xd4a853, 0, -0.08),
    box(1.38, 0.24, 0.445, 0.20, 0.24, 0.015, 0x025965, 0, -0.08),
  ], 'Workmanship craft plaque');
  group.add(plaque);
  let active = 'craft';
  pills(controls, { craft: 'Finished Craft', membrane: 'Waterproof Membrane', tile: 'Subway Tile' }, 'craft', key => {
    if (key === 'craft' || key === 'tile') active = key;
    for (const [name, shower] of Object.entries(models)) shower.visible = name === active;
    const kit = models[active].userData.kit;
    kit.setPeel(key === 'membrane' ? 1 : 0, { snap: !motionOK() });
    if (kit.setBuild) kit.setBuild(key === 'membrane' ? 'membrane' : 'finish');
    stage.shadowsDirty();
  });
}

async function buildSubject(stage, group, controls, frame, meta) {
  const { topic, subject, area, who, finish } = meta;
  if (Object.hasOwn(projects, subject)) return projects[subject].build(stage, group, controls, pills);
  if (subject === 'kitchen') return kitchenDiorama(stage, group, controls);
  if (subject === 'glass') return glassShowcase(stage, group, controls);
  if (subject === 'lighting') return lightingShowcase(stage, group, controls);
  if (subject === 'compare') return finishCompare(stage, group, controls, frame);
  if (topic === 'blog') {
    const book = popUp(subject);
    group.add(book);
    return;
  }
  if (subject === 'transformations') return comparison(stage, group, controls, frame);
  if (subject === 'map') return seattleMap(stage, group, controls, area);
  if (subject === 'founder') return founderPortrait(stage, group, controls, who);
  if (subject === 'accessible') return accessibleShower(stage, group, controls);
  if (subject === 'care') return craftCare(stage, group, controls);
  if (subject === 'tile' || subject === 'repairs') {
    const deck = cedarDeck(), tile = tileSample();
    group.add(deck, tile);
    pills(controls, { repairs: 'Cedar Deck', tile: 'Tile Sample' }, subject, key => {
      deck.visible = key === 'repairs';
      tile.visible = !deck.visible;
      stage.shadowsDirty();
    });
  } else if (subject === 'leaks') {
    const shower = alcove({ cut: 'front' }), trace = leakTrace(shower);
    const kit = bindShower(stage, shower);
    group.add(shower);
    pills(controls, { leak: 'Inspect Leak Path', sealed: 'Sealed Membrane' }, 'leak', key => {
      trace.visible = key === 'leak';
      kit.setPeel(trace.visible ? 1 : 0, { snap: true });
      kit.setBuild(trace.visible ? 'finish' : 'membrane');
    });
  } else {
    // The kit selects finish at construction. Keep one model per finish and peel the active one.
    const models = { subway: alcove(), microcement: alcove({ finish: 'microcement' }) };
    for (const shower of Object.values(models)) { group.add(shower); bindShower(stage, shower); }
    let active = subject === 'microcement' ? 'microcement' : 'subway';
    pills(controls, { subway: 'Subway Tile', microcement: 'Microcement', layers: 'Waterproof Layers' }, active, key => {
      if (key !== 'layers') active = key;
      for (const [name, shower] of Object.entries(models)) shower.visible = name === active;
      const kit = models[active].userData.kit;
      if (key === 'layers' || kit.parts.layers) kit.setPeel(key === 'layers' ? 1 : 0, { snap: !motionOK() });
      stage.shadowsDirty();
    });
  }
}

function disposeModel(group) {
  const geos = new Set(), mats = new Set(), textures = new Set(), skeletons = new Set();
  group.traverse(o => {
    if (o.userData.kit) o.userData.kit.stage = null;
    if (o.isInstancedMesh) o.dispose();
    // minis caches prop geometry and washes. kit.rbox also reuses geometry across scenes.
    if (o.parent?.userData.mini?.parts.prop === o) return;
    if (o.geometry && !(o.geometry instanceof RoundedBoxGeometry)) geos.add(o.geometry);
    if (o.userData.spareGeo) geos.add(o.userData.spareGeo);
    if (o.skeleton) skeletons.add(o.skeleton);
    if (o.userData.nprHull || o.isSkinnedMesh || !o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || sharedWashes.has(m)) continue;
      mats.add(m);
      // NPR maps are uniforms. Never release the pipeline's shared noise / shadow targets.
      const map = m.uniforms?.uMap?.value ?? m.map;
      if (map?.isCanvasTexture) textures.add(map);
    }
  });
  for (const items of [skeletons, geos, mats, textures]) for (const item of items) item.dispose();
  group.clear();
}

export function mountAmbient(banner) {
  const frame = banner.querySelector('.dr3d-shell-stage');
  const controls = banner.querySelector('.dr3d-shell-ctrl');
  const canvas = frame.querySelector('canvas');
  const { drTopic: topic, drSubject: subject, drArea: area, drWho: who, drFinish: finish } = banner.dataset;
  return bootNpr(canvas, async () => {
    const stage = new NprStage(canvas, {
      fov: 28, near: .22, far: 500, sun: { radius: 3.6, center: [0, 1, 0] },
      shadows: subject !== 'transformations' && subject !== 'compare', dprCaps: { high: 2, mid: 1.5, low: 1 },
    });
    stage.look.deckle.set(9, 9, 9, 9);
    const group = new THREE.Group();
    stage.scene.add(group);
    const leave = e => { if (!e.persisted) stage.dispose(); };
    window.addEventListener('pagehide', leave);
    // Register before the async build so a failed scene also releases its partial work.
    stage.onDispose(() => {
      window.removeEventListener('pagehide', leave);
      stage.scene.remove(group);
      disposeModel(group);
      controls.replaceChildren();
      controls.hidden = true;
      frame.classList.remove('is-live');
      frame.removeAttribute('data-split');
      if (window.__dr?.stage === stage) {
        for (const key of ['stage', 'rig', 'world', 'ready']) delete window.__dr[key];
      }
    });
    const refresh = await buildSubject(stage, group, controls, frame, { topic, subject, area, who, finish });
    if (stage.disposed) return stage;
    seedWash(group);
    const project = Object.hasOwn(projects, subject) ? projects[subject] : null;
    const kitchen = subject === 'kitchen', book = topic === 'blog' && !kitchen && !project, samples = subject === 'repairs' || subject === 'tile';
    const isMap = subject === 'map', isFounder = subject === 'founder';
    const bounds = new THREE.Box3().setFromObject(group);
    const yaw = book ? -12 : samples || kitchen ? 21 : isMap ? 12 : isFounder ? -8 : 13;
    const pitch = book ? 25 : samples ? 30 : kitchen ? 19 : isMap ? 44 : isFounder ? 10 : 11;
    const rig = new CameraRig(stage, { yaw: project?.yaw ?? yaw, pitch: project?.pitch ?? pitch });
    const footprint = project ? { rx: (bounds.max.x - bounds.min.x) / 2, rz: (bounds.max.z - bounds.min.z) / 2 }
      : { rx: book || kitchen ? 2 : isMap ? 2.1 : 1.45, rz: isMap ? 2.2 : kitchen ? 1.6 : 1.15 };
    const world = pnwWorld(stage, {
      footprint, plants: false, tufts: false, firs: false,
    });
    function frameModel(view, snap) {
      const rect = { x0: 0, y0: 0, x1: stage.width, y1: stage.height };
      const pose = rig.fitPose(bounds, rect, { fill: .88, ...view });
      rig.set(pose, snap);
      world.fit(rig.restCamera(pose), { pivot: new THREE.Vector3() });
      refresh?.();
    }
    stage.onResize = () => frameModel({}, true);
    stage.onResize();
    if (book) {
      const views = { front: { yaw: -12, pitch: 25 }, above: { yaw: 15, pitch: 46 } };
      pills(controls, { front: 'Front View', above: 'From Above' }, 'front', key => {
        frameModel(views[key], !motionOK());
      });
    }
    lookAround(rig, canvas, { drag: true, touchDrag: true, maxYaw: 19 });
    world.ready.then(() => {
      if (stage.disposed) return;
      frame.classList.add('is-live');
      controls.hidden = !controls.children.length;
    });
    Object.assign(window.__dr ||= {}, { stage, rig, world, ready: world.ready });
    return stage;
  });
}
