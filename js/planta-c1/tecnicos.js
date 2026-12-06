import {ambiente,caja,grupo,rotulo} from './arquitectura.js';


export function crearTecnicosC1(g){
  const p=grupo(g,'Pasadizo transversal de Ambiente C');

  ambiente(p,'pasadizo','Pasadizo técnico · Torre C',-10.5,8.6,-24.34,-21.66,'#969a94');
  p.userData.pasadizoTransversal=true;
  rotulo(p,'SALIDA',-10.35,3.48,-27,Math.PI/2,.85,.27);
  const cielo=grupo(p,'Cielo del pasadizo');cielo.userData.sinColision=true;
  caja(cielo,'Cielorraso continuo',-.95,3.98,-23,19.1,.08,2.68,'#e8e5dc');cielo.visible=false;
  return {modulo:p,cielo};
}
