import {crearModeloElevadores,entornoCabina} from '../js/compartido/elevadores-modelo.js';

const fallo=(status,message)=>Object.assign(new Error(message),{status});
export function crearControlElevadores(participantes,reloj=Date.now){
  const modelo=crearModeloElevadores(reloj()),revisiones=new WeakMap();
  let cache;
  function vista(){
    if(cache?.rev!==modelo.rev)cache=modelo.vista();
    return cache;
  }
  function avanzar(){
    const ahora=reloj(),umbrales=new Set(),interiores=new Map(),esperando=new Map();
    const anterior=vista(),asignados=new Set(anterior.cabinas.flatMap(c=>c.pasajeros));
    for(const c of anterior.cabinas){
      if(!['abriendo','abierta','cerrando'].includes(c.fase))continue;
      const ids=[],cercanos=new Set();
      for(const p of participantes.values()){
        if(p.modo!=='multijugador'||!p.estado||!p.estado.visible||asignados.has(p.id))continue;
        const entorno=entornoCabina(c.id,c.piso,p.estado);
        if(entorno.umbral)umbrales.add(c.id);
        if(entorno.dentro)ids.push(p.id);
        if(entorno.cerca)cercanos.add(p.id);
      }
      if(ids.length)interiores.set(c.id,ids);
      if(cercanos.size)esperando.set(c.id,cercanos);
    }
    for(const id of asignados){
      const p=participantes.get(id);
      if(!p?.estado)continue;
      const c=anterior.cabinas.find(c=>c.pasajeros.includes(id));
      if((c.fase==='abierta'||c.fase==='cerrando')&&entornoCabina(c.id,c.piso,p.estado).umbral)umbrales.add(c.id);
    }
    modelo.avanzar(ahora,umbrales,interiores,esperando);
  }
  function actuar(p,datos){
    if(!Number.isInteger(datos.cabina)||datos.cabina<1||datos.cabina>6||
       !Number.isInteger(datos.piso)||datos.piso<1||datos.piso>11||
       !['llamar','abordar','seleccionar','salir'].includes(datos.accion)||
       (datos.direccion!==undefined&&(datos.accion!=='llamar'||!['sube','baja'].includes(datos.direccion))))
      throw fallo(400,'Acción, cabina, dirección o piso no válido.');
    const ahoraReloj=Date.now();
    const intentos=(p.accionesElevador??[]).filter(t=>ahoraReloj-t<1000);
    if(intentos.length>=8)throw fallo(429,'Demasiadas acciones de elevador. Espera un segundo.');
    intentos.push(ahoraReloj);p.accionesElevador=intentos;
    if(datos.accion==='llamar'||datos.accion==='abordar'){
      const e=entornoCabina(datos.cabina,datos.piso,p.estado);
      if(!p.estado?.visible||(!e.cerca&&!e.dentro&&!e.umbral))throw fallo(403,'Acércate a la puerta de este elevador en el piso indicado.');
    }
    avanzar();
    return modelo.actuar(p.id,datos,reloj());
  }
  return {vista,avanzar,actuar,quitar:id=>modelo.quitar(id,reloj()),
    delta(stream){
      const estado=vista();
      if(revisiones.get(stream)===estado.rev)return {};
      revisiones.set(stream,estado.rev);
      return {elevadores:estado};
    }};
}
