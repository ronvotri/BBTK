'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
class World {
 constructor(data={},mode='fly',p={x:10,y:20,z:7}){
  this.data=data;this.player={...p};this.story={travel:mode?{mode,origin:{x:3,y:3,z:7}}:null,underwater:false};this.summoned=!mode;
  this.pet={x:1,y:1,z:7};this.target={id:1};this.path=[1];this.events=[];this.team=[{hp:100}];this.active=0;this.calls=[];
 }
 storyState(){return this.story;}
 message(m){this.events.push(m);}
 tileAt(){return {walk:true,art:[],air:false};}
 terrainAt(){return [];}
 canWalk(){return true;}
 occupiedNpc(){return false;}
 placePet(){this.calls.push('placePet');}
 cancelTarget(){this.calls.push('cancelTarget');this.target=null;}
 nativeEffect(){this.calls.push('effect');}
 move(dx,dy){this.player.x+=dx;this.player.y+=dy;return true;}
 toggleSummon(){this.summoned=!this.summoned;return true;}
 choose(){return true;}
 tick(){}
}
globalThis.BBTKCore={World,key:(x,y,z)=>[x,y,z].join(',')};
require('../src/expedition.js');
const Z=globalThis.BBTKZoneRuntime,definition={key:'bbtk.zone.boss-room',rect:[10,20,12,22],floors:[5,7]};
const make=()=>{const data={world:{around:async()=>{}}};assert.equal(Z.installNoLandingZones(data,[definition]),1);return data;};
const snapshot=w=>JSON.stringify({player:w.player,story:w.story,summoned:w.summoned,pet:w.pet,target:w.target,path:w.path,team:w.team,calls:w.calls});
test('exact rectangle inclusive edges and nonconsecutive floors; definitions are copied',()=>{
 const data=make();
 for(const p of [[10,20,5],[12,22,7],[11,21,7]])assert.equal(Z.noLandingAt(data,...p),definition.key);
 for(const p of [[9,20,7],[13,22,7],[10,19,7],[10,23,7],[10,20,6],[10,20,8]])assert.equal(Z.noLandingAt(data,...p),null);
 const other={key:'bbtk.zone.other',rect:[3,3,4,4],floors:[7]};Z.installNoLandingZones(data,[other]);other.rect[0]=1;other.floors[0]=5;
 assert.equal(Z.noLandingAt(data,3,3,7),'bbtk.zone.other');assert.equal(Z.noLandingAt(data,1,3,7),null);
});
test('invalid install is atomic; absent policy stays inert',()=>{
 const data=make();
 for(const rows of [[{...definition,floors:[7,7]}],[{...definition,rect:[12,20,10,22]}],[{...definition,rect:[0,0,1024,1024]}],[definition,definition],[{...definition,key:'../bad'}],[{...definition,floors:[16]}]])assert.throws(()=>Z.installNoLandingZones(data,rows));
 assert.equal(Z.noLandingAt(data,10,20,7),definition.key);assert.equal(Z.noLandingAt({},10,20,7),null);
 Z.installNoLandingZones(data,[]);assert.equal(Z.noLandingAt(data,10,20,7),null);
});
test('all ordinary Fly exit entry points reject without mutating gameplay',()=>{
 for(const action of ['endTravel','landFlight','toggleSummon']){
  const w=new World(make()),before=snapshot(w),target=w.target,travel=w.travelState();
  assert.equal(w[action](),false,action);assert.equal(snapshot(w),before);assert.equal(w.target,target);assert.equal(w.travelState(),travel);assert.match(w.events.at(-1),/không cho hạ cánh/);
 }
});
test('outside zone and unselected floor land normally; other dismounts unaffected',()=>{
 for(const [mode,p] of [['fly',{x:13,y:20,z:7}],['fly',{x:10,y:20,z:6}],['surf',{x:10,y:20,z:7}],['ride',{x:10,y:20,z:7}],['bike',{x:10,y:20,z:7}]]){
  const w=new World(make(),mode,p);assert.equal(w.endTravel(),true);assert.equal(w.travelState(),null);assert.equal(w.summoned,true);
 }
 assert.equal(new World({}).landFlight(),true);
});
test('walk and overflight still work; generic relocation/recovery not blocked',async()=>{
 const walk=new World(make(),null,{x:9,y:20,z:7});assert.equal(walk.move(1,0),true);assert.equal(walk.player.x,10);
 const fly=new World(make(),'fly',{x:9,y:20,z:7});assert.equal(fly.move(1,0),true);assert.equal(fly.landFlight(),false);assert.equal(fly.move(-1,0),true);assert.equal(fly.landFlight(),true);
 const recover=new World(make(),null,{x:9,y:20,z:7});assert.equal(await recover.relocate([10,20,7]),true);assert.equal(recover.player.x,10);
});
test('original terrain guard still rejects air and water; pending relocation cannot land',()=>{
 for(const terrain of ['air','water']){const w=new World(make(),'fly',{x:9,y:20,z:7});w.terrainAt=()=>[terrain];const before=snapshot(w);assert.equal(w.landFlight(),false);assert.equal(snapshot(w),before);}
 const w=new World(make(),'fly',{x:9,y:20,z:7});w.travelling=true;assert.equal(w.landFlight(),false);assert.equal(w.travelState().mode,'fly');
});
