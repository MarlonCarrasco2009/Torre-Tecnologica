import * as THREE from 'three';
import { CONFIG } from './config.js';
import { cotaPiso } from './elevadores.js';

// Desarrollo volumétrico de la base existente. No es un cálculo estructural:
// las alturas y la distribución superior requieren planos de levantamiento.
// No se alteran las salas, las puertas ni el circuito de ascensores original.
export function crearArquitectura(escena, torres) {
  const grupo = new THREE.Group();
  grupo.name = 'Desarrollo arquitectónico · Torres A B C';
  grupo.userData.sinColision = true;
  grupo.userData.tipo = 'Volumetría conceptual sobre la base original';
  const estructura = new THREE.Group(), envolvente = new THREE.Group();
  estructura.name = 'Losas, pórticos y conexiones';
  envolvente.name = 'Fachadas, celosías y cubiertas';
  grupo.add(estructura, envolvente);
  escena.add(grupo);

  // Las tres torres ya tienen plantas detalladas. La volumetría auxiliar solo conserva sus cotas.
  const cotaGeneral = piso=>CONFIG.baseY+.085+(piso===2?CONFIG.alturaSegundoPisoB:(piso-1)*CONFIG.altoPiso);
  const alturas={A:11,B:11,C:11};
  const huellas={};
  for(const torre of Object.values(CONFIG.torres)) {
    const cota=torre.id==='B'?cotaPiso:cotaGeneral;
    const {id,x,z}=torre, ancho=torre.ancho*.86, fondo=torre.fondo-5.6;
    const xmin=x-ancho/2, xmax=x+ancho/2, zmin=z-fondo/2, zmax=z+fondo/2;
    const pisos=alturas[id], coronacion=cota(pisos+1);
    huellas[id]={xmin,xmax,zmin,zmax,coronacion};
    if(id!=='C'&&torres?.[id]) torres[id].userData.desarrollo={pisos,altura:coronacion,conceptual:true};
  }

  let modo='completo';
  function setModo(valor) {
    if(!['completo','base','estructura'].includes(valor)) throw new Error(`Modo arquitectónico desconocido: ${valor}`);
    modo=valor;grupo.visible=valor!=='base';estructura.visible=true;envolvente.visible=valor==='completo';
  }
  return {grupo,estructura,envolvente,setModo,get modo(){return modo;},huellas,alturas};
}
