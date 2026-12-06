import * as T from 'three';
import {caja,grupo} from './arquitectura.js';
const loza=new T.MeshStandardMaterial({color:'#efeee7',roughness:.3});
const acero=new T.MeshStandardMaterial({color:'#aeb6b8',metalness:.65,roughness:.28});
const esfera=new T.SphereGeometry(1,20,12),aro=new T.TorusGeometry(1,.12,8,28),tubo=new T.CylinderGeometry(1,1,1,12);
export function acabarPisosSanitarios(modulo){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#99968d';ctx.fillRect(0,0,512,512);
  for(let y=0;y<4;y++)for(let x=0;x<4;x++){
    ctx.fillStyle=['#c5c2b8','#c9c6bc','#c3c0b6'][(x+y*2)%3];ctx.fillRect(x*128+1,y*128+1,126,126);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
  const material=new T.MeshStandardMaterial({map,roughness:.73});material.userData.ceramica=true;
  modulo.traverse(o=>{if(o.isMesh&&o.name.startsWith('Pavimento')&&!o.parent.userData.vestibuloSinSalida)o.material=material;});
}
function pieza(g,n,geo,mat,x,y,z,sx,sy,sz){const m=new T.Mesh(geo,mat);m.name=n;m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=m.receiveShadow=true;g.add(m);return m;}
function inodoro(g,x,z,giro=0){
  const p=grupo(g,'Sanitario de loza');p.position.set(x,0,z);p.rotation.y=giro;
  caja(p,'Cisterna',0,.72,-.25,.49,.56,.23,'#eeeDE6');
  pieza(p,'Pedestal sanitario',esfera,loza,0,.24,.02,.22,.26,.28);
  pieza(p,'Taza sanitaria',esfera,loza,0,.39,.12,.30,.17,.40);
  const asiento=pieza(p,'Asiento ovalado',aro,loza,0,.49,.15,.255,.345,.055);asiento.rotation.x=-Math.PI/2;
  caja(p,'Interior del sanitario',0,.48,.15,.32,.018,.42,'#99a4a1');
}
function lavabo(g,x,z){
  const borde=pieza(g,'Lavamanos ovalado',aro,loza,x,.91,z,.32,.25,.055);borde.rotation.x=-Math.PI/2;
  pieza(g,'Interior de lavamanos',esfera,loza,x,.85,z,.29,.075,.22);
  pieza(g,'Grifo cromado',tubo,acero,x,.99,z-.20,.023,.28,.023);
  caja(g,'Salida de grifo',x,1.12,z-.13,.05,.035,.17,'#b9c2c3');
}
export function equiparBano(g,{cabinas,zCabinas,zLavabos,giro,urinarios=false}){
  const fila=grupo(g,'Cabinas sanitarias azules');fila.position.z=zCabinas;fila.rotation.y=giro;
  for(const x of cabinas){
    const px=giro?-x:x;inodoro(fila,px,-.15);
    caja(fila,'Separador de cabina',px+.94,1.14,0,.045,1.86,1.58,'#21518b');
    caja(fila,'Puerta de cabina',px,1.14,.78,1.55,1.86,.045,'#245894');
    caja(fila,'Pestillo de cabina',px+.54,1.07,.815,.06,.10,.025,'#c3c8c6');
  }
  const centro=(cabinas[0]+cabinas.at(-1))/2;
  caja(g,'Mesada continua de piedra',centro,.81,zLavabos,7.5,.13,.66,'#b8b0a0');
  caja(g,'Faldón de mesada',centro,.70,zLavabos-.28,7.5,.20,.07,'#aca593');
  for(const dx of [-2.7,-.9,.9,2.7])lavabo(g,centro+dx,zLavabos);
  const espejo=pieza(g,'Espejo sobre lavamanos',new T.PlaneGeometry(7.5,1.0),new T.MeshStandardMaterial({color:'#aabbbb',metalness:.8,roughness:.16}),centro,1.68,zLavabos+(zLavabos<-13?.36:-.36),1,1,1);
  if(zLavabos<-13)espejo.rotation.y=Math.PI;espejo.userData.sinColision=true;
  if(urinarios)for(const x of [2.5,4.3]){
    pieza(g,'Urinario mural',esfera,loza,x,.69,-16.82,.27,.43,.20);
    caja(g,'Separador de urinarios',x+.8,.95,-16.8,.05,1.45,.65,'#eeeDE6');
  }
}
export function equiparAccesible(g,{x0,x1,z0,z1,nivel}){
  const sanitario=grupo(g,'Inodoro con barras de apoyo');
  sanitario.position.set(x0+.38,nivel,z0+.72);sanitario.rotation.y=Math.PI/2;
  inodoro(sanitario,0,0);
  for(const [nombre,x] of [['Barra fija accesible',.52],['Barra abatible accesible',-.52]])
    caja(sanitario,nombre,x,.83,.15,.045,.045,.98,'#abb5b6');
  const lavamanos=grupo(g,'Lavamanos suspendido');
  lavamanos.position.set((x0+x1)/2,nivel,z1-.35);lavamanos.rotation.y=Math.PI;
  caja(lavamanos,'Mesada del lavamanos',0,.81,0,1.35,.10,.66,'#eeede6');
  lavabo(lavamanos,0,0);
}
export function equiparVestuario(vestuario){
  const b=vestuario.userData.ambienteC1,xc=(b.x0+b.x1)/2,zc=(b.z0+b.z1)/2;
  caja(vestuario,'Banco de vestuario',xc,.45,zc,3.25,.12,.48,'#b1a28b');
  for(const x of [xc-1.25,xc+1.25])caja(vestuario,'Pata de banco',x,.20,zc,.08,.40,.38,'#59636b');
  for(let i=0;i<6;i++){
    const x=xc-1.6+i*.64;
    caja(vestuario,'Casillero',x,1.0,b.z0+.38,.60,1.86,.42,'#245b92');
    caja(vestuario,'Tirador de casillero',x+.17,1.02,b.z0+.605,.035,.13,.025,'#c0c7cb');
  }
}
export function equiparDuchas(duchas){
  const d=duchas.userData.ambienteC1,xd=(d.x0+d.x1)/2;
  const z=d.z1-.75;
  for(const x of [xd-.72,xd+.72]){
    caja(duchas,'Plato de ducha',x,.06,z,1.25,.05,1.12,'#d9dbd4');
    caja(duchas,'Grifería de ducha',x,1.15,d.z1-.16,.09,.22,.08,'#aeb5b7');
    caja(duchas,'Rociador de ducha',x,2.15,d.z1-.25,.22,.045,.22,'#aeb5b7');
  }
  caja(duchas,'Separador de duchas',xd,1.05,z,.05,2.1,1.2,'#dddcd3');
}
