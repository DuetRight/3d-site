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
window.DR_TOUR_TIMING={"sb-1":{"title":"Five by seven","voice":6.73,"holds":[],"tail":1,"length":7.73,"cues":{"five":[0.34,2.41],"scale":[2.63,3.48],"small":[3.89,5.09],"layout":[5.34,6.73]},"labels":[{"text":"5 feet","part":"five","from":"five","to":"five"},{"text":"7 feet","part":"seven","from":"five","to":"scale"},{"text":"1 foot squares","part":"grid","from":"scale","to":"small"}],"words":[["this",0.34,0.55],["is",0.55,0.7],["a",0.7,0.77],["five",0.77,1.18],["by",1.18,1.34],["seven",1.34,1.75],["bathroom",1.75,2.41],["drawn",2.63,2.88],["to",2.88,2.99],["scale",2.99,3.48],["in",3.89,4.01],["a",4.01,4.04],["room",4.04,4.4],["this",4.4,4.63],["small",4.63,5.09],["layout",5.34,5.78],["comes",5.78,6.08],["first",6.08,6.73]],"quiet":0.34},"sb-2":{"title":"The door swings in","voice":5.62,"holds":[],"tail":1,"length":6.62,"cues":{"door":[0.51,1.46],"in":[1.81,2.59],"toilet":[2.81,4.08],"all":[4.08,5.62]},"labels":[{"text":"Door","part":"door","from":"door","to":"door"},{"text":"It hits the toilet","part":"hit","from":"toilet","to":"all"}],"words":[["start",0.51,0.81],["with",0.81,0.93],["the",0.93,1.03],["door",1.03,1.46],["swinging",1.81,2.3],["in",2.3,2.59],["it",2.81,2.92],["runs",2.92,3.25],["into",3.25,3.47],["the",3.47,3.59],["toilet",3.59,4.08],["before",4.08,4.44],["it",4.44,4.5],["can",4.5,4.64],["open",4.64,4.88],["all",4.88,5.02],["the",5.02,5.08],["way",5.08,5.62]],"quiet":0.34},"sb-3":{"title":"The door swings out","voice":4.79,"holds":[],"tail":1,"length":5.79,"cues":{"out":[0.51,1.34],"clear":[1.51,2.64],"hall":[2.99,4.79]},"labels":[{"text":"Toilet is clear","part":"toilet","from":"clear","to":"clear"},{"text":"Landing in the hall","part":"hall","from":"hall","to":"hall"}],"words":[["swing",0.51,0.81],["it",0.81,0.91],["out",0.91,1.34],["and",1.51,1.62],["the",1.62,1.69],["toilet",1.69,2.08],["is",2.08,2.21],["clear",2.21,2.64],["now",2.99,3.2],["we",3.2,3.32],["check",3.32,3.57],["the",3.57,3.64],["landing",3.64,4.07],["in",4.07,4.17],["the",4.17,4.23],["hall",4.23,4.79]],"quiet":0.34},"sb-4":{"title":"A pocket door","voice":6.43,"holds":[],"tail":1,"length":7.43,"cues":{"slide":[0.52,2.1],"pocket":[2.43,4.09],"pipes":[4.09,5.53],"path":[5.53,6.26]},"labels":[{"text":"Pocket door","part":"leaf","from":"slide","to":"slide"},{"text":"Pipes","part":"pipe","from":"pipes","to":"path"},{"text":"Wires","part":"wire","from":"pipes","to":"path"}],"words":[["or",0.52,0.96],["slide",0.96,1.3],["it",1.3,1.4],["into",1.4,1.62],["the",1.62,1.7],["wall",1.7,2.1],["before",2.43,2.76],["we",2.76,2.9],["suggest",2.9,3.3],["a",3.3,3.35],["pocket",3.35,4.09],["we",4.09,4.2],["look",4.2,4.37],["for",4.37,4.54],["pipes",4.54,4.96],["and",4.96,5.09],["wires",5.09,5.53],["in",5.53,5.61],["its",5.61,5.77],["path",5.77,6.26]],"quiet":0.34},"sb-5":{"title":"Tub or walk in","voice":6.41,"holds":[],"tail":1,"length":7.41,"cues":{"tub":[0.57,1.81],"trade":[2.1,3.86],"opens":[3.86,5.04],"walls":[5.04,6.41]},"labels":[{"text":"Tub","part":"tub","from":"tub","to":"tub"},{"text":"Walk in shower","part":"walk","from":"trade","to":"trade"},{"text":"Open floor","part":"open","from":"opens","to":"walls"}],"words":[["next",0.57,1.07],["the",1.26,1.36],["tub",1.36,1.81],["trade",2.1,2.36],["it",2.36,2.47],["for",2.47,2.68],["a",2.68,2.71],["walk",2.71,3.03],["in",3.03,3.15],["shower",3.15,3.86],["and",3.86,3.95],["the",3.95,4.01],["floor",4.01,4.42],["opens",4.42,4.84],["up",4.84,5.04],["without",5.04,5.45],["moving",5.45,5.74],["a",5.74,5.77],["wall",5.77,6.41]],"quiet":0.34},"sb-6":{"title":"Try your own","voice":6.86,"holds":[],"tail":2,"length":8.86,"cues":{"open":[0.53,1.34],"change":[1.59,2.58],"turn":[2.71,3.88],"see":[4.18,6.67]},"words":[["open",0.53,0.8],["the",0.8,0.88],["door",0.88,1.34],["change",1.59,1.92],["the",1.92,2],["shower",2,2.58],["and",2.71,2.87],["turn",2.87,3.12],["the",3.12,3.2],["room",3.2,3.4],["around",3.4,3.88],["see",4.18,4.39],["which",4.39,4.61],["one",4.61,4.83],["you'd",4.83,5.11],["want",5.11,5.33],["to",5.33,5.39],["walk",5.39,5.68],["into",5.68,6.02],["every",6.02,6.2],["morning",6.2,6.67]],"quiet":0.34}};window.DR_TOUR_PAGE={"stops":["sb-1","sb-2","sb-3","sb-4","sb-5","sb-6"],"text":{"sb-1":"This is a five by seven bathroom, drawn to scale. In a room this small, layout comes first.","sb-2":"Start with the door. Swinging in, it runs into the toilet before it can open all the way.","sb-3":"Swing it out, and the toilet is clear. Now we check the landing in the hall.","sb-4":"Or slide it into the wall. Before we suggest a pocket, we look for pipes and wires in its path.","sb-5":"Next, the tub. Trade it for a walk in shower, and the floor opens up without moving a wall.","sb-6":"Open the door, change the shower, and turn the room around. See which one you'd want to walk into every morning."},"audio":"https://duetright.github.io/3d-site/r/20261222-92/audio/"};
;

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
