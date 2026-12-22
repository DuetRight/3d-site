import*as n from"three";var J=o=>new n.Vector3((o>>16&255)/255,(o>>8&255)/255,(o&255)/255),A={uNoise:{value:null},uRes:{value:new n.Vector2(2,2)},uDpr:{value:1},uDirect:{value:0},uPaper:{value:J(16776698)},uInk:{value:J(2894638)},uInkAlpha:{value:.7},uLightDir:{value:new n.Vector3(-.25,.85,.46).normalize()},uGlaze1:{value:new n.Vector3(.905,.915,.91)},uGlaze2:{value:new n.Vector3(.87,.89,.9)},uGlazeS:{value:new n.Vector3(.76,.8,.82)},uSkyTint:{value:new n.Vector3(.965,.99,1)},uGroundTint:{value:new n.Vector3(1,.985,.94)},uHazeColor:{value:J(15133927)},uHaze:{value:new n.Vector2(15,60)},uGrain:{value:.012},uDeckle:{value:new n.Vector4(14,14,14,14)},uDeckleShape:{value:new n.Vector4(26,80,5,1)},uWashAll:{value:1},uWashSweep:{value:.6},uSunInv:{value:1/18},uMist:{value:new n.Vector3(9,10,1)}},se=`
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
`,Ie=`
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;function Ce(){let o=new n.BufferGeometry;return o.setAttribute("position",new n.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),o}var tt=`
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
`;function ot(o,e=256){let t=new n.WebGLRenderTarget(e,e,{type:n.UnsignedByteType,format:n.RGBAFormat,depthBuffer:!1,wrapS:n.RepeatWrapping,wrapT:n.RepeatWrapping,minFilter:n.LinearMipmapLinearFilter,magFilter:n.LinearFilter,generateMipmaps:!0});return Ne(o,t)}function Ne(o,e){let t=new n.ShaderMaterial({vertexShader:Ie,fragmentShader:tt,depthTest:!1,depthWrite:!1,blending:n.NoBlending}),a=new n.Scene,r=new n.Mesh(Ce(),t);r.frustumCulled=!1,a.add(r);let i=o.getRenderTarget();return o.setRenderTarget(e),o.render(a,new n.Camera),o.setRenderTarget(i),t.dispose(),r.geometry.dispose(),e}var ie={mrt:!1,direct:!1},ve=new Set,Dt=30;function Ge(o){let e=ie.mrt?1:void 0;o.defines.NPR_MRT!==e&&(e?o.defines.NPR_MRT=1:delete o.defines.NPR_MRT,o.needsUpdate=!0)}function We(o){return o.defines||(o.defines={}),ve.has(o)||(ve.add(o),o.addEventListener("dispose",()=>ve.delete(o))),Ge(o),o.toneMapped=!1,o}function rt(){for(let o of ve)Ge(o)}var at=`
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
`,nt=`
#include <common>
#include <packing>
uniform bool receiveShadow;
#include <shadowmap_pars_fragment>
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${se}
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
`,it=0,Ee=new WeakMap;function st(o){let e=o.userData.nprSeed;if(e&&typeof e.x=="number"&&typeof e.y=="number"&&typeof e.z=="number")return e;let t=Ee.get(o);return t||(t=new n.Vector3().setFromMatrixPosition(o.matrixWorld),Ee.set(o,t)),t}function _t(o){return o.updateWorldMatrix(!0,!0),o.traverse(e=>{e.isMesh&&Ee.set(e,new n.Vector3().setFromMatrixPosition(e.matrixWorld))}),o}function lt(o){let e=o.userData.nprBorder;if(e===void 0){let t=o.type;e=t==="BoxGeometry"||t==="PlaneGeometry"||t==="RoundedBoxGeometry"?3:t==="CylinderGeometry"||t==="ConeGeometry"?2:0,o.userData.nprBorder=e}return e}function ct(o){o.premultiplyAlpha&&o.colorSpace===n.NoColorSpace||(o.premultiplyAlpha=!0,o.colorSpace=n.NoColorSpace,o.image&&(o.needsUpdate=!0))}function re(o,e={}){let t=e.map||null,a=!!(t&&e.mapAlpha),r=!!e.transparent||e.opacity!==void 0&&e.opacity<1||!!e.ground||a,i={};r&&(i.NPR_BLEND=1),t&&(i.NPR_MAP=1,a?(i.NPR_MAP_ALPHA=1,ct(t)):t.colorSpace===n.SRGBColorSpace&&(i.NPR_MAP_SRGB=1)),e.partId&&(i.NPR_PART_ID=1),e.tint==="linear"&&(i.NPR_TINT_LINEAR=1),e.flat&&(i.NPR_FLAT=1),e.mist&&(i.NPR_MIST=1);let f=e.hatch||null,c;if(e.edge)c=new n.Vector4(e.edge[0],e.edge[1]??1,e.edge[2]??1,0);else{let u=e.lowEdge??(r?0:1.2),l=Array.isArray(u)?u:[u*1.35,1,1];c=u?new n.Vector4(l[0],l[1]??1,l[2]??1,1):new n.Vector4(0,0,0,0)}let p=e.mapRepeat?[e.mapRepeat[0],e.mapRepeat[1],0,0]:t?[t.repeat.x,t.repeat.y,t.offset.x,t.offset.y]:[1,1,0,0],d=e.bands||[.19,.4],h={...n.UniformsUtils.clone(n.UniformsLib.lights),...A,uColor:{value:J(o)},uOpacity:{value:e.opacity??1},uMap:{value:t},uMapXf:{value:new n.Vector4(...p)},uTex:{value:new n.Vector4(e.gran??.6,e.mottle??.6,e.pool??.7,e.gaps??.5)},uTex2:{value:new n.Vector4(e.scale??.5,e.settle??.5,e.bleed??.6,e.haze??1)},uStreak:{value:new n.Vector2(...e.streak||[1,1])},uDrip:{value:new n.Vector2(...e.drip||[.37,.37])},uShade:{value:new n.Vector4(d[0],d[1],e.soft??.03,e.cast??1)},uShadowWob:{value:e.shadowWob??.1},uInkW:{value:e.ink??1},uGlow:{value:e.glow?new n.Vector4(...J(e.glow[0]).toArray(),e.glow[1]):new n.Vector4(0,0,0,0)},uWash:{value:e.wash??1},uBorder:{value:new n.Vector2(1,1)},uEdge:{value:c},uErode:{value:e.erode??0},uGround:{value:e.ground?new n.Vector4(e.ground[0],e.ground[1],1,e.ground[2]??.1):new n.Vector4(1,1,0,.1)},uGroundWob:{value:e.groundWobble??.5},uGroundCut:{value:new n.Vector3(9,1,0)},uHatchA:{value:new n.Vector3(...f?f.axis:[0,0,0])},uHatchB:{value:new n.Vector3(...f&&f.axis2?f.axis2:[0,0,0])},uHatch:{value:f?new n.Vector4(f.perUnit??8,f.alpha??.3,f.width??.9,f.wobble??.25):new n.Vector4(0,0,0,0)},uHatchUv:{value:new n.Vector4(...e.hatchUv||[0,0,0,.8])},uSheen:{value:e.sheen??0},uRim:{value:new n.Vector2(...e.rim||[0,0])},uId:{value:e.id!==void 0?e.id*.6180339:++it*.6180339},uIdHash:{value:e.id!==void 0?0:1},uSeed:{value:new n.Vector3}},b=new n.ShaderMaterial({uniforms:h,defines:i,vertexShader:at,fragmentShader:nt,lights:!0,transparent:r,depthWrite:e.depthWrite??!r,side:e.side??n.FrontSide,vertexColors:!!e.vertexColors});r&&b.side===n.DoubleSide&&(b.forceSinglePass=!0),e.polygonOffset&&(b.polygonOffset=!0,b.polygonOffsetFactor=-2,b.polygonOffsetUnits=-2),b.userData.npr=!0;let m=h.uWash.value,T=e.border===void 0?-1:e.border===!0?3:e.border===!1?0:e.border,x=h.uIdHash.value>0,s=3;return b.onBeforeRender=function(u,l,E,g,M){let H=M.userData.wash??m,_=T>=0?T:lt(g),w=this.uniforms,y=w.uSeed.value,N=x?st(M):y;(w.uWash.value!==H||s!==_||y.x!==N.x||y.y!==N.y||y.z!==N.z)&&(w.uWash.value=H,s=_,w.uBorder.value.set(_&1,_>>1&1),y.set(N.x,N.y,N.z),this.uniformsNeedUpdate=!0)},We(b)}function ut(o,e){o.traverse(t=>{t.isMesh&&(t.userData.wash=e)})}function At(o={}){let{color:e=10205878,...t}=o;return re(e,{opacity:.2,transparent:!0,edge:[3.2,1,1.2],rim:[12,.45],sheen:.5,mottle:.9,gran:.3,scale:.8,streak:[2,.5],pool:1,gaps:0,cast:.4,...t})}function Fe(o,e=1,t=1,a={}){let{alpha:r=!0,color:i=16777215,order:f=4,...c}=a,p=re(i,{map:o,mapAlpha:r,ink:0,pool:0,gaps:0,gran:.5,mottle:.3,scale:.6,settle:0,bleed:.3,lowEdge:0,polygonOffset:!0,...c}),d=new n.Mesh(new n.PlaneGeometry(e,t),p);return d.receiveShadow=!0,d.renderOrder=f,d}var ft={microcement:{color:12168598,mottle:1.3,gran:.8,scale:.3,streak:[1,.5],drip:[2.3,.3],pool:.8,gaps:.5,settle:1.1,bleed:1.5},floorTile:{color:14275266,mottle:.8,gran:.6,scale:.4,pool:.6,gaps:.4,settle:0,hatch:{axis:[1,0,0],axis2:[0,0,1],perUnit:1/.6,alpha:.3,width:.8,wobble:.02}},oak:{color:11831890,mottle:1,gran:.6,scale:.9,streak:[.3,2.6],drip:[.25,1.4],pool:.8,gaps:.5,hatch:{axis:[0,1,0],perUnit:22,alpha:.2,width:.7,wobble:1.6}},stone:{color:13617079,mottle:.8,gran:.8,scale:.8,pool:.6,gaps:.6},black:{color:4012600,mottle:.6,gran:.5,scale:2,pool:.3,gaps:.4},mirror:{color:13227730,mottle:1.2,gran:.4,scale:.9,streak:[2.4,.5],pool:.7,gaps:.2,bleed:1.6,settle:.4,ink:.6},teal:{color:3108210,mottle:1.3,gran:1,scale:1,pool:1,gaps:.9,settle:0,bleed:1.2},tealSmall:{color:2842467,mottle:.9,gran:.8,scale:3,pool:.4,gaps:.6},lamp:{color:16509368,glow:[16309399,.9],gran:.2,mottle:.2},litWindow:{color:16172131,glow:[15906640,.75],gran:.5,mottle:1,scale:1.5,haze:.2,pool:.8},siding:{color:10196365,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,1,0],perUnit:5.2,alpha:.42,width:.7,wobble:.14}},roof:{color:9078143,mottle:1.2,gran:.8,scale:.4,streak:[.4,1.8],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,0,1],perUnit:3.6,alpha:.36,width:.7,wobble:.1}},trim:{color:15986916,mottle:.9,gran:.8,scale:.9,pool:.7,gaps:.7,haze:.4},porcelain:{color:16184558,mottle:.5,gran:.4,scale:1.4,pool:.5,gaps:.2,bleed:.5,settle:.8},almond:{color:15129282,mottle:.8,gran:.6,scale:1.2,pool:.6,gaps:.3,bleed:.8,settle:.8},chrome:{color:12963793,mottle:1,gran:.3,scale:2.4,streak:[2.2,.5],pool:.4,gaps:.6,bleed:1.4},brass:{color:12885066,mottle:.9,gran:.5,scale:2.4,pool:.4,gaps:.4,bleed:1},lumber:{color:14928022,mottle:.9,gran:.6,scale:1.2,streak:[.3,2.6],drip:[.25,1.4],pool:.7,gaps:.5,hatch:{axis:[1,0,1],perUnit:26,alpha:.14,width:.6,wobble:1.8}},backer:{color:11907752,mottle:1,gran:1,scale:.6,pool:.6,gaps:.5},membrane:{color:15633221,mottle:1.2,gran:.9,scale:.7,streak:[1,.5],pool:.8,gaps:.5,bleed:1},grout:{color:13221038,mottle:.7,gran:.9,scale:.8,pool:.3,gaps:.2},wallTile:{color:15260108,mottle:.7,gran:.5,scale:2.2,pool:.9,gaps:.3,settle:.6,ink:.45},pex:{color:13780282,mottle:.6,gran:.4,scale:3,pool:0,gaps:0},leaf:{color:8231548,mottle:1.2,gran:.8,scale:6,pool:0,gaps:0,bleed:1.6,ink:.5},fabric:{color:3108210,mottle:1.3,gran:1,scale:2.4,pool:.8,gaps:.6,settle:.6,bleed:1.2},skin:{color:14198402,mottle:.7,gran:.4,scale:3,pool:0,gaps:0,bleed:.8,soft:.06},cloth:{color:3356218,mottle:1,gran:.7,scale:2.6,pool:0,gaps:.3,bleed:1,soft:.05},fur:{color:15855076,mottle:.9,gran:.9,scale:4,pool:0,gaps:0,bleed:.8,soft:.07},vanPaint:{color:8224900,mottle:1.1,gran:.6,scale:.45,streak:[2.2,.6],drip:[.4,.9],pool:0,gaps:0,settle:.6,bleed:1.2},darkSiding:{color:3882303,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.6,hatch:{axis:[1,0,1],perUnit:4.2,alpha:.5,width:.8,wobble:.1}},rubber:{color:3092015,mottle:.7,gran:.7,scale:2,pool:0,gaps:.3},lawn:{color:10135672,mottle:1.2,gran:.9,scale:.25,pool:0,gaps:.2,bleed:1.4}};function Ve(o,e={}){let t=ft[o];if(!t)throw new Error(`npr.surface: no surface called "${o}"`);let{color:a,...r}={...t,...e};return re(a,r)}var It=new n.Color;var Ct=`
${se}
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
`;var dt=`
uniform sampler2D tColor;
uniform sampler2D tInk;
#ifdef NPR_DEPTH_EDGES
uniform sampler2D tDepth;
uniform vec2 uNearFar;
#endif
${se}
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
`,Ae=class{constructor(e,t={}){if(this.renderer=e,this.mode=t.mode||"post",this.samples=t.samples??0,this.depthEdges=!!t.depthEdges,ie.direct=this.mode!=="post",this.mode==="post"&&!ie.mrt&&(ie.mrt=!0,rt()),this.noiseRT=ot(e,256),this.noise=this.noiseRT.texture,A.uNoise.value=this.noise,A.uDirect.value=ie.direct?1:0,this.look={deckle:new n.Vector4(14,14,14,14),deckleShape:new n.Vector4(26,80,5,1),deckleScale:!0,washAll:1,lightDir:new n.Vector3(-.25,.85,.46).normalize()},this.deckleK=1,this.rt=null,this.clearInk=new Float32Array([.5,.5,0,0]),this.paperClear=new n.Color,this.size=new n.Vector2(2,2),this.dpr=1,this.line=[t.lineWidth??1.15,t.wobble??1.5],this.mode==="post"){this.mat=new n.ShaderMaterial({uniforms:{...A,tColor:{value:null},tInk:{value:null},tDepth:{value:null},uNearFar:{value:new n.Vector2(.1,100)},uLine:{value:new n.Vector4(this.line[0],this.line[1],t.lifts??.7,t.crease??.72)},uPost:{value:new n.Vector4(t.pooling??.16,t.poolRadius??2.6,t.colorWobble??.6,1)}},defines:this.depthEdges?{NPR_DEPTH_EDGES:1}:{},vertexShader:Ie,fragmentShader:dt,depthTest:!1,depthWrite:!1,blending:n.NoBlending}),this.mat.toneMapped=!1,this.fsScene=new n.Scene;let a=new n.Mesh(Ce(),this.mat);a.frustumCulled=!1,this.fsScene.add(a),this.fsCam=new n.Camera}}setSize(e,t,a,r){if(this.size.set(e,t),this.dpr=a,A.uRes.value.set(e,t),A.uDpr.value=a,r&&(this.deckleK=Math.min(1,Math.max(.4,r/820))),this.mode!=="post")return;if(r){let f=Math.min(1,Math.max(.72,r/820)),c=this.mat.uniforms.uLine.value;c.x=this.line[0]*f,c.y=this.line[1]*f}this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose());let i=this.depthEdges?new n.DepthTexture(e,t):null;this.rt=new n.WebGLRenderTarget(e,t,{count:2,samples:this.samples,depthBuffer:!0,depthTexture:i,type:n.UnsignedByteType,format:n.RGBAFormat,minFilter:n.LinearFilter,magFilter:n.LinearFilter,generateMipmaps:!1}),this.mat.uniforms.tColor.value=this.rt.textures[0],this.mat.uniforms.tInk.value=this.rt.textures[1],this.mat.uniforms.tDepth.value=i}setInk(e){this.mat&&(this.mat.uniforms.uPost.value.w=e)}setPooling(e){this.mat&&(this.mat.uniforms.uPost.value.x=e)}render(e,t,a){let r=this.renderer;A.uNoise.value=this.noise,A.uRes.value.copy(this.size),A.uDpr.value=this.dpr,A.uDirect.value=this.mode==="post"?0:1;let i=this.look,f=i.deckleScale?this.deckleK:1;if(A.uDeckle.value.copy(i.deckle),A.uDeckleShape.value.set(i.deckleShape.x*f,i.deckleShape.y*f,i.deckleShape.z,i.deckleShape.w),A.uWashAll.value=i.washAll,A.uLightDir.value.copy(i.lightDir),r.info.reset(),r.autoClear=!1,this.mode==="post"){let c=A.uPaper.value;this.paperClear.setRGB(c.x,c.y,c.z),r.setRenderTarget(this.rt),r.setClearColor(this.paperClear,1),r.clear(!0,!0,!1);let p=r.getContext();p.clearBufferfv(p.COLOR,1,this.clearInk),r.render(e,t),r.setRenderTarget(null),r.setClearColor(0,0),r.clear(!0,!0,!1),this.mat.uniforms.uNearFar.value.set(t.near,t.far),r.render(this.fsScene,this.fsCam)}else r.setRenderTarget(null),r.setClearColor(0,0),r.clear(!0,!0,!1),r.render(e,t);a&&a.children.length&&(r.clearDepth(),r.render(a,t))}restore(){this.noiseRT&&Ne(this.renderer,this.noiseRT)}dispose(){this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose(),this.rt=null),this.noiseRT&&(this.noiseRT.dispose(),this.noiseRT=null),A.uNoise.value===this.noise&&(A.uNoise.value=null),this.mat&&(this.mat.dispose(),this.fsScene.children[0].geometry.dispose(),this.mat=null)}};import*as C from"three";import{RoundedBoxGeometry as ht}from"three/addons/RoundedBoxGeometry.js";import*as v from"three";var Ft=1600/687;var Vt=new v.TextureLoader;var Lt=`
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${se}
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
`;var Ut=new v.Vector3;var Bt=new v.Quaternion,Ot=new v.Vector3;var qt={value:new v.Vector2(16,36)};var jt=new v.Vector3,$t=new v.Vector3,Xt=new v.Vector3;var pt=new v.Matrix4;function Le(o,e=3){let t=0,a=0;for(let s of o)t+=s.geo.attributes.position.count,a+=s.geo.index?s.geo.index.count:s.geo.attributes.position.count;let r=new Float32Array(t*3),i=new Float32Array(t*3),f=new Float32Array(t*2),c=new Float32Array(t*3),p=new Float32Array(t),d=new(t>65535?Uint32Array:Uint16Array)(a),h=new v.Vector3,b=new v.Matrix3,m=0,T=0;o.forEach((s,u)=>{let l=s.geo,E=s.matrix||pt;b.getNormalMatrix(E);let g=l.attributes.position,M=l.attributes.normal,H=l.attributes.uv,_=l.attributes.color,w=J(s.color??16777215);for(let y=0;y<g.count;y++){h.fromBufferAttribute(g,y).applyMatrix4(E),r[(m+y)*3]=h.x,r[(m+y)*3+1]=h.y,r[(m+y)*3+2]=h.z,h.fromBufferAttribute(M,y).applyMatrix3(b).normalize(),i[(m+y)*3]=h.x,i[(m+y)*3+1]=h.y,i[(m+y)*3+2]=h.z,H&&(f[(m+y)*2]=H.getX(y),f[(m+y)*2+1]=H.getY(y));let N=_?_.getX(y):1;c[(m+y)*3]=Math.min(1,w.x*N),c[(m+y)*3+1]=Math.min(1,w.y*N),c[(m+y)*3+2]=Math.min(1,w.z*N),p[m+y]=s.id??u}if(l.index)for(let y=0;y<l.index.count;y++)d[T++]=l.index.getX(y)+m;else for(let y=0;y<g.count;y++)d[T++]=m+y;m+=g.count});let x=new v.BufferGeometry;return x.setAttribute("position",new v.BufferAttribute(r,3)),x.setAttribute("normal",new v.BufferAttribute(i,3)),x.setAttribute("uv",new v.BufferAttribute(f,2)),x.setAttribute("color",new v.BufferAttribute(c,3)),x.setAttribute("aId",new v.BufferAttribute(p,1)),x.setIndex(new v.BufferAttribute(d,1)),x.computeBoundingSphere(),x.computeBoundingBox(),x.userData.nprBorder=e,x}var Zt=(o=0,e=0,t=0,a=0,r=0,i=0,f=[1,1,1])=>new v.Matrix4().compose(new v.Vector3(o,e,t),new v.Quaternion().setFromEuler(new v.Euler(r,a,i,"YXZ")),new v.Vector3(...f));var mt=Math.PI,eo=mt/2,U=(...o)=>new C.Vector3(...o),to=(o,e)=>{let t=new C.Group;return t.name=e,o.add(t),t};function vt(o,e,t,a,r=!1){let i=new C.Mesh(t,a);return i.castShadow=r,i.receiveShadow=!0,i.name=e,o.add(i),i}var Ue=(o,e,t,a,r,i=0,f=0,c=0,p)=>({geo:o,color:r,id:p,matrix:new C.Matrix4().makeRotationFromEuler(new C.Euler(i,f,c,"YXZ")).setPosition(e,t,a)});function xt(o,e,t,a,r,i,f=16777215,c=0){return Ue(c?new ht(a,r,i,1,c):new C.BoxGeometry(a,r,i),o,e,t,f)}var oo=(o,e,t,a,r,i,f=0,c=0,p=24)=>Ue(new C.CylinderGeometry(a,a,r,p),o,e,t,i,f,0,c);function gt(o,e,t,a=re(16777215,{vertexColors:!0,partId:!0}),r=!1,i=3){let f=Le(t,i);for(let c of t)c.geo.dispose();return vt(o,e,f,a,r)}function ro(o,{cx:e,cz:t,width:a,depth:r,thickness:i=.2,markWidth:f}){let c=t+r/2;return{base:gt(o,"Limestone plinth",[xt(e,-i/2-.022,t,a,i,r,16777215,.014)],Ve("stone",{color:14998214,ink:.72,lowEdge:1})),...wt(o,e,-i/2-.022,c,f)}}function wt(o,e,t,a,r){let i=document.createElement("canvas").getContext("2d");i.canvas.width=1536,i.canvas.height=160,i.font="600 118px Inter",i.textAlign="center",i.fillStyle="#2C2B2E";let f="DuetRight · West Seattle",c=i.measureText("D");i.fillText(f,768,121,1490);let p=r*160/1536,d=Fe(new C.CanvasTexture(i.canvas),r,p,{gran:0,mottle:0,cast:0});d.name="Maker",d.position.set(e,t,a+.002),o.add(d);let h=d.position.x-Math.min(i.measureText(f).width,1490)*r/3072;return{mark:d,measure(b){let m=d.position.y+(c.actualBoundingBoxAscent-41)*p/160,T=d.position.y-(41+c.actualBoundingBoxDescent)*p/160;d.updateWorldMatrix(!0,!1);let x=(M,H)=>b.toScreen(U(M-d.position.x,H-d.position.y,0).applyMatrix4(d.matrixWorld)),s=x(h,m),u=x(h,T),l=Math.hypot(s.x-u.x,s.y-u.y),E=p*118/160,g=x(h,T).y-x(h,T+E).y;return d.visible=l>=7&&g>=9.6,{cap:l,emPx:g,visible:d.visible,corners:[s,u,x(2*e-h,m),x(2*e-h,T)]}}}}function ao(o){let e=new Set;o.traverse(t=>{if(t.isInstancedMesh&&e.add(t),t.geometry&&e.add(t.geometry),t.material){e.add(t.material);let a=t.material.uniforms?.uMap?.value;a&&e.add(a)}});for(let t of e)t.dispose();return o.removeFromParent(),e.size}import*as W from"three";var Be=.02,io={back:(o=0)=>({out:[0,-1],has:e=>e.z<=o+.004}),left:(o=0)=>({out:[-1,0],has:e=>e.x<=o+.004}),right:o=>({out:[1,0],has:e=>e.x>=o-.004})};function Oe(o){if(!o?.uniforms?.uWash||o.userData.thin)return;o.userData.thin=!0,o.defines={...o.defines,NPR_MIST:1},o.uniforms.uMist={value:new W.Vector3(-10,-9,0)},o.needsUpdate=!0;let e=o.onBeforeRender;o.onBeforeRender=function(...t){e?.apply(this,t);let a=this.uniforms.uMist.value,r=t[4].userData.away||0;a.z!==r&&(a.z=r,this.uniformsNeedUpdate=!0)}}var yt=(o,e)=>{let t="";for(let a=o;a&&a!==e;a=a.parent)a.name&&(t=a.name+"/"+t);return t};function bt(o,e,t){let a=o.geometry,r=a.attributes.position,i=a.index,f=i?i.count:r.count,c=s=>i?i.getX(s):s,p=[...e.map(()=>[]),[]],d=new W.Vector3,h=new W.Vector3,b=a.attributes.aId,m=new Map;for(let s=0;s<f;s+=3){let u=b?b.getX(c(s)):s,l=m.get(u);l||m.set(u,l={sum:new W.Vector3,n:0,tri:[],box:new W.Box3}),d.set(0,0,0);for(let E=0;E<3;E++)d.add(h.fromBufferAttribute(r,c(s+E)));d.multiplyScalar(1/3),l.sum.add(d),l.n++,l.tri.push(s),l.box.expandByPoint(d)}let T=(s,u)=>{t.worldToLocal(s.applyMatrix4(o.matrixWorld));let l=e.findIndex(g=>g.has(s)),E=p[l<0?e.length:l];for(let g of u)E.push(c(g),c(g+1),c(g+2))};for(let s of m.values())if(s.box.max.x-s.box.min.x>.25&&s.box.max.z-s.box.min.z>.25)for(let u of s.tri){d.set(0,0,0);for(let l=0;l<3;l++)d.add(h.fromBufferAttribute(r,c(u+l)));T(d.multiplyScalar(1/3),[u])}else T(d.copy(s.sum).multiplyScalar(1/s.n),s.tri);let x=p.map((s,u)=>s.length?u:-1).filter(s=>s>=0);return x.length===1?[[o,x[0]]]:x.map((s,u)=>{let l=new W.BufferGeometry;for(let[M,H]of Object.entries(a.attributes))l.setAttribute(M,H);l.setIndex(p[s]),l.userData={...a.userData},l.boundingBox=null;let E=new W.Box3;for(let M of p[s])E.expandByPoint(h.fromBufferAttribute(r,M));if(l.boundingBox=E,l.boundingSphere=E.getBoundingSphere(new W.Sphere),l.computeBoundingBox=()=>{l.boundingBox=E},!u)return o.geometry=l,[o,s];let g=new W.Mesh(l,o.material);return g.name=o.name,g.castShadow=o.castShadow,g.receiveShadow=o.receiveShadow,g.renderOrder=o.renderOrder,g.visible=o.visible,o.userData.inside&&(g.userData.inside=!0),g.position.copy(o.position),g.quaternion.copy(o.quaternion),g.scale.copy(o.scale),o.parent.add(g),Object.defineProperty(g.userData,"preset",{get:()=>o.userData.preset,set:M=>{o.userData.preset=M}}),[g,s]})}function so({stage:o,model:e},{sides:t,hide:a,open:r,low:i,own:f={},from:c=0,keep:p}){let d=Object.keys(t),h=d.map(l=>t[l]),b=d.map(l=>({name:l,gone:[],shown:[],low:[],behind:!1,k:0,from:0,start:0}));e.updateMatrixWorld(!0);let m=[];e.traverse(l=>{l.isMesh&&m.push(l)});for(let l of m){let E=yt(l,e),g=d.findIndex(H=>f[H]?.test(E)),M=r?.test(E)?"shown":i?.test(E)?"low":a.test(E)||g>=0?"gone":0;if(M)for(let[H,_]of g>=0?[[l,g]]:bt(l,h,e))_<h.length&&b[_][M].push(H)}for(let l of b)for(let E of[...l.gone,...l.shown])Oe(E.material);let T=o.path==="direct",x=new W.Vector3,s=matchMedia("(prefers-reduced-motion: reduce)"),u=[];return{state:b,before(){for(let[l,E]of u)l.visible=E;u=[]},get behind(){return b.some(l=>l.behind)},after(l,E){if(E){let _=E.yaw*Math.PI/180,w=E.pitch*Math.PI/180;x.set(Math.sin(_)*Math.cos(w),Math.sin(w),Math.cos(_)*Math.cos(w))}else x.set(0,0,1).applyQuaternion(o.camera.quaternion);let g=E&&((E.yaw+180)%360+360)%360-180,M=E&&p&&g>=p[0]&&g<=p[1],H=!1;for(let[_,w]of b.entries()){let[y,N]=h[_].out,ae=x.x*y+x.z*N,ee=M?!1:w.behind?ae>c-Be:ae>c+Be;if(ee!==w.behind&&(w.behind=ee,w.from=w.k,w.start=s.matches||!w.seen?0:l,w.start||(w.k=+ee),o.shadowsDirty()),w.seen=!0,w.start){let z=Math.min(1,(l-w.start)/320),S=z*z*(3-2*z);w.k=w.from+(+w.behind-w.from)*S,z===1&&(w.start=0),H=!0,w.low.length&&o.shadowsDirty()}for(let z of w.low)z.scale.y=1-.9*w.k;for(let z of w.gone){Oe(z.material);let S=w.k;z.userData.away=S,(S>=1&&(T||!z.castShadow)||T&&S>.5)&&(u.push([z,z.visible]),z.visible=!1)}for(let z of w.shown)z.userData.away=0,w.k>0&&!z.visible&&(u.push([z,!1]),z.visible=!0,z.userData.away=1-w.k)}return H}}}function qe(o,e,{sweep:t=260,rate:a=44}={}){let r=()=>matchMedia("(prefers-reduced-motion: reduce)").matches,i=(s,u,l)=>Math.max(u,Math.min(l,s)),f=!1,c=0,p=0,d,h=0,b=0,m,T=()=>{p=0;let s=d;d=null,s?.()},x=()=>{c=0,m=null,p&&T()};o.onFrame(s=>{if(p){let u=Math.min(p,s*a*Math.min(1,.25+p/40,.25+(360-p)/40));p-=u,e(u),p<.001&&T()}else if(m){let u=Math.min(1,(performance.now()-m.start)/m.ms),l=u*u*(3-2*u);e(...m.by.map(E=>E*(l-m.k))),m.k=l,u===1&&(m=null)}else if(c&&!f)e(c*s),c*=Math.exp(-4.2*s),Math.abs(c)<2&&(c=0);else return!1;return o.dirty=!0,!0});for(let s of["pointerdown","keydown"])o.canvas.addEventListener(s,x);return{halt:x,get rolling(){return!!(p||c||m)},hold(s){f&&!s&&!r()&&performance.now()-h<60&&(c=i(b,-260,260)),f=s,b=0},pull(s){if(!f)return s;s*=i(t/o.width,t/765,t/325)/.18;let u=performance.now(),l=Math.max(8,u-h);return b=b*.6+s/l*400,h=u,s},glide(...s){x(),r()?e(...s):m={by:s,k:0,start:performance.now(),ms:500+Math.min(900,Math.abs(s[0])*7)},o.invalidate()},spin(s){return p?(x(),!1):(c=0,d=s,r()?(e(90),T(),o.invalidate(),!1):(p=360,o.invalidate(),!0))}}}import*as ue from"three";function je(o,e,t){let a=e.getBoundingClientRect();o.style.setProperty("--lift",a.height*.085+"px");let i=[...document.fonts].some(x=>x.family==="Inter"&&x.status==="loaded")&&document.fonts.check("760 64px Inter");o.toggleAttribute("data-measuring",innerWidth>=1025&&i);let f=t.getBoundingClientRect(),c=document.createRange();c.selectNodeContents(t);let p=c.getBoundingClientRect(),d=(Math.min(p.x,f.x)-a.x)/a.width,h=(Math.max(p.right,f.right)-a.x)/a.width,b=(Math.min(p.y,f.y)-a.y)/a.height,m=(Math.max(p.bottom,f.bottom)-a.y)/a.height;o.removeAttribute("data-measuring");let T=innerWidth>=1025&&i&&d>=.0399&&h<=.4001&&b>=.0649&&m<=.7651&&t.scrollWidth<=t.clientWidth+1;return{font:i,x0:d,x1:h,y0:b,y1:m,fits:T}}var le=o=>o*Math.PI/180,ce=(o,e,t)=>Math.max(e,Math.min(t,o));function Et(o,e){let t=o.map(r=>e?Math.min(r,10):r),a=Math.max(...t);return{deckle:t,amp:a,bleed:t.includes(0)?Math.ceil(1.45*a+7.25):0}}function Xe(o){let e=[];for(let t of[o.min.x,o.max.x])for(let a of[o.min.y,o.max.y])for(let r of[o.min.z,o.max.z])e.push(U(t,a,r));return e}function $e(o){let e=[];return o.updateMatrixWorld(),o.traverse(t=>{if(!t.geometry||t.userData.inside)return;t.isInstancedMesh?t.computeBoundingBox():t.geometry.computeBoundingBox();let a=t.isInstancedMesh?t.boundingBox:t.geometry.boundingBox;e.push(...Xe(a).map(r=>r.applyMatrix4(t.matrixWorld)))}),e}function ho(o,e,t,a,r){let i=a.querySelector(".sheet"),f=a.querySelector(".headline"),c=e.bounds?Xe(e.bounds):$e(t),p=e.sheetFrame&&$e(t),d=!!a.querySelector(".flagship"),h=o.camera,{yaw:b,pitch:m,fov:T,limits:x}=e.view,s=e.pivot||(d?U(1.3,1.03,.95):U(.75,1,.385)),u={yaw:b,pitch:m,zoom:1},l=x[1]-x[0]>=360,E=S=>((S+180)%360+360)%360-180,g=l&&qe(o,S=>{u.yaw+=S,y=!0}),M=!1,H={},_=!1,w=0,y=!0;function N(S){let{width:B,height:$}=o,{amp:X,bleed:Z,deckle:fe}=Et(e.edges||(d?[0,18,0,0]:[14,14,14,14]),innerWidth<=570);o.look.deckle.set(...fe),o.look.deckleScale=!1,o.look.deckleShape.set(X,6,4,1);let V=B-(d?2:1)*Z,G=$-(d?Z:0),de=r?.crop==="og",pe=d?Z:0,Ye=e.rect?.(V,G,r?.crop)||(d?[S?.45:.06,de?.03:.05,S?.98:.94,de?.96:.89]:[.045,(de?28:56)/G,.955,1-23/G]),[Re,he,Te,xe]=Ye,ge=$/(2*Math.tan(le(T)/2)),Q=U().copy(s),Je=e.shift?.()||0;h.rotation.set(-le(u.pitch),le(u.yaw),0,"YXZ");let we=new ue.Quaternion().copy(h.quaternion).invert(),ye=c.map(P=>U().subVectors(P,Q).applyQuaternion(we)),Me=l&&new ue.Quaternion().setFromEuler(new ue.Euler(-le(u.pitch),le(b),0,"YXZ")).invert(),Se=Me&&c.map(P=>U().subVectors(P,Q).applyQuaternion(Me));function ne(P,F=ye){let I=1/0,k=1/0,D=-1/0,L=-1/0;for(let Y of F){let Pe=ge/(P-Y.z),De=Y.x*Pe,_e=-Y.y*Pe;I=Math.min(I,De),D=Math.max(D,De),k=Math.min(k,_e),L=Math.max(L,_e)}return{x0:I,x1:D,y0:k,y1:L,width:D-I,height:L-k}}let ke=e.fill??(d?.9:.98);function be(P){let F=Math.max(...P.map(k=>k.z))+.6,I=90;for(let k=0;k<25;k++){let D=(F+I)*.5,L=ne(D,P);L.width>(Te-Re)*V*ke||L.height>(xe-he)*G*ke?F=D:I=D}return I}let He=Se&&E(u.yaw-b)?Math.max(be(ye),be(Se)):be(ye),et=He,O=He*(d&&!de?1.25:1)/u.zoom,me=e.sheetFrame?.(V,G,X),q;if(me){let P=p.map(k=>U().subVectors(k,Q).applyQuaternion(we)),{inset:F}=me,I=k=>k.width<=V-2*F&&k.height<=G-2*F;if(!I(ne(O,P))){let k=O,D=90;for(let L=0;L<24;L++){let Y=(k+D)/2;I(ne(Y,P))?D=Y:k=Y}O=D}q=ne(O,P)}let K=ne(O),te=(Re+Te)*V*.5-(K.x0+K.x1)*.5,oe=e.rect?(he+xe)*G*.5-(K.y0+K.y1)*.5:Math.max(he*G-K.y0,(he+xe)*G*.5-(K.y0+K.y1)*.5),ze;if(me){let{inset:P,datum:F,anchor:I,inner:k}=me;if(F){let D=U().subVectors(F,Q).applyQuaternion(we);te=I[0]*V-D.x*ge/(O-D.z),oe=I[1]*G+D.y*ge/(O-D.z)}te=ce(te,P-q.x0,V-P-q.x1),oe=ce(oe,P-q.y0,G-P-q.y1),ze=[te+q.x0,oe+q.y0,V-te-q.x1,G-oe-q.y1].map(D=>D-k)}Q.x+=Je,h.position.set(0,0,O).applyQuaternion(h.quaternion).add(Q),h.fov=T,h.updateProjectionMatrix(),h.projectionMatrix.elements[8]=1-2*(pe+te)/B,h.projectionMatrix.elements[9]=2*(pe+oe)/$-1,h.projectionMatrixInverse.copy(h.projectionMatrix).invert(),h.updateMatrixWorld(),e.world&&(e.world.fitted||(e.world.fit(h,{pivot:s}),e.world.fitted=!0),e.world.update(h));let j={x0:1,x1:0,y0:1,y1:0};for(let P of c){let F=o.toScreen(P),I=(F.x-pe)/V,k=(F.y-pe)/G;j.x0=Math.min(j.x0,I),j.x1=Math.max(j.x1,I),j.y0=Math.min(j.y0,k),j.y1=Math.max(j.y1,k)}return{...e.project(Z,V,G,S),bounds:j,margins:ze,bleed:Z,deckle:fe,fitDistance:et,dist:O,pose:{...u,fov:T,target:Q.toArray()},width:V,height:G}}let ae={...u},ee;function z(){let S=d&&y&&!_;S&&(H=je(a,i,f),M=H.fits&&!!e.world.isReady&&r?.crop!=="og",w++,y=!1);let B=N(M);return M&&!(({bounds:X,source:Z,painting:fe})=>fe&&Z<=459&&X.x0>=.45&&X.x1<=.98&&X.y0>=.05&&X.y1<=.89)(B)&&(S?(M=!1,B=N(!1)):(Object.assign(u,ae),B=N(!0))),S&&a.toggleAttribute("data-overlay",M),ae={...u},ee={...B,overlay:M,checks:w,text:H},ee}return{render:z,angles:u,roll:g,request:()=>{y=!0},setDrag:S=>{_=S,g&&g.hold(S)},move(S,B,$){e.stopTravel?.(),u.yaw=l?u.yaw+g.pull(S):ce(u.yaw+S,...x),u.pitch=ce(u.pitch+B,x[2],x[3]),$&&(u.zoom=ce(u.zoom+$,x[4],x[5]))},reset(){g&&g.halt(),Object.assign(u,{yaw:b,pitch:m,zoom:1})},get changed(){return(l?Math.abs(E(u.yaw-b))>.01:u.yaw!==b)||u.pitch!==m||u.zoom!==1}}}import*as R from"three";import{RoomEnvironment as Rt}from"three/addons/RoomEnvironment.js";import{RoundedBoxGeometry as Tt}from"three/addons/RoundedBoxGeometry.js";var Ze=o=>window.matchMedia(o).matches,Mt=new URLSearchParams(location.search);function St(){let o=Mt.get("q");if(o==="low"||o==="mid"||o==="high")return o;let e=Ze("(max-width: 760px)"),t=Ze("(pointer: coarse)"),a=navigator.hardwareConcurrency||4,r=navigator.deviceMemory||8;return a<=2||r<=2?"low":e||t||a<=4||r<=4?"mid":"high"}function kt(){document.documentElement.classList.add("no-webgl")}var Ht=.6,zt=3840*2160;var Qe=class{constructor(e,t={}){this.canvas=e,this.tier=t.tier||St();let a=t.dprCaps||{high:2,mid:1.5,low:1};this.dprMax=a[this.tier]??1,this.dpr=Math.min(window.devicePixelRatio||1,this.dprMax);let r=new R.WebGLRenderer({canvas:e,antialias:t.antialias??this.tier!=="low",alpha:!0,powerPreference:"high-performance"});r.setPixelRatio(this.dpr),r.setClearColor(0,0),r.outputColorSpace=R.SRGBColorSpace,r.toneMapping=t.toneMapping??R.NeutralToneMapping,r.toneMappingExposure=t.exposure??1,r.shadowMap.enabled=t.shadows!==!1&&this.tier!=="low",r.shadowMap.type=R.PCFSoftShadowMap,t.shadowAutoUpdate===!1&&(r.shadowMap.autoUpdate=!1,r.shadowMap.needsUpdate=!0),t.infoAutoReset===!1&&(r.info.autoReset=!1),this.renderer=r,this.scene=new R.Scene,this.camera=new R.PerspectiveCamera(t.fov||35,1,t.near||.05,t.far||200),t.env!==!1&&(this._makeEnv(),this.scene.environmentIntensity=t.envIntensity??.55),this.updaters=[],this.visible=!0,this.pageVisible=!document.hidden,this.dirty=!0,this.running=!1,this.time=0,this.slowFrames=0,this.io=new IntersectionObserver(i=>{for(let f of i)this.visible=f.isIntersecting;this.visible&&this.invalidate()},{rootMargin:"120px"}),this.io.observe(e),this._onVisibility=()=>{this.pageVisible=!document.hidden,this.pageVisible&&this.invalidate()},document.addEventListener("visibilitychange",this._onVisibility),this.ro=new ResizeObserver(()=>this.resize()),this.ro.observe(e),this._tick=this._tick.bind(this),this.contextLost=!1,this._onLost=i=>this._lost(i),this._onRestored=()=>this._back(),e.addEventListener("webglcontextlost",this._onLost,!1),e.addEventListener("webglcontextrestored",this._onRestored,!1),this.resize()}_makeEnv(){let e=new R.PMREMGenerator(this.renderer);this._envRT=e.fromScene(new Rt,.04),this.scene.environment=this._envRT.texture,e.dispose()}_lost(e){if(this.disposed||(e&&e.preventDefault&&e.preventDefault(),this.contextLost))return;this.contextLost=!0,this.running=!1;let t=this.canvas.closest(".stage"),a=this.canvas.closest(".stage-section"),r=window.DR,i=!!(t&&r&&r.useStills&&document.body&&document.body.classList.contains("v2")&&this.canvas.classList.contains("stage-canvas"));if(i||console.warn("[kit] WebGL context lost: the 3D stopped, showing the still picture instead"),this._lostUI=null,t&&r&&r.useStills){let f=i?this.degraded>=2:t.classList.contains("use-stills");r.useStills(t);let c=t.querySelector(".stage-still");c&&c.hidden&&c.getAttribute("src")&&(c.hidden=!1),this._lostUI={st:t,had:f}}else if(a){let f=a.classList.contains("ctx-lost");a.classList.add("ctx-lost"),this._lostUI={sec:a,had:f}}else kt(),this._lostUI={doc:!0}}_back(){if(this.disposed||!this.contextLost)return;try{this._envRT&&this._makeEnv(),this._restored()}catch(a){console.warn("[kit] the WebGL context came back but the scene could not be rebuilt; the still stays",a);return}this.contextLost=!1;let e=this._lostUI||{};this._lostUI=null;let t=document.documentElement;if(e.st&&!e.had){e.st.classList.remove("use-stills");let a=e.st.querySelector(".stage-still");a&&!t.classList.contains("no-webgl")&&(a.hidden=!0),document.querySelector(".stage.use-stills")||t.classList.remove("dr-stills")}e.sec&&!e.had&&e.sec.classList.remove("ctx-lost"),e.doc&&t.classList.remove("no-webgl"),this.resize()}_restored(){}resize(){let e=Math.max(1,this.canvas.clientWidth),t=Math.max(1,this.canvas.clientHeight);if(!this.dprFixed){let a=Math.max(1,Math.sqrt(zt/(e*t))),r=Math.min(this.dprWant??this.dpr,a);this.dprWant===void 0&&(this.dprWant=this.dpr),Math.abs(r-this.dpr)>.01&&(this.dpr=r,this.renderer.setPixelRatio(r))}this.renderer.setSize(e,t,!1),this.width=e,this.height=t,this._sized(e,t),this.camera.aspect=e/t,this.camera.updateProjectionMatrix(),this.onResize&&this.onResize(e,t),this.invalidate()}_sized(){}draw(){this.renderer.render(this.scene,this.camera)}onFrame(e){return this.updaters.push(e),()=>{let t=this.updaters.indexOf(e);t>=0&&this.updaters.splice(t,1)}}dispose(){this.disposed||(this.disposed=!0,this.canvas.removeEventListener("webglcontextlost",this._onLost,!1),this.canvas.removeEventListener("webglcontextrestored",this._onRestored,!1),this.io.disconnect(),this.ro.disconnect(),document.removeEventListener("visibilitychange",this._onVisibility),this.updaters.length=0,this.onResize=null,this.renderer.dispose())}invalidate(){this.dirty=!0,!this.running&&this.visible&&this.pageVisible&&!this.disposed&&!this.contextLost&&(this.running=!0,this.last=performance.now(),requestAnimationFrame(this._tick))}_tick(e){if(!this.visible||!this.pageVisible||this.disposed||this.contextLost){this.running=!1;return}let t=Math.min(.05,Math.max(1e-4,(e-this.last)/1e3)),a=t*Ht;this.last=e,this.time+=a;let r=!1;for(let i of this.updaters)i(a,this.time)&&(r=!0);if(this.disposed){this.running=!1;return}(r||this.dirty)&&(this.draw(),this.dirty=!1,this._adapt(t,r)),r?requestAnimationFrame(this._tick):this.running=!1}renderNow(e=90){if(!(this.contextLost||this.disposed)){for(let t=0;t<e;t++){this.time+=1/60;for(let a of this.updaters)a(1/60,this.time)}this.draw(),this.dirty=!1}}_adapt(e,t){t&&(e>1/38?this.slowFrames++:this.slowFrames=Math.max(0,this.slowFrames-1),this.slowFrames>45&&this.dpr>1&&(this.dpr=Math.max(1,this.dpr-.25),this.dprWant=this.dpr,this.renderer.setPixelRatio(this.dpr),this.renderer.setSize(this.width,this.height,!1),this._sized(this.width,this.height),this.slowFrames=0))}},Ke=new Map;function go(o,e,t,a=.015,r=3){let i=Math.max(5e-4,Math.min(a,Math.min(o,e,t)/2-5e-4)),f=[o,e,t,i,r].map(p=>+(+p).toFixed(4)).join(","),c=Ke.get(f);return c||(c=new Tt(o,e,t,r,i),Ke.set(f,c)),c}var wo=new R.TextureLoader;export{R as a,Qe as b,go as c,J as d,A as e,Dt as f,_t as g,re as h,ut as i,At as j,ft as k,Ve as l,Ae as m,Le as n,Zt as o,eo as p,U as q,to as r,vt as s,Ue as t,xt as u,oo as v,gt as w,ro as x,ao as y,io as z,so as A,qe as B,ce as C,ho as D};
