// The guided tour: one evening and one morning in the house, told in eleven chapters. Everything hangs on the words.
//   say   the words. [name|a phrase] gives a phrase a name, {1.4} is a silence of that many seconds. The recording holds the same silences
//   when  a moment is a name ("door" = the moment the phrase starts), "door.end", "door+.6", "start" or "end"
//   shots a list of views. Each starts at its moment (at) with a cut (cut: seconds of a soft change, or none: a hard cut) and then follows its keys k: [when, camera, look at, lens]
//         ease: 'in' comes to rest (as usual), 'out' starts from rest, 'on' keeps moving, 'both' starts and ends at rest, 'trot' like 'in', on four paws. tall: other keys for an upright phone. foc: how far away the sharp part of a close view is, in meters (none: whatever stands in the middle)
//   set   how the house stands when the chapter starts: lamps on, parts open, roof (1 = lifted off)
//   do    what happens at a moment: on, off (lamps, one after the other with step), open, close, roof. now: at once, without a movement
//   hour  [when, hour]: the light of the day. clock: the time in the caption, where it is not the same
//   dots  [when, 0..1]: how far the house has turned into points of light (opening.js, scan). 1 is nothing but points
//   tape, lab   measuring lines and names that show from one moment to another
//   cue   what the ear gets (sound.js): [when, 'robin', which tree] a robin sings a few phrases, [when, 'ear', 2, 1.5] everything twice as loud, within 1.5 seconds. 0.3: it hushes. 1: as always. Or a small sound that answers the words: [when, name, dB, where]. Without a place it is right beside the visitor. Under the voice everything is 12 dB lower, so a sound in a short gap needs a higher number
export const TOUR=[
{id:'01',h:'Almost here',
 say:"{1.6} [six|It's ten to six.] [ready|The house has been ready since three,] [almost|and you're almost here.] {1.6} [porch|Somebody left the porch light on.] {1.6} [place|This is The Junction Retreat,] [where|a renovated craftsman in the Alaska Junction, West Seattle.] {.7} [key|There's no key to pick up.] [in|Come on in.] {2.4}",
 hour:[['start',17.834]],set:{on:['hall:.35','entry:.35'],open:['bath_door']},      // a little light in the hall, or the front door opens on a black hole
 do:[['porch+.1',{on:['front_door']}],['in-.35',{open:['front_door']}]],cue:[['start+.25','robin',2],['porch.end+.2','robin',3]],
 shots:[
  {at:'start',cut:.8,k:[['start',[-19.6,-3.7,1.1],[-6.4,4.1,.95],38],['porch-.3',[-17.4,-2.4,1.3],[-6.6,4.3,1.05],36]],tall:[['start',[-21.4,-5,1.2],[-5.8,3.5,1.1],38],['porch-.3',[-19,-3.5,1.35],[-6,3.7,1.15],38]]},
  {at:'porch-.3',k:[['porch-.3',[-10.6,2.7,.75],[-7.7,4.4,1.62],48],['place-.1',[-10.4,2.85,.8],[-7.7,4.4,1.62],48]]},
  {at:'place-.1',k:[['place-.1',[-14.9,.3,.5],[-7.3,4.1,1.45],40],['key-.2',[-13.6,1.5,.75],[-7.3,4.2,1.4],40]]},
  {at:'key-.2',k:[['key-.2',[-10.9,4.35,1.25],[-7.1,4.42,1.2],44],['in+.3',[-9.0,4.42,1.42],[-6.4,4.4,1.25],52],['end',[-6.7,4.28,1.5],[-3,3.9,1.2],62]]}]},
{id:'02',h:'Shoes off',
 say:"{.3} [lights|Lights on.] {2.2} [bench|There's a bench to sit on,] [shoes|so shoes off,] [coats|and coats on the pegs.] {.7} [up|Now look up.] {.9} [company|You've got company.] {1.6} [antelope|The antelope likes the high spot.] {.8} [hippo|The hippo sleeps through everything.] {.9} [more|There are more of them around the house.] [find|See who you find.] {1.2}",
 hour:[['start',17.87]],set:{on:['front_door','hall:.35','entry:.35'],open:['front_door','bath_door']},
 do:[['lights+.05',{on:['living','entry','kitchen','hall','pendants','counter','dining'],step:.24}],['bench-.3',{close:['front_door'],now:1}]],
 shots:[
  {at:'start',cut:'flow',k:[['start',[-6.7,4.28,1.5],[-3,3.9,1.2],62],['bench-.3',[-5.5,4.05,1.5],[-2.2,3.2,1.15],62]]},
  {at:'bench-.3',k:[['bench-.3',[-4.7,3.5,.95],[-5.6,4.9,.52],44],['coats-.1',[-4.85,3.6,.98],[-5.6,4.9,.56],44]]},
  {at:'coats-.1',k:[['coats-.1',[-5.05,3.75,1.3],[-5.2,5,1.42],44],['up',[-5.1,3.75,1.3],[-5.35,5,1.5],44],['company-.15',[-5.5,3.85,1.35],[-5.8,4.95,1.8],40]],ease:'both'},
  {at:'company-.15',foc:.43,k:[['start',[-5.77,4.44,1.76],[-5.77,4.88,1.665],35]]},
  {at:'antelope-.2',k:[['start',[-6.78,4.72,1.98],[-6.56,5.01,1.89],24]]},
  {at:'hippo-.2',k:[['start',[-6.38,4.72,1.17],[-6.49,4.95,1.09],24]]},
  {at:'more-.2',k:[['more-.2',[-6.2,4.25,1.4],[-6.4,4.95,1.45],46],['end',[-5.1,3.8,1.5],[-6.0,4.9,1.4],56]]}]},
{id:'03',h:'Sit down',
 say:"{.6} [boards|Come around the oak boards,] [slow|and the evening slows down.] {1.2} [sofa|The sofa is the deep, buttoned kind.] {.4} [sit|Go on, sit.] {1.6} [listen|Now listen.] {4.0} [plan|That's the whole plan until dinner.] {1.2}",
 hour:[['start',18.6],['listen',18.6],['plan-.3',19.33]],clock:[['start',18.08],['listen',18.08],['plan-.3',18.68]],set:{on:['entry','hall','living','kitchen','pendants','counter','dining','front_door'],open:['bath_door']},
 do:[['listen-.1',{off:['kitchen','pendants','counter','dining','entry','hall','living'],step:.16}],['plan+.1',{on:['living','pendants','kitchen','counter','dining','hall','entry'],step:.2}]],cue:[['sit.end+.3','sit',-14],['listen.end-.2','ear',1.8,1.2],['listen.end+.7','robin',3],['plan-.6','ear',1,.6]],
 shots:[
  {at:'start',cut:.6,k:[['start',[-5.35,4.2,1.42],[-4.3,2.4,1.15],52],['slow-.1',[-4.1,3.9,1.42],[-4.9,1.5,1.0],54],['sofa-.2',[-3.7,2.85,1.42],[-5.9,1.6,.72],56]]},
  {at:'sofa-.2',k:[['start',[-5.5,2.5,.66],[-5.93,2.63,.46],32]]},
  {at:'sit-.2',k:[['sit-.2',[-4.9,1.75,1.4],[-6.9,1.3,.85],58],['sit+1.8',[-5.35,2.7,1.1],[-6.95,.95,1.0],62],['listen.end',[-5.38,2.64,1.11],[-6.95,.96,1.03],62],['end',[-5.92,1.98,1.24],[-7.2,1.02,1.36],58]],ease:'both'}]},
{id:'04',h:'Dinner',
 say:"{.7} [clock|Six forty-one.] [hungry|Somebody is hungry.] {1.6} [cook|Whoever cooks stays in the conversation.] [face|The sink and the cooktop face the room.] {.8} [induction|Induction here,] {.55} [oven|a steam oven over there,] {.7} [glass|and four glass lamps, full of tiny bubbles.] {2.0} [fox|And by the counter sits the fox,] [hope|hoping something falls.] {1.8}",
 hour:[['start',19.3]],clock:[['start',18.69]],set:{on:['entry','hall','living','kitchen','pendants','counter','dining','front_door'],open:['bath_door']},
 do:[['hungry+.35',{open:['fridge']}],['cook-.15',{close:['fridge'],now:1}],['oven+.15',{open:['oven']}],['glass-.1',{close:['oven'],now:1}]],cue:[['start+.18','flip',-18],['hope.end+.3','drop',-11,[-4.5,.32,.03]]],
 shots:[
  {at:'start',cut:.6,k:[['start',[-.5,2.88,2.32],[.22,3.61,2.25],34]]},
  {at:'hungry-.15',k:[['hungry-.15',[-1.80,1.26,1.53],[-1.01,3.2,1.34],47],['cook-.15',[-1.71,1.55,1.51],[-1.0,3.2,1.32],46]],ease:'on'},
  {at:'cook-.15',k:[['cook-.15',[-1.7,.9,1.52],[-5.2,1.7,.85],60],['induction-.1',[-1.85,2.2,1.5],[-5.2,1.8,.85],58]]},
  {at:'induction-.1',k:[['start',[-2.28,2.2,1.18],[-2.72,2.5,.93],34]]},
  {at:'oven-.1',k:[['start',[-.62,2.3,1.34],[-.28,3.1,1.12],38]]},
  {at:'glass-.1',k:[['start',[-3.2,.66,1.58],[-2.86,1.12,1.74],34]]},
  {at:'fox-.15',k:[['fox-.15',[-5.0,1.2,.82],[-4.42,.25,.66],34],['hope.end',[-4.86,.95,.74],[-4.42,.24,.69],32]]}]},
{id:'05',h:'The evening',
 say:"{.7} [out|Take your plates outside.] {1.8} [slats|The roof out here is made of slats.] [turn|Turn them,] {1.8} [sky|and dinner gets a sky.] {.9} [grill|The Traeger does the slow cooking.] {.6} [fire|The fire runs on gas,] [good|so nobody has to be good at it.] {1.2} [evening|And then the evening does what evenings do.] {8.0} [tall|Oh, and the tall one by the fire?] {.9} [big|That's Bigfoot.] [easy|Very easy company.] {1.5}",
 hour:[['start',19.334],['evening+.2',19.334],['evening.end+1.2',19.75],['evening.end+4.2',20.35],['tall-.8',20.84]],set:{on:['living','kitchen','pendants','counter','dining','hall'],open:['louvers','bath_door']},
 do:[['start+.1',{open:['deck_door']}],['turn',{close:['louvers']}],['grill-.2',{on:['deck_wall'],now:1}],['fire-.15',{off:['deck_wall'],now:1}],['fire+.2',{open:['fire']}],['evening.end+2.7',{on:['pergola']}],['evening.end+4.7',{on:['deck_wall','roof_2'],step:1.1}],['tall-.25',{off:['deck_wall'],on:['pergola:.15'],now:1}]],cue:[['out.end+.3','robin',1],['evening.end+.5','robin',0],['evening.end+.3','ear',1.4,1.5],['tall-.6','ear',1,.5]],
 shots:[
  {at:'start',cut:.6,k:[['start',[-1.5,2.5,1.5],[1.2,1.9,1.15],58],['out.end',[-.35,1.98,1.5],[2.6,2.1,.95],60],['slats-.2',[1.45,2.0,1.46],[4.2,2.35,.75],60]]},
  {at:'slats-.2',k:[['slats-.2',[2.7,3.55,.95],[3.17,2.6,2.47],74],['grill-.2',[2.78,3.35,.95],[3.16,2.42,2.5],74]]},
  {at:'grill-.2',k:[['start',[2.7,1.9,1.1],[1.68,.66,.72],42]]},
  {at:'fire-.15',k:[['start',[2.55,2.95,.62],[3.38,2.2,.28],36]]},
  {at:'evening-.2',k:[['evening-.2',[1.75,4.46,1.45],[4.2,1.5,.72],62],['evening.end+1.2',[1.87,4.37,1.41],[4.25,1.53,.73],61]],ease:'on'},
  {at:'evening.end+1.2',k:[['evening.end+1.2',[2.86,3.3,.95],[3.27,2.38,2.5],73],['evening.end+4.2',[2.92,3.12,.95],[3.26,2.2,2.52],72]],ease:'on'},
  {at:'evening.end+4.2',k:[['evening.end+4.2',[1.95,4.31,1.38],[4.3,1.56,.74],60],['tall-.25',[2.1,4.2,1.32],[4.35,1.6,.76],58]],ease:'on'},
  {at:'tall-.25',k:[['tall-.25',[3.55,2.95,.66],[4.7,2.2,.12],36],['big-.1',[3.55,2.95,.72],[4.7,2.2,.55],36]],ease:'on'},
  {at:'big-.1',k:[['start',[3.45,2.72,.78],[4.7,2.2,.87],31]]}]},
{id:'06',h:'Warm water',
 say:"{.7} [open|There's one more thing to open.] {1.8} [softub|The Softub.] {.7} [warm|Warm water,] [cool|cool air,] [stars|and nothing over you but the sky.] {2.6} [waiver|Each adult signs a short waiver first.] {.7} [nine|At nine, the neighborhood goes quiet.] [we|So do we.] {1.8}",
 hour:[['start',20.88],['nine.end',21.01],['end',21.03]],set:{on:['living','kitchen','pendants','counter','dining','hall','deck_wall','pergola','roof_2'],open:['deck_door','fire','bath_door']},
 do:[['open.end-.4',{open:['softub_cover']}],['nine+.4',{off:['roof_2','deck_wall','dining','kitchen'],step:.3}],['we',{on:['pergola:.3']}]],cue:[['we.end-.1','ear',.15,1.6]],
 shots:[
  {at:'start',cut:.6,k:[['start',[3.0,7.2,1.55],[4.35,5.05,.4],52],['softub-.15',[3.1,7.05,1.48],[4.38,5.05,.4],50]]},
  {at:'softub-.15',k:[['softub-.15',[3.7,6.8,.92],[4.4,5.3,.46],42],['stars-.15',[3.8,6.75,.9],[4.45,5.3,.46],42]]},
  {at:'stars-.15',k:[['stars-.15',[4.45,5.75,.9],[3.4,3.2,1.05],62],['waiver-1',[4.45,5.75,.9],[5.0,5.2,3.2],66]]},
  {at:'waiver-.2',k:[['waiver-.2',[4.5,5.9,.88],[3.05,2.0,.75],60],['end',[4.4,5.62,.86],[3.05,2.0,.72],58]]}]},
{id:'07',h:'One more page',
 say:"{.7} [one|One by one, the lights go out.] {2.6} [king|There's a king bed up front,] {.5} [queen|a queen in back,] {.6} [five|and a queen sofa bed. Room for five.] {.9} [page|Somebody says, one more page.] {1.8} [two|Fine. Two.] {2.6}",
 hour:[['start',22.67]],set:{on:['front_door','roof_1','living','kitchen','pendants','counter','dining','entry','hall','main_bedroom','reading','guest'],open:['bath_door']},
 do:[['one+.3',{off:['roof_1','kitchen','pendants','living','counter','dining','entry','hall','main_bedroom'],step:.4}],['king-.15',{on:['main_bedroom','reading','guest'],now:1}],['page-.2',{off:['guest'],on:['main_bedroom:.06'],now:1}],['two.end+.95',{off:['main_bedroom','reading'],step:.4}]],cue:[['page.end+.5','page',-20],['two.end+.14','page',-17]],
 shots:[
  {at:'start',cut:.8,k:[['start',[-16.4,-1.0,1.15],[-7,4.3,1.1],44],['king-.15',[-15.4,-.3,1.2],[-7,4.6,1.1],42]]},
  {at:'king-.15',k:[['start',[-3.7,5.75,1.42],[-5.9,7.5,.65],56]]},
  {at:'queen-.1',k:[['start',[-1.95,6.15,1.4],[.1,7.4,.7],56]]},
  {at:'five-.1',k:[['start',[-1.92,6.42,1.93],[-2.55,6.65,1.83],36]]},
  {at:'page-.2',k:[['start',[-5.1,6.73,1.01],[-6.33,8.08,.98],43]]}]},
{id:'08',h:'While the house sleeps',
 say:"{.7} [secret|And while the house sleeps, here's how it was made.] {1.2} [twice|This house exists twice.] {.4} [wood|Once in West Seattle, made of wood.] {.3} [light|And once in here, made of light.] {1.8} [floor|Two bedrooms, a den and one bath, with no stairs inside.] {.8} [laser|Laser scans gave us the walls.] {.8} [photos|Photos gave us] [oak|the oak] {.3} [leather|and the leather.] {1.1} [drone|A drone filmed the roof.] {.8} [carved|And everyone carved was modeled on their own, one by one.] {4.0} [back|Now, roof back on.] [quick|Quick, before anybody wakes up.] {3.6}",
 hour:[['start',2],['drone-.2',2],['drone-.2',13],['carved-.2',13],['carved-.2',21.4],['back-.2',21.4],['back-.2',2],['back+1.4',5.5],['end-.5',7.1]],clock:[['start',2],['back',2],['end-.5',6.9]],set:{on:['front_door','hall:.3','entry:.12']},
 do:[['secret.end-.9',{roof:1}],['wood-.1',{on:['living:.06','dining:.07','pendants:.1'],step:.4}],['light+.1',{on:['entry','living','kitchen','pendants','counter','hall','main_bedroom','reading','dining','bath','vanity','guest'],step:.15}],
  ['drone-.2',{roof:0,now:1}],['carved-.2',{on:['deck_wall','pergola:.4'],open:['fire'],now:1}],['back-.2',{roof:1,close:['fire'],off:['deck_wall','pergola'],now:1}],['back+.1',{roof:0}],['quick-.1',{off:['guest','bath','vanity','dining','hall','main_bedroom','reading','counter','pendants','kitchen','living','entry','front_door'],step:.09}]],
 cue:[['photos-.1','shutter',-8],['leather-.12','shutter',-8]],
 dots:[['light-.2',0],['light+1.1',1],['light.end+.8',1],['floor+.5',0]],
 tape:[['laser+.1','photos-.1',['Living to dining','King bedroom','Queen bedroom']]],
 lab:[{from:'floor+.1',to:'laser-.1',at:[-5.4,7,.9],text:'King bedroom'},{from:'floor+.1',to:'laser-.1',at:[-.6,7,.9],text:'Queen bedroom'},{from:'floor+1.3',to:'laser-.1',at:[-.6,4.8,1],text:'Bathroom'}],
 shots:[
  {at:'start',cut:.8,k:[['start',[-17.5,-5.2,3.0],[-4.5,4,1.2],40],['twice-.1',[-11.6,-4.4,10.6],[-3.4,3.9,.5],40],['light',[-10.6,-3.6,11.4],[-3.2,3.9,.3],40],['floor-.2',[-9.4,-4.9,11.4],[-3.2,3.9,.3],40],['laser-.4',[-3.7,2.6,15.2],[-3.2,4.05,0],37]]},
  {at:'photos-.1',k:[['start',[-4.25,3.72,1.32],[-4.62,3.42,1.25],30]]},
  {at:'leather-.12',k:[['start',[-5.5,2.44,.6],[-5.98,2.6,.44],27]]},
  {at:'drone-.2',k:[['drone-.2',[-10.6,-2.6,12.5],[-3.4,4,1.8],40],['carved-.2',[-9.4,-1.6,11.8],[-3.4,4,1.8],40]],ease:'on'},
  {at:'carved-.2',k:[['start',[-5.79,4.66,1.74],[-5.83,4.87,1.728],30]]},
  {at:'carved+1.35',k:[['start',[-4.62,.74,.84],[-4.345,.33,.78],27]]},
  {at:'carved+2.95',k:[['start',[-1.05,1.0,2.02],[-.66,0,2.2],50]]},
  {at:'carved+4.55',k:[['start',[4.05,2.62,.98],[4.68,2.22,.95],30]]},
  {at:'back-.2',k:[['back-.2',[-10.4,-3.6,11.2],[-3.2,3.9,.4],40],['end',[-15.8,-4.6,3.2],[-5.2,4,1.2],40]],ease:'both'}]},
{id:'09',h:'Good morning',
 say:"{.7} [first|First one up gets the rain shower.] {2.0} [second|Second one up makes the coffee.] [color|Pick a color.] {1.4} [foam|A little foam on top.] {.8} [drink|Drink it by the window,] [orcas|with two orcas jumping overhead.] {1.4} [eleven|And nobody has to be anywhere until eleven.] {2.2}",
 hour:[['start',7.35],['second-.2',7.35],['second-.2',7.6],['eleven-.2',7.6],['eleven-.2',8.17]],set:{on:['bath','vanity'],open:['bath_door']},
 do:[['first-.2',{open:['shower_water']}],['second-.2',{close:['shower_water'],off:['bath','vanity'],on:['counter','pendants'],now:1}],['eleven-.2',{off:['counter','pendants'],on:['living:.35'],now:1}]],cue:[['color.end+.05','pod',-22],['color.end+.32','pour',-21],['orcas.end+.1','robin',0],['eleven.end+.2','robin',3]],
 shots:[
  {at:'start',cut:.6,k:[['start',[-.12,4.86,1.5],[.42,4.3,1.8],58]]},
  {at:'second-.2',k:[['start',[-1.35,1.15,1.35],[-1.92,.2,1.05],44]]},
  {at:'color-.1',k:[['start',[-1.62,.72,1.02],[-1.8,.35,.95],34]]},
  {at:'foam-.15',k:[['start',[-2.71,.54,1.22],[-2.29,.12,1.01],30]]},
  {at:'drink-.2',k:[['drink-.2',[-.95,2.35,1.22],[-.46,1.1,.88],36],['orcas-.1',[-.95,2.4,1.25],[-.47,1.0,.95],38],['orcas+1.5',[-.9,2.5,1.35],[-.54,0,2.05],46]],ease:'both'},
  {at:'eleven-.2',k:[['eleven-.2',[-4.15,.9,1.1],[-6.4,2.35,.92],58],['end',[-3.95,.78,1.14],[-6.4,2.35,.92],58]],ease:'on'}]},
{id:'10',h:'Muddy paws',
 say:"{.7} [dog|If you brought a dog, the dog has already been out.] {.7} [paws|Muddy paws?] {.3} [wash|There's a wash station right on the deck.] {.6} [pets|Up to two pets can stay, for eighty dollars a stay.] {.9} [garden|And the garden?] {.3} [plan|Still a plan, front and back.] {.6} [stairs|So are the stairs down to it.] {.45} [planned|Planned, not built yet.] {1.0} [return|Something to come back for.] {2.0}",
 hour:[['start',9.67],['garden-.2',9.67],['garden-.2',13]],clock:[['start',9.67]],set:{open:['deck_door','bath_door']},      // the gardens get the light with sun in it
 do:[['pets-.2',{on:['kitchen:.7','hall:.6'],now:1}],['garden-.2',{off:['kitchen','hall'],now:1}]],cue:[['start+.05','trot',-17],['wash.end+.04','shake',-7],['pets-.15','trot2',-12],['garden-.5','robin',2],['stairs+.3','descent',-5],['return.end+.1','robin',0]],
 shots:[
  {at:'start',cut:.6,k:[['start',[-2.3,2.85,.42],[-.6,2.2,.4],70],['dog+.6',[-.7,2.02,.4],[1.4,1.95,.36],70],['dog+1.9',[1.2,1.95,.36],[2.6,2.9,.34],70],['paws-.15',[2.5,3.35,.38],[1.4,3.1,.6],64]],ease:'trot'},
  {at:'paws-.15',k:[['paws-.15',[2.75,3.2,.98],[1.2,2.98,.62],46],['pets-.2',[2.42,3.04,1.05],[1.2,2.99,.74],46]],ease:'both'},
  {at:'pets-.2',k:[['pets-.2',[-1.78,1.72,.42],[-1.6,3.5,.16],54],['pets+1.9',[-1.74,2.80,.30],[-1.6,3.45,.05],42]],ease:'trot'},
  {at:'garden-.2',k:[['garden-.2',[-20.5,-2.6,4.6],[-12.2,3.6,-.8],44],['stairs-.2',[-19.5,-1.2,4.3],[-12.2,3.8,-.8],44]],ease:'on'},
  // from the deck down the planned stairs, at a walking pace, to the two chairs of the planned back yard
  {at:'stairs-.2',k:[['stairs-.2',[3.25,1.55,1.5],[3.25,-2.7,-.95],60],['planned-.2',[3.25,-.10,1.42],[3.12,-3.9,-1.55],60],['planned.end',[3.2,-1.45,.44],[2.95,-4.9,-1.68],60],['return-.2',[3.1,-2.5,-.36],[2.55,-5.9,-1.62],60],['end',[2.88,-3.3,-.74],[2.0,-6.4,-1.5],58]],ease:'both'}]},
{id:'11',h:'The lights come on',
 say:"{.6} [close|Then a door closes behind you.] {1.4} [again|And before you know it, it's ten to six again.] {2.0} [still|The house is ready,] [who|and somebody is almost here.] {3.0} [you|It could be you.] {1.6} [local|Stay like a local.] {4.0}",
 hour:[['start',11],['again',11],['still-.2',17.834],['who.end-.2',17.834],['you-.3',20.1]],set:{on:['hall:.35','entry:.35'],open:['front_door','bath_door']},      // the hall as in chapter 1, or the door closes on a black hole
 do:[['close+.45',{close:['front_door']}],['again-.2',{off:['hall','entry'],now:1}],['who.end-.1',{on:['front_door','entry','living','roof_1','kitchen','pendants','hall','main_bedroom','reading'],step:.33}],['you+.1',{open:['front_door']}]],big:'local',cue:[['again.end+.3','robin',3],['who.end+.95','arrive',-15]],
 shots:[
  {at:'start',cut:.6,k:[['start',[-8.6,4.42,1.5],[-7.1,4.42,1.35],52],['again-.2',[-10.8,4.1,1.3],[-7.1,4.42,1.3],46]]},
  {at:'again-.2',k:[['again-.2',[-19.6,-3.7,1.1],[-6.4,4.1,.95],38],['you-.3',[-17.3,-2.3,1.3],[-6.6,4.3,1.1],36]],tall:[['again-.2',[-21.4,-5,1.2],[-5.8,3.5,1.1],38],['you-.3',[-19.2,-3.6,1.35],[-6,3.7,1.15],38]],ease:'on'},
  {at:'you-.3',cut:.5,k:[['you-.3',[-12.3,2.7,1.12],[-7.1,4.32,1.02],40],['local-.2',[-11.7,3.1,1.16],[-7.1,4.36,1.03],40],['end',[-9.75,4.12,1.32],[-6.6,4.43,1.05],46]],ease:'on'}]},
];
export const CHAPTERS=TOUR.map(t=>t.h);
// ---------- from the words to the clock
const NAME=/\[([a-z0-9]+)\|([^\]]*)\]/g;
export const plain=say=>say.replace(/\{[\d.]+\}/g,' ').replace(NAME,'$2').replace(/\s+/g,' ').trim();
// Where every word, phrase and caption line of a chapter lies in time. rec: what words.json says about the recording. Without a recording the times are guessed, at a calm reading speed
export function plan(t,rec){
  const W=[],at={start:0},end={},re=/\{([\d.]+)\}|\[([a-z0-9]+)\||\]|([^\s\][{}]+)/g;let open=null,gap=0,m;
  while((m=re.exec(t.say))){if(m[1])gap+=+m[1];else if(m[2]){open=m[2];at[open]=W.length}else if(m[3]){W.push({w:m[3],g:gap,n:open});gap=0}else{end[open]=W.length-1;open=null}}
  let s=0;const R=rec&&rec.words.length===W.length?rec.words:null;W.forEach((w,i)=>{if(R){w.a=R[i][1];w.b=R[i][2]}else{s+=w.g;w.a=s;s+=.13+.062*w.w.length+(/[.?!]$/.test(w.w)?.3:/,$/.test(w.w)?.16:0);w.b=s}});
  const len=R?rec.seconds:s+gap+.3;for(const k in at)if(k!=='start')at[k]=W[at[k]].a;for(const k in end)end[k]=W[end[k]].b;
  const T=x=>{if(typeof x==='number')return x;const q=/^([a-z0-9]+)(\.end)?([+-][\d.]+)?$/.exec(x),o=q?+(q[3]||0):0;if(!q||q[1]!=='end'&&at[q[1]]===undefined)throw Error('tour '+t.id+': no moment "'+x+'"');return Math.max(0,(q[1]==='end'?len:q[2]?end[q[1]]:at[q[1]])+o)};
  // caption lines: a line ends with its sentence, short sentences that follow at once share one, a very long one breaks at the comma nearest its middle
  const L=[],size=l=>l.reduce((q,j)=>q+W[j].w.length+1,0);let l=[];const add=l=>{L.push({a:W[l[0]].a,b:W[l.at(-1)].b,w:l})};
  W.forEach((w,i)=>{const n=W[i+1];l.push(i);if(n&&!(/[.?!]$/.test(w.w)&&(n.a-w.b>.45||size(l)>34)))return;const c=size(l),q=c>96?l.filter(j=>/,$/.test(W[j].w)&&j<i).sort((x,y)=>Math.abs(size(l.slice(0,x-l[0]+1))-c/2)-Math.abs(size(l.slice(0,y-l[0]+1))-c/2))[0]:undefined;if(q===undefined)add(l);else{add(l.slice(0,q-l[0]+1));add(l.slice(q-l[0]+1))}l=[]});
  L.forEach((q,i)=>{q.from=Math.max(q.a-.2,i?L[i-1].b+.05:0);q.to=Math.min(q.b+1.1,L[i+1]?Math.max(L[i+1].a-.2,q.b+.05):len)});if(t.big)L.at(-1).to=len;      // the last words stay
  return{len,W,L,T}}
// ---------- the camera: one smooth line through the keys. It slows down where they are close together and never swings past one
export function ride(k,s,ease='in'){
  if(ease==='trot'){const q=ride(k,s),e=Math.max(0,Math.min(1,(s-k[0].t)*3,(k.at(-1).t-s)*3)),w=2*Math.PI*2.87*s,h=.008*e*Math.sin(w);return{p:[q.p[0],q.p[1]+.005*e*Math.sin(w/2),q.p[2]+h],l:[q.l[0],q.l[1],q.l[2]+h*.4],f:q.f}}      // four paws: a small step up and down, as often as the claws in sound.js
  if(k.length<2||s<=k[0].t)return{p:k[0].p,l:k[0].l,f:k[0].f};const n=k.length-1;if(s>=k[n].t)return{p:k[n].p,l:k[n].l,f:k[n].f};
  let i=0;while(i<n-1&&k[i+1].t<=s)i++;const h=k[i+1].t-k[i].t,u=(s-k[i].t)/h,u2=u*u,u3=u2*u,A=2*u3-3*u2+1,B=u3-2*u2+u,C=3*u2-2*u3,D=u3-u2;
  const one=g=>{const sl=j=>(g(k[j+1])-g(k[j]))/Math.max(1e-6,k[j+1].t-k[j].t),m=j=>{if(j===0)return ease==='in'?sl(0)*1.6:ease==='on'?sl(0):0;if(j===n)return ease==='out'?sl(n-1)*1.6:ease==='on'?sl(n-1):0;const a=sl(j-1),b=sl(j),x=k[j].t-k[j-1].t,y=k[j+1].t-k[j].t;return a*b<=0?0:3*(x+y)/((2*y+x)/a+(y+2*x)/b)};return A*g(k[i])+B*h*m(i)+C*g(k[i+1])+D*h*m(i+1)};
  return{p:[0,1,2].map(j=>one(q=>q.p[j])),l:[0,1,2].map(j=>one(q=>q.l[j])),f:one(q=>q.f)}}
// a value along keys [when, value]; two keys at the same moment make a step
export function along(k,s){let i=0;while(i<k.length-1&&k[i+1].t<=s)i++;const a=k[i],b=k[i+1];if(!b||s<=a.t||b.t-a.t<.001)return a.v;const u=(s-a.t)/(b.t-a.t);return a.v+(b.v-a.v)*u*u*(3-2*u)}
