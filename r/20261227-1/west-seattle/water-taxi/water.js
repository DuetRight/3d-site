// water.js: the bay. A mirror of what stands on it, waves in five sizes, the boat's wake and foam
import*as T from'three';import{U,V3,NOISE,SKY,HAZE}from'./base.js';
// a patch of wind-blown water made from a wave spectrum (short fetch, light wind): slopes, height, and how rough it is on average
function waveTile(N=512){const f=(re,im)=>{for(let i=0,j=0;i<N;i++){if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}let m=N>>1;while(m>=1&&j&m){j^=m;m>>=1}j|=m}for(let l=2;l<=N;l<<=1){const w=2*Math.PI/l,h=l>>1;for(let k=0;k<h;k++){const c=Math.cos(w*k),d=Math.sin(w*k);for(let i=k;i<N;i+=l){const j=i+h,x=re[j]*c-im[j]*d,y=re[j]*d+im[j]*c;re[j]=re[i]-x;im[j]=im[i]-y;re[i]+=x;im[i]+=y}}}};
 const fft2=(R,I)=>{for(let y=0;y<N;y++)f(R.subarray(y*N,y*N+N),I.subarray(y*N,y*N+N));const a=new Float32Array(N),b=new Float32Array(N);for(let x=0;x<N;x++){for(let y=0;y<N;y++){a[y]=R[y*N+x];b[y]=I[y*N+x]}f(a,b);for(let y=0;y<N;y++){R[y*N+x]=a[y];I[y*N+x]=b[y]}}};
 let q=77;const r=()=>{q=q*16807%2147483647;return q/2147483647},g=()=>Math.sqrt(-2*Math.log(r()))*Math.cos(6.28318*r());
 // two real fields in one transform: height and slopes, for a real result take the real part
 const H=new Float32Array(N*N),Hi=H.slice(),X=H.slice(),Xi=H.slice(),Y=H.slice(),Yi=H.slice(),kp=5;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const kx=x<N/2?x:x-N,ky=y<N/2?y:y-N,k=Math.hypot(kx,ky),i=y*N+x;if(k<2||k>N*.42)continue;const c=(kx*.92+ky*.39)/k,dir=.12+.88*Math.pow(Math.max(0,c),2.),a=Math.sqrt(Math.exp(-1.25*(kp/k)**2)/k**3.55*dir)*(k>70?Math.exp(-(((k-70)/130)**2)):1),u=g()*a,v=g()*a;H[i]=u;Hi[i]=v;X[i]=-v*kx;Xi[i]=u*kx;Y[i]=-v*ky;Yi[i]=u*ky}
 fft2(H,Hi);fft2(X,Xi);fft2(Y,Yi);let v=0,hh=0;for(let i=0;i<N*N;i++){v+=X[i]*X[i]+Y[i]*Y[i];hh+=H[i]*H[i]}v=1/Math.sqrt(v/N/N);hh=1/Math.sqrt(hh/N/N);
 const D=new Uint16Array(N*N*4),hf=T.DataUtils.toHalfFloat;for(let i=0;i<N*N;i++){const h=H[i]*hh,p=1+.32*h,x=X[i]*v*p,y=Y[i]*v*p;D[i*4]=hf(x);D[i*4+1]=hf(y);D[i*4+2]=hf(h);D[i*4+3]=hf(x*x+y*y)}
 const t=new T.DataTexture(D,N,N,T.RGBAFormat,T.HalfFloatType);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
// sea foam seen from above: bubbles gather along the edges of cells. Red: a lace of thin lines, green: small bubbles, blue: soft clots
function foamTile(N=512){let q=91;const r=()=>{q=q*16807%2147483647;return q/2147483647},cells=K=>{const p=new Float32Array(K*K*2);for(let i=0;i<p.length;i++)p[i]=.08+.84*r();return(x,y)=>{x*=K;y*=K;const a=Math.floor(x),b=Math.floor(y);let m=9,n=9;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const k=(((b+j)%K+K)%K*K+((a+i)%K+K)%K)*2,dx=a+i+p[k]-x,dy=b+j+p[k+1]-y,d=dx*dx+dy*dy;if(d<m){n=m;m=d}else if(d<n)n=d}return[Math.sqrt(m),Math.sqrt(n)]}},A=cells(7),B=cells(17),C=cells(41),D=cells(86),s=Math.sin,w=6.28318530718,d=new Uint8Array(N*N*4),e=x=>x<0?0:x>1?1:x;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N,v=y/N,wx=u+.017*s(w*(3*v+.3))+.010*s(w*(5*u+7*v)),wy=v+.017*s(w*(3*u+.8))+.010*s(w*(7*u-4*v)),a=A(wx,wy),b=B(wx,wy),c=C(wx,wy),f=D(u,v),i=(y*N+x)*4,L=(k,z)=>e(1-(k[1]-k[0])/z);d[i]=255*e(.55*L(a,.30)**1.6+.42*L(b,.42)**1.5+.22*L(c,.5));d[i+1]=255*e(.55*L(c,.55)+.6*L(f,.6)*.8);d[i+2]=255*e(1.05-a[0]*1.1-b[0]*.35)}
 const t=new T.DataTexture(d,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
export function makeWater({size=1024,quality=1}={}){
 const rt=new T.WebGLRenderTarget(size,size>>1,{type:T.HalfFloatType,samples:0,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),rc=new T.PerspectiveCamera(),TM=new T.Matrix4();
 const uni={...U,uMir:{value:rt.texture},uTM:{value:TM},uHz:{value:1},uBoat:{value:new T.Vector4(0,0,1,0)},uV:{value:0},uTide:{value:0},uClear:{value:0},uCP:{value:new V3()},uRough:{value:1},uSpin:{value:0},uTrail:{value:0},uKm:{value:0},uWav:{value:waveTile()},uFo:{value:foamTile()}};
 const g=new T.PlaneGeometry(1,1,1,1);g.rotateX(-Math.PI/2);
 const m=new T.ShaderMaterial({uniforms:uni,transparent:true,vertexShader:`varying vec3 vW;varying vec4 vR;uniform mat4 uTM;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=uTM*w;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec3 vW;varying vec4 vR;uniform sampler2D uMir,uWav,uFo;uniform vec4 uBoat;uniform float uV,uClear,uHz,uRough,uTide,uTrail,uKm;uniform vec3 uCP;${NOISE}${SKY}${HAZE}
void main(){vec3 V=cameraPosition-vW;float L=length(V);V/=L;vec2 p=vW.xz;float px=L*.0011/max(V.y,.03);
 vec2 s=vec2(0.);float t=uT,var=0.,hgt=0.;
 // three sizes of waves, each in two sheets that run through each other
 #define WV(S,A,SP,R,W) {vec2 r=vec2(cos(R),sin(R));mat2 m=mat2(r.x,r.y,-r.y,r.x);vec4 n=texture2D(uWav,(m*p-vec2(SP*t,0.))/S);vec2 g=n.xy*A;s+=g*m;var+=max(n.a-dot(n.xy,n.xy),0.)*A*A;hgt+=n.z*W;}
 WV(61.,.060,1.9,.30,.5) WV(47.3,.050,1.6,-.55,.4) WV(13.7,.070,1.05,.12,.3) WV(9.1,.052,.8,-.95,.2) WV(3.3,.062,.5,.45,.12) WV(2.3,.045,.36,-.35,.1)
 float gust=.62+.75*fbm(p*.0045+t*.005);gust*=mix(1.,.8+.4*vn(p*.03),.6);s*=gust*uRough;var*=gust*gust*uRough*uRough;
 // the boat: x forward from its middle, z to starboard
 vec2 d=p-uBoat.xy;vec2 h=uBoat.zw;float bx=dot(d,h),bz=dot(d,vec2(-h.y,h.x));float foam=0.,av=abs(uV),lace=0.,clot=0.,fine=0.,thick=0.,veil=0.;
 if(av>.02&&abs(bx)<900.){float sg=sign(uV);float x=bx*sg,back=14.-x;float fr=smoothstep(-3.,4.,back);if(back>-3.){float b=max(back,0.),e=exp(-b/(uTrail*150.+8.))*step(b,uTrail*900.);vec2 fp=vec2(bx*.72,bz)+.9*vec2(vn(vec2(bx,bz)*.23+t*.11),vn(vec2(bx,bz)*.21+9.-t*.09));float n1=fbm(fp*.42+t*.12),n2=vn(vec2(b*.55-t*1.1,bz*.8));
   vec3 f1=texture2D(uFo,fp/9.7+vec2(t*.006,0.)).rgb,f2=texture2D(uFo,fp.yx/4.1+vec2(.3,t*.011)).rgb,f3=texture2D(uFo,fp/1.55-vec2(0.,t*.02)).rgb;lace=f1.r*.42+f2.r*.34+f3.r*.13+f3.g*.11;clot=f1.b*.5+f2.b*.5;fine=f3.g*.6+f2.g*.4;float cov=0.;
   for(int i=0;i<2;i++){float c=(i==0?1.:-1.)*3.4;float wd=1.25+b*.035;float q=exp(-pow(abs((bz-c*(1.+b*.0035))/wd),2.4));float st=smoothstep(12.,27.,b);cov+=q*e*(st*1.12+.16*smoothstep(0.,14.,b))*(.62+.75*n1)*min(av*1.4,1.);}
   float arm=abs(bz)-5.-b*.30;float ew=exp(-b/(150.*av+16.));float cr=exp(-pow(arm/(1.5+b*.03),2.));cov+=cr*ew*1.02*(.40+n1)*av*(.55*smoothstep(-2.5,2.,back)+.45*smoothstep(4.,22.,b))*(1.-.35*smoothstep(.2,1.,ew)*n2);
   float hug=exp(-max(abs(bz)-4.75,0.)*1.6)*step(4.2,abs(bz))*smoothstep(-1.,2.,back)*step(b,31.);cov+=hug*av*(.40+.45*n1);
   cov=clamp(cov,0.,1.15);foam=smoothstep(1.-cov,1.42-cov,lace*.72+clot*.36+n1*.12)*smoothstep(.02,.18,cov);thick=smoothstep(.45,1.05,cov);foam=max(foam,thick*smoothstep(.25,.75,clot+n1*.4)*.96);
   veil=smoothstep(.04,.6,cov)*(1.-thick*.4);
   float wave=sin(arm*(1.9/(1.+b*.012)))*exp(-abs(arm)/(5.+b*.12))*ew*av;s+=vec2(-h.y,h.x)*sign(bz)*wave*.26*fr;s+=h*sin(b*.21)*exp(-pow(bz/(6.+b*.12),2.))*ew*av*.10*smoothstep(26.,60.,b);
   s*=1.-.45*exp(-pow(bz/(7.+b*.02),2.))*e*av*fr;}}
 else if(abs(bx)<17.&&abs(bz)<6.5){float ed=max(abs(bz)-4.9,abs(bx)-16.);float n1=fbm(p*1.3+t*.1);vec3 f=texture2D(uFo,p/3.1+t*.004).rgb;lace=f.r;fine=f.g;clot=f.b;foam=exp(-max(ed,0.)*5.)*smoothstep(.62,.95,lace*.6+n1*.6)*.55;}
 {vec2 g=vec2(bx+8.05,abs(bz)-5.75);float r=length(g);if(r<4.5){float k=exp(-r*1.0);s+=normalize(g.x*h+g.y*sign(bz)*vec2(-h.y,h.x)+1e-5)*sin(r*9.-t*11.)*k*.20;vec3 f=texture2D(uFo,p/1.7+vec2(0.,t*.05)).rgb;float w=exp(-r*r*2.6);foam=max(foam,smoothstep(1.-w,1.35-w,f.r*.7+f.g*.4)*.9);fine=max(fine,f.g);}}
 // slopes that turn away from the eye are hidden behind others: lean the wave toward the eye at low angles
 float rough=sqrt(var*.5+1e-5);vec2 vh=normalize(V.xz+1e-6);float gz=V.y/max(length(V.xz),1e-4);
 s-=vh*rough*rough/(gz+rough*1.2)*.75;
 vec3 N=normalize(vec3(-s.x,1.,-s.y));{float q=dot(N,V);if(q<.03)N=normalize(N+V*(.03-q)*1.4);}
 float nv=clamp(dot(N,V),0.,1.),far=smoothstep(150.,3000.,L);float F=.02+.98*pow(1.-nv,5.)/(1.+rough*9.);F=min(F,.72);
 vec3 R=reflect(-V,N);R.y=abs(R.y)+.015+rough*.5;R=normalize(R);vec3 sky=skyAt(R,clamp(3.2+rough*22.,0.,6.5));
 vec2 uv=vR.xy/vR.w;vec2 sd=vec2(-vh.y,vh.x);float lx=dot(N.xz,sd),lz=dot(N.xz,vh);uv+=vec2(lx*.30,lz*.95)*mix(1.,.45,far)*.62;
 float lod=clamp(log2(1.+rough*90.),0.,5.);vec4 mr=vec4(0.);for(int i=0;i<3;i++){float o=(float(i)-1.+h12(gl_FragCoord.xy)-.5)*(.006+rough*.13);mr+=textureLod(uMir,clamp(uv+vec2(o*.12,o+rough*.03),.003,.997),lod*.62);}mr/=3.;mr.rgb=min(mr.rgb,vec3(9.));
 vec3 ref=sky*(1.-mr.a)+mr.rgb;
 vec3 H=normalize(V+uSun);float r2=clamp(var*1.1+.0016,.0016,.09);float nh=max(dot(N,H),0.),D=r2/(3.14159*pow(nh*nh*(r2-1.)+1.,2.));vec3 sp=uSunC*min(D*F*.25/max(nv,.15),7.)*step(0.,uSun.y)*(1.-mr.a*.9);
 float up=clamp(uSun.y*1.4,0.,1.);vec3 E=(uZen*.7+uHor*.3)*3.14+uSunC*up;vec3 deep=vec3(.0024,.0050,.0052)*E;deep+=vec3(.0022,.0062,.0052)*uSunC*pow(max(dot(-V,uSun)*.5+.5,0.),3.)*clamp(.25+hgt*.45,0.,1.4)*.35;
 vec3 c=mix(deep,ref,F)+sp;foam=clamp(foam,0.,1.);// bubbles under the surface make the water milky and green; foam on top has its own little hills
 vec3 mk=vec3(.052,.098,.094)*E*.62;c=mix(c,mk*(1.-F)+ref*F*.8,veil*.55);
 if(foam>.003){float hf=lace*.55+fine*.35+clot*.4;vec2 gd=vec2(dFdx(hf),dFdy(hf));vec3 dx=dFdx(vW),dy=dFdy(vW);float dt=dx.x*dy.z-dx.z*dy.x;vec2 gw=abs(dt)>1e-9?vec2(gd.x*dy.z-gd.y*dx.z,gd.y*dx.x-gd.x*dy.x)/dt:vec2(0.);gw=clamp(gw*.10,-1.2,1.2)*exp(-px*7.);vec3 fn=normalize(vec3(-gw.x-s.x,1.,-gw.y-s.y));float sh=clamp(dot(fn,uSun),0.,1.);vec3 fc=((uZen*.7+uHor*.3)*3.14*.20+uSunC*sh*.22)*(.50+.50*smoothstep(.15,.7,hf));c=mix(c,fc,clamp(foam*(.55+.45*smoothstep(.1,.65,fine+thick*.5)),0.,.97));}
 float a=1.;if(uClear>0.){float q=length((p-uCP.xz)/vec2(24.));a=1.-uClear*.80*(1.-smoothstep(.75,1.,q));}
 gl_FragColor=vec4(haze(c,vW,cameraPosition),a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
 const me=new T.Mesh(g,m);me.scale.set(26000,1,26000);me.position.set(1500,0,0);me.frustumCulled=false;me.name='water';me.renderOrder=2;
 const pl=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4(),nor=new V3(0,1,0),tm=new V3(),lk=new V3();
 me.userData={uni,rt,mirror(R,scene,cam,hide){const y=me.position.y;rc.fov=cam.fov;rc.aspect=cam.aspect;rc.near=cam.near;rc.far=9000;rc.updateProjectionMatrix();
  tm.setFromMatrixPosition(cam.matrixWorld);tm.y=2*y-tm.y;lk.set(0,0,-1).transformDirection(cam.matrixWorld);lk.y*=-1;rc.position.copy(tm);rc.up.set(0,1,0);rc.up.set(0,1,0).transformDirection(cam.matrixWorld);rc.up.y*=-1;rc.up.negate();rc.lookAt(tm.clone().add(lk));rc.updateMatrixWorld();
  TM.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
  pl.setFromNormalAndCoplanarPoint(nor,new V3(0,y-.05,0)).applyMatrix4(rc.matrixWorldInverse);clip.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const P=rc.projectionMatrix,e=P.elements;q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);clip.multiplyScalar(2/clip.dot(q));e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;rc.projectionMatrixInverse.copy(P).invert();
  const vis=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);const tmo=R.toneMapping,sh=R.shadowMap.autoUpdate;R.toneMapping=T.NoToneMapping;R.shadowMap.autoUpdate=false;R.setRenderTarget(rt);R.setClearColor(0,0);R.clear();R.render(scene,rc);R.setRenderTarget(null);R.toneMapping=tmo;R.shadowMap.autoUpdate=sh;hide.forEach((o,i)=>o.visible=vis[i])}};
 return me}
