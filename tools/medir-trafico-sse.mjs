// Desde la raíz: node tools/medir-trafico-sse.mjs [ruta/edición-anterior]
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {setTimeout as pausa} from 'node:timers/promises';

const require=createRequire(import.meta.url),raiz=fileURLToPath(new URL('../',import.meta.url));
const muestras=20;
async function medir(ubicacion){
  const {crearServidor}=require(path.resolve(ubicacion,'server.cjs'));
  const carpeta=await mkdtemp(path.join(tmpdir(),'senati-bench-sse-'));
  const servicio=await crearServidor({dataDir:carpeta}),lecturas=[];
  try{
    await new Promise(resolve=>servicio.server.listen(0,'127.0.0.1',resolve));
    const prefijo='http://127.0.0.1:'+servicio.server.address().port;
    async function post(ruta,datos,cookie=''){
      const r=await fetch(prefijo+'/api/'+ruta,{method:'POST',headers:{'content-type':'application/json',cookie},body:JSON.stringify(datos)});
      const texto=await r.text();assert.ok(r.ok,ruta+' '+r.status);
      return {valor:JSON.parse(texto),bytes:Buffer.byteLength(texto),cookie:r.headers.get('set-cookie')?.split(';')[0]};
    }
    const personas=[];
    for(let i=0;i<4;i++){
      const usuario='JugadorMedida'+i,clave='SSE_Medida_2026!';
      const {cookie}=await post('register',{usuario,correo:usuario+'@example.test',contrasena:clave,confirmar:clave});
      await post('character',{personaje:'hombre'},cookie);
      const j=await post('world/join',{modo:'multijugador'},cookie);
      personas.push({id:j.valor.id,cookie,i,bytesIngreso:j.bytes});
    }
    function mover(p,paso){
      // Coordenadas de longitud constante para ambas versiones y ambas direcciones.
      const x=40+p.i+(paso%2===0?.125:.625);
      return post('world/state',{id:p.id,estado:{x,y:1.845,z:15.125,giro:0,velocidad:paso<0?0:2,saludo:0,enAire:false,visible:true}},p.cookie);
    }
    await Promise.all(personas.map(p=>mover(p,-1)));
    for(const p of personas){
      const abort=new AbortController();
      const r=await fetch(prefijo+'/api/world/events?id='+p.id,{headers:{cookie:p.cookie},signal:abort.signal});
      assert.equal(r.status,200);
      const eventos=[],dec=new TextDecoder(),lector=r.body.getReader();
      const terminar=(async()=>{
        let s='';
        try{while(true){
          const chunk=await lector.read();if(chunk.done)return;
          s+=dec.decode(chunk.value,{stream:true});
          let fin;
          while((fin=s.indexOf('\n\n'))!==-1){
            const trama=s.slice(0,fin+2);s=s.slice(fin+2);
            const data=/^data: (.+)$/m.exec(trama)?.[1];
            if(!data)continue;
            eventos.push({tipo:/^event: (.+)$/m.exec(trama)[1],n:Buffer.byteLength(trama),data:JSON.parse(data)});
          }
        }}catch(e){if(!abort.signal.aborted)throw e;}
      })();
      lecturas.push({eventos,terminar,abort});
    }
    await pausa(250);
    const inicio=lecturas.map(l=>l.eventos.slice(0,l.eventos.findIndex((e,i)=>i>0&&e.tipo==='mundo')).reduce((n,e)=>n+e.n,0));
    async function tramo(conMovimiento){
      let paso=0;
      if(conMovimiento){await Promise.all(personas.map(p=>mover(p,paso++)));await pausa(200);}
      const desde=lecturas.map(l=>l.eventos.length);
      const limite=performance.now()+8000;
      while(lecturas.some((l,i)=>l.eventos.slice(desde[i]).filter(e=>e.tipo==='mundo').length<muestras)){
        if(performance.now()>limite)throw Error('El servidor dejó de emitir el mundo.');
        if(conMovimiento){
          await Promise.all(personas.map(p=>mover(p,paso)));paso++;
        }
        await pausa(104);
      }
      const porCliente=lecturas.map((l,i)=>{
        const tramo=l.eventos.slice(desde[i]);
        let n=0,bytes=0,adicionales=0;const posiciones=new Set();
        for(const e of tramo){
          bytes+=e.n;
          if(e.tipo==='mundo'){
            n++;assert.equal(e.data.jugadores.length,4);posiciones.add(e.data.jugadores.map(p=>p.x).join(','));
            if(e.data.elevadores||e.data.ambiente||e.data.mensajes)adicionales++;
          }else adicionales++;
          if(n===muestras)break;
        }
        assert.equal(n,muestras);assert.ok(conMovimiento?posiciones.size>=2:posiciones.size===1);
        return {bytes,adicionales};
      });
      const porTick=porCliente.reduce((n,c)=>n+c.bytes,0)/(4*muestras);
      return {mundosPorCliente:muestras,bytesPorCliente:porCliente.map(c=>c.bytes),
        bytesPorTickYCliente:porTick,bytesPorSegundoA10Hz:porTick*10,
        tramasODatosAdicionales:porCliente.reduce((n,c)=>n+c.adicionales,0)};
    }
    const reposo=await tramo(false),movimiento=await tramo(true);
    return {bytesRespuestaIngreso:personas.map(p=>p.bytesIngreso),bytesPrimeraEntregaSSE:inicio,reposo,movimiento};
  }finally{
    for(const l of lecturas)l.abort.abort();await Promise.all(lecturas.map(l=>l.terminar));
    await servicio.cerrar();await rm(carpeta,{recursive:true,force:true});
  }
}
if(process.argv[2])console.log('Anterior',JSON.stringify(await medir(process.argv[2])));
console.log('Actual',JSON.stringify(await medir(raiz)));
