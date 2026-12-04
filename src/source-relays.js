/* Literal Lua relay bindings. Original cooldown indexes and all queues stay local. */
(function(root){
 const W=root.BBTKCore.World,B=root.BBTKBalance,norm=root.BBTKCombat.norm;
 const enabled=w=>w.data.sourceRelays?.schema===1;
 const spec=m=>B.sourceSpec(m);
 W.prototype.relayRule=function(move){return move?.originalRule&&this.data.sourceRelays?.rules[norm(move.move||'')];};
 W.prototype.relayActorValid=function(context,actor){
  if(!this.timedMoveValid(context)||!actor||actor.z!==context.origin.z||this.safe(actor)||!this.lineOfSight(context.origin,actor)||this.distance(context.origin,actor)>6)return false;
  if(actor===this.pet)return this.team[this.active].hp>0;
  return actor.alive&&this.wild.includes(actor)&&(!this.isShiny(actor)||!this.autoAttack&&actor===this.target)&&!!actor.gym===!!context.targetGym&&!!actor.arena===!!context.targetArena&&!!actor.campaign===!!context.targetCampaign;
 };
 // Native isEnemy redirects a follower's faction to its stored owner. Keep
 // the real caster position and lifetime; never impersonate the owned actor.
 W.prototype.sourceFollowOwner=function(actor){
  const f=this._sourceFollow;return f&&f.until>this.clock&&f.pet===this.pet&&f.member===this.team[this.active]&&f.form===this.form().key&&f.z===this.pet.z&&f.chosen.some(r=>r.actor===actor)?this.pet:null;
 };
 const relayHit=W.prototype.hitBalancedMove;
 W.prototype.hitBalancedMove=function(move,target,primary,budget=null,rollStatus=true){
  if(!move._sourceRelayAlly)return relayHit.call(this,move,target,primary,budget,rollStatus);
  const bank=move._sourceRelayBudget,allowed=Math.min(bank?.remaining??20,budget??this.balancedMoveAmount(move,target,primary));
  if(allowed<=0)return 0;const hit=relayHit.call(this,move,target,primary,allowed,rollStatus);if(bank)bank.remaining=Math.max(0,bank.remaining-hit);return hit;
 };
 W.prototype.applyRelayHelper=function(move,actor){
  const s=spec(move);if(!s)return false;
  if(this.sourceFollowOwner(actor)&&(s.supportAreaEffect!==undefined||norm(move.move)==='healarea')){
   const own=this.pet,dx=Math.abs(actor.x-own.x),dy=Math.abs(actor.y-own.y);
   // Original rounded seven-by-seven ally helper, centred on the follower.
   if(own.z!==actor.z||dx>3||dy>3||dx+dy>4||this.safe(own)||!this.lineOfSight(actor,own))return false;
   if(s.heal){const focused=this.wildBuffValue(actor,'focus')>0;this.healSourceActor(own,s.heal.balanced*(focused?s.heal.focus||1:1));if(focused)delete this.wildBuffBank(actor).values.focus;this.sequenceEffect(23,own);}
   else if(s.sourceCleanse){for(const name of s.sourceCleanse)delete this.actorStatuses(own)[name];}
   else{const focused=s.supportFocusSeconds&&this.wildBuffValue(actor,'focus')>0;this.setSourceBuffs(focused?{...s,supportSeconds:s.supportFocusSeconds}:s);if(focused)delete this.wildBuffBank(actor).values.focus;}
   if(s.supportAreaEffect!==undefined)this.sequenceEffect(s.supportAreaEffect,own);return true;
  }
  if(s.heal)return this.sourceHeal(move,actor);
  if(actor!==this.pet)return this.castWildSupport(actor,move,{relay:true});
  if(s.sourceCleanse)return this.sourceEmergency(s);
  if(s.sourceFollow)return this.sourceFollowMe(s);
  if(s.special==='charm')return this.performSourceSpecial(move,actor,actor);
  if(s.supportBuffs){let adjusted=s;if(s.supportFocusSeconds&&this.sourceBuffValue('focus')){delete this.sourceBuffBank().values.focus;adjusted={...s,supportSeconds:s.supportFocusSeconds};}this.setSourceBuffs(adjusted);if(s.supportAreaEffect!==undefined)this.sourceSupportArea(s.supportAreaEffect);this.playMoveEffect(move,actor,actor);return true;}
  return false;
 };
 W.prototype.replaySourceRelay=function(move,actor,target,kind){
  const s=spec(move);if(!s)return false;
  if(this.sourceFollowOwner(actor)){
   if(kind==='target'&&target===this.pet)return false;
   move={...move,_sourceRelayAlly:true};
  }
  const old=this._sourceRelayRunning;this._sourceRelayRunning=true;
  try{
   if(s.special==='clones'||s.sourceFollow)return false;
   if(move.kind==='support'||s.supportBuffs||s.heal||s.sourceCleanse)return this.applyRelayHelper(move,actor);
   // A second independent clone group would replace the active decoy group.
   // Do not fabricate that unsupported native ownership model.
   if(s.special==='clones'||s.sourceFollow)return false;
   if(s.statusOnly){
    const context=this.sourceContext(actor,target,move),cells=B.sourceAreaCells(move,actor,target),targets=(actor===this.pet||move._sourceRelayAlly)?[target,...this.wild.filter(a=>a!==target)]:[this.pet];this.playMoveEffect(move,target||actor,actor);let count=0;
    for(const recipient of targets){if(count>=8)break;if(!recipient||!this.stormTargetValid(context,recipient,actor)||cells&&!cells.some(p=>p.x===recipient.x&&p.y===recipient.y&&p.z===recipient.z))continue;count++;
     if(s.hitStatuses?.length)this.sourceStatuses(move,recipient,actor);else this.applyStatus(recipient,s.statusOnly,(s.sourceStatusSeconds||2.5)*1000);
    }return true;
   }
   if(s.special)return this.performSourceSpecial(move,actor,target);
   if(s.sleepStrike)return this.sourceSleepStrike(move,actor,target);
   return this.executeSourcePlan(move,actor,target,s);
  }finally{this._sourceRelayRunning=old;}
 };
 W.prototype.relayCloneHelper=function(move,clone){
  const s=spec(move);if(!s)return;
  clone.relayBuffs=clone.relayBuffs||{};
  if(s.heal){const max=clone.maxHp||100,focused=clone.relayBuffs.focus?.until>this.clock;clone.hp=Math.min(max,clone.hp+max*s.heal.balanced*(focused&&s.heal.focus||1));if(focused)delete clone.relayBuffs.focus;if(s.heal.selfSleep){const seconds=s.heal.variants?.[norm(clone.name)]?.seconds||s.heal.selfSleep;clone.statuses=clone.statuses||{};clone.statuses.sleep={remaining:seconds*1000,until:this.clock+seconds*1000};}if(s.caster!==undefined)this.sequenceEffect(s.caster,clone);return;}
  if(s.sourceCleanse){clone.statuses={};return;}
  if(s.special==='charm'){const kind=this.random()<.5?'attack':'defense';clone.relayBuffs[kind]={value:.3,until:this.clock+10000};this.sequenceEffect(149,clone);return;}
  for(const [kind,value]of Object.entries(s.supportBuffs||{}))clone.relayBuffs[kind]={value,until:this.clock+s.supportSeconds*1000};
  if(s.caster!==undefined)this.sequenceEffect(s.caster,clone);
 };
 W.prototype.queueSourceRelays=function(caster,move,primary){
  const kind=this.relayRule(move),reviewed=spec(move);if(!kind||this._sourceRelayRunning||reviewed?.sourceFollow||reviewed?.special==='clones')return false;
  const context=this.sourceContext(caster,primary),group=this._sourceClones,relayedMove={...move,_sourceRelayBudget:{remaining:20}};
  return this.sourceJob(caster,0,()=>{
   if(!this.timedMoveValid(context))return;
   const recipients=kind==='target'?[primary]:[this.pet,...this.wild];
   let copies=0;
   for(const actor of recipients){
    if(copies>=8)break;if(actor===caster||!this.relayActorValid(context,actor))continue;
    const mirror=this._sourceMirrors?.get(actor),follow=kind==='area'&&caster===this.pet&&this._sourceFollow;
    const linked=follow&&this.sourceFollowOwner(actor);
    if(mirror&&mirror.until>this.clock&&this.timedMoveValid(mirror.context)){
     this._sourceMirrors.delete(actor);this.sequenceEffect(137,actor);this.replaySourceRelay(relayedMove,actor,caster,kind);copies++;
    }
    // Lua has two independent branches: mirror may also be a Follow Me link.
    if(linked&&copies<8){this.replaySourceRelay(relayedMove,actor,caster,kind);copies++;}
   }
   // Offensive decoys already share the owner's finite per-victim budget in
   // source-parity. Only extend its previously missing support callback here.
   const s=spec(move);
   if(group&&group===this._sourceClones&&group.context.caster===caster&&group.until>this.clock&&this.timedMoveValid(group.context)&&(move.kind==='support'||s?.heal||s?.supportBuffs)){
    for(const clone of group.clones)if(clone.hp>0&&clone.z===caster.z&&this.distance(context.origin,clone)<=6&&this.lineOfSight(context.origin,clone))this.relayCloneHelper(move,clone);
   }
  },primary,{immediate:true});
 };
 // The native Reflect marker is one consumed spell callback, not a basic-hit
 // damage-return bonus. Legacy datasets without the relay inventory retain
 // their earlier adapter; production builds include the literal inventory.
 const buffs=W.prototype.setSourceBuffs;
 W.prototype.setSourceBuffs=function(s){const result=buffs.call(this,s);if(enabled(this)&&s.supportBuffs?.reflect){const b=this.sourceBuffBank();if(b)delete b.values.reflect;this._sourceMirrors=this._sourceMirrors||new Map();this._sourceMirrors.set(this.pet,{context:this.sourceContext(this.pet),until:this.clock+s.supportSeconds*1000});}return result;};
 const wildBuffs=W.prototype.setWildBuffs;
 W.prototype.setWildBuffs=function(actor,s){const result=wildBuffs.call(this,actor,s);if(result&&enabled(this)&&s.supportBuffs?.reflect){delete this.wildBuffBank(actor).values.reflect;this._sourceMirrors=this._sourceMirrors||new Map();this._sourceMirrors.set(actor,{context:this.sourceContext(actor,this.pet),until:this.clock+s.supportSeconds*1000});}return result;};
 // Source clone health is copied from the caster, not synthesized inventory.
 const clones=W.prototype.sourceClones;
 W.prototype.sourceClones=function(move,caster,target){const result=clones.call(this,move,caster,target),g=this._sourceClones;if(result&&g?.context.caster===caster)for(const c of g.clones)c.maxHp=caster===this.pet?100:caster.maxHp||100;return result;};
 const receive=W.prototype.receiveSourceHit;
 W.prototype.receiveSourceHit=function(value,attacker,move){const budget=move?._sourceRelayBudget;if(budget&&value>0){value=Math.min(value,Math.max(0,budget.remaining));budget.remaining-=value;if(!value)return 0;}const group=this._sourceClones;if(enabled(this)&&group?.context.companion&&group.until>this.clock&&this.timedMoveValid(group.context)&&value>0){const clone=group.clones.find(c=>c.hp>0&&c.z===attacker?.z&&this.distance(c,attacker)<=3&&this.lineOfSight(c,attacker));if(clone){const v=k=>clone.relayBuffs?.[k]?.until>this.clock?clone.relayBuffs[k].value:0;clone.hp=Math.max(0,clone.hp-value*(1-Math.min(.55,v('defense')))*(1-v('protect')));this.markHurt(clone,350);if(!clone.hp)group.clones=group.clones.filter(c=>c!==clone);return 0;}}return receive.call(this,value,attacker);};
 // Native-only XML passives are not entries in the owned six-skill learnset.
 W.prototype.tickNativeWildPassives=function(w){
  if(!enabled(this)||!this.isNaturalWild(w)||!w.alive||!w.attackAt||!this.summoned||this.travelState()||this.distance(w,this.pet)>6||this.safe(w)||this.safe(this.pet)||this.safe(this.player))return;
  const profile=this.sourceWildProfile(w),bank=this.wildBuffBank(w,true);if(!profile||!bank)return;
  bank.nativeAt=bank.nativeAt||{};
  for(const row of profile.attacks){
   const name=norm(row.name||'');if(!['demonpuncher','demonkicker','evasion','foresight'].includes(name))continue;
   const interval=Number(row.speed??row.interval)||this.data.sourceRelays.engineReference.defaultSpellIntervalMs;
   if(bank.nativeAt[name]===undefined){bank.nativeAt[name]=this.clock+interval;continue;}if(bank.nativeAt[name]>this.clock)continue;bank.nativeAt[name]=this.clock+interval;
   if(this.statusBlocked(w)||this.distance(w,this.pet)>1||!this.lineOfSight(w,this.pet))continue;
   const roll=n=>1+Math.min(n-1,Math.floor(this.random()*n)),chance=row.chance===undefined?100:Number(row.chance),inner={demonpuncher:70,demonkicker:80,evasion:80,foresight:90}[name];
   if(roll(100)>chance||roll(100)>inner*(this.wildBuffValue(w,'passiveChance')?1.5:1))continue;
   if(name==='evasion'){
    const candidates=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const p={x:this.pet.x+dx,y:this.pet.y+dy,z:w.z},key=root.BBTKCore.key(p.x,p.y,p.z);if(this.distance(w,p)===0||this.distance(this.pet,p)===0||this.distance(this.player,p)===0||!this.canWalk(p.x,p.y,p.z,w)||this.safe(p)||this.occupiedNpc(p.x,p.y,p.z)||this.wild.some(a=>a!==w&&a.alive&&this.distance(a,p)===0)||this.data.world?.pack?.transitions?.[key]||this.data.fieldActions?.stairs?.[key])continue;candidates.push(p);}
    if(candidates.length){this.sequenceEffect(128,w);this.sequenceEffect(128,w);Object.assign(w,candidates[roll(candidates.length)-1]);w.stepDuration=0;w.stepAt=this.clock+350;}continue;
   }
   if(name==='foresight'){
    if([this.form().type1,this.form().type2].includes('ghost')){this.sequenceEffect(22,this.pet);const member=this.team[this.active],maximum=2*Math.max(1,member.level)*(this.form().hp||1),real=((w.level||1)+member.level)*roll(3);this.wildDefenseHit(w,100*real/maximum);}continue;
   }
   const move={move:row.name,kind:'damage',target:true,distance:1};this.beginActorAction(w,move,650,this.pet);
   if(name==='demonpuncher'){
    const look=this.sourceVisualOutfit(w)||this.sourceDefinition(w)?.look.type,fire=[775,780].includes(look),shadow=[776,779].includes(look),thunder=[777,781].includes(look),ice=[778,782].includes(look),type=fire?'fire':shadow?'ghost':thunder?'electric':ice?'ice':'fighting',fx=fire?145:shadow?127:thunder?125:ice?169:153,power=(shadow||!fire&&!thunder&&!ice?4:3)+roll(5),snapshot={...this.pet};
    this.sourceJob(w,100,()=>this.sequenceEffect(152,snapshot),this.pet);this.sequenceEffect(fx,this.pet);this.wildDefenseHit(w,this.incomingDamage((4+(w.level||1)*.065)*power/7,false,type,w));
    const effect=fire?{kind:'burn',seconds:15,effect:145}:thunder?{kind:'slow',seconds:10,effect:125,element:'electric',speedFactor:.5}:ice?{kind:'freeze',seconds:3,effect:142}:null;
    if(effect)this.sourceStatuses({_sourceSpec:{hitStatuses:[{...effect,chance:1}]}},this.pet,w);continue;
   }
   const count=1+roll(3),weights=Array.from({length:count},()=>1+roll(4)),total=this.incomingDamage(4+(w.level||1)*.065,false,'fighting',w),parts=B.splitDamageBudget(total,weights);
   this.sourcePose(w,norm(w.name)==='hitmonlee'?301:527,1);
   for(let i=0;i<count;i++)this.sourceJob(w,i*300,()=>{const cells=root.BBTKContent.areaOffsets([[1,1,1],[0,3,0]],true,w.dir??2,64);if(cells.some(([x,y])=>w.x+x===this.pet.x&&w.y+y===this.pet.y)&&this.lineOfSight(w,this.pet))this.wildDefenseHit(w,parts[i]);},this.pet);
  }
 };
 const tick=W.prototype.tick;W.prototype.tick=function(ms){if(enabled(this))for(const w of this.wild)if(w.alive&&this.distance(this.player,w)<=10)this.tickNativeWildPassives(w);const result=tick.call(this,ms),g=this._sourceClones;if(g)for(const c of g.clones)for(const [kind,state]of Object.entries(c.statuses||{})){if(Number.isFinite(state.until)){state.remaining=Math.max(0,state.until-this.clock);if(!state.remaining)delete c.statuses[kind];}}return result;};
})(typeof globalThis!=='undefined'?globalThis:this);
