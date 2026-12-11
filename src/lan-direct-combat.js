/* Internal symmetric direct-skill duel, deliberately separate from LAN v4.
 * A reviewed subset only. No live World, wild proxy, save, loot or EXP. */
(function(root){
 'use strict';
 const {World}=root.BBTKCore,{sourceSpec,norm}=root.BBTKBalance?{sourceSpec:root.BBTKBalance.sourceSpec,norm:root.BBTKCombat.norm}:{};
 const W=World.prototype,{createMovement}=root.BBTKLANDuelMovement;
 const ROLES=['host','guest'],DIRECT=new Set(['thundershock','quickattack','tackle','irontail']);
 const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
 const check=(ok,code)=>{if(!ok)throw Object.assign(Error(code),{code});};
 const copy=v=>structuredClone(v),other=r=>r==='host'?'guest':'host',clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function reviewed(move){
  if(!move||move.kind!=='damage'||!DIRECT.has(norm(move.move))||!move.originalRule||!move.balance)return false;
  const s=sourceSpec(move),r=move.balance;
  return !!(s?.single&&!s.timed&&!s.sequence&&!s.area&&!s.special&&!s.supportBuffs&&!s.sourceElement&&!s.hitStatus&&!s.hitStatuses&&!s.statusOnly&&!s.sourceStatusSeconds&&!s.sourceDrain&&!s.wakeSleep&&!s.sleepStrike&&!s.helpers?.length&&!r.status&&!r.drain&&!r.recoil&&!r.selfDestruct&&!r.aoe);
 }
 // Reuse the exact current owned source trait and cooldown helpers on a
 // read-only facade, never construct or tick a World or call its mutators.
 function facade(member,species,catalog){
  const ctx={team:[member],active:0,form:()=>species,catalog,data:{},pet:{},shinyPower:m=>m.shinyPower||0,sourceBuffValue:()=>0,actorStatuses:()=>({})};
  ctx.sourceTraitValue=W.sourceTraitValue;ctx.sourceDamageMultiplier=W.sourceDamageMultiplier;
  return ctx;
 }
 function cooldown(member,species,catalog,move){
  return Math.ceil(W.sourceCooldownMs.call(facade(member,species,catalog),move.cd,member));
 }
 function directAmount(attacker,defender,catalog,move){
  const a=catalog[attacker.key],d=catalog[defender.key],ctx=facade(attacker,a,catalog);
  const base=W.balancedMoveAmount.call(ctx,move,{name:defender.key},true);
  if(base===0)return 0;
  // Provisional PvP defense layer. Base DEF and type multiplier already
  // appear in balancedMoveAmount; never apply them a second time.
  const target=facade(defender,d,catalog);
  const reduction=(1+target.sourceTraitValue('bonus_def',defender)/100)*(1+target.sourceTraitValue('bonus_hp',defender)/100)*(1+defender.boost*.002)*defender.sizeScale;
  return Math.round(base/reduction*1000)/1000;
 }
 function createSkillDuel({match,arena,catalog,pokemonSizes,profile=root.BBTKCombat.profile}){
  check(typeof W.balancedMoveAmount==='function'&&typeof W.sourceCooldownMs==='function'&&typeof sourceSpec==='function','missing-combat-runtime');
  const movement=createMovement({match,arena,catalog,pokemonSizes}),sides={};
  const tiles=arena.rows.slice(),los={tileAt:(x,y)=>tiles[y]?.[x]===undefined?null:{solid:tiles[y][x]!=='.'}};
  for(const role of ROLES){
   const s=match[role];
   sides[role]={seq:0,pending:null,castAt:0,swapAt:0,team:s.team.map(m=>{
    const member=copy(m),species=catalog[m.key],moves=profile(species).active;
    check(Array.isArray(moves)&&moves.length<=6&&JSON.stringify(moves.map(x=>x.index))===JSON.stringify(m.activeMoves),'invalid-active-plan');
    return {member,hp:100,moves:moves.map(x=>({move:copy(x),supported:reviewed(x)})),recharge:{}};
   })};
  }
  let closed=false,outcome=null;
  const active=(role,frame)=>sides[role].team[frame[role].slot];
  function snapshot(){
   const frame=movement.snapshot(),view=role=>({...frame[role],lastSeq:sides[role].seq,hp:active(role,frame).hp,castAt:sides[role].castAt,swapAt:sides[role].swapAt,team:sides[role].team.map(m=>({id:m.member.id,hp:m.hp,recharge:copy(m.recharge)}))});
   return {...frame,closed,outcome,host:view('host'),guest:view('guest')};
  }
  function submit(role,v){
   if(closed)return 'closed';if(outcome)return 'finished';if(!ROLES.includes(role))return 'invalid-role';
   const frame=movement.snapshot(),s=sides[role],type=v?.type;
   if(!['move','switch','cast'].includes(type))return 'unsupported-intent';
   const keys=['digest','seq','member','type',...(type==='move'?['dx','dy']:['slot'])];
   if(!exact(v,keys)||v.digest!==match.digest||!int(v.seq,1,Number.MAX_SAFE_INTEGER)||v.seq!==s.seq+1||v.member!==frame[role].member)return 'invalid-intent';
   if(type==='move'&&(!int(v.dx,-1,1)||!int(v.dy,-1,1)||Math.max(Math.abs(v.dx),Math.abs(v.dy))!==1))return 'invalid-direction';
   if(type==='switch'&&(!int(v.slot,0,s.team.length-1)||v.slot===frame[role].slot))return 'invalid-switch';
   if(type==='cast'&&!int(v.slot,0,5))return 'invalid-slot';
   s.seq=v.seq;if(s.pending)return 'busy';s.pending=copy(v);return 'queued';
  }
  function advance(){
   if(closed||outcome)return [];
   const before=movement.snapshot(),tickMs=before.clockMs+root.BBTKLANDuelMovement.TICK_MS,results=[],queued={},casts={};
   for(const role of ROLES){
    const s=sides[role],v=s.pending;s.pending=null;if(!v)continue;
    const result={role,seq:v.seq,type:v.type,accepted:false,reason:'blocked'};results.push(result);
    if(v.member!==before[role].member){result.reason='stale-member';continue;}
    const m=active(role,before);
    if(v.type==='switch'&&s.team[v.slot].hp<=0){result.reason='fainted-member';continue;}
    if(v.type!=='switch'&&m.hp<=0){result.reason='fainted';continue;}
    if(v.type==='cast'){casts[role]={v,result};continue;}
    const status=movement.submit(role,{...v,seq:before[role].lastSeq+1});
    check(status==='queued','movement-invariant');queued[role]={v,result};
   }
   for(const r of movement.advance()){
    const q=queued[r.role];check(!!q,'movement-result-invariant');
    q.result.accepted=r.accepted;q.result.reason=r.reason;
    if(r.accepted&&q.v.type==='switch')sides[r.role].swapAt=tickMs+root.BBTKLANDuelMovement.SWAP_MS;
   }
   // Movement and switches resolve first. Both direct casts then read the
   // same position/member/HP snapshot; collect hits before applying either.
   const frame=movement.snapshot(),hits=[];
   for(const role of ROLES){
    const c=casts[role];if(!c)continue;
    const {v,result}=c,s=sides[role],m=active(role,frame),target=active(other(role),frame),slot=m.moves[v.slot];
    if(m.hp<=0||target.hp<=0){result.reason='fainted';continue;}
    if(!slot){result.reason='empty-slot';continue;}
    const move=slot.move;
    if(m.member.level<move.lvl){result.reason='level-locked';continue;}
    if(!slot.supported){result.reason='unsupported-skill';continue;}
    if(tickMs<s.castAt||tickMs<s.swapAt||tickMs<(m.recharge[move.index]||0)){result.reason='cooldown';continue;}
    const a={x:frame[role].x,y:frame[role].y,z:0},b={x:frame[other(role)].x,y:frame[other(role)].y,z:0};
    if(W.distance(a,b)>W.combatMoveRange(move)){result.reason='out-of-range';continue;}
    if(!W.lineOfSight.call(los,a,b)){result.reason='line-of-sight';continue;}
    const amount=directAmount(m.member,target.member,catalog,move),cd=cooldown(m.member,catalog[m.member.key],catalog,move);
    check(Number.isFinite(amount)&&amount>=0&&int(cd,1,120000),'invalid-skill-arithmetic');
    m.recharge[move.index]=tickMs+cd;s.castAt=tickMs+450;
    result.accepted=true;result.reason=amount?'ok':'immune';result.moveIndex=move.index;result.target=target.member.id;result.damage=Math.min(target.hp,amount);
    hits.push({target,damage:result.damage});
   }
   for(const hit of hits)hit.target.hp=Math.round(clamp(hit.target.hp-hit.damage,0,100)*1000)/1000;
   const alive=role=>sides[role].team.some(m=>m.hp>0);
   if(!alive('host')||!alive('guest'))outcome=alive('host')?'host':alive('guest')?'guest':'draw';
   return results;
  }
  function close(){closed=true;movement.close();for(const s of Object.values(sides))s.pending=null;}
  return Object.freeze({submit,advance,snapshot,close});
 }
 const api={reviewed,cooldown,directAmount,createSkillDuel};root.BBTKLANDirectCombat=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
