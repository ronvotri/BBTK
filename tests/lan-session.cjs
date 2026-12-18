const assert=require('node:assert/strict'),{Session,roster,decode,MAX_CODE,MAX_PACKET}=require('../src/lan-session.js');
const rules='a'.repeat(64),catalog={pikachu:{}},local={name:'Hùng',team:[{key:'pikachu',level:70,boost:50,sizeScale:1.1,gender:'male'}]};
class Peer{
 constructor(config){this.config=config;this.listeners=new Set();this.iceGatheringState='new';this.connectionState='new';}
 createDataChannel(label,{ordered}){return this.channel={label,ordered,readyState:'connecting',bufferedAmount:0,send:raw=>{this.sent=raw;},close(){this.readyState='closed';}};}
 addEventListener(t,fn){this.listeners.add(fn);}removeEventListener(t,fn){this.listeners.delete(fn);}
 async createOffer(){return {type:'offer',sdp:'v=0\r\n'};}
 async createAnswer(){return {type:'answer',sdp:'v=0\r\n'};}
 async setLocalDescription(v){this.localDescription=v;}
 async setRemoteDescription(v){this.remoteDescription=v;}
 close(){this.connectionState='closed';}
}
const create=(extra={})=>new Session({rules,catalog,local,Peer,...extra});
function open(s){s.init('host','b'.repeat(32));s.channel.readyState='open';s.channel.onopen();s.receive(JSON.stringify({v:1,room:s.room,seq:1,type:'hello',payload:{rules,roster:local}}));assert.equal(s.state,'lobby');return s;}
function packet(s,type,payload,extra={}){return JSON.stringify({v:1,room:s.room,seq:s.remoteSeq+1,type,payload,...extra});}
const code=v=>'BBTKLAN1:'+btoa(JSON.stringify({v:1,room:'b'.repeat(32),rules,type:'offer',sdp:'v=0\r\n',...v}));
(async()=>{
 assert.deepEqual(roster(local,catalog),local);const original=JSON.stringify(local),copy=roster(local,catalog);copy.team[0].level=1;assert.equal(JSON.stringify(local),original,'Only a detached allowlist copy leaves the game');
 for(const v of [{...local,password:'secret'},{...local,team:[]},{...local,team:Array(7).fill(local.team[0])},{...local,name:'bad\nname'},{...local,team:[{...local.team[0],save:{}}]},{...local,team:[{...local.team[0],key:'__proto__'}]},{...local,team:[{...local.team[0],sizeScale:1.201}]},{...local,team:[{...local.team[0],level:NaN}]}])assert.throws(()=>roster(v,catalog),/invalid-roster/);
 assert.equal(decode(code(), 'offer').type,'offer');
 for(const v of ['', 'BBTKLAN1:broken', 'x'.repeat(MAX_CODE+1),code({type:'answer'}),code({room:'bad'}),code({sdp:'no'}),code({extra:1})])assert.throws(()=>decode(v,'offer'),/invalid-pairing-code/);
 for(const kind of ['srflx','relay','prflx'])assert.throws(()=>decode(code({sdp:'v=0\r\na=candidate:1 1 UDP 1 192.0.2.1 123 typ '+kind+'\r\n'}),'offer'),/non-lan-candidate/);
 const events=[],s=open(create({onEvent:e=>events.push(e)}));assert.deepEqual(s.pc.config.iceServers,[]);assert.equal(s.channel.ordered,true);assert.equal(s.localReady,false);assert.equal(s.remoteReady,false);events[0].remote.team[0].level=1;assert.equal(s.remote.team[0].level,70,'Event observers cannot mutate validated roster');
 s.ready(true);assert.equal(s.localReady,true);s.receive(packet(s,'ready',{ready:true}));assert(s.remoteReady);s.ready(false);assert(!s.localReady);assert.throws(()=>s.ready(1),/not-in-lobby/);s.close();assert.equal(s.state,'closed');assert.equal(s.remote,null);assert(!s.remoteReady);assert.equal(s.timers.size,0);assert.equal(events.filter(e=>e.type==='closed').length,1);s.close();assert.equal(events.filter(e=>e.type==='closed').length,1);assert.throws(()=>s.ready(true),/session-closed/);
 for(const [type,payload,extra]of [['ready',{ready:1},{}],['ready',{ready:true,save:{}},{}],['hello',{rules,roster:local},{}],['snapshot',{save:local},{}],['ready',{ready:true},{seq:1}],['ready',{ready:true},{seq:3}],['ready',{ready:true},{v:2}],['ready',{ready:true},{room:'c'.repeat(32)}]]){const bad=open(create());bad.receive(packet(bad,type,payload,extra));assert(bad.closed,'Reject '+type+' '+JSON.stringify(extra));assert.equal(bad.timers.size,0);}
 for(const raw of ['{',new ArrayBuffer(4),'x'.repeat(MAX_PACKET+1)]){const bad=open(create());bad.receive(raw);assert(bad.closed);}
 const overflow=open(create());overflow.channel.bufferedAmount=32769;assert.throws(()=>overflow.ready(true),/send-overflow/);assert(overflow.closed);
 const mismatch=create();await assert.rejects(mismatch.acceptOffer(code({rules:'c'.repeat(64)})),/incompatible-rules/);assert.equal(mismatch.state,'idle');mismatch.close();
 const wait=create(),promise=wait.createOffer();await Promise.resolve();await Promise.resolve();wait.close();await assert.rejects(promise,/session-closed/);assert.equal(wait.pc.listeners.size,0);assert.equal(wait.timers.size,0,'Cancellation releases pending ICE wait and deadlines');
 const timeout=create({timeoutMs:100});await assert.rejects(timeout.createOffer(),/ice-timeout/);assert(timeout.closed);assert.equal(timeout.timers.size,0);
 const race=create();race.init('host','b'.repeat(32));await assert.rejects(race.acceptAnswer(code({type:'answer',room:'c'.repeat(32)})),/wrong-room/);assert.equal(race.pc.remoteDescription,undefined);race.close();
 const duplicate=create();duplicate.init('host','b'.repeat(32));let resolveAnswer;duplicate.pc.setRemoteDescription=()=>new Promise(resolve=>{resolveAnswer=resolve;});const applying=duplicate.acceptAnswer(code({type:'answer'}));await assert.rejects(duplicate.acceptAnswer(code({type:'answer'})),/unexpected-answer/);resolveAnswer();await applying;duplicate.close();
 const failed=create();failed.init('host','b'.repeat(32));failed.pc.setRemoteDescription=async()=>{throw Error('bad SDP');};await assert.rejects(failed.acceptAnswer(code({type:'answer'})),/bad SDP/);assert(failed.closed);assert.equal(failed.timers.size,0);
 for(const mutate of [hello=>({...hello,rules:'c'.repeat(64)}),hello=>({...hello,roster:{...local,inventory:{money:10}}})]){const bad=create();bad.init('host','b'.repeat(32));bad.channel.readyState='open';bad.channel.onopen();bad.receive(packet(bad,'hello',mutate({rules,roster:local})));assert(bad.closed);assert.equal(bad.remote,null);}
 const lost=open(create());lost.pc.connectionState='disconnected';lost.pc.onconnectionstatechange();assert(lost.closed);assert.equal(lost.remote,null);
 const sendFail=open(create());sendFail.channel.send=()=>{throw Error('channel failure');};assert.throws(()=>sendFail.ready(true),/send-failed/);assert(sendFail.closed);assert.equal(sendFail.timers.size,0);
 const helloFail=create();helloFail.init('host','b'.repeat(32));helloFail.channel.readyState='open';helloFail.channel.send=()=>{throw Error('first send failed');};assert.doesNotThrow(()=>helloFail.channel.onopen());assert(helloFail.closed);assert.equal(helloFail.timers.size,0,'Failed first hello cannot leave a later handshake timer or uncaught event exception');
 const extra=open(create());let refused=false;extra.pc.ondatachannel({channel:{close(){refused=true;}}});assert(refused&&extra.closed,'Reject extra peer channel');
 console.log('PASS LAN strict minimal roster, direct-host pairing, version/room/sequence, ready/unready, cancellation/ICE timeout, invalid/flood inputs and detached event data');
})().catch(e=>{console.error(e);process.exitCode=1;});
