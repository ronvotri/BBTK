/* Internal host-authoritative movement/switch kernel for a locked practice match.
 * No World, actual map, WebRTC input binding, damage, skills or save writes.
 * Construct only from the locally validated/locked BattleSession match. */
(function(root){
 'use strict';
 const TICK_MS=50,SWAP_MS=1000,STEP_MS=375,ROLES=['host','guest'];
 const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
 const validDigest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
 const check=(ok,code)=>{if(!ok)throw Object.assign(Error(code),{code});};
 const same=(a,b)=>a.x===b.x&&a.y===b.y;
 const point=(v,w,h)=>exact(v,['x','y'])&&int(v.x,0,w-1)&&int(v.y,0,h-1);
 const copy=v=>structuredClone(v);
 // Same unmodified normal movement formula as pokemon-size.js. A later
 // reviewed combat adapter must add status, buffs, form changes and locks.
 function baseStepMs(member,species,sizes){
  const base=sizes?.species?.[species.id]||sizes?.extraSpecies?.[species.id];
  const reference=sizes?.humanSpeedReference||60,speed=base?.baseSpeed||60;
  const ms=STEP_MS*reference/speed/(2-member.sizeScale)/(root.BBTKNature?.multiplier(member,'speed')??1);
  check(Number.isFinite(ms)&&ms>0&&ms<=60000,'invalid-step-rate');
  return ms;
 }
 function makeArena(input){
  check(exact(input,['rows','host','guest'])&&Array.isArray(input.rows)&&int(input.rows.length,2,64),'invalid-arena');
  const h=input.rows.length,w=input.rows[0]?.length;
  check(int(w,2,64)&&input.rows.every(r=>typeof r==='string'&&r.length===w&&/^[.#X]+$/.test(r)),'invalid-arena');
  const rows=input.rows.slice(),tile=p=>rows[p.y]?.[p.x];
  check(point(input.host,w,h)&&point(input.guest,w,h)&&!same(input.host,input.guest)&&tile(input.host)==='.'&&tile(input.guest)==='.', 'invalid-arena-start');
  return {tile,host:copy(input.host),guest:copy(input.guest)};
 }
 function createMovement({match,arena,catalog,pokemonSizes,stepFactor=()=>1,tileBlocked=()=>false,stepMsFor=(_role,_id,base)=>base}){
  check(typeof stepFactor==='function'&&typeof tileBlocked==='function'&&typeof stepMsFor==='function','invalid-step-factor');
  check(match&&match.schema===1&&validDigest(match.digest)&&typeof match.room==='string'&&/^[a-f0-9]{32}$/.test(match.room)&&catalog&&typeof catalog==='object','invalid-match');
  const field=makeArena(arena),digest=match.digest,sides={};
  for(const role of ROLES){
   const s=match[role];
   check(s&&Array.isArray(s.team)&&int(s.team.length,1,6)&&int(s.active,0,s.team.length-1),'invalid-side');
   const team=Array.from(s.team,(m,i)=>{
    check(m&&m.id===role+':'+i&&typeof m.key==='string'&&Object.hasOwn(catalog,m.key)&&m.hp===100&&Number.isFinite(m.sizeScale)&&m.sizeScale>=.9&&m.sizeScale<=1.1,'invalid-member');
    return {id:m.id,key:m.key,stepMs:baseStepMs(m,catalog[m.key],pokemonSizes)};
   });
   sides[role]={team,active:s.active,pos:field[role],nextAt:0,lastSeq:0,pending:null};
  }
  let tick=0,closed=false;
  const now=()=>tick*TICK_MS,tile=p=>tileBlocked(p,now())?'X':field.tile(p);
  const active=s=>s.team[s.active];
  const stepMs=(role,s)=>{const m=active(s),ms=stepMsFor(role,m.id,m.stepMs);check(Number.isFinite(ms)&&ms>0&&ms<=60000,'invalid-step-rate');return ms;};
  function snapshot(){
   const view=s=>({member:active(s).id,key:active(s).key,slot:s.active,x:s.pos.x,y:s.pos.y,nextAt:s.nextAt,lastSeq:s.lastSeq});
   return {digest,tick,clockMs:now(),closed,host:view(sides.host),guest:view(sides.guest)};
  }
  // The transport adapter supplies the role from the actual connection.
  // Never infer role from payload. Invalid packets cannot advance the clock.
  function submit(role,v){
   if(closed)return 'closed';
   if(!ROLES.includes(role))return 'invalid-role';
   const s=sides[role],move=v?.type==='move',swap=v?.type==='switch';
   if(!move&&!swap)return 'unsupported-intent';
   const keys=['digest','seq','member','type',...(move?['dx','dy']:['slot'])];
   if(!exact(v,keys)||v.digest!==digest||!int(v.seq,1,Number.MAX_SAFE_INTEGER)||v.seq!==s.lastSeq+1||typeof v.member!=='string'||v.member!==active(s).id)return 'invalid-intent';
   if(move&&(!int(v.dx,-1,1)||!int(v.dy,-1,1)||Math.max(Math.abs(v.dx),Math.abs(v.dy))!==1))return 'invalid-direction';
   if(swap&&(!int(v.slot,0,s.team.length-1)||v.slot===s.active))return 'invalid-switch';
   // Consume valid sequential inputs even when busy; never keep an unbounded
   // command queue or apply an old movement after a later member switch.
   s.lastSeq=v.seq;
   if(s.pending)return 'busy';
   s.pending=copy(v);return 'queued';
  }
  function walk(s,other,v){
   const from=s.pos,to={x:from.x+v.dx,y:from.y+v.dy};
   if(tile(to)!=='.'||same(to,other.pos))return null;
   if(v.dx&&v.dy){
    const a={x:from.x+v.dx,y:from.y},b={x:from.x,y:from.y+v.dy};
    if(same(a,other.pos)||same(b,other.pos))return null;
    const ta=tile(a),tb=tile(b);
    // Owner rule: two dry static blocked sides may meet diagonally. A
    // single blocked side, forbidden tile or out-of-bounds side may not.
    if(!((ta==='.'&&tb==='.')||(ta==='#'&&tb==='#')))return null;
   }
   return to;
  }
  function advance(){
   if(closed)return [];
   check(tick<Math.floor(Number.MAX_SAFE_INTEGER/TICK_MS)-2000,'tick-overflow');
   tick++;
   const actions={},results=[];
   // Calculate both proposed destinations from the same pre-tick positions.
   // Neither player's packet arrival order grants collision priority.
   for(const role of ROLES){
    const s=sides[role],other=sides[role==='host'?'guest':'host'],v=s.pending;
    s.pending=null;if(!v)continue;
    const result={role,seq:v.seq,type:v.type,accepted:false,reason:'blocked'};
    results.push(result);
    if(v.member!==active(s).id){result.reason='stale-member';continue;}
    if(now()<s.nextAt){result.reason='cooldown';continue;}
    if(v.type==='switch'){actions[role]={v,result};continue;}
    const to=walk(s,other,v);
    if(to)actions[role]={v,to,result};
   }
   const h=actions.host,g=actions.guest;
   if(h?.to&&g?.to&&same(h.to,g.to)){
    h.result.reason=g.result.reason='simultaneous-collision';delete actions.host;delete actions.guest;
   }
   for(const role of ROLES){
    const s=sides[role],action=actions[role];if(!action)continue;
    const {v,to,result}=action;
    if(v.type==='switch'){s.active=v.slot;s.nextAt=now()+SWAP_MS;}
    else{const factor=stepFactor(role,active(s).id,now());check(Number.isFinite(factor)&&factor>=1&&factor<=4,'invalid-step-factor');s.pos=to;s.nextAt=now()+Math.ceil(stepMs(role,s)*Math.hypot(v.dx,v.dy)*factor);}
    result.accepted=true;result.reason='ok';
   }
   return results;
  }
  // Internal post-combat landing batch. Not a network intent; the combat
  // kernel alone computes legal source destinations. Validate against the
  // same pre-landing positions and reject both conflicting proposals.
  function resolveLandings(requests){
   const out={},proposed={};
   if(closed)return out;
   for(const role of ROLES){
    const q=requests[role];if(!q)continue;
    const s=sides[role],opp=sides[role==='host'?'guest':'host'];
    out[role]='blocked';
    if(q.member!==active(s).id||q.target!==active(opp).id||!same(q.from,s.pos)||!point(q.to,arena.rows[0].length,arena.rows.length)||tile(q.to)!=='.'||same(q.to,opp.pos))continue;
    proposed[role]=q.to;out[role]='ok';
   }
   if(proposed.host&&proposed.guest&&same(proposed.host,proposed.guest)){delete proposed.host;delete proposed.guest;out.host=out.guest='simultaneous-collision';}
   for(const role of ROLES)if(proposed[role])sides[role].pos=copy(proposed[role]);
   return out;
  }
  // Internal status-driven single cardinal step, no input or wire sequence.
  // Reuse ordinary walk/collision/cooldown rules and simultaneous commit.
  function resolveStatusSteps(requests){
   const out={},proposed={};if(closed)return out;
   for(const role of ROLES){
    const v=requests[role];if(!v)continue;const s=sides[role],opp=sides[role==='host'?'guest':'host'];
    out[role]='blocked';
    if(v.member!==active(s).id||now()<s.nextAt||!int(v.dx,-1,1)||!int(v.dy,-1,1)||Math.abs(v.dx)+Math.abs(v.dy)!==1)continue;
    const to=walk(s,opp,v);if(!to)continue;proposed[role]=to;out[role]='ok';
   }
   if(proposed.host&&proposed.guest&&same(proposed.host,proposed.guest)){delete proposed.host;delete proposed.guest;out.host=out.guest='simultaneous-collision';}
   for(const role of ROLES)if(proposed[role]){const s=sides[role],factor=stepFactor(role,active(s).id,now());check(Number.isFinite(factor)&&factor>=1&&factor<=4,'invalid-step-factor');s.pos=proposed[role];s.nextAt=now()+Math.ceil(stepMs(role,s)*factor);}
   return out;
  }
  function close(){closed=true;for(const s of Object.values(sides))s.pending=null;}
  return Object.freeze({submit,advance,snapshot,resolveLandings,resolveStatusSteps,close});
 }
 const api=Object.freeze({TICK_MS,SWAP_MS,baseStepMs,createMovement});
 root.BBTKLANDuelMovement=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
