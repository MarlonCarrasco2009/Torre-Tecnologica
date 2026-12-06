import * as T from 'three';
import {crearPersonaje} from '../personaje.js';
export function crearVistaPersonaje(contenedor,tipo,uniforme){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.setClearColor(0,0);contenedor.append(renderer.domElement);
  renderer.domElement.setAttribute('aria-label','Vista previa 3D del uniforme SENATI. Arrastra para girar.');
  const escena=new T.Scene(),camara=new T.PerspectiveCamera(32,1,.1,40);
  camara.position.set(3,1.85,4.8);camara.lookAt(0,1.05,0);
  escena.add(new T.HemisphereLight('#d9f7ff','#172336',3));
  const luz=new T.DirectionalLight('#ffffff',4);luz.position.set(3,5,4);escena.add(luz);
  const borde=new T.PointLight('#6d6bff',9);borde.position.set(-2,2,-1);escena.add(borde);
  const base=new T.Mesh(new T.CylinderGeometry(.9,.97,.06,64),new T.MeshStandardMaterial({color:'#122636',metalness:.65,roughness:.45}));base.position.y=-.05;escena.add(base);
  const aro=new T.Mesh(new T.TorusGeometry(.91,.009,8,64),new T.MeshBasicMaterial({color:'#4ce0ed'}));aro.rotation.x=Math.PI/2;aro.position.y=-.014;escena.add(aro);
  let avatar,frame=0,ultimo=performance.now(),giro=.1,arrastre=null,manual=0;
  const reducido=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function elegir(tipo,uniforme){avatar?.dispose();avatar=crearPersonaje({tipo,uniforme});avatar.grupo.rotation.y=giro;escena.add(avatar.grupo);}
  elegir(tipo,uniforme);
  function resize(){const w=contenedor.clientWidth,h=contenedor.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camara.aspect=w/h;camara.updateProjectionMatrix();}
  const observer=new ResizeObserver(resize);observer.observe(contenedor);resize();
  const canvas=renderer.domElement;
  canvas.onpointerdown=e=>{arrastre={id:e.pointerId,x:e.clientX};canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(arrastre?.id!==e.pointerId)return;giro+=(e.clientX-arrastre.x)*.012;arrastre.x=e.clientX;manual=performance.now()+3500;};
  canvas.onpointerup=canvas.onpointercancel=()=>{arrastre=null;};
  function animar(t){frame=requestAnimationFrame(animar);const dt=Math.min((t-ultimo)/1000,.05);ultimo=t;if(document.hidden)return;if(!reducido&&!arrastre&&t>manual)giro+=dt*.3;avatar.grupo.rotation.y=giro;avatar.animar(reducido?0:dt,0);renderer.render(escena,camara);}
  frame=requestAnimationFrame(animar);
  return {elegir,dispose(){cancelAnimationFrame(frame);observer.disconnect();avatar.dispose();for(const o of [base,aro]){o.geometry.dispose();o.material.dispose();}renderer.dispose();renderer.forceContextLoss();canvas.remove();}};
}
