'use strict';
const a=require('node:assert/strict'),{World,key}=require('../src/core.js');
require('../src/combat.js');require('../src/story.js');require('../src/content.js');require('../src/pokemon-size.js');
const N=BBTKNature;
for(const nature of N.ids){
 const member={nature},h=N.habit(member);
 a(h&&h.description);a.equal(N.idleOffset(member,3499),null);
 if(nature==='hardy'){a.equal(N.idleOffset(member,100000),null);continue;}
 a(h.period>=4500&&h.duration<h.period);
 a.equal(N.idleOffset(member,3500+h.duration),null);
 let visible=false;
 for(let age=3500;age<3500+h.duration;age+=20){
  const p=N.idleOffset(member,age);a(Math.abs(p.dx)<=3&&Math.abs(p.dy)<=3);visible||=!!(p.dx||p.dy);
  a.deepEqual(N.idleOffset(member,age),N.idleOffset(member,age));
 }
 a(visible,nature+' has visible gesture');
}
const tiles={};for(let x=0;x<20;x++)for(let y=0;y<20;y++)tiles[key(x,y,7)]={walk:true,art:[]};
const p={key:'pikachu',id:25,name:'Pikachu',atk:55,def:40,hp:35,moves:[],dex:{}};
const data={natureRules:1,natureIdleVersion:1,tiles,start:[7,7,7],species:[p],spawns:[],npcs:[],itemCatalog:{2147:{kind:'ball',name:'Pokeball'}},services:{pcs:[]}};
const w=new World(data);w.team[0].nature='jolly';const original=w.save(),member=w.team[0],pet=w.pet;
let rngCalls=0;w.random=()=>{rngCalls++;return .5;};w.tick(1);
const advance=ms=>{while(ms>0){const n=Math.min(250,ms);w.tick(n);ms-=n;}};
advance(3775);let pose=w.natureIdlePose();a(pose&&pose.kind==='double-hop'&&pose.dy<0);a.equal(rngCalls,0);
a.deepEqual(w.save(),original);a.equal(w.pet,pet);a.equal(w.team[0],member);
a.equal(w.natureIdlePose(true),null);a.equal(w.natureIdlePose(false).kind,'double-hop');
// Read-only eligibility check cancels immediately, not only on next tick.
for(const [k,v]of [['target',{alive:true}],['pendingCast',{index:0}],['petOrder',{x:1}],['autoAttack',true],['travelling',true],['controlledWild',true],['gymBattle',true],['_practice',true]]){
 const prev=w[k];w[k]=v;a.equal(w.natureIdlePose(),null,k);w[k]=prev;
}
member.statuses={sleep:{remaining:1000}};a.equal(w.natureIdlePose(),null);delete member.statuses;
w.beginActorAction(w.pet,{move:'Tackle'},450);a.equal(w.natureIdlePose(),null);w.pet.actionUntil=0;w.actionUntil=0;
w.markHurt(w.pet);a.equal(w.natureIdlePose(),null);w.pet.hurtUntil=0;
w.pet.x++;a.equal(w.natureIdlePose(),null);w.pet.x--;w.player.x++;a.equal(w.natureIdlePose(),null);w.player.x--;
w.updateNatureIdle(true);a.equal(w.natureIdlePose(),null);w.updateNatureIdle(false);a.equal(w.natureIdlePose(),null);advance(3775);a(w.natureIdlePose()?.dy<0);
w.toggleSummon();a.equal(w.natureIdlePose(),null);w.toggleSummon();a.equal(w.natureIdlePose(),null);
a(!JSON.stringify(w.save()).includes('_natureIdle'));a.equal(w.save().version,1);
console.log('PASS NATURE_IDLE 25 profiles, bounded cosmetic offsets, deterministic clock, no RNG/save/position mutation, immediate order/combat/status/movement/recall guards');
