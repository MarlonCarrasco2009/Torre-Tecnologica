import * as T from 'three';

const colores={DISPONIBLE:'#79efad',OCUPADO:'#ffc76f',LLENO:'#ff7775'};
const segmentos=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
const barras={a:[8,0,36,7],b:[44,6,7,28],c:[44,41,7,28],d:[8,69,36,7],e:[1,41,7,28],f:[1,6,7,28],g:[8,34,36,7]};

export function formatoIndicador(cabina,muestra){
  const dir=cabina.fase==='moviendo'?muestra.direccion:null;
  return {
    piso:String(muestra.piso),
    flecha:dir==='sube'?'↑':dir==='baja'?'↓':'',
    estado:cabina.estado.toUpperCase(),
    pasajeros:cabina.pasajeros.length+'/3',
    segundos:cabina.fase==='cerrando'?'0':cabina.fase==='abierta'&&muestra.cuenta!=null?String(Math.max(0,Math.min(5,muestra.cuenta))):''
  };
}

// Las 11 puertas de una misma columna comparten la superficie, el material y el mapa.
export function crearIndicadoresElevadores(cantidad){
  const geometria=new T.PlaneGeometry(1.43,.47);
  let economico=false;
  const paneles=Array.from({length:cantidad},()=>{
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=168;
    const mapa=new T.CanvasTexture(canvas);mapa.colorSpace=T.SRGBColorSpace;
    const material=new T.MeshBasicMaterial({map:mapa,toneMapped:false,fog:false});
    return {material,mapa,ctx:canvas.getContext('2d'),clave:''};
  });
  function actualizar(c,m){
    const p=paneles[c.id-1],v=formatoIndicador(c,m);
    const clave=[v.piso,v.flecha,v.estado,v.pasajeros,v.segundos,economico].join('|');
    if(p.clave===clave)return false;
    p.clave=clave;
    const ctx=p.ctx;
    ctx.shadowBlur=0;ctx.fillStyle='#252729';ctx.fillRect(0,0,512,168);
    ctx.fillStyle='#101113';ctx.fillRect(4,4,504,160);
    ctx.fillStyle='#ffad47';ctx.shadowColor='#ef7630';ctx.shadowBlur=economico?0:3;
    const inicio=21+(2-v.piso.length)*31;
    for(let i=0;i<v.piso.length;i++){
      for(const segmento of segmentos[Number(v.piso[i])]){
        const [x,y,w,h]=barras[segmento];ctx.fillRect(inicio+i*64+x,39+y,w,h);
      }
    }
    ctx.textAlign='left';ctx.font='bold 63px Arial';ctx.fillText(v.flecha,146,109);
    ctx.shadowBlur=0;ctx.fillStyle=colores[v.estado]??'#ffc76f';
    ctx.font='bold 33px Arial';ctx.fillText(v.estado,219,67);
    ctx.font='bold 37px Arial';ctx.fillStyle='#f1f3ed';ctx.fillText(v.pasajeros,219,124);
    if(v.segundos!==''){ctx.fillStyle='#ffc76f';ctx.fillText(v.segundos+' s',392,124);}
    p.mapa.needsUpdate=true;
    return true;
  }
  for(let id=1;id<=cantidad;id++)actualizar({id,estado:'disponible',fase:'detenido',pasajeros:[]},{piso:1});
  return {
    montar(portal,c){
      const m=new T.Mesh(geometria,paneles[c.id-1].material);
      m.name='Indicador LED · Cabina '+c.id;m.userData.sinColision=true;
      m.position.set(0,3.08,c.frente*.18);m.rotation.y=c.frente<0?Math.PI:0;
      portal.add(m);return m;
    },
    actualizar,
    economia(valor){economico=!!valor;},
    dispose(){
      geometria.dispose();
      for(const p of paneles){p.mapa.dispose();p.material.dispose();}
    }
  };
}
