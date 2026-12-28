// Explore West Seattle. Two jobs:
// 1. It opens a landmark's 3D model over the whole window and brings the visitor back to the same spot.
// 2. It shows every landmark as one row of the same size beside the painted map, under the heading of its area; a row opens in place (further down).
const root=document.documentElement
let now=null
// The loading message: our own picture and words over the model's place from the first moment until the model says it is ready.
const can3d=(()=>{try{return!!document.createElement('canvas').getContext('webgl2')}catch(e){return false}})()
function waiting(pic,name){
  const w=document.createElement('div'),img=pic.querySelector('img').cloneNode();w.className='ews-wait';img.alt=''
  w.innerHTML='<div><b role="status"></b><p></p><i><u></u></i></div>';w.prepend(img);pic.append(w)
  const b=w.querySelector('b'),p=w.querySelector('p'),bar=w.querySelector('i')
  const text=(t,s)=>{if(b.textContent!==t)b.textContent=t;p.textContent=s}
  return{w,go(n){text(name+' is loading',n?(n<99?n+'%':'Almost there. Getting the street ready.'):'It can take half a minute the first time.')
      bar.classList.toggle('on',n>0&&n<99);bar.style.setProperty('--n',n/100)},
    slow(){text(name+' is still loading','A slow connection can take a minute or two. You can close this and keep reading.')},
    stop(){text('We could not open the 3D model here','Please try again, or try another browser or device. The pictures and the story are still on this page.');bar.hidden=true}}
}
addEventListener('message',e=>{
  if(!now||e.source!==now.f.contentWindow||!e.data)return
  const{ews,pct}=e.data;if(ews==='close')return close()
  clearTimeout(now.late);now.heard=1
  if(ews==='ready'){now.wait.w.remove();now.f.focus()}
  else if(ews==='error')now.wait.stop()
  else if(ews==='loading'){now.wait.go(Math.max(0,Math.min(99,+pct||0)));late(now)}
})
const late=n=>{n.late=setTimeout(()=>n===now&&n.wait.slow(),45000)}
function open(box){
  if(now)return
  const pic=box.querySelector('.ews-pic'),f=document.createElement('iframe'),off=[]
  f.title=box.dataset.name+' in 3D';f.allow='fullscreen; autoplay'
  const wait=waiting(pic,box.dataset.name)
  if(can3d){f.src=pic.dataset.src;pic.append(f);wait.go(0)}else wait.stop()
  box.classList.add('full');root.classList.add('ews-still')
  // everything outside the box stays out of reach of Tab and screen readers while it fills the window
  for(let e=box;e&&e!==document.body;e=e.parentElement)for(const s of e.parentElement.children)if(s!==e&&!s.inert&&!/^(SCRIPT|STYLE|LINK)$/.test(s.tagName)){s.inert=true;off.push(s)}
  // While a model is open the address carries no #name. Going back to an address that has one would make the browser
  // jump to that place and drop the focus; without it the visitor comes back to the very spot. The name returns on closing.
  const tag=location.hash;if(tag)try{history.replaceState(history.state,'',location.pathname+location.search)}catch(e){}
  const me=now={box,f,off,wait,tag};if(can3d)late(me)
  // a model page that never reports shows its own start screen instead
  f.addEventListener('load',()=>setTimeout(()=>{if(me===now&&!me.heard){clearTimeout(me.late);wait.w.remove()}},4000))
  history.pushState({ews:1},'');box.querySelector('.ews-bar button').focus({preventScroll:true})
}
function shut(){
  if(!now)return
  const{box,f,off,wait,late,tag}=now;now=null;clearTimeout(late)
  f.remove();wait.w.remove();box.classList.remove('full');root.classList.remove('ews-still');off.forEach(e=>e.inert=false)
  if(tag)try{history.replaceState(history.state,'',tag)}catch(e){}
  document.querySelector('[data-open="'+box.id+'"]').focus({preventScroll:true})
}
const close=()=>history.state&&history.state.ews?history.back():shut()
document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>open(document.getElementById(b.dataset.open))))
document.querySelectorAll('.ews-bar button').forEach(b=>b.addEventListener('click',close))
addEventListener('popstate',shut)                 // the phone's Back button closes it too
addEventListener('keydown',e=>{if(e.key==='Escape'&&now)close()})
const share=document.getElementById('ews-share'),said=document.getElementById('ews-said')
if(share)share.addEventListener('click',async()=>{
  const url='https://www.duetright.com/explore-west-seattle'
  try{if(navigator.share)return await navigator.share({title:'Explore West Seattle',url})
    await navigator.clipboard.writeText(url);said.textContent='Link copied.'}catch(e){if(e.name!=='AbortError')said.textContent=url}
})

// ---------- every place as one row, and its pin on the painted map ----------
// A place is a <section class="ews-lm" id="..."> anywhere on the page, and an area of the neighborhood is a
// <section class="ews-group"> that stands before its places. The first block of the page holds the list; blocks further down
// add areas and places, and this script brings them all into the one list, in the order they stand in the page: an area
// becomes a heading, a place a numbered row. Nothing in their own markup has to change for that.

// Where each place is: [latitude, longitude]. A place that is not listed here can carry its own spot on its section,
// as data-at="47.5612,-122.3868". Without one it still gets its row and its number, only no pin.
const AT={
  'alaska-junction':[47.5612,-122.3868],'alki-point-lighthouse':[47.5763,-122.4206],'water-taxi':[47.5894,-122.3802],
  'west-seattle-bridge':[47.5712,-122.3505],'jack-block-park':[47.5838,-122.3692],'schmitz-preserve':[47.5745,-122.4015],
  'light-rail-station':[47.5612,-122.3842],'fauntleroy-church':[47.5215,-122.3908],'admiral-theater':[47.5811,-122.3866],
  'luna-park':[47.5954,-122.3862],'camp-long':[47.5558,-122.3735],'alki-statue-of-liberty':[47.5794,-122.4106],
  'hamilton-viewpoint':[47.5930,-122.3866],'seacrest-boathouse':[47.5887,-122.3791],'log-house-museum':[47.5776,-122.4110],
  'duwamish-longhouse':[47.5606,-122.3531],'colman-pool':[47.5297,-122.3997],'me-kwa-mooks':[47.5635,-122.4060],
  'westcrest-park':[47.5220,-122.3430],
  // spots kept ready for places that may join the page (a section's own data-at works just as well)
  'alki-beach':[47.5812,-122.4045],'lincoln-park':[47.5312,-122.3955],'fauntleroy-ferry':[47.5232,-122.3962],'fauntleroy-ferry-terminal':[47.5232,-122.3962]
}
// The map picture is West Seattle cut out of our painted map of Seattle (r/20261213-1/assets/img/wc-map-wseattle.jpg, 1100 x 1650:
// x 70 to 650, y 838 to 1588). In that painting a place sits at x = 145 + (lng + 122.4212) * 5700 and y = 1048 - (lat - 47.5762) * 8400,
// fitted on Alki Point, Duwamish Head, West Point, Point Williams, Green Lake and Lake Union. These give the share of the cut's width and height.
const mapX=lng=>(75+(lng+122.4212)*5700)/580,mapY=lat=>(210-(lat-47.5762)*8400)/750
// Small pictures we made for the rows, in thumbs/ beside this file: the place, and the end of the address of the picture
// its small one was made from. A row shows ours only while its place still shows that very picture. A place that has a
// new picture, or is not listed here, shows its own picture in its row (the smallest size it offers that is still sharp).
const SMALL={
  'alaska-junction':'junction-street.webp?v=d80aa302','light-rail-station':'light-rail-platform.webp?v=3a4013a5',
  'admiral-theater':'6b31ecd433d0dd7ce57f08f7_admiral-theater-front-1600.webp','schmitz-preserve':'schmitz-preserve-stump.webp?v=54e42838',
  'alki-point-lighthouse':'lighthouse-day.webp?v=dd5620b6','west-seattle-bridge':'west-seattle-bridge-day.webp?v=646dcccc',
  'jack-block-park':'jack-block-day.webp?v=41765085','water-taxi':'water-taxi-late-day.webp?v=c7fb5619',
  'luna-park':'6b31eeaebaf70c64eb3ffd29_luna-park-1600.webp'
}
const beside=f=>new URL(f,import.meta.url).href

const list=document.getElementById('ews-list'),items=[],areas=[]
let cur=null,hot=null,tell=()=>{}
const calm=()=>root.classList.contains('motion-off')||matchMedia('(prefers-reduced-motion: reduce)').matches
const top=e=>e.getBoundingClientRect().top
const under=()=>(parseFloat(getComputedStyle(root).getPropertyValue('--nav-h'))||68)+14          // just below the site's fixed header
const address=h=>{try{history.replaceState(history.state,'',h||location.pathname+location.search)}catch(e){}}
// the smallest of a picture's own sizes that is still sharp in a row
const small=img=>{
  const c=(img.getAttribute('srcset')||'').split(',').map(s=>s.trim().split(/\s+/)).filter(a=>a[0]&&/^\d+w$/.test(a[1]||'')).map(a=>[parseInt(a[1]),a[0]]).sort((a,b)=>a[0]-b[0])
  return(c.find(a=>a[0]>=400)||c[c.length-1]||[0,img.getAttribute('src')])[1]
}

function fold(it){it.s.classList.remove('is-open');it.tog.setAttribute('aria-expanded','false');if(cur===it)cur=null;fit()}
// Every closed row is the same height. Its name, its "where" line and the start of its story share four lines, three on
// small screens (the stylesheet leaves the story out there): a long name or a long "where" line leaves less of the story.
function fit(){
  const all=matchMedia('(max-width:699px)').matches?3:4
  const lines=e=>e?Math.max(1,Math.round(e.getBoundingClientRect().height/(parseFloat(getComputedStyle(e).lineHeight)||20))):0
  const shut=items.filter(it=>it!==cur)
  for(const it of shut){it.s.style.removeProperty('--wl');it.s.style.removeProperty('--il');it.s.classList.remove('is-bare','is-short')}
  const need=shut.map(it=>[lines(it.h),lines(it.where)])                    // read them all first, then write
  shut.forEach((it,i)=>{
    const[a,b]=need[i],wl=Math.max(0,Math.min(b,all-a)),il=Math.max(0,all-a-wl)
    it.s.style.setProperty('--wl',wl||1);it.s.style.setProperty('--il',il||1)
    it.s.classList.toggle('is-short',!wl);it.s.classList.toggle('is-bare',!il)           // no room left for that line at all
  })
}
// Opens a row. The row stays where it is on the screen while another one closes above it, and then comes up under the header if it is low.
function show(it,o={}){
  if(now)return
  const y=top(it.s)
  if(cur&&cur!==it)fold(cur)
  if(cur!==it){cur=it;it.s.classList.add('is-open');it.tog.setAttribute('aria-expanded','true')}
  scrollBy({top:top(it.s)-y,behavior:'instant'})
  const d=top(it.s)-under()
  if(o.go||d<0||d>innerHeight*.3)scrollBy({top:d,behavior:o.jump||calm()?'instant':'smooth'})
  if(o.focus)it.tog.focus({preventScroll:true})
  if(!o.keep)address('#'+it.id)
  tell()
}
function hide(it,o={}){
  fold(it);address('')
  const d=top(it.s)-under();if(d<0)scrollBy({top:d,behavior:'instant'})        // closed from far down an open row: stay with it
  if(o.focus)it.tog.focus({preventScroll:true})
  tell()
}

function rows(){
  const title=s=>s.querySelector('.lm-h')||s.querySelector('h2,h3')              // a place's name
  const all=[...document.querySelectorAll('.ews-lm,.ews-group')].filter(s=>s.matches('.ews-group')||(s.id&&title(s)&&s.querySelector('.wrap')))
  for(const s of all)if(s.parentElement!==list)list.append(s)
  const secs=[],areaOf=new Map;let area=null
  for(const s of all){if(s.matches('.ews-group'))areas.push(area={s,of:[]});else{secs.push(s);areaOf.set(s,area)}}
  secs.forEach((s,i)=>{
    const h=title(s),name=h.textContent.trim(),big=s.querySelector('.ews-pic img'),where=s.querySelector('.where')
    const spot=(s.dataset.at?s.dataset.at.split(','):AT[s.id]||[]).map(Number)
    const it={s,h,where,id:s.id,n:i+1,name,at:spot.length===2&&spot.every(isFinite)?[mapX(spot[1]),mapY(spot[0])]:null}
    h.classList.add('ews-name');if(areaOf.get(s))areaOf.get(s).of.push(it)
    // the name becomes the button that opens and closes the row
    const tog=it.tog=document.createElement('button');tog.type='button';tog.className='ews-tog';tog.setAttribute('aria-expanded','false')
    tog.append(...h.childNodes);h.append(tog)
    const parts=[...s.children].filter(e=>e.matches('.wrap')).slice(1)
    parts.forEach((e,k)=>{if(!e.id)e.id=s.id+'-part-'+(k+1)});if(parts.length)tog.setAttribute('aria-controls',parts.map(e=>e.id).join(' '))
    tog.addEventListener('click',()=>cur===it?hide(it):show(it))
    // the small picture of a closed row
    if(big){
      const th=new Image(480,270);th.className='ews-th';th.alt='';th.decoding='async';th.loading='lazy'
      const own=small(big),made=SMALL[s.id],ours=!!made&&(big.getAttribute('src')||'').endsWith('/'+made)
      th.onerror=()=>{th.onerror=null;if(th.src!==own)th.src=own}
      th.src=ours?beside('thumbs/'+s.id+'.webp'):own;s.prepend(th)
    }
    // at the foot of an open row: close it, or go on to the next place
    const foot=document.createElement('div'),end=document.createElement('button');foot.className='ews-foot';end.type='button';end.className='ews-shut';end.textContent='Close'
    end.addEventListener('click',()=>hide(it,{focus:true}));foot.append(end);s.append(foot);it.foot=foot
    if(where&&it.at){const m=it.onmap=document.createElement('button');m.type='button';m.className='ews-onmap';m.textContent='See it on the map';where.append(' ',m)}
    s.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')heat(it)});s.addEventListener('pointerleave',()=>heat(null))
    tog.addEventListener('focus',()=>heat(it));tog.addEventListener('blur',()=>heat(null))
    items.push(it)
  })
  items.forEach((it,i)=>{
    const next=items[i+1];if(!next)return
    const b=document.createElement('button');b.type='button';b.className='ews-on';b.textContent='Next: '+next.name
    b.addEventListener('click',()=>show(next,{go:1,focus:true}));it.foot.append(b)
  })
  // an area's heading lights up its pins on the map
  for(const a of areas){
    const near=on=>{for(const it of a.of)if(it.pin)it.pin.classList.toggle('is-near',on)}
    a.s.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')near(true)});a.s.addEventListener('pointerleave',()=>near(false))
  }
  fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit)
  if('ResizeObserver'in self){let w=0;new ResizeObserver(()=>{if(list.clientWidth!==w){w=list.clientWidth;fit()}}).observe(list)}else addEventListener('resize',fit)
}
// a row and its pin light up together
function heat(it,row){
  if(hot===it)return
  if(hot){hot.pin&&hot.pin.classList.remove('is-hot');hot.s.classList.remove('is-hot')}
  hot=it
  if(it){it.pin&&it.pin.classList.add('is-hot');if(row)it.s.classList.add('is-hot')}
  tell()
}

// The pins. Places that stand close together would hide each other, so the pins move apart just enough and a fine line
// leads each one back to its true spot.
function pins(){
  const box=document.querySelector('.ews-map-box'),pts=items.filter(it=>it.at&&it.at.every(v=>v>.02&&v<.98));if(!box||!pts.length)return false
  const NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg'),hold=document.createElement('div'),tip=document.createElement('div')
  svg.setAttribute('class','ews-map-lines');svg.setAttribute('aria-hidden','true');hold.className='ews-pins';hold.setAttribute('aria-hidden','true')
  tip.className='ews-map-tip';tip.hidden=true
  for(const it of pts){
    const b=it.pin=document.createElement('button');b.type='button';b.className='ews-pin';b.tabIndex=-1;b.textContent=it.n
    b.addEventListener('click',()=>show(it,{go:1,focus:true}))
    b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')heat(it,1)});b.addEventListener('pointerleave',()=>heat(null))
    hold.append(b)
    if(it.onmap)it.onmap.addEventListener('click',()=>{
      box.scrollIntoView({block:'center',behavior:calm()?'instant':'smooth'})
      if(!calm()){b.classList.remove('is-ping');void b.offsetWidth;b.classList.add('is-ping')}
    })
  }
  box.append(svg,hold,tip)
  const R=31,EDGE=17
  const place=()=>{
    const W=box.clientWidth,H=box.clientHeight;if(!W||!H)return
    const p=pts.map(it=>({ax:it.at[0]*W,ay:it.at[1]*H,x:it.at[0]*W,y:it.at[1]*H}))
    for(let k=0;k<260;k++){
      const pull=k<200?.05:0;let hit=false                       // the last rounds only push apart, so no two pins touch
      for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){
        let dx=p[j].x-p[i].x,dy=p[j].y-p[i].y,d=Math.hypot(dx,dy);if(d>=R)continue
        if(d<.5){dx=Math.cos(i*2.4+j);dy=Math.sin(i*2.4+j);d=1}
        const m=(R-d)/2/d;p[i].x-=dx*m;p[i].y-=dy*m;p[j].x+=dx*m;p[j].y+=dy*m;hit=true
      }
      for(const q of p){q.x=Math.min(W-EDGE,Math.max(EDGE,q.x+(q.ax-q.x)*pull));q.y=Math.min(H-EDGE,Math.max(EDGE,q.y+(q.ay-q.y)*pull))}
      if(!hit&&!pull)break
    }
    let lines=''
    pts.forEach((it,i)=>{
      const q=p[i],d=Math.hypot(q.x-q.ax,q.y-q.ay);it.x=q.x;it.y=q.y
      it.pin.style.left=q.x.toFixed(1)+'px';it.pin.style.top=q.y.toFixed(1)+'px'
      if(d<18)return                                           // the true spot is still under the pin
      const ex=(q.x-(q.x-q.ax)/d*15).toFixed(1),ey=(q.y-(q.y-q.ay)/d*15).toFixed(1),a=q.ax.toFixed(1)+' '+q.ay.toFixed(1)
      lines+='<path class="u" d="M'+a+'L'+ex+' '+ey+'"/><path class="l" d="M'+a+'L'+ex+' '+ey+'"/><circle cx="'+q.ax.toFixed(1)+'" cy="'+q.ay.toFixed(1)+'" r="2.6"/>'
    })
    svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.innerHTML=lines;tell()
  }
  // The name of the place under the pointer, or of the open row, beside its pin: above, below, right or left of it,
  // whichever covers the fewest other pins.
  tell=()=>{
    for(const it of pts)it.pin.classList.toggle('is-on',it===cur)
    const it=hot&&hot.pin?hot:cur&&cur.pin?cur:null;if(!it||it.x==null){tip.hidden=true;return}
    tip.textContent=it.name;tip.hidden=false;tip.style.left=tip.style.top='0'
    const W=box.clientWidth,H=box.clientHeight,w=tip.offsetWidth,h=tip.offsetHeight,G=22
    const fit=(x,y)=>[Math.min(W-6-w,Math.max(6,x)),Math.min(H-6-h,Math.max(6,y))]
    const covers=([x,y])=>pts.reduce((n,p)=>n+(Math.hypot(Math.max(x-p.x,0,p.x-x-w),Math.max(y-p.y,0,p.y-y-h))<(p===it?19:15)?(p===it?9:1):0),0)
    const at=[fit(it.x-w/2,it.y-G-h),fit(it.x-w/2,it.y+G),fit(it.x+G,it.y-h/2),fit(it.x-G-w,it.y-h/2)].reduce((a,b)=>covers(b)<covers(a)?b:a)
    tip.style.left=at[0].toFixed(1)+'px';tip.style.top=at[1].toFixed(1)+'px'
  }
  place();if('ResizeObserver'in self)new ResizeObserver(place).observe(box);else addEventListener('resize',place)
  return true
}

if(list){
  try{
    rows();self.__ewsOn=1;root.classList.add('ews-rows')
    let pinned=false;try{pinned=pins()}catch(e){console.error('[ews] map',e)}
    root.classList.toggle('ews-pinned',!!pinned)             // the words about the pins show only with the pins
    // a link to one place, such as /explore-west-seattle#luna-park, opens that row
    const linked=jump=>{let id='';try{id=decodeURIComponent(location.hash.slice(1))}catch(e){}
      const it=items.find(i=>i.id===id);if(it)show(it,{go:1,jump,keep:true,focus:!jump})
      else if(id==='places')scrollBy({top:top(list)-under(),behavior:jump||calm()?'instant':'smooth'})       // the long page's index: here the list is the index
      return it}
    addEventListener('hashchange',()=>linked(false))
    const first=linked(true)
    // pictures and the font can still move the page a little after the first jump; settle once more unless the visitor has moved
    if(first&&document.readyState!=='complete'){
      let moved=false;const mark=()=>{moved=true};['wheel','touchstart','keydown','pointerdown'].forEach(t=>addEventListener(t,mark,{once:true,passive:true}))
      addEventListener('load',()=>{if(!moved&&cur===first)scrollBy({top:top(first.s)-under(),behavior:'instant'})},{once:true})
    }
  }catch(e){root.classList.remove('ews-rows','ews-pinned');console.error('[ews] rows',e)}       // on any surprise the places show in full, as before
}
