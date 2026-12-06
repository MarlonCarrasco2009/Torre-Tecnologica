import * as THREE from 'three';
import {crearIndicadoresElevadores} from './indicador-elevador.js';
import {ReflectorLocal} from '../vendor/ReflectorLocal.js';
import {CONFIG,entrepisoA} from './config.js';
import {bloque,placa,paredConPuerta} from './geometria.js';
import {jardinContorno} from './exteriores.js';

export const PISOS_ELEVADOR=11;
export const ENSANCHE_POR_FILA=1.4;
export const acabadoFranjasElevadores=new THREE.MeshStandardMaterial({color:'#353238',roughness:.84});
acabadoFranjasElevadores.userData.ceramicaOscura=true;

export function embaldosarPisosOscuros(campus){
  const mapaOscuro=texturaLoseta('#353238','#65616a',3);
  const esBaldosa=m=>m.userData.ceramicaOscura;
  const lado=1.2,punto=new THREE.Vector3(),normal=new THREE.Vector3();
  campus.traverse(malla=>{
    if(!malla.isMesh)return;
    const multiple=Array.isArray(malla.material);
    const materiales=multiple?malla.material:[malla.material];
    if(!materiales.some(esBaldosa))return;
    const geo=malla.geometry.clone(),{position,uv}=geo.attributes;
    const matrizNormal=new THREE.Matrix3().getNormalMatrix(malla.matrixWorld);
    const grupos=multiple?geo.groups:[{start:0,count:geo.index?.count??position.count,materialIndex:0}];
    for(const grupo of grupos){
      const material=materiales[grupo.materialIndex];
      if(!esBaldosa(material))continue;
      material.map=mapaOscuro;material.color.set(0xffffff);
      for(let j=grupo.start;j<grupo.start+grupo.count;j++){
        const i=geo.index?geo.index.getX(j):j;
        normal.fromBufferAttribute(geo.attributes.normal,i).applyNormalMatrix(matrizNormal);
        if(normal.y>.9){
          punto.fromBufferAttribute(position,i).applyMatrix4(malla.matrixWorld);
          uv.setXY(i,punto.x/lado,punto.z/lado);
        }else uv.setXY(i,.5,.5);
      }
    }
    malla.geometry=geo;
  });
}
const colorPared='#40444c';
const anchoCabina=2.65;
const acabadoPuertaAzul={anchoPuerta:.98,altoPuerta:2.2,colorMuro:'#f1efe9',
  colorMarco:'#102748',colorPuerta:'#152f59',colorTirador:'#c5cbd0',interactiva:true};
const espesorDescanso=.26;
const blancoVestibulo=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.86});
const base=CONFIG.baseY+.085;
export function cotaPiso(piso){
  if(piso===1)return base;
  const detallados=Math.min(piso,PISOS_ELEVADOR)-2;
  return base+CONFIG.alturaSegundoPisoB+detallados*entrepisoA+Math.max(0,piso-PISOS_ELEVADOR)*CONFIG.altoPiso;
}

function vidrioFijo(grupo,x,z,ancho,alto,rotacion=0,colorMarco='#121820'){
  const marco=new THREE.Group();marco.position.set(x,0,z);marco.rotation.y=rotacion;grupo.add(marco);
  const vidrio=new THREE.MeshStandardMaterial({color:'#80c4df',transparent:true,opacity:.32,roughness:.15,depthWrite:false});
  bloque(marco,{y:alto/2,ancho,alto,fondo:.065,material:vidrio,sombra:false});
  for(const lado of [-1,1])bloque(marco,{x:lado*ancho/2,y:alto/2,ancho:.085,alto,fondo:.12,color:colorMarco});
  for(const y of [.04,alto])bloque(marco,{y,ancho,alto:.085,fondo:.12,color:colorMarco});
  return marco;
}

function entradaDoble(grupo,{x,z,largo,alto,fachada=false}){
  const paredDoble=new THREE.Group();paredDoble.name='Entrada de vidrio con dos hojas hacia dentro';
  paredDoble.position.set(x,0,z);paredDoble.rotation.y=fachada?-Math.PI/2:Math.PI/2;grupo.add(paredDoble);
  const centro=fachada?0:-.9,anchoVano=fachada?2.9:2.6,altoPuerta=fachada?2.95:2.65,hojaAncho=anchoVano/2;
  const izquierda=centro-anchoVano/2,derecha=centro+anchoVano/2;
  for(const [inicio,fin] of [[-largo/2,izquierda],[derecha,largo/2]]){
    if(!fachada){
      vidrioFijo(paredDoble,(inicio+fin)/2,0,fin-inicio,alto,0,'#808c89');
      continue;
    }
    const lado=inicio<izquierda?-1:1,lateral=.42;
    const ejeVidrio=centro+lado*(hojaAncho+lateral/2);
    vidrioFijo(paredDoble,ejeVidrio,0,lateral,alto);
    bloque(paredDoble,{x:ejeVidrio,y:1.38,ancho:lateral-.08,alto:.42,fondo:.07,color:'#b6c6c5'});
    const anchoMuro=fin-inicio-lateral,ejeMuro=ejeVidrio+lado*(lateral+anchoMuro)/2;
    bloque(paredDoble,{x:ejeMuro,y:alto/2,ancho:anchoMuro,alto,fondo:.3,color:colorPared});

    bloque(paredDoble,{x:centro+lado*hojaAncho,y:altoPuerta/2,z:.07,ancho:.09,alto:altoPuerta,fondo:.16,color:'#bdbfba'});
  }
  const superior=new THREE.Group();superior.position.y=altoPuerta;paredDoble.add(superior);
  vidrioFijo(superior,centro,0,anchoVano,alto-altoPuerta,0,'#808c89');
  if(fachada){
    bloque(paredDoble,{y:altoPuerta,z:.07,ancho:anchoVano+.09,alto:.1,fondo:.16,color:'#bdbfba'});
    rotulo(paredDoble,'SALIDA',centro,altoPuerta+.25,.09,0,'#104f36','#a9ffbd');
    const gabineteX=derecha+1.48;
    bloque(paredDoble,{x:gabineteX,y:1.22,z:.26,ancho:.55,alto:.74,fondo:.24,color:'#ad2330'}).name='Gabinete contra incendios';
    bloque(paredDoble,{x:gabineteX,y:1.22,z:.387,ancho:.38,alto:.56,fondo:.02,color:'#602d33'});
    bloque(paredDoble,{x:gabineteX,y:1.21,z:.406,ancho:.16,alto:.36,fondo:.025,color:'#d3443f'});
    bloque(paredDoble,{x:gabineteX,y:2.08,z:.16,ancho:.22,alto:.28,fondo:.02,color:'#eee8dc'});
    bloque(paredDoble,{x:gabineteX,y:2.08,z:.175,ancho:.08,alto:.15,fondo:.012,color:'#b73436'});
  }
  const vidrio=new THREE.MeshStandardMaterial({color:'#8acbdf',transparent:true,opacity:.42,
    roughness:.16,metalness:.08,depthWrite:false});
  for(const lado of [-1,1]){
    const hoja=new THREE.Group(),sentido=-lado;
    hoja.name=`Hoja ${lado<0?'izquierda':'derecha'} de entrada doble`;
    hoja.position.x=centro+lado*hojaAncho;
    Object.assign(hoja.userData,{puerta:true,puertaInteractiva:fachada,abierta:true,
      anguloAbierto:sentido*Math.PI/2,colisionDinamica:true,grupoPuertas:paredDoble.uuid});
    hoja.rotation.y=hoja.userData.anguloAbierto;
    paredDoble.add(hoja);
    bloque(hoja,{x:sentido*hojaAncho/2,y:altoPuerta/2,ancho:hojaAncho-.08,
      alto:altoPuerta-.08,fondo:.065,material:vidrio});
    for(const borde of [.035,hojaAncho-.035])bloque(hoja,{x:sentido*borde,y:altoPuerta/2,
      ancho:.07,alto:altoPuerta,fondo:.12,color:'#808c89'});
    for(const y of [.035,altoPuerta-.035])bloque(hoja,{x:sentido*hojaAncho/2,y,
      ancho:hojaAncho,alto:.07,fondo:.12,color:'#808c89'});
    for(const cara of [-1,1])bloque(hoja,{x:sentido*(hojaAncho-.18),y:1.25,z:cara*.12,
      ancho:.055,alto:.55,fondo:.065,color:'#808c89'});
  }
}

function rotulo(grupo,texto,x,y,z,rotacion=0,fondo='#101c28',color='#a6f2ff'){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=96;
  const ctx=canvas.getContext('2d');ctx.fillStyle=fondo;ctx.fillRect(0,0,256,96);
  ctx.fillStyle=color;ctx.font='bold 40px Arial';ctx.textAlign='center';ctx.fillText(texto,128,64);
  const mapa=new THREE.CanvasTexture(canvas);mapa.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(.95,.36),new THREE.MeshBasicMaterial({map:mapa}));
  m.position.set(x,y,z);m.rotation.y=rotacion;m.userData.sinColision=true;grupo.add(m);
  return m;
}

// Mirando desde Torre A hacia Torre C: cuatro puertas a la izquierda (+Z)
// y dos a la derecha (-Z), según el avance del compañero.
export const DISTRIBUCION_ELEVADORES={derecha:2,izquierda:4};

function texturaLoseta(color,colorJunta,junta){
  const loseta=document.createElement('canvas');loseta.width=loseta.height=256;
  const ctx=loseta.getContext('2d');

  ctx.fillStyle=color;ctx.fillRect(0,0,256,256);
  ctx.fillStyle=colorJunta;
  ctx.fillRect(0,0,junta,256);ctx.fillRect(0,0,256,junta);
  const textura=new THREE.CanvasTexture(loseta);
  textura.wrapS=textura.wrapT=THREE.RepeatWrapping;
  textura.colorSpace=THREE.SRGBColorSpace;
  textura.anisotropy=8;
  return textura;
}

export function materialLosetasElevadores(ancho,fondo,color='#e8e5df',colorJunta='#b4b0aa'){
  const textura=texturaLoseta(color,colorJunta,2);
  textura.repeat.set(ancho/.85,fondo/.85);
  return new THREE.MeshStandardMaterial({map:textura,roughness:.66});
}

function pisoVestibuloSegundo(grupo,ancho,fondo,ordinal,x=0){
  const banda=.82,centro=fondo-2*banda;
  const material=materialLosetasElevadores(ancho,centro,'#f6f2e9','#cfcac1');
  const suelo=bloque(grupo,{x,y:-.15,ancho,alto:.3,fondo:centro,material});
  suelo.material=[material,material,material,blancoVestibulo,material,material];
  suelo.name=`Losetas claras del vestíbulo del ${ordinal} piso`;
  for(const lado of [-1,1]){
    const caras=Array(6).fill(blancoVestibulo);
    caras[2]=acabadoFranjasElevadores;
    bloque(grupo,{x,z:lado*(centro+banda)/2,y:-.15,ancho,alto:.3,fondo:banda,material:caras})
      .name='Franja de losetas frente a las puertas';
  }
  return suelo;
}

function murosDeHuecosSegundo(grupo,fila,semiancho,zPosterior,baseMuro,alto){
  const {z,frente}=fila[0];
  // Los macizos unen la cara posterior de la fachada con la cara interna del muro de fondo.
  const inicioZ=z+frente*(1.12-.125),finZ=zPosterior+frente*.11;
  const semihueco=anchoCabina/2+.16;
  const hormigon=new THREE.MeshStandardMaterial({color:'#68727a',roughness:.9});
  const remate=new THREE.MeshStandardMaterial({color:'#a5adb0',roughness:.73});
  const blancoPasillo=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.9});
  const espesorRemate=.16;
  // Esta viga enlaza el muro inferior con la losa del pasillo, por delante de las cabinas.
  const bajoLosa=-.3;
  let inicioViga=-semiancho;
  function macizo(izquierda,derecha,desdeZ=inicioZ,hastaZ=finZ,base=baseMuro){
    if(derecha<=izquierda)return;
    const centroZ=(desdeZ+hastaZ)/2,profundidad=Math.abs(hastaZ-desdeZ);
    const x=(izquierda+derecha)/2,ancho=derecha-izquierda;
    const bajoRemate=alto-espesorRemate;
    const caraPasillo=frente<0 && derecha===semiancho;
    const acabado=m=>caraPasillo?[blancoPasillo,m,m,m,m,m]:m;
    bloque(grupo,{x,z:centroZ,y:(base+bajoRemate)/2,ancho,alto:bajoRemate-base,
      fondo:profundidad,material:acabado(hormigon)});
    // El remate sobresale solo hacia los huecos, dentro de la holgura lateral.
    const bordeIzq=izquierda===-semiancho?izquierda:izquierda-.04;
    const bordeDer=derecha===semiancho?derecha:derecha+.04;
    bloque(grupo,{x:(bordeIzq+bordeDer)/2,z:centroZ,y:alto-espesorRemate/2,
      ancho:bordeDer-bordeIzq,alto:espesorRemate,fondo:profundidad,material:acabado(remate)});
  }
  let izquierda=-semiancho,inicioMuroPosterior=-semiancho;
  for(const cabina of fila){
    const derecha=cabina.x-semihueco;
    if(frente>0&&cabina===fila[0]){
      // Recorte escalonado del bloque junto a la puerta azul.
      const ancho=derecha-izquierda;
      const quiebre=inicioZ+(finZ-inicioZ)*.38;
      const bordeFrontal=izquierda+ancho*.40;
      inicioViga=bordeFrontal;
      macizo(bordeFrontal,derecha,inicioZ,quiebre,-espesorDescanso);
      inicioMuroPosterior=izquierda+ancho*.68;
      macizo(inicioMuroPosterior,derecha,quiebre,finZ,-espesorDescanso);
      // Prolongación del descanso a ras del vestíbulo, siguiendo el recorte en L.
      const piedra=new THREE.MeshStandardMaterial({color:'#868c93',roughness:.94});
      for(const [borde,desde,hasta] of [[inicioMuroPosterior,zPosterior,quiebre],
        [bordeFrontal,quiebre,z+frente*1.12]]){
        bloque(grupo,{x:(izquierda+borde)/2,y:-espesorDescanso/2,z:(desde+hasta)/2,
          ancho:borde-izquierda,alto:espesorDescanso,fondo:Math.abs(hasta-desde),material:piedra})
          .name='Prolongación del descanso junto a los elevadores';
      }
      const finLateral=z+frente*1.12;
      bloque(grupo,{x:izquierda,y:alto/2,z:(zPosterior+finLateral)/2,
        ancho:.16,alto,fondo:Math.abs(finLateral-zPosterior),color:'#ffffff'})
        .name='Pared blanca lateral del descanso en L';
    }else macizo(izquierda,derecha);
    izquierda=cabina.x+semihueco;
  }
  // En el extremo opuesto de la fila de dos, el descanso llega hasta el corte recto.
  const finMuro=frente>0?izquierda+(semiancho-izquierda)*.24:semiancho;
  macizo(izquierda,finMuro);
  if(finMuro<semiancho){
    // Encaje milimétrico para que el raycast de pisada también encuentre suelo en la junta.
    const caraVestibulo=z+frente*1.121;
    bloque(grupo,{x:(finMuro+semiancho)/2,y:-espesorDescanso/2,z:(zPosterior+caraVestibulo)/2,
      ancho:semiancho-finMuro,alto:espesorDescanso,fondo:Math.abs(caraVestibulo-zPosterior),
      material:new THREE.MeshStandardMaterial({color:'#868c93',roughness:.94})})
      .name='Descanso junto al último elevador';
    // Continúa el cierre transversal de la escalera hasta la esquina del vestíbulo.
    const finPared=z+frente*1.12;
    bloque(grupo,{x:semiancho,y:alto/2,z:(zPosterior+finPared)/2,
      ancho:.16,alto,fondo:Math.abs(finPared-zPosterior),color:'#ffffff'})
      .name='Prolongación blanca del cierre del descanso';
    const finCierre=semiancho-.08;
    const acceso=paredConPuerta(grupo,{x:(finMuro+finCierre)/2,z:finPared,baseY:0,
      largo:finCierre-finMuro,alto,puertaCentro:-.1,...acabadoPuertaAzul});
    acceso.name='Acceso azul del vestíbulo al descanso';
  }
  const fondoViga=.2,caraFrente=1.12+.25/2;
  bloque(grupo,{x:(inicioViga+finMuro)/2,z:z+frente*(caraFrente-fondoViga/2),y:(baseMuro+bajoLosa)/2,
    ancho:finMuro-inicioViga,alto:bajoLosa-baseMuro,fondo:fondoViga,material:blancoVestibulo});
  return [inicioMuroPosterior,finMuro];
}

export function crearZonaElevadores(padre,{x,z,ancho,fondo}){
  const grupo=new THREE.Group();grupo.name='Área de elevadores';grupo.position.set(x,0,z);padre.add(grupo);
  const a=ancho/2,b=fondo/2,alto=4.1;
  const bordeJardin=b+ENSANCHE_POR_FILA;
  const fondoTotal=fondo+2*ENSANCHE_POR_FILA;
  const acero=new THREE.MeshStandardMaterial({color:'#c3c6bd',metalness:.28,roughness:.34});
  const lienzo=document.createElement('canvas');lienzo.width=256;lienzo.height=512;
  const pincel=lienzo.getContext('2d');
  for(let i=0;i<256;i++){
    const tono=Math.round(180+18*Math.sin(i*.021)+5*Math.sin(i*2.7));
    pincel.fillStyle=`rgb(${tono},${tono+2},${tono})`;pincel.fillRect(i,0,1,512);
  }
  const cepillado=new THREE.CanvasTexture(lienzo);cepillado.colorSpace=THREE.SRGBColorSpace;
  const aceroPuertas=new THREE.MeshStandardMaterial({map:cepillado,metalness:.25,roughness:.34});
  const aceroPulido=new THREE.MeshStandardMaterial({color:'#e5e8ea',metalness:.95,roughness:.14,envMapIntensity:1.5});
  const fondoCabina=2.2+ENSANCHE_POR_FILA;
  const luzTechoVestibulo=new THREE.MeshBasicMaterial({color:'#ffd351',toneMapped:false});
  const difusorSuperior=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9});
  const discoSuperior=new THREE.CylinderGeometry(.14,.14,.03,24);
  const blancoCalido='#ffe4ae';
  const panelLuz=new THREE.PlaneGeometry(.65,1.05);
  const difusor=new THREE.MeshBasicMaterial({color:blancoCalido,toneMapped:false});
  const ceramicaCabina=materialLosetasElevadores(anchoCabina,fondoCabina*CONFIG.escalaLongitudinalCampus,'#f7f7f5','#c9c9c7');

  const cabinas=[];
  for(const [signo,cantidad] of [[-1,DISTRIBUCION_ELEVADORES.derecha],[1,DISTRIBUCION_ELEVADORES.izquierda]]){
    for(let i=0;i<cantidad;i++){
      // Desplaza la primera cabina hacia la segunda, siguiendo la flecha del plano.
      const desplazamientoX=signo===-1&&i===0?3.25:0;
      const cx=-a+(i+.5)*ancho/cantidad+desplazamientoX,cz=signo*(b-1.25),frente=-signo;
      const cabina=new THREE.Group();cabina.name=`Cabina elevador ${cabinas.length+1}`;
      cabina.userData.colisionDinamica=true;
      cabina.position.set(cx,base,cz);grupo.add(cabina);
      const desplazamiento=signo*ENSANCHE_POR_FILA;
      bloque(cabina,{z:desplazamiento/2,y:-.067,ancho:anchoCabina,alto:.14,fondo:fondoCabina,
        material:[acero,acero,ceramicaCabina,acero,acero,acero]}).name='Piso de cerámica blanca de la cabina';
      for(const lado of [-1,1])bloque(cabina,{x:lado*(anchoCabina-.1)/2,z:desplazamiento/2,y:1.42,
        ancho:.1,alto:2.84,fondo:fondoCabina,material:aceroPulido}).name='Lateral de acero pulido de la cabina';
      bloque(cabina,{z:desplazamiento-frente*1.05,y:1.42,ancho:anchoCabina,alto:2.84,fondo:.1,material:acero});
      const techo=bloque(cabina,{z:desplazamiento/2,y:2.9,ancho:anchoCabina,alto:.12,fondo:2.2+ENSANCHE_POR_FILA,color:'#d9dad3'});
      const plafon=new THREE.Mesh(panelLuz,difusor);
      plafon.name='Plafón cálido de la cabina';
      plafon.rotation.x=Math.PI/2;
      plafon.position.set(0,2.835,techo.position.z);
      plafon.userData.sinColision=true;
      cabina.add(plafon);
      const luz=new THREE.PointLight(blancoCalido,5,3.6,2);
      luz.name='Luz interior de la cabina';
      luz.position.set(0,2.69,techo.position.z);
      cabina.add(luz);
      bloque(cabina,{z:desplazamiento-frente*.98,y:1.05,ancho:2.25,alto:.06,fondo:.08,material:acero});
      const espejo=new ReflectorLocal(new THREE.PlaneGeometry(2.05,1.38),
        {color:0xf4f6f7,textureWidth:768,textureHeight:512});
      espejo.name='Espejo de la cabina';
      espejo.position.set(0,1.92,desplazamiento-frente*.99);
      espejo.rotation.y=frente>0?0:Math.PI;
      espejo.userData.sinColision=true;
      cabina.add(espejo);
      cabinas.push({id:cabinas.length+1,x:cx,z:cz,frente,grupo:cabina,techo,piso:1,lado:signo<0?'derecha':'izquierda'});
    }
  }
  const niveles=new Map();
  const indicadores=crearIndicadoresElevadores(cabinas.length);
  function crearNivel(piso){
    if(niveles.has(piso))return niveles.get(piso);
    const g=new THREE.Group();g.name=`Vestíbulo de elevadores - Piso ${piso}`;g.position.y=cotaPiso(piso);grupo.add(g);
    const detallado=piso>=2&&piso<=PISOS_ELEVADOR;
    const ordinal=['segundo','tercer','cuarto','quinto','sexto','séptimo','octavo','noveno','décimo','undécimo'][piso-2];
    const portalDetallado=piso===1||detallado;
    const colorFrente=detallado?'#ffffff':colorPared;
    const fondoPasillo=fondo-2*2.37;
    const extensionVidrio=piso===1?1.5:0;
    const suelo=portalDetallado?pisoVestibuloSegundo(g,ancho+extensionVidrio,fondoPasillo,piso===1?'primer':ordinal,extensionVidrio/2):placa(g,{y:-.03,ancho,fondo:fondoTotal,color:'#8a8077'});
    if(piso===1){
      // La cara seleccionable del vestíbulo usa un único material.
      suelo.material=suelo.material[2];

      suelo.material.roughness=.94;
      // Sombra ambiental más intensa al pie de las dos filas de puertas.
      const sombra=document.createElement('canvas');sombra.width=2;sombra.height=128;
      const ctx=sombra.getContext('2d'),gradiente=ctx.createLinearGradient(0,0,0,128);
      for(const [pos,color] of [[0,'#505050'],[.28,'#c6c6c6'],[.5,'#ffffff'],[.72,'#c6c6c6'],[1,'#505050']]){
        gradiente.addColorStop(pos,color);
      }
      ctx.fillStyle=gradiente;ctx.fillRect(0,0,2,128);
      suelo.material.aoMap=new THREE.CanvasTexture(sombra);
      suelo.material.aoMap.channel=0;
      bloque(g,{y:alto-.20,ancho:1.45,alto:.055,fondo:.32,material:luzTechoVestibulo,sombra:false})
        .name='Plafón amarillo del vestíbulo';
      const luzPasillo=new THREE.PointLight('#ffdf95',25,7,2);
      luzPasillo.name='Luz amarilla del vestíbulo';luzPasillo.position.y=alto-.34;g.add(luzPasillo);
      for(const lado of [-1,1]){
        const contorno=new THREE.Shape();
        const desde=Math.min(lado*fondoPasillo/2,lado*bordeJardin);
        const hasta=Math.max(lado*fondoPasillo/2,lado*bordeJardin);
        const bordeExterior=lado===1?a+extensionVidrio:a;
        contorno.moveTo(-a,desde);contorno.lineTo(bordeExterior,desde);
        contorno.lineTo(bordeExterior,hasta);contorno.lineTo(-a,hasta);contorno.closePath();
        for(const {x,z,frente} of cabinas.filter(c=>c.frente===lado)){
          const centroZ=z-frente*ENSANCHE_POR_FILA/2;
          const izquierda=x-anchoCabina/2,derecha=x+anchoCabina/2;
          const inicio=-centroZ-fondoCabina/2,fin=-centroZ+fondoCabina/2;
          const hueco=new THREE.Path();
          hueco.moveTo(izquierda,inicio);hueco.lineTo(izquierda,fin);
          hueco.lineTo(derecha,fin);hueco.lineTo(derecha,inicio);hueco.closePath();
          contorno.holes.push(hueco);
        }
        const geometria=new THREE.ExtrudeGeometry(contorno,{depth:.06,bevelEnabled:false});
        geometria.rotateX(-Math.PI/2).translate(0,-.06,0);
        const lateral=new THREE.Mesh(geometria,acabadoFranjasElevadores);
        lateral.receiveShadow=true;g.add(lateral);
      }
    }
    if(!portalDetallado){
      if(piso>1)bloque(g,{y:-.19,ancho,alto:.32,fondo:fondoTotal,color:'#aebcc7'});
      const franja=bloque(g,{y:.002,ancho,alto:.008,fondo:1.6,color:'#d8d0b4'});franja.name='Franja central clara del vestíbulo';franja.userData.sinColision=true;
      for(let px=-a;px<a;px+=1.1){const junta=bloque(g,{x:px,y:.009,ancho:.015,alto:.003,fondo:1.6,color:'#aaa697'});junta.userData.sinColision=true;}
    }
    const baseMuro=detallado?cotaPiso(piso-1)+alto-cotaPiso(piso):0;
    for(const signo of [-1,1]){
      const fila=cabinas.filter(c=>c.frente===-signo);
      const [inicioPosterior,finMuro]=detallado?murosDeHuecosSegundo(g,fila,a,signo*bordeJardin,baseMuro,alto):[-a,a];
      const basePosterior=inicioPosterior>-a?-espesorDescanso:baseMuro;
      const posterior={z:signo*bordeJardin,fondo:.22,color:colorPared};
      if(detallado && signo===1){
        const gris=new THREE.MeshStandardMaterial({color:colorPared,roughness:.9});
        const blanco=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.9});
        posterior.material=[blanco,gris,gris,gris,blanco,gris];
      }
      bloque(g,{...posterior,x:(inicioPosterior+finMuro)/2,y:(basePosterior+alto)/2,
        ancho:finMuro-inicioPosterior,alto:alto-basePosterior});
      if(basePosterior>baseMuro){
        const finRecorte=fila[0].x-anchoCabina/2-.16;
        bloque(g,{...posterior,x:(finRecorte+finMuro)/2,y:(baseMuro+basePosterior)/2,
          ancho:finMuro-finRecorte,alto:basePosterior-baseMuro});
      }
      // Paños continuos entre vanos, también en el lado con solo dos ascensores.
      // Abre los extremos marcados del frente en la planta baja.
      const extremosAbiertos=piso===1&&signo===-1;
      let inicio=extremosAbiertos?cabinas[0].x-3.3:-a;
      if(detallado&&signo===-1){
        paredConPuerta(g,{x:inicio+1,z:-fondoPasillo/2,baseY:0,largo:2,alto,...acabadoPuertaAzul})
          .name=`Puerta azul lateral del ${ordinal} piso`;
        inicio+=2;
        const finPanel=fila[0].x-.88;
        const anchoPanel=finPanel-inicio;
        const anchoTV=anchoPanel*.58,altoTV=anchoTV*9/16;
        const televisor=new THREE.Group();
        televisor.name=`Televisión del vestíbulo del ${ordinal} piso`;
        televisor.position.set(inicio+anchoTV/2+anchoPanel*.06,2.28,-fondoPasillo/2+.125);
        g.add(televisor);
        bloque(televisor,{z:.09,ancho:anchoTV-.16,alto:altoTV-.16,fondo:.18,color:'#1c1c1e'});
        bloque(televisor,{z:.225,ancho:anchoTV,alto:altoTV,fondo:.09,color:'#101012'});
        bloque(televisor,{z:.275,ancho:anchoTV-.065,alto:altoTV-.065,fondo:.01,
          material:new THREE.MeshStandardMaterial({color:'#090a0c',roughness:.24})}).name='Pantalla apagada';
      }
      for(const c of fila){
        const fin=c.x-.88;
        if(fin>inicio)bloque(g,{x:(inicio+fin)/2,z:c.z+c.frente*1.12,y:alto/2,ancho:fin-inicio,alto,fondo:.25,color:colorFrente});
        bloque(g,{x:c.x,z:c.z+c.frente*1.12,y:(2.72+alto)/2,ancho:1.76,alto:alto-2.72,fondo:.25,color:colorFrente});
        inicio=c.x+.88;
      }
      const final=extremosAbiertos?cabinas[1].x+2.2:finMuro;
      if(inicio<final)bloque(g,{x:(inicio+final)/2,z:signo*(b-2.37),y:alto/2,ancho:final-inicio,alto,fondo:.25,color:colorFrente});
    }
    if(piso===1){
      // Divisiones y retornos señalados a ambos lados de la fila de dos cabinas.
      const izquierda=cabinas[0].x-2.3,derecha=cabinas[1].x+2.2;
      const frente=-b+2.37;
      const tramos=[
        ['División izquierda',izquierda,-bordeJardin,izquierda,frente],
        ['Retorno izquierdo',izquierda-1,frente-.65,izquierda+.9,frente-.65],
        ['Cierre corto izquierdo',izquierda-1,frente-.65,izquierda-1,frente],
        ['División derecha',derecha,-bordeJardin,derecha,frente],
        ['Unión posterior al vidrio',a,-bordeJardin,a+extensionVidrio,-bordeJardin],
        ['Cierre junto al jardín y al vidrio',a,b-2.37,a,bordeJardin]
      ];
      for(const [nombre,x1,z1,x2,z2] of tramos){
        bloque(g,{x:(x1+x2)/2,z:(z1+z2)/2,y:alto/2,
          ancho:Math.abs(x2-x1)+.22,fondo:Math.abs(z2-z1)+.22,
          alto,color:colorPared}).name=`Muro de elevadores · ${nombre}`;
      }
      for(const lado of [-1,1]){
        // El extremo +Z termina en el nuevo panel transversal.
        const recorte=lado===1?2.37:0;
        if(lado===1){
          entradaDoble(g,{x:a+extensionVidrio,z:-(recorte+ENSANCHE_POR_FILA)/2,largo:fondo+ENSANCHE_POR_FILA-recorte,alto});
          continue;
        }
        entradaDoble(g,{x:-a,z:0,largo:fondoTotal,alto:CONFIG.baseY+.01+CONFIG.altoPiso-cotaPiso(1),fachada:true});
      }
      // Cierra el tramo marcado entre la fachada de cabinas y el vidrio desplazado.
      vidrioFijo(g,a+extensionVidrio/2,b-2.37,extensionVidrio,alto,0,'#808c89');
    }else if(!detallado){
      for(const lado of [-1,1])vidrioFijo(g,lado*a,0,fondoTotal,alto,Math.PI/2);
    }
    const cubierta=new THREE.Group();cubierta.name=detallado?`Cielo raso blanco del ${ordinal} piso`:'Techo oscuro del vestíbulo';cubierta.visible=false;g.add(cubierta);
    if(detallado){
      bloque(cubierta,{y:alto,ancho,alto:.12,fondo:fondoPasillo,color:'#f6f4ef'});
      for(let xx=-a+1.4;xx<a;xx+=2.8){
        const foco=new THREE.Mesh(discoSuperior,difusorSuperior);
        foco.name='Plafón blanco del vestíbulo';
        foco.userData.luzVestibulo=true;
        foco.userData.sinColision=true;
        foco.position.set(xx,alto-.07,0);cubierta.add(foco);
      }
    }else{
      bloque(cubierta,{y:alto,ancho,alto:.1,fondo:Math.max(1,fondo-4.4),color:'#242b2a'});
      for(let xx=-a;xx<a;xx+=.2)bloque(cubierta,{x:xx,y:alto-.07,ancho:.025,alto:.1,fondo:Math.max(1,fondo-4.5),color:'#404640'});
      for(const zz of [-1,1])bloque(cubierta,{z:zz*(b-2.42),y:alto-.12,ancho,alto:.15,fondo:.13,color:'#dddcd1'});
      for(let xx=-a+1;xx<a;xx+=2.8){
        bloque(cubierta,{x:xx,y:alto-.14,ancho:.5,alto:.06,fondo:.22,material:luzTechoVestibulo});
      }
    }
    const puertas=cabinas.map(c=>{
      const portal=new THREE.Group();portal.name=`Portal ascensor ${c.id} · ${c.lado}`;portal.position.set(c.x,0,c.z+c.frente*1.12);g.add(portal);
      const anchoJamba=portalDetallado?.18:.1;
      const perfil=portalDetallado?{z:c.frente*.19,fondo:.25}:{z:0,fondo:.24};
      for(const lado of [-1,1])bloque(portal,{x:lado*(.79+anchoJamba/2),y:1.35,
        ancho:anchoJamba,alto:2.7,...perfil,material:aceroPulido});
      const dintel=bloque(portal,{y:2.72,ancho:2*(.79+anchoJamba),alto:.14,...perfil,material:aceroPulido});
      const hojas=[-1,1].map(lado=>{
        const hoja=bloque(portal,{x:lado*.385,y:1.3,ancho:.755,alto:2.6,fondo:.09,material:aceroPuertas});
        hoja.userData.colisionDinamica=true;
        bloque(hoja,{x:-lado*.372,y:0,z:c.frente*.05,ancho:.012,alto:2.6,fondo:.012,color:'#4a504d'});
        return hoja;
      });
      const umbral=bloque(portal,{y:.013,ancho:1.65,alto:.025,fondo:.25,material:acero});umbral.userData.sinColision=true;
      const indicador=indicadores.montar(portal,c);
      const boton=bloque(portal,{x:1.15,y:1.22,z:c.frente*.17,ancho:.18,alto:.4,fondo:.06,material:acero});boton.userData.elevador=c.id;
      for(const y of [1.14,1.3])bloque(portal,{x:1.15,y,z:c.frente*.21,ancho:.065,alto:.065,fondo:.025,color:'#d8eee4'});
      if(!portalDetallado){
        bloque(portal,{x:1.15,y:2.22,z:c.frente*.17,ancho:.22,alto:.35,fondo:.02,color:'#e5e2d9'});
        bloque(portal,{x:1.15,y:2.12,z:c.frente*.19,ancho:.22,alto:.1,fondo:.02,color:'#ae3d46'});
      }
      return {hojas,abierto:0,dintel,indicador};
    });
    if(detallado){
      const fachada=new THREE.MeshStandardMaterial({color:colorPared,roughness:.9});
      g.updateWorldMatrix(true,true);
      const aLocal=new THREE.Matrix4().copy(g.matrixWorld).invert();
      g.traverse(pieza=>{
        if(pieza.geometry?.type!=='BoxGeometry' || Array.isArray(pieza.material))return;
        const matriz=new THREE.Matrix4().multiplyMatrices(aLocal,pieza.matrixWorld);
        pieza.geometry.computeBoundingBox();
        const limites=pieza.geometry.boundingBox.clone().applyMatrix4(matriz);
        if(Math.abs(limites.min.x+a)>.081 || limites.max.y<.01 || limites.min.y>=alto)return;
        const normales=pieza.geometry.attributes.normal;
        const normal=new THREE.Vector3();
        pieza.material=pieza.geometry.groups.map(({start})=>{
          normal.fromBufferAttribute(normales,pieza.geometry.index.getX(start)).transformDirection(matriz);
          return normal.x<-.999?fachada:pieza.material;
        });
      });
    }
    const nivel={grupo:g,suelo,puertas,cubierta};niveles.set(piso,nivel);return nivel;
  }
  const plantaBaja=crearNivel(1);
  for(let piso=2;piso<=PISOS_ELEVADOR;piso++)crearNivel(piso);
  // Contorno ajustado: franja estrecha y retorno hasta el frente del vidrio.
  const limiteJardin=2.7;
  const extremoIzquierdoJardin=-a+.95;
  jardinContorno(grupo,[[extremoIzquierdoJardin,bordeJardin+.16],[a,bordeJardin+.16],[a,b-2.37],
    [a+1.5,b-2.37],[a+1.5,bordeJardin+limiteJardin],[extremoIzquierdoJardin,bordeJardin+limiteJardin]],base+.18,.35,null,[0,1]);
  const puntoBebedero=new THREE.Vector3((extremoIzquierdoJardin+a+1.5)/2,CONFIG.baseY+.01,bordeJardin+limiteJardin+.5);
  const datos={grupo,ancho,fondo,cabinas,indicadores,niveles,crearNivel,plantaBaja,puntoBebedero};
  grupo.userData.zonaElevadores=datos;
  return datos;
}

export {crearServicioElevadores} from './servicio-elevadores.js';
