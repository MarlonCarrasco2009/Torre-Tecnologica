import test from 'node:test';
import assert from 'node:assert/strict';
import {crearModeloElevadores,estadoInstantaneo,cotaElevador,LLENO,AVISO_UMBRAL} from '../js/compartido/elevadores-modelo.js';
const estado=m=>m.vista().cabinas[0];
function llamada(m,id,piso,t=0){return m.actuar(id,{accion:'llamar',cabina:1,piso},t);}
function actuar(m,id,accion,piso,t){return m.actuar(id,{accion,cabina:1,piso},t);}

test('Capacidad 3, orden FIFO de acceso, cuarto en espera y desconexión',()=>{
 const m=crearModeloElevadores(0);
 for(const id of ['a','b','c','d'])llamada(m,id,1);
 m.avanzar(650);
 assert.throws(()=>actuar(m,'d','abordar',1,650),/ocupado/);
 for(const id of ['a','b','c'])actuar(m,id,'abordar',1,650);
 assert.throws(()=>actuar(m,'d','abordar',1,650),e=>e.message===LLENO);
 assert.deepEqual(estado(m).pasajeros,['a','b','c']);
 assert.deepEqual(estado(m).cola.map(v=>v.id),['d']);
 m.quitar('b',800);m.avanzar(800,new Set(),new Map([[1,['d']]]));
 assert.deepEqual(estado(m).pasajeros,['a','c','d']);
 m.quitar('d',900);assert.ok(!estado(m).pasajeros.includes('d'));
});

test('Cinco segundos abierta, reaperturas limitadas con obstrucción y movimiento solo con puertas cerradas',()=>{
 const m=crearModeloElevadores(0);llamada(m,'a',1);m.avanzar(650);
 actuar(m,'a','abordar',1,650);actuar(m,'a','seleccionar',4,650);
 for(let i=0;i<5;i++)assert.equal(estadoInstantaneo(estado(m),650+i*1000).cuenta,5-i);
 assert.equal(estadoInstantaneo(estado(m),5650).cuenta,0);
 let t=5650;
 for(let i=0;i<3;i++){
   m.avanzar(t);assert.equal(estado(m).fase,'cerrando');assert.equal(estado(m).segmento,null);
   m.avanzar(t+200,new Set([1]));assert.equal(estado(m).fase,'abriendo');
   const fin=estado(m).puerta.inicio+estado(m).puerta.duracion;
   m.avanzar(fin);t=estado(m).cierreEn;
 }
 m.avanzar(t,new Set([1]));assert.equal(estado(m).aviso,AVISO_UMBRAL);assert.equal(estado(m).cierreEn,null);
 m.avanzar(t+100);t=estado(m).cierreEn;m.avanzar(t+650);
 const e=estado(m);assert.equal(e.fase,'moviendo');assert.equal(estadoInstantaneo(e,t+800).apertura,0);
 assert.equal(e.segmento.hasta,cotaElevador(4));
});

test('FIFO inicial, LOOK subiendo y bajando, pedidos repetidos y revisión estable',()=>{
 const m=crearModeloElevadores(0);llamada(m,'a',4);const rev=m.rev;llamada(m,'a',4);
 assert.equal(m.rev,rev);assert.equal(estado(m).segmento.hasta,cotaElevador(4));
 llamada(m,'b',2);llamada(m,'c',6);llamada(m,'d',8);
 const llegada=[];
 for(let t=0;t<70000;t+=50){
   const antes=estado(m),r=m.rev;
   m.avanzar(t);
   if(antes.fase==='moviendo'&&estado(m).fase==='moviendo')assert.equal(m.rev,r);
   if(antes.fase==='moviendo'&&estado(m).fase==='abriendo')llegada.push(estado(m).piso);
 }
 assert.deepEqual(llegada,[4,6,8,2]);assert.equal(estado(m).fase,'detenido');
});

test('La salida a pie no cuenta al pasajero otra vez por un paquete retrasado',()=>{
 const m=crearModeloElevadores(0);llamada(m,'a',1);m.avanzar(650);actuar(m,'a','abordar',1,650);
 actuar(m,'a','salir',1,750);
 m.avanzar(840,new Set(),new Map([[1,['a']]]));assert.deepEqual(estado(m).pasajeros,[]);
 m.avanzar(1000);m.avanzar(1100,new Set(),new Map([[1,['a']]]));assert.deepEqual(estado(m).pasajeros,['a']);
});