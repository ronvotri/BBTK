'use strict';
const a=require('node:assert/strict');
for(const f of ['core','combat','content','balance','source-traits','lan-duel-movement','lan-direct-combat','offline-trainer','arena-source-fx'])require('../src/'+f+'.js');
const B=BBTKBalance,C=BBTKLANDirectCombat,profile=BBTKCombat.profile;
const species=(id,key,type,skill)=>({id,key,name:key,type1:type,type2:'none',hp:100,atk:45,def:100,spatk:30,spdef:100,speed:60,moves:[{move:skill,type:'normal',lvl:1,distance:4,cd:55,target:true,originalRule:{sourcePower:[4],mechanics:[]}}]});
const catalog={ekans:species(23,'ekans','normal','Wrap'),onix:species(95,'onix','normal','Bind'),ghost:species(92,'ghost','ghost','Wrap')};
const grid={rows:Array(12).fill('.'.repeat(12)),host:{x:3,y:5},guest:{x:5,y:5}};
const match=(key,digest,guest=key)=>{const side=(role,key)=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:profile(catalog[key]).active.map(m=>m.index),passiveMoves:[],hp:100,recharge:{},statuses:{}}))});return {schema:1,room:'b'.repeat(32),digest,host:side('host',key),guest:side('guest',guest)};};
const send=(e,role,type,args)=>{const f=e.snapshot();a.equal(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args}),'queued');};
for(const [key,min,max]of [['ekans',4,8],['onix',3,6]]){
 const m=profile(catalog[key]).active[0],counts=new Set();
 a.equal(B.moveDamageClass(m).effective,'physical');a.equal(C.grappleSpec(m)?.min,min);a.equal(C.grappleSpec(m)?.max,max);a.equal(C.grappleSpec({...m,type:'fire'}),null);a.equal(C.grappleSpec({...m,_sourceSpec:{...B.sourceSpec(m),rootEach:false}}),null);
 for(let n=0;n<128&&counts.size<max-min+1;n++){
  const digest=n.toString(16).padStart(64,'0'),mt=match(key,digest),count=C.grappleCount(m,digest,'host:0',m.index,50);if(counts.has(count))continue;counts.add(count);
  const make=(arena=grid,match=mt)=>C.createSkillDuel({match,arena,catalog,profile}),e=make(),peer=make(),fx=BBTKArenaSourceFX.createSequenceFX(),peerFX=BBTKArenaSourceFX.createSequenceFX(),moveFor=()=>m;for(const q of [e,peer])send(q,'host','cast',{slot:0});
  const budget=C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m),parts=B.splitDamageBudget(Math.round(budget*1000),Array(count).fill(key==='ekans'?3:4));let hits=[],magic=[],last=0;
  for(let i=0;i<(count*800+1100)/50;i++){
   if(i===17)for(const q of [e,peer])send(q,'guest','move',{dx:1,dy:0});
   const r=e.advance(),rr=peer.advance(),f=e.snapshot();a.deepEqual(r,rr);a.deepEqual(f,peer.snapshot());a(JSON.stringify({frame:f,results:r}).length<8192);
   const plan=fx.update(f,r,moveFor);a.deepEqual(plan,peerFX.update(peer.snapshot(),rr,moveFor));
   if(i===0)a.equal(r.find(q=>q.type==='cast').grappleCount,count);
   if(i===17)a.equal(r.find(q=>q.type==='move').reason,'status-blocked');
   for(const h of r.filter(q=>q.type==='impact'&&q.role==='host')){a(h.accepted);hits.push([f.clockMs,Math.round(h.damage*1000)]);last=f.clockMs;}
   magic.push(...plan.magic.map(p=>[f.clockMs,p.id]));a.equal(plan.projectiles.length,0);
   a.equal(f.guest.team[0].statuses.root?.until,last&&f.clockMs<last+1000?last+1000:undefined);
   a.equal(f.guest.x,5);
  }
  a.deepEqual(hits,parts.map((x,i)=>[850+i*800,x]));a.deepEqual(magic,Array.from({length:count},(_,i)=>[850+i*800,168]));a.equal(e.snapshot().host.timeline,null);
  send(e,'guest','move',{dx:1,dy:0});a(e.advance().find(q=>q.type==='move').accepted);
  const swap=make();send(swap,'host','cast',{slot:0});swap.advance();send(swap,'guest','switch',{slot:1});swap.advance();for(let i=0;i<max*16;i++)a(!swap.advance().some(q=>q.type==='impact'));a.equal(swap.snapshot().guest.hp,100);
  const immune=make(grid,match(key,digest,'ghost'));send(immune,'host','cast',{slot:0});immune.advance();for(let i=0;i<=max*16;i++){const r=immune.advance();a(r.filter(q=>q.type==='impact').every(q=>q.damage===0));a.equal(immune.snapshot().guest.team[0].statuses.root,undefined);}
  const far=make({...grid,guest:{x:9,y:5}});send(far,'host','cast',{slot:0});a.equal(far.advance().find(q=>q.type==='cast').reason,'out-of-range');
  const ai=BBTKOfflineTrainer.create({catalog,profile,arena:grid,kit:mt.guest.team.map(q=>C.describeCombatKit(catalog[q.key],{profile})),team:mt.guest.team});a.deepEqual(ai.choose(make().snapshot()),{type:'cast',slot:0});
 }
 a.deepEqual([...counts].sort((a,b)=>a-b),Array.from({length:max-min+1},(_,i)=>min+i));
}
console.log('PASS GRAPPLE_SEQUENCES exact Wrap 4–8 / Bind 3–6, delayed 800ms, 1s per-hit root, expiry/recovery, immunity, swap/AI/replay');
