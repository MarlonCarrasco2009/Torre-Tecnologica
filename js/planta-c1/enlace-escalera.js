import * as T from 'three';
import {crearCabinasHombresB,crearUrinariosB} from '../interiores-c.js';
import {crearLavaderoHombres} from '../lavadero.js';
import {puertaDeBano} from '../puerta-bano.js';
import {paredConPuerta} from '../geometria.js';
import {equiparAccesible} from './sanitarios.js';

const caja=o=>new T.Box3().setFromObject(o,true);

// Las piezas compactadas pueden tener escalas y espejos distintos. Mover
// únicamente la cara indicada conserva la base, los vanos y las juntas.
function moverCara(pieza,eje,desde,hasta){
  const geo=pieza.geometry.clone(),pos=geo.attributes.position;
  const inversa=pieza.matrixWorld.clone().invert(),v=new T.Vector3();
  for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i).applyMatrix4(pieza.matrixWorld);
    if(Math.abs(v[eje]-desde)>.0001)continue;
    v[eje]=hasta;v.applyMatrix4(inversa);pos.setXYZ(i,v.x,v.y,v.z);
  }
  geo.computeBoundingBox();geo.computeBoundingSphere();pieza.geometry=geo;
}

function nivelarParedes(c,altura){
  const paredes=new Set(['Panel vertical de fachada · video 25 noviembre','Dintel',
    'Columna blanca','Columna maciza junto al cierre de cocina','Cierre alto sobre la mampara',
    'Cierre superior del nicho','Dintel del pase','Cierre continuo junto al pase de cocina',
    'Paramento lavable de cocina','Tabique longitudinal junto a cocina','Retorno hacia el jardín',
    'Fondo del cuarto de servicio','Lateral del cuarto de servicio','Testero cerrado','Dintel del comedor',
    'Muro junto a la mampara del patio','Separación cocina y baños','Paño del testero · planta baja C',
    'Columna lateral del primer piso junto a la cafetería','Tabique lateral del recinto posterior del Tópico',
    'Pared gruesa transversal detrás de Admisión','Lateral negro completo del Tópico',
    'Muro compartido entre Admisión y el sector posterior','Prolongación del muro hasta el acceso azul']);
  const grupos=new Set(['Separación cocina y lavado','Acceso frontal del Tópico junto a Admisión',
    'Tabiques del sector posterior · C1','Baño de mujeres · C1','Baño de hombres · C1']);
  c.traverse(pieza=>{
    if(!pieza.isMesh||(!paredes.has(pieza.name)&&!grupos.has(pieza.parent.name)))return;
    const cima=caja(pieza).max.y;
    // Sólo la hilera superior de paneles y los tramos por encima de puertas.
    if(cima>altura-.5&&cima<altura-.0001)moverCara(pieza,'y',cima,altura);
  });
}

function colocarTabiquesPosteriores(c,sector,accesoPatio){
  const division=caja(sector.getObjectByName('Muro compartido entre Admisión y el sector posterior'));
  const lateral=caja(sector.getObjectByName('Lateral negro completo del Tópico'));
  const pasadizo=caja(c.getObjectByName('Pavimento · Pasadizo técnico · Torre C'));
  const piso=caja(c.getObjectByName('Base continua del patio de Torre C')).max.y;
  const espesor=.16,mitad=espesor/2;
  const muro=new T.MeshStandardMaterial({color:'#e2dfd5',roughness:.86});
  const grupo=new T.Group();grupo.name='Tabiques del sector posterior · C1';
  function paño(nombre,x0,x1,z0,z1,material=muro){
    const pieza=new T.Mesh(new T.BoxGeometry(x1-x0,division.max.y-piso,z1-z0),material);
    pieza.name=nombre;pieza.position.set((x0+x1)/2,(piso+division.max.y)/2,(z0+z1)/2);
    pieza.castShadow=pieza.receiveShadow=true;grupo.add(pieza);
  }
  // Ejes medidos en la planta marcada, desde la fachada hacia el acceso azul.
  const fondo=pasadizo.min.x,frente=accesoPatio.min.x;
  const alturaPared=caja(c.getObjectByName('Paño del testero · planta baja C')).max.y-piso;
  const pictograma=new T.TextureLoader().load(new URL('../../assets/referencias-c1/prohibido-el-paso.png',import.meta.url).href);
  pictograma.colorSpace=T.SRGBColorSpace;
  const placa=new T.PlaneGeometry(.36,.36),senal=new T.MeshBasicMaterial({map:pictograma});
  function puerta(nombre,x,z,largo,centro,rotacion=0,azul=false){
    const ancho=1.12;
    const pared=paredConPuerta(grupo,{x,z,largo,rotacion,puertaCentro:centro,baseY:piso,alto:alturaPared,
      espesor,anchoPuerta:ancho,interactiva:true,manijaPalanca:true,colorMuro:'#e2dfd5',
      colorPuerta:azul?'#132950':'#f6f5ef',colorMarco:azul?'#253953':'#d5d5cf'});
    pared.name=nombre;
    const hoja=pared.children.find(o=>o.userData.puertaInteractiva);
    hoja.name=azul?'Puerta azul oscura · pasadizo C1':'Puerta blanca · no pasar · C1';
    if(azul)return;
    for(const cara of [-1,1]){
      const aviso=new T.Mesh(placa,senal);
      aviso.name='Señal de paso prohibido a peatones';
      aviso.position.set(ancho/2,1.72,cara*.055);
      aviso.rotation.y=cara<0?Math.PI:0;
      hoja.add(aviso);
    }
  }
  const eje=division.max.z+3.85,retorno=division.max.z+.85;
  const cruce=fondo+(frente-fondo)*.56;
  const inicioRetorno=cruce-2.30,escalon=cruce-1.35;
  const corto=fondo+(frente-fondo)*.80;
  const fachada=caja(c.parent.parent.getObjectByName('Continuación del paño gris de servicio'));
  const unionPuertas=fondo+9;
  puerta('Muro longitudinal',(fondo+unionPuertas)/2,eje,unionPuertas-fondo,1.1,0,true);
  puerta('Acceso restringido junto al patio',(unionPuertas+fachada.min.x)/2,eje,
    fachada.min.x-unionPuertas,(fachada.min.x-unionPuertas)/2-1.55);
  paño('Cruce hasta la división existente',cruce-mitad,cruce+mitad,division.max.z,eje-mitad);
  const grafito=sector.getObjectByName('Lateral negro completo del Tópico').material;
  paño('Continuación del cruce',cruce-mitad,cruce+mitad,lateral.max.z,division.min.z,grafito);
  paño('Primer tramo del retranqueo',inicioRetorno-mitad,inicioRetorno+mitad,retorno-mitad,eje-mitad);
  paño('Retorno hacia el cruce',inicioRetorno+mitad,cruce-mitad,retorno-mitad,retorno+mitad);
  paño('Tramo corto del retranqueo',escalon-mitad,escalon+mitad,division.max.z,retorno-mitad);
  const paredEscalera=caja(sector.getObjectByName('Pared gruesa transversal detrás de Admisión'));
  paño('Relleno junto a la escalera',paredEscalera.max.x,cruce-mitad,lateral.max.z,division.min.z,grafito);
  paño('Relleno del retranqueo',escalon+mitad,cruce-mitad,division.max.z,retorno-mitad);
  paño('Tabique corto junto al acceso azul',corto-mitad,corto+mitad,lateral.max.z,lateral.max.z+2.1,grafito);

  // Planta del pasadizo técnico. El eje nuevo queda a un lado de la franja
  // oscura del piso. Los dos retranqueos miran hacia el área de servicios.
  const principal=pasadizo.min.z-.72;
  const superior=principal+1.55,inferior=principal+2.95;
  const izquierdaAlta=principal+4.95,izquierdaBaja=principal+6.5;
  function longitudinal(nombre,z,x0,x1){
    paño(nombre,x0,x1,z-mitad,z+mitad);
  }
  function transversal(nombre,x,z0,z1){
    paño(nombre,x-mitad,x+mitad,z0,z1);
  }
  const cabecera=fondo+3.85,unionAlta=cabecera+1.5;
  const finSuperior=unionAlta+1.32,quiebre=finSuperior+.52;
  const unionBaja=frente-5.65,divisionBaja=frente-2.95;
  longitudinal('Muro del pasadizo hasta el entrante',principal,fondo,cabecera+mitad);
  const inicioMuroPasadizo=finSuperior-mitad;
  puerta('Muro longitudinal del pasadizo técnico',(inicioMuroPasadizo+frente)/2,principal,
    frente-inicioMuroPasadizo,(frente-inicioMuroPasadizo)/2-1.55);
  longitudinal('Costado del recuadro superior',superior,cabecera-mitad,finSuperior+mitad);
  for(const [nombre,x] of [['Cabecera del recuadro superior',cabecera],['Cierre del recuadro superior',finSuperior]]){
    puerta(nombre,x,(principal+superior)/2,superior-principal-espesor,0,Math.PI/2);
  }
  longitudinal('Tabique superior de servicios',izquierdaAlta,cabecera-mitad,quiebre+mitad);
  transversal('Tramo corto de cabecera',cabecera,izquierdaAlta+mitad,izquierdaAlta+2.35);
  const cruceServicios=unionAlta-.66;
  const paredCocina=caja(c.getObjectByName('Separación cocina y baños'));
  const accesoLateral=caja(c.getObjectByName('Pavimento del acceso lateral a baños'));
  transversal('División transversal de servicios',cruceServicios,izquierdaAlta+mitad,paredCocina.min.z);
  // El tabique largo termina al borde del acceso lateral.
  const limiteHombres=izquierdaBaja+mitad;
  const ejeServicios=(paredCocina.min.z+limiteHombres)/2;
  longitudinal('Tabique longitudinal de servicios hacia la fachada',ejeServicios,fondo,cruceServicios-mitad);
  const encuentroJardin=accesoLateral.min.x+1.25;
  const retornoJardin=ejeServicios-1.4;
  longitudinal('Tabique longitudinal de servicios hacia el jardín',ejeServicios,cruceServicios+mitad,encuentroJardin-mitad);
  const inicioMuro=retornoJardin-mitad,finMuro=paredCocina.min.z;
  const centroMuro=(inicioMuro+finMuro)/2;
  const caraAcceso=encuentroJardin+mitad;
  const marco={baseY:piso,alto:division.max.y-piso,espesor,colorMuro:'#e2dfd5'};
  puertaDeBano(grupo,{...marco,x:encuentroJardin,z:centroMuro,largo:finMuro-inicioMuro,
    rotacion:Math.PI/2,puertaCentro:centroMuro-(ejeServicios+1)},false,'C1');
  puertaDeBano(grupo,{...marco,x:(caraAcceso+accesoLateral.max.x)/2,z:retornoJardin,
    largo:accesoLateral.max.x-caraAcceso},true,'C1');
  const ladoInterior=paredCocina.min.z-2.15,ladoFachada=ladoInterior-1.65;
  const giroServicios=fondo+1.65;
  longitudinal('Costado interior del entrante de servicios',ladoInterior,giroServicios+mitad,cruceServicios-mitad);
  transversal('Retorno del entrante de servicios',giroServicios,ladoFachada-mitad,ladoInterior+mitad);
  longitudinal('Tramo de fachada del entrante de servicios',ladoFachada,fondo,giroServicios-mitad);
  transversal('Enlace desde el recuadro superior',unionAlta,superior+mitad,izquierdaAlta-mitad);
  transversal('Retorno del tabique de servicios',quiebre,izquierdaAlta+mitad,izquierdaBaja+mitad);
  longitudinal('Tabique inferior de servicios',izquierdaBaja,quiebre+mitad,frente);
  longitudinal('Costado del baño de hombres',izquierdaBaja,cruceServicios+mitad,quiebre-mitad);

  const ceramica=new T.MeshStandardMaterial({roughness:.73,polygonOffset:true,polygonOffsetUnits:-4});
  ceramica.userData.ceramicaOscura=true;
  // La loseta queda completamente por encima del pavimento claro, incluso en vista de planta.
  const espesorLoseta=.02;
  const nivelBanos=accesoLateral.max.y+espesorLoseta;
  function revestir(ambiente,nombre,x0,x1,z0,z1){
    const baldosa=new T.Mesh(new T.BoxGeometry(x1-x0,espesorLoseta,z1-z0),ceramica);
    baldosa.name=nombre;
    baldosa.position.set((x0+x1)/2,nivelBanos-espesorLoseta/2,(z0+z1)/2);
    baldosa.receiveShadow=true;ambiente.add(baldosa);
  }
  const inicioBanos=cruceServicios+mitad;
  const finBanos=encuentroJardin-mitad;
  function trasladarBano(nombre,x0,x1,z0,z1){
    const anterior=c.getObjectByName(nombre),ambiente=new T.Group();
    ambiente.name=nombre;
    ambiente.userData.info=anterior.userData.info;
    ambiente.userData.ambienteC1={...anterior.userData.ambienteC1,x0,x1,z0,z1};
    // El pavimento original sigue cubriendo los sectores vecinos de la planta.
    anterior.traverse(o=>{delete o.userData.info;delete o.userData.ambienteC1;});
    anterior.name='Base de pavimento anterior · '+nombre;
    grupo.add(ambiente);
    const rotulo=c.getObjectByName('Etiqueta de planta · '+nombre.toUpperCase());
    const destino=new T.Vector3((x0+x1)/2,nivelBanos+.015,(z0+z1)/2-.45);
    const centro=caja(rotulo).getCenter(new T.Vector3());
    destino.sub(centro).add(rotulo.getWorldPosition(new T.Vector3()));
    rotulo.position.copy(rotulo.parent.worldToLocal(destino));
    return ambiente;
  }
  for(const [sexo,nombre,z0,z1] of [['mujeres','SS.HH. mujeres',ejeServicios+mitad,paredCocina.min.z],
    ['hombres','SS.HH. varones',limiteHombres,ejeServicios-mitad]]){
    const ambiente=trasladarBano(nombre,inicioBanos,finBanos,z0,z1);
    revestir(ambiente,'Cerámica oscura · baño de '+sexo,inicioBanos,finBanos,z0,z1);
    if(sexo==='hombres')revestir(ambiente,'Cerámica oscura · entrada de hombres',finBanos,frente,z0,retornoJardin-mitad);
    const largo=(finBanos-inicioBanos)*.74;
    const fila=crearCabinasHombresB(ambiente,finBanos-.04,nivelBanos,z1-.04,z1-.04+largo,4);
    fila.name='Cuatro cabinas · '+nombre;fila.rotation.y=Math.PI;
    let lavadero;
    if(sexo==='mujeres'){
      lavadero=crearLavaderoHombres(ambiente,inicioBanos+.01,nivelBanos,(z0+z1)/2,z1-z0-.16,3);
    }else{
      const urinarios=crearUrinariosB(ambiente,z0+.12,z1-.12,nivelBanos,0,4,Math.PI/2);
      urinarios.name='Urinarios del baño de varones · C1';
      urinarios.position.set(inicioBanos+.005,nivelBanos,(z0+z1)/2);
      const inicio=finBanos-largo+.65,fin=frente-.15;
      lavadero=crearLavaderoHombres(ambiente,(inicio+fin)/2,nivelBanos,z0+.01,fin-inicio,5);
      lavadero.rotation.y=0;
    }
    lavadero.name='Lavamanos con espejo · '+nombre;
  }
  const x0=caja(c.getObjectByName('Tabique longitudinal junto a cocina')).max.x,x1=paredCocina.max.x;
  const z0=paredCocina.max.z,z1=caja(c.getObjectByName('Retorno hacia el jardín')).min.z;
  const accesible=trasladarBano('SS.HH. accesible',x0,x1,z0,z1);
  revestir(accesible,'Cerámica oscura · baño accesible',x0,x1,z0,z1);
  equiparAccesible(accesible,{x0,x1,z0,z1,nivel:nivelBanos});
  moverCara(c.getObjectByName('Separación cocina y baños'),'x',x1,x0);
  const entrada=paredConPuerta(accesible,{...marco,x:(x0+x1)/2,z:(z0+paredCocina.min.z)/2,
    largo:x1-x0,espesor:z0-paredCocina.min.z,alto:alturaPared,puertaCentro:(x1-x0)/2-.83,
    anchoPuerta:1.16,altoPuerta:2.2,colorMarco:'#c6cacd',colorPuerta:'#ffffff',interactiva:true,manijaPalanca:true});
  entrada.name='Entrada del baño accesible';
  const hoja=entrada.children.find(o=>o.userData.puertaInteractiva);
  hoja.name='Puerta blanca · baño accesible';hoja.userData.anguloAbierto=-Math.PI/2;
  const lienzo=document.createElement('canvas');lienzo.width=lienzo.height=256;
  const ctx=lienzo.getContext('2d');
  ctx.fillStyle='#124c9a';ctx.fillRect(0,0,256,256);
  ctx.fillStyle='#fff';ctx.strokeStyle='#fff';ctx.lineWidth=15;ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();ctx.arc(106,47,16,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.arc(104,159,49,.25,Math.PI*1.45);ctx.stroke();
  ctx.beginPath();ctx.moveTo(106,76);ctx.lineTo(114,139);ctx.lineTo(161,139);
  ctx.lineTo(184,186);ctx.lineTo(202,178);ctx.moveTo(110,102);ctx.lineTo(153,102);ctx.stroke();
  const mapa=new T.CanvasTexture(lienzo);mapa.colorSpace=T.SRGBColorSpace;
  const materialPlaca=new T.MeshBasicMaterial({map:mapa});
  for(const cara of [-1,1]){
    const aviso=new T.Mesh(new T.PlaneGeometry(.35,.35),materialPlaca);
    aviso.name='Símbolo de accesibilidad';aviso.userData.sinColision=true;
    aviso.position.set(.58,1.65,cara*.057);aviso.rotation.y=cara<0?Math.PI:0;hoja.add(aviso);
  }
  longitudinal('Costado del recuadro inferior',inferior,unionBaja-mitad,frente);
  transversal('Cabecera del recuadro inferior',unionBaja,principal+mitad,inferior-mitad);
  transversal('División del recuadro inferior',divisionBaja,principal+mitad,inferior-mitad);
  transversal('Tramo inferior de servicios',unionBaja,inferior+.45,izquierdaBaja-mitad);
  const pavimento=c.getObjectByName('Pavimento · Pasadizo técnico · Torre C');
  const ceramicaClara=c.getObjectByName('Pavimento · Cuarto técnico · equipos').material;
  function sueloClaro(nombre,x0,x1,z0,z1,padre){
    const loseta=new T.Mesh(new T.BoxGeometry(x1-x0,.025,z1-z0),ceramicaClara);
    loseta.name=nombre;
    loseta.position.set((x0+x1)/2,pasadizo.max.y-.0125,(z0+z1)/2);
    const {position,uv}=loseta.geometry.attributes;
    for(let i=0;i<position.count;i++){
      uv.setXY(i,(position.getX(i)+loseta.position.x)/4,(position.getZ(i)+loseta.position.z)/4);
    }
    loseta.receiveShadow=true;padre.attach(loseta);
  }
  sueloClaro('Piso cerámico blanco del sector posterior',fondo,frente,division.max.z,eje,grupo);
  // El recorte deja a la vista la misma base continua de pizarra del corredor.
  const ambiente= pavimento.parent;
  pavimento.removeFromParent();
  sueloClaro(pavimento.name,fondo,pasadizo.max.x,superior,pasadizo.max.z,ambiente);
  sueloClaro('Cerámica hasta el entrante',fondo,cabecera,principal,superior,ambiente);
  sueloClaro('Cerámica desde el entrante',finSuperior,pasadizo.max.x,principal,superior,ambiente);
  c.attach(grupo);
}

// Recibe los dos núcleos en su posición definitiva, después de compactar el campus.
export function enlazarEscaleraC(campus,pisosC){
  const c2=pisosC.niveles.get(2);
  const a=campus.getObjectByName('Piso 1 - Torre A');
  const c=campus.getObjectByName('Piso 1 - Torre C');
  const sector=new T.Group();
  sector.name='Sector posterior de Torre C · espejo de A';
  sector.matrix.copy(c.matrixWorld).invert().multiply(pisosC.grupo.matrixWorld);
  sector.matrixAutoUpdate=false;c.add(sector);

  // Las piezas ya están compactadas. Copiar su matriz mundial bajo el mismo
  // espejo de C2 conserva las medidas y alinea el último descanso con C2.
  function copiar(pieza){
    const copia=pieza.clone();
    copia.matrix.copy(pieza.matrixWorld);copia.matrixAutoUpdate=false;
    sector.add(copia);
  }
  const escalera=a.getObjectByName('Escalera de nueve escalones junto a la puerta azul');
  for(const pieza of escalera.children)if(pieza.userData.enlacePrimerPiso)copiar(pieza);
  const lateral=a.getObjectByName('Lateral negro completo del Tópico');
  const frente=a.getObjectByName('Acceso frontal del Tópico junto a Admisión');
  copiar(a.getObjectByName('Pared gruesa transversal detrás de Admisión'));
  copiar(frente);
  const limite=caja(c.getObjectByName('Pavimento · Pasadizo técnico · Torre C')).min.z;
  const accesoPatio=caja(c.getObjectByName('Acceso azul de Comunicaciones'));
  const caraInterior=accesoPatio.min.x;
  for(const muro of [lateral,a.getObjectByName('Muro compartido entre Admisión y el sector posterior')]){
    copiar(muro);
    const borde=caja(muro).applyMatrix4(pisosC.grupo.matrixWorld);
    // Completar los costados hasta el nuevo frente sin desplazar los tabiques.
    const largo=caraInterior-borde.max.x;
    const remate=new T.Mesh(new T.BoxGeometry(largo,borde.max.y-borde.min.y,borde.max.z-borde.min.z),muro.material);
    remate.name='Prolongación del muro hasta el acceso azul';
    borde.getCenter(remate.position);remate.position.x=borde.max.x+largo/2;
    remate.castShadow=remate.receiveShadow=true;c.attach(remate);
  }

  // Dejar libre la franja entre la escalera y el pasadizo técnico. Las piezas
  // que cruzan el límite conservan la parte que pertenece al ambiente vecino.
  function recortar(grupo){
    for(const pieza of [...grupo.children]){
      const b=caja(pieza);
      if(b.min.z>=limite)continue;
      if(b.max.z<=limite){pieza.removeFromParent();continue;}
      if(!pieza.isMesh){recortar(pieza);continue;}
      const geo=pieza.geometry.clone(),pos=geo.attributes.position;
      const inversa=pieza.matrixWorld.clone().invert(),v=new T.Vector3();
      for(let i=0;i<pos.count;i++){
        v.fromBufferAttribute(pos,i).applyMatrix4(pieza.matrixWorld);
        if(v.z>=limite)continue;
        v.z=limite;v.applyMatrix4(inversa);pos.setXYZ(i,v.x,v.y,v.z);
      }
      geo.computeBoundingBox();geo.computeBoundingSphere();pieza.geometry=geo;
    }
  }
  for(const nombre of ['Cubierta de los ambientes ampliados','Ampliación de ambientes de servicio',
    'Pasadizo transversal de Ambiente C','Planta 01 · nombres del croquis'])recortar(c.getObjectByName(nombre));
  sector.updateWorldMatrix(true,true);
  colocarTabiquesPosteriores(c,sector,accesoPatio);
  // El testero ya coincide con el arranque del segundo piso.
  nivelarParedes(c,caja(c.getObjectByName('Paño del testero · planta baja C')).max.y);
  // Este cierre de la réplica de A bajaba hasta el suelo dentro de la puerta del depósito.
  const cierre=c2.getObjectByName('Cierre lateral del descanso del Tópico');
  const borde=caja(cierre),losa=c2.children.find(o=>o.name.startsWith('Losa del '));
  const inferior=caja(losa).min.y;
  const centro=borde.getCenter(new T.Vector3());
  centro.y=(inferior+borde.max.y)/2;
  cierre.scale.y*=(borde.max.y-inferior)/(borde.max.y-borde.min.y);
  cierre.position.copy(cierre.parent.worldToLocal(centro));
  cierre.updateWorldMatrix(false,false);
}
