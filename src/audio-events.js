/* Semantic audio events. Audio is an observer of completed actions, not a
 * gameplay input. Install only in the browser host when reviewed assets exist.
 * No network, saved fields, game RNG, simulated hits, or UI click spam.
 */
(function(root){
 'use strict';
 const types=new Set(['normal','fire','water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','steel','dark','fairy']);
 const installed=new WeakSet();
 const pos=a=>a?{x:a.x,y:a.y,z:a.z}:null;
 const sameFloorNear=(a,b,range=12)=>!!a&&!!b&&a.z===b.z&&Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))<=range;
 function castEvent(move){
  if(!move?.move)return 'cast.basic';
  const name=String(move.move).toLowerCase().replace(/[^a-z0-9]/g,''),type=String(move.type||'').toLowerCase();
  // First use the actual move identity for recognizable physical/utility
  // actions; elemental punches/beams keep their actual elemental texture.
  if(/^(recover|roost|rest|softboiled|milkdrink|synthesis|moonlight|morningsun|healpulse|wish|refresh|slackoff|aquaring|ingrain|healbell)$/.test(name)||/^(heal|recover)/.test(name))return 'cast.heal';
  if(/powder|spore|poisonpowder|stunspore/.test(name))return 'cast.powder';
  if(/^(bite|crunch|hyperfang|superfang|poisonfang|leechlife|lick)$/.test(name))return 'cast.bite';
  if(/^(scratch|cut|slash|furycutter|furyswipes|nightslash|xscissor|airslash|aerialace|razorleaf|leafblade|metalclaw|shadowclaw)$/.test(name))return 'cast.slash';
  if(/^(raindance|watersport)$/.test(name))return 'cast.water';
  if(/^(sunnyday|flamecharge)$/.test(name))return 'cast.fire';
  if(move.kind==='support'||/^(agility|swordsdance|harden|protect|defensecurl|focusenergy|irondefense|wardog|withdraw|barrier|reflect|lightscreen|growl|tailwhip)$/.test(name))return 'cast.buff';
  return types.has(type)?'cast.'+type:'cast.generic';
 }
 function travelMode(w){return w.story?.underwater?'dive':w.travelState?.()?.mode||(w.story?.skiing?'ski':null);}
 function movementEvent(w){const mode=travelMode(w);return ['fly','surf','dive','ride','bike','ski'].includes(mode)?'travel.'+mode:'step';}
 function isVisibleShiny(w,a){
  if(!a?.alive||a.fainted||a.z!==w.player?.z||w.safariDittoHidden?.(a))return false;
  const form=w.wildSpecies?.(a)||w.catalog?.[a.shinyKey||a.name];return !!form?.shiny;
 }
 class ShinyEntrance{
  constructor(){this.world=null;this.seen=new WeakSet();}
  forget(w,actor){if(this.world===w&&actor&&typeof actor==='object')this.seen.delete(actor);}
  observe(w,actors,emit){
   if(this.world!==w){this.world=w;this.seen=new WeakSet();}
   const pending=[];
   for(const actor of actors||[]){if(!isVisibleShiny(w,actor)){this.seen.delete(actor);continue;}if(!this.seen.has(actor)&&sameFloorNear(w.player,actor,24))pending.push(actor);}
   if(!pending.length||!emit(pending[0]))return false;
   for(const actor of pending)this.seen.add(actor);return true;
  }
 }
 const creatureEvents=new Set(['knockout','summon']);
 const speciesEvents=new Set(['hit',...creatureEvents]);
 const cryGains=Object.freeze({knockout:.55,summon:.75});
 function cryDex(w,actor,member){
  const species=member?w.catalog?.[member.key]:actor===w.pet?(w.form?.()||w.catalog?.[w.team?.[w.active]?.key]):(w.wildSpecies?.(actor)||w.catalog?.[actor?.shinyKey||actor?.name]);
  return Number.isInteger(species?.id)&&species.id>=1&&species.id<=251?species.id:null;
 }
 function install(proto,{activeWorld,emit,onShinyRoll}){
  if(!proto||typeof activeWorld!=='function'||typeof emit!=='function'||installed.has(proto))return false;
  installed.add(proto);
  const active=w=>{try{return activeWorld()===w;}catch{return false;}};
  const send=(w,event,actor=w.player,details={})=>{
   try{if(!active(w)||!sameFloorNear(w.player,actor))return;emit(event,{world:w,clock:w.clock,actor:pos(actor),dexId:speciesEvents.has(event)?cryDex(w,actor,details.member):null,fatal:details.fatal===true});}catch{/* Audio must never throw into combat or movement. */}
  };
  function wrap(name,make){const prev=proto[name];if(typeof prev==='function')proto[name]=make(prev);}
  wrap('move',prev=>function(dx,dy,...rest){
   const before=active(this)?pos(this.player):null;
   const result=prev.call(this,dx,dy,...rest),after=this.player;
   if(before&&result===true&&!this.travelling&&sameFloorNear(before,after,1)&&(before.x!==after.x||before.y!==after.y))send(this,movementEvent(this));
   return result;
  });
  // Observe successful vertical travel without replacing the original Promise.
  for(const [method,event] of [['changeAltitude','travel.fly'],['dive',null]])wrap(method,prev=>function(...args){
   const result=prev.apply(this,args),done=ok=>{if(ok===true)send(this,event||movementEvent(this));};
   if(result&&typeof result.then==='function')result.then(done,()=>{}).catch(()=>{});else done(result);
   return result;
  });
  wrap('rollWildShiny',prev=>function(actor,...rest){const result=prev.call(this,actor,...rest);try{if(active(this))onShinyRoll?.(this,actor);}catch{}return result;});
  wrap('beginActorAction',prev=>function(actor,move,...rest){
   const result=prev.call(this,actor,move,...rest);
   // The actual action path is used by manual casts, basics, wild skills,
   // queued approaches and passives. A failed input never calls this path.
   if(actor?.actionBorn===this.clock&&actor.actionUntil>this.clock)send(this,castEvent(move),actor);
   return result;
  });
  wrap('damage',prev=>function(target,amount,...rest){
   const hp=target?.hp,alive=target?.alive;
   const result=prev.call(this,target,amount,...rest);
   if(alive&&Number.isFinite(hp)&&Number.isFinite(target?.hp)&&target.hp<hp){
    send(this,'hit',target,{fatal:!target.alive});if(!target.alive)send(this,'knockout',target);
   }
   return result;
  });
  wrap('receiveSourceHit',prev=>function(value,attacker,...rest){
   const member=this.team?.[this.active],hp=member?.hp;
   const result=prev.call(this,value,attacker,...rest);
   if(result>0&&Number.isFinite(hp)&&Number.isFinite(member?.hp)&&member.hp<hp){
    send(this,'hit',this.pet,{fatal:member.hp===0});if(member.hp===0)send(this,'knockout',this.pet);
   }
   return result;
  });
  wrap('playBallVisual',prev=>function(member,actor,mode,...rest){
   const result=prev.call(this,member,actor,mode,...rest);
   if(result===true&&(mode==='release'||mode==='recall')){
    send(this,mode==='release'?'summon':'recall',actor,{member});
    if(mode==='release'&&this.catalog?.[member?.key]?.shiny)send(this,'shiny.appear',actor);
   }
   return result;
  });
  wrap('catchTarget',prev=>function(...args){
   // Read the existing target only for the current visible world. No call
   // to storyState(), item mutation, capture RNG, or extra catch attempt.
   const target=active(this)?(this.target||this.nearestFainted?.()):null;
   const fainted=target?.fainted;
   const result=prev.apply(this,args);
   if(target&&fainted&&!target.fainted)send(this,'capture.throw',target);
   // Result audio is emitted by the first visible reaction frame, not by RNG resolution.
   return result;
  });
  return true;
 }
 const gaps=Object.freeze({step:160,cast:150,hit:160,knockout:250,summon:200,recall:200,capture:0,ui:90,'shiny.appear':800,'travel.fly':600,'travel.surf':260,'travel.dive':340,'travel.ride':180,'travel.bike':230,'travel.ski':250});
 class Director{
  constructor(mixer,routes={},cryByDex={}){
   this.mixer=mixer;this.routes=routes;this.cryByDex=cryByDex;this.world=null;this.last=new Map();this.sequence=0;
  }
  event(name,{world,clock,actor,dexId,fatal=false}={}){
   if(typeof name!=='string'||!world||!Number.isFinite(clock)||clock<0||!this.mixer)return false;
   if(world!==this.world){this.world=world;this.last.clear();this.mixer.stopAll();}
   const group=name.startsWith('cast.')?'cast':name.startsWith('capture.')?'capture':name;
   if(!Object.hasOwn(gaps,group))return false;
   const cry=creatureEvents.has(group);
   // Only summon/KO use actual species cries. HP loss is a non-vocal
   // impact, including fatal hits; no human/creature groan during combat.
   if(cry&&(!Number.isInteger(dexId)||!Object.hasOwn(this.cryByDex,dexId)))return false;
   const ids=cry?[this.cryByDex[dexId]]:this.routes[name]||(group==='cast'?this.routes['cast.generic']:null);
   if(!Array.isArray(ids)||!ids.length)return false;
   const key=group==='capture'?name:group,previous=this.last.get(key);
   if(previous!==undefined&&(clock<previous||clock-previous<gaps[group]))return false;
   const asset=ids[this.sequence%ids.length];
   // Preserve original cries and footsteps at native pitch.
   const rate=1,gain=cry?cryGains[group]:1;
   this.sequence=(this.sequence+1)%1000000;
   this.last.set(key,clock);
   try{Promise.resolve(this.mixer.play(asset,{rate,gain,...(name==='capture.success'||name==='capture.fail'?{priority:true,maxDelayMs:150}:{})})).catch(()=>{});}catch{}
   return true;
  }
  reset(world=null){this.world=world;this.last.clear();this.mixer?.stopAll();}
 }
 const api={install,castEvent,cryDex,cryGains,travelMode,movementEvent,ShinyEntrance,Director};root.BBTKAudioEvents=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
