import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {crearServidor} from '../../server.cjs';

export async function abrirSala(t,opciones={}){
  const dir=await mkdtemp(path.join(tmpdir(),'senati-sala-'));
  const servicio=await crearServidor({dataDir:dir,...opciones});
  await new Promise((ok,fallo)=>servicio.server.once('error',fallo).listen(0,'127.0.0.1',ok));
  const base='http://127.0.0.1:'+servicio.server.address().port;
  const abiertas=new Set();
  t.after(async()=>{for(const cerrar of abiertas)cerrar();await servicio.cerrar();await rm(dir,{recursive:true,force:true});});
  async function post(ruta,datos,cookie=''){
    const r=await fetch(base+'/api/'+ruta,{method:'POST',headers:{'Content-Type':'application/json',cookie,origin:base},body:JSON.stringify(datos)});
    return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};
  }
  async function unir(nombre,modo='multijugador'){
    const {status,cookie}=await post('register',{usuario:nombre,correo:nombre+'@example.test',contrasena:'ClaveSala-2026!',confirmar:'ClaveSala-2026!'});
    assert.equal(status,201);assert.equal((await post('character',{personaje:'hombre',uniforme:'polo'},cookie)).status,200);
    const r=await post('world/join',{modo},cookie);assert.equal(r.status,201);
    const id=r.body.id,enviar=(ruta,d={})=>post(ruta,{...d,id},cookie);
    async function eventos(consulta=''){
      const abort=new AbortController();
      const r=await fetch(base+'/api/world/events?id='+id+consulta,{headers:{cookie},signal:abort.signal});
      assert.equal(r.status,200);
      const decoder=new TextDecoder(),lector=r.body.getReader(),cola=[];
      let bufer='',cerrado=false,despertar=null,errorLectura=null;
      const cerrar=()=>{if(cerrado)return;cerrado=true;abiertas.delete(cerrar);abort.abort();despertar?.();};
      abiertas.add(cerrar);
      (async()=>{
        try{
          while(!cerrado){
            const {done,value}=await lector.read();if(done)break;
            bufer+=decoder.decode(value,{stream:true}).replace(/\r/g,'');
            let fin;
            while((fin=bufer.indexOf('\n\n'))!==-1){
              const bloque=bufer.slice(0,fin);bufer=bufer.slice(fin+2);
              const tipo=/^event: (.+)$/m.exec(bloque)?.[1],dato=/^data: (.+)$/m.exec(bloque)?.[1];
              if(tipo&&dato)cola.push({tipo,datos:JSON.parse(dato)});
            }
            despertar?.();
          }
        }catch(e){if(!cerrado)errorLectura=e;}
        finally{cerrado=true;despertar?.();}
      })();
      async function hasta(tipo,predicado=()=>true,timeout=4000){
        const limite=Date.now()+timeout;
        while(true){
          const i=cola.findIndex(e=>e.tipo===tipo&&predicado(e.datos));
          if(i>=0)return cola.splice(i,1)[0].datos;
          if(errorLectura)throw errorLectura;
          if(cerrado||Date.now()>=limite)throw Error('No llegó el evento '+tipo);
          await new Promise(r=>{const timer=setTimeout(()=>{despertar=null;r();},Math.max(1,limite-Date.now()));despertar=()=>{clearTimeout(timer);despertar=null;r();};});
        }
      }
      return {hasta,cerrar};
    }
    return {id,cookie,entrada:r.body,post:enviar,eventos,salir:()=>enviar('world/leave'),
      accion:(accion,cabina,piso,direccion)=>enviar('world/elevador',{accion,cabina,piso,direccion}),
      ubicar:({x,y,z})=>enviar('world/state',{estado:{x,y,z,giro:0,velocidad:0,saludo:0,enAire:false,visible:true}})};
  }
  return {base,post,unir,esperar:ms=>new Promise(r=>setTimeout(r,ms))};
}