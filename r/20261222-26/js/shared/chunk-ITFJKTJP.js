import*as i from"three";var j=o=>new i.Vector3((o>>16&255)/255,(o>>8&255)/255,(o&255)/255),_={uNoise:{value:null},uRes:{value:new i.Vector2(2,2)},uDpr:{value:1},uDirect:{value:0},uPaper:{value:j(16776698)},uInk:{value:j(2894638)},uInkAlpha:{value:.7},uLightDir:{value:new i.Vector3(-.25,.85,.46).normalize()},uGlaze1:{value:new i.Vector3(.905,.915,.91)},uGlaze2:{value:new i.Vector3(.87,.89,.9)},uGlazeS:{value:new i.Vector3(.76,.8,.82)},uSkyTint:{value:new i.Vector3(.965,.99,1)},uGroundTint:{value:new i.Vector3(1,.985,.94)},uHazeColor:{value:j(15133927)},uHaze:{value:new i.Vector2(15,60)},uGrain:{value:.012},uDeckle:{value:new i.Vector4(14,14,14,14)},uDeckleShape:{value:new i.Vector4(26,80,5,1)},uWashAll:{value:1},uWashSweep:{value:.6},uSunInv:{value:1/18},uMist:{value:new i.Vector3(9,10,1)}},ne=`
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
`;function Ve(){let o=new i.BufferGeometry;return o.setAttribute("position",new i.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),o}var st=`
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
`;function lt(o,e=256){let t=new i.WebGLRenderTarget(e,e,{type:i.UnsignedByteType,format:i.RGBAFormat,depthBuffer:!1,wrapS:i.RepeatWrapping,wrapT:i.RepeatWrapping,minFilter:i.LinearMipmapLinearFilter,magFilter:i.LinearFilter,generateMipmaps:!0});return Oe(o,t)}function Oe(o,e){let t=new i.ShaderMaterial({vertexShader:Ue,fragmentShader:st,depthTest:!1,depthWrite:!1,blending:i.NoBlending}),n=new i.Scene,r=new i.Mesh(Ve(),t);r.frustumCulled=!1,n.add(r);let l=o.getRenderTarget();return o.setRenderTarget(e),o.render(n,new i.Camera),o.setRenderTarget(l),t.dispose(),r.geometry.dispose(),e}var ye={mrt:!1,direct:!1},Me=new Set,Yt=30;function Be(o){let e=ye.mrt?1:void 0;o.defines.NPR_MRT!==e&&(e?o.defines.NPR_MRT=1:delete o.defines.NPR_MRT,o.needsUpdate=!0)}function pe(o){return o.defines||(o.defines={}),Me.has(o)||(Me.add(o),o.addEventListener("dispose",()=>Me.delete(o))),Be(o),o.toneMapped=!1,o}function ct(){for(let o of Me)Be(o)}var ut=`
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
`,ft=`
#include <common>
#include <packing>
uniform bool receiveShadow;
#include <shadowmap_pars_fragment>
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${ne}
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
`,dt=0,ze=new WeakMap;function pt(o){let e=o.userData.nprSeed;if(e&&typeof e.x=="number"&&typeof e.y=="number"&&typeof e.z=="number")return e;let t=ze.get(o);return t||(t=new i.Vector3().setFromMatrixPosition(o.matrixWorld),ze.set(o,t)),t}function Jt(o){return o.updateWorldMatrix(!0,!0),o.traverse(e=>{e.isMesh&&ze.set(e,new i.Vector3().setFromMatrixPosition(e.matrixWorld))}),o}function ht(o){let e=o.userData.nprBorder;if(e===void 0){let t=o.type;e=t==="BoxGeometry"||t==="PlaneGeometry"||t==="RoundedBoxGeometry"?3:t==="CylinderGeometry"||t==="ConeGeometry"?2:0,o.userData.nprBorder=e}return e}function mt(o){o.premultiplyAlpha&&o.colorSpace===i.NoColorSpace||(o.premultiplyAlpha=!0,o.colorSpace=i.NoColorSpace,o.image&&(o.needsUpdate=!0))}function ie(o,e={}){let t=e.map||null,n=!!(t&&e.mapAlpha),r=!!e.transparent||e.opacity!==void 0&&e.opacity<1||!!e.ground||n,l={};r&&(l.NPR_BLEND=1),t&&(l.NPR_MAP=1,n?(l.NPR_MAP_ALPHA=1,mt(t)):t.colorSpace===i.SRGBColorSpace&&(l.NPR_MAP_SRGB=1)),e.partId&&(l.NPR_PART_ID=1),e.tint==="linear"&&(l.NPR_TINT_LINEAR=1),e.flat&&(l.NPR_FLAT=1),e.mist&&(l.NPR_MIST=1);let a=e.hatch||null,c;if(e.edge)c=new i.Vector4(e.edge[0],e.edge[1]??1,e.edge[2]??1,0);else{let P=e.lowEdge??(r?0:1.2),y=Array.isArray(P)?P:[P*1.35,1,1];c=P?new i.Vector4(y[0],y[1]??1,y[2]??1,1):new i.Vector4(0,0,0,0)}let u=e.mapRepeat?[e.mapRepeat[0],e.mapRepeat[1],0,0]:t?[t.repeat.x,t.repeat.y,t.offset.x,t.offset.y]:[1,1,0,0],f=e.bands||[.19,.4],x={...i.UniformsUtils.clone(i.UniformsLib.lights),..._,uColor:{value:j(o)},uOpacity:{value:e.opacity??1},uMap:{value:t},uMapXf:{value:new i.Vector4(...u)},uTex:{value:new i.Vector4(e.gran??.6,e.mottle??.6,e.pool??.7,e.gaps??.5)},uTex2:{value:new i.Vector4(e.scale??.5,e.settle??.5,e.bleed??.6,e.haze??1)},uStreak:{value:new i.Vector2(...e.streak||[1,1])},uDrip:{value:new i.Vector2(...e.drip||[.37,.37])},uShade:{value:new i.Vector4(f[0],f[1],e.soft??.03,e.cast??1)},uShadowWob:{value:e.shadowWob??.1},uInkW:{value:e.ink??1},uGlow:{value:e.glow?new i.Vector4(...j(e.glow[0]).toArray(),e.glow[1]):new i.Vector4(0,0,0,0)},uWash:{value:e.wash??1},uBorder:{value:new i.Vector2(1,1)},uEdge:{value:c},uErode:{value:e.erode??0},uGround:{value:e.ground?new i.Vector4(e.ground[0],e.ground[1],1,e.ground[2]??.1):new i.Vector4(1,1,0,.1)},uGroundWob:{value:e.groundWobble??.5},uGroundCut:{value:new i.Vector3(9,1,0)},uHatchA:{value:new i.Vector3(...a?a.axis:[0,0,0])},uHatchB:{value:new i.Vector3(...a&&a.axis2?a.axis2:[0,0,0])},uHatch:{value:a?new i.Vector4(a.perUnit??8,a.alpha??.3,a.width??.9,a.wobble??.25):new i.Vector4(0,0,0,0)},uHatchUv:{value:new i.Vector4(...e.hatchUv||[0,0,0,.8])},uSheen:{value:e.sheen??0},uRim:{value:new i.Vector2(...e.rim||[0,0])},uId:{value:e.id!==void 0?e.id*.6180339:++dt*.6180339},uIdHash:{value:e.id!==void 0?0:1},uSeed:{value:new i.Vector3}},w=new i.ShaderMaterial({uniforms:x,defines:l,vertexShader:ut,fragmentShader:ft,lights:!0,transparent:r,depthWrite:e.depthWrite??!r,side:e.side??i.FrontSide,vertexColors:!!e.vertexColors});r&&w.side===i.DoubleSide&&(w.forceSinglePass=!0),e.polygonOffset&&(w.polygonOffset=!0,w.polygonOffsetFactor=-2,w.polygonOffsetUnits=-2),w.userData.npr=!0;let m=x.uWash.value,A=e.border===void 0?-1:e.border===!0?3:e.border===!1?0:e.border,g=x.uIdHash.value>0,R=3;return w.onBeforeRender=function(P,y,W,z,I){let E=I.userData.wash??m,M=A>=0?A:ht(z),$=this.uniforms,h=$.uSeed.value,B=g?pt(I):h;($.uWash.value!==E||R!==M||h.x!==B.x||h.y!==B.y||h.z!==B.z)&&($.uWash.value=E,R=M,$.uBorder.value.set(M&1,M>>1&1),h.set(B.x,B.y,B.z),this.uniformsNeedUpdate=!0)},pe(w)}function vt(o,e){o.traverse(t=>{t.isMesh&&(t.userData.wash=e)})}function eo(o={}){let{color:e=10205878,...t}=o;return ie(e,{opacity:.2,transparent:!0,edge:[3.2,1,1.2],rim:[12,.45],sheen:.5,mottle:.9,gran:.3,scale:.8,streak:[2,.5],pool:1,gaps:0,cast:.4,...t})}function xt(o,e=1,t=1,n={}){let{alpha:r=!0,color:l=16777215,order:a=4,...c}=n,u=ie(l,{map:o,mapAlpha:r,ink:0,pool:0,gaps:0,gran:.5,mottle:.3,scale:.6,settle:0,bleed:.3,lowEdge:0,polygonOffset:!0,...c}),f=new i.Mesh(new i.PlaneGeometry(e,t),u);return f.receiveShadow=!0,f.renderOrder=a,f}var gt={microcement:{color:12168598,mottle:1.3,gran:.8,scale:.3,streak:[1,.5],drip:[2.3,.3],pool:.8,gaps:.5,settle:1.1,bleed:1.5},floorTile:{color:14275266,mottle:.8,gran:.6,scale:.4,pool:.6,gaps:.4,settle:0,hatch:{axis:[1,0,0],axis2:[0,0,1],perUnit:1/.6,alpha:.3,width:.8,wobble:.02}},oak:{color:11831890,mottle:1,gran:.6,scale:.9,streak:[.3,2.6],drip:[.25,1.4],pool:.8,gaps:.5,hatch:{axis:[0,1,0],perUnit:22,alpha:.2,width:.7,wobble:1.6}},stone:{color:13617079,mottle:.8,gran:.8,scale:.8,pool:.6,gaps:.6},black:{color:4012600,mottle:.6,gran:.5,scale:2,pool:.3,gaps:.4},mirror:{color:13227730,mottle:1.2,gran:.4,scale:.9,streak:[2.4,.5],pool:.7,gaps:.2,bleed:1.6,settle:.4,ink:.6},teal:{color:3108210,mottle:1.3,gran:1,scale:1,pool:1,gaps:.9,settle:0,bleed:1.2},tealSmall:{color:2842467,mottle:.9,gran:.8,scale:3,pool:.4,gaps:.6},lamp:{color:16509368,glow:[16309399,.9],gran:.2,mottle:.2},litWindow:{color:16172131,glow:[15906640,.75],gran:.5,mottle:1,scale:1.5,haze:.2,pool:.8},siding:{color:10196365,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,1,0],perUnit:5.2,alpha:.42,width:.7,wobble:.14}},roof:{color:9078143,mottle:1.2,gran:.8,scale:.4,streak:[.4,1.8],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,0,1],perUnit:3.6,alpha:.36,width:.7,wobble:.1}},trim:{color:15986916,mottle:.9,gran:.8,scale:.9,pool:.7,gaps:.7,haze:.4},porcelain:{color:16184558,mottle:.5,gran:.4,scale:1.4,pool:.5,gaps:.2,bleed:.5,settle:.8},almond:{color:15129282,mottle:.8,gran:.6,scale:1.2,pool:.6,gaps:.3,bleed:.8,settle:.8},chrome:{color:12963793,mottle:1,gran:.3,scale:2.4,streak:[2.2,.5],pool:.4,gaps:.6,bleed:1.4},brass:{color:12885066,mottle:.9,gran:.5,scale:2.4,pool:.4,gaps:.4,bleed:1},lumber:{color:14928022,mottle:.9,gran:.6,scale:1.2,streak:[.3,2.6],drip:[.25,1.4],pool:.7,gaps:.5,hatch:{axis:[1,0,1],perUnit:26,alpha:.14,width:.6,wobble:1.8}},backer:{color:11907752,mottle:1,gran:1,scale:.6,pool:.6,gaps:.5},membrane:{color:15633221,mottle:1.2,gran:.9,scale:.7,streak:[1,.5],pool:.8,gaps:.5,bleed:1},grout:{color:13221038,mottle:.7,gran:.9,scale:.8,pool:.3,gaps:.2},wallTile:{color:15260108,mottle:.7,gran:.5,scale:2.2,pool:.9,gaps:.3,settle:.6,ink:.45},pex:{color:13780282,mottle:.6,gran:.4,scale:3,pool:0,gaps:0},leaf:{color:8231548,mottle:1.2,gran:.8,scale:6,pool:0,gaps:0,bleed:1.6,ink:.5},fabric:{color:3108210,mottle:1.3,gran:1,scale:2.4,pool:.8,gaps:.6,settle:.6,bleed:1.2},skin:{color:14198402,mottle:.7,gran:.4,scale:3,pool:0,gaps:0,bleed:.8,soft:.06},cloth:{color:3356218,mottle:1,gran:.7,scale:2.6,pool:0,gaps:.3,bleed:1,soft:.05},fur:{color:15855076,mottle:.9,gran:.9,scale:4,pool:0,gaps:0,bleed:.8,soft:.07},vanPaint:{color:8224900,mottle:1.1,gran:.6,scale:.45,streak:[2.2,.6],drip:[.4,.9],pool:0,gaps:0,settle:.6,bleed:1.2},darkSiding:{color:3882303,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.6,hatch:{axis:[1,0,1],perUnit:4.2,alpha:.5,width:.8,wobble:.1}},rubber:{color:3092015,mottle:.7,gran:.7,scale:2,pool:0,gaps:.3},lawn:{color:10135672,mottle:1.2,gran:.9,scale:.25,pool:0,gaps:.2,bleed:1.4}};function wt(o,e={}){let t=gt[o];if(!t)throw new Error(`npr.surface: no surface called "${o}"`);let{color:n,...r}={...t,...e};return ie(n,r)}var to=new i.Color;function qe(o,e,t=.7){let n=new i.ShaderMaterial({uniforms:{..._,uColor:{value:j(o)},uOpacity:{value:t},uWash:{value:1}},defines:{},transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2,vertexShader:"varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",fragmentShader:`
      #ifdef NPR_MRT
      layout(location = 1) out highp vec4 gInk;
      #endif
      ${ne}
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
      }`});n.onBeforeRender=function(l,a,c,u,f){let x=f.userData.wash??1;this.uniforms.uWash.value!==x&&(this.uniforms.uWash.value=x,this.uniformsNeedUpdate=!0)},pe(n);let r=new i.Mesh(new i.PlaneGeometry(e*2,e*2),n);return r.renderOrder=5,r}var oo=`
${ne}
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
`;var yt=`
uniform sampler2D tColor;
uniform sampler2D tInk;
#ifdef NPR_DEPTH_EDGES
uniform sampler2D tDepth;
uniform vec2 uNearFar;
#endif
${ne}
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
`,Le=class{constructor(e,t={}){if(this.renderer=e,this.mode=t.mode||"post",this.samples=t.samples??0,this.depthEdges=!!t.depthEdges,ye.direct=this.mode!=="post",this.mode==="post"&&!ye.mrt&&(ye.mrt=!0,ct()),this.noiseRT=lt(e,256),this.noise=this.noiseRT.texture,_.uNoise.value=this.noise,_.uDirect.value=ye.direct?1:0,this.look={deckle:new i.Vector4(14,14,14,14),deckleShape:new i.Vector4(26,80,5,1),deckleScale:!0,washAll:1,lightDir:new i.Vector3(-.25,.85,.46).normalize()},this.deckleK=1,this.rt=null,this.clearInk=new Float32Array([.5,.5,0,0]),this.paperClear=new i.Color,this.size=new i.Vector2(2,2),this.dpr=1,this.line=[t.lineWidth??1.15,t.wobble??1.5],this.mode==="post"){this.mat=new i.ShaderMaterial({uniforms:{..._,tColor:{value:null},tInk:{value:null},tDepth:{value:null},uNearFar:{value:new i.Vector2(.1,100)},uLine:{value:new i.Vector4(this.line[0],this.line[1],t.lifts??.7,t.crease??.72)},uPost:{value:new i.Vector4(t.pooling??.16,t.poolRadius??2.6,t.colorWobble??.6,1)}},defines:this.depthEdges?{NPR_DEPTH_EDGES:1}:{},vertexShader:Ue,fragmentShader:yt,depthTest:!1,depthWrite:!1,blending:i.NoBlending}),this.mat.toneMapped=!1,this.fsScene=new i.Scene;let n=new i.Mesh(Ve(),this.mat);n.frustumCulled=!1,this.fsScene.add(n),this.fsCam=new i.Camera}}setSize(e,t,n,r){if(this.size.set(e,t),this.dpr=n,_.uRes.value.set(e,t),_.uDpr.value=n,r&&(this.deckleK=Math.min(1,Math.max(.4,r/820))),this.mode!=="post")return;if(r){let a=Math.min(1,Math.max(.72,r/820)),c=this.mat.uniforms.uLine.value;c.x=this.line[0]*a,c.y=this.line[1]*a}this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose());let l=this.depthEdges?new i.DepthTexture(e,t):null;this.rt=new i.WebGLRenderTarget(e,t,{count:2,samples:this.samples,depthBuffer:!0,depthTexture:l,type:i.UnsignedByteType,format:i.RGBAFormat,minFilter:i.LinearFilter,magFilter:i.LinearFilter,generateMipmaps:!1}),this.mat.uniforms.tColor.value=this.rt.textures[0],this.mat.uniforms.tInk.value=this.rt.textures[1],this.mat.uniforms.tDepth.value=l}setInk(e){this.mat&&(this.mat.uniforms.uPost.value.w=e)}setPooling(e){this.mat&&(this.mat.uniforms.uPost.value.x=e)}render(e,t,n){let r=this.renderer;_.uNoise.value=this.noise,_.uRes.value.copy(this.size),_.uDpr.value=this.dpr,_.uDirect.value=this.mode==="post"?0:1;let l=this.look,a=l.deckleScale?this.deckleK:1;if(_.uDeckle.value.copy(l.deckle),_.uDeckleShape.value.set(l.deckleShape.x*a,l.deckleShape.y*a,l.deckleShape.z,l.deckleShape.w),_.uWashAll.value=l.washAll,_.uLightDir.value.copy(l.lightDir),r.info.reset(),r.autoClear=!1,this.mode==="post"){let c=_.uPaper.value;this.paperClear.setRGB(c.x,c.y,c.z),r.setRenderTarget(this.rt),r.setClearColor(this.paperClear,1),r.clear(!0,!0,!1);let u=r.getContext();u.clearBufferfv(u.COLOR,1,this.clearInk),r.render(e,t),r.setRenderTarget(null),r.setClearColor(0,0),r.clear(!0,!0,!1),this.mat.uniforms.uNearFar.value.set(t.near,t.far),r.render(this.fsScene,this.fsCam)}else r.setRenderTarget(null),r.setClearColor(0,0),r.clear(!0,!0,!1),r.render(e,t);n&&n.children.length&&(r.clearDepth(),r.render(n,t))}restore(){this.noiseRT&&Oe(this.renderer,this.noiseRT)}dispose(){this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose(),this.rt=null),this.noiseRT&&(this.noiseRT.dispose(),this.noiseRT=null),_.uNoise.value===this.noise&&(_.uNoise.value=null),this.mat&&(this.mat.dispose(),this.fsScene.children[0].geometry.dispose(),this.mat=null)}};import*as s from"three";var Qe=1600/687,Et=.795,bt=16776435,Rt=new s.TextureLoader;function Tt(o,e,t){let n=Rt.load(o,e,void 0,t);return n.colorSpace=s.NoColorSpace,n.anisotropy=4,n.generateMipmaps=!0,n.minFilter=s.LinearMipmapLinearFilter,n}var Mt=`
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${ne}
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
`;function je(o,e={}){let t=e.key===!1?null:e.key||[.5,.93],n=[0,1,2].map(a=>new s.Vector4(...e.solid&&e.solid[a]||[2,2,2,2])),r=new s.ShaderMaterial({uniforms:{..._,uArt:{value:o},uRect:{value:new s.Vector4(...e.rect||[0,0,1,1])},uKey:{value:new s.Vector4(t?t[0]:0,t?t[1]:1,t?1:0,e.glaze===!1?0:1)},uPale:{value:new s.Vector4(...e.pale||[2,2,2,2])},uPaleKey:{value:new s.Vector3(...e.paleKey||[.27,.4],e.pale?1:0)},uGate:{value:new s.Vector4(...e.clearAbove||[-1,.01],...e.solidBelow||[3,.01])},uSolid:{value:n},uFeather:{value:new s.Vector4(...e.feather||[0,0,0,0])},uFx:{value:new s.Vector4(e.opacity??1,e.fade??0,e.final?1:0,e.wobble??.04)},uArtPaper:{value:j(e.paper??bt)}},defines:{},vertexShader:"varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",fragmentShader:Mt,transparent:!0,premultipliedAlpha:!0,depthWrite:!1,depthTest:!e.final});r.toneMapped=!1,e.final||pe(r);let l=new s.Mesh(Ye(),r);return l.userData.piece={rect:e.rect||[0,0,1,1],dist:e.dist??30,grow:e.grow??1,shift:e.shift||[0,0],feather:e.feather||[0,0,0,0]},l.renderOrder=e.order??-20,l.frustumCulled=!1,l}var $e=null;function Ye(){return $e||($e=new s.PlaneGeometry(1,1))}function St(o,e,t={}){let n=t.aspect??Qe,r=2*Math.max(t.cover??1.08,(t.minHeight??.5)*n/o),l=r*o/n,a=t.focusU??.5,c=t.focusX??0;return{x0:c-a*r,yTop:e+(t.horizonV??Et)*l,w:r,h:l,horizonNdc:e,focusX:c}}var Ht=new s.Vector3;var be=new s.Quaternion,Je=new s.Vector3;function Xe(o,e,t,n,r,l,a){let c=e.projectionMatrix.elements;o.position.set(a*(t+c[8])/c[0],a*(n+c[9])/c[5],-a).applyMatrix4(e.matrixWorld),e.matrixWorld.decompose(Ht,be,Je),o.quaternion.copy(be),o.scale.set(2*r*a/c[0],2*l*a/c[5],1),o.updateMatrixWorld()}function kt(o,e,t,n,r=.04,l=0){let a=o.userData.piece.rect,c=n*((a[2]-a[0])*Qe)/(a[3]-a[1]);return o.position.set(e,l+n/2-r,t),o.quaternion.identity(),o.scale.set(c,n,1),o.userData.stand=!0,o}function Pt(o,e={}){let t=tt(e.seed??7),n=e.y??0,r=[],l=[],a=[],c=[];for(let w of o){let m=w.n??3+Math.floor(t()*4);for(let A=0;A<m;A++){let g=(m>1?A/(m-1)-.5:0)*1.5+(t()-.5)*.5,R=w.s*(.55+t()*.75),P=w.x+(t()-.5)*w.s*.4,y=w.z+(t()-.5)*w.s*.3,W=3,z=r.length/3;for(let I=0;I<=W;I++){let E=I/W,M=P+Math.sin(g)*R*E*E*.9,$=n+R*E*(1-.3*E*Math.abs(g));r.push(M,$,y,M,$,y),l.push(-1,1),a.push(E,E)}for(let I=0;I<W;I++){let E=z+I*2;c.push(E,E+1,E+2,E+1,E+3,E+2)}}}let u=new s.BufferGeometry;u.setAttribute("position",new s.Float32BufferAttribute(r,3)),u.setAttribute("aSide",new s.Float32BufferAttribute(l,1)),u.setAttribute("aT",new s.Float32BufferAttribute(a,1)),u.setIndex(c);let f=new s.ShaderMaterial({uniforms:{..._,uColor:{value:j(e.color??3883060)},uOpacity:{value:e.opacity??.6},uWidth:{value:e.width??1.5},uFade:et},defines:{},transparent:!0,depthWrite:!1,side:s.DoubleSide,vertexShader:`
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
      ${ne}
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
      }`});pe(f);let x=new s.Mesh(u,f);return x.frustumCulled=!1,x.renderOrder=e.order??-6,x}var et={value:new s.Vector2(16,36)};function zt(o,e={}){let t=new s.ShaderMaterial({uniforms:{..._,uColor:{value:j(e.color??5200453)},uOpacity:{value:e.opacity??.45}},defines:{},transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1,vertexShader:`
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
      ${ne}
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
      }`});pe(t);let n=new s.PlaneGeometry(2,2);n.rotateX(-Math.PI/2);let r=new s.InstancedMesh(n,t,o.length),l=new s.Matrix4,a=new s.Quaternion,c=new s.Vector3(0,1,0);return o.forEach((u,f)=>{a.setFromAxisAngle(c,u.rot??0),l.compose(new s.Vector3(u.x,(e.y??0)+.015,u.z),a,new s.Vector3(u.r*(u.sx??1),1,u.r)),r.setMatrixAt(f,l)}),r.instanceMatrix.needsUpdate=!0,r.frustumCulled=!1,r.renderOrder=e.order??-7,r}function Dt(o={}){let e=new s.PlaneGeometry(2.5,2.5,1,1);e.rotateX(-Math.PI/2);let t=ie(o.color??10132338,{ground:[1,1,o.soft??.08],ink:0,gran:.9,mottle:1,pool:0,gaps:.2,scale:o.scale??.07,streak:[1,2],settle:0,bleed:1.2,haze:.5,cast:1,opacity:o.opacity??.96,lowEdge:0,border:0,groundWobble:o.wobble??.36});t.polygonOffset=!0,t.polygonOffsetFactor=2,t.polygonOffsetUnits=2;let n=new s.Mesh(e,t);return n.scale.set(o.rx??16,1,o.rz??14),n.userData.nprSeed={x:0,y:0,z:0},n.receiveShadow=!0,n.renderOrder=o.order??-35,n.frustumCulled=!1,n}var Ee=new s.Vector3,K=new s.Vector3,Se=new s.Vector3;function _t(o,e,t,n={}){let r=e.projectionMatrix.elements,l=n.y??0;e.matrixWorld.decompose(Se,be,Je),K.set(0,0,-1).applyQuaternion(be),K.y=0,K.lengthSq()<1e-6?K.set(0,0,-1):K.normalize(),Ee.set(r[8]/r[0],(t+r[9])/r[5],-1).applyQuaternion(be);let a=n.maxReach??90,c=a;if(Ee.y<-1e-5){let A=(l-Se.y)/Ee.y;c=Math.min(a,Math.max(2,(Ee.x*K.x+Ee.z*K.z)*A))}let u=-(n.behind??1.5),f=c*(n.spread??1),x=(f-u)/2/.86,w=Math.max(n.rxMin??24,x*1.6),m=(f+u)/2;return o.position.set(Se.x+K.x*m,l,Se.z+K.z*m),o.rotation.set(0,Math.atan2(-K.x,-K.z),0),o.scale.set(w,1,x),o.updateMatrixWorld(),c}var At=new s.Matrix4;function Ae(o,e=3){let t=0,n=0;for(let R of o)t+=R.geo.attributes.position.count,n+=R.geo.index?R.geo.index.count:R.geo.attributes.position.count;let r=new Float32Array(t*3),l=new Float32Array(t*3),a=new Float32Array(t*2),c=new Float32Array(t*3),u=new Float32Array(t),f=new(t>65535?Uint32Array:Uint16Array)(n),x=new s.Vector3,w=new s.Matrix3,m=0,A=0;o.forEach((R,P)=>{let y=R.geo,W=R.matrix||At;w.getNormalMatrix(W);let z=y.attributes.position,I=y.attributes.normal,E=y.attributes.uv,M=y.attributes.color,$=j(R.color??16777215);for(let h=0;h<z.count;h++){x.fromBufferAttribute(z,h).applyMatrix4(W),r[(m+h)*3]=x.x,r[(m+h)*3+1]=x.y,r[(m+h)*3+2]=x.z,x.fromBufferAttribute(I,h).applyMatrix3(w).normalize(),l[(m+h)*3]=x.x,l[(m+h)*3+1]=x.y,l[(m+h)*3+2]=x.z,E&&(a[(m+h)*2]=E.getX(h),a[(m+h)*2+1]=E.getY(h));let B=M?M.getX(h):1;c[(m+h)*3]=Math.min(1,$.x*B),c[(m+h)*3+1]=Math.min(1,$.y*B),c[(m+h)*3+2]=Math.min(1,$.z*B),u[m+h]=R.id??P}if(y.index)for(let h=0;h<y.index.count;h++)f[A++]=y.index.getX(h)+m;else for(let h=0;h<z.count;h++)f[A++]=m+h;m+=z.count});let g=new s.BufferGeometry;return g.setAttribute("position",new s.BufferAttribute(r,3)),g.setAttribute("normal",new s.BufferAttribute(l,3)),g.setAttribute("uv",new s.BufferAttribute(a,2)),g.setAttribute("color",new s.BufferAttribute(c,3)),g.setAttribute("aId",new s.BufferAttribute(u,1)),g.setIndex(new s.BufferAttribute(f,1)),g.computeBoundingSphere(),g.computeBoundingBox(),g.userData.nprBorder=e,g}var Ze=(o=0,e=0,t=0,n=0,r=0,l=0,a=[1,1,1])=>new s.Matrix4().compose(new s.Vector3(o,e,t),new s.Quaternion().setFromEuler(new s.Euler(r,n,l,"YXZ")),new s.Vector3(...a));function tt(o){let e=o>>>0;return()=>{e|=0,e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}}function Ct(o,e,t,n){let r=[],l=[],a=[],c=[],u=[],f=[],x=[];for(let g=0;g<t;g++){let R=g/t*Math.PI*2+(n()-.5)*.3,P=g%2===0,y=o*(P?1:.52)*(.76+n()*.48),W=P?-e*(.45+n()*.55):-e*.05*n();f.push([Math.cos(R)*y,W,Math.sin(R)*y,R]);let z=o*.5*(.85+n()*.3);x.push([Math.cos(R)*z,e*(.42+n()*.1),Math.sin(R)*z,R])}let w=o/e,m=(g,R=w)=>{let P=Math.hypot(1,R);return[Math.cos(g)/P,R/P,Math.sin(g)/P]};for(let g=0;g<t;g++){let R=(g+1)%t,P=f[g],y=f[R],W=x[g],z=x[R],I=y[3]<P[3]?y[3]+Math.PI*2:y[3],E=r.length/3;r.push(0,e,0,W[0],W[1],W[2],z[0],z[1],z[2],P[0],P[1],P[2],y[0],y[1],y[2]),l.push(...m((P[3]+I)/2),...m(P[3]),...m(I),...m(P[3],w*.7),...m(I,w*.7)),a.push((g+.5)/t,1,g/t,.5,(g+1)/t,.5,g/t,0,(g+1)/t,0),c.push(.7,.7,.7,.9,.9,.9,.9,.9,.9,1.08,1.08,1.08,1.08,1.08,1.08),u.push(E,E+2,E+1,E+1,E+2,E+4,E+1,E+4,E+3)}let A=new s.BufferGeometry;return A.setAttribute("position",new s.Float32BufferAttribute(r,3)),A.setAttribute("normal",new s.Float32BufferAttribute(l,3)),A.setAttribute("uv",new s.Float32BufferAttribute(a,2)),A.setAttribute("color",new s.Float32BufferAttribute(c,3)),A.setIndex(u),A}var me=(o,e,t)=>o+(e-o)*t,he=(o,e,t)=>Math.min(t,Math.max(e,o)),It=(o,e,t)=>{let n=j(o),r=j(e);return Math.round(me(n.x,r.x,t)*255)<<16|Math.round(me(n.y,r.y,t)*255)<<8|Math.round(me(n.z,r.z,t)*255)};function Nt(o=1,e={}){let t=tt(o),n=e.tiers??11,r=e.sides??12,l=new s.CylinderGeometry(.004,.019,.95,7,1,!0);l.translate(0,.475,0);{let u=l.attributes.uv;for(let f=0;f<u.count;f++)u.setX(f,u.getX(f)*.4)}let a=[{geo:l,color:e.trunk??8221545,id:0}];for(let u=0;u<n;u++){let f=u/(n-1),x=me(.2,.9,Math.pow(f,.86)),w=me(.16,.085,f),m=me(.185,.028,Math.pow(f,.78))*(.74+t()*.5);a.push({geo:Ct(m,w,r,t),matrix:Ze((t()-.5)*.02,x,(t()-.5)*.02,t()*6.28,(t()-.5)*.2,(t()-.5)*.2),color:It(e.dark??5207149,e.light??8627866,f*.7+t()*.3),id:u+1})}let c=new s.ConeGeometry(.011,.11,5,1,!0);return a.push({geo:c,matrix:Ze(0,.955,0),color:e.light??8627866,id:n+1}),Ae(a)}function Gt(o,e={}){let t=Nt(e.seed??3,e),n=ie(16777215,{vertexColors:!0,partId:!0,side:s.DoubleSide,erode:e.erode??.34,gran:1,mottle:1.5,pool:1,gaps:.35,scale:1.4,streak:[1,.6],drip:[.5,.5],settle:.6,bleed:1.8,haze:1,ink:e.ink??.6,bands:[.24,.5],soft:.06,shadowWob:.3,hatchUv:[34,0,.26,.7],lowEdge:[1.3,.75,1],mist:e.mist!==!1}),r=new s.InstancedMesh(t,n,o.length),l=new s.Matrix4,a=new s.Quaternion,c=new s.Euler,u=new Float32Array(o.length*3);return o.forEach((f,x)=>{c.set((f.lean??0)*.5,f.rot??x*2.4,f.lean??0),a.setFromEuler(c);let w=f.h*(f.wide??1);l.compose(new s.Vector3(f.x,f.y??0,f.z),a,new s.Vector3(w,f.h,w)),r.setMatrixAt(x,l);let m=j(f.tint??16777215);u[x*3]=m.x,u[x*3+1]=m.y,u[x*3+2]=m.z}),r.instanceColor=new s.InstancedBufferAttribute(u,3),r.instanceMatrix.needsUpdate=!0,r.castShadow=!0,r.receiveShadow=!0,r.frustumCulled=!1,r}var Wt=[{name:"sky",art:"wc-sky-rainier.jpg",depth:400,gain:.145,slip:.3,zoom:.25,full:!0,reachTop:!0,key:!1,feather:[.03,.035,.03,.3],wobble:.09,grow:1.25,order:-50},{name:"water",art:"wc-water-ferry.jpg",depth:38,gain:.14,slip:.22,zoom:.5,full:!0,rect:[0,.42,1,1],clearAbove:[.5,.03],solidBelow:[.808,.012],solid:[[.148,.775,.315,.86]],feather:[.02,0,.02,.06],grow:1.15,order:-40},{name:"near",art:"wc-fore-craftsman.jpg",depth:14,gain:.108,slip:.14,zoom:.5,full:!0,rect:[0,0,1,1],shift:[0,.1],grow:1.1,solid:[[.515,.662,.745,.8],[.74,.635,.872,.8],[.605,.54,.655,.6]],feather:[0,0,0,.1],order:-30,groundV:.905,mistV:[.835,.8]},{name:"front",art:"wc-fore-craftsman.jpg",follow:"near",overlay:!0,rect:[0,0,.24,1],key:[.4,.92],pale:[.085,.56,.26,.86],feather:[.07,0,.25,.08],order:10}],Ft={art:"wc-fore-craftsman.jpg",key:[.42,.74],glaze:!1,feather:[.12,.08,.12,.22],sprigs:{a:{rect:[.452,.735,.492,.875],pale:[.474,.72,.5,.808],paleKey:[.1,.2]},b:[.322,.825,.368,.935]},spots:[{sprig:"a",at:[160,.55],h:.62},{sprig:"b",at:[38,.3],h:.42},{sprig:"a",at:[-8,.6],h:.7},{sprig:"b",at:[188,1],h:.5},{sprig:"b",at:[118,.35],h:.36},{sprig:"a",at:[-22,3.9],h:.66}]},Lt=[[-1,-2.5,-2.6,6.4],[-1,-1.1,-5.6,4.6],[1,5,-8.6,7],[1,1,-10.4,5.4],[-1,-8.1,-5.5,6.6],[-1,-10.6,-11.5,7.4],[-1,-.6,-12.5,5.2],[1,-.8,-12.8,4.6],[1,7.1,-10.5,6.4],[1,10.1,-12.5,7.2],[1,12.1,-7.5,6.4],[-1,-14.1,-8,6.8],[-1,-13.5,3.5,6.2],[1,14.2,2.5,6.6]],De=(o,e)=>e>1e-6?e*Math.tanh(o/e):0,Ke=2.94,Ut=.15,_e={lift:.035,feather:.03,wobble:.07};function no(o,e={}){let t=e.base??new URL("../assets/img/",import.meta.url).href,n={cover:1.16,minHeight:.5,horizonMax:.4,...e.frame||{}},r={rx:2.3,rz:2,x:0,z:0,...e.footprint||{}},l=e.ground&&e.ground.y||0,a={group:new s.Group,overlayGroup:new s.Group,layers:{},pieces:[],plants:[],ground:null,tufts:null,firs:null,frame:null,reach:0,isReady:!1};a.group.name="pnw-world",a.overlayGroup.name="pnw-world-front",o.scene.add(a.group),(o.overlay||o.scene).add(a.overlayGroup);let c=new Map,u=0,f=!1,x;a.ready=new Promise(p=>{x=p});let w=o.canvas,m=e.wait!==!1&&w&&w.classList;m&&(w.classList.remove("wc-ready"),w.classList.add("wc-wait"));let A=()=>{if(a.isReady)return;a.isReady=!0,ue=!0,o.invalidate();let p=()=>{m&&(w.classList.remove("wc-wait"),w.classList.add("wc-ready")),x(a)};if(typeof o.renderNow=="function"&&!o.running)try{o.renderNow(0)}catch{}requestAnimationFrame(()=>requestAnimationFrame(p)),setTimeout(p,400)},g=p=>{if(c.has(p))return c.get(p);u++;let v=()=>{u--,ue=!0,o.invalidate(),u===0&&f&&A()},d=Tt(t+p,v,()=>{d.userData.failed=!0;for(let b of a.pieces)b.material.uniforms.uArt.value===d&&(b.visible=!1);for(let b of a.plants)b.material.uniforms.uArt.value===d&&(b.visible=!1);v()});return c.set(p,d),d},R=(e.layers||Wt).map(p=>({...p}));for(let p of R){let{name:v,art:d,depth:b,gain:S,slip:X,zoom:Y,full:C,reachTop:H,follow:Z,overlay:F,groundV:re,mistV:xe,...ae}=p,ee=je(g(d),{...ae,final:!!F});ee.name="layer-"+v,ee.userData.spec=p,(F?a.overlayGroup:a.group).add(ee),a.layers[v]=ee,a.pieces.push(ee)}e.ground!==!1&&(a.ground=Dt({...e.ground||{}}),a.group.add(a.ground));let P=!(o.renderer&&o.renderer.shadowMap.enabled),y=e.plants===!1?null:{...Ft,...e.plants||{}},W=y?g(y.art):null,z=p=>{p&&(a.group.remove(p),p.geometry&&p.geometry!==Ye()&&p.geometry.dispose(),p.material&&p.material.dispose())};function I(){z(a.damp),z(a.firs),z(a.tufts),z(a.shade);for(let d of a.plants)z(d);if(a.damp=a.firs=a.tufts=a.shade=null,a.plants=[],e.damp??P){let d=qe(5200453,Math.max(r.rx,r.rz)*1.9,.62);d.rotation.x=-Math.PI/2,d.scale.x=Math.max(1,r.rx/r.rz)*1.1,d.position.set(r.x+.3,l+.012,r.z-.2),d.renderOrder=-7,a.group.add(d),a.damp=d}let p=he(Math.max(r.rx,r.rz)/2.1,.6,1),v=e.firs===!1?[]:Array.isArray(e.firs)?e.firs:Lt.map(([d,b,S,X],Y)=>({x:r.x+d*r.rx+b,z:r.z+S-(S<-3?Math.max(0,r.rz-2):0),h:X*p,rot:Y*2.4,wide:.9+Y*37%10*.024,lean:(Y*53%7-3)*.008}));if(v.length){a.firs=Gt(v,{seed:4,...e.firOpts||{}}),a.firs.castShadow=!1,a.group.add(a.firs);let d=o.look?o.look.lightDir:_.uLightDir.value,b=Math.hypot(d.x,d.z)||1;a.shade=zt(v.map(S=>({x:S.x-d.x/b*S.h*.1,z:S.z-d.z/b*S.h*.1,r:S.h*.3,sx:1.25,rot:Math.atan2(d.x,d.z)+Math.PI/2})),{y:l,opacity:.42}),a.group.add(a.shade)}if(e.tufts!==!1){let d={count:150,radius:15,ring:46,seed:11,...e.tufts||{}},b=d.seed,S=()=>(b=b*16807%2147483647,b/2147483647),X=[];for(let C=0;C<d.ring;C++){let H=S()*Math.PI*2,Z=1.08+S()*.72;X.push({x:r.x+Math.cos(H)*r.rx*Z,z:r.z+Math.sin(H)*r.rz*Z,s:.16+S()*.2})}for(let C=0;C<d.count;C++){let H=S()*Math.PI*2,Z=Math.sqrt(S())*(d.radius+Math.max(r.rx,r.rz)-2.3);X.push({x:r.x+Math.cos(H)*Z*1.15,z:r.z+Math.sin(H)*Z-2,s:.14+S()*.24})}for(let C of v)for(let H=0;H<4;H++)X.push({x:C.x+(S()-.5)*1.2,z:C.z+.15+S()*.5,s:.2+S()*.25});let Y=C=>((C.x-r.x)/(r.rx+.05))**2+((C.z-r.z)/(r.rz+.05))**2>1;a.tufts=Pt(X.filter(Y),{y:l,...e.tuftOpts||{}}),a.group.add(a.tufts)}if(y)for(let d of y.spots){let b=d.at[0]*Math.PI/180,S=1+d.at[1]/Math.max(r.rx,r.rz),X=d.x??r.x+Math.cos(b)*r.rx*S,Y=d.z??r.z+Math.sin(b)*r.rz*S,C=y.sprigs[d.sprig],H=Array.isArray(C)?{rect:C}:C,Z=je(W,{...H,key:y.key,glaze:y.glaze,feather:y.feather,order:-5});kt(Z,X,Y,d.h,.04,l),Z.visible=E&&!W.userData.failed,a.group.add(Z),a.plants.push(Z)}}let E=!0;I(),a.setFootprint=(p={})=>(Object.assign(r,p),M.pivot.set(r.x,l,r.z),I(),o.shadowsDirty&&o.shadowsDirty(),a.invalidate(),a),a.footprint=r;let M={set:!1,pivot:new s.Vector3(r.x,l,r.z),fwd:new s.Vector3(0,0,-1),layer:new Map},$=new s.Vector3,h=new s.Vector3,B=new s.Quaternion,Ce=new s.Vector3,Ie=new s.Vector3,ve=new s.Vector3,Re=new Float64Array(32),ue=!0,it=p=>$.copy(M.pivot).addScaledVector(M.fwd,p.depth??30);function Ne(p,v,d){ve.copy(it(v)).applyMatrix4(p.matrixWorldInverse);let b=Math.max(.5,ve.length());return d.x=ve.x/b,d.z=b,d}let Te={x:0,z:1};a.fit=(p,v={})=>{let d=p||o.camera;d.updateMatrixWorld(),d.matrixWorldInverse.copy(d.matrixWorld).invert(),v.pivot&&M.pivot.copy(v.pivot),d.matrixWorld.decompose(h,B,Ce),M.fwd.set(0,0,-1).applyQuaternion(B),M.fwd.y=0,M.fwd.lengthSq()<1e-6?M.fwd.set(0,0,-1):M.fwd.normalize();for(let b of R){if(b.follow)continue;let S=Ne(d,b,{x:0,z:1});M.layer.set(b.name,S)}return M.set=!0,ue=!0,o.invalidate(),a};let Q={mist:new s.Vector3(9,10,1),tuft:new s.Vector2(16,36),haze:new s.Vector2(15,60)},Ge=()=>{_.uMist.value.copy(Q.mist),et.value.copy(Q.tuft),_.uHaze.value.copy(Q.haze)},He=new Map;a.update=p=>{let v=p||o.camera;v.updateMatrixWorld();let d=v.matrixWorld.elements,b=v.projectionMatrix.elements,S=!ue;for(let k=0;k<16;k++)(Re[k]!==d[k]||Re[16+k]!==b[k])&&(S=!1),Re[k]=d[k],Re[16+k]=b[k];if(S)return Ge(),!1;ue=!1,M.set||a.fit(v),v.matrixWorldInverse.copy(v.matrixWorld).invert(),v.matrixWorld.decompose(h,B,Ce);let X=b[5]/b[0];Ie.set(0,0,-1).applyQuaternion(B);let Y=Math.asin(he(-Ie.y,-1,1)),C=-b[9]+b[5]*Math.tan(he(Y,-1.2,1.2)),H=C<=0?C:De(C,n.horizonMax),Z=typeof n.focusU=="function"?n.focusU(X):n.focusU??(X<.8?.64:.5),F=St(X,H,{...n,focusU:Z});a.frame=F;let re=.03,xe=null,ae=null;for(let k of a.pieces){let D=k.userData.spec;if(D.follow)continue;let{rect:L,grow:ge,shift:se,feather:U}=k.userData.piece,fe=M.layer.get(D.name)||{x:0,z:1};Ne(v,D,Te);let te=he(1+(D.zoom??.5)*(fe.z/Te.z-1),.8,1.7),N=(L[2]-L[0])*.5*F.w*ge*te,G=(L[3]-L[1])*.5*F.h*ge*te,V=F.focusX+(F.x0+((L[0]+L[2])*.5+se[0])*F.w-F.focusX)*te,q=H+(F.yTop-((L[1]+L[3])*.5+se[1])*F.h-H)*te,le=0;if(D.full){let J=V-N+U[0]*2*N,oe=V+N-U[2]*2*N,ce=2+2*re;if(oe-J<ce){let we=ce/(oe-J)*1.01;te*=we,N*=we,G*=we,V=F.focusX+(V-F.focusX)*we,q=H+(q-H)*we,J=V-N+U[0]*2*N,oe=V+N-U[2]*2*N}let de=Math.max(0,Math.min(-1-re-J,oe-1-re,D.slip??.2));le=De((D.gain??.1)*Ke*(Te.x-fe.x),de),V+=le,V=he(V,1+re-(N-U[2]*2*N),-1-re+(N-U[0]*2*N))}else le=De((D.gain??.1)*Ke*(Te.x-fe.x),D.slip??.2),V+=le;if(D.reachTop){let J=q+G-U[1]*2*G;if(J<1+re&&J>H+.05){let oe=Math.min(1.6,(1+re-H)/(J-H)),ce=H+(q-G-H)*oe,de=H+(q+G-H)*oe;q=(ce+de)/2,G=(de-ce)/2}}He.set(D.name,{slip:le,zoom:te,cx:V,cy:q,hw:N,hh:G});let Pe=v.far*(.9-.02*a.pieces.indexOf(k));Xe(k,v,V,q,N,G,D.overlay?Math.min(10,v.far*.5):Pe),D.groundV!==void 0&&(xe=q+G-D.groundV*2*G),D.mistV&&(ae=[q+G-D.mistV[0]*2*G,q+G-D.mistV[1]*2*G])}for(let k of a.pieces){let D=k.userData.spec;if(!D.follow)continue;let L=He.get(D.follow),ge=a.layers[D.follow];if(!L||!ge)continue;let se=ge.userData.piece,{rect:U,grow:fe,shift:te}=k.userData.piece,N=se.rect[0],G=se.rect[2],V=se.rect[1],q=se.rect[3],le=(U[0]+U[2])*.5+te[0],Pe=(U[1]+U[3])*.5+te[1],J=L.cx+(le-(N+G)*.5)/(G-N)*2*L.hw,oe=L.cy-(Pe-(V+q)*.5)/(q-V)*2*L.hh,ce=(U[2]-U[0])/(G-N)*L.hw*fe,de=(U[3]-U[1])/(q-V)*L.hh*fe;Xe(k,v,J,oe,ce,de,D.overlay?Math.min(10,v.far*.5):v.far*.8)}xe===null&&(xe=Math.min(H-.08,F.yTop-1.03*F.h));let ee=Math.min(xe,C-.02);a.ground&&(a.reach=_t(a.ground,v,ee,{y:l,spread:1.35}),a.ground.material.uniforms.uGroundCut.value.set(ee+_e.lift,_e.feather,_e.wobble)),ae?Q.mist.set(ae[0]-Ut*Math.max(0,ae[0]-ee),Math.max(ae[1],ae[0]+.02),1):Q.mist.set(H-.1,H,1);let We=Math.hypot(h.x-M.pivot.x,h.z-M.pivot.z);Q.tuft.set(We+5,We+26);let Fe=h.distanceTo(M.pivot);Q.haze.set(Fe+4,Fe+50),Ge();for(let k of a.plants){k.rotation.set(0,Math.atan2(h.x-k.position.x,h.z-k.position.z),0),k.updateMatrixWorld(),ve.set(k.position.x,l,k.position.z).project(v);let D=he((ve.y-Q.mist.x)/Math.max(1e-4,Q.mist.y-Q.mist.x),0,1);k.material.uniforms.uFx.value.x=1-D*D*(3-2*D)}return!0},a.invalidate=()=>{ue=!0,o.invalidate()},a.setPaintings=p=>{E=!!p;for(let v of a.pieces)v.visible=p&&!v.material.uniforms.uArt.value.userData.failed;for(let v of a.plants)v.visible=p&&!v.material.uniforms.uArt.value.userData.failed;a.invalidate()},a.state=He;let ke=null;return typeof o.beforeDraw=="function"?ke=o.beforeDraw(p=>{a.update(p),f||(f=!0,u===0&&setTimeout(A,0))}):f=!0,a.dispose=()=>{if(!a.disposed){a.disposed=!0,typeof ke=="function"&&ke(),z(a.damp),z(a.firs),z(a.tufts),z(a.shade);for(let p of a.plants)z(p);for(let p of a.pieces)p.material.dispose();a.ground&&(a.ground.geometry.dispose(),a.ground.material.dispose());for(let p of c.values())p.dispose();o.scene.remove(a.group),(o.overlay||o.scene).remove(a.overlayGroup)}},typeof o.onDispose=="function"&&o.onDispose(a.dispose),u===0&&f&&A(),o.invalidate(),a}import*as O from"three";import{RoundedBoxGeometry as Vt}from"three/addons/RoundedBoxGeometry.js";var Ot=Math.PI,uo=Ot/2,fo=(...o)=>new O.Vector3(...o),po=(o,e)=>{let t=new O.Group;return t.name=e,o.add(t),t};function Bt(o,e,t,n,r=!1){let l=new O.Mesh(t,n);return l.castShadow=r,l.receiveShadow=!0,l.name=e,o.add(l),l}var ot=(o,e,t,n,r,l=0,a=0,c=0,u)=>({geo:o,color:r,id:u,matrix:new O.Matrix4().makeRotationFromEuler(new O.Euler(l,a,c,"YXZ")).setPosition(e,t,n)});function ho(o,e,t,n,r,l,a=16777215,c=0){return ot(c?new Vt(n,r,l,1,c):new O.BoxGeometry(n,r,l),o,e,t,a)}var mo=(o,e,t,n,r,l,a=0,c=0,u=24)=>ot(new O.CylinderGeometry(n,n,r,u),o,e,t,l,a,0,c);function vo(o,e,t,n=ie(16777215,{vertexColors:!0,partId:!0}),r=!1,l=3){let a=Ae(t,l);for(let c of t)c.geo.dispose();return Bt(o,e,a,n,r)}function xo(o){let e=new Set;o.traverse(t=>{if(t.isInstancedMesh&&e.add(t),t.geometry&&e.add(t.geometry),t.material){e.add(t.material);let n=t.material.uniforms?.uMap?.value;n&&e.add(n)}});for(let t of e)t.dispose();return o.removeFromParent(),e.size}import*as T from"three";import{RoomEnvironment as qt}from"three/addons/RoomEnvironment.js";import{RoundedBoxGeometry as jt}from"three/addons/RoundedBoxGeometry.js";var rt=o=>window.matchMedia(o).matches,$t=new URLSearchParams(location.search);function Xt(){let o=$t.get("q");if(o==="low"||o==="mid"||o==="high")return o;let e=rt("(max-width: 760px)"),t=rt("(pointer: coarse)"),n=navigator.hardwareConcurrency||4,r=navigator.deviceMemory||8;return n<=2||r<=2?"low":e||t||n<=4||r<=4?"mid":"high"}function Zt(){document.documentElement.classList.add("no-webgl")}var Kt=.6,Qt=3840*2160;var at=class{constructor(e,t={}){this.canvas=e,this.tier=t.tier||Xt();let n=t.dprCaps||{high:2,mid:1.5,low:1};this.dprMax=n[this.tier]??1,this.dpr=Math.min(window.devicePixelRatio||1,this.dprMax);let r=new T.WebGLRenderer({canvas:e,antialias:t.antialias??this.tier!=="low",alpha:!0,powerPreference:"high-performance"});r.setPixelRatio(this.dpr),r.setClearColor(0,0),r.outputColorSpace=T.SRGBColorSpace,r.toneMapping=t.toneMapping??T.NeutralToneMapping,r.toneMappingExposure=t.exposure??1,r.shadowMap.enabled=t.shadows!==!1&&this.tier!=="low",r.shadowMap.type=T.PCFSoftShadowMap,t.shadowAutoUpdate===!1&&(r.shadowMap.autoUpdate=!1,r.shadowMap.needsUpdate=!0),t.infoAutoReset===!1&&(r.info.autoReset=!1),this.renderer=r,this.scene=new T.Scene,this.camera=new T.PerspectiveCamera(t.fov||35,1,t.near||.05,t.far||200),t.env!==!1&&(this._makeEnv(),this.scene.environmentIntensity=t.envIntensity??.55),this.updaters=[],this.visible=!0,this.pageVisible=!document.hidden,this.dirty=!0,this.running=!1,this.time=0,this.slowFrames=0,this.io=new IntersectionObserver(l=>{for(let a of l)this.visible=a.isIntersecting;this.visible&&this.invalidate()},{rootMargin:"120px"}),this.io.observe(e),this._onVisibility=()=>{this.pageVisible=!document.hidden,this.pageVisible&&this.invalidate()},document.addEventListener("visibilitychange",this._onVisibility),this.ro=new ResizeObserver(()=>this.resize()),this.ro.observe(e),this._tick=this._tick.bind(this),this.contextLost=!1,this._onLost=l=>this._lost(l),this._onRestored=()=>this._back(),e.addEventListener("webglcontextlost",this._onLost,!1),e.addEventListener("webglcontextrestored",this._onRestored,!1),this.resize()}_makeEnv(){let e=new T.PMREMGenerator(this.renderer);this._envRT=e.fromScene(new qt,.04),this.scene.environment=this._envRT.texture,e.dispose()}_lost(e){if(this.disposed||(e&&e.preventDefault&&e.preventDefault(),this.contextLost))return;this.contextLost=!0,this.running=!1;let t=this.canvas.closest(".stage"),n=this.canvas.closest(".stage-section"),r=window.DR,l=!!(t&&r&&r.useStills&&document.body&&document.body.classList.contains("v2")&&this.canvas.classList.contains("stage-canvas"));if(l||console.warn("[kit] WebGL context lost: the 3D stopped, showing the still picture instead"),this._lostUI=null,t&&r&&r.useStills){let a=l?this.degraded>=2:t.classList.contains("use-stills");r.useStills(t);let c=t.querySelector(".stage-still");c&&c.hidden&&c.getAttribute("src")&&(c.hidden=!1),this._lostUI={st:t,had:a}}else if(n){let a=n.classList.contains("ctx-lost");n.classList.add("ctx-lost"),this._lostUI={sec:n,had:a}}else Zt(),this._lostUI={doc:!0}}_back(){if(this.disposed||!this.contextLost)return;try{this._envRT&&this._makeEnv(),this._restored()}catch(n){console.warn("[kit] the WebGL context came back but the scene could not be rebuilt; the still stays",n);return}this.contextLost=!1;let e=this._lostUI||{};this._lostUI=null;let t=document.documentElement;if(e.st&&!e.had){e.st.classList.remove("use-stills");let n=e.st.querySelector(".stage-still");n&&!t.classList.contains("no-webgl")&&(n.hidden=!0),document.querySelector(".stage.use-stills")||t.classList.remove("dr-stills")}e.sec&&!e.had&&e.sec.classList.remove("ctx-lost"),e.doc&&t.classList.remove("no-webgl"),this.resize()}_restored(){}resize(){let e=Math.max(1,this.canvas.clientWidth),t=Math.max(1,this.canvas.clientHeight);if(!this.dprFixed){let n=Math.max(1,Math.sqrt(Qt/(e*t))),r=Math.min(this.dprWant??this.dpr,n);this.dprWant===void 0&&(this.dprWant=this.dpr),Math.abs(r-this.dpr)>.01&&(this.dpr=r,this.renderer.setPixelRatio(r))}this.renderer.setSize(e,t,!1),this.width=e,this.height=t,this._sized(e,t),this.camera.aspect=e/t,this.camera.updateProjectionMatrix(),this.onResize&&this.onResize(e,t),this.invalidate()}_sized(){}draw(){this.renderer.render(this.scene,this.camera)}onFrame(e){return this.updaters.push(e),()=>{let t=this.updaters.indexOf(e);t>=0&&this.updaters.splice(t,1)}}dispose(){this.disposed||(this.disposed=!0,this.canvas.removeEventListener("webglcontextlost",this._onLost,!1),this.canvas.removeEventListener("webglcontextrestored",this._onRestored,!1),this.io.disconnect(),this.ro.disconnect(),document.removeEventListener("visibilitychange",this._onVisibility),this.updaters.length=0,this.onResize=null,this.renderer.dispose())}invalidate(){this.dirty=!0,!this.running&&this.visible&&this.pageVisible&&!this.disposed&&!this.contextLost&&(this.running=!0,this.last=performance.now(),requestAnimationFrame(this._tick))}_tick(e){if(!this.visible||!this.pageVisible||this.disposed||this.contextLost){this.running=!1;return}let t=Math.min(.05,Math.max(1e-4,(e-this.last)/1e3)),n=t*Kt;this.last=e,this.time+=n;let r=!1;for(let l of this.updaters)l(n,this.time)&&(r=!0);if(this.disposed){this.running=!1;return}(r||this.dirty)&&(this.draw(),this.dirty=!1,this._adapt(t,r)),r?requestAnimationFrame(this._tick):this.running=!1}renderNow(e=90){if(!(this.contextLost||this.disposed)){for(let t=0;t<e;t++){this.time+=1/60;for(let n of this.updaters)n(1/60,this.time)}this.draw(),this.dirty=!1}}_adapt(e,t){t&&(e>1/38?this.slowFrames++:this.slowFrames=Math.max(0,this.slowFrames-1),this.slowFrames>45&&this.dpr>1&&(this.dpr=Math.max(1,this.dpr-.25),this.dprWant=this.dpr,this.renderer.setPixelRatio(this.dpr),this.renderer.setSize(this.width,this.height,!1),this._sized(this.width,this.height),this.slowFrames=0))}},nt=new Map;function Eo(o,e,t,n=.015,r=3){let l=Math.max(5e-4,Math.min(n,Math.min(o,e,t)/2-5e-4)),a=[o,e,t,l,r].map(u=>+(+u).toFixed(4)).join(","),c=nt.get(a);return c||(c=new jt(o,e,t,r,l),nt.set(a,c)),c}var bo=new T.TextureLoader;export{T as a,at as b,Eo as c,j as d,_ as e,Yt as f,Jt as g,ie as h,vt as i,eo as j,xt as k,gt as l,wt as m,qe as n,Le as o,Ae as p,Ze as q,Wt as r,no as s,Ot as t,uo as u,fo as v,po as w,ot as x,ho as y,mo as z,vo as A,xo as B};
