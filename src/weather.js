/* Owner-approved Living World visual weather v1. No gameplay RNG, state writes,
 * external API, independent wall clock or changes to the original terrain. */
(function(root){
 'use strict';
 const SLOT_MINUTES=360,FADE_MINUTES=20,MAX_DAY=1000000000;
 const labels=Object.freeze({clear:'Trời quang',cloudy:'Nhiều mây',rain:'Mưa',storm:'Giông sét',fog:'Sương mù',snow:'Tuyết rơi'});
 const icons=Object.freeze({clear:'☀',cloudy:'☁',rain:'🌧',storm:'⛈',fog:'≋',snow:'❄'});
 const table=rows=>Object.freeze(rows.map(row=>Object.freeze(row)));
 const profiles=Object.freeze({
  temperate:table([['clear',45],['cloudy',25],['rain',20],['storm',5],['fog',5]]),
  snow:table([['clear',40],['cloudy',30],['snow',25],['fog',5]]),
  desert:table([['clear',75],['cloudy',20],['rain',5]])
 });
 const cap=(n,a,b)=>Math.max(a,Math.min(b,n));
 function hash(n){let x=n>>>0;x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return (x^(x>>>16))>>>0;}
 function choose(ticket,profile='temperate'){
  if(!Number.isInteger(ticket)||ticket<0||ticket>=100||!Object.hasOwn(profiles,profile))throw RangeError('Invalid weather ticket');
  for(const [name,weight] of profiles[profile]){if(ticket<weight)return name;ticket-=weight;}
  throw Error('Weather weights');
 }
 function forecast(slot,profile='temperate'){return choose(Math.floor(hash((slot+1)^0x57454154)/4294967296*100),profile);}
 function at(calendar,profile='temperate',period=3600000){
  if(!calendar||!Number.isSafeInteger(calendar.day)||calendar.day<1||calendar.day>MAX_DAY||!Number.isFinite(calendar.minute)||!Object.hasOwn(profiles,profile))throw RangeError('Invalid weather calendar');
  const minute=cap(Number.isFinite(calendar.dayMs)&&period>0?calendar.dayMs*1440/period:calendar.minute,0,1439.999999);
  const slot=(calendar.day-1)*4+Math.floor(minute/SLOT_MINUTES),elapsed=minute%SLOT_MINUTES;
  const type=forecast(slot,profile),previous=slot===0?type:forecast(slot-1,profile),mix=type===previous?1:cap(elapsed/FADE_MINUTES,0,1);
  const t=mix*mix*(3-2*mix),amounts={clear:0,cloudy:0,rain:0,storm:0,fog:0,snow:0};
  amounts[previous]+=1-t;amounts[type]+=t;
  return {day:calendar.day,slot,minute,type,previous,mix:t,profile,amounts,nextMinute:(Math.floor(minute/SLOT_MINUTES)+1)*SLOT_MINUTES%1440};
 }
 function instance(w){return !!(w?._practice||w?.gymBattle||w?.story?.arena?.active||w?.story?.arena?.pendingReturn||w?.story?.digitalRealmOrigin||w?.story?.safariOrigin||w?.story?.underwater||w?.travelling);}
 function exposureAt(w,x,y,z=w?.player?.z){
  const map=w?.data?.world;
  if(z!==7||instance(w)||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||!map?.pack?.chunks||!map.loaded||typeof map.tileAt!=='function')return 'unknown';
  const cx=Math.floor(x/32),cy=Math.floor(y/32),ground=cx+','+cy+',7';
  if(Object.hasOwn(map.pack.chunks,ground)&&!map.loaded.has(ground))return 'unknown';
  if(!map.tileAt(x,y,7))return 'unknown';
  for(let roof=0;roof<7;roof++){
   const k=cx+','+cy+','+roof;
   if(!Object.hasOwn(map.pack.chunks,k))continue;
   if(!map.loaded.has(k))return 'unknown';
   if(map.tileAt(x,y,roof))return 'covered';
  }
  return 'open';
 }
 function exposedTile(w,x,y,z=w?.player?.z){return exposureAt(w,x,y,z)==='open';}
 function profileAt(w){
  const p=w?.player;if(!p||p.z!==7)return 'temperate';
  const terrain=w.terrainAt?.(p.x,p.y,p.z)||[];
  // Only existing explicit terrain tags. Never infer desert from beaches.
  if(terrain.includes('snow'))return 'snow';
  if(terrain.includes('desert'))return 'desert';
  return 'temperate';
 }
 function resolve(w){
  const p=w.player,calendar=w.gameCalendar(),profile=profileAt(w),sample=at(calendar,profile,root.BBTKLighting?.referenceConfig?.periodMs||3600000);
  const exposure=p?exposureAt(w,p.x,p.y,p.z):'unknown';
  return {...sample,exposed:exposure==='open',covered:exposure==='covered'};
 }
 function ambient(base,state,influence,enabled=true){
  if(!enabled||!state?.exposed||!Number.isFinite(base))return base;
  const a=state.amounts,loss=(a.cloudy*20+a.rain*36+a.storm*50+a.fog*16+a.snow*20)*cap(Number(influence)||0,0,1);
  // Preserve the player's maximum lighting influence, Flash and cave light.
  return Math.min(base,Math.max(Math.round(255*(1-cap(Number(influence)||0,0,1))),Math.round(base-loss)));
 }
 function ambience(state){if(!state?.exposed&&!state?.covered)return null;const a=state.amounts;if(a.rain+a.storm>=.5)return 'rain';if(state.exposed&&a.snow+a.cloudy+a.fog>=.65)return 'wind';return null;}
 // Unapproved balance candidate. Read-only calculator, not connected to
 // combat or UI damage. Explicit activation is a later owner-approved change.
 const draftBattleRules=Object.freeze({water:Object.freeze({rain:.1,storm:.1}),fire:Object.freeze({rain:-.1,storm:-.1}),electric:Object.freeze({storm:.1}),ice:Object.freeze({snow:.1})});
 function draftBattleFactor(w,type,caster,target){
  if(!w?.player||typeof w.gameCalendar!=='function'||!caster||!target||caster.z!==target.z||caster.z!==w.player.z||instance(w)||caster.gym||caster.arena||caster.campaign||target.gym||target.arena||target.campaign)return 1;
  const rule=Object.hasOwn(draftBattleRules,type)?draftBattleRules[type]:null;if(!rule)return 1;
  if(w.safe?.(caster)||w.safe?.(target)||!exposedTile(w,caster.x,caster.y,caster.z)||!exposedTile(w,target.x,target.y,target.z))return 1;
  const state=resolve(w);let delta=0;
  for(const [kind,amount]of Object.entries(rule))delta+=amount*state.amounts[kind];
  return cap(1+delta,.9,1.1);
 }
 const api={SLOT_MINUTES,FADE_MINUTES,profiles,labels,icons,hash,choose,forecast,at,instance,exposureAt,exposedTile,profileAt,resolve,ambient,ambience,draftBattleRules,draftBattleFactor};
 root.BBTKWeather=Object.freeze(api);if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
