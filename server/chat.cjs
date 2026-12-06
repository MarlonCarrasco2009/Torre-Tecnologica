const {randomUUID}=require('node:crypto');

function crearChat({base,normalizarMensaje,registrarEnvio,ahora=Date.now}){
  const mensajes=[],activos=new Map(),limites=new Map(),cursores=new WeakMap();
  const epoca=randomUUID();
  let secuencia=0;
  function publicar(p,tipo,texto){
    const mensaje={id:++secuencia,hora:ahora(),tipo,autor:p.uid,usuario:p.usuario,texto};
    mensajes.push(mensaje);if(mensajes.length>40)mensajes.shift();
    for(const jugador of activos.values())for(const flujo of jugador.streams)enviar(jugador,flujo,false);
    return mensaje;
  }
  function enviar(p,res,historial,reanudado=false){
    const cursor=cursores.get(res);
    if(cursor===undefined||(!historial&&cursor===secuencia))return;
    const nuevos=mensajes.filter(m=>m.id>cursor&&!p.chatBloqueados.has(m.autor));
    cursores.set(res,secuencia);
    if(!historial&&!nuevos.length)return;
    if(res.destroyed||res.writableEnded||res.writableLength>=131072){res.destroy();return;}
    const delta={epoca,hasta:secuencia,historial,mensajes:nuevos};
    if(historial){
      delta.bloqueados=base.bloqueadosChat(p.uid);
      if(reanudado)delta.reanudado=true;
    }
    res.write('event: chat\nid: '+epoca+':'+secuencia+'\ndata: '+JSON.stringify(delta)+'\n\n');
  }
  function conectar(p,res,cursor){
    if(p.modo!=='multijugador')return;
    const [origen,desde]=String(cursor||'').split(':');
    const n=Number(desde),valido=origen===epoca&&Number.isSafeInteger(n)&&n>=0&&n<=secuencia;
    cursores.set(res,valido?n:0);enviar(p,res,true,valido);
  }
  function entrar(p,uid){
    if(p.modo!=='multijugador')return;
    const primera=![...activos.values()].some(o=>o.uid===uid);
    p.uid=uid;p.chatBloqueados=new Set(base.bloqueadosChat(uid).map(b=>b.id));activos.set(p.id,p);
    if(primera)publicar(p,'sistema',p.usuario+' entró en la partida.');
  }
  function salir(p){
    if(!activos.delete(p.id))return;
    if(![...activos.values()].some(o=>o.uid===p.uid))publicar(p,'sistema',p.usuario+' salió de la partida.');
  }
  function escribir(p,raw){
    let texto;
    try{texto=normalizarMensaje(raw);}catch(e){throw Object.assign(e,{status:400});}
    let control=limites.get(p.uid);
    if(!control){control={recientes:[],silencio:0};limites.set(p.uid,control);}
    const error=registrarEnvio(control,texto,ahora());
    if(error)throw Object.assign(new Error(error),{status:429});
    return publicar(p,'jugador',texto).id;
  }
  function bloquear(p,objetivo,valor){
    if(typeof valor!=='boolean'||typeof objetivo!=='string'||!/^[a-f0-9]{32}$/.test(objetivo)||objetivo===p.uid||!base.porId(objetivo))
      throw Object.assign(new Error('Jugador no válido.'),{status:400});
    base.bloquearChat(p.uid,objetivo,valor);
    const lista=base.bloqueadosChat(p.uid);
    for(const j of activos.values())if(j.uid===p.uid){
      j.chatBloqueados=new Set(lista.map(b=>b.id));
      for(const res of j.streams)if(!res.destroyed&&!res.writableEnded&&res.writableLength<131072)
        res.write('event: chat-bloqueos\ndata: '+JSON.stringify(lista)+'\n\n');
    }
    return lista;
  }
  function limpiar(){
    const t=ahora();
    for(const [uid,c] of limites)if(t>=c.silencio&&(!c.recientes.length||t-c.recientes.at(-1).hora>=10000))limites.delete(uid);
  }
  return {conectar,entrar,salir,escribir,bloquear,limpiar};
}
module.exports={crearChat};
