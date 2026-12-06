import {Vector3} from 'three';
import {crearModeloElevadores,estadoInstantaneo,cotaElevador} from './compartido/elevadores-modelo.js';

const LLENO='Elevador lleno. Capacidad máxima: 3/3';
const OCUPADO='Elevador ocupado. Esperando disponibilidad...';

// El grupo del vestíbulo ya contiene las transformaciones de las torres y de la maqueta.
export function crearServicioElevadores(zona){
  const {grupo,cabinas,niveles,indicadores}=zona;
  const local=new Vector3(),destino=new Vector3(),antes=new Vector3();
  const imagenes=new Map(),poses=new Map();
  let modelo,relojLocal=0,red=null,cliente='local',vista,revision=0;
  let seleccion=null,posicion=null,avatarActual=null,piso=1,objetivo=1,visita=null,solicitud=null;
  let fase='libre',mensaje='',enviando=false,generacion=0,reintentarDesde=0;
  let reducida=false,notificar=()=>{},intentaSalir=false,cambioGrafico=false;
  const ahora=()=>red?red.hora():relojLocal;

  function aMundo(x,y,z,salida){
    return grupo.localToWorld(salida.set(x,y,z));
  }
  function snapshot(v){
    if(!v||!Array.isArray(v.cabinas)||(vista&&v.rev<=vista.rev))return false;
    vista=v;cambioGrafico=true;notificar();return true;
  }
  function localNuevo(){
    modelo=crearModeloElevadores(relojLocal);vista=modelo.vista();
  }
  function puerta(c,n,valor){
    const p=niveles.get(n)?.puertas[c.id-1];
    if(!p||p.abierto===valor)return false;
    p.abierto=valor;
    for(let i=0;i<2;i++){
      const h=p.hojas[i];h.position.x=(i?1:-1)*(.385+valor*.79);h.updateWorldMatrix(true,true);
    }
    return true;
  }
  function limpiarSeleccion(){
    seleccion=null;posicion=null;solicitud=null;visita=null;intentaSalir=false;
    enviando=false;fase='libre';objetivo=piso;mensaje='';
  }
  function restaurar(){
    generacion++;limpiarSeleccion();imagenes.clear();poses.clear();reintentarDesde=0;
    for(const c of cabinas){
      c.piso=1;c.grupo.position.y=cotaElevador(1);c.grupo.updateWorldMatrix(true,true);
      for(const n of niveles.keys())puerta(c,n,0);
    }
    cambioGrafico=true;revision++;
  }
  function estado(id){return vista?.cabinas.find(c=>c.id===id);}
  function cabinaDe(id){return vista?.cabinas.find(c=>c.pasajeros.includes(id));}
  function pisoPos(pos){
    for(const [n,nivel] of niveles){
      if(nivel.grupo.visible&&Math.abs(pos.y-cotaElevador(n))<=.4)return n;
    }
    return null;
  }
  function cercano(pos){
    if(red&&!vista)return null;
    grupo.worldToLocal(local.copy(pos));
    if(Math.abs(local.z)>zona.fondo/2-2.35||pisoPos(local)===null)return null;
    let mejor=null,radio=2.5;
    for(const c of cabinas){
      const d=Math.hypot(local.x-c.x,local.z-(c.z+c.frente*1.65));
      if(d<radio){radio=d;mejor=c;}
    }
    return mejor;
  }
  function anclar(id,vec){
    const e=cabinaDe(id);
    if(!e)return false;
    const c=cabinas[e.id-1],indice=e.pasajeros.indexOf(id);
    const offset=[0,-.72,.72][indice]??0;
    aMundo(c.x+offset,c.grupo.position.y,c.z-(indice ? .43 : 0)*c.frente,vec);
    return true;
  }
  function mostrarMensaje(texto){if(mensaje!==texto){mensaje=texto;notificar();}}
  function accion(nombre,n,exito){
    if(enviando||!seleccion)return false;
    const version=generacion;
    const datos={cabina:seleccion.id,accion:nombre,piso:n};
    if(nombre==='llamar')datos.direccion=solicitud?.direccion??(n===11?'baja':'sube');
    function termina(res){
      if(version!==generacion)return;
      enviando=false;snapshot(res.elevadores);
      mensaje=res.mensaje??'';exito?.();notificar();
    }
    function error(e){
      if(version!==generacion)return;
      enviando=false;reintentarDesde=ahora()+1100;
      if(nombre==='llamar'&&e.message!==LLENO&&e.message!==OCUPADO)limpiarSeleccion();
      mostrarMensaje(e.message);
    }
    enviando=nombre;
    if(red){
      red.enviar(datos).then(termina,error);
    }else{
      try{termina(modelo.actuar(cliente,datos,relojLocal));}
      catch(e){error(e);return false;}
    }
    return true;
  }
  function animarPaso(tipo,fin){
    const t=ahora();
    visita={tipo,desde:posicion.clone(),hasta:fin.clone(),inicio:t,
      duracion:reducida?0:Math.min(1350,Math.max(250,posicion.distanceTo(fin)*460))};
    fase=tipo;
  }
  function usar(pos,direccion){
    if(fase!=='libre')return false;
    const c=cercano(pos);if(!c)return false;
    seleccion=c;piso=pisoPos(local);objetivo=piso;posicion=pos;
    solicitud={piso,abordajeRev:null,direccion:piso===1?'sube':piso===11?'baja':direccion};
    fase='llamando';mensaje='';
    return accion('llamar',piso);
  }
  function viajar(n){
    if(!seleccion||!cabinaDe(cliente)||!['dentro','viajando'].includes(fase)||!Number.isInteger(n)||n<1||n>11||n===piso)return false;
    return accion('seleccionar',n,()=>{objetivo=n;if(fase==='dentro')fase='cerrando';});
  }
  function salir(){
    if(!seleccion||!cabinaDe(cliente)||fase!=='dentro')return false;
    const e=estado(seleccion.id);
    if(e.fase!=='abierta'){
      intentaSalir=true;return accion('seleccionar',piso);
    }
    const c=seleccion;
    return accion('salir',piso,()=>iniciarSalida(c));
  }
  function iniciarSalida(c){
    if(seleccion===c&&posicion&&fase!=='saliendo'){
      animarPaso('saliendo',aMundo(c.x,cotaElevador(piso),c.z+c.frente*1.95,destino));
    }
  }
  function moverPaso(t){
    const v=visita;
    const u=v.duracion?Math.max(0,Math.min(1,(t-v.inicio)/v.duracion)):1;
    posicion.lerpVectors(v.desde,v.hasta,u*u*(3-2*u));
    if(u>=1){
      visita=null;
      if(v.tipo==='saliendo'){generacion++;limpiarSeleccion();revision++;}
      else fase='dentro';
    }
    return true;
  }
  function sincronizarPersona(t){
    const asignada=(!seleccion&&avatarActual)?cabinaDe(cliente):null;
    if(asignada){
      seleccion=cabinas[asignada.id-1];posicion=avatarActual;piso=objetivo=asignada.piso;fase='dentro';
    }
    if(!seleccion||!posicion)return false;
    const c=seleccion,e=estado(c.id);if(!e)return false;
    const aBordo=e.pasajeros.includes(cliente);
    if(visita){
      if(visita.tipo==='entrando'&&e.fase==='moviendo')visita=null;
      else return moverPaso(t);
    }
    if(aBordo){
      if(solicitud){
        solicitud=null;
        anclar(cliente,destino);animarPaso('entrando',destino);return true;
      }
      antes.copy(posicion);anclar(cliente,posicion);
      piso=e.piso;
      if(e.fase==='moviendo')fase='viajando';
      else if(objetivo!==piso&&e.paradas.includes(objetivo))fase='cerrando';
      else if(e.fase==='abriendo')fase='abriendo';
      else fase='dentro';
      if(intentaSalir&&e.fase==='abierta'&&!enviando){intentaSalir=false;salir();}
      return !antes.equals(posicion);
    }
    if(enviando==='salir'){iniciarSalida(c);return true;}
    if(!solicitud){limpiarSeleccion();return true;}
    if(t<reintentarDesde||enviando||e.fase!=='abierta'||e.piso!==solicitud.piso)return false;
    if(solicitud.abordajeRev===e.rev)return false;
    solicitud.abordajeRev=e.rev;
    accion('abordar',solicitud.piso);
    return true;
  }
  function dibujar(e,t){
    const anterior=imagenes.get(e.id);
    if(anterior?.rev===e.rev&&!e.segmento&&!e.puerta){
      const cuenta=e.fase==='abierta'&&e.cierreEn!==null?Math.max(0,Math.ceil((e.cierreEn-t)/1000)):null;
      if(cuenta===anterior.cuenta)return false;
    }
    const c=cabinas[e.id-1],m=estadoInstantaneo(e,t);
    const previo=poses.get(e.id);
    let y=m.y;
    // Una actualización tardía al principio de un viaje se absorbe suavemente.
    if(red&&previo&&e.segmento&&e.fase==='moviendo'){
      if(previo.tramo!==e.segmento.inicio){
        previo.correccion=c.grupo.position.y-y;previo.correccionDesde=t;
      }
      const resto=Math.max(0,1-(t-previo.correccionDesde)/180);
      if(!reducida)y+=previo.correccion*resto*resto;
    }
    const p=previo??{correccion:0,correccionDesde:0};
    let cambio=false;
    if(p.puerta!==undefined&&p.puerta!==e.piso)cambio=puerta(c,p.puerta,0);
    cambio=puerta(c,e.piso,m.apertura)||cambio;
    p.puerta=e.piso;p.tramo=e.segmento?.inicio;poses.set(e.id,p);
    if(c.grupo.position.y!==y){
      c.grupo.position.y=y;c.grupo.updateWorldMatrix(true,true);cambio=true;
    }
    c.piso=e.piso;
    if(!anterior||anterior.rev!==e.rev||anterior.piso!==m.piso||anterior.cuenta!==m.cuenta){
      cambio=indicadores.actualizar(e,m)||cambio;imagenes.set(e.id,{rev:e.rev,piso:m.piso,cuenta:m.cuenta});
    }
    return cambio;
  }
  localNuevo();
  return {
    get piso(){return piso;},get fase(){return fase;},get revision(){return revision;},
    get seleccionado(){return seleccion?.id??null;},get destino(){return objetivo;},
    get recepcion(){return !!red;},
    get cotaActual(){return seleccion?.grupo.position.y??cotaElevador(piso);},
    get bloqueado(){return fase!=='libre';},
    get rotacionPersonaje(){return (seleccion?.frente??1)*(fase==='entrando'?-1:1)>0?0:Math.PI;},
    get mensaje(){return mensaje;},
    get cabina(){return seleccion?estado(seleccion.id):null;},
    get cuenta(){return seleccion?imagenes.get(seleccion.id)?.cuenta:null;},
    get espera(){return solicitud!==null;},
    get turno(){
      if(!seleccion||!solicitud)return 0;
      const esperando=estado(seleccion.id)?.cola.filter(s=>s.piso===solicitud.piso)??[];
      return esperando.findIndex(s=>s.id===cliente)+1;
    },
    datosCercanos(c){return estado(c.id);},
    cercano,usar,viajar,salir,anclar,
    vincularPosicion(vec){avatarActual=vec;},
    puntoInicio(){return aMundo(zona.ancho/2-1.9,cotaElevador(piso),0,new Vector3());},
    conectar(transporte,estadoInicial){
      restaurar();red=transporte;cliente=transporte.id;piso=1;objetivo=1;vista=null;
      snapshot(estadoInicial);
    },
    suspender(){
      if(!red)return;
      if(seleccion&&posicion)aMundo(seleccion.x,cotaElevador(piso),seleccion.z+seleccion.frente*1.95,posicion);
      generacion++;limpiarSeleccion();vista=null;revision++;notificar();
    },
    desconectar(){
      if(red&&seleccion&&posicion)aMundo(seleccion.x,cotaElevador(piso),seleccion.z+seleccion.frente*1.95,posicion);
      restaurar();red=null;cliente='local';piso=1;objetivo=1;localNuevo();
    },
    recibir:snapshot,
    dispose(){restaurar();indicadores.dispose();},
    reiniciar(n=1){
      // La vista exterior vuelve al vestíbulo. Solo el servidor mueve las cabinas compartidas.
      if(red){if(cabinaDe(cliente))return false;generacion++;limpiarSeleccion();}
      else{restaurar();localNuevo();}
      piso=objetivo=n;return true;
    },
    opciones({economico,reducirMovimiento,invalidar}){
      if(economico!==undefined){indicadores.economia(economico);imagenes.clear();}
      if(reducirMovimiento!==undefined){
        reducida=!!reducirMovimiento;
        if(reducida&&visita)visita.duracion=0;
      }
      if(invalidar)notificar=invalidar;
    },
    actualizar(dt){
      let cambio=cambioGrafico;cambioGrafico=false;
      if(!red){
        relojLocal+=Math.max(0,dt)*1000;
        const umbrales=new Set();
        const pos=posicion??avatarActual;
        if(pos){
          grupo.worldToLocal(local.copy(pos));const n=pisoPos(local);
          if(n)for(const c of cabinas){
            if(Math.abs(local.x-c.x)<1.03&&Math.abs(local.z-c.z-c.frente*1.12)<.46)umbrales.add(c.id);
          }
        }
        modelo.avanzar(relojLocal,umbrales);
        if(modelo.rev!==vista.rev)snapshot(modelo.vista());
      }
      const t=ahora();
      for(const e of vista?.cabinas??[])cambio=dibujar(e,t)||cambio;
      return sincronizarPersona(t)||cambio;
    },
    proteger(pos,anterior){
      if(cabinaDe(cliente))return;
      grupo.worldToLocal(local.copy(pos));
      const n=pisoPos(local);if(n===null)return;
      for(const c of cabinas){
        const boca=c.z+c.frente*1.12;
        if(Math.abs(local.x-c.x)>.87||(local.z-boca)*c.frente>=0||Math.abs(local.z-c.z)>2.6)continue;
        pos.copy(anterior);
        if(estado(c.id)?.pasajeros.length>=3)mostrarMensaje(LLENO);
        else mostrarMensaje('Pulsa F para abordar la cabina.');
        break;
      }
    },
    camara(){
      if(!seleccion||['libre','llamando'].includes(fase))return null;
      const c=seleccion,y=c.grupo.position.y;
      return {posicion:aMundo(c.x+.98,y+2.48,c.z+c.frente*.78,new Vector3()),
        objetivo:aMundo(c.x,y+1.2,c.z,new Vector3())};
    }
  };
}
