import test from 'node:test';
import assert from 'node:assert/strict';
import {THREE as T,mod} from './fixtures/entorno-three.mjs';

const {crearPrecipitacion} = await mod('precipitacion');

test('la máscara sigue una cubierta triangular inclinada en coordenadas de mundo y conserva sus bordes', () => {
  const escena = new T.Scene(), campus = new T.Group(), grupo = new T.Group();
  escena.add(campus); campus.add(grupo); grupo.name = 'Losa de prueba';
  grupo.position.set(10,2,7);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([.24,3,0, 4.24,5,0, .24,3,4],3));
  grupo.add(new T.Mesh(geo,new T.MeshBasicMaterial()));
  const clima = crearPrecipitacion(escena,campus);
  try {
    const dentro = (x,y,z) => clima.enInterior({x,y,z});
    assert.equal(dentro(10.25,2,7.5),true);
    assert.equal(dentro(10.23,2,7.5),false,'dos puntos en la misma celda, a lados opuestos del borde');
    assert.equal(dentro(13.8,2,10.4),false,'fuera del triángulo pero dentro de su caja');
    assert.equal(dentro(12.24,5.9,7.25),true);
    assert.equal(dentro(12.24,6.1,7.25),false);
    assert.equal(dentro(100,-4,100),true);
    assert.equal(dentro(100,4,100),false);
  } finally {clima.dispose();}
});

test('una sola malla instanciada cubre la calle y recorta las gotas contra el techo vecino', () => {
  const escena = new T.Scene(), campus = new T.Group();
  escena.add(campus);
  const techo = new T.Mesh(new T.BoxGeometry(9,.2,24),new T.MeshBasicMaterial());
  techo.name = 'Marquesina'; techo.position.set(4.5,6,0); campus.add(techo);
  const clima = crearPrecipitacion(escena,campus);
  const vista = new T.Vector3(-.1,3,0);
  const lluvia = escena.getObjectByName('Precipitación del campus');
  try {
    assert.equal(clima.enInterior(vista),false);
    assert.equal(clima.actualizar(vista,1000,1,'ultra',false,false),true);
    assert.equal(lluvia.geometry.instanceCount,400);
    assert.equal(lluvia.geometry.isInstancedBufferGeometry,true);
    assert.equal(lluvia.isLineSegments,true);
    assert.equal(lluvia.geometry.groups.length,0);
    assert.equal(escena.children.filter(o => o.isLineSegments).length,1);
    const techos = lluvia.geometry.getAttribute('techo');
    const semillas = lluvia.geometry.getAttribute('inicio');
    let aCubierto = 0;
    for (let i = 0; i < lluvia.geometry.instanceCount; i++) {
      const x = lluvia.position.x+(semillas.getX(i)-.5)*18;
      if (x >= 0 && x <= 9) {
        assert.ok(Math.abs(techos.getX(i)-6.1)<.001);
        aCubierto++;
      } else assert.ok(techos.getX(i)<0);
    }
    assert.ok(aCubierto>0 && aCubierto<400);
    const revision = techos.version;
    clima.actualizar(vista,1016,1,'medio',false,false);
    assert.equal(lluvia.geometry.instanceCount,120);
    assert.equal(techos.version,revision,'una cámara quieta conserva la máscara');
    const centrada = techos.array.slice();
    clima.actualizar(new T.Vector3(-.75,3,0),1020,1,'medio',false,false);
    for (let i=0; i<120; i++) {
      const x=(semillas.getX(i)-.5)*18;
      if (Math.abs(x)<7) assert.equal(techos.getX(i),centrada[i],'la columna conserva su ubicación al caminar');
    }
    clima.actualizar(new T.Vector3(30,3,0),1032,1,'alto',false,false);
    assert.equal(lluvia.geometry.instanceCount,240);
    assert.ok(techos.getX(0)<0);
    const tiempo = lluvia.material.uniforms.tiempo.value;
    assert.equal(clima.actualizar(vista,1050,1,'boost',false,false),true,'se invalida una vez para ocultar la lluvia');
    for (const [nivel,interior,reducir] of [['bajo',false,false],['ultra',false,true],['ultra',true,false]]) {
      assert.equal(clima.actualizar(vista,2000,1,nivel,interior,reducir),false);
      assert.equal(lluvia.visible,false);
      assert.equal(lluvia.material.uniforms.tiempo.value,tiempo);
    }
  } finally {clima.dispose();}
  assert.equal(escena.getObjectByName('Precipitación del campus'),undefined);
});

test('el campus real protege C-100, la lona del comedor, las aulas, el vestíbulo B y los dos sótanos', async () => {
  const {escena,campus} = await import('./fixtures/campus-integrado.mjs');
  const clima = crearPrecipitacion(escena,campus);
  try {
    for (const [nombre,x,y,z] of [
      ['Cafetería C-100',-25,3.6,18], ['Lona del comedor',-45,3,19],
      ['Torre A, aula superior',30,44,0], ['Torre B, vestíbulo',1,2,7],
      ['Torre C, aula superior',-25,44,18],
      ['Sótano -1',60,-1.4,12], ['Sótano -2',60,-5,12],
    ]) assert.equal(clima.enInterior({x,y,z}),true,nombre);
    for (const [nombre,x,y,z] of [
      ['Patio abierto B–C',-12,3,0], ['Jardín abierto',-11,3,-20],
      ['Sobre la lona',-45,8,19], ['Andén exterior',65,3,24],
      ['Sobre las torres',30,75,0],
    ]) assert.equal(clima.enInterior({x,y,z}),false,nombre);
  } finally {clima.dispose();}
});
