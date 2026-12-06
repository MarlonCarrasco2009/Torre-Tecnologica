import * as THREE from 'three';
import {bloque} from './geometria.js';
import {detallarIntradosBC} from './detalles-pasadizo-bc.js';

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
  const pretiles=modelo.getObjectsByProperty('name','Pretil blanco de la pasarela')
    .sort((a,b)=>caja(a).min.z-caja(b).min.z);
  const metal=modelo.getObjectByName('Pasamanos de la pasarela').material;
  const tablero=modelo.getObjectByName('Tablero del puente de elevadores').children[1];
  const espesor=caja(tablero).max.y-caja(tablero).min.y;
  const torreB=campus.getObjectByName('Torre B');
  const losaB=torreB.getObjectByName('Losa del segundo piso de Torre B');
  const bordeB=caja(losaB).min.x;
  // Medir en el borde que realmente recibe el puente, después de compactar el campus.
  function bordeOeste(pieza){
    const borde=new THREE.Box3(),p=new THREE.Vector3();
    const posiciones=pieza.geometry.attributes.position;
    for(let i=0;i<posiciones.count;i++){
      pieza.localToWorld(p.fromBufferAttribute(posiciones,i));
      if(Math.abs(p.x-bordeB)<.001)borde.expandByPoint(p);
    }
    return borde;
  }
  const accesos=[];
  losaB.children.forEach((pieza,i)=>{
    if(pieza.material[2]!==tablero.material[2]||bordeOeste(pieza).isEmpty())return;
    accesos.push(losaB.children.slice(i-1,i+2).map(paño=>({pieza:paño,borde:bordeOeste(paño)})));
  });
  const [admision,elevadores]=accesos.sort((a,b)=>a[1].borde.min.z-b[1].borde.min.z);
  for(const [n,nivel] of pisosC.niveles){
    const cierres=torreB.getObjectsByProperty('name',`Cierre exterior junto al pasillo de elevadores · B${n}`)
      .map(caja).sort((a,b)=>a.min.z-b.min.z);
    const superior=nivel===pisosC.cubierta.parent;
    const losa=caja(nivel.getObjectByName('Losa principal')??nivel.getObjectByName('Losa técnica'));
    const inicio=losa.max.x,fin=bordeB;
    const y=losa.max.y,x=(inicio+fin)/2,ancho=fin-inicio;
    const puentes=new THREE.Group();
    puentes.name=`Puente B-C · Piso ${n}`;
    campus.add(puentes);
    function tenderPuente(nombre,patron,desde=patron[0].borde.min.z,hasta=patron[2].borde.max.z){
      // Las caras interiores continúan las jambas. El espesor queda fuera del paso libre.
      const espesorPretil=.16;
      const bordeInicial=desde-espesorPretil,bordeFinal=hasta+espesorPretil;
      abrirPaso(nivel.userData.fachada??nivel,desde,hasta,inicio);
      const puente=new THREE.Group();
      puente.name=nombre;
      puentes.add(puente);
      if(n===2&&patron===elevadores)detallarIntradosBC(puente,{inicio,fin,y,espesor,desde,hasta});
      function paño(inicioZ,finZ,material){
        const pieza=bloque(puente,{x,y:y-espesor/2,z:(inicioZ+finZ)/2,ancho,alto:espesor,fondo:finZ-inicioZ,material});
        pieza.name='Tablero B-C';
        pieza.userData.techoBlanco=true;
        return pieza;
      }
      const cortes=[bordeInicial,patron[1].borde.min.z,patron[1].borde.max.z,bordeFinal];
      for(const [indice,{pieza}] of patron.entries()){
        const caras=tablero.material.slice();
        caras[2]=pieza.material[2];
        const copia=paño(cortes[indice],cortes[indice+1],caras);
        if(indice===1 && !(n===2 && patron===elevadores))copia.userData.filaPlafones='x';
        if(pieza.material[2].map){
          const limites=caja(pieza),escala=ancho/(limites.max.x-limites.min.x);
          const uv=copia.geometry.attributes.uv,original=pieza.geometry.attributes.uv;
          const inicioU=original.getX(8);
          for(let i=0;i<uv.count;i++){
            if(copia.geometry.attributes.normal.getY(i)>.99){
              uv.setXY(i,inicioU+(uv.getX(i)-1)*(original.getX(9)-inicioU)*escala,original.getY(i));
            }
          }
        }
      }
      for(const [lado,z] of [desde-espesorPretil/2,hasta+espesorPretil/2].entries()){
        bloque(puente,{x,y:y+.47,z,ancho,alto:.94,fondo:espesorPretil,material:pretiles[lado].material}).name='Pretil del puente B-C';
        for(let i=0;i<=6;i++){
          bloque(puente,{x:inicio+.08+i*(ancho-.16)/6,y:y+1.05,z,ancho:.045,alto:.22,fondo:.045,material:metal});
        }
        bloque(puente,{x,y:y+1.19,z,ancho,alto:.06,fondo:.09,material:metal});
      }
    }
    tenderPuente('Puente de Admisión B-C',admision);
    if(!superior)tenderPuente('Puente de elevadores B-C',elevadores,cierres[0].max.z,cierres[1].min.z);
    nivel.attach(puentes);
  }
  const azotea=pisosC.cubierta.parent;
  for(const remate of azotea.getObjectsByProperty('name','Remate del testero')){
    const cima=caja(campus.getObjectByName(remate.userData.referenciaAltura)).max.y;
    const borde=caja(remate),altura=(cima-borde.min.y)/azotea.scale.y;
    remate.position.y+= (altura-remate.scale.y)/2;
    remate.scale.y=altura;
  }
}
