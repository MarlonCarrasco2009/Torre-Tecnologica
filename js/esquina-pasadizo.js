import * as T from 'three';


// Esquina del pasadizo: referencia enviada el 26/11, fotograma inicial del video.
// Acabados propios del paño; no cambia los materiales del resto del campus.
export function acabadoEnvejecido(base,oscurecerBase=.22,metal=false){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d'),datos=ctx.createImageData(512,512);
  const rgb=new T.Color(base).convertLinearToSRGB().toArray().map(v=>v*255);
  const hash=(x,y)=>{const v=Math.sin(x*127.1+y*311.7+26.11)*43758.5453;return v-Math.floor(v);};
  const ruido=(x,y)=>{
    const a=Math.floor(x),b=Math.floor(y),dx=x-a,dy=y-b;
    const u=dx*dx*(3-2*dx),v=dy*dy*(3-2*dy);
    return T.MathUtils.lerp(T.MathUtils.lerp(hash(a,b),hash(a+1,b),u),T.MathUtils.lerp(hash(a,b+1),hash(a+1,b+1),u),v);
  };
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const i=(y*512+x)*4,altura=1-y/511;
    const n=ruido(x/39,y/52),chorreo=ruido(x/5,y/150);
    const tono=.97+(n-.5)*.075+(chorreo-.5)*.023+(hash(x,y)-.5)*.027-oscurecerBase*Math.pow(1-altura,3);
    for(let k=0;k<3;k++)datos.data[i+k]=rgb[k]*tono;
    datos.data[i+3]=255;
  }
  ctx.putImageData(datos,0,0);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const bump=map.clone();bump.colorSpace=T.NoColorSpace;bump.needsUpdate=true;
  return new T.MeshStandardMaterial({map,bumpMap:bump,bumpScale:metal?.003:.009,roughness:metal?.67:.94,metalness:metal?.08:0});
}

export function crearEsquinaPasadizo(padre,{caja}){
  // Referencia local del antiguo frente. La compactación del campus también
  // transforma este volumen antes de colocar el acceso azul en su lugar.
  return caja(padre,'Referencia del frente de Comunicaciones',8.6,2.06,-28.725,.34,4.12,4.55,'#40444c');
}