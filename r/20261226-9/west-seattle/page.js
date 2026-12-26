// Opens a landmark's 3D model over the whole window and brings the visitor back to the same spot.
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
  const me=now={box,f,off,wait};if(can3d)late(me)
  // a model page that never reports shows its own start screen instead
  f.addEventListener('load',()=>setTimeout(()=>{if(me===now&&!me.heard){clearTimeout(me.late);wait.w.remove()}},4000))
  history.pushState({ews:1},'');box.querySelector('.ews-bar button').focus({preventScroll:true})
}
function shut(){
  if(!now)return
  const{box,f,off,wait,late}=now;now=null;clearTimeout(late)
  f.remove();wait.w.remove();box.classList.remove('full');root.classList.remove('ews-still');off.forEach(e=>e.inert=false)
  document.querySelector('[data-open="'+box.id+'"]').focus({preventScroll:true})
}
const close=()=>history.state&&history.state.ews?history.back():shut()
document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>open(document.getElementById(b.dataset.open))))
document.querySelectorAll('.ews-bar button').forEach(b=>b.addEventListener('click',close))
addEventListener('popstate',shut)                 // the phone's Back button closes it too
addEventListener('keydown',e=>{if(e.key==='Escape'&&now)close()})
const share=document.getElementById('ews-share'),said=document.getElementById('ews-said')
share.addEventListener('click',async()=>{
  const url='https://www.duetright.com/explore-west-seattle'
  try{if(navigator.share)return await navigator.share({title:'Explore West Seattle',url})
    await navigator.clipboard.writeText(url);said.textContent='Link copied.'}catch(e){if(e.name!=='AbortError')said.textContent=url}
})
