import assert from 'node:assert/strict';
import {THREE,mod} from './fixtures/entorno-three.mjs';
const {crearNavegacion}=await mod('navegacion');
function box(scene,x,y,z,w,h,d){
  const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial());
  o.position.set(x,y,z);scene.add(o);return o;
}
function walk(nav,p,x,z,n=120){for(let i=0;i<n;i++)nav.mover(p,x,z);}
const scene=new THREE.Scene();box(scene,0,-.25,0,12,.5,12);box(scene,2,1.5,0,.3,3,8);
let nav=crearNavegacion(scene),p=new THREE.Vector3(0,0,0);
walk(nav,p,.04,0);assert(p.x<1.6&&p.x>1.3,'No atraviesa muros');
const before=p.clone();walk(nav,p,.03,.03,30);assert(p.z>before.z+.5,'Desliza junto a paredes');
p.set(-4,0,0);walk(nav,p,-.04,0,200);assert(p.x>-6,'No sale del borde del piso');
assert(nav.distanciaCamara(new THREE.Vector3(0,1,0),new THREE.Vector3(5,1,0))<2,'La cámara evita paredes');
const stairs=new THREE.Scene();box(stairs,0,-.25,0,12,.5,8);
for(let i=0;i<5;i++)box(stairs,i*.8+1,.08*(i+1),0,.8,.16*(i+1),3);
nav=crearNavegacion(stairs);p.set(0,0,0);walk(nav,p,.03,0,120);assert(p.y>.5,'Sube peldaños');
walk(nav,p,-.03,0,120);assert(p.y<.01,'Baja peldaños');
const ramp=new THREE.Scene();box(ramp,0,-.25,0,30,.5,8);
const slab=box(ramp,0,.3,0,10,.1,3);slab.rotation.z=.06;
nav=crearNavegacion(ramp);p.set(-4,nav.altura(-4,0,.2),0);walk(nav,p,.03,0,240);assert(p.y>.45,'Sigue las rampas');

// Construye el campus real. Solo se sustituyen las etiquetas DOM y el dibujo de la insignia.
const {escena:campus,CONFIG,control}=await import('./fixtures/campus-integrado.mjs');
nav=crearNavegacion(campus);
const caja=o=>new THREE.Box3().setFromObject(o,true);
const columna=caja(campus.getObjectByName('Columna frontal junto al jardín - Torre B'));
p.set(columna.max.x+1,CONFIG.baseY+.01,(columna.min.z+columna.max.z)/2);
walk(nav,p,-.035,0,60);
assert(p.x>=columna.max.x,'La columna de B impide atravesarla');
for(const nombre of ['Fachada de Sala de Conferencias','Fachada de Experiencia Estudiantil']){
  const fachada=campus.getObjectByName(nombre);
  const hojas=fachada.children.filter(o=>o.userData.puertaInteractiva);
  assert.equal(hojas.length,nombre.includes('Conferencias')?5:2);
  const centros=hojas.map(o=>caja(o.children[0]).getCenter(new THREE.Vector3()));
  for(const hoja of hojas){if(!hoja.userData.abierta)control.alternar(hoja.children[0]);}
  control.actualizar(1);
  for(const centro of centros){
    p.set(centro.x+.85,CONFIG.baseY+.01,centro.z);
    walk(nav,p,-.025,0,78);assert(p.x<centro.x-.6,`Entrada de ${nombre}`);
    walk(nav,p,.025,0,78);assert(p.x>centro.x+.55,`Salida de ${nombre}`);
  }
}
const patio=campus.getObjectByName('Patio de Torre A · croquis 10 noviembre');
const escaleras=[];
patio.traverse(o=>{if(o.userData.tipo==='escalera')escaleras.push(o);});
assert(escaleras.length>=3);
for(const escalera of escaleras){
  const d=escalera.userData;
  assert.equal(escalera.children.filter(o=>o.name.startsWith('Peldaño ')).length,d.peldaños*d.tramos);
  assert.equal(escalera.children.filter(o=>o.name==='Pasamanos longitudinal de escalera').length,d.barandas);
}
console.log('OK: colisión de la columna de B, fachadas de A y escaleras del patio integrado.');
const {crearPersonaje}=await mod('personaje');
const avatar=crearPersonaje();
assert.equal(avatar.animar(.016,0),'En reposo');assert.equal(avatar.animar(.016,2.6),'Caminando');
assert.equal(avatar.animar(.016,4.8),'Corriendo');avatar.saludar();assert.equal(avatar.animar(.016,0),'Saludando');
for(let i=0;i<160;i++)avatar.animar(.02,0);
assert.equal(avatar.animar(.016,0),'En reposo');
avatar.grupo.updateMatrixWorld(true);
avatar.grupo.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite),'Transformaciones válidas'));
console.log('OK: muros, deslizamiento, bordes, cámara, escalones, rampas, inicio real, auditorio, columna, corredores y cuatro animaciones.');

const {crearServicioElevadores,cotaPiso}=await mod('elevadores');
const zona=campus.getObjectByName('Área de elevadores').userData.zonaElevadores;
const servicio=crearServicioElevadores(zona);
function avanzarHasta(fase){
  for(let i=0;i<2400&&servicio.fase!==fase;i++)servicio.actualizar(1/60);
  assert.equal(servicio.fase,fase,`Llega al estado ${fase}`);
}
assert.equal(zona.cabinas.length,6,'Seis cabinas');
for(const c of zona.cabinas){
  servicio.reiniciar();
  p.copy(zona.grupo.localToWorld(new THREE.Vector3(c.x,cotaPiso(1),c.z+c.frente*1.9)));
  assert.equal(servicio.cercano(p)?.id,c.id,'Identifica la cabina desde el pasillo');
  assert(servicio.usar(p));avanzarHasta('dentro');
  assert(!servicio.viajar(12,p));assert(!servicio.viajar(0,p));assert(!servicio.viajar(1,p));
  assert(servicio.viajar(11,p));assert(!servicio.viajar(4,p),'No acepta viajes durante el cierre');
  avanzarHasta('viajando');const inicial=p.y;servicio.actualizar(.5);assert(p.y>inicial,'El personaje asciende con la cabina');
  avanzarHasta('dentro');assert.equal(servicio.piso,11);assert(Math.abs(p.y-cotaPiso(11))<.001);
  assert(servicio.salir(p));avanzarHasta('libre');nav.refrescar();
  assert(Math.abs(nav.altura(p.x,p.z,p.y)-cotaPiso(11))<.01,'Vestíbulo superior transitable');
  assert(servicio.usar(p));avanzarHasta('dentro');assert(servicio.viajar(1,p));avanzarHasta('dentro');
  assert.equal(servicio.piso,1);assert(Math.abs(p.y-cotaPiso(1))<.001);
}
// Todos los números de la botonera llevan a su altura, con vuelta al vestíbulo.
for(let piso=2;piso<=10;piso++){
  assert(servicio.viajar(piso,p));avanzarHasta('dentro');assert.equal(servicio.piso,piso);
  assert(Math.abs(p.y-cotaPiso(piso))<.001);
}
assert(servicio.salir(p));avanzarHasta('libre');
const otra=zona.cabinas[0];
p.copy(zona.grupo.localToWorld(new THREE.Vector3(otra.x,cotaPiso(10),otra.z+otra.frente*1.9)));
assert(servicio.usar(p));assert.equal(servicio.fase,'llamando','Llama una cabina que está en otro piso');
avanzarHasta('dentro');assert.equal(otra.piso,10);
assert(servicio.viajar(1,p));avanzarHasta('viajando');servicio.actualizar(.4);
servicio.reiniciar();assert.equal(servicio.fase,'libre');assert.equal(servicio.piso,1);
for(const c of zona.cabinas){assert.equal(c.piso,1);assert.equal(c.techo.visible,true);}
for(const [n,v]of zona.niveles){assert.equal(v.grupo.visible,n>=1&&n<=11);v.puertas.forEach(q=>assert.equal(q.abierto,0));}
console.log('OK: seis elevadores; llamada, puertas, entrada, 11 pisos reales, salida segura, regreso y reinicio.');
