/* Puget Sound at dusk, behind any of our public 3D models. Version 1, December 22, 2026. DuetRight.
   One line on the page, before the model's own scripts:
     <script defer src=".../puget-sound-background-v1.js"></script>
   To turn it off:  data-background="off"  on that line. The page is then exactly as it was before.
   It draws on a canvas of its own BEHIND the model. The files of the models stay as they are:
   - <model-viewer>: it is see-through already. We follow its camera.
   - our watercolor engine: its paper is made see-through while the page loads, and we read the camera it draws with.
   Settings, all optional: data-strength (0 to 1), data-keep-clear (selectors of texts that lie on the picture),
   data-floor ("x z radius y" in metres), data-turn (degrees), data-models and data-copies (selectors), data-horizon (0 to 1). See README.md.
   For our planning tools: data-see-through (selector of the canvas), data-scale (units in one metre), data-evening and data-pause-when (selectors). */
(function () {
  'use strict';
  var tag = document.currentScript, set = (tag && tag.dataset) || {}, query = new URLSearchParams(location.search);
  if (window.DuetRightBackground) return;
  var api = window.DuetRightBackground = { version: 1, on: false, backs: [], problems: [] };
  if (set.background === 'off' || query.get('background') === 'off') return;
  if (!window.WebGL2RenderingContext || !Element.prototype.attachShadow) return;
  api.on = true;

  var num = function (v, d) { v = parseFloat(v); return isFinite(v) ? v : d; };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var small = Math.min(innerWidth, (window.screen && screen.width) || innerWidth) < 700;
  var net = navigator.connection || {}, thrifty = !!net.saveData;
  var OPT = { strength: clamp(num(set.strength, 0.8), 0, 1), clear: set.keepClear || '', floor: (set.floor || '').trim().split(/[\s,]+/).map(Number), turn: num(set.turn, 0), models: set.models || '', copies: set.copies || '', see: set.seeThrough || '', scale: num(set.scale, 1) || 1, evening: set.evening || '', pause: set.pauseWhen || '', horizon: num(set.horizon, 0) };
  var say = function (why) { api.problems.push(why); console.error('[puget-sound] ' + why); };
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var calm = function () { return still.matches || thrifty || document.documentElement.classList.contains('motion-off'); };

  // ---------------------------------------------------------------------------------------------
  // The paintings, in a file of their own next to this one. A phone gets them at half the size
  // ---------------------------------------------------------------------------------------------
  var NAMES = ['sky', 'olympics', 'ridge', 'water', 'far', 'near', 'shore', 'ripples', 'ferry'];
  var base = (tag && tag.src ? tag.src : 'puget-sound-background-v1.js').replace(/[?#].*$/, '').replace(/\.js$/, '');
  function open(data) { var im = new Image(); im.src = data || ''; return im.decode().then(function () { if (!(im.naturalWidth > 0)) throw 0; return im; }); }
  // the sites of our planning tools allow no pictures inside a script file. There the painting is opened by hand
  function unpack(data) {
    return new Promise(function (ok) { var t = atob(data.slice(data.indexOf(',') + 1)), b = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); ok(createImageBitmap(new Blob([b], { type: 'image/webp' }))); })
      .then(function (bit) { var c = document.createElement('canvas'); c.width = bit.width; c.height = bit.height; c.getContext('2d').drawImage(bit, 0, 0); if (bit.close) bit.close(); return c; });
  }
  var pictures = new Promise(function (ok) {
    var late = document.createElement('script');
    window.DuetRightBackgroundPictures = function (files) {
      Promise.all(NAMES.map(function (n) {
        return (OPT.see ? unpack(files[n]) : open(files[n]).catch(function () { return unpack(files[n]); })).catch(function () { say('The painting "' + n + '" did not open. That layer is left out.'); return null; });
      })).then(function (list) { var out = {}; NAMES.forEach(function (n, i) { out[n] = list[i]; }); ok(out); });
    };
    late.async = true; late.src = base + (small || thrifty ? '-pictures-phone.js' : '-pictures.js');
    late.onerror = function () { say('The paintings did not load. The model stands on plain paper.'); };
    document.head.appendChild(late);
  });

  // ---------------------------------------------------------------------------------------------
  // What is painted where. The same numbers as puget-sound-v2/source/rings.js and sound.js
  // ---------------------------------------------------------------------------------------------
  var RINGS = [[4.4, 0.46, 0], [4.8, 0.215, 0], [5.2, 0.085, 0], [5.6, 0, 0.44], [6, 0.06, 0.05], [6.8, 0.21, 0.21], [7.6, 0.33, 0.44]];
  var ISLES = [[295, 328, 0.074], [333, 342, 0.062], [37, 61, 0.066], [72, 80.5, 0.088], [252, 269, 0.07]];
  var FERRY = { at: 32.5, phone: 25.5, size: 0.074, speed: 0.0016 };

  var HEAD = '#version 300 es\nprecision highp float;\nprecision highp int;\n';
  var FULL = HEAD + 'out vec2 vUv;\nvoid main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';
  // the paper of our watercolor engine: the same noise and the same torn edge, so both sheets match
  var NOISE = HEAD + `in vec2 vUv; out vec4 o;
float h21(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 x, float per, float seed) { vec2 i = floor(x), f = fract(x); vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); vec2 s = vec2(seed * 37.0, seed * 17.0);
  float a = h21(mod(i, per) + s), b = h21(mod(i + vec2(1.0, 0.0), per) + s), c = h21(mod(i + vec2(0.0, 1.0), per) + s), d = h21(mod(i + vec2(1.0, 1.0), per) + s); return mix(mix(a, b, u.x), mix(c, d, u.x), u.y); }
float fbm(vec2 uv, float f0, float seed, float gain) { float s = 0.0, a = 1.0, n = 0.0; for (int k = 0; k < 4; k++) { float fr = f0 * exp2(float(k)); s += a * vn(uv * fr, fr, seed + float(k) * 3.0); n += a; a *= gain; } return s / n; }
void main() { vec2 uv = vUv; vec2 warp = vec2(fbm(uv, 3.0, 11.0, 0.5), fbm(uv, 3.0, 23.0, 0.5)) - 0.5;
  float tooth = fbm(uv, 64.0, 1.0, 0.55), clump = fbm(uv + warp * 0.03, 24.0, 5.0, 0.55), cloudA = fbm(uv + warp * 0.12, 4.0, 9.0, 0.36), cloudB = fbm(uv - warp.yx * 0.12, 5.0, 31.0, 0.36);
  o = clamp((vec4(tooth, clump, cloudA, cloudB) - 0.5) * vec4(2.4, 2.2, 2.0, 2.0) + 0.5, 0.0, 1.0); }`;
  var PAPER = `uniform sampler2D uNoise; uniform vec2 uRes; uniform float uDpr; uniform vec4 uDeckle, uDeckleShape; uniform vec4 uClear[6]; uniform float uClearOn;
vec2 deckle(vec2 frag) {
  if (uDeckleShape.w < 0.5) return vec2(1.0, 0.0);
  vec2 q = frag / uDpr, lo = uDeckle.xy, hi = uRes / uDpr - uDeckle.zw, c = (lo + hi) * 0.5, h = (hi - lo) * 0.5;
  float r = min(uDeckleShape.y, min(h.x, h.y)); vec2 dq = abs(q - c) - (h - r);
  float d = r - (length(max(dq, 0.0)) + min(max(dq.x, dq.y), 0.0)), amp = uDeckleShape.x;
  if (d > amp * 1.9 + 16.0) return vec2(1.0, 0.0);
  vec4 nl = textureLod(uNoise, q / 610.0 + vec2(0.21, 0.63), 0.0), nm = textureLod(uNoise, q / 173.0 + vec2(0.55, 0.12), 0.0);
  float e = d + (nl.b - 0.5) * 2.2 * amp + (nm.a - 0.5) * 0.7 * amp + (nm.g - 0.5) * 2.5, a = smoothstep(0.0, uDeckleShape.z, e);
  return vec2(a, a * (1.0 - smoothstep(uDeckleShape.z, uDeckleShape.z + 12.0, e)));
}
float clearOf(vec2 frag) {   // behind texts that lie on the picture it is only a breath of color
  float a = 1.0; if (uClearOn < 0.5) return a; vec2 q = frag / uDpr;
  for (int i = 0; i < 6; i++) { vec4 b = uClear[i]; if (b.z <= b.x) continue; vec2 d = max(b.xy - q, q - b.zw); a = min(a, mix(0.26, 1.0, smoothstep(4.0, uClearOn, length(max(d, 0.0))))); }
  return a;
}
`;
  var PICTURE = HEAD + PAPER + `out vec4 o;
uniform sampler2D tSky, tOlympics, tRidge, tWater, tFar, tNear, tShore, tRipples, tFerry;
uniform vec3 uRing[7]; uniform float uOn[7]; uniform vec3 uIsle[5];
uniform vec4 uView;       // turn (0 to 1), horizon (from the bottom), scale, time in seconds
uniform vec4 uLift;       // how much the shore rises behind the room, how wide, where its middle is, the grass line at rest
uniform vec2 uCalm;       // half the width of the room, and how much lighter and calmer it is behind it
uniform float uWave, uStrength, uGrass, uNight; uniform vec4 uBoat; uniform vec3 uPaper;
uniform mat4 uUnder; uniform vec4 uFloor;   // from the picture back to the ground; the floor of the room: x, z, radius, height
float lift(float x) { return uLift.x * (1.0 - smoothstep(0.0, uLift.y, abs(x - uLift.z))); }
vec4 ringAt(sampler2D t, vec3 r, vec2 p) { float v = (r.y - p.y) / (r.y + r.z); vec4 c = texture(t, vec2(p.x / r.x - uView.x, 1.0 - clamp(v, 0.002, 0.998))); return c * step(0.0, v) * step(v, 1.0); }
vec3 over(vec3 under, vec4 c, float on) { return mix(under, c.rgb + under * (1.0 - c.a), on); }
void main() {
  vec2 q = gl_FragCoord.xy / uRes, p = vec2((q.x - 0.5) * uRes.x / uRes.y, q.y - uView.y) / uView.z;
  float t = uView.w, down = -p.y;
  // above the painting the sky goes on: its last stretch turns back once, then opens into one soft color. Holding on to the top row drew stripes there
  float top = uRing[0].y - 0.002, rise = max(p.y - top, 0.0), back = min(rise, 0.1), wide = smoothstep(0.0, 0.085, rise);
  vec3 sky = ringAt(tSky, uRing[0], vec2(p.x, clamp(p.y > top ? top - back : p.y, 0.001, top))).rgb, haze = vec3(0.0);
  for (int i = 0; i < 16; i++) haze += ringAt(tSky, uRing[0], vec2(p.x + (float(i) - 7.5) * 0.17, top - 0.012 - 0.05 * fract(float(i) * 0.618))).rgb;
  vec4 veil = texture(uNoise, vec2(p.x * 0.22 - uView.x * 0.968, p.y * 0.5));   // uRing[0].x is 4.4, so the clouds turn with the sky
  haze = haze / 16.0 * (1.0 + (veil.b - 0.5) * 0.09 * vec3(1.0, 0.8, 0.55));
  vec3 c = mix(uPaper, mix(sky, haze, wide), uOn[0]);
  c = over(c, ringAt(tOlympics, uRing[1], p), uOn[1]);
  c = over(c, ringAt(tRidge, uRing[2], p), uOn[2]);
  // every painting is read for every pixel, never inside an if: otherwise a light line shows at the horizon
  float wet = smoothstep(-0.0012, 0.0012, down), d = max(down, 0.0), deep = clamp(d / 0.3, 0.0, 1.0);
  vec4 n = texture(uNoise, vec2(p.x * 0.55 - uView.x * 3.0 + t * 0.0045, down * 3.4 + t * 0.0035));
  vec4 m = texture(uNoise, vec2(p.x * 0.3 - uView.x * 2.0 - t * 0.003, down * 7.0 - t * 0.0025) + 0.4);
  vec2 sway = vec2((n.g - 0.5) * 0.034 + (m.b - 0.5) * 0.05, (n.b - 0.5) * 0.008) * (0.12 + deep) * wet;
  vec3 a = ringAt(tWater, uRing[3], vec2(p.x + sway.x, min(p.y + sway.y * step(0.012, d), -0.0015))).rgb;
  float u = p.x / uRing[3].x - uView.x, v = 1.0 - clamp(down / 0.44, 0.0, 0.998);
  vec3 s1 = texture(tRipples, vec2(u * 3.0 + sway.x * 0.4 + t * 0.00042 * (0.4 + deep), v)).rgb;
  vec3 s2 = texture(tRipples, vec2(u * 3.0 + 0.37 - sway.x * 0.3 - t * 0.00031 * (0.4 + deep), v)).rgb;
  float breath = smoothstep(0.34, 0.66, m.a), other = smoothstep(0.36, 0.7, n.a), sun = 0.1 + 0.9 * pow(0.5 + 0.5 * cos((u + 0.012) * 6.28318), 5.0);
  a *= mix(vec3(1.0), vec3(0.56, 0.8, 0.83), s1.r * 0.62 * breath * uWave);
  a = mix(a, vec3(0.985, 0.945, 0.86), s2.g * 0.62 * other * (0.45 + 0.55 * sun) * uWave);
  a = mix(a, vec3(0.945, 0.765, 0.47), max(s1.b * other, s2.b * breath) * 0.6 * sun * uWave);
  c = mix(c, a, wet * uOn[3]);
  // only what lies under the waterline of an island may sway with the water
  float line = 0.5; for (int i = 0; i < 5; i++) { float x = p.x / uRing[5].x - uView.x - uIsle[i].x; x -= floor(x); if (x < uIsle[i].y) line = uIsle[i].z; }
  float f = smoothstep(0.0055, 0.012, d), k = smoothstep(line + 0.004, line + 0.014, d);
  c = over(c, ringAt(tFar, uRing[4], p + vec2(sway.x * 0.5, 0.0) * f), uOn[4]);
  vec2 b = vec2(p.x / uRing[4].x - uView.x - uBoat.x, (p.y + 0.0115) / uBoat.z + 0.18); b.x = (b.x - floor(b.x + 0.5)) * uRing[4].x / uBoat.y + 0.5;
  vec2 bin = step(vec2(0.0), b) * step(b, vec2(1.0));
  c = over(c, texture(tFerry, clamp(b, 0.0, 1.0)) * bin.x * bin.y, uBoat.w);
  c = over(c, ringAt(tNear, uRing[5], p + vec2(sway.x * 0.8, sway.y) * k), uOn[5]);
  float up = lift(p.x);
  c = over(c, ringAt(tShore, uRing[6], p - vec2(0.0, up)), uOn[6]);
  // evening light behind the room, so the room always comes first. It stays off the grass
  float light = uCalm.y * exp(-pow(abs(p.x - uLift.z) / uCalm.x, 4.0)) * smoothstep(-0.17, -0.06, p.y - up * 0.5) * (1.0 - smoothstep(0.16, 0.36, p.y));
  c = mix(c, vec3(0.985, 0.93, 0.85), light);
  // the grass under the room. Its wash lies on the real ground, so it turns with the room
  vec4 far = uUnder * vec4(q * 2.0 - 1.0, 1.0, 1.0), near = uUnder * vec4(q * 2.0 - 1.0, -1.0, 1.0); vec3 eye = near.xyz / near.w, ray = normalize(far.xyz / far.w - eye);
  float side = uFloor.w - eye.y, hit = side / (abs(ray.y) > 1.0e-4 ? ray.y : 1.0e-4), good = step(0.0, hit) * (1.0 - smoothstep(30.0, 60.0, hit));
  vec2 g = (eye + ray * clamp(hit, 0.0, 60.0)).xz;
  float from = distance(g, uFloor.xy) / max(uFloor.z, 0.1); g /= min(1.0, uFloor.z);   // a model that is smaller than life
  vec4 e1 = texture(uNoise, g * vec2(0.07, 0.14)), e2 = texture(uNoise, g * vec2(0.026, 0.052) + vec2(0.43, 0.71) + (e1.b - 0.5) * 0.22), e3 = texture(uNoise, gl_FragCoord.xy / uDpr / 256.0);
  float mot = ((e1.b - 0.5) * 1.15 + (e2.a - 0.5) * 0.95 * smoothstep(0.3, 0.7, e2.b)) * good * mix(0.22, 1.0, smoothstep(0.03, 0.3, abs(ray.y)));
  vec3 grass = pow(vec3(0.632, 0.662, 0.527), vec3(1.0 + mot * 0.42 + (e3.r - 0.5) * 0.11 + (e3.g - 0.5) * 0.06)) * (1.0 + mot * 1.2 * vec3(0.045, 0.004, -0.045));
  grass *= 1.0 - 0.13 * good * uGrass * (1.0 - smoothstep(0.62, 1.12, from + (e1.g - 0.5) * 0.12));
  float cut = (uLift.w + 0.01 + up + ((e2.b - 0.5) + (e1.g - 0.5) * 0.4) * 0.025 - p.y) / 0.018;
  c = mix(c, grass, smoothstep(0.0, 1.0, cut) * 0.97 * uOn[6]);
  c *= mix(vec3(1.0), vec3(0.6, 0.65, 0.82), uNight);   // the evening light of a design
  // quieter and lighter than the room
  c = mix(uPaper, c, uStrength) * (1.0 - 0.02 * (e3.r - 0.5));
  vec2 sheet = deckle(gl_FragCoord.xy); c = mix(c, c * c, sheet.y * 0.3);
  float alpha = sheet.x * clearOf(gl_FragCoord.xy);
  o = vec4(c * alpha, alpha);
}`;
  // colored beach grass that stands on the real ground. No tuft stands on the painted water
  var TUFT_V = HEAD + `layout(location = 0) in vec4 aPos; layout(location = 1) in vec3 aFoot; layout(location = 2) in vec4 aTint;
uniform mat4 uCam; uniform vec2 uRes; uniform float uDpr; uniform vec4 uFloor, uShoreLine; out vec4 vC;
void main() { vec3 w = vec3(uFloor.x, uFloor.w, uFloor.y); vec4 at = uCam * vec4(aPos.xyz * vec3(uFloor.z, min(1.0, uFloor.z), uFloor.z) + w, 1.0), f = uCam * vec4(aFoot * vec3(uFloor.z, 1.0, uFloor.z) + w, 1.0);
  at.x += aPos.w * 2.3 * uDpr * (1.0 - 0.8 * aTint.w) * clamp(9.0 / at.w, 0.4, 1.3) / uRes.x * at.w; gl_Position = vec4(at.xy, 0.0, at.w);
  vec2 s = f.xy / max(f.w, 0.01); float edge = uShoreLine.x + uShoreLine.y * (1.0 - smoothstep(0.0, uShoreLine.z, abs(s.x * uShoreLine.w - uFloorMid())));
  vC = vec4(aTint.rgb, (0.9 - 0.25 * aTint.w) * (1.0 - smoothstep(edge - 0.09, edge - 0.02, s.y)) * step(0.4, f.w)); }`;
  var TUFT_F = HEAD + PAPER + 'uniform float uStrength; in vec4 vC; out vec4 o; void main() { float a = vC.a * uStrength * deckle(gl_FragCoord.xy).x * clearOf(gl_FragCoord.xy); o = vec4(vC.rgb * a, a); }';
  TUFT_V = TUFT_V.replace('out vec4 vC;', 'uniform float uMid; out vec4 vC;').replace('uFloorMid()', 'uMid');

  function tufts() {
    var seed = 4711, R = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, C = [[201, 189, 134], [157, 166, 115], [125, 140, 98], [95, 113, 86]], pos = [], foot = [], tint = [], idx = [];
    for (var k = 0; k < 34; k++) {
      var a = R() * 6.2832, r = 1 + 1.6 * R() * R(), n = 1 + Math.floor(R() * 4);
      for (var j = 0; j < n; j++) {
        var x = Math.cos(a) * r + (R() - 0.5) * 0.2, z = Math.sin(a) * r + (R() - 0.5) * 0.12, s = 0.06 + 0.1 * R(), blades = 6 + Math.floor(R() * 7);
        for (var b = 0; b < blades; b++) {
          var lean = (b / (blades - 1) - 0.5) * 1.7 + (R() - 0.5) * 0.4, len = s * (0.5 + R() * 0.7), bx = x + (R() - 0.5) * s * 0.2, bz = z + (R() - 0.5) * s * 0.16, first = pos.length / 4, c = C[Math.floor(R() * 4)];
          for (var i = 0; i <= 4; i++) { var t = i / 4; for (var q = -1; q <= 1; q += 2) { pos.push(bx + Math.sin(lean) * len * t * t * 0.36, len * t * (1 - 0.3 * t * Math.abs(lean)), bz, q); foot.push(x, 0, z); tint.push(c[0] / 255, c[1] / 255, c[2] / 255, t); } }
          for (i = 0; i < 4; i++) { var v = first + i * 2; idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
        }
      }
    }
    return { pos: pos, foot: foot, tint: tint, idx: idx };
  }

  // ---------------------------------------------------------------------------------------------
  // Small matrix helpers (columns first, as WebGL wants them)
  // ---------------------------------------------------------------------------------------------
  function times(a, b) { var o = new Float32Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
  function invert(m) {
    var a = Array.from(m), o = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], c, r, k;
    for (c = 0; c < 4; c++) { var best = c; for (r = c + 1; r < 4; r++) if (Math.abs(a[c * 4 + r]) > Math.abs(a[c * 4 + best])) best = r; if (Math.abs(a[c * 4 + best]) < 1e-12) return null;
      for (k = 0; k < 4; k++) { var t = a[k * 4 + c]; a[k * 4 + c] = a[k * 4 + best]; a[k * 4 + best] = t; t = o[k * 4 + c]; o[k * 4 + c] = o[k * 4 + best]; o[k * 4 + best] = t; }
      var p = a[c * 4 + c]; for (k = 0; k < 4; k++) { a[k * 4 + c] /= p; o[k * 4 + c] /= p; }
      for (r = 0; r < 4; r++) if (r !== c) { var f = a[c * 4 + r]; for (k = 0; k < 4; k++) { a[k * 4 + r] -= f * a[k * 4 + c]; o[k * 4 + r] -= f * o[k * 4 + c]; } } }
    return new Float32Array(o);
  }

  // ---------------------------------------------------------------------------------------------
  // One background behind one model
  // ---------------------------------------------------------------------------------------------
  var home = null;    // the way the first model on this page looks at rest: that side is the open water with the Olympics
  function Back(model) {
    var me = this, host = document.createElement('span'), canvas = document.createElement('canvas');
    host.setAttribute('aria-hidden', 'true'); host.setAttribute('data-puget-sound', '');
    host.style.cssText = 'position:absolute;z-index:-1;pointer-events:none;display:block;margin:0;padding:0;opacity:0;overflow:hidden';
    canvas.style.cssText = 'display:block;width:100%;height:100%';
    // in a shadow root, so no script of the page can take our canvas for the model
    host.attachShadow({ mode: 'open' }).appendChild(canvas);
    this.gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
    this.ok = !!this.gl; if (!this.ok) return;
    this.model = model; this.host = host; this.canvas = canvas; this.time = 0; this.clock = 0; this.show = 0; this.seen = true; this.images = null;
    this.deckle = [16, 16, 16, 16]; this.shape = null; this.dpr = 0; this.floor = null; this.view = null; this.proj = null; this.frames = 0;
    try { this.make(); } catch (e) { say(String((e && e.message) || e)); this.ok = false; return; }
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); me.lost = true; });
    canvas.addEventListener('webglcontextrestored', function () { me.lost = false; me.make(); if (me.images) me.load(me.images); me.ask(); });
    if (window.IntersectionObserver) { this.watch = new IntersectionObserver(function (list) { me.seen = list[list.length - 1].isIntersecting; if (me.seen) { me.clock = 0; me.ask(); me.breathe(); } }); this.watch.observe(host); }
    if (window.ResizeObserver) { this.size = new ResizeObserver(function () { me.stale = true; me.ask(); }); this.size.observe(model); }
    if (OPT.see) { var up = model, soon = function () { me.stale = true; me.ask(); setTimeout(function () { me.stale = true; me.ask(); me.breathe(); }, 420); }; for (var i = 0; up && i < 4; i++, up = up.parentElement) new MutationObserver(soon).observe(up, { attributes: true, attributeFilter: ['class', 'hidden', 'data-view', 'data-light', 'data-mode', 'data-sky'] }); }
    pictures.then(function (files) { me.images = files; if (!me.lost) me.load(files); me.ask(); me.breathe(); });
    api.backs.push(this);
  }
  var B = Back.prototype;

  B.program = function (vs, fs) {
    var gl = this.gl, p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (d) { var s = gl.createShader(d[0]); gl.shaderSource(s, d[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('A shader did not compile: ' + gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('A program did not link: ' + gl.getProgramInfoLog(p));
    var at = {}; return { p: p, at: function (n) { return n in at ? at[n] : (at[n] = gl.getUniformLocation(p, n)); } };
  };
  B.make = function () {
    var gl = this.gl, bake = this.program(FULL, NOISE); this.tex = {}; this.none = gl.createVertexArray(); gl.bindVertexArray(this.none);
    var n = this.noise = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, n); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, n, 0); gl.viewport(0, 0, 256, 256); gl.useProgram(bake.p); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, n); gl.generateMipmap(gl.TEXTURE_2D); this.wrap(gl.REPEAT);
    this.pic = this.program(FULL, PICTURE); this.blade = this.program(TUFT_V, TUFT_F);
    var g = tufts(), vao = this.vao = gl.createVertexArray(); gl.bindVertexArray(vao); this.count = g.idx.length;
    [[g.pos, 4], [g.foot, 3], [g.tint, 4]].forEach(function (d, i) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d[0]), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, d[1], gl.FLOAT, false, 0, 0); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.idx), gl.STATIC_DRAW); gl.bindVertexArray(null);
    // until the paintings are there, every layer is one clear dot
    this.blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); this.wrap(gl.REPEAT);
  };
  B.wrap = function (s) { var gl = this.gl, T = gl.TEXTURE_2D; gl.texParameteri(T, gl.TEXTURE_WRAP_S, s); gl.texParameteri(T, gl.TEXTURE_WRAP_T, s === gl.REPEAT && !this.tall ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); };
  B.load = function (files) {
    var gl = this.gl, me = this; this.tall = true;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    NAMES.forEach(function (n) { if (!files[n]) return; var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, files[n]); gl.generateMipmap(gl.TEXTURE_2D); me.wrap(gl.REPEAT); me.tex[n] = t; });
    this.tall = false; this.ready = true;
  };

  // the background lies exactly behind the model, in the same box, also when a tour moves the model to the full screen
  B.place = function () {
    var m = this.model, h = this.host, box = m.parentElement; if (!box || !m.isConnected) return false;
    var root = m.getRootNode(); if (h.parentNode !== box || (root && !h.isConnected)) { box.appendChild(h); box.style.isolation = 'isolate'; this.stale = true; }
    var now = performance.now(); if (this.stale || now - (this.looked || 0) > 500) {
      this.looked = now; this.stale = false; var s = [m.offsetLeft, m.offsetTop, m.offsetWidth || m.clientWidth, m.offsetHeight || m.clientHeight].map(Math.round), key = s.join(); if (key !== this.key) { this.key = key; this.w = s[2]; this.h = s[3]; h.style.left = s[0] + 'px'; h.style.top = s[1] + 'px'; h.style.width = s[2] + 'px'; h.style.height = s[3] + 'px'; this.fresh = true; }
      this.clear = this.boxes(); this.dusk = !!OPT.evening && !!document.querySelector(OPT.evening);
      var look = getComputedStyle(m), off = look.display === 'none' || look.visibility === 'hidden' || (!!OPT.pause && !!document.querySelector(OPT.pause)); if (off !== this.off) { this.off = off; h.style.visibility = off ? 'hidden' : 'visible'; }
    }
    return this.w > 0 && this.h > 0 && !this.off;
  };
  B.boxes = function () {
    if (!OPT.clear) return []; var box = this.host.getBoundingClientRect(), out = [];
    document.querySelectorAll(OPT.clear).forEach(function (e) { var words = document.createRange(), r; words.selectNodeContents(e); r = words.getBoundingClientRect(); if (!r.width || !r.height || r.right < box.left || r.left > box.right || r.bottom < box.top || r.top > box.bottom) return; out.push([r.left - box.left, box.bottom - r.bottom, r.right - box.left, box.bottom - r.top]); });
    return out.slice(0, 6);
  };

  B.follow = function (view, proj) {
    if (OPT.scale !== 1) {   // a tool that counts in inches or feet
      var k = OPT.scale; view = Float32Array.from(view); proj = Float32Array.from(proj); view[12] /= k; view[13] /= k; view[14] /= k;
      if (proj[11] === -1) proj[14] /= k; else { proj[0] *= k; proj[5] *= k; proj[10] *= k; }
    }
    this.view = view; this.proj = proj; this.dirty = true; this.ask();
  };
  // draws in the same frame as the model, right after it
  B.ask = function () { var me = this; if (this.asked) return; this.asked = true; Promise.resolve().then(function () { me.asked = false; me.draw(); }); };
  B.active = function () { return this.seen && !document.hidden && !this.lost && this.host.isConnected; };
  // the water needs a few drawings a second, and none at all when nobody can see it or motion is off
  B.breathe = function () {
    var me = this; if (this.timer || calm()) return;
    this.timer = setTimeout(function () { me.timer = 0; if (calm() || !me.active()) { me.clock = 0; return; } var now = performance.now(); if (me.clock) me.time += Math.min(0.25, (now - me.clock) / 1000); me.clock = now; if (me.ready && me.show < 1) me.show = Math.min(1, me.show + 0.12); me.draw(); me.breathe(); }, small ? 90 : 50);
  };

  // where the floor of the room lies on this picture
  B.stand = function (cam) {
    var F = this.floor || (OPT.floor.length > 2 && OPT.floor.every(isFinite) ? OPT.floor : null), asp = this.w / this.h;
    if (!F) { var e = this.eye, b = this.back, s = b[1] > 0.06 ? (e[1] - 1) / b[1] : Math.hypot(e[0], e[2]); s = clamp(s, 0.5, 60); F = this.floor = [e[0] - b[0] * s, e[2] - b[2] * s, 1.7, 0]; }
    var top = -9, lo = 9, hi = -9, all = true;
    for (var k = 0; k < 48; k++) { var a = k / 24 * Math.PI, x = F[0] + Math.cos(a) * F[2], y = F[3] || 0, z = F[1] + Math.sin(a) * F[2], w = cam[3] * x + cam[7] * y + cam[11] * z + cam[15]; if (w < 0.05) { all = false; break; } var X = (cam[0] * x + cam[4] * y + cam[8] * z + cam[12]) / w; top = Math.max(top, (cam[1] * x + cam[5] * y + cam[9] * z + cam[13]) / w); lo = Math.min(lo, X); hi = Math.max(hi, X); }
    if (all) this.spot = { top: top, mid: clamp((lo + hi) / 4 * asp, -0.5, 0.5), wide: clamp((hi - lo) / 4 * asp, 0.12, 1.6) }; this.F = [F[0], F[1], F[2], F[3] || 0];
    return this.spot || { top: -1, mid: 0, wide: 0.5 };
  };

  B.draw = function () {
    if (!this.view || !this.active2() || !this.place()) return;
    var gl = this.gl, V = this.view, P = this.proj, w = this.w, h = this.h, tall = w / h < 1;
    var dpr = this.dpr || Math.min(devicePixelRatio || 1, 2), most = small ? 1.25 : 1.5, own = Math.min(dpr, most, Math.sqrt(1.8e6 / (w * h))), W = Math.max(1, Math.round(w * own)), H = Math.max(1, Math.round(h * own));
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    this.back = [V[2], V[6], V[10]]; this.eye = [-(V[0] * V[12] + V[1] * V[13] + V[2] * V[14]), -(V[4] * V[12] + V[5] * V[13] + V[6] * V[14]), -(V[8] * V[12] + V[9] * V[13] + V[10] * V[14])];
    var yaw = Math.atan2(this.back[0], this.back[2]) * 180 / Math.PI, pitch = Math.asin(clamp(this.back[1], -1, 1)) * 180 / Math.PI;
    if (this.rest === undefined) this.rest = this.copied ? 17 : pitch > 75 ? 35 : pitch; if (home === null) home = yaw;   // a plan from straight above lies on the grass, and the view rises when it tilts
    var cam = times(P, V), under = invert(cam); if (!under) return;
    // the horizon is painted a little lower than it would really be, so there is always some sky. It moves up when you look down on the room
    var steep = smooth(15, 40, this.rest), scale = tall ? 0.8 : 1, horizon = clamp((OPT.horizon || (tall ? 0.64 : 0.665) + 0.07 * steep + 0.09 * smooth(38, 62, this.rest)) + (pitch - this.rest) * 0.011, 0.36, 1.5);
    // on a phone the texts lie on the sky. The mountains then stand below the texts
    if (tall && !OPT.horizon) (this.clear || []).forEach(function (b) { if (b[1] / h > 0.6) horizon = Math.min(horizon, Math.max(0.52, b[1] / h - 0.15)); });
    var flat = horizon - 0.318 * scale;
    var spot = this.stand(cam), need = clamp(spot.top * 0.5 + 0.5 - flat, 0, 0.8), at = this.pic.at, U = this.pic, shown = calm() ? (this.ready ? 1 : 0) : this.show;
    var shape = this.shape || (function (k) { return [13 * k, 80 * k, 5, 1]; })(clamp(Math.min(w, h) / 820, 0.4, 1)), rest = this.deckle, frame = this;
    var paper = function (prog) { gl.uniform1i(prog.at('uNoise'), 0); gl.uniform2f(prog.at('uRes'), W, H); gl.uniform1f(prog.at('uDpr'), W / w); gl.uniform4f(prog.at('uDeckle'), rest[0], rest[1], rest[2], rest[3]); gl.uniform4f(prog.at('uDeckleShape'), shape[0], shape[1], shape[2], shape[3]);
      var c = new Float32Array(24); (frame.clear || []).forEach(function (r, i) { c.set(r, i * 4); }); gl.uniform4fv(prog.at('uClear[0]'), c); gl.uniform1f(prog.at('uClearOn'), (frame.clear || []).length ? clamp(Math.min(w, h) * 0.12, 44, 74) : 0); };
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.BLEND); gl.useProgram(U.p); paper(U);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.noise);
    for (var i = 0; i < NAMES.length; i++) { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, this.tex[NAMES[i]] || this.blank); gl.uniform1i(at('t' + NAMES[i][0].toUpperCase() + NAMES[i].slice(1)), i + 1); }
    var tex = this.tex; gl.uniform3fv(at('uRing[0]'), new Float32Array(RINGS.flat())); gl.uniform1fv(at('uOn[0]'), new Float32Array(NAMES.slice(0, 7).map(function (n) { return tex[n] ? 1 : 0; }))); gl.uniform3fv(at('uIsle[0]'), new Float32Array(ISLES.map(function (d) { return [d[0] / 360, (d[1] - d[0]) / 360, d[2]]; }).flat()));
    var turn = (((yaw - home + OPT.turn) / 360) % 1 + 1) % 1, strength = OPT.strength * shown * (1 - 0.7 * clamp(this.spotlight || 0, 0, 1)); this.turn = turn * 360;
    gl.uniform4f(at('uView'), turn, horizon, scale, this.time); gl.uniform4f(at('uLift'), need / scale, spot.wide * 1.75 / scale, spot.mid / scale, -0.318); gl.uniform2f(at('uCalm'), spot.wide * 0.86 / scale, 0.26);
    gl.uniform1f(at('uWave'), tex.ripples ? 1 : 0); gl.uniform1f(at('uStrength'), strength); gl.uniform1f(at('uGrass'), 1); gl.uniform1f(at('uNight'), this.dusk ? 1.4 : clamp(this.night || 0, 0, 1)); if (this.dusk) gl.uniform3f(at('uPaper'), 0.15, 0.19, 0.21); else gl.uniform3f(at('uPaper'), 1, 0.9922, 0.9804);
    gl.uniform4f(at('uBoat'), ((tall ? FERRY.phone : FERRY.at) / 360 + this.time * FERRY.speed / RINGS[4][0]) % 1, FERRY.size, FERRY.size * 128 / 480, tex.ferry ? 1 : 0);
    gl.uniformMatrix4fv(at('uUnder'), false, under); var F = this.F; gl.uniform4f(at('uFloor'), F[0], F[1], F[2], F[3]);
    gl.bindVertexArray(this.none); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (tex.shore && strength > 0) {
      var T = this.blade; gl.useProgram(T.p); paper(T); gl.uniformMatrix4fv(T.at('uCam'), false, cam); gl.uniform4f(T.at('uFloor'), F[0], F[1], F[2], F[3]); gl.uniform4f(T.at('uShoreLine'), flat * 2 - 1, need * 2, spot.wide * 1.75, w / h * 0.5); gl.uniform1f(T.at('uMid'), spot.mid); gl.uniform1f(T.at('uStrength'), strength * (this.dusk ? 0.35 : 1));
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(this.vao); gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0); gl.disable(gl.BLEND);
    }
    this.frames++; if (!this.lit) { this.lit = true; this.host.style.transition = calm() ? 'none' : 'opacity .6s'; this.host.style.opacity = '1'; }
    if (this.ready) this.breathe();
  };
  B.active2 = function () { return !document.hidden && !this.lost && (this.seen || !this.lit); };
  function smooth(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }

  var wake = function () { api.backs.forEach(function (b) { b.clock = 0; b.stale = true; b.ask(); b.breathe(); }); };
  document.addEventListener('visibilitychange', wake); addEventListener('resize', wake);
  if (still.addEventListener) still.addEventListener('change', wake);
  new MutationObserver(wake).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  // ---------------------------------------------------------------------------------------------
  // Our watercolor engine. We look over its shoulder: only drawings that use its paper are touched
  // ---------------------------------------------------------------------------------------------
  var SIGN = 'float nprDeckleDist(vec2 fragCoord)', WANT = { viewMatrix: 1, projectionMatrix: 1, uDeckle: 1, uDeckleShape: 1, uDpr: 1, uSpotK: 1, uNight: 1 };
  var PAPER_WAS = 'gl_FragColor = vec4(col * dk.x, dk.x);', PAPER_NOW = `
  // Puget Sound: bare paper becomes see-through. What is painted, inked or in shadow stays
  float drInk = clamp(ink, 0.0, 1.0) * uInkAlpha * uPost.w, drPaint = texture2D(tColor, vUv + (n0.gr - 0.5) * uPost.z * uDpr * px).a;
  float drA = drPaint + drInk - drPaint * drInk; vec3 drPaper = uPaper * (1.0 - uGrain * (n0.r - 0.5) * 2.0) * (1.0 - 0.014 * (n1.b - 0.5));
  drA = max(drA, 1.0 - min(min(col.r / drPaper.r, col.g / drPaper.g), col.b / drPaper.b)); drA = drA < 0.02 ? 0.0 : min(drA, 1.0);
  gl_FragColor = vec4(min(max(col - drPaper * (1.0 - drA), 0.0), vec3(drA)) * dk.x, drA * dk.x);`;
  var WASH_WAS = 'gl_FragColor = vec4(col, alpha);', WASH_NOW = `
  // Puget Sound: the old lawn is gone. Only the shadow of the room is still drawn on the ground
  if (uGround.z > 0.5) { alpha *= castSh * 0.34; col = vec3(0.2, 0.26, 0.2); }
  gl_FragColor = vec4(col, alpha);`;
  function seeThrough(text) {
    if (text.indexOf(PAPER_WAS) >= 0) return text.replace(PAPER_WAS, PAPER_NOW);
    if (text.indexOf(WASH_WAS) >= 0 && text.indexOf('uniform vec4 uGround;') >= 0) return text.replace(WASH_WAS, WASH_NOW);
    // the painted view behind our three signature designs
    if (text.indexOf('uniform sampler2D tView;') >= 0) return text.replace(/gl_FragColor=vec4\(mix\(texture2D\(tView,[^;]*;/, 'gl_FragColor=vec4(uPaper,0.);');
    // the older painted scenery and its ink grass
    if (text.indexOf('uniform sampler2D uArt;') >= 0 || text.indexOf('uniform vec2 uFade;') >= 0) return text.replace(/void main\(\)\s*\{/, 'void main() {\n  gl_FragColor = vec4(0.0);\n  #ifdef NPR_MRT\n  gInk = vec4(0.0);\n  #endif\n  if (uDpr > 0.0) return;\n');
    return text;
  }
  // some pages draw in a canvas that is not on the page and copy the picture into the one you see (data-copies names those)
  var feeds = new WeakMap(), copies = new WeakMap();
  if (OPT.copies && window.CanvasRenderingContext2D) {
    var copy = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (from) {
      copy.apply(this, arguments); var f = from && feeds.get(from), c = this.canvas; if (!f || !c.isConnected || !c.matches(OPT.copies)) return;
      var b = copies.get(c); if (!b) { b = new Back(c); copies.set(c, b); b.copied = true; } if (b.ok) { b.floor = null; b.follow(f[0], f[1]); }
    };
  }
  function look(canvas, gl) {
    var see = !!OPT.see && canvas.matches(OPT.see), bound = null, now = null, told = false, clear = [0, 0, 0, 0], back = null, asked = false, names = new WeakMap(), kinds = new WeakMap(), kept = {}, view = null, proj = null;
    var own = function (n, f) { var was = gl[n]; kept[n] = was; gl[n] = function () { return f.call(gl, was, arguments); }; };
    var tell = function () { if (!view || !proj) return; if (back) back.follow(view, proj); else feeds.set(canvas, [view, proj]); };
    // is this one of our models, on the page and in sight? Decided once, before its first picture
    var ours = function () { if (asked) return !!back; if (!canvas.isConnected) return false; asked = true; if (OPT.models && !canvas.closest(OPT.models)) return false; back = new Back(canvas); if (!back.ok) back = null; return !!back; };
    if (see) { seeing(); return; }
    own('clearColor', function (was, a) { var r = a[0], g = a[1], b = a[2], al = a[3], paper = al === 1 && Math.abs(r - 1) < 0.02 && Math.abs(g - 0.992) < 0.02 && Math.abs(b - 0.98) < 0.03 && !(r === 1 && g === 1 && b === 1); if (paper && ours()) al = 0; return was.call(gl, r, g, b, al); });
    own('shaderSource', function (was, a) { var text = a[1]; if (typeof text === 'string' && (text.indexOf(SIGN) >= 0 || text.indexOf('uniform sampler2D tView;') >= 0) && ours()) text = seeThrough(text); return was.call(gl, a[0], text); });
    own('getUniformLocation', spot);
    function spot(was, a) { var l = was.call(gl, a[0], a[1]); if (l && WANT[a[1]]) { var k = kinds.get(a[0]); if (!k) kinds.set(a[0], k = {}); k[a[1]] = true; names.set(l, { name: a[1], of: k }); } return l; }
    own('uniformMatrix4fv', function (was, a) {
      var n = (back || OPT.copies) && a[0] && names.get(a[0]); was.apply(gl, a); if (!n) return;
      // a flat camera counts only for our own paint: the sun that throws the shadows has one too
      if (n.name === 'projectionMatrix') { n.of.flat = a[2][11] !== -1 && !n.of.uDpr; if (!n.of.flat) { proj = Float32Array.from(a[2]); tell(); } }
      else if (n.name === 'viewMatrix' && !n.of.flat) { view = Float32Array.from(a[2]); tell(); }
    });
    var four = function (was, a) { was.call(gl, a[0], a[1], a[2], a[3], a[4]); var n = back && a[0] && names.get(a[0]); if (!n) return; var v = [a[1], a[2], a[3], a[4]]; if (n.name === 'uDeckle') back.deckle = v; else if (n.name === 'uDeckleShape') back.shape = v; };
    own('uniform4f', four);
    own('uniform1f', function (was, a) { was.call(gl, a[0], a[1]); var n = back && a[0] && names.get(a[0]); if (!n) return; if (n.name === 'uDpr') back.dpr = a[1]; else if (n.name === 'uSpotK') back.spotlight = a[1]; else if (n.name === 'uNight') back.night = a[1]; });
    // a tool with drawing code of its own. Its canvas becomes see-through, and we take the camera of what it draws on the screen
    function seeing() {
      own('getUniformLocation', spot); own('useProgram', function (was, a) { now = a[0]; was.call(gl, a[0]); });
      own('bindFramebuffer', function (was, a) { if (a[0] !== gl.READ_FRAMEBUFFER) bound = a[1] || null; was.call(gl, a[0], a[1]); });
      own('clearColor', function (was, a) { clear = [a[0], a[1], a[2], a[3]]; was.apply(gl, a); });
      own('clear', function (was, a) { if (bound) { was.call(gl, a[0]); return; } told = false; kept.clearColor.call(gl, 0, 0, 0, 0); was.call(gl, a[0]); kept.clearColor.apply(gl, clear); });
      own('uniformMatrix4fv', function (was, a) { was.apply(gl, a); var n = a[0] && names.get(a[0]); if (n) n.of[n.name === 'viewMatrix' ? 'v' : 'p'] = Float32Array.from(a[2]); });
      ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'].forEach(function (d) { own(d, function (was, a) { was.apply(gl, a); if (bound || told) return; var k = kinds.get(now); if (k && k.v && k.p) { told = true; view = k.v; proj = k.p; if (ours()) tell(); } }); });
    }
  }
  var known = new WeakSet(), get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind) {
    var a = arguments; if (OPT.see && kind === 'webgl2' && this.matches(OPT.see)) a = [kind, Object.assign({}, a[1], { alpha: true })];
    var gl = get.apply(this, a), mine = this.getRootNode && this.getRootNode().host && this.getRootNode().host.hasAttribute && this.getRootNode().host.hasAttribute('data-puget-sound');
    if (gl && kind === 'webgl2' && !mine && !known.has(gl)) { known.add(gl); look(this, gl); }
    return gl;
  };

  // ---------------------------------------------------------------------------------------------
  // <model-viewer>: see-through already. It tells us its camera
  // ---------------------------------------------------------------------------------------------
  function viewer(v) {
    if (v.__drSound || (OPT.models && !v.matches(OPT.models))) return; v.__drSound = true; var back = null;
    var follow = function () {
      if (!back || !v.getCameraOrbit) return; var o = v.getCameraOrbit(), t = v.getCameraTarget(), s = Math.sin(o.phi), z = [s * Math.sin(o.theta), Math.cos(o.phi), s * Math.cos(o.theta)], e = [t.x + z[0] * o.radius, t.y + z[1] * o.radius, t.z + z[2] * o.radius], x = [Math.cos(o.theta), 0, -Math.sin(o.theta)], y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
      var dot = function (a) { return -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]); }, f = 1 / Math.tan(v.getFieldOfView() * Math.PI / 360), asp = v.clientWidth / Math.max(1, v.clientHeight), n = 0.05, far = 200;
      back.follow(new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, dot(x), dot(y), dot(z), 1]), new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + n) / (n - far), -1, 0, 0, 2 * far * n / (n - far), 0]));
    };
    var loaded = function () {
      if (!back) { back = new Back(v); if (!back.ok) { back = null; return; } }
      if (!(OPT.floor.length > 2 && OPT.floor.every(isFinite)) && v.getDimensions && v.getBoundingBoxCenter) { var d = v.getDimensions(), c = v.getBoundingBoxCenter(); if (d.x > 0 && isFinite(c.x)) back.floor = [c.x, c.z, Math.hypot(d.x, d.z) / 2 + 0.2, c.y - d.y / 2]; }
      follow();
    };
    v.addEventListener('load', loaded); v.addEventListener('camera-change', follow); if (v.loaded) loaded();
  }
  var find = function () { document.querySelectorAll('model-viewer').forEach(viewer); };
  find(); if (document.body) new MutationObserver(find).observe(document.body, { childList: true, subtree: true });
})();
