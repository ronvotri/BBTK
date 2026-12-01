/* Atomic offline items and evolution, derived from poke exp.lua and item actions. */
(function(root){
 const W=root.BBTKCore.World,cap=(n,a,b)=>Math.max(a,Math.min(b,n));
 const heal=W.prototype.healAt;W.prototype.healAt=function(id){if(this.data.content&&this.gymBattle){this.message('Kết thúc trận đấu trước khi hồi phục tại NPC.');return false;}const ok=heal.call(this,id);if(ok&&this.clearMemberStatuses){for(const member of this.team)this.clearMemberStatuses(member);this.supportBuff=null;}return ok;};
 const trade=W.prototype.shopTrade;W.prototype.shopTrade=function(side,id,n,npcId){const item=this.data.itemCatalog[id];if(side==='buy'&&item?.unlockStorage&&this.storageValue(item.unlockStorage)<item.unlockValue){this.message('Hoàn thành nghiên cứu Eltie để mua Boost Stone.');return false;}return trade.call(this,side,id,n,npcId);};
 W.prototype.clearMemberStatuses=function(member){member.statuses={};if(member===this.team[this.active]){this.pet.statuses={};this.pet.hurtUntil=0;}return true;};
 W.prototype.evolutionOptions=function(index=this.active){const m=this.team[index],e=this.data.content?.evolution;if(!m||!e)return [];const result=[];if(e.level[m.key])result.push({target:e.level[m.key].evolution,level:e.level[m.key].level,items:[],trigger:13097});if(e.stone[m.key]){const rule=e.stone[m.key];result.push({target:rule.evolution,items:[[rule.item1,rule.count],[rule.item2,rule.count2]].filter(([id,n])=>id>0&&n>0)});}if(m.key==='eevee')for(const [id,target]of [[2283,'flareon'],[2277,'vaporeon'],[2279,'jolteon']])result.push({target,items:[[id,1]]});const trades={kadabra:'alakazam',machoke:'machamp',graveler:'golem',haunter:'gengar'};if(trades[m.key])result.push({target:trades[m.key],items:[[13156,1]]});return result;};
 W.prototype.evolveMember=function(id,index=this.active){
  const fail=t=>{this.message(t);return false;},member=this.team[index];if(!member||this.gymBattle||this.travelState?.()||member.hp<=0)return fail('Hồi phục Pokémon và dừng di chuyển đặc biệt trước khi tiến hóa.');
  const rule=this.evolutionOptions(index).find(r=>r.trigger===Number(id)||r.items.some(([item])=>item===Number(id)));
  if(!rule||!this.catalog[rule.target]||this.itemCount(id)<1)return fail('Vật phẩm không phù hợp với Pokémon này.');if(rule.level&&member.level<rule.level)return fail('Cần cấp '+rule.level+' để tiến hóa.');
  if(rule.items.some(([item,n])=>this.itemCount(item)<n))return fail('Chưa đủ đá tiến hóa.');
  for(const [item,n]of rule.items)this.removeItem(item,n);const before=this.catalog[member.key].name;member.key=rule.target;member.hp=100;member.xp=0;this.clearMemberStatuses(member);this.seen.add(member.key);
  if(index===this.active){this.transform=null;this._combatBanks=undefined;this.cooldowns=this.combatBank();this.cancelTarget();this.placePet();this.nativeEffect(32,this.pet);}
  this.message(before+' đã tiến hóa thành '+this.catalog[member.key].name+'!');return true;
 };
 W.prototype.boostMember=function(index=this.active){const member=this.team[index];if(!member||this.gymBattle||this.travelState?.()||this.storageValue(50005)!==5){this.message('Hoàn thành nghiên cứu của Eltie trước khi dùng máy Boost.');return false;}if((member.boost||0)>=50||this.itemCount(2361)<1){this.message('Cần Boost Stone; mức Boost tối đa là 50.');return false;}this.removeItem(2361,1);member.boost=(member.boost||0)+1;this.nativeEffect(29,this.player);this.message(this.catalog[member.key].name+' · Boost +'+member.boost);return true;};
 const use=W.prototype.useBagItem;
 W.prototype.useBagItem=function(id,index=this.active){
  id=Number(id);const member=this.team[index],item=this.data.itemCatalog?.[id];if(!member||this.itemCount(id)<1)return false;
  if(item?.kind==='currency'){const rate=({2148:.01,2152:1,2160:100})[id],stock=this.itemCount(id),count=Math.min(stock,Math.floor((999999-this.coins)/rate));if(!rate||count<1)return false;const cents=Math.round(count*rate*100)+(this.storyState().walletCents||0);this.removeItem(id,count);this.coins+=Math.floor(cents/100);this.storyState().walletCents=cents%100;this.message('Đã đổi tiền vào ví.');return true;}
  if(item?.kind==='evolution')return this.evolveMember(id,index);
  if(item?.kind==='medicine'){
   if(this.gymBattle)return false;const statuses=member.statuses||{};if(!Object.keys(statuses).length){this.message('Pokémon không có trạng thái bất lợi.');return false;}this.removeItem(id,1);this.clearMemberStatuses(member);this.nativeEffect(25,index===this.active?this.pet:this.player);this.message('Đã chữa trạng thái cho '+this.catalog[member.key].name+'.');return true;
  }
  if(item?.kind==='revive'){
   if(this.gymBattle||member.hp>0){this.message('Revive dùng cho Pokémon đã xỉu, ngoài trận gym.');return false;}this.removeItem(id,1);member.hp=100;member.recharge={};this.clearMemberStatuses(member);if(index===this.active){this._combatBanks=undefined;this.cooldowns=this.combatBank();this.nativeEffect(25,this.pet);}this.message('Đã hồi sinh '+this.catalog[member.key].name+'.');return true;
  }
  if(item?.kind==='candy'){
   if(this.gymBattle||member.level>=100||member.hp<=0)return false;this.removeItem(id,1);member.level++;member.xp=0;this.nativeEffect(27,this.player);this.message(this.catalog[member.key].name+' lên cấp '+member.level+'!');return true;
  }
  if(item?.kind==='bag'){this.storyState().bagCapacity=Math.max(this.storyState().bagCapacity||30,item.capacity||30);this.message('Đã trang bị '+item.name+'.');return true;}
  if(item?.kind==='rope'){this.ropeArmed=true;this.message('Chọn điểm dây thừng ở cửa hang.');return true;}
  if(item?.kind==='bike')return this.toggleBike?.()||false;
  if(item?.kind==='rod'){this.fishingRod=id;this.message('Chọn ô nước để câu bằng '+item.name+'.');return true;}
  if(item?.kind==='box'){
   if(this.gymBattle)return false;const boxes=this.storyState().proBoxes||(this.storyState().proBoxes=[]),type=boxes[0]||'normal',list=(this.data.content.boxPools[type]||[]).filter(k=>this.catalog[k]);if(!list.length)return false;const chosen=list[Math.min(list.length-1,Math.floor(this.random()*list.length))];this.removeItem(id,1);if(boxes.length)boxes.shift();this.givePokemon(chosen,30);this.nativeEffect(27,this.player);return true;
  }
  if(item?.kind==='boost'){this.message('Dùng Boost Stone tại máy Boost sau nhiệm vụ Eltie.');return false;}
  if(index!==this.active&&item?.kind==='potion'){
   this.itemsState();if(this.gymBattle||member.hp<=0||member.hp>=100||this.potionReadyAt>this.clock)return false;this.removeItem(id,1);member.hp=Math.min(100,member.hp+item.heal);this.potionReadyAt=this.clock+8000;this.message(item.name+' · '+this.catalog[member.key].name+' HP '+Math.ceil(member.hp)+'%.');return true;
  }
  if(item?.kind==='potion'&&member.hp<=0){this.message('Pokémon đã xỉu. Hãy dùng Revive hoặc đến nơi hồi phục.');return false;}
  return use.call(this,id);
 };
 const save=W.prototype.save;
 W.prototype.save=function(){const state=save.call(this);for(let i=0;i<state.team.length;i++)Object.assign(state.team[i],{boost:cap(Number(this.team[i].boost)||0,0,50),nickname:String(this.team[i].nickname||'').slice(0,32),gender:this.team[i].gender||'none',locked:!!this.team[i].locked,statuses:JSON.parse(JSON.stringify(this.team[i].statuses||{})),ballStyle:Number(this.team[i].ballStyle)||0,moveNames:this.team[i].moveNames||{},lockUntil:this.team[i].lockUntil||0});return state;};
 root.BBTKProgression={};
})(typeof globalThis!=='undefined'?globalThis:this);
