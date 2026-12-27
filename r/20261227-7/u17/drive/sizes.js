/* Version 7.3: the sizes of the levers and wrist rests, drawn on the machine itself. Every size says where it comes from.
   Points are in the machine's own millimetres: forward, right, up.
   Kinds: ok = printed by Kubota or on its part list, est = estimate, clash = the sources don't agree, none = nothing found. */
(() => {
  const NS = "http://www.w3.org/2000/svg", R = 248, ORDER = ["rest", "joy", "travel"];
  const SETS = {
    rest: {
      view: "rest", keep: /^kit\.(arm|boom)\.saddle$/, pad: true, next: "Next: the joystick", name: "Sizes at the wrist rest",
      card: { title: "Wrist rest sizes", text: "The two bolts belong to the soft pad and point down, so they come off with it. Our bracket has two bolts of its own now. Measure the plate before you print it.", brief: "The bolts come off with the pad, so our bracket has its own. Measure the plate before you print.", source: "Nothing was measured on a real machine. Tap a label to see where it comes from." },
      dims: [
        { a: [-127, R - 58, 1338], b: [-181, R - 58, 1338], from: [[-127, R, 1338], [-181, R, 1338]] },
        { a: [-222, R - 24.8, 1338], b: [-222, R + 24.8, 1338], from: [[-206, R - 24.8, 1338], [-206, R + 24.8, 1338]] },
      ],
      tags: [
        { title: "54 mm between bolts", kind: "clash", is: "Sources clash", text: "54 mm is our estimate. In Kubota's parts drawing the bolts are about 1.4 times the plate's width apart, so 54 mm and a 50 mm plate can't both be right.", p: [-154, R - 58, 1338], to: [.2, -1] },
        { title: "Plate 50 mm wide", kind: "clash", is: "Sources clash", text: "50 mm is our estimate. If the bolts really are 54 mm apart, the drawing makes the plate about 38 mm wide. If the plate is 50, the bolts are about 71 apart.", p: [-222, R, 1338], to: [-1, .3] },
        { title: "Bolts of the pad, M8", kind: "ok", is: "From Kubota's parts list", text: "They are part of the pad, not of the machine. M8 is read from Kubota's part number, not from a printed size.", p: [-181, R, 1326], pad: true, to: [-1, -.3] },
        { title: "Two bolts of our own", kind: "none", is: "Length still open", text: "New in 7.3. They hold the bracket on the plate once the pad is off. Their length waits for the plate's thickness.", p: [-127, R, 1357], to: [1, -.5] },
        { title: "Four holes, two bolts", kind: "est", is: "From Kubota's drawing", text: "The rest can probably sit at two heights. How far apart they are isn't known, so write down which holes are used.", p: [-74, R + 12, 1288], to: [1, .3] },
        { title: "Plate 6 mm thick", kind: "none", is: "No size found, a guess", text: "We found no figure for the thickness. It is drawn 6 mm thick.", p: [-100, R + 24.8, 1335], to: [-.3, 1] },
      ],
    },
    joy: {
      view: "joy", keep: /^$/, next: "Next: the travel levers", name: "Sizes at the joystick", lean: true,
      card: { title: "Joystick sizes", text: "Our ring has to sit square on this handle. The sources don't agree on how far it leans, so measure that before you print the ring.", brief: "The sources don't agree on the lean. Measure it before you print the ring.", source: "Nothing was measured on a real machine. Tap a label to see where it comes from." },
      dims: [{ a: "wl", b: "wr", from: [] }],
      tags: [
        { title: "36 mm across", kind: "est", is: "Estimate", text: "A parts seller's photo gives about 33 to 38 mm, so our ring fits.", p: "across", to: [1, .35] },
        { title: "Leans 20 degrees", kind: "clash", is: "Sources clash", text: "20 degrees is read from Kubota's photos of whole machines. The model and our ring use it.", p: "lean20", to: [1, -.4] },
        { title: "Or 10 or less", kind: "clash", is: "Sources clash", text: "A parts seller's photo of the lever suggests 10 degrees or less, seen from one side.", p: "lean10", to: [-1, -.4] },
        { title: "40 mm front to back", kind: "none", is: "No size found", text: "40 mm is traced from Kubota's drawing. We found no figure for it.", p: "depth", to: [-1, .2] },
        { title: "Rubber boot 105 mm tall", kind: "none", is: "No size found", text: "About 105 mm is traced from Kubota's drawing. We found no figure for it.", p: [30, R + 26, 1282], to: [-1, .6] },
      ],
    },
    travel: {
      view: "tracks", keep: /^kit\.travel[LR]\.cuff$/, next: "Next: the wrist rests", name: "Sizes at the travel levers",
      card: { title: "Travel lever sizes", text: "Our two clamps have room at 50 mm and at 55 mm. The tube is a guess, so print one clamp first and try it.", brief: "The clamps have room at 50 and at 55 mm. Print one first and try it.", source: "Nothing was measured on a real machine. Tap a label to see where it comes from." },
      dims: [
        { a: [345, -95, 905], b: [345, -45, 905], from: [[345, -95, 880], [345, -45, 880]] },
        { a: [345, -106, 850], b: [345, -84, 850], from: [] },
        { a: [137, 0, 1385], b: [287, 0, 1385], from: [], mid: [212, -45, 1385] },
      ],
      tags: [
        { title: "50 mm apart", kind: "est", is: "Estimate", text: "Kubota's parts drawing suggests about 55 mm, if the tube is 22 mm thick. The clamps still pass each other at 55.", p: [345, -45, 905], to: [-1, .1] },
        { title: "Tube 22 mm thick", kind: "none", is: "No size found, a guess", text: "We found no figure for the tube. Print one clamp first and try it.", p: [345, -106, 850], to: [1, .3] },
        { title: "75 mm each way", kind: "ok", is: "Printed by Kubota", text: "How far each lever moves at its grip, forward and back. This one comes from Kubota's own manual.", p: [212, 0, 1385], to: [-1, -.2] },
        { title: "Seat to levers", kind: "none", is: "No size found", text: "The model has about 365 mm from the orange wall under the seat to the levers. We found no figure for it, nor for the seat's width.", p: [330, -95, 960], to: [1, -.4] },
      ],
    },
  };
  const VIEW = {}; for (const k of ORDER) VIEW[SETS[k].view] = k;

  function start(app) {
    const { stage, m, look } = app, up = m.rig.nodes.Upper.pivot, V = m.nodes.Upper.position.constructor, $ = i => document.getElementById(i), view = $("view"), card = $("card");
    const loc = ([f, r, u]) => [f / 1000 - up[0], u / 1000 - up[1], r / 1000 - up[2]];
    // the handle: where it begins on the boot, and its possible directions
    const o = [17.5, R, 1321.5], way = side => { const v = [.4323, -Math.tan(side * Math.PI / 180) * .8515, .8515], n = Math.hypot(...v); return v.map(x => x / n); };
    const on = (d, t, w = 0, v = 0) => [o[0] + d[0] * t + v * .892, o[1] + d[1] * t + w, o[2] + d[2] * t - v * .453];
    const d20 = way(19.2), d10 = way(10), d0 = way(0), P = { wl: on(d20, 20, -18.4), wr: on(d20, 20, 18.4), across: on(d20, 20, -18.4), lean20: on(d20, 176), lean10: on(d10, 176), depth: on(d20, 34, 12, 20) };
    SETS.rest.clear = [-200, -165, -127, -90].flatMap(f => [[f, R - 10, 1358], [f, R + 24, 1310], [f, R - 20, 1470], [f, R + 25, 1500]]); SETS.joy.clear = [10, 40, 70, 100].map(t => on(d20, t)).concat([1240, 1265, 1290].flatMap(u => [[20, R - 35, u], [20, R + 35, u]]));
    SETS.travel.clear = [860, 905, 950, 985, 1010].flatMap(u => [[345, -95, u], [345, -45, u]]).concat([1300, 1340, 1380].flatMap(u => [[230, -95, u], [230, -45, u]]));
    const pt = p => typeof p === "string" ? P[p] : p;

    const svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "gauge-lines"); svg.setAttribute("aria-hidden", "true"); view.insertBefore(svg, $("leads"));
    for (const k of ORDER) {
      const s = SETS[k], ul = s.ul = document.createElement("ul"); ul.className = "gauges"; ul.setAttribute("aria-label", s.name); view.insertBefore(ul, $("wire"));
      s.list = s.tags.map(x => {
        const li = document.createElement("li"), b = document.createElement("button"), t = document.createElement("b"), i = document.createElement("span");
        b.type = "button"; b.dataset.kind = x.kind; t.textContent = x.title; i.textContent = x.is; b.append(t, i); li.append(b); ul.append(li);
        b.addEventListener("click", () => { tell(k, x); }); return { ...x, p: pt(x.p), li, b, at: null };
      });
    }
    let now = null, lift = 0, grown = 0, still = 0, last = "";
    const pads = ["WristPadL", "WristPadR"].map(n => m.nodes[n]).filter(Boolean), seats = pads.map(n => n.position.clone());
    for (const n of pads) n.visible = false;

    const v = new V(), flat = p => { v.set(...loc(p)).applyMatrix4(m.nodes.Upper.matrixWorld).project(stage.C); return [(v.x + 1) / 2 * stage.w, (1 - v.y) / 2 * stage.h, v.z < 1]; };
    const line = (a, b, c = "") => `<path class="${c}" d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}"/>`, two = (a, b, c = "") => line(a, b, "under " + c) + line(a, b, c), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const hit = (a, b, g = 0) => Math.max(0, Math.min(a.r, b.r + g) - Math.max(a.l, b.l - g)) * Math.max(0, Math.min(a.b, b.b + g) - Math.max(a.t, b.t - g));
    const rect = e => { const a = e.getBoundingClientRect(), q = view.getBoundingClientRect(); return { l: a.left - q.left, r: a.right - q.left, t: a.top - q.top, b: a.bottom - q.top }; };
    // each label looks for a free spot near its point: off the card, the keys, the other labels and the sizes themselves
    function arrange(s) {
      const W = stage.w, H = stage.h, small = W < 560, busy = []; if (!card.hidden) busy.push(rect(card)); for (const e of [$("extra"), ...view.querySelectorAll(".tools, .halt")]) if (e.offsetWidth) busy.push(rect(e));
      const pts = s.list.map(x => flat(x.p)); for (const x of s.list) { x.li.hidden = false; x.w = x.b.offsetWidth; x.h = x.b.offsetHeight; }
      const dots = pts.map(q => ({ l: q[0] - 9, r: q[0] + 9, t: q[1] - 9, b: q[1] + 9 })); for (const d of s.dims) for (const t of [0, .5, 1]) { const q = mix(flat(pt(d.a)), flat(pt(d.b)), t); dots.push({ l: q[0] - 7, r: q[0] + 7, t: q[1] - 7, b: q[1] + 7 }); }
      for (const p of s.clear) { const q = flat(p), g = small ? 9 : 16; dots.push({ l: q[0] - g, r: q[0] + g, t: q[1] - g, b: q[1] + g }); }
      const put = [];
      s.list.forEach((x, i) => {
        const [px, py, front] = pts[i]; let best = null;
        if (front && px > 4 && px < W - 4 && py > 4 && py < H - 4) for (const far of small ? [26, 48, 76, 112, 160] : [40, 66, 100, 150, 220]) for (let a = 0; a < 16; a++) {
          const c = Math.cos(a * Math.PI / 8), z = Math.sin(a * Math.PI / 8), cx = px + c * (far + x.w / 2), cy = py + z * (far * .8 + x.h / 2), n = Math.hypot(...x.to), b = { l: cx - x.w / 2, r: cx + x.w / 2, t: cy - x.h / 2, b: cy + x.h / 2 };
          if (b.l < 8 || b.r > W - 8 || b.t < 8 || b.b > H - 8) continue;
          let cost = far * .55 + 46 * (1 - (c * x.to[0] + z * x.to[1]) / n); for (const q of busy) cost += hit(b, q, 6) * 5; for (const q of put) cost += hit(b, q, 6) * 5; for (const q of dots) cost += hit(b, q) * .8;
          for (const q of put) if (cross([px, py], [cx, cy], q.p, q.c)) cost += 90;
          if (!best || cost < best.cost) best = { ...b, cost, p: [px, py], c: [cx, cy] };
        }
        if (best && best.cost < 900) { put.push(best); x.at = [best.c[0] - px, best.c[1] - py]; } else x.at = null;
      });
    }
    const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), cross = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
    function draw() {
      if (!now) return;
      const s = SETS[now]; let h = "";
      if (s.pad) for (const y of s.list) if (y.pad) y.p = [-181, R, 1326 + 118 * lift];
      for (const d of s.dims) {
        const a = flat(pt(d.a)), b = flat(pt(d.b)); if (!a[2] || !b[2]) continue;
        const e = mix(a, b, grown), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * 7, ny = (b[0] - a[0]) / L * 7, tick = q => two([q[0] - nx, q[1] - ny], [q[0] + nx, q[1] + ny]);
        for (const q of d.from) { const f = flat(q), to = q === d.from[0] ? a : b; h += two(f, mix(f, to, grown), "thin"); }
        if (d.mid) { const c = mix(a, b, .5); h += two(flat(d.mid), c, "thin") + tick(c); }
        h += two(a, e) + tick(a) + tick(e);
      }
      if (s.pad && lift > .05) for (const f of [-127, -181]) h += two(flat([f, R, 1362]), flat([f, R, 1321 + 118 * lift]), "dash");
      if (s.lean) { const a = flat(on(d0, -6)), t = flat(on(d0, 168)); h += two(a, mix(a, t, grown), "thin dash"); for (const [d, c] of [[d20, ""], [d10, "dash"]]) { const e = flat(on(d, 176)), z = flat(on(d, -6)); h += two(z, mix(z, e, grown), c); } }
      // labels keep their place while the picture moves and settle again once it rests
      const C = stage.C, key = [...C.position.toArray(), ...C.quaternion.toArray().map(x => x * 3), stage.w, stage.h, lift, card.hidden, card.offsetHeight].map(x => typeof x === "number" ? x.toFixed(3) : x).join();
      if (key !== last) { last = key; clearTimeout(still); still = setTimeout(() => { if (now) { arrange(SETS[now]); draw(); SETS[now].ul.classList.add("on"); } }, 90); }
      for (const x of s.list) {
        const q = flat(x.p), ok = !!x.at && q[2]; x.li.hidden = !ok; if (!ok) continue;
        const cx = Math.max(6 + x.w / 2, Math.min(stage.w - 6 - x.w / 2, q[0] + x.at[0])), cy = Math.max(6 + x.h / 2, Math.min(stage.h - 6 - x.h / 2, q[1] + x.at[1]));
        x.li.style.transform = `translate(${(cx - x.w / 2).toFixed(1)}px, ${(cy - x.h / 2).toFixed(1)}px)`;
        if (s.ul.classList.contains("on")) { const ex = Math.max(cx - x.w / 2, Math.min(cx + x.w / 2, q[0])), ey = Math.max(cy - x.h / 2, Math.min(cy + x.h / 2, q[1])); h += line([ex, ey], q, "lead under") + line([ex, ey], q, "lead") + `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="3.6"/>`; }
      }
      svg.innerHTML = h;
    }
    stage.hooks.unshift(draw);

    function tell(k, x) {
      const s = SETS[k], nx = SETS[ORDER[(ORDER.indexOf(k) + 1) % ORDER.length]];
      look.tell(x ? { title: x.title, text: x.text, source: x.is === "Sources clash" ? "The sources don't agree" : x.is, act: [s.next, nx.view] } : { ...s.card, act: [s.next, nx.view] }, "sizes");
      card.querySelector(".act").innerHTML = s.next.replace(/^(\w+)(.*)$/, "$1<span>$2</span>"); card.querySelector(".act").onclick = () => look.go(nx.view);
      for (const y of s.list) y.b.setAttribute("aria-pressed", x?.title === y.title); stage.wake(true);
    }
    function kit(keep) {
      m.explode(keep ? .0011 : 0);
      for (const n in m.nodes) if (n.startsWith("kit.")) m.nodes[n].visible = !keep || keep.test(n);
    }
    function pad(k) { lift = k; pads.forEach((n, i) => { n.position.copy(seats[i]); n.position.y += .118 * k; }); stage.shade = true; }
    function show(k) {
      const was = now; if (was === k) { if (k) tell(k); return; }
      if (was) SETS[was].ul.classList.remove("on");
      if (k && !was && app.extra.want?.oil) app.extra.oil(false, true);
      now = k; last = ""; for (const n of pads) n.visible = k === "rest";
      if (k) {
        kit(SETS[k].keep); grown = app.still ? 1 : 0; pad(k === "rest" && app.still ? 1 : 0); svg.classList.add("on");
        for (const x of SETS[k].list) x.at = null;
        if (!app.still) stage.run("sizes", 2.1, x => { const e = Math.max(0, Math.min(1, (x - .45) / .55)), z = e * e * (3 - 2 * e); grown = z; if (k === "rest" && now === "rest") pad(z); draw(); });
        tell(k);
      } else { kit(null); pad(0); svg.innerHTML = ""; svg.classList.remove("on"); if (look.told === "sizes") look.drop(); }
      stage.shade = true; stage.wake(true);
    }
    const went = look.went, tab = $("views").querySelector('[data-view="rest"]');
    look.went = (to, from) => { if (!VIEW[to]) show(null); went(to, from); if (VIEW[to]) show(VIEW[to]); tab.setAttribute("aria-pressed", !!VIEW[to]); if (VIEW[to] && to !== "rest") tab.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" }); };
    const link = $("see-sizes");
    if (link) { link.hidden = false; link.addEventListener("click", () => { look.go("rest"); $("work").scrollIntoView({ behavior: app.still ? "instant" : "smooth" }); card.querySelector(".shut").focus({ preventScroll: true }); }); }
    const q = new URLSearchParams(location.search).get("sizes"); if (SETS[q]) look.go(SETS[q].view);
  }
  const wait = () => globalThis.U17?.extra?.tags && globalThis.U17.watch ? start(globalThis.U17) : setTimeout(wait, 120); wait();
})();
