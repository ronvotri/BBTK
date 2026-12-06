/* New Kanto offline clan quests, inspired by PXG. Not missing BBTK-native Lua. */
(function(root){
 'use strict';const W=root.BBTKCore.World,phases=['collect','capture','hunt','trial','claim'],copy=v=>JSON.parse(JSON.stringify(v));
 const number=v=>Number.isSafeInteger(v)&&v>=0?v:0;
 W.prototype.clanCatalog=function(){return this.data.clanQuests?.schema===1?this.data.clanQuests.clans:[];};
 W.prototype.clanState=function(){const s=this.storyState().clan;return s?.schema===1&&this.clanCatalog().some(c=>c.id===s.id)&&Number.isInteger(s.rank)&&s.rank>=1&&s.rank<=5?s:null;};
 W.prototype.clanInfo=function(){
  const state=this.clanState(),clan=this.clanCatalog().find(c=>c.id===state?.id),task=clan?.tasks[state.rank-1],q=state?.quest;
  let valid=!q||!!task&&q.rank===state.rank&&phases.includes(q.phase)&&q.counts&&typeof q.counts==='object'&&!Array.isArray(q.counts)&&Array.isArray(q.trials);
  if(q&&valid){valid=typeof q.feesPaid==='boolean'&&typeof q.captured==='boolean';if(q.phase!=='collect')valid=valid&&q.feesPaid;if(['hunt','trial','claim'].includes(q.phase))valid=valid&&q.captured;if(['trial','claim'].includes(q.phase))valid=valid&&task.hunts.every(h=>number(q.counts[h.type])>=h.count);}
  return{state,clan,task,quest:q,valid,level:this.team[this.active]?.level||0,complete:state?.rank===5};
 };
 W.prototype.clanActionAllowed=function(){return !this._practice&&!this.gymBattle&&!this.storyState().arena?.active&&!this.storyState().arena?.pendingReturn&&!this.travelState()&&!this.travelling;};
 W.prototype.clanTaskAvailability=function(clan,task){
  const problems=[],pack=this.data.world?.pack,spawns=pack?.spawns||this.data.spawns||[],loot=pack?.loot||{};
  if(!this.catalog[task.capture]||!spawns.some(s=>s.name===task.capture))problems.push('Chưa xác minh nơi bắt '+task.capture+'.');
  for(const fee of task.fees){if(!this.data.itemCatalog?.[fee.id]?.src||!Object.entries(loot).some(([name,drops])=>this.catalog[name]?.id<=151&&spawns.some(s=>s.name===name)&&drops.some(d=>Number(d.id)===fee.id&&Number(d.chance)>0)))problems.push('Chưa xác minh nguồn vật phẩm '+fee.id+'.');}
  for(const hunt of task.hunts)if(!spawns.some(s=>{const sp=this.catalog[s.name],def=this.sourceDefinition(s);return sp?.id<=151&&[sp.type1,sp.type2].includes(hunt.type)&&Number(def?.look?.feet)>=task.minimumWildLevel;}))problems.push('Chưa xác minh quái hệ '+hunt.type+' ở cấp yêu cầu.');
  if(!this.wardrobeEntries().some(e=>e.id===clan.outfits.rank1)||!this.wardrobeEntries().some(e=>e.id===clan.outfits.rank5))problems.push('Thiếu trang phục gốc.');
  return problems;
 };
 W.prototype.joinClan=function(id,confirmed=false){
  const c=this.clanCatalog().find(c=>c.id===id);if(!c||!confirmed||this.storyState().clan!=null||!this.clanActionAllowed()||(this.team[this.active]?.level||0)<this.data.clanQuests.joinMinimumLevel)return false;
  if(c.tasks.some(t=>this.clanTaskAvailability(c,t).length)){this.message('Chưa đủ dữ liệu để mở toàn bộ lộ trình clan này.');return false;}
  const s=this.storyState();s.clan={schema:1,id:c.id,rank:1,quest:null};s.storage[c.outfits.rank1]=1;this.message('Đã gia nhập '+c.name+' · mở trang phục rank1.');return true;
 };
 W.prototype.beginClanTask=function(){const i=this.clanInfo();if(!this.clanActionAllowed()||!i.valid||!i.task||i.quest||i.level<i.task.minimumLevel||this.clanTaskAvailability(i.clan,i.task).length)return false;i.state.quest={rank:i.state.rank,phase:'collect',feesPaid:false,captured:false,counts:{},trials:[]};return true;};
 W.prototype.advanceClanTask=function(){
  const i=this.clanInfo(),q=i.quest,t=i.task;if(!this.clanActionAllowed()||!i.valid||!q||!t)return false;
  if(q.phase==='collect'){
   if(!t.fees.every(f=>this.itemCount(f.id)>=f.count))return false;
   const inventory=copy(this.storyState().inventory),balls=this.balls,bound=this.storyState().boundBalls===undefined?undefined:copy(this.storyState().boundBalls);
   try{for(const f of t.fees)if(!this.removeItem(f.id,f.count))throw Error('stale fee');q.feesPaid=true;q.phase='capture';return true;}catch{this.storyState().inventory=inventory;if(bound===undefined)delete this.storyState().boundBalls;else this.storyState().boundBalls=bound;this.balls=balls;return false;}
  }
  if(q.phase==='hunt'&&t.hunts.every(h=>number(q.counts[h.type])>=h.count)){q.phase='trial';return true;}
  if(q.phase==='claim'&&new Set(q.trials.filter(n=>this.practiceOpponents().some(p=>p.name===n))).size>=t.trials){i.state.rank++;i.state.quest=null;if(i.state.rank===5)this.storyState().storage[i.clan.outfits.rank5]=1;this.message(i.clan.name+' · đã đạt rank'+i.state.rank+(i.state.rank===5?' và mở trang phục bậc thầy.':'.'));return true;}
  return false;
 };
 const caught=W.prototype.catchTarget;W.prototype.catchTarget=function(...args){
  const i=this.clanInfo(),before=this.captures,boxed=this.team.length>=6,result=caught.apply(this,args);
  if(!this._practice&&i.valid&&i.quest?.phase==='capture'&&this.captures===before+1){const m=boxed?this.storyState().box.at(-1):this.team.at(-1);if((this.catalog[m?.key]?.dexBase||m?.key)===i.task.capture){i.quest.captured=true;i.quest.phase='hunt';this.message('Clan · đã bắt '+this.catalog[m.key].name+'. Dùng loài này để hoàn thành cuộc săn.');}}
  return result;
 };
 const damage=W.prototype.damage;W.prototype.damage=function(target,...args){
  const i=this.clanInfo(),alive=!!target?.alive,member=this.team[this.active],key=this.species()?.dexBase||this.species()?.key,credit=!this._practice&&!this.controlledWild&&!this._healthCostActor&&!target?.gym&&!target?.arena&&!target?.campaign&&this.wild.includes(target);
  const result=damage.call(this,target,...args);if(!credit||!alive||target.alive||!i.valid||i.quest?.phase!=='hunt'||member!==this.team[this.active]||key!==(i.task.huntWith||i.task.capture)||Number(target.level)<i.task.minimumWildLevel)return result;
  const sp=this.catalog[target.name];if(!sp||sp.id>151)return result;const h=i.task.hunts.find(h=>[sp.type1,sp.type2].includes(h.type)&&number(i.quest.counts[h.type])<h.count);if(h){i.quest.counts[h.type]=number(i.quest.counts[h.type])+1;this.message('Clan · '+h.type+': '+i.quest.counts[h.type]+'/'+h.count);}return result;
 };
 W.prototype.createClanTrial=async function(name){
  const i=this.clanInfo();if(!i.valid||i.quest?.phase!=='trial'||i.quest.trials.includes(name)||!this.clanActionAllowed())return null;
  const p=await this.createPracticeWorld(name);if(!p||this.clanInfo().quest!==i.quest)return null;
  const token={quest:i.quest,leader:name,applied:false};this._clanTrialSession=token;p._practice.clanTrial=token;p._practice.trialDuration=i.task.trialDurationMs;
  for(const e of p.gymBattle.team)e.level=Math.max(e.level,i.task.trialLevel);for(const w of p.wild)if(w.gym&&w.alive)w.level=i.task.trialLevel;
  return p;
 };
 W.prototype.applyClanTrialResult=function(p){
  const token=p?._practice?.clanTrial,i=this.clanInfo();if(!token||this._practice||p._practice.original!==this||p._practice.outcome!=='win'||token!==this._clanTrialSession||token.applied||!i.valid||token.quest!==i.quest||i.quest.phase!=='trial'||i.quest.trials.includes(token.leader))return false;
  token.applied=true;i.quest.trials.push(token.leader);if(new Set(i.quest.trials).size>=i.task.trials)i.quest.phase='claim';this.message('Clan · đã vượt '+token.leader+' ('+i.quest.trials.length+'/'+i.task.trials+').');return true;
 };
 const tick=W.prototype.tick;W.prototype.tick=function(ms){const result=tick.call(this,ms);if(this._practice?.clanTrial&&!this._practice.outcome&&this.clock>=this._practice.trialDuration){this._practice.outcome='timeout';this.setAutoAttack(false);}return result;};
 const objectives=root.BBTKCampaign.objectives;root.BBTKCampaign.objectives=function(w){const rows=objectives(w),i=w.clanInfo();if(!i.clan)return rows;const text=i.complete?'Đã đạt rank5 và mở trang phục bậc thầy.':!i.valid?'Tiến trình không hợp lệ; chưa trừ thêm vật phẩm.':!i.quest?'Nhận nhiệm vụ thăng hạng tiếp theo.':({collect:'Thu thập và nộp đủ vật phẩm.',capture:'Bắt mới '+w.catalog[i.task.capture].name+' sau khi đánh xỉu.',hunt:'Dùng '+w.catalog[i.task.huntWith||i.task.capture].name+' đi săn quái đúng hệ/cấp.',trial:'Vượt '+i.quest.trials.length+'/'+i.task.trials+' đội thử thách khác nhau.',claim:'Đã hoàn tất; nhận thăng hạng.'})[i.quest.phase];return [...rows,{key:'clan',title:'Clan '+i.clan.name,short:i.clan.name+' · Rank '+i.state.rank+'/5',status:i.complete?'done':i.quest?'active':'new',text}];};
})(typeof globalThis!=='undefined'?globalThis:this);
