/* Source temporary NPC poses. Runtime actor state never enters save1. */
(function(root){
 'use strict';
 const states=new WeakMap(),W=root.BBTKCore.World;
 function install(data,pack){data.npcActions=pack;return pack;}
 W.prototype.setNpcOutfit=function(npc,look,duration){
  if(!this.npcs.includes(npc)||!this.data.npcActions?.entries[look]||!Number.isFinite(duration)||duration<=0||duration>120000)return false;
  let actors=states.get(this);if(!actors){actors=new WeakMap();states.set(this,actors);}actors.set(npc,{look,born:this.clock,until:this.clock+duration});return true;
 };
 W.prototype.npcOutfitAction=function(npc){const actors=states.get(this),state=actors?.get(npc);if(!state)return null;if(state.until<=this.clock||!this.npcs.includes(npc)){actors.delete(npc);return null;}return state;};
 W.prototype.needsRecovery=function(){this.combatBank();return this.player.hp<100||this.team.some(m=>m.hp<100||Object.values(m.statuses||{}).some(s=>s.remaining>0))||this._combatBanks.some(forms=>Object.values(forms).some(skills=>Object.values(skills).some(until=>until>this.clock)));};
 const heal=W.prototype.healAt;W.prototype.healAt=function(id){const ok=heal.call(this,id);if(!ok)return false;const action=this.data.npcActions?.actions.nurseHeal,npc=this.npcs.find(n=>n.id===(id||'delia'));if(action&&npc?.script===action.script&&npc.name===action.name){this.setNpcOutfit(npc,action.look,action.duration);this.nativeEffect(139,this.player);if(this.summoned)this.nativeEffect(23,this.pet);}return true;};
 root.BBTKNpcActions={install};if(typeof module!=='undefined')module.exports=root.BBTKNpcActions;
})(typeof globalThis!=='undefined'?globalThis:this);
