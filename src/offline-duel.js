/* Transport-free local duel adapter. Same engine, contract and arena UI as
 * LAN; no RTCPeerConnection, sockets, save/reward writes or AI stat bonuses. */
(function(root){
 'use strict';
 const check=(ok,code)=>{if(!ok)throw Object.assign(Error(code),{code});},copy=v=>structuredClone(v);
 const TICK=root.BBTKLANDuelMovement.TICK_MS;
 async function create({world,name,slots,arena,opponent,onEvent=()=>{},manualClock=false}){
  check(opponent&&typeof opponent.name==='string'&&Array.isArray(opponent.team)&&typeof onEvent==='function','invalid-ai-opponent');
  const preset=copy(opponent),runtime=await root.BBTKDuelRuntime.prepare({world,name,slots,arena});
  const {rules,catalog,profile,sourceOwnedPassives,pokemonSizes,metronomeMatrices,local,arena:field,contract,describe}=runtime;
  const remote=contract.project(preset.name,preset.team,preset.active??0),localKit=describe(local),remoteKit=describe(remote);
  const room=Array.from(root.crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  const plan=await contract.propose(room,local,remote);
  let state='lobby',phase='idle',closed=false,engine=null,frame=null,terminal=null,timer=null,pending=false,approving=false;
  const emit=(type,data={})=>onEvent(copy({type,...data}));
  function view(){return copy({mode:'ai',rules,state,role:'host',phase,closed,local,remote,digest:plan.digest,localReady:state==='locked',remoteReady:true,localKit,remoteKit,frame,terminal});}
  async function approve(digest){
   check(!closed&&state==='lobby'&&!approving&&digest===plan.digest,'invalid-local-approval');approving=true;
   try{
    const match=await contract.lock(room,local,remote,{host:digest,guest:digest});
    if(closed)return false;
    engine=root.BBTKLANDirectCombat.createSkillDuel({match,arena:field,catalog,profile,sourceOwnedPassives,pokemonSizes,metronomeMatrices});state='locked';emit('locked');return true;
   }finally{approving=false;}
  }
  const trainer=root.BBTKOfflineTrainer.create({catalog,profile,arena:field,kit:remoteKit,pokemonSizes,team:remote.team});
  function send(role,action){
   const s=frame[role],intent={...action,digest:frame.digest,member:s.member,seq:s.lastSeq+1};
   return engine.submit(role,intent)==='queued';
  }
  function command(action){
   if(closed||phase!=='active'||pending||frame.outcome)return false;
   if(!send('host',action))return false;pending=true;return true;
  }
  function tick(){
   if(closed||phase!=='active')return false;
   // Both decisions read the pre-tick frame; queued human input is not
   // visible to the AI. Its reaction cadence is 250ms, not per-frame spam.
   if(frame.tick%5===0){const action=trainer.choose(copy(frame));if(action)send('guest',action);}
   const results=engine.advance();frame=engine.snapshot();pending=false;
   if(frame.outcome){terminal=copy(frame);phase='finished';engine.close();engine=null;}
   emit('movement-frame',{frame,results});
   if(terminal&&!closed)emit('combat-finished',{outcome:terminal.outcome,frame:terminal});
   return true;
  }
  function schedule(){
   if(closed||phase!=='active'||manualClock)return;
   timer=root.setTimeout(()=>{timer=null;if(!root.document?.hidden){try{tick();}catch(e){close(e.code||'ai-simulation-error');return;}}schedule();},TICK);
  }
  function start(){
   check(!closed&&state==='locked'&&phase==='idle','movement-not-locked');
   frame=engine.snapshot();phase='active';emit('movement-start',{frame});schedule();return true;
  }
  function close(reason='cancelled'){
   if(closed)return;closed=true;state='closed';phase='closed';if(timer!==null)root.clearTimeout(timer);timer=null;engine?.close();engine=null;frame=null;terminal=null;pending=false;emit('closed',{reason});
  }
  return Object.freeze({view,approve,start,move:(dx,dy)=>command({type:'move',dx,dy}),cast:slot=>command({type:'cast',slot}),switchMember:slot=>command({type:'switch',slot}),close,...(manualClock?{step:tick}:{})});
 }
 root.BBTKOfflineDuel=Object.freeze({create});
})(typeof globalThis!=='undefined'?globalThis:this);
