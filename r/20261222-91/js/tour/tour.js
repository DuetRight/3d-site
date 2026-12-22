import*as A from"three";import{RoomEnvironment as co}from"three/addons/RoomEnvironment.js";import{RoundedBoxGeometry as fo}from"three/addons/RoundedBoxGeometry.js";var kt=o=>window.matchMedia(o).matches,uo=new URLSearchParams(location.search);function po(){let o=uo.get("q");if(o==="low"||o==="mid"||o==="high")return o;let e=kt("(max-width: 760px)"),t=kt("(pointer: coarse)"),a=navigator.hardwareConcurrency||4,n=navigator.deviceMemory||8;return a<=2||n<=2?"low":e||t||a<=4||n<=4?"mid":"high"}function St(){document.documentElement.classList.add("no-webgl")}var ho=.6,mo=3840*2160;var _e=class{constructor(e,t={}){this.canvas=e,this.tier=t.tier||po();let a=t.dprCaps||{high:2,mid:1.5,low:1};this.dprMax=a[this.tier]??1,this.dpr=Math.min(window.devicePixelRatio||1,this.dprMax);let n=new A.WebGLRenderer({canvas:e,antialias:t.antialias??this.tier!=="low",alpha:!0,powerPreference:"high-performance"});n.setPixelRatio(this.dpr),n.setClearColor(0,0),n.outputColorSpace=A.SRGBColorSpace,n.toneMapping=t.toneMapping??A.NeutralToneMapping,n.toneMappingExposure=t.exposure??1,n.shadowMap.enabled=t.shadows!==!1&&this.tier!=="low",n.shadowMap.type=A.PCFSoftShadowMap,t.shadowAutoUpdate===!1&&(n.shadowMap.autoUpdate=!1,n.shadowMap.needsUpdate=!0),t.infoAutoReset===!1&&(n.info.autoReset=!1),this.renderer=n,this.scene=new A.Scene,this.camera=new A.PerspectiveCamera(t.fov||35,1,t.near||.05,t.far||200),t.env!==!1&&(this._makeEnv(),this.scene.environmentIntensity=t.envIntensity??.55),this.updaters=[],this.visible=!0,this.pageVisible=!document.hidden,this.dirty=!0,this.running=!1,this.time=0,this.slowFrames=0,this.io=new IntersectionObserver(r=>{for(let i of r)this.visible=i.isIntersecting;this.visible&&this.invalidate()},{rootMargin:"120px"}),this.io.observe(e),this._onVisibility=()=>{this.pageVisible=!document.hidden,this.pageVisible&&this.invalidate()},document.addEventListener("visibilitychange",this._onVisibility),this.ro=new ResizeObserver(()=>this.resize()),this.ro.observe(e),this._tick=this._tick.bind(this),this.contextLost=!1,this._onLost=r=>this._lost(r),this._onRestored=()=>this._back(),e.addEventListener("webglcontextlost",this._onLost,!1),e.addEventListener("webglcontextrestored",this._onRestored,!1),this.resize()}_makeEnv(){let e=new A.PMREMGenerator(this.renderer);this._envRT=e.fromScene(new co,.04),this.scene.environment=this._envRT.texture,e.dispose()}_lost(e){if(this.disposed||(e&&e.preventDefault&&e.preventDefault(),this.contextLost))return;this.contextLost=!0,this.running=!1;let t=this.canvas.closest(".stage"),a=this.canvas.closest(".stage-section"),n=window.DR,r=!!(t&&n&&n.useStills&&document.body&&document.body.classList.contains("v2")&&this.canvas.classList.contains("stage-canvas"));if(r||console.warn("[kit] WebGL context lost: the 3D stopped, showing the still picture instead"),this._lostUI=null,t&&n&&n.useStills){let i=r?this.degraded>=2:t.classList.contains("use-stills");n.useStills(t);let l=t.querySelector(".stage-still");l&&l.hidden&&l.getAttribute("src")&&(l.hidden=!1),this._lostUI={st:t,had:i}}else if(a){let i=a.classList.contains("ctx-lost");a.classList.add("ctx-lost"),this._lostUI={sec:a,had:i}}else St(),this._lostUI={doc:!0}}_back(){if(this.disposed||!this.contextLost)return;try{this._envRT&&this._makeEnv(),this._restored()}catch(a){console.warn("[kit] the WebGL context came back but the scene could not be rebuilt; the still stays",a);return}this.contextLost=!1;let e=this._lostUI||{};this._lostUI=null;let t=document.documentElement;if(e.st&&!e.had){e.st.classList.remove("use-stills");let a=e.st.querySelector(".stage-still");a&&!t.classList.contains("no-webgl")&&(a.hidden=!0),document.querySelector(".stage.use-stills")||t.classList.remove("dr-stills")}e.sec&&!e.had&&e.sec.classList.remove("ctx-lost"),e.doc&&t.classList.remove("no-webgl"),this.resize()}_restored(){}resize(){let e=Math.max(1,this.canvas.clientWidth),t=Math.max(1,this.canvas.clientHeight);if(!this.dprFixed){let a=Math.max(1,Math.sqrt(mo/(e*t))),n=Math.min(this.dprWant??this.dpr,a);this.dprWant===void 0&&(this.dprWant=this.dpr),Math.abs(n-this.dpr)>.01&&(this.dpr=n,this.renderer.setPixelRatio(n))}this.renderer.setSize(e,t,!1),this.width=e,this.height=t,this._sized(e,t),this.camera.aspect=e/t,this.camera.updateProjectionMatrix(),this.onResize&&this.onResize(e,t),this.invalidate()}_sized(){}draw(){this.renderer.render(this.scene,this.camera)}onFrame(e){return this.updaters.push(e),()=>{let t=this.updaters.indexOf(e);t>=0&&this.updaters.splice(t,1)}}dispose(){this.disposed||(this.disposed=!0,this.canvas.removeEventListener("webglcontextlost",this._onLost,!1),this.canvas.removeEventListener("webglcontextrestored",this._onRestored,!1),this.io.disconnect(),this.ro.disconnect(),document.removeEventListener("visibilitychange",this._onVisibility),this.updaters.length=0,this.onResize=null,this.renderer.dispose())}invalidate(){this.dirty=!0,!this.running&&this.visible&&this.pageVisible&&!this.disposed&&!this.contextLost&&(this.running=!0,this.last=performance.now(),requestAnimationFrame(this._tick))}_tick(e){if(!this.visible||!this.pageVisible||this.disposed||this.contextLost){this.running=!1;return}let t=Math.min(.05,Math.max(1e-4,(e-this.last)/1e3)),a=t*ho;this.last=e,this.time+=a;let n=!1;for(let r of this.updaters)r(a,this.time)&&(n=!0);if(this.disposed){this.running=!1;return}(n||this.dirty)&&(this.draw(),this.dirty=!1,this._adapt(t,n)),n?requestAnimationFrame(this._tick):this.running=!1}renderNow(e=90){if(!(this.contextLost||this.disposed)){for(let t=0;t<e;t++){this.time+=1/60;for(let a of this.updaters)a(1/60,this.time)}this.draw(),this.dirty=!1}}_adapt(e,t){t&&(e>1/38?this.slowFrames++:this.slowFrames=Math.max(0,this.slowFrames-1),this.slowFrames>45&&this.dpr>1&&(this.dpr=Math.max(1,this.dpr-.25),this.dprWant=this.dpr,this.renderer.setPixelRatio(this.dpr),this.renderer.setSize(this.width,this.height,!1),this._sized(this.width,this.height),this.slowFrames=0))}},Rt=new Map;function G0(o,e,t,a=.015,n=3){let r=Math.max(5e-4,Math.min(a,Math.min(o,e,t)/2-5e-4)),i=[o,e,t,r,n].map(d=>+(+d).toFixed(4)).join(","),l=Rt.get(i);return l||(l=new fo(o,e,t,n,r),Rt.set(i,l)),l}var on=new A.TextureLoader;import*as v from"three";var ae=o=>new v.Vector3((o>>16&255)/255,(o>>8&255)/255,(o&255)/255),u0={uNoise:{value:null},uRes:{value:new v.Vector2(2,2)},uDpr:{value:1},uDirect:{value:0},uPaper:{value:ae(16776698)},uInk:{value:ae(2894638)},uInkAlpha:{value:.7},uLightDir:{value:new v.Vector3(-.25,.85,.46).normalize()},uGlaze1:{value:new v.Vector3(.905,.915,.91)},uGlaze2:{value:new v.Vector3(.87,.89,.9)},uGlazeS:{value:new v.Vector3(.76,.8,.82)},uSkyTint:{value:new v.Vector3(.965,.99,1)},uGroundTint:{value:new v.Vector3(1,.985,.94)},uHazeColor:{value:ae(15133927)},uHaze:{value:new v.Vector2(15,60)},uGrain:{value:.012},uDeckle:{value:new v.Vector4(14,14,14,14)},uDeckleShape:{value:new v.Vector4(26,80,5,1)},uWashAll:{value:1},uWashSweep:{value:.6},uSunInv:{value:1/18},uMist:{value:new v.Vector3(9,10,1)}},Te=`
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
`,zt=`
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;function At(){let o=new v.BufferGeometry;return o.setAttribute("position",new v.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),o}var xo=`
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
`;function go(o,e=256){let t=new v.WebGLRenderTarget(e,e,{type:v.UnsignedByteType,format:v.RGBAFormat,depthBuffer:!1,wrapS:v.RepeatWrapping,wrapT:v.RepeatWrapping,minFilter:v.LinearMipmapLinearFilter,magFilter:v.LinearFilter,generateMipmaps:!0});return Pt(o,t)}function Pt(o,e){let t=new v.ShaderMaterial({vertexShader:zt,fragmentShader:xo,depthTest:!1,depthWrite:!1,blending:v.NoBlending}),a=new v.Scene,n=new v.Mesh(At(),t);n.frustumCulled=!1,a.add(n);let r=o.getRenderTarget();return o.setRenderTarget(e),o.render(a,new v.Camera),o.setRenderTarget(r),t.dispose(),n.geometry.dispose(),e}var Ee={mrt:!1,direct:!1},Ie=new Set,Ct=30;function Gt(o){let e=Ee.mrt?1:void 0;o.defines.NPR_MRT!==e&&(e?o.defines.NPR_MRT=1:delete o.defines.NPR_MRT,o.needsUpdate=!0)}function Dt(o){return o.defines||(o.defines={}),Ie.has(o)||(Ie.add(o),o.addEventListener("dispose",()=>Ie.delete(o))),Gt(o),o.toneMapped=!1,o}function bo(){for(let o of Ie)Gt(o)}var vo=`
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
`,yo=`
#include <common>
#include <packing>
uniform bool receiveShadow;
#include <shadowmap_pars_fragment>
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${Te}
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
`,wo=0,ct=new WeakMap;function Mo(o){let e=o.userData.nprSeed;if(e&&typeof e.x=="number"&&typeof e.y=="number"&&typeof e.z=="number")return e;let t=ct.get(o);return t||(t=new v.Vector3().setFromMatrixPosition(o.matrixWorld),ct.set(o,t)),t}function _t(o){return o.updateWorldMatrix(!0,!0),o.traverse(e=>{e.isMesh&&ct.set(e,new v.Vector3().setFromMatrixPosition(e.matrixWorld))}),o}function Eo(o){let e=o.userData.nprBorder;if(e===void 0){let t=o.type;e=t==="BoxGeometry"||t==="PlaneGeometry"||t==="RoundedBoxGeometry"?3:t==="CylinderGeometry"||t==="ConeGeometry"?2:0,o.userData.nprBorder=e}return e}function To(o){o.premultiplyAlpha&&o.colorSpace===v.NoColorSpace||(o.premultiplyAlpha=!0,o.colorSpace=v.NoColorSpace,o.image&&(o.needsUpdate=!0))}function p0(o,e={}){let t=e.map||null,a=!!(t&&e.mapAlpha),n=!!e.transparent||e.opacity!==void 0&&e.opacity<1||!!e.ground||a,r={};n&&(r.NPR_BLEND=1),t&&(r.NPR_MAP=1,a?(r.NPR_MAP_ALPHA=1,To(t)):t.colorSpace===v.SRGBColorSpace&&(r.NPR_MAP_SRGB=1)),e.partId&&(r.NPR_PART_ID=1),e.tint==="linear"&&(r.NPR_TINT_LINEAR=1),e.flat&&(r.NPR_FLAT=1),e.mist&&(r.NPR_MIST=1);let i=e.hatch||null,l;if(e.edge)l=new v.Vector4(e.edge[0],e.edge[1]??1,e.edge[2]??1,0);else{let b=e.lowEdge??(n?0:1.2),h=Array.isArray(b)?b:[b*1.35,1,1];l=b?new v.Vector4(h[0],h[1]??1,h[2]??1,1):new v.Vector4(0,0,0,0)}let d=e.mapRepeat?[e.mapRepeat[0],e.mapRepeat[1],0,0]:t?[t.repeat.x,t.repeat.y,t.offset.x,t.offset.y]:[1,1,0,0],s=e.bands||[.19,.4],c={...v.UniformsUtils.clone(v.UniformsLib.lights),...u0,uColor:{value:ae(o)},uOpacity:{value:e.opacity??1},uMap:{value:t},uMapXf:{value:new v.Vector4(...d)},uTex:{value:new v.Vector4(e.gran??.6,e.mottle??.6,e.pool??.7,e.gaps??.5)},uTex2:{value:new v.Vector4(e.scale??.5,e.settle??.5,e.bleed??.6,e.haze??1)},uStreak:{value:new v.Vector2(...e.streak||[1,1])},uDrip:{value:new v.Vector2(...e.drip||[.37,.37])},uShade:{value:new v.Vector4(s[0],s[1],e.soft??.03,e.cast??1)},uShadowWob:{value:e.shadowWob??.1},uInkW:{value:e.ink??1},uGlow:{value:e.glow?new v.Vector4(...ae(e.glow[0]).toArray(),e.glow[1]):new v.Vector4(0,0,0,0)},uWash:{value:e.wash??1},uBorder:{value:new v.Vector2(1,1)},uEdge:{value:l},uErode:{value:e.erode??0},uGround:{value:e.ground?new v.Vector4(e.ground[0],e.ground[1],1,e.ground[2]??.1):new v.Vector4(1,1,0,.1)},uGroundWob:{value:e.groundWobble??.5},uGroundCut:{value:new v.Vector3(9,1,0)},uHatchA:{value:new v.Vector3(...i?i.axis:[0,0,0])},uHatchB:{value:new v.Vector3(...i&&i.axis2?i.axis2:[0,0,0])},uHatch:{value:i?new v.Vector4(i.perUnit??8,i.alpha??.3,i.width??.9,i.wobble??.25):new v.Vector4(0,0,0,0)},uHatchUv:{value:new v.Vector4(...e.hatchUv||[0,0,0,.8])},uSheen:{value:e.sheen??0},uRim:{value:new v.Vector2(...e.rim||[0,0])},uId:{value:e.id!==void 0?e.id*.6180339:++wo*.6180339},uIdHash:{value:e.id!==void 0?0:1},uSeed:{value:new v.Vector3}},f=new v.ShaderMaterial({uniforms:c,defines:r,vertexShader:vo,fragmentShader:yo,lights:!0,transparent:n,depthWrite:e.depthWrite??!n,side:e.side??v.FrontSide,vertexColors:!!e.vertexColors});n&&f.side===v.DoubleSide&&(f.forceSinglePass=!0),e.polygonOffset&&(f.polygonOffset=!0,f.polygonOffsetFactor=-2,f.polygonOffsetUnits=-2),f.userData.npr=!0;let u=c.uWash.value,E=e.border===void 0?-1:e.border===!0?3:e.border===!1?0:e.border,g=c.uIdHash.value>0,p=3;return f.onBeforeRender=function(b,h,k,T,w){let z=w.userData.wash??u,C=E>=0?E:Eo(T),I=this.uniforms,x=I.uSeed.value,q=g?Mo(w):x;(I.uWash.value!==z||p!==C||x.x!==q.x||x.y!==q.y||x.z!==q.z)&&(I.uWash.value=z,p=C,I.uBorder.value.set(C&1,C>>1&1),x.set(q.x,q.y,q.z),this.uniformsNeedUpdate=!0)},Dt(f)}function D0(o,e){o.traverse(t=>{t.isMesh&&(t.userData.wash=e)})}function Be(o={}){let{color:e=10205878,...t}=o;return p0(e,{opacity:.2,transparent:!0,edge:[3.2,1,1.2],rim:[12,.45],sheen:.5,mottle:.9,gran:.3,scale:.8,streak:[2,.5],pool:1,gaps:0,cast:.4,...t})}function It(o,e=1,t=1,a={}){let{alpha:n=!0,color:r=16777215,order:i=4,...l}=a,d=p0(r,{map:o,mapAlpha:n,ink:0,pool:0,gaps:0,gran:.5,mottle:.3,scale:.6,settle:0,bleed:.3,lowEdge:0,polygonOffset:!0,...l}),s=new v.Mesh(new v.PlaneGeometry(e,t),d);return s.receiveShadow=!0,s.renderOrder=i,s}var dt={microcement:{color:12168598,mottle:1.3,gran:.8,scale:.3,streak:[1,.5],drip:[2.3,.3],pool:.8,gaps:.5,settle:1.1,bleed:1.5},floorTile:{color:14275266,mottle:.8,gran:.6,scale:.4,pool:.6,gaps:.4,settle:0,hatch:{axis:[1,0,0],axis2:[0,0,1],perUnit:1/.6,alpha:.3,width:.8,wobble:.02}},oak:{color:11831890,mottle:1,gran:.6,scale:.9,streak:[.3,2.6],drip:[.25,1.4],pool:.8,gaps:.5,hatch:{axis:[0,1,0],perUnit:22,alpha:.2,width:.7,wobble:1.6}},stone:{color:13617079,mottle:.8,gran:.8,scale:.8,pool:.6,gaps:.6},black:{color:4012600,mottle:.6,gran:.5,scale:2,pool:.3,gaps:.4},mirror:{color:13227730,mottle:1.2,gran:.4,scale:.9,streak:[2.4,.5],pool:.7,gaps:.2,bleed:1.6,settle:.4,ink:.6},teal:{color:3108210,mottle:1.3,gran:1,scale:1,pool:1,gaps:.9,settle:0,bleed:1.2},tealSmall:{color:2842467,mottle:.9,gran:.8,scale:3,pool:.4,gaps:.6},lamp:{color:16509368,glow:[16309399,.9],gran:.2,mottle:.2},litWindow:{color:16172131,glow:[15906640,.75],gran:.5,mottle:1,scale:1.5,haze:.2,pool:.8},siding:{color:10196365,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,1,0],perUnit:5.2,alpha:.42,width:.7,wobble:.14}},roof:{color:9078143,mottle:1.2,gran:.8,scale:.4,streak:[.4,1.8],pool:.7,gaps:.7,haze:.4,hatch:{axis:[0,0,1],perUnit:3.6,alpha:.36,width:.7,wobble:.1}},trim:{color:15986916,mottle:.9,gran:.8,scale:.9,pool:.7,gaps:.7,haze:.4},porcelain:{color:16184558,mottle:.5,gran:.4,scale:1.4,pool:.5,gaps:.2,bleed:.5,settle:.8},almond:{color:15129282,mottle:.8,gran:.6,scale:1.2,pool:.6,gaps:.3,bleed:.8,settle:.8},chrome:{color:12963793,mottle:1,gran:.3,scale:2.4,streak:[2.2,.5],pool:.4,gaps:.6,bleed:1.4},brass:{color:12885066,mottle:.9,gran:.5,scale:2.4,pool:.4,gaps:.4,bleed:1},lumber:{color:14928022,mottle:.9,gran:.6,scale:1.2,streak:[.3,2.6],drip:[.25,1.4],pool:.7,gaps:.5,hatch:{axis:[1,0,1],perUnit:26,alpha:.14,width:.6,wobble:1.8}},backer:{color:11907752,mottle:1,gran:1,scale:.6,pool:.6,gaps:.5},membrane:{color:15633221,mottle:1.2,gran:.9,scale:.7,streak:[1,.5],pool:.8,gaps:.5,bleed:1},grout:{color:13221038,mottle:.7,gran:.9,scale:.8,pool:.3,gaps:.2},wallTile:{color:15260108,mottle:.7,gran:.5,scale:2.2,pool:.9,gaps:.3,settle:.6,ink:.45},pex:{color:13780282,mottle:.6,gran:.4,scale:3,pool:0,gaps:0},leaf:{color:8231548,mottle:1.2,gran:.8,scale:6,pool:0,gaps:0,bleed:1.6,ink:.5},fabric:{color:3108210,mottle:1.3,gran:1,scale:2.4,pool:.8,gaps:.6,settle:.6,bleed:1.2},skin:{color:14198402,mottle:.7,gran:.4,scale:3,pool:0,gaps:0,bleed:.8,soft:.06},cloth:{color:3356218,mottle:1,gran:.7,scale:2.6,pool:0,gaps:.3,bleed:1,soft:.05},fur:{color:15855076,mottle:.9,gran:.9,scale:4,pool:0,gaps:0,bleed:.8,soft:.07},vanPaint:{color:8224900,mottle:1.1,gran:.6,scale:.45,streak:[2.2,.6],drip:[.4,.9],pool:0,gaps:0,settle:.6,bleed:1.2},darkSiding:{color:3882303,mottle:1.1,gran:.8,scale:.4,streak:[.5,1.6],pool:.7,gaps:.6,hatch:{axis:[1,0,1],perUnit:4.2,alpha:.5,width:.8,wobble:.1}},rubber:{color:3092015,mottle:.7,gran:.7,scale:2,pool:0,gaps:.3},lawn:{color:10135672,mottle:1.2,gran:.9,scale:.25,pool:0,gaps:.2,bleed:1.4}};function H0(o,e={}){let t=dt[o];if(!t)throw new Error(`npr.surface: no surface called "${o}"`);let{color:a,...n}={...t,...e};return p0(a,n)}var an=new v.Color;var rn=`
${Te}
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
`;var ko=`
uniform sampler2D tColor;
uniform sampler2D tInk;
#ifdef NPR_DEPTH_EDGES
uniform sampler2D tDepth;
uniform vec2 uNearFar;
#endif
${Te}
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
`,He=class{constructor(e,t={}){if(this.renderer=e,this.mode=t.mode||"post",this.samples=t.samples??0,this.depthEdges=!!t.depthEdges,Ee.direct=this.mode!=="post",this.mode==="post"&&!Ee.mrt&&(Ee.mrt=!0,bo()),this.noiseRT=go(e,256),this.noise=this.noiseRT.texture,u0.uNoise.value=this.noise,u0.uDirect.value=Ee.direct?1:0,this.look={deckle:new v.Vector4(14,14,14,14),deckleShape:new v.Vector4(26,80,5,1),deckleScale:!0,washAll:1,lightDir:new v.Vector3(-.25,.85,.46).normalize()},this.deckleK=1,this.rt=null,this.clearInk=new Float32Array([.5,.5,0,0]),this.paperClear=new v.Color,this.size=new v.Vector2(2,2),this.dpr=1,this.line=[t.lineWidth??1.15,t.wobble??1.5],this.mode==="post"){this.mat=new v.ShaderMaterial({uniforms:{...u0,tColor:{value:null},tInk:{value:null},tDepth:{value:null},uNearFar:{value:new v.Vector2(.1,100)},uLine:{value:new v.Vector4(this.line[0],this.line[1],t.lifts??.7,t.crease??.72)},uPost:{value:new v.Vector4(t.pooling??.16,t.poolRadius??2.6,t.colorWobble??.6,1)}},defines:this.depthEdges?{NPR_DEPTH_EDGES:1}:{},vertexShader:zt,fragmentShader:ko,depthTest:!1,depthWrite:!1,blending:v.NoBlending}),this.mat.toneMapped=!1,this.fsScene=new v.Scene;let a=new v.Mesh(At(),this.mat);a.frustumCulled=!1,this.fsScene.add(a),this.fsCam=new v.Camera}}setSize(e,t,a,n){if(this.size.set(e,t),this.dpr=a,u0.uRes.value.set(e,t),u0.uDpr.value=a,n&&(this.deckleK=Math.min(1,Math.max(.4,n/820))),this.mode!=="post")return;if(n){let i=Math.min(1,Math.max(.72,n/820)),l=this.mat.uniforms.uLine.value;l.x=this.line[0]*i,l.y=this.line[1]*i}this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose());let r=this.depthEdges?new v.DepthTexture(e,t):null;this.rt=new v.WebGLRenderTarget(e,t,{count:2,samples:this.samples,depthBuffer:!0,depthTexture:r,type:v.UnsignedByteType,format:v.RGBAFormat,minFilter:v.LinearFilter,magFilter:v.LinearFilter,generateMipmaps:!1}),this.mat.uniforms.tColor.value=this.rt.textures[0],this.mat.uniforms.tInk.value=this.rt.textures[1],this.mat.uniforms.tDepth.value=r}setInk(e){this.mat&&(this.mat.uniforms.uPost.value.w=e)}setPooling(e){this.mat&&(this.mat.uniforms.uPost.value.x=e)}render(e,t,a){let n=this.renderer;u0.uNoise.value=this.noise,u0.uRes.value.copy(this.size),u0.uDpr.value=this.dpr,u0.uDirect.value=this.mode==="post"?0:1;let r=this.look,i=r.deckleScale?this.deckleK:1;if(u0.uDeckle.value.copy(r.deckle),u0.uDeckleShape.value.set(r.deckleShape.x*i,r.deckleShape.y*i,r.deckleShape.z,r.deckleShape.w),u0.uWashAll.value=r.washAll,u0.uLightDir.value.copy(r.lightDir),n.info.reset(),n.autoClear=!1,this.mode==="post"){let l=u0.uPaper.value;this.paperClear.setRGB(l.x,l.y,l.z),n.setRenderTarget(this.rt),n.setClearColor(this.paperClear,1),n.clear(!0,!0,!1);let d=n.getContext();d.clearBufferfv(d.COLOR,1,this.clearInk),n.render(e,t),n.setRenderTarget(null),n.setClearColor(0,0),n.clear(!0,!0,!1),this.mat.uniforms.uNearFar.value.set(t.near,t.far),n.render(this.fsScene,this.fsCam)}else n.setRenderTarget(null),n.setClearColor(0,0),n.clear(!0,!0,!1),n.render(e,t);a&&a.children.length&&(n.clearDepth(),n.render(a,t))}restore(){this.noiseRT&&Pt(this.renderer,this.noiseRT)}dispose(){this.rt&&(this.rt.dispose(),this.rt.depthTexture&&this.rt.depthTexture.dispose(),this.rt=null),this.noiseRT&&(this.noiseRT.dispose(),this.noiseRT=null),u0.uNoise.value===this.noise&&(u0.uNoise.value=null),this.mat&&(this.mat.dispose(),this.fsScene.children[0].geometry.dispose(),this.mat=null)}};var ke=new URLSearchParams(location.search);var ft=new A.Vector2,Ve=class extends _e{constructor(e,t={}){super(e,{fov:24,near:1,far:400,...t,env:!1,antialias:!1,toneMapping:A.NoToneMapping,shadowAutoUpdate:!1,infoAutoReset:!1,dprCaps:t.dprCaps||{high:2,mid:2,low:1}}),ke.has("dpr")&&(this.dpr=parseFloat(ke.get("dpr"))||1,this.dprFixed=!0,this.renderer.setPixelRatio(this.dpr)),ke.get("shadows")==="0"&&(this.renderer.shadowMap.enabled=!1),this.path=t.path||ke.get("path")||(this.tier==="low"?"direct":"post"),this.path==="direct"&&this.camera.layers.enable(Ct),this.overlay=new A.Scene,this.pipe=new He(this.renderer,{mode:this.path,depthEdges:t.depthEdges??this.tier==="high",pooling:t.pooling??.5,...t.pipeline||{}}),this.look=this.pipe.look,this._before=[],this._cleanup=[],this.frames=0,this.degraded=0,this._glSeen=new Set,this._glPrograms=-1,this._glAlways=ke.get("glcheck")==="1",Ht&&Ht.push(this),this.sun=new A.DirectionalLight(16777215,1),this.sun.castShadow=this.renderer.shadowMap.enabled;let a=this.tier==="high"?1024:512;this.sun.shadow.mapSize.set(a,a),this.scene.add(this.sun,this.sun.target),this.setSun(t.sun||{}),this.resize()}setSun({dir:e,radius:t=9,center:a=[0,0,0]}={}){e&&this.look.lightDir.set(e[0],e[1],e[2]).normalize();let n=this.look.lightDir,r=this.sun;r.target.position.set(a[0],a[1],a[2]),r.position.copy(r.target.position).addScaledVector(n,t*1.6+2);let i=r.shadow.camera;i.left=-t,i.right=t,i.top=t,i.bottom=-t,i.near=.5,i.far=t*3.4+6,i.updateProjectionMatrix(),r.shadow.bias=-.0012,r.shadow.normalBias=Math.max(.03,3.2*t/r.shadow.mapSize.x),r.target.updateMatrixWorld(),r.updateMatrixWorld(),this.sunRadius=t,u0.uSunInv.value=1/(2*t),this.shadowsDirty()}shadowsDirty(){this.renderer.shadowMap.needsUpdate=!0,this.invalidate()}beforeDraw(e){return this._before.push(e),()=>{let t=this._before.indexOf(e);t>=0&&this._before.splice(t,1)}}onDispose(e){return this._cleanup.push(e),e}dispose(){if(!this.disposed){for(let e of this._cleanup.splice(0))try{e()}catch(t){console.warn(t)}this._before.length=0,this.onDrawn=null,this.pipe.dispose(),this.sun.shadow&&this.sun.shadow.dispose(),super.dispose();try{this.renderer.forceContextLoss()}catch{}}}_restored(){this.pipe.restore(),this.renderer.shadowMap.needsUpdate=!0,this._glPrograms=-1}_sized(e,t){this.pipe&&(this.renderer.getDrawingBufferSize(ft),this.pipe.setSize(ft.x,ft.y,this.dpr,Math.min(e,t)))}draw(){if(this.disposed)return;u0.uSunInv.value=1/(2*this.sunRadius);for(let n of this._before)n(this.camera);let e=this.renderer.shadowMap,t=e.enabled&&e.needsUpdate;this.pipe.render(this.scene,this.camera,this.overlay);let a=this.renderer.info.render;t?(this.shadowCalls=a.calls,this._recount||(this._recount=!0,setTimeout(()=>{this._recount=!1,this.invalidate()},0))):(this.calls=a.calls,this.tris=a.triangles),this.frames++,this._glCheck(),this.onDrawn&&this.onDrawn()}_glCheck(){let e=this.renderer.info.programs?this.renderer.info.programs.length:0;if(!this._glAlways&&this.frames>3&&e===this._glPrograms)return;this._glPrograms=e;let t=this.renderer.getContext();for(let a=0;a<4;a++){let n=t.getError();if(n===t.NO_ERROR||n===t.CONTEXT_LOST_WEBGL)break;if(this._glSeen.has(n))continue;this._glSeen.add(n);let r=n===t.INVALID_OPERATION?"INVALID_OPERATION":n===t.INVALID_VALUE?"INVALID_VALUE":n===t.INVALID_ENUM?"INVALID_ENUM":n===t.INVALID_FRAMEBUFFER_OPERATION?"INVALID_FRAMEBUFFER_OPERATION":n===t.OUT_OF_MEMORY?"OUT_OF_MEMORY":"0x"+n.toString(16);console.error(`[npr] WebGL error ${r} while drawing this stage (${this.path==="post"?"paper pass":"direct"}). The usual cause: a material in stage.scene that does not come from js/npr.js or js/world.js. See v2/notes/engine.md, 3.1.`)}}_adapt(e,t){super._adapt(e,t),t&&this.dpr<=1&&this.slowFrames>45&&this.degraded<2&&(this.slowFrames=0,this.degraded++,this.degraded===1?this.pipe.setPooling(0):(this.renderer.shadowMap.enabled=!1,this.sun.castShadow=!1))}toScreen(e,t={}){let a=Ro.copy(e).project(this.camera);return t.x=(a.x*.5+.5)*this.width,t.y=(.5-a.y*.5)*this.height,t.z=a.z<1?1:-1,t}},Ro=new A.Vector3;var Ht=null;import*as R0 from"three";import{RoundedBoxGeometry as Ao}from"three/addons/RoundedBoxGeometry.js";import*as O from"three";var mn=1600/687;var xn=new O.TextureLoader;var gn=`
#ifdef NPR_MRT
layout(location = 1) out highp vec4 gInk;
#endif
${Te}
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
`;var bn=new O.Vector3;var vn=new O.Quaternion,yn=new O.Vector3;var wn={value:new O.Vector2(16,36)};var Mn=new O.Vector3,En=new O.Vector3,Tn=new O.Vector3;var zo=new O.Matrix4;function Le(o,e=3){let t=0,a=0;for(let p of o)t+=p.geo.attributes.position.count,a+=p.geo.index?p.geo.index.count:p.geo.attributes.position.count;let n=new Float32Array(t*3),r=new Float32Array(t*3),i=new Float32Array(t*2),l=new Float32Array(t*3),d=new Float32Array(t),s=new(t>65535?Uint32Array:Uint16Array)(a),c=new O.Vector3,f=new O.Matrix3,u=0,E=0;o.forEach((p,b)=>{let h=p.geo,k=p.matrix||zo;f.getNormalMatrix(k);let T=h.attributes.position,w=h.attributes.normal,z=h.attributes.uv,C=h.attributes.color,I=ae(p.color??16777215);for(let x=0;x<T.count;x++){c.fromBufferAttribute(T,x).applyMatrix4(k),n[(u+x)*3]=c.x,n[(u+x)*3+1]=c.y,n[(u+x)*3+2]=c.z,c.fromBufferAttribute(w,x).applyMatrix3(f).normalize(),r[(u+x)*3]=c.x,r[(u+x)*3+1]=c.y,r[(u+x)*3+2]=c.z,z&&(i[(u+x)*2]=z.getX(x),i[(u+x)*2+1]=z.getY(x));let q=C?C.getX(x):1;l[(u+x)*3]=Math.min(1,I.x*q),l[(u+x)*3+1]=Math.min(1,I.y*q),l[(u+x)*3+2]=Math.min(1,I.z*q),d[u+x]=p.id??b}if(h.index)for(let x=0;x<h.index.count;x++)s[E++]=h.index.getX(x)+u;else for(let x=0;x<T.count;x++)s[E++]=u+x;u+=T.count});let g=new O.BufferGeometry;return g.setAttribute("position",new O.BufferAttribute(n,3)),g.setAttribute("normal",new O.BufferAttribute(r,3)),g.setAttribute("uv",new O.BufferAttribute(i,2)),g.setAttribute("color",new O.BufferAttribute(l,3)),g.setAttribute("aId",new O.BufferAttribute(d,1)),g.setIndex(new O.BufferAttribute(s,1)),g.computeBoundingSphere(),g.computeBoundingBox(),g.userData.nprBorder=e,g}var K=(o=0,e=0,t=0,a=0,n=0,r=0,i=[1,1,1])=>new O.Matrix4().compose(new O.Vector3(o,e,t),new O.Quaternion().setFromEuler(new O.Euler(n,a,r,"YXZ")),new O.Vector3(...i));var Po=Math.PI,Y=Po/2,l0=(...o)=>new R0.Vector3(...o),w0=(o,e)=>{let t=new R0.Group;return t.name=e,o.add(t),t};function _0(o,e,t,a,n=!1){let r=new R0.Mesh(t,a);return r.castShadow=n,r.receiveShadow=!0,r.name=e,o.add(r),r}var V0=(o,e,t,a,n,r=0,i=0,l=0,d)=>({geo:o,color:n,id:d,matrix:new R0.Matrix4().makeRotationFromEuler(new R0.Euler(r,i,l,"YXZ")).setPosition(e,t,a)});function S(o,e,t,a,n,r,i=16777215,l=0){return V0(l?new Ao(a,n,r,1,l):new R0.BoxGeometry(a,n,r),o,e,t,i)}var J=(o,e,t,a,n,r,i=0,l=0,d=24)=>V0(new R0.CylinderGeometry(a,a,n,d),o,e,t,r,i,0,l);function S0(o,e,t,a=p0(16777215,{vertexColors:!0,partId:!0}),n=!1,r=3){let i=Le(t,r);for(let l of t)l.geo.dispose();return _0(o,e,i,a,n)}function Ne(o,e,t=.42){D0(o,e),o.traverse(a=>{let n=a.material?.uniforms;if(!n?.uInkW)return;let r=a.userData.preset??={ink:n.uInkW.value,hatch:n.uHatch.value.y,edge:n.uEdge.value.y,rim:n.uRim.value.y,sheen:n.uSheen.value},i=t+(1-t)*e;n.uInkW.value=r.ink*i,n.uHatch.value.y=r.hatch*i,n.uEdge.value.y=r.edge*i,n.uRim.value.y=r.rim*i,n.uSheen.value=r.sheen*e})}function Bt(o,{cx:e,cz:t,width:a,depth:n,thickness:r=.2,markWidth:i}){let l=t+n/2;return{base:S0(o,"Limestone plinth",[S(e,-r/2-.022,t,a,r,n,16777215,.014)],H0("stone",{color:14998214,ink:.72,lowEdge:1})),...Co(o,e,-r/2-.022,l,i)}}function Co(o,e,t,a,n){let r=document.createElement("canvas").getContext("2d");r.canvas.width=1536,r.canvas.height=160,r.font="600 118px Inter",r.textAlign="center",r.fillStyle="#2C2B2E";let i="DuetRight · West Seattle",l=r.measureText("D");r.fillText(i,768,121,1490);let d=n*160/1536,s=It(new R0.CanvasTexture(r.canvas),n,d,{gran:0,mottle:0,cast:0});s.name="Maker",s.position.set(e,t,a+.002),o.add(s);let c=s.position.x-Math.min(r.measureText(i).width,1490)*n/3072;return{mark:s,measure(f){let u=s.position.y+(l.actualBoundingBoxAscent-41)*d/160,E=s.position.y-(41+l.actualBoundingBoxDescent)*d/160;s.updateWorldMatrix(!0,!1);let g=(w,z)=>f.toScreen(l0(w-s.position.x,z-s.position.y,0).applyMatrix4(s.matrixWorld)),p=g(c,u),b=g(c,E),h=Math.hypot(p.x-b.x,p.y-b.y),k=d*118/160,T=g(c,E).y-g(c,E+k).y;return s.visible=h>=7&&T>=9.6,{cap:h,emPx:T,visible:s.visible,corners:[p,b,g(2*e-c,u),g(2*e-c,E)]}}}}function Oe(o){let e=new Set;o.traverse(t=>{if(t.isInstancedMesh&&e.add(t),t.geometry&&e.add(t.geometry),t.material){e.add(t.material);let a=t.material.uniforms?.uMap?.value;a&&e.add(a)}});for(let t of e)t.dispose();return o.removeFromParent(),e.size}import*as Fe from"three";var Re=Math.PI/180,P0=(o,e=0,t=1)=>o<e?e:o>t?t:o,I0=o=>(o=P0(o),o*o*(3-2*o)),me=o=>1-(1-P0(o))**3,re=(o,e,t)=>o+(e-o)*t,Se=(o,e,t=1.4)=>P0(o*(1+t)-t*e);function Vt({stage:o,model:e,world:t,stops:a,make:n,refresh:r,lens:i,quiet:l}){let d,s,c=0,f=!1,u=()=>window.DRTourNow,E=o.camera,g=i?new Fe.PerspectiveCamera(26,1,.2,60):E;i&&(g.layers.mask=E.layers.mask);function p(){if(d||f)return!!d;let R=new Fe.Group;R.name="Tour",R.visible=!1,o.scene.add(R);try{d=n({stage:o,root:R}),d.root=R,_t(R),o.onDispose(()=>Oe(R))}catch(U){f=!0,R.removeFromParent(),console.error(U)}return!!d}let b=new Map;function h(R){return(U,N=d.tracks[U])=>{let H=N[0];for(let e0=1;e0<N.length;e0++){let[r0,c0,g0,z0,A0,b0]=N[e0],y0=b.get(r0)??b.set(r0,a.indexOf(r0)).get(r0),d0=typeof A0=="function"?A0():A0;if(y0<R.n)H=d0;else if(y0===R.n){let E0=R.cue(c0,g0,z0);b0==="step"?E0>=1&&(H=d0):H=re(H,d0,b0==="line"?E0:I0(E0))}else break}return H}}let k=["yaw","pitch","w","h","x","y","z","fov"],T=(R,U)=>{let N={fov:R.fov||26,yaw:R.yaw,pitch:R.pitch,w:R.w,h:R.h,x:R.at[0],y:R.at[1],z:R.at[2],...U?R.tall:{}};return U&&R.tall?.at&&([N.x,N.y,N.z]=R.tall.at),N};function w(R){let U=o.width<o.height*.9,N=T(d.home,U);for(let d0=0;d0<=R.n;d0++)for(let[E0,B0,h0,de]of d.cameras[a[d0]]||[]){let fe=d0<R.n?1:I0(R.cue(E0,B0,h0));if(fe<=0)continue;let O0=T(de,U);for(let k0 of k)N[k0]=re(N[k0],O0[k0],fe)}let H=R.off,e0=R.calm?0:1,r0=P0(N.yaw+1.5*e0*Math.sin(R.all*.23)-H.az/Re,...d.around||[-75,80]),c0=P0(N.pitch+.6*e0*Math.sin(R.all*.17+1)+H.el/Re,...d.tilt||[-4,86]),g0=N.fov,z0=Math.tan(g0*Re/2),A0=Math.max(N.h/z0,N.w/(z0*g.aspect))/H.zoom,b0=r0*Re,y0=c0*Re;g.fov=g0,g.near=.2,g.position.set(N.x+Math.sin(b0)*Math.cos(y0)*A0,N.y+Math.sin(y0)*A0,N.z+Math.cos(b0)*Math.cos(y0)*A0),g.rotation.set(-y0,b0,0,"YXZ"),g.updateProjectionMatrix(),g.updateMatrixWorld(),t?.update(g),d.seen?.(r0,c0,R,g)}function z(){let R=o.look,U=o.sun;s={deckle:R.deckle.clone(),shape:R.deckleShape.clone(),scale:R.deckleScale,dir:R.lightDir.toArray(),center:U.target.position.toArray(),radius:o.sunRadius,fov:g.fov,near:g.near,recount:o._recount},i&&(o.camera=g),R.deckle.set(0,0,0,0),R.deckleShape.set(0,0,0,0),R.deckleScale=!1,e.visible=!1,d.root.visible=!0,o._recount=!0,l?.(!0),d.enter?.()}let C=0,I;function x(){let R=u();if(!R?.on||!p())return;s||z();let U=o.canvas,N=Math.max(1,U.clientWidth),H=Math.max(1,U.clientHeight);if((N!==o.width||H!==o.height||c!==o.asked)&&(o.asked=c,o.desired=c?Math.min(devicePixelRatio||1,o.dprMax)*c:void 0,o.resize()),!I){I={};for(let r0 of a)I[r0]=C,C+=window.DR_TOUR_TIMING[r0].length}let e0={id:R.id,n:a.indexOf(R.id),t:R.t,cue:R.cue,calm:R.calm,off:R.off,all:I[R.id]+R.t,tall:N<H*.9};e0.val=h(e0),d.sun&&o.setSun(d.sun(e0)),d.update(e0),w(e0),o.renderer.shadowMap.needsUpdate=!0,o.draw()}return{get active(){return!!s},frame:x,build:p,exit(){if(!s)return;let R=o.look;R.deckle.copy(s.deckle),R.deckleShape.copy(s.shape),R.deckleScale=s.scale,o.setSun({dir:s.dir,center:s.center,radius:s.radius}),g.fov=s.fov,g.near=s.near,o._recount=!1,i&&(o.camera=E),l?.(!1),d.leave?.(),d.root.visible=!1,e.visible=!0,s=null,c=0,o.asked=0,o.desired=void 0,o.resize(),o.renderer.shadowMap.needsUpdate=!0,r()},quality(R){c=R},point:R=>d?d.spots.point(R):null,get set(){return d},stage:o}}var ut=class extends Ve{resize(){if(this.disposed)return;let e=Math.sqrt(32e5/Math.max(1,this.canvas.clientWidth*this.canvas.clientHeight));this.dprWant=Math.min(this.desired??Math.min(devicePixelRatio||1,this.dprMax),e),this.dpr!==this.dprWant&&(this.dpr=this.dprWant,this.renderer.setPixelRatio(this.dpr)),super.resize()}invalidate(){}_tick(){this.running=!1}};function Lt({make:o,stops:e}){let t=document.querySelector(".dr3d[data-dr-page]"),a=t.querySelector(".hero .sheet"),n=a.querySelector(".drawing"),r=t.querySelector(".tour-start"),i;function l(){let s=document.createElement("div"),c=document.createElement("canvas");s.className="drawing tour-own",s.style.visibility="hidden",s.setAttribute("aria-hidden","true"),s.append(c),n.after(s);let f=()=>{s.remove(),window.DRTourNow?.on||r.classList.add("none")};if(!c.getContext("webgl2",{alpha:!0,antialias:!1,powerPreference:"high-performance"}))return f();try{i=new ut(c,{near:.35,far:400,fov:24,dprCaps:{high:2,mid:1.5,low:1},sun:{dir:[-.26,.78,.88],radius:2.5,center:[.75,1,.3]}}),i.fail=f;let u=w0(i.scene,"Model");i.onDispose(()=>Oe(u));let E=Vt({stage:i,model:u,stops:e,make:o,refresh(){},quiet(p){s.style.visibility=p?"visible":"hidden",n.style.visibility=p?"hidden":""}});i.ready=!0,c.addEventListener("webglcontextlost",f),window.DRTourRoom=E,dispatchEvent(new Event("dr-tour-room"));let g=window.requestIdleCallback||(p=>setTimeout(p,900));setTimeout(()=>g(()=>E.build()),600)}catch(u){console.error(u),f()}}if(t.hasAttribute("data-live"))return l();let d=new MutationObserver(()=>{t.hasAttribute("data-live")&&(d.disconnect(),setTimeout(l,400))});d.observe(t,{attributes:!0,attributeFilter:["data-live"]})}import*as we from"three";var K0=Math.PI,J0=(o,e,t)=>new A.Vector3(o,e,t),Go=(o,e)=>new A.Vector2(o,e),$e={black:4012600,nickel:12170151,gold:12885066,brass:12885066,choice:-1};var pt={porcelain:16250351,almond:14931386,quartz:15855075,oak:14072720,walnut:8804668,linen:16051417,teal:1342087},Do=({color:o,...e})=>e,M0=(o,e={})=>p0(16777215,{...Do(dt[o]),vertexColors:!0,partId:!0,shadowWob:.016,...e}),_o={porcelain:()=>M0("porcelain"),metal:()=>M0("black",{mottle:.45}),hw:()=>M0("black",{mottle:.45}),wood:()=>M0("oak",{hatch:{axis:[0,1,0],perUnit:34,alpha:.16,width:.6,wobble:1.2}}),stone:()=>M0("stone",{mottle:.45}),tile:()=>M0("wallTile",{mottle:.45,ink:.55,scale:.8,bleed:.5}),cloth:()=>M0("fabric",{mottle:.8,pool:.3,gaps:.25,side:A.DoubleSide}),drape:()=>M0("fabric",{mottle:.55,pool:.25,gaps:.15,ink:.8,side:A.DoubleSide}),leaf:()=>M0("fabric",{mottle:.5,pool:.3,gaps:.1,ink:.42,side:A.DoubleSide}),paint:()=>M0("trim",{haze:1}),mirror:()=>M0("mirror"),subway:()=>M0("wallTile",{mottle:.4,gran:.5,scale:.4,pool:.7,gaps:.4,settle:.4,bleed:.6,hatch:{axis:[1,0,1],axis2:[0,.305/.076,0],perUnit:1/.305,alpha:.24,width:.7,wobble:.02}}),field:()=>M0("wallTile",{map:Io(),mapRepeat:[1/4,1/16],mottle:.3,gran:.45,scale:.3,pool:.3,gaps:0,settle:0,bleed:.3,ink:.8}),woodv:()=>M0("oak",{streak:[2.4,.3],hatch:{axis:[1,0,1],perUnit:60,alpha:.16,width:.6,wobble:1.2}}),flute:()=>M0("oak",{mottle:.35,gran:.4,scale:.4,streak:[.3,1.4],hatch:null,ink:.55}),soft:()=>M0("stone",{mottle:.25,ink:0}),micro:()=>M0("microcement",{mottle:.75,gran:.6,scale:.35,streak:[1,.5],settle:.6}),lit:()=>M0("lamp",{glow:[16309399,.75]}),glass:()=>Be({color:8628388,opacity:.27,rim:[16,.62]}),frost:()=>M0("mirror",{glow:[14478316,.45],sheen:.5,ink:.7})},Q0=null;function Io(){if(Q0)return Q0;let o=document.createElement("canvas"),e=4,t=16,a=256,n=64,r=o.getContext("2d"),i=l=>`rgb(${l},${l-1},${l-3})`;o.width=e*a,o.height=t*n,r.fillStyle=i(168),r.fillRect(0,0,o.width,o.height);for(let l=0;l<t;l++)for(let d=0;d<e;d++){let s=Math.round(240+14*Math.abs(Math.sin(d*12.99+l*4.13))),c=d*a+2,f=l*n+2;r.fillStyle=i(s),r.fillRect(c,f,a-4,n-4),r.fillStyle="rgba(255,255,255,.55)",r.fillRect(c,f,a-4,2),r.fillStyle="rgba(120,112,98,.2)",r.fillRect(c,f+n-7,a-4,3)}return Q0=new A.CanvasTexture(o),Q0.wrapS=Q0.wrapT=A.RepeatWrapping,Q0.anisotropy=8,Q0.colorSpace=A.NoColorSpace,Q0}var ht=new Map,Ho=o=>(ht.has(o)||ht.set(o,_o[o]()),ht.get(o));var ie=class o{constructor(e){this.name=e,this.p={},this.n=0}add(e,t,a,n=16777215,r){return n===-1?(e="hw",n=16777215):n?.dim&&(e="hw",n=n.dim),(this.p[e]||=[]).push({geo:t,matrix:a,color:n,id:r??++this.n}),this}part(e,t,a){let n=new o(e),r=n.done.bind(n);return n.end=()=>{let i=r();return i.position.set(...t),i.userData.live=!0,(this.moves||=[]).push({name:e,node:i,home:t,...a}),i},n}done(e){let t=new A.Group;t.name=this.name;for(let[a,n]of Object.entries(this.p)){let r=new A.Mesh(Le(n,0),Ho(a));r.name=`${this.name}-${a}`,r.castShadow=a!=="glass"&&a!=="lit"&&a!=="mirror",r.receiveShadow=a!=="drape"&&a!=="leaf",t.add(r)}for(let a of t.children)if(a.name.endsWith("-metal")||a.name.endsWith("-hw")){let n=a.geometry.attributes.normal,r=a.geometry.attributes.color;a.receiveShadow=!1;for(let i=0;i<n.count;i++){let l=n.getY(i),d=Math.max(0,n.getX(i)*-.33+l*.76+n.getZ(i)*.56),s=1+(r.getX(i)<.12?2.1:.95)*d**6-.16*Math.max(0,-l);r.setXYZ(i,r.getX(i)*s,r.getY(i)*s,r.getZ(i)*s)}}return e&&t.add(...e),this.moves&&(t.userData.moves=this.moves),t}};function Ue(o,{seg:e=48,cap0:t=!0,cap1:a=!0}={}){let n=[],r=[];for(let s of o){let c=s.n??2,f=2/c;for(let u=0;u<e;u++){let E=u/e*K0*2,g=Math.cos(E),p=Math.sin(E),b=s.rip?1+s.rip[1]*Math.sin(E*s.rip[0]+(s.rip[2]||0)):1,h=Math.sign(g)*Math.abs(g)**f*s.a*b,k=Math.sign(p)*Math.abs(p)**f*(p>=0?s.b:s.c??s.b)*b;n.push(h+(s.x||0),s.y+(s.lift||0)*g*g,k+(s.z||0))}}let i=(s,c)=>s*e+c%e;for(let s=0;s<o.length-1;s++)for(let c=0;c<e;c++)r.push(i(s,c),i(s+1,c),i(s,c+1),i(s,c+1),i(s+1,c),i(s+1,c+1));let l=(s,c)=>{let f=n.length/3,u=o[s];n.push(u.x||0,u.y,(u.z||0)+(u.b-(u.c??u.b))/2);for(let E=0;E<e;E++)c?r.push(f,i(s,E),i(s,E+1)):r.push(f,i(s,E+1),i(s,E))};t&&l(0,!0),a&&l(o.length-1,!1);let d=new A.BufferGeometry;return d.setAttribute("position",new A.Float32BufferAttribute(n,3)),d.setIndex(r),d.computeVertexNormals(),d}var Bo=(o,e,t=24,a=10)=>new A.TubeGeometry(new A.CatmullRomCurve3(o.map(n=>J0(...n)),!1,"centripetal"),t,e,a),se=(o,e,t=o,a=24)=>new A.CylinderGeometry(t,o,e,a),Vo=(o,e=18)=>new A.SphereGeometry(o,e,Math.ceil(e*.7)),We=(o,e=36)=>{let t=new A.LatheGeometry(o.map(a=>Go(...a)),e);return t.deleteAttribute("uv"),t},Ae=(o,e)=>We([...o].reverse(),e),xe=(o,e,t)=>K(o,e,t,0,K0/2);function je(o,e,t,a,n,r,i){let l=J0(...t),d=J0(...a),s=d.clone().sub(l),c=new A.Quaternion().setFromUnitVectors(J0(0,1,0),s.clone().normalize());o.add(e,new A.CapsuleGeometry(n,s.length(),n<.005?2:4,n<.005?6:12),new A.Matrix4().compose(l.add(d).multiplyScalar(.5),c,J0(1,1,1)),r,i)}function Lo(o,e,t=.02,a=14){let n=o.map(l=>J0(...l)),r=new A.CurvePath,i=n[0];for(let l=1;l<n.length-1;l++){let d=n[l-1].clone().sub(n[l]),s=n[l+1].clone().sub(n[l]),c=Math.min(t,d.length()/2.01,s.length()/2.01),f=n[l].clone().addScaledVector(d.normalize(),c),u=n[l].clone().addScaledVector(s.normalize(),c);r.add(new A.LineCurve3(i,f)),r.add(new A.QuadraticBezierCurve3(f,n[l].clone(),u)),i=u}return r.add(new A.LineCurve3(i,n[n.length-1])),new A.TubeGeometry(r,18*n.length,e,a)}var No=o=>o==="black"?10133147:o==="choice"?8356737:3422522,Oo=o=>o==="black"?8157555:10657688;function xt({hardware:o="black",r:e=.082,turned:t=0,live:a=!1}={}){let n=new ie("valve"),r=$e[o],i=e;n.add("metal",Ae([[0,.0095],[e-.0035,.0095],[e,.006],[e,0],[0,0]],64),xe(0,i,0),r),n.add("metal",Ae([[0,.05],[.0165,.05],[.0185,.048],[.0185,.004]],36),xe(0,i,0),r);let l=a?n.part("lever",[0,i,0],{turn:["z",1.15],label:"water"}):n,d=new A.Matrix4().makeRotationZ(t*1.15).multiply(new A.Matrix4().makeTranslation(0,-e*.55,.0555));return l.add("metal",G0(.0155,e*1.32,.011,.0035,3),a?d:new A.Matrix4().makeTranslation(0,i,0).multiply(d),r),n.done(a?[l.end()]:null)}function Ot({hardware:o="black",arm:e=.15,r:t=.078,tilt:a=.72}={}){let n=new ie("angled-head"),r=$e[o],i=.16,l=[0,i-e*.42,e];n.add("metal",Ae([[0,.009],[.027,.009],[.031,.006],[.032,0],[0,0]],40),xe(0,i,0),r),n.add("metal",Lo([[0,i,.004],[0,i,e*.52],l],.0108,.03,16),K(),r);let d=J0(0,-Math.cos(a),Math.sin(a)),s=J0(...l),c=u=>new A.Matrix4().makeTranslation(0,s.y+d.y*u,s.z+d.z*u).multiply(new A.Matrix4().makeRotationX(-a));n.add("metal",Vo(.0165,22),K(...l),r),n.add("metal",se(.0175,.016,.0165,28),c(.018),r),n.add("metal",We([[t-.004,0],[t,.003],[t,.0075],[t-.004,.011],[t*.72,.0165],[t*.42,.026],[.02,.036],[.0165,.044],[0,.044]],60),c(.066),r,20),n.add("paint",We([[0,5e-4],[t-.008,5e-4],[t-.004,0]],60),c(.0662),Oo(o),21);let f=3420719;for(let[u,E]of[[.016,6],[.034,12],[.052,18]])for(let g=0;g<E;g++){let p=g/E*K0*2;n.add("metal",new A.CircleGeometry(.0034,12).rotateX(K0/2),c(.0669).multiply(new A.Matrix4().makeTranslation(Math.cos(p)*u*t/.07,0,Math.sin(p)*u*t/.07)),f,21)}return n.done()}function Ft({length:o=.8,hardware:e="nickel",style:t="slots",fill:a=13616304}={}){let n=new ie("linear-drain"),r=$e[e],i=o,l=.075;n.add("metal",G0(i+.012,.004,l+.012,.001,1),K(0,.001,0),t==="tilein"?ze(a,.72):790031,44),t!=="tilein"&&n.add("metal",G0(i-.006,.002,l-.006,5e-4,1),K(0,.0035,0),No(e));let d=t==="tilein"?.0022:.005;for(let s of[-1,1])n.add("metal",G0(i,.012,d,d*.3,1),K(0,.008,s*(l/2-d/2)),r,44),n.add("metal",G0(d,.012,l,d*.3,1),K(s*(i/2-d/2),.008,0),r,44);if(t==="tilein")n.add("micro",G0(i-.0065,.0095,l-.0065,.001,1),K(0,.0088,0),a);else if(t==="grid"){let s=Math.round(i/.0235);for(let c=1;c<s;c++)n.add("metal",G0(.0052,.006,l-.008,.001,1),K(-i/2+.004+c*(i-.008)/s,.0085,0),r,40);for(let c of[-.5,.5])n.add("metal",G0(i-.008,.006,.0052,.001,1),K(0,.0086,c*.0225),r,41)}else{let s=Math.round(i/.026);for(let c=0;c<s;c++)n.add("metal",G0(.0125,.006,l-.02,.002,1),K(-i/2+.014+c*(i-.028)/(s-1),.0085,0),r);for(let c of[-1,1])n.add("metal",G0(i-.014,.0045,.006,.001,1),K(0,.007,c*(l/2-.012)),r)}return n.done()}var Nt=14466444,mt=12614736,ze=(o,e)=>{let t=new A.Color(o);return new A.Color(Math.min(1,t.r*e),Math.min(1,t.g*e),Math.min(1,t.b*e)).getHex()};function Ut({frame:o=!0}={}){let e=new ie("valve-body"),t=13082702,a=.46,n=-.045;if(o){for(let r of[-1,1])e.add("woodv",G0(.038,.92,.089,.003,1),K(r*.222,.46,-.0445),ze(Nt,r>0?1:.95));e.add("wood",G0(.406,.14,.038,.003,1),K(0,a,-.0705),ze(Nt,.88));for(let r of[-1,1])for(let i of[-.04,.04])e.add("metal",se(.0045,.003,.0045,10),K(r*.243,a+i,-.07,0,0,K0/2),10133664)}e.add("metal",Ue([{y:-.036,a:.032,b:.026,n:3},{y:-.028,a:.038,b:.031,n:3},{y:.028,a:.038,b:.031,n:3},{y:.036,a:.032,b:.026,n:3}],{seg:32}),K(0,a,n+.022),t),e.add("metal",Ae([[0,.062],[.008,.062],[.0085,.044],[.017,.043],[.018,.024],[.026,.023],[.027,0]],28),xe(0,a,n+.045),t),e.add("metal",Ae([[.044,.02],[.05,.02],[.05,0],[0,0]],40),xe(0,a,n+.05),6056562);for(let[r,i]of[[-1,13124911],[1,3111336]])je(e,"metal",[r*.036,a,n+.022],[r*.075,a,n+.022],.0145,t),e.add("metal",new A.CylinderGeometry(.02,.02,.018,6),K(r*.07,a,n+.022,0,0,K0/2),t),e.add("metal",se(.008,.012),xe(r*.055,a,n+.04),ze(t,.8)),e.add("metal",G0(.012,.003,.004,.001,1),K(r*.055,a,n+.047),6113826),e.add("metal",Bo([[r*.075,a,n+.022],[r*.115,a,n+.022],[r*.135,a-.018,n+.022],[r*.138,a-.06,n+.022],[r*.138,.03,n+.022]],.0105,40,12),K(),mt),e.add("metal",se(.0132,.022),K(r*.138,a-.07,n+.022),ze(mt,1.1)),e.add("metal",se(.0114,.03),K(r*.138,.14,n+.022),i);for(let r of[-1,1])e.add("metal",se(.0165,.03),K(0,a+r*.048,n+.022),t),je(e,"metal",[0,a+r*.06,n+.022],[0,a+r*.43,n+.022],.0105,mt);if(o)for(let[r,i]of[[0,.8],[-.138,.24],[.138,.24]])e.add("metal",new A.TorusGeometry(.0125,.0028,6,20,K0).rotateX(K0/2),K(r,i,n+.022,0,0),10133664);return e.done()}function Wt({w:o=.5,d:e=.085,hardware:t="black"}={}){let a=new ie("niche-set"),n=$e[t],r=-e*.45,i=(l,d,s,c)=>{a.add("porcelain",We([[0,0],[d*.92,0],[d,.006],[d,s*.74],[d*.86,s*.84],[d*.36,s*.9],[d*.34,s]],26),K(l,0,r),c),a.add("cloth",new A.CylinderGeometry(d*1.012,d*1.012,s*.3,20,1,!0,-.9,1.8),K(l,s*.42,r),16051417),a.add("metal",se(d*.42,.012),K(l,s+.004,r),n),je(a,"metal",[l,s+.01,r],[l,s+.03,r],.003,n),je(a,"metal",[l-.004,s+.034,r],[l+.026,s+.031,r+.012],.0046,n)};if(i(-o*.36,.027,.15,16051936),i(-o*.36+.068,.027,.13,pt.teal),o>.3){let l=(d,s,c)=>a.add("cloth",Ue([{y:0,a:s-.003,b:.028,n:4},{y:.004,a:s,b:.031,n:4},{y:.018,a:s,b:.031,n:4},{y:.022,a:s-.003,b:.028,n:4}]),K(o*.31,d,r),c);l(0,.062,pt.linen),l(.0235,.06,14272418),l(.047,.06,pt.linen)}return o>.45&&(a.add("porcelain",Ue([{y:0,a:.045,b:.028},{y:.008,a:.055,b:.034},{y:.011,a:.054,b:.033},{y:.007,a:.044,b:.025}],{seg:28}),K(.02,0,r),16250351),a.add("porcelain",Ue([{y:0,a:.028,b:.018},{y:.005,a:.032,b:.021},{y:.015,a:.032,b:.021},{y:.021,a:.025,b:.015}],{seg:28}),K(.02,.008,r),15323816)),a.done()}import*as Z from"three";var U0={black:4012600,brass:12885066,nickel:11845828,copper:12614736,screw:9146256},ge=14928022;var Xe=14079434,ee=15633221;var q0=o=>{let e=Math.sin(o*127.1+11.7)*43758.5453;return e-Math.floor(e)},s0=(o,e)=>[16,8,0].reduce((t,a)=>t|Math.min(255,Math.round((o>>a&255)*e))<<a,0);var $0=(o,e={})=>H0(o,{color:16777215,vertexColors:!0,partId:!0,lowEdge:.6,...e}),jt={tile:o=>$0("wallTile",{mottle:.55,ink:.62,...o}),stone:o=>$0("stone",{mottle:.5,...o}),wood:o=>$0("lumber",{mottle:.8,...o}),board:o=>$0("backer",{mottle:.6,gran:.7,...o}),metal:o=>$0("black",{mottle:.45,sheen:.18,...o}),membrane:o=>$0("membrane",{border:!1,mottle:.95,...o}),plaster:o=>$0("trim",{mottle:.6,...o}),micro:o=>$0("microcement",{mottle:.75,gran:.6,scale:.35,streak:[1,.5],settle:.5,border:!1,lowEdge:0,...o}),porcelain:o=>$0("porcelain",{sheen:.1,...o})},le=(o,e,t,a,n=!0,r)=>S0(o,e,t,typeof a=="string"?jt[a](r):a,n,0);function te(o,e,t=0,a=0,n=0,r=0,i=!1){return i&&e.traverse(l=>{if(!l.isMesh)return;let d=l.geometry;if(d.scale(-1,1,1),d.index){let c=d.index.array;for(let f=0;f<c.length;f+=3){let u=c[f];c[f]=c[f+1],c[f+1]=u}}let s=d.attributes.normal;for(let c=0;c<s.count;c++)s.setXYZ(c,s.getX(c),s.getY(c),s.getZ(c));d.computeBoundingSphere(),d.computeBoundingBox()}),e.position.set(t,a,n),e.rotation.y=r,o.add(e),e}function Ye(o){let e=new Map;return o.traverse(t=>{if(!(!t.isMesh||!t.material?.uniforms||!t.material.lights)){if(!e.has(t.material)){let a=t.material,n={};for(let[i,l]of Object.entries(a.uniforms))n[i]=u0[i]===l?l:{value:l.value?.clone?.()??l.value};let r=new Z.ShaderMaterial({uniforms:n,defines:{...a.defines},vertexShader:a.vertexShader,fragmentShader:a.fragmentShader,lights:!0,transparent:a.transparent,depthWrite:a.depthWrite,side:a.side,vertexColors:a.vertexColors});r.forceSinglePass=a.forceSinglePass,r.toneMapped=!1,r.userData.npr=!0,r.onBeforeRender=a.onBeforeRender,e.set(a,r)}t.material=e.get(t.material)}}),o}function Pe({u0:o=0,u1:e,v0:t=0,v1:a,tw:n,th:r,gap:i=.003,bond:l=0,hole:d,color:s,vary:c=.075,seed:f=1,startU:u=0,startV:E=0,min:g=.012,at:p,pick:b}){let h=[],k=(w,z,C,I,x)=>{z-w>g&&I-C>g&&h.push(p((w+z)/2,(C+I)/2,z-w-i,I-C-i,x))},T=0;for(let w=t-E;w<a-1e-6;w+=r,T++){let z=0;for(let C=o-u-(T%2?l*n:0);C<e-1e-6;C+=n,z++){let I=Math.max(C,o),x=Math.min(C+n,e),q=Math.max(w,t),R=Math.min(w+r,a);if(x-I<=g||R-q<=g)continue;let U=b?.(z,T)??s0(s,1-c/2+c*q0(z*7.3+T*31.7+f));if(!d||x<=d[0]||I>=d[1]||R<=d[2]||q>=d[3]){k(I,x,q,R,U);continue}let[N,H,e0,r0]=d,c0=Math.max(I,N),g0=Math.min(x,H);k(I,Math.min(x,N),q,R,U),k(Math.max(I,H),x,q,R,U),k(c0,g0,q,Math.min(R,e0),U),k(c0,g0,Math.max(q,r0),R,U)}}return h}var $t=(o=0,e=.008)=>(t,a,n,r,i)=>S(t,a,o+e/2,n,r,e,i),qt=(o,e=1,t=.008)=>(a,n,r,i,l)=>S(o+e*t/2,n,a,t,i,r,l),gt=(o=0,e=.008)=>(t,a,n,r,i)=>S(t,o+e/2,a,n,e,r,i);function Ze(o,e,t,a){let n=new Z.Shape;if(n.moveTo(0,0),n.lineTo(o,0),n.lineTo(o,e),n.lineTo(0,e),n.closePath(),a){let[r,i,l,d]=a,s=new Z.Path;s.moveTo(r,l),s.lineTo(r,d),s.lineTo(i,d),s.lineTo(i,l),s.closePath(),n.holes.push(s)}return new Z.ExtrudeGeometry(n,{depth:t,bevelEnabled:!1})}var Fo=0,qe=(o,e,t,a,n,r,i=1)=>S(o,e,t,a,n,r,s0(ge,i*(.93+.12*q0(++Fo))),.003);function bt(o,e,t,a=!0){let n=[],r=o.map(f=>l0(...f)),i=new Z.CurvePath,l=e*2.4,d=r[0];for(let f=1;f<r.length-1;f++){let u=l0().subVectors(r[f-1],r[f]).normalize(),E=l0().subVectors(r[f+1],r[f]).normalize(),g=r[f].clone().addScaledVector(u,l),p=r[f].clone().addScaledVector(E,l);if(i.add(new Z.LineCurve3(d,g)),i.add(new Z.QuadraticBezierCurve3(g,r[f],p)),d=p,a)for(let[b,h]of[[g,u],[p,E]]){let k=new Z.Matrix4().makeRotationFromQuaternion(new Z.Quaternion().setFromUnitVectors(l0(0,1,0),h)).setPosition(b);n.push({geo:new Z.CylinderGeometry(e*1.22,e*1.22,e*1.5,16),matrix:k,color:s0(t,1.08)})}}i.add(new Z.LineCurve3(d,r.at(-1)));let s=new class extends Z.Curve{getPoint(f){return i.getPoint(f)}},c=i.getLength();return n.push(V0(new Z.TubeGeometry(s,Math.min(90,Math.max(12,Math.round(c/.012))),e,12,!1),0,0,0,t)),n}var Qe=(o,e,t,a,n,r=0,i=0,l=0,d=32)=>V0(new Z.LatheGeometry([...o].reverse().map(s=>new Z.Vector2(...s)),d),e,t,a,n,r,i,l);function vt({hardware:o="black",r:e=.078,reach:t=.13}={}){let a=new Z.Group,n=Ot({hardware:o,r:e,arm:t});return a.name="Angled shower head",n.position.y=-.16,n.traverse(r=>{r.isMesh&&(r.name="Angled shower head")}),a.add(n),a}function yt({along:o="x",at:e,u0:t,u1:a,h:n,d:r=.08,hole:i,studs:l,m:d=1}){let s=[],f=(h,k,T,w,z=1)=>s.push(o==="x"?qe(h,k,e,T,w,r,d*z):qe(e,k,h,r,w,T,d*z)),u=(t+a)/2,E=a-t,g=n-.038*2,p=l||Array.from({length:Math.max(2,Math.round(E/.406)+1)},(h,k,T=Math.max(1,Math.round(E/.406)))=>t+.038/2+(E-.038)*k/T);f(u,.038/2,E,.038,.92),f(u,n-.038*1.5,E,.038),f(u,n-.038/2,E,.038,1.05);let b=h=>f(h,(.038+g)/2,.038,g-.038);if(i){let[h,k,T,w]=i;b(h-.038/2),b(k+.038/2),f((h+k)/2,T-.038/2,k-h,.038,.96),f((h+k)/2,w+.038/2,k-h,.038,1.03);for(let z of p)z<h-.13||z>k+.13?b(z):z>h+.038&&z<k-.038&&(f(z,(.038+T-.038)/2,.038,T-.038*2),f(z,(w+.038+g)/2,.038,g-w-.038))}else p.forEach(b);return s}import*as Ce from"three";import*as Ke from"three";var Xn=Math.PI/180;function Xt(o,e={}){let t=`.n3{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2;contain:layout;-webkit-text-size-adjust:none;text-size-adjust:none}.n3-b{position:absolute;left:0;top:0;will-change:transform}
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
.use-stills .n3{display:none}`,c=m=>Math.round(m*10)/10;if(!document.getElementById("n3-css")){let m=document.createElement("style");m.id="n3-css",m.textContent=t,document.head.appendChild(m)}let f=document.createElement("div");f.className="n3",f.setAttribute("aria-hidden","true"),o.appendChild(f);let u=new Map,E=matchMedia("(prefers-reduced-motion: reduce)"),g=()=>E.matches||!!document.querySelector(".motion-off"),p=[],b=[],h=0,k=!1,T=!1,w=()=>{for(let m of b)clearTimeout(m);b=[]},z=(m,M)=>b.push(setTimeout(M,m)),C=m=>typeof m=="function"?m():m;function I(m){let M=u.get(m.id);return M&&M.note.title===m.title&&M.note.line===m.line?(M.note=m,M):(M&&M.el.remove(),M={note:m,id:m.id,d:"",pick:null,dx:0,dy:0},M.el=document.createElement("div"),M.el.className="n3-b",M.el.innerHTML='<div class="n3-in"><svg aria-hidden="true" focusable="false"><circle class="n3-ring" r="3"/><path/><circle class="n3-dot" r="3.5"/></svg><span class="n3-t"><b></b></span></div>',M.box=M.el.firstChild,M.svg=M.box.firstChild,[M.ring,M.path,M.dot]=M.svg.children,M.text=M.box.lastChild,M.text.firstChild.textContent=m.title,m.over&&M.text.prepend(m.over),m.line&&M.text.append(m.line),f.appendChild(M.el),u.set(m.id,M),M.w=0,M)}let x=m=>{m.w=m.text.offsetWidth,m.h=m.text.offsetHeight,m.svg.setAttribute("width",m.w||1),m.svg.setAttribute("height",m.h||1),m.d=""},q=()=>{for(let m of u.values())m.w=0;d0()},R=typeof ResizeObserver=="function"?new ResizeObserver(q):null;R&&R.observe(o);function U(m,M,W){let V=C(m.box),L=C(m.at),B=null,P=null;if(V){let[Q,t0]=V,n0=[],T0=[];for(let y=0;y<8;y++){let j=e.project([y&1?t0[0]:Q[0],y&2?t0[1]:Q[1],y&4?t0[2]:Q[2]]);if(!j)return null;n0.push(j[0]),T0.push(j[1])}if(B=[Math.min(...n0),Math.min(...T0),Math.max(...n0),Math.max(...T0)],L&&(P=e.project(L)),B[2]<0||B[0]>M||B[3]<0||B[1]>W)return null;if(B[2]-B[0]<M*.42&&B[3]-B[1]<W*.42)return{r:[Math.max(0,B[0]),Math.max(0,B[1]),Math.min(M,B[2]),Math.min(W,B[3])],dot:!1};P||(P=[(Math.max(0,B[0])+Math.min(M,B[2]))/2,(Math.max(0,B[1])+Math.min(W,B[3]))/2])}else P=L&&e.project(L);return!P||P[0]<2||P[0]>M-2||P[1]<2||P[1]>W-2?null:{r:[P[0]-5,P[1]-5,P[0]+5,P[1]+5],dot:!0,p:P}}let N=(m,M,W,V,L,B=0)=>Math.max(0,Math.min(m+W+B,L[2])-Math.max(m-B,L[0]))*Math.max(0,Math.min(M+V+B,L[3])-Math.max(M-B,L[1]));function H(m){if(m=m.filter(Boolean).sort((V,L)=>V[0]-L[0]||V[1]-L[1]),m.length<3)return null;let M=(V,L,B)=>(L[0]-V[0])*(B[1]-V[1])-(L[1]-V[1])*(B[0]-V[0]),W=V=>{let L=[];for(let B of V){for(;L.length>1&&M(L[L.length-2],L[L.length-1],B)<=0;)L.pop();L.push(B)}return L.pop(),L};return[...W(m),...W([...m].reverse())]}let e0=(m,M,W,V,L)=>{let B=0;for(let P=0;P<5;P++)for(let Q=0;Q<3;Q++){let t0=M+V*P/4,n0=W+L*Q/2;m.every((T0,y)=>{let j=m[(y+1)%m.length];return(j[0]-T0[0])*(n0-T0[1])-(j[1]-T0[1])*(t0-T0[0])>=0})&&B++}return B/15},r0=["up","right","left","down"],c0=[.5,.25,.75,0,1];function g0(m,M,W){let V=r0[W/(c0.length*9)|0],L=W/9|0,B=c0[L%c0.length],P=W%9*14,Q=(M[0]+M[2])/2,t0=(M[1]+M[3])/2;return V==="up"?{side:V,s:B,far:P,x:Q-m.w*B,y:M[1]-4-10-P-m.h}:V==="down"?{side:V,s:B,far:P,x:Q-m.w*B,y:M[3]+4+10+P}:V==="right"?{side:V,s:B,far:P,x:M[2]+4+10+P,y:t0-m.h*B}:{side:V,s:B,far:P,x:M[0]-4-10-P-m.w,y:t0-m.h*B}}let z0=r0.length*c0.length*9,A0={up:0,right:22,left:22,down:40};function b0(m,M,W,V,L){let P=Math.min(10,M/2-1),Q=m-.75,t0=M-.75,n0=10/2,T0=`${c(V)},${c(L)}`,y=(D,f0)=>Math.max(P+n0+1,Math.min(D-P-n0-1,f0)),j=(D,f0,Me)=>c(D+(f0-D)*.5+Me),ne="",Y0="",j0="",Z0="";if(W==="up"){let D=y(m,V),f0=c(t0+(L-t0)*.45);j0=`H${c(D+n0)}Q${j(D,V,n0*.3)},${f0} ${T0}Q${j(D,V,-n0*.3)},${f0} ${c(D-n0)},${t0}`}if(W==="down"){let D=y(m,V),f0=c(.75+(L-.75)*.45);ne=`H${c(D-n0)}Q${j(D,V,-n0*.3)},${f0} ${T0}Q${j(D,V,n0*.3)},${f0} ${c(D+n0)},${.75}`}let i0=Math.min(n0,M/2-P+3),$=D=>Math.max(P+i0,Math.min(M-P-i0,D));if(W==="right"){let D=M/2-P<3?M/2:$(L),f0=c(.75+(V-.75)*.45);Z0=`V${c(D+i0)}Q${f0},${j(D,L,i0*.3)} ${T0}Q${f0},${j(D,L,-i0*.3)} ${.75},${c(D-i0)}`}if(W==="left"){let D=M/2-P<3?M/2:$(L),f0=c(Q+(V-Q)*.45);Y0=`V${c(D-i0)}Q${f0},${j(D,L,-i0*.3)} ${T0}Q${f0},${j(D,L,i0*.3)} ${Q},${c(D+i0)}`}return`M${.75+P},${.75}${ne}H${Q-P}A${P},${P} 0 0 1 ${Q},${.75+P}${Y0}V${t0-P}A${P},${P} 0 0 1 ${Q-P},${t0}${j0}H${.75+P}A${P},${P} 0 0 1 ${.75},${t0-P}${Z0}V${.75+P}A${P},${P} 0 0 1 ${.75+P},${.75}Z`}let y0=0;function d0(){if(k||!p.length)return;let m=o.clientWidth,M=o.clientHeight;if(!m||!M)return;let W=Math.max(5,e.left?e.left():0),V=m-5,L=e.keep?e.keep():[],B=e.model?H(e.model()):null,P=[],Q=performance.now(),t0=Math.min(.05,(Q-y0)/1e3);y0=Q;for(let y of p){y.w||x(y),y.t=y.w?U(y.note,m,M):null;let j=!T&&!!y.t&&!y.off&&(!y.note.when||!!y.note.when());j!==y.vis&&(y.vis=j,y.el.classList.toggle("is-on",j),j&&(y.pick=null,y.fresh=!0)),j&&P.push(y)}let n0=[],T0=!1;for(let y of P){let j=y.t.r,ne=y.w*y.h,Y0=F0=>{let v0=g0(y,j,F0),pe=(Math.max(0,W-v0.x)+Math.max(0,v0.x+y.w-V)+Math.max(0,5-v0.y)+Math.max(0,v0.y+y.h-M+5))*400+A0[v0.side]+Math.abs(v0.s-.5)*24+v0.far*.7-(F0===y.pick?26:0);pe+=N(v0.x,v0.y,y.w,y.h,j,2)*50;for(let he of P)he!==y&&(pe+=N(v0.x,v0.y,y.w,y.h,he.t.r,3)/ne*500);for(let he of n0)pe+=N(v0.x,v0.y,y.w,y.h,he,5)*30;for(let he of L)pe+=N(v0.x,v0.y,y.w,y.h,he,4)*20;return B&&(pe+=e0(B,v0.x,v0.y,y.w,y.h)*64),pe},j0=y.pick,Z0=y.pick===null?1/0:Y0(y.pick);for(let F0=0;F0<z0;F0++){let v0=Y0(F0);v0<Z0-.01&&(Z0=v0,j0=F0)}let i0=g0(y,j,j0),$=Math.max(W,Math.min(V-y.w,i0.x)),D=Math.max(5,Math.min(M-5-y.h,i0.y));!y.fresh&&y.pick!==null&&j0!==y.pick&&!g()&&(y.dx+=y.x-$-y.dx,y.dy+=y.y-D-y.dy),(y.fresh||g())&&(y.dx=y.dy=0),y.fresh=!1,y.pick=j0;let f0=Math.exp(-t0*11);y.dx*=f0,y.dy*=f0,Math.abs(y.dx)+Math.abs(y.dy)<.6?y.dx=y.dy=0:T0=!0,y.x=$+y.dx,y.y=D+y.dy,y.side=i0.side,n0.push([$,D,$+y.w,D+y.h]);let Me=Math.min(26,(j[2]-j[0])*.32),ue=Math.min(26,(j[3]-j[1])*.32),rt=y.t.dot?y.t.p[0]:(j[0]+j[2])/2,lo=y.t.dot?y.t.p[1]:(j[1]+j[3])/2,st=(y.t.dot||i0.side==="up"||i0.side==="down"?rt:i0.side==="right"?j[2]-Me:j[0]+Me)-y.x,it=(y.t.dot||i0.side==="right"||i0.side==="left"?lo:i0.side==="up"?j[1]+ue:j[3]-ue)-y.y,lt=b0(y.w,y.h,i0.side,st,it);if(lt!==y.d){y.d=lt,y.path.setAttribute("d",lt),y.box.style.transformOrigin=`${c(st)}px ${c(it)}px`;for(let F0 of[y.ring,y.dot])F0.setAttribute("cx",c(st)),F0.setAttribute("cy",c(it))}y.el.style.transform=`translate3d(${c(y.x)}px,${c(y.y)}px,0)`}T0&&!h&&(h=requestAnimationFrame(()=>{h=0,d0()}))}let E0=m=>{m.off=!0,m.vis=!1,m.el.classList.remove("is-on")};function B0(m){let M=I(m);return M.off=!1,p.includes(M)||p.push(M),e.changed&&e.changed(),d0(),M}function h0(m=[]){w();for(let M of p)m.includes(M.id)||E0(M);p=p.filter(M=>!M.off),d0()}let de=()=>o.clientWidth<520;function fe(m,{gap:M=480,hold:W=4200,each:V=2300,max:L=3}={}){if(h0(),!m.length)return 0;if(de())return m.forEach((P,Q)=>{z(Q*(V+260),()=>B0(P)),z(Q*(V+260)+V,()=>{let t0=u.get(P.id);t0&&(E0(t0),p=p.filter(n0=>n0!==t0))})}),m.length*(V+260);m=m.slice(0,L),m.forEach((P,Q)=>z(Q*M,()=>B0(P)));let B=m.length*M+W;return m.forEach((P,Q)=>z(B+Q*140,()=>{let t0=u.get(P.id);t0&&(E0(t0),p=p.filter(n0=>n0!==t0))})),B+m.length*140}function O0(m){h0(m.map(M=>M.id)),m.forEach((M,W)=>u.get(M.id)&&!u.get(M.id).off&&p.some(V=>V.id===M.id)?B0(M):z(W*380,()=>B0(M)))}function k0(m,{hold:M=2600}={}){h0([m.id]),B0(m),z(M,()=>h0())}function G(m=!0){T=!!m,d0()}function _(){k=!0,w(),cancelAnimationFrame(h),R&&R.disconnect(),f.remove(),u.clear(),p=[]}return{say:fe,tap:k0,only:O0,clear:h0,hide:G,place:d0,dispose:_,layer:f,get on(){return p.filter(m=>m.vis).map(m=>m.id)},rects:()=>p.filter(m=>m.vis).map(m=>({id:m.id,side:m.side,note:[m.x,m.y,m.x+m.w,m.y+m.h],part:m.t.r,dot:m.t.dot}))}}Xt.project=(o,e,t)=>a=>{let n=(l,d,s,c,f)=>[l[0]*d+l[4]*s+l[8]*c+l[12]*f,l[1]*d+l[5]*s+l[9]*c+l[13]*f,l[2]*d+l[6]*s+l[10]*c+l[14]*f,l[3]*d+l[7]*s+l[11]*c+l[15]*f],r=[a[0],a[1],a[2],1],i=typeof t=="function"?t():t;return i&&(r=n(i.matrixWorld.elements,...r)),r=n(o.projectionMatrix.elements,...n(o.matrixWorldInverse.elements,...r)),r[3]<=0?null:[(r[0]/r[3]+1)/2*e.clientWidth,(1-r[1]/r[3])/2*e.clientHeight]};import*as C0 from"three";var Yt=.02,wt={back:(o=0)=>({out:[0,-1],has:e=>e.z<=o+.004}),left:(o=0)=>({out:[-1,0],has:e=>e.x<=o+.004}),right:o=>({out:[1,0],has:e=>e.x>=o-.004})};function Je(o){if(!o?.uniforms?.uWash||o.userData.thin)return;o.userData.thin=!0,o.defines={...o.defines,NPR_MIST:1},o.uniforms.uMist={value:new C0.Vector3(-10,-9,0)},o.needsUpdate=!0;let e=o.onBeforeRender;o.onBeforeRender=function(...t){e?.apply(this,t);let a=this.uniforms.uMist.value,n=t[4].userData.away||0;a.z!==n&&(a.z=n,this.uniformsNeedUpdate=!0)}}var Uo=(o,e)=>{let t="";for(let a=o;a&&a!==e;a=a.parent)a.name&&(t=a.name+"/"+t);return t};function Wo(o,e,t){let a=o.geometry,n=a.attributes.position,r=a.index,i=r?r.count:n.count,l=p=>r?r.getX(p):p,d=[...e.map(()=>[]),[]],s=new C0.Vector3,c=new C0.Vector3,f=a.attributes.aId,u=new Map;for(let p=0;p<i;p+=3){let b=f?f.getX(l(p)):p,h=u.get(b);h||u.set(b,h={sum:new C0.Vector3,n:0,tri:[],box:new C0.Box3}),s.set(0,0,0);for(let k=0;k<3;k++)s.add(c.fromBufferAttribute(n,l(p+k)));s.multiplyScalar(1/3),h.sum.add(s),h.n++,h.tri.push(p),h.box.expandByPoint(s)}let E=(p,b)=>{t.worldToLocal(p.applyMatrix4(o.matrixWorld));let h=e.findIndex(T=>T.has(p)),k=d[h<0?e.length:h];for(let T of b)k.push(l(T),l(T+1),l(T+2))};for(let p of u.values())if(p.box.max.x-p.box.min.x>.25&&p.box.max.z-p.box.min.z>.25)for(let b of p.tri){s.set(0,0,0);for(let h=0;h<3;h++)s.add(c.fromBufferAttribute(n,l(b+h)));E(s.multiplyScalar(1/3),[b])}else E(s.copy(p.sum).multiplyScalar(1/p.n),p.tri);let g=d.map((p,b)=>p.length?b:-1).filter(p=>p>=0);return g.length===1?[[o,g[0]]]:g.map((p,b)=>{let h=new C0.BufferGeometry;for(let[w,z]of Object.entries(a.attributes))h.setAttribute(w,z);h.setIndex(d[p]),h.userData={...a.userData},h.boundingBox=null;let k=new C0.Box3;for(let w of d[p])k.expandByPoint(c.fromBufferAttribute(n,w));if(h.boundingBox=k,h.boundingSphere=k.getBoundingSphere(new C0.Sphere),h.computeBoundingBox=()=>{h.boundingBox=k},!b)return o.geometry=h,[o,p];let T=new C0.Mesh(h,o.material);return T.name=o.name,T.castShadow=o.castShadow,T.receiveShadow=o.receiveShadow,T.renderOrder=o.renderOrder,T.visible=o.visible,o.userData.inside&&(T.userData.inside=!0),T.position.copy(o.position),T.quaternion.copy(o.quaternion),T.scale.copy(o.scale),o.parent.add(T),Object.defineProperty(T.userData,"preset",{get:()=>o.userData.preset,set:w=>{o.userData.preset=w}}),[T,p]})}function Mt({stage:o,model:e},{sides:t,hide:a,open:n,low:r,own:i={},from:l=0,keep:d,exact:s}){let c=Object.keys(t),f=c.map(k=>t[k]),u=c.map(k=>({name:k,gone:[],shown:[],low:[],behind:!1,k:0,from:0,start:0}));e.updateMatrixWorld(!0);let E=[];e.traverse(k=>{k.isMesh&&E.push(k)});for(let k of E){let T=Uo(k,e),w=c.findIndex(C=>i[C]?.test(T)),z=n?.test(T)?"shown":r?.test(T)?"low":a.test(T)||w>=0?"gone":0;if(z)for(let[C,I]of w>=0?[[k,w]]:Wo(k,f,e))I<f.length&&u[I][z].push(C)}for(let k of u)for(let T of[...k.gone,...k.shown])Je(T.material);let g=o.path==="direct",p=new C0.Vector3,b=matchMedia("(prefers-reduced-motion: reduce)"),h=[];return{state:u,before(){for(let[k,T]of h)k.visible=T;h=[]},get behind(){return u.some(k=>k.behind)},after(k,T){if(T){let I=T.yaw*Math.PI/180,x=T.pitch*Math.PI/180;p.set(Math.sin(I)*Math.cos(x),Math.sin(x),Math.cos(I)*Math.cos(x))}else p.set(0,0,1).applyQuaternion(o.camera.quaternion);let w=T&&((T.yaw+180)%360+360)%360-180,z=T&&d&&w>=d[0]&&w<=d[1],C=!1;for(let[I,x]of u.entries()){let[q,R]=f[I].out,U=p.x*q+p.z*R,N=z?!1:x.behind?U>l-Yt:U>l+Yt;if(s){let H=Math.max(0,Math.min(1,(U-l+.02)/.14));x.k=H*H*(3-2*H),x.behind=x.k>.5,x.start=0}else N!==x.behind&&(x.behind=N,x.from=x.k,x.start=b.matches||!x.seen?0:k,x.start||(x.k=+N),o.shadowsDirty());if(x.seen=!0,x.start){let H=Math.min(1,(k-x.start)/320),e0=H*H*(3-2*H);x.k=x.from+(+x.behind-x.from)*e0,H===1&&(x.start=0),C=!0,x.low.length&&o.shadowsDirty()}for(let H of x.low)H.scale.y=1-.9*x.k;for(let H of x.gone){Je(H.material);let e0=x.k;H.userData.away=e0,(e0>=1&&(g||!H.castShadow)||g&&e0>.5)&&(h.push([H,H.visible]),H.visible=!1)}for(let H of x.shown)H.userData.away=0,x.k>0&&!H.visible&&(h.push([H,!1]),H.visible=!0,H.userData.away=1-x.k)}return C}}}import*as m0 from"three";import*as L0 from"three";var Ge=4012600;var be=o=>(o=Math.min(1,Math.max(0,o)),o*o*(3-2*o)),ve=(o={})=>p0(16777215,{vertexColors:!0,partId:!0,...o});function De(o,e,t,a,n,r=0,i=!1,l={}){let d=_0(o,"Glass",new L0.PlaneGeometry(a,n),Be({side:L0.DoubleSide,...l}));return d.position.set(e,r+n/2,t),i&&(d.rotation.y=Y),d}function Zt(o,e=1.524,t=.762){let n=[],r=[],i=[],d=[[0,0,.035,0],[0,0,.035,.3436],[.007,.007,.035,.3556],[.078,.07,.11,.3556],[.09,.082,.11,.3416],[.148,.123,.17,.083],[.169,.142,.17,.057]];for(let[u,E,g,p]of d)for(let b=0;b<64;b++){let h=Math.floor(b/16),k=(h+b%16/15)*Y;n.push((h===1||h===2?u+g:e-u-g)+Math.cos(k)*g,p,(h>=2?E+g:t-E-g)+Math.sin(k)*g),r.push(b/64,p/.3556);let T=n.length/3-1,w=T+(b===63?-63:1);T>=64&&i.push(T-64,T,w,w,w-64,T-64)}let s=n.length/3;n.push(e/2,.057,t/2),r.push(.5,.5);for(let u=0;u<64;u++)i.push(s,s-64+(u+1)%64,s-64+u);let c=new L0.BufferGeometry;c.setAttribute("position",new L0.Float32BufferAttribute(n,3)),c.setAttribute("uv",new L0.Float32BufferAttribute(r,2)),c.setIndex(i),c.computeVertexNormals();let f=_0(o,"Bath with rolled rim",c,H0("porcelain",{side:L0.DoubleSide,border:!1,flat:!0,color:16776954,mottle:0,gran:0,pool:0,gaps:0,bleed:0,settle:0,shadowWob:0,cast:0,bands:[.56,.9],soft:.09,ink:.65}),!0);return f.receiveShadow=!1,f}function et(o,e,t,a,n,r=.009,i=Ge){let l=Math.hypot(t-o,a-e);return V0(new L0.BoxGeometry(l,.004,r),(o+t)/2,n,(e+a)/2,i,0,-Math.atan2(a-e,t-o))}function Qt(o,e,t,a,n,r=!1){let i=[];for(let l=0;l<48;l++){if(r&&l%4>=2)continue;let d=l*Y/48,s=d+Y/48;i.push(et(o+t*Math.cos(d),e+t*Math.sin(d)*a,o+t*Math.cos(s),e+t*Math.sin(s)*a,n,.012))}return i}var tt={rim:[14,.68],edge:[4.4,1,1.2],opacity:.3},o0=1.524,F=.762,X=U0.brass,ye=10466482,nt=7317405,Et=(o,e,t,a,n,r="lrt")=>[...r.includes("l")?[S(o,(t+a)/2,n,.005,a-t,.011,nt)]:[],...r.includes("r")?[S(e,(t+a)/2,n,.005,a-t,.011,nt)]:[],...r.includes("t")?[S((o+e)/2,a,n,e-o,.005,.011,nt)]:[]],ot=(o,e,t,a=1)=>[J(o,e,t,.0075,.004,s0(X,1.12),Y,0,14),S(o,e,t+a*.0022,.01,.0018,.001,7165223)];function Kt(o,e,t,a=.37){let n=[];for(let r of[-1,1]){n.push(J(o,e,t+r*.062,.0115,a,X,0,0,20));for(let i of[-1,1])n.push(J(o,e+i*a/2,t+r*.062,.0128,.007,s0(X,1.1),0,0,20),J(o,e+i*a*.39,t+r*.034,.0085,.056,X,Y,0,16),J(o,e+i*a*.39,t+r*.0095,.0165,.006,s0(X,.9),Y,0,24),J(o,e+i*a*.39,t+r*.0058,.0175,.0016,ye,Y,0,24))}return n}var jo=(o,e,t,a=.045)=>[S((o+e)/2,a+.004,t,e-o,.008,.026,X),...[-1,1].flatMap(n=>[S((o+e)/2,a+.015,t+n*.0115,e-o,.026,.004,X),S((o+e)/2,a+.0285,t+n*.0075,e-o,.004,.005,ye)])],$o=(o,e,t,a=.045)=>[S(t,a+.004,(o+e)/2,.026,.008,e-o,X),...[-1,1].map(n=>S(t+n*.0115,a+.015,(o+e)/2,.004,.026,e-o,X))];function qo(o,e){let t=w0(o,e),a=[],n=[],r;if(e==="bypass"){Zt(t),S0(t,"Tub waste and overflow",[J(.2,.063,F/2,.036,.007,U0.nickel),J(.2,.068,F/2,.022,.008,s0(U0.nickel,.85)),J(.118,.262,F/2,.036,.012,U0.nickel,0,Y)],ve()),a.push(J(o0/2,1.893,F,.0155,o0-.02,X,0,Y),S(o0/2,.364,F,o0-.01,.014,.058,X,.003),S(o0/2,.374,F,o0-.01,.012,.006,s0(X,.9)),S(o0/2,.381,F,.05,.028,.066,s0(X,1.06),.004));for(let l of[.012,o0-.012])a.push(J(l,1.893,F,.031,.024,s0(X,1.05),0,Y,28),J(l,.372,F,.014,.02,X,0,Y));for(let l of[.062,o0-.062])a.push(J(l,1.893,F,.024,.022,s0(X,.86),0,Y),J(l,1.893,F,.0245,.006,ye,0,Y));t.userData.slide=[];for(let[l,[d,s]]of[[.406,F+.022],[1.118,F-.022]].entries()){let c=w0(t,"Sliding panel");t.userData.slide.push(c),De(c,d,s,.804,1.49,.385,!1,tt);let f=l?-1:1,u=[];u.push(...Et(d-.402,d+.402,.387,1.875,s));for(let E of[d-.288,d+.288])u.push(Qe([[0,.017],[.036,.017],[.04,.012],[.034,.007],[.034,-.007],[.04,-.012],[.036,-.017],[0,-.017]],E,1.936,s-f*.004,s0(X,1.04),Y),J(E,1.936,s+f*.016,.017,.01,Ge,Y,0,20),J(E,1.936,s+f*.022,.007,.006,s0(X,1.1),Y,0,6),S(E,1.878,s+f*.01,.03,.118,.007,X,.003),J(E,1.845,s+f*.016,.012,.007,s0(X,1.08),Y,0,20),J(E,1.845,s-f*.009,.014,.006,X,Y,0,20));l||u.push(...Kt(.735,1.147,F+.022)),S0(c,"Panel hardware",u,ve({ink:.8}),!1,0)}for(let l=0;l<10;l++)n.push(et(.176+l*.123,1.068,.246+l*.123,1.068,.015,.024));for(let[l,d]of[[.15,1],[1.37,-1]])for(let s of[1,-1])n.push(et(l,1.068,l+d*.135,1.068+s*.134,.015,.018))}else{let l=e==="fixed",d=l?0:.747,s=l?.881:o0;if(De(t,(d+s)/2,F,s-d,1.925,.058,!1,tt),a.push(...jo(d,s,F),...Et(d+.002,s-.002,.06,1.983,F,l?"rt":e==="return"?"lt":"lrt")),l)a.push(...[-1,1].map(c=>S(.013,1.02,F+c*.0115,.026,1.925,.004,X)),S(.003,1.02,F,.006,1.925,.026,X)),a.push(S(.8,1.975,F,.036,.05,.034,X,.004),S(.8,1.988,F/2,.014,.014,F,X,.002),S(.8,1.988,.006,.045,.045,.012,X,.004),...ot(.8,1.968,F+.0185));else if(e==="hinged")for(let c of[.35,1.68])a.push(S(1.497,c,F,.05,.05,.03,X,.004),...ot(1.497,c,F+.0165));if(e==="return"){De(t,o0,F/2,F,1.925,.058,!0,tt),a.push(...$o(0,F,o0),S(o0,1.983,F/2,.011,.005,F,nt));for(let c of[.3,1.02,1.76])a.push(S(o0-.022,c,F+.01,.052,.052,.008,X,.003),S(o0+.01,c,F-.022,.008,.052,.052,X,.003),...ot(o0-.026,c,F+.015),J(o0+.015,c,F-.026,.0075,.004,s0(X,1.12),0,Y,14));a.push(...[-1,1].map(c=>S(o0+c*.0115,1.02,.013,.004,1.925,.026,X)))}if(!l){r=w0(t,"Hinge"),r.position.set(.01,0,F),De(r,.362,0,.724,1.92,.063,!1,tt);let c=[...Kt(.636,.995,0),...Et(.002,.722,.066,1.983,0,"rt"),S(.362,.06,0,.716,.013,.014,ye),S(.362,.049,.006,.716,.012,.003,ye),S(.7285,1.02,0,.007,1.9,.012,ye)];for(let f of[.31,1.71]){for(let u of[-1,1])c.push(S(.052,f,u*.0105,.056,.092,.01,X,.003));for(let u of[-1,1])c.push(...ot(.058,f+u*.027,.0168));c.push(J(.017,f,0,.0125,.052,s0(X,.9),0,0,20)),a.push(S(.0035,f,F,.007,.092,.056,X,.002));for(let u of[-1,1])a.push(J(.0155,f+u*.036,F,.0128,.018,s0(X,1.07),0,0,20))}S0(r,"Door hardware",c,ve({ink:.8}),!1,0),n.push(...Qt(.01,F,.724,1,.013,!0))}}S0(t,"Channel and hardware",a,ve({ink:.8}),!1,0),n.length&&S0(t,e==="bypass"?"Parallel travel":"Swing arc",n,p0(153957,{flat:!0,lowEdge:0,ink:0}));let i=[];return t.traverse(l=>{l.name==="Glass"&&i.push(l)}),{g:t,hinge:r,panes:i}}function Xo(o,e){let t=w0(o,"Inside "+e),a=e==="bypass",n=e==="fixed";return n||a?te(t,vt({hardware:"nickel"}),.002,1.96,.36,Y):te(t,vt({hardware:"nickel"}),1.1,1.96,.002),n||a?te(t,xt({hardware:"nickel"}),1.34,.98,.002):te(t,xt({hardware:"nickel"}),.002,.98,.52,Y),a||te(t,Ft({length:.9}),.762,.002,.075),Ye(t)}function Yo(o){let e=w0(o,"Behind"),t=[.6,1,1.12,1.42],a=13599824,n=.0125,r=-.046,i=U0.brass;le(e,"Studs",[...yt({at:-.046,u0:-.006,u1:o0,h:2.16,d:.074,hole:t}),...yt({along:"z",at:-.046,u0:-.01,u1:.804,h:2.16,d:.074}),qe(-.046,1.08,.745,.074,2.04,.038)],"wood");let l={};for(let d of["back","left"]){let s=l[d]=w0(e,"Lines "+d),c=1.74,f=d==="back",u=f?[[1.34,1.08,r],[1.34,c,r],[r,c,r],[r,c,.36],[r,1.94,.36]]:[[r,1.08,.52],[r,c,.52],[r,c,r],[1.1,c,r],[1.1,1.94,r]],E=(b,h)=>f?[1.34+b,h,r]:[r,h,.52+b],g=f?0:Y,p=f?[S(r,1.96,.36,.028,.05,.062,i,.006),J(-.016,1.96,.36,.0135,.05,i,0,Y)]:[S(1.1,1.96,r,.062,.05,.028,i,.006),J(1.1,1.96,-.016,.0135,.05,i,Y)];le(s,"Water lines",[...bt(u,n,a),...p],"metal"),le(s,"Hot and cold",[-1,1].flatMap(b=>[...bt([E(b*.1,-.02),E(b*.1,.9)],n*.9,a,!1),...[.24,.68].map(h=>J(...E(b*.1,h),.0175,.07,b*(f?1:-1)<0?13124911:3111336))]),"metal"),te(s,Ut({frame:!1}),f?1.34:-.029,.98-.46,f?-.029:.52,g).name="Valve body",le(s,"Blocking",[f?S(1.34,.98,-.078,.36,.15,.02,s0(ge,.86),.002):S(-.078,.98,.52,.02,.15,.36,s0(ge,.86),.002),f?S(-.078,1.96,.36,.02,.15,.38,s0(ge,.88),.002):S(1.1,1.96,-.078,.38,.15,.02,s0(ge,.88),.002)],"wood")}return Ye(e),e.traverse(d=>{if(!d.isMesh)return;let s=d.geometry.attributes.color;for(let c=0;c<s?.array.length;c++)s.array[c]=s.array[c]*.55+.44;d.visible=!1,d.userData.inside=!0}),{g:e,sets:l}}function Zo(o){let e=new m0.BufferGeometry,t=new m0.Float32BufferAttribute(new Float32Array(162),3);t.setUsage(m0.DynamicDrawUsage),e.setAttribute("position",t);let a=new m0.Float32BufferAttribute(new Float32Array(t.count*3),3);for(let f=0;f<t.count;f++)a.setY(f,1);e.setAttribute("normal",a),e.setAttribute("uv",new m0.Float32BufferAttribute(new Float32Array(t.count*2),2));let n={cast:0,ink:0,border:!1,lowEdge:0,side:m0.DoubleSide,gran:.12,mottle:.15,settle:0},r=_0(o,"Pane shadows",e,p0(9797738,{...n,opacity:.44}));r.frustumCulled=!1;let i=new m0.Shape([[.19,1.585],[.93,.84],[1.52,.84],[1.52,1.585]].map(([f,u])=>new m0.Vector2(f,-u))),l=_0(o,"Late light",new m0.ShapeGeometry(i),p0(16768919,{...n,opacity:.36}));l.rotation.x=-Y,l.position.y=.002,r.renderOrder=1;function d(f,u,E,g){let p=[];for(let[b,h]of f.entries()){let k=f[(b+1)%f.length],T=w=>g*(w[u]-E)>=0;T(h)&&p.push(h),T(h)!==T(k)&&p.push(l0().lerpVectors(h,k,(E-h[u])/(k[u]-h[u])))}return p}let s,c;return(f,u)=>{if(l.visible=r.visible=u>0,r.material.uniforms.uOpacity.value=.44*u,l.material.uniforms.uOpacity.value=.36*u,s===f&&c===f.hinge?.rotation.y)return;s=f,c=f.hinge?.rotation.y;let E=0;for(let g of f.panes){g.updateWorldMatrix(!0,!1);let p=[0,1,3,2].map(b=>{let h=l0().fromBufferAttribute(g.geometry.attributes.position,b).applyMatrix4(g.matrixWorld);return l0(h.x-.53*h.y,.005,h.z+.59*h.y)});for(let[b,h,k]of[["x",.006,1],["x",o0-.006,-1],["z",.006,1],["z",1.594,-1]])p=d(p,b,h,k);for(let b=2;b<p.length;b++)for(let h of[p[0],p[b-1],p[b]])t.setXYZ(E++,h.x,h.y,h.z)}e.setDrawRange(0,E),t.needsUpdate=!0}}function Jt({stage:o,model:e}){o.setSun({dir:[.95,.34,-1.06],radius:2.4,center:[.76,1,.76]});let t=Bt(e,{cx:.76,cz:.77,width:1.91,depth:1.94,markWidth:1.4}),a=w0(e,"Opening"),n={cast:0,color:16776698,bands:[1.1,1.2],mottle:0,settle:0,gran:0,pool:0},r=[.6,1,1.12,1.42];S0(a,"Pencil surround",[V0(Ze(o0,2.16,.084,r),0,0,-.084),S(.8,1.27,-.092,.42,.32,.016),S(-.042,1.08,.36,.084,2.16,.89),S(.762,-.011,.8,o0,.022,1.6)],H0("trim",n));let i,l=(w,z)=>i=S0(e,"Pencil joints",w,p0(Ge,{ink:0,opacity:.17,transparent:!0,depthWrite:!1,lowEdge:0,border:!1,cast:0,...z}),!1,0),d=[];for(let w=.305;w<2.1;w+=.305)w>r[2]&&w<r[3]?d.push(S(.3,w,.001,.6,.003,.002),S(1.262,w,.001,.524,.003,.002)):d.push(S(.762,w,.001,o0,.003,.002)),d.push(S(.001,w,.4,.002,.003,.8));for(let w=0;w<7;w++)for(let z of[.305,.915,1.22+.305*(w%2)].map(C=>(C+w%2*.305)%1.52)){let C=w*.305,I=Math.min(2.16,C+.305);z>r[0]&&z<r[1]&&I>r[2]&&C<r[3]||d.push(S(z,(C+I)/2,.001,.003,I-C,.002))}let s=[[.118,.393,1],[.393,.698,0],[F+.058,1.09,1],[1.09,1.395,0],[1.395,1.6,1]];for(let[w,z,C]of s){w>.2&&w!==F+.058&&d.push(S(.762,.001,w,o0,.002,.0022));for(let I of C?[.457,1.067]:[.152,.762,1.372])d.push(S(I,.001,(w+z)/2,.0022,.002,z-w))}l(d),S0(a,"Edge trim",[S(.8,1.115,.002,.42,.01,.006),S(.8,1.425,.002,.42,.01,.006),S(.595,1.27,.002,.01,.32,.006),S(1.005,1.27,.002,.01,.32,.006),S(-.003,1.08,.806,.012,2.16,.006)],H0("trim",n),!1,0);let c=te(a,Wt({w:.38}),.8,1.122,-.002);Ye(c);let f=Object.fromEntries(["fixed","hinged","return","bypass"].map(w=>[w,Xo(a,w)])),u=Yo(e),E=S0(a,"Threshold",[(()=>{let w=new m0.Shape([[-.058,0],[.058,0],[.058,.037],[.054,.041],[-.054,.05],[-.058,.046]].map(z=>new m0.Vector2(...z)));return V0(new m0.ExtrudeGeometry(w,{depth:o0,bevelEnabled:!1}),0,0,F,16777215,0,Y)})()],H0("stone"));S0(e,"Orange cut",[S(.762,-.014,1.609,o0,.018,.016)],H0("membrane")),S0(e,"Floor layers at the cut",[S(.762,-.0035,1.606,o0,.007,.012,15129805),S(1.5275,-.0035,.8,.007,.007,1.6,15129805),S(1.5275,-.014,.8,.007,.014,1.6,ee)],ve({border:!1,ink:.3}),!1,0);let g=S0(e,"Width and height ticks",[S(1.52,2.175,0,.014,.136,.014),S(-.085,2.155,F,.162,.014,.014),S(.762,2.198,0,1.524,.007,.007),S(.01,2.198,0,.014,.074,.014),S(-.114,1.08,F,.007,2.16,.007),S(-.114,.012,F,.112,.014,.014)],p0(Ge,{ink:.32,opacity:.75,lowEdge:0})),p=Zo(e),b=Object.fromEntries(["fixed","hinged","return","bypass"].map(w=>[w,qo(e,w)])),h,k=0,T=-1;return{sets:b,inside:f,inner:u,surround:a,joints:i,threshold:E,ticks:g,light:p,base:t,primeOpening:!0,turn:{sides:{back:wt.back(),left:wt.left()},hide:/^(Opening\/(Pencil surround|Edge trim|set-niche|niche)|Pencil joints|Width and height)/,open:/^Behind\//,own:{back:/niche/i}},view:{yaw:18,pitch:6,fov:24,limits:[-1e6,1e6,2,30,.9,1.6]},pivot:l0(.76,1,.7),bounds:new m0.Box3(l0(-.195,-.23,-.2),l0(1.715,2.225,1.74)),rect:()=>[.035,.03,.965,.975],apply(w,z){w.enclosure!==h&&(o.shadowsDirty(),h=w.enclosure);for(let[C,{g:I,hinge:x}]of Object.entries(b))I.visible=C===h,x&&(x.rotation.y=0);E.visible=h!=="bypass";for(let[C,I]of Object.entries(f))I.visible=C===h;u.sets.back.visible=h==="fixed"||h==="bypass",u.sets.left.visible=!u.sets.back.visible,k=!z&&T!==w.selection&&b[h].hinge?performance.now():0,T=w.selection},update(w,z){let C=b[h],I=be((z-.43)/.57);if(Ne(a,.135*be(z*4)),g.visible=z>=.21,C.g.visible=z>=.43,D0(g,be((z-.21)*6)),D0(i,be(z*4)),D0(C.g,I),k){let x=Math.min(1,(w-k)/1500);b[h].hinge.rotation.y=-Y*be(Math.min(x,1-x)*2.3),x===1&&(k=0)}return p(C,I),!!k},project(){return{mark:t.measure(o),current:h,ticks:g.visible,glass:b[h].g.visible,panes:b[h].panes.length,angle:b[h].hinge?.rotation.y||0,path:h==="fixed"?"none":h==="bypass"?"parallel":"arc",tub:h==="bypass"}}}}import*as a0 from"three";var to=153957,Qo=7651278;function oe(o,e,t,a="wood",{from:n=[0,.3,0],pivot:r,cast:i=!0,opts:l,axis:d,turnBy:s}={}){let c=w0(o,e),f=w0(c,e);Array.isArray(t)?le(f,e,t,a,i,l):f.add(t);let u=r?l0(...r):new a0.Box3().setFromObject(f).getCenter(l0());f.position.sub(u),c.position.copy(u);let E=-1,g=-1;return{g:c,inner:f,base:u.clone(),name:e,set(p,b=1,h=!1){p=P0(p);let k=d||h?b:I0((p-.06)/.55)*b;if(p===E&&k===g)return this;if(E=p,g=k,c.visible=p>.004,!c.visible)return this;let T=1-me(p);if(c.position.set(u.x+n[0]*T,u.y+n[1]*T,u.z+n[2]*T),d)c.scale.set(1,1,1),c.scale[d]=Math.max(.004,I0(p)),c.position.copy(u);else{let w=.25+.75*I0(p/.22);c.scale.setScalar(w)}return s&&c.rotation.set(s[0]*T,s[1]*T,s[2]*T),D0(c,k),this},shift(p,b,h){return c.position.set(u.x+p,u.y+b,u.z+h),this}}}var eo=(o,e,t)=>{let a=Math.max(1,Math.round((e-o)/t)),n=[];for(let r=0;r<=a;r++)n.push(o+(e-o)*r/a);return n};function ce(o,e,{u:[t,a],v:[n,r],du:i=.1,dv:l=.02,at:d=[],hole:s,map:c,side:f},u,E=!1){let g=(x,...q)=>[...new Set([...x,...q])].sort((R,U)=>R-U),p=eo(t,a,i),b=eo(n,r,l);s&&(p=g(p.filter(x=>Math.abs(x-s[0])>.001&&Math.abs(x-s[1])>.001),s[0],s[1]),b=b.filter(x=>Math.abs(x-s[2])>.004&&Math.abs(x-s[3])>.004),b=g(b,s[2],s[3])),d.length&&(b=g(b.filter(x=>d.every(q=>Math.abs(q-x)>.004)),...d));let h=[],k=[],T=[],w=[0];for(let x=0;x<b.length-1;x++){for(let q=0;q<p.length-1;q++){let R=p[q],U=p[q+1],N=b[x],H=b[x+1],e0=(R+U)/2,r0=(N+H)/2;if(s&&e0>s[0]&&e0<s[1]&&r0>s[2]&&r0<s[3])continue;let c0=f(e0,r0),g0=c(R,N,r0),z0=c(U,N,r0),A0=c(U,H,r0),b0=[z0[0]-g0[0],z0[1]-g0[1],z0[2]-g0[2]],y0=[A0[0]-g0[0],A0[1]-g0[1],A0[2]-g0[2]],d0=(b0[1]*y0[2]-b0[2]*y0[1])*c0[0]+(b0[2]*y0[0]-b0[0]*y0[2])*c0[1]+(b0[0]*y0[1]-b0[1]*y0[0])*c0[2]>=0;for(let[E0,B0]of d0?[[R,N],[U,N],[U,H],[R,N],[U,H],[R,H]]:[[R,N],[U,H],[U,N],[R,N],[R,H],[U,H]])h.push(...c(E0,B0,r0)),k.push(...c0),T.push((E0-t)/(a-t),(B0-n)/(r-n))}w.push(h.length/3)}let z=new a0.BufferGeometry;z.setAttribute("position",new a0.Float32BufferAttribute(h,3)),z.setAttribute("normal",new a0.Float32BufferAttribute(k,3)),z.setAttribute("uv",new a0.Float32BufferAttribute(T,2));let C=_0(o,e,z,u,E);C.visible=!1;let I=-1;return{m:C,vs:b,g:C,set(x,q=1){return x=P0(x),C.userData.wash=q,x===I?this:(I=x,C.visible=x>.001,z.setDrawRange(0,w[Math.round(x*(w.length-1))]),this)},v:x=>n+(r-n)*P0(x)}}var at=(o={})=>H0("membrane",{border:!1,lowEdge:0,side:a0.DoubleSide,hatch:{axis:[1,0,0],axis2:[0,1,0],perUnit:10,alpha:.15,width:.55,wobble:.01},...o});function Tt(o,e,t,{up:a=[0,1,0],r:n=.0035,cap:r=.03,color:i=to,both:l=!1}={}){let d=w0(o,"Measure"),s=l0(...e),c=l0(...t),f=l0().subVectors(c,s),u=f.length();f.normalize();let E=()=>p0(i,{ink:0,cast:0,lowEdge:0,border:!1,gran:.2,mottle:.2,pool:0,gaps:0}),g=_0(d,"Measure",new a0.CylinderGeometry(n,n,1,8),E()),p=l0(...a).normalize(),b=()=>{let T=_0(d,"Measure",new a0.CylinderGeometry(n,n,r,8),E());return T.quaternion.setFromUnitVectors(l0(0,1,0),p),T};g.quaternion.setFromUnitVectors(l0(0,1,0),f);let h=b(),k=b();return g.receiveShadow=h.receiveShadow=k.receiveShadow=!1,{g:d,set(T){if(T=P0(T),d.visible=T>.01,!d.visible)return;let w=I0(T),z=l?.5-.5*w:0,C=l?.5+.5*w:w;h.position.copy(s).addScaledVector(f,u*z),k.position.copy(s).addScaledVector(f,u*C),g.position.copy(h.position).add(k.position).multiplyScalar(.5),g.scale.y=Math.max(.001,u*(C-z))}}}function oo(o,e,t,a,n,r=.2,i=to){let l=w0(o,"Arrow"),d=new a0.Shape,s=r*.11,c=r*.26;d.moveTo(0,-s),d.lineTo(r*.62,-s),d.lineTo(r*.62,-c),d.lineTo(r,0),d.lineTo(r*.62,c),d.lineTo(r*.62,s),d.lineTo(0,s),d.closePath();let f=_0(l,"Arrow",new a0.ShapeGeometry(d).rotateX(-Math.PI/2),p0(i,{ink:.3,cast:0,lowEdge:0,border:!1,side:a0.DoubleSide}));return f.receiveShadow=!1,l.position.set(e,t,a),l.rotation.y=n,{g:l,set(u,E=0){l.visible=u>.01,l.visible&&(l.scale.setScalar(I0(u)),l.position.set(e+Math.cos(n)*E,t,a-Math.sin(n)*E))}}}function no(o,e=160,t=Qo){let a=new a0.SphereGeometry(1,12,9),n=new a0.InstancedMesh(a,p0(t,{ink:.3,cast:0,lowEdge:0,border:!1,sheen:.4,mottle:.2,gran:.2,bands:[0,.16]}),e);n.name="Water drops",n.frustumCulled=!1,n.castShadow=!1,n.receiveShadow=!1,o.add(n);let r=new a0.Matrix4,i=new a0.Quaternion,l=l0(),d=l0(),s=0;return{m:n,begin(){s=0},put(c,f,u,E,g=1,p=1){s<e&&E>1e-4&&n.setMatrixAt(s++,r.compose(d.set(c,f,u),i,l.set(E,E*g,E*p)))},end(){n.count=s,n.visible=s>0,n.instanceMatrix.needsUpdate=!0}}}import"three";var Ko=(o,e)=>{let t="";for(let a=o;a&&a!==e;a=a.parent)a.name&&(t=a.name+"/"+t);return t};function ao(o){let e=t=>{let a=[];if(o.traverse(n=>{n!==o&&t.test(Ko(n,o))&&!a.some(r=>{for(let i=n;i;i=i.parent)if(i===r)return!0})&&a.push(n)}),!a.length)throw Error("no part "+t);return a};return{find:e,part(t,{from:a=[0,.4,0],rows:n=0,fade:r=!1,order:i}={}){let l=(Array.isArray(t)?t:e(t)).map(s=>({o:s,p:s.position.clone(),s:s.visible}));i&&l.sort((s,c)=>i(s.o)-i(c.o));let d;return{list:l,g:l[0].o,set(s,c=1,f=r){if(s=P0(s),s===d?.[0]&&c===d[1]&&f===d[2])return this;d=[s,c,f];for(let[u,{o:E,p:g}]of l.entries()){let p=n?Se(s,l.length>1?u/(l.length-1):0,n):s,b=1-me(p);if(E.visible=p>.004,!E.visible)continue;let h=f?0:b;E.position.set(g.x+a[0]*h,g.y+a[1]*h,g.z+a[2]*h),D0(E,I0(p/.7)*c)}return this}}}}}var ro=(o,e)=>{let t=o.path==="direct",a=[],n=r=>{for(let i of e){let l=Math.max(i.userData.away||0,1-r);(r<=0||t&&l>.5)&&i.visible&&(i.visible=!1,a.push(i)),Je(i.material),i.userData.away=l}};return n.clear=()=>{for(let r of a)r.visible=!0;a=[];for(let r of e)r.userData.away=0},n};var so=["sg-1","sg-2","sg-3","sg-4","sg-5","sg-6","sg-7"],N0=1.524,x0=.762,X0=2.16,W0=[.6,1,1.12,1.42];function io({stage:o,root:e}){let t=w0(e,"Room"),a=Jt({stage:o,model:t}),n=w0(e,"Marks"),r=a.sets,i=Mt({stage:o,model:t},{...a.turn,exact:!0}),l=ao(t),d=[];a.surround.traverse(G=>{if(G.isMesh){for(let _=G;_&&_!==a.surround;_=_.parent)if(/^(Inside|Threshold)/.test(_.name))return;d.push(G)}}),t.traverse(G=>{G.isMesh&&G.name==="Pencil joints"&&d.push(G)});let s=ro(o,d),c=w0(e,"Under the finish"),f=oe(c,"Board",[V0(Ze(N0,X0,.012,W0),0,0,-.026,Xe),S(-.02,X0/2,.402,.012,X0,.804,Xe),S(.8,1.27,-.112,.42,.32,.012,Xe)],"board"),u={hatch:{axis:[0,0,1],axis2:[0,1,0],perUnit:10,alpha:.15,width:.55,wobble:.01}},E={hatch:{axis:[1,0,0],axis2:[0,0,1],perUnit:10,alpha:.15,width:.55,wobble:.01}},g=[ce(c,"Membrane",{u:[-.0125,N0],v:[-X0,0],hole:[W0[0],W0[1],-W0[3],-W0[2]],map:(G,_)=>[G,-_,-.0125],side:()=>[0,0,1]},at()),ce(c,"Membrane",{u:[-.0125,.804],v:[-X0,0],map:(G,_)=>[-.0125,-_,G],side:()=>[1,0,0]},at(u)),ce(c,"Pan",{u:[0,N0],v:[0,x0-.058],map:(G,_)=>[G,.0015,_],side:()=>[0,1,0]},at(E))],p=oe(c,"Recess",[S(.8,1.27,-.1,.4,.3,.004,ee),S(.602,1.27,-.056,.004,.3,.088,ee),S(.998,1.27,-.056,.004,.3,.088,ee),S(.8,1.122,-.056,.4,.004,.088,ee),S(.8,1.418,-.056,.4,.004,.088,ee)],"membrane",{cast:!1}),b=15657178,h={tw:.61,th:.305,gap:.004,color:b,vary:.05,bond:.5},k=[],T=Pe({...h,u0:0,u1:N0,v0:0,v1:X0,hole:W0,at:$t(-.01,.009)}),w=Pe({...h,u0:0,u1:.804,v0:0,v1:X0,seed:4,at:qt(-.01,1,.009)}),z=[S(.8,1.27,-.09,.392,.292,.009,b),S(.606,1.27,-.05,.009,.292,.08,b),S(.994,1.27,-.05,.009,.292,.08,b),S(.8,1.127,-.05,.392,.009,.08,b),S(.8,1.413,-.05,.392,.009,.08,b)],C=Pe({u0:0,u1:N0,v0:.12,v1:x0-.058,tw:.61,th:.32,gap:.004,color:14275268,vary:.05,bond:.5,at:gt(.002,.008)}),I=Pe({u0:0,u1:N0,v0:0,v1:.03,tw:.61,th:.03,gap:.003,color:14275268,at:gt(.002,.008)}),x=[...w,...T].map((G,_)=>{let m=G.matrix.elements[13],M=G.matrix.elements[12],W=G.matrix.elements[14];return{p:G,k:m*1+(_<w.length?0:.15)+(M+W)*.12,s:_<w.length}}).sort((G,_)=>G.k-_.k).map(({p:G,s:_})=>oe(c,"Tile",[G],"tile",{from:_?[.35,.12,.1]:[0,.12,.4]})).concat([oe(c,"Recess tile",z,"tile",{from:[0,.05,.4]})],[...I,...C].map(G=>oe(c,"Floor tile",[G],"tile",{from:[0,.35,.2]}))),q=()=>p0(13617338,{ink:0,cast:.6,lowEdge:0,border:!1,side:we.DoubleSide,mottle:.4}),R=[ce(c,"Grout",{u:[-.0105,N0],v:[-X0,0],hole:[W0[0],W0[1],-W0[3],-W0[2]],map:(G,_)=>[G,-_,-.0108],side:()=>[0,0,1]},q()),ce(c,"Grout",{u:[-.0105,.804],v:[-X0,0],map:(G,_)=>[-.0108,-_,G],side:()=>[1,0,0]},q()),ce(c,"Grout",{u:[0,N0],v:[0,x0-.058],map:(G,_)=>[G,.0022,_],side:()=>[0,1,0]},q())],U=13148785,N=oe(e,"Vanity",[S(1.235,.43,1.33,.5,.62,.42,s0(U,.97),.006),S(1.235,.04,1.33,.44,.08,.36,4012600),...[-1,1].map(G=>S(1.235+G*.122,.44,1.545,.236,.56,.014,s0(U,1.05),.004)),...[-1,1].map(G=>S(1.235+G*.03,.55,1.56,.01,.13,.012,U0.brass,.003)),S(1.235,.757,1.335,.53,.034,.45,15986662,.005)],"wood",{from:[.5,.1,.1]}),H=oe(e,"Basin",[Qe([[0,.02],[.03,.018],[.09,.026],[.135,.062],[.15,.1],[.158,.104],[.16,.098],[.14,.05],[.1,.012],[.07,0],[0,0]],1.235,.774,1.34,16184558,0,0,0,48),J(1.235,.86,1.155,.012,.18,U0.brass),S(1.235,.944,1.2,.018,.012,.1,U0.brass,.003)],"porcelain",{from:[.5,.2,.1]}),e0=Tt(n,[.004,1.3,x0],[N0-.004,1.3,x0],{both:!0,r:.006,cap:.09}),r0=Tt(n,[.3,.055,x0],[.3,2.12,x0],{both:!0,up:[1,0,0],r:.006,cap:.09}),c0=.055,g0=p0(15052363,{ink:.4,cast:0,lowEdge:0,border:!1,opacity:.75,side:we.DoubleSide}),z0=_0(n,"Gap",new we.PlaneGeometry(c0,1.92),g0);z0.position.set(c0/2,1.02,x0+.016),z0.receiveShadow=!1;let A0=[[1.21,.012,1.52],[1.21,.012,1.18],[1.21,.012,.6],[1.02,.012,.42]].map(([G,_,m],M)=>oo(n,G,_,m,M===3?Math.PI*.86:Y,.26)),b0=no(n,120),y0={fixed:[0,["sg-1","last",-.1,.1,1],["sg-1","reason",.2,.3,0],["sg-2","early",-.2,.2,1],["sg-4","hinged",-.3,-.6,0]],off:[1,["sg-3","simple",-.1,-.8,0]],hinged:[0,["sg-4","hinged",.15,.1,1],["sg-5","corner",-.1,-.5,0]],ret:[0,["sg-5","turns",-.2,-.2,1],["sg-6","tub",-.3,-.7,0],["sg-7","open",-.2,-.1,1]],bypass:[0,["sg-6","tub",-.1,.2,1],["sg-7","open",-.5,-.6,0]],swing:[0,["sg-4","swing",0,.1,1],["sg-4","clear",1.5,.8,0],["sg-5","door",-.1,0,.8],["sg-5","side",0,-.7,0],["sg-7","open",.4,.5,.9],["sg-7","leak",-.3,-1.2,0]],slide:[0,["sg-6","slide",-.1,-1.5,1],["sg-6","slide",1.7,.5,0]],van:[0,["sg-4","swing",.4,.2,1],["sg-5","corner",-.2,-.4,0]],skin:[1,["sg-1","reason",1.3,1,0],["sg-3","simple",-.1,.2,1],["sg-7","behind",-.35,-.3,0]],tiles:[0,["sg-2","finish",-.1,.25,1,"line"]],grout:[0,["sg-2","measure",-.35,-.9,1]],fit:[1,["sg-1","reason",1.3,1,0],["sg-2","measure",-.3,-.8,1]],wide:[0,["sg-2","measure",-.1,-1,1],["sg-2","early",-.2,-.4,0]],high:[0,["sg-2","measure",.6,-.2,1],["sg-2","early",-.1,-.3,0]],gap:[0,["sg-2","gap",.2,-.1,1],["sg-3","simple",-.1,-1.2,0]],walk:[0,["sg-3","walk",-.1,-.3,1],["sg-4","hinged",-.3,-.4,0]],run:[0,["sg-2","pan",.4,-.4,1],["sg-2","finish",-.1,-.9,0]],rain:[0,["sg-7","leak",-.1,-1,1],["sg-7","behind",1.2,1.2,0]],sun:[0,["sg-1","reason",1,.9,1],["sg-3","simple",-.1,.2,0],["sg-7","behind",-.5,-.2,1]]},d0=0,E0=1;function B0(G){i.before(),s.clear();let _=G.val,m=G.all,M=G.calm,W={fixed:_("fixed"),hinged:_("hinged"),return:_("ret"),bypass:_("bypass")},V=_("fit");E0=_("skin"),d0=_("sun"),Ne(a.surround,.3),D0(a.joints,1),a.ticks.visible=!1;let L=Object.keys(W).reduce(($,D)=>W[D]>W[$]?D:$,"fixed"),B=W[L],P=L;B<.01&&(P=G.n<4?"fixed":G.n===4?"return":"bypass");for(let[$,{g:D,hinge:f0,panes:Me}]of Object.entries(r)){let ue=W[$];if(D.visible=ue>.01,!D.visible)continue;let rt=1-me(ue);D.position.set($==="fixed"?c0*_("off")*(G.n>=1?1:0):0,0,.55*rt),D0(D,I0((ue-.1)/.6)),f0&&(f0.rotation.y=-Y*_("swing"))}let Q=_("slide"),t0=r.bypass.g.userData.slide;t0[0].position.x=.7*Q,t0[1].position.x=-.7*Q;for(let[$,D]of Object.entries(a.inside))D.visible=$===P&&!(G.n===1&&V<.02),D.visible&&D0(D,.55*(G.n===1?I0(V):B<.01?1:I0(W[$]/.5)));a.threshold.visible=P!=="bypass"||W.bypass<.05,a.inner.sets.back.visible=P==="fixed"||P==="bypass",a.inner.sets.left.visible=!a.inner.sets.back.visible,a.light(r[L],B*(1-d0));let n0=E0<1;c.visible=n0,f.set(1);for(let $ of g)$.set(1);p.set(1);let T0=G.n===1||G.n===2?_("tiles"):0,y=G.n===1||G.n===2?_("grout"):0;R.forEach(($,D)=>$.set(P0(y*1.6-D*.3)));let j=E0<.5;if(x.forEach(($,D)=>$.set(Se(T0,D/(x.length-1),2.2))),!j){g[2].set(0),R[2].set(0);for(let $ of x)$.name==="Floor tile"&&$.set(0)}let ne=_("van");N.set(ne),H.set(P0(ne*1.4-.4)),e0.set(_("wide")),r0.set(_("high"));let Y0=_("gap");z0.visible=Y0>.02,g0.uniforms.uOpacity.value=.75*Y0*(M?1:.8+.2*Math.sin(m*5)),z0.scale.x=Math.max(.02,_("off")),z0.position.x=c0*_("off")/2;let j0=_("walk");A0.forEach(($,D)=>$.set(Se(j0,D/3,1.2),.04*(M?0:Math.sin(m*4)**2)));let Z0=_("run"),i0=_("rain");if(b0.begin(),Z0>.02)for(let $=0;$<60;$++){let D=(m*(.34+.14*q0($*5))+q0($*11))%1;b0.put(.1+1.32*q0($*7+1),.008,re(.66,.09,D**1.25),.01*Z0*Math.min(1,D*8)*Math.min(1,(1-D)*10),.4,1)}if(i0>.02)for(let $=0;$<60;$++){let D=(m*(.22+.16*q0($*5))+q0($*11))%1,f0=.8+.7*q0($*7+1);b0.put(f0,1.9-1.8*D**1.3,x0-.01,.0065*i0*Math.min(1,D*8)*Math.min(1,(1-D)*8),1.7,.5)}b0.end()}let h0=(G,_,m,M,W,V)=>({yaw:G,pitch:_,w:m,h:M,at:W,tall:V}),de=h0(20,8,1.36,1.4,[.76,1,.55],{w:1.08,h:1.6}),fe={"sg-1":[["reason",-.2,.6,h0(12,12,1.36,1.38,[.76,.98,.45],{w:1.06,h:1.6})]],"sg-2":[["pan",.1,-.3,h0(16,18,1.26,1.28,[.76,.94,.35],{w:1.02,h:1.5})],["measure",-.4,-.8,h0(14,8,1.3,1.36,[.76,1,.6],{w:1.04,h:1.58})],["gap",-.3,0,h0(22,7,.62,.56,[.2,1.22,x0],{w:.42,h:.62})],["meets",0,-.3,h0(18,6,.3,.26,[.08,1.25,x0],{w:.22,h:.32})]],"sg-3":[["simple",-.2,-.4,de],["walk",-.3,-.4,h0(30,22,1.34,1.34,[.8,.92,.65],{w:1.08,h:1.58})]],"sg-4":[["hinged",-.3,0,h0(26,16,1.34,1.36,[.76,.98,.65],{w:1.08,h:1.6})],["clear",-.5,-.8,h0(18,34,1.24,1.16,[.76,.6,.95],{w:1.06,h:1.42})]],"sg-5":[["corner",-.3,0,h0(40,14,1.36,1.38,[.8,1,.6],{w:1.1,h:1.6})],["side",-.4,0,h0(62,10,1.3,1.36,[.86,1,.55],{w:1.08,h:1.6})]],"sg-6":[["tub",-.4,.1,h0(20,12,1.36,1.38,[.76,.98,.5],{w:1.08,h:1.6})]],"sg-7":[["turn",-.5,1.6,h0(380,10,1.4,1.42,[.76,1,.55],{w:1.1,h:1.62})],["behind",-.2,.2,h0(384,10,1.24,1.26,[.76,1.08,.3],{w:1,h:1.5})]]},O0=DRTourPoints(we,()=>o.camera,()=>[o.width,o.height]),k0=(G,_,m)=>O0.add(G,e,_,m);return O0.add("fixed",r.fixed.g,[.44,1.5,x0],14),k0("pan",[.8,.004,.4],18),k0("mem",[1.25,1.75,-.012],14),k0("tile",[.42,.9,0],16),k0("wide",[1.12,1.3,x0],12),k0("high",[.3,1.78,x0],12),k0("gap",[c0/2,1.32,x0+.016],12),O0.add("edge",r.fixed.g,[.881,1.35,x0],10),k0("arc",[.52,.013,x0+.51],14),k0("van",[1.235,.7,1.55],20),k0("corner",[N0,.03,x0],12),O0.add("leaf",r.return.hinge,[.42,1.35,0],14),k0("side",[N0,1.4,x0/2],14),k0("tub",[.5,.3,x0+.02],20),O0.add("slider",r.bypass.g.userData.slide[0],[.406,1.45,x0+.022],14),{update:B0,tracks:y0,cameras:fe,home:de,spots:O0,around:[-1e6,1e6],seen(G,_){i.after(0,{yaw:G,pitch:_}),E0<1&&s(E0)},sun:()=>({dir:[re(.95,-.35,d0),re(.34,.9,d0),re(-1.06,.8,d0)],center:[.76,1,.76],radius:2.4})}}Lt({make:io,stops:so});
