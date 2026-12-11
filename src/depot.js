/* SID2589 item depots. Shared vault within one character, separate from Pokemon PC. */
(function(root){
 const W=root.BBTKCore.World,source=typeof DEPOT_PLACES==='undefined'?null:DEPOT_PLACES;
 root.BBTKDepotPlaces=source;
 W.prototype.depotAt=function(x,y,z=this.player.z){
  const places=this.data.depotPlaces||source,original=this.data.sourceRules?.source?.['data/world/poke.otbm'];if(!places||!(places.sourceMapSha256===original||(this.data.mapImport?.policy==='studio-world-v3'&&root.BBTKMapImport?.matches(this.data.world?.pack,this.data.mapImport,'map',original)&&places.sourceMapSha256===root.BBTKMapImport.sourceHashes(this.data.world.pack)['data/world/poke.otbm'])))return null;
  const row=places.depots.find(r=>r.pos[0]===x&&r.pos[1]===y&&r.pos[2]===z);if(!row)return null;
  const tile=this.tileAt(x,y,z);if(!tile?.art.some(a=>a.startsWith('0:'+row.clientId+':')||a==='native:'+row.sid))return null;
  return {x,y,z,sid:row.sid};
 };
 W.prototype.nearestDepot=function(){const places=this.data.depotPlaces||source;return (places?.depots||[]).map(r=>({x:r.pos[0],y:r.pos[1],z:r.pos[2]})).filter(p=>this.distance(this.player,p)<=2&&this.depotAt(p.x,p.y,p.z)&&this.lineOfSight(this.player,p,true)).sort((a,b)=>this.distance(this.player,a)-this.distance(this.player,b))[0]||null;};
 W.prototype.canUseDepot=function(){return !!this.nearestDepot()&&!this.gymBattle&&!this.travelState?.()&&!this.travelling;};
 W.prototype.itemDepotState=function(){const s=this.storyState();if(!s.itemDepot||typeof s.itemDepot!=='object'||Array.isArray(s.itemDepot))s.itemDepot={inventory:{},boundBalls:{}};for(const k of ['inventory','boundBalls'])if(!s.itemDepot[k]||typeof s.itemDepot[k]!=='object'||Array.isArray(s.itemDepot[k]))s.itemDepot[k]={};return s.itemDepot;};
 W.prototype.depotItemCount=function(id){const n=this.itemDepotState().inventory[id];return Number.isSafeInteger(n)&&n>0&&n<=999999?n:0;};
 W.prototype.depotTransfer=function(side,id,count){
  const fail=t=>{this.message(t);return false;};
  if(!this.canUseDepot())return fail('Đến gần bục đỏ để gửi/rút vật phẩm.');
  if(!['deposit','withdraw'].includes(side)||!Number.isSafeInteger(id)||id<1||id>65535||!Number.isSafeInteger(count)||count<1||count>999999)return fail('Số lượng không hợp lệ.');
  if(side==='deposit'&&(!this.isDepotGridItem(id)||this.isQuickToolAssigned(id)))return fail('Công cụ đặc biệt hoặc đang gắn ô dùng nhanh không thể gửi vào kho.');
  this.bagEquipment();
  const s=this.storyState(),d=this.itemDepotState(),put=side==='deposit',owned=this.itemCount(id),stored=this.depotItemCount(id),available=put?owned:stored,limit=put?999999:id===2147?9999:999999;
  if(count>available||(put?stored:owned)+count>limit)return fail('Không đủ vật phẩm hoặc chồng đồ đã đầy.');
  if(!put&&!this.canReceiveBagStack(id,{allowUpgrade:count===1}))return fail(this.bagFullMessage());
  if(put&&s.bagEquipmentVersion!==1&&Number(s.equippedBag)===id&&owned-count<1)return fail('Tháo túi đang trang bị trước khi gửi.');
  const vaultBound=d.boundBalls[id],validBound=vaultBound&&Number.isSafeInteger(vaultBound.count)&&vaultBound.count>0&&vaultBound.count<=stored&&typeof vaultBound.owner==='string'&&vaultBound.owner.length>0&&vaultBound.owner.length<=64?vaultBound:null;
  const sourceBound=put?this.boundBall(id):validBound,destBound=put?validBound:this.boundBall(id),movedBound=sourceBound?Math.min(count,sourceBound.count):0;
  if(movedBound&&destBound&&sourceBound.owner!==destBound.owner)return fail('Không gộp Pokéball có dấu sở hữu khác nhau.');
  if(put){if(!this.removeItem(id,count))return false;d.inventory[id]=stored+count;if(movedBound)d.boundBalls[id]={count:(validBound?.count||0)+movedBound,owner:sourceBound.owner};}
  else{this.addItem(id,count);d.inventory[id]=stored-count;if(!d.inventory[id])delete d.inventory[id];if(movedBound){const left=validBound.count-movedBound;if(left)d.boundBalls[id]={...validBound,count:left};else delete d.boundBalls[id];this.bindSourceBalls(id,movedBound,validBound.owner);}}
  this.message((put?'Đã gửi ':'Đã rút ')+count+' '+(this.data.itemCatalog?.[id]?.name||this.data.world?.pack.itemNames[id]||'vật phẩm')+'.');return true;
 };
})(typeof globalThis!=='undefined'?globalThis:this);
