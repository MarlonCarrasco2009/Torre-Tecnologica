import * as T from 'three';
import {caja} from './arquitectura.js';

function redondeado(w,h,r){
  const s=new T.Shape(),x=-w/2,y=-h/2;
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
  s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);
  s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  return new T.ExtrudeGeometry(s,{depth:.035,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:2,steps:1,curveSegments:5});
}
const asiento=redondeado(.49,.46,.07),respaldo=redondeado(.47,.43,.075);
const pos=respaldo.attributes.position;
for(let i=0;i<pos.count;i++)pos.setZ(i,pos.getZ(i)+.04*(pos.getX(i)/.235)**2);
respaldo.computeVertexNormals();
const azul=new T.MeshStandardMaterial({color:'#2055a3',roughness:.55});
const cubo=new T.BoxGeometry(1,1,1);

export function refinarCafeteriaC1(g){
  const cafe=g.getObjectByName('Cafetería interior');
  const comedor=g.getObjectByName('Ampliación del comedor');
  const zonas=[cafe,...(comedor?[comedor]:[])];
  // Mantiene los puestos de las referencias: tablero claro y silla azul
  // moldeada con cantos redondeados, sin respaldos de bloque macizo.
  for(const zona of zonas){
    for(const silla of zona.getObjectsByProperty('name','Silla azul moldeada')){
      for(const n of ['Asiento','Respaldo'])silla.getObjectByName(n)?.removeFromParent();
      const a=new T.Mesh(asiento,azul);a.name='Asiento moldeado';a.position.y=.46;a.rotation.x=-Math.PI/2;silla.add(a);
      const r=new T.Mesh(respaldo,azul);r.name='Respaldo curvo';r.position.set(0,.70,.235);r.rotation.x=.10;silla.add(r);
      silla.userData.conservarForma=true;
    }
    for(const mesa of zona.getObjectsByProperty('name','Mesa de comedor')){
      const tablero=mesa.getObjectByName('Tablero claro');
      const larga=tablero.scale.x>3,ancho=larga?2.75:1.85;
      tablero.scale.x=ancho;tablero.scale.z=.88;
      for(const pata of mesa.children.filter(o=>o.name==='Pata')){pata.position.x=Math.sign(pata.position.x)*(ancho/2-.15);pata.position.z=Math.sign(pata.position.z)*.33;}
      for(const silla of mesa.children.filter(o=>o.name==='Silla azul moldeada')){
        silla.position.x= Math.sign(silla.position.x)*(larga?.92:.48);
        silla.position.z=Math.sign(silla.position.z)*.75;
      }
      caja(mesa,'Bastidor de mesa',0,.68,0,ancho-.18,.055,.58,'#454b4d');
      mesa.userData.conservarForma=true;
    }
  }
  for(const columna of cafe.getObjectsByProperty('name','Columna blanca')){
    columna.geometry=cubo;columna.scale.set(.82,4.30,.64);columna.position.y=2.15;
  }
  const techo=cafe.getObjectByName('Techo visto · cafetería');
  const plano=techo.children.find(o=>o.geometry?.type==='PlaneGeometry');
  plano.material=plano.material.clone();plano.material.color.set('#24272a');
  for(const conducto of techo.getObjectsByProperty('name','Conducto galvanizado')){
    if(conducto.position.x===1){conducto.scale.x=.92;conducto.scale.y=.48;}
  }
  for(const z of [-7.5,1.5,8])caja(techo,'Viga oscura del techo visto',0,4.43,z,19.1,.23,.18,'#24272a');
  // El intradós de C2 queda a 4,319 sobre el acabado interior.
  techo.position.y-=.32;
  const cocina=g.getObjectByName('Cocina y acceso de servicio');
  const dintel=cocina.getObjectByName('Dintel del pase');dintel.position.y=3.62;dintel.scale.y=.64;
  for(const jamba of cocina.getObjectsByProperty('name','Jamba del pase')){
    if(jamba.position.x<0){jamba.position.x=-9.825;jamba.scale.x=1.35;}
    jamba.position.y=2.13;jamba.scale.y=2.34;
  }
  cafe.userData.info.descripcion='C-100 · Capacidad indicada: 146. Mesas claras, sillas azules moldeadas, columnas rectangulares, techo negro con ductos y autoservicio con baranda metálica, según el video del 30 de noviembre.';
}
