import * as T from 'three';
import {paredConPuerta} from '../geometria.js';

// Eje de la división transversal a la altura del borde del jardín de cafetería.
export const ejeCocina=-3.734;
export const limiteCocina=4.45;
export const C1={espesor:.16,altura:3.88,altoPuerta:2.45,anchoPuerta:1.35};
const cubo=new T.BoxGeometry(1,1,1),acabados=new Map();
export function caja(g,n,x,y,z,w,h,d,color='#e2dfd5'){
  if(!acabados.has(color))acabados.set(color,new T.MeshStandardMaterial({color,roughness:.86}));
  const m=new T.Mesh(cubo,acabados.get(color));m.name=n;m.position.set(x,y,z);m.scale.set(w,h,d);
  m.castShadow=m.receiveShadow=true;g.add(m);return m;
}
export function grupo(padre,n){const g=new T.Group();g.name=n;padre.add(g);return g;}
export function rotuloPlanta(padre,texto,x,z,w,d){
  const c=document.createElement('canvas');c.width=768;c.height=128;
  const ctx=c.getContext('2d');ctx.font='600 55px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.strokeStyle='#f7f5e9';ctx.lineWidth=9;ctx.strokeText(texto,384,64,740);
  ctx.fillStyle='#293e45';ctx.fillText(texto,384,64,740);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(w,Math.min(d,.7)),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  m.name='Etiqueta de planta · '+texto;m.position.set(x,.075,z);m.rotation.set(-Math.PI/2,0,Math.PI);
  m.userData.sinColision=true;m.userData.conservarUV=true;padre.add(m);return m;
}
export function rotulo(padre,texto,x,y,z,giro=0,w=1.1,h=.32){
  const c=document.createElement('canvas');c.width=512;c.height=160;
  const ctx=c.getContext('2d');ctx.fillStyle='#234773';ctx.fillRect(0,0,512,160);
  ctx.strokeStyle='#ece9df';ctx.lineWidth=8;ctx.strokeRect(4,4,504,152);
  ctx.fillStyle='#f7f6ee';ctx.textAlign='center';ctx.textBaseline='middle';
  const lineas=texto.split('\n');ctx.font=`600 ${lineas.length>1?38:46}px Arial`;
  lineas.forEach((l,i)=>ctx.fillText(l,256,(i+.5)*160/lineas.length,470));
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.8}));
  m.name='Rótulo · '+texto.replaceAll('\n',' ');m.position.set(x,y,z);m.rotation.y=giro;
  m.userData.sinColision=true;m.userData.conservarUV=true;padre.add(m);return m;
}
export function ambiente(padre,id,nombre,x0,x1,z0,z1,acabado='#c4c5bd'){
  const g=grupo(padre,nombre);g.userData.ambienteC1={id,nombre,x0,x1,z0,z1};
  g.userData.info={nombre,torre:'C',descripcion:'Piso 1 · distribución contrastada con el plano y los videos.'};
  const piso=caja(g,'Pavimento · '+nombre,(x0+x1)/2,.018,(z0+z1)/2,x1-x0,.036,z1-z0,acabado);
  piso.userData.info=g.userData.info;return g;
}
// Cada eje se declara una sola vez. Las jambas son parte del vano y las
// divisiones perpendiculares terminan contra su cara, sin dos muros coplanares.
export function muro(g,id,eje,cota,a,b,puertas=[]){
  const orden=[...puertas].sort((p,q)=>p.centro-q.centro);
  const extremos=[a,...orden.slice(1).map((p,i)=>(p.centro+orden[i].centro)/2),b];
  if(!orden.length){
    const m=caja(g,id,eje==='x'?(a+b)/2:cota,C1.altura/2,eje==='x'?cota:(a+b)/2,
      eje==='x'?b-a:C1.espesor,C1.altura,eje==='x'?C1.espesor:b-a);
    m.userData.tabiqueC1=true;return [];
  }
  return orden.map((p,i)=>{
    const medio=(extremos[i]+extremos[i+1])/2;
    const pared=paredConPuerta(g,{x:eje==='x'?medio:cota,z:eje==='x'?cota:medio,
      largo:extremos[i+1]-extremos[i],baseY:0,alto:C1.altura,espesor:C1.espesor,
      puertaCentro:(p.centro-medio)*(eje==='x'?1:-1),rotacion:eje==='x'?0:Math.PI/2,
      anchoPuerta:p.ancho??C1.anchoPuerta,altoPuerta:C1.altoPuerta,interactiva:true,manijaPalanca:true,
      colorMuro:'#e2dfd5',colorMarco:p.oscura?'#3d4446':'#b4b5ad',colorPuerta:p.oscura?'#515c60':'#dddcd2'});
    pared.name=id;pared.userData.tabiqueC1=true;
    const puerta=pared.children.find(o=>o.userData.puertaInteractiva);
    puerta.name='Puerta · '+p.nombre;puerta.userData.accesoC1=p.id;
    puerta.userData.anguloAbierto=(p.abreHacia??1)*Math.PI/2;
    const ancho=p.ancho??C1.anchoPuerta;
    for(const lado of [-1,1]){
      rotulo(puerta,p.nombre,ancho/2,1.82,lado*.056,lado<0?Math.PI:0,.62,.26);
      if(!p.oscura)for(let j=0;j<5;j++)caja(puerta,'Rejilla inferior',ancho/2,.22+j*.052,lado*.056,ancho-.26,.022,.012,'#aaaDA5');
    }
    if(p.lector)caja(pared,'Lector de Vigilancia',p.centro-medio+ancho/2+.18,1.12,.115,.095,.19,.05,'#343a3c');
    return puerta;
  });
}
