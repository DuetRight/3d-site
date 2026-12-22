import*as a from"three";var A=o=>new a.Vector3((o>>16&255)/255,(o>>8&255)/255,(o&255)/255),S={uNoise:{value:null},uRes:{value:new a.Vector2(2,2)},uDpr:{value:1},uDirect:{value:0},uPaper:{value:A(16776698)},uInk:{value:A(2894638)},uInkAlpha:{value:.7},uLightDir:{value:new a.Vector3(-.25,.85,.46).normalize()},uGlaze1:{value:new a.Vector3(.905,.915,.91)},uGlaze2:{value:new a.Vector3(.87,.89,.9)},uGlazeS:{value:new a.Vector3(.76,.8,.82)},uSkyTint:{value:new a.Vector3(.965,.99,1)},uGroundTint:{value:new a.Vector3(1,.985,.94)},uHazeColor:{value:A(15133927)},uHaze:{value:new a.Vector2(15,60)},uGrain:{value:.012},uDeckle:{value:new a.Vector4(14,14,14,14)},uDeckleShape:{value:new a.Vector4(26,80,5,1)},uWashAll:{value:1},uWashSweep:{value:.6},uSunInv:{value:1/18},uMist:{value:new a.Vector3(9,10,1)}},G=`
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
`,B=`
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;function q(){let o=new a.BufferGeometry;return o.setAttribute("position",new a.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),o}var ae=`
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
`;function ne(o,e=256){let t=new a.WebGLRenderTarget(e,e,{type:a.UnsignedByteType,format:a.RGBAFormat,depthBuffer:!1,wrapS:a.RepeatWrapping,wrapT:a.RepeatWrapping,minFilter:a.LinearMipmapLinearFilter,magFilter:a.LinearFilter,generateMipmaps:!0});return j(o,t)}function j(o,e){let t=new a.ShaderMaterial({vertexShader:B,fragmentShader:ae,depthTest:!1,depthWrite:!1,blending:a.NoBlending}),n=new a.Scene,r=new a.Mesh(q(),t);r.frustumCulled=!1,n.add(r);let i=o.getRenderTarget();return o.setRenderTarget(e),o.render(n,new a.Camera),o.setRenderTarget(i),t.dispose(),r.geometry.dispose(),e}var N={mrt:!1,direct:!1},W=new Set,_e=30;function $(o){let e=N.mrt?1:void 0;o.defines.NPR_MRT!==e&&(e?o.defines.NPR_MRT=1:delete o.defines.NPR_MRT,o.needsUpdate=!0)}function X(o){return o.defines||(o.defines={}),W.has(o)||(W.add(o),o.addEventListener("dispose",()=>W.delete(o))),$(o),o.toneMapped=!1,o}function ie(){for(let o of W)$(o)}var se=`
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
`,le=`
#include <common>
#include <packing>
uniform bool receiveShadow;
#include <shadowmap_pars_fragment>
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${G}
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
`,ce=0,V=new WeakMap;function ue(o){let e=o.userData.nprSeed;if(e&&typeof e.x=="number"&&typeof e.y=="number"&&typeof e.z=="number")return e;let t=V.get(o);return t||(t=new a.Vector3().setFromMatrixPosition(o.matrixWorld),V.set(o,t)),t}function Ae(o){return o.updateWorldMatrix(!0,!0),o.traverse(e=>{e.isMesh&&V.set(e,new a.Vector3().setFromMatrixPosition(e.matrixWorld))}),o}function fe(o){let e=o.userData.nprBorder;if(e===void 0){let t=o.type;e=t==="BoxGeometry"||t==="PlaneGeometry"||t==="RoundedBoxGeometry"?3:t==="CylinderGeometry"||t==="ConeGeometry"?2:0,o.userData.nprBorder=e}return e}function de(o){o.premultiplyAlpha&&o.colorSpace===a.NoColorSpace||(o.premultiplyAlpha=!0,o.colorSpace=a.NoColorSpace,o.image&&(o.needsUpdate=!0))}function I(o,e={}){let t=e.map||null,n=!!(t&&e.mapAlpha),r=!!e.transparent||e.opacity!==void 0&&e.opacity<1||!!e.ground||n,i={};r&&(i.NPR_BLEND=1),t&&(i.NPR_MAP=1,n?(i.NPR_MAP_ALPHA=1,de(t)):t.colorSpace===a.SRGBColorSpace&&(i.NPR_MAP_SRGB=1)),e.partId&&(i.NPR_PART_ID=1),e.tint==="linear"&&(i.NPR_TINT_LINEAR=1),e.flat&&(i.NPR_FLAT=1),e.mist&&(i.NPR_MIST=1);let u=e.hatch||null,c;if(e.edge)c=new a.Vector4(e.edge[0],e.edge[1]??1,e.edge[2]??1,0);else{let h=e.lowEdge??(r?0:1.2),l=Array.isArray(h)?h:[h*1.35,1,1];c=h?new a.Vector4(l[0],l[1]??1,l[2]??1,1):new a.Vector4(0,0,0,0)}let d=e.mapRepeat?[e.mapRepeat[0],e.mapRepeat[1],0,0]:t?[t.repeat.x,t.repeat.y,t.offset.x,t.offset.y]:[1,1,0,0],p=e.bands||[.19,.4],E={...a.UniformsUtils.clone(a.UniformsLib.lights),...S,uColor:{value:A(o)},uOpacity:{value:e.opacity??1},uMap:{value:t},uMapXf:{value:new a.Vector4(...d)},uTex:{value:new a.Vector4(e.gran??.6,e.mottle??.6,e.pool??.7,e.gaps??.5)},uTex2:{value:new a.Vector4(e.scale??.5,e.settle??.5,e.bleed??.6,e.haze??1)},uStreak:{value:new a.Vector2(...e.streak||[1,1])},uDrip:{value:new a.Vector2(...e.drip||[.37,.37])},uShade:{value:new a.Vector4(p[0],p[1],e.soft??.03,e.cast??1)},uShadowWob:{value:e.shadowWob??.1},uInkW:{value:e.ink??1},uGlow:{value:e.glow?new a.Vector4(...A(e.glow[0]).toArray(),e.glow[1]):new a.Vector4(0,0,0,0)},uWash:{value:e.wash??1},uBorder:{value:new a.Vector2(1,1)},uEdge:{value:c},uErode:{value:e.erode??0},uGround:{value:e.ground?new a.Vector4(e.ground[0],e.ground[1],1,e.ground[2]??.1):new a.Vector4(1,1,0,.1)},uGroundWob:{value:e.groundWobble??.5},uGroundCut:{value:new a.Vector3(9,1,0)},uHatchA:{value:new a.Vector3(...u?u.axis:[0,0,0])},uHatchB:{value:new a.Vector3(...u&&u.axis2?u.axis2:[0,0,0])},uHatch:{value:u?new a.Vector4(u.perUnit??8,u.alpha??.3,u.width??.9,u.wobble??.25):new a.Vector4(0,0,0,0)},uHatchUv:{value:new a.Vector4(...e.hatchUv||[0,0,0,.8])},uSheen:{value:e.sheen??0},uRim:{value:new a.Vector2(...e.rim||[0,0])},uId:{value:e.id!==void 0?e.id*.6180339:++ce*.6180339},uIdHash:{value:e.id!==void 0?0:1},uSeed:{value:new a.Vector3}},R=new a.ShaderMaterial({uniforms:E,defines:i,vertexShader:se,fragmentShader:le,lights:!0,transparent:r,depthWrite:e.depthWrite??!r,side:e.side??a.FrontSide,vertexColors:!!e.vertexColors});r&&R.side===a.DoubleSide&&(R.forceSinglePass=!0),e.polygonOffset&&(R.polygonOffset=!0,R.polygonOffsetFactor=-2,R.polygonOffsetUnits=-2),R.userData.npr=!0;let m=E.uWash.value,T=e.border===void 0?-1:e.border===!0?3:e.border===!1?0:e.border,y=E.uIdHash.value>0,s=3;return R.onBeforeRender=function(h,l,w,x,H){let P=H.userData.wash??m,z=T>=0?T:fe(x),v=this.uniforms,g=v.uSeed.value,_=y?ue(H):g;(v.uWash.value!==P||s!==z||g.x!==_.x||g.y!==_.y||g.z!==_.z)&&(v.uWash.value=P,s=z,v.uBorder.value.set(z&1,z>>1&1),g.set(_.x,_.y,_.z),this.uniformsNeedUpdate=!0)},X(R)}function Z(o,e){o.traverse(t=>{t.isMesh&&(t.userData.wash=e)})}function Ie(o={}){let{color:e=10205878,...t}=o;return I(e,{opacity:.2,transparent:!0,edge:[3.2,1,1.2],rim:[12,.45],sheen:.5,mottle:.9,gran:.3,scale:.8,streak:[2,.5],pool:1,gaps:0,cast:.4,...t})}function K(o,e=1,t=1,n={}){let{alpha:r=!0,color:i=16777215,order:u=4,...c}=n,d=I(i,{map:o,mapAlpha:r,ink:0,pool:0,gaps:0,gran:.5,mottle:.3,scale:.6,settle:0,bleed:.3,lowEdge:0,polygonOffset:!0,...c}),p=new a.Mesh(new a.PlaneGeometry(e,t),d);return p.receiveShadow=!0,p.renderOrder=u,p}var pe={microcement:{color:12168598,mottle:1.3,gran:.8,scale:.3,streak:[1,.5],drip:[2.3,.3],pool:.8,gaps:.5,settle:1.1,bleed:1.5},floorTile:{color:14275266,mottle:.8,gran:.6,scale:.4,pool:.6,gaps:.4,settle:0,hatch:{axis:[1,0,0],axis2:[0,0,1],perUnit:1/.6,alpha:.3,width:.8,wobble:.02}},oak:{color:11831890,mottle:1,gran:.6,scale:.9,streak:[.3,2.6],drip:[.25,1.4],pool:.8,gaps:.5,hatch:{axis:[0,1,0],perUnit:22,alpha:.2,width:.7,wobble:1.6}},stone:{color:13617079,mottle:.8,gran:.8,scale:.8,pool:.6,gaps:.6},black:{color:4012600,mottle:.6,gran:.5,scale:2,pool:.3,gaps:.4},mirror:{color:13227730,mottle:1.2,gran:.4,scale:.9,streak:[2.4,.5],pool:.7,gaps:.2,bleed:1.6,settle:.4,ink:.6},teal:{color:3108210,mottle:1.3,gran:1,scale:1,pool:1,gaps:.9,settle:0,bleed:1.2},tealSmall:{color:2842467,mottle:.9,gran:.8,scale:3,pool:.4,gaps:.6},lamp:{color:16509368,glow:[16309399,.9],gran:.2,mottle:.2},litWindow:{color:16172131,glow:[15906640,.75],gran:.5,mottle:1,scale:1.5,haze:.2,pool:.8},siding:{color:10196365,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,1,0],perUnit:5.2,alpha:.42,width:.7,wobble:.14}},roof:{color:9078143,mottle:1.2,gran:.8,scale:.4,streak:[.4,1.8],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,0,1],perUnit:3.6,alpha:.36,width:.7,wobble:.1}},trim:{color:15986916,mottle:.9,gran:.8,scale:.9,pool:.7,gaps:.7,haze:.4},porcelain:{color:16184558,mottle:.5,gran:.4,scale:1.4,pool:.5,gaps:.2,bleed:.5,settle:.8},almond:{color:15129282,mottle:.8,gran:.6,scale:1.2,pool:.6,gaps:.3,bleed:.8,settle:.8},chrome:{color:12963793,mottle:1,gran:.3,scale:2.4,streak:[2.2,.5],pool:.4,gaps:.6,bleed:1.4},brass:{color:12885066,mottle:.9,gran:.5,scale:2.4,pool:.4,gaps:.4,bleed:1},lumber:{color:14928022,mottle:.9,gran:.6,scale:1.2,streak:[.3,2.6],drip:[.25,1.4],pool:.7,gaps:.5,hatch:{axis:[1,0,1],perUnit:26,alpha:.14,width:.6,wobble:1.8}},backer:{color:11907752,mottle:1,gran:1,scale:.6,pool:.6,gaps:.5},membrane:{color:15633221,mottle:1.2,gran:.9,scale:.7,streak:[1,.5],pool:.8,gaps:.5,bleed:1},grout:{color:13221038,mottle:.7,gran:.9,scale:.8,pool:.3,gaps:.2},wallTile:{color:15260108,mottle:.7,gran:.5,scale:2.2,pool:.9,gaps:.3,settle:.6,ink:.45},pex:{color:13780282,mottle:.6,gran:.4,scale:3,pool:0,gaps:0},leaf:{color:8231548,mottle:1.2,gran:.8,scale:6,pool:0,gaps:0,bleed:1.6,ink:.5},fabric:{color:3108210,mottle:1.3,gran:1,scale:2.4,pool:.8,gaps:.6,settle:.6,bleed:1.2},skin:{color:14198402,mottle:.7,gran:.4,scale:3,pool:0,gaps:0,bleed:.8,soft:.06},cloth:{color:3356218,mottle:1,gran:.7,scale:2.6,pool:0,gaps:.3,bleed:1,soft:.05},fur:{color:15855076,mottle:.9,gran:.9,scale:4,pool:0,gaps:0,bleed:.8,soft:.07},vanPaint:{color:8224900,mottle:1.1,gran:.6,scale:.45,streak:[2.2,.6],drip:[.4,.9],pool:0,gaps:0,settle:.6,bleed:1.2},darkSiding:{color:3882303,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.6,hatch:{axis:[1,0,1],perUnit:4.2,alpha:.5,width:.8,wobble:.1}},rubber:{color:3092015,mottle:.7,gran:.7,scale:2,pool:0,gaps:.3},lawn:{color:10135672,mottle:1.2,gran:.9,scale:.25,pool:0,gaps:.2,bleed:1.4}};function Q(o,e={}){let t=pe[o];if(!t)throw new Error(`npr.surface: no surface called "${o}"`);let{color:n,...r}={...t,...e};return I(n,r)}var Ce=new a.Color;var Ne=`
${G}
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
`;var he=`
uniform sampler2D tColor;
uniform sampler2D tInk;
#ifdef NPR_DEPTH_EDGES
uniform sampler2D tDepth;
uniform vec2 uNearFar;
#endif
${G}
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
`,O=class{constructor(e,t={}){if(this.renderer=e,this.mode=t.mode||"post",this.samples=t.samples??0,this.depthEdges=!!t.depthEdges,N.direct=this.mode!=="post",this.mode==="post"&&!N.mrt&&(N.mrt=!0,ie()),this.noiseRT=ne(e,256),this.noise=this.noiseRT.texture,S.uNoise.value=this.noise,S.uDirect.value=N.direct?1:0,this.look={deckle:new a.Vector4(14,14,14,14),deckleShape:new a.Vector4(26,80,5,1),deckleScale:!0,washAll:1,lightDir:new a.Vector3(-.25,.85,.46).normalize()},this.deckleK=1,this.rt=null,this.clearInk=new Float32Array([.5,.5,0,0]),this.paperClear=new a.Color,this.size=new a.Vector2(2,2),this.dpr=1,this.line=[t.lineWidth??1.15,t.wobble??1.5],this.mode==="post"){this.mat=new a.ShaderMaterial({uniforms:{...S,tColor:{value:null},tInk:{value:null},tDepth:{value:null},uNearFar:{value:new a.Vector2(.1,100)},uLine:{value:new a.Vector4(this.line[0],this.line[1],t.lifts??.7,t.crease??.72)},uPost:{value:new a.Vector4(t.pooling??.16,t.poolRadius??2.6,t.colorWobble??.6,1)}},defines:this.depthEdges?{NPR_DEPTH_EDGES:1}:{},vertexShader:B,fragmentShader:he,depthTest:!1,depthWrite:!1,blending:a.NoBlending}),this.mat.toneMapped=!1,this.fsScene=new a.Scene;let n=new a.Mesh(q(),this.mat);n.frustumCulled=!1,this.fsScene.add(n),this.fsCam=new a.Camera}}setSize(e,t,n,r){if(this.size.set(e,t),this.dpr=n,S.uRes.value.set(e,t),S.uDpr.value=n,r&&(this.deckleK=Math.min(1,Math.max(.4,r/820))),this.mode!=="post")return;if(r){let u=Math.min(1,Math.max(.72,r/820)),c=this.mat.uniforms.uLine.value;c.x=this.line[0]*u,c.y=this.line[1]*u}this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose());let i=this.depthEdges?new a.DepthTexture(e,t):null;this.rt=new a.WebGLRenderTarget(e,t,{count:2,samples:this.samples,depthBuffer:!0,depthTexture:i,type:a.UnsignedByteType,format:a.RGBAFormat,minFilter:a.LinearFilter,magFilter:a.LinearFilter,generateMipmaps:!1}),this.mat.uniforms.tColor.value=this.rt.textures[0],this.mat.uniforms.tInk.value=this.rt.textures[1],this.mat.uniforms.tDepth.value=i}setInk(e){this.mat&&(this.mat.uniforms.uPost.value.w=e)}setPooling(e){this.mat&&(this.mat.uniforms.uPost.value.x=e)}render(e,t,n){let r=this.renderer;S.uNoise.value=this.noise,S.uRes.value.copy(this.size),S.uDpr.value=this.dpr,S.uDirect.value=this.mode==="post"?0:1;let i=this.look,u=i.deckleScale?this.deckleK:1;if(S.uDeckle.value.copy(i.deckle),S.uDeckleShape.value.set(i.deckleShape.x*u,i.deckleShape.y*u,i.deckleShape.z,i.deckleShape.w),S.uWashAll.value=i.washAll,S.uLightDir.value.copy(i.lightDir),r.info.reset(),r.autoClear=!1,this.mode==="post"){let c=S.uPaper.value;this.paperClear.setRGB(c.x,c.y,c.z),r.setRenderTarget(this.rt),r.setClearColor(this.paperClear,1),r.clear(!0,!0,!1);let d=r.getContext();d.clearBufferfv(d.COLOR,1,this.clearInk),r.render(e,t),r.setRenderTarget(null),r.setClearColor(0,0),r.clear(!0,!0,!1),this.mat.uniforms.uNearFar.value.set(t.near,t.far),r.render(this.fsScene,this.fsCam)}else r.setRenderTarget(null),r.setClearColor(0,0),r.clear(!0,!0,!1),r.render(e,t);n&&n.children.length&&(r.clearDepth(),r.render(n,t))}restore(){this.noiseRT&&j(this.renderer,this.noiseRT)}dispose(){this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose(),this.rt=null),this.noiseRT&&(this.noiseRT.dispose(),this.noiseRT=null),S.uNoise.value===this.noise&&(S.uNoise.value=null),this.mat&&(this.mat.dispose(),this.fsScene.children[0].geometry.dispose(),this.mat=null)}};import*as f from"three";var Ve=1600/687;var Le=new f.TextureLoader;var Ue=`
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${G}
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
`;var Oe=new f.Vector3;var Be=new f.Quaternion,qe=new f.Vector3;var je={value:new f.Vector2(16,36)};function $e(o={}){let e=new f.PlaneGeometry(2.5,2.5,1,1);e.rotateX(-Math.PI/2);let t=I(o.color??10132338,{ground:[1,1,o.soft??.08],ink:0,gran:.9,mottle:1,pool:0,gaps:.2,scale:o.scale??.07,streak:[1,2],settle:0,bleed:1.2,haze:.5,cast:1,opacity:o.opacity??.96,lowEdge:0,border:0,groundWobble:o.wobble??.36});t.polygonOffset=!0,t.polygonOffsetFactor=2,t.polygonOffsetUnits=2;let n=new f.Mesh(e,t);return n.scale.set(o.rx??16,1,o.rz??14),n.userData.nprSeed={x:0,y:0,z:0},n.receiveShadow=!0,n.renderOrder=o.order??-35,n.frustumCulled=!1,n}var Xe=new f.Vector3,Ze=new f.Vector3,Ke=new f.Vector3;var me=new f.Matrix4;function Y(o,e=3){let t=0,n=0;for(let s of o)t+=s.geo.attributes.position.count,n+=s.geo.index?s.geo.index.count:s.geo.attributes.position.count;let r=new Float32Array(t*3),i=new Float32Array(t*3),u=new Float32Array(t*2),c=new Float32Array(t*3),d=new Float32Array(t),p=new(t>65535?Uint32Array:Uint16Array)(n),E=new f.Vector3,R=new f.Matrix3,m=0,T=0;o.forEach((s,h)=>{let l=s.geo,w=s.matrix||me;R.getNormalMatrix(w);let x=l.attributes.position,H=l.attributes.normal,P=l.attributes.uv,z=l.attributes.color,v=A(s.color??16777215);for(let g=0;g<x.count;g++){E.fromBufferAttribute(x,g).applyMatrix4(w),r[(m+g)*3]=E.x,r[(m+g)*3+1]=E.y,r[(m+g)*3+2]=E.z,E.fromBufferAttribute(H,g).applyMatrix3(R).normalize(),i[(m+g)*3]=E.x,i[(m+g)*3+1]=E.y,i[(m+g)*3+2]=E.z,P&&(u[(m+g)*2]=P.getX(g),u[(m+g)*2+1]=P.getY(g));let _=z?z.getX(g):1;c[(m+g)*3]=Math.min(1,v.x*_),c[(m+g)*3+1]=Math.min(1,v.y*_),c[(m+g)*3+2]=Math.min(1,v.z*_),d[m+g]=s.id??h}if(l.index)for(let g=0;g<l.index.count;g++)p[T++]=l.index.getX(g)+m;else for(let g=0;g<x.count;g++)p[T++]=m+g;m+=x.count});let y=new f.BufferGeometry;return y.setAttribute("position",new f.BufferAttribute(r,3)),y.setAttribute("normal",new f.BufferAttribute(i,3)),y.setAttribute("uv",new f.BufferAttribute(u,2)),y.setAttribute("color",new f.BufferAttribute(c,3)),y.setAttribute("aId",new f.BufferAttribute(d,1)),y.setIndex(new f.BufferAttribute(p,1)),y.computeBoundingSphere(),y.computeBoundingBox(),y.userData.nprBorder=e,y}var Qe=(o=0,e=0,t=0,n=0,r=0,i=0,u=[1,1,1])=>new f.Matrix4().compose(new f.Vector3(o,e,t),new f.Quaternion().setFromEuler(new f.Euler(r,n,i,"YXZ")),new f.Vector3(...u));import*as k from"three";import{RoundedBoxGeometry as ve}from"three/addons/RoundedBoxGeometry.js";var xe=Math.PI,ot=xe/2,ge=(...o)=>new k.Vector3(...o),rt=(o,e)=>{let t=new k.Group;return t.name=e,o.add(t),t};function we(o,e,t,n,r=!1){let i=new k.Mesh(t,n);return i.castShadow=r,i.receiveShadow=!0,i.name=e,o.add(i),i}var L=(o,e,t,n,r,i=0,u=0,c=0,d)=>({geo:o,color:r,id:d,matrix:new k.Matrix4().makeRotationFromEuler(new k.Euler(i,u,c,"YXZ")).setPosition(e,t,n)});function ye(o,e,t,n,r,i,u=16777215,c=0){return L(c?new ve(n,r,i,1,c):new k.BoxGeometry(n,r,i),o,e,t,u)}var at=(o,e,t,n,r,i,u=0,c=0,d=24)=>L(new k.CylinderGeometry(n,n,r,d),o,e,t,i,u,0,c),nt=(o,e,t,n,r,i=0,u=0,c=0)=>L(new k.PlaneGeometry(n,r),o,e,t,16777215,i,u,0,c);function Ee(o,e,t,n=I(16777215,{vertexColors:!0,partId:!0}),r=!1,i=3){let u=Y(t,i);for(let c of t)c.geo.dispose();return we(o,e,u,n,r)}function it(o,e,t=.42){Z(o,e),o.traverse(n=>{let r=n.material?.uniforms;if(!r?.uInkW)return;let i=n.userData.preset??={ink:r.uInkW.value,hatch:r.uHatch.value.y,edge:r.uEdge.value.y,rim:r.uRim.value.y,sheen:r.uSheen.value},u=t+(1-t)*e;r.uInkW.value=i.ink*u,r.uHatch.value.y=i.hatch*u,r.uEdge.value.y=i.edge*u,r.uRim.value.y=i.rim*u,r.uSheen.value=i.sheen*e})}function st(o,{cx:e,cz:t,width:n,depth:r,thickness:i=.2,markWidth:u}){let c=t+r/2;return{base:Ee(o,"Limestone plinth",[ye(e,-i/2-.022,t,n,i,r,16777215,.014)],Q("stone",{color:14998214,ink:.72,lowEdge:1})),...be(o,e,-i/2-.022,c,u)}}function be(o,e,t,n,r){let i=document.createElement("canvas").getContext("2d");i.canvas.width=1536,i.canvas.height=160,i.font="600 118px Inter",i.textAlign="center",i.fillStyle="#2C2B2E";let u="DuetRight · West Seattle",c=i.measureText("D");i.fillText(u,768,121,1490);let d=r*160/1536,p=K(new k.CanvasTexture(i.canvas),r,d,{gran:0,mottle:0,cast:0});p.name="Maker",p.position.set(e,t,n+.002),o.add(p);let E=p.position.x-Math.min(i.measureText(u).width,1490)*r/3072;return{mark:p,measure(R){let m=p.position.y+(c.actualBoundingBoxAscent-41)*d/160,T=p.position.y-(41+c.actualBoundingBoxDescent)*d/160;p.updateWorldMatrix(!0,!1);let y=(H,P)=>R.toScreen(ge(H-p.position.x,P-p.position.y,0).applyMatrix4(p.matrixWorld)),s=y(E,m),h=y(E,T),l=Math.hypot(s.x-h.x,s.y-h.y),w=d*118/160,x=y(E,T).y-y(E,T+w).y;return p.visible=l>=7&&x>=9.6,{cap:l,emPx:x,visible:p.visible,corners:[s,h,y(2*e-E,m),y(2*e-E,T)]}}}}function lt(o){let e=new Set;o.traverse(t=>{if(t.isInstancedMesh&&e.add(t),t.geometry&&e.add(t.geometry),t.material){e.add(t.material);let n=t.material.uniforms?.uMap?.value;n&&e.add(n)}});for(let t of e)t.dispose();return o.removeFromParent(),e.size}import*as D from"three";var J=.02,ut={back:(o=0)=>({out:[0,-1],has:e=>e.z<=o+.004}),left:(o=0)=>({out:[-1,0],has:e=>e.x<=o+.004}),right:o=>({out:[1,0],has:e=>e.x>=o-.004})};function ee(o){if(!o?.uniforms?.uWash||o.userData.thin)return;o.userData.thin=!0,o.defines={...o.defines,NPR_MIST:1},o.uniforms.uMist={value:new D.Vector3(-10,-9,0)},o.needsUpdate=!0;let e=o.onBeforeRender;o.onBeforeRender=function(...t){e?.apply(this,t);let n=this.uniforms.uMist.value,r=t[4].userData.away||0;n.z!==r&&(n.z=r,this.uniformsNeedUpdate=!0)}}var Re=(o,e)=>{let t="";for(let n=o;n&&n!==e;n=n.parent)n.name&&(t=n.name+"/"+t);return t};function Te(o,e,t){let n=o.geometry,r=n.attributes.position,i=n.index,u=i?i.count:r.count,c=s=>i?i.getX(s):s,d=[...e.map(()=>[]),[]],p=new D.Vector3,E=new D.Vector3,R=n.attributes.aId,m=new Map;for(let s=0;s<u;s+=3){let h=R?R.getX(c(s)):s,l=m.get(h);l||m.set(h,l={sum:new D.Vector3,n:0,tri:[],box:new D.Box3}),p.set(0,0,0);for(let w=0;w<3;w++)p.add(E.fromBufferAttribute(r,c(s+w)));p.multiplyScalar(1/3),l.sum.add(p),l.n++,l.tri.push(s),l.box.expandByPoint(p)}let T=(s,h)=>{t.worldToLocal(s.applyMatrix4(o.matrixWorld));let l=e.findIndex(x=>x.has(s)),w=d[l<0?e.length:l];for(let x of h)w.push(c(x),c(x+1),c(x+2))};for(let s of m.values())if(s.box.max.x-s.box.min.x>.25&&s.box.max.z-s.box.min.z>.25)for(let h of s.tri){p.set(0,0,0);for(let l=0;l<3;l++)p.add(E.fromBufferAttribute(r,c(h+l)));T(p.multiplyScalar(1/3),[h])}else T(p.copy(s.sum).multiplyScalar(1/s.n),s.tri);let y=d.map((s,h)=>s.length?h:-1).filter(s=>s>=0);return y.length===1?[[o,y[0]]]:y.map((s,h)=>{let l=new D.BufferGeometry;for(let[H,P]of Object.entries(n.attributes))l.setAttribute(H,P);l.setIndex(d[s]),l.userData={...n.userData},l.boundingBox=null;let w=new D.Box3;for(let H of d[s])w.expandByPoint(E.fromBufferAttribute(r,H));if(l.boundingBox=w,l.boundingSphere=w.getBoundingSphere(new D.Sphere),l.computeBoundingBox=()=>{l.boundingBox=w},!h)return o.geometry=l,[o,s];let x=new D.Mesh(l,o.material);return x.name=o.name,x.castShadow=o.castShadow,x.receiveShadow=o.receiveShadow,x.renderOrder=o.renderOrder,x.visible=o.visible,o.userData.inside&&(x.userData.inside=!0),x.position.copy(o.position),x.quaternion.copy(o.quaternion),x.scale.copy(o.scale),o.parent.add(x),Object.defineProperty(x.userData,"preset",{get:()=>o.userData.preset,set:H=>{o.userData.preset=H}}),[x,s]})}function ft({stage:o,model:e},{sides:t,hide:n,open:r,low:i,own:u={},from:c=0,keep:d}){let p=Object.keys(t),E=p.map(l=>t[l]),R=p.map(l=>({name:l,gone:[],shown:[],low:[],behind:!1,k:0,from:0,start:0}));e.updateMatrixWorld(!0);let m=[];e.traverse(l=>{l.isMesh&&m.push(l)});for(let l of m){let w=Re(l,e),x=p.findIndex(P=>u[P]?.test(w)),H=r?.test(w)?"shown":i?.test(w)?"low":n.test(w)||x>=0?"gone":0;if(H)for(let[P,z]of x>=0?[[l,x]]:Te(l,E,e))z<E.length&&R[z][H].push(P)}for(let l of R)for(let w of[...l.gone,...l.shown])ee(w.material);let T=o.path==="direct",y=new D.Vector3,s=matchMedia("(prefers-reduced-motion: reduce)"),h=[];return{state:R,before(){for(let[l,w]of h)l.visible=w;h=[]},get behind(){return R.some(l=>l.behind)},after(l,w){if(w){let z=w.yaw*Math.PI/180,v=w.pitch*Math.PI/180;y.set(Math.sin(z)*Math.cos(v),Math.sin(v),Math.cos(z)*Math.cos(v))}else y.set(0,0,1).applyQuaternion(o.camera.quaternion);let x=w&&((w.yaw+180)%360+360)%360-180,H=w&&d&&x>=d[0]&&x<=d[1],P=!1;for(let[z,v]of R.entries()){let[g,_]=E[z].out,U=y.x*g+y.z*_,F=H?!1:v.behind?U>c-J:U>c+J;if(F!==v.behind&&(v.behind=F,v.from=v.k,v.start=s.matches||!v.seen?0:l,v.start||(v.k=+F),o.shadowsDirty()),v.seen=!0,v.start){let M=Math.min(1,(l-v.start)/320),C=M*M*(3-2*M);v.k=v.from+(+v.behind-v.from)*C,M===1&&(v.start=0),P=!0,v.low.length&&o.shadowsDirty()}for(let M of v.low)M.scale.y=1-.9*v.k;for(let M of v.gone){ee(M.material);let C=v.k;M.userData.away=C,(C>=1&&(T||!M.castShadow)||T&&C>.5)&&(h.push([M,M.visible]),M.visible=!1)}for(let M of v.shown)M.userData.away=0,v.k>0&&!M.visible&&(h.push([M,!1]),M.visible=!0,M.userData.away=1-v.k)}return P}}}function dt(o,e,{sweep:t=260,rate:n=44}={}){let r=()=>matchMedia("(prefers-reduced-motion: reduce)").matches,i=(s,h,l)=>Math.max(h,Math.min(l,s)),u=!1,c=0,d=0,p,E=0,R=0,m,T=()=>{d=0;let s=p;p=null,s?.()},y=()=>{c=0,m=null,d&&T()};o.onFrame(s=>{if(d){let h=Math.min(d,s*n*Math.min(1,.25+d/40,.25+(360-d)/40));d-=h,e(h),d<.001&&T()}else if(m){let h=Math.min(1,(performance.now()-m.start)/m.ms),l=h*h*(3-2*h);e(...m.by.map(w=>w*(l-m.k))),m.k=l,h===1&&(m=null)}else if(c&&!u)e(c*s),c*=Math.exp(-4.2*s),Math.abs(c)<2&&(c=0);else return!1;return o.dirty=!0,!0});for(let s of["pointerdown","keydown"])o.canvas.addEventListener(s,y);return{halt:y,get rolling(){return!!(d||c||m)},hold(s){u&&!s&&!r()&&performance.now()-E<60&&(c=i(R,-260,260)),u=s,R=0},pull(s){if(!u)return s;s*=i(t/o.width,t/765,t/325)/.18;let h=performance.now(),l=Math.max(8,h-E);return R=R*.6+s/l*400,E=h,s},glide(...s){y(),r()?e(...s):m={by:s,k:0,start:performance.now(),ms:500+Math.min(900,Math.abs(s[0])*7)},o.invalidate()},spin(s){return d?(y(),!1):(c=0,p=s,r()?(e(90),T(),o.invalidate(),!1):(d=360,o.invalidate(),!0))}}}import*as b from"three";import{RoomEnvironment as Me}from"three/addons/RoomEnvironment.js";import{RoundedBoxGeometry as Se}from"three/addons/RoundedBoxGeometry.js";var te=o=>window.matchMedia(o).matches,ke=new URLSearchParams(location.search);function He(){let o=ke.get("q");if(o==="low"||o==="mid"||o==="high")return o;let e=te("(max-width: 760px)"),t=te("(pointer: coarse)"),n=navigator.hardwareConcurrency||4,r=navigator.deviceMemory||8;return n<=2||r<=2?"low":e||t||n<=4||r<=4?"mid":"high"}function Pe(){document.documentElement.classList.add("no-webgl")}var ze=.6,De=3840*2160;var oe=class{constructor(e,t={}){this.canvas=e,this.tier=t.tier||He();let n=t.dprCaps||{high:2,mid:1.5,low:1};this.dprMax=n[this.tier]??1,this.dpr=Math.min(window.devicePixelRatio||1,this.dprMax);let r=new b.WebGLRenderer({canvas:e,antialias:t.antialias??this.tier!=="low",alpha:!0,powerPreference:"high-performance"});r.setPixelRatio(this.dpr),r.setClearColor(0,0),r.outputColorSpace=b.SRGBColorSpace,r.toneMapping=t.toneMapping??b.NeutralToneMapping,r.toneMappingExposure=t.exposure??1,r.shadowMap.enabled=t.shadows!==!1&&this.tier!=="low",r.shadowMap.type=b.PCFSoftShadowMap,t.shadowAutoUpdate===!1&&(r.shadowMap.autoUpdate=!1,r.shadowMap.needsUpdate=!0),t.infoAutoReset===!1&&(r.info.autoReset=!1),this.renderer=r,this.scene=new b.Scene,this.camera=new b.PerspectiveCamera(t.fov||35,1,t.near||.05,t.far||200),t.env!==!1&&(this._makeEnv(),this.scene.environmentIntensity=t.envIntensity??.55),this.updaters=[],this.visible=!0,this.pageVisible=!document.hidden,this.dirty=!0,this.running=!1,this.time=0,this.slowFrames=0,this.io=new IntersectionObserver(i=>{for(let u of i)this.visible=u.isIntersecting;this.visible&&this.invalidate()},{rootMargin:"120px"}),this.io.observe(e),this._onVisibility=()=>{this.pageVisible=!document.hidden,this.pageVisible&&this.invalidate()},document.addEventListener("visibilitychange",this._onVisibility),this.ro=new ResizeObserver(()=>this.resize()),this.ro.observe(e),this._tick=this._tick.bind(this),this.contextLost=!1,this._onLost=i=>this._lost(i),this._onRestored=()=>this._back(),e.addEventListener("webglcontextlost",this._onLost,!1),e.addEventListener("webglcontextrestored",this._onRestored,!1),this.resize()}_makeEnv(){let e=new b.PMREMGenerator(this.renderer);this._envRT=e.fromScene(new Me,.04),this.scene.environment=this._envRT.texture,e.dispose()}_lost(e){if(this.disposed||(e&&e.preventDefault&&e.preventDefault(),this.contextLost))return;this.contextLost=!0,this.running=!1;let t=this.canvas.closest(".stage"),n=this.canvas.closest(".stage-section"),r=window.DR,i=!!(t&&r&&r.useStills&&document.body&&document.body.classList.contains("v2")&&this.canvas.classList.contains("stage-canvas"));if(i||console.warn("[kit] WebGL context lost: the 3D stopped, showing the still picture instead"),this._lostUI=null,t&&r&&r.useStills){let u=i?this.degraded>=2:t.classList.contains("use-stills");r.useStills(t);let c=t.querySelector(".stage-still");c&&c.hidden&&c.getAttribute("src")&&(c.hidden=!1),this._lostUI={st:t,had:u}}else if(n){let u=n.classList.contains("ctx-lost");n.classList.add("ctx-lost"),this._lostUI={sec:n,had:u}}else Pe(),this._lostUI={doc:!0}}_back(){if(this.disposed||!this.contextLost)return;try{this._envRT&&this._makeEnv(),this._restored()}catch(n){console.warn("[kit] the WebGL context came back but the scene could not be rebuilt; the still stays",n);return}this.contextLost=!1;let e=this._lostUI||{};this._lostUI=null;let t=document.documentElement;if(e.st&&!e.had){e.st.classList.remove("use-stills");let n=e.st.querySelector(".stage-still");n&&!t.classList.contains("no-webgl")&&(n.hidden=!0),document.querySelector(".stage.use-stills")||t.classList.remove("dr-stills")}e.sec&&!e.had&&e.sec.classList.remove("ctx-lost"),e.doc&&t.classList.remove("no-webgl"),this.resize()}_restored(){}resize(){let e=Math.max(1,this.canvas.clientWidth),t=Math.max(1,this.canvas.clientHeight);if(!this.dprFixed){let n=Math.max(1,Math.sqrt(De/(e*t))),r=Math.min(this.dprWant??this.dpr,n);this.dprWant===void 0&&(this.dprWant=this.dpr),Math.abs(r-this.dpr)>.01&&(this.dpr=r,this.renderer.setPixelRatio(r))}this.renderer.setSize(e,t,!1),this.width=e,this.height=t,this._sized(e,t),this.camera.aspect=e/t,this.camera.updateProjectionMatrix(),this.onResize&&this.onResize(e,t),this.invalidate()}_sized(){}draw(){this.renderer.render(this.scene,this.camera)}onFrame(e){return this.updaters.push(e),()=>{let t=this.updaters.indexOf(e);t>=0&&this.updaters.splice(t,1)}}dispose(){this.disposed||(this.disposed=!0,this.canvas.removeEventListener("webglcontextlost",this._onLost,!1),this.canvas.removeEventListener("webglcontextrestored",this._onRestored,!1),this.io.disconnect(),this.ro.disconnect(),document.removeEventListener("visibilitychange",this._onVisibility),this.updaters.length=0,this.onResize=null,this.renderer.dispose())}invalidate(){this.dirty=!0,!this.running&&this.visible&&this.pageVisible&&!this.disposed&&!this.contextLost&&(this.running=!0,this.last=performance.now(),requestAnimationFrame(this._tick))}_tick(e){if(!this.visible||!this.pageVisible||this.disposed||this.contextLost){this.running=!1;return}let t=Math.min(.05,Math.max(1e-4,(e-this.last)/1e3)),n=t*ze;this.last=e,this.time+=n;let r=!1;for(let i of this.updaters)i(n,this.time)&&(r=!0);if(this.disposed){this.running=!1;return}(r||this.dirty)&&(this.draw(),this.dirty=!1,this._adapt(t,r)),r?requestAnimationFrame(this._tick):this.running=!1}renderNow(e=90){if(!(this.contextLost||this.disposed)){for(let t=0;t<e;t++){this.time+=1/60;for(let n of this.updaters)n(1/60,this.time)}this.draw(),this.dirty=!1}}_adapt(e,t){t&&(e>1/38?this.slowFrames++:this.slowFrames=Math.max(0,this.slowFrames-1),this.slowFrames>45&&this.dpr>1&&(this.dpr=Math.max(1,this.dpr-.25),this.dprWant=this.dpr,this.renderer.setPixelRatio(this.dpr),this.renderer.setSize(this.width,this.height,!1),this._sized(this.width,this.height),this.slowFrames=0))}},re=new Map;function vt(o,e,t,n=.015,r=3){let i=Math.max(5e-4,Math.min(n,Math.min(o,e,t)/2-5e-4)),u=[o,e,t,i,r].map(d=>+(+d).toFixed(4)).join(","),c=re.get(u);return c||(c=new Se(o,e,t,r,i),re.set(u,c)),c}var xt=new b.TextureLoader;export{b as a,oe as b,vt as c,A as d,S as e,_e as f,Ae as g,I as h,Z as i,Ie as j,K as k,pe as l,Q as m,O as n,$e as o,Y as p,Qe as q,ot as r,ge as s,rt as t,we as u,L as v,ye as w,at as x,nt as y,Ee as z,it as A,st as B,be as C,lt as D,ut as E,ft as F,dt as G};
