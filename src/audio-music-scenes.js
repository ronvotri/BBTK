/* Read-only environment soundtrack. Use existing world facts, never alter
 * map/save/combat or infer an unverified biome from coordinates. */
(function(root){
 'use strict';
 function resolve(w,calendar=w?.gameCalendar?.()){
  const p=w?.player;if(!p||!Number.isInteger(p.z)||!calendar)return null;
  const mode=w.travelState?.()?.mode,terrain=w.terrainAt?.(p.x,p.y,p.z)||[];
  const night=calendar.phase==='night'||calendar.phase==='sunset';
  if(w.story?.underwater||mode==='surf'||mode==='fly'||terrain.includes('underwater')||terrain.includes('water'))return 'music-water';
  // Do not mistake elevated town interiors for underground dungeons.
  if(w.safe?.(p))return night?'music-quiet':'music-town';
  if(p.z>7)return 'music-cave';
  if(w._practice||w.gymBattle||w.story?.arena?.active||w.story?.digitalRealmOrigin)return 'music-cave';
  if(terrain.includes('snow')||p.z<7)return 'music-quiet';
  if(night)return 'music-dusk';
  // Rain accompanies a quieter score without changing either sound bus.
  if(root.BBTKWeather&&typeof w.gameCalendar==='function'){
   const s=root.BBTKWeather.resolve(w);if(s.exposed&&s.amounts.rain+s.amounts.storm>=.7)return 'music-quiet';
  }
  return 'music-field';
 }
 class Gate{
  constructor(delay=1800){this.delay=delay;this.world=null;this.current=null;this.pending=null;this.since=0;}
  reset(){this.world=null;this.current=null;this.pending=null;this.since=0;}
  choose(world,id,now){
   if(this.world!==world){this.world=world;this.current=id;this.pending=id;this.since=now;return id;}
   if(id!==this.pending){this.pending=id;this.since=now;}
   if(now-this.since>=this.delay)this.current=this.pending;
   return this.current;
  }
 }
 const api=Object.freeze({resolve,Gate});root.BBTKMusicScenes=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
