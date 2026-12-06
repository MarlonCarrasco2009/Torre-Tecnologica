// Referencia congelada: d4ef4b7. Compara resultados, no implementaciones.
// node tests/optimizacion-navegacion.test.mjs [--benchmark]
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from '../vendor/three.core.js';
const threeURL=new URL('../vendor/three.core.js',import.meta.url).href;
async function cargar(ruta){
  // Esta comparación aísla el índice espacial con las dimensiones históricas.
  // La escala real se prueba en altura-personaje y en las escaleras hasta B11.
  const cuerpoReferencia={radio:.29,alto:2.08,rayosSuelo:[.45,1.05,1.75],margenCabeza:.015,impulsoSalto:5.4};
  const config='data:text/javascript,'+encodeURIComponent('export const ESCALA_PERSONAJE=1,MEDIDAS_PERSONAJE='+JSON.stringify(cuerpoReferencia));
  const source=(await readFile(new URL(ruta,import.meta.url),'utf8'))
    .replace("'three'",JSON.stringify(threeURL)).replace("'./config.js'",JSON.stringify(config));
  return (await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).crearNavegacion;
}
const original=await cargar('./fixtures/navegacion-original.js');
const optimizada=await cargar('../js/navegacion.js');
const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
const escena=new THREE.Scene();
function caja(x,y,z,w,h,d,padre=escena){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  m.position.set(x,y,z);padre.add(m);return m;
}
caja(0,-.25,0,36,.5,36);
caja(3,1.5,0,.3,3,12);
caja(-5,1.5,3,5,3,.3);
for(let i=0;i<6;i++)caja(-9+i*.7,.08*(i+1),-6,.7,.16*(i+1),3);
const rampa=caja(8,.45,8,8,.1,3);rampa.rotation.z=.08;
const bisagra=new THREE.Group();bisagra.position.set(-2,0,-2);bisagra.userData.colisionDinamica=true;escena.add(bisagra);
caja(.7,1.4,0,1.4,2.8,.12,bisagra);
const movil=caja(0,.3,10,3,.6,3);movil.userData.colisionDinamica=true;
const omitido=caja(0,3,0,3,6,3);omitido.userData.sinColision=true;
const oculto=caja(-3,2,0,3,4,3);oculto.visible=false;
const instancias=new THREE.InstancedMesh(new THREE.BoxGeometry(.4,3,.4),material,8);
for(let i=0;i<8;i++)instancias.setMatrixAt(i,new THREE.Matrix4().makeTranslation(-12+i*3,1.5,-12));
escena.add(instancias);
// Mallas lejanas para ejercitar múltiples ramas, coordenadas negativas y objetos extensos.
for(let x=-15;x<=15;x++)for(let z=-15;z<=15;z++){
  if(Math.abs(x)<3&&Math.abs(z)<3)continue;
  caja(x*12,1.5,z*12,.8,3,.8);
}
let seed=73419;
const azar=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const a=original(escena),b=optimizada(escena);
let consultas=0,pasos=0;
for(let i=0;i<1500;i++){
  const x=(azar()-.5)*38,z=(azar()-.5)*38,y=azar()*1.3;
  assert.equal(b.altura(x,z,y),a.altura(x,z,y),`Altura ${i}`);consultas++;
  if(i%10===0){
    const desde=new THREE.Vector3(x,y+1.35,z),hasta=desde.clone().add(new THREE.Vector3(5,3,-4));
    assert.equal(b.distanciaCamara(desde,hasta),a.distanciaCamara(desde,hasta));
  }
}
for(const [x,z,dx,dz] of [[0,0,.035,.01],[-10,-6,.03,0],[7,8,.025,0],[-3,-2,.035,0],[16,16,.03,.03]]){
  a.cancelarSalto();b.cancelarSalto();
  const y=a.altura(x,z,.4)??0,pa=new THREE.Vector3(x,y,z),pb=pa.clone();
  for(let i=0;i<360;i++){
    bisagra.rotation.y=Math.sin(i*.025)*Math.PI/2;
    movil.position.y=.3+.15*Math.sin(i*.03);
    escena.updateMatrixWorld(true);
    if(i===35||i===150){a.saltar(pa);b.saltar(pb);}
    const signo=i<180?1:-1;
    a.mover(pa,dx*signo,dz*signo);b.mover(pb,dx*signo,dz*signo);
    a.actualizarSalto(pa,1/60);b.actualizarSalto(pb,1/60);
    assert.deepEqual(pb.toArray(),pa.toArray(),`Posición ${x},${z}, paso ${i}`);
    assert.equal(b.enAire,a.enAire);pasos++;
  }
}
// La reconstrucción debe respetar visibilidad, cambios de geometría y transformaciones.
oculto.visible=true;omitido.userData.sinColision=false;rampa.position.z=-8;
a.refrescar();b.refrescar();
for(let x=-15;x<=15;x+=.5)for(let z=-15;z<=15;z+=.5){
  assert.equal(b.altura(x,z,1),a.altura(x,z,1));consultas++;
}
const vacia=new THREE.Scene();
assert.equal(optimizada(vacia).altura(0,0,0),original(vacia).altura(0,0,0));
// Un apoyo exactamente en el borde mantiene las mismas comparaciones inclusivas.
for(const x of [-19,-18,-17,17,18,19])assert.equal(b.altura(x,0,0),a.altura(x,0,0));
console.log(`OK: ${consultas} consultas y ${pasos} pasos idénticos; saltos, rampas, escaleras, puertas móviles, cámara, instancias y refresco.`);

if(process.argv.includes('--benchmark')){
  function medir(nav){
    const p=new THREE.Vector3(0,0,4),inicio=performance.now();
    for(let i=0;i<800;i++){p.set(0,0,4);nav.mover(p,.02,0);}
    return performance.now()-inicio;
  }
  medir(a);medir(b);
  const antes=[],despues=[];
  for(let i=0;i<7;i++){
    if(i%2){despues.push(medir(b));antes.push(medir(a));}
    else{antes.push(medir(a));despues.push(medir(b));}
  }
  const mediana=valores=>valores.sort((x,y)=>x-y)[3];
  const originalMs=mediana(antes),optimizadaMs=mediana(despues);
  console.log(JSON.stringify({escena:'sintética, 800 operaciones mover, mediana de 7 tandas',originalMs,optimizadaMs,reduccionPorcentaje:100*(1-optimizadaMs/originalMs)}));
}
