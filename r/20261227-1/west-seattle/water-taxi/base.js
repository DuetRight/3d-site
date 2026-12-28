// base.js: shared numbers, the light of the day, sky, haze, small building tools
import * as T from 'three';
export const V3=T.Vector3,lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const rnd=(s=1)=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// every shader reads these
export const U={uT:{value:0},uSun:{value:new V3(0,1,0)},uSunC:{value:new T.Color()},uZen:{value:new T.Color()},uHor:{value:new T.Color()},uHorS:{value:new T.Color()},uNight:{value:0},uCloud:{value:new T.Color()},uCloudD:{value:new T.Color()},uCov:{value:.45},uGlow:{value:1},uSky:{value:null},uRot:{value:0},uSkyK:{value:1},uSurf:{value:null},uVis:{value:null},uBi:{value:new T.Matrix4()},uVl:{value:new V3()},uVh:{value:new V3(1,1,1)}};
export const NOISE=`float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}`;
// the sky is a photograph; d.y up, u runs clockwise from the sun
export const SKY=`uniform sampler2D uSky;uniform vec3 uSun,uSunC,uZen,uHor,uHorS,uCloud,uCloudD;uniform float uNight,uCov,uT,uGlow,uRot,uSkyK;
vec3 skyAt(vec3 d,float lod){vec3 c=textureLod(uSky,vec2(atan(d.x,-d.z)/6.2831853+uRot,asin(clamp(d.y,0.,1.))/1.5707963),lod).rgb;return pow(c,vec3(2.6))*9.*uSkyK;}
vec3 skyGrad(vec3 d){d.y=max(d.y,.035);return skyAt(normalize(d),5.);}`;
// one record for each photographed sky: k brightness, el height of the sun in it, sun light, exposure, night 0..1, hz how thick the air is
const K={day:{u:.595,el:46,k:.60,sun:[7.6,7.2,6.3],zen:[.60,.72,1.02],hor:[.72,.77,.93],ex:.76,n:0,hz:.8},
 eve:{u:.6027,el:15,k:.46,sun:[7.4,5.0,2.9],zen:[.26,.36,.52],hor:[.60,.62,.58],ex:.88,n:.02,hz:.9},
 set:{u:.6051,el:4.5,k:.26,sun:[2.5,1.15,.42],zen:[.21,.22,.34],hor:[.62,.48,.34],ex:1.15,n:.5,hz:1},
 dusk:{u:.6051,el:-7,k:.085,sun:[.05,.05,.07],zen:[.06,.068,.115],hor:[.11,.075,.085],ex:1.5,n:1,hz:1}};
export const skyFor=h=>h<18?'day':h<20?'eve':h<21.1?'set':'dusk';
const skyTex={};
export function loadSky(base,n,small){return skyTex[n]??=new T.TextureLoader().loadAsync(base+'s/'+n+(small?'-s':'')+'.webp').then(t=>{t.wrapS=T.RepeatWrapping;t.colorSpace=T.NoColorSpace;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;skyTex[n]=t;return t})}
export const sunAt=h=>{ // a clear day near the start of July: height and direction of the sun by the clock (summer time), for 47.6 north
 const dec=23*Math.PI/180,la=47.59*Math.PI/180,H=(h-13.2)*15*Math.PI/180,s=Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(H),al=Math.asin(s);
 const az=Math.atan2(-Math.cos(dec)*Math.sin(H),Math.sin(dec)*Math.cos(la)-Math.cos(dec)*Math.sin(la)*Math.cos(H));return{al,az}};
export function setHour(S,h){let n=skyFor(h);if(!skyTex[n]?.isTexture)n=['day','eve','set','dusk'].find(k=>skyTex[k]?.isTexture);if(!n)return null;const q=K[n],{az}=sunAt(h),al=q.el*Math.PI/180;
 U.uSun.value.set(Math.sin(az)*Math.cos(al),Math.sin(al),-Math.cos(az)*Math.cos(al)).normalize();U.uSky.value=skyTex[n];U.uRot.value=q.u-az/(2*Math.PI);U.uSkyK.value=q.k;
 U.uZen.value.setRGB(...q.zen);U.uHor.value.setRGB(...q.hor);U.uHorS.value.setRGB(...q.hor);U.uSunC.value.setRGB(...q.sun);U.uCloud.value.setRGB(...q.hor);U.uCloudD.value.setRGB(...q.zen);
 U.uNight.value=q.n;U.uGlow.value=1;S.exposure=q.ex;S.air=q.hz;S.sunHigh=q.el;S.hour=h;return n}
// haze: things far away take the color of the sky behind them
T.ShaderChunk.fog_pars_vertex=`#ifdef USE_FOG\nvarying vec3 vFogW;\n#endif`;
T.ShaderChunk.fog_vertex=`#ifdef USE_FOG\n{vec4 fw=vec4(transformed,1.);
#ifdef USE_INSTANCING
fw=instanceMatrix*fw;
#endif
vFogW=(modelMatrix*fw).xyz;}\n#endif`;
export const HAZE=`vec3 haze(vec3 c,vec3 w,vec3 cam){vec3 d=w-cam;float L=length(d);d/=L;float D=L*exp(-max(.5*(w.y+cam.y),0.)/900.);vec3 k=exp(-D*vec3(2.0,2.9,4.6)*1e-5*uHz);vec3 s=skyGrad(d);return c*k+s*(1.-k);}`;
T.ShaderChunk.fog_pars_fragment=`#ifdef USE_FOG\nvarying vec3 vFogW;uniform vec3 fogColor;uniform float fogDensity;
#define uHz fogDensity
${SKY}\n${HAZE}\n#endif`;
T.ShaderChunk.fog_fragment=`#ifdef USE_FOG\ngl_FragColor.rgb=haze(gl_FragColor.rgb,vFogW,cameraPosition);\n#endif`;
// tone mapping happens before fog in three: put fog first
for(const k of['meshphysical','meshbasic','meshlambert']){const s=T.ShaderLib[k==='meshphysical'?'physical':k==='meshbasic'?'basic':'lambert'];s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>','').replace('#include <tonemapping_fragment>','#include <fog_fragment>\n#include <tonemapping_fragment>')}
// scanned surfaces: each layer holds how light it is (red, 1/1.307 = plain) and its slopes along and up (green, blue)
export const LAYER={brick:0,weather:1,formed:2,ribs:3,siding:4,shingle:5,asphalt:6,walk:7,grass:8,bark:9,wood:10,alu:11,rock:12,pebble:13};
const DEEP=[.011,.004,.006,.02,.013,.016,.0045,.002,.03,.035,.006,.0012,.10,.05],WIDE=[4,4,4,4,4,4,2,2,2,1,2,1,4,4];
export async function loadSurf(base,small){const ims=await Promise.all([1,2].map(async i=>{const im=new Image();im.src=base+'a/surf'+i+(small?'-s':'')+'.webp';await im.decode();return im})),S=ims[0].width/2,n=14,px=new Uint8Array(n*S*S*4),c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});c.width=2*S;c.height=S;let l=0;
 for(const im of ims)for(let top=0;top<im.height;top+=S,l++){x.drawImage(im,0,-top);const q=x.getImageData(0,0,2*S,S).data,k=DEEP[l]/255*(S/WIDE[l])*.5*127.5/1.4;for(let y=0;y<S;y++){const row=y*2*S,up=(y+S-1)%S*2*S,dn=(y+1)%S*2*S;let o=(l*S+S-1-y)*S*4;for(let i=0;i<S;i++,o+=4){const h=S+i,a=S+(i+S-1)%S,b=S+(i+1)%S;px[o]=q[(row+i)*4];px[o+1]=127.5+(q[(row+b)*4]-q[(row+a)*4])*k;px[o+2]=127.5+(q[(up+h)*4]-q[(dn+h)*4])*k;px[o+3]=q[(row+h)*4]}}if(l%4===3)await new Promise(r=>setTimeout(r))}
 const t=new T.DataArrayTexture(px,S,S,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=small?4:8;t.needsUpdate=true;U.uSurf.value=t}
export const SURF=`precision highp sampler2DArray;uniform sampler2DArray uSurf;varying vec3 vSp;vec2 gUv=vec2(0.),gSl=vec2(0.);
vec2 sUV(vec3 p){vec3 n=abs(cross(dFdx(p),dFdy(p)));return n.y>max(n.x,n.z)?p.xz:n.x>n.z?p.zy:p.xy;}
vec4 sf(float l,vec2 u){return texture(uSurf,vec3(u,l));}vec2 sl(vec4 q){return(q.gb-.498)*2.8;}
vec3 bend(vec3 N,vec3 P,vec2 uv,vec2 s){vec3 a=dFdx(P),b=dFdy(P);vec2 u=dFdx(uv),v=dFdy(uv);vec3 bp=cross(b,N),ap=cross(N,a);vec3 T=bp*u.x+ap*v.x,B=bp*u.y+ap*v.y;float d=max(dot(T,T),dot(B,B));return d<1e-20?N:normalize(N-(T*s.x+B*s.y)*inversesqrt(d));}
`;
// soft light on the boat: how much sky each place sees (a/vis.json, made by tools/vis.py)
export async function loadVis(base){const j=await(await fetch(base+'a/vis.json')).json(),s=atob(j.d),b=new Uint8Array(s.length);for(let i=0;i<b.length;i++)b[i]=s.charCodeAt(i);const t=new T.Data3DTexture(b,...j.n);t.format=T.RGBAFormat;t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;U.uVis.value=t;U.uVl.value.set(...j.lo);U.uVh.value.set(...j.hi)}
const VIS=`precision highp sampler3D;uniform sampler3D uVis;uniform mat4 uBi;uniform vec3 uVl,uVh;`;
const VISF=`{vec3 wn=inverseTransformDirection(normal,viewMatrix),rn=reflect(normalize(vFogW-cameraPosition),wn);mat3 bm=mat3(uBi);vec3 ln=bm*wn,lp=(uBi*vec4(vFogW,1.)).xyz+ln*.22,u=(lp-uVl)/(uVh-uVl);if(all(greaterThan(u,vec3(0.)))&&all(lessThan(u,vec3(1.)))){vec4 q=texture(uVis,u);vec3 l=q.gba*2.-1.;float e=clamp(q.r+dot(l,ln)*.667,.03,1.),r=clamp(q.r+dot(l,bm*rn),.02,1.);vec3 w=min(min(u,1.-u)*14.,1.);float k=w.x*w.y*w.z;reflectedLight.indirectDiffuse*=mix(1.,e,k);reflectedLight.indirectSpecular*=mix(1.,r,k);}}`;
// a material with the haze and, if wanted, more code. s:[layer, metres, how much light, how much slope, where] lays a scanned surface on it
export function mat(o={},{v='',f='',pv='',pf='',key='',uni={},basic=false,s:sv=null,bend=false}={}){const bd=bend||sv;if(sv){const[l,w,a,b,q]=sv;f={...f};const k='#include <roughnessmap_fragment>';f[k]=`{gUv=${q||'sUV(vSp)'};vec4 q=sf(${l}.,gUv/${w.toFixed(3)});diffuseColor.rgb*=mix(1.,q.r*1.307,${a.toFixed(2)});gSl=sl(q)*${b.toFixed(2)};}`+(f[k]||'');key+='|'+sv.join()}if(bd){pv+='varying vec3 vSp;';v+='vSp=position;';pf=SURF+pf;f={...f};const k='#include <normal_fragment_maps>';f[k]=(f[k]||'')+'normal=bend(normal,-vViewPosition,gUv,gSl);'}const m=basic?new T.MeshBasicMaterial(o):new T.MeshStandardMaterial(o);
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,uni);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+pv).replace('#include <begin_vertex>','#include <begin_vertex>\n'+v);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+NOISE+(basic?'':VIS)+pf);if(!basic)s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>',VISF+'\n#include <aomap_fragment>');
  for(const k in f||{})s.fragmentShader=s.fragmentShader.replace(k,()=>f[k]+'\n'+k)};
 m.customProgramCacheKey=()=>'wt'+key;return m}
export function sky(){const g=new T.SphereGeometry(1,48,32),m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{...U,uEnv:{value:0}},vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position*1000.,1.);gl_Position=p.xyww;}`,
 fragmentShader:`varying vec3 vD;uniform float uEnv;${NOISE}${SKY}
void main(){vec3 d=normalize(vD);float px=length(fwidth(d));vec3 c=skyAt(vec3(d.x,max(d.y,.006),d.z),uEnv>.5?3.:max(0.,log2(px*651.9)));
 if(uEnv<.5){float m=dot(d,uSun);c+=uSunC*14.*smoothstep(.99988,.99996,m)*step(0.,d.y)*step(0.,uSun.y);
  if(uNight>.9&&d.y>.02){vec2 s=d.xz/(d.y+.3)*220.;float r=h12(floor(s));vec2 o=fract(s)-.5;c+=vec3(.8,.9,1.)*step(.9975,r)*exp(-dot(o,o)*30.)*.05*smoothstep(.1,.6,d.y);}}
 else if(d.y<0.)c=mix(c*.55,vec3(.02,.034,.036)*(uZen+uHor+uSunC*.3),smoothstep(0.,-.2,d.y));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});const me=new T.Mesh(g,m);me.frustumCulled=false;me.renderOrder=-10;return me}
// collects flat faces, one list for each material
export class Mesher{constructor(){this.k={}}
 on(n){return this.c=this.k[n]??={p:[],u:[]}}
 tri(a,b,c,ua=[0,0],ub=[1,0],uc=[1,1]){this.c.p.push(...a,...b,...c);this.c.u.push(...ua,...ub,...uc)}
 quad(a,b,c,d,u=[0,0,1,0,1,1,0,1]){this.tri(a,b,c,[u[0],u[1]],[u[2],u[3]],[u[4],u[5]]);this.tri(a,c,d,[u[0],u[1]],[u[4],u[5]],[u[6],u[7]])}
 box(x0,y0,z0,x1,y1,z1){const q=(...a)=>this.quad(...a);q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);q([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]);q([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]);q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]);q([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]);q([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0])}
 tube(a,b,r,n=6,r2=r){const A=new V3(...a),B=new V3(...b),d=B.clone().sub(A).normalize(),u=Math.abs(d.y)>.9?new V3(1,0,0):new V3(0,1,0),s=new V3().crossVectors(d,u).normalize(),t=new V3().crossVectors(d,s),P=(c,i,q)=>{const w=i/n*6.28318;return c.clone().addScaledVector(s,Math.cos(w)*q).addScaledVector(t,Math.sin(w)*q).toArray()};
  for(let i=0;i<n;i++){this.quad(P(A,i,r),P(A,i+1,r),P(B,i+1,r2),P(B,i,r2));if(n>5){this.tri(A.toArray(),P(A,i+1,r),P(A,i,r));this.tri(B.toArray(),P(B,i,r2),P(B,i+1,r2))}}}
 path(p,r,n=6){for(let i=0;i<p.length-1;i++)this.tube(p[i],p[i+1],r,n)}
 // flat shape standing up or lying down
 slab(poly,y0,y1){const c=poly.map(p=>new T.Vector2(p[0],p[1])),up=T.ShapeUtils.area(c)>0;const q=up?poly:[...poly].reverse(),v=q.map(p=>new T.Vector2(p[0],p[1]));for(const[a,b,d]of T.ShapeUtils.triangulateShape(v,[])){const A=q[a],B=q[b],D=q[d];const uv=p=>[p[0],p[1]];this.tri([A[0],y1,-A[1]],[B[0],y1,-B[1]],[D[0],y1,-D[1]],uv(A),uv(B),uv(D));this.tri([A[0],y0,-A[1]],[D[0],y0,-D[1]],[B[0],y0,-B[1]],uv(A),uv(D),uv(B))}
  let l=0;for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length],w=Math.hypot(b[0]-a[0],b[1]-a[1]);this.quad([a[0],y0,-a[1]],[b[0],y0,-b[1]],[b[0],y1,-b[1]],[a[0],y1,-a[1]],[l,y0,l+w,y0,l+w,y1,l,y1]);l+=w}}
 build(mats,{smooth:sm={},shadow=true}={}){const g=new T.Group();for(const k in this.k){const o=this.k[k];if(!o.p.length)continue;let b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(o.p,3));b.setAttribute('uv',new T.Float32BufferAttribute(o.u,2));b.computeVertexNormals();if(sm[k])softer(b,sm[k]);const m=new T.Mesh(b,mats[k]);m.name=k;m.castShadow=shadow&&!mats[k].transparent;m.receiveShadow=true;g.add(m)}return g}}
// rounds the light over faces that meet at a small angle
export function softer(g,deg){const p=g.attributes.position,n=g.attributes.normal,M=new Map(),c=Math.cos(deg*Math.PI/180),k=i=>`${Math.round(p.getX(i)*200)},${Math.round(p.getY(i)*200)},${Math.round(p.getZ(i)*200)}`;for(let i=0;i<p.count;i++){const q=k(i);(M.get(q)??M.set(q,[]).get(q)).push(i)}
 const N=n.array.slice();for(const l of M.values())for(const i of l){let x=0,y=0,z=0;for(const j of l)if(N[i*3]*N[j*3]+N[i*3+1]*N[j*3+1]+N[i*3+2]*N[j*3+2]>c){x+=N[j*3];y+=N[j*3+1];z+=N[j*3+2]}const L=Math.hypot(x,y,z)||1;n.setXYZ(i,x/L,y/L,z/L)}}
export async function gunz(r){const b=await r.arrayBuffer();return new Uint8Array(b,0,2)[0]===31?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b}
export function pack(buf){const n=new DataView(buf).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),C={i1:Int8Array,u1:Uint8Array,i2:Int16Array,u2:Uint16Array,i4:Int32Array,u4:Uint32Array,f4:Float32Array};return{...h,get:k=>{const m=h.meta[k];return Object.assign(new C[m.t](buf,4+n+m.o,m.n),{m})}}}
export function canvas(w,h,f,{srgb=true,rep=false}={}){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t}
