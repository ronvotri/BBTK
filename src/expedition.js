/* Local traversal. Flight, Surf and riding are explicit and preserve the active member. */
(function(root){
 const W=root.BBTKCore.World,K=root.BBTKCore.key;
 W.prototype.travelState=function(){const t=this.story?.travel;return t&&['surf','fly','ride','bike'].includes(t.mode)?t:null;};
 W.prototype.hasHM=function(name){return String(this.form().dex?.hm||'').split(/\r?\n/).includes(name);};
 W.prototype.trainerOutfit=function(){const t=this.travelState();if(t?.outfit)return t.outfit;if(this.previewOutfit?.until>Date.now())return this.previewOutfit.id;if(this.storyState().skiing)return this.storyState().sex===1?890:891;if(this.storyState().underwater)return this.storyState().sex===1?800:801;return Number(this.storyState().outfit)||null;};
 W.prototype.beginTravel=function(mode){
  const fail=t=>{this.message(t);return false;};if(this.travelState())return fail('Hãy kết thúc di chuyển hiện tại trước.');if(this.gymBattle||!this.summoned||this.team[this.active].hp<=0||this.petOrder||this.storyState().underwater)return fail('Gọi Pokémon khỏe mạnh và kết thúc tương tác trước.');
  const outfit=this.data.content?.mounts?.[mode]?.[this.form().key];if(!outfit||!this.hasHM(mode==='fly'?'Fly':mode==='ride'?'Ride':'Surf'))return fail(this.form().name+' không có khả năng này.');
  if(mode==='fly'||mode==='ride'){const denied=this.fieldOrderDenied();if(denied)return fail(denied);}
  if(this.controlledWild)return fail('Kết thúc điều khiển Pokémon khác trước khi cưỡi, bay hoặc bơi.');
  if(this.storyState().arena?.active||Number(this.storageValue(60008))>=0)return fail('Không cưỡi, bay hoặc bơi trong đấu trường.');
  if(mode==='fly'&&Number(this.storageValue(60004))>0)return fail('Không bay trong thung lũng Charizard.');
  this.setAutoAttack(false);this.cancelTarget();this.path=[];this.storyState().travel={mode,key:this.form().key,outfit,origin:{x:this.player.x,y:this.player.y,z:this.player.z}};this.summoned=false;this.nativeEffect(21,this.player);this.message(mode==='fly'?'Đã bay · dùng nút lên/xuống để đổi độ cao.':mode==='ride'?'Đã cưỡi Pokémon.':'Đã sẵn sàng lướt trên mặt nước.');return true;
 };
 W.prototype.endTravel=function(){const t=this.travelState();if(!t)return false;const base=this._landTile(this.player.x,this.player.y,this.player.z),terrain=this.terrainAt(this.player.x,this.player.y,this.player.z);if(!base?.walk||terrain.includes('water')||terrain.includes('air')){this.message('Đến nền đất có thể đứng để kết thúc.');return false;}this.storyState().travel=null;this.storyState().underwater=false;this.summoned=true;this.placePet();this.cancelTarget();this.path=[];this.message('Đã trở lại đi bộ.');return true;};
 W.prototype.toggleBike=function(){const t=this.travelState();if(t?.mode==='bike')return this.endTravel();if(t||this.gymBattle||this.storyState().underwater||this.itemCount(805)+this.itemCount(803)<1)return false;const pvp=Number(this.storageValue(60008));if(this.storyState().arena?.active||pvp===0||pvp===1){this.message('Không dùng xe đạp trong đấu trường.');return false;}this.setAutoAttack(false);this.storyState().travel={mode:'bike',key:this.form().key,outfit:this.storyState().sex===1?811:810,origin:{...this.player}};this.summoned=false;this.cancelTarget();this.path=[];this.message('Đã lên xe đạp.');return true;};
 const tile=W.prototype.tileAt;W.prototype._landTile=function(x,y,z){const base=this.tileAt(x,y,z);return base?.air?undefined:base;};
 W.prototype.tileAt=function(x,y,z){const base=tile.call(this,x,y,z);if(!base&&this.travelState()?.mode==='fly'&&x>0&&y>0&&x<4096&&y<4096){const art=this.data.content.images[460];return art?{walk:true,solid:false,safe:false,art:['native:460'],air:true}:base;}return base;};
 const canWalk=W.prototype.canWalk;
 W.prototype.surfTileClear=function(x,y,z){const base=this.tileAt(x,y,z),c=this.data.content;if(!base||base.solid)return false;if(base.walk)return true;const traits=base.art.map(a=>a.startsWith('native:')?c?.images[a.split(':')[1]]:c?.itemTraits?.[a.split(':')[1]]);return traits.length>0&&traits.every(t=>t&&t.walk!==false);};
 W.prototype.canWalk=function(x,y,z,actor=null){
  if(!this.data.content)return canWalk.call(this,x,y,z);const base=this.tileAt(x,y,z),cid=Number(base?.art?.[0]?.split(':')[1]),kinds=this.terrainAt(x,y,z),mode=this.travelState()?.mode;
  if(base?.sourceBlocked)return false;
  if(base?.air)return (!actor||actor===this.player)&&mode==='fly';
  if(kinds.includes('water'))return (!actor||actor===this.player)&&(mode==='fly'||mode==='surf'&&this.surfTileClear(x,y,z))&&!base.solid;
  if(kinds.includes('underwater'))return !!base&&!base.solid;
  if(!base)return (!actor||actor===this.player)&&mode==='fly'&&x>0&&y>0&&x<4096&&y<4096&&z>=0&&z<=15;
  return !!base.walk;
 };
 // Old saves can contain a walking trainer on legacy sea ground. Recover only
 // this invalid position, on the same floor; never reset the party or inventory.
 W.prototype.savedShorePosition=function(p){
  if(!this.terrainAt(p.x,p.y,p.z).includes('water')||this.travelState())return null;
  for(let radius=1;radius<=48;radius++)for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
   if(Math.max(Math.abs(dx),Math.abs(dy))!==radius)continue;
   const x=p.x+dx,y=p.y+dy,base=this.tileAt(x,y,p.z),kinds=this.terrainAt(x,y,p.z),k=K(x,y,p.z);
   if(base?.walk&&!base.solid&&!kinds.some(t=>['water','air','underwater'].includes(t))&&this.canWalk(x,y,p.z)&&!this.occupiedNpc(x,y,p.z)&&!this.data.world?.pack?.transitions?.[k]&&!this.data.fieldActions?.stairs?.[k])return {...p,x,y};
  }
  return null;
 };
 W.prototype.relocate=async function(destination,options={}){
  if(this.travelling)return false;this.travelling=true;
  try{const [x,y,z]=destination;if(!Number.isInteger(x)||!Number.isInteger(y)||!Number.isInteger(z)||z<0||z>15)return false;await this.data.world.around(x,y,z);const base=this._landTile(x,y,z);if(options.emptyOnly&&base)return false;if(!this.canWalk(x,y,z)||this.occupiedNpc(x,y,z))return false;Object.assign(this.player,{x,y,z});this.path=[];this.cancelTarget();if(!this.travelState())this.placePet();this.nativeEffect(21,this.player);return true;}catch{this.message('Không đọc được điểm đến.');return false;}finally{this.travelling=false;}
 };
 W.prototype.changeAltitude=function(dz){if(this.travelState()?.mode!=='fly'||![-1,1].includes(dz))return Promise.resolve(false);const p=this.player;if(dz>0&&this._landTile(p.x,p.y,p.z)&&!this.terrainAt(p.x,p.y,p.z).includes('air')){this.message('Bạn đã ở sát mặt đất.');return Promise.resolve(false);}return this.relocate([p.x,p.y,p.z+dz],{emptyOnly:dz<0});};
 W.prototype.dive=function(direction){const p=this.player,kinds=this.terrainAt(p.x,p.y,p.z);if(Number(this.storageValue(50013))<4||this.gymBattle){this.message('Hoàn thành nhiệm vụ tàu mất tích để mở đồ lặn.');return Promise.resolve(false);}const down=direction===1;if(down?!kinds.includes('water'):!kinds.includes('underwater'))return Promise.resolve(false);return (async()=>{await this.data.world.around(p.x,p.y,p.z+(down?1:-1));const destination=[p.x,p.y,p.z+(down?1:-1)],kind=this.terrainAt(...destination);if(!kind.includes(down?'underwater':'water'))return false;const before=this.storyState().travel;this.storyState().travel=down?null:{mode:'surf',key:this.form().key,outfit:this.data.content.mounts.surf[this.form().key]||186,origin:{...p}};const ok=await this.relocate(destination);if(!ok)this.storyState().travel=before;else{this.storyState().underwater=down;this.summoned=down;this.placePet();}return ok;})();};
 const move=W.prototype.move;W.prototype.move=function(dx,dy){
  const p=this.player,kinds=this.terrainAt(p.x+dx,p.y+dy,p.z),prior=this.travelState();let started=false;
  if(this.data.content&&kinds.includes('water')&&!prior){if(!this.surfTileClear(p.x+dx,p.y+dy,p.z)||this.occupiedNpc(p.x+dx,p.y+dy,p.z))return false;if(!this.beginTravel('surf'))return false;started=true;}
  const result=move.call(this,dx,dy);if(!result&&started){this.storyState().travel=null;this.summoned=true;this.placePet();}
  if(result&&this.data.content){const here=this.terrainAt(p.x,p.y,p.z),state=this.storyState();if(prior?.mode==='surf'&&!here.includes('water'))this.endTravel();if(here.includes('underwater'))state.underwater=true;else if(state.underwater){state.underwater=false;this.placePet();}}
  return result;
 };
 const toggle=W.prototype.toggleSummon;W.prototype.toggleSummon=function(){if(this.travelState())return this.endTravel();return toggle.call(this);};
 const choose=W.prototype.choose;W.prototype.choose=function(index){if(this.travelState()){this.message('Trở về đi bộ trước khi đổi Pokémon.');return false;}return choose.call(this,index);};
 const tick=W.prototype.tick;W.prototype.tick=function(ms){if(this.travelState())this.summoned=false;tick.call(this,ms);if(this.travelState()&&this.team[this.active].hp<=0){const origin=this.travelState().origin;this.storyState().travel=null;this.relocate([origin.x,origin.y,origin.z]);this.summoned=true;}};
})(typeof globalThis!=='undefined'?globalThis:this);
