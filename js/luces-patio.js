import * as T from 'three';

// La marca también evita que el agrupador congele la intensidad en una copia estática.
export function difusorPatio(tipo,color,emissive){
  const material=new T.MeshStandardMaterial({color,emissive,roughness:.75,emissiveIntensity:0});
  material.userData.emisorPatio=tipo;
  return material;
}

export function recogerLucesPatio(campus){
  const materiales=new Set(),puntos=[];
  const matriz=new T.Matrix4();
  campus.updateWorldMatrix(true,true);
  campus.traverse(m=>{
    if(!m.isMesh)return;
    const material=(Array.isArray(m.material)?m.material:[m.material]).find(a=>a.userData.emisorPatio);
    if(!material)return;
    materiales.add(material);
    const tipo=material.userData.emisorPatio;
    for(let i=0;i<(m.isInstancedMesh?m.count:1);i++){
      if(m.isInstancedMesh){m.getMatrixAt(i,matriz);matriz.premultiply(m.matrixWorld);}
      else matriz.copy(m.matrixWorld);
      const pos=new T.Vector3().setFromMatrixPosition(matriz);
      const direccion=new T.Vector3(0,tipo==='proyector'?1:-1,0).transformDirection(matriz);
      // Despeja el cristal para que la luz nazca fuera de la carcasa.
      pos.addScaledVector(direccion,tipo==='proyector'?.08:.025);
      puntos.push({soporte:m.parent,pos,direccion,patio:tipo});
    }
  });
  return {puntos,actualizar(noche){
    for(const material of materiales)material.emissiveIntensity=2.4*noche;
  }};
}
