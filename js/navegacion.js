import * as THREE from 'three';
import {ESCALA_PERSONAJE,MEDIDAS_PERSONAJE as cuerpo} from './config.js';

// Colisiones con la geometría existente: paredes, pilares, jardineras y escaleras.
export function crearNavegacion(escena){
  const celdas=new Map(),dinamicos=[],tamCelda=8;
  let limiteInferior=0,preparado=false;
  function refrescar(){
    escena.updateMatrixWorld(true);
    celdas.clear();dinamicos.length=0;limiteInferior=-2;
    const visitar=(o,movil)=>{
      if(!o.visible||o.userData.sinColision)return;
      movil=movil||o.userData.colisionDinamica;
      if(o.isMesh){
        const fuente=o.isInstancedMesh?o:o.geometry;
        if(!fuente.boundingBox)fuente.computeBoundingBox();
        const local=fuente.boundingBox,caja=local.clone().applyMatrix4(o.matrixWorld);
        const entrada={objeto:o,local,caja};
        limiteInferior=Math.min(limiteInferior,caja.min.y-2);
        if(movil){
          entrada.matriz=o.matrixWorld.clone();
          dinamicos.push(entrada);
        }
        else{
          for(let x=Math.floor(caja.min.x/tamCelda);x<=Math.floor(caja.max.x/tamCelda);x++){
            for(let z=Math.floor(caja.min.z/tamCelda);z<=Math.floor(caja.max.z/tamCelda);z++){
              const clave=x+','+z;
              if(!celdas.has(clave))celdas.set(clave,[]);
              celdas.get(clave).push(entrada);
            }
          }
        }
      }
      for(const hijo of o.children)visitar(hijo,movil);
    };
    visitar(escena,false);
    preparado=true;
  }
  const rayo=new THREE.Raycaster(),abajo=new THREE.Vector3(0,-1,0);
  const normal=new THREE.Vector3(),origen=new THREE.Vector3();
  const radio=cuerpo.radio,escalon=.38; // El escalón sigue siendo una dimensión del edificio.
  const arriba=new THREE.Vector3(0,1,0),altoAvatar=cuerpo.alto,gravedad=17;
  const margen=cuerpo.margenCabeza;
  const alturasAire=[.025*ESCALA_PERSONAJE,...cuerpo.rayosSuelo,altoAvatar-.02*ESCALA_PERSONAJE];
  const apoyos=[[0,0],[radio*.7,0],[-radio*.7,0],[0,radio*.7],[0,-radio*.7]];
  const despegue=new THREE.Vector3();
  let enAire=false,velocidadY=0;
  function cercanos(x,z,margen,yMin,yMax){
    if(!preparado)refrescar();
    const encontrados=new Set();
    function incluir({caja,objeto}){
      if(caja.max.x>=x-margen&&caja.min.x<=x+margen&&caja.max.z>=z-margen&&caja.min.z<=z+margen&&
         caja.max.y>=yMin&&caja.min.y<=yMax)encontrados.add(objeto);
    }
    for(let i=Math.floor((x-margen)/tamCelda);i<=Math.floor((x+margen)/tamCelda);i++){
      for(let j=Math.floor((z-margen)/tamCelda);j<=Math.floor((z+margen)/tamCelda);j++){
        celdas.get(i+','+j)?.forEach(incluir);
      }
    }
    for(const entrada of dinamicos){
      const mundo=entrada.objeto.matrixWorld;
      if(!entrada.matriz.equals(mundo)){
        entrada.caja.copy(entrada.local).applyMatrix4(mundo);
        entrada.matriz.copy(mundo);
      }
      incluir(entrada);
    }
    return [...encontrados];
  }
  function altura(x,z,y){
    rayo.set(origen.set(x,y+escalon+.02,z),abajo);rayo.far=escalon+.8;
    for(const hit of rayo.intersectObjects(cercanos(x,z,.01,y-.8,y+escalon+.02),false)){
      normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
      if(normal.y>.65&&hit.point.y-y<=escalon+.01&&hit.point.y-y>=-.65) return hit.point.y;
    }
    return null;
  }
  function intentar(pos,dx,dz){
    const distancia=Math.hypot(dx,dz);if(distancia<1e-7)return false;
    const direccion=new THREE.Vector3(dx/distancia,0,dz/distancia);
    const cerca=cercanos(pos.x,pos.z,distancia+radio+.1,pos.y,pos.y+altoAvatar);
    // Barrido a varias alturas y a ambos lados del cuerpo para impedir cruces por esquinas.
    for(const h of (enAire?alturasAire:cuerpo.rayosSuelo)) for(const lateral of [-radio*.7,0,radio*.7]){
      rayo.set(origen.set(pos.x-direccion.z*lateral,pos.y+h,pos.z+direccion.x*lateral),direccion);
      rayo.far=distancia+radio;
      // Sobre una escalera estrecha, el radio del cuerpo puede alcanzar la
      // segunda contrahuella antes de pisar la primera. El apoyo vertical
      // limita la subida a 0.38; los muros conservan el barrido completo.
      const impactos=rayo.intersectObjects(cerca,false);
      if(impactos.some(hit=>enAire||h!==cuerpo.rayosSuelo[0]||
        !hit.object.userData.peldano||hit.distance<=distancia))return false;
    }
    const x=pos.x+dx,z=pos.z+dz;
    if(enAire){pos.x=x;pos.z=z;return true;}
    const y=altura(x,z,pos.y);
    if(y===null)return false;
    // No permite quedar suspendido sobre los bordes del piso.
    for(const [ox,oz] of [[radio*.75,0],[-radio*.75,0],[0,radio*.75],[0,-radio*.75]]){
      if(altura(x+ox,z+oz,y)===null)return false;
    }
    pos.set(x,y,z);return true;
  }
  function cancelarSalto(){enAire=false;velocidadY=0;}
  function saltar(pos){
    if(enAire)return;
    const suelo=altura(pos.x,pos.z,pos.y);
    if(suelo===null||Math.abs(pos.y-suelo)>.16)return;
    pos.y=suelo;despegue.copy(pos);velocidadY=cuerpo.impulsoSalto;enAire=true;
  }
  function actualizarSalto(pos,dt){
    if(!enAire||dt<=0)return;
    const dy=velocidadY*dt-gravedad*dt*dt/2;
    velocidadY-=gravedad*dt;
    const sube=dy>0,direccion=sube?arriba:abajo,signo=sube?1:-1;
    const cerca=cercanos(pos.x,pos.z,radio,pos.y+Math.min(0,dy)-margen,pos.y+altoAvatar+Math.max(0,dy)+margen);
    let libre=Math.abs(dy),contacto=false;
    for(const [dx,dz] of apoyos){
      const y=pos.y+(sube?altoAvatar:0)-signo*margen;
      rayo.set(origen.set(pos.x+dx,y,pos.z+dz),direccion);rayo.far=libre+margen;
      const hit=rayo.intersectObjects(cerca,false)[0];
      if(hit){libre=Math.min(libre,Math.max(0,hit.distance-margen));contacto=true;}
    }
    pos.y+=signo*libre;
    if(contacto){velocidadY=0;if(!sube)cancelarSalto();}
    // Recupera el último apoyo si el salto acaba fuera de la maqueta.
    if(pos.y<limiteInferior){
      pos.copy(despegue);cancelarSalto();
    }
  }
  return {altura,refrescar,saltar,actualizarSalto,cancelarSalto,get enAire(){return enAire;},
    mover(pos,dx,dz){
      if(intentar(pos,dx,dz))return;
      // Deslizamiento sobre paredes en lugar de detenerse en diagonal.
      if(Math.abs(dx)>Math.abs(dz)){intentar(pos,dx,0);intentar(pos,0,dz);}
      else{intentar(pos,0,dz);intentar(pos,dx,0);}
    },
    distanciaCamara(desde,hasta){
      const direccion=hasta.clone().sub(desde),largo=direccion.length();
      rayo.set(desde,direccion.normalize());rayo.far=largo;
      const margen=Math.max(Math.abs(hasta.x-desde.x),Math.abs(hasta.z-desde.z))/2+.01;
      const cerca=cercanos((desde.x+hasta.x)/2,(desde.z+hasta.z)/2,margen,Math.min(desde.y,hasta.y),Math.max(desde.y,hasta.y));
      const hits=rayo.intersectObjects(cerca,false);
      return hits.length?Math.max(.4,hits[0].distance-.2):largo;
    }
  };
}
