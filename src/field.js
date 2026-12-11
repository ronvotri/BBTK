/* Other is an environmental order, separate from the six combat slots. */
(function(root){
 const W=root.BBTKCore.World,K=root.BBTKCore.key;
 const HEADBUTT_MS=15*60*1000,FIELD_MS=15000;
 function headbuttActive(world,id){
  const w=world._headbuttEncounters?.get(id);
  return !!(w&&world.wild.includes(w)&&(w.alive||w.fainted&&w.faintUntil>world.clock||world.controlledWild?.target===w));
 }
 function headbuttDenied(world,id){
  const remaining=world.story?.fieldChanges?.[id];
  if(remaining>0){const seconds=Math.ceil(remaining/1000);return 'Cây Headbutt đang hồi · '+Math.floor(seconds/60)+' phút '+seconds%60+' giây.';}
  return headbuttActive(world,id)?'Hãy xử lý Pokémon đã rơi ra từ cây này trước khi Headbutt lần nữa.':null;
 }
 function spawnHeadbutt(world,order,id){
  if(typeof world.spawnLocal!=='function')return null;
  const level=world.team[world.active].level,list=level>=65?['scyther','butterfree','beedrill','primeape']:level>=30?['butterfree','beedrill','arbok','fearow','pidgeot','primeape']:['metapod','weedle','kakuna','mankey','ekans'];
  const name=list[Math.min(list.length-1,Math.floor(world.random()*list.length))],wildLevel=Math.max(1,level-5+Math.floor(world.random()*11));
  for(const [dx,dy]of [[0,0],[0,1],[1,0],[-1,0],[0,-1]]){
   const p={x:order.x+dx,y:order.y+dy,z:order.z};
   if(!world.canWalk(p.x,p.y,p.z)||world.safe(p)||world.occupiedNpc(p.x,p.y,p.z)||world.distance(world.player,p)===0||world.distance(world.pet,p)===0||world.wild.some(w=>world.distance(w,p)===0&&(w.alive||world.isCatchable(w))))continue;
   const w=world.spawnLocal(name,wildLevel,p,{headbuttTree:id});
   if(w){(world._headbuttEncounters||(world._headbuttEncounters=new Map())).set(id,w);return w;}
  }
  return null;
 }
 const tile=W.prototype.tileAt;
 W.prototype.fieldChanges=function(){this.story=this.story||{};return this.story.fieldChanges||(this.story.fieldChanges={});};
 W.prototype.tileAt=function(x,y,z){const base=tile.call(this,x,y,z),id=K(x,y,z),change=this.story?.fieldChanges?.[id],target=this.data.fieldActions?.targets[id];return base&&change>0&&target?{...base,...target,sourceBlocked:false}:base;};
 W.prototype.fieldTarget=function(x,y,z){const id=K(x,y,z);return !this.story?.fieldChanges?.[id]?this.data.fieldActions?.targets[id]:null;};
 // Other changes the companion's order, not the player's selected enemy.
 // Cancel queued attacks only on a new accepted field order. Preserve the
 // exact target object (including KO-first capture) and manual farm lock.
 W.prototype.prepareOtherOrder=function(commit=false){
  if(this.autoAttack)this.setAutoAttack(false,{keepTarget:true});
  this.pendingCast=null;
  if(commit&&this._timedMoves)this._timedMoves=this._timedMoves.filter(e=>!e.companion);
 };
 // Source order.lua: doSetCreatureLight(poke, 8, 215, -1).
 // Runtime actor-bound override, not the legacy saved camera vignette.
 const flashPair=Object.freeze([8,215]);
 // Original order.lua rejects sleeping/frozen companions and its exact arena.
 W.prototype.fieldOrderDenied=function(){const states=this.team[this.active]?.statuses||{},rule=this.data.sourceMovements?.teleport,center=rule?.blockedCenter,radius=rule?.blockedRadius;if(states.sleep?.remaining>0||states.freeze?.remaining>0)return 'Pokémon đang ngủ hoặc đóng băng, chưa thể nhận lệnh.';if(this.storyState().arena?.active||center&&this.player.z===center[2]&&Math.abs(this.player.x-center[0])<=radius[0]&&Math.abs(this.player.y-center[1])<=radius[1])return 'Không ra lệnh Pokémon trong đấu trường.';return null;};
 W.prototype.canUseFlash=function(existing=false){
  const m=this.team[this.active];
  return !!((existing||!this.fieldOrderDenied())&&this.summoned&&m?.hp>0&&this.pet&&this.pet.z===this.player.z&&!this.travelState?.()&&!this.controlledWild&&String(this.form()?.dex?.hm||'').split(/\r?\n/).some(s=>s.trim()==='Flash'));
 };
 W.prototype.flashLight=function(){
  const s=this._fieldFlash;if(!s)return null;
  if(!this.canUseFlash(true)||s.actor!==this.pet||s.member!==this.team[this.active]||s.key!==s.member.key||s.form!==this.form().key){this._fieldFlash=null;return null;}
  return flashPair;
 };
 W.prototype.toggleFlash=function(){
  const denied=this.fieldOrderDenied();if(denied){this.message(denied);return false;}
  if(!this.canUseFlash()){this._fieldFlash=null;this.message('Gọi Pokémon khỏe mạnh có Flash trên cùng tầng.');return false;}
  // Keep the local toggle-off UI; exact original off/lifetime logic is unknown.
  if(this.flashLight()){this._fieldFlash=null;this.message('Đã tắt Flash.');return true;}
  this._fieldFlash={actor:this.pet,member:this.team[this.active],key:this.team[this.active].key,form:this.form().key};
  this.message(this.form().name+' dùng Flash.');return true;
 };
 W.prototype.clearFieldCombatTarget=function(){this.target=null;this.pendingCast=null;this._farmSelectedId=null;};
 W.prototype.orderPet=function(x,y,z=this.player.z){
  const denied=this.fieldOrderDenied();if(denied){this.message(denied);return false;}
  if(!this.summoned||this.team[this.active].hp<=0||this.gymBattle||!Number.isInteger(x)||!Number.isInteger(y)||this.distance(this.player,{x,y,z})>8){this.message('Gọi Pokémon và chọn điểm trong 8 ô trên cùng tầng.');return false;}
  if(!this.companionWithinPresence({x,y,z})){this.message('Hãy chọn điểm trong tầm hiện diện của Pokémon.');return false;}
  const id=K(x,y,z),raw=this.data.fieldActions?.targets[id],rawAction=raw&&this.data.fieldActions.actions[raw.clientId];
  if(rawAction?.ability==='Headbutt'){const reason=headbuttDenied(this,id);if(reason){this.message(reason);return false;}}
  const object=this.fieldTarget(x,y,z),action=object&&this.data.fieldActions.actions[object.clientId];
  if(action&&!String(this.form().dex?.hm||'').split(/\r?\n/).map(s=>s.trim()).includes(action.ability)){this.message(this.form().name+' không có '+action.ability+'.');return false;}
  const goal=(a,b)=>action?this.distance({x:a,y:b,z},{x,y,z})===1&&(!(a!==x&&b!==y)||(this.canWalk(a,y,z)&&this.canWalk(x,b,z))):this.canWalk(a,b,z)&&a===x&&b===y;
  if(!action&&(!this.canWalk(x,y,z)||this.occupiedNpc(x,y,z)||this.wild.some(w=>w.alive&&w.x===x&&w.y===y&&w.z===z))){this.message('Hãy chọn đất trống, cây có thể cắt hoặc đá có thể phá.');return false;}
  const route=this.findPathFrom(this.pet,x,y,z,4000,goal);if(!goal(this.pet.x,this.pet.y)&&!route.length){this.message('Pokémon chưa tìm được lối đến đó.');return false;}
  this.prepareOtherOrder(true);this.petOrder={x,y,z,action,goal};this.message(action?this.form().name+' đang đến dùng '+action.ability+'.':'Đã ra lệnh Pokémon đến điểm được chọn.');return true;
 };
 const tickPet=W.prototype.tickPet;
 W.prototype.tickPet=function(){
  const o=this.petOrder;if(!o)return tickPet.call(this);
  if(this.target&&(!this.wild.includes(this.target)||(!this.target.alive&&!this.isCatchable(this.target))||this.distance(this.player,this.target)>12||this.safe(this.player)))this.clearFieldCombatTarget();
  if(!this.summoned||this.team[this.active].hp<=0||this.distance(this.player,o)>12||this.pet.z!==o.z){this.petOrder=null;return tickPet.call(this);}
  if(!o.goal(this.pet.x,this.pet.y)){if(this.clock>=this.nextPetStep){const path=this.findPathFrom(this.pet,o.x,o.y,o.z,4000,o.goal);if(!path.length||!this.stepActor(this.pet,path)){this.petOrder=null;this.message('Đường của Pokémon bị chặn.');}}return;}
  if(o.action){
   const id=K(o.x,o.y,o.z),headbutt=o.action.ability==='Headbutt';
   if(headbutt){
    const reason=headbuttDenied(this,id);
    if(reason||!spawnHeadbutt(this,o,id)){this.petOrder=null;this.message(reason||'Không có ô trống để Pokémon rơi ra. Hãy thử lại.');return;}
   }
   this.fieldChanges()[id]=headbutt?HEADBUTT_MS:FIELD_MS;this.beginActorAction(this.pet,{target:true,distance:1},650,o);
   this.fieldEffects=this.fieldEffects||[];this.fieldEffects.push({x:o.x,y:o.y,z:o.z,ability:o.action.ability,born:this.clock,until:this.clock+800});
   this.message(this.form().name+' dùng '+o.action.ability+'.');this.petOrder=null;
  }else if(!this.safe(this.player)&&!this.safe(this.pet))for(const wild of this.wild)if(wild.alive&&!wild.gym&&!wild.attackAt&&this.distance(this.pet,wild)<=2&&!this.safe(wild)&&this.lineOfSight(this.pet,wild))wild.attackAt=this.clock+900;
 };
 const tick=W.prototype.tick;
 W.prototype.tick=function(ms){
  const dt=Math.max(0,Math.min(250,ms));for(const [id,remaining]of Object.entries(this.story?.fieldChanges||{})){
   // Occupancy matters only at the end of regrowth. Long Headbutt timers
   // must not scan every wild actor on every frame.
   if(remaining>dt+500){this.story.fieldChanges[id]=remaining-dt;continue;}
   const [x,y,z]=id.split(',').map(Number),occupied=[this.player,...(this.summoned?[this.pet]:[]),...this.wild.filter(w=>w.alive)].some(a=>a.x===x&&a.y===y&&a.z===z);
   if(remaining<=dt&&!occupied)delete this.story.fieldChanges[id];else this.story.fieldChanges[id]=Math.max(occupied?500:0,remaining-dt);
  }
  tick.call(this,ms);
  if(this._headbuttEncounters)for(const [id,w]of this._headbuttEncounters){
   if(headbuttActive(this,id))continue;
   const index=this.wild.indexOf(w);if(index>=0)this.wild.splice(index,1);
   if(this.target===w)this.cancelTarget();
   this._headbuttEncounters.delete(id);
  }
  this.flashLight();if(this.fieldEffects)this.fieldEffects=this.fieldEffects.filter(e=>e.until>this.clock);
 };
 for(const name of ['cancelTarget','selectTarget','cast']){const original=W.prototype[name];W.prototype[name]=function(...args){this.petOrder=null;return original.apply(this,args);};}
 W.prototype.useStairAt=function(x,y,z=this.player.z){const stair=this.data.fieldActions?.stairs[K(x,y,z)];if(!stair||this.distance(this.player,{x,y,z})>1||this.travelling)return false;this.path=[];return this.travelThrough(stair.destination);};
 const move=W.prototype.move;
 W.prototype.move=function(dx,dy){if(Math.max(Math.abs(dx),Math.abs(dy))!==1)return false;const p=this.player;if(!(dx&&dy)&&this.useStairAt(p.x+dx,p.y+dy,p.z))return true;return move.call(this,dx,dy);};
})(typeof globalThis!=='undefined'?globalThis:this);
