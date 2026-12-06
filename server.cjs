// Servidor sin dependencias externas: cuentas, sesiones y sala compartida.
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const {randomBytes,scrypt:derive,timingSafeEqual}=require('node:crypto');
const {promisify}=require('node:util');
const {crearChat}=require('./server/chat.cjs');
const {abrirBase}=require('./server/database.cjs');
const scrypt=promisify(derive);
const PUBLIC_ROOT=__dirname;
const tipos={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.glb':'model/gltf-binary'};
const fallo=(status,message)=>Object.assign(new Error(message),{status});
async function crearServidor({dataDir=path.join(__dirname,'.data'),secureCookies=false,relojElevadores=Date.now}={}){
  const {validarRegistro,normalizarUsuario,personajes}=await import('./js/acceso/validacion.js');
  const {crearConfiguracionSala}=await import('./js/compartido/ambiente.js');
  const ambiente=crearConfiguracionSala(Date.now(),randomBytes(4).readUInt32LE());
  const base=await abrirBase(dataDir);
  const chat=crearChat({base,...await import('./js/compartido/chat.js')});
  const participantes=new Map(),puertas=new Map(),intentos=new Map();
  const {crearControlElevadores}=await import('./server/control-elevadores.mjs');
  const controlElevadores=crearControlElevadores(participantes,relojElevadores);
  const publicar=u=>({id:u.id,usuario:u.usuario,personaje:u.personaje??null,uniforme:u.uniforme});
  function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
  function cookie(res,valor,edad=43200){res.setHeader('Set-Cookie',`senati_session=${valor}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${edad}${secureCookies?'; Secure':''}`);}
  function sesion(req){
    const token=String(req.headers.cookie??'').split(';').map(s=>s.trim()).find(s=>s.startsWith('senati_session='))?.slice(15);
    const s=base.sesion(token);
    if(!s||s.expira<Date.now())throw fallo(401,'Tu sesión ha terminado. Vuelve a iniciar sesión.');
    return {...s,token};
  }
  function nuevaSesion(req,res,u){
    try{const anterior=sesion(req);cerrarSesion(anterior.token);}catch{}
    const token=randomBytes(32).toString('hex');base.crearSesion(token,u.id,Date.now()+43200000);cookie(res,token);
  }
  function quitar(id){const p=participantes.get(id);if(!p)return;chat.salir(p);controlElevadores.quitar(id);participantes.delete(id);for(const res of p.streams)res.end();}
  function cerrarSesion(token){base.cerrarSesion(token);for(const [id,p] of participantes)if(p.token===token)quitar(id);}
  function limitar(req){
    const clave=req.socket.remoteAddress,ahora=Date.now();let i=intentos.get(clave);
    if(!i||ahora>i.fin){i={n:0,fin:ahora+60000};intentos.set(clave,i);}
    if(++i.n>25)throw fallo(429,'Demasiados intentos. Espera un minuto y vuelve a intentarlo.');
  }
  async function cuerpo(req){
    if(!req.headers['content-type']?.startsWith('application/json'))throw fallo(415,'Se requiere JSON.');
    let size=0;const partes=[];for await(const parte of req){size+=parte.length;if(size>8192)throw fallo(413,'Solicitud demasiado grande.');partes.push(parte);}
    try{return JSON.parse(Buffer.concat(partes).toString());}catch{throw fallo(400,'Solicitud no válida.');}
  }
  const vistaMundo=()=>({jugadores:[...participantes.values()].filter(p=>p.modo==='multijugador'&&p.estado).map(p=>({id:p.id,usuario:p.usuario,personaje:p.personaje,uniforme:p.uniforme,...p.estado})),puertas:Object.fromEntries(puertas)});
  const enviar=(res,tipo,data)=>{if(!res.destroyed&&!res.writableEnded&&res.writableLength<131072)res.write(`event: ${tipo}\ndata: ${JSON.stringify(data)}\n\n`);else res.destroy();};
  const server=http.createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');
    try{
      const url=new URL(req.url,'http://localhost'),ruta=url.pathname;
      if(ruta.startsWith('/api/')){
        if(req.headers.origin&&req.headers.origin!==`http${secureCookies?'s':''}://${req.headers.host}`)throw fallo(403,'Origen no permitido.');
        if(req.headers['sec-fetch-site']==='cross-site')throw fallo(403,'Origen no permitido.');
        if(ruta==='/api/capabilities'&&req.method==='GET')return json(res,200,{servidor:true,baseDatos:'sqlite',multijugador:true,maxJugadores:12});
        if(ruta==='/api/session'&&req.method==='GET'){
          try{const s=sesion(req);return json(res,200,{usuario:publicar(base.porId(s.uid))});}catch(e){if(e.status===401)return json(res,200,{usuario:null});throw e;}
        }
        if(ruta==='/api/world/events'&&req.method==='GET'){
          const s=sesion(req),p=participantes.get(url.searchParams.get('id'));
          if(!p||p.token!==s.token)throw fallo(403,'Participante no válido.');
          if(p.streams.size>=2)throw fallo(409,'La conexión ya está abierta.');
          res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});
          res.write(': conectado\n\n');p.streams.add(res);p.visto=Date.now();enviar(res,'mundo',{...vistaMundo(),...controlElevadores.delta(res)});
          chat.conectar(p,res,req.headers['last-event-id']||url.searchParams.get('chatDesde'));
          res.on('close',()=>{p.streams.delete(res);p.visto=Date.now();});return;
        }
        if(req.method!=='POST')throw fallo(404,'Ruta no encontrada.');
        if(ruta==='/api/register'||ruta==='/api/login')limitar(req);
        const datos=await cuerpo(req);
        if(!datos||typeof datos!=='object'||Array.isArray(datos))throw fallo(400,'Solicitud no válida.');
        if(ruta==='/api/register'){
          const error=validarRegistro(datos);if(error)throw fallo(400,error);
          const salt=randomBytes(16).toString('hex');
          const hash=(await scrypt(datos.contrasena,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024})).toString('hex');
          const u=base.crearUsuario({id:randomBytes(16).toString('hex'),usuario:datos.usuario.trim().normalize('NFKC'),clave:normalizarUsuario(datos.usuario),correo:datos.correo.trim(),salt,hash,kdf:'scrypt-N32768-r8-p1',personaje:null});
          nuevaSesion(req,res,u);return json(res,201,{usuario:publicar(u)});
        }
        if(ruta==='/api/login'){
          if(typeof datos.contrasena!=='string'||!datos.contrasena||datos.contrasena.length>128||typeof datos.usuario!=='string'||!datos.usuario.trim()||datos.usuario.length>24)throw fallo(400,'Introduce usuario y contraseña.');
          const u=base.porClave(normalizarUsuario(datos.usuario));
          const hash=await scrypt(datos.contrasena,u?.salt??'00000000000000000000000000000000',64,{N:32768,r:8,p:1,maxmem:64*1024*1024});
          if(!u||!timingSafeEqual(hash,Buffer.from(u.hash,'hex')))throw fallo(401,'Usuario o contraseña incorrectos.');
          nuevaSesion(req,res,u);return json(res,200,{usuario:publicar(u)});
        }
        const s=sesion(req),u=base.porId(s.uid);
        if(ruta==='/api/logout'){cerrarSesion(s.token);cookie(res,'',0);return json(res,200,{ok:true});}
        if(ruta==='/api/character'){
          if(!personajes.includes(datos.personaje))throw fallo(400,'Selecciona Hombre o Mujer.');
          const perfil=base.elegirPersonaje(u.id,datos.personaje,datos.uniforme);return json(res,200,{usuario:publicar(perfil)});
        }
        if(ruta==='/api/world/join'){
          if(!u.personaje)throw fallo(409,'Elige un personaje antes de entrar.');
          if(!['multijugador','espectador'].includes(datos.modo))throw fallo(400,'Modo no válido.');
          if([...participantes.values()].filter(p=>p.token===s.token).length>=2)throw fallo(409,'Ya tienes dos conexiones abiertas.');
          if(participantes.size>=20||(datos.modo==='multijugador'&&[...participantes.values()].filter(p=>p.modo==='multijugador').length>=12))throw fallo(409,'La sala está llena. Intenta más tarde.');
          const id=randomBytes(16).toString('hex');participantes.set(id,{id,token:s.token,usuario:u.usuario,personaje:u.personaje,uniforme:u.uniforme,modo:datos.modo,estado:null,streams:new Set(),visto:Date.now(),ultimaActualizacion:0});chat.entrar(participantes.get(id),u.id);return json(res,201,{elevadores:controlElevadores.vista(),id,ambiente,horaServidor:Date.now()});
        }
        const p=participantes.get(datos.id);if(!p||p.token!==s.token)throw fallo(403,'Participante no válido.');
        p.visto=Date.now();
        if(ruta==='/api/world/reloj'){
          if(p.horaConsultada&&Date.now()-p.horaConsultada<30000)throw fallo(429,'El reloj ya está sincronizado.');
          p.horaConsultada=Date.now();return json(res,200,{horaServidor:Date.now()});
        }
        if(ruta==='/api/world/leave'){quitar(p.id);return json(res,200,{ok:true});}
        if(p.modo!=='multijugador')throw fallo(403,'El espectador solo puede observar.');
        if(ruta==='/api/world/chat')return json(res,200,{id:chat.escribir(p,datos.texto)});
        if(ruta==='/api/world/chat/bloqueo')return json(res,200,{bloqueados:chat.bloquear(p,datos.objetivo,datos.bloqueado)});
        if(ruta==='/api/world/elevador')return json(res,200,controlElevadores.actuar(p,datos));
        if(ruta==='/api/world/state'){
          const e=datos.estado;
          if(!e||!['x','y','z','giro','velocidad','saludo'].every(k=>Number.isFinite(e[k]))||Math.abs(e.x)>1000||Math.abs(e.z)>1000||e.y< -50||e.y>2000||Math.abs(e.giro)>1e6||e.velocidad<0||e.velocidad>12||e.saludo<0||e.saludo>1e9)throw fallo(400,'Posición no válida.');
          if(Date.now()-p.ultimaActualizacion<40)throw fallo(429,'Actualización demasiado frecuente.');
          p.ultimaActualizacion=Date.now();p.estado={x:e.x,y:e.y,z:e.z,giro:e.giro,velocidad:e.velocidad,saludo:e.saludo,enAire:!!e.enAire,visible:!!e.visible};return json(res,200,{ok:true});
        }
        if(ruta==='/api/world/door'){
          if(!/^puerta-\d{1,5}$/.test(datos.puerta)||Number(datos.puerta.slice(7))>10000||typeof datos.abierta!=='boolean')throw fallo(400,'Puerta no válida.');
          puertas.set(datos.puerta,datos.abierta);return json(res,200,{ok:true});
        }
        throw fallo(404,'Ruta no encontrada.');
      }
      if(!['GET','HEAD'].includes(req.method))throw fallo(405,'Método no permitido.');
      let decoded;try{decoded=decodeURIComponent(ruta);}catch{throw fallo(400,'Ruta no válida.');}
      if(!/^\/(?:index\.html)?$/.test(decoded)&&!/^\/(?:js|css|vendor|assets)\//.test(decoded))throw fallo(404,'No encontrado.');
      const archivoPublico=path.resolve(PUBLIC_ROOT,'.'+(decoded==='/'?'/index.html':decoded));
      const real=await fs.realpath(archivoPublico);
      if(!real.startsWith(PUBLIC_ROOT+path.sep)||real.split(path.sep).some(p=>p.startsWith('.')))throw fallo(403,'No permitido.');
      const bytes=await fs.readFile(real);res.writeHead(200,{'Content-Type':tipos[path.extname(real)]??'application/octet-stream','Cache-Control':'no-cache'});res.end(req.method==='HEAD'?undefined:bytes);
    }catch(e){if(!res.headersSent)json(res,e.status??(e.code==='ENOENT'?404:500),{error:e.status?e.message:e.code==='ENOENT'?'No encontrado.':'No se pudo completar la solicitud.'});else res.end();}
  });
  server.requestTimeout=15000;server.headersTimeout=10000;
  let ultimaLimpieza=0;
  const reloj=setInterval(()=>{
    const ahora=Date.now();
    if(ahora-ultimaLimpieza>60000){
      for(const [id,p] of participantes)if(!base.sesion(p.token))quitar(id);
      chat.limpiar();base.limpiarSesiones();ultimaLimpieza=ahora;
    }
    for(const [id,p] of participantes)if(!p.streams.size&&ahora-p.visto>15000)quitar(id);
    for(const [ip,i] of intentos)if(i.fin<ahora)intentos.delete(ip);
    if(!participantes.size)return;
    controlElevadores.avanzar();
    const mundo=vistaMundo();for(const p of participantes.values())for(const res of p.streams)enviar(res,'mundo',Object.assign({},mundo,controlElevadores.delta(res)));
  },100);reloj.unref();
  server.on('close',()=>{clearInterval(reloj);base.cerrar();});
  return {server,cerrar:async()=>{clearInterval(reloj);for(const id of [...participantes.keys()])quitar(id);if(server.listening)await new Promise(r=>server.close(r));else base.cerrar();}};
}
module.exports={crearServidor};
if(require.main===module)crearServidor({dataDir:process.env.DATA_DIR,secureCookies:process.env.SECURE_COOKIES==='1'}).then(({server,cerrar})=>{
  const host=process.env.HOST??'127.0.0.1',port=Number(process.env.PORT??5500);
  server.listen(port,host,()=>console.log(`SENATI 3D listo en http://${host}:${port}`));
  server.on('error',e=>{console.error(e.code==='EADDRINUSE'?`El puerto ${port} está ocupado. Cambia PORT o detén el servidor anterior.`:e.message);cerrar().finally(()=>process.exitCode=1);});
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>cerrar().then(()=>process.exit(0)));
}).catch(e=>{console.error('No se pudo iniciar el servidor:',e.message);process.exitCode=1;});
