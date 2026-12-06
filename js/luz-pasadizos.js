import * as T from 'three';

// Un volumen estático compartido por las tres torres conserva la luz de
// cada plafón a cualquier distancia, incluso en los materiales agrupados.
export function crearLuzDePasadizos(posiciones,tramos=[]){
  const limites=new T.Box3().setFromPoints(posiciones);
  for(const {caja} of tramos)limites.union(caja);
  limites.expandByScalar(7);
  const origen=limites.min.floor();
  const tam=limites.max.ceil().sub(origen).addScalar(1);
  const datos=new Uint8Array(2*tam.x*tam.y*tam.z);
  // Luz indirecta continua bajo cada losa. El margen enlaza dos tramos
  // contiguos y el máximo evita duplicar el brillo en los cruces.
  for(const {caja,eje,exterior} of tramos){
    const min=caja.min.clone().sub(origen),max=caja.max.clone().sub(origen);
    const lateral=eje==='x'?'z':'x';
    const margen=Math.max(0,1.4-(max[lateral]-min[lateral])/2);
    min[lateral]-=margen;max[lateral]+=margen;
    for(let z=Math.floor(min.z-2);z<=max.z+2;z++){
      for(let x=Math.floor(min.x-2);x<=max.x+2;x++){
        const borde=Math.hypot(Math.max(min.x-x,0,x-max.x),Math.max(min.z-z,0,z-max.z));
        const cobertura=1-T.MathUtils.smoothstep(borde,0,2);
        for(let y=Math.ceil(min.y-6);y<=min.y+1;y++){
          const altura=1-T.MathUtils.smoothstep(min.y-y,5,6);
          const i=2*(x+tam.x*(y+tam.y*z));
          datos[i]=Math.max(datos[i],Math.round(152*cobertura*altura));
          if(exterior)datos[i+1]=Math.max(datos[i+1],Math.round(255*cobertura*altura));
        }
      }
    }
  }
  for(const pos of posiciones){
    const p=pos.clone().sub(origen);
    for(let y=Math.ceil(p.y-5.8);y<=Math.ceil(p.y);y++){
      const caida=p.y-y;
      const radio=2.2+.62*Math.max(0,caida);
      for(let z=Math.ceil(p.z-radio);z<=p.z+radio;z++){
        for(let x=Math.ceil(p.x-radio);x<=p.x+radio;x++){
          const radial=Math.max(0,1-((x-p.x)**2+(z-p.z)**2)/radio**2);
          const intensidad=radial*(1-T.MathUtils.smoothstep(caida,4.9,5.8));
          const i=2*(x+tam.x*(y+tam.y*z));
          // Aproximación suave al máximo: conserva el relieve de cada foco.
          datos[i]+=Math.round((255-datos[i])*intensidad);
        }
      }
    }
  }
  const mapa=new T.Data3DTexture(datos,tam.x,tam.y,tam.z);
  mapa.format=T.RGFormat;mapa.minFilter=mapa.magFilter=T.LinearFilter;mapa.needsUpdate=true;
  const noche={value:0};
  function aplicar(campus){
    function limitesFachada(torre,paneles){
      const caja=new T.Box3().setFromObject(campus.getObjectByName('Pared frontal delgada - Torre '+torre),true);
      caja.min.z=caja.max.z;
      for(const panel of paneles)caja.expandByObject(panel,true);
      return caja.expandByScalar(.012);
    }
    const fachadaA=limitesFachada('A',['izquierdo','derecho'].map(lado=>
      campus.getObjectByName('Paño saliente '+lado+' de la fachada frontal de Torre A')));
    const fachadaB=limitesFachada('B',campus.getObjectsByProperty('name','Paño saliente de la fachada frontal · Torre B'));
    const materiales=new Set();
    campus.traverse(o=>{
      if(o.isMesh)for(const m of [].concat(o.material))if(m.isMeshStandardMaterial)materiales.add(m);
    });
    for(const m of materiales){
      const anterior=m.onBeforeCompile;
      const clave=m.customProgramCacheKey();
      m.customProgramCacheKey=()=>clave+'-pasillos';
      m.onBeforeCompile=function(shader,renderer){
        anterior.call(this,shader,renderer);
        Object.assign(shader.uniforms,{campoPasillo:{value:mapa},nochePasillo:noche,
          origenPasillo:{value:origen},tamPasillo:{value:tam},
          minExteriorA:{value:fachadaA.min},maxExteriorA:{value:fachadaA.max},
          minExteriorB:{value:fachadaB.min},maxExteriorB:{value:fachadaB.max}});
        shader.vertexShader='varying vec3 posicionPasillo;\n'+shader.vertexShader.replace('#include <project_vertex>',
          '#include <project_vertex>\n posicionPasillo=(inverse(viewMatrix)*mvPosition).xyz;');
        shader.fragmentShader=`varying vec3 posicionPasillo;
          uniform highp sampler3D campoPasillo;
          uniform float nochePasillo;
          uniform vec3 origenPasillo,tamPasillo,minExteriorA,maxExteriorA,minExteriorB,maxExteriorB;
          bool enFachada(vec3 inferior,vec3 superior){
            return all(greaterThanEqual(posicionPasillo,inferior)) && all(lessThanEqual(posicionPasillo,superior));
          }
          `+shader.fragmentShader.replace('#include <opaque_fragment>',
          `vec3 uvwPasillo=(posicionPasillo-origenPasillo+0.5)/tamPasillo;
           vec2 luzPasillo=texture(campoPasillo,uvwPasillo).rg;
           if(!enFachada(minExteriorA,maxExteriorA) && !enFachada(minExteriorB,maxExteriorB))
             outgoingLight+=diffuseColor.rgb*nochePasillo*(luzPasillo.g*2.8+luzPasillo.r*2.2);
           #include <opaque_fragment>`);
      };
      m.needsUpdate=true;
    }
  }
  return {noche,aplicar};
}
