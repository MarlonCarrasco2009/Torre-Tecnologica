import * as T from 'three';
import {CONFIG} from './config.js';
import {piezaC,rotuloC,escaleraC} from './pisos-torre-c.js';

// Ajuste del núcleo de planta 01. Se conservan cafetería, cocina, terraza y fachadas del video.
export function ajustarPlantaUnoC(g){
  for(const n of ['Vestíbulo de servicios higiénicos','Reserva y aseo de cocina','Nicho de servicio desde el parque'])g.getObjectByName(n)?.removeFromParent();
  const servicio=new T.Group();servicio.name='Servicios públicos · plano 01';g.add(servicio);
  const piso=(n,x,z,w,d,c)=>piezaC(servicio,n,x,.008,z,w,.016,d,c);
  piso('Paso entre vestíbulos',-.9,-11.9,19.1,1.55,'#b6b8ae');
  piso('Corredor lateral de servicios',-9,-11.85,2.8,9.4,'#b6b8ae');
  for(const [n,a,b] of [['Mujeres',-11.12,-7.22],['Varones',-16.50,-12.68]]){
    const z=(a+b)/2,c=new T.Group();c.name='SS. HH. públicos · '+n;servicio.add(c);
    piso('Gres de servicios '+n,-.92,z,13.05,b-a,'#c5c9bc');
    for(const zz of [a,b]){
      // Entrada desde el vestíbulo del patio y corredor exterior; vanos a ambos extremos.
      piezaC(c,'Tabique con acceso lateral',-.95,1.94,zz,10,3.88,.14,'#e2dfd4');
      for(const x of [-6.7,5.65])piezaC(c,'Dintel de puerta',x,3.22,zz,1.55,1.32,.14,'#e2dfd4');
    }
    piezaC(c,'Muro junto al corredor exterior',-7.5,1.94,z,.14,3.88,b-a,'#dedcd0');
    piezaC(c,'Retorno del vestíbulo',6.45,1.94,z,.14,3.88,b-a,'#dedcd0');
    const fondo=n==='Mujeres'?b-.4:a+.4;
    for(let i=0;i<4;i++){
      if(n==='Mujeres'&&i===1)continue;
      const x=-5.7+i*1.9;
      piezaC(c,'Cisterna',x,.75,fondo,.51,.65,.18,'#eeeee6');
      piezaC(c,'Inodoro',x,.29,fondo+(n==='Mujeres'?-.4:.4),.55,.58,.70,'#eeeee6');
      piezaC(c,'Separación de cabina',x+.85,1.1,fondo+(n==='Mujeres'?-.6:.6),.06,2.05,1.6,'#91a095');
    }
    if(n==='Mujeres'){
      piezaC(c,'Barra de apoyo accesible',-6.15,.8,-8.15,.045,.045,1.15,'#778580');
      piezaC(c,'Barra posterior accesible',-5.7,.85,-7.65,1.15,.045,.045,'#778580');
    }
    piezaC(c,'Mesada de lavamanos',4,.83,z,1.25,.14,2.4,'#dedfd5');
    for(const dz of [-.65,.65])piezaC(c,'Lavamanos',4,.91,z+dz,.78,.10,.55,'#f3f1e8');
    rotuloC(c,'SS. HH.\n'+n,6.55,2.75,z,1.5,.48,false);
  }
  const cielo=new T.Group();cielo.name='Cielo de servicios higiénicos';servicio.add(cielo);
  piezaC(cielo,'Cielo de servicios',-.95,3.97,-11.86,19.1,.08,9.3,'#dedbd0');cielo.visible=false;
  // El plano ubica la escalera en el extremo exterior, junto a vigilancia.
  // Se retira únicamente mobiliario propuesto que ocupaba ese hueco.
  const apoyo=g.getObjectByName('Pasadizo transversal de Ambiente C');
  for(const o of [...apoyo.children])if(o.name==='Cuarto de apoyo'&&o.position.z<-24)o.removeFromParent();
  const ampliacion=g.getObjectByName('Ampliación de ambientes de servicio');
  for(const o of [...ampliacion.children])if(o.isGroup&&o.position.x<-4&&o.name==='Mueble bajo')o.removeFromParent();
  escaleraC(g).scale.y=(CONFIG.alturaSegundoPisoB-.006)/CONFIG.altoPiso;
  piezaC(g,'Separación del acceso a escalera',-3.55,1.94,-35.1,.14,3.88,9.3,'#dedbd0');
  // Esta cubierta antigua cerraba el hueco ahora documentado de la escalera.
  const tapa=g.getObjectByName('Cubierta de los ambientes ampliados');
  for(const o of [...tapa.children]){
    if(o.name==='Losa de cubierta'){o.scale.x=12.1;o.position.x=2.65;}
    if((o.name==='Junta de cubierta'||o.name.includes('luminaria'))&&o.position.x<-3.4)o.removeFromParent();
  }
  const rotulos=new T.Group();rotulos.name='Planta 01 · nombres del croquis';rotulos.visible=false;g.add(rotulos);
  for(const [texto,x,z,w,d] of [
    ['CAFETERÍA',-1,24,10,2.8],['COCINA',-1,3.6,9,2.4],['SS. HH. MUJERES',-1,-9.2,10,1.6],
    ['SS. HH. VARONES',-1,-14.6,10,1.6],['VESTIDORES / SERVICIOS',-1,-19,12,1.3],
    ['CORREDOR',-1,-23,7,1.2],['VIGILANCIA',0,-28,6,1.5],['ESCALERA',-7,-29.6,5.5,1.4]
  ])rotuloC(rotulos,texto,x,1.45,z,w,d);
  return {cielo,rotulos};
}
