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
window.DR_TOUR_TIMING={"ts-1":{"title":"Before","voice":9.3,"holds":[],"tail":0.9,"length":10.2,"cues":{"see":[0.34,1.98],"step":[2.27,5.28],"crack":[5.53,7.29],"behind":[7.29,9.3]},"labels":[{"text":"About 14 inches","part":"step","from":"step","to":"step"},{"text":"Cracked caulk","part":"crack","from":"crack","to":"behind"}],"words":[["this",0.34,0.61],["is",0.61,0.75],["the",0.75,0.84],["bathroom",0.84,1.36],["before",1.36,1.98],["to",2.27,2.37],["get",2.37,2.59],["in",2.59,3.08],["you",3.08,3.19],["step",3.19,3.5],["over",3.5,3.83],["about",3.83,4.12],["fourteen",4.12,4.71],["inches",4.71,5.28],["and",5.53,5.66],["when",5.66,5.79],["the",5.79,5.94],["old",5.94,6.21],["caulk",6.21,6.59],["cracks",6.59,7.29],["water",7.29,7.76],["can",7.76,7.96],["get",7.96,8.12],["behind",8.12,8.54],["the",8.54,8.61],["tile",8.61,9.3]],"quiet":0.34},"ts-2":{"title":"Taking it out","voice":8.09,"holds":[],"tail":0.9,"length":8.99,"cues":{"curtain":[0.34,2.37],"oldtile":[2.71,3.94],"tub":[4.61,5.87],"wood":[6.51,7.91]},"labels":[{"text":"Old tile","part":"oldtile","from":"oldtile","to":"oldtile"},{"text":"Old tub","part":"tub","from":"tub","to":"tub"},{"text":"Framing","part":"frame","from":"wood","to":"wood"}],"words":[["first",0.34,0.98],["the",0.98,1.13],["curtain",1.13,1.58],["comes",1.58,1.9],["down",1.9,2.37],["then",2.71,3.03],["the",3.03,3.17],["old",3.17,3.45],["tile",3.45,3.94],["and",4.61,4.74],["the",4.74,4.84],["tub",4.84,5.22],["goes",5.22,5.49],["out",5.49,5.87],["now",6.51,6.81],["we",6.81,6.99],["can",6.99,7.15],["see",7.15,7.35],["the",7.35,7.44],["wood",7.44,7.91]],"quiet":0.34},"ts-3":{"title":"The wood","voice":9.86,"holds":[],"tail":0.9,"length":10.76,"cues":{"studs":[0.34,1.74],"joist":[2.14,5.29],"block":[5.6,9.86]},"labels":[{"text":"Stud","part":"stud","from":"studs","to":"studs"},{"text":"New joist","part":"joist","from":"joist","to":"joist"},{"text":"Blocking","part":"block","from":"block","to":"block"}],"words":[["we",0.34,0.52],["check",0.52,0.93],["every",0.93,1.27],["stud",1.27,1.74],["if",2.14,2.29],["a",2.29,2.34],["joist",2.34,2.73],["is",2.73,2.82],["soft",2.82,3.43],["we",3.57,3.73],["bolt",3.73,4.05],["a",4.05,4.1],["new",4.1,4.39],["one",4.39,4.6],["beside",4.6,5.02],["it",5.02,5.29],["then",5.6,5.96],["solid",5.96,6.44],["blocking",6.44,6.86],["goes",6.86,7.15],["in",7.15,7.53],["so",7.53,7.95],["a",7.95,8.01],["grab",8.01,8.31],["bar",8.31,8.6],["has",8.6,8.79],["something",8.79,9.15],["to",9.15,9.25],["hold",9.25,9.86]],"quiet":0.34},"ts-4":{"title":"Inside the wall","voice":13.46,"holds":[],"tail":0.9,"length":14.36,"cues":{"open":[0.34,2.88],"valve":[3.17,7.16],"head":[7.52,9.35],"hand":[9.7,11.32],"drain":[11.63,13.23]},"labels":[{"text":"Hot and cold","part":"pipes","from":"open","to":"open"},{"text":"Valve","part":"valve","from":"valve","to":"valve"},{"text":"Line to the head","part":"headline","from":"head","to":"head"},{"text":"Line to the hand shower","part":"handline","from":"hand","to":"hand"},{"text":"Drain","part":"drain","from":"drain","to":"drain"}],"words":[["with",0.34,0.52],["the",0.52,0.59],["wall",0.59,0.98],["open",0.98,1.55],["you",1.69,1.79],["can",1.79,1.93],["see",1.93,2.15],["the",2.15,2.24],["pipes",2.24,2.88],["the",3.17,3.28],["valve",3.28,3.64],["sits",3.64,3.96],["by",3.96,4.15],["the",4.15,4.24],["way",4.24,4.62],["in",4.62,4.89],["so",4.89,5.24],["you",5.24,5.39],["can",5.39,5.56],["turn",5.56,5.79],["it",5.79,5.92],["on",5.92,6.23],["and",6.23,6.39],["stay",6.39,6.67],["dry",6.67,7.16],["one",7.52,7.78],["line",7.78,8.1],["runs",8.1,8.42],["to",8.42,8.54],["the",8.54,8.61],["shower",8.61,9.0],["head",9.0,9.35],["one",9.7,10.04],["runs",10.04,10.37],["to",10.37,10.48],["the",10.48,10.56],["hand",10.56,10.85],["shower",10.85,11.32],["and",11.63,11.76],["the",11.76,11.85],["drain",11.85,12.34],["sits",12.34,12.68],["in",12.68,12.78],["the",12.78,12.84],["middle",12.84,13.23]],"quiet":0.34},"ts-5":{"title":"Waterproofing","voice":14.42,"holds":[],"tail":0.9,"length":15.32,"cues":{"boards":[0.34,1.83],"orange":[2.17,3.96],"slope":[4.33,6.92],"seal":[7.23,9.74],"test":[10.08,14.18]},"labels":[{"text":"Wall boards","part":"board","from":"boards","to":"boards"},{"text":"Waterproof membrane","part":"mem","from":"orange","to":"orange"},{"text":"Pipe seal","part":"seal","from":"seal","to":"seal"},{"text":"Test plug","part":"plug","from":"test","to":"test"}],"words":[["boards",0.34,0.85],["close",0.85,1.27],["the",1.27,1.35],["wall",1.35,1.83],["then",2.17,2.51],["the",2.51,2.76],["orange",2.76,3.15],["layer",3.15,3.42],["goes",3.42,3.69],["on",3.69,3.96],["the",4.33,4.4],["floor",4.4,4.77],["slopes",4.77,5.19],["to",5.19,5.31],["the",5.31,5.43],["drain",5.43,5.8],["from",5.8,6.12],["every",6.12,6.46],["side",6.46,6.92],["every",7.23,7.55],["corner",7.55,8.04],["and",8.04,8.26],["every",8.26,8.63],["pipe",8.63,9.0],["gets",9.0,9.32],["sealed",9.32,9.74],["then",10.08,10.47],["we",10.56,10.68],["plug",10.68,10.98],["the",10.98,11.09],["drain",11.09,11.53],["and",11.53,11.7],["test",11.7,12.0],["it",12.0,12.1],["with",12.1,12.29],["water",12.29,12.69],["before",12.9,13.42],["any",13.42,13.74],["tile",13.74,14.18]],"quiet":0.34},"ts-6":{"title":"The finish","voice":15.76,"holds":[],"tail":0.9,"length":16.66,"cues":{"now":[0.34,1.76],"tile":[2.14,4.92],"edge":[5.29,7.8],"micro":[8.14,10.47],"glass":[10.89,11.95],"fix":[12.79,15.54]},"labels":[{"text":"Large tile","part":"tile","from":"tile","to":"tile"},{"text":"Schluter edge","part":"edge","from":"edge","to":"edge"},{"text":"Microcement","part":"micro","from":"micro","to":"micro"},{"text":"Fixed glass","part":"glass","from":"glass","to":"glass"},{"text":"Angled head","part":"headfix","from":"fix","to":"fix"},{"text":"Valve","part":"valvefix","from":"fix","to":"fix"}],"words":[["now",0.34,0.65],["the",0.65,0.76],["part",0.76,1.08],["you",1.08,1.21],["see",1.21,1.76],["large",2.14,2.54],["tile",2.54,3.22],["so",3.22,3.4],["there",3.4,3.58],["is",3.58,3.72],["very",3.72,4.15],["little",4.15,4.42],["grout",4.42,4.92],["metal",5.29,5.63],["schluter",5.63,6.09],["edges",6.09,6.54],["where",6.54,6.69],["the",6.69,6.79],["tile",6.79,7.13],["stops",7.13,7.8],["or",8.14,8.3],["microcement",8.3,9.25],["with",9.25,9.42],["no",9.42,9.73],["grout",9.73,10.01],["at",10.01,10.13],["all",10.13,10.47],["fixed",10.89,11.34],["glass",11.34,11.95],["the",12.79,12.87],["head",12.87,13.24],["on",13.24,13.4],["its",13.4,13.56],["own",13.56,13.86],["wall",13.86,14.35],["away",14.51,14.84],["from",14.84,15.06],["the",15.06,15.13],["valve",15.13,15.54]],"quiet":0.34},"ts-7":{"title":"Step in","voice":9.34,"holds":[],"tail":1.6,"length":10.94,"cues":{"before":[0.34,1.69],"after":[2.24,3.32],"water":[4.14,5.12],"none":[6.04,9.23]},"labels":[{"text":"The old step","part":"ghost","from":"before","to":"before"},{"text":"The new step","part":"curb","from":"after","to":"after"}],"words":[["fourteen",0.34,0.81],["inches",0.81,1.14],["before",1.14,1.69],["about",2.24,2.52],["five",2.52,2.97],["now",2.97,3.32],["the",4.14,4.22],["water",4.22,4.49],["goes",4.49,4.79],["on",4.79,5.12],["want",6.04,6.23],["no",6.23,6.38],["step",6.38,6.69],["at",6.69,6.78],["all",6.78,7.1],["ask",7.46,7.7],["us",7.7,7.86],["about",7.86,8.12],["a",8.12,8.2],["curbless",8.2,8.62],["shower",8.62,9.23]],"quiet":0.34}};window.DR_TOUR_PAGE={"stops":["ts-1","ts-2","ts-3","ts-4","ts-5","ts-6","ts-7"],"text":{"ts-1":"This is the bathroom before. To get in, you step over about fourteen inches. And when the old caulk cracks, water can get behind the tile.","ts-2":"First, the curtain comes down. Then the old tile, and the tub goes out. Now we can see the wood.","ts-3":"We check every stud. If a joist is soft, we bolt a new one beside it. Then solid blocking goes in, so a grab bar has something to hold.","ts-4":"With the wall open, you can see the pipes. The valve sits by the way in, so you can turn it on and stay dry. One line runs to the shower head. One runs to the hand shower. And the drain sits in the middle.","ts-5":"Boards close the wall. Then the orange layer goes on. The floor slopes to the drain from every side. Every corner and every pipe gets sealed. Then we plug the drain and test it with water, before any tile.","ts-6":"Now the part you see. Large tile, so there is very little grout. Metal Schluter edges where the tile stops. Or microcement, with no grout at all. Fixed glass. The head on its own wall, away from the valve.","ts-7":"Fourteen inches before. About five now. The water goes on. Want no step at all? Ask us about a curbless shower."},"audio":"https://duetright.github.io/3d-site/r/20261222-29/audio/"};
;
DR_TOUR_PAGE.note=function(id){return id==='ts-4'?'Example route':'Illustration'};
DR_TOUR_PAGE.picks=function(id){if(id!=='ts-7')return null;return [['Tile','tile'],['Microcement','micro']].map(function(p){return {label:p[0],on:function(){var s=window.DRTourRoom&&DRTourRoom.set;return !!s&&s.finish===p[1]},run:function(){DRTourRoom.set.pick(p[1])}}})};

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
