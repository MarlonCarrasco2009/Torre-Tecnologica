import * as T from 'three';
import {CONFIG} from './config.js';
import {ACCESO_C} from './subterraneo-c.js';
import {plantarCobertura,tierraJardin} from './vegetacion.js';
import {seccionesTesteroC} from './fachada-exterior-c.js';
import {ajustarX} from './franja-campus.js';

// Encuentro entre el pequeño panel escalonado y el muro de C.
export const FIN_PANEL_PEATONAL=-37.05;
export const COTA_PANEL_PEATONAL=ACCESO_C.nivel+4.08;

// Frente actualizado con el video del 30/11, 16:28 (38.21 s).
// Se conserva la ubicación de la rampa. Las dimensiones son aproximadas.
const cubo=new T.BoxGeometry(1,1,1),materiales=new Map();
function acabado(color,metal=false){
  const clave=color+metal;
  if(!materiales.has(clave))materiales.set(clave,new T.MeshStandardMaterial({color,roughness:metal?.49:.9,metalness:metal?.5:0}));
  return materiales.get(clave);
}
function caja(g,n,x,y,z,w,h,d,color,metal=false){
  const m=new T.Mesh(cubo,typeof color==='string'?acabado(color,metal):color);
  m.name=n;m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;g.add(m);return m;
}
function cemento(color){
  const c=document.createElement('canvas');c.width=c.height=256;
  const ctx=c.getContext('2d'),p=ctx.createImageData(256,256);
  let seed=2511;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const i=(y*256+x)*4,v=237+(rand()-.5)*20+4*Math.sin(x*.15)*Math.cos(y*.08);
    p.data[i]=v;p.data[i+1]=v;p.data[i+2]=v-1;p.data[i+3]=255;
  }
  ctx.putImageData(p,0,0);
  const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const bump=map.clone();bump.colorSpace=T.NoColorSpace;bump.needsUpdate=true;
  return new T.MeshStandardMaterial({color,map,bumpMap:bump,bumpScale:.012,roughness:.93});
}
// Letras corpóreas. Las curvas se extruyen, no son un cartel pegado al dintel.
function digito(n){
  const s=new T.Shape();
  if(n==='3'){
    s.moveTo(.04,.94);s.bezierCurveTo(.55,1.12,.82,.87,.54,.55);s.bezierCurveTo(.9,.35,.64,-.12,.04,.04);
    s.lineTo(.06,.22);s.bezierCurveTo(.55,.06,.65,.49,.22,.46);s.lineTo(.22,.62);
    s.bezierCurveTo(.6,.59,.62,.92,.06,.78);s.closePath();
  }else if(n==='9'){
    s.moveTo(.07,.04);s.bezierCurveTo(.73,-.13,.82,.46,.68,.81);s.bezierCurveTo(.52,1.2,-.04,1.05,.02,.64);
    s.bezierCurveTo(.04,.37,.35,.31,.55,.47);s.bezierCurveTo(.53,.19,.31,.13,.08,.21);s.closePath();
    const h=new T.Path();h.absellipse(.34,.72,.17,.15,0,2*Math.PI,true);s.holes.push(h);
  }else{
    s.moveTo(.66,.98);s.lineTo(.10,.98);s.lineTo(.04,.47);s.bezierCurveTo(.54,.64,.65,.16,.05,.21);
    s.lineTo(.05,.04);s.bezierCurveTo(.9,-.15,.87,.75,.24,.66);s.lineTo(.27,.81);s.lineTo(.66,.81);s.closePath();
  }
  return new T.ExtrudeGeometry(s,{depth:.06,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.008,bevelThickness:.008,curveSegments:12});
}
let materialSansevieria,materialDesgaste;
function sansevierias(g,x,y,z,w){
  if(!materialSansevieria){
    const c=document.createElement('canvas');c.width=64;c.height=256;
    const ctx=c.getContext('2d'),p=ctx.createImageData(64,256);
    for(let yy=0;yy<256;yy++)for(let xx=0;xx<64;xx++){
      const i=(yy*64+xx)*4,borde=xx<5||xx>58;
      const banda=Math.sin(yy*.61+Math.sin(xx*.28))*9+Math.sin(yy*1.8+xx*.4)*4;
      p.data[i]=(borde?157:54)+banda;p.data[i+1]=(borde?148:79)+banda;
      p.data[i+2]=(borde?72:47)+banda;p.data[i+3]=255;
    }
    ctx.putImageData(p,0,0);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    materialSansevieria=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.86});
  }
  const vertices=[],uv=[];
  const v=(a,altura,rad,lat,ancho)=>[Math.cos(a)*rad-Math.sin(a)*lat*ancho,altura,Math.sin(a)*rad+Math.cos(a)*lat*ancho];
  for(let i=0;i<Math.floor(w*9);i++){
    const px=x-w/2+.15+(i*.337)%(w-.3),pz=z+Math.sin(i*2.4)*.31;
    for(let k=0;k<5;k++){
      const a=i*2.4+k*1.4,h=.62+(.5+.5*Math.sin(i*4.7+k))* .80;
      for(let j=0;j<5;j++){
        const a0=j/5,a1=(j+1)/5;
        for(const [t,l] of [[a0,-1],[a1,-1],[a0,1],[a0,1],[a1,-1],[a1,1]]){
          const p=v(a,h*t,.03+.18*t*t,l,.055*(1-t)+.006);
          vertices.push(p[0]+px,p[1]+y,p[2]+pz);
          uv.push((l+1)/2,t);
        }
      }
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  const hojas=new T.Mesh(geo,materialSansevieria);hojas.name='Sansevierias de la jardinera exterior';hojas.castShadow=true;hojas.receiveShadow=true;hojas.userData.sinColision=true;hojas.userData.conservarUV=true;g.add(hojas);
}
// Una textura compartida añade escurridos y desconchados sin aumentar el relieve.
function desgasteJardinera(){
  if(materialDesgaste)return materialDesgaste;
  const c=document.createElement('canvas');c.width=512;c.height=256;const ctx=c.getContext('2d');
  let semilla=3011;const rand=()=>((semilla=Math.imul(semilla,1664525)+1013904223>>>0)/4294967296);
  const pie=ctx.createLinearGradient(0,216,0,256);pie.addColorStop(0,'rgba(64,59,46,0)');pie.addColorStop(1,'rgba(64,59,46,.22)');ctx.fillStyle=pie;ctx.fillRect(0,216,512,40);
  for(let i=0;i<210;i++){
    const x=rand()*512,h=4+rand()*65,desdeArriba=i%4===0;
    ctx.strokeStyle=`rgba(83,79,65,${.025+rand()*.13})`;ctx.lineWidth=.3+rand()*.9;
    ctx.beginPath();ctx.moveTo(x,desdeArriba?0:256);ctx.lineTo(x+rand()*3,desdeArriba?h:256-h);ctx.stroke();
  }
  for(let i=0;i<60;i++){ctx.fillStyle=`rgba(101,100,89,${.15+rand()*.22})`;ctx.fillRect(rand()*512,rand()*2,1+rand()*6,1+rand()*2);}
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  materialDesgaste=new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:1});return materialDesgaste;
}
function detallePlano(g,n,x,y,z,w,h,material){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),material);m.name=n;m.position.set(x,y,z);m.rotation.y=Math.PI;
  m.userData.sinColision=true;m.userData.conservarUV=true;m.receiveShadow=true;g.add(m);return m;
}
export function crearCocheraVideo(extras,perimetro,torreB=null){
  for(const n of ['Cerco integrado del acceso de Torre C','Muro frontal del Ingreso separado']){
    const anterior=perimetro.getObjectByName(n);if(anterior)anterior.removeFromParent();
  }
  const acceso=extras.getObjectByName('Acceso al subterráneo · Torre C');
  acceso.getObjectByName('Caseta de registro vehicular')?.removeFromParent();
  // Los dos rótulos provisionales se sustituyen por la numeración y la ventana observadas.
  for(const o of [...acceso.children])if(o.isMesh&&o.geometry.type==='PlaneGeometry'&&o.position.z<-39) o.removeFromParent();
  for(const o of [...acceso.children])if(o.isMesh&&o.geometry.type==='PlaneGeometry'&&Math.abs(o.position.x-ACCESO_C.xCaseta)<.01)o.removeFromParent();
  const g=new T.Group();g.name='Cochera y fachada · video 25 noviembre';g.position.z=-39;
  g.userData.referencia='Video 30 noviembre 2026, 16:28:37 · frente exterior';
  g.scale.z=1/CONFIG.escalaLongitudinalCampus;g.userData.conservarForma=true;extras.add(g);
  const y=ACCESO_C.nivel,x=ACCESO_C.x,w=ACCESO_C.ancho;
  // El extremo se obtiene de la fachada construida de B, no de la huella
  // conceptual de CONFIG, que no incluye los retranqueos de sus plantas.
  const limiteB=new T.Box3();
  if(torreB){
    torreB.updateWorldMatrix(true,true);
    for(const paño of torreB.getObjectsByProperty('name','Paño saliente de la fachada trasera · Torre B'))limiteB.expandByObject(paño,true);
  }
  // Compactar el frente rígido desde el eje del portón, como la rampa.
  // Los extremos ya adosados a las torres absorben la diferencia de ancho.
  const desfase=ajustarX(x)-x-ajustarX(0);
  const hastaB=(limiteB.isEmpty()?-8.3:limiteB.min.x)-desfase;
  const finC=CONFIG.torres.C.x+Math.max(...seccionesTesteroC(-39.8).map(p=>p.x+p.ancho/2))-desfase;
  g.userData.extremoCercoB=hastaB;
  const blanco=cemento('#e4e2da'),gris=cemento('#777975'),piso=cemento('#92938c');
  const acero='#818789',oscuro='#5b6264',marfil='#deded4';
  for(const lado of [-1,1])caja(g,'Jamba blanca de portón',x+lado*(w/2+.17),y+2.17,.05,.34,4.34,.6,blanco);
  caja(g,'Dintel blanco 3395',x,y+4.30,.05,w+.68,.65,.66,blanco);
  const numero=new T.Group();numero.name='Número 3395 en relieve';numero.position.set(x+.63,y+4.13,-.292);numero.rotation.y=Math.PI;g.add(numero);
  [...'3395'].forEach((n,i)=>{const m=new T.Mesh(digito(n),acabado('#909394',true));m.scale.setScalar(.43);m.position.x=i*.35-.72;m.castShadow=true;numero.add(m);});
  for(const lado of [-1,1]){
    const hoja=new T.Group();hoja.name='Hoja del portón de cochera';hoja.position.set(x+lado*(w/2-.055),y,.0);
    Object.assign(hoja.userData,{puerta:true,puertaInteractiva:true,abierta:false,anguloAbierto:lado*Math.PI*.49,grupoPuertas:'porton-3395',colisionDinamica:true});g.add(hoja);
    const ancho=w/2-.065,centro=-lado*ancho/2;
    caja(hoja,'Panel opaco de acero galvanizado',centro,.91,0,ancho,1.78,.07,acero,true);
    const nervios=new T.InstancedMesh(cubo,acabado('#747b7d',true),19),obj=new T.Object3D();
    for(let i=0;i<19;i++){obj.position.set(-lado*(.06+i*(ancho-.12)/18),.91,-.05);obj.scale.set(.027,1.78,.028);obj.updateMatrix();nervios.setMatrixAt(i,obj.matrix);}
    nervios.name='Nervaduras verticales del portón';nervios.castShadow=true;hoja.add(nervios);
    for(const yy of [.04,1.81,3.60,3.94])caja(hoja,'Travesaño de portón',centro,yy,0,ancho,.075,.10,oscuro,true);
    for(let i=0;i<=16;i++)caja(hoja,'Barrote cuadrado del portón',-lado*(.035+i*(ancho-.07)/16),2.88,0,.035,2.08,.045,acero,true);
    caja(hoja,'Montante central',-lado*(ancho-.025),1.99,0,.065,3.94,.10,oscuro,true);
    caja(hoja,'Cerradura y tirador',-lado*(ancho-.12),1.31,-.082,.04,.31,.045,'#4b5355',true);
    for(const yy of [.38,1.6,3.4])caja(hoja,'Bisagra de portón',0,yy,.06,.11,.13,.10,oscuro,true);
  }
  // Caseta a la derecha del paso peatonal al mirar desde la calle.
  const cx=ACCESO_C.xCaseta,caseta=new T.Group();caseta.name='Caseta blanca según video exterior';g.add(caseta);
  caja(caseta,'Cuerpo de caseta',cx,y+1.92,1.50,3.32,3.84,2.6,blanco);
  caja(caseta,'Hueco oscuro de ventana',cx,y+2.02,.16,2.26,1.27,.12,'#424d4c');
  const vidrio=new T.MeshStandardMaterial({color:'#72817d',metalness:.56,roughness:.14,envMapIntensity:1.2});
  caja(caseta,'Cristal reflectante de vigilancia',cx,y+2.02,.08,2.12,1.13,.03,vidrio);
  for(const dx of [-1.09,1.09])caja(caseta,'Marco de aluminio',cx+dx,y+2.02,.035,.035,1.2,.06,acero,true);
  for(const yy of [1.43,2.61])caja(caseta,'Marco de aluminio',cx,y+yy,.035,2.2,.035,.06,acero,true);
  caja(caseta,'Alféizar blanco',cx,y+1.39,-.02,2.38,.09,.26,blanco);
  caja(caseta,'Zócalo de caseta',cx,y+.07,.06,3.33,.14,.08,'#8d8c86');
  caja(caseta,'Basamento saliente de caseta',cx,y+.32,.10,3.34,.64,.44,blanco);
  caja(caseta,'Aplique rectangular gris',cx-1.37,y+2.87,-.04,.33,.17,.23,oscuro,true);
  caja(caseta,'Difusor inferior del aplique',cx-1.37,y+2.78,-.045,.29,.019,.19,'#eee8d8');
  const tuboVentila=new T.Mesh(new T.TorusGeometry(.09,.018,8,24),acabado('#b3b1a6',true));
  tuboVentila.name='Aro de ventilación bajo la ventana';tuboVentila.position.set(cx+1.10,y+.77,.12);caseta.add(tuboVentila);
  const huecoVentila=new T.Mesh(new T.CircleGeometry(.075,24),acabado('#41423e'));
  huecoVentila.position.copy(tuboVentila.position);huecoVentila.position.z+=.007;huecoVentila.rotation.y=Math.PI;caseta.add(huecoVentila);
  // Dos hojas caladas y tres contrahuellas observadas en 30–34 s.
  const peatonX=-39.88,anchoPeaton=2.18,subida=.45;
  for(let i=0;i<3;i++)caja(g,'Peldaño del acceso peatonal',peatonX,y+(i+1)*.15/2,-1.18+i*.34,
    anchoPeaton+.12,(i+1)*.15,.35,piso);
  caja(g,'Descanso del portal peatonal',peatonX,y+subida/2,.01,anchoPeaton+.12,subida,1.00,piso);
  // Tres peldaños interiores enlazan la cota existente sin bloquear el recorrido.
  for(let i=0;i<3;i++)caja(g,'Enlace interior del portal',peatonX,y+(3-i)*.15/2,.68+i*.34,
    anchoPeaton+.12,(3-i)*.15,.35,piso);
  for(const lado of [-1,1]){
    caja(g,'Jamba de puerta peatonal',peatonX+lado*(anchoPeaton/2+.035),y+subida+1.55,.04,.075,3.10,.10,acero,true);
    const hoja=new T.Group();hoja.name='Puerta peatonal calada de Torre C';hoja.position.set(peatonX+lado*(anchoPeaton/2-.012),y+subida,.03);g.add(hoja);
    Object.assign(hoja.userData,{puerta:true,puertaInteractiva:true,abierta:false,anguloAbierto:lado*Math.PI/2,grupoPuertas:'peatonal-c-video-3011',colisionDinamica:true});
    const wHoja=anchoPeaton/2-.028,centro=-lado*wHoja/2;
    for(const yy of [.11,.76,2.36,3.04])caja(hoja,'Travesaño de puerta peatonal',centro,yy,0,wHoja,.055,.075,acero,true);
    caja(hoja,'Zócalo metálico de puerta peatonal',centro,.10,0,wHoja,.20,.055,acero,true);
    for(let i=0;i<=7;i++)caja(hoja,'Barrote de puerta peatonal',-lado*i*wHoja/7,1.56,0,i%7===0?.055:.025,2.99,.045,acero,true);
    for(const yy of [.44,1.52,2.73])caja(hoja,'Bisagra peatonal',0,yy,.045,.085,.12,.075,oscuro,true);
    caja(hoja,'Tirador peatonal',-lado*(wHoja-.10),1.35,-.065,.03,.30,.045,oscuro,true);
  }
  caja(g,'Dintel metálico del paso peatonal',peatonX,y+subida+3.12,.04,anchoPeaton+.16,.09,.11,acero,true);
  g.userData.tramosJardin=[];
  // El muro propio de C cierra el tramo macizo. Las celosías se colocan en
  // los vanos laterales; no se superponen sobre esa fachada.
  for(const [a,b,tipo] of [[-57.8,-51.15,'celosia'],[-38.70,FIN_PANEL_PEATONAL,'celosia'],[FIN_PANEL_PEATONAL,finC,'bajo'],[finC,hastaB,'celosia']]){
    const cx=(a+b)/2,an=b-a;
    if(tipo==='bajo'){
      g.userData.tramosJardin.push({a:a+.015,b:b-.015,altura:.87,altas:false});
      continue;
    }
    {
      const juntoPuerta=a===-38.70;
      // Al lado del portal hay dos piezas separadas con remate escalonado,
      // sin la viga superior que sí remata los paños largos.
      const paneles=juntoPuerta?[[a,a+.99,4.08,1.25],[a+1.05,b,3.74,1.25]]:[[a,b,3.95,0]];
      if(juntoPuerta)caja(g,'Zócalo de celosías junto al portal',cx,y+.625,-.105,an,1.25,.19,blanco);
      for(const [izq,der,alto,arranque] of paneles){
        const forma=new T.Shape();forma.moveTo(izq,arranque);forma.lineTo(der,arranque);forma.lineTo(der,alto);forma.lineTo(izq,alto);forma.closePath();
        for(let xx=izq+.22,i=0;xx<der-.2;xx+=.39,i++){
          const base=juntoPuerta?1.65+(i%2)*.34:.82+(i%3)*.12;
          const h=juntoPuerta?alto-.28-base:[2.36,1.79,2.72,2.14][i%4];
          const hole=new T.Path();hole.moveTo(xx,base);hole.lineTo(xx,base+h);hole.lineTo(xx+.125,base+h);hole.lineTo(xx+.125,base);hole.closePath();forma.holes.push(hole);
        }
        const m=new T.Mesh(new T.ExtrudeGeometry(forma,{depth:.19,bevelEnabled:false}),blanco);m.name='Celosía blanca con ranuras alternadas';m.position.set(0,y,-.20);m.castShadow=m.receiveShadow=true;g.add(m);
      }
      const altas=!juntoPuerta;
      g.userData.tramosJardin.push({a:a+.015,b:b-.015,altura:altas?1.18:.87,altas});
      if(!juntoPuerta){
        for(let xx=a+1.35;xx<b-.3;xx+=1.35)caja(g,'Junta entre paneles de celosía',xx,y+2.05,-.205,.025,3.80,.014,'#a8aaa1');
        caja(g,'Coronación blanca de celosía',cx,y+4.01,-.105,an,.12,.26,blanco);
      }
    }
  }
  // Caja metálica y marca amarilla visibles al inicio. Su posición a lo largo
  // del frente se estima por la secuencia; el video no da una planta acotada.
  const cajaX=finC+1.10;
  caja(g,'Caja de servicio en jardinera',cajaX,y+1.67,-1.02,.82,.90,.36,gris);
  caja(g,'Tapa metálica de caja de servicio',cajaX,y+1.67,-1.208,.67,.73,.025,'#7c807f',true);
  caja(g,'Cierre de caja de servicio',cajaX-.25,y+1.64,-1.25,.07,.12,.055,acero,true);
  g.userData.marcaX=finC+2.45;
  // UV en unidades constantes para que el poro no se estire entre paños.
  g.updateMatrixWorld(true);
  g.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.userData.conservarUV||!o.material.map||o.geometry===cubo&&o.material===tierraJardin())return;
    const geo=o.geometry.clone(),p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv;
    if(!uv)return;for(let i=0;i<p.count;i++){const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));uv.setXY(i,(ny>.6?p.getX(i)*o.scale.x:nx>.6?p.getZ(i)*o.scale.z:p.getX(i)*o.scale.x)/2,(ny>.6?p.getZ(i)*o.scale.z:p.getY(i)*o.scale.y)/2);}o.geometry=geo;
  });
  g.userData.ejeCompactacionX=x;
  return g;
}

export function construirJardinerasExteriores(g,frente){
  const fondo=-.20,y=ACCESO_C.nivel,blanco=g.getObjectByName('Jamba blanca de portón').material;
  for(const {a,b,altura,altas} of g.userData.tramosJardin){
    // Corona ancha y suelo retirado del machón: las plantas no quedan enterradas en él.
    const centro=(a+b)/2,ancho=b-a;
    const contorno=[[a+.12,frente],[b-.12,frente],[b,frente+.18],[b,fondo],[a,fondo],[a,frente+.18]];
    const forma=new T.Shape(contorno.map(([x,z])=>new T.Vector2(x,-z)));
    const interior=[[a+.20,frente+.20],[a+.20,fondo-.16],[b-.20,fondo-.16],[b-.20,frente+.20]];
    forma.holes.push(new T.Path(interior.map(([x,z])=>new T.Vector2(x,-z))));
    const geo=new T.ExtrudeGeometry(forma,{depth:altura,bevelEnabled:false});geo.rotateX(-Math.PI/2);
    const m=new T.Mesh(geo,blanco);m.name='Jardinera blanca exterior';m.position.y=y;m.castShadow=m.receiveShadow=true;g.add(m);
    m.userData.referenciaVideo={desde:a,hasta:b,altura,altas,frente,fondo};
    detallePlano(g,'Desgaste superficial de jardinera',centro,y+altura/2,frente-.004,ancho-.24,altura,desgasteJardinera());
    caja(g,'Tierra de jardinera exterior',centro,y+altura-.075,(frente+fondo)/2,ancho-.4,.025,fondo-frente-.36,tierraJardin());
    if(altas){
      const filas=Math.max(1,Math.round((fondo-frente-.4)/.9));
      for(let i=0;i<filas;i++){
        const z=frente+.2+(i+.5)*(fondo-frente-.4)/filas;
        sansevierias(g,centro,y+altura-.06,z,ancho-.45);
      }
    }
    else{
      const puntos=[];for(let u=a+.29;u<b-.27;u+=.21)for(let v=frente+.29;v<fondo-.24;v+=.21)puntos.push({x:u,y:y+altura-.06,z:v,color:(puntos.length%5===0?'#514651':'#465643'),altura:1.12});
      plantarCobertura(g,puntos,3011,{dispersion:.035,escala:1.08,variacionColor:.035});
    }
  }
  const marcas=document.createElement('canvas');marcas.width=256;marcas.height=256;const pincel=marcas.getContext('2d');
  pincel.strokeStyle='rgba(195,166,57,.48)';pincel.lineWidth=2.5;pincel.lineCap='round';
  pincel.beginPath();pincel.moveTo(70,52);pincel.lineTo(172,39);pincel.lineTo(105,112);
  pincel.bezierCurveTo(205,76,202,196,117,193);pincel.bezierCurveTo(80,191,66,173,67,157);
  pincel.moveTo(107,105);pincel.lineTo(111,163);pincel.moveTo(191,24);pincel.lineTo(199,42);pincel.stroke();
  const mapaMarca=new T.CanvasTexture(marcas);mapaMarca.colorSpace=T.SRGBColorSpace;
  detallePlano(g,'Trazo amarillo del video',g.userData.marcaX,y+.70,frente-.006,1.15,.77,new T.MeshStandardMaterial({map:mapaMarca,transparent:true,depthWrite:false,roughness:1}));
}
