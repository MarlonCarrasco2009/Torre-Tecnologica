import * as THREE from 'three';

const azulSenati=new THREE.MeshStandardMaterial({
  color:'#00448e',roughness:.65,emissive:'#1677ff',emissiveIntensity:0
});

export function actualizarLuzLogosSenati(noche){
  azulSenati.emissiveIntensity=1.6*noche;
}

export function crearRelieveSenati(formas){
  const geometria=new THREE.ExtrudeGeometry(formas,{depth:.18,bevelEnabled:true,
    bevelSegments:2,bevelSize:.012,bevelThickness:.012});
  const logo=new THREE.Mesh(geometria,azulSenati);
  logo.castShadow=true;
  logo.userData={conservarForma:true,sinColision:true};
  return logo;
}

// Contornos del símbolo y de las letras en el original de 640 × 560.
const contornos=[
  [[224,5],[416,5],[456,69],[456,72],[253,72],[212,139],[212,144],[252,210],[351,211],[358,204],[358,194],[349,185],[266,184],[242,139],[267,98],[472,98],[510,160],[514,174],[418,335],[223,336],[184,272],[184,269],[388,268],[428,202],[428,197],[387,130],[287,130],[281,139],[284,150],[292,156],[375,158],[398,201],[372,243],[168,243],[126,174],[128,163]],
  [[47,425],[83,430],[96,438],[105,449],[104,472],[76,472],[75,457],[62,449],[44,450],[34,458],[36,469],[91,486],[105,500],[103,534],[87,548],[69,554],[32,552],[14,542],[4,530],[5,506],[33,506],[35,523],[44,530],[61,531],[75,523],[73,507],[26,494],[12,486],[4,476],[4,450],[8,444],[29,429]],
  [[126,428],[214,428],[212,451],[157,452],[158,477],[210,477],[210,500],[158,500],[157,528],[214,529],[215,552],[126,552]],
  [[271,427],[278,431],[318,502],[319,428],[348,428],[348,552],[315,552],[273,478],[271,552],[242,552],[242,428]],
  [[409,427],[445,428],[482,534],[482,552],[455,552],[443,519],[406,519],[394,552],[369,552],[370,531],[404,432]],
  [[559,427],[583,428],[583,450],[548,452],[548,552],[518,552],[518,453],[484,451],[483,428]],
  [[606,428],[636,428],[636,552],[606,552]]
];
const huecoA=[[425,462],[413,497],[436,497]];

export function crearLogoSenatiCompleto(ancho){
  const puntos=contorno=>contorno.map(([x,y])=>new THREE.Vector2((x-320)*ancho/640,(280-y)*ancho/640));
  const formas=contornos.map(contorno=>new THREE.Shape(puntos(contorno)));
  formas[4].holes.push(new THREE.Path(puntos(huecoA)));
  return crearRelieveSenati(formas);
}
