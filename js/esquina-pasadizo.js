import * as T from 'three';
import {paredConPuerta} from './geometria.js';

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

export function crearEsquinaPasadizo(g,{caja,letrero}){
  const largo=4.55,alto=4.12,z=-28.725,anchoPuerta=1.35;
  const hormigon=acabadoEnvejecido('#93908a',.20),acero=acabadoEnvejecido('#72787a',.12,true);
  const extremo=paredConPuerta(g,{x:8.6,z,largo,baseY:0,alto,rotacion:Math.PI/2,
    puertaCentro:-.85,anchoPuerta,altoPuerta:2.35,colorMuro:'#93908a',colorMarco:'#777b79',colorPuerta:'#555b5d',
    interactiva:true,manijaPalanca:true});
  extremo.name='Esquina de concreto gris cálido junto al pasadizo';
  const matMuro=extremo.children.find(o=>o.isMesh).material;
  for(const m of extremo.children.filter(o=>o.isMesh&&o.material===matMuro)){
    m.name='Paño de concreto gris cálido';m.material=hormigon;
    const geo=m.geometry.clone(),p=geo.attributes.position,uv=geo.attributes.uv;
    for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+m.position.x+largo/2)/largo,(p.getY(i)+m.position.y)/alto);
    m.geometry=geo;
  }
  const puerta=extremo.children.find(o=>o.userData.puertaInteractiva);
  puerta.name='Puerta gris de servicio al patio';
  puerta.children.find(o=>o.isMesh).material=acero;
  letrero(puerta,'PROHIBIDO\nFUMAR',.42,1.97,.061,.21,.28,0,'#aa484b');
  letrero(puerta,'ACCESO\nRESTRINGIDO',.73,1.97,.061,.22,.28,0,'#345d80');
  caja(puerta,'Placa pequeña de identificación',1.03,2.15,.061,.13,.062,.014,'#c5c6bd');
  caja(g,'Junta horizontal del concreto',8.754,2.54,z,.006,.009,largo,'#686863').userData.sinColision=true;
  caja(g,'Junta vertical del concreto',8.754,2.06,-29.23,.006,4.10,.009,'#73726c').userData.sinColision=true;
  caja(g,'Remate del umbral de servicio',8.73,.018,-27.875,.33,.036,1.41,'#6f716c').userData.sinColision=true;

  // La celosía gira 90° al final del muro y cierra el extremo del jardín.
  const a=8.68,b=19.53,base=.40,tope=3.86;
  const forma=new T.Shape();forma.moveTo(a,base);forma.lineTo(b,base);forma.lineTo(b,tope);forma.lineTo(a,tope);forma.closePath();
  const concretoClaro=acabadoEnvejecido('#b7b2a6',.14);
  for(let x=a+.30,i=0;x<b-.2;x+=.53,i++){
    const bajo=.77+(i%3)*.21,altura=[2.43,1.96,2.18][i%3];
    const hueco=new T.Path();hueco.moveTo(x,bajo);hueco.lineTo(x,bajo+altura);hueco.lineTo(x+.12,bajo+altura);hueco.lineTo(x+.12,bajo);hueco.closePath();forma.holes.push(hueco);
    caja(g,'Fondo en sombra de ranura de esquina',x+.06,bajo+altura/2,-31.105,.119,altura,.018,'#77796f');
  }
  const geo=new T.ExtrudeGeometry(forma,{depth:.23,bevelEnabled:false}),pos=geo.attributes.position,uv=geo.attributes.uv;
  for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)-a)/(b-a),pos.getY(i)/tope);
  const celosia=new T.Mesh(geo,concretoClaro);celosia.name='Celosía gris beige en esquina del pasadizo';celosia.position.z=-31.15;
  celosia.castShadow=celosia.receiveShadow=true;g.add(celosia);
  caja(g,'Base de concreto de celosía',(a+b)/2,.20,-31.02,b-a,.4,.26,'#a5a194');
  // El aviso amarillo pequeño está al pie del muro, como en la fotografía.
  letrero(g,'PRECAUCIÓN',11.64,.29,-30.879,.29,.17,0,'#c4a13d','#454437');
  return extremo;
}
