'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),M=require('../src/audio-music-scenes.js');
const day={phase:'day'},night={phase:'night'};
function fixture(){return{player:{x:10,y:10,z:7},clock:1000,story:{},data:{sourcePlaces:{towns:[],regions:[],boatAnchors:[]}},terrainAt:()=>[],safe:()=>false,travelState:()=>null};}
test('all 17 soundtrack routes with actual state priority, no map writes',()=>{
 const w=fixture(),r=(context={})=>M.resolve(w,day,context);
 a.equal(r(),'music-field');a.equal(M.resolve(w,night),'music-dusk');
 w.safe=()=>true;a.equal(r(),'music-town');a.equal(M.resolve(w,night),'music-town');a.equal(r({service:'pc'}),'music-pc');a.equal(r({service:'shop'}),'music-shop');
 w.data.sourcePlaces.towns=[{id:4,sourceName:'City 2',pos:[10,10,7]}];a.equal(r(),'music-field');w.player.x=100;a.equal(r(),'music-town');w.player.x=10;
 w.safe=()=>false;w.gymBattle={};a.equal(r({service:'pc',battle:true}),'music-arena');w.gymBattle=null;
 w.story.arena={active:true};a.equal(r(),'music-arena');w.story={};w.story.safariOrigin={};a.equal(r({battle:true}),'music-safari');w.story={};
 w.player.z=8;a.equal(r(),'music-cave');w.player.z=9;a.equal(r(),'music-underground');w.story.underwater=true;a.equal(r(),'music-water');w.story={};w.player.z=7;
 w.travelState=()=>({mode:'fly'});a.equal(r(),'music-sky');w.travelState=()=>({mode:'surf'});a.equal(r(),'music-beach');w.travelState=()=>null;
 w.terrainAt=()=>['pyramid'];a.equal(r(),'music-pyramid');w.terrainAt=()=>['desert'];a.equal(r(),'music-desert');w.terrainAt=()=>['poison'];a.equal(r(),'music-underground');
 w.terrainAt=()=>['sand'];a.equal(r(),'music-field');w.terrainAt=(x,y)=>x===11?['water']:['sand'];a.equal(r(),'music-beach');w.terrainAt=()=>[];
 w.data.sourcePlaces.regions=[{id:'poison',pos:[10,10,7]}];a.equal(r(),'music-underground');w.player.x=100;a.equal(r(),'music-field');w.player.x=10;w.data.sourcePlaces.regions=[];
 a.equal(r({battle:true}),'music-field');w.playerBattle={active:true,mode:'field-duel'};a.equal(r(),'music-battle');w.playerBattle={active:true,mode:'pvp'};a.equal(r(),'music-arena');delete w.playerBattle;w.terrainAt=()=>['snow'];a.equal(r(),'music-quiet');
 w.terrainAt=()=>[];const old=globalThis.BBTKWeather;try{globalThis.BBTKWeather={resolve:()=>({exposed:true,amounts:{rain:1,storm:0}})};w.gameCalendar=()=>day;a.equal(M.resolve(w),'music-quiet');}finally{globalThis.BBTKWeather=old;}
 a.deepEqual(w.story,{});
});
test('wild fights retain environmental music; actual field duel and PvP are distinct',()=>{
 const w=fixture(),r=(calendar=day,context={})=>M.resolve(w,calendar,context);
 // A wild target, taking damage, repeated nearby hits or stale legacy
 // battle flags never change the environment soundtrack.
 w.target={alive:true,attackAt:1};w.wild=[w.target];w.autoAttack=true;
 for(const [terrain,z,calendar,expected] of [[[],7,day,'music-field'],[[],7,night,'music-dusk'],[['desert'],7,day,'music-desert'],[[],8,day,'music-cave'],[['poison'],9,day,'music-underground'],[['pyramid'],7,day,'music-pyramid'],[['beach'],7,day,'music-beach']]){
  w.player.z=z;w.terrainAt=()=>terrain;w.clock+=1000;
  a.equal(r(calendar,{battle:true,actor:w.target} ),expected);
 }
 w.player.z=7;w.terrainAt=()=>[];w.story.safariOrigin={};a.equal(r(),'music-safari');delete w.story.safariOrigin;
 w.playerBattle={active:false,mode:'field-duel'};a.equal(r(),'music-field');
 w.playerBattle={active:true,mode:'unknown'};a.equal(r(),'music-field');
 w.playerBattle={active:true,mode:'field-duel'};a.equal(r(),'music-battle');
 w.playerBattle.active=false;a.equal(r(),'music-field');
 w.playerBattle={active:true,mode:'pvp'};a.equal(r(),'music-arena');
 delete w.playerBattle;a.equal(r(),'music-field');
 w.story.arena={active:true};a.equal(r(),'music-arena');w.story={};
 w.gymBattle={};a.equal(r(),'music-arena');delete w.gymBattle;
 a.equal(r(),'music-field');
});
test('stable area hysteresis prevents rapid restarts and resets across worlds',()=>{
 const fast=new M.Gate(),first={};a.equal(fast.choose(first,'music-town',0),'music-town');a.equal(fast.choose(first,'music-field',100),'music-town');a.equal(fast.choose(first,'music-field',549),'music-town');a.equal(fast.choose(first,'music-field',550),'music-field');const g=new M.Gate(1800),w={};a.equal(g.choose(w,'music-field',0),'music-field');a.equal(g.choose(w,'music-town',100),'music-field');a.equal(g.choose(w,'music-field',150),'music-field');a.equal(g.choose(w,'music-cave',200),'music-field');a.equal(g.choose(w,'music-cave',1999),'music-field');a.equal(g.choose(w,'music-cave',2000),'music-cave');a.equal(g.choose({},'music-town',2001),'music-town');
});

test('one fixed theme per settlement and shared PC/Mark room themes',()=>{
 const w=fixture();w.safe=()=>true;const towns=[1,3,4,5,6,7,9].map((id,i)=>({id,pos:[100+i*100,100,7]}));
 w.data.sourcePlaces.towns=towns;
 const themes=new Set();for(const t of towns){[w.player.x,w.player.y,w.player.z]=t.pos;const theme=M.resolve(w,day);themes.add(theme);for(const phase of ['day','sunrise','sunset','night'])a.equal(M.resolve(w,{phase}),theme);a.equal(M.resolve(w,day,{service:'shop'}),'music-shop');a.equal(M.resolve(w,night,{service:'pc'}),'music-pc');}
 a.equal(themes.size,towns.length);
 w.data.serviceRooms={rooms:[{kind:'shop',pos:[100,100,7],cells:[[100,100],[101,100]]},{kind:'shop',pos:[200,100,6],cells:[[200,100]]},{kind:'heal',pos:[300,100,7],cells:[[300,100]]},{kind:'heal',pos:[400,100,7],cells:[[400,100]]}]};
 w.safe=()=>false;
 for(const [x,z,id]of [[100,7,'music-shop'],[101,7,'music-shop'],[200,6,'music-shop'],[300,7,'music-pc'],[400,7,'music-pc'],[100,8,'music-cave'],[102,7,'music-field']]){Object.assign(w.player,{x,y:100,z});a.equal(M.resolve(w,day),id);a.equal(M.resolve(w,night),id==='music-field'?'music-dusk':id);}
 w.player={x:100,y:100,z:7};w.travelState=()=>({mode:'fly'});a.equal(M.resolve(w,day),'music-sky');w.travelState=()=>null;w.gymBattle={};a.equal(M.resolve(w,day),'music-arena');
});
