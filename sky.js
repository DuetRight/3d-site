// The sky from dawn to night: air, clouds, sun, moon, stars and a belt of made-up trees all around. The dome shows it, and the window panes mirror it with the same lines of shader code.
// The clouds are one calculated picture (clouds.webp) with four numbers for every dot: how much light of the low evening sun (red), of the high sun (green) and of the open sky (blue) comes through, and how much they cover (alpha).
// A strip under it holds two more lights at a quarter of the size: the low morning sun (red) and the afterglow from below the edge of the world (green). At night the moon stands where the high sun stood, so its light on the clouds is worked out the same way.
import * as T from 'three';
// ---- the hours. A day in the model runs through these names; house.js mixes from one to the next. What is not named here is in TIMES of engine.js
export const HOURS=[[0,'night'],[4.6,'night'],[5.9,'dawn'],[7.2,'morning'],[9.3,'morning'],[11.3,'day'],[15,'day'],[17.4,'golden'],[18.5,'golden'],[19.6,'dusk'],[20.4,'blue'],[21.5,'night'],[24,'night']];
const EVE=[-.676,.0787,.737],DAWN=[-.12,.13,-.985],HIGH=[-.297,.454,.84];
// air: overhead, half way down, at the rim, at the rim on the sun's side. mist: what the sun and what the open sky give the clouds
// more: haze how thick the air is (per metre), fog how thick the mist on the ground lies and how high, ray light shafts, eye how far the eye has gone over to night sight, moon, clouds which light they take (evening, high, morning, afterglow), rim where the light comes from low over the edge, far and glow the color of the air away from it and towards it, tops the light that only the tree tops get, tree how much sun and sky count for the trees
const MORE={
 dawn:{haze:.0060,fog:[.013,2.4],ray:0,eye:.55,moon:.10,clouds:[0,0,.55,.55],rim:[DAWN[0],.02,DAWN[2]],far:'#939aa8',glow:'#cdbdc4',tops:[.10,.055,.05],tree:[1,1]},
 morning:{haze:.0046,fog:[.007,2.2],ray:.8,eye:0,moon:0,clouds:[0,.10,1,0],rim:DAWN,far:'#c2ccd0',glow:'#fbf3e6',tops:[1.75,1.12,.62],tree:[1,.86]},
 day:{haze:.0010,fog:[0,2],ray:0,eye:0,moon:0,clouds:[0,1,0,0],rim:HIGH,far:'#8fb0cf',glow:'#b4cade',tops:[0,0,0],tree:[1.75,.66]},
 golden:{haze:.0025,fog:[.004,2],ray:1,eye:0,moon:0,clouds:[1,0,0,0],rim:EVE,far:'#a3a8ae',glow:'#f7b368',tops:[0,0,0],tree:[1.34,.70]},
 dusk:{haze:.0032,fog:[.006,1.8],ray:0,eye:.35,moon:0,clouds:[.10,0,0,1],rim:[EVE[0],.0,EVE[2]],far:'#4e5470',glow:'#93747f',tops:[.24,.10,.09],tree:[1,.92]},
 blue:{haze:.0036,fog:[.009,1.7],ray:0,eye:.72,moon:.35,clouds:[0,.35,0,.35],rim:[EVE[0],-.05,EVE[2]],far:'#26375a',glow:'#5a5870',tops:[.02,.014,.018],tree:[1,.95]},
 night:{haze:.0038,fog:[.010,1.6],ray:.55,eye:1,moon:1,clouds:[0,1,0,0],rim:[EVE[0],-.05,EVE[2]],far:'#101d31',glow:'#16253a',tops:[0,0,0],tree:[1,1]}};
// dawn and the blue hour are new; the others get a truer sky. mir: how strongly the panes mirror it. Toward the street they see bright sky, no longer dark trees, so it is much less than before. Everything that belongs to the rooms (win, lamp, in, ev, look) follows the line it had before
const SKIES={
 dawn:{sky:[.40,.44,.62],win:[2.1,2.35,3.0],lamp:1.25,sun:[0,0,0],eve:[0,0,0],in:1.4,out:1.9,top:'#33507c',low:'#a99aa5',glow:.10,star:.12,air:['#2c4a7c','#7488ae','#d8b3ab','#ffb98a'],mist:[.62,.34,.27,.17,.20,.30],high:0,look:.2,mir:.65,ev:.75,yard:.9},
 morning:{mir:1.1,glow:.55,air:['#5b8fc8','#a5c6e2','#e9e3da','#ffe0b4'],mist:[1.05,.80,.60,.50,.57,.70]},
 day:{mir:1.1,air:['#2f72c4','#86b7e6','#cfe4f3','#e2eef6'],mist:[1.0,.975,.92,.71,.78,.89]},
 golden:{mir:1.6,air:['#4377b4','#a3bfd8','#f2d2ac','#ffba70'],mist:[1.75,.86,.40,.32,.36,.47]},
 dusk:{air:['#1f3f78','#5a74a8','#cf9c96','#ff9152'],mist:[.95,.34,.20,.085,.095,.17],glow:.2,star:.12,mir:.65},
 blue:{sky:[.165,.225,.385],win:[.54,.62,.86],lamp:1.38,sun:[.010,.014,.022],eve:[0,0,0],in:1.43,out:2.25,top:'#1a3158',low:'#4a4d68',glow:0,star:.5,air:['#0f2350','#28457a','#5d6389','#b0786e'],mist:[.16,.075,.085,.030,.042,.085],high:1,look:.17,mir:.55,ev:.57,yard:.8},
 night:{mir:1.1,sky:[.050,.068,.115],sun:[.062,.080,.115],air:['#081226','#12213c','#1d2f4b','#223450'],mist:[.060,.070,.088,.007,.010,.019]}};
// an hour that stands for each name, for whoever asks for 'dusk' instead of a time
const HOUR={night:22.5,dawn:5.9,morning:8.2,late:9.6,day:13,golden:18,dusk:19.6,blue:20.4};
export const skyTimes=TIMES=>{for(const k in SKIES)TIMES[k]={...TIMES[k],...SKIES[k]};for(const k in MORE)TIMES[k].more=MORE[k];for(const k in HOUR)if(TIMES[k])TIMES[k].hr=HOUR[k]};
// how far the light has gone from one line of HOURS to the next. Where nothing changes on the far side of a line, it leaves and arrives gently: the first gray of the morning comes slowly, and the evening sinks into the night
export const soft=(L,i,k)=>{const still=j=>j<0||j>L.length-2||L[j][1]===L[j+1][1],a=still(i-1)?0:1,b=still(i+1)?0:1;return k*(1-k)*(1-k)*a+k*k*(3-2*k)+k*k*(k-1)*b};
const lin=x=>new T.Color(x).toArray(),X={haze:0,fog:1,ray:3,eye:4,moon:5,clouds:6,rim:10,far:13,glow:16,tops:19,tree:22};
// the numbers of one hour in one row, so that hours can be mixed
export const skyRow=q=>{const m=q.more||MORE.day;return[m.haze,...m.fog,m.ray,m.eye,m.moon,...m.clouds,...m.rim,...lin(m.far),...lin(m.glow),...m.tops,...m.tree]};
// ---- kTp the belt of far trees and kTe from which to which height in degrees it reaches and how many metres away it stands; kTa and kTb the same for the panes, which mirror the near trees too. Both hold light, not color: how much of the open sky (red), of the evening sun (green) and of the high sun or the moon (blue) every dot sends back. kCl the clouds, kA kB the light that falls on trees and meadow, kW the sun itself on them,
// kZ kM kR kE the air overhead, half way down, at the rim, at the rim on the sun's side, kL kD what sun and sky give the clouds, kMir how strongly panes mirror it all. kUs kUd sky and sun as the house has them, kTo the light on the tree tops, kRm where it comes from, kCw which light the clouds take,
// kNi moon, night sight, sun and sky for the trees. kF haze, mist, its height, shafts; kFa kFg the color of the air. kDr how far the clouds have drifted
export const skyUniforms=()=>{const C=()=>({value:new T.Color()}),V=(...a)=>({value:a.length>3?new T.Vector4(...a):new T.Vector3(...a)}),blank=new T.DataTexture(new Uint8Array(4),1,1);blank.needsUpdate=true;      // blank stands in for a picture that did not come
  return{kTp:{value:blank},kTe:V(-10,17,72),kTa:{value:blank},kTb:V(-20,60,34),kCl:{value:blank},kA:C(),kB:C(),kZ:C(),kM:C(),kR:C(),kE:C(),kL:C(),kD:C(),kW:C(),kG:{value:0},kSt:{value:0},kHi:{value:1},kMir:{value:1},kSun:{value:new T.Vector3(...HIGH).normalize()},
    kUs:V(1,1,1),kUd:V(0,0,0),kTo:V(0,0,0),kRm:V(...HIGH),kCw:V(0,1,0,0),kNi:V(0,0,1,1),kF:V(.001,0,2,0),kFa:C(),kFg:C(),kDr:{value:new T.Vector2()}}};
export const setSky=(u,t)=>{u.kA.value.fromArray(t.top);u.kB.value.fromArray(t.low);['kZ','kM','kR','kE'].forEach((k,i)=>u[k].value.fromArray(t.air,i*3));u.kL.value.fromArray(t.mist);u.kD.value.fromArray(t.mist,3);for(const[i,k]of[...'rgb'].entries())u.kW.value[k]=Math.max(t.evo?.[i]||0,(t.sun?.[i]||0)*1.25);u.kG.value=t.glow;u.kSt.value=t.star;u.kHi.value=t.high;u.kMir.value=t.mir;
  const x=t.row;if(!x)return;u.kUs.value.set(t.sky[0]*1.75,t.sky[1]*1.7,t.sky[2]*1.6);u.kUd.value.set(...[0,1,2].map(i=>(t.sun?.[i]||0)+(t.evo?.[i]||0)));u.kF.value.set(x[X.haze],x[X.fog],x[X.fog+1],x[X.ray]);u.kNi.value.set(x[X.moon],x[X.eye],x[X.tree],x[X.tree+1]);u.kCw.value.fromArray(x,X.clouds);u.kRm.value.fromArray(x,X.rim).normalize();u.kFa.value.fromArray(x,X.far);u.kFg.value.fromArray(x,X.glow);u.kTo.value.fromArray(x,X.tops)};
// the clouds drift with the wind and, after some minutes, slowly back again. The light on them was worked out for one place in the sky, so they never go far. t: seconds
// hr: the hour. Whoever runs through the day sees them travel, as in a film that is played too fast
export const drift=(u,t,hr=12)=>{const s=.24*Math.sin(t*.0125)+.026*(hr-12);u.kDr.value.set(s*.86,-s*.50)};
// ---- the air between: haze that grows with the distance and mist that lies on the ground. Everything beyond the lot goes through these lines, the painted trees too, so nothing shows where the real ones end
// d: from the eye to the thing in metres, e: how high the eye stands, lt: how much of the low light gets through on the way
export const AIR=`uniform vec4 kF,kNi;uniform vec3 kFa,kFg,kRm;
vec3 jrAir(vec3 c,vec3 d,float e,float lt,float mi){float l=length(d),s=dot(d/max(l,.01),kRm),g=s*.5+.5,H=max(kF.z,.1),y0=(e+2.4)/H,y1=(e+d.y+2.4)/H,q=y1-y0,m=abs(q)<.02?exp(-y0):(exp(-max(y0,-3.))-exp(-max(y1,-3.)))/q;
float a=1.-exp(-max(l-7.,0.)*kF.x-max(l-2.,0.)*kF.y*m*mi);vec3 k=mix(kFa,kFg,g*g*g*mix(.75,1.15,lt));k+=kFg*kF.w*pow(max(s,0.),7.)*(lt*1.9-.55)*.55;return mix(c,max(k,0.),a);}
`;
// the tone curve of the house (engine.js), for the painted trees: so they stand in the same light and the same camera as the real ones
const TONE=`vec3 skTone(vec3 c){c=log2(max(mat3(0.722075,0.156315,0.129061,0.384596,0.932538,0.227512,0.133957,0.159238,0.886603)*(c*abs(toneMappingExposure)),1e-10))*1.2+.494786;c=clamp((c+12.47393)/16.5,0.,1.);vec3 c2=c*c,c4=c2*c2;
c=19.686222*c4*c2+(-52.832678)*c4*c+45.079776*c4+(-8.531728)*c2*c+(-5.272561)*c2+2.698928*c+(-0.314806);return clamp(mat3(9.092126,-1.220645,-1.103791,-3.144583,6.513777,-1.267585,-0.871048,-0.244747,7.440220)*pow(max(c,0.),vec3(2.4)),0.,1.);}
`;
// at night the eye sees little color and most of it bluish
export const NIGHT=`vec3 jrNight(vec3 c){return mix(c,dot(c,vec3(.16,.62,.22))*vec3(.74,.95,1.34),kNi.y*.80);}
`;
// the same for the gardens and the outside of the house, but only where it is dark: what a lamp or a window lights keeps its color
const duskLines=()=>{const C=T.ShaderChunk,L='gl_FragColor.rgb=jrTone(gl_FragColor.rgb);';if(C.tonemapping_pars_fragment.includes('jrDusk')||!C.tonemapping_fragment.includes(L))return;      // engine.js puts jrTone there first
C.tonemapping_pars_fragment+=`
#ifdef JR_OUT
uniform vec4 kNi;
vec3 jrDusk(vec3 c){float y=dot(c,vec3(.16,.62,.22)),s=kNi.y*.60*(1.-smoothstep(.03,.20,y*abs(toneMappingExposure)));return mix(c,y*vec3(.78,.96,1.32),s);}
#endif
`;C.tonemapping_fragment=C.tonemapping_fragment.replace(L,'\n#ifdef JR_OUT\ngl_FragColor.rgb=jrDusk(gl_FragColor.rgb);\n#endif\n'+L)};
export const nightEyes=(o,SU,ok)=>{duskLines();o?.traverse(q=>{for(const m of[q.material].flat())if(m&&m.toneMapped!==false&&!(m.defines&&'JR_OUT'in m.defines)&&ok(m,q)){m.defines={...m.defines,JR_OUT:''};if(m.uniforms)m.uniforms.kNi=SU.kNi;else{const f=m.onBeforeCompile;m.onBeforeCompile=function(s,r){f?.call(this,s,r);s.uniforms.kNi=SU.kNi}}m.needsUpdate=true}})};
export const SKY=AIR+NIGHT+TONE+`uniform sampler2D kTp,kCl;uniform vec3 kTe;uniform vec2 kDr;uniform vec3 kA,kB,kZ,kM,kR,kE,kL,kD,kW,kSun,kUs,kUd,kTo;uniform vec4 kCw;uniform float kG,kSt,kHi,kMir;
vec3 skEye=vec3(-8.5,2.,-1.);      // where the eye is. The panes leave it in the middle of the ring of trees
vec2 skDrift=vec2(0.),skT=vec2(0.);      // life.js looks back at the sky of a moment ago with the first, and lets the stars twinkle with the second: the time, and how much
float skStar(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}
// the moon: a disc with its dark seas, a little less than full
vec4 skMoon(vec3 n,float q){const vec3 D=vec3(-.2971,.4542,.8404);vec3 x=normalize(vec3(D.z,0.,-D.x)),y=cross(D,x);vec2 p=vec2(dot(n,x),dot(n,y))/.0118;float r=length(p),w=max(fwidth(r),.02);if(r>1.+w)return vec4(0.);
p=mat2(.88,.47,-.47,.88)*p;float s=0.;s+=.85*smoothstep(.36,.16,length(p-vec2(-.26,.46)));s+=.8*smoothstep(.25,.10,length(p-vec2(.24,.43)));s+=.9*smoothstep(.30,.12,length(p-vec2(.40,.13)));s+=.8*smoothstep(.15,.07,length(p-vec2(.71,.29)));s+=.75*smoothstep(.46,.16,length((p-vec2(-.60,.12))*vec2(1.25,.8)));s+=.6*smoothstep(.18,.08,length(p-vec2(-.55,-.36)));s+=.7*smoothstep(.27,.10,length(p-vec2(-.18,-.34)));s+=.6*smoothstep(.20,.08,length(p-vec2(.58,-.10)));
float ray=.16*smoothstep(.12,.02,length(p-vec2(-.10,-.70)))+.05*smoothstep(.6,.1,length(p-vec2(-.10,-.70)));vec3 N=vec3(p,sqrt(max(0.,1.-dot(p,p))));float lit=smoothstep(-.05,.35,dot(N,normalize(vec3(.62,.18,.76))));
return vec4(vec3(1.,.965,.90)*(1.-.40*min(s,1.)+ray)*(.80+.20*N.z)*mix(.05,1.,lit),smoothstep(1.+w,1.-w,r));}
// fine frills for the edges of the clouds and small bumps on them, more than the picture can hold
float skH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float skN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(skH(i),skH(i+vec2(1.,0.)),f.x),mix(skH(i+vec2(0.,1.)),skH(i+1.),f.x),f.y);}
float skF(vec2 p){return skN(p)*.44+skN(mat2(1.7,1.1,-1.1,1.7)*p+3.1)*.27+skN(mat2(2.7,3.1,-3.1,2.7)*p+7.7)*.17+skN(mat2(1.8,9.1,-9.1,1.8)*p+5.3)*.12;}
// where a cloud that is seen in direction n was when its light was worked out
vec3 skWas(vec3 n){vec2 p=n.xz/(n.y+.12)-kDr-skDrift;float r=dot(p,p),b=.12*r,s=(sqrt(max(0.,b*b-(1.+r)*(.0144*r-1.)))-b)/(1.+r);return vec3(p*(s+.12),s);}
vec3 jrSky(vec3 n,float stars){float hy=max(n.y,0.),q=max(dot(n,kRm),0.),side=dot(normalize(n.xz+1e-4),normalize(kRm.xz+1e-4))*.5+.5,la=degrees(asin(clamp(n.y,-1.,1.))),k=0.;
vec3 c=mix(kM,kZ,1.-exp(-3.2*hy));c=mix(c,mix(kR,kE,side*side*side),exp(-mix(5.2,8.,kHi)*hy)*.92);      // deep overhead, pale at the rim, warm where the sun stands
c+=kG*(mix(vec3(1.,.66,.36),vec3(1.,.95,.86),kHi)*(pow(q,24.)*mix(.34,.10,kHi)+pow(q,5.)*mix(.13,0.,kHi))+vec3(1.,.90,.70)*(pow(q,900.)*.9+pow(q,9000.)*4.)*smoothstep(.4,1.,kG+kHi*.4));
float mq=dot(n,vec3(-.2971,.4542,.8404)),mo=kNi.x*max(step(.01,stars),step(.5,kNi.y));if(mo>.01){float a=degrees(acos(clamp(mq,-1.,1.)));c+=mo*vec3(.62,.78,1.)*(.050*exp(-a*.42)+.026*exp(-a*.075));}
if(n.y>.008){vec3 d=skWas(n);vec2 cp=d.xy/(1.+d.z),cs=normalize(mix(kRm.xz,kSun.xz/(1.+max(kSun.y,0.)),kHi)-cp)*.62;cp*=24.;float ca=smoothstep(.02,.22,n.y),f1=skF(cp),f2=skF(cp+cs);d=normalize(d+vec3(f1-.5,f2-.5,(f1+f2-1.)*.4)*.060*ca);float lc=degrees(asin(clamp(d.z,0.,1.))),v=clamp(pow(lc/90.,.6),.002,.998);vec2 p=vec2(.5+atan(d.y,d.x)/6.2831853,.2+.8*v);vec4 w=texture2D(kCl,p);k=w.a;w.rg*=w.rg;float lt=dot(w.rg,kCw.xy);if(kCw.z+kCw.w>.01){vec2 g=texture2D(kCl,vec2(p.x,.002+.196*v)).rg;lt+=dot(g*g,kCw.zw);}
vec3 z=kL*lt*4.+kD*w.b;float m=max(z.r,max(z.g,z.b)),j=m<.6?m:.6+.4*(1.-exp(-(m-.6)*.9));z*=j/max(m,1e-4)*(1.+(f1-f2)*mix(1.05,.70,kHi*(1.-kNi.y))*ca);z=mix(z,vec3(j),smoothstep(.9,4.5,m)*.55);
if(mo>.01){float a=degrees(acos(clamp(mq,-1.,1.)));z+=mo*vec3(.80,.88,1.)*(.30*exp(-a*.55)+.05*exp(-a*.12))*(1.-k*.8);}
c=mix(c,mix(z,c,exp(-la/4.5)*.72),k);}      // clouds, paler the farther away
if(stars>0.&&n.y>.10){vec3 v=floor(n*230.),f=fract(n*230.)-.5;float w=skStar(v),z=fract(w*917.);c+=stars*pow(1.-k,7.)*smoothstep(.10,.30,n.y)*step(.989,w)*smoothstep(.34,.0,length(f))*(.10+.95*z*z*z*z)*(1.+skT.y*.62*(1.-.75*n.y)*sin(skT.x*(4.+5.*z)+w*6283.)*sin(skT.x*(1.7+2.*z)+w*917.))*mix(vec3(1.,.88,.76),vec3(.76,.87,1.),fract(w*71.));}
if(mo>.01&&mq>.99985){vec4 m=skMoon(n,mq);c=mix(c,m.rgb*1.05,m.a*min(1.,mo*2.)*(1.-k*.93));}
JR_BELT
return c;}
`.replace('JR_BELT',`// the trees: no neighbors are drawn. The ring stands on the ground around the lot, so it moves past the near trees as the eye moves
if(la<22.){vec3 e=skEye-vec3(-8.5,2.,-1.);float h=max(length(n.xz),1e-3),tl=n.y/h;vec2 u=n.xz/h;float b=dot(e.xz,u),s=-b+sqrt(max(1.,b*b-dot(e.xz,e.xz)+kTe.z*kTe.z)),y=e.y+tl*s;if(y<-4.35){float g=(-4.35-e.y)/min(tl,-1e-3);if(g<s){s=max(g,0.);y=-4.35;}}
vec2 p=e.xz+u*s;float w0=max(length(p),4.),lb=degrees(atan(y/w0));if(lb<kTe.y){float lod=log2(max(1.,fwidth(la)*float(textureSize(kTp,0).x)/360.));vec4 w=textureLod(kTp,vec2(.5+atan(p.y,p.x)/6.2831853,clamp((lb-kTe.x)/(kTe.y-kTe.x),.002,.998)),min(lod,5.));
if(w.a>.004){vec3 v=w.rgb*w.rgb/6.,S=kUs*kNi.w,D=kUd*kNi.z,hue=mix(vec3(.58,1.06,.30),vec3(.80,1.05,.17),smoothstep(.0,.05,v.g+v.b)*.6);float f=.5-.5*dot(u,normalize(kRm.xz+1e-4));
vec3 t=hue*(S*v.r+D*mix(v.g*(.42+.58*f),v.b,kHi)+kTo*v.r*1.3*smoothstep(3.,13.,lb)*(.25+1.5*f));t=skTone(jrNight(t));t=jrAir(t,vec3(u.x,y/max(s,1.),u.y)*max(s,1.)*1.08,e.y+2.,.5,1.);c=mix(c,t,w.a);}}}`);
export const makeDome=u=>{const d=new T.Mesh(new T.SphereGeometry(90,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,toneMapped:false,uniforms:u,
  vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 d;'+SKY+'void main(){skEye=cameraPosition;gl_FragColor=vec4(jrSky(normalize(d),kSt),1.);\n#include <colorspace_fragment>\n}'}));return d};
