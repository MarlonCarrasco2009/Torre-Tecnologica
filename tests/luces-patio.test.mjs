import test from 'node:test';
import assert from 'node:assert/strict';
import {THREE as T,mod} from './fixtures/entorno-three.mjs';
import {campus,escena} from './fixtures/campus-integrado.mjs';
const {instalarPlafones}=await mod('plafones');
const {recogerLucesPatio,difusorPatio}=await mod('luces-patio');
const {crearLotesEstaticos}=await mod('lotes-estaticos');
const {luzHora}=await mod('compartido/ambiente');

test('Las luces existentes en acceso, terraza y jardineras se encienden gradualmente al anochecer',()=>{
  const patio=recogerLucesPatio(campus),tipos=new Set(patio.puntos.map(p=>p.patio));
  assert.deepEqual(tipos,new Set(['aplique','baliza','proyector']));
  const materiales=new Set();
  campus.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material))if(m.userData.emisorPatio)materiales.add(m);});
  const actualizar=instalarPlafones(campus,escena),camara=new T.PerspectiveCamera();
  const punto=patio.puntos.find(p=>p.patio==='proyector');camara.position.copy(punto.pos);
  const locales=escena.children.filter(o=>o.isSpotLight);assert.equal(locales.length,4);
  const minimos=[];
  for(const hora of [12,18,23,6,12]){
    actualizar(camara,luzHora(hora).noche);
    minimos.push(Math.min(...[...materiales].map(m=>m.emissiveIntensity)));
    if(hora===23){
      assert.ok(locales.some(l=>l.intensity>0&&l.position.distanceTo(punto.pos)<.01));
      assert.ok(locales.every(l=>!l.castShadow));
    }
  }
  assert.equal(minimos[0],0);assert.ok(minimos[1]>0&&minimos[1]<minimos[2]);
  assert.ok(Math.abs(minimos[1]-minimos[3])<1e-8);assert.equal(minimos[4],0);
});
test('La iluminación del patio funciona también con la geometría agrupada de la maqueta',()=>{
  const grupo=new T.Group(),material=difusorPatio('baliza','#e6dfca','#ffe8bd');
  const geo=new T.BoxGeometry(.11,.1,.11);
  for(let i=0;i<3;i++){const m=new T.Mesh(geo,material);m.position.x=i;grupo.add(m);}
  const patio=recogerLucesPatio(grupo),lotes=crearLotesEstaticos(grupo);
  lotes.mostrar();const visibles=grupo.children.filter(m=>m.visible);
  assert.equal(visibles.length,1);patio.actualizar(1);
  assert.equal(visibles[0].material.emissiveIntensity,2.4);
  patio.actualizar(0);assert.equal(visibles[0].material.emissiveIntensity,0);lotes.restaurar();
});
