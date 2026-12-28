// The brick models page. It reads models.json, so a new model needs a new entry there and its own folder under models/, and no change here.
// A model with "base" keeps its folder at that address (the first five animals). Without "files" it is for playing only and shows its "note" and "link".
// One viewer for all of them: turn, zoom, tap a piece, build it, take it apart, or go one piece at a time.
import * as THREE from 'https://duetright-brick-models.netlify.app/v1/lib/three.module.min.js'
import { RoomEnvironment } from 'https://duetright-brick-models.netlify.app/v1/lib/RoomEnvironment.js'
import { toCreasedNormals } from 'https://duetright-brick-models.netlify.app/v1/lib/BufferGeometryUtils.js'

const at = f => new URL(f, import.meta.url).href, $ = id => document.getElementById(id), home = (m, f) => at(`${m.base || ''}models/${m.key}/${f}`)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, soft = u => u * u * (3 - 2 * u)
const get = async f => { const r = await fetch(at(f)); if (!r.ok) throw new Error(f + ' ' + r.status); return r.json() }
const calm = () => document.documentElement.classList.contains('motion-off') || matchMedia('(prefers-reduced-motion: reduce)').matches
const stage = $('bm-stage'), canvas = $('bm-view'), line = $('bm-line'), slide = $('bm-slide'), preview = document.documentElement.hasAttribute('data-preview')
const HOME = { yaw: .5, tilt: .36, zoom: 1 }

start().catch(e => { console.error(e); line.textContent = 'The 3D can’t be shown in this browser. The files below still work.' })

async function start() {
  const list = await get('models.json'), shapes = {}
  // ---- the cards to pick from
  $('bm-pick').innerHTML = ''
  for (const m of list) {
    const b = document.createElement('button'), i = new Image(), s = document.createElement('span')
    b.type = 'button'; b.dataset.key = m.key; i.src = home(m, 'poster.webp'); i.alt = ''; i.width = 320; i.height = 240; s.textContent = m.short || m.name
    b.append(i, s); b.onclick = () => { pick(m.key); try { history.replaceState(null, '', '#' + m.key) } catch { } }; $('bm-pick').append(b)
  }

  const get3d = document.querySelector('.bm-get'), note = document.createElement('p'); note.hidden = true; note.style.marginTop = 'auto'; get3d.after(note)

  // ---- light
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 10, 6000)
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .38; pm.dispose()
  const lamp = new THREE.DirectionalLight('#fff3df', 1.9), back = new THREE.DirectionalLight('#e3f4f6', .8); back.position.set(200, 180, -320)
  lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.radius = 5; lamp.shadow.bias = -.0004; lamp.shadow.normalBias = .35; lamp.position.set(-190, 330, 210)
  Object.assign(lamp.shadow.camera, { left: -300, right: 300, top: 300, bottom: -300, near: 20, far: 1000 })
  const table = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.ShadowMaterial({ color: '#0f3438', opacity: .28 })); table.rotation.x = -Math.PI / 2; table.position.y = -.05; table.receiveShadow = true
  scene.add(new THREE.HemisphereLight('#ffffff', '#7fb0ae', .85), lamp, back, table)

  let model = null, pieces = [], N = 0, wide = 100, root = null
  let n = 0, goal = 0, playing = false, dirty = true, last = 0, chosen = -1, sound = true, audio = null, job = 0, seen = true
  const look = { ...HOME }, now = { ...HOME, away: 0 }

  function unpack(s, T) { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new T(a.buffer) }
  function solid(g, made, color, i, turn, clear) {
    const c = new THREE.Color(color), mesh = new THREE.Mesh(made.solid, new THREE.MeshStandardMaterial({ color: c, roughness: .45, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...(clear && { transparent: true, opacity: .42, roughness: .12, depthWrite: false }) }))
    const edge = new THREE.LineSegments(made.edge, new THREE.LineBasicMaterial({ color: c.getHSL({}).l < .3 ? '#7c878e' : c.clone().multiplyScalar(.5), transparent: true, opacity: .4 }))
    mesh.rotation.y = edge.rotation.y = turn; mesh.castShadow = mesh.receiveShadow = !clear; mesh.userData.i = i; edge.raycast = () => { }; g.add(mesh, edge)
  }
  function build(m, data) {
    const ready = {}
    if (root) { root.traverse(o => { o.geometry?.dispose(); o.material?.dispose() }); scene.remove(root) }
    root = new THREE.Group(); scene.add(root)
    pieces = data.pieces.map((p, i) => {
      const g = new THREE.Group(), turn = (p.turn || 0) * Math.PI / 2
      for (const q of p.parts || [{ ...data.shapes[p.shape], color: p.color }]) {
        const same = p.shape && ready[p.shape]     // bricks of one kind share their shape
        if (same) { solid(g, same, q.color, i, turn, p.clear); continue }
        const raw = unpack(q.v, Int16Array), v = new Float32Array(raw.length)
        for (let k = 0; k < v.length; k += 3) { v[k] = raw[k] / 200; v[k + 1] = raw[k + 2] / 200; v[k + 2] = -raw[k + 1] / 200 }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(v, 3)); geo.setIndex(new THREE.BufferAttribute(unpack(q.t, Uint16Array), 1))
        const made = { solid: toCreasedNormals(geo, .6), edge: new THREE.EdgesGeometry(geo, 28) }; geo.dispose(); if (p.shape) ready[p.shape] = made
        solid(g, made, q.color, i, turn, p.clear)
      }
      root.add(g)
      const s = [0, 1, 2].map(k => p.box[k + 3] - p.box[k]); return { ...p, i, g, s, r: Math.hypot(s[0], s[1]) / 2, u: 1, pop: 0 }
    })
    N = pieces.length; wide = 0
    const all = [0, 1, 2, 3, 4, 5].map(k => Math[k < 3 ? 'min' : 'max'](...pieces.map(p => p.box[k]))); model = { ...m, all, mid: [(all[0] + all[3]) / 2, (all[1] + all[4]) / 2] }
    // taken apart, the pieces lie in rings around the base, in building order: one ring for a few pieces, more for many
    const rest = pieces.slice(1), b = pieces[0], c = [(b.box[0] + b.box[3]) / 2, (b.box[1] + b.box[4]) / 2]; b.lay = b.at
    let inner = b.r + 4, from = 0
    while (from < rest.length) {
      const left = rest.slice(from), big = N > 30
      let gap = 0, take, w, d
      for (; ; gap += 2) {
        let sum = 0; take = 0; w = []; d = []
        for (const p of left) { const q = inner + gap + p.r, a = 2 * Math.asin(Math.min(1, (p.r + 1.5) / q)); if (sum + a > 2 * Math.PI) break; sum += a; w.push(a); d.push(q); take++ }
        if (take === left.length || big) break
      }
      const spare = (2 * Math.PI - w.reduce((a, c) => a + c, 0)) / take; let a = -Math.PI * .85
      for (let i = 0; i < take; i++) { const p = left[i]; a += w[i] / 2 + spare / 2; p.lay = [c[0] + Math.cos(a) * d[i], c[1] + Math.sin(a) * d[i], p.s[2] / 2]; a += w[i] / 2 + spare / 2 }
      inner += gap + 2 * Math.max(...left.slice(0, take).map(p => p.r)) + 3; from += take
    }
    const q = Math.max(300, inner * 1.05); lamp.position.set(-190, 330, 210).multiplyScalar(q / 300); Object.assign(lamp.shadow.camera, { left: -q, right: q, top: q, bottom: -q, far: q * 3.4 }); lamp.shadow.camera.updateProjectionMatrix()
  }

  // ---- where a piece is: 0 on the table, 1 in place. First over in an arc, then straight in
  function place(p) {
    const u = p.u, c = p.at, L = Math.hypot(...p.come), way = p.come.map(k => k / L), o = [0, 0, 0], top = model.all[5]
    if (u > .62) { const k = 1 - (1 - clamp((u - .62) / .38, 0, 1)) ** 2; for (let i = 0; i < 3; i++) o[i] = c[i] + way[i] * 34 * (1 - k) }
    else { const v = soft(u / .62), go = soft(clamp((v - .1) / .9, 0, 1)); for (let i = 0; i < 3; i++) o[i] = mix(p.lay[i], c[i] + way[i] * 34, i < 2 ? go : v); o[2] += Math.sin(v * Math.PI) * Math.max(top * .55, 30) }
    const pop = soft(p.pop) * 16; p.g.position.set(o[0] + way[0] * pop, o[2] + way[2] * pop, -(o[1] + way[1] * pop))
  }
  function shoot() {                               // the whole model, and every piece that lies beside it, fits in the picture
    const s = Math.sin(now.tilt), c = Math.cos(now.tilt), sy = Math.sin(now.yaw), cy = Math.cos(now.yaw), T = Math.tan(camera.fov / 2 * Math.PI / 180), pts = [], [mx, my] = model.mid
    for (const p of pieces) { const w = 1 - p.u; for (let i = 0; i < 8; i++) {
      const X = (mix(p.at[0], p.lay[0], w) + (i & 1 ? .5 : -.5) * p.s[0]) - mx, Z = -((mix(p.at[1], p.lay[1], w) + (i & 2 ? .5 : -.5) * p.s[1]) - my), Y = mix(p.at[2], p.lay[2], w) + (i & 4 ? .5 : -.5) * p.s[2]
      pts.push([X * cy - Z * sy, Y, X * sy + Z * cy]) } }
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, r = Math.hypot(model.all[3] - model.all[0], model.all[4] - model.all[1]) / 2 * .8; pts.push([Math.cos(a) * r, 0, Math.sin(a) * r]) }
    let aim = model.all[5] / 2, ax = 0, far = 500
    for (let k = 0; k < 4; k++) {
      const span = d => { let hi = -9, lo = 9, l = 9, r = -9; for (const [x, y, z] of pts) { const h = y - aim, dep = Math.max(1, d - (h * s + z * c)), up = (h * c - z * s) / (dep * T), w = (x - ax) / (dep * T * camera.aspect); hi = Math.max(hi, up); lo = Math.min(lo, up); l = Math.min(l, w); r = Math.max(r, w) } return [Math.max(hi, -lo, r, -l), hi, lo, l, r] }
      let a = 60, b = 4000; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (span(m)[0] > .86) a = m; else b = m }
      far = b; if (k < 3) { const [, hi, lo, l, r] = span(far); aim += (hi + lo) / 2 * far * T / c * .8; ax += (l + r) / 2 * far * T * camera.aspect * .9 }
    }
    const d = far / now.zoom, X = mx + ax * cy, Z = -my - ax * sy
    camera.position.set(X + sy * c * d, aim + s * d, Z + cy * c * d); camera.lookAt(X, aim, Z)
  }
  function size() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true }

  // ---- one step of the clock
  function tick(ms) {
    requestAnimationFrame(tick); const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; if (!model || !seen) return
    if (playing && n >= goal - 1e-4) { if (goal < N) goal++; else { playing = false; finish() } }
    if (n !== goal) { const was = n, many = N > 30, v = Math.abs(goal - n) > 1.5 ? N / 1.6 : 1 / (calm() ? .01 : playing && many ? .3 : 1.05); n = n < goal ? Math.min(goal, n + dt * v) : Math.max(goal, n - dt * Math.max(9, N / 1.6)); if (Math.floor(n + 1e-6) > Math.floor(was + 1e-6)) click(); if (n === goal) { tell(); buttons() } dirty = true }
    let moving = false
    for (const p of pieces) { p.u = clamp(n - p.i, 0, 1); const w = p.i === chosen ? 1 : 0; if (p.pop !== w) { p.pop = calm() ? w : p.pop < w ? Math.min(w, p.pop + dt * 4) : Math.max(w, p.pop - dt * 4); moving = true } }
    for (const k of ['yaw', 'tilt', 'zoom']) { const d = look[k] - now[k]; if (Math.abs(d) > 1e-4) { now[k] = calm() ? look[k] : now[k] + d * Math.min(1, dt * 9); moving = true } else now[k] = look[k] }
    if (dirty || moving) { dirty = false; for (const p of pieces) place(p); shoot(); renderer.render(scene, camera) }
  }

  // ---- words and buttons
  const step = k => { const p = pieces[k - 1]; return `${k} of ${N}: ${p.name}. ${p.how}` }
  function tell() { if (chosen >= 0) { const p = pieces[chosen]; line.textContent = `${p.name}. ${p.fact || p.how}`; return } line.textContent = goal >= N ? `${N} pieces. Tap one to see what it is.` : goal <= 1 ? `The ${N} pieces, in building order. Press Build it.` : step(Math.round(goal)) }
  function buttons() { slide.value = Math.round(goal); slide.setAttribute('aria-valuetext', goal >= N ? 'Finished' : step(Math.max(1, Math.round(goal)))); $('bm-build').lastChild.textContent = playing ? 'Pause' : 'Build it'; $('bm-build').classList.toggle('on', playing); $('bm-back').disabled = goal <= 1; $('bm-next').disabled = goal >= N; $('bm-apart').textContent = goal <= 1 ? 'Put it together' : 'Take it apart' }
  function finish() { buttons(); tell() }
  function to(k, play = false) { chosen = -1; playing = play; goal = clamp(k, 1, N); if (goal > n && goal - n < 1.01) line.textContent = step(goal); buttons(); if (n === goal) tell(); dirty = true }
  function click() {
    if (!sound) return
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume()
      const t = audio.currentTime, len = Math.round(audio.sampleRate * .05), b = audio.createBuffer(1, len, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / len * 9)
      const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 2100 + Math.random() * 500; f.Q.value = 1.4; g.gain.value = .5; s.connect(f).connect(g).connect(audio.destination); s.start(t)
      const o = audio.createOscillator(), h = audio.createGain(); o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(170, t + .05); h.gain.setValueAtTime(.16, t); h.gain.exponentialRampToValueAtTime(.001, t + .07); o.connect(h).connect(audio.destination); o.start(t); o.stop(t + .08)
    } catch { }
  }

  // ---- choose a model: the 3D, the facts and the files change together
  async function pick(key) {
    const m = list.find(q => q.key === key) || list[0], mine = ++job
    for (const b of $('bm-pick').children) { b.setAttribute('aria-pressed', b.dataset.key === m.key); if (b.dataset.key === m.key) { const p = $('bm-pick'); p.scrollLeft = b.offsetLeft - p.offsetLeft - (p.clientWidth - b.offsetWidth) / 2 } }
    $('bm-name').textContent = m.name; $('bm-about').textContent = m.line
    $('bm-facts').innerHTML = ''; for (const [a, b] of [['Pieces', m.pieces], ['Size', `${m.inches.join(' × ')} in`], ['Colors', m.colors.join(', ')], ...(m.files ? [['Filament', `about ${m.grams} g of PLA`], ['Printing', `about ${m.time} on a Bambu Lab P1S`]] : [])]) { const d = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = a; v.textContent = b; d.append(t, v); $('bm-facts').append(d) }
    get3d.hidden = !m.files; note.hidden = !!m.files; note.textContent = m.note || ''
    if (m.link) { const a = document.createElement('a'); a.href = m.link[1]; a.textContent = m.link[0]; note.append(' ', a) }
    for (const f of m.files || []) { const a = $('bm-' + f.kind); a.href = home(m, f.file); a.setAttribute('download', f.file); a.querySelector('small').textContent = f.kind === '3mf' ? `Bambu Studio project, ${f.size}` : `STL, one file per ${m.pieces > 30 ? 'shape' : 'piece'}, ${f.size}` }
    $('bm-got').textContent = ''; canvas.setAttribute('aria-label', `${m.name}, a 3D brick model. The arrow keys turn it, plus and minus zoom.`)
    line.textContent = 'Unpacking the bricks'
    try { shapes[m.key] ||= await get(home(m, 'model.json')) } catch (e) { if (mine === job) line.textContent = 'This model did not load. Please try again.'; return }
    if (mine !== job) return
    build(m, shapes[m.key]); slide.max = N; n = goal = N; playing = false; chosen = -1; Object.assign(look, HOME); Object.assign(now, HOME); stage.classList.add('ready'); for (const b of document.querySelectorAll('.bm-row button,.bm-row input,#bm-build')) b.disabled = false
    finish(); dirty = true
  }

  $('bm-build').onclick = () => { if (playing) { playing = false; goal = clamp(Math.ceil(n), 1, N); buttons(); return } if (goal >= N) { n = 1; goal = 1 } to(goal + 1, true) }
  $('bm-apart').onclick = () => goal <= 1 ? to(N) : to(1)
  $('bm-back').onclick = () => to(Math.round(goal) - 1); $('bm-next').onclick = () => to(Math.round(goal) + 1)
  slide.oninput = () => { to(+slide.value); n = goal; tell() }
  $('bm-reset').onclick = () => { to(N); n = N; Object.assign(look, HOME); tell(); dirty = true }
  $('bm-minus').onclick = () => { look.zoom = clamp(look.zoom / 1.25, .6, 4) }; $('bm-plus').onclick = () => { look.zoom = clamp(look.zoom * 1.25, .6, 4) }
  $('bm-left').onclick = () => { look.yaw += .5 }; $('bm-right').onclick = () => { look.yaw -= .5 }
  $('bm-sound').onclick = e => { sound = !sound; e.currentTarget.setAttribute('aria-pressed', sound); e.currentTarget.textContent = sound ? 'Sound on' : 'Sound off' }
  for (const k of ['3mf', 'stl']) $('bm-' + k).addEventListener('click', e => { if (preview) { e.preventDefault(); $('bm-got').textContent = 'This is a preview. The download works once the page is on our website.' } else $('bm-got').textContent = 'Your download has started.' })

  // ---- the hand: drag to turn, pinch or Ctrl and scroll to zoom, tap a piece
  const down = new Map(); let gone = 0, gap = 0
  canvas.addEventListener('pointerdown', e => { down.set(e.pointerId, [e.clientX, e.clientY]); gone = down.size > 1 ? 99 : 0; gap = 0; try { canvas.setPointerCapture(e.pointerId) } catch { } })
  canvas.addEventListener('pointermove', e => {
    const p = down.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; down.set(e.pointerId, [e.clientX, e.clientY]); gone += Math.abs(dx) + Math.abs(dy)
    if (down.size === 1) { look.yaw -= dx * .008; look.tilt = clamp(look.tilt + dy * .006, .05, 1.45) }
    else { const [a, b] = [...down.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) look.zoom = clamp(look.zoom * g / gap, .6, 4); gap = g }
  })
  const up = e => { if (down.delete(e.pointerId) && e.type === 'pointerup' && gone < 7 && model) tap(e) }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up)
  const ray = new THREE.Raycaster()
  function tap(e) { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera); const hit = ray.intersectObjects(root.children, true)[0]; playing = false; goal = clamp(Math.round(n), 1, N); chosen = hit && hit.object.userData.i !== chosen ? hit.object.userData.i : -1; if (chosen >= 0) click(); buttons(); tell(); dirty = true }
  canvas.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); look.zoom = clamp(look.zoom * Math.exp(-e.deltaY * .004), .6, 4) }, { passive: false })
  canvas.addEventListener('keydown', e => { const k = { ArrowLeft: () => look.yaw += .2, ArrowRight: () => look.yaw -= .2, ArrowUp: () => look.tilt = clamp(look.tilt + .12, .05, 1.45), ArrowDown: () => look.tilt = clamp(look.tilt - .12, .05, 1.45), '+': () => look.zoom = clamp(look.zoom * 1.15, .6, 4), '=': () => look.zoom = clamp(look.zoom * 1.15, .6, 4), '-': () => look.zoom = clamp(look.zoom / 1.15, .6, 4) }[e.key]; if (k) { e.preventDefault(); k() } })

  new ResizeObserver(size).observe(stage); new IntersectionObserver(q => { seen = q[0].isIntersecting; dirty = true }).observe(stage); size()
  addEventListener('hashchange', () => { const k = location.hash.slice(1); if (list.some(m => m.key === k)) pick(k) })
  requestAnimationFrame(tick)
  window.brickModels = { list, pick, to: k => { to(k); n = goal; tell(); dirty = true }, set: v => { Object.assign(look, v); Object.assign(now, v); dirty = true } }
  await pick(location.hash.slice(1))
}
