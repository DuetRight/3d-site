// What you hear at the house. Nothing in here is a recording: every sound is worked out in code, on the visitor's own device, when the sound is turned on.
//   SYN         short programs that fill lists of numbers with sound. They need no browser, so they can be measured (web/hear.mjs)
//   makeSound   puts the sounds where they belong and lets them follow the camera, the doors, the lamps, the fire, the water and the hour
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
export const dice=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const bell=r=>{let s=0;for(let i=0;i<6;i++)s+=r();return(s-3)*1.41};      // a number around 0, most of them small
// ---------- tools for lists of numbers
const zeros=n=>new Float32Array(n),white=(n,r)=>{const o=zeros(n);for(let i=0;i<n;i++)o[i]=r()*2-1;return o};
const pink=(n,r)=>{const o=zeros(n);let a=0,b=0,c=0,d=0,e=0,f=0,g=0;for(let i=0;i<n;i++){const w=r()*2-1;a=.99886*a+w*.0555179;b=.99332*b+w*.0750759;c=.969*c+w*.153852;d=.8665*d+w*.3104856;e=.55*e+w*.5329522;f=-.7616*f-w*.016898;o[i]=(a+b+c+d+e+f+g+w*.5362)*.11;g=w*.115926}return o};
const biq=(k,sr,f,q=.707,db=0)=>{const w=TAU*Math.min(f,sr*.45)/sr,c=Math.cos(w),l=Math.sin(w)/(2*q),A=10**(db/40);let b0,b1,b2,a0=1+l,a2=1-l;if(k==='lp'){b1=1-c;b0=b2=b1/2}else if(k==='hp'){b1=-1-c;b0=b2=-b1/2}else if(k==='bp'){b0=l;b1=0;b2=-l}else{b0=1+l*A;b1=-2*c;b2=1-l*A;a0=1+l/A;a2=1-l/A}return[b0/a0,b1/a0,b2/a0,-2*c/a0,a2/a0]};
const run=(x,[a,b,c,d,e])=>{let p=0,q=0,u=0,v=0;for(let i=0;i<x.length;i++){const s=x[i],y=a*s+b*p+c*q-d*u-e*v;q=p;p=s;v=u;u=y;x[i]=y}return x};
const band=(n,sr,lo,hi,r,src=white)=>run(run(src(n,r),biq('hp',sr,lo)),biq('lp',sr,hi));
// a curve that wanders between 0 and 1, f turns a second
const slow=(n,sr,f,r)=>{const o=zeros(n),st=f/sr;let a=r(),b=r(),c=r(),d=r(),t=0;for(let i=0;i<n;i++){o[i]=b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));if((t+=st)>=1){t-=1;a=b;b=c;c=d;d=r()}}return o};
// the end melts into the beginning, so that a piece can go round without a seam
const seam=(a,n)=>{const x=a.length-n;for(let i=0;i<x;i++){const t=i/x*Math.PI/2;a[i]=a[i]*Math.sin(t)+a[n+i]*Math.cos(t)}return a.slice(0,n)};
const level=(ch,to=.1)=>{let s=0,n=0;for(const c of ch){for(let i=0;i<c.length;i+=3)s+=c[i]*c[i];n+=c.length/3}const k=to/Math.sqrt(s/n||1);for(const c of ch)for(let i=0;i<c.length;i++)c[i]*=k;return ch};
const cloth=(sr,sec,x,one)=>{const n=sr*sec|0,N=n+(sr*x|0);return{sr,ch:level([seam(one(N,0),n),seam(one(N,1),n)])}};
// a knock: a few tones that die away
const knock=(o,sr,at,list,r,k=1,free=.07)=>{for(const[f,d,a]of list){const w=TAU*f*(1+(r()-.5)*free)/sr,q=Math.exp(-1/(d*sr)),i0=Math.max(0,at*sr|0),n=Math.min(o.length-i0,d*8*sr|0),up=sr*Math.min(.0012,.25/f);let c=a*k*(.85+.3*r()),p=r()<.5?0:Math.PI;for(let i=0;i<n;i++){o[i0+i]+=Math.sin(p)*c*(i<up?i/up:1);p+=w;c*=q}}};
// a breath of noise between two pitches
const puff=(o,sr,at,sec,lo,hi,a,r,up=.15)=>{const n=sec*sr|0,x=band(n,sr,lo,hi,r),i0=Math.max(0,at*sr|0),g=a/Math.sqrt(.333*(hi-lo)/(sr/2));for(let i=0;i<n&&i0+i<o.length;i++){const t=i/n;o[i0+i]+=x[i]*g*(t<up?t/up:((1-t)/(1-up))**2)}};
const shot=(sec,f,sr=44100)=>(r,...a)=>{const o=zeros((typeof sec==='function'?sec(...a):sec)*sr|0);f(o,sr,r,...a);const e=Math.min(o.length>>1,sr*.012|0);for(let i=0;i<e;i++)o[o.length-1-i]*=i/e;return{sr,ch:[o]}};
const speed=t=>t<=0||t>=1?0:t<.5?4*t*t:4*(1-t)*(1-t);      // how fast a part moves on its way (house.js moves them all with the same soft start and stop)
// something slides: a band of noise as strong as the movement is quick
const slide=(o,sr,sec,bands,r,rough=0)=>{const n=Math.min(o.length,sec*sr|0);for(const[lo,hi,a,f,d]of bands){const x=band(n,sr,lo,hi,r),m=slow(n,sr,f||9,r),g=a/Math.sqrt(.333*(hi-lo)/(sr/2));for(let i=0;i<n;i++)o[i]+=x[i]*g*speed(i/n)**.62*(1-(d??.4)+(d??.4)*1.7*m[i])}
  if(rough)for(let p=0;p<1;){p+=.045+.03*r();const t=p*sec;knock(o,sr,t,[[150+90*r(),.011,.22],[420+200*r(),.006,.13]],r,rough*speed(p)**.7)}};
// ---------- the blackbird of this coast: a string of short whistled phrases, up and down, never two the same after each other
const SONG=[[[[0,2.25],[.05,2.95],[.12,2.35],[.17,2.05]],[[.21,1.95],[.27,2.55],[.36,3.05],[.40,2.70]]],[[[0,2.90],[.06,2.20],[.10,2.65],[.16,1.95]],[[.19,2.10],[.25,2.75],[.31,2.20]],[[.34,2.45],[.40,1.90],[.46,2.25]]],[[[0,1.85],[.07,2.50],[.15,2.10]],[[.18,2.60],[.27,3.20],[.34,2.30]]],[[[0,2.60],[.04,3.05],[.08,2.50],[.12,2.95],[.16,2.40],[.20,2.80],[.25,2.20]]],
  [[[0,2.00],[.10,2.15],[.18,2.90]],[[.21,2.70],[.30,2.00]]],[[[0,3.15],[.07,2.60],[.14,2.90]],[[.17,2.35],[.26,1.80]]],[[[0,2.35],[.08,1.80],[.15,2.45],[.21,2.95]],[[.25,2.50],[.31,2.10],[.37,2.60]]],[[[0,1.95],[.06,2.70],[.13,2.25]],[[.16,2.85],[.23,2.05]],[[.26,1.90],[.35,2.40]]],[[[0,2.75],[.09,3.25],[.17,2.45]],[[.20,2.05],[.28,2.80],[.33,2.60]]]];
const whistle=(o,sr,at,pts,pitch,pace,amp,r)=>{const T=pts.map(p=>p[0]*pace),F=pts.map(p=>p[1]*pitch*1000*(1+(r()-.5)*.02)),n0=at*sr|0,n=(T.at(-1)-T[0])*sr|0,rough=r()<.35?.22:.05,rf=45+30*r();let ph=0,k=0;
  for(let i=0;i<n&&n0+i<o.length;i++){const t=T[0]+i/sr;while(k<T.length-2&&t>T[k+1])k++;const u=(t-T[k])/(T[k+1]-T[k]),f=F[k]+(F[k+1]-F[k])*u*u*(3-2*u),e=Math.min(1,i/(sr*.014),(n-i)/(sr*.024)),g=amp*e*e*(3-2*e)*(.62+.38*smooth(1700,2900,f))*(1-rough+rough*Math.sin(TAU*rf*t));ph+=TAU*f/sr;o[n0+i]+=g*(Math.sin(ph)+.045*Math.sin(2*ph+.6)+.012*Math.sin(3*ph))}return n/sr};
// one bubble or drop: a small bell whose tone climbs
const blip=(o,sr,at,f,a,die,climb,r)=>{const i0=Math.max(0,at*sr|0),n=Math.min(o.length-i0,6/die*sr|0),up=sr*.4/f;let p=r()*TAU;for(let i=0;i<n;i++){const t=i/sr;p+=TAU*f*(1+climb*t)/sr;o[i0+i]+=Math.sin(p)*a*Math.exp(-die*t)*Math.min(1,i/up)}};
const TAGS=[[4120,.10,.050],[6890,.07,.032],[9650,.04,.016],[5230,.085,.042],[8310,.05,.022]];      // two small tags on a collar
// ---------- the sounds
export const SYN={
  // water turned over by the jets
  wash:r=>cloth(22050,9,.9,N=>{const o=zeros(N);for(const[lo,hi,a,f,d]of[[95,230,.85,3.1,.5],[210,520,1,5.3,.62],[480,1100,.62,7.7,.68],[1000,2600,.26,9.7,.6]]){const w=band(N,22050,lo,hi,r),m=slow(N,22050,f,r);for(let i=0;i<N;i++)o[i]+=w[i]*a*(1-d+d*1.8*clamp(m[i]*1.4-.2))}const b=slow(N,22050,.45,r);for(let i=0;i<N;i++)o[i]*=.76+.46*b[i];return o}),
  // thousands of bubbles, each a small bell: the smaller the higher, and its tone climbs a little as it reaches the top
  bubbles:(r,rate=520)=>{const sr=32000,n=sr*11,x=sr*.6|0,N=n+x,L=zeros(N),R=zeros(N),m=slow((N>>6)+2,sr/64,4.4,r);
    for(let k=0;k<rate*N/sr;k++){const i0=r()*N|0;if(r()>.16+1.25*m[i0>>6])continue;const f=250*2**(2.25*(r()+r())),d=.0433*f+.001386*f**1.5,c=r()<.45?(.02+.11*r())*d:0,a=(900/f)**.42*Math.exp(bell(r)*.62),p=r(),l=Math.cos(p*1.35+.11),g=Math.sin(p*1.35+.11),e=Math.min(N-i0,6.5/d*sr|0),up=sr*.3/f,q=Math.exp(-d/sr);let w=TAU*f/sr,ph=0,v=a;const dw=w*c/sr;
      for(let i=0;i<e;i++){const s=Math.sin(ph)*v*(i<up?i/up:1);L[i0+i]+=s*l;R[i0+i]+=s*g;ph+=w;w+=dw;v*=q}}return{sr,ch:level([seam(L,n),seam(R,n)])}},
  // foam that hisses at the top
  fizz:r=>cloth(32000,7,.7,N=>{const sr=32000,o=band(N,sr,3400,11000,r),a=slow(N,sr,140,r),b=slow(N,sr,3.2,r);for(let i=0;i<N;i++)o[i]*=(.25+a[i]*a[i]*1.6)*(.6+.8*b[i]);return o}),
  // a row of small gas flames, each fluttering in its own time. No crackling: nothing here is wood
  flame:r=>cloth(22050,10,1,N=>{const sr=22050,o=zeros(N);for(let k=0;k<4;k++){const w=run(run(pink(N,r),biq('bp',sr,130+k*62+r()*40,.65)),biq('lp',sr,620)),m=slow(N,sr,4.6+k*1.9,r),s=slow(N,sr,.55,r);for(let i=0;i<N;i++)o[i]+=w[i]*(.30+1.05*m[i]*m[i])*(.65+.7*s[i])}
    const a=band(N,sr,360,1400,r),m=slow(N,sr,12.5,r),h=band(N,sr,2400,7200,r),e=slow(N,sr,1.4,r);for(let i=0;i<N;i++)o[i]=o[i]*1.6+a[i]*.21*m[i]*m[i]*m[i]+h[i]*.011*(.7+.6*e[i]);return o}),
  // leaves that touch: many short brushes, a few longer ones
  leaves:r=>cloth(32000,12,1.2,N=>{const sr=32000,o=white(N,r),a=Math.exp(-1/(.0022*sr)),b=Math.exp(-1/(.011*sr)),m=slow(N,sr,2.6,r);let u=0,v=0;for(let i=0;i<N;i++){const d=.35+1.3*m[i];if(r()<760*d/sr)u+=.35+.9*r()*r();if(r()<46*d/sr)v+=.5+.9*r();u*=a;v*=b;o[i]*=(u+.55*v+.10)*(.5+m[i])}return run(run(run(o,biq('hp',sr,1300)),biq('pk',sr,3400,.8,5)),biq('lp',sr,7600))}),
  // the firs behind them: one long breath. Its color is set while it plays
  firs:r=>cloth(22050,9,1,N=>{const sr=22050,o=run(run(pink(N,r),biq('hp',sr,150)),biq('lp',sr,3200)),m=slow(N,sr,.8,r);for(let i=0;i<N;i++)o[i]*=.75+.5*m[i];return o}),
  // rain from a wide shower head: fine drops, and the floor below them
  shower:r=>cloth(32000,8,.8,N=>{const sr=32000,o=white(N,r),a=Math.exp(-1/(.0011*sr)),m=slow(N,sr,6,r);let u=0;for(let i=0;i<N;i++){if(r()<2600/sr)u+=.3+r()*r()*1.4;u*=a;o[i]*=(u*.8+.42)}run(run(run(o,biq('hp',sr,620)),biq('pk',sr,2500,.55,4)),biq('lp',sr,8800));const f=band(N,sr,260,900,r),g=band(N,sr,90,210,r),k=slow(N,sr,8,r);for(let i=0;i<N;i++)o[i]+=f[i]*(.45+.5*k[i])+g[i]*.55*(.6+.8*m[i]);return o}),
  // a fridge at work: the hum of the mains and a little air
  hum:r=>{const sr=22050,n=sr*8,o=zeros(n);for(const[f,a]of[[60,.16],[120,1],[120.25,.35],[180,.07],[240,.34],[359.875,.15],[480,.09],[600,.035],[720,.03]]){const p=r()*TAU,w=TAU*f/sr;for(let i=0;i<n;i++)o[i]+=a*Math.sin(p+w*i)}const x=sr*.7|0,b=seam(band(n+x,sr,170,620,r),n);for(let i=0;i<n;i++)o[i]+=b[i]*.9;return{sr,ch:level([o])}},
  // a wall switch: the rocker moves, then it stops
  click:shot(.10,(o,sr,r)=>{const j=.9+.2*r(),t=.011+.007*r();puff(o,sr,0,.0022,1800,6500,.13,r);knock(o,sr,0,[[1480*j,.0042,.15],[2350*j,.0030,.12],[3900*j,.0020,.09],[250,.009,.05]],r);puff(o,sr,t,.0018,1500,5200,.17,r);knock(o,sr,t,[[1240*j,.0058,.23],[2080*j,.0040,.14],[3300*j,.0024,.10],[560*j,.007,.10],[190,.012,.09]],r)}),
  // a door handle: the spring, then the bolt
  latch:shot(.20,(o,sr,r)=>{const j=.94+.12*r();puff(o,sr,0,.045,2200,5200,.022,r,.5);knock(o,sr,.040,[[1850*j,.012,.10],[2920*j,.009,.075],[4350*j,.006,.04],[610,.012,.12],[205,.018,.16]],r);puff(o,sr,.040,.003,1200,5200,.12,r);knock(o,sr,.066+.01*r(),[[1610*j,.010,.075],[2540*j,.008,.05],[320,.016,.12]],r)}),
  // a door comes home: wood on a rubber strip, then the bolt
  shut:shot(.42,(o,sr,r,h=1)=>{const b=.022+.008*r();puff(o,sr,0,.05,60,420,.30*h,r,.12);knock(o,sr,.004,[[76,.055,.25*h],[121,.046,.32],[196,.034,.27],[318,.024,.19],[540,.015,.10],[870,.009,.04]],r);puff(o,sr,.004,.022,300,1700,.14,r);knock(o,sr,.004+b,[[1720,.010,.085],[2710,.007,.06],[4100,.005,.03],[430,.014,.10]],r);puff(o,sr,.004+b,.0025,1400,5000,.09,r);knock(o,sr,.03+b,[[660,.05,.018],[930,.04,.014],[1390,.03,.01]],r)}),
  // the air that a door moves
  hinge:shot(d=>d,(o,sr,r,d)=>slide(o,sr,d,[[90,360,.045,5,.5],[700,2200,.006,11,.6]],r)),
  // the glass door to the deck, on its rollers; and the wooden one of the bathroom, on its rail
  glass:shot(d=>d+.22,(o,sr,r,d,shut)=>{puff(o,sr,0,.09,500,2600,.035,r,.3);slide(o,sr,d,[[70,260,.13,7,.45],[240,720,.075,13,.5],[1300,3600,.010,17,.5]],r,.30);knock(o,sr,d*.985,[[88,.040,.30],[143,.030,.20],[410,.014,.07]],r);puff(o,sr,d*.985,.05,90,700,.10,r,.1);if(shut)knock(o,sr,d+.035,[[1500,.008,.07],[2450,.006,.05],[360,.013,.09]],r)}),
  barn:shot(d=>d+.20,(o,sr,r,d)=>{slide(o,sr,d,[[110,430,.10,8,.4],[500,1500,.028,15,.55],[1900,3300,.008,21,.6]],r,.16);knock(o,sr,d*.985,[[104,.032,.20],[171,.024,.12]],r);puff(o,sr,d*.985,.04,80,500,.07,r,.1)}),
  // a cold drawer with a soft end, a basket of wire, things pushed over a rug, a shade
  drawer:shot(d=>d+.12,(o,sr,r,d)=>{knock(o,sr,0,[[230,.012,.07],[900,.005,.03]],r);slide(o,sr,d,[[160,640,.060,9,.35],[900,2600,.016,19,.4]],r,.08);knock(o,sr,d*.99,[[118,.030,.13],[260,.016,.06]],r)}),
  rack:shot(d=>d+.15,(o,sr,r,d)=>{slide(o,sr,d,[[260,1100,.035,12,.5]],r,.10);for(let i=0;i<11;i++){const t=.06+.88*r();knock(o,sr,t*d,[[2100+1500*r(),.030,.018],[3900+1800*r(),.020,.012]],r,.4+speed(t))}}),
  rug:shot(d=>d+.1,(o,sr,r,d)=>{slide(o,sr,d,[[120,520,.070,8,.5],[700,2100,.020,16,.6]],r);knock(o,sr,d*.97,[[132,.026,.12],[240,.015,.06]],r)}),
  shade:shot(d=>d,(o,sr,r,d)=>slide(o,sr,d,[[700,2400,.020,14,.5],[2600,5200,.010,23,.6]],r)),
  // the rubber strip of a fridge lets go, and takes hold again
  unseal:shot(.30,(o,sr,r)=>{puff(o,sr,0,.045,260,1500,.13,r,.35);knock(o,sr,.006,[[92,.030,.20],[178,.02,.09]],r);knock(o,sr,.10,[[2870,.07,.010],[4310,.05,.007]],r)}),
  seal:shot(.35,(o,sr,r)=>{knock(o,sr,0,[[81,.045,.36],[132,.034,.24],[228,.02,.10]],r);puff(o,sr,0,.06,90,900,.13,r,.08);knock(o,sr,.03,[[2640,.08,.014],[3950,.06,.010],[5230,.04,.006]],r)}),
  // an oven flap, a washer door
  flap:shot(.24,(o,sr,r)=>{knock(o,sr,0,[[310,.020,.16],[520,.018,.10],[1130,.012,.05],[1890,.008,.03]],r);puff(o,sr,0,.012,400,2500,.06,r)}),
  tap:shot(.16,(o,sr,r)=>{knock(o,sr,0,[[176,.018,.22],[420,.012,.13],[960,.006,.07],[1750,.004,.035]],r);puff(o,sr,0,.004,600,3500,.07,r)}),
  // the small motor that turns the slats of the pergola: it starts, runs, stops, and the slats come to rest
  motor:shot(d=>d+.25,(o,sr,r,d)=>{const n=d*sr|0,b=band(n,sr,800,2700,r),m=slow(n,sr,7,r),A=[[1,.22],[2,.80],[3,.34],[4,.46],[5,.16],[6,.30],[8,.20],[11,.17],[14,.10],[19,.06]],P=A.map(()=>r()*TAU);let ph=0;for(let i=0;i<n;i++){const t=i/sr,s=smooth(0,.16,t)*smooth(0,.20,d-t),f=(56+12*s)*(1+.006*(m[i]-.5));ph+=TAU*f/sr;let y=0;for(let k=0;k<A.length;k++)y+=A[k][1]*Math.sin(ph*A[k][0]+P[k]);o[i]+=(y*.050+b[i]*.11*(.7+.3*Math.sin(ph*2)))*s*(.9+.2*m[i])}
    for(let i=0;i<5;i++)knock(o,sr,d*(.15+.7*r()),[[900+700*r(),.012,.014],[2300+900*r(),.008,.008]],r);knock(o,sr,d-.05,[[132,.030,.13],[415,.022,.06],[1260,.014,.025]],r)}),
  // the cover of the Softub folds back
  cover:shot(d=>d+.5,(o,sr,r,d)=>{slide(o,sr,d,[[110,480,.085,6,.55],[900,2600,.018,13,.7]],r);for(let i=0;i<4;i++){const t=d*(.12+.7*r()),f=520+420*r(),n=(.05+.06*r())*sr|0,i0=t*sr|0;let p=0;for(let j=0;j<n&&i0+j<o.length;j++){const u=j/n;p+=TAU*f*(1+.18*u)/sr;const saw=(p/TAU%1)*2-1;o[i0+j]+=saw*.012*Math.sin(Math.PI*u)}}puff(o,sr,d*.93,.20,50,380,.26,r,.12);knock(o,sr,d*.94,[[63,.07,.30],[104,.05,.18]],r)}),
  // the fire table is lit: three small sparks, and the gas takes
  ignite:shot(1.1,(o,sr,r)=>{let t=0;for(let i=0;i<3;i++){knock(o,sr,t,[[3900,.0016,.11],[5700,.0012,.10],[7300,.0010,.06],[1500,.003,.05]],r);t+=.10+.03*r()}const n=.62*sr|0,i0=t*sr|0,x=pink(n,r);let y=0,z=0;for(let i=0;i<n&&i0+i<o.length;i++){const u=i/n,c=1-Math.exp(-TAU*mix(980,190,Math.min(1,u*2.0))/sr);y+=(x[i]-y)*c;z+=(y-z)*c;o[i0+i]+=z*2.4*smooth(0,.09,u)*(1-u)**2.2}puff(o,sr,t+.01,.34,380,1500,.032,r,.22);knock(o,sr,t+.02,[[58,.08,.08]],r)}),
  // drops after the water is off
  drip:shot(.16,(o,sr,r)=>{const f=1150+1500*r(),d=34+20*r();let p=0;for(let i=0;i<o.length;i++){const t=i/sr;p+=TAU*f*(1+2.4*t)/sr;o[i]+=Math.sin(p)*.12*Math.exp(-d*t)*Math.min(1,i/(sr*.0009))}puff(o,sr,0,.006,1500,6000,.03,r)}),
  // ---- small things that answer the story, and somebody who takes a seat
  // the leaf of a flip clock drops
  flip:shot(.17,(o,sr,r)=>{knock(o,sr,0,[[3100,.002,.030],[1900,.003,.022]],r);puff(o,sr,.050,.014,900,4200,.050,r,.4);knock(o,sr,.066,[[1180,.007,.13],[2240,.005,.09],[3650,.003,.05],[520,.011,.09]],r);puff(o,sr,.066,.003,1500,6500,.12,r)}),
  // something small falls on the oak floor and hops away
  drop:shot(1.15,(o,sr,r)=>{let t=0,dt=.20+.03*r(),k=1;for(let i=0;i<12&&t<1.1;i++){const j=.94+.12*r();knock(o,sr,t,[[1520*j,.0045,.17],[2760*j,.0030,.10],[4300*j,.0018,.04],[690*j,.0075,.11],[228,.013,.12]],r,k);puff(o,sr,t,.0016,1800,6500,.09*k,r);t+=dt;dt=Math.max(.017,dt*(.60+.08*r()));k*=.66+.08*r()}}),
  // a page: lifted, turned with a small crackle, laid down
  page:shot(.62,(o,sr,r)=>{puff(o,sr,0,.15,2600,7800,.012,r,.6);puff(o,sr,.07,.40,650,3600,.050,r,.55);puff(o,sr,.10,.34,3200,9000,.020,r,.5);for(let i=0;i<34;i++){const u=r();puff(o,sr,.08+.36*u,.0015+.004*r(),1400+1800*r(),5200+3000*r(),.05*Math.sin(Math.PI*u)**1.2*(.3+r()),r,.1)}puff(o,sr,.43,.055,180,1300,.085,r,.08);knock(o,sr,.435,[[210,.012,.03],[390,.008,.02]],r)}),
  // a coffee capsule of thin metal drops into the machine, and the lever comes down
  pod:shot(.36,(o,sr,r)=>{const tin=(t,k)=>{knock(o,sr,t,[[3150,.0060,.060],[4870,.0045,.045],[7300,.0030,.022],[1720,.0050,.040]],r,k,.02);puff(o,sr,t,.0011,3000,9500,.05*k,r)};tin(0,.85);tin(.030+.008*r(),.45);tin(.050+.008*r(),.25);knock(o,sr,.175,[[610,.012,.12],[1240,.008,.08],[2080,.005,.05],[175,.018,.10]],r);puff(o,sr,.175,.004,700,4200,.09,r)}),
  // coffee into the cup: the fuller, the higher
  pour:shot(1.2,(o,sr,r)=>{const n=.98*sr|0,x=band(n,sr,320,7000,r),m=slow(n,sr,19,r),w=slow(n,sr,6,r),q=.986,q2=.978;let a=0,b=0,c=0,d=0;for(let i=0;i<n;i++){const u=i/n,v=x[i]*smooth(0,.06,u)*smooth(0,.16,1-u)*(.45+.9*m[i]*m[i]+.4*w[i]),f=TAU*mix(760,1740,u**1.2)/sr,y=v*.030+2*q*Math.cos(f)*a-q*q*b,z=v*.022+2*q2*Math.cos(f*2.8)*c-q2*q2*d;b=a;a=y;d=c;c=z;o[i]+=y*.55+z*.30+v*.030}
    for(let i=0;i<80;i++){const u=r();blip(o,sr,.03+.92*u,mix(700,1300,u)*2**(1.6*r()),.030*(.3+r()),40+50*r(),1.5+3*r(),r)}blip(o,sr,1.02,1750,.05,38,2.6,r);blip(o,sr,1.11,1980,.03,42,2.4,r)}),
  // somebody sits down on leather: the cushion gives, breathes out, creaks a little
  sit:shot(1.1,(o,sr,r)=>{puff(o,sr,0,.17,60,360,.26,r,.25);puff(o,sr,.05,.85,240,1500,.055,r,.14);puff(o,sr,.06,.55,1500,4200,.007,r,.2);for(let i=0;i<3;i++){const t0=.12+.22*i+.10*r(),n=(.05+.06*r())*sr|0,f0=62+50*r(),h=430+220*r();let p=0;for(let j=0;j<n;j++){const u=j/n;p+=f0*(1+.5*u)/sr;if(p>=1){p-=1;knock(o,sr,t0+j/sr,[[h,.0042,.030],[h*2.1,.0026,.016]],r,Math.sin(Math.PI*u)**.7)}}}}),
  // a wooden chair takes the weight
  creak:shot(.7,(o,sr,r)=>{knock(o,sr,0,[[105,.030,.20],[210,.020,.12],[470,.010,.05]],r);puff(o,sr,0,.03,90,900,.05,r,.1);let p=0;const n=.26*sr|0,h=510+120*r();for(let j=0;j<n;j++){const u=j/n;p+=(34+46*Math.sin(Math.PI*u*.9))/sr;if(p>=1){p-=1;knock(o,sr,.10+j/sr,[[h,.0060,.045],[h*1.9,.0038,.028],[h*3.4,.0020,.014]],r,(.4+.6*r())*Math.sin(Math.PI*u)**.6)}}}),
  // into the water: it gives way, comes back, and the bubbles follow
  slosh:shot(2.4,(o,sr,r)=>{for(const[t,d,a,lo,hi]of[[0,.75,.17,140,900],[.10,.9,.055,900,3400],[.72,.9,.095,160,1000],[1.30,.8,.045,180,1100]])puff(o,sr,t,d,lo,hi,a,r,.3);for(let i=0;i<150;i++){const u=r()**1.5;blip(o,sr,.06+1.9*u,330*2**(2.4*r()),.05*(1-u)*(.2+r()),16+45*r(),.8+2.5*r(),r)}}),
  // a dog at a trot on a wooden floor: claws, and two tags on the collar
  trot:shot(d=>d+.3,(o,sr,r,d)=>{let t=.02;for(let i=0;t<d;i++){const k=t>d-.35?.6:1;for(const q of[0,.017+.022*r()]){const j=.9+.2*r();knock(o,sr,t+q,[[2250*j,.0028,.060],[3700*j,.0018,.035],[1180*j,.0040,.040],[190,.012,.060]],r,k*(.6+.6*r()));puff(o,sr,t+q,.0012,2500,8000,.028*k,r)}for(let b=0;b<2+r()*2;b++)knock(o,sr,t+.03+.07*r(),r()<.5?TAGS.slice(0,3):TAGS.slice(3),r,k*(.25+.7*r()),.003);t+=.168+.02*(r()-.5)+(i%2?.012:0)}}),
  // feet: on a wooden floor in socks, on planks, on a gravel path. grow: somebody comes nearer
  steps:shot((k,n=1)=>n*.6+.35,(o,sr,r,kind,n=1,grow)=>{let t=.01;for(let i=0;i<n;i++){const a=(grow?mix(.4,1,i/Math.max(1,n-1)):.85+.3*r())*(i%2?.9:1),j=.93+.14*r(),toe=t+.12+.03*r();
      if(kind==='sock'){knock(o,sr,t,[[84*j,.026,.13],[128*j,.020,.14],[204*j,.013,.10],[337*j,.008,.045]],r,a);puff(o,sr,t,.050,140,950,.080*a,r,.15);puff(o,sr,toe,.08,220,1800,.030*a,r,.3)}
      else if(kind==='plank'){knock(o,sr,t,[[92*j,.027,.17],[143*j,.023,.20],[236*j,.016,.17],[418*j,.009,.11],[790*j,.005,.055],[1480*j,.003,.02]],r,a);puff(o,sr,t,.014,260,2600,.12*a,r,.1);knock(o,sr,toe,[[102*j,.022,.12],[176*j,.015,.08],[390*j,.007,.03]],r,a);puff(o,sr,toe-.03,.09,1400,5200,.009*a,r,.5)}
      else{knock(o,sr,t,[[104*j,.016,.05],[176*j,.012,.05]],r,a);for(const[at,m,len,q]of[[t,30,.10,1],[toe+.03,38,.17,.75]])for(let g=0;g<m;g++){const u=r()**1.4,f=1300+3600*r();puff(o,sr,at+len*u,.0009+.0026*r(),f,f*2.1,.055*a*q*(1-.75*u)*Math.exp(bell(r)*.5),r,.12)}puff(o,sr,t,.13,700,4200,.020*a,r,.2);puff(o,sr,toe,.20,700,3800,.014*a,r,.35)}
      t+=.585*(.96+.08*r())}}),
  // and it shakes itself dry
  shake:shot(1.0,(o,sr,r)=>{for(let t=.02;t<.76;t+=.076+.010*r()){const k=Math.sin(Math.PI*clamp(t/.78,.10,.94))**.6;puff(o,sr,t,.050,180,1500,.085*k,r,.25);puff(o,sr,t+.006,.022,1200,5200,.022*k,r,.2);for(let b=0;b<3;b++)knock(o,sr,t+.05*r(),b%2?TAGS.slice(0,3):TAGS.slice(3),r,k*(.3+.4*r()),.003)}}),
  // a camera
  shutter:shot(.2,(o,sr,r)=>{puff(o,sr,0,.010,1200,6000,.10,r,.1);knock(o,sr,0,[[860,.006,.10],[1900,.004,.07],[240,.010,.06]],r);puff(o,sr,.058,.014,900,5000,.08,r,.1);knock(o,sr,.058,[[720,.008,.09],[1600,.005,.06],[200,.012,.06]],r)}),
  // the robin: so many phrases, one after the other
  robin:(r,count=6,voice=0)=>{const sr=32000,o=zeros(sr*(count*.92+.6)|0);let t=.03,last=-1;const v=dice(9173+voice),pitch=.95+.10*v();for(let i=0;i<count;i++){let k;do k=(r()*SONG.length)|0;while(k===last);last=k;const pace=.94+.14*r(),a=.20*(.75+.5*r());for(const s of SONG[k])whistle(o,sr,t+s[0][0]*pace,s.map(p=>[p[0]-s[0][0],p[1]]),pitch*(1+(r()-.5)*.015),pace,a*(.8+.4*r()),r);t+=SONG[k].at(-1).at(-1)[0]*pace+.24+.24*r()}return{sr,ch:[o.slice(0,Math.min(o.length,(t+.1)*sr|0))]}},
  // how a place answers: a furnished room, a tiled one, a garden between trees
  room:(r,sr)=>echo(r,sr,.30,.10,4200,[[.0042,.5],[.0071,-.42],[.0118,.34],[.0163,-.25],[.0229,.18]]),
  tiles:(r,sr)=>echo(r,sr,.85,.26,7800,[[.0031,.6],[.0052,-.52],[.0079,.46],[.0113,-.4],[.0161,.33],[.0207,-.27]]),
  yard:(r,sr)=>echo(r,sr,1.25,.09,3600,[[.021,.5],[.034,-.36],[.055,.42],[.081,-.27],[.118,.22],[.163,-.15]],.030)};
function echo(r,sr=32000,sec,tail,hi,taps,gap=.004){const n=sec*sr|0,m=sr*.00044|0,ch=[0,1].map(c=>{const o=band(n,sr,180,hi,r);for(let i=0;i<n;i++){const t=i/sr;o[i]*=t<gap?0:tail*Math.exp(-6.9*(t-gap)/sec)*Math.min(1,(t-gap)/.006)}for(const[t,a]of taps){const i0=(t*(1+(r()-.5)*.16)+c*.0006)*sr|0;for(let i=0;i<m&&i0+i<n;i++)o[i0+i]+=a*.55*Math.sin(Math.PI*(i+.5)/m)*(i<m/2?1:-.35)}let e=0;for(const v of o)e+=v*v;e=1/Math.sqrt(e);for(let i=0;i<n;i++)o[i]*=e;return o});return{sr,ch}}
export const make=(name,seed,...a)=>SYN[name](dice(seed),...a);
// Loaded as a helper (a worker) this file only makes sounds, so that the picture never waits for them
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope)onmessage=e=>{const{id,job}=e.data,s=make(...job);postMessage({id,...s},s.ch.map(c=>c.buffer))};
// Without a helper (some hosts do not allow one) the page makes them itself, one at a time with a pause between
function workshop(){let w=null,n=0,busy=false;const wait=new Map(),line=[];
  const here=()=>{const j=line.shift();if(!j){busy=false;return}busy=true;setTimeout(()=>{j.ok(make(...j.job));here()},24)},fall=()=>{if(!w)return;w.terminate();w=null;line.push(...wait.values());wait.clear();if(!busy)here()};
  try{w=new Worker(new URL(import.meta.url),{type:'module'});w.onerror=e=>{e.preventDefault?.();fall()};w.onmessage=e=>{const j=wait.get(e.data.id);wait.delete(e.data.id);clearTimeout(late);j?.ok(e.data)}}catch{w=null}
  const late=setTimeout(fall,5000);
  return(...job)=>new Promise(ok=>{const j={job,ok};if(w){wait.set(++n,j);w.postMessage({id:n,job})}else{line.push(j);if(!busy)here()}})}
// ---------- the place
const dB=v=>10**(v/20),HOUR={morning:8.4,day:12.5,golden:18,dusk:19.6,night:22.5};
const curve=k=>x=>{let i=0;while(i<k.length-2&&k[i+1][0]<=x)i++;return mix(k[i][1],k[i+1][1],smooth(k[i][0],k[i+1][0],x))};
const BREEZE=curve([[0,.30],[6,.34],[8.4,.44],[12.5,.74],[16,.72],[18,.56],[19.6,.44],[21,.32],[24,.30]]),BIRDS=curve([[0,0],[5,0],[5.6,.9],[9.2,.9],[10.2,.18],[16,.18],[16.8,1],[20,1],[20.5,0],[24,0]]);
const TUB=[4.52,5.541,.5],FIRE=[3.38,2.24,.32],RAIN=[.36,4.36,1.1],FRIDGE=[-.98,3.4,.7],DECK=[.77,1.86,1],FRONT=[-7.12,4.4,1],TREES=[[9,-3,6.5],[3,14,7],[-15,-4,7],[-13,12,6]];
// How loud, in dB. Measured (web/hear.mjs) so that the garden lies about 20 below the voice of the tour, and the Softub, right beside you, about 10
const LOUD={leaves:-15,firs:-13,wash:-8,bubbles:-12,fizz:-19.5,flame:-11.5,rain:-9.5,hum:-16,robin:-27};
// What a part says. go: while it moves; then: when it gets there. Each is [sound, dB at arm's length]
const SAY={front_door:o=>o?{at:['latch',-12],go:['hinge',-20]}:{go:['hinge',-20],then:['shut',-7]},deck_door:o=>({go:[o?'glassO':'glassS',-13]}),bath_door:()=>({go:['barn',-14]}),fridge:o=>o?{at:['unseal',-18]}:{then:['seal',-17]},fridge_drawer:()=>({go:['drawer',-21]}),freezer:()=>({go:['drawer',-20]}),
  oven:o=>o?{at:['latch',-20],then:['tap',-20]}:{then:['flap',-15]},washer:o=>o?{at:['latch',-16]}:{then:['flap',-14]},dishwasher:o=>o?{at:['tap',-18]}:{then:['flap',-15]},dishrack:()=>({go:['rack',-22]}),pots:o=>o?{at:['tap',-21]}:{then:['tap',-15]},coffee_tables:()=>({go:['rug',-19]}),sofa_bed:()=>({go:['rug',-18]}),
  louvers:()=>({go:['motor',-18]}),softub_cover:()=>({go:['cover',-13]}),blinds:()=>({go:['shade',-17]}),shower_water:()=>({at:['tap',-19]}),fire:o=>o?{at:['ignite',-11]}:{}};
const PACE={softub_cover:.7,louvers:.55,sofa_bed:.7,blinds:.6,fire:1.4},full=n=>1/(PACE[n]||1.1);      // as in house.js: parts of the way a second
// what is made at the start, in this order: [name, how many, sound, how long]
const SHELF=[['leaves',1],['firs',1],['robin'],['latch',2],['hinge',2,'hinge',full()],['shut',2],['click',5],['wash',1],['bubbles',1],['fizz',1],['flame',1],['ignite',2],['cover',2,'cover',full('softub_cover')],['motor',2,'motor',full('louvers')],['glassO',2,'glass',full(),false],['glassS',2,'glass',full(),true],['yard',1],['room',1],['shower',1],['hum',1],['tiles',1],
  ['barn',2,'barn',full()],['unseal',2],['seal',2],['drawer',2,'drawer',full()],['tap',3],['flap',2],['rack',2,'rack',full()],['rug',1,'rug',full()],['shade',2,'shade',full('blinds')],['drip',5],
  ['flip',1],['sit',2],['drop',1],['page',2],['pod',1],['pour',1],['trot',1,'trot',3.9],['trot2',1,'trot',1.9],['sock',4,'steps','sock'],['plank',4,'steps','plank'],['descent',1,'steps','plank',9],['arrive',1,'steps','gravel',4,true],['shake',1],['shutter',2],['creak',2],['slosh',1]];
const HERE=[0,0,0];      // the place of a sound that is with the visitor
const LO=[-7.09,-.04,-.5],HI=[.70,8.29,2.75],far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const between=(a,b)=>{let t0=0,t1=1;for(let i=0;i<3;i++){const d=b[i]-a[i];if(Math.abs(d)<1e-6){if(a[i]<LO[i]||a[i]>HI[i])return 0;continue}const u=(LO[i]-a[i])/d,v=(HI[i]-a[i])/d;t0=Math.max(t0,Math.min(u,v));t1=Math.min(t1,Math.max(u,v))}return t1>t0?(t1-t0)*far(a,b):0};      // metres of house on the way from a to b
const zone=p=>p[1]>4.1&&p[1]<5.75&&p[0]>-1.67&&p[0]<.7?'bath':p[1]>5.08&&p[0]<-3.25?'king':p[1]>5.4&&p[0]>-3.25&&p[0]<.7?'queen':'open';
// st: the stage. tour: the player, if there is one. ctx, get: only for tests, a sound card that is not there and a workshop that answers at once
// Whatever goes wrong in here, the picture and the voice go on without it
export function makeSound(...a){try{return place(...a)}catch(e){console.warn('no sound',e);const no=()=>{};return{on:false,shelf:{},act:[],set:no,toggle:no,withTour:no,tick:no,button:no}}}
function place(st,{tour=null,ctx:test=null,get=null,seed=(Math.random()*4e9)>>>0,speaks=()=>tour.on&&!tour.quiet}={}){
  const r=dice(seed),H=st.H,shelf={},act=new Set(),beds={};let ctx=test,make1=get,nest=[],on=false,no=false,out,duck,hall={},timer=0,acc=9,ear=null,sang=0,stood=0,down=1,drops=[],clicked=-9;
  const wob=[r()*9,r()*9,r()*9,r()*9],gust=t=>clamp(.5+.23*Math.sin(t*.557+wob[0])+.17*Math.sin(t*1.031+wob[1])+.11*Math.sin(t*1.713+wob[2])+.07*Math.sin(t*2.9+wob[3]));      // the wind comes and goes and never the same way twice
  const buf=s=>{const b=ctx.createBuffer(s.ch.length,s.ch[0].length,s.sr);s.ch.forEach((c,i)=>b.getChannelData(i).set(c));return b},set=(q,v,t)=>{if(q.to!==undefined&&Math.abs(v-q.to)<=Math.abs(q.to)*.004+1e-7)return;q.to=v;t?q.setTargetAtTime(v,ctx.currentTime,t):q.setValueAtTime(v,ctx.currentTime)};
  // the way from a sound to the ear: how loud, how muffled, how far to the left or right
  const chain=(into,S,wet)=>{const g=ctx.createGain(),f=ctx.createBiquadFilter(),p=ctx.createStereoPanner?.();g.gain.value=0;f.type='lowpass';f.Q.value=.5;f.frequency.value=9000;g.connect(f);const e=p?f.connect(p):f;e.connect(into);let w=null;if(wet){w=ctx.createGain();w.gain.value=wet[1];e.connect(w);if(hall[wet[0]])w.connect(hall[wet[0]])}return{g,f,p,S,off(){e.disconnect();w?.disconnect();f.disconnect();g.disconnect()}}};
  const val=k=>st.val(k),open=n=>val('p:'+n),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
  // walls, doors, roof: 0 nothing in the way, 1 all closed
  const wall=(S,e)=>{const p=e.p,lift=.92*(1-val('roof')),din=S&&st.inHouse(S),gap=(v,d,k)=>v*k/(1+far(p,d)/2.2),leak=back=>1-(1-lift)*(1-gap(open('deck_door'),DECK,.85))*(1-gap(open('front_door'),FRONT,back?.4:.85))*(1-e.pane);
    if(!din)return mix(S?Math.min(.62,between(p,S)*.17*(1-lift)):0,.93*(1-leak(S&&S[0]>.7)),e.inn);
    const a=zone(S),b=zone(p),rooms=a===b?0:a==='bath'||b==='bath'?.36+.42*open('bath_door'):.52;return mix(.93*(1-leak(false)),rooms,e.inn)};
  const aim=(c,level,t,o={})=>{const e=ear,m=c.S===HERE?0:wall(c.S,e);let g=level*(1-.56*m),cut=17000*(1-m)**3+480,pan=0;if(c.S&&c.S!==HERE){const v=c.S.map((q,i)=>q-e.p[i]),d=Math.hypot(...v)||1e-3,ref=c.ref||1.2;g*=(ref/Math.max(ref,d*e.lens))**(c.roll||.85);cut*=1/(1+Math.max(0,d-6)*.02);pan=cl((v[0]*e.right[0]+v[1]*e.right[1])/d,-1,1)*.78*smooth(.1,1.4,d)}
    if(o.cut)cut=Math.min(cut,o.cut);set(c.g.gain,Math.max(g,(o.least||0)*level),t);set(c.f.frequency,cl(cut,200,17000),t);if(c.p)set(c.p.pan,pan,t)};
  // one long sound out of a short one: pieces start anywhere in it, run a little slower or faster and melt into each other, so nothing ever comes round again
  const UP=new Float32Array(33).map((_,i)=>Math.sin(i/32*Math.PI/2)),DOWN=UP.slice().reverse();
  const cloud=(name,into)=>{let end=0;return{run(need){const b=shelf[name]?.[0],now=ctx.currentTime;if(!need||!b||end-now>3)return;const first=end<now+2.1,t=first?now+.02:end-2,up=first?.7:2,rate=.955+.09*r(),len=b.duration/rate*(.74+.24*r()),s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.loop=true;s.playbackRate.value=rate;g.gain.value=0;g.gain.setValueCurveAtTime(UP,t,up);g.gain.setValueCurveAtTime(DOWN,t+len-2,2);s.connect(g).connect(into);s.start(t,r()*b.duration);s.stop(t+len+.02);s.onended=()=>g.disconnect();end=t+len}}};
  // one short sound. from: where in it to begin (a door that is already half open)
  const hit=(name,S,level,{at=0,from=0,wet,buffer,ref=1.2,roll,least}={})=>{const B=buffer?[buffer]:shelf[name];if(!B?.length||!ear)return null;let i=r()*B.length|0;if(B.length>1&&i===B.last)i=(i+1)%B.length;B.last=i;const b=B[i],s=ctx.createBufferSource(),rate=buffer?1:.965+.07*r(),lv=dB(level+2)/(b.top||1)*(.88+.24*r()),c=chain(duck,S,wet||(S===HERE?ear.inn>.5?['room',.4]:null:st.inHouse(S)?[zone(S)==='bath'?'tiles':'room',.5]:null));
    s.buffer=b;s.playbackRate.value=rate;const e=ctx.createGain();s.connect(e).connect(c.g);Object.assign(c,{name,ref,roll,level:lv,least:least??(st.C.mode==='film'?.3:0)});aim(c,lv,0,c);const t=ctx.currentTime+Math.max(0,at)+.004;s.start(t,from);act.add(c);s.onended=()=>{act.delete(c);c.off()};c.fade=q=>{e.gain.setTargetAtTime(0,ctx.currentTime,q);try{s.stop(ctx.currentTime+q*6)}catch{}};return c};
  // ---- what happens in the house: doors, lamps, water, fire
  const spot={},where=n=>spot[n]??=(()=>{const ns=st.house.partsOf(n),b=H.parts.filter(p=>ns.includes(p.node));if(n==='fire'||!b.length)return n==='fire'?FIRE:n==='louvers'?[3.1,2.36,2.08]:null;const lo=[0,1,2].map(i=>Math.min(...b.map(p=>p.lo[i]))),hi=[0,1,2].map(i=>Math.max(...b.map(p=>p.hi[i])));return lo.map((v,i)=>(v+hi[i])/2)})();
  const parts=st.house.partNames.map(n=>({n,k:n==='fire'?'fire':'p:'+st.house.partsOf(n)[0],v:null,dir:0,now:[]})),lamps=Object.values(H.lamps).map(l=>({l,on:l.on}));
  const panes=H.parts.filter(p=>/^blind_/.test(p.node)).map(p=>p.lo.map((v,i)=>(v+p.hi[i])/2)),blind=()=>[...panes].sort((x,y)=>far(x,ear.p)-far(y,ear.p))[0];
  const moves=()=>{for(const w of parts){const v=val(w.k),d=w.v===null?0:v-w.v,film=st.C.mode==='film';w.v=v;if(!d){if(w.dir&&ctx.currentTime-w.t>.15){w.dir=0;w.now=[]}continue}w.t=ctx.currentTime;
      if(Math.abs(d)>.5){w.dir=0;w.now=[];if(film||!SAY[w.n])continue;const q=SAY[w.n](d>0),z=q.then||q.at||q.go,S=w.n==='blinds'?blind():where(w.n);if(S&&z)hit(z[0],S,z[1]);continue}      // at once: a cut in the film, or a visitor who wants no movement
      const dir=Math.sign(d);if(dir===w.dir)continue;for(const c of w.now)if(c)c.fade(.03);w.dir=dir;const S=w.n==='blinds'?blind():where(w.n),q=SAY[w.n]?.(dir>0);if(!q||!S)continue;const all=full(w.n),left=(dir>0?1-v:v)*all,done=all-left;
      w.now=[q.at&&done<.25&&hit(...q.at.slice(0,1),S,q.at[1]),q.go&&left>.12&&hit(q.go[0],S,q.go[1],{from:done>.12?done:0}),q.then&&hit(q.then[0],S,q.then[1],{at:Math.max(0,left-.03)})];
      if(w.n==='shower_water'&&dir<0)for(let i=0,t=ctx.currentTime+1;i<8;i++)drops.push(t+=.22+.16*i*(.6+.8*r()))}
    let n=0;const same=new Set();for(const w of lamps){const l=w.l;if((l.on>0)!==(w.on>0)&&Math.abs(l.on-l.v)>.02&&n<3&&(n?!same.has(l.ch):ctx.currentTime-clicked>.21)){hit('click',st.M(l.g.getWorldPosition(new st.T.Vector3())),-13,{at:n?n*.06+.05*r():0});clicked=ctx.currentTime;same.add(l.ch);n++}w.on=l.on}
    while(drops.length&&drops[0]<=ctx.currentTime){drops.shift();if(ear&&zone(ear.p)==='bath'&&ear.inn>.5&&open('shower_water')<.02)hit('drip',[RAIN[0]+.2*r(),RAIN[1]+.2*r(),.05],-24,{wet:['tiles',1.3]})}};
  // ---- the voice of the tour: how long until it speaks, or how long it still does
  const talk=new WeakMap(),lines=P=>{let o=talk.get(P);if(!o){o=[];for(const w of P.W){const b=o.at(-1);if(b&&w.a-b[1]<1.3)b[1]=w.b;else o.push([w.a,w.b])}talk.set(P,o)}return o};
  const silence=()=>{if(!tour||tour.i<0||!speaks())return 99;const P=tour.PLAN[tour.i],s=tour.s,L=lines(P);for(const[a,b]of L){if(s<a-.3)return a-.3-s;if(s<b+.1)return 0}return P.len-s+(lines(tour.PLAN[tour.i+1]||P)[0]?.[0]||0)};
  // ---- a robin: a few phrases from the top of a tree, then a long rest. Now and then another one answers from the far side of the house
  const hatch=()=>make1('robin',(r()*4e9)>>>0,2+(r()*3|0),r()*3|0).then(s=>nest.push(crest(buf(s)))),robin=(tree=r()*TREES.length|0,off=0,at=0)=>{const b=nest.shift();hatch();if(b)hit('robin',TREES[tree],LOUD.robin-off,{buffer:b,at,wet:['yard',off?.9:.55],ref:7,roll:.7,least:0});return b?.duration||0};
  const sing=h=>{const now=ctx.currentTime;if(now<sang)return;const free=!tour||tour.i<0||!speaks();if(!free||r()>=BIRDS(h)||wall(null,ear)>.8){sang=now+2;return}const tree=r()*4|0,sec=robin(tree);if(sec&&r()<.4)robin((tree+2)%4,7,sec*(.6+.35*r())+.2);sang=now+9+16*r()};
  // ---- what the story asks for at a moment of its own: [when, 'robin', which tree], [when, 'ear', how much of everything (1 as always, less: it hushes, more: the ear opens), seconds] or [when, a sound, dB, where (left out: with the visitor)]
  let told=null,told_s=0,calm=1,slowly=.4;const story=()=>{const P=tour&&tour.i>=0?tour.PLAN[tour.i]:null,s=P?tour.s:0;if(P!==told||s<told_s-.5||s>told_s+1.5){const next=P!==told&&s<.5;told=P;told_s=next?-1:s;calm=1;slowly=.4;if(!next){for(const c of P?.cue||[])if(c.t<=s&&c.n==='ear')calm=c.a[0];return}}
    for(const c of P?.cue||[])if(c.t>told_s&&c.t<=s&&tour.on){if(c.n==='robin')robin(...c.a);else if(c.n==='ear'){calm=c.a[0];slowly=(c.a[1]||1)/3}else hit(c.n,c.a[1]||HERE,c.a[0]-(!speaks()&&lines(P).some(([a,b])=>c.t+.6>a-.3&&c.t<b+.1)?11:0))}told_s=s};      // made for a moment under the voice: without the voice it would be too loud
  let seat='';const seated=()=>{const n=st.C.seat||'';if(n!==seat&&n)hit(...(/softub/i.test(n)?['slosh',HERE,-13]:/sofa|bed|bench/i.test(n)?['sit',HERE,-18]:/stool/i.test(n)?['tap',HERE,-22]:['creak',HERE,-20]));seat=n};      // you sit down
  // ---- on foot, when a visitor walks through the house: a step about every 65 cm. In socks inside, no shoes in this house
  let trod=null,gone=0,trodden=-9;const tread=()=>{const C=st.C,p=C.p,q=trod;trod=[...p];if(!q||C.seat||C.mode!=='walk'&&C.mode!=='fly')return void(gone=0);const d=Math.hypot(p[0]-q[0],p[1]-q[1]),h=p[2]-(st.map?.floorAt?.(p[0])||0);if(d>1.2||h<1.35||h>1.75)return void(gone=0);gone+=d;
    if(gone>.64&&ctx.currentTime-trodden>.37){gone=0;trodden=ctx.currentTime;if(st.inHouse(p))hit('sock',HERE,-27);else hit('plank',HERE,-25)}};
  const crest=b=>{let m=0;for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i++){const a=d[i]<0?-d[i]:d[i];if(a>m)m=a}}b.top=m;return b};
  // ---- once for every sound card
  function wire(){out=ctx.createGain();out.gain.value=0;out.connect(ctx.destination);duck=ctx.createGain();duck.connect(out);
    for(const k of['room','tiles','yard']){const c=ctx.createConvolver();c.normalize=false;c.connect(duck);hall[k]=c}
    const bed=(k,S,o={})=>{const c=chain(duck,S);Object.assign(c,o);beds[k]={c,cloud:cloud(o.from||k,c.g)}};
    bed('leaves');bed('firs');for(const k of['wash','bubbles','fizz'])bed(k,TUB,{ref:1,roll:.8});bed('flame',FIRE,{ref:.9,roll:.95});bed('rain',RAIN,{from:'shower',ref:.9,roll:.7});bed('hum',FRIDGE,{ref:.8,roll:1});
    make1??=workshop();for(const[k,n,name=k,...a]of SHELF)if(k==='robin'){hatch();hatch()}else for(let i=0;i<n;i++)make1(name,(r()*4e9)>>>0,...hall[k]?[ctx.sampleRate]:a).then(s=>{const b=buf(s);if(hall[k]){hall[k].buffer=b;return}(shelf[k]??=[]).push(beds[k]||k==='shower'?b:crest(b))})}
  // ---- follows the camera, 25 times a second while it moves, 9 times when it stands
  function follow(dt){const C=st.C,p=C.p,l=C.l,x=l[0]-p[0],y=l[1]-p[1],n=Math.hypot(x,y),now=ctx.currentTime,cut=!ear||far(p,ear.p)>1.1,inn=st.inHouse(p)?1:0,t=cut?.045:.11,h0=st.house.state.time,h=typeof h0==='number'?(h0%24+24)%24:HOUR[h0]??12;
    const pane=.40/(1+Math.max(0,Math.min(...panes.map(w=>far(p,w)))-.5)/1.3),e={p,pane,right:n>1e-3?[y/n,-x/n]:ear?.right||[0,-1],inn:cut?inn:ear.inn+(inn-ear.inn)*Math.min(1,dt*5),lens:C.mode==='film'||C.mode==='near'?cl(Math.tan(C.f*Math.PI/360)/.5,.4,1)**.6:1};ear=e;
    const g=gust(now),w=BREEZE(h),wet=H.waters?.wT.value.y||0,sit=smooth(1.25,.55,Math.hypot(p[0]-TUB[0],p[1]-TUB[1]))*smooth(1.75,1.15,p[2]),low=17000*(1-sit)**2+950,fire=val('fire'),rain=val('p:shower_water');
    const bed=(k,level,o)=>{const b=beds[k];if(level>1e-5||b.c.g.gain.to>1e-5)aim(b.c,level,t,o);b.cloud.run(level>1e-5)};
    bed('leaves',dB(LOUD.leaves)*w*(.26+.92*g**1.5),{cut:3300+6500*g});bed('firs',dB(LOUD.firs)*w*(.42+.8*g),{cut:430+720*g*(.6+.6*w)});
    bed('wash',dB(LOUD.wash)*wet**1.4*(1-.12*sit),{cut:low});bed('bubbles',dB(LOUD.bubbles)*wet**2*(1-.45*sit),{cut:low*1.25});bed('fizz',dB(LOUD.fizz)*wet**2.4*(1-.85*sit),{});
    bed('flame',dB(LOUD.flame)*fire**1.3);bed('rain',dB(LOUD.rain)*rain**1.2);bed('hum',dB(LOUD.hum)*(1+.5*open('fridge_left')),{cut:700+2200*open('fridge_left')});
    for(const c of act)aim(c,c.level,t,c);
    story();const q=(silence()>0?1:.25)*(tour?.on?calm:1);if(q!==down){set(duck.gain,q,calm!==1?slowly:q<down?.075:.34);down=q}sing(h)}
  const state=()=>ctx?.state,wake=()=>{if(on&&ctx&&!test&&!document.hidden&&ctx.state!=='running')ctx.resume().catch(()=>{})};
  const api={get on(){return on},get ctx(){return ctx},get ear(){return ear},get out(){return out},get shelf(){return shelf},beds,act,state,
    // must be called inside a tap: a phone lets a page make sound only then. One sound card for the whole visit
    set(v){try{turn(v)}catch(e){fail(e)}},
    // the visitor's own word counts: who turned it off does not get it back with the next chapter
    toggle(){no=on;api.set(!on)},withTour(){if(!no)api.set(true)},
    tick(dt){if(!on||!ctx||!test&&ctx.state!=='running')return;acc+=dt;if(ear){moves();seated();tread()}const C=st.C,at=C.p[0]*3+C.p[1]*7+C.p[2]*11+C.l[0]*13+C.l[1]*17+C.f*.05;if(acc>=(at===stood?.11:.04)){follow(Math.min(acc,.3));acc=0;stood=at}}};
  const fail=e=>{console.warn('sound off',e);on=false;no=true;try{ctx?.suspend()?.catch(()=>{})}catch{}show()};
  const turn=v=>{v=!!v;if(v===on)return wake();on=v;clearTimeout(timer);
    if(on){if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A){on=false;return}ctx=new A();const b=ctx.createBufferSource();b.buffer=ctx.createBuffer(1,1,22050);b.connect(ctx.destination);b.start()}if(!out)wire();wake();acc=9;ear=null;for(const w of parts)w.v=null;for(const w of lamps)w.on=w.l.on;trod=null;out.gain.cancelScheduledValues(ctx.currentTime);out.gain.setTargetAtTime(1,ctx.currentTime+.02,.45)}
    else if(ctx){out.gain.cancelScheduledValues(ctx.currentTime);out.gain.setTargetAtTime(0,ctx.currentTime,.10);if(!test)timer=setTimeout(()=>{if(!on)ctx.suspend().catch(()=>{})},700)}
    show()};
  // ---- the button, under plus and minus
  let btn=null;const show=()=>{if(!btn)return;btn.setAttribute('aria-pressed',on);btn.querySelector('.w').style.display=on?'':'none';btn.querySelector('.x').style.display=on?'none':''};
  api.button=box=>{btn=document.createElement('button');btn.id='snd';btn.type='button';btn.setAttribute('aria-label','Sounds of the place');btn.title='Sounds of the place';btn.style.cssText='display:grid;place-items:center;padding:0';
    btn.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.6v4.8h3.4l4.6 3.9V5.7L7.4 9.6z" fill="currentColor"/><path class="w" d="M15.3 9.2a4 4 0 0 1 0 5.6M17.9 6.7a7.5 7.5 0 0 1 0 10.6"/><path class="x" d="m16 9.7 4.6 4.6m0-4.6L16 14.3"/></svg>';btn.onclick=()=>api.toggle();box.append(btn);show();
    document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend().catch(()=>{});else wake()});addEventListener('jr-lost',()=>{no=true;ctx?.suspend().catch(()=>{})});for(const n of['pointerup','touchend','keydown'])addEventListener(n,wake,{passive:true});return btn};
  st.on({tick:dt=>{try{api.tick(dt)}catch(e){fail(e)}}});return api}
