'use strict';
const a=require('node:assert/strict');
for(const f of ['core','combat','content','balance','source-traits','lan-duel-movement','lan-direct-combat','offline-trainer','lan-visual'])require('../src/'+f+'.js');
const B=BBTKBalance,C=BBTKLANDirectCombat,profile=BBTKCombat.profile;
const species=(id,key,name,type,skill)=>({id,key,name,type1:type,type2:'none',hp:100,atk:70,def:100,spatk:70,spdef:100,speed:60,moves:[{move:skill,type,lvl:1,distance:1,cd:55,target:false,originalRule:{sourcePower:[10],mechanics:[]}}]});
const catalog={pidgeot:species(18,'pidgeot','Pidgeot','flying','Hurricane'),golem:species(76,'golem','Golem','rock','Rollout')};
const match=(key)=>{const side=role=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:profile(catalog[key]).active.map(m=>m.index),passiveMoves:[],hp:100,recharge:{},statuses:{}}))});return {schema:1,room:'b'.repeat(32),digest:'a'.repeat(64),host:side('host'),guest:side('guest')};};
const arena={rows:Array(12).fill('.'.repeat(12)),host:{x:5,y:5},guest:{x:6,y:5}};
const send=(e,role,type,args)=>{const f=e.snapshot();a.equal(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args}),'queued');};
const moveFor=(k,i)=>profile(catalog[k]).active.find(m=>m.index===i);
for(const [key,klass,look]of [['pidgeot','special',889],['golem','physical',288]]){
 const m=match(key),move=profile(catalog[key]).active[0],make=(grid=arena)=>C.createSkillDuel({match:m,arena:grid,catalog,profile});
 a.equal(B.moveDamageClass(move).effective,klass);a.equal(C.spinSpec(move)?.kind,'recurrent-area');a.equal(C.spinLook(move,key),look);a.equal(C.spinSpec({...move,type:'normal'}),null);a.equal(C.recurrentCells(move,{x:5,y:5,z:0}).length,8);
 const e=make(),peer=make(),visual=BBTKLANVisual.create();for(const x of [e,peer])send(x,'host','cast',{slot:0});
 const pulses=[];let last=0,packet=0;
 for(let i=0;i<205;i++){
  const r=e.advance(),rr=peer.advance(),f=e.snapshot();a.deepEqual(r,rr);a.deepEqual(f,peer.snapshot());
  packet=Math.max(packet,JSON.stringify({frame:f,results:r}).length);a(packet<8192);
  const pose=visual.update(f,r,moveFor).host;
  for(const p of r.filter(x=>x.role==='host'&&x.type==='area-phase')){pulses.push({at:f.clockMs,damage:p.damage});last=f.clockMs;a.equal(pose.look,look);a(p.magic.every(v=>v.id===172&&key==='golem'));}
  if(last&&f.clockMs>=last+1100&&!f.host.timeline)a.equal(pose.look,undefined);
 }
 const count=C.spinCount(m.digest,'host:0',move.index,50),budget=C.directAmount(m.host.team[0],m.guest.team[0],catalog,move);
 a.equal(pulses.length,count);a(pulses.every((p,i)=>p.at===50+i*800));a.equal(Math.round(pulses.reduce((n,p)=>n+p.damage,0)*1000),Math.round(budget*1000));a.deepEqual(e.snapshot().guest.team[0].statuses,{});
 const swapped=make(),v=BBTKLANVisual.create();send(swapped,'host','cast',{slot:0});let r=swapped.advance();a.equal(v.update(swapped.snapshot(),r,moveFor).host.look,look);send(swapped,'guest','switch',{slot:1});r=swapped.advance();a.equal(v.update(swapped.snapshot(),r,moveFor).host.look,undefined);a.equal(swapped.snapshot().host.timeline,null);
 const far=make({...arena,guest:{x:7,y:5}});send(far,'host','cast',{slot:0});a(!far.advance().find(x=>x.type==='cast').accepted);
 const ai=BBTKOfflineTrainer.create({catalog,profile,arena,kit:m.guest.team.map(q=>C.describeCombatKit(catalog[q.key],{profile})),team:m.guest.team});a.deepEqual(ai.choose(make().snapshot()),{type:'cast',slot:0});
}
const roll=profile(catalog.golem).active[0];for(const [k,id]of Object.entries({golem:288,shinygolem:746,electrode:286,voltorb:287,shinyelectrode:513,shinyvoltorb:514,sandslash:285,sandshrew:284,shinysandslash:783,shinysandshrew:887,omastar:935}))a.equal(C.spinLook(roll,k),id);a.equal(C.spinLook(roll,'rattata'),null);
console.log('PASS SPIN_MOVES exact eight tiles, 800ms pulse, 10–12 bounded damage shares, confirmed native pose expiry, identity and AI legality');
