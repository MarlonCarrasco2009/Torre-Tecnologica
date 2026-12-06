import assert from 'node:assert/strict';
import {THREE,mod,escena,campus,torres,pisosC,referencias,extras,perimetro,suelo,control,crearNavegacion,CONFIG,ubicacionCampus} from './fixtures/campus-integrado.mjs';
const sotanos=campus.getObjectByName('Sótanos del campus · video 3 diciembre');
assert(sotanos,'El patio debe conectar con los dos sótanos, no terminar en un piso tapado');
console.log('Sótanos presentes');
campus.updateMatrixWorld(true);
for(const nivel of sotanos.userData.niveles.values()){
  const columnas=nivel.children.filter(o=>o.name==='Columna estructural de sótano').map(o=>new THREE.Box3().setFromObject(o));
  for(const lote of nivel.children.filter(o=>o.isInstancedMesh&&o.name.startsWith('Vehículos estacionados'))){
    lote.geometry.computeBoundingBox();
    for(let i=0;i<lote.count;i++){
      const matriz=new THREE.Matrix4();lote.getMatrixAt(i,matriz);matriz.premultiply(lote.matrixWorld);
      const volumen=lote.geometry.boundingBox.clone().applyMatrix4(matriz);
      for(const columna of columnas)assert(!columna.intersectsBox(volumen),'Los vehículos no atraviesan columnas');
    }
  }
}
const marcaPatio=extras.getObjectsByProperty('name','Círculo de seguridad · S').find(o=>o.getWorldPosition(new THREE.Vector3()).x>60);
assert(marcaPatio,'La señal de seguridad conserva la capa de exteriores');
const {SOTANOS,cotaSotano}=await mod('sotanos-campus');
const nav=crearNavegacion(escena);
function caminar(p,x,z){
  for(let i=0;i<1000;i++){
    const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<.025)break;
    nav.mover(p,dx/d*Math.min(.04,d),dz/d*Math.min(.04,d));
  }
  if(Math.hypot(x-p.x,z-p.z)>=.075){for(const h of [.45,1.05,1.75]){const r=new THREE.Raycaster(new THREE.Vector3(p.x,p.y+h,p.z),new THREE.Vector3(x-p.x,0,z-p.z).normalize(),0,.5);console.log('BLOQUEO',h,r.intersectObject(sotanos,true).slice(0,3).map(hit=>({n:hit.object.name,p:hit.object.parent.name,xyz:hit.point.toArray()})));}}
  assert(Math.hypot(x-p.x,z-p.z)<.075,`Tramo bloqueado hacia ${x},${z}: ${p.toArray()}`);
}
const p=new THREE.Vector3(72,SOTANOS.patio,20.4);
caminar(p,76,20.4);
for(const ruta of sotanos.userData.rutas){
  for(const [x,z] of ruta.puntos)caminar(p,x,z);
  assert(Math.abs(p.y-ruta.hasta)<.05,`Llegada real al sótano ${ruta.nivel}: ${p.y}`);
  const puerta=campus.getObjectByName(`Puerta antipánico S${-ruta.nivel}`);
  control.alternar(puerta);control.actualizar(1);nav.refrescar();
  const cerrado=p.clone();for(let i=0;i<80;i++)nav.mover(cerrado,.04,0);
  assert(cerrado.x<74.6,'La puerta cerrada bloquea la circulación');
  control.alternar(puerta);control.actualizar(1);nav.refrescar();
  caminar(p,76,20.4);
}
for(const ruta of [...sotanos.userData.rutas].reverse()){
  for(const [x,z] of ruta.puntos.slice(0,-1).reverse())caminar(p,x,z);
  assert(Math.abs(p.y-ruta.desde)<.05,`Retorno real desde ${ruta.nivel}: ${p.y}`);
}
caminar(p,72,20.4);assert(Math.abs(p.y-.13)<.05,'Regreso al pavimento exterior');
sotanos.traverse(o=>{if(o.geometry)for(const n of o.geometry.attributes.position.array)assert(Number.isFinite(n),o.name);});
const ray=new THREE.Raycaster(new THREE.Vector3(76,2,22.3),new THREE.Vector3(0,-1,0));
const hits=ray.intersectObjects(suelo.children,true).filter(h=>h.point.y>cotaSotano(-1));
assert.equal(hits.length,0,'Ninguna capa de terreno tapa la caja de la escalera');
console.log('OK: patio → S1 → S2 → patio, dos puertas abiertas/cerradas, geometría finita y hueco real.');
const {crearCortePiso}=await mod('corte-piso');
const corte=crearCortePiso({campus,torres,pisosC,zonaElevadores:escena.getObjectByName('Área de elevadores').userData.zonaElevadores,suelo,perimetro,espejos:[]});
const estado=[];campus.traverse(o=>estado.push([o,o.visible,o.geometry]));
for(const n of [-1,-2]){
  const b=corte.aislar('S',n);assert(!b.isEmpty());
  const nivel=sotanos.userData.niveles.get(n);assert(nivel.visible);
  assert(!nivel.getObjectByName('Techo del estacionamiento').visible);
  assert(!sotanos.userData.niveles.get(n===-1?-2:-1).visible);
  corte.restaurar();for(const [o,v,geo] of estado){assert.equal(o.visible,v,o.name);assert.equal(o.geometry,geo,o.name);}
}
const {crearCatalogo}=await mod('interfaz/catalogo');
const entradas=crearCatalogo(campus).buscar('estacionamiento');assert.equal(entradas.length,2);
assert.deepEqual(entradas.map(r=>r.piso).sort(),[-1,-2].sort());
console.log('OK: cortes S1/S2, restauración íntegra y catálogo de estacionamientos.');
