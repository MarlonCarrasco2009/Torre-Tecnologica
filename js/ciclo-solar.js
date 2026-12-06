// Tiempo en segundos desde que se entra al campus.
export function faseSolar(segundos){
  const t=((segundos%1500)+1500)%1500;
  const suave=x=>x*x*(3-2*x);
  if(t<600)return {fase:'dia',tarde:0,noche:0};
  if(t<900)return {fase:'tarde',tarde:suave(Math.min(1,(t-600)/150)),noche:suave(Math.max(0,(t-750)/150))};
  // El amanecer ocupa el último minuto del tramo nocturno y cierra el ciclo.
  const amanecer=suave(Math.max(0,(t-1440)/60));
  return {fase:'noche',tarde:1-amanecer,noche:1-amanecer};
}
