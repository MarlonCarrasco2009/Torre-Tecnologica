import * as T from 'three';
import {plantarPatioC} from './parterres-torre-c.js';
import {CONFIG,COTA_PAVIMENTO_BC,bordeJardinesC} from './config.js';

const cubo=new T.BoxGeometry(1,1,1);
const limites=o=>new T.Box3().setFromObject(o,true);

// El jardín se resuelve después de compactar el campus: los vanos construidos,
// y no los vacíos de pisos superiores, determinan cada cruce de planta baja.
export function alinearJardinesBC(campus,jardines){
  campus.updateMatrixWorld(true);
  const banos=limites(campus.getObjectByName('Pavimento · Acceso a los tres servicios higiénicos'));
  const mampara=campus.getObjectByName('Entrada de cafetería desde el patio interior');
  const hojas=new T.Box3();
  for(const nombre of ['Hoja izquierda','Hoja derecha'])hojas.union(limites(mampara.getObjectByName(nombre)));
  const {finAnden,accesoTecnico}=campus.getObjectByName('Jardín interior y encuentro B-C · referencia 1 diciembre').userData;
  const pared=banos.max.x,bordeB=-8.1,nivel=COTA_PAVIMENTO_BC;
  const {espesor,alto,tapa}=bordeJardinesC;
  const pasos=[
    {id:'servicios',...accesoTecnico},
    {id:'banos',desde:banos.min.z-.12,hasta:banos.max.z+.12},
    {id:'cafeteria',desde:hojas.min.z-.85,hasta:hojas.max.z+.85},
  ].map(p=>({...p,z:(p.desde+p.hasta)/2,desdeX:pared,hastaX:-6.75}));
  const g=new T.Group();g.name='Jardines adosados al muro de Torre C';campus.attach(g);
  g.userData={planta:1,pared,bordeB,pasos,sectores:[],referenciaVideo:'00:00–01:50 · jardines contra C y paseo continuo junto a B'};
  const canto=new T.MeshStandardMaterial({color:CONFIG.acabados.muroJardin,roughness:.9});
  function bloque(nombre,x,y,z,w,h,d,mat=canto){
    const m=new T.Mesh(cubo,mat);m.name=nombre;m.position.set(x,y,z);m.scale.set(w,h,d);
    m.castShadow=m.receiveShadow=true;g.add(m);return m;
  }
  const accesoCafe=pasos.find(p=>p.id==='cafeteria');
  const fin=accesoCafe.desde;
  bloque('Pavimento continuo · pasadizo único B-C',(pared-6.75)/2,nivel-.10,(finAnden+24.42)/2,
    -6.75-pared,.2,24.42-finAnden,new T.MeshStandardMaterial({color:'#858681',roughness:.8}));
  // En 01:33–01:37 el tramo entre el acceso técnico y el cantero del fondo es pavimento.
  let tramos=[[pasos.find(p=>p.id==='servicios').hasta,fin]];
  for(const p of pasos)tramos=tramos.flatMap(([a,b])=>b<=p.desde||a>=p.hasta?[[a,b]]:
    [[a,Math.min(b,p.desde)],[Math.max(a,p.hasta),b]].filter(([c,d])=>d-c>.8));
  for(const [inicio,hasta] of tramos){
    const juntoAMampara=hasta===fin;
    const desde=juntoAMampara?T.MathUtils.lerp(inicio,hasta,.28):finAnden+.20;
    const finJardin=juntoAMampara?hasta:hasta+4;
    const x=(pared+bordeB)/2,z=(desde+finJardin)/2,w=bordeB-pared,d=finJardin-desde;
    g.userData.sectores.push({desdeX:pared,hastaX:bordeB,desdeZ:desde,hastaZ:finJardin});
    const muros=[[pared+espesor/2,z,espesor,d],[bordeB-espesor/2,z,espesor,d],
      [x,desde+espesor/2,w-2*espesor,espesor],[x,finJardin-espesor/2,w-2*espesor,espesor]];
    for(const [xx,zz,ww,dd] of muros){
      bloque('Muro oscuro de jardinera',xx,nivel+(alto-tapa)/2,zz,ww,alto-tapa,dd);
      bloque('Coronación oscura de jardinera',xx,nivel+alto-tapa/2,zz,ww,tapa,dd);
    }
    const geo=new T.PlaneGeometry(w-2*espesor,d-2*espesor);geo.rotateX(-Math.PI/2);
    const suelo=new T.Mesh(geo);suelo.name='Césped · exclusivamente primer piso';suelo.position.set(x,nivel+.12,z);
    suelo.receiveShadow=true;suelo.userData.sinColision=true;g.add(suelo);
    plantarPatioC(suelo,x,z,w-2*espesor,d-2*espesor,1721+Math.round(z*19),{mundo:true,frenteCafe:juntoAMampara,juntoAMampara});
  }
  jardines.puntoInicio.set(-7,nivel,(pasos[0].z+pasos[1].z)/2);
  campus.updateMatrixWorld(true);return g;
}
