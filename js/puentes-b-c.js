import * as THREE from 'three';
import {bloque} from './geometria.js';

const caja=objeto=>new THREE.Box3().setFromObject(objeto,true);

// Los antepechos ya tienen las transformaciones longitudinales del campus.
function abrirPaso(fachada,desde,hasta,bordeEste){
  for(const original of [...fachada.children]){
    const esPretilAzotea=['Pretil de seguridad','Albardilla de protección'].includes(original.name);
    if(!esPretilAzotea&&!['Pilar retranqueado del corredor','Antepecho del corredor','Albardilla clara','Franja horizontal de losa','Canal de sombra bajo losa'].includes(original.name))continue;
    const borde=caja(original);
    if(esPretilAzotea&&borde.max.x<bordeEste)continue;
    if(borde.min.z>=hasta||borde.max.z<=desde)continue;
    if(original.name==='Pilar retranqueado del corredor'){
      const punto=original.getWorldPosition(new THREE.Vector3());
      punto.z=desde-(borde.max.z-borde.min.z)/2;
      original.position.copy(fachada.worldToLocal(punto));
      continue;
    }
    for(const [inicio,fin] of [[borde.min.z,desde],[hasta,borde.max.z]]){
      if(fin<=inicio)continue;
      const tramo=original.clone();
      const factor=(fin-inicio)/(borde.max.z-borde.min.z);
      const punto=original.getWorldPosition(new THREE.Vector3());
      punto.z=inicio+(punto.z-borde.min.z)*factor;
      tramo.position.copy(fachada.worldToLocal(punto));
      tramo.scale.z*=factor;
      fachada.add(tramo);
    }
    original.removeFromParent();
  }
}

export function conectarTorresBC(campus,pisosC){
  const modelo=campus.getObjectByName('Puente frente a los elevadores');
  const pretil=modelo.getObjectByName('Pretil blanco de la pasarela').material;
  const metal=modelo.getObjectByName('Pasamanos de la pasarela').material;
  const tablero=modelo.getObjectByName('Tablero del puente de elevadores').children[1];
  const espesor=caja(tablero).max.y-caja(tablero).min.y;
  const torreB=campus.getObjectByName('Torre B');
  const pasoSuperior=caja(torreB.getObjectByName('Pasadizo y puentes A-B · Piso 11')
    .getObjectByName('Tableros de los puentes A-B'));
  for(const [n,nivel] of pisosC.niveles){
    const cierres=torreB.getObjectsByProperty('name',`Cierre exterior junto al pasillo de elevadores · B${n}`)
      .map(caja).sort((a,b)=>a.min.z-b.min.z);
    const superior=nivel===pisosC.cubierta.parent;
    const desde=superior?pasoSuperior.min.z:cierres[0].max.z;
    const hasta=superior?pasoSuperior.max.z:cierres[1].min.z;
    const losa=caja(nivel.getObjectByName('Losa principal')??nivel.getObjectByName('Losa técnica'));
    const inicio=losa.max.x,fin=cierres[0].min.x;
    const y=losa.max.y,x=(inicio+fin)/2,ancho=fin-inicio;
    abrirPaso(nivel.userData.fachada??nivel,desde,hasta,inicio);
    const puente=new THREE.Group();
    puente.name=`Puente B-C · Piso ${n}`;
    campus.add(puente);
    bloque(puente,{x,y:y-espesor/2,z:(desde+hasta)/2,ancho,alto:espesor,fondo:hasta-desde,material:tablero.material});
    for(const z of [desde+.08,hasta-.08]){
      bloque(puente,{x,y:y+.47,z,ancho,alto:.94,fondo:.16,material:pretil});
      for(let i=0;i<=6;i++){
        bloque(puente,{x:inicio+.08+i*(ancho-.16)/6,y:y+1.05,z,ancho:.045,alto:.22,fondo:.045,material:metal});
      }
      bloque(puente,{x,y:y+1.19,z,ancho,alto:.06,fondo:.09,material:metal});
    }
    nivel.attach(puente);
  }
  const azotea=pisosC.cubierta.parent;
  for(const remate of azotea.getObjectsByProperty('name','Remate del testero')){
    const cima=caja(campus.getObjectByName(remate.userData.referenciaAltura)).max.y;
    const borde=caja(remate),altura=(cima-borde.min.y)/azotea.scale.y;
    remate.position.y+= (altura-remate.scale.y)/2;
    remate.scale.y=altura;
  }
}
