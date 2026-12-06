import * as T from 'three';

// Recorte de triángulos contra un prisma vertical, conservando UV, normales,
// colores y grupos de materiales. La escalera necesita un hueco físico en
// cada capa del terreno, no solamente un plano que oculte el pavimento.
export function abrirHuecoVertical(malla,h){
  if(!malla.isMesh)return;
  const volumen=malla.isInstancedMesh?malla:malla.geometry;
  if(!volumen.boundingBox)volumen.computeBoundingBox();
  const bb=volumen.boundingBox.clone().applyMatrix4(malla.matrixWorld);
  if(bb.max.x<=h.x0||bb.min.x>=h.x1||bb.max.z<=h.z0||bb.min.z>=h.z1)return;
  if(malla.isInstancedMesh){
    const matrix=new T.Matrix4(),world=new T.Matrix4();
    malla.geometry.computeBoundingBox();
    const b=new T.Box3(),c=new T.Color();
    let n=0;
    for(let i=0;i<malla.count;i++){
      malla.getMatrixAt(i,matrix);world.multiplyMatrices(malla.matrixWorld,matrix);
      b.copy(malla.geometry.boundingBox).applyMatrix4(world);
      if(b.max.x>h.x0&&b.min.x<h.x1&&b.max.z>h.z0&&b.min.z<h.z1)continue;
      if(n!==i){
        malla.setMatrixAt(n,matrix);
        if(malla.instanceColor){malla.getColorAt(i,c);malla.setColorAt(n,c);}
      }
      n++;
    }
    if(n===malla.count)return;
    malla.count=n;malla.instanceMatrix.needsUpdate=true;
    if(malla.instanceColor)malla.instanceColor.needsUpdate=true;
    malla.computeBoundingBox();malla.computeBoundingSphere();return;
  }
  const source=malla.geometry.index?malla.geometry.toNonIndexed():malla.geometry;
  const attrs=Object.entries(source.attributes),out=Object.fromEntries(attrs.map(([k])=>[k,[]])),groups=[];
  const point=new T.Vector3();
  const planes=[[0,h.x0,1],[0,h.x1,-1],[2,h.z0,1],[2,h.z1,-1]];
  const blend=(a,b,t)=>({w:a.w.map((v,i)=>T.MathUtils.lerp(v,b.w[i],t)),v:Object.fromEntries(attrs.map(([k])=>[k,a.v[k].map((v,i)=>T.MathUtils.lerp(v,b.v[k][i],t))]))});
  function split(poly,[axis,value,sign]){
    const inside=[],outside=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],da=(a.w[axis]-value)*sign,db=(b.w[axis]-value)*sign;
      (da>=0?inside:outside).push(a);
      if((da>=0)!==(db>=0)){const v=blend(a,b,da/(da-db));inside.push(v);outside.push(v);}
    }
    return [inside,outside];
  }
  for(let i=0;i<source.attributes.position.count;i+=3){
    let poly=Array.from({length:3},(_,j)=>{
      point.fromBufferAttribute(source.attributes.position,i+j).applyMatrix4(malla.matrixWorld);
      return {w:point.toArray(),v:Object.fromEntries(attrs.map(([k,a])=>[k,Array.from({length:a.itemSize},(_,c)=>a.array[(i+j)*a.itemSize+c])]))};
    });
    const material=source.groups.find(g=>i>=g.start&&i<g.start+g.count)?.materialIndex??0;
    for(const plane of planes){
      if(poly.length<3)break;
      const [rest,exterior]=split(poly,plane);poly=rest;
      for(let j=1;j<exterior.length-1;j++){
        const start=out.position.length/3;
        for(const v of [exterior[0],exterior[j],exterior[j+1]])for(const [k] of attrs)out[k].push(...v.v[k]);
        const last=groups.at(-1);if(last?.materialIndex===material)last.count+=3;else groups.push({start,count:3,materialIndex:material});
      }
    }
  }
  const geo=new T.BufferGeometry();for(const [k,a] of attrs)geo.setAttribute(k,new T.Float32BufferAttribute(out[k],a.itemSize));
  for(const g of groups)geo.addGroup(g.start,g.count,g.materialIndex);
  if(source!==malla.geometry)source.dispose();
  geo.computeBoundingBox();geo.computeBoundingSphere();malla.geometry=geo;
  // Las geometrías originales pueden ser compartidas; no se destruyen aquí.
  malla.userData.huecoSotanos=true;
}
