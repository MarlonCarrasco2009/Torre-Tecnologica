const imagen=nombre=>new URL('../../assets/referencias-c1/'+nombre,import.meta.url).href;
export const referenciasC1={
  fachada:{imagen:imagen('mampara-patio-0011.jpg'),tiempo:'30/11 · 5:10:26 PM · 00:11',detalle:'Llegada pavimentada, atril y jardín al costado de la mampara'},
  unionBCInicio:{imagen:imagen('pasadizo-inicio.jpg'),tiempo:'30/11 · 5:10:26 PM · 00:08',detalle:'Celosía, jardinera con quiebre, palmera y señal junto a la cafetería'},
  unionBCBanos:{imagen:imagen('acceso-banos.jpg'),tiempo:'30/11 · 5:10:26 PM · 00:45',detalle:'Cruce hacia el vestíbulo corto de los tres baños'},
  unionBCFondo:{imagen:imagen('esquina-comunicaciones-0136.jpg'),tiempo:'30/11 · 5:10:26 PM · 01:36',detalle:'Cantero, acceso y paneles junto a Comunicaciones'},
  unionBC:{imagen:imagen('pasadizo-bc.jpg'),tiempo:'30/11 · 5:10:26 PM · aproximadamente 01:17',detalle:'Encuentro de B y C: jardineras oscuras, canto rodado y directorio azul'},
  cafeteria:{imagen:imagen('cafeteria.jpg'),tiempo:'30/11 · 5:08:37 PM · aproximadamente 00:15',detalle:'Techo alto, ductos y autoservicio'},
  servicios:{imagen:imagen('acceso-banos.jpg'),tiempo:'30/11 · 5:10:26 PM · aproximadamente 00:45',detalle:'Vestíbulo corto de acceso a los tres baños'},
  banoHombres:{imagen:imagen('bano-varones.jpg'),tiempo:'30/11 · 5:10:26 PM · aproximadamente 00:55',detalle:'Cabinas azules y lavamanos enfrentados'},
  cocina:{imagen:imagen('servicio.jpg'),tiempo:'30/11 · 5:08:46 PM · aproximadamente 00:06',detalle:'Nicho con puerta doble ventilada'},
  lateralCaseta:{imagen:imagen('comunicaciones.jpg'),tiempo:'30/11 · 5:10:26 PM · 01:44',detalle:'Cuarto de Comunicaciones · Torre C'}
};
