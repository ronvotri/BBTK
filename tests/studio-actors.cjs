'use strict';
const assert=require('node:assert/strict');
require('../src/core.js');
const {canonicalNpcRoles,installSourceVariants}=require('../src/world.js');
const actors=[{id:'far-oak',name:'Professor Oak',x:200,y:200,z:7,script:'oak.lua'},
 {id:'near-oak',name:'Professor Oak',x:11,y:10,z:7,script:'oak.lua'},
 {id:'mark-town-a',name:'Mark',x:20,y:20,z:7,script:'mark.lua'},
 {id:'mark-town-b',name:'Mark',x:200,y:300,z:7,script:'mark.lua'}];
const before=JSON.stringify(actors),result=canonicalNpcRoles(actors,[10,10,7]);
assert.equal(new Set(result.map(n=>n.id)).size,result.length,'No reserved ID duplicates');
assert.equal(result.find(n=>n.id==='oak').x,11);
assert.equal(result.find(n=>n.id==='far-oak').script,'oak.lua');
assert.deepEqual(result.map(n=>[n.name,n.x,n.y,n.z,n.script]),actors.map(n=>[n.name,n.x,n.y,n.z,n.script]));
assert.equal(JSON.stringify(actors),before,'Raw map source remains immutable');
const moved=canonicalNpcRoles([{id:'placed',name:'Professor Oak',x:400,y:500,z:5}],[10,10,7]);
assert.deepEqual([moved[0].id,moved[0].x,moved[0].y,moved[0].z],['oak',400,500,5],'Quest follows manually moved Oak');
const template={name:'Chansey 60-70',look:{type:'4',legs:'60',feet:'70',corpse:'6010'},flags:{hostile:'1'},health:{max:'10000'},loot:[{id:'7'}]};
const data={content:{monsterDefinitions:{'chansey 60-70':template}}};
const variants={'chansey 65-75':{prototype:'chansey 60-70',name:'Chansey 65-75',levels:[65,75],source:'data/monster/level/Chansey 65-75.xml',look:{type:'4'}}};
installSourceVariants(data,variants);
const v=data.content.monsterDefinitions['chansey 65-75'];
assert.equal(v.look.legs,'65');assert.equal(v.look.feet,'75');
for(const key of ['flags','health','loot'])assert.deepEqual(v[key],template[key]);
assert.equal(template.look.legs,'60');
assert.throws(()=>installSourceVariants({content:{monsterDefinitions:{'chansey 60-70':template}}},{bad:{...variants['chansey 65-75'],look:{type:'9'}}}),/Invalid source/);
require('../src/services.js');
const marketAt=BBTKCore.World.prototype.marketAt;
const movedShop={npcs:[{id:'moved',name:'Mark',role:'shop',x:1169,y:727,z:7}],data:{world:{pack:{studioActors:true}}}};
assert.equal(marketAt.call(movedShop,'moved').rank,4,'Moving Mark one tile keeps his actual city stock/tool quests');
movedShop.npcs[0].z=8;assert.equal(marketAt.call(movedShop,'moved'),null,'No cross-floor city guess');
movedShop.npcs[0].z=7;movedShop.data.world.pack.studioActors=false;assert.equal(marketAt.call(movedShop,'moved'),null,'Legacy market rules stay exact');
console.log('PASS map-authoritative moved/duplicate NPC identities and exact source-backed level variant cloning');
