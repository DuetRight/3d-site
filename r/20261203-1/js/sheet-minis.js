// sheet-minis.js: the team miniatures on the model sheet (models.html?m=minis).
// Variants: lineup · team · heads · angelo · stan · austin · mariia · crew · dogs · poses · props · phone-size · paint-in.
// Kit: js/minis.js. Notes: v2/notes/minis-kit.md.
import { THREE, clamp } from './kit.js?v=5704ebd8';
import { surface, setWash } from './npr.js?v=90439136';
import { makeMini, makeDog, makeProp, addMinis, POSES, PROPS } from './minis.js?v=084a48b1';

const rad = (d) => (d * Math.PI) / 180;
const NAMES = {
  angelo: ['Angelo Russoniello', 'Co-Founder'], stan: ['Stan Miron', 'Co-Founder'], austin: ['Austin', 'Founding Partner'],
  mariia: ['Mariia', 'Social Media Manager'], crew: ['Crew', 'Tile and microcement'], chopper: ['Chopper', 'Chief Security Officer'],
  dante: ['Dante', 'VP of Shenanigans'],
};
const SIGNATURE = {
  angelo: { pose: 'hold-dog' }, stan: { pose: 'hold-tablet' }, austin: { pose: 'hold-phone' }, mariia: { pose: 'hold-camera' },
  crew: { pose: 'stand', prop: 'trowel' },
};

// Dante in Angelo's arms (hold-dog). Fix round: raised so his head and ears clear the hands (was y -0.2,
// where the hands covered his face and he read as a white egg); turned a little more to show his muzzle.
function holdDante(fig, d) {
  fig.userData.mini.parts.carry.add(d);
  d.position.set(0, -0.12, 0.0); d.rotation.y = 0.35;
  return d;
}

// ---------- HTML labels, placed with stage.toScreen ----------
function labelLayer(api) {
  const host = api.stage.canvas.parentElement;
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;font-family:Inter,system-ui,sans-serif';
  host.appendChild(layer);
  let items = [];
  const v = new THREE.Vector3(), out = {};
  const place = () => {
    const W = api.stage.width, compact = W < 640;
    items.forEach((it, i) => {
      it.obj.updateWorldMatrix(true, false);
      v.set(0, it.y, 0); it.obj.localToWorld(v);
      api.stage.toScreen(v, out);
      const half = (it.el.offsetWidth || 60) / 2;
      const x = Math.min(Math.max(out.x, half + 4), W - half - 4);                  // keep the label inside the canvas
      const lift = compact && !it.below && i % 2 ? ' - 30px' : '';                   // phones: alternate heights so names never collide
      it.el.style.transform = `translate(${(x - half).toFixed(1)}px, calc(${out.y.toFixed(1)}px ${it.below ? '+ 8px' : '- 100%' + lift}))`;
      it.el.style.display = out.z < 0 ? 'none' : '';
    });
  };
  api.stage.beforeDraw(place);
  return {
    set(list) {
      layer.textContent = '';
      items = list.map((it) => {
        const el = document.createElement('div');
        el.style.cssText = 'position:absolute;left:0;top:0;white-space:nowrap;text-align:center;padding:4px 9px 5px;border-radius:10px;'
          + 'background:rgba(255,253,250,.93);box-shadow:0 1px 6px rgba(15,52,56,.14);color:#0f3438;line-height:1.2';
        const compact = api.stage.width < 640;
        const text = compact ? it.text.split(' ')[0] : it.text;                    // phones: first names only
        el.innerHTML = `<b style="font-size:13px;font-weight:600;color:#025965">${text}</b>` + (it.sub && !compact ? `<br><span style="font-size:12px;color:#424143">${it.sub}</span>` : '');
        layer.appendChild(el);
        return { ...it, el };
      });
      place();
    },
    clear() { items = []; layer.textContent = ''; },
  };
}

export default function sheet(api) {
  const { stage, rig } = api;
  const labels = labelLayer(api);
  const minis = addMinis(stage, [], { input: true });
  const reg = (fig) => { minis.add(fig); return fig; };
  const stats = (figs) => figs.map((f) => ({ who: f.userData.mini.who, pose: f.userData.mini.pose, ...f.userData.mini.stats() }));
  const log = (tag, o) => console.warn('[minis-sheet] ' + JSON.stringify({ tag, ...o }));

  // the lineup: Angelo holding Dante, Stan, Chopper sitting, Austin, Mariia, 0.6 m apart, then the crew figure
  function buildLineup(opts = {}) {
    const g = new THREE.Group();
    const figs = [], tags = [];
    const order = opts.order || ['angelo', 'stan', 'chopper', 'austin', 'mariia', 'crew'];
    const gap = opts.gap ?? 0.6;
    order.forEach((who, i) => {
      const x = (i - (order.length - 1) / 2) * gap;
      let fig;
      if (who === 'chopper' || who === 'dante') fig = reg(makeDog(who, { pose: 'sit' }));
      else fig = reg(makeMini(who, { ...SIGNATURE[who], idle: true }));
      fig.position.set(x, 0, (opts.stagger ? opts.stagger[i] : 0));
      fig.rotation.y = opts.yaw ? opts.yaw[i] : 0;
      g.add(fig); figs.push(fig);
      tags.push({ obj: fig, y: who === 'chopper' ? 0.02 : 1.97, text: NAMES[who][0], sub: NAMES[who][1], below: who === 'chopper' });
      if (who === 'angelo' && !opts.noDante) {
        const dante = reg(makeDog('dante', { pose: 'held' }));
        holdDante(fig, dante);
        figs.push(dante);
        tags.push({ obj: fig, y: 0.06, text: NAMES.dante[0], sub: NAMES.dante[1], below: true });
      }
    });
    return { g, figs, tags };
  }

  api.variant('lineup', () => {
    const { g, figs, tags } = buildLineup();
    return {
      root: g,
      box: new THREE.Box3(new THREE.Vector3(-1.75, 0, -0.3), new THREE.Vector3(1.75, 1.9, 0.3)),
      pose: { pitch: 8, fill: 1.25, lift: 0.5 }, posePortrait: { fill: 1.02 },
      note: 'The team, the crew figure and both dogs. Drag to turn.',
      onShow: () => { labels.set(tags); minis.wake(); }, onHide: () => labels.clear(),
      views: { stats: () => log('lineup', { figs: stats(figs), calls: stage.calls, tris: stage.tris }) },
    };
  }, { label: 'Lineup' });

  // the team only, as DESIGN-SPEC 2.4 lists it (the source of assets/stills/minis-lineup.jpg): no crew figure
  api.variant('team', () => {
    const { g, figs, tags } = buildLineup({ order: ['angelo', 'stan', 'chopper', 'austin', 'mariia'] });
    return {
      root: g, box: new THREE.Box3(new THREE.Vector3(-1.45, 0, -0.3), new THREE.Vector3(1.45, 1.9, 0.3)),
      pose: { pitch: 8, fill: 1.25, lift: 0.5 }, posePortrait: { fill: 1.02 },
      note: 'The team: Angelo holding Dante, Stan, Chopper, Austin, Mariia.',
      onShow: () => { labels.set(tags); minis.wake(); }, onHide: () => labels.clear(),
      views: { stats: () => log('team', { figs: stats(figs), calls: stage.calls, tris: stage.tris }) },
    };
  }, { label: 'Team' });

  // heads: the five faces close up, standing, to hold beside the headshots (minis.md section 0); then a 3/4 turn
  api.variant('heads', () => {
    const g = new THREE.Group(), figs = [], tags = [];
    ['angelo', 'stan', 'austin', 'mariia', 'crew'].forEach((who, i) => {
      const fig = reg(makeMini(who, { pose: 'stand', idle: false }));
      fig.position.set((i - 2) * 0.5, 0, 0);
      g.add(fig); figs.push(fig);
      tags.push({ obj: fig, y: 1.2, text: NAMES[who][0].split(' ')[0], below: true });
    });
    return {
      root: g, box: new THREE.Box3(new THREE.Vector3(-1.2, 1.18, -0.2), new THREE.Vector3(1.2, 1.76, 0.2)),
      pose: { pitch: 2, fill: 1.05, lift: 0.5 }, posePortrait: { fill: 0.98 },
      note: 'Faces close up, to compare with the headshots.',
      onShow: () => labels.set(tags), onHide: () => labels.clear(),
      views: { turn: (deg = 35) => { for (const f of figs) f.rotation.y = rad(deg); stage.shadowsDirty(); } },
    };
  }, { label: 'Heads' });

  // one sheet per person: stand, their signature pose, a wave, and the stand seen from the side
  for (const who of ['angelo', 'stan', 'austin', 'mariia', 'crew']) {
    api.variant(who, () => {
      const g = new THREE.Group(), figs = [], tags = [];
      const sig = SIGNATURE[who];
      const set = [['stand', { pose: 'stand' }], [sig.pose === 'stand' ? 'kneel' : sig.pose, sig.pose === 'stand' ? { pose: 'kneel' } : sig],
                   ['wave', { pose: 'wave' }], ['side', { pose: 'stand' }]];
      set.forEach(([name, o], i) => {
        const fig = reg(makeMini(who, o));
        fig.position.set((i - 1.5) * 0.75, 0, 0);
        if (name === 'side') fig.rotation.y = rad(-90);
        if (name === 'kneel') fig.rotation.y = rad(45);
        g.add(fig); figs.push(fig);
        if (o.pose === 'hold-dog') { const d = reg(makeDog('dante', { pose: 'held' })); holdDante(fig, d); }
        tags.push({ obj: fig, y: 1.97, text: i === 0 ? NAMES[who][0] : name, sub: i === 0 ? NAMES[who][1] : '' });
      });
      return {
        root: g, box: new THREE.Box3(new THREE.Vector3(-1.4, 0, -0.3), new THREE.Vector3(1.4, 1.85, 0.3)),
        pose: { pitch: 6, fill: 1.2, lift: 0.5 }, posePortrait: { fill: 1.0 },
        note: `${NAMES[who][0]}: stand, signature pose, wave, side view.`,
        onShow: () => { labels.set(tags); minis.wake(); }, onHide: () => labels.clear(),
        views: { stats: () => log(who, { figs: stats(figs), calls: stage.calls, tris: stage.tris }) },
      };
    }, { label: who === 'crew' ? 'Crew' : who[0].toUpperCase() + who.slice(1) });
  }

  api.variant('dogs', () => {
    const g = new THREE.Group(), figs = [], tags = [];
    [['chopper', 'sit'], ['chopper', 'stand'], ['dante', 'sit'], ['dante', 'stand']].forEach(([who, pose], i) => {
      const d = reg(makeDog(who, { pose }));
      d.position.set((i - 1.5) * 0.85, 0, 0);
      d.rotation.y = pose === 'stand' ? rad(35) : 0;
      g.add(d); figs.push(d);
      tags.push({ obj: d, y: who === 'chopper' ? (pose === 'stand' ? 1.25 : 1.1) : 0.5, text: NAMES[who][0], sub: pose });
    });
    return {
      root: g, box: new THREE.Box3(new THREE.Vector3(-1.7, 0, -0.4), new THREE.Vector3(1.7, 1.1, 0.4)),
      pose: { pitch: 10, fill: 1.15, lift: 0.45 }, posePortrait: { fill: 0.95 },
      note: 'Chopper and Dante, sitting and standing.',
      onShow: () => { labels.set(tags); minis.wake(); }, onHide: () => labels.clear(),
      views: { stats: () => log('dogs', { figs: stats(figs), calls: stage.calls, tris: stage.tris }) },
    };
  }, { label: 'Dogs' });

  // every pose, each on the person it belongs to; a valve on a little wall for reach
  api.variant('poses', () => {
    const g = new THREE.Group(), figs = [], tags = [];
    // fix round: 'point' goes first (far left) so the arm points into open space, out to the side, not into a neighbour
    const ORDER = ['point', ...POSES.filter((p) => p !== 'point')];
    const cast = { stand: 'mariia', wave: 'angelo', point: 'stan', 'hold-tablet': 'austin', 'hold-folder': 'angelo', 'hold-phone': 'austin',
                   'hold-camera': 'mariia', 'hold-dog': 'angelo', kneel: 'crew', reach: 'crew' };
    const gap = 0.72, n = POSES.length;
    // a short wall with a valve trim for 'reach', placed past the last figure
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.9), surface('microcement'));
    const wx = (n - 1 - (n - 1) / 2) * gap + 0.55;
    wall.position.set(wx, 0.75, 0); wall.castShadow = wall.receiveShadow = true;
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 20).rotateZ(Math.PI / 2), surface('black'));
    plate.position.set(wx - 0.06, 1.1, 0.05); plate.castShadow = true;
    g.add(wall, plate);
    const valve = new THREE.Vector3(wx - 0.07, 1.1, 0.05);
    ORDER.forEach((pose, i) => {
      const who = cast[pose];
      const fig = reg(makeMini(who, { pose: 'stand' }));
      fig.position.set((i - (n - 1) / 2) * gap, 0, 0);
      if (pose === 'reach') fig.rotation.y = rad(55);
      if (pose === 'kneel' || pose === 'point') fig.rotation.y = rad(pose === 'kneel' ? 50 : -10);
      g.add(fig); figs.push(fig);
      tags.push({ obj: fig, y: 1.97, text: pose, sub: NAMES[who][0].split(' ')[0] });
    });
    const target = (pose, fig) => {
      if (pose === 'reach') return valve.clone().add(g.position);
      if (pose === 'point') return fig.localToWorld(new THREE.Vector3(-0.85, 1.2, 0.45));   // out to his right, shoulder high, a little forward
      return undefined;
    };
    const posed = () => {
      g.updateMatrixWorld(true);
      ORDER.forEach((pose, i) => {
        const fig = figs[i];
        fig.userData.mini.setPose(pose, { t: 0, target: target(pose, fig) });
        if (pose === 'hold-dog' && !fig.userData.dante) { const d = reg(makeDog('dante', { pose: 'held' })); holdDante(fig, d); fig.userData.dante = d; }
      });
    };
    return {
      root: g, box: new THREE.Box3(new THREE.Vector3(-4.0, 0, -0.5), new THREE.Vector3(4.0, 1.9, 0.5)),
      pose: { pitch: 8, fill: 1.12, lift: 0.5 }, posePortrait: { fill: 1.0, pitch: 12 },
      note: 'Every pose. point and reach aim the arm on the target\'s side; reach: the valve from outside the spray.',
      onShow: () => { posed(); labels.set(tags); minis.wake(); stage.shadowsDirty(); }, onHide: () => labels.clear(),
      views: {
        pose: (name = 'stand') => { g.updateMatrixWorld(true); for (const f of figs) f.userData.mini.setPose(name, { t: 0, target: target(name, f) }); stage.shadowsDirty(); },
        reset: () => { posed(); stage.shadowsDirty(); },
        // the arm option (DESIGN-SPEC 2.4): re-aim point and reach with 'auto', 'left' or 'right'
        arm: (side = 'auto') => { g.updateMatrixWorld(true); ORDER.forEach((pose, i) => { if (pose === 'point' || pose === 'reach') figs[i].userData.mini.setPose(pose, { t: 0, target: target(pose, figs[i]), arm: side }); }); stage.shadowsDirty(); },
        stats: () => log('poses', { figs: stats(figs), calls: stage.calls, tris: stage.tris }),
      },
    };
  }, { label: 'Every pose' });

  // the six props, loose, on a small oak plank
  api.variant('props', () => {
    const g = new THREE.Group(), tags = [];
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.34), surface('oak'));
    plank.position.y = 0.45; plank.castShadow = plank.receiveShadow = true;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.42, 0.26), surface('oak', { color: 0x9c7646 }));
    legs.position.y = 0.21; legs.castShadow = legs.receiveShadow = true;
    g.add(plank, legs);
    PROPS.forEach((name, i) => {
      const p = makeProp(name);
      const x = (i - 2.5) * 0.165;
      const lie = { tablet: [-Math.PI / 2 + 0.25, 0], folder: [-Math.PI / 2 + 0.25, 0], phone: [-Math.PI / 2 + 0.25, Math.PI], camera: [0, 0.3], tape: [0, 0.6], trowel: [0, -0.4] }[name];
      p.rotation.set(lie[0], lie[1], 0);
      g.add(p);
      p.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(p);
      p.position.set(x, 0.475 - b.min.y, 0);
      tags.push({ obj: p, y: 0.2, text: name });
    });
    return {
      root: g, box: new THREE.Box3(new THREE.Vector3(-0.5, 0.42, -0.17), new THREE.Vector3(0.5, 0.6, 0.17)),
      pose: { pitch: 26, fill: 1.05, lift: 0.5 }, posePortrait: { fill: 0.92 },
      note: 'The hand props: tablet, permit folder, phone, camera, tape measure, trowel (makeProp).',
      onShow: () => labels.set(tags.map((t) => ({ ...t, y: 0.12 }))), onHide: () => labels.clear(),
    };
  }, { label: 'Props' });

  // phone size: figures about 70 px tall, mixed order, no labels. The camera distance is solved for 70 px.
  api.variant('phone-size', () => {
    const { g, figs } = buildLineup({ order: ['austin', 'crew', 'mariia', 'chopper', 'stan', 'angelo'], gap: 0.75,
                                      stagger: [0.2, -0.3, 0.1, 0.35, -0.15, 0.25], yaw: [0.3, -0.2, 0.15, 0.5, -0.35, 0.1].map((x) => x) });
    const want = 70;
    const measure = () => {
      const a = {}, b = {}, v = new THREE.Vector3();
      return figs.filter((f) => f.userData.mini.height).map((f) => {
        f.updateWorldMatrix(true, false);
        stage.toScreen(f.getWorldPosition(v), a);
        stage.toScreen(f.localToWorld(v.set(0, f.userData.mini.height, 0)), b);
        return { who: f.userData.mini.who, px: +Math.abs(a.y - b.y).toFixed(1) };
      });
    };
    const wantDist = () => (1.75 * stage.height) / (want * 2 * Math.tan(rad((api.rest && api.rest.fov) || 30) / 2));
    const fit = () => {
      rig.set({ ...api.rest, dist: wantDist(), pitch: 12, anchor: [0, -0.25] }, true);
      api.world.fit(rig.restCamera(rig.pose));
    };
    return {
      root: g, box: new THREE.Box3(new THREE.Vector3(-2.2, 0, -0.5), new THREE.Vector3(2.2, 1.85, 0.5)),
      note: '',
      onShow: () => { labels.clear(); fit(); minis.wake(); },
      // the host re-frames on resize: put the 70 px distance back whenever the framing drifts from it
      tick: () => { if (api.rest && Math.abs(rig.pose.dist - wantDist()) > 0.05) { fit(); stage.invalidate(); } return false; },
      views: { fit, px: () => log('phone-size', { canvas: [stage.width, stage.height], figures: measure(), calls: stage.calls, tris: stage.tris }) },
    };
  }, { label: 'Phone size' });

  // paint-in: each figure starts as an ink drawing and takes its wash in turn
  api.variant('paint-in', () => {
    const { g, figs, tags } = buildLineup();
    const tops = figs.filter((f) => f.parent === g);
    let t = api.motion ? 0 : 1, playing = api.motion, hold = 0;
    const apply = () => {
      tops.forEach((f, i) => setWash(f, clamp(t * (tops.length + 1.5) - i, 0, 1)));
      stage.invalidate();
    };
    apply();
    return {
      root: g, box: new THREE.Box3(new THREE.Vector3(-1.75, 0, -0.3), new THREE.Vector3(1.75, 1.9, 0.3)),
      pose: { pitch: 8, fill: 1.25, lift: 0.5 }, posePortrait: { fill: 1.02 },
      note: 'Paint-in: each figure is drawn in ink first, then painted (setWash).',
      onShow: () => { labels.set(tags); if (api.motion) { t = 0; hold = 0; playing = true; } apply(); },
      onHide: () => labels.clear(),
      views: { t: (x = 1) => { playing = false; t = clamp(x); apply(); } },
      tick: (dt) => {
        if (!playing) return false;
        if (t >= 1) { hold += dt; if (hold > 2) { t = 0; hold = 0; } apply(); return true; }
        t = Math.min(1, t + dt / 5); apply(); return true;
      },
    };
  }, { label: 'Paint-in' });

  // material 'standard' (stock MeshStandardMaterial, for a scene that is not drawn by the engine, like Our
  // Process). Stock materials may not enter stage.scene, so this check draws them in stage.overlay, with lights.
  api.variant('standard', () => {
    const holder = new THREE.Group();                          // empty in the scene; the figures live in the overlay
    const ov = new THREE.Group();
    ov.add(new THREE.HemisphereLight(0xfff6e8, 0x8a8f7a, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(-2, 4, 3); ov.add(sun);
    const order = ['angelo', 'stan', 'austin', 'mariia', 'crew'];
    order.forEach((who, i) => {
      const f = reg(makeMini(who, { ...SIGNATURE[who], material: 'standard', idle: false }));
      f.position.x = (i - 2) * 0.62;
      if (who === 'angelo') { const d = makeDog('dante', { pose: 'held', material: 'standard', idle: false }); holdDante(f, d); }
      ov.add(f);
    });
    const ch = makeDog('chopper', { pose: 'sit', material: 'standard', idle: false }); ch.position.set(1.65, 0, 0); ov.add(ch);
    return {
      root: holder, box: new THREE.Box3(new THREE.Vector3(-1.5, 0, -0.3), new THREE.Vector3(1.9, 1.9, 0.3)),
      pose: { pitch: 6, fill: 1.2 }, posePortrait: { fill: 1.0 },
      note: "material: 'standard' (stock three.js materials, drawn in the overlay for this check only).",
      onShow: () => { stage.overlay.add(ov); stage.invalidate(); }, onHide: () => { stage.overlay.remove(ov); },
    };
  }, { label: 'Standard' });

  // QA: amber markers parented to the arm bones (CPU transforms) over the skinned (GPU) arm
  api.variant('debug', () => {
    const g = new THREE.Group();
    ['stand', 'wave', 'hold-tablet', 'hold-phone'].forEach((pose, i) => {
      const f = reg(makeMini('stan', { pose, idle: false }));
      f.position.x = (i - 1.5) * 0.8;
      for (const b of ['elbowR', 'handR', 'elbowL', 'handL']) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), surface('membrane', { color: b.endsWith('R') ? 0xffbb2f : 0x037887 }));
        f.userData.mini.parts.bones[b].add(m);
      }
      g.add(f);
    });
    return { root: g, box: new THREE.Box3(new THREE.Vector3(-1.5, 0, -0.3), new THREE.Vector3(1.5, 1.9, 0.3)), pose: { pitch: 4, fill: 1.1 } };
  }, { label: 'Debug' });

  api.view('ink', (v = 1) => stage.pipe.setInk(v));
  api.view('wake', () => minis.wake());
  api.view('clean', () => { labels.clear(); api.note(''); });                       // for stills: no labels, no note
  // QA: is the render loop running (idles playing) or asleep?
  api.view('loop', (tag = '') => log('loop', { at: tag, running: !!stage.running, tier: stage.tier, motion: api.motion, t: +stage.time.toFixed(2) }));
  // QA: where the right arm's joints are, in each visible figure's own space
  api.view('bones', () => {
    const out = [], v = new THREE.Vector3();
    for (const f of minis.list) {
      const m = f.userData.mini;
      if (!m.parts.bones || !m.parts.bones.handR || !f.parent || !f.parent.visible) continue;
      f.updateMatrixWorld(true);
      const P = (b) => { m.parts.bones[b].getWorldPosition(v); f.worldToLocal(v); return v.toArray().map((x) => +x.toFixed(3)); };
      out.push({ who: m.who, pose: m.pose, sh: P('shoulderR'), el: P('elbowR'), ha: P('handR') });
    }
    log('bones', { out });
  });
}
