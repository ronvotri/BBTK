/* Build19 candidate: original offline quality progression, not original Lua. */
(function(root){
 'use strict';
 const W=root.BBTKCore.World,ID=65000,DIAMOND=2145,MAX=30;
 const bands=Object.freeze([[10,14,100],[15,19,80],[20,24,50],[25,26,30],[27,27,20],[28,28,10],[29,29,5]].map(Object.freeze));
 const chance=power=>bands.find(([a,b])=>Number.isInteger(power)&&power>=a&&power<=b)?.[2]||0;
 function install(data,content){
  if(!data.itemCatalog?.[DIAMOND])throw Error('Missing original diamond item');
  const old=data.itemCatalog[ID];
  if((old&&!old.bbtkShinyCrystal)||content?.itemMetadata?.[ID]||content?.images?.[ID]||data.world?.pack?.itemNames?.[ID])throw Error('Shiny crystal item ID collision');
  data.itemCatalog[ID]={id:ID,name:'Tinh Thạch Shiny',kind:'material',bbtkShinyCrystal:true};
 }
 function denied(w){
  if(!w.data.itemCatalog?.[ID]?.bbtkShinyCrystal)return 'Chưa mở hệ thống phẩm chất Shiny.';
  if(w._practice||w.gymBattle||w._coliseumEntryPending||w._coliseumReturning||w.story?.arena?.active||w.story?.arena?.pendingReturn||w.travelling||w.travelState?.()||w.controlledWild||w.story?.digitalRealmOrigin||w.story?.safariOrigin||w.player.hp<=0||w.target?.alive||w.pendingCast||w._timedMoves?.some(e=>e.caster===w.pet&&w.timedMoveValid?.(e)))return 'Kết thúc chiến đấu hoặc di chuyển đặc biệt trước khi nâng phẩm chất.';
  return '';
 }
 W.prototype.shinyQualityOffers=function(){
  return this.team.flatMap((m,index)=>{
   const p=this.shinyPower(m),form=this.catalog[m.key];
   return p&&form?.shiny===true?[{index,member:m,name:m.nickname||form.name,power:p,chance:chance(p)}]:[];
  });
 };
 W.prototype.shinyQualityReason=function(){return denied(this);};
 W.prototype.exchangeShinyCrystal=function(){
  const fail=msg=>{this.message(msg);return false;},reason=denied(this);if(reason)return fail(reason);
  const diamonds=this.itemCount(DIAMOND),crystals=this.itemCount(ID);
  if(!Number.isSafeInteger(diamonds)||diamonds<1)return fail('Cần 1 kim cương.');
  if(!Number.isSafeInteger(crystals)||crystals<0||crystals>=999999)return fail('Tinh Thạch Shiny đã đạt giới hạn.');
  // An exchange may replace the last diamond stack with the crystal in a full bag.
  const inventory=this.storyState().inventory,oldD=inventory[DIAMOND],oldC=inventory[ID];
  try{
   if(!this.removeItem(DIAMOND,1)||this.itemCount(DIAMOND)!==diamonds-1)throw Error('Diamond debit failed');
   if(this.canReceiveBagStack?.(ID)===false)throw Error(this.bagFullMessage());
   this.addItem(ID,1);if(this.itemCount(ID)!==crystals+1)throw Error('Crystal credit failed');
  }catch(error){
   if(oldD===undefined)delete inventory[DIAMOND];else inventory[DIAMOND]=oldD;
   if(oldC===undefined)delete inventory[ID];else inventory[ID]=oldC;
   return fail(error.message==='Diamond debit failed'||error.message==='Crystal credit failed'?'Chưa thể đổi. Kim cương được giữ nguyên.':error.message);
  }
  this.message('Đã đổi 1 kim cương lấy 1 Tinh Thạch Shiny.');return true;
 };
 W.prototype.upgradeShinyQuality=function(member,expectedPower){
  const reject=msg=>{this.message(msg);return {accepted:false,success:false,message:msg};};
  const reason=denied(this);if(reason)return reject(reason);
  if(!this.team.includes(member)||this.catalog[member?.key]?.shiny!==true)return reject('Chọn Pokémon Shiny đang trong đội.');
  const p=this.shinyPower(member),rate=chance(p);
  if(!rate||p>=MAX)return reject('Phẩm chất đã đạt MAX 30%.');
  if(p!==expectedPower)return reject('Phẩm chất đã thay đổi. Kiểm tra lại trước khi nâng.');
  const stock=this.itemCount(ID);if(!Number.isSafeInteger(stock)||stock<1)return reject('Cần 1 Tinh Thạch Shiny.');
  const inventory=this.storyState().inventory,old=inventory[ID],oldPower=member.shinyPower;
  let success;
  try{
   if(!this.removeItem(ID,1)||this.itemCount(ID)!==stock-1)throw Error('Debit failed');
   const roll=this.shinyRandomValue();
   if(!Number.isFinite(roll)||roll<0||roll>=1)throw Error('Invalid roll');
   success=roll<rate/100;
   if(success)member.shinyPower=p+1;
  }catch{
   if(old===undefined)delete inventory[ID];else inventory[ID]=old;
   if(oldPower===undefined)delete member.shinyPower;else member.shinyPower=oldPower;
   return reject('Chưa thể nâng. Tinh thạch được giữ nguyên.');
  }
  const message=success?'Thành công! Phẩm chất Shiny '+p+'% → '+(p+1)+'%.':'Chưa thành công. Phẩm chất vẫn '+p+'%.';
  this.message(message);return {accepted:true,success,power:success?p+1:p,chance:rate,message};
 };
 root.BBTKShinyUpgrade={ID,DIAMOND,MAX,bands,chance,install};
 if(typeof module!=='undefined')module.exports=root.BBTKShinyUpgrade;
})(typeof globalThis!=='undefined'?globalThis:this);
