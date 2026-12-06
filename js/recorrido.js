import * as THREE from 'three';
import {ubicacionCampus} from './ajuste-estudio.js';
import {CONFIG,ESCALA_PERSONAJE,MEDIDAS_PERSONAJE} from './config.js';
import { cotaPiso,PISOS_ELEVADOR } from './elevadores.js';
import { crearPersonaje } from './personaje.js';
import { crearNavegacion } from './navegacion.js';

export function crearRecorrido({escena,campus=escena,camara,controles,canvas,visor,etiquetas,suelo,extras,perimetro,capaEtiquetas,elevadores,pisosC,jardines={puntoInicio:null},antesDeEntrar}){
  const navegacion=crearNavegacion(escena);
  let avatar=crearPersonaje();escena.add(avatar.grupo);avatar.grupo.visible=false;
  avatar.grupo.userData.sinColision=true;
  const botones=[document.querySelector('#btn-recorrido'),document.querySelector('#btn-recorrido-panel')];
  const hud=document.querySelector('#recorrido-hud'),estado=document.querySelector('#recorrido-estado');
  const ayuda=document.querySelector('.viewer-help'),chip=document.querySelector('.scene-chip');
  const correr=document.querySelector('#recorrido-correr');
  const botonSaltar=document.querySelector('#recorrido-saltar');
  const botonPrimera=document.querySelector('#recorrido-primera-persona');
  let primeraPersona=false,giroEnBorde=0;
  const panelElevador=document.querySelector('#elevador-panel');
  const usarElevador=document.querySelector('#elevador-usar');
  const llamadaElevador=document.getElementById('llamada-ascensor');
  const sentidoElevador=document.getElementById('sentido-ascensor');
  const estadoElevador=document.querySelector('#elevador-estado');
  const pisoElevador=document.querySelector('#elevador-piso');
  const salirElevador=document.querySelector('#elevador-salir');
  const botonesPiso=[...document.querySelectorAll('[data-piso-elevador]')];
  const nivelRecorrido=document.querySelector('#recorrido-nivel');
  function asignar(elemento,propiedad,valor){
    if(elemento[propiedad]!==valor)elemento[propiedad]=valor;
  }
  let revisionElevadores=-1,movimientoReducido=false;
  const teclas=new Set();
  const posicionAnterior=new THREE.Vector3(),objetivo=new THREE.Vector3(),deseada=new THREE.Vector3();
  let activo=false,permitido=true,guardado=null,yaw=0,pitch=.30,distancia=5.5*ESCALA_PERSONAJE,carrera=false,arrastre=null;
  let velocidadActual=0,saludos=0;
  canvas.tabIndex=0;
  canvas.setAttribute('aria-label','Vista del campus. En modo recorrido usa WASD o flechas para moverte y la barra espaciadora para saltar.');
  function limpiar(){
    teclas.clear();arrastre=null;giroEnBorde=0;
    hud.querySelectorAll('[data-mover]').forEach(b=>b.classList.remove('pulsado'));
  }
  function actualizarCamara(dt,inmediata=false){
    if(primeraPersona){
      camara.position.copy(avatar.grupo.position);
      camara.position.y+=1.83*ESCALA_PERSONAJE;
      deseada.set(Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
      camara.lookAt(deseada.add(camara.position));
      return;
    }
    const vistaElevador=elevadores.camara();
    if(vistaElevador){
      camara.position.copy(vistaElevador.posicion);camara.lookAt(vistaElevador.objetivo);return;
    }
    objetivo.copy(avatar.grupo.position);objetivo.y+=MEDIDAS_PERSONAJE.objetivoCamara;
    deseada.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
      .multiplyScalar(distancia).add(objetivo);
    const limite=navegacion.distanciaCamara(objetivo,deseada);
    deseada.sub(objetivo).setLength(limite).add(objetivo);
    if(inmediata||movimientoReducido||camara.position.distanceTo(objetivo)>limite)camara.position.copy(deseada);
    else camara.position.lerp(deseada,1-Math.exp(-10*dt));
    camara.lookAt(objetivo);
  }
  function inicio(){
    if(!permitido)return;
    if(!reiniciarPosicion())return;
    limpiar();carrera=false;correr.setAttribute('aria-pressed','false');
    // Comienza dentro del acceso inferior del croquis, sobre el piso bajo.
    avatar.grupo.position.copy(ubicacionCampus(campus,CONFIG.ingreso.x,.13,35.7));
    avatar.grupo.rotation.y=Math.PI;avatar.reiniciar();yaw=0;pitch=.38;distancia=6.5*ESCALA_PERSONAJE;
    refrescarNavegacion();actualizarCamara(0,true);canvas.focus({preventScroll:true});
  }
  function cambiar(valor){
    if(valor&&!permitido)return;
    if(valor===activo||(!valor&&elevadores.recepcion&&elevadores.bloqueado))return;
    if(valor)antesDeEntrar?.();
    activo=valor;limpiar();
    const capas=[['toggle-muros',perimetro],['toggle-exteriores',extras],['toggle-etiquetas',capaEtiquetas]];
    if(activo){
      guardado={pos:camara.position.clone(),target:controles.target.clone(),torreCVisible:pisosC?.grupo.visible,
        ayuda:ayuda.textContent,chip:chip.textContent,etiquetasDisplay:etiquetas.domElement.style.display,
        capas:capas.map(([id,g])=>({visible:g.visible,checked:document.getElementById(id).checked}))};
      controles.enabled=false;avatar.grupo.visible=!primeraPersona;suelo.visible=true;
      pisosC?.mostrar();
      capas.forEach(([id,g],i)=>{const input=document.getElementById(id);input.disabled=true;input.checked=i!==2;g.visible=i!==2;});
      // Oculta todas las etiquetas, incluida la del acceso exterior.
      etiquetas.domElement.style.display='none';
      ayuda.textContent='Ratón para mirar (arrastra en pantalla táctil) · WASD o flechas para moverte · V para cambiar de cámara · Esc para salir';
      chip.textContent=primeraPersona?'● PRIMERA PERSONA':'● TERCERA PERSONA';
      inicio();
    }else{
      reiniciarPosicion();elevadores.vincularPosicion(null);panelElevador.hidden=true;llamadaElevador.hidden=true;visor.classList.remove('en-elevador');
      avatar.grupo.visible=false;controles.enabled=true;
      if(pisosC)pisosC.grupo.visible=guardado.torreCVisible;
      camara.position.copy(guardado.pos);controles.target.copy(guardado.target);controles.update();
      capas.forEach(([id,g],i)=>{const input=document.getElementById(id);input.disabled=false;input.checked=guardado.capas[i].checked;g.visible=guardado.capas[i].visible;});
      etiquetas.domElement.style.display=guardado.etiquetasDisplay;ayuda.textContent=guardado.ayuda;chip.textContent=guardado.chip;
    }
    visor.classList.toggle('recorriendo',activo);hud.hidden=!activo;
    botones.forEach(b=>{b.setAttribute('aria-pressed',String(activo));b.title=activo?'Volver a la maqueta':'Recorrer el campus';});
    document.querySelector('#btn-recorrido-panel').textContent=activo?'Volver a la maqueta':'Recorrer el campus';
  }
  function alternarCamara(){
    if(!activo)return;
    primeraPersona=!primeraPersona;
    avatar.grupo.visible=!primeraPersona;
    pitch=primeraPersona?0:THREE.MathUtils.clamp(pitch,-.08,.9);
    botonPrimera.setAttribute('aria-pressed',String(primeraPersona));
    chip.textContent=primeraPersona?'● PRIMERA PERSONA':'● TERCERA PERSONA';
    actualizarCamara(0,true);
    canvas.focus({preventScroll:true});
  }
  botonPrimera.addEventListener('click',alternarCamara);
  function saludar(){
    if(!activo)return;
    if(teclas.size===0)avatar.grupo.rotation.y=-yaw;
    avatar.saludar();
    saludos++;
  }
  function reiniciarPosicion(){navegacion.cancelarSalto();return elevadores.reiniciar();}
  function refrescarNavegacion(){
    navegacion.refrescar();
    revisionElevadores=elevadores.revision;
  }
  function saltar(){
    if(activo&&!elevadores.bloqueado)navegacion.saltar(avatar.grupo.position);
  }
  function entrarElevador(){
    if(!activo||navegacion.enAire)return;
    limpiar();elevadores.usar(avatar.grupo.position,sentidoElevador.value);canvas.focus({preventScroll:true});
  }
  function irElevadores(){
    if(!permitido)return;
    if(!activo)cambiar(true);
    limpiar();if(!reiniciarPosicion())return;
    avatar.grupo.position.copy(elevadores.puntoInicio());
    avatar.grupo.rotation.y=-Math.PI/2;yaw=-Math.PI/2;pitch=.42;distancia=4*ESCALA_PERSONAJE;
    refrescarNavegacion();actualizarCamara(0,true);canvas.focus({preventScroll:true});
  }
  document.querySelector('#btn-ir-elevadores').addEventListener('click',irElevadores);
  document.querySelector('#recorrido-elevadores').addEventListener('click',irElevadores);
  function irJardines(){
    if(!permitido)return;
    const punto=typeof jardines?.puntoInicio==='function'?jardines.puntoInicio():jardines?.puntoInicio;
    if(!punto?.isVector3)return;
    if(!activo)cambiar(true);
    limpiar();if(!reiniciarPosicion())return;avatar.reiniciar();
    avatar.grupo.position.copy(punto);refrescarNavegacion();
    const altura=navegacion.altura(punto.x,punto.z,punto.y);
    if(altura!==null)avatar.grupo.position.y=altura;
    avatar.grupo.rotation.y=Math.PI;yaw=0;pitch=.28;distancia=4.4*ESCALA_PERSONAJE;
    actualizarCamara(0,true);canvas.focus({preventScroll:true});
  }
  document.querySelector('#btn-recorrer-jardines')?.addEventListener('click',irJardines);
  document.querySelector('#btn-caminar-pasadizo')?.addEventListener('click',()=>{
    if(!permitido)return;
    if(!activo)cambiar(true);
    limpiar();if(!reiniciarPosicion())return;avatar.reiniciar();
    avatar.grupo.position.copy(ubicacionCampus(campus,-39.35,CONFIG.baseY+.09,-22,true));
    // La cámara exterior no recibe el retranqueo de C; el arranque del recorrido
    // sí debe seguir el eje transformado del vano para no aparecer frente al muro.
    avatar.grupo.position.z=ubicacionCampus(campus,CONFIG.torres.C.x,CONFIG.baseY+.09,-22,true).z;
    avatar.grupo.rotation.y=Math.PI/2;yaw=Math.PI/2;pitch=.12;distancia=2.1*ESCALA_PERSONAJE;
    refrescarNavegacion();actualizarCamara(0,true);canvas.focus({preventScroll:true});
  });
  document.querySelector('#btn-recorrer-c').addEventListener('click',()=>{
    if(!permitido)return;
    if(!activo)cambiar(true);
    limpiar();if(!reiniciarPosicion())return;
    avatar.grupo.position.copy(ubicacionCampus(campus,-39.7,CONFIG.baseY+.01,12.5,true));
    avatar.grupo.rotation.y=Math.PI;yaw=0;pitch=.18;distancia=3.2*ESCALA_PERSONAJE;
    refrescarNavegacion();actualizarCamara(0,true);canvas.focus({preventScroll:true});
  });
  usarElevador.addEventListener('click',entrarElevador);
  salirElevador.addEventListener('click',()=>{limpiar();elevadores.salir(avatar.grupo.position);});
  botonesPiso.forEach(b=>b.addEventListener('click',()=>{
    limpiar();elevadores.viajar(Number(b.dataset.pisoElevador),avatar.grupo.position);
  }));
  const mensajes={llamando:'La cabina está llegando…',abriendo:'Abriendo puertas…',alineando:'Acercándose a la puerta…',
    entrando:'Entrando en la cabina…',dentro:'Elige un piso o sal al vestíbulo.',cerrando:'Cerrando puertas…',
    viajando:'En movimiento',saliendo:'Saliendo al vestíbulo…'};
  function actualizarPanel(){
    const cerca=elevadores.cercano(avatar.grupo.position);
    asignar(llamadaElevador,'hidden',!activo||elevadores.bloqueado||navegacion.enAire||!cerca);
    asignar(botonSaltar,'disabled',elevadores.bloqueado);
    if(cerca){
      const datos=elevadores.datosCercanos(cerca);
      let n=1;
      for(let i=2;i<=11;i++)if(Math.abs(cotaPiso(i)-avatar.grupo.position.y)<Math.abs(cotaPiso(n)-avatar.grupo.position.y))n=i;
      asignar(sentidoElevador,'disabled',n===1||n===11);
      if(sentidoElevador.disabled)asignar(sentidoElevador,'value',n===1?'sube':'baja');
      asignar(usarElevador,'textContent','Llamar ascensor '+cerca.id+' · '+(datos?.pasajeros.length??0)+'/3 · F');
    }
    asignar(panelElevador,'hidden',!activo||!elevadores.bloqueado);
    if(visor.classList.contains('en-elevador')!==!panelElevador.hidden)visor.classList.toggle('en-elevador',!panelElevador.hidden);
    if(!panelElevador.hidden){
      let numero=elevadores.piso;
      if(elevadores.fase==='viajando'){
        for(let n=1;n<=PISOS_ELEVADOR;n++){
          if(Math.abs(elevadores.cotaActual-cotaPiso(n))<Math.abs(elevadores.cotaActual-cotaPiso(numero)))numero=n;
        }
      }
      asignar(pisoElevador,'textContent',`Elevador ${elevadores.seleccionado} · Piso ${numero}`);
      const cabina=elevadores.cabina;
      const espera=elevadores.espera?'Solicitud de piso '+elevadores.piso+' · '+(elevadores.turno?'Turno '+elevadores.turno:'En espera')+'. ':'';
      const plazas=(cabina?.pasajeros.length??0)+'/3 pasajeros';
      const cuenta=cabina?.fase==='abierta'&&elevadores.cuenta!=null?' · Cierre en '+elevadores.cuenta+' s':'';
      const aviso=cabina?.aviso||elevadores.mensaje||(elevadores.fase==='viajando'?'En movimiento':mensajes[elevadores.fase])||'';
      asignar(estadoElevador,'textContent',espera+plazas+cuenta+' · '+aviso);
      asignar(salirElevador,'textContent',`Salir al piso ${elevadores.piso}`);asignar(salirElevador,'disabled',elevadores.fase!=='dentro');
      botonesPiso.forEach(b=>{
        const n=Number(b.dataset.pisoElevador);asignar(b,'disabled',!['dentro','viajando'].includes(elevadores.fase)||n===elevadores.piso||(elevadores.cabina?.paradas??[]).includes(n));
        const pulsado=String((elevadores.cabina?.paradas??[]).includes(n));
        asignar(b,'title','Piso '+n+(pulsado==='true'?' · parada pendiente':''));
        if(b.getAttribute('aria-pressed')!==pulsado)b.setAttribute('aria-pressed',pulsado);
      });
    }
    const subterraneo=avatar.grupo.position.y<-.7;
    const numeroSotano=avatar.grupo.position.y< -4.9?-2:-1;
    asignar(nivelRecorrido,'textContent',subterraneo?`Sótano ${numeroSotano} · Escalera y estacionamiento`:`Torre B · Piso ${elevadores.piso}`);
    asignar(nivelRecorrido,'hidden',!subterraneo&&elevadores.piso===1&&!elevadores.bloqueado);
  }
  botones.forEach(b=>b.addEventListener('click',()=>cambiar(!activo)));
  botonSaltar.addEventListener('click',saltar);
  document.querySelector('#recorrido-saludar').addEventListener('click',saludar);
  document.querySelector('#recorrido-inicio').addEventListener('click',inicio);
  document.querySelector('#recorrido-salir').addEventListener('click',()=>cambiar(false));
  correr.addEventListener('click',()=>{carrera=!carrera;correr.setAttribute('aria-pressed',String(carrera));});
  const codigos=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','KeyE','KeyF','KeyV','Space','Escape']);
  window.addEventListener('keydown',e=>{
    if(!activo||e.target.matches('input,textarea,select,[contenteditable="true"]')||!codigos.has(e.code))return;
    if(e.code==='Space'&&e.target.matches('button,a[href],summary'))return;
    e.preventDefault();
    if(e.code==='KeyV'){if(!e.repeat)alternarCamara();return;}
    if(e.code==='Space'){if(!e.repeat)saltar();return;}
    if(e.code==='Escape'){cambiar(false);botones[0].focus();return;}
    if(e.code==='KeyE'){if(!e.repeat)saludar();return;}
    if(e.code==='KeyF'){if(!e.repeat)entrarElevador();return;}
    teclas.add(e.code);
  });
  window.addEventListener('keyup',e=>teclas.delete(e.code));
  window.addEventListener('blur',limpiar);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)limpiar();});
  for(const boton of hud.querySelectorAll('[data-mover]')){
    boton.addEventListener('pointerdown',e=>{
      if(!activo)return;e.preventDefault();boton.setPointerCapture(e.pointerId);
      teclas.add(boton.dataset.mover);boton.classList.add('pulsado');
    });
    const soltar=()=>{teclas.delete(boton.dataset.mover);boton.classList.remove('pulsado');};
    boton.addEventListener('pointerup',soltar);boton.addEventListener('pointercancel',soltar);boton.addEventListener('lostpointercapture',soltar);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!activo||e.button!==0)return;
    canvas.focus({preventScroll:true});arrastre={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!activo||document.querySelector('dialog[open]'))return;
    const arrastrando=arrastre?.id===e.pointerId;
    if(e.pointerType!=='mouse'&&!arrastrando)return;
    const dx=arrastrando?e.clientX-arrastre.x:e.movementX;
    const dy=arrastrando?e.clientY-arrastre.y:e.movementY;
    yaw+=dx*.006;
    if(e.pointerType==='mouse'){
      const limites=canvas.getBoundingClientRect();
      const margen=24;
      giroEnBorde=THREE.MathUtils.clamp((e.clientX-limites.right+margen)/margen,0,1)
        -THREE.MathUtils.clamp((limites.left+margen-e.clientX)/margen,0,1);
    }
    pitch=THREE.MathUtils.clamp(pitch+dy*.004,primeraPersona?-1.4:-.08,primeraPersona?1.4:.9);
    if(arrastrando){arrastre.x=e.clientX;arrastre.y=e.clientY;}
  });
  const soltarCamara=()=>{arrastre=null;};
  canvas.addEventListener('pointerleave',()=>{giroEnBorde=0;});
  canvas.addEventListener('pointerup',soltarCamara);canvas.addEventListener('pointercancel',soltarCamara);canvas.addEventListener('lostpointercapture',soltarCamara);
  canvas.addEventListener('wheel',e=>{if(activo){e.preventDefault();distancia=THREE.MathUtils.clamp(distancia+e.deltaY*.006,MEDIDAS_PERSONAJE.camaraMin,MEDIDAS_PERSONAJE.camaraMax);}}, {passive:false});
  return {
    get activo(){return activo;},
    soltarMovimiento:limpiar,
    reducirMovimiento(valor){movimientoReducido=!!valor;},
    entrar(){cambiar(true);},
    irASotanos(){
      if(!permitido)return;cambiar(true);if(!reiniciarPosicion())return;limpiar();
      avatar.grupo.position.set(72,.14,20.4);avatar.grupo.rotation.y=Math.PI/2;
      yaw=Math.PI/2;pitch=.26;distancia=4.2*ESCALA_PERSONAJE;actualizarCamara(0,true);
      canvas.focus({preventScroll:true});
    },
    permitir(valor){if(!valor)cambiar(false);permitido=valor;},
    personaje(tipo,uniforme){
      const posicion=avatar.grupo.position.clone(),giro=avatar.grupo.rotation.y,visible=avatar.grupo.visible;
      avatar.dispose();avatar=crearPersonaje({tipo,uniforme});avatar.grupo.userData.sinColision=true;
      avatar.grupo.position.copy(posicion);avatar.grupo.rotation.y=giro;avatar.grupo.visible=visible;escena.add(avatar.grupo);
      saludos=0;velocidadActual=0;
    },
    estado(){const p=avatar.grupo.position;return {x:p.x,y:p.y,z:p.z,giro:avatar.grupo.rotation.y,velocidad:activo?velocidadActual:0,enAire:navegacion.enAire,visible:activo,saludo:saludos};},
    salir(){cambiar(false);},
    actualizar(dt,transcurrido=dt){
      if(!activo)return;
      elevadores.vincularPosicion(avatar.grupo.position);
      if(elevadores.bloqueado)avatar.grupo.rotation.y=elevadores.rotacionPersonaje;
      if(revisionElevadores!==elevadores.revision)refrescarNavegacion();
      const delante=Number(teclas.has('KeyW')||teclas.has('ArrowUp'))-Number(teclas.has('KeyS')||teclas.has('ArrowDown'));
      const lado=Number(teclas.has('KeyD')||teclas.has('ArrowRight'))-Number(teclas.has('KeyA')||teclas.has('ArrowLeft'));
      const longitud=Math.hypot(delante,lado);
      posicionAnterior.copy(avatar.grupo.position);
      if(longitud&&!elevadores.bloqueado){
        yaw+=giroEnBorde*1.8*dt;
        const velocidad=carrera||teclas.has('ShiftLeft')||teclas.has('ShiftRight')?4.8:2.6;
        const dx=(Math.sin(yaw)*delante+Math.cos(yaw)*lado)/longitud;
        const dz=(-Math.cos(yaw)*delante+Math.sin(yaw)*lado)/longitud;
        navegacion.mover(avatar.grupo.position,dx*velocidad*dt,dz*velocidad*dt);
        elevadores.proteger(avatar.grupo.position,posicionAnterior);
        const angulo=Math.atan2(dx,dz),actual=avatar.grupo.rotation.y;
        avatar.grupo.rotation.y+=Math.atan2(Math.sin(angulo-actual),Math.cos(angulo-actual))*(1-Math.exp(-14*dt));
      }
      if(!elevadores.bloqueado)navegacion.actualizarSalto(avatar.grupo.position,dt);
      const velocidad=Math.hypot(avatar.grupo.position.x-posicionAnterior.x,avatar.grupo.position.z-posicionAnterior.z)/Math.max(dt,.001);
      velocidadActual=velocidad;
      const entrando=['alineando','entrando','saliendo'].includes(elevadores.fase);
      const texto=avatar.animar(dt,entrando?1.8:velocidad,navegacion.enAire);
      avatar.grupo.updateMatrixWorld();
      const estadoActual=elevadores.fase==='viajando'?`Viajando al piso ${elevadores.destino}`:texto;
      if(estado.textContent!==estadoActual)estado.textContent=estadoActual;
      actualizarCamara(dt);
      actualizarPanel();
    }
  };
}
