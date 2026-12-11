/* Read-only guide to existing Clan tasks. No new objectives, loot, rewards or map authority. */
(function(root){
 'use strict';
 const W=root.BBTKCore.World;
 const valid=p=>typeof p?.sourceName==='string'&&!!p.sourceName.trim()&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&Number.isInteger(p.z)&&p.x>=0&&p.x<4096&&p.y>=0&&p.y<4096&&p.z>=0&&p.z<16;
 const point=p=>p.x+','+p.y+','+p.z;
 const rangeValid=r=>Array.isArray(r)&&r.length===2&&r.every(Number.isInteger)&&r[0]>=1&&r[1]>=r[0]&&r[1]<=255;
 const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
 W.prototype.clanGuide=function(){
  const i=this.clanInfo(),q=i.quest,t=i.task;
  if(!i.valid||!q||!t||!['collect','capture','hunt'].includes(q.phase))return {phase:null,groups:[]};
  const bySpecies=new Map();
  for(const p of this.data.spawns||[]){
   const s=this.catalog[p?.name];
   if(!valid(p)||!s||s.shiny||s.id<1||s.id>151||this.dexBaseKey(s.key)!==s.key)continue;
   if(!bySpecies.has(s.key))bySpecies.set(s.key,[]);
   bySpecies.get(s.key).push({p,range:this.sourceWildRange?.(p)});
  }
  // Do not reveal species or spawn coordinates through the quest guide before
  // ordinary Pokédex discovery. Only the named capture target is already public.
  const fog=this.story?.exploredMap,explored=p=>!!(fog&&typeof fog==='object'&&!Array.isArray(fog)&&this.isMapExplored(p.x,p.y,p.z));
  function rows(world,match,min=null){
   let hidden=0,total=0;const result=[];
   for(const [key,placed] of bySpecies){
    const s=world.catalog[key];if(!match(s))continue;
    const sites=new Map();
    for(const {p,range} of placed){
     if(min!==null&&(!rangeValid(range)||range[1]<min))continue;
     const k=point(p),old=sites.get(k);
     if(!old)sites.set(k,{p,range:rangeValid(range)?[...range]:null});
     else if(rangeValid(range))old.range=old.range?[Math.min(old.range[0],range[0]),Math.max(old.range[1],range[1])]:[...range];
    }
    if(!sites.size)continue;
    total++;
    if(!world.dexUnlocked(key)){hidden++;continue;}
    const positions=[...sites.values()],ranges=positions.filter(p=>p.range).map(p=>p.range);
    result.push({key,id:s.id,name:s.name,sites:sites.size,explored:positions.filter(v=>explored(v.p)).length,levels:ranges.length?[Math.min(...ranges.map(r=>r[0])),Math.max(...ranges.map(r=>r[1]))]:null});
   }
   result.sort((a,b)=>(b.explored>0)-(a.explored>0)||b.explored-a.explored||a.id-b.id);
   return {rows:result,hidden,total};
  }
  if(q.phase==='collect'){
   const loot=this.data.world?.pack?.loot||{},groups=t.fees.map(f=>{
    const item=this.data.itemCatalog?.[f.id],remaining=Math.max(0,f.count-this.itemCount(f.id));
    const result=rows(this,s=>!!item&&!item.unresolvedSourceLoot&&Array.isArray(loot[s.key])&&loot[s.key].some(d=>Number(d.id)===f.id&&Number.isFinite(Number(d.chance))&&Number(d.chance)>0));
    return {kind:'loot',id:f.id,label:item?.name||String(f.id),remaining,...result};
   });
   return {phase:q.phase,groups};
  }
  if(q.phase==='capture'){
   const s=this.catalog[t.capture],result=rows(this,sp=>sp.key===t.capture);
   return {phase:q.phase,groups:[{kind:'capture',id:t.capture,label:s?.name||t.capture,remaining:1,...result}]};
  }
  const min=t.minimumWildLevel;
  const groups=t.hunts.map(h=>({kind:'hunt',id:h.type,remaining:Math.max(0,h.count-count(q.counts[h.type])),minimum:min,...rows(this,s=>[s.type1,s.type2].includes(h.type),min)}));
  return {phase:q.phase,groups};
 };
})(typeof globalThis!=='undefined'?globalThis:this);
