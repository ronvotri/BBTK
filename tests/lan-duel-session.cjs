'use strict';
const assert=require('node:assert/strict');
const {decode}=require('../src/lan-session.js');
const {createContract}=require('../src/lan-battle-contract.js');
require('../src/lan-battle-session.js');require('../src/lan-duel-movement.js');
const {DuelSession}=require('../src/lan-duel-session.js');
const rules='a'.repeat(64),room='b'.repeat(32),catalog={pikachu:{id:25},raichu:{id:26}},profile=()=>({active:[{index:0}],passive:[]}),pokemonSizes={species:{25:{baseSpeed:90},26:{baseSpeed:110}}};
const arena={rows:['.....','.....','.....','.....','.....'],host:{x:1,y:2},guest:{x:3,y:2}};
const c=createContract({rules,catalog,profile}),h=c.project('Host',[{key:'pikachu',level:40},{key:'raichu',level:50}]),g=c.project('Guest',[{key:'pikachu',level:40},{key:'raichu',level:50}]);
class Peer{
 constructor(){this.connectionState='new';this.iceGatheringState='complete';}
 createDataChannel(label,{ordered}){return {label,ordered,readyState:'connecting',bufferedAmount:0,send(){},close(){this.readyState='closed';}};}
 async createOffer(){return {type:'offer',sdp:'v=0\r\n'};}
 async setLocalDescription(v){this.localDescription=v;}
 close(){this.connectionState='closed';}
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(test){const end=Date.now()+2000;while(!test()){assert(Date.now()<end,'timeout');await sleep(2);}}
(async()=>{
 const plan=await c.propose(room,h,g),match=await c.lock(room,h,g,{host:plan.digest,guest:plan.digest});
 const create=(role,extra={})=>{
  const s=new DuelSession({rules,catalog,profile,local:role==='host'?h:g,Peer,arena,pokemonSizes,...extra});
  s.role=role;s.room=room;s.state='locked';s.plan=plan;s.match=match;
  return s;
 };
 const pairs=[];
 function pair(extra={}){
  const host=create('host'),guest=create('guest',extra),queue=[];pairs.push(host,guest);
  for(const [a,b] of [[host,guest],[guest,host]])a.channel={readyState:'open',bufferedAmount:0,send:raw=>queue.push([b,raw]),close(){this.readyState='closed';}};
  const flush=()=>{while(queue.length){const [b,raw]=queue.shift();b.receive(raw);}};
  return {host,guest,flush,queue};
 }
 async function active(extra={}){
  const p=pair(extra);await p.host.activateMovement();p.flush();await p.guest.activateMovement();p.flush();
  assert.equal(p.host.movementState,'active');assert.equal(p.guest.movementState,'active');assert.deepEqual(p.host.view(),p.guest.view());return p;
 }
 const packet=(s,type,payload,extra={})=>JSON.stringify({v:3,room,seq:s.remoteSeq+1,type,payload,...extra});
 try{
  const early=pair();assert.throws(()=>early.host.move(1,0),/movement-not-active/);
  await early.host.activateMovement();early.flush();assert.equal(early.host.movementState,'waiting');assert.equal(early.guest.movementState,'idle');
  await early.guest.activateMovement();early.flush();assert.equal(early.guest.movementState,'active');early.host.close();early.flush();assert(early.guest.closed);
  const p=await active(),{host,guest,flush}=p;
  assert.throws(()=>guest.step(),/host-step-only/);
  assert.equal(host.move(1,0),true);assert.equal(host.move(0,1),false);
  assert.equal(guest.move(-1,0),true);assert.equal(guest.move(0,1),false);flush();host.step();flush();
  assert.equal(guest.view().host.x,1);assert.equal(guest.view().guest.x,3);assert.equal(guest.outstanding,null);
  assert.equal(host.move(0,-1),true);assert.equal(guest.move(0,1),true);
  // Host frame precedes arrival of guest packet: it must not acknowledge it.
  const delayed=p.queue.shift();assert.equal(delayed[0],host);host.step();flush();
  assert(guest.outstanding);assert.equal(guest.view().guest.y,2);
  p.queue.push(delayed);flush();host.step();flush();assert.equal(guest.view().guest.y,3);assert.equal(guest.outstanding,null);
  while(host.view().clockMs<host.view().guest.nextAt){host.step();flush();}
  assert(guest.switchMember(1));flush();host.step();flush();assert.equal(guest.view().guest.member,'guest:1');
  assert.deepEqual(host.view(),guest.view());const detached=guest.view();detached.host.x=999;assert.notEqual(guest.view().host.x,999);
  host.close();flush();assert(guest.closed);assert.equal(guest.view(),null);assert.equal(guest.timers.size,0);
  const mismatch=pair({arena:{...arena,rows:['.....','.....','.....','..#..','.....']}});
  await mismatch.host.activateMovement();mismatch.flush();
  await assert.rejects(mismatch.guest.activateMovement(),/movement-setup-mismatch/);
  mismatch.flush();assert(mismatch.host.closed&&mismatch.guest.closed);
  const wrong=await active();wrong.host.receive(packet(wrong.host,'movement-frame',{}));assert(wrong.host.closed);
  const bad=await active();bad.host.receive(packet(bad.host,'movement-intent',{intent:{digest:plan.digest,seq:1,member:'host:0',type:'move',dx:1,dy:0}}));assert(bad.host.closed);
  const flood=await active();assert(flood.guest.move(0,1));flood.flush();
  flood.host.receive(packet(flood.host,'movement-intent',{intent:{digest:plan.digest,seq:2,member:'guest:0',type:'move',dx:1,dy:0}}));assert(flood.host.closed);
  const desync=await active();desync.host.step();const [receiver,raw]=desync.queue.shift(),frame=JSON.parse(raw);
  frame.payload.frame.guest.x=0;receiver.receive(JSON.stringify(frame));assert(desync.guest.closed);
  const forged=await active();forged.host.step();const [recv,data]=forged.queue.shift(),msg=JSON.parse(data);
  msg.payload.commands.guest={digest:plan.digest,seq:1,member:'guest:0',type:'move',dx:0,dy:1};recv.receive(JSON.stringify(msg));assert(forged.guest.closed);
  const timed=await active({timeoutMs:100});timed.guest.move(0,1);timed.flush();await until(()=>timed.guest.closed);assert.equal(timed.guest.outstanding,null);
  const pre=create('host');pairs.push(pre);pre.state='idle';const offer=await pre.createOffer();assert(offer.startsWith('BBTKLAN3:'));assert.equal(decode(offer,'offer',3).v,3);assert.throws(()=>decode(offer,'offer',2),/invalid-pairing-code/);
  console.log('PASS LAN v3 host-only tick, exact two-peer movement replay, delayed ACK, switch, setup mismatch, role spoof/replay/flood/desync and cleanup');
 }finally{for(const s of pairs)s.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
