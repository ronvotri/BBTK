'use strict';
const a=require('node:assert/strict');
require('../src/core.js');require('../src/combat.js');require('../src/content.js');require('../src/balance.js');require('../src/source-traits.js');require('../src/lan-duel-movement.js');require('../src/lan-direct-combat.js');require('../src/arena-source-fx.js');require('../src/offline-trainer.js');
const B=BBTKBalance,C=BBTKLANDirectCombat,profile=BBTKCombat.profile,W=BBTKCore.World.prototype;
const raw={move:'Ancient Power',type:'rock',lvl:1,distance:4,cd:12,target:false,originalRule:{sourcePower:[10],mechanics:[]}};
const large={id:1,key:'strong',name:'Strong',type1:'normal',type2:'none',hp:65,atk:30,def:50,spatk:180,spdef:50,speed:60,moves:[raw]},small={...large,id:2,key:'small',name:'Small',atk:180,spatk:40},mid={...large,id:3,key:'mid',name:'Mid',spatk:100},catalog={strong:large,small,mid};
const sizes={skillGeometryVersion:1,species:{1:{baseSpeed:60,weightKg:6},2:{baseSpeed:60,weightKg:400},3:{baseSpeed:60,weightKg:80}},humanSpeedReference:60},m={sizeScale:1,nature:'hardy',boost:0,shinyPower:0},p={x:8,y:8,z:0};
const move=profile(large).active[0];
a.equal(B.moveDamageClass(move).effective,'special');a.equal(C.fixedAreaSpec(move).kind,'timed-area');
a.equal(B.ancientPowerGeometry({...move,balance:{...move.balance,status:'slow'}}),null);
a.equal(B.ancientPowerGeometry({...move,_sourceSpec:{timed:{...B.sourceSpec(move).timed,count:7}}}),null);
for(const [s,t,width]of [[small,'compact',1],[mid,'standard',3],[large,'wide',5]]){
 const q=B.ancientPowerGeometry(move,s,m,sizes);a.equal(q.tier,t);a.equal(q.width,width);a.equal(q.length,6);
 a.equal(B.ancientPowerGeometry(move,{...s,atk:999},{...m,sizeScale:.9},sizes).scale,q.scale);
 a.equal(B.ancientPowerGeometry(move,s,m,{...sizes,skillGeometryVersion:0}).tier,'standard');
 for(const [dir,[dx,dy]]of [[0,-1],[1,0],[0,1],[-1,0]].entries()){
  const origin={...p,dir},plan=B.ancientPowerPlan(move,origin,null,t),damage=plan.filter(x=>x.kind!=='flash'),flashes=plan.filter(x=>x.kind==='flash');
  a.equal(damage.length,width*6);a.equal(flashes.length,6);a.equal(new Set(damage.map(x=>x.x+','+x.y)).size,width*6);
  for(let i=0;i<6;i++){
   const cells=damage.filter(x=>x.delay===i*200);a.equal(cells.length,width);
   for(const x of cells){a.equal((x.x-p.x)*dx+(x.y-p.y)*dy,i+1);a(Math.abs((x.x-p.x)*dy-(x.y-p.y)*dx)<=Math.floor(width/2));a.equal(x.effect,134);a.equal(x.impact,172);}
   a(flashes.some(x=>x.delay===i*200&&x.effect===32&&x.x===p.x+(i+1)*dx&&x.y===p.y+(i+1)*dy));
  }
  a.deepEqual(C.fixedAreaPlan(move,origin,null,{species:s,member:m,sizes}),plan);
  if(t==='standard')a.deepEqual(plan,B.sourceTimedPlan(move,origin));
 }
}
a(B.ancientPowerGeometry(move,mid,{...m,nature:'modest',shinyPower:30},sizes).scale>B.ancientPowerGeometry(move,mid,{...m,nature:'adamant'},sizes).scale);
a.equal(B.ancientPowerGeometry({...move,_sourceRelayOwner:{}},large,m,sizes).tier,'standard');
const match=(key='strong')=>{
 const side=role=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:profile(catalog[key]).active.map(m=>m.index),passiveMoves:[],hp:100,recharge:{},statuses:{}}))});
 return {schema:1,room:'b'.repeat(32),digest:'a'.repeat(64),host:side('host'),guest:side('guest')};
};
const arena={rows:Array(18).fill('.'.repeat(18)),host:{x:7,y:7},guest:{x:10,y:9}};
const make=(v=match(),field=arena)=>C.createSkillDuel({match:v,arena:field,catalog,pokemonSizes:sizes,profile});
const submit=(e,role,type,args)=>{const f=e.snapshot(),v={digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args};a.equal(e.submit(role,v),'queued');return v;};
for(const key of ['small','mid']){const e=make(match(key));submit(e,'host','cast',{slot:0});a.equal(e.advance()[0].reason,'outside-area');}
const e=make(),peer=make(),commands={host:submit(e,'host','cast',{slot:0}),guest:submit(e,'guest','cast',{slot:0})};for(const role of ['host','guest'])submit(peer,role,'cast',{slot:0});
let max=0,total={host:0,guest:0},count={host:0,guest:0},magic134=0,magic32=0;
for(let i=0;i<30;i++){
 const r=e.advance(),r2=peer.advance(),f=e.snapshot();a.deepEqual(r,r2);a.deepEqual(f,peer.snapshot());
 if(i===0){a.equal(f.host.timeline.widthTier,'wide');a(!Object.hasOwn(f.host.timeline,'pulses'));}
 const packet={v:5,room:match().room,seq:i+1,type:'movement-frame',payload:{setup:'c'.repeat(64),commands:i===0?commands:{host:null,guest:null},frame:f,results:r}};
 max=Math.max(max,JSON.stringify(packet).length);a(max<8192);
 for(const hit of r.filter(x=>x.type==='area-phase')){total[hit.role]+=hit.damage;count[hit.role]+=Number(hit.damage>0);magic134+=hit.magic.filter(x=>x.id===134).length;magic32+=hit.magic.filter(x=>x.id===32).length;}
 if(f.clockMs<450)a.equal(f.guest.hp,100);
}
const budget=C.directAmount(match().host.team[0],match().guest.team[0],catalog,move);
a.equal(total.host,budget);a.equal(total.guest,budget);a.equal(count.host,1);a.equal(count.guest,1);a.equal(magic134,60);a.equal(magic32,12);a.equal(e.snapshot().host.timeline,null);
const swap=make();submit(swap,'host','cast',{slot:0});swap.advance();submit(swap,'guest','switch',{slot:1});swap.advance();for(let i=0;i<25;i++)swap.advance();a.equal(swap.snapshot().guest.hp,100);a.equal(swap.snapshot().host.timeline,null);
const ai=BBTKOfflineTrainer.create({catalog,profile,arena,kit:match().guest.team.map(m=>C.describeCombatKit(catalog[m.key],{profile})),pokemonSizes:sizes,team:match().guest.team});a.deepEqual(ai.choose(make().snapshot()),{type:'cast',slot:0});
// Frozen PvE footprint, one hit, exact per-cell art. Body size / form
// stat changes after the launch cannot expand or contract the wave.
const pet={x:7,y:7,z:7,dir:1},member={...m,hp:100},target={x:10,y:9,z:7,name:'mid',alive:true,hp:100},world=Object.create(W),effects=[],damage=[];
Object.assign(world,{data:{pokemonSizes:sizes},team:[member],active:0,pet,player:{x:7,y:8,z:7,hp:100},form:()=>large,catalog,wild:[target],summoned:true,clock:0,random:()=>0,storyState:()=>({}),safe:()=>false,travelState:()=>null,lineOfSight:()=>true,isShiny:()=>false,sourceTraitValue:()=>0,dittoCombatStat:(k,v)=>v,sequenceEffect:id=>{effects.push(id);return id;},effects:[],balancedMoveAmount:()=>38,actorStatuses:()=>({}),hitBalancedMove:(move,t)=>{damage.push(38);t.hp-=38;}});
a(world.sourceCastPosition(move,pet,target));a(world.startTimedMove(move,pet,target));a.equal(world._timedMoves[0].ancientPowerTier,'wide');a.equal(target.hp,100);world.form=()=>({...large,spatk:1});world.clock=399;world.advanceTimedMoves();a.equal(target.hp,100);world.clock=1000;world.advanceTimedMoves();a.equal(target.hp,62);a.equal(damage.length,1);a.equal(effects.filter(id=>id===134).length,30);a.equal(effects.filter(id=>id===32).length,6);a.equal(effects.filter(id=>id===172).length,1);
console.log('PASS ANCIENT_POWER_WIDTH '+JSON.stringify({widths:[1,3,5],cells:[6,18,30],directions:4,sourceFlash:true,oneHit:true,pve:true,twoPeers:true,teams:'6v6',maxPacket:max,budget,ai:true,swap:true}));
