import * as T from 'three';
import {crearLogoSenatiCompleto} from './logo-senati.js';

// Directorio azul del patio, visible en 00:37 y 01:17. Se reutiliza el
// soporte existente para no añadir un obstáculo al único pasadizo.
export function detallarDirectorioBC(directorio){
  const azul=new T.MeshStandardMaterial({color:'#125c9b',roughness:.54,metalness:.08});
  directorio.getObjectByName('Directorio azul').material=azul;
  for(const o of [...directorio.children])if(['Cafetería','SS. HH.','Torre C'].includes(o.name))o.removeFromParent();
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=1024;
  const ctx=canvas.getContext('2d'),degradado=ctx.createLinearGradient(0,0,384,900);
  degradado.addColorStop(0,'#317bb7');degradado.addColorStop(.38,'#1766a3');degradado.addColorStop(1,'#07508c');
  ctx.fillStyle=degradado;ctx.fillRect(0,0,384,1024);ctx.fillStyle='#eaf3f5';ctx.font='19px Arial';
  for(const [y,texto] of [[410,'SS-HH'],[478,'Vigilancia']]){
    ctx.fillText(texto,87,y+7);ctx.lineWidth=3;ctx.strokeStyle='#d9e9ed';ctx.beginPath();ctx.moveTo(54,y-10);ctx.lineTo(35,y);ctx.lineTo(54,y+10);ctx.moveTo(35,y);ctx.lineTo(72,y);ctx.stroke();
    ctx.fillRect(31,y+31,315,1);
  }
  ctx.font='bold 13px Arial';ctx.fillText('CENTRO TECNOLÓGICO',28,940);ctx.font='13px Arial';ctx.fillText('Campus Independencia',28,965);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const cara=new T.MeshStandardMaterial({map,roughness:.58});
  const blanco=new T.MeshStandardMaterial({color:'#f3f3e8',roughness:.62});
  for(const lado of [-1,1]){
    const impreso=new T.Mesh(new T.PlaneGeometry(.78,2.12),cara);impreso.position.set(lado*.072,1.12,0);impreso.rotation.y=lado*Math.PI/2;
    impreso.name='Flechas SS-HH y Vigilancia · directorio del video';impreso.userData.sinColision=true;directorio.add(impreso);
    const logo=crearLogoSenatiCompleto(.39);logo.material=blanco;logo.name='SENATI en el directorio del pasadizo';
    logo.rotation.y=lado*Math.PI/2;logo.position.set(lado*.078,1.81,0);logo.scale.z=.035;directorio.add(logo);
    for(const altura of [.24,.31]){
      const linea=new T.Mesh(new T.BoxGeometry(.008,.012,.61),blanco);
      linea.position.set(lado*.073,altura,0);linea.name='Filete del directorio';linea.userData.sinColision=true;directorio.add(linea);
    }
  }
}

export function detallarIntradosBC(puente,{inicio,fin,y,espesor,desde,hasta}){
  const ancho=fin-inicio,fondo=hasta-desde;
  const cielo=new T.Mesh(new T.BoxGeometry(ancho-.06,.035,fondo-.06),new T.MeshStandardMaterial({color:'#ffffff',roughness:.91}));
  cielo.name='Cielo claro bajo el encuentro B-C';cielo.position.set((inicio+fin)/2,y-espesor-.022,(desde+hasta)/2);cielo.userData.sinColision=true;puente.add(cielo);
  const difusor=new T.MeshStandardMaterial({color:0xcdd0cf,roughness:1});
  for(const fraccion of [.25,.75]){
    const luz=new T.Mesh(new T.CylinderGeometry(.29,.29,.045,32),difusor);
    luz.name='Difusor blanco del pasadizo';
    luz.position.set(inicio+ancho*fraccion,y-espesor-.062,(desde+hasta)/2);
    luz.userData.sinColision=true;puente.add(luz);
  }
}

// Se sitúa después del ajuste longitudinal, sobre el borde del cantero.
// La peana queda en el jardín y no reduce el ancho libre del paseo de B.
export function ubicarDirectorioBC(campus){
  const directorio=campus.getObjectByName('Directorio del patio');
  if(!directorio)return;
  const centro=new T.Box3().setFromObject(directorio,true).getCenter(new T.Vector3()),posicion=centro.clone();
  const conjunto=campus.getObjectByName('Jardines adosados al muro de Torre C');
  const jardin=conjunto.userData.sectores[0];
  posicion.x=jardin.hastaX-.43;
  posicion.z=jardin.hastaZ-.18;
  posicion.y+=2.13-new T.Box3().setFromObject(directorio,true).min.y;
  // La compactación ya está horneada en los vértices: girar alrededor del
  // origen antiguo desplazaría el cartel fuera del patio. Girar su centro real.
  const delta=new T.Matrix4().makeTranslation(...posicion.toArray())
    .multiply(new T.Matrix4().makeRotationY(Math.PI/2))
    .multiply(new T.Matrix4().makeTranslation(-centro.x,-centro.y,-centro.z));
  const transformada=new T.Matrix4().copy(directorio.parent.matrixWorld).invert().multiply(delta).multiply(directorio.matrixWorld);
  directorio.matrix.copy(transformada);directorio.matrixAutoUpdate=false;
  directorio.userData.referenciaVideo='00:37 / 01:17 · directorio junto al paseo de B';
  campus.updateMatrixWorld(true);
}
