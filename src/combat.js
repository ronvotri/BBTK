/* Six active slots; every remaining original learnset move is retained as passive.
 * Source-reviewed passive dispatch is separate from legacy bounded bonuses. */
(function(root){
 'use strict';
 const ACTIVE=root.BBTKCore.ACTIVE_SLOTS,LEGACY_PASSIVE_SLOTS=root.BBTKCore.MAX_MOVES-ACTIVE;
 const W=root.BBTKCore.World, norm=s=>s.toLowerCase().replace(/[^a-z]/g,''),cap=(n,a,b)=>Math.max(a,Math.min(b,n));
 const support=/^(acidarmor|calmmind|emergencycall|focus|followme|greatlove|healarea|invisible|irondefenses|magiccoat|protection|raindance|roost|sleeptalk|substitute|sunnyday|watersport|agility|harden|withdraw|defensecurl|barrier|reflect|lightscreen|protect|recover|rest|softboiled|synthesis|growth|swordsdance|focusenergy|meditate|amnesia|doubleteam|minimize|mist|haze|splash|teleport)$/;
 const control=/^(thunderwave|poisonpowder|sleeppowder|stunspore|hypnosis|sing|supersonic|disable|glare|leer|growl|screech|smokescreen|stringshot|bind|charm|confuseray|leechseed|lovelykiss|meanlook|poisongas|roar|sandattack|taunt|toxic|toxicspikes|whirlwind|wrap)$/;
 const healing=/recover|rest|softboiled|synthesis|roost|healarea/;
 const preferred={pikachu:['thundershock','quickattack','thunderwave','irontail','thunder'],raichu:['thundershock','quickattack','thunderwave','irontail','thunder']};
 const power={thundershock:5,quickattack:8,irontail:8,volttackle:12,thunder:14,thunderwave:3};
 function isAreaMove(move){
  const s=root.BBTKBalance?.sourceSpec(move);if(!s||s.single)return false;
  if(s.supportAreaEffect!==undefined||s.sourceFollow)return true;
  if(s.area?.matrix)return s.area.matrix.flat().filter(n=>n===1||n===3).length>1;
  return !!s.timed;
 }
 function baselineProfile(species){
  if((species.dexBase||species.key)==='ditto')return {active:[{move:'Transform',lvl:1,cd:12,type:'normal',distance:6,index:0,kind:'transform'}],passive:[],reserve:[]};
  const moves=species.moves.map((m,index)=>({...m,index,kind:support.test(norm(m.move))?'support':control.test(norm(m.move))?'control':'damage'}));
  let selected=[];
  if(preferred[species.key])selected=preferred[species.key].map(name=>moves.find(m=>norm(m.move)===name)).filter(Boolean);
  else{
   // Keep early skills usable; reserve one support/control and a late finisher.
   const early=[...moves].sort((a,b)=>a.lvl-b.lvl||a.index-b.index);
   for(const candidate of [early[0],moves.find(m=>m.kind==='control'),moves.find(m=>m.kind==='support'),early.find(m=>m.kind==='damage'&&m!==early[0]),[...early].reverse().find(m=>m.kind==='damage'),...early])if(candidate&&!selected.includes(candidate)&&selected.length<ACTIVE)selected.push(candidate);
  }
  for(const candidate of [...moves].sort((a,b)=>a.lvl-b.lvl||a.index-b.index))if(selected.length<ACTIVE&&!selected.includes(candidate))selected.push(candidate);
  const dragonite=(species.dexBase||species.key)==='dragonite',sky=dragonite&&moves.find(m=>norm(m.move)==='skystorm'),beam=dragonite&&moves.find(m=>norm(m.move)==='hyperbeam');
  if(dragonite&&sky&&beam){selected=selected.filter(m=>m!==sky);if(!selected.includes(beam)){if(selected.length>=ACTIVE)selected[ACTIVE-1]=beam;else selected.push(beam);}}
  const snorlax=(species.dexBase||species.key)==='snorlax',sleepTalk=snorlax&&moves.find(m=>norm(m.move)==='sleeptalk'),rest=moves.find(m=>norm(m.move)==='rest'),sleep=rest||moves.find(m=>/^(sleep|sleeppowder|sleeppower|hypnosis|sing|lovelykiss|spore|darkvoid|grasswhistle|yawn)$/.test(norm(m.move)));
  if(sleep){selected=selected.filter(m=>m!==sleep&&m!==sleepTalk);for(const m of moves)if(selected.length<ACTIVE-1&&m!==sleep&&m!==sleepTalk&&!selected.includes(m))selected.push(m);selected=selected.slice(0,ACTIVE-1);selected.push(sleep);}
  if(sleepTalk)selected=selected.filter(m=>m!==sleepTalk);
  // Visual ordering does not change the original cooldown/save indexes.
  const ordered=selected.filter(m=>m!==rest),active=[...ordered.filter(m=>!isAreaMove(m)),...ordered.filter(isAreaMove),...(rest?[rest]:[])].slice(0,ACTIVE),indexes=new Set(active.map(m=>m.index));
  const remaining=moves.filter(m=>!indexes.has(m.index)).sort((a,b)=>a.lvl-b.lvl||a.index-b.index),passive=[];
  for(const candidate of [remaining.find(m=>m.kind==='support'),remaining.find(m=>m.kind==='control'),remaining.find(m=>m.kind==='damage'),...remaining])if(candidate&&!passive.includes(candidate)&&passive.length<LEGACY_PASSIVE_SLOTS)passive.push(candidate);
  if(sky&&!passive.includes(sky)){if(passive.length>=LEGACY_PASSIVE_SLOTS)passive[passive.length-1]=sky;else passive.push(sky);}
  if(sleepTalk&&!passive.includes(sleepTalk)){if(passive.length>=LEGACY_PASSIVE_SLOTS)passive[passive.length-1]=sleepTalk;else passive.push(sleepTalk);}
  // Keep the previous four passive slots first for stable proc order and avoid
  // changing legacy fallback stats in this structural migration. Every former
  // reserve move now gets its own true original index and no invented bonus.
  const used=new Set([...indexes,...passive.map(m=>m.index)]),restored=remaining.filter(m=>!used.has(m.index));
  return {active,passive:[...passive.map(m=>({...m,passive:true,effect:m.kind==='support'?'ward':m.kind==='control'?'pressure':'charge'})),...restored.map(m=>({...m,passive:true,formerReserve:true}))],reserve:[]};
 }
 // Only reviewed self buffs with a species-specific XML + Lua buff trigger
 // are eligible. The original profile remains the audit baseline, and
 // source-free fixtures / legacy datasets retain their original layout.
 const selfBuffNames=new Set(['rage','harden','defensecurl','focus','calmmind','strafe','darkaccurate','reflect','protect','agility','wardog','irondefenses','magiccoat','invisible','furiouslegs','ultimatechampion']);
 const sourcePolicies=new WeakMap();
 function installSourceSelfBuffSlots(data){
  for(const species of [...data.species,...(data.extraSpecies||[])]){
   const rules=data.sourceOwnedPassives?.rules?.[species.dexBase||species.key],eligible=new Set(),reviewedIndexes=new Set();
   if(rules)for(const [index,move]of species.moves.entries()){
    const rule=rules[norm(move.move)],spec=root.BBTKBalance?.sourceSpec(move);
    if(rule&&move.originalRule&&spec)reviewedIndexes.add(index);
    if(selfBuffNames.has(norm(move.move))&&rule?.dispatch==='buff'&&rule.chance>0&&rule.interval>0&&rule.innerChance>0&&spec?.supportBuffs&&spec.supportAreaEffect===undefined&&!spec.sourceFollow&&!spec.heal)eligible.add(index);
   }
   sourcePolicies.set(species,{eligible,reviewedIndexes});
  }
 }
 function profileBeforeManualActive(species){
  const before=baselineProfile(species),policy=sourcePolicies.get(species);
  if(!policy?.eligible.size||(species.dexBase||species.key)==='ditto')return before;
  const moved=before.active.filter(m=>policy.eligible.has(m.index));
  if(!moved.length)return before;
  const selected=before.active.filter(m=>!policy.eligible.has(m.index));
  // Keep every surviving active move in relative order. Fill newly freed
  // slots with reviewed offensive handlers, prioritizing moves without a
  // working passive trigger so functioning passives are not needlessly lost.
  const candidates=before.passive.filter(m=>{
   const n=norm(m.move),s=root.BBTKBalance?.sourceSpec(m);
   return !policy.eligible.has(m.index)&&n!=='sleeptalk'&&n!=='rest'&&n!=='selfdestruction'&&n!=='explosion'&&
    !((species.dexBase||species.key)==='dragonite'&&n==='skystorm')&&s&&!(s.supportBuffs||s.heal||s.sourceFollow||s.forceKind==='support'||m.kind==='support');
  }).sort((a,b)=>Number(policy.reviewedIndexes.has(a.index))-Number(policy.reviewedIndexes.has(b.index))||a.lvl-b.lvl||a.index-b.index);
  const promoted=[];
  for(const m of candidates){if(selected.length>=before.active.length)break;const {effect,passive,formerReserve,...clean}=m;selected.push(clean);promoted.push(m.index);}
  const rest=selected.find(m=>norm(m.move)==='rest'),ordered=selected.filter(m=>m!==rest);
  const active=[...ordered.filter(m=>!isAreaMove(m)),...ordered.filter(isAreaMove),...(rest?[rest]:[])];
  const passive=[...before.passive.filter(m=>!promoted.includes(m.index)),...moved.map(m=>({...m,kind:'support',passive:true,migratedSelfBuff:true}))];
  return {active,passive,reserve:[],migration:{demoted:moved.map(m=>m.index),promoted}};
 }
 // Owner policy: Selfdestruction is a deliberate command, never an
 // automatic rotation or passive proc. Keep the original recharge index.
 const manualOnly=m=>/^(selfdestruction|explosion)$/.test(norm(m?.move||''));
 function profile(species){
  const before=profileBeforeManualActive(species);
  const bomb=before.passive.find(m=>norm(m.move)==='selfdestruction'&&root.BBTKBalance?.sourceSpec(m)?.special==='selfdestruction');
  const already=before.active.map(m=>manualOnly(m)?{...m,manualOnly:true}:m);
  if(!bomb)return {...before,active:already};
  const policy=sourcePolicies.get(species),early=already.filter(m=>m.kind==='damage'&&!manualOnly(m)).sort((a,b)=>a.lvl-b.lvl||a.index-b.index)[0];
  const options=already.filter(m=>m!==early&&m.kind==='damage'&&!manualOnly(m));
  // Prefer an existing positive source registration, then redundant area
  // damage, then later unlock. Do not remove early/control/support skills.
  options.sort((a,b)=>Number(!!policy?.reviewedIndexes.has(b.index))-Number(!!policy?.reviewedIndexes.has(a.index))||Number(isAreaMove(b))-Number(isAreaMove(a))||b.lvl-a.lvl||b.index-a.index);
  const demoted=already.length>=ACTIVE?(options[0]??already.filter(m=>m!==early&&!manualOnly(m)).at(-1)):null;
  if(already.length>=ACTIVE&&!demoted)return {...before,active:already};
  const {passive,effect,formerReserve,...clean}=bomb,selected=[...already.filter(m=>m!==demoted),{...clean,manualOnly:true}],rest=selected.find(m=>norm(m.move)==='rest'),ordered=selected.filter(m=>m!==rest);
  return {...before,active:[...ordered.filter(m=>!isAreaMove(m)),...ordered.filter(isAreaMove),...(rest?[rest]:[])],passive:[...before.passive.filter(m=>m.index!==bomb.index),...(demoted?[{...demoted,passive:true,migratedManualActive:true}]:[])],manualMigration:{promoted:bomb.index,demoted:demoted?.index??null}};
 }
 W.prototype.combatProfile=function(){return profile(this.form());};
 W.prototype.activeMoves=function(){return this.combatProfile().active;};
 // The approach goal and actual attack must use the exact same range.
 W.prototype.combatMoveRange=function(move){
  if(!move)return 1;
  return /^(lick|bite|crunch)$/.test(norm(move.move||''))?1:move.kind==='transform'?6:move.kind==='control'?Math.max(4,move.distance||1):move.target===false?4:move.distance||1;
 };
 W.prototype.passiveStats=function(){
  const unlocked=this.combatProfile().passive.filter(m=>m.effect&&m.lvl<=this.team[this.active].level&&!this.ownedSourcePassiveRule?.(this.form(),m));
  const count=effect=>unlocked.filter(m=>m.effect===effect).length;
  return {damage:Math.min(.12,count('charge')*.03),guard:Math.min(.15,count('ward')*.05),pressure:Math.min(.15,count('pressure')*.05),unlocked};
 };
 W.prototype.combatBank=function(){
  if(!this._combatBanks)this._combatBanks=this.team.map(t=>{
   const forms={};for(const [form,skills]of Object.entries(t.recharge||{})){forms[form]={};for(const [index,remaining]of Object.entries(skills))forms[form][index]=this.clock+cap(Number(remaining)||0,0,120000);}
   return forms;
  });
  const bank=this._combatBanks[this.active]||(this._combatBanks[this.active]={});return bank[this.form().key]||(bank[this.form().key]={});
 };
 W.prototype.cooldownLeft=function(slot){const m=this.activeMoves()[slot];return m?Math.max(0,(this.combatBank()[m.index]||0)-this.clock):0;};
 const originalCast=W.prototype.cast,originalDamage=W.prototype.damage,originalTick=W.prototype.tick,originalChoose=W.prototype.choose,originalToggle=W.prototype.toggleSummon,originalSave=W.prototype.save;
 W.prototype.cast=function(slot){
  if(!Number.isInteger(slot)||slot<0||slot>=ACTIVE)return false;
  const move=this.activeMoves()[slot];if(!move)return false;
  this.cooldowns=this.combatBank();
  if((this.swapUntil||0)>this.clock){this.message('Đợi Pokémon ổn định sau khi đổi.');return false;}
  if(move.kind==='support'){
   if(!this.summoned||this.team[this.active].level<move.lvl||this.cooldownLeft(slot)>0)return false;
   this.cooldowns[move.index]=this.clock+(move.cd||20)*1000;
   if(healing.test(norm(move.move)))this.team[this.active].hp=Math.min(100,this.team[this.active].hp+20);
   else{this.guardUntil=this.clock+8000;this.guardMember=this.active;}
   this.beginActorAction(this.pet,move,650);this.message(move.move+(healing.test(norm(move.move))?' · hồi 20% HP.':' · giảm 20% sát thương trong 8 giây.'));return true;
  }
  return originalCast.call(this,move.index);
 };
 W.prototype.performCast=function(index,target){
  const move=this.activeMoves().find(m=>m.index===index),member=this.team[this.active];if(!move||!target?.alive)return false;
  this.cooldowns=this.combatBank();
  if(!this.summoned||member.level<move.lvl||(this.cooldowns[index]||0)>this.clock||this.safe(this.pet)||this.safe(this.player)||this.safe(target))return false;
  const range=this.combatMoveRange(move);
  if(this.distance(this.pet,target)>range||!this.lineOfSight(this.pet,target))return false;
  this.pendingCast=null;this.cooldowns[index]=this.clock+(move.cd||12)*1000;this.beginActorAction(this.pet,move,650,target);
  if(move.kind==='transform'){
   if(this.beginDittoTransform)return this.beginDittoTransform(target);this.transform=target.name;this.cooldowns=this.combatBank();this.message('Ditto biến hình thành '+this.form().name+'.');return true;
  }
  if(move.kind==='control')target.slowUntil=this.clock+3000;
  const base=power[norm(move.move)]??(move.kind==='control'?3:8);
  const damage=cap(Math.round(((this.dittoCombatStat?.('atk',this.form().atk)??this.form().atk)*(root.BBTKNature?.multiplier(member,'atk')??1)+member.level)*.18-this.catalog[target.name].def*(root.BBTKNature?.multiplier(target,'def')??1)*.05+base),move.kind==='control'?3:6,42);
  this.damage(target,damage,move.type);this.message(`${move.move} · ${damage} HP${move.kind==='control'?' · làm chậm 3 giây':''}.`);return true;
 };
 W.prototype.damage=function(target,amount,type){
  const p=this.passiveStats();originalDamage.call(this,target,Math.round(amount*(1+p.damage)),type);
  if(target.alive&&p.pressure&&(this.pressureAt||0)<=this.clock){target.slowUntil=this.clock+1200;this.pressureAt=this.clock+8000;}
 };
 W.prototype.choose=function(index){
  if(index===this.active||!this.team[index]||(this.swapUntil||0)>this.clock)return false;
  this.combatBank();originalChoose.call(this,index);this.cooldowns=this.combatBank();this.swapUntil=this.clock+1000;this.guardUntil=0;return true;
 };
 W.prototype.toggleSummon=function(){this.combatBank();originalToggle.call(this);this.cooldowns=this.combatBank();this.guardUntil=0;};
 W.prototype.tick=function(ms){
  this.cooldowns=this.combatBank();const member=this.team[this.active],before=member.hp;
  for(const w of this.wild)if(w.slowUntil>this.clock&&w.stepAt<=this.clock)w.stepAt=this.clock+500;
  originalTick.call(this,ms);
  if(!this.data.content&&member.hp<before&&member.hp>0){const reduction=this.passiveStats().guard+(this.guardUntil>this.clock&&this.guardMember===this.active? .20:0);member.hp=Math.min(before,member.hp+(before-member.hp)*Math.min(.30,reduction));}
 };
 W.prototype.save=function(){
  this.combatBank();const s=originalSave.call(this);
  s.team=s.team.map((t,i)=>({...t,recharge:Object.fromEntries(Object.entries(this._combatBanks[i]||{}).map(([form,skills])=>[form,Object.fromEntries(Object.entries(skills).map(([k,until])=>[k,Math.max(0,until-this.clock)]).filter(([,left])=>left>0))]))}));return s;
 };
 W.prototype.resetMemberCooldowns=function(index=this.active){if(!Number.isInteger(index)||!this.team[index])return false;this.combatBank();this.team[index].recharge={};this._combatBanks[index]={};if(index===this.active)this.cooldowns=this.combatBank();return true;};
 W.prototype.healCooldowns=function(){this._combatBanks=this.team.map(()=>({}));this.cooldowns=this.combatBank();};
 const originalHeal=W.prototype.healAt;W.prototype.healAt=function(id){const ok=originalHeal.call(this,id);if(ok)this.healCooldowns();return ok;};
 root.BBTKCombat={profile,baselineProfile,profileBeforeManualActive,installSourceSelfBuffSlots,norm,isAreaMove,manualOnly};if(typeof module!=='undefined')module.exports=root.BBTKCombat;
})(typeof globalThis!=='undefined'?globalThis:this);
