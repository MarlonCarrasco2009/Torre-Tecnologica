import * as T from 'three';
import {CONFIG} from './config.js';
import {ACCESO_C} from './subterraneo-c.js';
import {plantarCobertura,tierraJardin} from './vegetacion.js';

// Levantamiento visual del video exterior del 25/11, 20:11.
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
function sansevierias(g,x,y,z,w){
  const vertices=[],colors=[],verde=new T.Color('#3f5636'),borde=new T.Color('#b6aa60');
  const v=(a,altura,rad,lat,ancho)=>[Math.cos(a)*rad-Math.sin(a)*lat*ancho,altura,Math.sin(a)*rad+Math.cos(a)*lat*ancho];
  for(let i=0;i<Math.floor(w*9);i++){
    const px=x-w/2+.15+(i*.337)%(w-.3),pz=z+Math.sin(i*2.4)*.31;
    for(let k=0;k<5;k++){
      const a=i*2.4+k*1.4,h=.42+(.5+.5*Math.sin(i*4.7+k))* .56;
      for(let j=0;j<5;j++){
        const a0=j/5,a1=(j+1)/5;
        for(const [t,l] of [[a0,-1],[a1,-1],[a0,1],[a0,1],[a1,-1],[a1,1]]){
          const p=v(a,h*t,.03+.18*t*t,l,.055*(1-t)+.006);
          vertices.push(p[0]+px,p[1]+y,p[2]+pz);
          colors.push(...verde.clone().lerp(borde,j%2===0?.4:.16).toArray());
        }
      }
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  const hojas=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86}));hojas.name='Sansevierias de la jardinera exterior';hojas.castShadow=true;g.add(hojas);
}
export function crearCocheraVideo(extras,perimetro){
  for(const n of ['Cerco integrado del acceso de Torre C','Muro frontal del Ingreso separado']){
    const anterior=perimetro.getObjectByName(n);if(anterior)anterior.removeFromParent();
  }
  const acceso=extras.getObjectByName('Acceso al subterráneo · Torre C');
  acceso.getObjectByName('Caseta de registro vehicular')?.removeFromParent();
  // Los dos rótulos provisionales se sustituyen por la numeración y la ventana observadas.
  for(const o of [...acceso.children])if(o.isMesh&&o.geometry.type==='PlaneGeometry'&&o.position.z<-39) o.removeFromParent();
  for(const o of [...acceso.children])if(o.isMesh&&o.geometry.type==='PlaneGeometry'&&Math.abs(o.position.x-ACCESO_C.xCaseta)<.01)o.removeFromParent();
  const g=new T.Group();g.name='Cochera y fachada · video 25 noviembre';g.position.z=-39;
  g.scale.z=1/CONFIG.escalaLongitudinalCampus;g.userData.conservarForma=true;extras.add(g);
  const y=ACCESO_C.nivel,x=ACCESO_C.x,w=ACCESO_C.ancho;
  const blanco=cemento('#dfdfd7'),gris=cemento('#585b60'),piso=cemento('#92938c');
  const acero='#818789',oscuro='#5b6264',marfil='#deded4';
  // La vereda y el umbral comparten cota; la calzada queda un bordillo más baja.
  caja(g,'Calzada exterior',-32,(y-.20-.38)/2,-7.8,57,y-.20+.38,10.6,cemento('#55585a'));
  caja(g,'Vereda de concreto',-32,(y-.38)/2,-1.8,57,y+.38,3.6,piso);
  for(let xx=-59;xx<-5;xx+=1.8)caja(g,'Junta de dilatación de vereda',xx,y+.003,-1.8,.013,.006,3.59,'#6c6e69');
  for(const [a,b] of [[-60,x-w/2-.1],[x+w/2+.1,-3.5]]){
    caja(g,'Bordillo amarillo', (a+b)/2,y-.065,-3.57,b-a,.19,.18,'#c8a131');
    caja(g,'Pintura sobre el bordillo',(a+b)/2,y+.008,-3.48,b-a,.013,.27,'#d6b343');
  }
  for(let i=0;i<5;i++)caja(g,'Franja blanca del ingreso',x-w/2+.46+i*1.14,y+.009,-1.7,.52,.012,3.26,'#deded5');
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
  // Caseta a la izquierda de la vista desde la calle: paño macizo y ventana empotrada.
  const cx=ACCESO_C.xCaseta,caseta=new T.Group();caseta.name='Caseta blanca según video exterior';g.add(caseta);
  caja(caseta,'Cuerpo de caseta',cx,y+1.92,1.50,3.32,3.84,2.6,blanco);
  caja(caseta,'Hueco oscuro de ventana',cx,y+2.02,.16,2.26,1.27,.12,'#424d4c');
  const vidrio=new T.MeshStandardMaterial({color:'#72817d',metalness:.56,roughness:.14,envMapIntensity:1.2});
  caja(caseta,'Cristal reflectante de vigilancia',cx,y+2.02,.08,2.12,1.13,.03,vidrio);
  for(const dx of [-1.09,1.09])caja(caseta,'Marco de aluminio',cx+dx,y+2.02,.035,.035,1.2,.06,acero,true);
  for(const yy of [1.43,2.61])caja(caseta,'Marco de aluminio',cx,y+yy,.035,2.2,.035,.06,acero,true);
  caja(caseta,'Alféizar blanco',cx,y+1.39,-.02,2.38,.09,.26,blanco);
  caja(caseta,'Zócalo de caseta',cx,y+.07,.06,3.33,.14,.08,'#8d8c86');
  caja(caseta,'Aplique rectangular gris',cx-1.37,y+2.87,-.04,.33,.17,.23,oscuro,true);
  caja(caseta,'Difusor inferior del aplique',cx-1.37,y+2.78,-.045,.29,.019,.19,'#eee8d8');
  caja(caseta,'Luz vertical sobre la ventana',cx-1.38,y+3.40,-.02,.13,.24,.13,oscuro,true);
  for(let i=0;i<4;i++)caja(g,'Escalón contiguo a caseta',-40.48,y+(i+1)*.125,-.52+i*.28,1.05,(i+1)*.25,.3,piso);
  function jardinera(a,b,altura,altas){
    const centro=(a+b)/2,ancho=b-a,prof=.95;
    caja(g,'Jardinera blanca exterior',centro,y+altura/2,-.48,ancho,altura,prof,blanco);
    caja(g,'Tierra de jardinera exterior',centro,y+altura+.003,-.48,ancho-.22,.025,prof-.20,tierraJardin());
    if(altas)sansevierias(g,centro,y+altura,-.48,ancho-.28);
    else{
      const puntos=[];for(let u=a+.17;u<b-.12;u+=.18)for(let v=-.78;v<-.12;v+=.18)puntos.push({x:u,y:y+altura+.016,z:v,color:'#375a38',altura:.8});
      plantarCobertura(g,puntos,3395,{dispersion:.06,escala:.83});
    }
  }
  // Paños de celosía retraídos entre machones grises altos, como en el barrido del video.
  for(const [a,b,tipo] of [[-57.8,-51.15,'celosia'],[-39.6,-35.4,'pilar'],[-35.4,-28.6,'celosia'],[-28.6,-24.1,'pilar'],[-24.1,-17.3,'celosia'],[-17.3,-13.1,'pilar'],[-13.1,-8.3,'celosia']]){
    const cx=(a+b)/2,an=b-a;
    if(tipo==='pilar'){
      caja(g,'Machón de fachada gris grafito',cx,y+4.75,.57,an,9.5,2.30,gris);
      for(let yy=1.5;yy<9.4;yy+=1.65)caja(g,'Junta horizontal de revestimiento gris',cx,y+yy,-.585,an,.009,.009,'#41464a');
      caja(g,'Junta vertical de revestimiento gris',cx+.43,y+4.75,-.586,.01,9.48,.01,'#41464a');
      jardinera(a+.04,b-.04,.47,false);
    }else{
      const forma=new T.Shape();forma.moveTo(a,0);forma.lineTo(b,0);forma.lineTo(b,3.95);forma.lineTo(a,3.95);forma.closePath();
      for(let xx=a+.26,i=0;xx<b-.2;xx+=.39,i++){
        const h=[2.36,1.79,2.72,2.14][i%4],base=.82+(i%3)*.12;
        const hole=new T.Path();hole.moveTo(xx,base);hole.lineTo(xx,base+h);hole.lineTo(xx+.105,base+h);hole.lineTo(xx+.105,base);hole.closePath();forma.holes.push(hole);
        caja(g,'Fondo retranqueado de ranura',xx+.0525,y+base+h/2,-.13,.104,h,.014,'#3b4545');
      }
      const m=new T.Mesh(new T.ExtrudeGeometry(forma,{depth:.19,bevelEnabled:false}),blanco);m.name='Celosía blanca con ranuras alternadas';m.position.set(0,y,-.20);m.castShadow=m.receiveShadow=true;g.add(m);
      jardinera(a+.03,b-.03,.81,true);
      caja(g,'Viga sobre celosía',cx,y+4.18,.18,an,.35,1.6,gris);
    }
  }
  // UV en unidades constantes para que el poro no se estire entre paños.
  g.updateMatrixWorld(true);
  g.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.material.map||o.geometry===cubo&&o.material===tierraJardin())return;
    const geo=o.geometry.clone(),p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv;
    if(!uv)return;for(let i=0;i<p.count;i++){const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));uv.setXY(i,(ny>.6?p.getX(i)*o.scale.x:nx>.6?p.getZ(i)*o.scale.z:p.getX(i)*o.scale.x)/2,(ny>.6?p.getZ(i)*o.scale.z:p.getY(i)*o.scale.y)/2);}o.geometry=geo;
  });
  return g;
}
