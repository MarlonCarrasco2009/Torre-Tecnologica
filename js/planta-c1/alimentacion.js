import {ejeCocina,limiteCocina,ambiente,caja,grupo,muro,rotulo} from './arquitectura.js';

export function ajustarAlimentacionC1(g){
  const cafe=g.getObjectByName('Cafetería interior');
  cafe.userData.info={nombre:'Cafetería C-100',torre:'C',descripcion:'Capacidad indicada: 146 personas. Techo alto con instalaciones visibles, autoservicio y conexión acristalada al comedor exterior.'};
  cafe.getObjectByName('Señal plegable de piso húmedo')?.removeFromParent();
  const techo=cafe.getObjectByName('Techo visto · cafetería');
  for(const pieza of techo.children)pieza.position.y+=.67;
  for(const columna of cafe.getObjectsByProperty('name','Columna blanca')){columna.scale.y+=.67;columna.position.y+=.335;}
  caja(cafe,'Cierre alto sobre la mampara',8.6,4.16,22,.19,.28,20,'#92938d');
  rotulo(cafe,'CAFETERÍA C-100\nCAPACIDAD 146',8.715,3.2,19.45,Math.PI/2,1.45,.45);
  const cocina=g.getObjectByName('Cocina y acceso de servicio');
  for(const nombre of ['Baldosa terracota','Tabique de cocina','Cierre tras cocción','Despensa entre cocina y servicios',
    'Material de servicio','Recipiente verde','Interior del recipiente','Olla','Carro auxiliar de acero',
    'Preparación junto a la puerta','Cubo de acero','Boca del cubo','Cubo con tapa','Tapa del cubo','Contenedor marrón','Tapa de contenedor']){
    for(const objeto of cocina.getObjectsByProperty('name',nombre))objeto.removeFromParent();
  }
  cocina.getObjectByName('Puerta · Despensa')?.parent.removeFromParent();
  const zonas=grupo(cocina,'Distribución de cocina, lavado y servicio');
  const retorno=ejeCocina+(11.92-ejeCocina)*.50;
  ambiente(zonas,'cocina','Cocina',-6.3,limiteCocina,ejeCocina,11.92,'#d7d4c9');
  caja(zonas,'Pavimento lateral fuera de cocina',(limiteCocina+8.6)/2,.018,(ejeCocina+11.92)/2,
    8.6-limiteCocina,.036,11.92-ejeCocina,'#c8cdc6');
  muro(zonas,'Tabique longitudinal junto a cocina','z',limiteCocina,ejeCocina+.08,retorno+.08);
  muro(zonas,'Retorno hacia el jardín','x',retorno,limiteCocina+.08,8.6);
  const lavado=ambiente(zonas,'lavado','Lavado',-10.5,-6.3,ejeCocina,11.92,'#c8cdc6');
  // Suelo de lavado en tres piezas alrededor del nicho independiente.
  lavado.children[0].removeFromParent();
  for(const [a,b,c,d] of [[-10.5,-6.3,ejeCocina,4.65],[-10.5,-6.3,7,11.92],[-8.55,-6.3,4.65,7]])
    caja(lavado,'Pavimento de lavado',(a+b)/2,.018,(c+d)/2,b-a,.036,d-c,'#c8cdc6');
  muro(zonas,'Separación cocina y lavado','z',-6.3,ejeCocina+.08,11.84,[{centro:3.35,nombre:'Lavado',id:'lavado',ancho:1.6}]);
  const vacio=ambiente(zonas,'servicio-vacio','Servicio · interior sin documentar',-10.5,-8.55,4.65,7,'#8e938c');
  vacio.userData.sinMobiliario=true;
  muro(vacio,'Fondo del cuarto de servicio','z',-8.55,4.73,6.92);
  muro(vacio,'Lateral del cuarto de servicio','x',4.65,-10.5,-8.55);
  muro(vacio,'Lateral del cuarto de servicio','x',7,-10.5,-8.55);
  const puerta=cocina.getObjectByName('Puerta doble de cocina al parque');
  puerta.name='Nicho lateral de servicio · puerta doble';
  puerta.position.x+=.6;
  caja(puerta,'Cierre superior del nicho',0,3.46,0,.16,.84,2.35,'#e2dfd5');
  for(const hoja of puerta.children.filter(o=>o.userData.puertaInteractiva)){
    hoja.userData.abierta=false;hoja.rotation.y=0;hoja.userData.accesoC1='servicio-vacio';
    const panel=hoja.children.find(o=>o.name==='Hoja lavable de cocina');
    panel.material=panel.material.clone();panel.material.color.set('#deddd5');
    const medio=panel.position.z,ancho=panel.scale.z;
    for(const herraje of hoja.getObjectsByProperty('name','Protección inferior de acero'))herraje.removeFromParent();
    for(const nombre of ['Tirador tubular','Anclaje'])for(const herraje of hoja.getObjectsByProperty('name',nombre))herraje.removeFromParent();
    for(const cara of [-1,1])for(let i=0;i<5;i++)caja(hoja,'Rejilla ventilada de servicio',cara*.03,.2+i*.055,medio,.014,.022,ancho-.15,'#aaaDA5');
    if(hoja.name==='Hoja izquierda'){
      for(const cara of [-1,1]){
        caja(hoja,'Roseta de manija',cara*.038,1.05,ancho-.14,.022,.085,.085,'#969d99');
        caja(hoja,'Manija de servicio',cara*.073,1.05,ancho-.22,.045,.032,.19,'#969d99');
      }
      caja(hoja,'Cierrapuertas superior',-.067,2.46,.18,.075,.07,.24,'#969d99');
    }
  }
  // Dos islas dejan libres el tabique de lavado y el paso entre mesas.
  const mesas=cocina.getObjectsByProperty('name','Mesa de trabajo de acero');
  mesas[0].removeFromParent();
  mesas[1].position.set(-2.7,0,1.25);mesas[2].position.set(1.12,0,1.25);
  cocina.getObjectByName('Almacenaje de bandejas').position.set(-4.6,0,8.7);
  // El lavadero termina antes de la pared del nicho; se desplaza completo.
  for(const nombre of ['Mesa de lavado','Cubeta de lavado','Grifo','Caño']){
    for(const pieza of cocina.getObjectsByProperty('name',nombre)){
      pieza.position.x+=3.8;pieza.position.z+=2.35;
    }
  }
  for(const pieza of [...cocina.children]){
    if(pieza.name==='Tapa'&&pieza.position.x<-10.5)pieza.removeFromParent();
  }
  cocina.getObjectsByProperty('name','Armario frigorífico').forEach((o,i)=>o.position.set(-5.35+i*1.65,0,ejeCocina+.70));
  cocina.getObjectByName('Estantería de provisiones').position.set(-1.25,0,ejeCocina+.63);
  cocina.getObjectByName('Cocción y hornos').position.set(limiteCocina-.88,0,ejeCocina+4.12);
  cocina.getObjectByName('Lavado de vajilla y escurrido').position.set(-5.38,0,-.10);
  cocina.getObjectByName('Carro de cubetas de preparación').position.set(.78,0,-1.90);
  const isla=cocina.children.find(o=>o.name==='Mueble bajo'&&o.getObjectByName('Tabla de corte'));
  isla.position.set(-1.15,0,4.42);
  for(const o of cocina.children){
    if(o.position.z< -6.8)o.position.z+=ejeCocina+7.15;
    if(o.name==='Paramento lavable de cocina'||o.name==='Zócalo sanitario')o.position.x-=8.6-limiteCocina;
  }
  // El revestimiento pertenece al tramo cerrado del nuevo tabique.
  for(const nombre of ['Paramento lavable de cocina','Zócalo sanitario']){
    const [tramo,sobrante]=cocina.getObjectsByProperty('name',nombre);
    tramo.position.z=(retorno+ejeCocina)/2;tramo.scale.z=retorno-ejeCocina;
    sobrante.removeFromParent();
  }
  const cielo=cocina.getObjectByName('Cielo de cocina');
  cielo.position.x=(limiteCocina-6.3)/2;cielo.children[0].scale.x=(limiteCocina+6.3)/19.1;
  cielo.position.z=(11.92+ejeCocina)/2;cielo.children[0].scale.y=(11.92-ejeCocina)/19.2;
  return zonas;
}
