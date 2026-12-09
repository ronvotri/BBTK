/* Four verified native Gym completion tables. No additional teams/placements.
 * Currency uses the existing native-money /100 adapter, never a new price. */
(function(root){
 'use strict';
 const W=root.BBTKCore.World,copy=v=>JSON.parse(JSON.stringify(v));
 const rules=Object.freeze(Object.fromEntries([
  ['Brock',13504,13508,200],['Koga',13505,13509,500],
  ['Lt. Surge',13506,13510,700],['Erika',13507,13511,1000]
 ].map(([name,badge,blank,amount])=>[name,Object.freeze({name,badge,blank,fee:amount,coins:amount,xp:amount})])));
 const ruleFor=name=>Object.hasOwn(rules,name)?rules[name]:null;
 const story=W.prototype.storyState;
 W.prototype.storyState=function(){
  const s=story.call(this);
  // Native login.lua clears this runtime battle storage. A saved positive
  // value cannot resume a lost Lua session or lock all future Gym dialogue.
  if(!this._gymLoginChecked){this._gymLoginChecked=true;if(this.data.content&&!this.gymBattle&&Number(s.storage[40006])>=0)s.storage[40006]=-1;}
  return s;
 };
 W.prototype.gymRewardState=function(name){const value=this.storyState().gymRewards?.[name];return ruleFor(name)&&value&&['pending','claimed'].includes(value.state)?value.state:null;};
 W.prototype.nativeGymInfo=function(name){
  const rule=ruleFor(name);if(!rule)return null;
  const state=this.gymRewardState(name),npc=this.npcs.find(n=>n.name===name&&n.script==='gym.lua');
  return {...rule,npc,state,pending:state==='pending',done:state==='claimed'||this.itemCount(rule.badge)>0,team:this.data.world?.pack.gymTeams[name]||[]};
 };
 function receipt(w,name,state){const s=w.storyState();if(!s.gymRewards||typeof s.gymRewards!=='object'||Array.isArray(s.gymRewards))s.gymRewards={};s.gymRewards[name]={state};}
 W.prototype.grantPendingGymReward=function(name){
  const rule=ruleFor(name);if(this._practice||!rule||this.gymRewardState(name)!=='pending')return false;
  const s=this.storyState(),xp=Number(s.trainerXp)||0;
  if(!Number.isFinite(this.coins)||this.coins<0||this.coins+rule.coins>999999||!Number.isFinite(xp)||xp<0||xp+rule.xp>Number.MAX_SAFE_INTEGER){this.message('Phần thưởng '+name+' được giữ lại. Hãy tiêu bớt xu rồi quay lại nhận.');return false;}
  const saved=copy(s),coins=this.coins,toasts=this.lootToasts?.slice(),eventCount=this.events.length;
  try{
   if(this.itemCount(rule.badge)<1){
    // Native transforms the blank badge when present. Existing Web characters
    // were never issued blanks, so retain their established direct badge grant.
    if(this.itemCount(rule.blank)>0&&!this.removeItem(rule.blank,1))throw Error('Badge transform failed');
    this.addItem(rule.badge,1,'Thưởng Hội quán');if(this.itemCount(rule.badge)<1)throw Error('Badge grant failed');
   }
   this.coins+=rule.coins;s.trainerXp=xp+rule.xp;receipt(this,name,'claimed');
   this.message('Chiến thắng '+name+'! Huy hiệu · +'+rule.coins+' xu · +'+rule.xp+' EXP huấn luyện viên.');return true;
  }catch{
   this.story=saved;this.coins=coins;this.lootToasts=toasts;this.events.length=eventCount;
   this.message('Chưa nhận được thưởng '+name+'. Phần thưởng được giữ lại để thử lại.');return false;
  }
 };
 W.prototype.claimGymReward=function(id){
  const npc=this.npcs.find(n=>n.id===id);if(!npc||npc.script!=='gym.lua'||!ruleFor(npc.name)||this._practice||this.gymBattle||this.travelState?.()||!this.canTalk(id))return false;
  return this.grantPendingGymReward(npc.name);
 };
 const start=W.prototype.startGym;
 W.prototype.startGym=function(npc,...args){
  if(!this._practice&&ruleFor(npc?.name)){
   const info=this.nativeGymInfo(npc.name);if(info.pending)throw Error('Nhận phần thưởng đã thắng trước khi thách đấu lại.');
   if(info.done)throw Error('Đã nhận huy hiệu Hội quán này.');
   if(args[0]!==undefined&&(!Number.isInteger(args[0])||args[0]<info.team.length))throw Error('Trận Hội quán phải dùng đầy đủ đội hình.');
  }
  return start.call(this,npc,...args);
 };
 const next=W.prototype.nextGymOpponent;
 W.prototype.nextGymOpponent=function(){
  const b=this.gymBattle,rule=ruleFor(b?.name);if(!b||this._practice||!rule)return next.call(this);
  if(b.index<b.team.length){const result=next.call(this);if(this.gymBattle===b)this.storyState().storage[40006]=b.team.length-b.index-1;return result;}
  if(this.gymRewardState(b.name)!=='claimed')receipt(this,b.name,'pending');
  this.storyState().storage[40006]=-1;this.storyState().storage[60001]=Math.max(2,Number(this.storageValue(60001)));
  this.gymBattle=null;this._nextGym=false;this.cancelTarget();this.cancelLuaEvents?.(e=>e.battle===b);
  this.grantPendingGymReward(b.name);
 };
 const objectives=root.BBTKCampaign.objectives;
 root.BBTKCampaign.objectives=function(w){
  const rows=objectives(w);if(!w.data.content||w._practice)return rows;
  const all=Object.keys(rules).map(n=>w.nativeGymInfo(n));if(!all.some(i=>i.npc))return rows;
  const count=all.filter(i=>i.done).length,active=w.gymBattle&&ruleFor(w.gymBattle.name),pending=all.find(i=>i.pending),target=pending||all.find(i=>!i.done&&i.npc);
  const row={key:'gym',title:'Thử thách Hội quán',short:'Gym · '+count+'/'+all.length+' huy hiệu',status:count===all.length&&!pending?'done':active||pending||count?'active':'new',givers:all.filter(i=>i.npc&&!i.done&&!i.pending&&i.name!==active?.name).map(i=>i.npc)};
  if(active)row.text='Đang đấu '+active.name+' · đã vượt '+w.gymBattle.index+'/'+w.gymBattle.team.length+' Pokémon.';
  else if(pending){row.npc=pending.npc;row.text='Đã thắng '+pending.name+'. Trở lại nhận huy hiệu, '+pending.coins+' xu và '+pending.xp+' EXP huấn luyện viên.';}
  else if(target){row.npc=target.npc;row.text='Thách đấu '+target.name+' · phí '+target.fee+' xu. Đội hình: '+target.team.map(p=>(w.catalog[p.name]?.name||p.name)+' Lv.'+p.level).join(', ')+'.';}
  else row.text='Đã nhận đủ huy hiệu của các Hội quán đang mở.';
  return [...rows,row];
 };
 root.BBTKGym={rules};if(typeof module!=='undefined')module.exports=root.BBTKGym;
})(typeof globalThis!=='undefined'?globalThis:this);
