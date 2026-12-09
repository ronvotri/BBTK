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
  const type=typeof move.type==='string'?move.type.toLowerCase():'';
  return types.has(type)?'cast.'+type:'cast.generic';
 }
 const creatureEvents=new Set(['hit','knockout','summon']);
 const cryGains=Object.freeze({hit:.35,knockout:.55,summon:.75});
 function cryDex(w,actor,member){
  const species=member?w.catalog?.[member.key]:actor===w.pet?(w.form?.()||w.catalog?.[w.team?.[w.active]?.key]):(w.wildSpecies?.(actor)||w.catalog?.[actor?.shinyKey||actor?.name]);
  return Number.isInteger(species?.id)&&species.id>=1&&species.id<=251?species.id:null;
 }
 function install(proto,{activeWorld,emit}){
  if(!proto||typeof activeWorld!=='function'||typeof emit!=='function'||installed.has(proto))return false;
  installed.add(proto);
  const active=w=>{try{return activeWorld()===w;}catch{return false;}};
  const send=(w,event,actor=w.player,details={})=>{
   try{if(!active(w)||!sameFloorNear(w.player,actor))return;emit(event,{world:w,clock:w.clock,actor:pos(actor),dexId:creatureEvents.has(event)?cryDex(w,actor,details.member):null,fatal:details.fatal===true});}catch{/* Audio must never throw into combat or movement. */}
  };
  function wrap(name,make){const prev=proto[name];if(typeof prev==='function')proto[name]=make(prev);}
  wrap('move',prev=>function(dx,dy,...rest){
   const before=active(this)?pos(this.player):null;
   const result=prev.call(this,dx,dy,...rest),after=this.player;
   if(before&&result===true&&!this.travelling&&sameFloorNear(before,after,1)&&(before.x!==after.x||before.y!==after.y))send(this,'step');
   return result;
  });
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
   if(result===true&&(mode==='release'||mode==='recall'))send(this,mode==='release'?'summon':'recall',actor,{member});
   return result;
  });
  wrap('catchTarget',prev=>function(...args){
   // Read the existing target only for the current visible world. No call
   // to storyState(), item mutation, capture RNG, or extra catch attempt.
   const target=active(this)?(this.target||this.nearestFainted?.()):null;
   const fainted=target?.fainted,captures=this.captures;
   const result=prev.apply(this,args);
   if(target&&fainted&&!target.fainted){
    send(this,'capture.throw',target);
    send(this,result===true&&this.captures>captures?'capture.success':'capture.fail',target);
   }
   return result;
  });
  return true;
 }
 const gaps=Object.freeze({step:160,cast:150,hit:2200,knockout:250,summon:200,recall:200,capture:0,ui:90});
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
   // Never use a random monster voice for a Pokémon; an unknown/unavailable
   // cry is silent. Do not play the hit cry immediately before the KO cry.
   if(cry&&(!Number.isInteger(dexId)||!Object.hasOwn(this.cryByDex,dexId)||group==='hit'&&fatal))return false;
   const ids=cry?[this.cryByDex[dexId]]:this.routes[name]||(group==='cast'?this.routes['cast.generic']:null);
   if(!Array.isArray(ids)||!ids.length)return false;
   const key=group==='capture'?name:group,previous=this.last.get(key);
   if(previous!==undefined&&(clock<previous||clock-previous<gaps[group]))return false;
   const asset=ids[this.sequence%ids.length];
   // Preserve original cries and footsteps at native pitch.
   const rate=1,gain=cry?cryGains[group]:1;
   this.sequence=(this.sequence+1)%1000000;
   this.last.set(key,clock);
   try{Promise.resolve(this.mixer.play(asset,{rate,gain})).catch(()=>{});}catch{}
   return true;
  }
  reset(){this.world=null;this.last.clear();this.mixer?.stopAll();}
 }
 const api={install,castEvent,cryDex,cryGains,Director};root.BBTKAudioEvents=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
