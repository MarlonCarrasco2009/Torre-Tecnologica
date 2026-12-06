import * as T from 'three';
import {rotuloPlanta} from './arquitectura.js';
import {aplicarPiedraPisos} from '../piedra-piso.js';
import {crearServiciosC1} from './servicios.js';
import {crearTecnicosC1} from './tecnicos.js';
import {ajustarAlimentacionC1} from './alimentacion.js';
import {refinarCafeteriaC1} from './cafeteria.js';


// Los nombres confirmados de los videos completan las etiquetas ilegibles.

export function ajustarPlantaUnoC(g){
  const ampliacion=g.getObjectByName('Ampliación de ambientes de servicio');
  const envolvente=new Set(['Testero cerrado','Zócalo interior del testero','Retorno al muro del patio',
    'Muro lateral de servicios','Paño gris hasta el cerco','Junta horizontal de fachada',
    'Encuentro del muro gris con el piso','Panel vertical de fachada · video 25 noviembre']);
  for(const o of [...ampliacion.children])if(!envolvente.has(o.name))o.removeFromParent();
  ajustarAlimentacionC1(g);
  refinarCafeteriaC1(g);
  const servicios=crearServiciosC1(g),tecnicos=crearTecnicosC1(g);
  const acceso=servicios.modulo.getObjectByName('Acceso a los tres servicios higiénicos');
  const pavimento=acceso.children.find(o=>o.name.startsWith('Pavimento'));
  pavimento.material=pavimento.material.clone();pavimento.material.color.set('#969a94');
  aplicarPiedraPisos([acceso,tecnicos.modulo],'#969a94');

  const tapa=g.getObjectByName('Cubierta de los ambientes ampliados');
  for(const o of [...tapa.children]){
    if(o.name==='Losa de cubierta'){o.scale.x=12.1;o.position.x=2.65;}
    if((o.name==='Junta de cubierta'||o.name.toLowerCase().includes('luminaria'))&&o.position.x<-3.4)o.removeFromParent();
  }
  const rotulos=new T.Group();rotulos.name='Planta 01 · nombres del croquis';rotulos.visible=false;g.add(rotulos);
  for(const [texto,x,z,w,d] of [
    ['CAFETERÍA C-100',-1,24,10,2.8],['COCINA',.8,3.6,8,2.4],['LAVADO',-8.4,-.8,3,1.1],
    ['ESCALERA',-7,-34,5.5,1.4]
  ])rotuloPlanta(rotulos,texto,x,z,w,d);
  const etiquetas={limpieza:'LIMPIEZA',calentadores:'CALENTADORES',tecnico:'CUARTO TÉCNICO',deposito:'DEPÓSITO',
    comunicaciones:'COMUNICACIONES',pasadizo:'PASADIZO','sshh-administrativos':'SS.HH. ADM'};
  for(const modulo of [servicios.modulo,tecnicos.modulo])modulo.traverse(o=>{
    const r=o.userData.ambienteC1;
    if(!r||['vestibulo-sshh','paso-escalera'].includes(r.id))return;
    rotuloPlanta(rotulos,etiquetas[r.id]??r.nombre.toUpperCase(),(r.x0+r.x1)/2,(r.z0+r.z1)/2,Math.min(7,r.x1-r.x0-.4),.7);
  });
  return {cielo:servicios.cielo,cieloPasadizo:tecnicos.cielo,rotulos};
}
