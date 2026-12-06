import * as T from 'three';
import {editarEntranteC2} from './entrante-c2.js';
import {igualarAulasC4} from './aulas-c4.js';
import {bloque,paredConPuerta} from './geometria.js';
import {entrepisoA,COTA_PAVIMENTO_BC} from './config.js';

const cajaDe=o=>new T.Box3().setFromObject(o,true);
const nombreC=texto=>texto.replaceAll('Torre A','Torre C').replace(/\bA-(?=\d)/g,'C-');

function abrirPlantaC7(nivel,caraFrontal){
  nivel.updateWorldMatrix(true,true);
  const planta=nivel.getObjectByName('Planta abierta del séptimo piso');
  const suelo=planta.getObjectByName('Espacio abierto de Torre C');
  const acabadoPasillo=planta.getObjectByName('Suelo del pasadizo junto a las aulas').material;
  const muro=planta.getObjectByName('Muro recto del séptimo piso');
  const frente=cajaDe(muro),borde=cajaDe(suelo);
  const lateral=cajaDe(planta.getObjectByName('Retorno del muro del séptimo piso'));
  const remateOriginal=nivel.getObjectByName('Remate frontal junto al pasadizo');
  const remate=cajaDe(remateOriginal);
  const acceso=planta.getObjectByName('Acceso al séptimo piso de Torre C desde el pasillo');
  const dintel=cajaDe(acceso.children.find(o=>o.material===acceso.children[0].material
    &&cajaDe(o).min.y>frente.min.y+.1));
  remateOriginal.removeFromParent();
  for(const pieza of [...planta.children])if(pieza!==suelo)pieza.removeFromParent();

  const piezas=new T.Group();
  function pared(x1,x2,z1,z2,nombre){
    bloque(piezas,{x:(x1+x2)/2,z:(z1+z2)/2,y:(frente.min.y+frente.max.y)/2,
      ancho:x2-x1,fondo:z2-z1,alto:frente.max.y-frente.min.y,material:muro.material}).name=nombre;
  }
  pared(borde.min.x,frente.min.x,lateral.min.z,lateral.max.z,'Cierre lateral junto a la escalera de C7');
  const vidrio=cajaDe(nivel.getObjectByName('Cristal de la fachada de aulas'));
  const anchoLibre=6,espesor=frente.max.x-frente.min.x;
  let inicio=caraFrontal;
  for(let i=1;i<=2;i++){
    const cara=inicio-anchoLibre;
    pared(vidrio.max.x,frente.min.x,cara-espesor,cara,'Tabique interior '+i+' de C7');
    inicio=cara-espesor;
  }
  // Distancias del croquis medidas desde el pasillo y desde el segundo tabique.
  const pasillo=frente.min.x,profundidad=pasillo-vidrio.max.x,mitad=espesor/2;
  const izquierdo=8,derecho=10.2;
  const anchoPuerta=dintel.max.z-dintel.min.z;
  // La columna exterior ocupa el remate. La jamba empieza en el tramo libre del pasillo.
  const puertaEsquina=remate.min.z-.2-anchoPuerta/2;
  const tramosPuertas=[
    [inicio-izquierdo-mitad,inicio+mitad,inicio-1.15],
    [inicio+mitad,inicio+anchoLibre+espesor+mitad,inicio+espesor+1.05],
    [inicio+anchoLibre+espesor+mitad,remate.max.z,puertaEsquina]
  ];
  for(const [desde,hasta,eje] of tramosPuertas){
    const centro=(desde+hasta)/2;
    const puerta=paredConPuerta(piezas,{x:(pasillo+frente.max.x)/2,z:centro,rotacion:-Math.PI/2,
      largo:hasta-desde,espesor,alto:frente.max.y-frente.min.y,baseY:frente.min.y,puertaCentro:eje-centro,
      anchoPuerta,altoPuerta:dintel.min.y-frente.min.y,
      colorMuro:muro.material.color,colorMarco:'#24477d',colorPuerta:'#104da5',interactiva:true,manijaPalanca:true});
    puerta.name='Acceso azul desde el pasillo de C7';
  }
  const fondoCorto=profundidad*.11,fondoMedio=profundidad*.31,fondoAlto=profundidad*.52;
  function perpendicular(distancia,desde,hasta){
    const eje=inicio-distancia;
    pared(pasillo-hasta,pasillo-desde,eje-mitad,eje+mitad,'Tabique perpendicular al pasillo de C7');
  }
  function paralelo(fondo,izquierda,derecha){
    const eje=pasillo-fondo;
    pared(eje-mitad,eje+mitad,inicio-derecha,inicio-izquierda,'Tabique paralelo al pasillo de C7');
  }
  // Conjunto superior, unido a la fachada acristalada y al tabique central.
  perpendicular(6.1,fondoMedio+mitad,profundidad);
  paralelo(fondoAlto,6.1+mitad,11.1+mitad);
  perpendicular(11.1,fondoMedio+mitad,fondoAlto-mitad);
  paralelo(fondoMedio,3.8-mitad,12.5+mitad);
  // Compartimentos junto al pasillo y sus dos retornos cortos.
  perpendicular(3.8,fondoCorto+mitad,fondoMedio-mitad);
  perpendicular(12.5,0,fondoMedio-mitad);
  paralelo(fondoCorto,2.4-mitad,5+mitad);
  perpendicular(2.4,0,fondoCorto-mitad);
  perpendicular(5,0,fondoCorto-mitad);
  const fondoDerecho=profundidad*.15;
  paralelo(fondoDerecho,izquierdo+mitad,derecho+mitad);
  perpendicular(izquierdo,fondoDerecho-mitad,fondoMedio-mitad);
  const largoLateral=fondoDerecho-mitad;
  const esmalte=new T.MeshStandardMaterial({color:'#e2dfd5',roughness:.65});
  function puertaBlanca(tramo,caraHueco,nombre){
    const accesoLateral=paredConPuerta(piezas,{...tramo,
      baseY:frente.min.y,alto:frente.max.y-frente.min.y,espesor,
      anchoPuerta,altoPuerta:dintel.min.y-frente.min.y,colorMuro:muro.material.color,
      colorMarco:'#dedbd2',colorPuerta:'#ebe8df',interactiva:true,manijaPalanca:true});
    accesoLateral.name=nombre;
    const hoja=accesoLateral.children.find(o=>o.userData.puertaInteractiva);
    hoja.userData.anguloAbierto=caraHueco*Math.PI/2;
    bloque(hoja,{x:anchoPuerta/2,y:.47,z:caraHueco*.056,ancho:anchoPuerta*.73,
      alto:.55,fondo:.012,color:'#aaa89f'}).name='Marco de rejilla inferior';
    for(let i=0;i<9;i++)bloque(hoja,{x:anchoPuerta/2,y:.23+i*.06,z:caraHueco*.072,
      ancho:anchoPuerta*.69,alto:.042,fondo:.026,material:esmalte}).name='Lama de rejilla inferior';
  }
  for(const distancia of [izquierdo,derecho]){
    puertaBlanca({x:pasillo-largoLateral/2,z:inicio-distancia,largo:largoLateral},
      distancia===izquierdo?-1:1,'Acceso lateral blanco de C7');
  }
  const corteFrente=inicio-17.9;
  for(const [desde,hasta,distancia] of [[corteFrente,inicio-derecho+mitad,16.95],[lateral.min.z,corteFrente,21.6]]){
    const centro=(desde+hasta)/2;
    puertaBlanca({x:pasillo+mitad,z:centro,largo:hasta-desde,rotacion:-Math.PI/2,
      puertaCentro:inicio-distancia-centro},-1,'Acceso blanco desde el pasillo de C7');
  }
  const fondoInterior=pasillo-fondoDerecho+mitad;
  const z1=inicio-derecho+mitad,z2=inicio-izquierdo-mitad;
  // Recortar el suelo claro para que el hueco tenga un único acabado a la cota del pasillo.
  const contorno=[[borde.min.x,borde.min.z],[frente.max.x,borde.min.z],[frente.max.x,z1],
    [fondoInterior,z1],[fondoInterior,z2],[frente.max.x,z2],[frente.max.x,borde.max.z],[borde.min.x,borde.max.z]];
  const puntos=contorno.map(([x,z])=>suelo.worldToLocal(new T.Vector3(x,borde.max.y,z)));
  const forma=new T.Shape(puntos.map(p=>new T.Vector2(p.x,-p.z)));
  suelo.geometry=new T.ShapeGeometry(forma).rotateX(-Math.PI/2).translate(0,puntos[0].y,0);
  const pisoHueco=new T.Mesh(new T.PlaneGeometry(frente.max.x-fondoInterior,derecho-izquierdo-espesor),acabadoPasillo);
  pisoHueco.name='Piso del hueco abierto al pasillo de C7';
  pisoHueco.rotation.x=-Math.PI/2;
  pisoHueco.position.set((frente.max.x+fondoInterior)/2,borde.max.y,(z1+z2)/2);
  pisoHueco.receiveShadow=true;
  piezas.add(pisoHueco);

  // Divisiones hacia la escalera, apoyadas en la fachada acristalada.
  const fondoFila=profundidad*.55,fondoPaso=profundidad*.4;
  perpendicular(11.1,fondoAlto+mitad,profundidad);
  paralelo(profundidad*.66,11.1+mitad,14.6-mitad);
  paralelo(fondoFila,14.6-mitad,27-mitad);
  for(const distancia of [14.6,18.8,23.1]){
    perpendicular(distancia,fondoFila+mitad,profundidad);
  }
  perpendicular(27,fondoPaso+mitad,profundidad);
  const ejeEsquinaPaso=25.3;
  paralelo(fondoPaso,ejeEsquinaPaso-mitad,inicio-lateral.max.z);

  // Recintos bajos del croquis, entre el paso central y el muro del pasillo.
  const fondoNicho=profundidad*.09;
  paralelo(fondoNicho,12.5+mitad,16+mitad);
  perpendicular(16,0,fondoNicho-mitad);
  paralelo(fondoPaso,17.9-mitad,23.2+mitad);
  for(const distancia of [17.9,20.6,23.2,ejeEsquinaPaso]){
    perpendicular(distancia,0,fondoPaso-mitad);
  }
  paralelo(profundidad*.16,23.2+mitad,24.3);
  planta.attach(piezas);
}

function crearTabiquesC9(nivel){
  const ordenar=nombre=>nivel.getObjectsByProperty('name',nombre).sort((a,b)=>cajaDe(b).max.z-cajaDe(a).max.z);
  const muros=ordenar('Muro recto junto al pasadizo del noveno piso');
  const divisorias=ordenar('Division transversal del noveno piso');
  const accesos=ordenar('Acceso al noveno piso de Torre C desde el pasillo');
  for(const [i,divisoria] of divisorias.entries()){
    distribuirAulaC9(nivel,muros[i+1],divisoria,accesos[i],i>0);
  }
}

function distribuirAulaC9(nivel,muro,divisoria,acceso,centrarDivision){
  const frente=cajaDe(muro);
  const division=cajaDe(divisoria);
  const x=frente.min.x,z=division.min.z,espesor=frente.max.x-x;
  const largo=z-frente.min.z,fondo=1.8,piezas=new T.Group();
  const paño=cajaDe(acceso.children[0]);
  function tabique(x1,x2,z1,z2){
    bloque(piezas,{x:(x1+x2)/2,y:(frente.min.y+frente.max.y)/2,z:(z1+z2)/2,
      ancho:x2-x1,alto:frente.max.y-frente.min.y,fondo:z2-z1,material:muro.material})
      .name='Tabique entre accesos de C9';
  }
  for(const [izq,der] of [[0,.33],[.51,.82]]){
    const desde=z-largo*der,hasta=z-largo*izq;
    const interior=izq===0?paño.min.x:x-fondo;
    const exterior=izq===0?paño.max.x:interior+espesor;
    if(izq===0){
      const dintel=cajaDe(acceso.children.find(o=>o.material===acceso.children[0].material
        &&cajaDe(o).min.y>frente.min.y+.1));
      const fin=cajaDe(acceso).max.z;
      const retorno=nivel.getObjectsByProperty('name','Retorno del entrante del noveno piso')
        .map(cajaDe).find(b=>Math.abs(b.max.z-fin)<.01);
      const inicioLibre=desde+espesor,finLibre=retorno.min.z;
      const anchoPuerta=dintel.max.z-dintel.min.z;
      const margen=(finLibre-inicioLibre-2*anchoPuerta)/3;
      const anchoDivision=division.max.z-division.min.z;
      const inicioDivision=centrarDivision?(inicioLibre+finLibre-anchoDivision)/2:division.min.z;
      const finDivision=inicioDivision+anchoDivision;
      tabique(division.min.x,paño.max.x,inicioDivision,finDivision);
      for(const [a,b,eje,nombre] of [
        [desde,inicioDivision,inicioLibre+margen+anchoPuerta/2,'Puerta azul del hueco de C9'],
        [finDivision,fin,finLibre-margen-anchoPuerta/2,acceso.name]
      ]){
        const centro=(a+b)/2;
        const puerta=paredConPuerta(piezas,{x:(interior+exterior)/2,z:centro,puertaCentro:eje-centro,
          rotacion:-Math.PI/2,largo:b-a,baseY:frente.min.y,alto:frente.max.y-frente.min.y,
          espesor:exterior-interior,anchoPuerta,altoPuerta:dintel.min.y-frente.min.y,
          colorMuro:muro.material.color,colorPuerta:'#104da5',colorMarco:'#24477d',
          interactiva:true,visorVertical:true,manijaPalanca:true});
        puerta.name=nombre;
        puerta.children.find(o=>o.userData.puertaInteractiva).userData.anguloAbierto=-Math.PI/2;
      }
      acceso.removeFromParent();
    }else tabique(interior,exterior,desde,hasta);
    tabique(exterior,x,desde,desde+espesor);
    if(izq>0)tabique(exterior,x,hasta-espesor,hasta);
  }
  const finHueco=z-largo*.33;
  tabique(x,frente.max.x,frente.min.z,finHueco+espesor);
  muro.removeFromParent();
  divisoria.removeFromParent();
  // Prolongar el entrante en ambos acabados para compartir una sola arista.
  const ejeAnterior=(division.min.z+division.max.z)/2;
  for(const nombre of ['Espacio abierto de Torre C','Suelo del pasadizo junto a las aulas']){
    const suelo=nivel.getObjectByName(nombre),geo=suelo.geometry.clone(),pos=geo.attributes.position;
    const p=new T.Vector3();
    for(let i=0;i<pos.count;i++){
      suelo.localToWorld(p.fromBufferAttribute(pos,i));
      if(Math.abs(p.z-ejeAnterior)>.001)continue;
      p.z=finHueco+espesor/2;
      suelo.worldToLocal(p);
      pos.setXYZ(i,p.x,p.y,p.z);
    }
    geo.computeBoundingBox();geo.computeBoundingSphere();
    suelo.geometry=geo;
  }
  nivel.attach(piezas);
}

function cerrarBordePasillo(nivel,losa,puente,acabado,metal,finPasillo){
  const borde=cajaDe(losa);
  const pasos=puente.children.map(tramo=>{
    const [izquierdo,derecho]=tramo.getObjectsByProperty('name','Pretil del puente B-C')
      .map(cajaDe).sort((a,b)=>a.min.z-b.min.z);
    return {min:izquierdo.max,max:derecho.min};
  }).sort((a,b)=>a.min.z-b.min.z);
  const x=borde.max.x-.08,y=borde.max.y;
  const muros=new T.Group();
  muros.name='Muros bajos del pasillo exterior';
  const limites=[borde.min.z,...pasos.flatMap(paso=>[paso.min.z,paso.max.z]),finPasillo];
  for(let j=0;j<limites.length;j+=2){
    const desde=limites[j],hasta=limites[j+1];
    const largo=hasta-desde;
    if(largo<=0)continue;
    const z=(desde+hasta)/2;
    bloque(muros,{x,y:y+.47,z,ancho:.16,alto:.94,fondo:largo,material:acabado}).name='Pretil del pasillo';
    const vanos=Math.ceil(largo/2);
    for(let i=0;i<=vanos;i++){
      bloque(muros,{x,y:y+1.05,z:desde+.08+i*(largo-.16)/vanos,ancho:.045,alto:.22,fondo:.045,material:metal});
    }
    bloque(muros,{x,y:y+1.19,z,ancho:.09,alto:.06,fondo:largo,material:metal}).name='Pasamanos del pasillo';
  }
  nivel.attach(muros);
}

function nivelarRemateAzoteaC(nivel){
  const referencia=cajaDe(nivel.getObjectByName('Viga delantera del piso 11'));
  const viga=nivel.getObjectByName('Viga sobre las columnas del piso 11');
  const columnas=nivel.getObjectsByProperty('name','Columna sobre el pretil del piso 11');
  for(const pieza of [viga,...columnas]){
    const limites=cajaDe(pieza);
    if(pieza===viga){
      limites.min.z=referencia.min.z;
      limites.max.z=referencia.max.z;
      limites.min.y=referencia.min.y;
      limites.max.y=referencia.max.y;
    }else limites.max.y=referencia.min.y;
    const centro=limites.getCenter(new T.Vector3()),medida=limites.getSize(new T.Vector3());
    const nueva=bloque(new T.Group(),{x:centro.x,y:centro.y,z:centro.z,
      ancho:medida.x,alto:medida.y,fondo:medida.z,material:pieza.material});
    nueva.name=pieza.name;
    pieza.parent.attach(nueva);
    pieza.removeFromParent();
  }
}

function colocarEquiposAzoteaA(nivel,modelo,espacioLibre){
  nivel.updateWorldMatrix(true,true);
  const suelo=cajaDe(nivel.getObjectByName('Espacio abierto de Torre A'));
  const cubierta=cajaDe(nivel.getObjectByName('Techo blanco de la escalera y los dos ambientes posteriores de Torre A'));
  const oeste=cajaDe(nivel.getObjectByName('Viga delantera del piso 11')).max.x;
  const este=cajaDe(nivel.getObjectByName('Pretil lateral del piso 11')).min.x;
  const inicio=Math.max(suelo.min.z,cubierta.max.z);
  const medida=cajaDe(modelo).getSize(new T.Vector3());
  const pasoZ=Math.min(medida.z+espacioLibre,(suelo.max.z-inicio)/13);
  const escala=modelo.getWorldScale(new T.Vector3());
  const grupo=new T.Group();
  grupo.name='Equipos de la azotea de Torre A';
  grupo.position.set((oeste+este)/2,suelo.max.y,(inicio+suelo.max.z)/2);
  for(const lado of [-1,1]){
    for(let i=0;i<13;i++){
      const equipo=modelo.clone();
      equipo.name='Equipo de azotea A-'+(grupo.children.length+1);
      equipo.userData.info={nombre:equipo.name,torre:'A',descripcion:'Módulo técnico de la azotea.'};
      equipo.scale.copy(escala);
      equipo.position.set(lado*(medida.x+espacioLibre)/2,0,(i-6)*pasoZ);
      grupo.add(equipo);
    }
  }
  nivel.attach(grupo);
}

// Las dos torres ya tienen sus transformaciones definitivas en el campus.
// El reflejo se aplica en coordenadas de mundo para conservar todas las medidas.
export function replicarPisosA(campus,torreA,referencias,seleccionables){
  const base=torreA.getObjectByName('Piso 1 - Torre A');
  const segundo=base.getObjectByName('Piso 2 - Torre A');
  const losa=cajaDe(segundo.getObjectByName('Losa del segundo piso de Torre A'));
  const borde=cajaDe(referencias.niveles.get(2).getObjectByName('Losa principal')).max.x;
  const espejo=new T.Matrix4().makeScale(-1,1,1).setPosition(borde+losa.min.x,0,0);
  const grupo=new T.Group();grupo.name='Torre C · pisos superiores';campus.add(grupo);
  grupo.matrix.copy(campus.matrixWorld).invert().multiply(espejo);
  grupo.matrixAutoUpdate=false;
  const niveles=new Map();
  const referencia=campus.getObjectByName('Puente frente a los elevadores');
  const caras=referencia.getObjectByName('Pretil blanco de la pasarela').material;
  const acabado=Array(6).fill(caras[2]);
  acabado[0]=caras.find(m=>m!==caras[2])??caras[2];
  const metal=referencia.getObjectByName('Pasamanos de la pasarela').material;
  function copiar(original){
    const copia=original.clone();
    original.matrixWorld.decompose(copia.position,copia.quaternion,copia.scale);
    copia.updateMatrix();
    copia.traverse(o=>{
      o.name=nombreC(o.name);
      if(o.userData.grupoPuertas)o.userData.grupoPuertas='C/'+o.userData.grupoPuertas;
      const info=o.userData.info;
      if(info){
        for(const campo of ['nombre','descripcion','tipo'])if(info[campo])info[campo]=nombreC(info[campo]);
        info.torre='C';info.id=info.id?.replace(/^a-/,'c-');
        if(o.isMesh){
          // La selección ilumina solo el ambiente de la torre elegida.
          o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();
          seleccionables.push(o);
        }
      }
    });
    grupo.add(copia);return copia;
  }
  // El canto de la columna comparte el plano exterior de los pretiles.
  const paredFrontal=campus.getObjectByName('Pared frontal delgada - Torre A');
  const caraFrontal=cajaDe(paredFrontal).min.z;
  const remate=cajaDe(segundo.getObjectByName('Remate frontal junto al pasadizo')).applyMatrix4(espejo);
  const espesorColumna=borde-remate.max.x;
  const finPasillo=remate.min.z;
  let cimaColumna=losa.max.y;
  for(const [n,ref] of referencias.niveles){
    const origen=({3:2,5:4,6:4,8:9,9:8})[n]??n;
    const nivel=copiar(base.getObjectByName('Piso '+origen+' - Torre A'));
    nivel.userData.piso=n;niveles.set(n,nivel);
    if(origen===4)igualarAulasC4(nivel);
    if(n===7)abrirPlantaC7(nivel,caraFrontal);
    if(n===10){
      nivel.updateWorldMatrix(true,true);
      const muros=nivel.getObjectsByProperty('name','Muro junto al pasadizo del décimo piso');
      const muro=muros.sort((a,b)=>cajaDe(a).min.z-cajaDe(b).min.z)[0];
      const frente=cajaDe(muro),centro=frente.getCenter(new T.Vector3());
      const fondo=(frente.max.z-frente.min.z)*.43;
      const ancho=fondo*.75;
      const columna=bloque(new T.Group(),{x:frente.min.x-ancho/2,y:centro.y,z:centro.z,
        ancho,fondo,alto:frente.max.y-frente.min.y,material:muro.material});
      columna.name='Columna interior entre los accesos del décimo piso';
      nivel.attach(columna);
    }
    if(origen===9){
      nivel.updateWorldMatrix(true,true);
      crearTabiquesC9(nivel);
      const extremo=nivel.getObjectByName('Retorno del muro del noveno piso');
      const canto=cajaDe(extremo);
      const fachada=cajaDe(nivel.getObjectByName('Espacio abierto de Torre C')).min.x;
      const cierre=bloque(new T.Group(),{x:(fachada+canto.min.x)/2,y:(canto.min.y+canto.max.y)/2,
        z:(canto.min.z+canto.max.z)/2,ancho:canto.min.x-fachada,alto:canto.max.y-canto.min.y,
        fondo:canto.max.z-canto.min.z,material:extremo.material});
      cierre.name='Cierre del tabique junto a la escalera de C9';
      extremo.parent.attach(cierre);
      const muro=nivel.getObjectByName('Muro recto junto al pasadizo del noveno piso');
      const frente=cajaDe(muro),lado=1.2;
      const retorno=cajaDe(nivel.getObjectByName('Retorno del entrante del noveno piso'));
      const columna=bloque(new T.Group(),{x:frente.min.x-lado/2,z:retorno.max.z+1.7+lado/2,
        y:(frente.min.y+frente.max.y)/2,ancho:lado,fondo:lado,alto:frente.max.y-frente.min.y,
        material:muro.material});
      columna.name='Columna junto al primer acceso del noveno piso';
      nivel.attach(columna);
      const vecino=nivel.getObjectByName('Acceso al noveno piso de Torre C desde el pasillo');
      const dintel=cajaDe(vecino.children.find(o=>o.material===vecino.children[0].material
        &&cajaDe(o).min.y>frente.min.y+.1));
      const largo=frente.max.z-frente.min.z;
      const puerta=paredConPuerta(new T.Group(),{x:(frente.min.x+frente.max.x)/2,z:(frente.min.z+frente.max.z)/2,
        baseY:frente.min.y,alto:frente.max.y-frente.min.y,espesor:frente.max.x-frente.min.x,largo,
        rotacion:-Math.PI/2,puertaCentro:largo*.08,anchoPuerta:dintel.max.z-dintel.min.z,
        altoPuerta:dintel.min.y-frente.min.y,colorMuro:muro.material.color,colorMarco:'#24477d',
        colorPuerta:'#104da5',interactiva:true,visorVertical:true,manijaPalanca:true});
      puerta.name='Puerta de aula junto a la columna de C9';
      puerta.children.find(o=>o.userData.puertaInteractiva).userData.anguloAbierto=-Math.PI/2;
      muro.parent.attach(puerta);
      muro.removeFromParent();
    }
    if(n===2||n===3){
      nivel.updateWorldMatrix(true,true);
      editarEntranteC2(nivel);
    }
    if(n!==origen){
      nivel.position.y+=(n-origen)*entrepisoA;
      nivel.name='Piso '+n+' - Torre C';
      const numeroAula=new RegExp('\\b([Cc])-'+origen+'(?=\\d{2}\\b)','g');
      const ordinalPrevio={2:/segundo piso/gi,4:/cuarto piso/gi,8:/octavo piso/gi,9:/noveno piso/gi}[origen];
      const ordinal={3:'tercer piso',5:'quinto piso',6:'sexto piso',8:'octavo piso',9:'noveno piso'}[n];
      const codigoPlanta=new RegExp('\\bC'+origen+'\\b','g');
      const renombrar=texto=>texto.replace(numeroAula,'$1-'+n).replace(codigoPlanta,'C'+n)
        .replace('planta-abierta-'+origen,'planta-abierta-'+n)
        .replace(ordinalPrevio,s=>s[0]===s[0].toUpperCase()?ordinal[0].toUpperCase()+ordinal.slice(1):ordinal);
      nivel.traverse(o=>{
        o.name=renombrar(o.name);
        if(o.userData.grupoPuertas)o.userData.grupoPuertas=o.parent.uuid;
        const info=o.userData.info;
        if(info)for(const campo of ['id','nombre','tipo','descripcion']){
          if(info[campo])info[campo]=renombrar(info[campo]);
        }
      });
    }
    // Los puentes llegan a B en coordenadas del campus, fuera del reflejo.
    const puente=ref.getObjectByName('Puente B-C · Piso '+n);
    nivel.attach(puente);
    nivel.updateWorldMatrix(true,true);
    const suelo=nivel.children.find(o=>o.name.startsWith('Losa del '));
    if(n===11){
      nivelarRemateAzoteaC(nivel);
      const equipos=ref.userData.equipos;
      // Usar medidas de mundo después de la compactación longitudinal del campus.
      const columnas=[...new Set(equipos.children.map(e=>e.position.x))].sort((a,b)=>a-b);
      const filas=[...new Set(equipos.children.map(e=>e.position.z))].sort((a,b)=>a-b);
      // Conservar el centro de las ocho filas originales al extender la hilera superior.
      const huellaOriginal=new T.Box3();
      for(const equipo of equipos.children){
        if(equipo.position.z<filas.at(-1))huellaOriginal.union(cajaDe(equipo));
      }
      const centro=huellaOriginal.getCenter(new T.Vector3());
      const medida=cajaDe(equipos.children[0]).getSize(new T.Vector3());
      const escala=equipos.getWorldScale(new T.Vector3());
      const pasoX=(columnas[1]-columnas[0])*Math.abs(escala.x);
      const espacioLibre=pasoX-medida.x;
      colocarEquiposAzoteaA(base.getObjectByName('Piso 11 - Torre A'),equipos.children[0],espacioLibre);
      for(const equipo of equipos.children){
        const fila=filas.indexOf(equipo.position.z);
        const posicion=equipo.getWorldPosition(new T.Vector3());
        posicion.z=centro.z+(fila-(filas.length-2)/2)*(medida.z+espacioLibre);
        if(fila>=filas.length-4)posicion.z+=medida.z+espacioLibre;
        equipo.position.copy(equipos.worldToLocal(posicion));
      }
      const pavimento=nivel.getObjectByName('Espacio abierto de Torre C');
      const huella=cajaDe(equipos);
      const izquierda=cajaDe(nivel.getObjectByName('Pretil lateral del piso 11')).max.x;
      const derecha=cajaDe(nivel.getObjectByName('Viga delantera del piso 11')).min.x;
      const apoyo=equipos.getWorldPosition(new T.Vector3());
      apoyo.x+=(izquierda+derecha-huella.min.x-huella.max.x)/2;
      apoyo.y+=cajaDe(pavimento).max.y-huella.min.y;
      nivel.attach(equipos);
      equipos.position.copy(nivel.worldToLocal(apoyo));
    }
    cerrarBordePasillo(nivel,suelo,puente,acabado,metal,finPasillo);
    cimaColumna=Math.max(cimaColumna,cajaDe(suelo).max.y+1.22);
  }
  const columna=bloque(new T.Group(),{x:borde-espesorColumna/2,y:(losa.min.y+cimaColumna)/2,
    z:(finPasillo+caraFrontal)/2,ancho:espesorColumna,alto:cimaColumna-losa.min.y,
    fondo:caraFrontal-finPasillo,material:acabado[0]});
  columna.name='Columna del encuentro frontal del pasillo C';
  grupo.attach(columna);
  // Escalera continua, fachadas y remates que A guarda fuera de cada planta.
  const frente=campus.getObjectByName('Frente de la Torre A');
  const cajaFrontal=new T.Box3();
  for(const pieza of frente.children){
    if(pieza.isMesh&&cajaDe(pieza).max.y>losa.max.y+.01)cajaFrontal.union(cajaDe(pieza));
  }
  const invertirFrente=new T.Matrix4().makeScale(-1,1,1).setPosition(cajaFrontal.min.x+cajaFrontal.max.x,0,0);
  function superior(o){
    if(/^Piso \d+ - Torre A$/.test(o.name))return;
    if(o.name==='Escalera de nueve escalones junto a la puerta azul'){
      // C1 aporta la escalera completa hasta el giro de C2.
      for(const pieza of o.children)if(!pieza.userData.enlacePrimerPiso)superior(pieza);
      return;
    }
    if(o.isMesh){
      const caja=cajaDe(o);
      if(caja.max.y<=losa.max.y+.01)return;
      const copia=copiar(o);
      if(o.parent===frente)copia.applyMatrix4(invertirFrente);
      if(caja.min.y<losa.min.y){
        const geo=o.geometry.clone(),pos=geo.attributes.position;
        const inv=o.matrixWorld.clone().invert(),p=new T.Vector3();
        for(let i=0;i<pos.count;i++){
          p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
          if(p.y>=losa.min.y)continue;
          p.y=losa.min.y;p.applyMatrix4(inv);pos.setXYZ(i,p.x,p.y,p.z);
        }
        geo.computeBoundingBox();geo.computeBoundingSphere();copia.geometry=geo;
      }
    }else for(const hijo of o.children)superior(hijo);
  }
  for(const o of [...base.children,...frente.children])superior(o);
  referencias.grupo.removeFromParent();
  grupo.updateWorldMatrix(true,true);
  // El frente de C1 se construye antes de reflejar los pisos superiores.
  // Tomar los dos salientes definitivos para alinear también el entrante entre ellos.
  const plantaBaja=campus.getObjectByName('Piso 1 - Torre C');
  const huellaColumna=cajaDe(columna);
  const apoyo=bloque(new T.Group(),{
    x:(huellaColumna.min.x+huellaColumna.max.x)/2,z:(huellaColumna.min.z+huellaColumna.max.z)/2,
    y:(COTA_PAVIMENTO_BC+huellaColumna.min.y)/2,alto:huellaColumna.min.y-COTA_PAVIMENTO_BC,
    ancho:huellaColumna.max.x-huellaColumna.min.x,fondo:huellaColumna.max.z-huellaColumna.min.z,
    material:columna.material
  });
  apoyo.name='Columna lateral del primer piso junto a la cafetería';
  plantaBaja.attach(apoyo);
  const izquierdo=cajaDe(grupo.getObjectByName('Paño saliente izquierdo de la fachada frontal de Torre C'));
  const derecho=cajaDe(grupo.getObjectByName('Paño saliente derecho de la fachada frontal de Torre C'));
  const respaldo=cajaDe(grupo.getObjectByName('Pared frontal delgada - Torre C'));
  function ajustarCaja(objeto,destino){
    const actual=cajaDe(objeto);
    const escala=destino.getSize(new T.Vector3()).divide(actual.getSize(new T.Vector3()));
    const ajuste=new T.Matrix4().makeScale(escala.x,escala.y,escala.z)
      .setPosition(destino.min.clone().sub(actual.min.multiply(escala)));
    const padre=objeto.parent.matrixWorld;
    objeto.applyMatrix4(padre.clone().invert().multiply(ajuste).multiply(padre));
    objeto.updateWorldMatrix(false,true);
  }
  const traseroIzq=cajaDe(grupo.getObjectByName('Paño saliente este de la fachada trasera de Torre C'));
  const cercoFrontal=campus.getObjectByName('Cerco frontal entre las torres C y B');
  const cierreFrontal=cajaDe(cercoFrontal);
  cierreFrontal.min.x=derecho.max.x;
  ajustarCaja(cercoFrontal,cierreFrontal);
  const traseroDer=cajaDe(grupo.getObjectByName('Paño saliente oeste de la fachada trasera de Torre C'));
  const fondoHueco=cajaDe(grupo.getObjectByName('Lateral superior del Tópico junto al jardín'));
  const centroFrente=(izquierdo.max.z+traseroDer.min.z)/2;
  const testeros=plantaBaja.getObjectsByProperty('name','Paño del testero · planta baja C');
  const bajos=testeros
    .filter(o=>cajaDe(o).min.z>centroFrente).sort((a,b)=>cajaDe(a).min.x-cajaDe(b).min.x);
  const centro=respaldo.clone();
  centro.min.x=izquierdo.max.x;
  centro.max.x=derecho.min.x;
  for(const [i,superior] of [izquierdo,centro,derecho].entries()){
    const destino=superior.clone();
    destino.min.z=respaldo.min.z;
    destino.max.y=superior.min.y;
    destino.min.y=cajaDe(bajos[i]).min.y;
    ajustarCaja(bajos[i],destino);
  }
  const traseros=testeros.filter(o=>cajaDe(o).max.z<centroFrente);
  const tramos=new Map();
  for(const pieza of traseros){
    const id=pieza.userData.tramoTestero;
    if(!tramos.has(id))tramos.set(id,new T.Box3());
    tramos.get(id).expandByObject(pieza,true);
  }
  const orden=[...tramos.keys()].sort((a,b)=>tramos.get(a).min.x-tramos.get(b).min.x);
  const hueco=fondoHueco.clone();
  hueco.min.x=traseroIzq.max.x;hueco.max.x=traseroDer.min.x;
  const superiores=[traseroIzq,hueco,traseroDer];
  for(const pieza of traseros){
    const tramo=tramos.get(pieza.userData.tramoTestero);
    const superior=superiores[orden.indexOf(pieza.userData.tramoTestero)];
    const destino=cajaDe(pieza);
    // Ajustar sólo los extremos compartidos; la abertura de la celosía queda en su sitio.
    if(Math.abs(destino.min.x-tramo.min.x)<.00001)destino.min.x=superior.min.x;
    if(Math.abs(destino.max.x-tramo.max.x)<.00001)destino.max.x=superior.max.x;
    if(Math.abs(destino.max.y-tramo.max.y)<.00001)destino.max.y=superior.min.y;
    destino.min.z=superior.min.z;destino.max.z=fondoHueco.max.z;
    ajustarCaja(pieza,destino);
  }
  // El cierre interior y la cubierta de servicios deben quedar detrás del entrante.
  const servicios=plantaBaja.getObjectByName('Ampliación de ambientes de servicio');
  const cubiertaServicios=plantaBaja.getObjectByName('Cubierta de los ambientes ampliados');
  for(const pieza of [servicios.getObjectByName('Testero cerrado'),...cubiertaServicios.children]){
    const destino=cajaDe(pieza);
    if(destino.max.x<=hueco.min.x||destino.min.x>=hueco.max.x||
      destino.min.z>=hueco.min.z||destino.max.z<=hueco.min.z)continue;
    destino.min.z=hueco.min.z+.001;
    ajustarCaja(pieza,destino);
  }
  for(const nombre of ['Ampliación del comedor','Cubierta del comedor ampliado']){
    const extremo=plantaBaja.getObjectByName(nombre);
    const destino=cajaDe(extremo);
    destino.min.x=izquierdo.min.x;
    ajustarCaja(extremo,destino);
  }
  return {grupo,niveles,cubierta:grupo.getObjectByName('Techo blanco de la escalera y los dos ambientes posteriores de Torre C'),
    mostrar(piso=null){grupo.visible=true;for(const [n,g] of niveles)g.visible=piso===null||piso===n;},
    ocultar(){grupo.visible=false;}};
}
