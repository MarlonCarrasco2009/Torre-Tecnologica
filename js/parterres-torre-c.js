import * as T from 'three';
import {difusorPatio} from './luces-patio.js';
import {CONFIG} from './config.js';
import {ajustarZ} from './franja-campus.js';
import {plantarCobertura,tierraJardin} from './vegetacion.js';

// En las tomas del patio una franja de canto rodado separa el tapiz bajo
// de los macizos de hojas largas. Las distancias se miden en el patio terminado.
const lenteBaliza=difusorPatio('baliza','#e6dfca','#ffe8bd');
const lenteProyector=difusorPatio('proyector','#dbcdb2','#ffe6b5');
const piedra=new T.SphereGeometry(1,10,7),esfera=new T.SphereGeometry(1,20,12),tronco=new T.CylinderGeometry(.031,.052,1,8);
const mate=new T.MeshStandardMaterial({color:0xffffff,roughness:.9});
function follajeLargo(){
  const puntos=[],colores=[],base=new T.Color('#496747'),punta=new T.Color('#a1ae78');
  for(let k=0;k<24;k++){
    const a=k*2.4,l=.23+.17*(.5+.5*Math.sin(k*5.1)),h=.24+.30*(.5+.5*Math.cos(k*2.13));
    function vertice(t,lado){
      const r=.025+l*t*t,y=h*(1.75*t-1.05*t*t);
      const ancho=(.014+.011*Math.sin(k)**2)*(1-t);
      puntos.push(r*Math.cos(a)-lado*ancho*Math.sin(a),y,r*Math.sin(a)+lado*ancho*Math.cos(a));
      colores.push(...base.clone().lerp(punta,t*.8).toArray());
    }
    for(let j=0;j<4;j++){
      const a=j/4,b=(j+1)/4;
      for(const [t,d] of [[a,-1],[b,-1],[a,1],[a,1],[b,-1],[b,1]])vertice(t,d);
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(puntos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colores,3));geo.computeVertexNormals();return geo;
}
const hojas=follajeLargo(),verde=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.89});
function hojasVariegadas(){
  const vertices=[],colores=[],centro=new T.Color('#55714b'),borde=new T.Color('#c7d0a5');
  for(let k=0;k<5;k++){
    const a=k*2.39996,h=.035+(k%2)*.07,l=.16+(k%3)*.022;
    const punto=(radio,ancho,y)=>[Math.cos(a)*radio-Math.sin(a)*ancho,y,Math.sin(a)*radio+Math.cos(a)*ancho];
    const nucleo=punto(l*.55,0,h+.085);
    for(let i=0;i<6;i++){
      const pa=i*Math.PI/3,pb=(i+1)*Math.PI/3;
      const v=t=>punto(l*(.52+.50*Math.cos(t)),.072*Math.sin(t),h+.035);
      const ia=t=>punto(l*(.52+.36*Math.cos(t)),.052*Math.sin(t),h+.055);
      vertices.push(...nucleo,...ia(pa),...ia(pb),...ia(pa),...v(pa),...v(pb),...ia(pa),...v(pb),...ia(pb));
      for(const c of [centro,centro,centro,centro,borde,borde,centro,borde,centro])colores.push(...c.toArray());
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('color',new T.Float32BufferAttribute(colores,3));g.computeVertexNormals();return g;
}
const ovaladas=hojasVariegadas(),variegado=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.82});
export function palmeraJoven(g,x,z){
  const palma=new T.Group();palma.name='Palmera joven y rosetas frente a la cafetería';palma.position.set(x,0,z);g.add(palma);
  const tallo=new T.Mesh(new T.CylinderGeometry(.035,.06,1.05,10),new T.MeshStandardMaterial({color:'#80715c',roughness:.94}));tallo.position.y=.53;tallo.castShadow=true;palma.add(tallo);
  const puntos=[],colores=[];
  for(let k=0;k<8;k++){
    const a=k*2.4,l=.65+(k%3)*.11,h=.4+(k%2)*.2;
    const centro=t=>new T.Vector3(Math.cos(a)*l*t,1+h*Math.sin(t*Math.PI*.9),Math.sin(a)*l*t);
    const curva=new T.CatmullRomCurve3(Array.from({length:8},(_,i)=>centro(i/7)));
    const nervio=new T.Mesh(new T.TubeGeometry(curva,10,.008,4,false),acabadoPalma);palma.add(nervio);
    for(let j=1;j<12;j++)for(const lado of [-1,1]){
      const t=j/12,c=centro(t),ancho=.19*Math.sin(t*Math.PI)+.025;
      const punta=c.clone().add(new T.Vector3(Math.cos(a+lado*1.15)*ancho,-.055,Math.sin(a+lado*1.15)*ancho));
      const b=centro(t+.045);
      puntos.push(...c.toArray(),...punta.toArray(),...b.toArray());
      for(const color of ['#6e9748','#9ab254','#527f38'])colores.push(...new T.Color(color).toArray());
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(puntos,3));geo.setAttribute('color',new T.Float32BufferAttribute(colores,3));geo.computeVertexNormals();
  const frondas=new T.Mesh(geo,verde);frondas.castShadow=true;palma.add(frondas);
  const rosetas=[];
  for(let i=0;i<27;i++){const a=i*2*Math.PI/27;rosetas.push([Math.cos(a)*.81,0,Math.sin(a)*.81,.65,.56,.65,a]);}
  const mat=verde.clone();mat.color.set('#a1b49a');instancias(palma,'Anillo de rosetas verdes y plateadas',hojas,mat,rosetas);
}
const acabadoPalma=new T.MeshStandardMaterial({color:'#6b8543',roughness:.86});
export function plantarTapizVariegado(g,puntos){instancias(g,'Tapiz de hojas ovaladas con borde crema',ovaladas,variegado,puntos);}
function instancias(g,nombre,geo,material,datos){
  if(!datos.length)return;
  const m=new T.InstancedMesh(geo,material,datos.length),obj=new T.Object3D(),tono=new T.Color();
  datos.forEach(([x,y,z,sx,sy,sz,giro,color],i)=>{
    obj.position.set(x,y,z);obj.scale.set(sx,sy,sz);obj.rotation.y=giro;obj.updateMatrix();m.setMatrixAt(i,obj.matrix);
    if(color)m.setColorAt(i,tono.set(color));
  });
  m.name=nombre;m.receiveShadow=true;m.castShadow=true;g.add(m);
}
export function plantarPatioC(superficie,x,z,ancho,fondo,semilla,opciones={}){
  superficie.material=tierraJardin();
  const geo=superficie.geometry,uv=geo.attributes.uv,pos=geo.attributes.position;
  for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/1.25,pos.getZ(i)/1.25);
  const inicio=z-fondo/2,escala=CONFIG.escalaLongitudinalCampus;
  const largo=opciones.mundo?fondo:(ajustarZ(inicio+fondo,x)-ajustarZ(inicio,x))*escala;
  const g=new T.Group();g.name='Plantación del patio de Torre C';g.position.set(x,superficie.position.y+.012,inicio);
  g.scale.z=opciones.mundo?1:1/escala;g.userData={conservarForma:true,sinColision:true};superficie.parent.add(g);
  const azar=()=>((semilla=Math.imul(semilla,1664525)+1013904223>>>0)/4294967296);
  const medio=ancho/2,fase=(Math.abs(z)*1.79)%(2*Math.PI);
  const frenteCafe=opciones.frenteCafe??(z>12&&z<23&&largo>1.7),centroPalma=largo*.5,esquina=z<-20;
  const eje=t=>opciones.juntoAMampara ? medio*(.34+.22*t) :
    frenteCafe ? -medio*.76 : ancho*(.34*(t-.5)*Math.cos(fase)+.13*Math.sin(fase+t*2.8));
  const rocas=[],cesped=[],tapiz=[],matas=[],ramas=[],copas=[],brotes=[],cauce=[],esferas=[];
  const gris=['#77797a','#9b9b96','#595f63','#8c8a85','#53575c'];
  for(let v=.07;!esquina&&v<largo-.05;v+=.095){
    const centro=eje(v/largo);
    for(let i=-2;i<=2;i++){
      const s=.048+.029*azar();
      rocas.push([centro+i*.099+(azar()-.5)*.046,.028+azar()*.02,v,s*1.19,s*.75,s,azar()*6.28,gris[Math.floor(azar()*5)]]);
    }
  }
  for(let i=0;i<=32;i++){
    const v=i*largo/32,centro=eje(i/32);
    cauce.push(centro-.246,.008,v,centro+.246,.008,v);
  }
  const grava=new T.BufferGeometry(),indices=[];
  for(let i=0;i<64;i+=2)indices.push(i,i+2,i+1,i+1,i+2,i+3);
  grava.setAttribute('position',new T.Float32BufferAttribute(cauce,3));grava.setIndex(indices);grava.computeVertexNormals();
  const lecho=new T.Mesh(grava,new T.MeshStandardMaterial({color:'#514e50',roughness:1}));lecho.name='Lecho de grava';if(!esquina)g.add(lecho);
  if(!esquina){
    // Separador fino oxidado que contiene los cantos (video 01:17–01:27).
    // Una sola geometría para las dos tiras; no invade la circulación.
    const vertices=[];
    for(const lado of [-1,1])for(let i=0;i<32;i++){
      const za=i*largo/32,zb=(i+1)*largo/32,xa=eje(i/32)+lado*.253,xb=eje((i+1)/32)+lado*.253;
      vertices.push(xa,.006,za,xb,.006,zb,xa,.07,za,xa,.07,za,xb,.006,zb,xb,.07,zb);
    }
    const geometria=new T.BufferGeometry();geometria.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometria.computeVertexNormals();
    const borde=new T.Mesh(geometria,new T.MeshStandardMaterial({color:'#86755c',roughness:.94,side:T.DoubleSide}));
    borde.name='Separador del canto rodado · referencia 01:17';borde.userData.sinColision=true;g.add(borde);
  }
  for(let fila=0,v=.12;v<largo-.10;v+=.15,fila++)for(let u=-medio+.13+(fila%2)*.065;u<medio-.10;u+=.15){
    if(frenteCafe&&Math.hypot(u,v-centroPalma)<.84)continue;
    const distancia=u-eje(v/largo);
    if(!esquina&&Math.abs(distancia)<.34)continue;
    if(u< -medio*.52+.30*Math.cos(v*.8+fase)){
      if(fila%3===0&&azar()<.47&&u>-.5*ancho+.32&&v>.34&&v<largo-.34){
        const s=.92+.38*azar();matas.push([u,0,v,s,s*1.35,s,azar()*6.28]);
      }
      continue;
    }
    const color=frenteCafe?'#71a544':distancia<0?'#758873':'#668656';
    if(frenteCafe)cesped.push({x:u,y:.006,z:v,color,altura:.72+azar()*.46});
    else{
      const s=.73+azar()*.32;
      tapiz.push([u+(azar()-.5)*.045,.018,v+(azar()-.5)*.045,s,s,s,azar()*6.28,['#b5c6a5','#a7bb98','#d1d2b5'][Math.floor(azar()*3)]]);
    }
  }
  if(largo>2.7&&!esquina){
    const u=-medio+.81,v=largo*(.47+.20*Math.sin(fase));
    for(let i=0;i<(largo>7?3:2);i++){
      const dx=i*.17-.15,dz=(i-1)*.32,h=.46+azar()*.41;
      ramas.push([u+dx,h/2,v+dz,1,h,1,0,'#665e4e']);
      for(let j=0;j<14;j++){
        const a=j*2.4,r=.2*Math.sqrt(j/14),s=.13+azar()*.10;
        const px=u+dx+Math.cos(a)*r,py=h+.12+.13*Math.sin(j*3),pz=v+dz+Math.sin(a)*r;
        copas.push([px,py,pz,s*.92,s*1.18,s*.92,azar()*5,
          ['#284c34','#385e3e','#476c47','#53784e'][j%4]]);
        for(let k=0;k<22;k++){
          const ang=k*2.4,elev=.1+azar()*.86;
          brotes.push({x:px+Math.cos(ang)*s*Math.sqrt(1-elev*elev),y:py+s*elev,z:pz+Math.sin(ang)*s*Math.sqrt(1-elev*elev),
            color:['#365e36','#427044','#597f47'][k%3],altura:1});
        }
      }
    }
    if(largo>4)for(const [v,r] of [[largo*.28,.23],[largo*.70,.27]])esferas.push([eje(v/largo)+.72,r*.78,v,r,r*.88,r,0,'#8b8c80']);
    const baliza=new T.Group();baliza.name='Baliza de jardín';baliza.position.set(eje(.24)-.42,0,largo*.24);g.add(baliza);
    for(const [y,r,h,color] of [[.18,.055,.36,'#343939'],[.383,.056,.059,'#e6dfca'],[.427,.062,.028,'#393e3d']]){
      const m=new T.Mesh(new T.CylinderGeometry(r,r,h,12),color==='#e6dfca'?lenteBaliza:new T.MeshStandardMaterial({color}));m.position.y=y;baliza.add(m);
    }
  }
  plantarCobertura(g,cesped,semilla,{escala:.58,dispersion:.045,variacionColor:.065});
  instancias(g,'Tapiz de hojas ovaladas con borde crema',ovaladas,variegado,tapiz);
  if(opciones.juntoAMampara){
    // 00:18–00:26: plantín en un alcorque circular, con la palmera junto al cerco.
    const plantines=[];
    for(let i=0;i<17;i++){
      const angulo=i*Math.PI*2/17;
      plantines.push([.70*Math.cos(angulo),0,centroPalma+.70*Math.sin(angulo),.41,.43,.41,angulo]);
    }
    plantines.push([0,0,centroPalma,.68,1.05,.68,.8]);
    instancias(g,'Alcorque circular junto a la mampara',hojas,verde,plantines);
  }else if(frenteCafe)palmeraJoven(g,0,centroPalma);
  instancias(g,'Cantos grises del patio',piedra,mate,rocas);
  instancias(g,'Esferas de piedra del jardín',esfera,mate,esferas);
  instancias(g,'Macizos de hojas arqueadas',hojas,verde,matas);
  instancias(g,'Tallos leñosos',tronco,mate,ramas);
  if(brotes.length)plantarCobertura(g,brotes,semilla+207,{escala:.4,dispersion:.018,variacionColor:.035});
  if(!esquina){
    const riego=new T.MeshStandardMaterial({color:'#373b32',roughness:.96});
    for(const lado of [-1,1]){
      const puntos=Array.from({length:25},(_,i)=>{const v=.15+(largo-.30)*i/24;return new T.Vector3(eje(v/largo)+lado*.43,.035,v);});
      const tubo=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(puntos),24,.013,5,false),riego);
      tubo.name='Tubería de riego junto al canto rodado';tubo.userData.sinColision=true;g.add(tubo);
    }
    const spot=new T.InstancedMesh(new T.CylinderGeometry(.055,.068,.13,10),[riego,lenteProyector,riego],2),tmp=new T.Object3D();
    spot.name='Focos bajos orientados al jardín';spot.userData.sinColision=true;
    for(let i=0;i<2;i++){const v=largo*(.23+i*.52);tmp.position.set(eje(v/largo)+.40,.13,v);tmp.rotation.z=.5;tmp.updateMatrix();spot.setMatrixAt(i,tmp.matrix);}
    g.add(spot);
  }
}
