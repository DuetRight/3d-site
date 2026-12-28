// The horizon: light bends around a dark centre, and later the centre opens onto morning.
import * as THREE from 'three';
import { NOISE, SKY, C, V, S, SS, lerp } from './world.js';
export const RS = 5;
export function makeRing(ctx) {
  const Q = ctx.cue, U = { ...ctx.skyU, uO: { value: V() }, uOpen: { value: 0 }, uFar: { value: 9 }, uT: { value: 0 }, uB: { value: 1 }, uTilt: { value: new THREE.Matrix3() } };
  const N = ctx.phone ? 60 : 110;
  const m = new THREE.Mesh(new THREE.SphereGeometry(RS * 9, 40, 28), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 w;uniform vec3 uO;uniform float uOpen,uT,uB;uniform mat3 uTilt;' + NOISE + SKY + `
    vec3 dawnIn(vec3 d){float h=d.y;vec3 c=mix(vec3(1.05,.46,.18),vec3(.50,.23,.22),smoothstep(-.02,.13,h));c=mix(c,vec3(.12,.20,.40),smoothstep(.08,.42,h));c=mix(c,vec3(.10,.05,.05),smoothstep(-.015,-.035,h+.012*sin(d.z*19.)+.006*sin(d.z*53.)));float s=max(dot(d,normalize(vec3(1.,.035,0.))),0.);c+=vec3(6.,3.6,1.6)*pow(s,1600.)+vec3(.6,.3,.1)*pow(s,60.);return c;}
    vec4 disc(vec3 p,vec3 d){float r=length(p.xz);if(r<1.55||r>4.9)return vec4(0.);float a=atan(p.z,p.x);float sp=2.2/pow(r,1.5);float q=a+uT*sp;float n=fbm(vec3(cos(q)*r*1.6,sin(q)*r*1.6,r*4.2));float n2=fbm(vec3(r*11.,q*.8,3.));float k=smoothstep(1.55,1.95,r)*smoothstep(4.9,2.6,r);k*=.16+2.1*n*n*n2*1.7+.10*sin(r*31.+n*5.);
      vec3 c=mix(vec3(1.75,1.15,.62),vec3(.92,.30,.07),smoothstep(1.6,3.0,r));c=mix(c,vec3(.32,.08,.06),smoothstep(3.,4.8,r));vec3 v=normalize(vec3(p.z,0.,-p.x));float dp=1.+.45*dot(v,-d);return vec4(c*pow(dp,1.7)*1.05,clamp(k,0.,1.));}
    void main(){vec3 rd=normalize(w-uO),ro=uO;float R=9.*${RS.toFixed(1)};float b=dot(ro,rd),q=b*b-dot(ro,ro)+R*R;if(q<0.)discard;float t0=max(-b-sqrt(q),0.);vec3 p=uTilt*((ro+rd*t0)/${RS.toFixed(1)}),d=uTilt*rd,d0=rd;
      vec3 h=cross(p,d);float h2=dot(h,h);vec3 col=vec3(0.);float tr=1.;bool in_=false;
      for(int i=0;i<${N};i++){float r=length(p);if(r<1.02){in_=true;break;}if(r>9.05&&dot(p,d)>0.)break;float s=clamp(r*.13,.045,.62);vec3 a=-1.5*h2*p/pow(r,5.);vec3 np=p+d*s;d+=a*s;
        if(p.y*np.y<0.){vec3 c=mix(p,np,p.y/(p.y-np.y));vec4 k=disc(c,normalize(d));col+=tr*k.rgb*k.a*uB;tr*=1.-k.a*.85;}p=np;}
      vec3 e=normalize(d)*uTilt;
      if(in_){vec3 c=dawnIn(normalize(d0+vec3(0.,.02,0.)));col+=tr*c*uOpen;}else col+=tr*skyCol(e);
      gl_FragColor=vec4(col,1.);}` }));
  m.renderOrder = -50; const g = new THREE.Group(); g.add(m); const e = new THREE.Euler(), M4 = new THREE.Matrix4();
  return { g, U, upd(t, now, o, cam) { U.uO.value.copy(cam.position).sub(g.position); U.uT.value = now; U.uOpen.value = o.free ? (Math.sin(now * .35) * .5 + .5) : S(Q.notwall - .4, Q.farsee + 1.4, t) * 1.15; const k = o.free ? .4 : S(Q.notwall, Q.go + 2, t); e.set(lerp(.10, .0, k), 0, lerp(-.10, -.30, k)); M4.makeRotationFromEuler(e); U.uTilt.value.setFromMatrix4(M4); U.uB.value = 1; } };
}
