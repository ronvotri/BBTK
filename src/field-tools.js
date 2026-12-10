/* Owner field-tool progression; no source map or NPC edits. */
(function(root){
 'use strict';
 const W=root.BBTKCore.World,BAIT=65001,RODS=[13088,13089,13090,13091],same=(a,b)=>a&&b&&a.x===b.x&&a.y===b.y&&a.z===b.z;
 const quests=Object.freeze([
  {key:'rope',title:'Dây thừng thám hiểm',rank:0,reward:2120,count:3,metric:'wins',goal:'Đánh bại Pokémon'},
  {key:'old-rod',title:'Người câu cá tập sự',rank:0,reward:13088,count:1,metric:'captures',goal:'Bắt Pokémon'},
  {key:'good-rod',title:'Tay câu của Thành phố 1',rank:1,reward:13089,previous:13088,count:5,metric:'fish',goal:'Câu thành công'},
  {key:'super-rod',title:'Tay câu của Thành phố 2',rank:2,reward:13090,previous:13089,count:10,metric:'fish',goal:'Câu thành công'},
  {key:'master-rod',title:'Bậc thầy câu cá',rank:5,reward:13091,previous:13090,count:15,metric:'fish',goal:'Câu thành công'}
 ].map(Object.freeze));
 const integer=n=>Number.isSafeInteger(n)&&n>=0?n:0;
 function owned(w,id){return w.itemCount(id)>0||(Number(w.story?.itemDepot?.inventory?.[id])||0)>0;}
 function hasReward(w,q){if(q.reward===2120)return owned(w,2120);return RODS.slice(RODS.indexOf(q.reward)).some(id=>owned(w,id));}
 function metric(w,q){return q.metric==='fish'?integer(w.story?.fieldFishingTotal):integer(w[q.metric]);}
 function info(w,q){
  const row=w.story?.fieldToolQuests?.[q.key],done=row?.claimed===true||hasReward(w,q),active=!done&&row?.accepted===true;
  const n=active?Math.min(q.count,Math.max(0,metric(w,q)-integer(row.baseline))):done?q.count:0;
  return {...q,status:done?'done':active?'active':'new',progress:n,ready:active&&n>=q.count,available:!q.previous||w.itemCount(q.previous)>0};
 }
 W.prototype.fieldToolQuests=function(npcId){
  const market=this.marketAt(npcId);if(!market)return [];
  return quests.filter(q=>q.rank===market.rank).map(q=>info(this,q));
 };
 W.prototype.fieldToolQuestAction=function(npcId,key){
  const q=this.fieldToolQuests(npcId).find(v=>v.key===key);if(!q||!this.canShop(npcId)||q.status==='done'||!q.available||this.travelState?.()||this._practice||this.story?.arena?.active)return false;
  if(!this.data.itemCatalog[q.reward]||q.previous&&!this.itemCount(q.previous))return false;
  const s=this.storyState();if(!s.fieldToolQuests||typeof s.fieldToolQuests!=='object'||Array.isArray(s.fieldToolQuests))s.fieldToolQuests={};
  if(q.status==='new'){s.fieldToolQuests[key]={accepted:true,baseline:metric(this,q)};this.message('Đã nhận nhiệm vụ: '+q.title);return true;}
  if(!q.ready)return false;
  const slots=this.itemsState().quickSlots,oldSlot=q.previous?slots.indexOf(q.previous):-1,oldCount=this.itemCount(q.reward);
  this.addItem(q.reward,1,'Nhiệm vụ công cụ');
  if(this.itemCount(q.reward)!==oldCount+1)return false;
  if(q.previous&&!this.removeItem(q.previous,1)){this.removeItem(q.reward,1);return false;}
  if(oldSlot>=0)this.assignQuickItem(oldSlot,q.reward);
  s.fieldToolQuests[key]={accepted:true,baseline:s.fieldToolQuests[key].baseline,claimed:true};
  this.message('Đã nhận '+this.data.itemCatalog[q.reward].name+'!');return true;
 };
 function eligible(w,rod,position){
  return RODS.includes(rod)&&w.itemCount(rod)>0&&w.data.sourceMovements?.fishing?.pools?.[rod]?.length&&!w.target?.alive&&!w.pendingCast&&w.summoned&&w.team[w.active]?.hp>0&&!w.gymBattle&&!w._practice&&!w.travelling&&!w.travelState?.()&&!w.controlledWild&&!w.story?.arena?.active&&!w.story?.safariOrigin&&!w.story?.digitalRealmOrigin&&!w.story?.underwater&&Number(w.storageValue(60008))<0&&!w.safe(position)&&!w.terrainAt(position.x,position.y,position.z).some(t=>['water','air','underwater'].includes(t));
 }
 function water(w,p,q){return q.z===p.z&&w.distance(p,q)<=5&&w.terrainAt(q.x,q.y,q.z).includes('fishingWater')&&w.lineOfSight(p,q,true);}
 W.prototype.findFishingWater=function(){
  const p=this.player,candidates=[];
  for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){if(!dx&&!dy)continue;const q={x:p.x+dx,y:p.y+dy,z:p.z};if(water(this,p,q))candidates.push(q);}
  candidates.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)||a.y-b.y||a.x-b.x);
  return candidates[0]||null;
 };
 W.prototype.cancelFishing=function(reason='Đã dừng câu.'){
  if(!this.fishingSession)return false;this.fishingSession=null;this.fishingRod=null;this.fishAtClock=Math.max(this.fishAtClock||0,this.clock+1000);this.message(reason);return true;
 };
 W.prototype.startFishing=function(id,{bait=true}={}){
  id=Number(id);if(this.fishingSession)return this.fishingSession.rod===id?this.reelFishing():false;
  if(!eligible(this,id,this.player)||(this.fishAtClock||0)>this.clock){this.message('Chưa thể câu cá: đứng trên bờ, gọi Pokémon và kết thúc chiến đấu.');return false;}
  const p={...this.player},q=this.findFishingWater();if(!q){this.message('Không có điểm nước câu được trong 5 ô. Hãy đến gần bờ.');return false;}
  const withBait=!!bait&&this.itemCount(BAIT)>0;if(withBait&&!this.removeItem(BAIT,1))return false;
  this.prepareOtherOrder?.(true);this.cancelTarget();this.path=[];this.ropeArmed=false;this.blinkArmed=false;this.fishingRod=id;
  const wait=2000+Math.floor(this.random()*3001),biteAt=this.clock+Math.max(2000,Math.min(5000,wait));
  this.fishingSession={rod:id,position:p,water:q,member:this.team[this.active],bait:withBait,biteAt,until:biteAt+1700,biteShown:false};
  this.nativeEffect(this.data.sourceMovements.fishing.effect,q);this.message(withBait?'Đã thả câu với mồi. Chờ cá cắn câu!':'Đã thả câu không mồi. Chờ Magikarp cắn câu!');return true;
 };
 W.prototype.fishingState=function(){const s=this.fishingSession;if(!s)return null;if(this.clock>=s.until)return 'missed';return this.clock>=s.biteAt?'bite':'waiting';};
 function valid(w,s){return s&&same(w.player,s.position)&&w.fishingRod===s.rod&&s.member===w.team[w.active]&&eligible(w,s.rod,w.player)&&water(w,w.player,s.water);}
 W.prototype.reelFishing=function(){
  const s=this.fishingSession;if(!valid(this,s)){this.cancelFishing('Không thể tiếp tục câu cá.');return false;}
  if(this.fishingState()!=='bite'){this.cancelFishing(this.clock<s.biteAt?'Giật cần quá sớm!':'Cá đã chạy mất!');return false;}
  this.fishingSession=null;const ok=this.fishAt(s.water.x,s.water.y,s.water.z,s.bait?null:['magikarp']);this.fishingRod=null;
  if(ok){const story=this.storyState();story.fieldFishingTotal=Math.min(999999,integer(story.fieldFishingTotal)+1);}
  else{this.fishAtClock=this.clock+1000;this.message('Cá thoát mất hoặc bờ không còn chỗ trống.');}return ok;
 };
 const tick=W.prototype.tick;W.prototype.tick=function(ms){
  const result=tick.call(this,ms),s=this.fishingSession;
  if(s){if(!valid(this,s))this.cancelFishing('Đã dừng câu do thay đổi vị trí hoặc trạng thái.');else if(this.fishingState()==='missed')this.cancelFishing('Cá đã chạy mất!');else if(this.fishingState()==='bite'&&!s.biteShown){s.biteShown=true;this.nativeEffect(this.data.sourceMovements.fishing.effect,s.water);this.message('Cá cắn câu! Giật cần ngay!');}}return result;
 };
 const campaign=root.BBTKCampaign;if(campaign){const previous=campaign.objectives;campaign.objectives=function(w){
  const rows=previous(w),givers=new Map();for(const n of w.npcs){if(n.role!=='shop'&&n.name!=='Mark')continue;const m=root.BBTKMarkets.townMarkets[[n.x,n.y,n.z].join(',')];if(m&&n.role!=='pokemonBuyer')givers.set(m.rank,n);}for(const q of quests){const giver=givers.get(q.rank),v=info(w,q);
   if(!giver||v.status==='new'&&!v.available)continue;
   rows.push({key:'field-tool-'+q.key,title:q.title,status:v.status,giver,...(v.status==='done'?{text:'Đã có công cụ.'}:{npc:giver,text:v.status==='new'?'Gặp Mark để nhận nhiệm vụ.':v.ready?'Quay lại Mark nhận '+w.data.itemCatalog[q.reward].name+'.':q.goal+' '+v.progress+'/'+q.count+' · '+w.data.itemCatalog[q.reward].name})});
  }return rows;
 };}
 root.BBTKFieldTools=Object.freeze({BAIT,RODS:Object.freeze(RODS),quests});
})(typeof globalThis!=='undefined'?globalThis:this);
