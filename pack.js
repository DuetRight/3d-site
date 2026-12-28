// Pictures are pressed on the graphics card as they arrive. Plain, a dot takes four bytes there; pressed it takes one: BC7 for colour and BC5 for relief on computers, ASTC on phones and tablets. The card does it
// itself in about a millisecond a picture, so nothing has to be prepared or downloaded for it. The light of the lamps is laid together here as well, four lamps to a sheet.
// One picture is unpacked at a time and let go of at once: a phone that unpacks a hundred big pictures together closes the page.
import * as T from 'three';
const HEAD='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n',VS=HEAD+'void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}',
ENC='vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(1e-7)),vec3(.4166667))-.055,step(vec3(.0031308),c));}\n',
// sixteen dots at a time. The colours of such a block lie close to a line: its two ends are kept, and for every dot how far along it sits
BLOCK=HEAD+ENC+`uniform sampler2D s;uniform int lv;uniform ivec2 sz;uniform bool flip,srgb,clear;out uvec4 o;
vec4 p[16];void take(){ivec2 b=ivec2(gl_FragCoord.xy)*4;for(int i=0;i<16;i++){ivec2 q=min(b+ivec2(i&3,i>>2),sz-1);if(flip)q.y=sz.y-1-q.y;vec4 c=texelFetch(s,q,lv);if(srgb)c.rgb=enc(c.rgb);if(!clear)c.a=1.;p[i]=c*255.;}}
void ends(float N,out vec4 e0,out vec4 e1){vec4 m=vec4(0.);for(int i=0;i<16;i++)m+=p[i];m/=16.;mat4 C=mat4(0.);for(int i=0;i<16;i++){vec4 d=p[i]-m;C+=outerProduct(d,d);}
vec4 g=vec4(C[0][0],C[1][1],C[2][2],C[3][3]),a=g.x>=g.y&&g.x>=g.z&&g.x>=g.w?C[0]:g.y>=g.z&&g.y>=g.w?C[1]:g.z>=g.w?C[2]:C[3];e0=e1=m;
for(int k=0;k<4;k++){float l=max(max(abs(a.x),abs(a.y)),max(abs(a.z),abs(a.w)));if(l<1e-3)return;a=C*(a/l);}
float n=length(a);if(n<1e-4)return;a/=n;float lo=1e9,hi=-1e9;for(int i=0;i<16;i++){float t=dot(p[i]-m,a);lo=min(lo,t);hi=max(hi,t);}e0=clamp(m+a*lo,0.,255.);e1=clamp(m+a*hi,0.,255.);
for(int k=0;k<2;k++){vec4 d=e1-e0,X=vec4(0.),Y=X;float dd=dot(d,d),A=0.,B=0.,D=0.;if(dd<.01)return;for(int i=0;i<16;i++){float w=floor(clamp(dot(p[i]-e0,d)/dd,0.,1.)*N+.5)/N;A+=(1.-w)*(1.-w);B+=w*(1.-w);D+=w*w;X+=p[i]*(1.-w);Y+=p[i]*w;}
float q=A*D-B*B;if(q<.01)return;e0=clamp((D*X-B*Y)/q,0.,255.);e1=clamp((A*Y-B*X)/q,0.,255.);}}
`,
FORM={
bc7:`uvec4 end(vec4 e,out uint b){vec4 a=clamp(floor(e*.5+.5),0.,127.),c=clamp(floor((e-1.)*.5+.5),0.,127.),x=a*2.-e,y=c*2.+1.-e;if(!clear)x.a=y.a=0.;b=dot(y,y)<=dot(x,x)?1u:0u;return uvec4(b==1u?c:a);}
void main(){take();vec4 a,b;ends(15.,a,b);uint P,Q;uvec4 A=end(a,P),B=end(b,Q);vec4 f=vec4(A*2u+P),d=vec4(B*2u+Q)-f;float dd=dot(d,d);uint x[16];for(int i=0;i<16;i++)x[i]=dd<.5?0u:uint(clamp(floor(dot(p[i]-f,d)/dd*15.+.5),0.,15.));
if(x[0]>7u){uvec4 t=A;A=B;B=t;uint u=P;P=Q;Q=u;for(int i=0;i<16;i++)x[i]=15u-x[i];}
o=uvec4(64u|A.r<<7|B.r<<14|A.g<<21|B.g<<28,B.g>>4|A.b<<3|B.b<<10|A.a<<17|B.a<<24|P<<31,Q|x[0]<<1,x[8]);for(int i=1;i<8;i++){o.z|=x[i]<<(4*i);o.w|=x[i+8]<<(4*i);}}`,
bc5:`uvec2 one(int k){float h=-1.,l=256.;for(int i=0;i<16;i++){h=max(h,p[i][k]);l=min(l,p[i][k]);}uint H=uint(h+.5),L=uint(l+.5);uvec2 r=uvec2(H|L<<8,0u);if(H==L)return r;float g=float(H-L);
for(int i=0;i<16;i++){uint c=uint(clamp(floor((float(H)-p[i][k])/g*7.+.5),0.,7.));c=c==0u?0u:c==7u?1u:c+1u;int b=16+3*i;if(b<32)r.x|=c<<b;if(b>=32)r.y|=c<<(b-32);else if(b>29)r.y|=c>>(32-b);}return r;}
void main(){take();o=uvec4(one(0),one(1));}`,
astc:`void main(){take();vec4 a,b;ends(7.,a,b);uvec3 A=uvec3(a.rgb+.5),B=uvec3(b.rgb+.5);if(B.r+B.g+B.b<A.r+A.g+A.b){uvec3 t=A;A=B;B=t;}vec3 f=vec3(A),d=vec3(B)-f;float dd=dot(d,d);
o=uvec4(83u|8u<<13|A.r<<17|B.r<<25,B.r>>7|A.g<<1|B.g<<9|A.b<<17|B.b<<25,B.b>>7,0u);
for(int i=0;i<16;i++){uint x=dd<.5?0u:uint(clamp(floor(dot(p[i].rgb-f,d)/dd*7.+.5),0.,7.));for(int j=0;j<3;j++){int k=127-3*i-j;uint t=(x>>j&1u)<<(k&31);if(k>95)o.w|=t;else o.z|=t;}}}`,
astca:`void main(){take();vec4 a,b;ends(3.,a,b);uvec4 A=uvec4(a+.5),B=uvec4(b+.5);if(B.r+B.g+B.b<A.r+A.g+A.b){uvec4 t=A;A=B;B=t;}vec4 f=vec4(A),d=vec4(B)-f;float dd=dot(d,d);
o=uvec4(66u|12u<<13|A.r<<17|B.r<<25,B.r>>7|A.g<<1|B.g<<9|A.b<<17|B.b<<25,B.b>>7|A.a<<1|B.a<<9,0u);
for(int i=0;i<16;i++){uint x=dd<.5?0u:uint(clamp(floor(dot(p[i]-f,d)/dd*3.+.5),0.,3.));o.w|=((x&1u)<<1|x>>1)<<(30-2*i);}}`},
// the light of one lamp. The pictures hold it on a logarithmic scale (log 1; without it: the older curve, brought over here). The daylight (log 2) is smoothed over the last small steps, so dark walls show no blotches
TAPS=[[1,0],[-1,0],[0,1],[0,-1],[2,1],[-2,-1],[-1,2],[1,-2],[3,0],[-3,0],[0,3],[0,-3],[3,3],[-3,-3],[-3,3],[3,-3]],
LAMP=HEAD+`uniform sampler2D s;uniform vec2 to;uniform int kind;out vec4 o;void main(){vec2 v=gl_FragCoord.xy/to;v.y=1.-v.y;vec2 p=1./vec2(textureSize(s,0));float c=texture(s,v).r;
if(kind==2){float A=c*2.,W=2.,x,q;${TAPS.map(([x,y])=>`x=texture(s,v+p*vec2(${x}.,${y}.)).r;q=max(0.,1.-abs(x-c)*85.);A+=x*q;W+=q;`).join('')}c=A/W;}else if(kind==0){float l=c*(c*(c*.305306+.682171)+.012523);c=log(1.+243.6919*max(l,0.))/5.5;}
float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;o=vec4(c+n/255.*step(1e-4,c));}`,
COPY=HEAD+'uniform sampler2D s;uniform ivec2 sz;uniform int lv;uniform bool flip;out vec4 o;void main(){ivec2 q=ivec2(gl_FragCoord.xy);if(flip)q.y=sz.y-1-q.y;o=texelFetch(s,q,lv);}',
// computers press only pictures whose sides can be divided by four. One that cannot is drawn a dot or two larger or smaller first (sixteen dots go into every new one, so it stays as sharp)
FIT=HEAD+`uniform sampler2D s;uniform ivec2 sz,rp;uniform vec2 to;out vec4 o;vec4 W(float t){return vec4(t*(-.5+t*(1.-.5*t)),1.+t*t*(1.5*t-2.5),t*(.5+t*(2.-1.5*t)),t*t*(.5*t-.5));}
void main(){vec2 x=gl_FragCoord.xy/to*vec2(sz)-.5,f=fract(x);ivec2 b=ivec2(floor(x));vec4 u=W(f.x),v=W(f.y),c=vec4(0.);for(int j=0;j<4;j++)for(int i=0;i<4;i++){ivec2 q=b+ivec2(i-1,j-1);q=ivec2(rp.x>0?(q.x+sz.x)%sz.x:clamp(q.x,0,sz.x-1),rp.y>0?(q.y+sz.y)%sz.y:clamp(q.y,0,sz.y-1));c+=texelFetch(s,q,0)*u[i]*v[j];}o=clamp(c,0.,1.);}`;
// whatever comes from the net is asked for four times within seven seconds: a phone loses its connection for a moment and goes on
export const again=async(f,n=4)=>{for(let i=1;;i++)try{return await f()}catch(e){if(i>=n)throw e;await new Promise(k=>setTimeout(k,500*i*i))}};
// What the first picture needs was asked for by the page itself, long before this file arrived (window.jrSoon, early.js): it is taken from there, once
export const fetched=async(u,what='blob')=>{const e=window.jrSoon?.take(u);if(e)try{const b=await e;return what==='blob'?b:what==='json'?JSON.parse(await b.text()):await b.arrayBuffer()}catch{}return again(async()=>{const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);return await r[what]()})};
// unpacked beside the page, not at the moment it goes to the graphics card
const plain={premultiplyAlpha:'none',colorSpaceConversion:'none'},open=async b=>{if(typeof createImageBitmap==='function')try{return await createImageBitmap(b,plain)}catch{}const i=new Image(),u=URL.createObjectURL(b);try{i.src=u;await i.decode();return i}finally{setTimeout(()=>URL.revokeObjectURL(u),1e3)}};
export const image=async u=>open(await fetched(u));
export const unzip=async b=>{const two=new Uint8Array(await(b instanceof Blob?b.slice(0,2):new Blob([b.slice(0,2)])).arrayBuffer());return two[0]===31&&two[1]===139?new Response((b instanceof Blob?b:new Blob([b])).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b instanceof Blob?b.arrayBuffer():b};
// unpacks what packhouse.mjs has packed. Where a page may not run WebAssembly, the same in plain JavaScript
let dec=null;export const decoder=()=>dec??=import('./lib/meshopt_decoder.js').then(async m=>{await m.MeshoptDecoder.ready;if(!m.MeshoptDecoder.supported)throw 0;return m.MeshoptDecoder}).catch(async()=>{const m=await import('./lib/meshopt_decoder_reference.js');await m.MeshoptDecoder.ready;return m.MeshoptDecoder});
export function makePress(renderer,most=3){
  const gl=renderer.getContext(),E=n=>gl.getExtension(n),bp=E('EXT_texture_compression_bptc'),rg=E('EXT_texture_compression_rgtc'),as=E('WEBGL_compressed_texture_astc'),an=E('EXT_texture_filter_anisotropic'),progs={},vao=gl.createVertexArray(),fb=gl.createFramebuffer();let room=null,rw=0,rh=0,pbo=null;
  const begun={},begin=(k,f)=>begun[k]??=(()=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,f]]){const q=gl.createShader(t);gl.shaderSource(q,s);gl.compileShader(q);gl.attachShader(p,q);gl.deleteShader(q)}gl.linkProgram(p);return p})();
  // all of them are on their way at once, before the hundred programs of the house stand in line
  for(const k of[bp&&'bc7',bp&&rg&&'bc5',!bp&&as&&'astc',!bp&&as&&'astca'])if(k)begin(k,BLOCK+FORM[k]);begin('copy',COPY);if(bp)begin('fit',FIT);begin('lamp',LAMP);
  const prog=(k,f)=>progs[k]??=(()=>{const p=begin(k,f);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error('press '+k+' '+gl.getProgramInfoLog(p));const u={};return{p,u:n=>u[n]??=gl.getUniformLocation(p,n)}})();
  const start=()=>{for(const c of[gl.BLEND,gl.DEPTH_TEST,gl.CULL_FACE,gl.SCISSOR_TEST,gl.STENCIL_TEST])gl.disable(c);gl.colorMask(true,true,true,true);gl.activeTexture(gl.TEXTURE0);gl.bindVertexArray(vao);gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)},
  end=()=>{gl.bindVertexArray(null);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null);gl.bindTexture(gl.TEXTURE_2D,null);renderer.resetState()};
  const target=t=>{gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0)},levels=(w,h)=>Math.floor(Math.log2(Math.max(w,h)))+1,at=(v,l)=>Math.max(1,v>>l);
  const look=(t,mip)=>{const W={[T.RepeatWrapping]:gl.REPEAT,[T.ClampToEdgeWrapping]:gl.CLAMP_TO_EDGE,[T.MirroredRepeatWrapping]:gl.MIRRORED_REPEAT},P=(k,v)=>gl.texParameteri(gl.TEXTURE_2D,k,v);P(gl.TEXTURE_WRAP_S,W[t.wrapS]);P(gl.TEXTURE_WRAP_T,W[t.wrapT]);P(gl.TEXTURE_MAG_FILTER,gl.LINEAR);P(gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);if(an&&mip&&t.anisotropy>1)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(t.anisotropy,renderer.capabilities.getMaxAnisotropy()))};
  // three.js binds what is written down for a texture and asks nothing further
  const give=(t,x,w,h)=>{const p=renderer.properties.get(t),old=p.__webglTexture;p.__webglTexture=x;p.__version=t.version;t.image={width:w,height:h};if(old&&p.jr){gl.deleteTexture(old);return}p.jr=1;t.addEventListener('dispose',()=>{gl.deleteTexture(p.__webglTexture);renderer.properties.remove(t)})};      // a picture may take the place of the plain color that stood in for it
  // src: an unpacked picture. srgb: it holds colours. xy: it holds a relief, of which two numbers are enough. skip: how many times to halve it. raw: leave it as it is
  function press(t,src,{srgb=false,xy=false,flip=true,skip=0,raw=false,clear=false,mip=true}={}){
    start();let w=src.width,h=src.height,n=levels(w,h),a=gl.createTexture();const full=srgb?gl.SRGB8_ALPHA8:gl.RGBA8;gl.bindTexture(gl.TEXTURE_2D,a);const L0=Math.min(skip,n-1),kind=raw?'':fits(at(w,L0),at(h,L0),xy,clear),R=4<<L0,w4=kind&&bp?Math.max(R,Math.round(w/R)*R):w,h4=kind&&bp?Math.max(R,Math.round(h/R)*R):h,W=at(w4,L0),H=at(h4,L0),N=mip?levels(W,H):1;
    gl.texStorage2D(gl.TEXTURE_2D,mip||L0?n:1,full,w,h);src.data?gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,src.data):gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,src);
    if(w4!==w||h4!==h){const c=gl.createTexture(),q=prog('fit',FIT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.bindTexture(gl.TEXTURE_2D,c);n=levels(w4,h4);gl.texStorage2D(gl.TEXTURE_2D,mip||L0?n:1,full,w4,h4);target(c);gl.bindTexture(gl.TEXTURE_2D,a);gl.useProgram(q.p);gl.uniform1i(q.u('s'),0);gl.uniform2i(q.u('sz'),w,h);gl.uniform2i(q.u('rp'),t.wrapS===T.RepeatWrapping?1:0,t.wrapT===T.RepeatWrapping?1:0);gl.uniform2f(q.u('to'),w4,h4);gl.viewport(0,0,w4,h4);gl.drawArrays(gl.TRIANGLES,0,3);target(null);gl.deleteTexture(a);a=c;w=w4;h=h4;gl.bindTexture(gl.TEXTURE_2D,a)}
    if(mip||L0){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST_MIPMAP_NEAREST)}else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    const b=gl.createTexture();
    if(kind){const f=kind==='bc7'?srgb?bp.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:bp.COMPRESSED_RGBA_BPTC_UNORM_EXT:kind==='bc5'?rg.COMPRESSED_RED_GREEN_RGTC2_EXT:srgb?as.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:as.COMPRESSED_RGBA_ASTC_4x4_KHR,q=prog(kind,BLOCK+FORM[kind]),cw=Math.ceil(W/4),ch=Math.ceil(H/4);
      if(rw<cw||rh<ch){if(room)gl.deleteTexture(room);room=gl.createTexture();rw=Math.max(rw,cw);rh=Math.max(rh,ch);gl.bindTexture(gl.TEXTURE_2D,room);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32UI,rw,rh)}
      const part=[];let sum=0;for(let l=0;l<N;l++){const x=Math.ceil(at(W,l)/4),y=Math.ceil(at(H,l)/4);part.push([x,y,sum]);sum+=x*y*16}
      pbo=gl.createBuffer();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo);gl.bufferData(gl.PIXEL_PACK_BUFFER,sum,gl.STREAM_COPY);target(room);gl.bindTexture(gl.TEXTURE_2D,a);gl.useProgram(q.p);gl.uniform1i(q.u('s'),0);gl.uniform1i(q.u('flip'),flip);gl.uniform1i(q.u('srgb'),srgb);gl.uniform1i(q.u('clear'),clear);
      part.forEach(([x,y,o],l)=>{gl.viewport(0,0,x,y);gl.uniform1i(q.u('lv'),l+L0);gl.uniform2i(q.u('sz'),at(w,l+L0),at(h,l+L0));gl.drawArrays(gl.TRIANGLES,0,3);gl.readPixels(0,0,x,y,gl.RGBA_INTEGER,gl.UNSIGNED_INT,o)});
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,pbo);gl.bindTexture(gl.TEXTURE_2D,b);gl.texStorage2D(gl.TEXTURE_2D,N,f,W,H);part.forEach(([x,y,o],l)=>gl.compressedTexSubImage2D(gl.TEXTURE_2D,l,0,0,at(W,l),at(H,l),f,x*y*16,o));gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null);gl.deleteBuffer(pbo)}
    else{const q=prog('copy',COPY);gl.bindTexture(gl.TEXTURE_2D,b);gl.texStorage2D(gl.TEXTURE_2D,N,xy?gl.RG8:full,W,H);target(b);gl.bindTexture(gl.TEXTURE_2D,a);gl.useProgram(q.p);gl.uniform1i(q.u('s'),0);gl.uniform1i(q.u('lv'),L0);gl.uniform2i(q.u('sz'),W,H);gl.uniform1i(q.u('flip'),flip);gl.viewport(0,0,W,H);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindTexture(gl.TEXTURE_2D,b);if(mip)gl.generateMipmap(gl.TEXTURE_2D)}
    gl.bindTexture(gl.TEXTURE_2D,b);look(t,mip);target(null);gl.deleteTexture(a);give(t,b,W,H);end();return kind}
  // a sheet for the light of four lamps, and one lamp laid into it. kind: how its picture holds the light (0, 1, 2, see LAMP)
  // (all four channels of the grey picture go over: picking out one would cost the page 0.2 seconds for each)
  function sheet(t,S){start();const b=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,b);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,S,S);look(t,false);target(b);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);give(t,b,S,S);end();
    return(src,k,kind)=>{start();const a=gl.createTexture(),q=prog('lamp',LAMP);gl.bindTexture(gl.TEXTURE_2D,a);if(src){gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,src.width,src.height);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,src)}else{gl.texStorage2D(gl.TEXTURE_2D,1,gl.R8,4,4);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,4,4,gl.RED,gl.UNSIGNED_BYTE,new Uint8Array(16).fill(150))}
      for(const[n,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,n,v);target(b);gl.viewport(0,0,S,S);gl.colorMask(k===0,k===1,k===2,k===3);gl.useProgram(q.p);gl.uniform1i(q.u('s'),0);gl.uniform2f(q.u('to'),S,S);gl.uniform1i(q.u('kind'),kind);gl.drawArrays(gl.TRIANGLES,0,3);gl.colorMask(true,true,true,true);target(null);gl.deleteTexture(a);end()}}
  // on a phone three pictures are unpacked at the same time, never more. A computer takes more at once
  let busy=0;const line=[],turn=()=>new Promise(k=>{if(busy<most){busy++;k()}else line.push(k)}),gone=()=>{const k=line.shift();if(k)k();else busy--};
  const fits=(w,h,xy,clear)=>!api.ok||Math.max(w,h)<256?'':bp?xy?rg?'bc5':'':'bc7':as&&!xy?clear?'astca':'astc':'';
  // While somebody already looks at the page, one picture goes to the graphics card with every frame, so that nothing stands still. hurry: somebody waits for them
  let tail=Promise.resolve();const slot=()=>api.hurry?null:tail=tail.then(()=>new Promise(k=>{let d=0;const go=()=>{if(!d){d=1;k()}};requestAnimationFrame(go);setTimeout(go,60)}));
  const api={ok:true,hurry:false,slot,get kind(){return!api.ok?'':bp?'bc7':as?'astc':''},press,sheet,
    async load(u,f,soft){const b=await fetched(u);await turn();try{const i=await open(b);if(soft)await slot();f(i);i.close?.()}finally{gone()}},
    // what a file brought along (a .glb): the same, from the picture it holds
    adopt(t,{max=1e9,...o}={}){const i=t?.image;if(!i?.width||i.data||renderer.properties.get(t).__webglTexture)return;const plain=!(fits(i.width,i.height,o.xy,o.clear)||api.ok&&o.xy&&Math.max(i.width,i.height)>=256);if(plain&&!(t.flipY&&typeof ImageBitmap==='function'&&i instanceof ImageBitmap))return;press(t,i,{raw:plain,srgb:t.colorSpace===T.SRGBColorSpace,flip:t.flipY,skip:Math.max(i.width,i.height)>max?1:0,...o});i.close?.()},
    done(){if(room)gl.deleteTexture(room);room=null;rw=rh=0},
    dispose(){api.done();gl.deleteFramebuffer(fb);gl.deleteVertexArray(vao);for(const k in begun)gl.deleteProgram(begun[k])}};
  // a small trial first: a card that does not do it right gets plain pictures
  if(bp||as)try{const c=new Uint8Array(262144),t=new T.Texture(),g=new Uint8Array(4);for(let i=0;i<65536;i++)c.set([i&255,i>>8,128,255],i*4);while(gl.getError());press(t,{width:256,height:256,data:c},{flip:false});start();
    const q=prog('copy',COPY),r=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,r);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,1,1);target(r);gl.viewport(0,0,1,1);gl.bindTexture(gl.TEXTURE_2D,renderer.properties.get(t).__webglTexture);gl.useProgram(q.p);gl.uniform1i(q.u('s'),0);gl.uniform1i(q.u('lv'),0);gl.uniform1i(q.u('flip'),1);gl.uniform2i(q.u('sz'),1,101);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,g);target(null);gl.deleteTexture(r);end();t.dispose();api.test=[...g];api.ok=!gl.getError()&&g[0]<6&&Math.abs(g[1]-100)<6&&Math.abs(g[2]-128)<6}catch(e){console.warn('pictures stay plain: '+e.message);api.ok=false}
  return api}
