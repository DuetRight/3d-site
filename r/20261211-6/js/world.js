// world.js: the painted Pacific Northwest world around a 3D model (v2 engine).
// Grown from v2/spike/lib-world.js. Notes for builders: v2/notes/engine.md.
//
// The real watercolors become layers behind (and one cut in front of) the model. The JPGs have no
// alpha, so it is built in the shader. The model stands on a painted ground island with ink grass,
// and cheap 3D firs carry the same treatment as the model.
//
// pnwWorld(stage, opts) builds all of it in one call and keeps it registered to the live camera:
// the layers are tethered to the screen and slip sideways by a bounded amount as the camera
// orbits, trucks and dollies, so their edges can never come into view.
//
// Exports: pnwWorld · PNW_LAYERS · PNW_PLANTS · loadArt · paintedPiece · artFrame · placePiece ·
//          standPiece · inkTufts · shadePatches · paintedGround · fitIsland · fitGround · firs3D · firGeometry · mergeParts · T ·
//          ART_ASPECT · ART_HORIZON · ART_PAPER
import * as THREE from 'three';
import { U, GLSL_PAPER, wash, hexV3, registerNpr, glowDecal } from './npr.js?v=90439136';

export const ART_ASPECT = 1600 / 687;      // every wc-* hero painting shares this frame
export const ART_HORIZON = 0.795;          // the far shore in wc-water-ferry.jpg, v measured from the top
export const ART_PAPER = 0xfffcf3;         // the paintings' own paper tone

const loader = new THREE.TextureLoader();
export function loadArt(url, onLoad, onError) {
  const t = loader.load(url, onLoad, undefined, onError);
  t.colorSpace = THREE.NoColorSpace;       // sample the painting exactly as painted
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// ---------------------------------------------------------------------------------------------
// Painted piece: a rectangle cut from a painting, keyed to alpha in the shader
// ---------------------------------------------------------------------------------------------
const PIECE_FRAG = /* glsl */ `
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${GLSL_PAPER}
uniform sampler2D uArt;
uniform vec4 uRect;       // u0, v0, u1, v1 in the painting, v measured from the top
uniform vec4 uKey;        // luma lo, luma hi, key on (0 = fully opaque piece), glaze (light paint multiplies what is behind)
uniform vec4 uPale;       // rectangle where pale paint is dropped (firs painted behind a foreground tree)
uniform vec3 uPaleKey;    // luma lo, luma hi, on
uniform vec4 uGate;       // clear above v, feather, solid below v, feather
uniform vec4 uSolid[3];   // rectangles that are always paint (white trim, the ferry)
uniform vec4 uFeather;    // soft edge of the piece, fraction of its size: left, top, right, bottom
uniform vec4 uFx;         // opacity, fade to paper, final pass, edge wobble
uniform vec3 uArtPaper;
varying vec2 vUv;
float inRect(vec2 a, vec4 r) {
  float f = 0.004;
  return smoothstep(r.x - f, r.x + f, a.x) * (1.0 - smoothstep(r.z - f, r.z + f, a.x))
       * smoothstep(r.y - f, r.y + f, a.y) * (1.0 - smoothstep(r.w - f, r.w + f, a.y));
}
void main() {
  vec2 a = vec2(mix(uRect.x, uRect.z, vUv.x), mix(uRect.w, uRect.y, vUv.y));
  vec3 c = texture2D(uArt, vec2(a.x, 1.0 - a.y)).rgb;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  float cover = 1.0;                       // how much of this pixel is opaque paint
  if (uKey.z > 0.0) {
    float chroma = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
    cover = 1.0 - smoothstep(uKey.x, uKey.y, l) * (1.0 - smoothstep(0.10, 0.24, chroma));
    cover *= smoothstep(uGate.x - uGate.y, uGate.x + uGate.y, a.y);
    cover = max(cover, smoothstep(uGate.z - uGate.w, uGate.z + uGate.w, a.y));
    for (int i = 0; i < 3; i++) cover = max(cover, inRect(a, uSolid[i]));
  }
  float glaze = uKey.w;
  if (uPaleKey.z > 0.5) {
    float inP = inRect(a, uPale);
    float keep = max(1.0 - smoothstep(uPaleKey.x, uPaleKey.y, l), smoothstep(0.03, 0.10, c.g - c.b));   // dark ink and olive leaves stay
    cover = mix(cover, min(cover, keep), inP);
    glaze *= 1.0 - inP;
  }
  // whatever is not opaque paint acts as a glaze: it multiplies the layer behind (exact over bare paper)
  float through = (1.0 - cover) * mix(1.0, clamp(l / dot(uArtPaper, vec3(0.299, 0.587, 0.114)), 0.0, 1.0), glaze);
  vec4 n = texture2D(uNoise, vUv * vec2(5.0, 2.2) + 0.37);
  vec4 n2 = texture2D(uNoise, vUv * vec2(17.0, 7.0) + 0.11);
  float wob = ((n.b - 0.5) + (n2.a - 0.5) * 0.45) * uFx.w;
  vec2 lo = smoothstep(vec2(0.0), max(uFeather.xw, vec2(1.0e-4)), vUv + wob);
  vec2 hi = smoothstep(vec2(0.0), max(uFeather.zy, vec2(1.0e-4)), 1.0 - vUv + wob);
  float f = lo.x * lo.y * hi.x * hi.y * uFx.x;
  c = mix(c, uPaper, uFx.y);
  if (max(uDirect, uFx.z) > 0.5) f *= nprDeckle(gl_FragCoord.xy).x;
  gl_FragColor = vec4(c * cover * f, f * (1.0 - through));   // premultiplied
  #ifdef NPR_MRT
  gInk = vec4(0.0);
  #endif
}
`;

// opts: rect [u0,v0,u1,v1] · key [lo, hi] or false · glaze · clearAbove [v, feather] · solidBelow [v, feather]
//       pale [u0,v0,u1,v1] + paleKey [lo, hi]: inside it only dark ink and olive leaves stay
//       solid [[u0,v0,u1,v1], ...] (max 3) · feather [l,t,r,b] · wobble · opacity · fade · grow · shift [du, dv]
//       final (drawn after the paper pass, in front of everything: add it to the overlay scene)
export function paintedPiece(tex, o = {}) {
  const key = o.key === false ? null : (o.key || [0.5, 0.93]);
  const solid = [0, 1, 2].map((i) => new THREE.Vector4(...((o.solid && o.solid[i]) || [2, 2, 2, 2])));
  const m = new THREE.ShaderMaterial({
    uniforms: {
      ...U,
      uArt: { value: tex },
      uRect: { value: new THREE.Vector4(...(o.rect || [0, 0, 1, 1])) },
      uKey: { value: new THREE.Vector4(key ? key[0] : 0, key ? key[1] : 1, key ? 1 : 0, o.glaze === false ? 0 : 1) },
      uPale: { value: new THREE.Vector4(...(o.pale || [2, 2, 2, 2])) },
      uPaleKey: { value: new THREE.Vector3(...(o.paleKey || [0.27, 0.4]), o.pale ? 1 : 0) },
      uGate: { value: new THREE.Vector4(...(o.clearAbove || [-1, 0.01]), ...(o.solidBelow || [3, 0.01])) },
      uSolid: { value: solid },
      uFeather: { value: new THREE.Vector4(...(o.feather || [0, 0, 0, 0])) },
      uFx: { value: new THREE.Vector4(o.opacity ?? 1, o.fade ?? 0, o.final ? 1 : 0, o.wobble ?? 0.04) },
      uArtPaper: { value: hexV3(o.paper ?? ART_PAPER) },
    },
    defines: {},
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: PIECE_FRAG,
    transparent: true, premultipliedAlpha: true, depthWrite: false, depthTest: !o.final,
  });
  m.toneMapped = false;
  if (!o.final) registerNpr(m);            // overlay pieces draw straight to the canvas: one output only
  const mesh = new THREE.Mesh(unitPlane(), m);
  mesh.userData.piece = { rect: o.rect || [0, 0, 1, 1], dist: o.dist ?? 30, grow: o.grow ?? 1, shift: o.shift || [0, 0], feather: o.feather || [0, 0, 0, 0] };
  mesh.renderOrder = o.order ?? -20;
  mesh.frustumCulled = false;
  return mesh;
}
let _plane = null;
function unitPlane() { return _plane || (_plane = new THREE.PlaneGeometry(1, 1)); }

// The paintings share one frame. artFrame says where that frame sits on screen for a camera:
// the painted horizon lands on the camera's horizon, the frame is wide enough to bleed off the
// sides on a desktop and tall enough to matter on a phone. All values are NDC (-1..1).
export function artFrame(cam, o = {}) {
  const e = cam.projectionMatrix.elements;
  const aspect = e[5] / e[0];
  // o.horizon pins the painted horizon to a screen height (NDC y); by default it follows the camera's own horizon.
  const horizonNdc = o.horizon ?? (-e[9] - e[5] * Math.tan(cam.rotation.x));
  return frameAt(aspect, horizonNdc, o);
}
function frameAt(aspect, horizonNdc, o = {}) {
  const artAspect = o.aspect ?? ART_ASPECT;
  const w = 2 * Math.max(o.cover ?? 1.08, (o.minHeight ?? 0.5) * artAspect / aspect);
  const h = w * aspect / artAspect;
  const focusU = o.focusU ?? 0.5, focusX = o.focusX ?? 0;
  return { x0: focusX - focusU * w, yTop: horizonNdc + (o.horizonV ?? ART_HORIZON) * h, w, h, horizonNdc, focusX };
}

const _v = new THREE.Vector3();
function ndcToWorld(cam, nx, ny, dist, out) {
  _v.set(0, 0, -dist).applyMatrix4(cam.projectionMatrix);
  return out.set(nx, ny, _v.z).unproject(cam);
}

// Puts a piece where its rectangle of the painting belongs for `cam`, `dist` metres in front of
// it. This is the spike's stage-set registration: pieces placed once stay put in the world, so a
// camera near that pose gets true parallax (good for about 5 degrees). pnwWorld does not use it;
// it re-registers every frame instead (see tether()).
export function placePiece(mesh, frame, cam) {
  const { rect, dist, grow, shift } = mesh.userData.piece;
  const cx = frame.x0 + ((rect[0] + rect[2]) * 0.5 + shift[0]) * frame.w;
  const cy = frame.yTop - ((rect[1] + rect[3]) * 0.5 + shift[1]) * frame.h;
  const hw = (rect[2] - rect[0]) * 0.5 * frame.w * grow, hh = (rect[3] - rect[1]) * 0.5 * frame.h * grow;
  const c = ndcToWorld(cam, cx, cy, dist, new THREE.Vector3());
  const r = ndcToWorld(cam, cx + hw, cy, dist, new THREE.Vector3());
  const t = ndcToWorld(cam, cx, cy + hh, dist, new THREE.Vector3());
  mesh.position.copy(c);
  mesh.quaternion.copy(cam.quaternion);
  mesh.scale.set(c.distanceTo(r) * 2, c.distanceTo(t) * 2, 1);
  mesh.updateMatrixWorld();
}

// A screen rectangle (NDC centre and half size) as a plane `dist` metres in front of the camera.
const _q = new THREE.Quaternion(), _s = new THREE.Vector3();
function placeRect(mesh, cam, cx, cy, hw, hh, dist) {
  const e = cam.projectionMatrix.elements;
  mesh.position.set(dist * (cx + e[8]) / e[0], dist * (cy + e[9]) / e[5], -dist).applyMatrix4(cam.matrixWorld);
  cam.matrixWorld.decompose(_v, _q, _s);
  mesh.quaternion.copy(_q);
  mesh.scale.set(2 * hw * dist / e[0], 2 * hh * dist / e[5], 1);
  mesh.updateMatrixWorld();
}

// Stands a piece upright on the ground at a world position (plants cut from the painting).
export function standPiece(mesh, x, z, height, sink = 0.04, y = 0) {
  const r = mesh.userData.piece.rect;
  const w = height * ((r[2] - r[0]) * ART_ASPECT) / (r[3] - r[1]);
  mesh.position.set(x, y + height / 2 - sink, z);
  mesh.quaternion.identity();
  mesh.scale.set(w, height, 1);
  mesh.userData.stand = true;
  return mesh;
}

// Ink grass: little fans of tapering strokes, real geometry so they sit in depth. One draw call.
// spots: [{ x, z, s (height in metres), n (blades) }]. opts: color, opacity, width, seed, order, y.
export function inkTufts(spots, o = {}) {
  const R = mulberry(o.seed ?? 7);
  const y0 = o.y ?? 0;
  const pos = [], side = [], tt = [], idx = [];
  for (const sp of spots) {
    const n = sp.n ?? 3 + Math.floor(R() * 4);
    for (let b = 0; b < n; b++) {
      const lean = (n > 1 ? b / (n - 1) - 0.5 : 0) * 1.5 + (R() - 0.5) * 0.5;
      const len = sp.s * (0.55 + R() * 0.75);
      const bx = sp.x + (R() - 0.5) * sp.s * 0.4, bz = sp.z + (R() - 0.5) * sp.s * 0.3;
      const segs = 3, base = pos.length / 3;
      for (let k = 0; k <= segs; k++) {
        const t = k / segs;
        const x = bx + Math.sin(lean) * len * t * t * 0.9, y = y0 + len * t * (1 - 0.3 * t * Math.abs(lean));
        pos.push(x, y, bz, x, y, bz); side.push(-1, 1); tt.push(t, t);
      }
      for (let k = 0; k < segs; k++) { const a = base + k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(tt, 1));
  g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uColor: { value: hexV3(o.color ?? 0x3b4034) }, uOpacity: { value: o.opacity ?? 0.6 }, uWidth: { value: o.width ?? 1.5 }, uFade: TUFT_FADE },
    defines: {},
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute float aSide; attribute float aT;
      uniform vec2 uRes; uniform float uDpr; uniform float uWidth;
      varying float vT; varying float vZ;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float w = uWidth * uDpr * (1.0 - 0.8 * aT) * clamp(14.0 / -mv.z, 0.45, 1.2);
        gl_Position.x += aSide * w / uRes.x * gl_Position.w;
        vT = aT; vZ = -mv.z;
      }`,
    fragmentShader: /* glsl */ `
      #ifdef NPR_MRT
      layout(location = 1) out highp vec4 gInk;
      #endif
      ${GLSL_PAPER}
      uniform vec3 uColor; uniform float uOpacity; uniform vec2 uFade; uniform vec3 uMist; uniform float uWashAll;
      varying float vT; varying float vZ;
      void main() {
        float a = uOpacity * (1.0 - 0.45 * vT) * (1.0 - smoothstep(uFade.x, uFade.y, vZ));
        a *= 1.0 - uMist.z * smoothstep(uMist.x, uMist.y, gl_FragCoord.y / uRes.y * 2.0 - 1.0);   // no grass floating over the painted water
        if (uDirect > 0.5) a *= nprDeckle(gl_FragCoord.xy).x;
        gl_FragColor = vec4(uColor, a);
        #ifdef NPR_MRT
        gInk = vec4(0.0);
        #endif
      }`,
  });
  registerNpr(m);
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = o.order ?? -6;
  return mesh;
}
const TUFT_FADE = { value: new THREE.Vector2(16, 36) };   // distance from the camera where ink grass thins out, is gone

// Soft dark washes lying on the ground: the shade under a tree, the damp patch under a model when
// there is no shadow map. One draw call for all of them.
// spots: [{ x, z, r (radius, metres), sx (stretch along x, default 1), rot (radians) }]. opts: color, opacity, y, order.
export function shadePatches(spots, o = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uColor: { value: hexV3(o.color ?? 0x4f5a45) }, uOpacity: { value: o.opacity ?? 0.45 } },
    defines: {},
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec2 vW;
      void main() {
        vUv = uv;
        vec4 p = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
        #endif
        p = modelMatrix * p;
        vW = p.xz;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: /* glsl */ `
      #ifdef NPR_MRT
      layout(location = 1) out highp vec4 gInk;
      #endif
      ${GLSL_PAPER}
      uniform vec3 uColor; uniform float uOpacity; uniform float uWashAll; uniform vec3 uMist;
      varying vec2 vUv; varying vec2 vW;
      void main() {
        vec4 n = texture2D(uNoise, vW * 0.11 + 0.31);
        float r = length(vUv - 0.5) * 2.0 + (n.b - 0.5) * 0.45;
        float a = 1.0 - smoothstep(0.05, 1.0, r);
        a = a * a * uOpacity * (0.8 + 0.4 * n.g) * uWashAll;
        a *= 1.0 - uMist.z * smoothstep(uMist.x, uMist.y, gl_FragCoord.y / uRes.y * 2.0 - 1.0);
        if (uDirect > 0.5) a *= nprDeckle(gl_FragCoord.xy).x;
        gl_FragColor = vec4(uColor, a);
        #ifdef NPR_MRT
        gInk = vec4(0.0);
        #endif
      }`,
  });
  registerNpr(m);
  const g = new THREE.PlaneGeometry(2, 2);
  g.rotateX(-Math.PI / 2);
  const mesh = new THREE.InstancedMesh(g, m, spots.length);
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  spots.forEach((sp, i) => {
    q.setFromAxisAngle(up, sp.rot ?? 0);
    mt.compose(new THREE.Vector3(sp.x, (o.y ?? 0) + 0.015, sp.z), q, new THREE.Vector3(sp.r * (sp.sx ?? 1), 1, sp.r));
    mesh.setMatrixAt(i, mt);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  mesh.renderOrder = o.order ?? -7;
  return mesh;
}

// ---------------------------------------------------------------------------------------------
// Painted ground: an island of olive wash that stops with a wet, irregular edge
// ---------------------------------------------------------------------------------------------
// The mesh is a unit island (radius 1 in x and z); its scale is the radii in metres. The wash is
// anchored to the world, not to the mesh, so the island can follow the camera while the paint
// stays put under the model.
export function paintedGround(o = {}) {
  const g = new THREE.PlaneGeometry(2.5, 2.5, 1, 1);
  g.rotateX(-Math.PI / 2);
  const m = wash(o.color ?? 0x9a9b72, {
    ground: [1, 1, o.soft ?? 0.08], ink: 0, gran: 0.9, mottle: 1.0, pool: 0, gaps: 0.2, scale: o.scale ?? 0.07,
    // the strokes run across (along x), but only twice as long as wide: at [0.5, 2.6] a narrow phone
    // canvas saw no change along a stroke at all, and the lawn was ruled with horizontal stripes
    streak: [1.0, 2.0], settle: 0, bleed: 1.2, haze: 0.5, cast: 1, opacity: o.opacity ?? 0.96, lowEdge: 0, border: 0,
    groundWobble: o.wobble ?? 0.36,
  });
  m.polygonOffset = true; m.polygonOffsetFactor = 2; m.polygonOffsetUnits = 2;   // a model's floor lying on the ground wins the depth test
  const mesh = new THREE.Mesh(g, m);
  mesh.scale.set(o.rx ?? 16, 1, o.rz ?? 14);
  mesh.userData.nprSeed = { x: 0, y: 0, z: 0 };   // the island follows the camera: its wash is seeded once, so the paint stays put (and is the same on every visit)
  mesh.receiveShadow = true;
  mesh.renderOrder = o.order ?? -35;
  mesh.frustumCulled = false;
  return mesh;
}

// Sizes and turns the island for a camera so that its far edge lands on the screen line yLine
// (NDC y) and its near edge is behind the camera. Returns the reach: metres from the camera to
// the far edge, measured along the ground.
const _d = new THREE.Vector3(), _f = new THREE.Vector3(), _p = new THREE.Vector3();
export function fitIsland(ground, cam, yLine, o = {}) {
  const e = cam.projectionMatrix.elements;
  const gy = o.y ?? 0;
  cam.matrixWorld.decompose(_p, _q, _s);
  _f.set(0, 0, -1).applyQuaternion(_q); _f.y = 0;
  if (_f.lengthSq() < 1e-6) _f.set(0, 0, -1); else _f.normalize();
  _d.set(e[8] / e[0], (yLine + e[9]) / e[5], -1).applyQuaternion(_q);   // the ray through (0, yLine)
  const maxReach = o.maxReach ?? 90;
  let reach = maxReach;
  if (_d.y < -1e-5) {
    const t = (gy - _p.y) / _d.y;
    reach = Math.min(maxReach, Math.max(2, (_d.x * _f.x + _d.z * _f.z) * t));
  }
  const near = -(o.behind ?? 1.5);
  const far = reach * (o.spread ?? 1);                       // spread > 1: the island runs on past the line (pnwWorld cuts it along the line in the shader)
  const rz = (far - near) / 2 / 0.86;                        // the wet edge sits a little inside the ellipse
  const rx = Math.max(o.rxMin ?? 24, rz * 1.6);
  const c = (far + near) / 2;
  ground.position.set(_p.x + _f.x * c, gy, _p.z + _f.z * c);
  ground.rotation.set(0, Math.atan2(-_f.x, -_f.z), 0);
  ground.scale.set(rx, 1, rz);
  ground.updateMatrixWorld();
  return reach;
}
// Spike signature, kept for callers that register to a rest camera: artV is where on the frame
// (measured from its top) the ground should stop.
export function fitGround(ground, frame, restCam, o = {}) {
  restCam.updateMatrixWorld();
  return fitIsland(ground, restCam, frame.yTop - (o.artV ?? 1.03) * frame.h, o);
}

// ---------------------------------------------------------------------------------------------
// Geometry helpers: merge parts into one draw call, keeping a colour and a part id per vertex
// ---------------------------------------------------------------------------------------------
const IDENT = new THREE.Matrix4();
// parts: [{ geo, matrix?, color? (hex, display value), id? }]. Use with wash(0xffffff, { vertexColors: true, partId: true }).
// The merged geometry keeps face-border effects on (its parts are assumed to be boxes and planes);
// pass border 0..3 to change that (see borderBits in npr.js).
export function mergeParts(parts, border = 3) {
  let nV = 0, nI = 0;
  for (const p of parts) { nV += p.geo.attributes.position.count; nI += p.geo.index ? p.geo.index.count : p.geo.attributes.position.count; }
  const pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3), uv = new Float32Array(nV * 2), col = new Float32Array(nV * 3), aid = new Float32Array(nV);
  const idx = new (nV > 65535 ? Uint32Array : Uint16Array)(nI);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  let vo = 0, io = 0;
  parts.forEach((p, k) => {
    const g = p.geo, m = p.matrix || IDENT;
    nm.getNormalMatrix(m);
    const P = g.attributes.position, N = g.attributes.normal, Tx = g.attributes.uv, K = g.attributes.color;
    const c = hexV3(p.color ?? 0xffffff);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); pos[(vo + i) * 3] = v.x; pos[(vo + i) * 3 + 1] = v.y; pos[(vo + i) * 3 + 2] = v.z;
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[(vo + i) * 3] = v.x; nor[(vo + i) * 3 + 1] = v.y; nor[(vo + i) * 3 + 2] = v.z;
      if (Tx) { uv[(vo + i) * 2] = Tx.getX(i); uv[(vo + i) * 2 + 1] = Tx.getY(i); }
      const kk = K ? K.getX(i) : 1;
      col[(vo + i) * 3] = Math.min(1, c.x * kk); col[(vo + i) * 3 + 1] = Math.min(1, c.y * kk); col[(vo + i) * 3 + 2] = Math.min(1, c.z * kk);
      aid[vo + i] = p.id ?? k;
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[io++] = g.index.getX(i) + vo;
    else for (let i = 0; i < P.count; i++) idx[io++] = vo + i;
    vo += P.count;
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setAttribute('aId', new THREE.BufferAttribute(aid, 1));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere(); out.computeBoundingBox();
  out.userData.nprBorder = border;
  return out;
}
export const T = (x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = [1, 1, 1]) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(...s));

// ---------------------------------------------------------------------------------------------
// 3D firs: a trunk and a stack of drooping, star-edged cone skirts. About 420 triangles a tree,
// one draw call for the whole stand (InstancedMesh). The skirts' lower edges are eroded in the
// shader, so the ink pass draws a ragged, hand-made outline for free.
// ---------------------------------------------------------------------------------------------
function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function tierGeo(r, h, K, R) {
  const pos = [], nor = [], uv = [], col = [], idx = [];
  const rim = [], mid = [];
  for (let k = 0; k < K; k++) {
    const a = (k / K) * Math.PI * 2 + (R() - 0.5) * 0.3;
    const tip = k % 2 === 0;
    const rr = r * (tip ? 1.0 : 0.52) * (0.76 + R() * 0.48);
    const y = tip ? -h * (0.45 + R() * 0.55) : -h * 0.05 * R();
    rim.push([Math.cos(a) * rr, y, Math.sin(a) * rr, a]);
    const rm = r * 0.5 * (0.85 + R() * 0.3);
    mid.push([Math.cos(a) * rm, h * (0.42 + R() * 0.1), Math.sin(a) * rm, a]);
  }
  const slope = r / h;
  const n = (a, s = slope) => { const l = Math.hypot(1, s); return [Math.cos(a) / l, s / l, Math.sin(a) / l]; };
  for (let k = 0; k < K; k++) {
    const k2 = (k + 1) % K;
    const A = rim[k], B = rim[k2], MA = mid[k], MB = mid[k2];
    const aB = B[3] < A[3] ? B[3] + Math.PI * 2 : B[3];
    const base = pos.length / 3;
    pos.push(0, h, 0, MA[0], MA[1], MA[2], MB[0], MB[1], MB[2], A[0], A[1], A[2], B[0], B[1], B[2]);
    nor.push(...n((A[3] + aB) / 2), ...n(A[3]), ...n(aB), ...n(A[3], slope * 0.7), ...n(aB, slope * 0.7));
    uv.push((k + 0.5) / K, 1, k / K, 0.5, (k + 1) / K, 0.5, k / K, 0, (k + 1) / K, 0);
    col.push(0.7, 0.7, 0.7, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 1.08, 1.08, 1.08, 1.08, 1.08, 1.08);
    idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 4, base + 1, base + 4, base + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mixHex = (a, b, t) => {
  const A = hexV3(a), B = hexV3(b);
  return (Math.round(lerp(A.x, B.x, t) * 255) << 16) | (Math.round(lerp(A.y, B.y, t) * 255) << 8) | Math.round(lerp(A.z, B.z, t) * 255);
};
// Unit-height fir (y 0..1). Scale the instance to the tree's height.
export function firGeometry(seed = 1, o = {}) {
  const R = mulberry(seed);
  const tiers = o.tiers ?? 11, K = o.sides ?? 12;
  const trunk = new THREE.CylinderGeometry(0.004, 0.019, 0.95, 7, 1, true);
  trunk.translate(0, 0.475, 0);
  { const tu = trunk.attributes.uv; for (let i = 0; i < tu.count; i++) tu.setX(i, tu.getX(i) * 0.4); }   // fewer bark strokes than needle strokes
  // a warm grey bark, as dark as the painted trunks (it was a pale 0xa59c91: a flat bar beside them)
  const parts = [{ geo: trunk, color: o.trunk ?? 0x7d7369, id: 0 }];
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const y0 = lerp(0.2, 0.9, Math.pow(t, 0.86));
    const h = lerp(0.16, 0.085, t);
    const r = lerp(0.185, 0.028, Math.pow(t, 0.78)) * (0.74 + R() * 0.5);
    parts.push({
      geo: tierGeo(r, h, K, R),
      matrix: T((R() - 0.5) * 0.02, y0, (R() - 0.5) * 0.02, R() * 6.28, (R() - 0.5) * 0.2, (R() - 0.5) * 0.2),
      color: mixHex(o.dark ?? 0x4f746d, o.light ?? 0x83a69a, t * 0.7 + R() * 0.3),
      id: i + 1,
    });
  }
  const leader = new THREE.ConeGeometry(0.011, 0.11, 5, 1, true);
  parts.push({ geo: leader, matrix: T(0, 0.955, 0), color: o.light ?? 0x83a69a, id: tiers + 1 });
  return mergeParts(parts);
}

// trees: [{ x, z, h, y?, rot?, wide?, lean?, tint? (hex multiplier) }]
// opts: seed, erode, ink, mist (default true: firs that stand beyond the painted ground dissolve)
export function firs3D(trees, o = {}) {
  const geo = firGeometry(o.seed ?? 3, o);
  const mat = wash(0xffffff, {
    vertexColors: true, partId: true, side: THREE.DoubleSide, erode: o.erode ?? 0.34,
    gran: 1.0, mottle: 1.5, pool: 1.0, gaps: 0.35, scale: 1.4, streak: [1, 0.6], drip: [0.5, 0.5], settle: 0.6, bleed: 1.8,
    haze: 1, ink: o.ink ?? 0.6, bands: [0.24, 0.5], soft: 0.06, shadowWob: 0.3, hatchUv: [34, 0, 0.26, 0.7],
    lowEdge: [1.3, 0.75, 1.0],                             // no paper pass: draw the ragged skirt edge in the surface
    mist: o.mist !== false,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, trees.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const colors = new Float32Array(trees.length * 3);
  trees.forEach((t, i) => {
    e.set((t.lean ?? 0) * 0.5, t.rot ?? i * 2.4, t.lean ?? 0);
    q.setFromEuler(e);
    const w = t.h * (t.wide ?? 1);
    m.compose(new THREE.Vector3(t.x, t.y ?? 0, t.z), q, new THREE.Vector3(w, t.h, w));
    mesh.setMatrixAt(i, m);
    const c = hexV3(t.tint ?? 0xffffff);
    colors[i * 3] = c.x; colors[i * 3 + 1] = c.y; colors[i * 3 + 2] = c.z;
  });
  mesh.instanceColor = new THREE.InstancedBufferAttribute(colors, 3);
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

// ---------------------------------------------------------------------------------------------
// pnwWorld: the painted Northwest around a model, in one call
// ---------------------------------------------------------------------------------------------
// The default preset: the live home hero's three paintings as five layers (spike notes 4.6).
//   art      file under opts.base (assets/img/)
//   depth    metres behind the model where the layer is imagined to be. It only drives parallax:
//            every layer is drawn behind all 3D content, whatever its depth.
//   gain     how much of the true parallax the layer shows (true parallax would run it off screen)
//   slip     most it may slide sideways, NDC (the layer is also never allowed to show an edge)
//   zoom     how much of the true size change it shows when the camera dollies
//   full     the layer spans the frame: it is kept covering the canvas from side to side
//   reachTop the layer is stretched upward (about the horizon) when it would stop short of the top of the canvas
//   follow   slide and zoom exactly like the named layer (a cut from the same painting)
//   overlay  drawn after the paper pass, in front of everything (lives in stage.overlay)
//   groundV  on this layer, v (0 top, 1 bottom) where the 3D ground's far edge tucks under it
//   mistV    on this layer, [v where things standing on the ground start to dissolve, v where they are gone]
//   everything else is passed to paintedPiece()
export const PNW_LAYERS = [
  { name: 'sky', art: 'wc-sky-rainier.jpg', depth: 400, gain: 0.145, slip: 0.3, zoom: 0.25, full: true, reachTop: true,
    key: false, feather: [0.03, 0.035, 0.03, 0.30], wobble: 0.09, grow: 1.25, order: -50 },
  { name: 'water', art: 'wc-water-ferry.jpg', depth: 38, gain: 0.14, slip: 0.22, zoom: 0.5, full: true,
    rect: [0, 0.42, 1, 1], clearAbove: [0.50, 0.03], solidBelow: [0.808, 0.012], solid: [[0.148, 0.775, 0.315, 0.86]],
    feather: [0.02, 0, 0.02, 0.06], grow: 1.15, order: -40 },
  { name: 'near', art: 'wc-fore-craftsman.jpg', depth: 14, gain: 0.108, slip: 0.14, zoom: 0.5, full: true,
    rect: [0, 0, 1, 1], shift: [0, 0.10], grow: 1.1,
    solid: [[0.515, 0.662, 0.745, 0.80], [0.74, 0.635, 0.872, 0.80], [0.605, 0.54, 0.655, 0.60]],
    feather: [0, 0, 0, 0.10], order: -30, groundV: 0.905, mistV: [0.835, 0.80] },
  { name: 'front', art: 'wc-fore-craftsman.jpg', follow: 'near', overlay: true,
    rect: [0, 0, 0.24, 1], key: [0.4, 0.92], pale: [0.085, 0.56, 0.26, 0.86], feather: [0.07, 0, 0.25, 0.08], order: 10 },
];
// Plants cut from the foreground painting, standing on the 3D ground around the model.
// at: [angle in degrees around the footprint (0 = +x, 90 = toward the rest camera), metres outside it]
// sprigs: a rectangle of the painting [u0, v0, u1, v1], or { rect, pale, paleKey } when a pale painted
// thing shares the rectangle (inside `pale` only dark ink and olive leaves stay: see paintedPiece).
export const PNW_PLANTS = {
  art: 'wc-fore-craftsman.jpg', key: [0.42, 0.74], glaze: false, feather: [0.12, 0.08, 0.12, 0.22],
  sprigs: {
    a: { rect: [0.452, 0.735, 0.492, 0.875], pale: [0.474, 0.72, 0.50, 0.808], paleKey: [0.1, 0.2] },   // a pale blue painted fir stands behind its upper right corner
    b: [0.322, 0.825, 0.368, 0.935],
  },
  spots: [
    { sprig: 'a', at: [160, 0.55], h: 0.62 }, { sprig: 'b', at: [38, 0.3], h: 0.42 }, { sprig: 'a', at: [-8, 0.6], h: 0.7 },
    { sprig: 'b', at: [188, 1.0], h: 0.5 }, { sprig: 'b', at: [118, 0.35], h: 0.36 }, { sprig: 'a', at: [-22, 3.9], h: 0.66 },
  ],
};
// The stand of 3D firs of the spike, pushed out by the size of the footprint.
const PNW_FIRS = [
  [-1, -2.5, -2.6, 6.4], [-1, -1.1, -5.6, 4.6], [1, 5.0, -8.6, 7.0], [1, 1.0, -10.4, 5.4],
  [-1, -8.1, -5.5, 6.6], [-1, -10.6, -11.5, 7.4], [-1, -0.6, -12.5, 5.2], [1, -0.8, -12.8, 4.6],
  [1, 7.1, -10.5, 6.4], [1, 10.1, -12.5, 7.2], [1, 12.1, -7.5, 6.4], [-1, -14.1, -8, 6.8],
  [-1, -13.5, 3.5, 6.2], [1, 14.2, 2.5, 6.6],
];

const softSat = (x, lim) => (lim > 1e-6 ? lim * Math.tanh(x / lim) : 0);
const SLIP_REF = 2.94;                        // a 24 degree lens at 16:10, so a layer slips by the same share of the canvas on any screen
const MIST_LEAD = 0.15;                       // how far toward the lawn's far edge the mist band starts (0 = the layer's own mistV[0], 1 = at the edge).
                                              // More would be a slower fade, but it also thins trees that stand solid at a 14 degree rest pose.
const CUT = { lift: 0.035, feather: 0.03, wobble: 0.07 };   // the lawn's far edge on screen, NDC: above the tuck line, soft edge, raggedness

// pnwWorld(stage, opts) -> world
//   stage: an NprStage (uses stage.scene, stage.overlay, stage.camera, stage.invalidate, stage.canvas)
//   opts.base        folder of the paintings, default 'https://duetright.github.io/3d-site/r/20261211-6/assets/img/'
//   opts.layers      layer list (default PNW_LAYERS); see the fields above
//   opts.frame       { cover 1.16, minHeight 0.5, focusU 0.5 | (aspect) => u, horizonV 0.795, horizonMax 0.4, aspect }
//   opts.footprint   { rx 2.3, rz 2.0, x 0, z 0 }: the model's footing; grass, plants and firs keep out of it
//   opts.ground      false, or { color, soft, scale, opacity, y }
//   opts.tufts       false, or { count 150, radius 15, ring 46, seed 11 }
//   opts.plants      false, or a PNW_PLANTS-shaped object
//   opts.firs        true (the default stand: shorter around a small footing), false, or [{ x, z, h, rot, wide, lean, tint }]
//   opts.damp        soft dark patch under the footprint when there is no shadow map (default: on, low tier only)
//   opts.wait        false to leave the canvas alone; default: the canvas gets class "wc-wait" until the art
//                    has loaded and a frame has been drawn, then "wc-ready" (css/v2.css fades it in)
// world.ready        promise; resolves when every painting has loaded (a failed one is hidden) and a frame is drawn
// world.fit(restCam, { pivot }) marks the pose where the layers sit square. Call it when the rest pose changes.
// world.update(camera) re-registers layers, ground and plants. NprStage calls it before every frame.
// world.group / world.overlayGroup, world.layers[name], world.ground, world.tufts, world.firs, world.plants
// world.setPaintings(bool) hides or shows the paintings (ground, grass and firs stay)
// world.invalidate() re-registers on the next frame · world.dispose() frees paintings, geometry and materials
export function pnwWorld(stage, opts = {}) {
  const base = opts.base ?? 'https://duetright.github.io/3d-site/r/20261211-6/assets/img/';
  const F = { cover: 1.16, minHeight: 0.5, horizonMax: 0.4, ...(opts.frame || {}) };
  const fp = { rx: 2.3, rz: 2.0, x: 0, z: 0, ...(opts.footprint || {}) };
  const gy = (opts.ground && opts.ground.y) || 0;
  const world = { group: new THREE.Group(), overlayGroup: new THREE.Group(), layers: {}, pieces: [], plants: [], ground: null, tufts: null, firs: null, frame: null, reach: 0, isReady: false };
  world.group.name = 'pnw-world'; world.overlayGroup.name = 'pnw-world-front';
  stage.scene.add(world.group);
  (stage.overlay || stage.scene).add(world.overlayGroup);

  // ---------- the art ----------
  const texes = new Map();
  let pending = 0, drawn = false;
  let resolveReady;
  world.ready = new Promise((res) => { resolveReady = res; });
  const canvas = stage.canvas;
  const wait = opts.wait !== false && canvas && canvas.classList;
  if (wait) { canvas.classList.remove('wc-ready'); canvas.classList.add('wc-wait'); }
  const finish = () => {
    if (world.isReady) return;
    world.isReady = true;
    dirty = true;
    stage.invalidate();
    const show = () => { if (wait) { canvas.classList.remove('wc-wait'); canvas.classList.add('wc-ready'); } resolveReady(world); };
    // one frame with every painting in place before the canvas shows
    if (typeof stage.renderNow === 'function' && !stage.running) { try { stage.renderNow(0); } catch (e) { /* draw on the next tick instead */ } }
    requestAnimationFrame(() => requestAnimationFrame(show));
    setTimeout(show, 400);                                  // rAF does not fire in a hidden tab
  };
  const tex = (file) => {
    if (texes.has(file)) return texes.get(file);
    pending++;
    const done = () => { pending--; dirty = true; stage.invalidate(); if (pending === 0 && drawn) finish(); };
    const t = loadArt(base + file, done, () => { t.userData.failed = true; for (const p of world.pieces) if (p.material.uniforms.uArt.value === t) p.visible = false; for (const p of world.plants) if (p.material.uniforms.uArt.value === t) p.visible = false; done(); });
    texes.set(file, t);
    return t;
  };

  const specs = (opts.layers || PNW_LAYERS).map((s) => ({ ...s }));
  for (const s of specs) {
    const { name, art, depth, gain, slip, zoom, full, reachTop, follow, overlay, groundV, mistV, ...piece } = s;
    const mesh = paintedPiece(tex(art), { ...piece, final: !!overlay });
    mesh.name = 'layer-' + name;
    mesh.userData.spec = s;
    (overlay ? world.overlayGroup : world.group).add(mesh);
    world.layers[name] = mesh;
    world.pieces.push(mesh);
  }

  // ---------- ground, damp patch, grass, plants, firs ----------
  if (opts.ground !== false) {
    world.ground = paintedGround({ ...(opts.ground || {}) });
    world.group.add(world.ground);
  }
  const noShadows = !(stage.renderer && stage.renderer.shadowMap.enabled);
  const plantSpec = opts.plants === false ? null : { ...PNW_PLANTS, ...(opts.plants || {}) };
  const plantTex = plantSpec ? tex(plantSpec.art) : null;
  const drop = (o) => { if (!o) return; world.group.remove(o); if (o.geometry && o.geometry !== unitPlane()) o.geometry.dispose(); if (o.material) o.material.dispose(); };
  // Everything that is laid out around the model's footing. Runs once, and again from setFootprint().
  function dress() {
    drop(world.damp); drop(world.firs); drop(world.tufts); drop(world.shade);
    for (const p of world.plants) drop(p);
    world.damp = world.firs = world.tufts = world.shade = null; world.plants = [];
    if (opts.damp ?? noShadows) {
      const d = glowDecal(0x4f5a45, Math.max(fp.rx, fp.rz) * 1.9, 0.62);
      d.rotation.x = -Math.PI / 2; d.scale.x = Math.max(1, fp.rx / fp.rz) * 1.1; d.position.set(fp.x + 0.3, gy + 0.012, fp.z - 0.2); d.renderOrder = -7;
      world.group.add(d); world.damp = d;
    }
    // A small model is framed from close by, where full-grown firs fill the picture and every top is
    // cut by the sheet: the default stand is shorter around a small footing (0.6 to 1 times).
    const kf = clamp(Math.max(fp.rx, fp.rz) / 2.1, 0.6, 1);
    const firList = opts.firs === false ? [] : Array.isArray(opts.firs) ? opts.firs
      : PNW_FIRS.map(([side, dx, z, h], i) => ({ x: fp.x + side * fp.rx + dx, z: fp.z + z - (z < -3 ? Math.max(0, fp.rz - 2) : 0), h: h * kf, rot: i * 2.4, wide: 0.9 + ((i * 37) % 10) * 0.024, lean: (((i * 53) % 7) - 3) * 0.008 }));
    if (firList.length) {
      world.firs = firs3D(firList, { seed: 4, ...(opts.firOpts || {}) });
      world.firs.castShadow = false;                          // the shadow map only covers the model: a cone's shadow would be cut off
      world.group.add(world.firs);
      // the shade under each tree is a soft wash instead, pulled a little toward where the shadow falls
      const L = stage.look ? stage.look.lightDir : U.uLightDir.value, sl = Math.hypot(L.x, L.z) || 1;
      world.shade = shadePatches(firList.map((t) => ({ x: t.x - (L.x / sl) * t.h * 0.1, z: t.z - (L.z / sl) * t.h * 0.1, r: t.h * 0.3, sx: 1.25, rot: Math.atan2(L.x, L.z) + Math.PI / 2 })), { y: gy, opacity: 0.42 });
      world.group.add(world.shade);
    }
    if (opts.tufts !== false) {
      const tc = { count: 150, radius: 15, ring: 46, seed: 11, ...(opts.tufts || {}) };
      let sd = tc.seed;
      const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      const spots = [];
      for (let i = 0; i < tc.ring; i++) {                     // a ring around the model's footing
        const a = R() * Math.PI * 2, k = 1.08 + R() * 0.72;
        spots.push({ x: fp.x + Math.cos(a) * fp.rx * k, z: fp.z + Math.sin(a) * fp.rz * k, s: 0.16 + R() * 0.2 });
      }
      for (let i = 0; i < tc.count; i++) {                    // scattered over the island
        const a = R() * Math.PI * 2, r = Math.sqrt(R()) * (tc.radius + Math.max(fp.rx, fp.rz) - 2.3);
        spots.push({ x: fp.x + Math.cos(a) * r * 1.15, z: fp.z + Math.sin(a) * r - 2, s: 0.14 + R() * 0.24 });
      }
      for (const tr of firList) for (let k = 0; k < 4; k++) spots.push({ x: tr.x + (R() - 0.5) * 1.2, z: tr.z + 0.15 + R() * 0.5, s: 0.2 + R() * 0.25 });
      const out = (sp) => ((sp.x - fp.x) / (fp.rx + 0.05)) ** 2 + ((sp.z - fp.z) / (fp.rz + 0.05)) ** 2 > 1;
      world.tufts = inkTufts(spots.filter(out), { y: gy, ...(opts.tuftOpts || {}) });
      world.group.add(world.tufts);
    }
    if (plantSpec) {
      for (const sp of plantSpec.spots) {
        const a = (sp.at[0] * Math.PI) / 180, k = 1 + sp.at[1] / Math.max(fp.rx, fp.rz);
        const x = sp.x ?? fp.x + Math.cos(a) * fp.rx * k, z = sp.z ?? fp.z + Math.sin(a) * fp.rz * k;
        const sg = plantSpec.sprigs[sp.sprig], cutOut = Array.isArray(sg) ? { rect: sg } : sg;
        const p = paintedPiece(plantTex, { ...cutOut, key: plantSpec.key, glaze: plantSpec.glaze, feather: plantSpec.feather, order: -5 });
        standPiece(p, x, z, sp.h, 0.04, gy);
        p.visible = paintingsOn && !plantTex.userData.failed;
        world.group.add(p); world.plants.push(p);
      }
    }
  }
  let paintingsOn = true;
  dress();
  // Re-lays grass, plants, firs and the damp patch around a new footing (the model sheet does this
  // when it switches models). A page with one model passes opts.footprint once instead.
  world.setFootprint = (f = {}) => {
    Object.assign(fp, f);
    rest.pivot.set(fp.x, gy, fp.z);
    dress();
    if (stage.shadowsDirty) stage.shadowsDirty();
    world.invalidate();
    return world;
  };
  world.footprint = fp;

  // ---------- registration ----------
  const rest = { set: false, pivot: new THREE.Vector3(fp.x, gy, fp.z), fwd: new THREE.Vector3(0, 0, -1), layer: new Map() };
  const A = new THREE.Vector3(), camPos = new THREE.Vector3(), camQ = new THREE.Quaternion(), camS = new THREE.Vector3();
  const fwdH = new THREE.Vector3(), tmp = new THREE.Vector3();
  const last = new Float64Array(32);            // (a Float32Array never compared equal to the camera's doubles: the world re-registered on every frame)
  let dirty = true;
  const anchorOf = (s) => A.copy(rest.pivot).addScaledVector(rest.fwd, s.depth ?? 30);
  // Where a layer's imagined place in the world sits for a camera: x is the sine of its bearing off
  // the view axis (bounded, and continuous all the way round, unlike a projected screen x), z its distance.
  function sight(cam, s, out) {
    tmp.copy(anchorOf(s)).applyMatrix4(cam.matrixWorldInverse);
    const len = Math.max(0.5, tmp.length());
    out.x = tmp.x / len;
    out.z = len;
    return out;
  }
  const sA = { x: 0, z: 1 };

  world.fit = (restCam, o = {}) => {
    const cam = restCam || stage.camera;
    cam.updateMatrixWorld();
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    if (o.pivot) rest.pivot.copy(o.pivot);
    cam.matrixWorld.decompose(camPos, camQ, camS);
    rest.fwd.set(0, 0, -1).applyQuaternion(camQ); rest.fwd.y = 0;
    if (rest.fwd.lengthSq() < 1e-6) rest.fwd.set(0, 0, -1); else rest.fwd.normalize();
    for (const s of specs) { if (s.follow) continue; const r = sight(cam, s, { x: 0, z: 1 }); rest.layer.set(s.name, r); }
    rest.set = true;
    dirty = true;
    stage.invalidate();
    return world;
  };

  // The mist line, the grass fade and the haze live in uniforms every material shares, so each
  // world writes its own values back before each of its frames (two stages can share a page).
  const sh = { mist: new THREE.Vector3(9, 10, 1), tuft: new THREE.Vector2(16, 36), haze: new THREE.Vector2(15, 60) };
  const shared = () => { U.uMist.value.copy(sh.mist); TUFT_FADE.value.copy(sh.tuft); U.uHaze.value.copy(sh.haze); };
  const state = new Map();     // layer name -> { slip, zoom, cx, cy, hw, hh } of the last frame
  world.update = (camera) => {
    const cam = camera || stage.camera;
    cam.updateMatrixWorld();
    // nothing moved: nothing to do
    const mw = cam.matrixWorld.elements, pe = cam.projectionMatrix.elements;
    let same = !dirty;
    for (let i = 0; i < 16; i++) { if (last[i] !== mw[i] || last[16 + i] !== pe[i]) same = false; last[i] = mw[i]; last[16 + i] = pe[i]; }
    if (same) { shared(); return false; }
    dirty = false;
    if (!rest.set) world.fit(cam);
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    cam.matrixWorld.decompose(camPos, camQ, camS);
    const aspect = pe[5] / pe[0];
    fwdH.set(0, 0, -1).applyQuaternion(camQ);
    const pitch = Math.asin(clamp(-fwdH.y, -1, 1));                  // looking down is positive
    // The painted horizon follows the camera's true horizon while that is low on the screen, and
    // is pinned below horizonMax when the camera looks down (a stage set seen from a balcony).
    const trueH = -pe[9] + pe[5] * Math.tan(clamp(pitch, -1.2, 1.2));
    const horizon = trueH <= 0 ? trueH : softSat(trueH, F.horizonMax);
    const focusU = typeof F.focusU === 'function' ? F.focusU(aspect) : (F.focusU ?? (aspect < 0.8 ? 0.64 : 0.5));
    const frame = frameAt(aspect, horizon, { ...F, focusU });
    world.frame = frame;
    const m = 0.03;                                                  // margin kept beyond the canvas edge, NDC
    let groundLine = null, mist = null;
    for (const mesh of world.pieces) {
      const s = mesh.userData.spec;
      if (s.follow) continue;
      const { rect, grow, shift, feather } = mesh.userData.piece;
      const r0 = rest.layer.get(s.name) || { x: 0, z: 1 };
      sight(cam, s, sA);
      // size: a share of the true change when the camera dollies
      let zoom = clamp(1 + (s.zoom ?? 0.5) * (r0.z / sA.z - 1), 0.8, 1.7);
      let hw = (rect[2] - rect[0]) * 0.5 * frame.w * grow * zoom, hh = (rect[3] - rect[1]) * 0.5 * frame.h * grow * zoom;
      let cx = frame.focusX + (frame.x0 + ((rect[0] + rect[2]) * 0.5 + shift[0]) * frame.w - frame.focusX) * zoom;
      let cy = horizon + (frame.yTop - ((rect[1] + rect[3]) * 0.5 + shift[1]) * frame.h - horizon) * zoom;
      let slip = 0;
      if (s.full) {
        // the part of the layer that may be on screen, without its feathered sides
        let L = cx - hw + feather[0] * 2 * hw, Rr = cx + hw - feather[2] * 2 * hw;
        const need = 2 + 2 * m;
        if (Rr - L < need) {                                         // too narrow for this canvas: grow it about the horizon
          const k = need / (Rr - L) * 1.01;
          zoom *= k; hw *= k; hh *= k; cx = frame.focusX + (cx - frame.focusX) * k; cy = horizon + (cy - horizon) * k;
          L = cx - hw + feather[0] * 2 * hw; Rr = cx + hw - feather[2] * 2 * hw;
        }
        const room = Math.max(0, Math.min(-1 - m - L, Rr - 1 - m, s.slip ?? 0.2));
        slip = softSat((s.gain ?? 0.1) * SLIP_REF * (sA.x - r0.x), room);
        cx += slip;
        cx = clamp(cx, 1 + m - (hw - feather[2] * 2 * hw), -1 - m + (hw - feather[0] * 2 * hw));   // never show an edge
      } else {
        slip = softSat((s.gain ?? 0.1) * SLIP_REF * (sA.x - r0.x), s.slip ?? 0.2);
        cx += slip;
      }
      if (s.reachTop) {                                              // a tall phone at eye level: the sky would stop short of the top
        const top = cy + hh - feather[1] * 2 * hh;
        if (top < 1 + m && top > horizon + 0.05) {
          const k = Math.min(1.6, (1 + m - horizon) / (top - horizon));
          const bottom = horizon + (cy - hh - horizon) * k, t2 = horizon + (cy + hh - horizon) * k;
          cy = (bottom + t2) / 2; hh = (t2 - bottom) / 2;
        }
      }
      state.set(s.name, { slip, zoom, cx, cy, hw, hh });
      const far = cam.far * (0.9 - 0.02 * world.pieces.indexOf(mesh));
      placeRect(mesh, cam, cx, cy, hw, hh, s.overlay ? Math.min(10, cam.far * 0.5) : far);
      if (s.groundV !== undefined) groundLine = cy + hh - s.groundV * 2 * hh;
      if (s.mistV) mist = [cy + hh - s.mistV[0] * 2 * hh, cy + hh - s.mistV[1] * 2 * hh];
    }
    for (const mesh of world.pieces) {                                // cuts that ride on another layer
      const s = mesh.userData.spec;
      if (!s.follow) continue;
      const st = state.get(s.follow), host = world.layers[s.follow];
      if (!st || !host) continue;
      const hp = host.userData.piece, { rect, grow, shift } = mesh.userData.piece;
      // the same painting, the same registration: place this rectangle where the host shows it
      const hu0 = hp.rect[0], hu1 = hp.rect[2], hv0 = hp.rect[1], hv1 = hp.rect[3];
      const uMid = (rect[0] + rect[2]) * 0.5 + shift[0], vMid = (rect[1] + rect[3]) * 0.5 + shift[1];
      const cx = st.cx + ((uMid - (hu0 + hu1) * 0.5) / (hu1 - hu0)) * 2 * st.hw;
      const cy = st.cy - ((vMid - (hv0 + hv1) * 0.5) / (hv1 - hv0)) * 2 * st.hh;
      const hw = (rect[2] - rect[0]) / (hu1 - hu0) * st.hw * grow, hh = (rect[3] - rect[1]) / (hv1 - hv0) * st.hh * grow;
      placeRect(mesh, cam, cx, cy, hw, hh, s.overlay ? Math.min(10, cam.far * 0.5) : cam.far * 0.8);
    }
    // ground island: its far edge tucks under the bottom of the nearest painting
    if (groundLine === null) groundLine = Math.min(horizon - 0.08, frame.yTop - 1.03 * frame.h);
    const lawnLine = Math.min(groundLine, trueH - 0.02);
    if (world.ground) {
      // The island runs on past the line and is cut along it on screen, a little above it so the
      // ragged edge hides under the painting: no bays of bare paper when the camera looks down.
      world.reach = fitIsland(world.ground, cam, lawnLine, { y: gy, spread: 1.35 });
      world.ground.material.uniforms.uGroundCut.value.set(lawnLine + CUT.lift, CUT.feather, CUT.wobble);
    }
    // Things on the ground that stand beyond the painted hill go into the mist instead of floating
    // over the water. The band starts well before the layer's own mist line, toward the lawn's far
    // edge, so a tree fades over many degrees of look-down instead of two.
    if (mist) sh.mist.set(mist[0] - MIST_LEAD * Math.max(0, mist[0] - lawnLine), Math.max(mist[1], mist[0] + 0.02), 1);
    else sh.mist.set(horizon - 0.1, horizon, 1);
    // ink grass thins out with distance from wherever the camera is
    const dPivot = Math.hypot(camPos.x - rest.pivot.x, camPos.z - rest.pivot.z);
    sh.tuft.set(dPivot + 5, dPivot + 26);
    // distance haze starts behind the model wherever the camera stands
    const d3 = camPos.distanceTo(rest.pivot);
    sh.haze.set(d3 + 4, d3 + 50);
    shared();
    // plants are flat cut-outs: keep them turned to the camera, and let them go into the mist with
    // the grass (one that stands beyond the lawn's far edge would sit on the painted porch)
    for (const p of world.plants) {
      p.rotation.set(0, Math.atan2(camPos.x - p.position.x, camPos.z - p.position.z), 0); p.updateMatrixWorld();
      tmp.set(p.position.x, gy, p.position.z).project(cam);
      const t = clamp((tmp.y - sh.mist.x) / Math.max(1e-4, sh.mist.y - sh.mist.x), 0, 1);
      p.material.uniforms.uFx.value.x = 1 - t * t * (3 - 2 * t);
    }
    return true;
  };
  world.invalidate = () => { dirty = true; stage.invalidate(); };
  world.setPaintings = (on) => {
    paintingsOn = !!on;
    for (const p of world.pieces) p.visible = on && !p.material.uniforms.uArt.value.userData.failed;
    for (const p of world.plants) p.visible = on && !p.material.uniforms.uArt.value.userData.failed;
    world.invalidate();
  };
  world.state = state;

  let offDraw = null;
  if (typeof stage.beforeDraw === 'function') offDraw = stage.beforeDraw((cam) => { world.update(cam); if (!drawn) { drawn = true; if (pending === 0) setTimeout(finish, 0); } });
  else drawn = true;
  // Frees what the world made: the paintings (about 17 MB of textures per stage), its geometry and
  // its materials, and takes it off the stage. NprStage.dispose() calls it.
  world.dispose = () => {
    if (world.disposed) return;
    world.disposed = true;
    if (typeof offDraw === 'function') offDraw();
    drop(world.damp); drop(world.firs); drop(world.tufts); drop(world.shade);
    for (const p of world.plants) drop(p);
    for (const p of world.pieces) p.material.dispose();
    if (world.ground) { world.ground.geometry.dispose(); world.ground.material.dispose(); }
    for (const t of texes.values()) t.dispose();
    stage.scene.remove(world.group);
    (stage.overlay || stage.scene).remove(world.overlayGroup);
  };
  if (typeof stage.onDispose === 'function') stage.onDispose(world.dispose);
  if (pending === 0 && drawn) finish();
  stage.invalidate();
  return world;
}
