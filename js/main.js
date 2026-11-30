import {ReflectorLocal} from '../vendor/ReflectorLocal.js';
import * as THREE from 'three';
import {referenciasC} from './fotogramas-c.js';
import {placasC} from './placas-c.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import {crearExpendedoras} from './expendedoras.js';
import {prepararCampus,ubicacionCampus} from './ajuste-estudio.js';
import {crearPisosTorreC} from './pisos-torre-c.js';
import {crearCocheraVideo} from './cochera-video.js';
import {crearReflejosTorreC} from './reflejos-torre-c.js';
import {HUECO_C} from './subterraneo-c.js';
import { CONFIG } from './config.js';
import { crearTorres } from './floors/registro.js';
import { crearExteriores } from './exteriores.js';
import { crearRecorrido } from './recorrido.js';
import { crearPuertasFachada } from './puertas.js';
import { crearServicioElevadores,PISOS_ELEVADOR } from './elevadores.js';
import { crearCortePiso,encuadrarCorte } from './corte-piso.js';
import { crearBebederos } from './bebederos.js';
import { crearArquitectura } from './arquitectura.js';
import { crearPisosSuperiores } from './pisos-superiores.js';
import { crearJardinesDescanso } from './jardines-descanso.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

const visor=document.querySelector('#visor');
const error=document.querySelector('#error');
let renderer;
try{
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
}catch(e){
  error.hidden=false;error.textContent='No se puede iniciar WebGL. Comprueba que la aceleración por hardware esté activada en tu navegador.';
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.setSize(visor.clientWidth,visor.clientHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.08;
visor.prepend(renderer.domElement);

const etiquetas=new CSS2DRenderer();
etiquetas.setSize(visor.clientWidth,visor.clientHeight);
etiquetas.domElement.style.position='absolute';
etiquetas.domElement.style.top='0';
etiquetas.domElement.style.left='0';
etiquetas.domElement.style.pointerEvents='none';
visor.appendChild(etiquetas.domElement);

const escena=new THREE.Scene();
let escenaPendiente=true;
function invalidarEscena(){escenaPendiente=true;}
for(const evento of ['click','change','pointerup','visibilitychange']){
  document.addEventListener(evento,invalidarEscena,true);
}
THREE.DefaultLoadingManager.onProgress=invalidarEscena;
renderer.domElement.addEventListener('webglcontextrestored',invalidarEscena);
escena.background=new THREE.Color('#e3e9e9');
escena.fog=new THREE.Fog('#e3e9e9',260,580);
const pmrem=new THREE.PMREMGenerator(renderer);
const ambienteInterior=new RoomEnvironment();
const reflejos=pmrem.fromScene(ambienteInterior,.04);
escena.environment=reflejos.texture;
escena.environmentIntensity=.32;
ambienteInterior.dispose();pmrem.dispose();
const entorno=new THREE.Mesh(new THREE.PlaneGeometry(1600,1600),new THREE.MeshStandardMaterial({color:'#c5c8c1',roughness:1}));
entorno.name='Suelo del entorno';entorno.rotation.x=-Math.PI/2;entorno.position.y=-.38;
entorno.receiveShadow=true;entorno.userData.sinColision=true;escena.add(entorno);
const camara=new THREE.PerspectiveCamera(48,visor.clientWidth/Math.max(1,visor.clientHeight),.1,450);
const controles=new OrbitControls(camara,renderer.domElement);
controles.enableDamping=true;
controles.dampingFactor=.075;
controles.minDistance=15;
controles.maxDistance=260;
controles.maxPolarAngle=Math.PI/2-0.04;
controles.target.set(0,0,0);

const cielo=new THREE.HemisphereLight('#e5f1ff','#8d887b',2.1);escena.add(cielo);
const sol=new THREE.DirectionalLight('#fff5e4',3.1);
sol.position.set(-48,90,45);
sol.castShadow=true;
sol.shadow.autoUpdate=false;
sol.shadow.mapSize.set(2048,2048);
sol.shadow.camera.left=-88;sol.shadow.camera.right=88;
sol.shadow.camera.top=88;sol.shadow.camera.bottom=-88;
sol.shadow.normalBias=.04;
sol.shadow.camera.far=250;sol.shadow.bias=-.00015;
escena.add(sol);

const objetosSeleccionables=[];
const campus=new THREE.Group();escena.add(campus);
const capaEtiquetas=new THREE.Group();
capaEtiquetas.name='Etiquetas';campus.add(capaEtiquetas);
const {suelo,extras,perimetro}=crearExteriores(campus);
crearCocheraVideo(extras,perimetro);
const bebederos=crearBebederos(extras);
crearExpendedoras(extras);
const torres=crearTorres(campus,objetosSeleccionables,capaEtiquetas);
const pisosC=crearPisosTorreC(campus);
pisosC.mostrar();
const chorrosLavadero=[];
torres.B.traverse(objeto=>{if(objeto.name==='Agua del grifo')chorrosLavadero.push(objeto);});
const arquitectura=crearArquitectura(campus,torres);
let modoModelo='completo';
capaEtiquetas.visible=false;document.querySelector('#toggle-etiquetas').checked=false;
etiquetas.domElement.style.display='none';
const puertasFachada=crearPuertasFachada(escena);
const zonaElevadores=escena.getObjectByName('Área de elevadores').userData.zonaElevadores;
const elevadores=crearServicioElevadores(zonaElevadores);
let interiorElevadores=false;
const pisosSuperiores=crearPisosSuperiores(campus);
const jardines=crearJardinesDescanso({escena,extras,patios:pisosSuperiores.obtener(8).userData.patios});
prepararCampus(campus,{arquitectura,pisosSuperiores,jardines,pisosC});
// Los paños coplanares comparten una sola captura del reflejo.
const cristales=[2,3,4,5,6,7,8,9,10].map(piso=>torres.A.getObjectByName(`Piso ${piso} - Torre A`)
  .getObjectByName('Cristal de la fachada de aulas'));
function reflejarFachada(paños,lado){
  const base=paños[0];
  const cajas=paños.map(paño=>new THREE.Box3().setFromObject(paño,true));
  const formas=cajas.map(caja=>{
    const min=base.worldToLocal(caja.min.clone()),max=base.worldToLocal(caja.max.clone());
    const izquierda=Math.min(-lado*min.z,-lado*max.z),derecha=Math.max(-lado*min.z,-lado*max.z);
    return new THREE.Shape([new THREE.Vector2(izquierda,min.y),new THREE.Vector2(derecha,min.y),
      new THREE.Vector2(derecha,max.y),new THREE.Vector2(izquierda,max.y)]);
  });
  const espejo=new ReflectorLocal(new THREE.ShapeGeometry(formas),{
    color:0xb5bec1,textureWidth:1024,textureHeight:768,clipBias:.001
  });
  const extremo=lado>0?cajas[0].max:cajas[0].min;
  espejo.position.x=base.worldToLocal(extremo.clone()).x+lado*.001;
  espejo.rotation.y=lado*Math.PI/2;
  espejo.userData.sinColision=true;
  base.add(espejo);
  return cajas.map(caja=>({caja,lado,espejo}));
}
const cristalesB=['segundo','tercer','cuarto','quinto','sexto','séptimo','octavo','noveno','décimo','undécimo'].flatMap(ordinal=>torres.B.getObjectsByProperty('name',`Vidriera exterior del ${ordinal} piso de Torre B`))
  .map(paño=>paño.getObjectByName('Cristal de la fachada de aulas'));
const reflejosFachada=[...reflejarFachada(cristales,1),...reflejarFachada(cristalesB,-1)];
const reflejosC=crearReflejosTorreC(escena,campus,pisosC,reflejosFachada[0].espejo);
const puntoEtiqueta=new THREE.Vector3();
function actualizarEtiquetasDelEspejo(){
  if(!capaEtiquetas.visible)return;
  for(const etiqueta of capaEtiquetas.children){
    etiqueta.getWorldPosition(puntoEtiqueta);
    const oculta=reflejosFachada.some(({caja,lado,espejo})=>{
      for(let o=espejo;o;o=o.parent)if(!o.visible)return false;
      const cara=lado>0?caja.max.x:caja.min.x;
      if(lado*(camara.position.x-cara)<=0||lado*(puntoEtiqueta.x-cara)>=0)return false;
      const t=(cara-camara.position.x)/(puntoEtiqueta.x-camara.position.x);
      const y=THREE.MathUtils.lerp(camara.position.y,puntoEtiqueta.y,t);
      const z=THREE.MathUtils.lerp(camara.position.z,puntoEtiqueta.z,t);
      return y>=caja.min.y&&y<=caja.max.y&&z>=caja.min.z&&z<=caja.max.z;
    });
    etiqueta.element.style.visibility=oculta?'hidden':'';
  }
}

// El suelo del entorno deja ver el pavimento de la rampa por debajo de cota cero.
const bordeEntorno=new THREE.Shape([[-800,-800],[800,-800],[800,800],[-800,800]].map(([x,y])=>new THREE.Vector2(x,y)));
const [minX,maxX,minZ,maxZ]=HUECO_C;
const vanoRampa=[[minX,minZ],[minX,maxZ],[maxX,maxZ],[maxX,minZ]].map(([x,z])=>{
  const p=ubicacionCampus(campus,x,0,z);
  return new THREE.Vector2(p.x,-p.z);
});
bordeEntorno.holes.push(new THREE.Path(vanoRampa));
const terrenoDelCorte=entorno.geometry;
const terrenoDelCampus=new THREE.ShapeGeometry(bordeEntorno);
entorno.geometry=terrenoDelCampus;
const recorrido=crearRecorrido({escena,campus,camara,controles,canvas:renderer.domElement,
  visor,etiquetas,suelo,extras,perimetro,capaEtiquetas,elevadores,jardines,pisosC});
const jardinesAB=document.getElementById('jardines-ab-originales');
jardines.usarJardinesOriginalesAB(true);
jardinesAB.addEventListener('change',()=>{recorrido.salir();jardines.usarJardinesOriginalesAB(jardinesAB.checked);});
const cortePiso=crearCortePiso({campus,torres,pisosC,zonaElevadores,suelo,perimetro,
  espejos:new Set(reflejosFachada.map(reflejo=>reflejo.espejo))});
let pisoSeleccionado=null,torreSeleccionada=null,limitesPiso=null,vistaDelPiso='planta';
const selectorPiso=document.getElementById('selector-piso');
const descripcionPiso=document.getElementById('piso-descripcion');
const ayudaPiso=descripcionPiso.textContent;
const controlesDeCapas=['toggle-muros','toggle-exteriores','toggle-etiquetas','mostrar-cubiertas-c',
  'jardines-ab-originales','mostrar-toldo','mostrar-auto'];
function actualizarEnlacePiso(valor){
  if(location.protocol==='file:')return;
  const url=new URL(location.href);
  if(valor)url.searchParams.set('vista','piso-'+valor);
  else url.searchParams.delete('vista');
  history.replaceState(history.state,'',url);
}
function cerrarPiso(){
  if(pisoSeleccionado===null)return;
  cortePiso.restaurar();
  renderer.localClippingEnabled=false;
  pisoSeleccionado=torreSeleccionada=limitesPiso=null;
  entorno.geometry=terrenoDelCampus;
  entorno.position.y=-.38;
  selectorPiso.value='';
  document.getElementById('controles-piso').hidden=true;
  descripcionPiso.textContent=ayudaPiso;
  visor.classList.remove('viendo-piso');
  for(const id of controlesDeCapas)document.getElementById(id).disabled=false;
  etiquetas.domElement.style.display=document.getElementById('toggle-etiquetas').checked?'':'none';
  document.querySelector('.scene-subtitle').textContent='Torres Tecnológicas';
  document.querySelectorAll('[data-focus]').forEach(b=>b.classList.remove('active'));
  actualizarEnlacePiso('');
  iluminar(document.getElementById('btn-luz-tarde').getAttribute('aria-pressed')==='true');
}
function encuadrarPiso(vista='perspectiva'){
  if(pisoSeleccionado===null)return;
  vistaDelPiso=vista;
  camara.fov=42;
  camara.updateProjectionMatrix();
  controles.minDistance=2;
  controles.maxDistance=260;
  encuadrarCorte(camara,controles,limitesPiso,vista);
  document.getElementById('btn-piso-planta').setAttribute('aria-pressed',String(vista==='planta'));
  document.getElementById('btn-piso-perspectiva').setAttribute('aria-pressed',String(vista==='perspectiva'));
}
function seleccionarPiso(torre,numero){
  recorrido.salir();
  interiorElevadores=false;
  if(pisoSeleccionado===null)vistaDelPiso='planta';
  torreSeleccionada=torre;
  pisoSeleccionado=numero;
  renderer.localClippingEnabled=true;
  limitesPiso=cortePiso.aislar(torre,numero);
  entorno.geometry=terrenoDelCorte;
  entorno.position.y=limitesPiso.min.y-.12;
  selectorPiso.value=numero+'-'+torre.toLowerCase();
  actualizarEnlacePiso(selectorPiso.value);
  const nombre=`Piso ${numero} · Torre ${torre}`;
  const detalle=numero===1?CONFIG.torres[torre].descripcion:torre==='C'&&numero===11
    ?'Azotea técnica con equipos, escalera y recintos de apoyo.':`Distribución del piso ${numero} de la Torre ${torre}, sin techo.`;
  descripcionPiso.textContent=detalle;
  document.querySelector('.scene-subtitle').textContent=nombre;
  document.getElementById('controles-piso').hidden=false;
  for(const id of controlesDeCapas)document.getElementById(id).disabled=true;
  for(const id of ['completo','base'])document.getElementById(`btn-modelo-${id}`).setAttribute('aria-pressed','false');
  document.querySelectorAll('[data-focus]').forEach(b=>b.classList.toggle('active',b.dataset.focus===torre));
  etiquetas.domElement.style.display='none';
  visor.classList.add('viendo-piso');
  visor.classList.remove('ingreso-enfocado');
  iluminar(document.getElementById('btn-luz-tarde').getAttribute('aria-pressed')==='true');
  mostrarInfo(nombre,detalle,`TORRE ${torre}`,'VISTA POR PISO');
  encuadrarPiso(vistaDelPiso);
  invalidarEscena();
}
selectorPiso.addEventListener('change',()=>{
  if(!selectorPiso.value){cambiarModelo('completo');return;}
  const [numero,torre]=selectorPiso.value.split('-');
  seleccionarPiso(torre.toUpperCase(),Number(numero));
  if(window.matchMedia('(max-width: 760px)').matches)visor.scrollIntoView({block:'start'});
});
document.getElementById('btn-piso-planta').addEventListener('click',()=>encuadrarPiso('planta'));
document.getElementById('btn-piso-perspectiva').addEventListener('click',()=>encuadrarPiso());

function vistaGeneral(){
  if(pisoSeleccionado!==null){encuadrarPiso();return;}
  recorrido.salir();
  controles.minDistance=15;interiorElevadores=false;
  camara.fov=48;camara.updateProjectionMatrix();
  camara.position.set(119,90,125);
  controles.target.set(10,modoModelo==='base'?0:18,0);
  controles.update();
  document.querySelectorAll('[data-focus]').forEach(b=>b.classList.remove('active'));
}
function enfocarTorre(id){
  recorrido.salir();
  const t=CONFIG.torres[id];
  if(pisoSeleccionado!==null){
    seleccionarPiso(id,pisoSeleccionado);
    return;
  }
  if(id==='C'&&modoModelo==='completo')camara.position.set(t.x-15,68,t.z-106);
  else camara.position.set(t.x+64,66,t.z+88);
  controles.target.set(t.x,modoModelo==='base'?0:21,t.z);
  controles.update();
  document.querySelectorAll('[data-focus]').forEach(b=>b.classList.toggle('active',b.dataset.focus===id));
  if(id==='C'&&modoModelo==='completo'){
    mostrarInfo('Torre C','Planta baja, aulas y laboratorios, oficinas en el piso 7 y azotea técnica en el piso 11.','TORRE C','EDIFICIO COMPLETO');
  }else mostrarInfo(`Torre ${id}`,t.descripcion,`TORRE ${id}`,'PRIMER PISO');
}
function mostrarInfo(nombre,descripcion,torre,tipo){
  document.getElementById('ref-c').hidden=true;
  document.querySelector('#selected-name').textContent=nombre;
  document.querySelector('#selected-description').textContent=descripcion;
  document.querySelector('#selected-tower').textContent=torre;
  document.querySelector('#selected-category').textContent=tipo;
}
vistaGeneral();
function cambiarModelo(modo,encuadrar=true){
  cerrarPiso();
  modoModelo=modo;arquitectura.setModo(modo);
  if(modo==='completo')pisosC.mostrar();else pisosC.ocultar();
  for(const [valor,id] of [['completo','btn-modelo-completo'],['base','btn-modelo-base']]){
    document.getElementById(id).setAttribute('aria-pressed',String(modo===valor));
  }
  if(encuadrar){
    vistaGeneral();
    if(modo==='base'){encuadrarCampus(110,112,120,10,0,0);}
    const textos={completo:['El conjunto completo','Tres cuerpos sobre la base original: fachadas moduladas, losas, pórticos y puentes. La volumetría superior es una propuesta conceptual.'],base:['La base original','Primer piso, jardines, accesos y seis ascensores del modelo original. Selecciona un ambiente o entra a recorrer.']};
    mostrarInfo(...textos[modo],'SENATI','ESTUDIO ARQUITECTÓNICO');
  }else if(modo==='base')mostrarInfo('Planta baja · Recorrido','Accesos, jardines, ambientes y seis ascensores de la base original. En «Pisos por torre» puedes explorar los pisos del 1 al 11.','SENATI','PLANTA BAJA');
}
for(const modo of ['completo','base'])document.getElementById(`btn-modelo-${modo}`).addEventListener('click',()=>cambiarModelo(modo));
function vistaJardines(){
  jardinesAB.checked=false;jardines.usarJardinesOriginalesAB(false);
  recorrido.salir();cambiarModelo('base',false);
  extras.visible=true;document.getElementById('toggle-exteriores').checked=true;
  camara.fov=42;camara.updateProjectionMatrix();
  controles.minDistance=6;controles.maxDistance=240;
  const distancia=Math.max(114,82/Math.max(.65,camara.aspect));
  encuadrarCampus(13,distancia*.82,-distancia*.68,0,CONFIG.baseY,0);
  document.querySelector('.scene-subtitle').textContent='Primer piso · Jardines interiores';
  mostrarInfo('Jardines del primer piso','Césped continuo con bordes oscuros, sin rejas alrededor del jardín. Los paseos de piedra conectan con los pasillos al mismo nivel.','PLANTA BAJA','ÁREAS VERDES');
}
document.getElementById('btn-ver-jardines').addEventListener('click',vistaJardines);
document.getElementById('btn-recorrer-jardines').addEventListener('click',()=>{jardinesAB.checked=false;jardines.usarJardinesOriginalesAB(false);},true);
document.getElementById('btn-detalle-jardin').addEventListener('click',()=>{
  vistaJardines();
  const p=jardines.grupo.userData.patiosPlantaBaja[1];
  camara.fov=44;camara.updateProjectionMatrix();
  encuadrarCampus(p.x-18,15,p.z-9,p.x,CONFIG.baseY+.35,p.z);
  controles.update();
});
// Los detalles y recorridos se revisan sin la envolvente superior.
const vistasBase=new Set(['btn-caminar-pasadizo','btn-ver-elevadores','btn-interior-elevadores','btn-lateral-c','btn-comedor-c','btn-subterraneo-c','btn-cerco-c','btn-recorrer-c','btn-ver-patio','btn-ver-fachadas','btn-ver-ingreso','btn-ver-ingreso-exterior','btn-ir-elevadores','btn-recorrido','btn-recorrido-panel','btn-recorrer-jardines']);
document.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&vistasBase.has(b.id))cambiarModelo('base',false);},true);
const vistasC={
  lateralCaseta:{nombre:'Ambientes junto a la caseta',detalle:'Vigilancia y los cuartos de apoyo se prolongan hasta el muro del predio. Oculta las cubiertas para ver cómo se distribuyen el archivo y el mobiliario de trabajo.',ojo:[-14.5,18,-22.5],mira:[-28,2.4,-32.8],fov:53},
  lateralComedor:{nombre:'Ampliación de la cafetería',detalle:'El comedor llega hasta el muro perimetral. Oculta las cubiertas para ver las mesas, la barra y la estación de bandejas en su nuevo fondo.',ojo:[-16.2,16.7,23.6],mira:[-28,2.4,33.75],fov:55},
  ambientesC:{nombre:'Cafetería, cocina y servicios',detalle:'Desde el patio se ven el comedor, la línea de preparación y los ambientes a ambos lados del pasadizo. El mobiliario de los cuartos que quedan fuera de cámara es una propuesta.',ojo:[3.1,31.6,-2.15],mira:[-28.1,2.15,-2.15],fov:43},
  patioC:{nombre:'Jardines frente a Torre C',detalle:'Los cruces de pizarra llevan desde los canteros hasta la cafetería y los servicios. Entre las plantas se distingue la franja de cantos grises.',ojo:[-9.8,11.6,37],mira:[-19.1,2.3,4.8],fov:60},
  cocinaInterior:{nombre:'Cocina de producción',detalle:'Propuesta de interior. La isla de preparación queda entre lavado, cocción y pase al comedor.',ojo:[-34.05,3.68,6.85],mira:[-25.2,3.35,.55],fov:57},
  barraCafe:{nombre:'Rincón del café',detalle:'Barra en el nuevo fondo del comedor, con máquina de espresso, vitrina y vajilla.',ojo:[-30.8,3.56,34.55],mira:[-28.05,3.35,38.28]},
  banoInterior:{nombre:'Baño de mujeres',detalle:'La placa identifica el servicio de damas. La disposición de lavamanos y cabinas es una propuesta.',ojo:[-23.94,3.52,-9.38],mira:[-27.16,2.99,-13.68]},
  banoHombres:{nombre:'Baño de hombres',detalle:'La placa identifica el servicio de caballeros. El equipamiento interior es una propuesta.',ojo:[-20.03,3.42,-12.52],mira:[-22.3,2.89,-13.91]},
  jardinCentral:{nombre:'Jardín central en C y acceso vehicular',detalle:'Las franjas delgadas siguen los muros del comedor y doblan hacia el asterisco. Las rosetas, los cantos rodados y las matas plateadas continúan hasta la rampa.',ojo:[-40,54,-5.5],mira:[-48,1.86,-2.8],fov:38.5},
  banoAccesible:{nombre:'Baño accesible',detalle:'Propuesta de equipamiento con lavamanos suspendido, inodoro y barras de apoyo.',ojo:[-20.73,3.49,-9.16],mira:[-22.13,3.04,-7.1]},
  fachada:{nombre:'Entrada de la cafetería',detalle:'Desde el patio interior se ven las mamparas, el felpudo y la pizarra de menú.',ojo:[-15.5,3.66,22.25],mira:[-22,3.48,23]},
  parque:{nombre:'Jardín frente a la cocina',detalle:'Ocho hileras de rosetas rodean la esfera de piedra. En el borde del pasillo se ensancha la piedra de asiento, con plantas bajas por tres lados.',ojo:[-43.1,4.22,12.9],mira:[-47.2,2.58,-.8]},
  cafeteria:{nombre:'Cafetería',detalle:'Mesas de comedor y carros de bandejas frente al mostrador.',ojo:[-20.9,3.66,29.8],mira:[-29.5,3.2,17.1]},
  cocina:{nombre:'Cocina',detalle:'Acceso de servicio desde el parque, con el carro de acero junto a la puerta.',ojo:[-40.65,3.64,7.05],mira:[-31.7,3.1,4.25]},
  pasadizo:{nombre:'Pasadizo de Ambiente C',detalle:'El paso atraviesa la torre entre el parque y el patio interior. Las puertas dan a los ambientes laterales.',ojo:[-39.5,3.61,-22],mira:[-23.5,3.40,-22]},
  servicios:{nombre:'Vestíbulo de servicios',detalle:'Puertas claras con rejillas bajas y señalización azul en la entrada desde el patio.',ojo:[-17,3.59,-10.88],mira:[-23.6,3.30,-10.9]},
  posterior:{nombre:'Comedor posterior y parque',detalle:'Desde las mesas se ve la jardinera delgada al pie de la celosía. En la esquina del toldo, la plantación dobla y se une al asterisco.',ojo:[-49.2,3.62,21.4],mira:[-55.3,2.65,12.3]},
  acceso:{nombre:'Entrada de vehículos',detalle:'Desde el pasadizo se ve el borde oscuro del jardín, la canaleta y las matas que acompañan la llegada.',ojo:[-40.42,3.61,-8.92],mira:[-44.15,2.95,-30],fov:64}
};
const interiorC=torres.C.getObjectByName('Torre C · recorridos del 21 de noviembre');
const techosC=interiorC.userData.techosInteriores.map(n=>interiorC.getObjectByName(n));
const cubiertasC=interiorC.getObjectByName('Cubiertas de los extremos de Torre C');
const controlCubiertasC=document.getElementById('mostrar-cubiertas-c');
controlCubiertasC.checked=cubiertasC.visible;
controlCubiertasC.addEventListener('change',()=>{cubiertasC.visible=controlCubiertasC.checked;});
const autoEscala=campus.getObjectByName('Auto de referencia');
document.getElementById('mostrar-auto').addEventListener('change',e=>{autoEscala.visible=e.target.checked;});
const toldoComedor=campus.getObjectByName('Lona tensada del comedor');
const controlToldo=document.getElementById('mostrar-toldo');
controlToldo.checked=toldoComedor.visible;
controlToldo.addEventListener('change',e=>{toldoComedor.visible=e.target.checked;});
function verTorreC(clave){
  const v=vistasC[clave];recorrido.salir();cambiarModelo('base',false);
  extras.visible=true;document.getElementById('toggle-exteriores').checked=true;
  capaEtiquetas.visible=false;document.getElementById('toggle-etiquetas').checked=false;
  interiorElevadores=false;controles.minDistance=.35;camara.fov=v.fov||65;camara.updateProjectionMatrix();
  camara.position.copy(ubicacionCampus(campus,...v.ojo,true));controles.target.copy(ubicacionCampus(campus,...v.mira,true));
  if(clave==='jardinCentral'&&camara.aspect<1.45){
    camara.position.sub(controles.target).multiplyScalar(1.45/camara.aspect).add(controles.target);
  }
  if(clave==='ambientesC'&&camara.aspect<1.65)camara.position.sub(controles.target).multiplyScalar(1.65/camara.aspect).add(controles.target);
  controles.update();
  document.querySelector('.scene-subtitle').textContent='Primer piso · Torre C';
  const ref=placasC[clave]||referenciasC[clave],imagen=document.getElementById('ref-c-img');
  mostrarInfo(v.nombre,v.detalle,'TORRE C',ref?'PRIMER PISO':'INTERIOR PROPUESTO');
  if(ref){
    imagen.src=ref.imagen;imagen.alt=(ref.detalle||v.nombre)+' en el video original';
    document.getElementById('ref-c-caption').textContent=(ref.detalle||v.nombre)+' · Video '+ref.tiempo;
    document.getElementById('ref-c').hidden=false;
  }
  document.querySelectorAll('[data-vista-c]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vistaC===clave)));
  if(window.matchMedia('(max-width: 900px)').matches)visor.scrollIntoView({block:'start'});

}
document.querySelectorAll('[data-vista-c]').forEach(b=>b.addEventListener('click',()=>verTorreC(b.dataset.vistaC)));
function iluminar(tarde){
  sol.position.set(...(tarde?[-78,45,60]:[-48,90,45]));
  sol.color.set(tarde?'#ffd0a0':'#fff5e4');sol.intensity=tarde?3.6:3.1;
  cielo.intensity=tarde?1.35:(pisoSeleccionado!==null?1.65:2.1);
  renderer.toneMappingExposure=pisoSeleccionado!==null ? .91 : (tarde?1.05:1.08);
  entorno.material.color.set(pisoSeleccionado!==null?'#9ba9ab':'#c5c8c1');
  escena.background.set(tarde?'#e8ded0':'#e3e9e9');escena.fog.color.copy(escena.background);
  document.getElementById('btn-luz-dia').setAttribute('aria-pressed',String(!tarde));
  document.getElementById('btn-luz-tarde').setAttribute('aria-pressed',String(tarde));
}
document.getElementById('btn-luz-dia').addEventListener('click',()=>iluminar(false));
document.getElementById('btn-luz-tarde').addEventListener('click',()=>iluminar(true));
document.getElementById('btn-captura').addEventListener('click',()=>{
  sol.shadow.needsUpdate=true;
  renderer.render(escena,camara);
  renderer.domElement.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`SENATI-${pisoSeleccionado!==null?'torre-'+torreSeleccionada+'-piso-'+pisoSeleccionado:modoModelo}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'image/png');
});
// En las vistas de detalle solo se muestra el nombre del edificio enfocado.
let ladoIngreso=1;
function encuadrarCampus(x,y,z,tx,ty,tz){
  camara.position.copy(ubicacionCampus(campus,x,y,z));controles.target.copy(ubicacionCampus(campus,tx,ty,tz));controles.update();
}
function encuadrarIngreso(lado){
  ladoIngreso=lado;
  // Las vistas de detalle siguen la posición del ingreso.
  const x=CONFIG.ingreso.x+CONFIG.ingreso.desplazamientoX+
    CONFIG.ingreso.bordeIzquierdo*(1-CONFIG.ingreso.escalaAncho);
  const z=CONFIG.ingreso.z+CONFIG.ingreso.bordeFrontal*(1-CONFIG.ingreso.escalaFondo);
  encuadrarCampus(x,4.5,z+lado*16*CONFIG.ingreso.escalaFondo,x,CONFIG.baseY+2.15,z);
  controles.update();
}
document.addEventListener('click',e=>{
  const boton=e.target.closest('button');
  if(boton)visor.classList.toggle('ingreso-enfocado',
    boton.id==='btn-ver-ingreso'||boton.id==='btn-ver-ingreso-exterior');
});
document.querySelector('#btn-ver-elevadores').addEventListener('click',()=>{
  recorrido.salir();
  const centro=zonaElevadores.grupo.getWorldPosition(new THREE.Vector3());
  camara.position.set(centro.x+18,22,centro.z+22);
  controles.target.set(centro.x,CONFIG.baseY+1,centro.z);controles.update();
  mostrarInfo('Elevadores · Torre B','Seis cabinas: cuatro a la izquierda y dos a la derecha desde Torre A. Puertas de acero, paredes cálidas y franja central clara. Entra en tercera persona para viajar del piso 1 al 11.','TORRE B','ELEVADORES');
});
document.querySelector('#btn-interior-elevadores').addEventListener('click',()=>{
  recorrido.salir();interiorElevadores=true;controles.minDistance=.5;
  camara.fov=75;camara.updateProjectionMatrix();
  const punto=zonaElevadores.grupo.localToWorld(new THREE.Vector3(zonaElevadores.ancho/2-.65,CONFIG.baseY+1.75,0));
  camara.position.copy(punto);controles.target.copy(punto).add(new THREE.Vector3(-10,0,0));controles.update();
  capaEtiquetas.visible=false;document.querySelector('#toggle-etiquetas').checked=false;
  mostrarInfo('Vestíbulo · 6 ascensores','Cuatro a la izquierda y dos a la derecha. Puertas metálicas, franja clara central y techo oscuro con luminarias, según el video.','TORRE B','INTERIOR');
});
document.querySelector('#btn-lateral-c').addEventListener('click',()=>{
  recorrido.salir();controles.minDistance=3;
  encuadrarCampus(-84,58,62,-47,2,5);
  capaEtiquetas.visible=false;document.querySelector('#toggle-etiquetas').checked=false;
  mostrarInfo('Jardín y comedor · Torre C','Jardinera de plantas verdes y moradas con piedras, pasillo de piedra, fachada de vidrio y comedor con sillas azules bajo lona tensada.','TORRE C','LATERAL');
});
document.querySelector('#btn-comedor-c').addEventListener('click',()=>{
  recorrido.salir();controles.minDistance=.5;
  encuadrarCampus(-40.3,CONFIG.baseY+2.3,14.1,-47,CONFIG.baseY+1.5,27);
  capaEtiquetas.visible=false;document.querySelector('#toggle-etiquetas').checked=false;
  mostrarInfo('Comedor exterior · Torre C','Mesas claras, sillas azules y fachada acristalada bajo una lona tensada, junto al jardín ornamental.','TORRE C','COMEDOR');
});
document.querySelector('#btn-subterraneo-c').addEventListener('click',()=>{
  recorrido.salir();controles.minDistance=3;
  encuadrarCampus(-40,35,-56,-48,2,-20);
  capaEtiquetas.visible=false;document.querySelector('#toggle-etiquetas').checked=false;
  mostrarInfo('Acceso al subterráneo · Torre C','Desde la entrada: caseta de registro a la izquierda y rampa a la derecha, hacia el interior. Las plantas rodean la rampa. El frente está cerrado hasta el suelo y el cerco blanco y gris integra la caseta y ambos accesos.','TORRE C','SUBTERRÁNEO');
});
document.querySelector('#btn-cerco-c').addEventListener('click',()=>{
  recorrido.salir();controles.minDistance=3;
  encuadrarCampus(-47,7,-59,-47,2.8,-38);
  capaEtiquetas.visible=false;document.querySelector('#toggle-etiquetas').checked=false;
  mostrarInfo('Entrada y caseta · Torre C','Cerco continuo blanco y gris, base cerrada hasta el suelo, caseta de control a la izquierda y acceso vehicular a la derecha.','TORRE C','VISTA EXTERIOR');
});
document.querySelector('#btn-ver-ingreso').addEventListener('click',()=>{
  recorrido.salir();
  encuadrarIngreso(1);
  mostrarInfo('Ingreso · Parte trasera','Seis torniquetes de acero, paso lateral y arco detector. La caja y los portones forman un solo conjunto bajo la misma cubierta.','INGRESO','PARTE TRASERA');
  document.querySelectorAll('[data-focus]').forEach(b=>b.classList.remove('active'));
});

document.querySelector('#btn-ver-ingreso-exterior').addEventListener('click',()=>{
  recorrido.salir();
  encuadrarIngreso(-1);
  mostrarInfo('Ingreso · Parte delantera','Caja integrada a la izquierda, ventanilla, rótulo del Centro Tecnológico, número 3365 y portones SENATI bajo una cubierta continua.','INGRESO','PARTE DELANTERA');
  document.querySelectorAll('[data-focus]').forEach(b=>b.classList.remove('active'));
});

document.querySelector('#btn-ver-patio').addEventListener('click',()=>{
  recorrido.salir();
  encuadrarCampus(56,98,1,56,0,0);
  mostrarInfo('Patio de Torre A · Croquis','El ingreso, el paseo de Torre A y el pasillo entre jardines conectan mediante un piso horizontal. La escalera doble frontal y la rampa exterior mantienen el acceso desde el nivel bajo.','TORRE A','PLANTA DEL PATIO');
});
document.querySelector('#btn-ver-fachadas').addEventListener('click',()=>{
  recorrido.salir();
  encuadrarCampus(87,17,7,35.5,3.5,1);
  capaEtiquetas.visible=false;document.querySelector('#toggle-etiquetas').checked=false;
  mostrarInfo('Conferencias y Atención al Estudiante','Paneles grises y claros; cinco puertas de conferencias y doble puerta delgada de vidrio en Experiencia Estudiantil.','TORRE A','FACHADAS');
});
document.querySelectorAll('[data-focus]').forEach(btn=>btn.addEventListener('click',()=>enfocarTorre(btn.dataset.focus)));
document.querySelector('#btn-general').addEventListener('click',()=>{cambiarModelo('completo');});
document.querySelector('#btn-restablecer').addEventListener('click',vistaGeneral);
document.querySelector('#btn-isometrica').addEventListener('click',vistaGeneral);
document.querySelector('#btn-planta').addEventListener('click',()=>{
  if(pisoSeleccionado!==null){encuadrarPiso('planta');return;}
  recorrido.salir();
  camara.position.set(0,120,.1);
  controles.target.set(0,0,0);
  controles.update();
});
document.querySelector('#toggle-muros').addEventListener('change',e=>{perimetro.visible=e.target.checked;});
document.querySelector('#toggle-exteriores').addEventListener('change',e=>{extras.visible=e.target.checked;});
document.querySelector('#toggle-etiquetas').addEventListener('change',e=>{capaEtiquetas.visible=e.target.checked;etiquetas.domElement.style.display=e.target.checked?'':'none';});

// Clic en un ambiente (no durante el arrastre de cámara).
const raycaster=new THREE.Raycaster();
const pointer=new THREE.Vector2();
let alPulsar=null,seleccionado=null;
renderer.domElement.addEventListener('pointerdown',e=>{alPulsar={x:e.clientX,y:e.clientY};});
renderer.domElement.addEventListener('pointerup',e=>{
  if(!alPulsar||Math.hypot(e.clientX-alPulsar.x,e.clientY-alPulsar.y)>6)return;
  const r=renderer.domElement.getBoundingClientRect();
  pointer.x=((e.clientX-r.left)/r.width)*2-1;
  pointer.y=-((e.clientY-r.top)/r.height)*2+1;
  raycaster.setFromCamera(pointer,camara);
  // El primer objeto visible impide activar puertas a través de las paredes.
  const visibles=[];
  escena.traverseVisible(o=>{if(o.isMesh)visibles.push(o);});
  const impactosVisibles=raycaster.intersectObjects(visibles,false);
  const primerImpacto=pisoSeleccionado===null?impactosVisibles[0]:impactosVisibles.find(hit=>cortePiso.contiene(hit.point));
  const grifo=primerImpacto?.object.parent;
  if(grifo?.name==='Grifo del lavadero'){
    const agua=grifo.getObjectByName('Agua del grifo');
    agua.visible=!agua.visible;
    return;
  }
  if(pisoSeleccionado!==null){
    if(primerImpacto&&puertasFachada.alternar(primerImpacto.object))return;
    for(let objeto=primerImpacto?.object;objeto;objeto=objeto.parent){
      if(objeto.userData.info){const info=objeto.userData.info;mostrarInfo(info.nombre,info.descripcion,info.torre?`TORRE ${info.torre}`:'SENATI',`PISO ${pisoSeleccionado}`);break;}
    }
    return;
  }
  if(primerImpacto&&bebederos.activar(primerImpacto.object))return;
  if(primerImpacto&&puertasFachada.alternar(primerImpacto.object))return;
  if(recorrido.activo)return;
  const impactos=raycaster.intersectObjects(objetosSeleccionables,false);
  if(!impactos.length)return;
  const objeto=impactos[0].object;
  if(seleccionado)seleccionado.material.emissive.set('#000000');
  seleccionado=objeto;
  seleccionado.material.emissive.set('#284558');
  const info=objeto.userData.info;
  mostrarInfo(info.nombre,info.descripcion,`TORRE ${info.torre}`,info.tipo.toUpperCase());
});

function redimensionar(){
  const w=Math.max(1,visor.clientWidth),h=Math.max(1,visor.clientHeight);
  camara.aspect=w/h;camara.updateProjectionMatrix();
  if(pisoSeleccionado!==null)encuadrarPiso(vistaDelPiso);
  else if(visor.classList.contains('ingreso-enfocado'))encuadrarIngreso(ladoIngreso);
  renderer.setSize(w,h);etiquetas.setSize(w,h);
  invalidarEscena();
}
const resizeObserver=new ResizeObserver(redimensionar);
resizeObserver.observe(visor);
let ultimoTiempo=performance.now();
let recorridoAnterior=false,techosVisibles;
let camaraPendiente=true;
controles.addEventListener('change',()=>{camaraPendiente=true;});
function animar(ahora=performance.now()){
  const transcurrido=Math.min(Math.max((ahora-ultimoTiempo)/1000,0),1);
  const dt=Math.min(transcurrido,.05);ultimoTiempo=ahora;
  requestAnimationFrame(animar);
  let contenidoCambio=puertasFachada.actualizar(dt);
  for(const agua of chorrosLavadero){
    if(agua.visible){
      contenidoCambio=true;
      const pulso=1+.09*Math.sin(ahora*.022+agua.id);
      agua.scale.set(pulso,1,pulso);
    }
  }
  if(bebederos.actualizar(dt))contenidoCambio=true;
  if(recorrido.activo)recorrido.actualizar(dt,transcurrido);
  else controles.update();
  const verTechos=pisoSeleccionado===null&&camara.position.y<CONFIG.baseY+4.06;
  contenidoCambio=contenidoCambio||escenaPendiente||recorrido.activo||recorridoAnterior||verTechos!==techosVisibles;
  recorridoAnterior=recorrido.activo;
  if(!contenidoCambio&&!camaraPendiente)return;
  escenaPendiente=camaraPendiente=false;
  if(contenidoCambio){
    for(const nivel of zonaElevadores.niveles.values())nivel.cubierta.visible=recorrido.activo||interiorElevadores;
    for(const t of techosC)t.visible=verTechos;
    techosVisibles=verTechos;
    if(pisoSeleccionado!==null)reflejosC.espejo.visible=false;
    else reflejosC.actualizar();
    escena.updateMatrixWorld();
    sol.shadow.needsUpdate=true;
  }
  actualizarEtiquetasDelEspejo();
  // La cámara principal, los espejos y las etiquetas comparten las matrices de este cuadro.
  escena.matrixWorldAutoUpdate=false;
  try{
    renderer.render(escena,camara);
    if(etiquetas.domElement.style.display!=='none')etiquetas.render(escena,camara);
  }finally{
    escena.matrixWorldAutoUpdate=true;
  }
}
const vistaInicial=new URLSearchParams(location.search).get('vista');
const enlacePiso=/^piso-([1-9]|10|11)-([abc])$/.exec(vistaInicial);
const enlacesB=['primer','segundo','tercer','cuarto','quinto','sexto','septimo','octavo','noveno','decimo','undecimo','duodecimo'];
const pisoAnteriorB=enlacesB.findIndex(nombre=>vistaInicial===nombre+'-piso-b')+1;
if(enlacePiso){
  seleccionarPiso(enlacePiso[2].toUpperCase(),Number(enlacePiso[1]));
}else if(pisoAnteriorB){
  seleccionarPiso('B',Math.min(pisoAnteriorB,PISOS_ELEVADOR));
}else if(vistaInicial==='puerta-cuarto-b2'||vistaInicial==='puerta-azul-b2'){
  cambiarModelo('base',false);
  const lateral=vistaInicial==='puerta-azul-b2';
  const puerta=campus.getObjectByName(lateral?'Puerta azul del cuarto lateral · B2':'Puerta blanca del cuarto posterior · B2');
  new THREE.Box3().setFromObject(puerta).getCenter(controles.target);
  controles.minDistance=.35;
  const distanciaCamara=lateral?new THREE.Vector3(.6,5.3,3.1):new THREE.Vector3(-.2,2.9,4.6);
  camara.position.copy(controles.target).add(distanciaCamara);
  controles.update();
  document.querySelector('.scene-subtitle').textContent='Segundo piso · Torre B';
  mostrarInfo(lateral?'Cuarto lateral':'Cuarto posterior','Haz clic en la puerta para abrirla o cerrarla.','TORRE B','SEGUNDO PISO');
}else if(vistaInicial==='torre-c'||!vistaInicial){
  cambiarModelo('completo',false);enfocarTorre('C');
}else{
  verTorreC('jardinCentral');
}
window.scrollTo(0,0);
animar();

// Modelo del campus y configuración disponibles para inspección:
window.SENATI3D={revisionBase:"977331d82be836f28f78b99703a2e4099ac49cb4",campus,torres,escena,CONFIG,arquitectura,pisosSuperiores,pisosC,jardines};
