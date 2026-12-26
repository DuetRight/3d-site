// The street: ground tiles, rows of scenery, far layers, the landmark at the end, and the hour of the day.
import * as THREE from 'three';
import { makeWash, makeBlob, makeSky } from './npr.js';
import { rng } from './assets.js';

export const TILE = 24;
const SECTOR = 72;
const BEHIND = 36; // the street exists this far behind the start line, for the title view

const col = (h) => new THREE.Color(h);

export class World {
  constructor(shared, lib) {
    this.shared = shared;
    this.lib = lib;
    this.scene = new THREE.Scene();
    this.sky = makeSky(shared);
    this.scene.add(this.sky);
    this.mat = {
      prop: makeWash(shared),
      ground: makeWash(shared, { ink: 0.55, flecks: 0.5, mottle: 0.85 }),
      far: makeWash(shared, { ink: 0.45, flecks: 0.2, mottle: 0.7 }),
      actor: makeWash(shared, { actor: true, seed: 0.37 }),
      blob: makeBlob(shared, '#3b3550', 0.42),
    };
    this.mat.far.uniforms.uHaze = { value: new THREE.Vector2(260, 900) };
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.tiles = []; this.sectors = []; this.fars = []; this.movers = [];
    this.ch = null;
  }

  clear() {
    for (const o of [...this.group.children]) {
      this.group.remove(o);
      if (o.isInstancedMesh) o.dispose();
      o.traverse?.((c) => { if (c.isInstancedMesh) c.dispose(); });
    }
    this.tiles = []; this.sectors = []; this.fars = []; this.movers = [];
  }

  applyPalette(p) {
    const s = this.shared, k = this.sky.material.uniforms;
    k.uTop.value.set(p.top); k.uMid.value.set(p.mid); k.uLow.value.set(p.low);
    k.uCloud.value.set(p.cloud); k.uCloudAmt.value = p.cloudAmt; k.uStars.value = p.stars;
    k.uSunDir.value.set(...p.sun).normalize(); k.uSunColor.value.set(p.sunColor); k.uSunSize.value = p.sunSize;
    s.uLightDir.value.set(...p.light).normalize();
    s.uGlaze1.value.set(p.glaze1); s.uGlaze2.value.set(p.glaze2);
    s.uSkyTint.value.set(p.skyTint); s.uGroundTint.value.set(p.groundTint);
    s.uAmbient.value.set(p.ambient); s.uHazeColor.value.set(p.haze);
    s.uHaze.value.set(p.hazeDist[0], p.hazeDist[1]);
    s.uInk.value.set(p.ink); s.uGlowBoost.value = p.glow;
    this.mat.far.uniforms.uHaze.value.set(p.farHaze[0], p.farHaze[1]);
    this.mat.blob.uniforms.uColor.value.set(p.shadow || '#3b3550');
  }

  load(ch) {
    this.clear();
    this.ch = ch;
    this.applyPalette(ch.palette);
    const L = ch.length, lib = this.lib;
    this.nTiles = Math.ceil(L / TILE);

    for (let i = 0; i < 11; i++) {
      const m = lib.mesh(ch.ground, this.mat.ground);
      this.group.add(m);
      this.tiles.push(m);
    }

    // rows of scenery, bucketed by stretch of street and by model: one draw call each
    const buckets = new Map();
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
    const put = (model, x, y, d, yaw, sc) => {
      if (!lib.has(model)) return;
      const key = Math.floor((d + BEHIND) / SECTOR) + '|' + model;
      Q.setFromAxisAngle(UP, yaw); P.set(x, y, -d); S.set(sc, sc, sc);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(new THREE.Matrix4().compose(P, Q, S));
    };
    const endRows = L - (ch.rowsStop ?? 7.5);
    (ch.rows || []).forEach((row, ri) => {
      const R = rng((ch.seed || 1) * 131 + ri * 977);
      const base = row.side === 1 ? 0 : Math.PI;
      const from = row.from ?? -BEHIND + 6, to = Math.min(row.to ?? endRows, endRows);
      if (row.seq) {
        const back = Math.ceil((row.start - from) / row.pitch);
        let i = -back;
        const start = row.start - back * row.pitch;
        for (let d = start; d <= to; d += row.pitch, i++) {
          if (d < from) continue;
          const model = row.seq[((i % row.seq.length) + row.seq.length) % row.seq.length];
          put(model, row.side * row.x, row.y || 0, d, base + (row.rotR || 0), 1);
        }
      } else {
        let d = row.start ?? from;
        while (d <= to) {
          const model = R.pick(row.models);
          const x = row.side * R.range(row.x[0], row.x[1]);
          let yaw = row.spin ? R() * Math.PI * 2 : base + (row.rotR || 0);
          if (row.flip && R.chance(row.flip)) yaw += Math.PI;
          const sc = row.scale ? R.range(row.scale[0], row.scale[1]) : 1;
          const skip = row.gapAt && row.gapAt.some(([a, b]) => d > a && d < b);
          if (!skip) put(model, x, row.y || 0, d, yaw, sc);
          d += R.range(row.every[0], row.every[1]);
        }
      }
    });
    const sectorGroups = new Map();
    for (const [key, mats] of buckets) {
      const [si, model] = key.split('|');
      if (!sectorGroups.has(si)) {
        const g = new THREE.Group();
        g.userData.d0 = +si * SECTOR - BEHIND; g.userData.d1 = g.userData.d0 + SECTOR;
        sectorGroups.set(si, g); this.group.add(g); this.sectors.push(g);
      }
      sectorGroups.get(si).add(lib.instanced(model, this.mat.prop, mats));
    }

    // far layers ride along with the camera
    for (const f of ch.far || []) {
      if (!lib.has(f.model)) continue;
      const m = lib.mesh(f.model, this.mat.far);
      m.position.set(f.x || 0, f.y || 0, -f.dist);
      if (f.scale) m.scale.setScalar(f.scale);
      if (f.yaw) m.rotation.y = f.yaw;
      m.userData.dist = f.dist; m.userData.fixed = !!f.fixed; m.userData.d = f.d || 0;
      m.frustumCulled = false;
      this.group.add(m); this.fars.push(m);
    }

    // the landmark where the chapter ends
    const lm = ch.landmark;
    if (lm && lib.has(lm.model)) {
      const m = lib.mesh(lm.model, this.mat.prop);
      m.position.set(lm.x || 0, lm.y || 0, -L);
      m.frustumCulled = false;
      this.group.add(m);
      for (const e of lm.extras || []) {
        if (!lib.has(e.model)) continue;
        const x = lib.mesh(e.model, this.mat.prop);
        x.position.set(e.x, e.y || 0, -(L + e.dz));
        x.rotation.y = e.yaw || 0;
        if (e.scale) x.scale.setScalar(e.scale);
        this.group.add(x);
      }
    }
    // loose extras anywhere along the street
    for (const e of ch.extras || []) {
      if (!lib.has(e.model)) continue;
      const x = lib.mesh(e.model, this.mat.prop);
      x.position.set(e.x, e.y || 0, -e.d);
      x.rotation.y = e.yaw || 0;
      if (e.scale) x.scale.setScalar(e.scale);
      x.frustumCulled = false;
      this.group.add(x);
      // something that travels along the street (the monorail): speed in m/s, wraps around the runner
      if (e.speed) { x.userData.d = e.d; x.userData.speed = e.speed; x.userData.ahead = e.ahead ?? 230; x.userData.behind = e.behind ?? 90; this.movers.push(x); }
    }
    this._t = null;
  }

  // height of the path under Jimothy (the stairs at the end of chapter one, for example)
  heightAt(d) {
    const lm = this.ch && this.ch.landmark;
    if (!lm || !lm.ramp) return 0;
    const t = d - this.ch.length, [a, b] = lm.ramp;
    if (t <= a[0]) return a[1];
    if (t >= b[0]) return b[1];
    return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]);
  }

  update(d, camera, time) {
    const ch = this.ch;
    if (!ch) return;
    const k0 = Math.floor((d - 40) / TILE);
    this.tiles.forEach((m, i) => {
      const k = Math.max(k0, -2) + i;
      m.visible = k < this.nTiles;
      m.position.z = -k * TILE;
    });
    for (const g of this.sectors) g.visible = g.userData.d1 > d - 46 && g.userData.d0 < d + 215;
    const dt = this._t === null ? 0 : Math.min(0.1, Math.max(0, time - this._t));
    this._t = time;
    for (const m of this.movers) {
      const u = m.userData;
      u.d += u.speed * dt;
      if (u.d > d + u.ahead) u.d = d - u.behind;
      if (u.d < d - u.behind) u.d = d + u.ahead;
      m.position.z = -u.d;
    }
    for (const f of this.fars) f.position.z = f.userData.fixed ? -f.userData.d : camera.position.z - f.userData.dist;
    const b = ch.bend || { x: 0, y: 0, wave: 100 };
    this.shared.uBend.value.set(b.x * Math.sin(d / b.wave * 2.1 + (b.phase ?? 0.7)), b.y);
    this.shared.uTime.value = time;
  }
}
