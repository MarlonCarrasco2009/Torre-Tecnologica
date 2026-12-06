import * as T from 'three';
import {ajustarPizarraFinal} from './piedra-piso.js';
import {abrirHuecoVertical} from './recorte-terreno.js';
import {paredConPuerta} from './geometria.js';
import {detallarAccesoSotanos} from './detalles-acceso-sotanos.js';

export const SOTANOS={x0:74.6,x1:80.1625,z0:19.6,z1:26.9889,inicio:21.2,fin:24.5,
  patio:.14,altura:3.4,peldanos:10,izquierda:76,derecha:78.76,puertaZ:20.4};
export const cotaSotano=n=>SOTANOS.patio+SOTANOS.altura*n;
const cubo=new T.BoxGeometry(1,1,1),cilindro=new T.CylinderGeometry(1,1,1,12),materiales=new Map();
const ruedaGeo=new T.CylinderGeometry(.33,.33,.18,16),llantaGeo=new T.CylinderGeometry(.20,.20,.19,12);
function acabado(color,metal=false){
  const clave=color+metal;if(!materiales.has(clave))materiales.set(clave,new T.MeshStandardMaterial({color,roughness:metal?.32:.86,metalness:metal?.62:0}));
  return materiales.get(clave);
}
function caja(g,n,x,y,z,w,h,d,color='#eeeae0'){
  const m=new T.Mesh(cubo,typeof color==='string'?acabado(color):color);m.name=n;m.position.set(x,y,z);m.scale.set(w,h,d);
  m.receiveShadow=m.castShadow=true;g.add(m);return m;
}
function tubo(g,n,a,b,r=.035,color='#b7babc'){
  const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p);
  const m=new T.Mesh(cilindro,acabado(color,color!=='#a72c38'));m.name=n;m.position.copy(p.add(q).multiplyScalar(.5));
  m.scale.set(r,v.length(),r);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());g.add(m);return m;
}
function grupo(g,n){const s=new T.Group();s.name=n;g.add(s);return s;}
const mapas=new Map();
function letrero(g,texto,x,y,z,w,h,giro=0,color='#1e6392'){
  const clave=texto+color;
  if(!mapas.has(clave)){
    const c=document.createElement('canvas');c.width=512;c.height=256;const ctx=c.getContext('2d');
    ctx.fillStyle='#f2f1e8';ctx.fillRect(0,0,512,256);ctx.fillStyle=color;ctx.fillRect(9,9,494,238);
    ctx.fillStyle='#fff';ctx.font='bold 58px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
    const lineas=texto.split('\n');lineas.forEach((t,i)=>ctx.fillText(t,256,(i+.5)*256/lineas.length,468));
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    mapas.set(clave,new T.MeshStandardMaterial({map,roughness:.8}));
  }
  const m=new T.Mesh(new T.PlaneGeometry(w,h),mapas.get(clave));m.name='Señal · '+texto.replaceAll('\n',' ');
  m.position.set(x,y,z);m.rotation.y=giro;m.userData.sinColision=true;g.add(m);return m;
}
function piedra(){
  if(materiales.has('piedra'))return materiales.get('piedra');
  const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d'),img=ctx.createImageData(256,256);
  for(let z=0;z<256;z++)for(let x=0;x<256;x++){
    const q=Math.sin(x*.061+Math.sin(z*.027)*4)+Math.cos(z*.054+Math.sin(x*.023)*3);
    const v=115+q*13+Math.sin(z*.49+x*.19+q*7)*9+Math.sin(z*8+x*37)*5;
    const i=(z*256+x)*4;img.data[i]=v+4;img.data[i+1]=v+3;img.data[i+2]=v;img.data[i+3]=255;
  }
  ctx.putImageData(img,0,0);const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mat=new T.MeshStandardMaterial({map,roughness:.8});materiales.set('piedra',mat);return mat;
}
function baranda(g,x,a,b,ya,yb){
  for(const altura of [.34,.57,.80,1.04])tubo(g,'Barra horizontal de acero',[x,ya+altura,a],[x,yb+altura,b],altura===1.04?.037:.022);
  for(let i=0;i<=4;i++){const t=i/4,y=T.MathUtils.lerp(ya,yb,t),z=T.MathUtils.lerp(a,b,t);tubo(g,'Poste de acero con anclaje',[x,y,z],[x,y+1.04,z],.032);}
}
function tramo(g,x,y,z,sentido,pizarra){
  const {peldanos:n,altura,inicio,fin,x0,x1,izquierda,derecha}=SOTANOS;
  const huella=(fin-inicio)/n,subida=altura/(2*n),junta=(izquierda+derecha)/2;
  const bordeMenor=x===izquierda?x0:junta,bordeMayor=x===izquierda?junta:x1;
  const ancho=bordeMayor-bordeMenor;
  const forma=new T.Shape();forma.moveTo(0,0);
  for(let i=0;i<n;i++){forma.lineTo(i*huella,-(i+1)*subida);forma.lineTo((i+1)*huella,-(i+1)*subida);}
  forma.lineTo(n*huella,-n*subida-.19);forma.lineTo(0,-.19);forma.closePath();
  const mesh=new T.Mesh(new T.ExtrudeGeometry(forma,{depth:ancho,bevelEnabled:false}),pizarra);
  mesh.name='Losa escalonada de sótano';mesh.position.set(sentido>0?bordeMayor:bordeMenor,y,z);mesh.rotation.y=-sentido*Math.PI/2;
  mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);
  for(let i=0;i<n;i++)caja(g,'Banda antideslizante del peldaño',(bordeMenor+bordeMayor)/2,y-(i+1)*subida+.007,z+sentido*(i*huella+.055),ancho-.04,.012,.045,'#545759');
  for(const dx of [-1,1])baranda(g,x+dx*.98,z,z+sentido*(fin-inicio),y,y-altura/2);
}
function pared(g,n,x,z,w,d,base,altura){
  const muro=caja(g,n,x,base+altura/2,z,w,altura,d);
  if(n==='Pared marfil de caja de escalera'&&Math.abs(base+altura-SOTANOS.patio)<.001){
    const marfil=muro.material;
    muro.material=[marfil,marfil,acabado('#353739'),marfil,marfil,marfil];
  }
  if(altura>1.1)caja(g,'Zócalo de piedra gris',x,base+.52,z,w+.012,1.04,d+.012,piedra());
}
function coche(g,x,y,z,color){
  const s=grupo(g,'Vehículo estacionado');s.position.set(x,y,z);s.userData.sinColision=false;
  caja(s,'Carrocería',0,.62,0,1.76,.55,4.1,color);
  caja(s,'Cabina',0,1.1,-.18,1.61,.69,2.25,color);
  caja(s,'Cristal frontal',0,1.22,1,1.48,.48,.035,'#263a42');
  caja(s,'Luneta',0,1.22,-1.32,1.48,.46,.035,'#263a42');
  for(const lado of [-1,1]){
    caja(s,'Ventanilla',lado*.814,1.23,-.18,.025,.48,2.08,'#263a42');
    caja(s,'Pilar de carrocería',lado*.833,1.23,-.18,.03,.51,.075,color);
    for(const zz of [-1.27,1.3]){
      const r=new T.Mesh(ruedaGeo,acabado('#272a2b'));r.rotation.z=Math.PI/2;r.position.set(lado*.88,.33,zz);s.add(r);
      const a=new T.Mesh(llantaGeo,acabado('#a4a9aa',true));a.rotation.z=Math.PI/2;a.position.copy(r.position);s.add(a);
    }
    caja(s,'Faro delantero',lado*.61,.73,2.06,.38,.16,.022,'#dadfdc');
    caja(s,'Piloto trasero',lado*.61,.75,-2.06,.32,.14,.022,'#a42b32');
  }
}
function plazaAccesible(g,x,y,z){
  const m=letrero(g,'♿',x,y+.013,z,2.3,2.3,0,'#367da6');m.rotation.x=-Math.PI/2;m.rotation.y=0;m.name='Plaza accesible pintada';
  m.material=m.material.clone();m.material.polygonOffset=true;m.material.polygonOffsetUnits=-2;
}
function instanciarAutos(nivel){
  nivel.updateWorldMatrix(true,true);
  const autos=nivel.children.filter(o=>o.name==='Vehículo estacionado'),lotes=new Map(),inversa=nivel.matrixWorld.clone().invert();
  for(const auto of autos)auto.traverse(o=>{
    if(!o.isMesh)return;const clave=o.geometry.uuid+o.material.uuid;
    if(!lotes.has(clave))lotes.set(clave,[]);lotes.get(clave).push(o);
  });
  for(const piezas of lotes.values()){
    const instancias=new T.InstancedMesh(piezas[0].geometry,piezas[0].material,piezas.length);
    instancias.name='Vehículos estacionados · '+piezas[0].name;
    piezas.forEach((o,i)=>instancias.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inversa,o.matrixWorld)));
    instancias.castShadow=instancias.receiveShadow=true;instancias.computeBoundingBox();instancias.computeBoundingSphere();nivel.add(instancias);
  }
  autos.forEach(o=>o.removeFromParent());
}
function estacionamiento(g,n,y){
  const x0=40,x1=SOTANOS.x0,z0=-4,z1=26.1;
  const nivel=grupo(g,`Sótano ${n} · estacionamiento`);nivel.userData.piso=n;
  const info={nombre:`Estacionamiento · Sótano ${n}`,torre:'S',tipo:'Estacionamiento',descripcion:'Salida de escalera, plazas accesibles, paso peatonal, columnas y tuberías. Referencia de video del 3 de diciembre.'};
  const piso=caja(nivel,'Pavimento del estacionamiento',(x0+x1)/2,y-.12,(z0+z1)/2,x1-x0,.24,z1-z0,'#a09e96');piso.userData.info=info;piso.userData.piso=n;
  const techo=caja(nivel,'Techo del estacionamiento',(x0+x1)/2,y+3.15,(z0+z1)/2,x1-x0,.22,z1-z0,'#d4d4cc');techo.userData.cubiertaSotano=true;
  pared(nivel,'Muro perimetral oeste',x0,(z0+z1)/2,.22,z1-z0,y,3.15);
  for(const z of [z0,z1])pared(nivel,'Muro del estacionamiento',(x0+x1)/2,z,x1-x0,.22,y,3.15);
  // El muro este deja un único vano frente al descanso de la escalera.
  const puertaZ=SOTANOS.puertaZ,ancho=1.5;
  for(const [a,b] of [[z0,puertaZ-ancho/2],[puertaZ+ancho/2,z1]])pared(nivel,'Muro junto a salida de escalera',x1,(a+b)/2,.22,b-a,y,3.15);
  caja(nivel,'Dintel del acceso al estacionamiento',x1,y+2.75,puertaZ,.24,.8,ancho);
  const portal=paredConPuerta(nivel,{x:x1,z:puertaZ,largo:ancho+.02,alto:2.35,baseY:y,espesor:.16,
    anchoPuerta:ancho,altoPuerta:2.35,rotacion:Math.PI/2,interactiva:true,colorPuerta:'#2b373c',colorMarco:'#424c4e',colorMuro:'#e8e5db'});
  portal.name=`Salida al estacionamiento S${-n}`;
  const hoja=portal.children.find(o=>o.userData.puertaInteractiva);hoja.name=`Puerta antipánico S${-n}`;
  hoja.userData.anguloAbierto=Math.PI/2;hoja.userData.abierta=true;hoja.rotation.y=Math.PI/2;hoja.userData.colisionDinamica=true;
  for(const lado of [-1,1]){
    caja(hoja,'Barra antipánico',ancho/2,1.02,lado*.075,ancho-.18,.065,.075,acabado('#b6bab8',true));
    letrero(hoja,'EMPUJE\nPARA ABRIR',ancho/2,1.75,lado*.064,.37,.38,lado<0?Math.PI:0,'#326c54');
  }
  letrero(nivel,'PASE DE\nMANGUERA',x1+.13,y+1.85,puertaZ+1.09,.38,.48,Math.PI/2,'#a53640');
  const centroZ=20.4;
  for(let x=x0+1;x<x1-1;x+=1.10)caja(nivel,'Paso peatonal blanco',x,y+.008,centroZ,.52,.012,1.6,'#efede0').userData.sinColision=true;
  // Los apoyos coinciden con límites de plaza, fuera del volumen de los autos.
  for(const x of [44.6,51,60.6,67])for(const z of [2,12]){
    caja(nivel,'Columna estructural de sótano',x,y+1.55,z,.6,3.1,.6,'#deded4');
    caja(nivel,'Zócalo de columna',x,y+.3,z,.62,.6,.62,'#787a74');
  }
  for(const z of [3.5,13])for(let x=43;x<72;x+=3.2){
    for(const dx of [-1.42,1.42])caja(nivel,'Línea blanca de estacionamiento',x+dx,y+.006,z,.055,.012,5.2,'#deded1').userData.sinColision=true;
    coche(nivel,x,y,z,['#8f9697','#e0e1da','#343a3d'][(Math.round(x)+Math.round(z))%3]);
  }
  plazaAccesible(nivel,70,y,23.2);
  coche(nivel,70,y,24,n===-1?'#8a2938':'#242c32');
  for(let x=66.8;x<73;x+=.48){
    const m=caja(nivel,'Rayado de protección accesible',x,y+.009,22,.065,.012,1.4,'#eeeadb');m.rotation.y=-.7;m.userData.sinColision=true;
  }
  for(const z of [6,17]){
    tubo(nivel,'Tubería roja del estacionamiento',[41,y+2.88,z],[74,y+2.88,z],.08,'#a72c38');
    for(const x of [46,57,68]){
      tubo(nivel,'Ramal contra incendios',[x,y+2.88,z-4],[x,y+2.88,z+4],.035,'#a72c38');
      const l=caja(nivel,'Luminaria lineal del estacionamiento',x,y+2.98,z,2.2,.06,.18,'#fbf5df');l.material=acabado('#fbf5df').clone();l.material.emissive.set('#fff6dd');l.material.emissiveIntensity=.65;
    }
  }
  const luz=new T.PointLight('#fff9eb',30,30,2);luz.position.set(59,y+2.8,11);nivel.add(luz);
  nivel.userData.vista={ojo:[73.5,y+1.7,20.4],mira:[61,y+1.35,15]};
  instanciarAutos(nivel);
  return nivel;
}

export function crearSotanosCampus(campus){
  const existente=campus.getObjectByName('Sótanos del campus · video 3 diciembre');if(existente)return existente;
  const s=SOTANOS;
  campus.updateMatrixWorld(true);
  const suelo=campus.getObjectByName('Terreno y plazas'),jardin=campus.getObjectByName('Jardín derecho con entrante en L');
  const hueco={x0:s.x0-.01,x1:s.x1+.01,z0:s.z0-.01,z1:s.z1+.01};
  for(const raiz of [suelo,jardin])raiz.traverse(o=>abrirHuecoVertical(o,hueco));
  const g=new T.Group();g.name='Sótanos del campus · video 3 diciembre';campus.attach(g);
  g.userData={hueco,niveles:new Map(),rutas:[],referencia:'Videos 03/12 · 5.50.51 y 5.51.11 PM'};
  const exterior=grupo(g,'Boca exterior de escalera junto al jardín en L');
  const pizarra=campus.getObjectByName('Base continua del patio de Torre C').material;
  caja(exterior,'Descanso de entrada desde la zona segura',(s.x0+s.x1)/2,s.patio-.12,(s.z0+s.inicio)/2,s.x1-s.x0,.24,s.inicio-s.z0,pizarra);
  // Parapetos negros exteriores y caras blancas hacia el hueco, como en la toma.
  for(const [x,z,w,d] of [[s.x0-.10,(s.inicio+s.z1)/2,.20,s.z1-s.inicio],[s.x1+.1,(s.z0+s.z1)/2,.20,s.z1-s.z0],[(s.x0+s.x1)/2,s.z1+.1,s.x1-s.x0,.20]]){
    caja(exterior,'Pretil negro del acceso',x,s.patio+.49,z,w,.98,d,'#2c2e2f');
    caja(exterior,'Coronación negra del acceso',x,s.patio+1,z,w+.035,.06,d+.035,'#292c2d');
  }
  // La entrada lateral desde la zona segura queda libre; baranda solo ante el vacío.
  for(const x of [s.izquierda+1,s.derecha-1])baranda(exterior,x,s.inicio,s.inicio+.65,s.patio,s.patio-.34);
  for(const n of [-1,-2]){
    const y=cotaSotano(n),arriba=cotaSotano(n+1),mitad=(arriba+y)/2;
    const nivel=estacionamiento(g,n,y);g.userData.niveles.set(n,nivel);
    const esc=grupo(nivel,`Escalera entre ${n+1===0?'patio':'S1'} y S${-n}`);
    tramo(esc,s.derecha,arriba,s.inicio,1,pizarra);tramo(esc,s.izquierda,mitad,s.fin,-1,pizarra);
    caja(esc,'Descanso intermedio de sótano',(s.x0+s.x1)/2,mitad-.12,(s.fin+s.z1)/2,s.x1-s.x0,.24,s.z1-s.fin,pizarra);
    caja(esc,'Descanso de llegada al sótano',(s.x0+s.x1)/2,y-.12,(s.z0+s.inicio)/2,s.x1-s.x0,.24,s.inicio-s.z0,pizarra);
    // Cerramiento por nivel con un vano real hacia el estacionamiento en el lateral oeste.
    for(const [x,z,w,d] of [[s.x1+.11,(s.z0+s.z1)/2,.22,s.z1-s.z0],[(s.x0+s.x1)/2,s.z1+.11,s.x1-s.x0,.22],[(s.x0+s.x1)/2,s.z0-.11,s.x1-s.x0,.22],
      [s.x0-.11,(s.inicio+s.z1)/2,.22,s.z1-s.inicio]])pared(esc,'Pared marfil de caja de escalera',x,z,w,d,y,s.altura);
    // Pasamanos de pared siguen cada tramo y el descanso sin atravesar los vanos.
    tubo(esc,'Pasamanos del descanso',[s.x0+.25,mitad+1,s.z1-.20],[s.x1-.25,mitad+1,s.z1-.20]);
    tubo(esc,'Tubería roja vertical',[s.x1-.3,y+.3,s.z0+.32],[s.x1-.3,arriba+.12,s.z0+.32],.085,'#a72c38');
    tubo(esc,'Ramal rojo sobre la salida',[s.x0+.1,y+2.65,s.z0+.32],[s.x1-.3,y+2.65,s.z0+.32],.08,'#a72c38');
    tubo(esc,'Tubería roja secundaria',[s.x1-.58,y+.3,s.z0+.32],[s.x1-.58,arriba+.12,s.z0+.32],.035,'#a72c38');
    const valvula=tubo(esc,'Conexión para manguera',[s.x1-.3,y+.34,s.z0+.32],[s.x1-.75,y+.34,s.z0+.32],.055,'#bca470');
    valvula.userData.sinColision=true;
    letrero(esc,`S${-n}\nSÓTANO`,s.x1-.125,y+1.65,s.z0+.85,.57,.53,-Math.PI/2,'#367665');
    letrero(esc,'USE EL\nPASAMANOS',(s.x0+s.x1)/2,mitad+1.75,s.z1-.015,.52,.52,Math.PI,'#216a9e');
    const luz=caja(esc,'Luminaria del descanso',(s.x0+s.x1)/2,mitad+2.55,s.z1-.09,.43,.15,.13,'#fff4d7');luz.userData.sinColision=true;
    const punto=new T.PointLight('#fff3dc',5,8,2);punto.position.set(77.25,mitad+2.25,25.2);esc.add(punto);
    g.userData.rutas.push({nivel:n,desde:arriba,hasta:y,puntos:[[s.derecha,s.z0+.65],[s.derecha,s.fin+.75],[s.izquierda,s.fin+.75],[s.izquierda,s.z0+.8],[73.5,s.puertaZ]]});
  }
  // Remate junto a la celosía: conserva la vegetación existente, sin plantas dentro del hueco.
  letrero(exterior,'USE EL\nPASAMANOS',s.x1-.13,s.patio-.62,24.9,.47,.47,-Math.PI/2);
  g.userData.vistas={entrada:{ojo:[70.4,2.15,19.6],mira:[77.2,-.6,23.2]},
    '-1':g.userData.niveles.get(-1).userData.vista,'-2':g.userData.niveles.get(-2).userData.vista};
  campus.updateMatrixWorld(true);ajustarPizarraFinal(g);detallarAccesoSotanos(campus,g);campus.updateMatrixWorld(true);return g;
}
