// Installed only after the local Dewral playtest script, never in production.
;const StudioServices=(()=>{
 const proto=BBTKCore.World.prototype;
 const actor=(w,id)=>w.npcs.find(n=>n.id===id)?.studio;
 function day(){
  const d=new Date(Date.now());
  return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
 }
 function record(w,r){
  const q=w.storyState().studioTasks?.[r.id];
  return r.services?.daily&&q?.day!==day()?undefined:q;
 }
 function cleared(w,id){
  const s=w.story;
  return !!(s?.studioCleared?.[id]||s?.studioTasks?.[id]?.done);
 }
 function waiting(w,r){
  const prev=r.services.after&&actor(w,r.services.after);
  if(!prev)return null;
  return (r.services.daily&&prev.services.daily?record(w,prev)?.done:cleared(w,prev.id))?null:prev;
 }
 function nextSteps(w,r){
  return w.npcs.filter(n=>n.studio?.services?.after===r.id&&!record(w,n.studio)?.done);
 }
 const gates=D.npcs.filter(n=>n.studio?.services?.area).map(n=>({id:n.id,...n.studio.services.area}));
 const walk=proto.canWalk;
 proto.canWalk=function(x,y,z,who){
  if((!who||who===this.player)&&!this._practice){
   for(const a of gates)if(a.z===z&&x>=a.x1&&x<=a.x2&&y>=a.y1&&y<=a.y2&&!cleared(this,a.id))return false;
  }
  return walk.apply(this,arguments);
 };
 const owns=proto.ownsOutfit;
 proto.ownsOutfit=function(entry){
  return !!(entry&&this.story?.studioClothes?.[entry.id])||owns.call(this,entry);
 };
 const eligible=(w,r)=>actor(w,r.id)===r&&w.canTalk(r.id)&&!w.gymBattle&&!w._practice&&!w.travelState();
 const objective=c=>JSON.stringify([c.kind,c.count,c.item,c.species,c.kind==='battle'?c.team:null,...(c.after?[c.after]:[])]);
 function progress(w,r){
  const c=r.services,q=record(w,r);
  const name=w.catalog[c.species].name;
  switch(c.kind){
   case 'give':return ['Giao '+w.data.itemCatalog[c.item].name,w.itemCount(c.item),c.count];
   case 'defeat':return ['Hạ '+name,Math.max(0,(w.storyState().counts[c.species]||0)-(q?.base||0)),c.count];
   case 'catch':return ['Bắt '+name,q?.caught||0,c.count];
   case 'dex':return ['Loài đã bắt',w.data.species.filter(s=>w.dexHasCaptured(s.key)).length,c.count];
   case 'battle':return ['Thắng '+r.name,q?.won?1:0,1];
  }
 }
 function status(w,r){
  const [label,n,total]=progress(w,r);
  return label+' · '+Math.min(n,total)+'/'+total;
 }
 function exchange(w,r){
  if(!r?.quest||!r.services||!eligible(w,r))return 'Hãy đến gần NPC khi đang rảnh.';
  const s=w.storyState(),c=r.services,q=record(w,r);
  if(q?.done)return 'Đã nhận thưởng.';
  const prev=waiting(w,r);
  if(prev)return 'Trả nhiệm vụ trước tại '+prev.name+'.';
  if(c.daily&&s.studioTasks?.[r.id]?.day>day())return 'Kiểm tra ngày trên máy.';
  if(!q){
   (s.studioTasks??={})[r.id]={day:day(),base:s.counts[c.species]||0,goal:objective(c),caught:0,won:false,done:false};
   return 'Đã nhận nhiệm vụ.';
  }
  if(q.goal!==objective(c))return 'Mục tiêu đã đổi. Hãy thử với nhân vật thử nghiệm mới.';
  const [,n,total]=progress(w,r);
  if(n<total)return 'Chưa đủ điều kiện.';
  if(w.coins+c.gold>999999||!Number.isSafeInteger(s.trainerXp+c.xp))return 'Không đủ chỗ nhận xu hoặc EXP.';
  // Check and grant against isolated state. Commit only after every grant succeeds.
  const draft=Object.create(w);
  Object.assign(draft,{story:{...s,inventory:{...s.inventory},box:s.box.slice()},team:w.team.slice(),
    seen:new Set(w.seen),balls:w.balls,message:()=>{}});
  if(c.kind==='give'&&!draft.removeItem(c.item,c.count))return 'Thiếu đồ cần giao.';
  for(const g of c.gifts){
   const before=draft.itemCount(g.id);
   if(!draft.canReceiveBagStack(g.id)||before+g.count>(g.id===2147?9999:999999))return 'Hãy dọn túi rồi nhận lại.';
   draft.addItem(g.id,g.count);
   if(draft.itemCount(g.id)!==before+g.count)return 'Không thể nhận đủ vật phẩm.';
  }
  const boxed=c.bonus&&w.team.length>=6;
  if(c.bonus&&!draft.givePokemon(c.bonus,c.level))return 'Không thể nhận Pokémon.';
  w.balls=draft.balls;s.inventory=draft.story.inventory;
  if(c.bonus){
   w.seen=draft.seen;s.dexCaptured=draft.story.dexCaptured;
   if(w.team.length<6)w.team.push(draft.team.at(-1));else s.box.push(draft.story.box.at(-1));
  }
  w.coins+=c.gold;s.trainerXp+=c.xp;q.done=true;
  (s.studioCleared??={})[r.id]=true;
  if(c.outfit)(s.studioClothes??={})[c.outfit]=true;
  if(s.trackedQuest===r.id)delete s.trackedQuest;
  return 'Đã nhận thưởng.'+(boxed?' Pokémon đã gửi vào PC.':'');
 }
 const caught=proto.catchTarget;
 proto.catchTarget=function(...args){
  const before=this.captures,full=this.team.length>=6,result=caught.apply(this,args);
  if(!this._practice&&this.captures===before+1){
   const m=full?this.storyState().box.at(-1):this.team.at(-1);
   for(const id of Object.keys(this.storyState().studioTasks||{})){
    const r=actor(this,id),c=r?.services,q=r&&record(this,r);
    if(q&&!q.done&&c?.kind==='catch'&&this.dexBaseKey(m?.key)===c.species)q.caught=Math.min(c.count,q.caught+1);
   }
  }
  return result;
 };
 const objectives=BBTKCampaign.objectives;
 BBTKCampaign.objectives=function(w){
  const list=objectives(w);
  for(const id of Object.keys(w.storyState().studioTasks||{})){
   const npc=w.npcs.find(n=>n.id===id),r=npc?.studio;
   if(r?.quest&&r.services&&record(w,r)&&!record(w,r).done)list.push({key:id,status:'active',npc,title:r.services.title,text:status(w,r)+' • Trở về gặp '+r.name});
  }
  for(const npc of w.npcs){
   const r=npc.studio;
   if(r?.quest&&r.services?.after&&!record(w,r)&&!waiting(w,r))
    list.push({key:r.id,status:'active',npc,title:r.services.title,text:'Gặp '+r.name+' để nhận nhiệm vụ tiếp theo.'});
  }
  return list;
 };
 const next=proto.nextGymOpponent;
 proto.nextGymOpponent=function(){
  const b=this.gymBattle;
  if(!b?.studioId||b.index<b.team.length)return next.call(this);
  const r=actor(this,b.studioId),q=r&&record(this,r);
  this.gymBattle=null;this.cancelTarget();
  if(q&&!q.done&&r.services.kind==='battle')q.won=true;
  this.message('Đã thắng '+b.name+'!');
  if(this===world)save();
 };
 function fight(r){
  if(!eligible(world,r)||!world.summoned||!world.team[world.active]?.hp)return world.message('Hãy gọi Pokémon còn sức và đứng gần NPC.');
  world.gymBattle={studioId:r.id,npc:r.id,name:r.name,origin:{...world.player},z:world.player.z,team:structuredClone(r.services.team),index:0};
  try{world.nextGymOpponent()}catch(e){world.gymBattle=null;world.message(e.message)}
 }
 const price=proto.shopPrice,entries=shopEntries,render=renderShop;
 proto.shopPrice=function(side,id,npcId){
  const r=actor(this,npcId),stock=r?.services?.stock;
  if(!stock?.length)return price.apply(this,arguments);
  const line=stock.find(v=>v.id===Number(id));
  if(!line||line.lock&&!cleared(this,r.id)||!['buy','sell'].includes(side))return null;
  return line[side]||null;
 };
 shopEntries=function(all=false){
  const stock=actor(world,shopNpcId)?.services?.stock;
  if(!stock?.length)return entries(all);
  const category=$('shopCategory').value;
  return stock.map(({id})=>({...D.itemCatalog[id],id,price:world.shopPrice(shopSide,id,shopNpcId),owned:world.itemCount(id)}))
   .filter(i=>i.price!==null&&(shopSide!=='sell'||i.owned>0)&&(all||((category==='all'||shopCategory(i)===category)&&commerceMatches(i.name+' '+i.id))));
 };
 renderShop=function(){
  render();
  const r=actor(world,shopNpcId);
  if(r){$('shopTitle').textContent=r.name+' · Cửa hàng';$('shopDialog').setAttribute('aria-label','Cửa hàng '+r.name)}
 };
 function prompt(r,note=''){
  const c=r.services,q=record(world,r),[,n,target]=progress(world,r);
  const rewards=[c.gold&&c.gold+' xu',c.xp&&c.xp+' EXP',...c.gifts.map(g=>D.itemCatalog[g.id].name+' × '+g.count),c.bonus&&world.catalog[c.bonus].name+' cấp '+c.level].filter(Boolean);
  const prior=waiting(world,r),next=q?.done?nextSteps(world,r):[];
  if(c.outfit)rewards.push('Trang phục '+world.wardrobeEntries().find(a=>a.id===c.outfit)?.name);
  if(c.area)rewards.push('Mở '+c.area.name+' ('+[c.area.x1,c.area.y1,c.area.z].join(', ')+')');
  const hint=prior?'Trả nhiệm vụ '+prior.services.title+' tại '+prior.name:q?.done?'Đã hoàn thành':status(world,r);
  $('npcText').textContent=[c.title,c.daily?'Hằng ngày • 00:00':'',hint,...next.map(n=>'Tiếp theo: '+n.name+' • '+n.studio.services.title),rewards.length?'Thưởng • '+rewards.join(', '):'',note].filter(Boolean).join('\n');
  const buttons=$('npcActions');buttons.replaceChildren();
  function add(text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=fn;buttons.append(b)}
  for(const candidate of prior?[prior]:next)add('Đến '+candidate.name,()=>guideQuest({npc:world.npcs.find(n=>n.id===candidate.id)}));
  if(!prior&&(!q||!q.done&&n>=target))add(q?'Trả nhiệm vụ và nhận thưởng':'Nhận nhiệm vụ',()=>{
   if(activeNpc!==r.id||!dialogue.open)return;
   if(record(world,r)!==q)return prompt(r,'Tiến độ đã thay đổi.');
   const result=exchange(world,r);save();prompt(r,result);
  });
  add('Đóng',closeNpc);buttons.firstElementChild.focus({preventScroll:true});
 }
 return {prompt,fight,exchange,progress};
})();
