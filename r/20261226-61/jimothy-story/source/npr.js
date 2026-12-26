// Watercolor wash and ink line renderer: the DuetRight 3D look, tuned for a moving game.
// Scene pass: every mesh paints a wash (two soft glaze bands, mottle, paper tooth) into the colour
// buffer and writes view normal + part id + ink weight into a second buffer.
// Paper pass: a wandering ink line wherever ids, normals or depth break, then paper grain.
import * as THREE from 'three';

THREE.ColorManagement.enabled = false; // colours are authored and mixed as paint, in display space

const hex = (h) => new THREE.Color(h);

/* ---------- paper noise: R tooth, G clump, B cloud A, A cloud B (tiles) ---------- */
function makeNoiseTexture(size = 256) {
  const h2 = (x, y, s) => {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  const vn = (x, y, per, seed) => {
    const ix = Math.floor(x), iy = Math.floor(y);
    let fx = x - ix, fy = y - iy;
    fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    fy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const m = (v) => ((v % per) + per) % per;
    const a = h2(m(ix), m(iy), seed), b = h2(m(ix + 1), m(iy), seed);
    const c = h2(m(ix), m(iy + 1), seed), d = h2(m(ix + 1), m(iy + 1), seed);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
  const fbm = (u, v, f0, seed, gain) => {
    let s = 0, a = 1, n = 0;
    for (let o = 0; o < 4; o++) {
      const fr = f0 * (1 << o);
      s += a * vn(u * fr, v * fr, fr, seed + o * 3);
      n += a; a *= gain;
    }
    return s / n;
  };
  const data = new Uint8Array(size * size * 4);
  const cl = (v, k) => Math.max(0, Math.min(255, Math.round(((v - 0.5) * k + 0.5) * 255)));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      const wx = fbm(u, v, 3, 11, 0.5) - 0.5, wy = fbm(u, v, 3, 23, 0.5) - 0.5;
      const i = (y * size + x) * 4;
      data[i] = cl(fbm(u, v, 64, 1, 0.55), 2.4);
      data[i + 1] = cl(fbm(u + wx * 0.03, v + wy * 0.03, 24, 5, 0.55), 2.2);
      data[i + 2] = cl(fbm(u + wx * 0.12, v + wy * 0.12, 4, 9, 0.36), 2.0);
      data[i + 3] = cl(fbm(u - wy * 0.12, v - wx * 0.12, 5, 31, 0.36), 2.0);
    }
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/* ---------- shared uniforms (one set drives every wash in the scene) ---------- */
export function makeShared() {
  return {
    uNoise: { value: makeNoiseTexture() },
    uPaper: { value: hex('#fffdfa') },
    uDpr: { value: 1 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
    uLightDir: { value: new THREE.Vector3(0.45, 0.75, 0.5).normalize() },
    uGlaze1: { value: hex('#d9d2e6') },
    uGlaze2: { value: hex('#b4abd0') },
    uShade: { value: new THREE.Vector3(0.46, 0.74, 0.05) },
    uSkyTint: { value: hex('#ffffff') },
    uGroundTint: { value: hex('#f1e9df') },
    uAmbient: { value: hex('#ffffff') },
    uHazeColor: { value: hex('#f6ead9') },
    uHaze: { value: new THREE.Vector2(38, 120) },
    uInk: { value: hex('#2b2622') },
    uGlowBoost: { value: 1 },
    uBend: { value: new THREE.Vector2(0, 0) }, // world bend: x sideways, y drop, per metre squared
    uCamZ: { value: 0 },
    uBendMax: { value: 170 },
  };
}

const WASH_VERT = /* glsl */ `
attribute vec3 aCol;
attribute vec2 aMeta;        // x = part id inside the model, y = style (0..0.99 glow, 1+ ground line styles)
uniform vec2 uBend;
uniform float uBendMax;
uniform float uCamZ;
uniform float uSeed;
varying vec3 vWorldPos;
varying vec3 vNoisePos;
varying vec3 vNormalW;
varying vec3 vNormalV;
varying vec3 vCol;
varying float vViewZ;
flat varying float vId;
flat varying float vStyle;
float hash1(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  #ifdef USE_INSTANCING
    mat4 mm = modelMatrix * instanceMatrix;
  #else
    mat4 mm = modelMatrix;
  #endif
  vec4 wp = mm * vec4(position, 1.0);
  vec3 flatPos = wp.xyz;
  float dz = clamp(wp.z - uCamZ, -uBendMax, 0.0);
  wp.x += uBend.x * dz * dz;
  wp.y += uBend.y * dz * dz;
  vWorldPos = wp.xyz;
  vec4 mv = viewMatrix * wp;
  gl_Position = projectionMatrix * mv;
  vViewZ = -mv.z;
  #ifdef USE_INSTANCING
    vNormalW = normalize(mat3(mm) * normal);
  #else
    vNormalW = normalize(mat3(modelMatrix) * normal);
  #endif
  vNormalV = normalize(mat3(viewMatrix) * vNormalW);
  vCol = aCol;
  #ifdef ACTOR
    vNoisePos = position;
    vId = fract(uSeed + aMeta.x);
  #else
    vNoisePos = flatPos;
    vec3 org = mm[3].xyz;
    vId = fract(hash1(org.xz + org.y * 0.37) + aMeta.x + uSeed);
  #endif
  vStyle = aMeta.y;
}`;

const WASH_FRAG = /* glsl */ `
layout(location = 1) out highp vec4 gInk;
uniform sampler2D uNoise;
uniform vec3 uPaper;
uniform float uDpr;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uLightDir;
uniform vec3 uGlaze1;
uniform vec3 uGlaze2;
uniform vec3 uShade;       // band 1 threshold, band 2 threshold, softness
uniform vec3 uSkyTint;
uniform vec3 uGroundTint;
uniform vec3 uAmbient;     // the hour of the night, glazed over everything that does not glow
uniform vec3 uHazeColor;
uniform vec2 uHaze;
uniform vec3 uInk;
uniform float uGlowBoost;
uniform vec4 uTex;         // mottle, granulation, dry-brush flecks, mottle tiles per metre
uniform float uInkW;
uniform float uOpacity;
uniform vec3 uTint;
varying vec3 vWorldPos;
varying vec3 vNoisePos;
varying vec3 vNormalW;
varying vec3 vNormalV;
varying vec3 vCol;
varying float vViewZ;
flat varying float vId;
flat varying float vStyle;

float nprLine(float c, float widthPx) {
  float fwc = max(fwidth(c), 1.0e-5);
  float dl = abs(fract(c) - 0.5) / fwc / uDpr;
  return (1.0 - smoothstep(widthPx * 0.5, widthPx * 0.5 + 0.9, dl)) * (1.0 - smoothstep(0.18, 0.42, fwc));
}

void main() {
  float face = gl_FrontFacing ? 1.0 : -1.0;
  vec3 Nw = normalize(vNormalW) * face;
  vec3 Nv = normalize(vNormalV) * face;

  // wash variation anchored to the thing itself, paper anchored to the screen
  vec3 p = vNoisePos;
  vec3 dpx = dFdx(p), dpy = dFdy(p);
  vec2 puv, gx, gy;
  #ifdef ACTOR
    puv = p.xz + p.y * vec2(0.37, 0.21); gx = dpx.xz + dpx.y * vec2(0.37, 0.21); gy = dpy.xz + dpy.y * vec2(0.37, 0.21);
  #else
    vec3 an = abs(Nw);
    if (an.y > max(an.x, an.z)) { puv = p.xz; gx = dpx.xz; gy = dpy.xz; }
    else if (an.x > an.z) { puv = p.zy; gx = dpx.zy; gy = dpy.zy; }
    else { puv = p.xy; gx = dpx.xy; gy = dpy.xy; }
  #endif
  float sc = uTex.w;
  puv = puv * sc + vId * vec2(7.31, 3.17); gx *= sc; gy *= sc;
  vec4 nO = textureGrad(uNoise, puv, gx, gy);
  vec4 nO2 = textureGrad(uNoise, puv * 0.37 + vec2(0.43, 0.71) + (nO.b - 0.5) * 0.22, gx * 0.37, gy * 0.37);
  vec4 nS = texture(uNoise, gl_FragCoord.xy / (uDpr * 256.0));
  float mot = (nO.b - 0.5) * 1.15 + (nO2.a - 0.5) * 0.95 * smoothstep(0.3, 0.7, nO2.b);
  float graze = abs(dot(normalize(cameraPosition - vWorldPos), Nw));
  mot *= mix(0.2, 1.0, smoothstep(0.03, 0.3, graze));
  float tooth = nS.r, clump = nS.g;

  vec3 base = vCol * uTint;
  vec3 col = base;
  float glow = vStyle < 1.0 ? vStyle : 0.0;

  // light: two soft glaze bands by orientation
  float ndl = dot(Nw, uLightDir);
  float d = 0.5 - 0.5 * ndl + mot * 0.03 + (clump - 0.5) * 0.015;
  float g1 = smoothstep(uShade.x - uShade.z, uShade.x + uShade.z, d);
  float g2 = smoothstep(uShade.y - uShade.z, uShade.y + uShade.z, d);
  col *= mix(vec3(1.0), uGlaze1, g1);
  col *= mix(vec3(1.0), uGlaze2, g2);
  col *= mix(uGroundTint, uSkyTint, Nw.y * 0.5 + 0.5);
  float rim = g1 * (1.0 - g1) + g2 * (1.0 - g2);

  // pigment density: never a flat fill
  float dens = 1.0 + uTex.x * mot * 0.42 + uTex.y * ((tooth - 0.5) * 0.07 + (clump - 0.5) * 0.05) + rim * 0.5;
  col = pow(max(col, vec3(1.0e-4)), vec3(max(dens, 0.25)));
  col *= 1.0 + mot * vec3(0.04, 0.004, -0.04);

  // drawn lines that belong to the ground: slab joints, bricks, planks, grating
  if (vStyle >= 1.0) {
    float st = floor(vStyle + 0.5);
    float ln = 0.0;
    float wob = (nO.b - 0.5) * 0.5;
    vec3 w = vNoisePos;      // the street before it bends, so joints follow the curve
    if (st == 1.0) {            // sidewalk slabs
      ln = max(nprLine(w.z / 1.5 + wob * 0.08, 1.3), nprLine(w.x / 1.5 + 0.5 + wob * 0.06, 1.1) * 0.7);
    } else if (st == 2.0) {     // brick street, running bond
      float row = floor(w.z / 0.36);
      ln = max(nprLine(w.z / 0.36 + wob * 0.12, 1.0), nprLine(w.x / 0.72 + 0.5 * mod(row, 2.0) + wob * 0.1, 1.0) * 0.8);
      col *= 1.0 + (fract(sin(row * 12.9898 + floor(w.x / 0.72 + 0.5 * mod(row, 2.0)) * 78.233) * 43758.5453) - 0.5) * 0.16;
    } else if (st == 3.0) {     // timber planks across the path
      float row = floor(w.z / 0.42);
      ln = nprLine(w.z / 0.42 + wob * 0.1, 1.2);
      col *= 1.0 + (fract(sin(row * 91.7) * 43758.5453) - 0.5) * 0.14;
      ln = max(ln, nprLine(w.x / 0.09 + nO2.b * 2.0, 0.7) * 0.22 * smoothstep(0.45, 0.6, nO.g));
    } else if (st == 4.0) {     // steel grating
      ln = max(nprLine((w.x + w.z) / 0.16, 1.0), nprLine((w.x - w.z) / 0.16, 1.0)) * 0.75;
    } else if (st == 5.0) {     // concrete with wide joints
      ln = nprLine(w.z / 3.0 + wob * 0.05, 1.4);
    } else if (st == 6.0) {     // cobbles / pavers
      ln = max(nprLine(w.z / 0.5 + wob * 0.2, 1.0), nprLine(w.x / 0.5 + wob * 0.2, 1.0)) * 0.7;
    } else if (st == 7.0) {     // water: short ripples of lifted paint that drift
      float gate = smoothstep(0.42, 0.66, texture(uNoise, vec2(w.x * 0.045 + uTime * 0.012, w.z * 0.19)).g);
      float rp = nprLine(w.z / 0.9 + sin(w.x * 0.8 + uTime * 0.7) * 0.16 + wob * 0.4, 1.3) * gate;
      col = mix(col, min(col * 1.45 + 0.1, vec3(1.0)), rp * 0.75);
    } else if (st == 8.0) {     // mown grass in bands
      col *= 1.0 + 0.07 * sign(sin(w.z * 0.52));
    }
    ln *= smoothstep(0.2, 0.5, nO2.b + (nO.g - 0.5) * 0.5) * 0.7 + 0.25;
    col = mix(col, uInk, ln * 0.55);
  }

  // dry-brush flecks of bare paper in the lights
  float fleck = smoothstep(0.84, 0.98, tooth + (nO.g - 0.5) * 0.4) * (1.0 - g1) * uTex.z * 0.5 * smoothstep(0.1, 0.4, graze)
    * smoothstep(0.22, 0.6, dot(base, vec3(0.3, 0.55, 0.15)));
  col = mix(col, uPaper, fleck * 0.35);

  col *= uAmbient;
  col = mix(col, base * uGlowBoost, glow);

  // far things go pale and lose their ink, like the firs in the paintings
  float hz = smoothstep(uHaze.x, uHaze.y, vViewZ);
  col = mix(col, uHazeColor, hz * (1.0 - glow * 0.6));

  gl_FragColor = vec4(col, uOpacity);
  #ifdef BLENDED
    gInk = vec4(0.0);
  #else
    gInk = vec4(Nv.xy * 0.5 + 0.5, vId, uInkW * (1.0 - hz));
  #endif
}`;

export function makeWash(shared, opt = {}) {
  const defines = {};
  if (opt.actor) defines.ACTOR = 1;
  if (opt.blended) defines.BLENDED = 1;
  const m = new THREE.ShaderMaterial({
    defines,
    uniforms: {
      ...shared,
      uSeed: { value: opt.seed ?? 0 },
      uTex: { value: new THREE.Vector4(opt.mottle ?? 1, opt.gran ?? 1, opt.flecks ?? 1, opt.tile ?? 0.11) },
      uInkW: { value: opt.ink ?? 1 },
      uOpacity: { value: opt.opacity ?? 1 },
      uTint: { value: hex(opt.tint ?? '#ffffff') },
    },
    vertexShader: WASH_VERT,
    fragmentShader: WASH_FRAG,
    side: opt.side ?? THREE.FrontSide,
    transparent: !!opt.blended,
    depthWrite: !opt.blended,
  });
  return m;
}

/* ---------- soft wash blob (contact shadows, puffs, glows) ---------- */
export function makeBlob(shared, color = '#3b3550', opacity = 0.35) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uColor: { value: hex(color) }, uOpacity: { value: opacity } },
    vertexShader: /* glsl */ `
      uniform vec2 uBend; uniform float uCamZ; uniform float uBendMax;
      varying vec2 vUv; varying vec2 vW; varying float vViewZ;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float dz = clamp(wp.z - uCamZ, -uBendMax, 0.0);
        wp.x += uBend.x * dz * dz; wp.y += uBend.y * dz * dz;
        vW = wp.xz;
        vec4 mv = viewMatrix * wp;
        vViewZ = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      layout(location = 1) out highp vec4 gInk;
      uniform sampler2D uNoise; uniform vec3 uColor; uniform float uOpacity; uniform vec2 uHaze;
      varying vec2 vUv; varying vec2 vW; varying float vViewZ;
      void main() {
        vec4 n = texture(uNoise, vW * 0.11 + 0.31);
        float r = length(vUv - 0.5) * 2.0 + (n.b - 0.5) * 0.3;
        float a = 1.0 - smoothstep(0.05, 1.0, r);
        a = a * a * uOpacity * (0.8 + 0.4 * n.g) * (1.0 - smoothstep(uHaze.x, uHaze.y, vViewZ));
        gl_FragColor = vec4(uColor, a);
        gInk = vec4(0.0);
      }`,
    transparent: true,
    depthWrite: false,
  });
}

/* ---------- sky: a graded wash with cloud bands, a sun or a moon, and salt stars ---------- */
export function makeSky(shared) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...shared,
      uTop: { value: hex('#b9a6d6') },
      uMid: { value: hex('#f4b48a') },
      uLow: { value: hex('#ffd9a0') },
      uCloud: { value: hex('#a58fc4') },
      uCloudAmt: { value: 0.7 },
      uSunDir: { value: new THREE.Vector3(0.2, 0.12, -1).normalize() },
      uSunColor: { value: hex('#fff1c9') },
      uSunSize: { value: 0.05 },
      uStars: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        vec4 mv = viewMatrix * vec4(position * 500.0 + cameraPosition, 1.0);
        gl_Position = (projectionMatrix * mv).xyww;
      }`,
    fragmentShader: /* glsl */ `
      layout(location = 1) out highp vec4 gInk;
      uniform sampler2D uNoise; uniform vec3 uPaper; uniform float uDpr; uniform float uTime;
      uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uLow; uniform vec3 uHazeColor;
      uniform vec3 uCloud; uniform float uCloudAmt;
      uniform vec3 uSunDir; uniform vec3 uSunColor; uniform float uSunSize; uniform float uStars;
      varying vec3 vDir;
      void main() {
        vec3 dir = normalize(vDir);
        float az = atan(dir.x, -dir.z);
        float el = dir.y;
        vec4 n = texture(uNoise, vec2(az * 0.32, el * 0.9) + 0.17);
        vec4 n2 = texture(uNoise, vec2(az * 0.9 + uTime * 0.0015, el * 3.4) + 0.61);
        vec4 nS = texture(uNoise, gl_FragCoord.xy / (uDpr * 256.0));
        float e = el + (n.b - 0.5) * 0.08;
        vec3 col = mix(uLow, uMid, smoothstep(0.0, 0.2, e));
        col = mix(col, uTop, smoothstep(0.14, 0.62, e));
        col = mix(uHazeColor, col, smoothstep(-0.02, 0.07, e));
        // cloud bands: long soft strokes, heavier near the horizon
        float band = smoothstep(0.5, 0.78, n2.a * 0.6 + n.a * 0.55 + (n2.g - 0.5) * 0.15);
        band *= smoothstep(0.02, 0.1, el) * (1.0 - smoothstep(0.34, 0.62, el));
        col = mix(col, col * uCloud, band * uCloudAmt);
        // sun or moon, with a pale halo of lifted paint
        float sd = distance(dir, normalize(uSunDir));
        float disc = 1.0 - smoothstep(uSunSize * 0.92, uSunSize * 1.04 + (n.g - 0.5) * 0.004, sd);
        float halo = exp(-sd * 7.0) * 0.45;
        col = mix(col, uSunColor, clamp(disc + halo, 0.0, 1.0) * (1.0 - band * 0.5));
        // salt stars
        vec4 st = texture(uNoise, vec2(az * 4.3, el * 9.5) + 0.03);
        float star = smoothstep(0.925, 0.975, st.r * 0.75 + st.g * 0.3) * smoothstep(0.1, 0.3, el) * min(uStars, 1.0) * (1.0 - band);
        col = mix(col, uPaper, star * 0.8);
        // granulation
        col *= 1.0 + (nS.g - 0.5) * 0.05 + (n.b - 0.5) * 0.05;
        gl_FragColor = vec4(col, 1.0);
        gInk = vec4(0.5, 0.5, 0.0, 0.0);
      }`,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1000;
  return mesh;
}

/* ---------- the paper pass ---------- */
const PAPER_FRAG = /* glsl */ `
uniform sampler2D tColor;
uniform sampler2D tInk;
uniform sampler2D tDepth;
uniform sampler2D uNoise;
uniform vec2 uRes;
uniform float uDpr;
uniform vec2 uNearFar;
uniform vec3 uInk;
uniform float uInkAlpha;
uniform vec4 uLine;   // width CSS px, wobble CSS px, pen lifts 0..1, crease weight
uniform float uGrain;
uniform vec3 uPaper;
uniform float uVig;
uniform vec2 uPaint;  // x: how far the wash has spread (0 bare paper, 1 done), y: how much of the ink is down
varying vec2 vUv;
// 1 / view depth: a straight line across any flat surface on screen, so its second difference is zero there
float invZ(ivec2 p) {
  float d = texelFetch(tDepth, clamp(p, ivec2(0), ivec2(uRes) - 1), 0).x;
  return (uNearFar.y - d * (uNearFar.y - uNearFar.x)) / (uNearFar.x * uNearFar.y);
}
void main() {
  vec2 px = 1.0 / uRes;
  vec2 css = gl_FragCoord.xy / uDpr;
  vec4 n0 = texture(uNoise, css / 256.0);
  vec4 n1 = texture(uNoise, css / 733.0 + vec2(0.13, 0.71));
  vec3 col = texture(tColor, vUv + (n0.gr - 0.5) * 0.9 * uDpr * px).rgb;

  vec2 uvE = vUv + ((n1.ba - 0.5) * 1.3 + (n0.ba - 0.5) * 0.7) * uLine.y * uDpr * px;
  float wpx = uLine.x * uDpr * (0.5 + n1.a);
  vec2 o = 0.5 * wpx * px;
  vec4 g1 = texture(tInk, uvE + o);
  vec4 g2 = texture(tInk, uvE - o);
  vec4 g3 = texture(tInk, uvE + vec2(-o.x, o.y));
  vec4 g4 = texture(tInk, uvE + vec2(o.x, -o.y));
  float eId = smoothstep(0.0025, 0.012, max(abs(g1.b - g2.b), abs(g3.b - g4.b)));
  float eN = smoothstep(0.16, 0.34, max(distance(g1.rg, g2.rg), distance(g3.rg, g4.rg)));
  ivec2 ip = ivec2(uvE * uRes);
  int sp = max(1, int(floor(0.5 * wpx + 0.5)));
  float w0 = invZ(ip), w1 = invZ(ip + ivec2(sp, sp)), w2 = invZ(ip - ivec2(sp, sp)), w3 = invZ(ip + ivec2(-sp, sp)), w4 = invZ(ip + ivec2(sp, -sp));
  float eZ = smoothstep(0.012, 0.04, max(abs(w1 + w2 - 2.0 * w0), abs(w3 + w4 - 2.0 * w0)) / w0);
  float wIn = max(max(g1.a, g2.a), max(g3.a, g4.a));
  float ink = max(max(eId, eZ), eN * uLine.w) * wIn;
  float press = mix(1.0, smoothstep(0.2, 0.46, n1.g + (n0.g - 0.5) * 0.3), uLine.z);
  ink *= press * (0.88 + 0.24 * n0.r);

  col *= 1.0 - uGrain * (n0.r - 0.5) * 2.0;
  col *= 1.0 - 0.014 * (n1.b - 0.5);
  // the page paints in: the wash spreads from wet blooms, the pen arrives a beat earlier
  vec2 qc = vUv - 0.5;
  float bloom = n1.b * 0.55 + n1.a * 0.25 + n0.g * 0.08 + (1.0 - length(qc) * 1.2) * 0.3;
  float wet = smoothstep(1.0 - uPaint.x * 1.25, 1.12 - uPaint.x * 1.25, bloom);
  float edge = wet * (1.0 - wet) * 4.0;
  vec3 washed = mix(uPaper, col * (1.0 - edge * 0.1), wet);
  col = uPaint.x >= 0.999 ? col : washed;
  col = mix(col, uInk, clamp(ink, 0.0, 1.0) * uInkAlpha * uPaint.y);

  // the sheet pales a little toward its edges
  float vg = smoothstep(0.55, 1.05, length(qc * vec2(1.0, 1.15)) * 1.6 + (n1.b - 0.5) * 0.12);
  col = mix(col, uPaper, vg * uVig);
  gl_FragColor = vec4(col, 1.0);
}`;

export class PaperRenderer {
  constructor(canvas, shared, opt = {}) {
    this.shared = shared;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.setClearColor(0xfffdfa, 1);
    this.renderer.autoClear = false;
    this.maxDpr = opt.maxDpr ?? 2;
    this.near = 0.3; this.far = 700;
    this.target = null;
    this.quad = new THREE.Mesh(
      new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)),
      new THREE.ShaderMaterial({
        uniforms: {
          tColor: { value: null }, tInk: { value: null }, tDepth: { value: null },
          uNoise: shared.uNoise, uRes: shared.uRes, uDpr: shared.uDpr, uInk: shared.uInk, uPaper: shared.uPaper,
          uNearFar: { value: new THREE.Vector2(this.near, this.far) },
          uInkAlpha: { value: 0.86 },
          uLine: { value: new THREE.Vector4(1.5, 1.1, 0.35, 0.8) },
          uGrain: { value: 0.022 },
          uVig: { value: 0.0 },
          uPaint: { value: new THREE.Vector2(1, 1) },
        },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: PAPER_FRAG,
        depthTest: false, depthWrite: false,
      })
    );
    this.quad.frustumCulled = false;
    this.quadScene = new THREE.Scene();
    this.quadScene.add(this.quad);
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  get paper() { return this.quad.material.uniforms; }
  setSize(w, h, dpr) {
    const d = Math.min(dpr || 1, this.maxDpr);
    this.renderer.setPixelRatio(d);
    this.renderer.setSize(w, h, false);
    const W = Math.max(2, Math.round(w * d)), H = Math.max(2, Math.round(h * d));
    if (this.target) this.target.dispose();
    const depth = new THREE.DepthTexture(W, H);
    depth.type = THREE.UnsignedIntType;
    this.target = new THREE.WebGLRenderTarget(W, H, {
      count: 2, depthTexture: depth, depthBuffer: true, stencilBuffer: false,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: THREE.UnsignedByteType,
    });
    this.target.textures[0].colorSpace = THREE.NoColorSpace;
    this.target.textures[1].colorSpace = THREE.NoColorSpace;
    this.target.textures[1].minFilter = THREE.NearestFilter;
    this.target.textures[1].magFilter = THREE.NearestFilter;
    this.shared.uRes.value.set(W, H);
    this.shared.uDpr.value = d;
    const u = this.quad.material.uniforms;
    u.tColor.value = this.target.textures[0];
    u.tInk.value = this.target.textures[1];
    u.tDepth.value = this.target.depthTexture;
  }
  render(scene, camera) {
    const r = this.renderer, gl = r.getContext();
    camera.near = this.near; camera.far = this.far;
    this.shared.uCamZ.value = camera.position.z;
    r.setRenderTarget(this.target);
    // colour buffer starts as bare paper, the ink buffer as "nothing to draw"
    r.setClearColor(this.shared.uPaper.value, 1);
    r.clear(true, true, false);
    gl.clearBufferfv(gl.COLOR, 1, [0.5, 0.5, 0.0, 0.0]);
    r.render(scene, camera);
    r.setRenderTarget(null);
    r.render(this.quadScene, this.quadCam);
  }
}

/* ---------- turn a loaded glTF mesh into a painted one ---------- */
const toDisplay = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
export function paintGeometry(geo) {
  if (geo.userData.painted) return geo;
  const n = geo.attributes.position.count;
  const col = new Float32Array(n * 3);
  const src = geo.attributes.color;
  for (let i = 0; i < n; i++) {
    if (src) {
      col[i * 3] = toDisplay(src.getX(i)); col[i * 3 + 1] = toDisplay(src.getY(i)); col[i * 3 + 2] = toDisplay(src.getZ(i));
    } else { col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0.8; }
  }
  const meta = new Float32Array(n * 2);
  const uv = geo.attributes.uv;
  for (let i = 0; i < n; i++) {
    meta[i * 2] = uv ? uv.getX(i) : 0;
    meta[i * 2 + 1] = uv ? uv.getY(i) : 0;
  }
  geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 2));
  geo.deleteAttribute('color');
  if (uv) geo.deleteAttribute('uv');
  geo.userData.painted = true;
  return geo;
}
