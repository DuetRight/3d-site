(()=>{
'use strict';
const $=(s,p=document)=>p.querySelector(s), all=(s,p=document)=>[...p.querySelectorAll(s)];
const page=document.body.dataset.service, stage=$('#stage'), tour=$('#tour'), motion=$('#motion');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let still=reduced.matches, current=-1, active=null, tick=0, glideId=0;
let targetFocus=-1;
const captions=all('.caption'), scenes=all('.scene'), stops=all('.rail button'), slats=all('.slat'), gap=$('.gap');
const LAST=Math.max(0,stops.length-1);
const clamp=x=>Math.min(1,Math.max(0,x)), smooth=x=>{const t=clamp(x);return t*t*(3-2*t)};
// Motor-like lift profile: gentle start, steady travel, soft stop at the header.
const ease=x=>{const t=clamp(x);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2};
function stopGlide(){if(glideId){cancelAnimationFrame(glideId);glideId=0}}
function load(v){if(v&&!v.hasAttribute('src')){v.src=v.dataset.src;v.load()}}
// Tour posters load one stop ahead instead of all at once.
function prime(v){if(v&&!v.getAttribute('poster')&&v.dataset.poster)v.poster=v.dataset.poster}
// Process clips (engraving, carving, printing) restart from their first frame each time a visitor arrives.
function play(v){
  if(active!==v){
    active?.pause();active=v;
    if(v&&v.hasAttribute('data-restart')){clearTimeout(v._hold);v.classList.remove('rewind');if(v.readyState>0)v.currentTime=0;else v._fresh=true}
  }
  if(!v)return;
  if(still||document.hidden){v.pause();return}
  load(v);
  if(v._fresh&&v.readyState>0){v.currentTime=0;v._fresh=false}
  if(v.paused&&!v.ended&&!v.error)v.play().catch(()=>{});
}
// Four hinged sections ride up the tracks as one chain; each one tilts back into the ceiling track as it passes the header.
function door(L){
  for(const s of slats){
    const t=+s.dataset.t,b=+s.dataset.b,k=clamp((L-t)/(b-t)),ang=82*k;
    s.style.transform='translateY('+(-100*L).toFixed(3)+'%) perspective(1100px) rotateX('+ang.toFixed(2)+'deg)';
    s.style.filter=k>0?'brightness('+(1-.5*k).toFixed(3)+')':'';
    s.style.visibility=L>b+.01?'hidden':'';
  }
  if(gap){gap.style.top=(100*(1-L)).toFixed(3)+'%';gap.style.opacity=L>.004&&L<.99?'1':'0'}
}
function refresh(){
  tick=0;
  if(!stage){play($('video'));return}
  const h=stage.offsetHeight, pos=-tour.getBoundingClientRect().top/h;
  const p=still?Math.round(pos):pos, stop=Math.max(0,Math.min(LAST,Math.round(p)));
  const machines=scenes.slice(1), M=machines.length;
  const inside=$('.inside'), insideVideo=$('.inside video'), facade=$('.facade'), opening=$('.opening');
  if(current!==stop){
    current=stop;$('#chapters').value=String(stop);
    captions.forEach((a,i)=>{a.hidden=i!==stop});
    stops.forEach((b,i)=>{if(i===stop)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
    $('#prev').disabled=!stop;$('#next').disabled=false;
    stage.className=['at-front','at-shop'][stop]||'at-bench';
  }
  document.body.classList.toggle('solid',pos>LAST+.18);
  const mobile=matchMedia('(max-width:700px),(max-aspect-ratio:4/5)').matches;
  // Garage: the hero frames the closed door; scrolling toward stop 1 lifts the sections, then walks in.
  const heroT=still?(stop?1:0):smooth(p/.42);
  const lift=still?(stop?1.04:0):1.04*ease((p-.1)/.58);
  const zoom=still?(stop?1:0):smooth((p-.6)/.4);
  door(lift);
  if(still){
    scenes.forEach((scene,i)=>{scene.style.visibility=(stop<=1?i===0:i===stop-1)?'visible':'hidden';scene.style.opacity='';scene.style.transform=''});
    if(inside)inside.style.transform='';
  }else{
    const shopOut=smooth((p-1.25)/.55);
    scenes[0].style.visibility=shopOut<1?'visible':'hidden';
    scenes[0].style.opacity=1-shopOut;
    if(inside)inside.style.transform=p>1&&!mobile?'scale('+(1+.16*shopOut)+')':'';
    if(p<1.25){
      machines.forEach(sc=>{sc.style.visibility='hidden';sc.style.opacity='0';sc.style.transform=''});
    }else if(p<2){
      const s=smooth((p-1.25)/.55);
      machines.forEach((sc,m)=>{
        if(m===0){sc.style.visibility='visible';sc.style.opacity=s;sc.style.transform='translateX('+(4*(1-s))+'%) scale('+(1.05-.05*s)+')'}
        else{sc.style.visibility='hidden';sc.style.opacity='0';sc.style.transform=''}
      });
    }else{
      const lo=Math.min(M-2,Math.floor(p)-2), hi=lo+1, s=smooth((p-(lo+2)-.22)/.56);
      machines.forEach((sc,m)=>{
        if(m===lo){sc.style.visibility=s<1?'visible':'hidden';sc.style.opacity=1-s;sc.style.transform='translateX('+(-7*s)+'%) scale('+(1-.03*s)+')'}
        else if(m===hi&&s>0){sc.style.visibility='visible';sc.style.opacity=s;sc.style.transform='translateX('+(7*(1-s))+'%) scale('+(0.97+.03*s)+')'}
        else{sc.style.visibility='hidden';sc.style.opacity='0';sc.style.transform=''}
      });
    }
  }
  const cs=getComputedStyle(stage), hx=parseFloat(cs.getPropertyValue('--hero-x'))||0, hy=parseFloat(cs.getPropertyValue('--hero-y'))||0, hs=parseFloat(cs.getPropertyValue('--hero-s'))||1;
  const endScale=Math.max(.74,h/((opening?.offsetHeight)||h)-.94), back=1-heroT;
  facade.style.transform='translate(calc(-50% + '+(hx*back).toFixed(3)+'vw), calc(-50% + '+(hy*back).toFixed(3)+'svh)) scale('+((1-back*(1-hs))*(1+zoom*endScale)).toFixed(4)+')';
  if(mobile){
    const pan=still?.5:clamp((pos-1)/.44);
    insideVideo.style.objectPosition=(9+76*pan)+'% center';
    stage.style.setProperty('--scrim',still?(stop===1?'0':'1'):p<1.25?(1-heroT).toFixed(3):smooth((p-1.25)/.55).toFixed(3));
  }
  else{insideVideo.style.objectPosition='';stage.style.removeProperty('--scrim')}
  const fade=still?1:stop<2?1-clamp((Math.abs(p-stop)-.08)*3.25):1-clamp((Math.abs(p-stop)-.18)*4.2);
  captions[stop].style.opacity=fade;
  captions[stop].inert=fade<.18;
  if(targetFocus===stop&&Math.abs(pos-targetFocus)<.025){
    captions[stop].querySelector('button')?.focus({preventScroll:true});targetFocus=-1;
  }
  for(const i of [stop-2,stop-1,stop])if(i>=1&&scenes[i])prime($('video',scenes[i]));
  if(!still&&stop>=1&&stop<LAST){const nxt=$('video',scenes[stop]);if(nxt)load(nxt)}
  if(pos>LAST+.9||stop<1){play(null);return}
  play(stop===1?insideVideo:$('video',scenes[stop-1]));
}
function schedule(){if(!tick)tick=requestAnimationFrame(refresh)}
function setMotion(value){
  still=value;document.body.classList.toggle('still',still);
  motion.textContent=still?'▷':'Ⅱ';motion.setAttribute('aria-label',still?'Play motion':'Pause motion');
  // With motion paused, show each finished piece: a still of the end state laid over the clip.
  all('video[data-end]').forEach(v=>{
    clearTimeout(v._hold);v.classList.remove('rewind');
    let shot=v.nextElementSibling?.classList.contains('endshot')?v.nextElementSibling:null;
    if(still&&!shot){shot=document.createElement('img');shot.className='endshot';shot.alt='';shot.setAttribute('aria-hidden','true');shot.src=v.dataset.end;v.after(shot)}
    if(shot)shot.hidden=!still;
  });
  if(!still&&active&&active.ended&&active.hasAttribute('data-restart'))active.currentTime=0;
  refresh()
}
all('video').forEach(v=>{
  v.addEventListener('error',()=>{v.style.visibility='hidden';v.parentElement.style.background='center/cover url("'+(v.getAttribute('poster')||v.dataset.poster)+'")';if(!stage)v.style.opacity=0});
  v.addEventListener('loadedmetadata',()=>{if(v._fresh){v.currentTime=0;v._fresh=false}});
  // Hold the finished piece for a moment, then start the process again with a soft dip.
  v.addEventListener('ended',()=>{
    if(v.dataset.hold==='end'||!v.hasAttribute('data-restart'))return;
    clearTimeout(v._hold);
    v._hold=setTimeout(()=>{
      if(active!==v||still||document.hidden)return;
      v.classList.add('rewind');
      v._hold=setTimeout(()=>{v.classList.remove('rewind');if(active!==v||still||document.hidden)return;v.currentTime=0;v.play().catch(()=>{})},300);
    },+v.dataset.hold||2200);
  });
});
function go(n,keyboard=false){
  stopGlide();
  targetFocus=keyboard?n:-1;
  if(n>LAST){$('#services').scrollIntoView({behavior:still?'instant':'smooth'});return}
  const dest=scrollY+tour.getBoundingClientRect().top+Math.max(0,n)*stage.offsetHeight;
  if(still){window.scrollTo({top:dest,behavior:'instant'});return}
  const from=scrollY, diff=dest-from, stepDelta=Math.abs(n-current);
  if(Math.abs(diff)<2)return;
  if(stepDelta===1&&current>=0){
    const ms=(current===0&&n===1)||(current===1&&n===0)?2600:(current===1&&n===2)||(current===2&&n===1)?1600:950;
    const t0=performance.now();
    const step=now=>{
      const u=Math.min(1,(now-t0)/ms);
      const e=u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
      window.scrollTo({top:from+diff*e,behavior:'instant'});
      if(u<1)glideId=requestAnimationFrame(step);else glideId=0;
    };
    glideId=requestAnimationFrame(step);
    return;
  }
  stage.classList.add('jumping');
  window.scrollTo({top:dest,behavior:'instant'});
  requestAnimationFrame(()=>requestAnimationFrame(()=>stage.classList.remove('jumping')));
}
if(stage){
  stops.forEach((b,i)=>$('#chapters').add(new Option(b.title,String(i))));
  $('#chapters').value='0';$('#chapters').onchange=e=>go(+e.target.value);
  all('[data-stop]').forEach(b=>b.onclick=e=>go(+b.dataset.stop,!e.detail&&b.classList.contains('enter')));
  $('#prev').onclick=()=>go(current-1);$('#next').onclick=()=>go(current+1);
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  addEventListener('wheel',stopGlide,{passive:true});
  addEventListener('touchstart',stopGlide,{passive:true});
  addEventListener('pointerdown',e=>{if(!e.target.closest('.enter,.tourbar'))stopGlide()},{passive:true});
  addEventListener('keydown',e=>{
    if(!e.target.closest('select,input,textarea')&&!['Enter',' '].includes(e.key))stopGlide();
    if(!tour.contains(e.target)||e.target.closest('select,input,textarea')||$('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||tour.getBoundingClientRect().bottom<stage.offsetHeight-.5)return;
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();go(current+(e.key==='ArrowRight'?1:-1),true)}
  });
}
motion.onclick=()=>setMotion(!still);
reduced.addEventListener('change',e=>setMotion(e.matches));
document.addEventListener('visibilitychange',schedule);
setMotion(still);
const menu=$('#menu'),brief=$('#brief'), form=$('#request'), review=$('#review'), letter=$('#letter'),status=$('#status');
let opener, manual=false, generated='';
function openDialog(d,b){
  const old=$('dialog[open]');
  if(old)old.close();else opener=b;
  d.showModal();d.scrollTop=0;
}
all('dialog').forEach(d=>{
  $('.close',d).onclick=()=>d.close();
  d.addEventListener('click',e=>{const r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()});
  d.addEventListener('close',()=>{if(!$('dialog[open]'))opener?.focus({preventScroll:true});if(d===menu)$('.menu').setAttribute('aria-expanded','false')});
});
$('.menu').onclick=e=>{openDialog(menu,e.currentTarget);$('.menu').setAttribute('aria-expanded','true')};
all('a',menu).forEach(a=>a.onclick=()=>menu.close());
all('[data-info]').forEach(b=>b.onclick=()=>openDialog($('#info-'+b.dataset.info),b));
all('.sample').forEach(b=>b.onclick=()=>{
  const d=$('#photo'),pic=$('img',b);
  $('img',d).src=pic.src;$('img',d).alt=pic.alt;$('p',d).textContent=$('strong',b).textContent+' · '+$('small',b).textContent;
  openDialog(d,b)
});
const fields=form.elements;
function edit(){form.hidden=false;review.hidden=true;$('#error').textContent='';brief.scrollTop=0}
all('[data-request]').forEach(b=>b.onclick=()=>{
  fields.service.value=b.dataset.request||page||'';
  edit();openDialog(brief,b)
});
$('#edit').onclick=()=>{edit();fields.idea.focus()};
function fitLetter(){
  letter.style.height='auto';
  letter.style.height=Math.min(Math.max(112,letter.scrollHeight+4),Math.round(innerHeight*.46),400)+'px';
}
function link(){
  const svc=fields.service.value?fields.service.selectedOptions[0].textContent:'help me choose';
  const subject='Studio request - '+svc;
  $('#mail').href='mailto:studios@duetright.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(letter.value.replace(/\r?\n/g,'\r\n'));
}
letter.oninput=()=>{manual=letter.value!==generated;fitLetter();link();status.textContent='';$('#regenerate').hidden=!manual};
$('#regenerate').onclick=()=>{manual=false;form.requestSubmit()};

form.onsubmit=e=>{
  e.preventDefault();const idea=fields.idea.value.trim(),qty=fields.qty.value;
  if(!idea||!fields.qty.validity.valid||!fields.when.validity.valid){
    const field=!idea?fields.idea:!fields.qty.validity.valid?fields.qty:fields.when;
    $('#error').textContent=!idea?'Describe the piece you have in mind.':field===fields.qty?'Choose a whole quantity from 1 to 99,999.':'Check the date or leave it blank.';
    field.setAttribute('aria-invalid','true');field.oninput=()=>field.removeAttribute('aria-invalid');field.focus();return
  }
  const svcLabel=fields.service.value?fields.service.selectedOptions[0].textContent:'Not sure yet, please recommend';
  let whenLabel=fields.when.value;
  if(whenLabel){const dt=new Date(whenLabel+'T12:00:00');if(!isNaN(dt))whenLabel=dt.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}
  generated=['Hi DuetRight Studios,','',idea,'','Service — '+svcLabel,'Quantity — '+qty,whenLabel?'Ideal date — '+whenLabel:null,fields.size.value.trim()?'Size and materials — '+fields.size.value.trim():null,'','Could you let me know the cost and timing?'].filter(s=>s!==null).join('\n');
  if(!manual)letter.value=generated;
  form.hidden=true;review.hidden=false;brief.scrollTop=0;fitLetter();
  status.textContent=manual?'Your edited message is preserved. Rebuild it to replace your edits with the current form details.':'';
  $('#regenerate').hidden=!manual;link();letter.focus({preventScroll:true});
};
$('#copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(letter.value);status.textContent='Copied. Paste into your email when ready.'}
  catch{letter.focus();letter.select();status.textContent='Text selected. Use your device’s Copy command.'}
};
})();
