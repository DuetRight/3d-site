import*as a from"three";var k=o=>new a.Vector3((o>>16&255)/255,(o>>8&255)/255,(o&255)/255),m={uNoise:{value:null},uRes:{value:new a.Vector2(2,2)},uDpr:{value:1},uDirect:{value:0},uPaper:{value:k(16776698)},uInk:{value:k(2894638)},uInkAlpha:{value:.7},uLightDir:{value:new a.Vector3(-.25,.85,.46).normalize()},uGlaze1:{value:new a.Vector3(.905,.915,.91)},uGlaze2:{value:new a.Vector3(.87,.89,.9)},uGlazeS:{value:new a.Vector3(.76,.8,.82)},uSkyTint:{value:new a.Vector3(.965,.99,1)},uGroundTint:{value:new a.Vector3(1,.985,.94)},uHazeColor:{value:k(15133927)},uHaze:{value:new a.Vector2(15,60)},uGrain:{value:.012},uDeckle:{value:new a.Vector4(14,14,14,14)},uDeckleShape:{value:new a.Vector4(26,80,5,1)},uWashAll:{value:1},uWashSweep:{value:.6},uSunInv:{value:1/18},uMist:{value:new a.Vector3(9,10,1)}},D=`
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
`,V=`
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;function O(){let o=new a.BufferGeometry;return o.setAttribute("position",new a.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),o}var J=`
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
`;function ee(o,e=256){let t=new a.WebGLRenderTarget(e,e,{type:a.UnsignedByteType,format:a.RGBAFormat,depthBuffer:!1,wrapS:a.RepeatWrapping,wrapT:a.RepeatWrapping,minFilter:a.LinearMipmapLinearFilter,magFilter:a.LinearFilter,generateMipmaps:!0});return B(o,t)}function B(o,e){let t=new a.ShaderMaterial({vertexShader:V,fragmentShader:J,depthTest:!1,depthWrite:!1,blending:a.NoBlending}),n=new a.Scene,r=new a.Mesh(O(),t);r.frustumCulled=!1,n.add(r);let i=o.getRenderTarget();return o.setRenderTarget(e),o.render(n,new a.Camera),o.setRenderTarget(i),t.dispose(),r.geometry.dispose(),e}var C={mrt:!1,direct:!1},I=new Set,te=30;function q(o){let e=C.mrt?1:void 0;o.defines.NPR_MRT!==e&&(e?o.defines.NPR_MRT=1:delete o.defines.NPR_MRT,o.needsUpdate=!0)}function N(o){return o.defines||(o.defines={}),I.has(o)||(I.add(o),o.addEventListener("dispose",()=>I.delete(o))),q(o),o.toneMapped=!1,o}function oe(){for(let o of I)q(o)}var re=`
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
`,ae=`
#include <common>
#include <packing>
uniform bool receiveShadow;
#include <shadowmap_pars_fragment>
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${D}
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
`,ne=0,G=new WeakMap;function ie(o){let e=o.userData.nprSeed;if(e&&typeof e.x=="number"&&typeof e.y=="number"&&typeof e.z=="number")return e;let t=G.get(o);return t||(t=new a.Vector3().setFromMatrixPosition(o.matrixWorld),G.set(o,t)),t}function ze(o){return o.updateWorldMatrix(!0,!0),o.traverse(e=>{e.isMesh&&G.set(e,new a.Vector3().setFromMatrixPosition(e.matrixWorld))}),o}function se(o){let e=o.userData.nprBorder;if(e===void 0){let t=o.type;e=t==="BoxGeometry"||t==="PlaneGeometry"||t==="RoundedBoxGeometry"?3:t==="CylinderGeometry"||t==="ConeGeometry"?2:0,o.userData.nprBorder=e}return e}function le(o){o.premultiplyAlpha&&o.colorSpace===a.NoColorSpace||(o.premultiplyAlpha=!0,o.colorSpace=a.NoColorSpace,o.image&&(o.needsUpdate=!0))}function _(o,e={}){let t=e.map||null,n=!!(t&&e.mapAlpha),r=!!e.transparent||e.opacity!==void 0&&e.opacity<1||!!e.ground||n,i={};r&&(i.NPR_BLEND=1),t&&(i.NPR_MAP=1,n?(i.NPR_MAP_ALPHA=1,le(t)):t.colorSpace===a.SRGBColorSpace&&(i.NPR_MAP_SRGB=1)),e.partId&&(i.NPR_PART_ID=1),e.tint==="linear"&&(i.NPR_TINT_LINEAR=1),e.flat&&(i.NPR_FLAT=1),e.mist&&(i.NPR_MIST=1);let s=e.hatch||null,l;if(e.edge)l=new a.Vector4(e.edge[0],e.edge[1]??1,e.edge[2]??1,0);else{let b=e.lowEdge??(r?0:1.2),y=Array.isArray(b)?b:[b*1.35,1,1];l=b?new a.Vector4(y[0],y[1]??1,y[2]??1,1):new a.Vector4(0,0,0,0)}let u=e.mapRepeat?[e.mapRepeat[0],e.mapRepeat[1],0,0]:t?[t.repeat.x,t.repeat.y,t.offset.x,t.offset.y]:[1,1,0,0],p=e.bands||[.19,.4],v={...a.UniformsUtils.clone(a.UniformsLib.lights),...m,uColor:{value:k(o)},uOpacity:{value:e.opacity??1},uMap:{value:t},uMapXf:{value:new a.Vector4(...u)},uTex:{value:new a.Vector4(e.gran??.6,e.mottle??.6,e.pool??.7,e.gaps??.5)},uTex2:{value:new a.Vector4(e.scale??.5,e.settle??.5,e.bleed??.6,e.haze??1)},uStreak:{value:new a.Vector2(...e.streak||[1,1])},uDrip:{value:new a.Vector2(...e.drip||[.37,.37])},uShade:{value:new a.Vector4(p[0],p[1],e.soft??.03,e.cast??1)},uShadowWob:{value:e.shadowWob??.1},uInkW:{value:e.ink??1},uGlow:{value:e.glow?new a.Vector4(...k(e.glow[0]).toArray(),e.glow[1]):new a.Vector4(0,0,0,0)},uWash:{value:e.wash??1},uBorder:{value:new a.Vector2(1,1)},uEdge:{value:l},uErode:{value:e.erode??0},uGround:{value:e.ground?new a.Vector4(e.ground[0],e.ground[1],1,e.ground[2]??.1):new a.Vector4(1,1,0,.1)},uGroundWob:{value:e.groundWobble??.5},uGroundCut:{value:new a.Vector3(9,1,0)},uHatchA:{value:new a.Vector3(...s?s.axis:[0,0,0])},uHatchB:{value:new a.Vector3(...s&&s.axis2?s.axis2:[0,0,0])},uHatch:{value:s?new a.Vector4(s.perUnit??8,s.alpha??.3,s.width??.9,s.wobble??.25):new a.Vector4(0,0,0,0)},uHatchUv:{value:new a.Vector4(...e.hatchUv||[0,0,0,.8])},uSheen:{value:e.sheen??0},uRim:{value:new a.Vector2(...e.rim||[0,0])},uId:{value:e.id!==void 0?e.id*.6180339:++ne*.6180339},uIdHash:{value:e.id!==void 0?0:1},uSeed:{value:new a.Vector3}},E=new a.ShaderMaterial({uniforms:v,defines:i,vertexShader:re,fragmentShader:ae,lights:!0,transparent:r,depthWrite:e.depthWrite??!r,side:e.side??a.FrontSide,vertexColors:!!e.vertexColors});r&&E.side===a.DoubleSide&&(E.forceSinglePass=!0),e.polygonOffset&&(E.polygonOffset=!0,E.polygonOffsetFactor=-2,E.polygonOffsetUnits=-2),E.userData.npr=!0;let h=v.uWash.value,R=e.border===void 0?-1:e.border===!0?3:e.border===!1?0:e.border,x=v.uIdHash.value>0,w=3;return E.onBeforeRender=function(b,y,A,M,z){let S=z.userData.wash??h,P=R>=0?R:se(M),H=this.uniforms,f=H.uSeed.value,T=x?ie(z):f;(H.uWash.value!==S||w!==P||f.x!==T.x||f.y!==T.y||f.z!==T.z)&&(H.uWash.value=S,w=P,H.uBorder.value.set(P&1,P>>1&1),f.set(T.x,T.y,T.z),this.uniformsNeedUpdate=!0)},N(E)}function j(o,e){o.traverse(t=>{t.isMesh&&(t.userData.wash=e)})}function De(o={}){let{color:e=10205878,...t}=o;return _(e,{opacity:.2,transparent:!0,edge:[3.2,1,1.2],rim:[12,.45],sheen:.5,mottle:.9,gran:.3,scale:.8,streak:[2,.5],pool:1,gaps:0,cast:.4,...t})}function $(o,e=1,t=1,n={}){let{alpha:r=!0,color:i=16777215,order:s=4,...l}=n,u=_(i,{map:o,mapAlpha:r,ink:0,pool:0,gaps:0,gran:.5,mottle:.3,scale:.6,settle:0,bleed:.3,lowEdge:0,polygonOffset:!0,...l}),p=new a.Mesh(new a.PlaneGeometry(e,t),u);return p.receiveShadow=!0,p.renderOrder=s,p}var ce={microcement:{color:12168598,mottle:1.3,gran:.8,scale:.3,streak:[1,.5],drip:[2.3,.3],pool:.8,gaps:.5,settle:1.1,bleed:1.5},floorTile:{color:14275266,mottle:.8,gran:.6,scale:.4,pool:.6,gaps:.4,settle:0,hatch:{axis:[1,0,0],axis2:[0,0,1],perUnit:1/.6,alpha:.3,width:.8,wobble:.02}},oak:{color:11831890,mottle:1,gran:.6,scale:.9,streak:[.3,2.6],drip:[.25,1.4],pool:.8,gaps:.5,hatch:{axis:[0,1,0],perUnit:22,alpha:.2,width:.7,wobble:1.6}},stone:{color:13617079,mottle:.8,gran:.8,scale:.8,pool:.6,gaps:.6},black:{color:4012600,mottle:.6,gran:.5,scale:2,pool:.3,gaps:.4},mirror:{color:13227730,mottle:1.2,gran:.4,scale:.9,streak:[2.4,.5],pool:.7,gaps:.2,bleed:1.6,settle:.4,ink:.6},teal:{color:3108210,mottle:1.3,gran:1,scale:1,pool:1,gaps:.9,settle:0,bleed:1.2},tealSmall:{color:2842467,mottle:.9,gran:.8,scale:3,pool:.4,gaps:.6},lamp:{color:16509368,glow:[16309399,.9],gran:.2,mottle:.2},litWindow:{color:16172131,glow:[15906640,.75],gran:.5,mottle:1,scale:1.5,haze:.2,pool:.8},siding:{color:10196365,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,1,0],perUnit:5.2,alpha:.42,width:.7,wobble:.14}},roof:{color:9078143,mottle:1.2,gran:.8,scale:.4,streak:[.4,1.8],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,0,1],perUnit:3.6,alpha:.36,width:.7,wobble:.1}},trim:{color:15986916,mottle:.9,gran:.8,scale:.9,pool:.7,gaps:.7,haze:.4},porcelain:{color:16184558,mottle:.5,gran:.4,scale:1.4,pool:.5,gaps:.2,bleed:.5,settle:.8},almond:{color:15129282,mottle:.8,gran:.6,scale:1.2,pool:.6,gaps:.3,bleed:.8,settle:.8},chrome:{color:12963793,mottle:1,gran:.3,scale:2.4,streak:[2.2,.5],pool:.4,gaps:.6,bleed:1.4},brass:{color:12885066,mottle:.9,gran:.5,scale:2.4,pool:.4,gaps:.4,bleed:1},lumber:{color:14928022,mottle:.9,gran:.6,scale:1.2,streak:[.3,2.6],drip:[.25,1.4],pool:.7,gaps:.5,hatch:{axis:[1,0,1],perUnit:26,alpha:.14,width:.6,wobble:1.8}},backer:{color:11907752,mottle:1,gran:1,scale:.6,pool:.6,gaps:.5},membrane:{color:15633221,mottle:1.2,gran:.9,scale:.7,streak:[1,.5],pool:.8,gaps:.5,bleed:1},grout:{color:13221038,mottle:.7,gran:.9,scale:.8,pool:.3,gaps:.2},wallTile:{color:15260108,mottle:.7,gran:.5,scale:2.2,pool:.9,gaps:.3,settle:.6,ink:.45},pex:{color:13780282,mottle:.6,gran:.4,scale:3,pool:0,gaps:0},leaf:{color:8231548,mottle:1.2,gran:.8,scale:6,pool:0,gaps:0,bleed:1.6,ink:.5},fabric:{color:3108210,mottle:1.3,gran:1,scale:2.4,pool:.8,gaps:.6,settle:.6,bleed:1.2},skin:{color:14198402,mottle:.7,gran:.4,scale:3,pool:0,gaps:0,bleed:.8,soft:.06},cloth:{color:3356218,mottle:1,gran:.7,scale:2.6,pool:0,gaps:.3,bleed:1,soft:.05},fur:{color:15855076,mottle:.9,gran:.9,scale:4,pool:0,gaps:0,bleed:.8,soft:.07},vanPaint:{color:8224900,mottle:1.1,gran:.6,scale:.45,streak:[2.2,.6],drip:[.4,.9],pool:0,gaps:0,settle:.6,bleed:1.2},darkSiding:{color:3882303,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.6,hatch:{axis:[1,0,1],perUnit:4.2,alpha:.5,width:.8,wobble:.1}},rubber:{color:3092015,mottle:.7,gran:.7,scale:2,pool:0,gaps:.3},lawn:{color:10135672,mottle:1.2,gran:.9,scale:.25,pool:0,gaps:.2,bleed:1.4}};function X(o,e={}){let t=ce[o];if(!t)throw new Error(`npr.surface: no surface called "${o}"`);let{color:n,...r}={...t,...e};return _(n,r)}var _e=new a.Color;var ue=`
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
`,fe=`
${D}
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
`,F=new WeakMap;function de(o){if(F.has(o))return;let e=o.attributes.position,t=o.attributes.normal,n=new Map,r=s=>`${Math.round(e.getX(s)*1e4)},${Math.round(e.getY(s)*1e4)},${Math.round(e.getZ(s)*1e4)}`;for(let s=0;s<e.count;s++){let l=r(s),u=n.get(l)||[0,0,0];u[0]+=t.getX(s),u[1]+=t.getY(s),u[2]+=t.getZ(s),n.set(l,u)}let i=new Float32Array(e.count*3);for(let s=0;s<e.count;s++){let l=n.get(r(s)),u=Math.hypot(l[0],l[1],l[2])||1;i[s*3]=l[0]/u,i[s*3+1]=l[1]/u,i[s*3+2]=l[2]/u}o.setAttribute("nprN",new a.BufferAttribute(i,3)),F.set(o,!0)}var L=new Map;function pe(o){let e=Math.round(o*100),t=L.get(e);return t||(t=new a.ShaderMaterial({uniforms:{...m,uHullW:{value:e/100}},defines:{NPR_SMOOTHN:1},vertexShader:ue,fragmentShader:fe,side:a.BackSide}),N(t),L.set(e,t)),t}function Ae(o,e=1.5){de(o.geometry);let t=pe(e),n;return o.isInstancedMesh?(n=new a.InstancedMesh(o.geometry,t,o.count),n.instanceMatrix=o.instanceMatrix):n=new a.Mesh(o.geometry,t),n.castShadow=!1,n.receiveShadow=!1,n.userData.nprHull=!0,n.layers.set(te),o.add(n),n}var he=`
uniform sampler2D tColor;
uniform sampler2D tInk;
#ifdef NPR_DEPTH_EDGES
uniform sampler2D tDepth;
uniform vec2 uNearFar;
#endif
${D}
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
`,U=class{constructor(e,t={}){if(this.renderer=e,this.mode=t.mode||"post",this.samples=t.samples??0,this.depthEdges=!!t.depthEdges,C.direct=this.mode!=="post",this.mode==="post"&&!C.mrt&&(C.mrt=!0,oe()),this.noiseRT=ee(e,256),this.noise=this.noiseRT.texture,m.uNoise.value=this.noise,m.uDirect.value=C.direct?1:0,this.look={deckle:new a.Vector4(14,14,14,14),deckleShape:new a.Vector4(26,80,5,1),deckleScale:!0,washAll:1,lightDir:new a.Vector3(-.25,.85,.46).normalize()},this.deckleK=1,this.rt=null,this.clearInk=new Float32Array([.5,.5,0,0]),this.paperClear=new a.Color,this.size=new a.Vector2(2,2),this.dpr=1,this.line=[t.lineWidth??1.15,t.wobble??1.5],this.mode==="post"){this.mat=new a.ShaderMaterial({uniforms:{...m,tColor:{value:null},tInk:{value:null},tDepth:{value:null},uNearFar:{value:new a.Vector2(.1,100)},uLine:{value:new a.Vector4(this.line[0],this.line[1],t.lifts??.7,t.crease??.72)},uPost:{value:new a.Vector4(t.pooling??.16,t.poolRadius??2.6,t.colorWobble??.6,1)}},defines:this.depthEdges?{NPR_DEPTH_EDGES:1}:{},vertexShader:V,fragmentShader:he,depthTest:!1,depthWrite:!1,blending:a.NoBlending}),this.mat.toneMapped=!1,this.fsScene=new a.Scene;let n=new a.Mesh(O(),this.mat);n.frustumCulled=!1,this.fsScene.add(n),this.fsCam=new a.Camera}}setSize(e,t,n,r){if(this.size.set(e,t),this.dpr=n,m.uRes.value.set(e,t),m.uDpr.value=n,r&&(this.deckleK=Math.min(1,Math.max(.4,r/820))),this.mode!=="post")return;if(r){let s=Math.min(1,Math.max(.72,r/820)),l=this.mat.uniforms.uLine.value;l.x=this.line[0]*s,l.y=this.line[1]*s}this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose());let i=this.depthEdges?new a.DepthTexture(e,t):null;this.rt=new a.WebGLRenderTarget(e,t,{count:2,samples:this.samples,depthBuffer:!0,depthTexture:i,type:a.UnsignedByteType,format:a.RGBAFormat,minFilter:a.LinearFilter,magFilter:a.LinearFilter,generateMipmaps:!1}),this.mat.uniforms.tColor.value=this.rt.textures[0],this.mat.uniforms.tInk.value=this.rt.textures[1],this.mat.uniforms.tDepth.value=i}setInk(e){this.mat&&(this.mat.uniforms.uPost.value.w=e)}setPooling(e){this.mat&&(this.mat.uniforms.uPost.value.x=e)}render(e,t,n){let r=this.renderer;m.uNoise.value=this.noise,m.uRes.value.copy(this.size),m.uDpr.value=this.dpr,m.uDirect.value=this.mode==="post"?0:1;let i=this.look,s=i.deckleScale?this.deckleK:1;if(m.uDeckle.value.copy(i.deckle),m.uDeckleShape.value.set(i.deckleShape.x*s,i.deckleShape.y*s,i.deckleShape.z,i.deckleShape.w),m.uWashAll.value=i.washAll,m.uLightDir.value.copy(i.lightDir),r.info.reset(),r.autoClear=!1,this.mode==="post"){let l=m.uPaper.value;this.paperClear.setRGB(l.x,l.y,l.z),r.setRenderTarget(this.rt),r.setClearColor(this.paperClear,1),r.clear(!0,!0,!1);let u=r.getContext();u.clearBufferfv(u.COLOR,1,this.clearInk),r.render(e,t),r.setRenderTarget(null),r.setClearColor(0,0),r.clear(!0,!0,!1),this.mat.uniforms.uNearFar.value.set(t.near,t.far),r.render(this.fsScene,this.fsCam)}else r.setRenderTarget(null),r.setClearColor(0,0),r.clear(!0,!0,!1),r.render(e,t);n&&n.children.length&&(r.clearDepth(),r.render(n,t))}restore(){this.noiseRT&&B(this.renderer,this.noiseRT)}dispose(){this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose(),this.rt=null),this.noiseRT&&(this.noiseRT.dispose(),this.noiseRT=null),m.uNoise.value===this.noise&&(m.uNoise.value=null),this.mat&&(this.mat.dispose(),this.fsScene.children[0].geometry.dispose(),this.mat=null)}};import*as c from"three";var Ge=1600/687;var We=new c.TextureLoader;var Fe=`
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${D}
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
`;var Le=new c.Vector3;var Ue=new c.Quaternion,Ve=new c.Vector3;var Oe={value:new c.Vector2(16,36)};function Be(o,e={}){let t=new c.ShaderMaterial({uniforms:{...m,uColor:{value:k(e.color??5200453)},uOpacity:{value:e.opacity??.45}},defines:{},transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1,vertexShader:`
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
      ${D}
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
      }`});N(t);let n=new c.PlaneGeometry(2,2);n.rotateX(-Math.PI/2);let r=new c.InstancedMesh(n,t,o.length),i=new c.Matrix4,s=new c.Quaternion,l=new c.Vector3(0,1,0);return o.forEach((u,p)=>{s.setFromAxisAngle(l,u.rot??0),i.compose(new c.Vector3(u.x,(e.y??0)+.015,u.z),s,new c.Vector3(u.r*(u.sx??1),1,u.r)),r.setMatrixAt(p,i)}),r.instanceMatrix.needsUpdate=!0,r.frustumCulled=!1,r.renderOrder=e.order??-7,r}var qe=new c.Vector3,je=new c.Vector3,$e=new c.Vector3;var me=new c.Matrix4;function Z(o,e=3){let t=0,n=0;for(let w of o)t+=w.geo.attributes.position.count,n+=w.geo.index?w.geo.index.count:w.geo.attributes.position.count;let r=new Float32Array(t*3),i=new Float32Array(t*3),s=new Float32Array(t*2),l=new Float32Array(t*3),u=new Float32Array(t),p=new(t>65535?Uint32Array:Uint16Array)(n),v=new c.Vector3,E=new c.Matrix3,h=0,R=0;o.forEach((w,b)=>{let y=w.geo,A=w.matrix||me;E.getNormalMatrix(A);let M=y.attributes.position,z=y.attributes.normal,S=y.attributes.uv,P=y.attributes.color,H=k(w.color??16777215);for(let f=0;f<M.count;f++){v.fromBufferAttribute(M,f).applyMatrix4(A),r[(h+f)*3]=v.x,r[(h+f)*3+1]=v.y,r[(h+f)*3+2]=v.z,v.fromBufferAttribute(z,f).applyMatrix3(E).normalize(),i[(h+f)*3]=v.x,i[(h+f)*3+1]=v.y,i[(h+f)*3+2]=v.z,S&&(s[(h+f)*2]=S.getX(f),s[(h+f)*2+1]=S.getY(f));let T=P?P.getX(f):1;l[(h+f)*3]=Math.min(1,H.x*T),l[(h+f)*3+1]=Math.min(1,H.y*T),l[(h+f)*3+2]=Math.min(1,H.z*T),u[h+f]=w.id??b}if(y.index)for(let f=0;f<y.index.count;f++)p[R++]=y.index.getX(f)+h;else for(let f=0;f<M.count;f++)p[R++]=h+f;h+=M.count});let x=new c.BufferGeometry;return x.setAttribute("position",new c.BufferAttribute(r,3)),x.setAttribute("normal",new c.BufferAttribute(i,3)),x.setAttribute("uv",new c.BufferAttribute(s,2)),x.setAttribute("color",new c.BufferAttribute(l,3)),x.setAttribute("aId",new c.BufferAttribute(u,1)),x.setIndex(new c.BufferAttribute(p,1)),x.computeBoundingSphere(),x.computeBoundingBox(),x.userData.nprBorder=e,x}var Xe=(o=0,e=0,t=0,n=0,r=0,i=0,s=[1,1,1])=>new c.Matrix4().compose(new c.Vector3(o,e,t),new c.Quaternion().setFromEuler(new c.Euler(r,n,i,"YXZ")),new c.Vector3(...s));import*as g from"three";import{RoundedBoxGeometry as ve}from"three/addons/RoundedBoxGeometry.js";var xe=Math.PI,Je=xe/2,ge=(...o)=>new g.Vector3(...o),et=(o,e)=>{let t=new g.Group;return t.name=e,o.add(t),t};function we(o,e,t,n,r=!1){let i=new g.Mesh(t,n);return i.castShadow=r,i.receiveShadow=!0,i.name=e,o.add(i),i}var W=(o,e,t,n,r,i=0,s=0,l=0,u)=>({geo:o,color:r,id:u,matrix:new g.Matrix4().makeRotationFromEuler(new g.Euler(i,s,l,"YXZ")).setPosition(e,t,n)});function ye(o,e,t,n,r,i,s=16777215,l=0){return W(l?new ve(n,r,i,1,l):new g.BoxGeometry(n,r,i),o,e,t,s)}var tt=(o,e,t,n,r,i,s=0,l=0,u=24)=>W(new g.CylinderGeometry(n,n,r,u),o,e,t,i,s,0,l),ot=(o,e,t,n,r,i=0,s=0,l=0)=>W(new g.PlaneGeometry(n,r),o,e,t,16777215,i,s,0,l);function Ee(o,e,t,n=_(16777215,{vertexColors:!0,partId:!0}),r=!1,i=3){let s=Z(t,i);for(let l of t)l.geo.dispose();return we(o,e,s,n,r)}function rt(o,e,t=.42){j(o,e),o.traverse(n=>{let r=n.material?.uniforms;if(!r?.uInkW)return;let i=n.userData.preset??={ink:r.uInkW.value,hatch:r.uHatch.value.y,edge:r.uEdge.value.y,rim:r.uRim.value.y,sheen:r.uSheen.value},s=t+(1-t)*e;r.uInkW.value=i.ink*s,r.uHatch.value.y=i.hatch*s,r.uEdge.value.y=i.edge*s,r.uRim.value.y=i.rim*s,r.uSheen.value=i.sheen*e})}function at(o,{cx:e,cz:t,width:n,depth:r,thickness:i=.2,markWidth:s}){let l=t+r/2;return{base:Ee(o,"Limestone plinth",[ye(e,-i/2-.022,t,n,i,r,16777215,.014)],X("stone",{color:14998214,ink:.72,lowEdge:1})),...be(o,e,-i/2-.022,l,s)}}function be(o,e,t,n,r){let i=document.createElement("canvas").getContext("2d");i.canvas.width=1536,i.canvas.height=160,i.font="600 118px Inter",i.textAlign="center",i.fillStyle="#2C2B2E";let s="DuetRight · West Seattle",l=i.measureText("D");i.fillText(s,768,121,1490);let u=r*160/1536,p=$(new g.CanvasTexture(i.canvas),r,u,{gran:0,mottle:0,cast:0});p.name="Maker",p.position.set(e,t,n+.002),o.add(p);let v=p.position.x-Math.min(i.measureText(s).width,1490)*r/3072;return{mark:p,measure(E){let h=p.position.y+(l.actualBoundingBoxAscent-41)*u/160,R=p.position.y-(41+l.actualBoundingBoxDescent)*u/160;p.updateWorldMatrix(!0,!1);let x=(z,S)=>E.toScreen(ge(z-p.position.x,S-p.position.y,0).applyMatrix4(p.matrixWorld)),w=x(v,h),b=x(v,R),y=Math.hypot(w.x-b.x,w.y-b.y),A=u*118/160,M=x(v,R).y-x(v,R+A).y;return p.visible=y>=7&&M>=9.6,{cap:y,emPx:M,visible:p.visible,corners:[w,b,x(2*e-v,h),x(2*e-v,R)]}}}}function nt(o){let e=new Set;o.traverse(t=>{if(t.isInstancedMesh&&e.add(t),t.geometry&&e.add(t.geometry),t.material){e.add(t.material);let n=t.material.uniforms?.uMap?.value;n&&e.add(n)}});for(let t of e)t.dispose();return o.removeFromParent(),e.size}import*as d from"three";import{RoomEnvironment as Re}from"three/addons/RoomEnvironment.js";import{RoundedBoxGeometry as Te}from"three/addons/RoundedBoxGeometry.js";var K=o=>window.matchMedia(o).matches,Me=new URLSearchParams(location.search);function Se(){let o=Me.get("q");if(o==="low"||o==="mid"||o==="high")return o;let e=K("(max-width: 760px)"),t=K("(pointer: coarse)"),n=navigator.hardwareConcurrency||4,r=navigator.deviceMemory||8;return n<=2||r<=2?"low":e||t||n<=4||r<=4?"mid":"high"}function He(){document.documentElement.classList.add("no-webgl")}var ke=.6,Pe=3840*2160;var Q=class{constructor(e,t={}){this.canvas=e,this.tier=t.tier||Se();let n=t.dprCaps||{high:2,mid:1.5,low:1};this.dprMax=n[this.tier]??1,this.dpr=Math.min(window.devicePixelRatio||1,this.dprMax);let r=new d.WebGLRenderer({canvas:e,antialias:t.antialias??this.tier!=="low",alpha:!0,powerPreference:"high-performance"});r.setPixelRatio(this.dpr),r.setClearColor(0,0),r.outputColorSpace=d.SRGBColorSpace,r.toneMapping=t.toneMapping??d.NeutralToneMapping,r.toneMappingExposure=t.exposure??1,r.shadowMap.enabled=t.shadows!==!1&&this.tier!=="low",r.shadowMap.type=d.PCFSoftShadowMap,t.shadowAutoUpdate===!1&&(r.shadowMap.autoUpdate=!1,r.shadowMap.needsUpdate=!0),t.infoAutoReset===!1&&(r.info.autoReset=!1),this.renderer=r,this.scene=new d.Scene,this.camera=new d.PerspectiveCamera(t.fov||35,1,t.near||.05,t.far||200),t.env!==!1&&(this._makeEnv(),this.scene.environmentIntensity=t.envIntensity??.55),this.updaters=[],this.visible=!0,this.pageVisible=!document.hidden,this.dirty=!0,this.running=!1,this.time=0,this.slowFrames=0,this.io=new IntersectionObserver(i=>{for(let s of i)this.visible=s.isIntersecting;this.visible&&this.invalidate()},{rootMargin:"120px"}),this.io.observe(e),this._onVisibility=()=>{this.pageVisible=!document.hidden,this.pageVisible&&this.invalidate()},document.addEventListener("visibilitychange",this._onVisibility),this.ro=new ResizeObserver(()=>this.resize()),this.ro.observe(e),this._tick=this._tick.bind(this),this.contextLost=!1,this._onLost=i=>this._lost(i),this._onRestored=()=>this._back(),e.addEventListener("webglcontextlost",this._onLost,!1),e.addEventListener("webglcontextrestored",this._onRestored,!1),this.resize()}_makeEnv(){let e=new d.PMREMGenerator(this.renderer);this._envRT=e.fromScene(new Re,.04),this.scene.environment=this._envRT.texture,e.dispose()}_lost(e){if(this.disposed||(e&&e.preventDefault&&e.preventDefault(),this.contextLost))return;this.contextLost=!0,this.running=!1;let t=this.canvas.closest(".stage"),n=this.canvas.closest(".stage-section"),r=window.DR,i=!!(t&&r&&r.useStills&&document.body&&document.body.classList.contains("v2")&&this.canvas.classList.contains("stage-canvas"));if(i||console.warn("[kit] WebGL context lost: the 3D stopped, showing the still picture instead"),this._lostUI=null,t&&r&&r.useStills){let s=i?this.degraded>=2:t.classList.contains("use-stills");r.useStills(t);let l=t.querySelector(".stage-still");l&&l.hidden&&l.getAttribute("src")&&(l.hidden=!1),this._lostUI={st:t,had:s}}else if(n){let s=n.classList.contains("ctx-lost");n.classList.add("ctx-lost"),this._lostUI={sec:n,had:s}}else He(),this._lostUI={doc:!0}}_back(){if(this.disposed||!this.contextLost)return;try{this._envRT&&this._makeEnv(),this._restored()}catch(n){console.warn("[kit] the WebGL context came back but the scene could not be rebuilt; the still stays",n);return}this.contextLost=!1;let e=this._lostUI||{};this._lostUI=null;let t=document.documentElement;if(e.st&&!e.had){e.st.classList.remove("use-stills");let n=e.st.querySelector(".stage-still");n&&!t.classList.contains("no-webgl")&&(n.hidden=!0),document.querySelector(".stage.use-stills")||t.classList.remove("dr-stills")}e.sec&&!e.had&&e.sec.classList.remove("ctx-lost"),e.doc&&t.classList.remove("no-webgl"),this.resize()}_restored(){}resize(){let e=Math.max(1,this.canvas.clientWidth),t=Math.max(1,this.canvas.clientHeight);if(!this.dprFixed){let n=Math.max(1,Math.sqrt(Pe/(e*t))),r=Math.min(this.dprWant??this.dpr,n);this.dprWant===void 0&&(this.dprWant=this.dpr),Math.abs(r-this.dpr)>.01&&(this.dpr=r,this.renderer.setPixelRatio(r))}this.renderer.setSize(e,t,!1),this.width=e,this.height=t,this._sized(e,t),this.camera.aspect=e/t,this.camera.updateProjectionMatrix(),this.onResize&&this.onResize(e,t),this.invalidate()}_sized(){}draw(){this.renderer.render(this.scene,this.camera)}onFrame(e){return this.updaters.push(e),()=>{let t=this.updaters.indexOf(e);t>=0&&this.updaters.splice(t,1)}}dispose(){this.disposed||(this.disposed=!0,this.canvas.removeEventListener("webglcontextlost",this._onLost,!1),this.canvas.removeEventListener("webglcontextrestored",this._onRestored,!1),this.io.disconnect(),this.ro.disconnect(),document.removeEventListener("visibilitychange",this._onVisibility),this.updaters.length=0,this.onResize=null,this.renderer.dispose())}invalidate(){this.dirty=!0,!this.running&&this.visible&&this.pageVisible&&!this.disposed&&!this.contextLost&&(this.running=!0,this.last=performance.now(),requestAnimationFrame(this._tick))}_tick(e){if(!this.visible||!this.pageVisible||this.disposed||this.contextLost){this.running=!1;return}let t=Math.min(.05,Math.max(1e-4,(e-this.last)/1e3)),n=t*ke;this.last=e,this.time+=n;let r=!1;for(let i of this.updaters)i(n,this.time)&&(r=!0);if(this.disposed){this.running=!1;return}(r||this.dirty)&&(this.draw(),this.dirty=!1,this._adapt(t,r)),r?requestAnimationFrame(this._tick):this.running=!1}renderNow(e=90){if(!(this.contextLost||this.disposed)){for(let t=0;t<e;t++){this.time+=1/60;for(let n of this.updaters)n(1/60,this.time)}this.draw(),this.dirty=!1}}_adapt(e,t){t&&(e>1/38?this.slowFrames++:this.slowFrames=Math.max(0,this.slowFrames-1),this.slowFrames>45&&this.dpr>1&&(this.dpr=Math.max(1,this.dpr-.25),this.dprWant=this.dpr,this.renderer.setPixelRatio(this.dpr),this.renderer.setSize(this.width,this.height,!1),this._sized(this.width,this.height),this.slowFrames=0))}},Y=new Map;function ct(o,e,t,n=.015,r=3){let i=Math.max(5e-4,Math.min(n,Math.min(o,e,t)/2-5e-4)),s=[o,e,t,i,r].map(u=>+(+u).toFixed(4)).join(","),l=Y.get(s);return l||(l=new Te(o,e,t,r,i),Y.set(s,l)),l}var ut=new d.TextureLoader;export{d as a,Q as b,ct as c,k as d,m as e,te as f,ze as g,_ as h,De as i,ce as j,X as k,Ae as l,U as m,Be as n,Z as o,Xe as p,Je as q,ge as r,et as s,W as t,ye as u,tt as v,ot as w,Ee as x,rt as y,at as z,nt as A};
