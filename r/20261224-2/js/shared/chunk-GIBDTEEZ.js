import*as s from"three";var Z=t=>new s.Vector3((t>>16&255)/255,(t>>8&255)/255,(t&255)/255),G={uNoise:{value:null},uRes:{value:new s.Vector2(2,2)},uDpr:{value:1},uDirect:{value:0},uPaper:{value:Z(16776698)},uInk:{value:Z(2894638)},uInkAlpha:{value:.7},uLightDir:{value:new s.Vector3(-.25,.85,.46).normalize()},uGlaze1:{value:new s.Vector3(.905,.915,.91)},uGlaze2:{value:new s.Vector3(.87,.89,.9)},uGlazeS:{value:new s.Vector3(.76,.8,.82)},uSkyTint:{value:new s.Vector3(.965,.99,1)},uGroundTint:{value:new s.Vector3(1,.985,.94)},uHazeColor:{value:Z(15133927)},uHaze:{value:new s.Vector2(15,60)},uGrain:{value:.012},uDeckle:{value:new s.Vector4(14,14,14,14)},uDeckleShape:{value:new s.Vector4(26,80,5,1)},uWashAll:{value:1},uWashSweep:{value:.6},uSunInv:{value:1/18},uMist:{value:new s.Vector3(9,10,1)}},le=`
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
`,Ue=`
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;function Oe(){let t=new s.BufferGeometry;return t.setAttribute("position",new s.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),t}var dt=`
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
`;function pt(t,e=256){let o=new s.WebGLRenderTarget(e,e,{type:s.UnsignedByteType,format:s.RGBAFormat,depthBuffer:!1,wrapS:s.RepeatWrapping,wrapT:s.RepeatWrapping,minFilter:s.LinearMipmapLinearFilter,magFilter:s.LinearFilter,generateMipmaps:!0});return Be(t,o)}function Be(t,e){let o=new s.ShaderMaterial({vertexShader:Ue,fragmentShader:dt,depthTest:!1,depthWrite:!1,blending:s.NoBlending}),n=new s.Scene,r=new s.Mesh(Oe(),o);r.frustumCulled=!1,n.add(r);let i=t.getRenderTarget();return t.setRenderTarget(e),t.render(n,new s.Camera),t.setRenderTarget(i),o.dispose(),r.geometry.dispose(),e}var Te={mrt:!1,direct:!1},He=new Set,so=30;function qe(t){let e=Te.mrt?1:void 0;t.defines.NPR_MRT!==e&&(e?t.defines.NPR_MRT=1:delete t.defines.NPR_MRT,t.needsUpdate=!0)}function xe(t){return t.defines||(t.defines={}),He.has(t)||(He.add(t),t.addEventListener("dispose",()=>He.delete(t))),qe(t),t.toneMapped=!1,t}function ht(){for(let t of He)qe(t)}var mt=`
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
`,vt=`
#include <common>
#include <packing>
uniform bool receiveShadow;
#include <shadowmap_pars_fragment>
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${le}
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
    float ln = nprLine(dot(vObjPos, uHatchA) * uHatch.x + wobb, uHatch.z);
    if (dot(uHatchB, uHatchB) > 0.0) ln = max(ln, nprLine(dot(vObjPos, uHatchB) * uHatch.x + wobb, uHatch.z));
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
`,xt=0,Ae=new WeakMap;function gt(t){let e=t.userData.nprSeed;if(e&&typeof e.x=="number"&&typeof e.y=="number"&&typeof e.z=="number")return e;let o=Ae.get(t);return o||(o=new s.Vector3().setFromMatrixPosition(t.matrixWorld),Ae.set(t,o)),o}function lo(t){return t.updateWorldMatrix(!0,!0),t.traverse(e=>{e.isMesh&&Ae.set(e,new s.Vector3().setFromMatrixPosition(e.matrixWorld))}),t}function wt(t){let e=t.userData.nprBorder;if(e===void 0){let o=t.type;e=o==="BoxGeometry"||o==="PlaneGeometry"||o==="RoundedBoxGeometry"?3:o==="CylinderGeometry"||o==="ConeGeometry"?2:0,t.userData.nprBorder=e}return e}function yt(t){t.premultiplyAlpha&&t.colorSpace===s.NoColorSpace||(t.premultiplyAlpha=!0,t.colorSpace=s.NoColorSpace,t.image&&(t.needsUpdate=!0))}function ce(t,e={}){let o=e.map||null,n=!!(o&&e.mapAlpha),r=!!e.transparent||e.opacity!==void 0&&e.opacity<1||!!e.ground||n,i={};r&&(i.NPR_BLEND=1),o&&(i.NPR_MAP=1,n?(i.NPR_MAP_ALPHA=1,yt(o)):o.colorSpace===s.SRGBColorSpace&&(i.NPR_MAP_SRGB=1)),e.partId&&(i.NPR_PART_ID=1),e.tint==="linear"&&(i.NPR_TINT_LINEAR=1),e.flat&&(i.NPR_FLAT=1),e.mist&&(i.NPR_MIST=1);let a=e.hatch||null,c;if(e.edge)c=new s.Vector4(e.edge[0],e.edge[1]??1,e.edge[2]??1,0);else{let m=e.lowEdge??(r?0:1.2),f=Array.isArray(m)?m:[m*1.35,1,1];c=m?new s.Vector4(f[0],f[1]??1,f[2]??1,1):new s.Vector4(0,0,0,0)}let d=e.mapRepeat?[e.mapRepeat[0],e.mapRepeat[1],0,0]:o?[o.repeat.x,o.repeat.y,o.offset.x,o.offset.y]:[1,1,0,0],p=e.bands||[.19,.4],x={...s.UniformsUtils.clone(s.UniformsLib.lights),...G,uColor:{value:Z(t)},uOpacity:{value:e.opacity??1},uMap:{value:o},uMapXf:{value:new s.Vector4(...d)},uTex:{value:new s.Vector4(e.gran??.6,e.mottle??.6,e.pool??.7,e.gaps??.5)},uTex2:{value:new s.Vector4(e.scale??.5,e.settle??.5,e.bleed??.6,e.haze??1)},uStreak:{value:new s.Vector2(...e.streak||[1,1])},uDrip:{value:new s.Vector2(...e.drip||[.37,.37])},uShade:{value:new s.Vector4(p[0],p[1],e.soft??.03,e.cast??1)},uShadowWob:{value:e.shadowWob??.1},uInkW:{value:e.ink??1},uGlow:{value:e.glow?new s.Vector4(...Z(e.glow[0]).toArray(),e.glow[1]):new s.Vector4(0,0,0,0)},uWash:{value:e.wash??1},uBorder:{value:new s.Vector2(1,1)},uEdge:{value:c},uErode:{value:e.erode??0},uGround:{value:e.ground?new s.Vector4(e.ground[0],e.ground[1],1,e.ground[2]??.1):new s.Vector4(1,1,0,.1)},uGroundWob:{value:e.groundWobble??.5},uGroundCut:{value:new s.Vector3(9,1,0)},uHatchA:{value:new s.Vector3(...a?a.axis:[0,0,0])},uHatchB:{value:new s.Vector3(...a&&a.axis2?a.axis2:[0,0,0])},uHatch:{value:a?new s.Vector4(a.perUnit??8,a.alpha??.3,a.width??.9,a.wobble??.25):new s.Vector4(0,0,0,0)},uHatchUv:{value:new s.Vector4(...e.hatchUv||[0,0,0,.8])},uSheen:{value:e.sheen??0},uRim:{value:new s.Vector2(...e.rim||[0,0])},uId:{value:e.id!==void 0?e.id*.6180339:++xt*.6180339},uIdHash:{value:e.id!==void 0?0:1},uSeed:{value:new s.Vector3}},w=new s.ShaderMaterial({uniforms:x,defines:i,vertexShader:mt,fragmentShader:vt,lights:!0,transparent:r,depthWrite:e.depthWrite??!r,side:e.side??s.FrontSide,vertexColors:!!e.vertexColors});r&&w.side===s.DoubleSide&&(w.forceSinglePass=!0),e.polygonOffset&&(w.polygonOffset=!0,w.polygonOffsetFactor=-2,w.polygonOffsetUnits=-2),w.userData.npr=!0;let h=x.uWash.value,k=e.border===void 0?-1:e.border===!0?3:e.border===!1?0:e.border,v=x.uIdHash.value>0,u=3;return w.onBeforeRender=function(m,f,E,g,P){let R=P.userData.wash??h,H=k>=0?k:wt(g),T=this.uniforms,M=T.uSeed.value,L=v?gt(P):M;(T.uWash.value!==R||u!==H||M.x!==L.x||M.y!==L.y||M.z!==L.z)&&(T.uWash.value=R,u=H,T.uBorder.value.set(H&1,H>>1&1),M.set(L.x,L.y,L.z),this.uniformsNeedUpdate=!0)},xe(w)}function Et(t,e){t.traverse(o=>{o.isMesh&&(o.userData.wash=e)})}function co(t={}){let{color:e=10205878,...o}=t;return ce(e,{opacity:.2,transparent:!0,edge:[3.2,1,1.2],rim:[12,.45],sheen:.5,mottle:.9,gran:.3,scale:.8,streak:[2,.5],pool:1,gaps:0,cast:.4,...o})}function je(t,e=1,o=1,n={}){let{alpha:r=!0,color:i=16777215,order:a=4,...c}=n,d=ce(i,{map:t,mapAlpha:r,ink:0,pool:0,gaps:0,gran:.5,mottle:.3,scale:.6,settle:0,bleed:.3,lowEdge:0,polygonOffset:!0,...c}),p=new s.Mesh(new s.PlaneGeometry(e,o),d);return p.receiveShadow=!0,p.renderOrder=a,p}var bt={microcement:{color:12168598,mottle:1.3,gran:.8,scale:.3,streak:[1,.5],drip:[2.3,.3],pool:.8,gaps:.5,settle:1.1,bleed:1.5},floorTile:{color:14275266,mottle:.8,gran:.6,scale:.4,pool:.6,gaps:.4,settle:0,hatch:{axis:[1,0,0],axis2:[0,0,1],perUnit:1/.6,alpha:.3,width:.8,wobble:.02}},oak:{color:11831890,mottle:1,gran:.6,scale:.9,streak:[.3,2.6],drip:[.25,1.4],pool:.8,gaps:.5,hatch:{axis:[0,1,0],perUnit:22,alpha:.2,width:.7,wobble:1.6}},stone:{color:13617079,mottle:.8,gran:.8,scale:.8,pool:.6,gaps:.6},black:{color:4012600,mottle:.6,gran:.5,scale:2,pool:.3,gaps:.4},mirror:{color:13227730,mottle:1.2,gran:.4,scale:.9,streak:[2.4,.5],pool:.7,gaps:.2,bleed:1.6,settle:.4,ink:.6},teal:{color:3108210,mottle:1.3,gran:1,scale:1,pool:1,gaps:.9,settle:0,bleed:1.2},tealSmall:{color:2842467,mottle:.9,gran:.8,scale:3,pool:.4,gaps:.6},lamp:{color:16509368,glow:[16309399,.9],gran:.2,mottle:.2},litWindow:{color:16172131,glow:[15906640,.75],gran:.5,mottle:1,scale:1.5,haze:.2,pool:.8},siding:{color:10196365,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,1,0],perUnit:5.2,alpha:.42,width:.7,wobble:.14}},roof:{color:9078143,mottle:1.2,gran:.8,scale:.4,streak:[.4,1.8],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,0,1],perUnit:3.6,alpha:.36,width:.7,wobble:.1}},trim:{color:15986916,mottle:.9,gran:.8,scale:.9,pool:.7,gaps:.7,haze:.4},porcelain:{color:16184558,mottle:.5,gran:.4,scale:1.4,pool:.5,gaps:.2,bleed:.5,settle:.8},almond:{color:15129282,mottle:.8,gran:.6,scale:1.2,pool:.6,gaps:.3,bleed:.8,settle:.8},chrome:{color:12963793,mottle:1,gran:.3,scale:2.4,streak:[2.2,.5],pool:.4,gaps:.6,bleed:1.4},brass:{color:12885066,mottle:.9,gran:.5,scale:2.4,pool:.4,gaps:.4,bleed:1},lumber:{color:14928022,mottle:.9,gran:.6,scale:1.2,streak:[.3,2.6],drip:[.25,1.4],pool:.7,gaps:.5,hatch:{axis:[1,0,1],perUnit:26,alpha:.14,width:.6,wobble:1.8}},backer:{color:11907752,mottle:1,gran:1,scale:.6,pool:.6,gaps:.5},membrane:{color:15633221,mottle:1.2,gran:.9,scale:.7,streak:[1,.5],pool:.8,gaps:.5,bleed:1},grout:{color:13221038,mottle:.7,gran:.9,scale:.8,pool:.3,gaps:.2},wallTile:{color:15260108,mottle:.7,gran:.5,scale:2.2,pool:.9,gaps:.3,settle:.6,ink:.45},pex:{color:13780282,mottle:.6,gran:.4,scale:3,pool:0,gaps:0},leaf:{color:8231548,mottle:1.2,gran:.8,scale:6,pool:0,gaps:0,bleed:1.6,ink:.5},fabric:{color:3108210,mottle:1.3,gran:1,scale:2.4,pool:.8,gaps:.6,settle:.6,bleed:1.2},skin:{color:14198402,mottle:.7,gran:.4,scale:3,pool:0,gaps:0,bleed:.8,soft:.06},cloth:{color:3356218,mottle:1,gran:.7,scale:2.6,pool:0,gaps:.3,bleed:1,soft:.05},fur:{color:15855076,mottle:.9,gran:.9,scale:4,pool:0,gaps:0,bleed:.8,soft:.07},vanPaint:{color:8224900,mottle:1.1,gran:.6,scale:.45,streak:[2.2,.6],drip:[.4,.9],pool:0,gaps:0,settle:.6,bleed:1.2},darkSiding:{color:3882303,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.6,hatch:{axis:[1,0,1],perUnit:4.2,alpha:.5,width:.8,wobble:.1}},rubber:{color:3092015,mottle:.7,gran:.7,scale:2,pool:0,gaps:.3},lawn:{color:10135672,mottle:1.2,gran:.9,scale:.25,pool:0,gaps:.2,bleed:1.4}};function $e(t,e={}){let o=bt[t];if(!o)throw new Error(`npr.surface: no surface called "${t}"`);let{color:n,...r}={...o,...e};return ce(n,r)}var uo=new s.Color;function Xe(t,e,o=.7){let n=new s.ShaderMaterial({uniforms:{...G,uColor:{value:Z(t)},uOpacity:{value:o},uWash:{value:1}},defines:{},transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2,vertexShader:"varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",fragmentShader:`
      #ifdef NPR_MRT
      layout(location = 1) out highp vec4 gInk;
      #endif
      ${le}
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
      }`});n.onBeforeRender=function(i,a,c,d,p){let x=p.userData.wash??1;this.uniforms.uWash.value!==x&&(this.uniforms.uWash.value=x,this.uniformsNeedUpdate=!0)},xe(n);let r=new s.Mesh(new s.PlaneGeometry(e*2,e*2),n);return r.renderOrder=5,r}var fo=`
${le}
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
`;var Rt=`
uniform sampler2D tColor;
uniform sampler2D tInk;
#ifdef NPR_DEPTH_EDGES
uniform sampler2D tDepth;
uniform vec2 uNearFar;
#endif
${le}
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
`,Le=class{constructor(e,o={}){if(this.renderer=e,this.mode=o.mode||"post",this.samples=o.samples??0,this.depthEdges=!!o.depthEdges,Te.direct=this.mode!=="post",this.mode==="post"&&!Te.mrt&&(Te.mrt=!0,ht()),this.noiseRT=pt(e,256),this.noise=this.noiseRT.texture,G.uNoise.value=this.noise,G.uDirect.value=Te.direct?1:0,this.look={deckle:new s.Vector4(14,14,14,14),deckleShape:new s.Vector4(26,80,5,1),deckleScale:!0,washAll:1,lightDir:new s.Vector3(-.25,.85,.46).normalize()},this.deckleK=1,this.rt=null,this.clearInk=new Float32Array([.5,.5,0,0]),this.paperClear=new s.Color,this.size=new s.Vector2(2,2),this.dpr=1,this.line=[o.lineWidth??1.15,o.wobble??1.5],this.mode==="post"){this.mat=new s.ShaderMaterial({uniforms:{...G,tColor:{value:null},tInk:{value:null},tDepth:{value:null},uNearFar:{value:new s.Vector2(.1,100)},uLine:{value:new s.Vector4(this.line[0],this.line[1],o.lifts??.7,o.crease??.72)},uPost:{value:new s.Vector4(o.pooling??.16,o.poolRadius??2.6,o.colorWobble??.6,1)}},defines:this.depthEdges?{NPR_DEPTH_EDGES:1}:{},vertexShader:Ue,fragmentShader:Rt,depthTest:!1,depthWrite:!1,blending:s.NoBlending}),this.mat.toneMapped=!1,this.fsScene=new s.Scene;let n=new s.Mesh(Oe(),this.mat);n.frustumCulled=!1,this.fsScene.add(n),this.fsCam=new s.Camera}}setSize(e,o,n,r){if(this.size.set(e,o),this.dpr=n,G.uRes.value.set(e,o),G.uDpr.value=n,r&&(this.deckleK=Math.min(1,Math.max(.4,r/820))),this.mode!=="post")return;if(r){let a=Math.min(1,Math.max(.72,r/820)),c=this.mat.uniforms.uLine.value;c.x=this.line[0]*a,c.y=this.line[1]*a}this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose());let i=this.depthEdges?new s.DepthTexture(e,o):null;this.rt=new s.WebGLRenderTarget(e,o,{count:2,samples:this.samples,depthBuffer:!0,depthTexture:i,type:s.UnsignedByteType,format:s.RGBAFormat,minFilter:s.LinearFilter,magFilter:s.LinearFilter,generateMipmaps:!1}),this.mat.uniforms.tColor.value=this.rt.textures[0],this.mat.uniforms.tInk.value=this.rt.textures[1],this.mat.uniforms.tDepth.value=i}setInk(e){this.mat&&(this.mat.uniforms.uPost.value.w=e)}setPooling(e){this.mat&&(this.mat.uniforms.uPost.value.x=e)}render(e,o,n){let r=this.renderer;G.uNoise.value=this.noise,G.uRes.value.copy(this.size),G.uDpr.value=this.dpr,G.uDirect.value=this.mode==="post"?0:1;let i=this.look,a=i.deckleScale?this.deckleK:1;if(G.uDeckle.value.copy(i.deckle),G.uDeckleShape.value.set(i.deckleShape.x*a,i.deckleShape.y*a,i.deckleShape.z,i.deckleShape.w),G.uWashAll.value=i.washAll,G.uLightDir.value.copy(i.lightDir),r.info.reset(),r.autoClear=!1,this.mode==="post"){let c=G.uPaper.value;this.paperClear.setRGB(c.x,c.y,c.z),r.setRenderTarget(this.rt),r.setClearColor(this.paperClear,1),r.clear(!0,!0,!1);let d=r.getContext();d.clearBufferfv(d.COLOR,1,this.clearInk),r.render(e,o),r.setRenderTarget(null),r.setClearColor(0,0),r.clear(!0,!0,!1),this.mat.uniforms.uNearFar.value.set(o.near,o.far),r.render(this.fsScene,this.fsCam)}else r.setRenderTarget(null),r.setClearColor(0,0),r.clear(!0,!0,!1),r.render(e,o);n&&n.children.length&&(r.clearDepth(),r.render(n,o))}restore(){this.noiseRT&&Be(this.renderer,this.noiseRT)}dispose(){this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose(),this.rt=null),this.noiseRT&&(this.noiseRT.dispose(),this.noiseRT=null),G.uNoise.value===this.noise&&(G.uNoise.value=null),this.mat&&(this.mat.dispose(),this.fsScene.children[0].geometry.dispose(),this.mat=null)}};import*as U from"three";import{RoundedBoxGeometry as qt}from"three/addons/RoundedBoxGeometry.js";import*as l from"three";var et=1600/687,Tt=.795,Mt=16776435,St=new l.TextureLoader;function kt(t,e,o){let n=St.load(t,e,void 0,o);return n.colorSpace=l.NoColorSpace,n.anisotropy=4,n.generateMipmaps=!0,n.minFilter=l.LinearMipmapLinearFilter,n}var Ht=`
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${le}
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
`;function Ze(t,e={}){let o=e.key===!1?null:e.key||[.5,.93],n=[0,1,2].map(a=>new l.Vector4(...e.solid&&e.solid[a]||[2,2,2,2])),r=new l.ShaderMaterial({uniforms:{...G,uArt:{value:t},uRect:{value:new l.Vector4(...e.rect||[0,0,1,1])},uKey:{value:new l.Vector4(o?o[0]:0,o?o[1]:1,o?1:0,e.glaze===!1?0:1)},uPale:{value:new l.Vector4(...e.pale||[2,2,2,2])},uPaleKey:{value:new l.Vector3(...e.paleKey||[.27,.4],e.pale?1:0)},uGate:{value:new l.Vector4(...e.clearAbove||[-1,.01],...e.solidBelow||[3,.01])},uSolid:{value:n},uFeather:{value:new l.Vector4(...e.feather||[0,0,0,0])},uFx:{value:new l.Vector4(e.opacity??1,e.fade??0,e.final?1:0,e.wobble??.04)},uArtPaper:{value:Z(e.paper??Mt)}},defines:{},vertexShader:"varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",fragmentShader:Ht,transparent:!0,premultipliedAlpha:!0,depthWrite:!1,depthTest:!e.final});r.toneMapped=!1,e.final||xe(r);let i=new l.Mesh(tt(),r);return i.userData.piece={rect:e.rect||[0,0,1,1],dist:e.dist??30,grow:e.grow??1,shift:e.shift||[0,0],feather:e.feather||[0,0,0,0]},i.renderOrder=e.order??-20,i.frustumCulled=!1,i}var Ke=null;function tt(){return Ke||(Ke=new l.PlaneGeometry(1,1))}function Pt(t,e,o={}){let n=o.aspect??et,r=2*Math.max(o.cover??1.08,(o.minHeight??.5)*n/t),i=r*t/n,a=o.focusU??.5,c=o.focusX??0;return{x0:c-a*r,yTop:e+(o.horizonV??Tt)*i,w:r,h:i,horizonNdc:e,focusX:c}}var zt=new l.Vector3;var Se=new l.Quaternion,ot=new l.Vector3;function Qe(t,e,o,n,r,i,a){let c=e.projectionMatrix.elements;t.position.set(a*(o+c[8])/c[0],a*(n+c[9])/c[5],-a).applyMatrix4(e.matrixWorld),e.matrixWorld.decompose(zt,Se,ot),t.quaternion.copy(Se),t.scale.set(2*r*a/c[0],2*i*a/c[5],1),t.updateMatrixWorld()}function Dt(t,e,o,n,r=.04,i=0){let a=t.userData.piece.rect,c=n*((a[2]-a[0])*et)/(a[3]-a[1]);return t.position.set(e,i+n/2-r,o),t.quaternion.identity(),t.scale.set(c,n,1),t.userData.stand=!0,t}function _t(t,e={}){let o=at(e.seed??7),n=e.y??0,r=[],i=[],a=[],c=[];for(let w of t){let h=w.n??3+Math.floor(o()*4);for(let k=0;k<h;k++){let v=(h>1?k/(h-1)-.5:0)*1.5+(o()-.5)*.5,u=w.s*(.55+o()*.75),m=w.x+(o()-.5)*w.s*.4,f=w.z+(o()-.5)*w.s*.3,E=3,g=r.length/3;for(let P=0;P<=E;P++){let R=P/E,H=m+Math.sin(v)*u*R*R*.9,T=n+u*R*(1-.3*R*Math.abs(v));r.push(H,T,f,H,T,f),i.push(-1,1),a.push(R,R)}for(let P=0;P<E;P++){let R=g+P*2;c.push(R,R+1,R+2,R+1,R+3,R+2)}}}let d=new l.BufferGeometry;d.setAttribute("position",new l.Float32BufferAttribute(r,3)),d.setAttribute("aSide",new l.Float32BufferAttribute(i,1)),d.setAttribute("aT",new l.Float32BufferAttribute(a,1)),d.setIndex(c);let p=new l.ShaderMaterial({uniforms:{...G,uColor:{value:Z(e.color??3883060)},uOpacity:{value:e.opacity??.6},uWidth:{value:e.width??1.5},uFade:rt},defines:{},transparent:!0,depthWrite:!1,side:l.DoubleSide,vertexShader:`
      attribute float aSide; attribute float aT;
      uniform vec2 uRes; uniform float uDpr; uniform float uWidth;
      varying float vT; varying float vZ;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float w = uWidth * uDpr * (1.0 - 0.8 * aT) * clamp(14.0 / -mv.z, 0.45, 1.2);
        gl_Position.x += aSide * w / uRes.x * gl_Position.w;
        vT = aT; vZ = -mv.z;
      }`,fragmentShader:`
      #ifdef NPR_MRT
      layout(location = 1) out highp vec4 gInk;
      #endif
      ${le}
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
      }`});xe(p);let x=new l.Mesh(d,p);return x.frustumCulled=!1,x.renderOrder=e.order??-6,x}var rt={value:new l.Vector2(16,36)};function At(t,e={}){let o=new l.ShaderMaterial({uniforms:{...G,uColor:{value:Z(e.color??5200453)},uOpacity:{value:e.opacity??.45}},defines:{},transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1,vertexShader:`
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
      }`,fragmentShader:`
      #ifdef NPR_MRT
      layout(location = 1) out highp vec4 gInk;
      #endif
      ${le}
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
      }`});xe(o);let n=new l.PlaneGeometry(2,2);n.rotateX(-Math.PI/2);let r=new l.InstancedMesh(n,o,t.length),i=new l.Matrix4,a=new l.Quaternion,c=new l.Vector3(0,1,0);return t.forEach((d,p)=>{a.setFromAxisAngle(c,d.rot??0),i.compose(new l.Vector3(d.x,(e.y??0)+.015,d.z),a,new l.Vector3(d.r*(d.sx??1),1,d.r)),r.setMatrixAt(p,i)}),r.instanceMatrix.needsUpdate=!0,r.frustumCulled=!1,r.renderOrder=e.order??-7,r}function It(t={}){let e=new l.PlaneGeometry(2.5,2.5,1,1);e.rotateX(-Math.PI/2);let o=ce(t.color??10132338,{ground:[1,1,t.soft??.08],ink:0,gran:.9,mottle:1,pool:0,gaps:.2,scale:t.scale??.07,streak:[1,2],settle:0,bleed:1.2,haze:.5,cast:1,opacity:t.opacity??.96,lowEdge:0,border:0,groundWobble:t.wobble??.36});o.polygonOffset=!0,o.polygonOffsetFactor=2,o.polygonOffsetUnits=2;let n=new l.Mesh(e,o);return n.scale.set(t.rx??16,1,t.rz??14),n.userData.nprSeed={x:0,y:0,z:0},n.receiveShadow=!0,n.renderOrder=t.order??-35,n.frustumCulled=!1,n}var Me=new l.Vector3,Y=new l.Vector3,Pe=new l.Vector3;function Ct(t,e,o,n={}){let r=e.projectionMatrix.elements,i=n.y??0;e.matrixWorld.decompose(Pe,Se,ot),Y.set(0,0,-1).applyQuaternion(Se),Y.y=0,Y.lengthSq()<1e-6?Y.set(0,0,-1):Y.normalize(),Me.set(r[8]/r[0],(o+r[9])/r[5],-1).applyQuaternion(Se);let a=n.maxReach??90,c=a;if(Me.y<-1e-5){let k=(i-Pe.y)/Me.y;c=Math.min(a,Math.max(2,(Me.x*Y.x+Me.z*Y.z)*k))}let d=-(n.behind??1.5),p=c*(n.spread??1),x=(p-d)/2/.86,w=Math.max(n.rxMin??24,x*1.6),h=(p+d)/2;return t.position.set(Pe.x+Y.x*h,i,Pe.z+Y.z*h),t.rotation.set(0,Math.atan2(-Y.x,-Y.z),0),t.scale.set(w,1,x),t.updateMatrixWorld(),c}var Nt=new l.Matrix4;function Ne(t,e=3){let o=0,n=0;for(let u of t)o+=u.geo.attributes.position.count,n+=u.geo.index?u.geo.index.count:u.geo.attributes.position.count;let r=new Float32Array(o*3),i=new Float32Array(o*3),a=new Float32Array(o*2),c=new Float32Array(o*3),d=new Float32Array(o),p=new(o>65535?Uint32Array:Uint16Array)(n),x=new l.Vector3,w=new l.Matrix3,h=0,k=0;t.forEach((u,m)=>{let f=u.geo,E=u.matrix||Nt;w.getNormalMatrix(E);let g=f.attributes.position,P=f.attributes.normal,R=f.attributes.uv,H=f.attributes.color,T=Z(u.color??16777215);for(let M=0;M<g.count;M++){x.fromBufferAttribute(g,M).applyMatrix4(E),r[(h+M)*3]=x.x,r[(h+M)*3+1]=x.y,r[(h+M)*3+2]=x.z,x.fromBufferAttribute(P,M).applyMatrix3(w).normalize(),i[(h+M)*3]=x.x,i[(h+M)*3+1]=x.y,i[(h+M)*3+2]=x.z,R&&(a[(h+M)*2]=R.getX(M),a[(h+M)*2+1]=R.getY(M));let L=H?H.getX(M):1;c[(h+M)*3]=Math.min(1,T.x*L),c[(h+M)*3+1]=Math.min(1,T.y*L),c[(h+M)*3+2]=Math.min(1,T.z*L),d[h+M]=u.id??m}if(f.index)for(let M=0;M<f.index.count;M++)p[k++]=f.index.getX(M)+h;else for(let M=0;M<g.count;M++)p[k++]=h+M;h+=g.count});let v=new l.BufferGeometry;return v.setAttribute("position",new l.BufferAttribute(r,3)),v.setAttribute("normal",new l.BufferAttribute(i,3)),v.setAttribute("uv",new l.BufferAttribute(a,2)),v.setAttribute("color",new l.BufferAttribute(c,3)),v.setAttribute("aId",new l.BufferAttribute(d,1)),v.setIndex(new l.BufferAttribute(p,1)),v.computeBoundingSphere(),v.computeBoundingBox(),v.userData.nprBorder=e,v}var Ye=(t=0,e=0,o=0,n=0,r=0,i=0,a=[1,1,1])=>new l.Matrix4().compose(new l.Vector3(t,e,o),new l.Quaternion().setFromEuler(new l.Euler(r,n,i,"YXZ")),new l.Vector3(...a));function at(t){let e=t>>>0;return()=>{e|=0,e=e+1831565813|0;let o=Math.imul(e^e>>>15,1|e);return o=o+Math.imul(o^o>>>7,61|o)^o,((o^o>>>14)>>>0)/4294967296}}function Gt(t,e,o,n){let r=[],i=[],a=[],c=[],d=[],p=[],x=[];for(let v=0;v<o;v++){let u=v/o*Math.PI*2+(n()-.5)*.3,m=v%2===0,f=t*(m?1:.52)*(.76+n()*.48),E=m?-e*(.45+n()*.55):-e*.05*n();p.push([Math.cos(u)*f,E,Math.sin(u)*f,u]);let g=t*.5*(.85+n()*.3);x.push([Math.cos(u)*g,e*(.42+n()*.1),Math.sin(u)*g,u])}let w=t/e,h=(v,u=w)=>{let m=Math.hypot(1,u);return[Math.cos(v)/m,u/m,Math.sin(v)/m]};for(let v=0;v<o;v++){let u=(v+1)%o,m=p[v],f=p[u],E=x[v],g=x[u],P=f[3]<m[3]?f[3]+Math.PI*2:f[3],R=r.length/3;r.push(0,e,0,E[0],E[1],E[2],g[0],g[1],g[2],m[0],m[1],m[2],f[0],f[1],f[2]),i.push(...h((m[3]+P)/2),...h(m[3]),...h(P),...h(m[3],w*.7),...h(P,w*.7)),a.push((v+.5)/o,1,v/o,.5,(v+1)/o,.5,v/o,0,(v+1)/o,0),c.push(.7,.7,.7,.9,.9,.9,.9,.9,.9,1.08,1.08,1.08,1.08,1.08,1.08),d.push(R,R+2,R+1,R+1,R+2,R+4,R+1,R+4,R+3)}let k=new l.BufferGeometry;return k.setAttribute("position",new l.Float32BufferAttribute(r,3)),k.setAttribute("normal",new l.Float32BufferAttribute(i,3)),k.setAttribute("uv",new l.Float32BufferAttribute(a,2)),k.setAttribute("color",new l.Float32BufferAttribute(c,3)),k.setIndex(d),k}var we=(t,e,o)=>t+(e-t)*o,ge=(t,e,o)=>Math.min(o,Math.max(e,t)),Wt=(t,e,o)=>{let n=Z(t),r=Z(e);return Math.round(we(n.x,r.x,o)*255)<<16|Math.round(we(n.y,r.y,o)*255)<<8|Math.round(we(n.z,r.z,o)*255)};function Ft(t=1,e={}){let o=at(t),n=e.tiers??11,r=e.sides??12,i=new l.CylinderGeometry(.004,.019,.95,7,1,!0);i.translate(0,.475,0);{let d=i.attributes.uv;for(let p=0;p<d.count;p++)d.setX(p,d.getX(p)*.4)}let a=[{geo:i,color:e.trunk??8221545,id:0}];for(let d=0;d<n;d++){let p=d/(n-1),x=we(.2,.9,Math.pow(p,.86)),w=we(.16,.085,p),h=we(.185,.028,Math.pow(p,.78))*(.74+o()*.5);a.push({geo:Gt(h,w,r,o),matrix:Ye((o()-.5)*.02,x,(o()-.5)*.02,o()*6.28,(o()-.5)*.2,(o()-.5)*.2),color:Wt(e.dark??5207149,e.light??8627866,p*.7+o()*.3),id:d+1})}let c=new l.ConeGeometry(.011,.11,5,1,!0);return a.push({geo:c,matrix:Ye(0,.955,0),color:e.light??8627866,id:n+1}),Ne(a)}function Vt(t,e={}){let o=Ft(e.seed??3,e),n=ce(16777215,{vertexColors:!0,partId:!0,side:l.DoubleSide,erode:e.erode??.34,gran:1,mottle:1.5,pool:1,gaps:.35,scale:1.4,streak:[1,.6],drip:[.5,.5],settle:.6,bleed:1.8,haze:1,ink:e.ink??.6,bands:[.24,.5],soft:.06,shadowWob:.3,hatchUv:[34,0,.26,.7],lowEdge:[1.3,.75,1],mist:e.mist!==!1}),r=new l.InstancedMesh(o,n,t.length),i=new l.Matrix4,a=new l.Quaternion,c=new l.Euler,d=new Float32Array(t.length*3);return t.forEach((p,x)=>{c.set((p.lean??0)*.5,p.rot??x*2.4,p.lean??0),a.setFromEuler(c);let w=p.h*(p.wide??1);i.compose(new l.Vector3(p.x,p.y??0,p.z),a,new l.Vector3(w,p.h,w)),r.setMatrixAt(x,i);let h=Z(p.tint??16777215);d[x*3]=h.x,d[x*3+1]=h.y,d[x*3+2]=h.z}),r.instanceColor=new l.InstancedBufferAttribute(d,3),r.instanceMatrix.needsUpdate=!0,r.castShadow=!0,r.receiveShadow=!0,r.frustumCulled=!1,r}var Lt=[{name:"sky",art:"wc-sky-rainier.jpg",depth:400,gain:.145,slip:.3,zoom:.25,full:!0,reachTop:!0,key:!1,feather:[.03,.035,.03,.3],wobble:.09,grow:1.25,order:-50},{name:"water",art:"wc-water-ferry.jpg",depth:38,gain:.14,slip:.22,zoom:.5,full:!0,rect:[0,.42,1,1],clearAbove:[.5,.03],solidBelow:[.808,.012],solid:[[.148,.775,.315,.86]],feather:[.02,0,.02,.06],grow:1.15,order:-40},{name:"near",art:"wc-fore-craftsman.jpg",depth:14,gain:.108,slip:.14,zoom:.5,full:!0,rect:[0,0,1,1],shift:[0,.1],grow:1.1,solid:[[.515,.662,.745,.8],[.74,.635,.872,.8],[.605,.54,.655,.6]],feather:[0,0,0,.1],order:-30,groundV:.905,mistV:[.835,.8]},{name:"front",art:"wc-fore-craftsman.jpg",follow:"near",overlay:!0,rect:[0,0,.24,1],key:[.4,.92],pale:[.085,.56,.26,.86],feather:[.07,0,.25,.08],order:10}],Ut={art:"wc-fore-craftsman.jpg",key:[.42,.74],glaze:!1,feather:[.12,.08,.12,.22],sprigs:{a:{rect:[.452,.735,.492,.875],pale:[.474,.72,.5,.808],paleKey:[.1,.2]},b:[.322,.825,.368,.935]},spots:[{sprig:"a",at:[160,.55],h:.62},{sprig:"b",at:[38,.3],h:.42},{sprig:"a",at:[-8,.6],h:.7},{sprig:"b",at:[188,1],h:.5},{sprig:"b",at:[118,.35],h:.36},{sprig:"a",at:[-22,3.9],h:.66}]},Ot=[[-1,-2.5,-2.6,6.4],[-1,-1.1,-5.6,4.6],[1,5,-8.6,7],[1,1,-10.4,5.4],[-1,-8.1,-5.5,6.6],[-1,-10.6,-11.5,7.4],[-1,-.6,-12.5,5.2],[1,-.8,-12.8,4.6],[1,7.1,-10.5,6.4],[1,10.1,-12.5,7.2],[1,12.1,-7.5,6.4],[-1,-14.1,-8,6.8],[-1,-13.5,3.5,6.2],[1,14.2,2.5,6.6]],Ie=(t,e)=>e>1e-6?e*Math.tanh(t/e):0,Je=2.94,Bt=.15,Ce={lift:.035,feather:.03,wobble:.07};function mo(t,e={}){let o=e.base??new URL("../assets/img/",import.meta.url).href,n={cover:1.16,minHeight:.5,horizonMax:.4,...e.frame||{}},r={rx:2.3,rz:2,x:0,z:0,...e.footprint||{}},i=e.ground&&e.ground.y||0,a={group:new l.Group,overlayGroup:new l.Group,layers:{},pieces:[],plants:[],ground:null,tufts:null,firs:null,frame:null,reach:0,isReady:!1};a.group.name="pnw-world",a.overlayGroup.name="pnw-world-front",t.scene.add(a.group),(t.overlay||t.scene).add(a.overlayGroup);let c=new Map,d=0,p=!1,x;a.ready=new Promise(b=>{x=b});let w=t.canvas,h=e.wait!==!1&&w&&w.classList;h&&(w.classList.remove("wc-ready"),w.classList.add("wc-wait"));let k=()=>{if(a.isReady)return;a.isReady=!0,he=!0,t.invalidate();let b=()=>{h&&(w.classList.remove("wc-wait"),w.classList.add("wc-ready")),x(a)};if(typeof t.renderNow=="function"&&!t.running)try{t.renderNow(0)}catch{}requestAnimationFrame(()=>requestAnimationFrame(b)),setTimeout(b,400)},v=b=>{if(c.has(b))return c.get(b);d++;let S=()=>{d--,he=!0,t.invalidate(),d===0&&p&&k()},y=kt(o+b,S,()=>{y.userData.failed=!0;for(let z of a.pieces)z.material.uniforms.uArt.value===y&&(z.visible=!1);for(let z of a.plants)z.material.uniforms.uArt.value===y&&(z.visible=!1);S()});return c.set(b,y),y},u=(e.layers||Lt).map(b=>({...b}));for(let b of u){let{name:S,art:y,depth:z,gain:_,slip:K,zoom:te,full:W,reachTop:A,follow:Q,overlay:O,groundV:ie,mistV:Ee,...se}=b,re=Ze(v(y),{...se,final:!!O});re.name="layer-"+S,re.userData.spec=b,(O?a.overlayGroup:a.group).add(re),a.layers[S]=re,a.pieces.push(re)}e.ground!==!1&&(a.ground=It({...e.ground||{}}),a.group.add(a.ground));let m=!(t.renderer&&t.renderer.shadowMap.enabled),f=e.plants===!1?null:{...Ut,...e.plants||{}},E=f?v(f.art):null,g=b=>{b&&(a.group.remove(b),b.geometry&&b.geometry!==tt()&&b.geometry.dispose(),b.material&&b.material.dispose())};function P(){g(a.damp),g(a.firs),g(a.tufts),g(a.shade);for(let y of a.plants)g(y);if(a.damp=a.firs=a.tufts=a.shade=null,a.plants=[],e.damp??m){let y=Xe(5200453,Math.max(r.rx,r.rz)*1.9,.62);y.rotation.x=-Math.PI/2,y.scale.x=Math.max(1,r.rx/r.rz)*1.1,y.position.set(r.x+.3,i+.012,r.z-.2),y.renderOrder=-7,a.group.add(y),a.damp=y}let b=ge(Math.max(r.rx,r.rz)/2.1,.6,1),S=e.firs===!1?[]:Array.isArray(e.firs)?e.firs:Ot.map(([y,z,_,K],te)=>({x:r.x+y*r.rx+z,z:r.z+_-(_<-3?Math.max(0,r.rz-2):0),h:K*b,rot:te*2.4,wide:.9+te*37%10*.024,lean:(te*53%7-3)*.008}));if(S.length){a.firs=Vt(S,{seed:4,...e.firOpts||{}}),a.firs.castShadow=!1,a.group.add(a.firs);let y=t.look?t.look.lightDir:G.uLightDir.value,z=Math.hypot(y.x,y.z)||1;a.shade=At(S.map(_=>({x:_.x-y.x/z*_.h*.1,z:_.z-y.z/z*_.h*.1,r:_.h*.3,sx:1.25,rot:Math.atan2(y.x,y.z)+Math.PI/2})),{y:i,opacity:.42}),a.group.add(a.shade)}if(e.tufts!==!1){let y={count:150,radius:15,ring:46,seed:11,...e.tufts||{}},z=y.seed,_=()=>(z=z*16807%2147483647,z/2147483647),K=[];for(let W=0;W<y.ring;W++){let A=_()*Math.PI*2,Q=1.08+_()*.72;K.push({x:r.x+Math.cos(A)*r.rx*Q,z:r.z+Math.sin(A)*r.rz*Q,s:.16+_()*.2})}for(let W=0;W<y.count;W++){let A=_()*Math.PI*2,Q=Math.sqrt(_())*(y.radius+Math.max(r.rx,r.rz)-2.3);K.push({x:r.x+Math.cos(A)*Q*1.15,z:r.z+Math.sin(A)*Q-2,s:.14+_()*.24})}for(let W of S)for(let A=0;A<4;A++)K.push({x:W.x+(_()-.5)*1.2,z:W.z+.15+_()*.5,s:.2+_()*.25});let te=W=>((W.x-r.x)/(r.rx+.05))**2+((W.z-r.z)/(r.rz+.05))**2>1;a.tufts=_t(K.filter(te),{y:i,...e.tuftOpts||{}}),a.group.add(a.tufts)}if(f)for(let y of f.spots){let z=y.at[0]*Math.PI/180,_=1+y.at[1]/Math.max(r.rx,r.rz),K=y.x??r.x+Math.cos(z)*r.rx*_,te=y.z??r.z+Math.sin(z)*r.rz*_,W=f.sprigs[y.sprig],A=Array.isArray(W)?{rect:W}:W,Q=Ze(E,{...A,key:f.key,glaze:f.glaze,feather:f.feather,order:-5});Dt(Q,K,te,y.h,.04,i),Q.visible=R&&!E.userData.failed,a.group.add(Q),a.plants.push(Q)}}let R=!0;P(),a.setFootprint=(b={})=>(Object.assign(r,b),H.pivot.set(r.x,i,r.z),P(),t.shadowsDirty&&t.shadowsDirty(),a.invalidate(),a),a.footprint=r;let H={set:!1,pivot:new l.Vector3(r.x,i,r.z),fwd:new l.Vector3(0,0,-1),layer:new Map},T=new l.Vector3,M=new l.Vector3,L=new l.Quaternion,ye=new l.Vector3,pe=new l.Vector3,N=new l.Vector3,J=new Float64Array(32),he=!0,ft=b=>T.copy(H.pivot).addScaledVector(H.fwd,b.depth??30);function Ge(b,S,y){N.copy(ft(S)).applyMatrix4(b.matrixWorldInverse);let z=Math.max(.5,N.length());return y.x=N.x/z,y.z=z,y}let ke={x:0,z:1};a.fit=(b,S={})=>{let y=b||t.camera;y.updateMatrixWorld(),y.matrixWorldInverse.copy(y.matrixWorld).invert(),S.pivot&&H.pivot.copy(S.pivot),y.matrixWorld.decompose(M,L,ye),H.fwd.set(0,0,-1).applyQuaternion(L),H.fwd.y=0,H.fwd.lengthSq()<1e-6?H.fwd.set(0,0,-1):H.fwd.normalize();for(let z of u){if(z.follow)continue;let _=Ge(y,z,{x:0,z:1});H.layer.set(z.name,_)}return H.set=!0,he=!0,t.invalidate(),a};let ee={mist:new l.Vector3(9,10,1),tuft:new l.Vector2(16,36),haze:new l.Vector2(15,60)},We=()=>{G.uMist.value.copy(ee.mist),rt.value.copy(ee.tuft),G.uHaze.value.copy(ee.haze)},ze=new Map;a.update=b=>{let S=b||t.camera;S.updateMatrixWorld();let y=S.matrixWorld.elements,z=S.projectionMatrix.elements,_=!he;for(let I=0;I<16;I++)(J[I]!==y[I]||J[16+I]!==z[I])&&(_=!1),J[I]=y[I],J[16+I]=z[I];if(_)return We(),!1;he=!1,H.set||a.fit(S),S.matrixWorldInverse.copy(S.matrixWorld).invert(),S.matrixWorld.decompose(M,L,ye);let K=z[5]/z[0];pe.set(0,0,-1).applyQuaternion(L);let te=Math.asin(ge(-pe.y,-1,1)),W=-z[9]+z[5]*Math.tan(ge(te,-1.2,1.2)),A=W<=0?W:Ie(W,n.horizonMax),Q=typeof n.focusU=="function"?n.focusU(K):n.focusU??(K<.8?.64:.5),O=Pt(K,A,{...n,focusU:Q});a.frame=O;let ie=.03,Ee=null,se=null;for(let I of a.pieces){let C=I.userData.spec;if(C.follow)continue;let{rect:B,grow:be,shift:ue,feather:q}=I.userData.piece,me=H.layer.get(C.name)||{x:0,z:1};Ge(S,C,ke);let ae=ge(1+(C.zoom??.5)*(me.z/ke.z-1),.8,1.7),F=(B[2]-B[0])*.5*O.w*be*ae,V=(B[3]-B[1])*.5*O.h*be*ae,j=O.focusX+(O.x0+((B[0]+B[2])*.5+ue[0])*O.w-O.focusX)*ae,$=A+(O.yTop-((B[1]+B[3])*.5+ue[1])*O.h-A)*ae,fe=0;if(C.full){let oe=j-F+q[0]*2*F,ne=j+F-q[2]*2*F,de=2+2*ie;if(ne-oe<de){let Re=de/(ne-oe)*1.01;ae*=Re,F*=Re,V*=Re,j=O.focusX+(j-O.focusX)*Re,$=A+($-A)*Re,oe=j-F+q[0]*2*F,ne=j+F-q[2]*2*F}let ve=Math.max(0,Math.min(-1-ie-oe,ne-1-ie,C.slip??.2));fe=Ie((C.gain??.1)*Je*(ke.x-me.x),ve),j+=fe,j=ge(j,1+ie-(F-q[2]*2*F),-1-ie+(F-q[0]*2*F))}else fe=Ie((C.gain??.1)*Je*(ke.x-me.x),C.slip??.2),j+=fe;if(C.reachTop){let oe=$+V-q[1]*2*V;if(oe<1+ie&&oe>A+.05){let ne=Math.min(1.6,(1+ie-A)/(oe-A)),de=A+($-V-A)*ne,ve=A+($+V-A)*ne;$=(de+ve)/2,V=(ve-de)/2}}ze.set(C.name,{slip:fe,zoom:ae,cx:j,cy:$,hw:F,hh:V});let _e=S.far*(.9-.02*a.pieces.indexOf(I));Qe(I,S,j,$,F,V,C.overlay?Math.min(10,S.far*.5):_e),C.groundV!==void 0&&(Ee=$+V-C.groundV*2*V),C.mistV&&(se=[$+V-C.mistV[0]*2*V,$+V-C.mistV[1]*2*V])}for(let I of a.pieces){let C=I.userData.spec;if(!C.follow)continue;let B=ze.get(C.follow),be=a.layers[C.follow];if(!B||!be)continue;let ue=be.userData.piece,{rect:q,grow:me,shift:ae}=I.userData.piece,F=ue.rect[0],V=ue.rect[2],j=ue.rect[1],$=ue.rect[3],fe=(q[0]+q[2])*.5+ae[0],_e=(q[1]+q[3])*.5+ae[1],oe=B.cx+(fe-(F+V)*.5)/(V-F)*2*B.hw,ne=B.cy-(_e-(j+$)*.5)/($-j)*2*B.hh,de=(q[2]-q[0])/(V-F)*B.hw*me,ve=(q[3]-q[1])/($-j)*B.hh*me;Qe(I,S,oe,ne,de,ve,C.overlay?Math.min(10,S.far*.5):S.far*.8)}Ee===null&&(Ee=Math.min(A-.08,O.yTop-1.03*O.h));let re=Math.min(Ee,W-.02);a.ground&&(a.reach=Ct(a.ground,S,re,{y:i,spread:1.35}),a.ground.material.uniforms.uGroundCut.value.set(re+Ce.lift,Ce.feather,Ce.wobble)),se?ee.mist.set(se[0]-Bt*Math.max(0,se[0]-re),Math.max(se[1],se[0]+.02),1):ee.mist.set(A-.1,A,1);let Fe=Math.hypot(M.x-H.pivot.x,M.z-H.pivot.z);ee.tuft.set(Fe+5,Fe+26);let Ve=M.distanceTo(H.pivot);ee.haze.set(Ve+4,Ve+50),We();for(let I of a.plants){I.rotation.set(0,Math.atan2(M.x-I.position.x,M.z-I.position.z),0),I.updateMatrixWorld(),N.set(I.position.x,i,I.position.z).project(S);let C=ge((N.y-ee.mist.x)/Math.max(1e-4,ee.mist.y-ee.mist.x),0,1);I.material.uniforms.uFx.value.x=1-C*C*(3-2*C)}return!0},a.invalidate=()=>{he=!0,t.invalidate()},a.setPaintings=b=>{R=!!b;for(let S of a.pieces)S.visible=b&&!S.material.uniforms.uArt.value.userData.failed;for(let S of a.plants)S.visible=b&&!S.material.uniforms.uArt.value.userData.failed;a.invalidate()},a.state=ze;let De=null;return typeof t.beforeDraw=="function"?De=t.beforeDraw(b=>{a.update(b),p||(p=!0,d===0&&setTimeout(k,0))}):p=!0,a.dispose=()=>{if(!a.disposed){a.disposed=!0,typeof De=="function"&&De(),g(a.damp),g(a.firs),g(a.tufts),g(a.shade);for(let b of a.plants)g(b);for(let b of a.pieces)b.material.dispose();a.ground&&(a.ground.geometry.dispose(),a.ground.material.dispose());for(let b of c.values())b.dispose();t.scene.remove(a.group),(t.overlay||t.scene).remove(a.overlayGroup)}},typeof t.onDispose=="function"&&t.onDispose(a.dispose),d===0&&p&&k(),t.invalidate(),a}var jt=Math.PI,yo=jt/2,$t=(...t)=>new U.Vector3(...t),Eo=(t,e)=>{let o=new U.Group;return o.name=e,t.add(o),o};function Xt(t,e,o,n,r=!1){let i=new U.Mesh(o,n);return i.castShadow=r,i.receiveShadow=!0,i.name=e,t.add(i),i}var nt=(t,e,o,n,r,i=0,a=0,c=0,d)=>({geo:t,color:r,id:d,matrix:new U.Matrix4().makeRotationFromEuler(new U.Euler(i,a,c,"YXZ")).setPosition(e,o,n)});function Zt(t,e,o,n,r,i,a=16777215,c=0){return nt(c?new qt(n,r,i,1,c):new U.BoxGeometry(n,r,i),t,e,o,a)}var bo=(t,e,o,n,r,i,a=0,c=0,d=24)=>nt(new U.CylinderGeometry(n,n,r,d),t,e,o,i,a,0,c);function Kt(t,e,o,n=ce(16777215,{vertexColors:!0,partId:!0}),r=!1,i=3){let a=Ne(o,i);for(let c of o)c.geo.dispose();return Xt(t,e,a,n,r)}function Ro(t,{cx:e,cz:o,width:n,depth:r,thickness:i=.2,markWidth:a}){let c=o+r/2;return{base:Kt(t,"Limestone plinth",[Zt(e,-i/2-.022,o,n,i,r,16777215,.014)],$e("stone",{color:14998214,ink:.72,lowEdge:1})),...Qt(t,e,-i/2-.022,c,a)}}function Qt(t,e,o,n,r){let i=document.createElement("canvas").getContext("2d");i.canvas.width=1536,i.canvas.height=160,i.font="600 118px Inter",i.textAlign="center",i.fillStyle="#2C2B2E";let a="DuetRight · West Seattle",c=i.measureText("D");i.fillText(a,768,121,1490);let d=r*160/1536,p=je(new U.CanvasTexture(i.canvas),r,d,{gran:0,mottle:0,cast:0});p.name="Maker",p.position.set(e,o,n+.002),t.add(p);let x=p.position.x-Math.min(i.measureText(a).width,1490)*r/3072;return{mark:p,measure(w){let h=p.position.y+(c.actualBoundingBoxAscent-41)*d/160,k=p.position.y-(41+c.actualBoundingBoxDescent)*d/160;p.updateWorldMatrix(!0,!1);let v=(P,R)=>w.toScreen($t(P-p.position.x,R-p.position.y,0).applyMatrix4(p.matrixWorld)),u=v(x,h),m=v(x,k),f=Math.hypot(u.x-m.x,u.y-m.y),E=d*118/160,g=v(x,k).y-v(x,k+E).y;return p.visible=f>=7&&g>=9.6,{cap:f,emPx:g,visible:p.visible,corners:[u,m,v(2*e-x,h),v(2*e-x,k)]}}}}function To(t){let e=new Set;t.traverse(o=>{if(o.isInstancedMesh&&e.add(o),o.geometry&&e.add(o.geometry),o.material){e.add(o.material);let n=o.material.uniforms?.uMap?.value;n&&e.add(n)}});for(let o of e)o.dispose();return t.removeFromParent(),e.size}import*as X from"three";var it=.02,So={back:(t=0)=>({out:[0,-1],has:e=>e.z<=t+.004}),left:(t=0)=>({out:[-1,0],has:e=>e.x<=t+.004}),right:t=>({out:[1,0],has:e=>e.x>=t-.004})};function st(t){if(!t?.uniforms?.uWash||t.userData.thin)return;t.userData.thin=!0,t.defines={...t.defines,NPR_MIST:1},t.uniforms.uMist={value:new X.Vector3(-10,-9,0)},t.needsUpdate=!0;let e=t.onBeforeRender;t.onBeforeRender=function(...o){e?.apply(this,o);let n=this.uniforms.uMist.value,r=o[4].userData.away||0;n.z!==r&&(n.z=r,this.uniformsNeedUpdate=!0)}}var Yt=(t,e)=>{let o="";for(let n=t;n&&n!==e;n=n.parent)n.name&&(o=n.name+"/"+o);return o};function Jt(t,e,o){let n=t.geometry,r=n.attributes.position,i=n.index,a=i?i.count:r.count,c=u=>i?i.getX(u):u,d=[...e.map(()=>[]),[]],p=new X.Vector3,x=new X.Vector3,w=n.attributes.aId,h=new Map;for(let u=0;u<a;u+=3){let m=w?w.getX(c(u)):u,f=h.get(m);f||h.set(m,f={sum:new X.Vector3,n:0,tri:[],box:new X.Box3}),p.set(0,0,0);for(let E=0;E<3;E++)p.add(x.fromBufferAttribute(r,c(u+E)));p.multiplyScalar(1/3),f.sum.add(p),f.n++,f.tri.push(u),f.box.expandByPoint(p)}let k=(u,m)=>{o.worldToLocal(u.applyMatrix4(t.matrixWorld));let f=e.findIndex(g=>g.has(u)),E=d[f<0?e.length:f];for(let g of m)E.push(c(g),c(g+1),c(g+2))};for(let u of h.values())if(u.box.max.x-u.box.min.x>.25&&u.box.max.z-u.box.min.z>.25)for(let m of u.tri){p.set(0,0,0);for(let f=0;f<3;f++)p.add(x.fromBufferAttribute(r,c(m+f)));k(p.multiplyScalar(1/3),[m])}else k(p.copy(u.sum).multiplyScalar(1/u.n),u.tri);let v=d.map((u,m)=>u.length?m:-1).filter(u=>u>=0);return v.length===1?[[t,v[0]]]:v.map((u,m)=>{let f=new X.BufferGeometry;for(let[P,R]of Object.entries(n.attributes))f.setAttribute(P,R);f.setIndex(d[u]),f.userData={...n.userData},f.boundingBox=null;let E=new X.Box3;for(let P of d[u])E.expandByPoint(x.fromBufferAttribute(r,P));if(f.boundingBox=E,f.boundingSphere=E.getBoundingSphere(new X.Sphere),f.computeBoundingBox=()=>{f.boundingBox=E},!m)return t.geometry=f,[t,u];let g=new X.Mesh(f,t.material);return g.name=t.name,g.castShadow=t.castShadow,g.receiveShadow=t.receiveShadow,g.renderOrder=t.renderOrder,g.visible=t.visible,t.userData.inside&&(g.userData.inside=!0),g.position.copy(t.position),g.quaternion.copy(t.quaternion),g.scale.copy(t.scale),t.parent.add(g),Object.defineProperty(g.userData,"preset",{get:()=>t.userData.preset,set:P=>{t.userData.preset=P}}),[g,u]})}function ko({stage:t,model:e},{sides:o,hide:n,open:r,low:i,own:a={},from:c=0,keep:d}){let p=Object.keys(o),x=p.map(f=>o[f]),w=p.map(f=>({name:f,gone:[],shown:[],low:[],behind:!1,k:0,from:0,start:0}));e.updateMatrixWorld(!0);let h=[];e.traverse(f=>{f.isMesh&&h.push(f)});for(let f of h){let E=Yt(f,e),g=p.findIndex(R=>a[R]?.test(E)),P=r?.test(E)?"shown":i?.test(E)?"low":n.test(E)||g>=0?"gone":0;if(P)for(let[R,H]of g>=0?[[f,g]]:Jt(f,x,e))H<x.length&&w[H][P].push(R)}for(let f of w)for(let E of[...f.gone,...f.shown])st(E.material);let k=t.path==="direct",v=new X.Vector3,u=matchMedia("(prefers-reduced-motion: reduce)"),m=[];return{state:w,before(){for(let[f,E]of m)f.visible=E;m=[]},get behind(){return w.some(f=>f.behind)},after(f,E){if(E){let H=E.yaw*Math.PI/180,T=E.pitch*Math.PI/180;v.set(Math.sin(H)*Math.cos(T),Math.sin(T),Math.cos(H)*Math.cos(T))}else v.set(0,0,1).applyQuaternion(t.camera.quaternion);let g=E&&((E.yaw+180)%360+360)%360-180,P=E&&d&&g>=d[0]&&g<=d[1],R=!1;for(let[H,T]of w.entries()){let[M,L]=x[H].out,ye=v.x*M+v.z*L,pe=P?!1:T.behind?ye>c-it:ye>c+it;if(pe!==T.behind&&(T.behind=pe,T.from=T.k,T.start=u.matches||!T.seen?0:f,T.start||(T.k=+pe),t.shadowsDirty()),T.seen=!0,T.start){let N=Math.min(1,(f-T.start)/320),J=N*N*(3-2*N);T.k=T.from+(+T.behind-T.from)*J,N===1&&(T.start=0),R=!0,T.low.length&&t.shadowsDirty()}for(let N of T.low)N.scale.y=1-.9*T.k;for(let N of T.gone){st(N.material);let J=T.k;N.userData.away=J,(J>=1&&(k||!N.castShadow)||k&&J>.5)&&(m.push([N,N.visible]),N.visible=!1)}for(let N of T.shown)N.userData.away=0,T.k>0&&!N.visible&&(m.push([N,!1]),N.visible=!0,N.userData.away=1-T.k)}return R}}}function Ho(t,e,{sweep:o=260,rate:n=44}={}){let r=()=>matchMedia("(prefers-reduced-motion: reduce)").matches,i=(u,m,f)=>Math.max(m,Math.min(f,u)),a=!1,c=0,d=0,p,x=0,w=0,h,k=()=>{d=0;let u=p;p=null,u?.()},v=()=>{c=0,h=null,d&&k()};t.onFrame(u=>{if(d){let m=Math.min(d,u*n*Math.min(1,.25+d/40,.25+(360-d)/40));d-=m,e(m),d<.001&&k()}else if(h){let m=Math.min(1,(performance.now()-h.start)/h.ms),f=m*m*(3-2*m);e(...h.by.map(E=>E*(f-h.k))),h.k=f,m===1&&(h=null)}else if(c&&!a)e(c*u),c*=Math.exp(-4.2*u),Math.abs(c)<2&&(c=0);else return!1;return t.dirty=!0,!0});for(let u of["pointerdown","keydown"])t.canvas.addEventListener(u,v);return{halt:v,get rolling(){return!!(d||c||h)},get around(){return!!d},hold(u){a&&!u&&!r()&&performance.now()-x<60&&(c=i(w,-260,260)),a=u,w=0},pull(u){if(!a)return u;u*=i(o/t.width,o/765,o/325)/.18;let m=performance.now(),f=Math.max(8,m-x);return w=w*.6+u/f*400,x=m,u},glide(...u){v(),r()?e(...u):h={by:u,k:0,start:performance.now(),ms:500+Math.min(900,Math.abs(u[0])*7)},t.invalidate()},spin(u){return d?(v(),!1):(c=0,p=u,r()?(e(90),k(),t.invalidate(),!1):(d=360,t.invalidate(),!0))}}}import*as D from"three";import{RoomEnvironment as eo}from"three/addons/RoomEnvironment.js";import{RoundedBoxGeometry as to}from"three/addons/RoundedBoxGeometry.js";var lt=t=>window.matchMedia(t).matches,oo=new URLSearchParams(location.search);function ro(){let t=oo.get("q");if(t==="low"||t==="mid"||t==="high")return t;let e=lt("(max-width: 760px)"),o=lt("(pointer: coarse)"),n=navigator.hardwareConcurrency||4,r=navigator.deviceMemory||8;return n<=2||r<=2?"low":e||o||n<=4||r<=4?"mid":"high"}function ao(){document.documentElement.classList.add("no-webgl")}var no=.6,io=3840*2160;var ct=class{constructor(e,o={}){this.canvas=e,this.tier=o.tier||ro();let n=o.dprCaps||{high:2,mid:1.5,low:1};this.dprMax=n[this.tier]??1,this.dpr=Math.min(window.devicePixelRatio||1,this.dprMax);let r=new D.WebGLRenderer({canvas:e,antialias:o.antialias??this.tier!=="low",alpha:!0,powerPreference:"high-performance"});r.setPixelRatio(this.dpr),r.setClearColor(0,0),r.outputColorSpace=D.SRGBColorSpace,r.toneMapping=o.toneMapping??D.NeutralToneMapping,r.toneMappingExposure=o.exposure??1,r.shadowMap.enabled=o.shadows!==!1&&this.tier!=="low",r.shadowMap.type=D.PCFSoftShadowMap,o.shadowAutoUpdate===!1&&(r.shadowMap.autoUpdate=!1,r.shadowMap.needsUpdate=!0),o.infoAutoReset===!1&&(r.info.autoReset=!1),this.renderer=r,this.scene=new D.Scene,this.camera=new D.PerspectiveCamera(o.fov||35,1,o.near||.05,o.far||200),o.env!==!1&&(this._makeEnv(),this.scene.environmentIntensity=o.envIntensity??.55),this.updaters=[],this.visible=!0,this.pageVisible=!document.hidden,this.dirty=!0,this.running=!1,this.time=0,this.slowFrames=0,this.io=new IntersectionObserver(i=>{for(let a of i)this.visible=a.isIntersecting;this.visible&&this.invalidate()},{rootMargin:"120px"}),this.io.observe(e),this._onVisibility=()=>{this.pageVisible=!document.hidden,this.pageVisible&&this.invalidate()},document.addEventListener("visibilitychange",this._onVisibility),this.ro=new ResizeObserver(()=>this.resize()),this.ro.observe(e),this._tick=this._tick.bind(this),this.contextLost=!1,this._onLost=i=>this._lost(i),this._onRestored=()=>this._back(),e.addEventListener("webglcontextlost",this._onLost,!1),e.addEventListener("webglcontextrestored",this._onRestored,!1),this.resize()}_makeEnv(){let e=new D.PMREMGenerator(this.renderer);this._envRT=e.fromScene(new eo,.04),this.scene.environment=this._envRT.texture,e.dispose()}_lost(e){if(this.disposed||(e&&e.preventDefault&&e.preventDefault(),this.contextLost))return;this.contextLost=!0,this.running=!1;let o=this.canvas.closest(".stage"),n=this.canvas.closest(".stage-section"),r=window.DR,i=!!(o&&r&&r.useStills&&document.body&&document.body.classList.contains("v2")&&this.canvas.classList.contains("stage-canvas"));if(i||console.warn("[kit] WebGL context lost: the 3D stopped, showing the still picture instead"),this._lostUI=null,o&&r&&r.useStills){let a=i?this.degraded>=2:o.classList.contains("use-stills");r.useStills(o);let c=o.querySelector(".stage-still");c&&c.hidden&&c.getAttribute("src")&&(c.hidden=!1),this._lostUI={st:o,had:a}}else if(n){let a=n.classList.contains("ctx-lost");n.classList.add("ctx-lost"),this._lostUI={sec:n,had:a}}else ao(),this._lostUI={doc:!0}}_back(){if(this.disposed||!this.contextLost)return;try{this._envRT&&this._makeEnv(),this._restored()}catch(n){console.warn("[kit] the WebGL context came back but the scene could not be rebuilt; the still stays",n);return}this.contextLost=!1;let e=this._lostUI||{};this._lostUI=null;let o=document.documentElement;if(e.st&&!e.had){e.st.classList.remove("use-stills");let n=e.st.querySelector(".stage-still");n&&!o.classList.contains("no-webgl")&&(n.hidden=!0),document.querySelector(".stage.use-stills")||o.classList.remove("dr-stills")}e.sec&&!e.had&&e.sec.classList.remove("ctx-lost"),e.doc&&o.classList.remove("no-webgl"),this.resize()}_restored(){}resize(){let e=Math.max(1,this.canvas.clientWidth),o=Math.max(1,this.canvas.clientHeight);if(!this.dprFixed){let n=Math.max(1,Math.sqrt(io/(e*o))),r=Math.min(this.dprWant??this.dpr,n);this.dprWant===void 0&&(this.dprWant=this.dpr),Math.abs(r-this.dpr)>.01&&(this.dpr=r,this.renderer.setPixelRatio(r))}this.renderer.setSize(e,o,!1),this.width=e,this.height=o,this._sized(e,o),this.camera.aspect=e/o,this.camera.updateProjectionMatrix(),this.onResize&&this.onResize(e,o),this.invalidate()}_sized(){}draw(){this.renderer.render(this.scene,this.camera)}onFrame(e){return this.updaters.push(e),()=>{let o=this.updaters.indexOf(e);o>=0&&this.updaters.splice(o,1)}}dispose(){this.disposed||(this.disposed=!0,this.canvas.removeEventListener("webglcontextlost",this._onLost,!1),this.canvas.removeEventListener("webglcontextrestored",this._onRestored,!1),this.io.disconnect(),this.ro.disconnect(),document.removeEventListener("visibilitychange",this._onVisibility),this.updaters.length=0,this.onResize=null,this.renderer.dispose())}invalidate(){this.dirty=!0,!this.running&&this.visible&&this.pageVisible&&!this.disposed&&!this.contextLost&&(this.running=!0,this.last=performance.now(),requestAnimationFrame(this._tick))}_tick(e){if(!this.visible||!this.pageVisible||this.disposed||this.contextLost){this.running=!1;return}let o=Math.min(.05,Math.max(1e-4,(e-this.last)/1e3)),n=o*no;this.last=e,this.time+=n;let r=!1;for(let i of this.updaters)i(n,this.time)&&(r=!0);if(this.disposed){this.running=!1;return}(r||this.dirty)&&(this.draw(),this.dirty=!1,this._adapt(o,r)),r?requestAnimationFrame(this._tick):this.running=!1}renderNow(e=90){if(!(this.contextLost||this.disposed)){for(let o=0;o<e;o++){this.time+=1/60;for(let n of this.updaters)n(1/60,this.time)}this.draw(),this.dirty=!1}}_adapt(e,o){o&&(e>1/38?this.slowFrames++:this.slowFrames=Math.max(0,this.slowFrames-1),this.slowFrames>45&&this.dpr>1&&(this.dpr=Math.max(1,this.dpr-.25),this.dprWant=this.dpr,this.renderer.setPixelRatio(this.dpr),this.renderer.setSize(this.width,this.height,!1),this._sized(this.width,this.height),this.slowFrames=0))}},ut=new Map;function _o(t,e,o,n=.015,r=3){let i=Math.max(5e-4,Math.min(n,Math.min(t,e,o)/2-5e-4)),a=[t,e,o,i,r].map(d=>+(+d).toFixed(4)).join(","),c=ut.get(a);return c||(c=new to(t,e,o,r,i),ut.set(a,c)),c}var Ao=new D.TextureLoader;export{D as a,ct as b,_o as c,G as d,so as e,lo as f,ce as g,Et as h,co as i,bt as j,$e as k,Xe as l,Le as m,Ne as n,Ye as o,mo as p,yo as q,$t as r,Eo as s,Xt as t,nt as u,Zt as v,bo as w,Kt as x,Ro as y,To as z,So as A,ko as B,Ho as C};
