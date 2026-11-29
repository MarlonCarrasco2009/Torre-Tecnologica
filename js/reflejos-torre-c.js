import * as T from 'three';
import {ReflectorLocal} from '../vendor/ReflectorLocal.js';
import {ubicacionCampus} from './ajuste-estudio.js';
import {CONFIG} from './config.js';
import {TINTE_ESPEJO_A} from './acabado-gris-a-c.js';

// Un único render del entorno sirve a todos los paños coplanares de C.
// La geometría se cambia al cortar una planta para no dejar espejos flotantes.
export function crearReflejosTorreC(escena,campus,pisosC,espejoA){
  const formas=new Map(),geometrias=new Map();let xPlano;
  for(const [n,g] of pisosC.niveles){
    const datos=g.userData.exterior?.userData.cristales;if(!datos)continue;
    const paneles=[],paso=(datos.hasta-datos.desde)/datos.panos;
    for(let i=0;i<datos.panos;i++)for(const [y0,y1] of datos.franjas){
      const a=ubicacionCampus(campus,CONFIG.torres.C.x+datos.x,g.position.y+y0*g.scale.y,CONFIG.torres.C.z+datos.desde+i*paso+.025,true);
      const b=ubicacionCampus(campus,CONFIG.torres.C.x+datos.x,g.position.y+y1*g.scale.y,CONFIG.torres.C.z+datos.desde+(i+1)*paso-.025,true);
      xPlano=a.x-.002;
      paneles.push(new T.Shape([new T.Vector2(a.z,a.y),new T.Vector2(b.z,a.y),new T.Vector2(b.z,b.y),new T.Vector2(a.z,b.y)]));
    }
    formas.set(n,paneles);geometrias.set(String(n),new T.ShapeGeometry(paneles));
  }
  geometrias.set('todos',new T.ShapeGeometry([...formas.values()].flat()));
  const espejo=new ReflectorLocal(geometrias.get('todos'),{color:TINTE_ESPEJO_A,textureWidth:1024,textureHeight:1024,clipBias:.001});
  espejo.name='Cristales reflectantes de Torre C · acabado de A';espejo.position.x=xPlano;espejo.rotation.y=-Math.PI/2;
  espejo.userData.sinColision=true;escena.add(espejo);
  // Reflejos de primer rebote: A y C no se renderizan recursivamente entre sí.
  const capturaC=espejo.onBeforeRender,capturaA=espejoA.onBeforeRender;
  espejo.onBeforeRender=(...args)=>{const v=espejoA.visible;espejoA.visible=false;try{capturaC(...args);}finally{espejoA.visible=v;}};
  espejoA.onBeforeRender=(...args)=>{const v=espejo.visible;espejo.visible=false;try{capturaA(...args);}finally{espejo.visible=v;}};
  return {espejo,geometrias,actualizar(){
    const activos=[...pisosC.niveles].filter(([n,g])=>formas.has(n)&&g.visible);
    espejo.visible=pisosC.grupo.visible&&activos.length>0;
    if(!espejo.visible)return;
    const clave=activos.length===1?String(activos[0][0]):'todos';espejo.geometry=geometrias.get(clave);
  }};
}
