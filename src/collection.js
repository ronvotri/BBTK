(function(root){
 const W=root.BBTKCore.World,damage=W.prototype.damage;
 W.prototype.dexUnlocked=function(key){const s=this.storyState();return !!s.defeated?.[key]||(Number(s.counts[key])||0)>0||(Object.hasOwn(s.fossilRestored||{},key)&&s.fossilRestored[key]===true&&root.BBTKFossils?.rows.some(row=>row.key===key));};
 W.prototype.damage=function(target,amount,type){const alive=target.alive;damage.call(this,target,amount,type);if(alive&&!target.alive){const s=this.storyState();s.defeated=s.defeated||{};s.defeated[target.name]=true;}};
})(typeof globalThis!=='undefined'?globalThis:this);
