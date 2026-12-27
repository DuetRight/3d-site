// tour.js: the page's engine: draws the model, plays the narrated tour, lets people look around on their own.
import{start}from'./main.js';import{makeTools}from'./tools.js';import{makeStory}from'./story.js';import{V3,lerp,clamp,smooth}from'./base.js';
const $=s=>document.querySelector(s),Q=new URLSearchParams(location.search);
const brand=document.documentElement.dataset.brand,THEME={junction:{pill:'#1E3329',pillInk:'#FBF3E4',line:'#FFFDF6',accent:'#C66B47',gold:'#F0B95A',dip:'#14241d',head:'"Space Grotesk",Inter,"Helvetica Neue",Arial,sans-serif'},duetright:{pill:'#0F3438',pillInk:'#FDF9F2',line:'#FFFDFA',accent:'#FF8A3D',gold:'#FFBB2F',dip:'#0b2629',head:'Inter,"Helvetica Neue",Arial,sans-serif'}}[brand];
const stage=$('#stage'),gl=$('#gl'),ov=$('#ov'),cap=$('#cap'),go=$('#go'),still=matchMedia('(prefers-reduced-motion: reduce)');
const small=!Q.has('film')&&matchMedia('(max-width:760px),(pointer:coarse)').matches;
let own=0;let A,TL,story,times,W=1,H=1,res=1;

// ---------- sound: one audio context, woken by the first tap
const snd={ctx:null,buf:new Map,voice:null,loops:[],on:true,vol:null,
 wake(){try{this.ctx??=new(window.AudioContext||window.webkitAudioContext)();this.ctx.resume?.();if(!this.vol){this.vol=this.ctx.createGain();this.vol.connect(this.ctx.destination)}}catch{this.ctx=null}},
 get(n){if(!this.buf.has(n))this.buf.set(n,fetch(`./snd/${n}.mp3`).then(r=>{if(!r.ok)throw new Error(n);return r.arrayBuffer()}).then(b=>new Promise((y,e)=>this.ctx.decodeAudioData(b,y,e))).catch(()=>null));return this.buf.get(n)},
 play(b,v=1,loop=false,at=0,off=0){if(!this.ctx||!b)return null;const s=this.ctx.createBufferSource(),g=this.ctx.createGain();s.buffer=b;s.loop=loop;const t=this.ctx.currentTime+at;if(loop){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.7)}else g.gain.value=v;s.connect(g);g.connect(this.vol);s.start(t,off);return{s,g,t0:t-off}},
 end(x,f=.12){if(!x)return;try{const t=this.ctx.currentTime;x.g.gain.cancelScheduledValues(t);x.g.gain.setValueAtTime(x.g.gain.value,t);x.g.gain.linearRampToValueAtTime(0,t+f);x.s.stop(t+f+.02)}catch{}}};

// ---------- cameras
const P=q=>TL.at(q),pose={c:new V3,l:new V3,f:40};
const setPose=(c,l,f)=>{pose.c.copy(c);pose.l.copy(l);pose.f=f};
const lens=f=>{const a=W/H,k=Math.tan(f*Math.PI/360)*Math.max(1,Math.min(1.75,1.55/a));return Math.atan(k)*360/Math.PI};
const VIEWS={dock:{n:'The dock',l:innerWidth<innerHeight?[8,-9,4]:[4,2,4],r:50,az:-164,el:7,f:46,s:0,min:22,max:420},boat:{n:'The boat',l:{b:[0,0,3.2]},r:44,az:-62,el:11,f:38,s:0,rel:1,min:16,max:200},under:{n:'Under the boat',l:{b:[7,0,.4]},r:26,az:-14,el:4.5,f:38,s:0,rel:1,clear:1,min:15,max:80},bay:{n:'Out on the bay',l:{b:[2,0,4]},r:60,az:158,el:13,f:42,s:1500,rel:1,run:1,min:18,max:700},city:{n:'Downtown',l:[3200,1700,60],r:1150,az:-152,el:4.2,f:40,s:2500,min:200,max:2600},pier:{n:'Pier 50',l:[3070,1330,6],r:130,az:-118,el:16,f:44,s:1e9,min:40,max:600}};
const free={v:'dock',r:50,az:-164,el:7,tr:50,taz:-164,tel:7,hour:17.4,s0:0,clear:0};
const view=(k,snap)=>{const v=VIEWS[k];free.v=k;free.tr=v.r;free.taz=v.az;free.tel=v.el;if(snap||1){free.r=v.r*(snap?1:1.12);free.az=v.az+(snap?0:4);free.el=v.el}free.t0=A.S.time;dip=1;document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===k));need()};
const freePose=dt=>{const v=VIEWS[free.v],k=still.matches?1:1-Math.exp(-dt*7);free.r=lerp(free.r,free.tr,k);free.az=lerp(free.az,free.taz,k);free.el=lerp(free.el,free.tel,k);const S=A.S;S.boatS=v.run?v.s+(still.matches?0:((S.time-free.t0)*14.4)%900):Math.min(v.s,A.route.len);S.wake=null;S.trail=null;S.flip=0;S.tide=.2*Math.sin(S.time*.05);S.hour=free.hour;S.clear=lerp(S.clear,v.clear?1:0,k);
 A.ship.updateMatrixWorld();A.place();A.ship.updateMatrixWorld();const l=P(v.l),h=v.rel?A.ship.rotation.y:0,a=free.az*Math.PI/180+h,e=free.el*Math.PI/180;const c=new V3(l.x+Math.cos(a)*Math.cos(e)*free.r,l.y+Math.sin(e)*free.r,l.z-Math.sin(a)*Math.cos(e)*free.r);c.y=Math.max(c.y,A.S.tide+1.2);setPose(c,l,v.f)};

// ---------- the tour
let tour=null,dip=0,dirty=true;const need=()=>{dirty=true};
const stops=()=>story.filter(s=>!s.only||s.only===brand);
function shot(p,k,out){const f=q=>P(q);const e=still.matches?0:k;out.c.copy(f(p.c));out.l.copy(f(p.l));if(p.c2){out.c.lerp(f(p.c2),e)}if(p.l2)out.l.lerp(f(p.l2),e);out.f=p.f2?lerp(p.f,p.f2,e):p.f;return out}
const from={c:new V3,l:new V3,f:40},to={c:new V3,l:new V3,f:40};
function clock(){const T=tour;if(!T)return 0;if(T.test!=null)return T.test;if(T.v&&snd.ctx&&snd.ctx.state==='running'){const lag=Math.min(.25,snd.ctx.outputLatency||snd.ctx.baseLatency||0);return Math.max(0,snd.ctx.currentTime-T.v.t0-lag)}return T.t}
async function playStop(i,ph=0){const T=tour;if(!T)return;const L=stops();if(i>=L.length){finish();return}snd.end(T.v);T.v=null;T.i=i;T.ph=-1;T.wait=true;T.min=ph;const st=L[i],n=story.indexOf(st)+1,tm=times[n];T.tm=tm;T.t=ph?tm[ph][0]-.25:0;mark();
 const id=T.id=Symbol();if(snd.ctx){const b=await Promise.race([snd.get('v'+n),new Promise(r=>setTimeout(()=>r(null),9000))]);if(tour!==T||T.id!==id)return;if(L[i+1])snd.get('v'+(story.indexOf(L[i+1])+1));if(b)T.v=snd.play(b,1,false,.06,T.t);T.voice=!!b;for(const p of st.p)for(const s of p.sfx||[])snd.get(s[0])}
 T.wait=false;need()}
function phrase(st,k){const T=tour,p=st.p[k],old=T.ph;T.ph=k;T.enter=clock();TL.set(p.do);cap.textContent=p.x;cap.classList.remove('hint');T.p=p;const cut=p.cut||old<0||still.matches;T.cut=cut;if(cut){if(old>=0||T.i>=0)dip=1}else{from.c.copy(pose.c);from.l.copy(pose.l);from.f=pose.f}
 for(const l of T.loops)if(!(p.sfx||[]).some(s=>s[3]&&s[0]===l.n))snd.end(l.x,.8);T.loops=T.loops.filter(l=>(p.sfx||[]).some(s=>s[3]&&s[0]===l.n));
 if(T.test==null)for(const[n,at,v,loop]of p.sfx||[]){const have=T.loops.find(l=>l.n===n);if(have){have.x?.g.gain.linearRampToValueAtTime(v*.55,snd.ctx.currentTime+.6);continue}const d=T.tm[k][1]-T.tm[k][0];if(snd.ctx)snd.get(n).then(b=>{if(tour!==T||T.ph!==k)return;const x=snd.play(b,v*.55,!!loop,Math.max(0,at*d-(clock()-T.enter)));if(loop)T.loops.push({n,x});else T.fx.push(x)})}}
function tourFrame(dt){const T=tour,S=A.S,L=stops(),st=L[T.i],tm=T.tm;if(T.wait||T.paused)dt=0;T.t+=dt;const t=clock();T.t=T.v?t:T.t;const n=st.p.length;let k=0;for(let i=0;i<n;i++)if(t>=tm[i][0]-.3)k=i;k=Math.max(k,T.min||0);if(k!==T.ph)phrase(st,k);
 if(T.test==null&&t>=tm[n]&&!T.wait){playStop(T.i+1);return}
 const p=T.p,t0=tm[k][0]-.3,t1=k+1<n?tm[k+1][0]-.3:tm[n],full=t1-t0,d=tm[k][1]-tm[k][0],u=Math.max(0,t-t0),x=clamp(u/full),e=smooth(0,1,x);
 S.hour=p.h;S.flip=p.flip||0;S.clear=lerp(S.clear,p.clear||0,T.cut&&u<.05||T.test!=null?1:1-Math.exp(-(dt||.016)*5));S.tide=p.tide?lerp(p.tide[0],p.tide[1],smooth(.05,.95,clamp(u/(d+.6)))):0;
 S.wake=null;S.trail=null;S.boatS=p.run!=null?p.run+14.4*(still.matches?0:u):p.s?lerp(p.s[0],p.s[1],smooth(0,1,clamp(u/(d+.9)))):0;if(st.id==='tide'||!S.boatS)S.trail=0;
 A.place();A.ship.updateMatrixWorld();shot(p,lerp(x,e,.6),to);const b=T.cut?1:smooth(0,1,clamp(u/1.7));if(b<1){to.c.lerpVectors(from.c,to.c.clone(),b);to.l.lerpVectors(from.l,to.l.clone(),b);to.f=lerp(from.f,to.f,b)}setPose(to.c,to.l,to.f);T.u=Math.max(0,u-.3);T.d=d;
 // dip to dark just before a jump to another place
 const nx=k+1<n?st.p[k+1].cut:true;if(nx&&!still.matches&&t1-t<.22&&(k+1<n||T.i+1<L.length))dip=Math.max(dip,1-(t1-t)/.22);
 bar.style.transform=`scaleX(${(T.i+clamp(t/tm[n]))/L.length})`}
const bar=$('#bar');
function mark(){document.querySelectorAll('[data-stop]').forEach(b=>{const on=!!tour&&+b.dataset.stop===tour.i;b.setAttribute('aria-current',on?'step':'false')})}
// inside another page's frame: that page shows the loading words, and its own Close and Back lead out
const inside=self!==top,tell=(ews,pct)=>{if(inside)parent.postMessage({ews,pct},'*')};
const FILES=36;let loading=0;if(inside){const said=()=>tell('loading',Math.min(95,Math.round(performance.getEntriesByType('resource').length/FILES*100)));said();loading=setInterval(said,300);document.querySelectorAll('a[target=_top].draft').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();tell('close')}))}
let home=0,guard=0,pushed=false;
function begin(i=0,ph=0){if(!A||!story)return;snd.wake();if(tour){tour.loops.forEach(l=>snd.end(l.x));tour.loops=[];tour.min=0;resume();playStop(i,ph);return}
 home=scrollY;tour={i,ph:-1,t:0,loops:[],fx:[],v:null,wait:true,keep:{...free}};document.body.classList.add('touring');go.hidden=true;$('#stop').hidden=$('#pause').hidden=false;
 try{history.scrollRestoration='manual';if(!inside){history.pushState({tour:1},'');pushed=true}}catch{pushed=false}
 guard=performance.now()+900;const r=$('#watch').getBoundingClientRect();tour.y=Math.max(0,Math.min(document.documentElement.scrollHeight-innerHeight,scrollY+r.top-(innerHeight>r.height?Math.min(16,(innerHeight-r.height)/2):0)));tour.here=Math.abs(scrollY-tour.y)<4;scrollTo({top:tour.y,behavior:still.matches?'auto':'smooth'});
 if(snd.ctx)snd.get('harbor').then(b=>{if(tour&&!tour.sea)tour.sea=snd.play(b,.20,true)});playStop(i,ph)}
function end(how){if(!tour)return;const T=tour;tour=null;snd.end(T.v);snd.end(T.sea,.6);T.loops.forEach(l=>snd.end(l.x,.4));T.fx.forEach(x=>snd.end(x,.2));if(snd.ctx&&snd.ctx.state==='suspended')snd.ctx.resume?.();TL.clear();Object.assign(free,T.keep);A.S.clear=0;A.S.dim=0;dip=1;document.body.classList.remove('touring');go.hidden=false;$('#stop').hidden=$('#pause').hidden=true;pauseUI(false);cap.textContent=how==='done'?'That was the tour. Look around on your own, or start it again.':HINT;cap.classList.add('hint');mark();bar.style.transform='scaleX(0)';
 if(pushed&&how!=='back'){pushed=false;try{own++;setTimeout(()=>own=0,1000);history.back()}catch{own--}}pushed=false;if(how==='button'||how==='esc'||how==='back'){const y=home,b=()=>{if(!tour&&Math.abs(scrollY-y)>2)scrollTo({top:y,behavior:'auto'})};setTimeout(b,30);setTimeout(b,220)};need()}
const finish=()=>end('done');
const pauseUI=on=>{$('#pause').textContent=on?'Go on':'Pause'};
function pause(){if(!tour||tour.paused)return;tour.paused=true;snd.ctx?.suspend?.();pauseUI(true)}function resume(){if(!tour?.paused)return;tour.paused=false;snd.ctx?.resume?.();pauseUI(false)}
const HINT=small?'Swipe sideways to turn. Pinch or use + and \u2212 to zoom.':'Drag to turn. Ctrl and the wheel, or + and \u2212, to zoom.';

// ---------- draw
const oc=ov.getContext('2d');
function size(){const r=stage.getBoundingClientRect(),d=Q.has('film')?devicePixelRatio:Math.min(devicePixelRatio||1,small?1.75:2)*res;W=Math.max(1,r.width);H=Math.max(1,r.height);A.size(W,H,d);const o=Q.has('film')?devicePixelRatio:Math.min(devicePixelRatio||1,2);ov.width=W*o|0;ov.height=H*o|0;oc.setTransform(o,0,0,o,0,0);TL.size(W,H);need()}
let last=0,slow=[],seen=true,anim=0;
function frame(now){anim=requestAnimationFrame(frame);if(!seen||document.hidden)return;const dt=Math.min(.1,(now-last)/1000||.016);if(!tour&&!dirty&&(still.matches||now-last<30))return;last=now;step(dt);
 // keep it smooth: fewer dots when the machine is slow, more when it is quick
 slow.push(dt);if(slow.length>=30){const m=slow.slice().sort((a,b)=>a-b)[15];slow=[];if(m>.045&&res>.5){res=Math.max(.5,res*.84);size()}else if(m<.019&&res<1&&tour){res=Math.min(1,res*1.06);size()}}}
function step(dt){dirty=false;const S=A.S;if(!still.matches&&!tour?.paused)S.time+=dt;if(tour)tourFrame(dt);else freePose(dt);
 A.cam.fov=lens(pose.f);A.cam.position.copy(pose.c);A.cam.lookAt(pose.l);S.look.copy(pose.l);A.cam.updateMatrixWorld();A.cam.updateProjectionMatrix();
 if(tour)TL.draw(tour.u||0,tour.d||1,tour.paused?0:dt,still.matches);else TL.draw(0,1,dt,false);
 A.draw();if(dip>0){oc.globalAlpha=smooth(0,1,dip);oc.globalCompositeOperation='source-over';oc.fillStyle=THEME.dip;oc.fillRect(0,0,W,H);oc.globalAlpha=1;dip=still.matches?0:Math.max(0,dip-dt/.42);if(dip>0)dirty=true}
 if(!tour&&(Math.abs(free.r-free.tr)>.05||Math.abs(free.az-free.taz)>.05||Math.abs(free.el-free.tel)>.05))dirty=true}

// ---------- hands
const pts=new Map;let pinch=0;const zoom=k=>{const v=VIEWS[free.v];free.tr=clamp(free.tr*k,v.min,v.max);need()};
gl.addEventListener('pointerdown',e=>{if(tour)return;pts.set(e.pointerId,[e.clientX,e.clientY]);gl.setPointerCapture?.(e.pointerId);pinch=0});
gl.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p||tour)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;if(pts.size===1){free.taz-=dx*.32;if(e.pointerType!=='touch')free.tel=clamp(free.tel+dy*.2,free.v==='under'?2.5:3,78);need()}else if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/d);pinch=d;free.tel=clamp(free.tel+dy*.1,3,78)}});
for(const n of['pointerup','pointercancel','lostpointercapture'])gl.addEventListener(n,e=>{pts.delete(e.pointerId);pinch=0});
gl.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return;e.preventDefault();if(!tour)zoom(Math.exp(e.deltaY*.0022))},{passive:false});
for(const n of['gesturestart','gesturechange'])gl.addEventListener(n,e=>e.preventDefault());
gl.addEventListener('keydown',e=>{if(tour)return;const k={ArrowLeft:[8,0],ArrowRight:[-8,0],ArrowUp:[0,4],ArrowDown:[0,-4]}[e.key];if(k){free.taz+=k[0];free.tel=clamp(free.tel+k[1],3,78);need();e.preventDefault()}else if(e.key==='+'||e.key==='=')zoom(.85);else if(e.key==='-')zoom(1.18)});
addEventListener('keydown',e=>{if(e.key==='Escape'){if(tour)end('esc');else tell('close')}});
addEventListener('popstate',()=>{if(own>0){own--;return}if(tour){pushed=false;end('back')}});
addEventListener('scroll',()=>{if(!tour)return;const d=Math.abs(scrollY-tour.y);if(d<4)tour.here=true;if((tour.here||performance.now()>guard+1600)&&d>Math.min(260,innerHeight*.33))end('scroll')},{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
go.addEventListener('click',()=>begin(0));$('#stop').addEventListener('click',()=>end('button'));$('#pause').addEventListener('click',()=>tour?.paused?resume():pause());
$('#in').addEventListener('click',()=>zoom(.8));$('#out').addEventListener('click',()=>zoom(1.25));
document.querySelectorAll('[data-hour]').forEach(b=>b.addEventListener('click',()=>{free.hour=+b.dataset.hour;document.querySelectorAll('[data-hour]').forEach(q=>q.setAttribute('aria-pressed',q===b));if(tour)tour.keep.hour=free.hour;need()}));
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{if(tour)end('view');view(b.dataset.view)}));

// ---------- load
(async()=>{try{const[a,t]=await Promise.all([start({canvas:gl,small,fine:Q.has('film'),onStep(){}}),fetch('./snd/times.json').then(r=>r.json())]);A=a;times=t;TL=A.tools=await makeTools(A,{ctx:oc,theme:THEME});story=makeStory(A);
  const ol=$('#stops');stops().filter(s=>!s.only).forEach((s,i)=>{const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.dataset.stop=i;const n=document.createElement('span');n.textContent=i+1;b.append(n,document.createTextNode(s.title));b.addEventListener('click',()=>begin(i));li.append(b);ol.append(li)});
  await A.warm();size();new ResizeObserver(size).observe(stage);new IntersectionObserver(e=>{seen=e[0].isIntersecting;need()},{rootMargin:'80px'}).observe(stage);
  view('dock',1);dip=0;step(.016);stage.classList.add('ready');go.hidden=false;go.disabled=false;cap.textContent=HINT;clearInterval(loading);tell('ready');
  // one picture of a film: p is a phrase of the story, u seconds into it, d how long its words last, full how long it stays, T the clock
  const film=(p,u,d,full,clockT,first)=>{const S=A.S;if(first){TL.clear();TL.set(p.do||[])}S.time=clockT;const x=clamp(u/full),e=smooth(0,1,x);S.hour=p.h;S.flip=p.flip||0;S.clear=p.clear||0;S.tide=p.tide?lerp(p.tide[0],p.tide[1],smooth(.05,.95,clamp((u-.3)/d))):p.at||0;S.wake=null;S.trail=null;S.boatS=p.run!=null?p.run+14.4*u:p.s?lerp(p.s[0],p.s[1],smooth(0,1,clamp(u/(d+.9)))):0;if(p.tide||!S.boatS)S.trail=0;A.place();A.ship.updateMatrixWorld();shot(p,lerp(x,e,.6),to);setPose(to.c,to.l,to.f);A.cam.fov=lens(pose.f);A.cam.position.copy(pose.c);A.cam.lookAt(pose.l);S.look.copy(pose.l);A.cam.updateMatrixWorld();A.cam.updateProjectionMatrix();TL.draw(Math.max(0,u-.3),d,1/30,false);if(!film.dry)A.draw()};
  window.tourTest={A,TL,film,size,free,view,story,times,begin,end,step,get tour(){return tour},get res(){return res},still(){cancelAnimationFrame(anim)},at(i,k,f){if(!tour)tour={i,ph:-1,t:0,loops:[],fx:[],v:null,keep:{...free}};const L=stops(),n=story.indexOf(L[i])+1;tour.i=i;tour.tm=times[n];tour.ph=-1;tour.min=0;TL.clear();const m=times[n],N=L[i].p.length,a=m[k][0]-.3,b=k+1<N?m[k+1][0]-.3:m[N];tour.test=a+.001;step(0);tour.cut=true;tour.test=lerp(a,b,f);dip=0;step(.0);dip=0;step(0)}};
  if(!Q.has('still'))anim=requestAnimationFrame(frame)}
 catch(e){console.error(e);clearInterval(loading);tell('error');stage.classList.add('failed');cap.textContent='The 3D model could not start in this browser. The facts and the full text of the tour are below.'}})();
