import * as T from 'three';

// Croquis 07 del ZIP: tres oficinas grandes y una zona de despachos menores
// alrededor de un corredor interior y sala de espera. No se inventan códigos
// oficiales cuando la fotografía no permite leerlos.
export function crearOficinasC7(g,rotulos,{piezaC:box,rotuloC:label,paredPuerta}){
  const W='#d5cfc3',P='#c7bba6',B='#27587d';let contador=0;
  function mueble(parent,x,z,reunion=false){
    const a=new T.Group();a.name=reunion?'Mesa de reuniones':'Puesto administrativo';a.position.set(x,0,z);
    a.userData.conservarForma=true;a.scale.z=1/.78;parent.add(a);
    const ancho=reunion?4.4:1.7,fondo=reunion?1.25:.75;
    box(a,'Tablero de madera',0,.77,0,ancho,.065,fondo,'#b5a085');
    for(const dx of [-ancho/2+.12,ancho/2-.12])for(const dz of [-fondo/2+.10,fondo/2-.10])box(a,'Pata de escritorio',dx,.37,dz,.055,.74,.055,'#53606b');
    const xs=reunion?[-1.4,0,1.4]:[0];
    for(const xx of xs)for(const lado of [-1,1]){
      box(a,'Asiento tapizado',xx,.45,lado*(fondo/2+.35),.49,.09,.47,B);
      box(a,'Respaldo tapizado',xx,.73,lado*(fondo/2+.57),.49,.50,.065,B);
      box(a,'Base de silla',xx,.23,lado*(fondo/2+.35),.055,.46,.055,'#5b6368');
    }
  }
  function recinto(nombre,x0,x1,a,b,{entrada='este',puerta=a+1.45,reunion=false,aseo=false,amueblar=true}={}){
    const r=new T.Group();r.name=nombre;g.add(r);r.userData.info={nombre,torre:'C',tipo:aseo?'Servicios':'Administración',descripcion:'Piso 7 · distribución del croquis 07 del ZIP. Mobiliario administrativo de referencia.'};
    const x=(x0+x1)/2,z=(a+b)/2,w=x1-x0;
    box(r,'Pavimento administrativo',x,.012,z,w,.024,b-a,aseo?'#bfc5bb':P);
    for(const zz of [a,b])box(r,'Tabique transversal',x,1.97,zz,w,3.94,.14,W);
    const puertaX=entrada==='este'?x1:x0;
    paredPuerta(r,puertaX,a+.08,b-.08,puerta,nombre);
    box(r,'Tabique lateral',entrada==='este'?x0:x1,1.97,z,.14,3.94,b-a,W);
    label(rotulos,nombre.replace(' · ','\n'),x,1.08,z,Math.min(w-.4,6.2),Math.min(1.7,(b-a)*.24),true,true);
    if(amueblar&&!aseo){
      if(w>12)for(const dx of [-3.5,3.5])for(const dz of [-1.65,1.65])mueble(r,x+dx,z+dz);
      else mueble(r,x,z,reunion);
    }
    if(aseo){box(r,'Sanitario',x,.35,z,.55,.7,.75,'#e8e7dd');box(r,'Lavamanos',x0+.7,.83,z,.65,.16,.5,'#e8e7dd');}
    contador++;return r;
  }
  recinto('Oficina administrativa · Área industrial',-10.5,5.5,29,38);
  recinto('Oficina administrativa · Personal',-10.5,5.5,19.4,29);
  const eti=recinto('Oficina administrativa · ETI',-10.5,5.5,9.3,19.4,{puerta:16.5,amueblar:false});
  // El tercer despacho tiene forma de L: el recinto de apoyo invade su
  // esquina hacia el corredor. El plano 07 no muestra un rectángulo completo.
  eti.children.filter(o=>o.name==='Pavimento administrativo'||(o.name==='Tabique transversal'&&o.position.z===9.3)||(o.name==='Tabique del corredor'&&o.position.z<16)).forEach(o=>o.removeFromParent());
  box(eti,'Pavimento administrativo',-5.15,.012,14.35,10.7,.024,10.1,P);
  box(eti,'Pavimento administrativo',2.85,.012,16.55,5.3,.024,5.7,P);
  box(eti,'Tabique transversal',-5.15,1.97,9.3,10.7,3.94,.14,W);
  // Los muros del cuarto de apoyo cierran el entrante, sin duplicarlos.
  box(eti,'Tabique del corredor',5.5,1.97,14.75,.14,3.94,2.1,W);
  mueble(eti,-5.5,12);mueble(eti,-5.5,17);mueble(eti,2,17);
  // Despachos del lado exterior, con puertas hacia el distribuidor interior.
  for(const [nombre,a,b] of [
    ['Sala de reuniones',-27.5,-22.8],['Despacho administrativo 1',-22.8,-16.2],
    ['Despacho administrativo 2',-16.2,-9.5],['Despacho administrativo 3',-9.5,-2],
    ['Archivo de apoyo',-2,2.5],['Despacho administrativo 4',2.5,9.3]
  ])recinto(nombre,-10.5,-2.5,a,b,{reunion:nombre==='Sala de reuniones'});
  // Cuartos menores del costado del corredor principal, como se distinguen en el croquis.
  for(const [nombre,a,b] of [
    ['Oficina de apoyo',-27.5,-18.1],['Archivo 1',-18.1,-14.8],
    ['Archivo 2',-14.8,-11.5],['Servicio de apoyo',-11.5,-7.8]
  ])recinto(nombre,.2,5.5,a,b,{entrada:'oeste',amueblar:b-a>4});
  recinto('Servicios del personal',.2,5.5,1.5,5.4,{entrada:'oeste',aseo:true});
  recinto('Cuarto de apoyo',.2,5.5,5.4,13.7,{entrada:'oeste',amueblar:false});
  const espera=new T.Group();espera.name='Sala de espera y distribuidor';g.add(espera);
  espera.userData.info={nombre:'Sala de espera',torre:'C',descripcion:'Vestíbulo abierto que conecta el corredor principal con los despachos del piso 7.'};
  box(espera,'Corredor interior',-1.15,.016,-9.1,2.7,.032,36.8,'#c8c2b5');
  box(espera,'Piso de sala de espera',2.85,.018,-3.15,5.3,.036,9.3,'#c8c2b5');
  for(const z of [-6.5,-3.2,0]){
    box(espera,'Banco de espera',4.5,.46,z,.60,.09,1.75,B);
    box(espera,'Respaldo de banco',4.78,.76,z,.06,.6,1.75,B);
  }
  label(rotulos,'SALA DE ESPERA',2.6,.09,-3.2,5,1.2,true,true);
  const tabiques=new Map(),duplicados=[];
  g.traverse(o=>{if(o.name==='Tabique transversal'){
    const key=[...o.position.toArray(),...o.scale.toArray()].map(v=>v.toFixed(4)).join('|');
    if(tabiques.has(key))duplicados.push(o);else tabiques.set(key,o);
  }});duplicados.forEach(o=>o.removeFromParent());
  g.userData.oficinas=contador;return espera;
}
