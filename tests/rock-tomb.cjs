'use strict';
const a=require('node:assert/strict');
require('../src/core.js');require('../src/combat.js');require('../src/content.js');require('../src/balance.js');require('../src/source-traits.js');require('../src/lan-duel-movement.js');require('../src/lan-direct-combat.js');require('../src/arena-source-fx.js');require('../src/offline-trainer.js');
const B=BBTKBalance,C=BBTKLANDirectCombat,profile=BBTKCombat.profile,W=BBTKCore.World.prototype;
const raw={move:'Rock Tomb',type:'rock',lvl:1,distance:4,cd:12,target:false,originalRule:{sourcePower:[10],mechanics:[]}};
const large={id:1,key:'large',name:'Large',type1:'normal',type2:'none',hp:65,atk:140,def:50,spatk:50,spdef:50,speed:60,moves:[raw]},small={...large,id:2,key:'small',name:'Small',atk:40,spatk:180},mid={...large,id:3,key:'mid',name:'Mid',atk:100},catalog={large,small,mid};
const sizes={skillGeometryVersion:1,species:{1:{baseSpeed:60,weightKg:300},2:{baseSpeed:60,weightKg:6},3:{baseSpeed:60,weightKg:80}},humanSpeedReference:60},m={sizeScale:1,nature:'hardy',boost:0,shinyPower:0},p={x:5,y:5,z:0};
const move=profile(large).active[0],rule=C.stormSpec(move);
a.equal(B.moveDamageClass(move).effective,'physical');a.equal(B.specialDamage(move),false);a.deepEqual(rule,{kind:'storm-area',art:172,impact:172,projectile:7,helper:null});
a.equal(B.rockTombGeometry({...move,balance:{...move.balance,status:'slow'}}),null);
a.equal(B.rockTombGeometry({...move,_sourceSpec:{...B.sourceSpec(move),projectile:8}}),null);
for(const [s,t,n]of [[small,'compact',48],[mid,'standard',68],[large,'wide',80]]){
 const q=B.rockTombGeometry(move,s,m,sizes);a.equal(q.tier,t);a.equal(B.reviewedStormCells(move,p,t).length,n);
 a.equal(B.reviewedStormArtPlan(move,p,t,()=>0).length,n*2);
 a(B.reviewedStormArtPlan(move,p,t,()=>0).every(q=>q.effect===172&&q.projectile===7));
 a.equal(B.rockTombGeometry(move,{...s,spatk:s.spatk*10},m,sizes).tier,t);
}
a(B.rockTombGeometry(move,mid,{...m,nature:'adamant',sizeScale:1.1},sizes).scale>B.rockTombGeometry(move,mid,{...m,nature:'modest',sizeScale:.9},sizes).scale);
const match=(key='large')=>{
 const side=role=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:profile(catalog[key]).active.map(m=>m.index),passiveMoves:[],hp:100,recharge:{},statuses:{}}))});
 return {schema:1,room:'b'.repeat(32),digest:'a'.repeat(64),host:side('host'),guest:side('guest')};
};
const arena={rows:Array(15).fill('.'.repeat(15)),host:{x:5,y:5},guest:{x:9,y:9}};
const make=(v=match())=>C.createSkillDuel({match:v,arena,catalog,pokemonSizes:sizes,profile});
const submit=(e,role,type,args)=>{const f=e.snapshot();a.equal(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args}),'queued');};
const tiny=make(match('small'));submit(tiny,'host','cast',{slot:0});a.equal(tiny.advance()[0].reason,'outside-area');
const e=make(),peer=make(),fx=BBTKArenaSourceFX.createStormFX(arena.rows),other=BBTKArenaSourceFX.createStormFX(arena.rows),moveFor=(key,index)=>profile(catalog[key]).active.find(x=>x.index===index);
for(const q of [e,peer])for(const role of ['host','guest'])submit(q,role,'cast',{slot:0});
let max=0,magic=0,shots=0,total={host:0,guest:0},firstHit=Infinity;
for(let i=0;i<40;i++){
 const r=e.advance(),r2=peer.advance(),f=e.snapshot();a.deepEqual(r,r2);a.deepEqual(f,peer.snapshot());
 const wire={v:5,room:match().room,seq:i+1,type:'movement-frame',payload:{setup:'c'.repeat(64),commands:{host:null,guest:null},frame:f,results:r}};
 max=Math.max(max,JSON.stringify(wire).length);a(max<8192);
 const q=fx.update(f,r,moveFor),q2=other.update(f,r2,moveFor);a.deepEqual(q,q2);a(q.magic.every(x=>x.id===172)&&q.projectiles.every(x=>x.id===7));
 magic+=q.magic.length;shots+=q.projectiles.length;
 for(const hit of r.filter(x=>x.type==='area-phase')){a(hit.magic.every(x=>x.id===172));total[hit.role]+=hit.damage;if(hit.damage>0)firstHit=Math.min(firstHit,f.clockMs);}
 a.deepEqual(f.host.team[0].statuses,{});a.deepEqual(f.guest.team[0].statuses,{});
 if(f.clockMs<=450)a.equal(f.guest.hp,100);
}
const budget=C.directAmount(match().host.team[0],match().guest.team[0],catalog,move);
a.equal(Math.round(total.host*1000),Math.round(budget*1000));a.equal(Math.round(total.guest*1000),Math.round(budget*1000));a(magic>0&&magic===shots&&firstHit>=500);
const ai=BBTKOfflineTrainer.create({catalog,profile,arena,kit:match().guest.team.map(m=>C.describeCombatKit(catalog[m.key],{profile})),pokemonSizes:sizes,team:match().guest.team});
a.deepEqual(ai.choose(make().snapshot()),{type:'cast',slot:0});
// Actual PvE source timeline: same frozen mask, no additional damage,
// no freeze/slow borrowed from the ice adapter.
const pet={x:5,y:5,z:7},member={...m,hp:100},target={x:9,y:9,z:7,name:'mid',alive:true,hp:100},world=Object.create(W),effects=[],damage=[];
Object.assign(world,{data:{pokemonSizes:sizes},team:[member],active:0,pet,player:{x:5,y:6,z:7,hp:100},form:()=>large,catalog,wild:[target],summoned:true,clock:0,random:()=>0,storyState:()=>({}),safe:()=>false,travelState:()=>null,lineOfSight:()=>true,isShiny:()=>false,sourceTraitValue:()=>0,dittoCombatStat:(k,v)=>v,sequenceEffect:(id)=>{effects.push(id);return id;},effects:[],nativeProjectile:()=>{},balancedMoveAmount:()=>38,actorStatuses:()=>({}),hitBalancedMove:(move,t,primary,amount)=>{damage.push(amount);t.hp-=amount;}});
a(world.sourceCastPosition(move,pet,target));a(world.startTimedMove(move,pet,target));a.equal(world._timedMoves[0].rockTombTier,'wide');world.clock=400;world.advanceTimedMoves();a.equal(target.hp,100);world.clock=900;world.advanceTimedMoves();a.equal(target.hp,62);a.equal(damage.length,2);a(effects.every(id=>id===172));
console.log('PASS ROCK_TOMB '+JSON.stringify({masks:[48,68,80],physical:true,pve:true,twoPeers:true,teams:'6v6',maxPacket:max,magic,shots,firstHit,budget,ai:true,noExtraStatus:true}));
