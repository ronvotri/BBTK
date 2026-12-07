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
