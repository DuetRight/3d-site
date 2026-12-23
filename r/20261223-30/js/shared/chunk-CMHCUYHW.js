import{a as Ge}from"./chunk-SMYZJJ33.js";import*as Dt from"three";import*as A from"three";import{RoomEnvironment as It}from"three/addons/RoomEnvironment.js";import{RoundedBoxGeometry as At}from"three/addons/RoundedBoxGeometry.js";var Je=o=>window.matchMedia(o).matches,Ct=new URLSearchParams(location.search);function Nt(){let o=Ct.get("q");if(o==="low"||o==="mid"||o==="high")return o;let e=Je("(max-width: 760px)"),t=Je("(pointer: coarse)"),n=navigator.hardwareConcurrency||4,r=navigator.deviceMemory||8;return n<=2||r<=2?"low":e||t||n<=4||r<=4?"mid":"high"}function tt(){document.documentElement.classList.add("no-webgl")}var Lt=.6,Gt=3840*2160;var We=class{constructor(e,t={}){this.canvas=e,this.tier=t.tier||Nt();let n=t.dprCaps||{high:2,mid:1.5,low:1};this.dprMax=n[this.tier]??1,this.dpr=Math.min(window.devicePixelRatio||1,this.dprMax);let r=new A.WebGLRenderer({canvas:e,antialias:t.antialias??this.tier!=="low",alpha:!0,powerPreference:"high-performance"});r.setPixelRatio(this.dpr),r.setClearColor(0,0),r.outputColorSpace=A.SRGBColorSpace,r.toneMapping=t.toneMapping??A.NeutralToneMapping,r.toneMappingExposure=t.exposure??1,r.shadowMap.enabled=t.shadows!==!1&&this.tier!=="low",r.shadowMap.type=A.PCFSoftShadowMap,t.shadowAutoUpdate===!1&&(r.shadowMap.autoUpdate=!1,r.shadowMap.needsUpdate=!0),t.infoAutoReset===!1&&(r.info.autoReset=!1),this.renderer=r,this.scene=new A.Scene,this.camera=new A.PerspectiveCamera(t.fov||35,1,t.near||.05,t.far||200),t.env!==!1&&(this._makeEnv(),this.scene.environmentIntensity=t.envIntensity??.55),this.updaters=[],this.visible=!0,this.pageVisible=!document.hidden,this.dirty=!0,this.running=!1,this.time=0,this.slowFrames=0,this.io=new IntersectionObserver(i=>{for(let a of i)this.visible=a.isIntersecting;this.visible&&this.invalidate()},{rootMargin:"120px"}),this.io.observe(e),this._onVisibility=()=>{this.pageVisible=!document.hidden,this.pageVisible&&this.invalidate()},document.addEventListener("visibilitychange",this._onVisibility),this.ro=new ResizeObserver(()=>this.resize()),this.ro.observe(e),this._tick=this._tick.bind(this),this.contextLost=!1,this._onLost=i=>this._lost(i),this._onRestored=()=>this._back(),e.addEventListener("webglcontextlost",this._onLost,!1),e.addEventListener("webglcontextrestored",this._onRestored,!1),this.resize()}_makeEnv(){let e=new A.PMREMGenerator(this.renderer);this._envRT=e.fromScene(new It,.04),this.scene.environment=this._envRT.texture,e.dispose()}_lost(e){if(this.disposed||(e&&e.preventDefault&&e.preventDefault(),this.contextLost))return;this.contextLost=!0,this.running=!1;let t=this.canvas.closest(".stage"),n=this.canvas.closest(".stage-section"),r=window.DR,i=!!(t&&r&&r.useStills&&document.body&&document.body.classList.contains("v2")&&this.canvas.classList.contains("stage-canvas"));if(i||console.warn("[kit] WebGL context lost: the 3D stopped, showing the still picture instead"),this._lostUI=null,t&&r&&r.useStills){let a=i?this.degraded>=2:t.classList.contains("use-stills");r.useStills(t);let c=t.querySelector(".stage-still");c&&c.hidden&&c.getAttribute("src")&&(c.hidden=!1),this._lostUI={st:t,had:a}}else if(n){let a=n.classList.contains("ctx-lost");n.classList.add("ctx-lost"),this._lostUI={sec:n,had:a}}else tt(),this._lostUI={doc:!0}}_back(){if(this.disposed||!this.contextLost)return;try{this._envRT&&this._makeEnv(),this._restored()}catch(n){console.warn("[kit] the WebGL context came back but the scene could not be rebuilt; the still stays",n);return}this.contextLost=!1;let e=this._lostUI||{};this._lostUI=null;let t=document.documentElement;if(e.st&&!e.had){e.st.classList.remove("use-stills");let n=e.st.querySelector(".stage-still");n&&!t.classList.contains("no-webgl")&&(n.hidden=!0),document.querySelector(".stage.use-stills")||t.classList.remove("dr-stills")}e.sec&&!e.had&&e.sec.classList.remove("ctx-lost"),e.doc&&t.classList.remove("no-webgl"),this.resize()}_restored(){}resize(){let e=Math.max(1,this.canvas.clientWidth),t=Math.max(1,this.canvas.clientHeight);if(!this.dprFixed){let n=Math.max(1,Math.sqrt(Gt/(e*t))),r=Math.min(this.dprWant??this.dpr,n);this.dprWant===void 0&&(this.dprWant=this.dpr),Math.abs(r-this.dpr)>.01&&(this.dpr=r,this.renderer.setPixelRatio(r))}this.renderer.setSize(e,t,!1),this.width=e,this.height=t,this._sized(e,t),this.camera.aspect=e/t,this.camera.updateProjectionMatrix(),this.onResize&&this.onResize(e,t),this.invalidate()}_sized(){}draw(){this.renderer.render(this.scene,this.camera)}onFrame(e){return this.updaters.push(e),()=>{let t=this.updaters.indexOf(e);t>=0&&this.updaters.splice(t,1)}}dispose(){this.disposed||(this.disposed=!0,this.canvas.removeEventListener("webglcontextlost",this._onLost,!1),this.canvas.removeEventListener("webglcontextrestored",this._onRestored,!1),this.io.disconnect(),this.ro.disconnect(),document.removeEventListener("visibilitychange",this._onVisibility),this.updaters.length=0,this.onResize=null,this.renderer.dispose())}invalidate(){this.dirty=!0,!this.running&&this.visible&&this.pageVisible&&!this.disposed&&!this.contextLost&&(this.running=!0,this.last=performance.now(),requestAnimationFrame(this._tick))}_tick(e){if(!this.visible||!this.pageVisible||this.disposed||this.contextLost){this.running=!1;return}let t=Math.min(.05,Math.max(1e-4,(e-this.last)/1e3)),n=t*Lt;this.last=e,this.time+=n;let r=!1;for(let i of this.updaters)i(n,this.time)&&(r=!0);if(this.disposed){this.running=!1;return}(r||this.dirty)&&(this.draw(),this.dirty=!1,this._adapt(t,r)),r?requestAnimationFrame(this._tick):this.running=!1}renderNow(e=90){if(!(this.contextLost||this.disposed)){for(let t=0;t<e;t++){this.time+=1/60;for(let n of this.updaters)n(1/60,this.time)}this.draw(),this.dirty=!1}}_adapt(e,t){t&&(e>1/38?this.slowFrames++:this.slowFrames=Math.max(0,this.slowFrames-1),this.slowFrames>45&&this.dpr>1&&(this.dpr=Math.max(1,this.dpr-.25),this.dprWant=this.dpr,this.renderer.setPixelRatio(this.dpr),this.renderer.setSize(this.width,this.height,!1),this._sized(this.width,this.height),this.slowFrames=0))}},et=new Map;function Do(o,e,t,n=.015,r=3){let i=Math.max(5e-4,Math.min(n,Math.min(o,e,t)/2-5e-4)),a=[o,e,t,i,r].map(f=>+(+f).toFixed(4)).join(","),c=et.get(a);return c||(c=new At(o,e,t,r,i),et.set(a,c)),c}var Io=new A.TextureLoader;import*as s from"three";var ue=o=>new s.Vector3((o>>16&255)/255,(o>>8&255)/255,(o&255)/255),V={uNoise:{value:null},uRes:{value:new s.Vector2(2,2)},uDpr:{value:1},uDirect:{value:0},uPaper:{value:ue(16776698)},uInk:{value:ue(2894638)},uInkAlpha:{value:.7},uLightDir:{value:new s.Vector3(-.25,.85,.46).normalize()},uGlaze1:{value:new s.Vector3(.905,.915,.91)},uGlaze2:{value:new s.Vector3(.87,.89,.9)},uGlazeS:{value:new s.Vector3(.76,.8,.82)},uSkyTint:{value:new s.Vector3(.965,.99,1)},uGroundTint:{value:new s.Vector3(1,.985,.94)},uHazeColor:{value:ue(15133927)},uHaze:{value:new s.Vector2(15,60)},uGrain:{value:.012},uDeckle:{value:new s.Vector4(14,14,14,14)},uDeckleShape:{value:new s.Vector4(26,80,5,1)},uWashAll:{value:1},uWashSweep:{value:.6},uSunInv:{value:1/18},uMist:{value:new s.Vector3(9,10,1)}},Me=`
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
`,at=`
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;function nt(){let o=new s.BufferGeometry;return o.setAttribute("position",new s.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),o}var Wt=`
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
`;function Ft(o,e=256){let t=new s.WebGLRenderTarget(e,e,{type:s.UnsignedByteType,format:s.RGBAFormat,depthBuffer:!1,wrapS:s.RepeatWrapping,wrapT:s.RepeatWrapping,minFilter:s.LinearMipmapLinearFilter,magFilter:s.LinearFilter,generateMipmaps:!0});return it(o,t)}function it(o,e){let t=new s.ShaderMaterial({vertexShader:at,fragmentShader:Wt,depthTest:!1,depthWrite:!1,blending:s.NoBlending}),n=new s.Scene,r=new s.Mesh(nt(),t);r.frustumCulled=!1,n.add(r);let i=o.getRenderTarget();return o.setRenderTarget(e),o.render(n,new s.Camera),o.setRenderTarget(i),t.dispose(),r.geometry.dispose(),e}var Ie={mrt:!1,direct:!1},Fe=new Set,qe=30;function st(o){let e=Ie.mrt?1:void 0;o.defines.NPR_MRT!==e&&(e?o.defines.NPR_MRT=1:delete o.defines.NPR_MRT,o.needsUpdate=!0)}function ke(o){return o.defines||(o.defines={}),Fe.has(o)||(Fe.add(o),o.addEventListener("dispose",()=>Fe.delete(o))),st(o),o.toneMapped=!1,o}function Ut(){for(let o of Fe)st(o)}var Vt=`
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
`,Ot=`
#include <common>
#include <packing>
uniform bool receiveShadow;
#include <shadowmap_pars_fragment>
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${Me}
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
`,Bt=0,Be=new WeakMap;function qt(o){let e=o.userData.nprSeed;if(e&&typeof e.x=="number"&&typeof e.y=="number"&&typeof e.z=="number")return e;let t=Be.get(o);return t||(t=new s.Vector3().setFromMatrixPosition(o.matrixWorld),Be.set(o,t)),t}function lt(o){return o.updateWorldMatrix(!0,!0),o.traverse(e=>{e.isMesh&&Be.set(e,new s.Vector3().setFromMatrixPosition(e.matrixWorld))}),o}function jt(o){let e=o.userData.nprBorder;if(e===void 0){let t=o.type;e=t==="BoxGeometry"||t==="PlaneGeometry"||t==="RoundedBoxGeometry"?3:t==="CylinderGeometry"||t==="ConeGeometry"?2:0,o.userData.nprBorder=e}return e}function Xt(o){o.premultiplyAlpha&&o.colorSpace===s.NoColorSpace||(o.premultiplyAlpha=!0,o.colorSpace=s.NoColorSpace,o.image&&(o.needsUpdate=!0))}function Te(o,e={}){let t=e.map||null,n=!!(t&&e.mapAlpha),r=!!e.transparent||e.opacity!==void 0&&e.opacity<1||!!e.ground||n,i={};r&&(i.NPR_BLEND=1),t&&(i.NPR_MAP=1,n?(i.NPR_MAP_ALPHA=1,Xt(t)):t.colorSpace===s.SRGBColorSpace&&(i.NPR_MAP_SRGB=1)),e.partId&&(i.NPR_PART_ID=1),e.tint==="linear"&&(i.NPR_TINT_LINEAR=1),e.flat&&(i.NPR_FLAT=1),e.mist&&(i.NPR_MIST=1);let a=e.hatch||null,c;if(e.edge)c=new s.Vector4(e.edge[0],e.edge[1]??1,e.edge[2]??1,0);else{let H=e.lowEdge??(r?0:1.2),p=Array.isArray(H)?H:[H*1.35,1,1];c=H?new s.Vector4(p[0],p[1]??1,p[2]??1,1):new s.Vector4(0,0,0,0)}let f=e.mapRepeat?[e.mapRepeat[0],e.mapRepeat[1],0,0]:t?[t.repeat.x,t.repeat.y,t.offset.x,t.offset.y]:[1,1,0,0],d=e.bands||[.19,.4],v={...s.UniformsUtils.clone(s.UniformsLib.lights),...V,uColor:{value:ue(o)},uOpacity:{value:e.opacity??1},uMap:{value:t},uMapXf:{value:new s.Vector4(...f)},uTex:{value:new s.Vector4(e.gran??.6,e.mottle??.6,e.pool??.7,e.gaps??.5)},uTex2:{value:new s.Vector4(e.scale??.5,e.settle??.5,e.bleed??.6,e.haze??1)},uStreak:{value:new s.Vector2(...e.streak||[1,1])},uDrip:{value:new s.Vector2(...e.drip||[.37,.37])},uShade:{value:new s.Vector4(d[0],d[1],e.soft??.03,e.cast??1)},uShadowWob:{value:e.shadowWob??.1},uInkW:{value:e.ink??1},uGlow:{value:e.glow?new s.Vector4(...ue(e.glow[0]).toArray(),e.glow[1]):new s.Vector4(0,0,0,0)},uWash:{value:e.wash??1},uBorder:{value:new s.Vector2(1,1)},uEdge:{value:c},uErode:{value:e.erode??0},uGround:{value:e.ground?new s.Vector4(e.ground[0],e.ground[1],1,e.ground[2]??.1):new s.Vector4(1,1,0,.1)},uGroundWob:{value:e.groundWobble??.5},uGroundCut:{value:new s.Vector3(9,1,0)},uHatchA:{value:new s.Vector3(...a?a.axis:[0,0,0])},uHatchB:{value:new s.Vector3(...a&&a.axis2?a.axis2:[0,0,0])},uHatch:{value:a?new s.Vector4(a.perUnit??8,a.alpha??.3,a.width??.9,a.wobble??.25):new s.Vector4(0,0,0,0)},uHatchUv:{value:new s.Vector4(...e.hatchUv||[0,0,0,.8])},uSheen:{value:e.sheen??0},uRim:{value:new s.Vector2(...e.rim||[0,0])},uId:{value:e.id!==void 0?e.id*.6180339:++Bt*.6180339},uIdHash:{value:e.id!==void 0?0:1},uSeed:{value:new s.Vector3}},u=new s.ShaderMaterial({uniforms:v,defines:i,vertexShader:Vt,fragmentShader:Ot,lights:!0,transparent:r,depthWrite:e.depthWrite??!r,side:e.side??s.FrontSide,vertexColors:!!e.vertexColors});r&&u.side===s.DoubleSide&&(u.forceSinglePass=!0),e.polygonOffset&&(u.polygonOffset=!0,u.polygonOffsetFactor=-2,u.polygonOffsetUnits=-2),u.userData.npr=!0;let x=v.uWash.value,D=e.border===void 0?-1:e.border===!0?3:e.border===!1?0:e.border,y=v.uIdHash.value>0,M=3;return u.onBeforeRender=function(H,p,W,E,F){let T=F.userData.wash??x,k=D>=0?D:jt(E),X=this.uniforms,R=X.uSeed.value,J=y?qt(F):R;(X.uWash.value!==T||M!==k||R.x!==J.x||R.y!==J.y||R.z!==J.z)&&(X.uWash.value=T,M=k,X.uBorder.value.set(k&1,k>>1&1),R.set(J.x,J.y,J.z),this.uniformsNeedUpdate=!0)},ke(u)}function ct(o,e){o.traverse(t=>{t.isMesh&&(t.userData.wash=e)})}function Co(o={}){let{color:e=10205878,...t}=o;return Te(e,{opacity:.2,transparent:!0,edge:[3.2,1,1.2],rim:[12,.45],sheen:.5,mottle:.9,gran:.3,scale:.8,streak:[2,.5],pool:1,gaps:0,cast:.4,...t})}function ut(o,e=1,t=1,n={}){let{alpha:r=!0,color:i=16777215,order:a=4,...c}=n,f=Te(i,{map:o,mapAlpha:r,ink:0,pool:0,gaps:0,gran:.5,mottle:.3,scale:.6,settle:0,bleed:.3,lowEdge:0,polygonOffset:!0,...c}),d=new s.Mesh(new s.PlaneGeometry(e,t),f);return d.receiveShadow=!0,d.renderOrder=a,d}var $t={microcement:{color:12168598,mottle:1.3,gran:.8,scale:.3,streak:[1,.5],drip:[2.3,.3],pool:.8,gaps:.5,settle:1.1,bleed:1.5},floorTile:{color:14275266,mottle:.8,gran:.6,scale:.4,pool:.6,gaps:.4,settle:0,hatch:{axis:[1,0,0],axis2:[0,0,1],perUnit:1/.6,alpha:.3,width:.8,wobble:.02}},oak:{color:11831890,mottle:1,gran:.6,scale:.9,streak:[.3,2.6],drip:[.25,1.4],pool:.8,gaps:.5,hatch:{axis:[0,1,0],perUnit:22,alpha:.2,width:.7,wobble:1.6}},stone:{color:13617079,mottle:.8,gran:.8,scale:.8,pool:.6,gaps:.6},black:{color:4012600,mottle:.6,gran:.5,scale:2,pool:.3,gaps:.4},mirror:{color:13227730,mottle:1.2,gran:.4,scale:.9,streak:[2.4,.5],pool:.7,gaps:.2,bleed:1.6,settle:.4,ink:.6},teal:{color:3108210,mottle:1.3,gran:1,scale:1,pool:1,gaps:.9,settle:0,bleed:1.2},tealSmall:{color:2842467,mottle:.9,gran:.8,scale:3,pool:.4,gaps:.6},lamp:{color:16509368,glow:[16309399,.9],gran:.2,mottle:.2},litWindow:{color:16172131,glow:[15906640,.75],gran:.5,mottle:1,scale:1.5,haze:.2,pool:.8},siding:{color:10196365,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,1,0],perUnit:5.2,alpha:.42,width:.7,wobble:.14}},roof:{color:9078143,mottle:1.2,gran:.8,scale:.4,streak:[.4,1.8],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,0,1],perUnit:3.6,alpha:.36,width:.7,wobble:.1}},trim:{color:15986916,mottle:.9,gran:.8,scale:.9,pool:.7,gaps:.7,haze:.4},porcelain:{color:16184558,mottle:.5,gran:.4,scale:1.4,pool:.5,gaps:.2,bleed:.5,settle:.8},almond:{color:15129282,mottle:.8,gran:.6,scale:1.2,pool:.6,gaps:.3,bleed:.8,settle:.8},chrome:{color:12963793,mottle:1,gran:.3,scale:2.4,streak:[2.2,.5],pool:.4,gaps:.6,bleed:1.4},brass:{color:12885066,mottle:.9,gran:.5,scale:2.4,pool:.4,gaps:.4,bleed:1},lumber:{color:14928022,mottle:.9,gran:.6,scale:1.2,streak:[.3,2.6],drip:[.25,1.4],pool:.7,gaps:.5,hatch:{axis:[1,0,1],perUnit:26,alpha:.14,width:.6,wobble:1.8}},backer:{color:11907752,mottle:1,gran:1,scale:.6,pool:.6,gaps:.5},membrane:{color:15633221,mottle:1.2,gran:.9,scale:.7,streak:[1,.5],pool:.8,gaps:.5,bleed:1},grout:{color:13221038,mottle:.7,gran:.9,scale:.8,pool:.3,gaps:.2},wallTile:{color:15260108,mottle:.7,gran:.5,scale:2.2,pool:.9,gaps:.3,settle:.6,ink:.45},pex:{color:13780282,mottle:.6,gran:.4,scale:3,pool:0,gaps:0},leaf:{color:8231548,mottle:1.2,gran:.8,scale:6,pool:0,gaps:0,bleed:1.6,ink:.5},fabric:{color:3108210,mottle:1.3,gran:1,scale:2.4,pool:.8,gaps:.6,settle:.6,bleed:1.2},skin:{color:14198402,mottle:.7,gran:.4,scale:3,pool:0,gaps:0,bleed:.8,soft:.06},cloth:{color:3356218,mottle:1,gran:.7,scale:2.6,pool:0,gaps:.3,bleed:1,soft:.05},fur:{color:15855076,mottle:.9,gran:.9,scale:4,pool:0,gaps:0,bleed:.8,soft:.07},vanPaint:{color:8224900,mottle:1.1,gran:.6,scale:.45,streak:[2.2,.6],drip:[.4,.9],pool:0,gaps:0,settle:.6,bleed:1.2},darkSiding:{color:3882303,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.6,hatch:{axis:[1,0,1],perUnit:4.2,alpha:.5,width:.8,wobble:.1}},rubber:{color:3092015,mottle:.7,gran:.7,scale:2,pool:0,gaps:.3},lawn:{color:10135672,mottle:1.2,gran:.9,scale:.25,pool:0,gaps:.2,bleed:1.4}};function dt(o,e={}){let t=$t[o];if(!t)throw new Error(`npr.surface: no surface called "${o}"`);let{color:n,...r}={...t,...e};return Te(n,r)}var No=new s.Color;function ft(o,e,t=.7){let n=new s.ShaderMaterial({uniforms:{...V,uColor:{value:ue(o)},uOpacity:{value:t},uWash:{value:1}},defines:{},transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2,vertexShader:"varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",fragmentShader:`
      #ifdef NPR_MRT
      layout(location = 1) out highp vec4 gInk;
      #endif
      ${Me}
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
      }`});n.onBeforeRender=function(i,a,c,f,d){let v=d.userData.wash??1;this.uniforms.uWash.value!==v&&(this.uniforms.uWash.value=v,this.uniformsNeedUpdate=!0)},ke(n);let r=new s.Mesh(new s.PlaneGeometry(e*2,e*2),n);return r.renderOrder=5,r}var Yt=`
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
`,Zt=`
${Me}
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
`,ot=new WeakMap;function Kt(o){if(ot.has(o))return;let e=o.attributes.position,t=o.attributes.normal,n=new Map,r=a=>`${Math.round(e.getX(a)*1e4)},${Math.round(e.getY(a)*1e4)},${Math.round(e.getZ(a)*1e4)}`;for(let a=0;a<e.count;a++){let c=r(a),f=n.get(c)||[0,0,0];f[0]+=t.getX(a),f[1]+=t.getY(a),f[2]+=t.getZ(a),n.set(c,f)}let i=new Float32Array(e.count*3);for(let a=0;a<e.count;a++){let c=n.get(r(a)),f=Math.hypot(c[0],c[1],c[2])||1;i[a*3]=c[0]/f,i[a*3+1]=c[1]/f,i[a*3+2]=c[2]/f}o.setAttribute("nprN",new s.BufferAttribute(i,3)),ot.set(o,!0)}var rt=new Map;function Qt(o){let e=Math.round(o*100),t=rt.get(e);return t||(t=new s.ShaderMaterial({uniforms:{...V,uHullW:{value:e/100}},defines:{NPR_SMOOTHN:1},vertexShader:Yt,fragmentShader:Zt,side:s.BackSide}),ke(t),rt.set(e,t)),t}function Lo(o,e=1.5){Kt(o.geometry);let t=Qt(e),n;return o.isInstancedMesh?(n=new s.InstancedMesh(o.geometry,t,o.count),n.instanceMatrix=o.instanceMatrix):n=new s.Mesh(o.geometry,t),n.castShadow=!1,n.receiveShadow=!1,n.userData.nprHull=!0,n.layers.set(qe),o.add(n),n}var Jt=`
uniform sampler2D tColor;
uniform sampler2D tInk;
#ifdef NPR_DEPTH_EDGES
uniform sampler2D tDepth;
uniform vec2 uNearFar;
#endif
${Me}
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
`,Ue=class{constructor(e,t={}){if(this.renderer=e,this.mode=t.mode||"post",this.samples=t.samples??0,this.depthEdges=!!t.depthEdges,Ie.direct=this.mode!=="post",this.mode==="post"&&!Ie.mrt&&(Ie.mrt=!0,Ut()),this.noiseRT=Ft(e,256),this.noise=this.noiseRT.texture,V.uNoise.value=this.noise,V.uDirect.value=Ie.direct?1:0,this.look={deckle:new s.Vector4(14,14,14,14),deckleShape:new s.Vector4(26,80,5,1),deckleScale:!0,washAll:1,lightDir:new s.Vector3(-.25,.85,.46).normalize()},this.deckleK=1,this.rt=null,this.clearInk=new Float32Array([.5,.5,0,0]),this.paperClear=new s.Color,this.size=new s.Vector2(2,2),this.dpr=1,this.line=[t.lineWidth??1.15,t.wobble??1.5],this.mode==="post"){this.mat=new s.ShaderMaterial({uniforms:{...V,tColor:{value:null},tInk:{value:null},tDepth:{value:null},uNearFar:{value:new s.Vector2(.1,100)},uLine:{value:new s.Vector4(this.line[0],this.line[1],t.lifts??.7,t.crease??.72)},uPost:{value:new s.Vector4(t.pooling??.16,t.poolRadius??2.6,t.colorWobble??.6,1)}},defines:this.depthEdges?{NPR_DEPTH_EDGES:1}:{},vertexShader:at,fragmentShader:Jt,depthTest:!1,depthWrite:!1,blending:s.NoBlending}),this.mat.toneMapped=!1,this.fsScene=new s.Scene;let n=new s.Mesh(nt(),this.mat);n.frustumCulled=!1,this.fsScene.add(n),this.fsCam=new s.Camera}}setSize(e,t,n,r){if(this.size.set(e,t),this.dpr=n,V.uRes.value.set(e,t),V.uDpr.value=n,r&&(this.deckleK=Math.min(1,Math.max(.4,r/820))),this.mode!=="post")return;if(r){let a=Math.min(1,Math.max(.72,r/820)),c=this.mat.uniforms.uLine.value;c.x=this.line[0]*a,c.y=this.line[1]*a}this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose());let i=this.depthEdges?new s.DepthTexture(e,t):null;this.rt=new s.WebGLRenderTarget(e,t,{count:2,samples:this.samples,depthBuffer:!0,depthTexture:i,type:s.UnsignedByteType,format:s.RGBAFormat,minFilter:s.LinearFilter,magFilter:s.LinearFilter,generateMipmaps:!1}),this.mat.uniforms.tColor.value=this.rt.textures[0],this.mat.uniforms.tInk.value=this.rt.textures[1],this.mat.uniforms.tDepth.value=i}setInk(e){this.mat&&(this.mat.uniforms.uPost.value.w=e)}setPooling(e){this.mat&&(this.mat.uniforms.uPost.value.x=e)}render(e,t,n){let r=this.renderer;V.uNoise.value=this.noise,V.uRes.value.copy(this.size),V.uDpr.value=this.dpr,V.uDirect.value=this.mode==="post"?0:1;let i=this.look,a=i.deckleScale?this.deckleK:1;if(V.uDeckle.value.copy(i.deckle),V.uDeckleShape.value.set(i.deckleShape.x*a,i.deckleShape.y*a,i.deckleShape.z,i.deckleShape.w),V.uWashAll.value=i.washAll,V.uLightDir.value.copy(i.lightDir),r.info.reset(),r.autoClear=!1,this.mode==="post"){let c=V.uPaper.value;this.paperClear.setRGB(c.x,c.y,c.z),r.setRenderTarget(this.rt),r.setClearColor(this.paperClear,1),r.clear(!0,!0,!1);let f=r.getContext();f.clearBufferfv(f.COLOR,1,this.clearInk),r.render(e,t),r.setRenderTarget(null),r.setClearColor(0,0),r.clear(!0,!0,!1),this.mat.uniforms.uNearFar.value.set(t.near,t.far),r.render(this.fsScene,this.fsCam)}else r.setRenderTarget(null),r.setClearColor(0,0),r.clear(!0,!0,!1),r.render(e,t);n&&n.children.length&&(r.clearDepth(),r.render(n,t))}restore(){this.noiseRT&&it(this.renderer,this.noiseRT)}dispose(){this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose(),this.rt=null),this.noiseRT&&(this.noiseRT.dispose(),this.noiseRT=null),V.uNoise.value===this.noise&&(V.uNoise.value=null),this.mat&&(this.mat.dispose(),this.fsScene.children[0].geometry.dispose(),this.mat=null)}};var Ae=new URLSearchParams(location.search);var je=new A.Vector2,Ve=class extends We{constructor(e,t={}){super(e,{fov:24,near:1,far:400,...t,env:!1,antialias:!1,toneMapping:A.NoToneMapping,shadowAutoUpdate:!1,infoAutoReset:!1,dprCaps:t.dprCaps||{high:2,mid:2,low:1}}),Ae.has("dpr")&&(this.dpr=parseFloat(Ae.get("dpr"))||1,this.dprFixed=!0,this.renderer.setPixelRatio(this.dpr)),Ae.get("shadows")==="0"&&(this.renderer.shadowMap.enabled=!1),this.path=t.path||Ae.get("path")||(this.tier==="low"?"direct":"post"),this.path==="direct"&&this.camera.layers.enable(qe),this.overlay=new A.Scene,this.pipe=new Ue(this.renderer,{mode:this.path,depthEdges:t.depthEdges??this.tier==="high",pooling:t.pooling??.5,...t.pipeline||{}}),this.look=this.pipe.look,this._before=[],this._cleanup=[],this.frames=0,this.degraded=0,this._glSeen=new Set,this._glPrograms=-1,this._glAlways=Ae.get("glcheck")==="1",pt&&pt.push(this),this.sun=new A.DirectionalLight(16777215,1),this.sun.castShadow=this.renderer.shadowMap.enabled;let n=this.tier==="high"?1024:512;this.sun.shadow.mapSize.set(n,n),this.scene.add(this.sun,this.sun.target),this.setSun(t.sun||{}),this.resize()}setSun({dir:e,radius:t=9,center:n=[0,0,0]}={}){e&&this.look.lightDir.set(e[0],e[1],e[2]).normalize();let r=this.look.lightDir,i=this.sun;i.target.position.set(n[0],n[1],n[2]),i.position.copy(i.target.position).addScaledVector(r,t*1.6+2);let a=i.shadow.camera;a.left=-t,a.right=t,a.top=t,a.bottom=-t,a.near=.5,a.far=t*3.4+6,a.updateProjectionMatrix(),i.shadow.bias=-.0012,i.shadow.normalBias=Math.max(.03,3.2*t/i.shadow.mapSize.x),i.target.updateMatrixWorld(),i.updateMatrixWorld(),this.sunRadius=t,V.uSunInv.value=1/(2*t),this.shadowsDirty()}shadowsDirty(){this.renderer.shadowMap.needsUpdate=!0,this.invalidate()}beforeDraw(e){return this._before.push(e),()=>{let t=this._before.indexOf(e);t>=0&&this._before.splice(t,1)}}onDispose(e){return this._cleanup.push(e),e}dispose(){if(!this.disposed){for(let e of this._cleanup.splice(0))try{e()}catch(t){console.warn(t)}this._before.length=0,this.onDrawn=null,this.pipe.dispose(),this.sun.shadow&&this.sun.shadow.dispose(),super.dispose();try{this.renderer.forceContextLoss()}catch{}}}_restored(){this.pipe.restore(),this.renderer.shadowMap.needsUpdate=!0,this._glPrograms=-1}_sized(e,t){this.pipe&&(this.renderer.getDrawingBufferSize(je),this.pipe.setSize(je.x,je.y,this.dpr,Math.min(e,t)))}draw(){if(this.disposed)return;V.uSunInv.value=1/(2*this.sunRadius);for(let r of this._before)r(this.camera);let e=this.renderer.shadowMap,t=e.enabled&&e.needsUpdate;this.pipe.render(this.scene,this.camera,this.overlay);let n=this.renderer.info.render;t?(this.shadowCalls=n.calls,this._recount||(this._recount=!0,setTimeout(()=>{this._recount=!1,this.invalidate()},0))):(this.calls=n.calls,this.tris=n.triangles),this.frames++,this._glCheck(),this.onDrawn&&this.onDrawn()}_glCheck(){let e=this.renderer.info.programs?this.renderer.info.programs.length:0;if(!this._glAlways&&this.frames>3&&e===this._glPrograms)return;this._glPrograms=e;let t=this.renderer.getContext();for(let n=0;n<4;n++){let r=t.getError();if(r===t.NO_ERROR||r===t.CONTEXT_LOST_WEBGL)break;if(this._glSeen.has(r))continue;this._glSeen.add(r);let i=r===t.INVALID_OPERATION?"INVALID_OPERATION":r===t.INVALID_VALUE?"INVALID_VALUE":r===t.INVALID_ENUM?"INVALID_ENUM":r===t.INVALID_FRAMEBUFFER_OPERATION?"INVALID_FRAMEBUFFER_OPERATION":r===t.OUT_OF_MEMORY?"OUT_OF_MEMORY":"0x"+r.toString(16);console.error(`[npr] WebGL error ${i} while drawing this stage (${this.path==="post"?"paper pass":"direct"}). The usual cause: a material in stage.scene that does not come from js/npr.js or js/world.js. See v2/notes/engine.md, 3.1.`)}}_adapt(e,t){super._adapt(e,t),t&&this.dpr<=1&&this.slowFrames>45&&this.degraded<2&&(this.slowFrames=0,this.degraded++,this.degraded===1?this.pipe.setPooling(0):(this.renderer.shadowMap.enabled=!1,this.sun.castShadow=!1))}toScreen(e,t={}){let n=eo.copy(e).project(this.camera);return t.x=(n.x*.5+.5)*this.width,t.y=(.5-n.y*.5)*this.height,t.z=n.z<1?1:-1,t}},eo=new A.Vector3;var pt=null;import*as se from"three";import{RoundedBoxGeometry as Ro}from"three/addons/RoundedBoxGeometry.js";import*as l from"three";var yt=1600/687,to=.795,oo=16776435,ro=new l.TextureLoader;function ao(o,e,t){let n=ro.load(o,e,void 0,t);return n.colorSpace=l.NoColorSpace,n.anisotropy=4,n.generateMipmaps=!0,n.minFilter=l.LinearMipmapLinearFilter,n}var no=`
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${Me}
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
`;function ht(o,e={}){let t=e.key===!1?null:e.key||[.5,.93],n=[0,1,2].map(a=>new l.Vector4(...e.solid&&e.solid[a]||[2,2,2,2])),r=new l.ShaderMaterial({uniforms:{...V,uArt:{value:o},uRect:{value:new l.Vector4(...e.rect||[0,0,1,1])},uKey:{value:new l.Vector4(t?t[0]:0,t?t[1]:1,t?1:0,e.glaze===!1?0:1)},uPale:{value:new l.Vector4(...e.pale||[2,2,2,2])},uPaleKey:{value:new l.Vector3(...e.paleKey||[.27,.4],e.pale?1:0)},uGate:{value:new l.Vector4(...e.clearAbove||[-1,.01],...e.solidBelow||[3,.01])},uSolid:{value:n},uFeather:{value:new l.Vector4(...e.feather||[0,0,0,0])},uFx:{value:new l.Vector4(e.opacity??1,e.fade??0,e.final?1:0,e.wobble??.04)},uArtPaper:{value:ue(e.paper??oo)}},defines:{},vertexShader:"varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",fragmentShader:no,transparent:!0,premultipliedAlpha:!0,depthWrite:!1,depthTest:!e.final});r.toneMapped=!1,e.final||ke(r);let i=new l.Mesh(wt(),r);return i.userData.piece={rect:e.rect||[0,0,1,1],dist:e.dist??30,grow:e.grow??1,shift:e.shift||[0,0],feather:e.feather||[0,0,0,0]},i.renderOrder=e.order??-20,i.frustumCulled=!1,i}var mt=null;function wt(){return mt||(mt=new l.PlaneGeometry(1,1))}function io(o,e,t={}){let n=t.aspect??yt,r=2*Math.max(t.cover??1.08,(t.minHeight??.5)*n/o),i=r*o/n,a=t.focusU??.5,c=t.focusX??0;return{x0:c-a*r,yTop:e+(t.horizonV??to)*i,w:r,h:i,horizonNdc:e,focusX:c}}var so=new l.Vector3;var Ne=new l.Quaternion,Et=new l.Vector3;function vt(o,e,t,n,r,i,a){let c=e.projectionMatrix.elements;o.position.set(a*(t+c[8])/c[0],a*(n+c[9])/c[5],-a).applyMatrix4(e.matrixWorld),e.matrixWorld.decompose(so,Ne,Et),o.quaternion.copy(Ne),o.scale.set(2*r*a/c[0],2*i*a/c[5],1),o.updateMatrixWorld()}function lo(o,e,t,n,r=.04,i=0){let a=o.userData.piece.rect,c=n*((a[2]-a[0])*yt)/(a[3]-a[1]);return o.position.set(e,i+n/2-r,t),o.quaternion.identity(),o.scale.set(c,n,1),o.userData.stand=!0,o}function co(o,e={}){let t=Rt(e.seed??7),n=e.y??0,r=[],i=[],a=[],c=[];for(let u of o){let x=u.n??3+Math.floor(t()*4);for(let D=0;D<x;D++){let y=(x>1?D/(x-1)-.5:0)*1.5+(t()-.5)*.5,M=u.s*(.55+t()*.75),H=u.x+(t()-.5)*u.s*.4,p=u.z+(t()-.5)*u.s*.3,W=3,E=r.length/3;for(let F=0;F<=W;F++){let T=F/W,k=H+Math.sin(y)*M*T*T*.9,X=n+M*T*(1-.3*T*Math.abs(y));r.push(k,X,p,k,X,p),i.push(-1,1),a.push(T,T)}for(let F=0;F<W;F++){let T=E+F*2;c.push(T,T+1,T+2,T+1,T+3,T+2)}}}let f=new l.BufferGeometry;f.setAttribute("position",new l.Float32BufferAttribute(r,3)),f.setAttribute("aSide",new l.Float32BufferAttribute(i,1)),f.setAttribute("aT",new l.Float32BufferAttribute(a,1)),f.setIndex(c);let d=new l.ShaderMaterial({uniforms:{...V,uColor:{value:ue(e.color??3883060)},uOpacity:{value:e.opacity??.6},uWidth:{value:e.width??1.5},uFade:bt},defines:{},transparent:!0,depthWrite:!1,side:l.DoubleSide,vertexShader:`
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
      ${Me}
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
      }`});ke(d);let v=new l.Mesh(f,d);return v.frustumCulled=!1,v.renderOrder=e.order??-6,v}var bt={value:new l.Vector2(16,36)};function uo(o,e={}){let t=new l.ShaderMaterial({uniforms:{...V,uColor:{value:ue(e.color??5200453)},uOpacity:{value:e.opacity??.45}},defines:{},transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1,vertexShader:`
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
      ${Me}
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
      }`});ke(t);let n=new l.PlaneGeometry(2,2);n.rotateX(-Math.PI/2);let r=new l.InstancedMesh(n,t,o.length),i=new l.Matrix4,a=new l.Quaternion,c=new l.Vector3(0,1,0);return o.forEach((f,d)=>{a.setFromAxisAngle(c,f.rot??0),i.compose(new l.Vector3(f.x,(e.y??0)+.015,f.z),a,new l.Vector3(f.r*(f.sx??1),1,f.r)),r.setMatrixAt(d,i)}),r.instanceMatrix.needsUpdate=!0,r.frustumCulled=!1,r.renderOrder=e.order??-7,r}function fo(o={}){let e=new l.PlaneGeometry(2.5,2.5,1,1);e.rotateX(-Math.PI/2);let t=Te(o.color??10132338,{ground:[1,1,o.soft??.08],ink:0,gran:.9,mottle:1,pool:0,gaps:.2,scale:o.scale??.07,streak:[1,2],settle:0,bleed:1.2,haze:.5,cast:1,opacity:o.opacity??.96,lowEdge:0,border:0,groundWobble:o.wobble??.36});t.polygonOffset=!0,t.polygonOffsetFactor=2,t.polygonOffsetUnits=2;let n=new l.Mesh(e,t);return n.scale.set(o.rx??16,1,o.rz??14),n.userData.nprSeed={x:0,y:0,z:0},n.receiveShadow=!0,n.renderOrder=o.order??-35,n.frustumCulled=!1,n}var Ce=new l.Vector3,xe=new l.Vector3,Oe=new l.Vector3;function po(o,e,t,n={}){let r=e.projectionMatrix.elements,i=n.y??0;e.matrixWorld.decompose(Oe,Ne,Et),xe.set(0,0,-1).applyQuaternion(Ne),xe.y=0,xe.lengthSq()<1e-6?xe.set(0,0,-1):xe.normalize(),Ce.set(r[8]/r[0],(t+r[9])/r[5],-1).applyQuaternion(Ne);let a=n.maxReach??90,c=a;if(Ce.y<-1e-5){let D=(i-Oe.y)/Ce.y;c=Math.min(a,Math.max(2,(Ce.x*xe.x+Ce.z*xe.z)*D))}let f=-(n.behind??1.5),d=c*(n.spread??1),v=(d-f)/2/.86,u=Math.max(n.rxMin??24,v*1.6),x=(d+f)/2;return o.position.set(Oe.x+xe.x*x,i,Oe.z+xe.z*x),o.rotation.set(0,Math.atan2(-xe.x,-xe.z),0),o.scale.set(u,1,v),o.updateMatrixWorld(),c}var ho=new l.Matrix4;function Ye(o,e=3){let t=0,n=0;for(let M of o)t+=M.geo.attributes.position.count,n+=M.geo.index?M.geo.index.count:M.geo.attributes.position.count;let r=new Float32Array(t*3),i=new Float32Array(t*3),a=new Float32Array(t*2),c=new Float32Array(t*3),f=new Float32Array(t),d=new(t>65535?Uint32Array:Uint16Array)(n),v=new l.Vector3,u=new l.Matrix3,x=0,D=0;o.forEach((M,H)=>{let p=M.geo,W=M.matrix||ho;u.getNormalMatrix(W);let E=p.attributes.position,F=p.attributes.normal,T=p.attributes.uv,k=p.attributes.color,X=ue(M.color??16777215);for(let R=0;R<E.count;R++){v.fromBufferAttribute(E,R).applyMatrix4(W),r[(x+R)*3]=v.x,r[(x+R)*3+1]=v.y,r[(x+R)*3+2]=v.z,v.fromBufferAttribute(F,R).applyMatrix3(u).normalize(),i[(x+R)*3]=v.x,i[(x+R)*3+1]=v.y,i[(x+R)*3+2]=v.z,T&&(a[(x+R)*2]=T.getX(R),a[(x+R)*2+1]=T.getY(R));let J=k?k.getX(R):1;c[(x+R)*3]=Math.min(1,X.x*J),c[(x+R)*3+1]=Math.min(1,X.y*J),c[(x+R)*3+2]=Math.min(1,X.z*J),f[x+R]=M.id??H}if(p.index)for(let R=0;R<p.index.count;R++)d[D++]=p.index.getX(R)+x;else for(let R=0;R<E.count;R++)d[D++]=x+R;x+=E.count});let y=new l.BufferGeometry;return y.setAttribute("position",new l.BufferAttribute(r,3)),y.setAttribute("normal",new l.BufferAttribute(i,3)),y.setAttribute("uv",new l.BufferAttribute(a,2)),y.setAttribute("color",new l.BufferAttribute(c,3)),y.setAttribute("aId",new l.BufferAttribute(f,1)),y.setIndex(new l.BufferAttribute(d,1)),y.computeBoundingSphere(),y.computeBoundingBox(),y.userData.nprBorder=e,y}var gt=(o=0,e=0,t=0,n=0,r=0,i=0,a=[1,1,1])=>new l.Matrix4().compose(new l.Vector3(o,e,t),new l.Quaternion().setFromEuler(new l.Euler(r,n,i,"YXZ")),new l.Vector3(...a));function Rt(o){let e=o>>>0;return()=>{e|=0,e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}}function mo(o,e,t,n){let r=[],i=[],a=[],c=[],f=[],d=[],v=[];for(let y=0;y<t;y++){let M=y/t*Math.PI*2+(n()-.5)*.3,H=y%2===0,p=o*(H?1:.52)*(.76+n()*.48),W=H?-e*(.45+n()*.55):-e*.05*n();d.push([Math.cos(M)*p,W,Math.sin(M)*p,M]);let E=o*.5*(.85+n()*.3);v.push([Math.cos(M)*E,e*(.42+n()*.1),Math.sin(M)*E,M])}let u=o/e,x=(y,M=u)=>{let H=Math.hypot(1,M);return[Math.cos(y)/H,M/H,Math.sin(y)/H]};for(let y=0;y<t;y++){let M=(y+1)%t,H=d[y],p=d[M],W=v[y],E=v[M],F=p[3]<H[3]?p[3]+Math.PI*2:p[3],T=r.length/3;r.push(0,e,0,W[0],W[1],W[2],E[0],E[1],E[2],H[0],H[1],H[2],p[0],p[1],p[2]),i.push(...x((H[3]+F)/2),...x(H[3]),...x(F),...x(H[3],u*.7),...x(F,u*.7)),a.push((y+.5)/t,1,y/t,.5,(y+1)/t,.5,y/t,0,(y+1)/t,0),c.push(.7,.7,.7,.9,.9,.9,.9,.9,.9,1.08,1.08,1.08,1.08,1.08,1.08),f.push(T,T+2,T+1,T+1,T+2,T+4,T+1,T+4,T+3)}let D=new l.BufferGeometry;return D.setAttribute("position",new l.Float32BufferAttribute(r,3)),D.setAttribute("normal",new l.Float32BufferAttribute(i,3)),D.setAttribute("uv",new l.Float32BufferAttribute(a,2)),D.setAttribute("color",new l.Float32BufferAttribute(c,3)),D.setIndex(f),D}var Pe=(o,e,t)=>o+(e-o)*t,ze=(o,e,t)=>Math.min(t,Math.max(e,o)),vo=(o,e,t)=>{let n=ue(o),r=ue(e);return Math.round(Pe(n.x,r.x,t)*255)<<16|Math.round(Pe(n.y,r.y,t)*255)<<8|Math.round(Pe(n.z,r.z,t)*255)};function go(o=1,e={}){let t=Rt(o),n=e.tiers??11,r=e.sides??12,i=new l.CylinderGeometry(.004,.019,.95,7,1,!0);i.translate(0,.475,0);{let f=i.attributes.uv;for(let d=0;d<f.count;d++)f.setX(d,f.getX(d)*.4)}let a=[{geo:i,color:e.trunk??8221545,id:0}];for(let f=0;f<n;f++){let d=f/(n-1),v=Pe(.2,.9,Math.pow(d,.86)),u=Pe(.16,.085,d),x=Pe(.185,.028,Math.pow(d,.78))*(.74+t()*.5);a.push({geo:mo(x,u,r,t),matrix:gt((t()-.5)*.02,v,(t()-.5)*.02,t()*6.28,(t()-.5)*.2,(t()-.5)*.2),color:vo(e.dark??5207149,e.light??8627866,d*.7+t()*.3),id:f+1})}let c=new l.ConeGeometry(.011,.11,5,1,!0);return a.push({geo:c,matrix:gt(0,.955,0),color:e.light??8627866,id:n+1}),Ye(a)}function xo(o,e={}){let t=go(e.seed??3,e),n=Te(16777215,{vertexColors:!0,partId:!0,side:l.DoubleSide,erode:e.erode??.34,gran:1,mottle:1.5,pool:1,gaps:.35,scale:1.4,streak:[1,.6],drip:[.5,.5],settle:.6,bleed:1.8,haze:1,ink:e.ink??.6,bands:[.24,.5],soft:.06,shadowWob:.3,hatchUv:[34,0,.26,.7],lowEdge:[1.3,.75,1],mist:e.mist!==!1}),r=new l.InstancedMesh(t,n,o.length),i=new l.Matrix4,a=new l.Quaternion,c=new l.Euler,f=new Float32Array(o.length*3);return o.forEach((d,v)=>{c.set((d.lean??0)*.5,d.rot??v*2.4,d.lean??0),a.setFromEuler(c);let u=d.h*(d.wide??1);i.compose(new l.Vector3(d.x,d.y??0,d.z),a,new l.Vector3(u,d.h,u)),r.setMatrixAt(v,i);let x=ue(d.tint??16777215);f[v*3]=x.x,f[v*3+1]=x.y,f[v*3+2]=x.z}),r.instanceColor=new l.InstancedBufferAttribute(f,3),r.instanceMatrix.needsUpdate=!0,r.castShadow=!0,r.receiveShadow=!0,r.frustumCulled=!1,r}var yo=[{name:"sky",art:"wc-sky-rainier.jpg",depth:400,gain:.145,slip:.3,zoom:.25,full:!0,reachTop:!0,key:!1,feather:[.03,.035,.03,.3],wobble:.09,grow:1.25,order:-50},{name:"water",art:"wc-water-ferry.jpg",depth:38,gain:.14,slip:.22,zoom:.5,full:!0,rect:[0,.42,1,1],clearAbove:[.5,.03],solidBelow:[.808,.012],solid:[[.148,.775,.315,.86]],feather:[.02,0,.02,.06],grow:1.15,order:-40},{name:"near",art:"wc-fore-craftsman.jpg",depth:14,gain:.108,slip:.14,zoom:.5,full:!0,rect:[0,0,1,1],shift:[0,.1],grow:1.1,solid:[[.515,.662,.745,.8],[.74,.635,.872,.8],[.605,.54,.655,.6]],feather:[0,0,0,.1],order:-30,groundV:.905,mistV:[.835,.8]},{name:"front",art:"wc-fore-craftsman.jpg",follow:"near",overlay:!0,rect:[0,0,.24,1],key:[.4,.92],pale:[.085,.56,.26,.86],feather:[.07,0,.25,.08],order:10}],wo={art:"wc-fore-craftsman.jpg",key:[.42,.74],glaze:!1,feather:[.12,.08,.12,.22],sprigs:{a:{rect:[.452,.735,.492,.875],pale:[.474,.72,.5,.808],paleKey:[.1,.2]},b:[.322,.825,.368,.935]},spots:[{sprig:"a",at:[160,.55],h:.62},{sprig:"b",at:[38,.3],h:.42},{sprig:"a",at:[-8,.6],h:.7},{sprig:"b",at:[188,1],h:.5},{sprig:"b",at:[118,.35],h:.36},{sprig:"a",at:[-22,3.9],h:.66}]},Eo=[[-1,-2.5,-2.6,6.4],[-1,-1.1,-5.6,4.6],[1,5,-8.6,7],[1,1,-10.4,5.4],[-1,-8.1,-5.5,6.6],[-1,-10.6,-11.5,7.4],[-1,-.6,-12.5,5.2],[1,-.8,-12.8,4.6],[1,7.1,-10.5,6.4],[1,10.1,-12.5,7.2],[1,12.1,-7.5,6.4],[-1,-14.1,-8,6.8],[-1,-13.5,3.5,6.2],[1,14.2,2.5,6.6]],Xe=(o,e)=>e>1e-6?e*Math.tanh(o/e):0,xt=2.94,bo=.15,$e={lift:.035,feather:.03,wobble:.07};function jo(o,e={}){let t=e.base??new URL("../assets/img/",import.meta.url).href,n={cover:1.16,minHeight:.5,horizonMax:.4,...e.frame||{}},r={rx:2.3,rz:2,x:0,z:0,...e.footprint||{}},i=e.ground&&e.ground.y||0,a={group:new l.Group,overlayGroup:new l.Group,layers:{},pieces:[],plants:[],ground:null,tufts:null,firs:null,frame:null,reach:0,isReady:!1};a.group.name="pnw-world",a.overlayGroup.name="pnw-world-front",o.scene.add(a.group),(o.overlay||o.scene).add(a.overlayGroup);let c=new Map,f=0,d=!1,v;a.ready=new Promise(w=>{v=w});let u=o.canvas,x=e.wait!==!1&&u&&u.classList;x&&(u.classList.remove("wc-ready"),u.classList.add("wc-wait"));let D=()=>{if(a.isReady)return;a.isReady=!0,te=!0,o.invalidate();let w=()=>{x&&(u.classList.remove("wc-wait"),u.classList.add("wc-ready")),v(a)};if(typeof o.renderNow=="function"&&!o.running)try{o.renderNow(0)}catch{}requestAnimationFrame(()=>requestAnimationFrame(w)),setTimeout(w,400)},y=w=>{if(c.has(w))return c.get(w);f++;let b=()=>{f--,te=!0,o.invalidate(),f===0&&d&&D()},g=ao(t+w,b,()=>{g.userData.failed=!0;for(let S of a.pieces)S.material.uniforms.uArt.value===g&&(S.visible=!1);for(let S of a.plants)S.material.uniforms.uArt.value===g&&(S.visible=!1);b()});return c.set(w,g),g},M=(e.layers||yo).map(w=>({...w}));for(let w of M){let{name:b,art:g,depth:S,gain:C,slip:Y,zoom:B,full:O,reachTop:h,follow:m,overlay:_,groundV:ae,mistV:le,...me}=w,Q=ht(y(g),{...me,final:!!_});Q.name="layer-"+b,Q.userData.spec=w,(_?a.overlayGroup:a.group).add(Q),a.layers[b]=Q,a.pieces.push(Q)}e.ground!==!1&&(a.ground=fo({...e.ground||{}}),a.group.add(a.ground));let H=!(o.renderer&&o.renderer.shadowMap.enabled),p=e.plants===!1?null:{...wo,...e.plants||{}},W=p?y(p.art):null,E=w=>{w&&(a.group.remove(w),w.geometry&&w.geometry!==wt()&&w.geometry.dispose(),w.material&&w.material.dispose())};function F(){E(a.damp),E(a.firs),E(a.tufts),E(a.shade);for(let g of a.plants)E(g);if(a.damp=a.firs=a.tufts=a.shade=null,a.plants=[],e.damp??H){let g=ft(5200453,Math.max(r.rx,r.rz)*1.9,.62);g.rotation.x=-Math.PI/2,g.scale.x=Math.max(1,r.rx/r.rz)*1.1,g.position.set(r.x+.3,i+.012,r.z-.2),g.renderOrder=-7,a.group.add(g),a.damp=g}let w=ze(Math.max(r.rx,r.rz)/2.1,.6,1),b=e.firs===!1?[]:Array.isArray(e.firs)?e.firs:Eo.map(([g,S,C,Y],B)=>({x:r.x+g*r.rx+S,z:r.z+C-(C<-3?Math.max(0,r.rz-2):0),h:Y*w,rot:B*2.4,wide:.9+B*37%10*.024,lean:(B*53%7-3)*.008}));if(b.length){a.firs=xo(b,{seed:4,...e.firOpts||{}}),a.firs.castShadow=!1,a.group.add(a.firs);let g=o.look?o.look.lightDir:V.uLightDir.value,S=Math.hypot(g.x,g.z)||1;a.shade=uo(b.map(C=>({x:C.x-g.x/S*C.h*.1,z:C.z-g.z/S*C.h*.1,r:C.h*.3,sx:1.25,rot:Math.atan2(g.x,g.z)+Math.PI/2})),{y:i,opacity:.42}),a.group.add(a.shade)}if(e.tufts!==!1){let g={count:150,radius:15,ring:46,seed:11,...e.tufts||{}},S=g.seed,C=()=>(S=S*16807%2147483647,S/2147483647),Y=[];for(let O=0;O<g.ring;O++){let h=C()*Math.PI*2,m=1.08+C()*.72;Y.push({x:r.x+Math.cos(h)*r.rx*m,z:r.z+Math.sin(h)*r.rz*m,s:.16+C()*.2})}for(let O=0;O<g.count;O++){let h=C()*Math.PI*2,m=Math.sqrt(C())*(g.radius+Math.max(r.rx,r.rz)-2.3);Y.push({x:r.x+Math.cos(h)*m*1.15,z:r.z+Math.sin(h)*m-2,s:.14+C()*.24})}for(let O of b)for(let h=0;h<4;h++)Y.push({x:O.x+(C()-.5)*1.2,z:O.z+.15+C()*.5,s:.2+C()*.25});let B=O=>((O.x-r.x)/(r.rx+.05))**2+((O.z-r.z)/(r.rz+.05))**2>1;a.tufts=co(Y.filter(B),{y:i,...e.tuftOpts||{}}),a.group.add(a.tufts)}if(p)for(let g of p.spots){let S=g.at[0]*Math.PI/180,C=1+g.at[1]/Math.max(r.rx,r.rz),Y=g.x??r.x+Math.cos(S)*r.rx*C,B=g.z??r.z+Math.sin(S)*r.rz*C,O=p.sprigs[g.sprig],h=Array.isArray(O)?{rect:O}:O,m=ht(W,{...h,key:p.key,glaze:p.glaze,feather:p.feather,order:-5});lo(m,Y,B,g.h,.04,i),m.visible=T&&!W.userData.failed,a.group.add(m),a.plants.push(m)}}let T=!0;F(),a.setFootprint=(w={})=>(Object.assign(r,w),k.pivot.set(r.x,i,r.z),F(),o.shadowsDirty&&o.shadowsDirty(),a.invalidate(),a),a.footprint=r;let k={set:!1,pivot:new l.Vector3(r.x,i,r.z),fwd:new l.Vector3(0,0,-1),layer:new Map},X=new l.Vector3,R=new l.Vector3,J=new l.Quaternion,j=new l.Vector3,U=new l.Vector3,re=new l.Vector3,ee=new Float64Array(32),te=!0,pe=w=>X.copy(k.pivot).addScaledVector(k.fwd,w.depth??30);function we(w,b,g){re.copy(pe(b)).applyMatrix4(w.matrixWorldInverse);let S=Math.max(.5,re.length());return g.x=re.x/S,g.z=S,g}let oe={x:0,z:1};a.fit=(w,b={})=>{let g=w||o.camera;g.updateMatrixWorld(),g.matrixWorldInverse.copy(g.matrixWorld).invert(),b.pivot&&k.pivot.copy(b.pivot),g.matrixWorld.decompose(R,J,j),k.fwd.set(0,0,-1).applyQuaternion(J),k.fwd.y=0,k.fwd.lengthSq()<1e-6?k.fwd.set(0,0,-1):k.fwd.normalize();for(let S of M){if(S.follow)continue;let C=we(g,S,{x:0,z:1});k.layer.set(S.name,C)}return k.set=!0,te=!0,o.invalidate(),a};let N={mist:new l.Vector3(9,10,1),tuft:new l.Vector2(16,36),haze:new l.Vector2(15,60)},he=()=>{V.uMist.value.copy(N.mist),bt.value.copy(N.tuft),V.uHaze.value.copy(N.haze)},de=new Map;a.update=w=>{let b=w||o.camera;b.updateMatrixWorld();let g=b.matrixWorld.elements,S=b.projectionMatrix.elements,C=!te;for(let I=0;I<16;I++)(ee[I]!==g[I]||ee[16+I]!==S[I])&&(C=!1),ee[I]=g[I],ee[16+I]=S[I];if(C)return he(),!1;te=!1,k.set||a.fit(b),b.matrixWorldInverse.copy(b.matrixWorld).invert(),b.matrixWorld.decompose(R,J,j);let Y=S[5]/S[0];U.set(0,0,-1).applyQuaternion(J);let B=Math.asin(ze(-U.y,-1,1)),O=-S[9]+S[5]*Math.tan(ze(B,-1.2,1.2)),h=O<=0?O:Xe(O,n.horizonMax),m=typeof n.focusU=="function"?n.focusU(Y):n.focusU??(Y<.8?.64:.5),_=io(Y,h,{...n,focusU:m});a.frame=_;let ae=.03,le=null,me=null;for(let I of a.pieces){let L=I.userData.spec;if(L.follow)continue;let{rect:Z,grow:Re,shift:ne,feather:ie}=I.userData.piece,q=k.layer.get(L.name)||{x:0,z:1};we(b,L,oe);let $=ze(1+(L.zoom??.5)*(q.z/oe.z-1),.8,1.7),z=(Z[2]-Z[0])*.5*_.w*Re*$,P=(Z[3]-Z[1])*.5*_.h*Re*$,G=_.focusX+(_.x0+((Z[0]+Z[2])*.5+ne[0])*_.w-_.focusX)*$,K=h+(_.yTop-((Z[1]+Z[3])*.5+ne[1])*_.h-h)*$,ce=0;if(L.full){let fe=G-z+ie[0]*2*z,ge=G+z-ie[2]*2*z,Se=2+2*ae;if(ge-fe<Se){let De=Se/(ge-fe)*1.01;$*=De,z*=De,P*=De,G=_.focusX+(G-_.focusX)*De,K=h+(K-h)*De,fe=G-z+ie[0]*2*z,ge=G+z-ie[2]*2*z}let _e=Math.max(0,Math.min(-1-ae-fe,ge-1-ae,L.slip??.2));ce=Xe((L.gain??.1)*xt*(oe.x-q.x),_e),G+=ce,G=ze(G,1+ae-(z-ie[2]*2*z),-1-ae+(z-ie[0]*2*z))}else ce=Xe((L.gain??.1)*xt*(oe.x-q.x),L.slip??.2),G+=ce;if(L.reachTop){let fe=K+P-ie[1]*2*P;if(fe<1+ae&&fe>h+.05){let ge=Math.min(1.6,(1+ae-h)/(fe-h)),Se=h+(K-P-h)*ge,_e=h+(K+P-h)*ge;K=(Se+_e)/2,P=(_e-Se)/2}}de.set(L.name,{slip:ce,zoom:$,cx:G,cy:K,hw:z,hh:P});let He=b.far*(.9-.02*a.pieces.indexOf(I));vt(I,b,G,K,z,P,L.overlay?Math.min(10,b.far*.5):He),L.groundV!==void 0&&(le=K+P-L.groundV*2*P),L.mistV&&(me=[K+P-L.mistV[0]*2*P,K+P-L.mistV[1]*2*P])}for(let I of a.pieces){let L=I.userData.spec;if(!L.follow)continue;let Z=de.get(L.follow),Re=a.layers[L.follow];if(!Z||!Re)continue;let ne=Re.userData.piece,{rect:ie,grow:q,shift:$}=I.userData.piece,z=ne.rect[0],P=ne.rect[2],G=ne.rect[1],K=ne.rect[3],ce=(ie[0]+ie[2])*.5+$[0],He=(ie[1]+ie[3])*.5+$[1],fe=Z.cx+(ce-(z+P)*.5)/(P-z)*2*Z.hw,ge=Z.cy-(He-(G+K)*.5)/(K-G)*2*Z.hh,Se=(ie[2]-ie[0])/(P-z)*Z.hw*q,_e=(ie[3]-ie[1])/(K-G)*Z.hh*q;vt(I,b,fe,ge,Se,_e,L.overlay?Math.min(10,b.far*.5):b.far*.8)}le===null&&(le=Math.min(h-.08,_.yTop-1.03*_.h));let Q=Math.min(le,O-.02);a.ground&&(a.reach=po(a.ground,b,Q,{y:i,spread:1.35}),a.ground.material.uniforms.uGroundCut.value.set(Q+$e.lift,$e.feather,$e.wobble)),me?N.mist.set(me[0]-bo*Math.max(0,me[0]-Q),Math.max(me[1],me[0]+.02),1):N.mist.set(h-.1,h,1);let ye=Math.hypot(R.x-k.pivot.x,R.z-k.pivot.z);N.tuft.set(ye+5,ye+26);let ve=R.distanceTo(k.pivot);N.haze.set(ve+4,ve+50),he();for(let I of a.plants){I.rotation.set(0,Math.atan2(R.x-I.position.x,R.z-I.position.z),0),I.updateMatrixWorld(),re.set(I.position.x,i,I.position.z).project(b);let L=ze((re.y-N.mist.x)/Math.max(1e-4,N.mist.y-N.mist.x),0,1);I.material.uniforms.uFx.value.x=1-L*L*(3-2*L)}return!0},a.invalidate=()=>{te=!0,o.invalidate()},a.setPaintings=w=>{T=!!w;for(let b of a.pieces)b.visible=w&&!b.material.uniforms.uArt.value.userData.failed;for(let b of a.plants)b.visible=w&&!b.material.uniforms.uArt.value.userData.failed;a.invalidate()},a.state=de;let Ee=null;return typeof o.beforeDraw=="function"?Ee=o.beforeDraw(w=>{a.update(w),d||(d=!0,f===0&&setTimeout(D,0))}):d=!0,a.dispose=()=>{if(!a.disposed){a.disposed=!0,typeof Ee=="function"&&Ee(),E(a.damp),E(a.firs),E(a.tufts),E(a.shade);for(let w of a.plants)E(w);for(let w of a.pieces)w.material.dispose();a.ground&&(a.ground.geometry.dispose(),a.ground.material.dispose());for(let w of c.values())w.dispose();o.scene.remove(a.group),(o.overlay||o.scene).remove(a.overlayGroup)}},typeof o.onDispose=="function"&&o.onDispose(a.dispose),f===0&&d&&D(),o.invalidate(),a}var Mo=Math.PI,Ko=Mo/2,be=(...o)=>new se.Vector3(...o),Mt=(o,e)=>{let t=new se.Group;return t.name=e,o.add(t),t};function To(o,e,t,n,r=!1){let i=new se.Mesh(t,n);return i.castShadow=r,i.receiveShadow=!0,i.name=e,o.add(i),i}var Tt=(o,e,t,n,r,i=0,a=0,c=0,f)=>({geo:o,color:r,id:f,matrix:new se.Matrix4().makeRotationFromEuler(new se.Euler(i,a,c,"YXZ")).setPosition(e,t,n)});function So(o,e,t,n,r,i,a=16777215,c=0){return Tt(c?new Ro(n,r,i,1,c):new se.BoxGeometry(n,r,i),o,e,t,a)}var Qo=(o,e,t,n,r,i,a=0,c=0,f=24)=>Tt(new se.CylinderGeometry(n,n,r,f),o,e,t,i,a,0,c);function ko(o,e,t,n=Te(16777215,{vertexColors:!0,partId:!0}),r=!1,i=3){let a=Ye(t,i);for(let c of t)c.geo.dispose();return To(o,e,a,n,r)}function Jo(o,e,t=.42){ct(o,e),o.traverse(n=>{let r=n.material?.uniforms;if(!r?.uInkW)return;let i=n.userData.preset??={ink:r.uInkW.value,hatch:r.uHatch.value.y,edge:r.uEdge.value.y,rim:r.uRim.value.y,sheen:r.uSheen.value},a=t+(1-t)*e;r.uInkW.value=i.ink*a,r.uHatch.value.y=i.hatch*a,r.uEdge.value.y=i.edge*a,r.uRim.value.y=i.rim*a,r.uSheen.value=i.sheen*e})}function er(o,{cx:e,cz:t,width:n,depth:r,thickness:i=.2,markWidth:a}){let c=t+r/2;return{base:ko(o,"Limestone plinth",[So(e,-i/2-.022,t,n,i,r,16777215,.014)],dt("stone",{color:14998214,ink:.72,lowEdge:1})),...Ho(o,e,-i/2-.022,c,a)}}function Ho(o,e,t,n,r){let i=document.createElement("canvas").getContext("2d");i.canvas.width=1536,i.canvas.height=160,i.font="600 118px Inter",i.textAlign="center",i.fillStyle="#2C2B2E";let a="DuetRight · West Seattle",c=i.measureText("D");i.fillText(a,768,121,1490);let f=r*160/1536,d=ut(new se.CanvasTexture(i.canvas),r,f,{gran:0,mottle:0,cast:0});d.name="Maker",d.position.set(e,t,n+.002),o.add(d);let v=d.position.x-Math.min(i.measureText(a).width,1490)*r/3072;return{mark:d,measure(u){let x=d.position.y+(c.actualBoundingBoxAscent-41)*f/160,D=d.position.y-(41+c.actualBoundingBoxDescent)*f/160;d.updateWorldMatrix(!0,!1);let y=(F,T)=>u.toScreen(be(F-d.position.x,T-d.position.y,0).applyMatrix4(d.matrixWorld)),M=y(v,x),H=y(v,D),p=Math.hypot(M.x-H.x,M.y-H.y),W=f*118/160,E=y(v,D).y-y(v,D+W).y;return d.visible=p>=7&&E>=9.6,{cap:p,emPx:E,visible:d.visible,corners:[M,H,y(2*e-v,x),y(2*e-v,D)]}}}}function St(o){let e=new Set;o.traverse(t=>{if(t.isInstancedMesh&&e.add(t),t.geometry&&e.add(t.geometry),t.material){e.add(t.material);let n=t.material.uniforms?.uMap?.value;n&&e.add(n)}});for(let t of e)t.dispose();return o.removeFromParent(),e.size}import*as _t from"three";function kt(o,e,t){let n=e.getBoundingClientRect();o.style.setProperty("--lift",n.height*.085+"px");let i=[...document.fonts].some(y=>y.family==="Inter"&&y.status==="loaded")&&document.fonts.check("760 64px Inter");o.toggleAttribute("data-measuring",innerWidth>=1025&&i);let a=t.getBoundingClientRect(),c=document.createRange();c.selectNodeContents(t);let f=c.getBoundingClientRect(),d=(Math.min(f.x,a.x)-n.x)/n.width,v=(Math.max(f.right,a.right)-n.x)/n.width,u=(Math.min(f.y,a.y)-n.y)/n.height,x=(Math.max(f.bottom,a.bottom)-n.y)/n.height;o.removeAttribute("data-measuring");let D=innerWidth>=1025&&i&&d>=.0399&&v<=.4001&&u>=.0649&&x<=.7651&&t.scrollWidth<=t.clientWidth+1;return{font:i,x0:d,x1:v,y0:u,y1:x,fits:D}}var Ze=o=>o*Math.PI/180,Le=(o,e,t)=>Math.max(e,Math.min(t,o));function _o(o,e){let t=o.map(r=>e?Math.min(r,10):r),n=Math.max(...t);return{deckle:t,amp:n,bleed:t.includes(0)?Math.ceil(1.45*n+7.25):0}}function zt(o){let e=[];for(let t of[o.min.x,o.max.x])for(let n of[o.min.y,o.max.y])for(let r of[o.min.z,o.max.z])e.push(be(t,n,r));return e}function Ht(o){let e=[];return o.updateMatrixWorld(),o.traverse(t=>{if(!t.geometry)return;t.isInstancedMesh?t.computeBoundingBox():t.geometry.computeBoundingBox();let n=t.isInstancedMesh?t.boundingBox:t.geometry.boundingBox;e.push(...zt(n).map(r=>r.applyMatrix4(t.matrixWorld)))}),e}function Pt(o,e,t,n,r){let i=n.querySelector(".sheet"),a=n.querySelector(".headline"),c=e.points||(e.bounds?zt(e.bounds):Ht(t)),f=e.sheetFrame&&Ht(t),d=!!n.querySelector(".flagship"),v=d&&!e.titleAbove,u=o.camera,{yaw:x,pitch:D,fov:y,limits:M}=e.view,H=e.pivot||(d?be(1.3,1.03,.95):be(.75,1,.385)),p={yaw:x,pitch:D,zoom:1},W=!1,E={},F=!1,T=0,k=!0;function X(U){let{width:re,height:ee}=o,{amp:te,bleed:pe,deckle:we}=_o(e.edges||(d?[0,18,0,0]:[14,14,14,14]),innerWidth<=570);o.look.deckle.set(...we),o.look.deckleScale=!1,o.look.deckleShape.set(te,6,4,1);let oe=re-(d?2:1)*pe,N=ee-(d?pe:0),he=r?.crop==="og",de=d?pe:0,Ee=e.rect?.(oe,N,r?.crop,U)||(d?[U?.45:.06,he?.03:.05,U?.98:.94,he?.96:.89]:[.045,(he?28:56)/N,.955,1-23/N]),[w,b,g,S]=Ee,C=ee/(2*Math.tan(Ze(y)/2)),Y=be().copy(H),B=e.shift?.()||0;u.rotation.set(-Ze(p.pitch),Ze(p.yaw),0,"YXZ");let O=new _t.Quaternion().copy(u.quaternion).invert(),h=c.map(q=>be().subVectors(q,Y).applyQuaternion(O));function m(q,$=h){let z=1/0,P=1/0,G=-1/0,K=-1/0;for(let ce of $){let He=C/(q-ce.z),fe=ce.x*He,ge=-ce.y*He;z=Math.min(z,fe),G=Math.max(G,fe),P=Math.min(P,ge),K=Math.max(K,ge)}return{x0:z,x1:G,y0:P,y1:K,width:G-z,height:K-P}}let _=e.fill??(d?.9:.98),ae=Math.max(...h.map(q=>q.z))+.6,le=90;for(let q=0;q<25;q++){let $=(ae+le)*.5,z=m($);z.width>(g-w)*oe*_||z.height>(S-b)*N*_?ae=$:le=$}let me=le,Q=le*(d&&!he?1.25:1)/p.zoom,ye=e.sheetFrame?.(oe,N,te),ve;if(ye){let q=f.map(P=>be().subVectors(P,Y).applyQuaternion(O)),{inset:$}=ye,z=P=>P.width<=oe-2*$&&P.height<=N-2*$;if(!z(m(Q,q))){let P=Q,G=90;for(let K=0;K<24;K++){let ce=(P+G)/2;z(m(ce,q))?G=ce:P=ce}Q=G}ve=m(Q,q)}let I=m(Q),L=(w+g)*oe*.5-(I.x0+I.x1)*.5,Z=e.rect?(b+S)*N*.5-(I.y0+I.y1)*.5:Math.max(b*N-I.y0,(b+S)*N*.5-(I.y0+I.y1)*.5),Re;if(ye){let{inset:q,datum:$,anchor:z,inner:P}=ye;if($){let G=be().subVectors($,Y).applyQuaternion(O);L=z[0]*oe-G.x*C/(Q-G.z),Z=z[1]*N+G.y*C/(Q-G.z)}L=Le(L,q-ve.x0,oe-q-ve.x1),Z=Le(Z,q-ve.y0,N-q-ve.y1),Re=[L+ve.x0,Z+ve.y0,oe-L-ve.x1,N-Z-ve.y1].map(G=>G-P)}Y.x+=B,u.position.set(0,0,Q).applyQuaternion(u.quaternion).add(Y),u.fov=y,u.updateProjectionMatrix(),u.projectionMatrix.elements[8]=1-2*(de+L)/re,u.projectionMatrix.elements[9]=2*(de+Z)/ee-1,u.projectionMatrixInverse.copy(u.projectionMatrix).invert(),u.updateMatrixWorld(),e.world&&(e.world.fitted||(e.world.fit(u,{pivot:H}),e.world.fitted=!0),e.world.update(u));let ne={x0:1,x1:0,y0:1,y1:0};for(let q of c){let $=o.toScreen(q),z=($.x-de)/oe,P=($.y-de)/N;ne.x0=Math.min(ne.x0,z),ne.x1=Math.max(ne.x1,z),ne.y0=Math.min(ne.y0,P),ne.y1=Math.max(ne.y1,P)}return{...e.project(pe,oe,N,U),bounds:ne,margins:Re,bleed:pe,deckle:we,fitDistance:me,dist:Q,pose:{...p,fov:y,target:Y.toArray()},width:oe,height:N}}let R={...p},J;function j(){let U=v&&k&&!F;U&&(E=kt(n,i,a),W=E.fits&&!!e.world.isReady&&r?.crop!=="og",T++,k=!1);let re=X(W),[ee,te,pe,we]=e.safe||[.45,.05,.98,.89];return W&&!(({bounds:N,source:he,painting:de})=>de&&he<=459&&N.x0>=ee&&N.x1<=pe&&N.y0>=te&&N.y1<=we)(re)&&(U?(W=!1,re=X(!1)):(Object.assign(p,R),re=X(!0))),U&&n.toggleAttribute("data-overlay",W),R={...p},J={...re,overlay:W,checks:T,text:E},J}return{render:j,angles:p,request:()=>{k=!0},setDrag:U=>{F=U},move(U,re,ee){e.stopTravel?.(),p.yaw=Le(p.yaw+U,...M),p.pitch=Le(p.pitch+re,M[2],M[3]),ee&&(p.zoom=Le(p.zoom+ee,M[4],M[5]))},reset(){Object.assign(p,{yaw:x,pitch:D,zoom:1})},get changed(){return p.yaw!==x||p.pitch!==D||p.zoom!==1}}}function Ke(o){let e=o.getBoundingClientRect();return o.isConnected&&!document.hidden&&e.width>0&&e.height>0&&e.bottom>0&&e.top<innerHeight&&e.right>0&&e.left<innerWidth}var Qe=class extends Ve{resize(){if(this.disposed)return;let e=Math.sqrt(32e5/Math.max(1,this.canvas.clientWidth*this.canvas.clientHeight));this.dprWant=Math.min(this.desired??Math.min(devicePixelRatio||1,this.dprMax),e),this.dpr!==this.dprWant&&(this.dpr=this.dprWant,this.renderer.setPixelRatio(this.dpr)),super.resize()}invalidate(){this.dirty=!0,this.ready&&Ke(this.canvas.parentElement.parentElement)&&super.invalidate()}_tick(e){if(this.disposed||!Ke(this.canvas.parentElement.parentElement)){this.running=!1;return}try{super._tick(e)}catch(t){this.fail(t)}}draw(){!this.disposed&&!this.contextLost&&this.ready&&Ke(this.canvas.parentElement.parentElement)&&super.draw()}_adapt(e,t){if(!this.pinned){let n=this.dpr;super._adapt(e,t),this.dpr<n&&(this.desired=this.dpr)}}};function dr({root:o,canvas:e,build:t,controller:n,harness:r,fail:i,show:a,allowed:c,signal:f,openerDeadline:d}){let v=e.getContext("webgl2",{alpha:!0,antialias:!1,powerPreference:"high-performance"});if(!v)return null;let u;try{let te=function(){p++,e.dataset.settled="false",u.invalidate()},pe=function(){(E||k)&&(E=0,j.apply(n.state,!0),U.request(),te())},we=function(){E&&pe(),d=0},oe=function(h=!1){E=0,j.apply(n.state,h||Ge()||!X),(h||Ge())&&U.request(),te()},N=function(){ee()&&(u.visible=!0,u.pageVisible=!0,u.invalidate())},de=function(){try{return!r?.still&&!Ge()&&!sessionStorage.getItem(he)&&performance.now()<d-350}catch{return!1}},w=function(){Ee=!1;let h=v.fenceSync(v.SYNC_GPU_COMMANDS_COMPLETE,0);if(!h)return b();let m,_=()=>{if(ee()){if(performance.now()<d-350&&v.clientWaitSync(h,0,0)===v.TIMEOUT_EXPIRED){m=requestAnimationFrame(_);return}v.deleteSync(h),m=0,b()}};m=requestAnimationFrame(_),u.onDispose(()=>{m&&(cancelAnimationFrame(m),v.deleteSync(h))})},b=function(){if(c()){if(j.world?.layers.shore?.material.uniforms.uArt.value.userData.failed)return i(Error("Painting unavailable"));X=!0,U.request(),de()&&(E=performance.now());try{sessionStorage.setItem(he,"1")}catch{}te()}},S=function(){ee()&&(clearTimeout(g),g=setTimeout(()=>{ee()&&(U.request(),te())},60))},x=!!o.querySelector(".flagship"),D=!!o.querySelector(".draft");u=new Qe(e,{near:.35,far:400,fov:o.querySelector(".compare")?20:24,tier:r?.tier,...D||o.querySelector(".mineral")?{depthEdges:!1}:{},...x?{pipeline:{lineWidth:1.85,wobble:.76,lifts:.18,crease:1}}:{},dprCaps:{high:2,mid:1.5,low:1},sun:{dir:x?[-.6,.78,.8]:[-.26,.78,.88],radius:x?3.5:2.5,center:x?[1.3,1,.95]:[.75,1,.3]}}),u.pinned=!!r?.tier,u.fail=i;let y=Mt(u.scene,"Model"),M=0,H=0,p=0,W=-1,E=0,F,T=!1,k=!1,X=!1,R=!1,J={...u.renderer.info.render};u.onDispose(()=>{H=St(y)});let j=t({stage:u,model:y,root:o,controller:n,harness:r});lt(y);let U=j.camera||Pt(u,j,y,o,r);j.bind?.(U);let re=o.querySelector("[data-reset]"),ee=()=>c()&&!u.disposed&&!u.contextLost,he="dr-opener-"+o.dataset.drPage,Ee=j.primeOpening&&de();u.onFrame(()=>{let h=performance.now(),m=E?Math.min(1,Math.max(0,(h-E)/Math.min(1320,d-E-32))):1;m>=1&&(E=0),M=m*m*(3-2*m);let _=j.update(h,M,E?h-E:1/0);return k&&!_&&!E&&(U.request(),u.dirty=!0),k=!!E||_,k}),u.beforeDraw(()=>{F=U.render(),T=u.renderer.shadowMap.enabled&&u.renderer.shadowMap.needsUpdate,W=p}),u.onDrawn=()=>{let{calls:h,triangles:m}=u.renderer.info.render,_=X&&!k&&!T&&W===p,ae={calls:h,triangles:m,shadow:T,rev:p,drawn:W,settled:_,tier:u.tier,path:u.path,dpr:u.dpr,opener:X?M:null,state:{...n.state},frame:u.frames,time:performance.now(),pixels:e.width*e.height};if(r?.frames.push(ae),u._glSeen.size||u.renderer.info.programs.some(le=>le.diagnostics?.runnable===!1)){i(Error("Rendering error"));return}if(!(!ee()||W!==p)){if(Ee)return w();X&&(E&&performance.now()>=d||(R||(R=!0,a(),j.bob&&(j.bob.hidden=n.state.under)),re.hidden=!U.changed,e.dataset.settled=String(_)))}};let g;u.onResize=S,u.onDispose(()=>clearTimeout(g));let C=(h,m,_)=>{U.move(h,m,_),te()},Y=()=>{j.reset?.(),U.reset(),U.request(),te()},B,O=()=>{if(!B)return;let{el:h,id:m}=B;B=null,h.hasPointerCapture(m)&&h.releasePointerCapture(m),U.setDrag(!1),U.request(),te()};for(let h of[e,j.bob].filter(Boolean)){h.addEventListener("pointerdown",m=>{if(!ee()||m.button!==0||B)return;let _=e.getBoundingClientRect(),ae=F.top,le=h===j.bob,me=le?ae.y:m.clientY-_.y,Q=ae&&j.jointX(me),ye=!!ae&&!F.under&&innerWidth>860&&(le||Math.abs(m.clientX-_.x-Q)<20);B={id:m.pointerId,el:h,x:m.clientX,y:m.clientY,split:ye,handle:le,offset:ye?m.clientX-_.x-Q:0},U.setDrag(!0),h.setPointerCapture(m.pointerId)},{signal:f}),h.addEventListener("pointermove",m=>{if(B?.id===m.pointerId){if(B.split){let _=m.clientX-e.getBoundingClientRect().x-B.offset;n.select(j.pick(_,B.handle?F.top.y:m.clientY-e.getBoundingClientRect().y))}else C((B.x-m.clientX)*.18,m.pointerType==="touch"?0:(m.clientY-B.y)*.12,0);B.x=m.clientX,B.y=m.clientY}},{signal:f});for(let m of["pointerup","pointercancel","lostpointercapture"])h.addEventListener(m,O,{signal:f})}return u.onDispose(()=>{B&&O()}),e.addEventListener("keydown",h=>{let m={ArrowLeft:[-4,0,0],ArrowRight:[4,0,0],ArrowUp:[0,3,0],ArrowDown:[0,-3,0],"+":[0,0,.05],"=":[0,0,.05],"-":[0,0,-.05]}[h.key];m&&(h.preventDefault(),C(...m)),h.key==="Home"&&(n.reset?.(),Y())},{signal:f}),j.apply(n.state,!0),u.ready=!0,j.ready||j.world?(j.ready||j.world.ready).then(b).catch(i):Ee||b(),u.invalidate(),{stage:u,update:oe,stop:pe,cancelOpener:we,restore:Y,wake:N,resize:S,version:Dt.REVISION,setup:J,snapshot:()=>({...F,ready:X,opening:E,moving:k,rev:p,drawn:W,disposed:H}),dispose(){return u.ready=!1,u.dispose(),H}}}catch(x){throw u?u.dispose():v.getExtension("WEBGL_lose_context")?.loseContext(),x}}export{A as a,Do as b,V as c,Te as d,Co as e,ut as f,$t as g,dt as h,ft as i,Lo as j,ao as k,ht as l,co as m,uo as n,fo as o,Ye as p,gt as q,go as r,jo as s,Ko as t,be as u,Mt as v,Tt as w,So as x,Qo as y,ko as z,Jo as A,er as B,Le as C,Ke as D,dr as E};
