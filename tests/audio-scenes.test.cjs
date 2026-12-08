'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),S=require('../src/audio-scenes.js');
function fixture(){const p={x:100,y:100,z:7},map={pack:{chunks:{}},loaded:new Map(),tileAt:()=>null};return {player:p,data:{world:map},tileAt:()=>({walk:true}),safe:()=>false};}
test('known open surface uses clock; no inferred weather',()=>{const w=fixture();assert.equal(S.resolve(w,'day'),'birds');assert.equal(S.resolve(w,'sunrise'),'birds');assert.equal(S.resolve(w,'night'),'wind');assert.equal(S.resolve(w,'sunset'),'wind');assert.equal(S.resolve(w,'other'),null);});
test('unknown, indoor, cave, safe zone and practice fail silent',()=>{const w=fixture(),map=w.data.world;map.pack.chunks['3,3,6']='packed';
 assert.equal(S.resolve(w,'day'),null);map.loaded.set('3,3,6',new Map());assert.equal(S.resolve(w,'day'),'birds');map.tileAt=()=>({walk:true});assert.equal(S.resolve(w,'day'),null);
 delete map.pack.chunks['3,3,6'];w.player.z=8;assert.equal(S.resolve(w,'day'),null);w.player.z=7;w.safe=()=>true;assert.equal(S.resolve(w,'day'),null);w.safe=()=>false;w._practice=true;assert.equal(S.resolve(w,'day'),null);});
