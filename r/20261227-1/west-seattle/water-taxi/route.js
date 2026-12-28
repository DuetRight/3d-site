// route.js: where the boat is at each moment of the crossing. e, n in meters, a = heading (0 east, turning left), v = speed 0..1 (minus = backing)
import{lerp,smooth,clamp}from'./base.js';
const D2R=Math.PI/180,A0=225*D2R,START=[17.9,-17.9],END=[3051.5,1311.6],AE=12*D2R;
export function makeRoute(){const P=[];let[x,y]=START,a=A0,s=0;const put=v=>P.push([x,y,a,v,s]);
 const go=(len,turn,v0,v1)=>{const n=Math.ceil(Math.abs(len)/1),d=len/n;for(let i=0;i<n;i++){const t=(i+.5)/n;a+=turn*D2R/n*(6*t*(1-t));x+=Math.cos(a)*d;y+=Math.sin(a)*d;s+=Math.abs(d);put(lerp(v0,v1,smooth(0,1,t)))}};
 put(0);go(-46,0,-.12,-.22);go(-58,76,-.22,-.04);
 // forward: a long left turn onto the line for Pier 50
 const aim=()=>Math.atan2(END[1]-y,END[0]-90-x);go(78,30,.03,.4);for(let i=0;i<5;i++){let d=aim()+2*Math.PI-a;while(d>Math.PI)d-=2*Math.PI;go(34,d/D2R,.4+i*.12,.4+(i+1)*.12)}
 {let d=aim()+2*Math.PI-a;while(d>Math.PI)d-=2*Math.PI;go(20,d/D2R,1,1)}const cruise=s;
 const x0=x,y0=y,a0=a%(2*Math.PI),Q=[END[0]-Math.cos(AE)*110,END[1]-Math.sin(AE)*110],L=Math.hypot(Q[0]-x0,Q[1]-y0);
 // one soft curve to the last straight
 const c1=[x0+Math.cos(a0)*L*.4,y0+Math.sin(a0)*L*.4],c2=[Q[0]-Math.cos(AE)*L*.25,Q[1]-Math.sin(AE)*L*.25],n=900;let px=x0,py=y0;for(let i=1;i<=n;i++){const t=i/n,m=1-t;x=m*m*m*x0+3*m*m*t*c1[0]+3*m*t*t*c2[0]+t*t*t*Q[0];y=m*m*m*y0+3*m*m*t*c1[1]+3*m*t*t*c2[1]+t*t*t*Q[1];a=Math.atan2(y-py,x-px);s+=Math.hypot(x-px,y-py);px=x;py=y;put(t<.86?1:lerp(1,.3,smooth(.86,1,t)))}
 a=AE;for(let i=1;i<=110;i++){x=Q[0]+Math.cos(AE)*i;y=Q[1]+Math.sin(AE)*i;s+=1;put(lerp(.3,0,smooth(0,110,i)))}
 // unwrap
 for(let i=1;i<P.length;i++){while(P[i][2]-P[i-1][2]>Math.PI)P[i][2]-=2*Math.PI;while(P[i][2]-P[i-1][2]<-Math.PI)P[i][2]+=2*Math.PI}
 const len=s;return{len,cruise,P,at(q){q=clamp(q,0,len);let lo=0,hi=P.length-1;while(hi-lo>1){const m=lo+hi>>1;P[m][4]<=q?lo=m:hi=m}const a=P[lo],b=P[hi],t=clamp((q-a[4])/((b[4]-a[4])||1));return a.map((v,i)=>lerp(v,b[i],t))}}}
