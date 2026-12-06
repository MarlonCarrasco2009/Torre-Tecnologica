import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {crearServidor} from '../server.cjs';
import {DatabaseSync} from 'node:sqlite';
const registro=(usuario)=>({usuario,correo:usuario+'@example.test',contrasena:'Campus-2026!Prueba',confirmar:'Campus-2026!Prueba'});

test('Cuentas persistentes, sesión y sala multijugador con dos clientes y espectador',async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'senati-acceso-'));
  let servicio=await crearServidor({dataDir:dir});
  await new Promise(r=>servicio.server.listen(0,'127.0.0.1',r));
  let base='http://127.0.0.1:'+servicio.server.address().port;
  const flujos=[];
  t.after(async()=>{for(const f of flujos)f.abort();await servicio.cerrar();await rm(dir,{recursive:true,force:true});});
  async function peticion(ruta,datos,cookie='',origin=base){
    const r=await fetch(base+'/api/'+ruta,{method:datos===undefined?'GET':'POST',headers:{...(datos===undefined?{}:{'Content-Type':'application/json'}),cookie,origin},body:datos===undefined?undefined:JSON.stringify(datos)});
    return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};
  }
  assert.equal((await peticion('register',{...registro('ana'),confirmar:'distinta'})).status,400);
  assert.equal((await peticion('register',{...registro('ana'),usuario:''})).status,400);
  assert.equal((await peticion('register',{...registro('ana'),correo:'invalido'})).status,400);
  const a=await peticion('register',registro('Alumno_A'));assert.equal(a.status,201);assert(a.cookie.includes('senati_session='));
  assert.equal((await peticion('capabilities')).body.baseDatos,'sqlite');
  const b=await peticion('register',registro('Alumna_B'));assert.equal(b.status,201);
  assert.equal((await peticion('register',registro('alumno_a'))).status,409);
  assert.equal((await peticion('register',{...registro('Otro'),correo:'ALUMNO_A@example.test'})).status,409);
  for(const campo of ['correo','usuario','contrasena','confirmar'])assert.equal((await peticion('register',{...registro('invalido'),[campo]:{}})).status,400);
  const simultaneos=await Promise.all([peticion('register',registro('Iguales')),peticion('register',registro('Iguales'))]);
  assert.deepEqual(simultaneos.map(r=>r.status).sort(),[201,409]);
  assert.equal((await peticion('login',{usuario:'Alumno_A',contrasena:'incorrecta'})).status,401);
  assert.equal((await peticion('character',{personaje:'mujer'})).status,401);
  assert.equal((await peticion('character',{personaje:'otro'},a.cookie)).status,400);
  assert.equal((await peticion('character',{personaje:'hombre'},a.cookie,'http://evil.test')).status,403);
  assert.equal((await peticion('character',{personaje:'hombre'},a.cookie)).body.usuario.personaje,'hombre');
  assert.equal((await peticion('character',{personaje:'mujer',uniforme:'otro'},b.cookie)).status,400);
  assert.equal((await peticion('character',{personaje:'mujer',uniforme:'traje'},b.cookie)).body.usuario.uniforme,'traje');
  const perfil=(await peticion('session',undefined,b.cookie)).body.usuario;assert.equal(perfil.personaje,'mujer');assert(!('hash' in perfil));assert(!('correo' in perfil));
  const entradaA=await peticion('world/join',{modo:'multijugador'},a.cookie),entradaB=await peticion('world/join',{modo:'multijugador'},b.cookie);
  const idA=entradaA.body.id,idB=entradaB.body.id;assert(idA&&idB&&idA!==idB);
  const estado={x:10,y:1.9,z:20,giro:.2,velocidad:2.6,enAire:false,visible:true,saludo:1};
  assert.equal((await peticion('world/state',{id:idA,estado},b.cookie)).status,403);
  assert.equal((await peticion('world/state',{id:idA,estado:{...estado,x:1e9}},a.cookie)).status,400);
  assert.equal((await peticion('world/state',{id:idA,estado},a.cookie)).status,200);
  assert.equal((await peticion('world/state',{id:idB,estado:{...estado,x:12}},b.cookie)).status,200);
  async function observar(cookie,id,comprobar){
    const abort=new AbortController();flujos.push(abort);
    const r=await fetch(base+'/api/world/events?id='+id,{headers:{cookie,origin:base},signal:abort.signal});assert.equal(r.status,200);
    const lector=r.body.getReader(),decoder=new TextDecoder();let texto='';
    const limite=setTimeout(()=>abort.abort(),4000);
    try{while(true){const {value,done}=await lector.read();if(done)throw Error('Flujo cerrado antes de recibir el estado');texto+=decoder.decode(value,{stream:true});let corte;while((corte=texto.indexOf('\n\n'))>=0){const evento=texto.slice(0,corte);texto=texto.slice(corte+2);const linea=evento.split('\n').find(l=>l.startsWith('data: '));if(linea){const mundo=JSON.parse(linea.slice(6));if(comprobar(mundo))return mundo;}}}}finally{clearTimeout(limite);abort.abort();}
  }
  const mundo=await observar(a.cookie,idA,m=>m.jugadores.length===2);
  assert.equal(mundo.jugadores.find(p=>p.id===idB).uniforme,'traje');
  assert.equal(mundo.jugadores.find(p=>p.id===idA).uniforme,'polo');
  assert.equal(mundo.jugadores.find(p=>p.id===idB).personaje,'mujer');assert.equal(mundo.jugadores.find(p=>p.id===idA).x,10);
  assert.equal((await peticion('world/door',{id:idA,puerta:'puerta-10',abierta:true},a.cookie)).status,200);
  await observar(b.cookie,idB,m=>m.puertas['puerta-10']===true);
  const o=await peticion('register',registro('Observador_C'));await peticion('character',{personaje:'hombre'},o.cookie);
  const idO=(await peticion('world/join',{modo:'espectador'},o.cookie)).body.id;
  assert.equal((await peticion('world/state',{id:idO,estado},o.cookie)).status,403);
  assert.equal((await peticion('world/door',{id:idO,puerta:'puerta-10',abierta:false},o.cookie)).status,403);
  const observado=await observar(o.cookie,idO,m=>m.jugadores.length===2);assert(!observado.jugadores.some(j=>j.id===idO));
  await peticion('world/leave',{id:idB},b.cookie);await observar(a.cookie,idA,m=>m.jugadores.length===1);
  for(const archivo of ['/.data/usuarios.json','/.data/campus.sqlite','/.data/campus.sqlite-wal','/server/database.cjs','/server.cjs'])assert.equal((await fetch(base+archivo)).status,404);
  assert.equal((await fetch(base+'/')).status,200);
  await peticion('logout',{},a.cookie);assert.equal((await peticion('session',undefined,a.cookie)).body.usuario,null);assert.equal((await peticion('world/state',{id:idA,estado},a.cookie)).status,401);
  const db=new DatabaseSync(path.join(dir,'campus.sqlite'),{readOnly:true});
  const registros=db.prepare('SELECT * FROM usuarios').all();db.close();
  assert(!JSON.stringify(registros).includes(registro('x').contrasena));assert.equal(registros[0].hash.length,128);assert.notEqual(registros[0].salt,registros[1].salt);assert.notEqual(registros[0].hash,registros[1].hash);
  for(const f of flujos)f.abort();await servicio.cerrar();
  servicio=await crearServidor({dataDir:dir});await new Promise(r=>servicio.server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+servicio.server.address().port;
  assert.equal((await peticion('session',undefined,b.cookie)).body.usuario.personaje,'mujer','Sesión vigente conservada tras reiniciar');
  assert.equal((await peticion('session',undefined,a.cookie)).body.usuario,null,'Sesión cerrada permanece revocada');
  const retorno=await peticion('login',{usuario:'alumna_b',contrasena:registro('x').contrasena});assert.equal(retorno.status,200);assert.equal(retorno.body.usuario.personaje,'mujer');
  assert.equal(retorno.body.usuario.uniforme,'traje');
});

test('Sin conexión no se crean cuentas aisladas en localStorage; permite reintentar',async()=>{
  const original=globalThis.fetch,storage=globalThis.localStorage,datos=new Map();
  globalThis.fetch=async()=>({ok:false,status:404});globalThis.localStorage={getItem:k=>datos.get(k)??null,setItem:(k,v)=>datos.set(k,v)};
  try{
    const {crearCuentas}=await import('../js/acceso/cuentas.js');
    await assert.rejects(()=>crearCuentas(),/servidor|conexión/i);assert.equal(datos.size,0);
    globalThis.fetch=async ruta=>({ok:true,json:async()=>ruta==='/api/capabilities'?{servidor:true,baseDatos:'sqlite'}:{usuario:null}});
    const nuevo=await crearCuentas();assert.equal(nuevo.servidor,true);assert.equal(nuevo.actual,null);
  }finally{globalThis.fetch=original;if(storage===undefined)delete globalThis.localStorage;else globalThis.localStorage=storage;}
});

test('Sesión caducada: el cliente permite salir y conserva los errores de red',async()=>{
  const original=globalThis.fetch;let respuestaLogout=401;
  globalThis.fetch=async ruta=>{
    if(ruta==='/api/capabilities')return {ok:true,json:async()=>({servidor:true,baseDatos:'sqlite'})};
    if(ruta==='/api/session')return {ok:true,json:async()=>({usuario:{id:'prueba',usuario:'Alumno',personaje:'mujer'}})};
    assert.equal(ruta,'/api/logout');
    return {ok:false,status:respuestaLogout,json:async()=>({error:'Sesión terminada'})};
  };
  try{
    const {crearCuentas}=await import('../js/acceso/cuentas.js');
    const caducada=await crearCuentas();await caducada.salir();assert.equal(caducada.actual,null);
    const red=await crearCuentas();respuestaLogout=503;
    await assert.rejects(()=>red.salir(),{status:503});assert.equal(red.actual.usuario,'Alumno');
    red.invalidarSesion();assert.equal(red.actual,null);
  }finally{globalThis.fetch=original;}
});
