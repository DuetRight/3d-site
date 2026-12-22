// notes.js: the small animated notes that pop up and point to a part of a 3D model. One look with the "Hi, I'm Angelo"
// bubbles on our page openings and the labels in our full screen tours: cream bubble, one ink line, teal letters, a tail with a small dot on the part.
// Plain HTML and SVG over the picture, no library. Notes take no clicks and never cover the part they point to.
//
//   const N = DRNotes(host, { project, keep, left, model })
//     host     an element that covers exactly the 3D picture (it needs position: relative or absolute)
//     project  ([x, y, z]) => [px, py] or null when the point is behind the camera; px inside host. DRNotes.project(camera, host) makes one
//     keep     () => [[x0, y0, x1, y1], ...]  places a note must leave free, such as a button on the picture (optional)
//     left     () => px  free space starts here, for a page with a card over the picture (optional)
//     model    () => [[x, y], ...]  the model's corners on the picture, in px: notes like to sit outside its outline (optional)
//
//   A note: { id, title: 'Valve by the door', line: 'You stay dry', box: [[x0,y0,z0],[x1,y1,z1]] or () => box, at: [x,y,z] or () => at }
//     when   () => true or false: the note leaves while this is false, for example when a wall is in front (optional)
//     title  2 to 4 words, 30 letters at most. line  optional, one short line under it, for a tapped part. over  optional, small words above the title ("Hi, I'm"). box  the part it points to, in world units; at  the point, when the part is a whole wall
//
//   N.say([notes], { hold })   they pop up in turn, stay a moment and go (one at a time on a phone). For "hello" when a model comes on screen
//   N.tap(note, { hold })      only this one, for a tapped part
//   N.only([notes])            exactly these until you change them, for a tour's scene. N.only([]) or N.clear() takes them away
//   N.place()                  call it after the camera moved, right before or after the model is drawn, so notes follow the model
//   N.hide(true), N.hide(false) all notes away and back, for while someone drags the model
//   N.on                       ids on screen now. N.dispose() removes everything
//
// Reduced motion, or .motion-off on the page: notes appear and leave without moving.
function DRNotes(host, o = {}) {
  const CSS = `.n3{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2;contain:layout;-webkit-text-size-adjust:none;text-size-adjust:none}.n3-b{position:absolute;left:0;top:0;will-change:transform}
.n3-in{position:relative;transform:scale(.3);opacity:0;transition:transform .16s ease-in,opacity .14s ease-in}
.n3-b.is-on .n3-in{transform:none;opacity:1;transition:transform .34s cubic-bezier(.3,1.5,.5,1),opacity .12s ease-out;animation:n3-hi .62s .3s ease-in-out}
.n3 svg{position:absolute;left:0;top:0;overflow:visible}.n3 path{fill:#fffdfa;stroke:#2c2b2e;stroke-width:1.5;stroke-linejoin:round}
.n3 circle{fill:#025965;opacity:0}.n3 .n3-dot{stroke:#fffdfa;stroke-width:1.5}.n3-b.is-on .n3-dot{opacity:1}
.n3-b.is-on .n3-ring{animation:n3-ring .9s .16s ease-out}
.n3 .n3-in>.n3-t{display:block;position:relative;margin:0;padding:3px 8px 4px;color:#1f2324;font-family:var(--font,inherit);font-size:12px;font-weight:600;line-height:1.25;text-align:center;white-space:nowrap;letter-spacing:0}
.n3 .n3-in>.n3-t b{display:block;color:#025965;font-size:13.5px;font-weight:800;line-height:1.2;letter-spacing:-.01em}
@media(min-width:701px){.n3 .n3-in>.n3-t{padding:6px 12px 7px;font-size:13px}.n3 .n3-in>.n3-t b{font-size:16px}}
@keyframes n3-hi{0%,100%{rotate:0deg}30%{rotate:-3deg}65%{rotate:2.5deg}}
@keyframes n3-ring{0%{opacity:.5;r:3px}100%{opacity:0;r:17px}}
.motion-off .n3-in,.motion-off .n3-b.is-on .n3-in,.motion-off .n3-b.is-on .n3-ring{transition:none;animation:none}
@media(prefers-reduced-motion:reduce){.n3-in,.n3-b.is-on .n3-in,.n3-b.is-on .n3-ring{transition:none;animation:none}}
.use-stills .n3{display:none}`;
  const GAP = 4, TAIL = 10, FOOT = 10, EDGE = 5, APART = 5, STEP = 14, REACH = 9, r1 = (v) => Math.round(v * 10) / 10;
  if (!document.getElementById('n3-css')) { const s = document.createElement('style'); s.id = 'n3-css'; s.textContent = CSS; document.head.appendChild(s); }
  const layer = document.createElement('div');
  layer.className = 'n3'; layer.setAttribute('aria-hidden', 'true'); host.appendChild(layer);
  const made = new Map(), calm = matchMedia('(prefers-reduced-motion: reduce)'), still = () => calm.matches || !!document.querySelector('.motion-off');
  let shown = [], timers = [], raf = 0, dead = false, away = false;
  const stop = () => { for (const t of timers) clearTimeout(t); timers = []; }, later = (ms, f) => timers.push(setTimeout(f, ms));
  const val = (v) => (typeof v === 'function' ? v() : v);

  function make(note) {
    let n = made.get(note.id);
    if (n && n.note.title === note.title && n.note.line === note.line) { n.note = note; return n; }
    if (n) n.el.remove();
    n = { note, id: note.id, d: '', pick: null, dx: 0, dy: 0 };
    n.el = document.createElement('div'); n.el.className = 'n3-b';
    n.el.innerHTML = '<div class="n3-in"><svg aria-hidden="true" focusable="false"><circle class="n3-ring" r="3"/><path/><circle class="n3-dot" r="3.5"/></svg><span class="n3-t"><b></b></span></div>';
    n.box = n.el.firstChild; n.svg = n.box.firstChild; [n.ring, n.path, n.dot] = n.svg.children; n.text = n.box.lastChild;
    n.text.firstChild.textContent = note.title; if (note.over) n.text.prepend(note.over); if (note.line) n.text.append(note.line);
    layer.appendChild(n.el); made.set(note.id, n); n.w = 0; return n;
  }
  const size = (n) => { n.w = n.text.offsetWidth; n.h = n.text.offsetHeight; n.svg.setAttribute('width', n.w || 1); n.svg.setAttribute('height', n.h || 1); n.d = ''; };
  const onSize = () => { for (const n of made.values()) n.w = 0; place(); };
  const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(onSize) : null; if (watch) watch.observe(host);

  // the part on the picture: [x0, y0, x1, y1]. A whole wall or floor is too big to go around: then it is a dot at `at`.
  function target(note, W, H) {
    const box = val(note.box), at = val(note.at); let r = null, p = null;
    if (box) {
      const [a, b] = box, xs = [], ys = [];
      for (let i = 0; i < 8; i++) { const q = o.project([i & 1 ? b[0] : a[0], i & 2 ? b[1] : a[1], i & 4 ? b[2] : a[2]]); if (!q) return null; xs.push(q[0]); ys.push(q[1]); }
      r = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      if (at) p = o.project(at);
      if (r[2] < 0 || r[0] > W || r[3] < 0 || r[1] > H) return null;
      if (r[2] - r[0] < W * 0.42 && r[3] - r[1] < H * 0.42) return { r: [Math.max(0, r[0]), Math.max(0, r[1]), Math.min(W, r[2]), Math.min(H, r[3])], dot: false };
      if (!p) p = [(Math.max(0, r[0]) + Math.min(W, r[2])) / 2, (Math.max(0, r[1]) + Math.min(H, r[3])) / 2];
    } else p = at && o.project(at);
    if (!p || p[0] < 2 || p[0] > W - 2 || p[1] < 2 || p[1] > H - 2) return null;
    return { r: [p[0] - 5, p[1] - 5, p[0] + 5, p[1] + 5], dot: true, p };
  }
  const over = (x, y, w, h, r, g = 0) => Math.max(0, Math.min(x + w + g, r[2]) - Math.max(x - g, r[0])) * Math.max(0, Math.min(y + h + g, r[3]) - Math.max(y - g, r[1]));
  // how much of a bubble lies on the model: its outline is the hull of the corners the page gives
  function hull(pts) {
    pts = pts.filter(Boolean).sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (pts.length < 3) return null;
    const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
    return [...half(pts), ...half([...pts].reverse())];
  }
  const covers = (h, x, y, w, k) => { let n = 0; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const px = x + w * i / 4, py = y + k * j / 2; if (h.every((a, m) => { const b = h[(m + 1) % h.length]; return (b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0]) >= 0; })) n++; } return n / 15; };
  // where a bubble may sit: above, beside or below the part, near or a little further away
  const SIDES = ['up', 'right', 'left', 'down'], SLIDE = [0.5, 0.25, 0.75, 0, 1];
  function spot(n, r, c) {
    const side = SIDES[c / (SLIDE.length * REACH) | 0], k = c / REACH | 0, s = SLIDE[k % SLIDE.length], far = (c % REACH) * STEP, cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2;
    if (side === 'up') return { side, s, far, x: cx - n.w * s, y: r[1] - GAP - TAIL - far - n.h };
    if (side === 'down') return { side, s, far, x: cx - n.w * s, y: r[3] + GAP + TAIL + far };
    if (side === 'right') return { side, s, far, x: r[2] + GAP + TAIL + far, y: cy - n.h * s };
    return { side, s, far, x: r[0] - GAP - TAIL - far - n.w, y: cy - n.h * s };
  }
  const COUNT = SIDES.length * SLIDE.length * REACH, TURN = { up: 0, right: 22, left: 22, down: 40 };
  // one ink line: a rounded box with a tail that leaves the side facing the part and ends at (tx, ty), in the bubble's own px
  function outline(w, h, side, tx, ty) {
    const i = 0.75, R = Math.min(10, h / 2 - 1), x1 = w - i, y1 = h - i, t = FOOT / 2, tip = `${r1(tx)},${r1(ty)}`;
    const along = (len, v) => Math.max(R + t + 1, Math.min(len - R - t - 1, v)), bow = (a, b, k) => r1(a + (b - a) * 0.5 + k);
    let up = '', right = '', down = '', left = '';
    if (side === 'up') { const b = along(w, tx), y = r1(y1 + (ty - y1) * 0.45); down = `H${r1(b + t)}Q${bow(b, tx, t * 0.3)},${y} ${tip}Q${bow(b, tx, -t * 0.3)},${y} ${r1(b - t)},${y1}`; }
    if (side === 'down') { const b = along(w, tx), y = r1(i + (ty - i) * 0.45); up = `H${r1(b - t)}Q${bow(b, tx, -t * 0.3)},${y} ${tip}Q${bow(b, tx, t * 0.3)},${y} ${r1(b + t)},${i}`; }
    const f = Math.min(t, h / 2 - R + 3), mid = (v) => Math.max(R + f, Math.min(h - R - f, v));
    if (side === 'right') { const b = h / 2 - R < 3 ? h / 2 : mid(ty), x = r1(i + (tx - i) * 0.45); left = `V${r1(b + f)}Q${x},${bow(b, ty, f * 0.3)} ${tip}Q${x},${bow(b, ty, -f * 0.3)} ${i},${r1(b - f)}`; }
    if (side === 'left') { const b = h / 2 - R < 3 ? h / 2 : mid(ty), x = r1(x1 + (tx - x1) * 0.45); right = `V${r1(b - f)}Q${x},${bow(b, ty, -f * 0.3)} ${tip}Q${x},${bow(b, ty, f * 0.3)} ${x1},${r1(b + f)}`; }
    return `M${i + R},${i}${up}H${x1 - R}A${R},${R} 0 0 1 ${x1},${i + R}${right}V${y1 - R}A${R},${R} 0 0 1 ${x1 - R},${y1}${down}H${i + R}A${R},${R} 0 0 1 ${i},${y1 - R}${left}V${i + R}A${R},${R} 0 0 1 ${i + R},${i}Z`;
  }
  let last = 0;
  function place() {
    if (dead || !shown.length) return;
    const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return;
    const x0 = Math.max(EDGE, o.left ? o.left() : 0), x1 = W - EDGE, keep = o.keep ? o.keep() : [], model = o.model ? hull(o.model()) : null, live = [], now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    for (const n of shown) {
      if (!n.w) size(n);
      n.t = n.w ? target(n.note, W, H) : null; const on = !away && !!n.t && !n.off && (!n.note.when || !!n.note.when());
      if (on !== n.vis) { n.vis = on; n.el.classList.toggle('is-on', on); if (on) { n.pick = null; n.fresh = true; } }
      if (on) live.push(n);
    }
    const done = []; let moving = false;
    for (const n of live) {
      const r = n.t.r, area = n.w * n.h;
      const cost = (c) => {
        const s = spot(n, r, c), out = Math.max(0, x0 - s.x) + Math.max(0, s.x + n.w - x1) + Math.max(0, EDGE - s.y) + Math.max(0, s.y + n.h - H + EDGE);
        let k = out * 400 + TURN[s.side] + Math.abs(s.s - 0.5) * 24 + s.far * 0.7 - (c === n.pick ? 26 : 0);
        k += over(s.x, s.y, n.w, n.h, r, 2) * 50;                                                                // never on its own part
        for (const m of live) if (m !== n) k += over(s.x, s.y, n.w, n.h, m.t.r, 3) / area * 500;                 // nor on a part another note points to
        for (const d of done) k += over(s.x, s.y, n.w, n.h, d, APART) * 30;
        for (const q of keep) k += over(s.x, s.y, n.w, n.h, q, 4) * 20;
        if (model) k += covers(model, s.x, s.y, n.w, n.h) * 64;
        return k;
      };
      let best = n.pick, low = n.pick === null ? Infinity : cost(n.pick); for (let c = 0; c < COUNT; c++) { const k = cost(c); if (k < low - 0.01) { low = k; best = c; } }
      const s = spot(n, r, best), px = Math.max(x0, Math.min(x1 - n.w, s.x)), py = Math.max(EDGE, Math.min(H - EDGE - n.h, s.y));
      if (!n.fresh && n.pick !== null && best !== n.pick && !still()) { n.dx += n.x - px - n.dx; n.dy += n.y - py - n.dy; }   // it glides to a new place
      if (n.fresh || still()) n.dx = n.dy = 0;
      n.fresh = false; n.pick = best; const f = Math.exp(-dt * 11); n.dx *= f; n.dy *= f; if (Math.abs(n.dx) + Math.abs(n.dy) < 0.6) n.dx = n.dy = 0; else moving = true;
      n.x = px + n.dx; n.y = py + n.dy; n.side = s.side; done.push([px, py, px + n.w, py + n.h]);
      // the tail ends on the part itself, a little inside its near edge, with the small dot there
      const inX = Math.min(26, (r[2] - r[0]) * 0.32), inY = Math.min(26, (r[3] - r[1]) * 0.32), cx = n.t.dot ? n.t.p[0] : (r[0] + r[2]) / 2, cy = n.t.dot ? n.t.p[1] : (r[1] + r[3]) / 2;
      const tx = (n.t.dot || s.side === 'up' || s.side === 'down' ? cx : s.side === 'right' ? r[2] - inX : r[0] + inX) - n.x, ty = (n.t.dot || s.side === 'right' || s.side === 'left' ? cy : s.side === 'up' ? r[1] + inY : r[3] - inY) - n.y;
      const line = outline(n.w, n.h, s.side, tx, ty);
      if (line !== n.d) { n.d = line; n.path.setAttribute('d', line); n.box.style.transformOrigin = `${r1(tx)}px ${r1(ty)}px`; for (const q of [n.ring, n.dot]) { q.setAttribute('cx', r1(tx)); q.setAttribute('cy', r1(ty)); } }
      n.el.style.transform = `translate3d(${r1(n.x)}px,${r1(n.y)}px,0)`;
    }
    if (moving && !raf) raf = requestAnimationFrame(() => { raf = 0; place(); });
  }
  const leave = (n) => { n.off = true; n.vis = false; n.el.classList.remove('is-on'); };
  function enter(note) { const n = make(note); n.off = false; if (!shown.includes(n)) shown.push(n); if (o.changed) o.changed(); place(); return n; }
  function clear(but = []) { stop(); for (const n of shown) if (!but.includes(n.id)) leave(n); shown = shown.filter((n) => !n.off); place(); }
  const small = () => host.clientWidth < 520;
  function say(notes, { gap = 480, hold = 4200, each = 2300, max = 3 } = {}) {
    clear(); if (!notes.length) return 0;
    if (small()) { notes.forEach((q, i) => { later(i * (each + 260), () => enter(q)); later(i * (each + 260) + each, () => { const n = made.get(q.id); if (n) { leave(n); shown = shown.filter((m) => m !== n); } }); }); return notes.length * (each + 260); }
    notes = notes.slice(0, max); notes.forEach((q, i) => later(i * gap, () => enter(q))); const end = notes.length * gap + hold;
    notes.forEach((q, i) => later(end + i * 140, () => { const n = made.get(q.id); if (n) { leave(n); shown = shown.filter((m) => m !== n); } })); return end + notes.length * 140;
  }
  function only(notes) { clear(notes.map((q) => q.id)); notes.forEach((q, i) => (made.get(q.id) && !made.get(q.id).off && shown.some((n) => n.id === q.id) ? enter(q) : later(i * 380, () => enter(q)))); }
  function tap(note, { hold = 2600 } = {}) { clear([note.id]); enter(note); later(hold, () => clear()); }
  function hide(on = true) { away = !!on; place(); }
  function dispose() { dead = true; stop(); cancelAnimationFrame(raf); if (watch) watch.disconnect(); layer.remove(); made.clear(); shown = []; }
  return { say, tap, only, clear, hide, place, dispose, layer, get on() { return shown.filter((n) => n.vis).map((n) => n.id); }, rects: () => shown.filter((n) => n.vis).map((n) => ({ id: n.id, side: n.side, note: [n.x, n.y, n.x + n.w, n.y + n.h], part: n.t.r, dot: n.t.dot })) };
}
// world point -> px inside host, from any three.js camera (perspective or orthographic). `object`: points are in that object's own space
DRNotes.project = (camera, host, object) => (p) => {
  const go = (e, x, y, z, w) => [e[0] * x + e[4] * y + e[8] * z + e[12] * w, e[1] * x + e[5] * y + e[9] * z + e[13] * w, e[2] * x + e[6] * y + e[10] * z + e[14] * w, e[3] * x + e[7] * y + e[11] * z + e[15] * w];
  let q = [p[0], p[1], p[2], 1]; const obj = typeof object === 'function' ? object() : object;
  if (obj) q = go(obj.matrixWorld.elements, ...q);
  q = go(camera.projectionMatrix.elements, ...go(camera.matrixWorldInverse.elements, ...q));
  if (q[3] <= 0) return null;
  return [(q[0] / q[3] + 1) / 2 * host.clientWidth, (1 - q[1] / q[3]) / 2 * host.clientHeight];
};
