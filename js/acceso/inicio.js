import {crearCuentas} from './cuentas.js';
import {crearVistaPersonaje} from './vista-personaje.js';
const root=document.getElementById('acceso'),app=document.querySelector('.app');
const icono=(tipo)=>tipo==='solitario'?'<circle cx="16" cy="9" r="4"/><path d="M7 28v-5a9 9 0 0 1 18 0v5M16 19v9"/>':tipo==='multijugador'?'<circle cx="12" cy="10" r="4"/><path d="M3 28v-5a9 9 0 0 1 18 0v5M22 6a4 4 0 0 1 0 8m3 4a8 8 0 0 1 4 7v3"/>':'<path d="M2 16s5-9 14-9 14 9 14 9-5 9-14 9S2 16 2 16Z"/><circle cx="16" cy="16" r="4"/>';
root.innerHTML=`
  <header class="access-header"><div class="access-brand"><span class="access-emblem" aria-hidden="true">S</span><span>SENATI<small>CAMPUS VIRTUAL / 3D</small></span></div><span class="access-signal" id="access-network">Conectando</span></header>
  <main class="access-shell">
    <section class="access-intro" aria-label="Bienvenida al campus">
      <p class="access-kicker">EXPLORA. CONECTA. DESCUBRE.</p><h1>Tu campus.<br>Una nueva<br><span>perspectiva.</span></h1>
      <p>Recorre las Torres Tecnológicas, encuentra a otros estudiantes y descubre cada espacio a tu ritmo.</p>
      <svg class="campus-wire" viewBox="0 0 450 205" fill="none" aria-hidden="true"><defs><linearGradient id="wire" x1="30" y1="30" x2="420" y2="200" gradientUnits="userSpaceOnUse"><stop stop-color="#72f1ec"/><stop offset="1" stop-color="#7d73d5"/></linearGradient></defs><g stroke="url(#wire)" stroke-width=".7"><path d="m18 163 167-85 240 88-163 35Z" opacity=".5"/><path d="m60 137 0-84 44-20 47 17v86l-45 22Z M60 53l46 18 45-21M106 71v87M60 74l46 18 45-21M60 95l46 18 45-21M60 116l46 18 45-21M83 43v105M128 42v105"/><path d="M176 141V35l42-20 48 18v110l-44 22Z M176 35l46 19 44-21M222 54v111M176 57l46 19 44-21M176 79l46 19 44-21M176 101l46 19 44-21M176 123l46 19 44-21M198 25v126M244 24v129"/><path d="M295 158V77l38-18 46 17v83l-40 19Z M295 77l44 18 40-19M339 95v83M295 99l44 18 40-19M295 121l44 18 40-19M295 143l44 18 40-19M316 67v100M359 68v100"/><path d="m151 113 25 10m90-4 29 11m-172 46 59-30m70 37 56-28" opacity=".7"/></g><g fill="#72f1ec"><circle cx="18" cy="163" r="2"/><circle cx="425" cy="166" r="2"/><circle cx="218" cy="15" r="2"/></g></svg>
      <div class="access-coordinates"><span><strong>03</strong>TORRES</span><span><strong>11</strong>NIVELES</span><span><strong>∞</strong>POR DESCUBRIR</span></div>
    </section>
    <section class="access-card" aria-label="Acceso al simulador">
      <ol class="access-steps"><li data-paso="acceso" aria-current="step"><b>01</b> Acceso</li><li data-paso="personaje"><b>02</b> Personaje</li><li data-paso="modos"><b>03</b> Modo</li></ol>
      <section class="access-panel" id="panel-login"><h2 tabindex="-1">Bienvenido de nuevo</h2><p class="access-subtitle">Tu próxima visita al campus empieza aquí.</p>
        <form id="form-login" novalidate><label class="access-field">Usuario<input name="usuario" autocomplete="username" placeholder="Tu nombre de usuario" required maxlength="24"></label><label class="access-field">Contraseña<input name="contrasena" type="password" autocomplete="current-password" placeholder="Tu contraseña" required maxlength="128"></label><button class="access-primary" type="submit">Iniciar sesión <span aria-hidden="true">↗</span></button></form>
        <p class="access-alternative">¿Es tu primera visita? <button class="access-link" type="button" id="crear-cuenta">Crear cuenta</button></p>
        <p class="access-note" id="access-storage">Preparando tu acceso…</p>
      </section>
      <section class="access-panel" id="panel-registro" hidden><h2 tabindex="-1">Tu lugar en el campus</h2><p class="access-subtitle">Crea una cuenta y prepara tu personaje.</p>
        <form id="form-registro" novalidate><label class="access-field">Usuario<input name="usuario" autocomplete="username" placeholder="Elige un nombre único" required minlength="3" maxlength="24"></label><label class="access-field">Correo electrónico<input name="correo" type="email" autocomplete="email" placeholder="nombre@correo.com" required maxlength="254"></label><label class="access-field">Contraseña<input name="contrasena" type="password" autocomplete="new-password" placeholder="Al menos 8 caracteres" required minlength="8" maxlength="128"><small>Entre 8 y 128 caracteres.</small></label><label class="access-field">Confirmar contraseña<input name="confirmar" type="password" autocomplete="new-password" placeholder="Repite tu contraseña" required maxlength="128"></label><button class="access-primary" type="submit">Crear mi cuenta <span aria-hidden="true">↗</span></button></form>
        <p class="access-alternative">¿Ya tienes cuenta? <button class="access-link" type="button" id="volver-login">Iniciar sesión</button></p>
      </section>
      <section class="access-panel" id="panel-personaje" hidden><h2 tabindex="-1">Este eres tú</h2><p class="access-subtitle">Elige tu personaje y su uniforme SENATI.</p><div class="character-preview" id="character-preview"></div><div class="character-choices" role="group" aria-label="Elegir personaje"><button class="character-choice" data-personaje="hombre" aria-pressed="true">Hombre</button><button class="character-choice" data-personaje="mujer" aria-pressed="false">Mujer</button></div><div class="character-choices" role="group" aria-label="Elegir uniforme"><button class="character-choice" data-uniforme="polo" aria-pressed="true">Polo</button><button class="character-choice" data-uniforme="traje" aria-pressed="false">Traje</button></div><button class="access-primary" id="guardar-personaje">Guardar y continuar <span aria-hidden="true">→</span></button><p class="access-alternative"><button class="access-link" data-cerrar>Salir de esta cuenta</button></p></section>
      <section class="access-panel" id="panel-modos" hidden><h2 tabindex="-1">¿Cómo quieres explorar?</h2><p class="access-subtitle"><span class="access-user" id="access-user"></span>, tu personaje está listo. Elige una experiencia.</p><div class="access-mode-grid" role="group" aria-label="Modo de juego">
        ${[['solitario','Solitario','Todo el campus, a tu ritmo. Muévete e interactúa libremente.'],['multijugador','Multijugador','Comparte el campus con otros jugadores en tiempo real.'],['espectador','Espectador','Observa con cámara libre, sin personaje ni interacciones.']].map(([id,n,d])=>`<button class="access-mode" data-modo="${id}" aria-pressed="${id==='solitario'}"><svg viewBox="0 0 32 32" aria-hidden="true">${icono(id)}</svg><span><strong>${n}</strong><small>${d}</small></span><span class="mode-dot" aria-hidden="true"></span></button>`).join('')}
        </div><button class="access-primary" id="entrar-simulador">Entrar al simulador <span aria-hidden="true">↗</span></button><p class="access-alternative"><button class="access-link" id="cambiar-personaje">Cambiar personaje</button><span>·</span><button class="access-link" data-cerrar>Cerrar sesión</button></p>
      </section>
      <p class="access-error" id="access-error" role="alert" hidden></p><p class="access-progress" id="access-progress" role="status" hidden></p>
      <button class="access-primary" type="button" id="reintentar-conexion" hidden>Reintentar conexión</button>
    </section>
  </main><footer class="access-footer"><span>TORRES TECNOLÓGICAS · SENATI</span><span>UN CAMPUS. MUCHAS FORMAS DE EXPLORARLO.</span></footer>`;
const barra=document.createElement('div');barra.className='session-bar';barra.hidden=true;
barra.innerHTML='<div class="session-identity"><span id="session-name"></span><small id="session-mode"></small></div><span id="session-network" role="status"></span><button id="cambiar-modo">Cambiar modo</button><button id="cerrar-sesion">Cerrar sesión</button>';
document.querySelector('.topbar').after(barra);
const $=id=>document.getElementById(id);
let cuentas,simulador,previa,personaje='hombre',uniforme='polo',modo='solitario',ocupado=false,pantalla='login';
function mensaje(texto){$('access-error').textContent=texto;$('access-error').hidden=!texto;}
function mostrar(nombre){
  pantalla=nombre;previa?.dispose();previa=null;mensaje('');
  for(const id of ['login','registro','personaje','modos'])$('panel-'+id).hidden=id!==nombre;
  root.querySelectorAll('[data-paso]').forEach(o=>{if(o.dataset.paso===(['login','registro'].includes(nombre)?'acceso':nombre))o.setAttribute('aria-current','step');else o.removeAttribute('aria-current');});
  if(nombre==='personaje'){
    personaje=cuentas.actual?.personaje||'hombre';root.querySelectorAll('[data-personaje]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.personaje===personaje)));
    uniforme=cuentas.actual?.uniforme||'polo';root.querySelectorAll('[data-uniforme]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.uniforme===uniforme)));
    try{previa=crearVistaPersonaje($('character-preview'),personaje,uniforme);}catch{mensaje('No se pudo mostrar la vista 3D. Revisa la aceleración gráfica del navegador.');}
  }
  if(nombre==='modos')$('access-user').textContent=cuentas.actual.usuario;
  $('panel-'+nombre).querySelector('h2').focus({preventScroll:true});
}
async function ejecutar(texto,fn){
  if(ocupado)return;ocupado=true;mensaje('');root.setAttribute('aria-busy','true');
  const botones=[...root.querySelectorAll('button')].filter(b=>!b.disabled);botones.forEach(b=>b.disabled=true);
  $('access-progress').textContent=texto;$('access-progress').hidden=false;
  try{
    await fn();
    if(cuentas){$('access-network').textContent='Campus en línea';$('reintentar-conexion').hidden=true;}
  }catch(e){
    if(e.conexion){$('access-network').textContent='Sin conexión';$('reintentar-conexion').hidden=false;}
    if(e.status===401&&pantalla!=='login'&&pantalla!=='registro'){cuentas?.invalidarSesion();volverAlAcceso();mostrar('login');}
    mensaje(e.message||'No se pudo completar la operación. Inténtalo de nuevo.');
  }
  finally{ocupado=false;root.removeAttribute('aria-busy');botones.forEach(b=>b.disabled=false);$('access-progress').hidden=true;}
}
function aceptar(){for(const f of root.querySelectorAll('form'))f.reset();mostrar(cuentas.actual.personaje?'modos':'personaje');}
$('crear-cuenta').onclick=()=>mostrar('registro');$('volver-login').onclick=()=>mostrar('login');
for(const id of ['form-login','form-registro'])$(id).addEventListener('submit',e=>{
  e.preventDefault();if(!cuentas){mensaje('Conecta con el servidor antes de continuar.');return;}
  const datos=Object.fromEntries(new FormData(e.target));
  e.target.querySelectorAll('input').forEach(i=>i.setAttribute('aria-invalid',String(!i.value.trim())));
  ejecutar(id==='form-login'?'Verificando tu acceso…':'Creando tu cuenta…',async()=>{if(id==='form-login')await cuentas.entrar(datos.usuario,datos.contrasena);else await cuentas.registrar(datos);aceptar();});
});
root.querySelectorAll('input').forEach(i=>{i.setAttribute('aria-describedby','access-error');i.addEventListener('input',()=>i.removeAttribute('aria-invalid'));});
root.querySelectorAll('[data-personaje]').forEach(b=>b.onclick=()=>{personaje=b.dataset.personaje;root.querySelectorAll('[data-personaje]').forEach(o=>o.setAttribute('aria-pressed',String(o===b)));previa?.elegir(personaje,uniforme);});
root.querySelectorAll('[data-uniforme]').forEach(b=>b.onclick=()=>{uniforme=b.dataset.uniforme;root.querySelectorAll('[data-uniforme]').forEach(o=>o.setAttribute('aria-pressed',String(o===b)));previa?.elegir(personaje,uniforme);});
$('guardar-personaje').onclick=()=>ejecutar('Guardando tu personaje…',async()=>{await cuentas.elegir(personaje,uniforme);mostrar('modos');});
$('cambiar-personaje').onclick=()=>mostrar('personaje');
root.querySelectorAll('[data-modo]').forEach(b=>b.onclick=()=>{modo=b.dataset.modo;root.querySelectorAll('[data-modo]').forEach(o=>o.setAttribute('aria-pressed',String(o===b)));});
function volverAlAcceso(){simulador?.pausarSesion();app.hidden=true;app.inert=true;barra.hidden=true;root.hidden=false;document.body.classList.add('acceso-activo');document.body.classList.remove('modo-espectador');window.scrollTo(0,0);}
async function cerrar(){
  if(ocupado)return;
  await ejecutar('Cerrando sesión…',async()=>{await cuentas.salir();volverAlAcceso();for(const f of root.querySelectorAll('form'))f.reset();modo='solitario';root.querySelectorAll('[data-modo]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.modo===modo)));mostrar('login');});
  if(!root.hidden)return;
  // Un fallo de red no deja la acción de cierre sin respuesta visible.
  if(!$('access-error').hidden){volverAlAcceso();mostrar('modos');mensaje('No se pudo cerrar la sesión del servidor. Vuelve a intentarlo.');}
}
root.querySelectorAll('[data-cerrar]').forEach(b=>b.onclick=cerrar);$('cerrar-sesion').onclick=cerrar;
$('cambiar-modo').onclick=()=>{volverAlAcceso();mostrar('modos');};
$('entrar-simulador').onclick=()=>ejecutar('Preparando las torres y tu recorrido…',async()=>{
  await cuentas.validarSesion();
  if(!cuentas.actual.personaje){mostrar('personaje');return;}
  previa?.dispose();previa=null;
  // El campus se construye una vez, después del acceso. Se mantiene al cambiar
  // de modo y se pausa al cerrar sesión para evitar renders detrás del login.
  app.hidden=false;app.inert=false;
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  try{
    simulador??=await import('../main.js');
    await simulador.iniciarSesion({...cuentas.actual,modo,servidor:cuentas.servidor},texto=>{const estado=$('session-network');if(estado.textContent!==texto)estado.textContent=texto;});
    $('session-name').textContent=cuentas.actual.usuario;$('session-mode').textContent=modo[0].toUpperCase()+modo.slice(1)+' · '+(cuentas.actual.personaje==='mujer'?'Mujer':'Hombre');
    root.hidden=true;barra.hidden=false;document.body.classList.remove('acceso-activo');document.body.classList.toggle('modo-espectador',modo==='espectador');window.dispatchEvent(new Event('resize'));
    document.getElementById('visor').scrollIntoView({block:'start'});
  }catch(e){simulador?.pausarSesion();app.hidden=true;app.inert=true;throw e;}
});
async function conectar(){
  let conectado=false;
  await ejecutar('Conectando con tu campus…',async()=>{
    cuentas=await crearCuentas();conectado=true;if(cuentas.actual)aceptar();
  });
  $('access-network').textContent=conectado?'Campus en línea':'Sin conexión';
  $('access-storage').textContent=conectado?'Tu cuenta y personaje se guardan para tu próxima visita.':'Necesitamos conexión con el campus para iniciar sesión o crear tu cuenta.';
  $('reintentar-conexion').hidden=conectado;
  root.querySelectorAll('form button[type="submit"]').forEach(b=>b.disabled=!conectado);
}
$('reintentar-conexion').onclick=conectar;
await conectar();
