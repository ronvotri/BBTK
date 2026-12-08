'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const scope={};vm.createContext(scope);vm.runInContext(fs.readFileSync(require.resolve('../assets/data.js'),'utf8')+';this.D=GAME_DATA',scope);
const {World,key}=require('../src/core.js');
function data(){return {species:JSON.parse(JSON.stringify(scope.D.species)),tiles:{[key(1,1,7)]:{walk:true}},start:[1,1,7],spawns:[],npcs:[],mapImport:{schema:1},world:{pack:{transitions:{}}}};}
const seed=new World(data(),new World(data()).save());seed.coins=987;seed.balls=43;seed.team[0].level=42;seed.team[0].hp=63;seed.story={storage:{100:9},badges:['test'],customProgress:{keep:true}};
const saved=JSON.parse(JSON.stringify(seed.save()));saved.story=JSON.parse(JSON.stringify(seed.story));saved.player={x:20,y:20,z:7,dir:1,facing8:2,hp:73};
const before=JSON.stringify(saved);
{
 const d=data();d.tiles[key(19,19,7)]={walk:true};d.tiles[key(20,19,7)]={walk:true};d.npcs=[{id:'npc',x:19,y:19,z:7}];
 const w=new World(d,saved);
 assert.deepEqual(w.player,{x:20,y:19,z:7,dir:1,facing8:2,hp:73});
 assert.equal(w.coins,987);assert.equal(w.balls,43);assert.deepEqual(w.team,seed.team);assert.deepEqual(w.story,saved.story);assert.equal(JSON.stringify(saved),before);
 const twice=new World(d,JSON.parse(JSON.stringify(w.save())));assert.deepEqual(twice.player,w.player,'Valid reloaded position must not migrate twice');
}
{
 const d=data();d.tiles[key(19,19,7)]={walk:true};d.world.pack.transitions[key(19,19,7)]=[1,1,6];d.tiles[key(20,19,7)]={walk:true};d.fieldActions={stairs:{[key(20,19,7)]:true}};
 d.tiles[key(21,19,7)]={walk:true,solid:true};d.tiles[key(19,20,7)]={walk:true,sourceBlocked:true};d.tiles[key(21,20,7)]={walk:true};
 const w=new World(d,saved);assert.deepEqual([w.player.x,w.player.y,w.player.z],[21,20,7],'Recovery avoids stairs, solid/source blockers and transitions');
}
{
 const d=data();d.tiles[key(20,20,7)]={walk:true};const w=new World(d,saved);assert.deepEqual(w.player,saved.player,'Valid imported save stays exact');
}
{
 const d=data();d.tiles[key(20,20,6)]={walk:true};d.tiles[key(100,100,7)]={walk:true};const w=new World(d,saved);
 assert.deepEqual([w.player.x,w.player.y,w.player.z],d.start,'No nearby same-floor landing uses existing start fallback');assert.deepEqual(w.story,saved.story);assert.equal(w.player.hp,73,'Imported-map fallback is relocation, not a free heal');
}
{
 const d=data();delete d.mapImport;d.tiles[key(19,19,7)]={walk:true};const w=new World(d,saved);assert.deepEqual([w.player.x,w.player.y,w.player.z],d.start,'Ordinary baseline retains its existing recovery policy');
}
{
 const d=data();d.tiles[key(20,20,7)]={walk:true};d.npcs=[{id:'occupied-old-save',x:20,y:20,z:7}];
 const w=new World(d,saved);assert.deepEqual([w.player.x,w.player.y,w.player.z],d.start,'No nearby landing must not keep the trainer inside an NPC');assert.equal(w.player.hp,73);
}
console.log('PASS imported-map safe landing, NPC/transition guards, same floor, bounded fallback, save1 data and no repeated migration');
