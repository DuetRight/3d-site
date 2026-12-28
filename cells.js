// Where things are. The whole house in cells of 5 cm: a tap finds its thing at once, and a camera that comes close keeps its distance from everything around it.
// Coordinates are model metres (z up). The cells say roughly where something is; the last centimetres are measured on the faces themselves.
import * as T from 'three';
const C=.05,I=1/C,OX=-9.4,OY=-1.4,OZ=-1.5,NX=320,NY=252,NZ=128,CH=192;
const AIR=/^(flame|shower_water|softub_water|sky)/,THIN=/^(water|flame|lampglass)$/;      // a camera may pass through these
export function makeCells(H){
  const still=new Uint8Array(NX*NY*NZ>>3),moving=new Uint8Array(NX*NY*NZ>>3),L=[],m4=new T.Matrix4(),m3=new T.Matrix3(),v=new T.Vector3();let ready=false,job=null;
  const moves=n=>{const i=H.H.nodes[n]||{},u=H.nodes?.[n]?.userData||{};return!!(i.turn||i.slide||i.grow||i.axis||i.z_bot!==undefined||u.turn)};
  for(const n in H.nodes){const g=H.nodes[n];for(const m of g.children){const p=m.isMesh&&m.geometry.attributes.position;if(!p?.isInterleavedBufferAttribute)continue;const ix=m.geometry.index.array;
    L.push({n,g,m,k:H.fadeKey(n),mv:moves(n),air:AIR.test(n)||THIN.test(m.name),pos:p.data.array,ix,s:m.scale.x,o:m.position.toArray(),box:new Float32Array(Math.ceil(ix.length/3/CH)*6).fill(1e9)})}}
  const mark=(B,x,y,z)=>{const i=(x-OX)*I|0,j=(y-OY)*I|0,k=(z-OZ)*I|0;if(x<OX||y<OY||z<OZ||i>=NX||j>=NY||k>=NZ)return;const q=(k*NY+j)*NX+i;B[q>>3]|=1<<(q&7)};
  // one mesh into the cells: every face is covered with points no further apart than a cell
  function* fill(e){if(!e.m.layers.mask)return;const{pos,ix,s,o,box,g}=e,B=e.mv?moving:still,t=e.mv?(g.updateMatrix(),g.matrix.elements):null,[gx,gy,gz]=e.mv?[0,0,0]:g.position.toArray();let c=-1,n=0;
    const a=[0,0,0],b=[0,0,0],d=[0,0,0],rd=(q,i)=>{const x=pos[i*4]*s+o[0],y=pos[i*4+1]*s+o[1],z=pos[i*4+2]*s+o[2];if(t){q[0]=t[0]*x+t[4]*y+t[8]*z+t[12];q[1]=t[1]*x+t[5]*y+t[9]*z+t[13];q[2]=t[2]*x+t[6]*y+t[10]*z+t[14]}else{q[0]=x+gx;q[1]=y+gy;q[2]=z+gz}
      for(let h=0;h<3;h++){if(q[h]<box[c*6+h])box[c*6+h]=q[h];if(q[h]>box[c*6+3+h])box[c*6+3+h]=q[h]}};
    for(let i=0,f=0;i<ix.length;i+=3,f++){if(f%CH===0){c++;for(let h=0;h<3;h++){box[c*6+h]=1e9;box[c*6+3+h]=-1e9}}rd(a,ix[i]);rd(b,ix[i+1]);rd(d,ix[i+2]);if(e.air)continue;
      const l=Math.max(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),Math.hypot(d[0]-b[0],d[1]-b[1],d[2]-b[2]),Math.hypot(a[0]-d[0],a[1]-d[1],a[2]-d[2])),k=Math.max(1,Math.ceil(l*I*1.1));
      if(k===1){mark(B,...a);mark(B,...b);mark(B,...d)}else for(let u=0;u<=k;u++)for(let w=0;w<=k-u;w++){const p=u/k,r=w/k,z=1-p-r;mark(B,a[0]*z+b[0]*p+d[0]*r,a[1]*z+b[1]*p+d[1]*r,a[2]*z+b[2]*p+d[2]*r)}
      n+=k*k;if(n>4e4){n=0;yield}}}
  function* all(){for(const e of L)yield*fill(e)}
  const finish=()=>{if(ready)return;job??=all();while(!job.next().done);ready=true};
  // build it in small bites while the page has nothing better to do
  const start=()=>{job??=all();const mine=job,go=()=>{if(ready||job!==mine)return;const t=performance.now();while(performance.now()-t<6)if(job.next().done){ready=true;return}setTimeout(go,12)};setTimeout(go,900)};
  const renew=()=>{still.fill(0);moving.fill(0);ready=false;job=null};      // things have come that were not there before
  const fresh=()=>{finish();moving.fill(0);for(const e of L)if(e.mv&&e.g.visible)for(const _ of fill(e));};      // doors and covers stand somewhere else now
  const full=(i,j,k)=>{if(i<0||j<0||k<0||i>=NX||j>=NY||k>=NZ)return false;const q=(k*NY+j)*NX+i;return!!((still[q>>3]|moving[q>>3])&1<<(q&7))};
  // is there room for a ball of radius r?
  const free=(p,r=.04)=>{finish();const a=[OX,OY,OZ].map((o,h)=>Math.floor((p[h]-r-o)*I)),b=[OX,OY,OZ].map((o,h)=>Math.floor((p[h]+r-o)*I));for(let k=a[2];k<=b[2];k++)for(let j=a[1];j<=b[1];j++)for(let i=a[0];i<=b[0];i++)if(full(i,j,k)){const dx=Math.max(0,Math.abs(OX+(i+.5)*C-p[0])-C/2),dy=Math.max(0,Math.abs(OY+(j+.5)*C-p[1])-C/2),dz=Math.max(0,Math.abs(OZ+(k+.5)*C-p[2])-C/2);if(dx*dx+dy*dy+dz*dz<r*r)return false}return true};
  const seen=e=>{for(let o=e.m;o&&o!==H.root;o=o.parent)if(!o.visible)return false;return!(e.k&&H.FADE[e.k]&&H.FADE[e.k].value<.5)};
  // the exact place on the faces, between t0 and t1 along the ray
  function faces(o,d,t0,t1,skip){const lo=[0,1,2].map(h=>Math.min(o[h]+d[h]*t0,o[h]+d[h]*t1)-1e-3),hi=[0,1,2].map(h=>Math.max(o[h]+d[h]*t0,o[h]+d[h]*t1)+1e-3);let best=null,bt=t1;
    for(const e of L){const{box,ix,pos,s,g}=e;let P=o,D=d,w=null;for(let c=0,n=box.length/6;c<n;c++){const q=c*6;if(box[q]>hi[0]||box[q+1]>hi[1]||box[q+2]>hi[2]||box[q+3]<lo[0]||box[q+4]<lo[1]||box[q+5]<lo[2])continue;
      if(!w){if(!seen(e)||skip&&skip(e))break;w=e.o;if(e.mv){m4.copy(g.matrix).invert();P=v.set(...o).applyMatrix4(m4).toArray();D=v.set(...d).applyMatrix3(m3.setFromMatrix4(m4)).toArray()}else w=[e.o[0]+g.position.x,e.o[1]+g.position.y,e.o[2]+g.position.z]}
      for(let i=c*CH*3,z=Math.min(ix.length,i+CH*3);i<z;i+=3){const a=ix[i]*4,b=ix[i+1]*4,f=ix[i+2]*4,ax=pos[a]*s+w[0]-P[0],ay=pos[a+1]*s+w[1]-P[1],az=pos[a+2]*s+w[2]-P[2],ux=(pos[b]-pos[a])*s,uy=(pos[b+1]-pos[a+1])*s,uz=(pos[b+2]-pos[a+2])*s,wx=(pos[f]-pos[a])*s,wy=(pos[f+1]-pos[a+1])*s,wz=(pos[f+2]-pos[a+2])*s;
        const nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx,k=nx*D[0]+ny*D[1]+nz*D[2];if(k>-1e-14&&(k<1e-14||!e.m.material.side))continue;const t=(nx*ax+ny*ay+nz*az)/k;if(t<t0||t>=bt)continue;const x=D[0]*t-ax,y=D[1]*t-ay,h=D[2]*t-az,m=nx*nx+ny*ny+nz*nz,
          r=(nx*(y*wz-h*wy)+ny*(h*wx-x*wz)+nz*(x*wy-y*wx))/m,y2=(nx*(uy*h-uz*y)+ny*(uz*x-ux*h)+nz*(ux*y-uy*x))/m;if(r<-1e-5||y2<-1e-5||r+y2>1.00001)continue;bt=t;const l=Math.sqrt(m)*(k>0?-1:1);best={t,e,n:[nx/l,ny/l,nz/l]}}}}
    if(best?.e.mv){best.n=v.set(...best.n).transformDirection(best.e.g.matrix).toArray()}return best}
  // the first thing along a ray: {t, p, n, mesh, node}
  function pick(o,d,{max=60,skip,from=0}={}){finish();let t=from,te=max;for(const[a,b,h]of[[OX,OX+NX*C,0],[OY,OY+NY*C,1],[OZ,OZ+NZ*C,2]]){if(Math.abs(d[h])<1e-9){if(o[h]<a||o[h]>b)return null;continue}const x=(a-o[h])/d[h],y=(b-o[h])/d[h];t=Math.max(t,Math.min(x,y));te=Math.min(te,Math.max(x,y))}if(t>=te)return null;t+=1e-4;
    let i=Math.floor((o[0]+d[0]*t-OX)*I),j=Math.floor((o[1]+d[1]*t-OY)*I),k=Math.floor((o[2]+d[2]*t-OZ)*I);const s=d.map(q=>q>0?1:-1),D=d.map(q=>Math.abs(C/(q||1e-12))),nx=(c,h,O)=>(O+(c+(s[h]>0?1:0))*C-o[h])/(d[h]||1e-12);let a=nx(i,0,OX),b=nx(j,1,OY),c=nx(k,2,OZ),done=from;
    while(t<te){const n=Math.min(a,b,c);if(full(i,j,k)&&n>done){const q=faces(o,d,Math.max(done,t-C*.6),n+C*.6,skip);if(q)return{t:q.t,p:[0,1,2].map(h=>o[h]+d[h]*q.t),n:q.n,mesh:q.e.m,node:q.e.n};done=n}t=n;if(a<=b&&a<=c){i+=s[0];a+=D[0]}else if(b<=c){j+=s[1];b+=D[1]}else{k+=s[2];c+=D[2]}if(i<0||j<0||k<0||i>=NX||j>=NY||k>=NZ)return null}return null}
  // nothing in between? (roughly: cells near both ends do not count)
  const line=(p,q,r=.12)=>{finish();const d=[0,1,2].map(h=>q[h]-p[h]),l=Math.hypot(...d);for(let t=r;t<l-r;t+=C*.5)if(full(Math.floor((p[0]+d[0]*t/l-OX)*I),Math.floor((p[1]+d[1]*t/l-OY)*I),Math.floor((p[2]+d[2]*t/l-OZ)*I)))return false;return true};
  return{start,renew,fresh,free,pick,line,full,get ready(){return ready},count(){finish();let n=0;for(const b of still)for(let i=b;i;i&=i-1)n++;return n}}}
