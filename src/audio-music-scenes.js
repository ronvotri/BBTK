/* Read-only soundtrack routing. No save, combat, source-map or RNG writes. */
(function(root){
 'use strict';
 const near=(p,anchor,radius,sameFloor=true)=>Array.isArray(anchor)&&anchor.length===3&&(!sameFloor||p.z===anchor[2])&&Math.max(Math.abs(p.x-anchor[0]),Math.abs(p.y-anchor[1]))<=radius;
 const region=(w,id,radius=12,below=false)=>(w.data?.sourcePlaces?.regions||[]).some(a=>a.id===id&&(below?w.player.z>=a.pos[2]&&near(w.player,a.pos,radius,false):near(w.player,a.pos,radius)));
 function modernTown(w){
  // These are verified named city anchors, NOT measured city boundaries.
  // First listening candidate: only safe tiles within 24 tiles on matching floor.
  const data=w.data?.sourcePlaces||{},cities=(data.towns||[]).filter(t=>/^city [1-4]$/i.test(t.sourceName||''));
  return cities.some(c=>[c.pos,...(data.boatAnchors||[]).filter(a=>a.townId===c.id).map(a=>a.pos)].some(p=>near(w.player,p,24)));
 }
 function beach(w,terrain){
  if(terrain.includes('beach'))return true;
  if(!terrain.includes('sand'))return false;
  const p=w.player;
  // A sand tile must actually be near loaded surface water; do not classify
  // every sand tile as desert, or the whole coastline as beach.
  if(p.z!==7)return false;
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if((dx||dy)&&(w.terrainAt?.(p.x+dx,p.y+dy,p.z)||[]).includes('water'))return true;
  return false;
 }
 class BattleActivity{
  constructor(hold=8000){this.hold=hold;this.world=null;this.until=-Infinity;}
  reset(){this.world=null;this.until=-Infinity;}
  observe(name,context){
   const w=context?.world;if(!w||!Number.isFinite(context.clock))return;
   if(this.world!==w){this.world=w;this.until=-Infinity;}
   const p=w.player,a=context.actor;
   if(!p||!a||p.z!==a.z||Math.max(Math.abs(p.x-a.x),Math.abs(p.y-a.y))>12)return;
   // Only actual HP loss observed by the existing successful damage hook,
   // and never menu selections, nearby wild idle actions, buffs or capture.
   if(name==='hit'&&!w.safe?.(p)&&!w.travelState?.()&&!w.story?.underwater)this.until=context.clock+this.hold;
  }
  active(w){return this.world===w&&Number.isFinite(w?.clock)&&w.clock<this.until&&!w.safe?.(w.player)&&!w.travelState?.()&&!w.story?.underwater;}
 }
 function resolve(w,calendar=w?.gameCalendar?.(),context={}){
  const p=w?.player;if(!p||!Number.isInteger(p.z)||!calendar)return null;
  const mode=w.travelState?.()?.mode,terrain=w.terrainAt?.(p.x,p.y,p.z)||[],night=calendar.phase==='night'||calendar.phase==='sunset';
  if(w._practice||w.gymBattle||w.story?.arena?.active||w.story?.arena?.pendingReturn)return 'music-arena';
  if(context.service==='shop')return 'music-shop';
  if(context.service==='pc')return 'music-pc';
  if(w.story?.underwater||terrain.includes('underwater'))return 'music-water';
  if(mode==='fly'||terrain.includes('air'))return 'music-sky';
  if(mode==='surf'||terrain.includes('water'))return 'music-beach';
  if(w.story?.safariOrigin)return 'music-safari';
  if(context.battle&&!w.safe?.(p)&&!mode)return 'music-battle';
  if(w.safe?.(p)){
   if(modernTown(w))return 'music-city';
   return night?'music-quiet':'music-town';
  }
  if(terrain.includes('pyramid')||region(w,'pyramid',12,true))return 'music-pyramid';
  if(terrain.includes('poison')||terrain.includes('toxic')||region(w,'poison',12,true))return 'music-underground';
  if(terrain.includes('desert')||region(w,'desert'))return 'music-desert';
  if(p.z>=9||w.story?.digitalRealmOrigin)return 'music-underground';
  if(p.z>7)return 'music-cave';
  if(beach(w,terrain))return 'music-beach';
  if(terrain.includes('snow')||p.z<7)return 'music-quiet';
  if(night)return 'music-dusk';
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
 const api=Object.freeze({resolve,Gate,BattleActivity,modernTown,beach});root.BBTKMusicScenes=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
