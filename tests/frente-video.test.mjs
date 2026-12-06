import assert from 'node:assert/strict';
import {THREE,mod,escena,campus,torres,pisosC,referencias,extras,perimetro,suelo,control,crearNavegacion,CONFIG,ubicacionCampus} from './fixtures/campus-integrado.mjs';
export const campusPrueba=campus;
escena.updateMatrixWorld(true);
const frente=extras.getObjectByName('Cochera y fachada · video 25 noviembre');
const portal=frente.children.filter(o=>o.userData.grupoPuertas==='peatonal-c-video-3011');
assert.equal(portal.length,2);
let meshes=0,instancias=0;
frente.traverse(o=>{if(!o.isMesh)return;meshes++;if(o.isInstancedMesh)instancias+=o.count;for(const v of o.geometry.attributes.position.array)assert(Number.isFinite(v),o.name);});
const nav=crearNavegacion(escena);
export {nav as navegacionPrueba};
const y=1.83,pos=frente.localToWorld(new THREE.Vector3(-39.88,y,-2));
const puertaZ=portal[0].getWorldPosition(new THREE.Vector3()).z;
console.log('Portal',pos.toArray(),puertaZ);
for(let i=0;i<120;i++)nav.mover(pos,0,.035);
console.log('Cerrado',pos.toArray(), 'local',frente.worldToLocal(pos.clone()).toArray());
assert(pos.z<puertaZ-.2,'El portal cerrado bloquea el paso');
assert(control.alternar(portal[0].children[0]));
control.actualizar(1);
assert(portal.every(p=>p.userData.abierta&&p.rotation.y===p.userData.anguloAbierto));
const ys=[];
for(let i=0;i<125;i++){nav.mover(pos,0,.035);ys.push(pos.y);}
console.log('Abierto',pos.toArray(), 'local',frente.worldToLocal(pos.clone()).toArray());
assert(pos.z>puertaZ+1.7,'El portal abierto permite atravesar escalones y entrar');
assert(ys.every(v=>v>=y-.01&&v<=y+.46),'No hay caídas ni elevaciones ajenas al acceso');
assert(control.alternar(portal[1].children[0]));control.actualizar(1);
assert(portal.every(p=>!p.userData.abierta&&p.rotation.y===0));
for(let i=0;i<150;i++)nav.mover(pos,0,-.035);
assert(pos.z>puertaZ+.2,'Al cerrar vuelve a bloquear desde dentro');
const cocheras=frente.children.filter(o=>o.userData.grupoPuertas==='porton-3395');
assert.equal(cocheras.length,2);assert(cocheras.every(p=>!p.userData.abierta&&p.rotation.y===0));
const plantas=frente.children.filter(o=>o.name==='Sansevierias de la jardinera exterior');
assert(plantas.every(p=>p.material===plantas[0].material));
console.log(`OK: ${meshes} mallas de fachada; ${instancias} instancias. Geometría finita, puerta doble sincronizada, colisión cerrada, paso abierto y cierre desde interior. Portón vehicular conservado.`);

// Encuentros definitivos: se miden después de compactar y escalar el campus.
const unirCajas=objetos=>objetos.reduce((b,o)=>b.expandByObject(o,true),new THREE.Box3());
const posteriorB=unirCajas(torres.B.getObjectsByProperty('name','Paño saliente de la fachada trasera · Torre B'));
const jardinA=campus.getObjectByName('Jardinera con césped junto al Tópico');
assert(Math.abs(unirCajas([jardinA]).min.z-posteriorB.min.z)<1e-5,'La jardinera exterior de Torre A queda al ras de Torre B');
const rematesC=unirCajas(torres.C.getObjectsByProperty('name','Paño del testero · planta baja C'));
const fondoSuperior=unirCajas(pisosC.grupo.getObjectsByProperty('name','Paño saliente oeste de la fachada trasera de Torre C')).min.z;
assert(Math.abs(rematesC.min.z-fondoSuperior)<1e-5,'El cierre inferior llega al plano del segundo piso de C');
const frenteBajo=torres.C.getObjectsByProperty('name','Paño del testero · planta baja C')
  .map(o=>unirCajas([o])).filter(b=>b.min.z>0).sort((a,b)=>a.min.x-b.min.x);
for(const [i,nombre] of ['Paño saliente izquierdo de la fachada frontal de Torre C','Pared frontal delgada - Torre C','Paño saliente derecho de la fachada frontal de Torre C'].entries()){
  const superior=unirCajas([pisosC.grupo.getObjectByName(nombre)]);
  assert(Math.abs(frenteBajo[i].max.z-superior.max.z)<1e-5,'El paño inferior continúa la cara superior: '+nombre);
  assert(Math.abs(frenteBajo[i].max.y-superior.min.y)<1e-5,'La junta de pisos queda a nivel: '+nombre);
}
assert.equal(frente.getObjectsByProperty('name','Machón de fachada gris grafito').length,0,'Se retiran los tres volúmenes grises');
const celosias=frente.getObjectsByProperty('name','Celosía blanca con ranuras alternadas');
const enlaceB=unirCajas(celosias.filter(m=>new THREE.Box3().setFromObject(m).max.x>-10));
assert(Math.abs(enlaceB.max.x-posteriorB.min.x)<1e-5,'La celosía llega exactamente al borde de B');
assert(Math.abs(enlaceB.min.z-fondoSuperior)<1e-5,'La celosía queda detrás de la jardinera, al ras de C');
const basesC=torres.C.getObjectsByProperty('name','Paño del testero · planta baja C');
for(const panel of celosias)for(const muro of basesC){
  const inter=new THREE.Box3().setFromObject(panel,true).intersect(new THREE.Box3().setFromObject(muro,true));
  const tam=inter.getSize(new THREE.Vector3());
  assert(tam.x<1e-5||tam.y<1e-5||tam.z<1e-5,'Las celosías no se superponen al muro de C');
}
const jardineras=frente.getObjectsByProperty('name','Jardinera blanca exterior');
assert.equal(jardineras.length,4);
for(const j of jardineras){
  const limites=unirCajas([j]);
  assert(Math.abs(limites.min.z-posteriorB.min.z)<1e-5,'El borde exterior queda al ras de Torre B');
  assert(Math.abs(limites.max.z-fondoSuperior)<1e-5,'El fondo sigue adosado al cerramiento');
}
assert.equal(campus.getObjectByName('Cierre macizo hasta el suelo · Torre C'),undefined);
// El desplazamiento del cerramiento no debe cortar el acceso a la rampa.
const auto=frente.localToWorld(new THREE.Vector3(-48,y,-2));
for(let i=0;i<100;i++)nav.mover(auto,0,.035);
const planoCochera=cocheras[0].getWorldPosition(new THREE.Vector3()).z;
assert(auto.z<planoCochera-.2,'El portón cerrado bloquea la entrada');
control.alternar(cocheras[0].children[0]);control.actualizar(1);
for(let i=0;i<150;i++)nav.mover(auto,0,.035);
assert(auto.z>planoCochera+2,'El portón abierto enlaza con la rampa');
assert(auto.y<y&&auto.y>0,'El acceso sigue descendiendo sobre la rampa');
console.log(`OK: fachada y cerco alineados con C2 en Z=${fondoSuperior.toFixed(4)}; jardineras adosadas y rampa transitable.`);
for(const [n,nivel] of pisosC.niveles){
  const puentes=nivel.getObjectByName(`Puente B-C · Piso ${n}`);
  assert.equal(puentes.children.length,n===11?1:2);
  for(const tramo of puentes.children){
    const tabla=unirCajas(tramo.getObjectsByProperty('name','Tablero B-C'));
    const p=new THREE.Vector3(tabla.min.x-.38,tabla.max.y,(tabla.min.z+tabla.max.z)/2);
    for(let i=0;i<400&&p.x<tabla.max.x+.3;i++)nav.mover(p,.04,0);
    assert(p.x>tabla.max.x+.25,`${tramo.name}, piso ${n}: ${p.toArray()}`);
  }
}
console.log('OK: cruce de los 19 puentes del modelo principal.');

// La nueva esquina mantiene el acceso y elimina el segundo cerramiento interior.
const esquina=campus.getObjectByName('Jardín interior y encuentro B-C · referencia 1 diciembre');
assert.equal(campus.getObjectsByProperty('name','Celosía gris beige en esquina del pasadizo').length,0);
assert(Math.abs(esquina.userData.esquina.planoFondo-esquina.userData.esquina.extremoPuerta)<1e-5,
  'El paño de la puerta llega al plano interior del cerramiento del fondo');
const pisoEsquina=new THREE.Box3().setFromObject(esquina.getObjectByName('Andén de concreto de Comunicaciones'),true).max.y;
const servicio=campus.getObjectByName('Puerta azul de Comunicaciones');
const hojaServicio=servicio.children.find(o=>o.isMesh);
const centroServicio=new THREE.Box3().setFromObject(hojaServicio,true).getCenter(new THREE.Vector3());
const visitante=new THREE.Vector3(centroServicio.x+1,pisoEsquina,centroServicio.z);
for(let i=0;i<70;i++)nav.mover(visitante,-.03,0);
assert(visitante.x>centroServicio.x,'La puerta de servicio cerrada bloquea');
assert(control.alternar(hojaServicio));control.actualizar(1);
for(let i=0;i<90;i++)nav.mover(visitante,-.03,0);
assert(visitante.x<centroServicio.x-.5,'La puerta de servicio abierta permite entrar');
for(let i=0;i<120;i++)nav.mover(visitante,.03,0);
assert(visitante.x>centroServicio.x+.5,'La puerta de servicio abierta permite salir');
control.alternar(hojaServicio);control.actualizar(1);
for(let i=0;i<90;i++)nav.mover(visitante,-.03,0);
assert(visitante.x>centroServicio.x,'El cierre vuelve a bloquear la puerta de servicio');
const jardinInterior=esquina.userData.jardin;
assert(jardinInterior.hastaZ-jardinInterior.desdeZ>jardinInterior.hastaX-jardinInterior.desdeX,'El eje largo avanza desde la celosía hacia el cruce');
assert.equal(esquina.getObjectsByProperty('name','Borde bajo del jardín interior').length,4);
const paso=new THREE.Vector3(jardinInterior.desdeX-jardinInterior.pasoLibre/2,pisoEsquina,jardinInterior.hastaZ+.4);
const distanciaPuerta=paso.z-centroServicio.z+1;
for(let i=0;i<Math.ceil(distanciaPuerta/.03);i++)nav.mover(paso,0,-.03);
assert(paso.z<centroServicio.z-.5,'Se puede llegar a la puerta por el andén junto al jardín');
assert(Math.abs(paso.y-pisoEsquina)<.01,'El andén no presenta caídas');
const tierraInterior=new THREE.Box3().setFromObject(esquina.getObjectByName('Tierra del jardín interior B-C'),true);
for(const borde of esquina.getObjectsByProperty('name','Borde bajo del jardín interior')){
  const inter=tierraInterior.clone().intersect(new THREE.Box3().setFromObject(borde,true)).getSize(new THREE.Vector3());
  assert(inter.x<1e-5||inter.y<1e-5||inter.z<1e-5,'La tierra no se solapa con los cantos de la jardinera');
}
const hojasInterior=esquina.getObjectByName('Cobertura de hojas ovaladas del jardín interior');
assert(hojasInterior.isInstancedMesh&&hojasInterior.count>0&&hojasInterior.userData.sinColision);
assert([...hojasInterior.instanceMatrix.array].every(Number.isFinite));
const panelesCom=esquina.getObjectByName('Paneles verticales junto a Comunicaciones');
assert(panelesCom?.isInstancedMesh&&panelesCom.count>0,'Paneles en el tramo inmediato a la puerta azul');
assert(!campus.getObjectByName('Puerta gris de servicio al patio'));
assert(!campus.getObjectByName('Placa de los cuatro tubos'));
const modeloAzul=torres.A.getObjectByName('Acceso azul lateral del Tópico');
const accesoAzul=torres.C.getObjectByName('Acceso azul de Comunicaciones');
const medida=o=>new THREE.Box3().setFromObject(o,true).getSize(new THREE.Vector3());
assert(medida(modeloAzul).distanceTo(medida(accesoAzul))<1e-5);
assert(!torres.C.getObjectByName('Acceso azul lateral del Tópico'),'El muro azul dejó su posición interior');
console.log('OK: acceso azul reubicado y transitable desde el andén.');
const habitacionesC1=[];campus.traverse(o=>{if(o.userData.ambienteC1)habitacionesC1.push(o);});
const idsC1=habitacionesC1.map(o=>o.userData.ambienteC1.id);
assert.equal(new Set(idsC1).size,idsC1.length,'Cada ambiente C1 tiene una sola definición');
for(const id of ['sshh-mujeres','sshh-hombres','sshh-accesible',
  'duchas-hombres','duchas-mujeres','limpieza','calentadores',
  'cocina','lavado','servicio-vacio','tecnico'])assert(idsC1.includes(id),id);
const puertasC1=[];campus.traverse(o=>{if(o.userData.accesoC1&&o.userData.accesoC1!=='servicio-vacio')puertasC1.push(o);});
for(const puerta of puertasC1){
  const mesh=puerta.children.find(o=>o.isMesh),centro=new THREE.Box3().setFromObject(mesh,true).getCenter(new THREE.Vector3());
  const normal=new THREE.Vector3(0,0,1).transformDirection(puerta.matrixWorld);
  const p=centro.clone().addScaledVector(normal,.8);p.y=CONFIG.baseY+.13;
  p.y=nav.altura(p.x,p.z,p.y)??p.y;
  const distancia=()=>p.clone().sub(centro).dot(normal);
  for(let i=0;i<55;i++)nav.mover(p,-normal.x*.03,-normal.z*.03);
  assert(distancia()>.2,`${puerta.userData.accesoC1}: puerta cerrada bloquea`);
  control.alternar(mesh);control.actualizar(1);
  for(let i=0;i<70;i++)nav.mover(p,-normal.x*.03,-normal.z*.03);
  assert(distancia()<-.35,`${puerta.userData.accesoC1}: acceso abierto transitable (${p.toArray()})`);
  for(let i=0;i<100;i++)nav.mover(p,normal.x*.03,normal.z*.03);
  assert(distancia()>.35,`${puerta.userData.accesoC1}: salida transitable`);
  control.alternar(mesh);control.actualizar(1);
}
console.log(`OK: ${idsC1.length} ambientes C1 únicos; ${puertasC1.length} puertas verificadas cerradas, abiertas y en ambos sentidos.`);

// El nuevo nicho conserva el acceso real de dos hojas y no invade el lavado.
const interiorC1=campus.getObjectByName('Torre C · recorridos del 21 de noviembre');
const cocinaC1=interiorC1.getObjectByName('Cocina y acceso de servicio');
const dobleServicio=cocinaC1.getObjectByName('Nicho lateral de servicio · puerta doble');
const hojasServicio=dobleServicio.children.filter(o=>o.userData.puertaInteractiva);
assert.equal(hojasServicio.length,2);
const centroDoble=unirCajas(hojasServicio.map(o=>o.children.find(m=>m.name==='Hoja lavable de cocina'))).getCenter(new THREE.Vector3());
const entradaServicio=centroDoble.clone();entradaServicio.x-=1;entradaServicio.y=CONFIG.baseY+.13;
entradaServicio.y=nav.altura(entradaServicio.x,entradaServicio.z,entradaServicio.y)??entradaServicio.y;
for(let i=0;i<55;i++)nav.mover(entradaServicio,.03,0);
assert(entradaServicio.x<centroDoble.x-.2,'El cuarto vacío cerrado bloquea desde la terraza');
control.alternar(hojasServicio[0]);control.actualizar(1);
assert(hojasServicio.every(o=>o.userData.abierta),'Ambas hojas del nicho abren juntas');
for(let i=0;i<65;i++)nav.mover(entradaServicio,.03,0);
assert(entradaServicio.x>centroDoble.x+.45,'Se puede entrar al nicho vacío');
for(let i=0;i<100;i++)nav.mover(entradaServicio,-.03,0);
assert(entradaServicio.x<centroDoble.x-.45,'Se puede regresar a la terraza');
control.alternar(hojasServicio[1]);control.actualizar(1);
assert(hojasServicio.every(o=>!o.userData.abierta&&o.rotation.y===0));
const cuartoVacio=habitacionesC1.find(o=>o.userData.ambienteC1.id==='servicio-vacio');
assert(cuartoVacio.userData.sinMobiliario);
assert(cuartoVacio.children.every(o=>o.name.startsWith('Pavimento')||o.userData.tabiqueC1),'No se inventa mobiliario dentro del nicho');
const cajaVacia=new THREE.Box3().setFromObject(cuartoVacio,true);
const invade=(a,b)=>{const s=a.clone().intersect(b).getSize(new THREE.Vector3());return s.x>1e-4&&s.y>1e-4&&s.z>1e-4;};
for(const n of ['Mesa de lavado','Cubeta de lavado','Grifo','Caño','Almacenaje de bandejas'])
  for(const objeto of cocinaC1.getObjectsByProperty('name',n))assert(!invade(cajaVacia,new THREE.Box3().setFromObject(objeto,true)),`${n} invade el cuarto vacío`);
const mesasC1=cocinaC1.getObjectsByProperty('name','Mesa de trabajo de acero');
assert.equal(mesasC1.length,2);
assert(!invade(...mesasC1.map(o=>new THREE.Box3().setFromObject(o,true))),'Las mesas de trabajo no se cruzan');
const tabiqueLavado=unirCajas(cocinaC1.getObjectsByProperty('name','Separación cocina y lavado'));
for(const n of ['Mesa de trabajo de acero','Armario frigorífico','Almacenaje de bandejas'])
  for(const objeto of cocinaC1.getObjectsByProperty('name',n))assert(!invade(tabiqueLavado,new THREE.Box3().setFromObject(objeto,true)),`${n} cruza la división de lavado`);
const techoCafe=new THREE.Box3().setFromObject(interiorC1.getObjectByName('Techo visto · cafetería'),true);
assert(!interiorC1.getObjectByName('Barra de café del rincón izquierdo'),'Se retira el rincón de café, conservando el comedor');
const losaSuperior=new THREE.Box3().setFromObject(pisosC.niveles.get(2).children.find(o=>o.name.startsWith('Losa del ')),true);
assert(techoCafe.max.y<losaSuperior.min.y,'El techo alto queda debajo de la losa del piso 2');
console.log('OK: nicho vacío accesible con doble puerta; lavado y mesas sin cruces; techo alto separado de la losa superior.');

// El corte solo oculta el toldo para leer la planta y restaura el modelo intacto.
const {crearCortePiso}=await mod('corte-piso');
const zonaElevadores=escena.getObjectByName('Área de elevadores').userData.zonaElevadores;
const corteC1=crearCortePiso({campus,torres,pisosC,zonaElevadores,suelo,perimetro,espejos:[]});
const estadoCorte=[];campus.traverse(o=>estadoCorte.push([o,o.visible,o.geometry]));
const sectorC=torres.C.getObjectByName('Sector posterior de Torre C · espejo de A');
const plantaA=torres.A.getObjectByName('Piso 1 - Torre A');
const escaleraA=plantaA.getObjectByName('Escalera de nueve escalones junto a la puerta azul');
for(const [i,pieza] of escaleraA.children.filter(o=>o.userData.enlacePrimerPiso).entries()){
  const copia=sectorC.children[i];
  assert.equal(copia.name,pieza.name);
  const espejo=pisosC.grupo.matrixWorld.clone().multiply(pieza.matrixWorld);
  assert(espejo.elements.every((v,j)=>Math.abs(v-copia.matrixWorld.elements[j])<1e-6));
}
assert(!idsC1.includes('deposito'),'El depósito anterior queda fuera del sector reemplazado');
const limitesC1=corteC1.aislar('C',1);
assert(!limitesC1.isEmpty());
assert.equal(campus.getObjectByName('Lona tensada del comedor').visible,false);
assert.equal(interiorC1.getObjectByName('Planta 01 · nombres del croquis').visible,true);
corteC1.restaurar();
for(const [o,visible,geometria] of estadoCorte){assert.equal(o.visible,visible,o.name);assert.equal(o.geometry,geometria,o.name);}
console.log('OK: vista de planta con exteriores y restauración íntegra de visibilidad y geometrías.');

// Recorridos completos: los umbrales aislados no detectan pasillos sin salida
// accidental ni una escalera que no enlace con el nivel siguiente.
assert(!idsC1.includes('paso-sshh'),'El acceso de baños no es un segundo pasadizo transversal');
assert(habitacionesC1.find(o=>o.userData.ambienteC1.id==='vestibulo-sshh').userData.vestibuloSinSalida);
const transversales=[];campus.traverse(o=>{if(o.userData.pasadizoTransversal)transversales.push(o);});
assert.equal(transversales.length,1,'Solo existe el pasadizo transversal junto al jardín');
const puntoC=(x,z,y=CONFIG.baseY+.127)=>{
  const p=ubicacionCampus(campus,CONFIG.torres.C.x+x,y,CONFIG.torres.C.z+z,true);
  p.z=ubicacionCampus(campus,CONFIG.torres.C.x,y,CONFIG.torres.C.z+z,true).z;return p;
};
const panelesC=campus.getObjectsByProperty('name','Panel vertical de fachada · video 25 noviembre');
for(const z of [4.82,5.40,6.12,6.83]){
  for(const h of [.6,1.7,2.35]){
    const origen=puntoC(8.6,z,CONFIG.baseY+h);origen.x+=.6;
    const rayo=new THREE.Raycaster(origen,new THREE.Vector3(-1,0,0),0,1);
    assert(rayo.intersectObjects(panelesC,false).length,'Panel continuo en el antiguo vano exterior de cocina');
  }
}
function caminarHasta(p,x,z){
  const objetivo=puntoC(x,z),paso=.025;
  for(let i=0;i<2200;i++){
    const dx=objetivo.x-p.x,dz=objetivo.z-p.z,d=Math.hypot(dx,dz);
    if(d<.035)break;
    nav.mover(p,dx/d*Math.min(paso,d),dz/d*Math.min(paso,d));
  }
  assert(Math.hypot(p.x-objetivo.x,p.z-objetivo.z)<.08,`Recorrido bloqueado hacia (${x}, ${z}): ${p.toArray()}`);
}
assert(!interiorC1.getObjectByName('Frente de servicios al único pasadizo'));
const travesia=puntoC(-2,-22.5);caminarHasta(travesia,-2,-20.5);caminarHasta(travesia,-2,-22.5);
const muroPasadizo=torres.C.getObjectByName('Muro longitudinal del pasadizo técnico');
const bbMuro=new THREE.Box3().setFromObject(muroPasadizo,true);
const anteMuro=bbMuro.getCenter(new THREE.Vector3());
anteMuro.y=CONFIG.baseY+.13;anteMuro.z=bbMuro.max.z+.6;
for(let i=0;i<50;i++)nav.mover(anteMuro,0,-.03);
assert(anteMuro.z>bbMuro.max.z,'El nuevo eje longitudinal bloquea el paso');
const falsoAcceso=puntoC(-11.2,-11.9);falsoAcceso.y+=1.1;
const rayFacade=new THREE.Raycaster(falsoAcceso,new THREE.Vector3(1,0,0),0,1.3);
assert(rayFacade.intersectObject(interiorC1,true).some(h=>!h.object.userData.sinColision),'La fachada oeste cierra el falso paso de baños');
// El arranque de C1 comparte orientación y descanso con el núcleo del principal.
const ruta=[[-28.59,-20.13],[-28.59,-21.43],[-33.92,-21.43],[-33.92,-20.13],[-28.59,-20.13]];
const p=new THREE.Vector3(-34.55,CONFIG.baseY+.01,-20.13);
function caminarMundo([x,z]){
  for(let i=0;i<600;i++){
    const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<.015)break;
    nav.mover(p,dx/d*Math.min(.04,d),dz/d*Math.min(.04,d));
  }
  assert(Math.hypot(x-p.x,z-p.z)<.03,`Escalera bloqueada en ${p.toArray()}, hacia ${x},${z}`);
}
const {cotaPiso}=await mod('elevadores');
const recorridos=[ruta];
for(let n=3;n<=11;n++)recorridos.push([[-28.56,-21.45],[-33.85,-21.45],[-33.85,-20.13],[-28.56,-20.13]]);
for(const [i,r] of recorridos.entries()){
  r.forEach(caminarMundo);
  assert(Math.abs(p.y-cotaPiso(i+2))<.025,`Subida al piso ${i+2}: ${p.y}`);
}
for(let i=recorridos.length-1;i>=0;i--){
  const anterior=i?recorridos[i-1].at(-1):[-34.55,-20.13];
  [...recorridos[i].slice(0,-1).reverse(),anterior].forEach(caminarMundo);
  assert(Math.abs(p.y-(i?cotaPiso(i+1):CONFIG.baseY+.01))<.025,`Bajada al nivel ${i+1}: ${p.y}`);
}
console.log('OK: recorrido continuo por los diez enlaces de C1 a C11 y regreso al primer piso.');
