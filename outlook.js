// The view out. From indoors the gardens and the trees can only be seen through a window or an outer door, yet they are most of what is drawn, once for the room and once more for every mirror.
// So before each picture everything outside is left out that does not lie behind an opening in view: an opening counts when there is an open line to it past the inner walls (doors count as open).
// Outdoors, with the roof off, or in the thickness of a wall nothing is left out.
//   const o = makeOutlook(T, {root, V, M}, () => [gardens, trees], indoors);   scene.onBeforeRender = (r,s,c) => o.before(c, c === cam); scene.onAfterRender = () => o.after();
// indoors(p): is the visitor's eye p (model metres) in a closed room? A mirror's camera carries the plane of its mirror in userData: {n, at}, and near when it needs nothing from outside
// The openings are read from the panes themselves, so a moved window needs nothing here. The inner walls that are closed from floor to ceiling: [along x or y, where, from, to], ends at a door 3 cm short
const WALLS=[[0,5.08,-7.3,-4.31],[0,5.08,-3.51,-2.88],[0,5.465,-3.25,-2.46],[0,7.007,-3.25,-2.46],[0,5.79,-1.67,.8],[0,3.755,-1.67,.8],[1,-3.25,5.08,7.1],[1,-2.5,7.0,8.5],[1,-1.67,3.755,4.5],[1,-1.67,5.29,5.79]];
export function makeOutlook(T,{root,V,M},outside,indoors){
  const v=new T.Vector3(),box=[],hid=[],far=[],m4=new T.Matrix4(),cut=new T.Matrix4(),view=new T.Frustum(),pool=[],K=new T.Vector4(),part=new T.Box3(),big=new T.Box3();let on=false;const api={on:true,left:0,openings:box,walls:WALLS};
  const bounds=(a,b)=>[0,1,2].map(i=>Math.min(a[i],b[i])).concat([0,1,2].map(i=>Math.max(a[i],b[i]))),of=o=>{const b=big.setFromObject(o);return bounds(M(b.min),M(b.max))};
  root.updateWorldMatrix(true,true);
  root.traverse(o=>{if(!o.isMesh)return;let p=o,out='';while(p&&p!==root&&!out){if(/^(wall_|deck_door$|front_door$)/.test(p.name))out=p.name;p=p.parent}
    if(!out){const b=of(o);if(!o.children.length&&(b[0]>.95||b[3]<-7.35||b[1]>8.55||b[4]<-.35))far.push(o);return}      // deck, porch, paths: parts of the house that lie outside
    if(!/^(glass|frosted)$/.test(o.name))return;const at=o.geometry.attributes.position,ix=o.geometry.index;let bs=[];
    for(let i=0;i<ix.count;i+=3){const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let k=0;k<3;k++){const q=M(v.fromBufferAttribute(at,ix.getX(i+k)).applyMatrix4(o.matrixWorld));for(let a=0;a<3;a++){b[a]=Math.min(b[a],q[a]);b[a+3]=Math.max(b[a+3],q[a])}}bs.push(b)}
    for(let n=0;n!==bs.length;){n=bs.length;const r=[];for(const b of bs){const h=r.find(c=>[0,1,2].every(a=>b[a]<=c[a+3]+.3&&c[a]<=b[a+3]+.3));if(h)for(let a=0;a<3;a++){h[a]=Math.min(h[a],b[a]);h[a+3]=Math.max(h[a+3],b[a+3])}else r.push(b)}bs=r}box.push(...bs)});
  for(const n of['front_door','deck_door']){const g=root.getObjectByName(n);if(g)box.push(of(g))}      // the whole leaf: it may stand open
  // an open line in the plan, from a to b?
  const free=(ax,ay,bx,by)=>{for(const[k,c,lo,hi]of WALLS){const a=k?ax:ay,b=k?bx:by;if((a-c)*(b-c)>=0)continue;const t=(c-a)/(b-a),u=k?ay+(by-ay)*t:ax+(bx-ax)*t;if(u>lo&&u<hi)return false}return true};
  // the part of opening b that has an open line to the eye e, every 3 cm. For a mirror the line starts where it leaves the glass
  const seen=(b,e,n,at)=>{const k=b[3]-b[0]>b[4]-b[1]?0:1,c=(b[1-k]+b[4-k])/2,lo=b[k]-.1,hi=b[k+3]+.1,N=Math.ceil((hi-lo)/.03);let u0=1e9,u1=-1e9;for(let i=0;i<=N;i++){const u=lo+(hi-lo)*i/N,x=k?c:u,y=k?u:c;let ax=e[0],ay=e[1];if(n&&Math.abs(n[2])<.3){const d=n[0]*(x-ax)+n[1]*(y-ay),t=(n[0]*(at[0]-ax)+n[1]*(at[1]-ay))/(d||1e-9);if(t<=0||t>=1)continue;ax+=(x-ax)*t;ay+=(y-ay)*t}if(free(ax,ay,x,y)){u0=Math.min(u0,u);u1=Math.max(u1,u)}}
    if(u1<u0)return null;const a=b.slice(0,3).map(x=>x-.15),d=b.slice(3).map(x=>x+.15);a[k]=Math.max(a[k],u0-.05);d[k]=Math.min(d[k],u1+.05);return part.setFromPoints([V(a),V(d)])};
  // the part of the picture behind that opening, as a frustum of its own
  const through=(b,f)=>{let x0=1,x1=-1,y0=1,y1=-1,near=false;for(const x of[b.min.x,b.max.x])for(const y of[b.min.y,b.max.y])for(const z of[b.min.z,b.max.z]){const p=K.set(x,y,z,1).applyMatrix4(m4);if(p.w<.02)near=true;x0=Math.min(x0,p.x/p.w);x1=Math.max(x1,p.x/p.w);y0=Math.min(y0,p.y/p.w);y1=Math.max(y1,p.y/p.w)}
    if(near)return f.copy(view);x0=Math.max(-1,x0);x1=Math.min(1,x1);y0=Math.max(-1,y0);y1=Math.min(1,y1);if(x1-x0<1e-5||y1-y0<1e-5)return null;
    const sx=2/(x1-x0),sy=2/(y1-y0),q=m4.elements,e=cut.elements;for(let j=0;j<16;j+=4){e[j]=(q[j]-(x1+x0)/2*q[j+3])*sx;e[j+1]=(q[j+1]-(y1+y0)/2*q[j+3])*sy;e[j+2]=q[j+2];e[j+3]=q[j+3]}return f.setFromProjectionMatrix(cut)};
  const back=()=>{for(const o of hid)o.visible=true;hid.length=0};
  api.before=(c,own)=>{back();if(!c.isPerspectiveCamera)return;const e=M(v.setFromMatrixPosition(c.matrixWorld));if(own)on=api.on&&indoors(e);if(!on)return;m4.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);view.setFromProjectionMatrix(m4);
    const n=c.userData.n&&M(c.userData.n),at=n&&M(c.userData.at),f=[];if(!c.userData.near)box.forEach((b,i)=>{const s=seen(b,e,n,at);if(s&&view.intersectsBox(s)){const q=through(s,pool[i]??=new T.Frustum());if(q)f.push(q)}});
    const check=o=>{if(!f.length||o.frustumCulled&&!f.some(q=>q.intersectsObject(o)))hid.push(o)};for(const g of outside())g?.traverseVisible(o=>{if(o.geometry&&!o.children.length)check(o)});for(const o of far)if(o.visible)check(o);for(const o of hid)o.visible=false;api.left=hid.length};
  api.after=back;return api}
