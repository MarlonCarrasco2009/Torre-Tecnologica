import {registerHooks} from 'node:module';
const root=new URL('../../',import.meta.url);
registerHooks({resolve(specifier,context,next){
  if(specifier==='three')return {url:new URL('vendor/three.core.js',root).href,shortCircuit:true};
  if(specifier.startsWith('three/addons/'))return {url:new URL('vendor/'+specifier.split('/').at(-1),root).href,shortCircuit:true};
  return next(specifier,context);
}});
const context2d=new Proxy({measureText:t=>({width:String(t).length*10}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})}, {get:(o,k)=>k in o?o[k]:(()=>{})});
globalThis.document={createElement:()=>({style:{},setAttribute(){},addEventListener(){},getContext:()=>context2d,cloneNode(){return this;},remove(){}})};
document.baseURI=root.href;document.createElementNS=()=>({addEventListener(){},removeEventListener(){}});
const THREE=await import(new URL('vendor/three.core.js',root));
const mod=p=>import(new URL('js/'+p+'.js',root));
export {THREE,mod};
