(()=>{
const M={"alki": {"name": "Alki", "text": "A curbless blue-gray microcement shower in place of dark tile and glass block.", "labels": ["Today", "Our design"], "orbit": [-19, 57]}, "admiral": {"name": "Admiral", "text": "The tub becomes a walk-in shower with a half wall and clear glass.", "labels": ["Today", "Our design"], "orbit": [48, 54]}, "genesee": {"name": "Genesee", "text": "A microcement walk-in shower beside a freestanding tub.", "labels": ["Today", "Our design"], "orbit": [25, 60]}, "south-delridge": {"name": "South Delridge", "text": "A new microcement floor and a new toilet around the curved shower.", "labels": ["Today", "Our design"], "orbit": [8, 32]}, "seaview": {"name": "Seaview", "text": "A leak behind the toilet, opened, repaired and closed up.", "labels": ["Today", "After the repair"], "orbit": [36, 70]}, "magnolia-tub": {"name": "Magnolia tub", "text": "A built-in tub with flamingo pink microcement in place of the clawfoot.", "labels": ["Today", "Our design"], "orbit": [-52, 57]}, "magnolia-shower": {"name": "Magnolia shower", "text": "From open framing to a large walk-in microcement shower.", "labels": ["Today", "Our design"], "orbit": [15, 50]}, "central-district": {"name": "Central District", "text": "A sand-colored walk-in shower takes the place of the tub.", "labels": ["Today", "Our design"], "orbit": [-39, 57]}, "licton-springs": {"name": "Licton Springs", "text": "An ivory microcement shower with black fixtures and an olive floor.", "labels": ["Today", "Our design"], "orbit": [27, 60]}, "sunset-hill": {"name": "Sunset Hill", "text": "Large tile, a glass panel and a lighter vanity under the sloped ceiling.", "labels": ["Today", "Our design"], "orbit": [-58, 60]}, "bryant": {"name": "Bryant", "text": "Seamless microcement over the mosaic tile, with a blue back wall.", "labels": ["Today", "Our design"], "orbit": [32, 65]}, "broadview": {"name": "Broadview", "text": "The hall bath gets a glass shower, a separate tub and a double vanity.", "labels": ["Today", "Our design"], "orbit": [36, 40]}, "south-park": {"name": "South Park", "text": "Leak repair around the washer closet and the tub next to it.", "labels": ["Today", "After the repair"], "orbit": [13, 41]}, "crown-hill": {"name": "Crown Hill", "text": "A retractable awning over a third-floor deck.", "labels": ["Awning in", "Awning out"], "orbit": [24, 69]}};
const B=new URL('.',document.currentScript.src).href;
const root=document.querySelector('.dr3d')||document.body;
let d,mv,img,id,ready;
const $=s=>d.querySelector(s);
function build(){
  self.ModelViewerElement=Object.assign(self.ModelViewerElement||{},{meshoptDecoderLocation:B+'meshopt_decoder.js'});
  ready=import(B+'model-viewer.min.js');
  d=document.createElement('dialog');d.className='op-dlg';d.setAttribute('aria-labelledby','op-name');
  d.innerHTML='<div class="op-top"><div><h3 id="op-name"></h3><p data-text></p></div><button type="button" data-close>Close</button></div><div class="op-view"><model-viewer camera-controls touch-action="pan-y" interaction-prompt="none" shadow-intensity="0.6" exposure="0.92" tone-mapping="neutral" environment-image="neutral" field-of-view="28deg"></model-viewer><img alt="" hidden></div><div class="op-bar"><button type="button" data-s="today"></button><button type="button" data-s="new"></button><button type="button" data-reset>Reset view</button><span data-msg aria-live="polite"></span></div>';
  root.append(d);mv=$('model-viewer');img=$('.op-view img');
  $('[data-close]').onclick=()=>d.close();
  d.addEventListener('click',e=>{if(e.target===d)d.close()});
  d.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>show(b.dataset.s));
  $('[data-reset]').onclick=()=>{const[a,p]=M[id].orbit;mv.cameraOrbit='auto auto auto';requestAnimationFrame(()=>{mv.cameraOrbit=a+'deg '+p+'deg 105%';mv.cameraTarget='auto auto auto'})};
  mv.addEventListener('load',()=>{if(!mv.hidden)say('Drag to turn, pinch or scroll to zoom')});
  mv.addEventListener('error',()=>say('The model did not load. Close it and try again.'));
  ready.catch(()=>say('The model did not load. Close it and try again.'));
}
const say=t=>{$('[data-msg]').textContent=t};
function show(s){
  const m=M[id],n=s==='new';
  mv.hidden=!n;img.hidden=n;$('[data-reset]').hidden=!n;
  d.querySelectorAll('[data-s]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===s));
  if(!n){img.src=B+'today/'+id+'.webp';img.alt=m.name+' before our work, blurred for privacy';say('Blurred to protect the client\u2019s privacy');return}
  const src=B+'models/'+id+'.glb',[a,p]=m.orbit;
  if(mv.getAttribute('src')===src){say('Drag to turn, pinch or scroll to zoom');return}
  say('Loading the model');
  mv.setAttribute('min-camera-orbit',(a-50)+'deg 15deg auto');mv.setAttribute('max-camera-orbit',(a+50)+'deg 88deg auto');
  mv.setAttribute('camera-orbit',a+'deg '+p+'deg 105%');mv.setAttribute('alt',m.name+', '+m.labels[1]+'. '+m.text);mv.setAttribute('src',src);
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-op-open]');if(!b)return;
  if(!d)build();id=b.dataset.opOpen;const m=M[id];
  $('#op-name').textContent=m.name;$('[data-text]').textContent=m.text;$('[data-s=today]').textContent=m.labels[0];$('[data-s=new]').textContent=m.labels[1];
  d.showModal();show('new')});
})();
