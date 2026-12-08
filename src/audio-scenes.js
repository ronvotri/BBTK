/* Conservative exposure check using known loaded original map chunks.
 * Do not interpret absent/unloaded roof tiles as open sky. No extra decode.
 * This is an audio pilot rule, not definitive original biome classification.
 */
(function(root){
 'use strict';
 function openSky(w){
  const p=w?.player,map=w?.data?.world;
  if(!p||p.z!==7||w.travelling||w._practice||w.gymBattle||w.story?.arena?.active||!map?.pack?.chunks||!map.loaded||typeof map.tileAt!=='function')return false;
  if(!w.tileAt(p.x,p.y,p.z)?.walk||w.safe(p))return false;
  const cx=Math.floor(p.x/32),cy=Math.floor(p.y/32);
  for(let z=0;z<7;z++){
   const k=cx+','+cy+','+z;
   if(!Object.hasOwn(map.pack.chunks,k))continue;
   if(!map.loaded.has(k)||map.tileAt(p.x,p.y,z))return false;
  }
  return true;
 }
 function resolve(w,phase){
  if(!openSky(w))return null;
  return phase==='day'||phase==='sunrise'?'birds':phase==='night'||phase==='sunset'?'wind':null;
 }
 const api={openSky,resolve};root.BBTKAudioScenes=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
