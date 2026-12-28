// The first ten seconds. While the model loads, the house comes together out of points of light, like a laser scan that turns into the real place:
//   dust in the evening dark, the ground in rings, the edges, the rooms with their furniture seen through each other, walls and roof, trees and sky. How far it has come is how far the page has loaded.
//   At the last moment every point lies exactly where it lies in the finished picture, and the points melt into it.
// model/points.bin holds the points (make_points.mjs takes them from the finished page itself: one picture with its depth from the opening camera, the rooms, the edges, the ground).
// This file runs twice: in the page, where it listens to the loading, and in a worker of its own, where it draws. So the points keep moving while the page is busy. Without workers it draws in the page.
// Should anything here fail, the page opens with its plain loading picture.
//   index.html: <script type="module" src="opening.js"></script> before app.js, and class "opening" on <html>
//   opening.scan(st) gives the same points to the look-around and the tour (melt(0..1), see there)
//   app.js:     opening.at(p) while it loads (p 0..1), opening.view() is the camera to start from, await opening.end(st) when all is there, opening.off() to do without
const HOME={p:[-17.6,-14.2,4.6],l:[-3.6,3.2,1.0],f:40},LOW={p:[-17.6,-14.2,4.6],l:[-2.55,2.35,-1.4],f:40};      // LOW: for upright screens, from the same place. The whole house from the porch to the deck stairs fits, and it stands a little higher, so that the greeting has room below it
const LAST=.85,LEAST=2.8,CLOSE=.65;      // seconds: how long the melting takes, the earliest it may start (counted from the opening of the page), what is left to build once all is loaded
const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const round=(p,l)=>{const q=sub(p,l),d=Math.hypot(...q);return{az:Math.atan2(q[1],q[0]),el:Math.asin(q[2]/d),d}};
const axes=(p,l)=>{const F=unit(sub(l,p)),R=unit(cross(F,[0,0,1]));return{F,R,U:cross(R,F)}};

// ---------- the data
export async function unpack(buf,whole=true){      // whole=false: only the free points, for the look-around
  let u=new Uint8Array(buf);if(u[0]===31&&u[1]===139)u=new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  if(String.fromCharCode(u[0],u[1],u[2],u[3])!=='JRP1')throw Error('points: not the right file');
  const n=new DataView(u.buffer).getUint32(4,true),J=JSON.parse(new TextDecoder().decode(u.subarray(8,8+n))),at=k=>u.subarray(8+n+J[k].o,8+n+J[k].o+J[k].n),img=new Blob([at('pic')],{type:'image/webp'});
  const pic=whole&&await createImageBitmap(img,{premultiplyAlpha:'none',colorSpaceConversion:'none'}).catch(()=>createImageBitmap(img));
  const{w,h}=J.lo,lo=at('lo'),hi=at('hi'),dep=whole&&new Uint16Array(w*h);if(whole)for(let j=0,q=0;j<h;j++)for(let i=0;i<w;i++,q++){const l=i?dep[q-1]&4095:0,d=j?dep[q-w]&4095:0,e=i&&j?dep[q-w-1]&4095:0,g=!i?d:!j?l:e>=Math.max(l,d)?Math.min(l,d):e<=Math.min(l,d)?Math.max(l,d):l+d-e,s=lo[q]|(hi[q]&15)<<8,v=s&1?-1-(s>>1):s>>1;dep[q]=(g+v)&4095|(hi[q]>>4)<<12}
  const P=at('pts'),c=J.pts.c,pos=new Uint16Array(c*4),col=new Uint8Array(c*4),st=(()=>{let s=Math.floor(c*.6180339)|1;const g=(a,b)=>b?g(b,a%b):a;while(g(s,c)!==1)s+=2;return s})();let k=0;const ends=[];J.pts.cnt.reduce((a,b,i)=>ends[i]=a+b,0);
  // mixed up evenly, so that the first few thousand of them already show the whole
  for(let i=0,q=0;i<c;i++,q=(q+st)%c){let e=0;while(q>=ends[e])e++;for(let a=0;a<3;a++)pos[i*4+a]=P[c*a*2+q]<<8|P[c*(a*2+1)+q];pos[i*4+3]=e;const v=P[c*6+q]<<8|P[c*7+q];col[i*4]=(v>>11)*8.226;col[i*4+1]=(v>>5&63)*4.048;col[i*4+2]=(v&31)*8.226;col[i*4+3]=255}
  return{J,pic,dep,pos,col}}

// ---------- the drawing
const TOP=`#version 300 es
precision highp float;precision highp int;precision highp usampler2D;
uniform float uA[65],uNow,uG,uCalm,uFin,uMelt,uDp,uK,uPass,uBand,uLum;uniform vec3 uE,uR,uU,uF;uniform vec4 uC;out vec4 vC;out float vS;
float h(uint n){n^=n>>16;n*=0x7feb352dU;n^=n>>15;n*=0x846ca68bU;n^=n>>16;return float(n>>8)/16777216.;}
// how many seconds ago the building reached this stage (below 0: not yet)
float age(float a){float x=clamp(a,0.,.9999)*64.;int i=int(x);return uNow-mix(uA[i],uA[i+1],x-float(i));}
vec4 put(vec3 P,out float z){vec3 q=P-uE;z=dot(q,uF);return vec4(uC.x*z+uC.z*dot(q,uR),uC.y*z+uC.w*dot(q,uU),1.003757*z-.60113,z);}
vec3 swirl(vec3 p,float s,float t){return vec3(sin(p.y*.9+s*6.3+t*.7)+.5*sin(p.z*1.7+s*11.),cos(p.x*.8+s*5.1+t*.6)+.5*cos(p.z*1.3+s*9.),.6*sin(p.x*.7+p.y*.6+s*7.7+t*.8));}
// the beam of the scanner turns around the house and leaves a short glow on what is there already
float beam(vec3 P){return(1.-uCalm)*exp(-9.*mod(uBand-atan(P.y-3.6,P.x+3.4),6.28319));}
// a point is bright when it is found and cools down
float glow(float A,float s){return smoothstep(0.,mix(.16,1.1,uCalm),A)*(.62+(1.-uCalm)*s*exp(-A*2.6));}
void none(){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;vC=vec4(0.);vS=0.;}
const vec3 WARM=vec3(1.,.86,.66);
`;
// the finished picture, taken apart: every dot of it is a point at its true distance
const SKIN_V=TOP+`uniform sampler2D tP;uniform usampler2D tD;uniform vec3 uO,uR0,uU0,uF0;uniform vec4 uX,uQ;uniform vec2 uZ;uniform float uSp;out vec2 vU,vR;
float soft(float d,float l){return l>0.?d/l:1.;}
void main(){uint id=uint(gl_VertexID);uvec2 q=id*uvec2(3242174889U,2447445414U);vec2 u=(vec2(q>>10U)+.5)/4194304.;vU=vec2(u.x,1.-u.y);vR=vec2(0.);uint d=texelFetch(tD,ivec2(u*vec2(textureSize(tD,0))),0).r;float cls=float(d>>12),e=float(d&4095U),z0=cls<.5?82.:exp(mix(uZ.x,uZ.y,(e-1.)/4094.)),z;
vec2 X=mix(uX.xz,uX.yw,u);vec3 P=uO+(uR0*X.x+uU0*X.y+uF0)*z0,o=vec3(0.),P1=P;float r1=h(id),r2=h(id^0x9E3779B9U),r3=h(id*7U+3U),rr=min(1.,length(P.xy-vec2(-3.2,4.1))/24.),f,a1,a2,D=1.15;
bool home=P.x>-9.7&&P.x<7.&&P.y>-1.5&&P.y<9.9;
if(cls<.5){float up=clamp((X.y-.05)/.48,0.,1.);f=.03;a1=.03+.60*r3;a2=.80+.09*up;}
else if(cls<1.5&&home){float hz=clamp((P.z+2.4)/6.9,0.,1.);f=.34;a1=.47+.17*hz;a2=.64+.17*hz;D=1.3;o=P.z>2.45?vec3(0.,0.,1.8+2.4*r2)+swirl(P,r3,uNow)*.7:vec3(normalize(P.xy-vec2(-3.2,4.1))*(.6+1.8*r2),-.9*r3)+swirl(P,r3,uNow)*.4;}
else if(cls<3.5){f=.24;a1=.02+.19*rr;a2=.53+.17*rr;o=vec3(0.,0.,-.5-.7*r2)+swirl(P,r3,uNow)*.22;}
else{float th=clamp((P.z+2.2)/22.,0.,1.);f=.24;a1=.58+.20*th+.03*r3;a2=.71+.15*th;D=1.4;o=vec3(0.,0.,-1.2-2.6*r2)+swirl(P,r3,uNow)*.9;}
bool first=r1<f;float A=age(first?a1:a2-.02+.045*r3);if(A<=0.&&uFin<=0.){none();return;}
// where the window reaches beyond the picture its rim is ragged
if(min(min(soft(X.x-uX.x,uQ.x),soft(uX.y-X.x,uQ.y)),min(soft(X.y-uX.z,uQ.z),soft(uX.w-X.y,uQ.w)))<r2){none();return;}A=max(A,0.);
float m=max(smoothstep(0.,.65,age(a2+.015+.035*r2)),uFin),k=clamp(A/D,0.,1.);k=1.-(1.-k)*(1.-k)*(1.-k);k=max(max(k,uCalm),uFin);P=P1+o*(1.-k);
vec4 g=put(P,z);if(z<.4||m<.01&&uPass<.5||m>.995&&uPass>.5&&uMelt<=0.){none();return;}
vec3 c=textureLod(tP,vec2(u.x,1.-u.y),uPass<.5?0.:1.).rgb;float full=uK*uSp*z0/z,w=clamp(length((X-vec2(.02,-.03))*vec2(.85,1.))/.85,0.,1.)*.66+.08*r3,s=smoothstep(w,w+.26,uMelt);
gl_Position=g;
if(uPass<.5){float sz=full*mix(.40,1.,m)*(1.-s);if(sz<.3){none();return;}gl_PointSize=max(1.,sz);vR=.5*max(1.,sz)/uK/(uX.yw-uX.xz);vC=vec4(c*mix(.72,1.,m),1.);vS=1.;}
else{float I=(glow(A,1.6-1.1*dot(c,vec3(.33)))+.5*beam(P)*smoothstep(.3,1.2,A))*(1.-m),sz=clamp(uK*.021/z,1.15*uDp,3.6*uDp)*(1.+.8*exp(-A*3.2));I*=.35+.65*smoothstep(5.,19.,z);
if(cls<.5){I*=.45+.55*sin(uNow*(1.+2.*r2)+r3*40.)*sin(uNow*.7+r2*30.);sz=uDp*(1.1+1.5*r2*r2);I=max(I,0.)*1.3;}
if(uMelt>0.){float b=4.*s*(1.-s);I=b*.55*step(r1,.30);sz=uDp*(1.6+1.6*r2);if(I<.01){none();return;}}
gl_PointSize=sz*1.7;vC=vec4(mix(c,WARM,(.40*exp(-A*2.)+.08)*(1.-uCalm))*I*uLum,0.);vS=0.;}}`;
const FREE_V=TOP+`layout(location=0)in uvec4 aP;layout(location=1)in vec4 aC;uniform vec3 uL,uH;
void main(){uint id=uint(gl_VertexID);vec3 P=uL+vec3(aP.xyz)*uH,o=vec3(0.),c=aC.rgb;float r1=h(id),r2=h(id^0x9E3779B9U),r3=h(id*7U+3U),rr=min(1.,length(P.xy-vec2(-3.2,4.1))/24.),hz=clamp((P.z+2.4)/6.9,0.,1.),a,D=1.1,I=1.,B=.020,W=1.9,z;vec3 hot=WARM;uint k=aP.w;
if(k==0U){a=.004+.20*rr;o=vec3(0.,0.,-.4-.6*r2)+swirl(P,r3,uNow)*.2;I=2.3*(1.-smoothstep(.56,.72,uG));I*=.30+1.35*smoothstep(.25,.95,sin(length(P.xy-vec2(-3.2,4.1))*4.4)*.5+.5);c=mix(c,vec3(.55,.80,.70)*dot(c,vec3(.45)),.35)+.06;hot=vec3(.80,1.,.86);W=1.2;}
else if(k==1U){a=.12+.15*hz+.05*clamp((P.x+9.)/16.,0.,1.);D=.9;o=swirl(P,r3,uNow)*.45;I=1.15*(1.-.5*smoothstep(.50,.62,uG))*(1.-smoothstep(.64,.80,uG));c=mix(c,vec3(1.,.93,.80),.65);B=.024;}
else if(k==2U){a=.26+.15*clamp((P.x+7.1)/7.8,0.,1.)+.07*clamp(P.z/2.4,0.,1.)+.02*r3;D=1.25;o=vec3(0.,0.,-(P.z+.35)*(.6+.5*r2))+swirl(P,r3,uNow)*.30;I=1.0*(1.-.35*smoothstep(.62,.76,uG))*(1.-smoothstep(.78,.92,uG));c=c*c*vec3(1.12,.93,.72)*(1.2-.55*dot(c,vec3(.333)))+.015;W=.70;hot=vec3(1.,.66,.36);}
else if(k==3U){a=.40+.10*r3+.04*hz;o=vec3(0.,0.,-.8*r2)+swirl(P,r3,uNow)*.3;I=.75*(1.-smoothstep(.70,.86,uG));c=c*c+.04;W=1.2;}
else{a=.40+.15*hz+.02*r3;o=swirl(P,r3,uNow)*.7;I=.50*(1.-smoothstep(.64,.80,uG));c=c*.9+.06;W=1.3;}
float A=age(a);if(A<=0.||I<.01||uFin>.98){none();return;}float q=clamp(A/D,0.,1.);q=1.-(1.-q)*(1.-q)*(1.-q);q=max(q,uCalm);P+=o*(1.-q);
gl_Position=put(P,z);if(z<.4){none();return;}I*=(1.-uFin)*(glow(A,W)+.7*beam(P)*smoothstep(.3,1.2,A));
gl_PointSize=clamp(uK*B/z,1.15*uDp,4.*uDp)*(1.+.8*exp(-A*3.2))*1.7;vC=vec4(mix(c,hot,.5*exp(-A*2.)*(1.-uCalm))*I*uLum,0.);vS=0.;}`;
// dust in the evening air: near ones out of focus
const DUST_V=TOP+`void main(){uint id=uint(gl_VertexID);float a=h(id*3U+11U),b=h(id*5U+7U),c=h(id*11U+5U),e=h(id*13U+1U),z,l=1.-smoothstep(.45,.85,uG+.25*e);vec3 P=vec3(mix(-16.,8.,a),mix(-10.,12.,b),mix(-1.8,6.5,c*c));P+=swirl(P*.6,e,uNow*.55)*.9+vec3(0.,0.,mod(uNow*(.10+.16*e)+e*4.,4.)-1.);
gl_Position=put(P,z);if(z<1.2||l<=0.){none();return;}float blur=abs(1./z-1./22.)*uK*.050,s=uDp*(1.5+1.6*e)+blur,I=(uDp*2.4/s);I=max(.05,I*I)*l*smoothstep(e*.5,e*.5+.6,uNow)*(.55+.45*sin(uNow*(.6+1.2*e)+e*50.));
gl_PointSize=min(s*1.9,120.);vC=vec4(mix(WARM,vec3(.62,.92,.82),step(.72,e))*max(I,0.)*1.7*(1.-uFin),0.);vS=blur>5.?2.:0.;}`;
// the lamps that burn in the evening: a small bright core (odd numbers) in a wide glow
const LAMP_V=TOP+`uniform vec3 uP[40];void main(){int i=gl_VertexID/2;vec3 P=uP[i];float z,A=age(.30+.16*clamp((P.x+7.1)/7.8,0.,1.)+.03*h(uint(i)+5U)),I=smoothstep(0.,1.1,A)*(1.-smoothstep(.72,.88,uG))*(1.-uFin);if(A<=0.||I<.01){none();return;}
gl_Position=put(P,z);if(z<1.){none();return;}bool core=(gl_VertexID&1)==1;gl_PointSize=core?uK*.16/z+2.*uDp:min(uK*2.6/z,500.);vC=vec4((core?vec3(1.,.84,.60)*1.3:vec3(1.,.54,.22)*.17*uLum)*I,0.);vS=0.;}`;
// at the end every dot shows the piece of the picture that lies under it, not only its own color: so the last moment is the picture itself, sharp
const SKIN_F=`#version 300 es
precision highp float;in vec4 vC;in float vS;in vec2 vU,vR;uniform sampler2D tP;uniform float uFin;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);if(d>1.)discard;o=vS>.5?vec4(mix(vC.rgb,textureLod(tP,vU+vR*p,0.).rgb,uFin),1.):vec4(vC.rgb*exp(-d*3.6)*(1.-d*d),0.);}`;
const DOT_F=`#version 300 es
precision mediump float;in vec4 vC;in float vS;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);if(d>1.)discard;if(vS>1.5)o=vC*(smoothstep(1.,.72,d)*(.75+.5*d));else o=vec4(vC.rgb*exp(-d*3.6)*(1.-d*d),0.);}`;
const SKY_V=`#version 300 es
out vec2 v;void main(){v=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(v,0.,1.);}`;
const SKY_F=`#version 300 es
precision highp float;in vec2 v;uniform vec4 uC;uniform vec3 uR,uU,uF,uE,uO,uR0,uU0,uF0;uniform vec4 uX;uniform float uDark,uGlow,uBack,uWash;uniform sampler2D tP;out vec4 o;
void main(){vec3 d=normalize(uF+uR*(v.x-uC.x)/uC.z+uU*(v.y-uC.y)/uC.w);float e=d.z,s=.5+.5*dot(normalize(d.xy),vec2(.25,.97));vec3 g=vec3(.1176,.2,.1608),n=mix(vec3(.050,.086,.074),vec3(.022,.036,.042),smoothstep(-.35,.45,e));
n+=uGlow*(vec3(.200,.112,.078)*exp(-abs(e-.02)*8.)*(.30+.70*s*s)+vec3(.035,.050,.082)*exp(-abs(e-.10)*3.2));vec3 c=mix(g,n,uDark);
// towards the end the dark behind the points takes on the soft colors of the picture: so no black gaps stand behind branches and posts while the camera still moves
if(uWash>0.){vec3 q=uE+d*40.-uO;float z=dot(q,uF0);if(z>0.){vec2 u=(vec2(dot(q,uR0),dot(q,uU0))/z-uX.xz)/(uX.yw-uX.xz),k=smoothstep(vec2(-.02),vec2(.06),u)*(1.-smoothstep(vec2(.94),vec2(1.02),u));c=mix(c,textureLod(tP,vec2(u.x,1.-u.y),4.6).rgb,uWash*k.x*k.y);}}
c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;o=vec4(c*uBack,uBack);}`;

export function makeShow(cv,D,opt={}){
  const gl=cv.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true,depth:true,powerPreference:'high-performance'});if(!gl)throw Error('no webgl2');
  const sh=(t,s)=>{const q=gl.createShader(t);gl.shaderSource(q,s);gl.compileShader(q);return q},prog=(v,f)=>{const p=gl.createProgram(),a=sh(gl.VERTEX_SHADER,v),b=sh(gl.FRAGMENT_SHADER,f);gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('points: '+(gl.getShaderInfoLog(a)||gl.getShaderInfoLog(b)||gl.getProgramInfoLog(p)));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const k=gl.getActiveUniform(p,i).name.replace('[0]','');u[k]=gl.getUniformLocation(p,k)}return{p,u}};
  const G={sky:prog(SKY_V,SKY_F),skin:D.pic&&prog(SKIN_V,SKIN_F),free:prog(FREE_V,DOT_F),dust:prog(DUST_V,DOT_F),lamp:prog(LAMP_V,DOT_F)},J=D.J,B0=axes(J.p,J.l);
  if(D.pic){const tP=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tP);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,D.pic);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);D.pic.close?.();
  const tD=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tD);gl.pixelStorei(gl.UNPACK_ALIGNMENT,2);gl.texImage2D(gl.TEXTURE_2D,0,gl.R16UI,J.lo.w,J.lo.h,0,gl.RED_INTEGER,gl.UNSIGNED_SHORT,D.dep);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)}
  const none=gl.createVertexArray(),va=gl.createVertexArray();gl.bindVertexArray(va);[[D.pos,0],[D.col,1]].forEach(([a,i])=>{gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);gl.enableVertexAttribArray(i);i?gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,true,0,0):gl.vertexAttribIPointer(0,4,gl.UNSIGNED_SHORT,0,0)});gl.bindVertexArray(null);
  const L=J.pts.lo,H=J.pts.hi.map((v,i)=>(v-L[i])/J.pts.q[i]),all=J.lo.w*J.lo.h,A=new Float32Array(65).fill(1e6),calm=!!opt.calm;A[0]=0;
  const S={now:0,g:0,p:0,c:0,cv:0,end:0,m0:1e9,skin:Math.min(all,opt.max||all),part:1,view:null,W:1,H:1,dp:1};
  // the camera: from high up and further away down to the opening view, swaying a little, so that one sees how deep the points stand. c: 0 at the start, 1 there
  const pose=c=>{const V=S.view,e=round(V.p,V.l),q=1-c,s=q*q*(3-2*q)*.35+q*.65,k=ss(0,1,1-c/.86),l=[mix(V.l[0],-3.4,s),mix(V.l[1],2.9,s),mix(V.l[2],-.6,s)],el=e.el+(calm?0:.50*k),az=e.az+(calm?0:(.46+.075*Math.sin(S.now*.42))*k),d=e.d*(1+(calm?0:.36*s)),t=calm?V.l:l;return{p:[t[0]+d*Math.cos(el)*Math.cos(az),t[1]+d*Math.cos(el)*Math.sin(az),t[2]+d*Math.sin(el)],l:t}};
  const api={S,
    size(W,H,dp,view){S.W=W;S.H=H;S.dp=dp;S.view=view;const w=Math.round(W*dp),h=Math.round(H*dp);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}},      // view: {p, l, f, x, y, w, h}: the camera of the page and the part of the window its picture fills
    // everything has arrived: be whole in so many seconds
    finish(rest=CLOSE){if(S.end)return;S.end=Math.max(S.now,1e-3);S.m0=S.now+rest;S.g1=S.g;S.c1=S.c;S.v1=S.cv;S.fin=true},
    // dt seconds go by; p: how much has loaded
    step(dt){const g0=S.g,t0=S.now;S.now+=dt;const n=S.now;
      if(!S.fin){const t=Math.min(.12+.76*S.p,.90);S.g=Math.max(S.g,Math.min(S.g+.29*dt,S.g+Math.max(0,t-S.g)*(1-Math.exp(-dt*2.4))+dt*.004*(1-S.g)))}else S.g=clamp(mix(S.g1,1,(n-S.end)/(S.m0-.12-S.end)));
      for(let i=1;i<65;i++)if(A[i]>1e5&&i/64<=S.g+1e-9)A[i]=mix(t0,n,clamp((i/64-g0)/Math.max(1e-6,S.g-g0)));
      if(!S.fin){const t=ss(0,1,S.g*1.02),a=(t-S.c)*2.1-S.cv*2.9;S.cv+=a*dt;S.c=clamp(S.c+S.cv*dt)}
      else{const T=S.m0-S.end,u=clamp((n-S.end)/T),u2=u*u,u3=u2*u;S.c=clamp((2*u3-3*u2+1)*S.c1+(u3-2*u2+u)*T*S.v1+3*u2-2*u3)}
      S.melt=clamp((n-S.m0)/LAST);return S.melt<1},
    draw(){const{W,H:Hh,dp,now,g,view:V}=S,w=cv.width,h2=cv.height;gl.viewport(0,0,w,h2);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const E=pose(S.c),X=axes(E.p,E.l),q=calm?1:ss(.15,1,S.c),K0=V.h/2/Math.tan(V.f*Math.PI/360),wide=Math.min(W*.52,Hh*.80)/Math.min(V.w*.52,V.h*.80),K=mix(K0*Math.min(1.35,wide),K0,q),cx=mix(W/2,V.x+V.w/2,q),cy=mix(Hh*.46,V.y+V.h/2,q);
      const C=[2*cx/W-1,1-2*cy/Hh,2*K/W,2*K/Hh],scan=S.scan,fin=scan!==undefined?1-ss(0,.62,scan):S.fin?ss(S.m0-.42,S.m0,now):0,m=calm?0:S.melt||0;let a=A;{const i=Math.floor(g*64);if(i<64&&scan===undefined){a=A.slice();const f=g*64-i;a[i+1]=A[i]+(now-A[i])/Math.max(.02,f)}}
      const use=(P,x={})=>{gl.useProgram(P.p);const u=P.u;u.uA&&gl.uniform1fv(u.uA,a);for(const[k,v]of Object.entries({uNow:now,uG:g,uCalm:calm?1:0,uFin:fin,uMelt:m,uDp:dp,uK:K*dp,uBand:now*2.1+1.2,uE:E.p,uR:X.R,uU:X.U,uF:X.F,uC:C,...x}))if(u[k])Array.isArray(v)?gl['uniform'+v.length+'fv'](u[k],v):gl.uniform1f(u[k],v)};
      gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.bindVertexArray(none);gl.useProgram(G.sky.p);gl.uniform1i(G.sky.u.tP,0);use(G.sky,{uO:J.p,uR0:B0.R,uU0:B0.U,uF0:B0.F,uX:[...J.x,...J.y],uWash:scan!==undefined||calm&&!S.fin?0:ss(.76,.90,g),uDark:scan!==undefined?1:ss(0,1.3,now),uGlow:.25+.75*ss(.1,.75,g),uBack:scan!==undefined?ss(.04,.86,scan):1-ss(.0,.30,m)});gl.drawArrays(gl.TRIANGLES,0,3);
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
      // where the rim of the picture lies in the window
      const at=(x,y)=>{const q=J.p.map((v,i)=>v+20*(B0.R[i]*x+B0.U[i]*y+B0.F[i])-E.p[i]),z=dot(q,X.F);return[cx+K*dot(q,X.R)/z,cy-K*dot(q,X.U)/z]};
      const lum=q=>clamp((K/1076)**2/q,.16,1.4),nf=Math.min(opt.few?.6:1,S.free||1),n=S.skin,n2=Math.max(n,Math.round(Math.min(opt.max?opt.max*1.6:880000,w*h2*.60)*S.part)),far=q=>Math.sqrt((J.x[1]-J.x[0])*(J.y[1]-J.y[0])/q)*1.85,sk={uO:J.p,uR0:B0.R,uU0:B0.U,uF0:B0.F,uX:[...J.x,...J.y],uZ:[J.lo.a,J.lo.b],uQ:[at(J.x[0],0)[0],W-at(J.x[1],0)[0],Hh-at(0,J.y[0])[1],at(0,J.y[1])[1]].map((v,i)=>clamp(v/K*2.5,0,[.14,.14,.04,.08][i]))};
      if(G.skin){if(scan===undefined&&(g>.5||S.fin)){gl.depthMask(true);use(G.skin,{...sk,uPass:0,uSp:far(n2)});gl.uniform1i(G.skin.u.tP,0);gl.uniform1i(G.skin.u.tD,1);gl.drawArrays(gl.POINTS,0,n2)}
      gl.depthMask(false);use(G.skin,{...sk,uPass:1,uSp:far(n),uLum:lum(n/all)});gl.uniform1i(G.skin.u.tP,0);gl.uniform1i(G.skin.u.tD,1);if(scan===undefined&&(fin<1||m>0))gl.drawArrays(gl.POINTS,0,n)}gl.depthMask(false);
      if(fin<1){gl.bindVertexArray(va);use(G.free,{uL:L,uH:H,uLum:scan===undefined?lum(nf):clamp((K/1076)**2/nf*1.6,.45,2.1)});gl.drawArrays(gl.POINTS,0,J.pts.c*nf|0);gl.bindVertexArray(none)}
      if(fin<1&&J.lamps?.length){gl.disable(gl.DEPTH_TEST);use(G.lamp,{uLum:Math.min(1,.35+.65*K/1076)});gl.uniform3fv(G.lamp.u.uP,J.lamps.flat());gl.drawArrays(gl.POINTS,0,J.lamps.length*2)}
      if(!calm&&fin<1){gl.disable(gl.DEPTH_TEST);use(G.dust);gl.drawArrays(gl.POINTS,0,opt.few?200:420)}},
    // for the look-around: k 0 is the picture as it is, 1 nothing but points in the dark. view as in size()
    scan(k,dt,view){S.scan=k;S.now+=dt;S.g=.5;S.c=1;S.view=view;A.fill(-9);this.draw()},
    // for slow machines: 1, 2, 3
    ease(k){const f=[1,.62,.40,.28][k];S.part=f;S.skin=Math.round(Math.min(all,opt.max||all)*f);S.free=[1,.8,.6,.45][k]},
    sync(){gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))},
    drop(){gl.getExtension('WEBGL_lose_context')?.loseContext()}};
  return api}

// ---------- the clockwork: the same in the page and in the worker
function player(tell){let show=null,last=0,dead=false,on=false,melting=false,level=0,seen=0,cost=.016,rest=0,slow=false,n=0,best=9,all=false;const q={p:0,fin:0,box:null};
  const next=f=>typeof requestAnimationFrame==='function'?requestAnimationFrame(f):setTimeout(f,16);
  const tick=()=>{if(dead||!show)return;const t=performance.now(),real=(t-last)/1000,S=show.S;if(real<.0105)return next(tick);last=t;      // 60 pictures a second are enough, also on screens that could show 120
    if(q.box){S.box=q.box;q.box=null;fit()}S.p=Math.max(S.p,q.p);if(q.fin&&!S.fin)show.finish(q.fin);
    const go=show.step(clamp(real,.001,S.fin?.6:.35));show.draw();if(!on){on=true;tell({on:1})}
    // pictures 2 to 4 are timed to the end: if even the quickest takes long, there is no graphics card, and the points step back at once
    if(!all&&++n>1&&n<5){show.sync();best=Math.min(best,(performance.now()-t)/1000);if(n===4&&best>.07&&!S.fin){cost=best;level=best>.10?3:2;show.ease(level);fit();if(level>2){slow=true;tell({slow:1})}}}if(S.fin&&S.now>=S.m0-.05&&!melting){melting=true;tell({melt:1})}if(!go){dead=true;return tell({over:1})}
    // the loading comes first: a machine that needs long for a picture gets fewer and larger points, and if that is not enough, long breaks between the pictures
    cost=cost*.75+.25*clamp(real-rest,0,.6);rest=0;if(++seen>5&&!S.fin&&!all){if(cost>.034&&level<3){level=Math.min(3,level+(cost>.1?2:1));seen=0;show.ease(level);fit()}else if(level>2&&cost>.05){rest=slow?Math.min(6,cost*20):Math.min(.9,cost*5);if(cost>.10&&!slow){slow=true;tell({slow:1})}}}
    rest?setTimeout(()=>next(tick),rest*1000):next(tick)},fit=()=>{const b=show.S.box;if(b)show.size(b.W,b.H,Math.min(b.dp,[2,1.25,1,.75][level]),b.view)};
  return async m=>{if(m.open){try{const D=await unpack(m.open.buf);if(dead)return;all=!!m.open.opt.all;show=makeShow(m.open.cv,D,m.open.opt);q.box??=m.open.box;last=performance.now()-16;tick()}catch(e){dead=true;tell({fail:String(e&&e.message||e)})}}
    if(m.p!==undefined)q.p=Math.max(q.p,m.p);if(m.box)q.box=m.box;if(m.fin)q.fin=m.fin;if(m.quit){dead=true;try{show?.drop()}catch{}}}}

// ---------- in the page
const page=()=>{const html=document.documentElement,$=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,small=matchMedia('(max-width:700px)').matches;
  // the points lie beside the other model files: config.json names the folder. Fetched with the page's own fetch, which also knows how to unpack them on a host that serves no .bin
  const load=()=>fetch('config.json').then(r=>r.json()).catch(()=>({})).then(c=>fetch((c.model||'model/')+'points.bin')).then(r=>{if(!r.ok)throw Error('points.bin '+r.status);return r.arrayBuffer()});
  // wait: the points are on their way. on: they can be seen. end: they melt. over: done. off: the page opens as it always did
  let state=html.classList.contains('opening')?'wait':'off',cv=null,wk=null,send=()=>{},done=[],got={},ready=false,slow=false,cam=null,dog=0,host=null;
  const stage=()=>{const s=$('stage');return{x:0,y:0,w:s?.clientWidth||innerWidth,h:s?.clientHeight||innerHeight}},fit=(f,a)=>a>=1.25?f:Math.min(88,2*Math.atan(Math.tan(f*Math.PI/360)*Math.min(1.75,Math.sqrt(1.25/a)*1.12))*180/Math.PI);      // the lens on narrow pictures, as in stage.js
  const home=()=>{const s=stage();return s.w/s.h<1.06?LOW:HOME},box=()=>{const s=stage(),v=home();return{W:innerWidth,H:innerHeight,dp:Math.min(devicePixelRatio||1,1.5),view:{p:v.p,l:v.l,f:fit(v.f,s.w/s.h),...(cam||{}),...s}}};
  const canvas=()=>{cv?.remove();cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');cv.id='points';cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:5;display:block;background:none';document.body.append(cv);return cv};
  // while the points melt the page draws nothing: its picture stands, and the whole graphics card belongs to the points
  const hush=on=>{if(!host)return;on?host.r.setAnimationLoop(null):host.run();if(!on)host=null};
  const settle=()=>{clearTimeout(dog);hush(false);const d=done;done=[];d.forEach(f=>f())},deaf=()=>{removeEventListener('pointerdown',skip,true);removeEventListener('keydown',skip,true);removeEventListener('resize',size);html.classList.remove('opening')};
  const drop=()=>{send({quit:1});const w=wk;wk=null;send=()=>{};if(w)setTimeout(()=>w.terminate(),300);cv?.remove();cv=null};
  const fade=(ms,then)=>{let one=()=>{one=()=>{};then()};if(!cv?.animate)return one();cv.animate([{opacity:1},{opacity:0}],{duration:ms,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>one();setTimeout(()=>one(),ms+300)};
  const words=()=>{const l=$('load');if(l)l.style.opacity=0};
  const off=(ms=0)=>{if(state==='off'||state==='over')return;state='off';deaf();ms?fade(ms,drop):drop();settle()};
  // the last step: the picture of the page stands behind the points, nothing covers it any more
  const over=()=>{if(state==='over'||state==='off')return;state='over';deaf();drop();settle();const h=$('hello');if(!calm&&h)requestAnimationFrame(()=>h.animate?.([{opacity:0},{opacity:1}],{duration:650,easing:'ease-out'}))};
  // a tap or a key ends it at once: into the finished picture, or back to the plain loading picture
  const skip=e=>{const key=e?.type==='keydown';if(key&&(e.ctrlKey||e.metaKey||e.altKey||e.key==='Shift')||!/wait|on|end/.test(state))return;if(!key)e?.preventDefault?.();e?.stopPropagation?.();if(ready){state='end';deaf();words();fade(220,over)}else off(260)};
  const size=()=>send({box:box()});
  const hear=m=>{if(m.fail){console.warn('the opening stays plain: '+m.fail);off()}else if(m.on){if(state==='wait')state='on'}else if(m.slow)slow=true
    else if(m.melt&&state==='on'){state='end';html.classList.remove('opening');words();hush(true);if(calm)fade(1000,over)}else if(m.over&&!calm)over()};
  // how far everything is: the house itself, then the two gardens, the trees, the sky
  let house=0;const files=[[/front-yard[^/]*\.glb/,.13],[/back-yard[^/]*\.glb/,.11],[/forest\.bin/,.05],[/around\.webp/,.03],[/forest(-s)?\.webp/,.04]],news=()=>send({p:.64*house+files.reduce((a,[r,w],i)=>a+(got[i]?w:0),0)});
  const open=async()=>{try{const buf=await load();if(state!=='wait')return;if(ready)return off();const opt={calm,few:small,max:small?230000:0,all:/[?&]points=all\b/.test(location.search)},      // index.html?points=all: at full strength also without a graphics card, for looking at it
        start=(g,cv,b,t)=>{send=g;g({open:{cv,buf:b,opt,box:box()}},t);news()};
      const here=()=>start(player(hear),canvas(),buf.slice(0));      // drawn in the page itself
      if(typeof Worker!=='function'||!HTMLCanvasElement.prototype.transferControlToOffscreen)return here();
      let awake=false;const plan=()=>{if(!wk||state!=='wait')return;wk.terminate();wk=null;ready?off():here()};
      try{const o=canvas().transferControlToOffscreen(),b=buf.slice(0);wk=new Worker(new URL('opening.js',import.meta.url),{type:'module'});wk.onerror=e=>{e.preventDefault?.();plan()};wk.onmessage=e=>e.data.hi?awake=true:e.data.fail&&state==='wait'?plan():hear(e.data);setTimeout(()=>awake||plan(),4000);start((m,t=[])=>wk?.postMessage(m,t),o,b,[o,b])}catch{wk?.terminate();wk=null;here()}
    }catch(e){console.warn('the opening stays plain: '+e.message);off()}};
  if(state==='wait'){addEventListener('pointerdown',skip,true);addEventListener('keydown',skip,true);addEventListener('resize',size);document.addEventListener('visibilitychange',()=>{if(document.hidden&&ready)over()});
    try{new PerformanceObserver(l=>{for(const e of l.getEntries())files.forEach(([r],i)=>{if(r.test(e.name))got[i]=1});news()}).observe({type:'resource',buffered:true})}catch{}
    open()}
  // the same points as a moment in the look-around and the tour: const s=await opening.scan(st); s.melt(k,sec) with k from 0 (the picture as it is) to 1 (the house as points of light, rooms and furniture seen through the walls), at once or in so many seconds, from any place and while the camera moves; s.off() ends it
  const scan=async st=>{const D=await unpack(await load(),false),c=document.createElement('canvas');c.setAttribute('aria-hidden','true');c.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none';st.cv.after(c);
    const show=makeShow(c,D,{calm:false,few:small}),dp=Math.min(devicePixelRatio||1,1.5);let k=0,go=0,to=0,gone=false,W=0,H=0;
    const paint=dt=>{if(gone||k<=0)return;const w=st.el.clientWidth,h=st.el.clientHeight,v={p:st.C.p,l:st.C.l,f:st.cam.fov,x:0,y:0,w,h};if(w!==W||h!==H)show.size(W=w,H=h,dp,v);show.scan(k,dt,v)};
    const set=v=>{k=clamp(v);c.style.display=k>0?'block':'none'};let late=0,due=false;const soon=dt=>{late+=dt;if(!due){due=true;queueMicrotask(()=>{due=false;const d=late;late=0;paint(d)})}};      // once a picture, after the page has moved its camera
    st.on({tick:dt=>{if(gone||k<=0&&!go)return;if(go){const d=go*dt;if(Math.abs(to-k)<=Math.abs(d)){set(to);go=0}else set(k+d);st.wake()}soon(dt)}});
    return{melt(v,sec=0){if(sec&&v!==k){to=clamp(v);go=(to-k)/sec;st.wake();return}go=0;if(v===k&&!v)return;set(v);if(k>0)soon(0)},off(){gone=true;show.drop();c.remove()}}};
  return{get state(){return state},off:()=>off(),skip,scan,at(p){house=Math.max(house,p);news()},
    // the camera the page starts from, as an orbit
    view(){const v=home(),o=round(v.p,v.l);return{t:v.l.slice(),az:o.az*180/Math.PI,el:o.el*180/Math.PI,d:o.d,fov:v.f}},
    // all is there and drawn once. Resolves when the greeting may come: at once without points, else when they have melted (a clock of its own watches over it)
    end(st){ready=true;if(document.hidden||state!=='on')off();if(state!=='on')return Promise.resolve();const p=new Promise(ok=>done.push(ok));if(slow){state='end';deaf();words();fade(500,over);return p}      // a machine that is too slow for the last part: a short cross-fade
      if(st){host=st;cam={p:st.C.p,l:st.C.l,f:st.cam.fov}}const rest=Math.max(CLOSE,LEAST-performance.now()/1000);send({p:1,box:box(),fin:rest});dog=setTimeout(over,1000*(rest+LAST+.4));return p}}};
export const opening=typeof document==='undefined'?null:page();
if(typeof document==='undefined'&&typeof postMessage==='function'&&typeof self!=='undefined'){const go=player(m=>postMessage(m));onmessage=e=>go(e.data);postMessage({hi:1})}
