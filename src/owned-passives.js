/* Owner source-backed passive migration: XML poll + original Lua condition.
 * First reviewed skill: Sleep Talk. Other generic slots are not marked restored. */
(function(root){
 'use strict';
 const W=root.BBTKCore.World,norm=root.BBTKCombat.norm;
 W.prototype.ownedSourcePassiveRule=function(species,move){
  if(!species||!move||!move.originalRule)return null;
  const rule=this.data.sourceOwnedPassives?.rules?.[species.dexBase||species.key]?.[norm(move.move)];
  return rule?.condition==='sleep'&&root.BBTKBalance.sourceSpec(move)?.special==='sleepTalk'?rule:null;
 };
 W.prototype.tickOwnedSourcePassives=function(){
  if(!this.data.sourceOwnedPassives||this._ownedPassiveRunning||!this.summoned||this.travelState?.()||this.petOrder||this.pendingCast||this.player.hp<=0||(this.swapUntil||0)>this.clock||(this.castReadyAt||0)>this.clock)return false;
  const target=this.target,member=this.team[this.active],species=this.form();
  if(!member||member.hp<=0||!target?.alive||!this.wild.includes(target)||this.safe(this.player)||this.safe(this.pet)||this.safe(target)||this.distance(this.player,target)>12||this.isShiny(target)&&this.autoAttack||this.autoAttack&&this.detectShiny())return false;
  const moves=this.combatProfile().passive,bank=this.combatBank(),statuses=this.actorStatuses(this.pet);
  for(const move of moves){
   const rule=this.ownedSourcePassiveRule(species,move);if(!rule||member.level<move.lvl||(bank[move.index]||0)>this.clock)continue;
   if(!statuses.sleep?.remaining||['freeze','silence','fear','paralyze'].some(k=>statuses[k]?.remaining>0))continue;
   const reviewed={...move,kind:'damage',cd:Math.round(Math.max(5,Math.min(26,(move.cd||12)*.55))),_sourceOwnedPassive:true};
   if(this.distance(this.pet,target)>this.combatMoveRange(reviewed)||!this.lineOfSight(this.pet,target)||!this.sourceCastPosition(reviewed,this.pet,target))continue;
   const runtime=this._ownedPassivePoll||(this._ownedPassivePoll=new WeakMap());
   let poll=runtime.get(member);if(!poll){poll=new Map();runtime.set(member,poll);}
   const key=species.key+':'+move.index;if((poll.get(key)||0)>this.clock)continue;
   poll.set(key,this.clock+rule.interval);
   const random=()=>this.random(),roll=()=>1+Math.min(99,Math.max(0,Math.floor(random()*100)));
   if(roll()>rule.chance||roll()>rule.innerChance)continue;
   this._ownedPassiveRunning=true;
   try{
    // The same special dispatcher, native effects and damage pipeline used
    // by reviewed active moves; never route through a generic stat bonus.
    const ok=this.performSourceSpecial(reviewed,this.pet,target);if(!ok)continue;
    bank[move.index]=this.clock+(this.sourceCooldownMs?.(reviewed.cd)??reviewed.cd*1000);
    this.castReadyAt=this.clock+450;this.beginActorAction(this.pet,reviewed,650,target);
    this.message('Bị động · '+move.move);
    this._lastOwnedPassive={move:move.move,at:this.clock,index:move.index};
    return true;
   }finally{this._ownedPassiveRunning=false;}
  }
  return false;
 };
 const tick=W.prototype.tick;W.prototype.tick=function(ms){const result=tick.call(this,ms);this.tickOwnedSourcePassives();return result;};
})(typeof globalThis!=='undefined'?globalThis:this);
