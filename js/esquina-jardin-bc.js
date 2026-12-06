import * as T from 'three';
import {CONFIG,COTA_PAVIMENTO_BC,bordeJardinesC} from './config.js';
import {tierraJardin} from './vegetacion.js';

const cubo=new T.BoxGeometry(1,1,1);
const limites=o=>new T.Box3().setFromObject(o,true);
function caja(g,n,x,y,z,w,h,d,material){
  const m=new T.Mesh(cubo,material);m.name=n;m.position.set(x,y,z);m.scale.set(w,h,d);
  m.castShadow=m.receiveShadow=true;g.add(m);return m;
}
function hojasRedondeadas(){
  const vertices=[],colores=[];
  const verde=new T.Color('#d8dfc7'),borde=new T.Color('#a7b696');
  // Cada hoja se pliega sobre la nervadura; la misma mata se instancia en todo el cantero.
  for(let k=0;k<7;k++){
    const ang=k*2.39996,largo=.20+(k%3)*.025,ancho=.11,base=.09+(k%2)*.10;
    const punto=(r,l,y)=>[Math.cos(ang)*r-Math.sin(ang)*l,y,Math.sin(ang)*r+Math.cos(ang)*l];
    const centro=punto(largo*.54,0,base+.09);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,b=(i+1)*Math.PI/3;
      vertices.push(...centro,...punto(largo*(.55+.55*Math.cos(a)),ancho*Math.sin(a),base+.035),
        ...punto(largo*(.55+.55*Math.cos(b)),ancho*Math.sin(b),base+.035));
      colores.push(...verde.toArray(),...borde.toArray(),...borde.toArray());
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colores,3));geo.computeVertexNormals();return geo;
}

function ajustarFrenteComunicaciones(grupo,cara,inicio,fin,suelo,techo,base=suelo){
  const paleta=['#525055','#d4d0c4','#787579','#aaa6a3','#59575a'];
  const piezas=[],columnas=[.51,.42,.65,.48,.69];
  for(let z=inicio,i=0;z<fin-.02;i++){
    const ancho=Math.min(columnas[i%columnas.length],fin-z);
    const junta=suelo+[.82,1.53,2.69,1.06][i%4];
    for(const [desde,tope,color] of [[suelo,junta,paleta[(i+2)%5]],[junta,techo,paleta[i%5]]]){
      const inferior=Math.max(base,desde);
      if(tope>inferior+.012)piezas.push({z:z+ancho/2,ancho:ancho-.012,base:inferior,tope,color});
    }
    z+=ancho;
  }
  const paneles=new T.InstancedMesh(cubo,new T.MeshStandardMaterial({roughness:.87}),piezas.length);
  paneles.name='Paneles verticales junto a Comunicaciones';paneles.userData.sinColision=true;
  const tmp=new T.Object3D();
  piezas.forEach(({z,ancho,base,tope,color},i)=>{
    tmp.position.set(cara+.015,(base+tope)/2,z);tmp.scale.set(.028,tope-base-.012,ancho);tmp.updateMatrix();
    paneles.setMatrixAt(i,tmp.matrix);paneles.setColorAt(i,new T.Color(color));
  });
  paneles.receiveShadow=true;grupo.add(paneles);
}

// Se compone sobre las coordenadas finales: la puerta, el jardín y el único
// cerramiento del fondo comparten sus encuentros tras el ajuste de las torres.
export function componerEsquinaJardinBC(campus,pisosC){
  campus.updateMatrixWorld(true);
  const referencia=campus.getObjectByName('Referencia del frente de Comunicaciones');
  const frente=campus.getObjectByName('Cochera y fachada · video 25 noviembre');
  const panel=frente.getObjectsByProperty('name','Celosía blanca con ranuras alternadas')
    .sort((a,b)=>limites(b).max.x-limites(a).max.x)[0];
  const cierre=limites(panel),antes=limites(referencia);
  const original=campus.getObjectByName('Piso 1 - Torre A').getObjectByName('Acceso azul lateral del Tópico');
  const pared=original.clone();
  pared.name='Acceso azul de Comunicaciones';
  const espejo=new T.Matrix4().makeScale(-1,1,1);
  const reflejada=limites(original).applyMatrix4(espejo);
  const suelo=COTA_PAVIMENTO_BC;
  espejo.setPosition((antes.min.x+antes.max.x-reflejada.min.x-reflejada.max.x)/2,
    suelo-reflejada.min.y,cierre.max.z-reflejada.min.z);
  const padre=referencia.parent;
  pared.matrix.copy(padre.matrixWorld).invert().multiply(espejo).multiply(original.matrixWorld);
  pared.matrixAutoUpdate=false;padre.add(pared);referencia.removeFromParent();
  pared.updateWorldMatrix(true,true);
  const muro=limites(pared),material=pared.children.find(o=>o.isMesh).material;
  const desplazamiento=muro.min.z-antes.min.z;
  // El antiguo retorno de la ampliación quedaría delante de la puerta movida.
  // La nueva esquina sustituye ese tramo, manteniendo los tabiques interiores.
  const servicios=campus.getObjectByName('Ampliación de ambientes de servicio');
  servicios.getObjectByName('Retorno al muro del patio')?.removeFromParent();
  const sustituir=['Muro lateral de servicios','Paño gris hasta el cerco','Junta horizontal de fachada','Encuentro del muro gris con el piso'];
  for(const o of [...servicios.children]){
    if(o.isMesh&&sustituir.includes(o.name)&&limites(o).min.x>muro.min.x-.2)o.removeFromParent();
  }
  // El antiguo testero era más ancho que la fachada ajustada. Termina ahora
  // dentro del paño gris, sin sobresalir como un pilar delante de la celosía.
  const finTestero=(muro.min.x+muro.max.x)/2;
  for(const nombre of ['Testero cerrado','Zócalo interior del testero']){
    for(const o of servicios.getObjectsByProperty('name',nombre)){
      const bb=limites(o);
      if(bb.max.x<=finTestero)continue;
      const p=o.getWorldPosition(new T.Vector3());
      p.x+=(finTestero-bb.max.x)/2;
      o.scale.x*=(finTestero-bb.min.x)/(bb.max.x-bb.min.x);
      o.position.copy(o.parent.worldToLocal(p));o.updateWorldMatrix(true,true);
    }
  }
  const cubierta=campus.getObjectByName('Cubierta de los ambientes ampliados');
  for(const pieza of [...cubierta.children]){
    const bb=limites(pieza);
    if(pieza.name==='Albardilla lateral'&&bb.max.x>muro.min.x){pieza.removeFromParent();continue;}
    if(!pieza.isMesh||bb.max.x<=finTestero)continue;
    if(bb.min.x>=finTestero){pieza.removeFromParent();continue;}
    const p=pieza.getWorldPosition(new T.Vector3());p.x+=(finTestero-bb.max.x)/2;
    pieza.scale.x*=(finTestero-bb.min.x)/(bb.max.x-bb.min.x);
    pieza.position.copy(pieza.parent.worldToLocal(p));pieza.updateWorldMatrix(true,true);
  }
  // Acabado gris beige del lado del patio, conservando las ranuras reales
  // y el acabado exterior del cerramiento visto desde la calle.
  const caraInterior=panel.material.clone();caraInterior.color.set('#aaa69b');
  panel.material=[panel.material,caraInterior];
  const geoPanel=panel.geometry.clone(),normales=geoPanel.attributes.normal;
  const cantidad=geoPanel.index?.count??normales.count;
  let inicio=0,indiceMaterial=-1;geoPanel.clearGroups();
  for(let i=0;i<cantidad;i+=3){
    const indice=geoPanel.index?geoPanel.index.getX(i):i;
    const material=normales.getZ(indice)>.5?1:0;
    if(material===indiceMaterial)continue;
    if(i>inicio)geoPanel.addGroup(inicio,i-inicio,indiceMaterial);
    inicio=i;indiceMaterial=material;
  }
  geoPanel.addGroup(inicio,cantidad-inicio,indiceMaterial);panel.geometry=geoPanel;
  const hoja=pared.children.find(o=>o.userData.puertaInteractiva);
  hoja.name='Puerta azul de Comunicaciones';hoja.userData.accesoC1='comunicaciones';
  const vano=limites(hoja),entrada=espacioDeEntrada(vano);
  for(const estante of servicios.getObjectsByProperty('name','Estantería de provisiones')){
    if(!limites(estante).intersectsBox(entrada))continue;
    const p=estante.getWorldPosition(new T.Vector3());p.x-=1.8;
    estante.position.copy(estante.parent.worldToLocal(p));estante.updateWorldMatrix(true,true);
  }
  const g=new T.Group();g.name='Jardín interior y encuentro B-C · referencia 1 diciembre';
  campus.attach(g); // Geometría en unidades finales, sin comprimir hojas ni paso.
  g.userData.esquina={planoFondo:cierre.max.z,extremoPuerta:muro.min.z,desplazamiento};
  const nivelAnden=CONFIG.baseY+.099;
  const accesoTecnico=limites(campus.getObjectByName('Pavimento · Pasadizo técnico · Torre C'));
  const anchoPaso=accesoTecnico.max.z-accesoTecnico.min.z;
  const finSectorPosterior=limites(campus.getObjectByName('Muro compartido entre Admisión y el sector posterior')).max.z;
  const limitePosterior=finSectorPosterior+3.85;
  const limitePasadizo=accesoTecnico.min.z-.72;
  const centroPaso=(limitePosterior+limitePasadizo)/2;
  const inicioPaso=centroPaso-anchoPaso/2,finPaso=centroPaso+anchoPaso/2;
  g.userData.accesoTecnico={desde:inicioPaso,hasta:finPaso};
  ajustarFrenteComunicaciones(g,muro.max.x,muro.max.z+.85,inicioPaso,nivelAnden,muro.max.y);
  const gris=new T.MeshStandardMaterial({color:'#82807b',roughness:.95});
  const canto=new T.MeshStandardMaterial({color:CONFIG.acabados.muroJardin,roughness:.9});
  // Prolonga el paño gris hasta el tramo que quedó en el patio, con vano real.
  const xMuro=(muro.min.x+muro.max.x)/2,espesor=.22;
  const blanco=new T.MeshStandardMaterial({color:'#e2dfd5',roughness:.86});
  caja(g,'Remate gris junto a Comunicaciones',xMuro,(muro.min.y+muro.max.y)/2,
    (muro.max.z+finSectorPosterior)/2,espesor,muro.max.y-muro.min.y,finSectorPosterior-muro.max.z,material);
  caja(g,'Continuación del paño gris de servicio',xMuro,(muro.min.y+muro.max.y)/2,
    (finSectorPosterior+inicioPaso)/2,espesor,muro.max.y-muro.min.y,inicioPaso-finSectorPosterior,blanco);
  const baseDintel=muro.min.y+3.04;
  const finFrente=Math.min(...padre.getObjectsByProperty('name','Zócalo granate del patio')
    .map(limites).filter(b=>b.min.z>=finPaso&&Math.abs(b.max.x-xMuro)<.3).map(b=>b.min.z));
  const coronacion=CONFIG.baseY+.01+CONFIG.altoPiso;
  caja(g,'Jamba del acceso técnico',xMuro,(muro.min.y+coronacion)/2,
    (finPaso+finFrente)/2,espesor,coronacion-muro.min.y,finFrente-finPaso,blanco);
  caja(g,'Dintel del acceso técnico al andén',xMuro,(baseDintel+coronacion)/2,
    centroPaso,espesor,coronacion-baseDintel,anchoPaso,blanco);
  const caraExterior=xMuro+espesor/2;
  ajustarFrenteComunicaciones(g,caraExterior,inicioPaso,finPaso,nivelAnden,coronacion,baseDintel);
  ajustarFrenteComunicaciones(g,caraExterior,finPaso,finFrente,nivelAnden,coronacion);

  const paseoB=limites(campus.getObjectByName('Pavimento lateral oeste de Torre B'));
  // El eje largo sigue el recorrido desde la celosía hasta el cruce técnico.
  const a=muro.max.x+2.24,b=paseoB.min.x-1.55;
  const finAnden=accesoTecnico.min.z-1.15;
  const fondo=cierre.max.z+.15,delante=finAnden-2.15;
  const ancho=b-a,profundidad=delante-fondo;
  const izquierda=accesoTecnico.max.x,derecha=paseoB.min.x;
  caja(g,'Andén de concreto de Comunicaciones',(izquierda+derecha)/2,COTA_PAVIMENTO_BC-.08,
    (cierre.max.z+finAnden)/2,derecha-izquierda,.16,finAnden-cierre.max.z,gris);
  const sustrato=tierraJardin().clone();
  sustrato.color.setRGB(5.8,5.4,4.8);
  const centroX=(a+b)/2,centroZ=(fondo+delante)/2,nivelPatio=COTA_PAVIMENTO_BC;
  const margen=bordeJardinesC.espesor;
  caja(g,'Tierra del jardín interior B-C',centroX,nivelAnden+.15,centroZ,ancho-2*margen,.16,profundidad-2*margen,sustrato);
  for(const [nombre,espesor,y,alto,acabado] of [
    ['Borde bajo del jardín interior',margen,nivelPatio+(bordeJardinesC.alto-bordeJardinesC.tapa)/2,bordeJardinesC.alto-bordeJardinesC.tapa,canto],
    ['Coronación gris del jardín interior',margen,nivelPatio+bordeJardinesC.alto-bordeJardinesC.tapa/2,bordeJardinesC.tapa,canto]
  ]){
    for(const z of [fondo+espesor/2,delante-espesor/2])caja(g,nombre,centroX,y,z,ancho,alto,espesor,acabado);
    for(const x of [a+espesor/2,b-espesor/2])caja(g,nombre,x,y,centroZ,espesor,alto,profundidad-2*espesor,acabado);
  }
  const puntos=[];let semilla=1126;
  const rand=()=>((semilla=Math.imul(semilla,1664525)+1013904223>>>0)/4294967296);
  const zonaRiego=fondo+1.55;
  for(let x=a+margen+.16;x<b-margen-.16;x+=.32)for(let z=fondo+margen+.16;z<delante-margen-.16;z+=.32){
    const tierraVista=x<a+3.3+.2*Math.sin(z*3)&&z>zonaRiego&&z<zonaRiego+3.05;
    if(tierraVista&&rand()<.65)continue;
    const escala=tierraVista ? .28+rand()*.28 : .86+rand()*.45;
    puntos.push([x+(rand()-.5)*.1,z+(rand()-.5)*.1,escala,rand()*Math.PI*2]);
  }
  const goma=new T.MeshStandardMaterial({color:'#39352f',roughness:1});
  for(let z=zonaRiego+.15;z<zonaRiego+3;z+=.47)
    caja(g,'Riego por goteo entre los plantines',a+1.85,nivelAnden+.242,z,3.25,.023,.024,goma).userData.sinColision=true;
  const plantas=new T.InstancedMesh(hojasRedondeadas(),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.83}),puntos.length);
  plantas.name='Cobertura de hojas ovaladas del jardín interior';plantas.userData.sinColision=true;
  const temp=new T.Object3D(),tono=new T.Color();
  puntos.forEach(([x,z,s,r],i)=>{temp.position.set(x,nivelAnden+.24,z);temp.rotation.y=r;temp.scale.setScalar(s);temp.updateMatrix();plantas.setMatrixAt(i,temp.matrix);
    const variegada=z<fondo+1.25&&Math.sin(x*1.9)>.08;
    tono.set((variegada?['#93a27e','#c6c7a2','#a4ab8b','#bcc3a0']:['#416142','#577050','#365636','#687d58'])[i%4]);plantas.setColorAt(i,tono);});
  plantas.castShadow=plantas.receiveShadow=true;g.add(plantas);
  g.userData.finAnden=finAnden;
  g.userData.jardin={desdeX:a,hastaX:b,desdeZ:fondo,hastaZ:delante,pasoLibre:a-muro.max.x};
  const centroPuerta=vano.getCenter(new T.Vector3());
  g.userData.vista={ojo:[centroPuerta.x+4.3,nivelAnden+1.74,centroPuerta.z+3.65],mira:[centroPuerta.x,nivelAnden+1.15,centroPuerta.z+.38]};
  g.userData.vistaJardin={ojo:[centroX+1.4,nivelPatio+5.8,delante+5.1],mira:[centroX,nivelPatio+.25,centroZ]};
  campus.updateMatrixWorld(true);
}

function espacioDeEntrada(vano){
  return new T.Box3(new T.Vector3(vano.min.x-1.4,vano.min.y,vano.min.z-.25),
    new T.Vector3(vano.max.x+.25,vano.max.y,vano.max.z+.25));
}
