/* Internal LAN practice-duel contract. Not loaded by production or protocol v1.
 * The trusted caller supplies the installed catalog and actual combat profile.
 * No World construction, save import, inventory or simulation occurs here. */
(function(root){
 'use strict';
 const SCHEMA=1,HEX=/^[a-f0-9]{64}$/,ROOM=/^[a-f0-9]{32}$/;
 const bounds={bonus_atk:25,bonus_def:15,bonus_hp:35,bonus_cd:10};
 const types=new Set(['none','fire','water','electric','grass','bug','rock','ground','psychic','ghost','dark','flying','fighting','poison','steel','dragon','normal','ice','all']);
 const memberKeys=['key','level','boost','sizeScale','gender','shinyPower','nature','sourceTraits','activeMoves','passiveMoves'];
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const exact=(v,keys)=>object(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
 const hex=v=>typeof v==='string'&&HEX.test(v);
 const check=(ok,code)=>{if(!ok){const e=new Error(code);e.code=code;throw e;}};
 const neutral=()=>({bonus_atk:0,bonus_def:0,bonus_hp:0,bonus_cd:0,restype:'none',respoint:0});
 const encode=v=>new TextEncoder().encode(JSON.stringify(v));
 async function sha(bytes){
  check(bytes instanceof Uint8Array&&bytes.byteLength>0,'invalid-rules-bytes');
  const digest=await root.crypto.subtle.digest('SHA-256',bytes);
  return [...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
 }
 // Conservative exact-byte compatibility, NOT a list of all current combat rules.
 // Future packaging must supply the complete shared LAN runtime/rules and arena
 // byte streams; hash differences intentionally reject even compatible builds.
 async function fingerprint({runtime,arena}){
  const [runtimeHash,arenaHash]=await Promise.all([sha(runtime),sha(arena)]);
  return sha(encode(['BBTK-LAN-RULES',SCHEMA,runtimeHash,arenaHash]));
 }
 function traits(v){
  check(exact(v,[...Object.keys(bounds),'restype','respoint']),'invalid-traits');
  const out={};
  for(const [key,max] of Object.entries(bounds)){check(int(v[key],0,max),'invalid-traits');out[key]=v[key];}
  check(types.has(v.restype)&&int(v.respoint,0,10)&&(v.restype!=='none'||v.respoint===0),'invalid-traits');
  return {...out,restype:v.restype,respoint:v.respoint};
 }
 function createContract({catalog,profile,rules}){
  check(object(catalog)&&typeof profile==='function'&&hex(rules),'invalid-contract');
  function movePlan(species){
   const p=profile(species);
   check(Array.isArray(p?.active)&&Array.isArray(p?.passive)&&p.active.length<=6&&p.passive.length<=64,'invalid-profile');
   const activeMoves=p.active.map(m=>m.index),passiveMoves=p.passive.map(m=>m.index),all=[...activeMoves,...passiveMoves];
   check(all.every(n=>int(n,0,255))&&new Set(all).size===all.length,'invalid-profile');
   return {activeMoves,passiveMoves};
  }
  const same=(a,b)=>Array.isArray(a)&&a.length===b.length&&b.every((n,i)=>a[i]===n);
  function member(v){
   check(exact(v,memberKeys)&&typeof v.key==='string'&&v.key.length<=100&&Object.hasOwn(catalog,v.key),'invalid-member');
   const species=catalog[v.key],shiny=species.shiny===true||/^shiny[ _-]/i.test(v.key),plan=movePlan(species);
   check(int(v.level,1,255)&&int(v.boost,0,50)&&Number.isFinite(v.sizeScale)&&v.sizeScale>=.9&&v.sizeScale<=1.1&&Math.abs(v.sizeScale*1000-Math.round(v.sizeScale*1000))<1e-8&&['male','female','none'].includes(v.gender),'invalid-member');
   check(shiny?int(v.shinyPower,10,30):v.shinyPower===0,'invalid-shiny-power');
   check(v.nature==='hardy'||root.BBTKNature?.valid(v.nature),'invalid-nature');
   check(same(v.activeMoves,plan.activeMoves)&&same(v.passiveMoves,plan.passiveMoves),'invalid-move-plan');
   return {key:v.key,level:v.level,boost:v.boost,sizeScale:v.sizeScale,gender:v.gender,shinyPower:v.shinyPower,nature:v.nature,sourceTraits:traits(v.sourceTraits),...plan};
  }
  function validate(v){
   check(exact(v,['schema','name','active','team'])&&v.schema===SCHEMA&&typeof v.name==='string'&&v.name.length>=1&&v.name.length<=32&&!/[\u0000-\u001f\u007f]/.test(v.name)&&Array.isArray(v.team)&&v.team.length>=1&&v.team.length<=6&&int(v.active,0,v.team.length-1),'invalid-snapshot');
   return {schema:SCHEMA,name:v.name,active:v.active,team:Array.from(v.team,member)};
  }
  // Read only the allowlisted fields from live owned members. The runtime has
  // already migrated existing Shiny traits; reject unresolved Shiny quality.
  // Every move index is canonical (including level-locked slots); the later
  // battle engine must still enforce learned level, cooldown and all cast gates.
  function project(name,team,active=0){
   check(Array.isArray(team)&&team.length>=1&&team.length<=6,'invalid-snapshot');
   return validate({schema:SCHEMA,name,active,team:Array.from(team,m=>{
    check(object(m)&&typeof m.key==='string'&&Object.hasOwn(catalog,m.key),'invalid-member');
    const species=catalog[m.key],shiny=species.shiny===true||/^shiny[ _-]/i.test(m.key);
    return {key:m.key,level:m.level,boost:m.boost??0,sizeScale:m.sizeScale??1,gender:m.gender??'none',shinyPower:shiny?m.shinyPower:0,nature:root.BBTKNature?.clean(m.nature)??'hardy',sourceTraits:m.sourceTraits??neutral(),...movePlan(species)};
   })});
  }
  async function propose(room,host,guest){
   check(typeof room==='string'&&ROOM.test(room),'invalid-room');
   const h=validate(host),g=validate(guest);
   const digest=await sha(encode(['BBTK-LAN-MATCH',SCHEMA,rules,room,h,g]));
   return {schema:SCHEMA,rules,room,host:h,guest:g,digest};
  }
  // Approvals must be independently obtained from the two actual peers by a
  // future transport integration; two strings alone do not authenticate peers.
  // Recompute from current input rather than trusting a supplied digest.
  async function lock(room,host,guest,approvals){
   const plan=await propose(room,host,guest);
   check(exact(approvals,['host','guest'])&&approvals.host===plan.digest&&approvals.guest===plan.digest,'match-not-accepted');
   const side=(name,snapshot)=>({name:snapshot.name,active:snapshot.active,team:snapshot.team.map((m,i)=>({...m,id:name+':'+i,hp:100,recharge:{},statuses:{}}))});
   return {schema:SCHEMA,rules,room,digest:plan.digest,host:side('host',plan.host),guest:side('guest',plan.guest)};
  }
  return Object.freeze({project,validate,propose,lock});
 }
 const api=Object.freeze({SCHEMA,fingerprint,createContract});
 root.BBTKLANBattle=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
