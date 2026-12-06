export const ESCALA_PERSONAJE=.9;
export const MEDIDAS_PERSONAJE=Object.freeze({
  alto:2.08*ESCALA_PERSONAJE,radio:.29*ESCALA_PERSONAJE,objetivoCamara:1.35*ESCALA_PERSONAJE,
  camaraMin:2.5*ESCALA_PERSONAJE,camaraMax:9*ESCALA_PERSONAJE,
  rayosSuelo:[.45,1.05,1.75].map(h=>h*ESCALA_PERSONAJE),
  margenCabeza:.015*ESCALA_PERSONAJE,impulsoSalto:5.4*Math.sqrt(ESCALA_PERSONAJE)
});
// Medidas en UNIDADES APROXIMADAS. No equivalen a metros verificados.
// Ejes: X = izquierda/derecha, Y = altura, Z = fondo/frente (+Z hacia el acceso principal).
export const PARQUE_ASTERISCO = { x: -48, z: 2, ancho: 13, fondo: 19 };
// Cara superior del acabado pétreo sobre la losa estructural del patio (1.83).
export const COTA_PAVIMENTO_BC = 1.845;
export const bordeJardinesC = {espesor:.60, alto:.77, tapa:.10};

export const CONFIG = {
  anchoCampus: 116,
  espesorCerco: .24,
  escalaLongitudinalCampus: .78,
  extensionDerecha: 24.5,
  fondoCampus: 78,
  recorteFrontalB: 1.6,
  // x conserva el acceso del cerco; desplazamientoX mueve solo el edificio hacia el patio.
  ingreso: { x: 69.45, z: -20.5, ancho: 1.8, desplazamientoX: .1, desplazamientoMurosX: .8, escalaAncho: 1, bordeIzquierdo: -5.9, escalaFondo: 1, bordeFrontal: -3.2, fondoLateral: 4.2 },
  altoPiso: 4.4,
  alturaSegundoPisoB: 4.4*30/26,
  baseY: 1.82,
  acabados: {
    piso: '#686d72',
    rampa: '#93999e',
    muroJardin: '#25272a',
    muro: '#e5e8ed',
    celosia: '#96958e',
    pared: '#465057',
    columna: '#48545e'
  },
  // Torre B es más alargada, C más ancha y A tiene otra proporción.
  // Las medidas son unidades de maquetación, NO metros comprobados.
  torres: {
    C: { id: 'C', nombre: 'Torre C', x: -28, z: 1, ancho: 21, fondo: 69, color: '#34bb75', descripcion: 'Zona de cafetería, cocina y espacios vinculados al comedor.' },
    B: { id: 'B', nombre: 'Torre B', x:   0, z: 0, ancho: 16.5, fondo: 74, color: '#367dec', descripcion: 'Biblioteca y zona de elevadores.' },
    A: { id: 'A', nombre: 'Torre A', x:  28, z: 1.5, ancho: 18.5, fondo: 70, color: '#e84f54', descripcion: 'Sala de Conferencias, Experiencia Estudiantil (atención al estudiante), Administración y tópico.' }
  }
};

// Separación entre plantas detalladas de A, desde el pavimento hasta la losa siguiente.
export const espesorMuroFrontalA=.45;
export const anchoPasilloOesteA=2;
export const desnivelRemateFrontalA=.06; // Fracción del ancho de la fachada.
export const entrepisoA=CONFIG.alturaSegundoPisoB+.085-.01;

// Coordenadas LOCALES: x y z se miden desde el centro de cada torre.
// Para cambiar un salón, solo edita sus posiciones, tamaños y paredes.
// Paredes disponibles: 'norte' (-Z), 'sur' (+Z), 'este' (+X), 'oeste' (-X).
export const ENTRADA_CAFETERIA={z:22,ancho:4.7,alto:3.14};
export const AMBIENTES = {
  C: [
    { id:'c-cafeteria', nombre:'Cafetería', tipo:'Alimentación', x:0, z:17.5, ancho:13.1, fondo:12, color:'#d6eccc', paredes:['norte','oeste'], descripcion:'Comedor y barra de café junto al patio y la terraza.' },
    { id:'c-cocina', nombre:'Cocina', tipo:'Alimentación', x:0, z:2.1, ancho:13.1, fondo:11.4, color:'#e7e2cc', paredes:['norte','oeste','este'], descripcion:'Área de cocina señalada en el croquis del primer nivel.' },
    { id:'c-servicios', nombre:'Ambientes C', tipo:'Ambiente por definir', x:0, z:-16.7, ancho:13.1, fondo:19, color:'#d8e6e3', paredes:['norte','oeste','este'], descripcion:'Pasadizo transversal, servicios higiénicos, vigilancia y dependencias de apoyo.' }
  ],
  B: [
    { id:'b-elevadores', nombre:'Elevadores', tipo:'Circulación vertical', x:0, z:18, ancho:13, fondo:9, recorteFrontal:2.2, color:'#d5e4f2', descripcion:'Seis elevadores con puertas animadas y acceso a los pisos 1 al 11; vestíbulo con vidrio de marco negro y jardín lateral en L con borde plomo.' },
    { id:'b-biblioteca', nombre:'Biblioteca', tipo:'Estudio', x:0, z:-1.5, ancho:13, fondo:22.5, color:'#d6e3fa', paredes:[], descripcion:'Biblioteca central indicada en el croquis.' },
  ],
  A: [
    { id:'a-conferencias', nombre:'Sala de Conferencias', tipo:'Eventos', x:0, z:4.1, ancho:13, fondo:35.6, color:'#f2d9d3', paredes:['norte','sur','oeste'], fachada:'conferencias', descripcion:'Fachada de paneles grises y claros. Cinco puertas hacia el patio: dos parejas y una puerta individual, según el croquis actualizado.' },
    { id:'a-atencion-alumno', nombre:'Atención al Estudiante', tipo:'Atención', x:0, z:-18.15, ancho:13, fondo:8.9, color:'#f1e0d7', paredes:['norte','oeste'], fachada:'estudiantes', descripcion:'Experiencia Estudiantil: atención al estudiante con dos hojas delgadas de vidrio, paños fijos, franja esmerilada y tiradores metálicos.' },
    { id:'a-atencion-publico', nombre:'Informes / Admisión', tipo:'Atención', x:0, z:-26.35, ancho:13, fondo:7.5, color:'#f5e2d6', paredes:['oeste','norte'], fachada:'admision', descripcion:'Informes / Admisión · A-107. Fachada de paneles grises, vidrio fijo a la izquierda y puerta doble de vidrio.' },
    { id:'a-topico', nombre:'Tópico', tipo:'Servicios', x:-3.35, z:-32.35, ancho:6.3, fondo:4.5, color:'#f0dedb', paredes:['norte','este'], descripcion:'Tópico conservado en la parte posterior de la torre.' }
  ]
};

// Retrae los ambientes de B y A tomando la cocina como referencia.
// La huella de las torres y sus conexiones al cerco permanecen fijas.
export function distribucionInterior(torre){
  // La corrección del 10/11 fija directamente las cotas longitudinales de A.
  if(torre.id==='A') return {factorZ:1,desplazamientoZ:0};
  const factorOriginal=torre.fondo/54;
  if(torre.id==='C') return {factorZ:factorOriginal,desplazamientoZ:0};

  const cocina=AMBIENTES.C.find(ambiente=>ambiente.id==='c-cocina');
  const referencia=CONFIG.torres.C;
  // Ajuste fino hacia el frente: recupera 6 unidades del retranqueo inicial.
  const ajusteFrontal=6;
  const inicio=referencia.z+(cocina.z+cocina.fondo/2)*referencia.fondo/54+ajusteFrontal;
  const ambientes=AMBIENTES[torre.id];
  const posterior=-25; // Extremo posterior del trazado original de Torre B.
  const frontal=Math.max(...ambientes.map(a=>a.z+a.fondo/2));
  const limitePosterior=posterior*factorOriginal;
  // Conserva el extremo posterior y reparte los ambientes en el tramo restante.
  const factorZ=(inicio-torre.z-limitePosterior)/(frontal-posterior);
  return {factorZ,desplazamientoZ:limitePosterior-posterior*factorZ};
}
