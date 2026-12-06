import * as T from 'three';

export function detallarAccesoSotanos(campus,g){
  campus.updateMatrixWorld(true);
  const detalle=new T.Group();detalle.name='Detalles del patio y acceso · video 3 diciembre';g.add(detalle);
  // Sansevierias verticales del borde junto a la celosía, referencia 00:06.
  const vertices=[],colores=[];
  for(let k=0;k<8;k++){
    const a=k*2.4,h=.48+(k%3)*.14,r=.08,dx=Math.cos(a),dz=Math.sin(a);
    vertices.push(dx*r-.022,0,dz*r,dx*.15,h,dz*.15,dx*r+.022,0,dz*r);
    for(const c of ['#697d40','#a2ad5c','#405c39'])colores.push(...new T.Color(c).toArray());
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new T.Float32BufferAttribute(colores,3));geo.computeVertexNormals();
  const plantas=new T.InstancedMesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.88}),150),obj=new T.Object3D();
  plantas.name='Sansevierias contra el cerco del patio';plantas.userData.sinColision=true;
  for(let i=0;i<150;i++){
    const fila=Math.floor(i/75),j=i%75;obj.position.set(79.55+fila*.28,1.08,-5+j*.30);obj.rotation.y=i*2.4;obj.scale.setScalar(.9+(i%5)*.06);obj.updateMatrix();plantas.setMatrixAt(i,obj.matrix);
  }
  plantas.castShadow=plantas.receiveShadow=true;detalle.add(plantas);
  // Pintar en coordenadas finales para que la compactación del campus no ovalice las señales.
  const marcas=campus.getObjectsByProperty('name','Círculo de seguridad · S');
  function pintar(modelo,centro,diametro,giro){
    const marca=new T.Mesh(new T.PlaneGeometry(diametro,diametro),modelo.material);
    marca.name=modelo.name;marca.position.copy(centro);marca.rotation.set(-Math.PI/2,0,giro);
    marca.userData.sinColision=true;modelo.parent.attach(marca);
  }
  const modelo=marcas[0];
  if(modelo){
    pintar(modelo,new T.Vector3(14,1.84,21.55),3.8,0); // Paso A–B junto al jardín frontal.
    pintar(modelo,new T.Vector3(-12.2,1.855,20),4.4,0); // Paso B–C frente a la cafetería.
  }
  for(const antigua of marcas){
    const centro=antigua.getWorldPosition(new T.Vector3());
    const diametro=antigua.geometry.parameters.width;
    pintar(antigua,centro,diametro,antigua.rotation.z);
    antigua.removeFromParent();
  }
  const metal=new T.MeshStandardMaterial({color:'#858b89',metalness:.55,roughness:.45}),cubo=new T.BoxGeometry(1,1,1);
  const canal=new T.Mesh(cubo,new T.MeshStandardMaterial({color:'#383d3c'}));canal.name='Canaleta frente al acceso de sótanos';canal.position.set(75.2,.143,18.85);canal.scale.set(8.6,.009,.13);canal.userData.sinColision=true;detalle.add(canal);
  const reja=new T.InstancedMesh(cubo,metal,143);reja.name='Rejilla enrasada junto a la escalera';reja.userData.sinColision=true;
  for(let i=0;i<143;i++){obj.position.set(70.93+i*.06,.151,18.85);obj.rotation.set(0,0,0);obj.scale.set(.018,.012,.125);obj.updateMatrix();reja.setMatrixAt(i,obj.matrix);}detalle.add(reja);
  const cartel=new T.Group();cartel.name='Cartel de carreras junto a la escalera';cartel.position.set(70.1,2.8,27.185);cartel.rotation.y=Math.PI;detalle.add(cartel);
  const fondo=new T.Mesh(new T.PlaneGeometry(8.2,5.3),new T.MeshStandardMaterial({color:'#99cace',roughness:.85}));cartel.add(fondo);
  const foto=new T.TextureLoader().load(new URL('../assets/referencias-sotanos/retrato-cartel.jpg',import.meta.url).href);foto.colorSpace=T.SRGBColorSpace;
  const retrato=new T.Mesh(new T.PlaneGeometry(3.4,4.36),new T.MeshStandardMaterial({map:foto,roughness:.85}));retrato.position.set(-2.35,-.45,.012);cartel.add(retrato);
  const c=document.createElement('canvas');c.width=768;c.height=768;const ctx=c.getContext('2d');
  ctx.fillStyle='#9ccdcf';ctx.fillRect(0,0,768,768);ctx.fillStyle='#254950';ctx.textAlign='left';ctx.font='26px Arial';
  ctx.fillText('ESCUELA DE EDUCACIÓN',34,60);ctx.fillText('SUPERIOR TECNOLÓGICA',34,92);
  ctx.font='bold 66px Arial';for(const [texto,y] of [['Carreras',290],['profesionales',368],['de Alta Ingeniería',446]])ctx.fillText(texto,32,y,710);
  ctx.font='bold 29px Arial';ctx.fillText('BACHILLER EN INGENIERÍA',34,590,700);
  ctx.font='24px Arial';ctx.fillText('EQUIVALENTE AL UNIVERSITARIO',34,632,700);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const letras=new T.Mesh(new T.PlaneGeometry(4.7,5.3),new T.MeshStandardMaterial({map,roughness:.85}));letras.position.set(1.74,0,.013);cartel.add(letras);
  cartel.userData.sinColision=true;
}
