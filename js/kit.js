// Shared parts: materials, drawn textures, small shape helpers.
import * as THREE from 'three';
import { C, V, NOISE } from './world.js';
export const DISPLAY = 'Marcellus, Georgia, serif', BODY = 'Figtree, system-ui, sans-serif';
export const std = (o) => new THREE.MeshStandardMaterial(o);
/** Emissive color far above white, so it blooms. */
export const lit = (hex, k = 3) => new THREE.MeshBasicMaterial({ color: C(hex).multiplyScalar(k) });
export function drawn(w, h, f, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; if (o.wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export const mesh = (g, m, p, r, s) => { const o = new THREE.Mesh(g, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); o.castShadow = o.receiveShadow = true; return o; };
/** Soft light along the outline, so dark shapes stay readable at night. */
export function rimmed(m, hex, k = 1, pw = 3) {
  m.userData.rim = { value: C(hex).multiplyScalar(k) };
  m.onBeforeCompile = (s) => { s.uniforms.uRim = m.userData.rim; s.uniforms.uPw = { value: pw }; s.fragmentShader = 'uniform vec3 uRim;uniform float uPw;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=uRim*pow(1.-saturate(dot(normalize(vViewPosition),normal)),uPw);\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'rim'; return m;
}
/** Flat panel of drawn light (text, cards). reveal runs left to right. */
export function panel(tex, w, h, k = 1.6) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: { t: { value: tex }, a: { value: 1 }, rev: { value: 2 }, k: { value: k }, warp: { value: 0 }, T: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 v;uniform float warp,T;void main(){v=uv;vec3 p=position;p.y+=sin(p.x*3.+T)*warp*.12;p.x*=1.+warp*(uv.y-.5)*.8;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader: 'varying vec2 v;uniform sampler2D t;uniform float a,rev,k,warp;void main(){vec4 c=texture2D(t,v);float e=smoothstep(rev,rev-.02,v.x);float ed=exp(-abs(v.x-rev)*60.)*step(v.x,rev);gl_FragColor=vec4(c.rgb*k*(1.+ed*3.),c.a*a*e);if(gl_FragColor.a<.004)discard;}' }));
  m.renderOrder = 12; m.userData.u = m.material.uniforms; return m;
}
export const textTex = (s, o = {}) => { const px = o.px || 90, f = `${o.w || 400} ${px}px ${o.font || DISPLAY}`; const q = document.createElement('canvas').getContext('2d'); q.font = f; const w = Math.ceil(q.measureText(s).width + px * .6), h = Math.ceil(px * 1.5); const t = drawn(w, h, (x) => { x.font = f; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = o.c || '#fff'; x.fillText(s, w / 2, h * .53); }); t.userData = { asp: w / h }; return t; };
export const text = (s, h, o = {}) => { const t = textTex(s, o); return panel(t, h * t.userData.asp, h, o.k || 1.6); };
export const flameMat = () => new THREE.ShaderMaterial({ uniforms: { T: { value: 0 }, s: { value: 0 }, k: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: 'varying vec2 v;void main(){v=uv;vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));vec3 w=(modelMatrix*vec4(0.,0.,0.,1.)).xyz+r*position.x*length(modelMatrix[0].xyz)+vec3(0.,position.y*length(modelMatrix[1].xyz),0.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader: 'varying vec2 v;uniform float T,s,k;' + NOISE + `void main(){vec2 p=vec2((v.x-.5)*2.,v.y);float n=fbm(vec3(p.x*1.6+s,p.y*2.1-T*1.7,T*.45+s))-.47;float n2=fbm(vec3(p.x*4.+s*3.,p.y*4.4-T*3.1,T*.8))-.47;
   p.x+=(n*1.1+n2*.35)*p.y*1.25;float w=.52*pow(clamp(1.-p.y,0.,1.),.62)*smoothstep(-.02,.16,p.y)+.02;float d=1.-abs(p.x)/w;d=clamp(d+n2*.7*p.y,0.,1.);float b=d*smoothstep(1.,.25,p.y+n*.55);
   vec3 c=mix(vec3(1.4,.13,.01),vec3(2.6,.85,.12),smoothstep(.1,.5,b));c=mix(c,vec3(3.2,2.1,.85),smoothstep(.5,.95,b));gl_FragColor=vec4(c*smoothstep(.02,.35,b)*k,1.);}` });
export { THREE, V, C };
