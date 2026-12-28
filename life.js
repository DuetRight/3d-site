// Small visitors, true to size: a bumblebee on an open flower, a ladybird on a leaf, a snail on the mossy boulder, and a dewy web in the corner maple in autumn.
// Each one belongs to a real plant of the plan, so it grows, sways and leaves with it.
export const LIFE_V=`
in vec4 aPos,aNor,aCol; uniform float uQl,uFat,uHide; uniform mat4 uM; uniform vec4 uPw; uniform vec2 uBd;
out vec3 vP,vN,vC,vO; out vec4 vX; flat out float vId; flat out int vK;
void main(){vK=int(aNor.w*127.+.5);float w=aPos.w*.032767*(vK>=6?uFat:1.);vec3 p=aPos.xyz*uQl+aNor.xyz*w;vec3 P=(uM*vec4(p,1.)).xyz;vN=mat3(uM)*aNor.xyz;vO=p*1000.;
 if(uWind>0.&&uBd.x>0.){float h=uBd.y>=0.?uBd.y:P.z-uPw.z;P.xy+=sway(uPw.xy,uPw.w)*uWind*uBd.x*h*h;}
 vP=P;vC=aCol.rgb;vX=vec4(0.);vId=-1.;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);if(uHide>.5&&vK>=6)gl_Position=vec4(0,0,-9,1);}
`;
export const LIFE_D=`flat in int vK; void main(){if(vK==3&&fract(dot(floor(gl_FragCoord.xy),vec2(.5,.25)))>.2)discard;}`;
export const LIFE_G=`in vec3 vC; flat in int vK; out vec4 o; void main(){if(vK==3)discard;o=vec4(vC*vC*(uSunC*.05+(uHor+uZen)*.10),1.);}`;
export const LIFE_F=`in vec3 vN,vC,vO; flat in int vK; out vec4 o;
void main(){vec3 V=normalize(uEye-vP),N=normalize(vN),g=N;if(dot(N,V)<0.)N=-N;vec3 c=pow(vC,vec3(2.2));float px=length(fwidth(vO));
 if(vK==2){/* a coat of hair: each hair lets a little sun through and shines along its side */o=vec4(lit(vP,N,N,c,.55,.04,.85,.45,c*vec3(1.5,1.3,.8)),1.);return;}
 if(vK==3){/* wing: clear skin with dark veins and a thin film of colour */float ve=vC.r,h=h21(gl_FragCoord.xy+floor(uFrame)*vec2(7.13,3.71));ve=smoothstep(.15,.7,ve);vec3 n=normalize(N+.10*vec3(sin(vC.g*60.),sin(vC.b*41.),0.));float nv=clamp(dot(n,V),0.,1.),F=.05+.9*pow(1.-nv,4.);if(h>mix(.13+.50*F,.95,ve))discard;vec3 f=.55+.45*cos(6.2832*(vC.g*2.2+vC.b*1.6+nv*.9)+vec3(0.,2.1,4.2));o=vec4(lit(vP,n,n,mix(vec3(.16,.13,.09)+f*.10,vec3(.030,.018,.010),ve),mix(.16,.5,ve),.06,1.,.7,vec3(.55,.42,.25)*(1.-ve*.9)),1.);return;}
 if(vK==6){/* silk: almost nothing until light comes from behind */float b=pow(max(dot(-V,uSun),0.),3.);vec3 E=ambient(vP,vec3(0.,0.,1.),1.,.6);o=vec4(vec3(.62)*(E*.55+uSunC*sunSh(vP,vec3(0.,0.,1.))*(.10+.75*b)),1.);return;}
 if(vK==7){/* a bead of dew: the garden upside down, and a spark of sun */float nv=clamp(dot(N,V),0.,1.),F=.02+.98*pow(1.-nv,5.),sh=sunSh(vP,vec3(0.,0.,1.));vec3 R=reflect(-V,N),E=ambient(vP,vec3(0.,0.,1.),1.,.3),gr=vec3(.05,.075,.03)*(E+uSunC*sh*.35)+uOcc*.3;vec3 T=refract(-V,N,.75);T=normalize(T-N*.55+vec3(0.,0.,1e-4));vec3 s=skyC(normalize(vec3(T.xy,abs(T.z)+.05)));c=mix(gr,s,smoothstep(.35,-.45,N.z))*mix(1.,.35,pow(1.-nv,2.2));c+=uSunC*sh*pow(max(dot(-T,uSun),0.),18.)*1.1;vec3 H=normalize(V+uSun);o=vec4(c*(1.-F)+(R.z>0.?skyC(R):gr)*F+uSunC*sh*(pow(max(dot(N,H),0.),900.)*14.+pow(max(dot(N,H),0.),90.)*.25),1.);return;}
 float ro=.62,f0=.04,ao=clamp(.62+.38*g.z,.35,1.),tr=0.;vec3 tc=vec3(0.);
 float k=1.-smoothstep(.10,.45,px);
 if(vK==1){ro=.17;f0=.05;vec2 q=vO.xy*16.;float d=vn(q)*k;c*=.94+.12*d;N=normalize(N+(vec3(vn(q+7.),vn(q+31.),vn(q+53.))-.5)*.05*k);}
 else if(vK==4){ro=.30;f0=.045;vec3 q=vO*3.1;N=normalize(N+(vec3(vn(q.xy),vn(q.yz+9.),vn(q.xz+17.))-.5)*.55*k);tr=.10;tc=c*vec3(1.6,.9,.6);}
 else if(vK==5){ro=.27;f0=.045;float w=vn(vO.xz*1.3+vO.y);c*=.90+.22*w;ro+=.16*w;N=normalize(N+(vec3(vn(vO.xy*5.),vn(vO.yz*5.+9.),vn(vO.xz*5.+17.))-.5)*.10*k);tr=.12;tc=c*vec3(1.5,1.,.55);}
 else c*=.85+.3*vn(vO.xy*9.+vO.z*5.);
 o=vec4(lit(vP,N,g,c,ro,f0,ao,tr,tc),1.);}`;
const DIST='in vec3 vP; out vec4 o; void main(){o=vec4(length(vP-uEye),0,0,1);}';
export class Life{constructor(G,T,j,b,light){this.G=G;this.it=[];const M=T.Matrix4,geo={};
  for(const k of['bee','ladybird','snail','web']){const l=j[k];let o=l.off;const n=l.nv,at=(C,s,z)=>{const a=new T.BufferAttribute(new C(b,o,n*4),4,true);o+=n*4*z;return a},g=new T.BufferGeometry();g.setAttribute('aPos',at(Int16Array,0,2));g.setAttribute('aNor',at(Int8Array,0,1));g.setAttribute('aCol',at(Uint8Array,0,1));g.setIndex(new T.BufferAttribute(new Uint32Array(b,o,l.ni),1));geo[k]=[g,l.q]}
  for(const a of j.at){const[g0,q]=geo[a.k],g=new T.BufferGeometry();for(const n in g0.attributes)g.setAttribute(n,g0.attributes[n]);g.setIndex(g0.index);g.instanceCount=0;const own={uQl:{value:q},uFat:{value:1},uHide:{value:0},uM:{value:new M()},uPw:{value:new T.Vector4()},uBd:{value:new T.Vector2(0,-1)}},far={...own,uFat:{value:14}},no={...own,uHide:{value:1}};
   const it=G.add(g,{main:G.mat(LIFE_V,light+LIFE_F,own),depth:G.mat(LIFE_V,LIFE_D,no,{colorWrite:false}),glow:G.mat(LIFE_V,LIFE_G,no),dist:G.mat(LIFE_V,DIST,far)},'close');it.life=a.k;this.it.push({a,it,u:own,c:new T.Vector3(),p:a.p>=0?G.plan.plants[a.p]:null})}
  this.place()}
 // where each one is, for the plant sizes and season shown now
 place(){const G=this.G,s=G.st;for(const o of this.it){const{a,p,u}=o,e=u.uM.value.elements,m=a.m;let X=a.a.slice(),c=1,t=0;o.on=s.month>=a.s[0]&&s.month<=a.s[1]&&!!s.plants&&s.grow>98&&s.T>99&&s.year>=2.5&&s.light!='dusk'&&!(a.k=='web'&&s.light!='morning'&&s.light!='cloudy');
   if(p){const q=G.sp[p.k].u,l=G.near.j.plants.filter(l=>l.k==p.k),L=l.find(z=>z.v==p.v%l.length)||l[0],sx=q.uSz.value.y/L.wide*p.s,sz=q.uSz.value.x/L.top*p.s,ls=q.uKeep.value>.01?[q.uLs.value,q.uLs.value]:[sx,sz],f=a.l?ls:[1,1],x=a.a[0]*sx+a.o[0]*f[0],y=a.a[1]*sx+a.o[1]*f[0],z=a.a[2]*sz+a.o[2]*f[1];c=Math.cos(p.r);t=Math.sin(p.r);X=[p.x+c*x-t*y,p.y+t*x+c*y,p.z+z];u.uPw.value.set(p.x,p.y,p.z,(p.v%89)/89);u.uBd.value.set(q.uBend.value,a.k=='web'?-1:z);o.g=a.k=='web'?(sx+sz)/2/(.529*.5+.6725*.5):1}else o.g=1;
   for(let i=0;i<3;i++){const v=[m[i*3],m[i*3+1],m[i*3+2]];e[i*4]=(c*v[0]-t*v[1])*o.g;e[i*4+1]=(t*v[0]+c*v[1])*o.g;e[i*4+2]=v[2]*o.g;e[i*4+3]=0}e[12]=X[0];e[13]=X[1];e[14]=X[2];e[15]=1;o.c.set(...X)}}
 update(e,zf){for(const o of this.it){const d=o.c.distanceTo(e)/zf;o.it.geo.instanceCount=o.on&&d<(o.a.k=='web'?4.2:o.a.k=='snail'?5:3)?1:0}}}
