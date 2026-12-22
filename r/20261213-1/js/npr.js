// npr.js: the watercolor + ink look for procedural Three.js geometry (v2 engine).
// Grown from v2/spike/lib-npr.js. Notes for builders: v2/notes/engine.md.
//
// Everything here works in display (sRGB-encoded) values end to end: colours go in as hex,
// paintings are sampled raw, and the last pass writes straight to the canvas. That keeps 8-bit
// render targets free of banding and makes "multiply" behave like it does on paper.
//
// Exports: U (shared uniforms) · NprPipeline · wash · surface · SURFACE · glass · decal · glowDecal ·
//          watercolorize · bathPick · setWash · seedWash · addHull · makeNoiseTexture · registerNpr · GLSL_PAPER · hexV3 · nprState
import * as THREE from 'three';

export const hexV3 = (hex) => new THREE.Vector3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);

// ---------------------------------------------------------------------------------------------
// Shared uniforms (one object per uniform, referenced by every NPR material and by the paper pass)
// ---------------------------------------------------------------------------------------------
export const U = {
  uNoise: { value: null },                                   // RGBA noise: R tooth, G clumps, B cloud, A cloud 2
  uRes: { value: new THREE.Vector2(2, 2) },                  // drawing buffer size, device px
  uDpr: { value: 1 },
  uDirect: { value: 0 },                                     // 1 = no paper pass: materials finish themselves
  uPaper: { value: hexV3(0xfffdfa) },
  uInk: { value: hexV3(0x2c2b2e) },
  uInkAlpha: { value: 0.7 },
  uLightDir: { value: new THREE.Vector3(-0.25, 0.85, 0.46).normalize() },   // surface -> light, world space
  uGlaze1: { value: new THREE.Vector3(0.905, 0.915, 0.91) },  // first shade glaze (multiply)
  uGlaze2: { value: new THREE.Vector3(0.87, 0.89, 0.90) },  // second shade glaze
  uGlazeS: { value: new THREE.Vector3(0.76, 0.80, 0.82) },   // cast-shadow glaze, a touch of teal
  uSkyTint: { value: new THREE.Vector3(0.965, 0.99, 1.0) },  // up-facing surfaces borrow the sky
  uGroundTint: { value: new THREE.Vector3(1.0, 0.985, 0.94) }, // down-facing surfaces borrow the ground
  uHazeColor: { value: hexV3(0xe6ece7) },
  uHaze: { value: new THREE.Vector2(15, 60) },               // start, end distance from the camera
  uGrain: { value: 0.012 },                                  // paper tooth multiply (UX round 2: 0.035 read as grey speckle on bare paper)
  uDeckle: { value: new THREE.Vector4(14, 14, 14, 14) },     // sheet inset, CSS px: left, bottom, right, top
  uDeckleShape: { value: new THREE.Vector4(26, 80, 5, 1) },  // wobble px, corner radius px, feather px, on
  uWashAll: { value: 1 },                                    // global paint-in: 0 = ink drawing on bare paper
  uWashSweep: { value: 0.6 },                                // paint-in runs down each face this much (0 = pure blooms)
  uSunInv: { value: 1 / 18 },                                // 1 / width of the square the shadow map covers (NprStage.setSun keeps it)
  uMist: { value: new THREE.Vector3(9, 10, 1) },             // screen height (NDC y) of an object's footing where `mist` objects start to shrink away, where they are gone, amount
};

// ---------------------------------------------------------------------------------------------
// GLSL shared by the materials (direct path) and the paper pass
// ---------------------------------------------------------------------------------------------
export const GLSL_PAPER = /* glsl */ `
uniform sampler2D uNoise;
uniform vec2 uRes;
uniform float uDpr;
uniform float uDirect;
uniform vec3 uPaper;
uniform float uGrain;
uniform vec4 uDeckle;
uniform vec4 uDeckleShape;
// Signed distance (CSS px) to the hand-torn edge of the sheet; positive inside.
float nprDeckleDist(vec2 fragCoord) {
  vec2 q = fragCoord / uDpr;
  vec2 size = uRes / uDpr;
  vec2 lo = uDeckle.xy, hi = size - uDeckle.zw;
  vec2 c = (lo + hi) * 0.5, h = (hi - lo) * 0.5;
  float r = min(uDeckleShape.y, min(h.x, h.y));
  vec2 dq = abs(q - c) - (h - r);
  float d = r - (length(max(dq, 0.0)) + min(max(dq.x, dq.y), 0.0));
  float amp = uDeckleShape.x;
  if (d > amp * 1.9 + 16.0) return 1.0e4;
  vec4 nl = textureLod(uNoise, q / 610.0 + vec2(0.21, 0.63), 0.0);
  vec4 nm = textureLod(uNoise, q / 173.0 + vec2(0.55, 0.12), 0.0);
  return d + (nl.b - 0.5) * 2.2 * amp + (nm.a - 0.5) * 0.7 * amp + (nm.g - 0.5) * 2.5;
}
// x: sheet alpha, y: pooled pigment just inside the edge of the sheet.
vec2 nprDeckle(vec2 fragCoord) {
  if (uDeckleShape.w < 0.5) return vec2(1.0, 0.0);
  float e = nprDeckleDist(fragCoord);
  float a = smoothstep(0.0, uDeckleShape.z, e);
  float rim = a * (1.0 - smoothstep(uDeckleShape.z, uDeckleShape.z + 12.0, e));
  return vec2(a, rim);
}
`;

const FS_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

function fullscreenTriangle() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  return g;
}

// ---------------------------------------------------------------------------------------------
// Noise texture, generated once on the GPU (tileable, 256 px, mipmapped)
// ---------------------------------------------------------------------------------------------
const NOISE_FRAG = /* glsl */ `
varying vec2 vUv;
float h21(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 x, float per, float seed) {
  vec2 i = floor(x), f = fract(x);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 s = vec2(seed * 37.0, seed * 17.0);
  float a = h21(mod(i, per) + s), b = h21(mod(i + vec2(1.0, 0.0), per) + s);
  float c = h21(mod(i + vec2(0.0, 1.0), per) + s), d = h21(mod(i + vec2(1.0, 1.0), per) + s);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 uv, float f0, float seed, float gain) {
  float s = 0.0, a = 1.0, n = 0.0;
  for (int o = 0; o < 4; o++) { float fr = f0 * exp2(float(o)); s += a * vn(uv * fr, fr, seed + float(o) * 3.0); n += a; a *= gain; }
  return s / n;
}
void main() {
  vec2 uv = vUv;
  vec2 warp = vec2(fbm(uv, 3.0, 11.0, 0.5), fbm(uv, 3.0, 23.0, 0.5)) - 0.5;
  float tooth = fbm(uv, 64.0, 1.0, 0.55);
  float clump = fbm(uv + warp * 0.03, 24.0, 5.0, 0.55);
  float cloudA = fbm(uv + warp * 0.12, 4.0, 9.0, 0.36);
  float cloudB = fbm(uv - warp.yx * 0.12, 5.0, 31.0, 0.36);
  gl_FragColor = clamp((vec4(tooth, clump, cloudA, cloudB) - 0.5) * vec4(2.4, 2.2, 2.0, 2.0) + 0.5, 0.0, 1.0);
}
`;

export function makeNoiseTexture(renderer, size = 256) { return makeNoiseTarget(renderer, size).texture; }
// The same, as the render target that owns the texture (so a pipeline can dispose it).
function makeNoiseTarget(renderer, size = 256) {
  const rt = new THREE.WebGLRenderTarget(size, size, {
    type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false,
    wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
    minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true,
  });
  return bakeNoise(renderer, rt);
}
// Draws the noise into a target (again after a lost WebGL context, which empties every target).
function bakeNoise(renderer, rt) {
  const mat = new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: NOISE_FRAG, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const scene = new THREE.Scene();
  const tri = new THREE.Mesh(fullscreenTriangle(), mat);
  tri.frustumCulled = false;
  scene.add(tri);
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(rt);
  renderer.render(scene, new THREE.Camera());
  renderer.setRenderTarget(prev);
  mat.dispose(); tri.geometry.dispose();
  return rt;
}

// ---------------------------------------------------------------------------------------------
// Which paths are live on this page. Materials may be created before a pipeline exists: they
// register here. As soon as one stage draws through the paper pass, every registered material
// declares the ink output (NPR_MRT), for good. A stage on the direct path can draw the same
// materials: its canvas has one colour buffer and the second output is dropped there. So stages
// on different paths can share a page. (Before the fix round the newest pipeline set the define
// for the whole page, and a stage on the other path blanked the rest with GL errors.)
//   state.mrt     a paper-pass stage exists or has existed
//   state.direct  the path of the newest stage (kept for callers that read it; a stage's own
//                 truth is stage.path)
// ---------------------------------------------------------------------------------------------
const state = { mrt: false, direct: false };
const registry = new Set();
// Hull outlines live on their own layer. A stage's camera sees it only on the direct path
// (NprStage does that), so nobody has to keep hull.visible in step with the path.
export const NPR_HULL_LAYER = 30;
function syncMaterial(m) {
  const want = state.mrt ? 1 : undefined;
  if (m.defines.NPR_MRT === want) return;
  if (want) m.defines.NPR_MRT = 1; else delete m.defines.NPR_MRT;
  m.needsUpdate = true;
}
// Any material drawn in the scene pass must write the ink buffer. wash, glass, decal, glowDecal and
// the world.js materials do. A hand-written ShaderMaterial can join in: declare
//   #ifdef NPR_MRT \n layout(location = 1) out highp vec4 gInk; \n #endif
// in its fragment shader, write gInk (vec4(0.0) for a transparent material), and register it.
// registerNpr sets NPR_MRT on it as soon as a paper-pass stage exists on the page.
export function registerNpr(material) {
  if (!material.defines) material.defines = {};
  if (!registry.has(material)) {
    registry.add(material);
    material.addEventListener('dispose', () => registry.delete(material));
  }
  syncMaterial(material);
  material.toneMapped = false;
  return material;
}
function syncAll() { for (const m of registry) syncMaterial(m); }

// ---------------------------------------------------------------------------------------------
// Watercolor surface material
// ---------------------------------------------------------------------------------------------
const WC_VERT = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
uniform float uId;
uniform float uIdHash;
uniform vec3 uSeed;     // per object: where it stood the first time it was drawn (see seedOf). Never its live position.
uniform vec3 uMist;
varying vec3 vWorldPos;
varying vec3 vObjPos;
varying vec3 vNormalW;
varying vec3 vNormalV;
varying vec3 vNormalO;
varying vec3 vTint;
varying vec2 vUv;
varying float vViewZ;
varying float vMist;
flat varying float vId;
flat varying float vPart;
#ifdef NPR_FLAT
varying vec3 vViewPos;
#endif
#ifdef NPR_PART_ID
attribute float aId;
#endif
float nprHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
vec3 nprToDisplay(vec3 c) { c = max(c, vec3(0.0)); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
void main() {
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  vec4 foot = vec4(0.0, 0.0, 0.0, 1.0);
  // The id (and with it the wash pattern) is seeded once per object, and per instance by its index:
  // a part that slides, drops in, turns or scales keeps its wash and its ink line on every frame.
  vec3 origin = uSeed;
  #ifdef USE_INSTANCING
    foot = instanceMatrix * foot;
    origin += float(gl_InstanceID) * vec3(1.37, 2.11, 0.73);
  #endif
  vMist = 0.0;
  #ifdef NPR_MIST
    // Something that stands beyond the painted ground would float over the painted water. It
    // goes into the mist instead, at full size: first pale and without ink, then it breaks up into
    // the paper (see the fragment shader). It used to shrink into its footing, which read as a toy.
    vec4 fc = projectionMatrix * viewMatrix * (modelMatrix * foot);
    if (fc.w > 0.0) vMist = uMist.z * smoothstep(uMist.x, uMist.y, fc.y / fc.w);
  #endif
  #include <project_vertex>
  #ifdef NPR_MIST
    if (vMist > 0.995) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);       // gone: no fragments at all
  #endif
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  vec4 wp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    wp = instanceMatrix * wp;
  #endif
  wp = modelMatrix * wp;
  vWorldPos = wp.xyz;
  vObjPos = position;
  vNormalO = normal;
  vNormalV = normalize(transformedNormal);
  vNormalW = normalize(inverseTransformDirection(transformedNormal, viewMatrix));
  vUv = uv;
  vViewZ = -mvPosition.z;
  #ifdef NPR_FLAT
    vViewPos = mvPosition.xyz;
  #endif
  float id = uId + uIdHash * nprHash(origin);
  vPart = 0.0;
  #ifdef NPR_PART_ID
    id += aId * 0.1373;
    vPart = aId;
  #endif
  vId = 0.06 + 0.94 * fract(id);
  vTint = vec3(1.0);
  #ifdef USE_COLOR
    vTint *= color.rgb;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vTint *= instanceColor.rgb;
  #endif
  #ifdef NPR_TINT_LINEAR
    vTint = nprToDisplay(vTint);          // THREE.Color values are linear; the wash wants display values
  #endif
}
`;

const WC_FRAG = /* glsl */ `
#include <common>
#include <packing>
uniform bool receiveShadow;
#include <shadowmap_pars_fragment>
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${GLSL_PAPER}
uniform vec3 uColor;
uniform float uOpacity;
#ifdef NPR_MAP
uniform sampler2D uMap;
uniform vec4 uMapXf;    // repeat x, repeat y, offset x, offset y
#endif
uniform vec3 uLightDir;
uniform vec3 uInk;
uniform float uInkAlpha;
uniform vec3 uGlaze1;
uniform vec3 uGlaze2;
uniform vec3 uGlazeS;
uniform vec3 uSkyTint;
uniform vec3 uGroundTint;
uniform vec3 uHazeColor;
uniform vec2 uHaze;
uniform vec4 uTex;      // granulation, mottle, pooled edges, paper gaps
uniform vec4 uTex2;     // mottle tiles per unit, settle, hue bleed, haze amount
uniform vec2 uStreak;   // stretch of the mottle (brush direction)
uniform vec2 uDrip;     // scale of the second, slower layer; make it lopsided for drips and streaks
uniform vec4 uShade;    // band 1 threshold, band 2 threshold, softness, cast shadow amount
uniform float uShadowWob; // hand-painted wobble of the cast-shadow edge, metres
uniform float uSunInv;
uniform float uInkW;    // ink weight handed to the paper pass
uniform vec4 uGlow;     // rgb, amount
uniform float uWash;    // 1 painted .. 0 bare paper (per object, see onBeforeRender)
uniform float uWashAll;
uniform float uWashSweep;
uniform vec2 uBorder;   // per object: does the geometry have a real face border along u, along v
uniform vec4 uEdge;     // in-shader ink border: width px, alpha, wobble px, 1 = only without a paper pass
uniform float uErode;   // ragged lower edge (fir tiers), in uv.y units
uniform vec4 uGround;   // radius x, radius z, on, edge softness
uniform float uGroundWob; // how ragged the edge of the ground island is
uniform vec3 uGroundCut; // the island also stops along a screen row: NDC y of the row, feather, wobble (pnwWorld sets it)
uniform vec3 uHatchA;   // object-space axis of drawn lines (siding, grain, grout)
uniform vec3 uHatchB;   // optional second axis (grid)
uniform vec4 uHatch;    // lines per unit, alpha, width px, wobble
uniform vec4 uHatchUv;  // strokes per unit of u, of v, alpha, width px
uniform float uHatchBrick; // 0 = plain grid; else each course along uHatchB shifts its uHatchA joints by this part of a tile (0.5 = offset tile)
uniform float uSheen;   // diagonal paper streaks (glass)
uniform vec2 uRim;      // see-through washes: a band of stronger tint inside the border (width CSS px, alpha): the green edge of a pane
varying vec3 vWorldPos;
varying vec3 vObjPos;
varying vec3 vNormalW;
varying vec3 vNormalV;
varying vec3 vNormalO;
varying vec3 vTint;
varying vec2 vUv;
varying float vViewZ;
varying float vMist;
flat varying float vId;
flat varying float vPart;
#ifdef NPR_FLAT
varying vec3 vViewPos;
#endif

float nprLine(float c, float widthPx) {
  float fwc = max(fwidth(c), 1.0e-5);
  float dl = abs(fract(c) - 0.5) / fwc / uDpr;
  return (1.0 - smoothstep(widthPx * 0.5, widthPx * 0.5 + 0.9, dl)) * (1.0 - smoothstep(0.18, 0.42, fwc));
}
vec3 nprToDisplay(vec3 c) { c = max(c, vec3(0.0)); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }

void main() {
  float face = gl_FrontFacing ? 1.0 : -1.0;
  #ifdef NPR_FLAT
    vec3 Nv = normalize(cross(dFdx(vViewPos), dFdy(vViewPos)));   // faceted: one normal per triangle, facing the eye
    vec3 Nw = inverseTransformDirection(Nv, viewMatrix);
  #else
    vec3 Nv = normalize(vNormalV) * face;
    vec3 Nw = normalize(vNormalW) * face;
  #endif

  // --- noise: wash variation anchored to the object (or to the world for the ground) + screen-anchored paper ---
  vec3 an = abs(vNormalO);
  vec3 npos = uGround.z > 0.5 ? vWorldPos : vObjPos;
  vec3 dpx = dFdx(npos), dpy = dFdy(npos);
  vec2 puv, gx, gy;
  if (an.y > max(an.x, an.z)) { puv = npos.xz; gx = dpx.xz; gy = dpy.xz; }
  else if (an.x > an.z) { puv = npos.zy; gx = dpx.zy; gy = dpy.zy; }
  else { puv = npos.xy; gx = dpx.xy; gy = dpy.xy; }
  vec2 sc = uStreak * uTex2.x;
  puv = puv * sc + vId * vec2(7.31, 3.17); gx *= sc; gy *= sc;
  vec4 nO = textureGrad(uNoise, puv, gx, gy);
  vec4 nO2 = textureGrad(uNoise, puv * uDrip + vec2(0.43, 0.71) + (nO.b - 0.5) * 0.22, gx * uDrip, gy * uDrip);
  vec4 nS = texture2D(uNoise, gl_FragCoord.xy / (uDpr * 256.0));
  float mot = (nO.b - 0.5) * 1.15 + (nO2.a - 0.5) * 0.95 * smoothstep(0.3, 0.7, nO2.b);
  // the ground seen at a grazing angle: its blotches would squash into stripes, so they calm down with distance
  if (uGround.z > 0.5) mot *= mix(0.22, 1.0, smoothstep(0.03, 0.3, abs(dot(normalize(cameraPosition - vWorldPos), Nw))));
  float tooth = nS.r, clump = nS.g;

  // --- mist: first the ink thins away and the wash pales a little; then the whole object thins
  //     out, at full size, like a wash lifted off the paper (a per-pixel dither with the paper tooth
  //     in it; the paper pass softens it into a see-through wash) ---
  float mistPale = 0.0, mistInk = 1.0;
  bool mistDrop = false;
  #ifdef NPR_MIST
    mistPale = smoothstep(0.05, 0.7, vMist) * 0.35;
    mistInk = 1.0 - smoothstep(0.05, 0.3, vMist);
    float mistGone = smoothstep(0.3, 1.0, vMist);
    float dith = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    mistDrop = mistGone > 0.0 && dith * 0.55 + tooth * 0.45 < mix(0.08, 0.97, mistGone);   // dropped at the end of main(): no derivative is taken after a discard
  #endif

  // --- face-border distance in CSS px (pooled pigment, paper slivers, drawn borders) ---
  vec2 fw = max(fwidth(vUv), vec2(1.0e-6));
  vec2 e2 = mix(vec2(1.0e4), min(vUv, 1.0 - vUv) / fw, uBorder);
  float epx = min(e2.x, e2.y) / uDpr;

  // --- ragged lower edge for foliage ---
  if (uErode > 0.0 && vPart > 0.5) {
    float er = textureGrad(uNoise, vec2(vUv.x * 9.0, vUv.y * 0.3) + vId * vec2(3.1, 1.7), dFdx(vUv) * vec2(9.0, 0.3), dFdy(vUv) * vec2(9.0, 0.3)).g;
    float er2 = textureGrad(uNoise, vec2(vUv.x * 2.0, vUv.y * 0.9) + vId * vec2(1.3, 5.9), dFdx(vUv) * vec2(2.0, 0.9), dFdy(vUv) * vec2(2.0, 0.9)).b;
    float thr = uErode * (0.08 + 0.62 * er + 0.38 * er2);
    if (vUv.y < thr) discard;
    epx = (vUv.y - thr) / fw.y / uDpr;
  }

  // --- base pigment ---
  vec3 col = uColor * vTint;
  float alpha = uOpacity;
  #ifdef NPR_MAP
    vec4 mt = texture2D(uMap, vUv * uMapXf.xy + uMapXf.zw);
    #ifdef NPR_MAP_ALPHA
      mt.rgb = min(mt.rgb / max(mt.a, 0.004), vec3(1.0));         // uploaded premultiplied: no dark fringe
      alpha *= mt.a;
    #endif
    #ifdef NPR_MAP_SRGB
      mt.rgb = nprToDisplay(mt.rgb);                              // an sRGB-tagged texture is sampled linear
    #endif
    col *= mt.rgb;
  #endif

  // --- light: two soft glaze bands by orientation, one more glaze for cast shadow ---
  float ndl = dot(Nw, uLightDir);
  float sh = 1.0;
  #ifdef USE_SHADOWMAP
  #if NUM_DIR_LIGHT_SHADOWS > 0
    if (receiveShadow) {
      vec4 sc4 = vDirectionalShadowCoord[0];
      sc4.xy += (nO.ba - 0.5) * uShadowWob * uSunInv * sc4.w;
      DirectionalLightShadow dls = directionalLightShadows[0];
      sh = getShadow(directionalShadowMap[0], dls.shadowMapSize, dls.shadowIntensity, dls.shadowBias, dls.shadowRadius, sc4);
    }
  #endif
  #endif
  float d = 0.5 - 0.5 * ndl + mot * 0.03 + (clump - 0.5) * 0.015;
  float g1 = smoothstep(uShade.x - uShade.z, uShade.x + uShade.z, d);
  float g2 = smoothstep(uShade.y - uShade.z, uShade.y + uShade.z, d);
  float castSh = (1.0 - sh) * smoothstep(0.08, 0.32, ndl) * uShade.w;
  col *= mix(vec3(1.0), uGlaze1, g1);
  col *= mix(vec3(1.0), uGlaze2, g2);
  col *= mix(vec3(1.0), uGlazeS, castSh);
  col *= mix(uGroundTint, uSkyTint, Nw.y * 0.5 + 0.5);
  float rim = g1 * (1.0 - g1) + g2 * (1.0 - g2) + castSh * (1.0 - castSh) * 1.5;

  // --- ground island: the wash simply stops, with a wet edge ---
  float gEdge = 0.0;
  if (uGround.z > 0.5) {
    float e = 1.0 - length(vObjPos.xz / uGround.xy) + (nO2.b - 0.5) * uGroundWob + (nO.g - 0.5) * 0.10;
    // The far edge is cut along a screen row as well (the row where the nearest painting takes over),
    // ragged by a fixed amount on screen. In ground units the edge of the island grows huge when the
    // camera looks down, and bays of bare paper opened between the lawn and the painting.
    float yn = gl_FragCoord.y / uRes.y * 2.0 - 1.0;
    float cut = (uGroundCut.x + ((nO2.b - 0.5) + (nO.g - 0.5) * 0.4) * uGroundCut.z - yn) / max(uGroundCut.y, 1.0e-4);
    e = min(e, cut * uGround.w);
    float ga = smoothstep(0.0, uGround.w, e);
    gEdge = ga * (1.0 - smoothstep(uGround.w, uGround.w * 3.5, e));
    alpha *= ga;
  }

  // --- pigment density: never a flat fill ---
  float pw = 2.8 * (0.5 + nO.a);
  float pool = (1.0 - smoothstep(0.0, pw, epx)) * uTex.z;
  pool *= pool;
  float dens = 1.0
    + uTex.y * mot * 0.42
    + uTex.x * ((tooth - 0.5) * 0.12 + (clump - 0.5) * 0.07)
    + uTex2.y * (0.5 - clamp(vUv.y, 0.0, 1.0)) * 0.18
    + rim * 0.5 + pool * 0.2 + gEdge * 0.45;
  col = pow(max(col, vec3(1.0e-4)), vec3(max(dens, 0.25)));
  col *= 1.0 + mot * uTex2.z * vec3(0.045, 0.004, -0.045);

  // --- unpainted paper: slivers along borders, dry-brush flecks in the lights ---
  float gap = (1.0 - smoothstep(0.6, 1.8, epx)) * step(0.52, nO2.g) * uTex.w;
  float fleck = smoothstep(0.82, 0.98, tooth + (nO.g - 0.5) * 0.4) * (1.0 - g1) * uTex.w * 0.5;
  col = mix(col, uPaper, clamp(gap * 0.6 + fleck * 0.35, 0.0, 1.0));

  col = mix(col, uGlow.rgb, uGlow.a);

  // --- paint-in: the wash spreads over bare paper, wet edge first, running down each face ---
  float wash = uWash * uWashAll;
  if (wash < 0.999) {
    float sweep = clamp(1.0 - vUv.y, 0.0, 1.0);
    float front = wash * (1.45 + uWashSweep) - (nO.b * 0.5 + nO2.a * 0.35 + clump * 0.15) - uWashSweep * sweep;
    float wv = smoothstep(0.0, 0.16, front);
    col = mix(uPaper, col * (1.0 - 0.12 * wv * (1.0 - wv) * 4.0), wv);
    #ifdef NPR_MAP_ALPHA
      alpha *= wv;
    #endif
  }

  // --- drawn lines that belong to the surface (siding, wood grain, grout): ink, so they are there before the paint ---
  if (uHatch.y > 0.0) {
    float wobb = (nO.b - 0.5) * uHatch.w;
    float ln;
    if (uHatchBrick > 0.0 && dot(uHatchB, uHatchB) > 0.0) {
      // offset (running bond) tile: the bed joints stay where they are, the end joints of every other course shift.
      // On a face square to uHatchA the joints run along the face instead, so return walls get end joints too.
      float cb = dot(vObjPos, uHatchB) * uHatch.x + wobb;
      vec3 ha = uHatchA;
      if (abs(dot(normalize(vNormalO), normalize(ha))) > 0.7) ha = cross(normalize(uHatchB), normalize(ha)) * length(ha);
      float course = floor(cb + 0.5);
      float ca = dot(vObjPos, ha) * uHatch.x + wobb + uHatchBrick * mod(course, 2.0);
      // fwidth of the shifted coordinate jumps at each bed joint; take it from the unshifted one so the joints stay crisp
      float fwa = max(fwidth(dot(vObjPos, ha) * uHatch.x + wobb), 1.0e-5);
      float dla = abs(fract(ca) - 0.5) / fwa / uDpr;
      float la = (1.0 - smoothstep(uHatch.z * 0.5, uHatch.z * 0.5 + 0.9, dla)) * (1.0 - smoothstep(0.18, 0.42, fwa));
      ln = max(la, nprLine(cb, uHatch.z));
    } else {
      ln = nprLine(dot(vObjPos, uHatchA) * uHatch.x + wobb, uHatch.z);
      if (dot(uHatchB, uHatchB) > 0.0) ln = max(ln, nprLine(dot(vObjPos, uHatchB) * uHatch.x + wobb, uHatch.z));
    }
    ln *= smoothstep(0.22, 0.5, nO2.b + (nO.g - 0.5) * 0.5);
    col = mix(col, uInk, ln * uHatch.y);
  }
  if (uHatchUv.z > 0.0) {
    float su = nprLine(vUv.x * uHatchUv.x + (nO.b - 0.5) * 0.6, uHatchUv.w);
    if (uHatchUv.y > 0.0) su = max(su, nprLine(vUv.y * uHatchUv.y + (nO.a - 0.5) * 0.6, uHatchUv.w));
    su *= smoothstep(0.3, 0.55, nO2.b + (nO.g - 0.5) * 0.6);
    col = mix(col, uInk, su * uHatchUv.z);
  }

  // --- distance haze: far things go pale and lose their ink, like the firs in the paintings ---
  float hz = smoothstep(uHaze.x, uHaze.y, vViewZ) * uTex2.w;
  col = mix(col, uHazeColor, max(hz * 0.85, mistPale));

  if (uSheen > 0.0) {
    float sdiag = vUv.x * 0.8 + vUv.y * 0.6;
    float band = (1.0 - smoothstep(0.02, 0.07, abs(sdiag - 0.52))) + 0.7 * (1.0 - smoothstep(0.004, 0.025, abs(sdiag - 0.66)));
    band = clamp(band, 0.0, 1.0) * (0.55 + 0.45 * clump);
    col = mix(col, uPaper, band * 0.85);
    alpha = max(alpha, band * uSheen);
  }
  if (uRim.y > 0.0) alpha = max(alpha, uRim.y * (1.0 - smoothstep(0.0, uRim.x, epx)) * (0.65 + 0.7 * nO.b));

  // --- border drawn in the surface itself (glass, and box edges when there is no paper pass) ---
  float edgeA = uEdge.y * mix(1.0, uDirect, uEdge.w) * mistInk;
  if (edgeA > 0.0) {
    float w = uEdge.x * (0.6 + 0.8 * nO.b);
    float ln = 1.0 - smoothstep(w * 0.5, w * 0.5 + 0.9, epx + (nO.a - 0.5) * uEdge.z);
    ln *= edgeA * (0.8 + 0.4 * tooth);
    // low-tier box edges: a face only a few pixels across would be all border (a tiled wall on a phone), so they fade out there
    ln *= mix(1.0, smoothstep(5.0, 14.0, min(1.0 / fw.x, 1.0 / fw.y) / uDpr), uEdge.w);
    col = mix(col, uInk, ln * uInkAlpha);
    alpha = max(alpha, ln * uInkAlpha);
  }

  if (uDirect > 0.5) {
    col *= 1.0 - uGrain * (tooth - 0.5) * 2.0;
    vec2 dk = nprDeckle(gl_FragCoord.xy);
    col = mix(col, col * col, dk.y * 0.35);
    alpha *= dk.x;
    #ifndef NPR_BLEND
      col *= alpha;
    #endif
  }
  if (mistDrop) discard;
  gl_FragColor = vec4(col, alpha);
  #ifdef NPR_MRT
    #ifdef NPR_BLEND
      gInk = vec4(0.0);
    #else
      gInk = vec4(Nv.xy * 0.5 + 0.5, vId, uInkW * (1.0 - hz) * mistInk);
    #endif
  #endif
}
`;

let idSeq = 0;

// The seed of an object's wash: where the object stood the first time it was drawn. The id, the
// mottle, the hatch wobble and the erosion all hang on it, so it must never follow the live position
// (a hash of that re-rolls the whole wash on every frame of a move). Kept outside userData, so a
// cloned mesh gets a seed of its own. A builder can pin one: mesh.userData.nprSeed = { x, y, z }.
const seeds = new WeakMap();
function seedOf(object) {
  const pinned = object.userData.nprSeed;
  if (pinned && typeof pinned.x === 'number' && typeof pinned.y === 'number' && typeof pinned.z === 'number') return pinned;
  let s = seeds.get(object);
  if (!s) { s = new THREE.Vector3().setFromMatrixPosition(object.matrixWorld); seeds.set(object, s); }
  return s;
}
// Seeds every mesh under `root` from where it stands now. Optional: call it once, with the model at
// rest, when the first frame may be drawn in the middle of a move (a page that reloads half way down
// its scroll). Then the washes are the same on every visit. Call it again to re-roll them on purpose.
export function seedWash(root) {
  root.updateWorldMatrix(true, true);
  root.traverse((o) => { if (o.isMesh) seeds.set(o, new THREE.Vector3().setFromMatrixPosition(o.matrixWorld)); });
  return root;
}

// Which face borders a geometry really has, from its uvs. Bit 0: along u, bit 1: along v.
// Boxes, planes and rounded boxes have uvs that run 0..1 across every face: both. A cylinder's
// side has a seam along u but real rims along v. Everything else (spheres, lathes, tubes,
// extrusions, hand-built geometry) has none, so pooled borders, paper slivers and drawn edges are
// skipped there. Override per geometry with geometry.userData.nprBorder = 0..3.
function borderBits(geo) {
  let b = geo.userData.nprBorder;
  if (b === undefined) {
    const t = geo.type;
    b = (t === 'BoxGeometry' || t === 'PlaneGeometry' || t === 'RoundedBoxGeometry') ? 3 : (t === 'CylinderGeometry' || t === 'ConeGeometry') ? 2 : 0;
    geo.userData.nprBorder = b;
  }
  return b;
}

// A map that carries alpha is uploaded premultiplied and sampled raw, so its soft edges stay clean.
function prepAlphaMap(tex) {
  if (tex.premultiplyAlpha && tex.colorSpace === THREE.NoColorSpace) return;
  tex.premultiplyAlpha = true;
  tex.colorSpace = THREE.NoColorSpace;
  if (tex.image) tex.needsUpdate = true;
}

// wash(colorHex, options) -> ShaderMaterial. Options (all optional):
//   gran 0..1 granulation · mottle 0..1 uneven wash · pool 0..1 darker face borders · gaps 0..1 paper slivers
//   scale mottle tiles per unit · streak [sx, sy] brush direction · drip [sx, sy] second layer · settle · bleed · haze 0..1
//   bands [t1, t2] · soft · cast 0..1 · shadowWob (metres, 0.1) · ink 0..1 line weight · id fixed id (no per-object seed)
//   glow [hex, amount] · opacity / transparent · side · vertexColors · partId (geometry has aId)
//   tint 'linear' (vertex / instance colours were written with THREE.Color; default: raw display values)
//   map (any Texture) · mapAlpha (use the map's alpha; the texture is switched to raw, premultiplied sampling)
//   mapRepeat [u, v] (default: the texture's own repeat and offset)
//   edge [widthPx, alpha, wobblePx] always-on drawn border · lowEdge widthPx (drawn border on the low tier only; default 1.2, 0 = off)
//   border 0..3 (force which face borders exist; default: read from the geometry type)
//   erode · ground [rx, rz, softness] + groundWobble · hatch { axis:[x,y,z], axis2, perUnit, alpha, width, wobble, brick (0.5 = offset tile courses) }
//   hatchUv [perU, perV, alpha, widthPx] · sheen 0..1 · rim [widthPx, alpha] (see-through washes: stronger tint inside the border)
//   flat (faceted shading) · mist (go into the mist beyond the painted ground: pale, no ink, then gone, at full size)
//   wash 0..1 (start value of the paint-in) · depthWrite · polygonOffset (decals)
export function wash(color, o = {}) {
  const map = o.map || null;
  const mapAlpha = !!(map && o.mapAlpha);
  const transparent = !!o.transparent || (o.opacity !== undefined && o.opacity < 1) || !!o.ground || mapAlpha;
  const defines = {};
  if (transparent) defines.NPR_BLEND = 1;
  if (map) {
    defines.NPR_MAP = 1;
    if (mapAlpha) { defines.NPR_MAP_ALPHA = 1; prepAlphaMap(map); }
    else if (map.colorSpace === THREE.SRGBColorSpace) defines.NPR_MAP_SRGB = 1;
  }
  if (o.partId) defines.NPR_PART_ID = 1;
  if (o.tint === 'linear') defines.NPR_TINT_LINEAR = 1;
  if (o.flat) defines.NPR_FLAT = 1;
  if (o.mist) defines.NPR_MIST = 1;
  const h = o.hatch || null;
  let edge;
  if (o.edge) edge = new THREE.Vector4(o.edge[0], o.edge[1] ?? 1, o.edge[2] ?? 1, 0);
  else {
    const le = o.lowEdge ?? (transparent ? 0 : 1.2);
    const lw = Array.isArray(le) ? le : [le * 1.35, 1, 1];
    edge = le ? new THREE.Vector4(lw[0], lw[1] ?? 1, lw[2] ?? 1, 1) : new THREE.Vector4(0, 0, 0, 0);
  }
  const rep = o.mapRepeat ? [o.mapRepeat[0], o.mapRepeat[1], 0, 0] : map ? [map.repeat.x, map.repeat.y, map.offset.x, map.offset.y] : [1, 1, 0, 0];
  const bands = o.bands || [0.19, 0.40];
  const uniforms = {
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights),
    ...U,
    uColor: { value: hexV3(color) },
    uOpacity: { value: o.opacity ?? 1 },
    uMap: { value: map },
    uMapXf: { value: new THREE.Vector4(...rep) },
    uTex: { value: new THREE.Vector4(o.gran ?? 0.6, o.mottle ?? 0.6, o.pool ?? 0.7, o.gaps ?? 0.5) },
    uTex2: { value: new THREE.Vector4(o.scale ?? 0.5, o.settle ?? 0.5, o.bleed ?? 0.6, o.haze ?? 1) },
    uStreak: { value: new THREE.Vector2(...(o.streak || [1, 1])) },
    uDrip: { value: new THREE.Vector2(...(o.drip || [0.37, 0.37])) },
    uShade: { value: new THREE.Vector4(bands[0], bands[1], o.soft ?? 0.03, o.cast ?? 1) },
    uShadowWob: { value: o.shadowWob ?? 0.1 },
    uInkW: { value: o.ink ?? 1 },
    uGlow: { value: o.glow ? new THREE.Vector4(...hexV3(o.glow[0]).toArray(), o.glow[1]) : new THREE.Vector4(0, 0, 0, 0) },
    uWash: { value: o.wash ?? 1 },
    uBorder: { value: new THREE.Vector2(1, 1) },
    uEdge: { value: edge },
    uErode: { value: o.erode ?? 0 },
    uGround: { value: o.ground ? new THREE.Vector4(o.ground[0], o.ground[1], 1, o.ground[2] ?? 0.1) : new THREE.Vector4(1, 1, 0, 0.1) },
    uGroundWob: { value: o.groundWobble ?? 0.5 },
    uGroundCut: { value: new THREE.Vector3(9, 1, 0) },
    uHatchA: { value: new THREE.Vector3(...(h ? h.axis : [0, 0, 0])) },
    uHatchB: { value: new THREE.Vector3(...(h && h.axis2 ? h.axis2 : [0, 0, 0])) },
    uHatch: { value: h ? new THREE.Vector4(h.perUnit ?? 8, h.alpha ?? 0.3, h.width ?? 0.9, h.wobble ?? 0.25) : new THREE.Vector4(0, 0, 0, 0) },
    uHatchUv: { value: new THREE.Vector4(...(o.hatchUv || [0, 0, 0, 0.8])) },
    uHatchBrick: { value: h && h.brick ? +h.brick : 0 },
    uSheen: { value: o.sheen ?? 0 },
    uRim: { value: new THREE.Vector2(...(o.rim || [0, 0])) },
    uId: { value: o.id !== undefined ? o.id * 0.6180339 : (++idSeq) * 0.6180339 },
    uIdHash: { value: o.id !== undefined ? 0 : 1 },
    uSeed: { value: new THREE.Vector3() },
  };
  const m = new THREE.ShaderMaterial({
    uniforms, defines, vertexShader: WC_VERT, fragmentShader: WC_FRAG,
    lights: true, transparent, depthWrite: o.depthWrite ?? !transparent,
    side: o.side ?? THREE.FrontSide, vertexColors: !!o.vertexColors,
  });
  if (transparent && m.side === THREE.DoubleSide) m.forceSinglePass = true;   // one draw, not a back pass and a front pass
  if (o.polygonOffset) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
  m.userData.npr = true;
  // Per-object values without cloning materials: the paint-in (mesh.userData.wash, or setWash(root, v)),
  // which face borders this object's geometry has, and the seed of its wash (only when the id is hashed).
  const baseWash = uniforms.uWash.value;
  const forced = o.border === undefined ? -1 : (o.border === true ? 3 : o.border === false ? 0 : o.border);
  const seeded = uniforms.uIdHash.value > 0;
  let bits = 3;
  m.onBeforeRender = function (renderer, scene, camera, geometry, object) {
    const w = object.userData.wash ?? baseWash;
    const b = forced >= 0 ? forced : borderBits(geometry);
    const u = this.uniforms, sd = u.uSeed.value;
    const s = seeded ? seedOf(object) : sd;
    if (u.uWash.value !== w || bits !== b || sd.x !== s.x || sd.y !== s.y || sd.z !== s.z) {
      u.uWash.value = w; bits = b;
      u.uBorder.value.set(b & 1, (b >> 1) & 1);
      sd.set(s.x, s.y, s.z);
      this.uniformsNeedUpdate = true;
    }
  };
  return registerNpr(m);
}

// 0 = an ink drawing on bare paper, 1 = fully painted. Works on any subtree, shared materials included.
export function setWash(root, value) { root.traverse((o) => { if (o.isMesh) o.userData.wash = value; }); }

// Glass: a pale tint that draws its own ink border and two diagonal streaks of bare paper.
// It is transparent, so it leaves the ink buffer alone and the lines behind it survive.
// Needs box or plane geometry (the border comes from the face uvs). Use side: THREE.DoubleSide on a plane.
// The fix round made it stronger (it was opacity 0.10, sheen 0.2, edge 1.9 and no rim): a pane
// standing free against the lawn or a painting was a hairline rectangle. glass({ opacity: 0.10,
// sheen: 0.2, rim: [0, 0], edge: [1.9, 1, 1.2] }) gives the old, fainter pane back.
export function glass(o = {}) {
  const { color = 0x9bbab6, ...rest } = o;
  return wash(color, {
    opacity: 0.2, transparent: true, edge: [3.2, 1.0, 1.2], rim: [12, 0.45], sheen: 0.5,
    mottle: 0.9, gran: 0.3, scale: 0.8, streak: [2.0, 0.5], pool: 1.0, gaps: 0, cast: 0.4, ...rest,
  });
}

// A flat image on a plane: a logo, a sign, a photo, a map. `tex` may carry alpha (canvas, PNG, WebP).
// The image is treated as pigment, so it takes the shade glazes, the cast shadow and the paper tooth
// of whatever it sits on, and paints in with setWash like everything else.
// opts: alpha (default true) · color (multiplier) · order (renderOrder, default 4) · any wash option.
export function decal(tex, w = 1, h = 1, o = {}) {
  const { alpha = true, color = 0xffffff, order = 4, ...rest } = o;
  const m = wash(color, {
    map: tex, mapAlpha: alpha, ink: 0, pool: 0, gaps: 0, gran: 0.5, mottle: 0.3, scale: 0.6, settle: 0, bleed: 0.3,
    lowEdge: 0, polygonOffset: true, ...rest,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.receiveShadow = true;
  mesh.renderOrder = order;
  return mesh;
}

// ---------------------------------------------------------------------------------------------
// Surfaces: the wash settings that have been looked at and hold up, by name.
//   surface('oak')                       -> wash(0xb48a52, { ...the oak settings })
//   surface('microcement', { color: 0xd9ccb7, wash: 0 })   any wash option overrides the preset
// The first block is from the spike (v2/notes/npr-spike.md 4.2); the second was tuned on the
// engine sheet (models.html?m=engine&v=parts and v=homebase).
// ---------------------------------------------------------------------------------------------
export const SURFACE = {
  microcement: { color: 0xb9ad96, mottle: 1.3, gran: 0.8, scale: 0.30, streak: [1.0, 0.5], drip: [2.3, 0.3], pool: 0.8, gaps: 0.5, settle: 1.1, bleed: 1.5 },
  floorTile: { color: 0xd9d2c2, mottle: 0.8, gran: 0.6, scale: 0.4, pool: 0.6, gaps: 0.4, settle: 0, hatch: { axis: [1, 0, 0], axis2: [0, 0, 1], perUnit: 1 / 0.6, alpha: 0.3, width: 0.8, wobble: 0.02 } },
  oak: { color: 0xb48a52, mottle: 1.0, gran: 0.6, scale: 0.9, streak: [0.3, 2.6], drip: [0.25, 1.4], pool: 0.8, gaps: 0.5, hatch: { axis: [0, 1, 0], perUnit: 22, alpha: 0.2, width: 0.7, wobble: 1.6 } },
  stone: { color: 0xcfc7b7, mottle: 0.8, gran: 0.8, scale: 0.8, pool: 0.6, gaps: 0.6 },
  black: { color: 0x3d3a38, mottle: 0.6, gran: 0.5, scale: 2.0, pool: 0.3, gaps: 0.4 },
  mirror: { color: 0xc9d6d2, mottle: 1.2, gran: 0.4, scale: 0.9, streak: [2.4, 0.5], pool: 0.7, gaps: 0.2, bleed: 1.6, settle: 0.4, ink: 0.6 },
  teal: { color: 0x2f6d72, mottle: 1.3, gran: 1, scale: 1.0, pool: 1, gaps: 0.9, settle: 0, bleed: 1.2 },
  tealSmall: { color: 0x2b5f63, mottle: 0.9, gran: 0.8, scale: 3.0, pool: 0.4, gaps: 0.6 },
  lamp: { color: 0xfbe9b8, glow: [0xf8dc97, 0.9], gran: 0.2, mottle: 0.2 },
  litWindow: { color: 0xf6c463, glow: [0xf2b750, 0.75], gran: 0.5, mottle: 1.0, scale: 1.5, haze: 0.2, pool: 0.8 },
  siding: { color: 0x9b958d, mottle: 1.1, gran: 0.8, scale: 0.4, streak: [0.5, 1.6], pool: 0.7, gaps: 0.7, haze: 0.4, hatch: { axis: [0, 1, 0], perUnit: 5.2, alpha: 0.42, width: 0.7, wobble: 0.14 } },
  roof: { color: 0x8a857f, mottle: 1.2, gran: 0.8, scale: 0.4, streak: [0.4, 1.8], pool: 0.7, gaps: 0.7, haze: 0.4, hatch: { axis: [0, 0, 1], perUnit: 3.6, alpha: 0.36, width: 0.7, wobble: 0.1 } },
  trim: { color: 0xf3f0e4, mottle: 0.9, gran: 0.8, scale: 0.9, pool: 0.7, gaps: 0.7, haze: 0.4 },
  // tuned on the engine sheet
  porcelain: { color: 0xf6f4ee, mottle: 0.5, gran: 0.4, scale: 1.4, pool: 0.5, gaps: 0.2, bleed: 0.5, settle: 0.8 },
  almond: { color: 0xe6dac2, mottle: 0.8, gran: 0.6, scale: 1.2, pool: 0.6, gaps: 0.3, bleed: 0.8, settle: 0.8 },
  chrome: { color: 0xc5cfd1, mottle: 1.0, gran: 0.3, scale: 2.4, streak: [2.2, 0.5], pool: 0.4, gaps: 0.6, bleed: 1.4 },
  brass: { color: 0xc49c4a, mottle: 0.9, gran: 0.5, scale: 2.4, pool: 0.4, gaps: 0.4, bleed: 1.0 },
  lumber: { color: 0xe3c896, mottle: 0.9, gran: 0.6, scale: 1.2, streak: [0.3, 2.6], drip: [0.25, 1.4], pool: 0.7, gaps: 0.5, hatch: { axis: [1, 0, 1], perUnit: 26, alpha: 0.14, width: 0.6, wobble: 1.8 } },
  backer: { color: 0xb5b2a8, mottle: 1.0, gran: 1.0, scale: 0.6, pool: 0.6, gaps: 0.5 },
  membrane: { color: 0xee8b45, mottle: 1.2, gran: 0.9, scale: 0.7, streak: [1, 0.5], pool: 0.8, gaps: 0.5, bleed: 1.0 },
  grout: { color: 0xc9bcae, mottle: 0.7, gran: 0.9, scale: 0.8, pool: 0.3, gaps: 0.2 },
  wallTile: { color: 0xe8d9cc, mottle: 0.7, gran: 0.5, scale: 2.2, pool: 0.9, gaps: 0.3, settle: 0.6, ink: 0.45 },
  pex: { color: 0xd2453a, mottle: 0.6, gran: 0.4, scale: 3.0, pool: 0, gaps: 0 },
  leaf: { color: 0x7d9a7c, mottle: 1.2, gran: 0.8, scale: 6.0, pool: 0, gaps: 0, bleed: 1.6, ink: 0.5 },
  fabric: { color: 0x2f6d72, mottle: 1.3, gran: 1, scale: 2.4, pool: 0.8, gaps: 0.6, settle: 0.6, bleed: 1.2 },
  skin: { color: 0xd8a682, mottle: 0.7, gran: 0.4, scale: 3.0, pool: 0, gaps: 0, bleed: 0.8, soft: 0.06 },
  cloth: { color: 0x33363a, mottle: 1.0, gran: 0.7, scale: 2.6, pool: 0, gaps: 0.3, bleed: 1.0, soft: 0.05 },
  fur: { color: 0xf1ede4, mottle: 0.9, gran: 0.9, scale: 4.0, pool: 0, gaps: 0, bleed: 0.8, soft: 0.07 },
  vanPaint: { color: 0x7d8084, mottle: 1.1, gran: 0.6, scale: 0.45, streak: [2.2, 0.6], drip: [0.4, 0.9], pool: 0, gaps: 0, settle: 0.6, bleed: 1.2 },
  darkSiding: { color: 0x3b3d3f, mottle: 1.1, gran: 0.8, scale: 0.4, streak: [0.5, 1.6], pool: 0.7, gaps: 0.6, hatch: { axis: [1, 0, 1], perUnit: 4.2, alpha: 0.5, width: 0.8, wobble: 0.1 } },
  rubber: { color: 0x2f2e2f, mottle: 0.7, gran: 0.7, scale: 2.0, pool: 0, gaps: 0.3 },
  lawn: { color: 0x9aa878, mottle: 1.2, gran: 0.9, scale: 0.25, pool: 0, gaps: 0.2, bleed: 1.4 },
};
export function surface(name, o = {}) {
  const p = SURFACE[name];
  if (!p) throw new Error(`npr.surface: no surface called "${name}"`);
  const { color, ...rest } = { ...p, ...o };
  return wash(color, rest);
}

// A pick function for watercolorize() that knows js/bath-parts.js: pass its MAT.
//   watercolorize(part, bathPick(MAT))
// Each v1 material gets the matching surface settings. Colours stay v1's unless the table gives one.
export function bathPick(MAT, extra) {
  const S = SURFACE, strip = ({ color, ...rest }) => rest;
  const table = new Map();
  const put = (key, opts) => { let m = null; try { m = MAT[key]; } catch (e) { m = null; } if (m) table.set(m, opts); };
  put('microcement', strip(S.microcement)); put('microFloor', { ...strip(S.microcement), settle: 0, streak: [1, 1], drip: [0.4, 0.4] });
  put('oak', strip(S.oak)); put('honeyOak', strip(S.oak)); put('honeyOakPanel', strip(S.oak));
  put('quartz', strip(S.stone)); put('marble', strip(S.stone));
  put('black', { ...S.black }); put('abs', { ...S.black });
  put('porcelain', strip(S.porcelain)); put('ceramic', strip(S.porcelain));
  put('almond', strip(S.almond)); put('almondDark', strip(S.almond));
  put('chrome', { ...S.chrome }); put('brass', strip(S.brass));
  put('mirror', { ...S.mirror });
  put('stud', strip(S.lumber)); put('plywood', strip(S.lumber)); put('sheath', strip(S.lumber));
  put('backer', strip(S.backer)); put('membrane', strip(S.membrane)); put('grout', strip(S.grout));
  put('floorTile', { mottle: 0.8, gran: 0.6, scale: 1.6, pool: 0.8, gaps: 0.3, settle: 0, ink: 0.45 });
  put('pexRed', strip(S.pex)); put('pexBlue', strip(S.pex));
  put('towel', strip(S.fabric)); put('leaf', strip(S.leaf)); put('stem', strip(S.leaf));
  put('paint', strip(S.trim)); put('oldPaint', strip(S.trim)); put('drywall', strip(S.trim));
  put('warmGlow', { ...S.lamp });
  return (m0, mesh) => {
    const x = extra ? extra(m0, mesh) : undefined;
    if (x === false) return false;
    return { ...(table.get(m0) || {}), ...(x || {}) };
  };
}

// ---------------------------------------------------------------------------------------------
// watercolorize: v1 parts (kit.js M(), bath-parts.js, home-base.js) join the illustration
// ---------------------------------------------------------------------------------------------
const _c = new THREE.Color();
const avgCache = new WeakMap();
// Average display colour of a texture image, [r, g, b, a] in 0..1, or null if it cannot be read yet.
function mapAverage(tex) {
  if (avgCache.has(tex)) return avgCache.get(tex);
  const img = tex.image;
  if (!img || !(img.width > 0) || (img.complete === false)) return null;
  let out = null;
  try {
    const n = 24, c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, n, n);
    const d = g.getImageData(0, 0, n, n).data;
    let r = 0, gg = 0, b = 0, a = 0;
    for (let i = 0; i < d.length; i += 4) { const k = d[i + 3] / 255; r += d[i] * k; gg += d[i + 1] * k; b += d[i + 2] * k; a += k; }
    out = a > 0 ? [r / a / 255, gg / a / 255, b / a / 255, a / (n * n)] : [1, 1, 1, 0];
  } catch (e) { out = null; }
  avgCache.set(tex, out);
  return out;
}
const HULL_TYPES = new Set(['CylinderGeometry', 'ConeGeometry', 'SphereGeometry', 'CapsuleGeometry', 'IcosahedronGeometry', 'OctahedronGeometry', 'DodecahedronGeometry', 'TetrahedronGeometry', 'TorusGeometry', 'ExtrudeGeometry']);

// Swaps every MeshStandard / Physical / Lambert / Phong / Basic material under `root` for a wash of
// the same colour. What it does with each kind of v1 material:
//   plain colour ............ a wash of that colour
//   lit material with a map . the map's average colour becomes the pigment and the map is dropped
//                            (the wash is the texture); return { map: 'keep' } from pick to keep it
//   MeshBasicMaterial + map . kept as an image (logos, signs, photos); its alpha is used if it is transparent
//   emissive ................ a glow of that colour
//   transparent, no map ..... glass() when opacity <= 0.5, else a see-through wash with a drawn border
//   flatShading ............. faceted shading
//   vertex / instance colours kept (they are THREE.Color values, so they are converted to display values)
// `pick(material, mesh)` is called once per source material and may return extra wash options, or
// false to leave that material alone (then it must not be drawn in the scene pass). Curved closed
// parts get an inverted-hull outline that only shows on the low tier. Lines, points, sprites and
// unknown shader materials are hidden and listed in the returned Map's `.skipped`.
export function watercolorize(root, pick) {
  const done = new Map();
  const skipped = [];
  const meshes = [];
  root.traverse((o) => {
    if (o.userData.nprHull) return;
    if (o.isLine || o.isPoints || o.isSprite) { o.visible = false; skipped.push(o); return; }
    if (o.isMesh && o.material) meshes.push(o);
  });
  for (const o of meshes) {
    let hull = false;
    const convert = (m0) => {
      if (m0.userData && m0.userData.npr) return m0;
      const flatGlass = o.geometry.type === 'PlaneGeometry' || o.geometry.type === 'CircleGeometry';
      const key = m0.transparent && !m0.map && flatGlass ? 'plane' : 'solid';
      let per = done.get(m0);
      if (!per) { per = {}; done.set(m0, per); }
      if (per.unknown) { o.visible = false; skipped.push(o); return m0; }
      if (per[key] !== undefined) { if (per[key] && per[key].userData.nprHullOk) hull = true; return per[key] || m0; }
      const known = m0.isMeshStandardMaterial || m0.isMeshBasicMaterial || m0.isMeshLambertMaterial || m0.isMeshPhongMaterial || m0.isMeshToonMaterial || m0.isMeshMatcapMaterial;
      if (!known) { per.unknown = true; o.visible = false; skipped.push(o); return m0; }
      const extra = pick ? pick(m0, o) : {};
      if (extra === false) { per[key] = null; return m0; }
      const x = extra || {};
      let hex = m0.color ? _c.copy(m0.color).getHex(THREE.SRGBColorSpace) : 0xffffff;
      const opt = { side: m0.side, tint: 'linear', vertexColors: !!m0.vertexColors, flat: !!m0.flatShading };
      const keep = x.map === 'keep' || (x.map && x.map.isTexture);
      const avg = m0.map && !keep ? mapAverage(m0.map) : null;
      if (m0.map && (keep || m0.isMeshBasicMaterial || !avg || avg[3] < 0.98)) {
        // an image: keep it
        opt.map = x.map && x.map.isTexture ? x.map : m0.map;
        opt.mapAlpha = !!m0.transparent || (avg ? avg[3] < 0.98 : false);
        Object.assign(opt, { ink: opt.mapAlpha ? 0 : 1, pool: 0, gaps: 0, gran: 0.5, mottle: 0.3, scale: 0.6, settle: 0, bleed: 0.3, opacity: m0.opacity });
        if (opt.mapAlpha) { opt.lowEdge = 0; o.receiveShadow = true; }
      } else {
        if (avg) {
          const c = hexV3(hex);
          hex = (Math.round(c.x * avg[0] * 255) << 16) | (Math.round(c.y * avg[1] * 255) << 8) | Math.round(c.z * avg[2] * 255);
        }
        if (m0.emissive && m0.emissiveIntensity > 0 && m0.emissive.getHex() !== 0) opt.glow = [_c.copy(m0.emissive).getHex(THREE.SRGBColorSpace), Math.min(0.9, m0.emissiveIntensity)];
        if (m0.transparent) {
          if (m0.opacity <= 0.5) {
            const { map: _m, ...gx } = x;
            const g = glass({ side: key === 'plane' ? THREE.DoubleSide : THREE.FrontSide, tint: 'linear', ...gx });
            g.name = m0.name; per[key] = g;
            return g;
          }
          Object.assign(opt, { opacity: m0.opacity, transparent: true, edge: [1.6, 1.0, 1.2], ink: 0 });
        }
      }
      const { map: _drop, ...rest } = x;
      if (rest.color !== undefined) { hex = rest.color; delete rest.color; }
      const m = wash(hex, { ...opt, ...rest });
      m.name = m0.name;
      m.userData.nprHullOk = !m.transparent && m.side !== THREE.DoubleSide;
      if (m.userData.nprHullOk) hull = true;
      per[key] = m;
      return m;
    };
    o.material = Array.isArray(o.material) ? o.material.map(convert) : convert(o.material);
    if (hull && !o.userData.nprHulled && closedCurved(o.geometry)) { addHull(o, 1.3); o.userData.nprHulled = true; }
  }
  const out = new Map();
  for (const [m0, per] of done) { const m = per.solid || per.plane; if (m) out.set(m0, m); }
  out.skipped = skipped;
  return out;
}
function closedCurved(geo) {
  if (!HULL_TYPES.has(geo.type)) return false;
  const p = geo.parameters || {};
  const full = Math.PI * 2 - 1e-3;
  if (p.openEnded) return false;
  if (geo.type === 'SphereGeometry') return !(p.phiLength < full) && !(p.thetaLength < Math.PI - 1e-3);
  if (p.thetaLength !== undefined && p.thetaLength < full) return false;     // cylinder, cone
  if (p.arc !== undefined && p.arc < full) return false;                     // torus
  return true;
}

// Soft radial wash for light pooling on a wall (sconce, lit window), or laid flat as a damp patch
// under a model on the low tier. Draws as a transparent decal.
export function glowDecal(hex, radius, opacity = 0.7) {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uColor: { value: hexV3(hex) }, uOpacity: { value: opacity }, uWash: { value: 1 } },
    defines: {},
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      #ifdef NPR_MRT
      layout(location = 1) out highp vec4 gInk;
      #endif
      ${GLSL_PAPER}
      uniform vec3 uColor; uniform float uOpacity; uniform float uWashAll; uniform float uWash; varying vec2 vUv;
      void main() {
        vec4 n = texture2D(uNoise, vUv * 0.9 + 0.31);
        float r = length(vUv - 0.5) * 2.0 + (n.b - 0.5) * 0.35;
        float a = (1.0 - smoothstep(0.05, 1.0, r));
        a = a * a * uOpacity * (0.85 + 0.3 * n.g) * uWashAll * uWash;
        if (uDirect > 0.5) a *= nprDeckle(gl_FragCoord.xy).x;
        gl_FragColor = vec4(uColor, a);
        #ifdef NPR_MRT
        gInk = vec4(0.0);
        #endif
      }`,
  });
  m.onBeforeRender = function (renderer, scene, camera, geometry, object) {
    const w = object.userData.wash ?? 1;
    if (this.uniforms.uWash.value !== w) { this.uniforms.uWash.value = w; this.uniformsNeedUpdate = true; }
  };
  registerNpr(m);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), m);
  mesh.renderOrder = 5;
  return mesh;
}

// ---------------------------------------------------------------------------------------------
// Inverted-hull outline: the silhouette line of curved parts when there is no paper pass (low tier).
// The hull only shows on the direct path, so it is safe to add on every tier.
// ---------------------------------------------------------------------------------------------
const HULL_VERT = /* glsl */ `
#include <common>
uniform vec2 uRes;
uniform float uDpr;
uniform float uHullW;
#ifdef NPR_SMOOTHN
attribute vec3 nprN;
#endif
float h31(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main() {
  #ifdef NPR_SMOOTHN
    vec3 objectNormal = nprN;
  #else
    vec3 objectNormal = normal;
  #endif
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  vec2 dir = normalize(transformedNormal.xy + vec2(1.0e-5));
  float w = uHullW * uDpr * (0.55 + 0.9 * h31(position * 3.7 + 0.31));
  gl_Position.xy += dir * w * 2.0 / uRes * gl_Position.w;
}
`;
const HULL_FRAG = /* glsl */ `
${GLSL_PAPER}
uniform vec3 uInk;
uniform float uInkAlpha;
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
void main() {
  vec3 col = mix(uPaper, uInk, uInkAlpha);
  float a = 1.0;
  if (uDirect > 0.5) { a = nprDeckle(gl_FragCoord.xy).x; col *= a; }
  gl_FragColor = vec4(col, a);
  #ifdef NPR_MRT
  gInk = vec4(0.5, 0.5, 0.0, 0.0);
  #endif
}
`;
const smoothCache = new WeakMap();
function smoothNormals(geo) {
  if (smoothCache.has(geo)) return;
  const P = geo.attributes.position, N = geo.attributes.normal;
  const acc = new Map();
  const key = (i) => `${Math.round(P.getX(i) * 1e4)},${Math.round(P.getY(i) * 1e4)},${Math.round(P.getZ(i) * 1e4)}`;
  for (let i = 0; i < P.count; i++) {
    const k = key(i), a = acc.get(k) || [0, 0, 0];
    a[0] += N.getX(i); a[1] += N.getY(i); a[2] += N.getZ(i);
    acc.set(k, a);
  }
  const out = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1;
    out[i * 3] = a[0] / l; out[i * 3 + 1] = a[1] / l; out[i * 3 + 2] = a[2] / l;
  }
  geo.setAttribute('nprN', new THREE.BufferAttribute(out, 3));
  smoothCache.set(geo, true);
}
const hullMats = new Map();          // one material per line width (a handful at most)
function hullMaterial(widthPx) {
  const key = Math.round(widthPx * 100);
  let m = hullMats.get(key);
  if (!m) {
    m = new THREE.ShaderMaterial({
      uniforms: { ...U, uHullW: { value: key / 100 } },
      defines: { NPR_SMOOTHN: 1 },
      vertexShader: HULL_VERT, fragmentShader: HULL_FRAG, side: THREE.BackSide,
    });
    registerNpr(m);
    hullMats.set(key, m);
  }
  return m;
}
// Parents an outline mesh to `mesh` and returns it. widthPx is honoured on every call. The hull
// sits on layer NPR_HULL_LAYER, which a stage's camera only sees on the direct path: leave its
// `visible` and `layers` alone (a traverse that sets visible = true does no harm, and a cloned
// mesh carries a working hull).
export function addHull(mesh, widthPx = 1.5) {
  smoothNormals(mesh.geometry);
  const mat = hullMaterial(widthPx);
  let hull;
  if (mesh.isInstancedMesh) {
    hull = new THREE.InstancedMesh(mesh.geometry, mat, mesh.count);
    hull.instanceMatrix = mesh.instanceMatrix;
  } else hull = new THREE.Mesh(mesh.geometry, mat);
  hull.castShadow = false; hull.receiveShadow = false;
  hull.userData.nprHull = true;
  hull.layers.set(NPR_HULL_LAYER);
  mesh.add(hull);
  return hull;
}

// ---------------------------------------------------------------------------------------------
// Paper pass: ink from normals / ids / depth, pooled pigment, paper tooth, deckled sheet edge
// ---------------------------------------------------------------------------------------------
const PAPER_FRAG = /* glsl */ `
uniform sampler2D tColor;
uniform sampler2D tInk;
#ifdef NPR_DEPTH_EDGES
uniform sampler2D tDepth;
uniform vec2 uNearFar;
#endif
${GLSL_PAPER}
uniform vec3 uInk;
uniform float uInkAlpha;
uniform vec4 uLine;   // width CSS px, wobble CSS px, pen lifts 0..1, crease weight
uniform vec4 uPost;   // pooling strength, pooling radius CSS px, colour wobble CSS px, ink on
varying vec2 vUv;
#ifdef NPR_DEPTH_EDGES
float linZ(vec2 uv) {
  float z = texture2D(tDepth, uv).x * 2.0 - 1.0;
  return 2.0 * uNearFar.x * uNearFar.y / (uNearFar.y + uNearFar.x - z * (uNearFar.y - uNearFar.x));
}
#endif
void main() {
  vec2 px = 1.0 / uRes;
  vec2 css = gl_FragCoord.xy / uDpr;
  vec4 n0 = texture2D(uNoise, css / 256.0);
  vec4 n1 = texture2D(uNoise, css / 733.0 + vec2(0.13, 0.71));

  // colour, nudged by the paper so wash edges are not ruler-straight
  vec3 col = texture2D(tColor, vUv + (n0.gr - 0.5) * uPost.z * uDpr * px).rgb;

  // ink: a wandering, breathing line wherever ids, normals or depth break
  vec2 uvE = vUv + ((n1.ba - 0.5) * 1.3 + (n0.ba - 0.5) * 0.7) * uLine.y * uDpr * px;
  float wpx = uLine.x * uDpr * (0.5 + n1.a);
  vec2 o = 0.5 * wpx * px;
  vec4 g0 = texture2D(tInk, uvE);
  vec4 g1 = texture2D(tInk, uvE + o);
  vec4 g2 = texture2D(tInk, uvE - o);
  vec4 g3 = texture2D(tInk, uvE + vec2(-o.x, o.y));
  vec4 g4 = texture2D(tInk, uvE + vec2(o.x, -o.y));
  // ids are flat per object, so even one 8-bit step between two neighbours is a real boundary
  float eId = smoothstep(0.0025, 0.012, max(abs(g1.b - g2.b), abs(g3.b - g4.b)));
  float eN = smoothstep(0.16, 0.34, max(distance(g1.rg, g2.rg), distance(g3.rg, g4.rg)));
  float eZ = 0.0;
  #ifdef NPR_DEPTH_EDGES
    float z0 = linZ(uvE), z1 = linZ(uvE + o), z2 = linZ(uvE - o), z3 = linZ(uvE + vec2(-o.x, o.y)), z4 = linZ(uvE + vec2(o.x, -o.y));
    eZ = smoothstep(0.006, 0.02, max(abs(z1 + z2 - 2.0 * z0), abs(z3 + z4 - 2.0 * z0)) / z0);
  #endif
  float wIn = max(max(g1.a, g2.a), max(g3.a, g4.a));
  float ink = max(max(eId, eZ), eN * uLine.w) * wIn;
  float press = mix(1.0, smoothstep(0.2, 0.46, n1.g + (n0.g - 0.5) * 0.3), uLine.z);
  ink *= press * (0.88 + 0.24 * n0.r);

  // pooled pigment near creases and silhouettes (a stochastic radius reads as granulation)
  if (uPost.x > 0.0) {
    vec2 po = uPost.y * uDpr * (0.45 + 1.1 * n0.g) * px;
    vec4 q1 = texture2D(tInk, vUv + vec2(po.x, 0.0));
    vec4 q2 = texture2D(tInk, vUv - vec2(po.x, 0.0));
    vec4 q3 = texture2D(tInk, vUv + vec2(0.0, po.y));
    vec4 q4 = texture2D(tInk, vUv - vec2(0.0, po.y));
    float pe = max(max(abs(q1.b - g0.b), abs(q2.b - g0.b)), max(abs(q3.b - g0.b), abs(q4.b - g0.b)));
    float pn = max(max(distance(q1.rg, g0.rg), distance(q2.rg, g0.rg)), max(distance(q3.rg, g0.rg), distance(q4.rg, g0.rg)));
    float pool = max(smoothstep(0.008, 0.03, pe), smoothstep(0.16, 0.34, pn)) * g0.a;
    col = pow(max(col, vec3(1.0e-4)), vec3(1.0 + pool * uPost.x));
  }

  // paper tooth + a very slow tone drift across the sheet
  col *= 1.0 - uGrain * (n0.r - 0.5) * 2.0;
  col *= 1.0 - 0.014 * (n1.b - 0.5);

  col = mix(col, uInk, clamp(ink, 0.0, 1.0) * uInkAlpha * uPost.w);

  vec2 dk = nprDeckle(gl_FragCoord.xy);
  col = mix(col, col * col, dk.y * 0.35);
  gl_FragColor = vec4(col * dk.x, dk.x);
}
`;

export class NprPipeline {
  // opts: mode 'post' | 'direct', samples (MSAA on the scene target, not worth it), depthEdges,
  //       lineWidth 1.15, wobble 1.5, lifts 0.7, crease 0.72, pooling 0.16, poolRadius 2.6, colorWobble 0.6
  // Materials may be created before or after the pipeline; they follow its mode.
  constructor(renderer, opts = {}) {
    this.renderer = renderer;
    this.mode = opts.mode || 'post';
    this.samples = opts.samples ?? 0;
    this.depthEdges = !!opts.depthEdges;
    state.direct = this.mode !== 'post';
    if (this.mode === 'post' && !state.mrt) { state.mrt = true; syncAll(); }
    this.noiseRT = makeNoiseTarget(renderer, 256);
    this.noise = this.noiseRT.texture;
    U.uNoise.value = this.noise;
    U.uDirect.value = state.direct ? 1 : 0;
    // The look of this stage. U is one object for the whole page, so these are written into it at
    // the start of each of this pipeline's frames (like uRes): a change here never leaks into
    // another stage. NprStage exposes it as stage.look.
    //   deckle       inset of the torn sheet edge, CSS px: (x left, y bottom, z right, w top)
    //   deckleShape  (x wobble px, y corner radius px, z feather px, w on 1 / off 0)
    //   deckleScale  wobble and radius shrink with a small canvas (min side / 820, never under 0.4)
    //   washAll      paint-in of everything on this stage, 0..1 (multiplies each mesh's own wash)
    //   lightDir     surface -> light, world space (NprStage.setSun writes it)
    this.look = {
      deckle: new THREE.Vector4(14, 14, 14, 14),
      deckleShape: new THREE.Vector4(26, 80, 5, 1),
      deckleScale: true,
      washAll: 1,
      lightDir: new THREE.Vector3(-0.25, 0.85, 0.46).normalize(),
    };
    this.deckleK = 1;
    this.rt = null;
    this.clearInk = new Float32Array([0.5, 0.5, 0, 0]);
    this.paperClear = new THREE.Color();
    this.size = new THREE.Vector2(2, 2);
    this.dpr = 1;
    this.line = [opts.lineWidth ?? 1.15, opts.wobble ?? 1.5];
    if (this.mode === 'post') {
      this.mat = new THREE.ShaderMaterial({
        uniforms: {
          ...U,
          tColor: { value: null }, tInk: { value: null }, tDepth: { value: null },
          uNearFar: { value: new THREE.Vector2(0.1, 100) },
          uLine: { value: new THREE.Vector4(this.line[0], this.line[1], opts.lifts ?? 0.7, opts.crease ?? 0.72) },
          uPost: { value: new THREE.Vector4(opts.pooling ?? 0.16, opts.poolRadius ?? 2.6, opts.colorWobble ?? 0.6, 1) },
        },
        defines: this.depthEdges ? { NPR_DEPTH_EDGES: 1 } : {},
        vertexShader: FS_VERT, fragmentShader: PAPER_FRAG,
        depthTest: false, depthWrite: false, blending: THREE.NoBlending,
      });
      this.mat.toneMapped = false;
      this.fsScene = new THREE.Scene();
      const tri = new THREE.Mesh(fullscreenTriangle(), this.mat);
      tri.frustumCulled = false;
      this.fsScene.add(tri);
      this.fsCam = new THREE.Camera();
    }
  }

  // w, h in device pixels. cssMin: the smaller side of the canvas in CSS px; the pen does not get
  // fatter on a small screen, so the line scales down with it (0.72x at a 390 px phone).
  setSize(w, h, dpr, cssMin) {
    this.size.set(w, h);
    this.dpr = dpr;
    U.uRes.value.set(w, h);
    U.uDpr.value = dpr;
    // the torn edge is hand-sized: on a small canvas (a phone, an inset) its wobble and corners shrink with it
    if (cssMin) this.deckleK = Math.min(1, Math.max(0.4, cssMin / 820));
    if (this.mode !== 'post') return;
    if (cssMin) { const k = Math.min(1, Math.max(0.72, cssMin / 820)); const u = this.mat.uniforms.uLine.value; u.x = this.line[0] * k; u.y = this.line[1] * k; }
    if (this.rt) { this.rt.dispose(); if (this.rt.depthTexture) this.rt.depthTexture.dispose(); }
    const depthTexture = this.depthEdges ? new THREE.DepthTexture(w, h) : null;
    this.rt = new THREE.WebGLRenderTarget(w, h, {
      count: 2, samples: this.samples, depthBuffer: true, depthTexture,
      type: THREE.UnsignedByteType, format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false,
    });
    this.mat.uniforms.tColor.value = this.rt.textures[0];
    this.mat.uniforms.tInk.value = this.rt.textures[1];
    this.mat.uniforms.tDepth.value = depthTexture;
  }

  // Live controls. ink 0..1 turns the paper-pass line off and on; pooling 0 saves four lookups a pixel.
  setInk(v) { if (this.mat) this.mat.uniforms.uPost.value.w = v; }
  setPooling(v) { if (this.mat) this.mat.uniforms.uPost.value.x = v; }

  // scene: everything that should be inked and papered. overlay: painted cards in front of it all.
  render(scene, camera, overlay) {
    const r = this.renderer;
    // the shared uniforms that belong to this canvas (several stages may live on one page)
    U.uNoise.value = this.noise;
    U.uRes.value.copy(this.size);
    U.uDpr.value = this.dpr;
    U.uDirect.value = this.mode === 'post' ? 0 : 1;
    const L = this.look, k = L.deckleScale ? this.deckleK : 1;
    U.uDeckle.value.copy(L.deckle);
    U.uDeckleShape.value.set(L.deckleShape.x * k, L.deckleShape.y * k, L.deckleShape.z, L.deckleShape.w);
    U.uWashAll.value = L.washAll;
    U.uLightDir.value.copy(L.lightDir);
    r.info.reset();
    r.autoClear = false;
    if (this.mode === 'post') {
      const p = U.uPaper.value;
      this.paperClear.setRGB(p.x, p.y, p.z);          // raw display values: the target is not colour managed
      r.setRenderTarget(this.rt);
      r.setClearColor(this.paperClear, 1);
      r.clear(true, true, false);
      const gl = r.getContext();
      gl.clearBufferfv(gl.COLOR, 1, this.clearInk);    // normals flat, id 0, ink weight 0
      r.render(scene, camera);
      r.setRenderTarget(null);
      r.setClearColor(0x000000, 0);
      r.clear(true, true, false);
      this.mat.uniforms.uNearFar.value.set(camera.near, camera.far);
      r.render(this.fsScene, this.fsCam);
    } else {
      r.setRenderTarget(null);
      r.setClearColor(0x000000, 0);
      r.clear(true, true, false);
      r.render(scene, camera);
    }
    if (overlay && overlay.children.length) { r.clearDepth(); r.render(overlay, camera); }
  }

  // After a lost WebGL context comes back: three.js re-uploads geometry, textures and targets by itself,
  // but a target that was drawn once is empty. The noise is the only one; draw it again.
  restore() { if (this.noiseRT) bakeNoise(this.renderer, this.noiseRT); }

  // Frees the scene target, the noise target and the paper material. NprStage.dispose() calls it.
  dispose() {
    if (this.rt) { this.rt.dispose(); if (this.rt.depthTexture) this.rt.depthTexture.dispose(); this.rt = null; }
    if (this.noiseRT) { this.noiseRT.dispose(); this.noiseRT = null; }
    if (U.uNoise.value === this.noise) U.uNoise.value = null;      // the next stage to draw writes its own
    if (this.mat) { this.mat.dispose(); this.fsScene.children[0].geometry.dispose(); this.mat = null; }
  }
}

export const nprState = state;
