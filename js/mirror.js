// Dark polished glass under things: one mirrored picture of the scene, softened, fading out at the edge.
import * as THREE from 'three';
import { V, S, clamp } from './world.js';
export function makeMirror(W, phone) {
  const cam = new THREE.PerspectiveCamera(), rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: phone ? 0 : 4 }), TM = new THREE.Matrix4(), floors = [];
  const u = { t: { value: rt.texture }, TM: { value: TM }, k: { value: 0 }, R: { value: 20 }, c: { value: V() }, px: { value: new THREE.Vector2() }, fogC: { value: new THREE.Color(0) }, fogK: { value: 0 }, soft: { value: 1 }, base: { value: new THREE.Color(.003, .006, .012) }, amt: { value: 1 } };
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: true,
    vertexShader: 'uniform mat4 TM;varying vec4 q;varying vec3 w;varying vec2 p;void main(){p=position.xz;vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;q=TM*a;gl_Position=projectionMatrix*viewMatrix*a;}',
    fragmentShader: `varying vec4 q;varying vec3 w;varying vec2 p;uniform sampler2D t;uniform float k,fogK,soft,amt;uniform vec2 px;uniform vec3 fogC,base;
     float h(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}
     void main(){vec3 v=cameraPosition-w;float d=length(v);v/=d;float r=length(p);vec2 s=q.xy/q.w;float a=h(gl_FragCoord.xy)*6.2832;vec3 c=vec3(0.);float wt=0.;
      for(int i=0;i<${phone ? 7 : 14};i++){float f=(float(i)+.5)/${phone ? '7.' : '14.'};float g=a+float(i)*2.39996;vec2 o=vec2(cos(g),sin(g)*2.2)*sqrt(f)*px*(2.+9.*soft);float b=1.-.5*f;c+=min(texture2D(t,s+o).rgb,vec3(12.))*b;wt+=b;}
      c/=wt;float fr=.14+.86*pow(1.-clamp(v.y,0.,1.),4.);vec3 o=base+c*fr*amt;o=mix(fogC,o,exp(-d*fogK));gl_FragColor=vec4(o,k*(1.-smoothstep(.30,1.,r)));}` }));
  m.renderOrder = -40; m.frustumCulled = false; m.visible = false; W.scene.add(m);
  const n = V(0, 1, 0), pl = new THREE.Plane(), cp = new THREE.Vector4(), qq = new THREE.Vector4(), look = V(), P0 = V(), rot = new THREE.Matrix4();
  return { m, u, floors, size(w, h) { const s = phone ? .4 : .5; rt.setSize(Math.max(2, Math.round(w * s)), Math.max(2, Math.round(h * s))); u.px.value.set(1 / rt.width / (900 / rt.height) , 1 / rt.height / (900 / rt.height)).multiplyScalar(1.0); },
    /** floors: { p: Vector3, R, k(t), free: [ids], soft, amt, fogK } */
    set(t, free) { let F = null, K = 0; for (const f of floors) { const k = free ? (f.free.includes(free) ? 1 : 0) : f.k(t); if (k > K) { K = k; F = f; } } m.visible = K > .004; if (!F) return; m.position.copy(F.p); m.scale.setScalar(F.R); m.updateMatrixWorld(); u.k.value = K; u.soft.value = F.soft ?? 1; u.amt.value = F.amt ?? 1; u.fogK.value = F.fogK ?? 0; if (F.fogC) u.fogC.value.set(F.fogC); },
    draw(r, scene, c) { if (!m.visible) return; const y = m.position.y; P0.copy(c.position); if (P0.y < y + .01) { return; }
      cam.position.set(P0.x, 2 * y - P0.y, P0.z); rot.extractRotation(c.matrixWorld); look.set(0, 0, -1).applyMatrix4(rot); look.y *= -1; look.add(cam.position); cam.up.set(0, 1, 0).applyMatrix4(rot); cam.up.reflect(n); cam.lookAt(look); cam.near = c.near; cam.far = c.far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(c.projectionMatrix);
      TM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      pl.setFromNormalAndCoplanarPoint(n, m.position).applyMatrix4(cam.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = cam.projectionMatrix.elements; qq.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(qq)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1 - .003; e[14] = cp.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      m.visible = false; const sa = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; W.sky.position.copy(cam.position); r.setRenderTarget(rt); r.clear(); r.render(scene, cam); W.sky.position.copy(c.position); r.shadowMap.autoUpdate = sa; m.visible = true; } };
}
