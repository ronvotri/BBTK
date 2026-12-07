/* Real source-driven owned Sleep Talk, not an invented bonus or fixture spell. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),z=require('node:zlib'),assert=require('node:assert/strict');
const {World,key}=require('../src/core.js');
for(const f of ['combat','world','story','items','collection','automation','services','field','content','progression','expedition','map-actions','npc-api','balance','campaign','encounters','housing','playability','source-parity','owned-passives'])require('../src/'+f+'.js');
const root=path.resolve(__dirname,'..'),content=JSON.parse(z.gunzipSync(Buffer.from(fs.readFileSync(path.join(root,'assets/content.json.gz.b64'),'utf8'),'base64'))),scope={};vm.createContext(scope);vm.runInContext(fs.readFileSync(path.join(root,'assets/data.js'),'utf8')+';this.D=GAME_DATA;',scope);
const packed=require('../tools/pack-owned-passives.cjs').pack(root,content,scope.D.species),rule=packed.rules.snorlax.sleeptalk;
const tiles={};for(let x=0;x<24;x++)for(let y=0;y<24;y++)tiles[key(x,y,7)]={walk:true,art:['0:106:0:0']};
const D={tiles,species:JSON.parse(JSON.stringify(scope.D.species)),start:[10,10,7],spawns:[],npcs:[],images:{},itemCatalog:require('../assets/items.json'),services:JSON.parse(JSON.stringify(require('../assets/services.json'))),world:{pack:{loot:{},transitions:{},gymTeams:{}},around:async()=>{}},sourceOwnedPassives:{schema:1,rules:packed.rules}};
BBTKContent.install(D,content);
const w=new World(D,{team:[{key:'snorlax',level:100,hp:100}],player:{x:10,y:10,z:7}});
const a=w.spawnLocal('rattata',100,{x:12,y:10,z:7});a.hp=a.maxHp=1000;Object.assign(w.pet,{x:11,y:10,z:7});w.target=a;
const move=w.combatProfile().passive.find(m=>BBTKCombat.norm(m.move)==='sleeptalk');assert(move&&w.ownedSourcePassiveRule(w.form(),move));assert(!w.activeMoves().some(m=>m.index===move.index));assert(!w.passiveStats().unlocked.some(m=>m.index===move.index));
w.clock=1000;w.random=()=>0;assert(!w.tickOwnedSourcePassives(),'no proc while awake');w.actorStatuses(w.pet).sleep={remaining:10000};w.actorStatuses(w.pet).freeze={remaining:1000};assert(!w.tickOwnedSourcePassives(),'freeze blocks');delete w.actorStatuses(w.pet).freeze;
let draws=[0,.99];w.random=()=>draws.shift()??0;assert(!w.tickOwnedSourcePassives(),'Lua 50% failure');assert(!w.tickOwnedSourcePassives(),'no per-frame reroll');w.clock+=rule.interval;w.random=()=>0;
const hp=a.hp;assert(w.tickOwnedSourcePassives(),'actual Sleep Talk proc');assert(a.hp<hp,'actual reviewed attack damage');assert(w.actorStatuses(w.pet).sleep.remaining>0);assert(w.combatBank()[move.index]>w.clock);assert(w.nativeEffects.some(e=>e.id===132),'original Dark branch effect');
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
const coverage=[];
for(const s of Object.values(skyWorld.catalog)){
 if(s.dexBase!==s.key)continue;
 for(const m of BBTKCombat.profile(s).passive){const rule=skyWorld.ownedSourcePassiveRule(s,m);if(rule)coverage.push({species:s.key,move:m.move,dispatch:rule.dispatch,chance:rule.chance,interval:rule.interval,innerChance:rule.innerChance});}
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
