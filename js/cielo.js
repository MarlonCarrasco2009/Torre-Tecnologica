import * as THREE from 'three';

export function crearCielo(sol){
  const material=new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,toneMapped:false,
    uniforms:{nubosidad:{value:0},direccionSol:{value:sol.position.clone().normalize()},tarde:{value:0},noche:{value:0}},
    vertexShader:`
      varying vec3 rumbo;
      void main(){
        rumbo=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader:`
      varying vec3 rumbo;
      uniform vec3 direccionSol;
      uniform float nubosidad;
      uniform float tarde;
      uniform float noche;
      float azar(vec2 p){
        p=fract(p*vec2(.1031,.11369));
        p+=dot(p,p.yx+19.19);
        return fract(p.x*p.y);
      }
      float ruido(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(azar(i),azar(i+vec2(1,0)),f.x),
                   mix(azar(i+vec2(0,1)),azar(i+1.),f.x),f.y);
      }
      float nubes(vec2 p){
        float suma=0.,peso=.52;
        for(int i=0;i<5;i++){
          suma+=peso*ruido(p);
          p=mat2(1.72,1.04,-1.04,1.72)*p+7.31;
          peso*=.5;
        }
        return suma;
      }
      void main(){
        vec3 d=normalize(rumbo);
        float altura=max(d.y,0.);
        vec3 horizonte=mix(vec3(.57,.82,.99),vec3(1.,.33,.075),tarde);
        vec3 cenit=mix(vec3(.013,.21,.68),vec3(.23,.032,.065),tarde);
        vec3 azul=mix(horizonte,cenit,smoothstep(0.,.82,pow(altura,.64)));
        float angulo=length(d-direccionSol);
        if(d.y>.015){
          vec2 p=d.xz*2.3/(altura+.09);
          float densidad=nubes(p);
          float nube=smoothstep(.48-.26*nubosidad,.66-.19*nubosidad,densidad)*smoothstep(.015,.14,altura);
          vec3 vapor=mix(vec3(.57,.69,.81),vec3(1.,.99,.96),smoothstep(.49,.72,densidad));
          azul=mix(azul,vapor*mix(vec3(1.),vec3(1.,.46,.25),tarde),nube*.96);
        }
        float halo=exp(-angulo*17.);
        azul=mix(azul,vec3(1.,.76,.36),.72*halo);
        azul=mix(azul,vec3(1.,.98,.85),1.-smoothstep(.018,.021,angulo));
        vec3 nocturno=mix(vec3(.026,.042,.085),vec3(.001,.004,.013),smoothstep(0.,.55,altura));
        if(noche>0. && d.y>0.){
          vec2 uv=vec2(atan(d.z,d.x)/6.2831853+.5,asin(clamp(d.y,0.,1.))/3.1415927)*vec2(512.,256.);
          vec2 celda=floor(uv);
          vec2 centro=.18+.64*vec2(azar(celda+7.),azar(celda+23.));
          float estrella=1.-smoothstep(.025,.17,length(fract(uv)-centro));
          nocturno+=vec3(.7,.82,1.)*estrella*step(.93,azar(celda))*smoothstep(.015,.16,altura);
          vec3 luna=normalize(vec3(-.48,.40,-.78));
          float distancia=length(d-luna);
          float relieve=ruido(d.xz*850.);
          nocturno+=vec3(.55,.72,1.)*.14*exp(-distancia*42.);
          nocturno=mix(nocturno,vec3(.84,.9,1.)*(.73+.27*relieve),1.-smoothstep(.028,.030,distancia));
        }
        azul=mix(azul,nocturno,noche);
        azul=mix(azul,mix(vec3(.49,.55,.61),vec3(.032,.043,.06),noche),nubosidad*.71);
        gl_FragColor=vec4(azul,1.);
        #include <colorspace_fragment>
      }`
  });
  const cielo=new THREE.Mesh(new THREE.BoxGeometry(2,2,2),material);
  cielo.name='Cielo del campus';cielo.frustumCulled=false;cielo.renderOrder=1000;
  cielo.userData.sinColision=true;cielo.raycast=()=>{};
  return cielo;
}
