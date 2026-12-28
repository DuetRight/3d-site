// Light you can see in the air: low morning and evening sun through the leaves, and tiny specks of dust and pollen that shine when the sun is behind them.
const FAR1=`uniform mat4 uFaM; uniform sampler2DShadow tFa;`;
const VIS=`float vis(vec3 P){vec4 c=uShM*vec4(P,1.);vec3 s=c.xyz*.5+.5;if(s.x>.002&&s.y>.002&&s.x<.998&&s.y<.998&&s.z<1.)return texture(tSh,vec3(s.xy,s.z-.0004));c=uFaM*vec4(P,1.);s=c.xyz*.5+.5;if(s.x<.002||s.y<.002||s.x>.998||s.y>.998||s.z>1.)return 1.;return texture(tFa,vec3(s.xy,s.z-.0008));}
float phase(float c){return .0383/pow(1.5184-1.44*c,1.5);}`;
export const AIR_F=`in vec2 vU;out vec4 o;uniform highp sampler2D tZ;uniform mat4 uInv;uniform float uDe;`+FAR1+VIS+`
void main(){float d=textureLod(tZ,vU,0.).r;vec2 q=vU*2.-1.;vec4 a=uInv*vec4(q,-1.,1.),b=uInv*vec4(q,min(d,.99999)*2.-1.,1.);vec3 A=a.xyz/a.w,D=b.xyz/b.w-A;float L=length(D);D/=max(L,1e-4);L=min(L,48.);
 float ph=phase(dot(D,uSun)),n=uAcc>.5?4.:9.,j=fract(52.9829189*fract(dot(gl_FragCoord.xy+uFrame*5.588238,vec2(.06711056,.00583715)))),s=0.;
 for(float i=0.;i<n;i+=1.){float t=(i+j)/n;t*=t;/* closer steps near the eye */vec3 P=A+D*L*t;float w=2.*(i+j)/n*exp(-max(P.z+2.4,0.)*.30)*(.55+.9*vn(P.xy*.45+vec2(uTime*.03,P.z)));if(w>.002)s+=w*vis(P);}
 o=vec4(uSunC*ph*uDe*s*L/n,1.);}`;
export const MOTE_V=`in vec4 aP;out vec3 vC;uniform float uH,uDe;`+FAR1+VIS+`
void main(){float B=5.;vec3 dr=vec3(.020,.013,-.006)*uTime+.03*vec3(sin(uTime*.31+aP.w*40.),cos(uTime*.23+aP.w*70.),sin(uTime*.17+aP.w*90.));vec3 f=fract(aP.xyz+(dr-uEye)/B)-.5;vec3 P=uEye+f*B;vec4 e=viewMatrix*vec4(P,1.);gl_Position=projectionMatrix*e;float z=max(-e.z,.02),d=mix(.00022,.00085,aP.w*aP.w*aP.w),px=d*projectionMatrix[1][1]*uH*.5/z,ps=max(px,1.5);gl_PointSize=min(ps,24.);
 vec3 g=abs(f)*2.;float k=(1.-smoothstep(.75,1.,max(g.x,max(g.y,g.z))))*smoothstep(.12,.35,z);float c=dot(normalize(P-uEye),uSun);vC=uSunC*(px*px)/(ps*ps)*k*vis(P)*(.10+3.2*phase(c))*min(uDe*320.,1.);if(k<=0.||-e.z<.02)gl_Position=vec4(2.,2.,2.,1.);}`;
export const MOTE_F=`in vec3 vC;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;o=vec4(vC*(1.-r*.6),0.);}`;
export class Air{
 constructor(G,T,FS){this.G=G;const f=v=>({value:v});this.de=f(0);this.q=G.quad(FS,AIR_F,{tZ:f(null),uDe:this.de});const N=1100,a=new Float32Array(N*4);let s=77;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<N*4;i++)a[i]=r();const g=new T.BufferGeometry();g.setAttribute('aP',new T.BufferAttribute(a,4));g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*3),3));this.uH=f(800);
  const m=G.mat(MOTE_V,MOTE_F,{uH:this.uH,uDe:this.de},{depthWrite:false,transparent:true,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor});this.p=new T.Points(g,m);this.p.frustumCulled=false;this.p.matrixAutoUpdate=false;G.sky.s.add(this.p);this.rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false})}
 size(w,h){this.rt.setSize(Math.max(2,w>>1),Math.max(2,h>>1));this.uH.value=h}
 set(d){this.de.value=d;this.p.visible=d>0}
 // light in the air for the picture just drawn; null when the air is clear
 light(){const G=this.G;if(!(this.de.value>0))return null;this.q.m.uniforms.tZ.value=G.hdr.depthTexture;G.r.setRenderTarget(this.rt);G.r.render(this.q.s,G.cam);return this.rt.texture}
}
