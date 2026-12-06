import test from 'node:test';
import assert from 'node:assert/strict';
import {ambienteSala,horaDelCampus,luzHora,crearRelojLocal,crearConfiguracionSala,permiteAmbientePersonal} from '../js/compartido/ambiente.js';
import {crearPanelAmbiente} from '../js/interfaz/ambiente.js';
const config=crearConfiguracionSala(1700000000000,75431);
test('Diez minutos de día y cinco de noche con continuidad en 18:00, medianoche y amanecer',()=>{
  const {epoca}=config;
  for(const [dt,h] of [[0,6],[300000,12],[600000,18],[750000,0],[900000,6]])assert.equal(horaDelCampus(epoca+dt,epoca),h);
  for(const t of [0,600000,750000,900000]){
    const h1=horaDelCampus(epoca+t-1,epoca),h2=horaDelCampus(epoca+t+1,epoca);
    assert.ok(Math.abs(luzHora(h1).noche-luzHora(h2).noche)<.001);
  }
});
test('Dos clientes y un recién llegado derivan la misma meteorología, incluso en transiciones',()=>{
  for(let t=0;t<=1800000;t+=15000){
    const a=ambienteSala(config,config.epoca+t),b=ambienteSala({...config},config.epoca+t+12);
    assert.deepEqual(a,ambienteSala({...config},config.epoca+t));
    assert.ok(Math.abs(a.nubes-b.nubes)<.002);assert.ok(Math.abs(a.niebla-b.niebla)<.002);
  }
});
test('Pausar, cambiar hora y velocidad y reanudar conservan la continuidad del reloj personal',()=>{
 const l=crearRelojLocal(0);l.pausar(true,1000);const h=l.estado(1000).hora;
 assert.equal(l.estado(90000).hora,h);l.fijarHora(0,90000);l.ritmo(10,90000);l.elegir('garua');
 assert.equal(l.estado(100000).clima,'garua');l.pausar(false,100000);
 assert.ok(Math.abs(l.estado(103750).hora-1)<1e-7);
});
test('El panel aplica la autoridad al entrar, al espectar y al volver a solitario',()=>{
 const campos=new Map(),obtener=id=>{if(!campos.has(id))campos.set(id,{setAttribute(){}});return campos.get(id);};
 const anterior=globalThis.document;globalThis.document={getElementById:obtener};
 try{
   const p=crearPanelAmbiente({utc:()=>config.epoca,ambiente:config},()=>{});
   for(const modo of ['multijugador','espectador','solitario']){
     p.configurar(modo,true,0);p.leer(0);
     assert.equal(obtener('mandos-ambiente').disabled,modo!=='solitario');
     assert.equal(permiteAmbientePersonal(modo,true),modo==='solitario');
   }
 }finally{globalThis.document=anterior;}
});
