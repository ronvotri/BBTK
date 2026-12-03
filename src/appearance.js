/* Original mask channel semantics: OTClient outfit_default_fragment.frag.
 * Palette adapted from OTClient Outfit::getColor (19 columns, 7 rows).
 * Copyright (c) 2010-2020 OTClient. MIT notice: vendor/otclient/LICENSE.
 */
(function(root){
 'use strict';
 const parts=['head','body','legs','feet'];
 function color(id){
  id=Number.isInteger(id)&&id>=0&&id<133?id:0;
  const column=id%19,row=Math.floor(id/19);
  if(!column){const gray=Math.trunc((1-row/7)*255);return [gray,gray,gray];}
  const h=column/18,s=[.25,.25,.5,.667,1,1,1][row],v=[1,.75,.75,.75,1,.75,.5][row],base=v*(1-s),d=v-base;
  let r,g,b;
  if(h<1/6){r=v;b=base;g=b+d*6*h;}else if(h<2/6){g=v;b=base;r=g-d*(6*h-1);}else if(h<3/6){g=v;r=base;b=r+d*(6*h-2);}else if(h<4/6){b=v;r=base;g=b-d*(6*h-3);}else if(h<5/6){b=v;g=base;r=g+d*(6*h-4);}else{r=v;g=base;b=r-d*(6*h-5);}
  return [r,g,b].map(v=>Math.max(0,Math.min(255,Math.trunc(v*255))));
 }
 function colors(value){return parts.map(p=>Number.isInteger(value?.[p])&&value[p]>=0&&value[p]<133?value[p]:0);}
 function tint(base,mask,ids){
  const palette=ids.map(color);
  for(let i=0;i<base.length;i+=4){const r=mask[i],g=mask[i+1],b=mask[i+2],index=r>229?(g>229?0:1):g>229?2:b>229?3:-1;if(index<0)continue;for(let j=0;j<3;j++)base[i+j]=Math.round(base[i+j]*palette[index][j]/255);}
  return base;
 }
 function install(data,pack){data.appearance=pack;return pack;}
 if(root.BBTKCore){const W=root.BBTKCore.World,entries=W.prototype.wardrobeEntries,trainer=W.prototype.trainerOutfit;
  W.prototype.wardrobeEntries=function(){return this.data.appearance?.wardrobe||entries.call(this);};
  // Owner rule (2026-12-03), distinct from an unverified original quest writer.
  W.prototype.gymMasterProgress=function(){
   const badges=this.data.sourceRules?.badges,ids=Array.isArray(badges)?badges.map(b=>b.id):[];
   const valid=ids.length>0&&ids.every(id=>Number.isInteger(id)&&id>0)&&new Set(ids).size===ids.length;
   const earned=valid?ids.filter(id=>{const count=this.itemCount(id);return Number.isFinite(count)&&count>0;}).length:0;
   return {earned,total:valid?ids.length:0,complete:valid&&earned===ids.length};
  };
  W.prototype.unlockGymMasterOutfit=function(announce=false){
   if(!this.data.appearance?.wardrobe?.some(e=>e.id===132)||this.storageValue(132)>0||!this.gymMasterProgress().complete)return false;
   this.storyState().storage[132]=1;
   if(announce)this.message('Đã mở trang phục Bậc Thầy Pokémon · đủ huy hiệu GYM!');
   return true;
  };
  const addItem=W.prototype.addItem,save=W.prototype.save;
  W.prototype.addItem=function(id,...args){const result=addItem.call(this,id,...args);if(this.data.sourceRules?.badges?.some(b=>b.id===Number(id)))this.unlockGymMasterOutfit(true);return result;};
  W.prototype.save=function(){this.unlockGymMasterOutfit();return save.call(this);};
  W.prototype.ownsOutfit=function(entry){return !!entry&&(!!entry.free||entry.id===0||this.storageValue(entry.id)>0||entry.id===132&&this.gymMasterProgress().complete);};
  W.prototype.wearOutfit=function(id,sex=this.storyState().sex){const entry=this.wardrobeEntries().find(v=>v.id===Number(id));if(!this.ownsOutfit(entry)||this.travelState()||this.gymBattle||![0,1].includes(Number(sex)))return false;if(entry.id===132)this.unlockGymMasterOutfit();this.storyState().sex=Number(sex);this.storyState().outfit=Number(sex)===1?entry.male:entry.female;this.previewOutfit=null;return true;};
  const buy=W.prototype.buyOutfit;W.prototype.buyOutfit=function(id){const entry=this.wardrobeEntries().find(v=>v.id===Number(id));if(this.data.appearance&&(!entry?.vendor||!Number.isFinite(entry.cost)))return false;return buy.call(this,id);};
  W.prototype.outfitColors=function(){return colors(this.storyState().appearance);};
  W.prototype.setOutfitColor=function(part,id){if(!parts.includes(part)||!Number.isInteger(id)||id<0||id>=133||this.travelState()||this.gymBattle)return false;const s=this.storyState();s.appearance=Object.fromEntries(parts.map((p,i)=>[p,this.outfitColors()[i]]));s.appearance[part]=id;return true;};
  W.prototype.trainerOutfit=function(){return trainer.call(this)||159;};
 }
 root.BBTKAppearance={color,colors,tint,install,parts};if(typeof module!=='undefined')module.exports=root.BBTKAppearance;
})(typeof globalThis!=='undefined'?globalThis:this);
