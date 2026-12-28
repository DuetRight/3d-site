// Real surfaces: every one is a scan (Poly Haven, ambientCG, both CC0), laid on from three sides so nothing stretches.
import * as THREE from 'three';
import { C } from './world.js';
const T = {}, META = {}; let S0 = 1024;
const white = () => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 0]), 1, 1); t.needsUpdate = true; return t; };
/** Reads the grey pack (light, height, second colour) into one picture: light, slope x, slope y, second colour. */
export async function loadSurf(base, names, low) {
  S0 = low ? 512 : 1024; Object.assign(META, await fetch(base + 'surf.json').then((r) => r.json()));
  await Promise.all(names.map(async (n) => { const im = await createImageBitmap(await fetch(base + n + '.webp').then((r) => { if (!r.ok) throw new Error(n); return r.blob(); })), h = im.height, S = Math.min(S0, h), c = document.createElement('canvas'); c.width = S * 3; c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, h, h, 0, 0, S, S); x.drawImage(im, h, 0, h, h, S, 0, S, S); x.drawImage(im, h * 2, 0, h / 2, h / 2, S * 2, 0, S, S); const d = x.getImageData(0, 0, S * 3, S).data, o = new Uint8Array(S * S * 4), M = META[n], k = M.h / 255 * S / M.s / 8, E = (v) => { const a = Math.sign(v) * Math.sqrt(Math.min(1, Math.abs(v * k) / 2)); return 127.5 + 127.5 * a; }, w = S * 3, H = (i, j) => d[(((j + S) % S) * w + S + ((i + S) % S)) * 4];
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const q = (j * S + i) * 4; o[q] = d[(j * w + i) * 4]; const gx = (H(i + 1, j) - H(i - 1, j)) * 2 + H(i + 1, j + 1) - H(i - 1, j + 1) + H(i + 1, j - 1) - H(i - 1, j - 1), gy = (H(i, j + 1) - H(i, j - 1)) * 2 + H(i + 1, j + 1) - H(i + 1, j - 1) + H(i - 1, j + 1) - H(i - 1, j - 1); o[q + 1] = E(gx); o[q + 2] = E(gy); o[q + 3] = d[(j * w + S * 2 + i) * 4]; }
    const t = new THREE.DataTexture(o, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; T[n] = t; im.close && im.close(); }));
}
const FRAG = `uniform mat3 normalMatrix;uniform sampler2D sfT;uniform vec3 sfA;uniform vec4 sfK;uniform vec3 sfM;varying vec3 sfP,sfN;vec3 sfG;vec4 sfC;float sfH(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float sfV(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(sfH(i),sfH(i+vec3(1,0,0)),f.x),mix(sfH(i+vec3(0,1,0)),sfH(i+vec3(1,1,0)),f.x),f.y),mix(mix(sfH(i+vec3(0,0,1)),sfH(i+vec3(1,0,1)),f.x),mix(sfH(i+vec3(0,1,1)),sfH(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec2 sfD(vec2 v){v=v*2.-1.;return v*abs(v)*2.;}
void sfRead(){vec3 n=normalize(sfN),w=pow(abs(n),vec3(6.));w/=w.x+w.y+w.z;vec3 p=sfP*sfK.x;vec4 a=vec4(0.);vec3 g=vec3(0.);
 if(w.x>.02){vec4 t=texture2D(sfT,SW(p.zy)+.37);a+=t*w.x;vec2 s=SW(sfD(t.gb));g+=vec3(0.,s.y,s.x)*w.x;}
 if(w.y>.02){vec4 t=texture2D(sfT,SW(p.xz)+.71);a+=t*w.y;vec2 s=SW(sfD(t.gb));g+=vec3(s.x,0.,s.y)*w.y;}
 if(w.z>.02){vec4 t=texture2D(sfT,SW(p.xy));a+=t*w.z;vec2 s=SW(sfD(t.gb));g+=vec3(s.x,s.y,0.)*w.z;}
 sfC=a;sfG=-g*sfK.y;}
`;
let serial = 0;
/** o: color, accent, tile (how many of your units one picture covers), bump, contrast, rough, metal, grain ('x','y','z'), world, old (dirt in patches), extra (GLSL after the colour), pars, uniforms */
export function surf(name, o = {}) {
  const M = META[name] || { c: '#888888', a: '#888888', r: .7, m: 0, s: 1, h: .01 }, m = new THREE[o.physical ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial']({ color: o.color ?? M.c, roughness: o.rough ?? M.r, metalness: o.metal ?? M.m, envMapIntensity: o.env ?? 1, ...(o.mat || {}) });
  const vert = name === 'bark' || name === 'thatch', g = o.grain, pm = g === 'y' ? 'yxz' : g === 'z' ? 'zyx' : 'xyz', id = o.key || (o.extra || o.pars || o.vert ? 'x' + (++serial) : '');
  const u = { sfT: { value: T[name] || white() }, sfA: { value: C(o.accent ?? M.a) }, sfK: { value: new THREE.Vector4(1 / (o.tile ?? M.s), o.bump ?? 1, o.contrast ?? 1, o.old ?? .25) }, sfM: { value: new THREE.Vector3(o.accentK ?? .6, o.roughK ?? .25, o.macro ?? .9) }, ...(o.uniforms || {}) }; m.userData.u = u;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = 'varying vec3 sfP,sfN;\n' + (o.vpars || '') + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vert || '')).replace('#include <project_vertex>', `#include <project_vertex>
      {vec3 q=${o.rest ? 'position' : 'transformed'},n=normal;
      #ifdef USE_INSTANCING
       vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));q=q*sc+fract(float(gl_InstanceID)*vec3(.618,.755,.569))*7.;n/=sc;
      #endif
      ${o.world ? 'vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nq=(modelMatrix*wq).xyz;n=mat3(modelMatrix)*n;' : ''}
      sfP=q.${pm};sfN=n.${pm};}`);
    s.fragmentShader = FRAG.replaceAll('SW(', vert ? 'sfSw(' : '(').replace('uniform sampler2D sfT;', 'uniform sampler2D sfT;\nvec2 sfSw(vec2 v){return v.yx;}\n') + (o.pars || '') + '\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\nsfRead();float sfL=max(0.,1.+(sfC.r*2.-1.)*sfK.z);diffuseColor.rgb=mix(diffuseColor.rgb,sfA,sfC.a*sfM.x)*sfL;float sfO=sfV(sfP*sfM.z)*.65+sfV(sfP*sfM.z*3.7)*.35;diffuseColor.rgb*=1.-sfK.w*smoothstep(.35,.75,sfO);\n${o.extra || ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness+(sfC.r-.5)*-sfM.y+(sfO-.5)*sfM.y,.04,1.);\n' + (o.roughX || ''))
      .replace('#include <normal_fragment_maps>', `{vec3 q=sfG.${pm};vec3 nv=(${o.world ? 'mat3(viewMatrix)' : 'normalMatrix'}*q)*(length(q)/max(length(${o.world ? 'mat3(viewMatrix)' : 'normalMatrix'}*q),1e-5));normal=normalize(normal+nv-normal*dot(nv,normal));${o.normX || ''}}`)
      .replace('#include <emissivemap_fragment>', o.glow || ''); };
  m.customProgramCacheKey = () => 'sf' + pm + (vert ? 1 : 0) + (o.world ? 1 : 0) + (o.rest ? 1 : 0) + id; return m;
}
export const surfaces = T;
