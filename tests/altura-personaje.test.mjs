import test from 'node:test';
import assert from 'node:assert/strict';
import {THREE as T,mod} from './fixtures/entorno-three.mjs';
const {crearNavegacion}=await mod('navegacion'),{crearPersonaje}=await mod('personaje');
const {ESCALA_PERSONAJE,MEDIDAS_PERSONAJE:m}=await mod('config');

test('El rig de ambos uniformes apoya los pies en el piso y mantiene la proporción del seguimiento',()=>{
  assert.equal(ESCALA_PERSONAJE,.9);assert.equal(m.objetivoCamara,1.35*.9);
  assert.deepEqual([m.camaraMin,m.camaraMax],[2.5*.9,9*.9]);
  for(const tipo of ['hombre','mujer'])for(const uniforme of ['polo','traje']){
    const a=crearPersonaje({tipo,uniforme});a.animar(.04,0,false);
    const grupo=a.grupo,cuerpo=grupo.children.find(c=>c.isGroup);grupo.updateMatrixWorld(true);
    assert.deepEqual(grupo.scale.toArray(),[.9,.9,.9]);
    assert.ok(Math.abs(new T.Box3().setFromObject(cuerpo,true).min.y)<.001,tipo);
    a.dispose();
  }
});
test('La nueva altura pasa bajo un dintel, sube una grada de 0,38 y salta sin atravesar el techo',()=>{
  const escena=new T.Scene();
  function bloque(x,y,z,w,h,d){const b=new T.Mesh(new T.BoxGeometry(w,h,d));b.position.set(x,y,z);escena.add(b);}
  bloque(0,-.5,0,16,1,4);bloque(-2,2.06,0,.4,.12,3);bloque(2,.19,0,3,.38,3);
  const n=crearNavegacion(escena),p=new T.Vector3(-3,0,0);
  for(let i=0;i<170;i++)n.mover(p,.035,0);
  assert.ok(p.x>2);assert.ok(Math.abs(p.y-.38)<1e-4);
  p.set(-2,0,0);n.saltar(p);let pico=0;
  for(let i=0;i<140;i++){n.actualizarSalto(p,.01);pico=Math.max(p.y,pico);}
  assert.ok(pico>0&&pico+m.alto<=2.001);assert.ok(Math.abs(p.y)<.01);
});
