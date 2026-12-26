// The gallery: cards, search and the stage. MODELS comes from models.js.
import './models.js'
import * as T from './lib/three.module.min.js'
import { OrbitControls } from './lib/addons/controls/OrbitControls.js'
import { GLTFLoader } from './lib/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from './lib/addons/environments/RoomEnvironment.js'

const HERE = new URL('.', import.meta.url).href               // pictures and models sit beside this file, wherever it is hosted
const MODELS = window.MODELS, $ = i => document.getElementById(i), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e }
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, TOPICS = [...new Set(MODELS.map(m => m.topic))], FIRST = 'brick-orca'
let topic = '', query = '', now = '', job = 0

// ---- topics, search and cards
const tabs = [['', 'All ' + MODELS.length], ...TOPICS.map(t => [t, t])].map(([v, l]) => {
  const b = el('button', { textContent: l }); b.dataset.v = v; b.onclick = () => { topic = v; draw() }; return b })
$('topics').append(...tabs)
function draw() {
  tabs.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === topic))
  const q = query.toLowerCase().split(/\s+/).filter(Boolean), hit = m => q.every(w => [m.name, m.topic, m.sub, m.what].join(' ').toLowerCase().includes(w))
  const parts = TOPICS.filter(t => !topic || t === topic).map(t => {
    const ms = MODELS.filter(m => m.topic === t && hit(m))
    return ms.length && el('section', {}, el('h2', { textContent: t }), el('div', { className: 'cards' }, ...ms.map(card))) }).filter(Boolean)
  $('grid').replaceChildren(...(parts.length ? parts : [el('p', { textContent: 'No model matches that search.' })])); mark()
}
function card(m) {
  const b = el('button', { className: 'amc' }, el('img', { src: HERE + 'p/' + m.slug + '.jpg', alt: '', loading: 'lazy' }), el('b', { textContent: m.name }), el('span', { textContent: m.sub }))
  b.dataset.s = m.slug
  b.onclick = () => { if (location.hash.slice(1) === m.slug) show(m.slug); else location.hash = m.slug; $('stage').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }) }
  return b
}
const mark = () => document.querySelectorAll('.amc').forEach(c => c.dataset.s === now ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current'))
$('find').oninput = e => { query = e.target.value; draw() }

// ---- the stage
function show(slug) {
  const m = MODELS.find(x => x.slug === slug) || MODELS.find(x => x.slug === FIRST), me = ++job
  now = m.slug; mark(); if (three) three.clear()
  $('pic').hidden = false; $('pic').src = HERE + 'p/' + m.slug + '.jpg'; $('pic').alt = 'Picture of ' + m.name; $('view').hidden = $('turn').hidden = true; $('say').textContent = ''
  $('name').textContent = m.name; $('sub').textContent = m.sub; $('what').textContent = m.what
  $('go').replaceChildren(...m.links.map(([t, h]) => el('a', { textContent: t, href: h, target: '_blank', rel: 'noopener' })))
  if (m.file) load(m, me)
}
addEventListener('hashchange', () => show(location.hash.slice(1)))

const loader = new GLTFLoader().register(p => { p.textureLoader = new T.TextureLoader(p.options.manager); return { name: 'images' } })   // pictures inside a model load as plain images, which every viewer allows
// Each model is one JSON file with its data inside. The viewer blocks data: addresses, so unpack it here into the GLB layout the loader reads directly
function unpack(j) {
  const raw = atob(j.buffers[0].uri.split(',')[1]), pad = n => (n + 3) & ~3; delete j.buffers[0].uri
  const text = new TextEncoder().encode(JSON.stringify(j)), a = pad(text.length), b = pad(raw.length), out = new Uint8Array(28 + a + b), v = new DataView(out.buffer)
  ;[0x46546C67, 2, out.length, a, 0x4E4F534A].forEach((n, i) => v.setUint32(i * 4, n, true)); out.fill(32, 20, 20 + a); out.set(text, 20)
  v.setUint32(20 + a, b, true); v.setUint32(24 + a, 0x004E4942, true); for (let i = 0; i < raw.length; i++) out[28 + a + i] = raw.charCodeAt(i)
  return out.buffer
}
let ready = false   // our own host serves small packed .glb files, which need this decoder; the private draft uses .json
async function load(m, me) {
  try {
    const r = await fetch(HERE + 'm/' + m.file); if (!r.ok) throw Error(m.file + ' ' + r.status)
    const parts = [], rd = r.body.getReader(); let got = 0
    for (;;) { const { done, value } = await rd.read(); if (me !== job) return rd.cancel(); if (done) break; parts.push(value); got += value.length; $('say').textContent = 'Loading, ' + (got / 1e6).toFixed(1) + ' MB' }
    const data = new Blob(parts), packed = m.file.endsWith('.glb')
    if (packed && !ready) { const { MeshoptDecoder: d } = await import('./lib/addons/meshopt_decoder.module.js'); await d.ready; loader.setMeshoptDecoder(d); ready = true }
    const g = await loader.parseAsync(packed ? await data.arrayBuffer() : unpack(JSON.parse(await data.text())), ''); if (me !== job) return
    const t = engine(); $('view').hidden = false; $('view').setAttribute('aria-label', m.name + ' in 3D, drag to turn it'); t.put(g.scene)
    $('pic').hidden = true; $('turn').hidden = false; $('say').textContent = 'Drag to turn it.'
  } catch (e) { console.error(e); if (me === job) $('say').textContent = 'The 3D can’t be shown here, so this is a picture of it.' }
}

let three
function engine() {
  if (three) return three
  const R = new T.WebGLRenderer({ canvas: $('view'), alpha: true, antialias: true }), scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .01, 100), ctl = new OrbitControls(cam, $('view'))
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.toneMapping = T.NeutralToneMapping
  scene.environment = new T.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .75
  const sun = new T.DirectionalLight(0xfff3dd, 2); sun.position.set(2, 3, 3); scene.add(sun)
  Object.assign(ctl, { enableDamping: true, enablePan: false, enableZoom: false, autoRotate: !calm, autoRotateSpeed: 1.4 })
  $('view').style.touchAction = 'pan-y'                        // a finger up or down scrolls the page
  let fit = 4                                                  // distance at which the whole turn fits
  const zoom = k => { const d = cam.position.length(); cam.position.setLength(Math.min(fit * 1.8, Math.max(fit * .3, d * k))) }
  const side = a => cam.position.applyAxisAngle(new T.Vector3(0, 1, 0), a)
  const spin = on => { ctl.autoRotate = on; $('spin').textContent = on ? 'Stop turning' : 'Keep turning'; $('spin').setAttribute('aria-pressed', on) }
  $('in').onclick = () => zoom(.82); $('out').onclick = () => zoom(1.22); $('left').onclick = () => side(-.4); $('right').onclick = () => side(.4); $('spin').onclick = () => spin(!ctl.autoRotate); spin(!calm)
  $('view').addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoom(e.deltaY > 0 ? 1.08 : .92) } }, { passive: false })
  $('view').addEventListener('keydown', e => { const f = { ArrowLeft: () => side(-.2), ArrowRight: () => side(.2), '+': () => zoom(.9), '=': () => zoom(.9), '-': () => zoom(1.1) }[e.key]; if (f) { e.preventDefault(); f() } })
  let gap = 0                       // two fingers: closer or farther
  $('view').addEventListener('touchmove', e => { if (e.touches.length === 2) { e.preventDefault(); const [a, b] = e.touches, d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (gap) zoom(gap / d); gap = d } }, { passive: false })
  $('view').addEventListener('touchend', () => gap = 0)
  let obj, wide = 1, tall = 1
  const fitting = () => {                                      // the circle the model sweeps, top and bottom, must stay in view
    const el = .32, t = Math.tan(cam.fov * Math.PI / 360); let d = 0
    for (let i = 0; i < 48; i++) { const a = i / 24 * Math.PI * 2, x = Math.sin(a) * wide, z = Math.cos(a) * wide, y = i < 24 ? tall : -tall
      d = Math.max(d, z * Math.cos(el) + y * Math.sin(el) + Math.max(Math.abs(y * Math.cos(el) - z * Math.sin(el)) / t, Math.abs(x) / t / cam.aspect)) }
    return d * 1.06 }
  const frame = () => { const w = $('show').clientWidth, h = $('show').clientHeight, s = R.getSize(new T.Vector2()); if (s.x !== w || s.y !== h) { R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 38 : 30; cam.updateProjectionMatrix(); const f = fitting(); cam.position.setLength(cam.position.length() / fit * f); fit = f } ctl.update(); R.render(scene, cam) }
  const clear = () => { R.setAnimationLoop(null); if (!obj) return; scene.remove(obj); obj.traverse(o => { o.geometry?.dispose(); [o.material].flat().forEach(x => { x?.map?.dispose(); x?.dispose() }) }); obj = null }
  const put = o => {
    clear()
    o.traverse(x => { if (x.material?.transmission) Object.assign(x.material, { transmission: 0, transparent: true, opacity: .35, depthWrite: false }) })   // clear glass is too slow on a phone
    const b = new T.Box3().setFromObject(o), g = new T.Group(); o.position.sub(b.getCenter(new T.Vector3())); g.add(o); g.scale.setScalar(2 / (b.getSize(new T.Vector3()).length() || 1))
    scene.add(obj = g); g.updateMatrixWorld(true); wide = tall = 0; const v = new T.Vector3()
    o.traverse(x => { const a = x.isMesh && x.geometry.attributes.position; if (a) for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(x.matrixWorld); wide = Math.max(wide, Math.hypot(v.x, v.z)); tall = Math.max(tall, Math.abs(v.y)) } })
    fit = fitting(); cam.position.setFromSphericalCoords(fit, Math.PI / 2 - .32, .38); ctl.target.set(0, 0, 0); R.setAnimationLoop(frame); frame()
  }
  return three = { clear, put, frame, ctl, cam, get obj() { return obj } }
}
window.HUB = { get three() { return three }, show }
draw(); show(location.hash.slice(1))
