import * as T from 'three';
import {crearPersonaje} from './personaje.js';

export function instalarGuardia(campus,puertas,recorrido){
  const arco=campus.getObjectByName('Arco detector');
  const puerta=campus.getObjectByName('Puerta individual de reja');
  const portones=puerta.parent;
  const panelFijo=new T.Box3().setFromObject(portones.getObjectByName('Paño estrecho fijo entre portones'),true);
  const personaje=crearPersonaje({uniforme:'vigilante'});
  const guardia=personaje.grupo;
  guardia.name='Guardia del ingreso';
  // Junto al paño fijo, entre la reja y el detector, fuera del giro de las hojas.
  guardia.position.set((panelFijo.min.x+panelFijo.max.x)/2,puerta.getWorldPosition(new T.Vector3()).y,panelFijo.max.z+.68);
  arco.parent.attach(guardia);
  const hablar=document.getElementById('hablar-guardia');
  const dialogo=document.getElementById('dialogo-guardia');
  const pregunta=document.getElementById('pregunta-guardia');
  const aviso=document.getElementById('aviso-reja');
  const selector=document.getElementById('acceso-guardia');
  const accesos=new Map();
  const cierresPendientes=new Map();
  for(const hoja of [puerta,...portones.children]){
    const id=hoja.userData.grupoPuertas;
    if(!id||accesos.has(id))continue;
    accesos.set(id,hoja);
    const opcion=document.createElement('option');
    opcion.value=id;opcion.textContent=hoja.name.split(' · ')[0];selector.append(opcion);
  }
  let tiempoAviso,tiempoGesto=0,giroGesto=0;
  const giroReposo=guardia.rotation.y;
  const posicion=new T.Vector3(),origen=guardia.getWorldPosition(new T.Vector3());
  function cerca(){
    if(!recorrido.activo)return false;
    const {x,y,z}=recorrido.estado();
    return posicion.set(x,y,z).distanceToSquared(origen)<25;
  }
  function actualizar(dt=0,ahora=performance.now()){
    for(const [hoja,cerrarEn] of cierresPendientes){
      if(!hoja.userData.abierta){
        cierresPendientes.delete(hoja);
      }else if(cerrarEn===null){
        if(Math.abs(hoja.rotation.y-hoja.userData.anguloAbierto)<.0001)
          cierresPendientes.set(hoja,ahora+5000);
      }else if(ahora>=cerrarEn){
        puertas.alternar(hoja);
        cierresPendientes.delete(hoja);
      }
    }
    const animando=tiempoGesto>0;
    if(animando){
      tiempoGesto=Math.max(0,tiempoGesto-dt);
      const progreso=1-tiempoGesto/1.4;
      guardia.rotation.y=giroReposo+giroGesto*Math.sin(Math.PI*progreso);
      personaje.indicarAcceso(progreso);
    }
    const disponible=cerca();
    if(!disponible)dialogo.hidden=true;
    hablar.hidden=!disponible||!dialogo.hidden;
    if(!dialogo.hidden){
      const dentro=puerta.parent.worldToLocal(posicion.clone()).z>=puerta.position.z;
      const texto=dentro?'Hola, estudiante. ¿Deseas salir del campus?':'Hola, estudiante. ¿Deseas entrar al campus?';
      if(pregunta.textContent!==texto)pregunta.textContent=texto;
    }
    return animando;
  }
  function conversar(){
    if(!cerca())return;
    aviso.hidden=true;
    recorrido.soltarMovimiento();
    dialogo.hidden=false;actualizar();
  }
  hablar.addEventListener('click',conversar);
  document.getElementById('aceptar-guardia').addEventListener('click',()=>{
    const acceso=accesos.get(selector.value);
    if(!dialogo.hidden&&cerca()&&acceso&&!acceso.userData.abierta){
      const destino=guardia.parent.worldToLocal(acceso.getWorldPosition(new T.Vector3()));
      giroGesto=Math.atan2(destino.x-guardia.position.x,destino.z-guardia.position.z)-giroReposo;
      tiempoGesto=1.4;
      puertas.alternar(acceso);
      cierresPendientes.set(acceso,null);
    }
    dialogo.hidden=true;actualizar();
  });
  document.getElementById('cancelar-guardia').addEventListener('click',()=>{dialogo.hidden=true;actualizar();});
  return {actualizar,interactuar(objeto){
    for(let o=objeto;o;o=o.parent){
      if(o===guardia){conversar();return true;}
      if(o.parent===portones){
        if(accesos.has(o.userData.grupoPuertas))selector.value=o.userData.grupoPuertas;
        aviso.hidden=false;
        clearTimeout(tiempoAviso);
        tiempoAviso=setTimeout(()=>{aviso.hidden=true;},3200);
        return true;
      }
    }
    return false;
  }};
}
