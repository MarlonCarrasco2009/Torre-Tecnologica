import {ReflectorLocal} from '../vendor/ReflectorLocal.js';
import {configurarGraficos,densidadDeRender} from './calidad-grafica.js';
import {crearLotesEstaticos} from './lotes-estaticos.js';
import * as THREE from 'three';
import {crearCielo} from './cielo.js';
import {instalarPlafones} from './plafones.js';
import {luzHora} from './compartido/ambiente.js';
import {crearPanelAmbiente} from './interfaz/ambiente.js';
import {crearPrecipitacion} from './precipitacion.js';
import {actualizarLuzLogosSenati} from './logo-senati.js';
import {instalarTirasFachada} from './tiras-fachada.js';
import {referenciasC} from './fotogramas-c.js';
import {placasC} from './placas-c.js';
import {referenciasC1} from './planta-c1/referencias.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import {crearExpendedoras} from './expendedoras.js';
import {prepararCampus,ubicacionCampus} from './ajuste-estudio.js';
import {replicarPisosA} from './nucleo-c.js';
import {enlazarEscaleraC} from './planta-c1/enlace-escalera.js';
import {crearPisosTorreC} from './pisos-torre-c.js';
import {crearCocheraVideo} from './cochera-video.js';
import {HUECO_C} from './subterraneo-c.js';
import { CONFIG } from './config.js';
import { crearTorres } from './floors/registro.js';
import { crearExteriores } from './exteriores.js';
import { crearRecorrido } from './recorrido.js';
import {instalarGuardia} from './guardia-ingreso.js';
import { crearPuertasFachada } from './puertas.js';
import { crearServicioElevadores,PISOS_ELEVADOR,embaldosarPisosOscuros } from './elevadores.js';
import { crearCortePiso,encuadrarCorte } from './corte-piso.js';
import { crearBebederos } from './bebederos.js';
import { crearArquitectura } from './arquitectura.js';
import { crearPisosSuperiores } from './pisos-superiores.js';
import { crearJardinesDescanso } from './jardines-descanso.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import {crearMultijugador} from './acceso/multijugador.js';
import {crearInterfazEstudio} from './interfaz/estudio.js';

let sesionActiva=false,modoSesion='solitario';

const visor=document.querySelector('#visor');
const error=document.querySelector('#error');
let renderer;
try{
  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
}catch(e){
  error.hidden=false;error.textContent='No se puede iniciar WebGL. Comprueba que la aceleración por hardware esté activada en tu navegador.';
  throw e;
}
renderer.shadowMap.autoUpdate=false;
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
for(const evento of ['click','change','visibilitychange']){
  document.addEventListener(evento,e=>{
    if(e.target!==renderer.domElement&&!e.target.closest?.('#btn-graficos,#panel-graficos,.recorrido-pad'))invalidarEscena();
  },true);
}
THREE.DefaultLoadingManager.onProgress=invalidarEscena;
renderer.domElement.addEventListener('webglcontextrestored',invalidarEscena);
escena.background=new THREE.Color('#c7eaff');
escena.fog=new THREE.Fog('#c7eaff',195,405);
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
const solDia=new THREE.Vector3(-8,20,105),solTarde=new THREE.Vector3(-12,13,105);
sol.position.copy(solDia);
sol.castShadow=true;
sol.shadow.autoUpdate=false;
sol.shadow.camera.left=-88;sol.shadow.camera.right=88;
sol.shadow.camera.top=88;sol.shadow.camera.bottom=-88;
sol.shadow.normalBias=.04;
sol.shadow.camera.far=250;sol.shadow.bias=-.00015;
escena.add(sol);
const cieloExterior=crearCielo(sol);escena.add(cieloExterior);

const objetosSeleccionables=[];
const campus=new THREE.Group();escena.add(campus);
const capaEtiquetas=new THREE.Group();
capaEtiquetas.name='Etiquetas';campus.add(capaEtiquetas);
const torres=crearTorres(campus,objetosSeleccionables,capaEtiquetas);
const {suelo,extras,perimetro}=crearExteriores(campus,torres.B);
crearCocheraVideo(extras,perimetro,torres.B);
const zonaElevadores=torres.B.getObjectByName('Área de elevadores').userData.zonaElevadores;
const bebederos=crearBebederos(extras,zonaElevadores);
crearExpendedoras(extras);
const referenciasCotas=crearPisosTorreC(campus,true);
const arquitectura=crearArquitectura(campus,torres);
let modoModelo='completo';
capaEtiquetas.visible=false;document.querySelector('#toggle-etiquetas').checked=false;
etiquetas.domElement.style.display='none';

const elevadores=crearServicioElevadores(zonaElevadores);
window.addEventListener('pagehide',evento=>{if(!evento.persisted)elevadores.dispose();});
let interiorElevadores=false;
const pisosSuperiores=crearPisosSuperiores(campus);
const jardines=crearJardinesDescanso({escena,extras,patios:pisosSuperiores.obtener(8).userData.patios});
prepararCampus(campus,{arquitectura,pisosSuperiores,jardines,pisosC:referenciasCotas});
const pisosC=replicarPisosA(campus,torres.A,referenciasCotas,objetosSeleccionables);
enlazarEscaleraC(campus,pisosC);
const chorrosLavadero=campus.getObjectsByProperty('name','Agua del grifo');
const puertasFachada=crearPuertasFachada(escena);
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
const cristalC=pisosC.niveles.get(2).getObjectByName('Cristal de la fachada de aulas');
const original=reflejosFachada[0].espejo;
const espejoC=new ReflectorLocal(original.geometry,{color:0xb5bec1,textureWidth:1024,textureHeight:768,clipBias:.001});
espejoC.position.copy(original.position);espejoC.quaternion.copy(original.quaternion);
espejoC.userData.sinColision=true;cristalC.add(espejoC);
const espejos=[];
escena.traverse(o=>{if(o instanceof ReflectorLocal)espejos.push(o);});
campus.updateMatrixWorld(true);
embaldosarPisosOscuros(campus);
const actualizarPlafones=instalarPlafones(campus,escena);
const lotesEstaticos=crearLotesEstaticos(campus);
const actualizarTirasFachada=instalarTirasFachada(campus);
actualizarPlafones.aplicarMateriales(campus);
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
const huecoSotanos=campus.getObjectByName('Sótanos del campus · video 3 diciembre').userData.hueco;
bordeEntorno.holes.push(new THREE.Path([[huecoSotanos.x0,huecoSotanos.z0],[huecoSotanos.x0,huecoSotanos.z1],
  [huecoSotanos.x1,huecoSotanos.z1],[huecoSotanos.x1,huecoSotanos.z0]].map(([x,z])=>new THREE.Vector2(x,-z))));
const terrenoDelCorte=entorno.geometry;
const terrenoDelCampus=new THREE.ShapeGeometry(bordeEntorno);
entorno.geometry=terrenoDelCampus;
const recorrido=crearRecorrido({escena,campus,camara,controles,canvas:renderer.domElement,
  visor,etiquetas,suelo,extras,perimetro,capaEtiquetas,elevadores,jardines,pisosC,antesDeEntrar:cerrarPiso});
const multijugador=crearMultijugador({escena,recorrido,elevadores,reloj:()=>multijugador.utc(),puertas:puertasFachada,invalidar:invalidarEscena});
const jardinesAB=document.getElementById('jardines-ab-originales');
const guardiaIngreso=instalarGuardia(campus,puertasFachada,recorrido);
jardines.usarJardinesOriginalesAB(true);
jardinesAB.addEventListener('change',()=>{recorrido.salir();jardines.usarJardinesOriginalesAB(jardinesAB.checked);});
const cortePiso=crearCortePiso({campus,torres,pisosC,zonaElevadores,suelo,perimetro,
  espejos:new Set([espejoC,...reflejosFachada.map(reflejo=>reflejo.espejo)])});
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
  actualizarLuz(performance.now(),true);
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
  selectorPiso.value=Math.abs(numero)+'-'+torre.toLowerCase();
  actualizarEnlacePiso(selectorPiso.value);
  const nombre=torre==='S'?`Sótano ${numero} · Estacionamiento`:`Piso ${numero} · Torre ${torre}`;
  const detalle=torre==='S'?'Escalera enlazada con el patio y ambos sótanos, puertas antipánico, plazas accesibles y recorrido peatonal. Distribución aproximada de las zonas fuera de campo.':numero===1&&torre==='C'?'Un único pasadizo junto al jardín. Acceso a los baños, duchas, cuartos técnicos y cafetería C-100. El sector junto a la escalera posterior tiene divisiones interiores. El nicho de servicio permanece vacío.':numero===1?CONFIG.torres[torre].descripcion:torre==='C'&&numero===11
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
  actualizarLuz(performance.now(),true);
  mostrarInfo(nombre,detalle,torre==='S'?'SÓTANOS DEL CAMPUS':`TORRE ${torre}`,'VISTA POR PISO');
  encuadrarPiso(vistaDelPiso);
  invalidarEscena();
}
selectorPiso.addEventListener('change',()=>{
  if(!selectorPiso.value){cambiarModelo('completo');return;}
  const [numero,torre]=selectorPiso.value.split('-');
  seleccionarPiso(torre.toUpperCase(),Number(numero)*(torre==='s'?-1:1));
  if(window.matchMedia('(max-width: 760px)').matches)visor.scrollIntoView({block:'start'});
});
document.getElementById('btn-piso-planta').addEventListener('click',()=>encuadrarPiso('planta'));
document.getElementById('btn-piso-perspectiva').addEventListener('click',()=>encuadrarPiso());

function vistaGeneral(){
  if(pisoSeleccionado!==null){encuadrarPiso();return;}
  recorrido.salir();
  controles.minDistance=15;interiorElevadores=false;
  camara.fov=48;camara.updateProjectionMatrix();
  camara.position.set(60,60,-166);
  controles.target.set(10,modoModelo==='base'?0:34,0);
  controles.update();
  document.querySelectorAll('[data-focus]').forEach(b=>b.classList.remove('active'));
}
function enfocarTorre(id){
  recorrido.salir();
  const t=CONFIG.torres[id];
  if(pisoSeleccionado!==null){
    seleccionarPiso(id,Math.max(1,pisoSeleccionado));
    return;
  }
  if(id==='C'&&modoModelo==='completo')camara.position.set(t.x-15,55,t.z-120);
  else camara.position.set(t.x+64,66,t.z+88);
  controles.target.set(t.x,modoModelo==='base'?0:id==='C'?36:21,t.z);
  controles.update();
  document.querySelectorAll('[data-focus]').forEach(b=>b.classList.toggle('active',b.dataset.focus===id));
  if(id==='C'&&modoModelo==='completo'){
    mostrarInfo('Torre C','Planta baja de la torre C y pisos 2 al 11 con la distribución en espejo de la torre A.','TORRE C','EDIFICIO COMPLETO');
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
  recorrido.salir();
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
// Solo las vistas de detalle cambian el modelo a planta baja.
const vistasBase=new Set(['btn-ver-elevadores','btn-interior-elevadores','btn-lateral-c','btn-comedor-c','btn-subterraneo-c','btn-cerco-c','btn-ver-patio','btn-ver-fachadas','btn-ver-ingreso','btn-ver-ingreso-exterior']);
document.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&vistasBase.has(b.id))cambiarModelo('base',false);},true);
const vistasC={
  unionBCJardin:{nombre:'Jardín rectangular de Comunicaciones',detalle:'Vista desde el cruce técnico hacia la celosía y el andén de la puerta azul.',...campus.getObjectByName('Jardín interior y encuentro B-C · referencia 1 diciembre').userData.vistaJardin,fov:62,mundo:true},
  unionBC:{nombre:'Pasadizo y jardines · Unión B–C',detalle:'Jardineras adosadas a Torre C, hojas variegadas, canto rodado, riego, balizas y un único paseo junto a Torre B. Cruces alineados con baños, servicios y cafetería. Referencia de video: 00:00–01:50.',ojo:[-7,3.55,-17.5],mira:[-13,2.9,9],fov:68,mundo:true},
  unionBCInicio:{nombre:'Cafetería y celosía · Extremo del pasadizo',detalle:'Jardinera con quiebre, palmera, sansevierias contra la celosía, señal azul y acceso acristalado. Referencia: primeros 30 segundos del video.',ojo:[-7.1,3.65,22.6],mira:[-16.7,3.0,21.8],fov:65,mundo:true},
  unionBCBanos:{nombre:'Pasadizo · Acceso a los tres baños',detalle:'Vestíbulo corto, tres puertas ventiladas, paneles de fachada y cruce libre entre las jardineras. Referencia: 00:40–01:13.',ojo:[-10.2,3.6,-5.08],mira:[-19.9,3.12,-5.08],fov:66,mundo:true},
  unionBCFondo:{nombre:'Comunicaciones · Extremo del pasadizo',detalle:'Puerta azul de Comunicaciones frente al andén del jardín interior.',...campus.getObjectByName('Jardín interior y encuentro B-C · referencia 1 diciembre').userData.vista,fov:59,mundo:true},
  lateralCaseta:{nombre:'Sector junto a la escalera',detalle:'Muro longitudinal y tabiques entre el pasadizo técnico y la escalera posterior.',ojo:[-14.5,18,-22.5],mira:[-28,2.4,-32.8],fov:53},
  lateralComedor:{nombre:'Ampliación de la cafetería',detalle:'El comedor llega hasta el muro perimetral. Oculta las cubiertas para ver las mesas, la barra y la estación de bandejas en su nuevo fondo.',ojo:[-16.2,16.7,23.6],mira:[-28,2.4,33.75],fov:55},
  ambientesC:{nombre:'Torre C · Planta 1',detalle:'Un único pasadizo junto al jardín y un acceso corto a los tres baños. Duchas, cafetería y sector posterior junto a la escalera. Proporciones aproximadas a partir del plano y los videos.',ojo:[3.1,31.6,-2.15],mira:[-28.1,2.15,-2.15],fov:43},
  patioC:{nombre:'Jardines frente a Torre C',detalle:'Los cruces de pizarra llevan desde los canteros hasta la cafetería y los servicios. Entre las plantas se distingue la franja de cantos grises.',ojo:[-9.8,11.6,37],mira:[-19.1,2.3,4.8],fov:60},
  cocinaInterior:{nombre:'Cocina de producción',detalle:'Propuesta de interior. La isla de preparación queda entre lavado, cocción y pase al comedor.',ojo:[-34.05,3.68,6.85],mira:[-25.2,3.35,.55],fov:57},
  banoInterior:{nombre:'SS.HH. mujeres',detalle:'Entrada al fondo del vestíbulo corto. Cabinas y lavamanos enfrentados con circulación interior libre.',ojo:[-26,3.52,-9.5],mira:[-33,3.0,-7.0]},
  banoHombres:{nombre:'SS.HH. varones',detalle:'Cabinas azules frente al mesón de lavamanos; entrada lateral desde el vestíbulo de los tres baños.',ojo:[-29,3.55,-13.7],mira:[-35,3.0,-15.0]},
  jardinCentral:{nombre:'Jardín central en C y acceso vehicular',detalle:'Las franjas delgadas siguen los muros del comedor y doblan hacia el asterisco. Las rosetas, los cantos rodados y las matas plateadas continúan hasta la rampa.',ojo:[-40,54,-5.5],mira:[-48,1.86,-2.8],fov:38.5},
  banoAccesible:{nombre:'Baño accesible',detalle:'Baño junto al jardín con un inodoro, barras de apoyo y lavamanos suspendido.',mundo:true,ojo:[-18.36,3.58,3.4],mira:[-21.25,2.85,5.35]},
  escaleraC:{nombre:'Escalera de Torre C',detalle:'Desde el pasadizo se sube en dos tramos hasta el descanso de C2. Allí se puede entrar a la planta o continuar hacia los pisos superiores.',mundo:true,ojo:[-29.05,3.64,-18.1],mira:[-32.55,3.9,-21.1],fov:67},
  fachada:{nombre:'Entrada de la cafetería',detalle:'El pavimento gris y el arco amarillo conducen al felpudo. La pizarra queda junto a la mampara y el jardín continúa a su derecha.',ojo:[-11.3,3.58,20.85],mira:[-17.88,3.08,15.7],fov:64,mundo:true},
  parque:{nombre:'Jardín frente a la cocina',detalle:'Ocho hileras de rosetas rodean la esfera de piedra. En el borde del pasillo se ensancha la piedra de asiento, con plantas bajas por tres lados.',ojo:[-43.1,4.22,12.9],mira:[-47.2,2.58,-.8]},
  cafeteria:{nombre:'Cafetería C-100',detalle:'Mesas blancas, sillas azules, columnas rectangulares, techo negro con ductos expuestos y autoservicio detrás de la baranda metálica. Se conservan las aulas superiores.',ojo:[-20.9,3.66,29.8],mira:[-29.5,3.2,17.1]},
  cocina:{nombre:'Servicio junto a la terraza',detalle:'Nicho con puerta doble ventilada. El interior permanece vacío porque su uso no está documentado.',ojo:[-40.65,3.64,7.05],mira:[-37.6,3.1,6.8]},
  pasadizo:{nombre:'Pasadizo de Ambiente C',detalle:'El paso atraviesa la torre entre el parque y el patio interior. Las puertas dan a los ambientes laterales.',ojo:[-39.5,3.61,-22],mira:[-23.5,3.40,-22]},
  servicios:{nombre:'Acceso a los tres baños',detalle:'Acceso corto desde el jardín: accesible a un lado, varones al otro y mujeres al fondo. Este vestíbulo no atraviesa la torre.',ojo:[-17,3.59,-10.88],mira:[-23.6,3.30,-10.9]},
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
  const v=vistasC[clave];recorrido.salir();cambiarModelo(clave.startsWith('unionBC')?'completo':'base',false);
  extras.visible=true;document.getElementById('toggle-exteriores').checked=true;
  capaEtiquetas.visible=false;document.getElementById('toggle-etiquetas').checked=false;
  interiorElevadores=false;controles.minDistance=.35;camara.fov=v.fov||65;camara.updateProjectionMatrix();
  if(v.mundo){camara.position.set(...v.ojo);controles.target.set(...v.mira);}
  else{camara.position.copy(ubicacionCampus(campus,...v.ojo,true));controles.target.copy(ubicacionCampus(campus,...v.mira,true));}
  if(clave==='pasadizo'||clave==='servicios')camara.position.z=controles.target.z;
  if(clave==='unionBCBanos'||clave==='servicios'){
    const cruce=campus.getObjectByName('Jardines adosados al muro de Torre C').userData.pasos.find(p=>p.id==='banos');
    camara.position.z=controles.target.z=cruce.z;
  }
  if(clave==='jardinCentral'&&camara.aspect<1.45){
    camara.position.sub(controles.target).multiplyScalar(1.45/camara.aspect).add(controles.target);
  }
  if(clave==='ambientesC'&&camara.aspect<1.65)camara.position.sub(controles.target).multiplyScalar(1.65/camara.aspect).add(controles.target);
  controles.update();
  document.querySelector('.scene-subtitle').textContent='Primer piso · Torre C';
  const ref=referenciasC1[clave]||placasC[clave]||referenciasC[clave],imagen=document.getElementById('ref-c-img');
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
function verSotano(clave){
  recorrido.salir();cambiarModelo('completo',false);
  document.querySelector('.scene-subtitle').textContent=clave==='entrada'?'Patio · Acceso a los sótanos':`Campus · Sótano ${clave}`;
  document.querySelectorAll('[data-vista-c]').forEach(b=>b.setAttribute('aria-pressed','false'));
  const v=campus.getObjectByName('Sótanos del campus · video 3 diciembre').userData.vistas[clave];
  camara.fov=68;camara.updateProjectionMatrix();controles.minDistance=.3;
  camara.position.fromArray(v.ojo);controles.target.fromArray(v.mira);controles.update();
  mostrarInfo(clave==='entrada'?'Escalera de acceso a los sótanos':`Sótano ${clave} · Estacionamiento`,
    'Descenso desde el jardín en L, descansos conectados, pasamanos de acero y salidas a los dos niveles. Referencia: videos del 3 de diciembre.', 'SÓTANOS DEL CAMPUS','RECORRIDO CONECTADO');
  invalidarEscena();
}
document.querySelectorAll('[data-vista-sotano]').forEach(b=>b.addEventListener('click',()=>verSotano(b.dataset.vistaSotano)));
document.getElementById('btn-recorrer-sotanos').addEventListener('click',()=>{
  cambiarModelo('completo',false);recorrido.irASotanos();invalidarEscena();
});
const precipitacion=crearPrecipitacion(escena,campus);
const movimientoReducido=document.getElementById('reducir-ambiente');
const preferenciaMovimiento=matchMedia('(prefers-reduced-motion: reduce)');
movimientoReducido.checked=preferenciaMovimiento.matches;
let movimientoElegido=false;
function ajustarMovimiento(){
  const reducir=movimientoReducido.checked;
  controles.enableDamping=!reducir;
  recorrido.reducirMovimiento(reducir);
  elevadores.opciones({reducirMovimiento:reducir});
  invalidarEscena();
}
ajustarMovimiento();
movimientoReducido.addEventListener('change',()=>{movimientoElegido=true;ajustarMovimiento();});
preferenciaMovimiento.addEventListener('change',evento=>{
  if(!movimientoElegido){movimientoReducido.checked=evento.matches;ajustarMovimiento();}
});
const panelAmbiente=crearPanelAmbiente(multijugador,()=>{ultimaLuz=-Infinity;invalidarEscena();});
let ultimaLuz=-Infinity,estadoLuz={},nivelGrafico='alto';
function esInterior(){return pisoSeleccionado!==null||precipitacion.enInterior(camara.position);}
const tonoLuz=new THREE.Color(),direccionLuna=new THREE.Vector3(-48,40,-78);
function actualizarLuz(ahora,forzar=false){
  if(!forzar && ahora-ultimaLuz<500)return;
  ultimaLuz=ahora;
  const lectura=panelAmbiente.leer(ahora),interior=esInterior();
  const estado={...lectura,...luzHora(lectura.hora),interior};
  const {fase,tarde,noche}=estado;
  if(!forzar && tarde===estadoLuz.tarde && noche===estadoLuz.noche && fase===estadoLuz.fase && estado.hora===estadoLuz.hora && estado.nubes===estadoLuz.nubes && interior===estadoLuz.interior)return;
  estadoLuz=estado;
  actualizarLuzLogosSenati(noche);
  actualizarTirasFachada(noche);
  const mezcla=THREE.MathUtils.lerp;
  const angulo=(estado.hora-6)*Math.PI/12;
  sol.position.set(-Math.cos(angulo)*95,Math.max(2,Math.sin(angulo)*85),45);
  cieloExterior.material.uniforms.direccionSol.value.copy(sol.position).normalize();
  sol.position.lerp(direccionLuna,noche);
  sol.color.set('#fff5e4').lerp(tonoLuz.set('#ffa15b'),tarde).lerp(tonoLuz.set('#aacaff'),noche);
  sol.intensity=mezcla(mezcla(3.1,2.25,tarde),.42,noche);
  cielo.intensity=mezcla(mezcla(pisoSeleccionado!==null?1.65:2.1,1.35,tarde),.48,noche);
  cielo.color.set('#e5f1ff').lerp(tonoLuz.set('#8eaaf3'),noche);
  escena.environmentIntensity=mezcla(.32,.1,noche);
  renderer.toneMappingExposure=pisoSeleccionado!==null ? .91 : mezcla(1.08,1.05,tarde);
  entorno.material.color.set(pisoSeleccionado!==null?'#9ba9ab':'#c5c8c1');
  cieloExterior.material.uniforms.tarde.value=tarde;
  cieloExterior.material.uniforms.noche.value=noche;
  escena.background.set('#c7eaff').lerp(tonoLuz.set('#ff9b50'),tarde).lerp(tonoLuz.set('#2d3952'),noche);
  cieloExterior.visible=!interior;
  cieloExterior.material.uniforms.nubosidad.value=estado.nubes;
  sol.intensity*=1-.65*estado.nubes;cielo.intensity*=1-.17*estado.nubes;
  escena.environmentIntensity*=1-.25*estado.nubes;
  escena.background.lerp(tonoLuz.set(noche>.6?'#343e50':'#a6b7bd'),estado.nubes*.57);
  const niebla=interior?0:estado.niebla;
  escena.fog.near=mezcla(195,12,niebla);escena.fog.far=mezcla(405,92,niebla);
  escena.fog.color.copy(escena.background);
  for(const id of ['dia','tarde','noche'])document.getElementById('btn-luz-'+id).setAttribute('aria-pressed',String(id===fase));
  invalidarEscena();
}
document.getElementById('btn-captura').addEventListener('click',()=>{
  dibujarCampus();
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
function verFrenteVideo(){
  recorrido.salir();controles.minDistance=3;
  cambiarModelo('completo',false);
  encuadrarCampus(-21,13,-91,-26,5.4,-39);
  capaEtiquetas.visible=false;document.querySelector('#toggle-etiquetas').checked=false;
  mostrarInfo('Frente exterior · Torres B y C','Jardineras con el borde exterior al ras de Torre B. Torre C y el cerramiento quedan retranqueados detrás de las plantas.','TORRES B Y C','VISTA EXTERIOR');
}
document.querySelector('#btn-cerco-c').addEventListener('click',verFrenteVideo);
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

function prepararInteriorAmbiente(r){
  const especiales={'Cafetería C-100':'cafeteria','SS.HH. mujeres':'banoInterior','SS.HH. varones':'banoHombres',
    'SS.HH. accesible':'banoAccesible','Cocina':'cocinaInterior','Servicio · interior sin documentar':'cocina'};
  const clave=r.torre==='C'&&r.piso===1?especiales[r.nombre]:null;
  if(clave){verTorreC(clave);return true;}
  cambiarModelo('completo',false);
  document.querySelector('.scene-subtitle').textContent=r.torre==='S'?`Interior · Sótano ${r.piso}`:`Interior · Torre ${r.torre} · Piso ${r.piso}`;
  return false;
}
const interfazEstudio=crearInterfazEstudio({campus,escena,visor,camara,controles,seleccionarPiso,prepararInterior:prepararInteriorAmbiente,recorrido,invalidar:invalidarEscena,mostrarInfo});
// Clic en un ambiente (no durante el arrastre de cámara).
const raycaster=new THREE.Raycaster();
const pointer=new THREE.Vector2();
let alPulsar=null;
renderer.domElement.addEventListener('pointerdown',e=>{alPulsar={x:e.clientX,y:e.clientY};});
renderer.domElement.addEventListener('pointerup',e=>{
  if(!sesionActiva||e.button!==0)return;
  if(!alPulsar||Math.hypot(e.clientX-alPulsar.x,e.clientY-alPulsar.y)>6)return;
  invalidarEscena();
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
  if(modoSesion!=='espectador'&&grifo?.name==='Grifo del lavadero'){
    const agua=grifo.getObjectByName('Agua del grifo');
    agua.visible=!agua.visible;
    return;
  }
  if(guardiaIngreso.interactuar(primerImpacto?.object))return;
  if(modoSesion!=='espectador'){
    if(primerImpacto&&bebederos.activar(primerImpacto.object))return;
    if(primerImpacto&&puertasFachada.alternar(primerImpacto.object))return;
  }
  interfazEstudio.seleccionar(primerImpacto);
});

let calidad;
function ajustarLienzo(){
  const w=Math.max(1,visor.clientWidth),h=Math.max(1,visor.clientHeight);
  renderer.setDrawingBufferSize(w,h,densidadDeRender(calidad,w,h));
  renderer.domElement.style.width=w+'px';
  renderer.domElement.style.height=h+'px';
}
const monitorGraficos=configurarGraficos((perfil,nivel)=>{
  nivelGrafico=nivel;
  calidad=perfil;
  elevadores.opciones({economico:perfil.sombra===0,invalidar:invalidarEscena});
  ajustarLienzo();
  renderer.shadowMap.enabled=sol.castShadow=perfil.sombra>0;
  if(sol.shadow.mapSize.x!==perfil.sombra){
    sol.shadow.map?.dispose();
    sol.shadow.map=null;
    sol.shadow.mapSize.set(perfil.sombra,perfil.sombra);
  }
  invalidarEscena();
});
function redimensionar(){
  const w=Math.max(1,visor.clientWidth),h=Math.max(1,visor.clientHeight);
  camara.aspect=w/h;camara.updateProjectionMatrix();
  if(pisoSeleccionado!==null&&!visor.classList.contains('has-room'))encuadrarPiso(vistaDelPiso);
  else if(visor.classList.contains('ingreso-enfocado'))encuadrarIngreso(ladoIngreso);
  ajustarLienzo();etiquetas.setSize(w,h);
  interfazEstudio.ajustarVista();
  invalidarEscena();
}
const resizeObserver=new ResizeObserver(redimensionar);
resizeObserver.observe(visor);
let ultimoTiempo=performance.now(),cuadro=0,ultimoDibujo=-2;
let recorridoAnterior=false,techosVisibles;
let camaraPendiente=true;
let quietaDesde=0,reflejoPlanoActivo=false,ultimaSombra=-Infinity,sombraPendiente=false;
controles.addEventListener('change',()=>{camaraPendiente=true;});
function dibujarCampus(){
  actualizarPlafones(camara,estadoLuz.noche??0);
  try{
    if(pisoSeleccionado===null){
      lotesEstaticos.limitarMobiliario(camara.position,calidad.alcanceMuebles);
      if(!recorrido.activo)lotesEstaticos.mostrar();
    }
    renderer.render(escena,camara);
  }finally{
    lotesEstaticos.restaurar();
  }
}
function animar(ahora=performance.now()){
  const transcurrido=Math.min(Math.max((ahora-ultimoTiempo)/1000,0),1);
  const dt=Math.min(transcurrido,.05);ultimoTiempo=ahora;
  cuadro++;requestAnimationFrame(animar);
  if(!sesionActiva||document.hidden)return;
  actualizarLuz(ahora);
  const puertasEnMovimiento=puertasFachada.actualizar(dt);
  let aguaEnMovimiento=bebederos.actualizar(dt);
  const ascensoresActivos=elevadores.actualizar(transcurrido);
  const jugadoresEnMovimiento=multijugador.actualizar(dt);
  for(const agua of chorrosLavadero){
    if(agua.visible){
      aguaEnMovimiento=true;
      const pulso=1+.09*Math.sin(ahora*.022+agua.id);
      agua.scale.set(pulso,1,pulso);
    }
  }
  if(recorrido.activo)recorrido.actualizar(dt,transcurrido);
  else controles.update();
  const guardiaEnMovimiento=guardiaIngreso.actualizar(dt);
  const verTechos=pisoSeleccionado===null&&camara.position.y<CONFIG.baseY+4.06;
  const cambioModelo=escenaPendiente||recorrido.activo!==recorridoAnterior||verTechos!==techosVisibles;
  const precipitacionActiva=precipitacion.actualizar(camara.position,ahora,estadoLuz.lluvia??0,nivelGrafico,esInterior(),movimientoReducido.checked);
  const animacion=precipitacionActiva||ascensoresActivos||jugadoresEnMovimiento||puertasEnMovimiento||guardiaEnMovimiento||aguaEnMovimiento||recorrido.activo;
  recorridoAnterior=recorrido.activo;
  if(camaraPendiente||animacion||cambioModelo)quietaDesde=ahora;
  const usarPlano=calidad.reflejoPlano&&ahora-quietaDesde>=180;
  const cambioReflejo=usarPlano!==reflejoPlanoActivo;
  const elevadorEnMovimiento=ascensoresActivos;
  sombraPendiente=renderer.shadowMap.enabled&&(sombraPendiente||puertasEnMovimiento||elevadorEnMovimiento||cambioModelo);
  const actualizarSombra=sombraPendiente&&(cambioModelo||ahora-ultimaSombra>=calidad.intervaloSombra);
  if(!cambioModelo&&!animacion&&!camaraPendiente&&!cambioReflejo&&!actualizarSombra)return;
  escenaPendiente=camaraPendiente=false;
  if(cambioModelo){
    for(const nivel of zonaElevadores.niveles.values())nivel.cubierta.visible=recorrido.activo||interiorElevadores;
    for(const t of techosC)t.visible=verTechos;
    techosVisibles=verTechos;
  }
  if(cambioModelo||aguaEnMovimiento||jugadoresEnMovimiento)escena.updateMatrixWorld();
  if(cambioModelo||cambioReflejo){
    for(const espejo of espejos)espejo.usarReflejoPlano(usarPlano,cambioModelo);
    reflejoPlanoActivo=usarPlano;
  }
  if(actualizarSombra){
    renderer.shadowMap.needsUpdate=sol.shadow.needsUpdate=true;
    ultimaSombra=ahora;sombraPendiente=false;
  }
  actualizarEtiquetasDelEspejo();
  // La cámara principal, los espejos y las etiquetas comparten las matrices de este cuadro.
  escena.matrixWorldAutoUpdate=false;
  try{
    dibujarCampus();monitorGraficos.medir(ahora,cuadro===ultimoDibujo+1);ultimoDibujo=cuadro;
    if(etiquetas.domElement.style.display!=='none')etiquetas.render(escena,camara);
  }finally{
    escena.matrixWorldAutoUpdate=true;
  }
}
const vistaInicial=new URLSearchParams(location.search).get('vista');
const enlacePiso=/^piso-([1-9]|10|11)-([abcs])$/.exec(vistaInicial);
const enlacesB=['primer','segundo','tercer','cuarto','quinto','sexto','septimo','octavo','noveno','decimo','undecimo','duodecimo'];
const pisoAnteriorB=enlacesB.findIndex(nombre=>vistaInicial===nombre+'-piso-b')+1;
if(enlacePiso){
  if(enlacePiso[2]!=='s'||Number(enlacePiso[1])<=2)seleccionarPiso(enlacePiso[2].toUpperCase(),Number(enlacePiso[1])*(enlacePiso[2]==='s'?-1:1));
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
}else if(vistaInicial==='jardin-interior-b-c'){
  recorrido.salir();cambiarModelo('completo',false);controles.minDistance=1;
  const vista=campus.getObjectByName('Jardín interior y encuentro B-C · referencia 1 diciembre').userData.vista;
  camara.position.fromArray(vista.ojo);controles.target.fromArray(vista.mira);controles.update();
  mostrarInfo('Jardín interior · Unión B-C','Puerta gris junto al cerramiento del fondo, andén de acceso y jardín de hojas bajas. Referencia: última fotografía compartida.','TORRES B Y C','VISTA INTERIOR');
}else if(vistaInicial==='frente-video-3011'||vistaInicial==='union-b-c'){
  verFrenteVideo();
  if(vistaInicial==='union-b-c')encuadrarCampus(-7,10,-68,-21,4.5,-39);
}else if(vistaInicial==='torre-c'||!vistaInicial){
  cambiarModelo('completo',false);enfocarTorre('C');
}else{
  verTorreC('jardinCentral');
}
window.scrollTo(0,0);
animar();

// Modelo del campus y configuración disponibles para inspección:
window.SENATI3D={revisionBase:"977331d82be836f28f78b99703a2e4099ac49cb4",campus,torres,escena,CONFIG,arquitectura,pisosSuperiores,pisosC,jardines};

// Único punto de entrada desde el acceso; se reutiliza el campus existente.
export async function iniciarSesion(perfil,avisar=()=>{}){
  pausarSesion();modoSesion=perfil.modo;
  recorrido.personaje(perfil.personaje,perfil.uniforme);
  recorrido.permitir(perfil.modo!=='espectador');
  cambiarModelo('completo',false);
  controles.maxPolarAngle=perfil.modo==='espectador'?Math.PI-.02:Math.PI/2-.04;
  controles.minDistance=perfil.modo==='espectador'?.35:15;
  if(perfil.servidor&&perfil.modo!=='solitario')await multijugador.conectar(perfil.modo,avisar,{visor,usuarioId:perfil.id,soltarMovimiento:recorrido.soltarMovimiento});
  else avisar(perfil.modo==='solitario'?'Recorrido personal':'Cámara libre');
  sesionActiva=true;
  panelAmbiente.configurar(perfil.modo,perfil.servidor,performance.now());actualizarLuz(performance.now(),true);
  if(perfil.modo==='espectador'){
    vistaGeneral();
    controles.minDistance=.35;
    renderer.domElement.setAttribute('aria-label','Vista del campus en modo espectador. Arrastra para girar, usa el botón derecho para desplazar y la rueda para acercar.');
    document.querySelector('.viewer-help').textContent='Arrastra para girar · Botón derecho para desplazar · Rueda para acercar · Solo observación';
  }else{
    renderer.domElement.setAttribute('aria-label','Vista del campus. En modo recorrido usa WASD o flechas para moverte y la barra espaciadora para saltar.');
    recorrido.entrar();
  }
  redimensionar();invalidarEscena();
}
export function pausarSesion(){
  interfazEstudio.restaurarEtiquetas();
  interfazEstudio.cerrar();
  multijugador.desconectar();recorrido.salir();recorrido.permitir(false);sesionActiva=false;
}
