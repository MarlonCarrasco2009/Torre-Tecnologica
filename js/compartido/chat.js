export function normalizarMensaje(texto){
  if(typeof texto!=='string')throw new Error('Introduce un mensaje.');
  const limpio=texto.normalize('NFKC')
    .replace(/\r\n?/g,'\n').replace(/[\t\p{Zs}]+/gu,' ')
    .replace(/[\p{Default_Ignorable_Code_Point}\p{Cf}]/gu,'')
    .replace(/[\x00-\x09\x0b-\x1f\x7f-\x9f]/g,'')
    .replace(/[\u2028\u2029]/g,'\n').replace(/ *\n */g,'\n')
    .replace(/\n{3,}/g,'\n\n').trim();
  if(!limpio)throw new Error('Escribe un mensaje antes de enviarlo.');
  if(Array.from(limpio).length>220)throw new Error('El mensaje admite hasta 220 caracteres.');
  return limpio;
}

export function registrarEnvio(control,texto,ahora){
  control.recientes=control.recientes.filter(m=>ahora-m.hora<10000);
  if(ahora<control.silencio)return 'Chat en pausa. Espera '+Math.ceil((control.silencio-ahora)/1000)+' s.';
  const clave=texto.toLocaleLowerCase('es').replace(/\s+/g,' ');
  if(control.recientes.length>=5||control.recientes.some(m=>m.clave===clave)){
    control.silencio=ahora+10000;
    return 'Silencio temporal de 10 s por mensajes repetidos o en ráfaga.';
  }
  if(control.recientes.length && ahora-control.recientes.at(-1).hora<1000)return 'Espera un segundo entre mensajes.';
  control.recientes.push({clave,hora:ahora});return null;
}
