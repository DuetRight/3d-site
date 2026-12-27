// post.js: what a camera does. The scene is drawn into a picture with a wide range of light, then: soft contact shadows from the
// depth picture, a little glow around very bright things, the curve of a film, a darker rim and fine grain.
import*as T from'three';
export function makePost(R,{small=false}={}){
 const H=T.HalfFloatType,o={depthBuffer:false,type:H},main=new T.WebGLRenderTarget(8,8,{type:H,samples:small?2:4,depthTexture:new T.DepthTexture(8,8,T.UnsignedIntType)}),ao=new T.WebGLRenderTarget(8,8,{depthBuffer:false}),ao2=new T.WebGLRenderTarget(8,8,{depthBuffer:false}),B=[0,1,2,3,4].map(()=>new T.WebGLRenderTarget(8,8,o)),
  cam=new T.OrthographicCamera(-1,1,1,-1,0,1),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const q=new T.Mesh(g),sc=new T.Scene();q.frustumCulled=false;sc.add(q);
 const vs='varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',M=(u,f)=>new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:'varying vec2 v;'+f,depthTest:false,depthWrite:false,toneMapped:false});
 const dep={tD:{value:main.depthTexture},uP:{value:new T.Vector4()},uN:{value:new T.Vector4()},uPx:{value:new T.Vector2()}};
 const POS=`uniform highp sampler2D tD;uniform vec4 uP,uN;uniform vec2 uPx;float zAt(vec2 u){float d=texture2D(tD,u).r;return d>=1.?1e6:uN.x*uN.y/(uN.y-d*(uN.y-uN.x));}vec3 pos(vec2 u,float z){return vec3((u*2.-1.)*uP.xy*z,-z);}
 float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
 const mAO=M({...dep,uR:{value:1}},`${POS}uniform float uR;void main(){float z=zAt(v);if(z>5e3){gl_FragColor=vec4(1.);return;}vec3 p=pos(v,z);
  vec2 e=uPx;float l=zAt(v-vec2(e.x,0.)),r=zAt(v+vec2(e.x,0.)),d=zAt(v-vec2(0.,e.y)),u=zAt(v+vec2(0.,e.y));vec3 dx=abs(l-z)<abs(r-z)?p-pos(v-vec2(e.x,0.),l):pos(v+vec2(e.x,0.),r)-p,dy=abs(d-z)<abs(u-z)?p-pos(v-vec2(0.,e.y),d):pos(v+vec2(0.,e.y),u)-p;vec3 n=normalize(cross(dx,dy));
  float rad=max(1.1,z*.03),sr=clamp(rad/(z*uP.y)*.5,e.y*3.,.16);float a0=ign(gl_FragCoord.xy)*3.14159,j=fract(a0*7.31),occ=0.;vec3 V=normalize(-p);
  for(int i=0;i<${small?2:3};i++){float a=a0+float(i)*3.14159/${small?2:3}.;vec2 D=vec2(cos(a)*uP.y/uP.x,sin(a))*sr;for(int s=0;s<2;s++){float hz=-1.;vec2 w=s==0?D:-D;for(int k=1;k<=${small?3:5};k++){float t=(float(k)-.6+j*.8)/${small?3:5}.;t*=t;vec2 q=v+w*t+sign(w)*e*.75;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)break;vec3 k3=pos(q,zAt(q))-p;float L=length(k3);float f=1.-smoothstep(rad*.35,rad,L);hz=max(hz,mix(-1.,dot(k3/L,n)-.06,f));}occ+=max(hz,0.);}}
  occ/=${small?4:6}.;float A=clamp(1.-occ*1.25,0.,1.);gl_FragColor=vec4(A,clamp(z/600.,0.,1.),0.,1.);}`);
 const mBl=M({...dep,tA:{value:null},uD:{value:new T.Vector2()}},`${POS}uniform sampler2D tA;uniform vec2 uD;void main(){float z=zAt(v),w=1.,s=texture2D(tA,v).r;for(int i=-3;i<=3;i++){if(i==0)continue;vec2 q=v+uD*float(i);float k=exp(-abs(zAt(q)-z)/(z*.012+.05))*exp(-float(i*i)*.12);s+=texture2D(tA,q).r*k;w+=k;}gl_FragColor=vec4(s/w,0.,0.,1.);}`);
 const mDn=M({t:{value:null},p:{value:new T.Vector2()},k:{value:0}},`uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=(vec2(i&1,i>>1)*2.-1.)*p;vec3 a=texture2D(t,v+o).rgb;if(!(a.r+a.g+a.b<1e6))a=vec3(0.);a=min(a,vec3(40.));if(k>.5){float l=max(a.r,max(a.g,a.b));a*=smoothstep(1.4,5.,l*k)/(1.+l*.06);}c+=a;}gl_FragColor=vec4(c*.25,1.);}`);
 const mUp=M({t:{value:null},p:{value:new T.Vector2()}},`uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,v).rgb*4.;for(int i=0;i<4;i++){vec2 o=(vec2(i&1,i>>1)*2.-1.);c+=texture2D(t,v+o*p).rgb*2.+texture2D(t,v+vec2(o.x*float(i&1^i>>1^1),o.y*float(i&1^i>>1))*p*1.4).rgb;}gl_FragColor=vec4(c/16.*.8,1.);}`);mUp.blending=T.AdditiveBlending;mUp.transparent=true;
 const mEnd=M({...dep,t:{value:main.texture},tA:{value:ao.texture},tB:{value:B[0].texture},uE:{value:1},uT:{value:0},uV:{value:1}},`${POS}uniform sampler2D t,tA,tB;uniform float uE,uT,uV;
  float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  vec3 film(vec3 x){const mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=I*x/.6;vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.4329510)+.238081;return clamp(O*(a/b),0.,1.);}
  void main(){vec3 c=texture2D(t,v).rgb;if(!(c.r+c.g+c.b<1e6))c=texture2D(t,v+uPx*2.).rgb;if(!(c.r+c.g+c.b<1e6))c=vec3(.02);
   {vec2 e=uPx;vec3 b=texture2D(t,v+vec2(e.x,0.)).rgb+texture2D(t,v-vec2(e.x,0.)).rgb+texture2D(t,v+vec2(0.,e.y)).rgb+texture2D(t,v-vec2(0.,e.y)).rgb;vec3 s=c+(c-b*.25)*.28;c=clamp(s,c*.7,c*1.35+.002);}
   float z=zAt(v),a=texture2D(tA,v).r;a=mix(a,1.,smoothstep(500.,2600.,z));float l=dot(c,vec3(.3,.6,.1))*uE;c*=mix(a,1.,smoothstep(.5,3.,l)*.55);
   c+=texture2D(tB,v).rgb*.055;vec2 r=(v-.5);c*=uE*(1.-dot(r,r)*.42*uV);c=film(c);
   c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));float n=hh(gl_FragCoord.xy+fract(uT*7.13)*311.)+hh(gl_FragCoord.yx+fract(uT*3.7)*173.)-1.;c+=n*.011*(1.-.5*c.g);gl_FragColor=vec4(c,1.);}`);
 let W=0,Hh=0;const pass=(m,t)=>{q.material=m;R.setRenderTarget(t);R.render(sc,cam)};
 return{main,mEnd,size(w,h){w=Math.max(8,w|0);h=Math.max(8,h|0);if(w===W&&h===Hh)return;W=w;Hh=h;main.setSize(w,h);const a=w>>1,b=h>>1;ao.setSize(a,b);ao2.setSize(a,b);B.forEach((t,i)=>t.setSize(Math.max(2,w>>(i+1)),Math.max(2,h>>(i+1))))},
  run(cam3,exposure,time){const n=cam3.near,f=cam3.far,t=Math.tan(cam3.fov*Math.PI/360);dep.uN.value.set(n,f,0,0);dep.uP.value.set(t*cam3.aspect,t,0,0);const ac=R.autoClear;R.autoClear=false;
   dep.uPx.value.set(2/W,2/Hh);pass(mAO,ao);mBl.uniforms.tA.value=ao.texture;mBl.uniforms.uD.value.set(2/W,0);pass(mBl,ao2);mBl.uniforms.tA.value=ao2.texture;mBl.uniforms.uD.value.set(0,2/Hh);pass(mBl,ao);
   for(let i=0;i<5;i++){const s=i?B[i-1]:main;mDn.uniforms.t.value=s.texture;mDn.uniforms.p.value.set(.5/s.width,.5/s.height).multiplyScalar(i?1:1);mDn.uniforms.k.value=i?0:Math.max(exposure,.51);pass(mDn,B[i])}
   for(let i=4;i>0;i--){mUp.uniforms.t.value=B[i].texture;mUp.uniforms.p.value.set(1/B[i].width,1/B[i].height);pass(mUp,B[i-1])}
   dep.uPx.value.set(1/W,1/Hh);mEnd.uniforms.uE.value=exposure;mEnd.uniforms.uT.value=time;pass(mEnd,null);R.autoClear=ac}}}
