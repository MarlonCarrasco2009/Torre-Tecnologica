import test from 'node:test';
import assert from 'node:assert/strict';
import {THREE as T,mod} from './fixtures/entorno-three.mjs';
const {crearRecorrido}=await mod('recorrido');
const {crearServicioElevadores,cotaPiso}=await mod('elevadores');

test('La cámara de recorrido sigue de inmediato al activarse Reducir movimiento',()=>{
  const elementos=new Map();
  function elemento(id){
    if(!elementos.has(id)){
      const clases=new Set(),atributos=new Map();
      elementos.set(id,{style:{},classList:{contains:k=>clases.has(k),toggle:(k,v)=>v?clases.add(k):clases.delete(k),remove:k=>clases.delete(k)},
        setAttribute:(k,v)=>atributos.set(k,v),getAttribute:k=>atributos.get(k),addEventListener(){},querySelectorAll:()=>[],focus(){}});
    }
    return elementos.get(id);
  }
  // Solo sustituimos entradas del DOM. El seguimiento, las colisiones y el avatar son los reales.
  Object.assign(document,{querySelector:elemento,getElementById:elemento,querySelectorAll:()=>[],addEventListener(){}});
  globalThis.window={addEventListener(){}};
  const escena=new T.Scene(),camara=new T.PerspectiveCamera(),suelo=new T.Group();
  const plano=new T.Mesh(new T.BoxGeometry(250,.1,250));plano.position.y=-.05;suelo.add(plano);escena.add(suelo);
  const elevadores={revision:0,fase:'libre',piso:1,reiniciar:()=>true,vincularPosicion(){},camara:()=>null,cercano:()=>null};
  const recorrido=crearRecorrido({escena,camara,controles:{target:new T.Vector3(),update(){}},canvas:elemento('canvas'),
    visor:elemento('visor'),etiquetas:{domElement:elemento('etiquetas')},suelo,extras:new T.Group(),perimetro:new T.Group(),capaEtiquetas:new T.Group(),elevadores});
  recorrido.entrar();const ideal=camara.position.clone(),p=recorrido.estado();
  camara.position.set(p.x,p.y+1.22,p.z);recorrido.actualizar(.01);
  assert.ok(camara.position.distanceTo(ideal)>1);
  recorrido.reducirMovimiento(true);recorrido.actualizar(.01);
  assert.ok(camara.position.distanceTo(ideal)<.005);
});
test('Reducir movimiento omite el trayecto de abordaje y salida y conserva el horario de la cabina',async()=>{
  const {torres}=await import('./fixtures/campus-integrado.mjs');
  const zona=torres.B.getObjectByName('Área de elevadores').userData.zonaElevadores;
  const s=crearServicioElevadores(zona),c=zona.cabinas[0];
  const pos=zona.grupo.localToWorld(new T.Vector3(c.x,cotaPiso(1),c.z+c.frente*1.9));
  s.usar(pos);
  for(let i=0;i<100&&s.fase!=='entrando';i++)s.actualizar(.025);
  assert.equal(s.fase,'entrando');s.opciones({reducirMovimiento:true});s.actualizar(0);
  assert.equal(s.fase,'dentro');assert.equal(s.cuenta,5);
  assert.ok(s.viajar(3));s.actualizar(1);assert.equal(s.cabina.fase,'abierta');
  for(let i=0;i<1500&&(s.piso!==3||s.cabina.fase!=='abierta');i++)s.actualizar(.025);
  assert.ok(s.salir());s.actualizar(0);assert.equal(s.fase,'libre');
});
