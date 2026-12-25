const $=i=>document.getElementById(i),box=$('u17-box'),stage=$('u17-stage'),go=$('u17-go'),root=document.documentElement
let frame=null,others=[]
function open(){
  if(frame)return
  frame=document.createElement('iframe')
  frame.title='Our excavator in 3D';frame.allow='fullscreen; autoplay; xr-spatial-tracking';frame.src=stage.dataset.src
  stage.append(frame);box.classList.add('full');root.classList.add('u17-still')
  // everything outside the box stays out of reach of Tab and screen readers while it fills the window
  for(let e=box;e&&e!==document.body;e=e.parentElement)for(const s of e.parentElement.children)if(s!==e&&!s.inert&&!/^(SCRIPT|STYLE|LINK)$/.test(s.tagName)){s.inert=true;others.push(s)}
  history.pushState({u17:1},'')
  frame.addEventListener('load',()=>frame&&frame.focus())
}
function shut(){
  if(!frame)return
  frame.remove();frame=null;box.classList.remove('full');root.classList.remove('u17-still')
  others.forEach(e=>e.inert=false);others=[];go.focus({preventScroll:true})
}
const close=()=>history.state&&history.state.u17?history.back():shut()
go.addEventListener('click',open);$('u17-close').addEventListener('click',close)
addEventListener('popstate',shut)                 // the phone's Back button closes it too
addEventListener('keydown',e=>{if(e.key==='Escape'&&frame)close()})
$('u17-share').addEventListener('click',async()=>{
  const url='https://www.duetright.com/u17',said=$('u17-said')
  try{if(navigator.share)return await navigator.share({title:'Drive our mini excavator',url})
    await navigator.clipboard.writeText(url);said.textContent='Link copied.'}catch(e){if(e.name!=='AbortError')said.textContent=url}
})
