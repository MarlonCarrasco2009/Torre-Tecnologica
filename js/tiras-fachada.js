import * as THREE from 'three';

export function instalarTirasFachada(campus){
  const material=new THREE.MeshStandardMaterial({
    color:'#403d32',emissive:'#ffd21a',emissiveIntensity:0,roughness:.7
  });
  const caja=malla=>new THREE.Box3().setFromObject(malla,true);
  for(const frontal of [true,false]){
    const cara=frontal?'frontal':'trasera';
    const nombres=frontal?['izquierdo','derecho']:['oeste','este'];
    for(const torre of ['A','B','C']){
      const paneles=torre==='B'
        ? campus.getObjectsByProperty('name','Paño saliente de la fachada '+cara+' · Torre B')
        : nombres.map(lado=>campus.getObjectByName('Paño saliente '+lado+' de la fachada '+cara+' de Torre '+torre));
      const bordes=paneles.map(panel=>({panel,cotas:caja(panel)})).sort((a,b)=>a.cotas.min.x-b.cotas.min.x);
      const central=torre==='B'
        ? campus.getObjectByName('Muros escalonados del '+(frontal?'frente':'fondo')+' · B12').children[1]
        : frontal?campus.getObjectByName('Pared frontal delgada - Torre '+torre)
          : paneles[0].parent.getObjectByName('Lateral superior del Tópico junto al jardín');
      const cima=caja(central).max.y;
      const base=caja(campus.getObjectByName('Paño saliente '+nombres[0]+' de la fachada '+cara+' de Torre A')).min.y+.12;
      const ancho=.20;
      for(const [i,{panel,cotas}] of bordes.entries()){
        const tira=new THREE.Mesh(new THREE.BoxGeometry(ancho,cima-base,.05),material);
        tira.name='Tira amarilla de la fachada '+cara+' · Torre '+torre;
        tira.userData.sinColision=true;
        tira.position.set(i===0?cotas.max.x-ancho/2:cotas.min.x+ancho/2,(base+cima)/2,
          frontal?cotas.max.z+.026:cotas.min.z-.026);
        panel.parent.attach(tira);
      }
    }
  }
  const blanco=new THREE.MeshStandardMaterial({
    color:'#858585',emissive:'#ffffff',emissiveIntensity:0,roughness:.65
  });
  const torreA=campus.getObjectByName('Torre A');
  const pisosC=campus.getObjectByName('Torre C · pisos superiores');
  for(const [torre,grupo] of [['A',torreA],['C',pisosC]]){
   for(let piso=2;piso<=11;piso++){
    const planta=grupo.getObjectByName('Piso '+piso+' - Torre '+torre);
    const friso=planta.children.find(pieza=>pieza.name.startsWith('Friso de placas del '));
    const limites=caja(friso);
    const tira=new THREE.Mesh(new THREE.BoxGeometry(.06,
      (limites.max.y-limites.min.y)*.78,limites.max.z-limites.min.z-.24),blanco);
    tira.name='Franja blanca de la vidriera · '+torre+piso;
    tira.userData.sinColision=true;
    limites.getCenter(tira.position);
    tira.position.x=torre==='A'?limites.max.x+.032:limites.min.x-.032;
    planta.attach(tira);
   }
  }
  return noche=>{
    material.emissiveIntensity=1.65*noche;
    blanco.emissiveIntensity=2*noche;
  };
}
