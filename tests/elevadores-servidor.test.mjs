import test from 'node:test';
import assert from 'node:assert/strict';
import {abrirSala} from './fixtures/sala-prueba.mjs';
import {sitioCabina,LLENO} from '../js/compartido/elevadores-modelo.js';

test('Cuatro conexiones reales reciben segmentos; aforo y posición se validan en el servidor',async t=>{
  let ahora=100000;const sala=await abrirSala(t,{relojElevadores:()=>ahora});
  const clientes=await Promise.all(['Orlando','Carolina','Sebastian','Andrea'].map(n=>sala.unir(n)));
  const flujos=await Promise.all(clientes.map(c=>c.eventos()));
  for(const f of flujos)await f.hasta('mundo',m=>!!m.elevadores);
  assert.equal((await clientes[0].accion('llamar',1,1)).status,403);
  const pos=sitioCabina(1,1);
  const cercano={x:pos.x,y:pos.y,z:pos.umbralZ+.65};
  for(const c of clientes){
    assert.equal((await c.ubicar(cercano)).status,200);
    assert.equal((await c.accion('llamar',1,1,'sube')).status,200);
  }
  ahora+=700;
  const vistas=await Promise.all(flujos.map(f=>f.hasta('mundo',m=>m.elevadores?.cabinas[0].fase==='abierta')));
  assert.ok(vistas.every(m=>m.elevadores.rev===vistas[0].elevadores.rev));
  for(const c of clientes.slice(0,3))assert.equal((await c.accion('abordar',1,1)).status,200);
  const lleno=await clientes[3].accion('abordar',1,1);
  assert.equal(lleno.status,409);assert.equal(lleno.body.error,LLENO);
  const rev=(await flujos[0].hasta('mundo',m=>m.elevadores?.cabinas[0].estado==='lleno')).elevadores.rev;
  await flujos[0].hasta('mundo',m=>!Object.hasOwn(m,'elevadores'));
  const tarde=await sala.unir('VisitaTardia','espectador');
  assert.equal(tarde.entrada.elevadores.rev,rev);assert.equal(tarde.entrada.elevadores.cabinas[0].pasajeros.length,3);
  assert.equal((await tarde.accion('abordar',1,1)).status,403);
  assert.equal((await clientes[0].salir()).status,200);
  const turno=await flujos[3].hasta('mundo',m=>m.elevadores?.cabinas[0].pasajeros.includes(clientes[3].id));
  assert.equal(turno.elevadores.cabinas[0].pasajeros.length,3);
  assert.equal((await clientes[3].accion('seleccionar',1,6)).status,200);
  ahora+=7000;
  const mov=await flujos[3].hasta('mundo',m=>m.elevadores?.cabinas[0].fase==='moviendo');
  assert.equal(mov.elevadores.cabinas[0].direccion,'sube');
  assert.equal((await clientes[3].accion('salir',1,6)).status,409);
  const ultima=await sala.unir('VisitaViaje','espectador');
  assert.deepEqual(ultima.entrada.elevadores.cabinas[0].segmento,mov.elevadores.cabinas[0].segmento);
  assert.equal((await clientes[1].accion('seleccionar',1,12)).status,400);
});

test('La huella del servidor coincide con las puertas y cotas del campus real',async()=>{
 const {THREE:T,campus}=await import('./fixtures/campus-integrado.mjs');
 const zona=campus.getObjectByName('Área de elevadores').userData.zonaElevadores;
 campus.updateMatrixWorld(true);
 for(const c of zona.cabinas){
   for(const p of [1,2,11]){
    const nivel=zona.niveles.get(p),portal=nivel.puertas[c.id-1].hojas[0].parent;
    const real=portal.getWorldPosition(new T.Vector3()),dato=sitioCabina(c.id,p);
    assert.ok(Math.hypot(dato.x-real.x,dato.y-real.y,dato.umbralZ-real.z)<.001);
   }
 }
});