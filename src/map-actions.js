/* Action IDs and unique IDs retain their original map identity and save-v1 gates. */
(function(root){
 const W=root.BBTKCore.World,K=root.BBTKCore.key;
 W.prototype.mapActionAt=function(x,y,z=this.player.z){
  const k=K(x,y,z),objects=this.data.content?.mapItems[k]||[];
  for(const item of objects){const token=k+':'+item.sid+':'+(item.uid||item.aid||0);if(this.story?.mapRemoved?.[token])continue;const binding=this.data.content.actions.find(a=>item.uid&&a.uniqueid.includes(item.uid))||this.data.content.actions.find(a=>item.aid&&a.actionid.includes(item.aid))||this.data.content.actions.find(a=>a.itemid.includes(item.sid));if(binding)return {x,y,z,k,token,item,binding};}
  // AddItem is a movement event. Never replace an existing quest or door action.
  for(const item of objects){
   if(item.uid||item.aid||![1786,1788,1790,1792].includes(item.sid))continue;
   const binding=this.data.content.movements?.find(m=>m.type==='AddItem'&&m.tileitem==='1'&&m.value==='dough.lua'&&m.itemid.includes(item.sid));
   const token=k+':'+item.sid+':0';
   if(binding&&!this.story?.mapRemoved?.[token]&&!this.story?.mapEdits?.[k])return {x,y,z,k,token,item,binding};
  }
  return null;
 };
 W.prototype.editMap=function(ref,to){const s=this.storyState();s.mapEdits=s.mapEdits||{};s.mapEdits[ref.k]={from:ref.item.sid,to};if(to===0){s.mapRemoved=s.mapRemoved||{};s.mapRemoved[ref.token]=true;}};
 W.prototype.mapGateAllowed=function(item,actor=null){const aid=Number(item?.aid)||0,player=!actor||actor===this.player;if(!aid||[100,189,190].includes(aid))return true;if(aid>=191&&aid<=193)return aid===(player?191:192);if(aid>=194&&aid<=196)return aid!==(player?194:195);if(aid>=186&&aid<=188)return (this.storyState().sex||0)===aid-186;if(aid>=180&&aid<=185)return aid===180;if(aid>=150&&aid<180)return aid<=151;if(aid>100&&aid<150)return (this.storyState().vocation||1)===aid-100;if(aid>=1000&&aid<=50000)return (this.team?.[this.active]?.level||this._restoreLevel||10)>=aid-1000;return Number(this.storageValue(aid))>0;};
 const canWalk=W.prototype.canWalk;W.prototype.canWalk=function(x,y,z,actor=null){if(this.data.content){const ref=this.mapActionAt(x,y,z);if(ref?.binding.value?.startsWith('door/')){const to=this.story?.mapEdits?.[ref.k]?.to,open=to&&to!==ref.item.sid&&this.data.content.images[to]?.walk!==false;if(!open&&!this.mapGateAllowed(ref.item,actor))return false;}const pressure=(this.data.content.mapItems[K(x,y,z)]||[]).find(i=>[416,426,446,3216,3202,11059].includes(i.sid)&&i.aid);if(pressure&&!(root.BBTKSourceMovements?root.BBTKSourceMovements.actorGate(this,pressure,actor):this.mapGateAllowed(pressure,actor)))return false;}return canWalk.call(this,x,y,z,actor);};
 const tile=W.prototype.tileAt;
 W.prototype.tileAt=function(x,y,z){
  const base=tile.call(this,x,y,z),edit=this.story?.mapEdits?.[K(x,y,z)],c=this.data.content;if(!base||!edit||!c)return base;
  const from=c.images[edit.from]?.clientId,opened=c.images[c.doors[edit.from]]?.clientId,art=base.art.filter(a=>![from,opened].includes(Number(a.split(':')[1])));if(edit.to)art.push('native:'+edit.to);
  const traits=art.map(a=>a.startsWith('native:')?c.images[a.split(':')[1]]:c.itemTraits?.[a.split(':')[1]]).filter(Boolean);
  return {...base,art,sourceBlocked:false,walk:traits.some(t=>t.ground)&&traits.every(t=>t.walk!==false),solid:traits.some(t=>t.solid)};
 };
 /* Original Pewter/Desert/Venom chests return the trainer and summoned Pokémon
    to the town temple. In the offline world, home is the last registered recovery
    point, or the original start for a schema-1 save with no home yet. */
 W.prototype.claimTownQuest=async function(uid,q){
  const s=this.storyState(),fail=t=>{this.message(t);return false;};
  if(this.storageValue(uid)>0)return fail('Bạn đã nhận phần thưởng này.');
  if(this._townQuestPending||this.travelling||this.gymBattle||s.arena?.active||this.travelState()||s.underwater)return fail('Kết thúc di chuyển hoặc trận đấu trước khi mở rương.');
  if(this.team[this.active].level<q.level)return fail('Cần cấp '+q.level+' để mở rương.');
  if(q.items.some(([id,n])=>this.itemCount(id)+n>999999))return fail('Túi không đủ chỗ nhận toàn bộ phần thưởng.');
  const home=s.home||{x:this.data.start[0],y:this.data.start[1],z:this.data.start[2]};
  this._townQuestPending=true;
  try{
   // A failed destination must not consume the one-time storage gate or grant partial loot.
   let landing=home;const temple=this.sourceTemple?.(s.town);if(temple&&K(home.x,home.y,home.z)===K(temple.x,temple.y,temple.z)){try{await this.data.world.around(home.x,home.y,home.z);}catch{return fail('Không thể đọc điểm hồi phục. Rương vẫn chưa nhận thưởng.');}landing=this.sourceTempleLanding(s.town);}
   if(!landing||!await this.relocate([landing.x,landing.y,landing.z]))return fail('Không thể về điểm hồi phục. Rương vẫn chưa nhận thưởng.');
   this.setAutoAttack(false);
   s.skiing=false;
   s.storage[uid]=1;
   for(const [id,n]of q.items)this.addItem(id,n,'Nhận được');
   s.trainerXp+=q.xp;
   this.message('Hoàn thành thử thách · +'+q.xp+' EXP huấn luyện viên. Đã trở về điểm hồi phục.');
   return true;
  }finally{this._townQuestPending=false;}
 };
 W.prototype.questChest=function(ref){
  const uid=ref.item.uid,s=this.storyState(),level=this.team[this.active].level,fail=t=>{this.message(t);return false;};
  const quests={55000:{level:36,items:[[2146,10],[2160,50]],xp:30000},55001:{level:41,items:[[2645,30],[2160,50]],xp:40000},55003:{level:31,items:[[2160,30]],xp:20000}};
  const q=quests[uid];if(q)return this.claimTownQuest(uid,q);
  if(uid===55002){if(this.storageValue(uid)>0)return fail('Đã có trang phục trượt tuyết.');s.storage[uid]=1;this.nativeEffect(29,this.player);this.message('Đã mở trang phục trượt tuyết.');return true;}
  if(uid===50004){if(level<61)return fail('Cần cấp 61 để lấy trái tim Charizard.');if(this.storageValue(uid)>=2)return fail('Rương đã trống.');if(this.itemCount(2353)>=999999)return fail('Túi không đủ chỗ nhận trái tim Charizard. Rương vẫn chưa nhận thưởng.');s.storage[uid]=2;this.addItem(2353,1,'Nhận được');return true;}
  if(uid===50013){
   const stage=Number(this.storageValue(uid));
   if(stage>=2)return fail('Đã kiểm tra rương tàu đắm.');
   if(stage!==1)return fail('Hãy nhận nhiệm vụ tìm tàu trước.');
   s.storage[uid]=2;this.message('Đã tìm thấy dấu vết tàu mất tích. Báo lại thuyền trưởng.');return true;
  }
  if(uid===1000)return fail('Nhánh rương gốc chưa có dữ liệu phần thưởng Pokémon hoàn chỉnh.');
  return false;
 };
 W.prototype.useMapAction=async function(ref){
  if(!ref||this.travelling||this.distance(this.player,ref)>1)return false;const live=this.mapActionAt(ref.x,ref.y,ref.z);if(!live||live.token!==ref.token)return false;
  ref=live;
  const {sid,aid}=ref.item,script=ref.binding.value,s=this.storyState(),fail=t=>{this.message(t);return false;};
  if(script==='dough.lua'){
   if(ref.z!==this.player.z||this.gymBattle||this.travelState?.()||s.arena?.active)return false;
   if(!this.itemCount(2693))return fail('Cần một phần bột nhào để dùng lò.');
   if(!this.data.itemCatalog?.[2689]||!this.data.itemCatalog?.[2693])return fail('Chưa có dữ liệu vật phẩm cho lò này.');
   if(this.itemCount(2689)>=999999)return fail('Đã đầy ngăn thành phẩm.');
   if(!this.canReceiveBagStack(2689)&&this.itemCount(2693)>1)return fail(this.bagFullMessage());
   if(!this.removeItem(2693,1))return false;
   this.addItem(2689,1);
   this.nativeEffect(15,ref);
   this.message('Đã nướng xong · '+this.data.itemCatalog[2689].name);
   return true;
  }
  if(ref.item.uid&&script.startsWith('quest/'))return this.questChest(ref);
  if(script==='quest/dark abra.lua'){
   if(Number(this.storageValue(50008))!==1)return fail('Chưa nhận nhiệm vụ Dark Abra.');this.editMap(ref,0);s.trainerXp+=10000;s.storage[50009]=Math.max(0,Number(this.storageValue(50009)))+1;if(s.storage[50009]>=100)s.storage[50008]=2;this.nativeEffect(114,ref);this.message('Dark Abra '+Math.min(100,s.storage[50009])+'/100');return true;
  }
  if(script==='boost machine.lua'){
   // Registered 8684-8686, but original onUse upgrades only live SID 8686.
   if(live.binding.value!==script||live.item.sid!==8686)return fail('Máy Boost chưa sẵn sàng.');
   return this.boostMember();
  }
  if(script==='ladder stair.lua'){
   if([1368,1369].includes(sid)&&aid!==100)return false;
   const up=[1386,3678,5543,8599,10035].includes(sid),z=ref.z+(up?-1:1);
   const origin={...this.player};
   for(const y of up?[ref.y+1,ref.y-1]:[ref.y]){
    if(!await this.relocate([ref.x,y,z]))continue;
    // ladder stair.lua gives horizontal displacement priority.
    if(origin.x!==ref.x||origin.y!==y){
     const dir=origin.x<ref.x?1:origin.x>ref.x?3:origin.y>y?0:2;
     this.player.dir=dir;this.player.facing8=[4,2,0,6][dir];
    }
    if(this.summoned)this.nativeEffect(177,this.player);
    return true;
   }
   return fail('Cầu thang chưa có điểm đến hợp lệ.');
  }
  if(script==='door/crystal door.lua'){
   let destination;if(sid===8213)destination=[1863,1049,7];else if(this.storageValue(50007)===1)destination=[1865,1011,8];else if(this.storageValue(50007)===3)destination=[1865,1048,8];else return fail('Hãy nhận nhiệm vụ Crystal Onix trước.');return this.relocate(destination);
  }
  if(script==='door/winter door.lua'){const dest=({'1477,1693,8':[1474,1699,7],'1474,1698,7':[1477,1694,8]})[ref.k];return dest?this.relocate(dest):false;}
  if(script==='door/dark abra door.lua'){
   if(ref.k!=='1956,1166,7')return false;const entering=this.player.y>=1167;if(entering&&this.storageValue(50008)<1)return fail('Chưa mở nhiệm vụ Dark Abra.');return this.relocate([1956,entering?1165:1167,7]);
  }
  if(script==='door/doors.lua'){
   if(!this.mapGateAllowed(ref.item))return fail('Chưa đủ điều kiện để đi qua cửa này.');
   const openSid=this.data.content.doors[sid]||sid+1,openCid=this.data.content.images[openSid]?.clientId,current=s.mapEdits?.[ref.k]?.to||(this.tileAt(ref.x,ref.y,ref.z)?.art.some(a=>Number(a.split(':')[1])===openCid)?openSid:sid),to=this.data.sourceMovements?.closingDoors[openSid]===sid?(current===openSid?sid:openSid):this.data.content.doors[current]||current-1;if(!this.data.content.images[to])return false;if(to<current&&(this.distance(this.player,ref)===0||this.summoned&&this.distance(this.pet,ref)===0))return fail('Hãy bước ra khỏi cửa trước khi đóng.');this.editMap(ref,to);return true;
  }
  if(script==='computer.lua'){this.message('Máy tính PC Pokémon · chạm nút PC để mở kho.');return true;}
  if(script==='video game.lua')return this.enterColiseum?.()||false;

  return fail('Đồ vật này không có hành động dùng trực tiếp.');
 };
 W.prototype.fishAt=function(x,y,z=this.player.z,poolOverride=null){
  const rod=this.fishingRod,level=this.team[this.active].level,rules=this.data.sourceMovements?.fishing,list=poolOverride??rules?.pools[rod];if(!Array.isArray(list)||!list.length||list.some(key=>!this.catalog[key])||this.itemCount(rod)<1||!this.summoned||this.team[this.active].hp<=0||this.gymBattle||this.storyState().arena?.active||Number(this.storageValue(60008))>=0||this.safe(this.player)||this.terrainAt(this.player.x,this.player.y,this.player.z).includes('water')||z!==this.player.z||this.distance(this.player,{x,y,z})>5||!this.terrainAt(x,y,z).includes('fishingWater')||(this.fishAtClock||0)>this.clock)return false;
  let point=null;for(let radius=1;radius<=3&&!point;radius++)for(let dy=-radius;dy<=radius&&!point;dy++)for(let dx=-radius;dx<=radius;dx++){const p={x:this.player.x+dx,y:this.player.y+dy,z};if(this.canWalk(p.x,p.y,p.z)&&!this.occupiedNpc(p.x,p.y,p.z)&&!this.terrainAt(p.x,p.y,p.z).some(t=>['water','underwater','air'].includes(t))&&this.distance(p,this.pet)>0&&this.distance(p,this.player)>0&&!this.wild.some(w=>(w.alive||this.isCatchable(w))&&this.distance(w,p)===0)){point=p;break;}}
  if(!point)return false;const name=list[Math.floor(this.random()*list.length)],[lo,hi]=rules.levelOffset,fishLevel=Math.max(1,Math.abs(level+lo+Math.floor(this.random()*(hi-lo+1)))),fish=this.spawnLocal(name,fishLevel,point);if(!fish)return false;this.fishAtClock=this.clock+5000;this.nativeEffect(rules.effect,{x,y,z});this.nativeEffect(rules.effect,fish);this.message('Đã câu được '+this.catalog[name].name+'!');this.fishingRod=null;return true;
 };

 const move=W.prototype.move;W.prototype.move=function(dx,dy){
  const digKey=K(this.player.x+dx,this.player.y+dy,this.player.z),field=this.data.fieldActions?.targets[digKey];if(this.story?.fieldChanges?.[digKey]&&this.data.fieldActions.actions[field?.clientId]?.ability==='Dig'){const [x,y,z]=digKey.split(',').map(Number);this.relocate([x,y,z+1]);return false;}
  const ref=this.mapActionAt(this.player.x+dx,this.player.y+dy,this.player.z);
  if(ref?.binding.value?.startsWith('door/')&&!this.canWalk(ref.x,ref.y,ref.z)){this.useMapAction(ref);return false;}
  const ok=move.call(this,dx,dy);if(ok&&this.data.content){const snow=this.terrainAt(this.player.x,this.player.y,this.player.z).includes('snow');this.storyState().skiing=snow&&this.storageValue(55002)>0&&!this.travelState();}
  return ok;
 };
})(typeof globalThis!=='undefined'?globalThis:this);
