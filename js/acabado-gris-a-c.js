import * as T from 'three';

// Mismo gris y rugosidad que grisFachada en floors/piso1.js (Torre A).
// Material propio de C: el material existente de A permanece intacto.
export const GRIS_TORRE_A='#40444c';
export const MARCO_TORRE_A='#454b4e';
export const TINTE_ESPEJO_A=0xb5bec1;
let gris;
export function grisTorreC(){return gris??=new T.MeshStandardMaterial({color:GRIS_TORRE_A,roughness:.9});}
