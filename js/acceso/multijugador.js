import {crearChatSala} from '../interfaz/chat-sala.js';
import * as T from 'three';
import {crearPersonaje} from '../personaje.js';
import {solicitar} from './cuentas.js';
export function crearMultijugador({escena,recorrido,puertas,invalidar,elevadores,reloj}){
  const remotos=new Map(),grupo=new T.Group();grupo.name='Jugadores conectados';grupo.userData.sinColision=true;escena.add(grupo);
  let id=null,flujo=null,activo=false,modo='',avisar=()=>{},acumulado=0,enviando=false,estadoLocal=null,generacion=0,reconexion=null,reintentos=0;
  let chat=null;
  let ambiente=null,desfase=null,proximaSincronia=Infinity;
  function sincronizar(hora,inicio){
    if(Number.isFinite(hora))desfase=hora-(inicio+performance.now())/2;
    proximaSincronia=performance.now()+120000;
  }
  const destino=new T.Vector3();
  function limpiarRemotos(){for(const r of remotos.values()){r.avatar.dispose();r.etiqueta.material.map.dispose();r.etiqueta.material.dispose();r.etiqueta.removeFromParent();}remotos.clear();invalidar();}
  function remoto(j){
    const avatar=crearPersonaje({tipo:j.personaje,uniforme:j.uniforme});grupo.add(avatar.grupo);
    const c=document.createElement('canvas');c.width=512;c.height=96;const ctx=c.getContext('2d');ctx.fillStyle='#102536dd';ctx.fillRect(0,0,512,96);ctx.fillStyle='#b6f5f6';ctx.textAlign='center';ctx.font='600 36px Segoe UI';ctx.fillText(j.usuario,256,61,480);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;const etiqueta=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));etiqueta.scale.set(1.7,.32,1);etiqueta.position.y=2.28;avatar.grupo.add(etiqueta);
    avatar.grupo.position.set(j.x,j.y,j.z);avatar.grupo.rotation.y=j.giro;
    return {avatar,etiqueta,estado:j,saludo:j.saludo};
  }
  async function abrir(g){
    const inicioReloj=performance.now();
    const entrada=await solicitar('world/join',{modo});
    if(!activo||g!==generacion){solicitar('world/leave',{id:entrada.id}).catch(()=>{});return;}
    id=entrada.id;ambiente=entrada.ambiente;sincronizar(entrada.horaServidor,inicioReloj);
    elevadores?.conectar({id:entrada.id,hora:reloj,enviar:datos=>solicitar('world/elevador',{id:entrada.id,...datos})},entrada.elevadores);flujo=new EventSource('/api/world/events?id='+encodeURIComponent(id)+(chat?.cursor()?'&chatDesde='+encodeURIComponent(chat.cursor()):''));
    const conexion=flujo;
    // EventSource conserva Last-Event-ID; un corte breve mantiene al pasajero y su plaza.
    flujo.onopen=()=>{if(flujo===conexion){clearTimeout(reconexion);reconexion=null;}};
    if(chat){
      flujo.addEventListener('chat',e=>{if(activo&&g===generacion)chat?.recibir(JSON.parse(e.data));});
      flujo.addEventListener('chat-bloqueos',e=>{if(activo&&g===generacion)chat?.actualizarBloqueos(JSON.parse(e.data));});
    }
    avisar('Conectando con la sala…');
    flujo.addEventListener('mundo',e=>{
      if(!activo||g!==generacion)return;
      let mundo;try{mundo=JSON.parse(e.data);}catch{return;}
      if(mundo.elevadores)elevadores?.recibir(mundo.elevadores);
      reintentos=0;const presentes=new Set();let cambio=false;
      for(const j of mundo.jugadores){if(j.id===id)continue;presentes.add(j.id);let r=remotos.get(j.id);if(!r){r=remoto(j);remotos.set(j.id,r);}r.estado=j;r.avatar.grupo.visible=j.visible;if(j.saludo>r.saludo)r.avatar.saludar();r.saludo=j.saludo;}
      for(const [key,r] of remotos)if(!presentes.has(key)){r.avatar.dispose();r.etiqueta.material.map.dispose();r.etiqueta.material.dispose();remotos.delete(key);cambio=true;}
      // Una sala vacía no fuerza sombras y espejos de todo el campus a 10 Hz.
      if(puertas.aplicar(mundo.puertas)||cambio)invalidar();
      avisar(`${mundo.jugadores.length} ${mundo.jugadores.length===1?'jugador conectado':'jugadores conectados'}`);
    });
    function renovarParticipante(){
      if(!activo||g!==generacion)return;flujo?.close();flujo=null;const viejo=id;id=null;enviando=false;elevadores?.suspender();limpiarRemotos();
      if(viejo)solicitar('world/leave',{id:viejo}).catch(()=>{});
      avisar('Reconectando con la sala…');
      const reintentar=()=>{if(!activo||g!==generacion)return;abrir(g).catch(()=>{if(!activo||g!==generacion)return;if(++reintentos<5)reconexion=setTimeout(reintentar,Math.min(1500*reintentos,6000));else avisar('Sin conexión · vuelve a elegir Multijugador para reintentar');});};
      reconexion=setTimeout(reintentar,1500);
    }
    flujo.onerror=()=>{
      if(!activo||g!==generacion||flujo!==conexion)return;
      avisar('Reconectando con la sala…');
      if(conexion.readyState===EventSource.CLOSED){clearTimeout(reconexion);renovarParticipante();return;}
      if(!reconexion)reconexion=setTimeout(renovarParticipante,12000);
    };
  }
  puertas.escuchar(cambio=>{if(!activo||modo!=='multijugador'||!id)return;solicitar('world/door',{id,...cambio}).catch(()=>{if(activo)avisar('No se pudo sincronizar la puerta');});});
  function desconectar(){
    ambiente=null;desfase=null;proximaSincronia=Infinity;
    chat?.destruir();chat=null;
    elevadores?.desconectar();activo=false;generacion++;clearTimeout(reconexion);reconexion=null;flujo?.close();flujo=null;
    const viejo=id;id=null;enviando=false;if(viejo)solicitar('world/leave',{id:viejo}).catch(()=>{});
    limpiarRemotos();if(estadoLocal){puertas.aplicar(estadoLocal);estadoLocal=null;}
  }
  window.addEventListener('pagehide',()=>{if(id)fetch('/api/world/leave',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id}),keepalive:true}).catch(()=>{});});
  return {desconectar,get ambiente(){return ambiente;},utc(){return desfase===null?Date.now():desfase+performance.now();},
    async conectar(tipo,callback,opcionesChat){desconectar();activo=true;modo=tipo;avisar=callback;reintentos=0;estadoLocal=puertas.estado();
      if(modo==='multijugador'&&opcionesChat){
        const enviar=(ruta,datos)=>id?solicitar(ruta,{...datos,id}):Promise.reject(Error('Espera a que se restablezca la conexión.'));
        chat=crearChatSala({...opcionesChat,publicar:texto=>enviar('world/chat',{texto}),
          bloquear:(objetivo,bloqueado)=>enviar('world/chat/bloqueo',{objetivo,bloqueado})});
      }
      try{await abrir(generacion);}catch(e){desconectar();throw e;}},
    actualizar(dt){
      if(!activo)return false;
      if(id&&performance.now()>=proximaSincronia){
        const inicio=performance.now(),g=generacion;proximaSincronia=inicio+120000;
        solicitar('world/reloj',{id}).then(d=>{if(activo&&generacion===g)sincronizar(d.horaServidor,inicio);}).catch(()=>{});
      }
      for(const r of remotos.values()){
        const e=r.estado,p=r.avatar.grupo;destino.set(e.x,e.y,e.z);if(!elevadores?.anclar(e.id,p.position)){
          if(p.position.distanceTo(destino)>8)p.position.copy(destino);else p.position.lerp(destino,1-Math.exp(-14*dt));
        }
        p.rotation.y+=Math.atan2(Math.sin(e.giro-p.rotation.y),Math.cos(e.giro-p.rotation.y))*(1-Math.exp(-14*dt));r.avatar.animar(dt,e.velocidad,e.enAire);
      }
      acumulado+=dt;
      if(modo==='multijugador'&&id&&!enviando&&acumulado>=.1){
        acumulado=0;enviando=true;const g=generacion;
        solicitar('world/state',{id,estado:recorrido.estado()}).catch(e=>{if(activo&&g===generacion&&e.status!==429)avisar('Sincronización interrumpida…');}).finally(()=>{if(g===generacion)enviando=false;});
      }
      return remotos.size>0;
    }
  };
}
