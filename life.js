// What goes on while the picture rests: the clouds drift and the trees sway, although nothing is drawn again but the finished picture itself.
// photo.js keeps the settled picture, how far away every dot of it is, and how much of every dot is open sky. From that, one pass moves the dots of the trees by the width of a leaf and lays the sky of this moment over the sky of the moment when the picture was taken.
// The house, the gardens and everything else on the lot stay exactly as they are.
import * as T from 'three';
import {SKY} from './sky.js';
export function makeLife(SU){
  const u={...SU,lP:{value:new T.Matrix4()},lV:{value:new T.Matrix4()},lE:{value:new T.Vector3()},lT:{value:new T.Vector4()}};      // lT: the time of the wind, how strongly it blows, and how far the clouds had drifted when the picture was taken
  delete u.kTa;delete u.kTb;
  return{u,glsl:SKY+`uniform mat4 lP,lV;uniform vec3 lE;uniform vec4 lT;
vec3 lfAt(vec2 q,float z){vec4 h=lP*vec4(q*2.-1.,z*2.-1.,1.);return h.xyz/h.w;}
// 1 for trees and shrubs around the lot, 0 for the lot itself and for the ground
float lfTree(vec3 p){float o=max(max(-23.-p.x,p.x-8.2),max(p.z-8.8,-11.2-p.z));return smoothstep(.4,2.2,o)*smoothstep(-1.7,1.6,p.y);}
// how a tree leans at this moment, in metres: gusts walk through the wood, tall ones swing farther
vec3 lfLean(vec3 p){float t=lT.x,q=dot(p.xz,vec2(.21,.17)),g=.55+.45*sin(dot(p.xz,vec2(.13,-.08))-t*.55)*sin(t*.23+p.x*.05+1.);
return(vec3(sin(t*1.1+q)+.5*sin(t*2.3+q*1.7+p.y*1.9),.35*sin(t*1.9+q*2.+p.x*1.3),cos(t*.9+q*1.3)+.4*sin(t*2.9+p.y*2.7+p.x))+vec3(.9,-.1,-.5)*g)*(.5+g)*(.020+.0016*clamp(p.y,0.,14.));}
// how far this dot leans at this moment. w: 1 for trees, 0 for what stands still
vec2 lfMove(highp sampler2D tF,vec2 q,out float w){float z=texture2D(tF,q).r;vec3 p=lfAt(q,z);if(z>=1.){vec3 d=normalize(p-lE);w=1.-smoothstep(.24,.44,d.y);p=lE+d*42.;}else w=lfTree(p);if(w<.02)return vec2(0.);vec4 c=lV*vec4(p+lfLean(p)*w*lT.y,1.);return q-(c.xy/c.w*.5+.5);}
// where in the settled picture this dot was. The mean of five places, so that a near trunk does not tear away from what stands behind it
vec2 lfFrom(highp sampler2D tF,vec2 q,vec2 px){if(lT.y<.01)return q;float w,v;vec2 o=lfMove(tF,q,w);if(w<.02)return q;vec2 k=px*max(2.,.0027/px.y);o=(o*2.+lfMove(tF,q+k*vec2(.9,.4),v)+lfMove(tF,q+k*vec2(-.4,.9),v)+lfMove(tF,q-k*vec2(.9,.4),v)+lfMove(tF,q-k*vec2(-.4,.9),v))/6.;
vec2 f=q+o+o/max(length(o/px),.001)*1.3;if(f.x<0.||f.y<0.||f.x>1.||f.y>1.)return q;float z=texture2D(tF,f).r;if(z<1.&&lfTree(lfAt(f,z))<.02)return q;return q+o;}
// the settled picture between its dots, as sharp as on them (sixteen dots; LF is one dot, photo.js). So a slow sway does not jump from dot to dot
vec4 lfW(float t){return vec4(t*(-.5+t*(1.-.5*t)),1.+t*t*(1.5*t-2.5),t*(.5+t*(2.-1.5*t)),t*t*(.5*t-.5));}
vec4 lfPic(vec2 q,vec2 px,float sh){vec2 x=q/px-.5,o=floor(x),f=x-o;ivec2 m=ivec2(o);vec4 wx=lfW(f.x),wy=lfW(f.y),k[16],s=vec4(0.),z=s,lo=s,hi=s;for(int i=0;i<16;i++){int a=i&3,b=i>>2;k[i]=LF(m+ivec2(a-1,b-1));s+=k[i]*wx[a]*wy[b];}
for(int j=0;j<4;j++){int a=j&1,b=j>>1,i=5+a+4*b;float w=(a==1?f.x:1.-f.x)*(b==1?f.y:1.-f.y);vec4 l=k[i-1],r=k[i+1],d=k[i-4],p=k[i+4];z+=w*(4.*k[i]-l-r-d-p);lo+=w*min(k[i],min(min(l,r),min(d,p)));hi+=w*max(k[i],max(max(l,r),max(d,p)));}
return vec4(clamp(s+z*sh,lo,hi).rgb,clamp(s.a,lo.a,hi.a));}
// how the sky has changed: what stands at this dot now, less what the picture holds at the place this dot comes from
vec3 lfSky(vec2 q,vec2 f){if(distance(kDr,lT.zw)<1e-5&&distance(q,f)<1e-6)return vec3(0.);skEye=lE;skT=lT.xy;vec3 a=clamp(jrSky(normalize(lfAt(q,1.)-lE),kSt),0.,1.);skT=vec2(0.);skDrift=lT.zw-kDr;return a-clamp(jrSky(normalize(lfAt(f,1.)-lE),kSt),0.,1.);}
`,
    // the moment the picture begins to settle; and every moment after it is done
    take(){u.lT.value.y=0;u.lT.value.z=SU.kDr.value.x;u.lT.value.w=SU.kDr.value.y},
    go(dt){u.lT.value.x+=dt;u.lT.value.y=Math.min(1,u.lT.value.y+dt*.4)},
    see(cam){u.lV.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);u.lP.value.copy(u.lV.value).invert();u.lE.value.copy(cam.position)}}}
