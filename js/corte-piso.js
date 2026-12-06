import * as THREE from 'three';
import {CONFIG,entrepisoA} from './config.js';
import {cotaPiso} from './elevadores.js';

// Las escaleras y los testeros atraviesan varias plantas. Sus tramos se
// recortan en coordenadas de mundo, después de compactar el campus.
export function crearCortePiso({campus,torres,pisosC,zonaElevadores,suelo,perimetro,espejos}){
  const visibilidad=new Map(),materiales=new Map(),geometrias=new Map();
  const alturasCabinas=new Map();
  const planos=[new THREE.Plane(new THREE.Vector3(0,1,0)),new THREE.Plane(new THREE.Vector3(0,-1,0))];
  const limites=new THREE.Box3(),caja=new THREE.Box3();
  const excluidos=new Set([...espejos,pisosC.cubierta,...zonaElevadores.cabinas.map(c=>c.techo)]);
  excluidos.add(campus.getObjectByName('Lona tensada del comedor'));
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
    for(const [cabina,altura] of alturasCabinas){
      cabina.position.y=altura;
      cabina.updateWorldMatrix(true,true);
    }
    alturasCabinas.clear();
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
    if(torre==='S'){
      const sotanos=campus.getObjectByName('Sótanos del campus · video 3 diciembre');
      const nivel=sotanos.userData.niveles.get(numero);
      for(const capa of campus.children)mostrar(capa,capa===sotanos);
      for(const capa of sotanos.children)mostrar(capa,capa===nivel);
      nivel.traverse(o=>{if(o.userData.cubiertaSotano||o.isLight)mostrar(o,false);});
      // El conjunto de este nivel incluye su escalera de llegada desde arriba.
      // Recortar la caja al techo mantiene legible la planta del estacionamiento.
      const base=.14+3.4*numero,techo=base+2.9;
      planos[0].constant=-(base-.26);planos[1].constant=techo;
      nivel.updateWorldMatrix(true,true);
      nivel.traverse(o=>{if(o.isMesh&&o.visible){
        const b=new THREE.Box3().setFromObject(o,true);
        if(b.max.y<base-.26||b.min.y>techo)mostrar(o,false);
        else if(b.min.y<base-.26||b.max.y>techo)recortarMalla(o,base-.26,techo);
      }});
      return new THREE.Box3(new THREE.Vector3(39.8,base-.24,-4.2),new THREE.Vector3(80.2,techo,26.4));
    }
    const superiorC=torre==='C'&&numero>1;
    const edificio=superiorC?pisosC.grupo:torres[torre];
    const raices=[edificio];
    for(const capa of campus.children)mostrar(capa,capa===edificio);
    for(const capa of superiorC?[]:[suelo,perimetro]){
      const piezas=capa.children.filter(o=>o.userData.torre===torre&&(capa!==suelo||numero===1));
      if(!piezas.length)continue;
      mostrar(capa,true);
      for(const pieza of capa.children)mostrar(pieza,piezas.includes(pieza));
      raices.push(...piezas);
    }
    if(torre==='C'&&numero<=2){
      const nombres=numero===2?['Sector posterior de Torre C · espejo de A']:
        ['Lateral de Torre C · video 15 noviembre','Acceso al subterráneo · Torre C',
        'Cochera y fachada · video 25 noviembre','Jardín interior y encuentro B-C · referencia 1 diciembre',
        'Jardines adosados al muro de Torre C','Acabados del pasadizo B-C · video hasta 01:50'];
      const exterioresC=nombres.map(n=>campus.getObjectByName(n)).filter(Boolean);
      const ramas=new Set();
      for(const raiz of exterioresC)for(let p=raiz;p&&p!==campus;p=p.parent)ramas.add(p);
      function habilitar(o){
        mostrar(o,ramas.has(o));
        if(!ramas.has(o)||exterioresC.includes(o))return;
        o.children.forEach(habilitar);
      }
      for(const capa of campus.children)if(ramas.has(capa))habilitar(capa);
      raices.push(...exterioresC);
      if(numero===1)mostrar(interiorC.getObjectByName('Planta 01 · nombres del croquis'),true);
    }

    const y=cotaPiso(numero);
    if(torre==='B'&&zonaElevadores.niveles.has(numero)){
      for(const {grupo} of zonaElevadores.cabinas){
        alturasCabinas.set(grupo,grupo.position.y);
        grupo.position.y=y;
      }
    }
    const inferior=numero===1?0:y-(entrepisoA-CONFIG.altoPiso);
    const superior=y+CONFIG.altoPiso+.015;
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
