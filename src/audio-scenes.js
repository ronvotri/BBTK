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
 function mix(w,phase){
  // Rain and wind use existing checked CC0 loops, including safe outdoor towns.
  // Existing birds/night wind behavior remains the fallback.
  if(root.BBTKWeather&&typeof w?.gameCalendar==='function'){const state=root.BBTKWeather.resolve(w),scene=root.BBTKWeather.ambience(state);if(scene)return {scene,gain:scene==='rain'&&state.covered ? .3 : 1};}
  if(!openSky(w))return {scene:null,gain:1};
  return {scene:phase==='day'||phase==='sunrise'?'birds':phase==='night'||phase==='sunset'?'wind':null,gain:1};
 }
 function resolve(w,phase){return mix(w,phase).scene;}
 const api={openSky,resolve,mix};root.BBTKAudioScenes=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
