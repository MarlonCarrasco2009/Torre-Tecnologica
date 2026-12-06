// Minutos reales de día / noche: 10 y 5. Los clientes reciben el mismo origen UTC.
export const DIA_REAL=600000, NOCHE_REAL=300000, CICLO=DIA_REAL+NOCHE_REAL;
export const CLIMAS=['despejado','nublado','garua','lluvia'];
const modulo=(v,n)=>(v%n+n)%n;
const suave=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const optica=[
  {nubes:0,niebla:0,lluvia:0},{nubes:.72,niebla:.15,lluvia:0},
  {nubes:.86,niebla:.86,lluvia:.18},{nubes:.98,niebla:.45,lluvia:.85}
];
export function luzHora(h){
  const angulo=(h-6)*Math.PI/12,altura=Math.sin(angulo);
  return {noche:1-suave((altura+.17)/.34),tarde:1-suave(Math.abs(altura)/.5),
    fase:altura<-.05?'noche':altura<.33?'tarde':'dia'};
}
export function horaDelCampus(utc,epoca){
  const t=modulo(utc-epoca,CICLO);
  return t<DIA_REAL?6+12*t/DIA_REAL:modulo(18+12*(t-DIA_REAL)/NOCHE_REAL,24);
}
function indiceClima(semilla,turno){
  let h=(semilla^Math.imul(turno,0x9e3779b1))>>>0;
  h=Math.imul(h^(h>>>16),0x85ebca6b);
  return (h^(h>>>13))>>>30;
}
export function ambienteSala(config,utc){
  const t=utc-config.epoca,periodo=180000,turno=Math.floor(t/periodo);
  const previo=indiceClima(config.semilla,turno-1),actual=indiceClima(config.semilla,turno);
  const mezcla=suave(modulo(t,periodo)/30000);
  const valores={hora:horaDelCampus(utc,config.epoca),clima:CLIMAS[actual]};
  for(const k of ['nubes','niebla','lluvia'])valores[k]=optica[previo][k]+(optica[actual][k]-optica[previo][k])*mezcla;
  return valores;
}
export function crearRelojLocal(ahora){
  let base=12,desde=ahora,velocidad=1,pausa=false,clima='despejado';
  const hora=t=>modulo(base+(pausa?0:(t-desde)*24/CICLO*velocidad),24);
  function reanclar(t){base=hora(t);desde=t;}
  return {estado(t){return {hora:hora(t),clima,...optica[CLIMAS.indexOf(clima)],pausa,velocidad};},
    fijarHora(h,t){if(Number.isFinite(h)){desde=t;base=modulo(h,24);}},
    pausar(p,t){reanclar(t);pausa=p;},ritmo(v,t){if([.25,1,10,60,120].includes(v)){reanclar(t);velocidad=v;}},
    elegir(c){if(CLIMAS.includes(c))clima=c;}
  };
}
export function permiteAmbientePersonal(modo,enServidor){return !enServidor||modo==='solitario';}

export function crearConfiguracionSala(epoca,semilla){return {epoca,semilla:semilla>>>0,rev:1};}
