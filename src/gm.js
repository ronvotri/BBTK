/* Explicit offline test capability, provisioned only in the owner's private save. */
(function(root){
 const W=root.BBTKCore.World;
 W.prototype.canUseGM=function(){const t=this.story?.testTools;return t?.version===1&&t.gm===true;};
 W.prototype.gmEquipUltraBag=function(){
  if(!this.canUseGM())return{ok:false,text:'Nhân vật này không có quyền thử nghiệm GM.'};
  if(this.gymBattle||this.travelState?.()||this.travelling)return{ok:false,text:'Kết thúc trận đấu hoặc di chuyển đặc biệt trước khi thay túi.'};
  const s=this.storyState(),current=this.bagEquipment(),item=this.data.itemCatalog?.[2003];
  if(s.testTools.ultraBagGranted||current?.capacity>=40)return{ok:false,text:'Đã nhận túi thử nghiệm hoặc đang dùng túi từ 40 ô trở lên.'};
  if(item?.kind!=='bag'||item.capacity!==40)return{ok:false,text:'Chưa có dữ liệu Ultra Bag 40 ô.'};
  s.equippedBag=2003;s.bagCapacity=40;s.bagEquipmentVersion=1;s.testTools.ultraBagGranted=true;
  return{ok:true,text:'Đã gắn Ultra Bag 40 ô. Giữ nguyên Pokémon, đồ trong túi và kho.'};
 };
 W.prototype.gmSpecies=function(raw){
  const value=String(raw??'').trim(),id=/^#?\d+$/.test(value)?Number(value.replace('#','')):null;
  if(id!==null){const base=this.data.species.find(s=>s.id===id);return(base&&this.catalog[base.key])||Object.values(this.catalog).find(s=>s.id===id&&(!s.dexBase||s.dexBase===s.key))||null;}
  const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  return Object.values(this.catalog).find(s=>norm(s.key)===norm(value)||norm(s.name)===norm(value))||null;
 };
 W.prototype.gmPokemon=function(raw,level,mode){
  if(!this.canUseGM())return{ok:false,text:'Nhân vật này không có quyền thử nghiệm GM.'};
  const species=this.gmSpecies(raw);if(!species)return{ok:false,text:'Không tìm thấy Pokémon trong dữ liệu đang hỗ trợ.'};
  if(!Number.isInteger(level)||level<1||level>100||!['give','spawn'].includes(mode))return{ok:false,text:'Chọn cấp từ 1 đến 100 và thao tác hợp lệ.'};
  if(this.gymBattle||this.travelling)return{ok:false,text:'Kết thúc trận đấu hoặc chuyển tầng trước.'};
  if(mode==='give'){
   const full=this.team.length>=6;if(!this.givePokemon(species.key,level))return{ok:false,text:'Chưa nhận được Pokémon.'};
   const member=full?this.storyState().box.at(-1):this.team.at(-1);member.sizeScale=this.rollPokemonSize();member.gender=root.BBTKOriginalAPI.sourceGiftGender(this.data.content,species.key,'make',()=>this.random());
   return{ok:true,text:'Đã nhận '+species.name+' · Cấp '+level+' · '+(full?'Trong PC':'Trong đội')+'.'};
  }
  if(this.travelState()||!this._landTile(this.player.x,this.player.y,this.player.z)?.walk)return{ok:false,text:'Xuống Pokémon và đứng trên đất để gọi Pokémon hoang dã.'};
  if(this.wild.filter(w=>w.gmSpawn&&(w.alive||this.isCatchable(w))).length>=20)return{ok:false,text:'Đã có 20 Pokémon GM. Xử lý các Pokémon đang có trước.'};
  for(let r=1;r<=5;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
   if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const p={x:this.player.x+dx,y:this.player.y+dy,z:this.player.z};
   if(this.safe(p)||!this.canWalk(p.x,p.y,p.z)||this.occupiedNpc(p.x,p.y,p.z)||this.distance(this.pet,p)===0&&this.summoned||this.wild.some(w=>w.alive&&this.distance(w,p)===0)||!this.lineOfSight(this.player,p))continue;
   const path=this.findPathFrom(this.player,p.x,p.y,p.z,1000);if(!path.length)continue;
   const creature=this.spawnLocal(species.key,level,p,{gmSpawn:true});if(creature){creature.gender=root.BBTKOriginalAPI.sourceGiftGender(this.data.content,species.key,'rate',()=>this.random());return{ok:true,text:'Đã gọi '+species.name+' · Cấp '+level+' · '+p.x+', '+p.y+'.'};}
  }
  return{ok:false,text:'Không có ô đất trống có thể tiếp cận trong vùng gần đây.'};
 };
})(typeof globalThis!=='undefined'?globalThis:this);
