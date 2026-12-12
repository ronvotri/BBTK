'use strict';
const a=require('node:assert/strict');
require('../src/core.js');require('../src/combat.js');require('../src/content.js');require('../src/balance.js');require('../src/source-traits.js');require('../src/owned-passives.js');require('../src/lan-duel-movement.js');require('../src/lan-direct-combat.js');require('../src/source-parity.js');
const B=BBTKBalance,C=BBTKLANDirectCombat,baseProfile=BBTKCombat.profile,W=BBTKCore.World.prototype;
const raw={move:'Sludge Wave',type:'poison',lvl:1,distance:4,cd:60,target:false,originalRule:{sourcePower:[10],mechanics:['doFireArea']}};
const strong={id:1,key:'muk',name:'Muk',type1:'poison',type2:'none',hp:65,atk:30,def:50,spatk:180,spdef:50,speed:60,moves:[raw]},small={...strong,id:2,key:'small',name:'Small',spatk:40},mid={...strong,id:3,key:'mid',name:'Mid',spatk:100},normal={...mid,id:4,key:'normal',name:'Normal',type1:'normal'},fire={...normal,key:'fire',name:'Fire',type1:'fire'},catalog={muk:strong,small,mid,normal,fire};
const sizes={skillGeometryVersion:1,species:{1:{baseSpeed:60,weightKg:6},2:{baseSpeed:60,weightKg:400},3:{baseSpeed:60,weightKg:80},4:{baseSpeed:60,weightKg:80}},humanSpeedReference:60},m={sizeScale:1,nature:'hardy',boost:0,shinyPower:0},move=baseProfile(strong).active[0];
a.equal(B.moveDamageClass(move).effective,'special');a.deepEqual(C.fixedAreaSpec(move).waveHelper,{statusKind:'burn',ms:5000,fx:145});
a.equal(B.sludgeWaveGeometry({...move,_sourceSpec:{...B.sourceSpec(move),hitStatuses:[{kind:'poison',seconds:5,chance:1,effect:143}]}}),null);
for(const [s,t,width]of [[small,'compact',1],[mid,'standard',3],[strong,'wide',5]]){
 const q=B.sludgeWaveGeometry(move,s,m,sizes);a.equal(q.tier,t);a.equal(q.width,width);
 for(const [dir,[dx,dy]]of [[0,-1],[1,0],[0,1],[-1,0]].entries()){
  const o={x:8,y:8,z:0,dir},plan=B.sludgeWavePlan(move,o,null,t);a.equal(plan.length,width*6);a(plan.every(p=>p.effect===161&&p.impact===143));
  for(let i=0;i<6;i++){
   const helper=B.sludgeWaveHelperCells(move,o,dir,i*200);a.equal(helper.length,3);
   for(const p of helper){a.equal((p.x-o.x)*dx+(p.y-o.y)*dy,i+1);a(Math.abs((p.x-o.x)*dy-(p.y-o.y)*dx)<=1);}
  }
  if(t==='standard')a.deepEqual(plan,B.sourceTimedPlan(move,o));
 }
}
const profile=s=>({active:[],passive:baseProfile(s).active.map(v=>({...v,passive:true})),reserve:[]}),rules={schema:1,rules:{muk:{sludgewave:{condition:'awake',dispatch:'timed',helper:'poison',chance:100,interval:2000,innerChance:100}}}};
function match(h='muk',g='normal',p=profile){const side=(role,key)=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:p(catalog[key]).active.map(v=>v.index),passiveMoves:p(catalog[key]).passive.map(v=>v.index),hp:100,recharge:{},statuses:{}}))});return {schema:1,room:'b'.repeat(32),digest:'a'.repeat(64),host:side('host',h),guest:side('guest',g)};}
const arena={rows:Array(18).fill('.'.repeat(18)),host:{x:7,y:8},guest:{x:9,y:8}},make=(mt,grid,p=profile,source=rules)=>C.createSkillDuel({match:mt,arena:grid,catalog,pokemonSizes:sizes,profile:p,sourceOwnedPassives:source});
const plan=C.reviewedPassivePlan(strong,profile(strong).passive,rules);a.equal(plan.length,1);a.equal(plan[0].effect.kind,'timed-area');
const reports=[];
for(const [key,dy,expectBurn]of [['normal',0,true],['normal',2,false],['fire',0,false]]){
 const mt=match('muk',key),grid={...arena,guest:{x:10,y:8+dy}},e=make(mt,grid),peer=make(mt,grid);
 let max=0,launches=0,damage=0,burnFX=0,impactFX=0,first=null,dot=0;
 for(let i=0;i<155;i++){
  const r=e.advance(),rr=peer.advance(),f=e.snapshot();a.deepEqual(r,rr);a.deepEqual(f,peer.snapshot());
  const wire={v:5,room:mt.room,seq:i+1,type:'movement-frame',payload:{setup:'c'.repeat(64),commands:{host:null,guest:null},frame:f,results:r}};max=Math.max(max,JSON.stringify(wire).length);a(max<8192);
  for(const x of r){if(x.role==='host'&&x.type==='passive'&&x.accepted)launches++;if(x.role==='host'&&x.type==='area-phase'){damage+=x.damage;burnFX+=x.magic.filter(v=>v.id===145).length;impactFX+=x.magic.filter(v=>v.id===143).length;}if(x.role==='guest'&&x.type==='dot')dot+=x.damage;}
  const status=f.guest.team[0].statuses.burn;if(status){first??=status.until;a.equal(status.until,first);}a(!f.guest.team[0].statuses.poison);
 }
 const amount=C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,plan[0].move);a.equal(launches,1,'one launch');a.equal(damage,amount,'one damage');a.equal(impactFX,1,'impact');a.equal(burnFX,expectBurn?1:0,'burn art');a.equal(dot,expectBurn?10:0,'DOT budget');a.equal(e.snapshot().guest.team[0].statuses.burn,undefined);
 reports.push({key,dy,burnFX,dot,damage,maxPacket:max});
}
// A compact damage strip does not swallow the original fixed helper row.
// Target enters its lateral cell after launch; no damage but a single burn.
const mt=match('small','normal',baseProfile),e=make(mt,{...arena,guest:{x:10,y:8}},baseProfile,{schema:1,rules:{}});
function submit(role,type,args){const f=e.snapshot();a.equal(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args}),'queued');}
submit('host','cast',{slot:0});e.advance();submit('guest','move',{dx:0,dy:1});a(e.advance().some(r=>r.type==='move'&&r.accepted));
let hit=0,burn=0;for(let i=0;i<24;i++)for(const r of e.advance())if(r.role==='host'&&r.type==='area-phase'){hit+=r.damage;burn+=r.magic.filter(p=>p.id===145).length;}
a.equal(hit,0);a.equal(burn,1);
// Exercise the actual PvE helper and source pulse wrapper, not a duplicate
// formula. The wide outer cell damages but does not receive Burn.
const pet={x:7,y:8,z:7,dir:1},member={...m,hp:100},inner={x:10,y:9,z:7,name:'normal',alive:true,hp:100,maxHp:100},outer={...inner,x:10,y:10,statuses:{}},world=Object.create(W),effects=[],damages=[];
Object.assign(world,{data:{pokemonSizes:sizes},team:[member],active:0,pet,player:{x:7,y:7,z:7,hp:100},form:()=>strong,catalog,wild:[inner,outer],target:inner,summoned:true,clock:0,random:()=>0,storyState:()=>({}),safe:()=>false,travelState:()=>null,lineOfSight:()=>true,isShiny:()=>false,sourceTraitValue:()=>0,dittoCombatStat:(k,v)=>v,sourceBuffValue:()=>0,sequenceEffect:id=>{effects.push(id);return id;},effects:[],balancedMoveAmount:()=>38,hitBalancedMove:(mv,t)=>{damages.push(t);t.hp-=38;}});
a(world.startTimedMove(move,pet,inner));a.equal(world._timedMoves[0].sludgeWaveTier,'wide');world.clock=1000;world.advanceTimedMoves();
a.equal(damages.length,2);a.equal(inner.statuses.burn.remaining,5000);a.equal(inner.statuses.burn.dotBudget,10);a.equal(outer.statuses.burn,undefined);a.equal(effects.filter(x=>x===145).length,1);
console.log('PASS SLUDGE_WAVE '+JSON.stringify({reports,widths:[1,3,5],fixedHelper:3,compactStatusOnly:true,pve:true,fourDirections:true,oneBurn:true,noPoison:true}));
