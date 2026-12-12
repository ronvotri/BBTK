/* Offline field powers, controlled creatures, hostile AI and resumable arena waves. */
(function(root){
 const W=root.BBTKCore.World;
 W.prototype.blackout=async function(){const s=this.storyState(),home=s.home||{x:this.data.start[0],y:this.data.start[1],z:this.data.start[2]};this.player.hp=100;this.coins=Math.max(0,this.coins-Math.min(200,Math.floor(this.coins*.05)));this.gymBattle=null;for(const w of this.wild)if(w.gym||w.arena){w.alive=false;w.respawn=Infinity;}else if(this.distance(this.player,w)<16)w.attackAt=0;if(s.arena)s.arena.active=false;s.travel=null;s.underwater=false;s.storage[40006]=-1;this.releaseControl();for(const m of this.team){m.hp=100;this.clearMemberStatuses(m);}this.healCooldowns();this.path=[];this.cancelTarget();let ok=await this.relocate([home.x,home.y,home.z]);if(!ok)ok=await this.relocate(this.data.start);this.summoned=true;this.placePet();this.message('Đã trở về nơi hồi phục. Cả đội đã khỏe lại.');return ok;};
 W.prototype.leaveSafari=async function(){const s=this.storyState(),origin=s.safariOrigin||{x:976,y:769,z:7};s.storage[60003]=-1;this.safariExitAt=0;s.safariOrigin=null;return this.relocate([origin.x,origin.y,origin.z]);};
 W.prototype.useRope=function(p){if(this.itemCount(2120)<1||this.distance(this.player,p)>1||!this.terrainAt(p.x,p.y,p.z).includes('rope'))return false;return this.relocate([p.x,p.y+1,p.z-1]);};
 W.prototype.blink=function(p){const denied=this.fieldOrderDenied();if(denied){this.message(denied);return false;}const s=this.storyState();if(s.blinkCooldown>0){this.message('Blink đang hồi · '+Math.ceil(s.blinkCooldown/1000)+' giây.');return false;}if(!this.summoned||this.team[this.active]?.hp<=0||!this.hasHM('Blink')||this.gymBattle||this.distance(this.player,p)>6||!this.canWalk(p.x,p.y,p.z)||!this.lineOfSight(this.player,p)){this.message('Blink cần Pokémon khỏe có HM, điểm trống trong 6 ô cùng tầng và không bị chắn.');return false;}if(this.occupiedNpc(p.x,p.y,p.z)||this.wild.some(w=>w.alive&&this.distance(w,p)===0)){this.message('Điểm Blink đang có nhân vật hoặc Pokémon.');return false;}s.blinkCooldown=15000;this.nativeEffect(138,this.pet);this.prepareOtherOrder(true);Object.assign(this.pet,p);this.petOrder={...p,goal:(x,y)=>x===p.x&&y===p.y};this.nativeEffect(138,this.pet);return true;};
 W.prototype.controlMind=function(target){
  const fail=t=>{this.message(t);return false;},denied=this.fieldOrderDenied();if(denied)return fail(denied);if(!this.summoned||!this.hasHM('Control Mind')||this.gymBattle||this.storyState().arena?.active||this.travelState()||target.gym||target.campaign||target.name==='scyther'||this.distance(this.pet,target)>6||!this.lineOfSight(this.pet,target)||this.team[this.active].level-(target.level||1)<=10||this.storyState().controlCooldown>0)return fail('Cần Control Mind, cao hơn mục tiêu ít nhất 11 cấp và mục tiêu trong tầm.');
  const casterType=this.form().type1;this.prepareOtherOrder(true);this.petOrder=null;if(this.target===target)this.clearFieldCombatTarget();this.controlledWild={target,before:{...target},remaining:20000};target.alive=false;target.respawn=Infinity;this.transform=target.name;this.cooldowns=this.combatBank();Object.assign(this.pet,{x:target.x,y:target.y,z:target.z});this.storyState().controlCooldown=(casterType==='ghost'?100:casterType==='psychic'?80:120)*1000;this.nativeEffect(138,this.pet);this.message('Đang điều khiển '+this.catalog[target.name].name+' trong 20 giây.');return true;
 };
 W.prototype.releaseControl=function(){if(!this.controlledWild)return;const {target,before}=this.controlledWild;Object.assign(target,before,{alive:true,attackAt:0});this.controlledWild=null;this.transform=null;this.cooldowns=this.combatBank();this.placePet();this.cancelTarget();};
 const choose=W.prototype.choose;W.prototype.choose=function(i){this.releaseControl();return choose.call(this,i);};const toggle=W.prototype.toggleSummon;W.prototype.toggleSummon=function(){this.releaseControl();return toggle.call(this);};
 W.prototype.enterColiseum=async function(){
  if(this.gymBattle||this.travelState()||!this.summoned||this.team[this.active].hp<=0||this.team[this.active].level<30){this.message('Cần Pokémon cấp 30 khỏe mạnh, đang ra sân, để vào đấu trường.');return false;}const origin={x:this.player.x,y:this.player.y,z:this.player.z};if(!await this.relocate([1168,322,13]))return false;this.storyState().arena={active:true,origin,round:1,cleared:0,enemies:[]};this.setAutoAttack(false);this.message('Đấu trường thời gian · đi đến vùng trung tâm để bắt đầu.');return true;
 };
 W.prototype.leaveColiseum=async function(){const a=this.storyState().arena;if(!a?.active)return false;a.active=false;for(const w of this.wild)if(w.arena)w.alive=false;return this.relocate([a.origin.x,a.origin.y,a.origin.z]);};
 W.prototype.arenaWave=function(){const a=this.storyState().arena;if(!a?.active||this.player.z!==13||Math.abs(this.player.x-1168)>20||Math.abs(this.player.y-292)>22)return;
  if(this.wild.some(w=>w.arena&&w.alive))return;
  if(a.started){if(a.cleared<a.round){a.cleared=a.round;this.storyState().coliseumLevel=Math.min(250,(this.storyState().coliseumLevel||0)+1);this.storyState().storage[60010]=Math.max(0,Number(this.storageValue(60010)))+a.round*100;this.coins=Math.min(999999,this.coins+a.round*20);if(a.round%5===0)this.addItem(2157,1,'Nhận được');this.message('Đã vượt đợt '+a.round+' · +'+a.round*20+' xu.');}a.round++;a.started=false;}
  if(a.round>10){a.active=false;this.addItem(6569,1,'Nhận được');this.message('Hoàn thành 10 đợt đấu trường! Nhận Rare Candy.');this.relocate([a.origin.x,a.origin.y,a.origin.z]);return;}
  const available=this.data.species.filter(s=>![144,145,146,150,151].includes(s.id));let count=0;
  for(let r=3;r<10&&count<3+Math.min(5,a.round);r++)for(let dy=-r;dy<=r&&count<3+Math.min(5,a.round);dy++)for(let dx=-r;dx<=r&&count<3+Math.min(5,a.round);dx++)if((Math.abs(dx)===r||Math.abs(dy)===r)&&this.random()<.4){const species=available[Math.min(available.length-1,Math.floor(this.random()*available.length))],w=this.spawnLocal(species.key,Math.min(100,a.round*8+5),{x:1168+dx,y:292+dy,z:13},{arena:true,peaceful:false});if(w){w.attackAt=this.clock+1500;count++;}}
  if(count){a.started=true;this.message('Đợt '+a.round+' · '+count+' Pokémon.');}
 };
 const caught=W.prototype.catchTarget;W.prototype.catchTarget=function(random,id){if(this.storyState().arena?.active){this.message('Không bắt Pokémon trong đấu trường thời gian.');return false;}if(Number(this.storageValue(60003))>0&&Number(id)!==2644){this.message('Khu Safari chỉ dùng Safari Ball.');return false;}const result=caught.call(this,random,id);if(Number(this.storageValue(60003))>0&&this.itemCount(2644)===0)this.safariExitAt=this.clock+4600;return result;};
 const save=W.prototype.save;W.prototype.save=function(){const s=save.call(this),arena=s.story.arena;if(arena?.active)arena.enemies=this.wild.filter(w=>w.arena&&w.alive).map(w=>({name:w.name,x:w.x,y:w.y,z:w.z,level:w.level,hp:w.hp,maxHp:w.maxHp}));return s;};
 // Natural wildlife only. Scripted opponents keep their authored scheduler
 // until the original monster attack registrations have been reviewed.
 W.prototype.isNaturalWild=function(w){return !!w&&!w.gym&&!w.arena&&!w.campaign;};
 // TFS 0.3.6 pinned reference: Map::maxViewportX/Y=11,
 // Creature::canSee() and Monster target-list retention. This is not a
 // proven value from the unavailable original customized binary.
 const SOURCE_VIEW=11,LOCAL_TRAINER_LEASH=14;
 W.prototype.naturalWildViewRange=function(){return SOURCE_VIEW;};
 // XML is a source inventory, not an executable server scheduler. Parse once
 // per registered definition; absent variant attacks never inherit another form.
 const wildXmlCache=new WeakMap(),wildArchiveCache=new WeakMap(),wildMoveCache=new WeakMap(),wildPoolCache=new WeakMap();
 const wildNorm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 function xmlAttrs(text){return Object.fromEntries([...text.matchAll(/([a-zA-Z][\w]*)\s*=\s*(["'])(.*?)\2/g)].map(m=>[m[1].toLowerCase(),m[3]]));}
 W.prototype.sourceWildProfile=function(w){
  const content=this.data.content,spawnDefinition=this.sourceDefinition(w);if(!content||!spawnDefinition)return null;
  let definition=spawnDefinition;
  // mspawn -> doAddWildLevel -> getPokeName(outfit) -> doCreatePokemon(base).
  // Only registered level templates with the exact base outfit are recreated;
  // unknown forms never borrow another species' attacks. Keep sourceDefinition
  // itself unchanged so look.legs/feet still supply the original level range.
  const base=content.monsterDefinitions[w.name];
  if(/^level\//i.test(spawnDefinition.source)&&base&&spawnDefinition.name.toLowerCase().replace(/\s+\d+(?:-\d+)?$/,'')===w.name&&spawnDefinition.look.type===base.look.type)definition=base;
  let cache=wildXmlCache.get(content);if(!cache){cache=new Map();wildXmlCache.set(content,cache);}
  const source=definition.source;if(cache.has(source))return cache.get(source);
  let archive=wildArchiveCache.get(content);if(!archive){archive=new Map(Object.entries(content.monsterArchive||{}).map(([path,raw])=>[path.toLowerCase().replace(/\\/g,'/'),raw]));wildArchiveCache.set(content,archive);}
  const path='monster/'+source.replace(/^monster\//i,''),raw=archive.get(path.toLowerCase());
  const block=raw?.match(/<attacks\b[^>]*>([\s\S]*?)<\/attacks>/i)?.[1];
  const attacks=block?[...block.matchAll(/<attack\b([^>]*?)(?:\/?>)/gi)].map(m=>xmlAttrs(m[1])):[];
  const basic=attacks.find(a=>['atk','range'].includes(a.name?.toLowerCase())&&Number(a.interval)>0);
  const defenses=[...(raw?.match(/<defenses\b[^>]*>([\s\S]*?)<\/defenses>/i)?.[1]||'').matchAll(/<defense\b([^>]*?)(?:\/?>)/gi)].map(m=>xmlAttrs(m[1]));
  const sourceMaxHp=Number(xmlAttrs(raw?.match(/<health\b([^>]*)/i)?.[1]||'').max)||0;
  const result={source,attacks,defenses,sourceMaxHp,staticAttackChance:Math.max(0,Math.min(100,Number(definition.flags.staticattack??95))),preferredDistance:Math.max(1,Math.min(SOURCE_VIEW,Number(definition.flags.targetdistance)||1)),basic:basic?{kind:basic.name.toLowerCase(),interval:Number(basic.interval),range:Number.isFinite(Number(basic.range))&&Number(basic.range)>0?Number(basic.range):basic.name.toLowerCase()==='range'?6:1,type:basic.name.toLowerCase()==='range'?'psychic':'normal'}:null};
  cache.set(source,result);return result;
 };
 W.prototype.naturalWildBasic=function(w){return this.isNaturalWild(w)?this.sourceWildProfile(w)?.basic:null;};
 W.prototype.naturalWildMoves=function(w){
  const source=this.sourceWildProfile(w),species=this.catalog[w.name];if(!source?.attacks.length||!species)return null;
  let pools=wildPoolCache.get(species);if(!pools){pools=new Map();wildPoolCache.set(species,pools);}if(pools.has(source.source))return pools.get(source.source);
  let cached=wildMoveCache.get(species);
  if(!cached){const profile=root.BBTKCombat.profile(species);cached=new Map([...profile.active,...profile.passive,...profile.reserve].map(m=>[wildNorm(m.move),m]));wildMoveCache.set(species,cached);}
  const aliases={hide:'invisible',sleeppower:'sleeppowder',rocknroll:'rocknrock'},rows=[];
  for(const attack of source.attacks){const key=wildNorm(attack.name),move=cached.get(key)||cached.get(aliases[key]);if(!move?.originalRule)continue;
   const spec=root.BBTKBalance.sourceSpec(move),kind=spec?.forceKind||(spec?.supportBuffs?'support':move.kind);
   // Only reviewed actor-local helpers enter the wild pool; never call a
   // companion-only support implementation on the player's Pokemon.
   if(kind==='support'&&!spec?.heal&&!spec?.supportBuffs&&!spec?.sourceCleanse&&spec?.special!=='charm')continue;
   rows.push({...move,kind,cd:Math.round(Math.max(kind==='control'?12:kind==='support'?15:5,Math.min(kind==='support'?28:26,(species.moves.find(m=>wildNorm(m.move)===wildNorm(move.move))?.cd||12)*.55))),sourceAttack:attack.name,sourceInterval:Number(attack.interval)||null,sourceChance:Number(attack.chance)||0});
  }
  pools.set(source.source,rows);return rows;
 };
 W.prototype.chooseSourceWildSkill=function(w,victim,moves){
  const ready=moves.filter(m=>m.lvl<=(w.level||1)&&(w.wildMoveReady?.[wildNorm(m.move)]||0)<=this.clock&&!root.BBTKBalance.sourceSpec(m)?.heal&&this.wildMoveCondition(w,m)&&(m.kind==='support'||this.distance(w,victim)<=this.combatMoveRange(m)&&this.sourceCastPosition(m,w,victim)));
  if(!ready.length)return {move:null,attempted:false};
  const start=(w.id+Math.floor(this.clock/6000))%ready.length;
  for(let i=0;i<ready.length;i++){const m=ready[(start+i)%ready.length];if(this.random()*100<m.sourceChance)return {move:m,attempted:true};}
  return {move:null,attempted:true};
 };
 // Offline frame budget, not a source engine constant. Due actors keep their
 // deadline when deferred, while serviced actors advance theirs: no fixed-ID starvation.
 W.prototype.takeWildPathBudget=function(){if(this._wildPathClock!==this.clock){this._wildPathClock=this.clock;this._wildPathsThisClock=0;}if(this._wildPathsThisClock>=8)return false;this._wildPathsThisClock++;return true;};
 // TFS0.3.6 getNextStep/getDanceStep: staticattack is a chance to stay
 // stationary, not an outgoing damage bonus or a target-switch probability.
 W.prototype.nativeWildDance=function(w,victim,profile){
  if(!this.data.sourceRelays?.engineReference||this.clock<(w._nativeDanceAt||0))return;
  w._nativeDanceAt=this.clock+350;
  if(1+Math.min(99,Math.floor(this.random()*100))<=profile.staticAttackChance)return;
  const distance=this.distance(w,victim),dirs=[[0,-1],[1,0],[0,1],[-1,0]],start=Math.min(3,Math.floor(this.random()*4));
  for(let i=0;i<4;i++){const [dx,dy]=dirs[(start+i)%4],p={x:w.x+dx,y:w.y+dy,z:w.z},key=root.BBTKCore.key(p.x,p.y,p.z);
   if(this.distance(p,victim)!==distance||!this.canWalk(p.x,p.y,p.z,w)||this.safe(p)||!this.lineOfSight(p,victim)||this.occupiedNpc(p.x,p.y,p.z)||this.data.world?.pack?.transitions?.[key]||this.data.fieldActions?.stairs?.[key]||this.distance(p,this.player)===0||this.distance(p,this.pet)===0||this.wild.some(a=>a!==w&&a.alive&&this.distance(a,p)===0)||Math.max(Math.abs(p.x-w.homeX),Math.abs(p.y-w.homeY))>10)continue;
   w.stepAt=this.clock+350;w.stepDuration=350;this.stepActor(w,[[p.x,p.y]]);return;
  }
 };
 W.prototype.approachNaturalWild=function(w,victim){
  if(!this.isNaturalWild(w))return false;
  const profile=this.sourceWildProfile(w);
  if(this.clock<(w.stepAt||0)||this.statusBlocked(w,'move'))return true;
  // Unregistered variants / XML without a basic retain the existing melee
  // fallback, but share the same path budget and protected-step checks.
  const wanted=profile?.basic?Math.min(profile.preferredDistance,profile.basic.range):1,distance=this.distance(w,victim);
  if(distance===wanted&&this.lineOfSight(w,victim)){if(profile?.basic)this.nativeWildDance(w,victim,profile);return true;}
  // Retry at the existing AI movement cadence; stepActor still applies actual
  // species Speed/size, diagonals and strict collision. Never teleport/flee by HP.
  if(!this.takeWildPathBudget())return true;
  w.stepAt=this.clock+350;w.stepDuration=350;
  const legal=(x,y)=>{const p={x,y,z:w.z};return this.distance(p,victim)===wanted&&!this.safe(p)&&this.lineOfSight(p,victim)&&Math.max(Math.abs(x-w.homeX),Math.abs(y-w.homeY))<=10&&this.distance(p,this.player)>0&&this.distance(p,this.pet)>0;};
  const path=this.findPathFrom(w,victim.x,victim.y,w.z,500,legal),next=path[0];
  if(next){const p={x:next[0],y:next[1],z:w.z},k=root.BBTKCore.key(p.x,p.y,p.z);if(this.distance(p,this.player)>0&&this.distance(p,this.pet)>0&&!this.safe(p)&&!this.data.world?.pack.transitions[k]&&!this.data.fieldActions?.stairs?.[k])this.stepActor(w,path);}
  return true;
 };
 W.prototype.playNaturalBasic=function(w,victim,basic){
  if(!basic)return;
  if(basic.kind==='atk'){this.nativeEffect(22,victim);return;}
  if(!this.summoned)return; // existing projectile lifecycle requires a live companion
  const context={caster:w,primary:victim,companion:false,pet:this.pet,member:this.team[this.active],form:this.form().key,origin:{x:w.x,y:w.y,z:w.z},gym:this.gymBattle,arena:!!this.storyState().arena?.active,range:basic.range,born:this.clock};
  this.nativeProjectile?.(31,w,victim,context);
 };
 W.prototype.markWildSkill=function(w,move){w.wildMoveReady=w.wildMoveReady||{};w.wildMoveReady[wildNorm(move.move)]=this.clock+(this.wildShinyCooldown?.(w,Math.max(15000,move.cd*1000,move.sourceInterval||0))??Math.max(15000,move.cd*1000,move.sourceInterval||0));};
 // Per-creature runtime state: never attach a support bank to a saved member.
 const wildBanks=new WeakMap();
 const helperChances={rage:25,agility:40,strafe:25,harden:30,calmmind:25,defensecurl:30,focus:35,wardog:25,protect:40,reflect:50,magiccoat:40,irondefenses:45,furiouslegs:25,ultimatechampion:25,fighterspirit:25,invisible:35,miracleeye:35,darkaccurate:35,protection:35,emergencycall:40,charm:40,acidarmor:40,recover:35,softboiled:40,roost:20,rest:20,healarea:25};
 W.prototype.wildBuffBank=function(w,create=false){
  if(!this.isNaturalWild(w)||!w.alive||!this.wild.includes(w))return null;
  let bank=wildBanks.get(w);if(bank&&(bank.z!==w.z||bank.life!==w.respawn)){wildBanks.delete(w);bank=null;}
  if(!bank&&create){bank={z:w.z,life:w.respawn,values:{},visuals:{},defenseAt:{}};wildBanks.set(w,bank);}return bank;
 };
 W.prototype.wildBuffValue=function(w,kind){const v=this.wildBuffBank(w)?.values[kind];return v&&v.until>this.clock?v.value:0;};
 W.prototype.wildMoveCondition=function(w,move){
  const states=this.actorStatuses(w),sleepTalk=wildNorm(move.move)==='sleeptalk';
  if(root.BBTKBalance.sourceSpec(move)?.requiresUnprotected&&this.wildBuffValue(w,'protect')>0)return false;
  if(sleepTalk)return states.sleep?.remaining>0&&!['freeze','silence','paralyze','fear'].some(k=>states[k]?.remaining>0);
  return !this.statusBlocked(w);
 };
 W.prototype.wildHelperRoll=function(w,move){const chance=helperChances[wildNorm(move.move)];return chance===undefined||Math.min(100,1+Math.floor(this.random()*100))<=chance*(.3+(w.level||1)/200);};
 W.prototype.sourceWildMaximumHealth=function(w,profile=this.sourceWildProfile(w)){
  if(!profile)return 0;const original=this.sourceDefinition(w);
  // doAddWildLevel -> doCreatePokemon: level * getPokeInfo(base).hp * 2.
  // Direct definitions retain their XML health; never invent a variant base.
  return original&&original.source!==profile.source&&/^level\//i.test(original.source)?2*(w.level||1)*(this.catalog[w.name]?.hp||0):profile.sourceMaxHp;
 };
 W.prototype.chooseWildHealing=function(w,moves){
  const ready=moves.filter(m=>root.BBTKBalance.sourceSpec(m)?.heal&&(wildNorm(m.move)==='healarea'?this.wildSupportRecipients(w,true).some(a=>a.hp/(a.maxHp||100)<=.4):w.hp/(w.maxHp||100)<=.4));
  return ready[(w.id+Math.floor(this.clock/6000))%Math.max(1,ready.length)];
 };
 W.prototype.setWildBuffs=function(w,spec){
  const bank=this.wildBuffBank(w,true);if(!bank)return false;
  for(const [kind,value]of Object.entries(spec.supportBuffs||{})){
   const old=bank.values[kind],duration=kind==='protect'?Math.min(15000,Math.max(0,(old?.until||0)-this.clock)+spec.supportSeconds*1000):spec.supportSeconds*1000;
   bank.values[kind]={value,until:this.clock+duration};
  }
  if(spec.caster!==undefined){this.sequenceEffect(spec.caster,w);if(spec.supportRepeat||spec.supportBuffs?.protect)bank.visuals[spec.caster]={until:this.clock+spec.supportSeconds*1000,next:this.clock+1000};}
  return true;
 };
 W.prototype.wildSupportRecipients=function(w,area=false){
  if(!area)return [w];
  const matrix=[[0,0,1,1,1,0,0],[0,1,1,1,1,1,0],[1,1,1,1,1,1,1],[1,1,1,3,1,1,1],[1,1,1,1,1,1,1],[0,1,1,1,1,1,0],[0,0,1,1,1,0,0]],cells=new Set(root.BBTKContent.areaOffsets(matrix,false,0,64).map(([x,y])=>(w.x+x)+','+(w.y+y)));
  // isEnemy: ordinary wilds are allies; scripted encounters, player and shiny
  // bystanders are not an implicit support group in the offline adapter.
  return [w,...this.wild.filter(a=>a!==w)].filter(a=>a.alive&&this.isNaturalWild(a)&&a.z===w.z&&cells.has(a.x+','+a.y)&&!this.safe(a)&&this.lineOfSight(w,a)&&(a===w||!this.isShiny(a))).slice(0,8);
 };
 W.prototype.castWildSupport=function(w,move,options={}){
  const s=root.BBTKBalance.sourceSpec(move),name=wildNorm(move.move);if(!s||!options.relay&&(!this.wildMoveCondition(w,move)||!this.wildHelperRoll(w,move)))return false;
  let adjusted=s;
  if(s.special==='charm')adjusted={supportBuffs:this.random()<.5?{attack:.30}:{defense:.30},supportSeconds:10,caster:149,supportRepeat:true};
  if(s.supportFocusSeconds&&this.wildBuffValue(w,'focus')){delete this.wildBuffBank(w).values.focus;adjusted={...adjusted,supportSeconds:s.supportFocusSeconds};}
  for(const actor of this.wildSupportRecipients(w,s.supportAreaEffect!==undefined)){
   if(s.sourceCleanse){for(const k of ['sleep','freeze','slow','confusion','fear','burn','poison','seed','silence'])delete this.actorStatuses(actor)[k];}
   else this.setWildBuffs(actor,adjusted);
   if(s.supportAreaEffect!==undefined)this.sequenceEffect(s.supportAreaEffect,actor);
  }
  // Invisible duration and initial FX are now shared with the owned support adapter.
  if(s.outfit&&s.outfitSeconds)this.sourcePose?.(w,s.outfit,s.outfitSeconds);
  this.beginActorAction(w,move,650,w);return true;
 };
 // Retain the offline maximum damage budget when native defense polling is
 // faster than the former fallback. No catch-up burst or extra KO reward path.
 W.prototype.wildDefenseHit=function(w,amount){
  const bank=this.wildBuffBank(w,true);if(!bank||!this.summoned)return 0;
  if(!bank.damageWindow||bank.damageWindow.until<=this.clock)bank.damageWindow={until:this.clock+6000,remaining:20};
  const hit=Math.min(Math.max(0,amount),bank.damageWindow.remaining);bank.damageWindow.remaining-=hit;
  return hit>0?this.receiveSourceHit(hit,w):0;
 };
 W.prototype.tickWildDefenses=function(w){
  const profile=this.sourceWildProfile(w);if(!profile)return;
  const bank=this.wildBuffBank(w,true);
  for(const [id,v]of Object.entries(bank.visuals)){if(v.until<=this.clock)delete bank.visuals[id];else if(v.next<=this.clock){this.sequenceEffect(Number(id),w);v.next=this.clock+1000;}}
  for(const row of profile.defenses){
   const name=wildNorm(row.name);if(!['hp','snore','splash'].includes(name))continue;
   // Explicit XML interval wins. Missing server defaults use the existing
   // bounded six-second offline skill clock, never a guessed native interval.
   const interval=Number(row.interval)>0?Number(row.interval):this.data.sourceRelays?.engineReference?.defaultSpellIntervalMs||6000;
   if(bank.defenseAt[name]===undefined){bank.defenseAt[name]=this.clock+interval;continue;}
   if(bank.defenseAt[name]>this.clock)continue;bank.defenseAt[name]=this.clock+interval;
   if(this.random()*100>=(row.chance===undefined?100:Number(row.chance)))continue;
   if(name==='hp'){
    // Original (sourceMax/3000)*random(1,3)+1, normalized to offline maxHp.
    const maximum=this.sourceWildMaximumHealth(w,profile);
    if(!this.statusBlocked(w)&&maximum>0)this.healSourceActor(w,(1+Math.min(2,Math.floor(this.random()*3)))/3000+1/maximum,false);
   }else if(name==='snore'){
    if(!(this.actorStatuses(w).sleep?.remaining>0)||this.random()*100>=70)continue;
    const radius=1+Math.min(2,Math.floor(this.random()*3));this.sequenceEffect(146,w);
    if(this.summoned&&this.distance(w,this.pet)<=radius&&this.lineOfSight(w,this.pet)&&!this.safe(this.pet)&&!this.safe(this.player))this.wildDefenseHit(w,this.incomingDamage(4+(w.level||1)*.065,true,'normal',w));
   }else if(!this.statusBlocked(w)&&Math.min(100,1+Math.floor(this.random()*100))<=55*(.3+(w.level||1)/200)){
    // Passive splash.lua: 3x3 water area, not the active move's timeline.
    this.sequenceEffect(173,w);
    if(this.summoned&&this.distance(w,this.pet)<=1&&this.lineOfSight(w,this.pet)&&!this.safe(this.pet)&&!this.safe(this.player))this.wildDefenseHit(w,this.incomingDamage((4+(w.level||1)*.065)*.5,true,'water',w));
   }
  }
 };
 const wildDamage=W.prototype.damage;
 W.prototype.damage=function(target,amount,type){
  if(this.data.content&&this.isNaturalWild(target)&&this._healthCostActor!==target){
   if(this.wildBuffValue(target,'invisible'))return;
   amount*=1-Math.min(.55,this.wildBuffValue(target,'defense'));
   amount*=1-this.wildBuffValue(target,'protect');
  }
  const before=target?.hp,result=wildDamage.call(this,target,amount,type),reflected=this.wildBuffValue(target,'reflect');
  if(reflected&&before>target.hp&&this.summoned&&this.distance(target,this.pet)<=7&&!this.safe(target)&&!this.safe(this.pet)&&!this.safe(this.player)&&this.lineOfSight(target,this.pet)&&(!this.isShiny(target)||target===this.target&&!this.autoAttack)&&this._healthCostActor!==target)wildReceive.call(this,Math.min(8,(before-target.hp)*reflected),target);
  return result;
 };
 const wildReceive=W.prototype.receiveSourceHit;
 const wildApplyStatus=W.prototype.applyStatus;
 W.prototype.applyStatus=function(actor,...args){if(this.wildBuffValue(actor,'invisible'))return false;return wildApplyStatus.call(this,actor,...args);};
 const wildHeal=W.prototype.sourceHeal;
 W.prototype.sourceHeal=function(move,caster=this.pet){
  if(wildNorm(move.move)!=='healarea'||!this.isNaturalWild(caster)||!this.wild.includes(caster))return wildHeal.call(this,move,caster);
  if(!caster.alive||!this.wild.includes(caster)||this.safe(caster))return false;
  const focused=this.wildBuffValue(caster,'focus')>0,amount=(caster.maxHp||100)*.4*(focused?1.5:1);
  if(focused)delete this.wildBuffBank(caster).values.focus;
  for(const actor of this.wildSupportRecipients(caster,true)){this.healSourceActor(actor,amount/(actor.maxHp||100));this.sequenceEffect(23,actor);}return true;
 };
 const wildStep=W.prototype.stepActor;
 W.prototype.stepActor=function(actor,path){const ok=wildStep.call(this,actor,path),speed=this.wildBuffValue(actor,'speed');if(ok&&speed){actor.stepDuration/=1+speed;actor.stepAt=this.clock+actor.stepDuration;}return ok;};
 W.prototype.wildSkillCandidates=function(w,victim,profile){
  const distance=this.distance(w,victim);
  return profile.filter(m=>m.kind==='damage'&&m.lvl<=(w.level||1)&&distance<=(/^(lick|bite|crunch)$/i.test(m.move)?1:m.distance||1)&&this.sourceCastPosition(m,w,victim));
 };
 W.prototype.chooseNaturalWildSkill=function(w,victim,profile){
  // Preserve the previous rotation seed, but skip attacks that cannot land.
  // This is not a new spell pool or a port of the missing TFS scheduler.
  const moves=profile.filter(m=>m.kind==='damage'&&m.lvl<=(w.level||1));
  if(!moves.length)return null;
  const allowed=new Set(this.wildSkillCandidates(w,victim,moves));
  const start=(w.id+Math.floor(this.clock/6000))%moves.length;
  for(let i=0;i<moves.length;i++){const m=moves[(start+i)%moves.length];if(allowed.has(m))return m;}
  return null;
 };
 W.prototype.returnWildHome=function(w){
  if(!this.isNaturalWild(w)||!Number.isFinite(w.homeX)||!Number.isFinite(w.homeY)||Math.max(Math.abs(w.x-w.homeX),Math.abs(w.y-w.homeY))<=3)return false;
  // Use existing pathfinder and strict step guards. No teleport or free heal.
  w.wanderAt=this.clock+700;
  if(this.clock<(w.stepAt||0)||this.statusBlocked(w,'move'))return true;
  const goal=(x,y)=>Math.max(Math.abs(x-w.homeX),Math.abs(y-w.homeY))<=3&&!this.safe({x,y,z:w.z});
  if(!this.takeWildPathBudget()){w.wanderAt=this.clock;return true;}
  const path=this.findPathFrom(w,w.homeX,w.homeY,w.z,500,goal);
  const next=path[0];
  if(next){
   const p={x:next[0],y:next[1],z:w.z},k=root.BBTKCore.key(p.x,p.y,p.z);
   if(!this.safe(p)&&!this.data.world?.pack?.transitions?.[k]&&!this.data.fieldActions?.stairs?.[k]&&this.distance(this.player,p)>0&&(!this.summoned||this.distance(this.pet,p)>0)){
    w.stepDuration=350;this.stepActor(w,path);
   }
  }
  return true;
 };
 const tick=W.prototype.tick;
 W.prototype.tick=function(ms){
  const dt=Math.max(0,Math.min(250,ms)),s=this.storyState();for(const k of ['blinkCooldown','controlCooldown','townTeleportCooldown'])if(s[k]>0)s[k]=Math.max(0,s[k]-dt);
  if(this.controlledWild){this.controlledWild.remaining-=dt;if(this.controlledWild.remaining<=0||!this.summoned||this.distance(this.player,this.pet)>12)this.releaseControl();}
  if(!this._arenaRestored&&s.arena?.active){this._arenaRestored=true;for(const e of s.arena.enemies||[]){const w=this.spawnLocal(e.name,e.level,e,{arena:true});if(w){w.hp=Math.max(1,Math.min(w.maxHp,e.hp));w.attackAt=this.clock+1500;}}}
  if(this.data.content){for(const w of this.wild)if(w.alive){
   const victim=this.summoned?this.pet:this.player,pd=this.distance(this.player,w),natural=this.isNaturalWild(w),scan=natural?LOCAL_TRAINER_LEASH:10;
   const disengage=natural&&w.attackAt&&Number.isFinite(w.attackAt);
   // Check distant/inactive actors before any layered map tile lookup.
   // Finite natural threats still reset on distance/floor change, even
   // outside the active radius. Scripted and infinite clocks stay intact.
   if(pd>scan&&!disengage)continue;
   if(disengage&&(pd>LOCAL_TRAINER_LEASH||this.distance(w,victim)>SOURCE_VIEW)){
    w.attackAt=0;
    if(Number.isFinite(w.wanderAt))w.wanderAt=Math.min(w.wanderAt,this.clock);
    if(pd>scan)continue;
   }
   // Read these per relevant actor, not once per frame: an earlier skill
   // may change the victim, position, protection or map state.
   if(pd>scan&&!w.attackAt)continue;
   const safePlayer=this.safe(this.player),safeVictim=this.safe(victim);
   if(disengage&&w.attackAt&&(safePlayer||safeVictim||this.safe(w))){
    w.attackAt=0;
    if(Number.isFinite(w.wanderAt))w.wanderAt=Math.min(w.wanderAt,this.clock);
   }
   if(safePlayer||safeVictim||pd>scan)continue;
   if(!w.peaceful&&!w.attackAt&&this.distance(w,victim)<=(natural?SOURCE_VIEW:3)&&!this.safe(w)&&this.lineOfSight(w,victim))w.attackAt=this.clock+1500;
   if(natural&&w.attackAt&&!this.safe(w)&&!this.travelState())this.tickWildDefenses(w);
   if(!w.attackAt||!this.summoned||this.safe(w)||this.distance(w,this.pet)>(natural?SOURCE_VIEW:6)||!this.lineOfSight(w,this.pet)||(w.nextSkillAt||0)>this.clock)continue;
   const sourceMoves=natural?this.naturalWildMoves(w):null;
   const available=(sourceMoves||root.BBTKCombat.profile(this.catalog[w.name]).active).filter(m=>m.lvl<=(w.level||1));
   if(this.statusBlocked(w)&&(!natural||!available.some(m=>wildNorm(m.move)==='sleeptalk'&&this.wildMoveCondition(w,m))))continue;
   const healing=sourceMoves?this.chooseWildHealing(w,available):available.find(m=>root.BBTKBalance.sourceSpec(m)?.heal&&w.hp/(w.maxHp||100)<=.4);
   if(healing&&!this.statusBlocked(w)&&(w.nextHealAt||0)<=this.clock&&(!sourceMoves||this.random()*100<healing.sourceChance&&this.wildHelperRoll(w,healing))){w.nextHealAt=this.clock+(this.wildShinyCooldown?.(w,Math.max(15000,healing.cd*1000))??Math.max(15000,healing.cd*1000));w.nextSkillAt=this.clock+(this.wildShinyCooldown?.(w,6000)??6000);this.beginActorAction(w,healing,650);this.sourceHeal(healing,w);continue;}
   const moves=available.filter(m=>natural?this.wildMoveCondition(w,m):m.kind!=='support'),decision=sourceMoves?this.chooseSourceWildSkill(w,this.pet,moves):null;
   const move=decision?decision.move:natural?this.chooseNaturalWildSkill(w,this.pet,moves):moves[(w.id+Math.floor(this.clock/6000))%Math.max(1,moves.length)];
   const legal=move&&(move.kind==='support'||this.distance(w,this.pet)<=this.combatMoveRange(move)&&this.sourceCastPosition(move,w,this.pet));
   if(!legal){w.nextSkillAt=this.clock+(natural&&moves.length&&!decision?.attempted?350:6000+(w.id%3)*500);continue;}
   w.nextSkillAt=this.clock+(this.wildShinyCooldown?.(w,6000+(w.id%3)*500)??(6000+(w.id%3)*500));
   // Retain existing XML/helper attempt cadence. For a rejected timed/special
   // launch, only the short global retry is spent, not the named cooldown.
   if(sourceMoves&&(move.kind==='support'||root.BBTKBalance.sourceSpec(move)?.special==='charm')){this.markWildSkill(w,move);this.castWildSupport(w,move);continue;}
   if(sourceMoves&&wildNorm(move.move)==='sleeptalk'&&this.random()*100>=50){this.markWildSkill(w,move);continue;}
   if(sourceMoves&&move.kind==='control'){this.markWildSkill(w,move);this.beginActorAction(w,move,650,this.pet);this.playMoveEffect(move,this.pet,w);const status=root.BBTKBalance.sourceSpec(move)?.statusOnly||root.BBTKBalance.recipe(move).status;if(status&&root.BBTKBalance.effectiveness(move.type,this.form())!==0)this.applyStatus(this.pet,status,2500);continue;}
   if(root.BBTKBalance.sourceSpec(move)?.timed||root.BBTKBalance.sourceSpec(move)?.sequence){
    this.beginActorAction(w,move,650,this.pet);const started=this.startTimedMove(move,w,this.pet);
    if(natural&&!started)w.nextSkillAt=this.clock+350;else if(sourceMoves)this.markWildSkill(w,move);continue;
   }
   const reviewed=root.BBTKBalance.sourceSpec(move);
   if(reviewed?.special&&this.performSourceSpecial){this.beginActorAction(w,move,650,this.pet);const started=this.performSourceSpecial(move,w,this.pet);if(natural&&!started)w.nextSkillAt=this.clock+350;else if(sourceMoves)this.markWildSkill(w,move);continue;}
   if(sourceMoves)this.markWildSkill(w,move);
   if(reviewed?.statusOnly){this.beginActorAction(w,move,650,this.pet);this.playMoveEffect(move,this.pet,w);if(root.BBTKBalance.effectiveness(move.type,this.form())!==0&&this.random()<.15)this.applyStatus(this.pet,reviewed.statusOnly,2500);continue;}
   if(reviewed?.sleepStrike){this.beginActorAction(w,move,650,this.pet);this.sourceSleepStrike(move,w,this.pet);continue;}
   const enemyStatus=this.actorStatuses(w),weak=['weaken','blind','confusion'].some(k=>enemyStatus[k]?.remaining>0)?.75:1,wake=reviewed?.wakeSleep&&this.actorStatuses(this.pet).sleep?.remaining>0;const hit=this.incomingDamage((4+(w.level||1)*.065)*weak*(wake?2:1),root.BBTKBalance.specialDamage(move,(move.distance||1)>1),reviewed?.sourceElement||move.type,w);const landed=this.receiveSourceHit(hit,w,move);if(landed>0&&reviewed?.sourceDrain)this.healSourceActor(w,.1*(this.random()<.5?1:2)*Math.min(2,root.BBTKBalance.effectiveness('grass',this.form())));if(wake&&landed>0)delete this.actorStatuses(this.pet).sleep;this.beginActorAction(w,move,650,this.pet);this.playMoveEffect(move,this.pet,w);const area=root.BBTKBalance.sourceSpec(move)?.area;if(area?.impact!==null&&area?.impact!==undefined&&area.impact!==area.effect){const meta=this.data.content.effects[area.impact];if(meta)this.nativeEffect(area.impact,this.pet,Math.max(150,Math.min(4000,meta.frames*75)));}const recipe=root.BBTKBalance.recipe(move);if(reviewed?.hitStatus||reviewed?.hitStatuses){if(this.sourceStatuses)this.sourceStatuses(move,this.pet,w);else if(landed>0)this.applyReviewedHitStatus(move,this.pet);}else if(recipe.status&&this.random()<.15)this.applyStatus(this.pet,recipe.status,2500);
  }}
  tick.call(this,ms);if(this.safariExitAt&&this.clock>=this.safariExitAt)this.leaveSafari();if(s.arena?.active&&(this.arenaCheckAt||0)<this.clock){this.arenaCheckAt=this.clock+1000;this.arenaWave();}
 };
})(typeof globalThis!=='undefined'?globalThis:this);
