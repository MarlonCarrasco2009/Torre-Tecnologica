import * as T from 'three';
import {CONFIG} from './config.js';
import {zTorreC} from './franja-campus.js';
import {GRIS_TORRE_A,grisTorreC} from './acabado-gris-a-c.js';

// Referencia de maqueta enviada el 27/11: solo la franja de aulas de C.
// Los tonos exteriores se contrastan con el video 26/11 (fotogramas 02 y 06).
const materiales=new Map(),cubo=new T.BoxGeometry(1,1,1),tubo=new T.CylinderGeometry(1,1,1,10);
function panelRedondeado(horizontal){
  const s=new T.Shape(),r=.09;
  s.moveTo(-.5+r,-.5);s.lineTo(.5-r,-.5);s.quadraticCurveTo(.5,-.5,.5,-.5+r);
  s.lineTo(.5,.5-r);s.quadraticCurveTo(.5,.5,.5-r,.5);s.lineTo(-.5+r,.5);
  s.quadraticCurveTo(-.5,.5,-.5,.5-r);s.lineTo(-.5,-.5+r);s.quadraticCurveTo(-.5,-.5,-.5+r,-.5);
  const geo=new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false,curveSegments:3});geo.translate(0,0,-.5);
  if(horizontal)geo.rotateX(-Math.PI/2);return geo;
}
const planoRedondo=panelRedondeado(true),respaldoRedondo=panelRedondeado(false);
const C={pared:'#cec8bd',piso:'#c9bca7',azul:'#23567e',asiento:'#2e3e4b',sobre:'#ddd5c6',metal:'#777d7b'};
function textura(color,tipo){
  const c=document.createElement('canvas');c.width=c.height=256;
  const ctx=c.getContext('2d'),data=ctx.createImageData(256,256);
  const rgb=new T.Color(color).convertLinearToSRGB().toArray().map(v=>v*255);
  let seed=271126;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const hash=(x,y)=>{const a=Math.sin(((x%8+8)%8)*127.1+((y%8+8)%8)*311.7+27)*43758.54;return a-Math.floor(a);};
  function nubeSuave(x,y){
    const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,s=u*u*(3-2*u),t=v*v*(3-2*v);
    return T.MathUtils.lerp(T.MathUtils.lerp(hash(a,b),hash(a+1,b),s),T.MathUtils.lerp(hash(a,b+1),hash(a+1,b+1),s),t)-.5;
  }
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const i=(y*256+x)*4;
    const grano=(random()-.5)*(tipo==='piso'?.026:.045);
    const nube=nubeSuave(x/32,y/32)*.035;
    const junta=tipo==='piso'&&(x<1||y<1)?.82:1;
    for(let k=0;k<3;k++)data.data[i+k]=rgb[k]*(1+grano+nube)*junta;
    data.data[i+3]=255;
  }
  ctx.putImageData(data,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t;
}
function material(color,tipo='mate',u=1,v=1){
  const key=[color,tipo,u.toFixed(2),v.toFixed(2)].join('|');if(materiales.has(key))return materiales.get(key);
  const m=new T.MeshStandardMaterial({color,roughness:tipo==='metal'?.47:.86,metalness:tipo==='metal'?.35:0});
  if(tipo==='concreto'||tipo==='piso'){
    m.color.set('white');m.map=textura(color,tipo);m.map.repeat.set(u,v);
    m.bumpMap=m.map.clone();m.bumpMap.colorSpace=T.NoColorSpace;m.bumpMap.needsUpdate=true;m.bumpScale=tipo==='piso'?.003:.009;
    m.roughness=tipo==='piso'?.72:.96;
  }
  materiales.set(key,m);return m;
}
function sombraContacto(m){
  const c=document.createElement('canvas');c.width=16;c.height=128;const ctx=c.getContext('2d'),d=ctx.createImageData(16,128);
  for(let y=0;y<128;y++)for(let x=0;x<16;x++){
    const t=y/127,valor=255*(1-.46*Math.exp(-t*15)-.24*Math.exp(-(1-t)*17)),i=(y*16+x)*4;
    d.data[i]=d.data[i+1]=d.data[i+2]=valor;d.data[i+3]=255;
  }
  ctx.putImageData(d,0,0);m.aoMap=new T.CanvasTexture(c);m.aoMapIntensity=1;return m;
}
let paredCorredor,paredInterior;

export function amueblarAulaC(sala,{desde,hasta,tipoMobiliario='mesas',uso='Aula'}){
  paredCorredor??=grisTorreC();
  paredInterior??=sombraContacto(material(C.pared,'concreto',1.4,1.4));
  const fondoReal=(zTorreC(hasta+1)-zTorreC(desde+1))*CONFIG.escalaLongitudinalCampus;
  const pavimento=sala.getObjectByName('Pavimento del ambiente');
  pavimento.material=material(C.piso,'piso',15.8/.65,fondoReal/.65);
  sala.traverse(o=>{
    if(!o.isMesh)return;
    if(o.name==='Tabique del corredor'||o.name==='Dintel del acceso'||o.name==='Retorno de acceso'){
      // +X mira al corredor; la cara de aula mantiene el acabado claro de la maqueta.
      o.material=[paredCorredor,paredInterior,paredInterior,paredInterior,paredInterior,paredInterior];
    }else if(o.name==='Separación entre ambientes')o.material=paredInterior;
    else if(o.name==='Hoja opaca')o.material=material(C.azul);
    else if(o.name==='Jamba de puerta'||o.name==='Marco superior')o.material=material('#315d7c','metal');
  });
  const g=new T.Group();g.name='Mesas y sillas · referencia de aulas';sala.add(g);
  g.userData.mobiliarioAula=true;
  const centro=(desde+hasta)/2;g.position.z=centro;
  // Preserva medidas del mobiliario al compactar el campus; las filas se colocan
  // en la profundidad final disponible, no en el croquis antes de deformarlo.
  g.userData.conservarForma=true;g.scale.z=1/CONFIG.escalaLongitudinalCampus;
  const origen=zTorreC(centro+1)*CONFIG.escalaLongitudinalCampus;
  const z0=zTorreC(desde+1)*CONFIG.escalaLongitudinalCampus-origen;
  const z1=zTorreC(hasta+1)*CONFIG.escalaLongitudinalCampus-origen;
  const lotes=new Map(),asientos=[],mesas=[];
  function pieza(tipo,color,x,y,z,w,h,d,rx=0){
    const key=tipo+'|'+color;let lote=lotes.get(key);
    if(!lote){lote={tipo,color,matrices:[]};lotes.set(key,lote);}
    const o=new T.Object3D();o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.x=rx;o.updateMatrix();lote.matrices.push(o.matrix.clone());
  }
  function silla(x,z,paleta=false){
    asientos.push({x,z,paleta});
    const color=paleta?'#225f99':C.asiento;
    pieza('plano',color,x,.46,z,.48,.065,.46);
    pieza('respaldo',color,x,.70,z-.21,.48,.44,.055,-.09);
    for(const dx of [-.19,.19])for(const dz of [-.17,.17])pieza('tubo',C.azul,x+dx,.23,z+dz,.016,.46,.016);
    for(const dx of [-.19,.19])pieza('tubo',C.azul,x+dx,.64,z-.20,.016,.42,.016);
    if(paleta){pieza('plano','#b48e60',x+.17,.76,z+.21,.45,.045,.36);pieza('tubo',C.azul,x+.24,.59,z+.20,.017,.32,.017);}
  }
  // Reserva un pasillo docente y separación real entre respaldos y tableros.
  // Las aulas más cortas necesitan menos filas, no muebles superpuestos.
  const paletas=tipoMobiliario==='paletas',pasoMinimo=paletas?1.30:1.82;
  const espacioFilas=Math.max(0,fondoReal-3.70);
  const filas=Math.max(1,Math.min(5,1+Math.floor(espacioFilas/pasoMinimo)));
  const paso=filas>1?espacioFilas/(filas-1):0;
  const informatica=/informática/i.test(uso);
  for(let fila=0;fila<filas;fila++)for(const x of [-7.8,-4.6,-1.4,1.4]){
    const z=z0+1.45+fila*paso;
    if(paletas){silla(x,z,true);continue;}
    mesas.push({x,z,ancho:1.84,fondo:.68});
    pieza('plano',C.sobre,x,.775,z,1.84,.055,.68);
    pieza('cubo','#b1a99a',x,.742,z,1.81,.018,.65);
    pieza('cubo',C.azul,x,.66,z+.18,1.68,.10,.035);
    for(const dx of [-.78,.78])for(const dz of [-.25,.25])pieza('tubo',C.azul,x+dx,.37,z+dz,.022,.74,.022);
    silla(x-.44,z-.54);silla(x+.44,z-.54);
    pieza('cubo','#9d9d96',x,.40,z+.13,1.55,.025,.34);
    for(const dx of [-.78,.78])for(const dz of [-.25,.25])pieza('tubo','#303839',x+dx,.035,z+dz,.027,.07,.027);
    if(informatica)for(const dx of [-.44,.44]){
      pieza('cubo','#343b40',x+dx,.81,z+.10,.27,.025,.20);
      pieza('cubo','#5c666a',x+dx,.98,z+.22,.035,.31,.035);
      pieza('cubo','#303a40',x+dx,1.19,z+.22,.59,.36,.048);
      pieza('cubo','#536d7e',x+dx,1.19,z+.19,.54,.30,.008);
      pieza('cubo','#565e61',x+dx,.815,z-.18,.42,.026,.14);
    }
  }
  // Pizarra y mesa del docente junto al testero; equipamiento sin marcas inventadas.
  pieza('cubo','#536d7e',-2.5,1.94,z1-.15,5.7,1.36,.065);
  pieza('cubo','#e4e4da',-2.5,1.94,z1-.19,5.5,1.20,.02);
  pieza('cubo','#a7afac',-2.5,1.25,z1-.25,5.65,.045,.19);
  pieza('cubo','#404d52',-.9,1.29,z1-.25,.20,.045,.085);
  for(const [i,col] of ['#345b87','#933b39','#323e40'].entries())pieza('tubo',col,-1.3-i*.18,1.29,z1-.24,.015,.13,.015,Math.PI/2);
  pieza('cubo',C.sobre,1.9,.775,z1-.65,1.65,.055,.65);
  for(const dx of [-.69,.69])for(const dz of [-.25,.25])pieza('tubo',C.azul,1.9+dx,.37,z1-.65+dz,.022,.74,.022);
  pieza('cubo','#b7b0a0',2.35,.45,z1-.65,.55,.55,.54);
  for(const y of [.3,.49,.66])pieza('cubo','#777e7d',2.35,y,z1-.93,.20,.025,.02);
  pieza('cubo','#f0ebe0',1.7,.815,z1-.65,.32,.018,.24);
  pieza('cubo','#355b79',1.7,.831,z1-.65,.33,.014,.25);
  // Rodapié, canalización, enchufes y luces sin invadir el paso de las puertas.
  for(const z of [z0+.10,z1-.10])pieza('cubo','#8b8b83',-3.05,.065,z,14.4,.13,.045);
  pieza('cubo','#8b8b83',-10.25,.065,(z0+z1)/2,.045,.13,fondoReal-.2);
  pieza('cubo','#d6d3c8',-10.23,.45,(z0+z1)/2,.035,.075,fondoReal-.35);
  for(let z=z0+1.2;z<z1-.5;z+=2.4){
    pieza('cubo','#eeeae0',-10.20,.45,z,.055,.13,.16);
    for(const dz of [-.04,.04])pieza('cubo','#515a5a',-10.165,.45,z+dz,.009,.035,.016);
  }
  for(const x of [-6.6,-1.2])for(let z=z0+1.5;z<z1-.65;z+=2.6){
    pieza('cubo','#939c9c',x,3.72,z,1.3,.085,.25);
    pieza('cubo','#fff5df',x,3.67,z,1.20,.018,.19);
    for(const dx of [-.5,.5])pieza('tubo','#949e9e',x+dx,3.96,z,.012,.43,.012);
  }
  for(const lote of lotes.values()){
    const metal=lote.color===C.azul,geo={tubo,cubo,plano:planoRedondo,respaldo:respaldoRedondo}[lote.tipo];
    const m=new T.InstancedMesh(geo,material(lote.color,metal?'metal':'mate'),lote.matrices.length);
    if(lote.color==='#fff5df'){m.material.emissive.set('#fff5df');m.material.emissiveIntensity=.45;}
    m.name='Mobiliario de aula · '+lote.color;m.castShadow=m.receiveShadow=true;
    lote.matrices.forEach((matrix,i)=>m.setMatrixAt(i,matrix));m.instanceMatrix.needsUpdate=true;m.computeBoundingBox();m.computeBoundingSphere();g.add(m);
  }
  g.userData.distribucion={filas,columnas:4,paso,fondoReal,pasoMinimo,mesas:paletas?0:filas*4,paletas:paletas?filas*4:0,tipoMobiliario,informatica,referencia:'Distribución de planos; acabados de la maqueta; equipos interiores ilustrativos'};
  g.userData.asientos=asientos;g.userData.mesas=mesas;g.userData.limites={z0,z1};
  return g;
}

export function acabadoFachadaAulasC(fachada){
  // Solo el acabado de la franja de aulas; no se altera la geometría ni la planta baja.
  fachada.traverse(o=>{
    if(!o.isMesh)return;
    const tonos={'Antepecho del corredor':GRIS_TORRE_A,'Albardilla clara':'#c7c5be','Franja horizontal de losa':GRIS_TORRE_A,'Pilar retranqueado del corredor':'#65666a','Muro exterior oeste':GRIS_TORRE_A,'Testero de concreto':GRIS_TORRE_A};
    const color=tonos[o.name];if(!color)return;
    if(color===GRIS_TORRE_A){o.material=grisTorreC();return;}
    const frente=material(color,'concreto',Math.max(1,o.scale.z/3.5),Math.max(.4,o.scale.y/3.5));
    const lateral=material(color,'concreto',Math.max(1,o.scale.x/3.5),Math.max(.4,o.scale.y/3.5));
    const intrados=material('#878078','concreto',Math.max(1,o.scale.x/3.5),Math.max(1,o.scale.z/3.5));
    o.material=[frente,frente,lateral,intrados,lateral,lateral];
  });
}
