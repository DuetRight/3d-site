// sheet-showers.js: the shower kit on the model sheet (models.html?m=showers). Notes: v2/notes/shower-kit.md.
// Task variants: glass · pony · both · walkin · bench · curbless · tile · tub · layers · spray · selftest
// DESIGN-SPEC 2.4 variants: home-tub · home-rough · home-membrane · home-pony · bath-glass · bath-pony ·
//   bath-curbless · bath-upscale · v1-mistake (pair: the rule beside v1 with check: false, which fails on purpose)
// Sheet views: selftest (logs "[shower-selftest] {json}" for every variant) · cost · enclosure(name) ·
//   threshold(name) · build(name) · peel(t) · spray(t) · valve(t) · ring(on) · bench(on)
import { THREE } from './kit.js?v=8185848c';
import { makeShower, costOf, PRESETS, layoutShower, validateShower } from './shower-kit.js?v=165346ab';

// Every variant's shower options. The sheet adds a small room floor (apron) for context.
const CFG = {
  glass: { label: 'Glass only', opts: { preset: 'alcoveGlass', finish: 'microcement', cut: 'head' }, note: 'Glass only. Head behind the fixed glass, valve on the entry-side wall: you turn the water on from the dry floor.' },
  pony: { label: 'Pony wall', opts: { preset: 'alcovePony', finish: 'microcement', cut: 'head' }, note: 'Pony wall: a 48-inch half wall with a teak cap and glass on top. The valve is by the entry, out of the spray.' },
  walkin: { label: 'Walk-in', opts: { preset: 'walkIn', cut: 'head' }, note: 'Walk-in (62 x 36 in), subway tile, linear drain under the head, valve 0.45 m in from the entry.' },
  bench: { label: 'Bench', opts: { preset: 'walkInBench', cut: 'head' }, note: 'Walk-in with a corner bench. The valve sits between the bench and the entry.' },
  // a pair that changes only the threshold (review 6): the walk-in with its curb, and the same walk-in curbless
  curbless: { label: 'Curbless', opts: { preset: 'walkIn', cut: 'head', threshold: 'curbless' }, note: 'Same walk-in, one change. Left: a 4 cm stone curb at the entry. Right: curbless, no step, the floor falls in one plane to the linear drain at the head end.' },
  tile: { label: 'Tile', opts: { preset: 'alcoveGlass', finish: 'tile', grabBar: true, handShower: true, cut: 'head' }, note: 'Subway tile, wall-arm head with a hand shower mounted beside it (with the head, never with the valve).' },
  tub: { label: 'Tub', opts: { preset: 'tub' }, note: 'The one exception: in a tub the valve stays on the spout wall, under the head. You fill a tub from outside it.' },
  layers: { label: 'Layers', opts: { preset: 'walkIn', layers: true, peel: 1, cut: { head: 'fin' } }, pose: { yaw: -12 }, note: 'Peeled: studs, backer board, the orange waterproof membrane, then the finish.' },
  spray: { label: 'Spray', opts: { preset: 'alcoveGlass', finish: 'microcement', head: 'rain', spray: 1 }, spray: true, note: 'Water on: the spray stays behind the glass; the valve (gold ring) is reached from the dry floor.' },
  // DESIGN-SPEC 2.4
  'home-tub': { label: 'Home tub', opts: { type: 'tub', era: 'old', footprint: 'ponyCorner', wallT: 0.03 }, note: 'Home, before: the old tub with its curtain.' },
  'home-rough': { label: 'Home rough', opts: { footprint: 'ponyCorner', threshold: 'curbless', enclosure: 'pony', finish: 'microcement', head: 'rain', wallT: 0.03, build: 'rough' }, ring: true, note: 'Home, rough-in: studs, blocking, hot and cold run to the entry-side wall, a brass valve body there.' },
  'home-membrane': { label: 'Home membrane', opts: { footprint: 'ponyCorner', threshold: 'curbless', enclosure: 'pony', finish: 'microcement', head: 'rain', wallT: 0.03, build: 'membrane' }, ring: true, note: 'Home, membrane: backer and the orange membrane on the wet walls; the valve wall is still open.' },
  'home-pony': { label: 'Home pony', opts: { footprint: 'ponyCorner', threshold: 'curbless', enclosure: 'pony', finish: 'microcement', head: 'rain', wallT: 0.03 }, note: 'Home, after: curbless microcement, pony wall and glass, rain head.' },
  'bath-glass': { label: 'Bath glass', opts: { footprint: 'alcove', finish: 'subway', threshold: 'curb', enclosure: 'glass', head: 'wallArm', cut: 'head' }, pose: { yaw: -34 }, note: 'Bathrooms page: head wall cut to a fin so the camera sees the valve wall.' },
  'bath-pony': { label: 'Bath pony', opts: { footprint: 'alcove', finish: 'subway', threshold: 'curb', enclosure: 'pony', head: 'wallArm', cut: 'head' }, pose: { yaw: -34 }, note: 'Bathrooms page, pony wall: quartz cap with tile.' },
  'bath-curbless': { label: 'Bath curbless', opts: { footprint: 'alcove', finish: 'subway', threshold: 'curbless', enclosure: 'glass', head: 'wallArm', cut: 'head' }, pose: { yaw: -34 }, note: 'Bathrooms page, curbless.' },
  'bath-upscale': { label: 'Bath upscale', opts: { footprint: 'alcove', finish: 'subway', threshold: 'curbless', enclosure: 'glass', head: 'wallArm', cut: 'head', bench: true }, pose: { yaw: -34 }, note: 'Bathrooms page, upscale: bench and curbless.' },
  mirrored: { label: 'Mirrored', opts: { preset: 'walkInBench', mirror: true, finish: 'microcement', enclosure: 'pony' }, ring: true, pose: { yaw: 24 }, note: 'mirror: true flips x: head on the right, valve by the entry on the left. Same rule.' },
  'v1-mistake': { label: 'v1 mistake', opts: { footprint: 'walkIn', valveWall: 'head', mirror: true, check: false }, ring: true, note: 'Left: the rule, valve by the entry, reached from the dry floor. Right: FAIL on purpose, v1 put the valve under the head (gold ring). The kit refuses to build that unless check is false.' },
};

export default function sheet(api) {
  const { stage } = api;
  let cur = null;             // { kits: [], name }
  let frozen = false;         // view freeze(true): hold every tween where it is, to shoot a mid-blend frame
  const built = new Map();

  const make = (opts) => {
    const g = makeShower({ apron: true, ...opts });
    g.userData.kit.stage = stage;
    return g;
  };
  const PAIR = { side: 0.12, front: 0.75 };   // pairs: 2.0 apart, so the aprons meet without overlapping
  const center = (g, x = 0) => { const k = g.userData.kit; api.stand(g, x - k.W / 2, -k.D / 2 - 0.25); return g; };

  function specFor(name, c) {
    const g = center(make(c.opts));
    const kit = g.userData.kit;
    const kits = [kit];
    const root = new THREE.Group();
    root.add(g);
    if (c.ring) kit.ring(true);
    if (c.spray) { kit.ring(true); kit.valveTurn(1); }
    return spec(name, root, kits, c);
  }
  function spec(name, root, kits, c) {
    const s = {
      root,
      pose: { yaw: -24, pitch: 20, fill: 1.22, lift: 0.42, ...(c.pose || {}) },
      posePortrait: { fill: 1.0, ...(c.posePortrait || {}) },
      note: c.note,
      onShow() { cur = { name, kits }; for (const k of kits) if (k.parts.ring.visible) k.ring(true); logCost(); },
      onHide() { if (cur && cur.name === name) cur = null; },
      tick(dt, time) { if (frozen) return false; let busy = false; for (const k of kits) busy = k.update(dt, time, stage.camera) || busy; return busy; },
    };
    built.set(name, kits);
    return s;
  }
  function logCost() {
    if (!cur) return;
    setTimeout(() => {
      const own = cur ? cur.kits.reduce((a, k) => { const c = costOf(k.group); return { calls: a.calls + c.calls, tris: a.tris + c.tris }; }, { calls: 0, tris: 0 }) : null;
      console.warn('[shower-cost] ' + JSON.stringify({ variant: cur && cur.name, showerCalls: own && own.calls, showerTris: own && own.tris, frameCalls: stage.calls, frameTris: stage.tris, shadowFrameCalls: stage.shadowCalls || 0 }));
    }, 400);
  }

  for (const [name, c] of Object.entries(CFG)) {
    if (name === 'layers' || name === 'tub') continue;
    if (name === 'curbless') {
      api.variant(name, () => {
        // the walk-in is 1.57 wide (+ walls), so this pair stands 2.2 apart
        const a = center(make({ ...CFG.walkin.opts, apron: PAIR }), -1.1), b = center(make({ ...c.opts, apron: PAIR }), 1.1);
        const root = new THREE.Group(); root.add(a, b);
        // looking down into both pans, so the curb's band across the entry and the flush pan read side by side
        return spec(name, root, [a.userData.kit, b.userData.kit], { pose: { yaw: -12, pitch: 30, fill: 1.12 }, posePortrait: { fill: 0.95, yaw: -6, pitch: 30 }, note: c.note });
      }, { label: c.label });
      continue;
    }
    if (name === 'v1-mistake') {
      // side by side, so the mistake reads against the rule: the correct walk-in (left) and v1 (right),
      // mirrored so its head wall (with the valve under the head) faces the camera
      api.variant(name, () => {
        const a = center(make({ preset: 'walkIn', cut: 'head', apron: PAIR }), -1.0), b = center(make({ ...c.opts, apron: PAIR }), 1.0);
        a.userData.kit.ring(true); b.userData.kit.ring(true);
        const root = new THREE.Group(); root.add(a, b);
        return spec(name, root, [a.userData.kit, b.userData.kit], { pose: { yaw: -24, fill: 1.15 }, posePortrait: { fill: 0.95, yaw: -14 }, note: c.note });
      }, { label: c.label });
      continue;
    }
    api.variant(name, () => specFor(name, c), { label: c.label });
    if (name === 'pony') {
      api.variant('both', () => {
        const a = center(make({ ...CFG.glass.opts, apron: PAIR }), -1.0), b = center(make({ ...CFG.pony.opts, apron: PAIR }), 1.0);
        const root = new THREE.Group(); root.add(a, b);
        return spec('both', root, [a.userData.kit, b.userData.kit], { pose: { yaw: -14, fill: 1.15 }, posePortrait: { fill: 0.95, yaw: -6 }, note: 'Two options, same rule: glass only (left) and pony wall with glass (right). The valve is by the entry in both.' });
      }, { label: 'Both' });
    }
    if (name === 'tile') {
      api.variant('tub', () => {
        // the new tub (sliding glass) and the old one (almond, curtain) side by side
        const a = center(make({ ...CFG.tub.opts, apron: PAIR }), -1.0), b = center(make({ type: 'tub', era: 'old', apron: PAIR }), 1.0);
        a.userData.kit.ring(true);
        const root = new THREE.Group(); root.add(a, b);
        return spec('tub', root, [a.userData.kit, b.userData.kit], { pose: { yaw: 14, fill: 1.15 }, posePortrait: { fill: 0.95, yaw: 10 }, note: CFG.tub.note });
      }, { label: 'Tub' });
      api.variant('layers', () => {
        const s = specFor('layers', CFG.layers);
        s.views = { peel: (t = 1) => cur.kits[0].setPeel(t, { snap: true }) };
        return s;
      }, { label: 'Layers' });
    }
  }

  // ---------- every preset, side by side, with the self-test printed on the page ----------
  let panel = null;
  api.variant('selftest', () => {
    const root = new THREE.Group(), kits = [];
    const keys = Object.keys(PRESETS);
    let x = 0;
    const rows = [];
    keys.forEach((key) => {
      const g = make({ preset: key });
      const k = g.userData.kit;
      api.stand(g, x, -k.D / 2);
      x += k.W + 0.55;
      root.add(g); kits.push(k);
      rows.push({ key, label: PRESETS[key].label, res: k.check });
    });
    root.position.x = -(x - 0.55) / 2;
    const bad = layoutShower({ footprint: 'walkIn', valveWall: 'head' });
    rows.push({ key: 'v1-mistake', label: 'v1: valve under the head (must fail)', res: validateShower(bad), mustFail: true });
    const html = rows.map((r) => {
      const okWanted = r.mustFail ? !r.res.ok : r.res.ok;
      const fails = r.res.checks.filter((c) => !c.ok).map((c) => `${c.name} ${c.value} (${c.limit})`).join('; ');
      const vs = r.res.checks.find((c) => c.name === 'valve to spray centre');
      const ve = r.res.checks.find((c) => c.name === 'valve to entry');
      const nums = vs ? `valve to spray ${vs.value} m, to entry ${ve.value} m` : r.res.checks.map((c) => `${c.name.replace('tub: ', '')} ${c.value}`).slice(1, 2).join('');
      return `<li><b style="color:${okWanted ? '#037887' : '#c0392b'}">${r.res.ok ? 'PASS' : 'FAIL'}</b> ${r.label} <span style="opacity:.7">${r.mustFail ? (fails || '') : nums}</span></li>`;
    }).join('');
    const s = spec('selftest', root, kits, { pose: { yaw: 0, pitch: 12, fill: 1.08, anchor: [0, 0.12] }, posePortrait: { fill: 0.9 }, note: 'Self-test (shower-rules.md e) of every preset, read back from the built meshes.' });
    const show0 = s.onShow, hide0 = s.onHide;
    s.onShow = () => {
      show0();
      if (!panel) {
        panel = document.createElement('div');
        panel.style.cssText = 'position:absolute;left:12px;bottom:52px;max-width:min(560px,calc(100% - 24px));background:rgba(255,253,250,.92);border-radius:10px;padding:8px 12px;font:12px/1.45 Inter,system-ui,sans-serif;color:#1f2324;box-shadow:0 1px 6px rgba(0,0,0,.12);z-index:5';
        document.getElementById('sheet-stage').appendChild(panel);
      }
      panel.innerHTML = `<b>Valve rule self-test</b><ul style="margin:4px 0 0;padding-left:16px">${html}</ul>`;
      panel.hidden = false;
    };
    s.onHide = () => { hide0(); if (panel) panel.hidden = true; };
    return s;
  }, { label: 'Self-test' });

  // geometry only: the kit's materials are shared and cached
  const dispose = (root) => root.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.name === 'spray-damp') m.material.dispose(); if (m.userData && m.userData.spareGeo) m.userData.spareGeo.dispose(); });   // the damp decal has its own material

  // ---------- sheet views ----------
  const each = (fn) => { if (cur) for (const k of cur.kits) fn(k); api.invalidate(); };
  api.view('enclosure', (n = 'pony') => each((k) => k.setEnclosure(n)));
  api.view('threshold', (n = 'curbless') => each((k) => k.setThreshold(n)));
  api.view('build', (n = 'rough') => each((k) => k.setBuild(n)));
  api.view('peel', (t = 1) => each((k) => k.setPeel(t)));
  api.view('spray', (t = 1) => each((k) => k.spray(t)));
  api.view('valve', (t = 1) => each((k) => k.valveTurn(t)));
  api.view('ring', (on = true) => each((k) => k.ring(on)));
  api.view('bench', (on = true) => each((k) => k.setBench(on)));
  api.view('cost', () => logCost());
  api.view('freeze', (on = true) => { frozen = !!on; api.invalidate(); });
  api.view('check', () => { if (cur) console.warn('[shower-check] ' + JSON.stringify(cur.kits.map((k) => ({ enclosure: k.enclosure, threshold: k.threshold, build: k.build, ok: k.check.ok, failed: k.check.failed })))); });
  api.view('selftest', () => {
    const out = {};
    for (const [name, c] of Object.entries(CFG)) {
      let res;
      let g = null;
      try { g = makeShower({ ...c.opts, check: false }); res = g.userData.kit.selfTest(); }
      catch (e) { res = { ok: false, failed: ['build threw: ' + e.message], checks: [] }; }
      if (g) dispose(g);              // test showers are never added to the scene: free their geometry (review 8)
      out[name] = { pass: res.ok, failed: res.failed, expected: name === 'v1-mistake' ? 'fail' : 'pass' };
    }
    const ok = Object.entries(out).every(([n, r]) => (r.expected === 'pass') === r.pass);
    console.warn('[shower-selftest] ' + JSON.stringify({ ok, variants: out }));
  });
}
