// The back yard as a place: camera-like pictures all around you, one set per standing place and hour.
// Every picture knows how far away each of its points is, so walking and zooming move through real depth.
// World axes are those of the house model, in metres: x from the street to the back fence, y across, z up.

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, soft = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const near2pi = (a, to) => a + Math.round((to - a) / (2 * Math.PI)) * 2 * Math.PI;      // the same angle, as close to "to" as it gets
const RAD = Math.PI / 180, still = matchMedia('(prefers-reduced-motion: reduce)');
const wait = ms => new Promise(r => setTimeout(r, ms));

const world = await (async () => { for (let k = 0; ; k++) try { const r = await fetch('world.json'); if (!r.ok) throw Error(r.status); return await r.json(); } catch (e) { if (k > 3) { $('#start p').textContent = 'The yard did not load. Check the connection and open the page again.'; $('#go').hidden = $('#free').hidden = true; throw e; } await wait(400 * 2 ** k); } })();
const { places, close, story, hours } = world;

// ------------------------------------------------------------------ the picture machine
const canvas = $('#view'), gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
const small = Math.min(screen.width, screen.height) < 700 || (navigator.deviceMemory || 8) < 4;
const large = gl && !small && (navigator.deviceMemory || 8) >= 8 && !(navigator.maxTouchPoints > 1) && Math.max(screen.width, screen.height) * devicePixelRatio >= 1700 && gl.getParameter(gl.MAX_CUBE_MAP_TEXTURE_SIZE) >= 3072;
const tablet = !small && navigator.maxTouchPoints > 1;                                                            // tablets: sharp pictures, little memory
const SIDE = small ? 1024 : large ? 2560 : 2048, GRID = small ? 2 : 1;                                     // picture size of one side of the cube, and how coarse the walking mesh is
const COMMON = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp samplerCube;
const float PI=3.14159265;
vec2 around(vec3 d){ return vec2(fract(.75-atan(d.y,d.x)/(2.*PI)), .5-asin(clamp(d.z,-1.,1.))/PI); }   // place of a direction in the all-round maps
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float metres(vec3 q,float near){ return near*65535./max(q.r*65280.+q.g*255.,1.); }
`;
const FINISH = `uniform float uGrain,uTime,uDim; uniform vec2 uSize;
vec3 finish(vec3 c,vec2 px){ vec2 q=px/uSize-.5; c*=1.-.32*pow(length(q)*1.15,2.6); c+=(hash(px+fract(uTime)*61.)-.5)*uGrain; return c*uDim; }
`;
const QUAD = `void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;

function program(vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u };
}

let P;
function programs() {
  P = {
    // standing still: the picture itself, with wind in the leaves, clouds that drift and water that moves
    look: program(COMMON + QUAD, COMMON + FINISH + `
      uniform samplerCube uA,uB; uniform sampler2D uLife; uniform float uMix,uWind,uWaves,uBlur; uniform vec3 uSun; uniform mat3 uRay; out vec4 o;
      vec3 pic(samplerCube t,vec3 g){                                                       // uBlur: out of focus, 0 is sharp
        if(uBlur<.02) return texture(t,g).rgb; vec3 s=normalize(cross(g,vec3(.31,.87,.38))),u=cross(g,s),c=texture(t,g,uBlur).rgb*.28; float e=(exp2(uBlur)-1.)*.00085;
        for(int i=0;i<6;i++){ float w=float(i)*1.0472+.4; c+=texture(t,g+(s*cos(w)+u*sin(w))*e,uBlur).rgb*.12; } return c;
      }
      vec3 tex(vec3 d){ vec3 g=d.xzy; vec3 a=pic(uA,g); return uMix>0.?mix(a,pic(uB,g),smoothstep(0.,1.,uMix*1.8-.8*(.5-.5*dot(d,uSun)))):a; }      // the new light comes from its sun and spreads over the yard
      void main(){
        vec3 d=normalize(uRay*vec3(gl_FragCoord.xy/uSize*2.-1.,1.)); vec3 m=texture(uLife,around(d)).rgb; vec3 c;
        vec3 s=normalize(vec3(-d.y,d.x,1e-5)), u=cross(d,s);
        float w=m.r*uWind; vec3 q=d*9.;
        float g=.55+.45*sin(uTime*.23+d.x*1.3)*sin(uTime*.31+d.y*1.7);
        vec2 n=vec2(sin(uTime*1.55+q.x*2.1+q.y*1.7)+.6*sin(uTime*2.9+q.y*5.3+q.z*4.1)+.3*sin(uTime*5.3+q.x*13.+q.z*9.), .6*sin(uTime*1.9+q.z*3.1+q.x*1.3)+.35*sin(uTime*4.1+q.x*8.+q.y*7.));
        d=normalize(d+(s*n.x+u*n.y*.6)*w*g*.0062);
        float v=m.b*uWaves; if(v>.01) d=normalize(d+(s*sin(q.z*90.+uTime*7.)+u*sin(q.x*70.+q.y*66.-uTime*6.))*v*.0011);
        if(m.g>.01&&uWind>0.){                                                              // two slow drifts, one fades in while the other starts again
          float T=46.,a=fract(uTime/T),b=fract(uTime/T+.5),k=.0032*T*m.g; vec2 r=vec2((a-.5)*k,(b-.5)*k);
          vec3 d1=vec3(d.x*cos(r.x)-d.y*sin(r.x),d.x*sin(r.x)+d.y*cos(r.x),d.z), d2=vec3(d.x*cos(r.y)-d.y*sin(r.y),d.x*sin(r.y)+d.y*cos(r.y),d.z);
          c=mix(tex(d1),tex(d2),smoothstep(.0,1.,abs(a-.5)*2.));
        } else c=tex(d);
        if(v>.01) c*=1.+v*.16*sin(q.z*40.+uTime*5.)*sin(q.x*47.-uTime*4.);
        o=vec4(finish(c,gl_FragCoord.xy),1.);
      }`),
    // moving: the same picture laid over the shape of the yard
    shape: program(COMMON + `
      uniform sampler2D uDepth; uniform ivec2 uGridN; uniform int uStep; uniform float uNear; uniform vec3 uCentre; uniform mat4 uVP; out vec3 vP; out float vEdge;
      float at(ivec2 p){ ivec2 s=textureSize(uDepth,0); p=ivec2((p.x%s.x+s.x)%s.x,clamp(p.y,0,s.y-1)); return metres(texelFetch(uDepth,p,0).rgb,uNear); }
      void main(){
        ivec2 g=ivec2(gl_VertexID%uGridN.x,gl_VertexID/uGridN.x), p=g*uStep; ivec2 s=textureSize(uDepth,0); float r=at(p);
        vec2 uv=(vec2(p)+.5)/vec2(s); if(g.y==0) uv.y=0.; if(g.y==uGridN.y-1) uv.y=1.;
        float th=(.75-uv.x)*2.*PI, ph=(.5-uv.y)*PI; vec3 d=vec3(cos(ph)*cos(th),cos(ph)*sin(th),sin(ph));
        float i=1./r, e=0.; for(int k=0;k<4;k++){ float j=1./at(p+uStep*(k==0?ivec2(1,0):k==1?ivec2(-1,0):k==2?ivec2(0,1):ivec2(0,-1))); e=max(e,abs(i-j)/max(i,j)); }
        vEdge=e; vP=uCentre+d*min(r,60.); gl_Position=uVP*vec4(vP,1.);
      }`, COMMON + `
      uniform samplerCube uA; uniform vec3 uCentre; in vec3 vP; in float vEdge; out vec4 o;
      void main(){ float a=mix(1.,.03,smoothstep(.10,.34,vEdge)); o=vec4(texture(uA,normalize(vP-uCentre).xzy).rgb*a,a); }`),
    // a close picture, laid over its own shape
    near: program(COMMON + `
      uniform sampler2D uDepth; uniform ivec2 uGridN; uniform int uStep; uniform float uNear; uniform vec3 uCentre,uF,uR,uU; uniform vec2 uTan,uDeep; uniform mat4 uVP; out vec2 vUV; out float vEdge;      // uDeep: distance of the flat picture, and how much of its real shape it has already
      float at(ivec2 p){ ivec2 s=textureSize(uDepth,0); p=clamp(p,ivec2(0),s-1); return metres(texelFetch(uDepth,p,0).rgb,uNear); }
      void main(){
        ivec2 g=ivec2(gl_VertexID%uGridN.x,gl_VertexID/uGridN.x), p=g*uStep; vec2 uv=vec2(g)/vec2(uGridN-1); float z=at(p), i=1./z, e=0.;
        for(int k=0;k<4;k++){ float j=1./at(p+uStep*(k==0?ivec2(1,0):k==1?ivec2(-1,0):k==2?ivec2(0,1):ivec2(0,-1))); e=max(e,abs(i-j)/max(i,j)); }
        vEdge=e*uDeep.y; vUV=uv; z=1./mix(1./uDeep.x,i,uDeep.y); vec2 n=vec2(uv.x*2.-1.,1.-uv.y*2.)*uTan; vec3 w=uCentre+(uF+uR*n.x+uU*n.y)*min(z,60.); gl_Position=uVP*vec4(w,1.);
      }`, COMMON + `
      uniform sampler2D uPic; in vec2 vUV; in float vEdge; uniform float uFeather; out vec4 o;
      void main(){ vec2 q=min(vUV,1.-vUV); float a=uFeather>.002?smoothstep(0.,uFeather,q.x)*smoothstep(0.,uFeather,q.y):1.; a*=mix(1.,.05,smoothstep(.16,.5,vEdge)); o=vec4(texture(uPic,vUV).rgb*a,a); }`),
    // two moving pictures become one. Where both are torn, the color comes softly from around the tear (smaller and smaller copies of the same picture).
    // uSoft: on the way to something near, what lies behind it goes out of focus
    blend: program(COMMON + QUAD, COMMON + FINISH + `
      uniform sampler2D uX,uY; uniform float uMix,uSoft; uniform int uOver; out vec4 o;
      vec4 get(sampler2D t,vec2 q,float l){ if(l<.05) return textureLod(t,q,0.); vec2 e=exp2(l)*.42/uSize; return .25*(textureLod(t,q+e*vec2(1.,.38),l)+textureLod(t,q+e*vec2(-.38,1.),l)+textureLod(t,q+e*vec2(-1.,-.38),l)+textureLod(t,q+e*vec2(.38,-1.),l)); }
      void main(){
        vec2 q=gl_FragCoord.xy/uSize; vec3 c=vec3(0.); float left=1., m=uOver==1?0.:uMix, wa=smoothstep(0.,.12,1.-m), wb=smoothstep(0.,.12,m);
        for(int l=0;l<9;l++){
          float d=l==8?14.:uSoft+float(l); vec4 a=get(uX,q,d), b=m>0.?get(uY,q,d):vec4(0.), t=a*(1.-m)+b*m; float f=l==8?1.:smoothstep(.12,.55,max(a.a*wa,b.a*wb)); c+=left*f*t.rgb/max(t.a,2e-3); left*=1.-f; if(left<.01) break;
        }
        if(uOver==1&&uMix>0.){ vec4 b=textureLod(uY,q,0.); c=c*(1.-b.a*uMix)+b.rgb*uMix; }
        o=vec4(finish(c,gl_FragCoord.xy),1.); }`),
    // small things in the air: petals, rain, steam. They pass behind what is nearer
    air: program(COMMON + `
      in vec4 aP,aQ; uniform mat4 uVP; uniform vec3 uEye,uR,uU; uniform float uTime; uniform int uKind; out vec2 vQ; out vec3 vW; flat out vec4 vS;
      void main(){
        int k=gl_VertexID%6; vec2 c=vec2(k==0||k==3||k==5?-1.:1., k<2||k==3?-1.:1.); if(k==1)c=vec2(1.,-1.); if(k==2)c=vec2(1.,1.); if(k==4)c=vec2(1.,1.); if(k==5)c=vec2(-1.,1.);
        vQ=c; vS=aQ; vec3 p=aP.xyz, r=uR, u=uU; float s=aP.w;
        if(uKind==1){ vec3 v=normalize(vec3(aQ.xy,-1.)); vec3 e=normalize(cross(v,p-uEye)); gl_Position=uVP*vec4(vW=p+v*c.y*s+e*c.x*.0011*(1.+length(p-uEye)*.45),1.); return; }
        if(uKind==0){ float a=aQ.x,b=aQ.y; r=vec3(cos(a),sin(a),0.); u=vec3(-sin(a)*cos(b),cos(a)*cos(b),sin(b)); }
        vW=p+(r*c.x+u*c.y)*s; if(uKind==2) vW=p+uR*c.x*s+vec3(0,0,1)*(c.y+1.)*s*2.2; if(uKind==3) vW=p+vec3(c*s,0.); if(uKind==7) vW=p+(r*c.x+u*c.y*.8)*s; if(uKind==8){ vec2 q=c*vec2(1.,aQ.y)*s; vW=p+vec3(q.x*cos(aQ.x)-q.y*sin(aQ.x),q.x*sin(aQ.x)+q.y*cos(aQ.x),0.); } gl_Position=uVP*vec4(vW,1.);
      }`, COMMON + `
      in vec2 vQ; in vec3 vW; flat in vec4 vS; uniform sampler2D uDepth,uSheet; uniform float uNear,uTime; uniform vec3 uCentre,uTint; uniform int uKind; out vec4 o;
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec3 d=vW-uCentre; float r=length(d); ivec2 s=textureSize(uDepth,0); vec2 e=around(d/r); if(metres(texelFetch(uDepth,ivec2(e*vec2(s)),0).rgb,uNear)<r-.04) discard;
        if(uKind==0){ float q=length(vQ*vec2(1.25,1.)-vec2(0.,.1*vQ.x*vQ.x)); if(q>1.) discard; o=vec4(uTint*(.86+.14*vQ.y)*vS.z,smoothstep(1.,.86,q)*vS.w); }
        else if(uKind==1){ float a=(1.-vQ.x*vQ.x)*(1.-vQ.y*vQ.y)*vS.w; o=vec4(uTint,a); }
        else if(uKind==2){ vec2 q=vec2(vQ.x,(vQ.y+1.)*.5); float t=uTime*.22; q.x+=(n2(vec2(q.y*2.4-t*3.,t))-.5)*1.1*q.y; float a=n2(vec2(q.x*2.6+t,q.y*2.6-t*5.))*n2(vec2(q.x*4.+7.,q.y*4.-t*8.)); a*=smoothstep(0.,.10,q.y)*smoothstep(1.,.25,q.y)*smoothstep(.55,.0,abs(q.x)/(.35+q.y*.8)); o=vec4(uTint,a*vS.w); }
        else if(uKind==4){ vec4 c=texture(uSheet,vec2((vS.x+vQ.x*.5+.5)/16.,(vS.y+.5-vQ.y*.5)/2.)); if(c.a<.012) discard; o=vec4(c.rgb*uTint,c.a*vS.w); }
        else if(uKind==6||uKind==9){ vec4 c=texture(uSheet,vec2((vS.x+vQ.x*.5+.5)/16.,(vS.y+.5-vQ.y*.5)/6.)); if(c.a<.01) discard; o=vec4(c.rgb*uTint,c.a*vS.w); }
        else if(uKind==7){ vec4 c=texture(uSheet,vec2((vS.x+vQ.x*.5+.5)/16.,(vS.y+.5-vQ.y*.5)/6.)); c.a*=mix(1.,smoothstep(-.60,-.34,vQ.y+(n2(vec2(vW.x*170.+vW.y*130.,vQ.y*9.))-.5)*.34),vS.z); if(c.a<.01) discard; o=vec4(c.rgb*uTint,c.a*vS.w); }
        else if(uKind==8){ float q=dot(vQ,vQ); if(q>1.) discard; o=vec4(uTint,(1.-smoothstep(.15,1.,q))*vS.w); }
        else if(uKind==5){ float q=dot(vQ,vQ); if(q>1.) discard; o=vec4(uTint,exp(-3.6*q)*(1.-q)*vS.w); }
        else { float q=length(vQ),a=smoothstep(.16,.0,abs(q-vS.x))*(1.-vS.x)*vS.w; o=vec4(uTint,a); }
      }`)
  };
}

// ------------------------------------------------------------------ camera
const cam = { p: [0, 0, 0], yaw: 0, pitch: 0, fov: 72 };                                     // fov: degrees across the shorter side of the window, so that phones see enough
const fovY = f => { const a = canvas.width / canvas.height; return a >= 1 ? f * RAD : 2 * Math.atan(Math.tan(f * RAD / 2) / a * .92); };
const axes = c => { const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), f = [cp * cy, cp * sy, sp], r = [sy, -cy, 0]; return { f, r, u: [-sp * cy, -sp * sy, cp] }; };
function viewProj(c) {
  const { f, r, u } = axes(c), t = 1 / Math.tan((c.fy || fovY(c.fov)) / 2), a = canvas.width / canvas.height, n = .01, z = 160, A = (z + n) / (n - z), B = 2 * z * n / (n - z), d = v => v[0] * c.p[0] + v[1] * c.p[1] + v[2] * c.p[2];
  const R = [r[0] * t / a, u[0] * t, -f[0] * A, f[0], r[1] * t / a, u[1] * t, -f[1] * A, f[1], r[2] * t / a, u[2] * t, -f[2] * A, f[2], -d(r) * t / a, -d(u) * t, d(f) * A + B, -d(f)]; return new Float32Array(R);
}
function rays(c) { const { f, r, u } = axes(c), t = Math.tan((c.fy || fovY(c.fov)) / 2), a = canvas.width / canvas.height; return new Float32Array([r[0] * t * a, r[1] * t * a, r[2] * t * a, u[0] * t, u[1] * t, u[2] * t, f[0], f[1], f[2]]); }
function project(q, c = cam) { const { f, r, u } = axes(c), d = q.map((v, i) => v - c.p[i]), z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2], t = Math.tan((c.fy || fovY(c.fov)) / 2), a = canvas.width / canvas.height; return z <= .02 ? null : { x: ((d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / z / t / a + 1) / 2, y: (1 - (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / z / t) / 2, r: Math.hypot(...d) }; }
const toward = (a, b) => { const d = b.map((v, i) => v - a[i]), h = Math.hypot(d[0], d[1]); return { yaw: Math.atan2(d[1], d[0]), pitch: Math.atan2(d[2], h) }; };

// ------------------------------------------------------------------ pictures: tiny ones first, sharp ones as they arrive
const bitmap = (b, ...a) => createImageBitmap(b, ...a, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }).catch(() => createImageBitmap(b, ...a));
const done = b => { if (b && b.close) b.close(); }; const blobs = new Map();                  // done: a decoded picture gives its memory back at once
async function blob(url) {
  if (!blobs.has(url)) blobs.set(url, (async () => { for (let k = 0; ; k++) try { const r = await fetch(url); if (!r.ok) throw Error(url + ' ' + r.status); return await r.blob(); } catch (e) { if (k > 1) { blobs.delete(url); throw e; } await wait(500 * 2 ** k); } })());
  if (url[0] === 'f') { const l = [...blobs.keys()].filter(k => k[0] === 'f'); while (l.length > (tablet ? 18 : 60)) blobs.delete(l.shift()); }      // the large files of old places may go, the browser keeps its own copy
  return blobs.get(url);
}
const FACES = ['px', 'nx', 'pz', 'nz', 'py', 'ny'];                                           // in the order of a cube map: right, left, up, down, front, back
function cube(n) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, Math.floor(Math.log2(n)) + 1, gl.RGBA8, n, n); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; }
const scratch = document.createElement('canvas');
function side(t, i, img, n) {
  let src = img; if (img.width !== n) { scratch.width = scratch.height = n; const x = scratch.getContext('2d', { willReadFrequently: false }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, n, n); src = scratch; }
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src);
}
const mips = t => { gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); };
const flat = (img, o = {}) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); const f = o.exact ? gl.NEAREST : gl.LINEAR; if (o.mips) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mips ? gl.LINEAR_MIPMAP_LINEAR : f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };

const shapes = new Map();                                                                     // distances of a place, the same at every hour
function shape(place) {
  if (!shapes.has(place)) shapes.set(place, (async () => {
    const [d, l] = await Promise.all([blob(`d/${place}.png`).then(b => bitmap(b)), blob(`d/${place}-life.png`).then(b => bitmap(b))]);
    const c = document.createElement('canvas'); c.width = d.width; c.height = d.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(d, 0, 0); const px = x.getImageData(0, 0, c.width, c.height).data, near = places[place].near;
    const s = { tex: flat(d, { exact: 1, wrap: 1 }), life: flat(l, { wrap: 1 }), w: d.width, h: d.height, near, centre: places[place].at }; done(d); done(l);
    s.far = (dx, dy, dz) => { const r = Math.hypot(dx, dy, dz), u = (.75 - Math.atan2(dy, dx) / (2 * Math.PI) + 2) % 1, v = .5 - Math.asin(clamp(dz / r, -1, 1)) / Math.PI, i = (Math.min(s.h - 1, Math.floor(v * s.h)) * s.w + Math.min(s.w - 1, Math.floor(u * s.w))) * 4; return near * 65535 / Math.max(px[i] * 256 + px[i + 1], 1); };
    return s;
  })().catch(e => { shapes.delete(place); throw e; }));
  return shapes.get(place);
}

const rooms = new Map(); let tick = 0;                                                        // all-round pictures in the graphics memory, the oldest leave first
const KEEP = small || large || navigator.maxTouchPoints > 1 ? 3 : 5;
function room(place, hour) {
  const id = place + '-' + hour; let r = rooms.get(id); if (r) { r.used = ++tick; return r; }
  r = { id, place, hour, used: ++tick, level: 0, got: 0 }; rooms.set(id, r);
  r.tiny = (async () => { const b = await blob(`t/${id}.jpg`), n = 128, im = await bitmap(b), w = im.width / 3; const t = cube(n); done(im); for (let i = 0; i < 6; i++) { const f = await bitmap(b, (i % 3) * w, Math.floor(i / 3) * w, w, w); side(t, i, f, n); done(f); } mips(t); if (!r.level) { r.tex = t; r.level = 1; } else gl.deleteTexture(t); })();
  r.tiny.catch(() => rooms.delete(id)); r.full = null; return r;
}
async function sharpen(r) {
  if (r.full) return r.full; let t = null;
  return r.full = (async () => {
    await r.tiny; const files = small ? [`s/${r.id}.webp`] : FACES.map(f => `f/${r.id}-${f}.webp`); let miss = 0; r.got = 0;
    await Promise.all(files.map(u => blob(u).then(() => { r.got += .6 / files.length; }, () => { })));      // the files first: graphics memory is taken only when there is something to put into it
    if (here.place && ![here.room, here.next, here.want, move && move.b.room].includes(r)) { r.full = null; return; }      // nobody waits for this place any more
    const softer = async i => { miss = 1; const b = await blob(`t/${r.id}.jpg`), q = await bitmap(b), w = q.width / 3; done(q); return bitmap(b, (i % 3) * w, Math.floor(i / 3) * w, w, w); };      // a side that does not arrive stays soft
    if (tablet) tidy(0); t = cube(SIDE);
    if (small) {
      const im = await blob(files[0]).then(b => bitmap(b)).catch(e => { blobs.delete(files[0]); return null; });
      for (let i = 0; i < 6; i++) { const w = im && im.width / 3, f = im ? await createImageBitmap(im, (i % 3) * w, Math.floor(i / 3) * w, w, w) : await softer(i); side(t, i, f, SIDE); done(f); r.got = .6 + .06 * (i + 1); await nextFrame(); } done(im);
    } else for (let k = 0, lot = tablet ? 1 : 3; k < 6; k += lot) await Promise.all(FACES.slice(k, k + lot).map(async (f, j) => { const i = k + j, im = await blob(files[i]).then(b => bitmap(b)).catch(e => { blobs.delete(files[i]); return softer(i); }); await turn(); side(t, i, im, SIDE); done(im); r.got += .4 / 6; }));
    await nextFrame(); mips(t); const old = r.tex; r.tex = t; t = null; r.level = 2; r.got = 1; r.fails = 0; if (old && here.room === r && !move && !fade && !here.near && !still.matches) { if (r.old) gl.deleteTexture(r.old); r.old = old; r.born = 0; } else if (old) gl.deleteTexture(old); if (miss) { r.full = null; r.soft = (r.soft || 0) + 1; if (r.soft < 4) setTimeout(() => { if (here.room === r) bring(r); }, 7000); } tidy();
  })().catch(e => { r.full = null; r.fails = (r.fails || 0) + 1; if (t) gl.deleteTexture(t); refetch(r); throw e; });
}
const refetch = r => { for (const k of [...blobs.keys()]) if (k.includes(r.id + '.') || k.includes(r.id + '-')) blobs.delete(k); };      // a file that could not be read is fetched again
const bring = r => sharpen(r).then(paintState, e => { problem(e); if (r.fails < 4) setTimeout(() => { if (here.room === r || here.want === r) bring(r); }, 3000 * r.fails); else { r.over = 1; paintState(); } });
const nextFrame = () => new Promise(requestAnimationFrame);
let queue = Promise.resolve(); const turn = () => queue = queue.then(nextFrame);              // one side of a picture per frame, so that nothing stutters
function tidy(spare = KEEP - 2) { const keep = new Set([here.room, here.next, here.want, move && move.b.room].filter(Boolean)); const l = [...rooms.values()].filter(r => r.level === 2 && !keep.has(r)).sort((a, b) => a.used - b.used); while (l.length > spare) { const r = l.shift(); gl.deleteTexture(r.tex); if (r.old) gl.deleteTexture(r.old); r.old = null; rooms.delete(r.id); } }

const details = new Map();                                                                    // close pictures
function detail(id) {
  if (!details.has(id)) details.set(id, (async () => {
    const c = close[id], [a, d] = await Promise.all([blob(`c/${id}${small ? '-s' : ''}.webp`).then(b => bitmap(b)), blob(`c/${id}-d.png`).then(b => bitmap(b))]); const w = toward(c.at, c.to), t = c.tan;
    const v = { id, kind: 'near', c, pic: flat(a, { mips: 1 }), tex: flat(d, { exact: 1 }), w: d.width, h: d.height, near: c.near, centre: c.at, ...axes(w), yaw: w.yaw, pitch: w.pitch, tan: t }; done(a); done(d); return v;
  })().catch(e => { details.delete(id); throw e; }));
  return details.get(id);
}

function trim() {                                                                               // four close pictures stay in memory, and the one you are in
  const k = here.near, keep = [k && k.id, k && k.c.after]; for (const [id, q] of [...details]) { if (details.size <= (small || tablet ? 4 : 8)) return; if (keep.includes(id)) continue; details.delete(id); q.then(v => { gl.deleteTexture(v.pic); gl.deleteTexture(v.tex); }, () => { }); }
}

// ------------------------------------------------------------------ drawing
const grids = new Map(); let vao, fbo = [];
function grid(w, h) {
  const k = w + 'x' + h; if (grids.has(k)) return grids.get(k); const a = new Uint32Array((w - 1) * (h - 1) * 6); let i = 0;
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const p = y * w + x; a[i++] = p; a[i++] = p + w; a[i++] = p + 1; a[i++] = p + 1; a[i++] = p + w; a[i++] = p + w + 1; }
  const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, a, gl.STATIC_DRAW); const g = { b, n: a.length, w, h }; grids.set(k, g); return g;
}
function target(i, w, h) {
  let f = fbo[i]; if (f && f.w === w && f.h === h) return f; if (f) { gl.deleteTexture(f.t); gl.deleteRenderbuffer(f.z); gl.deleteFramebuffer(f.f); }
  f = fbo[i] = { w, h, f: gl.createFramebuffer(), t: gl.createTexture(), z: gl.createRenderbuffer() }; gl.bindTexture(gl.TEXTURE_2D, f.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.generateMipmap(gl.TEXTURE_2D);
  gl.bindRenderbuffer(gl.RENDERBUFFER, f.z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, f.z); return f;
}
const bind = (unit, kind, t, u) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(kind, t); gl.uniform1i(u, unit); };
function finishing({ u }) { gl.uniform1f(u.uTime, clock % 4000); gl.uniform1f(u.uGrain, .022); gl.uniform1f(u.uDim, dim); gl.uniform2f(u.uSize, canvas.width, canvas.height); }

function drawShape(v, c, feather = 0) {                                                         // v: {room, shape} or a close picture
  const near = v.kind === 'near', S = near ? v : v.shape, { p, u } = near ? P.near : P.shape, st = near ? 1 : GRID; gl.useProgram(p); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); const gw = near ? S.w : S.w / st + 1, gh = near ? S.h : S.h / st, G = grid(gw, gh);
  bind(1, gl.TEXTURE_2D, S.tex, u.uDepth); gl.uniform2i(u.uGridN, gw, gh); gl.uniform1i(u.uStep, st); gl.uniform1f(u.uNear, S.near); gl.uniform3fv(u.uCentre, S.centre); gl.uniformMatrix4fv(u.uVP, false, viewProj(c));
  if (near) { bind(0, gl.TEXTURE_2D, v.pic, u.uPic); gl.uniform3fv(u.uF, v.f); gl.uniform3fv(u.uR, v.r); gl.uniform3fv(u.uU, v.u); gl.uniform2fv(u.uTan, v.tan); gl.uniform2f(u.uDeep, Math.hypot(...v.c.to.map((q, i) => q - v.c.at[i])), move ? (move.over === 'a' ? 1 - soft(0, .30, clamp(move.t, 0, 1)) : soft(.72, 1, clamp(move.t, 0, 1))) : 1); gl.uniform1f(u.uFeather, feather); } else bind(0, gl.TEXTURE_CUBE_MAP, v.room.tex, u.uA);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G.b); gl.drawElements(gl.TRIANGLES, G.n, gl.UNSIGNED_INT, 0);
}
function drawLook(r, next, k) {
  if (r.old && (next || (r.born += tock / 1.5) >= 1)) { gl.deleteTexture(r.old); r.old = null; }      // a picture you are looking at does not snap from soft to sharp
  const mild = !next && r.old; if (mild) { next = r; r = { tex: r.old }; k = soft(0, 1, next.born); }
  const { p, u } = P.look; gl.useProgram(p); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); bind(0, gl.TEXTURE_CUBE_MAP, r.tex, u.uA); bind(1, gl.TEXTURE_CUBE_MAP, (next || r).tex, u.uB); bind(2, gl.TEXTURE_2D, here.shape ? here.shape.life : blank, u.uLife);
  gl.uniform1f(u.uMix, next ? k : 0); gl.uniform1f(u.uBlur, blur); gl.uniform3fv(u.uSun, here.next && hours[here.next.hour].sun || [0, 0, 1]); const w = still.matches ? 0 : 1; gl.uniform1f(u.uWind, w * hours[here.hour].wind); gl.uniform1f(u.uWaves, w); gl.uniformMatrix3fv(u.uRay, false, rays(cam)); finishing(P.look); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function drawMove(s) {
  const q = small ? 1 : .8, w = Math.round(canvas.width * q), h = Math.round(canvas.height * q), A = target(0, w, h), B = target(1, w, h);
  for (const [f, v, fe] of [[A, move.a, move.over === 'a' ? .42 * soft(0, .35, move.t) : 0], [B, move.b, move.b.kind === 'near' ? .42 * (1 - soft(.66, .98, move.t)) : 0]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); drawShape(v, cam, fe); }
  gl.activeTexture(gl.TEXTURE0); for (const f of [A, B]) { gl.bindTexture(gl.TEXTURE_2D, f.t); gl.generateMipmap(gl.TEXTURE_2D); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); const { p, u } = P.blend; gl.useProgram(p); gl.disable(gl.DEPTH_TEST); bind(0, gl.TEXTURE_2D, move.over === 'a' ? B.t : A.t, u.uX); bind(1, gl.TEXTURE_2D, move.over === 'a' ? A.t : B.t, u.uY); gl.uniform1i(u.uOver, move.over ? 1 : 0); gl.uniform1f(u.uMix, move.over === 'a' ? 1 - s : s); gl.uniform1f(u.uSoft, !move.over ? 0 : 5 * (move.over === 'a' ? 1 - soft(.10, .75, move.t) : soft(.30, .80, move.t))); finishing(P.blend); gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// petals, rain, rings on the wet ground, steam over the cup
const air = { n: 0 }; let blank;
function airInit() { air.v = gl.createVertexArray(); gl.bindVertexArray(air.v); air.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, air.b); const p = P.air.p; for (const [n, o] of [['aP', 0], ['aQ', 16]]) { const l = gl.getAttribLocation(p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o); } gl.bindVertexArray(vao); }
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
let petals = [], drops = [], rings = [];
// bumble bees that go from flower to flower, specks that float in low sun, moths at the path lamps
let bees = [], motes = [], moths = [], sheet = null, bird = null, birdSheet = null, robin = null, robinSheet = null, blues = [], blueSheet = null, home = null; const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function living(dt, H, put) {
  const c = here.shape.centre, id = here.place + here.hour; if (home !== id) { home = id; bees = []; moths = []; blues = []; bird = null; robin = null; }
  if (H.bees && sheet) {
    const F = world.flowers.filter(f => { const d = dist(f, c); return d > .75 && d < 6; });
    if (F.length > 4) {
      while (bees.length < H.bees) { const f = F[Math.floor(rnd(0, F.length))]; bees.push({ p: [f[0], f[1], f[2] + .03], at: f, rest: rnd(.4, 4), h: rnd(0, 6.283), k: rnd(0, 99) }); }
      for (const b of bees) {
        b.k += dt;
        if (b.fly) {
          b.t += dt / b.dur; const e = soft(0, 1, b.t), o = b.p; b.p = b.fly.a.map((v, i) => mix(v, b.fly.b[i], e) + Math.sin(Math.PI * e) * b.fly.n[i]); b.p[2] += Math.sin(b.k * 11) * .003;
          const x = b.p[0] - o[0], y = b.p[1] - o[1]; if (Math.hypot(x, y) > dt * .05) b.h += (near2pi(Math.atan2(y, x), b.h) - b.h) * Math.min(1, dt * 9); if (b.t >= 1) { b.fly = null; b.rest = rnd(1.4, 5); }
        } else {
          b.rest -= dt; const f = b.at, w = [f[0] + Math.sin(b.k * 3.1) * .012 + Math.sin(b.k * 7.7) * .004, f[1] + Math.cos(b.k * 2.6) * .012 + Math.sin(b.k * 6.1) * .004, f[2] + .026 + Math.sin(b.k * 4.3) * .007]; b.p = b.p.map((v, i) => v + (w[i] - v) * Math.min(1, dt * 7)); b.h += Math.sin(b.k * .9) * dt * .9;
          if (b.rest < 0) { let l = F.filter(g => { const d = dist(g, f); return d > .2 && d < 2.6; }); if (!l.length) l = F; const g = b.at = l[Math.floor(rnd(0, l.length))], d = dist(b.p, g), q = rnd(-.35, .35); b.fly = { a: b.p, b: [g[0], g[1], g[2] + .03], n: [-(g[1] - b.p[1]) * q, (g[0] - b.p[0]) * q, d * rnd(.08, .30)] }; b.t = 0; b.dur = Math.max(.6, d / rnd(.55, 1.15)); }
        }
      }
      put(4, H.beeTint, bees.map(b => { const v = cam.p.map((q, i) => q - b.p[i]), a = Math.atan2(v[0] * Math.sin(b.h) - v[1] * Math.cos(b.h), v[0] * Math.cos(b.h) + v[1] * Math.sin(b.h)); return [...b.p, .015, ((Math.round(a / 6.28318 * 16) % 16) + 16) % 16, v[2] / Math.hypot(...v) > .42 ? 1 : 0, 0, 1]; }));
    }
  }
  if (H.bird && birdSheet) {                                                                    // a hummingbird: it darts to a columbine, hovers with the bill in the flower, tries the next one and is gone
    const F = world.flowers.filter(f => { const d = dist(f, c); return f[3] === 'c' && d > .85 && d < 4.6; });
    if (F.length > 1) {
      const b = bird = bird || { mode: 'away', t: 0, wait: rnd(2, 3.6), k: rnd(0, 99), p: [0, 0, 9], h: 0 }; b.k += dt; b.t += dt;
      const spot = (f, h) => [f[0] - Math.cos(h) * .046, f[1] - Math.sin(h) * .046, f[2] - .029];
      const dart = (to, dur, h) => { b.a = b.p; b.b = to; b.t = 0; b.dur = dur; b.mode = 'dart'; b.face = h; b.arc = rnd(-.10, .22) * dist(b.p, to); };
      if (b.mode === 'away' && b.t > b.wait) {
        const f = b.at = F[Math.floor(rnd(0, F.length))], h = rnd(0, 6.283); b.left = Math.round(rnd(3, 6)); b.p = [f[0] - Math.cos(h) * 4, f[1] - Math.sin(h) * 4, f[2] + 2.4];
        if (!b.hello) {                                                                         // the first time it comes to look at the visitor, the way they do
          const y = cam.yaw + rnd(-.24, .24), q = clamp(cam.pitch * .6 - .04, -.5, .3), r = 1.12, to = [cam.p[0] + Math.cos(y) * Math.cos(q) * r, cam.p[1] + Math.sin(y) * Math.cos(q) * r, cam.p[2] + Math.sin(q) * r], w = y + (Math.random() < .5 ? 1.25 : -1.25);
          b.hello = 1; b.first = f; b.p = [to[0] + Math.cos(w) * 3.4, to[1] + Math.sin(w) * 3.4, to[2] + 1.1]; b.h = w + Math.PI; dart(to, .95, y + Math.PI);
        } else dart(spot(f, h), 1.05, h);
      }
      else if (b.mode === 'dart') { const e = ease(clamp(b.t / b.dur, 0, 1)), o = b.p; b.p = b.a.map((v, i) => mix(v, b.b[i], e)); b.p[2] += Math.sin(Math.PI * e) * b.arc; const x = b.p[0] - o[0], y = b.p[1] - o[1], w = e < .72 && Math.hypot(x, y) > dt * .25 ? Math.atan2(y, x) : b.face; b.h += (near2pi(w, b.h) - b.h) * Math.min(1, dt * 14); if (b.t >= b.dur) { b.t = 0; if (b.gone) { b.gone = 0; b.mode = 'away'; b.wait = rnd(12, 26); b.p = [0, 0, 9]; } else { b.mode = 'hover'; b.wait = rnd(1.6, 3.4); } } }
      else if (b.mode === 'hover') {
        const sip = .5 - .5 * Math.cos(Math.min(b.t, 9) * 3.6), w = [b.b[0] - Math.cos(b.face) * .020 * sip + Math.sin(b.k * 5.3) * .0022, b.b[1] - Math.sin(b.face) * .020 * sip + Math.cos(b.k * 4.7) * .0022, b.b[2] + Math.sin(b.k * 6.1) * .0026 + .003 * sip]; b.p = b.p.map((v, i) => v + (w[i] - v) * Math.min(1, dt * 16)); b.h += (near2pi(b.face, b.h) - b.h) * Math.min(1, dt * 9);
        if (b.t > b.wait && b.first) { const f = b.first, h = Math.atan2(f[1] - b.p[1], f[0] - b.p[0]); b.first = null; dart(spot(f, h), Math.max(.5, dist(b.p, f) / 2.4), h); }
        else if (b.t > b.wait) { const l = F.filter(g => { const d = dist(g, b.at); return d > .03 && d < 1.6; }); if (--b.left > 0 && l.length) { const g = b.at = l[Math.floor(rnd(0, l.length))], h = b.face + rnd(-1.1, 1.1); dart(spot(g, h), Math.max(.34, dist(b.p, g) / 1.6), h); } else { const h = b.h + rnd(1.6, 4.4); dart([b.p[0] + Math.cos(h) * 6, b.p[1] + Math.sin(h) * 6, b.p[2] + 3.6], 1.25, h); b.gone = 1; } }
      }
      if (b.mode !== 'away') { const v = cam.p.map((q, i) => q - b.p[i]), a = Math.atan2(v[0] * Math.sin(b.h) - v[1] * Math.cos(b.h), v[0] * Math.cos(b.h) + v[1] * Math.sin(b.h)); put(6, H.birdTint || [1, 1, 1], [[...b.p, .072, ((Math.round(a / 6.28318 * 16) % 16) + 16) % 16, Math.floor(b.k * 31) % 6, 0, 1]]); }
    }
  }
  if (H.robin && robinSheet) {                                                                  // a robin on the grass: it runs a little, stops, listens with its head tilted, picks and runs on
    const G = world.grounds.find(g => Math.hypot(g[0] - c[0], g[1] - c[1]) > g[2] + .9 && Math.hypot(g[0] - c[0], g[1] - c[1]) < 9);
    if (G) {
      const [lx, ly, lr, lz, grass] = G, free = (x, y) => Math.hypot(x - lx, y - ly) < lr, R = robin = robin || { mode: 'stand', t: 0, dur: rnd(.4, 1.6), h: rnd(0, 6.283), k: 0, a: 0, p: [lx + rnd(-.6, .6) * lr, ly + rnd(-.6, .6) * lr, lz] };
      R.t += dt; R.k += dt;
      if (R.t > R.dur) {
        R.t = 0; const q = Math.random(), go = (m, d) => { R.mode = m; R.dur = d; };
        if (R.mode === 'bend') go('peck', rnd(.2, .42)); else if (R.mode === 'peck') { if (R.again-- > 0) go('bend', .16); else go('stand', rnd(.9, 2.4)); } else if (R.mode === 'run') go('stand', rnd(.7, 2.4));
        else if (q < .44) { let l = 0; for (let i = 0; i < 24 && !l; i++) { const h = R.h + rnd(-1.8, 1.8) * (1 + i / 12), d = rnd(.25, .95), x = R.p[0] + Math.cos(h) * d, y = R.p[1] + Math.sin(h) * d; if (free(x, y)) { l = d; R.h = h; R.from = R.p; R.to = [x, y, lz]; } } if (l) go('run', l / 1.05); else go('stand', .6); }
        else if (q < .70) go('tilt', rnd(.8, 1.9)); else if (q < .90) { R.again = Math.floor(rnd(0, 3)); go('bend', .14); } else { go('stand', rnd(.6, 1.6)); if (q < .95) R.h += rnd(-.9, .9); }
      }
      if (R.mode === 'run') { const e = clamp(R.t / R.dur, 0, 1); R.p = R.from.map((v, i) => mix(v, R.to[i], e)); }
      const row = R.mode === 'run' ? 2 + Math.floor(R.k * 16) % 2 : { stand: 0, tilt: 1, bend: 4, peck: 5 }[R.mode], v = cam.p.map((q, i) => q - R.p[i]), a = Math.atan2(v[0] * Math.sin(R.h) - v[1] * Math.cos(R.h), v[0] * Math.cos(R.h) + v[1] * Math.sin(R.h)), S = H.sun, k = H.robin[4] ? .058 / S[2] : 0;
      put(8, [.02, .028, .012], [[R.p[0] - S[0] * k, R.p[1] - S[1] * k, R.p[2] + .012, H.robin[4] ? .098 : .085, H.robin[4] ? Math.atan2(S[1], S[0]) : R.h, .55, 0, H.robin[3]]]);
      put(7, H.robin.slice(0, 3), [[R.p[0], R.p[1], R.p[2] + .065 + (R.mode === 'run' ? .006 * Math.abs(Math.sin(R.k * 25)) : 0), .135, ((Math.round(a / 6.28318 * 16) % 16) + 16) % 16, row, grass ? 1 : 0, 1]]);
    }
  }
  if (H.blues && blueSheet) {                                                                   // small blue butterflies: they flutter from flower to flower, sit down, and open and close their wings
    const F = world.flowers.filter(f => { const d = dist(f, c); return f[3] !== 't' && d > .8 && d < 4.5; });
    if (F.length > 3) {
      while (blues.length < H.blues) { const f = F[Math.floor(rnd(0, F.length))]; blues.push({ p: [f[0], f[1], f[2] + .008], at: f, sit: rnd(.6, 5), h: rnd(0, 6.283), k: rnd(0, 99), beat: 0, n: 0 }); }
      put(9, H.blueTint, blues.map(b => {
        b.k += dt; let row;
        if (b.fly) {
          b.t += dt / b.dur; const e = clamp(b.t, 0, 1), w = Math.sin(Math.PI * e), o = b.p, s = e * e * (3 - 2 * e), { a: A, m: M, b: B } = b.fly; b.p = A.map((v, i) => mix(mix(v, M[i], s), mix(M[i], B[i], s), s));
          b.p[0] += w * (Math.sin(b.k * 3.7) * .09 + Math.sin(b.k * 8.3) * .035); b.p[1] += w * (Math.cos(b.k * 3.1) * .09 + Math.cos(b.k * 9.1) * .035); b.p[2] += w * (Math.sin(b.k * 7.9) * .045 + Math.sin(b.k * 13.7) * .022);
          const x = b.p[0] - o[0], y = b.p[1] - o[1]; if (Math.hypot(x, y) > dt * .08) b.h += (near2pi(Math.atan2(y, x), b.h) - b.h) * Math.min(1, dt * 7); b.beat += dt * 11; row = [0, 1, 2, 3, 4, 3, 2, 1][Math.floor(b.beat % 1 * 8)]; if (b.t >= 1) { b.fly = null; b.sit = rnd(3, 9); }
        } else {
          b.sit -= dt; const q = .5 + .5 * Math.sin(b.k * .9); row = q > .7 ? 5 : q > .28 ? 4 : 3;
          if (b.sit < 0) {                                                                      // every third flight passes close in front of the visitor
            let l = F.filter(g => { const d = dist(g, b.at); return d > .3 && d < 2.6; }); if (!l.length) l = F; const g = b.at = l[Math.floor(rnd(0, l.length))], B = [g[0], g[1], g[2] + .008], y = cam.yaw + rnd(-.30, .30), r = rnd(.62, .95), q = [cam.p[0] + Math.cos(y) * r, cam.p[1] + Math.sin(y) * r, cam.p[2] + Math.sin(clamp(cam.pitch, -.5, .3)) * r - .05], far = dist(b.p, q) + dist(q, B), go = b.n++ % 3 === 0 && far < 7;
            b.fly = { a: b.p, b: B, m: go ? q.map((v, i) => 2 * v - (b.p[i] + B[i]) / 2) : [(b.p[0] + B[0]) / 2 + rnd(-.2, .2), (b.p[1] + B[1]) / 2 + rnd(-.2, .2), Math.max(b.p[2], B[2]) + rnd(.25, .8)] }; b.t = 0; b.dur = Math.max(1.2, (go ? far : dist(b.p, B) + .3) / rnd(.55, .85));
          }
        }
        const v = cam.p.map((q, i) => q - b.p[i]), a = Math.atan2(v[0] * Math.sin(b.h) - v[1] * Math.cos(b.h), v[0] * Math.cos(b.h) + v[1] * Math.sin(b.h)); return [...b.p, .019, ((Math.round(a / 6.28318 * 16) % 16) + 16) % 16, row, 0, 1];
      }));
    }
  }
  if (H.motes) {
    while (motes.length < 110) motes.push({ a: rnd(0, 6.283), d: rnd(.45, 4.6), z: rnd(-1.3, 1.3), k: rnd(0, 99), s: rnd(.0008, .0020) }); const S = H.sun;
    put(5, H.moteTint, motes.map(q => { q.k += dt; const a = q.a + Math.sin(q.k * .07) * .5, p = [c[0] + Math.cos(a) * q.d + Math.sin(q.k * .31) * .10, c[1] + Math.sin(a) * q.d + Math.cos(q.k * .27) * .10, c[2] + q.z + Math.sin(q.k * .23) * .12], v = p.map((w, i) => w - cam.p[i]), r = Math.hypot(...v), m = Math.max(0, (v[0] * S[0] + v[1] * S[1] + v[2] * S[2]) / r); return [...p, q.s * (.7 + r * .4), 0, 0, 0, (.10 + .85 * m * m * m) * (.55 + .45 * Math.sin(q.k * 1.7))]; }));
  }
  if (H.moths) {
    if (!moths.length) moths = world.lamps.filter(l => dist(l, c) < 7).flatMap(l => [0, 1].map(() => ({ l, k: rnd(0, 99) })));
    if (moths.length) put(5, H.mothTint, moths.map(q => { q.k += dt; const k = q.k, l = q.l; return [l[0] + Math.sin(k * 2.3) * .13 + Math.sin(k * 6.1) * .05, l[1] + Math.cos(k * 1.9) * .13 + Math.cos(k * 7.3) * .04, l[2] - .03 + Math.sin(k * 3.7) * .08, .0042, 0, 0, 0, .45 + .35 * Math.sin(k * 31)]; }));
  }
}
function bits(dt) {
  if (still.matches || !here.shape || here.near) return; const H = hours[here.hour], out = [], put = (kind, tint, list) => { if (list.length) out.push([kind, tint, list]); };
  if (H.petals) { while (petals.length < H.petals) { const t = world.trees[petals.length % world.trees.length]; petals.push({ p: [t[0] + rnd(-1, 1) * 1.1, t[1] + rnd(-1, 1) * 1.1, rnd(-1.9, t[2])], a: rnd(0, 6), b: rnd(0, 6), s: rnd(.0035, .0065), v: rnd(.16, .34), w: rnd(1, 3), k: rnd(0, 6) }); }
    const wx = H.breeze[0], wy = H.breeze[1]; for (const q of petals) { q.k += dt * q.w; q.p[0] += dt * (wx + Math.sin(q.k) * .22); q.p[1] += dt * (wy + Math.cos(q.k * .8) * .22); q.p[2] -= dt * q.v * (1 + .5 * Math.sin(q.k * 2)); q.a += dt * q.w; q.b += dt * q.w * 1.3; if (q.p[2] < world.ground) { const t = world.trees[Math.floor(rnd(0, world.trees.length))]; q.p = [t[0] + rnd(-1, 1), t[1] + rnd(-1, 1), t[2] - rnd(0, 1.6)]; } } put(0, H.petalTint, petals.map(q => [...q.p, q.s, q.a, q.b, 1, .95])); }
  if (H.rain) { while (drops.length < 520) drops.push({ d: rnd(.5, 7), a: rnd(0, 6.283), z: rnd(-1.6, 3.4), v: rnd(6.5, 8.5) }); const c = here.shape.centre; for (const q of drops) { q.z -= dt * q.v; if (q.z < -1.7) { q.z = 3.4; q.a = rnd(0, 6.283); q.d = rnd(.5, 7); } } put(1, [.86, .89, .93], drops.map(q => [c[0] + Math.cos(q.a) * q.d, c[1] + Math.sin(q.a) * q.d, c[2] + q.z, .055 + q.d * .006, .05, .03, 0, .20]));
    for (let i = 0; i < 9; i++) { const a = rnd(0, 6.283), e = -rnd(.18, 1.3), d = [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)], r = here.shape.far(...d), p = d.map((v, k) => c[k] + v * r); if (r < 6 && p[2] < world.ground + .16) rings.push({ p: [p[0], p[1], p[2] + .012], t: 0, s: rnd(.012, .030) }); } rings = rings.filter(q => (q.t += dt * 2.6) < 1); put(3, [.90, .93, .97], rings.map(q => [...q.p, q.s, .15 + q.t * .8, 0, 0, .42])); }
  if (H.steam) put(2, H.steam, [[...world.cup, .034, 0, 0, 0, H.steamK]]);
  living(dt, H, put);
  if (!out.length) return; const { p, u } = P.air, { r, u: up } = axes(cam); gl.useProgram(p); gl.bindVertexArray(air.v); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); bind(0, gl.TEXTURE_2D, here.shape.tex, u.uDepth);  gl.uniform1f(u.uNear, here.shape.near); gl.uniform3fv(u.uCentre, here.shape.centre); gl.uniformMatrix4fv(u.uVP, false, viewProj(cam)); gl.uniform3fv(u.uEye, cam.p); gl.uniform3fv(u.uR, r); gl.uniform3fv(u.uU, up); gl.uniform1f(u.uTime, clock % 4000);
  for (const [k, tint, l] of out) { const a = new Float32Array(l.length * 48); l.forEach((q, i) => { for (let j = 0; j < 6; j++) a.set(q, i * 48 + j * 8); }); gl.bindBuffer(gl.ARRAY_BUFFER, air.b); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW); bind(1, gl.TEXTURE_2D, (k === 6 ? birdSheet : k === 7 ? robinSheet : k === 9 ? blueSheet : sheet) || blank, u.uSheet); gl.uniform1i(u.uKind, k); gl.uniform3fv(u.uTint, tint); gl.drawArrays(gl.TRIANGLES, 0, l.length * 6); }
  gl.bindVertexArray(vao); gl.disable(gl.BLEND);
}

// ------------------------------------------------------------------ where you are, and every way to change it
const here = { place: null, hour: null, room: null, shape: null, next: null, near: null };    // near: the close picture you are in
let tock = .016, blur = 0, waking = 0, calm = 0, breath = [0, 0];                                // blur, waking: the first moment of the day. calm, breath: the view lives a little while you stand still
let held = null, longest = .05, move = null, fade = null, clock = 0, dim = 0, dimTo = 1, last = 0, lean = [0, 0], spin = [0, 0], hand = 0, zoom = 1, idle = 0;
let sway = [0, 0]; const eye = () => here.near ? cam.p.map((q, i) => q + here.near.r[i] * sway[0] + here.near.u[i] * sway[1]) : [...cam.p];      // sway: the small breathing inside a close picture
const settle = [];                                                                             // things that wait for the movement to end
const moved = () => new Promise(r => move || fade ? settle.push(r) : r());
const cover = v => { const a = canvas.width / canvas.height; return Math.min(v.tan[1], v.tan[0] / a) * .96; };          // the close picture always fills the window, with a little to spare at its border
const nearFy = (v, z) => 2 * Math.atan(cover(v) * z);

async function ready(place, hour) { const r = room(place, hour); const [s] = await Promise.all([shape(place), r.tiny]); bring(r); return { room: r, shape: s }; }
async function arrive(place, hour, look, first) {                                                      // the first place: no walk
  let v; if (first) { const r = progress.r = room(place, hour); await r.tiny; if (here.place) return; v = { room: r, shape: null }; shape(place).then(q => { if (here.place === place && !here.shape) here.shape = q; }, problem); }      // the very first picture does not wait for its distances
  else v = await ready(place, hour); document.body.classList.add('drawn'); Object.assign(here, { place, hour, ...v, near: null }); cam.p = [...places[place].at]; const l = look || places[place].look; cam.yaw = l[0] * RAD; cam.pitch = l[1] * RAD; cam.fov = l[2] || 72; delete cam.fy; dimTo = 1; if (first) bring(v.room); $('#wait').hidden = true; paintState(); sounds(); ahead(); setTimeout(extras, 700);
}
let wish = 0; const sharp = (r, ms) => Promise.race([Promise.resolve(r.full).catch(() => { }), wait(ms)]);      // wish: the number of the newest press. An older one that is still loading gives up
async function walk(place, hour, look, secs, me = ++wish) {
  while (move || fade) await moved(); if (me !== wish) return; if (here.near) await back(); if (me !== wish) return; hour = hour || here.want && here.want.hour || here.hour; if (!places[place].hours.includes(hour)) hour = places[place].home; $('#start').hidden = true; if (!here.place) return arrive(place, hour, look); if (place === here.place) { if (hour !== here.hour) await setHour(hour, me); if (look && me === wish) await turnTo(look, secs); return; }
  const want = here.want = room(place, hour); paintState(); const v = await ready(place, hour).catch(e => { want.level = 2; throw e; }); if (me !== wish) return; const d = Math.hypot(...places[place].at.map((q, i) => q - places[here.place].at[i])), far = still.matches || d > 7.5; if (!far) await sharp(v.room, 2600); if (me !== wish) return;      // better a short wait than a blurred walk
  here.shape = here.shape || await shape(here.place); if (me !== wish) return; const a = { room: here.room, shape: here.shape }, from = { p: [...cam.p], yaw: cam.yaw, pitch: cam.pitch, fov: cam.fov };
  if (far) { move = { a, b: v, t: 0, dur: .5, step(s) { return 0; }, end() { } }; dimTo = 0; await moved(); await sharp(v.room, 3500); if (me !== wish) { dimTo = 1; return; } await arrive(place, hour, look || (still.matches ? [cam.yaw / RAD, cam.pitch / RAD, cam.fov] : null)); return; }     // too far to walk through the pictures: a short dark moment
  const to = { p: [...places[place].at], yaw: look ? near2pi(look[0] * RAD, from.yaw) : null, pitch: look ? look[1] * RAD : null, fov: look ? look[2] || 72 : null }; const dur = Math.max(secs || clamp(1.15 + d * .42, 1.5, 4.6), to.yaw === null ? 0 : Math.abs(to.yaw - from.yaw) * 1.2); steps(place, d, dur, hour);
  move = { a, b: v, t: 0, dur, step(s) { const e = ease(s), y = soft(0, 1, s), h = Math.sin(Math.PI * s); cam.p = from.p.map((q, i) => mix(q, to.p[i], e)); if (places[place].air || places[here.place].air) { } else cam.p[2] += Math.abs(Math.sin(s * d * 2.2)) * .014 * h; if (to.yaw !== null) { cam.yaw = mix(from.yaw, to.yaw, y); cam.pitch = mix(from.pitch, to.pitch, y); cam.fov = mix(from.fov, to.fov, e); } return soft(.22, .80, s); }, end() { Object.assign(here, { place, hour, ...v }); cam.p = [...places[place].at]; } };
  paintState(); await moved(); paintState(); sounds(); ahead();
}
async function setHour(hour, me = ++wish, secs = 3.2) {
  while (move || fade) await moved(); if (me !== wish) return; if (here.near) await back(); if (me !== wish || hour === here.hour) return;
  if (!places[here.place].hours.includes(hour)) { const at = places[here.place].at, l = Object.entries(places).filter(([k, p]) => p.hours.includes(hour) && !p.air).sort((a, b) => Math.hypot(...a[1].at.map((q, i) => q - at[i])) - Math.hypot(...b[1].at.map((q, i) => q - at[i]))); if (!l.length) return; tell('The last place has no picture of this hour. This is the nearest one that does.'); return walk(l[0][0], hour, undefined, undefined, me); }
  const r = here.want = room(here.place, hour); paintState(); await r.tiny.catch(e => { r.level = 2; throw e; }); bring(r); await sharp(r, 3500); if (me !== wish) return; here.next = r;
  fade = { t: 0, dur: still.matches ? .01 : secs, end() { here.room = r; here.hour = hour; here.next = null; } }; petals = petals.slice(0, hours[hour].petals || 0); sounds(hour, secs > 3 ? secs * .42 : 1.1); paintState(hour); await moved(); paintState(); ahead();
}
function turnTo(look, secs = 1.6) { const a = { y: cam.yaw, p: cam.pitch, f: cam.fov }, b = { y: near2pi(look[0] * RAD, cam.yaw), p: look[1] * RAD, f: look[2] || cam.fov }; glide = { t: 0, dur: still.matches ? .01 : Math.max(secs, Math.abs(b.y - a.y) * 1.2), step(s) { const e = soft(0, 1, s); cam.yaw = mix(a.y, b.y, e); cam.pitch = mix(a.p, b.p, e); cam.fov = mix(a.f, b.f, e); } }; return new Promise(r => glide.done = r); }
let glide = null; const letGo = () => { if (glide) { const g = glide; glide = null; g.done && g.done(); } spin = [0, 0]; };

async function closer(id, secs, me = ++wish) {                                                               // all the way in: the camera really travels there, then the close picture takes over
  while (move || fade) await moved(); if (me !== wish) return; const c = close[id]; if (here.near && c.after !== here.near.id) await back(); if (me !== wish) return; const deep = here.near;
  if (!deep) { if (here.hour !== c.hour || !c.from.includes(here.place)) await walk(c.from[0], c.hour, undefined, undefined, me); if (here.hour !== c.hour) await setHour(c.hour, me); if (me !== wish) return; }
  const want = here.want = { level: 0, got: .3 }; paintState(); const v = await detail(id).finally(() => want.level = 2); if (!here.shape) here.shape = await shape(here.place); if (me !== wish) return; letGo(); const a = deep || { room: here.room, shape: here.shape }, from = { p: eye(), yaw: cam.yaw, pitch: cam.pitch, t: Math.tan((cam.fy || fovY(cam.fov)) / 2) }, T = () => cover(v); sound('whoosh', .25);
  here.back = here.back || { yaw: cam.yaw, pitch: cam.pitch, fov: cam.fov }; zoom = 1; lean = sway = [0, 0]; here.near = v; $('#start').hidden = true; paintState();
  if (still.matches) { cam.p = [...c.at]; cam.yaw = v.yaw; cam.pitch = v.pitch; cam.fy = nearFy(v, 1); return; }
  const L = Math.hypot(...c.to.map((q, i) => q - from.p[i])), l = Math.hypot(...c.to.map((q, i) => q - c.at[i]));
  move = { a, b: v, over: 'b', t: 0, dur: Math.max(secs || clamp(1.9 + L * .45, 2.2, 4.4), 1.3 + Math.abs(near2pi(v.yaw, from.yaw) - from.yaw) * 1.2), step(s) { const e = ease(clamp(s * 1.04, 0, 1)), k = (Math.pow(l / L, e) * L - l) / (L - l || 1); cam.p = from.p.map((q, i) => mix(c.at[i], q, k)); const w = toward(cam.p, c.to), t = soft(0, .42, s); cam.yaw = mix(from.yaw, near2pi(w.yaw, from.yaw), t); cam.pitch = mix(from.pitch, w.pitch, t); cam.fy = 2 * Math.atan(Math.exp(mix(Math.log(from.t), Math.log(T()), e))); return soft(.60, .90, s); }, end() { cam.p = [...c.at]; cam.yaw = v.yaw; cam.pitch = v.pitch; cam.fy = nearFy(v, 1); } };
  await moved(); paintState(); trim();
}
async function back(all = true) {
  if (move || fade) await moved(); const v = here.near; if (!v) return; const c = v.c, up = c.after && !all ? await detail(c.after) : null, b = up || { room: here.room, shape: here.shape }, to = up ? { p: up.centre, yaw: up.yaw, pitch: up.pitch, t: () => cover(up) } : { p: here.shape.centre, yaw: here.back.yaw, pitch: here.back.pitch, t: () => Math.tan(fovY(here.back.fov) / 2) }, from = { p: eye(), yaw: cam.yaw, pitch: cam.pitch, t: Math.tan(cam.fy / 2) };
  const home_ = () => { here.near = up; cam.p = [...to.p]; cam.yaw = to.yaw; cam.pitch = to.pitch; if (up) cam.fy = nearFy(up, 1); else { cam.fov = here.back.fov; delete cam.fy; here.back = null; } zoom = 1; sway = [0, 0]; };
  if (still.matches) { home_(); paintState(); return; }
  const L = Math.hypot(...c.to.map((q, i) => q - to.p[i])), l = Math.hypot(...c.to.map((q, i) => q - from.p[i])); to.yaw = near2pi(to.yaw, from.yaw); const w0 = toward(from.p, c.to), aside = [from.yaw - near2pi(w0.yaw, from.yaw), from.pitch - w0.pitch]; sound('whoosh', .16);
  move = { a: v, b, over: 'a', t: 0, dur: Math.max(clamp(1.5 + L * .35, 1.7, 3.2), 1.3 + Math.abs(near2pi(v.yaw, to.yaw) - to.yaw) * 1.2), step(s) { const e = ease(s), k = (Math.pow(L / l, e) * l - l) / (L - l || 1); cam.p = from.p.map((q, i) => mix(q, to.p[i], k)); const w = toward(cam.p, c.to), t = 1 - soft(.5, 1, s), o = 1 - soft(0, .4, s); cam.yaw = mix(to.yaw, near2pi(w.yaw, to.yaw), t) + aside[0] * o; cam.pitch = mix(to.pitch, w.pitch, t) + aside[1] * o; cam.fy = 2 * Math.atan(Math.exp(mix(Math.log(from.t), Math.log(to.t()), e))); return soft(.08, .42, s); }, end: home_ };
  await moved(); paintState(); trim();
}
function ahead() {                                                                              // quietly fetch what is probably next
  setTimeout(async () => { if (tour.on && tour.then) { const n = tour.then; blob(`t/${n[0]}-${n[1]}.jpg`).catch(() => { }); if (!small) FACES.forEach(f => blob(`f/${n[0]}-${n[1]}-${f}.webp`).catch(() => { })); else blob(`s/${n[0]}-${n[1]}.webp`).catch(() => { }); shape(n[0]).catch(() => { }); return; } for (const n of places[here.place].to) { const h = places[n].hours.includes(here.hour) ? here.hour : places[n].home; blob(`t/${n}-${h}.jpg`).catch(() => { }); shape(n).catch(() => { }); } }, 900);
}

// ------------------------------------------------------------------ every frame
function frame(now) {
  requestAnimationFrame(frame); const real = Math.min(.3, (now - last) / 1000 || .016), dt = Math.min(longest, real); last = now; if (document.hidden || !here.room || !here.room.tex) return; clock += dt; idle += dt;
  const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.75) * Q, w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  dim += (dimTo - dim) * Math.min(1, dt * 5); tock = real; const R = here.room; if (R.old && (move || fade || here.near)) { gl.deleteTexture(R.old); R.old = null; }
  if (waking) { waking = Math.min(1, waking + real / 4.2); const a = soft(0, .10, waking); blur = 4.2 * a * (1 - soft(.12, 1, waking)); dim = 1 - .62 * a * (1 - soft(.10, .80, waking)); if (waking >= 1) waking = blur = 0; }      // like opening the eyes: dark and soft first, then sharp
  if (still.matches || hand || move || fade || glide || gentle || here.near || idle < 2.5) { calm = 0; breath = [0, 0]; }                    // standing still: a third of a degree, one breath in thirteen seconds
  else { calm = Math.min(1, calm + dt / 5); const e = calm * calm * (3 - 2 * calm), b = [Math.sin(clock * .48) * .0052 * e, Math.sin(clock * .31 + 1) * .0030 * e]; if (calm > dt) { cam.yaw += b[0] - breath[0]; cam.pitch += b[1] - breath[1]; } breath = b; }
  if (glide) { glide.t += dt / glide.dur; const g = glide; g.step(clamp(g.t, 0, 1)); if (g.t >= 1 && glide === g) { glide = null; g.done && g.done(); } }
  else if (!hand && !move) { cam.yaw += spin[0]; cam.pitch += spin[1]; spin = spin.map(v => v * Math.pow(.02, dt)); if (gentle && !here.near && !still.matches) cam.yaw -= dt * gentle; }
  let s = 0; if (move) { move.t = held === null ? move.t + dt / move.dur : held; s = move.step(clamp(move.t, 0, 1)); }
  if (here.near && !move) { const v = here.near, T = cover(v), a = canvas.width / canvas.height, my = Math.max(0, Math.atan(v.tan[0]) - Math.atan(T * zoom * a)), mp = Math.max(0, Math.atan(v.tan[1]) - Math.atan(T * zoom)); cam.yaw = clamp(near2pi(cam.yaw, v.yaw), v.yaw - my, v.yaw + my); cam.pitch = clamp(cam.pitch, v.pitch - mp, v.pitch + mp); cam.fy = nearFy(v, zoom); }
  else if (!move) { cam.pitch = clamp(cam.pitch, -86 * RAD, 80 * RAD); cam.fov = clamp(cam.fov, 26, 96); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.bindVertexArray(vao);
  if (move) { drawMove(s); if (move.t >= 1) { const m = move; m.end(); move = null; settle.splice(0).forEach(f => f()); } }
  else if (here.near) { const v = here.near, A = target(0, canvas.width, canvas.height), k = still.matches ? 0 : .010 * Math.hypot(...v.c.to.map((q, i) => q - v.c.at[i])), x = Math.sin(clock * .45) * k + lean[0] * k * 1.6, y = Math.cos(clock * .37) * k * .6 - lean[1] * k, n = Math.min(1, dt * 1.5); sway = [mix(sway[0], x, n), mix(sway[1], y, n)]; cam.p = eye(); gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); gl.viewport(0, 0, A.w, A.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); drawShape(v, cam); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.generateMipmap(gl.TEXTURE_2D); const { p, u } = P.blend; gl.useProgram(p); gl.disable(gl.DEPTH_TEST); bind(0, gl.TEXTURE_2D, A.t, u.uX); bind(1, gl.TEXTURE_2D, A.t, u.uY); gl.uniform1i(u.uOver, 1); gl.uniform1f(u.uMix, 0); gl.uniform1f(u.uSoft, 0); finishing(P.blend); gl.drawArrays(gl.TRIANGLES, 0, 3); cam.p = [...v.centre]; }
  else { let k = 0; if (fade) { fade.t += dt / fade.dur; k = soft(0, 1, fade.t); } drawLook(here.room, here.next, k); if (fade && fade.t >= 1) { const f = fade; fade = null; f.end(); settle.splice(0).forEach(q => q()); } bits(dt); }
  marks(); tuneSpeed(dt); hear(); flaps();
}
let Q = 1, slow = 0, fine = 0, rises = 0, gentle = 0;
const wake = () => { if (!still.matches && here.room && here.room.level === 2 && !move && !here.near) waking = .001; };
function tuneSpeed(dt) {                                                                         // a slower machine gets a slightly softer picture instead of a stutter; with time to spare the sharper one comes back, twice at most. Phones that draw 30 pictures a second are not slow
  if (move || waking || document.hidden || !$('#start').hidden) return; if (dt > .045) { slow++; fine = 0; } else { fine++; slow = Math.max(0, slow - .5); }
  if (slow > 40 && Q > .55) { Q *= .85; slow = fine = 0; } else if (fine > 400 && Q < 1 && rises < 2) { Q = Math.min(1, Q / .85); rises++; fine = 0; }
}

// ------------------------------------------------------------------ the marks you can press, laid over the picture
const layer = $('#marks'), touch = matchMedia('(hover: none)'); let shown = [];
function layMarks() {
  const key = [here.place, here.hour, here.near && here.near.id].join(); if (key === layMarks.key) return; layMarks.key = key;      // the same marks stay, so that a press or the keyboard does not lose them
  const l = []; if (here.near) { for (const [id, c] of Object.entries(close)) if (c.after === here.near.id) l.push({ id, kind: 'close', q: c.to, name: c.name }); }
  else { for (const n of places[here.place].to) { const p = places[n]; l.push({ id: n, kind: p.sit ? 'sit' : 'walk', q: p.mark || [p.at[0], p.at[1], p.at[2] - 1.25], name: p.sit || p.name }); } for (const [id, c] of Object.entries(close)) if (c.hour === here.hour && !c.after && c.from.includes(here.place)) l.push({ id, kind: 'close', q: c.to, name: c.name }); }
  layer.replaceChildren(...l.map(m => { const b = document.createElement('button'); b.className = 'mark ' + m.kind; b.type = 'button'; b.setAttribute('aria-label', (m.kind === 'close' ? 'Go close: ' : m.kind === 'sit' ? '' : 'Walk to ') + m.name); const s = document.createElement('span'); s.textContent = m.name; b.append(document.createElement('i'), s); b.addEventListener('click', () => { stopTour(); (m.kind === 'close' ? closer(m.id) : walk(m.id)).catch(problem); }); m.b = b; return b; })); shown = l;
}
function marks() {
  const w = canvas.clientWidth, h = canvas.clientHeight, off = !!move || !!fade || tour.on; layer.classList.toggle('off', off); if (off) return;
  for (const m of shown) { const p = project(m.q); let ok = p && p.x > .02 && p.x < .98 && p.y > .05 && p.y < .93; if (ok && !here.near && m.kind === 'close') ok = here.shape && here.shape.far(...m.q.map((v, i) => v - cam.p[i])) > p.r - .35; m.b.style.display = ok ? '' : 'none'; if (ok) m.b.style.transform = `translate(${(p.x * w).toFixed(1)}px,${(p.y * h).toFixed(1)}px)`; m.x = ok ? p.x * w : null; m.y = ok ? p.y * h : 0; }
  if (!(marks.n = (marks.n || 0) + 1 & 7)) {                                                     // no mark lies under the text and the buttons; on a phone the names show without a pointer, but never one on top of another
    const foot = ['#where', '#bar', '#caption'].map(q => $(q)).filter(e => !e.hidden && e.childElementCount + e.textContent.length).map(e => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.top, r.bottom]; }).filter(r => r[1] > r[0]), taken = [...foot];
    for (const m of [...shown].sort((a, b) => (a.kind === 'close') - (b.kind === 'close'))) {
      if (m.x === null || m.x === undefined) continue; m.wide = m.b.lastChild.offsetWidth || m.wide || 90; if (m.wide < w - 20) m.b.lastChild.style.marginLeft = (clamp(m.x, m.wide / 2 + 6, w - m.wide / 2 - 6) - m.x).toFixed(0) + 'px'; m.b.classList.toggle('under', foot.some(q => m.x > q[0] - 10 && m.x < q[1] + 10 && m.y > q[2] - 10 && m.y < q[3] + 10)); if (!touch.matches) continue;
      m.wide = m.b.lastChild.offsetWidth || 90; const x0 = m.x - m.wide / 2, x1 = m.x + m.wide / 2, y0 = m.y + 15, y1 = m.y + 44, over = a => a.some(q => x0 < q[1] + 4 && x1 > q[0] - 4 && y0 < q[3] && y1 > q[2]), hit = over(foot) || m.kind === 'close' && (x0 < 2 || x1 > w - 2 || over(taken)); if (!hit) taken.push([x0, x1, y0, y1]); m.b.classList.toggle('mute', hit);
    }
  }
}

// ------------------------------------------------------------------ hands, wheel and keys
const pts = new Map(); let pinch = 0, drag = 0;
canvas.addEventListener('pointerdown', e => { if (e.button) return; canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); hand = pts.size; letGo(); gentle = 0; drag = 0; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } if (tour.on && !tour.wait) stopTour(); });
canvas.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse' && !pts.size) { lean = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; return; }
  const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); idle = 0;
  if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); scale(pinch / d); pinch = d; return; }
  const k = (cam.fy || fovY(cam.fov)) / canvas.clientHeight; drag += Math.abs(dx) + Math.abs(dy); if (move) return; cam.yaw += dx * k; cam.pitch += dy * k; spin = [dx * k * .6, dy * k * .6];
});
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { pts.delete(e.pointerId); hand = pts.size; });
function scale(k) { if (move) return; if (here.near) { zoom = clamp(zoom * k, .28, 1); if (k > 1.02 && zoom === 1 && !scale.held) { scale.held = setTimeout(() => scale.held = 0, 900); if (scale.out) { scale.out = 0; wish++; back(false); } else scale.out = 1; } else if (zoom < 1) scale.out = 0; } else { cam.fov = clamp(cam.fov * k, 26, 96); if (cam.fov < 34 && k < 1) aim(); } }
function aim() { if (aim.t) return; let best = null; for (const m of shown) if (m.kind === 'close') { const p = project(m.q); if (p) { const d = Math.hypot((p.x - .5) * canvas.width / canvas.height, p.y - .5); if (d < .22 && (!best || d < best.d)) best = { d, id: m.id }; } } if (best) { aim.t = setTimeout(() => aim.t = 0, 1500); closer(best.id); } }      // keep zooming at a mark and you go through to the close picture
canvas.addEventListener('wheel', e => { e.preventDefault(); letGo(); gentle = 0; if (tour.on) stopTour(); scale(Math.exp(clamp(e.deltaY, -60, 60) * .0022)); }, { passive: false });
canvas.addEventListener('dblclick', e => { const r = canvas.getBoundingClientRect(); let best = null; for (const m of shown) if (m.kind !== 'close') { const p = project(m.q); if (p) { const d = Math.hypot(p.x - (e.clientX - r.left) / r.width, p.y - (e.clientY - r.top) / r.height); if (!best || d < best.d) best = { d, id: m.id }; } } if (best && best.d < .4) walk(best.id); });
const keys = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
document.addEventListener('gesturestart', e => e.preventDefault());                              // two fingers zoom the yard, not the page
addEventListener('keydown', e => {
  if (e.target.closest('dialog,input,select')) return; const k = keys[e.key]; if (e.key === 'Escape' && Object.values(panels).some(q => !q[0].hidden)) return panel(null); if (k && e.target.closest('.panel')) return;
  if (k && !e.target.closest('#hours')) { e.preventDefault(); if (tour.on) stopTour(); letGo(); gentle = 0; const f = (cam.fy || fovY(cam.fov)) * .035; spin = [k[0] * f * .5, k[1] * f * .5]; cam.yaw += k[0] * f; cam.pitch += k[1] * f; }
  else if (e.key === '+' || e.key === '=') scale(.9); else if (e.key === '-') scale(1.11); else if (e.key === 'Escape') { if (tour.on) stopTour(); else if (here.near) { wish++; back(false); } }
  else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); tour.on ? pauseTour() : startTour(); }
});

// ------------------------------------------------------------------ sound: recorded gardens, steps, and the voice
const A = { on: true, beds: {}, buf: new Map() };
function audio() { if (A.c) { A.c.resume(); return; } try { navigator.audioSession.type = 'playback'; } catch (e) { } try { A.c = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }); A.out = A.c.createGain(); A.out.connect(A.c.destination); A.out.gain.value = A.on ? 1 : 0; A.bed = A.c.createGain(); A.bed.connect(A.out); A.say = A.c.createGain(); A.say.connect(A.out); A.c.resume(); sounds(); wait(2500).then(() => { for (const n of ['chip-1', 'chip-2']) buffer(n).catch(() => { }); for (const w of ['stone', 'grass', 'wood', 'wet']) for (let i = 1; i < 5; i++) buffer(`step-${w}-${i}`).catch(() => { }); }); } catch (e) { A.c = null; } }
for (const n of ['visibilitychange', 'pointerup', 'keyup']) document.addEventListener(n, () => { if (A.c && !document.hidden && !tour.paused && A.c.state !== 'running') A.c.resume(); });      // a phone stops the sound at a call or a locked screen
document.addEventListener('visibilitychange', () => { if (document.hidden) { pts.clear(); hand = 0; if (A.c) A.c.suspend(); } else if (tour.on && !tour.paused) stayAwake(true); });      // nothing sounds while the page is out of sight
async function buffer(n) { if (!A.buf.has(n)) A.buf.set(n, blob(`a/${n}.mp3`).then(b => b.arrayBuffer()).then(b => new Promise((r, j) => A.c.decodeAudioData(b, r, j))).catch(e => { wait(9000).then(() => A.buf.delete(n)); throw e; })); return A.buf.get(n); }
async function bed(n, g, tau = 1.1) {                                                                      // endless recordings: the file repeats after "loop" seconds, so the seam cannot be heard
  if (!A.c) return; let b = A.beds[n]; if (!b) { if (g <= 0) return; b = A.beds[n] = { g: A.c.createGain(), pan: A.c.createStereoPanner ? A.c.createStereoPanner() : null, want: g }; b.g.gain.value = 0; if (b.pan) { b.g.connect(b.pan); b.pan.connect(A.bed); } else b.g.connect(A.bed); try { const f = await buffer(n), s = A.c.createBufferSource(), L = world.beds[n]; s.buffer = f; s.loop = true; s.loopStart = .25; s.loopEnd = Math.min(f.duration, .25 + L); s.connect(b.g); s.start(0, .25 + Math.random() * L * .8); } catch (e) { delete A.beds[n]; return; } g = b.want; }
  b.want = g; b.g.gain.cancelScheduledValues(A.c.currentTime); b.g.gain.setTargetAtTime(g, A.c.currentTime, tau);
}
function sounds(hour = here.hour, tau = 1.1) { if (!A.c || !hour) return; const H = hours[hour].beds, k = places[here.place].air ? .55 : 1; for (const n of Object.keys(world.beds)) if (n !== 'stream') bed(n, (H[n] || 0) * k, tau); }
async function sound(n, g = .5, at = 0, rate = 1, pan = 0) { if (!A.c || !A.on) return; try { const t = A.c.currentTime + at, f = await buffer(n), s = A.c.createBufferSource(), v = A.c.createGain(); if (A.c.currentTime > t + .15) return; v.gain.value = g; s.buffer = f; s.playbackRate.value = rate; s.connect(v); if (pan && A.c.createStereoPanner) { const q = A.c.createStereoPanner(); q.pan.value = pan; v.connect(q); q.connect(A.bed); } else v.connect(A.bed); s.start(Math.max(t, A.c.currentTime)); } catch (e) { } }      // a step that would come too late is left out
function steps(place, d, T, hour = here.hour) { if (!A.c || places[place].air || places[here.place].air || places[here.place].sit && d < 1.6) return; const from = floor(here.place, here.hour), to = floor(place, hour), n = clamp(Math.round(d / .62), 2, 9); for (let i = 0; i < n; i++) sound(`step-${i < n * .4 ? from : to}-${1 + (i + Math.floor(Math.random() * 2)) % 4}`, .34 + Math.random() * .08, T * (.16 + .70 * i / n), .95 + Math.random() * .1); }
function floor(k, h) { const w = places[k].under || (k === 'stairs' || k === 'deck' ? 'wood' : 'stone'); return w === 'stone' && hours[h] && hours[h].rain ? 'wet' : w; }                    // what the shoes walk on: grass, cedar, stone, wet stone
// The wings of the hummingbird and of the nearest bumble bee are heard from where they fly, softly, and only from close by; also in their near pictures.
const wings = A.wings = {}, ear = d => { const { r } = axes(cam); return clamp((d[0] * r[0] + d[1] * r[1]) / Math.max(Math.hypot(...d), .25) * .75, -.8, .8); }; let flap = 0, chirp = 0, mood = '';
async function wing(n, g, pan, rate, tau) {
  let w = wings[n]; if (!w) { if (g < .003) return; w = wings[n] = { k: 0, g: A.c.createGain(), pan: A.c.createStereoPanner ? A.c.createStereoPanner() : null }; w.g.gain.value = 0; w.g.connect(w.pan || A.bed); if (w.pan) w.pan.connect(A.bed); try { const f = await buffer(n), s = A.c.createBufferSource(); s.buffer = f; s.loop = true; s.loopStart = .25; s.loopEnd = 6.25; s.connect(w.g); s.start(0, .25 + Math.random() * 5); w.s = s; } catch (e) { wait(9500).then(() => delete wings[n]); } return; }
  if (!w.s || !g && !w.k) return; w.k = g; const t = A.c.currentTime; w.g.gain.setTargetAtTime(g, t, tau); if (!g) return; w.s.playbackRate.setTargetAtTime(rate, t, .09); if (w.pan) w.pan.pan.setTargetAtTime(pan, t, .08);
}
function flaps() {
  if (!A.c || !here.hour || (flap = (flap + 1) % 4)) return; const H = hours[here.hour], v = !move && here.near && here.near.id, free = !here.near && !move && !fade, far = p => p.map((q, i) => q - cam.p[i]);
  let g = 0, p = 0, q = 1; if (v === 'bird') { g = .21 + .05 * Math.sin(clock * .8) + .03 * Math.sin(clock * 2.3); p = .12 * Math.sin(clock * .5); if (clock > chirp) { if (chirp && clock - chirp < 2) sound(Math.random() < .6 ? 'chip-1' : 'chip-2', .15, 0, rnd(.96, 1.04), p); chirp = clock + rnd(4, 9); } }
  else if (free && H.bird && bird && bird.mode !== 'away') { const d = far(bird.p), r = Math.hypot(...d); g = .44 / (1 + r * r * .9); p = ear(d); q = bird.mode === 'dart' ? 1.09 : 1; const m = bird.mode + (bird.gone ? 2 : bird.first ? 1 : 0); if (m !== mood && r < 4.5 && (m === 'hover1' || m === 'dart2')) sound(m === 'hover1' ? 'chip-1' : 'chip-2', .20 / (1 + r * r * .25), .2, rnd(.97, 1.03), p); mood = m; } else mood = '';
  wing('hum', g, p, q, v ? .7 : .09); g = 0; q = 1;
  if (v === 'bee') { g = .15 + .05 * Math.sin(clock * .9) + .03 * Math.sin(clock * 2.7); p = .10 * Math.sin(clock * .6); q = 1 + .03 * Math.sin(clock * 1.3); }
  else if (free && H.bees && bees.length) { let b = null, r = 9; for (const e of bees) { const x = dist(e.p, cam.p); if (x < r) { r = x; b = e; } } if (r < 4) { g = (b.fly ? .30 : .17) / (1 + r * r * 2); p = ear(far(b.p)); q = (b.fly ? 1.05 : .97) + .03 * Math.sin(b.k * 1.7); } }
  wing('buzz', g, p, q, v ? .7 : .14);
}
let heard = 0; function hear() {                                                                // the water stones are heard from where they stand
  if (!A.c || (heard = (heard + 1) % 12)) return; const w = world.water, d = w.map((v, i) => v - cam.p[i]), r = Math.hypot(...d), { r: right } = axes(cam), g = here.hour ? .62 / (1 + r * r * .55) * (hours[here.hour].rain ? .5 : 1) : 0, b = A.beds.stream; if (!b) { if (g > .02) bed('stream', g); return; } b.want = g; b.g.gain.setTargetAtTime(g, A.c.currentTime, .3); if (b.pan) b.pan.pan.setTargetAtTime(clamp((d[0] * right[0] + d[1] * right[1]) / Math.max(r, .4) * .8, -1, 1), A.c.currentTime, .2);
}

// ------------------------------------------------------------------ the story
const tour = { on: false, id: 0, paused: false, then: null }, cap = $('#caption'); let voice = null;
// The clock of the tour follows the sound, so that words and pictures stay together. When the sound stands still (a call, a locked screen, sound that is not allowed) it goes on by itself.
const beat = { t: 0, a: 0, p: 0, quiet: 0 };
function time() {
  const p = performance.now() / 1000, a = A.c ? A.c.currentTime : 0, da = a - beat.a, dp = Math.min(.3, p - beat.p); beat.a = a; beat.p = p; if (tour.paused || document.hidden) return beat.t;
  beat.quiet = da > 0 ? 0 : beat.quiet + dp; return beat.t += da > 0 ? da : !A.c || beat.quiet > 1 ? dp : 0;
}
let awake = null; async function stayAwake(on) { try { if (on && !awake && !document.hidden) { awake = await navigator.wakeLock.request('screen'); awake.addEventListener('release', () => awake = null); if (!tour.on) stayAwake(false); } else if (!on && awake) { const w = awake; awake = null; await w.release(); } } catch (e) { } }      // the screen stays on while the day plays
async function say(part) {                                                                      // plays one part and shows its words as they are spoken
  const w = world.words[part], run = tour.id; if (!w) return; let src = null;
  if (A.c) { const f = await buffer('v-' + part).catch(() => null); if (run !== tour.id) return; if (f) { src = A.c.createBufferSource(); src.buffer = f; src.connect(A.say); src.start(); } A.bed.gain.setTargetAtTime(hours[here.hour] && hours[here.hour].rain ? .42 : .55, A.c.currentTime, .5); }
  const started = time(), now = () => time() - started;
  voice = { now, src, part, words: w.words, end: w.seconds }; const lines = phrases(w.words); let k = -1;
  await new Promise(r => { const q = setInterval(() => { if (run !== tour.id) { clearInterval(q); try { src && src.stop(); } catch (e) { } r(); return; } const t = now(); if (src && beat.quiet > 1.5) { try { src.stop(); } catch (e) { } src = null; }      /* the sound stood still: the captions go on, the voice is back with the next part */ const i = lines.filter(l => t >= l.a - .12).length - 1; if (i !== k) { k = i; cap.textContent = i < 0 ? '' : lines[i].t; } if (t >= w.seconds) { clearInterval(q); r(); } }, 60); });
  if (run === tour.id) { voice = null; if (A.c) A.bed.gain.setTargetAtTime(1, A.c.currentTime, .8); }
}
function phrases(words) { const out = []; let l = null; for (const [t, a, b] of words) { if (!l) { l = { a, t: '' }; out.push(l); } l.t += (l.t ? ' ' : '') + t; if (/[.?!]$/.test(t) && l.t.length > 26 || /,$/.test(t) && l.t.length > 44 || l.t.length > 74) l = null; } return out; }
const word = async (w, lead = .35) => { const run = tour.id, [say_, nth = 1] = w.split('#');                 // "still#2": the second time the word is spoken
  while (run === tour.id && !voice && !tour.said) await wait(50); const v = voice; if (!v) return; let n = 0; const i = v.words.findIndex(q => q[0].toLowerCase().replace(/[^a-z']/g, '') === say_ && ++n >= nth); const t = i < 0 ? 0 : v.words[i][1] - lead; while (run === tour.id && voice === v && v.now() < t) await wait(50); };
async function startTour(from = 0) {
  audio(); if (tour.on) return; if (!from && !$('#start').hidden) wake(); for (const k of ['near', 'about']) if (!panels[k][0].hidden) panel(k); $('#start').hidden = true; tour.on = true; const run = ++tour.id; wish++; gentle = 0; stayAwake(true); if (!here.place) { $('#wait').hidden = false; progress(); } paintState(); const alive = () => run === tour.id;
  for (let i = from; i < story.length && alive(); i++) {
    const p = story[i]; tour.i = i; tour.then = story[i + 1] ? [story[i + 1].place, story[i + 1].hour] : null; paintState(); if (A.c) buffer('v-' + p.id).catch(() => { });
    while (move || fade) await moved(); if (!alive()) break; if (here.near) await back(); if (!alive()) break;
    try { if (p.place !== here.place) await walk(p.place, p.hour, p.look, p.secs); else { if (p.hour !== here.hour) await setHour(p.hour, undefined, p.fade || (p.hour === 'dawn' && here.hour === 'dusk' ? 5.2 : 3.2)); if (!alive()) break; await turnTo(p.look, p.secs || 2); } } catch (e) { problem(e); } if (!alive()) break;
    ahead(); if (i === from && here.room) await sharp(here.room, 5000); await pause(p.before !== undefined ? p.before : p.breath || 350);      // before: silence, only the garden, until the first word
    if (!alive()) break; let over = false; tour.said = false; const talk = say(p.id).catch(problem).then(() => { if (alive()) tour.said = true; }); await wait(80); (async () => { for (const c of p.cues || []) try { await word(c[0]); if (!alive()) return; if (c[1] === 'look') turnTo(c.slice(2, 5), c[5] || 3); else if (c[1] === 'close') await closer(c[2], c[3]); else if (c[1] === 'walk') await walk(c[2], here.hour, c[3], c[4]); else if (c[1] === 'back') await back(c[2] !== 'one'); if (!alive()) return; } catch (e) { problem(e); } })().then(() => over = true);
    await talk; if (!alive()) break; cap.textContent = ''; while (alive() && (move || !over)) await wait(60); await pause(p.rest || 700);
  }
  if (alive()) { tour.on = false; tour.then = null; tour.i = 0; stayAwake(false); paintState(); }
}
async function pause(ms) { const run = tour.id, t = time(); while (run === tour.id && time() - t < ms / 1000) await wait(40); }
function stopTour() { if (!tour.on) return; tour.id++; wish++; voice = here.want = null; tour.on = false; tour.paused = false; tour.then = null; stayAwake(false); cap.textContent = ''; if (glide) { const g = glide; glide = null; g.done && g.done(); } if (A.c) { A.c.resume(); A.bed.gain.setTargetAtTime(1, A.c.currentTime, .5); } paintState(); }
function pauseTour() { if (!tour.on) return; tour.paused = !tour.paused; if (A.c) tour.paused ? A.c.suspend() : A.c.resume(); stayAwake(!tour.paused); paintState(); }

// ------------------------------------------------------------------ the frame around the picture
const say1 = $('#where'), bar = $('#bar'), hoursBox = $('#hours');
hoursBox.replaceChildren(...Object.entries(hours).map(([k, h]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.h = k; b.innerHTML = '<i></i>'; b.append(h.name); b.addEventListener('click', () => { stopTour(); audio(); setHour(k).catch(problem); }); return b; }));
const plan = $('#plan'), spots = $('#spots');
for (const [k, p] of Object.entries(places)) { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'spot'); g.setAttribute('role', 'button'); g.setAttribute('tabindex', '0'); g.setAttribute('aria-label', p.name); g.dataset.p = k; const q = p.dot || p.at; g.setAttribute('transform', `translate(${q[0]} ${-q[1]})`); g.innerHTML = '<circle class="hit" r=".52"/><circle class="dot" r=".17"/>'; const f = () => { stopTour(); audio(); walk(k).catch(problem); }; g.go = f; g.at = q; g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); f(); } }); spots.append(g); }
plan.querySelector('svg').addEventListener('click', e => {                                       // a finger is wider than a dot: the nearest place counts
  const m = plan.querySelector('svg').getScreenCTM(); if (!m) return; const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); let best = null; for (const g of spots.children) { const d = Math.hypot(g.at[0] - q.x, -g.at[1] - q.y); if (d < 1.3 && (!best || d < best.d)) best = { d, g }; } if (best) best.g.go();
});
const cone = $('#cone'); setInterval(() => { if (plan.hidden || !here.place) return; const a = -cam.yaw / RAD, q = places[here.place].dot || cam.p; cone.setAttribute('transform', `translate(${(here.near || move ? cam.p[0] : q[0]).toFixed(2)} ${(-(here.near || move ? cam.p[1] : q[1])).toFixed(2)}) rotate(${a.toFixed(1)})`); }, 80);
const near = $('#near'); near.querySelector('.row').replaceChildren(...Object.entries(close).filter(([, c]) => !c.after).map(([id, c]) => { const b = document.createElement('button'); b.type = 'button'; const i = document.createElement('img'); i.src = `c/${id}-t.jpg`; i.alt = ''; i.loading = 'lazy'; i.width = 216; i.height = 144; const s = document.createElement('b'); s.textContent = c.name; const t = document.createElement('small'); t.textContent = hours[c.hour].name; b.append(i, s, t); b.addEventListener('click', () => { stopTour(); audio(); panel(null); closer(id).catch(problem); }); return b; }));
const panels = { plan: [plan, $('#b-plan')], near: [near, $('#b-near')], about: [$('#about'), $('#b-about')] };
function panel(n) { for (const [k, [el, b]] of Object.entries(panels)) { const on = k === n && el.hidden, inside = el.contains(document.activeElement); el.hidden = !on; b.setAttribute('aria-expanded', on); if (inside && !on) b.focus(); } }
for (const k in panels) panels[k][1].addEventListener('click', () => panel(k)); $('#about .shut').addEventListener('click', () => panel(null)); $('#near .shut').addEventListener('click', () => panel(null));
$('#b-sound').addEventListener('click', () => { A.on = !A.on; if (A.on && !tour.paused) audio(); if (A.out) A.out.gain.setTargetAtTime(A.on ? 1 : 0, A.c.currentTime, .08); paintState(); });
$('#b-full').addEventListener('click', () => { const d = document; (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen ? d.documentElement.requestFullscreen() : Promise.reject()).catch(() => { $('#b-full').hidden = true; }); }); if (!document.fullscreenEnabled) $('#b-full').hidden = true;
$('#b-tour').addEventListener('click', () => tour.on ? pauseTour() : startTour(tour.i || 0)); $('#b-stop').addEventListener('click', stopTour); $('#b-back').addEventListener('click', () => { stopTour(); wish++; back(false); });
$('#go').addEventListener('click', () => { startTour(0); canvas.focus({ preventScroll: true }); }); $('#free').addEventListener('click', () => { audio(); $('#start').hidden = true; canvas.focus({ preventScroll: true }); gentle = 0; if (!here.place) { $('#wait').hidden = false; progress(); } paintState(); if (here.place) turnTo(places[here.place].look, 2.2); });
function progress() {                                                                            // the thin line at the top: how much of the next picture has arrived
  const r = here.want || here.room || progress.r, l = $('#load'); l.hidden = !!r && (r.level === 2 || !!r.over); if (l.hidden) return;
  l.style.setProperty('--got', Math.round(6 + (r ? r.got : 0) * 94) + '%'); clearTimeout(progress.t); progress.t = setTimeout(here.place ? paintState : progress, 200);
}
let told = null; const tell = text => { const me = told = { text, from: here.place }; setTimeout(() => { if (told === me) { told = null; paintState(); } }, 14000); };      // a line that stands in for the text of the place for a while
function paintState(h) {
  if (!here.place) return; const hour = typeof h === 'string' ? h : here.next ? here.next.hour : here.hour, p = places[here.place], c = here.near && here.near.c, open = !$('#start').hidden;
  document.body.classList.toggle('open', open); document.body.classList.toggle('touring', tour.on); for (const b of hoursBox.children) { b.setAttribute('aria-pressed', b.dataset.h === hour); const none = !p.hours.includes(b.dataset.h); b.classList.toggle('none', none); b.title = none ? 'In another place nearby' : ''; }
  if (told && told.place && told.place !== here.place) told = null; say1.replaceChildren(); const a = document.createElement('b'), t = document.createElement('span'); a.textContent = c ? c.name : p.name; t.textContent = c ? c.text : told && here.place !== told.from ? (told.place = here.place, told.text) : p.text || ''; say1.classList.toggle('told', !c && !!told && here.place !== told.from); say1.append(a, t); say1.hidden = open || tour.on;
  $('#b-back').hidden = !here.near || tour.on; const T = $('#b-tour'); T.querySelector('span').textContent = tour.on ? tour.paused ? 'Go on' : 'Pause' : 'Play the day'; T.dataset.s = tour.on && !tour.paused ? 'pause' : 'play'; $('#b-stop').hidden = !tour.on;
  $('#b-sound').setAttribute('aria-pressed', A.on); $('#b-sound').setAttribute('aria-label', A.on ? 'Sound is on' : 'Sound is off'); $('#b-sound').dataset.on = A.on; for (const g of spots.children) g.classList.toggle('on', g.dataset.p === here.place);
  progress(); layMarks();
  try { if (!open) history.replaceState(null, '', '#' + here.place + '-' + here.hour); } catch (e) { }
}
function problem(e) { console.error(e); const n = $('#note'); n.textContent = 'A picture did not arrive. Check the connection, then press the place again.'; n.hidden = false; clearTimeout(problem.t); problem.t = setTimeout(() => n.hidden = true, 6000); }

// ------------------------------------------------------------------ start
document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'fonts.css' }));      // the two typefaces come from our own folder and never hold up the first picture
function plain(text) { document.body.classList.add('plain', 'open'); document.body.classList.remove('drawn', 'touring'); $('#start').hidden = false; $('#start p').textContent = text; $('#go').hidden = $('#free').hidden = $('#load').hidden = $('#wait').hidden = true; }      // one good picture and a line of text
const can = gl && (() => { try { programs(); return true; } catch (e) { console.error(e); return false; } })();
let extras = () => {                                                                             // the pictures of the animals come after the first picture of the yard
  extras = () => { }; for (const [n, f] of [['bee', i => sheet = i], ['bird', i => birdSheet = i], ['robin', i => robinSheet = i], ['azure', i => blueSheet = i]]) blob(`l/${n}.webp`).then(b => bitmap(b)).then(i => { f(flat(i, { mips: 1 })); done(i); blobs.delete(`l/${n}.webp`); }).catch(() => { });
};
if (!can) plain('This browser cannot draw the walk-through, so here is one picture of it. In a current Chrome, Safari, Edge or Firefox you can walk around.');
else {
  let lost = 0; canvas.addEventListener('webglcontextlost', e => {                               // a phone may take the graphics memory away, mostly while another app is open: start again where the visitor was, but never in a circle
    e.preventDefault(); if (lost++) return; const part = tour.on ? tour.i : 0; stopTour(); try { sessionStorage.setItem('yard-part', part); } catch (x) { }
    const again = () => performance.now() < 15000 ? plain('This device had too little room for the pictures just now. Close other pages, then open this one again.') : location.reload();
    document.hidden ? document.addEventListener('visibilitychange', () => setTimeout(again, 400), { once: true }) : setTimeout(again, 1500);
  });
  try { tour.i = +sessionStorage.getItem('yard-part') || 0; sessionStorage.removeItem('yard-part'); } catch (x) { }
  vao = gl.createVertexArray(); gl.bindVertexArray(vao); airInit(); blank = flat(new ImageData(new Uint8ClampedArray(4), 1, 1)); progress();
  const h = location.hash.slice(1).split('-'), ok = places[h[0]] && places[h[0]].hours.includes(h[1]), first = ok ? h : world.first; dim = 0;
  const begin = () => here.place || arrive(first[0], first[1], ok ? null : world.opening, true).then(() => { if (!ok && !$('#start').hidden) gentle = .022; }, e => { problem(e); setTimeout(begin, 4000); }); begin(); requestAnimationFrame(frame);
  window.yard = { get sound() { return A; }, here, cam, places, close, walk, setHour, closer, back, skip: n => { for (let i = 0; i < n * 20; i++) living(.05, world.hours[here.hour], () => { }); return { bird: bird && { mode: bird.mode, p: bird.p, h: bird.h }, robin: robin && { mode: robin.mode, p: robin.p, h: robin.h }, blues: blues.map(b => ({ fly: !!b.fly, p: b.p, h: b.h, n: b.n })) }; }, startTour, stopTour, tour, turnTo, moved, hold: t => held = t, slowest: v => longest = v, state: () => ({ place: here.place, hour: here.hour, near: here.near && here.near.id, level: here.room && here.room.level, move: !!move, fade: !!fade, Q }) };      // for testing
}
