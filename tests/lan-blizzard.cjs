'use strict';
const a=require('node:assert/strict');
require('../src/core.js');require('../src/combat.js');require('../src/content.js');require('../src/balance.js');require('../src/source-traits.js');require('../src/lan-duel-movement.js');require('../src/lan-direct-combat.js');require('../src/arena-source-fx.js');require('../src/offline-trainer.js');
const C=BBTKLANDirectCombat,B=BBTKBalance,profile=BBTKCombat.profile,W=BBTKCore.World.prototype;
const raw={move:'Blizzard',type:'ice',lvl:1,distance:4,cd:12,target:false,originalRule:{sourcePower:[10],mechanics:[]}};
const s={id:1,key:'snow',name:'Snow',type1:'normal',type2:'none',hp:65,atk:30,def:50,spatk:180,spdef:50,speed:60,moves:[raw]},low={...s,id:2,key:'small',name:'Small',spatk:40},catalog={snow:s,small:low},sizes={skillGeometryVersion:1,species:{1:{baseSpeed:60,weightKg:6},2:{baseSpeed:60,weightKg:400}},humanSpeedReference:60};
const move=profile(s).active[0];a.equal(C.stormSpec(move).kind,'storm-area');
const match=(digest='a'.repeat(64),key='snow')=>{
 const side=role=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:profile(catalog[key]).active.map(m=>m.index),passiveMoves:profile(catalog[key]).passive.map(m=>m.index),hp:100,recharge:{},statuses:{}}))});
 return {schema:1,room:'b'.repeat(32),digest,host:side('host'),guest:side('guest')};
};
const arena={rows:Array(15).fill('.'.repeat(15)),host:{x:5,y:5},guest:{x:9,y:9}};
const make=(m=match(),field=arena)=>C.createSkillDuel({match:m,arena:field,catalog,pokemonSizes:sizes,profile});
const submit=(e,role,type,args)=>{const f=e.snapshot();a.equal(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args}),'queued');};
const initial=make(match('a'.repeat(64),'small'));submit(initial,'host','cast',{slot:0});a.equal(initial.advance()[0].reason,'outside-area');a.equal(initial.snapshot().guest.hp,100);
const m=match(),e=make(m),peer=make(m),fx=BBTKArenaSourceFX.createStormFX(arena.rows),otherFX=BBTKArenaSourceFX.createStormFX(arena.rows);
const moveFor=(key,index)=>profile(catalog[key]).active.find(x=>x.index===index);
for(const x of [e,peer])for(const role of ['host','guest'])submit(x,role,'cast',{slot:0});
let max=0,magic=0,shots=0,total={host:0,guest:0},firstHit=Infinity;
for(let i=0;i<40;i++){
 const results=e.advance(),r2=peer.advance(),f=e.snapshot();
 a.deepEqual(results,r2);a.deepEqual(f,peer.snapshot());
 // Actual ordered packet shape, including two full 6-member snapshots.
 const packet={v:5,room:m.room,seq:i+1,type:'movement-frame',payload:{setup:'c'.repeat(64),commands:{host:null,guest:null},frame:f,results}};
 max=Math.max(max,JSON.stringify(packet).length);a(max<8192,'bounded storm wire frame');
 const v=fx.update(f,results,moveFor),v2=otherFX.update(f,r2,moveFor);a.deepEqual(v,v2);a.deepEqual(fx.update(f,results,moveFor),{magic:[],projectiles:[]});
 a(v.magic.every(p=>p.id===170)&&v.projectiles.every(p=>p.id===8&&p.from.x===p.to.x-10&&p.from.y===p.to.y-10));
 magic+=v.magic.length;shots+=v.projectiles.length;
 for(const r of results)if(r.type==='area-phase'){total[r.role]+=r.damage;if(r.damage>0)firstHit=Math.min(firstHit,f.clockMs);}
 if(f.clockMs<=450)a.equal(f.guest.hp,100,'No damage through acquisition');
}
const amount=C.directAmount(m.host.team[0],m.guest.team[0],catalog,move);
a.equal(Math.round(total.host*1000),Math.round(amount*1000));a.equal(Math.round(total.guest*1000),Math.round(amount*1000));
a(firstHit>=500&&magic>0&&shots===magic);a.equal(e.snapshot().host.timeline,null);
const swap=make();submit(swap,'host','cast',{slot:0});swap.advance();submit(swap,'guest','switch',{slot:1});swap.advance();a.equal(swap.snapshot().host.timeline,null);for(let i=0;i<25;i++)swap.advance();a.equal(swap.snapshot().guest.hp,100);
const wall={...arena,rows:arena.rows.map((r,y)=>y===7?'#######.#######':r)},blocked=make(m,wall);submit(blocked,'host','cast',{slot:0});a.equal(blocked.advance()[0].reason,'line-of-sight');
// Verify source 20% deterministic first-impact freeze on sampled digests,
// no second hit refresh, and Ice immunity handled by the existing helper.
let frozen=0,notFrozen=0;
const near={...arena,guest:{x:6,y:5}};
for(let i=1;i<=32;i++){
 const q=make(match(i.toString(16).padStart(64,'0')),near);submit(q,'host','cast',{slot:0});let effects=0;
 for(let j=0;j<28;j++)for(const r of q.advance())effects+=(r.magic||[]).filter(x=>x.id===142).length;
 a(effects<=1);if(effects){frozen++;a(q.snapshot().guest.team[0].statuses.freeze?.until>7000);}else notFrozen++;
}
a(frozen>0&&notFrozen>0);
const trainer=BBTKOfflineTrainer.create({catalog,profile,arena,kit:match().guest.team.map(m=>C.describeCombatKit(catalog[m.key],{profile})),pokemonSizes:sizes,team:match().guest.team});
a.deepEqual(trainer.choose(make().snapshot()),{type:'cast',slot:0});
console.log('PASS LAN_BLIZZARD '+JSON.stringify({twoPeers:true,teams:'6v6',maxPacket:max,art:magic,projectiles:shots,firstHit,damage:amount,frozen,notFrozen,swap:true,wall:true,ai:true}));
