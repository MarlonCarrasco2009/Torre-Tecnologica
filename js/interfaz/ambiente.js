import {crearRelojLocal,ambienteSala,permiteAmbientePersonal} from '../compartido/ambiente.js';

export function crearPanelAmbiente(red,invalidar){
  const id=s=>document.getElementById(s);
  const panel=id('mandos-ambiente'),barra=id('hora-ambiente'),horaVisible=id('lectura-ambiente'),
    pausa=id('pausa-ambiente'),ritmo=id('ritmo-ambiente'),clima=id('clima-ambiente'),aviso=id('autoridad-ambiente');
  const nombres={despejado:'Despejado',nublado:'Nublado',garua:'Garúa costera',lluvia:'Lluvia ligera'};
  const presets={dia:12,tarde:17.5,noche:22};
  let personal=true,local=crearRelojLocal(performance.now()),minutoAnterior=-1,climaAnterior='';
  const cambiar=fn=>{if(!personal)return;fn(performance.now());minutoAnterior=-1;invalidar();};
  for(const [nombre,h] of Object.entries(presets)){
    id('btn-luz-'+nombre).onclick=()=>cambiar(t=>{local.fijarHora(h,t);local.pausar(true,t);});
  }
  id('btn-luz-ciclo').onclick=()=>cambiar(t=>local.pausar(false,t));
  id('btn-adelantar-ciclo').onclick=()=>cambiar(t=>{
    const h=local.estado(t).hora;local.fijarHora(h<6||h>=19?12:h<16?17.5:22,t);
  });
  barra.oninput=()=>cambiar(t=>local.fijarHora(Number(barra.value),t));
  pausa.onclick=()=>cambiar(t=>local.pausar(!local.estado(t).pausa,t));
  ritmo.onchange=()=>cambiar(t=>local.ritmo(Number(ritmo.value),t));
  clima.onchange=()=>cambiar(()=>local.elegir(clima.value));
  return {configurar(modo,enServidor,t){
    personal=permiteAmbientePersonal(modo,enServidor);
    local=crearRelojLocal(t);panel.disabled=!personal;
    aviso.textContent=personal?'':'Controlado por el servidor';
    minutoAnterior=-1;climaAnterior='';
  },leer(t){
    const e=personal||!red.ambiente?local.estado(t):ambienteSala(red.ambiente,red.utc());
    const minuto=Math.floor(e.hora*60);
    if(minuto!==minutoAnterior||e.clima!==climaAnterior){
      horaVisible.textContent=String(Math.floor(minuto/60)).padStart(2,'0')+':'+String(minuto%60).padStart(2,'0')+' · '+nombres[e.clima];
      if(document.activeElement!==barra)barra.value=String(e.hora);clima.value=e.clima;
      pausa.textContent=e.pausa?'Reanudar':'Pausar';pausa.setAttribute('aria-pressed',String(!!e.pausa));
      ritmo.value=String(e.velocidad??1);
      id('btn-luz-ciclo').setAttribute('aria-pressed',String(!e.pausa));
      minutoAnterior=minuto;climaAnterior=e.clima;
    }
    return e;
  }};
}
