import * as T from 'three';
import {crearCatalogo} from './catalogo.js';

export function crearInterfazEstudio({campus,escena,visor,camara,controles,seleccionarPiso,prepararInterior,recorrido,invalidar,mostrarInfo}){
  const catalogo=crearCatalogo(campus),sidebar=document.querySelector('.sidebar');
  const explorador=document.createElement('section');explorador.className='ambient-search';
  explorador.innerHTML=`<label for="buscar-ambiente">BUSCAR UN AMBIENTE</label><div class="search-field"><span aria-hidden="true">⌕</span><input id="buscar-ambiente" type="search" placeholder="Aula, C-200, cafetería…" autocomplete="off" aria-controls="lista-ambientes"></div><p id="cantidad-ambientes" role="status"></p><div id="lista-ambientes" class="ambient-results" aria-label="Ambientes disponibles"></div>`;
  sidebar.querySelector('.section-head').after(explorador);
  // Agrupar los controles existentes conserva sus eventos y todos sus accesos.
  for(const section of [...sidebar.querySelectorAll(':scope > .sidebar-section')]){
    if(section.classList.contains('floor-section')||section.tagName==='DETAILS')continue;
    const heading=section.querySelector('h3');if(!heading)continue;
    const details=document.createElement('details'),summary=document.createElement('summary');
    details.className=section.className+' control-group';summary.textContent=heading.textContent;
    details.append(summary);heading.remove();while(section.firstChild)details.append(section.firstChild);
    section.replaceWith(details);
  }
  const inspector=document.createElement('aside');inspector.className='room-inspector';inspector.hidden=true;
  inspector.setAttribute('aria-label','Ficha del ambiente seleccionado');
  inspector.innerHTML=`<div class="room-top"><span class="room-kicker">AMBIENTE SELECCIONADO</span><button type="button" class="room-close" aria-label="Cerrar ficha del ambiente">×</button></div><div class="room-location"></div><h2 class="room-title" tabindex="-1"></h2><p class="room-description"></p><div class="room-metrics"><div><small>TORRE</small><strong class="room-tower"></strong></div><div><small>NIVEL</small><strong class="room-floor"></strong></div><div><small>USO</small><strong class="room-type"></strong></div></div><h3>Características</h3><ul class="room-features"></ul><div class="room-actions"><button type="button" data-room-view="interior">◈ Ver interior</button><button type="button" data-room-view="planta">⌗ Ver planta</button></div><p class="room-note">Vista del modelo 3D · proporciones aproximadas</p><p class="room-feedback" role="status"></p>`;
  visor.append(inspector);
  const linea=new T.LineLoop(new T.BufferGeometry(),new T.LineBasicMaterial({color:'#39ddf5',transparent:true,opacity:.95,depthTest:true}));
  linea.name='Contorno temporal del ambiente seleccionado';linea.visible=false;linea.userData.sinColision=true;escena.add(linea);
  let elegido=null,anteriorFoco=null;
  const etiquetasOcultas=new Map();
  function restaurarEtiquetas(){for(const [o,v] of etiquetasOcultas)o.visible=v;etiquetasOcultas.clear();}
  function ocultarEtiquetas(){
    campus.traverse(o=>{if(o.name==='Rótulos en planta'||o.name.startsWith('Etiqueta de planta ·')){
      if(!etiquetasOcultas.has(o))etiquetasOcultas.set(o,o.visible);o.visible=false;
    }});
  }
  const input=explorador.querySelector('input'),lista=explorador.querySelector('.ambient-results'),contador=explorador.querySelector('[role=status]');
  function ajustarVista(){
    if(!inspector.hidden&&visor.clientWidth>=600)camara.setViewOffset(visor.clientWidth,visor.clientHeight,(inspector.offsetWidth+18)/2,0,visor.clientWidth,visor.clientHeight);
    else camara.clearViewOffset();
  }
  function resultados(){
    const filtro=document.getElementById('selector-piso').value.split('-');
    const encontrados=catalogo.buscar(input.value,{torre:!input.value&&filtro[1]?filtro[1].toUpperCase():null,piso:!input.value?(Number(filtro[0])*(filtro[1]==='s'?-1:1))||null:null});
    const visibles=input.value||filtro[1]?encontrados:
      ['Cafetería C-100','Biblioteca','Sala de Conferencias'].map(n=>encontrados.find(r=>r.nombre===n&&r.piso===1)).filter(Boolean);
    const total=encontrados.length;
    contador.textContent=input.value?`${total} ${total===1?'coincidencia':'coincidencias'}`:filtro[1]?`${total} ${total===1?'ambiente':'ambientes'} en este piso`:`${catalogo.entradas.length} ambientes · campus`;
    lista.replaceChildren();
    for(const r of visibles){
      const b=document.createElement('button');b.type='button';
      const nombre=document.createElement('strong'),detalle=document.createElement('span');
      nombre.textContent=r.nombre;detalle.textContent=r.torre==='S'?`Campus · Sótano ${r.piso}`:`Torre ${r.torre} · Piso ${r.piso}`;
      b.append(nombre,detalle);b.addEventListener('click',()=>{abrir(r,true);enfocar('planta');});lista.append(b);
    }
    if(!visibles.length){const p=document.createElement('p');p.textContent='No se encontraron ambientes. Prueba con el código o la torre.';lista.append(p);}
  }
  function enfocar(vista){
    if(!elegido)return;
    const r=elegido;restaurarEtiquetas();recorrido.salir();
    const especial=vista==='interior'?prepararInterior(r):(seleccionarPiso(r.torre,r.piso),false);
    if(!especial)camara.fov=vista==='interior'?68:45;
    camara.updateProjectionMatrix();controles.minDistance=.3;
    if(vista==='interior'){
      ocultarEtiquetas();
      // La cámara se coloca dentro de la huella, orientada al eje más largo.
      if(!especial){
        const eje=r.tamano.z>r.tamano.x?'z':'x',mitad=r.tamano[eje]/2;
        camara.position.copy(r.centro);camara.position.y=r.suelo+1.65;
        camara.position[eje]-=Math.max(0,mitad-Math.min(1.15,mitad*.42));
        controles.target.copy(r.centro);controles.target.y=r.suelo+1.4;
        controles.target[eje]+=Math.max(.35,mitad*.45);
      }
    }else{
      const ancho=r.tamano.x+2,alto=r.tamano.z+2;
      const aspectLibre=Math.max(.3,(visor.clientWidth-(visor.clientWidth>=600?inspector.offsetWidth+36:0))/visor.clientHeight);
      const distancia=Math.max(alto,ancho/aspectLibre)/(2*Math.tan(T.MathUtils.degToRad(camara.fov/2)))*1.22;
      controles.target.copy(r.centro);controles.target.y=r.suelo;
      camara.position.set(r.centro.x,r.suelo+distancia,r.centro.z+.001);
    }
    controles.update();linea.visible=vista==='planta';
    mostrarInfo(r.nombre,r.descripcion,r.torre==='S'?'SÓTANOS DEL CAMPUS':`TORRE ${r.torre}`,`${r.torre==='S'?'SÓTANO':'PISO'} ${r.piso} · ${r.tipo.toUpperCase()}`);
    inspector.querySelector('.room-feedback').textContent=vista==='interior'?'Vista interior activa. Arrastra el modelo para mirar alrededor.':'Planta del ambiente seleccionada.';
    inspector.querySelectorAll('[data-room-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.roomView===vista)));
    if(visor.clientWidth<600){inspector.hidden=true;visor.classList.remove('has-room');}
    ajustarVista();
    invalidar();
  }
  function abrir(r,teclado=false){
    if(!r)return false;
    if(elegido!==r){inspector.scrollTop=0;inspector.querySelectorAll('[data-room-view]').forEach(b=>b.setAttribute('aria-pressed','false'));}
    elegido=r;anteriorFoco=document.activeElement;
    for(const [selector,texto] of [['.room-title',r.nombre],['.room-description',r.descripcion],['.room-location',`${r.codigo||r.tipo} / ${r.torre==='S'?'CAMPUS':'TORRE '+r.torre}`],['.room-tower',r.torre==='S'?'Campus':r.torre],['.room-floor',String(r.piso).padStart(2,'0')],['.room-type',r.tipo]])inspector.querySelector(selector).textContent=texto;
    const features=inspector.querySelector('.room-features');features.replaceChildren();
    for(const texto of r.caracteristicas){const li=document.createElement('li');li.textContent=texto;features.append(li);}
    inspector.querySelector('.room-feedback').textContent='';inspector.hidden=false;visor.classList.add('has-room');
    ajustarVista();
    const b=r.caja,y=r.suelo+.10;
    linea.geometry.dispose();linea.geometry=new T.BufferGeometry().setFromPoints([new T.Vector3(b.min.x,y,b.min.z),new T.Vector3(b.max.x,y,b.min.z),new T.Vector3(b.max.x,y,b.max.z),new T.Vector3(b.min.x,y,b.max.z)]);linea.visible=true;
    mostrarInfo(r.nombre,r.descripcion,r.torre==='S'?'SÓTANOS DEL CAMPUS':`TORRE ${r.torre}`,`${r.torre==='S'?'SÓTANO':'PISO'} ${r.piso} · ${r.tipo.toUpperCase()}`);
    if(teclado)inspector.querySelector('h2').focus({preventScroll:true});invalidar();return true;
  }
  function cerrar(devolverFoco=false){
    inspector.hidden=true;linea.visible=false;elegido=null;visor.classList.remove('has-room');
    ajustarVista();
    if(devolverFoco&&anteriorFoco?.isConnected)anteriorFoco.focus({preventScroll:true});invalidar();
  }
  input.addEventListener('input',resultados);
  input.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();lista.querySelector('button')?.focus();}});
  inspector.querySelector('.room-close').addEventListener('click',()=>cerrar(true));
  inspector.querySelectorAll('[data-room-view]').forEach(b=>b.addEventListener('click',()=>enfocar(b.dataset.roomView)));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!inspector.hidden)cerrar(true);});
  document.getElementById('selector-piso').addEventListener('change',()=>{restaurarEtiquetas();cerrar();resultados();});
    document.querySelectorAll('[data-vista-c],[data-vista-sotano],[data-focus],#btn-recorrer-sotanos,#btn-general,#btn-modelo-completo,#btn-modelo-base,#btn-piso-planta,#btn-piso-perspectiva,#btn-planta,#btn-isometrica,#btn-restablecer').forEach(b=>b.addEventListener('click',()=>{restaurarEtiquetas();cerrar();}));
  const toggle=document.createElement('button');toggle.type='button';toggle.id='btn-explorador';toggle.textContent='☷ Explorar';toggle.setAttribute('aria-expanded','true');
  document.querySelector('.viewer-actions').prepend(toggle);
  toggle.addEventListener('click',()=>{const oculta=document.querySelector('.layout').classList.toggle('explorador-oculto');sidebar.hidden=oculta;toggle.setAttribute('aria-expanded',String(!oculta));});
  resultados();
  return {catalogo,seleccionar:hit=>abrir(catalogo.deImpacto(hit)),cerrar,ajustarVista,restaurarEtiquetas};
}
