/* Local Pokébag. Inventory uses the original server item IDs and save v1 storage. */
(function(root){
 const W=root.BBTKCore.World,previousSave=W.prototype.save;
 // Owner-approved offline progression; raw source containerSize is unchanged.
 const bagTiers=Object.freeze({1994:10,1997:20,1999:30,2003:40,13103:60,12898:80,13106:100});
 const tierEntries=Object.entries(bagTiers);
 root.BBTKBagTiers=bagTiers;
 function applyBagTiers(data){
  if(!data.content)return;
  for(const [id,capacity] of tierEntries){const item=data.itemCatalog?.[id];if(item?.kind==='bag'&&item.capacity!==capacity)item.capacity=capacity;}
 }
 // Assigned tools are a UI view of existing owned stacks, never a second inventory.
 W.prototype.isQuickTool=function(id){id=Number(id);const kind=this.data.itemCatalog?.[id]?.kind;return id===2120&&kind==='rope'||[13088,13089,13090,13091].includes(id)&&kind==='rod';};
 W.prototype.quickItemAllowed=function(id){return this.isQuickTool(id)||['ball','potion','revive','medicine'].includes(this.data.itemCatalog?.[id]?.kind);};
 W.prototype.isQuickToolAssigned=function(id){return this.isQuickTool(id)&&Array.isArray(this.story?.quickSlots)&&this.story.quickSlots.some(slot=>Number(slot)===Number(id));};
 // Keep the old capacity/depot rules independent of the temporary bag view.
 W.prototype.isCapacityGridItem=function(id){return !this.data.itemCatalog?.[id]?.unresolvedSourceLoot&&![13156,2120].includes(Number(id))&&!['evolution','rope'].includes(this.data.itemCatalog?.[id]?.kind);};
 W.prototype.isDepotGridItem=function(id){return this.isCapacityGridItem(id);};
 W.prototype.isInventoryGridItem=function(id){return this.isQuickTool(id)?!this.isQuickToolAssigned(id)&&!this.data.itemCatalog?.[id]?.unresolvedSourceLoot:this.isCapacityGridItem(id);};
 W.prototype.bagEquipment=function(){
  applyBagTiers(this.data);
  const s=this.storyState(),bag=this.data.itemCatalog?.[s.equippedBag],equipped=bag?.kind==='bag'?bag:null;
  if(s.bagEquipmentVersion==null||s.bagEquipmentVersion===0){if(equipped&&this.itemCount(s.equippedBag)>0)this.removeItem(Number(s.equippedBag),1);s.bagEquipmentVersion=1;}
  // Recompute display capacity without deleting items or granting imported characters new gear.
  if(this.data.content&&this.data.itemCatalog?.[1994]?.kind==='bag')s.bagCapacity=equipped?.capacity||bagTiers[1994];
  return equipped;
 };
 W.prototype.bagCapacityState=function(){
  this.bagEquipment();const s=this.storyState(),capacity=Number.isSafeInteger(s.bagCapacity)&&s.bagCapacity>0?s.bagCapacity:30;
  const ids=new Set([2147,...Object.keys(s.inventory).map(Number)]);
  const used=[...ids].filter(id=>Number.isSafeInteger(id)&&id>0&&this.isCapacityGridItem(id)&&this.itemCount(id)>0).length;
  return {capacity,used,free:Math.max(0,capacity-used),overflow:Math.max(0,used-capacity)};
 };
 // A slot represents one distinct visible item ID, not one unit.
 // Voluntary acquisitions cannot add a new stack at capacity; existing
 // stacks and hidden tools remain usable. One genuine capacity upgrade
 // may be acquired even when full, so the player can resolve overflow.
 W.prototype.canReceiveBagStack=function(id,{allowUpgrade=false}={}){
  if(!this.data.content||this.data.itemCatalog?.[1994]?.kind!=='bag')return true;
  id=Number(id);if(!Number.isSafeInteger(id)||id<1||id>65535)return false;
  const space=this.bagCapacityState(),item=this.data.itemCatalog?.[id];
  if(!this.isCapacityGridItem(id)||this.itemCount(id)>0||space.free>0)return true;
  return allowUpgrade&&item?.kind==='bag'&&Number.isInteger(item.capacity)&&item.capacity>space.capacity;
 };
 W.prototype.bagFullMessage=function(){return 'Túi đã đầy. Hãy gửi bớt đồ vào kho, bán đồ hoặc nâng cấp túi.';};
 // Called only by the trusted new-character startup, not by save migration.
 W.prototype.grantStarterBag=function(){
  this.bagEquipment();
  const s=this.storyState(),bag=this.data.itemCatalog?.[1994];
  if(!this.data.content||bag?.kind!=='bag'||s.bagInitialized||s.equippedBag||s.starterBagGranted)return false;
  s.equippedBag=1994;s.bagCapacity=bagTiers[1994];s.bagEquipmentVersion=1;s.starterBagGranted=true;
  return true;
 };
 W.prototype.isRikandoBag=function(id){return !!this.data.content&&!!this.data.sourceNpcRewards?.rikandoIds?.includes(Number(id))&&this.data.itemCatalog?.[id]?.kind==='bag';};
 W.prototype.rikandoBagPurchased=function(id){return this.isRikandoBag(id)&&this.storyState().bagPurchases?.[Number(id)]===true;};
 W.prototype.recordRikandoBagPurchase=function(id){
  if(!this.isRikandoBag(id)||this.rikandoBagPurchased(id))throw Error('Túi này chỉ được mua một lần trên mỗi nhân vật.');
  const s=this.storyState();if(!s.bagPurchases||typeof s.bagPurchases!=='object'||Array.isArray(s.bagPurchases))s.bagPurchases={};
  s.bagPurchases[Number(id)]=true;
 };
 W.prototype.equipBag=function(id){
  id=Number(id);this.bagEquipment();const item=this.data.itemCatalog?.[id],s=this.storyState();
  if(this.gymBattle||this.travelState?.()||this.travelling){this.message('Kết thúc chiến đấu hoặc di chuyển đặc biệt trước khi thay túi.');return false;}
  if(item?.kind!=='bag'||!Number.isInteger(item.capacity)||item.capacity<1||this.itemCount(id)<1)return false;
  if(Number(s.equippedBag)===id){this.message('Bạn đang trang bị loại túi này.');return false;}
  if(!this.removeItem(id,1))return false;s.equippedBag=id;s.bagCapacity=item.capacity;s.bagEquipmentVersion=1;this.message('Đã trang bị '+item.name+' · '+item.capacity+' ô. Túi đã chuyển vào ô trang bị.');return true;
 };
 W.prototype.itemsState=function(){
  const s=this.storyState();if(!this._itemsLoaded){this._itemsLoaded=true;this.potionReadyAt=this.clock+Math.max(0,Math.min(8000,Number(s.potionCooldown)||0));}
  this.bagEquipment();
  if(!Array.isArray(s.quickSlots))s.quickSlots=Array(root.BBTKCore.QUICK_SLOTS).fill(null);
  const tools=new Set();s.quickSlots=Array.from({length:root.BBTKCore.QUICK_SLOTS},(_,i)=>{const id=Number(s.quickSlots[i]);if(!this.quickItemAllowed(id))return null;if(this.isQuickTool(id)){if(tools.has(id)||this.itemCount(id)<1)return null;tools.add(id);}return id;});return s;
 };
 W.prototype.initializeBag=function(){const s=this.itemsState();if(s.bagInitialized)return false;s.bagInitialized=true;this.addItem(2274,3);return true;};
 W.prototype.bagEntries=function(){this.itemsState();const ids=new Set([2147,...Object.keys(this.storyState().inventory).map(Number)]);return [...ids].filter(id=>!this.data.itemCatalog?.[id]?.unresolvedSourceLoot&&(id===2147||this.itemCount(id)>0)).map(id=>({...this.data.itemCatalog?.[id],id,name:this.data.itemCatalog?.[id]?.name||this.data.world?.pack.itemNames[id]||'Vật phẩm '+id,kind:this.data.itemCatalog?.[id]?.kind||'material',count:this.itemCount(id)})).sort((a,b)=>a.id===2147?-1:b.id===2147?1:a.kind.localeCompare(b.kind)||a.id-b.id);};
 W.prototype.assignQuickItem=function(slot,id){if(!Number.isInteger(slot)||slot<0||slot>=root.BBTKCore.QUICK_SLOTS)return false;const s=this.itemsState();if(id===null){s.quickSlots[slot]=null;return true;}id=Number(id);if(!this.quickItemAllowed(id)||this.itemCount(id)<1)return false;if(this.isQuickTool(id))for(let i=0;i<s.quickSlots.length;i++)if(i!==slot&&s.quickSlots[i]===id)s.quickSlots[i]=null;s.quickSlots[slot]=id;return true;};
 W.prototype.useBagItem=function(id){
  const item=this.data.itemCatalog?.[id];if(!item||this.itemCount(id)<1){this.message('Vật phẩm đã hết.');return false;}
  if(item.kind==='ball')return this.catchTarget(undefined,Number(id));
  if(item.kind!=='potion'){this.message('Vật phẩm này dành cho nhiệm vụ hoặc chế tạo.');return false;}
  this.itemsState();if(this.gymBattle){this.message('Không dùng potion trong trận gym.');return false;}
  if(!this.summoned){this.message('Gọi Pokémon ra trước khi dùng potion.');return false;}
  const member=this.team[this.active];if(member.hp>=100){this.message('Pokémon đã đầy HP.');return false;}
  if(this.potionReadyAt>this.clock){this.message('Potion đang hồi '+Math.ceil((this.potionReadyAt-this.clock)/1000)+' giây.');return false;}
  if(!this.removeItem(id,1))return false;const before=member.hp;member.hp=Math.min(100,member.hp+item.heal);this.potionReadyAt=this.clock+8000;
  this.popups.push({x:this.pet.x,y:this.pet.y,z:this.pet.z,text:'+'+Math.round(member.hp-before),color:'#a5edb7',born:this.clock,until:this.clock+1000});this.message(item.name+' · hồi '+Math.round(member.hp-before)+'% HP cho '+this.form().name+'.');return true;
 };
 W.prototype.useQuickItem=function(slot){const id=this.itemsState().quickSlots[slot];return id?this.useBagItem(id):false;};
 W.prototype.buySupply=function(id,count=1,npcId='mark'){if(this.data.content&&this.isQuickTool(id)){this.message('Nhận công cụ qua nhiệm vụ ở Mark.');return false;}if(this.data.content&&this.data.services?.shop?.buy?.[id])return this.shopTrade('buy',id,count,npcId);const npc=this.npcs.find(n=>n.id===npcId),item=this.data.itemCatalog?.[id];if(!npc||!(npc.role==='shop'||npc.name==='Mark')||!this.canTalk(npcId)||!item?.price||!Number.isInteger(count)||count<1||count>99||this.coins<item.price*count)return false;if(!this.canReceiveBagStack(id,{allowUpgrade:count===1})){this.message(this.bagFullMessage());return false;}this.coins-=item.price*count;this.addItem(id,count);this.message('Đã mua '+count+' '+item.name+'.');return true;};
 W.prototype.save=function(){this.itemsState();const s=previousSave.call(this);s.story.potionCooldown=Math.max(0,this.potionReadyAt-this.clock);return s;};
})(typeof globalThis!=='undefined'?globalThis:this);
