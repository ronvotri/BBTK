/* Exact source Pro Box pool order; existing gift helpers own gender and personal rolls. */
(function(root){
 'use strict';
 function pick(rules,type,random){
  if(rules?.schema!==1||rules.itemId!==2331||rules.level!==30||rules.effect!==27||rules.order?.length!==15||new Set(rules.order.map(r=>r.type)).size!==15||!rules.order.some(r=>r.type===type))throw Error('Hộp Pokémon chưa có quy tắc gốc hợp lệ.');
  let selected;for(const row of rules.order){if(!Array.isArray(row.pool)||!row.pool.length||row.pool.some(n=>typeof n!=='string'||!n))throw Error('Danh sách Pokémon gốc bị thiếu.');const n=Math.min(row.pool.length-1,Math.max(0,Math.floor((Number(random())||0)*row.pool.length)));if(row.type===type)selected=row.pool[n].toLowerCase();}return selected;
 }
 const W=root.BBTKCore?.World;if(W){
  W.prototype.openSourceProBox=function(index=this.active){
   const fail=text=>{this.message(text);return false;},stock=this.itemCount(2331),s=this.storyState(),r=this.data.sourceProBox;
   if(this._openingProBox||this.gymBattle||!this.team[index]||!Number.isInteger(stock)||stock<1||!Array.isArray(s.box))return false;
   if(s.proBoxes!==undefined&&!Array.isArray(s.proBoxes))return fail('Thông tin loại hộp Pokémon không hợp lệ.');
   const boxes=s.proBoxes||[],type=boxes.length?(boxes[0]==='leaf'?'grass':boxes[0]):'normal',pool=r?.order?.find(row=>row.type===type)?.pool;
   if(boxes.length>stock||!pool?.length||pool.some(name=>!this.catalog[name.toLowerCase()]))return fail('Loại hộp hoặc Pokémon gốc chưa có đủ dữ liệu. Hộp vẫn được giữ lại.');
   this._openingProBox=true;let snapshot;
   try{
    const key=pick(r,type,()=>this.random()),gender=root.BBTKOriginalAPI.sourceGiftGender(this.data.content,key,'make',()=>this.random()),traits=root.BBTKSourceTraits.roll(this.data.content,key,()=>this.random());
    snapshot={team:[...this.team],box:[...s.box],seen:new Set(this.seen),events:this.events.length,dexCaptured:s.dexCaptured,types:[...boxes],typed:s.proBoxes!==undefined};
    const full=this.team.length>=6,ok=this.givePokemon(key,r.level,traits),gift=full?s.box.at(-1):this.team.at(-1);
    if(!ok||!gift||gift.key!==key||gift.level!==r.level||(full?s.box.length!==snapshot.box.length+1:this.team.length!==snapshot.team.length+1))throw Error('Không thể nhận Pokémon từ hộp.');
    gift.gender=gender;gift.genderAssigned=true;
    if(!this.removeItem(2331,1))throw Error('Hộp Pokémon không còn trong túi.');
    if(boxes.length)boxes.shift();this.nativeEffect(r.effect,this.player);return true;
   }catch(error){
    if(snapshot){this.team=snapshot.team;s.box=snapshot.box;this.seen=snapshot.seen;s.inventory[2331]=stock;if(snapshot.dexCaptured===undefined)delete s.dexCaptured;else s.dexCaptured=snapshot.dexCaptured;if(snapshot.typed)s.proBoxes=snapshot.types;else delete s.proBoxes;this.events.splice(snapshot.events);}
    return fail('Chưa mở được hộp Pokémon: '+error.message);
   }finally{this._openingProBox=false;}
  };
  const use=W.prototype.useBagItem;W.prototype.useBagItem=function(id,index=this.active){return this.data.content&&Number(id)===2331?this.openSourceProBox(index):use.call(this,id,index);};
 }
 root.BBTKProBox={pick};if(typeof module!=='undefined')module.exports=root.BBTKProBox;
})(typeof globalThis!=='undefined'?globalThis:this);
