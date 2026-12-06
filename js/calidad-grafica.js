const perfiles={
  boost:{escala:.58,densidadMax:1,pixelesMax:520000,sombra:0,intervaloSombra:0,reflejoPlano:false,alcanceMuebles:14},
  ultra:{escala:1,densidadMax:1.75,pixelesMax:3200000,sombra:3072,intervaloSombra:160,reflejoPlano:true,alcanceMuebles:Infinity},
  alto:  {escala:1,   densidadMax:1.5, pixelesMax:2304000, sombra:2048, intervaloSombra:240, reflejoPlano:true,  alcanceMuebles:Infinity},
  medio: {escala:.85, densidadMax:1.25,pixelesMax:1440000, sombra:1024, intervaloSombra:500, reflejoPlano:false, alcanceMuebles:55},
  bajo:  {escala:.68, densidadMax:1,   pixelesMax:800000,  sombra:0,    intervaloSombra:0,   reflejoPlano:false, alcanceMuebles:24}
};
const clave='senati.calidadGrafica';

export function densidadDeRender(perfil,ancho,alto){
  const densidad=Math.min(window.devicePixelRatio||1,perfil.densidadMax)*perfil.escala;
  return Math.min(densidad,Math.sqrt(perfil.pixelesMax/(ancho*alto)));
}

export function configurarGraficos(aplicar){
  const boton=document.getElementById('btn-graficos');
  const panel=document.getElementById('panel-graficos');
  const ajustes=boton.parentElement;
  let nivel='alto',efectivo='alto',anterior=0,total=0,muestras=0,rapidas=0;
  function elegir(v){nivel=v;efectivo=v==='auto'?'medio':v;total=muestras=rapidas=0;aplicar(perfiles[efectivo],efectivo);}
  try{
    const guardado=localStorage.getItem(clave);
    if(guardado==='auto'||Object.hasOwn(perfiles,guardado))nivel=guardado;
  }catch{/* La preferencia sigue disponible para esta sesión. */}
  panel.querySelector(`[value="${nivel}"]`).checked=true;
  elegir(nivel);

  panel.addEventListener('change',evento=>{
    const valor=evento.target.value;
    elegir(valor);
    try{localStorage.setItem(clave,valor);}catch{/* El ajuste ya está aplicado. */}
  });
  document.addEventListener('pointerdown',evento=>{
    if(ajustes.open&&!ajustes.contains(evento.target))ajustes.open=false;
  });
  document.addEventListener('focusin',evento=>{
    if(ajustes.open&&!ajustes.contains(evento.target))ajustes.open=false;
  });
  document.addEventListener('keydown',evento=>{
    if(evento.key!=='Escape'||!ajustes.open)return;
    evento.stopPropagation();
    ajustes.open=false;
    boton.focus({preventScroll:true});
  });
  return {medir(t,continuo){
    const delta=t-anterior;anterior=t;
    if(nivel!=='auto'||!continuo||delta<=0||delta>1000){total=muestras=0;return;}
    total+=delta;muestras++;
    if(total<2500||muestras<6)return;
    const fps=1000*muestras/total;total=muestras=0;
    const orden=['bajo','medio','alto'],i=orden.indexOf(efectivo);
    rapidas=fps>53?rapidas+1:0;
    const siguiente=fps<26?Math.max(0,i-1):rapidas>=4?Math.min(2,i+1):i;
    if(siguiente!==i){efectivo=orden[siguiente];rapidas=0;aplicar(perfiles[efectivo],efectivo);}
  }};
}
