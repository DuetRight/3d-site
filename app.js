import {fetched} from './pack.js';
import {makeStage} from './stage.js';
import {opening} from './opening.js';
import {ROOMS,PARTS,TAPE,SPOTS,SEATS,BEHIND,keyOf} from './facts.js';
import {TOUR,CHAPTERS,plan,ride,along} from './tour.js';
import {makeSound} from './sound.js';
{
const $=i=>document.getElementById(i),E=(t,p={},...k)=>{const e=document.createElement(t);for(const[a,v]of Object.entries(p))a==='on'?e.addEventListener('click',v):a.includes('-')||a==='role'?e.setAttribute(a,v):e[a]=v;e.append(...k);return e};
const CFG=Object.assign({build:'guest',version:'Version 13',model:'model/',voice:'voice/'},await fetched('config.json','json').catch(()=>({})));
const OWN=CFG.own?await import(CFG.own):null,HOUSE=!!OWN,reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;$('ver').textContent=CFG.version;if(OWN)Object.assign(PARTS,OWN.PARTS);if(HOUSE||CFG.hold)opening.off();
let st;try{st=await makeStage($('stage'),CFG.model,{split:!OWN&&CFG.split!==false,reduced,probe:CFG.probe||0,frontYard:CFG.frontYard||'',backYard:CFG.backYard||'',onProgress:p=>{opening.at(p);$('bar').style.width=Math.max(3,p*100)+'%';$('pct').textContent=Math.round(p*100)+'% loaded'}})}catch(e){opening.off();console.error(e);$('load').querySelector('b').textContent='The house could not open.';$('pct').textContent=/webgl/i.test(e.message)?'This browser has 3D graphics turned off. Try another browser or device.':/fetch|network|load failed|\b[45]\d\d$/i.test(e.message)?'A part of it did not arrive. Check the connection and reload the page.':'Something went wrong on this page. Reload it to try again.';throw e}
const LIT=['living','pendants','counter','entry','hall','main_bedroom','reading','guest','bath','vanity','front_door'],ALL=[...new Set(Object.values(st.H.lamps).map(l=>l.ch))];
let mode='',time='golden',roof=1,yard=HOUSE?'today':'finished',tapes=false,names=false,link=null,want=new Set(LIT),opened=new Set(),path=true;      // path: the lamps of both planned gardens
// ---------- small helpers
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let nt=0;function note(t,b){clearTimeout(nt);$('note').hidden=!t;$('note').textContent=t||'';if(b)$('note').append(E('button',{textContent:b.label,on:()=>{note('');b.go()}}));if(t)nt=setTimeout(()=>$('note').hidden=true,b?9000:4200)}
const lampLook=()=>{if(link)OWN.look(st,link);else{for(const c of ALL)st.setLamp(c,want.has(c));st.house.setGarden(path)}};
const part=(n,k)=>{if(n==='fire')st.fire(k);else st.setPart(n,k?1:0);k?opened.add(n):opened.delete(n)};
const closeAll=()=>{for(const n of[...opened])part(n,false)};
const setRoof=v=>{roof=v;st.setRoof(v?0:1)};
let from='';      // the entry of the list that opened the card: when the card closes, a keyboard is back at its place
const card=(i,p)=>{const c=$('card');if(!i){const held=c.contains(document.activeElement);c.hidden=true;st.select(null);st.setLabels([]);seen='';if(held)([...$('body').querySelectorAll('details button')].find(b=>b.textContent===from)||$('cv')).focus({preventScroll:true});return}$('cardt').textContent=i[0];$('cardp').textContent=i[1];const m=i[2];$('cardb').hidden=!m;if(m){const t=()=>{const o=opened.has(m);$('cardb').textContent=m==='fire'?(o?'Turn it off':'Turn it on'):m==='shower_water'?(o?'Turn the water off':'Turn the water on'):m==='louvers'?(o?'Open the slats':'Close the slats'):m==='softub_cover'?(o?'Put the cover back':'Lift the cover'):o!==(m==='bath_door')?'Close it':'Open it'};t();$('cardb').onclick=()=>{part(m,!opened.has(m));t()}}
  const k=p&&p.look,s=p&&SEATS.find(s=>s.k===p.n);$('cardc').hidden=!k;$('cardc').onclick=()=>closer(p);$('cards').hidden=!s||st.C.seat===s.n;$('cards').onclick=()=>sit(s);c.hidden=false};
// ---------- coming close, and sitting down
const closer=p=>{const d=BEHIND[p.n]||(p.node==='dishrack'?'dishwasher':'');if(d&&!opened.has(d))part(d,true);if(p.node==='dishrack'&&!opened.has('dishrack'))part('dishrack',true);card();st.setLabels([]);if(tapes){tapes=false;showTape()}st.closeUp(p.look,1.6)};
const sit=s=>{card();st.setLabels([]);if(tapes){tapes=false;showTape()}if(mode!=='walk')setMode('walk',true);setRoof(1);for(const n of s.open||[])if(!opened.has(n))part(n,true);st.sit(s,()=>{if(mode==='walk')draw()})};
const stepBack=()=>{if(st.near){st.back();return true}if(st.C.seat){st.stand(()=>{if(mode==='walk')draw()});return true}return false};
let barAt='',up=false;const bar=()=>{if(!up)return;const z=!$('card').hidden||tour.on?'':st.near?'Step back':st.C.seat&&st.C.mode==='walk'?'Stand up':'';if(z===barAt)return;barAt=z;const b=$('nearb'),held=document.activeElement===b;if(z)b.textContent=z;b.hidden=!z;if(held&&!z)$('cv').focus({preventScroll:true})};$('nearb').onclick=stepBack;
$('cardx').onclick=()=>card();
// ---------- taps on the model
function walkTo(b,look){const q0=st.near?st.near.h.w||st.C.p:st.C.p,s0=st.C.seat||st.near?st.map.near(q0[0],q0[1]):null,a=s0?[...s0,1.55]:st.inHouse(st.C.p)||st.C.mode==='walk'?st.C.p:[-8.4,4.4,1.5],r=st.map.path(a,b);if(!r||!r.length){note('No way through there.');return}const doors=st.map.doors(a,r);for(const d of['deck_door','front_door'])if(doors.includes(d)&&!opened.has(d))part(d,true);if(doors.includes('bath_door')&&opened.has('bath_door'))part('bath_door',false);
  const z=p=>st.map.floorAt(p[0])+1.55,P=r.map(p=>[...p,z(p)]);let L=0,q=a;for(const p of P){L+=Math.hypot(p[0]-q[0],p[1]-q[1]);q=p}const e=P.at(-1),k=P.at(-2)||a,l=look||[e[0]+(e[0]-k[0]),e[1]+(e[1]-k[1]),e[2]-.25];
  st.standAt(e,l,Math.max(1,L/1.8),P.slice(0,-1).map((p,i)=>{const n=P[i+1],d=Math.hypot(n[0]-p[0],n[1]-p[1])||1;return{p,l:[p[0]+(n[0]-p[0])/d*1.6,p[1]+(n[1]-p[1])/d*1.6,1.4]}}))}
function tap(x,y){if(mode==='tour'&&tour.on){tour.pause();return}const nl=st.labelAt(x,y);if(nl&&nl.spot){found.add(nl.spot.t);card([nl.spot.t,nl.spot.x]);st.select(null);st.setLabels([{at:nl.spot.at,text:nl.spot.t}]);if(mode==='look')draw();return}if(nl&&nl.key){openPart(nl.key,nl.part);return}const h=st.hit(x,y);if(!h){card();return}
  if(h.lamp){const l=h.lamp;if(link)OWN.tap(l,link,{card,note});else{want.has(l.ch)?want.delete(l.ch):want.add(l.ch);lampLook();note(l.label+(want.has(l.ch)?' on.':' off.'));if(mode==='lights')draw()}return}
  const floor=h.p[2]<.12&&h.p[2]>-.12&&(!h.part||/rug|mat|deck boards/.test(h.part.label));
  if(mode==='walk'&&floor){walkTo([h.p[0],h.p[1]]);card();return}
  const key=keyOf(h.part?h.part.n:'',h.node);if(!key){card();return}openPart(key,h.part)}
// ---------- notes: names pinned on the things in view, once the picture rests
let notes=true,found=new Set(),queue=null,rest=0,seen='';const topOf=p=>[(p.lo[0]+p.hi[0])/2,(p.lo[1]+p.hi[1])/2,p.hi[2]];
const NOTED=[...new Map(st.H.parts.map(p=>[p,keyOf(p.n,p.node)]).filter(q=>q[1]).map(([p,k])=>{const t=PARTS[k][0];return[t+(/Closet|Bedroom TV|Adirondack|Counter stools|Dining chairs|shades/.test(t)?p.n:''),{p,t,k,at:topOf(p),c:[0,1,2].map(i=>(p.lo[i]+p.hi[i])/2),r:Math.hypot(...[0,1,2].map(i=>p.hi[i]-p.lo[i]))/2}]})).values(),...SPOTS.map(s=>({t:s.t,at:s.at,c:s.at,r:.9,spot:s}))],THINGS=new Set(NOTED.filter(n=>!HOUSE||!n.spot||!n.spot.plan).map(n=>n.t)).size;
function openPart(key,p){found.add(PARTS[key][0]);st.select(st.near?null:p||null);card(PARTS[key],p);if(p)st.setLabels([{at:topOf(p),text:PARTS[key][0]}]);if(mode==='look')draw()}
const within=c=>c[0]>-7.2&&c[0]<.8&&c[1]>-.05&&c[1]<8.35,IN=[['living','Living room'],['kitchen','Kitchen'],['dining','Dining'],['entry','Entry'],['king','King bedroom'],['queen','Queen bedroom'],['bath','Bathroom'],['deck','Deck'],['porch','Porch']],LISTS=(()=>{const m={};for(const q of NOTED){if(HOUSE&&q.spot?.plan)continue;const k=q.spot?q.spot.in||(q.spot.plan?'plan':'out'):st.map.room(clamp(q.c[0],-6.9,.5),clamp(q.c[1],.15,8.1))&&within(q.c)?st.map.room(clamp(q.c[0],-6.9,.5),clamp(q.c[1],.15,8.1)):q.c[0]>.7?'deck':within(q.c)?'kitchen':'out',L=m[k]??=[];if(!L.some(x=>x.t===q.t))L.push(q)}return[...IN,['out','Outside'],['plan','Gardens, planned']].filter(([k])=>m[k]).map(([k,n])=>[n,m[k].sort((a,b)=>a.t<b.t?-1:1)])})();
function visit(q){const inside=within(q.c);if(tapes){tapes=false;showTape()}setRoof(inside?0:1);st.orbitTo({t:q.c.slice(),az:q.c[0]>.7?-35:q.c[1]<-.2&&q.c[0]>-7?-70:-118,el:inside?50:q.c[0]>.7?38:24,d:clamp(q.r*4.2,3.4,10),fov:42},1.6);if(q.spot){found.add(q.t);card([q.t,q.spot.x]);st.setLabels([{at:q.at,text:q.t}]);draw()}else openPart(q.k,q.p);from=q.t;($('cardb').hidden?$('cardx'):$('cardb')).focus({preventScroll:true})}
const notesOn=()=>notes&&(mode==='look'||mode==='walk')&&!tapes&&!(st.near&&st.near.d<1.6)&&$('card').hidden&&$('hello').hidden;
const meet=(a,b)=>a[0]<b[0]+b[2]&&b[0]<a[0]+a[2]&&a[1]<b[1]+b[3]&&b[1]<a[1]+a[3];
function listNotes(w,h){const L=[],v=new st.T.Vector3();const e=st.cam.position,cp=[e.x,-e.z];for(const n of NOTED){if(n.spot&&!n.spot.in&&(mode!=='look'||roof<.5||n.spot.plan&&(yard!=='finished'||HOUSE))||roof>.5&&within(n.c)&&!within(cp))continue;v.set(n.at[0],n.at[2],-n.at[1]);const d=v.distanceTo(st.cam.position);v.project(st.cam);if(v.z>=1||Math.abs(v.x)>.9||v.y>.86||v.y<-.8||d<.7||(mode==='walk'&&d>5.2))continue;
    const px=n.r*h/(d*Math.tan(st.cam.fov*Math.PI/360));if(px<16)continue;const u=n.t.length*8.2+24,x=(v.x+1)/2*w,y=(1-v.y)/2*h,s=Math.hypot(v.x,v.y)*.8+d*(mode==='walk'?.22:.02)-Math.min(px,160)/300+(/rug/i.test(n.t)?.6:0);v.set(n.c[0],n.c[2],-n.c[1]).project(st.cam);
    L.push({n,d,s,dot:[x-8,y-8,16,16],box:[Math.min(Math.max(x-u/2,8),w-u-8)-6,y-96,u+12,44],cx:(v.x+1)/2*w,cy:(1-v.y)/2*h})}return L.sort((a,b)=>a.s-b.s)}
setInterval(()=>{bar();const c=st.C,now=[...c.p,...(c.l||[]),roof,notesOn()].map(v=>typeof v==='number'?v.toFixed(2):v).join()+mode;if(now!==seen){seen=now;rest=0;queue=null;return}
  if(!notesOn()||++rest<4)return;const w=st.cv.clientWidth,h=st.cv.clientHeight;if(!queue){queue={L:listNotes(w,h),ok:[]};st.setLabels([]);return}
  const q=queue.ok.length<(w<600?4:8)&&queue.L.shift();if(!q||q.box[1]<0||queue.ok.some(o=>o.n.t===q.n.t)||queue.ok.some(o=>meet(o.box,q.box)||meet(o.box,q.dot)||meet(q.box,o.dot)))return;
  const b=st.cv.getBoundingClientRect(),p=q.n.p,clear=(x,y)=>{const g=st.hit(b.left+x,b.top+y);if(!g||g.lamp)return!g||g.dist>q.d-.3;if(p)return g.dist>q.d+.02||[0,1,2].every(i=>g.p[i]>p.lo[i]-.07&&g.p[i]<p.hi[i]+.07);return g.dist>q.d-1.1};if(!clear(q.cx,q.cy)||p&&!clear(q.dot[0]+8,q.dot[1]+8+Math.min(9,h*.012)))return;      // a wall or something else stands in front of it
  queue.ok.push(q);st.setLabels(queue.ok.map(o=>({at:o.n.at,text:o.n.t,key:o.n.k,part:o.n.p,spot:o.n.spot})))},60);
// ---------- the tour
// One recording is one chapter, and its time is the clock for everything: camera, doors, lamps, daylight, caption (tour.js says what happens when).
// While it runs the tour moves the camera itself (st.C.mode is 'film'). Whoever takes the picture in hand stops it; Continue goes back to the same moment.
const REC=CFG.voice?await fetched(CFG.voice+'words.json','json').catch(()=>({})):{};
const PLAN=TOUR.map(t=>{const p=plan(t,REC[t.id]),T=p.T,span=t.shots.map(q=>T(q.at));return{...p,t,cuts:span,
  shots:t.shots.map(q=>({...q,k:q.k.map(k=>({t:T(k[0]),p:k[1],l:k[2],f:k[3]})),tall:q.tall&&q.tall.map(k=>({t:T(k[0]),p:k[1],l:k[2],f:k[3]}))})),
  hour:t.hour.map(k=>({t:T(k[0]),v:k[1]})),dots:(t.dots||[]).map(k=>({t:T(k[0]),v:k[1]})),clock:(t.clock||t.hour).map(k=>({t:T(k[0]),v:k[1]})),
  // every lamp and every door has its own moment
  acts:(t.do||[]).flatMap(([w,d])=>{const a=T(w),out=[];let n=0;const each=(L,f)=>[].concat(L||[]).forEach(x=>out.push({t:a+(d.step||0)*n++,now:d.now,f:s=>f(s,x)}));each(d.off,(s,x)=>{s.on[x]=0});each(d.on,(s,x)=>{const[c,v]=x.split(':');s.on[c]=v?+v:1});each(d.close,(s,x)=>{s.open[x]=0});each(d.open,(s,x)=>{s.open[x]=1});if('roof'in d)out.push({t:a,now:d.now,f:s=>{s.roof=d.roof}});return out}).sort((a,b)=>a.t-b.t),
  tape:(t.tape||[]).map(q=>({a:T(q[0]),b:T(q[1]),n:q[2]})),lab:(t.lab||[]).map(q=>({...q,a:T(q.from),b:T(q.to)})),cue:(t.cue||[]).map(([w,n,...a])=>({t:T(w),n,a})),big:t.big?T(t.big)-.1:1e9}});
const LONG=PLAN.reduce((a,p)=>a+p.len,0);
const veil=E('canvas',{});veil.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0';$('cv').after(veil);
let come=0,told=-1;      // how much of the rooms has arrived
const tour={PLAN,i:-1,on:false,here:false,quiet:false,au:new Audio(),s:0,sh:-1,saved:null,
  start(i=0){sound.withTour();st.stopFly();st.house.setGarden(true);if(!this.saved){this.saved={time,roof,want:new Set(want),yard,opened:new Set(opened)};if(st.near||st.C.seat){const C=st.C;st.flyTo({p:C.p,l:C.l,f:C.f},.01);st.stopFly()}}      // the second half gets you up from a chair or back from a close look. A phone lets a player speak only if it was started by a tap: go() plays before this tap is over, and there is only one player for the whole tour
    card();if(i>=TOUR.length)return this.stop(true);if(i===this.i&&!this.jump&&st.C.mode){this.on=true;this.back();this.play()}else this.go(i,this.jump||i!==this.i+1);this.jump=false},
  go(i,leap){if(i>=TOUR.length)return this.stop(true);const from=this.i;this.i=Math.max(0,i);this.s=0;this.sh=-1;this.on=true;$('say').hidden=false;if(OWN)$('show').hidden=false;else st.setYard('finished');this.view(leap||from!==i-1);this.play();draw()},
  // how the house stands at a moment of a chapter
  stand(P,s){const q={on:{},open:{},roof:P.t.set?.roof||0};for(const c of P.t.set?.on||[]){const[n,v]=c.split(':');q.on[n]=v?+v:1}for(const n of P.t.set?.open||[])q.open[n]=1;let k=0,now=false;for(const a of P.acts)if(a.t<=s+1e-6){a.f(q);k++;now=a.now}return{q,k,now}},
  put(q,now){for(const c of ALL)st.setLamp(c,q.on[c]||0);for(const n of new Set([...opened,...Object.keys(q.open)])){const k=q.open[n]||0;if(!k===!opened.has(n)&&!now)continue;st.house.setPart(n,k,now);k?opened.add(n):opened.delete(n)}
    if(this.up!==q.roof||now){this.up=q.roof;st.house.setRoof(q.roof,now)}if(now)for(const l of Object.values(st.H.lamps))if(l.v!==l.on)l.v=l.on+(l.v>l.on?1e-4:-1e-4);st.wake()},
  pose(P,s){const n=this.sh,q=P.shots[n],tall=innerHeight>innerWidth*1.1&&q.tall||q.k;if(!reduced)return ride(tall,s,q.ease);let i=0;while(i<tall.length-1&&tall[i].t<=s-.01)i++;return{p:tall[i].p,l:tall[i].l,f:tall[i].f,i}},
  cam({p,l,f}){const c=st.cam,C=st.C,a=st.el.clientWidth/Math.max(1,st.el.clientHeight),g=a>=1.25?f:Math.min(88,2*Math.atan(Math.tan(f*Math.PI/360)*Math.min(1.75,Math.sqrt(1.25/a)*1.12))*180/Math.PI);
    C.mode='film';if(C.p&&C.l&&Math.abs(C.f-g)<1e-4&&[0,1,2].every(i=>Math.abs(C.p[i]-p[i])<1e-5&&Math.abs(C.l[i]-l[i])<1e-5))return;c.position.copy(st.V(p));c.up.set(0,1,0);c.lookAt(st.V(l));if(Math.abs(c.fov-g)>.001){c.fov=g;c.updateProjectionMatrix()}C.p=p;C.l=l;C.f=g;st.wake()},
  // the old picture stays in front and melts away
  melt(sec){try{const c=st.cv;if(st.photo&&st.photo.n>=8)st.photo.show(st.scene,st.cam,1);else st.draw();veil.width=c.width;veil.height=c.height;veil.getContext('2d').drawImage(c,0,0)}catch{return}veil.style.transition='none';veil.style.opacity=1;veil.getBoundingClientRect();veil.style.transition=`opacity ${sec}s ease-in-out`;veil.style.opacity=0},
  // everything at once: after a cut nothing may still be on its way
  settle(){const C=st.C;st.house.update(0,st.cam);st.S.ex=st.inHouse(C.p)||st.val('roof')<.5?1:0;st.wake()},
  // brings the picture to the moment this.s
  view(leap){const P=PLAN[this.i],s=this.s;let n=0;while(n<P.cuts.length-1&&P.cuts[n+1]<=s)n++;const{q,k,now}=this.stand(P,s),cut=n!==this.sh||leap,first=this.sh<0,shot=P.shots[n],flow=shot.cut==='flow'&&!leap,hard=cut&&!flow;
    if(hard){const m=leap&&!first?.5:typeof shot.cut==='number'?shot.cut:leap?.5:0;if(m)this.melt(reduced?.25:m)}
    const h=along(P.hour,s),moved=hard||k!==this.k;if(cut){this.sh=n;st.photo?.focusOn(shot.foc||0)}
    if(moved||cut)this.put(q,hard||now&&k!==this.k);this.k=k;
    if(this.h===undefined||hard||Math.abs(h-this.h)>(reduced?.5:.003)||h!==this.h&&s>=P.hour.at(-1).t){this.h=h;st.setTime(h,0)}
    this.cam(this.pose(P,s));if(hard||now&&moved)this.settle();this.dots(P,s);
    const L=P.lab.filter(l=>s>=l.a&&s<l.b).slice(0,3),key=L.map(l=>l.text).join('|');if(key!==this.lk||hard){this.lk=key;st.setLabels(L)}
    const tall=innerHeight>innerWidth*1.1,M=P.tape.filter(q=>s>=q.a&&s<q.b).flatMap(q=>q.n.slice(0,1+Math.floor((s-q.a)/.45))).slice(0,tall?2:3),mk=M.join('|');if(mk!==this.mk||hard){this.mk=mk;st.setTape(TAPE.filter(q=>M.includes(q.n)))}
    this.talk(P,s);this.here=true},
  // points of light over the picture (opening.js). They are fetched when their chapter begins and put away after it
  dots(P,s){if(!P.dots.length||reduced)return this.sc&&this.dark();if(!this.sc){const me=this.sc={melt(){},off(){}};opening.scan(st).then(x=>{if(this.sc===me)this.sc=x;else x.off()},()=>{})}this.sc.melt(along(P.dots,s))},
  dark(){this.sc?.off();this.sc=null},
  // the caption: a small clock, and the sentence that is being said
  talk(P,s){const c=along(P.clock,s),m=Math.round((c%24)*60)%1440,t=`${(Math.floor(m/60)+11)%12+1}:${String(m%60).padStart(2,'0')} ${m<720?'AM':'PM'}`,say=$('say'),l=P.L.find(q=>s>=q.from&&s<q.to)||null;
    if(!this.clk||this.clk.parentNode!==say){this.clk=E('small',{'aria-hidden':'true'});this.ln=E('span',{className:'ln'});say.replaceChildren(this.clk,this.ln);this.line=undefined}if(this.clk.textContent!==t)this.clk.textContent=t;
    if(l!==this.line){this.line=l;this.w=l?l.w.map(j=>E('i',{textContent:P.W[j].w})):[];this.ln.replaceChildren(...this.w.flatMap((x,j)=>j?[' ',x]:[x]));say.className=(l?'':'still')+(l&&s>=P.big-.3?' big':'')}if(l)l.w.forEach((j,x)=>{const on=P.W[j].a<=s;if(on!==(this.w[x].className==='said'))this.w[x].className=on?'said':''})
    const w=$('meter');if(w){const d=(PLAN.slice(0,this.i).reduce((a,p)=>a+p.len,0)+s)/LONG*100;if(Math.abs(d-(+w.dataset.d||0))>.15){w.dataset.d=d;w.style.width=d+'%'}}},
  secs(){return this.s},
  tick(dt){if(!this.on||this.i<0)return;if(st.C.mode!=='film'){this.pause();return}const P=PLAN[this.i],a=this.au;if(typeof dt!=='number')dt=0;
    // the first chapter begins outside. Before it goes in at the door, the rooms have to be there: on a slow line the voice waits for them
    if(!st.whole&&(this.i>0||this.s>=P.cuts.at(-1)-.06)){if(!this.held){this.held=true;a.pause();st.H.press.hurry=true}if(told!==(told=Math.round(come*100)))note(`The rooms are still coming in, ${told}%.`);return}if(this.held){this.held=false;note('');if(!this.quiet)a.play().catch(()=>{})}
    if(this.quiet)this.s+=Math.min(dt,.25);else if(!a.paused&&a.readyState>2){const e=a.currentTime-(this.s+dt);this.s+=dt;if(Math.abs(e)>.3)this.s=a.currentTime;else this.s+=e*Math.min(1,dt*4)}
    if(this.s>=P.len-.02||this.over){this.over=false;return this.go(this.i+1)}if(!this.next&&this.s>P.len-6&&TOUR[this.i+1]&&!this.quiet){this.next=true;fetch(CFG.voice+TOUR[this.i+1].id+'.mp3').catch(()=>{})}this.view()},
  // the voice, or a silent clock when it is off or does not come
  play(){const i=this.i,a=this.au;this.on=true;this.held=false;this.over=this.next=false;a.onended=a.onerror=null;a.pause();const quiet=()=>{if(this.i===i){this.quiet=true;a.onended=a.onerror=null}};if(!CFG.voice||this.mute)quiet();else{this.quiet=false;const src=CFG.voice+TOUR[i].id+'.mp3';if(!a.src.endsWith(src))a.src=src;try{if(Math.abs(a.currentTime-this.s)>.05)a.currentTime=this.s}catch{}a.onended=()=>{if(this.on&&this.i===i)this.over=true};a.onerror=quiet;a.play().catch(e=>{if(this.on&&this.i===i&&e.name!=='AbortError')quiet()})}draw()},
  pause(){this.on=false;this.au.pause();draw()},
  // the picture is taken in hand: from here it turns like everywhere else
  hand(){if(st.C.mode!=='film')return;if(this.on)this.pause();this.sc?.melt(0,.4);const C=st.C,f=C.f,p=C.p,l=C.l,d=Math.hypot(...p.map((v,i)=>l[i]-v));st.photo?.focusOn(0);if(st.inHouse(p)&&st.val('roof')>.5){st.takeWalk();C.wf=clamp(f,38,84)}else{const k=Math.max(1.25,d)/d;st.toOrbit(p.map((v,i)=>v+(l[i]-v)*k));C.fov=clamp(f,24,60)}st.wake()},
  // and back into the tour, at the moment where it stopped
  back(){const away=st.C.mode!=='film';if(away){this.melt(.5);this.sh=-1}st.stopFly();st.C.mode='film';this.k=this.lk=this.mk=undefined;const P=PLAN[this.i];if(away)this.put(this.stand(P,this.s).q,true);this.h=undefined;const m=this.melt;this.melt=()=>{};this.view(away);this.melt=m},
  stop(done){this.on=false;this.au.pause();this.dark();$('say').hidden=true;$('say').className='';if(OWN)$('show').hidden=true;st.setLabels([]);st.setTape([]);st.photo?.focusOn(0);const s=this.saved,C=st.C;this.saved=null;this.i=-1;this.sh=-1;this.h=this.up=this.k=this.lk=this.mk=undefined;if(C.mode==='film')this.hand();for(const n of[...opened])if(!s?.opened.has(n))part(n,false);if(s){time=s.time;want=s.want;yard=s.yard;for(const n of s.opened)if(!opened.has(n))part(n,true)}setRoof(s?s.roof:1);st.setTime(time);st.setYard(yard);lampLook();if(done)setMode('look');else if(mode==='tour')draw()}};
st.on({tick:dt=>tour.tick(dt)});
// the sound of the place (sound.js): off until somebody taps the small speaker or starts the tour
const sound=makeSound(st,{tour});sound.button($('zoom'));
{let at=null;const el=st.el,go=()=>tour.hand(),film=()=>st.C.mode==='film';      // before the stage hears of it
  el.addEventListener('pointerdown',e=>{at=e.target===st.cv?[e.clientX,e.clientY]:null},true);el.addEventListener('pointermove',e=>{if(at&&film()&&Math.hypot(e.clientX-at[0],e.clientY-at[1])>5)go()},true);for(const n of['pointerup','pointercancel'])el.addEventListener(n,()=>{at=null},true);
  el.addEventListener('wheel',e=>{if(film()&&(e.ctrlKey||e.metaKey||document.documentElement.classList.contains('app')))go()},{capture:true,passive:true});for(const b of['zin','zout'])$(b).addEventListener('click',()=>film()&&go(),true);
  addEventListener('keydown',e=>{if(film()&&!e.target.matches?.('input')&&(/^[-+=_]$/.test(e.key)&&!e.ctrlKey&&!e.metaKey||/^Arrow/.test(e.key)&&document.activeElement===st.cv))go()},true)}
// ---------- the four screens
up=true;
const MODES=[['tour','Tour'],['look','Look'],['walk','Walk'],['lights','Lights'],...(OWN?[OWN.TAB]:[])];
for(const[k,n]of MODES)$('modes').append(E('button',{textContent:n,id:'m-'+k,role:'tab','aria-selected':'false',on:()=>{start();setMode(k)}}));
const over=()=>st.orbitTo({t:[-3,3.9,.4],az:-126,el:roof?24:48,d:roof?21:18.5,fov:38},1.8,st.inHouse(st.C.p)&&roof?[]:undefined);
function setMode(k,stay){if(mode==='tour'&&k!=='tour'&&tour.i>=0)tour.stop();const was=mode;mode=k;for(const[m]of MODES)$('m-'+m).setAttribute('aria-selected',m===k);card();st.setLabels([]);
  if(k==='look'&&was!=='look'){over()}if(k==='walk'&&!stay){setRoof(1);st.setTape([]);tapes=false;const r=ROOMS[0];st.standAt(r.stand[0],r.stand[1],st.inHouse(st.C.p)?1.4:2.6,st.inHouse(st.C.p)?undefined:[[-10.5,4.4,2.2],[-6.4,4.2,1.6],[-4.1,3.6,1.55]]);if(!st.inHouse(st.C.p)){part('front_door',true);setTimeout(()=>part('front_door',false),2800)}}
  if(k==='lights'&&!st.inHouse(st.C.p)&&roof){setRoof(0);st.orbitTo({t:[-2.6,3.9,.2],az:-120,el:50,d:18,fov:38},1.8)}draw()}
const chip=(t,on,f)=>E('button',{textContent:t,'aria-pressed':String(!!on),on:f});
const sw=(t,s,on,f,dis)=>{const b=E('button',{className:'sw',role:'switch','aria-checked':String(!!on),disabled:!!dis,on:f},E('span',{},t,...(s?[E('small',{textContent:s})]:[])),E('i'));return b};
const timeRow=()=>E('div',{className:'chips'},...[['morning','Morning'],['day','Midday'],['golden','Golden hour'],['night','Night']].map(([k,n])=>chip(n,time===k,()=>{time=k;st.setTime(k);draw()})));
const H=(t)=>E('h3',{textContent:t}),P=(t,c='')=>E('p',{textContent:t,className:c});
const reach=b=>[...b.querySelectorAll('button,input,summary')],nameOf=e=>e.id||e.getAttribute('aria-label')||e.firstChild?.textContent||'';
function draw(){const b=$('body'),y=b.scrollTop,a=document.activeElement,k0=b.contains(a)?reach(b).indexOf(a):-1,k1=k0<0?'':nameOf(a),op=[...b.querySelectorAll('details')].map(d=>d.open);b.replaceChildren(...({tour:vTour,look:vLook,walk:vWalk,lights:vLights,ask:vAsk}[mode]||(()=>[]))());[...b.querySelectorAll('details')].forEach((d,i)=>{if(op[i])d.open=true});b.scrollTop=y;if(k0>=0){const L=reach(b),t=L[k0]&&nameOf(L[k0])===k1?L[k0]:L.find(e=>nameOf(e)===k1)||L[Math.min(k0,L.length-1)];t?.focus({preventScroll:true})}}
const vTour=()=>{const i=tour.i;return[E('h2',{textContent:i<0?'One evening, one morning.':CHAPTERS[i]+'.'}),P(i<0?`The whole house as a story, told in about ${['zero','one','two','three','four','five','six'][Math.round(LONG/60)]} minutes. The picture follows the voice.`:'Drag the picture any time to stop and look for yourself.'),
  E('div',{className:'deck'},E('button',{id:'tb',textContent:'‹','aria-label':'Back',on:()=>{tour.jump=true;tour.start(Math.max(0,i-1))}}),E('button',{id:'tp',className:'big',textContent:tour.on?'Pause':i<0?'Start the tour':'Continue',on:()=>tour.on?tour.pause():i<0?tour.start(0):tour.start(i)}),E('button',{id:'tn',textContent:'›','aria-label':'Next',on:()=>{tour.jump=true;tour.start(i+1)}})),
  E('div',{className:'meter'},Object.assign(E('i',{id:'meter'}),{style:`width:${i<0?0:(PLAN.slice(0,i).reduce((a,p)=>a+p.len,0)+tour.s)/LONG*100}%`})),E('ol',{className:'ch'},...CHAPTERS.map((n,k)=>E('li',{},E('button',{on:()=>{tour.jump=true;tour.start(k)},...(k===i?{'aria-current':'true'}:{})},n)))),
  E('div',{className:'row',style:'margin-top:14px'},...(i>=0?[E('button',{className:'pill',textContent:'End the tour',on:()=>tour.stop(true)})]:[]),E('button',{className:'pill',textContent:tour.mute?'Turn the voice on':'Turn the voice off',on:()=>{tour.mute=!tour.mute;if(tour.on)tour.play();else draw()}})),
  Object.assign(P(HOUSE?'The voice is made by AI. The sounds are worked out by this page, not recorded.':'The voice is made by AI. The sounds of the place are worked out by this page, not recorded in the house. Both gardens are planned, not built yet. The meadow and trees around the lot are made up: the real house has neighbors close by.','small'),{style:'margin-top:14px'})]};
const swNotes=()=>sw('Notes','Names on the things in view. Tap one to read about it.',notes,()=>{notes=!notes;seen='';if(!notes)st.setLabels([]);draw()});
const vLook=()=>[E('h2',{textContent:'Tap anything.'}),P(`Drag to turn. Scroll, pinch or double tap to come closer, right up to the wood grain. Many things open. You have found ${found.size} of ${THINGS} so far.`),swNotes(),
  sw('Roof',roof?'On the house':'Lifted off',roof,()=>{setRoof(roof?0:1);if(!roof&&st.C.el<30)over();draw()}),sw('Measurements','From the laser scan, inside face to inside face',tapes,()=>{tapes=!tapes;if(tapes){setRoof(0);if(st.C.mode!=='orbit'||st.C.el<40)st.orbitTo({t:[-2.6,4.1,0],az:-90.01,el:72,d:20,fov:38},1.6)}showTape();draw()}),
  H('Go to'),E('div',{className:'chips'},chip('Whole house',false,()=>{card();over()}),chip('From above',false,()=>{setRoof(0);card();st.orbitTo({t:[-2.6,4.1,0],az:-90.01,el:86,d:21,fov:36},1.8);draw()}),chip('Back yard side',false,()=>{card();setRoof(1);st.orbitTo({t:[.5,3.6,.6],az:-28,el:21,d:16.5,fov:38},2);draw()}),...ROOMS.map(r=>chip(r.n,false,()=>{card();if(r.k!=='deck')setRoof(0);st.orbitTo({t:r.top.t,az:r.k==='deck'?-30:-90-28,el:r.k==='deck'?30:56,d:r.top.d,fov:42},1.8);setTimeout(()=>st.setLabels([{at:r.at,text:r.n}]),1700);draw()}))),
  H('Time of day'),timeRow(),E('details',{style:'margin-top:18px'},E('summary',{textContent:'List of everything'}),...LISTS.flatMap(([n,L])=>[H(n),E('div',{className:'chips'},...L.map(q=>E('button',{textContent:q.t,on:()=>visit(q)})))]))];
let tapeSet=0;const showTape=()=>{{const n=st.cv.clientWidth<600?2:3,k=Math.ceil(TAPE.length/n);st.setTape(tapes?TAPE.slice(tapeSet%k*n,tapeSet%k*n+n):[])}};
const vWalk=()=>[E('h2',{textContent:'Walk through it.'}),P('Tap the floor to go there. Drag to look around. On a keyboard, use the arrow keys.'),swNotes(),E('div',{className:'chips'},...ROOMS.map(r=>chip(r.n,false,()=>{card();const s=r.stand;walkTo(s[0],s[1])}))),H('Take a seat'),E('div',{className:'chips'},...SEATS.map(s=>chip(s.n,st.C.seat===s.n,()=>sit(s)))),H('Time of day'),timeRow(),Object.assign(P('Eye height is about 5 ft 1 in standing.','small'),{style:'margin-top:16px'})];
const NAMES={living:'Living room',crystal:'Crystal pendant',kitchen:'Kitchen downlight',pendants:'Island pendants',counter:'Kitchen counter',dining:'Dining',entry:'Entry',hall:'Hall',main_bedroom:'King bedroom',reading:'Reading lamps',guest:'Queen bedroom',bath:'Bathroom',vanity:'Mirror lights',front_door:'Front door',deck_wall:'Deck wall',pergola:'Pergola',roof_1:'Roof string, front',roof_2:'Roof string, back'};
const vLights=()=>{if(panel&&link)return panel.lights(link);const top=[E('h2',{textContent:'Try the lights.'})];
  return[...top,P('These switch the lights in the model only.'),timeRow(),E('div',{className:'chips',style:'margin:14px 0 6px'},chip('All on',false,()=>{want=new Set(ALL);path=true;lampLook();draw()}),chip('All off',false,()=>{want=new Set();path=false;lampLook();draw()}),chip('Fire table',opened.has('fire'),()=>{part('fire',!opened.has('fire'));draw()})),...Object.entries(NAMES).filter(([c])=>ALL.includes(c)).map(([c,n])=>sw(n,'',want.has(c),()=>{want.has(c)?want.delete(c):want.add(c);lampLook();draw()})),...(HOUSE||yard!=='finished'?[]:[sw('Garden lamps','Planned, on from dusk',path,()=>{path=!path;lampLook();draw()})])]};
const panel=OWN&&OWN.makePanel({E,P,H,sw,timeRow,draw,cfg:CFG}),vAsk=()=>panel.ask();if(OWN)$('stage').append(E('p',{id:'show',textContent:OWN.SHOW,hidden:true}));
// the gardens are not built: wherever one can be seen from outside, the picture says so
if(CFG.frontYard||CFG.backYard){const tag=E('p',{id:'plan',hidden:true}),at=L=>L.map(p=>st.V(p)),F=CFG.frontYard?at([[-19,0,-1.2],[-19,7,-1.2],[-16.5,3.5,-1.2],[-14.5,-.5,-1.2],[-14.5,7.5,-1.2],[-12.5,3.5,-1.2],[-11,-.5,-1.2],[-11,7.5,-1.2],[-9.6,0,-1.2],[-9.6,3,-1.2],[-9.6,8,-1.2]]):[],B=CFG.backYard?at([[-6,-5,-2],[-2.5,-3.4,-2],[-3.4,-5,-2],[.5,-5,-2],[2,-4.1,-2],[1.5,-2,-1.3],[-.6,-5.9,.4],[2.6,-7.7,.1],[3.7,-1.1,1.6],[4.3,-.3,1.8],[3.2,-.2,2.2],[2.8,-1.4,1.9],[3.7,-1.1,2.7],[3.4,-1.6,-1.1],[5.3,-1.4,.5],[5.3,-4,.2],[5.3,-6.6,.0]]):[];$('stage').append(tag);
  const hid=(p,g)=>{let a=0,b=1;const q=[g.x,-g.z,g.y],W=[[-7.2,.8],[-.1,8.4],[-3,st.val('roof')>.5?3.3:2.4]];for(let i=0;i<3;i++){const d=q[i]-p[i];if(Math.abs(d)<1e-6){if(p[i]<W[i][0]||p[i]>W[i][1])return false;continue}const u=(W[i][0]-p[i])/d,v=(W[i][1]-p[i])/d;a=Math.max(a,Math.min(u,v));b=Math.min(b,Math.max(u,v))}return a<b};      // behind the house
  const inView=G=>G.some(g=>{const q=g.clone().project(st.cam);return q.z<1&&Math.abs(q.x)<1.02&&Math.abs(q.y)<1.02&&!hid(st.C.p,g)});
  // from inside: a window counts when it is in the picture and no wall stands between
  const WIN=[['f',-7.09,.37,2.37,.81,1.83],['f',-7.09,5.88,7.93,.81,1.83],['f',-7.09,3.96,4.86,.2,1.95],['b',.70,.57,2.34,.1,1.95],['b',.70,6.0,7.70,1.09,1.83],['s',-.04,-5.47,-4.17,.76,1.9],['s',-.04,-1.46,.30,.77,1.93]].map(([k,c,a0,a1,z0,z1])=>({k,q:[.06,.35,.65,.94].flatMap(u=>[.12,.88].map(v=>k==='s'?[a0+(a1-a0)*u,c,z0+(z1-z0)*v]:[c,a0+(a1-a0)*u,z0+(z1-z0)*v]))}));
  const line=(p,q)=>{const e=[clamp(q[0],-6.97,.58),clamp(q[1],.08,8.17)],L=Math.hypot(e[0]-p[0],e[1]-p[1]),n=Math.ceil(L/.1);for(let i=0;i<n;i++)if(!st.map.open(p[0]+(e[0]-p[0])*i/n,p[1]+(e[1]-p[1])*i/n))return false;return true},pv=new st.T.Vector3();
  const pane=(p,w)=>w.q.some(q=>{pv.set(q[0],q[2],-q[1]).project(st.cam);return pv.z<1&&Math.abs(pv.x)<1.03&&Math.abs(pv.y)<1.03&&line(p,q)});
  let gone=9;      // it stays a second longer, so that a post passing by does not make it blink
  setInterval(()=>{const p=st.C.p,o=!st.inHouse(p),see=k=>yard==='finished'||tour.i>=0?WIN.some(w=>(k==='f')===(w.k==='f')&&pane(p,w)):false,f=!!F.length&&(o?(p[0]<-6||p[2]>3.6||p[1]<-3)&&inView(F):see('f')),b=!!B.length&&(o?(p[1]<-.4||p[0]>.7||p[2]>3.6)&&inView(B):see('b')),t=f&&b?'Both gardens: planned':f?'Front garden: planned':b?'Back yard: planned':'';if(t)gone=0;else if(++gone<5)return;if(tag.textContent!==t)tag.textContent=t;if(tag.hidden===!!t)tag.hidden=!t},250);if(st.house.lost)note('The gardens did not arrive. Reload the page to see them.')}
// ---------- start
function start(){if($('hello').hidden)return;$('hello').hidden=true}
$('zin').onclick=()=>{start();st.zoom(1/1.25)};$('zout').onclick=()=>{start();st.zoom(1.25)};
$('goTour').onclick=()=>{start();setMode('tour');tour.start(0)};$('goLook').onclick=()=>{start();setMode('look')};
st.on({tap:(x,y)=>{start();tap(x,y)},grab:()=>{start();if(mode==='tour'&&tour.on)tour.pause();st.setLabels([])}});
addEventListener('keydown',e=>{if(e.target.matches?.('input'))return;if(e.key==='Escape'){if(tour.i>=0)tour.stop(true);else if(!$('card').hidden)card();else if(!stepBack())card()}
  if((e.key==='+'||e.key==='='||e.key==='-'||e.key==='_')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){st.zoom(e.key==='-'||e.key==='_'?1.18:1/1.18);e.preventDefault();return}
  if(mode==='walk'&&st.C.mode==='walk'){const C=st.C,a=C.yaw*Math.PI/180,g=e.key;if(g==='ArrowLeft')C.yaw+=9;else if(g==='ArrowRight')C.yaw-=9;else if((g==='ArrowUp'||g==='ArrowDown')&&C.seat){stepBack();e.preventDefault();return}else if(g==='ArrowUp'||g==='ArrowDown'){const s=g==='ArrowUp'?.35:-.35,q=[C.w[0]+Math.cos(a)*s,C.w[1]+Math.sin(a)*s,C.w[2]];const may=st.map.free(C.w[0],C.w[1],.12)?st.map.free:st.map.open;if([.25,.5,.75,1].every(t=>may(C.w[0]+(q[0]-C.w[0])*t,C.w[1]+(q[1]-C.w[1])*t,.12))){q[2]=st.map.floorAt(q[0])+1.55;C.w=q}}else return;e.preventDefault();st.wake()}
  else if((st.C.mode==='orbit'||st.near)&&document.activeElement===$('cv')){const C=st.C;if(e.key==='ArrowLeft')C.vel.az=-2;else if(e.key==='ArrowRight')C.vel.az=2;else if(e.key==='ArrowUp')C.vel.el=1.5;else if(e.key==='ArrowDown')C.vel.el=-1.5;else return;e.preventDefault();st.wake()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&tour.on)tour.pause()});
addEventListener('jr-lost',()=>{if(tour.on)tour.pause();if(OWN)setTimeout(()=>location.reload(),8000)});      // the browser took the picture back (stage.js shows a button to open the house again): the voice stops, and the display in the house opens again by itself
if(OWN){link=OWN.makeLink({cfg:CFG,onNote:note,onChange:()=>{if(tour.i<0)lampLook();if(mode==='lights')draw()}});link.start();$('hellop').textContent=OWN.HELLO}
st.setYard(yard);st.setTime(time,0);lampLook();const o=opening.view();Object.assign(st.C,o);st.tick(0);mode='tour';$('m-tour').setAttribute('aria-selected',true);draw();
setInterval(()=>{if(tapes){tapeSet++;showTape()}},5200);{const id=setInterval(()=>{if(st.whole)return clearInterval(id);if(!st.H.press.hurry&&tour.i<0&&(roof<.5||st.inHouse(st.C.p))){st.H.press.hurry=true;note('The rooms are still coming in.')}},200)}
window.jr={st,tour,sound,setMode,part,setRoof,TOUR,get mode(){return mode}};if(!CFG.hold)st.run();window.ready=1;
await opening.end(st);$('load').style.opacity=0;setTimeout(()=>$('load').hidden=true,600);$('hello').hidden=false;st.rest(p=>come=p).catch(e=>console.error(e)).then(()=>{window.whole=1;if(mode==='look'||mode==='walk')seen=''});
}
