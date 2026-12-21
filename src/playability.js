/* Manual farming targets, stable source genders and the local wardrobe. */
(function(root){
 const W=root.BBTKCore.World;
 const FARM_RADIUS=5,MANUAL_PICK_RADIUS=8,MANUAL_LOCK_RADIUS=12,AUTO_LOCK_RADIUS=7;
 W.prototype.isRetaliationTarget=function(w){return !!(w?.alive&&w.attackAt>0&&w.z===this.player.z&&this.distance(this.player,w)<=FARM_RADIUS&&(!w.hostileUntil||w.hostileUntil>this.clock));};
 W.prototype.inFarmView=function(w){return !!(w&&w.z===this.player.z&&this.distance(this.player,w)<=FARM_RADIUS&&(!this.farmViewportContains||this.farmViewportContains(w)));};
 W.prototype.isFarmTarget=function(w){return !!(w?.alive&&!w.gym&&!w.arena&&!w.campaign&&!this.isShiny(w)&&this.inFarmView(w)&&!this.safe(w)&&this.lineOfSight(this.player,w));};
 W.prototype.farmTargets=function(){return this.wild.filter(w=>this.isFarmTarget(w)).sort((a,b)=>Number(this.isRetaliationTarget(b))-Number(this.isRetaliationTarget(a))||this.distance(this.player,a)-this.distance(this.player,b)||a.id-b.id);};
 // Acquisition and retention are intentionally different. A short obstruction
 // or a partially offscreen sprite must not repeatedly discard a live lock.
 W.prototype.isRetainedTarget=function(w,range=MANUAL_LOCK_RADIUS){
  return !!(w&&this.wild.includes(w)&&(w.alive||this.isCatchable(w))&&w.z===this.player.z&&this.distance(this.player,w)<=range&&!this.safe(this.player)&&!this.safe(w));
 };
 W.prototype.canRetainAutoTarget=function(w){
  return !!(w?.alive&&!w.gym&&!this.isShiny(w)&&this.isRetainedTarget(w,this._autoPickedTarget===w?AUTO_LOCK_RADIUS:MANUAL_LOCK_RADIUS));
 };
 W.prototype.manualTargets=function(){
  if(!this.summoned||this.team[this.active].hp<=0||this.safe(this.player)||this.travelState?.()||this.travelling)return [];
  const arena=!!this.storyState().arena?.active,gym=!!this.gymBattle,visible=this.manualViewportContains||this.farmViewportContains;
  return this.wild.filter(w=>w.alive&&w.z===this.player.z&&this.distance(this.player,w)<=MANUAL_PICK_RADIUS&&!this.safe(w)&&this.lineOfSight(this.player,w)&&(!visible||visible(w))&&(gym?!!w.gym:arena?!!w.arena:!w.gym&&!w.arena)).sort((a,b)=>Number(this.isRetaliationTarget(b))-Number(this.isRetaliationTarget(a))||this.distance(this.player,a)-this.distance(this.player,b)||a.id-b.id);
 };
 const select=W.prototype.selectTarget,cancel=W.prototype.cancelTarget;
 W.prototype.selectTarget=function(id){
  // Re-tapping the same actor is idempotent; do not discard a queued cast.
  const same=this.target?.id===id&&this.isRetainedTarget(this.target);
  const ok=same||select.call(this,id);
  if(ok){
   this._farmSelectedId=null;this._autoPickedTarget=null;
   if(same)this.petOrder=null;else this._manualHeldTarget=null;
   // Explicit pointer/keyboard/pad selection may lock any Shiny. A fresh
   // Shiny lock is a preview, never permission for auto/basic/passive hits.
   if(this.isShiny(this.target)&&(!same||this.autoAttack))this.holdManualCombat();
  }
  return ok;
 };
 W.prototype.cancelTarget=function(){this._manualHeldTarget=null;this._farmSelectedId=null;this._autoPickedTarget=null;return cancel.call(this);};
 // Target preview is transient intent, not a save field. Retain the exact actor
 // while following the trainer; do not run basic attacks or owned passive procs.
 W.prototype.manualTargetHeld=function(){return !!(this.target&&this._manualHeldTarget===this.target&&!this.autoAttack);};
 W.prototype.holdManualCombat=function(){if(this.autoAttack)this.setAutoAttack(false,{keepTarget:true});this.pendingCast=null;this._blockedCast=null;this.petOrder=null;if(this._timedMoves)this._timedMoves=this._timedMoves.filter(e=>!e.companion);this._manualHeldTarget=this.target||null;};
 W.prototype.startManualAttack=function(){const t=this.target,m=this.team[this.active];if(!t?.alive||!m||m.hp<=0||!this.summoned||this.travelling||this.travelState?.()||this.pet.z!==this.player.z||!this.isRetainedTarget(t))return false;this.petOrder=null;this._manualHeldTarget=null;return true;};
 // Explicit skill input while that skill is cooling down starts ordinary
 // basic attacks. Never enable global farming, auto-select a Shiny, or
 // drop a KO unless a valid next foe exists. Auto rotation only calls ready skills.
 W.prototype.requestCooldownBasic=function(slot){
  const m=this.activeMoves()[slot],member=this.team[this.active];
  if(!m||!member||member.hp<=0||member.level<m.lvl||this.cooldownLeft(slot)<=0||!this.summoned||this.travelling||this.travelState?.()||this.statusBlocked?.(this.pet)||this.safe(this.player)||this.safe(this.pet)||(this.swapUntil||0)>this.clock||(this.form().dexBase||this.form().key)==='ditto')return false;
  if(!this.target?.alive||!this.isRetainedTarget(this.target)){
   const chosen=this.manualTargets().find(w=>!this.isShiny(w));
   if(!chosen||!this.selectTarget(chosen.id))return false;
  }
  if(!this.startManualAttack())return false;
  // Cancel a different queued cast; preserve already launched timelines
  // and the original basic attack timer, never reset damage or cooldown.
  this.pendingCast=null;this._blockedCast=null;return true;
 };
 W.prototype.stopOrClearManualAttack=function(){if(!this.target){if(this.autoAttack){this.setAutoAttack(false);return true;}return false;}if(this.target.alive&&!this.manualTargetHeld()){this.holdManualCombat();this.message('Dừng đánh · nhấn xuống lần nữa để bỏ mục tiêu.');return true;}this.cancelTarget();this.message('Đã bỏ mục tiêu.');return true;};
 W.prototype.selectFarmTarget=function(w){if(!this.isFarmTarget(w)||!this.selectTarget(w.id))return false;this._farmSelectedId=w.id;return true;};
 const nearest=W.prototype.selectNearest;
 W.prototype.selectNearest=function(){if(!this.data.content||this.gymBattle||this.storyState().arena?.active)return nearest.call(this);const w=this.farmTargets()[0];if(w){this.selectFarmTarget(w);return w;}const special=this.wild.find(w=>w.campaign&&w.alive&&!this.isShiny(w)&&this.inFarmView(w)&&!this.safe(w)&&this.lineOfSight(this.player,w));if(special){this.selectTarget(special.id);return special;}this.message('Không có Pokémon trong tầm nhìn.');return null;};
 W.prototype.cycleTarget=function(direction=1){
  const list=this.manualTargets();
  if(!list.length){this._farmCycle=[];this.message('Không có mục tiêu hợp lệ trong tầm nhìn.');return false;}
  const byId=new Map(list.map(w=>[w.id,w])),ring=(this._farmCycle||[]).filter(id=>byId.has(id));
  for(const w of list)if(!ring.includes(w.id))ring.push(w.id);
  this._farmCycle=ring;
  const i=ring.indexOf(this.target?.id),step=direction<0?-1:1,next=i<0?(step<0?ring.length-1:0):(i+step+ring.length)%ring.length;
  const ok=this.selectTarget(byId.get(ring[next]).id);if(ok)this.holdManualCombat();return ok;
 };
 const petTick=W.prototype.tickPet;
 W.prototype.tickPet=function(){
  if(this.data.content&&this.target&&!this.isRetainedTarget(this.target)){
   if(this.petOrder){this.clearFieldCombatTarget();this._autoPickedTarget=null;}else this.cancelTarget();
  }
  return petTick.call(this);
 };
 const cast=W.prototype.cast;W.prototype.cast=function(slot){const move=this.activeMoves()[slot];if(this.data.content&&move&&move.kind!=='support'&&!this.target?.alive&&!this.gymBattle&&!this.storyState().arena?.active){const target=this.farmTargets()[0];if(target){if(!this.summoned||this.team[this.active].hp<=0||this.cooldownLeft(slot)>0||this.team[this.active].level<move.lvl||this.statusBlocked(this.pet)||(this.castReadyAt||0)>this.clock||(this.swapUntil||0)>this.clock||this.travelState()||this.safe(this.player))return false;this.selectFarmTarget(target);}}const ok=cast.call(this,slot);if(move&&move.kind!=='support'&&(ok||this.pendingCast?.index===move.index&&this.pendingCast?.targetId===this.target?.id))this.startManualAttack();return ok;};
 W.prototype.genderFor=function(key,seed=0){const base=this.catalog[key]?.dexBase||key;if(!this.data._genderRules){const source=this.data.content?.scripts?.['lib/game rate.lua']||'';this.data._genderRules={};for(const [name,value]of [['male','male'],['female','female'],['genderless','none']]){const body=source.match(new RegExp('local\\s+'+name+'\\s*=\\s*\\{([^}]+)\\}'))?.[1]||'';for(const m of body.matchAll(/['"]([^'"]+)['"]/g))this.data._genderRules[m[1]]=value;}}if(this.data._genderRules[base])return this.data._genderRules[base];let hash=Number(seed)||0;for(const c of base)hash=(hash*31+c.charCodeAt(0))>>>0;return hash%2?'male':'female';};
 W.prototype.ensureGender=function(member,seed=0){if(!member)return;const expected=this.genderFor(member.key||member.name,seed);if(expected==='none'||!['male','female'].includes(member.gender))member.gender=expected;member.genderAssigned=true;};
 W.prototype.initializeGenders=function(){this.team.forEach((m,i)=>this.ensureGender(m,i+1));this.storyState().box.forEach((m,i)=>this.ensureGender(m,i+101));if(!this._wildGenders){for(const w of this.wild)this.ensureGender(w,w.id+w.x*17+w.y*31);this._wildGenders=true;}};
 const spawn=W.prototype.spawnLocal;W.prototype.spawnLocal=function(...args){const w=spawn.apply(this,args);if(w)this.ensureGender(w,w.id+w.x*17+w.y*31);return w;};
 const catchTarget=W.prototype.catchTarget;W.prototype.catchTarget=function(...args){const target=this.target||this.nearestFainted(),boxBefore=this.storyState().box.length,result=catchTarget.apply(this,args);if(result&&target){this.ensureGender(target,target.id+target.x*17+target.y*31);const member=this.storyState().box.length>boxBefore?this.story.box.at(-1):this.team.at(-1);member.gender=target.gender;member.genderAssigned=true;}return result;};
 const give=W.prototype.givePokemon;W.prototype.givePokemon=function(...args){const before=this.team.length,boxBefore=this.storyState().box.length,result=give.apply(this,args);if(this.team.length>before)this.ensureGender(this.team.at(-1),this.team.length);if(this.story.box.length>boxBefore)this.ensureGender(this.story.box.at(-1),this.story.box.length+100);return result;};
 W.prototype.buyOutfit=function(id){const o=this.wardrobeEntries().find(o=>o.id===Number(id));if(!o||!o.id||this.storageValue(o.id)>0||this.gymBattle)return false;const vip=o.id>=133,vendor=this.npcs.find(n=>n.script===(vip?'clothes vip.lua':'clothes.lua')&&this.canTalk(n.id));if(!vendor){this.message('Đến gần cửa hàng trang phục để mua.');return false;}if(vip){if(this.itemCount(2145)<o.cost)return false;this.removeItem(2145,o.cost);}else{if(this.coins<o.cost)return false;this.coins-=o.cost;}this.storyState().storage[o.id]=1;this.message('Đã mua trang phục.');return true;};
 const tick=W.prototype.tick;W.prototype.tick=function(ms){if(this.data.content&&!this._wildGenders)this.initializeGenders();return tick.call(this,ms);};
 const save=W.prototype.save;W.prototype.save=function(){if(this.data.content)this.initializeGenders();const state=save.call(this);state.team.forEach((m,i)=>{m.gender=this.team[i].gender;m.genderAssigned=true;});return state;};
 W.prototype.wardrobeEntries=function(){return [{id:0,name:'Mặc định',male:159,female:160,cost:0},...(this.data.content?.clothes||[])].filter(o=>this.data.content.outfits[o.male]&&this.data.content.outfits[o.female]);};
 W.prototype.wearOutfit=function(id,sex=this.storyState().sex){const entry=this.wardrobeEntries().find(o=>o.id===Number(id));if(!entry||this.travelState()||this.gymBattle||![0,1].includes(Number(sex)))return false;if(entry.id!==0&&this.storageValue(entry.id)<=0){this.message('Mua trang phục tại cửa hàng trước khi mặc.');return false;}this.storyState().sex=Number(sex);this.storyState().outfit=Number(sex)===1?entry.male:entry.female;this.previewOutfit=null;this.nativeEffect(21,this.player);return true;};
})(typeof globalThis!=='undefined'?globalThis:this);
