'use strict';
const assert=require('node:assert/strict'),L=require('../src/living-world.js');
assert(L.daytime(480)&&L.daytime(1199)&&!L.daytime(479)&&!L.daytime(1200)&&!L.daytime(0));
for(const n of [{name:'Mark'},{name:'Nurse Joy'},{name:'Nurse Chansey'},{name:'Delia Ketchum',role:'heal'},{name:'Melanie',script:'heal.lua'}])assert(L.always(n));
assert(!L.always({name:'Heather',role:'pokemonBuyer'}));assert(!L.always({name:'Mark',role:'pokemonBuyer'}));
const w={gameCalendar:()=>({minute:1200}),story:{}};assert(!L.available(w,{name:'Oak'}));assert(L.available(w,{name:'Mark'}));w.gymBattle={};assert(L.available(w,{name:'Oak'}));
const c={periodMs:3600000};assert.equal(L.restDuration({dayMs:0},2,c),300000);assert.equal(L.restDuration({dayMs:1200000},'morning',c),3600000);assert.equal(L.restDuration({dayMs:3000000},'morning',c),1800000);assert.equal(L.restDuration({dayMs:0},12,c),null);
const p={x:10,y:10,z:7,hp:100},f={player:p,story:{},team:[{hp:100}],active:0,wild:[],data:{world:{pack:{chunks:{}},loaded:new Map(),tileAt:()=>null}},tileAt:()=>({walk:true}),terrainAt:()=>[],occupiedNpc:()=>false,manualSpecial:()=>false,canWalk:()=>true,distance:(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y)),isCatchable:a=>!!a.fainted};
assert.equal(L.campReason(f),'');f.target={};assert(L.campReason(f));f.target=null;f.wild=[{x:12,y:12,z:7,alive:true,peaceful:false}];assert(L.campReason(f));f.wild=[];f.data.world.pack.chunks['0,0,6']='x';assert(L.campReason(f));f.data.world.loaded.set('0,0,6',new Map());f.data.world.tileAt=()=>({});assert(L.campReason(f));f.data.world.tileAt=()=>null;assert.equal(L.campReason(f),'');f._practice={};assert(L.campReason(f));
console.log('PASS NPC 08:00–20:00 boundaries, essential services, safe campsite guard and calendar-only rest durations');

f._practice=null;f.petOrder={x:11,y:10,z:7};assert(L.campReason(f));f.petOrder=null;f.ropeArmed=true;assert(L.campReason(f));f.ropeArmed=false;f.blinkArmed=true;assert(L.campReason(f));f.blinkArmed=false;f.terrainAt=()=>['snow'];assert.equal(L.campReason(f),'');console.log('PASS pending real field orders rejected; snowy ground allowed when otherwise safe');

f.terrainAt=()=>[];f.pet=null;f.summoned=false;const q=L.tentPlacement(f);assert(q&&L.validTent(f,q));
assert(!L.validTent(f,{x:10,y:10,z:7}),'no tent over player');
f.tileAt=(x,y)=>({walk:x===10&&y===10,safe:false,solid:false});assert.equal(L.tentPlacement(f),null,'no footprint');
f.tileAt=()=>({walk:true});f.data.world.tileAt=()=>({});assert.equal(L.tentPlacement(f),null,'roof prevents placement');
console.log('PASS bounded source-sized tent placement, player overlap and roof rejection');

let minute=1199;const pack={rooms:[{always:true,pos:[10,10,7],cells:[[10,10],[11,10]]},{always:false,pos:[12,10,7],cells:[[12,10],[13,10]]},{always:true,pos:[10,10,6],cells:[[10,10]]}]};
const rw={data:{serviceRooms:pack},player:{x:10,y:10,z:7},story:{},gameCalendar:()=>({minute})};
const view={x:10,y:10},dayMask=L.roomRects(rw,view,1);assert.deepEqual(dayMask.runs,[[10,10,4]]);assert(Object.isFrozen(dayMask)&&Object.isFrozen(dayMask.runs)&&Object.isFrozen(dayMask.runs[0]));
for(let i=0;i<120;i++)assert.strictEqual(L.roomRects(rw,{...view},1),dayMask);
minute=1200;const nightMask=L.roomRects(rw,view,1);assert.notStrictEqual(nightMask,dayMask);assert.deepEqual(nightMask.runs,[[10,10,2]]);
assert.strictEqual(L.roomRects(rw,view,1),nightMask);
const moving=L.roomRects(rw,{x:10.25,y:10},1);assert.notStrictEqual(moving,nightMask);assert.deepEqual(moving.runs,nightMask.runs);
assert.notStrictEqual(L.roomRects(rw,{x:10.25,y:10},2),moving);
assert.equal(L.roomRects(rw,{x:200,y:200},1),null);assert.equal(L.roomRects(rw,{x:200,y:200},1),null);
rw.player.z=6;assert.deepEqual(L.roomRects(rw,view,1).runs,[[10,10,1]]);
rw.player.z=7;rw.data.serviceRooms={rooms:[{always:true,pos:[20,20,7],cells:[[20,20]]}]};assert.deepEqual(L.roomRects(rw,view,1).runs,[[20,20,1]]);
rw.data.serviceRooms=pack;rw.story.arena={active:true};assert.deepEqual(L.roomRects(rw,view,1).runs,[[10,10,4]]);
console.log('PASS room mask reuse 120 same-view queries, exact 20:00 invalidation, camera/zoom/floor/new pack/instance and unlit views');
