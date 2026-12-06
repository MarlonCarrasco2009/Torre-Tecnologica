import * as T from 'three';
import {tierraJardin} from './vegetacion.js';
import {palmeraJoven,plantarTapizVariegado} from './parterres-torre-c.js';
import {detallarDirectorioBC} from './detalles-pasadizo-bc.js';
import {CONFIG,COTA_PAVIMENTO_BC,bordeJardinesC} from './config.js';

const cubo=new T.BoxGeometry(1,1,1);
const caja=o=>new T.Box3().setFromObject(o,true);
function bloque(g,n,x,y,z,w,h,d,mat){
  const o=new T.Mesh(cubo,mat);o.name=n;o.position.set(x,y,z);o.scale.set(w,h,d);
  o.castShadow=o.receiveShadow=true;o.userData.sinColision=true;g.add(o);return o;
}
function canaleta(g,a,b,z,y){
  const metal=new T.MeshStandardMaterial({color:'#656963',roughness:.77,metalness:.35});
  const oscuro=new T.MeshStandardMaterial({color:'#252b29',roughness:.95});
  bloque(g,'Canaleta enrasada del pasadizo', (a+b)/2,y+.003,z,b-a,.008,.14,oscuro);
  for(const dz of [-.075,.075])bloque(g,'Perfil de canaleta',(a+b)/2,y+.009,z+dz,b-a,.014,.015,metal);
  const n=Math.floor((b-a)/.06),m=new T.InstancedMesh(cubo,metal,n),temp=new T.Object3D();
  m.name='Barras de rejilla de drenaje';m.userData.sinColision=true;
  for(let i=0;i<n;i++){temp.position.set(a+(i+.5)*(b-a)/n,y+.011,z);temp.scale.set(.018,.013,.14);temp.updateMatrix();m.setMatrixAt(i,temp.matrix);}
  m.receiveShadow=true;g.add(m);
}

function jardinCelosiaCafe(g,campus){
  const panel=campus.getObjectsByProperty('name','Panel de cemento del cerco').map(caja)
    .find(b=>b.min.x<-10&&b.max.x>-8&&b.min.z>24&&b.max.z<29);
  const pared=panel.min.x;
  const extremoC=caja(campus.getObjectByName('Muro junto a la mampara del patio')).max.x;
  const extremoB=-5.4;
  const contorno=[[extremoC,27.13],[extremoB,27.13],[extremoB,24.42],
    [-10.55,24.42],[-11.85,25.42],[-14.05,25.42],[-15.05,24.42],[extremoC,24.42]];
  const e=bordeJardinesC.espesor;
  const giroDerecho=e/(Math.hypot(1.3,1)+1.3),giroIzquierdo=e/(Math.SQRT2+1);
  const interior=[[extremoC+e,27.13-e],[extremoB-e,27.13-e],[extremoB-e,24.42+e],
    [-10.55+giroDerecho,24.42+e],[-11.85+giroDerecho,25.42+e],
    [-14.05-giroIzquierdo,25.42+e],[-15.05-giroIzquierdo,24.42+e],[extremoC+e,24.42+e]];
  const forma=p=>new T.Shape(p.map(([x,z])=>new T.Vector2(x,-z)));
  const f=forma(contorno);f.holes.push(new T.Path(interior.map(([x,z])=>new T.Vector2(x,-z)).reverse()));
  const geo=new T.ExtrudeGeometry(f,{depth:bordeJardinesC.alto,bevelEnabled:false});geo.rotateX(-Math.PI/2);
  const borde=new T.Mesh(geo,new T.MeshStandardMaterial({color:CONFIG.acabados.muroJardin,roughness:.9}));
  borde.name='Jardinera quebrada junto a la celosía de cafetería';borde.position.y=COTA_PAVIMENTO_BC;
  borde.castShadow=borde.receiveShadow=true;borde.userData.colisionJardin=true;g.add(borde);
  const tierra=new T.Mesh(new T.ShapeGeometry(forma(interior)),tierraJardin());tierra.rotation.x=-Math.PI/2;tierra.position.y=1.95;
  tierra.name='Tierra junto a celosía de cafetería';tierra.receiveShadow=true;tierra.userData.sinColision=true;g.add(tierra);
  const vegetacion=new T.Group();vegetacion.name='Palmeras y sansevierias junto a la cafetería';vegetacion.position.y=1.96;vegetacion.userData.sinColision=true;g.add(vegetacion);
  const dentro=(x,z)=>{let c=false;for(let i=0,j=interior.length-1;i<interior.length;j=i++){
    const [a,b]=interior[i],[d,e]=interior[j];if((b>z)!==(e>z)&&x<(d-a)*(z-b)/(e-b)+a)c=!c;
  }return c;};
  const puntos=[];
  for(let x=extremoC+.48;x<extremoB-.4;x+=.19)for(let z=24.85;z<26.70;z+=.19){
    if(dentro(x,z)&&Math.hypot(x+10.2,z-26.1)>.5)puntos.push([x,0,z,.85,.8,.85,(x*17+z*13)%6.28,'#bdc6ad']);
  }
  plantarTapizVariegado(vegetacion,puntos);palmeraJoven(vegetacion,-10.2,26.05);
  const verts=[],colors=[],oscuro=new T.Color('#36503a'),claro=new T.Color('#819365');
  for(let k=0;k<7;k++){
    const a=k*2.4,h=.68+(k%3)*.17,dx=Math.cos(a),dz=Math.sin(a),r=.09;
    verts.push(dx*r,0,dz*r,dx*r+.045,.46*h,dz*r,dx*.18,h,dz*.18,
      dx*r,0,dz*r,dx*.18,h,dz*.18,dx*r-.045,.46*h,dz*r);
    for(const c of [oscuro,claro,claro,oscuro,claro,oscuro])colors.push(...c.toArray());
  }
  const hojas=new T.BufferGeometry();hojas.setAttribute('position',new T.Float32BufferAttribute(verts,3));hojas.setAttribute('color',new T.Float32BufferAttribute(colors,3));hojas.computeVertexNormals();
  const plantas=new T.InstancedMesh(hojas,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86}),34),temp=new T.Object3D();
  plantas.name='Sansevierias verticales contra la celosía';plantas.userData.sinColision=true;
  for(let i=0;i<34;i++){temp.position.set(T.MathUtils.lerp(extremoC+e+.18,extremoB-e-.18,i/33),0,27.13-e-.18);temp.rotation.y=i*2.4;temp.updateMatrix();plantas.setMatrixAt(i,temp.matrix);}
  plantas.castShadow=plantas.receiveShadow=true;vegetacion.add(plantas);
  const directorio=new T.Group();directorio.name='Directorio junto a la mampara de cafetería · 00:08';directorio.position.set(pared+.2,tierra.position.y,25.99);g.add(directorio);
  const azul=new T.MeshStandardMaterial({color:'#185d9b',roughness:.58});
  bloque(directorio,'Peana',0,.04,0,.38,.08,.83,new T.MeshStandardMaterial({color:'#b9bcb6',metalness:.5,roughness:.36}));
  bloque(directorio,'Directorio azul',0,1.12,0,.135,2.15,.79,azul);detallarDirectorioBC(directorio);
  // Esta cara se reconoce en el video; no se inventa el texto pequeño ilegible.
  for(const o of [...directorio.children])if(o.name.startsWith('Flechas SS-HH'))o.removeFromParent();
  directorio.userData.referenciaVideo='00:08 · señal azul al lado de la mampara';
}

// Se aplica solo al patio B–C, con sus coordenadas finales. No se cambian
// pavimentos de A, aulas, rampa ni niveles de colisión del campus.
export function refinarAcabadosBC(campus){
  campus.updateMatrixWorld(true);
  const nombres=new Set(['Pavimento continuo · pasadizo único B-C',
    'Pavimento lateral oeste de Torre B','Andén de concreto de Comunicaciones',
    'Pavimento · Acceso a los tres servicios higiénicos']);
  const pizarra=campus.getObjectByName('Base continua del patio de Torre C').material;
  campus.traverse(o=>{if(o.isMesh&&nombres.has(o.name))o.material=pizarra;});
  const jardines=campus.getObjectByName('Jardines adosados al muro de Torre C');
  const g=new T.Group();g.name='Acabados del pasadizo B-C · video hasta 01:50';campus.attach(g);
  const paso=caja(jardines.getObjectByName('Pavimento continuo · pasadizo único B-C'));
  // Dos piezas a testa continúan el solado de la mampara hasta la celosía.
  for(const [x0,x1,z0,z1] of [[paso.min.x,-5.4,paso.max.z,27.155],[paso.max.x,-5.4,21.405,paso.max.z]]){
    bloque(g,'Pavimento de llegada frente a la celosía de cafetería',(x0+x1)/2,COTA_PAVIMENTO_BC-.01,(z0+z1)/2,x1-x0,.02,z1-z0,pizarra);
  }
  jardinCelosiaCafe(g,campus);
  // Alinear las piezas de la entrada con la cara acabada del patio, después de compactar C.
  for(const [nombre,separacion] of [['Arco amarillo frente a la cafetería',.002],['Felpudo de ingreso',.001],['Pizarra de menú',0]]){
    const pieza=campus.getObjectByName(nombre),posicion=pieza.getWorldPosition(new T.Vector3());
    posicion.y+=COTA_PAVIMENTO_BC+separacion-caja(pieza).min.y;
    pieza.position.copy(pieza.parent.worldToLocal(posicion));pieza.updateWorldMatrix(true,true);
  }
  for(const p of jardines.userData.pasos){
    if(p.id!=='cafeteria')canaleta(g,p.desdeX+.16,p.hastaX-.10,p.z,COTA_PAVIMENTO_BC+.002);
  }
  canaleta(g,-9.8,-5.63,24.32,COTA_PAVIMENTO_BC+.002);
  g.userData.referenciaVideo='00:06, 00:38 y 01:21 · juntas y drenajes entre canteros';
  campus.updateMatrixWorld(true);
}
