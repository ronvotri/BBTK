/* Owner offline design: canonical size plus persistent ±15% HP/movement tradeoff. */
(function(root){
 'use strict';
 const W=root.BBTKCore.World;
 const clean=v=>Number.isFinite(v)&&v>=.85&&v<=1.15?Math.round(v*1000)/1000:1;
 W.prototype.pokemonSize=function(member){return clean(member?.sizeScale);};
 W.prototype.rollPokemonSize=function(){const value=(this.sizeRandom||Math.random)();return (850+Math.max(0,Math.min(300,Math.floor(value*301))))/1000;};
 W.prototype.initializePokemonSizes=function(){if(!this.data.pokemonSizes)return;for(const m of [...this.team,...(this.story?.box||[])])m.sizeScale=clean(m.sizeScale);for(const w of this.wild)if(w.sizeScale===undefined)w.sizeScale=this.rollPokemonSize();};
 W.prototype.rerollPokemonSize=function(w){if(this.data.pokemonSizes)w.sizeScale=this.rollPokemonSize();};
 W.prototype.pokemonSizeInfo=function(member,species){const factor=this.pokemonSize(member),base=this.data.pokemonSizes?.species[species.id]||this.data.pokemonSizes?.extraSpecies?.[species.id];return{factor,hp:factor,speed:2-factor,baseSpeed:base?.baseSpeed||60,heightMeters:base?base.heightMeters*factor:null,baseHeightMeters:base?.heightMeters??null,weightKg:base?base.weightKg*factor**3:null};};
 const spawn=W.prototype.spawnLocal; if(spawn)W.prototype.spawnLocal=function(...args){const w=spawn.apply(this,args);if(w&&this.data.pokemonSizes)w.sizeScale=w.sizeScale===undefined?this.rollPokemonSize():clean(w.sizeScale);return w;};
 W.prototype.damageHealthCost=function(actor,amount,type='normal'){const previous=this._healthCostActor;this._healthCostActor=actor;try{return this.damage(actor,amount,type);}finally{this._healthCostActor=previous;}};
 W.prototype.pokemonStepMs=function(member,species){const info=this.pokemonSizeInfo(member,species);return root.BBTKCore.STEP_MS*(this.data.pokemonSizes?.humanSpeedReference||60)/info.baseSpeed/info.speed;};
 const step=W.prototype.stepActor;W.prototype.stepActor=function(actor,path){const distance=path[0]?Math.hypot(path[0][0]-actor.x,path[0][1]-actor.y):1,base=(actor===this.pet?root.BBTKCore.STEP_MS:actor.stepDuration||root.BBTKCore.STEP_MS)*distance,ok=step.call(this,actor,path);if(ok&&this.data.pokemonSizes&&actor!==this.player){const m=actor===this.pet?this.team[this.active]:actor,s=actor===this.pet?this.form():this.catalog[actor.name],modifier=actor.stepDuration/base,old=actor.stepDuration;actor.stepDuration=this.pokemonStepMs(m,s)*distance*modifier;if(actor===this.pet)this.nextPetStep=this.clock+actor.stepDuration;else if(actor.stepAt<=this.clock+old+.01)actor.stepAt=this.clock+actor.stepDuration;}return ok;};
 const move=W.prototype.move;W.prototype.move=function(...args){const prior=this.travelState?.(),x=this.player.x,y=this.player.y,ok=move.apply(this,args),mode=prior?.mode||this.travelState?.()?.mode;if(ok&&this.data.pokemonSizes&&['ride','surf','fly'].includes(mode)&&(x!==this.player.x||y!==this.player.y))this.player.stepDuration*=this.pokemonStepMs(this.team[this.active],this.form())/root.BBTKCore.STEP_MS;return ok;};
 const save=W.prototype.save;W.prototype.save=function(){if(this.data.pokemonSizes){for(const m of [...this.team,...(this.story?.box||[])])m.sizeScale=clean(m.sizeScale);}return save.call(this);};
 W.prototype.landFlight=async function(){
  const travel=this.travelState?.();if(travel?.mode!=='fly'||this.travelling||this.gymBattle)return false;
  const origin={...this.player},member=this.team[this.active];this.travelling=true;
  try{for(let z=origin.z;z<=15;z++){await this.data.world.around(origin.x,origin.y,z);if(this.travelState()!==travel||this.team[this.active]!==member||this.player.x!==origin.x||this.player.y!==origin.y||this.player.z!==origin.z)return false;const base=this._landTile(origin.x,origin.y,z);if(!base)continue;const terrain=this.terrainAt(origin.x,origin.y,z);if(!base.walk||base.solid||base.sourceBlocked||terrain.some(t=>['water','underwater','air'].includes(t))||this.occupiedNpc(origin.x,origin.y,z)||this.wild.some(w=>w.alive&&w.x===origin.x&&w.y===origin.y&&w.z===z)){this.message('Bên dưới không có chỗ trống an toàn để hạ cánh.');return false;}this.player.z=z;this.path=[];return this.endTravel();}this.message('Chưa tìm thấy nền đất bên dưới để hạ cánh.');return false;}catch{this.message('Không đọc được chỗ hạ cánh. Hãy thử lại.');return false;}finally{this.travelling=false;}
 };
 const altitude=W.prototype.changeAltitude;W.prototype.changeAltitude=function(dz){if(this.wild.some(w=>w.alive&&w.x===this.player.x&&w.y===this.player.y&&w.z===this.player.z+dz)){this.message('Điểm đến đang có Pokémon.');return Promise.resolve(false);}return altitude.call(this,dz);};
 root.BBTKSize={clean};if(typeof module!=='undefined')module.exports=root.BBTKSize;
})(typeof globalThis!=='undefined'?globalThis:this);
