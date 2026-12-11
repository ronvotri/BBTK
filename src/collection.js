(function(root){
 const W=root.BBTKCore.World,damage=W.prototype.damage;
 W.prototype.dexBaseKey=function(key){const species=this.catalog[key];return species?.dexBase||species?.key||null;};
 W.prototype.recordDexCapture=function(key){const base=this.dexBaseKey(key);if(!base||!this.catalog[base])return false;const s=this.storyState();s.dexCaptured=s.dexCaptured||{};s.dexCaptured[base]=true;return true;};
 W.prototype.dexHasCaptured=function(key){const base=this.dexBaseKey(key);return !!base&&this.storyState().dexCaptured?.[base]===true;};
 // Legacy saves do not distinguish gifted/previously released specimens. Only
 // recover species still in the team/PC and already discovered; never use KO counts alone.
 W.prototype.restoreDexCaptures=function(saved){const s=this.storyState();if(s.dexCaptured&&typeof s.dexCaptured==='object'&&!Array.isArray(s.dexCaptured))return;s.dexCaptured={};if(!saved)return;for(const m of [...this.team,...(s.box||[])]){const k=this.dexBaseKey(m.key);if(k&&(s.defeated?.[k]||Number(s.counts?.[k])>0||s.fossilRestored?.[k]))this.recordDexCapture(k);}};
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
