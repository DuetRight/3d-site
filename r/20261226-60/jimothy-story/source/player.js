// Jimothy: three lanes, a hop, a tuck-and-roll, and the clips that were keyed in Blender.
import * as THREE from 'three';
import { paintTree } from './assets.js';

export const LANE = 1.6;
const G = 25, V0 = 8.7;          // jump: about 1.5 m high, 0.7 s in the air
const ROLL_T = 0.62;
export const SIZE = 0.74;        // the Blender model is a metre tall; in the street he is knee-high

export class Player {
  constructor(gltf, material, blobMaterial) {
    this.root = new THREE.Group();
    this.model = paintTree(gltf.scene, material);
    this.model.scale.setScalar(SIZE);
    this.root.add(this.model);
    this.mixer = new THREE.AnimationMixer(this.model);
    this.actions = {};
    for (const c of gltf.animations) this.actions[c.name] = this.mixer.clipAction(c);
    this.current = null;
    const g = new THREE.PlaneGeometry(1.5, 1.5); g.rotateX(-Math.PI / 2);
    this.blob = new THREE.Mesh(g, blobMaterial);
    this.blob.renderOrder = 2;
    this.reset(0);
  }

  reset(d = 0) {
    this.d = d; this.x = 0; this.y = 0; this.vy = 0; this.lane = 0;
    this.air = false; this.rollT = 0; this.queuedRoll = false; this.buffer = 0; this.bufferKind = null;
    this.hitT = 0; this.invuln = 0; this.shield = false; this.yaw = 0; this.ground = 0;
    this.locked = false; this.sway = 0;
    this.play('Run', 0);
  }

  get rolling() { return this.rollT > 0; }
  get height() { return (this.rolling ? 0.6 : 1.0) * SIZE; }

  play(name, fade = 0.12, o = {}) {
    const a = this.actions[name];
    if (!a) return;
    if (this.current === a && !o.restart) { a.setEffectiveTimeScale(o.ts ?? a.getEffectiveTimeScale()); return; }
    a.reset(); a.enabled = true;
    a.setEffectiveTimeScale(o.ts ?? 1); a.setEffectiveWeight(1);
    if (o.once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else { a.setLoop(THREE.LoopRepeat, Infinity); a.clampWhenFinished = false; }
    if (this.current && this.current !== a && fade > 0) a.crossFadeFrom(this.current, fade, false);
    else if (this.current && this.current !== a) this.current.stop();
    a.play();
    this.current = a; this.clip = name;
  }

  steer(dir) {
    if (this.locked) return false;
    const n = Math.max(-1, Math.min(1, this.lane + dir));
    if (n === this.lane) return false;
    this.lane = n;
    return true;
  }

  jump() {
    if (this.locked) return false;
    if (this.air) { this.buffer = 0.14; this.bufferKind = 'jump'; return false; }
    this.rollT = 0; this.queuedRoll = false;
    this.air = true; this.vy = V0;
    this.play('Jump', 0.06, { once: true, restart: true, ts: 0.667 / (2 * V0 / G) });
    return true;
  }

  roll() {
    if (this.locked) return false;
    if (this.air) { this.vy = Math.min(this.vy, -15); this.queuedRoll = true; return true; }
    if (this.rollT > 0.25) return false;
    this.startRoll();
    return true;
  }

  startRoll() {
    this.rollT = ROLL_T; this.queuedRoll = false;
    this.play('Roll', 0.05, { restart: true, ts: 0.8 / ROLL_T });
  }

  bump() {
    this.hitT = 0.55; this.rollT = 0; this.queuedRoll = false;
    this.play('Hit', 0.05, { once: true, restart: true });
  }

  // returns 'land' on the frame he touches down
  update(dt, speed, groundY) {
    let ev = null;
    this.ground = groundY;
    const tx = this.lane * LANE;
    const dx = tx - this.x;
    this.x += dx * (1 - Math.exp(-dt * 15));
    if (Math.abs(tx - this.x) < 0.002) this.x = tx;
    this.sway += ((dx > 0.02 ? 1 : dx < -0.02 ? -1 : 0) * Math.min(1, Math.abs(dx) * 1.6) - this.sway) * (1 - Math.exp(-dt * 12));

    if (this.air) {
      this.vy -= G * dt;
      this.y += this.vy * dt;
      if (this.y <= groundY) {
        this.y = groundY; this.air = false; this.vy = 0; ev = 'land';
        if (this.queuedRoll) this.startRoll();
        else if (this.buffer > 0 && this.bufferKind === 'jump') { this.buffer = 0; this.jump(); }
        else if (this.hitT <= 0) this.play('Run', 0.1);
      }
    } else {
      this.y = groundY;
    }
    if (this.buffer > 0) this.buffer -= dt;
    if (this.rollT > 0) {
      this.rollT -= dt;
      if (this.rollT <= 0 && !this.air && this.hitT <= 0) this.play('Run', 0.1);
    }
    if (this.hitT > 0) {
      this.hitT -= dt;
      if (this.hitT <= 0 && !this.air && this.rollT <= 0) this.play('Run', 0.15);
    }
    if (this.invuln > 0) this.invuln -= dt;
    if (this.clip === 'Run') this.current.setEffectiveTimeScale(Math.max(0.5, speed / 8.2));
    if (this.clip === 'Walk') this.current.setEffectiveTimeScale(Math.max(0.4, speed / 2.2));

    this.root.position.set(this.x, this.y, -this.d);
    this.root.rotation.set(0, this.yaw - this.sway * 0.28, -this.sway * 0.16);
    // he blinks while he shakes off a bump
    this.model.visible = !(this.invuln > 0 && Math.floor(this.invuln * 11) % 2 === 1);
    this.mixer.update(dt);

    const lift = Math.max(0, this.y - groundY);
    const s = SIZE * (1.0 - Math.min(0.45, lift * 0.28));
    this.blob.position.set(this.x, groundY + 0.03, -this.d + 0.05);
    this.blob.scale.set(s, 1, s);
    return ev;
  }
}
