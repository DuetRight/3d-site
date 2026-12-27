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
  b.onclick = () => { history.pushState({ am: 1 }, '', '#' + m.slug); route() }
  return b
}
const mark = () => document.querySelectorAll('.amc').forEach(c => c.dataset.s === now ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current'))
$('find').oninput = e => { query = e.target.value; draw() }

// ---- the stage
function show(slug) {
  const m = MODELS.find(x => x.slug === slug) || MODELS.find(x => x.slug === FIRST), me = ++job
  now = m.slug; mark(); if (three) three.clear(); page(m)
  $('pic').hidden = false; $('pic').src = HERE + 'p/' + m.slug + '.jpg'; $('pic').alt = 'Picture of ' + m.name; $('view').hidden = $('turn').hidden = true; $('say').textContent = ''
  $('name').textContent = m.name; $('sub').textContent = m.sub; $('what').textContent = m.what
  $('go').replaceChildren(...m.links.map(([t, h]) => el('a', { textContent: t, href: h, target: '_blank', rel: 'noopener' })))
  if (m.file && !m.page) load(m, me)
}

// ---- a model opens over the list, right where the visitor is. Close, Back or Escape leaves the list exactly as it was
const stage = $('stage'), hero = el('div', { hidden: true }), shut = el('button', { id: 'shut', type: 'button', textContent: 'Close' }), title = el('b', { id: 'title' }), frame3 = el('div', { id: 'own', hidden: true })
const box = el('dialog', { id: 'box' }, el('div', { id: 'strip' }, title, shut)); box.setAttribute('aria-labelledby', 'title'); stage.before(hero); $('grid').after(box)
let open = false, opener = null
function route() {
  const s = decodeURIComponent(location.hash.slice(1)), m = MODELS.find(x => x.slug === s)
  if (m) {
    if (!open) { open = true; opener = document.activeElement; hero.style.height = stage.offsetHeight + 'px'; hero.hidden = false; stage.style.minHeight = ''; box.append(frame3, stage); document.documentElement.classList.add('am-open'); box.showModal() }
    title.textContent = m.name; show(m.slug); box.scrollTop = 0
  } else if (open) {
    open = false; const c = [...document.querySelectorAll('.amc')].find(x => x.getBoundingClientRect().bottom > 0), y = c?.getBoundingClientRect().top; page(null); stage.style.minHeight = hero.style.height; hero.before(stage); hero.hidden = true; box.close(); document.documentElement.classList.remove('am-open'); show(FIRST); mark()
    opener?.focus?.({ preventScroll: true }); if (c) scrollBy({ top: c.getBoundingClientRect().top - y, behavior: 'instant' })
  } else show(FIRST)
}
if (!CSS.supports('overflow-anchor', 'auto')) { let was = 0; new ResizeObserver(() => { const h = open ? was : stage.offsetHeight; if (was && h !== was && stage.getBoundingClientRect().bottom < 0) scrollBy(0, h - was); was = h }).observe(stage) }   // Safari: the list stays put when the panel above it grows
const close = () => { if (history.state?.am) history.back(); else { history.replaceState(null, '', location.pathname + location.search); route() } }
shut.onclick = close; box.addEventListener('cancel', e => { e.preventDefault(); close() }); box.addEventListener('click', e => { if (e.target === box) close() })
addEventListener('resize', () => { stage.style.minHeight = '' }); addEventListener('popstate', route); addEventListener('hashchange', route)

// a model that has its own page runs that page here, with its tour, voice, labels and motion
function page(m) {
  frame3.replaceChildren(); const on = !!(open && m && m.page); frame3.hidden = !on; stage.classList.toggle('off', on); if (!on) return
  const f = el('iframe', { src: m.page, title: m.name, allow: 'autoplay; fullscreen; xr-spatial-tracking', allowFullscreen: true }), wait = el('p', { id: 'wait', textContent: 'Loading the model' })
  f.onload = () => { wait.remove(); try { const d = f.contentDocument, w = f.contentWindow; if (!d) return
    d.head.append(Object.assign(d.createElement('style'), { textContent: 'header.drb,footer.drb,.site-header,.site-footer,.nav_wrap,.footer_wrap,.cta-bar,.banner_wrap,.skip,[class*="youtube-bar"],.yt-bar,.dr-ytl-strip{display:none!important}' }))
    w.history.pushState = w.history.replaceState                       // Back closes the model, whatever was pressed inside it
    w.navigation?.addEventListener('navigate', e => { if (e.navigationType === 'push' && e.hashChange && e.cancelable) { e.preventDefault(); w.location.replace(e.destination.url) } })
    d.addEventListener('click', e => { const a = e.target.closest?.('a[href]'); if (a && !a.target && a.origin === w.location.origin && a.pathname !== w.location.pathname) a.target = '_top' }, true)
    d.getElementById('m3view')?.addEventListener('close', () => { if (f.isConnected) close() })     // a part opens in its own viewer: its Close is our Close
    let hand = false, n = 0; for (const t of ['wheel', 'touchstart', 'pointerdown', 'keydown']) w.addEventListener(t, () => { hand = true }, { passive: true, once: true })
    const aim = () => {                                               // start with the model in view, not the words above it
      if (hand || !f.isConnected || d.querySelector('dialog[open]')) return; const c = [...d.querySelectorAll('canvas,iframe')].find(c => c.offsetHeight > 200 && c.offsetWidth > 200), r = c?.getBoundingClientRect()
      if (r && r.bottom > w.innerHeight - 60) w.scrollTo({ top: w.scrollY + r.top - 12, behavior: 'instant' }); else if (++n < 25) setTimeout(aim, 400) }
    aim()
    d.addEventListener('keydown', e => { if (e.key === 'Escape' && !d.fullscreenElement && !e.defaultPrevented) close() })
  } catch { } }
  frame3.append(wait, f, el('div', { id: 'foot' }, el('span', { textContent: m.sub + (m.note ? '. ' + m.note : '') }), ...m.links.slice(0, 1).map(([, h]) => el('a', { textContent: 'Open its own page', href: h, target: '_blank', rel: 'noopener' }))))
}

// ---- coming back from another page: same topic, same search, same place
const KEEP = 'am-place', nav = performance.getEntriesByType('navigation')[0]?.type
addEventListener('pagehide', () => { try { sessionStorage.setItem(KEEP, JSON.stringify([topic, query, scrollY])) } catch { } })
function back() {
  if (nav !== 'back_forward' && nav !== 'reload') return
  try { const [t, q, y] = JSON.parse(sessionStorage.getItem(KEEP)); topic = TOPICS.includes(t) ? t : ''; query = q || ''; $('find').value = query; draw(); history.scrollRestoration = 'manual'
    const go = () => scrollTo({ top: y, behavior: 'instant' }); go(); requestAnimationFrame(go); setTimeout(go, 250) } catch { }
}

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
    let r; for (const u of m.at ? [`https://cdn.jsdelivr.net/gh/duetright/3d-site@${m.at}/${m.file}`, `https://raw.githubusercontent.com/duetright/3d-site/${m.at}/${m.file}`] : [HERE + 'm/' + m.file]) { try { r = await fetch(u); if (r.ok) break } catch { } }   // m.at: the file sits in a data branch at that commit
    if (!r?.ok) throw Error(m.file + ' ' + r?.status)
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
draw(); back(); route()
