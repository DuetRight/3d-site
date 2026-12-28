// Real light and real rooms: photographed surroundings (Poly Haven, CC0) that metal and glass mirror, and that stand blurred behind things.
import * as THREE from 'three';
import { EXRLoader } from '../lib/EXRLoader.js';
import { V, S } from './world.js';
export async function loadEnv(base, names, renderer, ext = '.exr.json') {
  const L = new EXRLoader(), pm = new THREE.PMREMGenerator(renderer), out = {};
  const raw = await Promise.all(names.map((n) => L.loadAsync(base + n + ext)));
  names.forEach((n, i) => { const t = raw[i]; t.mapping = THREE.EquirectangularReflectionMapping; const d = t.image.data, half = d instanceof Uint16Array; let s = 0, k = 0, l = 0; for (let j = 0; j < d.length; j += 4 * 97) { const f = (q) => half ? THREE.DataUtils.fromHalfFloat(d[j + q]) : d[j + q], y = f(0) * .3 + f(1) * .6 + f(2) * .1; s += Math.min(6, y); l += Math.min(300, y); k++; } const pmt = pm.fromEquirectangular(t).texture; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; out[n] = { map: t, env: pmt, mean: s / k, lum: l / k }; });
  pm.dispose(); return out;
}
/** A room in soft focus around a thing. It appears as the camera arrives. */
export function backdrop(e, R, o = {}) {
  const u = { t: { value: e.map }, k: { value: (o.k ?? .5) / Math.max(e.mean, .02) * .3 }, a: { value: 1 }, turn: { value: o.turn ?? 0 }, lod: { value: o.lod ?? 3.2 }, tint: { value: V(...(o.tint || [1, 1, 1])) }, y0: { value: o.y0 ?? 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 32), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, transparent: true, depthWrite: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform sampler2D t;uniform float k,a,turn,lod,y0;uniform vec3 tint;vec3 rd(vec3 n){vec2 q=vec2(atan(n.z,n.x)/6.2831853+.5+turn,asin(clamp(n.y,-1.,1.))/3.14159265+.5);return min(textureLod(t,q,lod).rgb,vec3(6.));}void main(){vec3 n=normalize(d+vec3(0.,y0,0.));vec3 c=rd(n)*.4;for(int i=0;i<6;i++){float g=float(i)*1.0472;c+=rd(normalize(n+vec3(cos(g),sin(g*1.7)*.8,sin(g))*.012*lod))*.1;}gl_FragColor=vec4(c*k*tint,a);}` }));
  m.renderOrder = -50; m.frustumCulled = false; m.userData.R = R; m.onBeforeRender = (r, s, cam) => { u.a.value = S(R * (o.f1 ?? 1.9), R * (o.f0 ?? 1.05), cam.position.distanceTo(m.getWorldPosition(_p))) * (m.userData.a ?? 1); m.material.uniformsNeedUpdate = true; }; return m;
}
const _p = V();
export async function loadEarth(base, low) { const L = new THREE.TextureLoader(), o = {}; await Promise.all(['day', 'night', 'clouds', 'relief'].map(async (n) => { const t = await L.loadAsync(base + n + (low ? '-s' : '') + '.webp'); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; if (n === 'day' || n === 'night') t.colorSpace = THREE.SRGBColorSpace; o[n] = t; })); return o; }
