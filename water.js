// The water of the Softub: moving waves, foam from the jets, the tub seen through it, and what it mirrors: sky, trees, house, pergola and its light. Over it a little steam.
// Nothing here is a picture or a film of water. A small calculation runs along (makeSim): two jets push, the water swirls, waves run to the wall and back, foam wells up over the jets, drifts and gathers where the streams meet.
// What you see is then worked out point by point from where you stand: how far you look into the tub, where a wave tips the surface, how much foam lies there.
import * as T from 'three';
import {SKY} from './sky.js';
export const TUB={x:4.52,y:5.541,z:.465,r:.7612,deep:.393};      // middle and height of the water, how wide and how deep (metres, model)
// one small picture of noise for everything: r soft clouds, g the lace that foam makes (dark round holes, bright between them), b and a which way a small wave leans. It repeats without a seam
let noise=null;
export function waterNoise(n=256){
  if(noise)return noise;let s=1234567;const R=()=>(s=(s*16807)%2147483647)/2147483647,G=[];
  const grid=k=>{const a=new Float32Array(k*k*2);for(let i=0;i<k*k;i++){const t=R()*6.2832;a[i*2]=Math.cos(t);a[i*2+1]=Math.sin(t)}return a},sm=t=>t*t*t*(t*(t*6-15)+10);
  const layer=(k,g)=>{const o=new Float32Array(n*n);for(let y=0;y<n;y++){const v=y/n*k,j=v|0,f=v-j,b=sm(f);for(let x=0;x<n;x++){const u=x/n*k,i=u|0,e=u-i,a=sm(e),d=(p,q,ex,ey)=>{const m=((q%k)*k+p%k)*2;return g[m]*ex+g[m+1]*ey};const A=d(i,j,e,f),B=d(i+1,j,e-1,f),C=d(i,j+1,e,f-1),D=d(i+1,j+1,e-1,f-1);o[y*n+x]=A+(B-A)*a+(C-A)*b+(A-B-C+D)*a*b}}return o};
  const sum=(L)=>{const o=new Float32Array(n*n);for(const[k,w]of L){const q=layer(k,grid(k));for(let i=0;i<o.length;i++)o[i]+=q[i]*w}return o};
  const soft=sum([[4,1],[8,.55],[16,.32],[32,.18]]),wave=sum([[5,1],[9,.62],[17,.34],[31,.17]]);
  const cells=k=>{const P=new Float32Array(k*k*2).map(()=>R()),o=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*k,v=y/n*k,i=u|0,j=v|0;let a=9;for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){const m=(((j+q+k)%k)*k+(i+p+k)%k)*2,ex=i+p+P[m]-u,ey=j+q+P[m+1]-v;a=Math.min(a,ex*ex+ey*ey)}o[y*n+x]=Math.min(1,Math.sqrt(a)*1.15)}return o};
  const c1=cells(8),c2=cells(19),c3=cells(41),d=new Uint8Array(n*n*4),c=v=>v<0?0:v>255?255:v+.5|0;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,xl=y*n+(x+n-1)%n,xr=y*n+(x+1)%n,yl=((y+n-1)%n)*n+x,yr=((y+1)%n)*n+x;d[i*4]=c((soft[i]*.62+.5)*255);d[i*4+1]=c((c1[i]*.46+c2[i]*.32+c3[i]*.22)*255);d[i*4+2]=c(((wave[xr]-wave[xl])*2.6+.5)*255);d[i*4+3]=c(((wave[yr]-wave[yl])*2.6+.5)*255)}
  const t=noise=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
// what the water needs to know: x time in seconds, y how strongly the jets run (0..1), z the lamp under the pergola, w how much it steams
export const waterU=()=>({wN:{value:waterNoise()},wT:{value:new T.Vector4(0,0,0,0)},wL:{value:new T.Color(1,.85,.62)},wF:{value:null},wPx:{value:new T.Vector2(1,1)},wV:{value:null},wS:{value:null},wH:{value:null}});
// two jets under the rim: where they sit on the wall (metres from the middle) and which way they push
const JETS=`const vec4 J0=vec4(-.47,.42,.74,-.67),J1=vec4(.60,-.14,-.97,.23);
`;
// The calculation. Four small pictures that the graphics card works on, one after the other: the speed of the water (V), its pressure (Q), foam on it and bubbles in it (S), and the height of the waves (H)
export function makeSim(r,U,hi=true){
  const gl=r.getContext();if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))return null;
  const nV=hi?128:96,nS=hi?512:256,nH=hi?176:112,RT=n=>[0,1].map(()=>new T.WebGLRenderTarget(n,n,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,generateMipmaps:false})),V=RT(nV),Q=RT(nV),S=RT(nS),H=RT(nH);
  const v=x=>({value:x}),C={wN:U.wN,wT:U.wT,dt:v(0),A:v(null),B:v(null)},quad=new T.Mesh(new T.PlaneGeometry(2,2)),sc=new T.Scene(),cam=new T.Camera();quad.frustumCulled=false;sc.add(quad);
  const pass=(n,f)=>new T.ShaderMaterial({uniforms:C,depthTest:false,depthWrite:false,toneMapped:false,blending:T.NoBlending,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;varying vec2 u;uniform sampler2D A,B,wN;uniform vec4 wT;uniform float dt;
#define R ${TUB.r}
const float X=1./${n}.,D=2.*R*X;
`+JETS+`vec2 way(vec4 j,float k){float a=.42*sin(wT.x*1.31+k)+.23*sin(wT.x*2.9+k*3.);return mat2(cos(a),sin(a),-sin(a),cos(a))*j.zw;}
vec2 spot(vec4 j,float k){return j.xy+j.zw*(.21+.035*sin(wT.x*1.7+k*5.))+vec2(-j.w,j.z)*.055*sin(wT.x*1.13+k*2.);}
// how strongly water wells up here: broad over the jets, and small spots everywhere that come and go
float up(vec2 p){vec2 a=p-spot(J0,0.),b=p-spot(J1,1.7);float n=texture2D(wN,p*2.3+wT.x*vec2(.043,-.031)).r+texture2D(wN,p*2.9-wT.x*vec2(.037,.052)+.37).r-1.;return exp(-dot(a,a)/.0085)+exp(-dot(b,b)/.0085)+n*1.7;}
void main(){vec2 p=(u*2.-1.)*R;float l=length(p),in_=step(l,R*.985);${f}}`});
  const M={ // the water carries itself along, slows down, and the jets push it
    push:pass(nV,`vec2 q=texture2D(A,u).xy;q=texture2D(A,u-q*dt/(2.*R)).xy*exp(-dt*.42);for(int i=0;i<2;i++){vec4 j=i==0?J0:J1;vec2 d=way(j,float(i)*1.7),e=p-j.xy;float a=dot(e,d),s=e.x*d.y-e.y*d.x,w=.045+.20*max(a,0.);q+=d*exp(-s*s/(w*w))*smoothstep(-.03,.05,a)*exp(-max(a,0.)*2.2)*dt*3.2*wT.y;}
q+=vec2(-p.y,p.x)/(l+.1)*dt*.055*wT.y+((texture2D(wN,p*1.4+wT.x*vec2(.05,.031)).ba-.5)*3.4+(texture2D(wN,p*2.9-wT.x*vec2(.06,.083)).ba-.5)*3.)*dt*wT.y;gl_FragColor=vec4(q*in_,0.,1.);`),
    div:pass(nV,`float d=(texture2D(A,u+vec2(X,0.)).x-texture2D(A,u-vec2(X,0.)).x+texture2D(A,u+vec2(0.,X)).y-texture2D(A,u-vec2(0.,X)).y)/(2.*D)-up(p)*1.35*wT.y*smoothstep(1.,.86,l/R);gl_FragColor=vec4(texture2D(B,u).x*.7,d,0.,1.);`),
    even:pass(nV,`vec4 c=texture2D(A,u);float s=0.;for(int i=0;i<4;i++){vec2 o=i==0?vec2(X,0.):i==1?vec2(-X,0.):i==2?vec2(0.,X):vec2(0.,-X);s+=length((u+o)*2.-1.)<.985?texture2D(A,u+o).x:c.x;}gl_FragColor=vec4((s-c.y*D*D)*.25,c.y,0.,1.);`),
    flow:pass(nV,`vec2 q=texture2D(A,u).xy-vec2(texture2D(B,u+vec2(X,0.)).x-texture2D(B,u-vec2(X,0.)).x,texture2D(B,u+vec2(0.,X)).x-texture2D(B,u-vec2(0.,X)).x)/(2.*D);vec2 n=p/max(l,1e-4);q-=n*max(dot(q,n),0.)*smoothstep(.90,.97,l/R);gl_FragColor=vec4(clamp(q,-1.2,1.2)*in_,0.,1.);`),
    // foam floats: it is carried along, thins where water wells up and gathers where it sinks
    foam:pass(nS,`const float E=1./${nV}.;vec2 q=texture2D(B,u).xy;float d=(texture2D(B,u+vec2(E,0.)).x-texture2D(B,u-vec2(E,0.)).x+texture2D(B,u+vec2(0.,E)).y-texture2D(B,u-vec2(0.,E)).y)/(4.*R*E);vec2 uq=u-q*dt/(2.*R);vec4 f=mix(texture2D(A,uq),.25*(texture2D(A,uq+vec2(1.6*X,0.))+texture2D(A,uq-vec2(1.6*X,0.))+texture2D(A,uq+vec2(0.,1.6*X))+texture2D(A,uq-vec2(0.,1.6*X))),min(dt*3.,.2));vec2 a=p-spot(J0,0.),b=p-spot(J1,1.7);float s=exp(-dot(a,a)/.0055)+exp(-dot(b,b)/.0055),n=texture2D(wN,p*4.1+wT.x*vec2(.31,-.23)).g;
f.r*=clamp(1.-dt*d*.42,.7,1.3)*exp(-dt*(.42+.55*f.r));f.g*=clamp(1.-dt*d*.2,.8,1.2)*exp(-dt*.45);f.r+=dt*wT.y*(s*10.*smoothstep(.24,.68,n)+.10*smoothstep(.45,.8,n));f.g+=dt*wT.y*(s*7.+.10);gl_FragColor=vec4(min(f.rg,vec2(2.6))*step(l,R*1.03),0.,1.);`),
    // waves: every point is pulled towards its neighbours, the jets shake it
    wave:pass(nH,`vec4 c=texture2D(A,u);float s=0.;for(int i=0;i<4;i++){vec2 o=i==0?vec2(X,0.):i==1?vec2(-X,0.):i==2?vec2(0.,X):vec2(0.,-X);s+=length((u+o)*2.-1.)<.985?texture2D(A,u+o).x:c.x;}vec2 a=p-spot(J0,0.),b=p-spot(J1,1.7);float k=exp(-dot(a,a)/.012)+exp(-dot(b,b)/.012),n=texture2D(wN,p*2.6+wT.x*vec2(.41,.29)).r+texture2D(wN,p*3.4-wT.x*vec2(.33,.47)+.5).r-1.;
float w=c.y+((s-4.*c.x)*.17/(D*D)-c.y*1.15-c.x*3.)*dt+n*(k*3.1+.16)*wT.y*dt;gl_FragColor=vec4(clamp(c.x+w*dt,-.05,.05)*in_,clamp(w,-2.,2.)*in_,0.,1.);`)};
  const run=(m,to,a,b)=>{C.A.value=a?.texture||null;C.B.value=b?.texture||null;quad.material=m;r.setRenderTarget(to);r.render(sc,cam)};
  const one=dt=>{C.dt.value=dt;run(M.push,V[1],V[0]);run(M.div,Q[1],V[1],Q[0]);Q.reverse();for(let i=0;i<(hi?12:8);i++){run(M.even,Q[1],Q[0]);Q.reverse()}run(M.flow,V[0],V[1],Q[0]);run(M.foam,S[1],S[0],V[0]);S.reverse();C.dt.value=dt/3;for(let i=0;i<3;i++){run(M.wave,H[1],H[0]);H.reverse()}};
  const done=()=>{U.wV.value=V[0].texture;U.wS.value=S[0].texture;U.wH.value=H[0].texture};done();
  return{step(dt,n=1){const t=r.getRenderTarget(),ac=r.autoClear,x=r.xr.enabled;r.autoClear=false;r.xr.enabled=false;for(let i=0;i<n;i++){U.wT.value.x+=dt;one(dt)}done();r.setRenderTarget(t);r.autoClear=ac;r.xr.enabled=x},
    still(){const t=r.getRenderTarget();for(const a of[V,Q,S,H])for(const q of a){r.setRenderTarget(q);r.clear()}r.setRenderTarget(t)},dispose(){for(const a of[V,Q,S,H])for(const q of a)q.dispose();for(const k in M)M[k].dispose();quad.geometry.dispose()}}}
const G=(hi,sim)=>`uniform sampler2D wN;uniform vec4 wT;uniform vec3 wL;${sim?'uniform sampler2D wV,wS,wH;':''}
#define WC vec4(${TUB.x},${TUB.y},${TUB.r},${TUB.deep})
`+JETS+`vec2 wFlow(vec2 p,out float push){float r=length(p);vec2 v=vec2(-p.y,p.x)/(r+.08)*.075*smoothstep(0.,.35,r)*(1.-smoothstep(.60,.76,r));push=0.;
for(int i=0;i<2;i++){vec4 j=i==0?J0:J1;vec2 q=p-j.xy;float a=dot(q,j.zw),s=q.x*j.w-q.y*j.z,w=.085+.30*max(a,0.),k=exp(-s*s/(w*w))*smoothstep(-.16,.06,a)*exp(-max(a,0.)*1.9);v+=(j.zw*.30+q*.55)*k;push+=k;}
return v*(.35+.65*wT.y);}
// the same patch of water twice, each drifting along and fading out while the other fades in: it flows on and never tears
vec4 wTex(vec2 p,vec2 v,float f,vec2 o,float k){float t=wT.x*k,a=fract(t),b=fract(t+.5),w=abs(1.-2.*a);vec2 m=floor(vec2(t,t+.5));return mix(texture2D(wN,(p-v*(a-.5)/k)*f+o+m.x*.379),texture2D(wN,(p-v*(b-.5)/k)*f+o+.5+m.y*.379),w);}
`;
// live: the same water once more, drawn on top of a settled picture (photo.js), so that it goes on moving there. Where something stands in front of it, it gives way over three dots, and the smooth edge of the settled picture shows
export function waterMaterial({u,env,decode,rm,dk,sky,hi,live=false,U,sim=!!U.wS.value}){
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.05,metalness:0,...(live?{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}:{})});
  m.onBeforeCompile=s=>{for(const k in u||{})if(k!=='n')s.uniforms[k]=u[k];Object.assign(s.uniforms,U,sky,{uRm:rm,uDk:dk,uE:env});
    s.vertexShader='attribute vec2 aL;varying vec2 vL;uniform mat4 uRm;varying vec3 vRp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=aL;vRp=(uRm*modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=(live?'uniform highp sampler2D wF;uniform vec2 wPx;':'')+'varying vec2 vL;varying vec3 vRp;uniform mat4 uRm;uniform float uDk,uE;'+(u?decode(u):'float jrV=1.,jrSu=.3;float jrVeil(vec3 p){return 1.;}vec3 jrL(vec2 q){return vec3(uE);}')+SKY+G(hi,sim)+`
vec3 wBack(vec3 c){c*=1.04/(1.-.6*min(c,vec3(1.)));
#ifdef TONE_MAPPING
return c/(toneMappingExposure>0.?toneMappingExposure:1.3);
#else
return c/1.3;
#endif
}
`+s.fragmentShader.replace('#include <normal_fragment_maps>',`
vec2 wp=vRp.xy-WC.xy;float wdot=length(fwidth(vRp.xy)),wr=length(wp)/WC.z,wd=distance((uRm*vec4(cameraPosition,1.)).xyz,vRp),wj;vec2 wv=wFlow(wp,wj);float jet=wT.y,wall=smoothstep(1.,.90,wr);
${sim?`vec2 wu=wp/${(2*TUB.r).toFixed(4)}+.5;wv=texture2D(wV,wu).xy;vec2 wS2=texture2D(wS,wu).rg;const float he=1./176.;vec2 hg=vec2(texture2D(wH,wu+vec2(he,0.)).x-texture2D(wH,wu-vec2(he,0.)).x,texture2D(wH,wu+vec2(0.,he)).x-texture2D(wH,wu-vec2(0.,he)).x)/(${(4*TUB.r).toFixed(4)}*he);wj=clamp(wS2.g*.55,0.,1.);`:''}
vec4 a1=wTex(wp,wv,1.05,vec2(.13,.71),.22);vec2 wq0=wp+(a1.ba-.5)*${sim?'.03':'.085'};vec4 a2=wTex(wq0,wv${sim?'*.45':''},3.3,vec2(.57,.29),${sim?'.8':'.31'});${hi?`vec4 a3=wTex(wq0+(a2.ba-.5)*.010,wv${sim?'*.22':'*.85'},11.,vec2(.31,.83),${sim?'1.1':'.47'}),a4=wTex(wp+(a2.ba-.5)*.005,wv${sim?'*.05':'*.2'},19.,vec2(.77,.19),1.3);`:'vec4 a3=vec4(.5),a4=vec4(.5);'}
// how far the surface tips: ${sim?'the waves that were worked out, and on them':'broad swell,'} chop, and near the jets a fine boil
float boil=jet*wj,fin=smoothstep(.0042,.0009,wdot),mid=mix(.5,1.,smoothstep(.011,.002,wdot));a2.ba=(a2.ba-.5)*mid+.5;a3.ba=(a3.ba-.5)*fin+.5;vec2 wl=${sim?'hg*1.15+(a2.ba-.5)*(.05+.16*jet+.62*boil)':'(a1.ba-.5)*(.20+.34*jet+.55*boil)+(a2.ba-.5)*(.14+.42*jet+.90*boil)'}+(a3.ba-.5)*(.02+.03*jet+.16*boil);wl*=mix(.35,1.,wall);
vec3 wn=normalize(vec3(-wl,1.));normal=normalize((viewMatrix*vec4(wn.x,wn.z,-wn.y,0.)).xyz);
// foam: thick over the jets, further out it opens into lace and thins to nothing
float lace=${hi?'a2.g*.62+a3.g*.38':'a2.g'},cl=a1.r*.55+a2.r*.45,th=${sim?'wS2.r':'jet*(1.05*wj+.20+.16*smoothstep(.80,1.,wr))+(a1.r-.5)*1.25*jet+(a2.r-.5)*.85*jet-.12'},fo=${sim?'smoothstep(.16,1.20,th*.84+(lace-.56)*1.7*smoothstep(0.,.12,th))*.92':'smoothstep(.02,.62,th+(lace-.60)*1.15)*jet*.95'};
`).replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
jrV=jrVeil(vRp);vec3 jl=jrL(vL);jl=mix(jl,dot(jl,vec3(.3,.55,.15))*vec3(1.02,1.,.97),.4);irradiance+=jl*PI;iblIrradiance=vec3(0.);
vec3 wV=normalize(vRp-(uRm*vec4(cameraPosition,1.)).xyz);float lu=dot(jl,vec3(.3,.55,.15));
// into the water: the look bends at the surface and ends on the wall or the floor of the tub. Longer ways turn it blue; bubbles under the jets make it milky
vec3 wR=refract(wV,wn,.7519);if(wR.z>-.05)wR=normalize(vec3(wR.xy,-.05));float A=max(dot(wR.xy,wR.xy),1e-5),B=dot(wp,wR.xy),C=dot(wp,wp)-.5700,tw=(-B+sqrt(max(B*B-A*C,0.)))/A,tf=WC.w/-wR.z,tt=min(tw,tf);vec3 hh=vec3(wp,0.)+wR*tt;
float dp=-hh.z,fl=step(tf,tw),hr=length(hh.xy)/.755,ca=${hi?'pow(clamp(1.15-abs(texture2D(wN,hh.xy*2.1+hh.z*vec2(1.9,-1.3)+vec2(.021,.013)*wT.x).r-texture2D(wN,hh.yx*2.4+hh.z*vec2(-1.2,2.1)-vec2(.017,.024)*wT.x+.4).r)*7.,0.,1.),3.)':'.3'};
vec3 li=mix(vec3(.098,.110,.128),vec3(.080,.093,.112),fl)*(1.-.30*smoothstep(.80,1.,hr)*fl)*(.55+.45*exp(-dp*2.6));li*=.80+ca*(.42+1.9*jrSu);
vec3 wa=exp(-(tt+dp)*vec3(1.75,.62,.30)),wb=li*wa*1.2+vec3(.012,.036,.056)*(1.-exp(-tt*2.2));wb*=1.+dot(wl,vec2(-.62,-.50))*1.3;float mk=${sim?'clamp(1.-exp(-wS2.g*(.75+.7*cl)),0.,1.)':'jet*smoothstep(.12,1.05,.55*wj+cl*.95+(lace-.6)*.30-.10)'}*(1.-exp(-tt*4.5));wb=mix(wb,vec3(.30,.42,.50)*(.70+.5*cl),mk*.78);
vec3 fc=vec3(.60,.635,.655)*(.66+.30*smoothstep(.0,1.3,th)+.75*(lace-.48))*(1.+dot(wl,vec2(-.62,-.50))*.75)${hi?'*mix(1.,.42+.92*smoothstep(.16,.62,a3.g),.85*smoothstep(.012,.0032,wdot))*mix(1.,.50+.78*smoothstep(.14,.60,a4.g)+.5*smoothstep(.15,.04,a4.g),.85*smoothstep(.0048,.0014,wdot))':''};
material.diffuseColor=mix(wb,fc,fo);material.specularColor=vec3(.02);material.roughness=mix(.04,.55,fo);
// what it mirrors
vec3 rr=reflect(wV,wn);rr.z=abs(rr.z)+.004;rr=normalize(rr);vec3 sk=jrSky(vec3(rr.x,rr.z,-rr.y),kSt);sk=wBack(sk);
float tx=rr.x<0.?(.89-vRp.x)/rr.x:1e3,hy=vRp.y+rr.y*min(tx,9.),ho=smoothstep(.05,-.05,rr.z+rr.x*.57)*smoothstep(-.5,-.1,hy)*smoothstep(8.8,8.4,hy);sk=mix(sk,vec3(.034,.036,.038)*lu*1.6,ho);
float ty=rr.y<0.?(4.71-vRp.y)/rr.y:1e3,bz=vRp.z+rr.z*ty,bx=vRp.x+rr.x*ty,pin=smoothstep(.77,.97,bx)*smoothstep(5.5,5.3,bx);if(ty<50.){sk=mix(sk,vec3(.030,.031,.034)*lu*1.6,pin*smoothstep(1.78,1.92,bz)*smoothstep(2.54,2.40,bz));
float tz=(2.28-vRp.z)/rr.z;vec2 lh=vRp.xy+rr.xy*tz;float un=pin*smoothstep(1.92,1.78,bz)*smoothstep(.77,.97,lh.x)*smoothstep(5.5,5.3,lh.x)*smoothstep(-.12,.08,lh.y);sk=mix(sk,vec3(.026,.027,.030)*(lu*1.2+.02),un*step(ho,.5));
for(int i=0;i<2;i++){float px=i==0?.97:5.30,tl=(px-vRp.x)/rr.x;vec3 q=vRp+rr*tl;float gw=.034+min(tl,4.)*(.055+.10*boil+min(16.*wdot,.35));if(tl>0.)sk+=wL*wT.z*7.*(.028/gw)*exp(-pow((q.z-1.875)/gw,2.))*smoothstep(-gw,gw,q.y)*smoothstep(4.66+gw,4.66-gw,q.y);}}
float fr=.02+.98*pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),5.);radiance=vec3(0.);reflectedLight.indirectSpecular+=sk*mix(fr,.02,fo*.62);`);
    if(live)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`#include <opaque_fragment>
{vec2 wq=gl_FragCoord.xy*wPx;float dz=gl_FragCoord.z-fwidth(gl_FragCoord.z)*5.-2e-6,k=0.;for(int i=0;i<12;i++){float a=float(i)*.5236;k+=step(dz,texture2D(wF,wq+vec2(cos(a),sin(a))*wPx*(i%2==0?1.3:2.7)).r);}gl_FragColor.a=smoothstep(.35,1.,k/12.)*smoothstep(1.,.982,wr);}`)};
  m.customProgramCacheKey=()=>'water'+(sim?'s':'')+(u?u.n:'')+(hi?'h':'l')+(live?'v':'');return m}
// the steam: soft veils that rise from the water, spread and fade. One draw for all of them, and the graphics card moves them by itself
export function makeSteam(U,hi=true){
  const n=hi?22:12,g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);const a=new Float32Array(n*4);let s=77;const R=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<n;i++){const r=Math.sqrt(R())*.62,t=R()*6.2832;a.set([r*Math.cos(t),r*Math.sin(t),(i+R()*.7)/n,R()],i*4)}
  g.setAttribute('aS',new T.InstancedBufferAttribute(a,4));g.instanceCount=n;g.boundingSphere=new T.Sphere(new T.Vector3(0,0,.7),1.4);
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcColorFactor,side:T.DoubleSide,uniforms:{...U,uC:{value:new T.Color(1,1,1)}},defines:{JR_HOUSE:''},
    vertexShader:`attribute vec4 aS;uniform vec4 wT;varying vec2 v;varying vec3 w;void main(){float life=7.+3.*aS.w,k=fract(wT.x/life+aS.z),e=k*(1.-.25*k);vec3 c=vec3(aS.xy*(1.-.22*k),.05+.62*e);c.x+=.08*sin(k*4.+aS.w*20.)+.12*k*k;c.y+=.07*cos(k*3.3+aS.w*31.)-.08*k*k;float z=.22+.44*k;
vec4 p=modelViewMatrix*vec4(c,1.);float r=aS.w*6.28+wT.x*.05*(aS.w-.5)*4.;vec2 o=position.xy*mat2(cos(r),-sin(r),sin(r),cos(r));p.xy+=o*vec2(z*.86,z*1.12);v=uv;w=vec3(smoothstep(0.,.22,k)*(1.-smoothstep(.45,1.,k)),aS.z*7.3+wT.x*.021,aS.w*3.1);gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform sampler2D wN;uniform vec4 wT;uniform vec3 uC;varying vec2 v;varying vec3 w;void main(){vec2 q=v-.5;float r=1.-smoothstep(.10,.50,length(q));vec2 b=v*.42+w.yz;float n=texture2D(wN,b*.8+.16*(texture2D(wN,b*.9+wT.x*.013).ba-.5)*2.).r*.74+texture2D(wN,b*1.7-vec2(0.,wT.x*.034)).r*.26,a=r*r*w.x*smoothstep(.26,.92,n)*wT.w;gl_FragColor=vec4(uC,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
// steam scatters light and hides little: before something bright it nearly disappears
gl_FragColor=vec4(gl_FragColor.rgb*a*.55,a*.75);
}`});
  const o=new T.Mesh(g,m);o.name='steam';o.position.set(TUB.x,TUB.y,TUB.z);o.renderOrder=4;return o}
