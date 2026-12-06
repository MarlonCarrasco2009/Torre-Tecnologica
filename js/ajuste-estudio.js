import * as THREE from 'three';
import {CONFIG} from './config.js';
import {ajustarX,ajustarZ,zTorreC,compactarFranja} from './franja-campus.js';
import {ajustarPizarraFinal} from './piedra-piso.js';
import {conectarTorresBC} from './puentes-b-c.js';
import {FIN_PANEL_PEATONAL,COTA_PANEL_PEATONAL,construirJardinerasExteriores} from './cochera-video.js';
import {componerEsquinaJardinBC} from './esquina-jardin-bc.js';
import {ubicarDirectorioBC} from './detalles-pasadizo-bc.js';
import {refinarAcabadosBC} from './acabados-pasadizo-bc.js';
import {alinearJardinesBC} from './jardines-adosados-bc.js';
import {crearSotanosCampus} from './sotanos-campus.js';
import {colocarControlVehicular} from './subterraneo-c.js';

export function ubicacionCampus(campus,x,y,z,torreC=false){
  let posicionZ=torreC?zTorreC(z):ajustarZ(z,x);
  const ajuste=campus.userData.ajusteFondoC;
  if(torreC&&ajuste&&x>=ajuste.oeste&&x<=ajuste.este){
    posicionZ=ajuste.destinoFrente+(posicionZ-ajuste.frente)*ajuste.escala;
  }
  return campus.localToWorld(new THREE.Vector3(ajustarX(x),y,posicionZ));
}

function alinearFondoTorreC(campus,pisosC){
  const torreB=campus.getObjectByName('Torre B');
  const extremosB=new THREE.Box3();
  for(const nombre of ['Paño saliente de la fachada trasera · Torre B','Paño saliente de la fachada frontal · Torre B']){
    for(const paño of torreB.getObjectsByProperty('name',nombre))extremosB.expandByObject(paño,true);
  }
  const azotea=pisosC.cubierta.parent;
  const limites=new THREE.Box3();
  for(const pieza of azotea.children){
    if(pieza.name==='Remate del testero')limites.expandByObject(pieza,true);
  }
  const frente=limites.max.z,destinoFrente=extremosB.max.z;
  // La fachada definitiva de C se replica desde A mediante un reflejo en X.
  // Su plano trasero en Z ya se puede medir antes de colocar la entrada.
  const fachadaSuperior=campus.getObjectByName('Torre A').getObjectByName('Paño saliente oeste de la fachada trasera de Torre A');
  const fondoC=new THREE.Box3().setFromObject(fachadaSuperior,true).min.z;
  const escala=(extremosB.max.z-fondoC)/(frente-limites.min.z);
  const cajaCubierta=new THREE.Box3().setFromObject(azotea,true);
  const origen=campus.getObjectByName('Torre C').position.x;
  const desfaseX=ajustarX(origen)-origen;
  campus.userData.ajusteFondoC={frente,destinoFrente,escala,oeste:cajaCubierta.min.x-desfaseX,este:cajaCubierta.max.x-desfaseX};
  function ajustar(objeto){
    const eje=objeto.parent.worldToLocal(new THREE.Vector3(0,0,frente)).z;
    const destino=objeto.parent.worldToLocal(new THREE.Vector3(0,0,destinoFrente)).z;
    objeto.position.z=destino+(objeto.position.z-eje)*escala;
    objeto.scale.z*=escala;
  }
  ajustar(pisosC.grupo);
  const planta=campus.getObjectByName('Piso 1 - Torre C');
  for(const objeto of planta.children){
    if(objeto.name!=='Base continua del patio de Torre C')ajustar(objeto);
  }
  ajustar(campus.getObjectByName('Lateral de Torre C · video 15 noviembre'));
  for(const rotulo of campus.getObjectByName('Etiquetas')?.children??[]){
    if(rotulo.userData.ambiente?.startsWith('c-')||rotulo.element?.textContent==='Torre C')ajustar(rotulo);
  }
  const cerco=campus.getObjectByName('Cochera y fachada · video 25 noviembre');
  if(cerco){
    // La cara exterior de la celosía está a -0.20 del origen del conjunto.
    const posicion=cerco.getWorldPosition(new THREE.Vector3());
    posicion.z=fondoC+.20/CONFIG.escalaLongitudinalCampus;
    cerco.position.copy(cerco.parent.worldToLocal(posicion));
    const bordeJardin=cerco.worldToLocal(new THREE.Vector3(0,0,extremosB.min.z)).z;
    construirJardinerasExteriores(cerco,bordeJardin);
  }
}
function completarTesterosPlantaBajaC(campus,pisosC){
  const planta=campus.getObjectByName('Piso 1 - Torre C');
  const segundo=pisosC.niveles.get(2);
  const union=segundo.localToWorld(new THREE.Vector3(0,-.16,0)).y;
  const base=.08;
  const remates=pisosC.cubierta.parent.getObjectsByProperty('name','Remate del testero');
  const cajas=remates.map(remate=>new THREE.Box3().setFromObject(remate,true));
  const ejeDoble=Math.min(...cajas.map(c=>c.min.x))+Math.max(...cajas.map(c=>c.max.x));
  for(const [i,remate] of remates.entries()){
    const borde=cajas[i];
    const centro=borde.getCenter(new THREE.Vector3()),medida=borde.getSize(new THREE.Vector3());
    if(remate.userData.referenciaAltura.includes('frontal')){
      const anterior=borde.min.x;
      borde.min.x=ejeDoble-borde.max.x;borde.max.x=ejeDoble-anterior;
    }
    const cerco=campus.getObjectByName('Cochera y fachada · video 25 noviembre');
    const finPanel=cerco.localToWorld(new THREE.Vector3(FIN_PANEL_PEATONAL,0,0)).x,piezas=[];
    if(borde.max.z<0&&borde.min.x<finPanel&&borde.max.x>finPanel){
      // Vano real de las dos celosías junto al portal. Evita que el muro
      // macizo ocupe sus ranuras; conserva el basamento y el dintel de C.
      piezas.push([finPanel,borde.max.x,base,union],
        [borde.min.x,finPanel,base,CONFIG.baseY+.01],
        [borde.min.x,finPanel,COTA_PANEL_PEATONAL+.04,union]);
    }else piezas.push([borde.min.x,borde.max.x,base,union]);
    for(const [izq,der,inferior,superior] of piezas){
      const muro=new THREE.Mesh(new THREE.BoxGeometry(der-izq,superior-inferior,medida.z),remate.material);
      muro.name='Paño del testero · planta baja C';
      muro.userData.tramoTestero=i;
      muro.position.set((izq+der)/2,(inferior+superior)/2,centro.z);
      muro.castShadow=muro.receiveShadow=true;
      planta.attach(muro);
    }
  }
  for(const pared of planta.getObjectsByProperty('name','Testero cerrado')){
    pared.material=remates[0].material;
  }
}
function registrar(raiz,torreC,alinearFachadas=false){
  const p=new THREE.Vector3(),inv=new THREE.Matrix4(),m=new THREE.Matrix4(),temp=new THREE.Object3D();
  function convertir(v){
    v.z=torreC?zTorreC(v.z):ajustarZ(v.z,v.x);v.x=ajustarX(v.x);return v;
  }
  function mover(o){
    o.getWorldPosition(p);convertir(p);o.position.copy(o.parent.worldToLocal(p));o.updateMatrixWorld(true);
  }
  function visitar(o){
    if(o.userData.puertaInteractiva||o.userData.conservarForma||o.isSprite||o.isCSS2DObject){mover(o);return;}
    if(o.isInstancedMesh){
      // En las losas y cerramientos instanciados también cambian los extremos, no solo el centro.
      o.geometry.computeBoundingBox();
      const bb=o.geometry.boundingBox,box=new THREE.Box3(),world=new THREE.Matrix4();
      for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,m);world.multiplyMatrices(o.matrixWorld,m);
        box.copy(bb).applyMatrix4(world);const a=box.min.clone(),b=box.max.clone();convertir(a);convertir(b);
        m.decompose(temp.position,temp.quaternion,temp.scale);
        o.localToWorld(temp.position);convertir(temp.position);
        // En una franja comprimida, el centro transformado de un paño largo
        // puede invadir el vano aunque sus dos extremos estén bien medidos.
        if(alinearFachadas&&Math.abs(temp.quaternion.w)>.999999){
          temp.position.z=(a.z+b.z)/2;
        }
        o.worldToLocal(temp.position);
        if(!torreC){
          const dx=box.max.x-box.min.x,dz=box.max.z-box.min.z;
          if(dx>.001&&dz>.001){
            const kx=(b.x-a.x)/dx,kz=(b.z-a.z)/dz;
            const cruzado=Math.abs(new THREE.Vector3(1,0,0).applyQuaternion(temp.quaternion).z)>.7;
            temp.scale.x*=cruzado?kz:kx;temp.scale.z*=cruzado?kx:kz;
          }
        }
        temp.updateMatrix();o.setMatrixAt(i,temp.matrix);
      }
      o.instanceMatrix.needsUpdate=true;o.computeBoundingBox();o.computeBoundingSphere();return;
    }
    if(o.isMesh){
      const g=o.geometry.clone(),pos=g.attributes.position;
      inv.copy(o.matrixWorld).invert();
      for(let i=0;i<pos.count;i++){
        p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);convertir(p);p.applyMatrix4(inv);pos.setXYZ(i,p.x,p.y,p.z);
      }
      pos.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();o.geometry=g;
    }
    for(const hijo of o.children)visitar(hijo);
  }
  visitar(raiz);
}
// Aplica una sola pendiente a la tierra, la coronación y las plantaciones
// una vez que la rampa y el jardín tienen su planta definitiva.
function inclinarJardinCentral(jardin){
  const [,norte,esquina,oeste]=jardin.userData.contorno.map(([x,z])=>
    new THREE.Vector2(ajustarX(x),ajustarZ(z,x)));
  const caida=1.55;
  const pendienteX=-caida/(esquina.x-oeste.x);
  const pendienteZ=(-caida-pendienteX*(esquina.x-norte.x))/(esquina.y-norte.y);
  const desnivel=(x,z)=>pendienteX*(x-esquina.x)+pendienteZ*(z-esquina.y)-caida;
  // La base del muro y la tierra sigue apoyada en el pavimento horizontal.
  for(const nombre of ['Muro plomo de contención del jardín','Jardín con base de contención']){
    const malla=jardin.getObjectByName(nombre),geo=malla.geometry,pos=geo.attributes.position;
    geo.computeBoundingBox();
    const base=geo.boundingBox.min.y;
    for(let i=0;i<pos.count;i++){
      if(Math.abs(pos.getY(i)-base)>.001)continue;
      pos.setY(i,base-desnivel(pos.getX(i)+malla.position.x,pos.getZ(i)+malla.position.z));
    }
    pos.needsUpdate=true;
    geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
  }
  const pendiente=new THREE.Matrix4().set(
    1,0,0,0, pendienteX,1,pendienteZ,desnivel(0,0), 0,0,1,0, 0,0,0,1);
  jardin.updateMatrix();
  jardin.matrix.multiply(pendiente);
  jardin.matrixAutoUpdate=false;
}
export function prepararCampus(campus,{arquitectura,pisosSuperiores,jardines,pisosC}){
  // Construir todos los cortes antes de registrar sus transformaciones.
  for(let n=5;n<=11;n++)pisosSuperiores.obtener(n);
  campus.updateMatrixWorld(true);
  const reservas=[arquitectura.grupo,pisosSuperiores.grupo,jardines.grupo,
    campus.getObjectByName('Torre C · recorridos del 21 de noviembre'),
    campus.getObjectByName('Lateral de Torre C · video 15 noviembre')];
  if(pisosC)reservas.push(pisosC.grupo);
  const temporal=new THREE.Group(),padres=reservas.map(o=>o.parent);
  reservas.forEach(o=>temporal.attach(o));
  compactarFranja(campus);
  inclinarJardinCentral(campus.getObjectByName('Jardín central trapezoidal'));
  campus.updateMatrixWorld(true);
  reservas.forEach((o,i)=>{registrar(o,i>=3,o===arquitectura.grupo);padres[i].attach(o);});
  if(pisosC){
    alinearFondoTorreC(campus,pisosC);
    campus.updateMatrixWorld(true);
    completarTesterosPlantaBajaC(campus,pisosC);
    conectarTorresBC(campus,pisosC);
  }
  campus.scale.z=CONFIG.escalaLongitudinalCampus;
  campus.position.z=-CONFIG.fondoCampus/2*(.85-campus.scale.z);
  campus.updateMatrixWorld(true);
  if(pisosC)componerEsquinaJardinBC(campus,pisosC);
  colocarControlVehicular(campus);
  const inicio=jardines.puntoInicio;inicio.copy(ubicacionCampus(campus,inicio.x,inicio.y,inicio.z));
  alinearJardinesBC(campus,jardines);
  ubicarDirectorioBC(campus);
  refinarAcabadosBC(campus);
  ajustarPizarraFinal(campus);
  crearSotanosCampus(campus);
}

