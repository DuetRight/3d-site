// Drift: a slow, silent year in the garden. Each place is drawn standing still, at full quality, while the picture itself
// slowly pushes in; then it melts into the next one. Tap anywhere and you stay where you are.
const MN=['January','February','March','April','May','June','July','August','September','October','November','December'];
const LN={morning:'morning light',afternoon:'afternoon light',evening:'golden light',dusk:'dusk',cloudy:'a gray day'};
// name, eye, target, lens, month, light, push from, push to, drift across (percent)
export const SHOTS=[
 ['Common camas',[-18.3491,5.0302,-.3774],[-18.3146,5.1296,-.4537],38,4.7,'afternoon',1.03,1.12,0,-1.2],
 ['Wild strawberry',[-17.396,6.4779,-.6245],[-17.3787,6.5422,-.685],40,4.8,'afternoon',1.12,1.03,1.2,.6],
 ['Moss on the boulder',[-18.95,6.5,-.25],[-18.55,6.95,-.5],46,4.6,'afternoon',1.03,1.11,-1,0],
 ['Red columbine',[-14.5672,4.12,.2103],[-14.5258,4.1486,.0584],40,5.2,'afternoon',1.04,1.13,.8,-.8],
 ['Sword fern',[-10.6674,2.0467,-.3795],[-10.6361,2.1212,-.4542],38,6,'afternoon',1.12,1.03,-1,.5],
 ['Sitting beside the maple',[-19.9,5.7,.35],[-17.2,8.4,.1],52,6.3,'evening',1.02,1.09,.6,-.4,66],
 ['Oregon stonecrop',[-13.3556,-1.8415,-1.2778],[-13.3231,-1.7804,-1.3501],40,6.2,'afternoon',1.03,1.12,1,.6],
 ['Checkermallow',[-11.4274,4.9427,-.2787],[-11.3895,5.0263,-.3708],38,6.8,'afternoon',1.12,1.03,-.8,-.8],
 ['From a stepping stone',[-14.35,4.8,.12],[-15.7,6.2,-.25],58,7,'afternoon',1.02,1.09,-.8,0,68],
 ['Blanket flower',[-16.4524,3.3196,-.1169],[-16.3797,3.3604,-.2293],40,7.2,'afternoon',1.03,1.12,.6,.9],
 ['From the garden bench',[-13.25,7.12,.52],[-15.2,4.0,-.35],58,7,'evening',1.09,1.02,.8,.4,68],
 ['From the porch',[-8.75,3.35,.62],[-15.5,4.6,-.75],58,8.3,'dusk',1.02,1.09,0,-.6,68],
 ['Vine maple leaves',[-15.3638,8.4855,1.8703],[-15.3907,8.3831,1.764],38,9.9,'morning',1.03,1.12,-1,.6],
 ['A web in the maple',[-18.8087,7.4396,0.1759],[-18.6565,7.8205,0.2115],40,9.7,'morning',1.03,1.12,.6,-.5],
 ['The maple in October',[-19.9,5.7,.35],[-17.2,8.4,.1],52,10,'morning',1.09,1.02,-.6,.4,66]];
const HOLD=9500,MELT=2200;
export const drift=D=>{const {G,cv,go,season,done}=D,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;let i=D.from||0,on=true,tm=0,wake=null,A=null,B=null;
 const ov=document.createElement('canvas');ov.id='ov';ov.setAttribute('aria-hidden','true');cv.after(ov);
 const bar=document.createElement('div');bar.id='dr';bar.className='pane';bar.innerHTML='<div aria-live="polite"><b></b><span></span></div><button type="button">Stay here</button>';document.body.append(bar);document.body.classList.add('drift');
 const nap=ms=>new Promise(r=>{wake=r;tm=setTimeout(r,ms)}),tick=()=>new Promise(r=>{wake=r;requestAnimationFrame(r)});
 const T=(s,x,y)=>`translate(${x}%,${y}%) scale(${s})`,LONG=HOLD+MELT*2+5000;
 // the picture on screen, kept and still moving, while the next one is drawn underneath
 const keep=()=>{const m=getComputedStyle(cv).transform,left=A?Math.max(LONG-(A.currentTime||0),1):0;ov.width=cv.width;ov.height=cv.height;ov.getContext('2d').drawImage(cv,0,0);if(B)B.cancel();B=null;ov.style.transform=m=='none'?'':m;ov.style.transition='none';ov.style.opacity=1;ov.offsetWidth;if(A&&left>1&&!calm)B=ov.animate([{transform:m},{transform:A.end}],{duration:left,fill:'forwards'});if(A)A.cancel();A=null};
 const stop=()=>{if(!on)return;on=false;clearTimeout(tm);removeEventListener('keydown',key,true);cv.removeEventListener('pointerdown',stop);cv.removeEventListener('wheel',stop);const m=getComputedStyle(cv).transform;if(A)A.cancel();if(B)B.cancel();if(!calm&&m!='none')cv.animate([{transform:m},{transform:'none'}],{duration:700,easing:'ease-out'});ov.remove();bar.remove();document.body.classList.remove('drift');if(wake)wake();done(SHOTS[i%SHOTS.length])};
 const key=e=>{if(e.key=='Escape'||e.key==' '){e.preventDefault();e.stopPropagation();stop()}};
 addEventListener('keydown',key,true);cv.addEventListener('pointerdown',stop);cv.addEventListener('wheel',stop,{passive:true});bar.lastChild.onclick=stop;
 (async()=>{while(on){const s=SHOTS[i%SHOTS.length],tall=innerWidth<innerHeight;keep();await tick();if(!on)return;
   season(s[4],s[5]);go(s[1],s[2],tall&&s[10]?s[10]:s[3]);await tick();const t0=performance.now();
   while(on&&performance.now()-t0<6500&&!(G.still>.35&&G.acc>=26&&performance.now()-t0>1300))await tick();if(!on)return;
   if(!calm){A=cv.animate([{transform:T(s[6],0,0)},{transform:T(s[7],s[8]*.9,s[9]*.9)}],{duration:LONG,fill:'forwards'});A.end=T(s[7],s[8]*.9,s[9]*.9)}
   bar.querySelector('b').textContent=s[0];bar.querySelector('span').textContent=MN[Math.floor(s[4])-1]+', '+LN[s[5]];
   ov.style.transition=calm?'none':`opacity ${MELT}ms ease-in-out`;ov.style.opacity=0;await nap(HOLD+MELT);if(!on)return;i++}})();
 return{stop,get i(){return i}}};
