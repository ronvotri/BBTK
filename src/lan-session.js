/* LAN pairing foundation, deliberately not loaded by the single-player build.
 * No signaling service/STUN/TURN, game saves, accounts or battle simulation.
 * The caller must show pairing codes locally, then explicitly accept a roster.
 */
(function(root){
 'use strict';
 const VERSION=1,MAX_CODE=65536,MAX_PACKET=8192,LABEL='bbtk-lan-v1';
 const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),exact=(v,keys)=>plain(v)&&Object.keys(v).every(k=>keys.includes(k))&&keys.every(k=>Object.hasOwn(v,k));
 const integer=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
 const token=v=>typeof v==='string'&&/^[a-f0-9]{32}$/.test(v);
 function fail(code){const e=new Error(code);e.code=code;return e;}
 function randomId(){const b=new Uint8Array(16);root.crypto.getRandomValues(b);return [...b].map(n=>n.toString(16).padStart(2,'0')).join('');}
 function roster(value,catalog){
  if(!exact(value,['name','team'])||typeof value.name!=='string'||value.name.length<1||value.name.length>32||/[\u0000-\u001f\u007f]/.test(value.name)||!Array.isArray(value.team)||value.team.length<1||value.team.length>6)throw fail('invalid-roster');
  return {name:value.name,team:value.team.map(m=>{
   if(!exact(m,['key','level','boost','sizeScale','gender'])||typeof m.key!=='string'||!Object.hasOwn(catalog,m.key)||!integer(m.level,1,255)||!integer(m.boost,0,50)||!Number.isFinite(m.sizeScale)||m.sizeScale<.9||m.sizeScale>1.1||!['male','female','none'].includes(m.gender))throw fail('invalid-roster');
   return {key:m.key,level:m.level,boost:m.boost,sizeScale:m.sizeScale,gender:m.gender};
  })};
 }
 function encode(value){const raw=JSON.stringify(value);return 'BBTKLAN'+value.v+':'+root.btoa(raw);}
 function decode(code,type,version=VERSION){
  const prefix='BBTKLAN'+version+':';
  if(![1,2,3,4,5].includes(version)||typeof code!=='string'||code.length>MAX_CODE||!code.startsWith(prefix))throw fail('invalid-pairing-code');
  let v;try{v=JSON.parse(root.atob(code.slice(prefix.length)));}catch{throw fail('invalid-pairing-code');}
  if(!exact(v,['v','room','rules','type','sdp'])||v.v!==version||!token(v.room)||typeof v.rules!=='string'||!/^[a-f0-9]{64}$/.test(v.rules)||v.type!==type||typeof v.sdp!=='string'||!v.sdp.startsWith('v=0\r\n')||v.sdp.length>45000)throw fail('invalid-pairing-code');
  // Only direct host candidates. Reject codes offering Internet relay routes.
  if(v.sdp.split(/\r?\n/).some(l=>l.startsWith('a=candidate:')&&!/ typ host(?: |$)/.test(l)))throw fail('non-lan-candidate');
  return v;
 }
 class Session{
  constructor({rules,catalog,local,onEvent=()=>{},Peer=root.RTCPeerConnection,timeoutMs=15000}){
   if(typeof rules!=='string'||!/^[a-f0-9]{64}$/.test(rules)||!plain(catalog)||typeof Peer!=='function'||!integer(timeoutMs,100,30000))throw fail('invalid-config');
   this.rules=rules;this.catalog=catalog;this.local=roster(local,catalog);this.onEvent=onEvent;this.Peer=Peer;this.timeoutMs=timeoutMs;this.state='idle';this.role=null;this.remote=null;this.room=null;this.seq=0;this.remoteSeq=0;this.localReady=false;this.remoteReady=false;this.closed=false;this.timers=new Set();this.waiters=new Set();
  }
  get wireVersion(){return VERSION;}
  get wireLabel(){return LABEL;}
  helloPayload(){return {rules:this.rules,roster:this.local};}
  emit(type,detail={}){this.onEvent({type,...detail});}
  timer(fn,ms){const id=setTimeout(()=>{this.timers.delete(id);fn();},ms);this.timers.add(id);return id;}
  clearTimer(id){clearTimeout(id);this.timers.delete(id);}
  guard(){if(this.closed)throw fail('session-closed');}
  init(role,room){
   this.guard();if(this.state!=='idle')throw fail('pairing-already-started');this.role=role;this.room=room;this.state='pairing';
   const pc=this.pc=new this.Peer({iceServers:[],iceTransportPolicy:'all',bundlePolicy:'max-bundle'});
   pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState))this.close('connection-'+pc.connectionState);else if(pc.connectionState==='disconnected')this.close('connection-lost');};
   pc.ondatachannel=e=>{if(role!=='guest'||this.channel){e.channel.close();this.close('unexpected-channel');return;}this.bind(e.channel);};
   if(role==='host')this.bind(pc.createDataChannel(this.wireLabel,{ordered:true}));
   this.pairingTimer=this.timer(()=>this.close('pairing-timeout'),this.timeoutMs*2);
  }
  bind(channel){
   if(channel.label!==this.wireLabel||channel.ordered!==true||channel.maxPacketLifeTime!=null||channel.maxRetransmits!=null){channel.close();this.close('invalid-channel');return;}
   this.channel=channel;
   channel.onopen=()=>{if(this.closed)return;this.state='handshake';try{this.send('hello',this.helloPayload());}catch(e){this.close(e.code||'handshake-failed');return;}this.timer(()=>{if(['handshake','negotiating'].includes(this.state))this.close('handshake-timeout');},this.timeoutMs);};
   channel.onmessage=e=>this.receive(e.data);
   channel.onclose=()=>this.close('peer-closed');channel.onerror=()=>this.close('channel-error');
  }
  async gathered(){
   this.guard();const pc=this.pc;if(pc.iceGatheringState==='complete')return;
   await new Promise((resolve,reject)=>{
    const abort=()=>finish(fail('session-closed'));
    const changed=()=>{if(pc.iceGatheringState==='complete')finish();};
    const finish=error=>{pc.removeEventListener('icegatheringstatechange',changed);this.clearTimer(timer);this.waiters.delete(abort);error?reject(error):resolve();};
    const timer=this.timer(()=>finish(fail('ice-timeout')),this.timeoutMs);this.waiters.add(abort);pc.addEventListener('icegatheringstatechange',changed);changed();
   });this.guard();
  }
  async createOffer(){
   this.init('host',randomId());
   try{await this.pc.setLocalDescription(await this.pc.createOffer());await this.gathered();return this.code('offer');}catch(e){this.close(e.code||'offer-failed');throw e;}
  }
  async acceptOffer(code){
   const v=decode(code,'offer',this.wireVersion);if(v.rules!==this.rules)throw fail('incompatible-rules');this.init('guest',v.room);
   try{await this.pc.setRemoteDescription({type:'offer',sdp:v.sdp});this.guard();await this.pc.setLocalDescription(await this.pc.createAnswer());await this.gathered();return this.code('answer');}catch(e){this.close(e.code||'answer-failed');throw e;}
  }
  async acceptAnswer(code){
   this.guard();if(this.role!=='host'||this.state!=='pairing'||this.pc.remoteDescription||this.answerPending)throw fail('unexpected-answer');
   const v=decode(code,'answer',this.wireVersion);if(v.room!==this.room)throw fail('wrong-room');if(v.rules!==this.rules)throw fail('incompatible-rules');
   this.answerPending=true;
   try{await this.pc.setRemoteDescription({type:'answer',sdp:v.sdp});this.guard();}catch(e){this.close(e.code||'answer-failed');throw e;}
  }
  code(type){this.guard();return encode({v:this.wireVersion,room:this.room,rules:this.rules,type,sdp:this.pc.localDescription.sdp});}
  send(type,payload){
   this.guard();if(this.channel?.readyState!=='open')throw fail('channel-not-open');
   const raw=JSON.stringify({v:this.wireVersion,room:this.room,seq:this.seq+1,type,payload});
   if(new TextEncoder().encode(raw).length>MAX_PACKET||this.channel.bufferedAmount>32768){this.close('send-overflow');throw fail('send-overflow');}
   try{this.channel.send(raw);}catch{this.close('send-failed');throw fail('send-failed');}this.seq++;
  }
  receive(raw){
   if(this.closed)return;
   try{
    if(typeof raw!=='string'||raw.length>MAX_PACKET||new TextEncoder().encode(raw).length>MAX_PACKET)throw fail('invalid-packet');const m=JSON.parse(raw);
    if(!exact(m,['v','room','seq','type','payload'])||m.v!==this.wireVersion||m.room!==this.room||!Number.isSafeInteger(m.seq)||m.seq!==this.remoteSeq+1)throw fail('invalid-packet');
    this.receivePacket(m);
   }catch(e){this.close(e.code||'invalid-packet');}
  }
  receivePacket(m){
    if(m.type==='hello'){
     if(this.state!=='handshake'||this.remote||!exact(m.payload,['rules','roster'])||m.payload.rules!==this.rules)throw fail('invalid-handshake');
     this.remote=roster(m.payload.roster,this.catalog);this.state='lobby';this.clearTimer(this.pairingTimer);this.remoteSeq=m.seq;this.emit('connected',{role:this.role,remote:structuredClone(this.remote)});return;
    }
    if(this.state!=='lobby')throw fail('unexpected-packet');
    if(m.type==='ready'){
     if(!exact(m.payload,['ready'])||typeof m.payload.ready!=='boolean')throw fail('invalid-ready');
     this.remoteReady=m.payload.ready;this.remoteSeq=m.seq;this.emit('ready',{local:this.localReady,remote:this.remoteReady});return;
    }
    if(m.type==='leave'&&exact(m.payload,[])){this.remoteSeq=m.seq;this.close('peer-left');return;}
    throw fail('unknown-packet');
  }
  ready(value){this.guard();if(this.state!=='lobby'||typeof value!=='boolean')throw fail('not-in-lobby');this.send('ready',{ready:value});this.localReady=value;this.emit('ready',{local:value,remote:this.remoteReady});}
  close(reason='cancelled'){
   if(this.closed)return;const wasOpen=this.channel?.readyState==='open';
   if(wasOpen&&reason==='cancelled')try{this.send('leave',{});}catch{}
   if(this.closed)return;
   this.closed=true;this.state='closed';this.localReady=this.remoteReady=false;
   for(const id of this.timers)clearTimeout(id);this.timers.clear();for(const abort of [...this.waiters])abort();
   if(this.channel){this.channel.onopen=this.channel.onmessage=this.channel.onclose=this.channel.onerror=null;this.channel.close();}
   if(this.pc){this.pc.onconnectionstatechange=this.pc.ondatachannel=null;this.pc.close();}
   this.remote=null;this.emit('closed',{reason});
  }
 }
 const api={Session,roster,decode,VERSION,MAX_CODE,MAX_PACKET};root.BBTKLAN=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
