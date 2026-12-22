import*as v from"three";import{RoomEnvironment as Go}from"three/addons/RoomEnvironment.js";import{RoundedBoxGeometry as Ao}from"three/addons/RoundedBoxGeometry.js";var Tt=o=>window.matchMedia(o).matches,Co=new URLSearchParams(location.search);function _o(){let o=Co.get("q");if(o==="low"||o==="mid"||o==="high")return o;let e=Tt("(max-width: 760px)"),t=Tt("(pointer: coarse)"),n=navigator.hardwareConcurrency||4,a=navigator.deviceMemory||8;return n<=2||a<=2?"low":e||t||n<=4||a<=4?"mid":"high"}function kt(){document.documentElement.classList.add("no-webgl")}var Ho=.6,Io=3840*2160;var Ie=class{constructor(e,t={}){this.canvas=e,this.tier=t.tier||_o();let n=t.dprCaps||{high:2,mid:1.5,low:1};this.dprMax=n[this.tier]??1,this.dpr=Math.min(window.devicePixelRatio||1,this.dprMax);let a=new v.WebGLRenderer({canvas:e,antialias:t.antialias??this.tier!=="low",alpha:!0,powerPreference:"high-performance"});a.setPixelRatio(this.dpr),a.setClearColor(0,0),a.outputColorSpace=v.SRGBColorSpace,a.toneMapping=t.toneMapping??v.NeutralToneMapping,a.toneMappingExposure=t.exposure??1,a.shadowMap.enabled=t.shadows!==!1&&this.tier!=="low",a.shadowMap.type=v.PCFSoftShadowMap,t.shadowAutoUpdate===!1&&(a.shadowMap.autoUpdate=!1,a.shadowMap.needsUpdate=!0),t.infoAutoReset===!1&&(a.info.autoReset=!1),this.renderer=a,this.scene=new v.Scene,this.camera=new v.PerspectiveCamera(t.fov||35,1,t.near||.05,t.far||200),t.env!==!1&&(this._makeEnv(),this.scene.environmentIntensity=t.envIntensity??.55),this.updaters=[],this.visible=!0,this.pageVisible=!document.hidden,this.dirty=!0,this.running=!1,this.time=0,this.slowFrames=0,this.io=new IntersectionObserver(r=>{for(let i of r)this.visible=i.isIntersecting;this.visible&&this.invalidate()},{rootMargin:"120px"}),this.io.observe(e),this._onVisibility=()=>{this.pageVisible=!document.hidden,this.pageVisible&&this.invalidate()},document.addEventListener("visibilitychange",this._onVisibility),this.ro=new ResizeObserver(()=>this.resize()),this.ro.observe(e),this._tick=this._tick.bind(this),this.contextLost=!1,this._onLost=r=>this._lost(r),this._onRestored=()=>this._back(),e.addEventListener("webglcontextlost",this._onLost,!1),e.addEventListener("webglcontextrestored",this._onRestored,!1),this.resize()}_makeEnv(){let e=new v.PMREMGenerator(this.renderer);this._envRT=e.fromScene(new Go,.04),this.scene.environment=this._envRT.texture,e.dispose()}_lost(e){if(this.disposed||(e&&e.preventDefault&&e.preventDefault(),this.contextLost))return;this.contextLost=!0,this.running=!1;let t=this.canvas.closest(".stage"),n=this.canvas.closest(".stage-section"),a=window.DR,r=!!(t&&a&&a.useStills&&document.body&&document.body.classList.contains("v2")&&this.canvas.classList.contains("stage-canvas"));if(r||console.warn("[kit] WebGL context lost: the 3D stopped, showing the still picture instead"),this._lostUI=null,t&&a&&a.useStills){let i=r?this.degraded>=2:t.classList.contains("use-stills");a.useStills(t);let l=t.querySelector(".stage-still");l&&l.hidden&&l.getAttribute("src")&&(l.hidden=!1),this._lostUI={st:t,had:i}}else if(n){let i=n.classList.contains("ctx-lost");n.classList.add("ctx-lost"),this._lostUI={sec:n,had:i}}else kt(),this._lostUI={doc:!0}}_back(){if(this.disposed||!this.contextLost)return;try{this._envRT&&this._makeEnv(),this._restored()}catch(n){console.warn("[kit] the WebGL context came back but the scene could not be rebuilt; the still stays",n);return}this.contextLost=!1;let e=this._lostUI||{};this._lostUI=null;let t=document.documentElement;if(e.st&&!e.had){e.st.classList.remove("use-stills");let n=e.st.querySelector(".stage-still");n&&!t.classList.contains("no-webgl")&&(n.hidden=!0),document.querySelector(".stage.use-stills")||t.classList.remove("dr-stills")}e.sec&&!e.had&&e.sec.classList.remove("ctx-lost"),e.doc&&t.classList.remove("no-webgl"),this.resize()}_restored(){}resize(){let e=Math.max(1,this.canvas.clientWidth),t=Math.max(1,this.canvas.clientHeight);if(!this.dprFixed){let n=Math.max(1,Math.sqrt(Io/(e*t))),a=Math.min(this.dprWant??this.dpr,n);this.dprWant===void 0&&(this.dprWant=this.dpr),Math.abs(a-this.dpr)>.01&&(this.dpr=a,this.renderer.setPixelRatio(a))}this.renderer.setSize(e,t,!1),this.width=e,this.height=t,this._sized(e,t),this.camera.aspect=e/t,this.camera.updateProjectionMatrix(),this.onResize&&this.onResize(e,t),this.invalidate()}_sized(){}draw(){this.renderer.render(this.scene,this.camera)}onFrame(e){return this.updaters.push(e),()=>{let t=this.updaters.indexOf(e);t>=0&&this.updaters.splice(t,1)}}dispose(){this.disposed||(this.disposed=!0,this.canvas.removeEventListener("webglcontextlost",this._onLost,!1),this.canvas.removeEventListener("webglcontextrestored",this._onRestored,!1),this.io.disconnect(),this.ro.disconnect(),document.removeEventListener("visibilitychange",this._onVisibility),this.updaters.length=0,this.onResize=null,this.renderer.dispose())}invalidate(){this.dirty=!0,!this.running&&this.visible&&this.pageVisible&&!this.disposed&&!this.contextLost&&(this.running=!0,this.last=performance.now(),requestAnimationFrame(this._tick))}_tick(e){if(!this.visible||!this.pageVisible||this.disposed||this.contextLost){this.running=!1;return}let t=Math.min(.05,Math.max(1e-4,(e-this.last)/1e3)),n=t*Ho;this.last=e,this.time+=n;let a=!1;for(let r of this.updaters)r(n,this.time)&&(a=!0);if(this.disposed){this.running=!1;return}(a||this.dirty)&&(this.draw(),this.dirty=!1,this._adapt(t,a)),a?requestAnimationFrame(this._tick):this.running=!1}renderNow(e=90){if(!(this.contextLost||this.disposed)){for(let t=0;t<e;t++){this.time+=1/60;for(let n of this.updaters)n(1/60,this.time)}this.draw(),this.dirty=!1}}_adapt(e,t){t&&(e>1/38?this.slowFrames++:this.slowFrames=Math.max(0,this.slowFrames-1),this.slowFrames>45&&this.dpr>1&&(this.dpr=Math.max(1,this.dpr-.25),this.dprWant=this.dpr,this.renderer.setPixelRatio(this.dpr),this.renderer.setSize(this.width,this.height,!1),this._sized(this.width,this.height),this.slowFrames=0))}},Rt=new Map;function C0(o,e,t,n=.015,a=3){let r=Math.max(5e-4,Math.min(n,Math.min(o,e,t)/2-5e-4)),i=[o,e,t,r,a].map(c=>+(+c).toFixed(4)).join(","),l=Rt.get(i);return l||(l=new Ao(o,e,t,a,r),Rt.set(i,l)),l}var ga=new v.TextureLoader;import*as u from"three";var N0=o=>new u.Vector3((o>>16&255)/255,(o>>8&255)/255,(o&255)/255),X={uNoise:{value:null},uRes:{value:new u.Vector2(2,2)},uDpr:{value:1},uDirect:{value:0},uPaper:{value:N0(16776698)},uInk:{value:N0(2894638)},uInkAlpha:{value:.7},uLightDir:{value:new u.Vector3(-.25,.85,.46).normalize()},uGlaze1:{value:new u.Vector3(.905,.915,.91)},uGlaze2:{value:new u.Vector3(.87,.89,.9)},uGlazeS:{value:new u.Vector3(.76,.8,.82)},uSkyTint:{value:new u.Vector3(.965,.99,1)},uGroundTint:{value:new u.Vector3(1,.985,.94)},uHazeColor:{value:N0(15133927)},uHaze:{value:new u.Vector2(15,60)},uGrain:{value:.012},uDeckle:{value:new u.Vector4(14,14,14,14)},uDeckleShape:{value:new u.Vector4(26,80,5,1)},uWashAll:{value:1},uWashSweep:{value:.6},uSunInv:{value:1/18},uMist:{value:new u.Vector3(9,10,1)}},ge=`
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
`,St=`
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;function zt(){let o=new u.BufferGeometry;return o.setAttribute("position",new u.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),o}var Do=`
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
`;function Bo(o,e=256){let t=new u.WebGLRenderTarget(e,e,{type:u.UnsignedByteType,format:u.RGBAFormat,depthBuffer:!1,wrapS:u.RepeatWrapping,wrapT:u.RepeatWrapping,minFilter:u.LinearMipmapLinearFilter,magFilter:u.LinearFilter,generateMipmaps:!0});return Pt(o,t)}function Pt(o,e){let t=new u.ShaderMaterial({vertexShader:St,fragmentShader:Do,depthTest:!1,depthWrite:!1,blending:u.NoBlending}),n=new u.Scene,a=new u.Mesh(zt(),t);a.frustumCulled=!1,n.add(a);let r=o.getRenderTarget();return o.setRenderTarget(e),o.render(n,new u.Camera),o.setRenderTarget(r),t.dispose(),a.geometry.dispose(),e}var ve={mrt:!1,direct:!1},De=new Set,Gt=30;function At(o){let e=ve.mrt?1:void 0;o.defines.NPR_MRT!==e&&(e?o.defines.NPR_MRT=1:delete o.defines.NPR_MRT,o.needsUpdate=!0)}function Ct(o){return o.defines||(o.defines={}),De.has(o)||(De.add(o),o.addEventListener("dispose",()=>De.delete(o))),At(o),o.toneMapped=!1,o}function No(){for(let o of De)At(o)}var Fo=`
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
`,Lo=`
#include <common>
#include <packing>
uniform bool receiveShadow;
#include <shadowmap_pars_fragment>
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${ge}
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
`,Vo=0,tt=new WeakMap;function Oo(o){let e=o.userData.nprSeed;if(e&&typeof e.x=="number"&&typeof e.y=="number"&&typeof e.z=="number")return e;let t=tt.get(o);return t||(t=new u.Vector3().setFromMatrixPosition(o.matrixWorld),tt.set(o,t)),t}function _t(o){return o.updateWorldMatrix(!0,!0),o.traverse(e=>{e.isMesh&&tt.set(e,new u.Vector3().setFromMatrixPosition(e.matrixWorld))}),o}function Uo(o){let e=o.userData.nprBorder;if(e===void 0){let t=o.type;e=t==="BoxGeometry"||t==="PlaneGeometry"||t==="RoundedBoxGeometry"?3:t==="CylinderGeometry"||t==="ConeGeometry"?2:0,o.userData.nprBorder=e}return e}function Wo(o){o.premultiplyAlpha&&o.colorSpace===u.NoColorSpace||(o.premultiplyAlpha=!0,o.colorSpace=u.NoColorSpace,o.image&&(o.needsUpdate=!0))}function R0(o,e={}){let t=e.map||null,n=!!(t&&e.mapAlpha),a=!!e.transparent||e.opacity!==void 0&&e.opacity<1||!!e.ground||n,r={};a&&(r.NPR_BLEND=1),t&&(r.NPR_MAP=1,n?(r.NPR_MAP_ALPHA=1,Wo(t)):t.colorSpace===u.SRGBColorSpace&&(r.NPR_MAP_SRGB=1)),e.partId&&(r.NPR_PART_ID=1),e.tint==="linear"&&(r.NPR_TINT_LINEAR=1),e.flat&&(r.NPR_FLAT=1),e.mist&&(r.NPR_MIST=1);let i=e.hatch||null,l;if(e.edge)l=new u.Vector4(e.edge[0],e.edge[1]??1,e.edge[2]??1,0);else{let G=e.lowEdge??(a?0:1.2),C=Array.isArray(G)?G:[G*1.35,1,1];l=G?new u.Vector4(C[0],C[1]??1,C[2]??1,1):new u.Vector4(0,0,0,0)}let c=e.mapRepeat?[e.mapRepeat[0],e.mapRepeat[1],0,0]:t?[t.repeat.x,t.repeat.y,t.offset.x,t.offset.y]:[1,1,0,0],s=e.bands||[.19,.4],f={...u.UniformsUtils.clone(u.UniformsLib.lights),...X,uColor:{value:N0(o)},uOpacity:{value:e.opacity??1},uMap:{value:t},uMapXf:{value:new u.Vector4(...c)},uTex:{value:new u.Vector4(e.gran??.6,e.mottle??.6,e.pool??.7,e.gaps??.5)},uTex2:{value:new u.Vector4(e.scale??.5,e.settle??.5,e.bleed??.6,e.haze??1)},uStreak:{value:new u.Vector2(...e.streak||[1,1])},uDrip:{value:new u.Vector2(...e.drip||[.37,.37])},uShade:{value:new u.Vector4(s[0],s[1],e.soft??.03,e.cast??1)},uShadowWob:{value:e.shadowWob??.1},uInkW:{value:e.ink??1},uGlow:{value:e.glow?new u.Vector4(...N0(e.glow[0]).toArray(),e.glow[1]):new u.Vector4(0,0,0,0)},uWash:{value:e.wash??1},uBorder:{value:new u.Vector2(1,1)},uEdge:{value:l},uErode:{value:e.erode??0},uGround:{value:e.ground?new u.Vector4(e.ground[0],e.ground[1],1,e.ground[2]??.1):new u.Vector4(1,1,0,.1)},uGroundWob:{value:e.groundWobble??.5},uGroundCut:{value:new u.Vector3(9,1,0)},uHatchA:{value:new u.Vector3(...i?i.axis:[0,0,0])},uHatchB:{value:new u.Vector3(...i&&i.axis2?i.axis2:[0,0,0])},uHatch:{value:i?new u.Vector4(i.perUnit??8,i.alpha??.3,i.width??.9,i.wobble??.25):new u.Vector4(0,0,0,0)},uHatchUv:{value:new u.Vector4(...e.hatchUv||[0,0,0,.8])},uSheen:{value:e.sheen??0},uRim:{value:new u.Vector2(...e.rim||[0,0])},uId:{value:e.id!==void 0?e.id*.6180339:++Vo*.6180339},uIdHash:{value:e.id!==void 0?0:1},uSeed:{value:new u.Vector3}},b=new u.ShaderMaterial({uniforms:f,defines:r,vertexShader:Fo,fragmentShader:Lo,lights:!0,transparent:a,depthWrite:e.depthWrite??!a,side:e.side??u.FrontSide,vertexColors:!!e.vertexColors});a&&b.side===u.DoubleSide&&(b.forceSinglePass=!0),e.polygonOffset&&(b.polygonOffset=!0,b.polygonOffsetFactor=-2,b.polygonOffsetUnits=-2),b.userData.npr=!0;let x=f.uWash.value,R=e.border===void 0?-1:e.border===!0?3:e.border===!1?0:e.border,w=f.uIdHash.value>0,E=3;return b.onBeforeRender=function(G,C,W,_,U){let N=U.userData.wash??x,O=R>=0?R:Uo(_),a0=this.uniforms,y=a0.uSeed.value,A=w?Oo(U):y;(a0.uWash.value!==N||E!==O||y.x!==A.x||y.y!==A.y||y.z!==A.z)&&(a0.uWash.value=N,E=O,a0.uBorder.value.set(O&1,O>>1&1),y.set(A.x,A.y,A.z),this.uniformsNeedUpdate=!0)},Ct(b)}function $0(o,e){o.traverse(t=>{t.isMesh&&(t.userData.wash=e)})}function Ht(o={}){let{color:e=10205878,...t}=o;return R0(e,{opacity:.2,transparent:!0,edge:[3.2,1,1.2],rim:[12,.45],sheen:.5,mottle:.9,gran:.3,scale:.8,streak:[2,.5],pool:1,gaps:0,cast:.4,...t})}function It(o,e=1,t=1,n={}){let{alpha:a=!0,color:r=16777215,order:i=4,...l}=n,c=R0(r,{map:o,mapAlpha:a,ink:0,pool:0,gaps:0,gran:.5,mottle:.3,scale:.6,settle:0,bleed:.3,lowEdge:0,polygonOffset:!0,...l}),s=new u.Mesh(new u.PlaneGeometry(e,t),c);return s.receiveShadow=!0,s.renderOrder=i,s}var ot={microcement:{color:12168598,mottle:1.3,gran:.8,scale:.3,streak:[1,.5],drip:[2.3,.3],pool:.8,gaps:.5,settle:1.1,bleed:1.5},floorTile:{color:14275266,mottle:.8,gran:.6,scale:.4,pool:.6,gaps:.4,settle:0,hatch:{axis:[1,0,0],axis2:[0,0,1],perUnit:1/.6,alpha:.3,width:.8,wobble:.02}},oak:{color:11831890,mottle:1,gran:.6,scale:.9,streak:[.3,2.6],drip:[.25,1.4],pool:.8,gaps:.5,hatch:{axis:[0,1,0],perUnit:22,alpha:.2,width:.7,wobble:1.6}},stone:{color:13617079,mottle:.8,gran:.8,scale:.8,pool:.6,gaps:.6},black:{color:4012600,mottle:.6,gran:.5,scale:2,pool:.3,gaps:.4},mirror:{color:13227730,mottle:1.2,gran:.4,scale:.9,streak:[2.4,.5],pool:.7,gaps:.2,bleed:1.6,settle:.4,ink:.6},teal:{color:3108210,mottle:1.3,gran:1,scale:1,pool:1,gaps:.9,settle:0,bleed:1.2},tealSmall:{color:2842467,mottle:.9,gran:.8,scale:3,pool:.4,gaps:.6},lamp:{color:16509368,glow:[16309399,.9],gran:.2,mottle:.2},litWindow:{color:16172131,glow:[15906640,.75],gran:.5,mottle:1,scale:1.5,haze:.2,pool:.8},siding:{color:10196365,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,1,0],perUnit:5.2,alpha:.42,width:.7,wobble:.14}},roof:{color:9078143,mottle:1.2,gran:.8,scale:.4,streak:[.4,1.8],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,0,1],perUnit:3.6,alpha:.36,width:.7,wobble:.1}},trim:{color:15986916,mottle:.9,gran:.8,scale:.9,pool:.7,gaps:.7,haze:.4},porcelain:{color:16184558,mottle:.5,gran:.4,scale:1.4,pool:.5,gaps:.2,bleed:.5,settle:.8},almond:{color:15129282,mottle:.8,gran:.6,scale:1.2,pool:.6,gaps:.3,bleed:.8,settle:.8},chrome:{color:12963793,mottle:1,gran:.3,scale:2.4,streak:[2.2,.5],pool:.4,gaps:.6,bleed:1.4},brass:{color:12885066,mottle:.9,gran:.5,scale:2.4,pool:.4,gaps:.4,bleed:1},lumber:{color:14928022,mottle:.9,gran:.6,scale:1.2,streak:[.3,2.6],drip:[.25,1.4],pool:.7,gaps:.5,hatch:{axis:[1,0,1],perUnit:26,alpha:.14,width:.6,wobble:1.8}},backer:{color:11907752,mottle:1,gran:1,scale:.6,pool:.6,gaps:.5},membrane:{color:15633221,mottle:1.2,gran:.9,scale:.7,streak:[1,.5],pool:.8,gaps:.5,bleed:1},grout:{color:13221038,mottle:.7,gran:.9,scale:.8,pool:.3,gaps:.2},wallTile:{color:15260108,mottle:.7,gran:.5,scale:2.2,pool:.9,gaps:.3,settle:.6,ink:.45},pex:{color:13780282,mottle:.6,gran:.4,scale:3,pool:0,gaps:0},leaf:{color:8231548,mottle:1.2,gran:.8,scale:6,pool:0,gaps:0,bleed:1.6,ink:.5},fabric:{color:3108210,mottle:1.3,gran:1,scale:2.4,pool:.8,gaps:.6,settle:.6,bleed:1.2},skin:{color:14198402,mottle:.7,gran:.4,scale:3,pool:0,gaps:0,bleed:.8,soft:.06},cloth:{color:3356218,mottle:1,gran:.7,scale:2.6,pool:0,gaps:.3,bleed:1,soft:.05},fur:{color:15855076,mottle:.9,gran:.9,scale:4,pool:0,gaps:0,bleed:.8,soft:.07},vanPaint:{color:8224900,mottle:1.1,gran:.6,scale:.45,streak:[2.2,.6],drip:[.4,.9],pool:0,gaps:0,settle:.6,bleed:1.2},darkSiding:{color:3882303,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.6,hatch:{axis:[1,0,1],perUnit:4.2,alpha:.5,width:.8,wobble:.1}},rubber:{color:3092015,mottle:.7,gran:.7,scale:2,pool:0,gaps:.3},lawn:{color:10135672,mottle:1.2,gran:.9,scale:.25,pool:0,gaps:.2,bleed:1.4}};function F0(o,e={}){let t=ot[o];if(!t)throw new Error(`npr.surface: no surface called "${o}"`);let{color:n,...a}={...t,...e};return R0(n,a)}var ya=new u.Color;var wa=`
${ge}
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
`;var qo=`
uniform sampler2D tColor;
uniform sampler2D tInk;
#ifdef NPR_DEPTH_EDGES
uniform sampler2D tDepth;
uniform vec2 uNearFar;
#endif
${ge}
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
`,Be=class{constructor(e,t={}){if(this.renderer=e,this.mode=t.mode||"post",this.samples=t.samples??0,this.depthEdges=!!t.depthEdges,ve.direct=this.mode!=="post",this.mode==="post"&&!ve.mrt&&(ve.mrt=!0,No()),this.noiseRT=Bo(e,256),this.noise=this.noiseRT.texture,X.uNoise.value=this.noise,X.uDirect.value=ve.direct?1:0,this.look={deckle:new u.Vector4(14,14,14,14),deckleShape:new u.Vector4(26,80,5,1),deckleScale:!0,washAll:1,lightDir:new u.Vector3(-.25,.85,.46).normalize()},this.deckleK=1,this.rt=null,this.clearInk=new Float32Array([.5,.5,0,0]),this.paperClear=new u.Color,this.size=new u.Vector2(2,2),this.dpr=1,this.line=[t.lineWidth??1.15,t.wobble??1.5],this.mode==="post"){this.mat=new u.ShaderMaterial({uniforms:{...X,tColor:{value:null},tInk:{value:null},tDepth:{value:null},uNearFar:{value:new u.Vector2(.1,100)},uLine:{value:new u.Vector4(this.line[0],this.line[1],t.lifts??.7,t.crease??.72)},uPost:{value:new u.Vector4(t.pooling??.16,t.poolRadius??2.6,t.colorWobble??.6,1)}},defines:this.depthEdges?{NPR_DEPTH_EDGES:1}:{},vertexShader:St,fragmentShader:qo,depthTest:!1,depthWrite:!1,blending:u.NoBlending}),this.mat.toneMapped=!1,this.fsScene=new u.Scene;let n=new u.Mesh(zt(),this.mat);n.frustumCulled=!1,this.fsScene.add(n),this.fsCam=new u.Camera}}setSize(e,t,n,a){if(this.size.set(e,t),this.dpr=n,X.uRes.value.set(e,t),X.uDpr.value=n,a&&(this.deckleK=Math.min(1,Math.max(.4,a/820))),this.mode!=="post")return;if(a){let i=Math.min(1,Math.max(.72,a/820)),l=this.mat.uniforms.uLine.value;l.x=this.line[0]*i,l.y=this.line[1]*i}this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose());let r=this.depthEdges?new u.DepthTexture(e,t):null;this.rt=new u.WebGLRenderTarget(e,t,{count:2,samples:this.samples,depthBuffer:!0,depthTexture:r,type:u.UnsignedByteType,format:u.RGBAFormat,minFilter:u.LinearFilter,magFilter:u.LinearFilter,generateMipmaps:!1}),this.mat.uniforms.tColor.value=this.rt.textures[0],this.mat.uniforms.tInk.value=this.rt.textures[1],this.mat.uniforms.tDepth.value=r}setInk(e){this.mat&&(this.mat.uniforms.uPost.value.w=e)}setPooling(e){this.mat&&(this.mat.uniforms.uPost.value.x=e)}render(e,t,n){let a=this.renderer;X.uNoise.value=this.noise,X.uRes.value.copy(this.size),X.uDpr.value=this.dpr,X.uDirect.value=this.mode==="post"?0:1;let r=this.look,i=r.deckleScale?this.deckleK:1;if(X.uDeckle.value.copy(r.deckle),X.uDeckleShape.value.set(r.deckleShape.x*i,r.deckleShape.y*i,r.deckleShape.z,r.deckleShape.w),X.uWashAll.value=r.washAll,X.uLightDir.value.copy(r.lightDir),a.info.reset(),a.autoClear=!1,this.mode==="post"){let l=X.uPaper.value;this.paperClear.setRGB(l.x,l.y,l.z),a.setRenderTarget(this.rt),a.setClearColor(this.paperClear,1),a.clear(!0,!0,!1);let c=a.getContext();c.clearBufferfv(c.COLOR,1,this.clearInk),a.render(e,t),a.setRenderTarget(null),a.setClearColor(0,0),a.clear(!0,!0,!1),this.mat.uniforms.uNearFar.value.set(t.near,t.far),a.render(this.fsScene,this.fsCam)}else a.setRenderTarget(null),a.setClearColor(0,0),a.clear(!0,!0,!1),a.render(e,t);n&&n.children.length&&(a.clearDepth(),a.render(n,t))}restore(){this.noiseRT&&Pt(this.renderer,this.noiseRT)}dispose(){this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose(),this.rt=null),this.noiseRT&&(this.noiseRT.dispose(),this.noiseRT=null),X.uNoise.value===this.noise&&(X.uNoise.value=null),this.mat&&(this.mat.dispose(),this.fsScene.children[0].geometry.dispose(),this.mat=null)}};var be=new URLSearchParams(location.search);var at=new v.Vector2,Ne=class extends Ie{constructor(e,t={}){super(e,{fov:24,near:1,far:400,...t,env:!1,antialias:!1,toneMapping:v.NoToneMapping,shadowAutoUpdate:!1,infoAutoReset:!1,dprCaps:t.dprCaps||{high:2,mid:2,low:1}}),be.has("dpr")&&(this.dpr=parseFloat(be.get("dpr"))||1,this.dprFixed=!0,this.renderer.setPixelRatio(this.dpr)),be.get("shadows")==="0"&&(this.renderer.shadowMap.enabled=!1),this.path=t.path||be.get("path")||(this.tier==="low"?"direct":"post"),this.path==="direct"&&this.camera.layers.enable(Gt),this.overlay=new v.Scene,this.pipe=new Be(this.renderer,{mode:this.path,depthEdges:t.depthEdges??this.tier==="high",pooling:t.pooling??.5,...t.pipeline||{}}),this.look=this.pipe.look,this._before=[],this._cleanup=[],this.frames=0,this.degraded=0,this._glSeen=new Set,this._glPrograms=-1,this._glAlways=be.get("glcheck")==="1",Dt&&Dt.push(this),this.sun=new v.DirectionalLight(16777215,1),this.sun.castShadow=this.renderer.shadowMap.enabled;let n=this.tier==="high"?1024:512;this.sun.shadow.mapSize.set(n,n),this.scene.add(this.sun,this.sun.target),this.setSun(t.sun||{}),this.resize()}setSun({dir:e,radius:t=9,center:n=[0,0,0]}={}){e&&this.look.lightDir.set(e[0],e[1],e[2]).normalize();let a=this.look.lightDir,r=this.sun;r.target.position.set(n[0],n[1],n[2]),r.position.copy(r.target.position).addScaledVector(a,t*1.6+2);let i=r.shadow.camera;i.left=-t,i.right=t,i.top=t,i.bottom=-t,i.near=.5,i.far=t*3.4+6,i.updateProjectionMatrix(),r.shadow.bias=-.0012,r.shadow.normalBias=Math.max(.03,3.2*t/r.shadow.mapSize.x),r.target.updateMatrixWorld(),r.updateMatrixWorld(),this.sunRadius=t,X.uSunInv.value=1/(2*t),this.shadowsDirty()}shadowsDirty(){this.renderer.shadowMap.needsUpdate=!0,this.invalidate()}beforeDraw(e){return this._before.push(e),()=>{let t=this._before.indexOf(e);t>=0&&this._before.splice(t,1)}}onDispose(e){return this._cleanup.push(e),e}dispose(){if(!this.disposed){for(let e of this._cleanup.splice(0))try{e()}catch(t){console.warn(t)}this._before.length=0,this.onDrawn=null,this.pipe.dispose(),this.sun.shadow&&this.sun.shadow.dispose(),super.dispose();try{this.renderer.forceContextLoss()}catch{}}}_restored(){this.pipe.restore(),this.renderer.shadowMap.needsUpdate=!0,this._glPrograms=-1}_sized(e,t){this.pipe&&(this.renderer.getDrawingBufferSize(at),this.pipe.setSize(at.x,at.y,this.dpr,Math.min(e,t)))}draw(){if(this.disposed)return;X.uSunInv.value=1/(2*this.sunRadius);for(let a of this._before)a(this.camera);let e=this.renderer.shadowMap,t=e.enabled&&e.needsUpdate;this.pipe.render(this.scene,this.camera,this.overlay);let n=this.renderer.info.render;t?(this.shadowCalls=n.calls,this._recount||(this._recount=!0,setTimeout(()=>{this._recount=!1,this.invalidate()},0))):(this.calls=n.calls,this.tris=n.triangles),this.frames++,this._glCheck(),this.onDrawn&&this.onDrawn()}_glCheck(){let e=this.renderer.info.programs?this.renderer.info.programs.length:0;if(!this._glAlways&&this.frames>3&&e===this._glPrograms)return;this._glPrograms=e;let t=this.renderer.getContext();for(let n=0;n<4;n++){let a=t.getError();if(a===t.NO_ERROR||a===t.CONTEXT_LOST_WEBGL)break;if(this._glSeen.has(a))continue;this._glSeen.add(a);let r=a===t.INVALID_OPERATION?"INVALID_OPERATION":a===t.INVALID_VALUE?"INVALID_VALUE":a===t.INVALID_ENUM?"INVALID_ENUM":a===t.INVALID_FRAMEBUFFER_OPERATION?"INVALID_FRAMEBUFFER_OPERATION":a===t.OUT_OF_MEMORY?"OUT_OF_MEMORY":"0x"+a.toString(16);console.error(`[npr] WebGL error ${r} while drawing this stage (${this.path==="post"?"paper pass":"direct"}). The usual cause: a material in stage.scene that does not come from js/npr.js or js/world.js. See v2/notes/engine.md, 3.1.`)}}_adapt(e,t){super._adapt(e,t),t&&this.dpr<=1&&this.slowFrames>45&&this.degraded<2&&(this.slowFrames=0,this.degraded++,this.degraded===1?this.pipe.setPooling(0):(this.renderer.shadowMap.enabled=!1,this.sun.castShadow=!1))}toScreen(e,t={}){let n=jo.copy(e).project(this.camera);return t.x=(n.x*.5+.5)*this.width,t.y=(.5-n.y*.5)*this.height,t.z=n.z<1?1:-1,t}},jo=new v.Vector3;var Dt=null;import*as p0 from"three";import{RoundedBoxGeometry as $o}from"three/addons/RoundedBoxGeometry.js";import*as P from"three";var Ga=1600/687;var Aa=new P.TextureLoader;var Ca=`
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${ge}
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
`;var _a=new P.Vector3;var Ha=new P.Quaternion,Ia=new P.Vector3;var Da={value:new P.Vector2(16,36)};var Ba=new P.Vector3,Na=new P.Vector3,Fa=new P.Vector3;var Yo=new P.Matrix4;function Fe(o,e=3){let t=0,n=0;for(let E of o)t+=E.geo.attributes.position.count,n+=E.geo.index?E.geo.index.count:E.geo.attributes.position.count;let a=new Float32Array(t*3),r=new Float32Array(t*3),i=new Float32Array(t*2),l=new Float32Array(t*3),c=new Float32Array(t),s=new(t>65535?Uint32Array:Uint16Array)(n),f=new P.Vector3,b=new P.Matrix3,x=0,R=0;o.forEach((E,G)=>{let C=E.geo,W=E.matrix||Yo;b.getNormalMatrix(W);let _=C.attributes.position,U=C.attributes.normal,N=C.attributes.uv,O=C.attributes.color,a0=N0(E.color??16777215);for(let y=0;y<_.count;y++){f.fromBufferAttribute(_,y).applyMatrix4(W),a[(x+y)*3]=f.x,a[(x+y)*3+1]=f.y,a[(x+y)*3+2]=f.z,f.fromBufferAttribute(U,y).applyMatrix3(b).normalize(),r[(x+y)*3]=f.x,r[(x+y)*3+1]=f.y,r[(x+y)*3+2]=f.z,N&&(i[(x+y)*2]=N.getX(y),i[(x+y)*2+1]=N.getY(y));let A=O?O.getX(y):1;l[(x+y)*3]=Math.min(1,a0.x*A),l[(x+y)*3+1]=Math.min(1,a0.y*A),l[(x+y)*3+2]=Math.min(1,a0.z*A),c[x+y]=E.id??G}if(C.index)for(let y=0;y<C.index.count;y++)s[R++]=C.index.getX(y)+x;else for(let y=0;y<_.count;y++)s[R++]=x+y;x+=_.count});let w=new P.BufferGeometry;return w.setAttribute("position",new P.BufferAttribute(a,3)),w.setAttribute("normal",new P.BufferAttribute(r,3)),w.setAttribute("uv",new P.BufferAttribute(i,2)),w.setAttribute("color",new P.BufferAttribute(l,3)),w.setAttribute("aId",new P.BufferAttribute(c,1)),w.setIndex(new P.BufferAttribute(s,1)),w.computeBoundingSphere(),w.computeBoundingBox(),w.userData.nprBorder=e,w}var r0=(o=0,e=0,t=0,n=0,a=0,r=0,i=[1,1,1])=>new P.Matrix4().compose(new P.Vector3(o,e,t),new P.Quaternion().setFromEuler(new P.Euler(a,n,r,"YXZ")),new P.Vector3(...i));var Zo=Math.PI,t0=Zo/2,g0=(...o)=>new p0.Vector3(...o),_0=(o,e)=>{let t=new p0.Group;return t.name=e,o.add(t),t};function Z0(o,e,t,n,a=!1){let r=new p0.Mesh(t,n);return r.castShadow=a,r.receiveShadow=!0,r.name=e,o.add(r),r}var re=(o,e,t,n,a,r=0,i=0,l=0,c)=>({geo:o,color:a,id:c,matrix:new p0.Matrix4().makeRotationFromEuler(new p0.Euler(r,i,l,"YXZ")).setPosition(e,t,n)});function D(o,e,t,n,a,r,i=16777215,l=0){return re(l?new $o(n,a,r,1,l):new p0.BoxGeometry(n,a,r),o,e,t,i)}var m0=(o,e,t,n,a,r,i=0,l=0,c=24)=>re(new p0.CylinderGeometry(n,n,a,c),o,e,t,r,i,0,l);function Le(o,e,t,n=R0(16777215,{vertexColors:!0,partId:!0}),a=!1,r=3){let i=Fe(t,r);for(let l of t)l.geo.dispose();return Z0(o,e,i,n,a)}function Bt(o,{cx:e,cz:t,width:n,depth:a,thickness:r=.2,markWidth:i}){let l=t+a/2;return{base:Le(o,"Limestone plinth",[D(e,-r/2-.022,t,n,r,a,16777215,.014)],F0("stone",{color:14998214,ink:.72,lowEdge:1})),...Qo(o,e,-r/2-.022,l,i)}}function Qo(o,e,t,n,a){let r=document.createElement("canvas").getContext("2d");r.canvas.width=1536,r.canvas.height=160,r.font="600 118px Inter",r.textAlign="center",r.fillStyle="#2C2B2E";let i="DuetRight · West Seattle",l=r.measureText("D");r.fillText(i,768,121,1490);let c=a*160/1536,s=It(new p0.CanvasTexture(r.canvas),a,c,{gran:0,mottle:0,cast:0});s.name="Maker",s.position.set(e,t,n+.002),o.add(s);let f=s.position.x-Math.min(r.measureText(i).width,1490)*a/3072;return{mark:s,measure(b){let x=s.position.y+(l.actualBoundingBoxAscent-41)*c/160,R=s.position.y-(41+l.actualBoundingBoxDescent)*c/160;s.updateWorldMatrix(!0,!1);let w=(U,N)=>b.toScreen(g0(U-s.position.x,N-s.position.y,0).applyMatrix4(s.matrixWorld)),E=w(f,x),G=w(f,R),C=Math.hypot(E.x-G.x,E.y-G.y),W=c*118/160,_=w(f,R).y-w(f,R+W).y;return s.visible=C>=7&&_>=9.6,{cap:C,emPx:_,visible:s.visible,corners:[E,G,w(2*e-f,x),w(2*e-f,R)]}}}}function Ve(o){let e=new Set;o.traverse(t=>{if(t.isInstancedMesh&&e.add(t),t.geometry&&e.add(t.geometry),t.material){e.add(t.material);let n=t.material.uniforms?.uMap?.value;n&&e.add(n)}});for(let t of e)t.dispose();return o.removeFromParent(),e.size}import*as Ue from"three";var ye=Math.PI/180,L=(o,e=0,t=1)=>o<e?e:o>t?t:o,f0=o=>(o=L(o),o*o*(3-2*o)),We=o=>1-(1-L(o))**3,Oe=(o,e,t)=>o+(e-o)*t,Q0=(o,e,t=1.4)=>L(o*(1+t)-t*e);function Nt({stage:o,model:e,world:t,stops:n,make:a,refresh:r,lens:i,quiet:l}){let c,s,f=0,b=!1,x=()=>window.DRTourNow,R=o.camera,w=i?new Ue.PerspectiveCamera(26,1,.2,60):R;i&&(w.layers.mask=R.layers.mask);function E(){if(c||b)return!!c;let g=new Ue.Group;g.name="Tour",g.visible=!1,o.scene.add(g);try{c=a({stage:o,root:g}),c.root=g,_t(g),o.onDispose(()=>Ve(g))}catch(q){b=!0,g.removeFromParent(),console.error(q)}return!!c}let G=new Map;function C(g){return(q,F=c.tracks[q])=>{let n0=F[0];for(let i0=1;i0<F.length;i0++){let[u0,te,V0,z0,H0,X0]=F[i0],x0=G.get(u0)??G.set(u0,n.indexOf(u0)).get(u0),I0=typeof H0=="function"?H0():H0;if(x0<g.n)n0=I0;else if(x0===g.n){let O0=g.cue(te,V0,z0);X0==="step"?O0>=1&&(n0=I0):n0=Oe(n0,I0,X0==="line"?O0:f0(O0))}else break}return n0}}let W=["yaw","pitch","w","h","x","y","z"],_=(g,q)=>{let F={yaw:g.yaw,pitch:g.pitch,w:g.w,h:g.h,x:g.at[0],y:g.at[1],z:g.at[2],...q?g.tall:{}};return q&&g.tall?.at&&([F.x,F.y,F.z]=g.tall.at),F};function U(g){let q=o.width<o.height*.9,F=_(c.home,q);for(let I0=0;I0<=g.n;I0++)for(let[O0,Ee,Te,Ze]of c.cameras[n[I0]]||[]){let fe=I0<g.n?1:f0(g.cue(O0,Ee,Te));if(fe<=0)continue;let Qe=_(Ze,q);for(let U0 of W)F[U0]=Oe(F[U0],Qe[U0],fe)}let n0=g.off,i0=g.calm?0:1,u0=L(F.yaw+1.5*i0*Math.sin(g.all*.23)-n0.az/ye,-75,80),te=L(F.pitch+.6*i0*Math.sin(g.all*.17+1)+n0.el/ye,-4,86),V0=26,z0=Math.tan(V0*ye/2),H0=Math.max(F.h/z0,F.w/(z0*w.aspect))/n0.zoom,X0=u0*ye,x0=te*ye;w.fov=V0,w.near=.2,w.position.set(F.x+Math.sin(X0)*Math.cos(x0)*H0,F.y+Math.sin(x0)*H0,F.z+Math.cos(X0)*Math.cos(x0)*H0),w.rotation.set(-x0,X0,0,"YXZ"),w.updateProjectionMatrix(),w.updateMatrixWorld(),t?.update(w)}function N(){let g=o.look,q=o.sun;s={deckle:g.deckle.clone(),shape:g.deckleShape.clone(),scale:g.deckleScale,dir:g.lightDir.toArray(),center:q.target.position.toArray(),radius:o.sunRadius,fov:w.fov,near:w.near,recount:o._recount},i&&(o.camera=w),g.deckle.set(0,0,0,0),g.deckleShape.set(0,0,0,0),g.deckleScale=!1,e.visible=!1,c.root.visible=!0,o._recount=!0,l?.(!0),c.enter?.()}let O=0,a0;function y(){let g=x();if(!g?.on||!E())return;s||N();let q=o.canvas,F=Math.max(1,q.clientWidth),n0=Math.max(1,q.clientHeight);if((F!==o.width||n0!==o.height||f!==o.asked)&&(o.asked=f,o.desired=f?Math.min(devicePixelRatio||1,o.dprMax)*f:void 0,o.resize()),!a0){a0={};for(let u0 of n)a0[u0]=O,O+=window.DR_TOUR_TIMING[u0].length}let i0={id:g.id,n:n.indexOf(g.id),t:g.t,cue:g.cue,calm:g.calm,off:g.off,all:a0[g.id]+g.t,tall:F<n0*.9};i0.val=C(i0),c.sun&&o.setSun(c.sun(i0)),c.update(i0),U(i0),o.renderer.shadowMap.needsUpdate=!0,o.draw()}return{get active(){return!!s},frame:y,build:E,exit(){if(!s)return;let g=o.look;g.deckle.copy(s.deckle),g.deckleShape.copy(s.shape),g.deckleScale=s.scale,o.setSun({dir:s.dir,center:s.center,radius:s.radius}),w.fov=s.fov,w.near=s.near,o._recount=!1,i&&(o.camera=R),l?.(!1),c.leave?.(),c.root.visible=!1,e.visible=!0,s=null,f=0,o.asked=0,o.desired=void 0,o.resize(),o.renderer.shadowMap.needsUpdate=!0,r()},quality(g){f=g},point:g=>c?c.spots.point(g):null,get set(){return c},stage:o}}var nt=class extends Ne{resize(){if(this.disposed)return;let e=Math.sqrt(32e5/Math.max(1,this.canvas.clientWidth*this.canvas.clientHeight));this.dprWant=Math.min(this.desired??Math.min(devicePixelRatio||1,this.dprMax),e),this.dpr!==this.dprWant&&(this.dpr=this.dprWant,this.renderer.setPixelRatio(this.dpr)),super.resize()}invalidate(){}_tick(){this.running=!1}};function Ft({make:o,stops:e}){let t=document.querySelector(".dr3d[data-dr-page]"),n=t.querySelector(".hero .sheet"),a=n.querySelector(".drawing"),r=t.querySelector(".tour-start"),i;function l(){let s=document.createElement("div"),f=document.createElement("canvas");s.className="drawing tour-own",s.style.visibility="hidden",s.setAttribute("aria-hidden","true"),s.append(f),a.after(s);let b=()=>{s.remove(),window.DRTourNow?.on||r.classList.add("none")};if(!f.getContext("webgl2",{alpha:!0,antialias:!1,powerPreference:"high-performance"}))return b();try{i=new nt(f,{near:.35,far:400,fov:24,dprCaps:{high:2,mid:1.5,low:1},sun:{dir:[-.26,.78,.88],radius:2.5,center:[.75,1,.3]}}),i.fail=b;let x=_0(i.scene,"Model");i.onDispose(()=>Ve(x));let R=Nt({stage:i,model:x,stops:e,make:o,refresh(){},quiet(E){s.style.visibility=E?"visible":"hidden",a.style.visibility=E?"hidden":""}});i.ready=!0,f.addEventListener("webglcontextlost",b),window.DRTourRoom=R,dispatchEvent(new Event("dr-tour-room"));let w=window.requestIdleCallback||(E=>setTimeout(E,900));setTimeout(()=>w(()=>R.build()),600)}catch(x){console.error(x),b()}}if(t.hasAttribute("data-live"))return l();let c=new MutationObserver(()=>{t.hasAttribute("data-live")&&(c.disconnect(),setTimeout(l,400))});c.observe(t,{attributes:!0,attributeFilter:["data-live"]})}import*as V from"three";import{RoundedBoxGeometry as ua}from"three/addons/RoundedBoxGeometry.js";var qe=Math.PI,se=(o,e,t)=>new v.Vector3(o,e,t),Ko=(o,e)=>new v.Vector2(o,e),Xe={black:4012600,nickel:12170151,gold:12885066,brass:12885066,choice:-1};var rt={porcelain:16250351,almond:14931386,quartz:15855075,oak:14072720,walnut:8804668,linen:16051417,teal:1342087},Jo=({color:o,...e})=>e,s0=(o,e={})=>R0(16777215,{...Jo(ot[o]),vertexColors:!0,partId:!0,shadowWob:.016,...e}),ea={porcelain:()=>s0("porcelain"),metal:()=>s0("black",{mottle:.45}),hw:()=>s0("black",{mottle:.45}),wood:()=>s0("oak",{hatch:{axis:[0,1,0],perUnit:34,alpha:.16,width:.6,wobble:1.2}}),stone:()=>s0("stone",{mottle:.45}),tile:()=>s0("wallTile",{mottle:.45,ink:.55,scale:.8,bleed:.5}),cloth:()=>s0("fabric",{mottle:.8,pool:.3,gaps:.25,side:v.DoubleSide}),drape:()=>s0("fabric",{mottle:.55,pool:.25,gaps:.15,ink:.8,side:v.DoubleSide}),leaf:()=>s0("fabric",{mottle:.5,pool:.3,gaps:.1,ink:.42,side:v.DoubleSide}),paint:()=>s0("trim",{haze:1}),mirror:()=>s0("mirror"),subway:()=>s0("wallTile",{mottle:.4,gran:.5,scale:.4,pool:.7,gaps:.4,settle:.4,bleed:.6,hatch:{axis:[1,0,1],axis2:[0,.305/.076,0],perUnit:1/.305,alpha:.24,width:.7,wobble:.02}}),field:()=>s0("wallTile",{map:ta(),mapRepeat:[1/4,1/16],mottle:.3,gran:.45,scale:.3,pool:.3,gaps:0,settle:0,bleed:.3,ink:.8}),woodv:()=>s0("oak",{streak:[2.4,.3],hatch:{axis:[1,0,1],perUnit:60,alpha:.16,width:.6,wobble:1.2}}),flute:()=>s0("oak",{mottle:.35,gran:.4,scale:.4,streak:[.3,1.4],hatch:null,ink:.55}),soft:()=>s0("stone",{mottle:.25,ink:0}),micro:()=>s0("microcement",{mottle:.75,gran:.6,scale:.35,streak:[1,.5],settle:.6}),lit:()=>s0("lamp",{glow:[16309399,.75]}),glass:()=>Ht({color:8628388,opacity:.27,rim:[16,.62]}),frost:()=>s0("mirror",{glow:[14478316,.45],sheen:.5,ink:.7})},K0=null;function ta(){if(K0)return K0;let o=document.createElement("canvas"),e=4,t=16,n=256,a=64,r=o.getContext("2d"),i=l=>`rgb(${l},${l-1},${l-3})`;o.width=e*n,o.height=t*a,r.fillStyle=i(168),r.fillRect(0,0,o.width,o.height);for(let l=0;l<t;l++)for(let c=0;c<e;c++){let s=Math.round(240+14*Math.abs(Math.sin(c*12.99+l*4.13))),f=c*n+2,b=l*a+2;r.fillStyle=i(s),r.fillRect(f,b,n-4,a-4),r.fillStyle="rgba(255,255,255,.55)",r.fillRect(f,b,n-4,2),r.fillStyle="rgba(120,112,98,.2)",r.fillRect(f,b+a-7,n-4,3)}return K0=new v.CanvasTexture(o),K0.wrapS=K0.wrapT=v.RepeatWrapping,K0.anisotropy=8,K0.colorSpace=v.NoColorSpace,K0}var st=new Map,oa=o=>(st.has(o)||st.set(o,ea[o]()),st.get(o));var de=class o{constructor(e){this.name=e,this.p={},this.n=0}add(e,t,n,a=16777215,r){return a===-1?(e="hw",a=16777215):a?.dim&&(e="hw",a=a.dim),(this.p[e]||=[]).push({geo:t,matrix:n,color:a,id:r??++this.n}),this}part(e,t,n){let a=new o(e),r=a.done.bind(a);return a.end=()=>{let i=r();return i.position.set(...t),i.userData.live=!0,(this.moves||=[]).push({name:e,node:i,home:t,...n}),i},a}done(e){let t=new v.Group;t.name=this.name;for(let[n,a]of Object.entries(this.p)){let r=new v.Mesh(Fe(a,0),oa(n));r.name=`${this.name}-${n}`,r.castShadow=n!=="glass"&&n!=="lit"&&n!=="mirror",r.receiveShadow=n!=="drape"&&n!=="leaf",t.add(r)}for(let n of t.children)if(n.name.endsWith("-metal")||n.name.endsWith("-hw")){let a=n.geometry.attributes.normal,r=n.geometry.attributes.color;n.receiveShadow=!1;for(let i=0;i<a.count;i++){let l=a.getY(i),c=Math.max(0,a.getX(i)*-.33+l*.76+a.getZ(i)*.56),s=1+(r.getX(i)<.12?2.1:.95)*c**6-.16*Math.max(0,-l);r.setXYZ(i,r.getX(i)*s,r.getY(i)*s,r.getZ(i)*s)}}return e&&t.add(...e),this.moves&&(t.userData.moves=this.moves),t}};function it(o,{seg:e=48,cap0:t=!0,cap1:n=!0}={}){let a=[],r=[];for(let s of o){let f=s.n??2,b=2/f;for(let x=0;x<e;x++){let R=x/e*qe*2,w=Math.cos(R),E=Math.sin(R),G=s.rip?1+s.rip[1]*Math.sin(R*s.rip[0]+(s.rip[2]||0)):1,C=Math.sign(w)*Math.abs(w)**b*s.a*G,W=Math.sign(E)*Math.abs(E)**b*(E>=0?s.b:s.c??s.b)*G;a.push(C+(s.x||0),s.y+(s.lift||0)*w*w,W+(s.z||0))}}let i=(s,f)=>s*e+f%e;for(let s=0;s<o.length-1;s++)for(let f=0;f<e;f++)r.push(i(s,f),i(s+1,f),i(s,f+1),i(s,f+1),i(s+1,f),i(s+1,f+1));let l=(s,f)=>{let b=a.length/3,x=o[s];a.push(x.x||0,x.y,(x.z||0)+(x.b-(x.c??x.b))/2);for(let R=0;R<e;R++)f?r.push(b,i(s,R),i(s,R+1)):r.push(b,i(s,R+1),i(s,R))};t&&l(0,!0),n&&l(o.length-1,!1);let c=new v.BufferGeometry;return c.setAttribute("position",new v.Float32BufferAttribute(a,3)),c.setIndex(r),c.computeVertexNormals(),c}var Vt=(o,e,t=o,n=24)=>new v.CylinderGeometry(t,o,e,n),aa=(o,e=18)=>new v.SphereGeometry(o,e,Math.ceil(e*.7)),je=(o,e=36)=>{let t=new v.LatheGeometry(o.map(n=>Ko(...n)),e);return t.deleteAttribute("uv"),t},lt=(o,e)=>je([...o].reverse(),e),ct=(o,e,t)=>r0(o,e,t,0,qe/2);function Lt(o,e,t,n,a,r,i){let l=se(...t),c=se(...n),s=c.clone().sub(l),f=new v.Quaternion().setFromUnitVectors(se(0,1,0),s.clone().normalize());o.add(e,new v.CapsuleGeometry(a,s.length(),a<.005?2:4,a<.005?6:12),new v.Matrix4().compose(l.add(c).multiplyScalar(.5),f,se(1,1,1)),r,i)}function na(o,e,t=.02,n=14){let a=o.map(l=>se(...l)),r=new v.CurvePath,i=a[0];for(let l=1;l<a.length-1;l++){let c=a[l-1].clone().sub(a[l]),s=a[l+1].clone().sub(a[l]),f=Math.min(t,c.length()/2.01,s.length()/2.01),b=a[l].clone().addScaledVector(c.normalize(),f),x=a[l].clone().addScaledVector(s.normalize(),f);r.add(new v.LineCurve3(i,b)),r.add(new v.QuadraticBezierCurve3(b,a[l].clone(),x)),i=x}return r.add(new v.LineCurve3(i,a[a.length-1])),new v.TubeGeometry(r,18*a.length,e,n)}var ra=o=>o==="black"?10133147:o==="choice"?8356737:3422522,sa=o=>o==="black"?8157555:10657688;function Ot({hardware:o="black",r:e=.082,turned:t=0,live:n=!1}={}){let a=new de("valve"),r=Xe[o],i=e;a.add("metal",lt([[0,.0095],[e-.0035,.0095],[e,.006],[e,0],[0,0]],64),ct(0,i,0),r),a.add("metal",lt([[0,.05],[.0165,.05],[.0185,.048],[.0185,.004]],36),ct(0,i,0),r);let l=n?a.part("lever",[0,i,0],{turn:["z",1.15],label:"water"}):a,c=new v.Matrix4().makeRotationZ(t*1.15).multiply(new v.Matrix4().makeTranslation(0,-e*.55,.0555));return l.add("metal",C0(.0155,e*1.32,.011,.0035,3),n?c:new v.Matrix4().makeTranslation(0,i,0).multiply(c),r),a.done(n?[l.end()]:null)}function Ut({hardware:o="black",arm:e=.15,r:t=.078,tilt:n=.72}={}){let a=new de("angled-head"),r=Xe[o],i=.16,l=[0,i-e*.42,e];a.add("metal",lt([[0,.009],[.027,.009],[.031,.006],[.032,0],[0,0]],40),ct(0,i,0),r),a.add("metal",na([[0,i,.004],[0,i,e*.52],l],.0108,.03,16),r0(),r);let c=se(0,-Math.cos(n),Math.sin(n)),s=se(...l),f=x=>new v.Matrix4().makeTranslation(0,s.y+c.y*x,s.z+c.z*x).multiply(new v.Matrix4().makeRotationX(-n));a.add("metal",aa(.0165,22),r0(...l),r),a.add("metal",Vt(.0175,.016,.0165,28),f(.018),r),a.add("metal",je([[t-.004,0],[t,.003],[t,.0075],[t-.004,.011],[t*.72,.0165],[t*.42,.026],[.02,.036],[.0165,.044],[0,.044]],60),f(.066),r,20),a.add("paint",je([[0,5e-4],[t-.008,5e-4],[t-.004,0]],60),f(.0662),sa(o),21);let b=3420719;for(let[x,R]of[[.016,6],[.034,12],[.052,18]])for(let w=0;w<R;w++){let E=w/R*qe*2;a.add("metal",new v.CircleGeometry(.0034,12).rotateX(qe/2),f(.0669).multiply(new v.Matrix4().makeTranslation(Math.cos(E)*x*t/.07,0,Math.sin(E)*x*t/.07)),b,21)}return a.done()}function Wt({length:o=.8,hardware:e="nickel",style:t="slots",fill:n=13616304}={}){let a=new de("linear-drain"),r=Xe[e],i=o,l=.075;a.add("metal",C0(i+.012,.004,l+.012,.001,1),r0(0,.001,0),t==="tilein"?ia(n,.72):790031,44),t!=="tilein"&&a.add("metal",C0(i-.006,.002,l-.006,5e-4,1),r0(0,.0035,0),ra(e));let c=t==="tilein"?.0022:.005;for(let s of[-1,1])a.add("metal",C0(i,.012,c,c*.3,1),r0(0,.008,s*(l/2-c/2)),r,44),a.add("metal",C0(c,.012,l,c*.3,1),r0(s*(i/2-c/2),.008,0),r,44);if(t==="tilein")a.add("micro",C0(i-.0065,.0095,l-.0065,.001,1),r0(0,.0088,0),n);else if(t==="grid"){let s=Math.round(i/.0235);for(let f=1;f<s;f++)a.add("metal",C0(.0052,.006,l-.008,.001,1),r0(-i/2+.004+f*(i-.008)/s,.0085,0),r,40);for(let f of[-.5,.5])a.add("metal",C0(i-.008,.006,.0052,.001,1),r0(0,.0086,f*.0225),r,41)}else{let s=Math.round(i/.026);for(let f=0;f<s;f++)a.add("metal",C0(.0125,.006,l-.02,.002,1),r0(-i/2+.014+f*(i-.028)/(s-1),.0085,0),r);for(let f of[-1,1])a.add("metal",C0(i-.014,.0045,.006,.001,1),r0(0,.007,f*(l/2-.012)),r)}return a.done()}var ia=(o,e)=>{let t=new v.Color(o);return new v.Color(Math.min(1,t.r*e),Math.min(1,t.g*e),Math.min(1,t.b*e)).getHex()};function qt({w:o=.5,d:e=.085,hardware:t="black"}={}){let n=new de("niche-set"),a=Xe[t],r=-e*.45,i=(l,c,s,f)=>{n.add("porcelain",je([[0,0],[c*.92,0],[c,.006],[c,s*.74],[c*.86,s*.84],[c*.36,s*.9],[c*.34,s]],26),r0(l,0,r),f),n.add("cloth",new v.CylinderGeometry(c*1.012,c*1.012,s*.3,20,1,!0,-.9,1.8),r0(l,s*.42,r),16051417),n.add("metal",Vt(c*.42,.012),r0(l,s+.004,r),a),Lt(n,"metal",[l,s+.01,r],[l,s+.03,r],.003,a),Lt(n,"metal",[l-.004,s+.034,r],[l+.026,s+.031,r+.012],.0046,a)};if(i(-o*.36,.027,.15,16051936),i(-o*.36+.068,.027,.13,rt.teal),o>.3){let l=(c,s,f)=>n.add("cloth",it([{y:0,a:s-.003,b:.028,n:4},{y:.004,a:s,b:.031,n:4},{y:.018,a:s,b:.031,n:4},{y:.022,a:s-.003,b:.028,n:4}]),r0(o*.31,c,r),f);l(0,.062,rt.linen),l(.0235,.06,14272418),l(.047,.06,rt.linen)}return o>.45&&(n.add("porcelain",it([{y:0,a:.045,b:.028},{y:.008,a:.055,b:.034},{y:.011,a:.054,b:.033},{y:.007,a:.044,b:.025}],{seg:28}),r0(.02,0,r),16250351),n.add("porcelain",it([{y:0,a:.028,b:.018},{y:.005,a:.032,b:.021},{y:.015,a:.032,b:.021},{y:.021,a:.025,b:.015}],{seg:28}),r0(.02,.008,r),15323816)),n.done()}import*as Z from"three";var Ye={black:4012600,brass:12885066,nickel:11845828,copper:12614736,screw:9146256},la=14928022;var J0=14079434,dt=15633221,jt=14840876,L0=o=>{let e=Math.sin(o*127.1+11.7)*43758.5453;return e-Math.floor(e)},we=(o,e)=>[16,8,0].reduce((t,n)=>t|Math.min(255,Math.round((o>>n&255)*e))<<n,0);var q0=(o,e={})=>F0(o,{color:16777215,vertexColors:!0,partId:!0,lowEdge:.6,...e}),Xt={tile:o=>q0("wallTile",{mottle:.55,ink:.62,...o}),stone:o=>q0("stone",{mottle:.5,...o}),wood:o=>q0("lumber",{mottle:.8,...o}),board:o=>q0("backer",{mottle:.6,gran:.7,...o}),metal:o=>q0("black",{mottle:.45,sheen:.18,...o}),membrane:o=>q0("membrane",{border:!1,mottle:.95,...o}),plaster:o=>q0("trim",{mottle:.6,...o}),micro:o=>q0("microcement",{mottle:.75,gran:.6,scale:.35,streak:[1,.5],settle:.5,border:!1,lowEdge:0,...o}),porcelain:o=>q0("porcelain",{sheen:.1,...o})},J=(o,e,t,n,a=!0,r)=>Le(o,e,t,typeof n=="string"?Xt[n](r):n,a,0);function Me(o,e,t=0,n=0,a=0,r=0,i=!1){return i&&e.traverse(l=>{if(!l.isMesh)return;let c=l.geometry;if(c.scale(-1,1,1),c.index){let f=c.index.array;for(let b=0;b<f.length;b+=3){let x=f[b];f[b]=f[b+1],f[b+1]=x}}let s=c.attributes.normal;for(let f=0;f<s.count;f++)s.setXYZ(f,s.getX(f),s.getY(f),s.getZ(f));c.computeBoundingSphere(),c.computeBoundingBox()}),e.position.set(t,n,a),e.rotation.y=r,o.add(e),e}function Yt(o){let e=new Map;return o.traverse(t=>{if(!(!t.isMesh||!t.material?.uniforms||!t.material.lights)){if(!e.has(t.material)){let n=t.material,a={};for(let[i,l]of Object.entries(n.uniforms))a[i]=X[i]===l?l:{value:l.value?.clone?.()??l.value};let r=new Z.ShaderMaterial({uniforms:a,defines:{...n.defines},vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,lights:!0,transparent:n.transparent,depthWrite:n.depthWrite,side:n.side,vertexColors:n.vertexColors});r.forceSinglePass=n.forceSinglePass,r.toneMapped=!1,r.userData.npr=!0,r.onBeforeRender=n.onBeforeRender,e.set(n,r)}t.material=e.get(t.material)}}),o}function $t(o,e,t,n){let a=new Z.Shape;if(a.moveTo(0,0),a.lineTo(o,0),a.lineTo(o,e),a.lineTo(0,e),a.closePath(),n){let[r,i,l,c]=n,s=new Z.Path;s.moveTo(r,l),s.lineTo(r,c),s.lineTo(i,c),s.lineTo(i,l),s.closePath(),a.holes.push(s)}return new Z.ExtrudeGeometry(a,{depth:t,bevelEnabled:!1})}var ca=0,k0=(o,e,t,n,a,r,i=1)=>D(o,e,t,n,a,r,we(la,i*(.93+.12*L0(++ca))),.003),Zt=(o,e,t,n="z",a=.0045)=>m0(o,e,t,a,.0035,Ye.screw,n==="z"?t0:0,n==="x"?t0:0,10);var Qt=(o,e,t,n,a,r=0,i=0,l=0,c=32)=>re(new Z.LatheGeometry([...o].reverse().map(s=>new Z.Vector2(...s)),c),e,t,n,a,r,i,l);var E0=(o,e,t,n,a,r,i=Ye.brass)=>D(o,e,t,n,a,r,i,.0015);function Kt({hardware:o="black",r:e=.078,reach:t=.13}={}){let n=new Z.Group,a=Ut({hardware:o,r:e,arm:t});return n.name="Angled shower head",a.position.y=-.16,a.traverse(r=>{r.isMesh&&(r.name="Angled shower head")}),n.add(a),n}var da=[1531754,2392975,1732218,2124151,2127745,227463];function fa(o,e,t=0){let n=Math.imul(o+101+t,73856093)^Math.imul(e+41,19349663);return n=Math.imul(n^n>>>16,73244475),n=(n^n>>>16)>>>0,da[n%9===0?5:n%5]}function Jt(){let o=[],e=(t,n,a,r,i,l,c,s,f)=>o.push({name:t,at:n,w:a,x:r/1e3,y:i/1e3,z:l/1e3,color:fa(c,s,f),face:f});for(let t=0;t<16;t++){let n=t?t*100-50:0,a=t===0||t===15?50:100,r=n+a/2;for(let i=0;i<22;i++){let l=n>=550&&n<950&&i>=11&&i<14;e(l?"recess":"wall",n+a,a,r,50+i*100,l?-100:0,t,i,l?1:0)}for(let i=0;i<9;i++)e("pan",n+a,a,r,0,50+i*100,t,i,2);n>=550&&n<950&&(e("sill",n+a,a,r,1100,-50,t,0,3),e("soffit",n+a,a,r,1400,-50,t,1,4))}for(let t=0;t<22;t++)for(let n=0;n<3;n++)e("left",1,100,0,t*100+50,n*100+50,n,t,5),e("right",1500,100,1500,t*100+50,n*100+50,n,t,6);for(let t=0;t<3;t++)e("left jamb",551,100,550,1150+t*100,-50,0,t,5),e("right jamb",950,100,950,1150+t*100,-50,0,t,6);return o.sort((t,n)=>t.at-n.at)}import*as Y from"three";var $e=153957;function T0(o,e,t,n="wood",{from:a=[0,.3,0],pivot:r,cast:i=!0,opts:l,axis:c,turnBy:s}={}){let f=_0(o,e),b=_0(f,e);Array.isArray(t)?J(b,e,t,n,i,l):b.add(t);let x=r?g0(...r):new Y.Box3().setFromObject(b).getCenter(g0());b.position.sub(x),f.position.copy(x);let R=-1,w=-1;return{g:f,inner:b,base:x.clone(),name:e,set(E,G=1,C=!1){E=L(E);let W=c||C?G:f0((E-.06)/.55)*G;if(E===R&&W===w)return this;if(R=E,w=W,f.visible=E>.004,!f.visible)return this;let _=1-We(E);if(f.position.set(x.x+a[0]*_,x.y+a[1]*_,x.z+a[2]*_),c)f.scale.set(1,1,1),f.scale[c]=Math.max(.004,f0(E)),f.position.copy(x);else{let U=.25+.75*f0(E/.22);f.scale.setScalar(U)}return s&&f.rotation.set(s[0]*_,s[1]*_,s[2]*_),$0(f,W),this},shift(E,G,C){return f.position.set(x.x+E,x.y+G,x.z+C),this}}}var eo=(o,e,t)=>{let n=Math.max(1,Math.round((e-o)/t)),a=[];for(let r=0;r<=n;r++)a.push(o+(e-o)*r/n);return a};function ft(o,e,{u:[t,n],v:[a,r],du:i=.1,dv:l=.02,at:c=[],hole:s,map:f,side:b},x,R=!1){let w=(y,...A)=>[...new Set([...y,...A])].sort((g,q)=>g-q),E=eo(t,n,i),G=eo(a,r,l);s&&(E=w(E.filter(y=>Math.abs(y-s[0])>.001&&Math.abs(y-s[1])>.001),s[0],s[1]),G=G.filter(y=>Math.abs(y-s[2])>.004&&Math.abs(y-s[3])>.004),G=w(G,s[2],s[3])),c.length&&(G=w(G.filter(y=>c.every(A=>Math.abs(A-y)>.004)),...c));let C=[],W=[],_=[],U=[0];for(let y=0;y<G.length-1;y++){for(let A=0;A<E.length-1;A++){let g=E[A],q=E[A+1],F=G[y],n0=G[y+1],i0=(g+q)/2,u0=(F+n0)/2;if(s&&i0>s[0]&&i0<s[1]&&u0>s[2]&&u0<s[3])continue;let te=b(i0,u0);for(let[V0,z0]of[[g,F],[q,F],[q,n0],[g,F],[q,n0],[g,n0]])C.push(...f(V0,z0,u0)),W.push(...te),_.push((V0-t)/(n-t),(z0-a)/(r-a))}U.push(C.length/3)}let N=new Y.BufferGeometry;N.setAttribute("position",new Y.Float32BufferAttribute(C,3)),N.setAttribute("normal",new Y.Float32BufferAttribute(W,3)),N.setAttribute("uv",new Y.Float32BufferAttribute(_,2));let O=Z0(o,e,N,x,R);O.visible=!1;let a0=-1;return{m:O,vs:G,g:O,set(y,A=1){return y=L(y),O.userData.wash=A,y===a0?this:(a0=y,O.visible=y>.001,N.setDrawRange(0,U[Math.round(y*(U.length-1))]),this)},v:y=>a+(r-a)*L(y)}}var to=(o={})=>F0("membrane",{border:!1,lowEdge:0,side:Y.DoubleSide,hatch:{axis:[1,0,0],axis2:[0,1,0],perUnit:10,alpha:.15,width:.55,wobble:.01},...o}),oo=(o={})=>F0("microcement",{color:14471097,mottle:.8,gran:.6,scale:.35,streak:[1,.5],settle:.4,border:!1,lowEdge:0,side:Y.DoubleSide,...o});function ao(o,e,t){let n=_0(o,"Roll of membrane"),a=J(n,"Roll of membrane",[m0(0,0,0,1,e,t,0,Math.PI/2,28)],"membrane",!0),r=J(n,"Roll of membrane",[m0(0,0,0,.36,e+.004,15327179,0,Math.PI/2,20)],"board",!1);return n.visible=!1,{g:n,set(i,l,c,s){n.visible=i,i&&(n.position.set(...l),n.scale.set(1,c,c),n.rotation.set(0,s==="z"?Math.PI/2:0,0),$0(n,1))}}}function no(o,e,t,{up:n=[0,1,0],r:a=.0035,cap:r=.03,color:i=$e,both:l=!1}={}){let c=_0(o,"Measure"),s=g0(...e),f=g0(...t),b=g0().subVectors(f,s),x=b.length();b.normalize();let R=()=>R0(i,{ink:0,cast:0,lowEdge:0,border:!1,gran:.2,mottle:.2,pool:0,gaps:0}),w=Z0(c,"Measure",new Y.CylinderGeometry(a,a,1,8),R()),E=g0(...n).normalize(),G=()=>{let _=Z0(c,"Measure",new Y.CylinderGeometry(a,a,r,8),R());return _.quaternion.setFromUnitVectors(g0(0,1,0),E),_};w.quaternion.setFromUnitVectors(g0(0,1,0),b);let C=G(),W=G();return w.receiveShadow=C.receiveShadow=W.receiveShadow=!1,{g:c,set(_){if(_=L(_),c.visible=_>.01,!c.visible)return;let U=f0(_),N=l?.5-.5*U:0,O=l?.5+.5*U:U;C.position.copy(s).addScaledVector(b,x*N),W.position.copy(s).addScaledVector(b,x*O),w.position.copy(C.position).add(W.position).multiplyScalar(.5),w.scale.y=Math.max(.001,x*(O-N))}}}function ro(o,e,t,n,a,r=.2,i=$e){let l=_0(o,"Arrow"),c=new Y.Shape,s=r*.11,f=r*.26;c.moveTo(0,-s),c.lineTo(r*.62,-s),c.lineTo(r*.62,-f),c.lineTo(r,0),c.lineTo(r*.62,f),c.lineTo(r*.62,s),c.lineTo(0,s),c.closePath();let b=Z0(l,"Arrow",new Y.ShapeGeometry(c).rotateX(-Math.PI/2),R0(i,{ink:.3,cast:0,lowEdge:0,border:!1,side:Y.DoubleSide}));return b.receiveShadow=!1,l.position.set(e,t,n),l.rotation.y=a,{g:l,set(x,R=0){l.visible=x>.01,l.visible&&(l.scale.setScalar(f0(x)),l.position.set(e+Math.cos(a)*R,t,n-Math.sin(a)*R))}}}var so=["mt-1","mt-2","mt-3","mt-4","mt-5","mt-6","mt-7"],o0=1.5,Q=2.2,ee=.9,j0=.3,S0=.75,H=[.55,.95,1.1,1.4],h0=-.012;function io({stage:o,root:e}){let t=d=>_0(e,d),n=t("Base"),a=t("Framing"),r=t("Boards"),i=t("Membrane"),l=t("Tile"),c=t("Microcement"),s=t("Floor"),f=t("Fixtures"),b=t("Tools"),x=t("Marks");Bt(n,{cx:.75,cz:.38,width:1.7,depth:1.14,thickness:.17,markWidth:1.48}),n.position.y=-.012;let R=[];for(let d of[-.07,1.57]){for(let p of[-.005,.279])R.push(k0(d,1.1,p,.089,2.124,.038));R.push(k0(d,.019,.14,.089,.038,.32,.95),k0(d,2.181,.14,.089,.038,.32,1.03),k0(d,1.2,.137,.089,.038,.245,.98));for(let p of[.019,2.181])for(let T of[-.02,.02])R.push(Zt(d+T,p,.3005))}for(let d of[.02,.505,.995,1.48])R.push(k0(d,1.1,-.076,.038,2.124,.089));R.push(k0(.75,.019,-.076,1.5,.038,.089,1.02),k0(.75,2.181,-.076,1.5,.038,.089,.97),k0(.75,1.44,-.076,.43,.038,.089,.96),k0(.75,1.06,-.076,.43,.038,.089,1.04),k0(.75,.53,-.076,.038,1.02,.089),k0(.75,1.81,-.076,.038,.7,.089,1.03),k0(1.24,1,-.085,.43,.14,.038,1.02)),J(a,"Studs and blocking",R,"wood"),J(a,"Subfloor",[D(.75,-.029,.45,1.62,.012,.96,14466442)],"wood");let w=[T0(r,"Wall board",[re($t(1.54,Q,.012,[.558,.982,1.0875,1.4145]),-.02,0,-.0265,J0),D(.75,1.25,-.122,.43,.35,.012,J0),D(.532,1.25,-.07,.012,.35,.104,J0),D(.968,1.25,-.07,.012,.35,.104,J0),D(.75,1.0815,-.07,.43,.012,.104,J0),D(.75,1.4205,-.07,.43,.012,.104,J0)],"board",{from:[0,.05,.8]}),...[-1,1].map(d=>T0(r,"Wall board",[D(d<0?-.0205:o0+.0205,Q/2,.142,.012,Q,.316,J0)],"board",{from:[d*.7,.05,0]}))],E=(d,p)=>ft(i,"Membrane",d,to(p)),G={hatch:{axis:[0,0,1],axis2:[0,1,0],perUnit:10,alpha:.15,width:.55,wobble:.01}},C=E({u:[h0,o0-h0],v:[-Q,0],hole:[H[0]-.0115,H[1]+.0115,-H[3]-.0115,-H[2]+.0115],map:(d,p)=>[d,-p,h0],side:()=>[0,0,1]}),W=[[h0,1],[o0-h0,-1]].map(([d,p])=>E({u:[h0,j0],v:[-Q,0],map:(T,m)=>[d,-m,T],side:()=>[p,0,0]},G)),_=E({u:[h0,o0-h0],v:[0,ee],map:(d,p)=>[d,h0,p],side:()=>[0,1,0]},{hatch:{axis:[1,0,0],axis2:[0,0,1],perUnit:10,alpha:.15,width:.55,wobble:.01}}),U=ao(x,1,dt),N=(d,p,T,m,k,B,$=1)=>D(d,p,T,m,k,B,we(jt,$)),O=(d,p,T,m,k,B,$=1)=>D(d,p,T,m,k,B,we(dt,$)),a0=15967582,y=T0(i,"Niche wrap",[O(.75,1.25,-.1115,.424,.324,.001),O(.5385,1.25,-.062,.001,.323,.1,.94),O(.9615,1.25,-.062,.001,.323,.1,.97),O(.75,1.0885,-.062,.423,.001,.1),O(.75,1.4115,-.062,.423,.001,.1,.88)],"membrane",{from:[0,0,.35]}),A=h0+8e-4,g=T0(i,"Bands",[N(.75,.05,A,1.52,.12,.0012),N(.05,1.1,A,.12,Q,.0012,.97),N(1.45,1.1,A,.12,Q,.0012,.97),N(-A*-1,1.1,.05,.0012,Q,.12,.94),N(o0-A,1.1,.05,.0012,Q,.12,.94),N(.75,A,.05,1.52,.0012,.12,1.03),...[.5135,.9865].map(d=>N(d,1.25,A,.05,.423,.0012)),...[1.0635,1.4365].map(d=>N(.75,d,A,.523,.05,.0012))],"membrane",{from:[0,0,.4],cast:!1}),q=T0(i,"Pipe seals",[D(1.24,.978,A+.001,.18,.18,.0015,a0,.001),Qt([[.026,.0016],[.034,.0014],[.038,0],[.026,0]],1.24,.978,A+.001,15305276,t0),m0(1.24,.978,.012,.026,.045,6056562,t0),D(A+.001,2.02,.17,.0015,.13,.13,a0,.001),m0(.012,2.02,.17,.0135,.05,Ye.brass,0,t0)],"membrane",{from:[0,0,.4],cast:!1}),F=J(c,"Wall ends",[-.0185,o0+.0185].map(d=>D(d,Q/2,j0-.001+.004,.02,Q,.007,15129805)),"plaster"),n0=Jt().filter(d=>d.name!=="pan"),i0=[[0,0],[0,0],[-t0,0],[-t0,0],[t0,0],[0,t0],[0,-t0]],u0=i0.map(([d,p])=>new V.Quaternion().setFromEuler(new V.Euler(d,p,0))),te=u0.map(d=>g0(0,0,1).applyQuaternion(d)),V0=[15327695,14668989,15788506,14208179,14998214],z0={x:.4,y:1.65},H0=[100,50].map(d=>{let p=n0.filter(m=>m.w===d).map(m=>{let k=Math.round(m.y*10-.5),B=m.x<S0,$=m.face===0&&B&&k%2===1&&!(k>=11&&k<14);return{c:m,L:B,odd:$,small:$&&d===50,f:L(m.y/Q*.93+.07*L0(m.x*91+m.y*13+m.face)),bad:m.face===0&&Math.abs(m.x-z0.x)<.02&&Math.abs(m.y-z0.y)<.02,q:new V.Quaternion().setFromEuler(new V.Euler((L0(m.x*31+m.y*7+d)-.5)*.034,(L0(m.x*17+m.y*29+d)-.5)*.034,0)).premultiply(u0[m.face]),p:m.y<.99||m.y<1.1&&Math.round((m.x+m.z)*10-(m.face===0?0:.5))%2===0,a:N0(m.color),b:N0(V0[Math.floor(L0(m.x*57+m.y*23+m.face*3)*5)])}}),T=new V.InstancedMesh(new ua((d-4)/1e3,.096,.009,1,.0022),R0(16777215,{mottle:1.1,gran:.9,scale:3,pool:.8,gaps:.45,settle:.3,bleed:1.2,ink:.3,lowEdge:0}),p.length);return T.name="Tile "+d,T.castShadow=T.receiveShadow=!0,T.frustumCulled=!1,T.userData.tile=!0,T.instanceColor=new V.InstancedBufferAttribute(new Float32Array(p.length*3),3),l.add(T),{m:T,list:p}}),X0=new V.Matrix4,x0=g0(),I0=g0(),O0=new V.Quaternion,Ee=new V.Quaternion,Te=g0(),Ze=new V.Euler,fe="";function Qe(d,p,T,m,k,B){let $=[d,p,T,m,k,B].map(v0=>v0.toFixed(4)).join();if($!==fe){fe=$;for(let{m:v0,list:c0}of H0){let P0=0;for(let e0 of c0){let D0=Q0(e0.L?d:p,e0.f,2.2);if(D0<=.004)continue;let w0=e0.c,he=1-We(D0);if(x0.set(w0.x,w0.y,w0.z).addScaledVector(te[w0.face],-.0045+.5*he),x0.y+=.1*he,e0.odd){let b0=Q0(m,w0.y/Q,.9);e0.small?(x0.x=Oe(w0.x,S0-.025,f0(b0)),x0.z+=.16*Math.sin(Math.PI*b0)):x0.x-=.05*f0(b0)}O0.copy(e0.q);let ae=.25+.75*f0(D0/.22);if(e0.bad&&k>0&&k<1){let b0=k<.5?f0(k*2.2):1-f0((k-.55)/.45);x0.z+=.42*b0,x0.y+=(k<.5?-.3:.16)*b0,Ee.setFromEuler(Ze.set(.5*b0,(k<.5?.7:-.5)*b0,0)),O0.premultiply(Ee),k>=.46&&k<=.56&&(ae=1e-4)}v0.setMatrixAt(P0,X0.compose(x0,O0,I0.setScalar(ae)));let W0=Q0(T,L((w0.x+w0.z)/S0*.6+(1-w0.y/Q)*.4),1.2);Te.copy(e0.a).lerp(e0.b,Math.max(e0.L?f0(W0):0,B)*(e0.p?1-B:1)),Te.toArray(v0.instanceColor.array,P0*3),P0++}v0.count=P0,v0.visible=P0>0,v0.instanceMatrix.needsUpdate=v0.instanceColor.needsUpdate=!0}}}let U0=J(l,"Crack",[[-.03,.046,-.012,.018],[-.012,.018,.01,.004],[.01,.004,.004,-.02],[.004,-.02,.026,-.046]].map(([d,p,T,m])=>re(new V.BoxGeometry(Math.hypot(T-d,m-p)+.003,.003,.0012),(d+T)/2,(p+m)/2,0,2894638,0,0,Math.atan2(m-p,T-d))),"stone",!1);function oe(d,p,T,m,k,B,{bands:$=5,up:v0=!1}={}){let c0=T<0,P0=(c0?S0:o0-k)+j0,e0=[],D0=Q/$,w0=.025,he=.0275,ae=(h,z)=>{let M=(v0?z:Q-z)/D0,S=Math.min($-1,Math.floor(M)),j=M-S,I=L((h+.055*Math.cos(Math.PI*(j-.5)))/(P0+.06));return(S+(S%2?1-I:I))/$},W0=(h,z,M,S)=>e0.push({k:ae(h,z),pts:M,n:S}),b0=h=>c0?j0+h:h-k,M0=(h,z,M)=>{let S=Math.max(1,Math.round((z-h)/M));return Array.from({length:S},(j,I)=>[h+(z-h)*I/S,h+(z-h)*(I+1)/S])},ce=c0?[...M0(0,H[0],.025),...M0(H[0],S0,.025)]:[...M0(k,H[1],.025),...M0(H[1],o0,.025)],xe=[...M0(0,H[2],.0275),...M0(H[2],H[3],.0275),...M0(H[3],Q,.0275)],G0=(h,z)=>Math.abs(h-z)<1e-6,y0=h=>G0(h,o0)?o0-m:G0(h,0)?m:G0(h,H[0])?H[0]+m:G0(h,H[1])?H[1]-m:h,d0=h=>G0(h,H[2])?H[2]+m:G0(h,H[3])?H[3]-m:G0(h,0)?-.011:h,Ge=h=>h>H[0]&&h<H[1],Ae=h=>h>H[2]&&h<H[3],Ce=(h,z,M,S,j,I,Et)=>W0(z,M,Et>0?[[h,d0(M),I],[h,d0(M),j],[h,d0(S),j],[h,d0(S),I]]:[[h,d0(M),j],[h,d0(M),I],[h,d0(S),I],[h,d0(S),j]],[Et,0,0]);for(let[h,z]of xe){for(let[M,S]of ce){let j=(M+S)/2,I=Ge(j)&&Ae((h+z)/2)?-.1+m:m;W0(b0(j),h,[[y0(M),d0(h),I],[y0(S),d0(h),I],[y0(S),d0(z),I],[y0(M),d0(z),I]],[0,0,1])}for(let[M,S]of M0(m,j0,.025))Ce(c0?m:o0-m,c0?j0-Math.max(0,M):o0-k+M,h,z,M,S,c0?1:-1);if(Ae((h+z)/2))for(let[M,S]of M0(-.1+m,m,.025))Ce(c0?H[0]+m:H[1]-m,b0(c0?H[0]:H[1]),h,z,M,S,c0?1:-1)}for(let[h,z]of ce)if(Ge((h+z)/2))for(let[M,S]of M0(-.1+m,m,.025)){let j=H[2]+m,I=H[3]-m;W0(b0(h),H[2],[[y0(h),j,S],[y0(z),j,S],[y0(z),j,M],[y0(h),j,M]],[0,1,0]),W0(b0(h),H[3]-.02,[[y0(h),I,M],[y0(z),I,M],[y0(z),I,S],[y0(h),I,S]],[0,-1,0])}e0.sort((h,z)=>h.k-z.k);let _e=[],ne=[],He=[];for(let{pts:[h,z,M,S],n:j}of e0)for(let I of[h,z,M,h,M,S])_e.push(...I),ne.push(...j),He.push((I[0]+(j[0]?I[2]:0))/1.5,I[1]/Q);let A0=new V.BufferGeometry;A0.setAttribute("position",new V.Float32BufferAttribute(_e,3)),A0.setAttribute("normal",new V.Float32BufferAttribute(ne,3)),A0.setAttribute("uv",new V.Float32BufferAttribute(He,2));let B0=Z0(d,p,A0,B,!1);return B0.visible=!1,{m:B0,set(h){h=L(h),B0.visible=h>0,B0.userData.wash=1;let z=0,M=e0.length;for(;z<M;){let S=z+M>>1;e0[S].k<h||h>=1?z=S+1:M=S}A0.setDrawRange(0,z*6)},tip(h){h=L(h,0,.9999)*$;let z=Math.floor(h),M=z%2?1-(h-z):h-z,S=M*P0,j=v0?(z+.5)*D0:Q-(z+.5)*D0,I=z%2?-1:1;return c0?S<j0?{x:0,y:j,z:j0-S,ry:t0,dir:I}:{x:S-j0,y:j,z:0,ry:0,dir:I}:S>o0-k?{x:o0,y:j,z:S-(o0-k),ry:-t0,dir:I}:{x:k+S,y:j,z:0,ry:0,dir:I}}}}let lo=14207668,ie=d=>oo({color:lo,streak:void 0,mottle:.7,gran:.6,settle:.6,...d}),Ke=-.0098,Re=-.0088,le=-.0078,Y0=-.0074,Je=[oe(l,"Grout",-1,-.0082,0,F0("grout",{color:15001824,ink:0,border:!1,lowEdge:0}),{up:!0,bands:5}),oe(l,"Grout",1,-.0082,S0,F0("grout",{color:15001824,ink:0,border:!1,lowEdge:0}),{up:!0})],ut=oe(c,"Primer",1,Ke,.76,ie({color:12175039,mottle:.9,gran:.9})),pt=oe(c,"First coat",1,Re,.81,ie({color:12035206,mottle:1.2,gran:1.1})),mt=oe(c,"Second coat",1,le,.86,ie()),ht=oe(c,"Clear coat",1,Y0,.91,ie({color:14931649,mottle:.5,gran:.3,sheen:.5}),{bands:4}),co=ie(),et=[-1,1].map(d=>oe(c,"Microcement",d,Y0+4e-4,d<0?0:S0,co)),fo=J(c,"Edges of the coats",[[.81,Ke,Re,11048047],[.86,Re,le,13088407],[.91,le,Y0,15919835]].flatMap(([d,p,T,m])=>[[.55,1.1],[1.8,.8]].map(([k,B])=>D(d+4e-4,k,(p+T)/2,8e-4,B,T-p,m))),"stone",!1),uo=T0(l,"Schluter edge",[E0(-.006,1.1,.301,.012,Q,.005),E0(S0+.004,.55,-.003,.008,1.1,.01),E0(S0+.004,1.8,-.003,.008,.8,.01),E0(.546,1.25,.001,.007,.314,.005),E0(.65,1.0965,.001,.2,.007,.005),E0(.65,1.4035,.001,.2,.007,.005)],"metal",{from:[0,.9,.12],cast:!1}),po=T0(l,"Schluter edge",[E0(o0+.006,1.1,.301,.012,Q,.005),E0(.954,1.25,.001,.007,.314,.005),E0(.85,1.0965,.001,.2,.007,.005),E0(.85,1.4035,.001,.2,.007,.005)],"metal",{from:[0,.9,.12],cast:!1}),xt=d=>[0,1,2].flatMap(p=>{let T=p%2?[0,.45,.75]:[0,.15,.75],m=[];for(let k=1;k<3;k++){let B=T[k-1]+.002,$=T[k]-.002;m.push(D(d?o0-(B+$)/2:(B+$)/2,-.0045,p*.3+.15,$-B,.009,.296,we(2781049,.94+.14*L0(k*3+p*11+d*7))))}return m}),vt=xt(0).map(d=>T0(s,"Large floor tile",[d],"tile",{from:[0,.5,.1]})),gt=xt(1).map(d=>T0(s,"Large floor tile",[d],"tile",{from:[0,.5,.1]})),bt=[0,1].map(d=>J(s,"Floor grout",[D(.375+d*.75,-.0095,.45,.75,.003,ee,15001824)],"plaster",!1)),mo=ie(),yt=[0,1].map(d=>ft(s,"Microcement floor",{u:[d?S0:h0,d?o0-h0:S0],v:[0,ee],map:(p,T)=>[p,Y0,T],side:()=>[0,1,0]},mo)),pa=J(s,"Floor edge",[D(.75,-.0185,ee-.002,1.524,.013,.004,14605267)],"board",!1),ho=T0(s,"Schluter edge",[E0(.375,-.0045,ee+.0025,.75,.01,.005)],"metal",{from:[0,.3,.3],cast:!1}),xo=T0(s,"Schluter edge",[E0(1.125,-.0045,ee+.0025,.75,.01,.005)],"metal",{from:[0,.3,.3],cast:!1}),vo=T0(s,"Schluter edge",[E0(S0+.003,-.004,.45,.006,.009,ee)],"metal",{from:[0,.3,.1],cast:!1}),ke=(d,p,T)=>{let m=new V.Group;return p(m),Yt(m),T0(f,d,m,null,{from:T})},go=ke("Shower head",d=>Me(d,Kt({hardware:"brass",r:.088}),.001,2.02,.17,t0),[.4,.1,0]),bo=ke("Valve",d=>Me(d,Ot({hardware:"brass"}),1.24,.978,-.004),[0,0,.5]),yo=ke("Drain",d=>Me(d,Wt({length:1.2,hardware:"nickel"}),.75,.001,.09),[0,.4,.2]),wo=ke("Bottles",d=>Me(d,qt({w:.36,hardware:"black"}),.75,1.102,-.002),[0,.05,.3]),Se=(d,p)=>{let T=_0(b,d);return p(T),T.visible=!1,{g:T,hold(m,k,B=0,$=0){if(T.visible=m>.02,!T.visible)return;$0(T,1);let v0=1-f0(m);T.position.set(k.x,k.y,k.z),T.rotation.set(0,k.ry,.12*k.dir+$,"YXZ"),T.translateZ(B+.5*v0),T.translateY(-.25*v0),T.scale.setScalar(.6+.4*f0(m))}}},wt=Se("Trowel",d=>{J(d,"Blade",[D(0,0,.003,.115,.4,.0025,12174021,.001)],"metal"),J(d,"Trowel arm",[D(0,0,.01,.022,.3,.012,9279644,.004),m0(0,.11,.034,.007,.05,9279644,t0),m0(0,-.05,.034,.007,.05,9279644,t0)],"metal"),J(d,"Trowel handle",[m0(0,.02,.062,.0155,.2,11104572,0,0,16)],"wood")}),Mo=Se("Grout float",d=>{J(d,"Pad",[D(0,0,.012,.105,.26,.022,4165510,.004)],"stone"),J(d,"Float back",[D(0,0,.027,.1,.25,.008,15327954,.003),m0(0,.07,.045,.008,.04,15327954,t0),m0(0,-.07,.045,.008,.04,15327954,t0),m0(0,0,.066,.016,.19,15327954,0,0,16)],"stone")}),Eo=Se("Roller",d=>{J(d,"Roller sleeve",[m0(0,0,.026,.026,.24,16052194,0,0,24)],"stone"),J(d,"Roller frame",[m0(0,-.135,.026,.005,.03,9279644),D(.055,-.15,.026,.115,.009,.009,9279644),D(.11,-.19,.05,.009,.09,.009,9279644),m0(.11,-.29,.055,.015,.14,$e)],"metal")}),To=Se("Soft cloth",d=>J(d,"Soft cloth",[D(0,0,.01,.17,.13,.016,9422019,.007),D(.01,.012,.022,.13,.09,.012,10932944,.006)],"stone")),Ro=[.22,.56,.94,1.28].map(d=>ro(x,d,.012,.62,t0,.24)),ko=no(x,[.8595,.72,h0],[.8595,.72,le],{up:[0,1,0],cap:.016,r:7e-4}),ze=J(x,"Soap line",[.4,.5,.6,.7,.8,.9].flatMap(d=>[.05,.15,.25,.35,.45,.55,.65].map(p=>D(p+.05*(L0(p*70+d*9)-.5),d,-.0028,.06+.05*L0(p*31+d*17),.0062,.004,L0(p*7+d*3)>.5?11111776:12559992))),"stone",!1),Pe="half",ue=()=>Pe==="micro"?0:1,pe=()=>Pe==="tile"?1:0,So={tl:[1,["mt-1","wood",-.3,-1.2,0],["mt-2","set",-.1,.2,1,"line"],["mt-7","under",-.1,-.6,.55,"line"],["mt-7","pattern",-.3,-.3,1,"line"],["mt-7","calm",-.3,-.6,0,"line"],["mt-7","both",-.2,.6,ue,"line"]],tr:[0,["mt-7","pattern",-.3,.1,1,"line"],["mt-7","calm",-.3,-.6,0,"line"],["mt-7","both",-.2,.6,pe,"line"]],gr:[1,["mt-1","wood",-.4,-2.3,0],["mt-2","grout",-.1,.1,1,"line"],["mt-7","under",-.2,-1.6,0],["mt-7","pattern",.4,-.2,1],["mt-7","calm",-.4,-1.6,0],["mt-7","both",.5,.8,ue]],grR:[0,["mt-7","pattern",.5,.1,1],["mt-7","calm",-.4,-1.6,0],["mt-7","both",.5,.8,pe]],float:[0,["mt-2","grout",-.5,-1.2,1],["mt-2","grout",1.6,.35,0]],edge:[1,["mt-1","wood",-.4,-2.2,0],["mt-2","edge",-.1,-1,1],["mt-7","under",-.2,-1.6,0],["mt-7","pattern",.2,0,1],["mt-7","calm",-.4,-1.4,0],["mt-7","both",.6,.9,ue]],edgeR:[0,["mt-7","pattern",.4,.2,1],["mt-7","calm",-.4,-1.4,0],["mt-7","both",.6,.9,pe]],fr:[1,["mt-1","wood",-.4,-1.2,0],["mt-6","runs",-.1,-.3,1,"line"]],fl:[1,["mt-1","wood",-.4,-1.2,0],["mt-6","large",-.1,-1,1,"line"]],fixs:[1,["mt-1","wood",-.4,-1.8,0],["mt-7","both",.1,.7,1]],drain:[1,["mt-1","wood",-.4,-1.8,0],["mt-6","slope",-.5,-1.2,1]],boards:[1,["mt-1","wood",-.1,-1.4,0],["mt-1","boards",-.1,0,1]],mem:[1,["mt-1","wood",-.3,-1.7,0],["mt-1","orange",-.1,-.5,1,"line"]],seal:[1,["mt-1","wood",-.4,-2,0],["mt-1","orange",1.6,.1,1]],color:[0,["mt-3","color",.1,.5,1,"line"],["mt-7","calm",1.7,-.1,0]],pat:[0,["mt-7","pattern",-.3,-.9,1],["mt-7","calm",1.7,-.1,0]],shift:[0,["mt-3","shift",.9,.3,1,"line"],["mt-6","large",0,-1.5,0]],crack:[0,["mt-3","swap",-.2,-1.2,1]],swap:[0,["mt-3","new",-.2,-.2,1,"line"]],trow:[0,["mt-4","hand",.2,-.8,1],["mt-4","two",2,.2,0]],primer:[0,["mt-4","primer",-.2,.1,1,"line"]],one:[0,["mt-4","one",-.2,.2,1,"line"]],two:[0,["mt-4","two",-.2,.1,1,"line"]],roll:[0,["mt-4","clear",-.4,-1,1],["mt-4","clear",1.6,.3,0],["mt-5","renew",-.4,-2,1],["mt-5","renew",2.6,.5,0]],clear:[0,["mt-4","clear",-.1,.1,1,"line"]],mm3:[0,["mt-4","thin",.7,-.6,1],["mt-5","lines",-.2,-3.4,0]],soap:[0,["mt-5","lines",1.6,-.2,1],["mt-5","plain",-.2,-3,0]],micro:[1,["mt-1","wood",-.4,-1,0,"line"],["mt-5","lines",.3,-1.6,1,"line"],["mt-7","under",-.1,-.6,.52,"line"],["mt-7","pattern",-.3,-.6,0,"line"],["mt-7","calm",-.1,.2,1,"line"],["mt-7","both",-.2,.5,()=>1-pe(),"line"]],microL:[0,["mt-7","calm",-.1,.2,1,"line"],["mt-7","both",-.2,.5,()=>1-ue(),"line"]],cloth:[0,["mt-5","plain",.4,-2.4,1],["mt-5","plain",2.6,.3,0]],wipe:[0,["mt-5","plain",.6,.2,1,"line"]],renew:[0,["mt-5","renew",-.1,.3,1,"line"]],arrows:[0,["mt-6","slope",-.1,.3,1],["mt-7","under",-.2,-1.8,0]],flT:[1,["mt-7","pattern",-.3,.1,1],["mt-7","calm",-.3,-.6,0],["mt-7","both",-.2,.4,ue]],flR:[0,["mt-7","pattern",-.3,.1,1],["mt-7","calm",-.3,-.6,0],["mt-7","both",-.2,.4,pe]]};function zo(d){let p=d.val,T=d.all,m=p("boards");w.forEach((M,S)=>M.set(Q0(m,[.2,0,1][S],.8),1,!0)),w.forEach(M=>$0(M.g,1));let k=p("mem"),B=L(k*2.6),$=L(k*2.6-.7),v0=L(k*2.6-1),c0=L(k*2.6-1.6);C.set(B),W[0].set($),W[1].set(v0),_.set(c0),y.set(L(B*4-3));let P0=.014+.05*Math.sqrt(1-B);if(B>.001&&B<1&&k>0)U.set(!0,[.75,Q*(1-B),h0+P0],P0,"x"),U.g.scale.x=o0;else if(c0>.001&&c0<1){let M=.014+.04*Math.sqrt(1-c0);U.set(!0,[.75,h0+M,ee*c0],M,"x"),U.g.scale.x=o0}else U.set(!1);let e0=p("tl"),D0=p("tr"),w0=p("micro"),he=p("microL"),ae=p("seal");g.set(ae),q.set(p("fixs")>.5?0:L(ae*1.6-.6)),F.visible=w0>0||e0>0||D0>0||p("primer")>0,Qe(e0,D0,p("color"),p("shift"),p("swap"),p("pat"));for(let{m:M}of H0)M.userData.wash=1;let W0=p("gr");Je[0].set(W0),Je[1].set(p("grR")),Mo.hold(p("float"),Je[0].tip(W0),.006),uo.set(p("edge")),po.set(p("edgeR"));let b0=p("crack"),M0=p("swap");if(U0.visible=b0>.3&&M0<.45,U0.visible){let M=M0>0?f0(M0*2.2):0;U0.position.set(z0.x-.05*0,z0.y-.3*M,.0012+.42*M+.006*M),U0.rotation.set(.5*M,.7*M,0),U0.userData.wash=1}let ce=p("primer"),xe=p("one"),G0=p("two"),y0=p("clear"),d0=d.n>4||w0>=1&&d.n===4;ut.set(d0?0:ce),pt.set(d0?0:xe),mt.set(d0?0:G0),ht.set(d0?0:y0),fo.visible=!d0&&y0>=1&&d.n===3,et[0].set(he),et[1].set(w0);let Ge=p("trow"),Ae=G0>0?mt.tip(G0):xe>0?pt.tip(xe):ut.tip(ce);wt.hold(Ge,Ae,-.004,d.calm?0:.05*Math.sin(T*9)*(ce>0?1:0));let Ce=p("clear"),_e=p("renew");Eo.hold(p("roll"),d.n>=4?et[1].tip(_e):ht.tip(Ce),-.002);let ne=p("wipe"),He={x:1.02+.2*Math.sin(ne*Math.PI*5),y:.78-.16*ne+.03*Math.cos(ne*Math.PI*10),z:0,ry:0,dir:.6*Math.cos(ne*Math.PI*5)};To.hold(p("cloth"),He,-.006),ze.visible=p("soap")>.02,ze.userData.wash=1,ze.geometry.setDrawRange(0,Math.floor(ze.geometry.index.count*p("soap")/36)*36),ko.set(p("mm3"));let A0=p("fl")*p("flT"),B0=p("flR"),h=p("fr");vt.forEach((M,S)=>M.set(Q0(A0,S/5,1.2),1,!0)),gt.forEach((M,S)=>M.set(Q0(B0,S/5,1.2),1,!0)),bt[0].visible=A0>.6,bt[1].visible=B0>.6,yt[0].set(A0<1&&p("flT")<1?1-p("flT"):0),yt[1].set(B0>=1?0:h),ho.set(L(A0*3-2)),xo.set(L(B0*3-2)),vo.set(h*L(A0*3-2)*(1-B0));for(let M of[...vt,...gt])$0(M.g,1);Ro.forEach((M,S)=>M.set(Q0(p("arrows"),S/3,.6),.05*(d.calm?0:Math.sin(T*4)**2)));let z=p("fixs");go.set(L(z*1.6)),bo.set(L(z*1.6-.3)),wo.set(L(z*1.6-.6)),yo.set(p("drain"))}let l0=(d,p,T,m,k,B)=>({yaw:d,pitch:p,w:T,h:m,at:k,tall:B}),Mt=l0(12,10,1.42,1.3,[.75,1.04,.2],{w:1.02,h:1.5}),Po={"mt-1":[["wood",-.3,-1.2,l0(24,12,1.42,1.3,[.75,1.04,.2],{w:1.06,h:1.5})],["orange",-.2,-.4,l0(14,16,1.4,1.28,[.75,1,.25],{w:1.04,h:1.5})]],"mt-2":[["set",-.2,.1,l0(20,8,1.1,.98,[.55,1.15,.1],{w:.78,h:1.2})],["joint",-.3,-.7,l0(22,8,.36,.28,[.4,1.62,0],{w:.26,h:.36})],["grout",-.4,-.3,l0(18,8,1.05,.94,[.52,1.15,.1],{w:.76,h:1.18})],["edge",-.3,-1.2,l0(-20,8,.44,.34,[.74,1.66,0],{w:.3,h:.42})]],"mt-3":[["color",-.3,-.2,l0(18,8,1.05,.94,[.5,1.15,.1],{w:.72,h:1.15})],["shift",.2,-.6,l0(8,6,.64,.5,[.4,1.72,0],{w:.46,h:.66})],["swap",-.3,-2.2,l0(14,6,.4,.31,[.42,1.62,.05],{w:.29,h:.4})]],"mt-4":[["hand",-.4,-.3,l0(-16,9,1.1,.98,[.98,1.15,.1],{w:.78,h:1.2})],["thin",-.3,-1.4,l0(-52,6,.105,.08,[.868,.72,-.006],{w:.085,h:.115})]],"mt-5":[["lines",-.4,-3.6,l0(16,7,.38,.3,[.34,.62,0],{w:.27,h:.37})],["plain",-.4,-2,l0(-14,7,.54,.42,[1.02,.7,.05],{w:.4,h:.56})],["renew",-.4,-1.6,l0(-16,9,1.1,.98,[.98,1.1,.1],{w:.78,h:1.2})]],"mt-6":[["large",-.5,-1.6,l0(10,38,1.02,.72,[.66,.05,.45],{w:.76,h:.9})],["runs",-.4,-1.2,l0(-14,30,1.02,.78,[.92,.24,.36],{w:.76,h:.95})],["slope",-.4,-.2,l0(0,40,1.1,.74,[.75,.04,.42],{w:.86,h:.95})]],"mt-7":[["under",-.4,-.6,Mt]]},me=DRTourPoints(V,()=>o.camera,()=>[o.width,o.height]),K=(d,p,T)=>me.add(d,e,p,T);return K("frame",[.75,1.8,-.03],20),K("board",[1.2,1.6,-.014],14),K("mem",[1.2,1.6,h0],14),K("tile",[.45,1.55,0],18),K("joint",[.45,1.6,-.002],10),K("edge",[S0+.004,1.7,.003],10),K("row",[.35,1.75,0],16),me.add("bad",e,[.42,1.66,.02],24),K("gline",[.45,.6,-.001],14),me.add("fresh",e,[.42,1.66,.004],24),me.add("trowel",wt.g,[0,-.14,.02],24),K("primer",[1.02,1.88,Ke],14),K("one",[1.06,1.75,Re],14),K("two",[1.12,1.66,le],14),K("clear",[1.16,1.9,Y0],14),K("thin",[.8595,.722,le],10),K("plain",[1.18,.86,Y0],14),K("renew",[1.16,1.75,Y0],14),K("bigtile",[.45,0,.47],20),K("mfloor",[1.18,0,.55],20),K("drain",[1.05,.004,.09],16),K("mem2",[1.15,.62,h0],14),K("tile7",[.4,1.55,0],14),K("micro7",[1.15,1.6,Y0],14),{update:zo,tracks:So,cameras:Po,home:Mt,spots:me,sun:()=>({dir:[-.45,.78,.72],center:[.75,1,.3],radius:1.9}),pick(d){Pe=d},get finish(){return Pe}}}Ft({make:io,stops:so});
