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
