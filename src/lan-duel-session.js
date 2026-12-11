/* Internal LAN v3: host ticks and authoritative movement frames.
 * Guest independently replays both roles' accepted input batches. This is
 * movement only, not a damage engine or player-accessible LAN game. */
(function(root){
 'use strict';
 const {BattleSession}=root.BBTKLANV2,{fingerprint}=root.BBTKLANBattle;
 const {createMovement,baseStepMs,TICK_MS,SWAP_MS}=root.BBTKLANDuelMovement;
 const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
 const fail=code=>Object.assign(Error(code),{code});
 const check=(ok,code)=>{if(!ok)throw fail(code);};
 const copy=v=>structuredClone(v),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const bytes=v=>new TextEncoder().encode(JSON.stringify(v));
 const roles=['host','guest'];
 class DuelSession extends BattleSession{
  constructor({arena,pokemonSizes,...options}){
   super(options);
   this.arena=copy(arena);this.pokemonSizes=copy(pokemonSizes);
   this.movementState='idle';this.setup=null;this.remoteSetup=null;
   this.engine=null;this.frame=null;this.commands={host:null,guest:null};
   this.outstanding=null;this.ackTimer=null;this.startTimer=null;
  }
  get wireVersion(){return 3;}
  get wireLabel(){return 'bbtk-lan-v3';}
  view(){return this.frame?copy(this.frame):null;}
  async activateMovement(){
   this.guard();check(this.state==='locked'&&this.movementState==='idle','movement-not-locked');
   this.movementState='preparing';
   this.startTimer=this.timer(()=>this.close('movement-start-timeout'),this.timeoutMs);
   try{
    // Capture actual numeric step rates and arena bytes before async hashing.
    const engine=createMovement({match:this.match,arena:this.arena,catalog:this.catalog,pokemonSizes:this.pokemonSizes});
    const rates=roles.map(role=>this.match[role].team.map(m=>baseStepMs(m,this.catalog[m.key],this.pokemonSizes)));
    const arena={rows:this.arena.rows.slice(),host:[this.arena.host.x,this.arena.host.y],guest:[this.arena.guest.x,this.arena.guest.y]};
    const setup=await fingerprint({runtime:bytes(['LAN-movement-v1',TICK_MS,SWAP_MS,rates]),arena:bytes(arena)});
    if(this.closed){engine.close();return false;}
    this.engine=engine;this.setup=setup;this.movementState='waiting';
    this.send('movement-ready',{digest:this.match.digest,setup});
    this.maybeStartMovement();return !this.closed;
   }catch(e){this.close(e.code||'movement-setup-failed');throw e;}
  }
  maybeStartMovement(){
   if(this.closed||this.movementState!=='waiting'||!this.remoteSetup)return;
   check(this.setup===this.remoteSetup,'movement-setup-mismatch');
   if(this.role!=='host')return;
   this.frame=this.engine.snapshot();this.movementState='active';
   this.clearTimer(this.startTimer);this.send('movement-start',{setup:this.setup,frame:this.frame});
   this.emit('movement-start',{frame:this.view()});
  }
  receivePacket(m){
   const p=m.payload;
   if(m.type==='movement-ready'){
    check(['locking','locked'].includes(this.state)&&this.remoteSetup===null&&exact(p,['digest','setup'])&&p.digest===this.plan?.digest&&hex(p.setup),'invalid-movement-ready');
    this.remoteSetup=p.setup;this.remoteSeq=m.seq;this.maybeStartMovement();return;
   }
   if(m.type==='movement-start'){
    check(this.role==='guest'&&this.movementState==='waiting'&&this.setup===this.remoteSetup&&exact(p,['setup','frame'])&&p.setup===this.setup&&same(p.frame,this.engine.snapshot()),'invalid-movement-start');
    this.frame=copy(p.frame);this.movementState='active';this.remoteSeq=m.seq;this.clearTimer(this.startTimer);
    this.emit('movement-start',{frame:this.view()});return;
   }
   if(m.type==='movement-intent'){
    check(this.role==='host'&&this.movementState==='active'&&this.commands.guest===null&&exact(p,['intent']),'invalid-movement-intent');
    check(this.engine.submit('guest',p.intent)==='queued','invalid-guest-intent');
    this.commands.guest=copy(p.intent);this.remoteSeq=m.seq;return;
   }
   if(m.type==='movement-frame'){
    check(this.role==='guest'&&this.movementState==='active','unexpected-movement-frame');
    this.acceptFrame(p);this.remoteSeq=m.seq;this.emit('movement-frame',{frame:this.view(),results:copy(p.results)});return;
   }
   return super.receivePacket(m);
  }
  acceptFrame(p){
   check(exact(p,['setup','commands','frame','results'])&&p.setup===this.setup&&exact(p.commands,roles),'invalid-frame');
   const batch=p.commands;
   // Guest's own command may be delayed, but cannot be invented, replaced,
   // repeated or silently acknowledged by the host.
   if(batch.guest!==null)check(this.outstanding!==null&&same(batch.guest,this.outstanding),'guest-intent-mismatch');
   for(const role of roles)if(batch[role]!==null)check(this.engine.submit(role,batch[role])==='queued','invalid-frame-command');
   const results=this.engine.advance(),frame=this.engine.snapshot();
   check(same(frame,p.frame)&&same(results,p.results),'movement-desync');
   this.frame=frame;
   if(batch.guest!==null){this.outstanding=null;this.clearTimer(this.ackTimer);this.ackTimer=null;}
  }
  move(dx,dy){
   check(Number.isInteger(dx)&&Number.isInteger(dy)&&Math.max(Math.abs(dx),Math.abs(dy))===1,'invalid-direction');
   return this.input('move',{dx,dy});
  }
  switchMember(slot){
   check(Number.isInteger(slot)&&slot>=0&&slot<(this.match?.[this.role]?.team.length||0)&&slot!==this.frame?.[this.role]?.slot,'invalid-switch');
   return this.input('switch',{slot});
  }
  input(type,args){
   this.guard();check(this.movementState==='active','movement-not-active');
   if(this.role==='host'?this.commands.host!==null:this.outstanding!==null)return false;
   const side=this.frame[this.role],v={digest:this.match.digest,seq:side.lastSeq+1,member:side.member,type,...args};
   // Only the two typed public entrypoints may create a local intent.
   check(type==='move'?exact(v,['digest','seq','member','type','dx','dy'])&&Number.isInteger(v.dx)&&Number.isInteger(v.dy)&&Math.max(Math.abs(v.dx),Math.abs(v.dy))===1:type==='switch'&&exact(v,['digest','seq','member','type','slot'])&&Number.isInteger(v.slot)&&v.slot>=0&&v.slot<this.match[this.role].team.length&&v.slot!==side.slot,'invalid-local-intent');
   if(this.role==='host'){
    check(this.engine.submit('host',v)==='queued','invalid-local-intent');this.commands.host=copy(v);
   }else{
    this.outstanding=copy(v);this.send('movement-intent',{intent:v});
    this.ackTimer=this.timer(()=>this.close('movement-ack-timeout'),this.timeoutMs);
   }
   return true;
  }
  // Trusted host caller advances one fixed simulation tick. No wall clock
  // scheduler, prediction or rendering is attached in this internal milestone.
  step(){
   this.guard();check(this.role==='host'&&this.movementState==='active','host-step-only');
   const commands=this.commands,results=this.engine.advance();
   this.commands={host:null,guest:null};this.frame=this.engine.snapshot();
   this.send('movement-frame',{setup:this.setup,commands,frame:this.frame,results});
   this.emit('movement-frame',{frame:this.view(),results:copy(results)});return this.view();
  }
  close(reason='cancelled'){
   if(this.closed)return;
   this.engine?.close();this.engine=null;this.frame=null;this.commands={host:null,guest:null};
   this.outstanding=null;this.setup=null;this.remoteSetup=null;this.movementState='closed';
   super.close(reason);
  }
 }
 root.BBTKLANV3={DuelSession,VERSION:3};if(typeof module!=='undefined')module.exports=root.BBTKLANV3;
})(typeof globalThis!=='undefined'?globalThis:this);
