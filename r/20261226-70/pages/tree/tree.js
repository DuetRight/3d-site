// The 3D tree of models. DATA (data.js) is the list; THREE is three.bundle.js.
// A node with .file is a small .glb that turns here; a node with .tour opens its narrated tour at window.TOURS + its name.
{
const $=i=>document.getElementById(i),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0);
const COLS=['#037887','#b9532f','#7d5a9e','#a8413f','#2f6fa8','#5b8f4e','#b07f1d'],colorOf=n=>COLS[n.g];
const calm=matchMedia('(prefers-reduced-motion: reduce)');
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

// ---------- data ----------
const all=[];
function walk(n,p,d,g){n.p=p;n.d=d;n.g=g;n.fruit=!!(n.file||n.tour);all.push(n);(n.k||[]).forEach((c,i)=>walk(c,n,d+1,d?g:i))}
walk(DATA,null,0,0);
const leavesOf=n=>n.k?n.k.flatMap(leavesOf):[n],bySlug=s=>all.find(n=>n.s===s);
const countText=n=>{const c=leavesOf(n).length;return c+(c===1?' model':' models')};
const tourLink=n=>window.TOUR_FILES?window.TOUR_FILES[n.tour]:window.TOURS+n.tour;

// ---------- scene ----------
const canvas=$('view'),R=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));R.toneMapping=THREE.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(36,1,.05,300),ctl=new THREE.OrbitControls(cam,canvas);
ctl.enableDamping=true;ctl.dampingFactor=.08;ctl.enablePan=false;ctl.maxPolarAngle=1.62;ctl.autoRotateSpeed=.5;
scene.environment=new THREE.PMREMGenerator(R).fromScene(new THREE.RoomEnvironment(),.04).texture;
const sun=new THREE.DirectionalLight(0xfff1d6,2.4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0008;sun.shadow.normalBias=.04;scene.add(sun,sun.target);
const lamp=new THREE.DirectionalLight(0xffffff,0);cam.add(lamp);lamp.position.set(.6,.8,1);scene.add(cam);lamp.target.position.set(0,0,-3);cam.add(lamp.target);
const hemi=new THREE.HemisphereLight(0xdff3f5,0x8a7350,.7);scene.add(hemi);
function theme(){const t=document.documentElement.dataset.theme,dark=t==='dark';
  sun.intensity=dark?1.7:2.5;hemi.intensity=dark?.45:.8;scene.environmentIntensity=dark?.4:.55;R.toneMappingExposure=dark?.95:1.05;wake()}

// ---------- layout: every parent is a clump on the crown, its leaves sit on the clump ----------
function layout(root,gap){
  const cl=[];(function f(n){if(n.k){if(n.d)cl.push(n);n.k.forEach(f)}})(root);
  const w=root.k.map(()=>0);
  cl.forEach(c=>{c.own=c.k.filter(x=>!x.k);c.r=Math.max(.35,gap*Math.sqrt(c.own.length/7.6));w[c.g]+=c.r+gap*.7});
  const tot=w.reduce((a,b)=>a+b),CR=Math.max(3.4,Math.sqrt(1.15*cl.reduce((s,c)=>s+(c.r+gap*.6)**2,0))),H=CR*1.02+1.6;
  let a0=.5;const seen=w.map(()=>0),num=w.map((_,g)=>cl.filter(c=>c.g===g).length);
  const sector=w.map(x=>{const s=x/tot*Math.PI*2,m=a0+s/2;a0+=s;return[m,s]});
  cl.forEach(c=>{const [m,s]=sector[c.g],i=seen[c.g]++,n=num[c.g];
    const az=m+(n>1?(((i*.618)%1)-.5)*s*.8:0),el=n>1?-.1+1.15*((i*.382+.2)%1):[.02,.55,.1,.5,1.0,.4,.12,.85,.3,1.05,-.1,.55][c.g%12];
    c.dir=V(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el));c.pos=c.dir.clone().multiplyScalar(CR)});
  const t=V();
  for(let k=0;k<500;k++){for(let i=0;i<cl.length;i++)for(let j=i+1;j<cl.length;j++){const A=cl[i],B=cl[j],need=A.r+B.r+gap*(A.g===B.g?.75:1.05);t.subVectors(A.pos,B.pos);const L=t.length()||.01;
      if(L<need){t.multiplyScalar((need-L)/L*.4);A.pos.add(t);B.pos.sub(t)}}
    cl.forEach(c=>{c.pos.lerp(t.copy(c.dir).multiplyScalar(CR),.006);const L=c.pos.length();c.pos.multiplyScalar((THREE.MathUtils.clamp(L,CR*.86,CR*1.16))/L);c.pos.y=Math.max(c.pos.y,-CR*.32)})}
  cl.forEach(c=>{c.pos.y+=H;c.out=c.pos.clone().sub(V(0,H-CR*.25,0)).normalize();
    const q=new THREE.Quaternion().setFromUnitVectors(UP,c.out);c.base=c.pos.clone().addScaledVector(c.out,-c.r*.55);
    c.own.forEach((l,i)=>{const n=c.own.length,y=n===1?1:1-(i+.5)/n*1.22,a=i*2.39996,s=Math.sqrt(Math.max(0,1-y*y));
      l.nor=V(Math.cos(a)*s,y,Math.sin(a)*s).applyQuaternion(q);l.pos=c.pos.clone().addScaledVector(l.nor,c.r);l.c=c})});
  return{cl,CR,H}}

// ---------- wood ----------
function tube(pts,r0,r1,sides,bump){
  const crv=new THREE.CatmullRomCurve3(pts,false,'centripetal'),N=Math.max(4,Math.ceil(crv.getLength()*(sides>5?5:2.5))),fr=crv.computeFrenetFrames(N),P=[],I=[],C=[];
  const p=V(),q=V();
  for(let i=0;i<=N;i++){const u=i/N;crv.getPointAt(u,p);const r=THREE.MathUtils.lerp(r0,r1,Math.pow(u,.8));
    for(let j=0;j<=sides;j++){const a=j/sides*Math.PI*2,k=1+(bump?bump*(Math.sin(a*5+i*.35)*.5+Math.sin(a*9-i*.6)*.3):0);
      q.copy(fr.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i],Math.sin(a)).multiplyScalar(r*k).add(p);P.push(q.x,q.y,q.z);
      const s=.78+.3*(k-1)/(bump||1)+.16*Math.sin(i*1.7+j*2.3);C.push(s,s*.98,s*.95)}
    if(i<N)for(let j=0;j<sides;j++){const a=i*(sides+1)+j,b=a+sides+1;I.push(a,b,a+1,b,b+1,a+1)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g}
const between=(a,b,lift,j=.12)=>{const m=a.clone().lerp(b,.5),L=a.distanceTo(b);m.y+=lift*L;m.x+=(rnd()-.5)*j*L;m.z+=(rnd()-.5)*j*L;return[a,m,b]};
const leafGeo=(()=>{const g=new THREE.PlaneGeometry(1,1,4,6),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=p.getY(i)+.5,x=p.getX(i),w=Math.sin(Math.PI*Math.pow(v,.72))*.62+.01;p.setXYZ(i,x*w,v,Math.abs(x)*w*.45-.28*v*v)}g.computeVertexNormals();return g})();
const atlas=new THREE.TextureLoader().load('small.webp',()=>wake());atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=4;
const photos=new THREE.TextureLoader().load('tours.webp',()=>wake());photos.colorSpace=THREE.SRGBColorSpace;photos.anisotropy=4;

function build(){
  const root=DATA,M=true,gap=2.05,{cl,CR,H}=layout(root,gap),grp=new THREE.Group(),groups=[];
  const top=V(.25,H*.98,-.1),spine=new THREE.CatmullRomCurve3([V(0,-.3,0),V(.18,H*.25,.1),V(-.12,H*.55,-.08),top]),total=leavesOf(root).length;
  const tr=CR*.105,bark=new THREE.MeshStandardMaterial({color:'#8a6246',roughness:.95,vertexColors:true});
  const wood=[tube(spine.points,tr,tr*.3,18,.16)];
  for(let i=0;i<8;i++){const a=i/8*6.283+.3,l=tr*(2.6+rnd()*1.6);wood.push(tube([V(0,tr*1.7,0).add(V(Math.cos(a)*tr*.35,0,Math.sin(a)*tr*.35)),V(Math.cos(a)*tr*1.15,tr*.42,Math.sin(a)*tr*1.15),V(Math.cos(a+.2)*l,-.12,Math.sin(a+.2)*l)],tr*.48,tr*.1,8,.1))}
  const trunk=new THREE.Mesh(THREE.mergeGeometries(wood),bark);trunk.castShadow=trunk.receiveShadow=true;bark.transparent=true;grp.add(trunk);
  const hill=new THREE.Mesh(new THREE.SphereGeometry(CR*1.5,64,24,0,6.284,0,.62),new THREE.MeshStandardMaterial({color:'#7fa06a',roughness:1}));
  hill.scale.set(1,.42,1);hill.position.y=-CR*1.5*.42+.02;hill.receiveShadow=true;grp.add(hill);
  const o=new THREE.Object3D(),lk=V();
  root.k.forEach((g,gi)=>{
    const cs=cl.filter(c=>c.g===gi),n=leavesOf(g).length,mean=cs.reduce((s,c)=>s.add(c.base),V()).divideScalar(cs.length);
    const u=THREE.MathUtils.clamp(.42+.5*(mean.y-H*.62)/CR,.4,.93),at=spine.getPointAt(u),fork=at.clone().lerp(mean,cs.length>1?.5:.55);fork.y+=CR*.03;
    const rad=k=>Math.max(M?.05:.028,tr*.62*Math.pow(k/total,.42)),geo=[tube(between(at,fork,.05),rad(n)*1.15,rad(n)*.85,10,.12)];
    cs.forEach(c=>{const from=c.p!==g&&c.p.base?c.p.base:fork,k=leavesOf(c).length;geo.push(tube(between(from,c.base,.05,.2),Math.min(rad(k),rad(n)*.85),rad(k)*.55,8,.08));
      c.own.forEach(l=>{geo.push(tube(between(c.base,l.pos.clone().addScaledVector(l.nor,M?-.35:-.08),.02,.2),rad(k)*(M?.5:.32),M?.03:.011,M?6:4,0))})});
    const wm=bark.clone();wm.transparent=true;const w=new THREE.Mesh(THREE.mergeGeometries(geo),wm);w.castShadow=w.receiveShadow=true;grp.add(w);
    const lm=new THREE.MeshStandardMaterial({roughness:.6,side:THREE.DoubleSide,transparent:true});
    const items=cs.flatMap(c=>c.own),spots=[];
    if(M)items.forEach(l=>{const k=6;for(let i=0;i<k;i++){const a=i/k*6.283+rnd();lk.set(Math.cos(a),0,Math.sin(a)).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP,l.nor));
        const b=l.pos.clone().addScaledVector(l.nor,-.38);spots.push([b,lk.clone().addScaledVector(l.nor,.25).normalize(),.95+rnd()*.25])}});
    const im=new THREE.InstancedMesh(leafGeo,lm,spots.length),col=new THREE.Color(),base=new THREE.Color('#6d9a5c');
    spots.forEach(([p,dir,s],i)=>{o.position.copy(p);o.quaternion.setFromUnitVectors(UP,dir);o.rotateY(rnd()*6.283);o.scale.setScalar(s);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,col.copy(base).offsetHSL((rnd()-.5)*.03,0,(rnd()-.5)*.1));});
    im.castShadow=true;im.frustumCulled=false;grp.add(im);
    const fr=[];
    if(M)items.forEach(l=>{const t=(l.tour?photos:atlas).clone();const Y=l.tour?6:2,X=l.tour?7:5;t.repeat.set(1/X,1/Y);t.offset.set((l.i%X)/X,1-(Math.floor(l.i/X)+1)/Y);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,alphaTest:.02,toneMapped:false}));
      s.scale.setScalar(l.tour?1.75:1.45);l.sprite=s;grp.add(s);fr.push(s)});
    // group bounds, for the camera and its label
    const b=new THREE.Box3();cs.forEach(c=>b.expandByPoint(c.pos.clone().addScalar(c.r)).expandByPoint(c.pos.clone().addScalar(-c.r)));
    g.ctr=b.getCenter(V());g.rad=cs.length===1?cs[0].r+gap*.8:Math.max(...cs.map(c=>c.pos.distanceTo(g.ctr)+c.r))+gap*.6;
    g.tip=cs.length===1?cs[0].pos.clone().addScaledVector(cs[0].out,cs[0].r*.6):cs.reduce((s,c)=>s.addScaledVector(c.pos,c.r),V()).divideScalar(cs.reduce((s,c)=>s+c.r,0));
    if(cs.length===1)g.tip.y+=cs[0].r*.5+(M?1:.3);
    groups.push({wm,lm,fr,im,base})});
  cl.forEach(c=>{if(c.d>1||!c.ctr){c.ctr=c.pos;c.rad=c.r+gap*.9;c.tip=c.pos.clone().addScaledVector(c.out,c.r*.9)}
    const sub=cl.filter(x=>x!==c&&c.d>1&&(function up(y){return y&&(y===c||up(y.p))})(x));
    if(sub.length){const b=new THREE.Box3();[c,...sub].forEach(x=>b.expandByPoint(x.pos.clone().addScalar(x.r)).expandByPoint(x.pos.clone().addScalar(-x.r)));c.ctr=b.getCenter(V());c.rad=Math.max(...[c,...sub].map(x=>x.pos.distanceTo(c.ctr)+x.r))+gap*.6}});
  leavesOf(root).forEach(l=>{l.ctr=l.pos;l.rad=M?1.05:1.5;l.tip=l.pos.clone();if(M)l.tip.y-=.86});
  const ext=new THREE.Box3();leavesOf(root).forEach(l=>ext.expandByPoint(l.pos));ext.expandByScalar(M?.9:.7);
  // branch names sit on the outer edge of the crown
  const mid=V(0,(ext.min.y+ext.max.y)/2,0);root.k.forEach(g=>{const L=leavesOf(g);let far=0;const dir=g.ctr.clone().sub(mid).normalize();L.forEach(l=>far=Math.max(far,l.pos.clone().sub(mid).dot(dir)));g.tip=mid.clone().addScaledVector(dir,far+(M?1.5:.7))});
  scene.add(grp);return{grp,groups,CR,H,root,ext,bark}}

let T,sel=null,shown=null,token=0;
const holder=new THREE.Group();scene.add(holder);

// ---------- camera ----------
let fly=null,needs=0;const wake=()=>{needs=performance.now()+400};
function goal(n){const asp=cam.aspect,half=THREE.MathUtils.degToRad(cam.fov/2),fit=Math.min(half,Math.atan(Math.tan(half)*asp));
  if(!n.d){const e=T.ext,top=e.max.y,bot=-T.CR*.2,wide=Math.max(e.max.x,-e.min.x,e.max.z,-e.min.z),c=V(0,(top+bot)/2,0),d=Math.max((top-bot)/2/Math.tan(half)*1.04+wide*.3,wide*1.04/Math.tan(half)/asp+wide*.42);return{c,p:c.clone().add(V(.55,.13,.83).normalize().multiplyScalar(d)),d}}
  const c=n.ctr,dir=c.clone().sub(V(0,T.H-T.CR*.2,0)).normalize();if(n.nor)dir.add(n.nor);dir.y=THREE.MathUtils.clamp(dir.y,-.05,.55);if(Math.hypot(dir.x,dir.z)<.2)dir.z+=.6;
  const d=n.rad/Math.sin(fit)*(n.file?1.02:1.0);return{c,p:c.clone().add(dir.normalize().multiplyScalar(d)),d}}
function frame(n,now){const g=goal(n);ctl.minDistance=g.d*.35;ctl.maxDistance=goal(T.root).d*1.5;
  if(now||calm.matches){cam.position.copy(g.p);ctl.target.copy(g.c);fly=null}else fly={t:performance.now(),a:cam.position.clone(),b:g.p,c:ctl.target.clone(),e:g.c};wake()}

// ---------- the real model, placed at the tip of its branch ----------
const loader=new THREE.GLTFLoader(),cache=new Map();
async function bytes(f){if(window.MODEL_FILES){const s=atob(window.MODEL_FILES[f]),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer}
  const r=await fetch('models/'+f);if(!r.ok)throw Error(r.status);const rd=r.body.getReader(),parts=[];let got=0;
  for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;$('load').textContent='Opening the 3D model, '+(got/1e6).toFixed(1)+' MB'}
  return new Blob(parts).arrayBuffer()}
function drop(){holder.traverse(o=>{if(o.geometry){o.geometry.dispose();[].concat(o.material).forEach(m=>m.dispose())}});holder.clear();if(shown)shown.sprite.visible=true;shown=null}
async function showModel(n){const my=++token;drop();if(!n?.file){$('load').textContent='';return}
  $('load').textContent='Opening the 3D model…';
  try{const g=(await loader.parseAsync(await bytes(n.file),'')).scene;if(my!==token)return;
    g.traverse(o=>{const m=o.material;if(m){if(m.transmission){m.transmission=0;m.transparent=true;m.opacity=.35;m.depthWrite=false}o.renderOrder=m.transparent?3:2}});
    const b=new THREE.Box3().setFromObject(g),c=b.getCenter(V()),s=1.62/b.getSize(V()).length();
    g.position.copy(c).multiplyScalar(-1);const w=new THREE.Group();w.add(g);w.scale.setScalar(s*1.12);holder.add(w);holder.position.copy(n.pos);
    const a=goal(n).p.sub(n.pos);holder.rotation.y=Math.atan2(a.x,a.z)-.3;
    shown=n;n.sprite.visible=false;$('load').textContent='';wake()}
  catch(e){if(my===token){$('load').textContent='This 3D model did not open. Choose it again to retry.';wake()}}}

// ---------- selection ----------
function select(n,o={}){
  if(!T){T=build();const L=T.CR*2.3;sun.position.set(L*.6,T.H+L*.8,L*.75);sun.target.position.set(0,T.H*.6,0);const s=sun.shadow.camera;s.left=s.bottom=-L*.8;s.right=s.top=L*.8;s.near=.1;s.far=L*3;s.updateProjectionMatrix();R.shadowMap.needsUpdate=true;o.now=true}
  try{history.replaceState(history.state,'',n.s?'#'+n.s:location.pathname+location.search)}catch{}
  sel=n;ctl.autoRotate=!n.d&&!calm.matches&&!o.still;lamp.intensity=n.file?1.6:0;
  T.groups.forEach((G,i)=>{const on=!n.d||n.g===i,q=n.fruit?(on?.22:.07):on?1:.13;G.wm.opacity=G.lm.opacity=q;G.wm.depthWrite=G.lm.depthWrite=q===1;G.fr.forEach(s=>s.material.opacity=n.fruit?0:on?1:.16)});if(n.tour)n.sprite.material.opacity=1;T.bark.opacity=n.fruit?.12:n.d?.5:1;T.bark.depthWrite=!n.fruit;
  $('out').hidden=!n.d;$('stage').classList.toggle('model',n.fruit);showModel(n);labels();panel();frame(n,o.now)}

// ---------- labels ----------
let tags=[];
function labels(){const box=$('labels');box.textContent='';let list=[];const n=sel;
  if(n.k)list=n.k;
  tags=list.map(c=>{const b=document.createElement('button');b.tabIndex=-1;b.className=c.d===1?'big':'';if(c.k){const i=document.createElement('i');i.style.background=colorOf(c);b.append(i)}b.append(c.t.replace(/^Hallmark (\d+), /,'$1. '));b.onclick=()=>select(c);box.append(b);return{n:c,b}});
  tags.forEach(t=>{t.w=t.b.offsetWidth;t.h=t.b.offsetHeight})}
const pr=V();
function place(){const W=canvas.clientWidth,H=canvas.clientHeight,used=[];
  tags.forEach(t=>{pr.copy(t.n.tip||t.n.ctr).project(cam);t.x=(pr.x+1)/2*W-t.w/2;t.y=(1-pr.y)/2*H-(t.n.fruit?0:t.h+(t.n.k?0:10));t.z=pr.z;t.in=pr.z<1&&t.x+t.w/2>0&&t.x+t.w/2<W&&t.y>-t.h&&t.y<H;t.x=Math.max(6,Math.min(W-t.w-6,t.x));t.y=Math.max(6,t.y)});
  [...tags].sort((a,b)=>a.z-b.z).forEach(t=>{let ok=t.in;
    if(ok&&t.n.d===1&&t.n.k){const y0=t.y;for(let s=1;s<16&&(t.y<6||used.some(u=>hit(u,t)));s++)t.y=y0+t.h*.6*Math.ceil(s/2)*(s%2?1:-1)}
    if(ok&&used.some(u=>hit(u,t)))ok=false;t.b.style.visibility=ok?'visible':'hidden';if(ok){used.push({x:t.x,y:t.y,w:t.w,h:t.h});t.b.style.transform=`translate(${t.x}px,${t.y}px)`}})}
const hit=(a,b)=>a.x<b.x+b.w+4&&b.x<a.x+a.w+4&&a.y<b.y+b.h+3&&b.y<a.y+a.h+3;

// ---------- picking: nearest fruit or leaf to the pointer ----------
function pick(e){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let best=null,bs=1e9;const k=r.height/2/Math.tan(THREE.MathUtils.degToRad(cam.fov/2));
  leavesOf(T.root).forEach(l=>{if(sel.d&&l.g!==sel.g)return;pr.copy(l.pos);const D=pr.distanceTo(cam.position);pr.project(cam);if(pr.z>1)return;const d=Math.hypot((pr.x+1)/2*r.width-x,(1-pr.y)/2*r.height-y),R0=Math.max(e.pointerType==='touch'?22:12,k*(l.fruit?.8:.3)/D);
    if(d<R0){const s=D+d/R0*(l.fruit?.2:.6);if(s<bs){bs=s;best=l}}});
  if(!best||best===sel)return null;if(best.fruit)return best;
  for(let c=best;c;c=c.p)if(c.p===sel||c.p===sel.p&&!sel.k)return c;return best}
let dn=null;canvas.addEventListener('pointerdown',e=>{dn=[e.clientX,e.clientY];ctl.autoRotate=false;fly=null;wake()});
canvas.addEventListener('pointerup',e=>{if(dn&&Math.hypot(e.clientX-dn[0],e.clientY-dn[1])<6){const n=pick(e);if(n)select(n)}dn=null});
canvas.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='touch')return;const n=pick(e);canvas.classList.toggle('hit',!!n);canvas.title=n?n.t:''});
canvas.addEventListener('wheel',()=>{ctl.autoRotate=false;fly=null;wake()},{passive:true});ctl.addEventListener('change',wake);
const zoom=f=>{ctl.autoRotate=false;fly={t:performance.now(),a:cam.position.clone(),b:ctl.target.clone().add(cam.position.clone().sub(ctl.target).multiplyScalar(f)),c:ctl.target.clone(),e:ctl.target.clone()};wake()};
$('plus').onclick=()=>zoom(.75);$('minus').onclick=()=>zoom(1.33);$('out').onclick=()=>select(T.root,{still:1});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sel?.p){e.preventDefault();$('find').value='';select(sel.p,{still:1})}});

// ---------- side panel ----------
const E=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k.filter(Boolean));return e};
const go=n=>()=>{$('find').value='';select(n)};
const pic=m=>{const X=m.tour?7:5,Y=m.tour?6:2,s=E('span',{className:m.tour?'pic new':'pic'});s.style.backgroundPosition=`${(m.i%X)/(X-1)*100}% ${Math.floor(m.i/X)/(Y-1)*100}%`;return s};
const dot=n=>{const s=E('span',{className:'dot'});s.style.background=colorOf(n);return s};
const row=(n,side)=>E('li',{},E('button',{className:'go',onclick:go(n)},n.fruit?pic(n):dot(n),E('span',{},n.t),side&&E('small',{},side)));
const CREDITS='Pictures come from the tours, where every source is listed. Scanned cells: Janelia Research Campus, CC BY 4.0. Grey parrot: Charles Patrick Ewing, CC BY 2.0. Rabbit: Renee Grayson, CC BY 2.0, and Charles Rosemond, U.S. Army. Horse hoof: U.S. Bureau of Land Management. The animals in these photos were opened and lit on the computer. Dog skeleton: dm_control by DeepMind, Apache License 2.0.';
const NOTE='For learning, not medical advice. Not reviewed by a veterinarian.';
function panel(){const P=$('panel'),n=sel;P.textContent='';P.scrollTop=0;const add=(...k)=>P.append(...k.filter(Boolean));
  if(n.p){const c=E('div',{className:'crumb'}),up=[];for(let x=n.p;x;x=x.p)up.unshift(x);up.forEach((x,i)=>c.append(i?'/':'',E('button',{textContent:x.d?x.t:'Whole tree',onclick:go(x)})));add(c)}
  add(E('h2',{textContent:n.d?n.t:'Every model, on one tree'}));
  if(n.k){add(E('p',{textContent:n.d?countText(n)+(n.k[0].tour?', each with a narrated tour.':'. Click one, then drag to turn it.'):'40 narrated tours in gold rings, and 9 small models to turn. Click a branch to go closer, then click a picture.'}));
    add(E('ul',{className:'list'},...n.k.map(c=>row(c,c.k?String(leavesOf(c).length):''))));add(E('p',{className:'note',textContent:NOTE}),!n.d&&E('p',{className:'small',textContent:CREDITS}))}
  else{if(n.what)add(E('p',{textContent:n.what}));
    if(n.tour)add(E('a',{href:tourLink(n),target:'_blank',rel:'noopener',className:'act',textContent:'Open the narrated tour'}),E('p',{className:'small',textContent:'It opens in a new tab, with sound. You can also explore it by hand.'}));
    else add(E('p',{textContent:'Drag to turn it, scroll or pinch to zoom.'}));
    const L=leavesOf(DATA),i=L.indexOf(n);add(E('div',{className:'pager'},E('button',{textContent:'Previous',onclick:go(L[(i+L.length-1)%L.length])}),E('button',{textContent:'Next',onclick:go(L[(i+1)%L.length])})),E('p',{className:'note',textContent:NOTE}))}}
function search(){const q=$('find').value.toLowerCase().split(/\s+/).filter(Boolean);if(!q.length)return panel();
  const m=all.filter(n=>n.d&&q.every(w=>[n.t,n.what||'',n.p.t||''].join(' ').toLowerCase().includes(w))),P=$('panel');P.textContent='';
  P.append(E('h2',{textContent:m.length?m.length+(m.length===1?' match':' matches'):'No match'}));
  P.append(m.length?E('ul',{className:'list'},...m.map(n=>row(n))):E('p',{textContent:'Try a shorter word.'}))}
$('find').oninput=search;

// ---------- loop ----------
let sw=0,sh=0;
function size(){const w=$('stage').clientWidth,h=$('stage').clientHeight;if(!w||!h||w===sw&&h===sh)return;sw=w;sh=h;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(sel)frame(sel,true)}
const stageSize=new ResizeObserver(size);stageSize.observe($('stage'));
function step(t){if(fly){const u=Math.min(1,(t-fly.t)/950),k=u<.5?4*u**3:1-((-2*u+2)**3)/2;cam.position.lerpVectors(fly.a,fly.b,k);ctl.target.lerpVectors(fly.c,fly.e,k);
    const a=fly.a.distanceTo(fly.c),b=fly.b.distanceTo(fly.e),D=cam.position.clone().sub(ctl.target);cam.position.copy(ctl.target).add(D.setLength(THREE.MathUtils.lerp(a,b,k)));if(u===1)fly=null;wake()}
  if(ctl.autoRotate)wake();if(t<needs){ctl.update();cam.updateMatrixWorld();all.forEach(l=>{if(l.sprite)l.sprite.position.copy(cam.position).sub(l.pos).setLength(.6).add(l.pos)});R.render(scene,cam);place()}}
const fromHash=()=>bySlug(decodeURIComponent(location.hash.slice(1)))||DATA;
const start=d=>{size();theme();select(d?.s&&bySlug(d.s)||fromHash(),{now:true});R.setAnimationLoop(step)};
addEventListener('hashchange',()=>{const n=fromHash();if(n!==sel){$('find').value='';select(n)}});
new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
document.fonts?.ready.then(()=>{if(sel){labels();wake()}});
window.TREE={select,bySlug,all,get sel(){return sel},get shown(){return shown}};
const hot=window.claude?.hot;hot?.snapshot?.(()=>({s:sel?.s}));hot?.ready?hot.ready(start):start(hot?.data);
}
