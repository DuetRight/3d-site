// Renderer, sky, light swarm, glowing path and picture finish.
import * as THREE from 'three';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const C = (h) => new THREE.Color(h);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const lin = (a, b, x) => clamp((x - a) / (b - a));
export const S = (a, b, x) => { const k = lin(a, b, x); return k * k * (3 - 2 * k); };
export const SS = (a, b, x) => { const k = lin(a, b, x); return k * k * k * (k * (k * 6 - 15) + 10); };
/** Rises between a and b, falls between c and d. */
export const win = (a, b, c, d, x) => S(a, b, x) * (1 - S(c, d, x));
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const NOISE = /* glsl */`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
`;

export const SKY = /* glsl */`
uniform float uStar,uRot,uDawn,uCloud,uSkyT; uniform vec3 uSun,uHaze;
float starLayer(vec3 d,float n,float th){vec3 p=d*n,i=floor(p),f=fract(p)-.5;vec3 r=h33(i);
 float b=step(th,r.x);vec3 o=(h33(i+9.)-.5)*.55;float q=dot(f-o,f-o);
 return b*exp(-q*150.)*(.35+2.6*pow(r.y,5.))*(.8+.2*sin(uSkyT*(1.+3.*r.z)+r.y*40.));}
vec3 skyCol(vec3 d){
 float c=cos(uRot),s=sin(uRot);vec3 q=vec3(c*d.x-s*d.y,s*d.x+c*d.y,d.z);
 float h=d.y;
 // night
 vec3 zen=vec3(.0045,.008,.022),hor=vec3(.010,.022,.045)+uHaze;
 vec3 n=mix(hor,zen,smoothstep(-.15,.6,h));
 float band=exp(-pow(dot(q,normalize(vec3(.35,.45,.82)))*3.1,2.));
 float neb=fbm(q*3.2+3.);
 n+=band*(vec3(.022,.028,.055)*neb*1.7+vec3(.030,.016,.022)*pow(neb,3.)*2.);
 float st=starLayer(q,60.,.86)*1.1+starLayer(q,120.,.84-.1*band)*.45;
 n+=st*mix(vec3(.75,.85,1.1),vec3(1.1,.85,.65),h33(floor(q*60.)).z)*uStar;
 // dawn
 float mu=max(dot(normalize(vec3(d.x,max(d.y,-.05)*.6,d.z)),normalize(vec3(uSun.x,0.,uSun.z))),0.);
 float up=max(h,0.);
 vec3 dz=mix(vec3(.022,.055,.16),vec3(.075,.19,.40),smoothstep(.45,1.,uDawn));
 vec3 dm=mix(vec3(.10,.085,.21),vec3(.34,.27,.33),smoothstep(.45,1.,uDawn));
 vec3 dh=mix(vec3(.55,.17,.12),vec3(.92,.42,.15),smoothstep(.4,1.,uDawn));
 vec3 dd=mix(dm,dz,smoothstep(.04,.62,up));
 dd=mix(dd,dh,exp(-up*(7.-3.*mu))*(.22+.78*mu*mu));
 float sd=max(dot(d,uSun),0.);
 float above=smoothstep(-.10,.03,uSun.y);
 dd+=above*(vec3(1.2,.5,.16)*pow(sd,60.)*.40+vec3(2.2,1.2,.5)*pow(sd,700.)*.8+vec3(30.,20.,11.)*smoothstep(.99935,.99965,sd));
 if(uCloud>.01&&h>.0){
  vec2 u=d.xz/(h+.16);float cl=fbm(vec3(u*1.15+vec2(uSkyT*.008,0.),2.));cl=smoothstep(.47,.78,cl+.05*mu)*smoothstep(.01,.12,h);
  vec3 cc=mix(vec3(.10,.085,.17),mix(vec3(1.0,.36,.24),vec3(.98,.50,.30),smoothstep(.6,1.,uDawn)),(.18+.82*mu)*smoothstep(.2,.8,uDawn));
  dd=mix(dd,cc,cl*uCloud*.8);
 }
 float k=smoothstep(0.,.42,uDawn);
 return mix(n,dd+n*.6*(1.-smoothstep(.3,.75,uDawn)),k);
}`;

export function makeWorld(canvas, phone) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = !phone;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.autoClear = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 1500);
  scene.fog = new THREE.FogExp2(0x03060e, 0.004);

  // light
  const hemi = new THREE.HemisphereLight(0x7fa0ff, 0x1a120c, 0.35);
  const key = new THREE.DirectionalLight(0xffffff, 1);
  key.castShadow = !phone; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  const rim = new THREE.DirectionalLight(0x8fd8ff, 0.6);
  const spark = new THREE.PointLight(0xffb060, 10, 40, 1.8);
  const lamp = new THREE.PointLight(0xffa050, 0, 60, 1.6);
  lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -.004; lamp.shadow.normalBias = .03; lamp.shadow.radius = 3; lamp.shadow.camera.near = .25; lamp.shadow.camera.far = 22;
  scene.add(hemi, key, key.target, rim, rim.target, spark, lamp);

  // soft studio surroundings for metal and glaze
  {
    const env = new THREE.Scene();
    const box = (c, i, s, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...s), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(i) })); m.position.set(...p); env.add(m); };
    const room = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: C(0x0b1630), side: THREE.BackSide })); env.add(room);
    box(0xffd9a8, 9, [6, .3, 3], [3, 8, 2]); box(0x9fd0ff, 6, [.3, 6, 5], [-9, 2, -2]); box(0xff9a50, 4, [5, 1.2, .3], [2, -1, -10]); box(0xffffff, 5, [.3, 3, 1.2], [9, 3, 4]);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.03).texture; scene.environmentIntensity = 0.3; pm.dispose();
  }

  // sky
  const skyU = { uStar: { value: 1 }, uRot: { value: 0 }, uDawn: { value: 0 }, uCloud: { value: 0 }, uSkyT: { value: 0 }, uSun: { value: V(1, -.1, -.25).normalize() }, uHaze: { value: C(0) } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 vD;' + NOISE + SKY + 'void main(){gl_FragColor=vec4(skyCol(normalize(vD)),1.);}',
  }));
  sky.renderOrder = -100; sky.frustumCulled = false; scene.add(sky);

  // ---------- picture finish ----------
  const hf = { type: THREE.HalfFloatType, depthBuffer: false };
  const main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const N = +new URLSearchParams(location.search).get('bloom') || (phone ? 5 : 6), down = [], upT = [];
  for (let i = 0; i < N; i++) { down.push(new THREE.WebGLRenderTarget(4, 4, hf)); upT.push(new THREE.WebGLRenderTarget(4, 4, hf)); }
  const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const fsScene = new THREE.Scene(), fsMesh = new THREE.Mesh(tri); fsMesh.frustumCulled = false; fsScene.add(fsMesh);
  const vs = 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
  const mk = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: f, depthTest: false, depthWrite: false });
  const downM = mk({ t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } }, `varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float first;
   vec3 g(vec2 o){vec3 c=texture2D(t,v+o*px).rgb;c=vec3(c.r>=0.&&c.r<1e5?c.r:0.,c.g>=0.&&c.g<1e5?c.g:0.,c.b>=0.&&c.b<1e5?c.b:0.);c=min(c,vec3(40.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.55,1.6,l);c/=1.+.06*l;}return c;}
   void main(){vec3 c=g(vec2(0.))*.25;c+=(g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.125;c+=(g(vec2(-2.,0.))+g(vec2(2.,0.))+g(vec2(0.,2.))+g(vec2(0.,-2.)))*.0625;gl_FragColor=vec4(c,1.);}`);
  const upM = mk({ a: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, `varying vec2 v;uniform sampler2D a,b;uniform vec2 px;uniform float k;
   void main(){vec3 c=vec3(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){float w=(x==0?2.:1.)*(y==0?2.:1.)/16.;c+=w*texture2D(b,v+vec2(float(x),float(y))*px).rgb;}
   gl_FragColor=vec4(texture2D(a,v).rgb+c*k,1.);}`);
  const rayT = new THREE.WebGLRenderTarget(4, 4, hf), rayM = mk({ t: { value: null }, s: { value: new THREE.Vector2(.5, .5) }, len: { value: .8 } }, `varying vec2 v;uniform sampler2D t;uniform vec2 s;uniform float len;void main(){vec2 d=(s-v)*len/40.;float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5);vec2 q=v+d*j;vec3 c=vec3(0.);float w=1.,z=0.;for(int i=0;i<40;i++){c+=min(texture2D(t,clamp(q,.002,.998)).rgb,vec3(3.))*w;z+=w;q+=d;w*=.965;}gl_FragColor=vec4(c/z,1.);}`), ray = { k: 0, s: rayM.uniforms.s.value };
  const finU = { ry: { value: null }, rk: { value: 0 }, t: { value: null }, b: { value: null }, ex: { value: 1 }, bl: { value: .5 }, flash: { value: 0 }, fade: { value: 0 }, sd: { value: 0 }, warm: { value: 0 }, asp: { value: 1 } };
  const finM = mk(finU, `varying vec2 v;uniform sampler2D t,b,ry;uniform float rk,ex,bl,flash,fade,sd,warm,asp;
   vec3 aces(vec3 x){mat3 m=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777);mat3 n=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
    x=m*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(n*x,0.,1.);}
   void main(){vec2 q=v-.5;float r=dot(q*vec2(min(asp,1.4),1.),q);vec2 o=q*r*.004;
    vec3 c=vec3(texture2D(t,v+o).r,texture2D(t,v).g,texture2D(t,v-o).b);
    c+=texture2D(b,v).rgb*bl;if(rk>.001)c+=texture2D(ry,v).rgb*rk;c*=ex;c*=1.-.75*r;
    c+=vec3(1.,.90,.74)*flash*flash*7.;c*=1.-fade;
    c=aces(c*1.35);c=mix(c*12.92,1.055*pow(max(c,vec3(.00001)),vec3(1./2.4))-.055,step(.0031308,c));
    float g=fract(sin(dot(gl_FragCoord.xy+sd,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*.016;gl_FragColor=vec4(c,1.);}`);
  let W = 4, H = 4; const api = {};
  function size(w, h, pr) {
    renderer.setPixelRatio(1); renderer.setSize(Math.round(w * pr), Math.round(h * pr), false);
    W = Math.round(w * pr); H = Math.round(h * pr); main.setSize(W, H);
    if (api.mirror) api.mirror.size(W, H); rayT.setSize(Math.max(2, W >> 2), Math.max(2, H >> 2));
    let a = W, b = H; for (let i = 0; i < N; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); down[i].setSize(a, b); upT[i].setSize(a, b); }
    camera.aspect = w / h; finU.asp.value = w / h;
  }
  const pass = (m, to) => { fsMesh.material = m; renderer.setRenderTarget(to); renderer.render(fsScene, fsCam); };
  function draw(out = null) {
    sky.position.copy(camera.position); if (api.mirror) api.mirror.draw(renderer, scene, camera);
    renderer.setRenderTarget(main); renderer.clear(); renderer.render(scene, camera);
    let src = main;
    for (let i = 0; i < N; i++) { downM.uniforms.t.value = src.texture; downM.uniforms.px.value.set(1 / src.width, 1 / src.height); downM.uniforms.first.value = i ? 0 : 1; pass(downM, down[i]); src = down[i]; }
    let low = down[N - 1];
    for (let i = N - 2; i >= 0; i--) { upM.uniforms.a.value = down[i].texture; upM.uniforms.b.value = low.texture; upM.uniforms.px.value.set(1 / low.width, 1 / low.height); upM.uniforms.k.value = .95; pass(upM, upT[i]); low = upT[i]; }
    finU.rk.value = ray.k; if (ray.k > .001) { rayM.uniforms.t.value = down[0].texture; pass(rayM, rayT); finU.ry.value = rayT.texture; }
    finU.t.value = main.texture; finU.b.value = low.texture; pass(finM, out);
  }
  Object.assign(api, { renderer, scene, camera, hemi, key, rim, spark, lamp, skyU, sky, finU, size, draw, main, ray, pass, mk }); return api;
}

// ---------- the swarm: one cloud of light that becomes everything ----------
export function makeSwarm(points, shapes, side) {
  const n = side * side, tex = {};
  for (const k in points) {
    const src = points[k], d = new Float32Array(n * 4), m = src.length / 4;
    for (let i = 0; i < n; i++) { const j = (i % m) * 4, r = i >= m ? 1 : 0; d[i * 4] = src[j] ; d[i * 4 + 1] = src[j + 1]; d[i * 4 + 2] = src[j + 2]; d[i * 4 + 3] = src[j + 3]; if (r) d[i * 4] += (Math.random() - .5) * .01; }
    const t = new THREE.DataTexture(d, side, side, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; tex[k] = t;
  }
  const g = new THREE.BufferGeometry(), id = new Float32Array(n * 3), R = rng(5);
  for (let i = 0; i < n; i++) { id[i * 3] = ((i % side) + .5) / side; id[i * 3 + 1] = (Math.floor(i / side) + .5) / side; id[i * 3 + 2] = R(); }
  g.setAttribute('position', new THREE.BufferAttribute(id, 3));
  const u = { A: { value: null }, B: { value: null }, mA: { value: new THREE.Matrix4() }, mB: { value: new THREE.Matrix4() }, m: { value: 0 }, T: { value: 0 }, curl: { value: 2 },
    a0: { value: C(0) }, a1: { value: C(0) }, b0: { value: C(0) }, b1: { value: C(0) }, sA: { value: 1 }, sB: { value: 1 }, alA: { value: 0 }, alB: { value: 0 }, rA: { value: 9 }, rB: { value: 9 }, jA: { value: 0 }, jB: { value: 0 }, px: { value: 600 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform sampler2D A,B;uniform mat4 mA,mB;uniform float m,T,curl,sA,sB,alA,alB,rA,rB,jA,jB,px;uniform vec3 a0,a1,b0,b1;varying vec3 vC;
    vec3 fl(vec3 p){return vec3(sin(p.y*1.7+p.z*.9+T*.7)+sin(p.z*3.1-T*.4)*.5,sin(p.z*1.5+p.x*1.1+T*.6)+sin(p.x*2.7+T*.5)*.5,sin(p.x*1.9+p.y*1.3+T*.8)+sin(p.y*2.9-T*.6)*.5);}
    void main(){float r=position.z,r2=fract(r*57.3),r3=fract(r*913.7);vec4 a=texture2D(A,position.xy),b=texture2D(B,position.xy);
     float d=r*.45;float k=smoothstep(d,d+.55,m);
     vec3 pa=(mA*vec4(a.xyz,1.)).xyz,pb=(mB*vec4(b.xyz,1.)).xyz;
     vec3 fr=vec3(r,r2,r3)*9.;
     pa+=fl(pa*.35+fr)*jA;pb+=fl(pb*.35+fr)*jB;
     vec3 p=mix(pa,pb,k);float arc=sin(3.14159*k);p+=fl(p*.16+fr*.12)*arc*curl;
     float fa=fract(a.w),fb=fract(b.w);
     float va=smoothstep(0.,.06,rA-floor(a.w)*.01),vb=smoothstep(0.,.06,rB-floor(b.w)*.01);
     vec3 ca=mix(a0,a1,fa)*alA*va,cb=mix(b0,b1,fb)*alB*vb;
     float tw=.65+.35*sin(T*(1.5+3.*r2)+r3*40.);
     vC=mix(ca,cb,k)*tw*(1.+arc*.8);
     vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
     float s=mix(sA,sB,k)*(.55+1.3*r3*r3)*px/max(-mv.z,.2);vC*=min(s*s/2.2,1.);gl_PointSize=clamp(s,1.45,26.);
     if(dot(vC,vC)<1e-7)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: 'varying vec3 vC;void main(){vec2 q=gl_PointCoord-.5;float d=dot(q,q)*4.;if(d>1.)discard;float k=1.-d;gl_FragColor=vec4(vC*k*k*1.6,1.);}' });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 20;
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = V(), _p = V();
  function put(slot, name, t) {
    const s = shapes[name]; if (!s) throw new Error('shape ' + name);
    u[slot].value = tex[s.of || name]; const x = s.at ? s.at(t) : {};
    _p.copy(x.p || s.p || V()); _e.set(...(x.r || s.r || [0, 0, 0])); _q.setFromEuler(_e); const sc = x.s ?? s.s ?? 1; _s.set(sc, sc, sc);
    u['m' + slot].value.compose(_p, _q, _s);
    const l = slot.toLowerCase(); u[l + '0'].value.set(s.c[0]); u[l + '1'].value.set(s.c[1]);
    u['s' + slot].value = x.size ?? s.size ?? .05; u['al' + slot].value = x.a ?? s.a ?? 1; u['r' + slot].value = x.rev ?? 99; u['j' + slot].value = x.j ?? s.j ?? .02;
  }
  function set(keys, t) {
    let i = 0; while (i < keys.length - 1 && t >= keys[i + 1][0]) i++;
    const b = keys[i], a = keys[Math.max(0, i - 1)];
    put('A', a[2], t); put('B', b[2], t); u.m.value = i === 0 ? 1 : lin(b[0], b[0] + b[1], t); u.curl.value = b[3] ?? 2;
    pts.visible = u.m.value >= 1 ? u.alB.value > .001 : true;
  }
  return { pts, u, set };
}

// ---------- light hanging under the path, like northern lights under a graph ----------
export function makeCurtain(curve) {
  const n = 900, p = [], uv = [], ix = [], q = V(); for (let i = 0; i <= n; i++) { curve.getPointAt(i / n, q); const s = q.x * 1.1 + q.y * .55; for (let j = 0; j <= 6; j++) { const v = j / 6; p.push(q.x, q.y - v * Math.max(0, q.y - 1) * .96, q.z + Math.sin(s * .13 + v * 1.7) * v * 6.); uv.push(i / n, v); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const a = i * 7 + j; ix.push(a, a + 7, a + 1, a + 1, a + 7, a + 8); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const u = { T: { value: 0 }, head: { value: 0 }, k: { value: 0 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;uniform float T,head,k;${NOISE}
void main(){float x=v.x*150.;float w=fbm(vec3(x*.30,T*.10,1.));float a=vn(vec3(x*2.6+w*3.,T*.35,3.)),b=vn(vec3(x*9.+w*5.,T*.6,7.));float r=.18+.95*pow(a,2.2)+.5*a*b;
float len=.35+.65*w;float f=exp(-v.y*(3.4/len))*(1.-v.y)+.55*exp(-v.y*34.);float hd=smoothstep(head,head-.035,v.x)*step(v.x,head);float hot=exp(-max(0.,head-v.x)*26.);
vec3 c=mix(vec3(1.,.46,.14),vec3(.16,.62,1.),smoothstep(.12,.42,v.x));c=mix(c,vec3(.52,.44,1.),smoothstep(.0,.6,v.y)*.8);c=mix(c,vec3(1.1,.66,.30),smoothstep(.72,.98,v.x)*(1.-v.y));
gl_FragColor=vec4(c*r*f*hd*k*(1.+1.6*hot)*smoothstep(0.,.03,v.x),1.);}` })); m.frustumCulled = false; m.renderOrder = 4; m.visible = false; return { mesh: m, u };
}
// ---------- the glowing path ----------
export function makePath(points) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal'); curve.arcLengthDivisions = 2000;
  const g = new THREE.TubeGeometry(curve, 1500, 1, 6, false);
  const pos = g.attributes.position, nor = g.attributes.normal; // keep the centre line, push out in the shader
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) - nor.getX(i), pos.getY(i) - nor.getY(i), pos.getZ(i) - nor.getZ(i));
  const u = { head: { value: 0 }, T: { value: 0 }, w: { value: .03 }, a: { value: 1 }, tail: { value: 0 }, minw: { value: .0013 }, mv: { value: 0 } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'uniform float w,minw;varying float u;varying float f;varying float q;void main(){u=uv.x;vec4 c=modelViewMatrix*vec4(position,1.);q=smoothstep(12.,44.,-c.z);float r=max(w,-c.z*minw);vec3 n=normalize(normalMatrix*normal);f=abs(n.z);c.xyz+=n*r;gl_Position=projectionMatrix*c;}',
    fragmentShader: `uniform float head,T,a,tail,mv;varying float u,f,q;void main(){if(u>head)discard;float d=head-u;
      vec3 c=mix(vec3(1.,.42,.12),vec3(.45,.8,1.),smoothstep(.12,.5,u));c=mix(c,vec3(1.,.86,.55),smoothstep(.75,1.,u));
      float p=pow(.5+.5*sin(u*620.-T*5.),14.);float k=.55+.8*p+2.6*exp(-d*140.)*max(mv,q);k*=mix(.10+.9*mv*exp(-d*60.),1.,q);
      gl_FragColor=vec4(c*k*a*(.35+.65*f),1.);}` }));
  mesh.frustumCulled = false; mesh.renderOrder = 10;
  return { curve, mesh, u };
}

export function glowSprite(size, hex, k = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { c: { value: C(hex) }, k: { value: k }, s: { value: size }, T: { value: 0 }, star: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'uniform float s;varying vec2 v;void main(){v=uv*2.-1.;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*s;gl_Position=projectionMatrix*c;}',
    fragmentShader: `varying vec2 v;uniform vec3 c;uniform float k,T,star;void main(){float r=length(v);if(r>1.)discard;float e=1.-r;float g=exp(-r*r*110.)*9.+exp(-r*r*18.)*1.0+pow(e,4.)*.32;
      float a=atan(v.y,v.x)+T*.13;float ray=pow(abs(cos(a*2.)),60.)*exp(-r*5.)*1.6+pow(abs(cos(a*3.+.6)),40.)*exp(-r*7.)*.6;g+=ray*star;gl_FragColor=vec4(mix(c,vec3(1.,.95,.85),exp(-r*r*60.))*g*k*smoothstep(1.,.7,r),1.);}` }));
  m.renderOrder = 30; m.frustumCulled = false; return m;
}
