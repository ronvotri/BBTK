(function(root){
 const W=root.BBTKCore.World,damage=W.prototype.damage;
 const ledger=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 W.prototype.dexBaseKey=function(key){if(typeof key!=='string'||!Object.hasOwn(this.catalog,key))return null;const species=this.catalog[key];return species?.dexBase||species?.key||null;};
 W.prototype.recordDexCapture=function(key){
  const base=this.dexBaseKey(key);if(!base||!Object.hasOwn(this.catalog,base))return false;
  const s=this.storyState(),prior=ledger(s.dexCaptured)?s.dexCaptured:{};
  // Copy-on-write so failed item grants can restore the exact prior ledger.
  if(!Object.hasOwn(prior,base)||prior[base]!==true)s.dexCaptured={...prior,[base]:true};
  return true;
 };
 W.prototype.dexHasCaptured=function(key){const base=this.dexBaseKey(key),captured=this.storyState().dexCaptured;return !!base&&ledger(captured)&&Object.hasOwn(captured,base)&&captured[base]===true;};
 // Owning a real specimen is sufficient collection evidence. This runs on
 // every World construction, including new characters and existing ledgers.
 // Never infer ownership from a sighting, defeated count or evolution tree.
 W.prototype.restoreDexCaptures=function(){
  const s=this.storyState();if(!ledger(s.dexCaptured))s.dexCaptured={};
  for(const m of [...(Array.isArray(this.team)?this.team:[]),...(Array.isArray(s.box)?s.box:[])])if(m?.key)this.recordDexCapture(m.key);
 };
 // One ordinary Kanto species per national Dex number; normal and Shiny share the existing capture ledger.
 W.prototype.dexCollectionRows=function(){
  const ids=new Set(),rows=[];
  for(const s of this.data.species||[]){
   if(!Number.isInteger(s.id)||s.id<1||s.id>151||s.shiny||this.dexBaseKey(s.key)!==s.key||ids.has(s.id))continue;
   ids.add(s.id);const captured=this.dexHasCaptured(s.key),discovered=captured||this.dexUnlocked(s.key);
   rows.push({id:s.id,key:s.key,captured,discovered});
  }
  return rows.sort((a,b)=>a.id-b.id);
 };
 W.prototype.dexCollectionSummary=function(){
  const rows=this.dexCollectionRows(),captured=rows.filter(r=>r.captured).length,discovered=rows.filter(r=>r.discovered).length;
  return {total:rows.length,captured,discovered,uncaptured:rows.length-captured,undiscovered:rows.length-discovered,discoveredUncaptured:discovered-captured};
 };
 W.prototype.dexUnlocked=function(key){const s=this.storyState();return this.dexHasCaptured(key)||!!s.defeated?.[key]||(Number(s.counts[key])||0)>0||(Object.hasOwn(s.fossilRestored||{},key)&&s.fossilRestored[key]===true&&root.BBTKFossils?.rows.some(row=>row.key===key));};
 W.prototype.damage=function(target,amount,type){const alive=target.alive;damage.call(this,target,amount,type);if(alive&&!target.alive){const s=this.storyState();s.defeated=s.defeated||{};s.defeated[target.name]=true;}};
})(typeof globalThis!=='undefined'?globalThis:this);
