/* Local traversal. Flight, Surf and riding are explicit and preserve the active member. */
(function(root){
 const W=root.BBTKCore.World,K=root.BBTKCore.key;
 // Runtime-only reviewed overlays. No draft or native flag is activated automatically.
 // Index per world data, not per save; installation is explicit and atomic.
 const landingIndexes=new WeakMap();
 function installNoLandingZones(data,rows){
  if(!data||typeof data!=='object'||!Array.isArray(rows)||rows.length>512)throw Error('Invalid No Landing collection');
  const floors=Array.from({length:16},()=>[]),keys=new Set();let cells=0;
  for(const row of rows){
   if(!row||typeof row.key!=='string'||!/^bbtk\.zone\.[a-z0-9][a-z0-9-]{0,47}$/.test(row.key)||keys.has(row.key)
     ||!Array.isArray(row.rect)||row.rect.length!==4||!row.rect.every(v=>Number.isInteger(v)&&v>=0&&v<=65535)
     ||!Array.isArray(row.floors)||!row.floors.length||!row.floors.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=15&&(!i||v>row.floors[i-1])))throw Error('Invalid No Landing definition');
   const [x1,y1,x2,y2]=row.rect,n=(x2-x1+1)*(y2-y1+1)*row.floors.length;
   if(x1>x2||y1>y2||n>65536||(cells+=n)>262144)throw Error('No Landing selection exceeds budget');
   keys.add(row.key);const entry=Object.freeze({key:row.key,x1,y1,x2,y2});
   for(const z of row.floors)floors[z].push(entry);
  }
  landingIndexes.set(data,floors);return keys.size;
 }
 function noLandingAt(data,x,y,z){
  if(!Number.isInteger(x)||!Number.isInteger(y)||!Number.isInteger(z)||z<0||z>15)return null;
  return landingIndexes.get(data)?.[z].find(r=>x>=r.x1&&x<=r.x2&&y>=r.y1&&y<=r.y2)?.key||null;
 }
 root.BBTKZoneRuntime=Object.freeze({installNoLandingZones,noLandingAt});
 W.prototype.travelState=function(){const t=this.story?.travel;return t&&['surf','fly','ride','bike'].includes(t.mode)?t:null;};
 W.prototype.hasHM=function(name){return String(this.form().dex?.hm||'').split(/\r?\n/).includes(name);};
 W.prototype.trainerOutfit=function(){const t=this.travelState();if(t?.outfit)return t.outfit;if(this.previewOutfit?.until>Date.now())return this.previewOutfit.id;if(this.storyState().skiing)return this.storyState().sex===1?890:891;if(this.storyState().underwater)return this.storyState().sex===1?800:801;return Number(this.storyState().outfit)||null;};
 W.prototype.beginTravel=function(mode){
  const fail=t=>{this.message(t);return false;};if(this.travelState())return fail('Hãy kết thúc di chuyển hiện tại trước.');if(this.gymBattle||!this.summoned||this.team[this.active].hp<=0||this.petOrder||this.storyState().underwater)return fail('Gọi Pokémon khỏe mạnh và kết thúc tương tác trước.');
  const form=this.form(),mounts=this.data.content?.mounts?.[mode],outfit=mounts?.[form.key]||(form.shiny?mounts?.[form.dexBase]:null);if(!outfit||!this.hasHM(mode==='fly'?'Fly':mode==='ride'?'Ride':'Surf'))return fail(this.form().name+' không có khả năng này.');
  if(mode==='fly'||mode==='ride'){const denied=this.fieldOrderDenied();if(denied)return fail(denied);}
  if(this.controlledWild)return fail('Kết thúc điều khiển Pokémon khác trước khi cưỡi, bay hoặc bơi.');
  if(this.storyState().arena?.active||Number(this.storageValue(60008))>=0)return fail('Không cưỡi, bay hoặc bơi trong đấu trường.');
  if(mode==='fly'&&Number(this.storageValue(60004))>0)return fail('Không bay trong thung lũng Charizard.');
  this.setAutoAttack(false);this.cancelTarget();this.path=[];this.storyState().travel={mode,key:this.form().key,outfit,origin:{x:this.player.x,y:this.player.y,z:this.player.z}};this.summoned=false;this.nativeEffect(21,this.player);this.message(mode==='fly'?'Đã bay · dùng nút lên/xuống để đổi độ cao.':mode==='ride'?'Đã cưỡi Pokémon.':'Đã sẵn sàng lướt trên mặt nước.');return true;
 };
 function finishTravel(w){w.storyState().travel=null;w.storyState().underwater=false;w.summoned=true;w.placePet();w.cancelTarget();w.path=[];w.message('Đã trở lại đi bộ.');return true;}
 const zoneDenied='Khu vực này không cho hạ cánh. Hãy bay ra ngoài và đi qua lối vào.';
 const groundDenied='Đến nền đất có thể đứng để kết thúc.';
 function flightLandingDenied(w,x,y,z){
  if(noLandingAt(w.data,x,y,z))return zoneDenied;
  const base=w._landTile(x,y,z),terrain=w.terrainAt(x,y,z);
  if(!base?.walk||base.solid||base.sourceBlocked||terrain.some(k=>['water','air','underwater'].includes(k))
    ||!w.canWalk(x,y,z)||w.occupiedNpc(x,y,z)||w.wild?.some(a=>a.alive&&a.x===x&&a.y===y&&a.z===z))return groundDenied;
  return null;
 }
 W.prototype.endTravel=function(){
  const t=this.travelState();if(!t)return false;
  if(t.mode==='fly'){
   if(this.travelling)return false;
   const denied=flightLandingDenied(this,this.player.x,this.player.y,this.player.z);if(denied){this.message(denied);return false;}
  }else{
   const base=this._landTile(this.player.x,this.player.y,this.player.z),terrain=this.terrainAt(this.player.x,this.player.y,this.player.z);
   if(!base?.walk||terrain.includes('water')||terrain.includes('air')){this.message(groundDenied);return false;}
  }
  return finishTravel(this);
 };
 // F3 / HUD / pad landing: find the first real surface in the current column.
 // Never skip a roof, water, a blocked ground or a restricted first surface.
 // Inspect before committing; refused landing retains the original altitude.
 W.prototype.landFlight=async function(){
  const travel=this.travelState();if(travel?.mode!=='fly'||this.travelling||this.gymBattle)return false;
  const {x,y,z}=this.player,member=this.team[this.active],map=this.data.world;
  const unchanged=()=>!this.gymBattle&&this.travelState()===travel&&this.team[this.active]===member&&member?.hp>0&&this.player.x===x&&this.player.y===y&&this.player.z===z;
  if(!map||!unchanged())return false;
  this.travelling=true;let committed=false,loadedDestination=false;
  try{
   const limit=z<=7?7:15;
   for(let floor=z;floor<=limit;floor++){
    if(map.load)await map.load(K(x>>5,y>>5,floor));else await map.around(x,y,floor);
    if(!unchanged())return false;
    if(!this._landTile(x,y,floor))continue;
    let denied=flightLandingDenied(this,x,y,floor);
    if(denied){this.message(denied);return false;}
    loadedDestination=true;await map.around(x,y,floor);
    if(!unchanged())return false;
    denied=flightLandingDenied(this,x,y,floor);
    if(denied){this.message(denied);return false;}
    this.player.z=floor;committed=true;return finishTravel(this);
   }
   this.message(groundDenied);return false;
  }catch{this.message('Không đọc được điểm hạ cánh.');return false;}
  finally{
   if(!committed&&loadedDestination&&unchanged())try{await map.around(x,y,z);}catch{}
   this.travelling=false;
  }
 };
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
 function applyLocation(world,x,y,z){
  Object.assign(world.player,{x,y,z});world.path=[];world.cancelTarget();
  if(!world.travelState())world.placePet();
  world.nativeEffect(21,world.player);
 }
 W.prototype.relocate=async function(destination,options={}){
  if(this.travelling)return false;this.travelling=true;
  try{const [x,y,z]=destination;if(!Number.isInteger(x)||!Number.isInteger(y)||!Number.isInteger(z)||z<0||z>15)return false;await this.data.world.around(x,y,z);const base=this._landTile(x,y,z);if(options.emptyOnly&&base)return false;if(!this.canWalk(x,y,z)||this.occupiedNpc(x,y,z))return false;applyLocation(this,x,y,z);return true;}catch{this.message('Không đọc được điểm đến.');return false;}finally{this.travelling=false;}
 };
 W.prototype.changeAltitude=function(dz){if(this.travelState()?.mode!=='fly'||![-1,1].includes(dz))return Promise.resolve(false);const p=this.player;if(dz>0&&this._landTile(p.x,p.y,p.z)&&!this.terrainAt(p.x,p.y,p.z).includes('air')){this.message('Bạn đã ở sát mặt đất.');return Promise.resolve(false);}return this.relocate([p.x,p.y,p.z+dz],{emptyOnly:dz<0});};
 W.prototype.dive=async function(direction){
  if(this.travelling||![-1,1].includes(direction))return false;
  if(Number(this.storageValue(50013))<4){this.message('Hoàn thành nhiệm vụ tàu mất tích để mở đồ lặn.');return false;}
  if(this.gymBattle){this.message('Hãy kết thúc trận đấu trước khi lặn hoặc nổi lên.');return false;}
  const origin={...this.player},down=direction===1,state=this.storyState(),member=this.team[this.active];
  const {x,y}=origin,z=origin.z+direction,travel=state.travel,underwater=state.underwater;
  if(z<0||z>15||!this.terrainAt(x,y,origin.z).includes(down?'water':'underwater'))return false;
  this.travelling=true;
  try{
   await this.data.world.around(x,y,z);
   if(this.distance(this.player,origin)!==0||state.travel!==travel||state.underwater!==underwater||this.team[this.active]!==member||this.gymBattle)return false;
   if(!this.terrainAt(x,y,z).includes(down?'underwater':'water')||this.occupiedNpc(x,y,z)){
    this.message(down?'Chỗ này chưa có lối lặn xuống.':'Chỗ này chưa có lối nổi lên.');return false;
   }
   const form=this.form().key;
   const nextTravel=down?null:{mode:'surf',key:form,outfit:this.data.content.mounts.surf[form]||186,origin};
   state.travel=nextTravel;
   let walkable;
   try{walkable=this.canWalk(x,y,z);}finally{state.travel=travel;}
   if(!walkable){this.message('Lối di chuyển đang bị chắn.');return false;}
   state.travel=nextTravel;state.underwater=down;this.summoned=down;applyLocation(this,x,y,z);
   if(!down)this.placePet();
   return true;
  }catch{
   this.message('Không đọc được lối lặn hoặc nổi lên.');return false;
  }finally{
   this.travelling=false;
  }
 };
 const move=W.prototype.move;W.prototype.move=function(dx,dy){
  if(this.travelling)return false;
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
