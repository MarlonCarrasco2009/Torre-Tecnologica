import * as T from 'three';
import {CONFIG} from './config.js';
import {acabadoEnvejecido} from './esquina-pasadizo.js';
import {grisTorreC} from './acabado-gris-a-c.js';
import {EXTREMOS_C,seccionesTesteroC} from './fachada-exterior-c.js';

// Las posiciones siguen los dos conjuntos de rectángulos del plano AZOTEA C.
// El plano no identifica los equipos: se representan como módulos técnicos
// esquemáticos, sin atribuirles una marca, potencia ni función inventada.
export const MODULOS_AZOTEA_C=[
  [-1.9,20],[-4.3,16.2],[-1.9,16.2],[-4.3,12.4],[-1.9,12.4],[.5,12.4],[-4.3,8.6],[.5,8.6],
  ...[1.2,-3.4,-8,-12.6,-17.2].flatMap(z=>[-4.3,-1.5,1.3].map(x=>[x,z]))
];
export function crearAzoteaC({piezaC,rotuloC,escaleraC}){
  const g=new T.Group();g.name='Piso 11 - Azotea técnica de Torre C';g.userData.piso=11;
  const rotulos=new T.Group();rotulos.name='Rótulos en planta';g.add(rotulos);g.userData.rotulos=rotulos;
  const cubiertas=new T.Group();cubiertas.name='Cubiertas del acceso y recintos de azotea';g.add(cubiertas);g.userData.cubiertas=cubiertas;
  const pavimento=acabadoEnvejecido('#aaa99e',.025),hormigon=grisTorreC();
  for(const [nombre,x,z,w,d] of [['Losa técnica',-.9,5.25,19.2,65.5],['Losa del vestíbulo',-.9,-29.1,19.2,3.2],['Descanso de llegada',-7,-31,6.6,.6],['Losa de apoyo',2.65,-35.25,12.1,9.1],['Borde oeste del hueco',-10.35,-35.25,.3,9.1],['Borde extremo de losa',-.9,-39.65,19.2,.3]]){
    piezaC(g,nombre,x,-.16,z,w,.32,d,'#aaa99e').material=pavimento;
  }
  for(const x of [-10.5,8.64]){
    piezaC(g,'Pretil de seguridad',x,.59,-.9,.24,1.18,77.8,'#92918b').material=hormigon;
    piezaC(g,'Albardilla de protección',x,1.21,-.9,.36,.08,77.9,'#d4d4cc');
  }
  for(const z of [-39.8,38]){
    const referencias=z<0
      ? ['Paño saliente oeste de la fachada trasera de Torre A','Lateral superior del Tópico junto al jardín','Paño saliente este de la fachada trasera de Torre A']
      : ['Paño saliente izquierdo de la fachada frontal de Torre A','Pared frontal delgada - Torre A','Paño saliente derecho de la fachada frontal de Torre A'];
    for(const [i,p] of seccionesTesteroC(z).entries()){
      const remate=piezaC(g,'Remate del testero',p.x,1.38,p.z,p.ancho,2.76,p.fondo,'#40444c');
      remate.material=hormigon;
      remate.userData.referenciaAltura=referencias[i];
    }
  }
  const a=EXTREMOS_C.inicio,b=EXTREMOS_C.fin;
  piezaC(g,'Machón izquierdo de coronación',-10.57,1.38,(-39.8+a)/2,.6,2.76,a+39.8,'#40444c').material=hormigon;
  piezaC(g,'Machón derecho de coronación',-10.53,1.38,(b+38)/2,.3,2.76,38-b,'#40444c').material=hormigon;
  // Juntas finas del pavimento y paso continuo desde el núcleo de escalera.
  for(let z=-26;z<37;z+=4)piezaC(g,'Junta del pavimento',-.9,.006,z,18.9,.008,.014,'#898d83');
  for(const x of [-7,-2.5,2,6.5])piezaC(g,'Junta longitudinal del pavimento',x,.006,5.25,.014,.008,65.1,'#898d83');
  const paso=piezaC(g,'Paso de mantenimiento',6.35,.012,4.65,2.45,.018,66.4,'#bcbcb0');paso.userData.sinColision=true;
  // Acceso de la escalera existente: llegada desde el 10, sin tramo ficticio al 12.
  g.userData.escaleraInferior=escaleraC(g,-CONFIG.altoPiso);g.userData.escaleraInferior.visible=false;
  for(const x of [-10.4,-3.55])piezaC(g,'Muro del acceso a cubierta',x,1.46,-35.25,.18,2.92,9.1,'#bcbdb3');
  // Alinea el vano con la llegada del segundo tramo. El paño anterior
  // obligaba a girar contra la baranda y bloqueaba la salida a la azotea.
  for(const [x,w] of [[-8.45,3.9],[-3.95,.8]])piezaC(g,'Frente del acceso',x,1.46,-30.65,w,2.92,.18,'#bcbdb3');
  piezaC(g,'Dintel del acceso a azotea',-5.425,2.69,-30.65,2.15,.46,.18,'#bcbdb3');
  piezaC(cubiertas,'Cubierta de escalera',-6.98,3.02,-35.25,7.12,.20,9.3,'#c7c9bf');
  for(const [x,n] of [[.1,'Recinto de apoyo 1'],[3.45,'Recinto de apoyo 2']]){
    const r=new T.Group();r.name=n;g.add(r);r.userData.info={nombre:n,torre:'C',descripcion:'Recinto junto al núcleo de escalera según el croquis de la azotea. Uso específico sin identificar en la foto.'};
    for(const dx of [-1.6,1.6])piezaC(r,'Tabique de apoyo',x+dx,1.42,-35.15,.16,2.84,9,'#c3c4ba');
    piezaC(r,'Frente del recinto',x-.75,1.42,-30.65,1.7,2.84,.16,'#c3c4ba');
    piezaC(r,'Dintel del recinto',x+.85,2.57,-30.65,1.48,.54,.16,'#c3c4ba');
    piezaC(r,'Puerta de mantenimiento',x+.82,1.13,-30.68,1.15,2.26,.065,'#667477');
    for(let y=.35;y<.8;y+=.09)piezaC(r,'Rejilla de puerta',x+.82,y,-30.723,.87,.025,.015,'#3e4948');
    piezaC(cubiertas,'Cubierta de apoyo',x,2.95,-35.15,3.35,.18,9.2,'#c7c9bf');
  }
  const equipos=new T.Group();equipos.name='Dos conjuntos de módulos técnicos';g.add(equipos);g.userData.equipos=equipos;
  MODULOS_AZOTEA_C.forEach(([x,z],i)=>{
    const e=new T.Group();e.name='Módulo técnico '+String(i+1).padStart(2,'0');e.position.set(x,0,z);equipos.add(e);
    e.userData.info={nombre:e.name,torre:'C',descripcion:'Volumen de referencia situado según el plano de azotea. El tipo y la altura del equipo son aproximados.'};
    for(const dx of [-.58,.58])piezaC(e,'Bancada',dx,.14,0,.22,.28,2.55,'#747d76');
    piezaC(e,'Carcasa técnica',0,.74,0,1.55,.93,2.38,'#b8c0ba');
    piezaC(e,'Tapa del módulo',0,1.23,0,1.63,.08,2.46,'#d0d5cc');
    piezaC(e,'Rejilla superior',0,1.277,0,1.30,.018,2.06,'#495a55');
    for(let zz=-.9;zz<=.9;zz+=.18)piezaC(e,'Lama de rejilla',0,1.298,zz,1.32,.035,.055,'#8a9890');
    for(const dx of [-.787,.787])piezaC(e,'Junta de carcasa',dx,.74,.50,.018,.83,.025,'#7d8981');
  });
  rotuloC(rotulos,'AZOTEA C · 11\nTecho técnico',-2.8,.04,29.3,8.6,2.4,true,true);
  rotuloC(rotulos,'ACCESO\nEscalera desde piso 10',-5.8,.05,-28,6,1.65);
  rotuloC(rotulos,'PASO DE MANTENIMIENTO',6.35,.05,15,2.1,5.5);
  g.userData.modulosTecnicos=MODULOS_AZOTEA_C.length;
  return g;
}
