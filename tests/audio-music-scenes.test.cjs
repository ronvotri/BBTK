'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),M=require('../src/audio-music-scenes.js');
test('read-only scene routing uses actual terrain/travel and game clock',()=>{
 const w={player:{x:10,y:10,z:7},story:{},terrainAt:()=>[],safe:()=>false,travelState:()=>null};
 const day={phase:'day'},night={phase:'night'};
 a.equal(M.resolve(w,day),'music-field');a.equal(M.resolve(w,night),'music-dusk');
 w.safe=()=>true;a.equal(M.resolve(w,day),'music-town');a.equal(M.resolve(w,night),'music-quiet');
 w.player.z=4;a.equal(M.resolve(w,day),'music-town');w.safe=()=>false;a.equal(M.resolve(w,day),'music-quiet');
 w.player.z=9;a.equal(M.resolve(w,day),'music-cave');w.story.underwater=true;a.equal(M.resolve(w,day),'music-water');w.story={};w.player.z=7;
 for(const mode of ['surf','fly']){w.travelState=()=>({mode});a.equal(M.resolve(w,day),'music-water');}
 w.travelState=()=>null;w.terrainAt=()=>['snow'];a.equal(M.resolve(w,day),'music-quiet');w.terrainAt=()=>[];
 w.gymBattle={};a.equal(M.resolve(w,day),'music-cave');w.gymBattle=null;
 const old=globalThis.BBTKWeather;try{globalThis.BBTKWeather={resolve:()=>({exposed:true,amounts:{rain:1,storm:0}})};w.gameCalendar=()=>day;a.equal(M.resolve(w),'music-quiet');}finally{globalThis.BBTKWeather=old;}
});
test('stable area hysteresis prevents rapid track restarts and resets on a new world',()=>{
 const g=new M.Gate(1800),w={};a.equal(g.choose(w,'music-field',0),'music-field');a.equal(g.choose(w,'music-town',100),'music-field');a.equal(g.choose(w,'music-field',150),'music-field');
 a.equal(g.choose(w,'music-cave',200),'music-field');a.equal(g.choose(w,'music-cave',1999),'music-field');a.equal(g.choose(w,'music-cave',2000),'music-cave');a.equal(g.choose({},'music-town',2001),'music-town');
});
