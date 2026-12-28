// The close look of things: the weave of a sheet, the pores of oak, the grain of leather, the lines of brushed steel, the roller marks of a painted wall.
// Nothing of this is downloaded. The graphics card draws every surface once while the page loads, at the size it has in the real world (a dot is about a quarter of a millimetre or less), as one stack of tiles.
// Each tile holds: slope along u and v, brightness (1 = no change) and how much rougher or smoother the spot is. Small tiles average out to "no change", so from a distance nothing is different.
import * as T from 'three';
const LIB=`precision highp float;precision highp int;
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 H(ivec2 i,int s){return vec3(pcg(uvec3(uint(i.x+4096),uint(i.y+4096),uint(s))))*(1./4294967295.);}
ivec2 W(ivec2 i,ivec2 n){return((i%n)+n)%n;}
// smooth hills, n of them across the tile, that meet at its edges
float N(vec2 u,vec2 n,int s){vec2 p=u*n,i=floor(p),f=p-i;ivec2 a=ivec2(i),m=ivec2(n);vec2 w=f*f*f*(f*(f*6.-15.)+10.);
#define G(x,y) dot(normalize(H(W(a+ivec2(x,y),m),s).xy-.5+1e-5),f-vec2(x,y))
return 1.5*mix(mix(G(0,0),G(1,0),w.x),mix(G(0,1),G(1,1),w.x),w.y);}
float fbm(vec2 u,vec2 n,int o,int s){float a=0.,k=.5;for(int i=0;i<o;i++){a+=k*N(u,n,s+i*17);n*=2.;k*=.5;}return a;}
float sat(float x){return clamp(x,0.,1.);}
// cells: distance to the nearest and second nearest seed, which cell
vec3 cells(vec2 u,vec2 n,int s,float j){vec2 p=u*n;ivec2 b=ivec2(floor(p));float d1=9.,d2=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 c=b+ivec2(x,y);vec3 h=H(W(c,ivec2(n)),s);vec2 q=vec2(c)+.5+(h.xy-.5)*j-p;float d=dot(q,q);if(d<d1){d2=d1;d1=d;id=h.z;}else if(d<d2)d2=d;}return vec3(sqrt(d1),sqrt(d2),id);}
// loose fibres: n cells across, k fibres in each. ln: length, wd: half width (in cells), an: main direction, sp: how much they scatter. x: height of the topmost one, y: its own shade
vec2 fibres(vec2 u,vec2 n,int s,int k,float ln,float wd,float an,float sp){vec2 p=u*n;ivec2 b=ivec2(floor(p));float best=0.,sh=.5;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ivec2 c=b+ivec2(x,y),w=W(c,ivec2(n));for(int i=0;i<k;i++){vec3 h=H(w,s+i*7),g=H(w,s+i*7+3);float t=an+(g.x-.5)*sp;vec2 d=vec2(cos(t),sin(t)),q=p-(vec2(c)+h.xy);float a=dot(q,d),L=ln*(.5+g.y);float e=dot(q,vec2(-d.y,d.x))+ (g.z-.5)*.6*(a*a)/L;float r=1.-(e*e)/(wd*wd);if(r>0.&&abs(a)<L){float z=(.35+.65*h.z)*sqrt(r)*smoothstep(L,L*.6,abs(a));if(z>best){best=z;sh=g.z;}}}}return vec2(best,sh);}
// long open pores of wood. n: cells along and across, den: how many are filled
float pores(vec2 u,vec2 n,int s,float den,float ln,float wd){vec2 p=u*n;ivec2 b=ivec2(floor(p));float o=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 c=b+ivec2(x,y);vec3 h=H(W(c,ivec2(n)),s),g=H(W(c,ivec2(n)),s+5);if(h.z>den)continue;vec2 q=p-(vec2(c)+.25+.5*h.xy);float a=q.x/(ln*(.35+g.x)),e=(q.y+q.x*(g.y-.5)*.35)/(wd*(.6+.7*g.z));float r=1.-a*a;if(r>0.){float t=e*e/(r+.02);o=max(o,smoothstep(1.,.25,t));}}return o;}
// woven cloth: warp and weft, over and under. n threads each way, irr: how uneven the threads are, ply: twist lines on the thread
vec2 weave(vec2 u,vec2 n,int s,float irr,float ply,int tw){vec2 p=u*n;p.x+=irr*.55*N(u,vec2(9.,n.y/5.),s+1);p.y+=irr*.55*N(u,vec2(n.x/5.,9.),s+2);ivec2 i=ivec2(floor(p));vec2 f=p-vec2(i)-.5;ivec2 m=ivec2(n);
float tx=1.+irr*(H(ivec2(W(i,m).x,7),s).x-.5)+irr*.8*N(u,vec2(n.x,12.),s+3),ty=1.+irr*(H(ivec2(9,W(i,m).y),s).y-.5)+irr*.8*N(u,vec2(12.,n.y),s+4);
int o=tw==0?((i.x+i.y)&1):((((i.x+i.y)%tw)+tw)%tw==0?1:0);float a=o==0?1.:-1.;
float cx=sqrt(max(0.,1.-4.*f.x*f.x/(tx*tx*.92))),cy=sqrt(max(0.,1.-4.*f.y*f.y/(ty*ty*.92)));
float w=cx*(.62+.38*a*cos(3.14159*f.y))+a*.10,v=cy*(.62-.38*a*cos(3.14159*f.x))-a*.10;
w+=cx*ply*.12*sin(6.2832*(f.x*1.1+p.y*1.7));v+=cy*ply*.12*sin(6.2832*(f.y*1.1+p.x*1.7));return vec2(max(w,v),w>v?tx:ty);}
`;
// name, tile size along u and v in metres, real height in millimetres of "1", how much of the sheen of cloth (0 none), body. x: height, y: brightness, z: rougher or smoother
const LAY=[
 // laid over every surface, a metre wide: nothing real is perfectly even. Large pieces catch the light a little differently from place to place
 ['none',1.1,1.1,.34,0,'float a=fbm(u,vec2(5.),3,1),b=fbm(u+.3,vec2(7.),5,31),c=fbm(u+.6,vec2(4.),6,61);return vec3(a,1.+.085*b,.13*c);'],
 // painted wall: the orange peel a roller leaves
 ['paint',.16,.16,.034,0,'float a=N(u,vec2(56.),1)+.7*N(u,vec2(97.),2)+.32*N(u,vec2(190.),3),b=N(u,vec2(24.),4);return vec3(a+.5*b,1.+.010*a+.008*b,.05*N(u,vec2(12.),5)-.03*a);'],
 // painted wood, brushed: faint lines along u
 ['brushpaint',.24,.12,.020,0,'float w=N(u,vec2(4.,9.),1)*.02,a=N(u+vec2(0.,w),vec2(7.,96.),2)+.6*N(u+vec2(0.,w),vec2(11.,190.),3),b=N(u,vec2(60.,34.),4);return vec3(a+.35*b,1.+.012*a,.05*b);'],
 // oak: rows of open pores between the growth rings, fine fibre lines
 ['oak',.24,.12,.055,0,'float w=N(u,vec2(3.,5.),1)*.018;vec2 q=u+vec2(0.,w);float r=N(q,vec2(1.,11.),2)*.5+.35*N(q,vec2(1.,27.),3)+.42,p=pores(q,vec2(58.,214.),4,sat(r*.95),.62,.24),f=N(q,vec2(22.,300.),6)+.7*N(q,vec2(36.,500.),7),y=N(q,vec2(5.,60.),8);return vec3(-1.25*p+.10*f,1.+.045*f+.05*y-.46*p,.10*p+.05*f);'],
 // walnut and other dark wood: fewer, longer, finer pores
 ['walnut',.24,.12,.045,0,'float w=N(u,vec2(3.,4.),1)*.022;vec2 q=u+vec2(0.,w);float r=N(q,vec2(2.,9.),2)*.5+.42,p=pores(q,vec2(34.,170.),4,sat(r*.62),.74,.21),f=N(q,vec2(14.,260.),6)+.7*N(q,vec2(28.,470.),7),y=N(q,vec2(4.,42.),8);return vec3(-1.1*p+.09*f,1.+.05*f+.055*y-.40*p,.09*p+.05*f);'],
 // maple, birch, bamboo: no open pores, fine lines and short dark flecks
 ['fine',.24,.12,.026,0,'float w=N(u,vec2(3.,5.),1)*.016;vec2 q=u+vec2(0.,w);float f=N(q,vec2(18.,280.),6)+.7*N(q,vec2(30.,480.),7),p=pores(q,vec2(76.,190.),4,.22,.42,.15),y=N(q,vec2(4.,52.),8),r=N(q,vec2(2.,17.),9);return vec3(.22*f-.35*p,1.+.045*f+.05*y+.03*r-.20*p,.05*f+.05*p);'],
 // sawn fir and cedar outdoors: raised grain, small cracks
 ['sawn',.40,.20,.24,0,'float w=N(u,vec2(3.,5.),1)*.02+N(u,vec2(9.,14.),9)*.004;vec2 q=u+vec2(0.,w);float g=N(q,vec2(2.,38.),2),h=N(q,vec2(5.,90.),3),f=N(q,vec2(16.,240.),4)+.6*N(q,vec2(40.,430.),5),c=smoothstep(.62,.95,N(q,vec2(4.,64.),6)*.8+.35*N(u,vec2(3.,7.),7)+.2);return vec3(.55*g+.35*h+.22*f-1.6*c,1.+.07*g+.06*h+.09*f-.42*c,.05*f);'],
 // leather: small plates between fine creases, a few pores
 ['leather',.11,.11,.12,0,'vec2 q=u+.012*vec2(N(u,vec2(17.),1),N(u,vec2(17.),2))+.004*vec2(N(u,vec2(53.),11),N(u,vec2(53.),12));vec3 a=cells(q,vec2(60.),3,.9),b=cells(q+.31,vec2(122.),4,.95);float m=.5+.5*N(u,vec2(6.),5),e=1.-exp(-5.5*(a.y-a.x)),k=1.-exp(-5.*(b.y-b.x)),h=.62*e*(.75+.25*a.z)+.30*k+.05*N(u,vec2(260.),6),p=1.-smoothstep(.05,.16,b.x+.35*b.z);h=h*mix(.7,1.,m)-.25*p;return vec3(h,1.+.13*(e-.70)+.06*(k-.66)+.05*(a.z-.5)-.18*p,.16*(.70-e)+.05*(m-.5));'],
 // percale: a bed sheet, a third of a millimetre a thread
 ['cotton',.052,.052,.085,.35,'vec2 w=weave(u,vec2(156.),1,.22,.4,0);float z=N(u,vec2(30.),9);return vec3(w.x,1.+.30*(w.x-.66)+.06*(w.y-1.)+.02*z,.04);'],
 // linen, canvas, cushion covers: coarser and uneven
 ['linen',.064,.064,.20,.4,'vec2 w=weave(u,vec2(80.),1,.46,1.,0);vec2 f=fibres(u,vec2(40.),21,1,1.1,.035,.7,6.28);return vec3(w.x+.10*f.x,1.+.42*(w.x-.64)+.16*(w.y-1.)+.05*f.x,.05);'],
 // twill and heavy woven throws: thick yarn with its ply
 ['yarn',.096,.096,.62,.5,'vec2 w=weave(u,vec2(32.),1,.40,1.6,0);vec2 f=fibres(u,vec2(56.),21,2,1.3,.05,.8,6.28);float n=N(u,vec2(150.),5);return vec3(w.x+.16*f.x+.06*n,1.+.42*(w.x-.62)+.12*(w.y-1.)+.16*(f.x-.35)+.05*n,.04);'],
 // cut pile: tufts that lean every way
 ['pile',.10,.10,1.0,.6,'vec3 c=cells(u+.010*vec2(N(u,vec2(21.),2),N(u,vec2(21.),3)),vec2(38.),1,1.);vec2 f=fibres(u,vec2(72.),21,3,1.25,.15,c.z*6.28,1.5);float n=N(u,vec2(9.),5),t=1.-exp(-3.2*(c.y-c.x));return vec3(.55*f.x+.55*t,1.+.62*(f.x-.66)+.24*(f.y-.5)+.30*(t-.62)+.10*(c.z-.5)+.05*n,.03);'],
 // jute and rope: long hairs along the strand
 ['jute',.09,.09,.42,.25,'vec2 a=fibres(u,vec2(30.,44.),21,2,2.3,.13,.12,.9),b=fibres(u,vec2(44.,44.),51,1,1.6,.05,.4,6.28);float n=N(u,vec2(12.),5);return vec3(.8*a.x+.35*b.x,1.+.52*(a.x-.60)+.30*(a.y-.5)+.16*b.x-.02+.04*n,.04);'],
 // towels: little loops
 ['terry',.08,.08,.9,.55,'vec2 q=u+.006*vec2(N(u,vec2(18.),2),N(u,vec2(18.),3));vec3 c=cells(q,vec2(56.),1,.85);float a=c.z*6.28,r=c.x*56./56.;vec2 f=fibres(q,vec2(56.),21,2,.62,.30,a,2.6);float t=1.-exp(-3.*(c.y-c.x)),y=N(u,vec2(260.),8);return vec3(.72*f.x+.42*t+.05*y,1.+.46*(f.x-.70)+.08*(f.y-.5)+.26*(t-.60)+.05*y,.03);'],
 // velvet, suede, felt, the covers of cushions with a nap
 ['nap',.07,.07,.075,.9,'vec2 f=fibres(u,vec2(74.),21,2,1.2,.10,1.1,1.9);float p=N(u,vec2(5.),3)+.5*N(u,vec2(11.),4),n=N(u,vec2(170.),5);return vec3(f.x+.3*n,1.+.16*(f.x-.55)+.10*(f.y-.5)+.05*p,.03);'],
 // brushed steel: lines along u, some long, some short
 ['brushed',.22,.055,.0052,0,'float w=N(u,vec2(2.,3.),1)*.002;vec2 q=u+vec2(0.,w);float a=N(q,vec2(3.,120.),2)+.9*N(q,vec2(5.,250.),3)+.8*N(q,vec2(9.,430.),4),s=smoothstep(.55,.9,N(q,vec2(4.,340.),5))*.6;return vec3(a-1.3*s,1.+.030*a-.05*s,.045*a+.10*s);'],
 // powder coat, moulded plastic with a grain
 ['powder',.05,.05,.017,0,'float a=N(u,vec2(64.),1)+.75*N(u,vec2(118.),2)+.4*N(u,vec2(230.),3);return vec3(a,1.+.014*a,.04*a);'],
 // glazed, lacquered, polished: hardly any relief, but hair scratches, wiping marks and a little dust
 ['gloss',.30,.30,.004,0,'float s=0.;for(int i=0;i<3;i++){vec2 f=fibres(u,vec2(6.),31+i*11,2,1.6,.009,float(i)*1.05,.9);s=max(s,f.x);}float m=fbm(u,vec2(5.),4,3),d=smoothstep(.93,.99,H(ivec2(floor(u*512.)),9).x)*step(.985,H(ivec2(floor(u*256.)),8).x);vec2 w=fibres(u,vec2(10.),71,2,1.3,.07,.6,.5);return vec3(1.1*N(u,vec2(8.),1)-1.6*s,1.+.02*d,.055*s+.055*smoothstep(-.05,.45,m)+.020*w.x-.022+.10*d);'],
 // concrete, cut stone: sand, small holes
 ['stone',.22,.22,.21,0,'vec2 q=u+.012*vec2(N(u,vec2(26.),21),N(u,vec2(26.),22))+.004*vec2(N(u,vec2(70.),23),N(u,vec2(70.),24));float a=fbm(u,vec2(18.),5,1),g=N(u,vec2(210.),7)+.7*N(u,vec2(340.),8);vec3 c=cells(q,vec2(30.),4,1.),d=cells(q+.17,vec2(84.),5,1.);float p=(1.-smoothstep(.02,.15,c.x-.05*c.z))*step(.78,c.z),t=(1.-smoothstep(.05,.24,d.x))*step(.62,d.z);return vec3(a+.22*g-1.3*p-.6*t,1.+.10*a+.07*g-.26*p-.12*t,.05*g);'],
 // the grit on roof shingles
 ['grit',.13,.13,.62,0,'vec3 a=cells(u,vec2(84.),1,1.),b=cells(u+.37,vec2(150.),2,1.);float d=sqrt(sat(1.-a.x*a.x*2.6)),e=sqrt(sat(1.-b.x*b.x*2.4));bool k=d>.72*e;return vec3(k?d:.72*e,1.+(k?.95*(a.z-.5):.8*(b.z-.5))+.42*(max(d,.72*e)-.80),.05*(a.z-.5));'],
 // clay pots, plaster, unglazed ware
 ['clay',.12,.12,.060,0,'float a=fbm(u,vec2(20.),4,1),g=N(u,vec2(230.),7),r=N(u,vec2(2.,46.),3),p=smoothstep(.60,.80,N(u,vec2(120.),5));return vec3(a+.35*r+.25*g-1.1*p,1.+.05*a+.035*g+.02*r-.16*p,.05*a);'],
 // leaves: cells between the veins, waxy
 ['leaf',.036,.036,.040,0,'vec3 c=cells(u+.004*N(u,vec2(20.),2),vec2(60.),1,1.),b=cells(u,vec2(17.),3,1.);float e=smoothstep(0.,.35,c.y-c.x),v=smoothstep(0.,.10,b.y-b.x);return vec3(.7*e+.9*v,1.+.07*(e-.75)-.11*(1.-v)+.04*(c.z-.5),.07*(.7-e));'],
 // paper, card, book covers
 ['paper',.06,.06,.016,0,'vec2 f=fibres(u,vec2(40.),21,3,1.6,.07,1.,6.28);float a=N(u,vec2(70.),1);return vec3(.5*f.x+.8*a,1.+.022*(f.x-.5)+.015*a,.03*a);'],
 // painted siding with a pressed wood pattern: the lines go on finer and finer, the paint has filled their floors
 ['pressed',.50,.20,.22,0,'float w=N(u,vec2(3.,5.),1)*.016+N(u,vec2(8.,13.),9)*.003;vec2 q=u+vec2(0.,w);float g=N(q,vec2(2.,44.),2),h=N(q,vec2(4.,92.),3),f=N(q,vec2(10.,210.),4)+.6*N(q,vec2(24.,380.),5),p=N(u,vec2(120.,60.),6);return vec3(.5*g+.4*h+.16*f+.10*p,1.+.018*g+.018*h+.022*f,.04*f);'],
];
export const SURF=Object.fromEntries(LAY.map((l,i)=>[l[0],i]));
// the steepest slope a tile can hold
const SLOPE=LAY.map(([name])=>({none:.012,paint:.16,brushpaint:.16,gloss:.05,powder:.25,brushed:.22,cotton:1,linen:1.2,yarn:1.4,pile:2.2,terry:2,jute:1.6,nap:.8,grit:2.2,leather:.6,sawn:1,stone:1.1,oak:.9,walnut:.8,fine:.5,clay:.5,leaf:.4,paper:.25,pressed:.6})[name]??1);
const LAYERS=()=>LAY.map(([name,su,sv,,fz],i)=>new T.Vector4(1/su,1/sv,SLOPE[i],fz)),NAMES=LAY.map(l=>l[0]);
// stands in until the tiles are drawn: a sheet without any grain
export const plainSurfaces=()=>{const t=new T.DataArrayTexture(new Uint8Array(4*LAY.length).fill(128),1,1,LAY.length);t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;return{texture:t,n:LAY.length,layers:LAYERS(),names:NAMES,dispose(){t.dispose()}}};
// step: given, the tiles are drawn one after the other with a wait for step() in between, so that a page somebody already looks at never stands still
export async function makeSurfaces(renderer,{size=1024,step=null}={}){
  const n=LAY.length,gl=renderer.getContext(),fl=!!gl.getExtension('EXT_color_buffer_float'),S=size,quad=new T.Mesh(new T.PlaneGeometry(2,2)),qs=new T.Scene(),qc=new T.Camera();qs.add(quad);quad.frustumCulled=false;
  const h=new T.WebGLRenderTarget(S,S,{type:fl?T.FloatType:T.HalfFloatType,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping}),out=new T.WebGLArrayRenderTarget(S,S,n,{depthBuffer:false,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,generateMipmaps:false});
  out.texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const VS='out vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',mk=(fs,u={})=>new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:VS,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false});
  // first the heights of all tiles, one after the other, then their slopes. SL: the steepest slope a tile can hold
  const SL=SLOPE,pick=mk(`precision highp float;in vec2 v;out vec4 o;uniform sampler2D t;uniform vec3 k;uniform vec2 mean;uniform float d;
void main(){vec2 e=vec2(d,0.);float x=texture(t,v+e.xy).r-texture(t,v-e.xy).r,y=texture(t,v+e.yx).r-texture(t,v-e.yx).r;vec4 c=texture(t,v);o=vec4(clamp(-vec2(x,y)*k.xy,-1.,1.)*.5+.5,clamp((c.g-mean.x+1.)*.5,0.,1.),clamp((c.b-mean.y)*2.+.5,0.,1.));}`,{t:{value:h.texture},k:{value:new T.Vector3()},mean:{value:new T.Vector2()},d:{value:1/S}});
  const t0=renderer.getRenderTarget(),tiny=new T.WebGLRenderTarget(1,1,{type:T.FloatType,depthBuffer:false}),avg=mk('precision highp float;in vec2 v;out vec4 o;uniform sampler2D t;void main(){vec4 a=vec4(0.);for(int y=0;y<64;y++)for(int x=0;x<64;x++)a+=texture(t,(vec2(x,y)+.5)/64.);o=a/4096.;}',{t:{value:h.texture}}),buf=new Float32Array(4);
  const mats=LAY.map(([,,,,,body])=>mk(LIB+`in vec2 v;out vec4 o;vec3 f(vec2 u){${body}}void main(){o=vec4(f(v),1.);}`));{const all=new T.Scene();for(const m of[...mats,avg,pick])all.add(new T.Mesh(quad.geometry,m));renderer.setRenderTarget(h);const p=renderer.compileAsync(all,qc);renderer.setRenderTarget(t0);await Promise.race([p,new Promise(k=>setTimeout(k,2e4))]).catch(()=>{})}      // every tile has its own little program: all of them are made ready beside the page
  for(const[i,[,su,sv,mm]]of LAY.entries()){if(step)await step();const t0=renderer.getRenderTarget(),m=mats[i];quad.material=m;renderer.setRenderTarget(h);renderer.render(qs,qc);m.dispose();let a=[0,1,0];if(fl){quad.material=avg;renderer.setRenderTarget(tiny);renderer.render(qs,qc);renderer.readRenderTargetPixels(tiny,0,0,1,1,buf);a=buf}
    const q=pick.uniforms;q.k.value.set(mm*.001/(2*su/S)/SL[i],mm*.001/(2*sv/S)/SL[i],0);q.mean.value.set(a[1]-0,a[2]);quad.material=pick;if(i===n-1)out.texture.generateMipmaps=true;renderer.setRenderTarget(out,i);renderer.render(qs,qc);renderer.setRenderTarget(t0)}
  h.dispose();tiny.dispose();avg.dispose();pick.dispose();quad.geometry.dispose();
  return{texture:out.texture,n,layers:LAYERS(),names:NAMES,dispose(){out.dispose()}}}
