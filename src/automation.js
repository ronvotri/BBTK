/* Local opt-in combat assistance. Never throw balls or move the trainer. */
(function(root){
 const W=root.BBTKCore.World,tick=W.prototype.tick,catchTarget=W.prototype.catchTarget;
 const timing=Object.freeze({flight:300,result:4000,reaction:1100}),revealed=new WeakSet();
 root.BBTKCaptureFeedback=Object.freeze({...timing,visible(w,e){return e.z===w.player.z&&w.clock>=e.born+timing.result&&w.clock<e.born+timing.result+timing.reaction;},actor(w){return w.summoned&&w.team[w.active]?.hp>0&&w.pet?.z===w.player.z?w.pet:w.player;},reveal(w,e,emit){if(!this.visible(w,e)||revealed.has(e))return false;revealed.add(e);emit(e);return true;}});
 W.prototype.isShiny=function(actor){return !!actor&&(actor.shiny===true||actor.variant==='shiny'||!!this.catalog[actor.shinyKey]?.shiny||/^shiny[ _-]/i.test(actor.name)||this.catalog[actor.name]?.shiny===true);};
 W.prototype.detectShiny=function(){return this.wild.find(a=>a.alive&&this.distance(this.player,a)<=14&&this.isShiny(a))||null;};
 W.prototype.setAutoAttack=function(enabled,{keepTarget=false}={}){
  this.autoAttack=!!enabled;
  const shiny=this.autoAttack&&this.detectShiny();if(shiny){this.autoAttack=false;if(this.target&&this.isShiny(this.target)&&this.manualTargetHeld?.())this.holdManualCombat();else this.cancelTarget();this.message('Phát hiện Shiny! Đã dừng tự đánh để bạn xử lý.');return false;}
  if(!enabled){if(keepTarget)this.pendingCast=null;else this.cancelTarget();this.message('Đã tắt tự đánh.');}
  else this.petOrder=null; // Explicitly resuming auto combat exits a held Other order.
  return this.autoAttack;
 };
 W.prototype.tick=function(ms){
  // Check before pet/basic/pending casts: not even one further automatic hit on detection.
  if(this.autoAttack){
   if(this.detectShiny()){this.autoAttack=false;this.cancelTarget();this.message('Phát hiện Shiny! Đã dừng tự đánh để bạn xử lý.');}
   else if(!this.summoned||this.team[this.active].hp<=0||this.safe(this.player)||this.gymBattle){this.autoAttack=false;this.cancelTarget();}
   else{
    const localFarm=!!(this.data.content&&this.isFarmTarget&&!this.storyState?.().arena?.active&&!this.target?.arena&&!this.target?.campaign);
    if(!this.target?.alive||this.isShiny(this.target)||(this.data.content&&this.canRetainAutoTarget?!this.canRetainAutoTarget(this.target):localFarm&&!this.isFarmTarget(this.target))){
     if(localFarm){const target=this.farmTargets()[0];if(target&&this.selectFarmTarget(target))this._autoPickedTarget=target;else this.cancelTarget();}
     else{const target=this.wild.filter(a=>a.alive&&!a.gym&&this.distance(this.player,a)<=8&&!this.isShiny(a)&&!this.safe(a)&&this.lineOfSight(this.player,a)).sort((a,b)=>this.distance(this.player,a)-this.distance(this.player,b))[0];if(target&&this.selectTarget(target.id))this._autoPickedTarget=target;else this.cancelTarget();}
    }
    if(this.target?.alive&&!this.pendingCast){const slot=this.activeMoves().findIndex((m,i)=>m.kind!=='transform'&&m.kind!=='support'&&!root.BBTKCombat?.manualOnly(m)&&m.lvl<=this.team[this.active].level&&this.cooldownLeft(i)<=0);if(slot>=0)this.cast(slot);}
   }
  }
  tick.call(this,ms);this.captureEffects=(this.captureEffects||[]).filter(e=>e.until>this.clock);
 };
 W.prototype.catchTarget=function(random,ballId=2147){
  const target=this.target||this.nearestFainted(),balls=this.itemCount(ballId),from={...this.player};const result=catchTarget.call(this,random,ballId);
  if(this.itemCount(ballId)<balls&&target){this.captureEffects=this.captureEffects||[];this.captureEffects.push({x:target.x,y:target.y,z:target.z,from,success:result,ballId,born:this.clock,until:this.clock+timing.result+timing.reaction});}
  return result;
 };
})(typeof globalThis!=='undefined'?globalThis:this);
