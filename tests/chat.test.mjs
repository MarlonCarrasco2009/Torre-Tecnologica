import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {setTimeout as pausa} from 'node:timers/promises';
import {crearServidor} from '../server.cjs';
import {normalizarMensaje,registrarEnvio} from '../js/compartido/chat.js';

test('Normalización Unicode y límites antirráfaga con reloj del servidor',()=>{
  assert.equal(normalizarMensaje('  Hola\t\t mundo\r\n\n\n\n\u2060 Sol  '),'Hola mundo\n\nSol');
  for(const invalido of [null,{},'\t\u3164\u200b\u202e','😀'.repeat(221)])assert.throws(()=>normalizarMensaje(invalido));
  assert.equal(Array.from(normalizarMensaje('😀'.repeat(220))).length,220);
  const c={recientes:[],silencio:0};
  for(let i=0;i<5;i++)assert.equal(registrarEnvio(c,'m'+i,1000*i),null);
  assert.match(registrarEnvio(c,'otro',5000),/10 s/);
  assert.match(registrarEnvio(c,'otro',14999),/Espera/);
  assert.equal(registrarEnvio(c,'otro',15000),null);
  assert.match(registrarEnvio(c,'rápido',15200),/segundo/);
  assert.match(registrarEnvio(c,'OTRO',17000),/repetidos/);
});

test('Tres clientes reciben novedades por SSE, reconexión, texto plano, bloqueo y presencia', {timeout:18000}, async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'senati-chat-')),servicio=await crearServidor({dataDir:dir}),flujos=[];
  t.after(async()=>{for(const c of flujos)c.abort();await servicio.cerrar();await rm(dir,{recursive:true,force:true});});
  await new Promise(r=>servicio.server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+servicio.server.address().port;
  async function post(url,datos,cookie=''){
    const res=await fetch(base+'/api/'+url,{method:'POST',headers:{cookie,origin:base,'content-type':'application/json'},body:JSON.stringify(datos)});
    return {status:res.status,body:await res.json(),cookie:res.headers.get('set-cookie')?.split(';')[0]};
  }
  async function jugador(usuario,modo='multijugador'){
    const clave='Prueba_chat_2026!';
    const r=await post('register',{usuario,correo:usuario+'@prueba.test',contrasena:clave,confirmar:clave});assert.equal(r.status,201);
    const p=await post('character',{personaje:'hombre'},r.cookie);assert.equal(p.status,200);
    const j=await post('world/join',{modo},r.cookie);assert.equal(j.status,201);
    return {usuario,uid:r.body.usuario.id,cookie:r.cookie,id:j.body.id};
  }
  async function conectar(j,cursor=''){
    const ctrl=new AbortController();flujos.push(ctrl);
    const r=await fetch(base+'/api/world/events?id='+j.id+'&chatDesde='+encodeURIComponent(cursor),{headers:{cookie:j.cookie},signal:ctrl.signal});assert.equal(r.status,200);
    const eventos=[],lector=r.body.getReader(),dec=new TextDecoder();
    const cerrado=(async()=>{
      let acumulado='';
      try{
        while(true){
          const {done,value}=await lector.read();if(done)break;
          acumulado+=dec.decode(value,{stream:true});let n;
          while((n=acumulado.indexOf('\n\n'))>=0){
            const registro=acumulado.slice(0,n);acumulado=acumulado.slice(n+2);
            const tipo=/^event: (.+)$/m.exec(registro)?.[1],data=/^data: (.+)$/m.exec(registro)?.[1];
            if(tipo&&data)eventos.push({tipo,data:JSON.parse(data)});
          }
        }
      }catch(e){if(!ctrl.signal.aborted)throw e;}
    })();
    async function esperar(f){
      for(let i=0;i<250;i++){const ok=eventos.find(f);if(ok)return ok.data;await pausa(7);}
      assert.fail('No llegó el evento SSE solicitado: '+eventos.map(e=>e.tipo).join(','));
    }
    return {eventos,esperar,cerrar:async()=>{ctrl.abort();await cerrado;}};
  }
  const a=await jugador('Estela'),b=await jugador('Carlos'),c=await jugador('Luz');
  const redes=await Promise.all([a,b,c].map(j=>conectar(j)));
  const historicos=await Promise.all(redes.map(f=>f.esperar(e=>e.tipo==='chat'&&e.data.historial)));
  for(const h of historicos){
    assert.deepEqual(h.mensajes.map(m=>m.usuario),['Estela','Carlos','Luz']);
    assert.deepEqual(h.mensajes.map(m=>m.tipo),['sistema','sistema','sistema']);
    assert.deepEqual(h.mensajes.map(m=>m.id),[1,2,3]);
  }
  const mensaje=(j,texto)=>post('world/chat',{id:j.id,texto},j.cookie);
  assert.equal((await mensaje(a,'\u200B \u2060')).status,400);
  const peligro='<script>prueba</script> <img onerror=prueba> javascript:prueba';
  const pruebaTexto=await mensaje(a,'\u0001 '+peligro+'\u200D');assert.equal(pruebaTexto.status,200);
  await Promise.all(redes.map(async f=>{
    const d=await f.esperar(e=>e.tipo==='chat'&&!e.data.historial);
    assert.deepEqual(d.mensajes.map(m=>m.id),[4]);const m=d.mensajes[0];
    assert.equal(m.texto,peligro);assert.equal(m.tipo,'jugador');assert.equal(m.usuario,a.usuario);
    assert.ok(Math.abs(Date.now()-m.hora)<5000);
  }));
  assert.equal((await mensaje(a,'nuevo')).status,429);
  assert.match((await mensaje(a,peligro)).body.error,/Silencio/);
  const cursor=historicos[0].epoca+':4';
  await redes[2].cerrar();
  const bpost=await mensaje(b,'Para Estela y Luz');assert.equal(bpost.status,200);
  assert.equal((await post('world/chat/bloqueo',{id:a.id,objetivo:b.uid,bloqueado:true},a.cookie)).status,200);
  const deNuevo=await conectar(c,cursor);
  const h=await deNuevo.esperar(e=>e.tipo==='chat');
  assert.deepEqual(h.mensajes.map(m=>m.id),[5]);
  assert.equal((await post('world/leave',{id:b.id},b.cookie)).status,200);
  const salida=await deNuevo.esperar(e=>e.tipo==='chat'&&e.data.mensajes.some(m=>m.tipo==='sistema'&&m.texto.includes('salió')));
  assert.equal(salida.mensajes[0].usuario,b.usuario);
  await pausa(260);
  assert(!redes[0].eventos.some(e=>e.tipo==='chat'&&e.data.mensajes.some(m=>m.id===salida.mensajes[0].id)));
  assert.equal(redes[0].eventos.filter(e=>e.tipo==='chat'&&e.data.mensajes.some(m=>m.id===4)).length,1);
  assert(redes[0].eventos.filter(e=>e.tipo==='mundo').every(e=>!('mensajes' in e.data)));
  const abierto=await conectar(a);
  const oculto=await abierto.esperar(e=>e.tipo==='chat');
  assert(!oculto.mensajes.some(m=>m.autor===b.uid));assert.deepEqual(oculto.bloqueados,[{id:b.uid,usuario:b.usuario}]);
  const obs=await jugador('Invitada','espectador');
  assert.equal((await mensaje(obs,'test')).status,403);
  // La vista no convierte contenido del usuario a HTML ejecutable ni genera enlaces.
  const vista=await readFile(new URL('../js/interfaz/chat-sala.js',import.meta.url),'utf8');
  assert.doesNotMatch(vista,/innerHTML|outerHTML|insertAdjacentHTML|createContextualFragment/);assert.match(vista,/nodo\('p','',m.texto\)/);
});

test('El cliente dibuja texto literal, sin nodos de imagen, enlace ni script del usuario',async()=>{
  const {filaMensaje}=await import('../js/interfaz/chat-sala.js');
  const previo=globalThis.document,tags=[];
  globalThis.document={createElement(tag){
    tags.push(tag);
    return {tag,children:[],dataset:{},append(...hijos){this.children.push(...hijos);},setAttribute(k,v){this[k]=v;},
      set innerHTML(_){throw Error('No se permite interpretar HTML del usuario.');}};
  }};
  try{
    for(const texto of ['<script>alert(1)</script>','<img onerror=prueba>','javascript:prueba','https://ejemplo.test']){
      tags.length=0;
      const fila=filaMensaje({id:4,hora:1000,tipo:'jugador',usuario:'Alumno',autor:'ejemplo',texto},'local');
      assert.equal(fila.children.at(-1).textContent,texto);
      assert.deepEqual(tags,['li','time','div','b','button','p']);
    }
  }finally{if(previo===undefined)delete globalThis.document;else globalThis.document=previo;}
});
