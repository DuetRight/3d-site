import*as s from"three";var j=o=>new s.Vector3((o>>16&255)/255,(o>>8&255)/255,(o&255)/255),A={uNoise:{value:null},uRes:{value:new s.Vector2(2,2)},uDpr:{value:1},uDirect:{value:0},uPaper:{value:j(16776698)},uInk:{value:j(2894638)},uInkAlpha:{value:.7},uLightDir:{value:new s.Vector3(-.25,.85,.46).normalize()},uGlaze1:{value:new s.Vector3(.905,.915,.91)},uGlaze2:{value:new s.Vector3(.87,.89,.9)},uGlazeS:{value:new s.Vector3(.76,.8,.82)},uSkyTint:{value:new s.Vector3(.965,.99,1)},uGroundTint:{value:new s.Vector3(1,.985,.94)},uHazeColor:{value:j(15133927)},uHaze:{value:new s.Vector2(15,60)},uGrain:{value:.012},uDeckle:{value:new s.Vector4(14,14,14,14)},uDeckleShape:{value:new s.Vector4(26,80,5,1)},uWashAll:{value:1},uWashSweep:{value:.6},uSunInv:{value:1/18},uMist:{value:new s.Vector3(9,10,1)}},ne=`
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
`,Oe=`
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;function Be(){let o=new s.BufferGeometry;return o.setAttribute("position",new s.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),o}var dt=`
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
`;function pt(o,e=256){let t=new s.WebGLRenderTarget(e,e,{type:s.UnsignedByteType,format:s.RGBAFormat,depthBuffer:!1,wrapS:s.RepeatWrapping,wrapT:s.RepeatWrapping,minFilter:s.LinearMipmapLinearFilter,magFilter:s.LinearFilter,generateMipmaps:!0});return qe(o,t)}function qe(o,e){let t=new s.ShaderMaterial({vertexShader:Oe,fragmentShader:dt,depthTest:!1,depthWrite:!1,blending:s.NoBlending}),n=new s.Scene,r=new s.Mesh(Be(),t);r.frustumCulled=!1,n.add(r);let i=o.getRenderTarget();return o.setRenderTarget(e),o.render(n,new s.Camera),o.setRenderTarget(i),t.dispose(),r.geometry.dispose(),e}var ye={mrt:!1,direct:!1},Me=new Set,ht=30;function je(o){let e=ye.mrt?1:void 0;o.defines.NPR_MRT!==e&&(e?o.defines.NPR_MRT=1:delete o.defines.NPR_MRT,o.needsUpdate=!0)}function ue(o){return o.defines||(o.defines={}),Me.has(o)||(Me.add(o),o.addEventListener("dispose",()=>Me.delete(o))),je(o),o.toneMapped=!1,o}function mt(){for(let o of Me)je(o)}var vt=`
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
`,xt=`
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
`,gt=0,ze=new WeakMap;function wt(o){let e=o.userData.nprSeed;if(e&&typeof e.x=="number"&&typeof e.y=="number"&&typeof e.z=="number")return e;let t=ze.get(o);return t||(t=new s.Vector3().setFromMatrixPosition(o.matrixWorld),ze.set(o,t)),t}function co(o){return o.updateWorldMatrix(!0,!0),o.traverse(e=>{e.isMesh&&ze.set(e,new s.Vector3().setFromMatrixPosition(e.matrixWorld))}),o}function yt(o){let e=o.userData.nprBorder;if(e===void 0){let t=o.type;e=t==="BoxGeometry"||t==="PlaneGeometry"||t==="RoundedBoxGeometry"?3:t==="CylinderGeometry"||t==="ConeGeometry"?2:0,o.userData.nprBorder=e}return e}function Et(o){o.premultiplyAlpha&&o.colorSpace===s.NoColorSpace||(o.premultiplyAlpha=!0,o.colorSpace=s.NoColorSpace,o.image&&(o.needsUpdate=!0))}function ie(o,e={}){let t=e.map||null,n=!!(t&&e.mapAlpha),r=!!e.transparent||e.opacity!==void 0&&e.opacity<1||!!e.ground||n,i={};r&&(i.NPR_BLEND=1),t&&(i.NPR_MAP=1,n?(i.NPR_MAP_ALPHA=1,Et(t)):t.colorSpace===s.SRGBColorSpace&&(i.NPR_MAP_SRGB=1)),e.partId&&(i.NPR_PART_ID=1),e.tint==="linear"&&(i.NPR_TINT_LINEAR=1),e.flat&&(i.NPR_FLAT=1),e.mist&&(i.NPR_MIST=1);let a=e.hatch||null,c;if(e.edge)c=new s.Vector4(e.edge[0],e.edge[1]??1,e.edge[2]??1,0);else{let T=e.lowEdge??(r?0:1.2),y=Array.isArray(T)?T:[T*1.35,1,1];c=T?new s.Vector4(y[0],y[1]??1,y[2]??1,1):new s.Vector4(0,0,0,0)}let u=e.mapRepeat?[e.mapRepeat[0],e.mapRepeat[1],0,0]:t?[t.repeat.x,t.repeat.y,t.offset.x,t.offset.y]:[1,1,0,0],f=e.bands||[.19,.4],h={...s.UniformsUtils.clone(s.UniformsLib.lights),...A,uColor:{value:j(o)},uOpacity:{value:e.opacity??1},uMap:{value:t},uMapXf:{value:new s.Vector4(...u)},uTex:{value:new s.Vector4(e.gran??.6,e.mottle??.6,e.pool??.7,e.gaps??.5)},uTex2:{value:new s.Vector4(e.scale??.5,e.settle??.5,e.bleed??.6,e.haze??1)},uStreak:{value:new s.Vector2(...e.streak||[1,1])},uDrip:{value:new s.Vector2(...e.drip||[.37,.37])},uShade:{value:new s.Vector4(f[0],f[1],e.soft??.03,e.cast??1)},uShadowWob:{value:e.shadowWob??.1},uInkW:{value:e.ink??1},uGlow:{value:e.glow?new s.Vector4(...j(e.glow[0]).toArray(),e.glow[1]):new s.Vector4(0,0,0,0)},uWash:{value:e.wash??1},uBorder:{value:new s.Vector2(1,1)},uEdge:{value:c},uErode:{value:e.erode??0},uGround:{value:e.ground?new s.Vector4(e.ground[0],e.ground[1],1,e.ground[2]??.1):new s.Vector4(1,1,0,.1)},uGroundWob:{value:e.groundWobble??.5},uGroundCut:{value:new s.Vector3(9,1,0)},uHatchA:{value:new s.Vector3(...a?a.axis:[0,0,0])},uHatchB:{value:new s.Vector3(...a&&a.axis2?a.axis2:[0,0,0])},uHatch:{value:a?new s.Vector4(a.perUnit??8,a.alpha??.3,a.width??.9,a.wobble??.25):new s.Vector4(0,0,0,0)},uHatchUv:{value:new s.Vector4(...e.hatchUv||[0,0,0,.8])},uSheen:{value:e.sheen??0},uRim:{value:new s.Vector2(...e.rim||[0,0])},uId:{value:e.id!==void 0?e.id*.6180339:++gt*.6180339},uIdHash:{value:e.id!==void 0?0:1},uSeed:{value:new s.Vector3}},w=new s.ShaderMaterial({uniforms:h,defines:i,vertexShader:vt,fragmentShader:xt,lights:!0,transparent:r,depthWrite:e.depthWrite??!r,side:e.side??s.FrontSide,vertexColors:!!e.vertexColors});r&&w.side===s.DoubleSide&&(w.forceSinglePass=!0),e.polygonOffset&&(w.polygonOffset=!0,w.polygonOffsetFactor=-2,w.polygonOffsetUnits=-2),w.userData.npr=!0;let v=h.uWash.value,H=e.border===void 0?-1:e.border===!0?3:e.border===!1?0:e.border,m=h.uIdHash.value>0,E=3;return w.onBeforeRender=function(T,y,G,M,C){let b=C.userData.wash??v,k=H>=0?H:yt(M),$=this.uniforms,x=$.uSeed.value,B=m?wt(C):x;($.uWash.value!==b||E!==k||x.x!==B.x||x.y!==B.y||x.z!==B.z)&&($.uWash.value=b,E=k,$.uBorder.value.set(k&1,k>>1&1),x.set(B.x,B.y,B.z),this.uniformsNeedUpdate=!0)},ue(w)}function $e(o,e){o.traverse(t=>{t.isMesh&&(t.userData.wash=e)})}function uo(o={}){let{color:e=10205878,...t}=o;return ie(e,{opacity:.2,transparent:!0,edge:[3.2,1,1.2],rim:[12,.45],sheen:.5,mottle:.9,gran:.3,scale:.8,streak:[2,.5],pool:1,gaps:0,cast:.4,...t})}function Xe(o,e=1,t=1,n={}){let{alpha:r=!0,color:i=16777215,order:a=4,...c}=n,u=ie(i,{map:o,mapAlpha:r,ink:0,pool:0,gaps:0,gran:.5,mottle:.3,scale:.6,settle:0,bleed:.3,lowEdge:0,polygonOffset:!0,...c}),f=new s.Mesh(new s.PlaneGeometry(e,t),u);return f.receiveShadow=!0,f.renderOrder=a,f}var bt={microcement:{color:12168598,mottle:1.3,gran:.8,scale:.3,streak:[1,.5],drip:[2.3,.3],pool:.8,gaps:.5,settle:1.1,bleed:1.5},floorTile:{color:14275266,mottle:.8,gran:.6,scale:.4,pool:.6,gaps:.4,settle:0,hatch:{axis:[1,0,0],axis2:[0,0,1],perUnit:1/.6,alpha:.3,width:.8,wobble:.02}},oak:{color:11831890,mottle:1,gran:.6,scale:.9,streak:[.3,2.6],drip:[.25,1.4],pool:.8,gaps:.5,hatch:{axis:[0,1,0],perUnit:22,alpha:.2,width:.7,wobble:1.6}},stone:{color:13617079,mottle:.8,gran:.8,scale:.8,pool:.6,gaps:.6},black:{color:4012600,mottle:.6,gran:.5,scale:2,pool:.3,gaps:.4},mirror:{color:13227730,mottle:1.2,gran:.4,scale:.9,streak:[2.4,.5],pool:.7,gaps:.2,bleed:1.6,settle:.4,ink:.6},teal:{color:3108210,mottle:1.3,gran:1,scale:1,pool:1,gaps:.9,settle:0,bleed:1.2},tealSmall:{color:2842467,mottle:.9,gran:.8,scale:3,pool:.4,gaps:.6},lamp:{color:16509368,glow:[16309399,.9],gran:.2,mottle:.2},litWindow:{color:16172131,glow:[15906640,.75],gran:.5,mottle:1,scale:1.5,haze:.2,pool:.8},siding:{color:10196365,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,1,0],perUnit:5.2,alpha:.42,width:.7,wobble:.14}},roof:{color:9078143,mottle:1.2,gran:.8,scale:.4,streak:[.4,1.8],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,0,1],perUnit:3.6,alpha:.36,width:.7,wobble:.1}},trim:{color:15986916,mottle:.9,gran:.8,scale:.9,pool:.7,gaps:.7,haze:.4},porcelain:{color:16184558,mottle:.5,gran:.4,scale:1.4,pool:.5,gaps:.2,bleed:.5,settle:.8},almond:{color:15129282,mottle:.8,gran:.6,scale:1.2,pool:.6,gaps:.3,bleed:.8,settle:.8},chrome:{color:12963793,mottle:1,gran:.3,scale:2.4,streak:[2.2,.5],pool:.4,gaps:.6,bleed:1.4},brass:{color:12885066,mottle:.9,gran:.5,scale:2.4,pool:.4,gaps:.4,bleed:1},lumber:{color:14928022,mottle:.9,gran:.6,scale:1.2,streak:[.3,2.6],drip:[.25,1.4],pool:.7,gaps:.5,hatch:{axis:[1,0,1],perUnit:26,alpha:.14,width:.6,wobble:1.8}},backer:{color:11907752,mottle:1,gran:1,scale:.6,pool:.6,gaps:.5},membrane:{color:15633221,mottle:1.2,gran:.9,scale:.7,streak:[1,.5],pool:.8,gaps:.5,bleed:1},grout:{color:13221038,mottle:.7,gran:.9,scale:.8,pool:.3,gaps:.2},wallTile:{color:15260108,mottle:.7,gran:.5,scale:2.2,pool:.9,gaps:.3,settle:.6,ink:.45},pex:{color:13780282,mottle:.6,gran:.4,scale:3,pool:0,gaps:0},leaf:{color:8231548,mottle:1.2,gran:.8,scale:6,pool:0,gaps:0,bleed:1.6,ink:.5},fabric:{color:3108210,mottle:1.3,gran:1,scale:2.4,pool:.8,gaps:.6,settle:.6,bleed:1.2},skin:{color:14198402,mottle:.7,gran:.4,scale:3,pool:0,gaps:0,bleed:.8,soft:.06},cloth:{color:3356218,mottle:1,gran:.7,scale:2.6,pool:0,gaps:.3,bleed:1,soft:.05},fur:{color:15855076,mottle:.9,gran:.9,scale:4,pool:0,gaps:0,bleed:.8,soft:.07},vanPaint:{color:8224900,mottle:1.1,gran:.6,scale:.45,streak:[2.2,.6],drip:[.4,.9],pool:0,gaps:0,settle:.6,bleed:1.2},darkSiding:{color:3882303,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.6,hatch:{axis:[1,0,1],perUnit:4.2,alpha:.5,width:.8,wobble:.1}},rubber:{color:3092015,mottle:.7,gran:.7,scale:2,pool:0,gaps:.3},lawn:{color:10135672,mottle:1.2,gran:.9,scale:.25,pool:0,gaps:.2,bleed:1.4}};function Ze(o,e={}){let t=bt[o];if(!t)throw new Error(`npr.surface: no surface called "${o}"`);let{color:n,...r}={...t,...e};return ie(n,r)}var fo=new s.Color;function Ke(o,e,t=.7){let n=new s.ShaderMaterial({uniforms:{...A,uColor:{value:j(o)},uOpacity:{value:t},uWash:{value:1}},defines:{},transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2,vertexShader:"varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",fragmentShader:`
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
      }`});n.onBeforeRender=function(i,a,c,u,f){let h=f.userData.wash??1;this.uniforms.uWash.value!==h&&(this.uniforms.uWash.value=h,this.uniformsNeedUpdate=!0)},ue(n);let r=new s.Mesh(new s.PlaneGeometry(e*2,e*2),n);return r.renderOrder=5,r}var Rt=`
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
`,Tt=`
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
`,Le=new WeakMap;function Mt(o){if(Le.has(o))return;let e=o.attributes.position,t=o.attributes.normal,n=new Map,r=a=>`${Math.round(e.getX(a)*1e4)},${Math.round(e.getY(a)*1e4)},${Math.round(e.getZ(a)*1e4)}`;for(let a=0;a<e.count;a++){let c=r(a),u=n.get(c)||[0,0,0];u[0]+=t.getX(a),u[1]+=t.getY(a),u[2]+=t.getZ(a),n.set(c,u)}let i=new Float32Array(e.count*3);for(let a=0;a<e.count;a++){let c=n.get(r(a)),u=Math.hypot(c[0],c[1],c[2])||1;i[a*3]=c[0]/u,i[a*3+1]=c[1]/u,i[a*3+2]=c[2]/u}o.setAttribute("nprN",new s.BufferAttribute(i,3)),Le.set(o,!0)}var Ue=new Map;function St(o){let e=Math.round(o*100),t=Ue.get(e);return t||(t=new s.ShaderMaterial({uniforms:{...A,uHullW:{value:e/100}},defines:{NPR_SMOOTHN:1},vertexShader:Rt,fragmentShader:Tt,side:s.BackSide}),ue(t),Ue.set(e,t)),t}function po(o,e=1.5){Mt(o.geometry);let t=St(e),n;return o.isInstancedMesh?(n=new s.InstancedMesh(o.geometry,t,o.count),n.instanceMatrix=o.instanceMatrix):n=new s.Mesh(o.geometry,t),n.castShadow=!1,n.receiveShadow=!1,n.userData.nprHull=!0,n.layers.set(ht),o.add(n),n}var Ht=`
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
`,Ve=class{constructor(e,t={}){if(this.renderer=e,this.mode=t.mode||"post",this.samples=t.samples??0,this.depthEdges=!!t.depthEdges,ye.direct=this.mode!=="post",this.mode==="post"&&!ye.mrt&&(ye.mrt=!0,mt()),this.noiseRT=pt(e,256),this.noise=this.noiseRT.texture,A.uNoise.value=this.noise,A.uDirect.value=ye.direct?1:0,this.look={deckle:new s.Vector4(14,14,14,14),deckleShape:new s.Vector4(26,80,5,1),deckleScale:!0,washAll:1,lightDir:new s.Vector3(-.25,.85,.46).normalize()},this.deckleK=1,this.rt=null,this.clearInk=new Float32Array([.5,.5,0,0]),this.paperClear=new s.Color,this.size=new s.Vector2(2,2),this.dpr=1,this.line=[t.lineWidth??1.15,t.wobble??1.5],this.mode==="post"){this.mat=new s.ShaderMaterial({uniforms:{...A,tColor:{value:null},tInk:{value:null},tDepth:{value:null},uNearFar:{value:new s.Vector2(.1,100)},uLine:{value:new s.Vector4(this.line[0],this.line[1],t.lifts??.7,t.crease??.72)},uPost:{value:new s.Vector4(t.pooling??.16,t.poolRadius??2.6,t.colorWobble??.6,1)}},defines:this.depthEdges?{NPR_DEPTH_EDGES:1}:{},vertexShader:Oe,fragmentShader:Ht,depthTest:!1,depthWrite:!1,blending:s.NoBlending}),this.mat.toneMapped=!1,this.fsScene=new s.Scene;let n=new s.Mesh(Be(),this.mat);n.frustumCulled=!1,this.fsScene.add(n),this.fsCam=new s.Camera}}setSize(e,t,n,r){if(this.size.set(e,t),this.dpr=n,A.uRes.value.set(e,t),A.uDpr.value=n,r&&(this.deckleK=Math.min(1,Math.max(.4,r/820))),this.mode!=="post")return;if(r){let a=Math.min(1,Math.max(.72,r/820)),c=this.mat.uniforms.uLine.value;c.x=this.line[0]*a,c.y=this.line[1]*a}this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose());let i=this.depthEdges?new s.DepthTexture(e,t):null;this.rt=new s.WebGLRenderTarget(e,t,{count:2,samples:this.samples,depthBuffer:!0,depthTexture:i,type:s.UnsignedByteType,format:s.RGBAFormat,minFilter:s.LinearFilter,magFilter:s.LinearFilter,generateMipmaps:!1}),this.mat.uniforms.tColor.value=this.rt.textures[0],this.mat.uniforms.tInk.value=this.rt.textures[1],this.mat.uniforms.tDepth.value=i}setInk(e){this.mat&&(this.mat.uniforms.uPost.value.w=e)}setPooling(e){this.mat&&(this.mat.uniforms.uPost.value.x=e)}render(e,t,n){let r=this.renderer;A.uNoise.value=this.noise,A.uRes.value.copy(this.size),A.uDpr.value=this.dpr,A.uDirect.value=this.mode==="post"?0:1;let i=this.look,a=i.deckleScale?this.deckleK:1;if(A.uDeckle.value.copy(i.deckle),A.uDeckleShape.value.set(i.deckleShape.x*a,i.deckleShape.y*a,i.deckleShape.z,i.deckleShape.w),A.uWashAll.value=i.washAll,A.uLightDir.value.copy(i.lightDir),r.info.reset(),r.autoClear=!1,this.mode==="post"){let c=A.uPaper.value;this.paperClear.setRGB(c.x,c.y,c.z),r.setRenderTarget(this.rt),r.setClearColor(this.paperClear,1),r.clear(!0,!0,!1);let u=r.getContext();u.clearBufferfv(u.COLOR,1,this.clearInk),r.render(e,t),r.setRenderTarget(null),r.setClearColor(0,0),r.clear(!0,!0,!1),this.mat.uniforms.uNearFar.value.set(t.near,t.far),r.render(this.fsScene,this.fsCam)}else r.setRenderTarget(null),r.setClearColor(0,0),r.clear(!0,!0,!1),r.render(e,t);n&&n.children.length&&(r.clearDepth(),r.render(n,t))}restore(){this.noiseRT&&qe(this.renderer,this.noiseRT)}dispose(){this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose(),this.rt=null),this.noiseRT&&(this.noiseRT.dispose(),this.noiseRT=null),A.uNoise.value===this.noise&&(A.uNoise.value=null),this.mat&&(this.mat.dispose(),this.fsScene.children[0].geometry.dispose(),this.mat=null)}};import*as l from"three";var ot=1600/687,kt=.795,Pt=16776435,zt=new l.TextureLoader;function Dt(o,e,t){let n=zt.load(o,e,void 0,t);return n.colorSpace=l.NoColorSpace,n.anisotropy=4,n.generateMipmaps=!0,n.minFilter=l.LinearMipmapLinearFilter,n}var _t=`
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
`;function Qe(o,e={}){let t=e.key===!1?null:e.key||[.5,.93],n=[0,1,2].map(a=>new l.Vector4(...e.solid&&e.solid[a]||[2,2,2,2])),r=new l.ShaderMaterial({uniforms:{...A,uArt:{value:o},uRect:{value:new l.Vector4(...e.rect||[0,0,1,1])},uKey:{value:new l.Vector4(t?t[0]:0,t?t[1]:1,t?1:0,e.glaze===!1?0:1)},uPale:{value:new l.Vector4(...e.pale||[2,2,2,2])},uPaleKey:{value:new l.Vector3(...e.paleKey||[.27,.4],e.pale?1:0)},uGate:{value:new l.Vector4(...e.clearAbove||[-1,.01],...e.solidBelow||[3,.01])},uSolid:{value:n},uFeather:{value:new l.Vector4(...e.feather||[0,0,0,0])},uFx:{value:new l.Vector4(e.opacity??1,e.fade??0,e.final?1:0,e.wobble??.04)},uArtPaper:{value:j(e.paper??Pt)}},defines:{},vertexShader:"varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",fragmentShader:_t,transparent:!0,premultipliedAlpha:!0,depthWrite:!1,depthTest:!e.final});r.toneMapped=!1,e.final||ue(r);let i=new l.Mesh(rt(),r);return i.userData.piece={rect:e.rect||[0,0,1,1],dist:e.dist??30,grow:e.grow??1,shift:e.shift||[0,0],feather:e.feather||[0,0,0,0]},i.renderOrder=e.order??-20,i.frustumCulled=!1,i}var Ye=null;function rt(){return Ye||(Ye=new l.PlaneGeometry(1,1))}function At(o,e,t={}){let n=t.aspect??ot,r=2*Math.max(t.cover??1.08,(t.minHeight??.5)*n/o),i=r*o/n,a=t.focusU??.5,c=t.focusX??0;return{x0:c-a*r,yTop:e+(t.horizonV??kt)*i,w:r,h:i,horizonNdc:e,focusX:c}}var Ct=new l.Vector3;var be=new l.Quaternion,at=new l.Vector3;function Je(o,e,t,n,r,i,a){let c=e.projectionMatrix.elements;o.position.set(a*(t+c[8])/c[0],a*(n+c[9])/c[5],-a).applyMatrix4(e.matrixWorld),e.matrixWorld.decompose(Ct,be,at),o.quaternion.copy(be),o.scale.set(2*r*a/c[0],2*i*a/c[5],1),o.updateMatrixWorld()}function It(o,e,t,n,r=.04,i=0){let a=o.userData.piece.rect,c=n*((a[2]-a[0])*ot)/(a[3]-a[1]);return o.position.set(e,i+n/2-r,t),o.quaternion.identity(),o.scale.set(c,n,1),o.userData.stand=!0,o}function Nt(o,e={}){let t=it(e.seed??7),n=e.y??0,r=[],i=[],a=[],c=[];for(let w of o){let v=w.n??3+Math.floor(t()*4);for(let H=0;H<v;H++){let m=(v>1?H/(v-1)-.5:0)*1.5+(t()-.5)*.5,E=w.s*(.55+t()*.75),T=w.x+(t()-.5)*w.s*.4,y=w.z+(t()-.5)*w.s*.3,G=3,M=r.length/3;for(let C=0;C<=G;C++){let b=C/G,k=T+Math.sin(m)*E*b*b*.9,$=n+E*b*(1-.3*b*Math.abs(m));r.push(k,$,y,k,$,y),i.push(-1,1),a.push(b,b)}for(let C=0;C<G;C++){let b=M+C*2;c.push(b,b+1,b+2,b+1,b+3,b+2)}}}let u=new l.BufferGeometry;u.setAttribute("position",new l.Float32BufferAttribute(r,3)),u.setAttribute("aSide",new l.Float32BufferAttribute(i,1)),u.setAttribute("aT",new l.Float32BufferAttribute(a,1)),u.setIndex(c);let f=new l.ShaderMaterial({uniforms:{...A,uColor:{value:j(e.color??3883060)},uOpacity:{value:e.opacity??.6},uWidth:{value:e.width??1.5},uFade:nt},defines:{},transparent:!0,depthWrite:!1,side:l.DoubleSide,vertexShader:`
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
      }`});ue(f);let h=new l.Mesh(u,f);return h.frustumCulled=!1,h.renderOrder=e.order??-6,h}var nt={value:new l.Vector2(16,36)};function Gt(o,e={}){let t=new l.ShaderMaterial({uniforms:{...A,uColor:{value:j(e.color??5200453)},uOpacity:{value:e.opacity??.45}},defines:{},transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1,vertexShader:`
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
      }`});ue(t);let n=new l.PlaneGeometry(2,2);n.rotateX(-Math.PI/2);let r=new l.InstancedMesh(n,t,o.length),i=new l.Matrix4,a=new l.Quaternion,c=new l.Vector3(0,1,0);return o.forEach((u,f)=>{a.setFromAxisAngle(c,u.rot??0),i.compose(new l.Vector3(u.x,(e.y??0)+.015,u.z),a,new l.Vector3(u.r*(u.sx??1),1,u.r)),r.setMatrixAt(f,i)}),r.instanceMatrix.needsUpdate=!0,r.frustumCulled=!1,r.renderOrder=e.order??-7,r}function Wt(o={}){let e=new l.PlaneGeometry(2.5,2.5,1,1);e.rotateX(-Math.PI/2);let t=ie(o.color??10132338,{ground:[1,1,o.soft??.08],ink:0,gran:.9,mottle:1,pool:0,gaps:.2,scale:o.scale??.07,streak:[1,2],settle:0,bleed:1.2,haze:.5,cast:1,opacity:o.opacity??.96,lowEdge:0,border:0,groundWobble:o.wobble??.36});t.polygonOffset=!0,t.polygonOffsetFactor=2,t.polygonOffsetUnits=2;let n=new l.Mesh(e,t);return n.scale.set(o.rx??16,1,o.rz??14),n.userData.nprSeed={x:0,y:0,z:0},n.receiveShadow=!0,n.renderOrder=o.order??-35,n.frustumCulled=!1,n}var Ee=new l.Vector3,K=new l.Vector3,Se=new l.Vector3;function Ft(o,e,t,n={}){let r=e.projectionMatrix.elements,i=n.y??0;e.matrixWorld.decompose(Se,be,at),K.set(0,0,-1).applyQuaternion(be),K.y=0,K.lengthSq()<1e-6?K.set(0,0,-1):K.normalize(),Ee.set(r[8]/r[0],(t+r[9])/r[5],-1).applyQuaternion(be);let a=n.maxReach??90,c=a;if(Ee.y<-1e-5){let H=(i-Se.y)/Ee.y;c=Math.min(a,Math.max(2,(Ee.x*K.x+Ee.z*K.z)*H))}let u=-(n.behind??1.5),f=c*(n.spread??1),h=(f-u)/2/.86,w=Math.max(n.rxMin??24,h*1.6),v=(f+u)/2;return o.position.set(Se.x+K.x*v,i,Se.z+K.z*v),o.rotation.set(0,Math.atan2(-K.x,-K.z),0),o.scale.set(w,1,h),o.updateMatrixWorld(),c}var Lt=new l.Matrix4;function Ae(o,e=3){let t=0,n=0;for(let E of o)t+=E.geo.attributes.position.count,n+=E.geo.index?E.geo.index.count:E.geo.attributes.position.count;let r=new Float32Array(t*3),i=new Float32Array(t*3),a=new Float32Array(t*2),c=new Float32Array(t*3),u=new Float32Array(t),f=new(t>65535?Uint32Array:Uint16Array)(n),h=new l.Vector3,w=new l.Matrix3,v=0,H=0;o.forEach((E,T)=>{let y=E.geo,G=E.matrix||Lt;w.getNormalMatrix(G);let M=y.attributes.position,C=y.attributes.normal,b=y.attributes.uv,k=y.attributes.color,$=j(E.color??16777215);for(let x=0;x<M.count;x++){h.fromBufferAttribute(M,x).applyMatrix4(G),r[(v+x)*3]=h.x,r[(v+x)*3+1]=h.y,r[(v+x)*3+2]=h.z,h.fromBufferAttribute(C,x).applyMatrix3(w).normalize(),i[(v+x)*3]=h.x,i[(v+x)*3+1]=h.y,i[(v+x)*3+2]=h.z,b&&(a[(v+x)*2]=b.getX(x),a[(v+x)*2+1]=b.getY(x));let B=k?k.getX(x):1;c[(v+x)*3]=Math.min(1,$.x*B),c[(v+x)*3+1]=Math.min(1,$.y*B),c[(v+x)*3+2]=Math.min(1,$.z*B),u[v+x]=E.id??T}if(y.index)for(let x=0;x<y.index.count;x++)f[H++]=y.index.getX(x)+v;else for(let x=0;x<M.count;x++)f[H++]=v+x;v+=M.count});let m=new l.BufferGeometry;return m.setAttribute("position",new l.BufferAttribute(r,3)),m.setAttribute("normal",new l.BufferAttribute(i,3)),m.setAttribute("uv",new l.BufferAttribute(a,2)),m.setAttribute("color",new l.BufferAttribute(c,3)),m.setAttribute("aId",new l.BufferAttribute(u,1)),m.setIndex(new l.BufferAttribute(f,1)),m.computeBoundingSphere(),m.computeBoundingBox(),m.userData.nprBorder=e,m}var et=(o=0,e=0,t=0,n=0,r=0,i=0,a=[1,1,1])=>new l.Matrix4().compose(new l.Vector3(o,e,t),new l.Quaternion().setFromEuler(new l.Euler(r,n,i,"YXZ")),new l.Vector3(...a));function it(o){let e=o>>>0;return()=>{e|=0,e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}}function Ut(o,e,t,n){let r=[],i=[],a=[],c=[],u=[],f=[],h=[];for(let m=0;m<t;m++){let E=m/t*Math.PI*2+(n()-.5)*.3,T=m%2===0,y=o*(T?1:.52)*(.76+n()*.48),G=T?-e*(.45+n()*.55):-e*.05*n();f.push([Math.cos(E)*y,G,Math.sin(E)*y,E]);let M=o*.5*(.85+n()*.3);h.push([Math.cos(E)*M,e*(.42+n()*.1),Math.sin(E)*M,E])}let w=o/e,v=(m,E=w)=>{let T=Math.hypot(1,E);return[Math.cos(m)/T,E/T,Math.sin(m)/T]};for(let m=0;m<t;m++){let E=(m+1)%t,T=f[m],y=f[E],G=h[m],M=h[E],C=y[3]<T[3]?y[3]+Math.PI*2:y[3],b=r.length/3;r.push(0,e,0,G[0],G[1],G[2],M[0],M[1],M[2],T[0],T[1],T[2],y[0],y[1],y[2]),i.push(...v((T[3]+C)/2),...v(T[3]),...v(C),...v(T[3],w*.7),...v(C,w*.7)),a.push((m+.5)/t,1,m/t,.5,(m+1)/t,.5,m/t,0,(m+1)/t,0),c.push(.7,.7,.7,.9,.9,.9,.9,.9,.9,1.08,1.08,1.08,1.08,1.08,1.08),u.push(b,b+2,b+1,b+1,b+2,b+4,b+1,b+4,b+3)}let H=new l.BufferGeometry;return H.setAttribute("position",new l.Float32BufferAttribute(r,3)),H.setAttribute("normal",new l.Float32BufferAttribute(i,3)),H.setAttribute("uv",new l.Float32BufferAttribute(a,2)),H.setAttribute("color",new l.Float32BufferAttribute(c,3)),H.setIndex(u),H}var me=(o,e,t)=>o+(e-o)*t,he=(o,e,t)=>Math.min(t,Math.max(e,o)),Vt=(o,e,t)=>{let n=j(o),r=j(e);return Math.round(me(n.x,r.x,t)*255)<<16|Math.round(me(n.y,r.y,t)*255)<<8|Math.round(me(n.z,r.z,t)*255)};function Ot(o=1,e={}){let t=it(o),n=e.tiers??11,r=e.sides??12,i=new l.CylinderGeometry(.004,.019,.95,7,1,!0);i.translate(0,.475,0);{let u=i.attributes.uv;for(let f=0;f<u.count;f++)u.setX(f,u.getX(f)*.4)}let a=[{geo:i,color:e.trunk??8221545,id:0}];for(let u=0;u<n;u++){let f=u/(n-1),h=me(.2,.9,Math.pow(f,.86)),w=me(.16,.085,f),v=me(.185,.028,Math.pow(f,.78))*(.74+t()*.5);a.push({geo:Ut(v,w,r,t),matrix:et((t()-.5)*.02,h,(t()-.5)*.02,t()*6.28,(t()-.5)*.2,(t()-.5)*.2),color:Vt(e.dark??5207149,e.light??8627866,f*.7+t()*.3),id:u+1})}let c=new l.ConeGeometry(.011,.11,5,1,!0);return a.push({geo:c,matrix:et(0,.955,0),color:e.light??8627866,id:n+1}),Ae(a)}function Bt(o,e={}){let t=Ot(e.seed??3,e),n=ie(16777215,{vertexColors:!0,partId:!0,side:l.DoubleSide,erode:e.erode??.34,gran:1,mottle:1.5,pool:1,gaps:.35,scale:1.4,streak:[1,.6],drip:[.5,.5],settle:.6,bleed:1.8,haze:1,ink:e.ink??.6,bands:[.24,.5],soft:.06,shadowWob:.3,hatchUv:[34,0,.26,.7],lowEdge:[1.3,.75,1],mist:e.mist!==!1}),r=new l.InstancedMesh(t,n,o.length),i=new l.Matrix4,a=new l.Quaternion,c=new l.Euler,u=new Float32Array(o.length*3);return o.forEach((f,h)=>{c.set((f.lean??0)*.5,f.rot??h*2.4,f.lean??0),a.setFromEuler(c);let w=f.h*(f.wide??1);i.compose(new l.Vector3(f.x,f.y??0,f.z),a,new l.Vector3(w,f.h,w)),r.setMatrixAt(h,i);let v=j(f.tint??16777215);u[h*3]=v.x,u[h*3+1]=v.y,u[h*3+2]=v.z}),r.instanceColor=new l.InstancedBufferAttribute(u,3),r.instanceMatrix.needsUpdate=!0,r.castShadow=!0,r.receiveShadow=!0,r.frustumCulled=!1,r}var qt=[{name:"sky",art:"wc-sky-rainier.jpg",depth:400,gain:.145,slip:.3,zoom:.25,full:!0,reachTop:!0,key:!1,feather:[.03,.035,.03,.3],wobble:.09,grow:1.25,order:-50},{name:"water",art:"wc-water-ferry.jpg",depth:38,gain:.14,slip:.22,zoom:.5,full:!0,rect:[0,.42,1,1],clearAbove:[.5,.03],solidBelow:[.808,.012],solid:[[.148,.775,.315,.86]],feather:[.02,0,.02,.06],grow:1.15,order:-40},{name:"near",art:"wc-fore-craftsman.jpg",depth:14,gain:.108,slip:.14,zoom:.5,full:!0,rect:[0,0,1,1],shift:[0,.1],grow:1.1,solid:[[.515,.662,.745,.8],[.74,.635,.872,.8],[.605,.54,.655,.6]],feather:[0,0,0,.1],order:-30,groundV:.905,mistV:[.835,.8]},{name:"front",art:"wc-fore-craftsman.jpg",follow:"near",overlay:!0,rect:[0,0,.24,1],key:[.4,.92],pale:[.085,.56,.26,.86],feather:[.07,0,.25,.08],order:10}],jt={art:"wc-fore-craftsman.jpg",key:[.42,.74],glaze:!1,feather:[.12,.08,.12,.22],sprigs:{a:{rect:[.452,.735,.492,.875],pale:[.474,.72,.5,.808],paleKey:[.1,.2]},b:[.322,.825,.368,.935]},spots:[{sprig:"a",at:[160,.55],h:.62},{sprig:"b",at:[38,.3],h:.42},{sprig:"a",at:[-8,.6],h:.7},{sprig:"b",at:[188,1],h:.5},{sprig:"b",at:[118,.35],h:.36},{sprig:"a",at:[-22,3.9],h:.66}]},$t=[[-1,-2.5,-2.6,6.4],[-1,-1.1,-5.6,4.6],[1,5,-8.6,7],[1,1,-10.4,5.4],[-1,-8.1,-5.5,6.6],[-1,-10.6,-11.5,7.4],[-1,-.6,-12.5,5.2],[1,-.8,-12.8,4.6],[1,7.1,-10.5,6.4],[1,10.1,-12.5,7.2],[1,12.1,-7.5,6.4],[-1,-14.1,-8,6.8],[-1,-13.5,3.5,6.2],[1,14.2,2.5,6.6]],De=(o,e)=>e>1e-6?e*Math.tanh(o/e):0,tt=2.94,Xt=.15,_e={lift:.035,feather:.03,wobble:.07};function vo(o,e={}){let t=e.base??new URL("../assets/img/",import.meta.url).href,n={cover:1.16,minHeight:.5,horizonMax:.4,...e.frame||{}},r={rx:2.3,rz:2,x:0,z:0,...e.footprint||{}},i=e.ground&&e.ground.y||0,a={group:new l.Group,overlayGroup:new l.Group,layers:{},pieces:[],plants:[],ground:null,tufts:null,firs:null,frame:null,reach:0,isReady:!1};a.group.name="pnw-world",a.overlayGroup.name="pnw-world-front",o.scene.add(a.group),(o.overlay||o.scene).add(a.overlayGroup);let c=new Map,u=0,f=!1,h;a.ready=new Promise(p=>{h=p});let w=o.canvas,v=e.wait!==!1&&w&&w.classList;v&&(w.classList.remove("wc-ready"),w.classList.add("wc-wait"));let H=()=>{if(a.isReady)return;a.isReady=!0,fe=!0,o.invalidate();let p=()=>{v&&(w.classList.remove("wc-wait"),w.classList.add("wc-ready")),h(a)};if(typeof o.renderNow=="function"&&!o.running)try{o.renderNow(0)}catch{}requestAnimationFrame(()=>requestAnimationFrame(p)),setTimeout(p,400)},m=p=>{if(c.has(p))return c.get(p);u++;let g=()=>{u--,fe=!0,o.invalidate(),u===0&&f&&H()},d=Dt(t+p,g,()=>{d.userData.failed=!0;for(let R of a.pieces)R.material.uniforms.uArt.value===d&&(R.visible=!1);for(let R of a.plants)R.material.uniforms.uArt.value===d&&(R.visible=!1);g()});return c.set(p,d),d},E=(e.layers||qt).map(p=>({...p}));for(let p of E){let{name:g,art:d,depth:R,gain:P,slip:X,zoom:Y,full:I,reachTop:z,follow:Z,overlay:L,groundV:re,mistV:xe,...ae}=p,ee=Qe(m(d),{...ae,final:!!L});ee.name="layer-"+g,ee.userData.spec=p,(L?a.overlayGroup:a.group).add(ee),a.layers[g]=ee,a.pieces.push(ee)}e.ground!==!1&&(a.ground=Wt({...e.ground||{}}),a.group.add(a.ground));let T=!(o.renderer&&o.renderer.shadowMap.enabled),y=e.plants===!1?null:{...jt,...e.plants||{}},G=y?m(y.art):null,M=p=>{p&&(a.group.remove(p),p.geometry&&p.geometry!==rt()&&p.geometry.dispose(),p.material&&p.material.dispose())};function C(){M(a.damp),M(a.firs),M(a.tufts),M(a.shade);for(let d of a.plants)M(d);if(a.damp=a.firs=a.tufts=a.shade=null,a.plants=[],e.damp??T){let d=Ke(5200453,Math.max(r.rx,r.rz)*1.9,.62);d.rotation.x=-Math.PI/2,d.scale.x=Math.max(1,r.rx/r.rz)*1.1,d.position.set(r.x+.3,i+.012,r.z-.2),d.renderOrder=-7,a.group.add(d),a.damp=d}let p=he(Math.max(r.rx,r.rz)/2.1,.6,1),g=e.firs===!1?[]:Array.isArray(e.firs)?e.firs:$t.map(([d,R,P,X],Y)=>({x:r.x+d*r.rx+R,z:r.z+P-(P<-3?Math.max(0,r.rz-2):0),h:X*p,rot:Y*2.4,wide:.9+Y*37%10*.024,lean:(Y*53%7-3)*.008}));if(g.length){a.firs=Bt(g,{seed:4,...e.firOpts||{}}),a.firs.castShadow=!1,a.group.add(a.firs);let d=o.look?o.look.lightDir:A.uLightDir.value,R=Math.hypot(d.x,d.z)||1;a.shade=Gt(g.map(P=>({x:P.x-d.x/R*P.h*.1,z:P.z-d.z/R*P.h*.1,r:P.h*.3,sx:1.25,rot:Math.atan2(d.x,d.z)+Math.PI/2})),{y:i,opacity:.42}),a.group.add(a.shade)}if(e.tufts!==!1){let d={count:150,radius:15,ring:46,seed:11,...e.tufts||{}},R=d.seed,P=()=>(R=R*16807%2147483647,R/2147483647),X=[];for(let I=0;I<d.ring;I++){let z=P()*Math.PI*2,Z=1.08+P()*.72;X.push({x:r.x+Math.cos(z)*r.rx*Z,z:r.z+Math.sin(z)*r.rz*Z,s:.16+P()*.2})}for(let I=0;I<d.count;I++){let z=P()*Math.PI*2,Z=Math.sqrt(P())*(d.radius+Math.max(r.rx,r.rz)-2.3);X.push({x:r.x+Math.cos(z)*Z*1.15,z:r.z+Math.sin(z)*Z-2,s:.14+P()*.24})}for(let I of g)for(let z=0;z<4;z++)X.push({x:I.x+(P()-.5)*1.2,z:I.z+.15+P()*.5,s:.2+P()*.25});let Y=I=>((I.x-r.x)/(r.rx+.05))**2+((I.z-r.z)/(r.rz+.05))**2>1;a.tufts=Nt(X.filter(Y),{y:i,...e.tuftOpts||{}}),a.group.add(a.tufts)}if(y)for(let d of y.spots){let R=d.at[0]*Math.PI/180,P=1+d.at[1]/Math.max(r.rx,r.rz),X=d.x??r.x+Math.cos(R)*r.rx*P,Y=d.z??r.z+Math.sin(R)*r.rz*P,I=y.sprigs[d.sprig],z=Array.isArray(I)?{rect:I}:I,Z=Qe(G,{...z,key:y.key,glaze:y.glaze,feather:y.feather,order:-5});It(Z,X,Y,d.h,.04,i),Z.visible=b&&!G.userData.failed,a.group.add(Z),a.plants.push(Z)}}let b=!0;C(),a.setFootprint=(p={})=>(Object.assign(r,p),k.pivot.set(r.x,i,r.z),C(),o.shadowsDirty&&o.shadowsDirty(),a.invalidate(),a),a.footprint=r;let k={set:!1,pivot:new l.Vector3(r.x,i,r.z),fwd:new l.Vector3(0,0,-1),layer:new Map},$=new l.Vector3,x=new l.Vector3,B=new l.Quaternion,Ce=new l.Vector3,Ie=new l.Vector3,ve=new l.Vector3,Re=new Float64Array(32),fe=!0,ft=p=>$.copy(k.pivot).addScaledVector(k.fwd,p.depth??30);function Ne(p,g,d){ve.copy(ft(g)).applyMatrix4(p.matrixWorldInverse);let R=Math.max(.5,ve.length());return d.x=ve.x/R,d.z=R,d}let Te={x:0,z:1};a.fit=(p,g={})=>{let d=p||o.camera;d.updateMatrixWorld(),d.matrixWorldInverse.copy(d.matrixWorld).invert(),g.pivot&&k.pivot.copy(g.pivot),d.matrixWorld.decompose(x,B,Ce),k.fwd.set(0,0,-1).applyQuaternion(B),k.fwd.y=0,k.fwd.lengthSq()<1e-6?k.fwd.set(0,0,-1):k.fwd.normalize();for(let R of E){if(R.follow)continue;let P=Ne(d,R,{x:0,z:1});k.layer.set(R.name,P)}return k.set=!0,fe=!0,o.invalidate(),a};let Q={mist:new l.Vector3(9,10,1),tuft:new l.Vector2(16,36),haze:new l.Vector2(15,60)},Ge=()=>{A.uMist.value.copy(Q.mist),nt.value.copy(Q.tuft),A.uHaze.value.copy(Q.haze)},He=new Map;a.update=p=>{let g=p||o.camera;g.updateMatrixWorld();let d=g.matrixWorld.elements,R=g.projectionMatrix.elements,P=!fe;for(let D=0;D<16;D++)(Re[D]!==d[D]||Re[16+D]!==R[D])&&(P=!1),Re[D]=d[D],Re[16+D]=R[D];if(P)return Ge(),!1;fe=!1,k.set||a.fit(g),g.matrixWorldInverse.copy(g.matrixWorld).invert(),g.matrixWorld.decompose(x,B,Ce);let X=R[5]/R[0];Ie.set(0,0,-1).applyQuaternion(B);let Y=Math.asin(he(-Ie.y,-1,1)),I=-R[9]+R[5]*Math.tan(he(Y,-1.2,1.2)),z=I<=0?I:De(I,n.horizonMax),Z=typeof n.focusU=="function"?n.focusU(X):n.focusU??(X<.8?.64:.5),L=At(X,z,{...n,focusU:Z});a.frame=L;let re=.03,xe=null,ae=null;for(let D of a.pieces){let _=D.userData.spec;if(_.follow)continue;let{rect:U,grow:ge,shift:se,feather:V}=D.userData.piece,de=k.layer.get(_.name)||{x:0,z:1};Ne(g,_,Te);let te=he(1+(_.zoom??.5)*(de.z/Te.z-1),.8,1.7),N=(U[2]-U[0])*.5*L.w*ge*te,W=(U[3]-U[1])*.5*L.h*ge*te,O=L.focusX+(L.x0+((U[0]+U[2])*.5+se[0])*L.w-L.focusX)*te,q=z+(L.yTop-((U[1]+U[3])*.5+se[1])*L.h-z)*te,le=0;if(_.full){let J=O-N+V[0]*2*N,oe=O+N-V[2]*2*N,ce=2+2*re;if(oe-J<ce){let we=ce/(oe-J)*1.01;te*=we,N*=we,W*=we,O=L.focusX+(O-L.focusX)*we,q=z+(q-z)*we,J=O-N+V[0]*2*N,oe=O+N-V[2]*2*N}let pe=Math.max(0,Math.min(-1-re-J,oe-1-re,_.slip??.2));le=De((_.gain??.1)*tt*(Te.x-de.x),pe),O+=le,O=he(O,1+re-(N-V[2]*2*N),-1-re+(N-V[0]*2*N))}else le=De((_.gain??.1)*tt*(Te.x-de.x),_.slip??.2),O+=le;if(_.reachTop){let J=q+W-V[1]*2*W;if(J<1+re&&J>z+.05){let oe=Math.min(1.6,(1+re-z)/(J-z)),ce=z+(q-W-z)*oe,pe=z+(q+W-z)*oe;q=(ce+pe)/2,W=(pe-ce)/2}}He.set(_.name,{slip:le,zoom:te,cx:O,cy:q,hw:N,hh:W});let Pe=g.far*(.9-.02*a.pieces.indexOf(D));Je(D,g,O,q,N,W,_.overlay?Math.min(10,g.far*.5):Pe),_.groundV!==void 0&&(xe=q+W-_.groundV*2*W),_.mistV&&(ae=[q+W-_.mistV[0]*2*W,q+W-_.mistV[1]*2*W])}for(let D of a.pieces){let _=D.userData.spec;if(!_.follow)continue;let U=He.get(_.follow),ge=a.layers[_.follow];if(!U||!ge)continue;let se=ge.userData.piece,{rect:V,grow:de,shift:te}=D.userData.piece,N=se.rect[0],W=se.rect[2],O=se.rect[1],q=se.rect[3],le=(V[0]+V[2])*.5+te[0],Pe=(V[1]+V[3])*.5+te[1],J=U.cx+(le-(N+W)*.5)/(W-N)*2*U.hw,oe=U.cy-(Pe-(O+q)*.5)/(q-O)*2*U.hh,ce=(V[2]-V[0])/(W-N)*U.hw*de,pe=(V[3]-V[1])/(q-O)*U.hh*de;Je(D,g,J,oe,ce,pe,_.overlay?Math.min(10,g.far*.5):g.far*.8)}xe===null&&(xe=Math.min(z-.08,L.yTop-1.03*L.h));let ee=Math.min(xe,I-.02);a.ground&&(a.reach=Ft(a.ground,g,ee,{y:i,spread:1.35}),a.ground.material.uniforms.uGroundCut.value.set(ee+_e.lift,_e.feather,_e.wobble)),ae?Q.mist.set(ae[0]-Xt*Math.max(0,ae[0]-ee),Math.max(ae[1],ae[0]+.02),1):Q.mist.set(z-.1,z,1);let We=Math.hypot(x.x-k.pivot.x,x.z-k.pivot.z);Q.tuft.set(We+5,We+26);let Fe=x.distanceTo(k.pivot);Q.haze.set(Fe+4,Fe+50),Ge();for(let D of a.plants){D.rotation.set(0,Math.atan2(x.x-D.position.x,x.z-D.position.z),0),D.updateMatrixWorld(),ve.set(D.position.x,i,D.position.z).project(g);let _=he((ve.y-Q.mist.x)/Math.max(1e-4,Q.mist.y-Q.mist.x),0,1);D.material.uniforms.uFx.value.x=1-_*_*(3-2*_)}return!0},a.invalidate=()=>{fe=!0,o.invalidate()},a.setPaintings=p=>{b=!!p;for(let g of a.pieces)g.visible=p&&!g.material.uniforms.uArt.value.userData.failed;for(let g of a.plants)g.visible=p&&!g.material.uniforms.uArt.value.userData.failed;a.invalidate()},a.state=He;let ke=null;return typeof o.beforeDraw=="function"?ke=o.beforeDraw(p=>{a.update(p),f||(f=!0,u===0&&setTimeout(H,0))}):f=!0,a.dispose=()=>{if(!a.disposed){a.disposed=!0,typeof ke=="function"&&ke(),M(a.damp),M(a.firs),M(a.tufts),M(a.shade);for(let p of a.plants)M(p);for(let p of a.pieces)p.material.dispose();a.ground&&(a.ground.geometry.dispose(),a.ground.material.dispose());for(let p of c.values())p.dispose();o.scene.remove(a.group),(o.overlay||o.scene).remove(a.overlayGroup)}},typeof o.onDispose=="function"&&o.onDispose(a.dispose),u===0&&f&&H(),o.invalidate(),a}import*as F from"three";import{RoundedBoxGeometry as Zt}from"three/addons/RoundedBoxGeometry.js";var Kt=Math.PI,Eo=Kt/2,Qt=(...o)=>new F.Vector3(...o),bo=(o,e)=>{let t=new F.Group;return t.name=e,o.add(t),t};function Yt(o,e,t,n,r=!1){let i=new F.Mesh(t,n);return i.castShadow=r,i.receiveShadow=!0,i.name=e,o.add(i),i}var st=(o,e,t,n,r,i=0,a=0,c=0,u)=>({geo:o,color:r,id:u,matrix:new F.Matrix4().makeRotationFromEuler(new F.Euler(i,a,c,"YXZ")).setPosition(e,t,n)});function Jt(o,e,t,n,r,i,a=16777215,c=0){return st(c?new Zt(n,r,i,1,c):new F.BoxGeometry(n,r,i),o,e,t,a)}var Ro=(o,e,t,n,r,i,a=0,c=0,u=24)=>st(new F.CylinderGeometry(n,n,r,u),o,e,t,i,a,0,c);function eo(o,e,t,n=ie(16777215,{vertexColors:!0,partId:!0}),r=!1,i=3){let a=Ae(t,i);for(let c of t)c.geo.dispose();return Yt(o,e,a,n,r)}function To(o,e,t=.42){$e(o,e),o.traverse(n=>{let r=n.material?.uniforms;if(!r?.uInkW)return;let i=n.userData.preset??={ink:r.uInkW.value,hatch:r.uHatch.value.y,edge:r.uEdge.value.y,rim:r.uRim.value.y,sheen:r.uSheen.value},a=t+(1-t)*e;r.uInkW.value=i.ink*a,r.uHatch.value.y=i.hatch*a,r.uEdge.value.y=i.edge*a,r.uRim.value.y=i.rim*a,r.uSheen.value=i.sheen*e})}function Mo(o,{cx:e,cz:t,width:n,depth:r,thickness:i=.2,markWidth:a}){let c=t+r/2;return{base:eo(o,"Limestone plinth",[Jt(e,-i/2-.022,t,n,i,r,16777215,.014)],Ze("stone",{color:14998214,ink:.72,lowEdge:1})),...to(o,e,-i/2-.022,c,a)}}function to(o,e,t,n,r){let i=document.createElement("canvas").getContext("2d");i.canvas.width=1536,i.canvas.height=160,i.font="600 118px Inter",i.textAlign="center",i.fillStyle="#2C2B2E";let a="DuetRight · West Seattle",c=i.measureText("D");i.fillText(a,768,121,1490);let u=r*160/1536,f=Xe(new F.CanvasTexture(i.canvas),r,u,{gran:0,mottle:0,cast:0});f.name="Maker",f.position.set(e,t,n+.002),o.add(f);let h=f.position.x-Math.min(i.measureText(a).width,1490)*r/3072;return{mark:f,measure(w){let v=f.position.y+(c.actualBoundingBoxAscent-41)*u/160,H=f.position.y-(41+c.actualBoundingBoxDescent)*u/160;f.updateWorldMatrix(!0,!1);let m=(C,b)=>w.toScreen(Qt(C-f.position.x,b-f.position.y,0).applyMatrix4(f.matrixWorld)),E=m(h,v),T=m(h,H),y=Math.hypot(E.x-T.x,E.y-T.y),G=u*118/160,M=m(h,H).y-m(h,H+G).y;return f.visible=y>=7&&M>=9.6,{cap:y,emPx:M,visible:f.visible,corners:[E,T,m(2*e-h,v),m(2*e-h,H)]}}}}function So(o){let e=new Set;o.traverse(t=>{if(t.isInstancedMesh&&e.add(t),t.geometry&&e.add(t.geometry),t.material){e.add(t.material);let n=t.material.uniforms?.uMap?.value;n&&e.add(n)}});for(let t of e)t.dispose();return o.removeFromParent(),e.size}import*as S from"three";import{RoomEnvironment as oo}from"three/addons/RoomEnvironment.js";import{RoundedBoxGeometry as ro}from"three/addons/RoundedBoxGeometry.js";var lt=o=>window.matchMedia(o).matches,ao=new URLSearchParams(location.search);function no(){let o=ao.get("q");if(o==="low"||o==="mid"||o==="high")return o;let e=lt("(max-width: 760px)"),t=lt("(pointer: coarse)"),n=navigator.hardwareConcurrency||4,r=navigator.deviceMemory||8;return n<=2||r<=2?"low":e||t||n<=4||r<=4?"mid":"high"}function io(){document.documentElement.classList.add("no-webgl")}var so=.6,lo=3840*2160;var ct=class{constructor(e,t={}){this.canvas=e,this.tier=t.tier||no();let n=t.dprCaps||{high:2,mid:1.5,low:1};this.dprMax=n[this.tier]??1,this.dpr=Math.min(window.devicePixelRatio||1,this.dprMax);let r=new S.WebGLRenderer({canvas:e,antialias:t.antialias??this.tier!=="low",alpha:!0,powerPreference:"high-performance"});r.setPixelRatio(this.dpr),r.setClearColor(0,0),r.outputColorSpace=S.SRGBColorSpace,r.toneMapping=t.toneMapping??S.NeutralToneMapping,r.toneMappingExposure=t.exposure??1,r.shadowMap.enabled=t.shadows!==!1&&this.tier!=="low",r.shadowMap.type=S.PCFSoftShadowMap,t.shadowAutoUpdate===!1&&(r.shadowMap.autoUpdate=!1,r.shadowMap.needsUpdate=!0),t.infoAutoReset===!1&&(r.info.autoReset=!1),this.renderer=r,this.scene=new S.Scene,this.camera=new S.PerspectiveCamera(t.fov||35,1,t.near||.05,t.far||200),t.env!==!1&&(this._makeEnv(),this.scene.environmentIntensity=t.envIntensity??.55),this.updaters=[],this.visible=!0,this.pageVisible=!document.hidden,this.dirty=!0,this.running=!1,this.time=0,this.slowFrames=0,this.io=new IntersectionObserver(i=>{for(let a of i)this.visible=a.isIntersecting;this.visible&&this.invalidate()},{rootMargin:"120px"}),this.io.observe(e),this._onVisibility=()=>{this.pageVisible=!document.hidden,this.pageVisible&&this.invalidate()},document.addEventListener("visibilitychange",this._onVisibility),this.ro=new ResizeObserver(()=>this.resize()),this.ro.observe(e),this._tick=this._tick.bind(this),this.contextLost=!1,this._onLost=i=>this._lost(i),this._onRestored=()=>this._back(),e.addEventListener("webglcontextlost",this._onLost,!1),e.addEventListener("webglcontextrestored",this._onRestored,!1),this.resize()}_makeEnv(){let e=new S.PMREMGenerator(this.renderer);this._envRT=e.fromScene(new oo,.04),this.scene.environment=this._envRT.texture,e.dispose()}_lost(e){if(this.disposed||(e&&e.preventDefault&&e.preventDefault(),this.contextLost))return;this.contextLost=!0,this.running=!1;let t=this.canvas.closest(".stage"),n=this.canvas.closest(".stage-section"),r=window.DR,i=!!(t&&r&&r.useStills&&document.body&&document.body.classList.contains("v2")&&this.canvas.classList.contains("stage-canvas"));if(i||console.warn("[kit] WebGL context lost: the 3D stopped, showing the still picture instead"),this._lostUI=null,t&&r&&r.useStills){let a=i?this.degraded>=2:t.classList.contains("use-stills");r.useStills(t);let c=t.querySelector(".stage-still");c&&c.hidden&&c.getAttribute("src")&&(c.hidden=!1),this._lostUI={st:t,had:a}}else if(n){let a=n.classList.contains("ctx-lost");n.classList.add("ctx-lost"),this._lostUI={sec:n,had:a}}else io(),this._lostUI={doc:!0}}_back(){if(this.disposed||!this.contextLost)return;try{this._envRT&&this._makeEnv(),this._restored()}catch(n){console.warn("[kit] the WebGL context came back but the scene could not be rebuilt; the still stays",n);return}this.contextLost=!1;let e=this._lostUI||{};this._lostUI=null;let t=document.documentElement;if(e.st&&!e.had){e.st.classList.remove("use-stills");let n=e.st.querySelector(".stage-still");n&&!t.classList.contains("no-webgl")&&(n.hidden=!0),document.querySelector(".stage.use-stills")||t.classList.remove("dr-stills")}e.sec&&!e.had&&e.sec.classList.remove("ctx-lost"),e.doc&&t.classList.remove("no-webgl"),this.resize()}_restored(){}resize(){let e=Math.max(1,this.canvas.clientWidth),t=Math.max(1,this.canvas.clientHeight);if(!this.dprFixed){let n=Math.max(1,Math.sqrt(lo/(e*t))),r=Math.min(this.dprWant??this.dpr,n);this.dprWant===void 0&&(this.dprWant=this.dpr),Math.abs(r-this.dpr)>.01&&(this.dpr=r,this.renderer.setPixelRatio(r))}this.renderer.setSize(e,t,!1),this.width=e,this.height=t,this._sized(e,t),this.camera.aspect=e/t,this.camera.updateProjectionMatrix(),this.onResize&&this.onResize(e,t),this.invalidate()}_sized(){}draw(){this.renderer.render(this.scene,this.camera)}onFrame(e){return this.updaters.push(e),()=>{let t=this.updaters.indexOf(e);t>=0&&this.updaters.splice(t,1)}}dispose(){this.disposed||(this.disposed=!0,this.canvas.removeEventListener("webglcontextlost",this._onLost,!1),this.canvas.removeEventListener("webglcontextrestored",this._onRestored,!1),this.io.disconnect(),this.ro.disconnect(),document.removeEventListener("visibilitychange",this._onVisibility),this.updaters.length=0,this.onResize=null,this.renderer.dispose())}invalidate(){this.dirty=!0,!this.running&&this.visible&&this.pageVisible&&!this.disposed&&!this.contextLost&&(this.running=!0,this.last=performance.now(),requestAnimationFrame(this._tick))}_tick(e){if(!this.visible||!this.pageVisible||this.disposed||this.contextLost){this.running=!1;return}let t=Math.min(.05,Math.max(1e-4,(e-this.last)/1e3)),n=t*so;this.last=e,this.time+=n;let r=!1;for(let i of this.updaters)i(n,this.time)&&(r=!0);if(this.disposed){this.running=!1;return}(r||this.dirty)&&(this.draw(),this.dirty=!1,this._adapt(t,r)),r?requestAnimationFrame(this._tick):this.running=!1}renderNow(e=90){if(!(this.contextLost||this.disposed)){for(let t=0;t<e;t++){this.time+=1/60;for(let n of this.updaters)n(1/60,this.time)}this.draw(),this.dirty=!1}}_adapt(e,t){t&&(e>1/38?this.slowFrames++:this.slowFrames=Math.max(0,this.slowFrames-1),this.slowFrames>45&&this.dpr>1&&(this.dpr=Math.max(1,this.dpr-.25),this.dprWant=this.dpr,this.renderer.setPixelRatio(this.dpr),this.renderer.setSize(this.width,this.height,!1),this._sized(this.width,this.height),this.slowFrames=0))}},ut=new Map;function zo(o,e,t,n=.015,r=3){let i=Math.max(5e-4,Math.min(n,Math.min(o,e,t)/2-5e-4)),a=[o,e,t,i,r].map(u=>+(+u).toFixed(4)).join(","),c=ut.get(a);return c||(c=new ro(o,e,t,r,i),ut.set(a,c)),c}var Do=new S.TextureLoader;export{S as a,ct as b,zo as c,A as d,ht as e,co as f,ie as g,uo as h,Xe as i,bt as j,Ze as k,Ke as l,po as m,Ve as n,Dt as o,Qe as p,Nt as q,Gt as r,Wt as s,Ae as t,et as u,Ot as v,vo as w,Eo as x,Qt as y,bo as z,st as A,Jt as B,Ro as C,eo as D,To as E,Mo as F,So as G};
