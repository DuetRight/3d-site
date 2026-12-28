// A made-up meadow, a plain street and a row of made-up evergreens around the lot, so the house does not float. Nothing here is measured and no neighbors are drawn.
import * as T from 'three';
export const EDGE=[[-23,-0.13,-2.17,-2.17],[-23,-1.48,-2.24,-2.27],[-23,-2.99,-2.32,-2.38],[-23,-4.49,-2.4,-2.52],[-23,-6.14,-2.5,-2.66],[-23,-7.24,-2.59,-2.7],[-21.55,-7.25,-2.6,-2.68],[-21.1,-7.27,-2.15,-2.15],[-20.7,-7.29,-1.7,-1.7],[-19.8,-7.31,-1.44,-1.6],[-18.8,-7.33,-1.44,-1.38],[-17,-7.37,-1.21,-1.38],[-15.65,-7.44,-1.41,-1.38],[-14.3,-7.49,-1.42,-1.43],[-13.1,-7.53,-1.46,-1.43],[-12.2,-7.57,-1.45,-1.43],[-11.15,-7.6,-1.45,-1.43],[-10.25,-7.64,-1.47,-1.5],[-9.5,-7.68,-1.47,-1.5],[-8.6,-7.7,-1.72,-1.72],[-7.4,-7.75,-1.68,-1.72],[-6.62,-7.77,-1.52,-1.73],[-5.71,-7.81,-1.4,-1.73],[-4.8,-7.84,-1.55,-1.75],[-3.89,-7.87,-1.75,-1.75],[-2.85,-7.91,-1.87,-1.85],[-1.81,-7.95,-1.94,-1.85],[-0.5,-7.99,-1.9,-1.85],[0.93,-8.04,-1.91,-2.03],[2.62,-8.1,-1.86,-1.96],[4.7,-8.17,-1.83,-1.83],[6,-8.22,-1.69,-1.74],[6,-6.71,-1.48,-1.5],[6,-5.16,-1.27,-1.33],[6,-3.73,-1.07,-1.1],[6,-2.44,-1.01,-1.01],[6,-1.14,-0.89,-0.91],[6,0.03,-0.95,-1.04],[6,1.19,-1.19,-1.35],[6,3.14,-1.53,-1.55],[6,4.31,-1.52,-1.54],[6,5.6,-1.42,-1.47],[6,6.9,-1.25,-1.32],[6,8.33,-1.07,-1.13],[6,9.9,-0.79,-0.8],[4.96,9.9,-0.4,-0.4],[2.88,9.9,-0.4,-0.4],[1.19,9.9,-0.4,-0.4],[-0.24,9.9,-0.4,-0.4],[-1.42,9.91,-0.4,-0.4],[-2.59,9.92,-0.4,-0.4],[-3.5,9.93,-0.4,-0.4],[-4.41,9.93,-0.4,-0.4],[-5.19,9.94,-0.4,-0.4],[-5.97,9.94,-0.4,-0.4],[-6.62,9.95,-0.4,-0.48],[-7.85,9.98,-0.54,-0.49],[-8.45,10,-0.55,-0.54],[-9.2,10.02,-0.58,-0.54],[-10.1,10.05,-0.6,-0.55],[-10.85,10.08,-0.61,-0.55],[-11.75,10.1,-0.63,-0.55],[-12.8,10.13,-0.64,-0.6],[-13.85,10.17,-0.67,-0.65],[-15.2,10.21,-0.7,-0.65],[-16.7,10.26,-0.66,-0.66],[-18.5,10.31,-0.75,-0.69],[-20.9,10.4,-1.41,-1.54],[-23,10.4,-1.59,-1.59],[-23,9.35,-1.64,-1.64],[-23,7.69,-1.74,-1.74],[-23,6.19,-1.82,-1.82],[-23,4.68,-1.9,-1.9],[-23,3.33,-1.97,-1.97],[-23,1.98,-2.05,-2.05]];      // x, y, ground today, planned ground
const smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
export function makeField(sky,detail){ // sky: the dome's uniforms, so field and trees always share one light
  const R=[-1.85,-.35,0,.6,1.6,3.2,6,10,16,26,42,64,88],n=EDGE.length,I=[],c=[-8.5,.9];
  const lay=(e,deep=.65)=>{const P=[];R.forEach((d,j)=>EDGE.forEach(q=>{const x=q[0],y=q[1],z=q[e];const l=Math.hypot(x-c[0],y-c[1]),ux=(x-c[0])/l,uy=(y-c[1])/l,k=smooth(0,20,d),street=smooth(-22.5,-24,x+ux*d);
    P.push(x+ux*d,(z-.05-(j>1?0:j?deep>1?.9:.24:deep))*(1-k)+(-2.0)*k*(1-street)-2.62*k*street,-(y+uy*d))}));return new T.Float32BufferAttribute(P,3)},H=[lay(2),lay(3),lay(2,1.7)];
  for(const a of H){const q=a.array,b=new Float32Array(q.length+3);b.set(q);b.set([-6,-1.35,-3.4],q.length);a.array=b;a.count++}
  for(let j=0;j<R.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;I.push(a,a+n,b,b,a+n,b+n)}
  const g=new T.BufferGeometry();g.setAttribute('position',H[0]);g.setIndex(I);const mid=H[0].count-1,whole=[...I];for(let i=0;i<n;i++)whole.push(i,(i+1)%n,mid);
  const m=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,toneMapped:false,uniforms:{...sky,dt:{value:detail}},
    vertexShader:'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader:`varying vec3 w;uniform sampler2D dt;uniform vec3 a,b,sw,sd,hz;uniform float g,st,hi;
float h2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
void main(){vec2 p=w.xz;float r=length(p-vec2(-8.5,-.9)),L=dot(a+b,vec3(.17)),far=smoothstep(14.,46.,r);
float n=vn(p*.22)*.5+vn(p*.71+4.)*.3+vn(p*2.3+9.)*.2,d=texture2D(dt,p*.9).g*texture2D(dt,p*3.1+.3).g*1.7,q=texture2D(dt,p*.13+.2).g*1.25;
vec3 c=mix(vec3(.034,.056,.018),vec3(.078,.098,.036),smoothstep(.25,.75,n));c*=mix(mix(.35,1.55,d)*mix(.75,1.2,q),1.,far);float dry=smoothstep(.42,.78,vn(p*.045+3.)*.6+vn(p*.16+7.)*.4),tu=vn(p*vec2(.9,.9)+31.)*.55+vn(p*2.1+13.)*.45;vec3 fc=mix(vec3(.082,.124,.036),vec3(.150,.138,.062),dry*.75)*(.62+.5*n+.32*tu);c=mix(c,fc,far);      // near the eye you look down between the blades, far away along their tips
float ey=length(w-cameraPosition),ne=1.-smoothstep(8.,90.,ey);c*=mix(1.,mix(.5,1.5,d)*mix(.78,1.18,q),ne*far*.9);float s=smoothstep(-23.05,-23.2,p.x)*smoothstep(-31.4,-31.2,p.x),la=abs(abs(p.x+27.2)-1.95);vec3 y=vec3(.098,.099,.104)*mix(1.,mix(.55,1.5,texture2D(dt,mat2(.8,.6,-.6,.8)*p*2.3).g*texture2D(dt,mat2(.28,.96,-.96,.28)*p*5.3+.3).g*1.8),1.-smoothstep(5.,42.,ey))*(.84+.3*vn(p*vec2(.45,.09)))*(1.+.13*(1.-smoothstep(.16,.52,abs(la-.8))))*mix(.72,1.,smoothstep(-23.2,-23.75,p.x));c=mix(c,y,s);
vec3 l=mix(b,a,.5)*1.15+vec3(.10)*L+g*vec3(.50,.40,.26);l=mix(vec3(dot(l,vec3(.3,.55,.15))),l,.55);
// the sun low over the ground: long soft shadows of house, fences and the trees across the street, with light lying between them
vec2 tr=-normalize(sd.xz);float u=dot(p,vec2(-tr.y,tr.x)),q1=dot(p-vec2(-3.,-4.),tr),e=mix(smoothstep(.40,.66,vn(vec2(u*.17,q1*.013+2.))*.62+vn(vec2(u*.55,q1*.035+8.))*.38),1.,hi);
float hu=dot(vec2(-3.,-4.),vec2(-tr.y,tr.x)),bh=smoothstep(1.,6.,q1)*(1.-smoothstep(5.2,7.5,abs(u-hu)))*(1.-.6*smoothstep(30.,75.,q1));e*=1.-bh*mix(1.,step(q1,17.),hi);
c*=l*mix(1.7,2.1,hi)+sw*e*mix(.62,.80,hi)*(.8+.5*tu);c=mix(c,mix(b,hz*.7,(1.-hi)*smoothstep(.3,.9,g)),mix(.05,.10,hi)*far);
gl_FragColor=vec4(c,1.-smoothstep(58.,86.,r));
#include <colorspace_fragment>
}`});
  // the evergreens close by: what you see over the fences from inside the house and from the deck. From further away only the ones behind the house stay, and seen from high above they all step aside
  const E=[],W=[],X=[],far=e=>4.4+6.6*smooth(-19.5,-23,e[0]),at=e=>{const l=Math.hypot(e[0]-c[0],e[1]-c[1]),d=far(e);return[e[0]+(e[0]-c[0])/l*d,e[1]+(e[1]-c[1])/l*d,Math.min(e[2],e[3])*.5-1.35]};
  let ring=EDGE.map(at);for(let k=0;k<3;k++)ring=ring.map((p,i)=>{const a=ring[(i+n-1)%n],b=ring[(i+1)%n];return p.map((v,j)=>v*.5+(a[j]+b[j])*.25)});let run=[0];for(let i=0;i<n;i++)run.push(run[i]+Math.hypot(ring[(i+1)%n][0]-ring[i][0],ring[(i+1)%n][1]-ring[i][1]));const deg=run[n]/360;      // the picture of trees goes around exactly once
  for(let i=0;i<=n;i++){const p=ring[i%n];for(const la of[-4.4,17]){E.push(p[0],p[2]+(la+4.4)*deg*1.12,-p[1]);W.push(run[i]/run[n],(la+10)/27)}if(i<n){const a=i*2;X.push(a,a+2,a+1,a+1,a+2,a+3)}}
  const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(E,3));rg.setAttribute('uv',new T.Float32BufferAttribute(W,2));rg.setIndex(X);const on={value:0},far2={value:0},eye={value:new T.Vector3()};
  const row=new T.Mesh(rg,new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,uniforms:{...sky,o:on,o2:far2,ey:eye},vertexShader:'varying vec2 u,pp;void main(){u=uv;pp=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 u,pp;uniform sampler2D tp;uniform vec3 a,b,ey,sw,sd;uniform float g,st,hi,o,o2;
// the picture holds light, not color (sky.js): of the open sky, of the evening sun, of the high sun
void main(){vec4 q=texture2D(tp,vec2(u.x+.37,clamp(u.y,.002,.998)));vec3 v=q.rgb*q.rgb/6.,k=vec3(.60,1.05,.30);float L=dot(a+b,vec3(.17));
vec3 l=mix(b,a,.5)*1.15+vec3(.10)*L+g*vec3(.50,.40,.26);l=mix(vec3(dot(l,vec3(.3,.55,.15))),l,.72);vec2 vd=normalize(pp-ey.xz);k*=l*3.4*v.r+sw*1.5*mix(v.g,v.b,hi);
vec2 dv=normalize(vec2(-6.,-.9)-ey.xz);gl_FragColor=vec4(k,q.a*max(o,o2*smoothstep(3.5,9.,dot(pp-vec2(-6.,-.9),dv))));
#include <colorspace_fragment>
}`}));row.name='evergreens close by';row.renderOrder=-1;row.frustumCulled=false;row.visible=false;
  const o=new T.Mesh(g,m);o.name='field';o.renderOrder=-2;o.add(row);      // both are drawn before the window panes, so the panes can mirror the room on top of them
  // p: the visitor's eye in model metres. True while the row comes or goes
  o.userData.near=(p,dt)=>{const w=p[0]>-29&&p[0]<9.4&&p[1]>-11.4&&p[1]<13.6&&p[2]<4.4?1:0,h=Math.hypot(p[0]+6,p[1]-.9),w2=w?1:smooth(50,36,Math.atan2(p[2]-1,h)*180/Math.PI),go=(q,v,s)=>{const d=v-q.value;if(Math.abs(d)<.001)return false;q.value=dt>0?q.value+Math.sign(d)*Math.min(Math.abs(d),dt*s):v;return true};
    eye.value.set(p[0],p[2],-p[1]);const a=go(on,w,2.4),b=go(far2,w2,1.6);row.visible=on.value>.01||far2.value>.01;return a||b};
o.frustumCulled=false;o.userData.planned=(v,dug)=>g.setAttribute('position',H[v?1:dug?2:0]);o.userData.fill=v=>g.setIndex(v?whole:I);return o}
