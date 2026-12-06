import test from 'node:test';
import assert from 'node:assert/strict';
import {THREE as T,mod} from './fixtures/entorno-three.mjs';
const {formatoIndicador,crearIndicadoresElevadores}=await mod('indicador-elevador');
const {estadoInstantaneo,cotaElevador}=await mod('compartido/elevadores-modelo');

test('La pantalla convierte pisos, sentido, plazas y cada segundo de 5 a 0',()=>{
  const cabina={id:1,piso:1,rev:1,fase:'abierta',estado:'ocupado',pasajeros:['uno'],cierreEn:5000};
  for(let i=0;i<=5;i++){
    const contenido=formatoIndicador(cabina,estadoInstantaneo(cabina,1000*i));
    assert.deepEqual(contenido,{piso:'1',flecha:'',estado:'OCUPADO',pasajeros:'1/3',segundos:String(5-i)});
  }
  for(const [cantidad,estado] of [[0,'disponible'],[1,'ocupado'],[2,'ocupado'],[3,'lleno']]){
    const c={...cabina,piso:11,pasajeros:Array(cantidad).fill('id'),estado,fase:'detenido'};
    assert.deepEqual(formatoIndicador(c,estadoInstantaneo(c,0)),{piso:'11',flecha:'',estado:estado.toUpperCase(),pasajeros:cantidad+'/3',segundos:''});
  }
  for(const [dir,simbolo] of [['sube','↑'],['baja','↓']]){
    const c={...cabina,direccion:dir,fase:'moviendo',segmento:{inicio:0,duracion:1000,desde:cotaElevador(dir==='sube'?1:11),hasta:cotaElevador(dir==='sube'?11:1)}};
    assert.equal(formatoIndicador(c,estadoInstantaneo(c,650)).flecha,simbolo);
  }
});

test('66 portales comparten seis texturas y cada imagen se marca solo al cambiar',()=>{
  const led=crearIndicadoresElevadores(6),cabinas=Array.from({length:6},(_,i)=>({id:i+1,frente:1}));
  const paneles=Array.from({length:11},()=>cabinas.map(c=>led.montar(new T.Group(),c)));
  assert.equal(new Set(paneles.flat().map(p=>p.material.map)).size,6);
  assert.equal(new Set(paneles.flat().map(p=>p.geometry)).size,1);
  const c={id:1,fase:'abierta',estado:'lleno',pasajeros:['a','b','c']},m={piso:8,cuenta:3};
  assert.equal(led.actualizar(c,m),true);const textura=paneles[0][0].material.map,version=textura.version;
  assert.equal(led.actualizar(c,m),false);assert.equal(textura.version,version);
  led.economia(true);assert.equal(led.actualizar(c,m),true);
  const mapas=new Set(paneles.flat().map(p=>p.material.map));let liberadas=0;
  for(const map of mapas)map.addEventListener('dispose',()=>liberadas++);
  led.dispose();assert.equal(liberadas,6);
});
