import test from 'node:test';
import assert from 'node:assert/strict';
import {abrirSala} from './fixtures/sala-prueba.mjs';
import {ambienteSala} from '../js/compartido/ambiente.js';
import {sitioCabina,LLENO} from '../js/compartido/elevadores-modelo.js';

test('Cuatro jugadores comparten chat, clima, cabina, obstrucción y la plaza liberada',async t=>{
  let reloj=70000;
  const sala=await abrirSala(t,{relojElevadores:()=>reloj});
  const a=await sala.unir('AnaCampus'),b=await sala.unir('BrunoCampus'),c=await sala.unir('CeliaCampus');
  const primeros=await Promise.all([a,b,c].map(p=>p.eventos()));
  const d=await sala.unir('DiegoCampus'),clientes=[a,b,c,d],flujos=[...primeros,await d.eventos()];
  await Promise.all(flujos.map(f=>f.hasta('chat',e=>e.mensajes.some(m=>m.usuario==='DiegoCampus'&&m.tipo==='sistema'))));
  const tiempo=d.entrada.horaServidor;
  for(const p of clientes){
    assert.deepEqual(p.entrada.ambiente,d.entrada.ambiente);
    assert.deepEqual(ambienteSala(p.entrada.ambiente,tiempo),ambienteSala(d.entrada.ambiente,tiempo));
  }
  let anterior=0;
  for(const [i,p] of clientes.entries()){
    const texto='Punto de encuentro '+i;
    assert.equal((await p.post('world/chat',{texto})).status,200);
    const mensajes=await Promise.all(flujos.map(async f=>{
      const e=await f.hasta('chat',e=>e.mensajes.some(m=>m.texto===texto));
      return e.mensajes.find(m=>m.texto===texto);
    }));
    assert.ok(mensajes.every(m=>m.id===mensajes[0].id&&m.hora===mensajes[0].hora));
    assert.ok(mensajes[0].id>anterior&&Math.abs(mensajes[0].hora-Date.now())<5000);anterior=mensajes[0].id;
  }

  const sitio=sitioCabina(1,1),ante={x:sitio.x,y:sitio.y,z:sitio.umbralZ+.65};
  for(const p of clientes){
    assert.equal((await p.ubicar(ante)).status,200);
    assert.equal((await p.accion('llamar',1,1,'sube')).status,200);
  }
  reloj+=700;
  for(const f of flujos)await f.hasta('mundo',m=>m.elevadores?.cabinas[0].fase==='abierta');
  for(const p of [a,b,c])assert.equal((await p.accion('abordar',1,1)).status,200);
  const rechazado=await d.accion('abordar',1,1);
  assert.equal(rechazado.status,409);assert.equal(rechazado.body.error,LLENO);
  const lleno=await Promise.all(flujos.map(f=>f.hasta('mundo',m=>m.elevadores?.cabinas[0].estado==='lleno')));
  assert.ok(lleno.every(v=>v.elevadores.rev===lleno[0].elevadores.rev));
  const limite=lleno[0].elevadores.cabinas[0].cierreEn;
  assert.equal((await a.accion('seleccionar',1,3)).status,200);
  reloj=limite+60;
  await flujos[3].hasta('mundo',m=>m.elevadores?.cabinas[0].fase==='cerrando');
  assert.equal((await d.ubicar({...ante,z:sitio.umbralZ})).status,200);
  await flujos[3].hasta('mundo',m=>m.elevadores?.cabinas[0].fase==='abriendo');
  reloj+=700;
  await flujos[3].hasta('mundo',m=>m.elevadores?.cabinas[0].fase==='abierta');
  assert.equal((await a.salir()).status,200);
  await flujos[3].hasta('chat',e=>e.mensajes.some(m=>m.usuario==='AnaCampus'&&m.tipo==='sistema'&&m.id>anterior));
  const liberado=await flujos[3].hasta('mundo',m=>m.elevadores?.cabinas[0].pasajeros.includes(d.id));
  assert.equal(liberado.elevadores.cabinas[0].pasajeros.length,3);
  const visita=await sala.unir('EvaVisita','espectador');
  assert.deepEqual(visita.entrada.elevadores.cabinas[0].pasajeros,liberado.elevadores.cabinas[0].pasajeros);
  assert.deepEqual(visita.entrada.ambiente,d.entrada.ambiente);
  assert.ok(Number.isFinite(visita.entrada.horaServidor));
  const siguiente=await flujos[1].hasta('mundo',m=>!Object.hasOwn(m,'elevadores'));
  assert.ok(!Object.hasOwn(siguiente,'ambiente')&&!Object.hasOwn(siguiente,'mensajes'));
});
