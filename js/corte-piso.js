import * as THREE from 'three';
import {CONFIG,entrepisoA} from './config.js';
import {cotaPiso} from './elevadores.js';

// Las escaleras y los testeros atraviesan varias plantas. Sus tramos se
// recortan en coordenadas de mundo, después de compactar el campus.
export function crearCortePiso({campus,torres,pisosC,zonaElevadores,suelo,perimetro,espejos}){
  const visibilidad=new Map(),materiales=new Map(),geometrias=new Map();
  const planos=[new THREE.Plane(new THREE.Vector3(0,1,0)),new THREE.Plane(new THREE.Vector3(0,-1,0))];
  const limites=new THREE.Box3(),caja=new THREE.Box3();
  const excluidos=new Set([...espejos,pisosC.cubierta,...zonaElevadores.cabinas.map(c=>c.techo)]);
  const interiorC=torres.C.getObjectByName('Torre C · recorridos del 21 de noviembre');
  for(const nombre of [...interiorC.userData.techosInteriores,'Cubiertas de los extremos de Torre C']){
    excluidos.add(interiorC.getObjectByName(nombre));
  }
  excluidos.add(torres.A.getObjectByName('Techo blanco de la escalera y los dos ambientes posteriores de Torre A'));
  for(const [n,nivel] of pisosC.niveles){
    excluidos.add(nivel.getObjectByName(`Puente B-C · Piso ${n}`));
  }
  const nivelPorGrupo=new Map();
  for(const id of ['A','B']){
    const base=torres[id].getObjectByName(`Piso 1 - Torre ${id}`);
    for(const grupo of base.children){
      const piso=/^Piso (\d+) - Torre [AB]$/.exec(grupo.name);
      if(piso)nivelPorGrupo.set(grupo,Number(piso[1]));
      if(grupo.name.startsWith('Logo SENATI de la fachada'))nivelPorGrupo.set(grupo,12);
      if(grupo.name.startsWith('Pasadizo y puentes A-B'))excluidos.add(grupo);
    }
  }
  for(const [n,nivel] of zonaElevadores.niveles){
    nivelPorGrupo.set(nivel.grupo,n);
    excluidos.add(nivel.cubierta);
  }
  for(const [n,nivel] of pisosC.niveles)nivelPorGrupo.set(nivel,n);

  function mostrar(objeto,visible){
    if(objeto.visible===visible)return;
    if(!visibilidad.has(objeto))visibilidad.set(objeto,objeto.visible);
    objeto.visible=visible;
  }
  function restaurar(){
    for(const [objeto,anterior] of visibilidad)objeto.visible=anterior;
    for(const [material,anterior] of materiales)Object.assign(material,anterior);
    visibilidad.clear();
    materiales.clear();
    for(const [malla,original] of geometrias){
      malla.geometry.dispose();
      malla.geometry=original;
    }
    geometrias.clear();
  }
  function recortarMaterial(material){
    if(materiales.has(material))return;
    materiales.set(material,{clippingPlanes:material.clippingPlanes,clipShadows:material.clipShadows});
    material.clippingPlanes=planos;
    material.clipShadows=true;
  }
  function recortarMalla(malla,inferior,superior){
    // Una caja vertical conserva sus caras superior e inferior al seccionarla.
    // Así, el espesor de los muros sigue siendo visible en la vista de planta.
    const e=malla.matrixWorld.elements;
    if(!malla.isInstancedMesh&&malla.geometry.type==='BoxGeometry'&&Math.abs(e[1])+Math.abs(e[9])<1e-8&&Math.abs(e[5])>1e-8){
      geometrias.set(malla,malla.geometry);
      const geo=malla.geometry.clone();
      const posiciones=geo.attributes.position;
      for(let i=0;i<posiciones.count;i++){
        const y=e[13]+e[5]*posiciones.getY(i);
        posiciones.setY(i,(THREE.MathUtils.clamp(y,inferior,superior)-e[13])/e[5]);
      }
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
      malla.geometry=geo;
    }else{
      const lista=Array.isArray(malla.material)?malla.material:[malla.material];
      lista.forEach(recortarMaterial);
    }
  }
  function aislar(torre,numero){
    restaurar();
    const superiorC=torre==='C'&&numero>1;
    const edificio=superiorC?pisosC.grupo:torres[torre];
    const raices=[edificio];
    for(const capa of campus.children)mostrar(capa,capa===edificio);
    for(const capa of [suelo,perimetro]){
      const piezas=capa.children.filter(o=>o.userData.torre===torre&&(capa!==suelo||numero===1));
      if(!piezas.length)continue;
      mostrar(capa,true);
      for(const pieza of capa.children)mostrar(pieza,piezas.includes(pieza));
      raices.push(...piezas);
    }
    if(superiorC)mostrar(pisosC.niveles.get(numero).userData.rotulos,true);

    const y=cotaPiso(numero);
    const inferior=numero===1?0:y-(entrepisoA-CONFIG.altoPiso);
    const superior=y+(superiorC?entrepisoA:CONFIG.altoPiso)+.015;
    planos[0].constant=-inferior;
    planos[1].constant=superior;
    limites.makeEmpty();
    function visitar(objeto){
      if(excluidos.has(objeto)){mostrar(objeto,false);return;}
      if(nivelPorGrupo.has(objeto))mostrar(objeto,nivelPorGrupo.get(objeto)===numero);
      if(!objeto.visible)return;
      if(objeto.isMesh){
        const fuente=objeto.isInstancedMesh?objeto:objeto.geometry;
        if(!fuente.boundingBox)fuente.computeBoundingBox();
        caja.copy(fuente.boundingBox).applyMatrix4(objeto.matrixWorld);
        if(caja.max.y<inferior||caja.min.y>superior){mostrar(objeto,false);return;}
        if(caja.min.y<inferior||caja.max.y>superior){
          recortarMalla(objeto,inferior,superior);
          caja.min.y=Math.max(caja.min.y,inferior);
          caja.max.y=Math.min(caja.max.y,superior);
        }
        limites.union(caja);
      }
      objeto.children.forEach(visitar);
    }
    for(const raiz of raices){
      raiz.updateWorldMatrix(true,true);
      visitar(raiz);
    }
    return limites;
  }
  return {aislar,restaurar,contiene:punto=>planos.every(plano=>plano.distanceToPoint(punto)>=-1e-5)};
}

// Ajusta las ocho esquinas del corte al campo visual, también en pantallas estrechas.
export function encuadrarCorte(camara,controles,limites,vista){
  const ancho=camara.aspect>=1;
  const direccion=vista==='planta'
    ?new THREE.Vector3(ancho ? .001 : 0,1,ancho?0:.001)
    :new THREE.Vector3(ancho?1:.38,1.65,ancho ? .38 : 1);
  direccion.normalize();
  const derecha=new THREE.Vector3().crossVectors(camara.up,direccion).normalize();
  const arriba=new THREE.Vector3().crossVectors(direccion,derecha);
  const mitad=limites.getSize(new THREE.Vector3()).multiplyScalar(.5);
  const tangente=Math.tan(THREE.MathUtils.degToRad(camara.fov/2));
  let distancia=0;
  for(const x of [-mitad.x,mitad.x])for(const y of [-mitad.y,mitad.y])for(const z of [-mitad.z,mitad.z]){
    const esquina=new THREE.Vector3(x,y,z);
    const margen=Math.max(Math.abs(esquina.dot(arriba)),Math.abs(esquina.dot(derecha))/camara.aspect);
    distancia=Math.max(distancia,esquina.dot(direccion)+1.20*margen/tangente);
  }
  limites.getCenter(controles.target);
  camara.position.copy(controles.target).addScaledVector(direccion,distancia);
  controles.update();
}
