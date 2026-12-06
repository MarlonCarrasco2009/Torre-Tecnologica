import {normalizarMensaje} from '../compartido/chat.js';

const reloj=new Intl.DateTimeFormat('es',{hour:'2-digit',minute:'2-digit'});
function nodo(tag,clase,texto){
  const el=document.createElement(tag);
  if(clase)el.className=clase;
  if(texto!==undefined)el.textContent=texto;
  return el;
}
function boton(texto,titulo){
  const b=nodo('button','',texto);b.type='button';if(titulo)b.title=titulo;return b;
}

export function filaMensaje(m,usuarioId){
  const li=nodo('li','chat-mensaje');li.dataset.autor=m.autor;
  const tiempo=nodo('time','',reloj.format(new Date(m.hora)));tiempo.dateTime=new Date(m.hora).toISOString();
  const meta=nodo('div','chat-meta');meta.append(nodo('b','',m.tipo==='sistema'?'Sala':m.usuario),tiempo);
  if(m.tipo==='jugador'&&m.autor!==usuarioId){
    const b=boton('Silenciar','Silenciar a '+m.usuario);b.dataset.silenciar=m.autor;
    b.setAttribute('aria-label','Silenciar a '+m.usuario);meta.append(b);
  }
  li.append(meta,nodo('p','',m.texto));return li;
}

export function crearChatSala({visor,usuarioId,publicar,bloquear,soltarMovimiento}){
  const eventos=new AbortController(),escuchar=(el,tipo,fn,extra={})=>
    el.addEventListener(tipo,fn,{...extra,signal:eventos.signal});
  const raiz=nodo('aside','chat-sala');raiz.setAttribute('aria-label','Chat de la partida');
  const lanzar=boton('Chat','Abrir el chat (T)'),tabla=boton('Tableta','Abrir el chat en la tableta');
  const acciones=nodo('div','chat-accesos');acciones.append(lanzar,tabla);
  const panel=nodo('section','chat-panel'),dialogo=nodo('dialog','chat-tableta');
  dialogo.setAttribute('aria-label','Tableta · Comunicación de la sala');
  const cabecera=nodo('header','chat-titulo'),titulo=nodo('strong','','Chat de la partida');
  const minimizar=boton('Minimizar'),cerrar=boton('Cerrar');cabecera.append(titulo,minimizar,cerrar);
  const lista=nodo('ol','chat-lista');lista.setAttribute('role','log');lista.setAttribute('aria-label','Mensajes');
  const gestion=nodo('details','chat-bloqueos'),etiqueta=nodo('summary','','Jugadores silenciados'),bloqueos=nodo('div');gestion.append(etiqueta,bloqueos);
  const form=nodo('form','chat-form'),entrada=nodo('textarea'),enviar=nodo('button','','Enviar');
  entrada.rows=2;entrada.placeholder='Escribe un mensaje';entrada.setAttribute('aria-label','Mensaje a la sala. Enter envía y Mayús más Enter inserta una línea.');
  enviar.type='submit';form.append(entrada,enviar);
  const nota=nodo('div','chat-nota');nota.setAttribute('role','status');
  const aviso=nodo('div','chat-aviso');aviso.setAttribute('role','status');aviso.hidden=true;
  panel.append(cabecera,lista,gestion,form,nota);raiz.append(acciones,panel,aviso,dialogo);visor.append(raiz);
  let estado='minimizado',epoca='',ultimoId=0,pendientes=0,temporizador,ocupado=false;
  const mensajes=[],silenciados=new Map();
  function modo(nuevo){
    if(dialogo.open){dialogo.close();raiz.insertBefore(panel,aviso);}
    estado=nuevo;
    panel.hidden=nuevo==='cerrado'||nuevo==='minimizado';
    if(nuevo==='tableta'){dialogo.append(panel);dialogo.showModal();}
    acciones.hidden=!panel.hidden;
    titulo.textContent=nuevo==='tableta'?'Tableta · Chat de la partida':'Chat de la partida';
    if(!panel.hidden){pendientes=0;lista.scrollTop=lista.scrollHeight;entrada.focus();}
    else if(raiz.contains(document.activeElement)||document.activeElement===document.body){lanzar.focus({preventScroll:true});}
    actualizarBarra();
  }
  function actualizarBarra(){
    lanzar.textContent=estado==='cerrado'?'Abrir chat':'Chat'+(pendientes?' · '+pendientes+' sin leer':'');
    lanzar.setAttribute('aria-expanded',String(!panel.hidden));
  }
  function notificar(texto){
    aviso.textContent=texto;aviso.hidden=false;clearTimeout(temporizador);
    temporizador=setTimeout(()=>{aviso.hidden=true;aviso.textContent='';},4000);
  }
  function actualizarBloqueos(listaBloqueos){
    silenciados.clear();
    for(const b of listaBloqueos)silenciados.set(b.id,b.usuario);
    for(let i=mensajes.length-1;i>=0;i--)if(silenciados.has(mensajes[i].autor))mensajes.splice(i,1);
    for(const el of [...lista.children])if(silenciados.has(el.dataset.autor))el.remove();
    bloqueos.replaceChildren();gestion.hidden=!silenciados.size;
    for(const [uid,nombre] of silenciados){
      const activar=boton('Escuchar a '+nombre);activar.dataset.escuchar=uid;bloqueos.append(activar);
    }
  }
  function recibir(delta){
    if(epoca!==delta.epoca){
      epoca=delta.epoca;ultimoId=0;pendientes=0;mensajes.length=0;lista.replaceChildren();
    }
    if(delta.bloqueados)actualizarBloqueos(delta.bloqueados);
    const alFinal=lista.scrollHeight-lista.scrollTop-lista.clientHeight<18;
    const nuevos=delta.mensajes.filter(m=>m.id>ultimoId&&!silenciados.has(m.autor));
    for(const m of nuevos){
      mensajes.push(m);lista.append(filaMensaje(m,usuarioId));
      if(mensajes.length>40){mensajes.shift();lista.firstElementChild.remove();}
      if(!delta.historial||delta.reanudado){
        if(m.tipo==='sistema')notificar(m.texto);
        if(panel.hidden&&m.autor!==usuarioId)pendientes++;
      }
    }
    ultimoId=Math.max(ultimoId,delta.hasta);
    if(alFinal&&!panel.hidden)lista.scrollTop=lista.scrollHeight;
    actualizarBarra();
  }
  async function enviarMensaje(e){
    e?.preventDefault();if(ocupado)return;
    let texto;try{texto=normalizarMensaje(entrada.value);}catch(error){nota.textContent=error.message;return;}
    const original=entrada.value;ocupado=true;enviar.disabled=true;nota.textContent='';
    try{await publicar(texto);if(entrada.value===original)entrada.value='';}
    catch(error){nota.textContent=error.message;}
    finally{ocupado=false;enviar.disabled=false;}
  }
  escuchar(form,'submit',enviarMensaje);
  escuchar(raiz,'focusin',soltarMovimiento);
  escuchar(raiz,'click',async e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b===lanzar)return modo('abierto');
    if(b===tabla)return modo('tableta');
    if(b===minimizar)return modo('minimizado');
    if(b===cerrar)return modo('cerrado');
    if(b.dataset.silenciar||b.dataset.escuchar){
      try{const data=await bloquear(b.dataset.silenciar||b.dataset.escuchar,!!b.dataset.silenciar);actualizarBloqueos(data.bloqueados);}
      catch(err){nota.textContent=err.message;}
    }
  });
  escuchar(dialogo,'cancel',e=>{e.preventDefault();modo('minimizado');});
  escuchar(window,'keydown',e=>{
    if(raiz.contains(e.target)&&!panel.hidden){
      if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();modo('minimizado');}
      else if(e.target===entrada){
        e.stopImmediatePropagation();
        if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!e.repeat)enviarMensaje();}
      }else if(['Space','KeyW','KeyA','KeyS','KeyD','KeyE','KeyF','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){
        e.stopImmediatePropagation();
      }
      return;
    }
    if(e.code==='KeyT'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest?.('input,textarea,select,[contenteditable=true],dialog')){
      e.preventDefault();e.stopImmediatePropagation();modo('abierto');
    }
  },{capture:true});
  panel.hidden=gestion.hidden=true;actualizarBarra();
  return {recibir,actualizarBloqueos,cursor:()=>epoca?epoca+':'+ultimoId:'',
    destruir(){eventos.abort();clearTimeout(temporizador);if(dialogo.open)dialogo.close();raiz.remove();mensajes.length=0;silenciados.clear();}};
}
