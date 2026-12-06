import * as T from 'three';
import {CONFIG} from './config.js';
import {GRIS_TORRE_A,MARCO_TORRE_A,grisTorreC} from './acabado-gris-a-c.js';

// Cara exterior (-X), registrada en los tres videos del 27/11.
// El corredor hacia B (+X) conserva el acabado del video del 26/11.
export const PALETA_EXTERIOR_C={concreto:GRIS_TORRE_A,franja:'#dadbd5',acero:'#b3b7b2',marco:MARCO_TORRE_A,vidrio:'#d0dfe0'};
export const EXTREMOS_C={inicio:-35.4,fin:35.1,izquierdo:4.4,derecho:2.9};
const caja=new T.BoxGeometry(1,1,1),materiales=new Map();
function material(clave){
  if(materiales.has(clave))return materiales.get(clave);
  const color=PALETA_EXTERIOR_C[clave]||clave;
  const m=clave==='concreto'?grisTorreC():new T.MeshStandardMaterial({color,roughness:clave==='acero'?.39:.76,metalness:clave==='acero'?.35:0});
  if(clave==='vidrio'){
    // Copia del cristal de A. El reflejo del entorno se añade después de
    // compactar el campus; aquí no se pinta un reflejo ficticio en una textura.
    m.transparent=true;m.opacity=.13;m.roughness=.19;m.metalness=.12;m.depthWrite=false;
  }
  materiales.set(clave,m);return m;
}
function pieza(g,n,mat,x,y,z,w,h,d){
  const o=new T.Mesh(caja,material(mat));o.name=n;o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;g.add(o);return o;
}
export function seccionesTesteroC(z){
  const vuelo=.80/CONFIG.escalaLongitudinalCampus;
  return [[0,.28,true],[.28,.40,false],[.40,1,true]]
    .map(([inicio,fin,saliente])=>{
      const fondo=.26+(saliente?vuelo:0);
      return {x:-10.5+19.2*(inicio+fin)/2,ancho:19.2*(fin-inicio),
        z:z+Math.sign(z)*(fondo-.26)/2,fondo};
    });
}
// Agrupa la geometría estática por material: conserva el detalle sin cientos
// de llamadas de dibujo por planta. El registro del campus transforma sus vértices.
function agrupar(g){
  const lotes=new Map(),normalMatrix=new T.Matrix3(),v=new T.Vector3(),normal=new T.Vector3();
  g.userData.piezas={};
  for(const o of [...g.children]){
    g.userData.piezas[o.name]=(g.userData.piezas[o.name]||0)+1;
    let l=lotes.get(o.material);if(!l){l={p:[],n:[],uv:[]};lotes.set(o.material,l);}
    o.updateMatrix();normalMatrix.getNormalMatrix(o.matrix);
    const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry;
    const p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv;
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(o.matrix);l.p.push(...v.toArray());
      normal.fromBufferAttribute(n,i).applyMatrix3(normalMatrix).normalize();l.n.push(...normal.toArray());l.uv.push(uv.getX(i),uv.getY(i));
    }
    if(geo!==o.geometry)geo.dispose();g.remove(o);
  }
  for(const [m,l] of lotes){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(l.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(l.n,3));geo.setAttribute('uv',new T.Float32BufferAttribute(l.uv,2));
    geo.computeBoundingBox();geo.computeBoundingSphere();const o=new T.Mesh(geo,m);o.name='Acabado exterior de C';o.castShadow=o.receiveShadow=true;g.add(o);
  }
}
export function crearFachadaExteriorC(padre,n){
  const g=new T.Group();g.name='Fachada exterior C · video 27 noviembre';padre.add(g);
  const H=CONFIG.altoPiso,a=EXTREMOS_C.inicio,b=EXTREMOS_C.fin,largo=b-a,centro=(a+b)/2;
  // Los extremos son paños continuos de concreto, no franjas blancas apiladas.
  for(const z of [-39.8,38]){
    for(const p of seccionesTesteroC(z)){
      pieza(g,'Paño del testero','concreto',p.x,H/2-.16,p.z,p.ancho,H,p.fondo);
    }
  }
  for(const [lo,hi,espesor] of [[-39.8,a,.60],[b,38,.30]])pieza(g,lo<0?'Machón izquierdo ancho del logo':'Machón derecho exterior','concreto',lo<0?-10.57:-10.53,H/2-.16,(lo+hi)/2,espesor,H,hi-lo);
  const antepecho=.86,tope=H-.16,alto=tope-antepecho,corte=antepecho+.72*alto;
  pieza(g,'Antepecho de la vidriera','franja',-10.53,(antepecho-.16)/2,centro,.30,antepecho+.16,largo);
  pieza(g,'Albardilla de la vidriera','franja',-10.53,antepecho,centro,.40,.08,largo);
  const panos=28,paso=largo/panos;
  for(let i=0;i<panos;i++){
    const z=a+(i+.5)*paso;
    pieza(g,'Cristal de fachada','vidrio',-10.61,(antepecho+tope)/2,z,.035,alto,paso);
    pieza(g,'Montante de aluminio','marco',-10.61,(antepecho+tope)/2,z-paso/2,.09,alto,.045);
    pieza(g,'Montante de ventanilla alta','marco',-10.61,(corte+tope)/2,z,.09,tope-corte,.045);
  }
  pieza(g,'Montante de cierre','marco',-10.61,(antepecho+tope)/2,b,.09,alto,.045);
  for(const y of [antepecho,corte,tope-.0225])
    pieza(g,'Travesaño de ventana','marco',-10.61,y,centro,.09,.045,largo);
  if(n===10){
    // Emblema en la cara exterior del machón izquierdo, como en la foto.
    // Se reutiliza el trazado de la referencia SENATI ya presente en el jardín.
    const contorno=[[1322,33],[2517,33],[2763,463],[1506,463],[1257,896],[1507,1332],[2120,1332],[2161,1262],[2113,1176],[1597,1176],[1435,896],[1597,619],[2850,619],[3115,1080],[2517,2127],[1322,2127],[1076,1697],[2334,1697],[2582,1262],[2332,828],[1718,828],[1678,896],[1728,984],[2244,984],[2405,1262],[2243,1542],[990,1542],[724,1080]];
    const forma=new T.Shape(contorno.map(([x,y])=>new T.Vector2((x-1919.5)*2.55/2391,(1080-y)*2.15/2094)));
    const geometria=new T.ExtrudeGeometry(forma,{depth:.045,bevelEnabled:false});
    for(const [escala,x,mat] of [[1.07,-10.89,'#c5cbd0'],[1,-10.95,'#203e67']]){
      const simbolo=new T.Mesh(geometria,material(mat));simbolo.name='Emblema SENATI en relieve';
      simbolo.position.set(x,2.69,(-39.8+a)/2);simbolo.rotation.y=-Math.PI/2;simbolo.scale.set(escala,escala,1);simbolo.castShadow=true;g.add(simbolo);
    }
    const c=document.createElement('canvas');c.width=768;c.height=192;const ctx=c.getContext('2d');
    ctx.font='bold 116px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=6;ctx.strokeStyle='#d5d8d2';ctx.strokeText('SENATI',384,96);ctx.fillStyle='#233b50';ctx.fillText('SENATI',384,96);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    const marca=new T.Mesh(new T.PlaneGeometry(5.3,1.33),new T.MeshBasicMaterial({map:tex,transparent:true,toneMapped:false,depthWrite:false}));
    marca.name='Identificación SENATI';marca.position.set(2.94,2.85,-39.95-.80/CONFIG.escalaLongitudinalCampus);marca.rotation.y=Math.PI;g.add(marca);
  }
  g.userData.piso=n;g.userData.extremos={...EXTREMOS_C};g.userData.cristales={x:-10.628,desde:a,hasta:b,panos,franjas:[[antepecho+.04,corte-.0225],[corte+.0225,tope-.045]]};agrupar(g);return g;
}
