/* Internal LAN v2: immutable roster exchange and mutually accepted match.
 * Does not start combat, touch a World, authenticate accounts or verify ownership.
 * The caller must supply a fingerprint of the complete shared rules/arena bytes. */
(function(root){
 'use strict';
 const {Session}=root.BBTKLAN, {createContract}=root.BBTKLANBattle;
 const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 const digest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
 const fail=code=>Object.assign(new Error(code),{code});
 const freeze=v=>{if(v&&typeof v==='object'){for(const k of Object.keys(v))freeze(v[k]);Object.freeze(v);}return v;};
 class BattleSession extends Session{
  constructor({rules,catalog,profile,local,...options}){
   const contract=createContract({rules,catalog,profile}),snapshot=contract.validate(local);
   // Reuse the v1 transport setup, not its v1 roster handshake.
   super({...options,rules,catalog,local:{name:snapshot.name,team:snapshot.team.map(({key,level,boost,sizeScale,gender})=>({key,level,boost,sizeScale,gender}))}});
   this.contract=contract;this.local=freeze(snapshot);this.plan=null;this.remoteProposal=null;this.match=null;
  }
  get wireVersion(){return 2;}
  get wireLabel(){return 'bbtk-lan-v2';}
  helloPayload(){return {rules:this.rules,snapshot:this.local};}
  sides(){return this.role==='host'?[this.local,this.remote]:[this.remote,this.local];}
  receivePacket(m){
   if(m.type==='leave'&&exact(m.payload,[])&&['handshake','negotiating','lobby','locking','locked'].includes(this.state)){
    this.remoteSeq=m.seq;this.close('peer-left');return;
   }
   if(m.type==='hello'){
    if(this.state!=='handshake'||this.remote||!exact(m.payload,['rules','snapshot'])||m.payload.rules!==this.rules)throw fail('invalid-handshake');
    this.remote=freeze(this.contract.validate(m.payload.snapshot));this.remoteSeq=m.seq;this.state='negotiating';
    this.prepareProposal();return;
   }
   if(m.type==='proposal'){
    if(this.state!=='negotiating'||this.remoteProposal!==null||!exact(m.payload,['digest'])||!digest(m.payload.digest))throw fail('invalid-proposal');
    this.remoteProposal=m.payload.digest;this.remoteSeq=m.seq;this.maybeLobby();return;
   }
   if(m.type==='approve'){
    if(this.state!=='lobby'||this.remoteReady||!exact(m.payload,['digest'])||m.payload.digest!==this.plan?.digest)throw fail('invalid-approval');
    this.remoteReady=true;this.remoteSeq=m.seq;this.emitApproval();this.maybeLock();return;
   }
   throw fail('unexpected-packet');
  }
  async prepareProposal(){
   try{
    const [host,guest]=this.sides(),plan=await this.contract.propose(this.room,host,guest);
    if(this.closed||this.state!=='negotiating')return;
    this.plan=freeze(plan);
    this.send('proposal',{digest:plan.digest});this.maybeLobby();
   }catch(e){this.close(e.code||'proposal-failed');}
  }
  maybeLobby(){
   if(this.closed||this.state!=='negotiating'||!this.plan||!this.remoteProposal)return;
   if(this.plan.digest!==this.remoteProposal)throw fail('proposal-mismatch');
   this.state='lobby';this.clearTimer(this.pairingTimer);
   this.emit('connected',{role:this.role,remote:structuredClone(this.remote),digest:this.plan.digest});
  }
  ready(){throw fail('explicit-approval-required');}
  approve(value){
   this.guard();
   if(this.state!=='lobby'||this.localReady||value!==this.plan?.digest)throw fail('invalid-local-approval');
   this.send('approve',{digest:value});this.localReady=true;this.emitApproval();this.maybeLock();
  }
  emitApproval(){this.emit('approval',{local:this.localReady,remote:this.remoteReady,digest:this.plan?.digest});}
  async maybeLock(){
   if(this.closed||this.state!=='lobby'||!this.localReady||!this.remoteReady)return;
   this.state='locking';const plan=this.plan;
   try{
    const match=await this.contract.lock(this.room,plan.host,plan.guest,{host:plan.digest,guest:plan.digest});
    if(this.closed||this.state!=='locking'||this.plan!==plan)return;
    this.match=freeze(match);this.state='locked';
    // A locked snapshot is not permission to run a battle simulation yet.
    this.emit('locked',{match:structuredClone(this.match)});
   }catch(e){this.close(e.code||'match-lock-failed');}
  }
  close(reason='cancelled'){
   if(this.closed)return;
   this.plan=null;this.remoteProposal=null;this.match=null;
   super.close(reason);
  }
 }
 const api={BattleSession,VERSION:2};root.BBTKLANV2=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
