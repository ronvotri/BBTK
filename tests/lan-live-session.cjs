'use strict';
const assert=require('node:assert/strict'),{decode}=require('../src/lan-session.js'),{createContract}=require('../src/lan-battle-contract.js');
require('../src/lan-battle-session.js');require('../src/lan-duel-movement.js');require('../src/lan-duel-session.js');
const {LiveDuelSession,MAX_IN_FLIGHT}=require('../src/lan-live-session.js');
const rules='a'.repeat(64),room='b'.repeat(32),catalog={pikachu:{id:25},raichu:{id:26}},profile=()=>({active:[{index:0}],passive:[]});
const arena={rows:['.....','.....','.....','.....','.....'],host:{x:1,y:2},guest:{x:3,y:2}},pokemonSizes={species:{25:{baseSpeed:90},26:{baseSpeed:110}}};
const c=createContract({rules,catalog,profile}),h=c.project('Host',[{key:'pikachu',level:50},{key:'raichu',level:60}]),g=c.project('Guest',[{key:'pikachu',level:50},{key:'raichu',level:60}]);
class Peer{
 constructor(){this.connectionState='new';this.iceGatheringState='complete';}
 createDataChannel(label,{ordered}){return {label,ordered,readyState:'connecting',bufferedAmount:0,send(){},close(){this.readyState='closed';}};}
 async createOffer(){return {type:'offer',sdp:'v=0\r\n'};}
 async setLocalDescription(v){this.localDescription=v;}
 close(){this.connectionState='closed';}
}
(async()=>{
 const plan=await c.propose(room,h,g),match=await c.lock(room,h,g,{host:plan.digest,guest:plan.digest});
 const sessions=[];
 function create(role){
  const events=[],s=new LiveDuelSession({rules,catalog,profile,local:role==='host'?h:g,Peer,arena,pokemonSizes,stallMs:500,onEvent:e=>events.push(e)});
  s.role=role;s.room=room;s.state='locked';s.plan=plan;s.match=match;s.events=events;
  // Deterministic timer harness. A jump runs only currently due callbacks
  // once, matching a delayed event loop rather than ideal setInterval catchup.
  let now=0,id=0;const jobs=new Map();
  s.clockNow=()=>now;s.timer=(fn,ms)=>{const key=++id;jobs.set(key,{at:now+ms,fn});s.timers.add(key);return key;};
  s.clearTimer=key=>{jobs.delete(key);s.timers.delete(key);};
  s.jump=ms=>{now+=ms;for(const [key,job] of [...jobs])if(job.at<=now&&s.timers.has(key)){s.clearTimer(key);job.fn();}};
  sessions.push(s);return s;
 }
 function pair(){
  const host=create('host'),guest=create('guest'),queue=[];
  for(const [a,b] of [[host,guest],[guest,host]])a.channel={readyState:'open',bufferedAmount:0,send:raw=>queue.push([b,raw]),close(){this.readyState='closed';}};
  const flush=(drop=()=>false)=>{while(queue.length){const [b,raw]=queue.shift();if(!drop(JSON.parse(raw),b))b.receive(raw);}};
  const jump=(ms,drop)=>{host.jump(ms);guest.jump(ms);flush(drop);};
  return {host,guest,queue,flush,jump};
 }
 async function start(p,drop){await p.host.activateMovement();p.flush();await p.guest.activateMovement();p.flush(drop);assert.equal(p.host.movementState,'active');assert.equal(p.guest.movementState,'active');}
 const packet=(s,type,payload)=>JSON.stringify({v:4,room,seq:s.remoteSeq+1,type,payload});
 try{
  const early=pair();await start(early,m=>m.type==='movement-frame-ack');early.jump(50);assert.equal(early.host.view().tick,0,'No ticks before guest ACK of initial frame');early.host.jump(450);assert(early.host.closed);assert.equal(early.host.events.at(-1).reason,'movement-frame-ack-timeout');
  const p=pair();await start(p);assert.equal(p.host.frameAck,0);
  assert.throws(()=>p.host.step(),/live-clock-owns-step/);assert.throws(()=>p.guest.step(),/live-clock-owns-step/);
  assert(p.host.move(0,-1));assert(p.guest.move(0,1));p.flush();p.jump(50);assert.equal(p.host.view().host.y,1);assert.equal(p.guest.view().guest.y,3);assert.deepEqual(p.host.view(),p.guest.view());assert.equal(p.host.frameAck,1);
  const tick=p.host.view().tick;p.jump(200);assert.equal(p.host.view().tick,tick+1,'Delayed host callback must not burst/catch up');
  for(let i=0;i<9;i++)p.jump(50);assert(p.guest.switchMember(1));p.flush();p.jump(50);assert.equal(p.guest.view().guest.member,'guest:1');assert.deepEqual(p.host.view(),p.guest.view());
  p.guest.close();p.flush();assert(p.host.closed);assert.equal(p.host.view(),null);assert.equal(p.host.timers.size,0);p.host.jump(1000);assert.equal(p.host.timers.size,0);
  const slow=pair();await start(slow);
  // Hold ACK packets in order. Host must never generate more than the
  // configured in-flight frame window, then resume without skipping frames.
  const held=[];const hold=(m,b)=>{if(m.type==='movement-frame-ack'){held.push([b,JSON.stringify(m)]);return true;}return false;};
  for(let i=0;i<MAX_IN_FLIGHT+1;i++)slow.jump(50,hold);
  assert.equal(slow.host.view().tick,MAX_IN_FLIGHT);assert.equal(slow.guest.view().tick,MAX_IN_FLIGHT);assert.equal(slow.host.frameAck,0);assert.equal(held.length,MAX_IN_FLIGHT);
  slow.queue.push(...held);slow.flush();slow.jump(50);assert.equal(slow.host.view().tick,MAX_IN_FLIGHT+1);assert.deepEqual(slow.host.view(),slow.guest.view());
  const stalled=pair();await start(stalled);stalled.host.jump(600);assert(stalled.host.closed);assert.equal(stalled.host.events.at(-1).reason,'host-scheduler-stalled');
  const silent=pair();await start(silent);silent.guest.jump(500);assert(silent.guest.closed);assert.equal(silent.guest.events.at(-1).reason,'host-frame-timeout');
  const bad=pair();await start(bad);bad.host.receive(packet(bad.host,'movement-frame-ack',{setup:bad.host.setup,tick:1}));assert(bad.host.closed);assert.equal(bad.host.events.at(-1).reason,'invalid-frame-ack');
  const forged=pair();await start(forged);forged.guest.receive(packet(forged.guest,'movement-frame-ack',{setup:forged.guest.setup,tick:0}));assert(forged.guest.closed);
  const pre=create('host');pre.state='idle';const offer=await pre.createOffer();assert(offer.startsWith('BBTKLAN4:'));assert.equal(decode(offer,'offer',4).v,4);assert.throws(()=>decode(offer,'offer',3),/invalid-pairing-code/);
  console.log('PASS LAN v4 automatic fixed-step clock, initial frame ACK, bounded backpressure/resume, no catch-up burst, independent timeout and cleanup');
 }finally{for(const s of sessions)s.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
