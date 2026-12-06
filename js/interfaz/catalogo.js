import * as T from 'three';

const normalizar=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const esVisible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
function nivelDe(o){
  for(let n=o;n;n=n.parent){
    if(Number.isInteger(n.userData.piso))return n.userData.piso;
    const m=/Piso\s+(\d+)/i.exec(n.name);if(m)return Number(m[1]);
    if(Number.isInteger(n.userData.numero))return n.userData.numero;
  }
  return 1;
}
function tipoDe(info){
  if(info.tipo)return info.tipo.split(' · ')[0];
  const n=normalizar(info.nombre);
  if(/cafeter|cocina|lavado|comedor/.test(n))return 'Alimentación';
  if(/ss.hh|ducha|vestuario|bano/.test(n))return 'Servicios';
  if(/laboratorio|scada|programable|hidraul|electroneumat/.test(n))return 'Laboratorio';
  if(/taller/.test(n))return 'Taller';
  if(/aula/.test(n))return 'Aula';
  if(/cuarto|vigilancia|servicio|deposito/.test(n))return 'Apoyo y servicios';
  return 'Ambiente';
}
export function caracteristicasDe(r){
  const n=normalizar(r.nombre),f=[];
  if(r.torre==='S')return ['Acceso por escalera desde el patio','Salida con puerta antipánico','Plazas accesibles y cruce peatonal','Tuberías rojas y luminarias lineales'];
  if(n.includes('cafeteria'))return ['Capacidad indicada: 146 personas','Mesas blancas y sillas azules','Techo alto negro con ductos visibles','Autoservicio y conexión con el comedor exterior'];
  if(n.includes('accesible'))return ['Acceso independiente desde el vestíbulo','Lavamanos y barras de apoyo','Recinto ampliado según el contorno indicado'];
  if(n.includes('ss.hh.')&&/mujeres|varones/.test(n))return ['Cabinas sanitarias azules','Mesón de lavamanos','Acceso desde el vestíbulo de los tres baños'];
  if(n.includes('sin documentar'))return ['Puerta doble ventilada','Interior vacío; uso sin confirmar'];
  if(n.includes('vigilancia'))return ['Ambiente C-120','Puerta oscura con lector de acceso'];
  if(n.includes('comunicaciones'))return ['Puerta exterior azul','Acceso desde el jardín y pasadizo'];
  if(r.tipo==='Aula'||r.tipo==='Taller'||r.tipo==='Laboratorio'){
    f.push('Distribución y accesos visibles en 3D');
    if(r.torre==='C')f.push('Acceso desde la circulación del piso '+r.piso);
    f.push('Aforo sin confirmar');return f;
  }
  if(n.includes('duchas'))return ['Recinto independiente con dos duchas','Acceso desde el pasadizo de servicios'];
  if(n.includes('vestuario'))return ['Ambiente independiente con casilleros y banco','Acceso desde el pasadizo, frente a los servicios de apoyo'];
  if(n.includes('deposito'))return ['Recinto de apoyo del plano adaptado','Acceso desde el vestíbulo posterior'];
  return ['Distribución del modelo actual','Consulta la planta o explora su interior'];
}

// Se calcula una sola vez, después de compactar y alinear el campus. No se
// recorre toda la escena en cada fotograma ni se alteran materiales compartidos.
export function crearCatalogo(campus){
  campus.updateMatrixWorld(true);
  const entradas=[],porObjeto=new WeakMap(),porClave=new Map();
  campus.traverse(o=>{
    const info=o.userData.info;if(!info?.nombre||!info.torre)return;
    for(let p=o;p;p=p.parent)if(p.name==='Plantas superiores · croquis del usuario')return;
    // Estas tres superficies pertenecen a la distribución anterior de C1.
    if(['c-servicios','c-cocina','c-cafeteria'].includes(info.id))return;
    for(let p=o.parent;p;p=p.parent)if(p.userData.info?.nombre===info.nombre)return;
    const pisos=[];
    if(o.isMesh)pisos.push(o);
    else o.traverse(n=>{if(n.isMesh&&/pavimento|baldosa|suelo|^cerámica oscura/i.test(n.name)&&!n.name.includes('húmedo'))pisos.push(n);});
    const caja=new T.Box3();
    for(const suelo of pisos)caja.expandByObject(suelo,true);
    if(caja.isEmpty())caja.setFromObject(o,true);
    if(caja.isEmpty()||![...caja.min,...caja.max].every(Number.isFinite))return;
    const piso=nivelDe(o),torre=info.torre.toUpperCase(),clave=`${torre}:${piso}:${normalizar(info.nombre)}`;
    let r=porClave.get(clave);
    if(!r){
      r={clave,nombre:info.nombre,descripcion:info.descripcion||'Ambiente del campus SENATI.',torre,piso,tipo:tipoDe(info),caja,objetos:[o],suelos:pisos};
      r.codigo=/\b[ABC]-\d{3,4}\b/i.exec(r.nombre)?.[0]||null;
      entradas.push(r);porClave.set(clave,r);
    }else{r.caja.union(caja);r.objetos.push(o);r.suelos.push(...pisos);}
    porObjeto.set(o,r);
  });
  // Las losas de B están compartidas por varios salones. Sus divisiones reales
  // delimitan las fichas; no se crean tabiques ni números oficiales ficticios.
  for(const r of [...entradas]){
    if(r.torre!=='B'||r.tipo!=='Aula')continue;
    let nivel=r.objetos[0];while(nivel&&!/^Piso \d+ - Torre B$/.test(nivel.name))nivel=nivel.parent;
    if(!nivel)continue;
    const cortes=[],ancho=r.caja.max.x-r.caja.min.x,piso=r.caja.max.y;
    nivel.traverse(o=>{
      if(!o.isMesh||o.isInstancedMesh)return;
      const b=new T.Box3().setFromObject(o,true),z=(b.min.z+b.max.z)/2;
      if(b.max.z-b.min.z<.55&&b.max.x-b.min.x>ancho*.68&&b.min.y<=piso+.3&&b.max.y>=piso+2.5&&
        z>r.caja.min.z+1&&z<r.caja.max.z-1&&!cortes.some(c=>Math.abs(c.z-z)<.3))cortes.push({z,min:b.min.z,max:b.max.z});
    });
    if(!cortes.length)continue;cortes.sort((a,b)=>a.z-b.z);
    const partes=[];let desde=r.caja.min.z;
    for(let i=0;i<=cortes.length;i++){
      const hasta=cortes[i]?.min??r.caja.max.z,caja=r.caja.clone();caja.min.z=desde;caja.max.z=hasta;
      partes.push({...r,clave:r.clave+':'+(i+1),nombre:r.nombre+' '+(i+1),caja});
      desde=cortes[i]?.max??hasta;
    }
    entradas.splice(entradas.indexOf(r),1,...partes);for(const o of r.objetos)porObjeto.set(o,partes);
  }
  entradas.sort((a,b)=>a.torre.localeCompare(b.torre)||a.piso-b.piso||a.nombre.localeCompare(b.nombre,'es',{numeric:true}));
  for(const r of entradas){
    r.centro=r.caja.getCenter(new T.Vector3());r.tamano=r.caja.getSize(new T.Vector3());
    const cotas=r.suelos.map(o=>new T.Box3().setFromObject(o,true)).filter(b=>b.max.y-b.min.y<2.25).map(b=>b.max.y);
    r.suelo=cotas.length?Math.min(...cotas):r.caja.min.y;r.caracteristicas=caracteristicasDe(r);
    r.busqueda=normalizar(`${r.nombre} torre ${r.torre} piso ${r.piso} ${r.tipo}`);
  }
  return {
    entradas,
    buscar(texto,{torre=null,piso=null}={}){
      const terminos=normalizar(texto).trim().split(/\s+/).filter(Boolean);
      return entradas.filter(r=>(!torre||r.torre===torre)&&(!piso||r.piso===piso)&&terminos.every(t=>r.busqueda.includes(t)));
    },
    deImpacto(hit){
      if(!hit||!esVisible(hit.object))return null;
      for(let o=hit.object;o;o=o.parent){
        const r=porObjeto.get(o);if(Array.isArray(r))return r.find(p=>hit.point.z>=p.caja.min.z-.12&&hit.point.z<=p.caja.max.z+.12)||null;
        if(r)return r;
      }
      // También reconoce muebles y tabiques independientes del grupo del suelo.
      // Solo se usa el PRIMER impacto visible: nunca selecciona atravesando muros.
      const p=hit.point;
      return entradas.filter(r=>r.objetos.some(esVisible)&&p.y>=r.suelo-.12&&p.y<=r.suelo+3.95&&
        p.x>=r.caja.min.x-.12&&p.x<=r.caja.max.x+.12&&p.z>=r.caja.min.z-.12&&p.z<=r.caja.max.z+.12)
        .sort((a,b)=>a.tamano.x*a.tamano.z-b.tamano.x*b.tamano.z)[0]||null;
    }
  };
}
