/* Internal LAN v4: automatically paced, bounded host movement stream.
 * No combat/skills, prediction, production map, game UI or save writes. */
(function(root){
 'use strict';
 const {DuelSession}=root.BBTKLANV3,{TICK_MS}=root.BBTKLANDuelMovement;
 const MAX_IN_FLIGHT=8,DEFAULT_STALL_MS=3000;
 const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 const fail=code=>Object.assign(Error(code),{code});
 const check=(ok,code)=>{if(!ok)throw fail(code);};
 class LiveDuelSession extends DuelSession{
  constructor({stallMs=DEFAULT_STALL_MS,...options}){
   check(Number.isInteger(stallMs)&&stallMs>=500&&stallMs<=15000,'invalid-live-timeout');
   super(options);
   this.stallMs=stallMs;this.frameAck=-1;this.lastProgress=null;
   this.lastPulse=null;this.loopTimer=null;this.watchTimer=null;
  }
  get wireVersion(){return 4;}
  get wireLabel(){return 'bbtk-lan-v4';}
  clockNow(){return root.performance.now();}
  maybeStartMovement(){
   super.maybeStartMovement();
   if(!this.closed&&this.role==='host'&&this.movementState==='active'&&this.lastPulse===null){
    this.lastProgress=this.lastPulse=this.clockNow();this.schedulePulse();
   }
  }
  schedulePulse(){
   if(this.closed||this.movementState!=='active'||this.loopTimer!==null)return;
   this.loopTimer=this.timer(()=>{this.loopTimer=null;this.pulse();},TICK_MS);
  }
  pulse(){
   if(this.closed||this.role!=='host'||this.movementState!=='active')return;
   try{
    const now=this.clockNow(),tick=this.frame.tick;
    check(Number.isFinite(now)&&now>=this.lastPulse,'invalid-clock');
    // If a suspended/backgrounded host wakes far later, terminate rather
    // than compressing seconds of game actions into one callback.
    check(now-this.lastPulse<this.stallMs,'host-scheduler-stalled');
    this.lastPulse=now;
    if(this.frameAck<tick)check(now-this.lastProgress<this.stallMs,'movement-frame-ack-timeout');
    // Initial frame must be verified by the guest. Never exceed the bounded
    // in-flight window; backpressure slows simulation, never skips a tick.
    if(this.frameAck>=0&&tick-this.frameAck<MAX_IN_FLIGHT){
     if(this.frameAck===tick)this.lastProgress=now;
     super.step();
    }
    this.schedulePulse();
   }catch(e){this.close(e.code||'live-step-failed');}
  }
  step(){throw fail('live-clock-owns-step');}
  sendFrameAck(){
   this.send('movement-frame-ack',{setup:this.setup,tick:this.frame.tick});
   this.armGuestWatchdog();
  }
  armGuestWatchdog(){
   if(this.closed)return;
   this.clearTimer(this.watchTimer);
   this.watchTimer=this.timer(()=>{this.watchTimer=null;this.close('host-frame-timeout');},this.stallMs);
  }
  receivePacket(m){
   if(m.type==='movement-frame-ack'){
    const p=m.payload;
    check(this.role==='host'&&this.movementState==='active'&&exact(p,['setup','tick'])&&p.setup===this.setup&&Number.isSafeInteger(p.tick)&&p.tick===this.frameAck+1&&p.tick<=this.frame.tick,'invalid-frame-ack');
    this.frameAck=p.tick;this.lastProgress=this.clockNow();this.remoteSeq=m.seq;return;
   }
   super.receivePacket(m);
   // Acknowledge only after the inherited deterministic verification succeeds.
   if(!this.closed&&this.role==='guest'&&this.movementState==='active'&&['movement-start','movement-frame'].includes(m.type))this.sendFrameAck();
  }
  close(reason='cancelled'){
   if(this.closed)return;
   this.loopTimer=null;this.watchTimer=null;this.lastPulse=null;this.lastProgress=null;this.frameAck=-1;
   super.close(reason);
  }
 }
 root.BBTKLANV4={LiveDuelSession,VERSION:4,MAX_IN_FLIGHT,DEFAULT_STALL_MS};if(typeof module!=='undefined')module.exports=root.BBTKLANV4;
})(typeof globalThis!=='undefined'?globalThis:this);
