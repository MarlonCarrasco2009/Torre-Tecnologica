import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {DatabaseSync} from 'node:sqlite';
const require=createRequire(import.meta.url);
const abrir=async dir=>require('../server/database.cjs').abrirBase(dir);
const usuario=(id='a',nombre='Alumno_A')=>({id,usuario:nombre,clave:nombre.toLowerCase(),correo:nombre+'@example.test',salt:'ab'.repeat(16),hash:'cd'.repeat(64),kdf:'scrypt-N32768-r8-p1',personaje:'mujer'});
async function carpeta(){return mkdtemp(path.join(tmpdir(),'senati-db-'));}

test('SQLite conserva perfiles, protege secretos, impide duplicados y persiste sesiones',async t=>{
  const dir=await carpeta();let base=await abrir(dir);t.after(async()=>{base.cerrar();await rm(dir,{recursive:true,force:true});});
  base.crearUsuario(usuario());
  assert.throws(()=>base.crearUsuario(usuario('b')),{status:409});
  assert.throws(()=>base.crearUsuario({...usuario('c','Alumno_C'),correo:' ALUMNO_A@EXAMPLE.TEST '}),{status:409});
  assert.equal(base.porClave('alumno_a').personaje,'mujer');base.elegirPersonaje('a','hombre');
  const token='ff'.repeat(32),expira=Date.now()+100000;
  base.crearSesion(token,'a',expira);base.cerrar();base=await abrir(dir);
  assert.equal(base.porId('a').personaje,'hombre');assert.equal(base.sesion(token).uid,'a');
  const db=new DatabaseSync(path.join(dir,'campus.sqlite'),{readOnly:true});
  assert.equal(db.prepare('select count(*) as n from usuarios').get().n,1);
  const s=db.prepare('select * from sesiones').get();assert(!Object.values(s).includes(token));
  assert.equal(s.token_hash.length,64);db.close();
  base.crearSesion('ee'.repeat(32),'a',Date.now()-1);assert.equal(base.sesion('ee'.repeat(32)),undefined);
  base.cerrarSesion(token);assert.equal(base.sesion(token),undefined);
});

test('Migración JSON es transaccional, conserva identificadores y solo se ejecuta una vez',async t=>{
  const dir=await carpeta(),archivo=path.join(dir,'usuarios.json'),contenido=JSON.stringify([usuario()]);
  await writeFile(archivo,contenido);let base=await abrir(dir);t.after(async()=>{base.cerrar();await rm(dir,{recursive:true,force:true});});
  assert.equal(base.porId('a').hash,usuario().hash);assert.equal(base.porId('a').personaje,'mujer');
  assert.equal(await readFile(archivo,'utf8'),contenido);base.elegirPersonaje('a','hombre');base.cerrar();
  base=await abrir(dir);assert.equal(base.porId('a').personaje,'hombre');
  assert.equal(base.porClave('alumno_a').id,'a');
});

test('Un JSON inválido no se descarta ni deja una migración parcial',async t=>{
  const dir=await carpeta(),archivo=path.join(dir,'usuarios.json');t.after(()=>rm(dir,{recursive:true,force:true}));
  await writeFile(archivo,JSON.stringify([usuario(),{...usuario('b','Alumno_B'),hash:'invalido'}]));
  await assert.rejects(()=>abrir(dir),/migrar|inválid/i);
  await writeFile(archivo,JSON.stringify([usuario()]));const base=await abrir(dir);
  assert.equal(base.porId('a').id,'a');assert.equal(base.porId('b'),undefined);base.cerrar();
});
