import {puertaDeBano} from '../puerta-bano.js';
import {crearUrinariosB,crearCabinasHombresB,profundidadCabinaB} from '../interiores-c.js';
import {crearLavaderoHombres} from '../lavadero.js';
import {crearPiso1C} from './piso1-c.js';
import * as THREE from 'three';
import { crearRelieveSenati,crearLogoSenatiCompleto } from '../logo-senati.js';
import { ajustarX,ajustarZ } from '../franja-campus.js';
import { AMBIENTES,CONFIG,distribucionInterior,entrepisoA,espesorMuroFrontalA,anchoPasilloOesteA,desnivelRemateFrontalA } from '../config.js';
import { bloque,placa,columna,etiqueta,paredVidrio,paredConPuertas,paredConPuerta,fachadaTorreA,finVidrioAdmision } from '../geometria.js';
import { crearZonaElevadores,ENSANCHE_POR_FILA,cotaPiso,acabadoFranjasElevadores,materialLosetasElevadores } from '../elevadores.js';

const acabadoTabiquesAdmision=new THREE.MeshStandardMaterial({color:'#40444c',roughness:.84});
const acabadoParedEscalera=new THREE.MeshStandardMaterial({color:'#fafafa',roughness:.9});
const grisFachada=new THREE.MeshStandardMaterial({color:'#40444c',roughness:.9});
// El canto y los cierres exteriores comparten la cara inferior de cada losa.
const espesorLosaPlanta=entrepisoA-CONFIG.altoPiso;

function crearLosaSegundo(padre,torre,paños,sueloVestibulo=null,nombre=`Losa del segundo piso de Torre ${torre.id}`){
  const losa=new THREE.Group();
  losa.name=nombre;
  padre.add(losa);
  const nivel=cotaPiso(2),inferior=nivel-espesorLosaPlanta;
  const material=new THREE.MeshStandardMaterial({color:'#c7c5be',roughness:.88});
  for(const [izq,der,desde,hasta,acabadoSuperior,cantoOeste,cantoPosterior,cantoEste,cantoFrontal,realce=0] of paños){
    const superior=nivel+realce;
    const pieza=bloque(losa,{x:(izq+der)/2,z:(desde+hasta)/2,y:(inferior+superior)/2,
      ancho:der-izq,fondo:hasta-desde,alto:superior-inferior,material});
    pieza.userData.techoBlanco=true;
    if(torre.id==='A' && izq===paños[0][0] && der===paños[0][1])pieza.userData.filaPlafones='z';
    if(torre.id==='B' && nombre.startsWith('Tablero') && acabadoSuperior===sueloVestibulo?.material[2])pieza.userData.filaPlafones='x';
    if(torre.id==='B' && der-izq<4.5 && hasta-desde>4 && acabadoSuperior)pieza.userData.filaPlafones='z';
    if(acabadoSuperior || cantoOeste || cantoPosterior || cantoEste || cantoFrontal)pieza.material=[cantoEste??material,cantoOeste??material,acabadoSuperior??material,material,cantoFrontal??material,cantoPosterior??material];
    if(torre.id==='A')pieza.material=[material,grisFachada,acabadoSuperior??material,material,grisFachada,material];
    // Los dos puentes salen del borde este de B y sus costados miran hacia ±Z.
    if(torre.id==='B' && izq===torre.ancho/2){
      pieza.material=[material,material,acabadoSuperior??material,material,grisFachada,grisFachada];
    }
    if(sueloVestibulo && acabadoSuperior===sueloVestibulo.material[2]){
      const {width,depth}=sueloVestibulo.geometry.parameters;
      const {position,uv}=pieza.geometry.attributes;
      const origen=padre.worldToLocal(sueloVestibulo.getWorldPosition(new THREE.Vector3()));
      for(let i=0;i<uv.count;i++){
        if(pieza.geometry.attributes.normal.getY(i)<.99)continue;
        const x=torre.x+pieza.position.x+position.getX(i);
        const z=torre.z+pieza.position.z+position.getZ(i);
        uv.setXY(i,.5+(ajustarX(x)-ajustarX(torre.x+origen.x))/width,
          .5-(ajustarZ(z,x)-ajustarZ(torre.z+origen.z,torre.x+origen.x))/depth);
      }
    }
  }
  return losa;
}

// Devuelve un grupo independiente por torre: exactamente el PRIMER piso.
// Los demás niveles los crearán otros compañeros en módulos diferentes.
export function crearPiso1(torre, objetosSeleccionables, capaEtiquetas){
  if(torre.id==='C')return crearPiso1C(torre,objetosSeleccionables,capaEtiquetas);
  const grupo=new THREE.Group(); grupo.name=`Piso 1 - Torre ${torre.id}`;
  const pisoBlancoOnce=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.88});
  const plantaOnce=new THREE.Group();
  plantaOnce.name='Planta abierta del undécimo piso';
  const plantaDecima=new THREE.Group();
  plantaDecima.name='Planta abierta del décimo piso';
  const plantaOctava=new THREE.Group();
  plantaOctava.name='Planta abierta del octavo piso';
  const plantaAbierta=new THREE.Group();
  plantaAbierta.name='Planta abierta del séptimo piso';
  const tabiquesSexto=new THREE.Group();
  tabiquesSexto.name='Tabiques junto a la división central del sexto piso';
  const cierreQuinto=new THREE.Group();
  cierreQuinto.name='Pared en L del acceso central del quinto piso';
  const muroCuarto=new THREE.Group();
  muroCuarto.name='Muro liso en L del cuarto piso';
  const suelosCuarto=new Map();
  const suelosPasadizo=new Map();
  const segundoA=torre.id==='A'?new THREE.Group():null;
  if(segundoA){
    segundoA.name='Piso 2 - Torre A';
    grupo.add(segundoA);
  }
  const w=torre.ancho,d=torre.fondo;
  // El diseño anterior usaba 16 x 54 para todas las torres. Ahora los ambientes
  // crecen con la huella real de C, B y A, sin alterar el archivo de cada piso.
  const factorX=w/16;
  const {factorZ,desplazamientoZ}=distribucionInterior(torre);
  const posicionZ=z=>z*factorZ+desplazamientoZ;
  const avanceDerecha=torre.id==='B'?2*ENSANCHE_POR_FILA:0;
  const avanceElevadores=-3; // Hacia la Biblioteca en el eje Z de la Torre B.
  const finMuroJardinB=-1;
  const inicioMuroJardinB=-33.22;
  const inicioVentana=inicioMuroJardinB+.9,anchoVentana=1.65,finVentana=inicioVentana+anchoVentana;
  const finGris=finVentana+1.6;
  const finPaso=finGris+1.1/CONFIG.escalaLongitudinalCampus;
  const profundidadAcceso=1.5;
  const zExteriorB=posicionZ(-25)-avanceDerecha+1.25-.15;
  const bordeAmpliadoB=zExteriorB-1.7;
  const ejePosteriorB=bordeAmpliadoB+.15;
  const bordeEstePosteriorB=w/2+.3;
  const ejeFachadaPasilloB=w/2-(.166+.025/2);
  const topicoA=AMBIENTES.A.find(a=>a.id==='a-topico');
  const inicioPuenteAdmision=CONFIG.torres.A.z-torre.z+topicoA.z+topicoA.fondo/2+.2;
  // Base maciza elevada: la cara superior queda a la cota de llegada de las escaleras.
  const baseInferior=.08,superficie=CONFIG.baseY+.01;
  const base={y:(baseInferior+superficie)/2,
    alto:superficie-baseInferior,fondo:d,color:CONFIG.acabados.piso};
  const ceramica=torre.id==='B'?crearCeramicaBlanca():null;
  if(torre.id==='A'){
    // Dos partes contiguas: la textura se aplica a la propia base, sin láminas superpuestas.
    const fachada=13*w/32,anchoPasillo=w/2-fachada;
    bloque(grupo,{...base,x:(fachada-w/2)/2,ancho:fachada+w/2})
      .name='Base del área abierta de Torre A';
    // Recorta el saliente junto al Tópico hasta el borde exterior del muro bajo.
    // La explanada existente aporta el piso nivelado en el tramo retirado.
    const topico=AMBIENTES.A.find(ambiente=>ambiente.id==='a-topico');
    const inicioPasillo=topico.z-(-topico.fondo/2+.8+1.35/2)-.45;
    bloque(grupo,{...base,x:(fachada+w/2)/2,ancho:anchoPasillo,
      z:(inicioPasillo+d/2)/2,fondo:d/2-inicioPasillo})
      .name='Base del pasillo exterior de Torre A';
  }else if(torre.id==='B'){
    const elevadores=AMBIENTES.B.find(ambiente=>ambiente.id==='b-elevadores');
    const bordeJardin=posicionZ(elevadores.z)+elevadores.fondo*factorZ/2-elevadores.recorteFrontal+1.5+avanceElevadores;
    const caraOeste=-elevadores.ancho*factorX/2-.15;
    const caraPosterior=ejePosteriorB+.15;
    const fondoAcceso=caraOeste+.3+profundidadAcceso;
    bloque(grupo,{...base,x:(caraOeste+fondoAcceso)/2,ancho:fondoAcceso-caraOeste,
      z:(finPaso+finGris)/2,fondo:finPaso-finGris}).name='Pavimento del acceso a la biblioteca';
    bloque(grupo,{...base,x:(caraOeste-w/2)/2,ancho:caraOeste+w/2,
      z:(bordeJardin+caraPosterior)/2,fondo:bordeJardin-caraPosterior})
      .name='Pavimento lateral oeste de Torre B';
    bloque(grupo,{...base,ancho:w,z:(bordeJardin+d/2)/2,fondo:d/2-bordeJardin})
      .name='Base frontal de Torre B';
  }else{
    bloque(grupo,{...base,ancho:w});
  }

  // Una columna gruesa en cada círculo del croquis: zonas abiertas de A y B.
  // Sustituye las filas de pilares delgados de esas dos torres.
  if(torre.id==='A'||torre.id==='B'){
    const anchoColumna=1.9;
    const colorColumnasPasillo='#65666A';
    // Compensa la escala Z del campus para conservar la sección cuadrada en planta.
    const fondoColumna=anchoColumna/CONFIG.escalaLongitudinalCampus;
    const retiroDelJardin=1.2;
    if(torre.id==='B'){
      const soporteLateral=bloque(grupo,{x:4.6,z:d/2-7.5-retiroDelJardin,y:superficie+CONFIG.altoPiso/2,
        ancho:anchoColumna,alto:CONFIG.altoPiso,fondo:fondoColumna,color:colorColumnasPasillo});
      soporteLateral.userData.conservarForma=true;
      soporteLateral.name='Columna frontal junto al jardín - Torre B';
      const inicioMuro=inicioMuroJardinB,finMuro=finMuroJardinB,altoMuro=4.4;
      const muro={x:ejeFachadaPasilloB,z:(inicioMuro+finMuro)/2,largo:finMuro-inicioMuro};
      const inicioVano=-14.35,altoVano=2.85;
      const anchoVano=4.6/CONFIG.escalaLongitudinalCampus;
      // La fachada se compacta en Z; dimensionar el vidrio en el espacio final.
      const zInicio=ajustarZ(inicioVano,muro.x);
      function puntoVano(distancia){
        let a=inicioVano,b=finMuro;
        for(let i=0;i<32;i++){
          const medio=(a+b)/2;
          if(ajustarZ(medio,muro.x)<zInicio+distancia)a=medio;else b=medio;
        }
        return (a+b)/2;
      }
      const finVano=puntoVano(anchoVano);
      const inicioVentanal=-21,finVentanal=inicioVano;
      const espesorTabique=.12,profundidadTabique=2.8;
      const paredInterior={y:CONFIG.baseY+altoMuro/2,alto:altoMuro,color:'#ffffff'};
      const caraFachada=muro.x-.15;
      const ejeRecto=finVentanal-1.6,ejeL=inicioVentanal-.25;
      for(const eje of [ejeRecto,ejeL]){
        bloque(grupo,{...paredInterior,x:caraFachada-profundidadTabique/2,z:eje,
          ancho:profundidadTabique,fondo:espesorTabique}).name='Tabique interior frente al jardín de la biblioteca';
      }
      const largoRetorno=(ejeRecto-ejeL)*.56;
      bloque(grupo,{...paredInterior,x:caraFachada-profundidadTabique+espesorTabique/2,
        z:ejeL+(espesorTabique+largoRetorno)/2,ancho:espesorTabique,fondo:largoRetorno})
        .name='Retorno en L frente al jardín de la biblioteca';
      const antepecho=.46,dintel=2.7;
      const esquinaAula=ejePosteriorB+.15;
      bloque(grupo,{x:bordeEstePosteriorB-.15,y:CONFIG.baseY+altoMuro/2,z:(esquinaAula+inicioMuro)/2,
        ancho:.3,alto:altoMuro,fondo:inicioMuro-esquinaAula,color:'#40444c'}).name='Cierre gris del aula junto al jardín';
      for(const [desde,hasta,base,tope=altoMuro] of [[inicioMuro,inicioVentana,0],
        [inicioVentana,finVentana,0,antepecho],[inicioVentana,finVentana,dintel],
        [finVentana,finGris,0],[finGris,inicioPuenteAdmision,0],[inicioPuenteAdmision,inicioVentanal,0],[inicioVentanal,finVentanal,altoVano],
        [inicioVano,finVano,altoVano],[finVano,finMuro,0]]){
        bloque(grupo,{x:hasta<=inicioPuenteAdmision?bordeEstePosteriorB-.15:muro.x,y:CONFIG.baseY+(base+tope)/2,z:(desde+hasta)/2,
          ancho:.3,alto:tope-base,fondo:hasta-desde,color:hasta<=finGris?'#40444c':'#45474e'}).name='Pared lateral del nuevo jardín de Torre B';
      }
      const caraInteriorPosterior=bordeEstePosteriorB-.3;
      bloque(grupo,{x:(caraFachada+caraInteriorPosterior)/2,y:CONFIG.baseY+altoMuro/2,z:inicioPuenteAdmision-.15,
        ancho:caraInteriorPosterior-caraFachada,alto:altoMuro,fondo:.3,color:'#45474e'});
      for(const rotacion of [Math.PI/2,-Math.PI/2]){
        const huecos=[[inicioMuro,inicioPuenteAdmision,0,altoMuro],[inicioVentanal,finVentanal,0,altoVano],
          [inicioVano,finVano,0,altoVano]].map(([desde,hasta,base,tope])=>{
          const limites=[desde,hasta].map(v=>(muro.z-v)*Math.sin(rotacion)).sort((a,b)=>a-b);
          return [...limites,base,tope];
        });
        revestirPaneles(grupo,{torre,...muro,alto:altoMuro,rotacion,huecos});
      }
      const ventana=new THREE.Group(),altoVentana=dintel-antepecho,perfil=.065;
      ventana.name='Ventana esmerilada del aula junto a la reja';
      ventana.position.set(bordeEstePosteriorB-.15+.06,CONFIG.baseY+antepecho,(inicioVentana+finVentana)/2);
      ventana.rotation.y=Math.PI/2;grupo.add(ventana);
      const esmerilado=new THREE.MeshStandardMaterial({color:'#bbcecb',transparent:true,opacity:.85,roughness:.82});
      bloque(ventana,{y:altoVentana/2,ancho:anchoVentana-2*perfil,alto:altoVentana-2*perfil,
        fondo:.055,material:esmerilado,sombra:false});
      for(const lado of [-1,1])bloque(ventana,{x:lado*(anchoVentana-perfil)/2,y:altoVentana/2,
        ancho:perfil,alto:altoVentana,fondo:.12,color:'#363c40'});
      for(const y of [perfil/2,altoVentana-perfil/2])bloque(ventana,{y,ancho:anchoVentana-2*perfil,
        alto:perfil,fondo:.12,color:'#363c40'});
      const acceso=new THREE.Group();
      acceso.name='Entrada acristalada de la biblioteca';
      acceso.position.set(muro.x,CONFIG.baseY,puntoVano(anchoVano/2));
      acceso.rotation.y=Math.PI/2;acceso.userData.conservarForma=true;grupo.add(acceso);
      const vidrio=new THREE.MeshStandardMaterial({color:'#d1e1e2',transparent:true,opacity:.24,depthWrite:false,roughness:.12});
      const banda=new THREE.MeshStandardMaterial({color:'#c8ccca',transparent:true,opacity:.8,roughness:.65});
      const anchoHoja=anchoVano*.4;
      function panel(padre,centro,ancho){
        bloque(padre,{x:centro,y:altoVano/2,ancho:ancho-.04,alto:altoVano-.06,fondo:.045,material:vidrio,sombra:false});
        bloque(padre,{x:centro,y:1.32,ancho:ancho-.04,alto:.42,fondo:.05,material:banda,sombra:false});
        for(const lado of [-1,1])bloque(padre,{x:centro+lado*(ancho-.045)/2,y:altoVano/2,
          ancho:.045,alto:altoVano,fondo:.08,color:'#313438'});
        for(const y of [.028,altoVano-.028])bloque(padre,{x:centro,y,ancho,alto:.056,fondo:.08,color:'#313438'});
      }
      for(const lado of [-1,1]){
        const hoja=new THREE.Group();hoja.name='Hoja de vidrio de la biblioteca';
        hoja.position.x=-anchoVano/2+anchoHoja+lado*anchoHoja;
        Object.assign(hoja.userData,{puerta:true,puertaInteractiva:true,abierta:false,
          anguloAbierto:-lado*Math.PI/2,colisionDinamica:true,grupoPuertas:acceso.uuid});
        acceso.add(hoja);panel(hoja,-lado*anchoHoja/2,anchoHoja);
        bloque(hoja,{x:-lado*(anchoHoja-.12),y:1.05,z:.075,ancho:.045,alto:.26,fondo:.08,color:'#9b9fa0'});
      }
      const fijo=anchoVano-2*anchoHoja;
      panel(acceso,(anchoVano-fijo)/2,fijo);
      const ventanal=new THREE.Group();
      ventanal.name='Ventanal fijo de la biblioteca frente al jardín';
      ventanal.position.set(muro.x,CONFIG.baseY,inicioVentanal);
      ventanal.rotation.y=Math.PI/2;ventanal.userData.conservarForma=true;grupo.add(ventanal);
      const cantidadPaneles=3;
      const anchoPanel=(ajustarZ(finVentanal,muro.x)-ajustarZ(inicioVentanal,muro.x))/cantidadPaneles;
      for(let i=0;i<cantidadPaneles;i++)panel(ventanal,-(i+.5)*anchoPanel,anchoPanel);
    }
    if(torre.id==='A'){
      const ejeColumnaFrontal=13*w/32-1.15;
      const soporteFrontal=bloque(grupo,{x:ejeColumnaFrontal,z:d/2-5.1,y:superficie+CONFIG.altoPiso/2,
        ancho:anchoColumna,alto:CONFIG.altoPiso,fondo:fondoColumna,color:colorColumnasPasillo});
      soporteFrontal.name='Columna adicional junto al jardín frontal - Torre A';
      soporteFrontal.userData.conservarForma=true;
      const soportePasillo=soporteFrontal.clone();
      soportePasillo.name='Columna del pasillo frente al entrante del jardín - Torre A';
      soportePasillo.position.x=-5.3;
      soportePasillo.position.z=d/2-6;
      grupo.add(soportePasillo);
    }
  }else{
    // La cafetería queda abierta: se retiran sus cuatro columnas frontales.
    for(const x of [-w/2+.75,w/2-.75]){
      for(const z of (torre.id==='C'?[]:[d/2-2.2,d/2-10])) columna(grupo,x,z,CONFIG.altoPiso,CONFIG.baseY);
    }
    for(const x of [-w/2+.75,w/2-.75]){
      if(torre.id!=='C') columna(grupo,x,-d/2+1.2,CONFIG.altoPiso,CONFIG.baseY);
    }
  }

  // Muros parciales, NO una caja cerrada. Aperturas permiten circular entre zonas.
  for(const ambiente of AMBIENTES[torre.id]){
    const x=ambiente.x*factorX;
    // Ajusta solo el extremo frontal (+Z), conservando el extremo posterior.
    // Se aplica después de distribuir las salas para no mover otros ambientes.
    const recorte=ambiente.recorteFrontal||0;
    const ampliacion=ambiente.ampliacionFrontal||0;
    const z=posicionZ(ambiente.z)+(ampliacion-recorte)/2-avanceDerecha;
    const ancho=ambiente.ancho*factorX;
    const fondo=ambiente.fondo*factorZ+ampliacion-recorte;
    if(ambiente.id==='b-elevadores'){
      // Amplía solo hacia el jardín (+Z); el borde opuesto y los extremos X quedan fijos.
      const ensancheJardin=1.5;
      const centroZ=z+avanceElevadores+ENSANCHE_POR_FILA;
      const zona=crearZonaElevadores(grupo,{x,z:centroZ+ensancheJardin/2,
        ancho,fondo:fondo+ensancheJardin});
      const bordeVidrio=zona.grupo.position.z-zona.fondo/2-ENSANCHE_POR_FILA;
      const largoAcceso=bordeVidrio-finMuroJardinB;
      const centroPuerta=largoAcceso/2-.82,anchoPuerta=1.48,altoPuerta=2.65;
      const acceso=paredConPuerta(grupo,{x:ejeFachadaPasilloB,z:(bordeVidrio+finMuroJardinB)/2,
        largo:largoAcceso,baseY:CONFIG.baseY,alto:4.4,rotacion:Math.PI/2,
        puertaCentro:centroPuerta,anchoPuerta,altoPuerta,
        colorMuro:'#59616a',colorMarco:'#94999b',colorPuerta:'#33373e',
        manijaPalanca:true,interactiva:true});
      acceso.name='Acceso a la escalera junto al vidrio de los elevadores';
      revestirPaneles(grupo,{torre,x:acceso.position.x,z:acceso.position.z,
        largo:largoAcceso,alto:4.4,rotacion:acceso.rotation.y,
        huecos:[[centroPuerta-anchoPuerta/2-.04,centroPuerta+anchoPuerta/2+.04,0,altoPuerta+.04]]});
      acceso.children.find(o=>o.userData.puertaInteractiva).name='Puerta ploma de la escalera';
      const limiteEscalera=crearEscaleraTrasPuerta(grupo,acceso,largoAcceso,ancho);
      const finElevadores=zona.grupo.position.z+zona.fondo/2+ENSANCHE_POR_FILA+.11;
      const oesteNucleo=zona.grupo.position.x-ancho/2,esteNucleo=oesteNucleo+ancho;
      const torreA=CONFIG.torres.A,topico=AMBIENTES.A.find(a=>a.id==='a-topico');
      const llegadaPuente=torreA.x+(topico.x-topico.ancho/2)*torreA.ancho/16-.15-anchoPasilloOesteA-torre.x;
      const ejePuente=zona.grupo.position.z,semianchoPuente=1.9;
      const ejesPasarelas=[ejePuente,inicioPuenteAdmision+semianchoPuente];
      const lateral={x:x-ancho/2,z:(finGris+limiteEscalera)/2,largo:limiteEscalera-finGris};
      const inicioPiso=lateral.x-.15,finPiso=w/2;
      const frenteLosa=CONFIG.fondoCampus/2-torre.z;
      const vestibulo=zona.niveles.get(2);
      const franja=vestibulo.grupo.getObjectByName('Franja de losetas frente a las puertas');
      const mitadCentro=vestibulo.suelo.geometry.parameters.depth/2;
      const mitadVestibulo=mitadCentro+franja.geometry.parameters.depth;
      function pañosDelPaso(izq,der,semiancho,eje=ejePuente){
        return [
          [izq,der,eje-semiancho,eje-mitadCentro,franja.material[2]],
          [izq,der,eje-mitadCentro,eje+mitadCentro,vestibulo.suelo.material[2]],
          [izq,der,eje+mitadCentro,eje+semiancho,franja.material[2]]
        ];
      }
      // Muros del sector frontal del segundo piso, entre los ascensores y la columna del jardín.
      const espesorTabique=.16;
      const xLateral=esteNucleo-espesorTabique/2;
      const zColumna=34.6-torre.z;
      const tramoFrontal=frenteLosa-finElevadores;
      const zDivisionFrontal=finElevadores+tramoFrontal*.67;
      const anchoSoporteVidriera=1.2;
      const soporteVidriera=bloque(grupo,{x:inicioPiso+anchoSoporteVidriera/2,z:zDivisionFrontal,
        y:superficie+CONFIG.altoPiso/2,ancho:anchoSoporteVidriera,alto:CONFIG.altoPiso,
        fondo:anchoSoporteVidriera/CONFIG.escalaLongitudinalCampus,material:grisFachada});
      soporteVidriera.name='Segunda columna del pasillo - Torre B';
      soporteVidriera.userData.conservarForma=true;
      const segundoB=new THREE.Group();
      segundoB.name='Piso 2 - Torre B';
      grupo.add(segundoB);
      const tabique={y:cotaPiso(2)+CONFIG.altoPiso/2,alto:CONFIG.altoPiso,color:'#f4f4f2'};
      // Cada planta incorpora su tramo, desde la losa hasta la coronación de sus muros.
      bloque(segundoB,{x:(esteNucleo+finPiso)/2,y:tabique.y,z:(zColumna+frenteLosa)/2,
        ancho:finPiso-esteNucleo,alto:tabique.alto,fondo:frenteLosa-zColumna,material:grisFachada})
        .name='Columna de esquina del jardín ampliado junto a Torre B';
      const interiorFrontalB=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.86});
      const carasFrontalB=Array(6).fill(grisFachada);
      carasFrontalB[5]=interiorFrontalB;
      bloque(segundoB,{x:(inicioPiso+esteNucleo)/2,y:tabique.y,z:frenteLosa-espesorTabique/2,
        ancho:esteNucleo-inicioPiso,alto:tabique.alto,fondo:espesorTabique,material:carasFrontalB})
        .name='Muro frontal desde la columna hasta la esquina · B2';
      const caraInteriorLateral=xLateral-espesorTabique/2;
      // Los extremos comparten el eje izquierdo; sólo el tramo entre retornos llega al pasadizo.
      const ejeInterior=xLateral-1.45;
      const mitadTabique=espesorTabique/2;
      const zInicioRetorno=finElevadores+tramoFrontal*.285,zFinRetorno=finElevadores+tramoFrontal*.495;
      const centroNucleo=torre.z+zona.grupo.position.z;
      const finNucleoCompactado=finElevadores+ajustarZ(centroNucleo,torre.x+x)-centroNucleo;
      // El vestíbulo se traslada en bloque al compactar el campus. Su encuentro con la escalera se mide en esa misma planta.
      const inicioCierre=ajustarZ(torre.z+limiteEscalera,torre.x+inicioPiso)-ajustarZ(centroNucleo,torre.x+x);
      const bordePasillo=mitadVestibulo-.125;
      const altoCierre=entrepisoA-espesorLosaPlanta,espesorCierre=.06;
      for(const [inicio,fin] of [[inicioCierre,-bordePasillo],[bordePasillo,zona.fondo/2+ENSANCHE_POR_FILA+.11]]){
        const cierre=bloque(vestibulo.grupo,{x:inicioPiso-x+espesorCierre/2,y:altoCierre/2,z:(inicio+fin)/2,
          ancho:espesorCierre,alto:altoCierre,fondo:fin-inicio,material:grisFachada});
        cierre.name='Cierre exterior junto al pasillo de elevadores · B2';
        for(const numero of [3,4,5,6,7,8,9,10,11]){
          const copia=cierre.clone();
          copia.name=`Cierre exterior junto al pasillo de elevadores · B${numero}`;
          zona.niveles.get(numero).grupo.add(copia);
        }
      }
      const ejeVidrieraB=inicioPiso+.045;
      const anchoPaño=soporteVidriera.geometry.parameters.depth;
      const carasPaño=Array(6).fill(grisFachada);
      carasPaño[0]=interiorFrontalB;
      bloque(segundoB,{x:inicioPiso+mitadTabique,y:tabique.y,z:zDivisionFrontal,
        ancho:espesorTabique,alto:tabique.alto,fondo:anchoPaño,material:carasPaño})
        .name='Paño central entre vidrieras · B2';
      for(const [inicio,fin] of [[finNucleoCompactado,zDivisionFrontal-anchoPaño/2],
        [zDivisionFrontal+anchoPaño/2,frenteLosa-espesorTabique]]){
        crearVidrieraFachada(segundoB,torre,ejeVidrieraB,inicio,fin,cotaPiso(2),tabique.alto);
      }
      const finDivision=ejeInterior+mitadTabique;
      bloque(segundoB,{...tabique,x:(inicioPiso+espesorTabique+finDivision)/2,z:zDivisionFrontal,
        ancho:finDivision-inicioPiso-espesorTabique,fondo:espesorTabique}).name='División transversal frontal · B2';
      for(const [eje,desde,hasta] of [
        [ejeInterior,finNucleoCompactado,zInicioRetorno-mitadTabique],
        [xLateral,zInicioRetorno+mitadTabique,zFinRetorno-mitadTabique]
      ]){
        bloque(segundoB,{...tabique,x:eje,z:(desde+hasta)/2,ancho:espesorTabique,fondo:hasta-desde})
          .name='Muro lateral hasta la columna frontal · B2';
      }
      for(const [eje,desde,hasta,zPuerta] of [
        [ejeInterior,zFinRetorno+mitadTabique,zDivisionFrontal-mitadTabique,zDivisionFrontal-2.25],
        [xLateral,zDivisionFrontal,zColumna,zDivisionFrontal+1.55]
      ]){
        const centro=(desde+hasta)/2,anchoPuerta=1.3;
        const accesoAzulB=paredConPuerta(segundoB,{x:eje,z:centro,largo:hasta-desde,rotacion:Math.PI/2,
          baseY:cotaPiso(2),alto:tabique.alto,espesor:espesorTabique,puertaCentro:centro-zPuerta,
          anchoPuerta,altoPuerta:2.35,colorMuro:tabique.color,colorMarco:'#24477d',colorPuerta:'#104da5',
          manijaPalanca:true,visorVertical:true,interactiva:true});
        accesoAzulB.name='Acceso azul desde el pasadizo · B2';
        const hoja=accesoAzulB.children.find(o=>o.userData.puertaInteractiva);
        const zMundo=torre.z+zPuerta,xMundo=torre.x+eje;
        hoja.scale.x=(ajustarZ(zMundo+anchoPuerta/2,xMundo)-ajustarZ(zMundo-anchoPuerta/2,xMundo))/anchoPuerta;
      }
      for(const zRetorno of [zInicioRetorno,zFinRetorno]){
        bloque(segundoB,{...tabique,x:(ejeInterior+xLateral)/2,z:zRetorno,
          ancho:xLateral-ejeInterior+espesorTabique,fondo:espesorTabique}).name='Retorno del muro lateral · B2';
      }
      bloque(segundoB,{...tabique,x:esteNucleo-.82,z:zDivisionFrontal-.35,ancho:1.64,fondo:2.05})
        .name='Pilar en el cruce de paredes · B2';
      // Sector posterior, desde el cruce del puente hasta el borde de la escalera.
      const zPuenteAdmision=inicioPuenteAdmision+2*semianchoPuente;
      const medioEspesor=espesorTabique/2;
      const zArranque=zPuenteAdmision+medioEspesor,zTermino=limiteEscalera-medioEspesor;
      const xQuiebre=THREE.MathUtils.lerp(inicioPiso,esteNucleo,.72);
      const xTramoFinal=THREE.MathUtils.lerp(inicioPiso,esteNucleo,.87);
      const zQuiebre=THREE.MathUtils.lerp(zArranque,zTermino,.41);
      const xRecuadro=THREE.MathUtils.lerp(inicioPiso,esteNucleo,.895);
      const zRecuadro=THREE.MathUtils.lerp(zArranque,zTermino,.10);
      function muroPosteriorB(izq,der,desde,hasta,nombre,material){
        bloque(segundoB,{...tabique,x:(izq+der)/2,z:(desde+hasta)/2,
          ancho:der-izq,fondo:hasta-desde,material}).name=nombre+' · B2';
      }
      for(const z of [zArranque,zTermino]){
        muroPosteriorB(inicioPiso,esteNucleo,z-medioEspesor,z+medioEspesor,'Muro transversal posterior',[interiorFrontalB,grisFachada,interiorFrontalB,interiorFrontalB,interiorFrontalB,interiorFrontalB]);
      }
      const desde=zArranque+medioEspesor,hasta=zTermino-medioEspesor;
      const largoMuroEsquina=2.8;
      bloque(segundoB,{x:inicioPiso+medioEspesor,y:tabique.y,z:desde+largoMuroEsquina/2,
        ancho:espesorTabique,alto:tabique.alto,fondo:largoMuroEsquina,material:carasPaño})
        .name='Muro corto del borde oeste junto al pasadizo · B2';
      crearVidrieraFachada(segundoB,torre,ejeVidrieraB,desde+largoMuroEsquina,hasta,cotaPiso(2),tabique.alto);
      const finPrimerTramo=zQuiebre-medioEspesor;
      const centroPrimerTramo=(desde+finPrimerTramo)/2;
      const realceAccesoAzul=.22;
      const accesoElevado=new THREE.Group();
      accesoElevado.name='Acceso elevado del aula · B2';
      const alturaEscalon=realceAccesoAzul/2,huellaEscalon=.32;
      bloque(accesoElevado,{x:esteNucleo+huellaEscalon/2,z:(zRecuadro+zQuiebre)/2,
        y:cotaPiso(2)+alturaEscalon/2,ancho:huellaEscalon,alto:alturaEscalon,
        fondo:zQuiebre-zRecuadro,material:acabadoFranjasElevadores}).name='Escalón junto a la rampa · B2';
      const inicioRampa=xTramoFinal+medioEspesor;
      const anchoRampa=esteNucleo-inicioRampa;
      const fondoRampa=anchoRampa*3.4/CONFIG.escalaLongitudinalCampus;
      const perfilRampa=new THREE.Shape();
      perfilRampa.moveTo(0,0);
      perfilRampa.lineTo(-fondoRampa,0);
      perfilRampa.lineTo(0,realceAccesoAzul);
      perfilRampa.closePath();
      const geometriaRampa=new THREE.ExtrudeGeometry(perfilRampa,{depth:anchoRampa,bevelEnabled:false});
      geometriaRampa.rotateY(Math.PI/2);
      const rampa=new THREE.Mesh(geometriaRampa,new THREE.MeshStandardMaterial({color:'#8a8c90',roughness:.9}));
      rampa.name='Rampa ploma del acceso azul · B2';
      rampa.position.set(inicioRampa,cotaPiso(2),zQuiebre);
      rampa.receiveShadow=true;
      rampa.castShadow=true;
      accesoElevado.add(rampa);
      const baranda=new THREE.Group();
      baranda.name='Baranda lateral de la rampa · B2';
      baranda.position.set(esteNucleo-.05,cotaPiso(2),zQuiebre);
      baranda.userData.extremosRampa={
        sur:{x:0,y:realceAccesoAzul,z:0},
        norte:{x:0,y:0,z:fondoRampa}
      };
      accesoElevado.add(baranda);
      const aceroBaranda=new THREE.MeshStandardMaterial({color:'#adb5ba',metalness:.62,roughness:.36});
      const alturaPasamanos=.95;
      const tramosBaranda=Math.ceil(fondoRampa*CONFIG.escalaLongitudinalCampus/1.3);
      for(let i=0;i<=tramosBaranda;i++){
        const z=THREE.MathUtils.lerp(.04,fondoRampa-.04,i/tramosBaranda);
        const nivelPoste=realceAccesoAzul*(1-z/fondoRampa);
        bloque(baranda,{x:0,z,y:nivelPoste+alturaPasamanos/2,ancho:.045,
          alto:alturaPasamanos,fondo:.045,material:aceroBaranda});
      }
      for(const altura of [.48,alturaPasamanos]){
        const tubo=bloque(baranda,{x:0,z:fondoRampa/2,y:realceAccesoAzul/2+altura,
          ancho:.055,alto:.05,fondo:Math.hypot(fondoRampa,realceAccesoAzul),material:aceroBaranda});
        tubo.rotation.x=Math.atan2(realceAccesoAzul,fondoRampa);
      }
      // Distribución del extremo posterior, al otro lado del puente de Admisión.
      const zBordePaso=inicioPuenteAdmision-medioEspesor;
      const xCabecera=finPiso-medioEspesor;
      const anchoSector=esteNucleo-medioEspesor-inicioPiso;
      const fondoSector=zBordePaso-zExteriorB;
      const zTabiqueCorto=zExteriorB+.76*fondoSector;
      const zLineaInterior=zExteriorB+.33*fondoSector-1.1;
      const xFilaInicio=inicioPiso+.17*anchoSector;
      const xFilaFin=inicioPiso+.36*anchoSector;
      const xDivision=(xFilaFin+xCabecera)/2;
      const semiEntrada=.085*anchoSector;
      const xInferior=xDivision-medioEspesor-profundidadCabinaB,xSuperior=xDivision+semiEntrada;
      // El acabado ocupa la cara superior de la misma losa y sigue cada quiebre del pasadizo.
      function tramoPasadizo(desde,hasta,bordeAula){
        return [[inicioPiso,bordeAula,desde,hasta],
          [bordeAula,finPiso,desde,hasta,acabadoFranjasElevadores]];
      }
      const xMuroUrinarios=inicioPiso+.26*anchoSector;
      const zEntradaCuartos=zExteriorB+.76*fondoSector;
      function crearSuelo(planta,pañosAulas,inicioRetorno=zInicioRetorno,finRetorno=zFinRetorno,pañosFrente){
        const losa=crearLosaSegundo(planta,torre,[
          [inicioPiso,xMuroUrinarios,bordeAmpliadoB,zLineaInterior],
          [xMuroUrinarios,xFilaFin,bordeAmpliadoB,zLineaInterior,acabadoFranjasElevadores],
          [inicioPiso,xFilaInicio,zLineaInterior,zBordePaso],
          [inicioPiso,xFilaInicio,zBordePaso,inicioPuenteAdmision,acabadoFranjasElevadores],
          [xFilaInicio,xFilaFin,zLineaInterior,zEntradaCuartos],
          [xFilaInicio,xFilaFin,zEntradaCuartos,inicioPuenteAdmision,acabadoFranjasElevadores],
          [xFilaFin,bordeEstePosteriorB,bordeAmpliadoB,inicioPuenteAdmision,acabadoFranjasElevadores],
          ...pañosDelPaso(inicioPiso,finPiso,semianchoPuente,inicioPuenteAdmision+semianchoPuente),
          [inicioPiso,finPiso,zPuenteAdmision,zArranque,acabadoFranjasElevadores],
          ...pañosAulas,
          [inicioPiso,oesteNucleo,limiteEscalera,ejePuente-mitadVestibulo,grisFachada],
          ...pañosDelPaso(inicioPiso,oesteNucleo,mitadVestibulo),
          [inicioPiso,oesteNucleo,ejePuente+mitadVestibulo,finElevadores,grisFachada],
          [esteNucleo,finPiso,limiteEscalera,ejePuente-mitadVestibulo,acabadoFranjasElevadores],
          ...pañosDelPaso(esteNucleo,finPiso,mitadVestibulo),
          [esteNucleo,finPiso,ejePuente+mitadVestibulo,finElevadores,acabadoFranjasElevadores],
          // El núcleo se desplaza entero. Hasta su pared posterior solo hay piso a los lados.
          [inicioPiso,oesteNucleo,finElevadores,finNucleoCompactado,grisFachada],
          [esteNucleo,finPiso,finElevadores,finNucleoCompactado,acabadoFranjasElevadores],
          ...(pañosFrente??[
          ...tramoPasadizo(finNucleoCompactado,inicioRetorno,ejeInterior),
          ...tramoPasadizo(inicioRetorno,finRetorno,xLateral),
          ...tramoPasadizo(finRetorno,zDivisionFrontal,ejeInterior),
          ...tramoPasadizo(zDivisionFrontal,frenteLosa,xLateral)])
        ].map(([izq,der,desde,hasta,superior,realce,cantoEste])=>[izq,der,desde,hasta,superior,izq===inicioPiso?grisFachada:null,desde===bordeAmpliadoB?grisFachada:null,cantoEste??((der===bordeEstePosteriorB || der===finPiso)?grisFachada:null),hasta===frenteLosa?grisFachada:null,realce]),vestibulo.suelo);
        // Datos de selección sobre las losas existentes; sin agregar superficies
        // coplanares ni asignar códigos de aula que no aparecen en la referencia.
        for(const pieza of losa.children){
          const superior=Array.isArray(pieza.material)?pieza.material[2]:pieza.material;
          if(superior===acabadoFranjasElevadores||superior===grisFachada||superior===vestibulo.suelo.material[2]||superior===franja.material[2])continue;
          const z=pieza.position.z;
          const posterior=z>=zArranque&&z<=limiteEscalera,frontal=z>=finNucleoCompactado;
          if(!posterior&&!frontal)continue;
          const nombre=posterior?'Salón posterior':'Salón frontal';
          pieza.userData.info={nombre,torre:'B',tipo:'Aula',descripcion:'Espacio de aulas de Torre B. Nombre de ubicación en el modelo; el código oficial y el aforo no están documentados.'};
        }
      }
      function muroEnX(izq,der,zMuro){
        muroPosteriorB(izq,der,zMuro-medioEspesor,zMuro+medioEspesor,'Tabique posterior transversal');
      }
      function muroEnZ(xMuro,inicio,fin){
        muroPosteriorB(xMuro-medioEspesor,xMuro+medioEspesor,inicio,fin,'Tabique posterior longitudinal');
      }
      bloque(segundoB,{x:inicioPiso+medioEspesor,y:tabique.y,z:(bordeAmpliadoB+zBordePaso+medioEspesor)/2,
        ancho:espesorTabique,alto:tabique.alto,fondo:zBordePaso+medioEspesor-bordeAmpliadoB,
        material:[grisFachada,grisFachada,grisFachada,grisFachada,interiorFrontalB,grisFachada]})
        .name='Cerramiento exterior oeste del sector posterior · B2';
      const inicioFrente=inicioPiso+espesorTabique,finFrente=xFilaInicio+medioEspesor;
      const largoFrente=finFrente-inicioFrente;
      const accesoLateral=paredConPuerta(segundoB,{x:(inicioFrente+finFrente)/2,z:zBordePaso,
        largo:largoFrente,baseY:cotaPiso(2),alto:tabique.alto,espesor:espesorTabique,
        puertaCentro:.11*largoFrente,anchoPuerta:.44*largoFrente,altoPuerta:2.35,
        colorMuro:tabique.color,colorMarco:'#101d39',colorPuerta:'#102451',
        colorTirador:'#a7afb8',interactiva:true});
      accesoLateral.children.find(o=>o.userData.puertaInteractiva).name='Puerta azul del cuarto lateral · B2';
      muroEnX(xFilaFin-medioEspesor,xInferior+medioEspesor,zBordePaso);
      muroEnX(xSuperior-medioEspesor,xCabecera-medioEspesor,zBordePaso);
      bloque(segundoB,{x:(xCabecera-medioEspesor+bordeEstePosteriorB)/2,y:tabique.y,
        z:(bordeAmpliadoB+espesorTabique+zBordePaso+medioEspesor)/2,ancho:bordeEstePosteriorB-xCabecera+medioEspesor,
        alto:tabique.alto,fondo:zBordePaso+medioEspesor-bordeAmpliadoB-espesorTabique,
        material:[grisFachada,interiorFrontalB,grisFachada,grisFachada,grisFachada,grisFachada]});
      muroEnX(xInferior-medioEspesor,xSuperior+medioEspesor,zTabiqueCorto);
      for(const extremo of [xFilaInicio,xFilaFin])muroEnZ(extremo,zLineaInterior+medioEspesor,zBordePaso-medioEspesor);
      muroEnZ(xDivision,bordeAmpliadoB+espesorTabique,zTabiqueCorto-medioEspesor);
      muroEnX(inicioPiso+espesorTabique,inicioPiso+.46*anchoSector,zLineaInterior);
      muroEnZ(xMuroUrinarios,bordeAmpliadoB+espesorTabique,zLineaInterior-medioEspesor);
      const inicioUrinarios=xMuroUrinarios+medioEspesor;
      const finUrinarios=inicioPiso+.46*anchoSector;
      crearUrinariosB(segundoB,inicioUrinarios,finUrinarios,cotaPiso(2),zLineaInterior-medioEspesor);
      const finFilaCuatro=inicioUrinarios+(finUrinarios-inicioUrinarios)*4/3;
      const zMuroOpuesto=bordeAmpliadoB+medioEspesor;
      const izqPosterior=inicioPiso+espesorTabique;
      bloque(segundoB,{x:(izqPosterior+bordeEstePosteriorB)/2,y:tabique.y,z:zMuroOpuesto,
        ancho:bordeEstePosteriorB-izqPosterior,alto:tabique.alto,fondo:espesorTabique,
        material:[grisFachada,grisFachada,grisFachada,grisFachada,interiorFrontalB,grisFachada]})
        .name='Fachada posterior continua · B2';
      crearUrinariosB(segundoB,inicioUrinarios,finFilaCuatro,cotaPiso(2),zMuroOpuesto+medioEspesor,4,0);
      crearCabinasHombresB(segundoB,xDivision-medioEspesor,cotaPiso(2),bordeAmpliadoB+.08,zTabiqueCorto-medioEspesor);
      const cabinasMujeres=segundoB.getObjectByName('Cabinas del baño de hombres · B2').clone();
      cabinasMujeres.name='Cabinas del baño de mujeres · B2';
      cabinasMujeres.rotation.y=Math.PI/2;
      cabinasMujeres.position.set(xDivision+medioEspesor,cotaPiso(2),zTabiqueCorto-medioEspesor);
      segundoB.add(cabinasMujeres);
      const inicioBaños=zTabiqueCorto+medioEspesor,finBaños=zBordePaso-medioEspesor;
      const margenLavadero=.06;
      const inicioLavadero=zLineaInterior+medioEspesor+margenLavadero;
      const finLavadero=zBordePaso-medioEspesor-margenLavadero;
      const centroBaños=(inicioBaños+finBaños)/2;
      for(const [xBaño,lado] of [[xInferior,1],[xSuperior,-1]]){
        puertaDeBano(segundoB,{x:xBaño,z:centroBaños,rotacion:lado*Math.PI/2,
          baseY:cotaPiso(2),alto:tabique.alto,largo:finBaños-inicioBaños,espesor:espesorTabique,
          colorMuro:tabique.color},lado===1,'B2');
      }
      const inicioCuarto=xFilaInicio+medioEspesor,finCuarto=xFilaFin-medioEspesor;
      muroEnX(inicioCuarto,finCuarto,zExteriorB+.46*fondoSector);
      const anchoAcceso=finCuarto-inicioCuarto;
      const paredCuarto=paredConPuerta(segundoB,{x:(inicioCuarto+finCuarto)/2,z:zEntradaCuartos,
        largo:anchoAcceso,baseY:cotaPiso(2),alto:tabique.alto,espesor:espesorTabique,
        puertaCentro:anchoAcceso*.18,anchoPuerta:anchoAcceso*.55,altoPuerta:2.35,
        colorMuro:tabique.color,colorMarco:'#c6cacd',colorPuerta:'#ffffff',manijaPalanca:true,interactiva:true});
      paredCuarto.name='Acceso al cuarto del sector posterior · B2';
      paredCuarto.children.find(o=>o.userData.puertaInteractiva).name='Puerta blanca del cuarto posterior · B2';
      const pasarelas=new THREE.Group();
      pasarelas.name='Pasadizo y puentes A-B · Piso 2';
      grupo.add(pasarelas);
      const puenteElevadores=new THREE.Group();
      puenteElevadores.name='Puente frente a los elevadores';
      pasarelas.add(puenteElevadores);
      crearLosaSegundo(puenteElevadores,torre,pañosDelPaso(w/2,llegadaPuente,semianchoPuente),
        vestibulo.suelo,'Tablero del puente de elevadores');
      crearLosaSegundo(pasarelas,torre,pañosDelPaso(w/2,llegadaPuente,semianchoPuente,inicioPuenteAdmision+semianchoPuente),
        vestibulo.suelo,'Tableros de los puentes A-B');
      const nivelPuente=cotaPiso(2),espesorPretil=.16,altoPretil=.94;
      const blancoPretil=new THREE.MeshStandardMaterial({color:'#f4f4f2',roughness:.86});
      const metalPasamanos=new THREE.MeshStandardMaterial({color:'#c5cbce',metalness:.55,roughness:.35});
      function pretil(x1,z1,x2,z2,intervalos,caraExterior,padre=pasarelas){
        const dx=x2-x1,dz=z2-z1,largo=dx+dz;
        const centro={x:(x1+x2)/2,z:(z1+z2)/2};
        const caras=Array(6).fill(blancoPretil);
        if(caraExterior!==undefined)caras[caraExterior]=grisFachada;
        bloque(padre,{...centro,y:nivelPuente+altoPretil/2,
          ancho:dx||espesorPretil,alto:altoPretil,fondo:dz||espesorPretil,material:caras})
          .name='Pretil blanco de la pasarela';
        if(intervalos===0)return;
        const baseMetal=nivelPuente+altoPretil,altoPoste=.22;
        for(let i=0;i<=intervalos;i++){
          const t=(.08+i*(largo-.16)/intervalos)/largo;
          bloque(padre,{x:x1+t*dx,z:z1+t*dz,y:baseMetal+altoPoste/2,
            ancho:.045,alto:altoPoste,fondo:.045,material:metalPasamanos})
            .name='Soporte del pasamanos de la pasarela';
        }
        bloque(padre,{...centro,y:baseMetal+altoPoste+.03,
          ancho:dx||.09,alto:.06,fondo:dz||.09,material:metalPasamanos})
          .name='Pasamanos de la pasarela';
      }
      for(const eje of ejesPasarelas){
        for(const lado of [-1,1]){
          const zBorde=eje+lado*(semianchoPuente-espesorPretil/2);
          pretil(w/2,zBorde,llegadaPuente,zBorde,6,lado>0?4:5,eje===ejePuente?puenteElevadores:pasarelas);
        }
      }
      const pretilesB=new THREE.Group();
      pretilesB.name='Muros de los pasadillos exteriores · Torre B · Piso 2';
      segundoB.add(pretilesB);
      const xPretilB=finPiso-espesorPretil/2;
      for(const [desdeB,hastaB] of [[zPuenteAdmision,ejePuente-semianchoPuente],[ejePuente+semianchoPuente,zColumna]]){
        pretil(xPretilB,desdeB,xPretilB,hastaB,Math.ceil((hastaB-desdeB)/2),0,pretilesB);
      }
      const xBorde=llegadaPuente+espesorPretil/2;
      const inicioMuroJardin=inicioPuenteAdmision+2*semianchoPuente-espesorPretil;
      const finMuroJardin=ejePuente-semianchoPuente+espesorPretil;
      pretil(xBorde,inicioMuroJardin,xBorde,finMuroJardin,
        Math.ceil((finMuroJardin-inicioMuroJardin)/2),1);
      const zEsquina=torreA.z+torreA.fondo/2-torre.z-espesorPretil/2;
      pretil(xBorde,ejePuente+semianchoPuente-espesorPretil,xBorde,zEsquina-espesorPretil/2,14,1);
      pretil(llegadaPuente,zEsquina,llegadaPuente+anchoPasilloOesteA,zEsquina,1,4);
      for(const numero of [3,4,5,6,7,8,9,10,11]){
        const copia=pasarelas.clone();
        if(numero===11){
          copia.getObjectByName(puenteElevadores.name).removeFromParent();
          for(const pieza of [...copia.children]){
            if(pieza.material===metalPasamanos)pieza.removeFromParent();
          }
          pretil(xBorde,finMuroJardin,xBorde,ejePuente+semianchoPuente-espesorPretil,0,1,copia);
        }
        copia.name=`Pasadizo y puentes A-B · Piso ${numero}`;
        copia.position.y=(numero-2)*entrepisoA;
        grupo.add(copia);
      }
      const terceroB=segundoB.clone();
      terceroB.name='Piso 3 - Torre B';
      terceroB.position.y=cotaPiso(3)-cotaPiso(2);
      grupo.add(terceroB);
      // El tabique escalonado y el recuadro del pasillo pertenecen al aula de B2.
      muroPosteriorB(caraInteriorLateral,esteNucleo,desde,zRecuadro+medioEspesor,'Lateral exterior del recuadro');
      muroPosteriorB(xQuiebre-medioEspesor,xTramoFinal+medioEspesor,zQuiebre-medioEspesor,zQuiebre+medioEspesor,'Retorno transversal de la división');
      muroPosteriorB(xTramoFinal-medioEspesor,xTramoFinal+medioEspesor,zQuiebre+medioEspesor,hasta,'División escalonada final');
      muroPosteriorB(xRecuadro-medioEspesor,xRecuadro+medioEspesor,desde,zRecuadro-medioEspesor,'Lateral del recuadro');
      muroPosteriorB(xRecuadro-medioEspesor,caraInteriorLateral,zRecuadro-medioEspesor,zRecuadro+medioEspesor,'Cierre del recuadro');
      paredConPuerta(segundoB,{x:xQuiebre,z:centroPrimerTramo,rotacion:Math.PI/2,
        largo:finPrimerTramo-desde,baseY:cotaPiso(2)+realceAccesoAzul,alto:tabique.alto-realceAccesoAzul,espesor:espesorTabique,
        puertaCentro:centroPrimerTramo-(zRecuadro+1.05),anchoPuerta:1.3,altoPuerta:2.35,
        colorMuro:tabique.color,colorMarco:'#24477d',colorPuerta:'#104da5',
        manijaPalanca:true,visorVertical:true,interactiva:true}).name='Acceso azul junto al recuadro · B2';
      segundoB.add(accesoElevado);
      crearSuelo(segundoB,[
          [inicioPiso,xQuiebre,zArranque,zRecuadro,null,realceAccesoAzul],
          [xQuiebre,xRecuadro,zArranque,zRecuadro,acabadoFranjasElevadores,realceAccesoAzul],
          [xRecuadro,esteNucleo,zArranque,zRecuadro],
          [esteNucleo,finPiso,zArranque,zRecuadro,acabadoFranjasElevadores],
          [inicioPiso,xQuiebre,zRecuadro,zQuiebre,null,realceAccesoAzul],
          [xQuiebre,esteNucleo,zRecuadro,zQuiebre,acabadoFranjasElevadores,realceAccesoAzul,acabadoFranjasElevadores],
          [esteNucleo,finPiso,zRecuadro,zQuiebre,acabadoFranjasElevadores],
          [inicioPiso,xTramoFinal,zQuiebre,limiteEscalera,null,realceAccesoAzul],
          [xTramoFinal,finPiso,zQuiebre,limiteEscalera,acabadoFranjasElevadores]
      ]);
      // El entrante de B3 sigue el pasillo y se une al tabique que divide el aula.
      const bordePasilloB3=esteNucleo-espesorTabique;
      // Medir entre las caras interiores una vez compactado el campus.
      const zFinalB3=zLocal=>ajustarZ(torre.z+zLocal,torre.x+xTramoFinal);
      const inicioAulas=zFinalB3(desde),finAulas=zFinalB3(hasta);
      const centroAulas=(inicioAulas+finAulas)/2;
      const medioEntrante=(zFinalB3(THREE.MathUtils.lerp(zQuiebre,hasta,.42))-
        zFinalB3(THREE.MathUtils.lerp(desde,zQuiebre,.60)))/2;
      const inicioEntranteB3=centroAulas-medioEntrante,finEntranteB3=centroAulas+medioEntrante;
      function zOriginalB3(destino){
        let a=desde,b=hasta;
        for(let i=0;i<40;i++){
          const medio=(a+b)/2;
          if(zFinalB3(medio)<destino)a=medio;else b=medio;
        }
        return (a+b)/2;
      }
      const pisoBlancoAulas=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.88});
      const primerQuiebre=zOriginalB3(inicioEntranteB3),segundoQuiebre=zOriginalB3(finEntranteB3);
      const ejeExteriorAulas=esteNucleo-medioEspesor;
      const pañosAulasB3=[];
      for(const [inicio,fin,borde] of [
        [zArranque,primerQuiebre,ejeExteriorAulas],
        [primerQuiebre,segundoQuiebre,xTramoFinal],
        [segundoQuiebre,limiteEscalera,ejeExteriorAulas]
      ]){
        pañosAulasB3.push([inicioPiso,borde,inicio,fin,pisoBlancoAulas],
          [borde,finPiso,inicio,fin,acabadoFranjasElevadores]);
      }
      const caraEntranteB3=xTramoFinal-medioEspesor;
      const cuartoB=terceroB.clone();
      cuartoB.name='Piso 4 - Torre B';
      cuartoB.position.y=cotaPiso(4)-cotaPiso(2);
      grupo.add(cuartoB);
      for(const [izq,der,inicioFinal,finFinal] of [
        [bordePasilloB3,esteNucleo,inicioAulas,inicioEntranteB3-medioEspesor],
        [caraEntranteB3,esteNucleo,inicioEntranteB3-medioEspesor,inicioEntranteB3+medioEspesor],
        [caraEntranteB3,esteNucleo,finEntranteB3-medioEspesor,finEntranteB3+medioEspesor],
        [bordePasilloB3,esteNucleo,finEntranteB3+medioEspesor,finAulas],
        [inicioPiso+mitadTabique,caraEntranteB3,centroAulas-medioEspesor,centroAulas+medioEspesor]
      ]){
        const inicio=zOriginalB3(inicioFinal),fin=zOriginalB3(finFinal);
        bloque(terceroB,{...tabique,x:(izq+der)/2,z:(inicio+fin)/2,
          ancho:der-izq,fondo:fin-inicio}).name='Tabique del aula junto al pasillo · B3';
      }
      for(const lado of [-1,1]){
        const inicio=zOriginalB3(lado<0?inicioEntranteB3+medioEspesor:centroAulas);
        const fin=zOriginalB3(lado<0?centroAulas:finEntranteB3-medioEspesor);
        const centroMuro=(inicio+fin)/2;
        const centroPuerta=centroAulas+lado*1.12;
        const jamba1=zOriginalB3(centroPuerta-.65),jamba2=zOriginalB3(centroPuerta+.65);
        const acceso=paredConPuerta(terceroB,{x:xTramoFinal,z:centroMuro,rotacion:Math.PI/2,
          largo:fin-inicio,baseY:cotaPiso(2),alto:tabique.alto,espesor:espesorTabique,
          puertaCentro:centroMuro-(jamba1+jamba2)/2,anchoPuerta:jamba2-jamba1,altoPuerta:2.35,
          colorMuro:tabique.color,colorMarco:'#24477d',colorPuerta:'#104da5',
          manijaPalanca:true,visorVertical:true,interactiva:true});
        acceso.name='Acceso azul al aula · B3';
        const hoja=acceso.children.find(o=>o.userData.puertaInteractiva);
        hoja.scale.x=1.3/(jamba2-jamba1);
      }
      // El cuarto piso lleva un único retorno junto a la escalera.
      // Los dos ejes son los mismos que delimitan el entrante del tercer piso.
      const giroAulaB4=zOriginalB3(finAulas-(finAulas-inicioAulas)*.20);
      for(const [izq,der,inicio,fin] of [
        [bordePasilloB3,esteNucleo,desde,giroAulaB4-medioEspesor],
        [caraEntranteB3,esteNucleo,giroAulaB4-medioEspesor,giroAulaB4+medioEspesor]
      ]){
        bloque(cuartoB,{...tabique,x:(izq+der)/2,z:(inicio+fin)/2,
          ancho:der-izq,fondo:fin-inicio}).name='Muro en L del aula · B4';
      }
      const inicioMuroPuerta=giroAulaB4+medioEspesor;
      const centroMuroPuerta=(inicioMuroPuerta+hasta)/2;
      const ejePuertaB4=THREE.MathUtils.lerp(zFinalB3(inicioMuroPuerta),finAulas,.62);
      const bordeIzqB4=zOriginalB3(ejePuertaB4-.65),bordeDerB4=zOriginalB3(ejePuertaB4+.65);
      const puertaAulaB4=paredConPuerta(cuartoB,{x:xTramoFinal,z:centroMuroPuerta,rotacion:Math.PI/2,
        largo:hasta-inicioMuroPuerta,baseY:cotaPiso(2),alto:tabique.alto,espesor:espesorTabique,
        puertaCentro:centroMuroPuerta-(bordeIzqB4+bordeDerB4)/2,anchoPuerta:bordeDerB4-bordeIzqB4,
        altoPuerta:2.35,colorMuro:tabique.color,colorMarco:'#24477d',colorPuerta:'#104da5',
        manijaPalanca:true,visorVertical:true,interactiva:true});
      puertaAulaB4.name='Puerta azul del aula en L · B4';
      puertaAulaB4.children.find(o=>o.userData.puertaInteractiva).scale.x=1.3/(bordeDerB4-bordeIzqB4);
      // Cierre del cuarto piso entre el pilar del pasillo y el núcleo de elevadores.
      const zCaraPilar=zDivisionFrontal-.35-2.05/2;
      const zGiroB4=(zInicioRetorno+zFinRetorno)/2;
      const zRecuadroB4=finNucleoCompactado+1.15;
      crearSuelo(terceroB,pañosAulasB3);
      const sueloAulaEnL=[
        [inicioPiso,ejeExteriorAulas,zArranque,giroAulaB4,pisoBlancoAulas],
        [ejeExteriorAulas,finPiso,zArranque,giroAulaB4,acabadoFranjasElevadores],
        [inicioPiso,xTramoFinal,giroAulaB4,limiteEscalera,pisoBlancoAulas],
        [xTramoFinal,finPiso,giroAulaB4,limiteEscalera,acabadoFranjasElevadores]
      ];
      // El tramo lateral existente aporta la parte recta hasta el nuevo giro.
      const lateralB4=cuartoB.children.find(pieza=>
        pieza.name==='Muro lateral hasta la columna frontal · B2'&&pieza.position.x===xLateral);
      lateralB4.removeFromParent();
      const cortesB4=[
        [xLateral-medioEspesor,xLateral+medioEspesor,zGiroB4+medioEspesor,zCaraPilar],
        [ejeInterior-medioEspesor,xLateral+medioEspesor,zGiroB4-medioEspesor,zGiroB4+medioEspesor],
        [ejeInterior-medioEspesor,ejeInterior+medioEspesor,finNucleoCompactado+espesorTabique,zRecuadroB4+medioEspesor],
        [ejeInterior+medioEspesor,xLateral+medioEspesor,zRecuadroB4-medioEspesor,zRecuadroB4+medioEspesor],
        [xLateral-medioEspesor,xLateral+medioEspesor,finNucleoCompactado+espesorTabique,zRecuadroB4-medioEspesor],
        [ejeInterior-medioEspesor,xLateral+medioEspesor,finNucleoCompactado,finNucleoCompactado+espesorTabique]
      ];
      const lateralInteriorB4=cuartoB.children.find(pieza=>
        pieza.name==='Muro lateral hasta la columna frontal · B2'&&pieza.position.x===ejeInterior);
      lateralInteriorB4.removeFromParent();
      for(const retorno of cuartoB.getObjectsByProperty('name','Retorno del muro lateral · B2')){
        retorno.removeFromParent();
      }
      const accesoEntrante=cuartoB.children.find(pieza=>
        pieza.name==='Acceso azul desde el pasadizo · B2'&&pieza.position.x===ejeInterior);
      accesoEntrante.removeFromParent();
      const inicioAcceso=zRecuadroB4+medioEspesor,finAcceso=zGiroB4-medioEspesor;
      paredConPuerta(cuartoB,{x:ejeInterior,z:(inicioAcceso+finAcceso)/2,rotacion:Math.PI/2,
        largo:finAcceso-inicioAcceso,baseY:cotaPiso(2),alto:tabique.alto,espesor:espesorTabique,
        anchoPuerta:1.3,altoPuerta:2.35,colorMuro:tabique.color,colorMarco:'#24477d',colorPuerta:'#104da5',
        manijaPalanca:true,visorVertical:true,interactiva:true}).name='Acceso azul del entrante · B4';
      for(const [izq,der,inicio,fin] of cortesB4){
        bloque(cuartoB,{...tabique,x:(izq+der)/2,z:(inicio+fin)/2,
          ancho:der-izq,fondo:fin-inicio}).name='Cierre del pasillo junto a los elevadores · B4';
      }
      const quintoB=cuartoB.clone();
      quintoB.name='Piso 5 - Torre B';
      quintoB.position.y=cotaPiso(5)-cotaPiso(2);
      grupo.add(quintoB);
      crearSuelo(cuartoB,sueloAulaEnL,zGiroB4,zCaraPilar);
      for(const nombre of ['División transversal frontal · B2','Pilar en el cruce de paredes · B2',
        'Cierre del pasillo junto a los elevadores · B4','Acceso azul del entrante · B4',
        'Acceso azul desde el pasadizo · B2']){
        for(const pieza of quintoB.getObjectsByProperty('name',nombre))pieza.removeFromParent();
      }
      // Igualar la profundidad útil después de compactar la franja frontal del campus.
      const zInteriorFrente=frenteLosa-espesorTabique;
      const centroFinal=(zFinalB3(finNucleoCompactado)+zFinalB3(zInteriorFrente))/2;
      let inferior=finNucleoCompactado,superior=zInteriorFrente;
      for(let i=0;i<40;i++){
        const medio=(inferior+superior)/2;
        if((zFinalB3(medio-medioEspesor)+zFinalB3(medio+medioEspesor))/2<centroFinal)inferior=medio;
        else superior=medio;
      }
      const divisionB5=(superior+inferior)/2;
      // Ambos retornos comparten la cara del pasillo y el eje interior del entrante.
      const ejeRetornoB5=ejeInterior;
      const inicioCentral=THREE.MathUtils.lerp(finNucleoCompactado,divisionB5,.70);
      const finCentral=THREE.MathUtils.lerp(divisionB5,zInteriorFrente,.21);
      const cierreCentral=THREE.MathUtils.lerp(divisionB5,finCentral,.48);
      const giroExtremo=THREE.MathUtils.lerp(finNucleoCompactado,divisionB5,.17);
      const frenteCompartido=[
        ...tramoPasadizo(giroExtremo,inicioCentral,xLateral),
        ...tramoPasadizo(inicioCentral,cierreCentral,ejeRetornoB5),
        ...tramoPasadizo(cierreCentral,frenteLosa,xLateral)
      ];
      const caraRetorno=ejeRetornoB5+medioEspesor;
      const murosRetorno=[
        [xLateral-medioEspesor,xLateral+medioEspesor,giroExtremo-medioEspesor,inicioCentral+medioEspesor]
      ];
      for(const z of [inicioCentral,cierreCentral,finCentral]){
        murosRetorno.push([caraRetorno,caraInteriorLateral,z-medioEspesor,z+medioEspesor]);
      }
      for(const [izq,der,inicio,fin] of murosRetorno){
        bloque(quintoB,{...tabique,x:(izq+der)/2,z:(inicio+fin)/2,
          ancho:der-izq,fondo:fin-inicio}).name='Retorno interior junto al pasillo · B5';
      }
      const izqB5=inicioPiso+espesorTabique;
      const finDivisionB5=ejeRetornoB5-medioEspesor;
      bloque(quintoB,{...tabique,x:(izqB5+finDivisionB5)/2,z:divisionB5,
        ancho:finDivisionB5-izqB5,fondo:espesorTabique}).name='División central frontal · B5';
      for(const [eje,inicio,fin,zPuerta] of [
        [ejeRetornoB5,inicioCentral-medioEspesor,finCentral+medioEspesor,(inicioCentral+divisionB5)/2],
        [xLateral,cierreCentral-medioEspesor,zColumna,zDivisionFrontal+1.55]]){
        const centro=(inicio+fin)/2;
        const acceso=paredConPuerta(quintoB,{x:eje,z:centro,rotacion:Math.PI/2,
          largo:fin-inicio,baseY:cotaPiso(2),alto:tabique.alto,espesor:espesorTabique,
          puertaCentro:centro-zPuerta,anchoPuerta:1.3,altoPuerta:2.35,colorMuro:tabique.color,
          colorMarco:'#24477d',colorPuerta:'#104da5',manijaPalanca:true,visorVertical:true,interactiva:true});
        acceso.name='Acceso al aula frontal · B5';
      }
      const sextoB=quintoB.clone();
      sextoB.name='Piso 6 - Torre B';
      sextoB.position.y=cotaPiso(6)-cotaPiso(2);
      grupo.add(sextoB);
      for(const [izq,der,inicio,fin] of [
        [ejeRetornoB5-medioEspesor,caraRetorno,finNucleoCompactado,giroExtremo+medioEspesor],
        [caraRetorno,caraInteriorLateral,giroExtremo-medioEspesor,giroExtremo+medioEspesor]
      ]){
        bloque(quintoB,{...tabique,x:(izq+der)/2,z:(inicio+fin)/2,
          ancho:der-izq,fondo:fin-inicio}).name='Pared del rincón junto a los elevadores · B5';
      }
      crearSuelo(quintoB,sueloAulaEnL,zGiroB4,zCaraPilar,[
        ...tramoPasadizo(finNucleoCompactado,giroExtremo,ejeRetornoB5),...frenteCompartido
      ]);
      const frenteB6=[
        ...tramoPasadizo(finNucleoCompactado,giroExtremo,xLateral),
        ...frenteCompartido
      ];
      const finCierrePasilloB6=giroExtremo-medioEspesor;
      bloque(sextoB,{...tabique,x:xLateral,z:(finNucleoCompactado+finCierrePasilloB6)/2,
        ancho:espesorTabique,fondo:finCierrePasilloB6-finNucleoCompactado})
        .name='Cierre del pasillo hasta los elevadores · B6';
      const septimoB=sextoB.clone();
      const octavoB=sextoB.clone();
      crearSuelo(sextoB,sueloAulaEnL,zGiroB4,zCaraPilar,frenteB6);
      const sueloSalonPosterior=[
        [inicioPiso,ejeExteriorAulas,zArranque,limiteEscalera,pisoBlancoAulas],
        [ejeExteriorAulas,finPiso,zArranque,limiteEscalera,acabadoFranjasElevadores]
      ];
      septimoB.getObjectByName(puertaAulaB4.name).removeFromParent();
      septimoB.getObjectsByProperty('name','Muro en L del aula · B4')
        .find(pieza=>pieza.position.z===giroAulaB4).removeFromParent();
      septimoB.getObjectByName('División central frontal · B5').removeFromParent();
      septimoB.name='Piso 7 - Torre B';
      septimoB.position.y=cotaPiso(7)-cotaPiso(2);
      grupo.add(septimoB);
      const divisionesSalon=new THREE.Group();
      divisionesSalon.name='Tabiques interiores del salón junto a la escalera · B7';
      septimoB.add(divisionesSalon);
      const ladoPasillo=bordePasilloB3,ladoVidrio=ejeVidrieraB+.045;
      const ejeTabique=fraccion=>THREE.MathUtils.lerp(ladoPasillo,ladoVidrio,fraccion);
      const profundidadSalon=fraccion=>zOriginalB3(THREE.MathUtils.lerp(finAulas,inicioAulas,fraccion));
      const ejeTransversalSalon=profundidadSalon(.35);
      const caraTransversal=ejeTransversalSalon+medioEspesor;
      bloque(divisionesSalon,{...tabique,x:(ladoPasillo+ladoVidrio)/2,z:ejeTransversalSalon,
        ancho:ladoPasillo-ladoVidrio,fondo:espesorTabique});
      for(const [eje,fin] of [[ejeTabique(.28),hasta],[ejeTabique(.46),hasta],
        [ejeTabique(.76),hasta],[ejeTabique(.18),profundidadSalon(.265)]]){
        bloque(divisionesSalon,{...tabique,x:eje,z:(caraTransversal+fin)/2,
          ancho:espesorTabique,fondo:fin-caraTransversal});
      }
      const caraPrimerTabique=ejeTabique(.28)+medioEspesor;
      bloque(divisionesSalon,{...tabique,x:(ladoPasillo+caraPrimerTabique)/2,z:profundidadSalon(.15),
        ancho:ladoPasillo-caraPrimerTabique,fondo:espesorTabique});
      const inicioCierreAula=giroAulaB4-medioEspesor;
      bloque(septimoB,{...tabique,x:ejeExteriorAulas,z:(inicioCierreAula+hasta)/2,
        ancho:espesorTabique,fondo:hasta-inicioCierreAula}).name='Cierre lateral del entrante junto a la escalera · B7';
      // El retorno del entrante ya cubre el tramo corto hasta el pasillo.
      bloque(septimoB,{...tabique,x:(izqB5+finDivisionB5)/2,z:inicioCentral,
        ancho:finDivisionB5-izqB5,fondo:espesorTabique}).name='Pared transversal junto al entrante · B7';
      crearSuelo(septimoB,sueloSalonPosterior,zGiroB4,zCaraPilar,frenteB6);
      for(const nombre of ['División central frontal · B5','Retorno interior junto al pasillo · B5',
        'Acceso al aula frontal · B5','Cierre del pasillo hasta los elevadores · B6']){
        for(const pieza of octavoB.getObjectsByProperty('name',nombre))pieza.removeFromParent();
      }
      const giroB8=THREE.MathUtils.lerp(finNucleoCompactado,inicioCentral,.58);
      crearSuelo(octavoB,sueloAulaEnL,zGiroB4,zCaraPilar,[
        ...tramoPasadizo(finNucleoCompactado,giroB8,ejeInterior),
        ...tramoPasadizo(giroB8,frenteLosa,xLateral)
      ]);
      for(const [izq,der,inicio,fin] of [
        [xLateral-medioEspesor,xLateral+medioEspesor,giroB8+medioEspesor,zColumna],
        [ejeInterior-medioEspesor,xLateral+medioEspesor,giroB8-medioEspesor,giroB8+medioEspesor]
      ]){
        bloque(octavoB,{...tabique,x:(izq+der)/2,z:(inicio+fin)/2,
          ancho:der-izq,fondo:fin-inicio}).name='Muro del pasillo frontal · B8';
      }
      const largoEntranteB8=giroB8-medioEspesor-finNucleoCompactado;
      const columnaSalonB8=bloque(octavoB,{...tabique,x:caraInteriorLateral-anchoSoporteVidriera/2,
        z:(giroB8+zColumna)/2,ancho:anchoSoporteVidriera,fondo:anchoSoporteVidriera/CONFIG.escalaLongitudinalCampus});
      columnaSalonB8.name='Columna interior del salón frontal · B8';
      columnaSalonB8.userData.conservarForma=true;
      paredConPuerta(octavoB,{x:ejeInterior,z:finNucleoCompactado+largoEntranteB8/2,rotacion:Math.PI/2,
        largo:largoEntranteB8,baseY:cotaPiso(2),alto:tabique.alto,espesor:espesorTabique,
        puertaCentro:largoEntranteB8/2-.85,anchoPuerta:1.3,altoPuerta:2.35,colorMuro:tabique.color,
        colorMarco:'#24477d',colorPuerta:'#104da5',manijaPalanca:true,visorVertical:true,interactiva:true})
        .name='Puerta azul del entrante frontal · B8';
      octavoB.name='Piso 8 - Torre B';
      octavoB.position.y=cotaPiso(8)-cotaPiso(2);
      grupo.add(octavoB);
      const novenoB=octavoB.clone();
      novenoB.getObjectByName(columnaSalonB8.name).removeFromParent();
      novenoB.name='Piso 9 - Torre B';
      novenoB.position.y=cotaPiso(9)-cotaPiso(2);
      grupo.add(novenoB);
      const decimoB=novenoB.clone();
      decimoB.name='Piso 10 - Torre B';
      decimoB.position.y=cotaPiso(10)-cotaPiso(2);
      grupo.add(decimoB);
      const recuadroPosteriorB10=new THREE.Group();
      recuadroPosteriorB10.name='Tabiques junto al pasillo del salón posterior · B10';
      decimoB.add(recuadroPosteriorB10);
      const ejeRecuadroPosterior=xTramoFinal;
      const extremoCercano=profundidadSalon(.92);
      const anchoLibreEntrante=zFinalB3(hasta)-zFinalB3(inicioMuroPuerta);
      const extremoLejano=zOriginalB3(zFinalB3(extremoCercano+medioEspesor)+anchoLibreEntrante)+medioEspesor;
      const inicioEntreHuecos=zFinalB3(extremoLejano+medioEspesor);
      const finEntreHuecos=zFinalB3(giroAulaB4-medioEspesor);
      const inicioColumna=zOriginalB3(THREE.MathUtils.lerp(inicioEntreHuecos,finEntreHuecos,.30));
      const finColumna=zOriginalB3(THREE.MathUtils.lerp(inicioEntreHuecos,finEntreHuecos,.78));
      const salienteColumna=(ladoPasillo-xTramoFinal)*.65;
      bloque(decimoB,{...tabique,x:ladoPasillo-salienteColumna/2,z:(inicioColumna+finColumna)/2,
        ancho:salienteColumna,fondo:finColumna-inicioColumna}).name='Columna rectangular entre los huecos · B10';
      decimoB.getObjectsByProperty('name','Muro en L del aula · B4')
        .find(pieza=>pieza.geometry.parameters.depth>pieza.geometry.parameters.width).removeFromParent();
      for(const [inicio,fin] of [[desde,extremoCercano+medioEspesor],
        [extremoLejano-medioEspesor,giroAulaB4-medioEspesor]]){
        bloque(decimoB,{...tabique,x:ejeExteriorAulas,z:(inicio+fin)/2,ancho:espesorTabique,
          fondo:fin-inicio}).name='Muro lateral a los lados del hueco · B10';
      }
      decimoB.getObjectByName(puertaAulaB4.name).removeFromParent();
      for(const [inicio,fin,fraccion,nombre] of [
        [inicioMuroPuerta,hasta,.32,'Puerta azul izquierda del salón posterior · B10'],
        [extremoCercano+medioEspesor,extremoLejano-medioEspesor,.42,'Puerta azul derecha del salón posterior · B10']
      ]){
        const centro=(inicio+fin)/2;
        const eje=THREE.MathUtils.lerp(zFinalB3(inicio),zFinalB3(fin),fraccion);
        const jamba1=zOriginalB3(eje-.65),jamba2=zOriginalB3(eje+.65);
        const acceso=paredConPuerta(recuadroPosteriorB10,{x:ejeRecuadroPosterior,z:centro,rotacion:Math.PI/2,
          largo:fin-inicio,baseY:cotaPiso(2),alto:tabique.alto,espesor:espesorTabique,
          puertaCentro:centro-(jamba1+jamba2)/2,anchoPuerta:jamba2-jamba1,altoPuerta:2.35,
          colorMuro:tabique.color,colorMarco:'#24477d',colorPuerta:'#104da5',manijaPalanca:true,visorVertical:true,interactiva:true});
        acceso.name=nombre;
        acceso.children.find(o=>o.userData.puertaInteractiva).scale.x=1.3/(jamba2-jamba1);
      }
      for(const extremo of [extremoCercano,extremoLejano]){
        const borde=ejeRecuadroPosterior-medioEspesor;
        bloque(recuadroPosteriorB10,{...tabique,x:(ladoPasillo+borde)/2,z:extremo,
          ancho:ladoPasillo-borde,fondo:espesorTabique});
      }
      const divisionSalonB10=new THREE.Group();
      divisionSalonB10.name='División del salón frontal con recuadro · B10';
      decimoB.add(divisionSalonB10);
      const ejeRecuadroB10=THREE.MathUtils.lerp(divisionB5,zInteriorFrente,.22);
      const muroPasilloB10=decimoB.getObjectsByProperty('name','Muro del pasillo frontal · B8')
        .find(pieza=>pieza.position.x===xLateral);
      const centroMuroB10=muroPasilloB10.position.z;
      paredConPuerta(decimoB,{x:xLateral,z:centroMuroB10,rotacion:Math.PI/2,
        largo:muroPasilloB10.geometry.parameters.depth,baseY:cotaPiso(2),alto:tabique.alto,espesor:espesorTabique,
        puertaCentro:centroMuroB10-(ejeRecuadroB10+medioEspesor+.04+1.3/2),anchoPuerta:1.3,altoPuerta:2.35,
        colorMuro:tabique.color,colorMarco:'#24477d',colorPuerta:'#104da5',manijaPalanca:true,visorVertical:true,
        interactiva:true}).name='Acceso azul junto a la columna frontal · B10';
      muroPasilloB10.removeFromParent();
      for(const [izq,der,inicio,fin] of [
        [ladoVidrio,caraInteriorLateral,divisionB5-medioEspesor,divisionB5+medioEspesor],
        [ejeInterior-medioEspesor,ejeInterior+medioEspesor,divisionB5+medioEspesor,ejeRecuadroB10-medioEspesor],
        [ejeInterior-medioEspesor,caraInteriorLateral,ejeRecuadroB10-medioEspesor,ejeRecuadroB10+medioEspesor]
      ]){
        bloque(divisionSalonB10,{...tabique,x:(izq+der)/2,z:(inicio+fin)/2,
          ancho:der-izq,fondo:fin-inicio});
      }
      const undecimoB=novenoB.clone();
      undecimoB.add(columnaSalonB8.clone());
      const finColumnaEsquina=zOriginalB3(inicioAulas+anchoSoporteVidriera/CONFIG.escalaLongitudinalCampus);
      bloque(undecimoB,{...tabique,x:bordePasilloB3-anchoSoporteVidriera/2,z:(desde+finColumnaEsquina)/2,
        ancho:anchoSoporteVidriera,fondo:finColumnaEsquina-desde}).name='Columna de esquina del salón posterior · B11';
      undecimoB.name='Piso 11 - Torre B';
      undecimoB.position.y=cotaPiso(11)-cotaPiso(2);
      grupo.add(undecimoB);
      const duodecimoB=crearLosaSegundo(grupo,torre,[
        [inicioPiso,finPiso,bordeAmpliadoB,inicioPuenteAdmision,null,grisFachada,grisFachada,grisFachada],
        [inicioPiso,finPiso,inicioPuenteAdmision,frenteLosa,null,grisFachada,null,grisFachada,grisFachada]
      ],null,'Piso 12 - Torre B');
      bloque(duodecimoB,{x:(finPiso+bordeEstePosteriorB)/2,z:(bordeAmpliadoB+inicioPuenteAdmision)/2,
        y:nivelPuente-espesorLosaPlanta/2,ancho:bordeEstePosteriorB-finPiso,
        fondo:inicioPuenteAdmision-bordeAmpliadoB,alto:espesorLosaPlanta,material:grisFachada})
        .name='Franja exterior al pie del remate · B12';
      duodecimoB.position.y=cotaPiso(11)+entrepisoA-cotaPiso(2);
      const factorAlturaMuros12=1.5;
      const alturaMuro12=tabique.alto*factorAlturaMuros12;
      const columnaEsquina12=undecimoB.getObjectByName('Columna de esquina del jardín ampliado junto a Torre B').clone();
      columnaEsquina12.scale.y*=factorAlturaMuros12;
      columnaEsquina12.position.y=nivelPuente+alturaMuro12/2;
      duodecimoB.add(columnaEsquina12);
      const cierreLateral12=new THREE.Group();
      cierreLateral12.name='Cierre horizontal del piso 12';
      duodecimoB.add(cierreLateral12);
      const espesorCierre12=.30;
      const alturaExtremos12=alturaMuro12*1.45;
      const vueloFachada=.80/CONFIG.escalaLongitudinalCampus;
      for(const [nombre,fachada,caraExterior,sentido,borde,fin] of [
        ['frente','frontal',frenteLosa,1,finPiso,esteNucleo],
        ['fondo','trasera',bordeAmpliadoB,-1,bordeEstePosteriorB,bordeEstePosteriorB]
      ]){
        const z=caraExterior-sentido*espesorCierre12/2;
        const muros=new THREE.Group();
        muros.name='Muros escalonados del '+nombre+' · B12';
        duodecimoB.add(muros);
        const finAlto=THREE.MathUtils.lerp(inicioPiso,borde,.60);
        const finBajo=THREE.MathUtils.lerp(inicioPiso,borde,.72);
        const anchoPaño=finAlto-inicioPiso;
        const logo=crearLogoSenatiCompleto(anchoPaño*.56);
        logo.name='Logo SENATI de la fachada '+fachada;
        logo.scale.z=1/CONFIG.escalaLongitudinalCampus;
        logo.position.set((inicioPiso+finAlto)/2,nivelPuente+duodecimoB.position.y+alturaExtremos12-anchoPaño,
          caraExterior+sentido*(vueloFachada+.012*logo.scale.z));
        logo.rotation.y=sentido<0?Math.PI:0;
        grupo.add(logo);
        for(const [izq,der,alturaRemate] of [[inicioPiso,finAlto,alturaExtremos12],[finBajo,borde,alturaMuro12]]){
          const cima=nivelPuente+duodecimoB.position.y+alturaRemate;
          bloque(grupo,{x:(izq+der)/2,y:(baseInferior+cima)/2,z:caraExterior+sentido*vueloFachada/2,
            ancho:der-izq,alto:cima-baseInferior,fondo:vueloFachada,material:grisFachada})
            .name='Paño saliente de la fachada '+fachada+' · Torre B';
        }
        for(const [izq,der,alto] of [[inicioPiso,finAlto,alturaExtremos12],
          [finAlto,finBajo,alturaMuro12*.58],[finBajo,fin,alturaMuro12]]){
          bloque(muros,{x:(izq+der)/2,z,y:nivelPuente+alto/2,
            ancho:der-izq,alto,fondo:espesorCierre12,material:grisFachada});
        }
      }
      const caraInteriorCierre12=finPiso-espesorCierre12;
      function tramoLateral12(desde,hasta,base,tope,nombre){
        bloque(cierreLateral12,{x:(caraInteriorCierre12+bordeEstePosteriorB)/2,z:(desde+hasta)/2,
          y:nivelPuente+(base+tope)/2,ancho:bordeEstePosteriorB-caraInteriorCierre12,
          fondo:hasta-desde,alto:tope-base,material:grisFachada}).name=nombre;
      }
      // Prolongar la cara de la columna hasta el mismo plano que las dos franjas.
      const anchoEsquina12=bordeEstePosteriorB-esteNucleo;
      columnaEsquina12.scale.x=anchoEsquina12/columnaEsquina12.geometry.parameters.width;
      columnaEsquina12.position.x=(esteNucleo+bordeEstePosteriorB)/2;
      const finRemate12=THREE.MathUtils.lerp(bordeAmpliadoB,zColumna,.13);
      const inicioRemate12=bordeAmpliadoB+espesorCierre12;
      tramoLateral12(inicioRemate12,finRemate12,0,alturaMuro12,'Remate rectangular · B12');
      const altoFranja12=.60;
      const anchoViga12=.40,altoVigaSuperior12=1.60;
      const baseViga12=alturaExtremos12-altoVigaSuperior12,altoMuroBajo12=alturaMuro12*.80;
      for(const [nombre,base,alto] of [['Viga entre los muros escalonados',baseViga12,altoVigaSuperior12],
        ['Muro bajo entre los muros escalonados',0,altoMuroBajo12]]){
        bloque(duodecimoB,{x:inicioPiso+anchoViga12/2,z:(bordeAmpliadoB+frenteLosa)/2,
          y:nivelPuente+base+alto/2,ancho:anchoViga12,alto,
          fondo:frenteLosa-bordeAmpliadoB-2*espesorCierre12,material:grisFachada}).name=nombre+' · B12';
      }
      const fondoColumna12=2.2/CONFIG.escalaLongitudinalCampus;
      for(const z of [bordeAmpliadoB+espesorCierre12+fondoColumna12/2,frenteLosa-espesorCierre12-fondoColumna12/2]){
        bloque(duodecimoB,{x:inicioPiso+anchoViga12/2,z,y:nivelPuente+(altoMuroBajo12+baseViga12)/2,
          ancho:anchoViga12,alto:baseViga12-altoMuroBajo12,fondo:fondoColumna12,material:grisFachada})
          .name='Columna de extremo bajo la viga · B12';
      }
      for(const [base,tope] of [[0,alturaMuro12*.35],[alturaMuro12*.68-altoFranja12*factorAlturaMuros12,alturaMuro12]]){
        tramoLateral12(finRemate12,zColumna,base,tope,'Franja horizontal · B12');
      }
      const losaOnce=undecimoB.getObjectByName('Losa del segundo piso de Torre B');
      const pasoJardinOnce=losaOnce.children.find(pieza=>
        pieza.position.x===(esteNucleo+finPiso)/2&&Math.abs(pieza.position.z-ejePuente)<.00001);
      const acabadoPasoOnce=new THREE.MeshStandardMaterial({color:'#555057',roughness:.84});
      pasoJardinOnce.material=pasoJardinOnce.material.slice();
      pasoJardinOnce.material[2]=acabadoPasoOnce;
      const pretilesOnce=undecimoB.getObjectByName(pretilesB.name);
      const cierreVestibuloOnce=new THREE.Group();
      cierreVestibuloOnce.name='Pretil del extremo del vestíbulo · B11';
      cierreVestibuloOnce.position.y=-nivelPuente;
      zona.niveles.get(11).grupo.add(cierreVestibuloOnce);
      const ejePretilOeste=inicioPiso-x+espesorPretil/2;
      pretil(ejePretilOeste,-bordePasillo,ejePretilOeste,bordePasillo,2,1,cierreVestibuloOnce);
      pretil(xPretilB,ejePuente-semianchoPuente,xPretilB,ejePuente+semianchoPuente,2,0,pretilesOnce);
      // Cada lavadero necesita su propio espejo y sus propios chorros interactivos.
      const inicioParedMujeres=bordeAmpliadoB+espesorTabique;
      const finParedMujeres=zBordePaso-medioEspesor;
      const centroParedMujeres=(inicioParedMujeres+finParedMujeres)/2;
      const zLavadero=z=>ajustarZ(torre.z+z,torre.x+xCabecera-medioEspesor);
      const largoLavaderoMujeres=zLavadero(finParedMujeres)-zLavadero(inicioParedMujeres)-2*margenLavadero;
      const desfaseCentro=(zLavadero(inicioParedMujeres)+zLavadero(finParedMujeres))/2-zLavadero(centroParedMujeres);
      for(const [planta,numero,ordinal] of [[segundoB,2,'segundo'],[terceroB,3,'tercer'],[cuartoB,4,'cuarto'],[quintoB,5,'quinto'],[sextoB,6,'sexto'],[septimoB,7,'séptimo'],[octavoB,8,'octavo'],[novenoB,9,'noveno'],[decimoB,10,'décimo'],[undecimoB,11,'undécimo']]){
        crearLavaderoHombres(planta,xFilaFin+medioEspesor,cotaPiso(2),
          (inicioLavadero+finLavadero)/2,finLavadero-inicioLavadero);
        const lavaderoMujeres=crearLavaderoHombres(planta,xCabecera-medioEspesor,cotaPiso(2),
          centroParedMujeres,largoLavaderoMujeres,7);
        lavaderoMujeres.name='Lavadero del baño de mujeres · B'+numero;
        lavaderoMujeres.rotation.y=-Math.PI/2;
        for(const pieza of lavaderoMujeres.children)pieza.position.x+=desfaseCentro;
        planta.traverse(pieza=>{
          pieza.name=pieza.name.replace(/B(?:10|[2-9])\b/g,`B${numero}`).replace('segundo piso',ordinal+' piso').replace('Piso 2','Piso '+numero);
          if(pieza.userData.grupoPuertas)pieza.userData.grupoPuertas=pieza.parent.uuid;
        });
      }
      const biblioteca=AMBIENTES.B.find(sala=>sala.id==='b-biblioteca');
      // La cara superior de cada base es el piso terminado y seleccionable.
      for(const [izq,desde,hasta] of [[inicioPiso,ejePosteriorB+.15,finGris],
        [inicioPiso+.3+profundidadAcceso,finGris,finPaso],[inicioPiso,finPaso,limiteEscalera]]){
        const suelo=bloque(grupo,{...base,x:(izq+finPiso)/2,z:(desde+hasta)/2,ancho:finPiso-izq,
          fondo:hasta-desde,material:ceramica});
        suelo.name='Cerámica blanca de la biblioteca';
        suelo.userData.info={...biblioteca,torre:torre.id};
        objetosSeleccionables.push(suelo);
      }
      const bordeBaseFrontal=z+fondo/2+ensancheJardin+avanceElevadores+avanceDerecha;
      bloque(grupo,{...base,x:(inicioPiso+finPiso)/2,z:(limiteEscalera+bordeBaseFrontal)/2,
        ancho:finPiso-inicioPiso,fondo:bordeBaseFrontal-limiteEscalera});
      const largoGris=finGris-(ejePosteriorB+.15);
      bloque(grupo,{x:lateral.x,y:CONFIG.baseY+CONFIG.altoPiso/2,z:finGris-largoGris/2,
        ancho:.3,alto:CONFIG.altoPiso,fondo:largoGris,color:'#40444c'});
      const oeste=lateral.x-.15,este=bordeEstePosteriorB;
      const cimaMuro=CONFIG.baseY+CONFIG.altoPiso;
      bloque(grupo,{x:(oeste+este)/2,y:(baseInferior+cimaMuro)/2,z:ejePosteriorB,
        ancho:este-oeste,alto:cimaMuro-baseInferior,fondo:.3,color:'#40444c'});
      // El vano arranca en la junta entre el muro gris y el primer panel exterior.
      const altoPaso=2.65;
      const caraInterior=lateral.x+.15,profundidad=profundidadAcceso,espesor=.12;
      bloque(grupo,{x:caraInterior+profundidad/2,y:CONFIG.baseY+CONFIG.altoPiso/2,z:finPaso+espesor/2,
        ancho:profundidad,alto:CONFIG.altoPiso,fondo:espesor,color:'#ffffff'}).name='Pared blanca derecha del acceso a la biblioteca';
      // Prolongación interior junto al vestíbulo, con una división transversal.
      const blanco={y:CONFIG.baseY+CONFIG.altoPiso/2,alto:CONFIG.altoPiso,color:'#ffffff'};
      const ejeCorto=caraInterior+profundidad+.15,ejeLargo=ejeCorto+2.1;
      const bordePosterior=ejePosteriorB+.15,extremoSuperior=finPaso+espesor;
      const zDivision=bordePosterior+(finGris-bordePosterior)*.36;
      bloque(grupo,{...blanco,x:ejeLargo,z:(bordePosterior+extremoSuperior)/2,
        ancho:espesor,fondo:extremoSuperior-bordePosterior}).name='Tabique longitudinal junto al vestíbulo';
      const inicioTabique=ejeLargo+espesor/2,anchoTabique=w/2-inicioTabique;
      const ejeTransversal=inicioVentana;
      bloque(grupo,{...blanco,x:inicioTabique+anchoTabique/2,z:ejeTransversal,
        ancho:anchoTabique,fondo:espesor}).name='Pared transversal del aula junto al jardín';
      const fondoDivision=ejeTransversal-espesor/2-bordePosterior;
      for(const fraccion of [.36,.70]){
        bloque(grupo,{...blanco,x:w/2-anchoTabique*fraccion,z:bordePosterior+fondoDivision/2,
          ancho:espesor,fondo:fondoDivision}).name='División posterior del aula junto al jardín';
      }
      const extremoCorto=finGris-(.3+espesor)/2;
      bloque(grupo,{...blanco,x:ejeCorto,z:(extremoCorto+zDivision-espesor/2)/2,
        ancho:espesor,fondo:extremoCorto-zDivision+espesor/2}).name='Prolongación de la pared del fondo';
      for(const [zTabique,inicioX] of [[finPaso+espesor/2,ejeCorto+.15],[zDivision,ejeCorto+espesor/2]]){
        const finX=ejeLargo-espesor/2;
        bloque(grupo,{...blanco,x:(inicioX+finX)/2,z:zTabique,
          ancho:finX-inicioX,fondo:espesor}).name='Tabique transversal junto al vestíbulo';
      }
      const puertasRecinto={baseY:CONFIG.baseY,alto:CONFIG.altoPiso,altoPuerta:2.18,
        colorMuro:'#ffffff',colorPuerta:'#252426',colorMarco:'#1c1d20',interactiva:true,manijaPalanca:true};
      for(const fondo of [false,true]){
        const anchoPuerta=fondo?.95/CONFIG.escalaLongitudinalCampus:.88;
        const posicion=fondo?{x:caraInterior+profundidad+.15,z:(finGris+finPaso)/2,
          largo:finPaso-finGris+espesor+.3,rotacion:Math.PI/2}:
          {x:caraInterior+profundidad/2,z:finGris-.15,largo:profundidad,rotacion:0};
        const pared=paredConPuerta(grupo,{...posicion,...puertasRecinto,anchoPuerta});
        pared.name=fondo?'Pared de fondo del acceso a la biblioteca':'Pared izquierda del acceso a la biblioteca';
        const hoja=pared.children.find(o=>o.userData.puertaInteractiva);
        hoja.name=fondo?'Puerta del fondo de la biblioteca':'Puerta lateral izquierda de la biblioteca';
        hoja.userData.anguloAbierto=(fondo?-1:1)*Math.PI/2;
        const cara=fondo?-1:1;
        for(const [centro,color] of (fondo?[[.62,'#ab423a'],[.38,'#334561']]:[[.5,'#334561']])){
          bloque(hoja,{x:centro*anchoPuerta,y:1.78,z:cara*.054,ancho:.19,alto:.29,fondo:.008,color:'#ece8dd'});
          bloque(hoja,{x:centro*anchoPuerta,y:1.78,z:cara*.06,ancho:.16,alto:.26,fondo:.006,color});
        }
      }
      bloque(grupo,{x:lateral.x,z:(finGris+finPaso)/2,y:CONFIG.baseY+(altoPaso+CONFIG.altoPiso)/2,
        ancho:.3,alto:CONFIG.altoPiso-altoPaso,fondo:finPaso-finGris,color:'#45474e'}).name='Dintel del acceso a la biblioteca';
      const escalaZ=CONFIG.escalaLongitudinalCampus;
      const inicioGris=finPaso+.40/escalaZ,anchoGris=1.05/escalaZ,finPuertaGris=inicioGris+anchoGris;
      const altoGris=2.2,centroMuro=(finPaso+limiteEscalera)/2;
      const muroGris=paredConPuerta(grupo,{x:lateral.x,z:centroMuro,largo:limiteEscalera-finPaso,
        baseY:CONFIG.baseY,alto:CONFIG.altoPiso,rotacion:-Math.PI/2,puertaCentro:(inicioGris+finPuertaGris)/2-centroMuro,
        anchoPuerta:anchoGris,altoPuerta:altoGris,colorMuro:'#45474e',colorMarco:'#55565a',
        colorPuerta:'#737377',interactiva:true,manijaPalanca:true});
      muroGris.name='Pared lateral oeste de la biblioteca';
      const hojaGris=muroGris.children.find(o=>o.userData.puertaInteractiva);
      hojaGris.name='Puerta gris exterior de la biblioteca';
      const metal=new THREE.MeshStandardMaterial({color:'#b7b7b5',metalness:.65,roughness:.36});
      bloque(hojaGris,{x:.26,y:altoGris-.16,z:.093,ancho:.32,alto:.085,fondo:.08,material:metal}).name='Cuerpo del cierrapuertas';
      const brazo=bloque(hojaGris,{x:.25,y:altoGris-.085,z:.125,ancho:.18,alto:.023,fondo:.025,material:metal});
      brazo.rotation.z=.65;
      for(const rotacion of [-Math.PI/2,Math.PI/2]){
        const huecos=[[finGris,finPaso,altoPaso],[inicioGris-.04,finPuertaGris+.04,altoGris+.04]].map(([desde,hasta,alto])=>{
          const extremos=[desde,hasta].map(pz=>(lateral.z-pz)*Math.sin(rotacion)).sort((a,b)=>a-b);
          return [...extremos,0,alto];
        });
        revestirPaneles(grupo,{torre,...lateral,alto:CONFIG.altoPiso,rotacion,
          huecos});
      }
      zona.plantaBaja.suelo.userData.info={...ambiente,torre:torre.id};
      objetosSeleccionables.push(zona.plantaBaja.suelo);
      etiqueta(capaEtiquetas,ambiente.nombre,torre.x+x,CONFIG.baseY+3.6,torre.z+centroZ);
      continue;
    }
    const divisionTopico=.75;
    // Desde la fachada oeste, +Z queda a la derecha, hacia la puerta blanca.
    const divisionLateral=z+fondo/2-1.05-3.6;
    const centroTopico=(divisionLateral+z+fondo/2)/2;
    // El recinto posterior queda sin rótulo de Tópico.
    const sectores=ambiente.id==='a-topico'?[]:ambiente.id==='a-atencion-alumno'?
      [{izq:x-ancho/2,der:divisionTopico,z:centroTopico,fondo:z+fondo/2-divisionLateral,nombre:'Tópico',id:'a-topico-lateral',
        descripcion:'Tópico con acceso por la puerta blanca lateral.'},
       {izq:x-ancho/2,der:divisionTopico,z:(z-fondo/2+divisionLateral)/2,fondo:divisionLateral-(z-fondo/2),
        nombre:ambiente.nombre,id:ambiente.id,descripcion:ambiente.descripcion,sinEtiqueta:true},
       {izq:divisionTopico,der:x+ancho/2,nombre:ambiente.nombre,id:ambiente.id,descripcion:ambiente.descripcion}]:
      [{izq:x-ancho/2,der:x+ancho/2,nombre:ambiente.nombre,id:ambiente.id,descripcion:ambiente.descripcion}];
    for(const sector of sectores){
      if(ambiente.id==='b-biblioteca')continue;
      const suelo=placa(grupo,{x:(sector.izq+sector.der)/2,y:CONFIG.baseY+.055,z:sector.z??z,
        ancho:sector.der-sector.izq,fondo:sector.fondo??fondo,color:CONFIG.acabados.piso});
      suelo.userData.info={...ambiente,id:sector.id,nombre:sector.nombre,descripcion:sector.descripcion,torre:torre.id};
      suelo.material.emissive=new THREE.Color('#000000');
      objetosSeleccionables.push(suelo);
    }

    const h=torre.id==='A'?4.4:3.2, espesor=.3, alturaCentro=CONFIG.baseY+h/2;
    const paredMat=ambiente.id==='a-topico'?acabadoTabiquesAdmision:new THREE.MeshStandardMaterial({color:CONFIG.acabados.pared,roughness:.83});
    const p=ambiente.paredes||[];
    const ladosPared=new Set(p);
    if(ambiente.id==='a-atencion-alumno'){
      const inicio=x-ancho/2+espesor/2,fin=divisionTopico-espesor/2;
      bloque(grupo,{x:(inicio+fin)/2,y:alturaCentro,z:divisionLateral,ancho:fin-inicio,
        alto:h,fondo:espesor,material:paredMat}).name='Pared lateral del sector Tópico';
    }
    // El lateral acristalado de Torre C reemplaza el muro oeste de la cafetería.
    if(ambiente.id==='c-cafeteria')ladosPared.delete('oeste');
    if(ambiente.id==='a-atencion-alumno'){
      ladosPared.delete('norte'); // Paso abierto hacia Informes / Admisión.
      ladosPared.delete('oeste');
      const centroPuerta=fondo/2-1.05;
      const centroCamilla=centroPuerta-2.05;
      const centrosVentanas=[centroCamilla-2.7,centroCamilla];
      const ventanas=centrosVentanas.map(cx=>[cx-1.125,cx+1.125,2.4175,3.1325]);
      const finTramoAdmision=ventanas[0][0];
      const inicioTramoAdmision=-fondo/2;
      const centroTramo=(inicioTramoAdmision+finTramoAdmision)/2;
      const centroAdmision=finTramoAdmision-.4-.715;
      const puertaAdmision=paredConPuerta(grupo,{x:x-ancho/2,z:z+centroTramo,largo:finTramoAdmision-inicioTramoAdmision,
        baseY:CONFIG.baseY,alto:h,rotacion:-Math.PI/2,puertaCentro:centroAdmision-centroTramo,
        colorMuro:CONFIG.acabados.pared,colorPuerta:'#f3f2ed',colorMarco:'#d6d8d4',interactiva:true});
      puertaAdmision.name='Acceso blanco lateral de Informes y Admisión';
      const acceso=paredConPuerta(grupo,{x:x-ancho/2,z,largo:fondo,inicioMuro:finTramoAdmision,
        baseY:CONFIG.baseY,alto:h,rotacion:-Math.PI/2,puertaCentro:fondo/2-1.05,
        colorMuro:CONFIG.acabados.pared,colorPuerta:'#f3f2ed',colorMarco:'#d6d8d4',interactiva:true,
        anchoPuerta:1.35,altoPuerta:2.53,ventanasIzquierda:ventanas});
      acceso.name='Acceso blanco lateral junto a Atención al Estudiante';
      const hoja=acceso.children.find(o=>o.userData.puertaInteractiva);
      hoja.name='Puerta blanca con apertura hacia el interior';
      // El interior queda en -Z local: el giro positivo recoge la hoja dentro.
      hoja.userData.anguloAbierto=Math.PI/2;
      for(const cx of centrosVentanas)crearCuatroVentanillas(acceso,cx);
      detallesTopico(acceso,centroPuerta,centroCamilla);
      const blancoInterior=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.83});
      // Tabiques del recinto contiguo, medidos desde la fachada y el muro de Admisión.
      const frente=x-ancho/2+espesor/2,fondoRecinto=divisionTopico-espesor/2;
      const ladoAdmision=z-fondo/2+espesor/2,ladoTopico=divisionLateral-espesor/2;
      const profundidad=fondoRecinto-frente;
      const ejeTabique=z+centrosVentanas[0]-1.1; // Eje del montante izquierdo del primer grupo de vidrios.
      const inicioDivisoria=ejeTabique-espesor/2,finDivisoria=z+fondo/2;
      bloque(grupo,{x:divisionTopico,y:alturaCentro,z:(inicioDivisoria+finDivisoria)/2,
        ancho:espesor,alto:h,fondo:finDivisoria-inicioDivisoria,material:paredMat})
        .name='Pared divisoria entre Tópico y Atención al Estudiante';
      const primerCruce=frente+profundidad*.22,segundoCruce=frente+profundidad*.60;
      const finPaso=frente+profundidad*.76;
      const tabique=(nombre,x0,x1,z0,z1)=>{
        bloque(grupo,{x:(x0+x1)/2,y:alturaCentro,z:(z0+z1)/2,
          ancho:x1-x0,alto:h,fondo:z1-z0,material:acabadoTabiquesAdmision}).name=nombre;
      };
      tabique('Tabique transversal junto a la fachada',primerCruce-espesor/2,primerCruce+espesor/2,ladoAdmision,ladoTopico);
      tabique('Tabique transversal junto al Tópico',segundoCruce-espesor/2,segundoCruce+espesor/2,ejeTabique-espesor/2,ladoTopico);
      tabique('Tabique de unión',primerCruce+espesor/2,segundoCruce-espesor/2,ejeTabique-espesor/2,ejeTabique+espesor/2);
      tabique('Tabique corto al fondo',finPaso,fondoRecinto,ejeTabique-espesor/2,ejeTabique+espesor/2);
      tabique('Pared de Atención al Estudiante hasta la fachada',divisionTopico+espesor/2,
        x+ancho/2-espesor/2,ejeTabique-espesor/2,ejeTabique+espesor/2);
      const acabado=.012;
      const oeste=x-ancho/2+espesor/2,este=divisionTopico-espesor/2;
      const norte=divisionLateral+espesor/2,sur=z+fondo/2-espesor/2;
      for(const borde of [norte+acabado/2,sur-acabado/2]){
        bloque(grupo,{x:(oeste+este)/2,y:alturaCentro,z:borde,ancho:este-oeste,
          alto:h,fondo:acabado,material:blancoInterior});
      }
      bloque(grupo,{x:este-acabado/2,y:alturaCentro,z:(norte+sur)/2,
        ancho:acabado,alto:h,fondo:sur-norte,material:blancoInterior});
      const [izq,der,base,tope]=ventanas[1];
      const puertaIzq=centroPuerta-.715,puertaDer=centroPuerta+.715;
      // El acabado del muro de acceso sigue los vanos de las ventanillas y la puerta.
      for(const [a,b,abajo,arriba] of [[norte-z,izq,0,h],[izq,der,0,base],
        [izq,der,tope,h],[der,puertaIzq,0,h],[puertaIzq,puertaDer,2.57,h],[puertaDer,sur-z,0,h]]){
        bloque(acceso,{x:(a+b)/2,y:(abajo+arriba)/2,z:-(espesor+acabado)/2,
          ancho:b-a,alto:arriba-abajo,fondo:acabado,material:blancoInterior});
      }
      revestirPaneles(grupo,{torre,x:x-ancho/2,z,largo:fondo,alto:h,rotacion:-Math.PI/2,
        huecos:[
          [centroPuerta-.715,centroPuerta+.715,0,2.57],
          [centroAdmision-.715,centroAdmision+.715,0,2.69],
          ...ventanas
        ]});
    }
    // El lateral de Tópico se construye completo hasta la fachada nueva.
    if(ambiente.id==='a-topico'){
      ladosPared.delete('norte');
      ladosPared.delete('este');
      // División gruesa marcada detrás de Admisión, entre ambos muros negros.
      bloque(grupo,{x:x+ancho/2,y:alturaCentro,z,
        ancho:.8,alto:h,fondo,material:paredMat})
        .name='Pared gruesa transversal detrás de Admisión';
    }
    if(ambiente.id==='a-atencion-publico'){
      const fachadaInterior=x-ancho/2+espesor/2;
      const muroInterior=z-fondo/2+espesor/2;
      const cruceX=fachadaInterior+(divisionTopico-espesor/2-fachadaInterior)*.22;
      const cruceZ=muroInterior+fondo*.44;
      const finLongitudinal=cruceX+espesor;
      bloque(grupo,{x:(fachadaInterior+finLongitudinal)/2,y:alturaCentro,z:cruceZ,
        ancho:finLongitudinal-fachadaInterior,alto:h,fondo:espesor,material:acabadoTabiquesAdmision})
        .name='Tabique de Admisión desde la fachada lateral';
      const finTransversal=cruceZ-espesor/2;
      bloque(grupo,{x:cruceX,y:alturaCentro,z:(muroInterior+finTransversal)/2,
        ancho:espesor,alto:h,fondo:finTransversal-muroInterior,material:acabadoTabiquesAdmision})
        .name='Tabique de Admisión desde el muro negro';
      revestirPaneles(grupo,{torre,x:x-ancho/2,z,largo:fondo,alto:h,rotacion:-Math.PI/2,recorteInicio:.4});
      bloque(grupo,{x:x-ancho/2-.166,y:alturaCentro,z:z-fondo/2+.2,
        ancho:.025,alto:h,fondo:.4,color:'#40444c'})
        .name='Continuación gris del lateral de Tópico hasta los paneles';
    }
    // También se retira la viga/muro horizontal oscuro de la cafetería.
    if(ladosPared.has('norte')&&ambiente.id!=='c-cafeteria'){
      const muro=bloque(grupo,{x,y:alturaCentro,z:z-fondo/2,ancho,alto:h,fondo:espesor,
        material:ambiente.id==='a-atencion-publico'?acabadoTabiquesAdmision:paredMat});
      if(ambiente.id==='a-atencion-publico')muro.name='Muro compartido entre Admisión y el sector posterior';
    }
    if(ladosPared.has('sur')) bloque(grupo,{x,y:alturaCentro,z:z+fondo/2,ancho,alto:h,fondo:espesor,material:paredMat});
    if(ladosPared.has('oeste')&&ambiente.id!=='a-conferencias') bloque(grupo,{x:x-ancho/2,y:alturaCentro,z,ancho:espesor,alto:h,fondo,material:paredMat});
    if(ladosPared.has('este')) bloque(grupo,{x:x+ancho/2,y:alturaCentro,z,ancho:espesor,alto:h,fondo,material:paredMat});
    if(ambiente.id==='a-conferencias'){
      // Vano real detrás de la hoja: el muro tampoco debe bloquear el paso.
      const inicioVano=z-fondo/2+1.45,finVano=inicioVano+1.25;
      const finVentanas=inicioVano+3.9;
      for(const [desde,hasta,base,tope] of [[z-fondo/2,inicioVano,0,h],[finVano,finVentanas,0,2.45],
        [inicioVano,finVentanas,3.1,h],[finVentanas,z+fondo/2,0,h]]){
        bloque(grupo,{x:x-ancho/2,y:CONFIG.baseY+(base+tope)/2,z:(desde+hasta)/2,
          ancho:espesor,alto:tope-base,fondo:hasta-desde,material:paredMat});
      }
      revestirPaneles(grupo,{torre,x:x-ancho/2,z,largo:fondo,alto:h,rotacion:-Math.PI/2,accesoJardin:true});
      revestirPaneles(grupo,{torre,x,z:z+fondo/2,largo:ancho,alto:h,rotacion:0});
    }
    if(ambiente.fachada)fachadaTorreA(grupo,{x:x+ancho/2,z,largo:fondo,
      baseY:CONFIG.baseY,alto:h,altoLiso:h,tipo:ambiente.fachada,
      coordPuerta:t=>ajustarZ(torre.z+z-t,torre.x+x+ancho/2),
      finPanel:medirPaneles(torre,x+ancho/2,z,Math.PI/2)});
    if(ambiente.fachada==='admision'){
      const ejeX=x+ancho/2+espesor/2;
      const retiroFrontalPaso=1.5;
      const ejeMuroFrontal=CONFIG.fondoCampus/2-torre.z;
      const inicio=z-finVidrioAdmision,fin=ejeMuroFrontal-retiroFrontalPaso;
      const superior=cotaPiso(2),inferior=CONFIG.baseY+h;
      const altura=superior-inferior;
      const largoReal=(ajustarZ(torre.z+fin,torre.x+ejeX)-ajustarZ(torre.z+inicio,torre.x+ejeX))*CONFIG.escalaLongitudinalCampus;
      const lienzo=document.createElement('canvas');lienzo.width=384;lienzo.height=256;
      const ctx=lienzo.getContext('2d');
      ctx.fillStyle='#68665f';ctx.fillRect(0,0,384,256);
      for(const [fila,color] of ['#c4c0b7','#bdbab1'].entries()){
        ctx.fillStyle=color;ctx.fillRect(2,128*fila+2,380,124);
      }
      const mapa=new THREE.CanvasTexture(lienzo);
      mapa.colorSpace=THREE.SRGBColorSpace;mapa.wrapS=THREE.RepeatWrapping;
      mapa.repeat.x=Math.max(1,Math.round(largoReal/(altura*1.5)));
      mapa.anisotropy=4;
      const placas=new THREE.MeshStandardMaterial({map:mapa,roughness:.94});
      const canto=new THREE.MeshStandardMaterial({color:'#aaa79f',roughness:.94});
      const anchoPaso=2.5;
      const anchoReal=ajustarX(torre.x+ejeX+anchoPaso)-ajustarX(torre.x+ejeX);
      const losetas=materialLosetasElevadores(anchoReal,largoReal/CONFIG.escalaLongitudinalCampus);
      bloque(segundoA,{x:ejeX+anchoPaso/2,z:(inicio+fin)/2,y:(inferior+superior)/2,
        ancho:anchoPaso,alto:altura,fondo:fin-inicio,
        material:[grisFachada,grisFachada,losetas,canto,canto,canto]})
        .name='Piso exterior junto a la fachada de Torre A';
      bloque(segundoA,{x:ejeX+anchoPaso+.045,z:(inicio+fin)/2,y:(inferior+superior)/2,
        ancho:.09,alto:altura,fondo:fin-inicio,material:[placas,canto,canto,canto,canto,canto]})
        .name='Friso de placas del segundo piso de Torre A';
      const caraInteriorMuro=ejeMuroFrontal-espesorMuroFrontalA/2;
      crearVidrieraFachada(segundoA,torre,ejeX,inicio,caraInteriorMuro,superior,h);
    }
    if(ambiente.id==='a-topico'){
      const extremoFachada=13*w/32,extremoFondo=x-ancho/2;
      const grosorLateralTopico=.8;
      const paredLateral=bloque(grupo,{x:(extremoFondo+extremoFachada)/2,y:alturaCentro,
        z:z-fondo/2-(grosorLateralTopico-espesor)/2,
        ancho:extremoFachada-extremoFondo,alto:h,fondo:grosorLateralTopico,material:acabadoTabiquesAdmision});
      paredLateral.name='Lateral negro completo del Tópico';
      const caraInteriorLateral=z-fondo/2+espesor/2;
      const largoTabique=(fondo-espesor)*.6;
      bloque(grupo,{x,y:alturaCentro,z:caraInteriorLateral+largoTabique/2,
        ancho:espesor,alto:h,fondo:largoTabique,material:paredLateral.material})
        .name='Tabique lateral del recinto posterior del Tópico';
      const accesoLateral=paredConPuerta(grupo,{x:extremoFondo,z,largo:fondo,
        baseY:CONFIG.baseY,alto:h,rotacion:-Math.PI/2,puertaCentro:fondo/2-.95,
        colorMuro:'#40444c',colorPuerta:'#102650',colorMarco:'#102650',interactiva:true});
      accesoLateral.name='Acceso azul lateral del Tópico';
      const ejeEscalera=z+fondo/2-.8;
      const altoFrenteTopico=cotaPiso(2)+9*entrepisoA+h-CONFIG.baseY;
      // Continúa el frente superior hasta la cara exterior del muro lateral grueso.
      const retorno=grosorLateralTopico-espesor/2;
      const espesorFrente=espesor+.02;
      const inicioLateralTopico=extremoFondo-espesor/2;
      const bordeOesteLosa=inicioLateralTopico-anchoPasilloOesteA;
      const finLateral=extremoFachada-espesorFrente/2;
      const anchoTrasero=finLateral-inicioLateralTopico;
      const altoHastaRebaje=altoFrenteTopico-h-anchoTrasero*.13;
      const altoRemateEste=anchoTrasero*.19;
      const paredTrasera={z:z-fondo/2-retorno+espesor/2,fondo:espesor,material:paredLateral.material};
      const vueloTrasero=.80/CONFIG.escalaLongitudinalCampus;
      bloque(grupo,{...paredTrasera,x:(inicioLateralTopico+finLateral)/2,
        y:CONFIG.baseY+h+altoHastaRebaje/2,ancho:anchoTrasero,alto:altoHastaRebaje})
        .name='Lateral superior del Tópico junto al jardín';
      for(const [desde,hasta,alto,nombre] of [[0,.28,anchoTrasero*.13,'oeste'],[.40,1,altoRemateEste,'este']]){
        const inicioPaño=nombre==='oeste'?bordeOesteLosa:inicioLateralTopico+anchoTrasero*desde;
        const finPaño=inicioLateralTopico+anchoTrasero*hasta;
        const paño={x:(inicioPaño+finPaño)/2,ancho:finPaño-inicioPaño};
        bloque(grupo,{...paredTrasera,...paño,y:CONFIG.baseY+h+altoHastaRebaje+alto/2,alto})
          .name='Remate '+nombre+' de la pared trasera de Torre A';
        const basePaño=.08,cima=CONFIG.baseY+h+altoHastaRebaje+alto;
        bloque(grupo,{...paño,y:(basePaño+cima)/2,z:paredTrasera.z-(espesor+vueloTrasero)/2,
          alto:cima-basePaño,fondo:vueloTrasero,material:paredTrasera.material})
          .name='Paño saliente '+nombre+' de la fachada trasera de Torre A';
      }
      // Un único paño por encima de la puerta, desde el jardín hasta la vidriera.
      const admision=AMBIENTES.A.find(a=>a.fachada==='admision');
      const finMuro=posicionZ(admision.z)-finVidrioAdmision;
      const inicioMuro=z-fondo/2-retorno;
      const caraInterior=extremoFachada-espesorFrente/2;
      const espesorSuperior=espesorFrente+.08;
      const altoParedLogo=altoHastaRebaje+altoRemateEste;
      bloque(grupo,{x:caraInterior+espesorSuperior/2,z:(inicioMuro+finMuro)/2,
        y:CONFIG.baseY+h+altoParedLogo/2,ancho:espesorSuperior,fondo:finMuro-inicioMuro,
        alto:altoParedLogo,material:acabadoTabiquesAdmision})
        .name='Paño superior continuo entre Tópico y la vidriera';
      // Los huecos del emblema dejan el propio muro visible entre los trazos.
      const contornoSenati=[[211,138],[566,138],[639,269],[266,269],[193,402],[266,534],[448,534],[460,513],[446,487],[291,487],[246,402],[292,317],[665,317],[744,457],[566,777],[211,777],[139,646],[512,646],[585,514],[512,381],[330,381],[318,402],[333,428],[486,428],[533,514],[486,599],[113,599],[34,457]];
      const anchoLogo=2.8,escalaLogo=anchoLogo/710;
      const formaLogo=new THREE.Shape(contornoSenati.map(([px,py])=>
        new THREE.Vector2((px-389)*escalaLogo,(457.5-py)*escalaLogo)));
      const logo=crearRelieveSenati(formaLogo);
      logo.name='Emblema SENATI en la fachada de Torre A';
      logo.rotation.y=Math.PI/2;
      logo.scale.x=1/CONFIG.escalaLongitudinalCampus;
      logo.position.set(caraInterior+espesorSuperior+.012,CONFIG.baseY+altoFrenteTopico-3.8,(inicioMuro+finMuro)/2);
      grupo.add(logo);
      const frente=paredConPuerta(grupo,{x:extremoFachada,z,largo:fondo,baseY:CONFIG.baseY,
        alto:h,espesor:espesorFrente,rotacion:Math.PI/2,puertaCentro:z-ejeEscalera,colorMuro:'#40444c',
        colorMarco:'#102650',colorPuerta:'#102650',interactiva:true});
      frente.name='Acceso frontal del Tópico junto a Admisión';
      const hojaFrontal=frente.children.find(o=>o.userData.puertaInteractiva);
      hojaFrontal.userData.anguloAbierto=-Math.PI/2;
      const hueco=crearEscaleraTopico(grupo,caraInterior,ejeEscalera);
      const caraExteriorEste=extremoFachada+espesor/2;
      const caraExteriorOeste=extremoFondo-espesor/2;
      const frenteLosa=CONFIG.fondoCampus/2-torre.z-espesorMuroFrontalA/2+.04;
      const xTabiqueDoble=hueco.perfilPared[1][0]+1,ultimaDivision=-27.65;
      // Desde A-200, los pisos de las aulas delimitan el acabado visible del pasillo.
      const losaA=crearLosaSegundo(segundoA,torre,[
        [bordeOesteLosa,caraExteriorOeste,-d/2,hueco.caraEscalera],
        [bordeOesteLosa,caraExteriorOeste,hueco.caraEscalera,d/2,acabadoFranjasElevadores],
        [caraExteriorOeste,caraExteriorEste,-d/2,caraInteriorLateral],
        [caraExteriorOeste,hueco.oeste,caraInteriorLateral,hueco.caraEscalera],
        [caraExteriorOeste,hueco.oeste,hueco.caraEscalera,hueco.sur,acabadoFranjasElevadores],
        [caraExteriorOeste,xTabiqueDoble,hueco.sur,ultimaDivision,acabadoFranjasElevadores],
        [xTabiqueDoble,caraExteriorEste,hueco.sur,ultimaDivision],
        [caraExteriorOeste,caraExteriorEste,ultimaDivision,frenteLosa,acabadoFranjasElevadores]
      ]);
      // Las aulas y el pasadizo forman la cara superior. La fachada cierra el canto frontal.
      const losaAulas=losaA.children.at(-1);
      losaAulas.geometry.groups=losaAulas.geometry.groups.filter(g=>g.materialIndex!==2&&g.materialIndex!==4);
      const fondoCierreEscalera=hueco.bordeRetorno-caraInteriorLateral;
      const materialCierre=Array(6).fill(acabadoParedEscalera);
      materialCierre[2]=hueco.piedra;
      bloque(segundoA,{x:(hueco.oeste+caraInterior)/2,z:(caraInteriorLateral+hueco.bordeRetorno)/2,
        y:cotaPiso(2)-entrepisoA/2,ancho:caraInterior-hueco.oeste,
        fondo:fondoCierreEscalera,alto:entrepisoA,material:materialCierre})
        .name='Cierre lateral del descanso del Tópico';
      const ejeDivisionConferencias=4.5,espesorPared=.2;
      const inicioPared=ejeDivisionConferencias-espesorPared/2;
      const tabique={y:cotaPiso(2)+h/2,alto:h,color:'#e5e8ed'};
      const bordePosteriorLosa=-d/2;
      bloque(segundoA,{...tabique,x:hueco.oeste-grosorLateralTopico/2,
        z:(bordePosteriorLosa+hueco.caraEscalera)/2,ancho:grosorLateralTopico,
        fondo:hueco.caraEscalera-bordePosteriorLosa})
        .name='Pared gruesa junto al descanso superior del Tópico';
      const caraDescanso=hueco.oeste-grosorLateralTopico;
      crearParedAdmision(segundoA,hueco,caraDescanso,caraExteriorEste,espesorPared,h,tabique.color);
      const cantoOeste=Array(6).fill(new THREE.MeshStandardMaterial({color:tabique.color,roughness:.84}));
      cantoOeste[1]=grisFachada;
      cantoOeste[2]=grisFachada;
      const cantoPosterior=cantoOeste.slice();
      cantoPosterior[5]=grisFachada;
      losaA.children[0].material[5]=grisFachada;
      for(const [inicio,fin,material] of [[bordeOesteLosa,caraExteriorOeste,cantoPosterior],
        [caraExteriorOeste,caraDescanso,cantoOeste[0]]]){
        bloque(segundoA,{...tabique,x:(inicio+fin)/2,z:bordePosteriorLosa+espesorPared/2,
          ancho:fin-inicio,fondo:espesorPared,material}).name='Pared posterior junto al jardín del Tópico';
      }
      const interiorPosterior=bordePosteriorLosa+espesorPared;
      const ejeOeste=bordeOesteLosa+espesorPared/2;
      const ejeCentral=(bordeOesteLosa+espesorPared+caraDescanso)/2;
      for(const [inicio,fin,fraccion,nombre] of [
        [bordeOesteLosa,ejeCentral,.40,'Acceso al ambiente oeste junto al jardín'],
        [ejeCentral,caraDescanso,.75,'Acceso al ambiente junto al descanso']
      ]){
        const largo=fin-inicio;
        const acceso=paredConPuerta(segundoA,{x:(inicio+fin)/2,z:hueco.caraEscalera+espesorPared/2,
          largo,puertaCentro:(fraccion-.5)*largo,baseY:cotaPiso(2),alto:h,espesor:espesorPared,
          anchoPuerta:1.3,altoPuerta:2.35,colorMuro:tabique.color,
          colorMarco:'#102650',colorPuerta:'#102650',interactiva:true});
        acceso.name=nombre;
        if(inicio===bordeOesteLosa){
          const lateral=acceso.children.find(pieza=>pieza.isMesh&&
            Math.abs(pieza.position.x-pieza.geometry.parameters.width/2+largo/2)<.00001);
          const caras=Array(6).fill(lateral.material);
          caras[1]=grisFachada;
          lateral.material=caras;
        }
      }
      for(const [eje,nombre] of [[ejeOeste,'Pared oeste junto al jardín del Tópico'],
        [ejeCentral,'División central junto al jardín del Tópico']]){
        const pared=bloque(segundoA,{...tabique,x:eje,z:(interiorPosterior+hueco.caraEscalera)/2,
          ancho:espesorPared,fondo:hueco.caraEscalera-interiorPosterior});
        pared.name=nombre;
        if(eje===ejeOeste)pared.material=cantoOeste;
      }
      const desdeTabique=caraExteriorOeste+espesorPared;
      const ejeDivisionCentral=20;
      const ejeTabiqueCorto=desdeTabique+1.2,mitadEspesor=espesorPared/2;
      const extremoFrontal=23.2,extremoPosterior=17;
      const murosEscalonados=new THREE.Group();
      murosEscalonados.name='Tabiques con entrantes del pasadizo';
      segundoA.add(murosEscalonados);
      function accesoAzul(xMuro,desde,hasta,zPuerta,padre=murosEscalonados,anchoPuerta=1.3){
        const centro=(desde+hasta)/2;
        const pared=paredConPuerta(padre,{x:xMuro,z:centro,largo:hasta-desde,rotacion:-Math.PI/2,
          baseY:cotaPiso(2),alto:h,espesor:espesorPared,puertaCentro:zPuerta-centro,
          anchoPuerta,altoPuerta:2.35,colorMuro:tabique.color,colorMarco:'#24477d',colorPuerta:'#104da5',
          manijaPalanca:true,visorVertical:true,interactiva:true});
        pared.name='Acceso al segundo piso de Torre A desde el pasillo';
        const hoja=pared.children.find(o=>o.userData.puertaInteractiva);
        hoja.name='Puerta azul con visor del segundo piso de Torre A';
        // La compactación desplaza la bisagra y las jambas; ajusta la hoja al vano final.
        const centroZ=torre.z+zPuerta,xMundo=torre.x+xMuro;
        hoja.scale.x=(ajustarZ(centroZ+anchoPuerta/2,xMundo)-ajustarZ(centroZ-anchoPuerta/2,xMundo))/anchoPuerta;
        return pared;
      }
      const xMuroPasillo=caraExteriorOeste+mitadEspesor,finTramoPosterior=extremoPosterior+mitadEspesor;
      bloque(murosEscalonados,{...tabique,x:xMuroPasillo,z:(inicioPared+finTramoPosterior)/2,
        ancho:espesorPared,fondo:finTramoPosterior-inicioPared}).name='Pared del segundo piso junto al pasillo de Torre A';
      accesoAzul(xMuroPasillo,extremoFrontal-mitadEspesor,d/2,32,segundoA);
      const remateFrontal=bloque(segundoA,{...tabique,x:xMuroPasillo,z:(d/2+frenteLosa)/2,
        ancho:espesorPared,fondo:frenteLosa-d/2});
      remateFrontal.name='Remate frontal junto al pasadizo';
      const interior=remateFrontal.material;
      // El remate existente completa el tramo entre d/2 y el frente de la losa.
      const anchoInterior=caraExteriorEste-desdeTabique;
      remateFrontal.material=[interior,grisFachada,interior,interior,interior,interior];
      const divisionFrontal=28.5;
      for(const ejeZ of [divisionFrontal,ejeDivisionCentral,ejeDivisionConferencias]){
        const inicio=ejeZ===ejeDivisionCentral?ejeTabiqueCorto-mitadEspesor:desdeTabique;
        bloque(murosEscalonados,{...tabique,x:(inicio+caraExteriorEste)/2,z:ejeZ,
          ancho:caraExteriorEste-inicio,fondo:espesorPared}).name='Pared transversal del segundo piso de Torre A';
      }
      accesoAzul(ejeTabiqueCorto,extremoPosterior+mitadEspesor,ejeDivisionCentral-mitadEspesor,18.65);
      accesoAzul(ejeTabiqueCorto,ejeDivisionCentral+mitadEspesor,extremoFrontal-mitadEspesor,21.4);
      const finRemate=ejeTabiqueCorto+mitadEspesor;
      for(const ejeZ of [extremoFrontal,extremoPosterior]){
        bloque(murosEscalonados,{...tabique,x:(desdeTabique+finRemate)/2,z:ejeZ,
          ancho:finRemate-desdeTabique,fondo:espesorPared}).name='Remate del tabique corto de Torre A';
      }
      const ejeInterior=xMuroPasillo+2,ejeSaliente=ejeInterior-1.3;
      const quiebre=-.9,primeraDivision=-13,segundaDivision=-19.9;
      const caraAdmision=hueco.caraEscalera+espesorPared;
      const caraAula200=ultimaDivision-mitadEspesor;
      crearAccesoDobleAdmision(segundoA,xTabiqueDoble,caraAdmision,caraAula200,h,espesorPared,tabique.color);
      function longitudinal(ejeX,desde,hasta){
        bloque(murosEscalonados,{...tabique,x:ejeX,z:(desde+hasta)/2,ancho:espesorPared,
          fondo:hasta-desde}).name='Pared longitudinal junto a las divisiones de Torre A';
      }
      function transversal(ejeZ,desde,hasta){
        bloque(murosEscalonados,{...tabique,x:(desde+hasta)/2,z:ejeZ,ancho:hasta-desde,
          fondo:espesorPared}).name='División del segundo piso de Torre A';
      }
      accesoAzul(ejeInterior,quiebre-mitadEspesor,ejeDivisionConferencias-mitadEspesor,.9);
      transversal(quiebre,xMuroPasillo+mitadEspesor,ejeInterior-mitadEspesor);
      longitudinal(xMuroPasillo,primeraDivision-mitadEspesor,quiebre+mitadEspesor);
      transversal(primeraDivision,xMuroPasillo+mitadEspesor,caraExteriorEste);
      const inicioSaliente=-24.75,finSaliente=-17.15;
      const zPuertaEsquina=-26.2,zPuertaPosterior=-14.8;
      accesoAzul(ejeInterior,ultimaDivision-mitadEspesor,inicioSaliente-mitadEspesor,zPuertaEsquina);
      longitudinal(ejeInterior,inicioSaliente-mitadEspesor,finSaliente+mitadEspesor);
      accesoAzul(ejeInterior,finSaliente+mitadEspesor,primeraDivision-mitadEspesor,zPuertaPosterior);
      for(const ejeZ of [segundaDivision,ultimaDivision]){
        transversal(ejeZ,ejeInterior+mitadEspesor,caraExteriorEste);
      }
      bloque(murosEscalonados,{...tabique,x:(ejeSaliente+ejeInterior)/2-mitadEspesor,
        z:(inicioSaliente+finSaliente)/2,ancho:ejeInterior-ejeSaliente,
        fondo:finSaliente-inicioSaliente+espesorPared}).name='Saliente macizo junto a Tópico';
      const inicioRetorno=ejeInterior-mitadEspesor;
      bloque(muroCuarto,{...tabique,x:(inicioRetorno+xTabiqueDoble)/2,z:ultimaDivision,
        ancho:xTabiqueDoble-inicioRetorno,fondo:espesorPared}).name='Retorno del muro del pasadizo';
      // Ejes locales de las cuatro marcas, desde el retorno hasta el frente.
      const cortesCuarto=[ultimaDivision,-17.5,-4.1,9.25,25,frenteLosa];
      const anchoAula=caraExteriorEste-desdeTabique,centroAula=(desdeTabique+caraExteriorEste)/2;
      const cierreIntermedio=-8.2,cierreFinal=-9.9;
      for(const ejeZ of cortesCuarto.slice(1,-1)){
        const inicioMuro=ejeZ===cortesCuarto[2]?ejeInterior-mitadEspesor:desdeTabique;
        bloque(muroCuarto,{...tabique,x:(inicioMuro+caraExteriorEste)/2,z:ejeZ,ancho:caraExteriorEste-inicioMuro,fondo:espesorPared})
          .name='Pared blanca transversal del cuarto piso';
      }
      // Cada L parte de una división y vuelve hasta la cara interior del pasadizo.
      // Dos laterales y un fondo que se une a las caras de la división existente.
      const ejeDivisionSexto=cortesCuarto[3];
      const lateralesSexto=[ejeDivisionSexto-1.55,ejeDivisionSexto+1.9];
      const profundidad=ejeInterior-desdeTabique-mitadEspesor;
      for(const ejeZ of lateralesSexto){
        bloque(tabiquesSexto,{...tabique,x:desdeTabique+profundidad/2,z:ejeZ,
          ancho:profundidad,fondo:espesorPared});
      }
      for(const [desde,hasta] of [
        [lateralesSexto[0]-mitadEspesor,ejeDivisionSexto-mitadEspesor],
        [ejeDivisionSexto+mitadEspesor,lateralesSexto[1]+mitadEspesor]
      ]){
        bloque(tabiquesSexto,{...tabique,x:ejeInterior,z:(desde+hasta)/2,
          ancho:espesorPared,fondo:hasta-desde});
      }
      const anchoRetorno=ejeInterior-desdeTabique;
      const retornosCuarto=[
        {division:cortesCuarto[4],giro:21.8,zPuerta:23.2},
        {division:cortesCuarto[2],giro:1.2,zPuerta:-.8},
        {division:cortesCuarto[1],giro:zPuertaPosterior+1,zPuerta:-16.65},
        {division:ultimaDivision,giro:ultimaDivision+3.2,zPuerta:zPuertaEsquina}
      ];
      // Se abre el lado del pasadizo en los cuatro retornos.
      const [frontal,central,posterior,esquina]=retornosCuarto;
      // Prolongación junto al hueco que desemboca en el puente posterior.
      const inicioJuntoAlPuente=esquina.giro+mitadEspesor;
      const giroJuntoAlPuente=esquina.giro+3.6;
      const finJuntoAlPuente=giroJuntoAlPuente+mitadEspesor;
      bloque(cierreQuinto,{...tabique,x:ejeInterior,z:(inicioJuntoAlPuente+finJuntoAlPuente)/2,
        ancho:espesorPared,fondo:finJuntoAlPuente-inicioJuntoAlPuente}).name='Pared junto al hueco del puente posterior';
      const largoHastaPasadizo=anchoRetorno-mitadEspesor;
      // La división del séptimo llega al centro del entrante, a ras de su cara interior.
      const centroDivisionSeptimo=frontal.zPuerta;
      const inicioEntrante=centroDivisionSeptimo-2.8,finEntrante=centroDivisionSeptimo+3.2;
      const huecoJardin=[posterior.division,posterior.giro+1.2],huecoPuente=[central.giro,7.4];
      const aberturas=[[ultimaDivision,esquina.giro],huecoJardin,huecoPuente,[inicioEntrante,finEntrante]];
      // La losa de debajo ya tiene el material del pasadizo.
      function geometriaSueloConEntrantes(tramos){
        const borde=new THREE.Shape();
        borde.moveTo(caraExteriorEste,-ultimaDivision);
        if(!tramos.length)borde.lineTo(desdeTabique,-ultimaDivision);
        for(const [inicio,fin] of tramos){
          if(inicio>ultimaDivision)borde.lineTo(desdeTabique,-inicio);
          borde.lineTo(ejeInterior,-inicio);
          borde.lineTo(ejeInterior,-fin);
          borde.lineTo(desdeTabique,-fin);
        }
        borde.lineTo(desdeTabique,-frenteLosa);
        borde.lineTo(caraExteriorEste,-frenteLosa);
        borde.closePath();
        return new THREE.ShapeGeometry(borde).rotateX(-Math.PI/2);
      }
      const sueloAbierto=new THREE.Mesh(geometriaSueloConEntrantes(aberturas),new THREE.MeshStandardMaterial({color:'#c7c5be',roughness:.88,polygonOffset:true,
          polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
      sueloAbierto.position.y=cotaPiso(2);
      sueloAbierto.name='Espacio abierto de Torre A';
      sueloAbierto.receiveShadow=true;
      sueloAbierto.userData={sinColision:true,info:{id:'a-planta-abierta-7',nombre:sueloAbierto.name,
        torre:'A',tipo:'Séptimo piso',descripcion:'Espacio abierto junto al pasadizo de la Torre A.'}};
      plantaAbierta.add(sueloAbierto);
      const entrantesOctavo=[[21.6,25.6],[2.1,6.7],[-16.6,-12.1],[ultimaDivision,ultimaDivision+4.3]];
      const sueloOctavo=sueloAbierto.clone();
      sueloOctavo.geometry=geometriaSueloConEntrantes([...entrantesOctavo].reverse());
      plantaOctava.add(sueloOctavo);
      let finMuroOctavo=d/2;
      for(const [division,retorno] of entrantesOctavo){
        const inicioMuro=retorno-mitadEspesor;
        bloque(plantaOctava,{...tabique,x:xMuroPasillo,z:(inicioMuro+finMuroOctavo)/2,
          ancho:espesorPared,fondo:finMuroOctavo-inicioMuro}).name='Muro recto junto al pasadizo del octavo piso';
        finMuroOctavo=division+mitadEspesor;
        if(division!==ultimaDivision){
          bloque(plantaOctava,{...tabique,x:(desdeTabique+caraExteriorEste)/2,z:division,
            ancho:anchoInterior,fondo:espesorPared}).name='Division transversal del octavo piso';
        }
        const zPuerta=(division+retorno)/2+mitadEspesor-1;
        const zGlobal=torre.z+zPuerta,xGlobal=torre.x+ejeInterior;
        const escala=ajustarZ(zGlobal+.5,xGlobal)-ajustarZ(zGlobal-.5,xGlobal);
        const acceso=accesoAzul(ejeInterior,division+mitadEspesor,retorno+mitadEspesor,
          zPuerta,plantaOctava,1.3/escala);
        acceso.name='Acceso al octavo piso de Torre A desde el pasillo';
        acceso.children.find(o=>o.userData.puertaInteractiva).name='Puerta azul con visor del octavo piso de Torre A';
        bloque(plantaOctava,{...tabique,x:desdeTabique+largoHastaPasadizo/2,z:retorno,
          ancho:largoHastaPasadizo,fondo:espesorPared}).name='Retorno del entrante del octavo piso';
      }
      const inicioRetornoEsquina=ejeInterior-mitadEspesor,finRetornoEsquina=desdeTabique+anchoInterior*.85;
      bloque(plantaOctava,{...tabique,x:(inicioRetornoEsquina+finRetornoEsquina)/2,z:ultimaDivision,
        ancho:finRetornoEsquina-inicioRetornoEsquina,fondo:espesorPared}).name='Retorno del muro del octavo piso';
      const aberturasDecimo=[];
      let finMuroDecimo=d/2;
      for(const [z,remates] of [[23.5,[28]],[3,[7]],[-14.5,[-10.5,-17.8]],[ultimaDivision,[ultimaDivision+4.3]]]){
        const inicioHueco=Math.min(z,...remates),finHueco=Math.max(z,...remates);
        aberturasDecimo.unshift([inicioHueco,finHueco]);
        const inicioMuro=finHueco-mitadEspesor;
        bloque(plantaDecima,{...tabique,x:xMuroPasillo,z:(inicioMuro+finMuroDecimo)/2,
          ancho:espesorPared,fondo:finMuroDecimo-inicioMuro}).name='Muro junto al pasadizo del décimo piso';
        finMuroDecimo=inicioHueco+mitadEspesor;
        if(z!==ultimaDivision){
          const inicioDivision=remates.length===2?ejeInterior-mitadEspesor:desdeTabique;
          bloque(plantaDecima,{...tabique,x:(inicioDivision+caraExteriorEste)/2,z,
            ancho:caraExteriorEste-inicioDivision,fondo:espesorPared}).name='División transversal del décimo piso';
        }
        for(const remate of remates){
          const lado=Math.sign(remate-z);
          const desde=Math.min(z,remate)+lado*mitadEspesor,hasta=Math.max(z,remate)+lado*mitadEspesor;
          let zPuerta=(desde+hasta)/2;
          if(z===ultimaDivision)zPuerta-=.65;
          else if(remates.length===1||lado>0)zPuerta-=1;
          const zGlobal=torre.z+zPuerta,xGlobal=torre.x+ejeInterior;
          const escala=ajustarZ(zGlobal+.5,xGlobal)-ajustarZ(zGlobal-.5,xGlobal);
          const acceso=accesoAzul(ejeInterior,desde,hasta,zPuerta,plantaDecima,1.3/escala);
          acceso.name='Acceso al décimo piso de Torre A desde el pasillo';
          acceso.children.find(o=>o.userData.puertaInteractiva).name='Puerta azul con visor del décimo piso de Torre A';
          bloque(plantaDecima,{...tabique,x:desdeTabique+largoHastaPasadizo/2,z:remate,
            ancho:largoHastaPasadizo,fondo:espesorPared}).name='Retorno del entrante del décimo piso';
        }
      }
      // Continúa el revestimiento interior hasta el remate del último nivel.
      bloque(plantaOnce,{x:(hueco.oeste+caraInterior)/2,z:(caraInteriorLateral+hueco.bordeRetorno)/2,
        y:cotaPiso(2)+(h-hueco.espesorLosa)/2,ancho:caraInterior-hueco.oeste,
        fondo:fondoCierreEscalera,alto:h-hueco.espesorLosa,material:acabadoParedEscalera})
        .name='Cierre blanco bajo el remate de la escalera';
      const caraMuroPosterior=inicioMuro+espesor;
      const fondoRemateEscalera=hueco.bordeRetorno-caraMuroPosterior;
      bloque(plantaOnce,{x:(hueco.oeste+caraInterior)/2,z:caraMuroPosterior+fondoRemateEscalera/2,
        y:cotaPiso(2)+h-hueco.espesorLosa/2,ancho:caraInterior-hueco.oeste,
        fondo:fondoRemateEscalera,alto:hueco.espesorLosa,material:materialCierre})
        .name='Remate superior entre la escalera y el muro posterior';
      const espesorTecho=.18;
      bloque(plantaOnce,{x:(bordeOesteLosa+caraInterior)/2,z:(caraMuroPosterior+caraAdmision)/2,
        y:cotaPiso(2)+h+espesorTecho/2,ancho:caraInterior-bordeOesteLosa,
        fondo:caraAdmision-caraMuroPosterior,alto:espesorTecho,color:'#ffffff'})
        .name='Techo blanco de la escalera y los dos ambientes posteriores de Torre A';
      const sueloOnce=sueloAbierto.clone();
      sueloOnce.material=pisoBlancoOnce;
      sueloOnce.geometry=geometriaSueloConEntrantes([]);
      plantaOnce.add(sueloOnce);
      const altoPretil=1.5,espesorPretil=1;
      bloque(plantaOnce,{x:caraExteriorEste-espesorPretil/2,y:cotaPiso(2)+altoPretil/2,
        z:(hueco.sur+frenteLosa)/2,ancho:espesorPretil,alto:altoPretil,
        fondo:frenteLosa-hueco.sur,material:grisFachada}).name='Pretil lateral del piso 11';
      const ejePretil=caraExteriorEste-espesorPretil/2;
      const altoViga=espesorPretil;
      const subidaViga=(w/2-bordeOesteLosa)*desnivelRemateFrontalA;
      const altoColumna=h+subidaViga-altoPretil-altoViga;
      const medirPretil=medirPaneles(torre,ejePretil,bordePosteriorLosa,-Math.PI/2);
      const largoPretil=(ajustarZ(torre.z+frenteLosa,torre.x+ejePretil)
        -ajustarZ(torre.z+bordePosteriorLosa,torre.x+ejePretil))*CONFIG.escalaLongitudinalCampus;
      const fondoColumna=espesorPretil/CONFIG.escalaLongitudinalCampus;
      const caraInteriorFrontal=CONFIG.fondoCampus/2-torre.z-espesorMuroFrontalA/2;
      const seccionViga={y:cotaPiso(2)+h-altoViga/2,z:(bordePosteriorLosa+caraInteriorFrontal)/2,
        ancho:espesorPretil,alto:altoViga,fondo:caraInteriorFrontal-bordePosteriorLosa,material:grisFachada};
      bloque(plantaOnce,{...seccionViga,x:ejePretil,y:seccionViga.y+subidaViga,z:(hueco.sur+caraInteriorFrontal)/2,
        fondo:caraInteriorFrontal-hueco.sur}).name='Viga sobre las columnas del piso 11';
      bloque(plantaOnce,{...seccionViga,x:bordeOesteLosa+espesorPretil/2}).name='Viga delantera del piso 11';
      const centrosColumnas=[caraInteriorFrontal-fondoColumna/2,...[.63,.50].map(fraccion=>
        bordePosteriorLosa+medirPretil(0,frenteLosa-bordePosteriorLosa,largoPretil*fraccion))];
      for(const z of centrosColumnas){
        const columna=bloque(plantaOnce,{x:ejePretil,y:cotaPiso(2)+altoPretil+altoColumna/2,z,
          ancho:espesorPretil,alto:altoColumna,fondo:fondoColumna,material:grisFachada});
        columna.name='Columna sobre el pretil del piso 11';
        columna.userData.conservarForma=true;
      }
      const sueloDecimo=sueloAbierto.clone();
      sueloDecimo.geometry=geometriaSueloConEntrantes(aberturasDecimo);
      plantaDecima.add(sueloDecimo);
      bloque(plantaDecima,{...tabique,x:(inicioRetornoEsquina+finRetornoEsquina)/2,z:ultimaDivision,
        ancho:finRetornoEsquina-inicioRetornoEsquina,fondo:espesorPared}).name='Retorno del muro del décimo piso';
      for(const [i,[,fin]] of aberturas.entries()){
        const desde=fin-mitadEspesor,hasta=aberturas[i+1]?aberturas[i+1][0]+mitadEspesor:d/2;
        if(fin===finEntrante){
          accesoAzul(xMuroPasillo,desde,hasta,32,plantaAbierta);
          continue;
        }
        bloque(plantaAbierta,{...tabique,x:xMuroPasillo,z:(desde+hasta)/2,
          ancho:espesorPared,fondo:hasta-desde}).name='Muro recto del séptimo piso';
      }
      const caraInteriorEntrante=ejeInterior+mitadEspesor;
      const centroHuecoPuente=(huecoPuente[0]+huecoPuente[1])/2;
      const centroHuecoJardin=(huecoJardin[0]+huecoJardin[1])/2;
      for(const z of [centroDivisionSeptimo,centroHuecoPuente,centroHuecoJardin]){
        bloque(plantaAbierta,{...tabique,x:(caraInteriorEntrante+caraExteriorEste)/2,z,
          ancho:caraExteriorEste-caraInteriorEntrante,fondo:espesorPared}).name='División transversal del séptimo piso';
      }
      // El segundo conjunto queda frente a la llegada del puente de los elevadores.
      for(const [inicio,fin] of [[inicioEntrante,finEntrante],huecoPuente,huecoJardin]){
        const division=inicio===inicioEntrante?centroDivisionSeptimo:(inicio+fin)/2;
        for(const [desde,hasta] of [[inicio,division],[division,fin]]){
          const zPuerta=(desde+hasta)/2,zGlobal=torre.z+zPuerta,xGlobal=torre.x+ejeInterior;
          const escala=ajustarZ(zGlobal+.5,xGlobal)-ajustarZ(zGlobal-.5,xGlobal);
          accesoAzul(ejeInterior,desde-(desde===inicio?mitadEspesor:0),
            hasta+(hasta===fin?mitadEspesor:0),zPuerta,plantaAbierta,1.3/escala);
        }
        for(const z of [inicio,fin]){
          bloque(plantaAbierta,{...tabique,x:desdeTabique+largoHastaPasadizo/2,z,
            ancho:largoHastaPasadizo,fondo:espesorPared}).name='Retorno del entrante del séptimo piso';
        }
      }
      // El muro transversal termina en el plano de la puerta y deja libre el paso lateral.
      bloque(plantaAbierta,{...tabique,x:(inicioRetornoEsquina+finRetornoEsquina)/2,z:ultimaDivision,
        ancho:finRetornoEsquina-inicioRetornoEsquina,fondo:espesorPared}).name='Retorno del muro del séptimo piso';
      accesoAzul(ejeInterior,ultimaDivision+mitadEspesor,esquina.giro+mitadEspesor,
        esquina.zPuerta,plantaAbierta);
      bloque(plantaAbierta,{...tabique,x:desdeTabique+largoHastaPasadizo/2,z:esquina.giro,
        ancho:largoHastaPasadizo,fondo:espesorPared}).name='Retorno de la esquina del séptimo piso';
      bloque(cierreQuinto,{...tabique,x:desdeTabique+largoHastaPasadizo/2,z:giroJuntoAlPuente,
        ancho:largoHastaPasadizo,fondo:espesorPared}).name='Retorno hacia el pasadizo del puente posterior';
      const finTransversal=ejeInterior-mitadEspesor;
      bloque(cierreQuinto,{...tabique,x:(desdeTabique+finTransversal)/2,z:central.division,
        ancho:finTransversal-desdeTabique,fondo:espesorPared});
      const inicioCierre=cierreIntermedio+mitadEspesor,finCierre=central.division+mitadEspesor;
      bloque(cierreQuinto,{...tabique,x:xMuroPasillo,z:(inicioCierre+finCierre)/2,
        ancho:espesorPared,fondo:finCierre-inicioCierre});
      for(const [desde,hasta] of [
        [esquina.giro-mitadEspesor,posterior.division+mitadEspesor],
        [posterior.giro-mitadEspesor,cierreIntermedio+mitadEspesor],
        [central.giro-mitadEspesor,frontal.giro+mitadEspesor]
      ]){
        bloque(muroCuarto,{...tabique,x:xMuroPasillo,z:(desde+hasta)/2,
          ancho:espesorPared,fondo:hasta-desde}).name='Muro recto junto al pasadizo';
      }
      accesoAzul(xMuroPasillo,frontal.division-mitadEspesor,d/2,32,muroCuarto);
      for(const {division,giro,zPuerta} of retornosCuarto){
        const sentido=Math.sign(giro-division);
        const inicio=division+sentido*mitadEspesor,fin=giro+sentido*mitadEspesor;
        const centroZ=(inicio+fin)/2;
        if(zPuerta!==undefined){
          if(division===posterior.division){
            // El hueco cae en la franja que cambia de escala. Conserva el marco
            // y la hoja juntos y ajusta los paños laterales hasta sus jambas.
            const centro=torre.z+zPuerta,xGlobal=torre.x+ejeInterior;
            const escalaZ=ajustarZ(centro+.5,xGlobal)-ajustarZ(centro-.5,xGlobal);
            const mitadMarco=.75;
            const acceso=accesoAzul(ejeInterior,zPuerta-mitadMarco,zPuerta+mitadMarco,zPuerta,muroCuarto);
            acceso.userData.conservarForma=true;
            acceso.children.find(o=>o.userData.puertaInteractiva).scale.x=1;
            for(const [a,b] of [[inicio,zPuerta-mitadMarco/escalaZ],[zPuerta+mitadMarco/escalaZ,fin]]){
              bloque(muroCuarto,{...tabique,x:ejeInterior,z:(a+b)/2,ancho:espesorPared,fondo:b-a});
            }
          }else{
            accesoAzul(ejeInterior,Math.min(inicio,fin),Math.max(inicio,fin),zPuerta,muroCuarto);
          }
        }else{
          bloque(muroCuarto,{...tabique,x:ejeInterior,z:centroZ,
            ancho:espesorPared,fondo:Math.abs(fin-inicio)}).name='Tabique en L del cuarto piso';
        }
        const largo=anchoRetorno-mitadEspesor;
        bloque(muroCuarto,{...tabique,x:desdeTabique+largo/2,z:giro,
          ancho:largo,fondo:espesorPared}).name='Cierre en L hacia el pasadizo';
      }
      // Dos recintos contiguos al otro lado de la división del retorno central.
      const inicioLateral=cierreFinal-mitadEspesor,finLateralRecintos=central.division-mitadEspesor;
      bloque(muroCuarto,{...tabique,x:ejeInterior,z:(inicioLateral+finLateralRecintos)/2,
        ancho:espesorPared,fondo:finLateralRecintos-inicioLateral}).name='Lateral de los dos recintos del cuarto piso';
      const largoCierre=anchoRetorno-mitadEspesor;
      for(const ejeZ of [cierreIntermedio,cierreFinal]){
        bloque(muroCuarto,{...tabique,x:desdeTabique+largoCierre/2,z:ejeZ,
          ancho:largoCierre,fondo:espesorPared}).name='Cierre transversal de los dos recintos';
      }
      // Recortar el acabado claro deja a la vista la misma losa oscura del pasadizo.
      const huecosPasadizo=[
        [esquina.division,esquina.giro],[posterior.division,posterior.giro],
        [cierreIntermedio,central.giro],[frontal.giro,frontal.division]
      ];
      for(let i=0;i<cortesCuarto.length-1;i++){
        const desde=cortesCuarto[i],hasta=cortesCuarto[i+1],centroZ=(desde+hasta)/2;
        const borde=new THREE.Shape();
        borde.moveTo(caraExteriorEste,-desde);
        let z=desde;
        for(const [inicio,fin] of huecosPasadizo){
          const a=Math.max(inicio,desde),b=Math.min(fin,hasta);
          if(b<=a)continue;
          if(a>z){
            borde.lineTo(desdeTabique,-z);
            borde.lineTo(desdeTabique,-a);
          }
          borde.lineTo(ejeInterior,-a);
          borde.lineTo(ejeInterior,-b);
          z=b;
        }
        if(z<hasta){
          borde.lineTo(desdeTabique,-z);
          borde.lineTo(desdeTabique,-hasta);
        }
        borde.lineTo(caraExteriorEste,-hasta);
        borde.closePath();
        suelosCuarto.set('A-20'+i,new THREE.ShapeGeometry(borde).rotateX(-Math.PI/2));
        for(const numero of [4,5,6]){
          const nombre=`A-${numero}0${i}`;
          const rotulo=etiqueta(capaEtiquetas,nombre,torre.x+centroAula,cotaPiso(2)+(numero-2)*entrepisoA+.15,torre.z+centroZ);
          rotulo.userData.ambiente=nombre.toLowerCase();
        }
      }
      // El mismo contorno delimita ambos acabados, hasta la cara exterior de la losa.
      function registrarPasadizo(geometria){
        const puntos=geometria.parameters.shapes.getPoints().map(p=>
          new THREE.Vector2(p.x===caraExteriorEste?caraExteriorOeste:p.x,p.y));
        suelosPasadizo.set(geometria,new THREE.ShapeGeometry(new THREE.Shape(puntos)).rotateX(-Math.PI/2));
      }
      for(const geometria of [...suelosCuarto.values(),sueloAbierto.geometry,sueloOctavo.geometry,sueloDecimo.geometry,sueloOnce.geometry]){
        registrarPasadizo(geometria);
      }
      // El borde oeste de cada aula sigue los entrantes de la pared del pasillo.
      const aulas=[
        ['A-200',ultimaDivision,segundaDivision,[[ultimaDivision,ejeInterior]]],
        ['A-201',segundaDivision,primeraDivision,[[segundaDivision,ejeInterior]]],
        ['A-202',primeraDivision,ejeDivisionConferencias,[[primeraDivision,xMuroPasillo],[quiebre,ejeInterior]]],
        ['A-203',ejeDivisionConferencias,ejeDivisionCentral,[[ejeDivisionConferencias,xMuroPasillo],[extremoPosterior,ejeTabiqueCorto]]],
        ['A-204',ejeDivisionCentral,divisionFrontal,[[ejeDivisionCentral,ejeTabiqueCorto],[extremoFrontal,xMuroPasillo]]],
        ['A-205',divisionFrontal,frenteLosa,[[divisionFrontal,xMuroPasillo]]]
      ];
      for(const [nombre,desde,hasta,borde] of aulas){
        const forma=new THREE.Shape();
        forma.moveTo(caraExteriorEste,-desde);
        for(let i=0;i<borde.length;i++){
          const [inicio,oeste]=borde[i],fin=borde[i+1]?.[0]??hasta;
          forma.lineTo(oeste+mitadEspesor,-inicio);
          forma.lineTo(oeste+mitadEspesor,-fin);
        }
        forma.lineTo(caraExteriorEste,-hasta);
        forma.closePath();
        const sueloAula=new THREE.Mesh(new THREE.ShapeGeometry(forma).rotateX(-Math.PI/2),
          new THREE.MeshStandardMaterial({color:'#c7c5be',roughness:.88,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
        registrarPasadizo(sueloAula.geometry);
        sueloAula.position.y=cotaPiso(2);
        sueloAula.name=nombre;
        sueloAula.receiveShadow=true;
        sueloAula.userData.sinColision=true;
        const id=nombre.toLowerCase();
        sueloAula.userData.info={id,nombre,torre:torre.id,tipo:'Aula · Segundo piso',
          descripcion:`Aula ${nombre} del segundo piso de la Torre A.`};
        segundoA.add(sueloAula);
        objetosSeleccionables.push(sueloAula);
        const rotulo=etiqueta(capaEtiquetas,nombre,torre.x+(borde[0][1]+caraExteriorEste)/2,
          cotaPiso(2)+.15,torre.z+(desde+hasta)/2);
        rotulo.userData.ambiente=id;
        const nombreTercero=nombre.replace('A-2','A-3');
        const copia=etiqueta(capaEtiquetas,nombreTercero,rotulo.position.x,rotulo.position.y+entrepisoA,rotulo.position.z);
        copia.userData.ambiente=nombreTercero.toLowerCase();
      }
    }

    // Los dos lados de acceso de los elevadores se cierran con vidrio y puertas.
    for(const lado of ambiente.paredesVidrio||[]){
      if(lado==='este') paredVidrio(grupo,{x:x+ancho/2,z,largo:fondo,baseY:CONFIG.baseY,alto:h,rotacion:Math.PI/2});
      if(lado==='oeste') paredVidrio(grupo,{x:x-ancho/2,z,largo:fondo,baseY:CONFIG.baseY,alto:h,rotacion:-Math.PI/2});
      if(lado==='sur') paredVidrio(grupo,{x,z:z+fondo/2,largo:ancho,baseY:CONFIG.baseY,alto:h});
    }

    for(const lado of ambiente.paredesConPuertas||[]){
      if(lado==='este') paredConPuertas(grupo,{x:x+ancho/2,z,largo:fondo,baseY:CONFIG.baseY,alto:h,rotacion:Math.PI/2});
      if(lado==='oeste') paredConPuerta(grupo,{x:x-ancho/2,z,largo:fondo,baseY:CONFIG.baseY,alto:h,rotacion:-Math.PI/2,puertaCentro:fondo/2-2});
    }

    // Etiquetas livianas flotantes. Pueden ocultarse desde el panel lateral.
    for(const sector of sectores){
      if(sector.sinEtiqueta)continue;
      const etiquetas=etiqueta(capaEtiquetas,sector.nombre,torre.x+(sector.izq+sector.der)/2,CONFIG.baseY+.98,torre.z+(sector.z??z));
      etiquetas.userData.ambiente=sector.id;
    }
  }

  if(segundoA){
    for(const [numero,ordinal] of [[3,'tercer'],[4,'cuarto'],[5,'quinto'],[6,'sexto'],[7,'séptimo'],[8,'octavo'],[9,'noveno'],[10,'décimo'],[11,'undécimo']]){
      const origen=numero>=5&&numero!==7?grupo.getObjectByName(`Piso ${numero-1} - Torre A`):segundoA;
      const nivel=origen.clone();
      if(numero===11){
        nivel.getObjectByName('Vidriera exterior del décimo piso de Torre A').removeFromParent();
        nivel.getObjectByName('Remate frontal junto al pasadizo').removeFromParent();
        nivel.getObjectByName(plantaDecima.name).removeFromParent();
        nivel.children.find(o=>o.userData.accesoDobleAdmision).removeFromParent();
        const losa=nivel.getObjectByName('Losa del décimo piso de Torre A');
        for(const pieza of losa.children){
          pieza.material=pieza.material.slice();
          pieza.material[2]=pisoBlancoOnce;
        }
        nivel.add(plantaOnce);
      }
      if(numero===8){
        nivel.remove(nivel.getObjectByName(plantaAbierta.name));
        nivel.add(plantaOctava);
      }
      if(numero===10){
        nivel.remove(nivel.getObjectByName('Planta abierta del noveno piso'));
        nivel.add(plantaDecima);
      }
      if(numero===5)nivel.add(cierreQuinto);
      if(numero===6)nivel.add(tabiquesSexto);
      nivel.name=`Piso ${numero} - Torre A`;
      nivel.position.y=(numero-2)*entrepisoA;
      if(numero===4||numero===7){
        nivel.remove(nivel.getObjectByName('Tabiques con entrantes del pasadizo'));
        nivel.remove(nivel.getObjectByName('Acceso al segundo piso de Torre A desde el pasillo'));
        for(const objeto of [...nivel.children]){
          if(objeto.userData.info&&(numero===7||!suelosCuarto.has(objeto.name)))nivel.remove(objeto);
        }
        nivel.add(numero===7?plantaAbierta:muroCuarto);
      }
      nivel.traverse(objeto=>{
        if(numero===4&&suelosCuarto.has(objeto.name))objeto.geometry=suelosCuarto.get(objeto.name);
        objeto.name=objeto.name.replace(/\b(?:segundo|cuarto|quinto|sexto|séptimo|octavo|noveno|décimo) piso/,ordinal+' piso')
          .replace('A-'+(numero>=5?numero-1:2),'A-'+numero);
        if(objeto.userData.grupoPuertas)objeto.userData.grupoPuertas=objeto.parent.uuid;
        const info=objeto.userData.info;
        if(info&&numero>=7){
          info.id=`a-planta-abierta-${numero}`;
          info.tipo=ordinal[0].toUpperCase()+ordinal.slice(1)+' piso';
          objetosSeleccionables.push(objeto);
        }else if(info){
          info.nombre=objeto.name;
          info.id=objeto.name.toLowerCase();
          info.tipo=`Aula · ${ordinal[0].toUpperCase()+ordinal.slice(1)} piso`;
          info.descripcion=`Aula ${info.nombre} del ${ordinal} piso de la Torre A.`;
          objetosSeleccionables.push(objeto);
        }
      });
      grupo.add(nivel);
    }
    for(let numero=2;numero<=11;numero++){
      const nivel=grupo.getObjectByName(`Piso ${numero} - Torre A`);
      const aulas=[];
      nivel.traverse(o=>{if(suelosPasadizo.has(o.geometry))aulas.push(o);});
      for(const aula of aulas){
        const paso=new THREE.Mesh(suelosPasadizo.get(aula.geometry),numero===11?pisoBlancoOnce:acabadoFranjasElevadores);
        paso.name='Suelo del pasadizo junto a las aulas';
        paso.position.copy(aula.position);
        paso.receiveShadow=true;
        aula.parent.add(paso);
      }
    }
  }

  // Apariencia simplificada del uso en algunos espacios.
  if(torre.id==='C'){
    // Mesitas en cafetería, sin bloquear los pasillos.
    for(const dx of [-3.5,2.5]){
      for(const dz of [13.5,18.5]){
        bloque(grupo,{x:dx*factorX,y:CONFIG.baseY+.68,z:posicionZ(dz),ancho:1.8,alto:.10,fondo:1.25,color:'#b08a68'});
        bloque(grupo,{x:dx*factorX,y:CONFIG.baseY+.34,z:posicionZ(dz),ancho:.15,alto:.65,fondo:.15,color:'#6f7d83'});
      }
    }
  }
  etiqueta(capaEtiquetas,torre.nombre,torre.x,CONFIG.baseY+4.98,torre.z+torre.fondo/2-4,'tower',torre.id.toLowerCase());
  return grupo;
}

function crearCeramicaBlanca(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#c8c7c1';ctx.fillRect(0,0,128,128);
  ctx.fillStyle='#f8f8f5';ctx.fillRect(1,1,126,126);
  const mapa=new THREE.CanvasTexture(canvas);
  mapa.colorSpace=THREE.SRGBColorSpace;mapa.wrapS=mapa.wrapT=THREE.RepeatWrapping;
  mapa.repeat.set(6,6);mapa.anisotropy=8;
  const material=new THREE.MeshStandardMaterial({map:mapa,roughness:.36});
  material.userData.ceramica=true;
  return material;
}

function crearEscaleraTrasPuerta(padre,acceso,ancho,anchoEdificio){
  const escalera=new THREE.Group();
  escalera.name='Escalera interior de Torre B';
  escalera.rotation.y=Math.PI;
  escalera.position.set(acceso.position.x-.15,CONFIG.baseY+.085,acceso.position.z);
  padre.add(escalera);
  const diseño={...diseñoEscaleraInterior(ancho),centroAbierto:true};
  const {descanso,huella,subida,espesorLosa,piedra,metal}=diseño;
  const entrada=2.65;
  const largo=escalera.position.x+anchoEdificio/2;
  const salida=largo-entrada-descanso-14*huella;
  const separacion=.24;
  const espesorDivision=.18;
  const remateLateral=.12+espesorDivision;
  const anchoCierre=2*ancho+separacion+remateLateral,anchoPuerta=1.35,altoPuerta=1.92;
  const centroPuerta=-anchoCierre/2+.32+anchoPuerta/2;
  const cierre=paredConPuerta(escalera,{x:largo,z:(ancho+separacion+remateLateral)/2,
    largo:anchoCierre,baseY:-.075,alto:CONFIG.altoPiso,
    rotacion:-Math.PI/2,puertaCentro:centroPuerta,anchoPuerta,altoPuerta,
    colorMuro:'#40444c',colorMarco:'#41484d',colorPuerta:'#303e4d',
    manijaPalanca:true,interactiva:true});
  cierre.name='Cerramiento bajo el descanso de Torre B';
  const hoja=cierre.children.find(o=>o.userData.puertaInteractiva);
  hoja.name='Puerta metálica bajo la escalera';
  for(const y of [.18,altoPuerta/2,altoPuerta-.18]){
    bloque(hoja,{x:.045,y,z:-.065,ancho:.035,alto:.12,fondo:.035,material:metal});
  }
  const nivelPiso=CONFIG.alturaSegundoPisoB;
  // El muro posterior del elevador ocupa 11 cm a cada lado del eje compartido.
  crearRamal(escalera,[7,7],entrada,salida,'Descanso de giro',false,
    {...diseño,retranqueoExterior:.11,centroAbierto:false,cotaCoronacionCentral:nivelPiso-espesorLosa,
      topeExterior:nivelPiso-espesorLosa});
  const bordeEscalera=ancho*1.5+separacion;
  const finCierreDescanso=bordeEscalera+remateLateral;
  const ejeCierre=escalera.position.x-anchoEdificio/2,espesorCierre=.16;
  const caraPasillo=ejeCierre-espesorCierre/2;
  // Bajo el pasillo la pared termina en la cara inferior de la losa.
  // A partir de su borde interior, la división continúa hasta el siguiente entrepiso.
  for(const [inicio,fin,cima] of [[0,caraPasillo,nivelPiso-espesorLosaPlanta],
    [caraPasillo,largo,nivelPiso+CONFIG.altoPiso]]){
    const base=-.085;
    bloque(escalera,{x:(inicio+fin)/2,y:(base+cima)/2,z:(bordeEscalera+finCierreDescanso)/2,
      ancho:fin-inicio,alto:cima-base,fondo:remateLateral,material:diseño.acabadoPared})
      .name='Pared divisoria entre escalera y biblioteca';
  }
  const retorno=new THREE.Group();
  retorno.name='Escalera de retorno al segundo piso';
  retorno.position.set(largo,14*subida,ancho+separacion);
  retorno.rotation.y=Math.PI;escalera.add(retorno);
  const subidaRetorno=(nivelPiso-retorno.position.y)/12;
  const perfilRetorno=crearRamal(retorno,[3,9],salida,descanso,'Llegada al segundo piso',true,
    {...diseño,subida:subidaRetorno,remateBarandilla:.2,cierreLateralContinuo:true});
  // Repite el tramo sobre el mismo carril; el descanso de B2 ya aporta el piso de entrada.
  const tramoSobreDescanso=new THREE.Group();
  tramoSobreDescanso.name='Escalera desde el descanso de giro · B2';
  tramoSobreDescanso.position.set(largo,nivelPiso,ancho+separacion);
  tramoSobreDescanso.rotation.y=Math.PI;
  const desnivelTercero=cotaPiso(3)-cotaPiso(2);
  const perfilSubida=crearRamal(tramoSobreDescanso,[{cantidad:8,huella:3*huella/8,subida:desnivelTercero/32},18],salida,descanso,'Llegada a la losa de B3',true,
    {...diseño,huella:huella/2,subida:desnivelTercero/24,remateBarandilla:.2,lateralAbierto:true});
  tramoSobreDescanso.getObjectByName('Descanso de acceso').removeFromParent();
  tramoSobreDescanso.getObjectByName('Llegada a la losa de B3').removeFromParent();
  // El canto continuo tapa las juntas bajo las huellas y termina en el rellano.
  const canto=new THREE.Shape();
  const borde=perfilSubida.slice(1);
  canto.moveTo(borde[0][0],borde[0][1]-.02);
  for(const [px,py] of borde.slice(1))canto.lineTo(px,py-.02);
  for(const [px,py] of [...borde].reverse())canto.lineTo(px,py-espesorLosa-.04);
  canto.closePath();
  for(const z of [-ancho/2-.003,ancho/2-.042]){
    const lateral=new THREE.Mesh(new THREE.ExtrudeGeometry(canto,{depth:.045,bevelEnabled:false}),piedra);
    lateral.position.z=z;
    tramoSobreDescanso.add(lateral);
  }
  escalera.add(tramoSobreDescanso);
  // El relleno comienza después del descanso de giro, junto al canto interior del retorno.
  const baseRelleno=-retorno.position.y,altoZocalo=1.28,espesorRelleno=.12;
  const finRetorno=perfilRetorno[perfilRetorno.length-1][0];
  bloque(retorno,{x:(salida+finRetorno)/2,y:baseRelleno+altoZocalo/2,z:(ancho-espesorRelleno)/2,
    ancho:finRetorno-salida,alto:altoZocalo,fondo:espesorRelleno,material:piedra})
    .name='Zócalo bajo el retorno de Torre B';
  const perfilPared=new THREE.Shape();
  perfilPared.moveTo(salida,baseRelleno+altoZocalo);
  perfilPared.lineTo(finRetorno,baseRelleno+altoZocalo);
  for(const [px,py] of perfilRetorno.slice(1).reverse())perfilPared.lineTo(px,py-espesorLosa);
  perfilPared.closePath();
  const paredInferior=new THREE.Mesh(new THREE.ExtrudeGeometry(perfilPared,
    {depth:espesorRelleno,bevelEnabled:false}),diseño.acabadoPared);
  paredInferior.name='Paño claro bajo el retorno de Torre B';
  paredInferior.position.z=ancho/2-espesorRelleno;
  paredInferior.castShadow=true;paredInferior.receiveShadow=true;
  retorno.add(paredInferior);
  // La losa llega hasta la cara interior del cierre y el eje del pasamanos exterior.
  const fondoPiso=largo-finRetorno;
  // Cierre transversal del descanso, alineado con el extremo del núcleo de elevadores.
  const bordeElevadores=-ancho/2;
  const altoParedDescanso=4.1;
  const inicioPiso=ejeCierre+espesorCierre/2;
  bloque(escalera,{x:ejeCierre,y:nivelPiso+altoParedDescanso/2,
    z:(bordeElevadores+finCierreDescanso)/2,ancho:espesorCierre,alto:altoParedDescanso,
    fondo:finCierreDescanso-bordeElevadores,color:'#ffffff'})
    .name='Pared blanca transversal del descanso superior';
  const baseCierreSuperior=nivelPiso+altoParedDescanso;
  const cimaCierreSuperior=cotaPiso(3)-escalera.position.y+altoParedDescanso;
  bloque(escalera,{x:ejeCierre,y:(baseCierreSuperior+cimaCierreSuperior)/2,
    z:(bordeElevadores+finCierreDescanso)/2,ancho:espesorCierre,alto:cimaCierreSuperior-baseCierreSuperior,
    fondo:finCierreDescanso-bordeElevadores,color:'#ffffff'})
    .name='Pared blanca entre la escalera y el pasillo superior · B3';
  const finPisoSuperior=fondoPiso+descanso;
  bloque(escalera,{x:(inicioPiso+finPisoSuperior)/2,y:cotaPiso(3)-escalera.position.y-espesorLosa/2,
    z:(bordeElevadores+bordeEscalera)/2,ancho:finPisoSuperior-inicioPiso,
    alto:espesorLosa,fondo:bordeEscalera-bordeElevadores,material:piedra})
    .name='Piso junto a la pared blanca del descanso · B3';
  bloque(escalera,{x:(inicioPiso+fondoPiso)/2,y:nivelPiso-espesorLosa/2,z:(bordeElevadores+bordeEscalera)/2,
    ancho:fondoPiso-inicioPiso,alto:espesorLosa,fondo:bordeEscalera-bordeElevadores,material:piedra})
    .name='Piso de llegada de la escalera junto a los elevadores';
  const cantoRetorno=ancho/2+separacion;
  bloque(escalera,{x:(finPisoSuperior+largo)/2,y:cotaPiso(3)-escalera.position.y-espesorLosa/2,
    z:(bordeElevadores+cantoRetorno)/2,ancho:largo-finPisoSuperior,
    alto:espesorLosa,fondo:cantoRetorno-bordeElevadores,material:piedra})
    .name='Piso lateral junto a la escalera · B3';
  bloque(escalera,{x:largo-salida/2,y:nivelPiso-espesorLosa/2,z:(cantoRetorno+bordeEscalera)/2,
    ancho:salida,alto:espesorLosa,fondo:bordeEscalera-cantoRetorno,material:piedra})
    .name='Piso sobre el descanso de giro · B2';
  bloque(escalera,{x:(fondoPiso+largo)/2,y:nivelPiso-espesorLosa/2,z:(bordeElevadores+cantoRetorno)/2,
    ancho:largo-fondoPiso,alto:espesorLosa,fondo:cantoRetorno-bordeElevadores,material:piedra})
    .name='Piso superior sobre el tramo junto a los elevadores';
  bloque(escalera,{x:largo-salida/2,y:14*subida-espesorLosa/2,z:(ancho+separacion)/2,
    ancho:salida,alto:espesorLosa,fondo:separacion,material:piedra}).name='Unión del descanso de giro';

  for(const llegada of [4,5,6,7,8,9,10,11]){
    const desnivel=cotaPiso(llegada)-cotaPiso(3);
    for(const [nombre,origen] of [['Escalera desde el descanso de giro',2],['Piso sobre el descanso de giro',2],
      ['Piso junto a la pared blanca del descanso',3],['Piso lateral junto a la escalera',3],
      ['Pared blanca entre la escalera y el pasillo superior',3]]){
      const pieza=escalera.getObjectByName(nombre+' · B'+origen).clone();
      pieza.name=nombre+' · B'+(origen+llegada-3);
      pieza.position.y+=desnivel;
      escalera.add(pieza);
    }
  }

  return escalera.position.z-finCierreDescanso;
}

function diseñoEscaleraInterior(ancho){
  const piedra=new THREE.MeshStandardMaterial({color:'#868c93',roughness:.94});
  const metal=new THREE.MeshStandardMaterial({color:'#c4c8cb',metalness:.48,roughness:.35});
  return {ancho,huella:.52,subida:CONFIG.altoPiso/26,espesorLosa:.26,descanso:1.6,retiroPasamanos:.12,piedra,metal,acabadoPared:acabadoParedEscalera,
    franja:new THREE.MeshStandardMaterial({color:'#646e7b',roughness:.9,side:THREE.DoubleSide})};
}

// Acabado en la cara de la pared que mira a los peldaños.
function franjaEscalera(ramal,x1,y1,x2,y2,z,material){
  const perfil=new THREE.Shape();
  perfil.moveTo(x1,y1);perfil.lineTo(x2,y2);
  perfil.lineTo(x2,y2+1.28);perfil.lineTo(x1,y1+1.28);
  perfil.closePath();
  const franja=new THREE.Mesh(new THREE.ShapeGeometry(perfil),material);
  franja.position.z=z;
  franja.name='Franja ploma interior de la escalera';
  franja.userData.sinColision=true;
  ramal.add(franja);
}

function crearRamal(ramal,peldaños,accesoPlano,rellanoFinal,nombreSalida,regreso,diseño){
  const {ancho,huella,subida,espesorLosa,descanso,piedra,metal}=diseño;
  let x=0,y=0;

  function plataforma(nombre,longitud,desnivel=0){
    const seccion=new THREE.Shape();
    seccion.moveTo(0,0);seccion.lineTo(longitud,0);
    seccion.lineTo(longitud,-espesorLosa);seccion.lineTo(0,-espesorLosa-desnivel);
    seccion.closePath();
    const pieza=new THREE.Mesh(new THREE.ExtrudeGeometry(seccion,{depth:ancho,bevelEnabled:false}),piedra);
    pieza.position.set(x,y,-ancho/2);pieza.name=nombre;
    if(desnivel>0)pieza.userData.peldano=true;
    pieza.castShadow=true;pieza.receiveShadow=true;ramal.add(pieza);
    x+=longitud;
  }
  const perfil=[[0,0]];
  if(accesoPlano>0){
    plataforma('Descanso de acceso',accesoPlano);
    perfil.push([x,y]);
  }
  for(let tramo=0;tramo<peldaños.length;tramo++){
    const medidas=peldaños[tramo];
    const cantidad=medidas.cantidad??medidas;
    const paso=medidas.huella??huella,altura=medidas.subida??subida;
    for(let i=1;i<=cantidad;i++){
      y+=altura;
      plataforma(`Escalón ${i} · tramo ${tramo+1}`,paso,altura);
    }
    perfil.push([x,y,paso,altura]);
    const ultimo=tramo===peldaños.length-1;
    plataforma(ultimo?nombreSalida:'Descanso intermedio',ultimo?rellanoFinal:descanso);
    perfil.push([x,y]);
  }
  for(const lado of [-1,1]){
    // El zócalo y el pasamanos siguen las pendientes y los descansos.
    // La pared del fondo termina al llegar al descanso superior.
    const ladoGiro=lado===1;
    const finPared=ladoGiro && !regreso ? perfil.length-1 : perfil.length;
    const inicioPared=ladoGiro && regreso ? 2 : 1;
    for(let i=inicioPared;i<finPared;i++){
      const [x1,y1]=perfil[i-1],[x2,y2,paso,altura]=perfil[i];
      const retiro=lado===-1 ? diseño.retranqueoExterior||0 : 0;
      const borde=lado*(ancho/2-retiro);
      const abierto=ladoGiro ? diseño.centroAbierto : diseño.lateralAbierto;
      if(!abierto&&(ladoGiro||(!diseño.paredAdmision&&!diseño.cierreLateralContinuo))){
        const forma=new THREE.Shape();
        forma.moveTo(x1,y1-espesorLosa);forma.lineTo(x2,y2-espesorLosa);
        forma.lineTo(x2,y2+1.28);forma.lineTo(x1,y1+1.28);forma.closePath();
        function pañoLateral(forma,material){
          const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(forma,{depth:.12,bevelEnabled:false}),material);
          mesh.position.z=retiro?borde:borde-(lado<0?.12:0);
          ramal.add(mesh);
        }
        pañoLateral(forma,piedra);
        const pared=new THREE.Shape();
        pared.moveTo(x1,y1+1.28);pared.lineTo(x2,y2+1.28);
        const cimaMuro=retiro ? 4.1 : 0;
        const coronacion=y=>ladoGiro
          ? diseño.cotaCoronacionCentral??Math.max(cimaMuro,y+2.85)
          : Math.min(diseño.topeExterior??Infinity,Math.max(cimaMuro,y+2.85));
        pared.lineTo(x2,coronacion(y2));
        pared.lineTo(x1,coronacion(y1));pared.closePath();
        pañoLateral(pared,diseño.acabadoPared);
      }
      if(diseño.franja&&!abierto){
        const z=borde+(retiro?.12:0)-lado*.003;
        if(diseño.paredAdmision&&i===perfil.length-1){
          const centro=(x1+x2)/2,margen=.69;
          franjaEscalera(ramal,x1,y1,centro-margen,y1,z,diseño.franja);
          franjaEscalera(ramal,centro+margen,y2,x2,y2,z,diseño.franja);
        }else{
          franjaEscalera(ramal,x1,y1,x2,y2,z,diseño.franja);
        }
      }
      // El pasamanos junto a Admisión termina en el último peldaño.
      if(diseño.paredAdmision&&!ladoGiro&&i===perfil.length-1)continue;
      // Recorta solo la barandilla abierta del último rellano de Torre B.
      const recortada=ladoGiro&&abierto&&i===perfil.length-1&&diseño.remateBarandilla!==undefined;
      const finBaranda=recortada?Math.min(x2,x1+diseño.remateBarandilla):x2;
      const pasamanos=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,Math.hypot(finBaranda-x1,y2-y1),12),metal);
      const ejeBaranda=borde-lado*(retiro?.24:diseño.retiroPasamanos);
      pasamanos.position.set((x1+finBaranda)/2,(y1+y2)/2+1.03,ejeBaranda);
      pasamanos.rotation.z=Math.atan2(y2-y1,finBaranda-x1)-Math.PI/2;ramal.add(pasamanos);
      for(const t of (recortada?[.8]:[.2,.8])){
        const px=x1+(finBaranda-x1)*t;
        const cima=y1+(y2-y1)*t+1.03;
        if(abierto){
          const base=y2===y1 ? y1 : y1+Math.ceil((px-x1)/paso)*altura;
          bloque(ramal,{x:px,y:(base+cima)/2,z:lado*(ancho/2-.12),
            ancho:.055,alto:cima-base,fondo:.055,material:metal});
        }else{
          bloque(ramal,{x:px,y:cima,z:ejeBaranda+lado*.06,
            ancho:.055,alto:.055,fondo:.12,material:metal});
        }
      }
    }
  }
  return perfil;
}

function crearEscaleraTopico(padre,caraInterior,centroPuerta){
  const escalera=new THREE.Group();
  escalera.name='Escalera de nueve escalones junto a la puerta azul';
  const anchoOriginal=1.35,ampliacion=.32;
  // Deja 75 cm entre el umbral de la puerta azul y el primer peldaño.
  escalera.position.set(caraInterior-.75,CONFIG.baseY+.01,centroPuerta-ampliacion/2);
  escalera.rotation.y=Math.PI;
  padre.add(escalera);
  const diseño={...diseñoEscaleraInterior(anchoOriginal+ampliacion),centroAbierto:true};
  const peldaños=9;
  const espesorLateral=2*diseño.espesorLosa;
  const finTramo=peldaños*diseño.huella;
  const nivelLateral=peldaños*diseño.subida-diseño.espesorLosa+espesorLateral;
  crearRamal(escalera,[peldaños],0,diseño.descanso,'Descanso superior del Tópico',false,diseño);
  bloque(escalera,{x:finTramo+diseño.descanso/2,
    y:nivelLateral-espesorLateral/2,z:diseño.ancho,
    ancho:diseño.descanso,alto:espesorLateral,fondo:diseño.ancho,material:diseño.piedra})
    .name='Descanso lateral para el siguiente tramo del Tópico';
  const retorno=new THREE.Group();
  retorno.name='Tramo de retorno del Tópico';
  retorno.position.set(finTramo,nivelLateral,diseño.ancho);
  retorno.rotation.y=Math.PI;
  escalera.add(retorno);
  franjaEscalera(retorno,-diseño.descanso,0,0,0,-diseño.ancho/2+.003,diseño.franja);
  const fondoLlegada=diseño.descanso;
  // Amplía el descanso hacia el interior, conservando su borde junto a la fachada.
  const inicioTercerTramo=fondoLlegada-.55;
  // Ambos descansos del giro llegan a la cara interior de la fachada.
  const fondoGiro=inicioTercerTramo+caraInterior-escalera.position.x;
  const huellaSuperior=(finTramo-inicioTercerTramo)/peldaños;
  const diseñoSuperior={...diseño,huella:huellaSuperior};
  crearRamal(retorno,[peldaños],0,fondoGiro,'Llegada del tramo de retorno del Tópico',false,
    {...diseñoSuperior,cierreLateralContinuo:true});

  // Cierra el volumen bajo el retorno, desde el canto interior hasta el muro oscuro.
  const bordeInterior=diseño.ancho/2;
  const fondoRelleno=diseño.ancho;
  const inicioRelleno=inicioTercerTramo-fondoGiro;
  const finRelleno=finTramo+diseño.descanso;
  const altoZocalo=1.28;
  bloque(escalera,{x:(inicioRelleno+finRelleno)/2,y:altoZocalo/2,z:bordeInterior+fondoRelleno/2,
    ancho:finRelleno-inicioRelleno,alto:altoZocalo,fondo:fondoRelleno,material:diseño.piedra})
    .name='Zócalo del relleno bajo el retorno del Tópico';
  const perfilRelleno=new THREE.Shape();
  const bajo=nivelLateral-diseño.espesorLosa/2,alto=bajo+peldaños*diseño.subida;
  perfilRelleno.moveTo(inicioRelleno,altoZocalo);
  perfilRelleno.lineTo(finRelleno,altoZocalo);
  perfilRelleno.lineTo(finRelleno,bajo);
  perfilRelleno.lineTo(finTramo,bajo);
  perfilRelleno.lineTo(inicioTercerTramo,alto);
  perfilRelleno.lineTo(inicioRelleno,alto);
  perfilRelleno.closePath();
  const relleno=new THREE.Mesh(new THREE.ExtrudeGeometry(perfilRelleno,
    {depth:fondoRelleno,bevelEnabled:false}),diseño.acabadoPared);
  relleno.name='Paño claro bajo el retorno del Tópico';
  relleno.position.z=bordeInterior;
  relleno.castShadow=true;relleno.receiveShadow=true;
  escalera.add(relleno);

  const tercerTramo=new THREE.Group();
  tercerTramo.name='Tercer tramo del Tópico';
  tercerTramo.position.set(inicioTercerTramo,
    nivelLateral+peldaños*diseño.subida+espesorLateral-diseño.espesorLosa,0);
  escalera.add(tercerTramo);
  bloque(tercerTramo,{x:-fondoGiro/2,y:-espesorLateral/2,z:0,
    ancho:fondoGiro,alto:espesorLateral,fondo:diseño.ancho,material:diseño.piedra})
    .name='Descanso de giro hacia el tercer tramo del Tópico';
  franjaEscalera(tercerTramo,-fondoGiro,0,0,0,-diseño.ancho/2+.003,diseño.franja);
  // Revestimiento de la cara interior del testero en el giro hacia el piso 11.
  const baseTestero=tercerTramo.position.y+9*entrepisoA;
  const cimaTestero=cotaPiso(2)+9*entrepisoA+CONFIG.altoPiso-escalera.position.y;
  const testero=new THREE.Group();
  testero.name='Acabado interior del descanso superior';
  testero.position.set(inicioRelleno+.003,baseTestero,diseño.ancho/2);
  testero.rotation.y=Math.PI/2;
  escalera.add(testero);
  const alturaTestero=cimaTestero-baseTestero;
  const blanco=new THREE.Mesh(new THREE.PlaneGeometry(2*diseño.ancho,alturaTestero),acabadoParedEscalera);
  blanco.position.y=alturaTestero/2;
  blanco.userData.sinColision=true;
  testero.add(blanco);
  franjaEscalera(testero,-diseño.ancho,0,diseño.ancho,0,.003,diseño.franja);
  const subidaFinal=(cotaPiso(2)-escalera.position.y-tercerTramo.position.y)/peldaños;
  const perfil=crearRamal(tercerTramo,[peldaños],0,diseño.descanso,'Llegada del tercer tramo del Tópico',false,
    {...diseñoSuperior,subida:subidaFinal,paredAdmision:true});
  for(const pieza of escalera.children)if(pieza!==testero)pieza.userData.enlacePrimerPiso=true;
  // Desde el rellano del segundo piso se gira al carril contiguo. El último
  // tramo se repite sobre el original y desemboca en la misma puerta del tercero.
  for(const [numero,ordinal] of [[3,'tercer'],[4,'cuarto'],[5,'quinto'],[6,'sexto'],[7,'séptimo'],[8,'octavo'],[9,'noveno'],[10,'décimo'],[11,'undécimo']]){
    const desnivel=(numero-2)*entrepisoA;
    bloque(escalera,{x:finTramo+fondoLlegada/2,y:desnivel-diseño.espesorLosa/2,z:diseño.ancho,
      ancho:fondoLlegada,alto:diseño.espesorLosa,fondo:diseño.ancho,material:diseño.piedra})
      .name=`Giro del piso ${numero-1} hacia el piso ${numero}`;
    if(numero===3)escalera.getObjectByName('Giro del piso 2 hacia el piso 3').userData.enlacePrimerPiso=true;
    const subidaNivel=new THREE.Group();
    subidaNivel.name=`Escalera del piso ${numero-1} al ${ordinal} piso de Torre A`;
    subidaNivel.position.set(finTramo,desnivel,diseño.ancho);
    subidaNivel.rotation.y=Math.PI;
    escalera.add(subidaNivel);
    franjaEscalera(subidaNivel,-fondoLlegada,0,0,0,-diseño.ancho/2+.003,diseño.franja);
    const peldañosIntermedios=16;
    crearRamal(subidaNivel,[peldañosIntermedios],0,fondoGiro,`Descanso hacia el ${ordinal} piso`,false,{
      ...diseño,cierreLateralContinuo:true,huella:(finTramo-inicioTercerTramo)/peldañosIntermedios,
      subida:tercerTramo.position.y/peldañosIntermedios
    });
    const llegadaNivel=tercerTramo.clone();
    llegadaNivel.name=`Tramo de llegada al ${ordinal} piso de Torre A`;
    llegadaNivel.position.y+=desnivel;
    escalera.add(llegadaNivel);
  }
  const perfilPared=perfil.map(([px,py])=>[escalera.position.x-inicioTercerTramo-px,
    escalera.position.y+tercerTramo.position.y+py]);
  const caraEscalera=escalera.position.z+diseño.ancho/2;
  return {oeste:escalera.position.x-finRelleno,bordeRetorno:escalera.position.z-1.5*diseño.ancho,sur:caraEscalera+.12,caraEscalera,perfilPared,
    espesorLosa:diseño.espesorLosa,piedra:diseño.piedra};
}

// Una sola envolvente: el zócalo inclinado cambia el acabado de la cara interior.
function crearParedAdmision(grupo,hueco,oeste,este,espesor,alto,color){
  const piso=cotaPiso(2),cima=piso+alto;
  const z=hueco.caraEscalera,trasera=z+espesor;
  const geometria=new THREE.BufferGeometry(),vertices=[];
  function cara(a,b,c,d,material){
    geometria.addGroup(vertices.length/3,6,material);
    vertices.push(...a,...b,...d,...b,...c,...d);
  }
  const perfil=[...hueco.perfilPared].reverse();
  const anchoPuerta=1.3,centroPuerta=(perfil[0][0]+perfil[1][0])/2;
  const izquierda=centroPuerta-anchoPuerta/2,derecha=centroPuerta+anchoPuerta/2;
  const baseDescanso=piso-hueco.espesorLosa;
  const tramos=[[oeste,piso,piso],[perfil[0][0],piso,piso],
    [perfil[0][0],baseDescanso,piso+1.28],[izquierda,baseDescanso,piso+1.28],
    [derecha,baseDescanso,piso+1.28],
    ...perfil.slice(1).map(([x,y])=>[x,y-hueco.espesorLosa,y+1.28]),
    [perfil.at(-1)[0],piso,piso],[este,piso,piso]];
  for(let i=1;i<tramos.length;i++){
    const [x0,b0,m0]=tramos[i-1],[x1,b1,m1]=tramos[i];
    if(x0===izquierda&&x1===derecha)continue;
    if(x0===x1){
      // Cierra únicamente el escalón del contorno inferior en el empalme.
      cara([x0,b0,z],[x1,b1,z],[x1,b1,trasera],[x0,b0,trasera],0);
      continue;
    }
    const juntoAEscalera=i>2&&i<tramos.length-2;
    if(juntoAEscalera)cara([x0,b0,z],[x0,m0,z],[x1,m1,z],[x1,b1,z],2);
    cara([x0,m0,z],[x0,cima,z],[x1,cima,z],[x1,m1,z],juntoAEscalera?1:0);
    cara([x0,b0,trasera],[x1,b1,trasera],[x1,cima,trasera],[x0,cima,trasera],0);
    cara([x0,b0,z],[x1,b1,z],[x1,b1,trasera],[x0,b0,trasera],0);
  }
  for(const [x0,x1] of [[oeste,izquierda],[derecha,este]]){
    cara([x0,cima,z],[x0,cima,trasera],[x1,cima,trasera],[x1,cima,z],0);
  }
  cara([oeste,piso,z],[oeste,piso,trasera],[oeste,cima,trasera],[oeste,cima,z],0);
  cara([este,piso,z],[este,cima,z],[este,cima,trasera],[este,piso,trasera],0);
  geometria.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometria.computeVertexNormals();
  const blanco=new THREE.MeshStandardMaterial({color,roughness:.84});
  const pared=new THREE.Mesh(geometria,[blanco,acabadoParedEscalera,hueco.piedra]);
  pared.name='Pared del segundo piso entre la escalera y Admisión';
  pared.castShadow=true;pared.receiveShadow=true;grupo.add(pared);
  const acceso=paredConPuerta(grupo,{x:centroPuerta,z:z+espesor/2,largo:anchoPuerta,
    baseY:piso,alto,espesor,anchoPuerta,altoPuerta:2.35,colorMuro:color,
    colorMarco:'#102650',colorPuerta:'#102650',interactiva:true});
  acceso.name='Acceso azul entre el descanso y Admisión';
  acceso.children.find(o=>o.userData.puertaInteractiva).userData.anguloAbierto=-Math.PI/2;
  bloque(grupo,{x:centroPuerta,z:(z+hueco.sur)/2,y:(baseDescanso+piso)/2,
    ancho:anchoPuerta,alto:hueco.espesorLosa,fondo:hueco.sur-z,material:hueco.piedra})
    .name='Umbral de la puerta azul del descanso';
}

function crearAccesoDobleAdmision(grupo,x,desde,hasta,alto,espesor,color){
  const pared=new THREE.Group();
  pared.userData.accesoDobleAdmision=true;
  pared.name='Tabique entre Admisión y A-200 junto al descanso';
  pared.position.set(x,cotaPiso(2),(desde+hasta)/2);
  pared.rotation.y=-Math.PI/2;
  grupo.add(pared);
  const largo=hasta-desde,vano=2,alturaPuerta=2.4,jamba=.055;
  const lateral=(largo-vano)/2;
  for(const lado of [-1,1]){
    bloque(pared,{x:lado*(vano+lateral)/2,y:alto/2,ancho:lateral,alto,fondo:espesor,color});
    bloque(pared,{x:lado*(vano-jamba)/2,y:alturaPuerta/2,ancho:jamba,alto:alturaPuerta,
      fondo:espesor+.025,color:'#343940'});
  }
  bloque(pared,{y:(alturaPuerta+alto)/2,ancho:vano,alto:alto-alturaPuerta,fondo:espesor,color});
  bloque(pared,{y:alturaPuerta-jamba/2,ancho:vano-2*jamba,alto:jamba,fondo:espesor+.025,color:'#343940'});
  const radio=vano/2-jamba;
  const plata=new THREE.MeshStandardMaterial({color:'#d4d6d4',metalness:.65,roughness:.32});
  for(const lado of [-1,1]){
    const hoja=new THREE.Group();
    hoja.name=`Hoja ${lado<0?'izquierda':'derecha'} de la puerta de Admisión`;
    hoja.position.x=lado*radio;
    Object.assign(hoja.userData,{puerta:true,puertaInteractiva:true,abierta:false,
      anguloAbierto:-lado*Math.PI/2,colisionDinamica:true,grupoPuertas:pared.uuid});
    pared.add(hoja);
    bloque(hoja,{x:-lado*radio/2,y:(alturaPuerta-jamba)/2,ancho:radio-.012,
      alto:alturaPuerta-jamba-.025,fondo:.065,color:lado<0?'#41474e':'#53565a'});
    if(lado<0){
      const placa={x:radio/2,y:1.89};
      bloque(hoja,{...placa,z:.038,ancho:.57,alto:.32,fondo:.009,color:'#eeede7'});
      for(const [offset,tono] of [[-.135,'#a43f41'],[.135,'#244667']]){
        bloque(hoja,{x:placa.x+offset,y:placa.y,z:.045,ancho:.25,alto:.28,fondo:.005,color:tono});
        for(const dy of [-.062,-.09])bloque(hoja,{x:placa.x+offset,y:placa.y+dy,z:.049,
          ancho:.17,alto:.008,fondo:.003,color:'#eeede7'});
      }
    }else{
      for(const cara of [-1,1]){
        const roseta=new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,.044,20),plata);
        roseta.rotation.x=Math.PI/2;roseta.position.set(-radio+.13,1.04,cara*.052);hoja.add(roseta);
        bloque(hoja,{x:-radio+.2,y:1.04,z:cara*.081,ancho:.17,alto:.035,fondo:.045,material:plata});
      }
    }
  }
}

function crearCuatroVentanillas(pared,cx){
  const marco=new THREE.MeshStandardMaterial({color:'#858780',metalness:.5,roughness:.45});
  const cristal=vidrioVentanillas();
  for(let i=0;i<4;i++)bloque(pared,{x:cx+(i-1.5)*.55,y:2.775,z:.2,ancho:.55,alto:.65,fondo:.025,material:cristal,sombra:false}).name='Ventanilla superior lateral';
  for(let i=0;i<=4;i++)bloque(pared,{x:cx+(i-2)*.55,y:2.775,z:.23,ancho:.055,alto:.65,fondo:.12,material:marco});
  for(const y of [2.45,3.1])bloque(pared,{x:cx,y,z:.23,ancho:2.25,alto:.065,fondo:.12,material:marco});
}

function detallesTopico(pared,centroPuerta,cx){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.font='bold 90px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#e7e5dc';ctx.fillText('Tópico',256,64);
  const mapa=new THREE.CanvasTexture(canvas);mapa.colorSpace=THREE.SRGBColorSpace;
  const rotulo=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.375),
    new THREE.MeshStandardMaterial({map:mapa,transparent:true,roughness:.6}));
  rotulo.name='Rótulo Tópico sobre la puerta blanca';rotulo.position.set(centroPuerta,2.88,.19);pared.add(rotulo);
  const camilla=new THREE.Group();camilla.name='Camilla de emergencia naranja vertical con correas';
  camilla.position.set(cx,.2,.29);pared.add(camilla);
  const contorno=new THREE.Shape();
  contorno.moveTo(-.23,0);contorno.lineTo(.23,0);contorno.quadraticCurveTo(.32,0,.32,.12);
  contorno.lineTo(.32,1.92);contorno.quadraticCurveTo(.32,2.12,0,2.12);
  contorno.quadraticCurveTo(-.32,2.12,-.32,1.92);contorno.lineTo(-.32,.12);contorno.quadraticCurveTo(-.32,0,-.23,0);
  for(const x of [-.235,.235])for(const y of [.3,.75,1.2,1.75]){
    const hueco=new THREE.Path();hueco.absellipse(x,y,.038,.095,0,Math.PI*2,true);contorno.holes.push(hueco);
  }
  const tabla=new THREE.Mesh(new THREE.ExtrudeGeometry(contorno,{depth:.08,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2,steps:1}),
    new THREE.MeshStandardMaterial({color:'#f0641b',roughness:.7}));camilla.add(tabla);
  for(const y of [.42,1.05,1.72]){
    bloque(camilla,{x:0,y,z:.11,ancho:.64,alto:.09,fondo:.035,color:'#303239'});
    bloque(camilla,{x:.04,y,z:.135,ancho:.11,alto:.12,fondo:.025,color:'#a3a5a4'});
  }
  for(const x of [-.17,.17])bloque(camilla,{x,y:1.8,z:.14,ancho:.13,alto:.23,fondo:.12,color:'#d94a14'});
}

function crearVidrieraFachada(padre,torre,x,inicio,fin,base,alto){
  const conjunto=new THREE.Group();conjunto.name='Vidriera exterior del segundo piso de Torre '+torre.id;
  padre.add(conjunto);
  const centro=(inicio+fin)/2,largo=fin-inicio,perfil=.045,corte=alto*.72;
  const cristal=new THREE.MeshStandardMaterial({color:'#d0dfe0',transparent:true,opacity:.13,
    roughness:.19,metalness:.12,depthWrite:false});
  bloque(conjunto,{x,y:base+alto/2,z:centro,ancho:.035,alto,fondo:largo,material:cristal,sombra:false})
    .name='Cristal de la fachada de aulas';
  const marco=new THREE.MeshStandardMaterial({color:'#454b4e',metalness:.32,roughness:.55});
  for(const y of [perfil/2,corte,alto-perfil/2]){
    bloque(conjunto,{x,y:base+y,z:centro,ancho:.09,alto:perfil,fondo:largo,material:marco});
  }
  const longitud=(ajustarZ(torre.z+fin,torre.x+x)-ajustarZ(torre.z+inicio,torre.x+x))*CONFIG.escalaLongitudinalCampus;
  const modulos=Math.max(1,Math.round(longitud/(alto*.52)));
  const medir=medirPaneles(torre,x,inicio,-Math.PI/2);
  for(let i=0;i<=2*modulos;i++){
    const z=inicio+medir(0,largo,longitud*i/(2*modulos));
    const desde=i%2===0?0:corte;
    bloque(conjunto,{x,y:base+(desde+alto)/2,z:THREE.MathUtils.clamp(z,inicio+perfil/2,fin-perfil/2),
      ancho:.09,alto:alto-desde,fondo:perfil,material:marco});
  }
}

// Mide el ancho sobre el muro ya compactado; los vanos siguen en coordenadas locales.
function medirPaneles(torre,x,z,rotacion){
  const ejeX=Math.cos(rotacion),ejeZ=-Math.sin(rotacion);
  const posicion=t=>{
    const px=torre.x+x+t*ejeX,pz=torre.z+z+t*ejeZ;
    return Math.abs(ejeX)>.5?ajustarX(px)*ejeX:ajustarZ(pz,px)*CONFIG.escalaLongitudinalCampus*ejeZ;
  };
  return (inicio,limite,ancho)=>{
    const destino=posicion(inicio)+ancho;
    if(posicion(limite)<=destino)return limite;
    let a=inicio,b=limite;
    for(let i=0;i<28;i++){
      const medio=(a+b)/2;
      if(posicion(medio)<destino)a=medio;
      else b=medio;
    }
    return (a+b)/2;
  };
}

function vidrioVentanillas(){
  return new THREE.MeshStandardMaterial({color:'#cfdee4',transparent:true,opacity:.18,roughness:.12,depthWrite:false});
}

function revestirPaneles(padre,{torre,x,z,largo,alto,rotacion,accesoJardin=false,huecos=[],recorteInicio=0}){
  const paneles=new THREE.Group();
  paneles.name='Revestimiento exterior de paneles verticales de Torre A';
  paneles.position.set(x,CONFIG.baseY,z);paneles.rotation.y=rotacion;
  padre.add(paneles);
  if(accesoJardin){
    // Puerta junto al arranque del jardín y seis luces altas, según la fotografía.
    const inicio=-largo/2+1.45,anchoPuerta=1.25,altoPuerta=2.45;
    const marco=new THREE.MeshStandardMaterial({color:'#858780',metalness:.65,roughness:.4});
    const vidrio=vidrioVentanillas();
    const pieza=(nombre,datos)=>{const m=bloque(paneles,{z:.22,...datos});m.name=nombre;return m;};
    const hoja=new THREE.Group();hoja.name='Puerta oscura interactiva junto al jardín';
    hoja.position.set(inicio,0,.22);
    Object.assign(hoja.userData,{puerta:true,puertaInteractiva:true,abierta:false,
      anguloAbierto:Math.PI/2,colisionDinamica:true});
    paneles.add(hoja);
    bloque(hoja,{x:anchoPuerta/2,y:altoPuerta/2,ancho:anchoPuerta-.06,
      alto:altoPuerta-.04,fondo:.08,color:'#202a27'}).name='Hoja oscura de puerta lateral junto al jardín';
    huecos=[...huecos,[inicio,inicio+anchoPuerta,0,altoPuerta]];
    for(const px of [inicio-.04,inicio+anchoPuerta+.04])pieza('Jamba metálica de puerta lateral',{x:px,y:altoPuerta/2,ancho:.08,alto:altoPuerta,fondo:.12,material:marco});
    for(const cara of [-1,1])bloque(hoja,{x:anchoPuerta-.18,y:1.05,z:cara*.08,
      ancho:.22,alto:.035,fondo:.07,material:marco}).name='Manija plateada de puerta lateral';
    const anchoVentanas=3.9,paso=anchoVentanas/6,base=altoPuerta,altoVentana=.65;
    huecos.push([inicio,inicio+anchoVentanas,base,base+altoVentana]);
    for(let i=0;i<6;i++)pieza(`Ventanilla superior lateral ${i+1}`,{x:inicio+(i+.5)*paso,y:base+altoVentana/2,ancho:paso,alto:altoVentana,fondo:.025,material:vidrio,sombra:false});
    for(let i=0;i<=6;i++)pieza('Montante metálico de ventanillas',{x:inicio+i*paso,y:base+altoVentana/2,ancho:.055,alto:altoVentana,fondo:.13,material:marco});
    for(const py of [base,base+altoVentana])pieza('Travesaño metálico de ventanillas',{x:inicio+anchoVentanas/2,y:py,ancho:anchoVentanas+.055,alto:.065,fondo:.13,material:marco});
  }
  const tonos=['#73747a','#55565e','#d7d6d0','#86868b','#65666d','#e2e0d8'];
  const materiales=tonos.map(color=>new THREE.MeshStandardMaterial({color,roughness:.83}));
  const anchos=[.82,.55,1.05,.68,.92,.48];
  const finPanel=medirPaneles(torre,x,z,rotacion);
  let borde=-largo/2+recorteInicio,indice=0;
  while(borde<largo/2-.001){
    const fin=finPanel(borde,largo/2,anchos[indice%anchos.length]);
    const corte=[1.3,2.1,3.2,1.85][indice%4];
    for(const [fila,[abajo,arriba]] of [[0,corte],[corte,alto]].entries()){
      // Recorta el revestimiento para mantener libres el vano y las ventanillas.
      let piezas=[[borde+.009,fin-.009,abajo+.009,arriba-.009]];
      for(const [hx0,hx1,hy0,hy1] of huecos){
        piezas=piezas.flatMap(([x0,x1,y0,y1])=>{
          const a=Math.max(x0,hx0),b=Math.min(x1,hx1),c=Math.max(y0,hy0),d=Math.min(y1,hy1);
          if(a>=b||c>=d)return [[x0,x1,y0,y1]];
          return [[x0,a,y0,y1],[b,x1,y0,y1],[a,b,y0,c],[a,b,d,y1]]
            .filter(([l,r,n,s])=>r-l>.001&&s-n>.001);
        });
      }
      for(const [x0,x1,y0,y1] of piezas)bloque(paneles,{x:(x0+x1)/2,y:(y0+y1)/2,z:.166,
        ancho:x1-x0,alto:y1-y0,fondo:.025,material:materiales[(indice+fila*2)%materiales.length]});
    }
    borde=fin;indice++;
  }
}
