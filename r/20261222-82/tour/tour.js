/* Where the parts named by the tour's labels are in the picture. Paste it inside the page's 3D code, or load it before that code.
   var spots = DRTourPoints(THREE, function () { return tourCamera; }, function () { return [width, height]; });
   spots.add('valve', valveGroup)                    the middle of an object, wherever it is now
   spots.add('edge', wallGroup, [63, 55, 1])         a point inside a group, in that group's own units
   spots.add('edge', wallGroup, [63, 55, 1], 12)     the same, keeping 12 pixels around it clear
   Then give the player: point: spots.point. A part that is hidden, or behind the camera, gets no label. */
window.DRTourPoints = function (T, camera, size) {
  'use strict';
  var parts = {}, v = new T.Vector3(), q = new T.Vector3();
  function middle(o) {                                 // in the object's own units, so it still fits after the object moves
    var box = new T.Box3(), part = new T.Box3(), back = new T.Matrix4(), m = new T.Matrix4(); o.updateWorldMatrix(true, true); back.copy(o.matrixWorld).invert();
    o.traverse(function (c) { if (!c.isMesh && !c.isInstancedMesh) return; if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); part.copy(c.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(back, c.matrixWorld)); box.union(part); });
    return { at: box.getCenter(new T.Vector3()), half: box.getSize(new T.Vector3()).multiplyScalar(.5) };
  }
  return {
    add: function (name, object, at, clear) { parts[name] = { o: object, at: at && new T.Vector3(at[0], at[1], at[2]), clear: clear }; return this; },
    names: function () { return Object.keys(parts); },
    point: function (name) {
      var p = parts[name]; if (!p) { console.warn('No part "' + name + '" for a tour label'); return null; }
      for (var o = p.o; o; o = o.parent) if (!o.visible) return null;
      if (!p.at) { var m = middle(p.o); p.at = m.at; p.half = m.half; }
      var c = camera(), s = size(); p.o.updateWorldMatrix(true, false); c.updateMatrixWorld();
      v.copy(p.at).applyMatrix4(p.o.matrixWorld); q.copy(v).applyMatrix4(c.matrixWorldInverse); if (q.z >= 0 && c.isPerspectiveCamera) return null;
      v.project(c); var x = (v.x + 1) / 2 * s[0], y = (1 - v.y) / 2 * s[1], r = p.clear == null ? 10 : p.clear;
      if (p.half && p.clear == null) [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach(function (d) { q.set(p.at.x + d[0] * p.half.x, p.at.y + d[1] * p.half.y, p.at.z + d[2] * p.half.z).applyMatrix4(p.o.matrixWorld).project(c); r = Math.max(r, Math.hypot((q.x + 1) / 2 * s[0] - x, (1 - q.y) / 2 * s[1] - y)); });
      return { x: x, y: y, r: r };
    }
  };
};

;
window.DR_TOUR_TIMING={"wp-1":{"title":"What you see","voice":9.94,"holds":[],"tail":0.7,"length":10.64,"cues":{"see":[0.34,2.43],"tile":[2.77,3.39],"glass":[3.68,4.33],"but":[4.63,7.59],"orange":[7.85,9.94]},"labels":[{"text":"Tile","part":"tile","from":"tile","to":"tile"},{"text":"Glass","part":"glass","from":"glass","to":"glass"},{"text":"Grout joint","part":"joint","from":"but","to":"but"},{"text":"Waterproof membrane","part":"mem","from":"orange","to":"orange"}],"words":[["this",0.34,0.57],["is",0.57,0.71],["the",0.71,0.82],["part",0.82,1.09],["you",1.09,1.22],["see",1.22,1.59],["every",1.59,1.95],["morning",1.95,2.43],["the",2.77,2.86],["tile",2.86,3.39],["the",3.68,3.75],["glass",3.75,4.33],["but",4.63,4.84],["tile",4.84,5.24],["and",5.24,5.36],["grout",5.36,5.81],["don't",5.81,6.08],["keep",6.08,6.38],["water",6.38,6.7],["out",6.7,6.85],["of",6.85,6.95],["your",6.95,7.06],["house",7.06,7.59],["the",7.85,8.02],["orange",8.02,8.4],["layer",8.4,8.7],["behind",8.7,9.21],["them",9.21,9.38],["does",9.38,9.94]],"quiet":0.34},"wp-2":{"title":"The wood","voice":13.7,"holds":[],"tail":0.7,"length":14.4,"cues":{"apart":[0.34,1.55],"build":[1.55,2.98],"wood":[3.31,4.46],"joists":[5.18,5.72],"plywood":[5.93,6.69],"soft":[6.69,9.22],"valve":[9.53,11.19],"line":[11.19,13.7]},"labels":[{"text":"Joists","part":"joists","from":"joists","to":"joists"},{"text":"Plywood","part":"plywood","from":"plywood","to":"plywood"},{"text":"Soft spot, replaced","part":"patch","from":"soft","to":"soft"},{"text":"Valve","part":"valve","from":"valve","to":"valve"},{"text":"Line to the head","part":"line","from":"line","to":"line"}],"words":[["let's",0.34,0.62],["take",0.62,0.84],["it",0.84,0.92],["apart",0.92,1.55],["and",1.55,1.76],["build",1.76,2.05],["it",2.05,2.15],["the",2.15,2.24],["way",2.24,2.45],["we",2.45,2.7],["do",2.7,2.98],["first",3.31,3.92],["the",3.92,4.06],["wood",4.06,4.46],["we",4.73,4.83],["check",4.83,5.07],["the",5.07,5.18],["joists",5.18,5.72],["and",5.72,5.85],["the",5.85,5.93],["plywood",5.93,6.69],["because",6.69,7],["a",7,7.04],["membrane",7.04,7.65],["can't",7.65,8.07],["fix",8.07,8.41],["a",8.41,8.45],["soft",8.45,8.78],["floor",8.78,9.22],["the",9.53,9.61],["valve",9.61,10.02],["sits",10.02,10.3],["by",10.3,10.48],["the",10.48,10.58],["way",10.58,10.9],["in",10.9,11.19],["and",11.19,11.47],["one",11.47,11.82],["line",11.82,12.11],["runs",12.11,12.44],["over",12.44,12.69],["to",12.69,12.81],["the",12.81,12.89],["shower",12.89,13.25],["head",13.25,13.7]],"quiet":0.34},"wp-3":{"title":"The slope","voice":14.74,"holds":[],"tail":0.8,"length":15.54,"cues":{"board":[0.34,1.79],"flat":[2.03,3.41],"curb":[3.75,6.54],"slope":[6.87,8.42],"quarter":[8.75,11.19],"every":[11.19,12.17],"drain":[12.38,14.62]},"labels":[{"text":"Backer board","part":"board","from":"board","to":"flat"},{"text":"Curb","part":"curb","from":"curb","to":"curb"},{"text":"1 foot","part":"foot","from":"quarter","to":"quarter","stay":0.15},{"text":"1/4 in per foot, at least","part":"fall","from":"quarter","to":"quarter","side":"left","stay":0.15},{"text":"Drain","part":"drain","from":"drain","to":"drain"}],"words":[["backer",0.34,0.72],["board",0.72,1.05],["goes",1.05,1.42],["up",1.42,1.79],["flat",2.03,2.65],["and",2.65,2.8],["solid",2.8,3.41],["in",3.75,3.88],["front",3.88,4.38],["three",4.63,4.85],["pieces",4.85,5.22],["of",5.22,5.35],["lumber",5.35,5.7],["make",5.7,5.95],["the",5.95,6.05],["curb",6.05,6.54],["then",6.87,7.31],["we",7.31,7.42],["slope",7.42,7.88],["the",7.88,7.96],["floor",7.96,8.42],["at",8.75,8.91],["least",8.91,9.25],["a",9.25,9.32],["quarter",9.32,9.76],["inch",9.76,10.04],["for",10.04,10.27],["every",10.27,10.6],["foot",10.6,11.19],["from",11.19,11.39],["every",11.39,11.67],["side",11.67,12.17],["so",12.38,12.53],["the",12.53,12.61],["water",12.61,13.05],["always",13.05,13.55],["runs",13.55,13.89],["to",13.89,14],["the",14,14.12],["drain",14.12,14.62]],"quiet":0.34},"wp-4":{"title":"The membrane","voice":10.98,"holds":[],"tail":0.8,"length":11.78,"cues":{"mem":[0.34,1.42],"who":[1.75,3.47],"walls":[3.74,4.84],"floor":[4.84,6.02],"over":[6.31,8.64],"wood":[8.64,10.81]},"labels":[{"text":"Schluter membrane","part":"mem1","from":"who","to":"walls"},{"text":"Over the curb","part":"curbwrap","from":"over","to":"over"},{"text":"Dry wood","part":"curbend","from":"wood","to":"wood"}],"words":[["now",0.34,0.66],["the",0.66,0.75],["membrane",0.75,1.42],["this",1.75,1.98],["one",1.98,2.23],["is",2.23,2.44],["made",2.44,2.68],["by",2.68,2.82],["schluter",2.82,3.47],["it",3.74,3.86],["covers",3.86,4.22],["the",4.22,4.31],["walls",4.31,4.84],["and",4.84,5],["the",5,5.08],["whole",5.08,5.47],["floor",5.47,6.02],["then",6.31,6.47],["it",6.47,6.56],["goes",6.56,6.92],["up",6.92,7.22],["and",7.22,7.58],["over",7.58,7.88],["the",7.88,7.98],["curb",7.98,8.64],["so",8.64,8.85],["water",8.85,9.21],["can't",9.21,9.6],["find",9.6,9.91],["the",9.91,9.97],["wood",9.97,10.22],["inside",10.22,10.81]],"quiet":0.34},"wp-5":{"title":"The weak spots","voice":15.06,"holds":[],"tail":0.8,"length":15.86,"cues":{"seams":[0.34,1.92],"band":[2.17,4.25],"two":[4.44,6.05],"corner":[6.34,8.43],"gasket":[8.68,10.53],"niche":[10.82,12.29],"sill":[12.52,14.91]},"labels":[{"text":"Seam band","part":"band","from":"band","to":"band"},{"text":"2 in each side","part":"two","from":"two","to":"two"},{"text":"Formed corner","part":"corner","from":"corner","to":"corner"},{"text":"Pipe gasket","part":"gasket","from":"gasket","to":"gasket"},{"text":"Sloped sill","part":"sill","from":"niche","to":"sill"}],"words":[["water",0.34,0.71],["looks",0.71,0.99],["for",0.99,1.14],["the",1.14,1.24],["seams",1.24,1.92],["so",2.17,2.54],["every",2.65,2.96],["seam",2.96,3.44],["gets",3.44,3.66],["a",3.66,3.71],["band",3.71,4.25],["two",4.44,4.7],["inches",4.7,5.06],["onto",5.06,5.3],["each",5.3,5.57],["side",5.57,6.05],["every",6.34,6.63],["corner",6.63,7.18],["gets",7.18,7.43],["a",7.43,7.47],["formed",7.47,7.96],["piece",7.96,8.43],["a",8.68,8.72],["rubber",8.72,9.06],["gasket",9.06,9.62],["seals",9.62,10.03],["the",10.03,10.12],["pipe",10.12,10.53],["and",10.82,11.1],["we",11.1,11.23],["wrap",11.23,11.48],["the",11.48,11.58],["niche",11.58,11.93],["too",11.93,12.29],["with",12.52,12.67],["its",12.67,12.89],["sill",12.89,13.25],["tipped",13.25,13.64],["back",13.64,13.98],["toward",13.98,14.28],["the",14.28,14.35],["shower",14.35,14.91]],"quiet":0.34},"wp-6":{"title":"The flood test","voice":11.62,"holds":[],"tail":1,"length":12.62,"cues":{"test":[0.34,2.97],"plug":[3.28,4.27],"fill":[4.44,5.36],"two":[5.36,6.39],"mark":[6.73,7.6],"wait":[8.08,8.8],"holds":[9.16,11.44]},"labels":[{"text":"Test plug","part":"plug","from":"plug","to":"plug"},{"text":"2 in of water","part":"rule","from":"two","to":"two"},{"text":"Water line","part":"mark","from":"mark","to":"mark"},{"text":"Still at the line","part":"mark2","from":"holds","to":"holds"}],"words":[["before",0.34,0.79],["any",0.79,1.02],["finish",1.02,1.37],["goes",1.37,1.69],["on",1.69,2.03],["we",2.21,2.35],["test",2.35,2.7],["it",2.7,2.97],["we",3.28,3.39],["plug",3.39,3.68],["the",3.68,3.78],["drain",3.78,4.27],["and",4.44,4.59],["fill",4.59,4.85],["the",4.85,4.96],["pan",4.96,5.36],["two",5.36,5.64],["inches",5.64,6],["deep",6,6.39],["we",6.73,6.83],["mark",6.83,7.1],["the",7.1,7.21],["line",7.21,7.6],["and",8.08,8.24],["we",8.24,8.33],["wait",8.33,8.8],["if",9.16,9.31],["the",9.31,9.39],["water",9.39,9.73],["holds",9.73,10.28],["the",10.52,10.62],["pan",10.62,10.9],["holds",10.9,11.44]],"quiet":0.34},"wp-7":{"title":"The finish","voice":11.3,"holds":[],"tail":1.4,"length":12.7,"cues":{"now":[0.34,2.29],"tile":[2.67,3.16],"edge":[3.35,5.54],"micro":[5.86,7],"none":[7.16,8.58],"same":[8.95,11.3]},"labels":[{"text":"Large tile","part":"tile","from":"tile","to":"tile"},{"text":"Schluter metal edge","part":"edge","from":"edge","to":"edge"},{"text":"Microcement","part":"micro","from":"micro","to":"none"},{"text":"Same membrane","part":"mem7","from":"same","to":"same"}],"words":[["only",0.34,0.68],["now",0.68,1.19],["do",1.19,1.35],["we",1.35,1.46],["make",1.46,1.69],["it",1.69,1.8],["pretty",1.8,2.29],["tile",2.67,3.16],["with",3.35,3.49],["a",3.49,3.53],["schluter",3.53,3.95],["metal",3.95,4.29],["edge",4.29,4.57],["on",4.57,4.76],["every",4.76,5.19],["end",5.19,5.54],["or",5.86,6.16],["microcement",6.16,7],["with",7.16,7.31],["no",7.31,7.58],["grout",7.58,7.88],["lines",7.88,8.17],["at",8.17,8.26],["all",8.26,8.58],["the",8.95,9.02],["same",9.02,9.42],["waterproofing",9.42,10.15],["is",10.15,10.28],["behind",10.28,10.69],["both",10.69,11.3]],"quiet":0.34},"wp-8":{"title":"Water on","voice":10.74,"holds":[],"tail":2,"length":12.74,"cues":{"on":[0.34,1.63],"down":[1.99,3.26],"slope":[3.47,4.44],"drain":[4.44,5.41],"ours":[5.75,7.75],"talk":[8.12,10.55]},"labels":[{"text":"Sloped floor","part":"floor","from":"slope","to":"slope"},{"text":"Drain","part":"drain","from":"drain","to":"drain"}],"words":[["then",0.34,0.61],["the",0.61,0.68],["water",0.68,1],["goes",1,1.31],["on",1.31,1.63],["it",1.99,2.12],["runs",2.12,2.43],["down",2.43,2.68],["the",2.68,2.76],["wall",2.76,3.26],["over",3.47,3.72],["the",3.72,3.82],["slope",3.82,4.44],["and",4.44,4.67],["out",4.67,4.86],["the",4.86,4.97],["drain",4.97,5.41],["that's",5.75,5.96],["how",5.96,6.1],["we",6.1,6.23],["build",6.23,6.48],["a",6.48,6.51],["shower",6.51,6.96],["in",6.96,7.05],["west",7.05,7.26],["seattle",7.26,7.75],["want",8.12,8.31],["one",8.31,8.44],["like",8.44,8.7],["it",8.7,8.86],["let's",9.26,9.45],["talk",9.45,9.66],["about",9.66,9.86],["your",9.86,10],["bathroom",10,10.55]],"quiet":0.34}};window.DR_TOUR_PAGE={"stops":["wp-1","wp-2","wp-3","wp-4","wp-5","wp-6","wp-7","wp-8"],"text":{"wp-1":"This is the part you see every morning. The tile. The glass. But tile and grout don't keep water out of your house. The orange layer behind them does.","wp-2":"Let's take it apart, and build it the way we do. First, the wood. We check the joists and the plywood, because a membrane can't fix a soft floor. The valve sits by the way in, and one line runs over to the shower head.","wp-3":"Backer board goes up, flat and solid. In front, three pieces of lumber make the curb. Then we slope the floor. At least a quarter inch for every foot, from every side, so the water always runs to the drain.","wp-4":"Now the membrane. This one is made by Schluter. It covers the walls and the whole floor. Then it goes up and over the curb, so water can't find the wood inside.","wp-5":"Water looks for the seams. So every seam gets a band, two inches onto each side. Every corner gets a formed piece. A rubber gasket seals the pipe. And we wrap the niche too, with its sill tipped back toward the shower.","wp-6":"Before any finish goes on, we test it. We plug the drain, and fill the pan two inches deep. We mark the line. And we wait. If the water holds, the pan holds.","wp-7":"Only now do we make it pretty. Tile, with a Schluter metal edge on every end. Or microcement, with no grout lines at all. The same waterproofing is behind both.","wp-8":"Then the water goes on. It runs down the wall, over the slope, and out the drain. That's how we build a shower in West Seattle. Want one like it? Let's talk about your bathroom."},"audio":"https://duetright.github.io/3d-site/r/20261222-82/audio/"};
;
DR_TOUR_PAGE.note=function(id){return id==='wp-3'?'Drawing, not to scale':id==='wp-6'?'We show a filled pan':'Illustration'};
DR_TOUR_PAGE.picks=function(id){if(id!=='wp-8')return null;return [['Tile','tile'],['Microcement','micro']].map(function(p){return {label:p[0],on:function(){var s=window.DRTourRoom&&DRTourRoom.set;return !!s&&s.finish===p[1]},run:function(){DRTourRoom.set.pick(p[1])}}})};

;
/* DuetRight guided tour. One block for every client page.
   The model fills the window, the recorded voice is the clock, and the page's own scenes draw the moment that is being talked about.
   A page connects through one object (see adapter-template.js):
     host      the element that holds the 3D model
     timing    timing.json: for each stop its cues, words, holds (the voice waits) and tail (quiet at the end)
     count     number of stops
     begin(i)  the page gets stop i ready; returns {id, clip, title, text}
     draw()    the page draws one frame; it reads window.DRTourNow {on, id, t, cue, calm, tapped, off, pad}
     done()    the tour ran to its end        left()  the visitor left early
     quality(n) optional: 1 is full sharpness, lower is lighter
     picks(i)  optional: buttons for a stop, [{label, attr:{…}, on(t, tapped), run()}]; on() says which one the 3D shows
     note(id,t) optional: one short line under the caption
     point(name) optional: where a named part is now, {x, y, r} in pixels of the 3D picture (r: how much of it to keep clear), or null when it can't be seen.
                 With it, the labels in timing.json pop up as the voice names a part, each with a tail that reaches that part (see guided-tour-points.js) */
window.DuetRightTour = function (P) {
  'use strict';
  var D = document, root = D.documentElement, host = P.host, calm = matchMedia('(prefers-reduced-motion: reduce)');
  var now = window.DRTourNow = { on: false, id: '', t: 0, calm: false, tapped: false, off: { az: 0, el: 0, zoom: 1 }, pad: { top: 60, bottom: 160, side: 14 }, cue: cue };
  var voice = new Audio(), i = -1, S = null, phase = '', holdLeft = 0, holdNo = 0, silent = false, paused = false, raf = 0, last = 0, dirty = true;
  var saved = null, closing = 0, pushed = false, noWheel = 0, wheelSum = 0, wheelAt = 0, letGo = 0, slow = 0, frames = 0, level = 1, tapWait = 0, heard = -1, quiet = 0, warned = {};
  voice.preload = 'auto';

  function el(tag, cls, text) { var e = D.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(text, label, fn) { var b = el('button', '', text); b.type = 'button'; b.setAttribute('aria-label', label); b.title = label; b.addEventListener('click', fn); return b; }
  var ui = el('div', 'gt'), card = el('div', 'gt-card'), row = el('div', 'gt-row'), title = el('div', 'gt-t'), words = el('div', 'gt-w'), cap = el('p', 'gt-cap'), note = el('span', 'gt-note'), pick = el('div', 'gt-pick'), bar = el('div', 'gt-bar'), live = el('div', 'gt-sr');
  ui.setAttribute('role', 'dialog'); ui.setAttribute('aria-modal', 'true'); ui.setAttribute('aria-label', 'Guided tour'); ui.hidden = true;
  cap.setAttribute('aria-hidden', 'true'); live.setAttribute('aria-live', 'polite');
  var bBack = btn('◀', 'Previous stop', function () { go(i - 1); }), bPlay = btn('❚❚', 'Pause the tour', function () { pause(!paused); }), bNext = btn('▶', 'Next stop', next),
    bFull = btn('⛶', 'Use the whole screen', function () { D.fullscreenElement ? D.exitFullscreen() : root.requestFullscreen().catch(function () {}); }),
    bShut = btn('✕ Close', 'Close the tour and go back to the page', function () { close(); });
  bNext.textContent = '▶▎'; bBack.textContent = '▎◀';
  bFull.hidden = !(D.fullscreenEnabled && root.requestFullscreen && matchMedia('(pointer: fine)').matches);
  words.append(title, cap); row.append(words, bBack, bPlay, bNext, bFull, bShut); card.append(row, pick, bar); var tags = el('div', 'gt-tags'); tags.setAttribute('aria-hidden', 'true'); ui.append(tags, card, live);
  var segs = []; for (var k = 0; k < P.count; k++) (function (n) { var b = btn('', 'Stop ' + (n + 1) + ' of ' + P.count, function () { go(n); }); b.append(el('b')); bar.append(b); segs.push(b); })(k);
  host.append(ui);

  // ---- time
  function cue(name, before, after) {
    var c = S && S.cues[name]; if (!c) { if (S && !warned[S.id + name]) { warned[S.id + name] = 1; console.warn('No cue "' + name + '" in ' + S.id); } return 0; }
    var a = c[0] + (before || 0), b = c[1] + (after || 0), t = clock; if (now.calm) return t >= Math.min(a, b) ? 1 : 0;
    return Math.max(0, Math.min(1, (t - a) / Math.max(.01, b - a)));
  }
  var clock = 0;
  function before(n) { var s = 0; for (var q = 0; q < n; q++) s += S.holds[q][1]; return s; }
  function stateAt(t) {            // where the voice is at tour time t
    for (var q = 0, sum = 0; q < S.holds.length; q++) { var a = S.holds[q][0] + sum; if (t < a) return { v: t - sum, n: q, hold: 0 }; if (t < a + S.holds[q][1]) return { v: S.holds[q][0], n: q, hold: a + S.holds[q][1] - t }; sum += S.holds[q][1]; }
    return { v: Math.min(S.voice, t - sum), n: q, hold: 0, end: t - sum >= S.voice };
  }
  function speak(on) {
    if (!on) { voice.pause(); return; }
    var mine = S, p = voice.play(); if (p) p.catch(function (e) { if (mine === S && !paused && e.name !== 'AbortError') silent = true; });
  }
  function tick(ts) {
    raf = 0; if (!now.on) return;
    var dt = Math.min(.1, (ts - last) / 1000 || 0); last = ts;
    if (!paused && !closing) {
      if (phase === 'voice') {
        if (silent) clock += dt;
        else {
          var real = voice.currentTime + before(holdNo), guess = clock + (voice.paused || voice.readyState < 3 ? 0 : dt);
          clock = Math.abs(real - guess) > .18 ? Math.max(clock, real) : guess + (real - guess) * .08;
          if (real < clock - .5) clock = real;
          if (voice.currentTime !== heard) { heard = voice.currentTime; quiet = 0; } else if ((quiet += dt) > 4) { silent = true; voice.pause(); }      // the clip never came: go on with the captions
        }
        var h = S.holds[holdNo], v = clock - before(holdNo);
        if (h && v >= h[0]) { phase = 'hold'; holdLeft = h[1]; if (!silent) voice.pause(); }
        else if (v >= S.voice - .02 || (!silent && voice.ended)) { phase = 'tail'; clock = S.voice + before(S.holds.length); }
      } else if (phase === 'hold') { clock += dt; holdLeft -= dt; if (holdLeft <= 0) { holdNo++; phase = 'voice'; clock = S.holds[holdNo - 1][0] + before(holdNo); if (!silent) speak(true); } }
      else if (phase === 'tail') { clock = Math.min(S.length, clock + dt); if (clock >= S.length && ts > tapWait) { next(); } }
      dirty = true;
    }
    if (!drag.size && !paused && letGo && ts > letGo) { var o = now.off, e = Math.exp(-dt * 3.2); o.az *= e; o.el *= e; o.zoom = 1 + (o.zoom - 1) * e; if (Math.abs(o.az) + Math.abs(o.el) + Math.abs(o.zoom - 1) < .002) { o.az = o.el = 0; o.zoom = 1; letGo = 0; } }
    if (dirty && now.on) { if (!paused) gauge(dt); paint(); dirty = false; }      // gauge first: a new size empties the picture, so it must be drawn again right after
    if (now.on && !raf) raf = requestAnimationFrame(tick);      // next() may have asked for the next picture already: never two loops at once
  }
  function gauge(dt) {             // lighter picture on a device that can't keep up
    if (!P.quality || D.hidden) return; frames++; slow += dt; if (frames < 30) return;
    if (slow / frames > .0215 && level > .5) { level = Math.max(.5, level - (slow / frames > .032 ? .25 : .13)); P.quality(level); } frames = slow = 0;      // below about 46 frames a second
  }
  function paint() {
    now.calm = calm.matches; now.t = clock;
    if (now.calm) for (var n in S.cues) if (clock >= S.cues[n][0]) now.t = Math.max(now.t, S.cues[n][1]);
    P.draw(); mark(); point();
    var f = Math.min(1, clock / S.length); segs.forEach(function (b, n) { b.style.setProperty('--f', n < i ? 1 : n > i ? 0 : f.toFixed(3)); });
    follow();
    var x = P.note ? P.note(S.id, clock) || '' : ''; if (note.textContent !== x) note.textContent = x;
  }

  // ---- captions: one or two sentences at a time, and the words light up as they are said
  var spans = [], lines = [], shown = -1, plain = function (w) { return w.toLowerCase().replace(/’/g, "'").replace(/[^a-z']/g, ''); };
  function caption(text) {
    cap.textContent = ''; spans = []; lines = []; shown = -1; live.textContent = text;
    var W = S.words || [], at = 0, parts = text.split(/\s+/), far = 0, out = parts.map(function (w, n) {
      if (/\d/.test(w)) far += 14;      // a figure in digits is spoken in many words ("$1,234.50"), so look further for the word after it
      var p = plain(w), end = Math.min(W.length, at + 6 + far), hit = -1; if (!p) return null;
      for (var q = at; q < end; q++) if (W[q][0] === p) {
        var x = far ? plain(parts[n + 1] || '') : ''; if (!x || (W[q + 1] && W[q + 1][0] === x)) { hit = q; break; }      // after a figure, the word after it must fit too: "and" can be part of the figure
        if (hit < 0 && q < at + 6) hit = q;
      }
      if (hit < 0) return null; at = hit + 1; far = 0; return W[hit][1];
    });
    out.forEach(function (t, n) { if (t != null) return; var a = n ? out[n - 1] : 0, b = n + 1; while (b < out.length && out[b] == null) b++; var z = b < out.length ? out[b] : S.voice + before(S.holds.length); out[n] = a + (z - a) / (b - n + 1); });
    // Break after a sentence, or after a comma in a long one, so a caption stays near 100 letters.
    var cuts = [], from = 0, size = 0; parts.forEach(function (w, n) {
      size += w.length + 1; if (n === parts.length - 1) { cuts.push([from, n]); return; }
      if (!/[.,!?]$/.test(w)) return; var m = n + 1, ahead = 0; while (m < parts.length) { ahead += parts[m].length + 1; if (/[.,!?]$/.test(parts[m])) break; m++; }
      if (size > 24 && size + ahead > (/[.!?]$/.test(w) ? 70 : 104)) { cuts.push([from, n]); from = n + 1; size = 0; }
    });
    cuts.forEach(function (c) { var line = el('span', 'gt-line'); line.hidden = true; for (var n = c[0]; n <= c[1]; n++) { var x = el('i', '', parts[n]); line.append(x, ' '); spans.push([x, out[n]]); } cap.append(line); lines.push([line, out[c[0]]]); });
  }
  function follow() {
    var n = 0; while (n + 1 < lines.length && clock >= lines[n + 1][1] - .12) n++;
    if (n !== shown) { shown = n; lines.forEach(function (l, q) { l[0].hidden = q !== n; }); }
    for (var q = 0; q < spans.length; q++) { var c = clock >= spans[q][1] - .05 ? 's' : ''; if (spans[q][0].className !== c) spans[q][0].className = c; }
  }

  // ---- labels: a word or two that pops up when the voice names a part, and points to it. Never over the part itself.
  //      Drawn like the name bubbles in our page openings (names2.js): cream paper, ink outline, bold teal, a pop that starts at the tip.
  var pins = [];
  function bubble(w, h, tx, ty) {          // a rounded box from 0,0 to w,h whose tail ends at tx,ty
    var i = .75, R = Math.min(10, h / 2 - 1), X = w - i, Y = h - i, t = 5, dx = Math.max(-tx, tx - w), dy = Math.max(-ty, ty - h), side = dy >= dx * .55 ? (ty < 0 ? 'top' : 'bottom') : (tx < 0 ? 'left' : 'right');
    function on(v, max) { return Math.max(R + t + 1, Math.min(max - R - t - 1, v)); } var bx = w > 2 * (R + t + 1) ? on(w / 2 + (tx - w / 2) * .45, w) : w / 2, by = h / 2; t = side === 'left' || side === 'right' ? Math.min(t, h / 2 - R) : t; if (t < 3) { t = 3.5; }
    var T = tx.toFixed(1) + ',' + ty.toFixed(1);
    return 'M' + (i + R) + ',' + i + (side === 'top' ? 'H' + (bx - t) + 'L' + T + 'L' + (bx + t) + ',' + i : '') + 'H' + (X - R) + 'A' + R + ',' + R + ' 0 0 1 ' + X + ',' + (i + R) + (side === 'right' ? 'V' + (by - t) + 'L' + T + 'L' + X + ',' + (by + t) : '') + 'V' + (Y - R) + 'A' + R + ',' + R + ' 0 0 1 ' + (X - R) + ',' + Y
      + (side === 'bottom' ? 'H' + (bx + t) + 'L' + T + 'L' + (bx - t) + ',' + Y : '') + 'H' + (i + R) + 'A' + R + ',' + R + ' 0 0 1 ' + i + ',' + (Y - R) + (side === 'left' ? 'V' + (by + t) + 'L' + T + 'L' + i + ',' + (by - t) : '') + 'V' + (i + R) + 'A' + R + ',' + R + ' 0 0 1 ' + (i + R) + ',' + i + 'Z';
  }
  function pin() {
    pins.forEach(function (p) { p.box.remove(); }); pins = []; if (!P.point) return;
    var most = 3;
    pins = (S.labels || []).map(function (l) {
      var c = S.cues[l.from], z = S.cues[l.to || l.from], box = el('div', 'gt-tag'), art = D.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = D.createElementNS('http://www.w3.org/2000/svg', 'path'), dot = D.createElementNS('http://www.w3.org/2000/svg', 'circle'); dot.setAttribute('r', 3); art.append(path, dot); box.append(art, el('b', '', l.text)); tags.append(box);
      return { side: l.side === 'left' ? -1 : l.side === 'right' ? 1 : 0, part: l.part, text: l.text, a: c[0] - .05, z: l.stay == null ? Math.max(z[1] + .9, c[0] + 1.8) : z[1] + l.stay, box: box, w: box.offsetWidth, h: box.offsetHeight, path: path, dot: dot, way: -1, x: null };
    }).sort(function (a, b) { return a.a - b.a; });
    pins.forEach(function (p, n) { pins.slice(n + 1).forEach(function (q) { if (q.part === p.part) p.z = Math.min(p.z, Math.max(q.a, p.a + 1)); }); });      // two names for the same spot: the first goes when the second comes
    pins.forEach(function (p, n) { var after = pins.filter(function (q, m) { return m > n && q.a < p.z; }); if (after.length >= most) p.z = Math.min(p.z, after[most - 1].a); });      // too many at once: the oldest goes
  }
  var WAYS = [-25, 205, 0, 180, 25, 155, -55, 235, 55, 125, -90, 90].map(function (d) { return [Math.cos(d * Math.PI / 180), Math.sin(d * Math.PI / 180)]; });
  function gap(b, x, y) { return Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.y - y, 0, y - b.y - b.h)); }
  function meet(b, c, m) { return b.x < c.x + c.w + m && c.x < b.x + b.w + m && b.y < c.y + c.h + m && c.y < b.y + b.h + m; }
  function crosses(ax, ay, b, c) { for (var k = 1; k < 10; k++) { var x = ax + (b.x + b.w / 2 - ax) * k / 10, y = ay + (b.y + b.h / 2 - ay) * k / 10; if (gap(b, x, y) > 0 && gap(c, x, y) < 3) return true; } return false; }
  function point() {
    if (!pins.length) return; var W = tags.clientWidth, H = tags.clientHeight, small = W < 700, t = now.calm ? now.t : clock, on = [], done = [];
    pins.forEach(function (p) { p.at = t >= p.a && t < p.z ? P.point(p.part) : null; if (p.at && (p.at.x < 4 || p.at.y < 4 || p.at.x > W - 4 || p.at.y > H - 4)) p.at = null; if (p.at) { p.r = Math.min(p.at.r || 0, Math.min(W, H) * .2); on.push(p); } else { p.way = -1; p.x = null; } });
    on.forEach(function (p) {
      var best = null, A = p.at;
      for (var far = 0; far < 3; far++) WAYS.forEach(function (d, n) {
        var reach = p.r + (small ? 20 : 38) + far * (small ? 34 : 60), b = { w: p.w, h: p.h, x: A.x + d[0] * (reach + p.w / 2) - p.w / 2, y: A.y + d[1] * (reach + p.h / 2) - p.h / 2 }, x = Math.max(8, Math.min(W - p.w - 8, b.x)), y = Math.max(8, Math.min(H - p.h - 8, b.y));
        var bad = (Math.abs(x - b.x) + Math.abs(y - b.y)) * .6 + n * 2 + far * 30; b.x = x; b.y = y;
        if (gap(b, A.x, A.y) < p.r + 8) bad += 2000; on.forEach(function (q) { if (q !== p && gap(b, q.at.x, q.at.y) < Math.min(q.r, 26) + 8) bad += 1000; });
        done.forEach(function (q) { if (meet(b, q.to, 6)) bad += 1000; if (crosses(A.x, A.y, b, q.to) || crosses(q.at.x, q.at.y, q.to, b)) bad += 400; });
        if (p.side && d[0] * p.side < .1) bad += 90;
        if (p.way === far * 100 + n) bad -= 70;
        if (!best || bad < best.bad) best = { bad: bad, b: b, way: far * 100 + n };
      });
      p.to = best.b; p.way = best.way; p.off = best.bad >= 1000; if (!p.off) done.push(p);
    });
    pins.forEach(function (p) {
      var show = p.at && !p.off, u = !show ? 0 : now.calm ? 1 : Math.max(0, Math.min(1, (t - p.a) / .34)), z = now.calm ? 1 : Math.max(0, Math.min(1, (p.z - t) / .16)), k = Math.min(u, z); p.k = k; p.box.style.opacity = Math.min(1, u * 2.6, z).toFixed(2); if (!k) return;
      var e = p.x == null || paused || now.calm ? 1 : .16; if (e === 1) { p.x = p.to.x - p.at.x; p.y = p.to.y - p.at.y; } else { p.x += (p.to.x - p.at.x - p.x) * e; p.y += (p.to.y - p.at.y - p.y) * e; }
      var x = p.at.x + p.x, y = p.at.y + p.y, tx = -p.x, ty = -p.y, v = u - 1, pop = Math.min(1 + 2.4 * v * v * v + 1.4 * v * v, .3 + .7 * z + (z === 1 ? 1 : 0)); p.now = { x: x, y: y, w: p.w, h: p.h };
      p.path.setAttribute('d', bubble(p.w, p.h, tx, ty)); p.dot.setAttribute('cx', tx.toFixed(1)); p.dot.setAttribute('cy', ty.toFixed(1)); p.box.style.transformOrigin = tx.toFixed(1) + 'px ' + ty.toFixed(1) + 'px';
      p.box.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + Math.max(.05, pop).toFixed(3) + ')';
    });
  }

  var marks = [];
  function mark() { marks.forEach(function (c, n) { var v = String(!!c.on(now.t, now.tapped)), b = pick.children[n]; if (b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v); }); }
  function choices() {
    pick.textContent = ''; var list = P.picks ? P.picks(i) : null; pick.hidden = !list;
    marks = list || []; marks.forEach(function (c) { var b = el('button', '', c.label); b.type = 'button'; for (var a in c.attr || {}) b.setAttribute(a, c.attr[a]); 
      b.addEventListener('click', function () { c.run(); now.tapped = true; tapWait = performance.now() + 5000; mark(); dirty = true; }); pick.append(b); });
  }
  function room() { host.style.setProperty('--gt-strip', card.offsetHeight + 'px'); now.pad = { top: 10, bottom: 10, side: host.clientWidth > 700 ? 20 : 6 }; if (now.on && S && wide !== host.clientWidth) { wide = host.clientWidth; pin(); } dirty = true; }
  var wide = 0;

  // ---- moving through the tour
  function load(n, t) {
    i = n; var b = P.begin(n), T = P.timing[b.id]; if (!T) throw new Error('No timing for ' + b.id);
    S = Object.assign({ id: b.id, holds: [], tail: 1, cues: {}, words: [] }, T); now.id = b.id; now.tapped = false; tapWait = 0; quiet = 0; frames = slow = 0;
    title.textContent = b.title; title.append(el('span', '', (n + 1) + ' of ' + P.count), note); caption(b.text); choices(); pin();
    bBack.disabled = n === 0; segs.forEach(function (x, q) { q === n ? x.setAttribute('aria-current', 'step') : x.removeAttribute('aria-current'); });
    clock = t || 0; var a = stateAt(clock); holdNo = a.n; holdLeft = a.hold; phase = a.end ? 'tail' : a.hold ? 'hold' : 'voice';
    if (voice.dataset.clip !== b.clip) { voice.dataset.clip = b.clip; voice.src = b.clip; silent = false; }
    try { voice.currentTime = a.v; } catch (e) {}
    if (saved) scrollTo({ left: saved.x, top: saved.y, behavior: 'instant' });
    room();
  }
  function start(n) { load(n, 0); if (!paused) speak(true); wake(); }
  function wake() { if (!raf && now.on) { last = performance.now(); raf = requestAnimationFrame(tick); } dirty = true; }
  function go(n) { if (n < 0 || n >= P.count || closing) return; pause(false, true); start(n); }
  function next() { if (closing) return; if (i + 1 < P.count) go(i + 1); else close(true); }
  function pause(on, quiet) {
    paused = on; bPlay.textContent = on ? '▶' : '❚❚'; var l = on ? 'Play the tour' : 'Pause the tour'; bPlay.setAttribute('aria-label', l); bPlay.title = l;
    if (quiet) return; if (on) voice.pause(); else { if (phase === 'voice') speak(true); letGo = letGo || (now.off.az || now.off.el || now.off.zoom !== 1 ? performance.now() + 300 : 0); } wake();
  }
  voice.addEventListener('error', function () { if (now.on) silent = true; });

  // ---- open and close
  var quieted = [];
  function others(on) {
    if (!on) { quieted.forEach(function (e) { e.inert = false; }); quieted = []; return; }
    for (var e = host; e && e !== D.body; e = e.parentElement) [].forEach.call(e.parentElement.children, function (x) { if (x !== e && !/^(SCRIPT|STYLE|LINK)$/.test(x.tagName) && !x.inert) { x.inert = true; quieted.push(x); } });
  }
  function cut(r) { return 'inset(' + [r.top, innerWidth - r.right, innerHeight - r.bottom, r.left].map(function (v) { return Math.max(0, v).toFixed(1) + 'px'; }).join(' ') + ' round 8px)'; }
  function open(n) {
    if (closing) finishClose(); if (now.on) return go(n || 0);
    saved = { x: scrollX, y: scrollY, focus: D.activeElement, rect: host.getBoundingClientRect(), keep: P.remember ? P.remember() : null };
    now.on = true; now.off = { az: 0, el: 0, zoom: 1 }; letGo = 0; level = 1; paused = false; pause(false, true);
    for (var e = host.parentElement; e && e !== D.body; e = e.parentElement) if (getComputedStyle(e).zIndex !== 'auto') { e.classList.add('gt-lift'); saved.lift = saved.lift || []; saved.lift.push(e); }
    root.classList.add('gt-on'); host.classList.add('gt-host'); ui.hidden = false; others(true);
    try { if ('scrollRestoration' in history) { saved.sr = history.scrollRestoration; history.scrollRestoration = 'manual'; } history.pushState({ gt: 1 }, ''); pushed = true; } catch (x) { pushed = false; }
    if (!calm.matches) { host.style.clipPath = cut(saved.rect); void host.offsetWidth; host.classList.add('gt-move'); host.style.clipPath = 'inset(0px 0px 0px 0px round 0px)'; }
    try { start(n || 0); } catch (x) { console.error(x); close(); return; }
    scrollTo({ left: saved.x, top: saved.y, behavior: 'instant' });
    ui.classList.add('on'); bPlay.focus({ preventScroll: true });
  }
  function close(ended) {
    if (!now.on || closing) return; voice.pause(); noWheel = performance.now() + 900; ui.classList.remove('on');
    if (D.fullscreenElement) D.exitFullscreen().catch(function () {});
    closing = -1; saved.ended = ended === true;      // -1: finishClose() clears this as a timer, and any number from 1 up could be one of the page's own
    if (saved.ended || calm.matches || D.fullscreenElement) return finishClose();
    host.classList.remove('gt-host', 'gt-move'); host.style.clipPath = ''; var r = host.getBoundingClientRect(); host.classList.add('gt-host'); host.style.clipPath = 'inset(0px)'; void host.offsetWidth;
    host.classList.add('gt-move'); host.style.clipPath = cut(r); closing = setTimeout(finishClose, 520);
  }
  function finishClose() {
    clearTimeout(closing); closing = 0; if (!now.on) return; now.on = false; cancelAnimationFrame(raf); raf = 0; i = -1;
    host.classList.remove('gt-host', 'gt-move'); host.style.clipPath = ''; root.classList.remove('gt-on'); (saved.lift || []).forEach(function (e) { e.classList.remove('gt-lift'); });
    ui.hidden = true; others(false); drag.clear();
    if (P.quality) P.quality(0);
    if (!saved.ended) scrollTo({ left: saved.x, top: saved.y, behavior: 'instant' });
    var s = saved; if (pushed) { pushed = false; if (history.state && history.state.gt) history.back(); }
    if (s.sr) setTimeout(function () { history.scrollRestoration = s.sr; }, 600);
    if (s.ended) P.done(); else { P.left(s.keep); scrollTo({ left: s.x, top: s.y, behavior: 'instant' }); if (s.focus && s.focus.focus) s.focus.focus({ preventScroll: true }); }
  }
  addEventListener('popstate', function () { if (now.on) { pushed = false; close(); } });
  D.addEventListener('visibilitychange', function () { if (D.hidden && now.on && !paused) pause(true); });
  addEventListener('keydown', function (e) {
    if (!now.on) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); go(i - 1); }
    else if ((e.key === ' ' || e.key === 'k') && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); pause(!paused); }
    else if (e.key === 'Tab') { var f = [].filter.call(ui.querySelectorAll('button'), function (b) { return !b.disabled && b.offsetParent; }), a = f.indexOf(D.activeElement); if (a < 0 || (e.shiftKey ? a === 0 : a === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } }
  }, true);

  // ---- hands on the model: drag to look around (it eases back), a tap pauses, a scroll or an up or down swipe goes back to the page
  var drag = new Map(), from = null;
  function onModel(e) { return now.on && !e.target.closest('.gt button,.gt-card'); }
  function spread() { var p = Array.from(drag.values()); return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); }
  host.addEventListener('pointerdown', function (e) { if (!now.on) return; e.stopPropagation(); if (!onModel(e) || e.button) return; try { host.setPointerCapture(e.pointerId); } catch (x) {} drag.set(e.pointerId, { x: e.clientX, y: e.clientY }); from = drag.size === 1 ? { x: e.clientX, y: e.clientY, t: e.timeStamp, touch: e.pointerType === 'touch', many: false } : Object.assign(from || {}, { many: true }); letGo = 0; }, true);
  host.addEventListener('pointermove', function (e) {
    if (!now.on) return; e.stopPropagation(); var p = drag.get(e.pointerId); if (!p) return; var o = now.off, d = drag.size === 2 ? spread() : 0, dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (drag.size === 2) { if (d > 0) o.zoom = Math.max(.7, Math.min(2.4, o.zoom * spread() / d)); }
    else { if (Math.abs(e.clientX - from.x) + Math.abs(e.clientY - from.y) < 7) return; from.moved = true; o.az = Math.max(-1.1, Math.min(1.1, o.az + dx * .006)); if (!from.touch) o.el = Math.max(-.5, Math.min(.9, o.el + dy * .005)); }
    dirty = true;
  }, true);
  function up(e) {
    if (!now.on) return; e.stopPropagation(); if (!drag.delete(e.pointerId) || drag.size) return; var dx = e.clientX - from.x, dy = e.clientY - from.y; letGo = performance.now() + 2200; dirty = true;
    if (e.type !== 'pointerup' || from.many) return;
    if (!from.moved) { if (e.timeStamp - from.t < 450) pause(!paused); } else if (from.touch && Math.abs(dy) > 80 && Math.abs(dy) > 1.7 * Math.abs(dx)) close();
  }
  host.addEventListener('pointerup', up, true); host.addEventListener('pointercancel', up, true); host.addEventListener('lostpointercapture', function (e) { if (now.on) { e.stopPropagation(); drag.delete(e.pointerId); } }, true);
  host.addEventListener('touchmove', function (e) { if (now.on) e.preventDefault(); }, { passive: false });
  addEventListener('wheel', function (e) {
    if (now.on) {
      e.preventDefault(); e.stopPropagation(); if (closing) return;
      if (e.ctrlKey || e.metaKey) { now.off.zoom = Math.max(.7, Math.min(2.4, now.off.zoom * Math.exp(-e.deltaY * .004))); letGo = performance.now() + 2200; dirty = true; return; }
      if (e.timeStamp - wheelAt > 700) wheelSum = 0; wheelAt = e.timeStamp; wheelSum += Math.abs(e.deltaMode ? e.deltaY * 30 : e.deltaY); if (wheelSum > 120) { wheelSum = 0; close(); }
    } else if (performance.now() < noWheel) { e.preventDefault(); noWheel = Math.min(noWheel + 60, performance.now() + 250); }      // the rest of that same scroll must not move the page
  }, { passive: false, capture: true });
  new ResizeObserver(function () { if (now.on) { room(); wake(); } }).observe(host); new ResizeObserver(function () { if (now.on) room(); }).observe(card);

  return { open: open, close: close, go: go, next: next, pause: pause, get at() { return { on: now.on, stop: i, id: now.id, t: clock, paused: paused, silent: silent, phase: phase, voice: voice.currentTime }; },
    get labels() { return pins.filter(function (p) { return clock >= p.a && clock < p.z; }).map(function (p) { return { text: p.text, part: p.part, seen: !!p.at, shown: p.k > .5, from: p.a, to: p.z, at: p.at, box: p.now, stage: [tags.clientWidth, tags.clientHeight] }; }); }, get allLabels() { return pins.map(function (p) { return { text: p.text, from: p.a, to: p.z }; }); },
    still: function (id, t, bare) { var n = P.find(id); if (!now.on) open(n); pause(true); load(n, t); voice.pause(); ui.style.visibility = bare ? 'hidden' : ''; paint(); } };
};

;
/* Joins the guided tour to a service page. The button shows once the 3D is ready; without 3D the page stays as it is.
   window.DR_TOUR_PAGE = { stops:[…], text:{id:'…'}, audio:'audio/', clips:true, note(id,t), picks(id) } */
(function () {
  'use strict';
  var C = window.DR_TOUR_PAGE, page = document.querySelector('.dr3d'), button = page.querySelector('[data-tour]'), after = page.querySelector('[data-tour-end]'), tour;
  function ready() {
    if (tour || !window.DRTourRoom) return;
    tour = window.DRTour = DuetRightTour({
      host: page.querySelector('.sheet'), timing: window.DR_TOUR_TIMING, count: C.stops.length,
      begin: function (i) { var id = C.stops[i]; return { id: id, clip: C.silent ? '' : C.audio + id + '.mp3', title: window.DR_TOUR_TIMING[id].title, text: C.text[id] }; },
      draw: function () { DRTourRoom.frame(); }, quality: function (n) { DRTourRoom.quality(n); },
      remember: function () { return {}; }, left: function () { DRTourRoom.exit(); },
      done: function () { DRTourRoom.exit(); after.hidden = false; button.hidden = true; after.scrollIntoView({ block: 'center', behavior: 'instant' }); after.querySelector('a').focus({ preventScroll: true }); },
      point: function (name) { return DRTourRoom.point(name); }, find: function (id) { return C.stops.indexOf(id); },
      picks: C.picks ? function (i) { return C.picks(C.stops[i]); } : null,
      note: C.note || function () { return ''; }
    });
    button.disabled = false; button.removeAttribute('aria-disabled');
    button.onclick = function () { tour.open(0); };
    after.querySelector('button').onclick = function () { after.hidden = true; button.hidden = false; tour.open(0); };
  }
  addEventListener('dr-tour-room', ready); ready();
  // a page that shows its still pictures has no tour, so the empty place for the button goes too
  function none() { if (!tour) button.parentNode.classList.add('none'); }
  addEventListener('dr-tour-room', function () { button.parentNode.classList.remove('none'); });
  try { if (!document.createElement('canvas').getContext('webgl2')) none(); } catch (e) { none(); }
})();
