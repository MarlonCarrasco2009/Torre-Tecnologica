// Cada hoja define el signo de giro según su bisagra para abrir hacia dentro.
export function crearPuertasFachada(escena){
  const puertas=[];
  escena.traverse(o=>{if(o.userData.puertaInteractiva)puertas.push(o);});
  const indices=new Map(puertas.map((o,i)=>[o,`puerta-${i}`]));
  const oyentes=new Set();
  return {
    escuchar(fn){oyentes.add(fn);return ()=>oyentes.delete(fn);},
    estado(){return Object.fromEntries(puertas.map(o=>[indices.get(o),!!o.userData.abierta]));},
    aplicar(estado){let cambio=false;for(const o of puertas){const abierta=estado[indices.get(o)]===true;if(!!o.userData.abierta!==abierta){o.userData.abierta=abierta;cambio=true;}}return cambio;},
    alternar(objeto){
      let puerta=objeto;
      while(puerta&&!puerta.userData.puertaInteractiva)puerta=puerta.parent;
      if(!puerta)return false;
      const abierta=!puerta.userData.abierta;
      const grupo=puerta.userData.grupoPuertas;
      for(const hoja of puertas){
        if(hoja===puerta||(grupo&&hoja.userData.grupoPuertas===grupo)){
          hoja.userData.abierta=abierta;
          for(const fn of oyentes)fn({puerta:indices.get(hoja),abierta});
        }
      }
      return true;
    },
    actualizar(dt){
      let movimiento=false;
      for(const puerta of puertas){
        const destino=puerta.userData.abierta?puerta.userData.anguloAbierto:0;
        const diferencia=destino-puerta.rotation.y;
        if(diferencia===0)continue;
        movimiento=true;
        puerta.rotation.y+=Math.sign(diferencia)*Math.min(Math.abs(diferencia),dt*Math.PI);
        puerta.updateWorldMatrix(true,true);
      }
      return movimiento;
    }
  };
}
