'use strict';
const a=require('node:assert/strict');
for(const f of ['core','combat','content','balance','source-traits','lan-duel-movement','lan-direct-combat','offline-trainer','arena-source-fx','lan-visual'])require('../src/'+f+'.js');
const B=BBTKBalance,C=BBTKLANDirectCombat,profile=BBTKCombat.profile;
const s={id:106,key:'hitmonlee',name:'Hitmonlee',type1:'fighting',type2:'none',hp:100,atk:60,def:100,spatk:30,spdef:100,speed:60,moves:[{move:'Hi Jump Kick',type:'fighting',lvl:1,distance:1,cd:55,target:true,originalRule:{sourcePower:[6],mechanics:['doInvisible']}}]},catalog={hitmonlee:s},move=profile(s).active[0];
a.equal(B.moveDamageClass(move).effective,'physical');a.equal(C.hiJumpSpec(move)?.hiJump,true);a.equal(C.hiJumpSpec({...move,type:'normal'}),null);a.equal(C.hiJumpSpec({...move,_sourceSpec:{...B.sourceSpec(move),maxHits:5}}),null);
const grid={rows:Array(12).fill('.'.repeat(12)),host:{x:5,y:5},guest:{x:6,y:5}};
const match=digest=>{const side=role=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key:s.key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:[move.index],passiveMoves:[],hp:100,recharge:{},statuses:{}}))});return {schema:1,room:'b'.repeat(32),digest,host:side('host'),guest:side('guest')};};
const send=(e,role,type,args)=>{const f=e.snapshot();a.equal(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args}),'queued');};
const counts=new Set(),moveFor=()=>move;
for(let n=0;n<64&&counts.size<3;n++){
 const digest=n.toString(16).padStart(64,'0'),mt=match(digest),count=C.hiJumpCount(digest,'host:0',move.index,50);if(counts.has(count))continue;counts.add(count);
 const make=(arena=grid)=>C.createSkillDuel({match:mt,arena,catalog,profile}),e=make(),peer=make(),fx=BBTKArenaSourceFX.createSequenceFX(),peerFX=BBTKArenaSourceFX.createSequenceFX(),v=BBTKLANVisual.create();for(const q of [e,peer])send(q,'host','cast',{slot:0});
 const hits=[];let total=0;
 for(let i=0;i<24;i++){
  const r=e.advance(),rr=peer.advance(),f=e.snapshot();a.deepEqual(r,rr);a.deepEqual(f,peer.snapshot());a(JSON.stringify({frame:f,results:r}).length<8192);
  const plan=fx.update(f,r,moveFor);a.deepEqual(plan,peerFX.update(peer.snapshot(),rr,moveFor));
  const hit=r.find(x=>x.role==='host'&&x.type==='impact'),pose=v.update(f,r,moveFor).host;
  if(i===0)a.equal(r.find(x=>x.type==='cast')?.jumpCount,count);
  if(hit){a(hit.accepted);hits.push(f.clockMs);total+=hit.damage;a.equal(plan.magic.length,1);a.equal(plan.magic[0].id,186);a.equal(plan.projectiles.length,1);const shot=plan.projectiles[0];a.equal(shot.id,21);a.deepEqual(shot.to,{x:6,y:5,z:0});a(Math.max(Math.abs(shot.from.x-6),Math.abs(shot.from.y-5))<=2);a.notDeepEqual(shot.from,{x:5,y:5,z:0});a.equal(pose.invisible,true);}
  else{a.equal(pose.invisible,undefined);a.equal(plan.magic.length,0);a.equal(plan.projectiles.length,0);}
  a.equal(f.host.x,5);a.equal(f.host.y,5);
 }
 a.deepEqual(hits,Array.from({length:count},(_,i)=>50+i*300));a.equal(Math.round(total*1000),Math.round(C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,move)*1000));a.deepEqual(e.snapshot().guest.team[0].statuses,{});
 const swap=make();send(swap,'host','cast',{slot:0});swap.advance();send(swap,'guest','switch',{slot:1});swap.advance();for(let i=0;i<24;i++)a(!swap.advance().some(x=>x.type==='impact'));a.equal(swap.snapshot().guest.hp,100);
 const far=make({...grid,guest:{x:8,y:5}});send(far,'host','cast',{slot:0});a(!far.advance().find(x=>x.type==='cast').accepted);
}
a.deepEqual([...counts].sort(),[2,3,4]);console.log('PASS HI_JUMP_KICK 2–4 hits, 300ms, exact budget, local free projectile, 50ms pose, no teleport, swap/range and replay');
