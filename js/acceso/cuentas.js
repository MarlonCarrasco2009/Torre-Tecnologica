import {validarRegistro,personajes} from './validacion.js';
const errorConexion=()=>Object.assign(Error('No se pudo conectar con el servidor del campus. Comprueba que esté iniciado y pulsa Reintentar conexión.'),{conexion:true});
export async function solicitar(ruta,datos){
  let respuesta;
  try{
    respuesta=await fetch('/api/'+ruta,{method:datos===undefined?'GET':'POST',credentials:'same-origin',
      signal:AbortSignal.timeout(12000),headers:datos===undefined?{}:{'Content-Type':'application/json'},
      body:datos===undefined?undefined:JSON.stringify(datos)});
  }catch{throw errorConexion();}
  let json;
  try{json=await respuesta.json();}catch{throw errorConexion();}
  if(!respuesta.ok)throw Object.assign(Error(json.error||'No se pudo completar la solicitud. Inténtalo de nuevo.'),{status:respuesta.status});
  return json;
}
export async function crearCuentas(){
  let capacidades;
  try{capacidades=await solicitar('capabilities');}catch{throw errorConexion();}
  if(capacidades.servidor!==true||capacidades.baseDatos!=='sqlite')throw Error('Inicia la versión actual del servidor del campus para usar las cuentas de la base de datos.');
  let actual=(await solicitar('session')).usuario;
  return {servidor:true,get actual(){return actual;},
    async registrar(datos){
      const error=validarRegistro(datos);if(error)throw Error(error);
      actual=(await solicitar('register',datos)).usuario;return actual;
    },
    async entrar(usuario,contrasena){
      if(typeof usuario!=='string'||!usuario.trim()||!contrasena)throw Error('Introduce usuario y contraseña.');
      actual=(await solicitar('login',{usuario,contrasena})).usuario;return actual;
    },
    async elegir(personaje,uniforme){
      if(!actual||!personajes.includes(personaje))throw Error('Selecciona tu personaje.');
      actual=(await solicitar('character',{personaje,uniforme})).usuario;return actual;
    },
    async validarSesion(){
      actual=(await solicitar('session')).usuario;
      if(!actual)throw Object.assign(Error('Tu sesión ha terminado. Vuelve a iniciar sesión.'),{status:401});
      return actual;
    },
    invalidarSesion(){actual=null;},
    async salir(){
      try{await solicitar('logout',{});}catch(e){if(e.status!==401)throw e;}
      actual=null;
    }
  };
}
