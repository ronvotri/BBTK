/* Missing NPC links restored from quests.xml. Restored placements/teams are documented. */
(function(root){
 const W=root.BBTKCore.World;
 const darkAbraGoal=100;
 const darkAbraDefeated=world=>Math.min(darkAbraGoal,Math.max(0,Math.floor(Number(world.storageValue(50009))||0)));
 const ownsOnix=world=>[...world.team,...world.storyState().box].some(member=>member.key==='onix'||world.catalog[member.key]?.dexBase==='onix');
 const itemRewards={
  'lance-reward':{item:2285,xp:100000,stage:50004,required:2353},
  'bruno-reward':{item:2142,xp:50000,stage:50007},
  'agatha-reward':{item:2361,xp:250000,stage:50008}
 };
 const mentors=[
  {id:'campaign-lance',name:'Lance',x:936,y:587,z:3,role:'campaign',look:159},
  {id:'campaign-bruno',name:'Bruno',x:1067,y:891,z:5,role:'campaign',look:159},
  {id:'campaign-agatha',name:'Agatha',x:943,y:859,z:7,role:'campaign',look:160},
  {id:'campaign-lorelei',name:'Lorelei',x:1070,y:949,z:5,role:'campaign',look:160},
  {id:'campaign-jimmy',name:'Captain Jimmy',x:1076,y:949,z:5,role:'campaign',look:159},
  {id:'campaign-athena',name:'Athena',x:1064,y:894,z:5,role:'campaign',look:160}
 ];
 const tower=[['Nicholas',[['machop',25],['mankey',25]]],['Aaron',[['machoke',32],['primeape',32]]],['Giant',[['onix',38],['machoke',38]]],['Anthony',[['hitmonlee',44],['hitmonchan',44]]],['Kiyo',[['machamp',50],['poliwrath',50]]],['Chuck Norris',[['machamp',58],['hitmonlee',58],['hitmonchan',58]]]];
 const chapters=[
  {key:'eltie',storage:50005,done:5,title:'Nghiên cứu của Eltie',name:'Eltie'},
  {key:'shiko',storage:50010,done:8,title:'Thử thách của Shiko',name:'Shiko Erye'},
  {key:'lance',storage:50004,done:3,title:'Trái tim Charizard',name:'Lance'},
  {key:'bruno',storage:50007,done:3,title:'Crystal Onix',name:'Bruno'},
  {key:'agatha',storage:50008,done:3,title:'Giải cứu Dark Abra',name:'Agatha'},
  {key:'lorelei',storage:50013,start:0,done:4,title:'Con tàu mất tích',name:'Lorelei'},
  {key:'athena',storage:50012,done:8,title:'Tháp võ sĩ',name:'Athena'}
 ];
 const eltieDex=[[],['venusaur','charizard','blastoise','gyarados'],['scyther','jynx','electabuzz','magmar','lapras'],['omastar','kabutops','aerodactyl'],['dragonite']];
 function objectiveFor(world,current){
  const {stage,title,npc}=current;
  const visit=(text,target=npc,short)=>({title,text,npc:target,short});
  const chest=(text,uid,short)=>{
   const pos=world.data.mapChestSource?.quests.find(q=>q.uid===uid)?.placements[0]?.pos;
   return {title,text,short,point:pos&&{x:pos[0],y:pos[1],z:pos[2]}};
  };
  switch(current.key){
   case 'eltie': {
    const missing=eltieDex[stage]?.filter(key=>!world.dexUnlocked(key));
    return visit(stage<1?'Gặp Eltie để nhận nhiệm vụ nghiên cứu.':missing?.length
     ?'Hạ các Pokémon sau để mở Pokédex: '+missing.map(key=>world.catalog[key].name).join(', ')+'.'
     :'Báo lại kết quả Pokédex cho Eltie.',missing?.length?null:npc,
     missing?.length?'Eltie · Còn '+missing.length+' mục Pokédex':undefined);
   }
   case 'shiko': {
    const goals=world.shikoHuntGoals();
    if(goals){
     const counts=world.storyState().huntCounts;
     const entries=Object.entries(goals);
     const progress=entries.map(([key,goal])=>Math.min(goal,Math.max(0,Number(counts?.[key])||0)));
     return visit('Hạ Pokémon hoang dã: '+entries.map(([key,goal],i)=>world.catalog[key].name+' '+progress[i]+'/'+goal).join(' · '),null,
      'Shiko · '+progress.reduce((sum,count)=>sum+count,0)+'/'+entries.reduce((sum,[,goal])=>sum+goal,0));
    }
    if(stage===1){
     const lava=Math.min(20,world.itemCount(8867)),fire=Math.min(500,world.itemCount(8866));
     return visit('Thu thập Pot of Lava '+lava+'/20 và Essence of Fire '+fire+'/500 rồi giao cho Shiko.',lava===20&&fire===500?npc:null);
    }
    return visit(stage===4||stage===7?'Báo lại Shiko và nhận thưởng.':'Gặp Shiko để nhận nhiệm vụ tiếp theo.');
   }
   case 'lance':
    if(stage===1)return chest('Dùng Pokémon từ cấp 61 để mở rương trong thung lũng Charizard.',50004,'Tìm rương thung lũng Charizard');
    if(stage<1&&!world.dexUnlocked('dragonite'))return visit('Hạ Dragonite để mở Pokédex, rồi gặp Lance.',null);
    return visit(stage===2?'Giao Trái tim Charizard cho Lance.':'Gặp Lance để nhận nhiệm vụ.');
   case 'bruno':
    if(stage<1&&!ownsOnix(world))return visit('Bắt Onix rồi gặp Bruno. Onix trong đội hoặc trong PC đều được.',null,'Bắt Onix');
    return visit(stage===2?'Quay lại Bruno để nhận thưởng.':stage===1?'Thách đấu Crystal Onix tại Bruno.':'Gặp Bruno để nhận thử thách.');
   case 'agatha':
    if(stage===1){
     const progress=darkAbraDefeated(world)+'/'+darkAbraGoal;
     return {...visit('Đã đánh bại '+progress+' Dark Abra. Gặp Agatha để tiếp tục.'),short:'Dark Abra · '+progress};
    }
    return visit(stage===2?'Quay lại Agatha để nhận thưởng.':'Gặp Agatha để nhận thử thách.');
   case 'lorelei': {
    const jimmy=world.npcs.find(n=>n.id==='campaign-jimmy');
    if(stage===1)return chest('Tìm rương trên tàu đắm.',50013,'Tìm rương tàu đắm');
    if(stage===0||stage===2)return visit(stage===0?'Gặp Captain Jimmy để hỏi về tàu mất tích.':'Báo cho Captain Jimmy về chiếc rương.',jimmy,'Gặp Captain Jimmy');
    return visit(stage===3?'Báo lại Lorelei để mở khả năng lặn.':'Gặp Lorelei để nhận nhiệm vụ.',npc,'Gặp Lorelei');
   }
   case 'athena': {
    if(stage<1)return visit('Gặp Athena để nhận thử thách tháp võ sĩ.');
    if(stage===7)return visit('Quay lại Athena để nhận Tyrogue.');
    const index=stage-1;
    const name=tower[index][0];
    return visit('Đã vượt '+index+'/'+tower.length+' huấn luyện viên. Thách đấu '+name+' tiếp theo.',world.npcs.find(n=>n.id==='campaign-tower-'+index),'Tháp võ sĩ · '+index+'/'+tower.length);
   }
  }
 }
 function objectives(world){
  const oak=world.npcs.find(n=>n.id==='oak'),oakState=world.quest.state,progress=world.questProgress();
  const survey={key:'oak',title:'Chuyến khảo sát đầu tiên',giver:oak,status:oakState==='claimed'?'done':oakState==='active'?'active':'new'};
  if(survey.status==='done')survey.text='Đã nhận thưởng từ Giáo sư Oak.';
  else if(oakState==='new'||progress.ready){
   survey.npc=oak;
   survey.text=progress.ready?'Quay lại Giáo sư Oak để nhận thưởng.':'Gặp Giáo sư Oak trong phòng thí nghiệm để nhận nhiệm vụ.';
  }else{
   survey.wild=true;
   const team=Math.min(2,world.team.length);
   survey.short=`Khảo sát · ${progress.wins}/2 trận · ${team}/2 Pokémon`;
   survey.text=`Đánh bại Pokémon hoang dã ${progress.wins}/2 · Pokémon trong đội ${team}/2.`;
  }
  const rows=[survey];
  for(const chapter of chapters){
   const npc=world.npcs.find(n=>n.name===chapter.name);
   if(!npc)continue;
   const value=Number(world.storageValue(chapter.storage)),stage=Number.isFinite(value)?Math.floor(value):-1;
   const status=stage>=chapter.done?'done':stage>=(chapter.start??1)?'active':'new';
   const view=status==='done'?{title:chapter.title,text:'Đã hoàn thành nhiệm vụ.'}:objectiveFor(world,{...chapter,stage,npc});
   rows.push({key:chapter.key,status,giver:npc,...view});
  }
  return rows;
 }
 async function prepare(data){
  if(!data.content||data._campaignPrepared)return;data._campaignPrepared=true;
  const pending=mentors.concat(tower.map(([name],i)=>({id:'campaign-tower-'+i,name,x:1060+(i%3)*4,y:899+Math.floor(i/3)*5,z:5,role:'campaign',look:159,towerIndex:i})));
  const portalTiles=new Set([...Object.keys(data.sourceMovements?.valley.destinations||{}),...Object.values(data.sourceMovements?.valley.destinations||{}).map(p=>p.join(','))]);
  const dry=(x,y,z)=>{const t=data.tiles[root.BBTKCore.key(x,y,z)];if(!t?.walk||portalTiles.has(root.BBTKCore.key(x,y,z)))return false;const cids=t.art.map(a=>Number(a.split(':')[1]));return !data.content.terrain.water.includes(cids[0])||cids.some(cid=>data.content.bridgeClients.includes(cid));};
  for(const npc of pending){const placed=data.npcs.filter(n=>n.name===npc.name);if(placed.length){for(const n of placed){n.role=npc.role;if(npc.towerIndex!==undefined)n.towerIndex=npc.towerIndex;}continue;}if(data.world.pack.npcAuthority?.includes(npc.name))continue;await data.world.around(npc.x,npc.y,npc.z);let spot=null;for(let r=0;r<=24&&!spot;r++)for(let dy=-r;dy<=r&&!spot;dy++)for(let dx=-r;dx<=r;dx++)if(dry(npc.x+dx,npc.y+dy,npc.z)&&[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>dry(npc.x+dx+a,npc.y+dy+b,npc.z)).length>=3&&!data.world.pack.transitions[root.BBTKCore.key(npc.x+dx,npc.y+dy,npc.z)]&&!data.npcs.some(n=>n.z===npc.z&&Math.max(Math.abs(n.x-npc.x-dx),Math.abs(n.y-npc.y-dy))<=1)){spot={x:npc.x+dx,y:npc.y+dy};break;}if(!spot)throw Error('Không đặt được NPC phục dựng '+npc.name);data.npcs.push({...npc,...spot,...data.content.npcSprites[npc.look]});}
  data.world.pack.gymTeams.Bruno=[{name:'crystal onix',level:60}];data.world.pack.gymTeams.Agatha=Array.from({length:3},()=>({name:'dark abra',level:45}));
  for(const name of ['Helix','Helix Blast','Helix Venu','Helix Zard'])data.world.pack.gymTeams[name]=[['charizard',60],['venusaur',60],['blastoise',60]].map(([name,level])=>({name,level}));data.world.pack.gymTeams['Shiko Erye']=[['arcanine',60],['dragonite',70],['kangaskhan',75],['scyther',80]].map(([name,level])=>({name,level}));
  for(const [name,team]of tower)data.world.pack.gymTeams[name]=team.map(([name,level])=>({name,level}));
 }
 W.prototype.campaignOffer=function(id){
  const npc=this.npcs.find(n=>n.id===id);if(!npc||npc.role!=='campaign'||!this.canTalk(id))return null;
  const v=k=>Number(this.storageValue(k)),s=this.storyState(),offer=(text,action,label='Đồng ý')=>({text,action,label});
  if(npc.name==='Lance')return v(50004)<1?offer('Ghi nhận Dragonite trong Pokédex rồi tìm bí mật tại thung lũng Charizard.','lance-start','Nhận nhiệm vụ'):v(50004)===2?offer('Bạn đã tìm được trái tim Charizard. Giao vật phẩm để nhận Crystal Stone và 100.000 EXP.','lance-reward','Giao trái tim'):offer(v(50004)>=3?'Bạn đã hoàn thành bí mật thung lũng.':'Tìm trái tim Charizard ở rương trong thung lũng. Cần Pokémon cấp 61.');
  if(npc.name==='Bruno')return v(50007)<1?offer('Đã bắt được Onix? Hãy nhận thử thách và đánh bại Crystal Onix tại đây.','bruno-start','Nhận thử thách'):v(50007)===2?offer('Nhận Iron Stone và 50.000 EXP sau khi đánh bại Crystal Onix.','bruno-reward','Nhận thưởng'):v(50007)===1?offer('Sẵn sàng đối đầu Crystal Onix cấp 60?','bruno-battle','Thách đấu'):offer('Bạn đã vượt thử thách Crystal Onix.');
  if(npc.name==='Agatha')return v(50008)<1?offer('Có một trăm Abra bị bóng tối khống chế. Thách đấu tại đây để thanh tẩy chúng, tối đa ba đối thủ mỗi lượt.','agatha-start','Nhận nhiệm vụ'):v(50008)===2?offer('Nhận Boost Stone và 250.000 EXP.','agatha-reward','Nhận thưởng'):v(50008)===1?offer('Dark Abra đã đánh bại: '+darkAbraDefeated(this)+'/100.','agatha-battle','Thanh tẩy Dark Abra'):offer('Abra đã được giải thoát.');
  if(npc.name==='Lorelei')return v(50013)<0?offer('Hãy chuyển tin cho Captain Jimmy và tìm con tàu mất tích.','lorelei-start','Nhận nhiệm vụ'):v(50013)===3?offer('Bạn đã tìm thấy tàu. Nhận đồ lặn và 80.000 EXP; dùng Other trên mặt nước để lặn.','lorelei-reward','Nhận đồ lặn'):offer(v(50013)>=4?'Bạn đã có thể lặn tại nơi có địa hình dưới nước.':'Hãy nói chuyện với Captain Jimmy ở bến tàu.');
  if(npc.name==='Captain Jimmy'){
   switch(v(50013)){
    case 0:return offer('Tìm chiếc rương trên tàu chìm trong vùng hang phía đông.','jimmy-start','Đi tìm tàu');
    case 1:return offer('Khi tìm được rương trên tàu đắm trong vùng hang phía đông, hãy về báo cho tôi.');
    case 2:return offer('Cảm ơn bạn đã tìm được tàu! Hãy báo tin cho Lorelei.','jimmy-report','Báo cáo');
    case 3:return offer('Tôi đã nghe báo cáo. Hãy về gặp Lorelei để nhận đồ lặn.');
    case 4:return offer('Lorelei đã giao đồ lặn cho bạn. Chúc bạn khám phá đáy biển an toàn!');
    default:return offer('Nhận nhiệm vụ từ Lorelei, rồi đến gặp tôi.');
   }
  }
  if(npc.name==='Athena')return v(50012)<1?offer('Vượt sáu huấn luyện viên theo thứ tự Nicholas, Aaron, Giant, Anthony, Kiyo và Chuck Norris.','athena-start','Nhận thử thách'):v(50012)===7?offer('Bạn đã vượt tháp võ sĩ. Nhận Tyrogue làm bạn đồng hành.','athena-reward','Nhận Tyrogue'):offer(v(50012)>=8?'Bạn đã hoàn thành tháp võ sĩ.':'Huấn luyện viên tiếp theo: '+(tower[Math.max(0,v(50012)-1)]?.[0]||'Nicholas'));
  if(npc.towerIndex!==undefined)return v(50012)===npc.towerIndex+1?offer('Thử thách '+npc.name+' · đội '+tower[npc.towerIndex][1].map(([k,l])=>this.catalog[k].name+' '+l).join(', '),'tower-battle','Thách đấu'):offer('Hoàn thành thử thách trước theo thứ tự Athena đã giao.');
  return offer('Chúc bạn có một chuyến phiêu lưu tốt đẹp.');
 };
 W.prototype.campaignAction=function(id,action){
  const offer=this.campaignOffer(id),npc=this.npcs.find(n=>n.id===id),s=this.storyState(),storage=s.storage,fail=t=>{this.message(t);return false;};
  if(!offer?.action||offer.action!==action||this.gymBattle)return fail('Chưa thể thực hiện bước nhiệm vụ này.');
  if(action==='lance-start'){
   if(!this.dexUnlocked('dragonite'))return fail('Cần hạ Dragonite để mở dữ liệu Pokédex.');
   storage[51000]=0;storage[50004]=1;
  }
  else if(action==='bruno-start'){if(!ownsOnix(this))return fail('Cần có Onix trong đội hoặc PC để nhận thử thách.');storage[50007]=1;}
  else if(Object.hasOwn(itemRewards,action)){
   const {item,xp,stage,required}=itemRewards[action];
   if(required&&!this.itemCount(required))return fail('Chưa có trái tim Charizard.');
   if(this.itemCount(item)>=999999)return fail('Chồng '+this.data.itemCatalog[item].name+' đã đầy. Hãy chừa chỗ rồi quay lại nhận thưởng.');
   if(required&&!this.removeItem(required,1))return fail('Chưa có trái tim Charizard.');
   this.addItem(item,1,'Nhận được');s.trainerXp+=xp;storage[stage]=3;
  }
  else if(action==='agatha-start'){storage[50008]=1;storage[50009]=0;}
  else if(action==='lorelei-start')storage[50013]=0;
  else if(action==='jimmy-start')storage[50013]=1;
  else if(action==='jimmy-report')storage[50013]=3;
  else if(action==='lorelei-reward'){
   storage[50013]=4;s.trainerXp+=80000;
   this.message('Đã mở khả năng lặn · +80.000 EXP huấn luyện viên. Giữ Other trên mặt nước rồi chọn Lặn xuống.');
  }
  else if(action==='athena-start')storage[50012]=1;
  else if(action==='athena-reward'){
   if(!this.catalog.tyrogue||!this.givePokemon('tyrogue',20))return fail('Chưa thể nhận Tyrogue. Hãy thử lại.');
   storage[50012]=8;
  }
  else if(['tower-battle','bruno-battle','agatha-battle'].includes(action)){
   if(!this.summoned||this.team[this.active].hp<=0)return fail('Hãy gọi Pokémon còn khỏe ra sân trước.');
   const remaining=action==='agatha-battle'?darkAbraGoal-darkAbraDefeated(this):undefined;
   return this.startGym(npc,remaining);
  }
  else return false;if([50004,50007,50008].every(k=>Number(storage[k])>=3)&&Number(storage[50013])>=4)storage[51000]=1;if(!['athena-reward','lorelei-reward'].includes(action))this.message('Đã cập nhật hành trình với '+npc.name+'.');this.nativeEffect(29,this.player);return true;
 };
 const damage=W.prototype.damage;W.prototype.damage=function(target,amount,type){const alive=target.alive;damage.call(this,target,amount,type);if(!alive||target.alive||!this.data.content)return;const base=this.catalog[target.name]?.dexBase;if(base){const s=this.storyState();s.defeated=s.defeated||{};s.defeated[base]=true;}
  const battle=this.gymBattle;
  if(target.gym&&battle&&battle.index===battle.team.length){
   const stage=this.npcs.find(n=>n.id===battle.npc)?.towerIndex;
   if(stage!==undefined&&this.storageValue(50012)===stage+1)this.storyState().storage[50012]=stage+2;
  }
  if(target.name==='crystal onix'&&this.storageValue(50007)===1){this.storyState().storage[50007]=2;this.message('Đã đánh bại Crystal Onix. Báo lại Bruno.');}
  if(target.name==='dark abra'&&this.storageValue(50008)===1){const s=this.storyState();s.storage[50009]=Math.min(darkAbraGoal,darkAbraDefeated(this)+1);if(s.storage[50009]===darkAbraGoal)s.storage[50008]=2;this.message('Dark Abra '+s.storage[50009]+'/100');}
 };
 W.prototype.campaignEncounter=function(){
  if(this.storageValue(50007)===1&&this.player.z===8&&Math.abs(this.player.x-1865)<20&&Math.abs(this.player.y-1011)<20&&!this.wild.some(w=>w.name==='crystal onix'&&w.alive))this.spawnCampaignEnemy('crystal onix',60);
  if(this.storageValue(50008)===1&&this.player.z===7&&Math.abs(this.player.x-1956)<12&&this.player.y<=1165&&this.player.y>=1140&&this.wild.filter(w=>w.name==='dark abra'&&w.alive).length<3)this.spawnCampaignEnemy('dark abra',45);
 };
 W.prototype.spawnCampaignEnemy=function(name,level){for(let r=2;r<7;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const p={x:this.player.x+dx,y:this.player.y+dy,z:this.player.z};if(this.distance(p,this.pet)>0&&!this.safe(p)){const enemy=this.spawnLocal(name,level,p,{campaign:true,peaceful:false});if(enemy){enemy.attackAt=this.clock+1500;return enemy;}}}return null;};
 const tick=W.prototype.tick;W.prototype.tick=function(ms){tick.call(this,ms);if(this.data.content&&(this.campaignCheckAt||0)<this.clock){this.campaignCheckAt=this.clock+2000;this.campaignEncounter();}};
 root.BBTKCampaign={prepare,mentors,tower,objectives};if(typeof module!=='undefined')module.exports=root.BBTKCampaign;
})(typeof globalThis!=='undefined'?globalThis:this);
