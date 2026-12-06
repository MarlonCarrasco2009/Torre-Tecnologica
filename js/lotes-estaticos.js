import * as T from 'three';

// Las mallas originales siguen disponibles para seleccionar, recorrer y cortar los pisos.
// Solo durante el dibujo se sustituyen piezas opacas que comparten padre y acabado.
export function crearLotesEstaticos(campus){
  const acabados=new Map(),materiales=new Map(),lotes=[];
  function acabado(material){
    if(material.userData.emisorPatio)return material;
    if(acabados.has(material))return acabados.get(material);
    let clave=material.uuid,usarColor=false;
    if(!Object.values(material).some(valor=>valor?.isTexture)){
      const datos=material.toJSON();
      for(const campo of ['uuid','name','metadata','color','userData'])delete datos[campo];
      clave=JSON.stringify(datos);
      usarColor=true;
    }
    if(!materiales.has(clave)){
      const mat=usarColor?material.clone():material;
      if(usarColor){mat.color.set(0xffffff);mat.vertexColors=true;}
      materiales.set(clave,mat);
    }
    const valor=materiales.get(clave);
    acabados.set(material,valor);
    return valor;
  }
  const padres=[],mobiliario=[];
  function visitar(o){
    if(o.userData.colisionDinamica||o.userData.puertaInteractiva||o.userData.bebedero)return;
    if(o.userData.mobiliarioAula)mobiliario.push({grupo:o,caja:new T.Box3().setFromObject(o)});
    if(o.children.length)padres.push(o);
    for(const hijo of o.children)visitar(hijo);
  }
  visitar(campus);
  for(const padre of padres){
    const grupos=new Map();
    for(const m of padre.children){
      if(!m.isMesh||m.isInstancedMesh||m.children.length||!m.visible||m.userData.info||
         m.userData.colisionDinamica||m.isSkinnedMesh)continue;
      const mat=m.material,g=m.geometry;
      if(g.drawRange.start!==0||g.drawRange.count!==Infinity||g.morphAttributes.position||
         !g.attributes.normal||Object.keys(g.attributes).some(a=>!['position','normal','uv'].includes(a))||
         g.attributes.position.count>512||m.matrix.determinant()<=0)continue;
      const varios=Array.isArray(mat);
      if((varios?mat:[mat]).some(a=>!(a.isMeshStandardMaterial||a.isMeshBasicMaterial)||
        a.transparent||a.transmission>0||a.vertexColors||!a.visible))continue;
      const caras=varios?g.groups:[{start:0,count:g.index?.count??g.attributes.position.count}];
      for(const {start,count,materialIndex} of caras){
        const original=varios?mat[materialIndex]:mat,material=acabado(original);
        const clave=[material.uuid,m.castShadow,m.receiveShadow,m.renderOrder,m.layers.mask].join('/');
        if(!grupos.has(clave))grupos.set(clave,{material,partes:[]});
        grupos.get(clave).partes.push({m,original,start,count});
      }
    }
    const combinados=[...grupos.values()];
    if(combinados.reduce((n,g)=>n+g.partes.length-1,0)<2)continue;
    const originales=new Set(),mallas=[];
    for(const {material,partes} of combinados){
      const primera=partes[0].m;
      if(partes.length===1&&!Array.isArray(primera.material))continue;
      const lote=new T.Mesh(unirGeometrias(partes,material.vertexColors),material);
      lote.castShadow=primera.castShadow;lote.receiveShadow=primera.receiveShadow;
      lote.renderOrder=primera.renderOrder;lote.layers.mask=primera.layers.mask;
      lote.visible=false;lote.userData.sinColision=true;lote.raycast=()=>{};
      padre.add(lote);
      mallas.push(lote);
      for(const parte of partes)originales.add(parte.m);
    }
    lotes.push({mallas,piezas:[...originales]});
  }
  const activos=[],mueblesOcultos=[];
  return {
    limitarMobiliario(posicion,alcance){
      if(!Number.isFinite(alcance))return;
      for(const {grupo,caja} of mobiliario){
        if(grupo.visible&&caja.distanceToPoint(posicion)>alcance){
          grupo.visible=false;mueblesOcultos.push(grupo);
        }
      }
    },
    mostrar(){
      for(const grupo of lotes){
        if(!grupo.piezas.every(m=>m.visible))continue;
        for(const m of grupo.piezas)m.visible=false;
        for(const lote of grupo.mallas)lote.visible=true;
        activos.push(grupo);
      }
    },
    restaurar(){
      for(const grupo of mueblesOcultos)grupo.visible=true;
      mueblesOcultos.length=0;
      for(const {mallas,piezas} of activos){
        for(const lote of mallas)lote.visible=false;
        for(const m of piezas)m.visible=true;
      }
      activos.length=0;
    }
  };
}

function unirGeometrias(partes,usarColor){
  const vertices=partes.reduce((total,p)=>total+p.count,0);
  const posiciones=new Float32Array(vertices*3),normales=new Float32Array(vertices*3),uv=new Float32Array(vertices*2);
  const colores=usarColor?new Float32Array(vertices*3):null;
  const v=new T.Vector3(),normal=new T.Matrix3();
  let destino=0;
  for(const {m,original,start,count} of partes){
    const g=m.geometry,{position:p,normal:n,uv:t}=g.attributes;
    normal.getNormalMatrix(m.matrix);
    for(let cara=start;cara<start+count;cara++){
      const i=g.index?g.index.getX(cara):cara,j=destino++;
      v.fromBufferAttribute(p,i).applyMatrix4(m.matrix).toArray(posiciones,j*3);
      v.fromBufferAttribute(n,i).applyNormalMatrix(normal).toArray(normales,j*3);
      if(t){uv[j*2]=t.getX(i);uv[j*2+1]=t.getY(i);}
      if(colores)original.color.toArray(colores,j*3);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(posiciones,3));
  geo.setAttribute('normal',new T.BufferAttribute(normales,3));
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));
  if(colores)geo.setAttribute('color',new T.BufferAttribute(colores,3));
  geo.computeBoundingSphere();
  return geo;
}
