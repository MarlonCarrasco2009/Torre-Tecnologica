const {DatabaseSync}=require('node:sqlite');
const {createHash}=require('node:crypto');
const fs=require('node:fs/promises');
const path=require('node:path');
const error=(status,message)=>Object.assign(new Error(message),{status});
const correoClave=correo=>correo.trim().normalize('NFKC').toLowerCase();
const huella=token=>createHash('sha256').update(token).digest('hex');

async function abrirBase(dataDir){
  await fs.mkdir(dataDir,{recursive:true,mode:0o700});
  const db=new DatabaseSync(path.join(dataDir,'campus.sqlite'),{timeout:5000});
  let cerrada=false;
  const cerrar=()=>{if(!cerrada){db.close();cerrada=true;}};
  try{
    const version=db.prepare('PRAGMA user_version').get().user_version;
    if(version>2)throw Error('La base de datos requiere una versión más reciente del servidor.');
    db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;
      CREATE TABLE IF NOT EXISTS usuarios (
        id TEXT PRIMARY KEY NOT NULL,
        usuario TEXT NOT NULL,
        clave TEXT NOT NULL UNIQUE,
        correo TEXT NOT NULL,
        correo_clave TEXT NOT NULL UNIQUE,
        salt TEXT NOT NULL CHECK(length(salt)=32),
        hash TEXT NOT NULL CHECK(length(hash)=128),
        kdf TEXT NOT NULL CHECK(kdf='scrypt-N32768-r8-p1'),
        personaje TEXT CHECK(personaje IN ('hombre','mujer')),
        creado_en INTEGER NOT NULL
      ) STRICT;
      CREATE TABLE IF NOT EXISTS sesiones (
        token_hash TEXT PRIMARY KEY NOT NULL CHECK(length(token_hash)=64),
        uid TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
        expira INTEGER NOT NULL
      ) STRICT;
      CREATE INDEX IF NOT EXISTS sesiones_expira ON sesiones(expira);
      CREATE TABLE IF NOT EXISTS migraciones (nombre TEXT PRIMARY KEY, aplicada_en INTEGER NOT NULL) STRICT;
      BEGIN IMMEDIATE;`);
    if(!db.prepare('PRAGMA table_info(usuarios)').all().some(c=>c.name==='uniforme')){
      db.exec("ALTER TABLE usuarios ADD COLUMN uniforme TEXT NOT NULL DEFAULT 'polo' CHECK(uniforme IN ('polo','traje'))");
    }
    db.exec('PRAGMA user_version=2; COMMIT');
    db.exec(`CREATE TABLE IF NOT EXISTS chat_bloqueos (
      uid TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
      objetivo TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
      PRIMARY KEY(uid,objetivo)
    ) STRICT;`);
    const guardarBloqueo=db.prepare('INSERT OR IGNORE INTO chat_bloqueos VALUES (?,?)');
    const borrarBloqueo=db.prepare('DELETE FROM chat_bloqueos WHERE uid=? AND objetivo=?');
    const listaBloqueos=db.prepare('SELECT u.id,u.usuario FROM chat_bloqueos b JOIN usuarios u ON u.id=b.objetivo WHERE b.uid=? ORDER BY u.usuario');
    const porClave=db.prepare('SELECT * FROM usuarios WHERE clave=?');
    const porId=db.prepare('SELECT * FROM usuarios WHERE id=?');
    const porCorreo=db.prepare('SELECT id FROM usuarios WHERE correo_clave=?');
    const insertar=db.prepare('INSERT INTO usuarios (id,usuario,clave,correo,correo_clave,salt,hash,kdf,personaje,creado_en) VALUES (?,?,?,?,?,?,?,?,?,?)');
    function crearUsuario(u){
      try{insertar.run(u.id,u.usuario,u.clave,u.correo.trim(),correoClave(u.correo),u.salt,u.hash,u.kdf,u.personaje??null,Date.now());}
      catch(e){
        if(porClave.get(u.clave))throw error(409,'Ese usuario ya está registrado.');
        if(porCorreo.get(correoClave(u.correo)))throw error(409,'Ese correo ya está registrado. Inicia sesión con tu cuenta.');
        throw e;
      }
      return porId.get(u.id);
    }
    // Importación única y atómica: se mantiene el archivo previo como respaldo.
    if(!db.prepare('SELECT 1 FROM migraciones WHERE nombre=?').get('usuarios-json-v1')){
      let anteriores=[];
      try{anteriores=JSON.parse(await fs.readFile(path.join(dataDir,'usuarios.json'),'utf8'));}
      catch(e){if(e.code!=='ENOENT')throw Error('No se pudo migrar usuarios.json; el archivo original se conserva.',{cause:e});}
      if(!Array.isArray(anteriores))throw Error('Formato inválido al migrar usuarios.json.');
      db.exec('BEGIN IMMEDIATE');
      try{
        for(const u of anteriores){
          if(!u||!['id','usuario','clave','correo'].every(k=>typeof u[k]==='string'&&u[k].trim())||
            !/^[0-9a-f]{32}$/i.test(u.salt)||!/^[0-9a-f]{128}$/i.test(u.hash)||
            u.kdf!=='scrypt-N32768-r8-p1'||![null,undefined,'hombre','mujer'].includes(u.personaje))
            throw Error('Cuenta inválida al migrar usuarios.json; se conserva el archivo original.');
          crearUsuario(u);
        }
        db.prepare('INSERT INTO migraciones VALUES (?,?)').run('usuarios-json-v1',Date.now());
        db.exec('COMMIT');
      }catch(e){db.exec('ROLLBACK');throw e;}
    }
    const personaje=db.prepare('UPDATE usuarios SET personaje=?, uniforme=? WHERE id=?');
    const guardarSesion=db.prepare('INSERT INTO sesiones (token_hash,uid,expira) VALUES (?,?,?)');
    const buscarSesion=db.prepare('SELECT uid,expira FROM sesiones WHERE token_hash=? AND expira>?');
    const quitarSesion=db.prepare('DELETE FROM sesiones WHERE token_hash=?');
    const limpiar=db.prepare('DELETE FROM sesiones WHERE expira<=?');
    limpiar.run(Date.now());
    return {
      bloqueadosChat:uid=>listaBloqueos.all(uid),
      bloquearChat:(uid,objetivo,valor)=>(valor?guardarBloqueo:borrarBloqueo).run(uid,objetivo),
      porClave:clave=>porClave.get(clave),porId:id=>porId.get(id),crearUsuario,
      elegirPersonaje(id,tipo,uniforme='polo'){
        if(!['hombre','mujer'].includes(tipo))throw error(400,'Selecciona Hombre o Mujer.');
        if(!['polo','traje'].includes(uniforme))throw error(400,'Selecciona Polo o Traje.');
        if(!personaje.run(tipo,uniforme,id).changes)throw error(401,'La cuenta ya no está disponible.');
        return porId.get(id);
      },
      crearSesion:(token,uid,expira)=>guardarSesion.run(huella(token),uid,expira),
      sesion:token=>typeof token==='string'&&/^[0-9a-f]{64}$/.test(token)?buscarSesion.get(huella(token),Date.now()):undefined,
      cerrarSesion:token=>quitarSesion.run(huella(token)),
      limpiarSesiones:()=>limpiar.run(Date.now()),cerrar
    };
  }catch(e){cerrar();throw e;}
}
module.exports={abrirBase};
