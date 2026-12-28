// The made-up trees, shrubs, ferns, wild grass and ground around the lot. Nothing here is measured and no neighbors are drawn.
// Every tree is a trunk, limbs and hundreds of small cards with pictures of branches that were grown needle by needle (forest.webp). forest.bin holds the shapes, forest.json where each one stands.
import {image} from './pack.js';
import * as T from 'three';
import {samples} from './engine.js';
import {AIR,NIGHT} from './sky.js';
const smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
// light that trees, grass and ground share. fSun: how much of the sun comes through at a place
const LIGHT=AIR+NIGHT+`uniform highp sampler2DShadow uSh;uniform mat4 uSM;uniform vec3 uSky,uSun,kSun,kTo;uniform vec2 kDr;uniform float uSO,uSP,kG,kHi;uniform vec4 uDj;varying vec3 vW,vSh;
float fH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float fVn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(fH(i),fH(i+vec2(1.,0.)),f.x),mix(fH(i+vec2(0.,1.)),fH(i+1.),f.x),f.y);}
float fDot(){return fract(52.9829189*fract(dot(gl_FragCoord.xy+uDj.z*vec2(47.,17.)*.695,vec2(.06711056,.00583715))));}
float fSun(vec3 p,float r){if(uSO<.5||p.x<.002||p.y<.002||p.x>.998||p.y>.998)return 1.;float a=fDot()*6.2832,s=sin(a),c=cos(a);mat2 m=mat2(c,s,-s,c)*uSP*r;float l=texture(uSh,p)*.2;l+=(texture(uSh,vec3(p.xy+m*vec2(.95,.1),p.z))+texture(uSh,vec3(p.xy+m*vec2(-.2,.8),p.z))+texture(uSh,vec3(p.xy+m*vec2(-.7,-.45),p.z))+texture(uSh,vec3(p.xy+m*vec2(.35,-.9),p.z)))*.2;return l;}
// light shafts: how much of the low sun gets through on the way from the eye to here. Two places per frame while the picture settles, the usual amount while it moves
float fRay(vec3 d){if(kF.w<.02||uDj.w<.5||uSO<.5)return .5;float a=fract(fDot()*7.13+.31),r=0.;for(int i=0;i<2;i++){float t=(a+float(i))*.5;vec3 p=(uSM*vec4(cameraPosition+d*t*t,1.)).xyz;r+=p.x<.002||p.y<.002||p.x>.998||p.y>.998?.5:texture(uSh,p);}return r*.5;}
// far things fade into the air between; the mist on the ground lies in patches
vec3 fAir(vec3 c){vec3 d=vW-cameraPosition;return jrAir(c,d,cameraPosition.y,fRay(d),.35+1.3*fVn(vW.xz*.055+kDr*7.));}
`;
const LEAF_V=`attribute vec4 aA,aI;uniform mat4 uSM;uniform float uT,uOut;varying vec3 vW,vSh,vN;varying vec4 vU,vA,vI;
void main(){mat4 im=modelMatrix*instanceMatrix;vec4 w=im*vec4(position,1.);float s=aA.z*2.,q=aI.y*6.28+dot(w.xz,vec2(.21,.17));
float gu=.55+.45*sin(dot(w.xz,vec2(.13,-.08))-uT*.55)*sin(uT*.23+w.x*.05+1.);
w.xyz+=(vec3(sin(uT*1.1+q)+.5*sin(uT*2.3+q*1.7+aA.x*5.),.35*sin(uT*1.9+q*2.+aA.x*6.),cos(uT*.9+q*1.3)+.4*sin(uT*2.9+aA.x*9.))+vec3(.9,-.1,-.5)*gu)*s*.017*(.5+gu);
vN=normalize(mat3(im)*normal);vA=aA;vI=aI;vU=vec4(uv,uv*32.);vW=w.xyz;vSh=(uSM*vec4(w.xyz+kSunV*.16,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*w;}`.replace('uniform mat4 uSM;','uniform mat4 uSM;uniform vec3 kSunV;');
const LEAF_F=`uniform sampler2D uC,uM,uK;varying vec3 vN;varying vec4 vU,vA,vI;uniform float uOut,uFine;
${LIGHT}
void main(){float kd=floor(vA.y*8.5+.01),dt=fDot();if(vI.x<.995&&vI.x<=dt)discard;
#ifdef NEAR
if(uOut>.5&&distance(vW,cameraPosition)<1.2+2.*dt)discard;
#endif
vec4 c=texture2D(uC,vU.xy);vec3 m=texture2D(uM,vU.xy).rgb,b=texture2D(uK,vU.zw).rgb,n=normalize(vN),V=normalize(cameraPosition-vW),dx=dFdx(vW),dy=dFdy(vW),g=normalize(cross(dx,dy)),col;if(dot(g,V)<0.)g=-g;float ao=1.,tr=0.,gloss=0.;
if(kd>.5){      // trunk and limbs: bark, with moss where the light is soft
float h=b.g;col=kd<3.5?mix(.16,1.05,h*h)*(kd<1.5?mix(vec3(.16,.105,.068),vec3(.232,.214,.178),h):kd<2.5?mix(vec3(.15,.12,.09),vec3(.29,.27,.23),h):mix(vec3(.20,.10,.06),vec3(.31,.225,.17),h)):vec3(.30,.295,.27)*mix(.62,1.,h)*(.70+.5*fVn(vU.zw*vec2(7.,3.)));col*=mix(.42,1.,smoothstep(.2,.45,vA.x));float mo=fVn(vW.xy*2.1+vW.z*1.3)*.6+fVn(vW.zy*6.3+vW.x*4.)*.4;mo=smoothstep(.50,.72,mo+.16*n.y-.03*max(vW.y-1.,0.)+(kd>1.5&&kd<2.5?.10:0.));col=mix(col,vec3(.055,.085,.018)*(.5+1.3*h),mo*.85);n=normalize(n-(b.r-b.g*.92)*2.4*normalize(cross(n,vec3(0.,1.,0.))+1e-4));ao=(.45+.65*h)*mix(.45,1.,b.b/max(b.g,.05));}
else{vec2 dd=max(abs(dFdx(vU.xy)),abs(dFdy(vU.xy)))*2048.;float lod=max(0.,log2(max(dd.x,dd.y))),a=c.a*(1.+min(lod,4.)*.15);
float dq=fract(dt+vA.x*7.31+vI.y*3.7),fz=smoothstep(.3,1.6,lod);if(uDj.w>.5){if(a<mix(.24+.44*dq,.05+.90*dq,fz))discard;c.a=1.;}else{a=mix((a-.46)/max(fwidth(a),.0001)+.5,(a-.05)*1.11+(dq-.5)*.36,fz);if(a<.12)discard;c.a=clamp(a,0.,1.);}
col=c.rgb*c.rgb*(c.rgb*.305+.695);col=mix(vec3(dot(col,vec3(.25,.65,.10))),col,.88);ao=m.b*sqrt(m.b)*1.12;
// the lean of the needles and leaves in the picture, laid on the card
vec2 ux=dFdx(vU.xy),uy=dFdy(vU.xy);vec3 pp=cross(dy,g),qq=cross(g,dx),t=pp*ux.x+qq*uy.x,bt=pp*ux.y+qq*uy.y;float iv=inversesqrt(max(max(dot(t,t),dot(bt,bt)),1e-12));vec3 q=vec3(m.rg*2.-1.,0.);q.z=sqrt(max(0.,1.-dot(q.xy,q.xy)));vec3 l=normalize(t*iv*q.x-bt*iv*q.y+g*max(q.z,.25));n=normalize(n*.72+l*.75);
float nd=step(vU.x,.7499)*step(vU.y,.7499);tr=mix(.20,.16,nd);gloss=mix(.05,.028,nd);col*=mix(.80,1.20,vA.x)*(nd>.5?vec3(1.):vU.x>.7499&&vU.y>.7499?vec3(.50,.60,.40):vec3(.74,.74,.68))*mix(vec3(1.),mix(vec3(.86,1.,.98),vec3(1.14,1.03,.82),vI.w),.8)*mix(vec3(1.),vec3(.56,.52,.60),kNi.y*(1.-nd));}
float nl=dot(n,kSun),sh=mix(fSun(vSh,5.),smoothstep(.22,.66,vA.w),vI.z)*(kd>.5?mix(.30,1.,smoothstep(.25,.8,vA.w)):1.),op=vA.w,gl=max(dot(-V,kSun),0.);
vec3 fr=vec3(clamp(nl*.80+.20,0.,1.)),bk=vec3(.95,1.04,.42)*tr*clamp(.35-nl*.65,0.,1.)*(1.+2.6*gl*gl*gl);
vec3 S=uSky*kNi.w,D=uSun*kNi.z,l=S*op*(.36+.66*(n.y*.5+.5))*mix(.34,1.12,ao)+D*sh*(fr+bk)*mix(.36,1.08,ao);l+=D*vec3(.030,.032,.012)*(1.-op)*mix(.4,1.,sh);
// what reaches only the tops: the first sun of the morning, the afterglow of the evening
float g2=max(dot(-V,kRm),0.);l+=kTo*smoothstep(1.,9.5,vW.y)*op*mix(.3,1.,op)*(clamp(dot(n,kRm)*.75+.25,0.,1.)+vec3(.95,1.05,.42)*tr*(.4+3.*g2*g2*g2))*mix(.4,1.08,ao);
vec3 o=jrNight(col*l+D*sh*gloss*pow(max(dot(n,normalize(V+kSun)),0.),22.)*ao);
gl_FragColor=vec4(o,c.a);if(kd>.5)gl_FragColor.a=1.;
#include <tonemapping_fragment>
gl_FragColor.rgb=fAir(gl_FragColor.rgb);
#include <colorspace_fragment>
}`;
const DEPTH_F=`uniform sampler2D uC;varying vec4 vU,vA,vI;varying vec3 vN,vW,vSh;void main(){if(vI.z>.5)discard;if(vA.y<.06&&texture2D(uC,vU.xy).a<.42)discard;gl_FragColor=vec4(1.);}`;
export async function makeForest({base,renderer,H,SU,hi=true,edge,soil}){
  const take=async(f,n=3)=>{for(;;)try{const r=await fetch(base+f);if(!r.ok)throw new Error(f+' '+r.status);return r}catch(e){if(!--n)throw e;await new Promise(q=>setTimeout(q,700))}},s=hi?'':'-s';
  const pic=(f,srgb,rep)=>image(base+f).then(i=>{const t=new T.Texture(i);t.needsUpdate=true;t.flipY=false;t.anisotropy=rep?8:4;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;return t});
  const[J,buf,uC,uM,uK]=await Promise.all([take('forest.json').then(r=>r.json()),take('forest.bin').then(r=>r.arrayBuffer()).then(b=>new Uint8Array(b,0,2)[0]===31?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b),pic(`tex/forest${s}.webp`),pic(`tex/forest-n${s}.webp`),pic('tex/trunk.webp',0,1)]);
  const none=new T.DepthTexture(1,1,T.UnsignedIntType);none.compareFunction=T.LessEqualCompare;none.needsUpdate=true;      // stands in until the sun has looked once
  const col=H.col,v3=()=>new T.Vector3(),SM=new T.Matrix4(),U={uC:{value:uC},uM:{value:uM},uK:{value:uK},uSky:{value:col['out:sky']??=v3()},uSun:{value:col['out:any']??=v3()},kSun:SU.kSun,kSunV:SU.kSun,kG:SU.kG,kHi:SU.kHi,kF:SU.kF,kFa:SU.kFa,kFg:SU.kFg,kRm:SU.kRm,kNi:SU.kNi,kTo:SU.kTo,kDr:SU.kDr,uSh:{value:none},uSM:{value:SM},uSO:{value:0},uSP:{value:1/2048},uT:{value:0},uOut:{value:0},uDj:H.near?.uDj||{value:new T.Vector4()}};
  const o=new T.Group();o.name='field';
  const mat=near=>{const m=new T.ShaderMaterial({uniforms:U,vertexShader:LEAF_V,fragmentShader:LEAF_F,side:T.DoubleSide,alphaToCoverage:true});m.defines={JR_HOUSE:''};if(near)m.defines.NEAR='';return m},big=mat(0),low=mat(1);
  // ---- the ground: it rises and falls gently, and it knows where a tree darkens it
  const c=[-8.5,.9],n=edge.length*3,R=[-1.85,-.35,0,.6,1.2,2,3,4,5,6,7,8,9,10.2,11.6,13.2,15,17,19.5,22.5,26,30,35,42,52,66,88],wave=(x,y)=>.30*Math.sin(x*.21+.6*Math.sin(y*.17))*Math.sin(y*.19+.7)+.14*Math.sin(x*.53+1.1)*Math.sin(y*.47+.4);
  const fine=[...Array(n)].map((_,i)=>{const a=edge[i/3|0],b=edge[((i/3|0)+1)%edge.length],k=i%3/3;return a.map((v,j)=>v+(b[j]-v)*k)}),flat=x=>smooth(-22.4,-23.6,x)*(1-smooth(-31.6,-34.5,x));
  // how high the ground lies at a distance d from the edge of the lot, where the lot itself ends at z
  const rise=(z,d,x,y)=>{const k=smooth(0,20,d),s=flat(x);return((z-.05)*(1-k)-2.0*k+wave(x,y)*smooth(.8,7,d))*(1-s)+(-2.62+Math.max(0,z+2.55)*(1-smooth(0,1.4,d)))*s},ST=-31.62;
  const over=(x,y)=>-2.50+(-.10+wave(x,y)*1.1-.012*Math.min(40,ST-x))*smooth(0,5,ST-x),hAt=(e,x,y)=>{if(x<ST)return over(x,y);let bi=0,bd=1e9;for(let i=0;i<n;i++){const q=fine[i],d=(q[0]-x)**2+(q[1]-y)**2;if(d<bd){bd=d;bi=i}}return rise(fine[bi][e],Math.sqrt(bd),x,y)};
  const NY=76,lay=(e,deep=.65)=>{const P=[];R.forEach((d,j)=>fine.forEach(q=>{const x=q[0],y=q[1],z=q[e],l=Math.hypot(x-c[0],y-c[1]),X=x+(x-c[0])/l*d,Y=y+(y-c[1])/l*d;P.push(X,j<3?z-.05-(j===2?0:j?deep>1?.9:.24:deep):rise(z,d,X,Y)-.30*smooth(-23.15,-23.9,X),-Y)}));P.push(-6,-1.35,-3.4);for(const[x,z]of[[-23.12,-2.62],[-27.3,-2.60],[-31.46,-2.62],[-31.47,-2.49],[ST,-2.48],...[.4,1,1.9,3,4.5,6.5,9,12,16,21,28,38,54].map(q=>[ST-q,0])])for(let i=0;i<=NY;i++){const y=-94+i*190/NY;P.push(x,z||over(x,y),-y)}return new T.Float32BufferAttribute(P,3)},G=[lay(2),lay(3),lay(2,1.7)],I=[];
  for(let j=0;j<R.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;const x=k=>G[1].getX(k);if(Math.max(x(a),x(b),x(a+n),x(b+n))>-24.5)I.push(a,a+n,b,b,a+n,b+n)}for(let j=0;j<17;j++)for(let i=0;i<NY;i++){const a=R.length*n+1+j*(NY+1)+i;I.push(a,a+NY+1,a+1,a+1,a+NY+1,a+NY+2)}const whole=[...I];for(let i=0;i<n;i++)whole.push(i,(i+1)%n,R.length*n);
  const g=new T.BufferGeometry();g.setAttribute('position',G[1]);g.setIndex(I);const sd=J.shade,shade=new T.DataTexture(new Uint8Array(buf,sd.o,sd.n*sd.n).slice(),sd.n,sd.n,T.RedFormat);shade.magFilter=T.LinearFilter;shade.minFilter=T.LinearFilter;shade.needsUpdate=true;
  const[tG,tL]=await Promise.all([pic('tex/meadow.webp',0,1).catch(()=>null),pic('tex/litter.webp',0,1).catch(()=>null)]);
  const gm=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,defines:{JR_HOUSE:''},uniforms:{...U,dt:{value:soil},uTg:{value:tG},uTl:{value:tL},uTs:{value:shade},uTw:{value:new T.Vector4(sd.c[0],sd.c[1],sd.w,0)}},
    vertexShader:'uniform mat4 uSM;uniform vec3 kSunV;varying vec3 vW,vSh;void main(){vec4 q=modelMatrix*vec4(position,1.);vW=q.xyz;vSh=(uSM*vec4(q.xyz+vec3(0.,.25,0.)+kSunV*.25,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader:`uniform sampler2D dt,uTg,uTl,uTs;uniform vec4 uTw;
${LIGHT}
vec4 two(sampler2D t,vec2 p,float w){vec4 a=texture2D(t,p*.5),b=texture2D(t,mat2(.7986,-.6018,.6018,.7986)*p*.437+.37);return mix(a,b,smoothstep(.35,.65,w));}
void main(){vec2 p=vW.xz;float r=length(p-vec2(-8.5,-.9)),w1=fVn(p*.37),w2=fVn(p*.11+3.),w3=fVn(p*1.7+9.);
float op=texture2D(uTs,(vec2(p.x,-p.y)-uTw.xy)/(2.*uTw.z)+.5).r;vec4 G=two(uTg,p,w1),L=two(uTl,p*1.1,w1);
float lm=smoothstep(.40,.62,(1.-op)*1.15+.30*w3+.22*w1-.10+(L.a-G.a)*.35);vec4 q=mix(G,L,lm);vec3 c=q.rgb*q.rgb*(q.rgb*.305+.695);float h=q.a,fw=smoothstep(9.,34.,length(vW-cameraPosition));c=mix(c,vec3(dot(c,vec3(.3,.55,.15)))*vec3(.86,1.10,.42),.45*(1.-lm)+.38*lm);c=mix(c,vec3(.050,.066,.022)*(.55+.9*h),fw*.55);
c*=mix(vec3(1.),mix(vec3(.82,.98,.80),vec3(1.24,1.06,.78),smoothstep(.3,.75,w2*.6+w1*.4)),1.-lm*.7)*(.78+.44*fVn(p*.62+17.));
// the street: asphalt, a gutter, worn lanes
float s=smoothstep(-23.05,-23.2,p.x)*smoothstep(-31.465,-31.455,p.x),la=abs(abs(p.x+27.2)-1.95),ey=length(vW-cameraPosition);vec3 y=vec3(.066,.0615,.0565)*mix(1.,mix(.55,1.5,texture2D(dt,mat2(.8,.6,-.6,.8)*p*2.3).g*texture2D(dt,mat2(.28,.96,-.96,.28)*p*5.3+.3).g*1.8),1.-smoothstep(5.,42.,ey))*(.84+.3*fVn(p*vec2(.45,.09)))*(1.+.13*(1.-smoothstep(.16,.52,abs(la-.8))))*mix(.72,1.,smoothstep(-23.2,-23.75,p.x));
float cb=smoothstep(-31.44,-31.45,p.x)*smoothstep(-31.63,-31.62,p.x);c=mix(c,y,s);c=mix(c,vec3(.27,.26,.24)*(.8+.4*texture2D(dt,p*3.).g),cb);h=mix(h,.7,max(s,cb));
float sh=fSun(vSh,6.),gs=1.-max(s,cb);vec3 V=normalize(cameraPosition-vW);float gl=max(dot(-V,kSun),0.);
// blades stand upright: a low sun strikes their tips, and shines through them against the light
vec3 l=uSky*mix(.95,.62,gs)*mix(1.,mix(.35,1.15,h),gs)*mix(.30,1.,op)*mix(1.,kNi.w,gs)+uSun*mix(1.,kNi.z,gs)*sh*mix(vec3(max(kSun.y,.05)*1.02),vec3(.52,.53,.46)*mix(.22,1.35,h*h)*(1.+vec3(.9,1.1,.2)*gl*gl)*mix(1.,1.15,kHi),gs)*mix(.55,1.,op);
gl_FragColor=vec4(jrNight(c*l),1.-smoothstep(66.,86.,r));
#include <tonemapping_fragment>
gl_FragColor.rgb=fAir(gl_FragColor.rgb);
#include <colorspace_fragment>
}`});
  const gr=new T.Mesh(g,gm);gr.name='ground around the lot';gr.renderOrder=-2;gr.frustumCulled=false;o.add(gr);
  // ---- shapes, and where they stand
  const shapes={},shape=k=>shapes[k]??=(()=>{const d=J.kinds[k],a=(o,A,c,n)=>new T.BufferAttribute(new A(buf,o,d.n*c),c,n);return{d,at:{position:a(d.p,Int16Array,4,true),normal:a(d.q,Int8Array,4,true),uv:a(d.u,Uint16Array,2,true),aA:a(d.a,Uint8Array,4,true)},ix:new T.BufferAttribute(new(d.n<65536?Uint16Array:Uint32Array)(buf,d.i,d.t),1)}})();
  const trees=[],bins=new Map(),qt=new T.Quaternion(),UP=new T.Vector3(0,1,0),E=[2,3,2];
  const sector=(x,y)=>x<-23?'s':x>8.5?'b':y>4?'a':'d';
  const add=(k,x,y,a,sx,sy,rest,m,tree)=>{const b=`${k}|${sector(x,y)}|${m}`;if(!bins.has(b))bins.set(b,[]);bins.get(b).push({x,y,a,sx,sy,rest,tree})};
  for(const t of J.trees){const[k,x,y,a,s,h,near,fl]=t,kind=hi&&near>1||!J.kinds[k+'_far']?k:hi&&near&&J.kinds[k+'_mid']?k+'_mid':hi&&near||near>1?(J.kinds[k+'_mid']?k+'_mid':k):k+'_far',d=J.kinds[kind],q={x,y,z:0,R:d.r*s,h:d.h*h,want:1,v:1,fl,cone:/fir|hem|ced/.test(k),to:[]};trees.push(q);add(kind,x,y,a,s,h,[1,(x*7.3+y*3.1)%1,0,(Math.sin(x*3.7+y*5.1)*.5+.5)],'big',q)}
  J.shrubs.forEach((t,i)=>{if(!hi&&i%2)return;const[k,x,y,a,s]=t;add(k,x,y,a,s,s*(.85+.3*((i*.618)%1)),[1,(i*.618)%1,0,(i*.37)%1],'low')});J.grass.forEach((t,i)=>{if(!hi&&i%3)return;const[k,x,y,a,s]=t;add(k,x,y,a,s,s*(.8+.5*((i*.618)%1)),[1,(i*.618)%1,0,(i*.37)%1],'low')});
  const sets=[];for(const[b,L]of bins){const[k,,m]=b.split('|'),{d,at,ix}=shape(k),q=new T.BufferGeometry();for(const n in at)q.setAttribute(n,at[n]);q.setIndex(ix);const aI=new T.InstancedBufferAttribute(new Uint8Array(L.length*4),4,true);q.setAttribute('aI',aI);const me=new T.InstancedMesh(q,m==='big'?big:low,L.length);me.name=k;L.forEach((p,i)=>{aI.array.set(p.rest.map(v=>Math.round(v*255)),i*4);if(p.tree)p.tree.to.push([aI,i*4])});me.userData={L,M:d.m};sets.push(me);o.add(me)}
  let pl=1;const stand=()=>{const m=new T.Matrix4(),p=v3(),sc=v3();for(const me of sets){const M=me.userData.M;me.userData.L.forEach((t,i)=>{const z=hAt(E[pl],t.x,t.y)-(t.tree?.06:.02);if(t.tree)t.tree.z=z;me.setMatrixAt(i,m.compose(p.set(t.x,z,-t.y),qt.setFromAxisAngle(UP,t.a),sc.set(t.sx*M,t.sy*M,t.sx*M)))});me.instanceMatrix.needsUpdate=true;me.computeBoundingSphere()}};stand();
  // ---- what the sun sees, taken once for each height of the sun: how far the first leaf, roof or fence is
  const dm=new T.ShaderMaterial({uniforms:U,vertexShader:LEAF_V,fragmentShader:DEPTH_F,side:T.DoubleSide,colorWrite:false}),om=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false});let rt=null;
  o.userData.samples=[...samples(om),samples(dm)[1]];const sunMap=house=>{const D=SU.kSun.value,bit=D.y>.2?2:1,cam=new T.OrthographicCamera(-1,1,1,-1,0,1),x=v3(),a=v3().setScalar(1e9),b=v3().setScalar(-1e9);cam.position.set(-8,0,-1).addScaledVector(D,90);cam.lookAt(-8,0,-1);cam.updateMatrixWorld();for(const X of[-48,34])for(const Y of[-3,17])for(const Z of[-36,30]){x.set(X,Y,Z).applyMatrix4(cam.matrixWorldInverse);a.min(x);b.max(x)}Object.assign(cam,{left:a.x,right:b.x,bottom:a.y,top:b.y,near:Math.max(.1,-b.z-20),far:-a.z+20});cam.updateProjectionMatrix();
    const w=hi?3072:1536,h=Math.max(512,Math.min(w,Math.round(w*(b.y-a.y)/(b.x-a.x)/256)*256));rt?.dispose();rt=new T.WebGLRenderTarget(w,h,{format:T.RedFormat,generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter});const t=rt.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);t.compareFunction=T.LessEqualCompare;t.minFilter=t.magFilter=T.LinearFilter;U.uSP.value=1/h;
    for(const q of trees)for(const[at,i]of q.to){at.array[i+2]=q.fl&bit?255:0;at.needsUpdate=true}
    const t0=renderer.getRenderTarget(),ac=renderer.autoClear,sc=new T.Scene(),par=o.parent,hid=[];renderer.setRenderTarget(rt);renderer.autoClear=false;renderer.clear();U.uSO.value=0;U.uSh.value=none;
    if(house){const hp=house.parent;house.traverse(q=>{const m=q.material;if(q.visible&&(q.isSprite||q.isMesh&&(m.transparent||m.isMeshBasicMaterial||/glass|water|flame/.test(q.name)))){hid.push(q);q.visible=false}});sc.add(house);sc.overrideMaterial=om;renderer.render(sc,cam);sc.overrideMaterial=null;hid.forEach(q=>q.visible=true);if(hp)hp.add(house);else sc.remove(house)}
    gr.visible=false;const was=sets.map(m=>m.material);for(const m of sets){m.material=dm;if(/^grass/.test(m.name))m.visible=false}sc.add(o);renderer.render(sc,cam);sets.forEach((m,i)=>{m.material=was[i];m.visible=true});gr.visible=true;if(par)par.add(o);else sc.remove(o);renderer.setRenderTarget(t0);renderer.autoClear=ac;
    SM.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);U.uSh.value=t;U.uSO.value=1};
  // ---- trees that stand between the visitor and the house step aside. Whoever stands on the lot sees them all
  const LOT=[];for(const x of[-22,-17,-12,-7.2,-3,.9,5.6])for(const y of[-7.4,-3,1.2,5.4,9.6])LOT.push([x,y,x>-7.5&&x<1&&y>-.3&&y<8.5?2.6:-.9]);LOT.push([-3.2,4.1,4.4],[-6.9,4.1,4.2],[.6,4.1,4.2]);
  const eye=[0,0,0];let was='';o.userData.near=(p,dt,hold)=>{if(!hold)U.uT.value+=dt;      // while the picture settles, the wind holds its breath
    const w=p[0]>-23.5&&p[0]<6.4&&p[1]>-8.4&&p[1]<10.6&&p[2]<4.6,k=p.map(v=>v.toFixed(2)).join()+w;U.uOut.value=w?0:1;
    if(k!==was){was=k;for(const t of trees){t.want=1;if(w)continue;const ex=p[0],ey=p[1],ez=p[2];if(Math.hypot(ex-t.x,ey-t.y)<t.R+1.4&&ez<t.z+t.h+1.5){t.want=0;continue}
      for(const s of LOT){const dx=s[0]-ex,dy=s[1]-ey,u=((t.x-ex)*dx+(t.y-ey)*dy)/(dx*dx+dy*dy);if(u<0||u>.97)continue;const z=ez+(s[2]-ez)*u,q=(z-t.z)/t.h;if(q<.02||q>1)continue;if(Math.hypot(ex+dx*u-t.x,ey+dy*u-t.y)<t.R*(t.cone?1.05-q*.95:.95)){t.want=0;break}}}}
    let go=false;for(const t of trees)if(t.v!==t.want){const d=t.want-t.v,s=dt*2.2;t.v=dt>0&&Math.abs(d)>s?t.v+Math.sign(d)*s:t.want;for(const[a,i]of t.to){a.array[i]=Math.round(t.v*255);a.needsUpdate=true}go=true}return go};
  Object.assign(o.userData,{planned:(v,dug)=>{const k=v?1:dug?2:0;      // dug: today's back yard lies lower than its fences in places, there the forest floor under it goes deeper
    if(k!==pl){pl=k;g.setAttribute('position',G[k]);stand()}},fill:v=>g.setIndex(v?whole:I),sunMap,trees,sets,U,ground:gr,hAt,dispose(){rt?.dispose();none.dispose();[uC,uM,uK,tG,tL,shade].forEach(t=>t?.dispose());dm.dispose();om.dispose()}});
  return o}
