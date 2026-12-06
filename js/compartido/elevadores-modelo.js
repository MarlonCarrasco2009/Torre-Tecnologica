import {CONFIG,entrepisoA} from '../config.js';

export const CAPACIDAD=3, PISOS=11;
export const LLENO='Elevador lleno. Capacidad máxima: 3/3';
export const OCUPADO='Elevador ocupado. Esperando disponibilidad...';
export const AVISO_UMBRAL='Despeja el umbral. La puerta permanecerá abierta hasta que sea seguro cerrar.';
const TIEMPO_ABIERTA=5000, TIEMPO_PUERTA=650, MAX_REAPERTURAS=3;
const validoPiso=p=>Number.isInteger(p)&&p>=1&&p<=PISOS;
const error=(status,mensaje)=>Object.assign(new Error(mensaje),{status});
const limitar=t=>Math.max(0,Math.min(1,t));
const suave=t=>t*t*(3-2*t);

export function cotaElevador(p){
  return CONFIG.baseY+.085+(p===1?0:CONFIG.alturaSegundoPisoB+(p-2)*entrepisoA);
}

// Ejes del hueco registrados después de la compactación de B. La prueba del
// campus comprueba estos datos contra los seis portales y los once niveles.
const ejesX=[1.3984375,4.8515625,-3.52734375,-.17578125,3.17578125,6.52734375];
export function sitioCabina(id,piso){
  const frente=id<=2?1:-1,z=frente===1?4.961347368421057:10.036;
  return {x:ejesX[id-1],y:cotaElevador(piso),z,frente,umbralZ:z+frente*1.12*CONFIG.escalaLongitudinalCampus};
}
export function entornoCabina(id,piso,pos){
  if(!pos||!validoPiso(piso))return {cerca:false,dentro:false,umbral:false};
  const s=sitioCabina(id,piso),x=Math.abs(pos.x-s.x),z=(pos.z-s.z)*s.frente/CONFIG.escalaLongitudinalCampus;
  const nivel=Math.abs(pos.y-s.y)<.85;
  return {cerca:nivel&&Math.hypot(x,z-1.65)<=2.6,
    dentro:nivel&&x<1.25&&z>=-2.45&&z<.90,
    umbral:nivel&&x<1.03&&Math.abs(z-1.12)<.46};
}

function interpolar(s,ahora){
  const t=limitar((ahora-s.inicio)/s.duracion);
  return s.desde+(s.hasta-s.desde)*suave(t);
}
export function estadoInstantaneo(c,ahora){
  const y=c.segmento?interpolar(c.segmento,ahora):cotaElevador(c.piso);
  const apertura=c.puerta?interpolar(c.puerta,ahora):(c.fase==='abierta'?1:0);
  let piso=c.piso;
  if(c.segmento){
    for(let p=1;p<=PISOS;p++)if(Math.abs(cotaElevador(p)-y)<Math.abs(cotaElevador(piso)-y))piso=p;
  }
  return {piso,y,apertura,cuenta:c.fase==='abierta'&&c.cierreEn!==null?Math.max(0,Math.ceil((c.cierreEn-ahora)/1000)):null,
    direccion:c.fase==='moviendo'?c.direccion:'detenido'};
}

export function crearModeloElevadores(inicio=0){
  let rev=0,ultimaHora=inicio;
  const cabinas=Array.from({length:6},(_,i)=>({
    id:i+1,piso:1,fase:'detenido',rev:0,direccion:'detenido',sentido:0,
    segmento:null,puerta:null,cierreEn:null,pasajeros:[],destinos:[],cola:[],
    salidas:new Set(),reaperturas:0,aviso:'',objetivo:null
  }));
  function cambio(c){c.rev++;rev++;}
  function publico(c){
    const paradas=[...new Set([...c.destinos,...c.cola].map(s=>s.piso))];
    return {id:c.id,piso:c.piso,fase:c.fase,rev:c.rev,direccion:c.direccion,
      estado:c.pasajeros.length===CAPACIDAD?'lleno':c.fase!=='detenido'||c.pasajeros.length||paradas.length?'ocupado':'disponible',
      pasajeros:[...c.pasajeros],cola:c.cola.map(({id,piso,direccion})=>({id,piso,direccion})),
      paradas,segmento:c.segmento&&{...c.segmento},puerta:c.puerta&&{...c.puerta},cierreEn:c.cierreEn,aviso:c.aviso};
  }
  function vista(){return {rev,cabinas:cabinas.map(publico)};}
  function abrir(c,t,desde=0){
    c.fase='abriendo';c.segmento=null;c.cierreEn=null;c.direccion='detenido';
    c.puerta={desde,hasta:1,inicio:t,duracion:Math.max(1,TIEMPO_PUERTA*(1-desde))};cambio(c);
  }
  function cerrar(c,t){
    c.fase='cerrando';c.cierreEn=null;c.puerta={desde:1,hasta:0,inicio:t,duracion:TIEMPO_PUERTA};cambio(c);
  }
  function candidatas(c){
    const solicitudes=c.pasajeros.length<CAPACIDAD?[...c.destinos,...c.cola]:c.destinos;
    return solicitudes.filter(s=>!s.atendida);
  }
  function despachar(c,t){
    const lista=candidatas(c);
    if(!lista.length){
      if(c.fase!=='detenido'){c.fase='detenido';c.direccion='detenido';c.sentido=0;cambio(c);}
      return;
    }
    // LOOK: servicio por cercanía en el sentido actual; FIFO elige el
    // primer destino cuando la cabina estaba libre.
    let siguiente=lista[0].piso;
    if(c.sentido){
      const delante=lista.map(s=>s.piso).filter(p=>(p-c.piso)*c.sentido>=0);
      if(delante.length)siguiente=c.sentido>0?Math.min(...delante):Math.max(...delante);
      else siguiente=c.sentido>0?Math.max(...lista.map(s=>s.piso)):Math.min(...lista.map(s=>s.piso));
    }
    c.objetivo=siguiente;c.reaperturas=0;c.aviso='';
    if(siguiente===c.piso){abrir(c,t);return;}
    c.sentido=Math.sign(siguiente-c.piso);c.direccion=c.sentido>0?'sube':'baja';c.fase='moviendo';
    const desde=cotaElevador(c.piso),hasta=cotaElevador(siguiente),ocupada=c.pasajeros.length>0;
    c.segmento={desde,hasta,inicio:t,duracion:Math.max(ocupada?1800:1000,Math.abs(hasta-desde)*1000/(ocupada?6:7))};
    c.puerta=null;cambio(c);
  }
  function ofrecer(c){
    if(c.pasajeros.length===CAPACIDAD)return;
    for(const s of c.cola)if(s.piso===c.piso){s.atendida=true;}
  }
  function registrar(c,id,piso,direccion,espera=false){
    const previa=c.cola.find(s=>s.id===id&&s.piso===piso&&s.direccion===direccion);
    if(previa){if(espera&&!previa.abordaje){previa.espera=true;previa.abordaje=true;cambio(c);}return previa;}
    const s={id,piso,direccion,atendida:false,espera,abordaje:espera};c.cola.push(s);cambio(c);return s;
  }
  function admitir(c,id){
    c.salidas.delete(id);c.pasajeros.push(id);c.cola=c.cola.filter(s=>s.id!==id);
    if(c.pasajeros.length===CAPACIDAD)for(const s of c.cola)s.espera=true;
    cambio(c);
    for(const otra of cabinas)if(otra!==c&&otra.cola.some(s=>s.id===id)){otra.cola=otra.cola.filter(s=>s.id!==id);cambio(otra);}
  }
  function avanzar(ahora,umbrales=new Set(),interiores=new Map(),esperandoEnPortal=new Map()){
    if(!Number.isFinite(ahora))return;
    ahora=Math.max(ahora,ultimaHora);ultimaHora=ahora;
    for(const c of cabinas){
      for(let paso=0;paso<128;paso++){
        if(c.fase==='detenido'||c.fase==='cerrada'){despachar(c,ahora);break;}
        if(c.fase==='moviendo'){
          const t=c.segmento.inicio+c.segmento.duracion;if(ahora<t)break;
          c.piso=c.objetivo;c.objetivo=null;abrir(c,t);continue;
        }
        if(c.fase==='abriendo'){
          const t=c.puerta.inicio+c.puerta.duracion;if(ahora<t)break;
          c.fase='abierta';c.puerta=null;c.cierreEn=t+TIEMPO_ABIERTA;
          c.destinos=c.destinos.filter(s=>s.piso!==c.piso);ofrecer(c);cambio(c);continue;
        }
        if(c.fase==='abierta'){
          // Solo se cuenta físicamente al cruzar hacia el interior. Un pasajero
          // sigue sujeto a la cabina mientras su posición por red se actualiza.
          const presentes=interiores.get(c.id)??[];
          const enPortal=esperandoEnPortal.get(c.id);
          if(enPortal){
            // Una petición de abordaje rechazada por aforo conserva el turno.
            // Al quedar espacio, solo se admite a quien aún espera en este piso.
            for(const s of [...c.cola]){
              if(c.pasajeros.length>=CAPACIDAD)break;
              if(s.piso===c.piso&&s.abordaje&&enPortal.has(s.id))admitir(c,s.id);
            }
          }
          for(const id of c.salidas)if(!presentes.includes(id))c.salidas.delete(id);
          for(const id of presentes){
            if(c.pasajeros.length===CAPACIDAD)break;
            if(!c.salidas.has(id)&&!cabinas.some(v=>v.pasajeros.includes(id))){
              const cola=c.cola.filter(s=>s.piso===c.piso);
              if(!cola.some(s=>s.id===id)&&cola.length)continue;
              const prioridades=[...new Set(cola.map(s=>s.id))].slice(0,CAPACIDAD-c.pasajeros.length);
              if(prioridades.length&&!prioridades.includes(id))continue;
              admitir(c,id);
            }
          }
          if(c.cierreEn===null){
            if(umbrales.has(c.id))break;
            c.aviso='';c.reaperturas=0;c.cierreEn=ahora+TIEMPO_ABIERTA;cambio(c);break;
          }
          if(ahora<c.cierreEn)break;
          if(umbrales.has(c.id)&&c.reaperturas>=MAX_REAPERTURAS){
            c.aviso=AVISO_UMBRAL;c.cierreEn=null;cambio(c);break;
          }
          cerrar(c,c.cierreEn);continue;
        }
        if(c.fase==='cerrando'){
          if(umbrales.has(c.id)){
            const apertura=interpolar(c.puerta,ahora);c.reaperturas++;abrir(c,ahora,apertura);break;
          }
          const t=c.puerta.inicio+c.puerta.duracion;if(ahora<t)break;
          c.puerta=null;c.fase='cerrada';c.objetivo=null;
          c.cola=c.cola.filter(s=>!s.atendida||(s.espera&&c.pasajeros.length===CAPACIDAD));
          for(const s of c.cola)if(s.espera)s.atendida=false;
          cambio(c);despachar(c,t);continue;
        }
        break;
      }
    }
  }
  function actuar(id,datos,ahora){
    if(typeof id!=='string'||!id||!datos||!Number.isInteger(datos.cabina)||datos.cabina<1||datos.cabina>6||!validoPiso(datos.piso))throw error(400,'Cabina o piso no válido.');
    const c=cabinas[datos.cabina-1],piso=datos.piso;
    const dentro=cabinas.find(v=>v.pasajeros.includes(id));
    let mensaje='';
    switch(datos.accion){
      case 'llamar':{
        const dir=datos.direccion??(piso===PISOS?'baja':'sube');
        if(!['sube','baja'].includes(dir)||(dir==='sube'&&piso===PISOS)||(dir==='baja'&&piso===1))throw error(400,'Dirección no válida.');
        if(dentro)throw error(409,'Ya estás dentro de una cabina.');
        const ocupado=c.fase!=='detenido'&&(c.fase!=='abierta'||c.piso!==piso)||c.pasajeros.length===CAPACIDAD;
        const s=registrar(c,id,piso,dir);
        if(c.fase==='abierta'&&c.piso===piso&&c.pasajeros.length<CAPACIDAD)s.atendida=true;
        if(ocupado)mensaje=OCUPADO;
        if(c.fase==='detenido'||c.fase==='cerrada')despachar(c,ahora);
        break;
      }
      case 'abordar':{
        if(dentro===c)break;
        if(dentro)throw error(409,'Ya estás dentro de otra cabina.');
        if(c.pasajeros.length===CAPACIDAD){
          const s=c.cola.find(s=>s.id===id&&s.piso===piso);registrar(c,id,piso,s?.direccion??(piso===PISOS?'baja':'sube'),true);
          throw error(409,LLENO);
        }
        if(c.piso!==piso||c.fase!=='abierta')throw error(409,'Espera a que las puertas estén abiertas.');
        const fila=[...new Set(c.cola.filter(s=>s.piso===piso).map(s=>s.id))];
        if(fila.length>=CAPACIDAD-c.pasajeros.length&&!fila.slice(0,CAPACIDAD-c.pasajeros.length).includes(id))throw error(409,OCUPADO);
        admitir(c,id);break;
      }
      case 'seleccionar':{
        if(dentro!==c)throw error(403,'Primero aborda el elevador.');
        if(c.piso===piso&&!c.segmento){
          if(c.fase==='detenido'||c.fase==='cerrada')abrir(c,ahora);
          break;
        }
        if(!c.destinos.some(s=>s.id===id&&s.piso===piso)){c.destinos.push({id,piso});cambio(c);}
        if(c.fase==='detenido'||c.fase==='cerrada')despachar(c,ahora);
        break;
      }
      case 'salir':{
        if(dentro!==c)throw error(403,'No estás en esta cabina.');
        if(c.piso!==piso||c.fase!=='abierta')throw error(409,'Espera a que las puertas estén abiertas.');
        c.salidas.add(id);c.pasajeros=c.pasajeros.filter(p=>p!==id);c.destinos=c.destinos.filter(s=>s.id!==id);ofrecer(c);cambio(c);break;
      }
      default:throw error(400,'Acción de elevador no válida.');
    }
    return {ok:true,mensaje,elevadores:vista()};
  }
  function quitar(id,ahora){
    for(const c of cabinas){
      c.salidas.delete(id);
      if(!c.pasajeros.includes(id)&&!c.cola.some(s=>s.id===id)&&!c.destinos.some(s=>s.id===id))continue;
      c.pasajeros=c.pasajeros.filter(p=>p!==id);c.cola=c.cola.filter(s=>s.id!==id);c.destinos=c.destinos.filter(s=>s.id!==id);
      if(c.fase==='abierta')ofrecer(c);cambio(c);
      if(c.fase==='detenido')despachar(c,ahora);
    }
  }
  return {vista,actuar,avanzar,quitar,get rev(){return rev;}};
}
