// What each pass really needs. The shadow map around the focus covers a few centimetres to a few metres, so only the plants, leaves and loose stones that can reach it are sent.
// Loose pieces that are shrunk to nothing in the finished garden are left out, and the ones outside the picture too. Without this a single close-up asked for about 100 million triangles per sample.
const E=1;                                                            // side of one square of loose pieces, in metres
export class Cast{
 constructor(G,T){this.G=G;this.T=T;this.key='';this.nk='';
  // loose stones, chips and lawn tufts of the finished garden, sorted into squares
  this.sc=G.scI.filter(i=>i.kind<=4).map(it=>{const a=it.geo.attributes,A=a.iA.array,B=a.iB.array,n=B.length/2,m=new Map();for(let i=0;i<n;i++){if(!this.shown(it.kind,A[i*4],A[i*4+1]))continue;const k=Math.floor(A[i*4]/E)+','+Math.floor(A[i*4+1]/E);let l=m.get(k);if(!l)m.set(k,l=[]);l.push(i)}
   let q=0;for(const l of m.values())q+=l.length;const A2=new Float32Array(q*4),B2=new Float32Array(q*2),S=[];let o=0;for(const[k,l]of m){const[x,y]=k.split(',').map(Number),s=o;for(const i of l){A2.set(A.subarray(i*4,i*4+4),o*4);B2.set(B.subarray(i*2,i*2+2),o*2);o++}S.push({x:(x+.5)*E,y:(y+.5)*E,z:G.hAt((x+.5)*E,(y+.5)*E),s,e:o})}
   const mk=(P,Q,dyn)=>{const g=new T.InstancedBufferGeometry();for(const k of['aPos','aNorm','aU'])g.setAttribute(k,a[k]);const u=new T.InstancedBufferAttribute(P,4),v=new T.InstancedBufferAttribute(Q,2);if(dyn){u.setUsage(T.DynamicDrawUsage);v.setUsage(T.DynamicDrawUsage)}g.setAttribute('iA',u);g.setAttribute('iB',v);g.instanceCount=q;g.setDrawRange(0,a.aPos.count);return g};
   const r={it,A:A2,B:B2,S,n:q,all:mk(A2,B2),view:mk(new Float32Array(q*4),new Float32Array(q*2),1),near:mk(new Float32Array(q*4),new Float32Array(q*2),1)};it.cast=r;return r});
  // plants: the far shape is enough for the shadow maps of the whole yard, and a short list for the one around the focus
  for(const it of G.pI){if(it.lod)continue;const a=it.all.attributes,f=new T.InstancedBufferGeometry();for(const k in a)f.setAttribute(k,a[k]);f.setIndex(it.sib[2].index);f.instanceCount=it.all.instanceCount;it.yard=f;it.sib.forEach((g,q)=>{});it.nsG=this.twin(it.rest,it.who.length)}
  for(const it of G.stI)it.nsG=this.twin(it.geo,140)}
 twin(g,n){const T=this.T,h=new T.InstancedBufferGeometry(),a=g.attributes;for(const k in a)if(k!='iA'&&k!='iB')h.setAttribute(k,a[k]);h.setIndex(g.index);for(const k of['iA','iB']){const b=new T.InstancedBufferAttribute(new Float32Array(n*4),4);b.setUsage(T.DynamicDrawUsage);h.setAttribute(k,b)}h.instanceCount=0;return h}
 // the same rule as SCAT_V, for the finished garden
 shown(k,x,y){const G=this.G,{nx,ny}=G.gd,i=Math.min(nx-2,Math.max(0,Math.round((x+23)/.05))),j=Math.min(ny-2,Math.max(0,Math.round((y+.03475*(x+8.5)+7.76)/.05)));let r=0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const o=(Math.min(ny-1,Math.max(0,j+b))*nx+Math.min(nx-1,Math.max(0,i+a)))*4,m=G.M1,q=m[o+1],w=k==0?Math.max(G.M2[o],q):k==4?(m[o]<90&&Math.max(q,m[o+2],m[o+3])<77?1:0):q;r=Math.max(r,w)}return r>0}
 fin(){return this.G.st.T>99}
 up(a,n){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
 fill(r,g,test){let o=0;const A=g.attributes.iA,B=g.attributes.iB;for(const c of r.S){if(!test(c))continue;if(r.it.kind==4&&this.skip&&this.skip.size){for(let i=c.s;i<c.e;i++){if(this.skip.has(r.A[i*4]))continue;A.array.set(r.A.subarray(i*4,i*4+4),o*4);B.array.set(r.B.subarray(i*2,i*2+2),o*2);o++}continue}A.array.set(r.A.subarray(c.s*4,c.e*4),o*4);B.array.set(r.B.subarray(c.s*2,c.e*2),o*2);o+=c.e-c.s}g.instanceCount=o;if(o){this.up(A,o);this.up(B,o)}}
 // squares inside the picture
 view(f){if(!this.fin())return;const s=this.sp||(this.sp=new this.T.Sphere()),t=c=>{s.center.set(c.x,c.y,c.z);s.radius=E*.75+.12;return f.intersectsSphere(s)};let k='';for(const r of this.sc)for(const c of r.S){c.v=t(c);k+=c.v?1:0}if(k===this.key)return;this.key=k;for(const r of this.sc)this.fill(r,r.view,c=>c.v)}
 // everything that can throw a shadow into the square of half width R around F, seen from the light. right and up are the light's own axes
 around(F,R,m){const G=this.G,rx=m[0],ry=m[1],rz=m[2],ux=m[4],uy=m[5],uz=m[6],hit=(x,y,z,r)=>{x-=F.x;y-=F.y;z-=F.z;return Math.abs(x*rx+y*ry+z*rz)<R+r&&Math.abs(x*ux+y*uy+z*uz)<R+r};
  if(this.fin()){let k='';for(const r of this.sc)for(const c of r.S){c.n=hit(c.x,c.y,c.z,E*.75+.12);k+=c.n?1:0}if(k!==this.nk){this.nk=k;for(const r of this.sc)this.fill(r,r.near,c=>c.n)}}
  for(const it of G.pI){if(it.lod)continue;const z=G.sp[it.k].u.uSz.value,w=Math.max(z.x,z.y)*.75;this.pick(it.rest,it.nsG,z.x*.5,w,hit)}
  for(const it of G.stI){const z=G.sp[it.k].u.uSz.value;this.pick(it.geo,it.nsG,z.x*.5,Math.max(z.x,z.y)*.75,hit)}
  if(G.near&&G.near.cast)G.near.cast(F,R,rx,ry,rz,ux,uy,uz)}
 pick(g,h,z,w,hit){const a=g.attributes.iA.array,b=g.attributes.iB.array,A=h.attributes.iA,B=h.attributes.iB;let o=0;for(let i=0;i<g.instanceCount;i++){const q=i*4;if(!hit(a[q],a[q+1],a[q+2]+z,w*b[q]+.15))continue;for(let e=0;e<4;e++){A.array[o*4+e]=a[q+e];B.array[o*4+e]=b[q+e]}o++}h.instanceCount=o;if(o){this.up(A,o);this.up(B,o)}}
}
