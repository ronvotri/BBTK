/* Source-backed designated passive slots: exact XML polls and Lua gates.
 * Bypass original learned-move suppression only for these designated slots. */
(function(root){
 'use strict';
 const W=root.BBTKCore.World,norm=root.BBTKCombat.norm,B=root.BBTKBalance;
 // Only a verified XML/Lua rule may select these archived monster-spell
 // variants. Never mutate the learned active plan or the shared source cache.
 const variants=Object.freeze({
  nativeBeam:{directions:[[201,1,-1],[202,6,1],[201,1,6],[202,-1,1]],area:{matrix:[[1,1,1],[1,1,1],[1,1,1],[1,1,1],[1,1,1],[1,1,1],[0,2,0]],directional:true,effect:null,impact:null,element:'normal'},sourceElement:'normal',forceKind:'damage',sourcePower:20},
  nativeFrost:{area:{matrix:[[1,1,1,1,1],[0,1,1,1,0],[0,1,1,1,0],[0,0,1,0,0],[0,0,2,0,0]],directional:true,effect:29,impact:null,element:'flying'},sourceElement:'flying',forceKind:'damage',sourcePower:7,hitStatus:{kind:'freeze',chance:.2,seconds:7,effect:142},reviewedHelpers:['doFreezeArea']},
  jynxFrost:{area:{matrix:[[1,1,1,1,1],[0,1,1,1,0],[0,1,1,1,0],[0,0,1,0,0],[0,0,2,0,0]],directional:true,effect:29,impact:null,element:'ice'},sourceElement:'ice',forceKind:'damage',sourcePower:7,hitStatus:{kind:'freeze',chance:.2,seconds:7,effect:142},reviewedHelpers:['doFreezeArea']},
  nativeRockRoll:{...B.reviewedFX.rocknrock,sourceElement:'normal',forceKind:'damage',sourcePower:9},
  nativeMimicWall:{...B.reviewedFX.mimicwall},
  nativeShredder:{...B.reviewedFX.shredderteam},
  // Original doProtect uses five seconds; retain the established 50% offline
  // protection budget and freeze voluntary pet movement/action via the bank.
  nativeSubstitute:{supportBuffs:{protect:.5,substituteLock:1},supportSeconds:5,outfit:1019,outfitSeconds:4.9,forceKind:'support'}
 });
 const blocked=W.prototype.statusBlocked;
 W.prototype.statusBlocked=function(actor,action='act'){
  return actor===this.pet&&this.sourceBuffValue('substituteLock')>0||blocked.call(this,actor,action);
 };
 W.prototype.reviewedOwnedPassiveMove=function(move,rule){
  // The learned actions/moves.lua Softboiled uses 132; the registered
  // monster-spell version uses 139. Select it only for the pinned rule.
  const softboiled=norm(move.move)==='softboiled'&&rule?.dispatch==='heal'&&rule.helper==='normal'&&rule.sha256==='a79871a2e4406c3c020537d16d494bceb9a82b9033d6ee67eb36f228f32bf4f6',variant=softboiled?{...B.reviewedFX.softboiled,caster:139}:variants[rule?.variant],reviewed=this.reviewedOwnedMove(variant?{...move,_sourceSpec:variant}:move);
  return {...reviewed,...(rule?.variant==='jynxFrost'?{type:'ice',cd:12}:{}),_sourceOwnedPassive:true,...(Number.isFinite(variant?.sourcePower)?{balance:{...reviewed.balance,power:Math.min(18,variant.sourcePower),status:variant.hitStatus?.kind||null}}:{})};
 };
 W.prototype.ownedSourcePassiveRule=function(species,move){
  if(!species||!move||typeof move.move!=='string'||norm(move.move)==='selfdestruction')return null;
  const rule=this.data.sourceOwnedPassives?.rules?.[species.dexBase||species.key]?.[norm(move.move)],variant=variants[rule?.variant],spec=variant||B.sourceSpec(move);
  // Rock n'Roll is registered in the archived monster XML/Lua independently
  // of the different "Rock n Rock" learned source key. A pinned native variant
  // is sufficient source evidence; all non-variant rules still require originalRule.
  if(!rule||!spec||(!move.originalRule&&!variant))return null;
  if(rule.variant==='jynxFrost'&&((species.dexBase||species.key)!=='jynx'||norm(move.move)!=='frostbreath'||rule.ownerBalance!==true||rule.chance!==15||rule.innerChance!==100||rule.interval!==2000||rule.cooldown!==12||rule.helper!=='ice'||rule.sha256!=='0b05f1f66824a6ab72c570c50f6108c0dbe9f17b8a6f82a15b367f1fabed9ab9'))return null;
  const valid=rule.dispatch==='special'?spec.special===(rule.special||'sleepTalk')&&['sleepTalk','charm','wall','clones'].includes(spec.special):rule.dispatch==='timed'?!!(spec.timed||spec.sequence):rule.dispatch==='status'?!!(spec.sourceStatusSeconds&&!spec.timed&&!spec.sequence):rule.dispatch==='buff'?!!spec.supportBuffs:rule.dispatch==='heal'?!!spec.heal:rule.dispatch==='direct'?!!((spec.single||spec.area)&&!spec.special&&!spec.timed&&!spec.sequence&&!spec.statusOnly&&!spec.supportBuffs&&!spec.heal&&!spec.sleepStrike&&(!spec.wakeSleep||rule.wakeSleep===true)):false;
  return valid?rule:null;
 };
 // Lua getChanceCast('none') bypasses the typed gate and only this gate receives the temporary 1.5 multiplier.
 W.prototype.ownedSourcePassiveInnerChance=function(rule){return Math.min(100,rule.innerChance*(rule.helper==='none'&&this.sourceBuffValue('passiveChance')>0?1.5:1));};
 W.prototype.tickOwnedSourcePassives=function(){
  if(!this.data.sourceOwnedPassives||this.manualTargetHeld?.()||this._ownedPassiveRunning||!this.summoned||this.travelState?.()||this.petOrder||this.pendingCast||this.player.hp<=0||(this.swapUntil||0)>this.clock||(this.castReadyAt||0)>this.clock)return false;
  const member=this.team[this.active],species=this.form(),hit=this._passiveThreat;
  // A defensive proc has its own target. Keep capture selection and basic attacks untouched.
  const target=this.target?.alive?this.target:
   hit&&hit.member===member&&hit.pet===this.pet&&hit.until>this.clock&&!this.isShiny(hit.actor)&&!this.detectShiny?.() ? hit.actor:null;
  if(!member||member.hp<=0||!target?.alive||!this.wild.includes(target)||target.z!==this.pet.z||this.player.z!==this.pet.z||this.safe(this.player)||this.safe(this.pet)||this.safe(target)||this.distance(this.player,target)>12||this.distance(this.player,this.pet)>12||this.isShiny(target)&&this.autoAttack||this.autoAttack&&this.detectShiny())return false;
  // startTimedMove replaces a previous sequence by this actor. A proc must never
  // cancel an in-flight active (or passive) cast or change its facing/animation.
  if(this._timedMoves?.some(e=>e.caster===this.pet&&e.companion&&this.timedMoveValid(e)))return false;
  const moves=this.combatProfile().passive,bank=this.combatBank(),statuses=this.actorStatuses(this.pet);
  for(const move of moves){
   const rule=this.ownedSourcePassiveRule(species,move);if(!rule||member.level<move.lvl||(bank[move.index]||0)>this.clock)continue;
   if(rule.condition==='sleep'){
    if(!statuses.sleep?.remaining||['freeze','silence','fear','paralyze'].some(k=>statuses[k]?.remaining>0))continue;
   }else if(this.statusBlocked(this.pet)||rule.condition==='injured'&&member.hp>=100)continue;
   const reviewed=this.reviewedOwnedPassiveMove(move,rule),spec=B.sourceSpec(reviewed),offensive=['timed','status','direct'].includes(rule.dispatch)||rule.dispatch==='special'&&spec.special==='sleepTalk';
   if(!this.lineOfSight(this.pet,target)||offensive&&(this.distance(this.pet,target)>this.combatMoveRange(reviewed)||!this.sourceCastPosition(reviewed,this.pet,target)))continue;
   const runtime=this._ownedPassivePoll||(this._ownedPassivePoll=new WeakMap());
   let poll=runtime.get(member);if(!poll){poll=new Map();runtime.set(member,poll);}
   const key=species.key+':'+move.index;
   if(rule.condition!=='sleep'&&!poll.has(key)){poll.set(key,this.clock+rule.interval);continue;}
   if((poll.get(key)||0)>this.clock)continue;
   poll.set(key,this.clock+rule.interval);
   const roll=()=>1+Math.min(99,Math.max(0,Math.floor(this.random()*100)));
   if(roll()>rule.chance||roll()>this.ownedSourcePassiveInnerChance(rule))continue;
   if((rule.requiresUnprotected||rule.variant==='nativeSubstitute')&&this.sourceBuffValue('protect')>0)continue;
   this._ownedPassiveRunning=true;
   try{
    let ok=false;
    if(rule.dispatch==='special')ok=this.performSourceSpecial(reviewed,this.pet,target);
    else if(rule.dispatch==='timed'){
     // The active dispatcher faces the target before building live-direction phases.
     this.beginActorAction(this.pet,reviewed,650,target);
     const prepared=this.takeSourceFocus(reviewed);
     ok=this.startTimedMove(spec.sourceElement?{...prepared,type:spec.sourceElement}:prepared,this.pet,target);
    }else if(rule.dispatch==='direct'){
     this.beginActorAction(this.pet,reviewed,650,target);
     const prepared=this.takeSourceFocus(reviewed);
     const hit=this.prepareOwnedWakeHit(spec.sourceElement?{...prepared,type:spec.sourceElement}:prepared,target);
     ok=this.performOwnedDirectDamage(hit.move,target,hit.wake);
    }else if(rule.dispatch==='status')ok=this.applySourceStatusArea(reviewed,target);
    else if(rule.dispatch==='buff')ok=this.applyReviewedOwnedBuff(reviewed,spec);
    else if(rule.dispatch==='heal')ok=this.sourceHeal(reviewed);
    if(!ok)continue;
    bank[move.index]=this.clock+(this.sourceCooldownMs?.(reviewed.cd)??reviewed.cd*1000);
    this.castReadyAt=this.clock+450;if(rule.dispatch!=='timed'&&rule.dispatch!=='direct')this.beginActorAction(this.pet,reviewed,650,offensive?target:undefined);
    this.message('Bị động · '+move.move);
    this._lastOwnedPassive={move:move.move,at:this.clock,index:move.index};
    return true;
   }finally{this._ownedPassiveRunning=false;}
  }
  return false;
 };
 const receiveHit=W.prototype.receiveSourceHit;
 W.prototype.receiveSourceHit=function(amount,actor,...args){
  const landed=receiveHit.call(this,amount,actor,...args);
  if(landed>0&&this.summoned&&actor?.alive&&!actor.gym&&!actor.arena&&!actor.campaign&&this.wild.includes(actor)&&!this.isShiny(actor)){
   this._passiveThreat={actor,member:this.team[this.active],pet:this.pet,until:this.clock+5000};
  }
  return landed;
 };
 const tick=W.prototype.tick;W.prototype.tick=function(ms){const result=tick.call(this,ms);this.tickOwnedSourcePassives();return result;};
})(typeof globalThis!=='undefined'?globalThis:this);
