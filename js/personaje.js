import * as THREE from 'three';
import {ESCALA_PERSONAJE} from './config.js';

// Avatar articulado y estilizado inspirado en el uniforme de la referencia.
const apoyoDePies=new Map();
export function crearPersonaje({tipo='hombre',uniforme='polo'}={}){
  const mujer=tipo==='mujer';
  const traje=uniforme==='traje';
  const vigilante=uniforme==='vigilante';
  const grupo=new THREE.Group(); grupo.name=mujer?'Estudiante SENATI · Mujer':'Estudiante SENATI · Hombre';grupo.userData.personaje=tipo;
  grupo.scale.setScalar(ESCALA_PERSONAJE);
  const cuerpo=new THREE.Group(); grupo.add(cuerpo);
  // Una sombra de contacto acompaña al avatar sin recalcular la sombra de los edificios.
  const huella=new THREE.CircleGeometry(1,24);
  const colores=[];
  for(let i=0;i<huella.attributes.position.count;i++)colores.push(1,1,1,i===0 ? .32 : 0);
  huella.setAttribute('color',new THREE.Float32BufferAttribute(colores,4));
  const sombra=new THREE.Mesh(huella,new THREE.MeshBasicMaterial({
    color:0x222a30,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
  }));
  sombra.rotation.x=-Math.PI/2;sombra.scale.set(.38,.48,1);sombra.position.y=.014;grupo.add(sombra);
  const material=color=>new THREE.MeshStandardMaterial({color,roughness:.85});
  const piel=material('#b77d55'),tela=material(vigilante?'#ff7718':traje?'#144779':'#0755bd'),cuello=material(vigilante?'#eeeeea':'#06469d');
  const pantalon=material('#151618'),zapato=material('#111820'),pelo=material('#151312');
  const blanco=material('#f6f8ff'),oscuro=material('#29201d');
  function pieza(padre,geometria,mat,x,y,z,sx=1,sy=1,sz=1){
    const m=new THREE.Mesh(geometria,mat); m.position.set(x,y,z);m.scale.set(sx,sy,sz);
    m.receiveShadow=true;padre.add(m);return m;
  }
  const esfera=new THREE.SphereGeometry(1,20,14);
  const caja=new THREE.BoxGeometry(1,1,1);
  const ovalo=(padre,mat,x,y,z,sx,sy,sz)=>pieza(padre,esfera,mat,x,y,z,sx,sy,sz);
  const bloque=(padre,mat,x,y,z,sx,sy,sz)=>pieza(padre,caja,mat,x,y,z,sx,sy,sz);
  const pivote=(padre,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);padre.add(g);return g;};
  const torso=pivote(cuerpo,0,.94,0);
  if(traje){
    // Una sola superficie desde el cuello hasta el bajo evita cruces al girar o caminar.
    const perfil=[[.001,-.072],[.253,-.071],[.251,.025],[mujer?.215:.239,.14],
      [mujer?.195:.238,.24],[mujer?.221:.248,.36],[.255,.48],[.274,.55],
      [.245,.585],[.17,.62],[.088,.65],[.075,.65]];
    const g=new THREE.LatheGeometry(perfil.map(([r,y])=>new THREE.Vector2(r,y)),48,-Math.PI);
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setY(i,(g.attributes.position.getY(i)+.072)/.722);
    const patron=document.createElement('canvas');patron.width=1024;patron.height=512;
    const c=patron.getContext('2d');
    c.fillStyle='#144779';c.fillRect(0,0,1024,512);
    function piezaTela(color,puntos){
      c.beginPath();
      puntos.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
      c.closePath();c.fillStyle=color;c.fill();
    }
    piezaTela('#f5f7fc',[[405,0],[619,0],[512,322]]);
    for(const lado of [-1,1]){
      const reflejar=puntos=>puntos.map(([x,y])=>[512+lado*x,y]);
      piezaTela('#225687',reflejar([[96,0],[140,52],[106,68],[123,83],[0,330]]));
      piezaTela('#d6dfeb',reflejar([[4,19],[84,0],[55,63]]));
    }
    const punta=mujer?207:282,ancho=mujer?28:23;
    piezaTela('#131d2a',[[495,23],[529,23],[521,53],[512+ancho,punta-18],[512,punta],[512-ancho,punta-18],[503,53]]);
    if(mujer)piezaTela('#dce5ee',[[486,181],[537,164],[538,170],[485,187]]);
    for(const y of [344,405]){
      c.beginPath();c.arc(516,y,6,0,2*Math.PI);c.fillStyle='#101e30';c.fill();
    }
    c.fillStyle='#edf5ff';c.textAlign='center';c.font='bold italic 23px Arial';c.fillText('S',390,126);
    c.font='bold 11px Arial';c.fillText('SENATI',390,139);
    const mapa=new THREE.CanvasTexture(patron);mapa.colorSpace=THREE.SRGBColorSpace;
    pieza(torso,g,new THREE.MeshStandardMaterial({map:mapa,roughness:.85}),0,0,0,1,1,.72);
  }else if(mujer){
    const perfil=[[.232,.042],[.228,.085],[.198,.16],[.184,.22],[.19,.28],
      [.217,.36],[.248,.44],[.255,.51],[.245,.56],[.17,.60]];
    pieza(torso,new THREE.LatheGeometry(perfil.map(([r,y])=>new THREE.Vector2(r,y)),32),tela,0,0,0,1,1,.69);
  }else{
    pieza(torso,new THREE.CylinderGeometry(.265,.235,.56,16),tela,0,.32,0,1,1,.64);
  }
  if(traje){
    ovalo(cuerpo,pantalon,0,.91,0,.217,.105,.134);
  }else{
    ovalo(torso,tela,0,.55,0,.28,.12,.16);
    bloque(cuerpo,pantalon,0,.91,0,.43,.18,.28);
    bloque(cuerpo,zapato,0,.99,0,.46,.055,.30);
    bloque(cuerpo,material('#929ca6'),0,.99,.16,.065,.05,.025);
  }
  pieza(torso,new THREE.CylinderGeometry(.085,.09,.14,12),piel,0,.67,0);
  if(!traje){
    for(const lado of [-1,1]){
      const solapa=bloque(torso,cuello,lado*.075,.60,.135,.13,.12,.035);
      solapa.rotation.z=lado*.45;
    }
    bloque(torso,cuello,0,.46,.173,.035,.19,.014);
    for(const y of [.43,.50]) ovalo(torso,blanco,0,y,.186,.012,.012,.009);
    const insignia=document.createElement('canvas');insignia.width=256;insignia.height=128;
    const ctx=insignia.getContext('2d');
    ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.font='bold italic 65px Arial';ctx.fillText('S',128,64);
    ctx.font='bold 27px Arial';ctx.fillText('SENATI',128,103);
    const textura=new THREE.CanvasTexture(insignia);textura.colorSpace=THREE.SRGBColorSpace;
    pieza(torso,new THREE.PlaneGeometry(.16,.08),new THREE.MeshStandardMaterial({map:textura,transparent:true,depthWrite:false}),-.14,.43,.169);
  }

  const cabeza=pivote(torso,0,.85,0);
  if(vigilante){
    pieza(cabeza,new THREE.CylinderGeometry(.183,.219,.13,24),pelo,0,.21,0,1,1,.94);
    ovalo(cabeza,pelo,0,.16,.16,.204,.022,.157);
    pieza(torso,new THREE.CylinderGeometry(.256,.252,.042,24),blanco,0,.34,0,1,1,.68);
  }
  if(mujer){
    const rostro=esfera.clone();
    const vertices=rostro.attributes.position;
    for(let i=0;i<vertices.count;i++){
      const mandibula=THREE.MathUtils.smoothstep(-vertices.getY(i),.05,.90);
      vertices.setX(i,vertices.getX(i)*(1-.22*mandibula));
    }
    rostro.computeVertexNormals();
    pieza(cabeza,rostro,piel,0,0,0,.20,.241,.185);
  }else{
    ovalo(cabeza,piel,0,0,0,.20,.245,.185);
  }
  function trazoFacial(padre,mat,puntos,radio){
    const curva=new THREE.CatmullRomCurve3(puntos.map(p=>new THREE.Vector3(...p)));
    pieza(padre,new THREE.TubeGeometry(curva,14,radio,8,false),mat,0,0,0);
  }
  for(const lado of [-1,1]){
    ovalo(cabeza,piel,lado*.197,-.005,0,.04,.065,.035);
    if(mujer){
      const ojo=pivote(cabeza,lado*.077,.035,.167);
      ojo.rotation.y=lado*.37;
      ojo.rotation.z=lado*.09;
      ovalo(ojo,blanco,0,0,.003,.046,.021,.012);
      ovalo(ojo,oscuro,0,0,.014,.017,.018,.006);
      ovalo(ojo,blanco,-.005,.006,.020,.004,.004,.002);
      trazoFacial(ojo,pelo,[[-lado*.044,0,.007],[0,.021,.009],[lado*.033,.014,.008],[lado*.052,.009,.003]],.004);
      trazoFacial(ojo,oscuro,[[-lado*.039,.045,-.003],[0,.054,-.007],[lado*.022,.054,-.010],[lado*.040,.046,-.015]],.006);
      continue;
    }
    ovalo(cabeza,blanco,lado*.075,.035,.163,.041,.025,.018);
    ovalo(cabeza,oscuro,lado*.075,.034,.179,.016,.019,.009);
    const ceja=bloque(cabeza,pelo,lado*.075,.085,.165,.085,.015,.018);ceja.rotation.z=lado*.08;
  }
  if(mujer){
    ovalo(cabeza,piel,0,-.004,.183,.020,.042,.022);
    ovalo(cabeza,piel,0,-.030,.198,.027,.020,.021);
    const labios=material('#984e4b');
    trazoFacial(cabeza,labios,[[-.047,-.082,.168],[-.016,-.085,.176],[0,-.089,.175],[.016,-.085,.176],[.047,-.082,.168]],.006);
    trazoFacial(cabeza,labios,[[-.046,-.083,.167],[0,-.099,.173],[.046,-.083,.167]],.008);
  }else{
    ovalo(cabeza,piel,0,-.015,.191,.035,.045,.032);
    trazoFacial(cabeza,oscuro,[[-.065,-.087,.159],[0,-.103,.177],[.065,-.087,.159]],.008);
  }
  if(mujer){
    // La línea del pelo nace en la raya y baja por las sienes hacia la nuca.
    const casquete=new THREE.SphereGeometry(1,40,18,0,Math.PI*2,0,Math.PI/2);
    const puntos=casquete.attributes.position;
    for(let i=0;i<puntos.count;i++){
      const angulo=Math.atan2(puntos.getX(i),puntos.getZ(i));
      const distancia=1-Math.cos(angulo-.16);
      const arco=Math.acos(THREE.MathUtils.clamp(puntos.getY(i),-1,1))/(Math.PI/2);
      const latitud=arco*(.89+1.46*Math.min(distancia,1.24));
      puntos.setXYZ(i,.214*Math.sin(latitud)*Math.sin(angulo),.259*Math.cos(latitud),
        .202*Math.sin(latitud)*Math.cos(angulo)-.003);
    }
    casquete.computeVertexNormals();
    pieza(cabeza,casquete,pelo,0,0,0);

    // Secciones ovaladas continuas para la caída de la melena y sus puntas.
    function mechon(secciones,mat){
      const vertices=[],indices=[],lados=24;
      for(const [x,y,z,ancho,fondo] of secciones){
        const inicio=vertices.length/3;
        for(let i=0;i<lados;i++){
          const a=i*2*Math.PI/lados;
          vertices.push(x+ancho*Math.cos(a),y,z+fondo*Math.sin(a));
          if(inicio){
            const b=inicio+i,c=inicio+(i+1)%lados;
            indices.push(b-lados,c-lados,b,c-lados,c,b);
          }
        }
      }
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
      g.setIndex(indices);g.computeVertexNormals();pieza(cabeza,g,mat,0,0,0);
    }
    mechon([[0,.18,-.09,.13,.05],[0,.09,-.11,.194,.084],[0,-.08,-.12,.211,.084],
      [.008,-.25,-.144,.215,.073],[.018,-.38,-.162,.207,.055],
      [.026,-.47,-.17,.18,.029],[.04,-.50,-.17,.12,.005]],pelo);
    const satinado=material('#201d1c');satinado.roughness=.62;
    mechon([[.032,.247,.046,.022,.011],[-.045,.224,.077,.066,.036],
      [-.119,.167,.101,.07,.048],[-.173,.067,.088,.053,.058],
      [-.19,-.085,.09,.049,.064],[-.19,-.21,.129,.051,.054],
      [-.174,-.33,.161,.055,.042],[-.166,-.42,.177,.045,.031],
      [-.191,-.49,.179,.007,.005]],satinado);
    for(const lado of [-1,1])ovalo(cabeza,material('#d9ba70'),lado*.205,-.06,.005,.014,.025,.014);
    torso.scale.x=.94;
  }else{
    pieza(cabeza,new THREE.SphereGeometry(1,20,12,0,Math.PI*2,0,Math.PI*.53),pelo,0,.06,-.018,.212,.218,.193);
    const flequillo=ovalo(cabeza,pelo,-.045,.176,.09,.17,.075,.115);flequillo.rotation.z=.18;
  }

  const brazos=[],piernas=[];
  let empeine,tacon,cuero;
  if(mujer){
    cuero=material('#111114');cuero.roughness=.48;
    // Secciones del talón a la puntera: la suela desciende y deja libre el arco.
    const secciones=[
      [-.087,-.374,.001,.001],[-.079,-.374,.050,.038],
      [-.051,-.375,.068,.050],[-.012,-.397,.073,.034],
      [.038,-.424,.070,.022],[.081,-.444,.073,.022],
      [.117,-.451,.080,.032],[.151,-.452,.084,.038],
      [.183,-.455,.077,.035],[.206,-.457,.059,.029],
      [.219,-.459,.034,.017],[.224,-.459,.001,.001]
    ];
    const vertices=[],indices=[],lados=20;
    for(const [z,y,ancho,alto] of secciones){
      const inicio=vertices.length/3;
      for(let i=0;i<lados;i++){
        const a=i*2*Math.PI/lados;
        vertices.push(ancho*Math.cos(a),y+alto*Math.sin(a),z);
        if(inicio){
          const b=inicio+i,c=inicio+(i+1)%lados;
          indices.push(b-lados,c-lados,b,c-lados,c,b);
        }
      }
    }
    empeine=new THREE.BufferGeometry();
    empeine.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    empeine.setIndex(indices);empeine.computeVertexNormals();
    tacon=new THREE.CylinderGeometry(.061,.052,.083,4,1,false,Math.PI/4);
  }
  for(const lado of [-1,1]){
    const hombro=pivote(torso,lado*.29,.54,0);hombro.rotation.z=lado*.08;
    pieza(hombro,new THREE.CapsuleGeometry(.095,traje?.20:.16,5,10),vigilante?blanco:tela,0,-.10,0);
    const codo=pivote(hombro,0,-.26,0);
    pieza(codo,new THREE.CapsuleGeometry(traje?.078:.065,.18,5,10),traje?tela:piel,0,-.10,0);
    if(traje)pieza(codo,new THREE.CylinderGeometry(.060,.057,.030,16),blanco,0,-.239,0);
    ovalo(codo,piel,0,-.245,0,.067,.083,.052);
    brazos.push({hombro,codo,lado});
    const cadera=pivote(cuerpo,lado*.125,.88,0);
    pieza(cadera,new THREE.CapsuleGeometry(.105,.23,5,10),pantalon,0,-.16,0);
    const rodilla=pivote(cadera,0,-.37,0);
    pieza(rodilla,new THREE.CapsuleGeometry(.085,.22,5,10),pantalon,0,-.145,0);
    if(mujer){
      pieza(rodilla,empeine,cuero,0,0,0);
      pieza(rodilla,tacon,cuero,0,-.4485,-.044,1,1,.82);
      ovalo(rodilla,piel,0,-.341,-.006,.053,.061,.049);
      const pie=ovalo(rodilla,piel,0,-.395,.049,.061,.037,.113);
      pie.rotation.x=.49;
    }else{
      ovalo(rodilla,zapato,0,-.39,.055,.105,.10,.18);
    }
    piernas.push({cadera,rodilla});
  }
  // Medimos los zapatos en la pose de reposo una sola vez por variante.
  const variante=mujer?'mujer':'hombre';
  if(!apoyoDePies.has(variante)){
    cuerpo.updateWorldMatrix(true,true);
    const caja=new THREE.Box3();
    for(const {rodilla} of piernas)caja.expandByObject(rodilla,true);
    apoyoDePies.set(variante,-caja.min.y/ESCALA_PERSONAJE);
  }
  const apoyo=apoyoDePies.get(variante);cuerpo.position.y=apoyo;
  let tiempo=0,fase=0,intensidad=0,saludo=0,flexion=0;
  return {grupo,
    dispose(){
      grupo.removeFromParent();const geometrias=new Set(),materiales=new Set(),texturas=new Set();
      grupo.traverse(o=>{if(!o.isMesh)return;geometrias.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material])){materiales.add(m);for(const v of Object.values(m))if(v?.isTexture)texturas.add(v);}});
      for(const v of texturas)v.dispose();for(const v of materiales)v.dispose();for(const v of geometrias)v.dispose();
    },
    saludar(){saludo=2.4;},
    indicarAcceso(progreso){
      const gesto=Math.sin(Math.PI*progreso);
      const {hombro,codo}=brazos[1];
      hombro.rotation.x=-1.35*gesto;
      hombro.rotation.z=.08+.42*gesto;
      codo.rotation.x=-.34*gesto;
      cabeza.rotation.y=.48*gesto;
    },
    reiniciar(){saludo=0;intensidad=0;fase=0;flexion=0;},
    animar(dt,velocidad,enAire=false){
      sombra.visible=!enAire;
      tiempo+=dt;saludo=Math.max(0,saludo-dt);
      const corriendo=velocidad>3.2;
      intensidad=THREE.MathUtils.damp(intensidad,velocidad>.05?1:0,12,dt);
      flexion=THREE.MathUtils.damp(flexion,enAire?1:0,16,dt);
      fase+=dt*(corriendo?12:8);
      cuerpo.position.y=apoyo+Math.sin(fase*2)*.026*intensidad;
      torso.position.y=.94+Math.sin(tiempo*2)*.006*(1-intensidad);
      torso.rotation.x=corriendo?.08*intensidad:0;
      cabeza.rotation.y=Math.sin(tiempo*.8)*.035*(1-intensidad);
      piernas.forEach(({cadera,rodilla},i)=>{
        const paso=Math.sin(fase+i*Math.PI);
        cadera.rotation.x=paso*(corriendo?.8:.52)*intensidad;
        rodilla.rotation.x=Math.max(0,-paso)*(corriendo?1.05:.55)*intensidad;
        cadera.rotation.x=THREE.MathUtils.lerp(cadera.rotation.x,i?-.42:-.65,flexion);
        rodilla.rotation.x=THREE.MathUtils.lerp(rodilla.rotation.x,i?.70:.91,flexion);
      });
      brazos.forEach(({hombro,codo,lado},i)=>{
        hombro.rotation.x=-Math.sin(fase+i*Math.PI)*(corriendo?.75:.44)*intensidad;
        hombro.rotation.z=lado*(.10+Math.sin(tiempo*2)*.025*(1-intensidad));
        codo.rotation.x=-(corriendo?.85:.12)*intensidad;
        codo.rotation.z=0;
        hombro.rotation.x=THREE.MathUtils.lerp(hombro.rotation.x,-.55,flexion);
      });
      if(saludo>0){
        const mezcla=Math.min(1,saludo*4,(2.4-saludo)*5);
        brazos[0].hombro.rotation.z=THREE.MathUtils.lerp(brazos[0].hombro.rotation.z,-2.3,mezcla);
        brazos[0].codo.rotation.z=(.4+Math.sin(tiempo*15)*.3)*mezcla;
      }
      return enAire?'Saltando':saludo>0?'Saludando':velocidad>.05?(corriendo?'Corriendo':'Caminando'):'En reposo';
    }
  };
}
