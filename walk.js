// Where a visitor can stand and walk. Model metres: x to the back yard, y across the house. Heights: inside 0, deck -0.04.
export const AREAS=[{r:'living',b:[-6.92,.12,-4.07,3.6]},{r:'kitchen',b:[-4.07,.12,-1.62,3.6]},{r:'dining',b:[-1.62,.12,.55,3.6]},{r:'entry',b:[-6.92,3.45,-1.88,4.9]},{r:'entry',b:[-2.7,4.9,-1.88,5.22]},{r:'king',b:[-6.92,5.27,-3.42,8.12]},{r:'queen',b:[-2.34,5.92,.55,8.12]},{r:'bath',b:[-1.5,4.2,-.3,5.55]},{r:'deck',b:[1.0,-.02,5.35,9.3]},{r:'porch',b:[-8.85,2.1,-7.4,5.55]}];
export const DOORWAYS=[{n:'king_door',b:[-4.2,4.85,-3.52,5.3]},{n:'queen_door',b:[-2.36,5.15,-1.72,6.0]},{n:'bath_door',b:[-1.9,4.54,-1.45,5.12]},{n:'deck_door',b:[.5,1.46,1.05,2.18]},{n:'front_door',b:[-7.45,4.08,-6.85,4.78]}];
const KITCHEN=[[-4.07,0,-1.61,.64],[-3.02,.6,-2.17,2.99]];
const SKIP=/rug|mat$|deck boards|deck framing|louver|pergola|light|door|blind|glass|rail|kitchen cabinets|quartz|counter|sink|flame|cover|power pack|shelving|vacuum|art |trims|dishrack|Dishwasher|Freezer|Fridge|oven$|Washer|TV|mirror|clock/i;
export function walkMap(parts,R=.13){
  const blocks=[...KITCHEN];for(const p of parts){if(SKIP.test(p.n)||SKIP.test(p.label||''))continue;if(p.lo[2]>.95||p.hi[2]<.22)continue;blocks.push([p.lo[0],p.lo[1],p.hi[0],p.hi[1]])}
  blocks.push([-1.6,4.08,-.84,4.55],[-.26,4.05,-.19,5.02],[-1.42,2.98,-.02,3.8],[-3.32,5.5,-2.43,8.3],[-1.72,3.7,.7,4.08],[-1.62,5.28,-.91,5.7],[5.2,.4,5.4,1.8]);      // the last two: the shelf in the bathroom, the shade at the edge of the deck
  const X0=-9.1,Y0=-.3,S=.1,W=148,H=100,ok=new Uint8Array(W*H),inn=(b,x,y,m)=>x>b[0]+m&&x<b[2]-m&&y>b[1]+m&&y<b[3]-m;
  const free=(x,y,m=R)=>{let a=false;for(const q of AREAS)if(inn(q.b,x,y,-1e-3)){a=true;break}if(!a)for(const q of DOORWAYS)if(inn(q.b,x,y,.02)){a=true;break}if(!a)return false;for(const b of blocks)if(inn(b,x,y,-m))return false;return true};
  for(let j=0;j<H;j++)for(let i=0;i<W;i++)ok[j*W+i]=free(X0+i*S,Y0+j*S)?1:0;
  const at=(x,y)=>{const i=Math.round((x-X0)/S),j=Math.round((y-Y0)/S);return i<0||j<0||i>=W||j>=H?-1:j*W+i};
  // keep only what can be reached from the entry
  {const seen=new Uint8Array(W*H),Q=[at(-6,4.1)];seen[Q[0]]=1;while(Q.length){const k=Q.pop();for(const q of[k-1,k+1,k-W,k+W])if(q>=0&&q<ok.length&&ok[q]&&!seen[q]){seen[q]=1;Q.push(q)}}for(let k=0;k<ok.length;k++)ok[k]&=seen[k]}
  const roomAt=(x,y)=>AREAS.find(a=>inn(a.b,x,y,-.35))?.r||'';
  const near=(x,y)=>{const r=roomAt(x,y);let b=-1,d=1e9;for(let k=0;k<ok.length;k++)if(ok[k]){const u=X0+(k%W)*S,v=Y0+Math.floor(k/W)*S,q=(u-x)**2+(v-y)**2+(r&&!AREAS.some(a=>a.r===r&&inn(a.b,u,v,-1e-3))?9:0);if(q<d){d=q;b=k}}return b};
  const see=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/.06);for(let i=0;i<=n;i++){const k=at(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n);if(k<0||!ok[k])return false}return true};
  function path(a,b){let s=at(a[0],a[1]),g=at(b[0],b[1]);if(s<0||!ok[s])s=near(a[0],a[1]);if(g<0||!ok[g])g=near(b[0],b[1]);const D=new Float64Array(W*H).fill(1e9),F=new Int32Array(W*H).fill(-1),Q=[[0,s]];D[s]=0;const gx=g%W,gy=Math.floor(g/W);
    while(Q.length){let m=0;for(let i=1;i<Q.length;i++)if(Q[i][0]<Q[m][0])m=i;const k=Q[m][1];Q[m]=Q.at(-1);Q.pop();if(k===g)break;const x=k%W,y=Math.floor(k/W);for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){if(!dx&&!dy)continue;const u=x+dx,v=y+dy;if(u<0||v<0||u>=W||v>=H)continue;const q=v*W+u;if(!ok[q]||(dx&&dy&&(!ok[y*W+u]||!ok[v*W+x])))continue;const d=D[k]+(dx&&dy?1.414:1);if(d<D[q]-1e-6){D[q]=d;F[q]=k;Q.push([d+Math.hypot(u-gx,v-gy),q])}}}
    if(D[g]>=1e9)return null;const P=[];for(let k=g;k>=0;k=F[k])P.unshift([X0+(k%W)*S,Y0+Math.floor(k/W)*S]);const o=[P[0]];let i=0;while(i<P.length-1){let j=P.length-1;while(j>i+1&&!see(P[i],P[j]))j--;o.push(P[j]);i=j}return o.slice(1)}
  const doors=(a,pts)=>{const n=new Set();let p=a;for(const q of pts){for(const d of DOORWAYS)for(let i=0;i<=10;i++)if(inn(d.b,p[0]+(q[0]-p[0])*i/10,p[1]+(q[1]-p[1])*i/10,-.05))n.add(d.n);p=q}return[...n]};
  const open=(x,y)=>{for(const q of AREAS)if(inn(q.b,x,y,-.14))return true;for(const q of DOORWAYS)if(inn(q.b,x,y,-.02))return true;return false};      // no wall here, whatever stands on the floor
  const floorAt=(x)=>x>.9?-.04:x<-7.3?-.02:0;
  return{free,open,path,see,near:(x,y)=>{const k=near(x,y);return[X0+(k%W)*S,Y0+Math.floor(k/W)*S]},doors,blocks,floorAt,room:(x,y)=>AREAS.find(a=>inn(a.b,x,y,0))?.r||''}}
