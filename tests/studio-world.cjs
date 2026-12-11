'use strict';
const a=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const M=require('../src/map-import.js'),h=c=>c.repeat(64);
const adapters=Object.fromEntries(['src/world.js','src/campaign.js','src/town-services.js'].map(n=>[n,h('d')]));
const proofs={'assets/source-rules.json':h('f'),...adapters};
const bindings={schema:1,tileCount:3,mapItems:{'8,8,7':[{sid:1748,uid:55000}]},blocked:{'7,7,7':0},stairs:{'8,9,8':{serverId:1386,destination:[8,10,7]}},fieldTargets:{},changedTiles:['8,8,7'],containers:[],depots:[{pos:[9,9,7],sid:2589,clientId:3497}],pcs:[{id:'new-pc',x:10,y:9,z:7}]};
const pack={report:{tiles:3,source_sha256:{'data/world/poke.otbm':h('b'),'data/world/spawn.xml':h('c')}},studioActors:true,sourceVariants:{},spawns:[{}],npcs:[],studioWorld:bindings};
const cert={schema:1,policy:'studio-world-v3',worldSha256:h('e'),baselineSource:{map:h('a'),spawn:h('c')},candidateSource:{map:h('b'),spawn:h('c')},checkedObjects:10,checkedAnchors:2,checkedSourceProofs:1,proofFiles:{'assets/source-rules.json':h('f')},adapterProofs:adapters,checkedMonsterPlacements:1,mapAuthoredActors:true,checkedNpcPlacements:0,checkedSourceVariants:0,mapAuthoredTerrain:true,baselineTiles:4,checkedTiles:3,addedTiles:1,removedTiles:2,modifiedTiles:1,checkedTerrainImages:2,checkedWorldBindings:1,changedTiles:1};
function data(){return {mapImport:structuredClone(cert),content:{mapItems:{'1,1,7':[{sid:1748,uid:55000}]},keep:9},sourceRules:{tiles:{'8,8,7':0},source:{'data/world/poke.otbm':h('a')}},fieldActions:{targets:{old:{}},stairs:{old:{}}},services:{pcs:[{id:'old',x:1,y:1,z:7}],shop:{keep:true}},mapChestSource:{sourceMapSha256:h('a'),containers:[{key:'old'}],quests:[{uid:55000,placements:[{pos:[1,1,7]}]}]}};}
{
 const d=data();a.throws(()=>M.installWorld(d,pack),/Uncertified/);
 M.validate(d.mapImport,pack,h('e'),proofs);M.installWorld(d,pack);
 a.deepEqual(d.content.mapItems,bindings.mapItems);a(!d.content.mapItems['1,1,7']);a.equal(d.content.keep,9);
 a.deepEqual(d.fieldActions.stairs,bindings.stairs);a(!d.fieldActions.stairs.old);
 a.deepEqual(d.sourceRules.tiles,{'7,7,7':0});a.equal(d.sourceRules.source['data/world/poke.otbm'],h('a'),'Historical source proof is not rewritten');
 a.deepEqual(d.services.pcs,bindings.pcs);a.equal(d.services.shop.keep,true);a.equal(d.depotPlaces.sourceMapSha256,h('b'));
 a.equal(d.mapChestSource.sourceMapSha256,h('b'));a.deepEqual(d.mapChestSource.quests[0].placements[0].pos,[8,8,7],'Quest guidance follows the moved source UID');
 d.mapImport.changedTiles=12;a.throws(()=>M.installWorld(d,pack),/Uncertified/,'A changed certificate must be validated again');
}
{const d=data();delete d.content;M.validate(d.mapImport,pack,h('e'),proofs);M.installWorld(d,pack);a.equal(d.content,undefined,'World preparation must defer content until its real definitions install');}
{
 class Stub{};const scope={BBTKCore:{World:Stub},BBTKMapImport:M};vm.createContext(scope);vm.runInContext(fs.readFileSync('src/depot.js','utf8'),scope);
 const d=data();M.validate(d.mapImport,pack,h('e'),proofs);M.installWorld(d,pack);d.world={pack};const w=new Stub();w.data=d;w.player={z:7};w.tileAt=()=>({art:['native:2589']});
 a(w.depotAt(9,9,7),'Certified map-authored depot is usable');
 d.sourceRules.source['data/world/poke.otbm']=h('c');a.equal(w.depotAt(9,9,7),null,'A different baseline source cannot inherit the depot');
 d.sourceRules.source['data/world/poke.otbm']=h('a');d.depotPlaces.sourceMapSha256=h('c');a.equal(w.depotAt(9,9,7),null,'A different current map cannot inherit the depot');
}
for(const update of [{removedTiles:0},{mapAuthoredTerrain:false},{changedTiles:9},{adapterProofs:{}},{checkedWorldBindings:5}])a.throws(()=>M.validate({...cert,...update},pack,h('e'),proofs));
for(const change of [{changedTiles:['__proto__']},{blocked:{'1,1,7':1}},{stairs:{'1,1,99':{}}}])a.throws(()=>M.validate(cert,{...pack,studioWorld:{...bindings,...change}},h('e'),proofs));

const {World,key}=require('../src/core.js');require('../src/map-actions.js');require('../src/story.js');
const scope={};vm.createContext(scope);vm.runInContext(fs.readFileSync(require.resolve('../assets/data.js'),'utf8')+';this.D=GAME_DATA',scope);
function coreData(){return {species:JSON.parse(JSON.stringify(scope.D.species)),tiles:{[key(1,1,7)]:{walk:true}},start:[1,1,7],spawns:[],npcs:[],mapImport:cert,world:{pack:{transitions:{},studioWorld:bindings}}};}
{
 const d=coreData(),w=new World(d);a.equal(w.story.mapRevision,h('e'),'Fresh save already remembers its map');
 const saved=w.save();saved.story={storage:{55000:1},inventory:{2160:50},box:[],trainerXp:30000,mapEdits:{'8,8,7':{from:1748,to:0},'99,99,7':{from:1,to:2}},fieldChanges:{'8,8,7':1000,'99,99,7':2000},custom:'keep'};
 const frozen=JSON.stringify(saved),restored=new World(d,saved);
 a.equal(restored.story.storage[55000],1);a.equal(restored.story.inventory[2160],50);a.equal(restored.story.trainerXp,30000);a.equal(restored.story.custom,'keep');
 a(!restored.story.mapEdits['8,8,7']);a(!restored.story.fieldChanges['8,8,7']);a(restored.story.mapEdits['99,99,7']);a.equal(restored.story.fieldChanges['99,99,7'],2000);a.equal(JSON.stringify(saved),frozen,'Import never mutates the source save');
 restored.story.fieldChanges['8,8,7']=4000;const reloaded=new World(d,JSON.parse(JSON.stringify(restored.save())));a.equal(reloaded.story.fieldChanges['8,8,7'],4000,'Transient state on the same map is not reset every load');a.equal(reloaded.save().version,1);
}
(async()=>{
 const story={storage:{},inventory:{},trainerXp:0};
 const w={storyState:()=>story,storageValue:id=>Number(story.storage[id]||0),message:()=>{},team:[{level:40}],active:0,travelState:()=>false,itemCount:id=>Number(story.inventory[id]||0),data:{start:[1,1,7]},relocate:async()=>true,setAutoAttack:()=>{},addItem:(id,n)=>story.inventory[id]=(story.inventory[id]||0)+n,claimTownQuest:World.prototype.claimTownQuest};
 a.equal(await World.prototype.questChest.call(w,{x:8,y:8,z:7,item:{uid:55000}}),true);
 a.equal(await World.prototype.questChest.call(w,{x:80,y:90,z:8,item:{uid:55000}}),false,'Moving a quest UID never grants its reward again');
 a.equal(story.trainerXp,30000);a.equal(story.inventory[2160],50);
 console.log('PASS source-authored terrain certificate, map-only service/action positions, legacy source evidence, stable UID rewards and save1 transient migration');
})().catch(e=>{console.error(e);process.exitCode=1});
