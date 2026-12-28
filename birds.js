// The crows of Seattle. At dusk they fly home: a long loose line of small dark birds, high up, far away and silent. One line about every two minutes, only at dusk, and none for visitors who asked their device for less motion.
// One draw call and about 2,000 triangles, and nothing at all while no bird is in the air.
import * as T from 'three';
import {AIR} from './sky.js';
const HOME=[-.55,-.83],SPEED=11.5,LONG=120,OUT=160;      // which way home lies, metres per second, how long the line is, how far beside the middle of the view it appears and goes
// one crow, 45 cm long and 90 cm across, looking along x. w: 1 for the wings
function crow(){const P=[],W=[],tri=(a,b,c,w=0)=>{P.push(...a,...b,...c);W.push(w,w,w)},ring=(x,y,h,b)=>[[x,y+h,0],[x,y,b],[x,y-h*.9,0],[x,y,-b]],R=[ring(.155,.012,.034,.030),ring(.02,0,.052,.050),ring(-.14,.006,.020,.022)],tip=[.235,.004,0];
  for(let i=0;i<4;i++){const j=(i+1)%4;tri(tip,R[0][i],R[0][j]);for(let k=0;k<2;k++){tri(R[k][i],R[k+1][i],R[k][j]);tri(R[k][j],R[k+1][i],R[k+1][j])}}
  tri([-.12,.012,0],[-.275,.010,-.052],[-.285,.012,0]);tri([-.12,.012,0],[-.285,.012,0],[-.275,.010,.052]);      // the tail
  for(const s of[-1,1]){const q=(x,z)=>[x,.022,z*s],a=q(.085,.02),b=q(-.095,.02),c=q(.118,.19),d=q(-.082,.19),e=q(.075,.34),f=q(-.098,.33),g=q(-.012,.455),h=q(-.070,.42),t=(x,y,z)=>s>0?tri(x,y,z,1):tri(x,z,y,1);t(a,b,c);t(c,b,d);t(c,d,e);t(e,d,f);t(e,f,g);t(g,f,h)}
  const o=new T.InstancedBufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('w',new T.Float32BufferAttribute(W,1));return o}
export function makeBirds(SU,{many=64,photo=false}={}){
  const g=crow(),A=new Float32Array(many*4),B=new Float32Array(many*4);let seed=11;const r=()=>(seed=(seed*16807)%2147483647)/2147483647,n=()=>(r()+r()+r()-1.5)/1.5;
  // they keep loose company: small groups with gaps between them, a few late ones at the end
  let at=0;for(let i=0;i<many;i++){at+=r()<.14?6+r()*9:.5+r()*2.1;A.set([at,n()*7.5,n()*4.2,r()*6.28],i*4);B.set([3.7+r()*.9,.7+r()*r()*2.6,1.0+r()*.2,r()*50],i*4)}for(let i=0;i<many;i++)A[i*4]*=LONG/at*(i>many-5?1.12:1);
  g.setAttribute('a',new T.InstancedBufferAttribute(A,4));g.setAttribute('b',new T.InstancedBufferAttribute(B,4));g.instanceCount=many;
  const u={kF:SU.kF,kNi:SU.kNi,kFa:SU.kFa,kFg:SU.kFg,kRm:SU.kRm,kM:SU.kM,t:{value:0},o:{value:new T.Vector3()},d:{value:new T.Vector2(1,0)},on:{value:1}};
  const m=new T.ShaderMaterial({side:T.DoubleSide,toneMapped:false,uniforms:u,vertexShader:`attribute float w;attribute vec4 a,b;uniform float t,on;uniform vec3 o;uniform vec2 d;varying vec3 vW,vN;
void main(){float s=t*${SPEED.toFixed(1)}-a.x,q=t*.55+a.w*3.1,e=b.y;
// each bird wanders a little up, down and sideways, and leans into it
vec2 l=vec2(a.y+9.*sin(s*.013+.7)+e*(sin(q)+.5*sin(q*1.73+b.w)),a.z+2.6*sin(a.x*.055+.4)+.6*e*sin(q*1.31+b.w)),v=vec2(9.*.013*cos(s*.013+.7)+e*(cos(q)+.86*cos(q*1.73+b.w))*.55/${SPEED.toFixed(1)},.6*e*1.31*cos(q*1.31+b.w)*.55/${SPEED.toFixed(1)});float bank=clamp(e*(sin(q)+1.5*sin(q*1.73+b.w))*.10,-.6,.6);
// steady wing beats, about four a second; now and then a short glide
float f=t*b.x*6.2832+a.w,gl=smoothstep(.80,.92,sin(t*.9+b.w*2.7)*.5+.5),k=1.-gl,up=max(0.,cos(f))*k;vec3 p=position;
if(w>.5){float h=abs(p.z),sg=sign(p.z),t1=mix(.12,.10+.62*sin(f),k),t2=mix(.05,.55*sin(f-.95)-.10,k),i=min(h,.19),j=max(h-.19,0.)*(1.-.30*up);p.x-=j*up*.35;p.y+=i*sin(t1)+j*sin(t1+t2);p.z=sg*(i*cos(t1)+j*cos(t1+t2));}
p.y-=.018*sin(f)*k;p*=b.z;float cb=cos(bank),sb=sin(bank);p.yz=mat2(cb,-sb,sb,cb)*p.yz;
vec3 fw=normalize(vec3(d.x,v.y,d.y)+vec3(-d.y,0.,d.x)*v.x),sd=normalize(vec3(-fw.z,0.,fw.x)),uy=cross(sd,fw);
vec3 c=o+vec3(d.x,0.,d.y)*s+vec3(-d.y,0.,d.x)*l.x+vec3(0.,l.y,0.);float far=length(c-cameraPosition);p*=on*(1.-smoothstep(140.,190.,far));
vec3 W=c+fw*p.x+uy*p.y+sd*p.z;vW=W;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
gl_Position.z=(-80.*projectionMatrix[2][2]+projectionMatrix[3][2])/80.*gl_Position.w;}`,      // behind every tree, in front of the sky
  fragmentShader:`varying vec3 vW;uniform vec3 kM;${AIR}void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));vec3 c=mix(vec3(.008,.008,.010),kM*.075,abs(n.y)*step(0.,vW.y));c=jrAir(c,vW-cameraPosition,cameraPosition.y,.5,0.);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`});
  const o=new T.Mesh(g,m);o.name='crows';o.frustumCulled=false;o.visible=false;o.renderOrder=11;if(photo)o.layers.set(1);
  let wait=3,flying=false;const f=new T.Vector3();
  // a new line: it crosses what the visitor looks at, low over the trees, as if by chance
  const start=(cam,inside)=>{const p=u.o.value,D=60+r()*12;if(cam&&!inside)cam.getWorldDirection(f);else f.set(.62,.1,-.78);const l=Math.hypot(f.x,f.z)||1,x=f.x/l,z=f.z/l,top=Math.atan2(f.y,l)*180/Math.PI+(cam?.fov||40)*.5,el=Math.max(11,Math.min(25,top-(cam?.fov||40)*.24))*Math.PI/180;
    let dx=-z,dz=x;if(dx*HOME[0]+dz*HOME[1]<0){dx=-dx;dz=-dz}const s=(r()-.5)*.7;dx+=x*s;dz+=z*s;const k=Math.hypot(dx,dz);dx/=k;dz/=k;u.d.value.set(dx,dz);const e=cam&&!inside?cam.position:{x:-8,y:2,z:0};p.set(e.x+x*D-dx*OUT,e.y+D*Math.tan(el),e.z+z*D-dz*OUT);u.t.value=0;flying=true};
  // dusk: true between sunset and night. Says whether birds are in the air, so that the page keeps drawing
  o.userData.fly=(dusk,dt,cam,inside)=>{const k=u.on;if(!dusk){if(flying){k.value=Math.max(0,k.value-dt*1.5);if(k.value===0)flying=false}wait=3}else if(!flying){wait-=dt;if(wait<=0){start(cam,inside);k.value=1;wait=78+r()*40}}
    if(flying){u.t.value+=dt;if(u.t.value*SPEED>LONG*1.12+2*OUT)flying=false}o.visible=flying;return flying};
  o.userData.start=start;o.userData.u=u;return o}
