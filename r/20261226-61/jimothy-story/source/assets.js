// Loads the Blender-made models and hands out painted copies.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { paintGeometry } from './npr.js';

const loader = new GLTFLoader();

export function loadGLB(url, onProgress) {
  return new Promise((resolve, reject) => loader.load(url, resolve, onProgress, reject));
}

// Give every mesh under root the painted attributes and one wash material.
export function paintTree(root, material) {
  root.traverse((o) => {
    if (o.isMesh) {
      paintGeometry(o.geometry);
      o.material = material;
      o.frustumCulled = false; // animated by bones: the rest-pose bounds would lie
    }
  });
  return root;
}

// A library of static models: name -> geometry (already painted), with its bounds.
export class PropLibrary {
  constructor() { this.geo = new Map(); this.box = new Map(); }
  add(gltf) {
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      paintGeometry(g);
      g.computeBoundingBox(); g.computeBoundingSphere();
      this.geo.set(o.name, g);
      this.box.set(o.name, g.boundingBox.clone());
    });
  }
  has(name) { return this.geo.has(name); }
  names() { return [...this.geo.keys()]; }
  mesh(name, material) {
    const g = this.geo.get(name);
    if (!g) throw new Error('No model named ' + name);
    const m = new THREE.Mesh(g, material);
    m.name = name;
    return m;
  }
  // Many copies of one model in a single draw call.
  instanced(name, material, matrices) {
    const g = this.geo.get(name);
    if (!g) throw new Error('No model named ' + name);
    const im = new THREE.InstancedMesh(g, material, matrices.length);
    for (let i = 0; i < matrices.length; i++) im.setMatrixAt(i, matrices[i]);
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    im.name = name;
    return im;
  }
  size(name) { const b = this.box.get(name); return b ? b.getSize(new THREE.Vector3()) : new THREE.Vector3(); }
}

// Small seeded generator so every run of a chapter lays out the same street.
export function rng(seed) {
  let a = (seed >>> 0) || 1;
  const f = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.int = (lo, hi) => Math.floor(f.range(lo, hi + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length) % arr.length];
  f.chance = (p) => f() < p;
  return f;
}
