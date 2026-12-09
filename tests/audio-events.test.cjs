'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{install,Director,castEvent}=require('../src/audio-events.js');
function fixture(){
 const events=[];let active;
 class World{
  constructor(){this.player={x:10,y:10,z:7};this.pet={x:11,y:10,z:7};this.team=[{key:'pikachu',hp:100}];this.catalog={pikachu:{id:25},oddish:{id:43},'shiny oddish':{id:43},charizard:{id:6}};this.active=0;this.clock=1000;this.captures=0;this.target=null;this.random=()=>{throw Error('audio touched gameplay RNG');};}
  move(dx,dy){if(dx===0||Math.abs(dx)>1)return false;this.player.x+=dx;this.player.y+=dy;return true;}
  beginActorAction(actor,move,duration=650){actor.actionBorn=this.clock;actor.actionUntil=this.clock+duration;return 'original';}
  damage(target,amount){if(!target.alive||amount<=0)return;target.hp=Math.max(0,target.hp-amount);target.alive=target.hp>0;}
  receiveSourceHit(amount){if(amount<=0)return 0;this.team[0].hp-=amount;return amount;}
  playBallVisual(member,actor,mode){return mode==='release'||mode==='recall';}
  catchTarget(success,allow=true){if(!allow||!this.target?.fainted)return false;this.target.fainted=false;if(success)this.captures++;return success;}
  save(){return JSON.stringify({player:this.player,team:this.team,captures:this.captures});}
 }
 active=new World();const emit=(n,e)=>events.push({name:n,clock:e.clock,actor:e.actor,dexId:e.dexId,fatal:e.fatal});
 assert(install(World.prototype,{activeWorld:()=>active,emit}));assert(!install(World.prototype,{activeWorld:()=>active,emit}));
 return {w:active,events,World,setActive:w=>{active=w;}};
}
test('actual steps only, cast action and real HP loss, not remote or invisible worlds',()=>{
 const {w,events,World}=fixture();assert.equal(w.move(0,1),false);assert.equal(events.length,0);
 assert.equal(w.move(1,0),true);assert.equal(events[0].name,'step');
 assert.equal(w.beginActorAction(w.pet,{move:'Flamethrower',type:'fire'}),'original');assert.equal(events[1].name,'cast.fire');
 const target={x:12,y:10,z:7,hp:20,alive:true};w.damage(target,0);assert.equal(events.length,2);w.damage(target,10);w.damage(target,10);w.damage(target,10);
 assert.deepEqual(events.map(x=>x.name),['step','cast.fire','hit','hit','knockout']);
 const far={x:100,y:10,z:7,hp:20,alive:true};w.damage(far,20);w.beginActorAction({...w.pet,z:8},{move:'Bite',type:'dark'});new World().move(1,0);assert.equal(events.length,5);
 const old=w.save();w.playBallVisual(w.team[0],w.pet,'invalid');assert.equal(w.save(),old);assert.equal(events.length,5);
});
test('real release/recall and capture consumed attempt only',()=>{
 const {w,events}=fixture();
 assert(w.playBallVisual(w.team[0],w.pet,'release'));assert(w.playBallVisual(w.team[0],w.pet,'recall'));
 w.target={x:12,y:10,z:7,fainted:true};
 assert(!w.catchTarget(false,false));assert.equal(events.length,2);
 assert(!w.catchTarget(false));assert.equal(w.captures,0);
 w.target.fainted=true;assert(w.catchTarget(true));assert.equal(w.captures,1);
 assert.deepEqual(events.map(x=>x.name),['summon','recall','capture.throw','capture.fail','capture.throw','capture.success']);
 w.receiveSourceHit(0);w.receiveSourceHit(100);assert.deepEqual(events.slice(-2).map(x=>x.name),['hit','knockout']);
});
test('audio observer errors never change original results',()=>{
 class W{constructor(){this.player={x:0,y:0,z:7};this.clock=0;}move(){this.player.x++;return true;}}
 const w=new W();install(W.prototype,{activeWorld:()=>w,emit:()=>{throw Error('speaker failure');}});
 assert.equal(w.move(),true);assert.equal(w.player.x,1);
});
test('event router rate-limits effect bursts, uses reviewed routes and invalidates old world',()=>{
 const plays=[];let stops=0;const m={play(id,o){plays.push([id,o.rate]);return Promise.resolve(true);},stopAll(){stops++;}};
 const d=new Director(m,{step:['foot-a','foot-b'],hit:['design-impact'],'cast.generic':['spell'],'capture.throw':['ball'],'capture.fail':['fail']},{25:'cry-25',43:'cry-43'});
 const w={},e=(name,clock,world=w)=>d.event(name,{clock,world,dexId:25});
 assert(e('step',1000));assert(!e('step',1001));assert(e('step',1160));
 assert(e('hit',1200));assert(!e('hit',1201));assert(e('cast.water',1202));assert(!e('cast.fire',1203));
 assert(e('capture.throw',1204));assert(e('capture.fail',1204));assert(!e('not-configured',1204));
 assert.equal(plays.length,6);assert.equal(stops,1);
 assert(e('step',0,{}));assert.equal(stops,2);d.reset();assert.equal(stops,3);
 assert.equal(castEvent({move:'Ice Beam',type:'ice'}),'cast.ice');assert.equal(castEvent({target:true}),'cast.basic');
});

test('real species routing including Shiny, correct member, no generic fallback or fatal duplicate',()=>{
 const {w,events}=fixture();const a={x:12,y:10,z:7,name:'oddish',shinyKey:'shiny oddish',hp:20,alive:true};
 w.playBallVisual(w.team[0],w.pet,'release');assert.equal(events.at(-1).dexId,25);
 w.damage(a,10);assert.equal(events.at(-1).dexId,43);assert.equal(events.at(-1).fatal,false);
 w.damage(a,10);assert.equal(events.at(-2).fatal,true);assert.equal(events.at(-1).name,'knockout');assert.equal(events.at(-1).dexId,43);
 const played=[],m={play(id,o){played.push({id,...o});return true;},stopAll(){}},d=new Director(m,{hit:['design-impact'],summon:['wrong'],knockout:['wrong'],step:['step-1']},{25:'cry-25',43:'cry-43'}),e=(name,clock,dexId,fatal=false)=>d.event(name,{world:w,clock,dexId,fatal});
 assert(e('summon',0,25));assert(e('hit',300,43));assert(!e('hit',400,43));assert(e('hit',2600,43,true));assert(e('knockout',2600,43));assert(!e('summon',2900,99));assert(e('step',3100,null));
 assert.deepEqual(played,[{id:'cry-25',rate:1,gain:.75},{id:'design-impact',rate:1,gain:1},{id:'design-impact',rate:1,gain:1},{id:'cry-43',rate:1,gain:.55},{id:'step-1',rate:1,gain:1}]);
 const silent=new Director(m,{summon:['wrong']},{});assert(!silent.event('summon',{world:w,clock:0,dexId:25}));assert.equal(played.length,5);
});
