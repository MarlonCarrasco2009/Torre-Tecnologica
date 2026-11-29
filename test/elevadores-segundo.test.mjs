import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as THREE from '../.preview/three.core.mjs';
import {CONFIG} from '../js/config.js';
import {crearPuertasFachada} from '../js/puertas.js';

// Mismo modelo que en el navegador, con Three.js local y sin dibujar las etiquetas.
const threeUrl=new URL('../.preview/three.core.mjs',import.meta.url).href;
registerHooks({resolve(nombre,contexto,siguiente){
  if(nombre==='three')return {url:threeUrl,shortCircuit:true};
  if(nombre==='three/addons/renderers/CSS2DRenderer.js'){
    const codigo=`export {Object3D as CSS2DObject} from '${threeUrl}'`;
    return {url:'data:text/javascript,'+encodeURIComponent(codigo),shortCircuit:true};
  }
  return siguiente(nombre,contexto);
}});
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
const {crearPiso1}=await import('../js/floors/piso1.js');
const {crearServicioElevadores,cotaPiso}=await import('../js/elevadores.js');
const {crearNavegacion}=await import('../js/navegacion.js');
const {compactarFranja}=await import('../js/franja-campus.js');
const torre=crearPiso1(CONFIG.torres.B,[],new THREE.Group());
torre.scale.z=CONFIG.escalaLongitudinalCampus;
torre.updateMatrixWorld(true);
const zona=torre.getObjectByName('Área de elevadores').userData.zonaElevadores;
const servicio=crearServicioElevadores(zona);
const nivel=zona.niveles.get(2).grupo;
const losaSuperior=torre.getObjectByName('Losa del tercer piso de Torre B');
const baseLosa=new THREE.Box3().setFromObject(losaSuperior).min.y;
const cierres=nivel.getObjectsByProperty('name','Cierre exterior junto al pasillo de elevadores · B2');
const vest11=zona.niveles.get(11).grupo;
const pretil11=vest11.getObjectByName('Pretil del extremo del vestíbulo · B11').getObjectByName('Pretil blanco de la pasarela');
const cajaPretil11=new THREE.Box3().setFromObject(pretil11,true);
for(const cierre of vest11.getObjectsByProperty('name','Cierre exterior junto al pasillo de elevadores · B11')){
  assert.equal(pretil11.material[1],cierre.material);
  assert(Math.abs(cajaPretil11.min.x-new THREE.Box3().setFromObject(cierre,true).min.x)<.00001);
}
assert.equal(cierres.length,2);
for(const cierre of cierres){
  const cima=new THREE.Box3().setFromObject(cierre).max.y;
  assert(Math.abs(cima-baseLosa)<.00001,'La fachada de B2 toca la cara inferior de la losa de B3');
}
const navegacion=crearNavegacion(torre);
function verificarEscaleraSuperior(llegada){
  const tramo=torre.getObjectByName('Escalera desde el descanso de giro · B'+(llegada-1));
  const primerPaso=tramo.getObjectByName('Escalón 1 · tramo 1');
  const inicio=tramo.localToWorld(new THREE.Vector3(primerPaso.position.x-.4,0,0));
  const descanso=torre.getObjectByName('Piso junto a la pared blanca del descanso · B'+llegada);
  const centro=new THREE.Box3().setFromObject(descanso).getCenter(new THREE.Vector3());
  const fin=new THREE.Vector3(centro.x,cotaPiso(llegada),inicio.z);
  const caminante=inicio.clone();
  for(const destino of [fin,inicio]){
    const dx=destino.x-caminante.x,pasos=Math.ceil(Math.abs(dx)/.035);
    for(let i=0;i<pasos;i++)navegacion.mover(caminante,dx/pasos,0);
    assert(caminante.distanceTo(destino)<.01,'Subida y bajada continua del piso '+llegada);
  }
}
verificarEscaleraSuperior(4);
verificarEscaleraSuperior(5);
verificarEscaleraSuperior(6);
verificarEscaleraSuperior(7);
verificarEscaleraSuperior(8);
verificarEscaleraSuperior(9);
verificarEscaleraSuperior(10);
verificarEscaleraSuperior(11);
const tramoB3=torre.getObjectByName('Escalera desde el descanso de giro · B2');
const primerPaso=tramoB3.getObjectByName('Escalón 1 · tramo 1');
const arranque=tramoB3.localToWorld(new THREE.Vector3(primerPaso.position.x-.4,0,0));
const pisoB3=new THREE.Box3().setFromObject(torre.getObjectByName('Piso junto a la pared blanca del descanso · B3'));
const posicion=arranque.clone();
for(const [x,y] of [[pisoB3.getCenter(new THREE.Vector3()).x,cotaPiso(3)],[arranque.x,cotaPiso(2)]]){
  const dx=x-posicion.x,pasos=Math.ceil(Math.abs(dx)/.035);
  for(let i=0;i<pasos;i++)navegacion.mover(posicion,dx/pasos,0);
  assert(Math.abs(posicion.x-x)<.01&&Math.abs(posicion.y-y)<.001,'Paso continuo entre el arranque de B2 y la losa de B3');
}
const descanso=new THREE.Box3().setFromObject(torre.getObjectByName('Piso de llegada de la escalera junto a los elevadores'));
const cierre=new THREE.Box3().setFromObject(torre.getObjectByName('Pared blanca transversal del descanso superior'));
assert(Math.abs(descanso.max.x-cierre.min.x)<.00001,'El descanso termina en la cara interior del muro');
const retorno=torre.getObjectByName('Escalera de retorno al segundo piso');
const ejes=retorno.children.filter(o=>o.geometry?.type==='CylinderGeometry')
  .map(o=>o.getWorldPosition(new THREE.Vector3()).z);
const muroLateral=new THREE.Box3().setFromObject(torre.getObjectByName('Pared divisoria entre escalera y biblioteca'));
assert(descanso.min.z<Math.min(...ejes)&&Math.abs(descanso.min.z-muroLateral.max.z)<.00001,
  'La losa cubre el espacio entre la baranda exterior y la pared');
const rellano=new THREE.Box3().setFromObject(torre.getObjectByName('Llegada al segundo piso'));
const juntaX=rellano.getCenter(new THREE.Vector3()).x;
for(let dz=-.05;dz<=.24*CONFIG.escalaLongitudinalCampus+.05;dz+=.01){
  assert(Math.abs(navegacion.altura(juntaX,rellano.max.z+dz,descanso.max.y)-descanso.max.y)<.001,
    'El rellano y el piso contiguo forman una superficie continua');
}
const extension=new THREE.Box3().setFromObject(nivel.getObjectByName('Descanso junto al último elevador'));
const paso=extension.getCenter(new THREE.Vector3());
paso.set(paso.x,extension.max.y,extension.max.z+.4);
const destino=extension.min.z-.25;
const hoja=nivel.getObjectByName('Acceso azul del vestíbulo al descanso').children.find(o=>o.userData.puertaInteractiva);
for(let i=0;i<25;i++)navegacion.mover(paso,0,-.04);
assert(paso.z>extension.max.z,'La puerta cerrada impide entrar');
const puertas=crearPuertasFachada(torre);
assert(puertas.alternar(hoja.children[0]));
for(let i=0;i<40;i++)puertas.actualizar(.02);
for(let i=0;i<150&&paso.z>destino;i++)navegacion.mover(paso,0,-.04);
assert(paso.z<=destino&&Math.abs(paso.y-extension.max.y)<.001,'Paso a nivel del vestíbulo al descanso');
const pisoEscalera=torre.getObjectByName('Piso superior sobre el tramo junto a los elevadores');
const losa=new THREE.Box3().setFromObject(pisoEscalera);
// Cruza la junta del descanso por encima del paño exterior del ramal inferior.
for(const distancia of [.3,.8,1.2]){
  for(let dz=-.3;dz<=.3;dz+=.02){
    const altura=navegacion.altura(losa.min.x+distancia,losa.max.z+dz,losa.max.y);
    assert(altura!==null&&Math.abs(altura-losa.max.y)<.001,'Junta plana entre escalera y ampliación');
  }
}

function avanzarHasta(fase){
  for(let i=0;i<300&&servicio.fase!==fase;i++)servicio.actualizar(.05);
  assert.equal(servicio.fase,fase);
}

assert.equal(zona.cabinas.length,6);
for(const c of zona.cabinas){
  servicio.reiniciar(2);
  const centro=zona.grupo.localToWorld(new THREE.Vector3(c.x,cotaPiso(2)+1.5,c.z));
  const cabina=new THREE.Box3().setFromObject(c.grupo);
  for(const signo of [-1,1]){
    const rayo=new THREE.Raycaster(centro,new THREE.Vector3(signo,0,0));
    const impacto=rayo.intersectObject(nivel)[0];
    assert(impacto,'Hay un muro a cada lado del hueco');
    const holgura=signo>0?impacto.point.x-cabina.max.x:cabina.min.x-impacto.point.x;
    assert(holgura>.05&&holgura<.3,'El muro delimita el hueco dejando espacio para la cabina');
  }
  const pasoInterior=cabina.clone().expandByScalar(-.12);
  pasoInterior.min.y=cotaPiso(1)+3;
  pasoInterior.max.y=cotaPiso(3)+1;
  nivel.traverseVisible(objeto=>{
    if(objeto.isMesh)assert(!pasoInterior.intersectsBox(new THREE.Box3().setFromObject(objeto)),
      `El paso vertical de la cabina ${c.id} está libre`);
  });

  const pos=zona.grupo.localToWorld(new THREE.Vector3(c.x,cotaPiso(2),c.z+c.frente*1.9));
  assert.equal(servicio.cercano(pos)?.id,c.id);
  assert(servicio.usar(pos));
  avanzarHasta('dentro');
  for(const piso of [1,2,3,4,5,6,7,8,9,10,11]){
    assert(servicio.viajar(piso,pos));
    avanzarHasta('dentro');
    assert.equal(servicio.piso,piso);
    assert(Math.abs(pos.y-cotaPiso(piso))<.001);
  }
  assert(servicio.salir(pos));
  avanzarHasta('libre');
  navegacion.refrescar();
  const salida=pos.clone();
  navegacion.mover(pos,0,c.frente*.2);
  assert((pos.z-salida.z)*c.frente>.19,'Se puede seguir caminando al salir al vestíbulo');
  assert(servicio.usar(pos),'La misma cabina atiende la llamada desde el piso 11');
  avanzarHasta('dentro');
  assert(servicio.viajar(2,pos));
  avanzarHasta('dentro');
}
const planta3=torre.getObjectByName('Piso 3 - Torre B');
const planta4=torre.getObjectByName('Piso 4 - Torre B');
const planta5=torre.getObjectByName('Piso 5 - Torre B');
const planta6=torre.getObjectByName('Piso 6 - Torre B');
const planta7=torre.getObjectByName('Piso 7 - Torre B');
const planta8=torre.getObjectByName('Piso 8 - Torre B');
const planta9=torre.getObjectByName('Piso 9 - Torre B');
assert.equal(planta9.getObjectByName('Columna interior del salón frontal · B9'),undefined);
const planta10=torre.getObjectByName('Piso 10 - Torre B');
const planta11=torre.getObjectByName('Piso 11 - Torre B');
const losa12=torre.getObjectByName('Piso 12 - Torre B');
const nombreColumnaJardin='Columna de esquina del jardín ampliado junto a Torre B';
const columna12=losa12.getObjectByName(nombreColumnaJardin);
const cajaColumna12=new THREE.Box3().setFromObject(columna12,true);
const cajaColumna11=new THREE.Box3().setFromObject(planta11.getObjectByName(nombreColumnaJardin),true);
for(const eje of ['x','z']){
  assert(Math.abs(cajaColumna12.min[eje]-cajaColumna11.min[eje])<.00001);
  assert(Math.abs(cajaColumna12.max[eje]-cajaColumna11.max[eje])<.00001);
}
const cierre12=losa12.getObjectByName('Cierre horizontal del piso 12');
assert.equal(cierre12.children.length,3);
const franjas12=cierre12.getObjectsByProperty('name','Franja horizontal · B12');
assert.equal(franjas12.length,2);
const [inferior12,superior12]=franjas12.map(franja=>new THREE.Box3().setFromObject(franja,true));
assert(Math.abs(inferior12.min.y-cajaColumna12.min.y)<.00001);
assert(inferior12.max.y<superior12.min.y);
assert(Math.abs(superior12.max.y-cajaColumna12.max.y)<.00001);
const cajaMuro12=new THREE.Box3().setFromObject(cierre12,true);
assert(Math.abs(cajaMuro12.min.y-cajaColumna12.min.y)<.00001);
assert(Math.abs(cajaMuro12.max.y-cajaColumna12.max.y)<.00001);
assert(Math.abs(cajaMuro12.max.z-cajaColumna12.min.z)<.00001);
assert(cierre12.children.every(pieza=>pieza.material===columna12.material));
const frente12=losa12.getObjectByName('Muros escalonados del frente · B12');
assert.equal(frente12.children.length,3);
const cajasFrente12=frente12.children.map(pieza=>{
  assert.equal(pieza.material,columna12.material);
  return new THREE.Box3().setFromObject(pieza,true);
});
assert(cajasFrente12[0].max.y>cajasFrente12[2].max.y&&cajasFrente12[2].max.y>cajasFrente12[1].max.y);
assert(Math.abs(cajasFrente12[2].max.x-cajaColumna12.min.x)<.00001);
const salientesB=torre.getObjectsByProperty('name','Paño saliente de la fachada frontal · Torre B');
assert.equal(salientesB.length,2);
for(const [i,saliente] of salientesB.entries()){
  const caja=new THREE.Box3().setFromObject(saliente,true);
  const remate=cajasFrente12[i*2];
  assert(Math.abs(caja.min.y-.08)<.00001&&Math.abs(caja.max.y-remate.max.y)<.00001);
  assert(Math.abs(caja.min.z-remate.max.z)<.00001&&Math.abs(caja.max.z-caja.min.z-.80)<.00001);
  assert(Math.abs(caja.min.x-remate.min.x)<.00001);
  assert(Math.abs(caja.max.x-(i===0?remate.max.x:cajaColumna12.max.x))<.00001);
}
const fondo12=losa12.getObjectByName('Muros escalonados del fondo · B12');
const salientesTraseros=torre.getObjectsByProperty('name','Paño saliente de la fachada trasera · Torre B');
for(const [fachada,panel,signo] of [['frontal',salientesB[0],1],['trasera',salientesTraseros[0],-1]]){
  const logo=torre.getObjectByName('Logo SENATI de la fachada '+fachada);
  assert.equal(logo.material.color.getHex(),0x00448e);
  assert.equal(logo.geometry.parameters.options.depth,.18);
  assert.equal(logo.geometry.parameters.shapes.length,7);
  assert.equal(logo.scale.z*CONFIG.escalaLongitudinalCampus,1);
  assert.equal(logo.position.x,panel.position.x);
  assert((logo.position.z-panel.position.z)*signo>panel.geometry.parameters.depth/2);
  assert.equal(Math.cos(logo.rotation.y),signo);
}
assert.equal(salientesTraseros.length,2);
for(const [i,saliente] of salientesTraseros.entries()){
  const caja=new THREE.Box3().setFromObject(saliente,true);
  const remate=new THREE.Box3().setFromObject(fondo12.children[i*2],true);
  assert(Math.abs(caja.min.x-remate.min.x)<.00001&&Math.abs(caja.max.x-remate.max.x)<.00001);
  assert(Math.abs(caja.min.y-.08)<.00001&&Math.abs(caja.max.y-remate.max.y)<.00001);
  assert(Math.abs(caja.max.z-remate.min.z)<.00001&&Math.abs(caja.max.z-caja.min.z-.80)<.00001);
  assert.equal(saliente.material,columna12.material);
}
assert.deepEqual(fondo12.children.map(pieza=>pieza.geometry.parameters.height),
  frente12.children.map(pieza=>pieza.geometry.parameters.height));
assert(fondo12.children.every(pieza=>pieza.material===columna12.material));
const viga12=losa12.getObjectByName('Viga entre los muros escalonados · B12');
const cajaViga12=new THREE.Box3().setFromObject(viga12,true);
const extremoFondo12=new THREE.Box3().setFromObject(fondo12.children[0],true);
assert(Math.abs(cajaViga12.min.z-extremoFondo12.max.z)<.00001);
assert(Math.abs(cajaViga12.max.z-cajasFrente12[0].min.z)<.00001);
for(const extremo of [extremoFondo12,cajasFrente12[0]]){
  assert(Math.abs(cajaViga12.max.y-extremo.max.y)<.00001);
  assert(Math.abs(cajaViga12.min.x-extremo.min.x)<.00001);
}
assert.equal(viga12.material,columna12.material);
const muroBajo12=losa12.getObjectByName('Muro bajo entre los muros escalonados · B12');
assert.equal(muroBajo12.children.length,0);
assert.equal(muroBajo12.material,columna12.material);
const cajaInferior12=new THREE.Box3().setFromObject(muroBajo12,true);
assert(Math.abs(cajaInferior12.max.y-cajaInferior12.min.y-5.28)<.00001);
assert(cajaInferior12.max.y<cajaViga12.min.y);
for(const eje of ['x','z']){
  assert(Math.abs(cajaInferior12.min[eje]-cajaViga12.min[eje])<.00001);
  assert(Math.abs(cajaInferior12.max[eje]-cajaViga12.max[eje])<.00001);
}
assert(Math.abs(cajaInferior12.min.y-cajaColumna12.min.y)<.00001);
assert.equal(losa12.getObjectByName('Viga intermedia entre los muros escalonados · B12'),undefined);
assert(Math.abs(cajaViga12.max.y-cajaViga12.min.y-1.60)<.00001);
const franjaRemate12=losa12.getObjectByName('Franja exterior al pie del remate · B12');
assert.equal(franjaRemate12.material,columna12.material);
const columnasExtremo12=losa12.getObjectsByProperty('name','Columna de extremo bajo la viga · B12');
assert.equal(columnasExtremo12.length,2);
for(const columna of columnasExtremo12){
  const caja=new THREE.Box3().setFromObject(columna,true);
  assert(Math.abs(caja.min.y-cajaInferior12.max.y)<.00001&&Math.abs(caja.max.y-cajaViga12.min.y)<.00001);
  assert(Math.abs(caja.min.x-cajaViga12.min.x)<.00001&&Math.abs(caja.max.x-cajaViga12.max.x)<.00001);
}
assert.equal(losa12.children.length,11);
const panos12=losa12.children.filter(pieza=>!columnasExtremo12.includes(pieza)&&pieza!==columna12&&pieza!==cierre12&&pieza!==frente12&&pieza!==fondo12&&pieza!==viga12&&pieza!==muroBajo12&&pieza!==franjaRemate12).map(pieza=>{
  assert(pieza.isMesh&&pieza.children.length===0);
  const caja=new THREE.Box3().setFromObject(pieza,true);
  assert(Math.abs(caja.min.y-cotaPiso(11)-CONFIG.altoPiso)<.00001);
  return caja;
});
assert(Math.abs(panos12[0].max.y-panos12[1].max.y)<.00001);
assert(Math.abs(cajaColumna12.min.y-panos12[0].max.y)<.00001);
assert(Math.abs(cajaColumna12.max.y-cajaColumna12.min.y-CONFIG.altoPiso*1.5)<.00001);
assert(Math.abs(panos12[0].max.z-panos12[1].min.z)<.00001);
assert(!zona.niveles.has(12));
const retiradas11=['División del salón frontal con recuadro','Acceso azul junto a la columna frontal'];
for(const nombre of retiradas11)assert.equal(planta11.getObjectByName(nombre+' · B11'),undefined);
const columnaFrontal11=planta11.getObjectByName('Columna interior del salón frontal · B11');
const cajaFrontal11=new THREE.Box3().setFromObject(columnaFrontal11,true);
assert(Math.abs(cajaFrontal11.min.y-cotaPiso(11))<.00001);
assert(Math.abs(cajaFrontal11.max.y-cotaPiso(11)-CONFIG.altoPiso)<.00001);
const columnaEsquina11=planta11.getObjectByName('Columna de esquina del salón posterior · B11');
const cajaEsquina11=new THREE.Box3().setFromObject(columnaEsquina11,true);
assert(Math.abs(cajaEsquina11.min.y-cotaPiso(11))<.00001);
assert(Math.abs(cajaEsquina11.max.y-cotaPiso(11)-CONFIG.altoPiso)<.00001);
const comunes11=planta11.children.filter(pieza=>pieza!==columnaFrontal11&&pieza!==columnaEsquina11);
assert.equal(comunes11.length,planta9.children.length);
for(const [i,pieza] of planta9.children.entries()){
  const copia=comunes11[i];
  assert.equal(copia.name,pieza.name.replace(/B9/g,'B11').replace('noveno piso','undécimo piso').replace('Piso 9','Piso 11'));
  const esperado=new THREE.Box3().setFromObject(pieza,true).translate(new THREE.Vector3(0,cotaPiso(11)-cotaPiso(9),0));
  const real=new THREE.Box3().setFromObject(copia,true);
  if(!esperado.isEmpty())assert(esperado.min.distanceTo(real.min)<.00001&&esperado.max.distanceTo(real.max)<.00001,pieza.name);
}
assert(planta11.getObjectByName('Puerta azul del aula en L · B11').children.some(hoja=>hoja.userData.puertaInteractiva));
const division10=planta10.getObjectByName('División del salón frontal con recuadro · B10');
assert.equal(division10.children.length,3);
const acceso10=planta10.getObjectByName('Acceso azul junto a la columna frontal · B10');
assert(acceso10.children.some(pieza=>pieza.userData.puertaInteractiva));
const recuadroPosterior10=planta10.getObjectByName('Tabiques junto al pasillo del salón posterior · B10');
assert.equal(recuadroPosterior10.children.length,4);
for(const lado of ['izquierda','derecha']){
  const acceso=recuadroPosterior10.getObjectByName('Puerta azul '+lado+' del salón posterior · B10');
  assert(acceso.children.some(pieza=>pieza.userData.puertaInteractiva));
}
const ladosHueco10=planta10.getObjectsByProperty('name','Muro lateral a los lados del hueco · B10');
assert.equal(ladosHueco10.length,2);
const columnaEntreHuecos10=planta10.getObjectByName('Columna rectangular entre los huecos · B10');
const cajaColumna10=new THREE.Box3().setFromObject(columnaEntreHuecos10,true);
assert(Math.abs(cajaColumna10.min.y-cotaPiso(10))<.00001);
assert(Math.abs(cajaColumna10.max.y-cotaPiso(10)-CONFIG.altoPiso)<.00001);
const copias10=planta10.children.filter(pieza=>pieza!==division10&&pieza!==acceso10&&pieza!==recuadroPosterior10&&pieza!==columnaEntreHuecos10&&!ladosHueco10.includes(pieza));
const originales9=planta9.children.filter(pieza=>pieza.name!=='Puerta azul del aula en L · B9'&&!(['Muro del pasillo frontal · B9','Muro en L del aula · B9'].includes(pieza.name)
  &&pieza.geometry.parameters.depth>pieza.geometry.parameters.width));
assert.equal(copias10.length,originales9.length);
for(const [i,pieza] of originales9.entries()){
  const copia=copias10[i];
  assert.equal(copia.name,pieza.name.replace(/B9/g,'B10').replace('noveno piso','décimo piso').replace('Piso 9','Piso 10'));
  const esperado=new THREE.Box3().setFromObject(pieza,true).translate(new THREE.Vector3(0,cotaPiso(10)-cotaPiso(9),0));
  const real=new THREE.Box3().setFromObject(copia,true);
  if(!esperado.isEmpty())assert(esperado.min.distanceTo(real.min)<.00001&&esperado.max.distanceTo(real.max)<.00001,pieza.name);
}
const piezasParaNoveno=planta8.children.filter(pieza=>pieza.name!=='Columna interior del salón frontal · B8');
assert.equal(planta9.children.length,piezasParaNoveno.length);
for(const [i,pieza] of piezasParaNoveno.entries()){
  const copia=planta9.children[i];
  assert.equal(copia.name,pieza.name.replace(/B8/g,'B9').replace('octavo piso','noveno piso').replace('Piso 8','Piso 9'));
  const esperado=new THREE.Box3().setFromObject(pieza,true).translate(new THREE.Vector3(0,cotaPiso(9)-cotaPiso(8),0));
  const real=new THREE.Box3().setFromObject(copia,true);
  if(!esperado.isEmpty())assert(esperado.min.distanceTo(real.min)<.00001&&esperado.max.distanceTo(real.max)<.00001,pieza.name);
}
const muros8=planta8.getObjectsByProperty('name','Muro del pasillo frontal · B8');
assert.equal(muros8.length,2);
const puerta8=planta8.getObjectByName('Puerta azul del entrante frontal · B8');
assert(puerta8.children.some(hoja=>hoja.userData.puertaInteractiva));
assert(muros8.every(pieza=>Math.abs(Math.min(pieza.geometry.parameters.width,pieza.geometry.parameters.depth)-.16)<1e-6));
const murosRetirados=['División central frontal','Retorno interior junto al pasillo',
  'Acceso al aula frontal','Cierre del pasillo hasta los elevadores'];
for(const nombre of murosRetirados)assert.equal(planta8.getObjectByName(nombre+' · B8'),undefined);
assert.equal(planta8.getObjectByName('Tabiques interiores del salón junto a la escalera · B8'),undefined);
const originales6=planta6.children.filter(pieza=>!murosRetirados.some(nombre=>pieza.name===nombre+' · B6'));
const columnaSalon8=planta8.getObjectByName('Columna interior del salón frontal · B8');
const cajaColumna8=new THREE.Box3().setFromObject(columnaSalon8,true);
assert(Math.abs(cajaColumna8.min.y-cotaPiso(8))<.00001);
assert(Math.abs(cajaColumna8.max.y-cotaPiso(8)-CONFIG.altoPiso)<.00001);
const compartidas8=planta8.children.filter(pieza=>!muros8.includes(pieza)&&pieza!==puerta8&&pieza!==columnaSalon8);
assert.equal(compartidas8.length,originales6.length);
for(const [i,pieza] of originales6.entries()){
  const copia=compartidas8[i];
  assert.equal(copia.name,pieza.name.replace(/B6/g,'B8').replace('sexto piso','octavo piso').replace('Piso 6','Piso 8'));
  const esperado=new THREE.Box3().setFromObject(pieza,true).translate(new THREE.Vector3(0,cotaPiso(8)-cotaPiso(6),0));
  const real=new THREE.Box3().setFromObject(copia,true);
  if(!esperado.isEmpty())assert(esperado.min.distanceTo(real.min)<.00001&&esperado.max.distanceTo(real.max)<.00001,pieza.name);
}
const transversal7=planta7.getObjectByName('Pared transversal junto al entrante · B7');
assert(transversal7);
const retorno7=planta7.getObjectsByProperty('name','Retorno interior junto al pasillo · B7')
  .find(pieza=>Math.abs(pieza.position.z-transversal7.position.z)<.00001);
assert(retorno7);
assert.equal(transversal7.geometry.parameters.height,retorno7.geometry.parameters.height);
const cierreEscalera7=planta7.getObjectByName('Cierre lateral del entrante junto a la escalera · B7');
assert(cierreEscalera7);
const divisionesSalon=planta7.getObjectByName('Tabiques interiores del salón junto a la escalera · B7');
assert.equal(divisionesSalon.children.length,6);
const copias7=planta7.children.filter(pieza=>pieza!==transversal7&&pieza!==cierreEscalera7&&pieza!==divisionesSalon);
assert.equal(planta7.getObjectByName('División central frontal · B7'),undefined);
assert.equal(planta7.getObjectByName('Puerta azul del aula en L · B7'),undefined);
const piezasCompartidas=planta6.children.filter(pieza=>pieza.name!=='División central frontal · B6'
  &&pieza.name!=='Puerta azul del aula en L · B6'
  &&!(pieza.name==='Muro en L del aula · B6'&&pieza.geometry.parameters.width>pieza.geometry.parameters.depth));
assert.equal(copias7.length,piezasCompartidas.length);
for(const [i,pieza] of piezasCompartidas.entries()){
  const copia=copias7[i];
  assert.equal(copia.name,pieza.name.replace(/B6/g,'B7').replace('sexto piso','séptimo piso').replace('Piso 6','Piso 7'));
  const esperado=new THREE.Box3().setFromObject(pieza,true).translate(new THREE.Vector3(0,cotaPiso(7)-cotaPiso(6),0));
  const real=new THREE.Box3().setFromObject(copia,true);
  if(!esperado.isEmpty())assert(esperado.min.distanceTo(real.min)<.00001&&esperado.max.distanceTo(real.max)<.00001,pieza.name);
}
for(const nombre of ['Columna de esquina del jardín ampliado junto a Torre B','Losa del quinto piso de Torre B',
  'División central frontal · B5','Retorno interior junto al pasillo · B5','Acceso al aula frontal · B5']){
  const origen=planta5.getObjectsByProperty('name',nombre);
  const copia=planta6.getObjectsByProperty('name',nombre.replace('quinto','sexto').replace('B5','B6'));
  assert(origen.length>0);
  assert.equal(copia.length,origen.length,nombre);
  origen.forEach((pieza,i)=>{
    const esperado=new THREE.Box3().setFromObject(pieza,true).translate(new THREE.Vector3(0,cotaPiso(6)-cotaPiso(5),0));
    const real=new THREE.Box3().setFromObject(copia[i],true);
    assert(esperado.min.distanceTo(real.min)<.00001&&esperado.max.distanceTo(real.max)<.00001,nombre);
  });
}
for(const nombre of ['Columna de esquina del jardín ampliado junto a Torre B','Puerta azul del aula en L · B4',
  'Losa del cuarto piso de Torre B']){
  const inferior=new THREE.Box3().setFromObject(planta4.getObjectByName(nombre),true);
  const superior=new THREE.Box3().setFromObject(planta5.getObjectByName(nombre.replace('B4','B5').replace('cuarto','quinto')),true);
  inferior.translate(new THREE.Vector3(0,cotaPiso(5)-cotaPiso(4),0));
  assert(inferior.min.distanceTo(superior.min)<.00001&&inferior.max.distanceTo(superior.max)<.00001,nombre);
}
assert.equal(planta4.getObjectsByProperty('name','Acceso azul al aula · B4').length,0);
assert.equal(planta4.getObjectsByProperty('name','Muro en L del aula · B4').length,2);
assert(planta4.getObjectByName('Puerta azul del aula en L · B4').children.some(o=>o.userData.puertaInteractiva));
assert.equal(planta3.getObjectsByProperty('name','Acceso azul al aula · B3').length,2);
const columna4=new THREE.Box3().setFromObject(planta4.getObjectByName('Columna de esquina del jardín ampliado junto a Torre B'));
assert(Math.abs(columna4.min.y-cotaPiso(4))<.00001);
servicio.reiniciar(1);
const cabina4=zona.cabinas[0];
const llamada4=zona.grupo.localToWorld(new THREE.Vector3(cabina4.x,cotaPiso(4),cabina4.z+cabina4.frente*1.9));
assert(servicio.usar(llamada4),'Se puede llamar al elevador tras llegar por la escalera');
avanzarHasta('dentro');
assert.equal(servicio.piso,4);
for(const nombre of ['Rampa ploma del acceso azul','Baranda lateral de la rampa','Escalón junto a la rampa']){
  assert(torre.getObjectByName(nombre+' · B2'));
  assert(!planta3.getObjectByName(nombre+' · B3'));
}
for(const tramo of losaSuperior.children){
  assert(Math.abs(new THREE.Box3().setFromObject(tramo).max.y-cotaPiso(3))<.00001,
    'El piso terminado del aula y el pasillo quedan a la misma altura en B3');
}
assert(planta3.getObjectByName('Puerta blanca del cuarto posterior · B3'));
const vest3=zona.niveles.get(3);
const salida3=vest3.grupo.localToWorld(new THREE.Vector3(zona.ancho/2-.5,0,0));
const inicioX=salida3.x;
for(let i=0;i<80;i++)navegacion.mover(salida3,.05,0);
assert(salida3.x>inicioX+3.9,'Se puede caminar desde el vestíbulo al pasillo exterior del tercer piso');
assert(Math.abs(salida3.y-cotaPiso(3))<.001,'El acceso permanece a nivel');
// La compactación mueve el núcleo como unidad y deforma la losa por separado.
torre.scale.z=1;
const campus=new THREE.Group();
campus.add(torre);
compactarFranja(campus);
campus.updateMatrixWorld(true);
for(const piso of [2,3,4,5,6,7,8,9,10,11]){
  const losa=torre.getObjectByName(`Losa del ${['segundo','tercer','cuarto','quinto','sexto','séptimo','octavo','noveno','décimo','undécimo'][piso-2]} piso de Torre B`);
  for(const cabina of zona.cabinas){
    const sueloCabina=cabina.grupo.children[0];
    const hueco=new THREE.Box3().setFromObject(sueloCabina,true);
    hueco.min.y=cotaPiso(piso)-.1;
    hueco.max.y=cotaPiso(piso);
    for(const pieza of losa.children){
      assert(!hueco.intersectsBox(new THREE.Box3().setFromObject(pieza,true)),
        `La losa del piso ${piso} deja libre el hueco de la cabina ${cabina.id}`);
    }
  }
}
console.log('OK: planta B11 alineada, escalera de ida y vuelta y seis cabinas con parada en el undécimo piso.');
