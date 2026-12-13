// Architectural studies for the service, project and notebook banners. Metres, +y up,
// +z toward the street / viewer. All maps are painted here and owned by the scene.
import { THREE, canvasTex, motionOK } from './kit.js?v=5ce0975c';
import { wash, surface, glass, glowDecal, decal, hexV3, setWash } from './npr.js?v=3e922e6c';
import { mergeParts, T } from './world.js?v=5619d29e';

const PI = Math.PI, HALF = PI / 2, INCH = .0254;
const BRASS = 0xd4a451, GOLD = 0xf0cb84, DARK = 0x354245, TEAL = 0x037887, IVORY = 0xf6f0de;
const wood = [0xc28355, 0xd49b68, 0xb8784c, 0xe3ad76];

function put(parent, obj, x = 0, y = 0, z = 0) {
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
function layer(parent, name) {
  const g = new THREE.Group();
  g.name = name;
  return put(parent, g);
}
function mesh(parent, name, geo, mat, ...pos) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = m.receiveShadow = !mat.transparent;
  return put(parent, m, ...pos);
}
const box = (x, y, z, w, h, d, color, pitch = 0, roll = 0, yaw = 0) =>
  ({ geo: new THREE.BoxGeometry(w, h, d), matrix: T(x, y, z, yaw, pitch, roll), color });
const drum = (x, y, z, r, h, color, pitch = 0, bottom = r, sides = 24) =>
  ({ geo: new THREE.CylinderGeometry(r, bottom, h, sides), matrix: T(x, y, z, 0, pitch), color });
const tube = (points, radius, color, segments = 24) => ({
  geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
    points.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .12), segments, radius, 8), color,
});

// Merge by finish and by moving part. Source primitives are never shared with the kit.
function batch(parent, name, parts, preset, options = {}) {
  const geo = mergeParts(parts);
  for (const p of parts) p.geo.dispose();
  const opts = { vertexColors: true, partId: true, ...options };
  const mat = preset ? surface(preset, { color: 0xffffff, ...opts }) : wash(0xffffff, opts);
  return mesh(parent, name, geo, mat);
}
function pane(parent, x, y, z, width, height, yaw = 0) {
  const m = mesh(parent, 'Clear frameless glass', new THREE.PlaneGeometry(width, height),
    glass({ opacity: .17, sheen: .52, side: THREE.DoubleSide }), x, y, z);
  m.rotation.y = yaw;
  return m;
}
function caption() {
  const text = document.createElement('span');
  text.style.flexBasis = '100%';
  text.setAttribute('aria-live', 'polite');
  return text;
}

// A selection may return a short transition. Settle the last one before a second
// tap, and check the live motion preference on every frame. No idle animation.
function views(stage, controls, pills, labels, initial, select) {
  let current, move, elapsed;
  const canMove = () => motionOK() && stage.tier !== 'low';
  stage.onFrame(dt => {
    if (!move) return false;
    elapsed = canMove() ? Math.min(1, elapsed + dt / .46) : 1;
    move(THREE.MathUtils.smoothstep(elapsed, 0, 1));
    if (elapsed === 1) move = null;
    stage.shadowsDirty();
    return !!move;
  });
  pills(controls, labels, initial, key => {
    if (stage.disposed || current === key) return;
    move?.(1);
    move = select(key);
    elapsed = 0;
    if (move && (!current || !canMove())) { move(1); move = null; }
    else move?.(0);
    current = key;
    stage.shadowsDirty();
  });
}
const paintIn = obj => t => setWash(obj, .38 + .62 * t);

// Concentric spun rims, ceiling drop and nozzles. The brass arm and the flexible
// hose use different profiles so they stay legible at the small banner scale.
function rainHead(parts, x, y, z, drop) {
  parts.push(drum(x, y + drop, z, .062, .023, BRASS), drum(x, y + drop / 2, z, .019, drop, GOLD),
    drum(x, y + .035, z, .047, .057, BRASS, 0, .089), drum(x, y, z, .165, .036, GOLD, 0, .184, 40),
    drum(x, y - .024, z, .184, .014, 0xa06b32, 0, .18, 40), drum(x, y - .033, z, .16, .009, BRASS));
  for (let i = 0; i < 12; i++) {
    const a = i * PI / 6;
    parts.push(drum(x + .123 * Math.cos(a), y - .042, z + .123 * Math.sin(a), .009, .01, DARK, 0, .009, 6));
  }
}
function mixer(parts, x, y, z, sign) {
  parts.push(drum(x, y, z, .111, .026, 0xa06e35, HALF), drum(x, y, z + .019, .094, .019, GOLD, HALF),
    drum(x, y, z + .054, .05, .063, BRASS, HALF), box(x - sign * .028, y - .052, z + .093, .028, .15, .024, DARK, 0, -.49 * sign));
}
function linearDrain(parts, x, y, z, width) {
  parts.push(box(x, y, z, width, .013, .1, DARK), box(x, y + .007, z, width - .018, .008, .069, 0x9aada9));
  const slots = Math.floor(width / .075);
  for (let i = 0; i < slots; i++) {
    parts.push(box(x + width * ((i + .5) / slots - .5), y + .012, z, .023, .003, .05, DARK));
  }
}

export function dualShower(stage, group, controls, pills) {
  const room = layer(group, 'Dual walk-in wet room');
  const fittings = layer(room, 'Brushed brass and low-iron glass');
  const rough = layer(group, 'Independent hot, cold and mixed lines');
  const tile = layer(room, 'Celadon tile'), lime = layer(room, 'Continuous limestone microcement');
  const back = [], cedar = [], trim = [], plumbing = [], studs = [], ledges = [], membrane = [];
  const floor = .13, ceiling = 2.54;
  batch(group, 'Stone raft and entry', [box(0, .05, .03, 3.36, .1, 2.13, 0x988b78),
    box(0, .115, .91, 3.36, .03, .37, 0xded4be)], 'stone');

  // One continuous face keeps the trowelled finish free of seams at the niches.
  const front = new THREE.Shape();
  front.moveTo(-1.6, .1);
  front.lineTo(-1.6, ceiling); front.lineTo(1.6, ceiling); front.lineTo(1.6, .1); front.closePath();
  for (const sign of [-1, 1]) {
    const x = sign * .8, rail = sign * 1.32, valve = sign * 1.49;
    const cut = new THREE.Path();
    cut.moveTo(x - .36, 1.11); cut.lineTo(x + .36, 1.11);
    cut.lineTo(x + .36, 1.54); cut.lineTo(x - .36, 1.54); cut.closePath();
    front.holes.push(cut);
    back.push(box(sign * 1.625, .80, .015, .11, 1.4, 1.6),
      box(valve, .80, .64, .32, 1.4, .135));
    ledges.push(box(x, 1.325, -.915, .72, .43, .03, 0x335e61),
      box(x, 1.125, -.842, .735, .04, .18, IVORY), box(x, 1.51, -.8, .694, .036, .052, 0xffd580));
    put(fittings, glowDecal(0xffc55b, .31, .94), x, 1.465, -.89);
    for (let i = 0; i < 3; i++) {
      const px = x + sign * (.19 - i * .115), h = [.228, .17, .126][i];
      ledges.push(drum(px, 1.145 + h / 2, -.825, .043, h, [0xaf672d, IVORY, 0x67948b][i]),
        drum(px, 1.16 + h, -.825, .023, .034, GOLD));
    }
    rainHead(trim, x, 2.215, -.285, ceiling - 2.215);
    trim.push(drum(rail, 1.49, -.702, .016, .79, 0xad7b43),
      drum(rail, 1.88, -.738, .035, .09, GOLD, HALF), drum(rail, 1.105, -.738, .035, .09, BRASS, HALF),
      drum(rail, 1.655, -.636, .03, .37, GOLD, .19), drum(rail, 1.83, -.607, .074, .041, BRASS, HALF - .24),
      drum(rail, 1.825, -.587, .057, .014, IVORY, HALF - .24),
      tube([[rail,1.49,-.66],[rail,.86,-.56],[rail - sign * .12,.66,-.53],
        [rail - sign * .255,.76,-.61],[rail - sign * .225,1.035,-.77]], .014, 0x9c753e));
    mixer(trim, valve, 1.24, .724, sign);
    trim.push(box(sign * .582, .16, .802, .116, .078, .06, BRASS));
    // Return walls are cut down at the entry. Trace the two feeds up each side
    // to the valve, back to the wall, then along the ceiling to the rain head.
    for (const dir of [-1, 1]) {
      const px = valve + dir * .074;
      plumbing.push(drum(px, .61, .651, .025, .99, dir === -1 ? 0xc34430 : 0x2879b4),
        tube([[px,1.1,.651],[px,1.23,.651],[valve,1.24,.651]], .025, dir === -1 ? 0xc34430 : 0x2879b4, 12));
      studs.push(box(valve + dir * .135, .8, .63, .046, 1.4, .124, 0xcfab76));
    }
    plumbing.push(drum(valve, 1.24, .654, .1, .13, BRASS, HALF),
      tube([[valve,1.24,.63],[valve,1.24,-.733],[valve,2.45,-.733],
        [x,2.45,-.733],[x,2.45,-.285],[x,2.18,-.285]], .029, 0xb76c39),
      tube([[valve,1.07,-.733],[rail,1.07,-.733],[rail,1.62,-.733]], .021, BRASS, 12),
      drum(x, 2.16, -.285, .12, .045, GOLD));
    for (const xx of [.57,1.03,1.55]) studs.push(box(sign * xx, 1.32, -.889, .065, 2.44, .125, 0xe3bb85));
    membrane.push(box(sign * .41, 1.32, -.795, .82, 2.43, .05, 0xf0924d),
      box(sign * 1.17, .28, -.795, .70, .31, .05, 0xde703d));
  }
  back.push({ geo: new THREE.ExtrudeGeometry(front, { depth: .18, bevelEnabled: false }), matrix: T(0,0,-.96) });
  for (let i = 0; i < 8; i++) cedar.push(box(0, 2.581, -.92 + i * .12, 3.39, .082, .113, wood[i % 4]));
  batch(room, 'Cedar ceiling slats', cedar, 'oak');
  batch(fittings, 'Lit recessed shelves and stone sills', ledges, 'stone');
  batch(fittings, 'Twin rain heads, wands and entry mixers', trim, 'brass', { streak: [3, .35] });
  // Leave 650 mm clear on each side of the fixed screen, by the two controls.
  pane(fittings, 0, 1.116, .805, 1.36, 1.966);
  const drain = [];
  linearDrain(drain, 0, .131, -.686, 3.118);
  batch(group, 'Full-width linear trench drain', drain, 'chrome');
  const wall = batch(tile, 'Glazed vertical field tile', back, 'wallTile', { color: 0x98c5bc, ink: .65,
    border: 0, hatch: { axis: [1, 0, 1], axis2: [0, .4, 0], perUnit: 7, alpha: .51, width: 1, wobble: .018 } });
  mesh(lime, 'Trowelled wall finish', wall.geometry, surface('microcement', { color: 0xe4d2b6, border: 0 }));
  for (const [parent, finish] of [[tile,'floorTile'], [lime,'microcement']]) {
    mesh(parent, 'Sloped wet-room floor', new THREE.BoxGeometry(3.16, .034, 1.55),
      surface(finish, { color: 0xd8cbb5 }), 0, floor - .017, -.006).rotation.x = -.014;
  }
  batch(rough, 'Stud bays and entry framing', studs.concat(box(0, 2.53, -.89, 3.25, .085, .134, 0xd0a678)), 'lumber');
  batch(rough, 'Waterproof pan with turned-up membrane', membrane.concat(
    box(0, .115, -.005, 3.17, .03, 1.56, 0xe68a48), box(0, .18, -.776, 3.16, .09, .042, 0xbd542e)), 'membrane');
  const runs = batch(rough, 'Two independent supply circuits', plumbing, 'pex');
  views(stage, controls, pills, {
    finish: 'Finished Dual Wet Room', layers: 'Twin Plumbing & Membrane', microcement: 'Seamless Microcement',
  }, 'finish', key => {
    rough.visible = key === 'layers';
    room.visible = !rough.visible;
    tile.visible = key === 'finish';
    lime.visible = key === 'microcement';
    return paintIn(rough.visible ? runs : tile.visible ? tile : lime);
  });
}

// Ten individual glazed tiles per strip. Alternate an eight-point star with a
// four-petal rosette, keeping a narrow ivory keyline and a visible grout joint.
function azulejos(row) {
  return canvasTex(1280, 128, ctx => {
    const blue = '#164787', terra = '#bd4c2d', ochre = '#edac37', cream = '#fff5d9';
    ctx.fillStyle = '#cbb499';
    ctx.fillRect(0, 0, 1280, 128);
    for (let i = 0; i < 10; i++) {
      ctx.save();
      ctx.translate(i * 128 + 64, 64);
      const star = (i + row) % 2 === 0;
      const base = [blue, cream, terra][row];
      ctx.fillStyle = base;
      ctx.fillRect(-62, -62, 124, 124);
      ctx.strokeStyle = row === 1 ? blue : cream;
      ctx.lineWidth = 4;
      ctx.strokeRect(-56, -56, 112, 112);
      for (let j = 0; j < 4; j++) {
        ctx.rotate(HALF);
        ctx.fillStyle = j % 2 ? ochre : row === 0 ? terra : blue;
        ctx.beginPath();
        ctx.moveTo(26, 53); ctx.lineTo(53, 26); ctx.lineTo(53, 53); ctx.fill();
        ctx.fillStyle = row === 1 ? blue : cream;
        if (star) {
          ctx.rotate(PI / 4);
          ctx.fillRect(-34, -34, 68, 68);
          ctx.rotate(-PI / 4);
          ctx.fillRect(-34, -34, 68, 68);
        } else {
          ctx.beginPath(); ctx.ellipse(0, -25, 17, 26, 0, 0, PI * 2); ctx.fill();
          ctx.fillStyle = ochre;
          ctx.beginPath(); ctx.ellipse(0, -31, 7, 13, 0, 0, PI * 2); ctx.fill();
        }
      }
      ctx.rotate(PI / 4);
      ctx.fillStyle = row === 2 || !star ? blue : terra;
      ctx.fillRect(-22, -22, 44, 44);
      ctx.fillStyle = ochre;
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, PI * 2); ctx.fill();
      ctx.restore();
    }
  });
}

export function spanishStaircase(stage, group, controls, pills) {
  const tile = layer(group, 'Madison Park painted ceramic risers');
  const prep = layer(group, 'Backer, mortar and combed ridges');
  const rise = .185, run = .289, width = 1.66, top = 6 * rise, front = 1.077;
  const oak = [], framing = [], bedding = [], rail = [];
  const rows = [0, 1, 2].map(azulejos);
  for (let i = 0; i < 6; i++) {
    const y = (i + 1) * rise, z = front - i * run;
    framing.push(box(0, (y - .037) / 2, z - run / 2 - .021, width, y - .037, run - .002, 0xbca583),
      box(0, y - .112, z - .013, width, .148, .018, 0xa1a39a));
    oak.push(box(0, y - .021, z - run / 2, width + .084, .042, run + .048, wood[(i + 1) % 4]),
      box(0, y - .037, z + .027, width + .084, .013, .01, 0x85502e));
    const strip = decal(rows[i % 3], width, rise - .042, { alpha: false, mottle: .72, scale: 3, pool: .5, ink: .4 });
    strip.name = 'Hand-set ceramic riser ' + (i + 1);
    put(tile, strip, 0, y - .1135, z + .002);
    // Stagger the mortar bed to show the board, screws and trowel direction.
    const span = .49 + (5 - i) * .187;
    bedding.push(box((span - width) / 2, y - .114, z, span, .14, .012, 0xbcb7a6));
    for (let dx = .014; dx < span; dx += .041) {
      bedding.push(box(-width / 2 + dx, y - .114, z + .012, .018, .138, .014, 0xf1e1c6, 0, -.15));
    }
    for (const dx of [-.76, .76]) bedding.push(drum(dx, y - .111, z - .002, .014, .006, DARK, HALF));
  }
  framing.push(box(0, top / 2, -.87, 2.12, top - .05, .452, 0x8e9a8c));
  oak.push(box(0, top - .024, -.87, 2.17, .048, .469, 0xc99566));
  batch(group, 'Stair carriage and cement board', framing, 'backer');
  batch(group, 'Oak treads, nosings and landing', oak, 'oak');
  batch(prep, 'Combed thinset and exposed fasteners', bedding, 'grout', { ink: .56 });

  // The rail follows the pitch line from the lower newel to the landing.
  const a = Math.atan2(rise, run), length = 5 * Math.hypot(rise, run);
  const x = -.796, z0 = front - .064;
  for (const i of [0, 5]) {
    const y = (i + 1) * rise, z = z0 - i * run;
    rail.push(box(x, y + .445, z, .123, .89, .123, 0x235758),
      box(x, y + .119, z, .153, .238, .153, 0x336664),
      box(x, y + .86, z, .164, .077, .164, IVORY), box(x, y + .932, z, .207, .07, .207, 0xad6234),
      box(x, y + .984, z, .156, .038, .156, 0xd08d52));
  }
  for (let i = 1; i < 10; i++) {
    const y = (1 + i / 2) * rise;
    rail.push(box(x, y + .44, z0 - i * run / 2, .044, .696, .044, 0xf7e9c8));
  }
  for (const h of [.106, .805]) rail.push(box(x, rise * 3.5 + h, z0 - run * 2.5,
    h < .2 ? .065 : .101, .073, length, h < .2 ? 0x375956 : 0xaf6a38, a));
  batch(group, 'Craftsman newels, square spindles and handrail', rail, 'oak');

  // Crop the porch to keep the risers large in the banner.
  batch(group, 'Porch apron and shingled entry pier', [
    box(0, top + .115, -1.029, 2.094, .23, .143, 0x366864),
    box(.756, top + .492, -.90, .435, .984, .36, 0x45847c),
    box(.756, top + .104, -.90, .51, .205, .43, IVORY),
    box(.756, top + .98, -.90, .534, .084, .454, IVORY),
    box(.756, top + 1.042, -.90, .56, .059, .475, DARK),
  ], 'siding');
  const lampY = top + .65, lantern = [], cx = .756, cz = -.551;
  lantern.push(box(cx, lampY, -.685, .116, .286, .13, DARK), box(cx, lampY + .178, cz, .35, .04, .316, DARK),
    box(cx, lampY - .178, cz, .31, .042, .279, DARK), drum(cx, lampY + .242, cz, .047, .106, 0x96602c, 0, .224, 4),
    drum(cx, lampY + .305, cz, .033, .043, BRASS));
  for (const s of [-1, 1]) for (const t of [-1, 1]) lantern.push(box(cx + .124 * s, lampY, cz + .111 * t, .019, .344, .021, DARK));
  batch(group, 'Bronze porch lantern', lantern, 'brass');
  const light = mesh(group, 'Amber glass', new THREE.BoxGeometry(.236, .312, .211), surface('lamp'), cx, lampY, cz);
  const glow = put(group, glowDecal(0xffb32d, .53, .95), cx, lampY, cz + .13);
  const pool = put(group, glowDecal(0xffbe5c, .68, .94), .64, top + .012, -.54);
  pool.rotation.x = -HALF;
  // The lamp brightens while the other pigments cool. Change scene-owned pigments
  // only, never the NPR pipeline's shared sky and ground tint vectors.
  const pigments = new Map();
  group.traverse(o => {
    const color = o.material?.uniforms.uColor.value;
    if (color && o !== glow && o !== light && o !== pool) pigments.set(color, color.clone());
  });
  const evening = new THREE.Vector3(.56, .65, .83);
  views(stage, controls, pills, {
    tile: 'Patterned Tile Steps', layers: 'Substrate & Mortar Prep', dusk: 'Dusk Entry Lantern',
  }, 'tile', key => {
    const dusk = key === 'dusk';
    prep.visible = key === 'layers';
    tile.visible = !prep.visible;
    glow.visible = pool.visible = dusk;
    for (const [color, day] of pigments) {
      color.copy(day);
      if (dusk) color.multiply(evening);
    }
    light.material.uniforms.uGlow.value.w = dusk ? 1 : .16;
    stage.setSun({ dir: dusk ? [.64,.05,.25] : [-.33,.8,.56], center: [0,1,0], radius: 2.6 });
    return dusk ? t => { glow.scale.setScalar(.48 + .52 * t); pool.scale.setScalar(t); }
      : paintIn(prep.visible ? prep : tile);
  });
}

// An illustrative thermal palette painted in the pan's x/z space. The cool core
// follows the broken joint, feathering out into the amber field of dry tile.
function thermalMap() {
  return canvasTex(576, 432, (ctx, w, h) => {
    const image = ctx.createImageData(w, h), data = image.data;
    const colors = [[255,194,65], [240,106,40], [192,47,89], [101,49,146], [29,79,174], [38,188,229]];
    const spot = (x, y) => Math.exp(-(x * x + y * y));
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const u = px / w, v = py / h;
      const x = u - .285 - .024 * Math.sin(v * 14), y = v - .50;
      const plume = .87 * spot(x / .166, y / .362) + .43 * spot((x + .12) / .14, (y - .24) / .29)
        + .48 * spot((x - .17) / .24, (y + .09) / .087) + .06 * Math.sin(40 * u + 7 * Math.cos(12 * v)) * Math.sin(v * 22);
      const k = THREE.MathUtils.clamp(plume * 4.82 + .39, 0, 4.999), lo = Math.floor(k);
      const joint = px % 72 < 3 || py % 72 < 3;
      const p = (py * w + px) * 4;
      for (let i = 0; i < 3; i++) data[p + i] = THREE.MathUtils.lerp(colors[lo][i], colors[lo + 1][i], k - lo) * (joint ? .67 : 1);
      data[p + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    ctx.strokeStyle = '#172b57'; ctx.lineWidth = 6; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(144, 88);
    for (const [x, y] of [[144,152],[158,177],[140,211],[225,216],[216,224],[151,228],[144,247],[144,314],[126,338]]) ctx.lineTo(x, y);
    ctx.stroke();
  });
}

const PAN_X = .92, PAN_Z = .69, THROAT = .109;
const riseAt = (x, z) => (Math.hypot(x, z) - THROAT) / 48; // 1/4 inch over 12 inches
// Bridge a circular flange to the rectangular perimeter. Each quadrant is a
// separate solid so the near corner can come out, revealing the real layer edges.
function panSection(sx, sz, bottom, top, flatBottom = false) {
  const positions = [], uvs = [];
  function quad(a, b, c, d) {
    for (const [x,y,z] of [a,b,c,a,c,d]) {
      positions.push(x,y,z);
      uvs.push(.5 + x / (2 * PAN_X), .5 - z / (2 * PAN_Z));
    }
  }
  let prev;
  for (let i = 0; i <= 24; i++) {
    const x = sx * PAN_X * Math.min(1, 2 - i / 12), z = sz * PAN_Z * Math.min(1, i / 12);
    const r = THROAT / Math.hypot(x, z), dy = riseAt(x, z);
    const row = [[x * r, top, z * r], [x, top + dy, z], [x, bottom + (flatBottom ? 0 : dy), z], [x * r, bottom, z * r]];
    if (sx * sz < 0) row.reverse();
    if (!prev) quad(...row);
    else for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      quad(prev[j], row[j], row[k], prev[k]);
    }
    prev = row;
  }
  quad(...prev.reverse());
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export function thermalForensics(stage, group, controls, pills) {
  const scan = layer(group, 'Simulated moisture plume along failed grout');
  const fill = layer(group, 'Flood-test corner and plug');
  const grade = layer(group, 'Fall lines to the weep flange');
  const joists = [], corner = [], curb = [], curbEnd = [];
  const bed = surface('backer', { color: 0xc1b5a3 });
  const liner = surface('membrane');
  const infrared = wash(0xffffff, { map: thermalMap(), mottle: .27, gran: .45, cast: .3, ink: .45 });
  const ply = .234, waterproof = .315;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cut = sx === 1 && sz === 1;
    const parent = cut ? fill : group;
    const timber = cut ? corner : joists, lip = cut ? curbEnd : curb;
    for (const x of [.219, .594, .92]) timber.push(box(sx * x, .105, sz * .385, .082, .206, .768, 0xd0925f));
    timber.push(box(sx * .497, .22, sz * .385, .99, .028, .77, 0xe8c185));
    lip.push(box(sx * .458, .351, sz * .731, .916, .234, .082, 0xc99165),
      box(sx * .961, .351, sz * .385, .082, .234, .77, 0xc99165),
      box(sx * .458, .472, sz * .731, .916, .022, .094, 0xffa258),
      box(sx * .961, .472, sz * .385, .094, .022, .77, 0xffa258),
      box(sx * .458, .388, sz * .687, .916, .16, .014, 0xe97936),
      box(sx * .917, .388, sz * .343, .014, .16, .686, 0xe97936));
    mesh(parent, 'Sloped mortar bed', panSection(sx, sz, ply, waterproof - .021, true), bed);
    mesh(parent, 'Bonded membrane', panSection(sx, sz, waterproof - .021, waterproof), liner);
    if (!cut) mesh(scan, 'Thermal tile field', panSection(sx, sz, waterproof, waterproof + .028), infrared);
  }
  batch(group, 'Exposed dry floor joists and plywood', joists, 'lumber');
  batch(fill, 'Test deck closure', corner, 'lumber');
  batch(group, 'Wrapped shower curb', curb, 'membrane');
  batch(fill, 'Continuous test curb', curbEnd, 'membrane');

  const drain = [drum(0, .139, 0, .067, .278, DARK), drum(0, .256, 0, .102, .055, 0x6e8989),
    drum(0, .292, 0, .134, .024, 0x385562), drum(0, .317, 0, .115, .025, 0xc0cfcd),
    drum(0, .334, 0, .081, .014, DARK)];
  for (let i = 0; i < 12; i++) {
    const a = i * PI / 6;
    drain.push(drum(.094 * Math.cos(a), .33, .094 * Math.sin(a), .009, .01, i % 3 ? DARK : GOLD, 0, .009, 8));
  }
  batch(group, 'Clamping flange, weep holes and waste pipe', drain, 'chrome');
  const slots = [drum(0, .346, 0, .096, .019, 0xcbd5d3)];
  for (let i = -2; i <= 2; i++) slots.push(box(0, .358, i * .027, .143 - .017 * Math.abs(i), .007, .012, DARK));
  batch(scan, 'Strainer', slots, 'chrome');

  // Water stays horizontal. Set the depth at the witness mark, independent of
  // the changing height of the bed underneath it.
  const level = waterproof + riseAt(-.71, -.56) + 2 * INCH;
  const water = mesh(fill, 'Two inches at the witness mark', new THREE.BoxGeometry(2 * PAN_X, level - waterproof, 2 * PAN_Z),
    glass({ color: 0x32b6ca, opacity: .59, sheen: .45, edge: [1.25,.85,.35], rim: [8,.79] }));
  const plug = [
    drum(0, .382, 0, .081, .123, 0xdc5537, 0, .067), drum(0, .443, 0, .059, .03, DARK),
    drum(0, .478, 0, .023, .057, BRASS), tube([[0,.50,0],[.13,.595,.027],[.35,.55,.08],[.61,.51,.19]], .014, DARK),
    drum(.628, .516, .19, .066, .05, BRASS, HALF), drum(.628, .516, .22, .05, .019, IVORY, HALF),
    box(.64, .528, .232, .012, .044, .01, DARK, 0, -.57),
    box(-.71, .472, -.56, .118, .286, .038, IVORY), box(-.71, level, -.534, .169, .018, .023, 0xcd3c27),
  ];
  for (let i = 1; i <= 5; i++) plug.push(box(-.74, level + i * INCH, -.536, i % 2 ? .046 : .076, .007, .013, DARK));
  batch(fill, 'Inflatable plug, air gauge and level marker', plug, 'brass');
  const arrows = [];
  for (const [dx,dz] of [[-.707,.707],[-.707,-.707],[.707,-.707],[0,-1],[-1,0]]) {
    const shaft = (d, side = 0) => [dx * d - dz * side, waterproof + riseAt(d,0) + .014, dz * d + dx * side];
    arrows.push(tube([shaft(.594),shaft(.212)], .015, IVORY, 5), tube([shaft(.33,.071),shaft(.205),shaft(.33,-.071)], .016, IVORY, 8));
  }
  batch(grade, 'One-quarter inch fall per foot', arrows, 'trim');
  const note = caption();
  const descriptions = {
    scan: 'Illustration only. Cool blue traces a possible moisture path along cracked grout. Amber shows the dry area.',
    flood: 'The red mark shows 2″ of water. Compare the level there after 24 hours.',
    slope: 'The membrane follows the sloped bed. Each foot drops ¼″ toward the drain.',
  };
  views(stage, controls, pills, {
    scan: 'FLIR Thermal Scan', flood: '24-Hr Flood Test', slope: 'Proper 1/4"/ft Slope',
  }, 'scan', key => {
    scan.visible = key === 'scan';
    grade.visible = key === 'slope';
    fill.visible = key === 'flood';
    note.textContent = descriptions[key];
    if (!fill.visible) return paintIn(scan.visible ? scan : grade);
    return t => {
      water.scale.y = .01 + .99 * t;
      water.position.y = waterproof + (level - waterproof) * water.scale.y / 2;
    };
  });
  controls.append(note);
}

// Long wall presented open to the viewer. The shower occupies the left end of
// the five-by-eight footprint, leaving the dry aisle in front of the walnut bath.
export function smallCondoBath(stage, group, controls, pills) {
  const w = 96 * INCH, d = 60 * INCH, floor = .118, back = -d / 2;
  const x = .735, z = back + .014;
  const tile = layer(group, '1928 condo field tile'), lime = layer(group, 'Seamless wet area');
  const plan = layer(group, 'Clearance and service access');
  batch(group, 'Queen Anne bath shell', [
    box(0, .044, 0, w + .14, .088, d + .088, 0x8d7961),
    box(.422, 1.265, back - .061, 1.726, 2.36, .122, 0xf0dfc6),
    box(.427, 2.455, back - .06, 1.74, .049, .14, DARK),
    box(w / 2 + .034, .39, 0, .068, .612, d, 0xd7ccb5),
    box(w / 2 + .034, .703, 0, .074, .026, d, IVORY),
  ], 'stone');
  const shower = batch(tile, 'Bottle-green shower tile', [
    box(-.83, 1.265, back - .062, .904, 2.36, .124),
    box(-w / 2 - .032, 1.265, 0, .064, 2.36, d),
  ], 'wallTile', { color: 0x599d95,
    hatch: { axis: [1,0,1], axis2: [0,.66,0], perUnit: 7.5, alpha: .48, width: 1, wobble: .01 } });
  mesh(lime, 'Trowelled wet-room walls', shower.geometry, surface('microcement', { color: 0xdcc8ad }));
  const paving = mesh(tile, 'Small stone floor tiles', new THREE.BoxGeometry(w, .03, d),
    surface('floorTile', { color: 0xeee5d5, hatch: { axis: [1,0,0], axis2: [0,0,1], perUnit: 5, alpha: .49, width: 1 } }), 0, floor - .015, 0);
  mesh(lime, 'Continuous mineral floor', paving.geometry, surface('microcement', { color: 0xc2ae94 }), 0, floor - .015, 0);

  // A fixed pane over the wet half and a clear opening by the entry control.
  pane(group, -.398, floor + .97, -.353, .813, 1.94, HALF);
  const showerTrim = [
    box(-.826, 2.455, back - .06, .912, .049, .14, DARK), box(-1.25, 2.455, 0, .071, .049, d, DARK),
    box(-.806, 2.405, -.503, .087, .076, .52, BRASS), drum(-.806, 2.39, -.355, .038, .045, BRASS),
    box(-.401, floor + .018, -.352, .021, .036, .812, BRASS), box(-.398, 1.98, -.719, .029, .069, .098, BRASS),
    box(-1.151, 1.122, .582, .14, .486, .103, 0x356866),
    box(-.814, 1.377, -.68, .53, .032, .164, IVORY),
  ];
  rainHead(showerTrim, -.806, 2.157, -.355, .236);
  mixer(showerTrim, -1.134, 1.207, .655, -1);
  linearDrain(showerTrim, -.802, floor + .004, -.655, .75);
  for (let i = 0; i < 3; i++) {
    const px = -.966 + .121 * i, h = .22 - i * .036;
    showerTrim.push(drum(px, 1.393 + h / 2, -.685, .042, h, [0x9e5528,IVORY,0x28535b][i]),
      drum(px, 1.41 + h, -.685, .02, .035, GOLD));
  }
  batch(group, 'Rain shower, entry control and brass channel', showerTrim, 'brass');

  const vanity = [box(x, .71, z + .221, .827, .485, .428, 0x75432a)];
  const metal = [], porcelain = [box(x, .981, z + .24, .87, .059, .49, IVORY)];
  for (const y of [.587,.826]) {
    for (let i = 0; i < 26; i++) {
      vanity.push(drum(x - .3875 + i * .031, y, z + .43, .017, .224, [0x955733,0x814827,0xa76946][i % 3], 0, .017, 8));
    }
    metal.push(box(x, y + .044, z + .463, .235, .017, .033, GOLD));
  }
  batch(group, 'Wall-hung fluted walnut drawers', vanity, 'oak');
  const basin = mesh(group, 'Porcelain vessel basin', new THREE.CylinderGeometry(.25,.198,.108,40),
    surface('porcelain'), x, 1.061, z + .285);
  basin.scale.z = .68;
  const bowl = mesh(group, 'Basin well', new THREE.CircleGeometry(.214, 40), wash(0xc4d4cf), x, 1.116, z + .285);
  bowl.rotation.x = -HALF;
  bowl.scale.y = .66;
  metal.push(tube([[x,1.00,z+.069],[x,1.292,z+.069],[x,1.318,z+.095],
    [x,1.318,z+.211],[x,1.258,z+.231]], .016, BRASS), drum(x, 1.12, z + .284, .027, .008, BRASS),
    { geo: new THREE.TorusGeometry(.298, .021, 10, 54), matrix: T(x,1.757,z+.031), color: BRASS });
  mesh(group, 'Round mirror', new THREE.CircleGeometry(.296, 56),
    surface('mirror', { sheen: .46, color: 0xb1cbd0 }), x, 1.757, z + .025);
  for (const px of [x - .408, x + .408]) {
    metal.push(box(px, 1.737, z + .024, .083, .188, .047, BRASS), drum(px, 1.62, z + .111, .057, .038, BRASS),
      drum(px, 1.924, z + .111, .056, .029, BRASS), box(px, 1.651, z + .066, .03, .028, .105, GOLD));
    mesh(group, 'Opal sconce', new THREE.CylinderGeometry(.05,.05,.27,18), surface('lamp'), px, 1.772, z + .111);
    put(group, glowDecal(0xffb546, .26, .66), px, 1.771, z + .057);
  }
  const wc = -.033;
  porcelain.push(box(wc, .737, z + .095, .392, .388, .19, 0xf8f6ef),
    box(wc, .936, z + .095, .407, .034, .203, IVORY));
  metal.push(drum(wc, .959, z + .09, .034, .01, BRASS));
  for (const [height, rt, rb, h, col] of [[.301,.19,.145,.367,0xf8f5e9],[.49,.201,.194,.028,0xa5b3ae],[.521,.196,.196,.039,IVORY]]) {
    const c = drum(wc, height, z + .385, rt, h, col);
    c.matrix.scale(new THREE.Vector3(1,1,1.42));
    porcelain.push(c);
  }
  batch(group, 'Quartz and compact porcelain suite', porcelain, 'porcelain');
  batch(group, 'Brass mirror rim, sconce trim and tap', metal, 'brass');

  const hatch = batch(group, 'Flush maintenance hatch above cistern', [
    box(wc,1.541,z,.485,.585,.042,0x887e6b), box(wc,1.541,z+.021,.454,.556,.019,0xe7d8be),
    drum(wc+.156,1.541,z+.039,.025,.018,BRASS,HALF),
  ], 'trim');
  put(plan, glowDecal(0xffc42b, .41, .95), wc, 1.541, z + .061);
  const highlight = [];
  for (const sign of [-1, 1]) highlight.push(box(wc + sign * .232,1.541,z+.055,.025,.58,.022,0xf8a529),
    box(wc,1.541 + sign * .284,z+.055,.488,.024,.022,0xf8a529));
  batch(plan, 'Illuminated service perimeter', highlight, 'brass', { glow: [0xffb52c, .64] });
  const hingeX = 1.135, hingeZ = .739, radius = 30 * INCH;
  const sector = mesh(plan, 'Door swing clearance', new THREE.RingGeometry(.015, radius, 48, 1, HALF, HALF),
    wash(0xf8bc37, { opacity: .47, side: THREE.DoubleSide }), hingeX, floor + .011, hingeZ);
  sector.rotation.x = -HALF;
  const arc = mesh(plan, 'Clear opening arc', new THREE.RingGeometry(radius - .04, radius, 48, 1, HALF, HALF),
    wash(TEAL, { ink: .6, glow: [TEAL,.32] }), hingeX, floor + .017, hingeZ);
  arc.rotation.x = -HALF;
  const swing = layer(plan, 'Entry door in plan');
  swing.position.set(hingeX, floor + .05, hingeZ);
  batch(swing, 'Swinging door edge', [box(-radius / 2,0,0,radius,.064,.047,TEAL), drum(0,0,0,.049,.091,BRASS)]);
  views(stage, controls, pills, {
    layout: 'Smart Compact Layout', access: 'Clearance & Access Plan', microcement: 'Seamless Microcement',
  }, 'layout', key => {
    plan.visible = key === 'access';
    lime.visible = key === 'microcement';
    tile.visible = !lime.visible;
    hatch.material.uniforms.uGlow.value.set(1, .8, .38, plan.visible ? .65 : 0);
    return plan.visible ? t => { swing.rotation.y = -HALF * t; } : paintIn(lime.visible ? lime : tile);
  });
}

// Section thicknesses are deliberately enlarged so the mesh and the transparent
// topcoat remain distinct. Each group has its origin on the underside of its coat.
export function microcementLayers(stage, group, controls, pills) {
  const names = [
    'Flood-tested waterproof membrane on substrate', 'Quartz primer and alkali-resistant fiberglass mesh',
    'Coarse base microcement', 'Second structural coat', 'Fine mineral finish coat', 'Matte PU waterproof sealer',
  ];
  const heights = [.244,.097,.145,.118,.096,.057], gap = .325;
  const layers = names.map((name, i) => layer(group, (i + 1) + '. ' + name));
  const w = 2.73, d = 1.78;
  const slab = (i, mat, h = heights[i], bottom = 0) =>
    mesh(layers[i], names[i], new THREE.BoxGeometry(w, h, d), mat, 0, bottom + h / 2, 0);
  slab(0, surface('backer', { color: 0x948879, gran: 1.1 }), .163);
  slab(0, surface('membrane', { color: 0xf4893f }), .081, .163);
  slab(1, surface('grout', { color: 0x85a39a, gran: 1, mottle: 1.12 }), .068);
  const weave = [];
  for (let i = -12; i <= 12; i++) weave.push(box(i * .111,.077,0,.017,.015,d,0xfff1be));
  for (let i = -8; i <= 8; i++) weave.push(box(0,.089,i * .11,w,.015,.017,IVORY));
  batch(layers[1], 'Cross-woven fiberglass reinforcement', weave, 'fabric', { ink: .27, gaps: 0, lowEdge: 0 });
  const base = slab(2, surface('microcement', { scale: 2.2, mottle: 1.5, gran: 1.3, streak: [.56,1.7] }));
  const body = slab(3, surface('microcement', { scale: .81, streak: [1.8,.54], gran: .85 }));
  const fine = slab(4, surface('microcement', { scale: .43, streak: [.5,1], gran: .65 }));
  const seal = slab(5, glass({ color: 0xcee1da, opacity: .46, sheen: .28, rim: [5,.62],
    edge: [1.6,.78,.62], streak: [1.6,.27], mottle: .48, gran: .22 }));
  const shades = {
    limestone: [0xae9277,0xc8ae8f,0xe8d6b6], fog: [0x607981,0x78999f,0xa2c1c1], sand: [0xae6e49,0xcb9166,0xe5b184],
  };

  const row = document.createElement('label');
  row.className = 'dr-finish-range';
  const range = document.createElement('input');
  range.type = 'range';
  range.className = 'dr-ctrl-range';
  range.min = '0'; range.max = '100'; range.step = '1'; range.value = '100';
  range.dataset.drReveal = '';
  range.setAttribute('aria-label', 'Assemble or explode the six microcement layers');
  row.append('Assemble', range, 'Explode');
  controls.append(row);
  const layout = () => {
    const value = range.valueAsNumber, spread = value / 100;
    let bottom = 0;
    for (let i = 0; i < layers.length; i++) {
      layers[i].position.y = bottom + i * gap * spread;
      bottom += heights[i];
    }
    // Keep the section centred as the sample compresses in the fixed camera.
    group.position.y = (1 - spread) * 2.5 * gap;
    range.setAttribute('aria-valuetext', value ? value + '% exploded' : '0% exploded, fully assembled');
    stage.shadowsDirty();
  };
  range.addEventListener('input', layout);
  layout();
  views(stage, controls, pills, {
    limestone: 'Warm Limestone', fog: 'Pacific Fog', sand: 'Coastal Sand',
  }, 'limestone', key => {
    const targets = shades[key].map(hexV3);
    const colors = [base, body, fine].map(m => m.material.uniforms.uColor.value);
    const start = colors.map(c => c.clone());
    return t => {
      colors.forEach((color, i) => color.lerpVectors(start[i], targets[i], t));
      seal.material.uniforms.uColor.value.copy(colors[2]).lerp(hexV3(0xf1faf7), .55);
      seal.material.uniforms.uSheen.value = .28 + .15 * Math.sin(PI * t);
    };
  });
  for (const btn of controls.querySelectorAll('button[data-dr-variant]')) {
    const swatch = document.createElement('span');
    swatch.setAttribute('aria-hidden', 'true');
    Object.assign(swatch.style, {
      display: 'inline-block', width: '.85em', height: '.85em', marginRight: '.44em', borderRadius: '50%',
      border: '1px solid rgba(0,0,0,.18)', backgroundColor: '#' + shades[btn.dataset.drVariant][2].toString(16).padStart(6, '0'),
    });
    btn.prepend(swatch);
  }
  const key = document.createElement('details'), summary = document.createElement('summary');
  key.style.flexBasis = '100%';
  summary.style.cursor = 'pointer';
  summary.textContent = 'Six layers, from the substrate up';
  const list = document.createElement('ol');
  list.style.textAlign = 'left';
  for (const name of names) {
    const li = document.createElement('li');
    li.textContent = name;
    list.append(li);
  }
  key.append(summary, list);
  controls.append(key);
}

// The scan and tape start on the same ledger. Draw both endpoints from the actual
// measurements, so the highlighted strip is eight inches deep at any zoom.
const WIDTH = 24 * 12 * INCH, DEPTH = 14 * 12 * INCH, SCAN = 160 * INCH, ROWS = 30;
function deckDrawing() {
  return canvasTex(1152, 672, (ctx, w, h) => {
    const limit = h * SCAN / DEPTH;
    ctx.fillStyle = '#165360'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e89834'; ctx.fillRect(0, limit, w, h - limit);
    for (let i = 0; i < ROWS; i++) {
      ctx.fillStyle = 'rgba(232,247,235,.47)';
      ctx.fillRect(0, i * h / ROWS, w, 2.3);
      ctx.fillRect(w * (i % 2 ? .33 : .67), i * h / ROWS, 2, h / ROWS);
    }
    ctx.fillStyle = '#7ca899'; ctx.fillRect(0, 0, w * .75, 76); ctx.fillRect(0, 76, 77, h * .57);
    ctx.strokeStyle = '#f5eacd'; ctx.lineWidth = 7; ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.strokeStyle = '#ffd584'; ctx.setLineDash([20,10]); ctx.beginPath();
    ctx.moveTo(0, limit); ctx.lineTo(w, limit); ctx.stroke(); ctx.setLineDash([]);
    for (const [x,y,color] of [[116,limit,'#ffc56a'], [932,h,'#fff8db']]) {
      ctx.fillStyle = color; ctx.fillRect(x - 4, 10, 8, y - 20);
      for (const a of [0, y - 10]) ctx.fillRect(x - 26, a, 52, 10);
    }
    ctx.fillStyle = '#163f49'; ctx.fillRect(155, 189, 735, 304);
    ctx.font = 'bold 82px sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffc56a'; ctx.fillText('160″  SCAN', 522, 309);
    ctx.fillStyle = '#fff8db'; ctx.fillText('168″  TAPE', 522, 432);
  });
}

export function deckBench(stage, group, controls, pills) {
  const x = WIDTH / 2, z = DEPTH / 2, top = .687, pitch = DEPTH / ROWS;
  const finish = layer(group, 'Trex Enhance decking and fascia');
  const seating = layer(group, 'Built-in L-bench');
  const plan = layer(group, 'Field tape check');
  const frame = [], joists = [], boards = [], slats = [], legs = [], nails = [];
  stage.setSun({ dir: [-.43,.76,.55], radius: 5.1, center: [0,.55,0] });
  for (const pz of [-z + .34, z - .43]) {
    frame.push(box(0,.329,pz,WIDTH - .175,.196,.158,0x976142));
    for (const px of [-3.19,-1.08,1.08,3.19]) {
      frame.push(drum(px,.068,pz,.177,.136,0x99948b,0,.205,12),
        box(px,.179,pz,.141,.148,.141,0xb58458),box(px,.143,pz,.157,.053,.157,DARK));
    }
  }
  frame.push(box(0,.54,-z + .037,WIDTH,.226,.074,0x976239),
    box(0,.54,z - .037,WIDTH,.226,.074,0xc7935f),box(0,.659,-z + .029,WIDTH,.012,.081,0x526369));
  for (let i = 0; i <= 18; i++) {
    const px = (i / 18 - .5) * (WIDTH - .061);
    joists.push(box(px,.54,0,.06,.226,DEPTH - .148,i % 3 ? 0xe1b980 : 0xd2a66c),
      box(px,.532,-z + .099,.142,.192,.056,0x708586),box(px,.432,-z + .164,.08,.021,.174,DARK));
    if (i < 18) joists.push(box(px + .201,.54,(i % 2 ? 1 : -1) * .063,.344,.223,.057,0xc99361));
    nails.push(drum(px,.54,z+.007,.025,.02,DARK,HALF, .025,6));
  }
  batch(group, 'Piers, dropped beams and flashed ledger', frame, 'lumber');
  batch(group, 'Joists, metal hangers and staggered blocking', joists, 'lumber');
  batch(group, 'Rim bolts', nails, 'chrome');
  const colors = [0xbc7753,0xb26b47,0xd39466,0xbf7956,0xd29970];
  for (let i = 0; i < ROWS; i++) {
    const pz = -z + (i + .5) * pitch;
    const seam = (i % 2 ? -1 : 1) * (WIDTH - .061) / 6;
    for (const [a,b] of [[-x,seam],[seam,x]]) boards.push(
      box((a + b) / 2,top - .017,pz,b - a - .009,.034,pitch - .006,colors[(i * 3 + (a > -x ? 1 : 0)) % 5]));
  }
  const field = batch(finish, '30 rows of staggered composite boards', boards, 'oak', {
    hatch: { axis: [0,0,1], perUnit: 27, alpha: .18, width: .72, wobble: .32 }, ink: .69,
  });
  batch(finish, 'Picture frame fascia and entry treads', [
    box(0,.537,z + .022,WIDTH + .054,.242,.041,0x8a4f37),
    box(x + .013,.537,0,.028,.242,DEPTH,0x9e6341),box(-x - .013,.537,0,.028,.242,DEPTH,0x9e6341),
    ...[1,2,3].flatMap(i => [box(.77,top - .172 * i - .025,z + .303 * i - .116,2.41,.05,.319,colors[i]),
      box(.77,top - .172 * i - .111,z + .303 * i + .003,2.306,.125,.042,0x925537)]),
  ], 'oak');
  // Both slatted runs share the inside corner. Shorten the return by one seat depth.
  for (let i = 0; i < 4; i++) {
    const v = .117 + i * .128;
    slats.push(box(-.93,top+.451,-z+v,5.36,.061,.119,wood[i]),
      box(-x+v,top+.451,-.034,.119,.061,3.036,wood[i]));
    if (i < 3) slats.push(box(-.93,top+.61+i*.147,-z+.066-i*.018,5.36,.136,.05,wood[3-i],-.114),
      box(-x+.067-i*.017,top+.61+i*.147,-.275,.049,.136,3.518,wood[3-i],0,.114));
  }
  for (const px of [-3.48,-2.19,-.94,.35,1.62]) legs.push(
    box(px,top+.45,-z+.028,.093,.90,.083,0x835235),box(px,top+.202,-z+.463,.091,.4,.094,0x8d5538),
    box(px,top+.394,-z+.298,.098,.054,.551,0x714631));
  for (const pz of [-1.454,-.035,1.34]) legs.push(
    box(-x+.028,top+.45,pz,.083,.90,.091,0x835235),box(-x+.463,top+.202,pz,.094,.4,.091,0x8d5538),
    box(-x+.298,top+.394,pz,.551,.054,.098,0x714631));
  batch(seating, 'Bench posts and cross rails', legs, 'lumber');
  batch(seating, 'L-shaped slatted seats and raked backs', slats, 'oak');

  const drawing = decal(deckDrawing(), WIDTH, DEPTH, { alpha: false, mottle: .33, ink: .62 });
  drawing.rotation.x = -HALF;
  put(plan, drawing, 0, top, 0);
  const ruler = [box(x-.427,top+.034,0,.195,.041,DEPTH,0xffc03d),box(x-.427,top+.07,-z+.042,.257,.092,.049,DARK),
    box(x-.427,top+.084,-z+SCAN,.429,.066,.062,0xd04c2e),box(x-.427,top+.086,z-.02,.429,.068,.057,IVORY)];
  for (let i = 1; i < 56; i++) ruler.push(box(x-.466,top+.059,-z+i*3*INCH,i % 4 ? .058 : .117,.008,.014,DARK));
  const tape = batch(plan, '168-inch tape and 160-inch scan line', ruler, 'brass');
  const note = caption();
  const notes = {
    finish: 'A 24 × 14 ft Trex Enhance deck with a built-in corner bench.',
    framing: 'Follow the joists from the hangers at the ledger to the front rim.',
    field: 'The scan read 160″. The field tape read 168″. Those 8″ changed the plan from 28 rows to 30.',
  };
  views(stage, controls, pills, {
    finish: 'Finished Deck & Bench', framing: 'Framing & Joists', field: '168" Field Plan',
  }, 'finish', key => {
    note.textContent = notes[key];
    plan.visible = key === 'field';
    finish.visible = seating.visible = key === 'finish';
    if (plan.visible) return t => {
      tape.scale.z = (SCAN + (DEPTH - SCAN) * t) / DEPTH;
      tape.position.z = -z * (1 - tape.scale.z);
    };
    return paintIn(finish.visible ? field : group);
  });
  controls.append(note);
}
