import * as T from 'three';
// a picture (target) that takes the light as it is, and what is drawn into it. The programs are those of the screen
export const rawPicture=t=>{t.isXRRenderTarget=true;t.texture.colorSpace=T.SRGBColorSpace;return t},raw=(r,f)=>{const e=r.toneMappingExposure;r.toneMappingExposure=-Math.abs(e);try{return f()}finally{r.toneMappingExposure=e}};
