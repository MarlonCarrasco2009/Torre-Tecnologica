export const personajes=['hombre','mujer'];
export const modos=['solitario','multijugador','espectador'];
export const normalizarUsuario=s=>String(s??'').trim().normalize('NFKC').toLocaleLowerCase('es');
export function validarRegistro({usuario,correo,contrasena,confirmar}){
  if(![usuario,correo,contrasena,confirmar].every(v=>typeof v==='string'))return 'Completa todos los campos con datos válidos.';
  if(!String(usuario??'').trim()||!String(correo??'').trim()||!contrasena||!confirmar)return 'Completa todos los campos.';
  if(!/^[\p{L}\p{N}_-]{3,24}$/u.test(normalizarUsuario(usuario)))return 'El usuario debe tener entre 3 y 24 letras, números, guiones o guiones bajos.';
  if(String(correo).length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(correo.trim()))return 'Introduce un correo válido.';
  if(typeof contrasena!=='string'||contrasena.length<8||contrasena.length>128)return 'La contraseña debe tener entre 8 y 128 caracteres.';
  if(contrasena!==confirmar)return 'Las contraseñas no coinciden.';
  return '';
}
