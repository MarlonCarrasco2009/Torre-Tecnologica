import * as THREE from 'three';
import {bloque,paredConPuerta} from './geometria.js';

const blancoIcono=new THREE.MeshBasicMaterial({color:'#ffffff'});

export function puertaDeBano(padre,opciones,hombres,nivel){
  const paredBaño=paredConPuerta(padre,{...opciones,anchoPuerta:.98,altoPuerta:2.2,
    colorMarco:'#c6cacd',colorPuerta:'#ffffff',manijaPalanca:true,interactiva:true});
  paredBaño.name='Baño de '+(hombres?'hombres':'mujeres')+' · '+nivel;
  const hoja=paredBaño.children.find(o=>o.userData.puertaInteractiva);
  hoja.name='Puerta blanca · '+paredBaño.name;
  const placaBaño=bloque(hoja,{x:.49,y:1.62,z:.062,ancho:.28,alto:.32,fondo:.02,color:'#124c9a'});
  placaBaño.name='Señal · '+paredBaño.name;
  const cabeza=new THREE.Mesh(new THREE.CircleGeometry(.024,20),blancoIcono);
  cabeza.position.set(0,.089,.012);placaBaño.add(cabeza);
  const silueta=new THREE.Shape();
  const cadera=hombres?.041:.065;
  const puntos=[[-.027,.055],[.027,.055],[.041,.044],[.064,-.015],[.048,-.021],
    [.027,.019],[cadera,-.047],[.032,-.047],[.027,-.115],[.009,-.115],[.005,-.048],
    [-.005,-.048],[-.009,-.115],[-.027,-.115],[-.032,-.047],[-cadera,-.047],
    [-.027,.019],[-.048,-.021],[-.064,-.015],[-.041,.044]];
  silueta.moveTo(...puntos[0]);
  for(const punto of puntos.slice(1))silueta.lineTo(...punto);
  silueta.closePath();
  const cuerpo=new THREE.Mesh(new THREE.ShapeGeometry(silueta),blancoIcono);
  cuerpo.position.z=.012;placaBaño.add(cuerpo);
  return paredBaño;
}
