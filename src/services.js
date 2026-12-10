/* Local loot receipts, Mark's transactions and the upstairs Oak PC. */
(function(root){
 const W=root.BBTKCore.World,addItem=W.prototype.addItem;
 const markBagIds=new Set([1994,1997,1999,2003]);
 W.prototype.markBagSinglePurchase=function(id){return !!this.data.content&&markBagIds.has(Number(id))&&this.data.itemCatalog?.[id]?.kind==='bag';};
 W.prototype.markBagPurchased=function(id){return this.markBagSinglePurchase(id)&&this.storyState().bagPurchases?.[Number(id)]===true;};
 // Verified source lower Mark placements. Rare balls and bags retain their sources.
 const townMarkets=Object.freeze({
  '1006,1029,7':{rank:0,name:'Thị trấn khởi đầu',ball:2147,bag:1994},
  '1114,930,5':{rank:1,name:'Thành phố 1',ball:2642,bag:1997},
  '1208,846,7':{rank:2,name:'Thành phố 2',ball:2645,bag:1999},
  '989,810,7':{rank:3,name:'Thành phố 3',ball:2146,bag:2003},
  '1170,727,7':{rank:4,name:'Thị trấn Linh Hồn',ball:2146,bag:2003},
  '1261,689,6':{rank:5,name:'Thành phố 4',ball:2146,bag:2003}
 });
 const questTools=new Set([2120,13088,13089,13090,13091]),ordinaryBalls=new Set([2147,2642,2645,2146]),BAIT=65001;
 W.prototype.marketAt=function(npcId='mark'){
  const n=this.npcs.find(a=>a.id===npcId);if(!n||!(n.role==='shop'||n.name==='Mark')||n.role==='pokemonBuyer')return null;
  const exact=townMarkets[[n.x,n.y,n.z].join(',')];if(exact)return exact;
  if(!this.data.world?.pack.studioActors)return null;
  const nearby=Object.entries(townMarkets).filter(([key])=>{const [x,y,z]=key.split(',').map(Number);return n.z===z&&Math.max(Math.abs(n.x-x),Math.abs(n.y-y))<=8;});
  return nearby.length===1?nearby[0][1]:null;
 };
 root.BBTKMarkets=Object.freeze({townMarkets,BAIT});
 const stockByBadge=[
  [2147,2274,2275,1994],
  [2642,2273,1997],
  [2645,2272,2269],
  [2146,2271,1999,13156],
  [2270,2003]
 ];
 W.prototype.shopPrice=function(side,id,npcId='mark'){
  id=Number(id);
  const item=this.data.itemCatalog?.[id],price=this.data.services?.shop?.[side]?.[id];
  if(!item||!price||!['buy','sell'].includes(side))return null;
  if(side==='sell'||!this.data.content)return price;
  if(questTools.has(id)||this.markBagPurchased(id))return null;
  const market=this.marketAt(npcId);
  if(market){
   if(ordinaryBalls.has(id))return id===market.ball?price:null;
   if(markBagIds.has(id))return id===market.bag?price:null;
   if(id===BAIT)return price;
  }else if(this.data.serviceBuildings?.length&&(ordinaryBalls.has(id)||markBagIds.has(id)||id===BAIT))return null;
  if(item.unlockStorage&&Number(this.storageValue(item.unlockStorage))<item.unlockValue)return null;
  if(id===2361)return price;
  const badgeCount=[13504,13505,13506,13507].filter(badge=>this.itemCount(badge)>0).length;
  return stockByBadge.slice(0,badgeCount+1).some(tier=>tier.includes(id))?price:null;
 };
 W.prototype.addItem=function(id,count=1,reason){const protectedOverflow=!!reason&&!this.canReceiveBagStack(id),before=this.itemCount(id),result=addItem.call(this,id,count),received=this.itemCount(id)-before;if(reason&&received>0){const s=this.storyState(),entry={id:Number(id),count:received,at:Date.now(),reason,...(protectedOverflow?{protectedOverflow:true}:{})};s.lootLog=s.lootLog||[];s.lootLog.push(entry);if(s.lootLog.length>60)s.lootLog.shift();this.lootToasts=(this.lootToasts||[]).filter(e=>e.until>this.clock);const prior=this.lootToasts.length>=3?this.lootToasts[this.lootToasts.length-3]:null,startAt=Math.max(this.clock,prior?.until||0);this.lootToasts.push({...entry,startAt,until:startAt+4500});if(this.lootToasts.length>60)this.lootToasts.shift();}return result;};
 W.prototype.canShop=function(id='mark'){const n=this.npcs.find(n=>n.id===id);return !!n&&(n.role==='shop'||n.name==='Mark')&&this.canTalk(id)&&!this.gymBattle;};
 W.prototype.shopTrade=function(side,id,count,npcId='mark'){
  const fail=text=>{this.message(text);return false;};id=Number(id);
  if(!this.canShop(npcId))return fail('Hãy đến gần Mark để giao dịch.');
  if(!Number.isSafeInteger(count)||count<1||count>999999)return fail('Số lượng không hợp lệ.');
  const price=this.shopPrice(side,id,npcId),item=this.data.itemCatalog?.[id];if(price===null)return fail('Mark chưa giao dịch vật phẩm này.');
  const total=price*count;if(!Number.isSafeInteger(total))return fail('Số lượng không hợp lệ.');
  if(side==='buy'){
   const singleBag=this.markBagSinglePurchase(id);
   if(singleBag&&count!==1)return fail('Mỗi nhân vật chỉ mua một túi mỗi loại.');
   if(count>99||this.coins<total)return fail('Không đủ xu hoặc vượt 99 món mỗi lần mua.');
   if(!this.canReceiveBagStack(id,{allowUpgrade:count===1&&singleBag}))return fail(this.bagFullMessage());
   if(this.itemCount(id)+count>(id===2147?9999:999999))return fail('Số lượng trong túi đã đạt giới hạn.');
   this.coins-=total;this.addItem(id,count);
   if(singleBag){const s=this.storyState();if(!s.bagPurchases||typeof s.bagPurchases!=='object'||Array.isArray(s.bagPurchases))s.bagPurchases={};s.bagPurchases[id]=true;}
  }else{
   if(this.itemCount(id)<count)return fail('Không đủ vật phẩm để bán.');if(this.coins+total>999999)return fail('Ví xu đã đạt giới hạn.');
   if(!this.removeItem(id,count))return false;this.coins+=total;
  }
  this.message((side==='buy'?'Đã mua ':'Đã bán ')+count+' '+item.name+' · '+total+' xu.');return true;
 };
 const buyBalls=W.prototype.buyBalls;W.prototype.buyBalls=function(count,id='mark'){return this.data.content?this.shopTrade('buy',2147,count,id):buyBalls.call(this,count,id);};
 W.prototype.pcAt=function(x,y,z){return this.data.services?.pcs?.find(p=>p.x===x&&p.y===y&&p.z===z)||null;};
 W.prototype.nearestPc=function(){return (this.data.services?.pcs||[]).filter(p=>this.distance(this.player,p)<=2&&this.lineOfSight(this.player,p)).sort((a,b)=>this.distance(this.player,a)-this.distance(this.player,b))[0]||null;};
 W.prototype.canUsePc=function(){return !!this.nearestPc()&&!this.gymBattle&&!this.travelling;};
 W.prototype.refreshPcParty=function(active){this.active=Math.max(0,Math.min(this.team.length-1,active));this._combatBanks=undefined;this.cooldowns=this.combatBank();this.autoAttack=false;this.transform=null;this.guardUntil=0;this.swapUntil=this.clock+1000;this.cancelTarget();this.path=[];this.placePet();};
 W.prototype.pcTransfer=function(mode,partyIndex,boxIndex){
  const fail=text=>{this.message(text);return false;};if(!this.canUsePc())return fail('Dùng máy tính trên lầu tại nhà hoặc phòng lab Oak để mở PC.');
  const box=this.storyState().box,validParty=Number.isInteger(partyIndex)&&partyIndex>=0&&partyIndex<this.team.length,validBox=Number.isInteger(boxIndex)&&boxIndex>=0&&boxIndex<box.length&&this.catalog[box[boxIndex]?.key];
  if(mode==='deposit'&&(!validParty||this.team.length<=1))return fail('Cần giữ ít nhất một Pokémon trong đội.');
  if(mode==='withdraw'&&(!validBox||this.team.length>=6))return fail('Đội đã đủ 6 Pokémon; hãy đổi hoặc gửi một con trước.');
  if(mode==='swap'&&(!validParty||!validBox))return fail('Chọn Pokémon ở đội và PC để đổi.');
  if(!['deposit','withdraw','swap'].includes(mode))return false;
  const savedTeam=this.save().team;this.team=savedTeam;let active=this.active;
  if(mode==='deposit'){box.push(this.team.splice(partyIndex,1)[0]);if(partyIndex<active)active--;else if(partyIndex===active)active=0;}
  else if(mode==='withdraw')this.team.push(box.splice(boxIndex,1)[0]);
  else [this.team[partyIndex],box[boxIndex]]=[box[boxIndex],this.team[partyIndex]];
  this.refreshPcParty(active);this.message('Đã cập nhật đội Pokémon và kho PC.');return true;
 };
})(typeof globalThis!=='undefined'?globalThis:this);
