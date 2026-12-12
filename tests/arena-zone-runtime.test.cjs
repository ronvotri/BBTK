'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const H='a'.repeat(64),copy=v=>JSON.parse(JSON.stringify(v)),verified=new WeakSet();
class World{
 constructor(data,seed){
  this.data=data;this.story=seed?.story||{storage:{}};this.player=seed?.player||{x:11,y:12,z:7};
  this.team=seed?.team||[{key:'pikachu',hp:37,level:20}];this.active=0;this.summoned=true;this.pet={...this.player};
  this.wild=[];this.path=[];this.events=[];this.coins=seed?.coins||100;
 }
 storyState(){return this.story;}
 travelState(){return this.story.travel||null;}
 tileAt(x,y,z){return this.data.tiles[[x,y,z].join(',')];}
 canWalk(x,y,z){const t=this.tileAt(x,y,z);return !!t?.walk&&!t.solid&&!t.sourceBlocked;}
 terrainAt(x,y,z){return this.tileAt(x,y,z)?.terrain||[];}
 occupiedNpc(x,y,z){return this.data.npcs.some(n=>n.x===x&&n.y===y&&n.z===z);}
 manualSpecial(x,y,z){return this.tileAt(x,y,z)?.special||false;}
 save(){return copy({version:1,story:this.story,team:this.team,player:this.player,coins:this.coins});}
 message(m){this.events.push(m);}
 setAutoAttack(){}
 healCooldowns(){}
 placePet(){this.pet={...this.player};}
 startGym({name}){
  this.gymBattle={team:copy(this.data.world.pack.gymTeams[name]),index:0};
  const {x,y,z}=this.player;
  for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++)if(Math.max(Math.abs(dx),Math.abs(dy))>=2&&this.canWalk(x+dx,y+dy,z)){
   this.wild.push({gym:true,alive:true,x:x+dx,y:y+dy,z});return;
  }
  this.gymBattle=null;
 }
 nextGymOpponent(){}
 blackout(){return true;}
 cancelTarget(){}
 tick(){}
 campaignEncounter(){}
 fieldOrderDenied(){return null;}
 relocate(){return Promise.resolve(true);}
 travelThrough(){return true;}
 enterColiseum(){return Promise.resolve(true);}
}
globalThis.BBTKCore={World};globalThis.BBTKMapImport={isVerified:(cert,sha)=>verified.has(cert)&&sha===H};
const R=require('../src/arena-zone-runtime.js');require('../src/practice.js');
const row={key:'bbtk.zone.room',rect:[10,10,16,16],floors:[5,7]};
function fixture(){
 const tiles={},mapImport={worldSha256:H};verified.add(mapImport);
 for(const z of [5,6,7,13])for(let y=9;y<=17;y++)for(let x=9;x<=17;x++)tiles[[x,y,z].join(',')]={walk:true,solid:false,safe:false};
 for(let y=290;y<=295;y++)for(let x=1165;x<=1171;x++)tiles[[x,y,13].join(',')]={walk:true,solid:false,safe:false};
 const loads=[],data={tiles,mapImport,npcs:[],spawns:[],fieldActions:{stairs:{}},world:{pack:{studioWorld:{},transitions:{},gymTeams:{Brock:[{name:'onix',level:20}]}},load:async k=>loads.push(k),around:async()=>{}}};
 return {w:new World(data),data,tiles,loads};
}
test('verified exact-floor index is inert by default, copied, and atomically rejects overlap',()=>{
 const {w,data}=fixture(),other={key:'bbtk.zone.floor6',rect:row.rect.slice(),floors:[6]};
 a.equal(R.arenaAt(data,11,12,7),null);a.equal(R.installReviewedArenaZones(data,[row,other],H),2);
 a.equal(R.arenaAt(data,10,10,5),row.key);a.equal(R.arenaAt(data,16,16,7),row.key);a.equal(R.arenaAt(data,11,12,6),other.key);
 a.equal(R.arenaAt(data,17,12,7),null);
 for(const bad of [[row,{...row,key:'bbtk.zone.overlap'}],[{...row,floors:[7,5]}],[{...row,rect:[0,0,65535,65535]}]])a.throws(()=>R.installReviewedArenaZones(data,bad,H));
 a.throws(()=>R.installReviewedArenaZones(data,[], 'b'.repeat(64)),/Verified/);
 a.equal(R.arenaAt(data,11,12,7),row.key);a.equal(R.allowsTile(w,100,100,0),undefined);
 a.equal(w.canWalk(17,12,7),true);a.equal(w.gymBattle,undefined);
});
test('explicit existing Gym practice uses connected reviewed floor, preserves real progress',async()=>{
 const {w,data,tiles,loads}=fixture();
 R.installReviewedArenaZones(data,[row],H);
 for(let y=10;y<=16;y++)tiles[[14,y,7].join(',')].solid=true;
 tiles['11,10,7'].safe=true;tiles['12,10,7'].terrain=['water'];
 data.npcs.push({x:13,y:10,z:7});data.world.pack.transitions['10,10,7']=[9,9,6];data.fieldActions.stairs['10,11,7']={};
 tiles['12,11,7'].special=true;
 const before=w.save(),p=await w.createPracticeWorld('Brock',row.key);
 a.ok(p);a.ok(p!==w);a.equal(p.team[0].hp,100);a.equal(w.team[0].hp,37);a.deepEqual(p.gymBattle.team,[{name:'onix',level:20}]);
 a.ok(loads.includes('0,0,7'));a.equal(p.canWalk(13,12,7),true);a.equal(p.canWalk(15,12,7),false,'Disconnected component');
 for(const q of [[17,12,7],[11,12,5],[11,10,7],[12,10,7],[13,10,7],[10,10,7],[10,11,7],[12,11,7]])a.equal(p.canWalk(...q),false,'Restricted '+q.join(','));
 a.ok(p.wild.every(v=>p.canWalk(v.x,v.y,v.z)));a.equal(await p.relocate([1,1,1]),false);a.equal(p.travelThrough([1,1,1]),false);
 p.team[0].hp=1;p.coins=9999;p.gymBattle.index=p.gymBattle.team.length;p.nextGymOpponent();
 a.equal(p._practice.outcome,'win');a.deepEqual(p.save(),before);a.deepEqual(w.save(),before);a.equal(await p.returnFromPractice(),w);
 a.equal(w.canWalk(17,12,7),true);
});
test('bad entry, native PZ, invalid world, no connected spawn, unknown room and stale async receipt refuse',async()=>{
 const {w,data,tiles}=fixture(),before=w.save();
 a.equal(await w.createPracticeWorld('Brock',row.key),null);
 R.installReviewedArenaZones(data,[row],H);
 a.equal(await w.createPracticeWorld('Misty',row.key),null);
 tiles['11,12,7'].safe=true;a.equal(await w.createPracticeWorld('Brock',row.key),null);tiles['11,12,7'].safe=false;
 for(const [x,y]of [[10,12],[12,12],[11,11],[11,13]])tiles[[x,y,7].join(',')].solid=true;
 a.equal(await w.createPracticeWorld('Brock',row.key),null);
 for(const [x,y]of [[10,12],[12,12],[11,11],[11,13]])tiles[[x,y,7].join(',')].solid=false;
 const r=await R.preparePracticeRoom(w,row.key);a.ok(r);
 R.installReviewedArenaZones(data,[row],H);
 const p=new World({...data},before);p._practice={original:w,snapshot:before};
 a.equal(R.bindPractice(w,p,r),false);
 data.world.load=async()=>{w.player.z=6;};a.equal(await w.createPracticeWorld('Brock',row.key),null);
 w.player.z=7;a.deepEqual(w.save(),before);a.equal(w._practiceEntryPending,false);
});
test('normal fixed practice remains available without installed custom zones',async()=>{
 const {w}=fixture();const p=await w.createPracticeWorld('Brock');
 a.ok(p);a.equal(p.player.x,1168);a.equal(p.player.z,13);a.equal(p.canWalk(11,12,7),false);
});

test('painted Arena excludes gaps and independent floors, permits overlapping bounds only',async()=>{
 const {w,data}=fixture(),painted={key:'bbtk.zone.paint',rect:[10,10,16,16],floors:[7],brushRuns:[[7,10,10,13],[7,11,10,13],[7,12,10,13],[7,13,10,13],[7,14,10,13],[7,15,10,13],[7,16,10,13],[7,16,16,16]]};
 const gap={key:'bbtk.zone.gap',rect:[14,12,15,14],floors:[7]};
 a.equal(R.installReviewedArenaZones(data,[painted,gap],H),2);
 a.equal(R.arenaAt(data,14,11,7),null);a.equal(R.arenaAt(data,14,12,7),gap.key);
 const p=await w.createPracticeWorld('Brock',painted.key);a.ok(p);
 a.equal(p.canWalk(14,12,7),false);a.equal(p.canWalk(16,16,7),false);a.equal(p.canWalk(11,12,5),false);
 a.equal(p.canWalk(12,13,7),true);
});
