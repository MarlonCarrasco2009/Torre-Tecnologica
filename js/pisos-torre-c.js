import * as T from 'three';
import {CONFIG,entrepisoA} from './config.js';
import {zTorreC} from './franja-campus.js';
import {acabadoEnvejecido} from './esquina-pasadizo.js';
import {amueblarAulaC,acabadoFachadaAulasC} from './acabados-aulas-c.js';
import {crearOficinasC7} from './oficinas-c-7.js';
import {crearFachadaExteriorC} from './fachada-exterior-c.js';
import {crearAzoteaC} from './azotea-c.js';

// Planos 01/02/03 y video del 26/11. Coordenadas locales de C; cotas aproximadas.
// El lado de los corredores mira a B (+X). C-200/300 queda junto a la escalera (-Z).
export const PLANTAS_C={
  2:[['200','Aula tecnológica',-27.5,-17.2],['201','Aula tecnológica',-17.2,-8.9],['202','Aula tecnológica',-8.9,1.2],['203','Laboratorio de informática',1.2,14.5],['204','Laboratorio de informática',14.5,28.1],['205','Aula tecnológica',28.1,38]],
  3:[['300','Aula tecnológica',-27.5,-17.2],['301','Taller ETI',-17.2,-7],['302','Taller ETI',-7,4],['303','Taller ETI',4,17],['304','Aula tecnológica',17,29.6],['305','Aula tecnológica',29.6,38]],
  4:[['400','Aula tecnológica',-27.5,-14.2],['401','Aula tecnológica',-14.2,-.6],['402','Aula tecnológica',-.6,13.3],['403','Aula tecnológica',13.3,26.2],['404','Aula tecnológica',26.2,38]],
  5:[['500','Aula tecnológica',-27.5,-14.2],['501','Aula tecnológica',-14.2,-.6],['502','Aula tecnológica',-.6,13.3],['503','Aula tecnológica',13.3,26.2],['504','Aula tecnológica',26.2,38]],
  6:[['600','Aula tecnológica',-27.5,-14.2],['601','Aula tecnológica',-14.2,-.6],['602','Aula tecnológica',-.6,13.3],['603','Aula tecnológica',13.3,26.2],['604','Aula tecnológica',26.2,38]],
  7:[],
  8:[['800','Aula tecnológica',-27.5,-11],['801','Aula tecnológica',-11,5.7],['802','Aula tecnológica',5.7,22.1],['803','Aula tecnológica',22.1,38]],
  9:[['900','SCADA y control de procesos',-27.5,-11],['901','Controladores programables PLC',-11,5.7],['902','Electroneumática',5.7,22.1],['903','Hidráulica',22.1,38]],
  10:[['1000','Aula tecnológica',-27.5,-11],['1001','Aula',-11,5.7],['1002','Aula',5.7,22.1],['1003','Aula',22.1,38]],
  11:[]
};
export const NIVELES_C=Object.keys(PLANTAS_C).map(Number),ULTIMO_PISO_C=Math.max(...NIVELES_C);
// Posiciones relativas de accesos: 0 = extremo de escalera, 1 = extremo opuesto.
// En 8 hay dos accesos por aula; en 10 el C-1000 también tiene dos.
export const ACCESOS_C={
  2:[[.16],[.80],[.20],[.16],[.17],[.47]],
  3:[[.17],[.84],[.84],[.84],[.18],[.48]],
  4:[[.16],[.18],[.16],[.85],[.55]],
  5:[[.16],[.18],[.16],[.85],[.58]],
  6:[[.16],[.18],[.16],[.85],[.58]],
  8:[[.13,.84],[.14,.84],[.14,.85],[.15,.69]],
  9:[[.16],[.17],[.17],[.18]],
  10:[[.14,.84],[.16],[.17],[.18]]
};
const H=CONFIG.altoPiso,  box=new T.BoxGeometry(1,1,1),mats=new Map();
function mat(color){
  if(!mats.has(color))mats.set(color,['#b4afa4','#c4bfb3','#a5a196','#aaa599'].includes(color)
    ?acabadoEnvejecido(color,.025):new T.MeshStandardMaterial({color,roughness:.84}));
  return mats.get(color);
}
export function piezaC(g,n,x,y,z,w,h,d,color){const o=new T.Mesh(box,mat(color));o.name=n;o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;g.add(o);return o;}
function group(g,n){const o=new T.Group();o.name=n;g.add(o);return o;}
export function rotuloC(g,text,x,y,z,w=6,d=1.9,plano=true,azul=false){
  const c=document.createElement('canvas');c.width=768;c.height=256;const ctx=c.getContext('2d');
  ctx.fillStyle=azul?'#1d5275':'#eff0e9';ctx.fillRect(0,0,768,256);ctx.strokeStyle=azul?'#93b4c6':'#a4b4b0';ctx.lineWidth=5;ctx.strokeRect(3,3,762,250);
  ctx.textAlign='center';ctx.textBaseline='middle';const lines=text.split('\n');
  lines.forEach((s,i)=>{ctx.fillStyle=azul?'#f4f5ea':i===0?'#244b4b':'#526563';ctx.font=(i===0?'bold 67':'42')+'px Arial';ctx.fillText(s,384,(i+.5)*256/lines.length,730);});
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const o=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false}));o.position.set(x,y,z);o.name=text;o.userData.sinColision=true;
  if(plano)o.rotation.set(-Math.PI/2,0,Math.PI);else o.rotation.y=Math.PI/2;g.add(o);return o;
}
const zFinalAula=z=>zTorreC(z+CONFIG.torres.C.z)*CONFIG.escalaLongitudinalCampus;
function zOriginalAula(z){let a=-45,b=45;for(let i=0;i<40;i++){const m=(a+b)/2;if(zFinalAula(m)<z)a=m;else b=m;}return (a+b)/2;}
// Tabique orientado a Z con un vano real y hoja abierta hacia el salón.
function paredPuerta(g,x,a,b,puerta,nombre,medidas=null){
  const izq=medidas?.izq??puerta-.7,der=medidas?.der??puerta+.7,vano=der-izq,alto=3.94,medio=(a+b)/2;
  for(const [lo,hi] of [[a,izq],[der,b]])if(hi>lo)piezaC(g,'Tabique del corredor',x,alto/2,(lo+hi)/2,.18,alto,hi-lo,'#ddd9ce');
  piezaC(g,'Dintel del acceso',x,3.24,(izq+der)/2,.18,1.4,vano,'#ddd9ce');
  for(const z of [izq,der])piezaC(g,'Jamba de puerta',x,1.27,z,.22,2.54,.055,'#676e6b');
  piezaC(g,'Marco superior',x,2.55,(izq+der)/2,.22,.065,vano+.06,'#676e6b');
  // Compensa la compresión fuera de la bisagra: la hoja conserva su ancho
  // físico tanto cerrada como girada, sin alargarse al abrirse hacia el aula.
  let padre=g;
  if(medidas){padre=group(g,'Bisagra a escala real '+nombre);padre.position.set(x,0,zOriginalAula(zFinalAula(izq)+.03));padre.scale.z=1/CONFIG.escalaLongitudinalCampus;padre.userData.conservarForma=true;}
  const hoja=group(padre,'Puerta '+nombre);if(!medidas)hoja.position.set(x,0,izq+.04);
  hoja.rotation.y=-Math.PI/2;Object.assign(hoja.userData,{puertaInteractiva:true,abierta:true,anguloAbierto:-Math.PI/2,colisionDinamica:true});
  const ancho=medidas?zFinalAula(der)-zFinalAula(izq)-.06:zTorreC(der-.04+CONFIG.torres.C.z)-zTorreC(izq+.04+CONFIG.torres.C.z);
  piezaC(hoja,'Hoja opaca',0,1.25,ancho/2,.055,2.45,ancho,'#b0b1a7');
  piezaC(hoja,'Manija',.065,1.08,ancho-.14,.10,.045,.18,'#656d6c');
  rotuloC(g,nombre,x+.13,2.95,puerta,1.35,.34,false);
  return medio;
}
function frenteAula(sala,a,b,id,fracciones){
  const x=5.5,retraido=4.3;
  const vanos=fracciones.map(f=>zOriginalAula(T.MathUtils.clamp(zFinalAula(a+(b-a)*f),zFinalAula(a)+.85,zFinalAula(b)-.85))).sort((p,q)=>p-q);
  const entradas=vanos.map(z=>({z,lo:Math.min(Math.max(a+.1,z-1.55),zOriginalAula(zFinalAula(z)-.78)),hi:Math.max(Math.min(b-.1,z+1.55),zOriginalAula(zFinalAula(z)+.78)),izq:zOriginalAula(zFinalAula(z)-.54),der:zOriginalAula(zFinalAula(z)+.54)}));
  let cursor=a+.1;
  for(const e of entradas){
    if(e.lo>cursor)piezaC(sala,'Tabique del corredor',x,1.97,(cursor+e.lo)/2,.18,3.94,e.lo-cursor,'#ddd9ce');
    paredPuerta(sala,retraido,e.lo,e.hi,e.z,`C-${id}`,e);
    for(const z of [e.lo,e.hi])piezaC(sala,'Retorno de acceso',(x+retraido)/2,1.97,z,x-retraido,3.94,.18,'#ddd9ce');
    piezaC(sala,'Pavimento del entrante',(x+retraido)/2,.017,(e.lo+e.hi)/2,x-retraido,.028,e.hi-e.lo,'#c7c5be');
    cursor=e.hi;
  }
  if(b-.1>cursor)piezaC(sala,'Tabique del corredor',x,1.97,(cursor+b-.1)/2,.18,3.94,b-.1-cursor,'#ddd9ce');
  // El pavimento también sigue los entrantes, sin una placa rectangular por encima.
  const forma=new T.Shape();forma.moveTo(-10.4,-a-.1);forma.lineTo(-10.4,-b+.1);forma.lineTo(5.4,-b+.1);
  for(const e of [...entradas].reverse()){
    forma.lineTo(5.4,-e.hi);forma.lineTo(retraido-.10,-e.hi);forma.lineTo(retraido-.10,-e.lo);forma.lineTo(5.4,-e.lo);
  }
  forma.lineTo(5.4,-a-.1);forma.closePath();
  const geo=new T.ShapeGeometry(forma).rotateX(-Math.PI/2),p=geo.attributes.position,uv=geo.attributes.uv;
  for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+10.4)/15.8,(p.getZ(i)-a)/(b-a));
  const pavimento=sala.getObjectByName('Pavimento del ambiente');pavimento.geometry=geo;pavimento.position.set(0,.012,0);pavimento.scale.set(1,1,1);
  sala.userData.accesos=entradas;sala.userData.retranqueo=retraido;
}
function baranda(g,x,z,largo,y=1.08){
  piezaC(g,'Pasamanos de acero',x,y,z,.065,.065,largo,'#656e6b');
  for(let i=0;i<=Math.floor(largo/1.3);i++)piezaC(g,'Poste de baranda',x,y/2,z-largo/2+i*largo/Math.floor(largo/1.3),.05,y,.05,'#777e79');
}
export function escaleraC(g,y=0){
  const s=group(g,'Escalera C · dos tramos y descanso');s.position.y=y;
  // Dos tramos con 13 contrahuellas cada uno. Mismo hueco en las tres plantas.
  const n=13,huella=.46,contrahuella=H/(2*n),z0=-31.30;
  for(let i=0;i<n;i++){
    const z=z0-(i+.5)*huella;
    piezaC(s,'Peldaño de subida',-8.65,(i+.5)*contrahuella,z,2.75,contrahuella,huella,'#b8b7ad');
    piezaC(s,'Nariz antideslizante',-8.65,(i+1)*contrahuella+.008,z+huella/2-.035,2.68,.016,.06,'#757873');
    const zr=z0-(n-i-.5)*huella;
    piezaC(s,'Peldaño de retorno',-5.35,H/2+(i+.5)*contrahuella,zr,2.75,contrahuella,huella,'#b8b7ad');
    piezaC(s,'Nariz antideslizante',-5.35,H/2+(i+1)*contrahuella+.008,zr-huella/2+.035,2.68,.016,.06,'#757873');
  }
  piezaC(s,'Descanso intermedio',-7,H/2-.11,-38.05,6.1,.22,1.55,'#c4c1b7');
  for(const [x,sube] of [[-10.05,true],[-7.18,true],[-6.82,false],[-3.95,false]]){
    for(let i=0;i<=n;i++){
      const z=z0-i*huella,yy=sube?i*contrahuella:H-i*contrahuella;
      piezaC(s,'Montante de escalera',x,yy+.5,z,.042,1,.042,'#757e79');
      if(i<n){const p=piezaC(s,'Pasamanos inclinado',x,yy+.98+(sube?1:-1)*contrahuella/2,z-huella/2,.06,.06,Math.hypot(huella,contrahuella),'#747d77');p.rotation.x=(sube?1:-1)*Math.atan(contrahuella/huella);}
    }
  }
  return s;
}
function cuartosTecnicosNivel(g){
  for(const [x,n] of [[.1,'Cuarto eléctrico'],[3.45,'Cuarto técnico']]){
    const r=group(g,n);piezaC(r,'Piso de servicios',x,-.018,-35.05,3.12,.035,8.8,'#c6cac0');
    r.userData.info={nombre:n,torre:'C',descripcion:n==='Cuarto eléctrico'?'Cuarto eléctrico junto a la escalera, indicado en el plano.':'Recinto técnico junto a la escalera. El rótulo pequeño no permite confirmar el uso específico.'};
    for(const dx of [-1.6,1.6])piezaC(r,'Tabique de servicios',x+dx,1.97,-35.05,.14,3.94,8.8,'#dbd9cf');
    piezaC(r,'Frente de servicios',x-.95,1.97,-30.65,1.25,3.94,.14,'#dbd9cf');
    piezaC(r,'Dintel de servicios',x+.62,3.27,-30.65,1.91,1.34,.14,'#dbd9cf');
    piezaC(r,'Puerta de recinto técnico',x+.62,1.26,-30.66,1.72,2.52,.065,'#777e80');
    for(let y=.25;y<.72;y+=.10)piezaC(r,'Rejilla de puerta técnica',x+.62,y,-30.704,1.27,.03,.018,'#454b4e');
    rotuloC(r,n,x+.42,2.91,-30.75,2.6,.47,false).rotation.y=Math.PI;
  }
}
function nivelC(n){
  const g=new T.Group();g.name=`Piso ${n} - Torre C`;g.userData.piso=n;
  const cortes=group(g,'Rótulos en planta');
  // La losa deja abierto el núcleo de escalera; nunca se tapa con una placa completa.
  piezaC(g,'Losa principal',-.9,-.16,5.25,19.2,.32,65.5,'#c4c0b6');
  piezaC(g,'Losa del vestíbulo',-.9,-.16,-29.1,19.2,.32,3.2,'#c4c0b6');
  piezaC(g,'Descanso de llegada',-7,-.16,-31,6.6,.32,.6,'#c4c0b6');
  piezaC(g,'Losa de servicios',2.65,-.16,-35.25,12.1,.32,9.1,'#c4c0b6');
  piezaC(g,'Borde oeste del hueco',-10.35,-.16,-35.25,.3,.32,9.1,'#c4c0b6');
  piezaC(g,'Borde extremo de losa',-.9,-.16,-39.65,19.2,.32,.3,'#c4c0b6');
  piezaC(g,'Corredor continuo hacia B',7.08,-.0165,3.9,2.94,.035,68.2,'#b8b9af');
  if(n===7)crearOficinasC7(g,cortes,{piezaC,rotuloC,paredPuerta});
  for(const [indice,[id,tipo,a,b]] of PLANTAS_C[n].entries()){
    const sala=group(g,`C-${id} · ${tipo}`),z=(a+b)/2;
    sala.userData.info={nombre:`C-${id} · ${tipo}`,torre:'C',descripcion:`Piso ${n}. Distribución del plano ${String(n).padStart(2,'0')}. Acabados y mobiliario basados en las referencias; iluminación y equipos interiores ilustrativos.`};
    sala.userData.numeroAula=id;sala.userData.piso=n;
    piezaC(sala,'Pavimento del ambiente',-2.5,.012,z,15.8,.024,b-a-.18,tipo.includes('Laboratorio')?'#b9c5c0':tipo.includes('Taller')?'#c2c2b3':'#d1cfc3');
    piezaC(sala,'Separación entre ambientes',-2.5,1.97,a,15.8,3.94,.18,'#dedbd1');
    frenteAula(sala,a,b,id,ACCESOS_C[n][indice]);
    rotuloC(cortes,`C-${id}\n${tipo}`,-2.5,1.08,z,6.2,1.8,true,true);
    amueblarAulaC(sala,{desde:a,hasta:b,tipoMobiliario:n>=8?'paletas':'mesas',uso:tipo});
  }
  const fachada=group(g,'Fachada C · concreto y franjas horizontales');
  // La toma hacia arriba muestra antepecho, canal de sombra y losa saliente; no vidrio espejo.
  piezaC(fachada,'Antepecho del corredor',8.64,.58,-.9,.23,1.16,77.8,'#b4afa4');
  piezaC(fachada,'Albardilla clara',8.68,1.18,-.9,.35,.10,77.8,'#dbd6cb');
  piezaC(fachada,'Franja horizontal de losa',8.73,-.13,-.9,.55,.38,77.8,'#c4bfb3');
  piezaC(fachada,'Canal de sombra bajo losa',8.77,-.34,-.9,.36,.035,77.8,'#797a73');
  for(const z of [-39.5,-27.5,-17.2,-8.9,1.2,14.5,28.1,37.7])piezaC(fachada,'Pilar retranqueado del corredor',8.32,1.97,z,.40,3.94,.4,'#c4c0b5');
  acabadoFachadaAulasC(fachada);
  g.userData.exterior=crearFachadaExteriorC(g,n);
  piezaC(g,'Muro del núcleo de escalera',-3.55,1.97,-35.25,.18,3.94,9.1,'#c4c0b6');
  cuartosTecnicosNivel(g);baranda(g,-3.73,-35,8);
  if(n<ULTIMO_PISO_C)escaleraC(g);
  g.userData.escaleraInferior=escaleraC(g,-H);g.userData.escaleraInferior.visible=false;
  rotuloC(cortes,'ESCALERA\nDos tramos',-7,.08,-29.3,5.7,1.65);
  rotuloC(cortes,'CUARTOS TÉCNICOS\nEléctrico · Apoyo',1.65,.08,-33.7,6.2,1.8);
  rotuloC(cortes,'CORREDOR',7.05,.07,-4,2.5,1.05).rotation.z=Math.PI/2;
  g.userData.rotulos=cortes;g.userData.fachada=fachada;
  return g;
}
export function crearPisosTorreC(campus){
  const grupo=group(campus,'Torre C · plantas documentadas');grupo.position.set(CONFIG.torres.C.x,0,CONFIG.torres.C.z);
  const niveles=new Map(NIVELES_C.map(n=>[n,n===ULTIMO_PISO_C?crearAzoteaC({piezaC,rotuloC,escaleraC}):nivelC(n)]));for(const [n,nivel] of niveles){
    nivel.position.y=CONFIG.baseY+.085+CONFIG.alturaSegundoPisoB+(n-2)*entrepisoA;
    nivel.scale.y=entrepisoA/H;
    grupo.add(nivel);
  }
  const cubierta=niveles.get(ULTIMO_PISO_C).userData.cubiertas;
  return {grupo,niveles,cubierta,mostrar(piso=null){
    grupo.visible=true;
    for(const [n,g] of niveles){g.visible=piso===null||piso===n;g.userData.rotulos.visible=piso!==null;if(g.userData.escaleraInferior)g.userData.escaleraInferior.visible=piso===n;}
    cubierta.visible=piso===null;
  },ocultar(){grupo.visible=false;}};
}
