// the web copy stores the close-up leaves and stems as differences, split byte by byte, so they shrink to a tenth; this puts them back
const segs=j=>{const S=[];for(const l of j.plants){S.push([2,4,l.nv],[2,4,l.nv],[1,4,l.nv],[1,4,l.nv],[1,4,l.nv],[4,1,l.ni])}if(j.n)S.push([2,16,j.n],[1,12,j.n]);return S};
export const unpackPlants=(buf,L)=>unpackNear(buf,{plants:L}),unpackLod=buf=>unpackNear(buf,null,[[4,1,buf.byteLength/4]]);
export function unpackNear(buf,j,S=segs(j)){const s=new Uint8Array(buf),out=new Uint8Array(s.length);let i=0,o=0;
 for(const [B,C,n] of S){const st=B*C;for(let c=0;c<C;c++){if(B==1){let v=0,q=o+c;for(let k=0;k<n;k++,q+=st){v=(v+s[i+k])&255;out[q]=v}i+=n}
  else if(B==2){let v=0,q=o+c*2;for(let k=0;k<n;k++,q+=st){v=(v+s[i+k]+(s[i+n+k]<<8))&65535;out[q]=v&255;out[q+1]=v>>8}i+=2*n}
  else{let v=0,q=o+c*4;for(let k=0;k<n;k++,q+=st){v=(v+(s[i+k]|s[i+n+k]<<8|s[i+2*n+k]<<16|s[i+3*n+k]<<24))|0;out[q]=v&255;out[q+1]=v>>8&255;out[q+2]=v>>16&255;out[q+3]=v>>>24}i+=4*n}}o+=st*n}
 return out.buffer}
