import test from 'node:test';
import assert from 'node:assert/strict';
import {THREE as T,mod} from './fixtures/entorno-three.mjs';
const {crearServicioElevadores}=await mod('servicio-elevadores');
const {crearIndicadoresElevadores}=await mod('indicador-elevador');
const {crearModeloElevadores,cotaElevador}=await mod('compartido/elevadores-modelo');

function maqueta(){
  const grupo=new T.Group(),cabinas=Array.from({length:6},(_,i)=>{
    const m=new T.Group();grupo.add(m);m.position.set(i*4,cotaElevador(1),-4);
    return {id:i+1,x:i*4,z:-4,frente:1,grupo:m};
  });
  const indicadores=crearIndicadoresElevadores(6),niveles=new Map();
  for(let i=1;i<=11;i++){
    const v=new T.Group();v.position.y=cotaElevador(i);grupo.add(v);
    const puertas=cabinas.map(()=>({hojas:[new T.Group(),new T.Group()],abierto:0}));
    niveles.set(i,{grupo:v,puertas});
  }
  return {grupo,cabinas,niveles,indicadores,ancho:24,fondo:11};
}
test('Un espectador tardío interpola el tramo y ancla a los tres pasajeros del servidor',()=>{
  const zona=maqueta(),serv=crearServicioElevadores(zona);
  const salida=cotaElevador(1),llegada=cotaElevador(5);
  const initial=crearModeloElevadores(0).vista(),c=initial.cabinas[0];
  Object.assign(c,{fase:'moviendo',direccion:'sube',estado:'lleno',pasajeros:['ana','bea','leo'],segmento:{desde:salida,hasta:llegada,inicio:1000,duracion:2000}});
  let hora=2000;serv.conectar({id:'observador',hora:()=>hora},initial);
  assert.ok(serv.actualizar(0));const centro=(salida+llegada)/2;
  assert.ok(Math.abs(zona.cabinas[0].grupo.position.y-centro)<1e-10);
  const ana=new T.Vector3(),bea=new T.Vector3();
  assert.ok(serv.anclar('ana',ana));assert.ok(serv.anclar('bea',bea));
  assert.ok(Math.abs(ana.y-centro)<1e-10);assert.equal(ana.y,bea.y);assert.ok(ana.distanceTo(bea)>.6);
  assert.equal(serv.anclar('otro',ana),false);
  hora=2700;serv.actualizar(.1);serv.anclar('ana',ana);assert.ok(ana.y>centro&&ana.y<llegada);
  const fin=structuredClone(initial);fin.rev++;Object.assign(fin.cabinas[0],{rev:3,piso:5,fase:'abierta',segmento:null,cierreEn:8000});
  hora=3000;serv.recibir(fin);serv.actualizar(.1);
  assert.equal(zona.niveles.get(5).puertas[0].abierto,1);assert.equal(zona.niveles.get(1).puertas[0].abierto,0);
  assert.equal(serv.recibir(initial),false);
  serv.actualizar(.01);assert.equal(serv.actualizar(.01),false);
  serv.desconectar();assert.equal(serv.anclar('bea',bea),false);serv.dispose();
});

test('El ocupante local sigue otros estados recibidos aunque no haya culminado su propio POST',()=>{
  const zona=maqueta(),serv=crearServicioElevadores(zona);
  const estado=crearModeloElevadores().vista(),c=estado.cabinas[2];
  Object.assign(c,{piso:7,estado:'ocupado',pasajeros:['yo'],fase:'abierta',cierreEn:5000});
  serv.conectar({id:'yo',hora:()=>1000},estado);
  const pos=new T.Vector3(99,40,99);
  serv.vincularPosicion(pos);serv.actualizar(0);
  assert.equal(serv.fase,'dentro');assert.equal(serv.seleccionado,3);assert.equal(serv.piso,7);
  assert.equal(pos.y,cotaElevador(7));assert.equal(pos.x,zona.cabinas[2].x);
  assert.equal(serv.reiniciar(),false);
  serv.desconectar();assert.equal(serv.bloqueado,false);assert.ok(pos.z>zona.cabinas[2].z);
});