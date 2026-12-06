import * as T from 'three';

const MAX_GOTAS = 400;
const SIN_TECHO = -10000;
const CELDA = 8;
const ES_TECHO = /\b(techo|cubierta|losa|marquesina|velaria|forjado|toldo|lona tensada|cielo raso|plataforma de piso)\b/i;

// La altura de la primera cubierta vista desde el cielo determina hasta dónde cae cada gota.
// Los triángulos conservan los huecos de patios y la curvatura de las lonas.
function indexarCubiertas(campus) {
  const celdas = new Map();
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  campus.updateWorldMatrix(true, true);
  campus.traverse(malla => {
    if (!malla.isMesh || malla.isInstancedMesh) return;
    if (!malla.userData.techoBlanco && !ES_TECHO.test(malla.name || malla.parent?.name || '')) return;
    const geometria = malla.geometry;
    const vertices = geometria?.getAttribute('position');
    if (!vertices) return;
    const indices = geometria.index;
    const total = indices?.count ?? vertices.count;
    function vertice(out, i) {
      out.fromBufferAttribute(vertices, indices ? indices.getX(i) : i).applyMatrix4(malla.matrixWorld);
    }
    for (let i = 0; i < total; i += 3) {
      vertice(a, i); vertice(b, i + 1); vertice(c, i + 2);
      const bx = b.x - a.x, bz = b.z - a.z, cx = c.x - a.x, cz = c.z - a.z;
      const det = bx * cz - bz * cx;
      if (Math.abs(det) < 0.002) continue;
      const tri = {x:a.x, z:a.z, y:a.y, ux:cz/det, uz:-cx/det, vx:-bz/det, vz:bx/det,
        dyB:b.y-a.y, dyC:c.y-a.y, maxY:Math.max(a.y,b.y,c.y)};
      const x0 = Math.floor(Math.min(a.x,b.x,c.x)/CELDA), x1 = Math.floor(Math.max(a.x,b.x,c.x)/CELDA);
      const z0 = Math.floor(Math.min(a.z,b.z,c.z)/CELDA), z1 = Math.floor(Math.max(a.z,b.z,c.z)/CELDA);
      for (let x = x0; x <= x1; x++) {
        let columna = celdas.get(x);
        if (!columna) celdas.set(x, columna = new Map());
        for (let z = z0; z <= z1; z++) {
          let lista = columna.get(z);
          if (!lista) columna.set(z, lista = []);
          lista.push(tri);
        }
      }
    }
  });
  for (const columna of celdas.values())
    for (const lista of columna.values()) lista.sort((a,b) => b.maxY - a.maxY);
  return function alturaTecho(x, z) {
    const lista = celdas.get(Math.floor(x/CELDA))?.get(Math.floor(z/CELDA));
    let altura = SIN_TECHO;
    if (lista) for (const tri of lista) {
      if (tri.maxY <= altura) break;
      const dx = x - tri.x, dz = z - tri.z;
      const u = dx * tri.ux + dz * tri.uz, v = dx * tri.vx + dz * tri.vz;
      if (u >= -1e-7 && v >= -1e-7 && u+v <= 1.0000001)
        altura = Math.max(altura, tri.y + u*tri.dyB + v*tri.dyC);
    }
    return altura;
  };
}

export function crearPrecipitacion(escena, campus) {
  const alturaTecho = indexarCubiertas(campus);
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([0,0,0,.007,.18,0],3));
  const origen = new Float32Array(MAX_GOTAS*3);
  let semilla = 3571;
  for (let i = 0; i < origen.length; i++) {
    semilla = Math.imul(semilla,1664525)+1013904223 | 0;
    origen[i] = (semilla >>> 0)/4294967296;
  }
  g.setAttribute('inicio', new T.InstancedBufferAttribute(origen,3));
  const techos = new T.InstancedBufferAttribute(new Float32Array(MAX_GOTAS),1);
  techos.setUsage(T.DynamicDrawUsage);
  g.setAttribute('techo', techos);
  const material = new T.ShaderMaterial({
    transparent:true, depthWrite:false, uniforms:{tiempo:{value:0}, intensidad:{value:0}},
    vertexShader:`
      attribute vec3 inicio;
      attribute float techo;
      uniform float tiempo;
      void main() {
        float altura = mod(inicio.y*10.-tiempo*6.,10.)-3.;
        if (altura+modelMatrix[3].y < techo+.015) {
          gl_Position=vec4(2.,2.,2.,1.);
          return;
        }
        vec2 columna=mod(inicio.xz*18.-modelMatrix[3].xz,18.)-9.;
        vec3 p=position+vec3(columna.x,altura,columna.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`uniform float intensidad;
      void main(){gl_FragColor=vec4(.67,.78,.87,.16+.27*intensidad);
        #include <colorspace_fragment>
      }`
  });
  const lluvia = new T.LineSegments(g,material);
  lluvia.visible = false;
  lluvia.frustumCulled = false;
  lluvia.name = 'Precipitación del campus';
  lluvia.userData.sinColision = true;
  lluvia.raycast = () => {};
  escena.add(lluvia);
  let muestraX = NaN, muestraZ = NaN, techoCamara = SIN_TECHO;
  let centroX = NaN, centroZ = NaN, calculadas = 0;

  function enInterior(p) {
    if (p.y < 0) return true;
    if (p.x !== muestraX || p.z !== muestraZ) {
      muestraX = p.x; muestraZ = p.z;
      techoCamara = alturaTecho(p.x,p.z);
    }
    return p.y < techoCamara-.02;
  }
  function actualizar(p,t,valor,nivel,interior,reducir) {
    const anterior = lluvia.visible;
    lluvia.visible = !interior && valor > .025 && !reducir && nivel !== 'boost' && nivel !== 'bajo';
    if (!lluvia.visible) return anterior;
    const cantidad = Math.ceil((nivel === 'medio' ? 120 : nivel === 'ultra' ? MAX_GOTAS : 240)*Math.min(valor,1));
    // Las columnas están ancladas al mundo; solo se reciclan cuando salen de la ventana de 18 m.
    const x = Math.round(p.x*2)/2, z = Math.round(p.z*2)/2;
    if (x !== centroX || z !== centroZ) {
      centroX = x; centroZ = z; calculadas = 0;
    }
    if (cantidad > calculadas) {
      for (let i = calculadas; i < cantidad; i++) {
        const sx = (origen[3*i]-.5)*18, sz = (origen[3*i+2]-.5)*18;
        const gotaX = sx - 18*Math.floor((sx-x+9)/18);
        const gotaZ = sz - 18*Math.floor((sz-z+9)/18);
        techos.setX(i,alturaTecho(gotaX,gotaZ));
      }
      techos.clearUpdateRanges();
      techos.addUpdateRange(0,cantidad);
      techos.needsUpdate = true;
      calculadas = cantidad;
    }
    lluvia.position.set(x,p.y,z);
    lluvia.updateMatrixWorld();
    g.instanceCount = cantidad;
    material.uniforms.tiempo.value = t/1000%120;
    material.uniforms.intensidad.value = valor;
    return true;
  }
  function dispose() {
    lluvia.removeFromParent();
    material.dispose();
    g.dispose();
  }
  return {enInterior,actualizar,dispose};
}
