'use strict';
const assert=require('node:assert/strict');
for(const f of ['core','combat','content','balance','source-traits','lan-session','lan-battle-contract','lan-battle-session','lan-duel-movement','lan-duel-session','lan-live-session','lan-direct-combat','lan-combat-session'])require('../src/'+f+'.js');
const {createContract}=BBTKLANBattle,{CombatSession}=BBTKLANV5;
const move=(name,type,distance,cd=1)=>({move:name,lvl:1,type,distance,cd,target:true,originalRule:{sourcePower:[10],mechanics:[]}});
const catalog={fighter:{id:25,key:'fighter',name:'Fighter',type1:'normal',type2:'none',atk:500,spatk:500,def:40,spdef:40,hp:100,moves:[move('Quick Attack','normal',1),move('Hypnosis','psychic',4)]}};
const scratchRule={sourcePower:[5],mechanics:[]};
BBTKContent.compileSourceVisuals({effects:{122:{}},moves:{scratch:scratchRule},scripts:{'actions/scripts/moves.lua':"if moves == 'Scratch' then\nfunction onCastSpell(cid, target)\ndoDamageElementTarget(cid, target, 'normal', 122, 5)\nend"},ballRules:{}});
catalog.fighter.moves.push({...move('Scratch','normal',1),originalRule:scratchRule});
const profile=BBTKCombat.profile,rules='a'.repeat(64),room='b'.repeat(32),arena={rows:['.....','.....','.....','.....','.....'],host:{x:1,y:2},guest:{x:2,y:2}};
const c=createContract({rules,catalog,profile}),roster=[{key:'fighter',level:100}],h=c.project('Host',roster),g=c.project('Guest',roster);
const quick=profile(catalog.fighter).active.findIndex(m=>m.move==='Quick Attack'),sleep=profile(catalog.fighter).active.findIndex(m=>m.move==='Hypnosis');
const scratch=profile(catalog.fighter).active.findIndex(m=>m.move==='Scratch');assert(quick>=0&&sleep>=0&&scratch>=0);const parsed=profile(catalog.fighter).active[scratch];assert(BBTKLANDirectCombat.parsedPrioritySpec(parsed));assert.equal(BBTKBalance.sourceSpec(structuredClone(parsed)),null,'Prove WeakMap loss on raw clone');
class Peer{constructor(){this.connectionState='new';}close(){this.connectionState='closed';}}
(async()=>{
 const plan=await c.propose(room,h,g),match=await c.lock(room,h,g,{host:plan.digest,guest:plan.digest}),original=JSON.stringify(match),all=[];
 function create(role,extra={}){
  const events=[],s=new CombatSession({rules,catalog,profile,local:role==='host'?h:g,Peer,arena,stallMs:500,onEvent:e=>events.push(e),...extra});
  s.role=role;s.room=room;s.state='locked';s.plan=plan;s.match=match;s.events=events;
  let now=0,id=0;const jobs=new Map();
  s.clockNow=()=>now;s.timer=(fn,ms)=>{const key=++id;jobs.set(key,{at:now+ms,fn});s.timers.add(key);return key;};
  s.clearTimer=key=>{jobs.delete(key);s.timers.delete(key);};
  s.jump=ms=>{now+=ms;for(const [key,job]of [...jobs])if(job.at<=now&&s.timers.has(key)){s.clearTimer(key);job.fn();}};
  all.push(s);return s;
 }
 function pair(extra={}){
  const host=create('host'),guest=create('guest',extra),queue=[];
  for(const [a,b]of [[host,guest],[guest,host]])a.channel={readyState:'open',bufferedAmount:0,send:raw=>queue.push([b,raw]),close(){this.readyState='closed';}};
  const flush=(mutate=x=>x)=>{while(queue.length){const [b,raw]=queue.shift();const next=mutate(raw,b);if(next!==null)b.receive(next);}};
  const jump=ms=>{host.jump(ms);guest.jump(ms);flush();};
  return {host,guest,queue,flush,jump};
 }
 async function start(p){await p.host.activateMovement();p.flush();await p.guest.activateMovement();p.flush();assert.equal(p.host.movementState,'active');assert.equal(p.guest.movementState,'active');}
 const wait=(p,t)=>{
  const cap=2400;let n=0;
  while(p.host.view().clockMs<t&&!p.host.view().outcome){assert(n++<cap,'Bounded simulation wait');p.jump(50);}
  assert(!p.host.closed&&!p.guest.closed,'Sessions remain connected');
 };
 const readyAt=(p,role,slot)=>{
  const side=p.host.view()[role],index=profile(catalog.fighter).active[slot].index;
  return Math.max(side.castAt,side.swapAt,side.team[side.slot].recharge[index]||0);
 };
 const waitReady=(p,roles=['host'])=>wait(p,Math.max(...roles.map(role=>readyAt(p,role,quick))));

 try{
  const p=pair();await start(p);assert.equal(p.host.frameAck,0);
  assert(p.host.cast(quick));assert(p.guest.cast(quick));assert(!p.guest.cast(quick));p.flush();p.jump(50);
  assert(p.host.view().host.hp<100);assert.deepEqual(p.host.view(),p.guest.view());assert.equal(p.host.view().host.hp,p.host.view().guest.hp);
  const beforeCooldown=p.host.view().guest.hp,ready=readyAt(p,'host',quick);
  assert(ready-p.host.view().clockMs>=5000,'Reviewed Quick Attack minimum cooldown');
  wait(p,1050);assert(p.host.cast(quick));assert(p.guest.cast(quick));p.flush();p.jump(50);
  assert.equal(p.host.view().guest.hp,beforeCooldown,'Premature repeat must not deal damage');
  assert(p.host.events.at(-1).results.every(r=>r.reason==='cooldown'));
  waitReady(p,['host','guest']);assert(p.host.cast(quick));assert(p.guest.cast(quick));p.flush();p.jump(50);
  assert.equal(p.host.movementState,'finished');assert.equal(p.guest.movementState,'finished');assert.equal(p.host.view().outcome,'draw');assert.deepEqual(p.host.view(),p.guest.view());
  const terminal=p.host.view();for(const s of [p.host,p.guest]){assert.equal(s.timers.size,0);assert.equal(s.engine,null);assert.throws(()=>s.cast(quick),/combat-not-active/);assert.equal(s.events.filter(e=>e.type==='combat-finished').length,1);}
  p.jump(1000);assert.deepEqual(p.host.view(),terminal);assert.equal(JSON.stringify(match),original);
  p.guest.close();p.flush();assert(p.host.closed);assert.equal(p.host.view(),null);
  const parsedPair=pair();await start(parsedPair);assert(parsedPair.host.cast(scratch));assert(parsedPair.guest.cast(scratch));parsedPair.flush();parsedPair.jump(50);assert(parsedPair.host.events.at(-1).results.filter(r=>r.type==='cast').every(r=>r.accepted&&r.damage>0));assert(parsedPair.host.view().guest.hp<100);assert.deepEqual(parsedPair.host.view(),parsedPair.guest.view());assert(!JSON.stringify(parsedPair.host.view()).includes('_sourceSpec'));assert(!JSON.stringify(parsedPair.host.match).includes('_sourceSpec'));assert.equal(BBTKBalance.sourceSpec(parsed).events[0].id,122);assert.equal(JSON.stringify(match),original);
  const status=pair();await start(status);assert(status.guest.cast(sleep));status.flush();status.jump(50);
  assert(status.host.view().host.team[0].statuses.sleep);assert.deepEqual(status.host.view(),status.guest.view());assert(status.host.cast(quick));status.jump(50);assert.equal(status.host.events.at(-1).results[0].reason,'status-blocked');
  const forged=pair();await start(forged);forged.host.cast(quick);forged.host.jump(50);
  forged.flush(raw=>{const m=JSON.parse(raw);if(m.type==='movement-frame'){m.payload.frame.guest.hp=100;return JSON.stringify(m);}return raw;});
  assert(forged.guest.closed);assert.equal(forged.guest.events.at(-1).reason,'movement-desync');
  const mismatch=pair({catalog:{fighter:{...catalog.fighter,atk:501}}});await mismatch.host.activateMovement();mismatch.flush();
  await assert.rejects(mismatch.guest.activateMovement(),/movement-setup-mismatch/);mismatch.flush();assert(mismatch.guest.closed);
  const late=pair();await start(late);late.host.cast(quick);late.flush();late.jump(50);waitReady(late);
  late.host.cast(quick);late.host.jump(50);assert.equal(late.host.view().outcome,'host');
  // The guest has not seen final frame yet. Its already-sent input arrives
  // at the host first; final result must still be acknowledged unchanged.
  assert(late.guest.cast(quick));const pending=late.queue.pop();assert.equal(pending[0],late.host);late.queue.unshift(pending);late.flush();
  assert(late.host.lateIntent);assert.equal(late.host.movementState,'finished');assert.equal(late.guest.movementState,'finished');assert.equal(late.guest.outstanding,null);assert.deepEqual(late.host.view(),late.guest.view());
  const noAck=pair();await start(noAck);noAck.host.cast(quick);noAck.jump(50);waitReady(noAck);noAck.host.cast(quick);noAck.host.jump(50);
  noAck.flush(raw=>JSON.parse(raw).type==='movement-frame-ack'?null:raw);
  assert.equal(noAck.guest.movementState,'confirming');assert.equal(noAck.host.movementState,'active');
  assert(!noAck.guest.events.some(e=>e.type==='combat-finished'));
  assert.throws(()=>noAck.guest.cast(quick),/combat-not-active/);
  noAck.host.jump(600);assert(noAck.host.closed);assert.equal(noAck.host.events.at(-1).reason,'combat-final-ack-timeout');
  noAck.guest.jump(600);assert(noAck.guest.closed);assert.equal(noAck.guest.events.at(-1).reason,'host-frame-timeout');
  const noConfirm=pair();await start(noConfirm);noConfirm.host.cast(quick);noConfirm.jump(50);waitReady(noConfirm);noConfirm.host.cast(quick);noConfirm.host.jump(50);
  noConfirm.flush(raw=>JSON.parse(raw).type==='combat-final'?null:raw);
  assert.equal(noConfirm.host.movementState,'finished');assert.equal(noConfirm.guest.movementState,'confirming');
  noConfirm.guest.jump(600);assert(noConfirm.guest.closed);assert(!noConfirm.guest.events.some(e=>e.type==='combat-finished'));
  const forgedConfirm=pair();await start(forgedConfirm);forgedConfirm.host.cast(quick);forgedConfirm.jump(50);waitReady(forgedConfirm);forgedConfirm.host.cast(quick);forgedConfirm.host.jump(50);
  forgedConfirm.flush(raw=>{const m=JSON.parse(raw);if(m.type==='combat-final')m.payload.outcome='guest';return JSON.stringify(m);});
  assert(forgedConfirm.guest.closed);assert.equal(forgedConfirm.guest.events.at(-1).reason,'invalid-combat-confirm');
  assert(!forgedConfirm.guest.events.some(e=>e.type==='combat-finished'));
  console.log('PASS LAN v5 combat replay, role-bound six-slot cast, HP/sleep, simultaneous draw, setup mismatch, forged frame, actual source cooldown, final ACK/confirmation, dropped or forged confirmation, late input and cleanup');
 }finally{for(const s of all)s.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
