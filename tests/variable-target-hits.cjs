'use strict';
const a=require('node:assert/strict');
for(const f of ['core','combat','content','balance','source-traits','lan-duel-movement','lan-direct-combat','offline-trainer','arena-source-fx','lan-visual'])require('../src/'+f+'.js');
const B=BBTKBalance,C=BBTKLANDirectCombat,profile=BBTKCombat.profile;
const species=(id,key,type,skill)=>({id,key,name:key,type1:type,type2:'none',hp:100,atk:45,def:100,spatk:30,spdef:100,speed:60,moves:[{move:skill,type,lvl:1,distance:4,cd:55,target:true,originalRule:{sourcePower:[4],mechanics:[]}}]});
const catalog={cubone:species(104,'cubone','ground','Bone Rush'),spearow:species(21,'spearow','normal','Fury Attack')};
// The source Lua target element is Normal even if XML imported another
// element or labeled the same target spell as area. Keep source metadata.
for(const [type,target]of [['flying',true],['normal',false],['flying',false]]){
 const fixture=species(21,'spearow',type,'Fury Attack');fixture.moves[0].target=target;const m=profile(fixture).active[0];a.equal(fixture.moves[0].type,type);a.equal(fixture.moves[0].target,target);a.equal(m.type,'normal');a.equal(m.balance.aoe,false);a.equal(B.moveDamageClass(m).effective,'physical');a.equal(C.multiHitSpec(m)?.multi,'fury');
}
const grid={rows:Array(12).fill('.'.repeat(12)),host:{x:3,y:5},guest:{x:5,y:5}};
const match=(key,digest)=>{const side=role=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:profile(catalog[key]).active.map(m=>m.index),passiveMoves:[],hp:100,recharge:{},statuses:{}}))});return {schema:1,room:'b'.repeat(32),digest,host:side('host'),guest:side('guest')};};
const send=(e,role,type,args)=>{const f=e.snapshot();a.equal(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args}),'queued');};
for(const key of Object.keys(catalog)){
 const m=profile(catalog[key]).active[0],bone=key==='cubone',counts=new Set();
 a.equal(B.moveDamageClass(m).effective,'physical');a.equal(C.multiHitSpec(m)?.multi,bone?'bone':'fury');a.equal(C.multiHitSpec({...m,type:'fire'}),null);a.equal(C.multiHitEvents(m,{}, {},6),null);
 for(let n=0;n<128&&counts.size<4;n++){
  const digest=n.toString(16).padStart(64,'0'),mt=match(key,digest),count=C.multiHitCount(digest,'host:0',m.index,50);if(counts.has(count))continue;counts.add(count);
  const make=(arena=grid)=>C.createSkillDuel({match:mt,arena,catalog,profile}),e=make(),peer=make(),fx=BBTKArenaSourceFX.createSequenceFX(),peerFX=BBTKArenaSourceFX.createSequenceFX(),v=BBTKLANVisual.create(),moveFor=()=>m;for(const q of [e,peer])send(q,'host','cast',{slot:0});
  const expected=C.multiHitEvents(m,{x:3,y:5,z:0},{x:5,y:5,z:0},count),weights=expected.filter(p=>p.kind==='hit').map(p=>p.weight),budget=C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m),parts=B.splitDamageBudget(Math.round(budget*1000),weights);let hits=[],magic=[],shots=[];
  for(let i=0;i<32;i++){
   const r=e.advance(),rr=peer.advance(),f=e.snapshot();a.deepEqual(r,rr);a.deepEqual(f,peer.snapshot());a(JSON.stringify({frame:f,results:r}).length<8192);
   const plan=fx.update(f,r,moveFor);a.deepEqual(plan,peerFX.update(peer.snapshot(),rr,moveFor));a(!fx.update(f,r,moveFor).magic.length);
   const pose=v.update(f,r,moveFor).host;if(i===0)a.equal(r.find(q=>q.type==='cast').multiCount,count);
   const h=r.find(q=>q.type==='impact'&&q.role==='host');if(h){a(h.accepted);hits.push([f.clockMs,Math.round(h.damage*1000)]);}
   magic.push(...plan.magic.map(p=>[f.clockMs,p.id]));shots.push(...plan.projectiles.map(p=>[f.clockMs,p.id]));
   a.equal(pose.hitCount,!bone&&f.clockMs<850?count:0);a.equal(f.host.x,3);a.equal(f.host.y,5);
  }
  a.deepEqual(hits,parts.map((x,i)=>[50+i*(bone?300:150),x]));a.equal(parts.reduce((x,y)=>x+y,0),Math.round(budget*1000));
  a.deepEqual(magic,bone?Array.from({length:count},(_,i)=>[50+i*300,155]):[[50,count%2===0?120:121],...(count===4?[[250,120]]:[])]);
  a.deepEqual(shots,bone?Array.from({length:count},(_,i)=>[50+i*300,5]):Array.from({length:count-1},(_,i)=>[200+i*150,12]));
  a.equal(e.snapshot().host.timeline,null);
  const swap=make();send(swap,'host','cast',{slot:0});swap.advance();send(swap,'guest','switch',{slot:1});swap.advance();for(let i=0;i<30;i++)a(!swap.advance().some(q=>q.type==='impact'));a.equal(swap.snapshot().guest.hp,100);
  const far=make({...grid,guest:{x:9,y:5}});send(far,'host','cast',{slot:0});a.equal(far.advance().find(q=>q.type==='cast').reason,'out-of-range');
  const ai=BBTKOfflineTrainer.create({catalog,profile,arena:grid,kit:mt.guest.team.map(q=>C.describeCombatKit(catalog[q.key],{profile})),team:mt.guest.team});a.deepEqual(ai.choose(make().snapshot()),{type:'cast',slot:0});
 }
 a.deepEqual([...counts].sort(),[2,3,4,5]);
}
console.log('PASS VARIABLE_TARGET_HITS all eight count branches, exact weights/timing/source projectile and flash, Fury HITS text model, deterministic bounded peer replay, range/swap/AI');
