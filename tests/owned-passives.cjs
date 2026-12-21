/* Real source-driven owned Sleep Talk, not an invented bonus or fixture spell. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),z=require('node:zlib'),assert=require('node:assert/strict');
const {World,key}=require('../src/core.js');
for(const f of ['combat','world','story','items','collection','automation','services','field','content','progression','expedition','map-actions','npc-api','balance','campaign','encounters','housing','playability','source-parity','owned-passives'])require('../src/'+f+'.js');
const root=path.resolve(__dirname,'..'),content=JSON.parse(z.gunzipSync(Buffer.from(fs.readFileSync(path.join(root,'assets/content.json.gz.b64'),'utf8'),'base64'))),scope={};vm.createContext(scope);vm.runInContext(fs.readFileSync(path.join(root,'assets/data.js'),'utf8')+';this.D=GAME_DATA;',scope);
const packed=require('../tools/pack-owned-passives.cjs').pack(root,content,scope.D.species),rule=packed.rules.snorlax.sleeptalk;
const tiles={};for(let x=0;x<24;x++)for(let y=0;y<24;y++)tiles[key(x,y,7)]={walk:true,art:['0:106:0:0']};
const D={tiles,species:JSON.parse(JSON.stringify(scope.D.species)),start:[10,10,7],spawns:[],npcs:[],images:{},itemCatalog:require('../assets/items.json'),services:JSON.parse(JSON.stringify(require('../assets/services.json'))),world:{pack:{loot:{},transitions:{},gymTeams:{}},around:async()=>{}},sourceOwnedPassives:{schema:1,rules:packed.rules}};
const poseRows=require('../tools/pack-shiny-outfits.cjs').installSourcePoses(root,content);
assert.equal(poseRows.length,1);assert.equal(poseRows[0].look,1019);assert(/^[a-f0-9]{64}$/.test(poseRows[0].pixelSha256));assert(content.outfits[1019]?.src.startsWith('data:image/png;base64,'));
console.log('OWNED_PASSIVE_SOURCE_POSES '+JSON.stringify(poseRows));
BBTKContent.install(D,content);
const w=new World(D,{team:[{key:'snorlax',level:100,hp:100}],player:{x:10,y:10,z:7}});
const a=w.spawnLocal('rattata',100,{x:12,y:10,z:7});a.hp=a.maxHp=1000;Object.assign(w.pet,{x:11,y:10,z:7});w.target=a;
const move=w.combatProfile().passive.find(m=>BBTKCombat.norm(m.move)==='sleeptalk');assert(move&&w.ownedSourcePassiveRule(w.form(),move));assert(!w.activeMoves().some(m=>m.index===move.index));assert(!w.passiveStats().unlocked.some(m=>m.index===move.index));
w.clock=1000;w.random=()=>0;assert(!w.tickOwnedSourcePassives(),'no proc while awake');w.actorStatuses(w.pet).sleep={remaining:10000};w.actorStatuses(w.pet).freeze={remaining:1000};assert(!w.tickOwnedSourcePassives(),'freeze blocks');delete w.actorStatuses(w.pet).freeze;
let draws=[0,.99];w.random=()=>draws.shift()??0;assert(!w.tickOwnedSourcePassives(),'Lua 50% failure');assert(!w.tickOwnedSourcePassives(),'no per-frame reroll');w.clock+=rule.interval;w.random=()=>0;
w.cancelTarget();assert(!w.tickOwnedSourcePassives(),'no idle attack without damage');
assert(w.receiveSourceHit(3,a)>0);w.actorStatuses(w.pet).sleep={remaining:10000};
const hp=a.hp;assert(w.tickOwnedSourcePassives(),'actual Sleep Talk proc');assert(a.hp<hp,'actual reviewed attack damage');assert(!w.target&&!w.autoAttack,'defense does not enable farming');assert(w.actorStatuses(w.pet).sleep.remaining>0);assert(w.combatBank()[move.index]>w.clock);assert(w.nativeEffects.some(e=>e.id===132),'original Dark branch effect');
assert(!w.tickOwnedSourcePassives(),'cooldown blocks repeat');assert.equal(w.save().version,1);assert(w.save().team[0].recharge.snorlax[move.index]>0);
w.clock=w.combatBank()[move.index]+rule.interval;w.autoAttack=true;a.shiny=true;const before=a.hp;assert(!w.tickOwnedSourcePassives());assert.equal(a.hp,before,'no auto attack on Shiny');
console.log('PASS owned Sleep Talk real XML '+rule.chance+'% / '+rule.interval+'ms and Lua50%, sleep/freeze, cooldown/save1, native damage/FX, Shiny guard');

// Dragonite Sky Storm remains passive and uses the real composite timeline.
const skyWorld=new World(D,{team:[{key:'dragonite',level:100,hp:100}],player:{x:10,y:10,z:7}}),skyTarget=skyWorld.spawnLocal('rattata',100,{x:12,y:10,z:7});
skyTarget.hp=skyTarget.maxHp=1000;Object.assign(skyWorld.pet,{x:11,y:10,z:7});skyWorld.target=skyTarget;
const sky=skyWorld.combatProfile().passive.find(m=>BBTKCombat.norm(m.move)==='skystorm'),skyRule=skyWorld.ownedSourcePassiveRule(skyWorld.form(),sky);
assert(skyRule&&skyRule.innerChance===35&&skyRule.dispatch==='timed');assert(skyWorld.activeMoves().some(m=>m.move==='Hyper Beam'));
for(const other of skyWorld.combatProfile().passive)if(other.index!==sky.index)skyWorld.combatBank()[other.index]=1000000;
assert(!skyWorld.passiveStats().unlocked.some(m=>m.index===sky.index));
skyWorld.random=()=>0;skyWorld.clock=1000;assert(!skyWorld.tickOwnedSourcePassives(),'initial XML interval');
skyWorld.clock+=skyRule.interval;skyWorld.random=()=>0;assert(skyWorld.tickOwnedSourcePassives(),'Sky Storm reuses real timed cast');assert.equal(skyWorld._lastOwnedPassive.move,'Sky Storm');assert(skyWorld._timedMoves?.some(e=>BBTKCombat.norm(e.move.move)==='skystorm'));assert(skyWorld.combatBank()[sky.index]>skyWorld.clock);
// Even if another passive becomes ready, it cannot replace an in-flight sequence.
const running=skyWorld._timedMoves.find(e=>e.caster===skyWorld.pet);assert(running);
skyWorld.clock+=Math.max(450,skyRule.interval);skyWorld.combatBank()[sky.index]=0;
assert(!skyWorld.tickOwnedSourcePassives(),'passive does not interrupt a live timeline');assert(skyWorld._timedMoves.includes(running));
const coverage=[],baselineAudit=[],migratedRows=[];
for(const s of Object.values(skyWorld.catalog)){
 if(s.dexBase!==s.key)continue;
 const before=BBTKCombat.baselineProfile(s),after=BBTKCombat.profileBeforeManualActive(s),oldActive=new Set(before.active.map(m=>m.index)),newActive=new Set(after.active.map(m=>m.index));
 assert.equal(after.active.length+after.passive.length,before.active.length+before.passive.length,s.key+' learnset retained');
 for(const m of before.passive)baselineAudit.push({species:s.key,move:m.move,index:m.index,formerReserve:!!m.formerReserve,enabled:!!skyWorld.ownedSourcePassiveRule(s,m)});
 for(const m of before.active.filter(m=>!newActive.has(m.index))){
  const rule=skyWorld.ownedSourcePassiveRule(s,m),spec=BBTKBalance.sourceSpec(m),passive=after.passive.find(p=>p.index===m.index);
  assert(rule?.dispatch==='buff'&&spec?.supportBuffs&&spec.supportAreaEffect===undefined&&passive?.migratedSelfBuff&&!passive.effect,'only reviewed self-buff moves may move '+s.key+'/'+m.move);
  migratedRows.push({species:s.key,move:m.move,index:m.index,chance:rule.chance,interval:rule.interval,innerChance:rule.innerChance});
 }
 for(const m of after.active.filter(m=>!oldActive.has(m.index))){const spec=BBTKBalance.sourceSpec(m);assert(spec&&!spec.supportBuffs&&!spec.heal&&m.kind!=='support','replacement must be real reviewed offensive skill');assert(before.passive.some(p=>p.index===m.index));}
 for(const m of after.passive.filter(m=>m.migratedSelfBuff))assert(!oldActive.has(m.index)||!newActive.has(m.index));
 if(before.active.some(m=>m.move==='Rest'))assert.equal(after.active.at(-1)?.move,'Rest',s.key);
}
const wave2Names=new Set(['Agility','War Dog','Iron Defenses','Magic Coat']),wave2=migratedRows.filter(r=>wave2Names.has(r.move));
const wave3=migratedRows.filter(r=>r.move==='Invisible');assert.equal(packed.audit.aliases.hide,'invisible');
assert.deepEqual(wave3.map(r=>r.species).sort(),['gastly','gengar','haunter'],'all three source-registered Ghost self-buffs');
for(const row of wave3){const xml=packed.audit.registered.find(r=>r.species===row.species&&r.canonicalMove==='invisible'&&BBTKCombat.norm(r.move)==='hide');assert(xml&&xml.chance>0,'real Hide XML row '+row.species);assert.equal(row.chance,xml.chance);assert.equal(row.interval,xml.interval);assert.equal(row.innerChance,35);}
const wave4Names=new Set(['Furious Legs','Ultimate Champion']),wave4=migratedRows.filter(r=>wave4Names.has(r.move));
assert.deepEqual(wave4.map(r=>r.species+'/'+r.move).sort(),['hitmonchan/Ultimate Champion','hitmonlee/Furious Legs']);
for(const row of wave4){assert.equal(row.chance,50);assert.equal(row.interval,2000);assert.equal(row.innerChance,25);}
assert(!packed.rules.tyrogue?.furiouslegs,'do not borrow XML for synthetic Tyrogue');
const learnedWaveNames=new Set(['acidarmor','triflames','leafblade']);
const stormDrainNames=new Set(['absorb','electricstorm','megahorn','mortalgas']);
const nativeVariantNames=new Set(['hyperbeam','frostbreath','rocknroll','charm']);
const specialWaveNames=new Set(['mimicwall','shredderteam','substitute']);
assert.equal(baselineAudit.length,365);assert.equal(baselineAudit.filter(r=>r.enabled&&!wave2Names.has(r.move)&&r.move!=='Invisible'&&!wave4Names.has(r.move)&&r.move!=='Ice Punch'&&!learnedWaveNames.has(BBTKCombat.norm(r.move))&&!stormDrainNames.has(BBTKCombat.norm(r.move))&&!nativeVariantNames.has(BBTKCombat.norm(r.move))&&!specialWaveNames.has(BBTKCombat.norm(r.move))).length,326,'prior verified baseline');
assert.equal(migratedRows.filter(r=>!wave2Names.has(r.move)&&r.move!=='Invisible'&&!wave4Names.has(r.move)).length,48,'retain first wave');
assert.equal(wave2.length,8,'4 Agility + 1 War Dog + 2 Iron Defenses + 1 Magic Coat');
assert.equal(baselineAudit.filter(r=>r.enabled&&wave2Names.has(r.move)).length,3,'three additional Agility passive slots');
const buffNames=new Set(migratedRows.map(r=>r.move));assert.equal(buffNames.size,16);assert.equal(migratedRows.length,61);
const wave2Expect={Agility:{chance:50,innerChance:40,seconds:10,values:{defense:.20},fx:25},'War Dog':{chance:50,innerChance:25,seconds:7,values:{attack:.20,defense:.10},fx:30},'Iron Defenses':{chance:50,innerChance:45,seconds:5,values:{defense:.35},fx:180},'Magic Coat':{chance:40,innerChance:40,seconds:6,values:{reflect:.20},fx:126}};
for(const row of wave2){const e=wave2Expect[row.move];assert.equal(row.chance,e.chance);assert.equal(row.interval,2000);assert.equal(row.innerChance,e.innerChance);}
for(const row of migratedRows.filter((r,i,a)=>a.findIndex(x=>x.move===r.move)===i)){
 const q=new World(D,{team:[{key:row.species,level:100,hp:100}],player:{x:10,y:10,z:7}}),foe=q.spawnLocal('rattata',100,{x:12,y:10,z:7});
 Object.assign(q.pet,{x:11,y:10,z:7});q.target=foe;foe.hp=foe.maxHp=10000;q.clock=1000;q.random=()=>0;
 const m=q.combatProfile().passive.find(m=>m.index===row.index),rule=q.ownedSourcePassiveRule(q.form(),m);assert(m?.migratedSelfBuff&&rule.dispatch==='buff');
 for(const other of q.combatProfile().passive)if(other.index!==m.index)q.combatBank()[other.index]=1000000;
 q.holdManualCombat();assert(!q.tickOwnedSourcePassives(),'selection alone may not activate buff '+row.move);assert(q.startManualAttack());
 assert(!q.tickOwnedSourcePassives(),'initial source poll '+row.move);q.clock+=rule.interval;
 let rolls=[0,.999];q.random=()=>rolls.shift()??0;assert(!q.tickOwnedSourcePassives(),'Lua gate must fail '+row.move);assert(!q.tickOwnedSourcePassives(),'no immediate retry '+row.move);
 q.clock+=rule.interval;q.random=()=>0;
 const statsBefore=wave4Names.has(row.move)?q.passiveStats():null;
 if(row.move==='Agility'){
  assert(rule.requiresUnprotected);q.setSourceBuffs(BBTKBalance.reviewedFX.protect);const cd=q.combatBank()[m.index]||0;
  assert(!q.tickOwnedSourcePassives(),'original storage10010 protect guard');assert.equal(q.combatBank()[m.index]||0,cd);assert.equal(q.sourceBuffValue('defense'),0);assert.equal(q.sourceBuffValue('speed'),0);
  q.clock+=rule.interval;delete q.sourceBuffBank().values.protect;
 }
 assert(q.tickOwnedSourcePassives(),'real migrated buff '+row.move);
 assert.equal(q._lastOwnedPassive.index,row.index);assert.equal(foe.hp,10000);assert(Object.keys(q.sourceBuffBank()?.values||{}).length||q._sourceMirrors?.has(q.pet),'actual buff state '+row.move);assert(q.combatBank()[row.index]>q.clock);
 const expected=wave2Expect[row.move]||(row.move==='Invisible'?{seconds:2.9,values:{invisible:1},fx:128}:row.move==='Furious Legs'?{seconds:7,values:{attack:.30,passiveChance:.5},fx:24}:row.move==='Ultimate Champion'?{seconds:7,values:{defense:.30,passiveChance:.5},fx:23}:null);if(expected){for(const [kind,value]of Object.entries(expected.values)){assert.equal(q.sourceBuffValue(kind),value,row.move+' shared buff value');assert.equal(q.sourceBuffBank().values[kind].until-q.clock,expected.seconds*1000);}assert(q.nativeEffects.some(e=>e.id===expected.fx),'source FX '+row.move);if(row.move==='Agility')assert.equal(q.sourceBuffValue('speed'),0);}
 assert(q.save().team[0].recharge[row.species][row.index]>0);assert(!q.tickOwnedSourcePassives(),'cooldown '+row.move);
 if(wave4Names.has(row.move)){
  assert.deepEqual(q.passiveStats(),statsBefore,'no multiplier on legacy passive stats');assert.equal(q.ownedSourcePassiveInnerChance(rule),25,'typed gate unchanged');
  assert.equal(q.ownedSourcePassiveInnerChance({helper:'none',innerChance:40}),60);assert.equal(q.ownedSourcePassiveInnerChance({helper:'none',innerChance:80}),100);
  assert.equal(q.ownedSourcePassiveInnerChance({innerChance:40}),40,'no bonus on literal chance');q.clock+=6999;assert.equal(q.ownedSourcePassiveInnerChance({helper:'none',innerChance:40}),60);q.clock++;assert.equal(q.ownedSourcePassiveInnerChance({helper:'none',innerChance:40}),40,'exact 7s expiry');assert(!JSON.stringify(q.save()).includes('passiveChance'));
 }
 if(row.move==='Invisible'){assert(q.sourceActorInvisible(q.pet));const hp=q.team[0].hp;assert.equal(q.receiveSourceHit(20,foe),0);assert.equal(q.team[0].hp,hp);assert(!q.applyStatus(q.pet,'sleep',1000));q.clock+=2899;assert(q.sourceActorInvisible(q.pet));q.clock++;assert(!q.sourceActorInvisible(q.pet),'exact 2900ms expiry');assert(q.applyStatus(q.pet,'sleep',1000));assert(!JSON.stringify(q.save()).includes('_sourceBuffs'));}
}
fs.writeFileSync(path.join(root,'test-results/owned-self-buff-migration.json'),JSON.stringify(migratedRows,null,2));
console.log('OWNED_SELF_BUFF_MIGRATION '+JSON.stringify({migrated:migratedRows.length,names:[...buffNames],exercised:buffNames.size,originalIndicesPreserved:true,baselineEnabled:326,baselineSlots:365,wave2:wave2.length,wave3:wave3.length,wave4:wave4.length,additionalExistingPassives:3}));
for(const s of Object.values(skyWorld.catalog)){
 if(s.dexBase!==s.key)continue;
 for(const m of BBTKCombat.profile(s).passive){const rule=skyWorld.ownedSourcePassiveRule(s,m);if(rule)coverage.push({species:s.key,move:m.move,dispatch:rule.dispatch,chance:rule.chance,interval:rule.interval,innerChance:rule.innerChance,formerReserve:!!m.formerReserve});}
}
const helper=coverage.find(c=>c.dispatch==='buff'||c.dispatch==='heal');
if(helper){
 const p=new World(D,{team:[{key:helper.species,level:100,hp:30}],player:{x:10,y:10,z:7}}),enemy=p.spawnLocal('rattata',100,{x:12,y:10,z:7});
 Object.assign(p.pet,{x:11,y:10,z:7});p.target=enemy;enemy.hp=enemy.maxHp=1000;p.random=()=>0;
 const m=p.combatProfile().passive.find(m=>m.move===helper.move);
 for(const other of p.combatProfile().passive)if(other.index!==m.index)p.combatBank()[other.index]=1000000;
 p.clock=1000;assert(!p.tickOwnedSourcePassives());p.clock+=helper.interval;assert(p.tickOwnedSourcePassives());assert.equal(p._lastOwnedPassive.move,helper.move);
 if(helper.dispatch==='buff')assert(p.sourceBuffBank()&&Object.keys(p.sourceBuffBank().values).length>0);else assert(p.team[0].hp>30);
}
assert(coverage.some(c=>c.move==='Sky Storm'));assert(coverage.some(c=>c.move==='Sleep Talk'));
fs.writeFileSync(path.join(root,'test-results/owned-passive-slot-coverage.json'),JSON.stringify(coverage,null,2));
console.log('OWNED_PASSIVE_SLOTS '+JSON.stringify({slots:coverage.length,species:new Set(coverage.map(c=>c.species)).size,names:[...new Set(coverage.map(c=>c.move))],testedHelper:helper||null}));

// Audit the complete six-active/unlimited-passive profile and a separate
// evidence-only queue for moving current self-buffs out of active slots.
const auditSlots=[],selfBuffReview=[];let activeSlots=0,learnsetSlots=0;
for(const s of Object.values(skyWorld.catalog)){
 if(s.dexBase!==s.key)continue;
 const profile=BBTKCombat.profile(s),activeIndexes=new Set(profile.active.map(m=>m.index));
 assert.equal(profile.reserve.length,0);if((s.dexBase||s.key)!=='ditto')assert.equal(profile.active.length+profile.passive.length,s.moves.length);
 activeSlots+=profile.active.length;learnsetSlots+=profile.active.length+profile.passive.length;
 for(const m of [...profile.active,...profile.passive]){const spec=BBTKBalance.sourceSpec(m);if(!spec?.supportBuffs)continue;const rule=skyWorld.ownedSourcePassiveRule(s,m);selfBuffReview.push({species:s.key,move:m.move,index:m.index,placement:activeIndexes.has(m.index)?'active':'passive',scope:spec.supportAreaEffect!==undefined?'area-support':'self-buff',effects:Object.keys(spec.supportBuffs),sourceTriggerReady:rule?.dispatch==='buff',sourceRegistered:packed.audit.registered.some(r=>r.species===s.key&&(r.canonicalMove||BBTKCombat.norm(r.move))===BBTKCombat.norm(m.move))});}
 for(const m of profile.passive){
  assert(!activeIndexes.has(m.index),'active/passive disjoint');
  const name=BBTKCombat.norm(m.move),rule=skyWorld.ownedSourcePassiveRule(s,m),registered=packed.audit.registered.filter(x=>x.species===s.key&&(x.canonicalMove||BBTKCombat.norm(x.move))===name);
  auditSlots.push({species:s.key,move:m.move,index:m.index,formerReserve:!!m.formerReserve,state:rule?'enabled':registered.length?'registered-trigger-pending':packed.audit.scriptCandidates[name]?.length?'no-matching-registered-trigger':'no-reviewed-trigger',registered:registered.map(x=>({chance:x.chance,interval:x.interval,source:x.source}))});
 }
}
fs.writeFileSync(path.join(root,'test-results/owned-passive-all-slots.json'),JSON.stringify(auditSlots,null,2));
const batchNames=new Set(["furycutter","pinmissile","twister","fireblast","whirlwind","petaldance","solarbeam","earthquake","blizzard","poisongas","rockslide","roar","poisonpowder"]);
const fourthBatchNames=new Set(["darkpulse","thunderbolt","flameburst","overheat","aeroblast","gust","bulletseed","bulldoze","swift","ancientpower","rockblast","rocktomb","brine","bubblebeam","hydrocannon","waterpulse"]);
for(const name of fourthBatchNames)batchNames.add(name);
const fifthBatchNames=new Set(["discharge","focusblast","multipunch","triplekick","triplepunch","vitalthrow","drillrun","sandattack","smokescreen","doubleslap","furyswipes","venoshock","sing","hypnosis","supersonic","lovelykiss"]);
for(const name of fifthBatchNames)batchNames.add(name);
const sixthBatchNames=new Set(["thundershock","quickattack","tackle","irontail","metalclaw","crabhammer","watergun","vinewhip","supervines","eggbomb","waterball","magnetbomb","bulletpunch","earthpower","electroball","fireball","flamethrower","icebeam","psybeam","chargebeam","zapcannon","aurorabeam","round","dizzypunch","mudbomb"]);
for(const name of sixthBatchNames)batchNames.add(name);
const seventhBatchNames=new Set(["wingattack","firefang","thunderpunch","thunderfang","volttackle","focuspunch","firepunch","crunch","superfang","aircutter","stickmerang","shadowpunch","bodyslam","furyattack","greatlove","spikecannon","takedown","triattack","sludgewave","toxic","psyshock","xscissor","strafe","darkaccurate","miracleeye","healarea","meanlook","gigadrain","sludgebomb","stomp","hypervoice"]);
for(const name of seventhBatchNames)batchNames.add(name);
const eighthBatchNames=new Set(["stunspore","aquatail","stoneedge","psychic","drillpeck","flamewheel","poisonfang","horndrill","megakick","megapunch","slash","muddywater","bugbite","dragonbreath","dynamicpunch","guillotine","gunkshot","nightshade","slam","thunder","bubbles","crosschop","dragonclaw","headbutt","hornattack","hydropump","icywind","powergem","psywave","superpower","toxicspikes","bite"]);
for(const name of eighthBatchNames)batchNames.add(name);
const ninthBatchNames=new Set(['softboiled','confusion','wakeupslap']);
for(const name of ninthBatchNames)batchNames.add(name);
batchNames.add('icepunch');for(const name of [...learnedWaveNames,...stormDrainNames,...nativeVariantNames,...specialWaveNames])batchNames.add(name);
const nativeSpecial=packed.audit.nativeSpecial;assert.equal(nativeSpecial.length,6);
for(const n of nativeSpecial){assert.equal(n.helper,'none');for(const row of n.rows){assert(row.chance>0&&row.chance<=100&&row.interval>0);assert(!packed.rules[row.species]?.[n.name],'native-only evidence must not automatically grant owned skills '+n.name);}}
fs.writeFileSync(path.join(root,'test-results/native-special-passive-audit.json'),JSON.stringify(nativeSpecial,null,2));
console.log('NATIVE_SPECIAL_PASSIVE_AUDIT '+JSON.stringify(nativeSpecial));
const exercised=[];
// Use the actual native packs for wall collision and the substitute outfit.
require('../src/native-world.js');
const specialD={...D},nativeManifest=require('../assets/native-v1/manifest.json'),nativePacks={};
for(const kind of ['items','outfits','projectiles'])nativePacks[kind]=JSON.parse(z.gunzipSync(Buffer.from(fs.readFileSync(path.join(root,'assets/native-v1',nativeManifest.packs[kind].file),'utf8'),'base64')));
BBTKNativeWorld.install(specialD,nativePacks,require('../assets/native-v1/animation-policy.json'));
for(const c of coverage.filter(c=>batchNames.has(BBTKCombat.norm(c.move))&&!(c.species==='jynx'&&BBTKCombat.norm(c.move)==='frostbreath'))){
 if(exercised.some(x=>x.move===c.move))continue;
 const q=new World(specialWaveNames.has(BBTKCombat.norm(c.move))?specialD:D,{team:[{key:c.species,level:100,hp:100}],player:{x:10,y:10,z:7}}),foe=q.spawnLocal(BBTKCombat.norm(c.move)==='nightshade'?'machop':'rattata',100,{x:12,y:10,z:7});
 Object.assign(q.pet,{x:11,y:10,z:7});foe.hp=foe.maxHp=10000;q.target=foe;
 const m=q.combatProfile().passive.find(m=>m.move===c.move),r=q.ownedSourcePassiveRule(q.form(),m),reviewed=q.reviewedOwnedPassiveMove(m,r);
 assert(r&&r.innerChance===c.innerChance&&!q.activeMoves().some(a=>a.index===m.index));
 const spot=[];for(let dx=-4;dx<=4;dx++)for(let dy=-4;dy<=4;dy++)if(dx||dy)spot.push({x:11+dx,y:10+dy,z:7});
 const support=['buff','heal'].includes(r.dispatch)||['charm','wall','clones'].includes(r.special);
 const valid=spot.find(t=>!(t.x===q.player.x&&t.y===q.player.y)&&q.lineOfSight(q.pet,t)&&(support?q.distance(q.pet,t)<=1:q.distance(q.pet,t)<=q.combatMoveRange(reviewed)&&q.sourceCastPosition(reviewed,q.pet,t)));
 assert(valid,'no legal target for '+c.move);Object.assign(foe,valid);
 for(const other of q.combatProfile().passive)if(other.index!==m.index)q.combatBank()[other.index]=1000000;
 q.clock=1000;q.random=()=>0;
 if(r.dispatch==='heal'){
  assert(!q.tickOwnedSourcePassives(),'full HP no heal '+c.move);q.clock+=r.interval;
  assert(!q.tickOwnedSourcePassives(),'full HP after interval '+c.move);assert(!(q.combatBank()[m.index]>q.clock));q.team[0].hp=30;
 }
 assert(!q.tickOwnedSourcePassives(),'initial poll '+c.move);
 q.clock+=r.interval;
 if(r.chance<100){let xmlRolls=[.999,0];q.random=()=>xmlRolls.shift()??0;assert(!q.tickOwnedSourcePassives(),'XML failure '+c.move);assert(!q.tickOwnedSourcePassives(),'XML same-poll reroll '+c.move);q.clock+=r.interval;}
 let rolls=[0,.999];q.random=()=>rolls.shift()??0;assert(!q.tickOwnedSourcePassives(),'Lua failure '+c.move);
 assert(!q.tickOwnedSourcePassives(),'same-poll reroll '+c.move);
 q.clock+=r.interval;q.random=()=>0;
 if(BBTKCombat.norm(c.move)==='wakeupslap'){
  const awake=q.prepareOwnedWakeHit(reviewed,foe);assert.equal(awake.wake,false);assert.equal(awake.move.balance.power,8);assert.equal(awake.move.balance.status,null);
  q.actorStatuses(foe).sleep={remaining:10000};const asleep=q.prepareOwnedWakeHit(reviewed,foe);assert.equal(asleep.wake,true);assert.equal(asleep.move.balance.power,16);
 }
 if(BBTKCombat.norm(c.move)==='absorb')q.team[0].hp=30;
 const hpBefore=foe.hp;let collateral=null,collateralHp=0;
 if(r.dispatch==='direct'){
  const cell=BBTKBalance.sourceAreaCells(reviewed,q.pet,foe)?.find(t=>!(t.x===foe.x&&t.y===foe.y)&&!(t.x===q.pet.x&&t.y===q.pet.y)&&!(t.x===q.player.x&&t.y===q.player.y)&&q.lineOfSight(q.pet,t)&&!q.safe(t));
  if(cell){collateral=q.spawnLocal('rattata',100,cell);Object.assign(collateral,cell,{shiny:true,hp:10000,maxHp:10000});collateralHp=collateral.hp;}
 }
 assert(q.tickOwnedSourcePassives(),'dispatch '+c.move);
 if(r.dispatch==='direct'){assert(foe.hp<hpBefore,'direct passive must deal real damage '+c.move);if(collateral)assert.equal(collateral.hp,collateralHp,'direct passive Shiny collateral '+c.move);}
 if(BBTKCombat.norm(c.move)==='icepunch'){
  assert.equal(r.innerChance,40);assert.equal(r.helper,'ice');assert.equal(r.dispatch,'timed');assert(foe.hp<hpBefore,'Ice Punch actual hit');assert.equal(q.actorStatuses(foe).freeze?.remaining,5000,'source pause adapter');
  assert(q.nativeEffects.some(e=>e.id===169),'source impact');assert(!q.nativeEffects.some(e=>e.id===152),'delayed art must not fire early');
  q.clock+=199;q.advanceTimedMoves();assert(!q.nativeEffects.some(e=>e.id===152));q.clock++;q.advanceTimedMoves();assert(q.nativeEffects.some(e=>e.id===152),'source200ms flash');
 }
 if(BBTKCombat.norm(c.move)==='acidarmor'){
  assert.equal(r.innerChance,40);assert.equal(r.helper,'poison');assert.equal(q.sourceBuffValue('protect'),.5,'existing owned protection budget');
  assert.equal(q.sourceBuffBank().values.protect.until-q.clock,5000,'source five-second protection');
  assert.equal(BBTKBalance.sourceSpec(reviewed).outfit,997);assert.equal(BBTKBalance.sourceSpec(reviewed).outfitSeconds,4.9);
  const before=q.team[0].hp;assert.equal(q.receiveSourceHit(20,foe),10);assert.equal(q.team[0].hp,before-10);
  q.clock+=4999;assert.equal(q.sourceBuffValue('protect'),.5);q.clock++;assert.equal(q.sourceBuffValue('protect'),0);assert(!JSON.stringify(q.save()).includes('_sourceBuffs'));
 }
 if(BBTKCombat.norm(c.move)==='triflames'){
  assert.equal(r.innerChance,35);assert.equal(r.helper,'fire');assert.equal(q.actorStatuses(foe).burn?.remaining,20000,'original burn duration');
  assert(q.nativeEffects.some(e=>e.id===164),'source Tri Flames art');
 }
 if(BBTKCombat.norm(c.move)==='leafblade'){
  assert.equal(r.innerChance,40);assert.equal(r.helper,'grass');assert.equal(r.dispatch,'direct');
  const plan=BBTKBalance.sourceSpec(reviewed);
  assert(plan.single,'existing learned single-target plan');assert(plan.projectile===11||plan.projectiles?.some(p=>p.id===11),'source Leaf Blade projectile');
 }
 if(BBTKCombat.norm(c.move)==='absorb'){
  assert.equal(r.innerChance,40);assert.equal(r.helper,'grass');assert.equal(r.dispatch,'direct');assert(foe.hp<hpBefore);
  assert.equal(q.team[0].hp,Math.min(100,30+Math.max(1,(hpBefore-foe.hp)*.35)),'same bounded drain as existing learned active');
  assert(q.nativeEffects.some(e=>e.id===139),'source Absorb caster art');
 }
 if(['electricstorm','megahorn'].includes(BBTKCombat.norm(c.move))){
  const electric=BBTKCombat.norm(c.move)==='electricstorm',plan=BBTKBalance.sourceSpec(reviewed),start=q.clock;
  assert.equal(r.innerChance,electric?25:40);assert.equal(r.helper,electric?'electric':'bug');assert.equal(r.dispatch,'timed');
  assert.equal(plan.timed.pattern,electric?'storm':'shoot');assert.equal(plan.projectile,electric?33:26);
  if(!electric)assert(plan.timed.directional,'source directional Mega Horn mask');
  assert(q._timedMoves.some(e=>e.caster===q.pet&&BBTKCombat.norm(e.move.move)===BBTKCombat.norm(c.move)));
  assert.equal(foe.hp,hpBefore,'no damage at cast before the source acquisition/hit');
  if(electric){q.clock=start+399;q.advanceTimedMoves();assert.equal(foe.hp,hpBefore,'Electric Storm damage must not precede 400ms acquisition');}
  q.clock=start+2000;q.advanceTimedMoves();assert(foe.hp<hpBefore,'actual timed damage '+c.move);assert(hpBefore-foe.hp<=150,'bounded per-cast damage');
  assert(!q._timedMoves.some(e=>e.caster===q.pet&&BBTKCombat.norm(e.move.move)===BBTKCombat.norm(c.move)),'timeline drained');
  if(electric){assert.equal(q.actorStatuses(foe).slow?.remaining,10000,'source electric slow');assert.equal(q.actorStatuses(foe).slow?.speedFactor,.5);assert(q.nativeEffects.some(e=>e.id===125),'native electric impact');}
 }
 if(BBTKCombat.norm(c.move)==='mortalgas'){
  const plan=BBTKBalance.sourceSpec(reviewed),start=q.clock;
  assert.equal(c.species,'weezing','registered real Weezing slot');
  assert.equal(r.sha256,'cb62c731b943b918ded6cc4d28e29c3cd8096a9b021d649f25c367bc5d482575');
  assert.equal(r.innerChance,35);assert.equal(r.helper,'poison');assert.equal(r.dispatch,'timed');
  assert.equal(plan.timed.pattern,'shoot');assert.equal(plan.timed.directional,false);assert.equal(plan.timed.speed,7);assert.equal(plan.timed.art,161);assert.equal(plan.timed.impact,143);assert.equal(plan.projectile,11);
  assert.equal(BBTKBalance.sourceTimedPlan(reviewed,q.pet,foe).filter(p=>p.kind!=='flash').length,68);
  assert.equal(foe.hp,hpBefore,'no early hit');
  // The live renderer intentionally keeps at most 40 native effects.
  // This radial cast can emit many more. Record only genuinely accepted
  // nativeEffect calls at their actual position/time as the cast progresses.
  // A final buffer scan would discard the early impact after later flashes.
  const native=q.nativeEffect,emitted=[];
  q.nativeEffect=function(id,pos,...args){const ok=native.call(this,id,pos,...args);if(ok)emitted.push({id:Number(id),x:pos.x,y:pos.y,z:pos.z,at:this.clock});return ok;};
  try{for(let ms=50;ms<=2000;ms+=50){q.clock=start+ms;q.advanceTimedMoves();assert(q.nativeEffects.length<=40,'preserve bounded live art queue');}}finally{q.nativeEffect=native;}
  assert(foe.hp<hpBefore&&hpBefore-foe.hp<=150,'actual bounded timed damage');
  assert.equal(q.actorStatuses(foe).slow?.remaining,10000);assert.equal(q.actorStatuses(foe).slow?.speedFactor,.5);assert.equal(q.actorStatuses(foe).poison?.remaining,15000);
  assert(emitted.some(e=>e.id===143&&e.x===foe.x&&e.y===foe.y&&e.z===foe.z&&e.at>start),'actual accepted source poison impact');
  assert(emitted.some(e=>e.id===141&&e.x===foe.x&&e.y===foe.y),'actual accepted slow art');
  assert(emitted.some(e=>e.id===161),'actual accepted radial source art');
  assert(!q._timedMoves.some(e=>e.caster===q.pet&&BBTKCombat.norm(e.move.move)==='mortalgas'),'timeline drained');
  assert(q.activeMoves().some(m=>m.move==='Selfdestruction'&&m.manualOnly),'manual self KO preserved');
  for(const key of ['weezing','shiny weezing']){
   const species=q.catalog[key];if(!species)continue;const m=q.combatProfile.call({...q,form:()=>species}).passive.find(x=>BBTKCombat.norm(x.move)==='mortalgas');
   assert(m&&q.ownedSourcePassiveRule(species,m)?.sha256===r.sha256,'same source rule for installed form '+key);
  }
  assert.equal(q.save().version,1);
  console.log('PASS MORTAL_GAS_PVE '+JSON.stringify({species:c.species,index:m.index,chance:r.chance,inner:r.innerChance,interval:r.interval,damage:hpBefore-foe.hp,cells:68,slow:10000,poison:15000,acceptedFX:emitted.length,retainedFX:q.nativeEffects.length}));
 }
 if(BBTKCombat.norm(c.move)==='hyperbeam'){
  const plan=BBTKBalance.sourceSpec(reviewed),activePlan=BBTKBalance.sourceSpec(m);
  assert.equal(r.innerChance,40);assert.equal(r.helper,'ice');assert.equal(plan.sourceElement,'normal');
  assert.equal(plan.area.matrix.flat().filter(n=>n===1).length,18);assert.equal(reviewed.balance.power,18,'source20 bounded by existing offline cap');
  assert.deepEqual(plan.directions,[[201,1,-1],[202,6,1],[201,1,6],[202,-1,1]]);
  assert.notEqual(plan,activePlan,'do not overwrite learned active FX/geometry');
  assert(q.nativeEffects.some(e=>e.id===201||e.id===202),'native beam FX');
 }
 if(BBTKCombat.norm(c.move)==='frostbreath'){
  const plan=BBTKBalance.sourceSpec(reviewed),activePlan=BBTKBalance.sourceSpec(m);
  assert.equal(r.innerChance,40);assert.equal(r.helper,'ice');assert.equal(plan.sourceElement,'flying');assert.equal(reviewed.balance.power,7);
  assert.equal(plan.area.matrix.flat().filter(n=>n===1).length,12);assert.equal(q.actorStatuses(foe).freeze?.remaining,7000);
  assert(q.nativeEffects.some(e=>e.id===29));assert(activePlan?.timed,'preserve existing learned timed Frost Breath');
 }
 if(BBTKCombat.norm(c.move)==='rocknroll'){
  const plan=BBTKBalance.sourceSpec(reviewed),start=q.clock;
  assert.equal(r.innerChance,30);assert.equal(r.helper,'normal');assert.equal(r.dispatch,'timed');assert.equal(reviewed.balance.power,9);
  assert.equal(r.variant,'nativeRockRoll');
  assert(q.ownedSourcePassiveRule(q.form(),{...m,originalRule:null}),'pinned XML/Lua native variant does not need unrelated learned key');
  assert(!q.ownedSourcePassiveRule({key:'tyrogue'},{...m,originalRule:null}),'no native variant without a positive species XML registration');
  assert.deepEqual(plan.timed.phases.map(p=>p.delay),[0,350,700,1050,1400,1750,2100,2450,2800]);
  q.clock=start+2800;q.advanceTimedMoves();assert(foe.hp<hpBefore,'real expanding/contracting wave damage');
  assert.equal(q.actorStatuses(foe).confusion?.remaining,10000);assert(q.nativeEffects.some(e=>e.id===166));
 }
 if(BBTKCombat.norm(c.move)==='charm'){
  assert.equal(r.innerChance,40);assert.equal(r.helper,'normal');assert.equal(r.special,'charm');
  assert.equal(foe.hp,hpBefore,'buff only');assert.equal(q.sourceBuffValue('attack'),.30);assert.equal(q.sourceBuffValue('defense'),0);
  assert.equal(q.sourceBuffBank().values.attack.until-q.clock,10000);assert(q.nativeEffects.some(e=>e.id===149));
 }
 if(BBTKCombat.norm(c.move)==='mimicwall'){
  assert.equal(r.innerChance,40);assert.equal(r.helper,'psychic');assert.equal(r.special,'wall');assert.equal(foe.hp,hpBefore);
  assert(q._sourceWalls.length>0&&q._sourceWalls.length<=3,'real placed walls');
  const start=q.clock,tiles=JSON.stringify(q.data.tiles);
  for(const p of q._sourceWalls){assert.equal(p.until-start,5000);assert(q.data.nativeWorld.items[p.cid]);assert(!q.canWalk(p.x,p.y,p.z));assert(![q.player,q.pet,foe].some(a=>a.x===p.x&&a.y===p.y&&a.z===p.z));}
  q.clock+=4999;assert(q._sourceWalls.every(p=>!q.canWalk(p.x,p.y,p.z)));q.clock++;assert(q._sourceWalls.every(p=>q.canWalk(p.x,p.y,p.z)),'expiry releases collision');
  assert.equal(JSON.stringify(q.data.tiles),tiles);assert(!JSON.stringify(q.save()).includes('_sourceWalls'));
 }
 if(BBTKCombat.norm(c.move)==='shredderteam'){
  assert.equal(r.innerChance,40);assert.equal(r.helper,'normal');assert.equal(r.special,'clones');assert.equal(foe.hp,hpBefore);
  const group=q._sourceClones,max=c.species==='scizor'?3:2;assert.equal(group.clones.length,max);assert.equal(group.until-q.clock,12000);
  assert(q.nativeEffects.some(e=>e.id===128));assert(group.clones.every(a=>a.hp===100&&!q.wild.includes(a)&&!q.canWalk(a.x,a.y,a.z)));
  assert.equal(q.team.length,1);assert(!q.performSourceSpecial(reviewed,q.pet,foe),'no overlapping passive groups');assert.equal(q._sourceClones,group);
  assert(!JSON.stringify(q.save()).includes('_sourceClones'));
  q.clock+=12000;assert(group.clones.every(a=>q.canWalk(a.x,a.y,a.z)),'expired group no collision');
 }
 if(BBTKCombat.norm(c.move)==='substitute'){
  assert.equal(r.innerChance,20);assert.equal(r.helper,'normal');assert.equal(r.dispatch,'buff');
  const start=q.clock;assert.equal(q.sourceBuffValue('protect'),.5);assert(q.statusBlocked(q.pet)&&q.statusBlocked(q.pet,'move'));
  assert.equal(q.sourceVisualOutfit(q.pet),1019);assert(!q.stepActor(q.pet,[[q.pet.x+1,q.pet.y]]));
  assert.equal(q.receiveSourceHit(20,foe),10,'bounded protection');
  q.clock=start+4899;assert.equal(q.sourceVisualOutfit(q.pet),1019);q.clock++;assert.notEqual(q.sourceVisualOutfit(q.pet),1019);
  q.clock=start+4999;assert(q.statusBlocked(q.pet,'move'));q.clock++;assert(!q.statusBlocked(q.pet,'move')&&!q.statusBlocked(q.pet));assert.equal(q.sourceBuffValue('protect'),0);
  assert(!JSON.stringify(q.save()).includes('substituteLock'));
 }
 if(BBTKCombat.norm(c.move)==='stunspore'){assert.equal(foe.hp,hpBefore,'Stun Spore must not deal damage');assert.equal(q.actorStatuses(foe).slow?.remaining,10000,'source slow duration');assert(!q.actorStatuses(foe).paralyze,'Stun Spore uses doSlowArea, not paralysis');}
 if(BBTKCombat.norm(c.move)==='confusion')assert.equal(q.actorStatuses(foe).confusion?.remaining,10000,'source Confusion 10 seconds');
 if(BBTKCombat.norm(c.move)==='wakeupslap')assert(!q.actorStatuses(foe).sleep,'Wake-Up Slap must wake the sleeping target');
 if(r.dispatch==='heal')assert(q.team[0].hp>30&&q.team[0].hp<=100&&foe.hp===hpBefore,'real bounded heal '+c.move);
 if(BBTKCombat.norm(c.move)==='softboiled')assert.equal(q.team[0].hp,65,'reuse existing active 35% bounded heal');
 if(r.dispatch==='buff')assert(Object.keys(q.sourceBuffBank()?.values||{}).length>0&&foe.hp===hpBefore,'real support buff '+c.move);
 assert.equal(q._lastOwnedPassive.index,m.index);assert(q.combatBank()[m.index]>q.clock);assert(!q.passiveStats().unlocked.some(x=>x.index===m.index));
 assert(!q.tickOwnedSourcePassives(),'cooldown '+c.move);
 if(BBTKCombat.norm(c.move)==='charm'){
  q.clock=Math.max(q.clock+10000,q.combatBank()[m.index]+r.interval);let branch=[0,0,.75];q.random=()=>branch.shift()??0;
  assert(q.tickOwnedSourcePassives(),'Charm defense branch');assert.equal(q.sourceBuffValue('attack'),0);assert.equal(q.sourceBuffValue('defense'),.30);
  assert.equal(q.sourceBuffBank().values.defense.until-q.clock,10000);assert.equal(foe.hp,hpBefore);
 }
 exercised.push({species:c.species,move:c.move,dispatch:r.dispatch});
}
assert(exercised.some(x=>fourthBatchNames.has(BBTKCombat.norm(x.move))),'fourth batch must exercise real eligible passive slots');
assert(coverage.length>43,'previous verified 43 eligible slots must expand');
console.log('OWNED_PASSIVE_BATCH4 '+JSON.stringify({reviewed:fourthBatchNames.size,eligible:coverage.filter(x=>fourthBatchNames.has(BBTKCombat.norm(x.move))).length,exercised:exercised.filter(x=>fourthBatchNames.has(BBTKCombat.norm(x.move)))}));
const fifthEligible=coverage.filter(x=>fifthBatchNames.has(BBTKCombat.norm(x.move)));
assert(fifthEligible.length>0&&exercised.some(x=>fifthBatchNames.has(BBTKCombat.norm(x.move))),'fifth batch must exercise real eligible passive slots');
console.log('OWNED_PASSIVE_BATCH5 '+JSON.stringify({reviewed:fifthBatchNames.size,eligible:fifthEligible.length,otherCurrentlyEnabled:coverage.length-fifthEligible.length,exercised:exercised.filter(x=>fifthBatchNames.has(BBTKCombat.norm(x.move)))}));
const sixthEligible=coverage.filter(x=>sixthBatchNames.has(BBTKCombat.norm(x.move)));
assert(sixthEligible.length>0&&exercised.some(x=>x.dispatch==='direct'),'sixth batch must exercise real eligible direct damage slots');
console.log('OWNED_PASSIVE_BATCH6 '+JSON.stringify({reviewed:sixthBatchNames.size,eligible:sixthEligible.length,otherCurrentlyEnabled:coverage.length-sixthEligible.length,exercised:exercised.filter(x=>sixthBatchNames.has(BBTKCombat.norm(x.move)))}));
const seventhEligible=coverage.filter(x=>seventhBatchNames.has(BBTKCombat.norm(x.move)));
assert(seventhEligible.length>0&&exercised.some(x=>seventhBatchNames.has(BBTKCombat.norm(x.move))),'seventh batch must exercise real eligible slots');
console.log('OWNED_PASSIVE_BATCH7 '+JSON.stringify({reviewed:seventhBatchNames.size,eligible:seventhEligible.length,otherCurrentlyEnabled:coverage.length-seventhEligible.length,exercised:exercised.filter(x=>seventhBatchNames.has(BBTKCombat.norm(x.move)))}));
const eighthEligible=coverage.filter(x=>eighthBatchNames.has(BBTKCombat.norm(x.move)));
assert(eighthEligible.length>0&&exercised.some(x=>BBTKCombat.norm(x.move)==='stunspore'),'eighth batch must cover real Stun Spore slots');
assert(coverage.length>232,'previous verified 232 eligible slots must expand');
console.log('OWNED_PASSIVE_BATCH8 '+JSON.stringify({reviewed:eighthBatchNames.size,eligible:eighthEligible.length,otherCurrentlyEnabled:coverage.length-eighthEligible.length,exercised:exercised.filter(x=>eighthBatchNames.has(BBTKCombat.norm(x.move)))}));
const ninthEligible=coverage.filter(x=>ninthBatchNames.has(BBTKCombat.norm(x.move)));
assert.equal(baselineAudit.filter(c=>c.enabled&&!c.formerReserve&&ninthBatchNames.has(BBTKCombat.norm(c.move))).length,4,'preserve evidence for the four legacy ninth-batch slots');
assert.equal(exercised.filter(x=>ninthBatchNames.has(BBTKCombat.norm(x.move))).length,new Set(ninthEligible.map(x=>x.move)).size,'exercise every ninth batch move still designated passive');
assert.equal(baselineAudit.filter(c=>c.enabled&&!c.formerReserve&&!wave2Names.has(c.move)&&c.move!=='Invisible'&&!wave4Names.has(c.move)&&c.move!=='Ice Punch'&&!learnedWaveNames.has(BBTKCombat.norm(c.move))&&!stormDrainNames.has(BBTKCombat.norm(c.move))&&!nativeVariantNames.has(BBTKCombat.norm(c.move))&&!specialWaveNames.has(BBTKCombat.norm(c.move))).length,315,'retain previous source evidence');assert.equal(baselineAudit.filter(c=>!c.formerReserve).length,345,'original 345 passive slots');assert(baselineAudit.some(c=>c.formerReserve),'former reserve evidence retained');assert.equal(selfBuffReview.filter(x=>x.scope==='self-buff'&&x.placement==='active'&&x.sourceTriggerReady).length,0,'all ready self buffs migrated');
console.log('OWNED_PASSIVE_BATCH9 '+JSON.stringify({reviewed:ninthBatchNames.size,eligible:ninthEligible.length,priorSlots:311,exercised:exercised.filter(x=>ninthBatchNames.has(BBTKCombat.norm(x.move)))}));
const icePunchSlots=coverage.filter(c=>BBTKCombat.norm(c.move)==='icepunch');assert(icePunchSlots.length>0&&exercised.some(x=>x.move==='Ice Punch'),'exercise source-registered Ice Punch in the actual owned profile');
console.log('OWNED_PASSIVE_ICE_PUNCH '+JSON.stringify({eligible:icePunchSlots,exercised:exercised.filter(x=>x.move==='Ice Punch')}));
const learnedWaveSlots=coverage.filter(c=>learnedWaveNames.has(BBTKCombat.norm(c.move)));
for(const name of learnedWaveNames){
 assert(learnedWaveSlots.some(c=>BBTKCombat.norm(c.move)===name),'real learned passive slot '+name);
 assert(exercised.some(c=>BBTKCombat.norm(c.move)===name),'real runtime exercise '+name);
}
for(const slot of learnedWaveSlots){const xml=packed.audit.registered.find(row=>row.species===slot.species&&row.canonicalMove===BBTKCombat.norm(slot.move)&&row.chance>0);assert(xml,'real source XML row');assert.equal(slot.chance,xml.chance);assert.equal(slot.interval,xml.interval);}
console.log('OWNED_PASSIVE_LEARNED_WAVE '+JSON.stringify({eligible:learnedWaveSlots,exercised:exercised.filter(c=>learnedWaveNames.has(BBTKCombat.norm(c.move)))}));
const stormDrainSlots=coverage.filter(c=>stormDrainNames.has(BBTKCombat.norm(c.move)));
for(const name of stormDrainNames){
 assert(stormDrainSlots.some(c=>BBTKCombat.norm(c.move)===name),'real learned passive slot '+name);
 assert(exercised.some(c=>BBTKCombat.norm(c.move)===name),'real runtime exercise '+name);
}
for(const slot of stormDrainSlots){const xml=packed.audit.registered.find(row=>row.species===slot.species&&row.canonicalMove===BBTKCombat.norm(slot.move)&&row.chance>0);assert(xml,'real source XML row');assert.equal(slot.chance,xml.chance);assert.equal(slot.interval,xml.interval);}
console.log('OWNED_PASSIVE_STORM_DRAIN_WAVE '+JSON.stringify({eligible:stormDrainSlots,exercised:exercised.filter(c=>stormDrainNames.has(BBTKCombat.norm(c.move)))}));
const nativeVariantSlots=coverage.filter(c=>nativeVariantNames.has(BBTKCombat.norm(c.move))&&!(c.species==='jynx'&&BBTKCombat.norm(c.move)==='frostbreath'));
for(const name of nativeVariantNames){
 assert(nativeVariantSlots.some(c=>BBTKCombat.norm(c.move)===name),'real learned passive slot '+name);
 assert(exercised.some(c=>BBTKCombat.norm(c.move)===name),'real runtime exercise '+name);
}
for(const slot of nativeVariantSlots){const xml=packed.audit.registered.find(row=>row.species===slot.species&&row.canonicalMove===BBTKCombat.norm(slot.move)&&row.chance>0);assert(xml,'real source XML row');assert.equal(slot.chance,xml.chance);assert.equal(slot.interval,xml.interval);}
// Promotion can move a different reviewed attack into an active slot when
// new passive evidence becomes available. Derive the expected membership
// independently from the final profile and positive archived XML, not an
// old pre-migration count. Keep source-missing species explicitly excluded.
for(const name of ['hyperbeam','frostbreath','rocknroll','charm']){
 const expected=[];
 for(const species of Object.values(skyWorld.catalog)){
  if(species.dexBase!==species.key)continue;
  const xml=packed.audit.registered.find(row=>row.species===species.key&&row.canonicalMove===name&&row.chance>0);
  if(!xml)continue;
  for(const m of BBTKCombat.profile(species).passive.filter(m=>BBTKCombat.norm(m.move)===name))expected.push(species.key+'/'+m.move);
 }
 const actual=nativeVariantSlots.filter(c=>BBTKCombat.norm(c.move)===name).map(c=>c.species+'/'+c.move);
 assert.deepEqual(actual.sort(),expected.sort(),'every and only XML-backed final passive slot '+name);
 assert(actual.length>0);
}
const unregisteredFrost=auditSlots.filter(c=>BBTKCombat.norm(c.move)==='frostbreath'&&!c.registered.some(x=>x.chance>0));
assert(unregisteredFrost.length>0,'retain known missing XML evidence');
assert.deepEqual(unregisteredFrost.map(c=>[c.species,c.state]),[['jynx','enabled']],'owner-specific runtime rule; do not fabricate original XML registration');
assert.equal(packed.audit.ownerAdaptations.length,1);
for(const species of Object.values(skyWorld.catalog).filter(s=>(s.dexBase||s.key)==='jynx')){
 const q=new World(D,{team:[{key:species.key,level:100,hp:100}],player:{x:10,y:10,z:7}}),foe=q.spawnLocal('rattata',100,{x:12,y:10,z:7});
 Object.assign(q.pet,{x:11,y:10,z:7});q.target=foe;foe.hp=foe.maxHp=10000;
 const move=q.combatProfile().passive.find(m=>BBTKCombat.norm(m.move)==='frostbreath'),rule=q.ownedSourcePassiveRule(q.form(),move),reviewed=q.reviewedOwnedPassiveMove(move,rule);
 assert(rule?.ownerBalance&&rule.chance===15&&rule.innerChance===100&&rule.interval===2000);
 assert.equal(reviewed.cd,12);assert.equal(reviewed.type,'ice');
 assert.equal(BBTKBalance.sourceSpec(reviewed).hitStatus.seconds,7);assert.equal(BBTKBalance.sourceSpec(reviewed).hitStatus.chance,.2);
 assert(!q.activeMoves().some(m=>m.index===move.index));
 for(const other of q.combatProfile().passive)if(other.index!==move.index)q.combatBank()[other.index]=1000000;
 q.clock=1000;q.random=()=>0;assert(!q.tickOwnedSourcePassives());
 q.clock=2999;assert(!q.tickOwnedSourcePassives());
 q.clock=3000;q.random=()=>.15;assert(!q.tickOwnedSourcePassives(),'15 percent miss boundary');
 q.random=()=>0;assert(!q.tickOwnedSourcePassives(),'no repeated poll');
 q.clock=5000;assert(q.tickOwnedSourcePassives(),'owner Frost damage '+species.key);
 assert(foe.hp<10000);assert.equal(q.actorStatuses(foe).freeze?.remaining,7000);
 assert(q.nativeEffects.some(e=>e.id===29));
 assert.equal(q.combatBank()[move.index]-q.clock,q.sourceCooldownMs?.(12)??12000);
 assert(!q.tickOwnedSourcePassives());assert.equal(q.save().version,1);
}
console.log('PASS JYNX_FROST_PVE owner-approved poll, Ice damage, cooldown and freeze');
console.log('OWNED_PASSIVE_NATIVE_VARIANT_WAVE '+JSON.stringify({eligible:nativeVariantSlots,exercised:exercised.filter(c=>nativeVariantNames.has(BBTKCombat.norm(c.move)))}));
const specialWaveSlots=coverage.filter(c=>specialWaveNames.has(BBTKCombat.norm(c.move)));
for(const name of specialWaveNames){
 assert(specialWaveSlots.some(c=>BBTKCombat.norm(c.move)===name),'real learned passive slot '+name);
 assert(exercised.some(c=>BBTKCombat.norm(c.move)===name),'real runtime exercise '+name);
}
for(const slot of specialWaveSlots){const xml=packed.audit.registered.find(row=>row.species===slot.species&&row.canonicalMove===BBTKCombat.norm(slot.move)&&row.chance>0);assert(xml,'real source XML row');assert.equal(slot.chance,xml.chance);assert.equal(slot.interval,xml.interval);}
console.log('OWNED_PASSIVE_SPECIAL_WAVE '+JSON.stringify({eligible:specialWaveSlots,exercised:exercised.filter(c=>specialWaveNames.has(BBTKCombat.norm(c.move)))}));
// Evidence for remaining source-unregistered slot and legendary learnsets.
const unresolvedRoster=['jynx','articuno','zapdos','moltres','ditto'].map(key=>{const s=skyWorld.catalog[key],profile=BBTKCombat.profile(s);return {key,source:content.monsterDefinitions?.[key]?.source??null,active:profile.active.map(m=>({move:m.move,index:m.index,level:m.lvl,registered:!!skyWorld.ownedSourcePassiveRule(s,m)})),passive:profile.passive.map(m=>({move:m.move,index:m.index,registered:!!skyWorld.ownedSourcePassiveRule(s,m)})),xml:require('../tools/pack-owned-passives.cjs').attackRows(content,key).map(x=>({name:x.name,chance:x.chance,interval:x.speed??x.interval}))};});console.log('UNRESOLVED_SOURCE_ROSTER '+JSON.stringify(unresolvedRoster));
const pendingByName={};for(const slot of auditSlots.filter(x=>x.state!=='enabled')){const n=slot.move,e=pendingByName[n]||(pendingByName[n]={move:n,slots:0,registered:0,states:{}});e.slots++;if(slot.registered.length)e.registered++;e.states[slot.state]=(e.states[slot.state]||0)+1;}
assert.deepEqual(Object.keys(pendingByName),[],'all PvE passive slots enabled with explicit owner Jynx adaptation');
console.log('OWNED_PASSIVE_PENDING_RANK '+JSON.stringify(Object.values(pendingByName).sort((a,b)=>b.registered-a.registered||b.slots-a.slots||a.move.localeCompare(b.move))));
console.log('OWNED_PASSIVE_ALL_SLOTS '+JSON.stringify({total:auditSlots.length,enabled:auditSlots.filter(x=>x.state==='enabled').length,pending:auditSlots.filter(x=>x.state!=='enabled').length,pendingNames:[...new Set(auditSlots.filter(x=>x.state!=='enabled').map(x=>x.move))],exercised}));
fs.writeFileSync(path.join(root,'test-results/owned-self-buff-review.json'),JSON.stringify(selfBuffReview,null,2));
const selfActive=selfBuffReview.filter(x=>x.placement==='active'&&x.scope==='self-buff'),selfReady=selfActive.filter(x=>x.sourceTriggerReady),former=auditSlots.filter(x=>x.formerReserve);console.log('FULL_LEARNSET_AUDIT '+JSON.stringify({learnsetSlots,activeSlots,passiveSlots:auditSlots.length,previousPassiveSlots:345,previousEnabled:315,formerReserve:former.length,formerReserveEnabled:former.filter(x=>x.state==='enabled').length,formerReservePending:former.filter(x=>x.state!=='enabled').length,totalEnabled:coverage.length,selfBuffActiveSlots:selfActive.length,selfBuffReadySlots:selfReady.length,selfBuffReadyNames:[...new Set(selfReady.map(x=>x.move))],selfBuffPendingNames:[...new Set(selfActive.filter(x=>!x.sourceTriggerReady).map(x=>x.move))],areaSupportActiveSlots:selfBuffReview.filter(x=>x.placement==='active'&&x.scope==='area-support').length}));


// Catch installed-catalog mismatches in Node before the slower browser run.
// This supplements (does not replace) the full browser artwork and replay audit.
{
 // The runtime fixture needs the actual trait/cooldown adapter, not a stub.
 require('../src/source-traits.js');
 require('../src/lan-duel-movement.js');
 require('../src/lan-direct-combat.js');
 require('../src/arena-source-fx.js');
 const C=BBTKLANDirectCombat,profile=BBTKCombat.profile,norm=BBTKCombat.norm;
 const names=new Set(['thrash','multikick','vitalthrow','epicenter','inferno','greatlove','eggrain','shadowstorm','silverwind','sacredfire','boneslash','icywind','frostbreath','round','supervines','healarea','protection','emergencycall','powergem','acidarmor','substitute','triattack','watersport','seedbomb','nightslash','magmastorm','psyusion','squishylicking','crusherstomp','charm','elementalhands','elementalpunch','sleeptalk','sunnyday','triflames','rocknroll','drillrun','firetornado','skystorm','raindance','followme','clamp','multislap','crosspoison','ironhead','payday','superpower','mimicwall','shredderteam','teamslice','metronome']);
 // Use the same external-spell metadata that tools/build.mjs injects into
 // the browser. Rebuild the catalog in an isolated fixture so the preceding
 // baseline PvE audit is not changed or made dependent on this new check.
 const rosterData={...D,species:JSON.parse(JSON.stringify(scope.D.species)),sourceSpells:require('../assets/source-external-spells.json').spells,itemCatalog:{...D.itemCatalog},services:JSON.parse(JSON.stringify(D.services))};
 BBTKContent.install(rosterData,content);
 const rosterWorld=new World(rosterData,{team:[{key:'snorlax',level:100,hp:100}],player:{x:10,y:10,z:7}});
 const missing=[],counts={},special=[],backlog=new Map();
 for(const s of Object.values(rosterWorld.catalog)){
  const p=profile(s),kit=C.describeCombatKit(s,{profile,sourceOwnedPassives:rosterData.sourceOwnedPassives,level:255});
  for(const kind of ['active','passive'])for(const [i,m]of p[kind].entries()){
   const name=norm(m.move);
   if(!kit[kind][i].supported){const reg=kind==='passive'?rosterWorld.ownedSourcePassiveRule(s,m):null,reviewed=reg?rosterWorld.reviewedOwnedPassiveMove(m,reg):m,contract={name,kind,type:m.type,target:m.target,source:BBTKBalance.sourceSpec(reviewed),balance:reviewed.balance??null,registration:reg?{dispatch:reg.dispatch,condition:reg.condition,helper:reg.helper,variant:reg.variant,sha256:reg.sha256}:null};const k=JSON.stringify(contract);if(!backlog.has(k))backlog.set(k,{...contract,species:[]});backlog.get(k).species.push(s.key);}
   if(!names.has(name))continue;
   const rule=kind==='passive'?rosterWorld.ownedSourcePassiveRule(s,m):null;
   if(name==='frostbreath'&&kind==='passive')assert(rule,'every Frost Breath passive must have a reviewed or owner-approved rule');
   if(['acidarmor','substitute'].includes(name)&&kind!=='passive')continue;
   const row=counts[name]||(counts[name]={active:0,passive:0,pending:0});
   if(kit[kind][i].supported)row[kind]++;
   else{row.pending++;missing.push({species:s.key,name,kind,type:m.type,target:m.target,balance:m.balance,source:BBTKBalance.sourceSpec(m),original:!!m.originalRule,variant:rule?.variant??null});}
   if(name==='substitute'&&kind==='passive'){
    const plan=C.reviewedPassivePlan(s,[m],rosterData.sourceOwnedPassives)[0];
    assert(plan&&plan.effect.look?.id===1019&&plan.effect.requiresUnprotected,'real native Substitute '+s.key);
    assert.equal(plan.effect.ms,5000);
    assert.equal(plan.effect.look.ms,4900);
    assert.equal(C.reviewedPassivePlan(s,[m],{schema:1,rules:{}}).length,0);
    special.push({species:s.key,originalRule:!!m.originalRule});
   }
  }
 }
 assert(special.some(s=>s.species==='mr.mime'),'real Mr. Mime passive present');
 assert(counts.silverwind?.active>=2,'real external Silver Wind rule included');
 assert(counts.boneslash?.active>=4,'real Bone Slash installed slots admitted');
 const silver=profile(rosterWorld.catalog.butterfree).active.find(m=>norm(m.move)==='silverwind');
 assert(silver?.originalRule&&C.fixedAreaSpec(silver),'load exact external Silver Wind before audit');
 assert.equal(silver.originalRule.origin,'spells/scripts/Bug/silver wind.lua');

 // Test the actual source plan selector, not a fabricated LAN damage path.
 const shared=BBTKSourceSpecial,matrices=BBTKContent.compileSourceVisuals(content).matrices;
 const plans=Array.from({length:14},(_,i)=>shared.metronomePlan(matrices,i));
 assert(plans.every(p=>p&&p.timed));
 assert.deepEqual(plans.map(p=>p.timed.pattern),['moving','storm','storm','shoot','shoot','shoot','shoot','shoot','shoot','moving','storm','storm','pump','composite'].map((v,i)=>[0,9].includes(i)?BBTKBalance.reviewedFX[i===0?'magmastorm':'synchronoise'].timed.pattern:v));
 assert.deepEqual(plans.slice(1,9).map(p=>p.sourceElement),['ghost','ice','dark','ground','fighting','flying','normal','poison']);
 assert.equal(plans[0].hitStatus.seconds,20);
 assert.equal(plans[2].hitStatus.chance,.2);
 assert.equal(plans[8].hitStatuses.length,2);
 assert.equal(plans[12].timed.repeatHits,true);
 assert.deepEqual(plans[13].timed.layers.map(l=>l.matrix),[matrices.area_4x4_a,matrices.area_4x4_b]);
 assert.equal(shared.metronomePlan(null,13),null);
 for(const invalid of [-1,14,1.5,NaN])assert.equal(shared.metronomePlan(matrices,invalid),null);
 for(let i=0;i<14;i++){
  assert.equal(shared.metronomeBranch((i+.5)/14),i);
  let seen;
  const probe={data:{content},executeSourcePlan:(m,c,t,p)=>(seen=p,true)};
  assert(World.prototype.sourceMetronome.call(probe,{},{},{},i));
  assert.deepEqual(seen,plans[i],'PvE uses the same branch plan '+i);
 }
 const detached=shared.metronomePlan(matrices,13);detached.timed.layers[0].matrix[0][0]=99;
 assert.notDeepEqual(detached,shared.metronomePlan(matrices,13),'source plan is detached');
 assert.equal(shared.metronomeBranch(-.1),null);
 assert.equal(shared.metronomeBranch(1),null);
 let metronomeSlots=0;const selected=new Set();
 for(const species of Object.values(rosterWorld.catalog))for(const move of profile(species).active.filter(m=>norm(m.move)==='metronome')){
  metronomeSlots++;
  for(let tick=0;tick<50000;tick+=100){
   const plan=C.metronomeSelection(move,'qa-source-branch','member-'+species.key,tick,matrices);
   assert(plan&&plan.delay===200&&plan.launchMagic===192);
   assert.deepEqual(plan,C.metronomeSelection(move,'qa-source-branch','member-'+species.key,tick,matrices));
   assert.deepEqual(plan.plan,plans[plan.branch]);
   selected.add(plan.branch);
  }
  assert.equal(C.metronomeSelection({...move,_sourceSpec:{special:'metronome',caster:21,forceKind:'damage'}},'qa','member',0,matrices),null);
 }
 assert(metronomeSlots>=4);
 assert.equal(selected.size,14);
 const origin={x:10,y:10,z:7},one=shared.cloneCells(origin,2,p=>p.x===9&&p.y===9);
 assert.deepEqual(one,[{x:9,y:9,z:7}],'one legal tile must not produce overlapping clones');
 assert.deepEqual(shared.cloneCells(origin,3,()=>false),[]);
 const clones=shared.cloneCells(origin,3,()=>true);
 assert.equal(clones.length,3);assert.equal(new Set(clones.map(p=>p.x+','+p.y)).size,3);
 assert(clones.every(p=>p.x!==origin.x||p.y!==origin.y));
 console.log('PASS BUILD33_FINAL_SOURCE_PLANS '+JSON.stringify({metronomeSlots,branches:selected.size,clonePlacement:true,selectorVerified:true}));

 // Replay actual Scyther learned Team Slice and the archived registered
 // Shredder passive, changing only the test's chance/poll interval.
 const roster=rosterWorld.catalog,scyther=roster.scyther,scytherKit=profile(scyther);
 const slice=scytherKit.active.find(m=>norm(m.move)==='teamslice'),shredder=scytherKit.passive.find(m=>norm(m.move)==='shredderteam');
 const pin=rosterWorld.ownedSourcePassiveRule(scyther,shredder);
 assert(slice&&shredder&&pin?.variant==='nativeShredder');
 assert.equal(pin.sha256,'a26bc1a980446193f2496dc8535d309fca70b1eaf346eae62e47b643697a68a7');
 assert(C.teamSliceSpec(slice));assert.equal(C.teamSliceSpec({...slice,_sourceSpec:{...BBTKBalance.sourceSpec(slice),invented:true}}),null);
 assert.equal(C.reviewedPassivePlan(scyther,[shredder],{schema:1,rules:{scyther:{shredderteam:{...pin,sha256:'wrong'}}}}).length,0);
 const rival=roster.rattata,attack=profile(rival).active.find(m=>C.reviewed(m)&&m.kind==='damage');
 assert(attack,'Rattata actual reviewed direct attack');
 const testProfile=s=>s.key===scyther.key?{active:[slice],passive:[shredder],reserve:[]}:s.key===rival.key?{active:[attack],passive:[],reserve:[]}:profile(s);
 const forced={schema:1,rules:{scyther:{shredderteam:{...pin,chance:100,innerChance:100,interval:2000}}}};
 const field={rows:Array(12).fill('.'.repeat(12)),host:{x:5,y:5},guest:{x:6,y:5}};
 const member=(key,role,i)=>({id:role+':'+i,key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:testProfile(roster[key]).active.map(m=>m.index),passiveMoves:testProfile(roster[key]).passive.map(m=>m.index),hp:100,recharge:{},statuses:{}});
 const match={schema:1,room:'b'.repeat(32),digest:'a'.repeat(64),host:{active:0,team:[member(scyther.key,'host',0),member(scyther.key,'host',1)]},guest:{active:0,team:[member(rival.key,'guest',0)]}};
 const make=()=>C.createSkillDuel({match,arena:field,catalog:roster,profile:testProfile,sourceOwnedPassives:forced});
 const e=make(),peer=make(),submit=(engine,role,type,params)=>{const f=engine.snapshot();assert.equal(engine.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...params}),'queued');};
 const both=(role,type,params)=>{submit(e,role,type,params);submit(peer,role,type,params);};
 const tick=()=>{const r=e.advance();assert.deepEqual(r,peer.advance());assert.deepEqual(e.snapshot(),peer.snapshot());assert(JSON.stringify({frame:e.snapshot(),results:r}).length<8192);return r;};
 // First idle tick schedules the passive poll at 2050 ms. An intent,
 // even a rejected cast, suppresses passive polling for that tick.
 tick();
 both('host','cast',{slot:0});const denied=tick().find(r=>r.type==='cast');assert.equal(denied.reason,'needs-clones');assert.deepEqual(e.snapshot().host.team[0].recharge,{});
 let proc;
 while(e.snapshot().clockMs<2050){const r=tick();proc=r.find(r=>r.type==='passive'&&r.role==='host')||proc;}
 assert(proc?.accepted&&proc.cloneCount===2,'real Shredder poll '+JSON.stringify(proc));const summoned=e.snapshot().clones;
 assert.equal(summoned.length,2);assert(summoned.every(c=>c.hp===100&&c.until===14050&&c.owner==='host:0'));
 assert.equal(new Set(summoned.map(c=>c.x+','+c.y)).size,2);
 const blockedCell=summoned[0];both('host','move',{dx:blockedCell.x-5,dy:blockedCell.y-5});assert(tick().some(r=>r.type==='move'&&!r.accepted));
 while(e.snapshot().clockMs<2500)tick();
 both('host','cast',{slot:0});const cut=tick().find(r=>r.type==='cast');
 assert(cut?.accepted&&cut.teamSlice&&cut.damage>0,'Team Slice with two live clones '+JSON.stringify(cut));
 const full=C.directAmount(match.host.team[0],match.guest.team[0],roster,{...slice,type:'bug'});
 assert.equal(cut.damage,Math.floor(full/3));assert.deepEqual(cut.magic.map(p=>p.id),[128,22]);
 const shots=BBTKArenaSourceFX.confirmedAreaFX([cut],e.snapshot()).projectiles;
 assert.deepEqual(shots.map(p=>[p.id,p.delay]),[[18,0],[18,300]]);
 assert.equal(e.snapshot().host.team[0].buffs.sourceHide.until,2650);
 assert.equal(e.snapshot().host.team[0].buffs.sourcePose.value,383);
 both('guest','cast',{slot:0});const caught=tick().find(r=>r.type==='cast'&&r.role==='guest');
 assert(caught?.accepted&&caught.cloneIntercepted&&caught.cloneDamage>0&&caught.damage===0,'decoy intercept '+JSON.stringify(caught));
 assert.equal(e.snapshot().host.hp,100);assert(e.snapshot().clones.some(c=>c.hp<100));
 while(e.snapshot().clockMs<3500)tick();
 both('host','switch',{slot:1});assert(tick().some(r=>r.type==='switch'&&r.accepted));assert.equal(e.snapshot().clones,undefined);
 e.close();peer.close();
 const pursuit=C.createSkillDuel({match,arena:{...field,guest:{x:9,y:5}},catalog:roster,profile:testProfile,sourceOwnedPassives:forced});
 for(let i=0;i<41;i++)pursuit.advance();const start=pursuit.snapshot().clones;
 while(pursuit.snapshot().clockMs<3500)pursuit.advance();const moved=pursuit.snapshot().clones;
 assert(moved.some(c=>c.x!==start.find(p=>p.id===c.id)?.x||c.y!==start.find(p=>p.id===c.id)?.y),'clone pursuit in unobstructed field');assert.equal(new Set(moved.map(c=>c.x+','+c.y)).size,moved.length);pursuit.close();
 const expiry=make();for(let i=0;i<41;i++)expiry.advance();const ids=expiry.snapshot().clones.map(c=>c.id);
 while(expiry.snapshot().clockMs<14050)expiry.advance();assert(!(expiry.snapshot().clones||[]).some(c=>ids.includes(c.id)),'original clone group expires');
 expiry.close();assert.equal(expiry.snapshot().clones,undefined);
 console.log('PASS BUILD33_SHREDDER_TEAM_SLICE real installed source pins, two live clone gate, deterministic replay, native FX, collision, interception, pursuit, expiry and switch');
 // Actual isolated kernel replay for every deterministic branch. The
 // fixture changes only the test team/arena, not any source skill rule.
 const metOwner=roster.clefairy,metMove=profile(metOwner).active.find(m=>norm(m.move)==='metronome'),metRival=roster.squirtle;
 assert(metMove&&C.metronomeSpec(metMove)&&metRival);
 const metProfile=s=>s.key===metOwner.key?{active:[metMove],passive:[],reserve:[]}:s.key===metRival.key?{active:[],passive:[],reserve:[]}:profile(s);
 const metMember=(key,role,i)=>({...member(key,role,i),activeMoves:metProfile(roster[key]).active.map(m=>m.index),passiveMoves:[]});
 const metOrigin={x:10,y:10,z:0},metBranches=[],digests=new Map();
 for(let n=0;n<2000&&digests.size<14;n++){
  const d=n.toString(16).padStart(64,'0'),choice=C.metronomeSelection(metMove,d,'host:0',50,matrices);if(choice&&!digests.has(choice.branch))digests.set(choice.branch,d);
 }
 assert.equal(digests.size,14);
 for(let branch=0;branch<14;branch++){
  const plan=plans[branch],digest=digests.get(branch),preview=BBTKBalance.sourceTimedPlan({_sourceSpec:plan},metOrigin),cell=preview.find(p=>p.kind!=='flash'&&(p.x!==metOrigin.x||p.y!==metOrigin.y)&&Math.max(Math.abs(p.x-metOrigin.x),Math.abs(p.y-metOrigin.y))<=3);
  assert(cell,'authored target cell for branch '+branch);
  const field={rows:Array(21).fill('.'.repeat(21)),host:{x:metOrigin.x,y:metOrigin.y},guest:{x:cell.x,y:cell.y}};
  const mt={schema:1,room:'c'.repeat(32),digest,host:{active:0,team:[metMember(metOwner.key,'host',0),metMember(metOwner.key,'host',1)]},guest:{active:0,team:[metMember(metRival.key,'guest',0)]}};
  const make=()=>C.createSkillDuel({match:mt,arena:field,catalog:roster,profile:metProfile,sourceOwnedPassives:{schema:1,rules:{}},metronomeMatrices:matrices});
  const e=make(),peer=make(),fx=BBTKArenaSourceFX.createStormFX(field.rows,matrices),moveFor=(key,index)=>metProfile(roster[key]).active.find(m=>m.index===index);
  for(const q of [e,peer])submit(q,'host','cast',{slot:0});
  let launched=false,damage=0,art=0,shots=0,first=null;const elements=new Set();
  for(let i=0;i<70;i++){
   const events=e.advance(),f=e.snapshot();assert.deepEqual(events,peer.advance());assert.deepEqual(f,peer.snapshot());
   assert(JSON.stringify({frame:f,results:events}).length<8192,'bounded Metronome packet branch '+branch);
   const visuals=fx.update(f,events,moveFor);art+=visuals.magic.length;shots+=visuals.projectiles.length;
   if(i===0){const cast=events.find(r=>r.type==='cast');assert(cast?.accepted&&cast.metronomeBranch===branch&&cast.magic.some(p=>p.id===192));}
   for(const r of events){
    if(r.metronomeLaunch){assert.equal(f.clockMs,250);assert.equal(r.metronomeLaunch.branch,branch);launched=true;}
    if(r.type==='area-phase'){art+=(r.magic||[]).length;if(r.damage>0){assert(f.clockMs>=250);damage+=r.damage;first??=f.clockMs;elements.add(r.element);}}
   }
  }
  assert(launched&&damage>0&&art>0,'all actual branches resolve hit/FX '+branch+' '+JSON.stringify({launched,damage,art,shots}));
  const bound=Math.max(...[...elements].map(type=>C.directAmount(mt.host.team[0],mt.guest.team[0],roster,{...metMove,type,_sourceSpec:plan,balance:{...metMove.balance,status:null}})));
  assert(damage<=bound+.01,'one bounded damage budget branch '+branch+' '+damage+' > '+bound);
  assert.equal(e.snapshot().host.timeline,null);
  const cancel=make();submit(cancel,'host','cast',{slot:0});cancel.advance();submit(cancel,'host','switch',{slot:1});const swap=cancel.advance();assert(swap.some(r=>r.type==='switch'&&r.accepted));for(let i=0;i<50;i++)assert(!cancel.advance().some(r=>r.metronomeLaunch||r.damage>0));cancel.close();
  metBranches.push({branch,pattern:plan.timed.pattern,first,damage:Math.round(damage*1000)/1000,art,shots,elements:[...elements]});
  e.close();peer.close();
 }
 console.log('PASS BUILD33_METRONOME_RUNTIME '+JSON.stringify(metBranches));
 console.log('BUILD33_REMAINING_SOURCE_CONTRACTS '+JSON.stringify([...backlog.values()]));
 assert.deepEqual(missing,[],'Installed source aggregate must be admitted by the shared kernel');
 console.log('PASS BUILD33_REAL_ROSTER_AGGREGATE '+JSON.stringify({counts,nativeSubstitute:special}));
}
