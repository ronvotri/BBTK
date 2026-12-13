'use strict';
const a=require('node:assert/strict');
for(const f of ['core','combat','content','balance','source-traits','lan-duel-movement','lan-direct-combat','offline-trainer','arena-source-fx','lan-visual'])require('../src/'+f+'.js');
const B=BBTKBalance,C=BBTKLANDirectCombat,profile=BBTKCombat.profile;
const species=(id,key,type,skill)=>({id,key,name:key,type1:type,type2:'none',hp:100,atk:45,def:100,spatk:30,spdef:100,speed:60,moves:[{move:skill,type,lvl:1,distance:6,cd:55,target:true,originalRule:{sourcePower:[7],mechanics:[]}}]});
const catalog={arcanine:species(59,'arcanine','normal','Extreme Speed'),marowak:species(105,'marowak','ground','Bonemerang')};
const grid={rows:Array(12).fill('.'.repeat(12)),host:{x:3,y:5},guest:{x:7,y:5}};
const match=key=>{const side=role=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:profile(catalog[key]).active.map(m=>m.index),passiveMoves:[],hp:100,recharge:{},statuses:{}}))});return {schema:1,room:'b'.repeat(32),digest:'a'.repeat(64),host:side('host'),guest:side('guest')};};
const send=(e,role,type,args)=>{const f=e.snapshot();a.equal(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args}),'queued');};
for(const [key,moveName,times,magicId,shotId]of [['arcanine','Extreme Speed',[50],153,20],['marowak','Bonemerang',[150,650],155,5]]){
 const extreme=key==='arcanine',m=profile(catalog[key]).active[0],spec=extreme?C.extremeSpeedSpec:C.bonemerangSpec,mt=match(key),make=(arena=grid)=>C.createSkillDuel({match:mt,arena,catalog,profile}),amount=(d)=>C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m,extreme?{distance:d}:{});
 a.equal(m.move,moveName);a.equal(B.moveDamageClass(m).effective,'physical');a.equal(spec(m)?.kind,'sequence');a.equal(spec({...m,type:'fighting'}),null);a.equal(spec({...m,_sourceSpec:{...B.sourceSpec(m),projectile:999}}),null);
 if(extreme)a(amount(4)>amount(1));
 const e=make(),peer=make(),fx=BBTKArenaSourceFX.createSequenceFX(),peerFx=BBTKArenaSourceFX.createSequenceFX(),v=BBTKLANVisual.create(),moveFor=()=>m;for(const q of [e,peer])send(q,'host','cast',{slot:0});
 let total=0,damageAt=[],land=0,magic=0,shots=0;
 for(let i=0;i<18;i++){
  const r=e.advance(),rr=peer.advance(),f=e.snapshot();a.deepEqual(r,rr);a.deepEqual(f,peer.snapshot());a(JSON.stringify({frame:f,results:r}).length<8192);
  const plan=fx.update(f,r,moveFor);a.deepEqual(plan,peerFx.update(peer.snapshot(),rr,moveFor));a(!fx.update(f,r,moveFor).magic.length);
  const pose=v.update(f,r,moveFor).host;const hit=r.find(q=>q.role==='host'&&q.type==='impact'),dash=r.find(q=>q.role==='host'&&q.type==='dash');
  if(hit){a(hit.accepted);damageAt.push(f.clockMs);total+=hit.damage;a.equal(plan.magic.length,1);a.equal(plan.projectiles.length,1);a.equal(plan.magic[0].id,magicId);a.equal(plan.projectiles[0].id,shotId);a.deepEqual(plan.projectiles[0].from,{x:3,y:5,z:0});a.deepEqual(plan.projectiles[0].to,{x:7,y:5,z:0});magic++;shots++;}
  else{a.equal(plan.magic.length,0);a.equal(plan.projectiles.length,0);}
  if(dash){a(extreme);a(dash.accepted);a.equal(f.clockMs,350);a.equal(dash.damage,0);a.deepEqual(dash.landing,{x:6,y:5});land++;}
  a.equal(pose.invisible,extreme&&f.clockMs===50?true:undefined);a.equal(f.host.x,extreme&&f.clockMs>=350?6:3);a.equal(f.host.y,5);
 }
 a.deepEqual(damageAt,times);a.equal(Math.round(total*1000),Math.round(amount(4)*1000));a.equal(land,extreme?1:0);a.equal(magic,times.length);a.equal(shots,times.length);a.equal(e.snapshot().host.timeline,null);
 const swap=make();send(swap,'host','cast',{slot:0});swap.advance();send(swap,'guest','switch',{slot:1});swap.advance();for(let i=0;i<18;i++)a(!swap.advance().some(q=>q.type==='impact'||q.type==='dash'));a.equal(swap.snapshot().guest.hp,100);a.equal(swap.snapshot().host.x,3);
 const wall=make({...grid,rows:grid.rows.map((r,i)=>i===5?r.slice(0,5)+'#'+r.slice(6):r)});send(wall,'host','cast',{slot:0});a.equal(wall.advance().find(q=>q.type==='cast').reason,'line-of-sight');
 const ai=BBTKOfflineTrainer.create({catalog,profile,arena:grid,kit:mt.guest.team.map(q=>C.describeCombatKit(catalog[q.key],{profile})),team:mt.guest.team});a.deepEqual(ai.choose(make().snapshot()),{type:'cast',slot:0});
}
console.log('PASS EXTREME_BONEMERANG source 20/153 and 5/155, 300ms safe displacement, 100/600ms two-hit budget, 50ms invisibility, identity/LOS, two peers and AI');
