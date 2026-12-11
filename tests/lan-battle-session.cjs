'use strict';
const assert=require('node:assert/strict');
const {Session,decode}=require('../src/lan-session.js');
const {createContract}=require('../src/lan-battle-contract.js');
const {BattleSession}=require('../src/lan-battle-session.js');
const rules='a'.repeat(64),room='b'.repeat(32),catalog={pikachu:{},'shiny pikachu':{shiny:true}},profile=()=>({active:[{index:0}],passive:[{index:1}]});
const contract=createContract({rules,catalog,profile}),host=contract.project('Host',[{key:'pikachu',level:50}]),guest=contract.project('Guest',[{key:'shiny pikachu',level:60,shinyPower:30}]);
class Peer{
 constructor(){this.connectionState='new';this.iceGatheringState='complete';}
 createDataChannel(label,{ordered}){return this.channel={label,ordered,readyState:'connecting',bufferedAmount:0,send:raw=>this.sent.push(JSON.parse(raw)),close(){this.readyState='closed';}};}
 sent=[];
 async createOffer(){return {type:'offer',sdp:'v=0\r\n'};}
 async setLocalDescription(v){this.localDescription=v;}
 close(){this.connectionState='closed';}
}
const create=(extra={})=>new BattleSession({rules,catalog,profile,local:host,Peer,...extra});
const packet=(s,type,payload,extra={})=>JSON.stringify({v:2,room:s.room,seq:s.remoteSeq+1,type,payload,...extra});
function open(extra={}){const s=create(extra);s.init('host',room);s.channel.readyState='open';s.channel.onopen();return s;}
const receiveHello=(s,snapshot=guest)=>s.receive(packet(s,'hello',{rules,snapshot}));
async function until(test){const end=Date.now()+2000;while(!test()){assert(Date.now()<end,'timeout');await new Promise(r=>setTimeout(r,2));}}
(async()=>{
 const plan=await contract.propose(room,host,guest),events=[],s=open({onEvent:e=>events.push(e)});
 assert.equal(s.channel.label,'bbtk-lan-v2');assert.equal(s.pc.sent[0].v,2);assert.deepEqual(s.pc.sent[0].payload.snapshot,host);
 receiveHello(s);assert.equal(s.state,'negotiating');assert.throws(()=>s.approve(plan.digest),/invalid-local-approval/);
 // Peer proposal can arrive before the local asynchronous hash resolves.
 s.receive(packet(s,'proposal',{digest:plan.digest}));await until(()=>s.state==='lobby');
 assert.equal(s.plan.digest,plan.digest);assert.equal(s.pc.sent[1].type,'proposal');assert.equal(s.localReady,false);
 const view=events.find(e=>e.type==='connected');view.remote.team[0].level=1;assert.equal(s.remote.team[0].level,60);
 assert(Object.isFrozen(s.remote.team[0].activeMoves));assert.throws(()=>s.ready(true),/explicit-approval-required/);
 assert.throws(()=>s.approve('0'.repeat(64)),/invalid-local-approval/);
 s.receive(packet(s,'approve',{digest:plan.digest}));assert(s.remoteReady);assert(!s.localReady);assert.equal(s.match,null);
 s.approve(plan.digest);await until(()=>s.state==='locked');assert.equal(s.match.digest,plan.digest);
 assert.equal(s.match.host.team[0].hp,100);assert.equal(s.match.guest.team[0].shinyPower,30);
 assert.equal(s.match.host.team[0].id,'host:0');assert.equal(s.match.guest.team[0].id,'guest:0');
 events.find(e=>e.type==='locked').match.host.team[0].hp=2;assert.equal(s.match.host.team[0].hp,100);
 assert.throws(()=>s.approve(plan.digest),/invalid-local-approval/);
 s.receive(packet(s,'leave',{}));assert(s.closed);assert.equal(s.match,null);assert.equal(s.plan,null);assert.equal(s.remote,null);assert.equal(s.timers.size,0);
 const wrong=open();receiveHello(wrong);wrong.receive(packet(wrong,'proposal',{digest:'0'.repeat(64)}));await until(()=>wrong.closed);assert.equal(wrong.match,null);
 for(const mutate of [v=>({...v,inventory:{}}),v=>({...v,team:[{...v.team[0],shinyPower:31}]}),v=>({...v,team:[{...v.team[0],activeMoves:[99]}]})]){
  const bad=open();receiveHello(bad,mutate(guest));assert(bad.closed);
 }
 for(const [type,payload,extra] of [['approve',{digest:plan.digest},{}],['ready',{ready:true},{}],['hello',{rules,snapshot:guest},{v:1}],['hello',{rules,snapshot:guest},{seq:2}]]){
  const bad=open();bad.receive(packet(bad,type,payload,extra));assert(bad.closed);
 }
 async function lobby(){const a=open();receiveHello(a);a.receive(packet(a,'proposal',{digest:plan.digest}));await until(()=>a.state==='lobby');return a;}
 for(const [type,payload] of [['proposal',{digest:plan.digest}],['approve',{digest:'0'.repeat(64)}],['approve',{digest:plan.digest,save:{}}],['ready',{ready:true}],['snapshot',{snapshot:guest}]]){
  const bad=await lobby();bad.receive(packet(bad,type,payload));assert(bad.closed);
 }
 const dup=await lobby();dup.receive(packet(dup,'approve',{digest:plan.digest}));dup.receive(packet(dup,'approve',{digest:plan.digest}));assert(dup.closed);
 const cancelled=await lobby();cancelled.approve(plan.digest);cancelled.receive(packet(cancelled,'approve',{digest:plan.digest}));assert.equal(cancelled.state,'locking');cancelled.close();await new Promise(r=>setTimeout(r,30));assert.equal(cancelled.match,null);assert.equal(cancelled.state,'closed');
 const pending=open();receiveHello(pending);pending.close();await new Promise(r=>setTimeout(r,30));assert.equal(pending.plan,null);assert.equal(pending.match,null);
 const timed=open({timeoutMs:100});receiveHello(timed);await until(()=>timed.closed);assert.equal(timed.match,null);
 const v2=create(),offer=await v2.createOffer();assert(offer.startsWith('BBTKLAN2:'));assert.equal(decode(offer,'offer',2).v,2);assert.throws(()=>decode(offer,'offer'),/invalid-pairing-code/);v2.close();
 const v1=new Session({rules,catalog,local:{name:'old',team:[{key:'pikachu',level:1,boost:0,sizeScale:1,gender:'none'}]},Peer});
 const old=await v1.createOffer();const newPeer=create();await assert.rejects(newPeer.acceptOffer(old),/invalid-pairing-code/);assert.equal(newPeer.state,'idle');newPeer.close();v1.close();
 console.log('PASS LAN v2 matching proposal digests, independent explicit approvals, strict invalid/stale/replay rejection, cancellation, timeout, immutable isolated match and v1 incompatibility');
})().catch(e=>{console.error(e);process.exitCode=1;});
