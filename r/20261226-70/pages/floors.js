// A small viewer for a house in parts. window.HOUSE = { parts: { key: file }, views: [[key, label, line, { part: height it is lifted }, [from the side, from above], highest camera angle (optional)], ...] }
import * as T from '../../20261226-51/all-models/lib/three.module.min.js'
import { OrbitControls } from '../../20261226-51/all-models/lib/addons/controls/OrbitControls.js'
import { GLTFLoader } from '../../20261226-51/all-models/lib/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from '../../20261226-51/all-models/lib/addons/meshopt_decoder.module.js'
import { RoomEnvironment } from '../../20261226-51/all-models/lib/addons/environments/RoomEnvironment.js'
const H = window.HOUSE, $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const canvas = $('view'), R = new T.WebGLRenderer({ canvas, alpha: true, antialias: true }), scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 400), ctl = new OrbitControls(cam, canvas)
R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.toneMapping = T.NeutralToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap
scene.environment = new T.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55
const sun = new T.DirectionalLight(0xfff0d8, 2.4); sun.position.set(-14, 26, 16); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 80 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; scene.add(sun)
Object.assign(ctl, { enableDamping: true, enablePan: false, enableZoom: false, autoRotate: !calm, autoRotateSpeed: 1, maxPolarAngle: 1.5 })
const loader = new GLTFLoader(), parts = {}, box = {}, off = {}; let view, fit = 30, k = 1, want = {}, goal = new T.Vector3
await MeshoptDecoder.ready; loader.setMeshoptDecoder(MeshoptDecoder)
const get = async p => { if (parts[p]) return; const g = (await loader.loadAsync(new URL(H.parts[p], location.href).href)).scene; g.traverse(m => { if (m.isMesh) { m.castShadow = !m.material.transparent; m.receiveShadow = true } }); g.visible = false; scene.add(g); parts[p] = g; box[p] = new T.Box3().setFromObject(g); off[p] = 0 }
const spin = on => { ctl.autoRotate = on; $('spin').textContent = on ? 'Stop turning' : 'Keep turning'; $('spin').setAttribute('aria-pressed', on) }
function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() }
async function show(v, first) {
  view = v[0]; document.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === view)); $('say').textContent = 'Loading'
  await Promise.all(Object.keys(v[3]).map(get)); if (view !== v[0]) return
  $('say').textContent = v[2]; want = v[3]; const b = new T.Box3
  for (const p in parts) { parts[p].visible = p in want; if (p in want) { const q = box[p].clone().translate(new T.Vector3(0, want[p], 0)); b.union(q) } }
  b.getCenter(goal); const s = b.getSize(new T.Vector3), t = Math.tan(cam.fov * Math.PI / 360), rad = Math.hypot(s.x, s.z) / 2
const E = v[4][1]; fit = Math.max((rad * Math.sin(E) + s.y / 2 * Math.cos(E)) / t, rad / t / cam.aspect) * 1.12 + rad * .5; k = 1
  if (first || calm) { ctl.target.copy(goal); for (const p in want) { off[p] = want[p]; parts[p].position.y = off[p] } }
  ctl.minPolarAngle = v[5] || 0; const [a, e] = v[4]; cam.position.setFromSphericalCoords(fit, Math.PI / 2 - e, first ? a : Math.atan2(cam.position.x - ctl.target.x, cam.position.z - ctl.target.z)).add(ctl.target)
  R.shadowMap.needsUpdate = true
}
$('views').append(...H.views.map(v => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: v[1], onclick: () => show(v) }); b.dataset.v = v[0]; return b }))
const zoom = f => { k = Math.min(1.7, Math.max(.35, k * f)) }, side = a => cam.position.sub(ctl.target).applyAxisAngle(new T.Vector3(0, 1, 0), a).add(ctl.target)
$('in').onclick = () => zoom(.82); $('out').onclick = () => zoom(1.22); $('spin').onclick = () => spin(!ctl.autoRotate); spin(!calm)
canvas.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoom(e.deltaY > 0 ? 1.08 : .92) } }, { passive: false })
canvas.addEventListener('keydown', e => { const f = { ArrowLeft: () => side(-.2), ArrowRight: () => side(.2), '+': () => zoom(.9), '=': () => zoom(.9), '-': () => zoom(1.1) }[e.key]; if (f) { e.preventDefault(); f() } })
let gap = 0; canvas.addEventListener('touchmove', e => { if (e.touches.length === 2) { e.preventDefault(); const [a, b] = e.touches, d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (gap) zoom(gap / d); gap = d } }, { passive: false }); canvas.addEventListener('touchend', () => gap = 0)
size(); new ResizeObserver(size).observe(canvas)
await show(H.views[0], true)
R.setAnimationLoop(() => {
  for (const p in want) { off[p] += (want[p] - off[p]) * .12; parts[p].position.y = off[p] }
  const d = cam.position.clone().sub(ctl.target); ctl.target.lerp(goal, .12); cam.position.copy(ctl.target).add(d.setLength(d.length() + (fit * k - d.length()) * .12)); ctl.update(); R.render(scene, cam)
})
window.READY = 1
for (const v of H.views) await Promise.all(Object.keys(v[3]).map(get))   // the rest arrives while the first view is on
