import assert from 'node:assert/strict';
import {THREE,mod} from './fixtures/entorno-three.mjs';
import {crearPuertasFachada} from '../js/puertas.js';

const {crearIngreso}=await mod('ingreso');
const escena=new THREE.Scene();
const ingreso=crearIngreso(escena,{x:69,z:-20,baseY:1.82});
const portones=ingreso.getObjectByName('Portones del ingreso');
const hojas=portones.children.filter(o=>o.userData.puertaInteractiva);
assert.equal(hojas.length,5);
const control=crearPuertasFachada(escena);
const bisagras=hojas.map(o=>o.getWorldPosition(new THREE.Vector3()).clone());
const postes=portones.children.filter(o=>o.name==='Columna metálica fija de extremo de rejas');
assert.equal(postes.length,2);
const posicionesPostes=postes.map(o=>o.getWorldPosition(new THREE.Vector3()).toArray());
for(const i of [0,2,4])control.alternar(hojas[i].children[0].children[0]);
for(let paso=0;paso<40;paso++){
  control.actualizar(.02);escena.updateMatrixWorld(true);
  for(const [i,hoja] of hojas.entries()){
    assert(hoja.getWorldPosition(new THREE.Vector3()).distanceTo(bisagras[i])<1e-8,'La bisagra permanece fija');
    const marco=hoja.children[0].getObjectByName('Marco horizontal');
    const centro=marco.geometry.boundingBox??(marco.geometry.computeBoundingBox(),marco.geometry.boundingBox);
    const punto=marco.localToWorld(centro.getCenter(new THREE.Vector3()));
    assert(punto.z>bisagras[i].z,'Todas las hojas abren hacia los torniquetes durante toda la apertura');
  }
}
for(const i of [0,2,4])control.alternar(hojas[i].children[0].children[0]);
for(let paso=0;paso<40;paso++)control.actualizar(.02);
assert(hojas.every(o=>o.rotation.y===0),'Todas cierran');
assert.deepEqual(postes.map(o=>o.getWorldPosition(new THREE.Vector3()).toArray()),posicionesPostes);
console.log('OK: cinco hojas con bisagras fijas, apertura interior tras ampliar el ingreso, parejas sincronizadas, cierre y postes fijos.');
const {crearNavegacion}=await mod('navegacion');
const nav=crearNavegacion(escena);
const centro=hojas[0].children[0].getWorldPosition(new THREE.Vector3());
const posicion=new THREE.Vector3(centro.x,1.82,centro.z-.8);
for(let i=0;i<60;i++)nav.mover(posicion,0,.025);
assert(posicion.z<centro.z-.25,'La reja cerrada bloquea incluso entre barrotes');
control.alternar(hojas[0].children[0].children[0]);
for(let i=0;i<40;i++)control.actualizar(.02);
for(let i=0;i<65;i++)nav.mover(posicion,0,.025);
assert(posicion.z>centro.z+.35,'La reja abierta permite atravesar el vano');
console.log('OK: recorrido bloqueado por reja cerrada y libre al abrirla.');
