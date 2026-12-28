// The Junction Retreat house as one three.js group, with lamps, doors, roof and time of day built in.
//   const h = await loadHouse('path/to/house/', renderer, {frontYard:'yard/front-yard.glb', backYard:'yard/back-yard.glb'});  scene.add(h.group);
//   each frame: h.update(dt, camera)
import * as T from 'three';
import {closeness,callTeam,sendTeamHome,worn,wears,shadowSamples,loadParts,loadYard,sunShadow,pose,TIMES,TINT,GAIN,DAYIN,DAYOUT,toneFor,ownTone,aimSun} from './engine.js';
import {skyUniforms,setSky,makeDome,HOURS,skyTimes,skyRow,soft,drift,nightEyes} from './sky.js';
import {makeBirds} from './birds.js';
import {makeLife} from './life.js';
import {walkMap,AREAS,DOORWAYS} from './walk.js';
import {makeField,EDGE} from './field.js';
import {makeForest} from './forest.js';
import {makeMirrors,ROOMS} from './reflect.js';
import {rawPicture,raw} from './raw.js';
import {makeSteam,TUB} from './water.js';
import {image} from './pack.js';
skyTimes(TIMES);      // the hours of sky.js: dawn, the blue hour and a moonlit night
export {TIMES,TINT,GAIN,DAYIN,DAYOUT,pose,toneFor};
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const V=a=>new T.Vector3(a[0],a[2],-a[1]);           // model metres (z up) to three.js (y up)
export const M=v=>[v.x,-v.z,v.y];
const HB={x0:-7.09,x1:.70,y0:-.04,y1:8.29,z:2.56};export const inHouse=p=>p[0]>HB.x0&&p[0]<HB.x1&&p[1]>HB.y0&&p[1]<HB.y1&&p[2]<HB.z;
const FACE={wall_front:[-1,0],wall_back:[1,0],wall_driveway:[0,-1],wall_alley:[0,1]};
const WITH={wall_driveway_fittings:'wall_driveway',front_door:'wall_front',deck_door:'wall_back',pergola:'wall_back',louvers:'wall_back',pergola_screen:'wall_back',blind_living_front:'wall_front',blind_main_front:'wall_front',blind_living_side:'wall_driveway',blind_dining:'wall_driveway',blind_guest_deck:'wall_back',blind_main_high:'wall_alley',blind_guest_alley:'wall_alley'};
const UP=new Set(['roof','ceiling','porch_roof']);      // what comes off when the roof is lifted
const SPEED={softub_cover:.7,louvers:.55,sofa_bed:.7,blinds:.6};
export const ROOM_VIEWS={living:['Living room',[-4.2,1.15,1.55],[-6.9,1.75,.95]],kitchen:['Kitchen',[-3.75,2.75,1.55],[-2.0,.6,1.05]],dining:['Dining',[-1.95,2.75,1.55],[-.3,.4,.9]],entry:['Entry',[-6.6,4.15,1.55],[-4.6,4.75,1.3]],king:['King bedroom',[-3.85,5.5,1.55],[-6.2,7.7,.8]],queen:['Queen bedroom',[-1.95,6.25,1.55],[-.2,7.3,.8]],bath:['Bathroom',[-1.4,5.3,1.55],[-.1,4.5,1.1]],deck:['Deck',[1.35,1.15,1.51],[4.4,3.1,.5]],porch:['Porch',[-8.5,2.6,1.5],[-7.1,4.5,1.1]]};
export async function loadHouse(base,renderer,opt={}){
  toneFor(renderer);const hi=opt.hi!==false,lite=f=>f&&(hi?f:f.replace(/(-lite)?\.glb$/,'-lite.glb'));      // small screens get the lighter gardens
  const fy=opt.frontYard||'',by=opt.backYard??fy.replace('front-yard','back-yard');      // whoever shows one planned garden needs the other: the guest copy has no other ground
  let high=0,todo=0,did=0;const bar=p=>{if(p>high)opt.onProgress?.(high=p)},job=(p,w=1)=>{todo+=w;return p.then(v=>{did+=w;bar(.85*did/Math.max(todo,opt.split?230:480));return v})};      // the files are 85 of 100, the rest is getting ready to draw
  // everything that comes from the net is on its way at the same time. opt.split: the page opens with what one sees from outside, and whoever uses it calls rest() after the first picture (engine.js, loadParts)
  const split=opt.split?{out:['sky','low','spill','front_door'],in:['sky','low','living','entry'],lit:['sky','low','living','pendants','counter','entry','hall','main_bedroom','reading','guest','bath','vanity']}:null;let whole=!split;
  callTeam();const SU=skyUniforms(),skyPics=[hi?'tex/trees.webp':'tex/trees-s.webp',hi?'tex/clouds.webp':'tex/clouds-s.webp','tex/around.webp'].map(f=>job(image(base+f).catch(()=>null),2));
  const H=await loadParts(base,renderer,{...opt,split,job,sky:SU,sets:[fy&&'yrf',by&&'yrb']}),group=new T.Group();group.name='junction_retreat';group.add(H.root);
  const gaze=new T.Vector3();let lost=false;const yard=(f,name,o)=>f?loadYard(base+lite(f),H,name,{hi,...o}).then(y=>{group.add(y);return y}).catch(e=>{console.warn('a garden did not load',e);lost=true;return null}):null;
  let front=null,back=null,field=null;const warm=[],early=split&&((g,L)=>{warm.push(()=>{ownTone(wears(g));nightEyes(wears(g),SU,lampless);H.setEnv('out',envs[0].texture);return ready(false,only(L))});go()}),go=()=>{if(started)for(const f of warm.splice(0))readied.push(f())},readied=[],lampless=m=>!m.transparent&&!m.emissiveIntensity||!/lamp|light|bulb|led/i.test(m.name);let started=false;const yardsIn=Promise.all([yard(fy,'front_yard_finished',{light:'yrf',early}),yard(by,'back_yard_finished',{light:'yrb',early,tint:{evergreen_row:[.52,.60,.50],drains_yard_steel:4}})].map(p=>p&&job(p,20)));
  const G={},S={time:'day',tm:null,yard:'',cut:true,live:false,calm:false,hold:false};let need=true,tw=null,envAt=1,clock=0,envs=[];const reduced=!!opt.reduced;
  const glide=(k,v,s=1.1)=>{const g=G[k]??={v:0,t:0,s};g.t=v;g.s=s;need=true},val=k=>G[k]?.v??0;G.roof={v:1,t:1,s:.75};
  // moving parts
  const N=H.nodes,starts=p=>Object.keys(N).filter(k=>k.startsWith(p));
  const partsOf=n=>n==='fridge'?['fridge_left','fridge_right'].filter(k=>N[k]):n==='louvers'?starts('louver_'):n==='pots'?starts('pots_'):n==='blinds'?starts('blind_'):N[n]?[n]:[];
  if(N.front_door)N.front_door.userData.turn=82;for(const n of partsOf('louvers'))N[n].userData.turn=78;
  if(opt.photo)for(const n of['flame','shower_water'])N[n]?.traverse(o=>o.layers.set(1));      // for photo.js, which draws them on top of a settled picture. The camera then needs layers.enable(1)
  if(N.softub_cover){delete N.softub_cover.userData.off;N.softub_cover.userData.turn=-172;N.softub_cover.visible=true}
  for(const n of partsOf('blinds')){G['p:'+n]={v:0,t:0,s:.6};pose(N[n],0)}
  // the Softub: once its cover is off, the jets start, foam drifts over the water and a little steam rises (water.js). over: the water once more, on top of a settled picture
  const tub=H.wet&&N.softub_water,wet=tub?H.waters.wT.value:null,steam=wet?makeSteam(H.waters,hi):null,tubAt=new T.Sphere(V([TUB.x,TUB.y,TUB.z+.3]),1.1),fru=new T.Frustum(),fm=new T.Matrix4();let over=null,tubSeen=false,calm=true,cold=false,owe=0;const sim=tub&&H.sim;
  if(steam){H.root.add(steam);steam.visible=tub.visible=false;H.waters.wL.value.fromArray(TINT.pergola);if(opt.photo){steam.layers.set(1);over=tub.children[0].clone();over.material=H.wet(true);over.layers.set(1);over.renderOrder=3;over.visible=false;tub.add(over)}}
  const seen=o=>{let b=o.userData.ball;if(!b){b=o.userData.ball=new T.Box3().setFromObject(o).getBoundingSphere(new T.Sphere());b.radius+=.4}return fru.intersectsSphere(b)};      // is it in the picture?
  const bathe=(dt,cam)=>{const k=val('p:softub_cover');tub.visible=k>.01;if(k<=.01){tubSeen=steam.visible=cold=false;wet.y=0;if(!calm){sim?.still();calm=true}return}
    const on=(k>.6?1:0)*(reduced?.55:1),s=H.col['out:sky'],e=H.col['out:any'],p=H.col['out:pergola']||e;if(reduced){wet.y=on;cold=cold||calm}else{if(!sim)wet.x+=dt;wet.y+=clamp(on-wet.y,-dt*.7,dt*.28)}wet.z=pick('pergola')[0]?.v||0;wet.w=k*(.20+.34*(1-Math.min(1,s.y/1.1)));
    if(cam){fru.setFromProjectionMatrix(fm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));tubSeen=cam.position.distanceTo(tubAt.center)<16&&fru.intersectsSphere(tubAt)}
    // the water is worked out only while somebody looks at it. Where the cover is off at once (a jump in the tour), it first runs on by itself for a few seconds, so that nobody sees it start from nothing
    if(sim&&tubSeen){if(cold){cold=calm=false;sim.still();sim.step(1/15,30);sim.step(1/30,45)}if(!reduced&&dt>0){owe=Math.min(owe+dt,.1);if(hi||owe>.03){const n=Math.ceil(owe*28);sim.step(owe/n,n);owe=0;calm=false}}}steam.visible=tubSeen;steam.material.uniforms.uC.value.setRGB(s.x*.44+e.x*.22+p.x*.10,s.y*.44+e.y*.22+p.y*.10,s.z*.44+e.z*.22+p.z*.10)};
  const setPart=(n,k,now)=>{k=clamp(+k,0,1);if(n==='fire'){glide('fire',k,1.4);if(now)G.fire.v=k;return}if(n==='sofa_bed'&&N.sofa_bed&&N.coffee_tables){glide('p:coffee_tables',k,k?1.6:.45);if(now){G['p:coffee_tables'].v=k;apply('coffee_tables',k)}}      // the coffee tables make room for the bed
    for(const p of partsOf(n)){glide('p:'+p,k,SPEED[n]??1.1);if(now){G['p:'+p].v=k;apply(p,k)}}if(now&&wet&&n==='softub_cover'){wet.y=k>.6?1:0;cold=k>.6}};
  const apply=(n,v)=>{pose(N[n],ease(v));if(n==='softub_cover')N[n].visible=v<.995};
  const setRoof=(v,now)=>{glide('roof',1-clamp(v,0,1),.75);if(now)G.roof.v=G.roof.t};      // 0 on the house, 1 lifted off
  // lamps
  const L=Object.values(H.lamps),pick=k=>L.filter(l=>l.ch===k||l.name===k||(l.id&&l.id===k));
  const setLamp=(k,v)=>{v=clamp(+v,0,1);for(const l of pick(k))if(l.on!==v){l.on=v;need=true;envAt=.9}};
  // yards
  const YARD=()=>({today:['ground_back_asis','plants_back','stones','landing','ground_front','plants_front'],finished:['plants_finished',...(back?[]:['ground_back','yard_finished']),...(front?[]:['landing','ground_front','plants_front'])]});
  const setYard=k=>{S.yard=k;const Y=YARD();for(const n of new Set([...Y.today,...Y.finished,'ground_back','yard_finished','plants_finished']))if(N[n])N[n].visible=Y[k].includes(n);for(const y of[front,back])if(y)y.visible=k==='finished';field.userData.planned(k==='finished'&&!!(front||back),!lost&&!!N.ground_back_asis?.visible);field.userData.fill(lost);need=true;if(S.tm)light()};
  // time of day: a name, or an hour from 0 to 24
  const C=x=>new T.Color(x).toArray(),full=q=>({sky:q.sky,win:q.win,lamp:q.lamp,sun:q.sun,eve:q.eve,evo:q.evo||q.eve,in:q.in,out:q.out,top:C(q.top),low:C(q.low),glow:q.glow,star:q.star,look:q.look,mir:q.mir,yard:q.yard,ev:q.ev??1,air:q.air.flatMap(C),mist:q.mist,high:q.high,row:skyRow(q),hr:q.hr??12}),mix=(a,b,k)=>{const m={};for(const q in b)m[q]=Array.isArray(b[q])?b[q].map((v,i)=>lerp(a[q][i],v,k)):lerp(a[q],b[q],k);return m};
  const at=t=>{if(typeof t!=='number')return full(TIMES[t]||TIMES.day);t=((t%24)+24)%24;let i=0;while(i<HOURS.length-2&&HOURS[i+1][0]<=t)i++;const m=mix(full(TIMES[HOURS[i][1]]),full(TIMES[HOURS[i+1][1]]),soft(HOURS,i,(t-HOURS[i][0])/(HOURS[i+1][0]-HOURS[i][0])));m.hr=S.time===24?24:t;return m};
  const setTime=(t,sec=1.6)=>{S.time=t;const to=at(t);if(!S.tm||!sec||reduced){S.tm=to;light();envAt=.05}else tw={a:S.tm,b:to,t:0,d:sec};need=true};
  const light=()=>{H.S.sky.fromArray(S.tm.sky);H.S.win.fromArray(S.tm.win);H.S.lamp=S.tm.lamp;H.S.look=S.tm.look;H.S.yard=S.tm.yard;H.S.sun.fromArray(S.tm.sun);H.S.eve.fromArray(S.tm.eve);H.S.evo.fromArray(S.tm.evo);aim();gardens();H.light();setSky(SU,S.tm)};
  let sunAt='',shadows=null;const aim=()=>{const k=S.tm.eve[1]>S.tm.sun[1]?'eve':S.tm.sun[1]>0?'sun':sunAt||'sun';if(k===sunAt)return;sunAt=k;SU.kSun.value.copy(aimSun(k));shadows?.()};      // high by day, level in the evening
  const gardens=()=>{const k=S.yard==='finished'&&!S.gardenOff?Math.min(1,S.tm.star*3.5):0;H.extra.garden=k*(1+2.4*S.tm.row[4]);for(const y of[front,back])for(const m of y?.userData.lamps||[]){m.emissive.set('#ffc98a');m.emissiveIntensity=1.6*k}};
  // sky: a dome you may use or leave out
  const pic=(p,small)=>p.then(i=>{if(!i)return null;const t=new T.Texture(i);t.needsUpdate=true;t.generateMipmaps=!!small;t.minFilter=small?T.LinearMipmapLinearFilter:T.LinearFilter;t.wrapS=T.RepeatWrapping;H.press.adopt(t,{clear:true,mip:!!small});return t}).catch(()=>null);
  const[trees,mist,round]=await Promise.all([pic(skyPics[0],1),pic(skyPics[1]),pic(skyPics[2],1)]);if(trees)SU.kTp.value=trees;SU.kTa.value=round||SU.kTp.value;if(!round)SU.kTb.value.copy(SU.kTe.value);if(mist)SU.kCl.value=mist;
  const dome=makeDome(SU);dome.renderOrder=10;dome.name='sky';
  const birds=reduced||opt.birds===false?null:makeBirds(SU,{many:hi?64:40,photo:!!opt.photo});if(birds)dome.add(birds);let wind=0;      // the crows that fly home at dusk
  const life=reduced||opt.life===false||!opt.photo||opt.forest===false?null:makeLife(SU);      // what goes on while the picture rests
  // made-up trees, undergrowth and ground around the lot (forest.js). Should its files not come, a plain meadow (field.js) stands in. Add it to the scene next to the sky, or leave it out
  const soil=H.load('tex/soil_detail.webp',false);if(!split)await Promise.all(H.waits);
  const fieldIn=job(opt.forest===false?Promise.resolve(null):makeForest({base,renderer,H,SU,hi,edge:EDGE,soil}).catch(e=>{console.warn('the trees did not come: '+e.message);return null}),10);
  const fieldReady=f=>{field=f||makeField({tp:SU.kTp,a:SU.kA,b:SU.kB,g:SU.kG,st:SU.kSt,sw:SU.kW,sd:SU.kSun,hz:SU.kR,hi:SU.kHi},soil);
  field.traverse(o=>{for(const m of[].concat(o.material||[]))for(const u of Object.values(m.uniforms||{}))if(u?.value?.isTexture&&!u.value.isRenderTargetTexture)H.press.adopt(u.value,{clear:true,mip:u.value.generateMipmaps})})};
  // most plants have fewer than 65,535 corners: their lists need two bytes for a corner, not four
  const lighter=()=>{const X=new Map();for(const r of[group,field])r.traverse(o=>{const g=o.geometry,x=g?.index;if(!x||!(x.array instanceof Uint32Array)||g.attributes.position.count>65535)return;if(!X.has(x))X.set(x,new T.BufferAttribute(new Uint16Array(x.array),1));g.setIndex(X.get(x))})};
  // reflections: every room has its own picture (reflect.js), the outside has one taken over the deck. They are taken again when the light changes, the room you stand in first
  const glassy=[],panes=[];H.root.traverse(o=>{if(o.isMesh&&o.name==='mirror')glassy.push(o);if(o.isMesh&&(hi?/^(glass_bath|tv|kitchen_quartz|kitchen_hob)$/:/^(glass_bath|tv)$/).test(o.name))panes.push(o)});      // mirrors, the glass of the shower, the two dark televisions, and on large screens the stone and the cooktop of the kitchen
  const flat=(p,x)=>{for(const k of[-1,0,1]){const u=Math.abs(x.n.x)>.5,q=[x.mid.x+x.n.x*.12+(u?0:k*x.half.x),x.mid.y+x.n.y*.12+(u?k*x.half.y:0),x.mid.z],L=Math.hypot(p[0]-q[0],p[1]-q[1]),n=Math.max(2,Math.ceil(L/.12));let ok=true;for(let i=0;i<=n&&ok;i++){const t=i/n;if(q[2]+(p[2]-q[2])*t>2.46)break;const X=q[0]+(p[0]-q[0])*t,Y=q[1]+(p[1]-q[1])*t;ok=map.open(X,Y)||X>-.4&&X<.66&&Y>4.1&&Y<5.68}if(ok)return true}return false};      // is there an open line between the eye and the mirror?
  const mirrors=opt.mirrors===false||!glassy.length?null:makeMirrors(renderer,H.root,glassy,{scale:hi?1:.6,max:hi?1800:900,most:hi?2:1,also:/^glass_bath$/,sees:flat,panes,own:H.PANES,eye:H.EYE,glow:k=>{for(const l of L)for(const b of l.bulbs)b.material.color.multiplyScalar(k)}});
  const pm=new T.PMREMGenerator(renderer);if(split)pm.compileCubemapShader();const studio=new T.Scene();studio.matrixWorldAutoUpdate=true;let queue=[],eye=[-3.9,2.3,1.5];
  const still=f=>{const keep={},vis=[],k0=H.LIFT.in.value,rt=renderer.getRenderTarget(),par=group.parent,dp=dome.parent,dq=dome.position.clone();for(const k in H.FADE){keep[k]=H.FADE[k].value;H.FADE[k].value=1}
    for(const l of L)for(const o of[l.sp,l.g]){vis.push([o,o.visible]);o.visible=o===l.g}for(const k in H.fadeNodes)for(const n of H.fadeNodes[k]){const g=N[n],u=g.userData;vis.push([g,g.visible,g.position.z]);if(u.z_bot===undefined||u.open>.01)g.visible=true;if(UP.has(n))g.position.z=u.home.z}
    H.LIFT.in.value=1;const sk0=H.OPEN.in.value.clone();H.OPEN.in.value.set(0,0,0);mirrors?.show(false);studio.add(dome,group);group.updateWorldMatrix(true,true);H.rooms.place();
    const e0=H.S.eye;if(e0<1){H.S.eye=1;H.light()}f();if(e0<1){H.S.eye=e0;H.light()}      // what the rooms mirror is taken with the eye inside, also when one stands outside
    if(par)par.add(group);else studio.remove(group);if(dp)dp.add(dome);else studio.remove(dome);dome.position.copy(dq);group.updateWorldMatrix(true,true);H.rooms.place();mirrors?.show(true);H.LIFT.in.value=k0;H.OPEN.in.value.copy(sk0);for(const k in keep)H.FADE[k].value=keep[k];for(const[o,v,z]of vis){o.visible=v;if(z!==undefined)o.position.z=z}renderer.setRenderTarget(rt);need=true};
  const take=i=>{if(i<ROOMS.length){dome.position.copy(V(ROOMS[i][1]));H.rooms.take(i,studio);return}const s=hi?256:128,p=V([2.2,5.4,2.9]),rt=rawPicture(new T.WebGLCubeRenderTarget(s,{type:T.HalfFloatType})),cc=new T.CubeCamera(.05,100,rt);cc.layers.enable(1);dome.position.copy(p);studio.add(cc);cc.position.copy(p);raw(renderer,()=>cc.update(renderer,studio));const e=pm.fromCubemap(rt.texture);studio.remove(cc);rt.dispose();pm._pingPongRenderTarget?.dispose();envs.forEach(q=>q.dispose());envs=[e];H.setEnv('out',e.texture)};
  function reflect(){queue=[];still(()=>{for(let i=0;i<=ROOMS.length;i++)take(i)})}
  // roof off: walls between you and the rooms fade away
  const F={};function fades(dt,cam){const p=cam?M(cam.position):[99,99,99],out=!inHouse(p),open=1-val('roof');let ch=false;const d=Math.hypot(p[0]+3.2,p[1]-4.1)||1;
    for(const k in H.FADE){let w=1;if(UP.has(k))w=val('roof')>.02?1:0;else{const n=FACE[FACE[k]?k:WITH[k]];if(n&&out&&open>.35&&S.cut&&((p[0]+3.2)*n[0]+(p[1]-4.1)*n[1])/d>.28)w=0}
      const f=F[k]??={v:1};if(Math.abs(f.v-w)>.002){f.v=reduced||dt<=0?w:f.v+clamp(w-f.v,-dt*2.6,dt*2.6);ch=true}else f.v=w;const q=Math.min(f.v,UP.has(k)?clamp(val('roof')*1.6,0,1):1);if(H.FADE[k].value!==q){H.FADE[k].value=q;ch=true}const vis=q>.01;for(const n of H.fadeNodes[k]||[]){const u=N[n].userData;N[n].visible=vis&&(u.z_bot===undefined||u.open>.01)}}
    for(const l of L){const w={front_door:H.FADE.porch_roof?'porch_roof':'wall_front',deck_wall:'wall_back',roof_1:'roof',roof_2:'roof',pergola:'pergola'}[l.ch]||'';if(w&&H.FADE[w])l.g.visible=H.FADE[w].value>.5}
    {const c=open>.002?2.503+1.4*(1-clamp(open*3,0,1)):99;if(H.CUT.value!==c){H.CUT.value=c;ch=true}}      // what stands above the ceiling on the gable walls goes with the roof
    for(const n of UP)if(N[n])N[n].position.z=N[n].userData.home.z+ease(open)*3.4;H.LIFT.in.value=1+ease(open)*.25;H.OPEN.in.value.copy(H.S.win).multiplyScalar(ease(open)*.05);return ch}      // roof off: daylight falls in from above
  // The eye. Every room is seen as bright as in its listing photo, not as dark as it is next to the brightest one. METER (web/meter.mjs) says how bright each room looks, lamp by lamp, so the page knows
  // what the eye is looking at, one and two and a half metres ahead, without reading the picture back. Half of it goes into the exposure (look.exposureInside), so the garden outside the window comes up a little too
  const METER=H.L.meter,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)},LUM=[.3,.55,.15],vd=new T.Vector3();let bright=1,gain=1;
  const inRooms=(x,y)=>{if(y>3.92&&x>-1.67&&y<5.75)return[[6,1]];if(y>5.08&&(x<-3.25||(x<-2.56&&y>7.02)))return[[4,1]];if(y>5.4)return[[5,1]];      // the same question as in jrRefl (reflect.js)
    const w=x<-2.6?smooth(-4.75,-3.75,x):smooth(-2.3,-1.3,x),i=x<-2.6?0:1,e=x<-1.6?smooth(3.2,3.62,y):0;return[[i,(1-w)*(1-e)],[i+1,w*(1-e)],[3,e]]};
  // a lamp that is off is a white thing in the light of its room: METER knows how bright the room is, the color is that of the light itself (not of the bedspread), and the eye opens for the lamp as for the ceiling beside it. What the lamp gives itself comes on top. The numbers by name: how bright the ceiling right beside that lamp is next to the middle of its room (measured in the page by day)
  const quiet=()=>{const e=H.EYE.value;for(const l of L)if(l.rest){const w=(l.ch==='pendants'?2.6:6.5)*l.v;for(const b of l.bulbs)b.material.color.setRGB(l.rest[0]*e+l.c.r*w,l.rest[1]*e+l.c.g*w,l.rest[2]*e+l.c.b*w)}};
  H.after.push(()=>{if(METER)for(const l of L){if(l.zone!=='in'||l.ch==='crystal')continue;const q=[0,0,0],clear=l.ch==='pendants',k=clear?2.2:l.ch==='counter'?.6:({'light:02':1.3,'light:03':1.55,'light:04':1.29,'light:05':.97,'light:06':1.9,'light:08':1.1,'light:09':.28,'light:10':.65,'light:11':1.3,'light:15':1.65,'light:16':1.12,'light:17':1.4})[l.name]||1.15;for(const c in METER.ch){const t=H.col['in:'+c];if(t)for(const[i,w]of inRooms(l.g.position.x,l.g.position.y))if(w>0){const v=METER.ch[c][i],b=w*k*(v[0]*LUM[0]+v[1]*LUM[1]+v[2]*LUM[2]);q[0]+=b*t.x;q[1]+=b*t.y;q[2]+=b*t.z}}const m=q[0]*.3+q[1]*.55+q[2]*.15;l.rest=clear?q.map(x=>(x+m)/2):q}quiet()});
  // the cut edge of the shower glass has no light picture. It is as bright as the bathroom lets it be, not as bright as the whole house
  H.after.push(()=>{let m=0;if(METER)for(const c in METER.ch){const q=H.col['in:'+c],v=METER.ch[c][6];if(q)m+=q.x*LUM[0]*v[0]+q.y*LUM[1]*v[1]+q.z*LUM[2]*v[2]}H.EN.bath.value=METER?Math.min(H.EN.in.value,2*m):H.EN.in.value});
  // the island pendants. Lit: white bubbles, light gaps and a bright band along both edges of the glass, as in the photos. Off: gray bubbles in clear glass, the room behind shows through
  for(const l of L)if(l.ch==='pendants'){const on={value:0};H.after.push(()=>{on.value=l.v});for(const b of l.bulbs){if(!b.material.map)continue;b.material.onBeforeCompile=s=>{s.uniforms.uOn=on;
    s.vertexShader='varying vec3 vGn,vGv;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvGn=normalMatrix*normal;vGv=-mvPosition.xyz;');
    s.fragmentShader='varying vec3 vGn,vGv;uniform float uOn;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
{float pl=dot(sampledDiffuseColor.rgb,vec3(.3,.55,.15)),gl=smoothstep(.02,.5,pl),hi=smoothstep(.35,.9,pl),gr=1.-abs(dot(normalize(vGn),normalize(vGv))),ed=smoothstep(.6,1.,gr),eb=smoothstep(.3,.6,gr),on=smoothstep(0.,.5,uOn);
diffuseColor.rgb=diffuse*mix(vec3((mix(.4,.95,gl)+.7*hi)*(1.-.35*ed)),mix(mix(vec3(.17,.19,.215),vec3(.62,.64,.655),gl)+.5*hi,vec3(1.05),eb*.8),on);diffuseColor.a=mix(mix(mix(.45,.8,gl)+.1*hi,.93,ed),mix(mix(.8,.97,gl),.98,eb),on);}`)};b.material.customProgramCacheKey=()=>'jrpendant'}}
  const eyeFor=(p,d)=>{const l=Math.hypot(d[0],d[1])||1,at=[1,2.5].map(t=>[p[0]+d[0]/l*t,p[1]+d[1]/l*t]).filter(q=>q[0]>-7&&q[0]<.65&&q[1]>0&&q[1]<8.25);if(!at.length)at.push([p[0],p[1]]);
    const seen=at=>{const rs=at.flatMap(q=>inRooms(...q)),n=at.length;let m=0;for(const c in METER.ch){const q=H.col['in:'+c];if(!q)continue;for(const[i,w]of rs)if(w>0){const v=METER.ch[c][i];m+=w/n*(q.x*LUM[0]*v[0]+q.y*LUM[1]*v[1]+q.z*LUM[2]*v[2])}}return m};let m=seen(at);
    // the bathroom is small: what lies ahead is often the room behind its wall. With its own lamps off it counts by itself, unless one looks out at the door
    if(p[0]>-1.67&&p[1]>3.92&&p[1]<5.75&&at.every(q=>q[0]>-1.67)){const own=seen([[p[0],p[1]]]);if(own<.02)m=own}
    const[aim,k,lo,hi]=METER.eye,dl=smooth(.75,4.5,H.S.win.y),top=Math.max(hi,Math.min(9,.067*dl/Math.max(m,1e-4)));      // by day the eye opens further in a room that has hardly any window (the bathroom with its lamps off). At night it stays dark
    return 1+(clamp((aim/Math.max(m,1e-4))**k,lo,top)-1)*S.tm.ev};
  // call once per frame; true means the picture changed
  function update(dt,cam){clock+=dt;H.lean();let ch=need;need=false;
    for(const k in G){const g=G[k];if(g.v===g.t)continue;const d=g.t-g.v,s=g.s*dt;g.v=reduced||Math.abs(d)<=s?g.t:g.v+Math.sign(d)*s;if(k[1]===':'&&N[k.slice(2)])apply(k.slice(2),g.v);ch=true}
    let lc=false;if(tw){tw.t+=dt;S.tm=mix(tw.a,tw.b,ease(clamp(tw.t/tw.d,0,1)));if(tw.t>=tw.d){tw=null;envAt=.08}lc=true}
    for(const l of L)if(l.v!==l.on){const d=l.on-l.v,s=dt*2.6;l.v=reduced||Math.abs(d)<=s?l.on:l.v+Math.sign(d)*s;lc=true}
    // what lives by itself: flames, their light, running water. S.live says there is some, S.calm that nothing else moved. With S.hold the light of the fire stands still, so that a settled picture can be laid over itself
    let flick=false;const fv=val('fire'),fl=N.flame;if(fl){fl.visible=fv>.02;if(fv>.02){const q=fv*(1+(reduced?0:.10*Math.sin(clock*11)+.07*Math.sin(clock*17.3+1))),w=fv*(1+(reduced||S.hold?0:.06*Math.sin(clock*9.1)+.05*Math.sin(clock*14.7)));fl.scale.z=q;fl.position.z=.305*(1-q);if(H.extra.fire!==w){H.extra.fire=w;flick=true}}else if(H.extra.fire){H.extra.fire=0;lc=true}}
    const pour=!!N.shower_water?.visible;if(pour)N.shower_water.traverse(m=>{if(m.isMesh)m.material.opacity=.42+.12*Math.sin(clock*23)});if(wet)bathe(dt,cam);if(cam&&(fv>.02||pour))fru.setFromProjectionMatrix(fm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));S.live=fv>.02&&seen(fl)||pour&&seen(N.shower_water)||tubSeen&&!reduced;
    if(!reduced&&(!S.hold||S.flow))drift(SU,wind+=dt,S.tm.hr);const row=S.tm.row,dusk=birds&&row[10]<-.5&&row[4]>.10&&row[4]<.94;if(birds&&birds.userData.fly(dusk,dt,cam,cam?inHouse(M(cam.position)):true))S.live=true;
    if(cam){const q=M(cam.position),w=inHouse(q)?1:clamp(1-val('roof'),0,1),o=H.S.eye,ramp=(v,a,b)=>clamp((v-a)/(b-a),0,1),dk=.12+(inHouse(q)?.4:.95*ramp(q[0],-.4,.8)*ramp(q[0],7.4,5.8)*ramp(q[1],-1.8,-.2)*ramp(q[1],10.4,9)*ramp(q[2],3.1,2.1)),d0=H.DECK.value;if(Math.abs(dk-d0)>.003){H.DECK.value=reduced||dt<=0?dk:d0+clamp(dk-d0,-dt*1.2,dt*1.2);ch=true}      // under the pergola the eye opens up
    if(Math.abs(o-w)>.002){H.S.eye=reduced||dt<=0?w:o+clamp(w-o,-dt*2.4,dt*2.4);lc=true}}
    if(lc||flick)light();if(lc)ch=true;if(cam&&METER){const q=M(cam.position),g=inHouse(q)?eyeFor(q,M(cam.getWorldDirection(vd))):1;if(Math.abs(g-gain)>.002){gain=reduced||dt<=0?g:gain+(g-gain)*(1-Math.exp(-dt*3.2));bright=Math.sqrt(gain);H.EYE.value=gain/bright;quiet();ch=true}}
    if(fades(dt,cam))ch=true;{const u=H.OPEN.in.value.y;if(Math.abs(u-(H.S.up||0))>.01){H.S.up=u;H.light();ch=true}}if(cam){eye=M(cam.position);if(field.userData.near(eye,reduced?0:dt,S.hold))ch=true;cam.getWorldDirection(gaze);for(const y of[front,back])if(y?.visible){for(const l of y.userData.lawns||[])if(l.near(cam.position,gaze))ch=true;if(y.userData.beds&&closeness(y.userData.beds,cam.position,(hi?6.5:3.5)*(S.detail||1),(hi?2:.9)*(S.detail||1)))ch=true}}H.rooms.place();
    if(!whole);else if(envAt>0&&!tw){envAt-=dt;if(envAt<=0){if(opt.reflect)opt.reflect();else if(reduced)reflect();else queue=[...H.rooms.order(eye),ROOMS.length];ch=true}}
    else if(queue.length){const i=queue.shift();still(()=>take(i));ch=true}
    if(whole&&mirrors&&cam&&mirrors.pick(eye))ch=true;S.calm=!ch;return ch||S.live}
  const map=walkMap(H.parts),three=b=>({minX:b[0],maxX:b[2],minZ:-b[3],maxZ:-b[1]});
  // the programs of the house are made ready while the gardens are still on their way
  const nightly=m=>m.userData.zone==='out'&&!/glass|frosted|lamp|flame|crystal|water|mirror/.test(m.name),cc0=new T.PerspectiveCamera(),wait=ms=>new Promise(k=>setTimeout(k,ms));
  // every shader is made ready first, many at a time and beside the page: for the screen, or for a picture that only holds shadows or heights (into). Otherwise the browser stands still at each of them
  const ready=(into,...l)=>{const rt=renderer.getRenderTarget();renderer.setRenderTarget(into?H.rooms.atlas:null);try{return Promise.race([Promise.all(l.map(o=>renderer.compileAsync(o,cc0))),wait(3e4)]).catch(()=>{})}finally{renderer.setRenderTarget(rt)}};
  // A program is only half ready when the browser says so: the graphics card finishes it at the first thing drawn with it, and stands still for as long. So everything is drawn once, on a single dot in the corner, one thing with every frame, while the files
  // are still on their way or somebody already looks around. m: what it wears. to: which kind of picture it is for
  const mini=new T.Scene(),known=new Set(),corner=new T.Vector4(),breath=()=>new Promise(k=>{let d=0;const t=performance.now(),go=()=>{if(!d){d=1;lag+=(performance.now()-t-lag)*.3;k()}};requestAnimationFrame(go);setTimeout(go,80)});let lag=16;mini.matrixWorldAutoUpdate=false;
  const touch=(q,m=q.material,to=null,ask=false)=>{const p=renderer.properties.get(m).currentProgram,g=q.geometry,key=p&&g&&[p.id,to?1:0,m.side,m.blending,m.premultipliedAlpha,m.transparent,q.isPoints,g.index?.array.BYTES_PER_ELEMENT,...Object.keys(g.attributes).filter(k=>g.attributes[k].count)].join();if(!key||known.has(key))return false;if(ask)return true;known.add(key);
    const was=[q.material,q.frustumCulled,q.layers.mask,q.visible,q.children,renderer.autoClear,renderer.getRenderTarget()];renderer.getViewport(corner);q.material=m;q.frustumCulled=false;q.layers.mask=1;q.visible=true;q.children=[];mini.children=[q];renderer.autoClear=false;renderer.setRenderTarget(to);if(!to)renderer.setViewport(0,0,1,1);
    try{renderer.render(mini,cc0)}finally{[q.material,q.frustumCulled,q.layers.mask,q.visible,q.children,renderer.autoClear]=was;renderer.setRenderTarget(was[6]);renderer.setViewport(corner);mini.children=[]}return true};
  // On the canvas that is only done right after the scene was drawn there (stage.js, draw): the browser shows what is on it at the end of the frame, and that must never be an empty picture
  const stamps=[],drawnNow=()=>{while(stamps.length)stamps.shift()()},stamp=(q,m)=>touch(q,m,null,true)&&new Promise(k=>{stamps.push(()=>k(touch(q,m)));need=true;setTimeout(drawnNow,Math.max(500,lag*8))});
  const half=rawPicture(new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType}));      // the kind of picture the rooms are taken with for their mirrors, and the one that settles (photo.js)
  const touchAll=async L=>{let n=0;for(const q of L)if((q.isMesh||q.isSprite||q.isPoints)&&q.material&&touch(q)&&++n%3===0)await breath()},
    // waits until the graphics card has really done what it was given: whoever looks around meanwhile never meets more than one such stop at a time
    done=async()=>{const gl=renderer.getContext(),f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();for(let i=0;i<40;i++){await breath();const q=gl.clientWaitSync(f,0,0);if(q!==gl.TIMEOUT_EXPIRED)break}gl.deleteSync(f)},pause=(t=>async()=>{if(performance.now()-t>8){await breath();t=performance.now()}})(0),list=o=>{const L=[];o.traverse(q=>{if(!later.has(q))L.push(q)});return L};
  const only=(L,all)=>({traverse:f=>L.forEach(f),traverseVisible(){},isScene:false,all}),later=new Set([...H.hidden,...H.later2.filter(m=>!m.userData.real)]),away=split&&fy&&by?new Set(YARD().today):new Set(),inView=q=>{for(let p=q;p;p=p.parent)if(!p.visible&&p.parent||away.has(p.name))return false;return !later.has(q)},shownNow=o=>only(list(o).filter(inView));
  ownTone(wears(H.root));nightEyes(wears(H.root),SU,nightly);envs=[pm.fromScene(new T.Scene(),0,.1,10,{size:hi?256:128})];H.setEnv('out',envs[0].texture);const houseReady=ready(false,split?shownNow(H.root):H.root,dome).then(()=>split&&touchAll([...list(H.root).filter(inView),dome]));started=true;go();if(split){readied.push(ready(true,only(shadowSamples(renderer))));fieldIn.then(f=>{if(f)readied.push(ready(true,only(f.userData.samples||[])),ready(false,f).then(()=>touchAll(list(f))))})}
  if(split)Promise.all([yardsIn,fieldIn,...H.waits]).then(()=>H.ahead.ask());      // what comes later is asked for as soon as the line is free
  {const[y,f]=await Promise.all([yardsIn,fieldIn]);[front,back]=y;fieldReady(f);if(lost){for(const q of[front,back])q?.removeFromParent();front=back=null}lighter();sendTeamHome();if(split)H.setEnv('out',envs[0].texture)}      // half a garden looks wrong: then the meadow comes up to the house
  ownTone(wears(group));
  // the darker it is, the more the light from the windows and from the porch counts outside: fully in the gardens, less on the walls
  const spill=H.col['out:spill'],spillY=new T.Vector3(),dark=()=>S.tm?.row?.[4]||0;for(const k of['yrf','yrb']){const C=H.U[k]?.uC.value,i=C&&spill?C.indexOf(spill):-1;if(i>=0)C[i]=spillY}
  back?.traverse(q=>{if(/ground_under_the_deck.*ground_today$/.test(q.name))for(const m of[q.material,q.userData.real])m?.color.setRGB(1,.8,.58)});      // today's ground below the edge of the deck is earth, not blue
  const inner=Object.keys(H.col).filter(k=>/^in:/.test(k)&&!/:(sky|sun|low|any)$/.test(k)).map(k=>H.col[k]),WARM=[.78,.63,.43],lit=[];for(const y of[front,back])y?.traverse(q=>{for(const m of[q.material].flat())if(m?.emissive&&/^(path_lamp|glow)$/.test(m.name)&&!lit.includes(m))lit.push(m)});const lit0=lit.map(m=>m.emissiveIntensity);
  // seen from the dark garden, the rooms glow warm, and the small lamps by the path keep their color instead of burning out to white. Inside (H.S.eye is 1) nothing changes
  H.after.unshift(()=>{const w=Math.min(1,1.7*dark()),o=w*(1-H.S.eye);if(o>0)for(const q of inner)q.set(q.x*(1+(WARM[0]-1)*o),q.y*(1+(WARM[1]-1)*o),q.z*(1+(WARM[2]-1)*o));if(spill){spill.multiplyScalar(1+10*dark());spill.y*=1-.07*w;spill.z*=1-.28*w}H.col['out:front_door']?.multiplyScalar(1+.6*dark());lit.forEach((m,i)=>m.emissiveIntensity=lit0[i]*(1-.62*w))});H.after.push(()=>{if(spill){spillY.copy(spill);spill.multiplyScalar((1+3*dark())/(1+10*dark()))}});
  for(const y of[front,back])nightEyes(wears(y),SU,lampless);setYard(opt.yard||'finished');setTime('day',0);update(0);const yards=[front,back].filter(Boolean);let sunRT=null;shadows=()=>{if(yards.length){sunRT?.dispose();sunRT=sunShadow(renderer,group,yards,hi?2560:1280)}field.userData.sunMap?.(group)};
  // the light the rooms mirror is taken room by room, with a breath in between. Before that a page that opens in two steps only knows the sky
  const airOnly=()=>{const par=dome.parent;studio.add(dome);take(ROOMS.length);par?par.add(dome):studio.remove(dome)},made=async(p,a,b)=>{const P=renderer.info.programs,id=setInterval(()=>bar(a+(b-a)*P.filter(q=>q.isReady()).length/Math.max(1,P.length)),200);await p;clearInterval(id);bar(b)};
  if(split){await made(Promise.all([houseReady,...readied,ready(false,...[front,back].filter(Boolean),field),...H.waits]),.86,.95);airOnly();shadows();await touchAll([...list(group),...list(field)].filter(inView));envAt=0;bar(1)}
  else{await made(ready(false,group,dome,field),.85,.97);shadows();
    // opt.reflect: a page with its own rhythm says itself when the rooms are photographed for their reflections, so in short: if(!opt.reflect)reflect();envAt=0; but one room at a time, so the page never stands still
    if(!opt.reflect)for(let i=0;i<=ROOMS.length;i++){still(()=>take(i));bar(.97+.03*(i+1)/(ROOMS.length+1));await wait(0)}
    envAt=0;H.press.done()}
  // the second step: the furniture and all that belongs inside. Resolves when the house is as complete as it gets
  let coming=null;const rest=tell=>coming??=(async()=>{if(whole)return;const few=async(into,L)=>{const by=new Map();for(const m of L)if(m.material&&!by.has(m.material))by.set(m.material,m);const A=[...by.values()];for(let i=0;i<A.length;i+=16){await ready(into,only(A.slice(i,i+16)));await H.press.slot()}};
    const all=[];group.traverse(o=>{if(o.isMesh||o.isSprite)all.push(o)});
    // out of the plain clothes of the first picture (engine.js, easy), into the real ones
    const old=new Set(),out=[];group.traverse(q=>{if(q.userData.real&&q.userData.real.userData.zone!=='in')out.push(q)});
    // the programs come one after the other, a dozen on their way at any time. Each thing changes its clothes as soon as its own program is there, while the others are still being made: first inside, then outside
    const mine=new Map(),line=[];let way=0,busy=false;const next=async()=>{if(busy)return;busy=true;while(way<12&&line.length){const[q,k]=line.shift();way++;Promise.race([renderer.compileAsync(only([q]),cc0),wait(3e4)]).catch(()=>{}).then(()=>{way--;k();next()});await pause()}busy=false},
      want=q=>{const w=worn(q),m=w.material;let p=mine.get(m);if(!p){mine.set(m,p=new Promise(k=>line.push([w,k])));next()}return p};
    let drawn=0;const dress=async m=>{const real=m.userData.real,inside=(real||m.material).userData?.zone==='in';await want(m);const fresh=await stamp(m,real||m.material);if(real){old.add(m.material);m.material=real;delete m.userData.real}if(!m.layers.mask)m.layers.mask=1;if(performance.now()-drawn>Math.max(250,lag*(inHouse(eye)?4:15))){drawn=performance.now();need=true}if(fresh)await done();if(inside&&raw(renderer,()=>touch(m,m.material,half)))await done()};
    const inner=H.rest({dress,ready:async L=>{L.forEach(want)},tell:p=>tell?.(p*.85),shown:k=>{if(k===0||inHouse(eye))need=true}});out.forEach(want);await inner;{const L=[];group.traverse(q=>{if(q.userData.real)L.push(q)});for(const q of L)await dress(q);for(const y of[front,back])if(y?.userData.rooted){await y.userData.rooted(pause);delete y.userData.rooted;need=true}for(const m of old){H.mats.splice(H.mats.indexOf(m),1);m.dispose()}}
    await few(false,all);tell?.(.88);{const L=all.filter(q=>q.material?.userData?.zone==='in');for(const q of L)if(raw(renderer,()=>touch(q,q.material,half)))await done()}tell?.(.9);
    if(!opt.reflect)for(const[n,i]of[...H.rooms.order(eye),ROOMS.length].entries()){for(let k=0;k<3;k++)await H.press.slot();still(()=>take(i));tell?.(.9+.1*(n+1)/(ROOMS.length+1))}
    whole=true;H.press.done();need=true})();
  // Before a picture settles for the first time, the graphics chip gets ready what stands in it, one program with every step, so that whoever moves on is never held up. True while something is still missing
  let fence=null;const view=new T.Frustum(),viewM=new T.Matrix4(),ball=new T.Sphere(),settle=cam=>{const gl=renderer.getContext();if(fence){if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED&&++fence.n<60)return true;gl.deleteSync(fence);fence=null}
    view.setFromProjectionMatrix(viewM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));let hit=false;const go=o=>{if(hit||!o.visible)return;if((o.isMesh||o.isSprite||o.isPoints)&&o.material&&!Array.isArray(o.material)&&o.layers.test(cam.layers)&&(!o.frustumCulled||o.isInstancedMesh||o.isSprite||view.intersectsSphere(ball.copy(o.geometry.boundingSphere||(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere)).applyMatrix4(o.matrixWorld)))&&touch(o,o.material,half)){hit=true;return}for(const q of o.children)go(q)};
    for(const o of[group,dome,field])if(!hit&&o)go(o);if(hit){fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);fence.n=0;gl.flush()}return hit};
  const dispose=()=>{half.dispose();const t=new Set(),m=new Set();group.traverse(o=>{if(o.geometry)o.geometry.dispose();for(const q of[].concat(o.material||[]))m.add(q)});for(const q of m){for(const k in q)if(q[k]?.isTexture)t.add(q[k]);q.dispose()}Object.values(H.tex).forEach(q=>q.dispose());sunRT?.dispose();H.sim?.dispose();t.forEach(q=>q.dispose());envs.forEach(e=>e.dispose());H.rooms.dispose();mirrors?.dispose();pm.dispose();dome.geometry.dispose();trees?.dispose();mist?.dispose();round?.dispose();dome.material.dispose();group.removeFromParent();dome.removeFromParent();field.userData.dispose?.();field.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});field.removeFromParent();H.press.dispose()};
  return{overlay:(t,w,h)=>{if(!over)return;over.visible=!!t&&tubSeen;if(t){H.waters.wF.value=t;H.waters.wPx.value.set(1/w,1/h)}},group,sky:dome,settle,drawn:drawnNow,get field(){return field},get lost(){return lost},setLamp,setPart,setRoof,setTime,setYard,setGarden:on=>{if(!!S.gardenOff===!on)return;S.gardenOff=!on;light();need=true},setCutaway:v=>{S.cut=!!v;need=true},update,rest,get whole(){return whole},reflect,refresh(n){queue=[...H.rooms.order(eye).slice(0,n),ROOMS.length];need=true},get busy(){return queue.length},dispose,
    get look(){const m=S.tm;return{exposureInside:m.in*bright,exposureOutside:m.out,skyTop:m.top.slice(),skyLow:m.low.slice()}},
    lampNames:[...new Set(L.map(l=>l.ch))],partNames:['front_door','deck_door','bath_door','fridge','fridge_drawer','freezer','oven','washer','dishwasher','dishrack','pots','coffee_tables','sofa_bed','louvers','softub_cover','fire','shower_water','blinds'].filter(n=>n==='fire'?N.flame:partsOf(n).length),
    rooms:Object.fromEntries(Object.entries(ROOM_VIEWS).map(([k,[n,p,l]])=>[k,{name:n,position:V(p),look:V(l),boxes:AREAS.filter(a=>a.r===k).map(a=>three(a.b))}])),
    walk:{areas:AREAS.map(a=>({room:a.r,...three(a.b)})),doorways:DOORWAYS.map(d=>({part:d.n,...three(d.b)})),blocks:map.blocks.map(three),eye:1.55,floorAt:x=>map.floorAt(x),free:(x,z)=>map.free(x,-z),path:(a,b)=>map.path([a.x,-a.z],[b.x,-b.z])?.map(p=>new T.Vector3(p[0],map.floorAt(p[0])+1.55,-p[1]))||null},
    inside:v=>inHouse(M(v)),life,raw:H,map,val,glide,partsOf,state:S,touch:()=>{need=true}}}
