/* Candidate custom-quest save transition engine. NOT auto-loaded by the game.
   Only trusted, reviewed definitions and trusted World event/context adapters
   may call this module. Drafts, foreign Lua, numeric storage and IDs are not
   executable. Local offline saves are not an anti-cheat boundary. */
(function(root){
 'use strict';
 const SCHEMA='bbtk-custom-quests-runtime-v1',STATE='customQuests';
 const KEY=/^bbtk\.custom\.[a-z0-9][a-z0-9-]{0,47}$/,STEP=/^[a-z0-9][a-z0-9-]{0,31}$/;
 const MAX_ENTRIES=1024,MAX_SIGNATURE=32768;
 const own=(o,k)=>Object.hasOwn(o,k),object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
 const int=(v,lo,hi)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi;
 const validText=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n&&!/[\x00-\x08\x0b-\x1f]/.test(v);
 const clone=v=>JSON.parse(JSON.stringify(v));
 const shape=(v,keys)=>object(v)&&Object.keys(v).length===keys.length&&keys.every(k=>own(v,k));
 const pos=v=>Array.isArray(v)&&v.length===3&&int(v[0],0,65535)&&int(v[1],0,65535)&&int(v[2],0,15);
 const samePos=(a,b)=>pos(a)&&pos(b)&&a.every((n,i)=>n===b[i]);
 const canonical=v=>Array.isArray(v)?'['+v.map(canonical).join(',')+']':object(v)?
    '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}':JSON.stringify(v);
 const normal=c=>c?.mode==='field'; // adapter must exclude travel, practice, arena, control, etc.
 const fail=(save,code)=>({ok:false,code,save});
 const ok=(save,code)=>({ok:true,code,save});
 const itemCap=id=>id===2147?9999:999999;
 const stock=(save,id)=>id===2147?save.balls:(save.story?.inventory?.[id]??0);
 const ordinaryKinds=new Set(['material','ball','potion','revive','medicine']);
 function demand(value,message){if(!value)throw Error(message);}
 function validRegion(r){
  if(!shape(r,['rect','floor'])||!Array.isArray(r.rect)||r.rect.length!==4||!r.rect.every(v=>int(v,0,65535))||!int(r.floor,0,15))return false;
  const [a,b,c,d]=r.rect;return a<=c&&b<=d&&(c-a+1)*(d-b+1)<=65536;
 }
 function inside(p,r){return pos(p)&&(!r||p[2]===r.floor&&p[0]>=r.rect[0]&&p[0]<=r.rect[2]&&p[1]>=r.rect[1]&&p[1]<=r.rect[3]);}
 function anchorValid(v){return shape(v,['npcName','position'])&&validText(v.npcName,128)&&pos(v.position);}
 function atAnchor(c,a){return normal(c)&&c.canTalk===true&&c.npc?.name===a.npcName&&samePos(c.npc.position,a.position);}
 function createRuntime(bundle,catalogue,{isGridItem,verifyBossVictory}={}){
  // Explicit separate format. A Quest Builder draft cannot be passed here.
  demand(shape(bundle,['schema','activation','quests'])&&bundle.schema===SCHEMA&&bundle.activation==='REVIEWED_CANDIDATE','Reviewed runtime candidate required');
  demand(object(catalogue?.species)&&object(catalogue?.items)&&typeof isGridItem==='function','Trusted runtime catalogue and grid policy required');
  const rows=bundle.quests;
  demand(Array.isArray(rows)&&rows.length>=1&&rows.length<=32,'Expected 1..32 reviewed quests');
  const definitions=new Map(),signatures=new Map(),itemKinds=new Map();
  function item(id,count){
   const row=catalogue.items[id];
   demand(int(id,1,65535)&&own(catalogue.items,id)&&ordinaryKinds.has(row?.kind)&&!row.unresolvedSourceLoot&&row.offlineFieldTool!==true&&row.unlockStorage==null,'Unsupported custom quest item');
   demand(int(count,1,itemCap(id)),'Invalid item amount');
   itemKinds.set(id,row.kind);
  }
  for(const q of rows){
   demand(shape(q,['key','title','referenceId','minimumPartnerLevel','prerequisites','repeatPolicy','start','turnIn','dialogue','objectives','reward']),'Invalid reviewed quest fields');
   demand(typeof q.key==='string'&&KEY.test(q.key)&&!definitions.has(q.key)&&validText(q.title,120),'Invalid or duplicate custom quest key');
   demand(q.referenceId===null||typeof q.referenceId==='string'&&/^qref-[0-9a-f]{24}$/.test(q.referenceId),'Invalid inert reference');
   demand(int(q.minimumPartnerLevel,1,100)&&q.repeatPolicy==='once'&&anchorValid(q.start)&&anchorValid(q.turnIn),'Invalid quest anchors or policy');
   demand(shape(q.dialogue,['offer','progress','complete'])&&Object.values(q.dialogue).every(s=>validText(s,2000)),'Invalid quest dialogue');
   demand(Array.isArray(q.prerequisites)&&q.prerequisites.length<=32&&q.prerequisites.every(k=>typeof k==='string'&&KEY.test(k))&&new Set(q.prerequisites).size===q.prerequisites.length,'Invalid prerequisites');
   demand(Array.isArray(q.objectives)&&q.objectives.length>=1&&q.objectives.length<=16,'Invalid objective list');
   const keys=new Set(),collects=new Set(),rewards=new Set();
   for(const o of q.objectives){
    demand(object(o)&&typeof o.key==='string'&&STEP.test(o.key)&&!keys.has(o.key),'Invalid or duplicate step key');keys.add(o.key);
    if(o.type==='hunt'||o.type==='catch'){
     demand(shape(o,['key','type','species','count','minimumWildLevel','region'])&&typeof o.species==='string'&&own(catalogue.species,o.species)&&int(o.count,1,100000)&&int(o.minimumWildLevel,1,100)&&(o.region===null||validRegion(o.region)),'Invalid wild objective');
    }else if(o.type==='collect'){
     demand(shape(o,['key','type','itemId','count'])&&!collects.has(o.itemId),'Invalid or duplicate collect objective');
     item(o.itemId,o.count);collects.add(o.itemId);
    }else if(o.type==='boss'){
     demand(typeof verifyBossVictory==='function','Boss adapter not implemented or not loaded');
     demand(shape(o,['key','type','team','arena','entry','durationSeconds'])&&validRegion(o.arena)&&inside(o.entry,o.arena)
       &&int(o.durationSeconds,60,3600)&&Array.isArray(o.team)&&o.team.length>=1&&o.team.length<=6,'Invalid boss objective');
     // First adapter reuses the normal Gym combat radius. Refuse larger
     // rooms rather than silently clipping the designer's rectangle.
     const [a,b,c,d]=o.arena.rect,[x,y]=o.entry;
     demand(x-a<=10&&c-x<=10&&y-b<=10&&d-y<=10,'Boss arena must fit within 10 tiles of its entry');
     for(const m of o.team)demand(shape(m,['species','level'])&&typeof m.species==='string'&&own(catalogue.species,m.species)&&int(m.level,1,100),'Invalid boss team member');
    }else throw Error('Objective adapter not implemented');
   }
   const r=q.reward;
   demand(shape(r,['trainerXp','coins','items'])&&int(r.trainerXp,0,100000000)&&int(r.coins,0,999999)&&Array.isArray(r.items)&&r.items.length<=32,'Invalid reward');
   for(const i of r.items){
    demand(shape(i,['itemId','count'])&&!rewards.has(i.itemId),'Invalid or duplicate reward stack');
    item(i.itemId,i.count);rewards.add(i.itemId);
   }
   const signature=canonical(q);
   demand(signature.length<=MAX_SIGNATURE,'Quest definition exceeds signature budget');
   definitions.set(q.key,clone(q));signatures.set(q.key,signature);
  }
  const visiting=new Set(),done=new Set();
  function visit(key){
   demand(definitions.has(key)&&!visiting.has(key),'Unknown prerequisite or cycle');
   if(done.has(key))return;
   visiting.add(key);for(const p of definitions.get(key).prerequisites)visit(p);
   visiting.delete(key);done.add(key);
  }
  for(const k of definitions.keys())visit(k);

  function readState(save){
   if(!object(save)||save.version!==1||!int(save.wins,0,Number.MAX_SAFE_INTEGER)||!int(save.captures,0,Number.MAX_SAFE_INTEGER)
       ||(save.story!=null&&!object(save.story)))return null;
   const state=save.story?.[STATE];
   if(state===undefined)return {schema:1,entries:{}};
   if(!shape(state,['schema','entries'])||state.schema!==1||!object(state.entries)||Object.keys(state.entries).length>MAX_ENTRIES)return null;
   for(const [key,e] of Object.entries(state.entries)){
    if(!KEY.test(key)||!shape(e,['signature','status','step','progress','lastWins','lastCaptures'])
       ||typeof e.signature!=='string'||!e.signature.length||e.signature.length>MAX_SIGNATURE
       ||!['active','claimed'].includes(e.status)||!int(e.step,0,16)||!int(e.progress,0,100000)
       ||!int(e.lastWins,0,save.wins)||!int(e.lastCaptures,0,save.captures)
       ||(e.status==='claimed'&&(e.step===0||e.progress!==0)))return null;
    if(e.status==='active'&&definitions.has(key)&&e.signature===signatures.get(key)){
     const q=definitions.get(key),o=q.objectives[e.step];
     if(e.step>q.objectives.length||(!o&&e.progress!==0)||(o&&(['collect','boss'].includes(o.type)?e.progress!==0:e.progress>=o.count)))return null;
    }
   }
   return state;
  }
  function withState(save,state){
   const next=clone(save);
   if(next.story==null)next.story={};
   next.story[STATE]=clone(state);
   return next;
  }
  function prerequisites(q,state){return q.prerequisites.every(k=>state.entries[k]?.status==='claimed');}
  function lookup(save,key){
   const state=readState(save),q=definitions.get(key);
   if(!state)return {error:'INVALID_SAVE'};
   if(!q)return {error:'UNKNOWN_QUEST'};
   const entry=state.entries[key];
   if(entry?.status==='claimed')return {state,q,entry,status:'claimed'};
   if(entry&&entry.signature!==signatures.get(key))return {state,q,entry,status:'revision-review'};
   return {state,q,entry,status:entry?'active':'new'};
  }
  function inspect(save,key){
   const row=lookup(save,key);
   if(row.error)return {status:'blocked',reason:row.error};
   const {q,entry,status,state}=row;
   return {key,title:q.title,status,step:entry?.step??0,progress:entry?.progress??0,totalSteps:q.objectives.length,
     offerBlocker:status==='new'?(!int(save.team?.[save.active]?.level,1,255)||save.team[save.active].level<q.minimumPartnerLevel?'PARTNER_LEVEL_REQUIRED':!prerequisites(q,state)?'PREREQUISITES_REQUIRED':Object.keys(state.entries).length>=MAX_ENTRIES?'QUEST_LEDGER_FULL':null):null,
     readyToClaim:status==='active'&&entry.step===q.objectives.length&&prerequisites(q,state),
     objective:status==='active'&&q.objectives[entry.step]?clone(q.objectives[entry.step]):null};
  }
  function accept(save,key,context){
   const row=lookup(save,key);
   if(row.error)return fail(save,row.error);
   if(row.status!=='new')return fail(save,'QUEST_NOT_NEW');
   if(!atAnchor(context,row.q.start))return fail(save,'START_NPC_REQUIRED');
   const partner=save.team?.[save.active];
   if(!int(partner?.level,1,255)||partner.level<row.q.minimumPartnerLevel)return fail(save,'PARTNER_LEVEL_REQUIRED');
   if(!prerequisites(row.q,row.state))return fail(save,'PREREQUISITES_REQUIRED');
   if(Object.keys(row.state.entries).length>=MAX_ENTRIES)return fail(save,'QUEST_LEDGER_FULL');
   const next=withState(save,row.state);
   next.story[STATE].entries[key]={signature:signatures.get(key),status:'active',step:0,progress:0,lastWins:save.wins,lastCaptures:save.captures};
   return ok(next,'QUEST_ACCEPTED');
  }
  function credit(save,event,context){
   const state=readState(save);
   if(!state)return fail(save,'INVALID_SAVE');
   // Existing monotonic World counters act as per-quest replay cursors. An
   // adapter supplies pre/post action evidence, not user-entered progress.
   if(!normal(context)||!object(event)||!['hunt','catch'].includes(event.type)||event.naturalWild!==true
     ||event.success!==true||typeof event.species!=='string'||!int(event.level,1,255)||!pos(event.position))
      return fail(save,'INELIGIBLE_EVENT');
   const counter=event.type==='hunt'?'wins':'captures',cursor=event.type==='hunt'?'lastWins':'lastCaptures';
   if(!int(event.before,0,Number.MAX_SAFE_INTEGER-1)||event.after!==event.before+1||save[counter]!==event.after)
      return fail(save,'STALE_EVENT');
   let next=null,progressed=false;
   for(const [key,q] of definitions){
    const e=state.entries[key];
    if(e?.status!=='active'||e.signature!==signatures.get(key)||event.after<=e[cursor])continue;
    if(!next)next=withState(save,state);
    const entry=next.story[STATE].entries[key],o=q.objectives[e.step];
    // Consume even a nonmatching eligible event, preventing a stale event
    // from being reused when a later objective becomes active.
    entry[cursor]=event.after;
    if(o?.type===event.type&&o.species===event.species&&event.level>=o.minimumWildLevel&&inside(event.position,o.region)){
     progressed=true;entry.progress++;
     if(entry.progress===o.count){entry.step++;entry.progress=0;}
    }
   }
   return next?ok(next,progressed?'OBJECTIVE_PROGRESS':'EVENT_RECORDED'):fail(save,'NO_NEW_EVENT');
  }
  function bound(save,id){
   const ledger=save.story?.boundBalls;
   if(ledger===undefined)return false;
   if(!object(ledger))return true;
   // Leave bound or ambiguous source-owned stacks entirely untouched.
   return own(ledger,String(id));
  }
  function availableStock(save,id,count){
   return int(stock(save,id),0,itemCap(id))&&stock(save,id)>=count&&!bound(save,id);
  }
  function advanceBoss(save,key,stepKey,proof,context){
   const row=lookup(save,key);
   if(row.error)return fail(save,row.error);
   if(!normal(context)||row.status!=='active')return fail(save,'QUEST_NOT_ACTIVE');
   const o=row.q.objectives[row.entry.step];
   if(o?.type!=='boss'||o.key!==stepKey)return fail(save,'BOSS_STEP_REQUIRED');
   if(typeof verifyBossVictory!=='function'||verifyBossVictory(key,stepKey,proof)!==true)
    return fail(save,'BOSS_VICTORY_PROOF_REQUIRED');
   const next=withState(save,row.state),e=next.story[STATE].entries[key];
   e.step++;e.progress=0;
   return ok(next,'BOSS_QUEST_WON');
  }
  function advanceCollection(save,key,context){
   const row=lookup(save,key);
   if(row.error)return fail(save,row.error);
   if(!normal(context)||row.status!=='active')return fail(save,'QUEST_NOT_ACTIVE');
   const o=row.q.objectives[row.entry.step];
   if(o?.type!=='collect')return fail(save,'NOT_COLLECT_STEP');
   if(!availableStock(save,o.itemId,o.count))return fail(save,'COLLECTION_REQUIRED');
   const next=withState(save,row.state),e=next.story[STATE].entries[key];
   e.step++;e.progress=0; // reserve nothing; recheck all stock at final turn-in
   return ok(next,'COLLECTION_READY');
  }
  function claim(save,key,context){
   const row=lookup(save,key);
   if(row.error)return fail(save,row.error);
   if(row.status!=='active')return fail(save,'QUEST_NOT_ACTIVE');
   const {q,entry,state}=row;
   if(entry.step!==q.objectives.length||!prerequisites(q,state))return fail(save,'OBJECTIVES_REQUIRED');
   if(!atAnchor(context,q.turnIn))return fail(save,'RETURN_NPC_REQUIRED');
   if(!int(context.bagCapacity,0,65535)||!int(save.coins,0,999999)||!int(save.balls,0,9999)
      ||!int(save.story?.trainerXp??0,0,Number.MAX_SAFE_INTEGER)
      ||(save.story?.inventory!==undefined&&!object(save.story.inventory)))return fail(save,'INVALID_INVENTORY');
   const inventory=save.story?.inventory??{};
   for(const [k,n] of Object.entries(inventory))
    if(!/^[1-9][0-9]{0,4}$/.test(k)||!int(Number(k),1,65535)||!int(n,0,999999))
     return fail(save,'INVALID_INVENTORY');
   const costs=q.objectives.filter(o=>o.type==='collect').map(o=>({id:o.itemId,count:o.count}));
   for(const {id,count} of costs)if(!availableStock(save,id,count))return fail(save,'COLLECTION_REQUIRED');
   for(const r of q.reward.items)if(bound(save,r.itemId))return fail(save,'BOUND_ITEM_REVIEW');
   if(save.coins+q.reward.coins>999999||!int((save.story?.trainerXp??0)+q.reward.trainerXp,0,Number.MAX_SAFE_INTEGER))
    return fail(save,'REWARD_LIMIT');
   // Build the full transaction on a detached save. Never call mutating
   // World grant/consume functions one by one. Adapter must apply only
   // this exact successful result atomically, with save persistence QA.
   const next=withState(save,state);
   next.story.inventory=clone(inventory);
   const set=(id,n)=>{if(id===2147)next.balls=n;else next.story.inventory[id]=n;};
   for(const {id,count} of costs)set(id,stock(next,id)-count);
   const grid=()=>new Set([2147,...Object.keys(next.story.inventory).map(Number)].filter(id=>stock(next,id)>0&&isGridItem(id)===true));
   const afterCosts=grid();
   for(const {itemId:id,count} of q.reward.items){
    const n=stock(next,id)+count;
    if(!int(n,0,itemCap(id)))return fail(save,'REWARD_LIMIT');
    set(id,n);
   }
   const afterRewards=grid(),newStacks=[...afterRewards].some(id=>!afterCosts.has(id));
   if(newStacks&&afterRewards.size>context.bagCapacity)return fail(save,'BAG_FULL');
   next.coins+=q.reward.coins;
   next.story.trainerXp=(next.story.trainerXp??0)+q.reward.trainerXp;
   next.story[STATE].entries[key].status='claimed';
   return ok(next,'QUEST_CLAIMED');
  }
  return Object.freeze({inspect,accept,credit,advanceCollection,advanceBoss,claim});
 }
 const api={SCHEMA,createRuntime};
 root.BBTKCustomQuestCandidate=api;
 if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
