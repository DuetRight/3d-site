// js/page-quiz.js: interactive 3D Watercolor Bathroom Style Explorer (r/20261213-1).
// Loaded only by DR.scene when WebGL2 is available; js/ui-quiz.js owns the HTML state and dispatches
// CustomEvent('dr:quiz', { detail: { state, view, snap } }) on the quiz story section.
import { THREE, motionOK } from './kit.js?v=5ce0975c';
import { NprStage, CameraRig, lookAround, bootNpr } from './npr-stage.js?v=a181e268';
import { seedWash } from './npr.js?v=3e922e6c';
import { pnwWorld } from './world.js?v=5619d29e';
import { makeShower, bindShower } from './shower-kit.js?v=f1312d0d';
import { addShowerCraft, setShowerHardware } from './craft-props.js?v=0eb14605';

export const DEFAULT_STATE = Object.freeze({
  finish: 'subway',
  threshold: 'curbless',
  enclosure: 'glass',
  head: 'rain',
  comfort: 'standard',
  hardware: 'brass',
  niche: true,
  peel: false,
});

export const VIEWS = Object.freeze({
  front:  { yaw: 14,  pitch: 12, fill: 0.88 },
  detail: { yaw: -22, pitch: 16, fill: 0.90 },
  layers: { yaw: 36,  pitch: 24, fill: 0.88 },
});

const MAX_CACHE = 8;

export function normalizeState(raw = {}, fallback = DEFAULT_STATE) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const fb = fallback || DEFAULT_STATE;
  return {
    finish: s.finish === 'microcement' ? 'microcement' : s.finish === 'subway' ? 'subway' : fb.finish,
    threshold: s.threshold === 'tub' || s.threshold === 'curb' || s.threshold === 'curbless' ? s.threshold : fb.threshold,
    enclosure: s.enclosure === 'pony' ? 'pony' : s.enclosure === 'glass' ? 'glass' : fb.enclosure,
    head: s.head === 'wallArm' ? 'wallArm' : s.head === 'rain' ? 'rain' : fb.head,
    comfort: s.comfort === 'accessible' ? 'accessible' : s.comfort === 'standard' ? 'standard' : fb.comfort,
    hardware: ['brass', 'black', 'nickel'].includes(s.hardware) ? s.hardware : fb.hardware ?? DEFAULT_STATE.hardware,
    niche: typeof s.niche === 'boolean' ? s.niche : fb.niche ?? DEFAULT_STATE.niche,
    peel: typeof s.peel === 'boolean' ? s.peel : !!fb.peel,
  };
}

export function normalizeView(raw, fallback = 'front') {
  return typeof raw === 'string' && Object.hasOwn(VIEWS, raw) ? raw : fallback;
}

export function optionsForState(state) {
  const s = normalizeState(state);
  const accessible = s.comfort === 'accessible';
  const common = {
    finish: s.finish,
    tileLay: 'offset',   // subway tile is drawn offset here (Angelo, 2026-12-21); other pages keep the kit's stacked default
    head: s.head,
    grabBar: accessible,
    handShower: accessible ? true : s.head === 'rain',
    niche: s.niche,
    cut: { valve: 'low' },
    apron: { front: 0.55, side: 0.42 },
  };
  if (s.threshold === 'tub') {
    return { preset: 'tub', ...common };
  }
  const isPony = s.enclosure === 'pony';
  return {
    preset: isPony ? 'alcovePony' : 'alcoveGlass',
    drain: 'linear',
    enclosure: isPony ? 'pony' : 'glass',
    threshold: s.threshold === 'curb' ? 'curb' : 'curbless',
    ...common,
  };
}

function configKey(state) {
  // The cutout changes wall geometry. Finishes are live vertex colours on the same kit.
  const enclosure = state.threshold === 'tub' ? '' : state.enclosure;
  return [state.threshold, enclosure, state.finish, state.head, state.comfort, state.niche].join('|');
}

if (typeof document !== 'undefined') {
  const section = document.querySelector('[data-quiz-story]') || document.querySelector('.quiz-story');
  const stageEl = section ? (section.querySelector('.stage[data-stage="quiz"]') || section.querySelector('.stage')) : null;
  const canvas = stageEl ? stageEl.querySelector('canvas') : null;

  if (section && stageEl && canvas) {
    const isPhone = () => {
      const DR = window.DR;
      return typeof DR?.phone === 'function' ? DR.phone() : window.matchMedia('(max-width: 760px)').matches;
    };

    bootNpr(canvas, () => {
      const stage = new NprStage(canvas, {
        fov: 26,
        near: 0.15,
        far: 300,
        sun: { dir: [-0.35, 0.82, 0.5], radius: 3.8, center: [0, 1.0, 0] },
        dprCaps: { high: 2, mid: 1.5, low: 1 },
      });

      const root = new THREE.Group();
      root.name = 'quiz-showers';
      stage.scene.add(root);

      const world = pnwWorld(stage, {
        footprint: { x: 0, z: 0, rx: 1.65, rz: 1.35 },
        plants: false,
        tufts: false,
        firs: false,
      });

      const initialDr = window.__dr || {};
      let currentState = normalizeState(initialDr.state, DEFAULT_STATE);
      let currentView = normalizeView(initialDr.view, 'front');
      let active = null;

      // Bounded LRU cache (max 8 built shower configs). Map iteration order tracks recency.
      const cache = new Map();

      function disposeEntry(entry) {
        if (!entry) return;
        const { group, kit, updater } = entry;
        if (updater) {
          const idx = stage.updaters.indexOf(updater);
          if (idx >= 0) stage.updaters.splice(idx, 1);
        }
        if (kit) kit.stage = null;
        root.remove(group);
        const geos = new Set();
        const mats = new Set();
        group.traverse((obj) => {
          if (obj.isInstancedMesh) obj.dispose();
          if (obj.geometry) geos.add(obj.geometry);
          if (obj.userData && obj.userData.spareGeo) geos.add(obj.userData.spareGeo);
          if (obj.userData && obj.userData.nprHull) return; // hull material is shared in npr.js
          const list = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
          for (const m of list) {
            // shower-kit FINISH.* materials are shared across builds (userData.npr === true).
            // Dispose per-shower custom materials (e.g. spray-damp glowDecal ShaderMaterial).
            if (m && (m.userData?.craft || !m.userData?.npr)) mats.add(m);
          }
        });
        for (const g of geos) g.dispose();
        for (const m of mats) m.dispose();
      }

      function getOrBuild(state) {
        const key = configKey(state);
        if (cache.has(key)) {
          const hit = cache.get(key);
          cache.delete(key);
          cache.set(key, hit);
          return hit;
        }
        while (cache.size >= MAX_CACHE) {
          let evicted = false;
          for (const [oldKey, oldEntry] of cache) {
            if (oldEntry !== active) {
              cache.delete(oldKey);
              disposeEntry(oldEntry);
              evicted = true;
              break;
            }
          }
          if (!evicted) break;
        }
        const shower = makeShower(optionsForState(state));
        const { W, D } = shower.userData.kit;
        addShowerCraft(shower.userData.kit, { hardware: state.hardware, warmer: state.niche });
        shower.position.set(-W / 2, 0.12, -D / 2);
        root.add(shower);
        const before = stage.updaters.length;
        const kit = bindShower(stage, shower);
        const updater = stage.updaters.length > before ? stage.updaters[stage.updaters.length - 1] : null;
        seedWash(shower);
        const entry = { key, group: shower, kit, updater };
        cache.set(key, entry);
        return entry;
      }

      const initPose = VIEWS[currentView];
      const rig = new CameraRig(stage, { yaw: initPose.yaw, pitch: initPose.pitch });
      const boundsBox = new THREE.Box3();
      const pivotVec = new THREE.Vector3();

      function freeRect() {
        const W = stage.width, H = stage.height;
        const pad = W < 520 ? 10 : 16;
        let x0 = pad, x1 = W - pad, y0 = pad, y1 = H - pad;
        const sr = stageEl.getBoundingClientRect();
        const bar = stageEl.querySelector('[data-quiz-views], .quiz-views, .stage-ui [role="toolbar"]');
        if (bar) {
          const pr = bar.getBoundingClientRect();
          if (pr.height > 0 && pr.top - sr.top > H * 0.5) {
            y1 = Math.min(y1, pr.top - sr.top - 8);
          }
        }
        if (!isPhone()) {
          const beatsEl = section.querySelector('.beats');
          if (beatsEl) {
            const br = beatsEl.getBoundingClientRect();
            const overlapsLeft = br.width > 0 && br.width < W * 0.7
              && br.left <= sr.left + 20 && br.right > sr.left + 80
              && br.top < sr.bottom && br.bottom > sr.top;
            if (overlapsLeft) {
              x0 = Math.min(W * 0.58, br.right - sr.left + 24);
              y0 = Math.max(y0, 48);
            }
          }
        }
        return { x0, y0, x1: Math.max(x0 + 1, x1), y1: Math.max(y0 + 1, y1) };
      }

      function frameView(viewName, snap = false) {
        if (stage.disposed || !active) return;
        const v = VIEWS[normalizeView(viewName, 'front')];
        active.kit.box(boundsBox);
        if (boundsBox.isEmpty()) boundsBox.setFromObject(active.group);
        if (boundsBox.isEmpty()) return;
        const pose = rig.fitPose(boundsBox, freeRect(), { yaw: v.yaw, pitch: v.pitch, fill: v.fill });
        rig.set(pose, !!snap);
        boundsBox.getCenter(pivotVec);
        pivotVec.y = 0;
        world.fit(rig.restCamera(pose), { pivot: pivotVec });
      }

      function apply(nextState, nextView, { snap = false } = {}) {
        if (stage.disposed) return;
        const prevView = currentView, prevPeel = currentState.peel;
        currentState = normalizeState(nextState, currentState);
        currentView = normalizeView(nextView, currentView);
        const entry = getOrBuild(currentState);
        setShowerHardware(entry.kit, currentState.hardware);
        // A colour change keeps the reader's orbit and any peel in progress.
        if (entry === active && prevView === currentView && prevPeel === currentState.peel) {
          stage.invalidate();
          return;
        }
        if (active && active !== entry && active.kit) {
          active.kit.setPeel(active.kit.peel > 0.5 ? 1 : 0, { snap: true });
        }
        active = entry;
        for (const e of cache.values()) {
          e.group.visible = e === active;
        }
        const kit = active.kit;
        const snapMotion = !!snap || !motionOK() || stage.tier === 'low';
        const wantPeel = !!currentState.peel;
        // The return and the rail both need a finished supporting wall.
        if (kit.parts.niche) kit.parts.niche.visible = !wantPeel;
        if (wantPeel || kit.peel > 0 || kit.build !== 'finish') {
          kit.setPeel(wantPeel ? 1 : 0, { snap: snapMotion });
          if (kit.setBuild) kit.setBuild(wantPeel ? 'membrane' : 'finish');
        }
        frameView(currentView, snapMotion);
        stage.shadowsDirty();
        stage.invalidate();
      }

      const hint = stageEl.querySelector('.drag-hint');
      lookAround(rig, canvas, { drag: true, touchDrag: true, maxYaw: 24, hint });

      stage.onResize = () => {
        if (stage.disposed) return;
        if (isPhone()) stage.look.deckle.set(5, 8, 5, 5);
        else stage.look.deckle.set(10, 12, 12, 10);
        frameView(currentView, true);
      };

      const onQuiz = (e) => {
        if (stage.disposed) return;
        const d = (e && e.detail) || {};
        apply(d.state || currentState, d.view || currentView, { snap: !!d.snap });
      };
      const onHide = (e) => {
        if (!e.persisted) stage.dispose();
      };

      section.addEventListener('dr:quiz', onQuiz);
      window.addEventListener('pagehide', onHide);

      stage.onDispose(() => {
        section.removeEventListener('dr:quiz', onQuiz);
        window.removeEventListener('pagehide', onHide);
        for (const entry of cache.values()) disposeEntry(entry);
        cache.clear();
        active = null;
      });

      world.ready.then(() => {
        if (stage.disposed) return;
        stageEl.classList.add('is-live');
      });

      apply(currentState, currentView, { snap: true });
      stage.resize();

      Object.assign(window.__dr ||= {}, { stage, rig, world, ready: world.ready });
      return stage;
    });
  }
}
