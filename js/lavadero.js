import * as THREE from 'three';
import {bloque} from './geometria.js';
import {ReflectorLocal} from '../vendor/ReflectorLocal.js';

// La cara posterior queda contra el muro y el frente local mira hacia +Z.
export function crearLavaderoHombres(padre,x,y,z,largo,cantidadLavamanos=5){
  const grupo=new THREE.Group();
  grupo.name='Lavadero del baño de hombres · B2';
  grupo.position.set(x,y,z);
  grupo.rotation.y=Math.PI/2;
  grupo.userData.conservarForma=true;
  padre.add(grupo);

  const piedra=new THREE.MeshStandardMaterial({color:'#ada393',roughness:.58});
  const porcelana=new THREE.MeshStandardMaterial({color:'#faf9f5',roughness:.19});
  const cromo=new THREE.MeshStandardMaterial({color:'#ccd0d2',metalness:.83,roughness:.22});
  const contorno=new THREE.Shape();
  contorno.moveTo(-largo/2,0);
  contorno.lineTo(largo/2,0);
  contorno.lineTo(largo/2,-.72);
  contorno.lineTo(-largo/2,-.72);
  contorno.closePath();
  const perfil=[[.025,.72],[.09,.73],[.18,.77],[.24,.84],[.25,.91],[.265,.916],[.275,.905]];
  const separacion=largo/cantidadLavamanos;
  for(let i=0;i<cantidadLavamanos;i++){
    const centro=-largo/2+(i+.5)*separacion;
    const hueco=new THREE.Path();
    hueco.absellipse(centro,-.40,.25*1.19,.25*.86,0,Math.PI*2,false);
    contorno.holes.push(hueco);
    const cubeta=new THREE.Mesh(new THREE.LatheGeometry(perfil.map(([r,h])=>new THREE.Vector2(r,h)),48),porcelana);
    cubeta.position.set(centro,0,.40);
    cubeta.scale.set(1.19,1,.86);
    grupo.add(cubeta);
    const desague=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.009,20),cromo);
    desague.position.set(centro,.72,.40);grupo.add(desague);

    const grifo=new THREE.Group();
    grifo.name='Grifo del lavadero';
    grifo.position.x=centro;grupo.add(grifo);
    bloque(grifo,{y:1.015,z:.12,ancho:.065,alto:.23,fondo:.075,material:cromo});
    bloque(grifo,{y:1.12,z:.238,ancho:.065,alto:.05,fondo:.3,material:cromo});
    bloque(grifo,{y:1.16,z:.13,ancho:.033,alto:.038,fondo:.13,material:cromo});
    const agua=new THREE.Mesh(new THREE.CylinderGeometry(.012,.017,.37,12),
      new THREE.MeshBasicMaterial({color:'#a1e2f7',transparent:true,opacity:.73,depthWrite:false}));
    agua.name='Agua del grifo';agua.position.set(0,.91,.37);
    agua.visible=false;agua.userData.sinColision=true;agua.raycast=()=>{};grifo.add(agua);
  }
  const tablero=new THREE.ExtrudeGeometry(contorno,{depth:.095,bevelEnabled:false,curveSegments:24});
  tablero.rotateX(-Math.PI/2);
  const encimera=new THREE.Mesh(tablero,piedra);encimera.position.y=.81;
  encimera.receiveShadow=true;encimera.castShadow=true;grupo.add(encimera);
  bloque(grupo,{y:1,z:.034,ancho:largo,alto:.20,fondo:.068,material:piedra});
  bloque(grupo,{y:.82,z:.69,ancho:largo,alto:.16,fondo:.06,material:piedra});
  for(const lado of [-1,1])bloque(grupo,{x:lado*(largo/2-.06),y:.406,z:.32,ancho:.10,alto:.812,fondo:.64,material:piedra});
  bloque(grupo,{y:1.75,z:.018,ancho:largo,alto:1.30,fondo:.036,material:cromo});
  const espejo=new ReflectorLocal(new THREE.PlaneGeometry(largo-.025,1.275),{color:0xe9f1fa,textureWidth:768,textureHeight:512});
  espejo.name='Espejo del lavadero';espejo.position.set(0,1.75,.038);grupo.add(espejo);
  return grupo;
}
