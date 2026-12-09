'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),M=require('../src/audio-music-scenes.js');
const day={phase:'day'},night={phase:'night'};
function fixture(){return{player:{x:10,y:10,z:7},clock:1000,story:{},data:{sourcePlaces:{towns:[],regions:[],boatAnchors:[]}},terrainAt:()=>[],safe:()=>false,travelState:()=>null};}
test('all 17 soundtrack routes with actual state priority, no map writes',()=>{
 const w=fixture(),r=(context={})=>M.resolve(w,day,context);
 a.equal(r(),'music-field');a.equal(M.resolve(w,night),'music-dusk');
 w.safe=()=>true;a.equal(r(),'music-town');a.equal(M.resolve(w,night),'music-quiet');a.equal(r({service:'pc'}),'music-pc');a.equal(r({service:'shop'}),'music-shop');
 w.data.sourcePlaces.towns=[{id:4,sourceName:'City 2',pos:[10,10,7]}];a.equal(r(),'music-city');w.player.x=100;a.equal(r(),'music-town');w.player.x=10;
 w.safe=()=>false;w.gymBattle={};a.equal(r({service:'pc',battle:true}),'music-arena');w.gymBattle=null;
 w.story.arena={active:true};a.equal(r(),'music-arena');w.story={};w.story.safariOrigin={};a.equal(r({battle:true}),'music-safari');w.story={};
 w.player.z=8;a.equal(r(),'music-cave');w.player.z=9;a.equal(r(),'music-underground');w.story.underwater=true;a.equal(r(),'music-water');w.story={};w.player.z=7;
 w.travelState=()=>({mode:'fly'});a.equal(r(),'music-sky');w.travelState=()=>({mode:'surf'});a.equal(r(),'music-beach');w.travelState=()=>null;
 w.terrainAt=()=>['pyramid'];a.equal(r(),'music-pyramid');w.terrainAt=()=>['desert'];a.equal(r(),'music-desert');w.terrainAt=()=>['poison'];a.equal(r(),'music-underground');
 w.terrainAt=()=>['sand'];a.equal(r(),'music-field');w.terrainAt=(x,y)=>x===11?['water']:['sand'];a.equal(r(),'music-beach');w.terrainAt=()=>[];
 w.data.sourcePlaces.regions=[{id:'poison',pos:[10,10,7]}];a.equal(r(),'music-underground');w.player.x=100;a.equal(r(),'music-field');w.player.x=10;w.data.sourcePlaces.regions=[];
 a.equal(r({battle:true}),'music-battle');w.terrainAt=()=>['snow'];a.equal(r(),'music-quiet');
 w.terrainAt=()=>[];const old=globalThis.BBTKWeather;try{globalThis.BBTKWeather={resolve:()=>({exposed:true,amounts:{rain:1,storm:0}})};w.gameCalendar=()=>day;a.equal(M.resolve(w),'music-quiet');}finally{globalThis.BBTKWeather=old;}
 a.deepEqual(w.story,{});
});
test('battle only after actual HP loss, 8 active seconds grace, no false select/remote/safe/travel',()=>{
 const w=fixture(),b=new M.BattleActivity(),context={world:w,clock:w.clock,actor:{x:11,y:10,z:7}};
 for(const name of ['cast.fire','capture.throw','step','summon'])b.observe(name,context);
 a(!b.active(w));b.observe('hit',{...context,actor:{x:100,y:10,z:7}});a(!b.active(w));b.observe('hit',context);a(b.active(w));w.clock=8999;a(b.active(w));w.clock=9000;a(!b.active(w));b.observe('hit',{...context,clock:9000});a(b.active(w));w.safe=()=>true;a(!b.active(w));a(!b.active(fixture()));
});
test('stable area hysteresis prevents rapid restarts and resets across worlds',()=>{
 const g=new M.Gate(1800),w={};a.equal(g.choose(w,'music-field',0),'music-field');a.equal(g.choose(w,'music-town',100),'music-field');a.equal(g.choose(w,'music-field',150),'music-field');a.equal(g.choose(w,'music-cave',200),'music-field');a.equal(g.choose(w,'music-cave',1999),'music-field');a.equal(g.choose(w,'music-cave',2000),'music-cave');a.equal(g.choose({},'music-town',2001),'music-town');
});
