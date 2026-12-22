import*as S from"three";import{RoomEnvironment as ao}from"three/addons/RoomEnvironment.js";import{RoundedBoxGeometry as ro}from"three/addons/RoundedBoxGeometry.js";var ht=t=>window.matchMedia(t).matches,so=new URLSearchParams(location.search);function io(){let t=so.get("q");if(t==="low"||t==="mid"||t==="high")return t;let e=ht("(max-width: 760px)"),o=ht("(pointer: coarse)"),a=navigator.hardwareConcurrency||4,n=navigator.deviceMemory||8;return a<=2||n<=2?"low":e||o||a<=4||n<=4?"mid":"high"}function xt(){document.documentElement.classList.add("no-webgl")}var lo=.6,co=3840*2160;var Re=class{constructor(e,o={}){this.canvas=e,this.tier=o.tier||io();let a=o.dprCaps||{high:2,mid:1.5,low:1};this.dprMax=a[this.tier]??1,this.dpr=Math.min(window.devicePixelRatio||1,this.dprMax);let n=new S.WebGLRenderer({canvas:e,antialias:o.antialias??this.tier!=="low",alpha:!0,powerPreference:"high-performance"});n.setPixelRatio(this.dpr),n.setClearColor(0,0),n.outputColorSpace=S.SRGBColorSpace,n.toneMapping=o.toneMapping??S.NeutralToneMapping,n.toneMappingExposure=o.exposure??1,n.shadowMap.enabled=o.shadows!==!1&&this.tier!=="low",n.shadowMap.type=S.PCFSoftShadowMap,o.shadowAutoUpdate===!1&&(n.shadowMap.autoUpdate=!1,n.shadowMap.needsUpdate=!0),o.infoAutoReset===!1&&(n.info.autoReset=!1),this.renderer=n,this.scene=new S.Scene,this.camera=new S.PerspectiveCamera(o.fov||35,1,o.near||.05,o.far||200),o.env!==!1&&(this._makeEnv(),this.scene.environmentIntensity=o.envIntensity??.55),this.updaters=[],this.visible=!0,this.pageVisible=!document.hidden,this.dirty=!0,this.running=!1,this.time=0,this.slowFrames=0,this.io=new IntersectionObserver(r=>{for(let i of r)this.visible=i.isIntersecting;this.visible&&this.invalidate()},{rootMargin:"120px"}),this.io.observe(e),this._onVisibility=()=>{this.pageVisible=!document.hidden,this.pageVisible&&this.invalidate()},document.addEventListener("visibilitychange",this._onVisibility),this.ro=new ResizeObserver(()=>this.resize()),this.ro.observe(e),this._tick=this._tick.bind(this),this.contextLost=!1,this._onLost=r=>this._lost(r),this._onRestored=()=>this._back(),e.addEventListener("webglcontextlost",this._onLost,!1),e.addEventListener("webglcontextrestored",this._onRestored,!1),this.resize()}_makeEnv(){let e=new S.PMREMGenerator(this.renderer);this._envRT=e.fromScene(new ao,.04),this.scene.environment=this._envRT.texture,e.dispose()}_lost(e){if(this.disposed||(e&&e.preventDefault&&e.preventDefault(),this.contextLost))return;this.contextLost=!0,this.running=!1;let o=this.canvas.closest(".stage"),a=this.canvas.closest(".stage-section"),n=window.DR,r=!!(o&&n&&n.useStills&&document.body&&document.body.classList.contains("v2")&&this.canvas.classList.contains("stage-canvas"));if(r||console.warn("[kit] WebGL context lost: the 3D stopped, showing the still picture instead"),this._lostUI=null,o&&n&&n.useStills){let i=r?this.degraded>=2:o.classList.contains("use-stills");n.useStills(o);let s=o.querySelector(".stage-still");s&&s.hidden&&s.getAttribute("src")&&(s.hidden=!1),this._lostUI={st:o,had:i}}else if(a){let i=a.classList.contains("ctx-lost");a.classList.add("ctx-lost"),this._lostUI={sec:a,had:i}}else xt(),this._lostUI={doc:!0}}_back(){if(this.disposed||!this.contextLost)return;try{this._envRT&&this._makeEnv(),this._restored()}catch(a){console.warn("[kit] the WebGL context came back but the scene could not be rebuilt; the still stays",a);return}this.contextLost=!1;let e=this._lostUI||{};this._lostUI=null;let o=document.documentElement;if(e.st&&!e.had){e.st.classList.remove("use-stills");let a=e.st.querySelector(".stage-still");a&&!o.classList.contains("no-webgl")&&(a.hidden=!0),document.querySelector(".stage.use-stills")||o.classList.remove("dr-stills")}e.sec&&!e.had&&e.sec.classList.remove("ctx-lost"),e.doc&&o.classList.remove("no-webgl"),this.resize()}_restored(){}resize(){let e=Math.max(1,this.canvas.clientWidth),o=Math.max(1,this.canvas.clientHeight);if(!this.dprFixed){let a=Math.max(1,Math.sqrt(co/(e*o))),n=Math.min(this.dprWant??this.dpr,a);this.dprWant===void 0&&(this.dprWant=this.dpr),Math.abs(n-this.dpr)>.01&&(this.dpr=n,this.renderer.setPixelRatio(n))}this.renderer.setSize(e,o,!1),this.width=e,this.height=o,this._sized(e,o),this.camera.aspect=e/o,this.camera.updateProjectionMatrix(),this.onResize&&this.onResize(e,o),this.invalidate()}_sized(){}draw(){this.renderer.render(this.scene,this.camera)}onFrame(e){return this.updaters.push(e),()=>{let o=this.updaters.indexOf(e);o>=0&&this.updaters.splice(o,1)}}dispose(){this.disposed||(this.disposed=!0,this.canvas.removeEventListener("webglcontextlost",this._onLost,!1),this.canvas.removeEventListener("webglcontextrestored",this._onRestored,!1),this.io.disconnect(),this.ro.disconnect(),document.removeEventListener("visibilitychange",this._onVisibility),this.updaters.length=0,this.onResize=null,this.renderer.dispose())}invalidate(){this.dirty=!0,!this.running&&this.visible&&this.pageVisible&&!this.disposed&&!this.contextLost&&(this.running=!0,this.last=performance.now(),requestAnimationFrame(this._tick))}_tick(e){if(!this.visible||!this.pageVisible||this.disposed||this.contextLost){this.running=!1;return}let o=Math.min(.05,Math.max(1e-4,(e-this.last)/1e3)),a=o*lo;this.last=e,this.time+=a;let n=!1;for(let r of this.updaters)r(a,this.time)&&(n=!0);if(this.disposed){this.running=!1;return}(n||this.dirty)&&(this.draw(),this.dirty=!1,this._adapt(o,n)),n?requestAnimationFrame(this._tick):this.running=!1}renderNow(e=90){if(!(this.contextLost||this.disposed)){for(let o=0;o<e;o++){this.time+=1/60;for(let a of this.updaters)a(1/60,this.time)}this.draw(),this.dirty=!1}}_adapt(e,o){o&&(e>1/38?this.slowFrames++:this.slowFrames=Math.max(0,this.slowFrames-1),this.slowFrames>45&&this.dpr>1&&(this.dpr=Math.max(1,this.dpr-.25),this.dprWant=this.dpr,this.renderer.setPixelRatio(this.dpr),this.renderer.setSize(this.width,this.height,!1),this._sized(this.width,this.height),this.slowFrames=0))}},mt=new Map;function f0(t,e,o,a=.015,n=3){let r=Math.max(5e-4,Math.min(a,Math.min(t,e,o)/2-5e-4)),i=[t,e,o,r,n].map(l=>+(+l).toFixed(4)).join(","),s=mt.get(i);return s||(s=new ro(t,e,o,n,r),mt.set(i,s)),s}var Yo=new S.TextureLoader;import*as g from"three";var oe=t=>new g.Vector3((t>>16&255)/255,(t>>8&255)/255,(t&255)/255),u0={uNoise:{value:null},uRes:{value:new g.Vector2(2,2)},uDpr:{value:1},uDirect:{value:0},uPaper:{value:oe(16776698)},uInk:{value:oe(2894638)},uInkAlpha:{value:.7},uLightDir:{value:new g.Vector3(-.25,.85,.46).normalize()},uGlaze1:{value:new g.Vector3(.905,.915,.91)},uGlaze2:{value:new g.Vector3(.87,.89,.9)},uGlazeS:{value:new g.Vector3(.76,.8,.82)},uSkyTint:{value:new g.Vector3(.965,.99,1)},uGroundTint:{value:new g.Vector3(1,.985,.94)},uHazeColor:{value:oe(15133927)},uHaze:{value:new g.Vector2(15,60)},uGrain:{value:.012},uDeckle:{value:new g.Vector4(14,14,14,14)},uDeckleShape:{value:new g.Vector4(26,80,5,1)},uWashAll:{value:1},uWashSweep:{value:.6},uSunInv:{value:1/18},uMist:{value:new g.Vector3(9,10,1)}},fe=`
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
`,bt=`
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;function vt(){let t=new g.BufferGeometry;return t.setAttribute("position",new g.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),t}var fo=`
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
`;function uo(t,e=256){let o=new g.WebGLRenderTarget(e,e,{type:g.UnsignedByteType,format:g.RGBAFormat,depthBuffer:!1,wrapS:g.RepeatWrapping,wrapT:g.RepeatWrapping,minFilter:g.LinearMipmapLinearFilter,magFilter:g.LinearFilter,generateMipmaps:!0});return yt(t,o)}function yt(t,e){let o=new g.ShaderMaterial({vertexShader:bt,fragmentShader:fo,depthTest:!1,depthWrite:!1,blending:g.NoBlending}),a=new g.Scene,n=new g.Mesh(vt(),o);n.frustumCulled=!1,a.add(n);let r=t.getRenderTarget();return t.setRenderTarget(e),t.render(a,new g.Camera),t.setRenderTarget(r),o.dispose(),n.geometry.dispose(),e}var de={mrt:!1,direct:!1},Se=new Set,gt=30;function wt(t){let e=de.mrt?1:void 0;t.defines.NPR_MRT!==e&&(e?t.defines.NPR_MRT=1:delete t.defines.NPR_MRT,t.needsUpdate=!0)}function Mt(t){return t.defines||(t.defines={}),Se.has(t)||(Se.add(t),t.addEventListener("dispose",()=>Se.delete(t))),wt(t),t.toneMapped=!1,t}function po(){for(let t of Se)wt(t)}var ho=`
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
`,mo=`
#include <common>
#include <packing>
uniform bool receiveShadow;
#include <shadowmap_pars_fragment>
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${fe}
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
`,xo=0,We=new WeakMap;function bo(t){let e=t.userData.nprSeed;if(e&&typeof e.x=="number"&&typeof e.y=="number"&&typeof e.z=="number")return e;let o=We.get(t);return o||(o=new g.Vector3().setFromMatrixPosition(t.matrixWorld),We.set(t,o)),o}function Tt(t){return t.updateWorldMatrix(!0,!0),t.traverse(e=>{e.isMesh&&We.set(e,new g.Vector3().setFromMatrixPosition(e.matrixWorld))}),t}function vo(t){let e=t.userData.nprBorder;if(e===void 0){let o=t.type;e=o==="BoxGeometry"||o==="PlaneGeometry"||o==="RoundedBoxGeometry"?3:o==="CylinderGeometry"||o==="ConeGeometry"?2:0,t.userData.nprBorder=e}return e}function yo(t){t.premultiplyAlpha&&t.colorSpace===g.NoColorSpace||(t.premultiplyAlpha=!0,t.colorSpace=g.NoColorSpace,t.image&&(t.needsUpdate=!0))}function g0(t,e={}){let o=e.map||null,a=!!(o&&e.mapAlpha),n=!!e.transparent||e.opacity!==void 0&&e.opacity<1||!!e.ground||a,r={};n&&(r.NPR_BLEND=1),o&&(r.NPR_MAP=1,a?(r.NPR_MAP_ALPHA=1,yo(o)):o.colorSpace===g.SRGBColorSpace&&(r.NPR_MAP_SRGB=1)),e.partId&&(r.NPR_PART_ID=1),e.tint==="linear"&&(r.NPR_TINT_LINEAR=1),e.flat&&(r.NPR_FLAT=1),e.mist&&(r.NPR_MIST=1);let i=e.hatch||null,s;if(e.edge)s=new g.Vector4(e.edge[0],e.edge[1]??1,e.edge[2]??1,0);else{let v=e.lowEdge??(n?0:1.2),w=Array.isArray(v)?v:[v*1.35,1,1];s=v?new g.Vector4(w[0],w[1]??1,w[2]??1,1):new g.Vector4(0,0,0,0)}let l=e.mapRepeat?[e.mapRepeat[0],e.mapRepeat[1],0,0]:o?[o.repeat.x,o.repeat.y,o.offset.x,o.offset.y]:[1,1,0,0],c=e.bands||[.19,.4],f={...g.UniformsUtils.clone(g.UniformsLib.lights),...u0,uColor:{value:oe(t)},uOpacity:{value:e.opacity??1},uMap:{value:o},uMapXf:{value:new g.Vector4(...l)},uTex:{value:new g.Vector4(e.gran??.6,e.mottle??.6,e.pool??.7,e.gaps??.5)},uTex2:{value:new g.Vector4(e.scale??.5,e.settle??.5,e.bleed??.6,e.haze??1)},uStreak:{value:new g.Vector2(...e.streak||[1,1])},uDrip:{value:new g.Vector2(...e.drip||[.37,.37])},uShade:{value:new g.Vector4(c[0],c[1],e.soft??.03,e.cast??1)},uShadowWob:{value:e.shadowWob??.1},uInkW:{value:e.ink??1},uGlow:{value:e.glow?new g.Vector4(...oe(e.glow[0]).toArray(),e.glow[1]):new g.Vector4(0,0,0,0)},uWash:{value:e.wash??1},uBorder:{value:new g.Vector2(1,1)},uEdge:{value:s},uErode:{value:e.erode??0},uGround:{value:e.ground?new g.Vector4(e.ground[0],e.ground[1],1,e.ground[2]??.1):new g.Vector4(1,1,0,.1)},uGroundWob:{value:e.groundWobble??.5},uGroundCut:{value:new g.Vector3(9,1,0)},uHatchA:{value:new g.Vector3(...i?i.axis:[0,0,0])},uHatchB:{value:new g.Vector3(...i&&i.axis2?i.axis2:[0,0,0])},uHatch:{value:i?new g.Vector4(i.perUnit??8,i.alpha??.3,i.width??.9,i.wobble??.25):new g.Vector4(0,0,0,0)},uHatchUv:{value:new g.Vector4(...e.hatchUv||[0,0,0,.8])},uSheen:{value:e.sheen??0},uRim:{value:new g.Vector2(...e.rim||[0,0])},uId:{value:e.id!==void 0?e.id*.6180339:++xo*.6180339},uIdHash:{value:e.id!==void 0?0:1},uSeed:{value:new g.Vector3}},p=new g.ShaderMaterial({uniforms:f,defines:r,vertexShader:ho,fragmentShader:mo,lights:!0,transparent:n,depthWrite:e.depthWrite??!n,side:e.side??g.FrontSide,vertexColors:!!e.vertexColors});n&&p.side===g.DoubleSide&&(p.forceSinglePass=!0),e.polygonOffset&&(p.polygonOffset=!0,p.polygonOffsetFactor=-2,p.polygonOffsetUnits=-2),p.userData.npr=!0;let h=f.uWash.value,M=e.border===void 0?-1:e.border===!0?3:e.border===!1?0:e.border,x=f.uIdHash.value>0,u=3;return p.onBeforeRender=function(v,w,R,E,D){let A=D.userData.wash??h,C=M>=0?M:vo(E),H=this.uniforms,b=H.uSeed.value,j=x?bo(D):b;(H.uWash.value!==A||u!==C||b.x!==j.x||b.y!==j.y||b.z!==j.z)&&(H.uWash.value=A,u=C,H.uBorder.value.set(C&1,C>>1&1),b.set(j.x,j.y,j.z),this.uniformsNeedUpdate=!0)},Mt(p)}function E0(t,e){t.traverse(o=>{o.isMesh&&(o.userData.wash=e)})}function Ae(t={}){let{color:e=10205878,...o}=t;return g0(e,{opacity:.2,transparent:!0,edge:[3.2,1,1.2],rim:[12,.45],sheen:.5,mottle:.9,gran:.3,scale:.8,streak:[2,.5],pool:1,gaps:0,cast:.4,...o})}function Et(t,e=1,o=1,a={}){let{alpha:n=!0,color:r=16777215,order:i=4,...s}=a,l=g0(r,{map:t,mapAlpha:n,ink:0,pool:0,gaps:0,gran:.5,mottle:.3,scale:.6,settle:0,bleed:.3,lowEdge:0,polygonOffset:!0,...s}),c=new g.Mesh(new g.PlaneGeometry(e,o),l);return c.receiveShadow=!0,c.renderOrder=i,c}var je={microcement:{color:12168598,mottle:1.3,gran:.8,scale:.3,streak:[1,.5],drip:[2.3,.3],pool:.8,gaps:.5,settle:1.1,bleed:1.5},floorTile:{color:14275266,mottle:.8,gran:.6,scale:.4,pool:.6,gaps:.4,settle:0,hatch:{axis:[1,0,0],axis2:[0,0,1],perUnit:1/.6,alpha:.3,width:.8,wobble:.02}},oak:{color:11831890,mottle:1,gran:.6,scale:.9,streak:[.3,2.6],drip:[.25,1.4],pool:.8,gaps:.5,hatch:{axis:[0,1,0],perUnit:22,alpha:.2,width:.7,wobble:1.6}},stone:{color:13617079,mottle:.8,gran:.8,scale:.8,pool:.6,gaps:.6},black:{color:4012600,mottle:.6,gran:.5,scale:2,pool:.3,gaps:.4},mirror:{color:13227730,mottle:1.2,gran:.4,scale:.9,streak:[2.4,.5],pool:.7,gaps:.2,bleed:1.6,settle:.4,ink:.6},teal:{color:3108210,mottle:1.3,gran:1,scale:1,pool:1,gaps:.9,settle:0,bleed:1.2},tealSmall:{color:2842467,mottle:.9,gran:.8,scale:3,pool:.4,gaps:.6},lamp:{color:16509368,glow:[16309399,.9],gran:.2,mottle:.2},litWindow:{color:16172131,glow:[15906640,.75],gran:.5,mottle:1,scale:1.5,haze:.2,pool:.8},siding:{color:10196365,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,1,0],perUnit:5.2,alpha:.42,width:.7,wobble:.14}},roof:{color:9078143,mottle:1.2,gran:.8,scale:.4,streak:[.4,1.8],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,0,1],perUnit:3.6,alpha:.36,width:.7,wobble:.1}},trim:{color:15986916,mottle:.9,gran:.8,scale:.9,pool:.7,gaps:.7,haze:.4},porcelain:{color:16184558,mottle:.5,gran:.4,scale:1.4,pool:.5,gaps:.2,bleed:.5,settle:.8},almond:{color:15129282,mottle:.8,gran:.6,scale:1.2,pool:.6,gaps:.3,bleed:.8,settle:.8},chrome:{color:12963793,mottle:1,gran:.3,scale:2.4,streak:[2.2,.5],pool:.4,gaps:.6,bleed:1.4},brass:{color:12885066,mottle:.9,gran:.5,scale:2.4,pool:.4,gaps:.4,bleed:1},lumber:{color:14928022,mottle:.9,gran:.6,scale:1.2,streak:[.3,2.6],drip:[.25,1.4],pool:.7,gaps:.5,hatch:{axis:[1,0,1],perUnit:26,alpha:.14,width:.6,wobble:1.8}},backer:{color:11907752,mottle:1,gran:1,scale:.6,pool:.6,gaps:.5},membrane:{color:15633221,mottle:1.2,gran:.9,scale:.7,streak:[1,.5],pool:.8,gaps:.5,bleed:1},grout:{color:13221038,mottle:.7,gran:.9,scale:.8,pool:.3,gaps:.2},wallTile:{color:15260108,mottle:.7,gran:.5,scale:2.2,pool:.9,gaps:.3,settle:.6,ink:.45},pex:{color:13780282,mottle:.6,gran:.4,scale:3,pool:0,gaps:0},leaf:{color:8231548,mottle:1.2,gran:.8,scale:6,pool:0,gaps:0,bleed:1.6,ink:.5},fabric:{color:3108210,mottle:1.3,gran:1,scale:2.4,pool:.8,gaps:.6,settle:.6,bleed:1.2},skin:{color:14198402,mottle:.7,gran:.4,scale:3,pool:0,gaps:0,bleed:.8,soft:.06},cloth:{color:3356218,mottle:1,gran:.7,scale:2.6,pool:0,gaps:.3,bleed:1,soft:.05},fur:{color:15855076,mottle:.9,gran:.9,scale:4,pool:0,gaps:0,bleed:.8,soft:.07},vanPaint:{color:8224900,mottle:1.1,gran:.6,scale:.45,streak:[2.2,.6],drip:[.4,.9],pool:0,gaps:0,settle:.6,bleed:1.2},darkSiding:{color:3882303,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.6,hatch:{axis:[1,0,1],perUnit:4.2,alpha:.5,width:.8,wobble:.1}},rubber:{color:3092015,mottle:.7,gran:.7,scale:2,pool:0,gaps:.3},lawn:{color:10135672,mottle:1.2,gran:.9,scale:.25,pool:0,gaps:.2,bleed:1.4}};function N0(t,e={}){let o=je[t];if(!o)throw new Error(`npr.surface: no surface called "${t}"`);let{color:a,...n}={...o,...e};return g0(a,n)}var Zo=new g.Color;var Ko=`
${fe}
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
`;var go=`
uniform sampler2D tColor;
uniform sampler2D tInk;
#ifdef NPR_DEPTH_EDGES
uniform sampler2D tDepth;
uniform vec2 uNearFar;
#endif
${fe}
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
`,ze=class{constructor(e,o={}){if(this.renderer=e,this.mode=o.mode||"post",this.samples=o.samples??0,this.depthEdges=!!o.depthEdges,de.direct=this.mode!=="post",this.mode==="post"&&!de.mrt&&(de.mrt=!0,po()),this.noiseRT=uo(e,256),this.noise=this.noiseRT.texture,u0.uNoise.value=this.noise,u0.uDirect.value=de.direct?1:0,this.look={deckle:new g.Vector4(14,14,14,14),deckleShape:new g.Vector4(26,80,5,1),deckleScale:!0,washAll:1,lightDir:new g.Vector3(-.25,.85,.46).normalize()},this.deckleK=1,this.rt=null,this.clearInk=new Float32Array([.5,.5,0,0]),this.paperClear=new g.Color,this.size=new g.Vector2(2,2),this.dpr=1,this.line=[o.lineWidth??1.15,o.wobble??1.5],this.mode==="post"){this.mat=new g.ShaderMaterial({uniforms:{...u0,tColor:{value:null},tInk:{value:null},tDepth:{value:null},uNearFar:{value:new g.Vector2(.1,100)},uLine:{value:new g.Vector4(this.line[0],this.line[1],o.lifts??.7,o.crease??.72)},uPost:{value:new g.Vector4(o.pooling??.16,o.poolRadius??2.6,o.colorWobble??.6,1)}},defines:this.depthEdges?{NPR_DEPTH_EDGES:1}:{},vertexShader:bt,fragmentShader:go,depthTest:!1,depthWrite:!1,blending:g.NoBlending}),this.mat.toneMapped=!1,this.fsScene=new g.Scene;let a=new g.Mesh(vt(),this.mat);a.frustumCulled=!1,this.fsScene.add(a),this.fsCam=new g.Camera}}setSize(e,o,a,n){if(this.size.set(e,o),this.dpr=a,u0.uRes.value.set(e,o),u0.uDpr.value=a,n&&(this.deckleK=Math.min(1,Math.max(.4,n/820))),this.mode!=="post")return;if(n){let i=Math.min(1,Math.max(.72,n/820)),s=this.mat.uniforms.uLine.value;s.x=this.line[0]*i,s.y=this.line[1]*i}this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose());let r=this.depthEdges?new g.DepthTexture(e,o):null;this.rt=new g.WebGLRenderTarget(e,o,{count:2,samples:this.samples,depthBuffer:!0,depthTexture:r,type:g.UnsignedByteType,format:g.RGBAFormat,minFilter:g.LinearFilter,magFilter:g.LinearFilter,generateMipmaps:!1}),this.mat.uniforms.tColor.value=this.rt.textures[0],this.mat.uniforms.tInk.value=this.rt.textures[1],this.mat.uniforms.tDepth.value=r}setInk(e){this.mat&&(this.mat.uniforms.uPost.value.w=e)}setPooling(e){this.mat&&(this.mat.uniforms.uPost.value.x=e)}render(e,o,a){let n=this.renderer;u0.uNoise.value=this.noise,u0.uRes.value.copy(this.size),u0.uDpr.value=this.dpr,u0.uDirect.value=this.mode==="post"?0:1;let r=this.look,i=r.deckleScale?this.deckleK:1;if(u0.uDeckle.value.copy(r.deckle),u0.uDeckleShape.value.set(r.deckleShape.x*i,r.deckleShape.y*i,r.deckleShape.z,r.deckleShape.w),u0.uWashAll.value=r.washAll,u0.uLightDir.value.copy(r.lightDir),n.info.reset(),n.autoClear=!1,this.mode==="post"){let s=u0.uPaper.value;this.paperClear.setRGB(s.x,s.y,s.z),n.setRenderTarget(this.rt),n.setClearColor(this.paperClear,1),n.clear(!0,!0,!1);let l=n.getContext();l.clearBufferfv(l.COLOR,1,this.clearInk),n.render(e,o),n.setRenderTarget(null),n.setClearColor(0,0),n.clear(!0,!0,!1),this.mat.uniforms.uNearFar.value.set(o.near,o.far),n.render(this.fsScene,this.fsCam)}else n.setRenderTarget(null),n.setClearColor(0,0),n.clear(!0,!0,!1),n.render(e,o);a&&a.children.length&&(n.clearDepth(),n.render(a,o))}restore(){this.noiseRT&&yt(this.renderer,this.noiseRT)}dispose(){this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose(),this.rt=null),this.noiseRT&&(this.noiseRT.dispose(),this.noiseRT=null),u0.uNoise.value===this.noise&&(u0.uNoise.value=null),this.mat&&(this.mat.dispose(),this.fsScene.children[0].geometry.dispose(),this.mat=null)}};var ue=new URLSearchParams(location.search);var qe=new S.Vector2,Pe=class extends Re{constructor(e,o={}){super(e,{fov:24,near:1,far:400,...o,env:!1,antialias:!1,toneMapping:S.NoToneMapping,shadowAutoUpdate:!1,infoAutoReset:!1,dprCaps:o.dprCaps||{high:2,mid:2,low:1}}),ue.has("dpr")&&(this.dpr=parseFloat(ue.get("dpr"))||1,this.dprFixed=!0,this.renderer.setPixelRatio(this.dpr)),ue.get("shadows")==="0"&&(this.renderer.shadowMap.enabled=!1),this.path=o.path||ue.get("path")||(this.tier==="low"?"direct":"post"),this.path==="direct"&&this.camera.layers.enable(gt),this.overlay=new S.Scene,this.pipe=new ze(this.renderer,{mode:this.path,depthEdges:o.depthEdges??this.tier==="high",pooling:o.pooling??.5,...o.pipeline||{}}),this.look=this.pipe.look,this._before=[],this._cleanup=[],this.frames=0,this.degraded=0,this._glSeen=new Set,this._glPrograms=-1,this._glAlways=ue.get("glcheck")==="1",kt&&kt.push(this),this.sun=new S.DirectionalLight(16777215,1),this.sun.castShadow=this.renderer.shadowMap.enabled;let a=this.tier==="high"?1024:512;this.sun.shadow.mapSize.set(a,a),this.scene.add(this.sun,this.sun.target),this.setSun(o.sun||{}),this.resize()}setSun({dir:e,radius:o=9,center:a=[0,0,0]}={}){e&&this.look.lightDir.set(e[0],e[1],e[2]).normalize();let n=this.look.lightDir,r=this.sun;r.target.position.set(a[0],a[1],a[2]),r.position.copy(r.target.position).addScaledVector(n,o*1.6+2);let i=r.shadow.camera;i.left=-o,i.right=o,i.top=o,i.bottom=-o,i.near=.5,i.far=o*3.4+6,i.updateProjectionMatrix(),r.shadow.bias=-.0012,r.shadow.normalBias=Math.max(.03,3.2*o/r.shadow.mapSize.x),r.target.updateMatrixWorld(),r.updateMatrixWorld(),this.sunRadius=o,u0.uSunInv.value=1/(2*o),this.shadowsDirty()}shadowsDirty(){this.renderer.shadowMap.needsUpdate=!0,this.invalidate()}beforeDraw(e){return this._before.push(e),()=>{let o=this._before.indexOf(e);o>=0&&this._before.splice(o,1)}}onDispose(e){return this._cleanup.push(e),e}dispose(){if(!this.disposed){for(let e of this._cleanup.splice(0))try{e()}catch(o){console.warn(o)}this._before.length=0,this.onDrawn=null,this.pipe.dispose(),this.sun.shadow&&this.sun.shadow.dispose(),super.dispose();try{this.renderer.forceContextLoss()}catch{}}}_restored(){this.pipe.restore(),this.renderer.shadowMap.needsUpdate=!0,this._glPrograms=-1}_sized(e,o){this.pipe&&(this.renderer.getDrawingBufferSize(qe),this.pipe.setSize(qe.x,qe.y,this.dpr,Math.min(e,o)))}draw(){if(this.disposed)return;u0.uSunInv.value=1/(2*this.sunRadius);for(let n of this._before)n(this.camera);let e=this.renderer.shadowMap,o=e.enabled&&e.needsUpdate;this.pipe.render(this.scene,this.camera,this.overlay);let a=this.renderer.info.render;o?(this.shadowCalls=a.calls,this._recount||(this._recount=!0,setTimeout(()=>{this._recount=!1,this.invalidate()},0))):(this.calls=a.calls,this.tris=a.triangles),this.frames++,this._glCheck(),this.onDrawn&&this.onDrawn()}_glCheck(){let e=this.renderer.info.programs?this.renderer.info.programs.length:0;if(!this._glAlways&&this.frames>3&&e===this._glPrograms)return;this._glPrograms=e;let o=this.renderer.getContext();for(let a=0;a<4;a++){let n=o.getError();if(n===o.NO_ERROR||n===o.CONTEXT_LOST_WEBGL)break;if(this._glSeen.has(n))continue;this._glSeen.add(n);let r=n===o.INVALID_OPERATION?"INVALID_OPERATION":n===o.INVALID_VALUE?"INVALID_VALUE":n===o.INVALID_ENUM?"INVALID_ENUM":n===o.INVALID_FRAMEBUFFER_OPERATION?"INVALID_FRAMEBUFFER_OPERATION":n===o.OUT_OF_MEMORY?"OUT_OF_MEMORY":"0x"+n.toString(16);console.error(`[npr] WebGL error ${r} while drawing this stage (${this.path==="post"?"paper pass":"direct"}). The usual cause: a material in stage.scene that does not come from js/npr.js or js/world.js. See v2/notes/engine.md, 3.1.`)}}_adapt(e,o){super._adapt(e,o),o&&this.dpr<=1&&this.slowFrames>45&&this.degraded<2&&(this.slowFrames=0,this.degraded++,this.degraded===1?this.pipe.setPooling(0):(this.renderer.shadowMap.enabled=!1,this.sun.castShadow=!1))}toScreen(e,o={}){let a=wo.copy(e).project(this.camera);return o.x=(a.x*.5+.5)*this.width,o.y=(.5-a.y*.5)*this.height,o.z=a.z<1?1:-1,o}},wo=new S.Vector3;var kt=null;import*as k0 from"three";import{RoundedBoxGeometry as Eo}from"three/addons/RoundedBoxGeometry.js";import*as q from"three";var ln=1600/687;var cn=new q.TextureLoader;var dn=`
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${fe}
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
`;var fn=new q.Vector3;var un=new q.Quaternion,pn=new q.Vector3;var hn={value:new q.Vector2(16,36)};var mn=new q.Vector3,xn=new q.Vector3,bn=new q.Vector3;var To=new q.Matrix4;function Ce(t,e=3){let o=0,a=0;for(let u of t)o+=u.geo.attributes.position.count,a+=u.geo.index?u.geo.index.count:u.geo.attributes.position.count;let n=new Float32Array(o*3),r=new Float32Array(o*3),i=new Float32Array(o*2),s=new Float32Array(o*3),l=new Float32Array(o),c=new(o>65535?Uint32Array:Uint16Array)(a),f=new q.Vector3,p=new q.Matrix3,h=0,M=0;t.forEach((u,v)=>{let w=u.geo,R=u.matrix||To;p.getNormalMatrix(R);let E=w.attributes.position,D=w.attributes.normal,A=w.attributes.uv,C=w.attributes.color,H=oe(u.color??16777215);for(let b=0;b<E.count;b++){f.fromBufferAttribute(E,b).applyMatrix4(R),n[(h+b)*3]=f.x,n[(h+b)*3+1]=f.y,n[(h+b)*3+2]=f.z,f.fromBufferAttribute(D,b).applyMatrix3(p).normalize(),r[(h+b)*3]=f.x,r[(h+b)*3+1]=f.y,r[(h+b)*3+2]=f.z,A&&(i[(h+b)*2]=A.getX(b),i[(h+b)*2+1]=A.getY(b));let j=C?C.getX(b):1;s[(h+b)*3]=Math.min(1,H.x*j),s[(h+b)*3+1]=Math.min(1,H.y*j),s[(h+b)*3+2]=Math.min(1,H.z*j),l[h+b]=u.id??v}if(w.index)for(let b=0;b<w.index.count;b++)c[M++]=w.index.getX(b)+h;else for(let b=0;b<E.count;b++)c[M++]=h+b;h+=E.count});let x=new q.BufferGeometry;return x.setAttribute("position",new q.BufferAttribute(n,3)),x.setAttribute("normal",new q.BufferAttribute(r,3)),x.setAttribute("uv",new q.BufferAttribute(i,2)),x.setAttribute("color",new q.BufferAttribute(s,3)),x.setAttribute("aId",new q.BufferAttribute(l,1)),x.setIndex(new q.BufferAttribute(c,1)),x.computeBoundingSphere(),x.computeBoundingBox(),x.userData.nprBorder=e,x}var G=(t=0,e=0,o=0,a=0,n=0,r=0,i=[1,1,1])=>new q.Matrix4().compose(new q.Vector3(t,e,o),new q.Quaternion().setFromEuler(new q.Euler(n,a,r,"YXZ")),new q.Vector3(...i));var ko=Math.PI,n0=ko/2,v0=(...t)=>new k0.Vector3(...t),R0=(t,e)=>{let o=new k0.Group;return o.name=e,t.add(o),o};function H0(t,e,o,a,n=!1){let r=new k0.Mesh(o,a);return r.castShadow=n,r.receiveShadow=!0,r.name=e,t.add(r),r}var W0=(t,e,o,a,n,r=0,i=0,s=0,l)=>({geo:t,color:n,id:l,matrix:new k0.Matrix4().makeRotationFromEuler(new k0.Euler(r,i,s,"YXZ")).setPosition(e,o,a)});function o0(t,e,o,a,n,r,i=16777215,s=0){return W0(s?new Eo(a,n,r,1,s):new k0.BoxGeometry(a,n,r),t,e,o,i)}var j0=(t,e,o,a,n,r,i=0,s=0,l=24)=>W0(new k0.CylinderGeometry(a,a,n,l),t,e,o,r,i,0,s);function w0(t,e,o,a=g0(16777215,{vertexColors:!0,partId:!0}),n=!1,r=3){let i=Ce(o,r);for(let s of o)s.geo.dispose();return H0(t,e,i,a,n)}function Rt(t,e,o,a,n){let r=document.createElement("canvas").getContext("2d");r.canvas.width=1536,r.canvas.height=160,r.font="600 118px Inter",r.textAlign="center",r.fillStyle="#2C2B2E";let i="DuetRight · West Seattle",s=r.measureText("D");r.fillText(i,768,121,1490);let l=n*160/1536,c=Et(new k0.CanvasTexture(r.canvas),n,l,{gran:0,mottle:0,cast:0});c.name="Maker",c.position.set(e,o,a+.002),t.add(c);let f=c.position.x-Math.min(r.measureText(i).width,1490)*n/3072;return{mark:c,measure(p){let h=c.position.y+(s.actualBoundingBoxAscent-41)*l/160,M=c.position.y-(41+s.actualBoundingBoxDescent)*l/160;c.updateWorldMatrix(!0,!1);let x=(D,A)=>p.toScreen(v0(D-c.position.x,A-c.position.y,0).applyMatrix4(c.matrixWorld)),u=x(f,h),v=x(f,M),w=Math.hypot(u.x-v.x,u.y-v.y),R=l*118/160,E=x(f,M).y-x(f,M+R).y;return c.visible=w>=7&&E>=9.6,{cap:w,emPx:E,visible:c.visible,corners:[u,v,x(2*e-f,h),x(2*e-f,M)]}}}}function Ge(t){let e=new Set;t.traverse(o=>{if(o.isInstancedMesh&&e.add(o),o.geometry&&e.add(o.geometry),o.material){e.add(o.material);let a=o.material.uniforms?.uMap?.value;a&&e.add(a)}});for(let o of e)o.dispose();return t.removeFromParent(),e.size}import*as Ie from"three";var pe=Math.PI/180,A0=(t,e=0,o=1)=>t<e?e:t>o?o:t,P0=t=>(t=A0(t),t*t*(3-2*t)),$e=t=>1-(1-A0(t))**3,De=(t,e,o)=>t+(e-t)*o,he=(t,e,o=1.4)=>A0(t*(1+o)-o*e);function St({stage:t,model:e,world:o,stops:a,make:n,refresh:r,lens:i,quiet:s}){let l,c,f=0,p=!1,h=()=>window.DRTourNow,M=t.camera,x=i?new Ie.PerspectiveCamera(26,1,.2,60):M;i&&(x.layers.mask=M.layers.mask);function u(){if(l||p)return!!l;let k=new Ie.Group;k.name="Tour",k.visible=!1,t.scene.add(k);try{l=n({stage:t,root:k}),l.root=k,Tt(k),t.onDispose(()=>Ge(k))}catch(I){p=!0,k.removeFromParent(),console.error(I)}return!!l}let v=new Map;function w(k){return(I,N=l.tracks[I])=>{let B=N[0];for(let K=1;K<N.length;K++){let[z,L,X,a0,p0,Q]=N[K],$=v.get(z)??v.set(z,a.indexOf(z)).get(z),W=typeof p0=="function"?p0():p0;if($<k.n)B=W;else if($===k.n){let I0=k.cue(L,X,a0);Q==="step"?I0>=1&&(B=W):B=De(B,W,Q==="line"?I0:P0(I0))}else break}return B}}let R=["yaw","pitch","w","h","x","y","z","fov"],E=(k,I)=>{let N={fov:k.fov||26,yaw:k.yaw,pitch:k.pitch,w:k.w,h:k.h,x:k.at[0],y:k.at[1],z:k.at[2],...I?k.tall:{}};return I&&k.tall?.at&&([N.x,N.y,N.z]=k.tall.at),N};function D(k){let I=t.width<t.height*.9,N=E(l.home,I);for(let W=0;W<=k.n;W++)for(let[I0,i0,h0,F]of l.cameras[a[W]]||[]){let U=W<k.n?1:P0(k.cue(I0,i0,h0));if(U<=0)continue;let c0=E(F,I);for(let l0 of R)N[l0]=De(N[l0],c0[l0],U)}let B=k.off,K=k.calm?0:1,z=A0(N.yaw+1.5*K*Math.sin(k.all*.23)-B.az/pe,...l.around||[-75,80]),L=A0(N.pitch+.6*K*Math.sin(k.all*.17+1)+B.el/pe,...l.tilt||[-4,86]),X=N.fov,a0=Math.tan(X*pe/2),p0=Math.max(N.h/a0,N.w/(a0*x.aspect))/B.zoom,Q=z*pe,$=L*pe;x.fov=X,x.near=.2,x.position.set(N.x+Math.sin(Q)*Math.cos($)*p0,N.y+Math.sin($)*p0,N.z+Math.cos(Q)*Math.cos($)*p0),x.rotation.set(-$,Q,0,"YXZ"),x.updateProjectionMatrix(),x.updateMatrixWorld(),o?.update(x),l.seen?.(z,L,k,x)}function A(){let k=t.look,I=t.sun;c={deckle:k.deckle.clone(),shape:k.deckleShape.clone(),scale:k.deckleScale,dir:k.lightDir.toArray(),center:I.target.position.toArray(),radius:t.sunRadius,fov:x.fov,near:x.near,recount:t._recount},i&&(t.camera=x),k.deckle.set(0,0,0,0),k.deckleShape.set(0,0,0,0),k.deckleScale=!1,e.visible=!1,l.root.visible=!0,t._recount=!0,s?.(!0),l.enter?.()}let C=0,H;function b(){let k=h();if(!k?.on||!u())return;c||A();let I=t.canvas,N=Math.max(1,I.clientWidth),B=Math.max(1,I.clientHeight);if((N!==t.width||B!==t.height||f!==t.asked)&&(t.asked=f,t.desired=f?Math.min(devicePixelRatio||1,t.dprMax)*f:void 0,t.resize()),!H){H={};for(let z of a)H[z]=C,C+=window.DR_TOUR_TIMING[z].length}let K={id:k.id,n:a.indexOf(k.id),t:k.t,cue:k.cue,calm:k.calm,off:k.off,all:H[k.id]+k.t,tall:N<B*.9};K.val=w(K),l.sun&&t.setSun(l.sun(K)),l.update(K),D(K),t.renderer.shadowMap.needsUpdate=!0,t.draw()}return{get active(){return!!c},frame:b,build:u,exit(){if(!c)return;let k=t.look;k.deckle.copy(c.deckle),k.deckleShape.copy(c.shape),k.deckleScale=c.scale,t.setSun({dir:c.dir,center:c.center,radius:c.radius}),x.fov=c.fov,x.near=c.near,t._recount=!1,i&&(t.camera=M),s?.(!1),l.leave?.(),l.root.visible=!1,e.visible=!0,c=null,f=0,t.asked=0,t.desired=void 0,t.resize(),t.renderer.shadowMap.needsUpdate=!0,r()},quality(k){f=k},point:k=>l?l.spots.point(k):null,get set(){return l},stage:t}}var Xe=class extends Pe{resize(){if(this.disposed)return;let e=Math.sqrt(32e5/Math.max(1,this.canvas.clientWidth*this.canvas.clientHeight));this.dprWant=Math.min(this.desired??Math.min(devicePixelRatio||1,this.dprMax),e),this.dpr!==this.dprWant&&(this.dpr=this.dprWant,this.renderer.setPixelRatio(this.dpr)),super.resize()}invalidate(){}_tick(){this.running=!1}};function zt({make:t,stops:e}){let o=document.querySelector(".dr3d[data-dr-page]"),a=o.querySelector(".hero .sheet"),n=a.querySelector(".drawing"),r=o.querySelector(".tour-start"),i;function s(){let c=document.createElement("div"),f=document.createElement("canvas");c.className="drawing tour-own",c.style.visibility="hidden",c.setAttribute("aria-hidden","true"),c.append(f),n.after(c);let p=()=>{c.remove(),window.DRTourNow?.on||r.classList.add("none")};if(!f.getContext("webgl2",{alpha:!0,antialias:!1,powerPreference:"high-performance"}))return p();try{i=new Xe(f,{near:.35,far:400,fov:24,dprCaps:{high:2,mid:1.5,low:1},sun:{dir:[-.26,.78,.88],radius:2.5,center:[.75,1,.3]}}),i.fail=p;let h=R0(i.scene,"Model");i.onDispose(()=>Ge(h));let M=St({stage:i,model:h,stops:e,make:t,refresh(){},quiet(u){c.style.visibility=u?"visible":"hidden",n.style.visibility=u?"hidden":""}});i.ready=!0,f.addEventListener("webglcontextlost",p),window.DRTourRoom=M,dispatchEvent(new Event("dr-tour-room"));let x=window.requestIdleCallback||(u=>setTimeout(u,900));setTimeout(()=>x(()=>M.build()),600)}catch(h){console.error(h),p()}}if(o.hasAttribute("data-live"))return s();let l=new MutationObserver(()=>{o.hasAttribute("data-live")&&(l.disconnect(),setTimeout(s,400))});l.observe(o,{attributes:!0,attributeFilter:["data-live"]})}import*as Y0 from"three";var S0=Math.PI,F0=(t,e,o)=>new S.Vector3(t,e,o),Ro=(t,e)=>new S.Vector2(t,e),ve={black:4012600,nickel:12170151,gold:12885066,brass:12885066,choice:-1};var Z0={porcelain:16250351,almond:14931386,quartz:15855075,oak:14072720,walnut:8804668,linen:16051417,teal:1342087},So=({color:t,...e})=>e,M0=(t,e={})=>g0(16777215,{...So(je[t]),vertexColors:!0,partId:!0,shadowWob:.016,...e}),zo={porcelain:()=>M0("porcelain"),metal:()=>M0("black",{mottle:.45}),hw:()=>M0("black",{mottle:.45}),wood:()=>M0("oak",{hatch:{axis:[0,1,0],perUnit:34,alpha:.16,width:.6,wobble:1.2}}),stone:()=>M0("stone",{mottle:.45}),tile:()=>M0("wallTile",{mottle:.45,ink:.55,scale:.8,bleed:.5}),cloth:()=>M0("fabric",{mottle:.8,pool:.3,gaps:.25,side:S.DoubleSide}),drape:()=>M0("fabric",{mottle:.55,pool:.25,gaps:.15,ink:.8,side:S.DoubleSide}),leaf:()=>M0("fabric",{mottle:.5,pool:.3,gaps:.1,ink:.42,side:S.DoubleSide}),paint:()=>M0("trim",{haze:1}),mirror:()=>M0("mirror"),subway:()=>M0("wallTile",{mottle:.4,gran:.5,scale:.4,pool:.7,gaps:.4,settle:.4,bleed:.6,hatch:{axis:[1,0,1],axis2:[0,.305/.076,0],perUnit:1/.305,alpha:.24,width:.7,wobble:.02}}),field:()=>M0("wallTile",{map:Ao(),mapRepeat:[1/4,1/16],mottle:.3,gran:.45,scale:.3,pool:.3,gaps:0,settle:0,bleed:.3,ink:.8}),woodv:()=>M0("oak",{streak:[2.4,.3],hatch:{axis:[1,0,1],perUnit:60,alpha:.16,width:.6,wobble:1.2}}),flute:()=>M0("oak",{mottle:.35,gran:.4,scale:.4,streak:[.3,1.4],hatch:null,ink:.55}),soft:()=>M0("stone",{mottle:.25,ink:0}),micro:()=>M0("microcement",{mottle:.75,gran:.6,scale:.35,streak:[1,.5],settle:.6}),lit:()=>M0("lamp",{glow:[16309399,.75]}),glass:()=>Ae({color:8628388,opacity:.27,rim:[16,.62]}),frost:()=>M0("mirror",{glow:[14478316,.45],sheen:.5,ink:.7})},Q0=null;function Ao(){if(Q0)return Q0;let t=document.createElement("canvas"),e=4,o=16,a=256,n=64,r=t.getContext("2d"),i=s=>`rgb(${s},${s-1},${s-3})`;t.width=e*a,t.height=o*n,r.fillStyle=i(168),r.fillRect(0,0,t.width,t.height);for(let s=0;s<o;s++)for(let l=0;l<e;l++){let c=Math.round(240+14*Math.abs(Math.sin(l*12.99+s*4.13))),f=l*a+2,p=s*n+2;r.fillStyle=i(c),r.fillRect(f,p,a-4,n-4),r.fillStyle="rgba(255,255,255,.55)",r.fillRect(f,p,a-4,2),r.fillStyle="rgba(120,112,98,.2)",r.fillRect(f,p+n-7,a-4,3)}return Q0=new S.CanvasTexture(t),Q0.wrapS=Q0.wrapT=S.RepeatWrapping,Q0.anisotropy=8,Q0.colorSpace=S.NoColorSpace,Q0}function At(t,[e,o],a=(r,i)=>i,n=0){let r=t.index?t.toNonIndexed():t,i=r.attributes.position,s=r.attributes.normal,l=new Float32Array(i.count*2);for(let c=0;c<i.count;c++){let f=Math.abs(s.getZ(c))>.7;l[c*2]=f?i.getX(c)/e:(i.getZ(c)-n)/e+(n===!1?0:.5),l[c*2+1]=a(i.getX(c),i.getY(c))/o}return r.setAttribute("uv",new S.BufferAttribute(l,2)),r}var Ye=new Map,Po=t=>(Ye.has(t)||Ye.set(t,zo[t]()),Ye.get(t));var K0=class t{constructor(e){this.name=e,this.p={},this.n=0}add(e,o,a,n=16777215,r){return n===-1?(e="hw",n=16777215):n?.dim&&(e="hw",n=n.dim),(this.p[e]||=[]).push({geo:o,matrix:a,color:n,id:r??++this.n}),this}part(e,o,a){let n=new t(e),r=n.done.bind(n);return n.end=()=>{let i=r();return i.position.set(...o),i.userData.live=!0,(this.moves||=[]).push({name:e,node:i,home:o,...a}),i},n}done(e){let o=new S.Group;o.name=this.name;for(let[a,n]of Object.entries(this.p)){let r=new S.Mesh(Ce(n,0),Po(a));r.name=`${this.name}-${a}`,r.castShadow=a!=="glass"&&a!=="lit"&&a!=="mirror",r.receiveShadow=a!=="drape"&&a!=="leaf",o.add(r)}for(let a of o.children)if(a.name.endsWith("-metal")||a.name.endsWith("-hw")){let n=a.geometry.attributes.normal,r=a.geometry.attributes.color;a.receiveShadow=!1;for(let i=0;i<n.count;i++){let s=n.getY(i),l=Math.max(0,n.getX(i)*-.33+s*.76+n.getZ(i)*.56),c=1+(r.getX(i)<.12?2.1:.95)*l**6-.16*Math.max(0,-s);r.setXYZ(i,r.getX(i)*c,r.getY(i)*c,r.getZ(i)*c)}}return e&&o.add(...e),this.moves&&(o.userData.moves=this.moves),o}};function L0(t,{seg:e=48,cap0:o=!0,cap1:a=!0}={}){let n=[],r=[];for(let c of t){let f=c.n??2,p=2/f;for(let h=0;h<e;h++){let M=h/e*S0*2,x=Math.cos(M),u=Math.sin(M),v=c.rip?1+c.rip[1]*Math.sin(M*c.rip[0]+(c.rip[2]||0)):1,w=Math.sign(x)*Math.abs(x)**p*c.a*v,R=Math.sign(u)*Math.abs(u)**p*(u>=0?c.b:c.c??c.b)*v;n.push(w+(c.x||0),c.y+(c.lift||0)*x*x,R+(c.z||0))}}let i=(c,f)=>c*e+f%e;for(let c=0;c<t.length-1;c++)for(let f=0;f<e;f++)r.push(i(c,f),i(c+1,f),i(c,f+1),i(c,f+1),i(c+1,f),i(c+1,f+1));let s=(c,f)=>{let p=n.length/3,h=t[c];n.push(h.x||0,h.y,(h.z||0)+(h.b-(h.c??h.b))/2);for(let M=0;M<e;M++)f?r.push(p,i(c,M),i(c,M+1)):r.push(p,i(c,M+1),i(c,M))};o&&s(0,!0),a&&s(t.length-1,!1);let l=new S.BufferGeometry;return l.setAttribute("position",new S.Float32BufferAttribute(n,3)),l.setIndex(r),l.computeVertexNormals(),l}var Ct=(t,e,o=24,a=10)=>new S.TubeGeometry(new S.CatmullRomCurve3(t.map(n=>F0(...n)),!1,"centripetal"),o,e,a),_e=(t,e,o=t,a=24)=>new S.CylinderGeometry(o,t,e,a);var Gt=(t,e=36)=>{let o=new S.LatheGeometry(t.map(a=>Ro(...a)),e);return o.deleteAttribute("uv"),o},me=(t,e)=>Gt([...t].reverse(),e),xe=(t,e,o)=>G(t,e,o,0,S0/2);function Co(t,e,o,a,n,r){let i=(s,l,c,f,p)=>L0([{y:s,a:l,b:c,c:f,n:2.2,z:p},{y:s+6e-4,a:l,b:c,c:f,n:2.2,z:p}],{seg:48});t.add("porcelain",i(e,a,n,r,o),G(),13884118),t.add("porcelain",i(e+7e-4,a*.62,n*.5,r*.72,o-n*.08),G(),11126475)}function be(t,e,o,a,n,r,i){let s=F0(...o),l=F0(...a),c=l.clone().sub(s),f=new S.Quaternion().setFromUnitVectors(F0(0,1,0),c.clone().normalize());t.add(e,new S.CapsuleGeometry(n,c.length(),n<.005?2:4,n<.005?6:12),new S.Matrix4().compose(s.add(l).multiplyScalar(.5),f,F0(1,1,1)),r,i)}function Go(t,e,o=.02,a=14){let n=t.map(s=>F0(...s)),r=new S.CurvePath,i=n[0];for(let s=1;s<n.length-1;s++){let l=n[s-1].clone().sub(n[s]),c=n[s+1].clone().sub(n[s]),f=Math.min(o,l.length()/2.01,c.length()/2.01),p=n[s].clone().addScaledVector(l.normalize(),f),h=n[s].clone().addScaledVector(c.normalize(),f);r.add(new S.LineCurve3(i,p)),r.add(new S.QuadraticBezierCurve3(p,n[s].clone(),h)),i=h}return r.add(new S.LineCurve3(i,n[n.length-1])),new S.TubeGeometry(r,18*n.length,e,a)}var Ke=(t,e=.01)=>me([[0,e],[t*.62,e],[t*.7,e*.72],[t*.93,e*.62],[t,e*.3],[t,0],[0,0]]);function ne(t,e,o,a,n=[],r=0){let i=new S.Shape,s=-t/2,l=-e/2;return i.moveTo(s+a,l),i.lineTo(s+t-a,l),i.quadraticCurveTo(s+t,l,s+t,l+a),i.lineTo(s+t,l+e-a),i.quadraticCurveTo(s+t,l+e,s+t-a,l+e),i.lineTo(s+a,l+e),i.quadraticCurveTo(s,l+e,s,l+e-a),i.lineTo(s,l+a),i.quadraticCurveTo(s,l,s+a,l),i.holes.push(...n),new S.ExtrudeGeometry(i,{depth:o-r*2,bevelEnabled:r>0,bevelSize:r,bevelThickness:r,bevelOffset:-r,bevelSegments:2,curveSegments:20}).translate(0,0,r)}var Dt=(t,e,o,a,n,r=48)=>{let i=new S.Path,s=2/o;for(let l=0;l<=r;l++){let c=-(l/r)*S0*2,f=Math.cos(c),p=Math.sin(c);i[l?"lineTo":"moveTo"](a+Math.sign(f)*Math.abs(f)**s*t,n+Math.sign(p)*Math.abs(p)**s*e)}return i};var Qe=(t,e,o,a,n,r=.03)=>t.add("metal",me([[0,.004],[r*.62,.004],[r*.72,.001],[r*.8,.005],[r,.003],[r,0]]),G(e,o,a),n);function It({L:t=1.52,W:e=.77,H:o=.5,hardware:a="nickel",color:n=Z0.porcelain,walls:r=!1,tile:i=15788508}={}){let s=new K0("tub-alcove"),l=ve[a],c=t/2,f=e/2,p=.045,h=3.4,M=c-.075,x=f-.078,u=-.004;s.add("porcelain",ne(t,e,p,.02,[Dt(M,x,h,0,u,60)],.008).rotateX(-S0/2),G(0,o-p,0),n,1),s.add("porcelain",f0(t-.012,o-p+.004,.03,.006,2),G(0,(o-p)/2,f-.03),n,2),s.add("porcelain",ne(t-.16,o-p-.13,.012,.03,[],.005),G(0,(o-p)/2+.005,f-.016),n,3);for(let v of[-1,1])s.add("porcelain",f0(.03,o-p,e-.05,.006,2),G(v*(c-.021),(o-p)/2,-.01),n,4);if(s.add("porcelain",f0(t-.07,o-p,.012,.002,1),G(0,(o-p)/2,-f+.012),n,4),s.add("porcelain",L0([{y:o-.0075,a:M+.003,b:x+.003,n:h,z:u*-1},{y:o-.022,a:M-.012,b:x-.01,n:h},{y:o-.09,a:M-.028,b:x-.022,n:h},{y:.24,a:M-.06,b:x-.045,n:h,x:-.01},{y:.15,a:M-.095,b:x-.075,n:h,x:-.015},{y:.105,a:M-.15,b:x-.125,n:3,x:-.02},{y:.09,a:M-.24,b:x-.2,n:2.6,x:-.02},{y:.086,a:.1,b:.03,n:2,x:-.02}],{seg:72,cap0:!1}),G(),n,5),s.add("porcelain",f0(t-.02,.03,e-.03,.004,1),G(0,.016,-.006),Je(n,.9),6),Qe(s,-M+.26,.092,0,l,.034),s.add("metal",Ke(.036,.012),G(-M+.052,.36,0,S0/2,S0/2-.12),l),r){let R=[.305,.0762];s.add("micro",new S.BoxGeometry(t+.1*2,1.16,.1),G(0,1.16/2,-f-.1/2-.006),15392716),s.add("field",At(new S.BoxGeometry(t,1.16,.012).translate(0,1.16/2,-f-.002),R),G(),i,740),s.add("metal",f0(t+.1*2,.02,.1+.012,.003,1),G(0,1.16+.01,-f-.1/2),3421754);for(let A of[-1,1])s.add("micro",new S.BoxGeometry(.1,1.16,e+.004),G(A*(c+.1/2+.006),1.16/2,0),15392716),s.add("field",At(new S.BoxGeometry(.012,1.16,e).translate(A*(c+.002),1.16/2,0),R,void 0,!1),G(),i,741+(A>0?1:0)),s.add("metal",f0(.1+.012,.02,e+.008,.003,1),G(A*(c+.1/2),1.16+.0102,.004),3421754),s.add("metal",f0(.014,1.16,.01,.002,1),G(A*(c+.001),1.16/2,f+.003),l);Do(s,-c+.004,.68,0,l);let E=He({hardware:a,live:!0});E.position.set(c-.004,.78,f-.17),E.rotation.y=-S0/2;let D=s.done([E]);return D.userData.moves=E.userData.moves,D}return s.done()}function Do(t,e,o,a,n){t.add("metal",Ke(.036,.01),G(e,o,a,0,0,-S0/2),n),t.add("metal",L0([{y:0,a:.028,b:.029,n:2.8},{y:.1,a:.026,b:.027,n:2.8},{y:.15,a:.022,b:.026,n:2.8,x:-.004},{y:.166,a:.013,b:.02,n:2.6,x:-.007}],{seg:28}),G(e+.006,o,a,0,0,-S0/2),n),be(t,"metal",[e+.135,o+.02,a],[e+.135,o+.046,a],.0045,n),t.add("metal",_e(.009,.01),G(e+.135,o+.049,a),n)}function _t({hardware:t="nickel",color:e=Z0.porcelain,supply:o=!0,lid:a=0}={}){let n=new K0("toilet"),r=ve[t],i=.4,s=2.35,l=i+.01;n.add("porcelain",L0([{y:0,a:.112,b:.142,c:.372,n:3,z:l-.012},{y:.008,a:.118,b:.149,c:.377,n:3,z:l-.012},{y:.07,a:.116,b:.148,c:.378,n:2.9,z:l-.01},{y:.135,a:.12,b:.162,c:.38,n:2.8,z:l-.008},{y:.2,a:.136,b:.196,c:.383,n:2.65,z:l-.004},{y:.26,a:.156,b:.234,c:.387,n:2.5,z:l},{y:.315,a:.1725,b:.262,c:.39,n:2.45,z:l},{y:.36,a:.1815,b:.2765,c:.392,n:2.45,z:l},{y:.392,a:.1845,b:.281,c:.392,n:2.45,z:l},{y:.4,a:.179,b:.276,c:.39,n:2.45,z:l}],{seg:64}),G(),e,60),n.add("porcelain",L0([{y:0,a:.104,b:.08,n:5,z:.104},{y:.16,a:.106,b:.081,n:5,z:.104},{y:.25,a:.122,b:.083,n:5.5,z:.103},{y:.32,a:.152,b:.086,n:6,z:.101},{y:.366,a:.174,b:.088,n:7,z:.099},{y:.39,a:.181,b:.089,n:8,z:.098}],{seg:80}),G(),e,60);let c=(u,v)=>({y:u,a:.187-v,b:.285-v,c:.19-v,n:s,z:l});n.add("porcelain",L0([c(.4025,.012),c(.405,.002),c(.411,0),c(.417,.003),c(.419,.012)],{seg:64}),G(),e);let f=l-.178,p=n.part("lid",[0,.424,f],{turn:["x",-1.6],label:"lid"});p.add("porcelain",L0([c(.4215,.012),c(.424,.001),c(.432,0),c(.438,.004),c(.4415,.02),c(.443,.07)],{seg:64}).translate(0,-.424,-f),G(),e);let h=p.end();a&&(h.rotation.x=-1.6*a),Co(n,.4191,l+.012,.128,.205,.115);for(let u of[-1,1])n.add("metal",_e(.0085,.022,.0085,16),G(u*.074,.424,l-.186,0,0,S0/2),r);let M=(u,v)=>({y:u,a:.187+.013*Math.min(1,Math.max(0,(u-.39)/.2))-v,b:.087-v,n:7,z:.094});n.add("porcelain",L0([M(.385,.01),M(.391,.002),M(.4,0),M(.46,0),M(.53,0),M(.59,0),M(.757,0),M(.761,.003)],{seg:80}),G(),e);let x=(u,v)=>({y:u,a:.2045-v,b:.0915-v,n:7,z:.094});n.add("porcelain",L0([x(.764,.006),x(.766,.001),x(.783,0),x(.7885,.004),x(.79,.012)],{seg:80}),G(),e);for(let[u,v]of[[-1,.024],[1,.046]])n.add("metal",ne(v,.036,.006,.006,[],.002).rotateX(-S0/2),G(u<0?-.0245:.0125,.7885,.094),r);return o&&(n.add("metal",Ke(.024,.007),xe(-.245,.17,0),r),be(n,"metal",[-.245,.17,.006],[-.245,.17,.05],.0075,r),n.add("metal",L0([{y:-.005,a:.018,b:.01},{y:.005,a:.018,b:.01}],{seg:18}),xe(-.245,.17,.062),r),n.add("metal",Ct([[-.245,.18,.045],[-.25,.27,.05],[-.225,.35,.07],[-.17,.375,.085],[-.155,.4,.09]],.005,30,8),G(),r)),n.done([h])}function Pt(t,e,o,a,n,r=1,i="bar"){let s=l=>l.map(([c,f,p])=>[e+c*r,o+f*r,a+p*r]);t.add("metal",me([[0,.012],[.019,.012],[.022,.009],[.0235,0]].map(([l,c])=>[l*r,c*r])),G(e,o,a),n),i==="arc"?(t.add("metal",Ct(s([[0,0,0],[0,.13,0],[0,.215,.012],[0,.258,.06],[0,.238,.112],[0,.19,.126]]),.0112*r,48,16),G(),n),t.add("metal",_e(.0138*r,.016*r),G(e,o+.186*r,a+.126*r),n)):t.add("metal",Go(s([[0,0,0],[0,.245,0],[0,.245,.15],[0,.215,.15]]),.011*r,.016*r,16),G(),n),be(t,"metal",s([[.008,.075,0]])[0],s([[.034,.075,0]])[0],.0088*r,n),be(t,"metal",s([[.036,.074,0]])[0],s([[.05,.14,0]])[0],.0048*r,n)}function Ht({w:t=.9,d:e=.5,y0:o=.32,h:a=.5,drawers:n=2,sinks:r=1,cols:i=r,hardware:s="black",wood:l=Z0.oak,top:c=Z0.quartz,splash:f=!1,faucet:p="bar",basin:h="under",front:M="slab",open:x=0,live:u=!1}={}){let v=new K0("vanity"),w=ve[s],R=.019,E=o+a,D=.0035,A=e-.022,C=[],H=(Q,$)=>Je(Q,$),b=u||x>0,j=M==="shaker"?"paint":"wood";for(let Q of[-1,1])v.add(j,f0(R,a,A,.002,1),G(Q*(t/2-R/2),o+a/2,A/2),l);v.add("wood",f0(t-R*2,R,A,.002,1),G(0,o+R/2,A/2),H(l,.8)),v.add("wood",f0(t-R*2,a-R,.01,.001,1),G(0,o+a/2+R/2,b?.012:A-.012),b?7033402:3811868);for(let Q=1;Q<i;Q++)v.add("wood",f0(R,a-R,A-.004,.002,1),G(-t/2+t*Q/i,o+a/2+R/2,A/2-.004),H(l,.72));let k=t/i,I=(a-D*(n+1))/n;for(let Q=0;Q<i;Q++)for(let $=0;$<n;$++){let W=-t/2+k*(Q+.5),I0=o+D+I/2+$*(I+D),i0=k-D*2,h0=H(l,($+Q)%2?1.04:.98),F=b?v.part(`drawer-${Q}-${$}`,[W,I0,A],{slide:[0,0,.27],label:"drawer"}):v,U=b?0:W,c0=b?0:I0,l0=b?0:A;if(M==="fluted"){let y=Math.round((i0-.004)/.026),Y=(i0-.004)/y;F.add("flute",ne(i0,I,.012,.002,[],.001),G(U,c0,l0),H(l,.6));for(let _=0;_<y;_++)F.add("flute",new S.CylinderGeometry(Y*.47,Y*.47,I-.001,10,1,!1,-S0/2,S0),G(U-i0/2+.002+(_+.5)*Y,c0,l0+.0115),H(l,.95+.1*Ze(_+$*61+Q*17)))}else if(M==="shaker"){let Y=900+$*4+Q;F.add(j,new S.BoxGeometry(i0-.046,I-.046,.012),G(U,c0,l0+.006),H(l,.94));for(let _ of[-1,1])F.add(j,new S.BoxGeometry(.046,I,.02),G(U+_*(i0/2-.046/2),c0,l0+.012),h0,Y),F.add(j,new S.BoxGeometry(i0-.046*2,.046,.02),G(U,c0+_*(I/2-.046/2),l0+.012),h0,Y)}else F.add("wood",ne(i0,I,.022,.003,[],.002),G(U,c0,l0),h0);let O0=Math.min(.32,k*.4),U0=c0+I/2-(M==="shaker"?.026:.05),m=l0+.05;be(F,"metal",[U-O0/2,U0,m],[U+O0/2,U0,m],.0062,w);for(let y of[-1,1])F.add("metal",_e(.005,.03),xe(U+y*(O0/2-.03),U0,l0+.036),w);if(b){let y=i0-.045,Y=e-.09,_=$===n-1?.075:Math.min(.13,I-.05),O=-I/2+.018,V=15127212;F.add("wood",new S.BoxGeometry(y,.008,Y),G(0,O,-Y/2),V);for(let J of[-1,1])F.add("wood",f0(.013,_,Y,.002,1),G(J*y/2,O+_/2-.004,-Y/2),H(V,.95));F.add("wood",f0(y,_,.013,.002,1),G(0,O+_/2-.004,-Y),H(V,.93));for(let J=0;J<Math.max(2,Math.round(y/.22));J++){let e0=Math.max(2,Math.round(y/.22));F.add("cloth",L0([{y:0,a:y/e0/2-.02,b:.075,n:6},{y:.006,a:y/e0/2-.014,b:.08,n:6},{y:.036,a:y/e0/2-.014,b:.08,n:6},{y:.044,a:y/e0/2-.022,b:.072,n:6}],{seg:32}),G(-y/2+(J+.5)*y/e0,O+.005,-.12),[Z0.linen,Z0.teal,15260866][(J+$)%3])}let P=F.end();C.push(P),x&&$===n-1&&Q===0&&(P.position.z=A+.27*x)}}let N=t+.024,B=e+.014,K=B/2+.028,z=Math.min(.225,t/r*.29),L=.15,X=3.6,a0=h==="vessel"?.045:.028,p0=Array.from({length:r},(Q,$)=>-t/2+t*($+.5)/r);v.add("stone",ne(N,B,a0,.004,h==="vessel"?[]:p0.map(Q=>Dt(z,L,X,Q,-(K-B/2),56)),.003).rotateX(-S0/2),G(0,E,B/2),c);for(let Q of p0){if(h==="vessel"){let $=E+a0,W=Math.min(.2,t/r*.27);v.add("porcelain",L0([{y:0,a:W*.62,b:W*.5},{y:.008,a:W*.7,b:W*.57},{y:.05,a:W*.88,b:W*.74},{y:.1,a:W*.985,b:W*.84},{y:.124,a:W,b:W*.855},{y:.128,a:W-.003,b:W*.855-.003},{y:.124,a:W-.008,b:W*.855-.008},{y:.09,a:W*.9,b:W*.76},{y:.045,a:W*.7,b:W*.57},{y:.026,a:W*.36,b:W*.3},{y:.023,a:.02,b:.02}],{seg:64}),G(Q,$,K-.01),15986660),Qe(v,Q,$+.0245,K-.01,w,.024),Pt(v,Q,$,.05,w,1.12,p);continue}v.add("porcelain",L0([{y:E+a0*.35,a:z+.004,b:L+.004,n:X,z:K},{y:E-.01,a:z+.004,b:L+.004,n:X,z:K},{y:E-.05,a:z-.006,b:L-.006,n:X,z:K},{y:E-.095,a:z-.028,b:L-.026,n:3.2,z:K},{y:E-.122,a:z-.075,b:L-.062,n:2.8,z:K},{y:E-.13,a:z*.36,b:L*.32,n:2.2,z:K},{y:E-.133,a:.03,b:.03,z:K}],{seg:60,cap0:!1}),G(Q,0,0),15330536),Qe(v,Q,E-.132,K,w,.026),Pt(v,Q,E+a0,.075,w,1,p)}return f&&v.add("stone",ne(N,.085,.018,.003,[],.002),G(0,E+a0+.0425,0),c),v.done(C.length?C:null)}var Io=t=>t==="black"?10133147:t==="choice"?8356737:3422522;function He({hardware:t="black",r:e=.082,turned:o=0,live:a=!1}={}){let n=new K0("valve"),r=ve[t],i=e;n.add("metal",me([[0,.0095],[e-.0035,.0095],[e,.006],[e,0],[0,0]],64),xe(0,i,0),r),n.add("metal",me([[0,.05],[.0165,.05],[.0185,.048],[.0185,.004]],36),xe(0,i,0),r);let s=a?n.part("lever",[0,i,0],{turn:["z",1.15],label:"water"}):n,l=new S.Matrix4().makeRotationZ(o*1.15).multiply(new S.Matrix4().makeTranslation(0,-e*.55,.0555));return s.add("metal",f0(.0155,e*1.32,.011,.0035,3),a?l:new S.Matrix4().makeTranslation(0,i,0).multiply(l),r),n.done(a?[s.end()]:null)}function Bt({length:t=.8,hardware:e="nickel",style:o="slots",fill:a=13616304}={}){let n=new K0("linear-drain"),r=ve[e],i=t,s=.075;n.add("metal",f0(i+.012,.004,s+.012,.001,1),G(0,.001,0),o==="tilein"?Je(a,.72):790031,44),o!=="tilein"&&n.add("metal",f0(i-.006,.002,s-.006,5e-4,1),G(0,.0035,0),Io(e));let l=o==="tilein"?.0022:.005;for(let c of[-1,1])n.add("metal",f0(i,.012,l,l*.3,1),G(0,.008,c*(s/2-l/2)),r,44),n.add("metal",f0(l,.012,s,l*.3,1),G(c*(i/2-l/2),.008,0),r,44);if(o==="tilein")n.add("micro",f0(i-.0065,.0095,s-.0065,.001,1),G(0,.0088,0),a);else if(o==="grid"){let c=Math.round(i/.0235);for(let f=1;f<c;f++)n.add("metal",f0(.0052,.006,s-.008,.001,1),G(-i/2+.004+f*(i-.008)/c,.0085,0),r,40);for(let f of[-.5,.5])n.add("metal",f0(i-.008,.006,.0052,.001,1),G(0,.0086,f*.0225),r,41)}else{let c=Math.round(i/.026);for(let f=0;f<c;f++)n.add("metal",f0(.0125,.006,s-.02,.002,1),G(-i/2+.014+f*(i-.028)/(c-1),.0085,0),r);for(let f of[-1,1])n.add("metal",f0(i-.014,.0045,.006,.001,1),G(0,.007,f*(s/2-.012)),r)}return n.done()}var Je=(t,e)=>{let o=new S.Color(t);return new S.Color(Math.min(1,o.r*e),Math.min(1,o.g*e),Math.min(1,o.b*e)).getHex()},Ze=t=>{let e=Math.sin(t*127.1+11.7)*43758.5453;return e-Math.floor(e)};function _o(t,e,o=.2){let a=[],n=[];for(let s=0;s<=7;s++){let l=s/7,c=e*Math.sin(S0*l**.8)**.75,f=o*t*l*l;a.push(-c,l*t,f+c*.22,0,l*t,f,c,l*t,f+c*.22)}for(let s=0;s<7;s++)for(let l of[0,1]){let c=s*3+l,f=c+3;n.push(c,c+1,f,c+1,f+1,f)}let i=new S.BufferGeometry;return i.setAttribute("position",new S.Float32BufferAttribute(a,3)),i.setIndex(n),i.computeVertexNormals(),i}function Vt({h:t=.62,vase:e=Z0.porcelain}={}){let o=new K0("eucalyptus"),a=.21;o.add("porcelain",Gt([[0,0],[.034,0],[.039,.004],[.052,.045],[.058,.088],[.05,.135],[.033,.168],[.029,.186],[.035,a],[.032,a+.002],[.026,.186],[0,.17]],44),G(),e),o.add("porcelain",new S.TorusGeometry(.0545,.0022,6,44).rotateX(S0/2),G(0,.068,0),Z0.teal);for(let n=0;n<7;n++){let r=n*2.4+.3,i=.09+.14*Ze(n+3),s=a+(t-a)*(.62+.38*Ze(n+20)),l=new S.CatmullRomCurve3([F0(0,.1,0),F0(Math.cos(r)*.014,a,Math.sin(r)*.014),F0(Math.cos(r)*i*.45,a+(s-a)*.55,Math.sin(r)*i*.45),F0(Math.cos(r)*i,s,Math.sin(r)*i)]);o.add("wood",new S.TubeGeometry(l,20,.0022,6),G(),9071184);let c=9;for(let f=0;f<c;f++)for(let p of[0,S0]){let h=.4+.58*f/(c-1),M=l.getPoint(h),x=l.getTangent(h),u=.031-.0145*(f/c),v=f*1.57+p+n,w=F0(Math.cos(v),.35,Math.sin(v)).addScaledVector(x,-.1).normalize(),R=new S.Matrix4,E=F0().crossVectors(w,x).normalize();R.makeBasis(E,w,F0().crossVectors(E,w)),R.setPosition(M),o.add("leaf",_o(u*1.75,u*.82,.22),R,[10337450,8825496,11848628,7839376][(f+n)%4])}}return o.done()}import*as s0 from"three";var et={black:4012600,brass:12885066,nickel:11845828,copper:12614736,screw:9146256},Ho=14928022;var tt=t=>{let e=Math.sin(t*127.1+11.7)*43758.5453;return e-Math.floor(e)},B0=(t,e)=>[16,8,0].reduce((o,a)=>o|Math.min(255,Math.round((t>>a&255)*e))<<a,0);var X0=(t,e={})=>N0(t,{color:16777215,vertexColors:!0,partId:!0,lowEdge:.6,...e}),Nt={tile:t=>X0("wallTile",{mottle:.55,ink:.62,...t}),stone:t=>X0("stone",{mottle:.5,...t}),wood:t=>X0("lumber",{mottle:.8,...t}),board:t=>X0("backer",{mottle:.6,gran:.7,...t}),metal:t=>X0("black",{mottle:.45,sheen:.18,...t}),membrane:t=>X0("membrane",{border:!1,mottle:.95,...t}),plaster:t=>X0("trim",{mottle:.6,...t}),micro:t=>X0("microcement",{mottle:.75,gran:.6,scale:.35,streak:[1,.5],settle:.5,border:!1,lowEdge:0,...t}),porcelain:t=>X0("porcelain",{sheen:.1,...t})},C0=(t,e,o,a,n=!0,r)=>w0(t,e,o,typeof a=="string"?Nt[a](r):a,n,0);function J0(t,e,o=0,a=0,n=0,r=0,i=!1){return i&&e.traverse(s=>{if(!s.isMesh)return;let l=s.geometry;if(l.scale(-1,1,1),l.index){let f=l.index.array;for(let p=0;p<f.length;p+=3){let h=f[p];f[p]=f[p+1],f[p+1]=h}}let c=l.attributes.normal;for(let f=0;f<c.count;f++)c.setXYZ(f,c.getX(f),c.getY(f),c.getZ(f));l.computeBoundingSphere(),l.computeBoundingBox()}),e.position.set(o,a,n),e.rotation.y=r,t.add(e),e}function Ft({u0:t=0,u1:e,v0:o=0,v1:a,tw:n,th:r,gap:i=.003,bond:s=0,hole:l,color:c,vary:f=.075,seed:p=1,startU:h=0,startV:M=0,min:x=.012,at:u,pick:v}){let w=[],R=(D,A,C,H,b)=>{A-D>x&&H-C>x&&w.push(u((D+A)/2,(C+H)/2,A-D-i,H-C-i,b))},E=0;for(let D=o-M;D<a-1e-6;D+=r,E++){let A=0;for(let C=t-h-(E%2?s*n:0);C<e-1e-6;C+=n,A++){let H=Math.max(C,t),b=Math.min(C+n,e),j=Math.max(D,o),k=Math.min(D+r,a);if(b-H<=x||k-j<=x)continue;let I=v?.(A,E)??B0(c,1-f/2+f*tt(A*7.3+E*31.7+p));if(!l||b<=l[0]||H>=l[1]||k<=l[2]||j>=l[3]){R(H,b,j,k,I);continue}let[N,B,K,z]=l,L=Math.max(H,N),X=Math.min(b,B);R(H,Math.min(b,N),j,k,I),R(Math.max(H,B),b,j,k,I),R(L,X,j,Math.min(k,K),I),R(L,X,Math.max(j,z),k,I)}}return w}var Lt=(t=0,e=.008)=>(o,a,n,r,i)=>o0(o,t+e/2,a,n,e,r,i);var Bo=0,ot=(t,e,o,a,n,r,i=1)=>o0(t,e,o,a,n,r,B0(Ho,i*(.93+.12*tt(++Bo))),.003);function nt(t,e,o,a=!0){let n=[],r=t.map(p=>v0(...p)),i=new s0.CurvePath,s=e*2.4,l=r[0];for(let p=1;p<r.length-1;p++){let h=v0().subVectors(r[p-1],r[p]).normalize(),M=v0().subVectors(r[p+1],r[p]).normalize(),x=r[p].clone().addScaledVector(h,s),u=r[p].clone().addScaledVector(M,s);if(i.add(new s0.LineCurve3(l,x)),i.add(new s0.QuadraticBezierCurve3(x,r[p],u)),l=u,a)for(let[v,w]of[[x,h],[u,M]]){let R=new s0.Matrix4().makeRotationFromQuaternion(new s0.Quaternion().setFromUnitVectors(v0(0,1,0),w)).setPosition(v);n.push({geo:new s0.CylinderGeometry(e*1.22,e*1.22,e*1.5,16),matrix:R,color:B0(o,1.08)})}}i.add(new s0.LineCurve3(l,r.at(-1)));let c=new class extends s0.Curve{getPoint(p){return i.getPoint(p)}},f=i.getLength();return n.push(W0(new s0.TubeGeometry(c,Math.min(90,Math.max(12,Math.round(f/.012))),e,12,!1),0,0,0,o)),n}var Vo=(t,e,o,a,n,r=0,i=0,s=0,l=32)=>W0(new s0.LatheGeometry([...t].reverse().map(c=>new s0.Vector2(...c)),l),e,o,a,n,r,i,s);function at(t,e,o,a,n,r,i=!0){let s=[Vo([[0,n],[a*.34,n],[a*.36,n*.9],[a*.86,n*.84],[a,n*.74],[a,.006],[a*.92,0],[0,0]],t,e,o,r,0,0,0,24)];return i&&s.push(j0(t,e+n+.006,o,a*.42,.014,et.black),j0(t,e+n+.022,o,.003,.03,et.black,0,0,8),o0(t+.01,e+n+.036,o,.034,.008,.01,et.black,.003)),s}var ye=138.2716049382716,ge=Math.asin(26/28),No=t=>12*t/ye,Fo="http://www.w3.org/2000/svg";function Be(t,e,o){let a=document.createElementNS(Fo,t);for(let[n,r]of Object.entries(e))a.setAttribute(n,r);return o.append(a),a}function Ot(t){let e=s=>t.querySelector(s),o=e(".board"),a=e(".tape"),n=e(".grid"),r=e(".dims"),i="";return(s,l=1)=>{let c=o.getBoundingClientRect(),f=n.getBoundingClientRect(),p=c.width,h=s||No(p);for(let I of[n,a,r])I.style.opacity=String(l);let M=[p,f.width,f.height,c.left,c.top-f.top,h.toFixed(4)].join("/");if(M===i)return;i=M;let x=p/2-2.5*h,u=p/2-56/12*h,v=x+5*h,w=u+7*h,R=c.left-f.left+x,E=c.top-f.top+u;n.replaceChildren(),a.replaceChildren();let D="",A="",C="";for(let I=-Math.ceil(R/h);I*h+R<f.width;I++){let N=R+I*h;D+="M"+N+" 0v"+f.height,C+="M"+N+" 16v8";for(let B=1;B<12;B++)A+="M"+(N+B*h/12)+" 24v-"+(B===6?8:3);N>=12&&N<=f.width-12&&(Be("text",{x:N,y:13,"data-foot":I},a).textContent=String(I))}for(let I=-Math.ceil(E/h);I*h+E<f.height;I++)D+="M0 "+(E+I*h)+"h"+f.width;Be("path",{d:D},n),Be("path",{d:C},a),Be("path",{d:A,opacity:.55},a);let H=u-13,b=x-24;r.querySelector("path").setAttribute("d","M"+x+" "+(H-4)+"v8m0 -4H"+v+"m0 -4v8 M"+(b-4)+" "+u+"h8m-4 0V"+w+"m-4 0h8");let[j,k]=r.querySelectorAll("text");j.setAttribute("transform","translate("+p/2+" "+(H-5)+")"),k.setAttribute("transform","translate("+(b-6)+" "+(w+u)/2+") rotate(-90)"),a.dataset.foot=h}}import*as Ut from"three";function rt({line:t,v0:e=0,th:o,...a}){let n=2*Math.ceil((t-e)/o/2);return Ft({...a,v0:e,th:o,startV:e-t+n*o})}import*as we from"three";import*as Ve from"three";var qn=Math.PI/180;function Wt(t,e={}){let o=`.n3{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2;contain:layout;-webkit-text-size-adjust:none;text-size-adjust:none}.n3-b{position:absolute;left:0;top:0;will-change:transform}
.n3-in{position:relative;transform:scale(.3);opacity:0;transition:transform .16s ease-in,opacity .14s ease-in}
.n3-b.is-on .n3-in{transform:none;opacity:1;transition:transform .34s cubic-bezier(.3,1.5,.5,1),opacity .12s ease-out;animation:n3-hi .62s .3s ease-in-out}
.n3 svg{position:absolute;left:0;top:0;overflow:visible}.n3 path{fill:#fffdfa;stroke:#2c2b2e;stroke-width:1.5;stroke-linejoin:round}
.n3 circle{fill:#025965;opacity:0}.n3 .n3-dot{stroke:#fffdfa;stroke-width:1.5}.n3-b.is-on .n3-dot{opacity:1}
.n3-b.is-on .n3-ring{animation:n3-ring .9s .16s ease-out}
.n3 .n3-in>.n3-t{display:block;position:relative;margin:0;padding:3px 8px 4px;color:#1f2324;font-family:var(--font,inherit);font-size:12px;font-weight:600;line-height:1.25;text-align:center;white-space:nowrap;letter-spacing:0}
.n3 .n3-in>.n3-t b{display:block;color:#025965;font-size:13.5px;font-weight:800;line-height:1.2;letter-spacing:-.01em}
@media(min-width:701px){.n3 .n3-in>.n3-t{padding:6px 12px 7px;font-size:13px}.n3 .n3-in>.n3-t b{font-size:16px}}
@keyframes n3-hi{0%,100%{rotate:0deg}30%{rotate:-3deg}65%{rotate:2.5deg}}
@keyframes n3-ring{0%{opacity:.5;r:3px}100%{opacity:0;r:17px}}
.motion-off .n3-in,.motion-off .n3-b.is-on .n3-in,.motion-off .n3-b.is-on .n3-ring{transition:none;animation:none}
@media(prefers-reduced-motion:reduce){.n3-in,.n3-b.is-on .n3-in,.n3-b.is-on .n3-ring{transition:none;animation:none}}
.use-stills .n3{display:none}`,f=m=>Math.round(m*10)/10;if(!document.getElementById("n3-css")){let m=document.createElement("style");m.id="n3-css",m.textContent=o,document.head.appendChild(m)}let p=document.createElement("div");p.className="n3",p.setAttribute("aria-hidden","true"),t.appendChild(p);let h=new Map,M=matchMedia("(prefers-reduced-motion: reduce)"),x=()=>M.matches||!!document.querySelector(".motion-off"),u=[],v=[],w=0,R=!1,E=!1,D=()=>{for(let m of v)clearTimeout(m);v=[]},A=(m,y)=>v.push(setTimeout(y,m)),C=m=>typeof m=="function"?m():m;function H(m){let y=h.get(m.id);return y&&y.note.title===m.title&&y.note.line===m.line?(y.note=m,y):(y&&y.el.remove(),y={note:m,id:m.id,d:"",pick:null,dx:0,dy:0},y.el=document.createElement("div"),y.el.className="n3-b",y.el.innerHTML='<div class="n3-in"><svg aria-hidden="true" focusable="false"><circle class="n3-ring" r="3"/><path/><circle class="n3-dot" r="3.5"/></svg><span class="n3-t"><b></b></span></div>',y.box=y.el.firstChild,y.svg=y.box.firstChild,[y.ring,y.path,y.dot]=y.svg.children,y.text=y.box.lastChild,y.text.firstChild.textContent=m.title,m.over&&y.text.prepend(m.over),m.line&&y.text.append(m.line),p.appendChild(y.el),h.set(m.id,y),y.w=0,y)}let b=m=>{m.w=m.text.offsetWidth,m.h=m.text.offsetHeight,m.svg.setAttribute("width",m.w||1),m.svg.setAttribute("height",m.h||1),m.d=""},j=()=>{for(let m of h.values())m.w=0;W()},k=typeof ResizeObserver=="function"?new ResizeObserver(j):null;k&&k.observe(t);function I(m,y,Y){let _=C(m.box),O=C(m.at),V=null,P=null;if(_){let[J,e0]=_,r0=[],m0=[];for(let T=0;T<8;T++){let Z=e.project([T&1?e0[0]:J[0],T&2?e0[1]:J[1],T&4?e0[2]:J[2]]);if(!Z)return null;r0.push(Z[0]),m0.push(Z[1])}if(V=[Math.min(...r0),Math.min(...m0),Math.max(...r0),Math.max(...m0)],O&&(P=e.project(O)),V[2]<0||V[0]>y||V[3]<0||V[1]>Y)return null;if(V[2]-V[0]<y*.42&&V[3]-V[1]<Y*.42)return{r:[Math.max(0,V[0]),Math.max(0,V[1]),Math.min(y,V[2]),Math.min(Y,V[3])],dot:!1};P||(P=[(Math.max(0,V[0])+Math.min(y,V[2]))/2,(Math.max(0,V[1])+Math.min(Y,V[3]))/2])}else P=O&&e.project(O);return!P||P[0]<2||P[0]>y-2||P[1]<2||P[1]>Y-2?null:{r:[P[0]-5,P[1]-5,P[0]+5,P[1]+5],dot:!0,p:P}}let N=(m,y,Y,_,O,V=0)=>Math.max(0,Math.min(m+Y+V,O[2])-Math.max(m-V,O[0]))*Math.max(0,Math.min(y+_+V,O[3])-Math.max(y-V,O[1]));function B(m){if(m=m.filter(Boolean).sort((_,O)=>_[0]-O[0]||_[1]-O[1]),m.length<3)return null;let y=(_,O,V)=>(O[0]-_[0])*(V[1]-_[1])-(O[1]-_[1])*(V[0]-_[0]),Y=_=>{let O=[];for(let V of _){for(;O.length>1&&y(O[O.length-2],O[O.length-1],V)<=0;)O.pop();O.push(V)}return O.pop(),O};return[...Y(m),...Y([...m].reverse())]}let K=(m,y,Y,_,O)=>{let V=0;for(let P=0;P<5;P++)for(let J=0;J<3;J++){let e0=y+_*P/4,r0=Y+O*J/2;m.every((m0,T)=>{let Z=m[(T+1)%m.length];return(Z[0]-m0[0])*(r0-m0[1])-(Z[1]-m0[1])*(e0-m0[0])>=0})&&V++}return V/15},z=["up","right","left","down"],L=[.5,.25,.75,0,1];function X(m,y,Y){let _=z[Y/(L.length*9)|0],O=Y/9|0,V=L[O%L.length],P=Y%9*14,J=(y[0]+y[2])/2,e0=(y[1]+y[3])/2;return _==="up"?{side:_,s:V,far:P,x:J-m.w*V,y:y[1]-4-10-P-m.h}:_==="down"?{side:_,s:V,far:P,x:J-m.w*V,y:y[3]+4+10+P}:_==="right"?{side:_,s:V,far:P,x:y[2]+4+10+P,y:e0-m.h*V}:{side:_,s:V,far:P,x:y[0]-4-10-P-m.w,y:e0-m.h*V}}let a0=z.length*L.length*9,p0={up:0,right:22,left:22,down:40};function Q(m,y,Y,_,O){let P=Math.min(10,y/2-1),J=m-.75,e0=y-.75,r0=10/2,m0=`${f(_)},${f(O)}`,T=(t0,T0)=>Math.max(P+r0+1,Math.min(t0-P-r0-1,T0)),Z=(t0,T0,ke)=>f(t0+(T0-t0)*.5+ke),y0="",x0="",V0="",z0="";if(Y==="up"){let t0=T(m,_),T0=f(e0+(O-e0)*.45);V0=`H${f(t0+r0)}Q${Z(t0,_,r0*.3)},${T0} ${m0}Q${Z(t0,_,-r0*.3)},${T0} ${f(t0-r0)},${e0}`}if(Y==="down"){let t0=T(m,_),T0=f(.75+(O-.75)*.45);y0=`H${f(t0-r0)}Q${Z(t0,_,-r0*.3)},${T0} ${m0}Q${Z(t0,_,r0*.3)},${T0} ${f(t0+r0)},${.75}`}let d0=Math.min(r0,y/2-P+3),te=t0=>Math.max(P+d0,Math.min(y-P-d0,t0));if(Y==="right"){let t0=y/2-P<3?y/2:te(O),T0=f(.75+(_-.75)*.45);z0=`V${f(t0+d0)}Q${T0},${Z(t0,O,d0*.3)} ${m0}Q${T0},${Z(t0,O,-d0*.3)} ${.75},${f(t0-d0)}`}if(Y==="left"){let t0=y/2-P<3?y/2:te(O),T0=f(J+(_-J)*.45);x0=`V${f(t0-d0)}Q${T0},${Z(t0,O,-d0*.3)} ${m0}Q${T0},${Z(t0,O,d0*.3)} ${J},${f(t0+d0)}`}return`M${.75+P},${.75}${y0}H${J-P}A${P},${P} 0 0 1 ${J},${.75+P}${x0}V${e0-P}A${P},${P} 0 0 1 ${J-P},${e0}${V0}H${.75+P}A${P},${P} 0 0 1 ${.75},${e0-P}${z0}V${.75+P}A${P},${P} 0 0 1 ${.75+P},${.75}Z`}let $=0;function W(){if(R||!u.length)return;let m=t.clientWidth,y=t.clientHeight;if(!m||!y)return;let Y=Math.max(5,e.left?e.left():0),_=m-5,O=e.keep?e.keep():[],V=e.model?B(e.model()):null,P=[],J=performance.now(),e0=Math.min(.05,(J-$)/1e3);$=J;for(let T of u){T.w||b(T),T.t=T.w?I(T.note,m,y):null;let Z=!E&&!!T.t&&!T.off&&(!T.note.when||!!T.note.when());Z!==T.vis&&(T.vis=Z,T.el.classList.toggle("is-on",Z),Z&&(T.pick=null,T.fresh=!0)),Z&&P.push(T)}let r0=[],m0=!1;for(let T of P){let Z=T.t.r,y0=T.w*T.h,x0=$0=>{let b0=X(T,Z,$0),re=(Math.max(0,Y-b0.x)+Math.max(0,b0.x+T.w-_)+Math.max(0,5-b0.y)+Math.max(0,b0.y+T.h-y+5))*400+p0[b0.side]+Math.abs(b0.s-.5)*24+b0.far*.7-($0===T.pick?26:0);re+=N(b0.x,b0.y,T.w,T.h,Z,2)*50;for(let se of P)se!==T&&(re+=N(b0.x,b0.y,T.w,T.h,se.t.r,3)/y0*500);for(let se of r0)re+=N(b0.x,b0.y,T.w,T.h,se,5)*30;for(let se of O)re+=N(b0.x,b0.y,T.w,T.h,se,4)*20;return V&&(re+=K(V,b0.x,b0.y,T.w,T.h)*64),re},V0=T.pick,z0=T.pick===null?1/0:x0(T.pick);for(let $0=0;$0<a0;$0++){let b0=x0($0);b0<z0-.01&&(z0=b0,V0=$0)}let d0=X(T,Z,V0),te=Math.max(Y,Math.min(_-T.w,d0.x)),t0=Math.max(5,Math.min(y-5-T.h,d0.y));!T.fresh&&T.pick!==null&&V0!==T.pick&&!x()&&(T.dx+=T.x-te-T.dx,T.dy+=T.y-t0-T.dy),(T.fresh||x())&&(T.dx=T.dy=0),T.fresh=!1,T.pick=V0;let T0=Math.exp(-e0*11);T.dx*=T0,T.dy*=T0,Math.abs(T.dx)+Math.abs(T.dy)<.6?T.dx=T.dy=0:m0=!0,T.x=te+T.dx,T.y=t0+T.dy,T.side=d0.side,r0.push([te,t0,te+T.w,t0+T.h]);let ke=Math.min(26,(Z[2]-Z[0])*.32),pt=Math.min(26,(Z[3]-Z[1])*.32),oo=T.t.dot?T.t.p[0]:(Z[0]+Z[2])/2,no=T.t.dot?T.t.p[1]:(Z[1]+Z[3])/2,Le=(T.t.dot||d0.side==="up"||d0.side==="down"?oo:d0.side==="right"?Z[2]-ke:Z[0]+ke)-T.x,Oe=(T.t.dot||d0.side==="right"||d0.side==="left"?no:d0.side==="up"?Z[1]+pt:Z[3]-pt)-T.y,Ue=Q(T.w,T.h,d0.side,Le,Oe);if(Ue!==T.d){T.d=Ue,T.path.setAttribute("d",Ue),T.box.style.transformOrigin=`${f(Le)}px ${f(Oe)}px`;for(let $0 of[T.ring,T.dot])$0.setAttribute("cx",f(Le)),$0.setAttribute("cy",f(Oe))}T.el.style.transform=`translate3d(${f(T.x)}px,${f(T.y)}px,0)`}m0&&!w&&(w=requestAnimationFrame(()=>{w=0,W()}))}let I0=m=>{m.off=!0,m.vis=!1,m.el.classList.remove("is-on")};function i0(m){let y=H(m);return y.off=!1,u.includes(y)||u.push(y),e.changed&&e.changed(),W(),y}function h0(m=[]){D();for(let y of u)m.includes(y.id)||I0(y);u=u.filter(y=>!y.off),W()}let F=()=>t.clientWidth<520;function U(m,{gap:y=480,hold:Y=4200,each:_=2300,max:O=3}={}){if(h0(),!m.length)return 0;if(F())return m.forEach((P,J)=>{A(J*(_+260),()=>i0(P)),A(J*(_+260)+_,()=>{let e0=h.get(P.id);e0&&(I0(e0),u=u.filter(r0=>r0!==e0))})}),m.length*(_+260);m=m.slice(0,O),m.forEach((P,J)=>A(J*y,()=>i0(P)));let V=m.length*y+Y;return m.forEach((P,J)=>A(V+J*140,()=>{let e0=h.get(P.id);e0&&(I0(e0),u=u.filter(r0=>r0!==e0))})),V+m.length*140}function c0(m){h0(m.map(y=>y.id)),m.forEach((y,Y)=>h.get(y.id)&&!h.get(y.id).off&&u.some(_=>_.id===y.id)?i0(y):A(Y*380,()=>i0(y)))}function l0(m,{hold:y=2600}={}){h0([m.id]),i0(m),A(y,()=>h0())}function O0(m=!0){E=!!m,W()}function U0(){R=!0,D(),cancelAnimationFrame(w),k&&k.disconnect(),p.remove(),h.clear(),u=[]}return{say:U,tap:l0,only:c0,clear:h0,hide:O0,place:W,dispose:U0,layer:p,get on(){return u.filter(m=>m.vis).map(m=>m.id)},rects:()=>u.filter(m=>m.vis).map(m=>({id:m.id,side:m.side,note:[m.x,m.y,m.x+m.w,m.y+m.h],part:m.t.r,dot:m.t.dot}))}}Wt.project=(t,e,o)=>a=>{let n=(s,l,c,f,p)=>[s[0]*l+s[4]*c+s[8]*f+s[12]*p,s[1]*l+s[5]*c+s[9]*f+s[13]*p,s[2]*l+s[6]*c+s[10]*f+s[14]*p,s[3]*l+s[7]*c+s[11]*f+s[15]*p],r=[a[0],a[1],a[2],1],i=typeof o=="function"?o():o;return i&&(r=n(i.matrixWorld.elements,...r)),r=n(t.projectionMatrix.elements,...n(t.matrixWorldInverse.elements,...r)),r[3]<=0?null:[(r[0]/r[3]+1)/2*e.clientWidth,(1-r[1]/r[3])/2*e.clientHeight]};import*as _0 from"three";var jt=.02,st={back:(t=0)=>({out:[0,-1],has:e=>e.z<=t+.004}),left:(t=0)=>({out:[-1,0],has:e=>e.x<=t+.004}),right:t=>({out:[1,0],has:e=>e.x>=t-.004})};function Ne(t){if(!t?.uniforms?.uWash||t.userData.thin)return;t.userData.thin=!0,t.defines={...t.defines,NPR_MIST:1},t.uniforms.uMist={value:new _0.Vector3(-10,-9,0)},t.needsUpdate=!0;let e=t.onBeforeRender;t.onBeforeRender=function(...o){e?.apply(this,o);let a=this.uniforms.uMist.value,n=o[4].userData.away||0;a.z!==n&&(a.z=n,this.uniformsNeedUpdate=!0)}}var Lo=(t,e)=>{let o="";for(let a=t;a&&a!==e;a=a.parent)a.name&&(o=a.name+"/"+o);return o};function Oo(t,e,o){let a=t.geometry,n=a.attributes.position,r=a.index,i=r?r.count:n.count,s=u=>r?r.getX(u):u,l=[...e.map(()=>[]),[]],c=new _0.Vector3,f=new _0.Vector3,p=a.attributes.aId,h=new Map;for(let u=0;u<i;u+=3){let v=p?p.getX(s(u)):u,w=h.get(v);w||h.set(v,w={sum:new _0.Vector3,n:0,tri:[],box:new _0.Box3}),c.set(0,0,0);for(let R=0;R<3;R++)c.add(f.fromBufferAttribute(n,s(u+R)));c.multiplyScalar(1/3),w.sum.add(c),w.n++,w.tri.push(u),w.box.expandByPoint(c)}let M=(u,v)=>{o.worldToLocal(u.applyMatrix4(t.matrixWorld));let w=e.findIndex(E=>E.has(u)),R=l[w<0?e.length:w];for(let E of v)R.push(s(E),s(E+1),s(E+2))};for(let u of h.values())if(u.box.max.x-u.box.min.x>.25&&u.box.max.z-u.box.min.z>.25)for(let v of u.tri){c.set(0,0,0);for(let w=0;w<3;w++)c.add(f.fromBufferAttribute(n,s(v+w)));M(c.multiplyScalar(1/3),[v])}else M(c.copy(u.sum).multiplyScalar(1/u.n),u.tri);let x=l.map((u,v)=>u.length?v:-1).filter(u=>u>=0);return x.length===1?[[t,x[0]]]:x.map((u,v)=>{let w=new _0.BufferGeometry;for(let[D,A]of Object.entries(a.attributes))w.setAttribute(D,A);w.setIndex(l[u]),w.userData={...a.userData},w.boundingBox=null;let R=new _0.Box3;for(let D of l[u])R.expandByPoint(f.fromBufferAttribute(n,D));if(w.boundingBox=R,w.boundingSphere=R.getBoundingSphere(new _0.Sphere),w.computeBoundingBox=()=>{w.boundingBox=R},!v)return t.geometry=w,[t,u];let E=new _0.Mesh(w,t.material);return E.name=t.name,E.castShadow=t.castShadow,E.receiveShadow=t.receiveShadow,E.renderOrder=t.renderOrder,E.visible=t.visible,t.userData.inside&&(E.userData.inside=!0),E.position.copy(t.position),E.quaternion.copy(t.quaternion),E.scale.copy(t.scale),t.parent.add(E),Object.defineProperty(E.userData,"preset",{get:()=>t.userData.preset,set:D=>{t.userData.preset=D}}),[E,u]})}function it({stage:t,model:e},{sides:o,hide:a,open:n,low:r,own:i={},from:s=0,keep:l,exact:c}){let f=Object.keys(o),p=f.map(R=>o[R]),h=f.map(R=>({name:R,gone:[],shown:[],low:[],behind:!1,k:0,from:0,start:0}));e.updateMatrixWorld(!0);let M=[];e.traverse(R=>{R.isMesh&&M.push(R)});for(let R of M){let E=Lo(R,e),D=f.findIndex(C=>i[C]?.test(E)),A=n?.test(E)?"shown":r?.test(E)?"low":a.test(E)||D>=0?"gone":0;if(A)for(let[C,H]of D>=0?[[R,D]]:Oo(R,p,e))H<p.length&&h[H][A].push(C)}for(let R of h)for(let E of[...R.gone,...R.shown])Ne(E.material);let x=t.path==="direct",u=new _0.Vector3,v=matchMedia("(prefers-reduced-motion: reduce)"),w=[];return{state:h,before(){for(let[R,E]of w)R.visible=E;w=[]},get behind(){return h.some(R=>R.behind)},after(R,E){if(E){let H=E.yaw*Math.PI/180,b=E.pitch*Math.PI/180;u.set(Math.sin(H)*Math.cos(b),Math.sin(b),Math.cos(H)*Math.cos(b))}else u.set(0,0,1).applyQuaternion(t.camera.quaternion);let D=E&&((E.yaw+180)%360+360)%360-180,A=E&&l&&D>=l[0]&&D<=l[1],C=!1;for(let[H,b]of h.entries()){let[j,k]=p[H].out,I=u.x*j+u.z*k,N=A?!1:b.behind?I>s-jt:I>s+jt;if(c){let B=Math.max(0,Math.min(1,(I-s+.02)/.14));b.k=B*B*(3-2*B),b.behind=b.k>.5,b.start=0}else N!==b.behind&&(b.behind=N,b.from=b.k,b.start=v.matches||!b.seen?0:R,b.start||(b.k=+N),t.shadowsDirty());if(b.seen=!0,b.start){let B=Math.min(1,(R-b.start)/320),K=B*B*(3-2*B);b.k=b.from+(+b.behind-b.from)*K,B===1&&(b.start=0),C=!0,b.low.length&&t.shadowsDirty()}for(let B of b.low)B.scale.y=1-.9*b.k;for(let B of b.gone){Ne(B.material);let K=b.k;B.userData.away=K,(K>=1&&(x||!B.castShadow)||x&&K>.5)&&(w.push([B,B.visible]),B.visible=!1)}for(let B of b.shown)B.userData.away=0,b.k>0&&!B.visible&&(w.push([B,!1]),B.visible=!0,B.userData.away=1-b.k)}return C}}}function lt(t,e,{sweep:o=260,rate:a=44}={}){let n=()=>matchMedia("(prefers-reduced-motion: reduce)").matches,r=(u,v,w)=>Math.max(v,Math.min(w,u)),i=!1,s=0,l=0,c,f=0,p=0,h,M=()=>{l=0;let u=c;c=null,u?.()},x=()=>{s=0,h=null,l&&M()};t.onFrame(u=>{if(l){let v=Math.min(l,u*a*Math.min(1,.25+l/40,.25+(360-l)/40));l-=v,e(v),l<.001&&M()}else if(h){let v=Math.min(1,(performance.now()-h.start)/h.ms),w=v*v*(3-2*v);e(...h.by.map(R=>R*(w-h.k))),h.k=w,v===1&&(h=null)}else if(s&&!i)e(s*u),s*=Math.exp(-4.2*u),Math.abs(s)<2&&(s=0);else return!1;return t.dirty=!0,!0});for(let u of["pointerdown","keydown"])t.canvas.addEventListener(u,x);return{halt:x,get rolling(){return!!(l||s||h)},hold(u){i&&!u&&!n()&&performance.now()-f<60&&(s=r(p,-260,260)),i=u,p=0},pull(u){if(!i)return u;u*=r(o/t.width,o/765,o/325)/.18;let v=performance.now(),w=Math.max(8,v-f);return p=p*.6+u/w*400,f=v,u},glide(...u){x(),n()?e(...u):h={by:u,k:0,start:performance.now(),ms:500+Math.min(900,Math.abs(u[0])*7)},t.invalidate()},spin(u){return l?(x(),!1):(s=0,c=u,n()?(e(90),M(),t.invalidate(),!1):(l=360,t.invalidate(),!0))}}}import*as G0 from"three";import*as ee from"three";var q0=4012600,ct=13935697,ie=16184558;var le=t=>(t=Math.min(1,Math.max(0,t)),t*t*(3-2*t)),Me=(t={})=>g0(16777215,{vertexColors:!0,partId:!0,...t});function qt(t,e,o,a,n,r=0,i=!1,s={}){let l=H0(t,"Glass",new ee.PlaneGeometry(a,n),Ae({side:ee.DoubleSide,...s}));return l.position.set(e,r+n/2,o),i&&(l.rotation.y=n0),l}function ae(t,e,o,a,n,r=.009,i=q0){let s=Math.hypot(o-t,a-e);return W0(new ee.BoxGeometry(s,.004,r),(t+o)/2,n,(e+a)/2,i,0,-Math.atan2(a-e,o-t))}function $t(t,e,o,a,n,r=!1){let i=[];for(let s=0;s<48;s++){if(r&&s%4>=2)continue;let l=s*n0/48,c=l+n0/48;i.push(ae(t+o*Math.cos(l),e+o*Math.sin(l)*a,t+o*Math.cos(c),e+o*Math.sin(c)*a,n,.012))}return i}import*as Xt from"three";var Yt=(t,e,o)=>Math.max(e,Math.min(o,t));var dt=Math.PI/180,Te=t=>g0(t,{flat:!0,ink:0,lowEdge:0,border:!1,cast:0});function Uo(t,e,o){let n=[[e==="in"?17:6,85],[28,85],[37,75],[37,63],[44,56],[o?56:53,39],[o?56:53,o?15:32],[o?36:32,o?15:32],[30,41],[30,56],[e==="in"?17:11,69]],r=new G0.Shape(n.map(([s,l])=>new G0.Vector2(s*.0254,-l*.0254))),i=H0(t,"Walking path",new G0.ShapeGeometry(r),Te(11130579));i.rotation.x=-n0,i.position.y=.006}function Wo(t){let e=28*.0254,o=2*.0254,a=84*.0254,n={};for(let r of["in","out","pocket"]){let i=n[r]=R0(t,r),s=r==="pocket",l=r==="in"?-1:1,c=l*(r==="in"?ge:n0),f=s?44*.0254:o+e/2*Math.cos(c),p=s?a+.034:a+e/2*Math.sin(c),h=s?0:-c,M=(D,A,C)=>[f+Math.cos(h)*D+Math.sin(h)*C,A,p-Math.sin(h)*D+Math.cos(h)*C],x=13148785,u=(D,A,C,H,b,j,k)=>W0(new G0.BoxGeometry(H,b,j),...M(D,A,C),k,0,h),v=[u(0,.55,0,e-.02,1.08,.014,B0(x,.94)),u(-e/2+.05,.55,0,.1,1.1,.03,x),u(e/2-.05,.55,0,.1,1.1,.03,x),u(0,.1,0,e-.2,.2,.03,B0(x,1.04)),u(0,1.04,0,e-.2,.12,.03,B0(x,1.04))];w0(i,"Door leaf",v,N0("oak",{color:16777215,vertexColors:!0,partId:!0}),!0,0);let w=[];if(s)w.push(u(e/2-.05,.95,0,.03,.12,.034,q0));else for(let D of[-1,1])w.push(u(e/2-.055,.95,D*.035,.022,.022,.05,q0),u(e/2-.105,.95,D*.058,.12,.018,.014,q0));if(!s)for(let D of[.2,.62])w.push(W0(new G0.CylinderGeometry(.009,.009,.09,12),o,D,a,q0));w0(i,"Door hardware",w,Me(),!1,0);let R=a+7*.0254,E=s?[ae(2*.0254,R,58*.0254,R,.042),ae(53*.0254,R-3*.0254,58*.0254,R,.042),ae(53*.0254,R+3*.0254,58*.0254,R,.042)]:$t(o,a,e,l,.014);if(s||E.push(ae(o,a,30*.0254,a,.014)),w0(i,"Door travel",E,Te(2894638)),r==="in"){let D=[],A=e+2*.0254,C=60*.0254;for(let H=-6;H<=15;H+=1.35){let b=H*.0254,j=C-a,k=Math.max(0,-b),I=(Math.sqrt(2*A**2-(b+j)**2)-b+j)/2;I>k&&D.push(ae(o+b+k,C-k,o+b+I,C-I,.82,.014))}w0(i,"Contact hatch",D,Te(9067038))}}return n}function Qt({stage:t,model:e,root:o,tour:a}){t.camera=new G0.OrthographicCamera(-1,1,1,-1,.5,20);let n=t.camera;a&&(t.camera=a),t.setSun({dir:[.55,1,.52],center:[.76,.5,1.1],radius:2.5});let r=R0(e,"Fixtures"),i=R0(r,"Bath"),s=R0(r,"Walk-in"),l=[],c=[];function f(z,L,X,a0){l.push(o0(z*.0254,.55,L*.0254,X*.0254,1.1,a0*.0254)),c.push(o0(z*.0254,1.103,L*.0254,X*.0254,.006,a0*.0254))}f(-1.5,42,3,90),f(61.5,42,3,90),f(8,-1.5,16,3),f(52,-1.5,16,3),f(1,85.5,2,3),a||f(45,85.5,30,3),w0(e,"Cut walls",l,N0("trim",{border:!1}),!0);let p=R0(e,"Cut line");w0(p,"Poché",c,Te(2894638)),w0(e,"Window",[o0(30*.0254,.72,-1.5*.0254,28*.0254,.03,3*.0254,ie),o0(30*.0254,1.075,.3*.0254,31*.0254,.02,1.5*.0254,ie),...[[-2.2,23,14],[-.9,37,14]].flatMap(([z,L,X])=>[o0(L*.0254,1.1,z*.0254,X*.0254,.012,.01,9417653),o0((L-X/2+.6)*.0254,1.1,z*.0254,1.2*.0254,.02,.03,ie),o0((L+X/2-.6)*.0254,1.1,z*.0254,1.2*.0254,.02,.03,ie)]),...[16.4,43.6].map(z=>o0(z*.0254,1.1,-1.5*.0254,.8*.0254,.02,3*.0254,ie))],Me({ink:.7}),!1,0);let h={line:30*.0254,u1:60*.0254,tw:.61,th:.305,bond:1/3,gap:.004,color:15854816,vary:.05,seed:5,at:Lt(-.012,.012)},M={ink:.34,lowEdge:.2,mottle:.35};w0(e,"Floor bed",[o0(30*.0254,-.02,42*.0254,60*.0254,.016,84*.0254)],N0("stone",{color:13617338,border:!1})),C0(e,"Floor",rt({...h,v0:30*.0254,v1:84*.0254}),"stone",!1,M),C0(s,"Shower floor",rt({...h,v0:.106,v1:30*.0254}),"stone",!1,M),C0(s,"Shower floor edge",[o0(30*.0254,-.006,.052,60*.0254,.012,.104,15854816)],"stone",!1),w0(e,"Membrane cut",[o0(30*.0254,.013,30*.0254,60*.0254,.026,.025)],Te(15633221)),J0(i,It({L:60*.0254,W:30*.0254-.004,H:.4}),30*.0254,0,15*.0254,0,!0),C0(i,"Tub filler",[j0(60*.0254-.004,.56,15*.0254,.03,.01,q0,0,n0),j0(60*.0254-.075,.56,15*.0254,.021,.14,q0,0,n0),j0(60*.0254-.135,.546,15*.0254,.017,.03,q0)],Me({ink:.5})),J0(i,He({hardware:"black"}),.002,.8,24*.0254,n0),qt(s,17*.0254,30*.0254,34*.0254,1.08,.015),C0(s,"Fixed glass channel and edges",[o0(17*.0254,.012,30*.0254,34*.0254,.024,.026,q0),o0(17*.0254,1.096,30*.0254,34*.0254,.008,.012,7317405),o0(34*.0254,.55,30*.0254,.006,1.09,.012,7317405),o0(1*.0254,1,30*.0254,.045,.05,.034,q0,.004)],"metal",!1),J0(s,Bt({length:36*.0254}),38*.0254,.002,.058),J0(s,He({hardware:"black"}),60*.0254-.002,.9,25*.0254,-n0),C0(s,"Corner shelf",[W0((()=>{let z=new G0.Shape([[0,0],[9,0],[0,-9]].map(([L,X])=>new G0.Vector2(L*.0254,X*.0254)));return new G0.ExtrudeGeometry(z,{depth:.016,bevelEnabled:!1})})(),0,.9,0,15986661,-n0)],"stone",!0),C0(s,"Bottles on the shelf",[...at(2.2*.0254,.916,2.4*.0254,.03,.15,3109239),...at(5.4*.0254,.916,1.9*.0254,.028,.13,16051936)],"porcelain"),J0(r,_t({hardware:"nickel"}),.004,0,49*.0254,n0).children[0].name="Toilet",J0(r,Ht({w:22*.0254-.03,d:21*.0254-.03,y0:.3,h:.52,drawers:2,hardware:"brass",wood:13148785}),60*.0254-.002,0,71*.0254,-n0),C0(r,"vanity back",[o0(60*.0254-.005,.555,71*.0254,.006,.47,22*.0254-.06,B0(13148785,.86))],"wood"),J0(r,Vt({h:.24,vase:6719102}),50.5*.0254,.85,62.6*.0254);let x=[];for(let z=0;z<9;z++)x.push(j0((57.7+.35*(z%2))*.0254,.7,(40+z*1.25)*.0254,.021,.6,z===7?15787730:4162947,0,0,14));w0(r,"Towel",x,N0("fabric",{color:16777215,vertexColors:!0,partId:!0}),!0,0),w0(r,"Towel bar",[j0(57.7*.0254,1.012,45*.0254,.009,15*.0254,ct,n0),...[37.8,52.2].map(z=>j0(58.9*.0254,1.012,z*.0254,.012,2.2*.0254,ct,0,n0))],Me(),!0,0);let u={},v=Wo(e);for(let z of Object.keys(v))for(let L of["tub","walk"]){let X=z+"-"+L;Uo(u[X]=R0(e,X),z,L==="walk")}let w=Rt(e,30*.0254+.26*ye*.0254,.022,(56+.365*ye)*.0254-.002,1.12);w.mark.rotation.x=-n0;let R=a?{}:o.querySelector(".stamp"),E=a?()=>{}:Ot(o),D=v0(30*.0254,0,56*.0254),A=lt(t,z=>{I+=z}),C=0,H=0,b=0,j=0,k=0,I=24,N=46,B="",K={get angles(){return{yaw:I*C,pitch:90+(N-90)*C}},roll:{get rolling(){return A.rolling},spin(z){return b||o.querySelector(".tilt")?.click(),A.spin(z)}},setDrag(z){k=0,A.hold(z&&!!b)},request(){},reset(){A.halt(),I=24,N=46,C=b=0,j=0},get changed(){return C!==0},move(z,L){if(!b){k+=Math.abs(z),k>1.4&&(k=0,o.querySelector(".tilt")?.click());return}I+=A.pull(z),N=Yt(N+L,28,80)},render(){let z=t.width,L=t.height,X=ye*.0254/2;n.left=-X*z/L,n.right=-n.left,n.top=X,n.bottom=-X;let a0={yaw:I*C,pitch:90+(N-90)*C,zoom:1,orthographic:!0};n.rotation.set(-a0.pitch*dt,a0.yaw*dt,0,"YXZ"),n.position.set(0,0,7).applyQuaternion(n.quaternion).add(D),n.position.y+=C*.42,n.updateProjectionMatrix(),n.updateMatrixWorld(),t.look.deckle.set(8,8,8,8),t.look.deckleScale=!1,t.look.deckleShape.set(8,6,4,1);let p0=t.toScreen(v0()),$=t.toScreen(v0(12*.0254,0,0)).x-p0.x;E(C?void 0:$,1-le(C*5));let W=w.measure(t);return C&&(W.visible=w.mark.visible=!1),R.hidden=!W.visible,{stampGap:.085*L,width:z,height:L,mark:W,pose:a0,dist:7,foot:$,key:B,tilt:C,contact:ge/dt,hatch:v.in.visible,cast:r.getObjectByName("Toilet").material.uniforms.uShade.value.w,deckle:[8,8,8,8],overlay:!1}}};return{fixtures:r,bath:i,walk:s,leaf:v,paths:u,stamp:w,poche:p,camera:K,turn:{sides:{left:st.left(),right:st.right(60*.0254)},from:.4,low:/^(Cut walls|Cut line)/,hide:/^$/,own:{right:/^Fixtures\/(Towel|Tub filler|Bath\/Tub filler|Walk-in\/valve)/,left:/^Fixtures\/(Bath\/valve|Walk-in\/(Corner|Bottles))/}},apply(z,L){let X=z.door+"-"+z.wet;X!==B&&(t.shadowsDirty(),B=X);for(let[a0,p0]of Object.entries(u))p0.visible=a0===B;for(let[a0,p0]of Object.entries(v))p0.visible=a0===z.door;i.visible=z.wet==="tub",s.visible=!i.visible,(L||b!==+z.tilted)&&(H=C,b=+z.tilted,j=L?0:performance.now(),L&&(C=b),b||A.halt())},update(z,L){if(j){let X=le((z-j)/700);C=H+(b-H)*X,X===1&&(j=0,b||K.reset())}e.traverse(X=>{let a0=X.material?.uniforms.uShade;a0&&(a0.value.w=C)}),E0(p,le((L-.18)*3)),E0(r,le((L-.42)*2));for(let X of Object.values(u))E0(X,le((L-.42)*2));return!!j}}}import*as D0 from"three";var ce=153957;function ft(t,e,o,{up:a=[0,1,0],r:n=.0035,cap:r=.03,color:i=ce,both:s=!1}={}){let l=R0(t,"Measure"),c=v0(...e),f=v0(...o),p=v0().subVectors(f,c),h=p.length();p.normalize();let M=()=>g0(i,{ink:0,cast:0,lowEdge:0,border:!1,gran:.2,mottle:.2,pool:0,gaps:0}),x=H0(l,"Measure",new D0.CylinderGeometry(n,n,1,8),M()),u=v0(...a).normalize(),v=()=>{let E=H0(l,"Measure",new D0.CylinderGeometry(n,n,r,8),M());return E.quaternion.setFromUnitVectors(v0(0,1,0),u),E};x.quaternion.setFromUnitVectors(v0(0,1,0),p);let w=v(),R=v();return x.receiveShadow=w.receiveShadow=R.receiveShadow=!1,{g:l,set(E){if(E=A0(E),l.visible=E>.01,!l.visible)return;let D=P0(E),A=s?.5-.5*D:0,C=s?.5+.5*D:D;w.position.copy(c).addScaledVector(p,h*A),R.position.copy(c).addScaledVector(p,h*C),x.position.copy(w.position).add(R.position).multiplyScalar(.5),x.scale.y=Math.max(.001,h*(C-A))}}}function ut(t,e,o,a,n,r=.2,i=ce){let s=R0(t,"Arrow"),l=new D0.Shape,c=r*.11,f=r*.26;l.moveTo(0,-c),l.lineTo(r*.62,-c),l.lineTo(r*.62,-f),l.lineTo(r,0),l.lineTo(r*.62,f),l.lineTo(r*.62,c),l.lineTo(0,c),l.closePath();let p=H0(s,"Arrow",new D0.ShapeGeometry(l).rotateX(-Math.PI/2),g0(i,{ink:.3,cast:0,lowEdge:0,border:!1,side:D0.DoubleSide}));return p.receiveShadow=!1,s.position.set(e,o,a),s.rotation.y=n,{g:s,set(h,M=0){s.visible=h>.01,s.visible&&(s.scale.setScalar(P0(h)),s.position.set(e+Math.cos(n)*M,o,a-Math.sin(n)*M))}}}import"three";var jo=(t,e)=>{let o="";for(let a=t;a&&a!==e;a=a.parent)a.name&&(o=a.name+"/"+o);return o};function Zt(t){let e=o=>{let a=[];if(t.traverse(n=>{n!==t&&o.test(jo(n,t))&&!a.some(r=>{for(let i=n;i;i=i.parent)if(i===r)return!0})&&a.push(n)}),!a.length)throw Error("no part "+o);return a};return{find:e,part(o,{from:a=[0,.4,0],rows:n=0,fade:r=!1,order:i}={}){let s=(Array.isArray(o)?o:e(o)).map(c=>({o:c,p:c.position.clone(),s:c.visible}));i&&s.sort((c,f)=>i(c.o)-i(f.o));let l;return{list:s,g:s[0].o,set(c,f=1,p=r){if(c=A0(c),c===l?.[0]&&f===l[1]&&p===l[2])return this;l=[c,f,p];for(let[h,{o:M,p:x}]of s.entries()){let u=n?he(c,s.length>1?h/(s.length-1):0,n):c,v=1-$e(u);if(M.visible=u>.004,!M.visible)continue;let w=p?0:v;M.position.set(x.x+a[0]*w,x.y+a[1]*w,x.z+a[2]*w),E0(M,P0(u/.7)*f)}return this}}}}}var Kt=(t,e)=>{let o=t.path==="direct",a=[],n=r=>{for(let i of e){let s=Math.max(i.userData.away||0,1-r);(r<=0||o&&s>.5)&&i.visible&&(i.visible=!1,a.push(i)),Ne(i.material),i.userData.away=s}};return n.clear=()=>{for(let r of a)r.visible=!0;a=[];for(let r of e)r.userData.away=0},n};var eo=["sb-1","sb-2","sb-3","sb-4","sb-5","sb-6"],Ee=28*.0254,Jt=15052363,Fe=(t,e=.5)=>g0(t,{flat:!0,ink:0,cast:0,lowEdge:0,border:!1,opacity:e,side:Y0.DoubleSide});function to({stage:t,root:e}){let o=R0(e,"Room"),a=Qt({stage:t,model:o,root:null,tour:t.camera}),n=R0(e,"Marks");a.apply({door:"out",wet:"tub",tilted:!0},!0),a.update(0,1),a.stamp.mark.visible=!1;for(let F of Object.values(a.leaf))F.traverse(U=>{/^Door (leaf|hardware)/.test(U.name)&&(U.visible=!1)});let r=R0(o,"Front wall"),i=w0(r,"Front wall finish",[o0(45*.0254,.55,84.2*.0254,30*.0254,1.1,.4*.0254),o0(45*.0254,.55,86.8*.0254,30*.0254,1.1,.4*.0254),o0(59.8*.0254,.55,85.5*.0254,.4*.0254,1.1,2.2*.0254)],N0("trim",{border:!1}),!0),s=w0(r,"Front wall cut",[o0(45*.0254,1.103,85.5*.0254,30*.0254,.006,3*.0254)],g0(2894638,{flat:!0,ink:0,lowEdge:0,border:!1,cast:0})),l=C0(r,"Front wall studs",[ot(45*.0254,.02,85.5*.0254,30*.0254,.038,2.1*.0254),...[31,45,59].map(F=>ot(F*.0254,.56,85.5*.0254,.038,1.04,2.1*.0254))],"wood"),c=C0(r,"Pipe in the wall",nt([[52*.0254,.04,85.5*.0254],[52*.0254,1.1,85.5*.0254]],.014,12614736,!1),"metal"),f=C0(r,"Wire in the wall",nt([[31*.0254,.62,85.5*.0254],[38*.0254,.6,85.5*.0254],[59*.0254,.62,85.5*.0254]],.008,15258186,!1),"metal"),p=H0(r,"Way of the door",new Y0.PlaneGeometry(Ee,1.02),Fe(Jt,.42));p.position.set(45*.0254,.56,86.9*.0254);let h=Kt(t,[i,s]),M=R0(o,"Door"),x=13148785,u=Ee,v=(F,U,c0,l0,O0,U0,m)=>o0(F,U,c0,l0,O0,U0,m,.002),w=w0(M,"Door leaf",[v(u/2,.55,0,u-.02,1.08,.014,B0(x,.94)),v(.05,.55,0,.1,1.1,.03,x),v(u-.05,.55,0,.1,1.1,.03,x),v(u/2,.1,0,u-.2,.2,.03,B0(x,1.04)),v(u/2,1.04,0,u-.2,.12,.03,B0(x,1.04)),v(u/2,.62,0,u-.2,.09,.03,B0(x,1.02))],N0("oak",{color:16777215,vertexColors:!0,partId:!0}),!0,0),R=C0(M,"Door lever",[-1,1].flatMap(F=>[v(u-.055,.95,F*.035,.022,.022,.05,4012600),v(u-.105,.95,F*.058,.12,.018,.014,4012600)]),"metal"),E=it({stage:t,model:o},a.turn&&{...a.turn,exact:!0}),A=Zt(o).part(/^Fixtures\/(?!Bath|Walk-in)./,{from:[0,.75,0],rows:.8,order:F=>F.getWorldPosition(v0()).z}),C=ft(n,[0,.02,91*.0254],[60*.0254,.02,91*.0254],{both:!0,up:[0,0,1],r:.007,cap:.1}),H=ft(n,[66*.0254,.02,0],[66*.0254,.02,84*.0254],{both:!0,up:[1,0,0],r:.007,cap:.1}),b=[];for(let F=1;F<5;F++)b.push(o0(F*12*.0254,.005,42*.0254,.006,.002,84*.0254,ce));for(let F=1;F<7;F++)b.push(o0(30*.0254,.005,F*12*.0254,60*.0254,.002,.006,ce));let j=g0(ce,{ink:0,cast:0,lowEdge:0,border:!1,opacity:.75}),k=C0(n,"Grid",b,j,!1);k.receiveShadow=!1;let I=H0(n,"One foot",new Y0.PlaneGeometry(12*.0254,12*.0254).rotateX(-n0),Fe(Jt,.6));I.position.set(18*.0254,.006,66*.0254);let N=H0(n,"Landing",new Y0.PlaneGeometry(34*.0254,34*.0254).rotateX(-n0),Fe(8372160,.55));N.position.set(17*.0254,-.005,105*.0254);let B=[0,1].map(F=>ut(n,(12+F*12)*.0254,.006,122*.0254,n0,.24)),K=[[29,.012,78],[30,.012,56],[46,.012,36]].map(([F,U,c0],l0)=>ut(n,F*.0254,U,c0*.0254,l0===2?n0*1.2:n0,.26)),z=H0(n,"Contact",new Y0.RingGeometry(.09,.115,40).rotateX(-n0),Fe(12600623,.95));z.position.set(12.5*.0254,1.13,58.4*.0254);let L=ge,X={five:[0,["sb-1","five",-0,0,1],["sb-1","small",.4,.8,0]],grid:[0,["sb-1","scale",-.1,0,1],["sb-1","layout",.2,.8,0]],things:[1,["sb-1","small",-.1,-0,0],["sb-1","layout",-.1,.9,1,"line"]],ang:[-n0,["sb-2","door",-.1,0,0],["sb-2","in",0,.3,L*.93],["sb-2","toilet",.2,-.5,L],["sb-2","all",0,-1.4,L*.55],["sb-2","all",.7,-.5,L],["sb-3","out",-.1,.5,-n0],["sb-4","slide",-.5,-1.2,0],["sb-5","tub",-.3,0,-n0],["sb-5","trade",-.2,-.6,0],["sb-6","open",-.1,.4,-n0]],pock:[0,["sb-4","slide",.45,.2,1],["sb-4","pocket",-0,-.3,0]],wall:[1,["sb-4","pocket",.2,0,0],["sb-5","tub",-.3,.2,1]],hot:[0,["sb-4","path",-.3,.2,1],["sb-5","tub",-.4,-.4,0]],lines:[0,["sb-4","pocket",.6,.1,1]],arcIn:[0,["sb-2","in",-.1,0,1],["sb-3","out",-.2,-.4,0]],hatch:[0,["sb-2","toilet",0,-.6,1],["sb-3","out",-.2,-.5,0]],arcOut:[0,["sb-3","out",-0,.2,1],["sb-4","slide",-.4,-.8,0],["sb-6","open",-.1,.2,1]],arcP:[0,["sb-4","slide",.1,-.2,1],["sb-4","pocket",0,0,0]],free:[0,["sb-3","clear",-.1,-.1,1],["sb-4","slide",-.4,-.8,0],["sb-5","opens",-.1,0,1],["sb-6","open",-.3,.3,0]],hall:[0,["sb-3","hall",.2,-.8,1],["sb-4","slide",-.5,-1,0]],arrows:[0,["sb-5","opens",.1,.4,1],["sb-6","open",-.3,.1,0]],walk:[0,["sb-5","trade",0,0,1],["sb-6","change",-.3,-.5,0],["sb-6","change",.7,.6,1]]},a0={bath:a.bath,walk:a.walk};function p0(F){E.before(),h.clear();let U=F.val,c0=F.all,l0=F.calm,O0=l0?1:.75+.25*Math.sin(c0*5);A.set(U("things"));let U0=U("walk"),m=A0(U0*2-1),y=A0(1-U0*2);for(let[y0,x0,V0]of[["bath",y,.9],["walk",m,.7]]){let z0=a0[y0];z0.visible=x0>.01,z0.visible&&(z0.position.y=V0*(1-P0(x0)),E0(z0,P0(x0/.6)*(y0==="bath"&&F.n===0?A0(U("things")*1.6):1)))}if(F.n===0){let y0=A0(U("things")*1.8);a.bath.position.y=.9*(1-P0(y0)),a.bath.visible=y0>.01,E0(a.bath,P0(y0/.6))}let Y=U("ang"),_=U("pock");M.rotation.y=Y,M.position.set(2*.0254+_*(Ee+1*.0254),0,De(84*.0254,85.5*.0254,A0(_*8)+(F.n===3?1:0)>0?1:0)),E0(M,1),R.visible=_<.02;let O=U("wall");Q=O;let V=O<1;l.visible=V;let P=U("lines");c.visible=f.visible=V&&P>.02,E0(c,P0(P)),E0(f,P0(P)),p.visible=U("hot")>.02&&V,p.material.uniforms.uOpacity.value=.42*U("hot")*O0;for(let[y0,x0]of[["in",U("arcIn")],["out",U("arcOut")],["pocket",U("arcP")]]){let V0=a.leaf[y0];V0.visible=x0>.02,V0.visible&&V0.traverse(z0=>{if(/^Door travel/.test(z0.name)&&E0(z0,P0(x0)),z0.name==="Contact hatch"){let d0=U("hatch");z0.visible=d0>.02,E0(z0,d0)}})}let J=U("free"),e0=F.n>=4?"out-walk":"out-tub";for(let[y0,x0]of Object.entries(a.paths))x0.visible=y0===e0&&J>.02,x0.visible&&E0(x0,P0(J));C.set(U("five")),H.set(A0(U("five")*1.6-.6));let r0=U("grid");k.visible=I.visible=r0>.02,j.uniforms.uOpacity.value=.75*r0,I.material.uniforms.uOpacity.value=.6*r0*O0;let m0=U("hall");N.visible=m0>.02,N.material.uniforms.uOpacity.value=.55*m0,B.forEach((y0,x0)=>y0.set(he(m0,x0,.4),.05*(l0?0:Math.sin(c0*4)**2)));let T=U("arrows");K.forEach((y0,x0)=>y0.set(he(T,x0/2,.8),.05*(l0?0:Math.sin(c0*4)**2)));let Z=U("hatch");z.visible=Z>.02,z.scale.setScalar(l0?1:1+.12*Math.sin(c0*6)),z.material.uniforms.uOpacity.value=.95*Z}let Q=1,$=(F,U,c0,l0,O0,U0)=>({yaw:F,pitch:U,w:c0,h:l0,at:O0,tall:U0}),W=$(24,46,1.24,1.36,[.8,.3,1.12],{w:1.3,h:1.8,at:[.7,.24,1.14]}),I0={"sb-1":[["five",-.2,-.6,$(14,56,1.22,1.4,[.82,.2,1.14],{w:1.3,h:1.8,at:[.72,.18,1.16]})],["small",0,.6,W]],"sb-2":[["door",-.2,.2,$(30,48,.98,1.04,[.62,.35,1.52],{w:.84,h:1.25})],["toilet",-.3,.2,$(24,70,.74,.76,[.5,.55,1.62],{w:.6,h:.88})]],"sb-3":[["out",-.2,.2,$(26,48,1.16,1.24,[.62,.25,1.75],{w:.98,h:1.5})],["hall",-.2,-.4,$(18,50,1.16,1.28,[.6,.15,2.05],{w:.96,h:1.5})]],"sb-4":[["slide",-.4,-.2,$(14,34,1.06,1.06,[.8,.45,1.8],{w:.9,h:1.35})],["pocket",.2,.4,$(12,20,.86,.8,[.98,.5,2.1],{w:.68,h:1})]],"sb-5":[["tub",-.3,.3,$(22,44,1.12,1.14,[.76,.35,.8],{w:.98,h:1.45})],["opens",-.3,.2,$(20,56,1.18,1.32,[.78,.25,1.1],{w:1.04,h:1.6})]],"sb-6":[["open",-.3,.4,W],["turn",-.2,2.4,$(384,44,1.3,1.42,[.8,.3,1.12],{w:1.34,h:1.85,at:[.7,.24,1.14]})]]},i0=DRTourPoints(Y0,()=>t.camera,()=>[t.width,t.height]),h0=(F,U,c0)=>i0.add(F,e,U,c0);return h0("five",[.76,.02,91*.0254],12),h0("seven",[66*.0254,.02,1],12),i0.add("grid",I,[0,0,0],18),i0.add("door",M,[Ee*.55,1.1,0],14),h0("hit",[12.5*.0254,1.13,58.4*.0254],26),h0("toilet",[12*.0254,.8,49*.0254],22),h0("hall",[17*.0254,0,108*.0254],24),i0.add("leaf",M,[Ee*.35,1.1,0],14),h0("pipe",[52*.0254,.86,85.5*.0254],14),h0("wire",[37*.0254,.6,85.5*.0254],14),i0.add("tub",a.bath,[.62,.38,.4],24),i0.add("walk",a.walk,[17*.0254,1,30*.0254],16),h0("open",[31*.0254,.012,61*.0254],22),{update:p0,tracks:X,cameras:I0,home:W,spots:i0,around:[-1e6,1e6],seen(F,U){E.after(0,{yaw:F,pitch:U}),Q<1&&h(Q)},sun:()=>({dir:[.55,1,.52],center:[.76,.5,1.1],radius:2.5})}}zt({make:to,stops:eo});
