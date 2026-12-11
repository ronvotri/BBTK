/* Build 18 offline service: Eltie revives Kanto fossils without changing source Lua. */
(function(root){
 'use strict';
 const W=root.BBTKCore.World;
 const rows=Object.freeze([
  Object.freeze({id:2135,key:'omanyte',evolution:'omastar'}),
  Object.freeze({id:2140,key:'kabuto',evolution:'kabutops'}),
  Object.freeze({id:2177,key:'aerodactyl',evolution:null})
 ]);
 const chance=.05,level=5;
 const source=key=>rows.find(row=>row.key===key||row.evolution===key);
 const isEltie=npc=>npc?.script==='eltie.lua'&&npc.name==='Eltie';
 W.prototype.fossilRestoreOptions=function(npcId){
  if(!isEltie(this.npcs.find(n=>n.id===npcId)))return [];
  return rows.map(row=>{
   const variant=this.data.shinyRules?.byBase?.[row.key],shiny=!!(variant&&this.catalog[variant]?.shiny&&this.catalog[variant].dexBase===row.key);
   return {...row,stock:this.itemCount(row.id),available:!!(this.catalog[row.key]&&this.data.itemCatalog?.[row.id]),shinyChance:shiny?chance:0,variant:shiny?variant:null};
  });
 };
 W.prototype.restoreFossil=function(npcId,itemId){
  const fail=text=>{this.message(text);return false;};
  const npc=this.npcs.find(n=>n.id===npcId);
  if(!isEltie(npc)||!this.canTalk(npcId)||this.player.z!==npc.z)return fail('Hãy gặp Eltie trên lầu phòng lab Oak trong giờ làm việc.');
  if(this.gymBattle||this._practice||this.story?.arena?.active||this.story?.arena?.pendingReturn||this.travelState?.()||this.travelling||this.controlledWild)return fail('Kết thúc trận đấu hoặc di chuyển đặc biệt trước khi phục nguyên.');
  const offer=this.fossilRestoreOptions(npcId).find(row=>row.id===itemId);
  if(!offer?.available)return fail('Hóa thạch này chưa được hỗ trợ.');
  if(offer.stock<1)return fail('Bạn chưa có hóa thạch tương ứng.');
  const state=this.storyState(),boxed=this.team.length>=6,box=state.box,list=boxed?box:this.team,length=list.length,inventory=state.inventory,stock=inventory[itemId],seen=new Set(this.seen),events=this.events.slice(),oldDex=state.fossilRestored,oldCaptured=state.dexCaptured;
  try{
   const random=()=>this.shinyRandomValue?.()??Math.random();
   const shiny=offer.variant&&random()<offer.shinyChance,key=shiny?offer.variant:offer.key;
   if(!this.givePokemon(key,level)||list.length!==length+1||list.at(-1)?.key!==key)throw Error('Fossil grant failed');
   const member=list.at(-1);
   // Reuse the existing trait pipeline; supply the same power roll if the
   // minimal runtime does not install source traits.
   if(shiny&&!Number.isFinite(member.shinyPower))member.shinyPower=root.BBTKShiny.rollPower(random);
   if(!this.removeItem(itemId,1)||this.itemCount(itemId)!==offer.stock-1)throw Error('Fossil debit failed');
   state.fossilRestored={...(oldDex&&typeof oldDex==='object'&&!Array.isArray(oldDex)?oldDex:{}),[offer.key]:true};
   this.seen.add(offer.key);
   this.message('Đã phục nguyên '+this.catalog[key].name+' Lv.'+level+(boxed?' · Đã gửi vào PokéBox.':' · Đã vào đội.'));
   return true;
  }catch(error){
   list.length=length;
   if(stock===undefined)delete inventory[itemId];else inventory[itemId]=stock;
   this.seen=seen;this.events.splice(0,this.events.length,...events);
   if(oldDex===undefined)delete state.fossilRestored;else state.fossilRestored=oldDex;
   if(oldCaptured===undefined)delete state.dexCaptured;else state.dexCaptured=oldCaptured;
   return fail('Phục nguyên chưa thành công. Hóa thạch được giữ nguyên.');
  }
 };
 root.BBTKFossils={rows,chance,level,source,isEltie};
 if(typeof module!=='undefined')module.exports=root.BBTKFossils;
})(typeof globalThis!=='undefined'?globalThis:this);
