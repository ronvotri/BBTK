/* Offline practice adapter. Original Gym lineups, isolated World and save1. */
(function(root){
 'use strict';
 const W=root.BBTKCore.World,copy=v=>JSON.parse(JSON.stringify(v));
 const leaders=Object.freeze(['Brock','Koga','Lt. Surge','Erika']);
 W.prototype.practiceOpponents=function(){return leaders.filter(n=>this.data.world?.pack.gymTeams?.[n]?.length).map(name=>({name,team:copy(this.data.world.pack.gymTeams[name])}));};
 W.prototype.createPracticeWorld=async function(name,arenaKey=null){
  if(this._practice||this._practiceEntryPending||this.gymBattle||this.storyState().arena?.active||this.storyState().arena?.pendingReturn||this.travelState()||this.travelling||this.controlledWild||!this.summoned||!this.team.some(m=>m.hp>0)||!this.practiceOpponents().some(n=>n.name===name))return null;
  const member=this.team[this.active],origin={...this.player};this._practiceEntryPending=true;
  try{
   let room=null,entry=[1168,292,13];
   if(arenaKey!==null){
    if(this.target?.alive||this.pendingCast||this.storyState().underwater)return null;
    room=await root.BBTKArenaZones?.preparePracticeRoom(this,arenaKey);
    if(!room){this.message('Khu Arena chưa được xác minh hoặc không có lối vào/sân đấu hợp lệ.');return null;}
    entry=room.entry;
   }else await this.data.world.around(...entry);
   if(member!==this.team[this.active]||this.gymBattle||this.storyState().arena?.active||this.storyState().arena?.pendingReturn||this.travelState()||this.travelling||this.controlledWild||!this.summoned||this.player.x!==origin.x||this.player.y!==origin.y||this.player.z!==origin.z)return null;
   if(room&&(this.target?.alive||this.pendingCast||this.storyState().underwater))return null;
   const snapshot=copy(this.save()),seed=copy(snapshot);seed.player={x:entry[0],y:entry[1],z:entry[2],hp:100,dir:2};seed.story=seed.story||{};seed.story.arena=null;seed.story.travel=null;seed.story.underwater=false;seed.story.storage={...(seed.story.storage||{}),60002:-1,60003:-1,60008:-1,60009:-1};
   for(const m of seed.team){m.hp=100;m.statuses={};m.recharge={};}
   const data={...this.data,spawns:[],npcs:[],...(room?{itemCatalog:copy(this.data.itemCatalog||{})}:{})},p=new W(data,seed);
   if(p.player.x!==entry[0]||p.player.y!==entry[1]||p.player.z!==entry[2])return null;
   p._practice={original:this,snapshot,opponent:name,outcome:null,...(room?{arenaKey:room.roomKey}:{})};
   if(room&&!root.BBTKArenaZones.bindPractice(this,p,room))return null;
   p._sourceMonsters=true;p.wild=[];p.path=[];p.setAutoAttack(false);p.clearMemberStatuses?.(p.team[p.active]);p.healCooldowns();p.placePet();p.events=[];
   p.startGym({id:'practice:'+name,name});
   if(room&&(!p.gymBattle||!p.wild.some(w=>w.alive&&w.gym)))return null;
   p.message('Đấu tập với '+name+' · bản sao đội đã hồi phục, không thay đổi save thật.');return p;
  }catch{this.message('Chưa tải được sân đấu tập. Tiến trình được giữ nguyên.');return null;}finally{this._practiceEntryPending=false;}
 };
 W.prototype.returnFromPractice=async function(){
  const p=this._practice;if(!p||p.returning)return null;p.returning=true;root.BBTKCustomQuestBoss?.returnStarted(this);
  try{const original=p.original;await original.data.world.around(original.player.x,original.player.y,original.player.z);root.BBTKCustomQuestBoss?.returned(this,original);return original;}
  catch{this.message('Chưa tải được nơi trở về. Bấm Kết thúc đấu tập để thử lại.');return null;}finally{p.returning=false;}
 };
 const save=W.prototype.save;W.prototype.save=function(){return this._practice?copy(this._practice.snapshot):save.call(this);};
 const next=W.prototype.nextGymOpponent;W.prototype.nextGymOpponent=function(){
  if(this._practice&&this.gymBattle?.index>=this.gymBattle?.team.length){this._practice.outcome=root.BBTKCustomQuestBoss?.observeVictory(this,this.gymBattle)===false?'cancelled':'win';this.gymBattle=null;this.cancelTarget();return;}
  return next.call(this);
 };
 const blackout=W.prototype.blackout;W.prototype.blackout=async function(){if(!this._practice)return blackout.call(this);this._practice.outcome='loss';this.gymBattle=null;this.cancelTarget();this.setAutoAttack(false);for(const w of this.wild)w.alive=false;return true;};
 const tick=W.prototype.tick;W.prototype.tick=function(ms){root.BBTKCustomQuestBoss?.expire(this);if(this._practice?.outcome)return;const result=tick.call(this,ms);root.BBTKCustomQuestBoss?.expire(this);if(this._practice&&!this.gymBattle&&!this._practice.outcome)this._practice.outcome='cancelled';return result;};
 const campaign=W.prototype.campaignEncounter;W.prototype.campaignEncounter=function(){if(!this._practice)return campaign.call(this);};
 const walk=W.prototype.canWalk;W.prototype.canWalk=function(x,y,z,...args){if(this._practice){const quest=root.BBTKCustomQuestBoss?.allowsTile(this,x,y,z),custom=quest===undefined?root.BBTKArenaZones?.allowsTile(this,x,y,z):quest;if(custom===false||(custom===undefined&&(z!==13||Math.abs(x-1168)>10||Math.abs(y-292)>10)))return false;}return walk.call(this,x,y,z,...args);};
 const field=W.prototype.fieldOrderDenied;W.prototype.fieldOrderDenied=function(){return this._practice?'Kết thúc đấu tập trước khi dùng lệnh môi trường.':field.call(this);};
 const relocate=W.prototype.relocate;W.prototype.relocate=function(...args){return this._practice?Promise.resolve(false):relocate.apply(this,args);};
 const travel=W.prototype.travelThrough;W.prototype.travelThrough=function(...args){return this._practice?false:travel.apply(this,args);};
 const arena=W.prototype.enterColiseum;W.prototype.enterColiseum=function(...args){return this._practice?Promise.resolve(false):arena.apply(this,args);};
 root.BBTKPractice={leaders};if(typeof module!=='undefined')module.exports=root.BBTKPractice;
})(typeof globalThis!=='undefined'?globalThis:this);
