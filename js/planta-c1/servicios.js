import {ejeCocina,ambiente,caja,grupo,muro} from './arquitectura.js';
import {acabarPisosSanitarios} from './sanitarios.js';

export function crearServiciosC1(g){
  const modulo=grupo(g,'Servicios públicos · plano 01');
  const muros=grupo(modulo,'Divisiones únicas · servicios C1');
  const cuarto=(id,n,a,b,c,d)=>ambiente(modulo,id,n,a,b,c,d,'#c2bfb5');
  cuarto('sshh-mujeres','SS.HH. mujeres',-10.5,2.8,-13.15,ejeCocina);
  const hombres=cuarto('sshh-hombres','SS.HH. varones',-10.5,8.6,-18,-13.15);
  const frente=5.85;
  cuarto('sshh-accesible','SS.HH. accesible',2.8,frente,-10.65,ejeCocina);
  const acceso=cuarto('vestibulo-sshh','Acceso a los tres servicios higiénicos',2.8,8.6,-13.15,-10.65);
  acceso.userData.vestibuloSinSalida=true;
  caja(acceso,'Pavimento del acceso lateral a baños',(frente+8.6)/2,.018,(-10.65+ejeCocina)/2,
    8.6-frente,.036,ejeCocina+10.65,'#969a94');
  acceso.userData.info.descripcion='Acceso desde el jardín a la zona abierta de servicios del primer piso.';
  muro(muros,'Separación cocina y baños','x',ejeCocina,-10.5,8.6);
  // Servicios de apoyo antes del paso transversal; vestuarios al otro lado.
  cuarto('duchas-mujeres','Duchas mujeres',-10.5,-7.2,-21.66,-18);
  cuarto('duchas-hombres','Duchas hombres',-7.2,-3.7,-21.66,-19.4);
  caja(hombres,'Pavimento del entrante de varones',-5.45,.018,-18.7,3.5,.036,1.4,'#c2bfb5');
  cuarto('limpieza','Cuarto de Limpieza',-3.7,.5,-21.66,-18);
  cuarto('calentadores','Cuarto de Calentadores',.5,4.2,-21.66,-18);
  cuarto('tecnico','Cuarto técnico · equipos',4.2,8.6,-21.66,-18);
  acabarPisosSanitarios(modulo);
  const cielo=grupo(modulo,'Cielo de servicios higiénicos');cielo.userData.sinColision=true;
  caja(cielo,'Cielorraso de servicios',-.95,3.98,(ejeCocina-21.66)/2,19.1,.08,ejeCocina+21.66,'#e7e4db');cielo.visible=false;
  return {modulo,cielo};
}
