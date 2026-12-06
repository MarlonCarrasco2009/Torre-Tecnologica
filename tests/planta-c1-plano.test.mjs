import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
const root=new URL('../',import.meta.url);
registerHooks({resolve(s,c,next){if(s==='three')return {url:new URL('vendor/three.core.js',root).href,shortCircuit:true};if(s.startsWith('three/addons/'))return {url:new URL('vendor/'+s.split('/').at(-1),root).href,shortCircuit:true};return next(s,c);}});
const ctx=new Proxy({}, {get:()=>()=>{}});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const T=await import('../vendor/three.core.js');
const {crearServiciosC1}=await import('../js/planta-c1/servicios.js');
const {crearTecnicosC1}=await import('../js/planta-c1/tecnicos.js');
const g=new T.Group();crearServiciosC1(g);crearTecnicosC1(g);g.updateMatrixWorld(true);
const habitaciones=[];g.traverse(o=>{if(o.userData.ambienteC1)habitaciones.push(o.userData.ambienteC1);});
const cuarto=id=>{const r=habitaciones.find(r=>r.id===id);assert(r,id);return r;};
for(const id of ['calentadores','limpieza','tecnico','duchas-mujeres','duchas-hombres'])cuarto(id);
assert(habitaciones.every(r=>r.z0>=cuarto('pasadizo').z0),'La zona posterior al pasadizo queda libre de recintos');
for(const id of ['limpieza','calentadores','tecnico'])assert(cuarto(id).z0>=cuarto('pasadizo').z1,'Los servicios quedan antes del paso transversal');
assert(cuarto('vestibulo-sshh').x1-cuarto('vestibulo-sshh').x0>=5.5,'Vestíbulo rectangular con espacio de aproximación');
for(let i=0;i<habitaciones.length;i++)for(let j=i+1;j<habitaciones.length;j++){
  const a=habitaciones[i],b=habitaciones[j];
  assert(Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0)<1e-6||Math.min(a.z1,b.z1)-Math.max(a.z0,b.z0)<1e-6,`${a.id} se solapa con ${b.id}`);
}
console.log('C1: orden del plano, recintos sin solapes y ambientes reales: OK');
