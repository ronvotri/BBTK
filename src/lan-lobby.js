/* Internal installed-game lobby bridge. No production menu or save writes.
 * Package identity comes from the trusted preview packer, never a room code
 * or caller-supplied arbitrary rules digest. This is version compatibility,
 * not proof of a peer's honesty or ownership. */
(function(root){
 'use strict';
 const {createContract,fingerprint}=root.BBTKLANBattle,{CombatSession}=root.BBTKLANV5,{describeCombatKit}=root.BBTKLANDirectCombat;
 const copy=v=>structuredClone(v),encode=v=>new TextEncoder().encode(JSON.stringify(v));
 const check=(ok,code)=>{if(!ok)throw Object.assign(Error(code),{code});};
 const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
 const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;};
 const identity=freeze(copy(root.BBTKLANPreviewIdentity));
 const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 function validateIdentity(){
  check(exact(identity,['schema','wire','payload','modules'])&&identity.schema===1&&identity.wire===5,'missing-preview-identity');
  for(const rows of [identity.payload,identity.modules]){
   check(Array.isArray(rows)&&rows.length>0&&rows.length<=512,'invalid-preview-identity');
   check(new Set(rows.map(r=>r.name)).size===rows.length&&rows.every(r=>exact(r,['name','bytes','sha256'])&&typeof r.name==='string'&&/^[a-zA-Z0-9_.\/-]+$/.test(r.name)&&!r.name.split('/').some(n=>!n||n==='.'||n==='..')&&int(r.bytes,1,500000000)&&/^[a-f0-9]{64}$/.test(r.sha256)),'invalid-preview-identity');
  }
  check(identity.payload.some(r=>r.name==='index.html')&&identity.modules.some(r=>r.name==='src/lan-lobby.js'),'incomplete-preview-identity');
 }
 function arenaCopy(value){
  check(exact(value,['rows','host','guest'])&&Array.isArray(value.rows)&&int(value.rows.length,2,64),'invalid-arena');
  const h=value.rows.length,w=value.rows[0]?.length;
  check(int(w,2,64)&&value.rows.every(r=>typeof r==='string'&&r.length===w&&/^[.#X]+$/.test(r)),'invalid-arena');
  const point=p=>exact(p,['x','y'])&&int(p.x,0,w-1)&&int(p.y,0,h-1)&&value.rows[p.y][p.x]==='.';
  check(point(value.host)&&point(value.guest)&&(value.host.x!==value.guest.x||value.host.y!==value.guest.y),'invalid-arena-start');
  return freeze({rows:value.rows.slice(),host:{x:value.host.x,y:value.host.y},guest:{x:value.guest.x,y:value.guest.y}});
 }
 async function prepare({world,name,slots,arena}){
  validateIdentity();
  check(world?.data?.sourceOwnedPassives?.schema===1&&world.data.pokemonSizes?.species&&world.catalog&&Array.isArray(world.team),'missing-installed-game');
  check(int(world.team.length,1,6),'invalid-owned-team');
  const selection=slots===undefined?world.team.map((_,i)=>i):copy(slots);
  check(Array.isArray(selection)&&int(selection.length,1,6)&&new Set(selection).size===selection.length&&selection.every(i=>int(i,0,world.team.length-1)),'invalid-team-selection');
  const field=arenaCopy(arena);
  // Resolve the actual installed profile before cloning species, because
  // source self-buff slot migrations use identity-keyed profile policies.
  const entries=Object.entries(world.catalog).map(([key,s])=>{
   check(s?.key===key&&Array.isArray(s.moves),'invalid-installed-species');
   const p=root.BBTKCombat.profile(s);
   return [key,copy(s),freeze({active:copy(p.active),passive:copy(p.passive)})];
  });
  const catalog=freeze(Object.fromEntries(entries.map(([k,s])=>[k,s])));
  const plans=freeze(Object.fromEntries(entries.map(([k,,p])=>[k,p])));
  const profile=s=>plans[s.key],sourceOwnedPassives=freeze(copy(world.data.sourceOwnedPassives)),pokemonSizes=freeze(copy(world.data.pokemonSizes));
  // Copy only the two source-authored masks needed by the dragon branch.
  const matrices=world.data.content&&root.BBTKContent.compileSourceVisuals(world.data.content).matrices,metronomeMatrices=matrices?.area_4x4_a&&matrices?.area_4x4_b?freeze(copy({area_4x4_a:matrices.area_4x4_a,area_4x4_b:matrices.area_4x4_b})):null;
  const memberRows=selection.map(i=>{
   const {key,level,boost,sizeScale,gender,shinyPower,sourceTraits}=world.team[i];
   return {key,level,boost,sizeScale,gender,shinyPower,sourceTraits:copy(sourceTraits)};
  });
  const active=Math.max(0,selection.indexOf(world.active));
  // No live team references survive this await. The preview is deliberately
  // conservative: any exact built payload/ordered LAN module/arena change
  // rejects pairing even if a subset of rules would have been compatible.
  const rules=await fingerprint({runtime:encode(identity),arena:encode(field)});
  const contract=createContract({rules,catalog,profile}),local=contract.project(name,memberRows,active);
  const describe=roster=>roster?.team.map(m=>describeCombatKit(catalog[m.key],{profile,sourceOwnedPassives,level:m.level}))??null;
  return Object.freeze({rules,catalog,profile,sourceOwnedPassives,pokemonSizes,metronomeMatrices,local,arena:field,contract,describe});
 }
 async function create({world,name,slots,arena,onEvent=()=>{}}){
  check(typeof onEvent==='function','invalid-event-handler');
  const {rules,catalog,profile,sourceOwnedPassives,pokemonSizes,metronomeMatrices,local,arena:field,describe}=await prepare({world,name,slots,arena});
  const session=new CombatSession({rules,catalog,profile,sourceOwnedPassives,pokemonSizes,metronomeMatrices,local,arena:field,onEvent:e=>onEvent(copy(e))});
  const localKit=describe(session.local);let remoteRef=null,remoteKit=null;
  function view(){
   if(session.remote!==remoteRef){remoteRef=session.remote;remoteKit=describe(remoteRef);}
   return copy({rules,state:session.state,role:session.role,phase:session.movementState,closed:session.closed,local:session.local,remote:session.remote,
    digest:session.plan?.digest??null,localReady:session.localReady,remoteReady:session.remoteReady,
    localKit,remoteKit,frame:session.view(),terminal:session.terminal});
  }
  // Explicit pairing and approval. Neither connection nor lobby approval
  // automatically starts a duel; both peers must explicitly activate it.
  return Object.freeze({view,createOffer:()=>session.createOffer(),acceptOffer:code=>session.acceptOffer(code),acceptAnswer:code=>session.acceptAnswer(code),
   approve:digest=>session.approve(digest),start:()=>session.activateMovement(),move:(dx,dy)=>session.move(dx,dy),
   cast:slot=>session.cast(slot),switchMember:slot=>session.switchMember(slot),close:()=>session.close()});
 }
 root.BBTKDuelRuntime=Object.freeze({prepare});
 root.BBTKLANLobby=Object.freeze({create});
})(typeof globalThis!=='undefined'?globalThis:this);
