/* Reviewed Lua adapters. All jobs, walls, poses and clone identities are transient. */
(function(root){
 const W=root.BBTKCore.World,B=root.BBTKBalance,norm=root.BBTKCombat.norm;
 const roll=(w,n)=>Math.min(n-1,Math.floor(w.random()*n));
 const spec=m=>B.sourceSpec(m),copy=p=>({x:p.x,y:p.y,z:p.z});
 W.prototype.sourceContext=function(caster=this.pet,primary=this.target,move=null){return {caster,primary,relayOwner:move?._sourceRelayOwner,relayAlly:!!move?._sourceRelayAlly,companion:move?._sourceRelaySide??(caster===this.pet||!!move?._sourceRelayAlly),pet:this.pet,member:this.team[this.active],form:this.form().key,origin:copy(caster),gym:this.gymBattle,arena:!!this.storyState().arena?.active,auto:caster===this.pet&&!!this.autoAttack,targetGym:!!primary?.gym,targetArena:!!primary?.arena,targetCampaign:!!primary?.campaign,range:8};};
 W.prototype.sourceIdentityValid=function(c){return this.summoned&&this.pet===c.pet&&this.team[this.active]===c.member&&c.member.hp>0&&this.form().key===c.form&&this.player.z===c.origin.z&&c.caster.z===c.origin.z&&!this.travelState()&&(c.caster===this.pet||c.caster.alive&&this.wild.includes(c.caster));};
 W.prototype.sourceJob=function(caster,delay,run,primary=this.target,options={}){if(!Number.isFinite(delay)||delay<0||typeof run!=='function')return false;const context=this.sourceContext(caster,primary);if(!this.timedMoveValid(context))return false;this._sourceJobs=this._sourceJobs||[];if(this._sourceJobs.length>=256)return false;this._sourceJobs.push({context,at:this.clock+(options.immediate?delay:Math.max(this.data.sourceRelays?.engineReference?.minimumTimerMs||0,delay)),order:this._sourceJobOrder=(this._sourceJobOrder||0)+1,run});return true;};
 W.prototype.sourcePose=function(caster,look,seconds){if(!look||!this.data.nativeWorld?.outfits[look]&&!this.data.content?.outfits[look]&&!this.data.appearance?.entries[look])return false;this._sourcePoses=this._sourcePoses||new Map();if(this._sourcePoses.size>=96&&!this._sourcePoses.has(caster)){for(const [actor,p]of this._sourcePoses)if(p.until<=this.clock||!this.sourceIdentityValid(p.context))this._sourcePoses.delete(actor);if(this._sourcePoses.size>=96)this._sourcePoses.delete([...this._sourcePoses.keys()].find(a=>a!==this.pet));}this._sourcePoses.set(caster,{context:this.sourceContext(caster),look,until:this.clock+seconds*1000});return true;};
 const outfit=W.prototype.sourceVisualOutfit;
 W.prototype.sourceVisualOutfit=function(actor){const p=this._sourcePoses?.get(actor);if(p){if(p.until>this.clock&&this.sourceIdentityValid(p.context))return p.look;this._sourcePoses.delete(actor);}return outfit.call(this,actor);};
 W.prototype.sourceStatuses=function(move,actor,caster=this.pet,force=false){
  const s=spec(move);if(s?.helperGeometry&&!force)return false;const list=s?.hitStatuses||(s?.hitStatus?[s.hitStatus]:[]);let changed=false;
  if(!actor||actor===this.pet&&(!this.summoned||this.team[this.active].hp<=0)||actor!==this.pet&&!actor.alive||actor!==this.pet&&this.isShiny(actor)&&(this.autoAttack||actor!==this.target))return false;
  const species=actor===this.pet?this.form():this.catalog[actor.name];if(!species)return false;
  for(const effect of list){const states=this.actorStatuses(actor);if(states[effect.kind]?.remaining>0||effect.kind==='freeze'&&states.sleep?.remaining>0||effect.element==='electric'&&[species.type1,species.type2].includes('ground')||effect.element==='ground'&&[species.type1,species.type2].includes('flying')||effect.chance<1&&this.random()>=effect.chance)continue;
   if(!this.applyStatus(actor,effect.kind,effect.seconds*1000))continue;Object.assign(states[effect.kind],{sourceFx:effect.effect,...(effect.speedFactor?{speedFactor:effect.speedFactor}:{})});this._sourceStatusOrigins=this._sourceStatusOrigins||new WeakMap();this._sourceStatusOrigins.set(states[effect.kind],caster);if(['burn','poison','seed'].includes(effect.kind))Object.assign(states[effect.kind],{dotBudget:Math.floor(Math.min(12,(actor===this.pet?100:actor.maxHp||100)*.1)),dotTicks:effect.seconds,dotIndex:0,dotNoHeal:effect.kind==='seed'});this.sequenceEffect(effect.effect,actor);changed=true;
  }return changed;
 };
 W.prototype.applyReviewedHitStatus=function(move,actor){return this.sourceStatuses(move,actor);};
 // A source helper can carry multiple statuses, rather than a generic name guess.
 const hit=W.prototype.hitBalancedMove;W.prototype.hitBalancedMove=function(move,target,primary,budget,rollStatus=true){const result=hit.call(this,move,target,primary,budget,rollStatus);if(result>0&&spec(move)?.sourceDrain)this.healSourceActor(this.pet,.1*(1+roll(this,2))*Math.min(2,B.effectiveness('grass',this.catalog[target.name])));return result;};
 W.prototype.applySourceHelperArea=function(move,caster,primary,dir){const s=spec(move),g=s.helperGeometry,context=this.sourceContext(caster,primary,move);if(!g||!this.timedMoveValid(context))return;const cells=new Set(root.BBTKContent.areaOffsets(g.matrix,g.directional,dir,64).map(([x,y])=>(caster.x+x)+','+(caster.y+y)));let n=0;for(const actor of context.companion?[primary,...this.wild.filter(w=>w!==primary)]:[this.pet]){if(n>=8)break;if(actor&&cells.has(actor.x+','+actor.y)&&this.stormTargetValid(context,actor,caster)){this.sourceStatuses(move,actor,caster,true);n++;}}};

 // Sludge Wave's fire helper uses the original frozen per-pulse row,
 // not the widened damage strip or the current caster position.
 W.prototype.applySludgeWaveHelper=function(e,delay){
  const cells=B.sludgeWaveHelperCells(e.move,e.origin,e.direction,delay);
  if(!cells||!this.timedMoveValid(e))return;
  const done=e.sludgeHelperActors||(e.sludgeHelperActors=new Set());
  for(const actor of e.companion?this.wild:[this.pet]){
   if(done.size>=8)break;
   if(!actor||done.has(actor)||!cells.some(p=>p.x===actor.x&&p.y===actor.y&&p.z===actor.z)||this.safe(actor)||this.distance(this.player,actor)>12||!this.lineOfSight(e.origin,actor))continue;
   if(e.companion&&(!actor.alive||this.isShiny(actor)&&(e.auto||actor!==e.primary)||!!actor.gym!==e.targetGym||!!actor.arena!==e.targetArena||!!actor.campaign!==e.targetCampaign||e.farm&&this.inFarmView&&!this.inFarmView(actor)))continue;
   // One helper attempt per actor per cast, independent of damage hits.
   done.add(actor);this.sourceStatuses(e.move,actor,e.caster,true);
  }
 };
 const helperPulse=W.prototype.runTimedPulse;W.prototype.runTimedPulse=function(e,p){const g=spec(e.move)?.helperGeometry;if(g?.when==='pulse'&&p.kind!=='flash'&&e.helperAt!==p.delay){e.helperAt=p.delay;if(g.anchor==='wave')this.applySludgeWaveHelper(e,p.delay);else this.applySourceHelperArea(e.move,e.caster,e.primary,e.direction);}return helperPulse.call(this,e,p);};
 const play=W.prototype.playMoveEffect;
 W.prototype.playMoveEffect=function(move,target,caster=this.pet){
  const result=play.call(this,move,target,caster),s=spec(move);if(!s)return result;
  if(s.extraAreaEffects)for(const p of B.sourceAreaCells(move,caster,target)||[])for(const id of s.extraAreaEffects)if(!s.area?.chance||this.random()<1/s.area.chance)this.sequenceEffect(id,p);
  if(s.caster!==undefined&&s.timed)this.sequenceEffect(s.caster,caster);
  if(typeof s.projectile==='number'&&!s.timed&&!s.sequence&&!s.projectiles?.length&&target){
   const context=this.sourceContext(caster,target);
   if(norm(move.move)==='sludge'&&s.projectile===4&&s.target===144&&s.sourceElement==='poison'){const pos=copy(target),sky={x:pos.x-10,y:pos.y-10,z:pos.z};this.nativeProjectile?.(4,caster,sky,context);this.nativeProjectile?.(4,sky,pos,context,this.clock+200);}
   else this.nativeProjectile?.(s.projectile,caster,target,context);
  }
  for(const p of s.projectiles||[]){const from=p.from==='caster'?caster:target,to=p.to==='caster'?caster:target;if(from&&to)this.nativeProjectile?.(p.id,from,to,this.sourceContext(caster,target));}
  if(s.helperGeometry?.when==='cast')this.applySourceHelperArea(move,caster,target,caster.dir??2);
  if(s.outfit||s.specialOutfits){const look=s.outfit||s.specialOutfits[norm(this.sourceCasterName(caster))];this.sourcePose(caster,look,s.outfitSeconds);}
  return result;
 };
 const start=W.prototype.startTimedMove;W.prototype.startTimedMove=function(move,caster,primary){const ok=start.call(this,move,caster,primary),s=spec(move);if(ok){if(s.caster!==undefined)this.sequenceEffect(s.caster,caster);if(s.projectile!==undefined&&s.sequence)this.sourceSequenceProjectiles(move,caster,primary);}return ok;};
 W.prototype.sourceSequenceProjectiles=function(move,caster,target){const name=norm(move.move),s=spec(move),context=this.sourceContext(caster,target);if(['psychiccut','meteorMash'.toLowerCase(),'triattack','extremespeed'].includes(name))this.nativeProjectile?.(s.projectile,caster,target,context);if(name==='psystrike'){const origin=copy(target);for(let n=1;n<=10;n++)this.nativeProjectile?.(14,{x:origin.x+1,y:origin.y+2,z:origin.z},{x:origin.x+roll(this,3)-1,y:origin.y+roll(this,3)-1,z:origin.z},context,this.clock+70*n);}};
 const targetPulse=W.prototype.runTargetPulse;W.prototype.runTargetPulse=function(e,p){const s=spec(e.move),name=norm(e.move.move);if(p.kind==='hit'&&this.targetSequenceValid(e)&&typeof s.projectile==='number'){
  if(['thunderbolt','rockslide'].includes(name)){const pos=copy(e.primary),sky={x:pos.x-10,y:pos.y-10,z:pos.z};this.nativeProjectile?.(s.projectile,e.caster,sky,e);this.nativeProjectile?.(s.projectile,sky,pos,e,this.clock+200);}
  else if(name==='hijumpkick'){const spots=[];for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){const pos={x:e.primary.x+x,y:e.primary.y+y,z:e.primary.z};if((x||y)&&this.canWalk(pos.x,pos.y,pos.z,e.caster)&&!this.occupiedNpc(pos.x,pos.y,pos.z)&&!this.safe(pos)&&this.lineOfSight(pos,e.primary))spots.push(pos);}if(spots.length)this.nativeProjectile?.(21,spots[roll(this,spots.length)],e.primary,e);this._sourceInvisible=this._sourceInvisible||new WeakMap();this._sourceInvisible.set(e.caster,this.clock+50);}
  else if(['bonerush','razorleaf','magicalleaf','boneslash','bonemerang','swift','iciclespear','psypulse','bubblebeam'].includes(name)||name==='furyattack'&&p.delay>0)this.nativeProjectile?.(s.projectile,e.caster,e.primary,e);
 }return targetPulse.call(this,e,p);};
 const timedStart=W.prototype.startTimedMove;W.prototype.startTimedMove=function(move,caster,target){if(norm(move.move)==='firetornado'&&!move._sourceBurnRolled){const s=spec(move);move={...move,_sourceBurnRolled:true,_sourceSpec:{...s,hitStatuses:this.random()<.5?(s.hitStatuses||[]).map(e=>({...e,chance:1})):[]}};}const ok=timedStart.call(this,move,caster,target),s=spec(move);if(ok&&s?.timed?.pattern==='twister'){const context=this.sourceContext(caster,target),dir=B.facingFor(caster,target);for(const [dx,dy]of root.BBTKContent.areaOffsets(B.twisterArt,true,dir))for(const [id,delay]of [[8,0],[3,100]])this.nativeProjectile?.(id,caster,{x:caster.x+dx,y:caster.y+dy,z:caster.z},context,this.clock+delay);}if(ok&&s?.sourceInvisible){this._sourceInvisible=this._sourceInvisible||new WeakMap();this._sourceInvisible.set(caster,this.clock+s.sourceInvisible);}return ok;};
 const poseRules={jumpkick:{seconds:.5,looks:{hitmonlee:301,elitehitmonlee:527}},hurricane:{seconds:1.1,look:889},rollout:{seconds:1.1,looks:{golem:288,shinygolem:746,electrode:286,voltorb:287,shinyelectrode:513,shinyvoltorb:514,sandslash:285,sandshrew:284,shinysandslash:783,shinysandshrew:887,omastar:935}},irondefenses:{seconds:5,looks:{steelix:761}}};
 W.prototype.applySourcePoseRule=function(move,caster){const p=poseRules[norm(move?.move||'')];if(p)this.sourcePose(caster,p.look||p.looks[norm(this.sourceCasterName(caster))],p.seconds);};
 const moving=W.prototype.runMovingPulse;W.prototype.runMovingPulse=function(e,p){this.applySourcePoseRule(e.move,e.caster);return moving.call(this,e,p);};
 const actionPose=W.prototype.beginActorAction;W.prototype.beginActorAction=function(caster,move,duration,target){this.applySourcePoseRule(move,caster);return actionPose.call(this,caster,move,duration,target);};
 // doAddChancePassive is a temporary Lua none-gate chance, not a multiplier on legacy damage/guard/pressure stats.
 W.prototype.sourceActorInvisible=function(actor){return actor===this.pet&&this.sourceBuffValue('invisible')>0||this.wildBuffValue?.(actor,'invisible')>0||(this._sourceInvisible?.get(actor)||0)>this.clock;};
 // Retain the original one-companion adaptation for Healarea: heal once, never once per nearby NPC.

 W.prototype.executeSourcePlan=function(move,caster,target,plan){
  const resolved={...move,_sourceSpec:plan,type:plan.sourceElement||move.type,kind:plan.forceKind||'damage',balance:{...(move.balance||B.recipe(move)),status:null,drain:false,recoil:false,selfDestruct:false}};
  if(plan.timed||plan.sequence)return this.startTimedMove(resolved,caster,target);
  const context=this.sourceContext(caster,target,move);if(!this.timedMoveValid(context))return false;
  const cells=B.sourceAreaCells(resolved,caster,target),actors=context.companion?[target,...this.wild.filter(t=>t!==target)]:[this.pet];let count=0;
  this.playMoveEffect(resolved,target||caster,caster);
  for(const actor of actors){if(count>=8)break;if(!actor||!this.stormTargetValid(context,actor,caster)||cells&&!cells.some(p=>p.x===actor.x&&p.y===actor.y&&p.z===actor.z))continue;count++;
   if(context.companion)this.hitBalancedMove(resolved,actor,actor===target);else{const amount=this.incomingDamage(4+(caster.level||1)*.065,B.specialDamage(resolved,(move.distance||1)>1),resolved.type,caster),landed=this.receiveSourceHit(amount,caster,resolved);if(landed>0)this.sourceStatuses(resolved,actor,caster);}
  }return true;
 };
 const sleepTalk=[['dark',132,6],['fighting',152,9.5],['normal',154,6],['normal',154,11],['normal',122,5],['normal',152,10]];
 W.prototype.performSourceSpecial=function(move,caster,target){
  const s=spec(move),own=caster===this.pet;if(!s?.special)return false;
  if(s.special==='boneRush'){
   const count=2+roll(this,4),plan={single:true,sourceElement:'ground',projectile:5,sequence:Array.from({length:count},(_,i)=>({delay:i*300,effect:155,weight:4,kind:'hit'}))};
   return this.executeSourcePlan(move,caster,target,plan);
  }
  if(s.special==='teamSlice'){
   const group=this.sourceCloneGroup?.(caster)||this._sourceClones,ready=group&&group.context.caster===caster&&group.until>this.clock&&this.timedMoveValid(group.context)&&group.clones.filter(c=>c.hp>0).length>=2;
   if(!ready){if(own)this.message('Team Slice cần ít nhất hai bản sao từ Shredder Team.');return true;}
   const context=this.sourceContext(caster,target);if(!target||!this.stormTargetValid(context,target,caster))return false;
   const from=copy(caster),to=copy(target);this.nativeProjectile?.(18,from,to,context);this.nativeProjectile?.(18,to,from,context,this.clock+300);
   this.sequenceEffect(128,caster);this._sourceInvisible=this._sourceInvisible||new WeakMap();this._sourceInvisible.set(caster,this.clock+100);this.sourcePose(caster,383,.2);
   return this.executeSourcePlan(move,caster,target,{single:true,target:22,sourceElement:'bug'});
  }
  if(s.special==='hands'){
   const elite=norm(this.sourceCasterName(caster))==='elitehitmonchan',looks=elite?[486,780,782,781,779]:[38,775,778,777,776],old=this.sourceVisualOutfit(caster)||looks[0],index=(looks.indexOf(old)+1+looks.length)%looks.length;this.sourcePose(caster,looks[index],Infinity);const effect=[null,163,169,125,113][index];if(effect!==null)this.sequenceEffect(effect,caster);this.sourceJob(caster,100,()=>this.sequenceEffect(152,caster),target);return true;
  }
  if(s.special==='punch'||s.special==='sleepTalk'){
   let type,fx,power,status;
   if(s.special==='sleepTalk'){const i=roll(this,6);[type,fx,power]=sleepTalk[i];if(move._sourceOwnedPassive&&i===3)power=15;if(i===5&&this.random()<.4)status={kind:'confusion',chance:1,seconds:7,effect:149};}
   else{const looks=[775,776,777,778,780,779,781,782],look=this.sourceVisualOutfit(caster),forced=looks.indexOf(look),randomBranch=roll(this,5),i=forced<0?randomBranch:forced%4;[type,fx,power]=[['fire',145,10],['ghost',127,11],['electric',125,10],['ice',169,10],['fighting',153,11]][i];if(i===4)power+=roll(this,2);status=i===0?{kind:'burn',chance:1,seconds:10,effect:145}:i===2?{kind:'slow',chance:1,seconds:10,effect:125,element:'electric',speedFactor:.5}:i===3?{kind:'freeze',chance:1,seconds:5,effect:142}:null;const snapshot=copy(target);this.sourceJob(caster,100,()=>this.sequenceEffect(152,snapshot),target);}
   return this.executeSourcePlan({...move,balance:{...(move.balance||B.recipe(move)),power}},caster,target,{single:true,target:fx,sourceElement:type,...(status?{hitStatus:status}:{})});
  }
  if(s.special==='charm'){if(own)this.setSourceBuffs({supportSeconds:10,supportBuffs:this.random()<.5?{attack:.30}:{defense:.30},caster:149,supportRepeat:true});this.sequenceEffect(149,caster);return true;}
  if(s.special==='mirror'){this._sourceMirrors=this._sourceMirrors||new Map();this._sourceMirrors.set(caster,{context:this.sourceContext(caster),until:this.clock+6000});this.sequenceEffect(126,caster);return true;}
  if(s.special==='selfdestruction'){this.executeSourcePlan(move,caster,target,{area:s.area,sourceElement:'normal'});const exceptional=['mew','mewtwo','celebi'].includes(norm(this.sourceCasterName(caster)));if(own){this.team[this.active].hp=Math.max(0,this.team[this.active].hp-(exceptional?100/3:100));if(!this.team[this.active].hp){this.summoned=false;this.cancelTarget();}}else (this.damageHealthCost||this.damage).call(this,caster,(caster.maxHp||caster.hp)/(exceptional?3:1),'normal');return true;}
  if(s.special==='wall')return this.sourceWalls(move,caster,target);
  if(s.special==='clones')return this.sourceClones(move,caster,target);
  if(s.special==='metronome'){this.sequenceEffect(192,caster);const branch=metronomeBranch(this.random());return branch!==null&&this.sourceJob(caster,200,()=>this.sourceMetronome(move,caster,target,branch),target);}
  return false;
 };
 // Sleep Talk alone may be used during sleep; freeze/paralysis/silence still block it.
 const blocked=W.prototype.statusBlocked;W.prototype.statusBlocked=function(actor,action='act'){if(actor===this.pet&&this._castingSleepTalk&&action==='act'){const states=this.actorStatuses(actor);return ['freeze','paralyze','fear','silence'].some(k=>states[k]?.remaining>0);}return blocked.call(this,actor,action);};
 const cast=W.prototype.cast;W.prototype.cast=function(slot){this._castingSleepTalk=norm(this.activeMoves()[slot]?.move||'')==='sleeptalk';try{return cast.call(this,slot);}finally{this._castingSleepTalk=false;}};
 // Runtime wall collision overlays never mutate source map tiles or enter saves.
 W.prototype.sourceWalls=function(move,caster,target){const s=spec(move),dir=caster.dir??2,[dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][dir],normal=dx===0?[1,0]:[0,1],cid=({1497:2128,1498:2129,6238:6237,6239:6238})[s.wallIds[dir]];if(!this.data.nativeWorld?.items[cid])return false;
  this._sourceWalls=(this._sourceWalls||[]).filter(w=>this.timedMoveValid(w.context)&&w.until>this.clock);const before=this._sourceWalls.length;for(let i=-1;i<=1;i++){const p={x:caster.x+dx+i*normal[0],y:caster.y+dy+i*normal[1],z:caster.z};if(!this.canWalk(p.x,p.y,p.z,caster)||this.safe(p)||this.occupiedNpc(p.x,p.y,p.z)||[this.player,this.pet,...this.wild.filter(w=>w.alive||this.isCatchable(w))].some(a=>a.x===p.x&&a.y===p.y&&a.z===p.z)||this.data.world?.pack?.transitions?.[p.x+','+p.y+','+p.z])continue;this._sourceWalls.push({...p,cid,until:this.clock+5000,context:this.sourceContext(caster,target)});}return !move._sourceOwnedPassive||this._sourceWalls.length>before;};
 const walk=W.prototype.canWalk;W.prototype.canWalk=function(x,y,z,actor){const group=this._sourceClones;if(group&&group.until>this.clock&&this.timedMoveValid(group.context)&&group.clones.some(c=>c!==actor&&c.hp>0&&c.x===x&&c.y===y&&c.z===z))return false;if(this._sourceWalls?.some(w=>w.x===x&&w.y===y&&w.z===z&&w.until>this.clock&&this.timedMoveValid(w.context)))return false;return walk.call(this,x,y,z,actor);};
 // A clone is a temporary ally/decoy, never a capturable/reward-bearing wild or a new party slot.
 W.prototype.sourceClones=function(move,caster,target){const max=norm(this.sourceCasterName(caster))==='scizor'?3:2,context=this.sourceContext(caster,target),clones=[];
  const live=this._sourceClones;
  // A passive should never overwrite an existing live clone group or spend
  // its cooldown when every surrounding tile is blocked.
  if(move._sourceOwnedPassive&&live&&live.until>this.clock&&this.timedMoveValid(live.context)&&live.clones.some(c=>c.hp>0))return false;
  for(const p of cloneCells(caster,max,p=>this.canWalk(p.x,p.y,p.z,caster)&&!this.safe(p)&&this.lineOfSight(caster,p)&&!this.occupiedNpc(p.x,p.y,p.z)&&![this.player,this.pet,...this.wild].some(a=>a.x===p.x&&a.y===p.y&&a.z===p.z))){clones.push({...p,visualId:this._sourceCloneId=(this._sourceCloneId||0)+1,dir:caster.dir,stepDuration:350,sourceLook:this.sourceVisualOutfit(caster)||(caster===this.pet?this.form():(this.wildSpecies?.(caster)||this.catalog[caster.name])).sourceLook,name:caster===this.pet?this.form().key:(this.wildSpecies?.(caster)?.key||caster.name),hp:ownHp(this,caster)});this.sequenceEffect(128,p);}
  if(move._sourceOwnedPassive&&!clones.length)return false;
  this._sourceClones={context,clones,until:this.clock+12000,next:this.clock+1000};this.sequenceEffect(128,caster);return true;
 };
 function ownHp(w,caster){return caster===w.pet?w.team[w.active].hp:caster.hp;}
 // Pure source plan shared by PvE and the candidate LAN/AI adapter.
 function metronomePlan(matrices,index){
  if(!Number.isInteger(index)||index<0||index>=14)return null;
  const fx=B.reviewedFX,slow=(element)=>({kind:'slow',chance:1,seconds:10,effect:element==='electric'?125:141,element,speedFactor:.5}),confusion=(seconds,effect)=>({kind:'confusion',chance:1,seconds,effect});
  const shoot=(element,projectile,art,impact,speed)=>({sourceElement:element,projectile,timed:{pattern:'shoot',element,art,impact,speed,directional:false,extraEffects:[art,impact]}}),storm=(element,projectile,art,impact)=>({sourceElement:element,projectile,timed:{pattern:'storm',element,art,impact,extraEffects:[art,impact]}});
  if(index===13&&(!matrices?.area_4x4_a||!matrices?.area_4x4_b))return null;
  const plans=[
   {...fx.magmastorm,sourceElement:'fire',hitStatus:{kind:'burn',chance:1,seconds:20,effect:145}},
   storm('ghost',14,127,127),
   {...storm('ice',8,170,169),hitStatus:{kind:'freeze',chance:.2,seconds:7,effect:142}},
   shoot('dark',31,178,null,8),shoot('ground',undefined,185,null,10),shoot('fighting',31,151,153,8),shoot('flying',30,171,null,10),
   {...shoot('normal',13,150,null,5),hitStatus:confusion(7,150)},
   {...shoot('poison',11,161,143,7),hitStatuses:[slow('ground'),{kind:'poison',chance:1,seconds:15,effect:143}]},
   {...fx.synchronoise,hitStatus:confusion(10,149)},
   storm('rock',7,172,172),{...storm('electric',33,125,125),hitStatus:slow('electric')},
   {sourceElement:'water',timed:{pattern:'pump',areaEffect:173,impact:174,repeatHits:true}},
   {timed:{pattern:'composite',directional:false,layers:[{matrix:matrices?.area_4x4_a,element:'dragon',projectile:8,art:158,impact:null,speed:10,weight:18},{matrix:matrices?.area_4x4_b,element:'dragon',projectile:1,art:171,impact:172,speed:10,weight:15}],extraEffects:[158,171,172]}}
  ];return structuredClone(plans[index]);
 }
 const metronomeBranch=draw=>Number.isFinite(draw)&&draw>=0&&draw<1?Math.floor(draw*14):null;
 W.prototype.sourceMetronome=function(move,caster,target,index){
  const matrices=root.BBTKContent.compileSourceVisuals(this.data.content).matrices,plan=metronomePlan(matrices,index);
  return plan?this.executeSourcePlan(move,caster,target,plan):false;
 };
 // Keep temporary clone placement deterministic and unique across the
 // two search rings. The caller owns the collision/LOS/actor checks.
 function cloneCells(caster,max,legal){
  if(!Number.isInteger(max)||max<1||max>3||typeof legal!=='function')return [];
  const cells=[],seen=new Set();
  for(let r=1;r<=2&&cells.length<max;r++)for(let dy=-r;dy<=r&&cells.length<max;dy++)for(let dx=-r;dx<=r&&cells.length<max;dx++){
   if(!dx&&!dy)continue;const p={x:caster.x+dx,y:caster.y+dy,z:caster.z},key=p.x+','+p.y;
   if(seen.has(key))continue;seen.add(key);if(legal(p))cells.push(p);
  }
  return cells;
 }
 root.BBTKSourceSpecial=Object.freeze({metronomePlan,metronomeBranch,cloneCells});
 // Metronome's water branch may overlap pump and ray cells. Keep every source
 // impact, but debit a finite per-victim budget even if the victim moves.
 const repeatPulse=W.prototype.runTimedPulse;W.prototype.runTimedPulse=function(e,p){
  const s=spec(e.move);if(!s?.timed?.repeatHits||p.kind==='flash')return repeatPulse.call(this,e,p);
  if(this.distance(this.player,p)>12||this.safe(p)||!this.lineOfSight(e.origin,p))return;
  this.sequenceEffect(p.effect,p);e.fixedBudgets=e.fixedBudgets||new Map();
  for(const actor of e.companion?[e.primary,...this.wild.filter(w=>w!==e.primary)]:[this.pet]){
   if(!actor||actor.x!==p.x||actor.y!==p.y||actor.z!==p.z||!this.stormTargetValid({...e,range:8},actor,e.origin)||!e.hit.has(actor)&&e.hit.size>=8)continue;
   let budget=e.fixedBudgets.get(actor);if(!budget){const total=e.companion?this.balancedMoveAmount(e.move,actor,actor===e.primary):this.incomingDamage(4+(e.caster.level||1)*.065,true,e.move.type),count=Math.max(1,e.pulses.filter(q=>q.kind!=='flash'&&q.x===actor.x&&q.y===actor.y&&q.z===actor.z).length);budget={remaining:total,part:Math.max(1,Math.floor(total/count))};e.fixedBudgets.set(actor,budget);}
   const first=!e.hit.has(actor),amount=Math.min(budget.remaining,budget.part);e.hit.add(actor);budget.remaining-=amount;if(!amount)continue;
   this.sequenceEffect(s.timed.impact,actor);if(e.companion)this.hitBalancedMove(e.move,actor,actor===e.primary,amount,first);else this.receiveSourceHit(amount,e.caster,e.move);
  }
 };
 // Reflect copies the actual cast once; no unbounded reflected-cast recursion.
 const action=W.prototype.beginActorAction;W.prototype.beginActorAction=function(caster,move,duration,target){const result=action.call(this,caster,move,duration,target),mirror=target&&this._sourceMirrors?.get(target);if(this.relayRule?.(move)){this.queueSourceRelays(caster,move,target);return result;}if(mirror&&mirror.until>this.clock&&this.timedMoveValid(mirror.context)&&!this._sourceReflecting&&spec(move)&&caster!==target&&(caster===this.pet||!this.isShiny(caster)||!this.autoAttack&&caster===this.target)){
  this._sourceMirrors.delete(target);this.sequenceEffect(137,target);this.sourceJob(target,0,()=>{this._sourceReflecting=true;try{if(spec(move).special)this.performSourceSpecial(move,target,caster);else this.executeSourcePlan(move,target,caster,spec(move));}finally{this._sourceReflecting=false;}},caster);
 }return result;};
 const amount=W.prototype.balancedMoveAmount;W.prototype.balancedMoveAmount=function(move,target,primary){const value=amount.call(this,move,target,primary),group=this._sourceClones;return group&&group.context.companion&&group.until>this.clock&&this.timedMoveValid(group.context)?Math.floor(value/(group.clones.length+1)):value;};
 const perform=W.prototype.performCast;W.prototype.performCast=function(index,target){const move=this.activeMoves().find(m=>m.index===index),ok=perform.call(this,index,target),group=this._sourceClones;if(ok&&move&&group?.context.companion&&this.timedMoveValid(group.context)&&group.until>this.clock&&!spec(move)?.special&&move.kind==='damage'){
  const budget=this.balancedMoveAmount(move,target,true);for(const clone of group.clones)this.sourceJob(this.pet,0,()=>{if(this._sourceClones!==group||!target.alive||!this.wild.includes(target)||this.distance(clone,target)>(move.distance||1)||!this.stormTargetValid(group.context,target,clone))return;this.playMoveEffect(move,target,clone);this.hitBalancedMove(move,target,true,budget,false);},target);
 }return ok;};
 // Redirect only a bounded incoming hit to an available same-floor decoy.
 const receive=W.prototype.receiveSourceHit;W.prototype.receiveSourceHit=function(value,attacker){const group=this._sourceClones;if(group?.context.companion&&this.timedMoveValid(group.context)&&group.until>this.clock&&value>0){const clone=group.clones.find(c=>c.hp>0&&c.z===attacker?.z&&this.distance(c,attacker)<=3&&this.lineOfSight(c,attacker));if(clone){clone.hp=Math.max(0,clone.hp-value);this.markHurt(clone,350);if(!clone.hp)group.clones=group.clones.filter(c=>c!==clone);return 0;}}return receive.call(this,value,attacker);};
 const tick=W.prototype.tick;W.prototype.tick=function(ms){const result=tick.call(this,ms);
  const jobs=(this._sourceJobs||[]).sort((a,b)=>a.at-b.at||(a.order||0)-(b.order||0));this._sourceJobs=[];for(const job of jobs)if(this.timedMoveValid(job.context)){if(job.at<=this.clock)job.run();else this._sourceJobs.push(job);}if(this._sourceJobs.length>256)this._sourceJobs.length=256;
  if(this._sourcePoses)for(const [actor,p]of this._sourcePoses)if(p.until<=this.clock||!this.sourceIdentityValid(p.context))this._sourcePoses.delete(actor);
  if(this._sourceWalls)this._sourceWalls=this._sourceWalls.filter(w=>w.until>this.clock&&this.timedMoveValid(w.context));
  if(this._sourceMirrors)for(const [actor,m]of this._sourceMirrors)if(m.until<=this.clock||!this.timedMoveValid(m.context))this._sourceMirrors.delete(actor);
  const clones=this._sourceClones;if(clones&&(clones.until<=this.clock||!this.timedMoveValid(clones.context)))this._sourceClones=null;else if(clones&&clones.next<=this.clock){clones.next=this.clock+500;for(const clone of clones.clones){const target=this.target?.alive&&this.target.z===clone.z&&this.distance(clone,this.target)<=7?this.target:clones.context.caster;if(this.distance(clone,target)<=(target===clones.context.caster?2:1))continue;const directions=[[0,-1],[1,0],[0,1],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]].sort((a,b)=>this.distance({x:clone.x+a[0],y:clone.y+a[1],z:clone.z},target)-this.distance({x:clone.x+b[0],y:clone.y+b[1],z:clone.z},target));for(const [dx,dy]of directions){const x=clone.x+dx,y=clone.y+dy,z=clone.z;if(!this.canWalk(x,y,z,clone)||dx&&dy&&(!this.canWalk(clone.x+dx,clone.y,z,clone)||!this.canWalk(clone.x,clone.y+dy,z,clone))||this.safe({x,y,z})||this.occupiedNpc(x,y,z)||[this.player,this.pet,...this.wild.filter(w=>w.alive||this.isCatchable(w))].some(a=>a.x===x&&a.y===y&&a.z===z)||this.data.world?.pack?.transitions?.[x+','+y+','+z])continue;clone.stepDuration=350;this.stepActor(clone,[[x,y]]);break;}}}
  for(const actor of [this.pet,...this.wild.filter(w=>w.alive)]){const states=this.actorStatuses(actor);for(const kind of ['fear','confusion']){const state=states[kind];if(!state||!this._sourceStatusOrigins?.get(state)||state.remaining<=0||(state.motionAt||0)>this.clock||this.statusBlocked(actor,'move')&&kind!=='fear')continue;state.motionAt=this.clock+1000;const enemy=this._sourceStatusOrigins.get(state);if(enemy!==this.pet&&(!enemy.alive||!this.wild.includes(enemy)))continue;if(enemy.z!==actor.z||this.distance(actor,enemy)>5)continue;let dx=0,dy=0;if(kind==='fear'){dx=Math.sign(actor.x-enemy.x);dy=Math.sign(actor.y-enemy.y);if(dx&&dy)dy=0;}else{if(this.random()>=.33)continue;[dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][roll(this,4)];}const p={x:actor.x+dx,y:actor.y+dy,z:actor.z};if(!this.canWalk(p.x,p.y,p.z,actor)||this.safe(p)||!this.lineOfSight(actor,p)||this.occupiedNpc(p.x,p.y,p.z)||[this.player,this.pet,...this.wild.filter(a=>a.alive)].some(a=>a!==actor&&a.x===p.x&&a.y===p.y&&a.z===p.z))continue;const saved=states[kind];delete states[kind];this.stepActor(actor,[[p.x,p.y]]);states[kind]=saved;}}
  return result;
 };
})(typeof globalThis!=='undefined'?globalThis:this);
