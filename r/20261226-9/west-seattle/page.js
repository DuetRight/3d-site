// Opens a landmark's 3D model over the whole window and brings the visitor back to the same spot.
const root=document.documentElement
let now=null
function open(box){
  if(now)return
  const pic=box.querySelector('.ews-pic'),f=document.createElement('iframe'),off=[]
  f.title=box.dataset.name+' in 3D';f.allow='fullscreen; autoplay';f.src=pic.dataset.src
  pic.append(f);box.classList.add('full');root.classList.add('ews-still')
  // everything outside the box stays out of reach of Tab and screen readers while it fills the window
  for(let e=box;e&&e!==document.body;e=e.parentElement)for(const s of e.parentElement.children)if(s!==e&&!s.inert&&!/^(SCRIPT|STYLE|LINK)$/.test(s.tagName)){s.inert=true;off.push(s)}
  now={box,f,off};history.pushState({ews:1},'')
  f.addEventListener('load',()=>now&&f.focus())
}
function shut(){
  if(!now)return
  const{box,f,off}=now;now=null
  f.remove();box.classList.remove('full');root.classList.remove('ews-still');off.forEach(e=>e.inert=false)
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
