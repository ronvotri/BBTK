/* Internal LAN v5: replay the same isolated combat kernel at both ends.
 * Reuses direct reliable WebRTC and v4 fixed ticks, ACKs and backpressure.
 * No production UI, real map, account authentication or save mutations. */
(function(root){
 'use strict';
 const {LiveDuelSession}=root.BBTKLANV4,{fingerprint}=root.BBTKLANBattle;
 const {baseStepMs,TICK_MS,SWAP_MS}=root.BBTKLANDuelMovement,{createSkillDuel}=root.BBTKLANDirectCombat;
 const ROLES=['host','guest'],copy=v=>structuredClone(v),bytes=v=>new TextEncoder().encode(JSON.stringify(v));
 const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
 const fail=code=>Object.assign(Error(code),{code}),check=(ok,code)=>{if(!ok)throw fail(code);};
 function validIntent(match,frame,role,v){
  const side=frame[role],type=v?.type;
  if(!['move','switch','cast'].includes(type))return false;
  if(!exact(v,['digest','seq','member','type',...(type==='move'?['dx','dy']:['slot'])])||v.digest!==match.digest||!int(v.seq,1,Number.MAX_SAFE_INTEGER)||v.seq!==side.lastSeq+1||v.member!==side.member)return false;
  if(type==='move')return int(v.dx,-1,1)&&int(v.dy,-1,1)&&Math.max(Math.abs(v.dx),Math.abs(v.dy))===1;
  if(type==='cast')return int(v.slot,0,5);
  return int(v.slot,0,match[role].team.length-1)&&v.slot!==side.slot;
 }
 class CombatSession extends LiveDuelSession{
  constructor({profile=root.BBTKCombat.profile,sourceOwnedPassives,metronomeMatrices,...options}){
   super({...options,profile});this.combatProfile=profile;
   this.passiveData=copy(sourceOwnedPassives);this.metronomeMatrices=copy(metronomeMatrices??null);this.lateIntent=false;this.terminal=null;
  }
  get wireVersion(){return 5;}
  get wireLabel(){return 'bbtk-lan-v5';}
  // Build a detached subset of the real locally installed battle data after
  // both players lock. The caller's complete build-byte rules fingerprint
  // is still required; also bind the exact resolved inputs at activation.
  combatSetup(){
   const originals=ROLES.flatMap(r=>this.match[r].team.map(m=>m.key)),C=root.BBTKLANDirectCombat;
   // The normal canonical copy target must be locked into the same setup
   // fingerprint, including when the opposing roster contains only Shiny.
   const copies=originals.some(key=>C.isDittoSpecies(this.catalog[key]))?originals.map(key=>C.transformTarget(this.catalog,key)).filter(Boolean):[];
   const keys=[...new Set([...originals,...copies])].sort();
   const entries=keys.map(key=>{
    const species=this.catalog[key],p=this.combatProfile(species);
    // Resolve source plans before cloning: parser metadata uses a WeakMap
    // keyed by the original rule object. A detached rule no longer resolves.
    // These plans come exclusively from the locally installed catalog;
    // the peer never provides a source plan, only an intent and a digest.
    const detach=m=>{
     const plan=root.BBTKBalance.sourceSpec(m),out=copy(m);
     if(plan&&m.originalRule)out._sourceSpec=copy(plan);
     return out;
    };
    return [key,copy(species),{active:p.active.map(detach),passive:p.passive.map(detach)}];
   });
   const catalog=Object.fromEntries(entries.map(([k,s])=>[k,s]));
   const plans=Object.fromEntries(entries.map(([k,,p])=>[k,p]));
   const profile=s=>plans[s.key],sourceOwnedPassives=copy(this.passiveData);
   const rates=ROLES.map(r=>this.match[r].team.map(m=>baseStepMs(m,catalog[m.key],this.pokemonSizes)));
   const resolved=entries.map(([k,s,p])=>[k,s,p,[...p.active,...p.passive].map(m=>root.BBTKBalance.sourceSpec(m))]);
   const geometry=ROLES.map(r=>this.match[r].team.map(m=>[m.id,...[...profile(catalog[m.key]).active,...root.BBTKLANDirectCombat.reviewedPassivePlan(catalog[m.key],profile(catalog[m.key]).passive,sourceOwnedPassives).filter(p=>p.effect.kind==='timed-area').map(p=>p.move)].flatMap(move=>{
    const B=root.BBTKBalance,s=catalog[m.key],q=B.quakeGeometry(move,s,m,this.pokemonSizes),ice=B.reviewedStormGeometry(move,s,m,this.pokemonSizes),line=B.reviewedLineGeometry(move,s,m,this.pokemonSizes);
    return q||ice||line?[[move.index,(q||ice||line).tier]]:[];
   })]));
   const runtime=['LAN-combat-v1',this.rules,TICK_MS,SWAP_MS,rates,resolved,sourceOwnedPassives??null,geometry,this.metronomeMatrices];
   const arena={rows:this.arena.rows.slice(),host:[this.arena.host.x,this.arena.host.y],guest:[this.arena.guest.x,this.arena.guest.y]};
   const engine=createSkillDuel({match:this.match,arena:this.arena,catalog,pokemonSizes:this.pokemonSizes,profile,sourceOwnedPassives,metronomeMatrices:this.metronomeMatrices});
   return {engine,runtime,arena};
  }
  async activateMovement(){
   this.guard();check(this.state==='locked'&&this.movementState==='idle','movement-not-locked');
   this.movementState='preparing';this.startTimer=this.timer(()=>this.close('movement-start-timeout'),this.timeoutMs);
   let engine;
   try{
    const setup=this.combatSetup();engine=setup.engine;
    const digest=await fingerprint({runtime:bytes(setup.runtime),arena:bytes(setup.arena)});
    if(this.closed){engine.close();return false;}
    this.engine=engine;this.setup=digest;this.movementState='waiting';
    this.send('movement-ready',{digest:this.match.digest,setup:digest});
    this.maybeStartMovement();return !this.closed;
   }catch(e){engine?.close();this.close(e.code||'combat-setup-failed');throw e;}
  }
  cast(slot){check(int(slot,0,5),'invalid-slot');return this.input('cast',{slot});}
  input(type,args){
   this.guard();check(this.movementState==='active'&&!this.frame?.outcome,'combat-not-active');
   if(this.role==='host'?this.commands.host!==null:this.outstanding!==null)return false;
   const side=this.frame[this.role],v={...args,digest:this.match.digest,seq:side.lastSeq+1,member:side.member,type};
   check(validIntent(this.match,this.frame,this.role,v),'invalid-local-intent');
   if(this.role==='host'){
    check(this.engine.submit('host',v)==='queued','invalid-local-intent');this.commands.host=copy(v);
   }else{
    this.outstanding=copy(v);this.send('movement-intent',{intent:v});
    this.ackTimer=this.timer(()=>this.close('movement-ack-timeout'),this.timeoutMs);
   }
   return true;
  }
  pulse(){
   if(!this.frame?.outcome)return super.pulse();
   if(this.closed||this.role!=='host'||this.movementState!=='active')return;
   // Last frame is never stepped or sent twice. Hold the final outcome until
   // the guest's ordered ACK verifies it, or fail closed on timeout.
   if(this.frameAck===this.frame.tick){try{this.confirmTerminal();}catch(e){this.close(e.code||'combat-final-confirm-failed');}return;}
   if(this.clockNow()-this.lastProgress>=this.stallMs){this.close('combat-final-ack-timeout');return;}
   this.schedulePulse();
  }
  confirmTerminal(){
   check(this.role==='host'&&this.movementState==='active'&&this.frame?.outcome&&this.frameAck===this.frame.tick,'invalid-combat-confirm');
   // The reliable channel orders confirmation after the terminal frame.
   // The guest must not display a confirmed result merely because it sent
   // an ACK that may never reach the host.
   this.send('combat-final',{setup:this.setup,tick:this.frame.tick,outcome:this.frame.outcome});
   this.finish();
  }
  receivePacket(m){
   if(m.type==='combat-final'){
    const p=m.payload;
    check(this.role==='guest'&&this.movementState==='confirming'&&this.frame?.outcome&&exact(p,['setup','tick','outcome'])&&p.setup===this.setup&&p.tick===this.frame.tick&&p.outcome===this.frame.outcome,'invalid-combat-confirm');
    this.remoteSeq=m.seq;this.finish();return;
   }
   if(this.role==='host'&&this.frame?.outcome&&this.movementState==='active'&&m.type==='movement-intent'){
    // One already-in-flight guest command may cross the final frame. The
    // final frame is its explicit cancellation; never run a post-KO tick.
    check(!this.lateIntent&&exact(m.payload,['intent'])&&validIntent(this.match,this.frame,'guest',m.payload.intent),'invalid-terminal-intent');
    this.lateIntent=true;this.remoteSeq=m.seq;return;
   }
   super.receivePacket(m);
   if(this.closed||this.movementState!=='active'||!this.frame?.outcome)return;
   if(this.role==='guest'&&m.type==='movement-frame'){
    // Super has replayed the final tick, sent its ACK and armed the
    // watchdog. Discard canceled outstanding input, but keep the watchdog
    // until the host explicitly confirms that exact outcome.
    this.movementState='confirming';this.outstanding=null;this.clearTimer(this.ackTimer);this.ackTimer=null;
    this.emit('combat-awaiting-confirmation',{tick:this.frame.tick});
   }else if(this.role==='host'&&m.type==='movement-frame-ack'&&this.frameAck===this.frame.tick)this.confirmTerminal();
  }
  finish(){
   check(this.frame?.outcome&&(this.role==='host'?this.movementState==='active'&&this.frameAck===this.frame.tick:this.movementState==='confirming'),'invalid-combat-finish');
   this.terminal=copy(this.frame);this.movementState='finished';
   for(const id of [...this.timers])this.clearTimer(id);
   this.loopTimer=null;this.watchTimer=null;this.startTimer=null;this.ackTimer=null;this.outstanding=null;
   this.commands={host:null,guest:null};this.engine?.close();this.engine=null;
   this.emit('combat-finished',{outcome:this.terminal.outcome,frame:copy(this.terminal)});
  }
  close(reason='cancelled'){if(this.closed)return;this.terminal=null;super.close(reason);}
 }
 root.BBTKLANV5={CombatSession,VERSION:5};if(typeof module!=='undefined')module.exports=root.BBTKLANV5;
})(typeof globalThis!=='undefined'?globalThis:this);
