import * as T from 'three';
import {bloque,paredConPuerta} from './geometria.js';

const caja=o=>new T.Box3().setFromObject(o,true);
const centroZ=o=>caja(o).getCenter(new T.Vector3()).z;

function mover(objeto,dx,dz){
  const punto=objeto.getWorldPosition(new T.Vector3());
  punto.x+=dx;punto.z+=dz;
  objeto.position.copy(objeto.parent.worldToLocal(punto));
  objeto.updateWorldMatrix(false,true);
}

function suelo(malla,puntos){
  const y=caja(malla).max.y;
  const forma=new T.Shape(puntos.map(([x,z])=>{
    const p=malla.worldToLocal(new T.Vector3(x,y,z));
    return new T.Vector2(p.x,-p.z);
  }));
  const geo=new T.ShapeGeometry(forma).rotateX(-Math.PI/2);
  geo.translate(0,malla.worldToLocal(new T.Vector3(0,y,0)).y,0);
  malla.geometry=geo;
}

export function editarEntranteC2(nivel){
  const grupo=nivel.getObjectByName('Tabiques con entrantes del pasadizo');
  const retornos=grupo.children.filter(o=>o.name==='Remate del tabique corto de Torre C').sort((a,b)=>centroZ(a)-centroZ(b));
  const [retornoDerecho,retornoIzquierdo]=retornos;
  const aula203=nivel.getObjectByName('C-203'),aula204=nivel.getObjectByName('C-204');
  const a=caja(aula203),b=caja(aula204);
  const division=grupo.children.find(o=>o.name.startsWith('Pared transversal')&&Math.abs(centroZ(o)-a.max.z)<.02);
  const pared=grupo.getObjectByName('Pared del segundo piso junto al pasillo de Torre C');
  const frente=caja(pared),fondo=caja(retornoIzquierdo);
  const puertas=grupo.children.filter(o=>o.isGroup&&centroZ(o)>centroZ(retornoDerecho)&&centroZ(o)<centroZ(retornoIzquierdo)).sort((u,v)=>centroZ(u)-centroZ(v));
  const aula202=caja(nivel.getObjectByName('C-202'));
  const retorno202=grupo.children.find(o=>o.name==='División del segundo piso de Torre C'
    &&centroZ(o)>aula202.min.z+.02&&centroZ(o)<aula202.max.z-.02);
  const lateral202=caja(retorno202);
  const division202=grupo.children.find(o=>o.name.startsWith('Pared transversal')&&Math.abs(centroZ(o)-aula202.max.z)<.02);
  const limite202=caja(division202);
  const anchoLibre=limite202.min.z-lateral202.max.z;
  const acceso202=grupo.children.find(o=>o.isGroup&&centroZ(o)>centroZ(retorno202)&&centroZ(o)<centroZ(division202));
  const caraReferencia=caja(acceso202.children.find(o=>o.isMesh));
  const tercerPiso=nivel.userData.piso===3;
  const limite303=tercerPiso?centroZ(retorno202):a.min.z;
  const mitadAulas=(limite303+b.max.z)/2;
  const mediaPared=caja(retornoDerecho).max.z-centroZ(retornoDerecho);
  const ajusteIzquierdo=tercerPiso
    ? mitadAulas+mediaPared+anchoLibre-caja(retornoIzquierdo).min.z
    : -1;
  mover(retornoIzquierdo,0,ajusteIzquierdo);
  const finAcceso=caja(retornoIzquierdo).min.z,inicioAcceso=finAcceso-anchoLibre;
  const union=inicioAcceso-mediaPared;
  mover(division,0,union-centroZ(division));
  mover(retornoDerecho,0,union-centroZ(retornoDerecho));
  puertas[0].removeFromParent();
  const acceso=puertas[1],hoja=acceso.children.find(o=>o.userData.puertaInteractiva);
  const muroAcceso=acceso.children.find(o=>o.isMesh);
  mover(acceso,caraReferencia.max.x-caja(muroAcceso).max.x,(inicioAcceso+finAcceso)/2-centroZ(hoja));
  mover(retornoIzquierdo,0,-anchoLibre*.25);

  const piezas=new T.Group();
  const division201=grupo.children.find(o=>o.name==='División del segundo piso de Torre C'
    &&Math.abs(centroZ(o)-aula202.min.z)<.02);
  const saliente=grupo.getObjectByName('Saliente macizo junto a Tópico');
  const acceso201=grupo.children.find(o=>o.isGroup&&centroZ(o)<centroZ(division201)
    &&centroZ(o)>centroZ(saliente));
  const limites=caja(saliente),centro=limites.getCenter(new T.Vector3());
  const mitadCorte=(limites.max.z-limites.min.z)*.045;
  const finMacizo=centro.z-mitadCorte;
  bloque(piezas,{x:centro.x,y:centro.y,z:(limites.min.z+finMacizo)/2,ancho:limites.max.x-limites.min.x,
    alto:limites.max.y-limites.min.y,fondo:finMacizo-limites.min.z,material:saliente.material}).name=saliente.name;
  {
    const desde=centro.z+mitadCorte,hasta=limites.max.z;
    const espesor=caraReferencia.max.x-caraReferencia.min.x;
    const bordeExterior=tercerPiso?frente.max.x:limites.max.x;
    const finPiso=bordeExterior-espesor;
    const alto=limites.max.y-limites.min.y;
    function caraColumna(x1,x2,z1,z2){
      bloque(piezas,{x:(x1+x2)/2,y:centro.y,z:(z1+z2)/2,ancho:x2-x1,alto,
        fondo:z2-z1,material:saliente.material}).name='Cara de la columna hueca';
    }
    caraColumna(finPiso,bordeExterior,desde,hasta);
    caraColumna(limites.min.x,finPiso,desde,desde+espesor);
    caraColumna(limites.min.x,finPiso,hasta-espesor,hasta);
    const paredInterior=grupo.children.find(o=>o.name.startsWith('Pared longitudinal')
      &&Math.abs(centroZ(o)-centro.z)<.02);
    const interior=caja(paredInterior),finMuro=desde+espesor;
    bloque(piezas,{x:(interior.min.x+interior.max.x)/2,y:centro.y,z:(interior.min.z+finMuro)/2,
      ancho:interior.max.x-interior.min.x,alto,fondo:finMuro-interior.min.z,material:paredInterior.material}).name=paredInterior.name;
    paredInterior.removeFromParent();
    if(!tercerPiso)bloque(piezas,{x:(interior.min.x+finPiso)/2,y:aula202.max.y-.004,z:(desde+hasta)/2,
      ancho:finPiso-interior.min.x,alto:.014,fondo:hasta-desde,
      material:nivel.getObjectByName('C-201').material}).name='Piso del entrante';
  }
  saliente.removeFromParent();
  const marco201=caja(acceso201),muro201=acceso201.children.find(o=>o.isMesh),cara201=caja(muro201);
  const ancho201=marco201.max.z-marco201.min.z;
  const ejeAnterior=centroZ(division201),nuevoGiro=ejeAnterior+ancho201*.45;
  const espesor201=caja(division201).max.z-caja(division201).min.z;
  const aula201=nivel.getObjectByName('C-201'),planta201=caja(aula201);
  const x=(frente.min.x+frente.max.x)/2,y=(frente.min.y+frente.max.y)/2;
  const fondo302=T.MathUtils.lerp(x,(cara201.min.x+cara201.max.x)/2,.80);
  const espesorFrente=frente.max.x-frente.min.x;
  const cara302=fondo302-espesorFrente/2;
  const espesorEntrante=caraReferencia.max.x-caraReferencia.min.x;
  const inicioEntrante=centro.z+mitadCorte+espesorEntrante,finEntrante=limites.max.z-espesorEntrante;
  let ejeDivision201=marco201.max.z-ancho201*.25,desde301;
  let giro302,giroInterior;
  if(tercerPiso){
    const tabiqueExtremo=grupo.children.find(o=>o.name===division201.name&&Math.abs(centroZ(o)-planta201.min.z)<.02);
    desde301=caja(tabiqueExtremo).max.z;
    const hasta302=lateral202.min.z;
    const profundidad301=cara201.min.x-planta201.min.x,profundidad302=frente.min.x-aula202.min.x;
    const extra301=(finEntrante-Math.max(desde301,inicioEntrante))*(frente.max.x-espesorEntrante-cara201.min.x);
    const inicioFrente=marco201.min.z,retranqueo302=frente.min.x-cara302;
    // Áreas de partida con frentes de longitud cero. Cada metro de frente
    // añade profundidad301 al área de C-301 y resta profundidad302 más el retranqueo a C-302.
    const areaBase301=(inicioFrente-espesor201-desde301)*profundidad301+extra301;
    const areaBase302=(hasta302-inicioFrente)*profundidad302
      -(hasta302-limite303+espesor201/2)*retranqueo302;
    const largoComun=(areaBase302-areaBase301)/(profundidad301+profundidad302+retranqueo302);
    ejeDivision201=inicioFrente+largoComun-espesor201/2;
    giro302=limite303-largoComun;
    giroInterior=giro302-espesor201/2;
  }
  const longitudinal201=grupo.children.find(o=>o.name.startsWith('Pared longitudinal')
    &&Math.abs(caja(o).min.z-caja(division201).min.z)<.02);
  const longitudinal=caja(longitudinal201);
  longitudinal201.removeFromParent();
  mover(division201,0,nuevoGiro-ejeAnterior);
  for(const [tabique,aula] of [[division202,'C-202'],[division201,'C-201']]){
    if(tercerPiso){
      tabique.removeFromParent();
      continue;
    }
    const limite=caja(tabique);
    bloque(piezas,{x:(caraReferencia.min.x+limite.max.x)/2,y:(limite.min.y+limite.max.y)/2,
      z:centroZ(tabique),ancho:limite.max.x-caraReferencia.min.x,alto:limite.max.y-limite.min.y,
      fondo:limite.max.z-limite.min.z,material:tabique.material}).name='Costado del acceso '+aula;
    tabique.removeFromParent();
  }
  function cerrar(desde,hasta){
    bloque(piezas,{x,y,z:(desde+hasta)/2,ancho:frente.max.x-frente.min.x,
      alto:frente.max.y-frente.min.y,fondo:hasta-desde,material:pared.material}).name='Frente de aula al pasillo C2';
  }
  const giro303=2*union-centroZ(retornoIzquierdo);
  const ejeAcceso=(caraReferencia.min.x+caraReferencia.max.x)/2;
  if(tercerPiso){
    const ancho=frente.max.x-frente.min.x,alto=frente.max.y-frente.min.y;
    const cajaDivision=caja(division);
    bloque(piezas,{x:(a.min.x+ejeAcceso)/2,y,z:union,ancho:ejeAcceso-a.min.x,
      alto,fondo:cajaDivision.max.z-cajaDivision.min.z,material:division.material}).name='División entre C-303 y C-304';
    division.removeFromParent();
    retornoDerecho.removeFromParent();
    const dintel=acceso.children.find(o=>o.material===muroAcceso.material&&caja(o).min.y>frente.min.y+.1);
    const vano=caja(dintel);
    for(const [desde,hasta,nombre] of [[giro303,union,'C-303'],[union,centroZ(retornoIzquierdo),'C-304']]){
      const centro=(desde+hasta)/2;
      const puerta=paredConPuerta(piezas,{x:ejeAcceso,z:centro,largo:hasta-desde,baseY:frente.min.y,
        alto,espesor:ancho,rotacion:-Math.PI/2,puertaCentro:(union-centro)*.22,
        anchoPuerta:vano.max.z-vano.min.z,altoPuerta:vano.min.y-frente.min.y,
        colorMuro:muroAcceso.material.color,colorMarco:'#24477d',colorPuerta:'#104da5',
        interactiva:true,visorVertical:true,manijaPalanca:true});
      puerta.name='Acceso a '+nombre;
    }
    bloque(piezas,{x:(ejeAcceso+x)/2,y,z:giro303,ancho:x-ejeAcceso,alto,
      fondo:espesor201,material:pared.material}).name='Retorno del aula C-303';
    cerrar(caja(acceso202).min.z,giro303);
    acceso202.removeFromParent();
  }else cerrar(frente.min.z,caja(retornoDerecho).max.z);
  cerrar(caja(retornoIzquierdo).max.z,fondo.max.z);
  if(tercerPiso){
    const alto=frente.max.y-frente.min.y,ancho=frente.max.x-frente.min.x;
    const acceso302=paredConPuerta(piezas,{x:fondo302,z:(limite303+giro302)/2,
      largo:limite303-giro302,baseY:frente.min.y,alto,espesor:ancho,rotacion:-Math.PI/2,
      anchoPuerta:1.05,altoPuerta:2.35,colorMuro:pared.material.color,
      colorMarco:'#24477d',colorPuerta:'#104da5',interactiva:true,visorVertical:true,manijaPalanca:true});
    acceso302.name='Acceso a C-302';
    acceso302.children.find(o=>o.userData.puertaInteractiva).userData.anguloAbierto=-Math.PI/2;
    bloque(piezas,{x:(fondo302+frente.min.x)/2,y,z:giro302,ancho:frente.min.x-fondo302,alto,
      fondo:espesor201,material:pared.material}).name='Retorno del frente C-302';
    cerrar(ejeDivision201,giro302+espesor201/2);
    bloque(piezas,{x:(cara201.max.x+x)/2,y,z:ejeDivision201,ancho:x-cara201.max.x,alto,
      fondo:espesor201,material:pared.material}).name='Retorno junto a las puertas C-301 y C-302';
  }else cerrar(nuevoGiro-espesor201/2,longitudinal.max.z);
  const finExtension=tercerPiso?ejeDivision201+espesor201/2:nuevoGiro-espesor201/2;
  // Reutilizar la hoja con su bisagra, marco y dintel en cada vano nuevo.
  const largoFrente=finExtension-marco201.min.z;
  let inicioPanel=marco201.min.z;
  function panel201(hasta){
    bloque(piezas,{x:(cara201.min.x+cara201.max.x)/2,y,z:(inicioPanel+hasta)/2,
      ancho:cara201.max.x-cara201.min.x,alto:frente.max.y-frente.min.y,fondo:hasta-inicioPanel,
      material:muro201.material}).name='Frente del acceso C-201';
  }
  const posicionesPuertas=tercerPiso?[.5]:[.33,.79];
  for(const fraccion of posicionesPuertas){
    const puerta=acceso201.clone();
    grupo.add(puerta);
    puerta.updateWorldMatrix(true,true);
    const dintel=puerta.children.find(o=>o.material===muro201.material&&caja(o).min.y>cara201.min.y+.1);
    for(const panel of puerta.children.filter(o=>o.material===muro201.material&&o!==dintel))panel.removeFromParent();
    mover(puerta,0,marco201.min.z+largoFrente*fraccion-centroZ(dintel));
    const vano=caja(dintel);
    panel201(vano.min.z);
    inicioPanel=vano.max.z;
  }
  panel201(finExtension);
  acceso201.removeFromParent();
  bloque(piezas,{x:(aula202.min.x+cara201.min.x)/2,y,z:ejeDivision201,ancho:cara201.min.x-aula202.min.x,
    alto:frente.max.y-frente.min.y,fondo:espesor201,material:division.material}).name='División interior del acceso C-201';
  const tramo=caja(acceso);
  const cara=caja(muroAcceso);
  const costado=caja(retornoIzquierdo);
  const panelIzquierdo=acceso.children.filter(o=>o.isMesh&&o.material===muroAcceso.material)
    .sort((a,b)=>centroZ(b)-centroZ(a))[0];
  const bordeVano=caja(panelIzquierdo).min.z;
  panelIzquierdo.removeFromParent();
  bloque(piezas,{x:(cara.min.x+costado.min.x)/2,y,z:centroZ(retornoIzquierdo),
    ancho:costado.min.x-cara.min.x,alto:costado.max.y-costado.min.y,
    fondo:costado.max.z-costado.min.z,material:retornoIzquierdo.material}).name='Costado del acceso C-204';
  if(tercerPiso)acceso.removeFromParent();
  else for(const [desde,hasta] of [[inicioAcceso,tramo.min.z],[bordeVano,costado.min.z]]){
    if(hasta>desde)bloque(piezas,{x:(cara.min.x+cara.max.x)/2,y,z:(desde+hasta)/2,
      ancho:cara.max.x-cara.min.x,alto:frente.max.y-frente.min.y,fondo:hasta-desde,
      material:muroAcceso.material}).name='Pared del acceso C-204';
  }
  const espesor=lateral202.max.z-lateral202.min.z;
  bloque(piezas,{x:(aula202.min.x+lateral202.min.x)/2,y,z:centroZ(retorno202),ancho:lateral202.min.x-aula202.min.x,
    alto:frente.max.y-frente.min.y,fondo:espesor,material:division.material}).name='División interior junto al acceso de Torre C';
  pared.removeFromParent();nivel.attach(piezas);

  const quiebre=centroZ(retornoIzquierdo),borde=frente.min.x,interior=cara.min.x;
  const pasos=nivel.children.filter(o=>o.name==='Suelo del pasadizo junto a las aulas');
  const paso203=pasos.find(o=>Math.abs(caja(o).max.z-a.max.z)<.02);
  const paso204=pasos.find(o=>Math.abs(caja(o).min.z-b.min.z)<.02);
  const exterior=caja(paso204).max.x;
  const paso202=pasos.find(o=>Math.abs(caja(o).min.z-aula202.min.z)<.02);
  if(tercerPiso){
    const fin301=ejeDivision201-espesor201/2;
    const inicio=Math.max(desde301,inicioEntrante),caraEntrante=frente.max.x-espesorEntrante;
    const perfil=[[cara201.min.x,desde301],[cara201.min.x,inicio],[caraEntrante,inicio],
      [caraEntrante,finEntrante],[cara201.min.x,finEntrante],[cara201.min.x,fin301]];
    suelo(aula201,[[planta201.min.x,desde301],...perfil,[planta201.min.x,fin301]]);
    const paso201=pasos.find(o=>Math.abs(caja(o).min.z-planta201.min.z)<.02);
    suelo(paso201,[[exterior,planta201.min.z],[cara201.min.x,planta201.min.z],...perfil,
      [cara201.min.x,ejeDivision201],[exterior,ejeDivision201]]);
  }
  function contorno202(lado){if(tercerPiso){
    const esAula=lado===aula202.min.x;
    const inicio=esAula?ejeDivision201+espesor201/2:ejeDivision201;
    const fin=esAula?lateral202.min.z:limite303;
    return [[lado,inicio],[borde,inicio],[borde,giroInterior],[cara302,giroInterior],[cara302,fin],[lado,fin]];
  }
    return [[lado,aula202.min.z],[cara201.min.x,aula202.min.z],
    [cara201.min.x,nuevoGiro],[borde,nuevoGiro],[borde,centroZ(retorno202)],
    [caraReferencia.min.x,centroZ(retorno202)],[caraReferencia.min.x,aula202.max.z],[lado,aula202.max.z]];}
  suelo(nivel.getObjectByName('C-202'),contorno202(aula202.min.x));
  suelo(paso202,contorno202(exterior));
  const perfil303=tercerPiso?[[borde,limite303],[borde,giro303],[interior,giro303],[interior,union]]:
    [[borde,a.min.z],[borde,union]];
  suelo(aula203,[[a.min.x,limite303],...perfil303,[a.min.x,union]]);
  function contorno(lado){return [[lado,union],[interior,union],[interior,quiebre],[borde,quiebre],[borde,b.max.z],[lado,b.max.z]];}
  suelo(aula204,contorno(b.min.x));
  suelo(paso203,[...perfil303,[exterior,union],[exterior,limite303]]);
  suelo(paso204,contorno(exterior));
}
