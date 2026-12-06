import * as T from 'three';
import {bloque} from './geometria.js';

const caja=o=>new T.Box3().setFromObject(o,true);

export function igualarAulasC4(nivel){
  nivel.updateWorldMatrix(true,true);
  const muros=nivel.getObjectByName('Muro liso en L del cuarto piso');
  const aulas=nivel.children.filter(o=>/^C-40[0-4]$/.test(o.name)).sort((a,b)=>a.name.localeCompare(b.name));
  const vidrio=caja(nivel.getObjectByName('Cristal de la fachada de aulas'));
  const pisoInterior=abrirRecintoCentral(nivel,muros,aulas[1]);
  const pasadizos=nivel.children.filter(o=>o.name==='Suelo del pasadizo junto a las aulas');
  function esquinaDelAula(aula){
    const planta=caja(aula);
    const retorno=muros.children.find(o=>o.name==='Cierre en L hacia el pasadizo'
      &&caja(o).min.z>planta.min.z&&caja(o).max.z<planta.max.z);
    return caja(retorno);
  }
  const plantaCentral=caja(aulas[2]),esquinaCentral=esquinaDelAula(aulas[2]);
  let avanceCentral=(plantaCentral.max.z+plantaCentral.min.z-esquinaCentral.max.z-esquinaCentral.min.z)/2;
  if(nivel.userData.piso===5||nivel.userData.piso===6){
    const divisiones=muros.getObjectsByProperty('name','Pared blanca transversal del cuarto piso')
      .map(caja).sort((a,b)=>a.min.z-b.min.z);
    const anchoVecino=esquinaDelAula(aulas[1]).min.z-divisiones[0].max.z;
    avanceCentral=divisiones[1].max.z+anchoVecino-esquinaCentral.min.z;
    const tabique=divisiones[2],lado=1.5;
    const columna=bloque(new T.Group(),{x:tabique.max.x-lado/2,z:tabique.max.z+lado/2,
      y:(tabique.min.y+tabique.max.y)/2,ancho:lado,fondo:lado,alto:tabique.max.y-tabique.min.y,
      material:muros.getObjectByName('Pared blanca transversal del cuarto piso').material});
    columna.name='Columna de esquina de C-'+nivel.userData.piso+'03';
    muros.attach(columna);
  }
  const esquinas=[{esquina:esquinaCentral,avance:avanceCentral},{esquina:esquinaDelAula(aulas[3]),avance:-.4}];
  // Mover juntos cada costado y los bordes coincidentes de ambos acabados de piso.
  function extender(z){
    const tramo=esquinas.find(({esquina})=>z>=esquina.min.z-.001&&z<=esquina.max.z+.001);
    return tramo?z+tramo.avance:z;
  }
  [muros,aulas[2],aulas[3],...pasadizos].forEach(o=>ajustarLongitud(o,extender));
  const cajas=[],vanos=[];
  for(const objeto of muros.children){
    if(objeto.isMesh)cajas.push(caja(objeto));
    else{
      // Los paños y el dintel dan la cara interior continua del acceso.
      const material=objeto.children[0].material;
      for(const parte of objeto.children){
        if(parte.material===material)cajas.push(caja(parte));
        else vanos.push(caja(parte));
      }
    }
  }
  const retorno=caja(muros.getObjectByName('Retorno del muro del pasadizo'));
  const franjas=aulas.map((aula,i)=>{
    const planta=caja(aula),inicio=i===0?retorno.max.z:planta.min.z;
    const fin=i===aulas.length-1?vidrio.max.z:planta.max.z;
    const cortes=[inicio,fin,...[...cajas,...vanos].flatMap(b=>[b.min.z,b.max.z])
      .filter(z=>z>inicio&&z<fin)].sort((a,b)=>a-b);
    let area=0,tramo;
    for(let j=1;j<cortes.length;j++){
      const desde=cortes[j-1],hasta=cortes[j],z=(desde+hasta)/2;
      if(hasta===desde)continue;
      const enTramo=b=>b.min.z<z&&z<b.max.z;
      const borde=Math.min(planta.max.x,...cajas.filter(enTramo).map(b=>b.min.x));
      const ancho=Math.max(0,borde-vidrio.max.x);
      area+=ancho*(hasta-desde);
      // Variar únicamente un tramo recto de ancho completo, lejos de puertas y retornos.
      if(Math.abs(borde-planta.max.x)<.001&&!vanos.some(enTramo)&&(!tramo||hasta-desde>tramo.hasta-tramo.desde)){
        tramo={desde,hasta,ancho};
      }
    }
    return {...tramo,area};
  });
  // La suma de los cambios de longitud debe ser cero para conservar ambos testeros.
  const areaComun=franjas.reduce((s,f)=>s+f.area/f.ancho,0)/franjas.reduce((s,f)=>s+1/f.ancho,0);
  for(const f of franjas)f.cambio=(areaComun-f.area)/f.ancho;
  function nuevaZ(z){
    return franjas.reduce((pos,f)=>pos+f.cambio*T.MathUtils.clamp((z-f.desde)/(f.hasta-f.desde),0,1),z);
  }
  [muros,...aulas,...pasadizos,pisoInterior].forEach(o=>ajustarLongitud(o,nuevaZ));
}

function ajustarLongitud(raiz,nuevaZ){
  const p=new T.Vector3();
  function ajustar(o){
    if(o.userData.puertaInteractiva){
      o.getWorldPosition(p);
      p.z=nuevaZ(p.z);
      o.position.copy(o.parent.worldToLocal(p));
    }else if(o.isMesh){
      const geo=o.geometry.clone(),pos=geo.attributes.position;
      for(let i=0;i<pos.count;i++){
        o.localToWorld(p.fromBufferAttribute(pos,i));
        p.z=nuevaZ(p.z);
        o.worldToLocal(p);
        pos.setXYZ(i,p.x,p.y,p.z);
      }
      geo.computeBoundingBox();geo.computeBoundingSphere();
      o.geometry=geo;
    }else o.children.forEach(ajustar);
  }
  ajustar(raiz);
}

function abrirRecintoCentral(nivel,muros,aula){
  const paredInterior=muros.getObjectByName('Lateral de los dos recintos del cuarto piso');
  const lateral=caja(paredInterior);
  const division=muros.children.find(o=>o.name==='Pared blanca transversal del cuarto piso'
    &&Math.abs(caja(o).min.z-lateral.max.z)<.01);
  const tabique=caja(division);
  const frente=muros.children.find(o=>o.name==='Muro recto junto al pasadizo'
    &&caja(o).max.z>lateral.min.z&&caja(o).max.z<lateral.max.z);
  const borde=caja(frente),piezas=new T.Group();
  function pared(x1,x2,z1,z2,nombre){
    bloque(piezas,{x:(x1+x2)/2,z:(z1+z2)/2,y:(borde.min.y+borde.max.y)/2,
      ancho:x2-x1,fondo:z2-z1,alto:borde.max.y-borde.min.y,material:frente.material}).name=nombre;
  }
  pared(tabique.max.x,borde.min.x,tabique.min.z,tabique.max.z,'Costado del recinto central de C4');
  pared(borde.min.x,borde.max.x,borde.max.z,tabique.max.z,'Frente del recinto central de C4');
  paredInterior.removeFromParent();
  for(const pared of muros.getObjectsByProperty('name','Cierre transversal de los dos recintos'))pared.removeFromParent();
  for(const pared of [...piezas.children])muros.attach(pared);
  const piso=new T.Mesh(new T.PlaneGeometry(borde.min.x-lateral.min.x,tabique.min.z-lateral.min.z),aula.material);
  piso.name='Piso interior del recinto central de C4';
  piso.rotation.x=-Math.PI/2;
  piso.position.set((lateral.min.x+borde.min.x)/2,caja(aula).max.y+.002,(lateral.min.z+tabique.min.z)/2);
  piso.receiveShadow=true;
  nivel.attach(piso);
  return piso;
}
