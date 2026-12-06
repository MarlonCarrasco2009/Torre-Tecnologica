import * as T from 'three';
import {recogerLucesPatio} from './luces-patio.js';
import {crearLuzDePasadizos} from './luz-pasadizos.js';

export function instalarPlafones(campus,escena){
  const blanco=new T.MeshStandardMaterial({color:0xffffff,roughness:.9});
  const difusor=new T.MeshStandardMaterial({color:0xcdd0cf,roughness:1,metalness:0});
  const disco=new T.CylinderGeometry(.29,.29,.055,32);
  const difusorExterior=new T.MeshStandardMaterial({color:0xf4f4f4,emissive:0xffffff,emissiveIntensity:0});
  const marquesinas=new Map();
  for(const torre of ['A','C']){
    const friso=campus.getObjectByName('Friso de placas del segundo piso de Torre '+torre);
    const marquesina=friso.parent.getObjectByName('Piso exterior junto a la fachada de Torre '+torre);
    marquesina.userData.techoBlanco=friso.userData.techoBlanco=true;
    marquesina.userData.filaPlafones='z';
    marquesinas.set(marquesina,torre==='A'?'Focos circulares de la Sala de Conferencias':'Focos circulares de la marquesina de Torre C');
  }
  const techosPasadizo=new Set(marquesinas.keys());
  const columnaJardin=new T.Box3().setFromObject(campus.getObjectByName('Columna adicional junto al jardín frontal - Torre A'),true);
  const losaA=campus.getObjectByName('Losa del segundo piso de Torre A');
  const techoHueco=losaA.children.find(pieza=>{
    const caja=new T.Box3().setFromObject(pieza,true);
    return caja.min.x<=columnaJardin.min.x && caja.max.x>=columnaJardin.max.x &&
      caja.min.z<=columnaJardin.min.z && caja.max.z>columnaJardin.max.z;
  });
  techoHueco.userData.filaPlafones='x';
  techosPasadizo.add(techoHueco);
  const pasoFrontal=new T.Box3().setFromObject(campus.getObjectByName('Base frontal de Torre B'),true);
  for(const torre of ['A','B','C']){
    const losa=campus.getObjectByName('Losa del segundo piso de Torre '+torre);
    for(const pieza of losa.children){
      if(torre==='B'){
        const caja=new T.Box3().setFromObject(pieza,true);
        if(caja.min.z>=pasoFrontal.min.z-.02 && caja.max.x-caja.min.x>5)
          pieza.userData.filaPlafones='x';
      }
      if(pieza.userData.filaPlafones){
        pieza.userData.techoBlanco=true;
        techosPasadizo.add(pieza);
      }
    }
  }
  const puntos=[];
  const tramos=[];
  function instalarFila(pieza,caja,eje,nombre){
    const largo=caja.max[eje]-caja.min[eje];
    if(largo<1)return;
    const exterior=techosPasadizo.has(pieza);
    const separacion=exterior?3.6:eje==='z'?10:5;
    const cantidad=Math.max(1,Math.round(largo/separacion));
    const focos=exterior?new T.InstancedMesh(disco,difusorExterior,cantidad):null;
    tramos.push({caja,eje,exterior});
    for(let i=0;i<cantidad;i++){
      const pos=caja.getCenter(new T.Vector3());
      pos[eje]=caja.min[eje]+largo*(i+.5)/cantidad;
      pos.y=caja.min.y-.0275;
      puntos.push({soporte:pieza.parent,pos,exterior});
      if(focos){
        focos.setMatrixAt(i,new T.Matrix4().makeTranslation(pos.x,pos.y,pos.z));
      }else{
        const luz=new T.Mesh(disco,difusor);
        luz.name='Plafón circular blanco';
        luz.userData.sinColision=true;
        luz.position.copy(pos);
        pieza.parent.attach(luz);
      }
    }
    if(focos){
      focos.name=nombre;
      focos.userData.sinColision=true;
      pieza.parent.attach(focos);
    }
  }
  campus.updateWorldMatrix(true,true);
  const piezas=[];
  campus.traverse(o=>{if(o.isMesh && (o.userData.techoBlanco||o.userData.filaPlafones||o.userData.luzVestibulo||o.name==='Difusor blanco del pasadizo'))piezas.push(o);});
  for(const pieza of piezas){
    if(pieza.userData.luzVestibulo){
      // El corte puede ocultar la cubierta aunque el vestíbulo siga a la vista.
      puntos.push({soporte:pieza.parent.parent,pos:pieza.getWorldPosition(new T.Vector3()),vestibulo:true});
      continue;
    }
    if(pieza.name==='Difusor blanco del pasadizo'){
      pieza.material=difusor;
      puntos.push({soporte:pieza.parent,pos:pieza.getWorldPosition(new T.Vector3())});
      continue;
    }
    if(pieza.userData.techoBlanco){
      const caras=Array.isArray(pieza.material)?pieza.material.slice():Array(6).fill(pieza.material);
      caras[3]=blanco;
      pieza.material=caras;
    }
    const eje=pieza.userData.filaPlafones;
    if(!eje)continue;
    const caja=new T.Box3().setFromObject(pieza,true);
    if(pieza===techoHueco){
      const paneles=campus.getObjectByName('Piso 1 - Torre A')
        .getObjectsByProperty('name','Revestimiento exterior de paneles verticales de Torre A');
      const pared=paneles.map(panel=>new T.Box3().setFromObject(panel,true))
        .find(b=>b.max.x>=columnaJardin.max.x && b.max.z<columnaJardin.min.z && b.min.z>0);
      const paso=caja.clone();
      paso.min.x=pared.min.x;
      paso.max.x=pared.max.x;
      paso.min.z=pared.max.z;
      paso.max.z=columnaJardin.min.z;
      instalarFila(pieza,paso,eje,'Focos entre la columna y la pared de Torre A');
      caja.min.z=columnaJardin.max.z;
      instalarFila(pieza,caja,eje,'Focos del paso cubierto frente al jardín de Torre A');
    }else{
      instalarFila(pieza,caja,eje,marquesinas.get(pieza)??'Focos circulares del pasadizo del primer piso');
    }
  }
  const aplicarCampo=crearLuzDePasadizos(puntos.map(p=>p.pos),tramos);
  const patio=recogerLucesPatio(campus);
  puntos.push(...patio.puntos);
  // Los focos cercanos complementan la iluminación precalculada.
  const luces=Array.from({length:4},()=>{
    const luz=new T.SpotLight(0xffffff,0,7.5,Math.PI/5,.68,2);
    escena.add(luz,luz.target);return luz;
  });
  function actualizar(camara,noche){
    patio.actualizar(noche);
    aplicarCampo.noche.value=noche;
    difusorExterior.emissiveIntensity=4*noche;
    const cercanos=noche===0?[]:puntos.filter(p=>p.pos.distanceToSquared(camara.position)<225 &&
      visible(p.soporte)).sort((a,b)=>a.pos.distanceToSquared(camara.position)-b.pos.distanceToSquared(camara.position));
    luces.forEach((luz,i)=>{
      const p=cercanos[i];
      luz.intensity=p?noche*(p.patio?6:p.vestibulo||p.exterior?80:32):0;
      if(p){
        luz.color.setHex(p.patio?0xffe4b4:0xffffff);
        luz.angle=p.patio==='baliza'?1.22:Math.PI/5;
        luz.position.copy(p.pos);luz.target.position.copy(p.pos);
        if(p.direccion)luz.target.position.add(p.direccion);
        else{luz.position.y-=.06;luz.target.position.y-=1.06;}
        luz.updateMatrixWorld();luz.target.updateMatrixWorld();
      }
    });
  }
  actualizar.aplicarMateriales=aplicarCampo.aplicar;
  return actualizar;
}
function visible(objeto){
  for(let o=objeto;o;o=o.parent)if(!o.visible)return false;
  return true;
}
