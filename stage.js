// Camera, sky, fades, picking, labels and tape lines around the house.
import * as T from 'three';
import {loadHouse,V,M,inHouse} from './house.js';
import {makePhoto} from './photo.js';
import {makeCells} from './cells.js';
import {makeOutlook} from './outlook.js';
export {T,V,M,inHouse};
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2, lerp=(a,b,t)=>a+(b-a)*t, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export async function makeStage(el,base,{skip,onProgress,split=false,reduced=false,frontYard='',backYard='',probe=0,photo:ask=true}={}){
  // which setting: the full one is for computers. Phones, upright or on their side, tablets and machines with little memory get the lighter one, and so does a page that lost its graphics card before
  const N0=navigator,small=matchMedia('(max-width:700px)').matches,touch=N0.maxTouchPoints>0&&matchMedia('(pointer:coarse)').matches||/iPhone|iPad|Android/i.test(N0.userAgent)||N0.maxTouchPoints>1&&/Mac/.test(N0.platform||''),kept=f=>{try{return f(sessionStorage)}catch{return null}},hi=!(small||touch||(N0.deviceMemory||8)<=4||kept(s=>s.getItem('jr-light')));
  const cv=el.querySelector('canvas'),r=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'}),DOTS=hi?6e6:2.6e6;r.debug.checkShaderErrors=/[?&]check\b/.test(location.search);      // a very large window is drawn a little coarser: more dots than this no card keeps up with
  // the graphics card can take the picture away: a phone does that when it runs out of memory, or while the page lies in the background
  let lost=false;cv.addEventListener('webglcontextlost',()=>{if(lost)return;lost=true;r.setAnimationLoop(null);if(hi)kept(s=>s.setItem('jr-light','1'));const d=document.createElement('div'),b=document.createElement('button');d.setAttribute('role','alert');d.style.cssText='position:absolute;inset:0;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;background:#FBF3E4;color:#1E3329';d.textContent='The browser put the picture away to save memory.';b.className='pill';b.textContent='Open the house again';b.onclick=()=>location.reload();d.append(b);el.append(d);b.focus();dispatchEvent(new Event('jr-lost'))});
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.05,140);cam.layers.enable(1);      // layer 1: flames, running water, tapes, the frame around a chosen thing. They are drawn on top of the settled picture (photo.js)
  const house=await loadHouse(base,r,{skip,onProgress,split,reduced,frontYard,backYard,probe,photo:!!ask,hi}),H=house.raw,dome=house.sky,cells=makeCells(H);scene.add(house.group,dome,house.field);
  // indoors, what no window shows is not drawn
  const closed=()=>house.val('roof')>.999&&Object.values(H.FADE).every(u=>u.value>.999),outlook=makeOutlook(T,{root:H.root,V,M},()=>[house.field,...house.group.children.filter(c=>c!==H.root)],p=>p[0]>-7.03&&p[0]<.64&&p[1]>.02&&p[1]<8.23&&p[2]>.06&&p[2]<2.42&&closed());
  scene.onBeforeRender=(_,s,c)=>outlook.before(c,c===cam);scene.onAfterRender=()=>outlook.after();
  const S={dirty:4,frames:0,late:0},wake=(n=3)=>{S.dirty=Math.max(S.dirty,n)},{val,setLamp,setPart,setYard}=house,setTime=(t,s)=>{house.setTime(t,s);wake()},setRoof=v=>house.setRoof(v),fire=on=>house.setPart('fire',on?1:0);
  // ---- labels and tape lines
  const lay=el.querySelector('.labels'),svg=el.querySelector('.wires'),pool=[],tapes=new T.Group();scene.add(tapes);let labels=[],tape=[];
  const TM=new T.MeshBasicMaterial({color:'#C66B47',depthTest:false,transparent:true,toneMapped:false}),cyl=new T.CylinderGeometry(1,1,1,8);
  function setLabels(a){labels=a.map(l=>({...l,p:V(l.at)}));sync()}
  function setTape(a){tapes.clear();tape=a.map(t=>{const p=V(t.a),q=V(t.b),d=q.clone().sub(p),L=d.length(),g=new T.Group();const bar=(c,u,len,w)=>{const m=new T.Mesh(cyl,TM);m.position.copy(c);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),u);m.scale.set(w,len,w);m.renderOrder=20;m.layers.set(1);g.add(m);return m};const u=d.clone().normalize(),mid=p.clone().add(q).multiplyScalar(.5);bar(mid,u,L,.012);const up=Math.abs(u.y)>.7?new T.Vector3(1,0,0):new T.Vector3(0,1,0);bar(p,up,.22,.012);bar(q,up,.22,.012);tapes.add(g);return{text:t.text,p:mid,tape:true}});sync()}
  function sync(){const all=[...labels,...tape];while(pool.length<all.length){const d=document.createElement('div');d.className='lab';const w=document.createElementNS('http://www.w3.org/2000/svg','path');svg.append(w);lay.append(d);pool.push({d,w})}pool.forEach((q,i)=>{const l=all[i];q.l=l;q.d.hidden=!l;q.w.style.display=l&&!l.tape?'':'none';if(l){q.d.className='lab'+(l.tape?' tape':'')+(l.big?' big':'');q.d.textContent=l.text;if(l.sub){const s=document.createElement('small');s.textContent=l.sub;q.d.append(s)}}});mark()}
  const tmp=new T.Vector3();function place(){const w=el.clientWidth,h=el.clientHeight,put=[];for(const q of pool){const l=q.l;if(!l)continue;tmp.copy(l.p).project(cam);const ok=tmp.z<1&&Math.abs(tmp.x)<1.05&&Math.abs(tmp.y)<1.05,x=(tmp.x+1)/2*w,y=(1-tmp.y)/2*h;q.d.style.opacity=ok?1:0;if(!ok){q.w.setAttribute('d','');continue}const bw=q.d.offsetWidth,bh=q.d.offsetHeight,up=l.tape?0:l.big?0:(l.up??58);let lx=clamp(x-bw/2,8,w-bw-8),ly=l.tape||l.big?y-bh/2:clamp(y-up-bh,8,h-bh-8);if(l.tape){for(let n=0;n<6;n++){const o=put.find(o=>lx<o[0]+o[2]+6&&o[0]<lx+bw+6&&ly<o[1]+o[3]+5&&o[1]<ly+bh+5);if(!o)break;ly=o[1]+(y>=o[4]?o[3]+6:-bh-6)}ly=clamp(ly,8,h-bh-8);put.push([lx,ly,bw,bh,y])}if(ly<164&&lx+bw>w-64)lx=Math.max(8,w-64-bw);      // never under the zoom buttons
    q.d.style.transform=`translate(${lx.toFixed(1)}px,${ly.toFixed(1)}px)`;if(!l.tape&&!l.big)q.w.setAttribute('d',`M${x.toFixed(1)} ${y.toFixed(1)}L${clamp(x,lx+10,lx+bw-10).toFixed(1)} ${(ly+bh).toFixed(1)}M${(x-3).toFixed(1)} ${y.toFixed(1)}a3 3 0 1 0 6 0a3 3 0 1 0 -6 0`);else q.w.setAttribute('d','')}}
  const labelAt=(cx,cy)=>{for(const q of pool){if(!q.l||q.d.hidden||q.d.style.opacity==='0')continue;const b=q.d.getBoundingClientRect();if(cx>=b.left-4&&cx<=b.right+4&&cy>=b.top-6&&cy<=b.bottom+6)return q.l}return null};
  // ---- selection box
  const box=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1,1,1)),new T.LineBasicMaterial({color:'#2A8C82',toneMapped:false,transparent:true,opacity:.95}));box.visible=false;box.renderOrder=19;box.layers.set(1);scene.add(box);
  const select=p=>{box.visible=!!p;if(p){const a=V(p.lo),b=V(p.hi);box.position.copy(a).add(b).multiplyScalar(.5);box.scale.set(Math.abs(a.x-b.x)+.03,Math.abs(a.y-b.y)+.03,Math.abs(a.z-b.z)+.03)}mark()};
  // ---- picking
  const ray=new T.Raycaster();function hit(cx,cy){const b=cv.getBoundingClientRect();ray.setFromCamera(new T.Vector2((cx-b.left)/b.width*2-1,1-(cy-b.top)/b.height*2),cam);
    let lamp=null,ld=1e9;for(const l of Object.values(H.lamps)){if(!l.g.visible)continue;l.g.getWorldPosition(tmp);if(/counter|pergola|reading|pendants|vanity|main_bedroom/.test(l.ch)){const bx=new T.Box3().setFromObject(l.g).expandByScalar(.10),h=ray.ray.intersectBox(bx,new T.Vector3());if(h){const d=h.distanceTo(cam.position);if(d<ld){ld=d;lamp=l}}}else{const d=ray.ray.distanceToPoint(tmp),z=tmp.distanceTo(cam.position);if(d<Math.max(.13,z*.018)&&z<ld){ld=z;lamp=l}}}
    const o=M(ray.ray.origin),d=M(ray.ray.direction);let h=cells.pick(o,d);for(let g=h,i=0;g&&i<5&&/^(glass|frosted|lampglass)/.test(g.mesh.name)&&!/shower/.test(g.node);i++){g=cells.pick(o,d,{from:g.t+.002});if(g)h=g}      // through a window you tap what is behind it
    if(lamp&&(!h||ld<h.t+.25))return{lamp,dist:ld};if(!h)return null;const p=h.p,n=h.node;let best=null,bv=1e9;for(const q of H.parts){const e=.03;if(p[0]<q.lo[0]-e||p[0]>q.hi[0]+e||p[1]<q.lo[1]-e||p[1]>q.hi[1]+e||p[2]<q.lo[2]-e||p[2]>q.hi[2]+e)continue;const v=(q.hi[0]-q.lo[0]+.02)*(q.hi[1]-q.lo[1]+.02)*(q.hi[2]-q.lo[2]+.02);if(v<bv){bv=v;best=q}}return{p,node:n,part:best,normal:h.n,dist:h.t}}
  // ---- the camera
  const C={mode:'orbit',t:[-3.2,4,0],az:-140,el:32,d:24,fov:40,p:[0,0,0],yaw:0,pitch:0,vel:{az:0,el:0}};let fly=null,N=null;
  const put=(p,l,f)=>{cam.position.copy(V(p));cam.up.set(0,1,0);cam.lookAt(V(l));if(Math.abs(cam.fov-f)>.01){cam.fov=f;cam.updateProjectionMatrix()}C.p=p;C.l=l;C.f=f};
  const orbPos=()=>{const a=C.az*Math.PI/180,e=C.el*Math.PI/180;return[C.t[0]+C.d*Math.cos(e)*Math.cos(a),C.t[1]+C.d*Math.cos(e)*Math.sin(a),C.t[2]+C.d*Math.sin(e)]};
  const walkLook=()=>{const a=C.yaw*Math.PI/180,e=C.pitch*Math.PI/180;return[C.w[0]+Math.cos(e)*Math.cos(a),C.w[1]+Math.cos(e)*Math.sin(a),C.w[2]+Math.sin(e)]};
  const fit=f=>{const a=el.clientWidth/Math.max(1,el.clientHeight);return a>=1.25?f:Math.min(88,2*Math.atan(Math.tan(f*Math.PI/360)*Math.min(1.75,Math.sqrt(1.25/a)*1.12))*180/Math.PI)};
  // fly along points: [{p,l,f}], then keep drifting a little if asked
  function flyTo(sh,sec=2.2,then){C.seat='';if(N){N=null;photo?.focusOn(0);onNear(false)}const from={p:C.p,l:C.l,f:C.f},pts=[from,...(sh.via||[]).map(v=>({p:v.p||v,l:v.l,f:v.f})),{p:sh.p,l:sh.l,f:sh.raw?sh.f:fit(sh.f||40)}];for(let i=1;i<pts.length-1;i++){pts[i].f=pts[i].f?fit(pts[i].f):lerp(from.f,pts.at(-1).f,i/(pts.length-1));pts[i].l??=pts[i+1].l||pts.at(-1).l}
    const cp=new T.CatmullRomCurve3(pts.map(q=>V(q.p)),false,'centripetal'),cl=new T.CatmullRomCurve3(pts.map(q=>V(q.l)),false,'centripetal');fly={cp,cl,pts,t:0,d:reduced?.01:sec,drift:sh.drift||null,dt:0,then,seg:pts.length-1,end:pts.at(-1)};C.mode='fly';wake()}
  function step(dt){if(!fly){if(C.mode==='near'&&N)nearStep(dt);else if(C.mode==='orbit'){if(Math.abs(C.vel.az)+Math.abs(C.vel.el)>.02){C.az+=C.vel.az*dt*60;C.el=clamp(C.el+C.vel.el*dt*60,C.t[2]>1.2?-10:3,89.5);C.vel.az*=Math.pow(.90,dt*60);C.vel.el*=Math.pow(.90,dt*60);wake()}put(orbPos(),C.t,fit(C.fov))}else if(C.mode==='walk')put(C.w,walkLook(),fit(C.wf||66));return}
    fly.t+=dt;const k=clamp(fly.t/fly.d,0,1);if(k<1){const e=ease(k),p=M(fly.cp.getPoint(e)),l=M(fly.cl.getPoint(e));const i=Math.min(fly.seg-1,Math.floor(e*fly.seg)),q=e*fly.seg-i;put(p,l,lerp(fly.pts[i].f,fly.pts[i+1].f,q));wake()}
    else{const e=fly.end;if(fly.then){const f=fly.then;fly.then=null;put(e.p,e.l,e.f);f()}if(fly&&fly.drift&&!reduced){fly.dt+=dt;const s=1-Math.exp(-fly.dt/2.5),q=Math.min(fly.dt,14)*s;const d=fly.drift;let p=e.p.slice(),l=e.l.slice();if(d.az){const a=d.az*q*Math.PI/180,dx=p[0]-l[0],dy=p[1]-l[1];p=[l[0]+dx*Math.cos(a)-dy*Math.sin(a),l[1]+dx*Math.sin(a)+dy*Math.cos(a),p[2]]}if(d.p)p=p.map((v,i)=>v+d.p[i]*q);if(d.l)l=l.map((v,i)=>v+d.l[i]*q);put(p,l,e.f);if(fly.dt<14)wake()}else if(fly)put(e.p,e.l,e.f)}}
  // a soft fade instead of a flight, for jumps that would go through walls
  let cutT=0;const show=()=>{clearTimeout(cutT);cutT=0;cv.style.opacity=''};
  function cut(sh,then){clearTimeout(cutT);cv.style.opacity=0;lay.style.opacity=0;cutT=setTimeout(()=>{flyTo(sh,.01,()=>{cutT=0;cv.style.opacity='';lay.style.opacity='';then&&then()})},260)}
  // leave a flight and take the view from there
  function toOrbit(t,keep=true){if(keep){const p=C.p;const c=t||[C.l[0],C.l[1],C.l[2]];const dx=p[0]-c[0],dy=p[1]-c[1],dz=p[2]-c[2];C.d=Math.max(1.2,Math.hypot(dx,dy,dz));C.az=Math.atan2(dy,dx)*180/Math.PI;C.el=Math.asin(clamp(dz/C.d,-1,1))*180/Math.PI;C.t=c;C.fov=40}fly=null;C.mode='orbit';C.vel={az:0,el:0};wake()}
  const orbitShot=o=>{const s={...C};Object.assign(C,o);const p=orbPos(),t=C.t.slice();Object.assign(C,{t:s.t,az:s.az,el:s.el,d:s.d});return{p,l:t,f:o.fov||40}};
  const orbitTo=(o,sec=2,via)=>flyTo({...orbitShot(o),via},sec,()=>{Object.assign(C,o);C.fov=o.fov||40;fly=null;C.mode='orbit'});
  const standAt=(p,l,sec=2,via)=>{C.seat='';const yaw=Math.atan2(l[1]-p[1],l[0]-p[0])*180/Math.PI,pitch=Math.atan2(l[2]-p[2],Math.hypot(l[0]-p[0],l[1]-p[1]))*180/Math.PI;flyTo({p,l,f:66,via},sec,()=>{C.w=p.slice();C.yaw=yaw;C.pitch=pitch;fly=null;C.mode='walk'})};
  // ---- coming close. The point under the finger stays under the finger while the camera moves towards it, from wherever it is down to a hand's width. Then a drag turns around that point. Going back out ends exactly where you came from
  const RAD=Math.PI/180,mix2=(a,b,t)=>a+(b-a)*t,wrap=a=>((a+540)%360+360)%360-180,NEAREST=.115;
  const rayAt=(cx,cy)=>{const b=cv.getBoundingClientRect(),x=(cx-b.left)/b.width*2-1,y=1-(cy-b.top)/b.height*2;ray.setFromCamera(new T.Vector2(x,y),cam);return{o:M(ray.ray.origin),d:M(ray.ray.direction),x,y}};
  // what lies under a point of the picture: the house itself, or else the ground around it
  const under=(o,d)=>{const h=cells.pick(o,d);if(h)return h;const z=-1.25,t=(z-o[2])/d[2];if(d[2]<-1e-3&&t>0){const p=[o[0]+d[0]*t,o[1]+d[1]*t,z];if(p[0]>-23&&p[0]<9&&p[1]>-8&&p[1]<13)return{t,p,n:[0,0,1]}}return null};
  const rel=(x,p)=>{const q=[p[0]-x[0],p[1]-x[1],p[2]-x[2]],d=Math.hypot(...q)||1e-6;return{az:Math.atan2(q[1],q[0])/RAD,el:Math.asin(clamp(q[2]/d,-1,1))/RAD,d}};
  const at=(x,az,el,d)=>[x[0]+d*Math.cos(el*RAD)*Math.cos(az*RAD),x[1]+d*Math.cos(el*RAD)*Math.sin(az*RAD),x[2]+d*Math.sin(el*RAD)];
  // which way to look so that point x lands at (sx, sy) of the picture
  const aimAt=(p,x,sx,sy,f)=>{const t=Math.tan(f*RAD/2),l=Math.hypot(sx*cam.aspect*t,sy*t,1),a=sx*cam.aspect*t/l,b=sy*t/l,w=1/l,q=rel(p,x),R=Math.hypot(b,w),th=Math.asin(clamp(Math.sin(q.el*RAD)/R,-1,1))-Math.atan2(b,w),h=w*Math.cos(th)-b*Math.sin(th),ps=q.az*RAD+Math.atan2(a,h);return{p,l:[p[0]+Math.cos(th)*Math.cos(ps),p[1]+Math.cos(th)*Math.sin(ps),p[2]+Math.sin(th)],z:q.d*w}};
  const snap=()=>({mode:C.mode,t:C.t.slice(),az:C.az,el:C.el,d:C.d,fov:C.fov,w:C.w&&C.w.slice(),yaw:C.yaw,pitch:C.pitch,wf:C.wf,seat:C.seat,from:C.from,p:C.p.slice(),l:C.l.slice(),f:C.f});
  // o: {x point, sx, sy where it is in the picture, home where to go back to, f1 lens up close, dl from what distance on}
  const enter=o=>{const h=o.home,c=rel(o.x,C.p),e=rel(o.x,h.p);cells.fresh();N={x:o.x.slice(),az:c.az,el:c.el,d:c.d,td:c.d,h,a0:e.az,e0:e.el,D:Math.max(e.d,.16),f0:h.f,f1:o.f1??Math.min(h.f,fit(36)),dl:o.dl??.42,sx:o.sx||0,sy:o.sy||0,out:false,min:o.min??NEAREST};N.dl=Math.min(N.dl,N.D*.98);C.mode='near';C.vel={az:0,el:0};fly=null;wake()};
  const leave=()=>{const h=N.h;N=null;Object.assign(C,h,{vel:{az:0,el:0}});photo?.focusOn(0);wake();onNear(false)};
  const roomy=(p,q)=>{const r=[.045,.03,.015].find(r=>cells.free(p,r));return!r||cells.free(q,r)};
  function nearStep(dt){const n=N,k=1-Math.exp(-dt*11);
    if(Math.abs(C.vel.az)+Math.abs(C.vel.el)>.015){const da=C.vel.az*dt*60,de=C.vel.el*dt*60,low=inHouse(n.x)||n.x[2]>.2?-82:2,ne=clamp(n.el+de,Math.min(low,n.el),86);let ok=false;for(const[a,e]of[[n.az+da,ne],[n.az+da,n.el],[n.az,ne]]){if(a===n.az&&e===n.el)continue;if(roomy(at(n.x,n.az,n.el,n.d),at(n.x,a,e,n.d))){n.az=a;n.el=e;ok=true;break}}
      const f=ok?Math.pow(.88,dt*60):0;C.vel.az*=f;C.vel.el*=f;wake()}else C.vel={az:0,el:0};
    const a=Math.log(n.d),b=Math.log(n.td);if(Math.abs(b-a)>.0015){let c=a+(b-a)*k;if(Math.abs(b-c)<.0015)c=b;const d=Math.exp(c);
      if(d>n.d){const s=clamp((c-a)/Math.max(1e-4,Math.log(n.D)-a),0,1);n.az+=wrap(n.a0-n.az)*s;n.el+=(n.e0-n.el)*s;n.d=d}
      else{const q=at(n.x,n.az,n.el,d);if(d>.3||cells.free(q,.012)||!cells.free(at(n.x,n.az,n.el,n.d),.012))n.d=d;else n.td=n.d}wake()}
    if(n.out&&n.d>n.D*.996){leave();return step(0)}
    const w=n.D>n.dl*1.02?clamp(Math.log(n.d/n.dl)/Math.log(n.D/n.dl),0,1):1,s=w*w*(3-2*w),c=clamp(1-Math.log(n.D/n.d)/Math.log(4),0,1),f=mix2(n.f1,n.f0,s),q=aimAt(at(n.x,n.az,n.el,n.d),n.x,n.sx*c,n.sy*c,f);put(q.p,q.l,f);photo?.focusOn(q.z)}
  // closer (k below 1) or further away, around a place in the picture
  function zoomAt(cx,cy,k){if(fly){onGrab();if(fly)inHouse(C.p)&&val('roof')>.5?takeWalk():toOrbit()}
    if(C.mode!=='near'){if(k>=1){if(C.mode==='orbit')C.d=clamp(C.d*k,3,46);else C.wf=clamp((C.wf||66)*k,38,84);wake();return}
      if(C.mode==='walk'&&(C.wf||66)>66.5){C.wf=Math.max(66,C.wf*k);wake();return}const r=rayAt(cx,cy),h=under(r.o,r.d);if(!h){if(C.mode==='orbit')C.d=clamp(C.d*k,3,46);wake();return}
      enter({x:h.p,sx:r.x,sy:r.y,home:snap()});onNear(true)}
    if(!N)return;if(k<1){N.out=false;N.td=Math.max(N.min,Math.min(N.td*k,N.d*2))}else{N.td=Math.max(N.d,N.td)*k;if(N.td>=N.D*.985){N.td=N.D;N.out=true}}wake()}
  const zoom=k=>{const b=cv.getBoundingClientRect();zoomAt(b.left+b.width/2,b.top+b.height*.52,k)};
  // slide along the thing one looks at
  function slide(dx,dy){const n=N,s=2*n.d*Math.tan(C.f*RAD/2)/Math.max(1,el.clientHeight),e=cam.matrixWorld.elements,r=M({x:e[0],y:e[1],z:e[2]}),u=M({x:e[4],y:e[5],z:e[6]}),v=[0,1,2].map(i=>(-dx*r[i]+dy*u[i])*s),p=at(n.x,n.az,n.el,n.d),q=p.map((a,i)=>a+v[i]);if(!roomy(p,q))return;
    const x=n.x.map((a,i)=>a+v[i]),d=x.map((a,i)=>(a-q[i])/n.d),h=cells.pick(q,d);n.x=h&&Math.abs(h.t-n.d)<Math.max(.05,n.d*.35)?h.p:x;const c=rel(n.x,q),g=rel(n.x,n.h.p);n.az=c.az;n.el=c.el;n.td*=c.d/n.d;n.d=c.d;n.a0=g.az;n.e0=g.el;n.D=Math.max(g.d,n.d*1.02);wake()}
  // fly to a place close to a thing and stay there; `back` leads home again
  const aside=()=>C.mode==='near'?N.h:C.mode==='fly'?null:snap();let home=null;
  function closeUp(k,sec=1.5,then){const h=aside()||home;if(!h)return;home=h;const p=k.slice(0,3),l=k.slice(3,6),go=()=>{const d=l.map((a,i)=>a-p[i]),m=Math.hypot(...d),q=cells.pick(p,d.map(a=>a/m)),x=q&&q.t<m*1.3?q.p:l,D=rel(x,p).d;enter({x,home:h,f1:C.f,dl:D,min:Math.min(NEAREST,D*.5)});onNear(true);then&&then()},s={p,l,f:k[6]};N=null;
    if(cells.line(C.p,p)&&Math.hypot(...p.map((a,i)=>a-C.p[i]))<9)flyTo(s,sec,go);else cut(s,go)}
  function back(){if(C.mode!=='near')return;const n=N,p=at(n.x,n.az,n.el,n.d);C.vel={az:0,el:0};if(cells.line(p,n.h.p)||n.d>n.D*.8){n.out=true;n.td=n.D;wake();return}const h=n.h;N=null;photo?.focusOn(0);cut({p:h.p,l:h.l,f:h.f,raw:true},()=>{Object.assign(C,h);fly=null;onNear(false);wake()})}
  // sit down: the eye comes down to where a head would be. Turn, zoom and look around from there; stand() gets up again
  const toward=(p,l)=>[Math.atan2(l[1]-p[1],l[0]-p[0])/RAD,Math.atan2(l[2]-p[2],Math.hypot(l[0]-p[0],l[1]-p[1]))/RAD];
  function sit(s,then){const from=C.seat?C.from:aside()||snap(),go=()=>{const[y,e]=toward(s.p,s.l);C.w=s.p.slice();C.yaw=y;C.pitch=e;C.wf=s.f||66;C.seat=s.n;C.from=from;fly=null;C.mode='walk';onNear(false);then&&then()},q={p:s.p,l:s.l,f:s.f||66},d=Math.hypot(...s.p.map((a,i)=>a-C.p[i]));if(d<4&&cells.line(C.p,s.p))flyTo(q,1+d*.35,go);else cut(q,go)}
  function stand(then){if(!C.seat)return;const m=house.map.near(C.w[0],C.w[1]),p=[m[0],m[1],house.map.floorAt(m[0])+1.55],a=C.yaw*RAD,e=C.pitch*RAD*.5,l=[p[0]+Math.cos(a)*Math.cos(e),p[1]+Math.sin(a)*Math.cos(e),p[2]+Math.sin(e)];C.seat='';standAt(p,l,1.1);then&&then()}
  // ---- the loop: draws only when something moves
  let last=0,fps=[],cb=[];function frame(ms){const dt=Math.min(.4,(ms-last)/1000||.016);last=ms;tick(dt)}
  // While something moves, one quick picture follows the other. As soon as all is still, the picture settles like a photograph (photo.js): many frames of the same view laid over each other, more of them at once on a fast machine
  const jit=H.near?.uDj.value,part=x=>x-Math.floor(x),tent=x=>x<.5?Math.sqrt(2*x)-1:1-Math.sqrt(2-2*x),photo=ask?makePhoto(r,{frames:hi?96:64,each:i=>jit?.set(i?tent(part(.5+i*.8191725134)):0,i?tent(part(.5+i*.6710436067)):0,i%64*5.588238,i?1:0),life:house.life}):null;let pace=1,slow=0,shown=0,idle=0,beat=0,odd=0,still=0;if(photo)photo.over=house.overlay;
  // The governor. While something moves, a frame has 24 ms. Every 16 frames it looks at how long they took on average (without the two longest, which are hiccups). If it was longer, the picture gets coarser step by step, then the leaves close by get fewer; with time to spare it all comes back.
  // A picture at rest always has all its dots. A browser that shows only 30 pictures a second to save power is no reason: if two steps down make nothing faster, it goes back up and leaves it at that
  const STEPS=[[1,1],[.84,1],[.7,1],[.6,.6],[.5,.35]],Q={at:0,now:1,t:[],skip:2,first:0,limit:.024,ok:0,wait:80,up:false};
  const mark=()=>{if(photo&&!slow&&S.dirty<=0){place();S.again=true}else wake()};      // names, tapes and the frame around a thing lie on top: a picture at rest stays settled under them
  const grade=k=>{if(Q.now===k)return;Q.now=k;size(false)},to=i=>{Q.at=i;Q.t=[];Q.skip=2;Q.ok=0;house.state.detail=STEPS[i][1]};
  function govern(dt){if(dt>.3){Q.t=[];return}if(Q.skip>0){Q.skip--;return}if(Q.t.push(dt)<16)return;const m=Q.t.sort((a,b)=>a-b).slice(0,14).reduce((a,b)=>a+b)/14;Q.t=[];
    if(m>Q.limit){Q.ok=0;if(Q.at===STEPS.length-1)return;if(!Q.at)Q.first=m;if(Q.at===2&&m>Q.first*.93){Q.limit=Q.first*1.25;return to(0)}if(Q.up)Q.wait=Math.min(1200,Q.wait*3);Q.up=false;to(Q.at+1)}
    else if(Q.at&&m<Q.limit*.8){if((Q.ok+=16)>=Q.wait){Q.up=true;to(Q.at-1)}}else Q.ok=0}
  const told=new Set();
  function tick(dt){for(const f of cb)try{f(dt)}catch(e){if(!told.has(e.message)){told.add(e.message);console.error(e)}}      // a fault in the sound or the tour must never stop the picture
    step(dt);const any=house.update(dt,cam),live=house.state.live;if(any&&!(photo&&!slow&&house.state.calm))wake();
    if(S.dirty>0||!photo||slow||!house.whole){house.state.hold=house.state.flow=false;idle=0;if(S.dirty>0){if(odd&&(house.whole||fly||P.size||C.mode==='walk'))govern(dt);odd=1;still=0;grade(STEPS[Q.at][0]);S.dirty--;photo?.reset();shown=0;draw()}else{odd=0;if(Q.now!==1&&(still+=dt)>.2){grade(1);draw()}}return}
    odd=0;if(Q.now!==1){if((still+=dt)<=.2)return;grade(1);draw();return}      // the size changes back only after a moment of rest: every change costs a new set of pictures on the graphics chip
    house.state.hold=true;if(!photo.n&&house.settle(cam)){if(live){draw()}return}if(!photo.done){if(photo.n){if(dt<.024)pace=Math.min(6,pace+.25);else if(dt>.036)pace=Math.max(1,pace-.5);if(dt>.35&&photo.n>2){if(++S.late>3)slow=1}else S.late=0}      // too slow a machine keeps the quick picture
      if(live&&photo.n<8)draw();for(let i=0;i<Math.floor(hi?pace:Math.min(pace,2))&&!photo.done;i++)photo.add(scene,cam)}
    else{const on=house.life&&!inHouse(C.p)&&(idle+=dt)<(hi?180:90),again=S.again;house.state.flow=!!on;S.again=false;if(on){house.life.go(dt);beat+=dt}      // clouds and trees go on for three minutes, thirty times a second (on phones half as long and 22 times), then the page rests
      if(!again&&(!live||!hi&&shown===1&&(S.half=!S.half))&&!(on&&beat>(hi?.028:.045)))return;beat=0}      // a phone draws flames and water 30 times a second, not 60
    if(photo.n>=8||photo.done){shown=Math.min(1,shown+dt*2.5);photo.show(scene,cam,shown);S.frames++}}
  // for pictures: settle at once, n frames
  const shoot=(n=48)=>{if(!photo)return draw();house.state.hold=true;house.update(0,cam);photo.reset();S.dirty=0;for(let i=0;i<n;i++)photo.add(scene,cam,n);photo.show(scene,cam,1)};
  function draw(){const p=C.p,ins=inHouse(p),op=1-val('roof'),k=ins||op>.5?1:0,m=house.state.tm,mi=house.look.exposureInside;S.ex=S.ex===undefined?k:S.ex+(k-S.ex)*.25;if(Math.abs(k-S.ex)>.01)wake(2);r.toneMappingExposure=lerp(m.out,ins?mi:lerp(m.out,m.in,.55),S.ex);dome.position.copy(cam.position);r.render(scene,cam);house.drawn?.();place();S.frames++}
  function size(all=true){const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;r.setPixelRatio(Math.min(devicePixelRatio||1,2,Math.sqrt(DOTS/(w*h)))*Q.now);r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();svg.setAttribute('viewBox',`0 0 ${w} ${h}`);if(all)wake()}
  const ro=new ResizeObserver(size);ro.observe(el);size();
  // ---- touch, mouse, wheel
  const P=new Map();let moved=0,pin=0,onTap=()=>{},onGrab=()=>{},onNear=()=>{},tapAt=[0,0,0];
  cv.addEventListener('pointerdown',e=>{if(cutT){show();lay.style.opacity=''}cv.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===1)moved=0;pin=0;C.vel={az:0,el:0}});
  cv.addEventListener('pointermove',e=>{const q=P.get(e.pointerId);if(!q)return;const dx=e.clientX-q[0],dy=e.clientY-q[1];q[0]=e.clientX;q[1]=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);if(moved<5)return;if(fly){onGrab();if(fly){inHouse(C.p)&&val('roof')>.5?takeWalk():toOrbit()}}
    if(P.size>=2){const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pin&&Math.abs(pin/d-1)>.0005)zoomAt((a[0]+b[0])/2,(a[1]+b[1])/2,pin/d);pin=d;if(C.mode==='orbit')pan(dx/2,dy/2);else if(C.mode==='near')slide(dx/2,dy/2);wake();return}
    if(C.mode==='orbit'){if(e.shiftKey||e.buttons===2||e.buttons===4)pan(dx,dy);else{C.vel.az=-dx*.28;C.vel.el=dy*.22}}else if(C.mode==='near'){if(e.shiftKey||e.buttons===2||e.buttons===4)slide(dx,dy);else{C.vel.az=-dx*.26;C.vel.el=dy*.22}}else if(C.mode==='walk'){C.yaw+=dx*.16;C.pitch=clamp(C.pitch+dy*.13,-70,65)}wake()});
  const takeWalk=()=>{const p=C.p,l=C.l;C.w=p.slice();C.yaw=Math.atan2(l[1]-p[1],l[0]-p[0])*180/Math.PI;C.pitch=Math.atan2(l[2]-p[2],Math.hypot(l[0]-p[0],l[1]-p[1]))*180/Math.PI;C.wf=66;fly=null;C.mode='walk'};
  const pan=(dx,dy)=>{const a=C.az*Math.PI/180,s=C.d*.0014;C.t=[clamp(C.t[0]+(-dx*-Math.sin(a)*-1+dy*-Math.cos(a))*s,-20,8),clamp(C.t[1]+(-dx*Math.cos(a)*-1*-1+dy*-Math.sin(a))*s,-6,13),C.t[2]]};
  const up=e=>{const had=P.delete(e.pointerId);pin=0;if(had&&moved<6&&P.size===0&&e.type==='pointerup'){const t=e.timeStamp,x=e.clientX,y=e.clientY;if(t-tapAt[0]<360&&Math.hypot(x-tapAt[1],y-tapAt[2])<26){tapAt[0]=0;const r=C.mode==='near'?N.d:0;zoomAt(x,y,.999);if(N)N.td=Math.max(N.min,Math.min(r?N.d*.42:Math.min(N.d*.42,.75),N.d));return}tapAt=[t,x,y];onTap(x,y)}};      // two taps: go there
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('contextmenu',e=>e.preventDefault());
  cv.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey||document.documentElement.classList.contains('app')))return;e.preventDefault();zoomAt(e.clientX,e.clientY,Math.exp(clamp(e.deltaY*(e.deltaMode?18:1),-160,160)*(e.ctrlKey?.008:.0018)))},{passive:false});
  // what is still on its way when the page opens (loadHouse, split). A picture settles once all of it is there
  const rest=tell=>house.rest(tell).then(()=>{cells.renew();cells.start();wake()});if(house.whole)cells.start();
  step(0);
  const api={T,V,M,H,house,S,C,cam,scene,r,el,cv,val,wake,setTime,setLamp,setPart,setRoof,setYard,fire,setLabels,labelAt,setTape,select,hit,flyTo,cut,zoom,zoomAt,closeUp,back,sit,stand,cells,outlook,snap,get near(){return C.mode==='near'?N:null},rest,get whole(){return house.whole},orbitTo,orbitShot,standAt,toOrbit,takeWalk,inHouse,map:house.map,tick,draw,size,photo,shoot,hi,Q,
    get flying(){return!!fly},stopFly(){fly=null},on(o){if(o.tap)onTap=o.tap;if(o.grab)onGrab=o.grab;if(o.near)onNear=o.near;if(o.tick)cb.push(o.tick)},run(){r.setAnimationLoop(frame)},settle(n=40,dt=.1){for(let i=0;i<n;i++)tick(dt);house.reflect();house.update(0,cam);draw()}};
  return api}
