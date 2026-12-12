/* Explicitly attached World adapter for the custom quest candidate.
   Not in tools/build.mjs. No automatic definition discovery or activation.
   Trusted local callers only; offline saves are not an anti-cheat boundary. */
(function(root){
 'use strict';
 const sessions=new WeakMap(), own=(v,k)=>Object.hasOwn(v,k);
 const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const xyz=a=>[a?.x,a?.y,a?.z],same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===3&&b.length===3&&a.every((v,i)=>v===b[i]);
 const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const failure=code=>({ok:false,code});
 const copy=v=>JSON.parse(JSON.stringify(v));
 const hash=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
 const gameMode=w=>w._practice||w._practiceEntryPending||w.gymBattle||w.controlledWild||w._healthCostActor||w.travelling||w.travelState?.()||
  w.story?.arena?.active||w.story?.arena?.pendingReturn||w.story?.safariOrigin||w.story?.digitalRealmOrigin||w.story?.underwater||Number(w.story?.storage?.[60003])>0
  ?'excluded':'field';
 function validWorld(w,sha,certificate,pack){
  return hash(sha)&&w.data?.mapImport===certificate&&w.data?.world?.pack===pack&&certificate?.policy==='studio-world-v3'
   &&root.BBTKMapImport?.isVerified(certificate,sha)===true
   &&root.BBTKMapImport.sourceHashes(pack)['data/world/poke.otbm']===certificate.candidateSource.map
   &&root.BBTKMapImport.sourceHashes(pack)['data/world/spawn.xml']===certificate.candidateSource.spawn;
 }
 function originalActor(a,row,index){
  return a&&a.id===index&&a.name===row.name&&a.homeX===row.x&&a.homeY===row.y&&a.z===row.z
    &&(!row.sourceName||a.sourceName===row.sourceName)&&!a.gym&&!a.arena&&!a.campaign&&!a.gmSpawn&&!a.practice;
 }
 function attach(w,bundle,expectedWorldSha256){
  if(sessions.has(w))throw Error('Custom quest candidate already attached');
  const cert=w.data?.mapImport,pack=w.data?.world?.pack;
  if(!validWorld(w,expectedWorldSha256,cert,pack))throw Error('Verified Studio World identity required');
  if(typeof w.isCapacityGridItem!=='function'||typeof w.canTalk!=='function'||typeof w.storyState!=='function')throw Error('Required World inventory/NPC adapters unavailable');
  // Base species only, not runtime-derived forms. Actual captured shiny
  // forms may count as their known base species.
  const species=Object.fromEntries((w.data.species||[]).map(s=>[s.key,s.name]));
  const catalogue={species,items:w.data.itemCatalog||{}};
  const runtime=root.BBTKCustomQuestCandidate.createRuntime(bundle,catalogue,{isGridItem:id=>w.isCapacityGridItem(id)});
  const definitions=copy(bundle.quests);
  const anchors=new Map();
  for(const q of definitions)for(const field of ['start','turnIn']){
   const anchor=q[field];
   // Bind exact source-authored NPC placement, not similarly named NPCs,
   // temporary replacements, service proxy resolution or arbitrary IDs.
   const source=(w.data.npcs||[]).filter(n=>n.name===anchor.npcName&&same(xyz(n),anchor.position));
   if(source.length!==1||source[0].id==null)throw Error('Missing or ambiguous saved NPC anchor: '+anchor.npcName);
   const live=w.npcs.filter(n=>n.id===source[0].id);
   if(live.length!==1||live[0].name!==anchor.npcName||!same(xyz(live[0]),anchor.position))throw Error('Live NPC does not match saved anchor');
   anchors.set(q.key+':'+field,{id:live[0].id,actor:live[0],anchor});
  }
  // Only actors instantiated by World from the authored data.spawns list.
  // Dynamic GM, fishing, headbutt, boss and other special spawns are out of
  // scope until separately reviewed. Requiring original object identity
  // also excludes a replacement actor reusing an old numeric actor ID.
  const natural=new WeakSet(),rows=w.data.spawns.filter(s=>w.catalog[s.name]);
  const byId=new Map();
  for(const actor of w.wild){
   const list=byId.get(actor.id)||[];list.push(actor);byId.set(actor.id,list);
  }
  for(const [i,row]of rows.entries()){
   const found=byId.get(i)||[];
   if(found.length===1&&originalActor(found[0],row,i))natural.add(found[0]);
  }
  const session={runtime,cert,pack,sha:expectedWorldSha256,natural,anchors,definitions,blocked:null};
  sessions.set(w,session);
  return {quests:definitions.length,authoredWild:rows.filter((r,i)=>{const found=byId.get(i);return found?.length===1&&natural.has(found[0]);}).length,worldSha256:expectedWorldSha256};
 }
 function usable(w){
  const s=sessions.get(w);
  if(!s||s.blocked||!validWorld(w,s.sha,s.cert,s.pack))return null;
  return s;
 }
 // Deliberately avoid w.save(): several existing save wrappers update bag,
 // exploration, visual or instance state. Only the fields used by the
 // isolated engine are read; it produces a detached result.
 function snapshot(w,inventory=false){
  const story={};
  if(w.story&&own(w.story,'customQuests'))story.customQuests=w.story.customQuests;
  if(inventory&&w.story)for(const k of ['inventory','trainerXp','boundBalls'])if(own(w.story,k))story[k]=w.story[k];
  return {version:1,wins:w.wins,captures:w.captures,coins:w.coins,balls:w.balls,active:w.active,
    team:w.team.map(m=>({level:m.level})),story};
 }
 function apply(w,result,claim=false){
  if(!result.ok)return failure(result.code);
  const next=result.save,story=w.storyState();
  // Plain World fields; synchronous assignment, no grant callbacks, awaits
  // or intermediate saves. Existing story object identity is preserved.
  if(claim){
   story.inventory=next.story.inventory;
   story.trainerXp=next.story.trainerXp;
   w.coins=next.coins;
   w.balls=next.balls;
  }
  story.customQuests=next.story.customQuests;
  return {ok:true,code:result.code};
 }
 function context(w,s,key,which,npcId){
  const b=s.anchors.get(key+':'+which);
  const matched=b&&b.id===npcId&&w.npcs.filter(n=>n.id===npcId).length===1&&w.npcs.includes(b.actor)
    &&b.actor.name===b.anchor.npcName&&same(xyz(b.actor),b.anchor.position);
  return {mode:gameMode(w),canTalk:!!(matched&&w.canTalk(npcId)),
    npc:matched?{name:b.actor.name,position:xyz(b.actor)}:null};
 }
 function capacity(w){
  // Mirror existing bagEquipment/bagCapacityState rules without invoking
  // their migration or mutating catalogue/equipment. If a content-enabled
  // bag still needs initialization, refuse the claim until ordinary game
  // initialization has completed.
  const s=w.story||{},items=w.data.itemCatalog||{};
  if(w.data.content&&items[1994]?.kind==='bag'){
   if(s.bagEquipmentVersion!==1||!root.BBTKBagTiers)return null;
   const item=items[s.equippedBag],tier=item?.kind==='bag'?(root.BBTKBagTiers[s.equippedBag]||item.capacity):0;
   const expected=tier||root.BBTKBagTiers[1994];
   return integer(expected,1,65535)&&s.bagCapacity===expected?expected:null;
  }
  return integer(s.bagCapacity,1,65535)?s.bagCapacity:30;
 }
 function inspect(w,key){
  const s=usable(w);
  return s?s.runtime.inspect(snapshot(w),key):{status:'blocked',reason:sessions.get(w)?.blocked||'NO_VERIFIED_CANDIDATE'};
 }
 function accept(w,key,npcId){
  const s=usable(w);if(!s)return failure('NO_VERIFIED_CANDIDATE');
  return apply(w,s.runtime.accept(snapshot(w),key,context(w,s,key,'start',npcId)));
 }
 function advanceCollection(w,key){
  const s=usable(w);if(!s)return failure('NO_VERIFIED_CANDIDATE');
  return apply(w,s.runtime.advanceCollection(snapshot(w,true),key,{mode:gameMode(w)}));
 }
 function claim(w,key,npcId){
  const s=usable(w);if(!s)return failure('NO_VERIFIED_CANDIDATE');
  const bagCapacity=capacity(w);
  if(bagCapacity===null)return failure('BAG_INITIALIZATION_REQUIRED');
  return apply(w,s.runtime.claim(snapshot(w,true),key,{...context(w,s,key,'turnIn',npcId),bagCapacity}),true);
 }
 function record(w,target,type,speciesKey,before){
  // No installed session means absolutely no quest side effects.
  const s=sessions.get(w);if(!s||s.blocked)return;
  try{
   if(!usable(w)||gameMode(w)!=='field'||!s.natural.has(target)||!w.wild.includes(target)
      ||target.alive||target.gym||target.arena||target.campaign||target.gmSpawn||target.practice
      ||!w.summoned&&type==='hunt')return;
   if(type==='hunt'&&(!target.fainted||w.safe(w.player)||w.safe(target)))return;
   if(type==='catch'&&target.fainted)return;
   const key=w.catalog[speciesKey]?.dexBase||w.catalog[speciesKey]?.key;
   const counter=type==='hunt'?w.wins:w.captures;
   // Core save restoration clamps captures to 999999. Don't create a
   // cursor that cannot round-trip through the current v1 constructor.
   if(type==='catch'&&counter>999999)return;
   const result=s.runtime.credit(snapshot(w),{type,species:key,level:target.level,position:xyz(target),
     naturalWild:true,success:true,before,after:counter},{mode:'field'});
   if(result.ok)apply(w,result);
   else if(result.code==='INVALID_SAVE')s.blocked='INVALID_CUSTOM_QUEST_LEDGER';
  }catch{
   // A candidate failure must not abort or alter an otherwise successful
   // legacy combat/catch action. Stop this session, retain existing progress.
   s.blocked='CUSTOM_QUEST_ADAPTER_REVIEW_REQUIRED';
  }
 }
 function recordDefeat(w,target,before){record(w,target,'hunt',target?.name,before);}
 function recordCapture(w,target,speciesKey,before){record(w,target,'catch',speciesKey,before);}
 const api=Object.freeze({attach,inspect,accept,advanceCollection,claim,recordDefeat,recordCapture});
 root.BBTKCustomQuestWorld=api;
 if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
