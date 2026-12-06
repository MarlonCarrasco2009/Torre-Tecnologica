// Reutiliza el campus real y sus comprobaciones de circulación y escaleras.
import {campusPrueba,navegacionPrueba} from './frente-video.test.mjs';
import assert from 'node:assert/strict';
const {crearCatalogo}=await import('../js/interfaz/catalogo.js');
const catalogo=crearCatalogo(campusPrueba);
console.log('CATALOGO',catalogo.entradas.length);
console.log('POR TORRE',Object.fromEntries(['A','B','C'].map(t=>[t,catalogo.entradas.filter(r=>r.torre===t).length])));
for(const codigo of ['C-200','C-301','C-503','C-604']){
  const [r]=catalogo.buscar(codigo);assert(r,codigo);assert.equal(r.piso,Number(codigo.slice(2,-2)));
  assert(r.tamano.x>2&&r.tamano.z>2);assert(!r.caracteristicas.some(t=>/146/.test(t)));
  const suelo=r.suelos[0];let anterior=[];for(let o=suelo;o;o=o.parent){anterior.push([o,o.visible]);o.visible=true;}
  assert.equal(catalogo.deImpacto({object:suelo,point:r.centro}).clave,r.clave);
  suelo.visible=false;assert.equal(catalogo.deImpacto({object:suelo,point:r.centro}),null);
  for(const [o,v] of anterior)o.visible=v;
}
assert.equal(catalogo.buscar('cafeteria c-100').length,1);
assert(catalogo.buscar('cafeteria')[0].caracteristicas.includes('Capacidad indicada: 146 personas'));
assert.equal(catalogo.buscar('ss.hh. accesible').length,1);
assert.equal(catalogo.buscar('C-200',{torre:'A'}).length,0);
assert(!catalogo.entradas.some(r=>r.nombre==='Ambientes C'));
assert(!catalogo.entradas.some(r=>r.objetos.some(o=>o.parent.name.includes('Aulas y patios abiertos'))));
assert(catalogo.buscar('Salón frontal',{torre:'B',piso:5}).length>=2,'Separar los salones de B por su tabique central');
assert(catalogo.buscar('Biblioteca')[0].suelo>1.8,'La cámara parte del suelo, no de la base de la losa');
assert(campusPrueba.getObjectByName('SENATI en el directorio del pasadizo'));
assert(campusPrueba.getObjectByName('Difusor blanco del pasadizo'));
const T=await import('../vendor/three.core.js');
const directorio=new T.Box3().setFromObject(campusPrueba.getObjectByName('Directorio del patio'),true);
const posicionDirectorio=directorio.getCenter(new T.Vector3());
assert(posicionDirectorio.x>-12&&posicionDirectorio.x<-8,'Directorio junto al borde de B');
assert(directorio.min.y>1.7&&directorio.max.y<4.5,'Directorio apoyado a la cota del patio');
for(const r of catalogo.entradas)assert([r.suelo,r.tamano.x,r.tamano.z].every(Number.isFinite));
console.log('Selección de ambientes, filtros, pisos, visibilidad y datos: OK');

// Una única circulación longitudinal por B y jardines realmente unidos a C.
function ir(p,x,z){
  for(let i=0;i<850;i++){
    const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<.035)break;
    navegacionPrueba.mover(p,dx/d*Math.min(.05,d),dz/d*Math.min(.05,d));
  }
  assert(Math.hypot(x-p.x,z-p.z)<.08,`Paseo B–C bloqueado hacia ${x},${z}: ${p.toArray()}`);
}
const paseoB=new T.Vector3(-7,1.83,-17.5);ir(paseoB,-7,19.7);ir(paseoB,-7,-17.5);
const adosados=campusPrueba.getObjectByName('Jardines adosados al muro de Torre C');
const caja=o=>new T.Box3().setFromObject(o,true);
const vestibulo=caja(campusPrueba.getObjectByName('Pavimento · Acceso a los tres servicios higiénicos'));
assert.equal(adosados.userData.sectores.length,2);
const tierras=adosados.getObjectsByProperty('name','Césped · exclusivamente primer piso').map(caja);
assert.equal(tierras.length,2,'Dos superficies adosadas además del cantero de Comunicaciones');
const entradaCafe=adosados.userData.pasos.find(p=>p.id==='cafeteria');
assert(adosados.userData.sectores.every(s=>s.hastaZ<=entradaCafe.desde),'El lado de llegada a la cafetería queda pavimentado');
assert(!campusPrueba.getObjectByName('Puerta doble de cocina al patio'));
assert(campusPrueba.getObjectByName('Nicho lateral de servicio · puerta doble'));
assert(campusPrueba.getObjectByName('Alcorque circular junto a la mampara'));
const llegadaCafe=new T.Vector3(-7,1.83,20.2);
ir(llegadaCafe,-16.7,20.2);
// Al acercarse de costado se rodea la hoja de vidrio abierta hacia el patio.
ir(llegadaCafe,-14.8,20.2);ir(llegadaCafe,-14.8,entradaCafe.z);ir(llegadaCafe,-18.5,entradaCafe.z);
for(const tierra of tierras){
  assert(Math.abs(tierra.min.x-.60-vestibulo.max.x)<1e-5,'Geometría adosada a la fachada, con el nuevo borde ancho');
  assert(Math.abs(tierra.max.x+.60+8.1)<1e-5,'Vegetación contenida detrás del borde del paseo');
}
const [ampliacion]=adosados.userData.sectores;
const vecino=campusPrueba.getObjectByName('Jardín interior y encuentro B-C · referencia 1 diciembre').userData.jardin;
assert(Math.abs(ampliacion.desdeZ-vecino.hastaZ-2.35)<1e-6,'Franja pavimentada entre los jardines');
assert(Math.abs(tierras[0].min.z-ampliacion.desdeZ-.60)<1e-5);
assert(Math.abs(tierras[0].max.z-ampliacion.hastaZ+.60)<1e-5);
assert.equal(adosados.getObjectsByProperty('name','Muro oscuro de jardinera').length,8);
const vuelta=ampliacion.hastaZ+1.1;
const visitante=new T.Vector3(-7,1.83,vuelta);
ir(visitante,-18.5,vuelta);ir(visitante,-7,vuelta);
const senalZ=posicionDirectorio.z;
assert(senalZ<ampliacion.hastaZ&&senalZ>ampliacion.hastaZ-.8,'Directorio al borde del jardín ampliado');
const sueloBC=caja(adosados.getObjectByName('Pavimento continuo · pasadizo único B-C'));
const anden=caja(campusPrueba.getObjectByName('Andén de concreto de Comunicaciones'));
const estructura=caja(campusPrueba.getObjectByName('Corredor elevado entre torres C y B'));
assert(Math.abs(sueloBC.max.y-anden.max.y)<1e-6&&sueloBC.max.y>estructura.max.y+.01,'Acabado continuo sobre la losa, sin caras a la misma altura');
const jardinFinal=campusPrueba.getObjectByName('Jardinera quebrada junto a la celosía de cafetería');
assert(jardinFinal);
const rayo=new T.Raycaster(new T.Vector3(-12,4,26.2),new T.Vector3(0,-1,0));
assert.equal(rayo.intersectObject(jardinFinal,false).length,0,'La jardinera tiene un hueco real, sin tapa negra sobre las plantas');
const detalles=campusPrueba.getObjectByName('Acabados del pasadizo B-C · video hasta 01:50');
detalles.traverse(o=>{if(o.geometry)for(const n of o.geometry.attributes.position.array)assert(Number.isFinite(n),o.name);});
assert(campusPrueba.getObjectByName('Directorio junto a la mampara de cafetería · 00:08'));
assert(campusPrueba.getObjectByName('Tapiz de hojas ovaladas con borde crema').isInstancedMesh);
assert(campusPrueba.getObjectByName('Barras de rejilla de drenaje').isInstancedMesh);
console.log('Pasadizo B–C: paseos, cruces, jardín abierto y geometría del video: OK');
