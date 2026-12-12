'use strict';
const a=require('node:assert/strict');
require('../src/core.js');require('../src/combat.js');require('../src/content.js');require('../src/balance.js');
const B=BBTKBalance,W=BBTKCore.World.prototype,move={move:'Blizzard',type:'ice',kind:'damage',distance:4,originalRule:{sourcePower:[10],mechanics:[]},balance:{power:10}};
const sizes={skillGeometryVersion:1,species:{1:{weightKg:6},2:{weightKg:80},3:{weightKg:400}}};
const low={id:1,key:'low',name:'Low',spatk:50,atk:100},mid={id:2,key:'mid',name:'Mid',spatk:100,atk:100},high={id:3,key:'high',name:'High',spatk:180,atk:100};
const m={sizeScale:1,nature:'hardy',boost:0,shinyPower:0},p={x:10,y:10,z:7};
const spec=B.sourceSpec(move);a.deepEqual(spec.hitStatuses,[{kind:'freeze',seconds:7,chance:.2,effect:142}]);
const cells=t=>B.blizzardCells(move,p,t);
for(const [s,t,n]of [[low,'compact',48],[mid,'standard',68],[high,'wide',80]]){
 const g=B.blizzardGeometry(move,s,m,sizes);a.equal(g.tier,t);a.equal(cells(t).length,n);
 a.equal(B.blizzardGeometry(move,s,m,{...sizes,skillGeometryVersion:0}).tier,'standard');
 a(cells(t).every(q=>Math.max(Math.abs(q.x-p.x),Math.abs(q.y-p.y))<=4));
 const art=B.stormArtPlan(p,spec,()=>0,g.matrix);a.equal(art.length,n*2);a(art.every(q=>q.projectile===8&&q.effect===170&&cells(t).some(c=>c.x===q.x&&c.y===q.y)));
}
const keys=t=>new Set(cells(t).map(x=>x.x+','+x.y));
for(const [x,y]of [['compact','standard'],['standard','wide']])for(const c of keys(x))a(keys(y).has(c));
a.equal(B.blizzardGeometry(move,{...mid,id:1,atk:1},{...m,sizeScale:.9},sizes).scale,B.blizzardGeometry(move,{...mid,id:3,atk:250},{...m,sizeScale:1.1},sizes).scale);
a(B.blizzardGeometry(move,mid,{...m,nature:'modest'},sizes).scale>B.blizzardGeometry(move,mid,{...m,nature:'adamant'},sizes).scale);
a(B.blizzardGeometry(move,mid,{...m,shinyPower:30},sizes).scale>B.blizzardGeometry(move,mid,m,sizes).scale);
a.equal(B.blizzardGeometry({...move,_sourceRelayOwner:{}},high,m,sizes).tier,'standard');
a.deepEqual(B.stormHitSchedule(p,{x:11,y:10,z:7},()=>0),[403,505]);
const make=(owner,targetPoint)=>{
 const pet={...p},member={...m,hp:100},target={...targetPoint,name:'mid',alive:true,hp:100},world=Object.create(W),fx=[],shots=[],damage=[];
 Object.assign(world,{data:{pokemonSizes:sizes},team:[member],active:0,pet,player:{x:10,y:11,z:7,hp:100},form:()=>owner,catalog:{mid},wild:[target],summoned:true,clock:0,random:()=>0,storyState:()=>({}),safe:()=>false,travelState:()=>null,lineOfSight:()=>true,isShiny:()=>false,sourceTraitValue:()=>0,dittoCombatStat:(k,v)=>v,sequenceEffect:(id,q)=>{fx.push({id,x:q.x,y:q.y});return id;},effects:[],nativeProjectile:(id,from,to,context,born)=>shots.push({id,from,to,born}),balancedMoveAmount:()=>38,actorStatuses:()=>({}),hitBalancedMove:(m,t,primary,amount,rollStatus)=>{t.hp-=amount;damage.push({amount,rollStatus,at:world.clock});}});
 return {world,member,target,fx,shots,damage};
};
const edge={x:14,y:14,z:7};
for(const [owner,expected]of [[low,false],[mid,false],[high,true]]){
 const q=make(owner,edge);a.equal(q.world.sourceCastPosition(move,q.world.pet,q.target),expected);
}
const q=make(high,edge),w=q.world;
a(w.startTimedMove(move,w.pet,q.target));a.equal(w._timedMoves[0].blizzardTier,'wide');a.equal(q.shots.length,160);a.equal(q.target.hp,100);
w.clock=399;w.advanceTimedMoves();a.equal(q.target.hp,100);
w.clock=400;w.advanceTimedMoves();a.equal(q.target.hp,100);
a(w._timedMoves[0].pulses.some(p=>p.kind==='stormHit'&&p.target===q.target));
w.form=()=>({...high,spatk:1}); // retain the same form identity
w.clock=900;w.advanceTimedMoves();a.equal(q.target.hp,62);a.equal(q.damage.length,2);a.equal(q.damage.filter(p=>p.rollStatus).length,1);
a.equal(q.fx.filter(p=>p.id===170).length,160);a.equal(q.fx.filter(p=>p.id===169).length,2);a.equal(w._timedMoves.length,0);
const dodged=make(high,edge);dodged.world.startTimedMove(move,dodged.world.pet,dodged.target);dodged.world.clock=400;dodged.world.advanceTimedMoves();dodged.target.alive=false;const replacement={...dodged.target,alive:true,hp:100};dodged.world.wild=[replacement];dodged.world.clock=900;dodged.world.advanceTimedMoves();a.equal(replacement.hp,100);a.equal(dodged.damage.length,0);
console.log('PASS BLIZZARD_GEOMETRY 48/68/80 cells, SpATK only, nested masks, exact source art and hit timing, no pre-acquisition damage, one total budget, no retarget');
