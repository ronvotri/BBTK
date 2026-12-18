// Small offline town loop, using the original NPC positions and sprites.
let activeNpc=null,pendingTalk=null;
function closeNpc(){if($('npcDialog').open)$('npcDialog').close();activeNpc=null;syncOverlayPause();}
function openNpc(id){
  const npc=world.npcs.find(n=>n.id===id);
  if(!npc||!world.canTalk(id)){world.message('Hãy đến gần nhân vật để trò chuyện.');return false;}
  closeMobileMenu();world.cancelTarget();world.path=[];pendingTalk=null;keys.clear();resetTouch();activeNpc=id;paused=true;
  $('npcName').textContent=npc.name;$('npcPortrait').src=npc.src;
  $('npcRole').textContent={quest:'Phòng thí nghiệm Pokémon',heal:'Chăm sóc Pokémon',shop:'Cửa hàng của Mark'}[npc.role];
  const text=$('npcText'),actions=$('npcActions');text.replaceChildren();actions.replaceChildren();
  const paragraph=s=>{const p=document.createElement('p');p.textContent=s;text.append(p);};
  const action=(label,fn,disabled=false,reopen=true)=>{const button=document.createElement('button');button.textContent=label;button.disabled=disabled;button.onclick=()=>{fn();save();renderUI();if(reopen)openNpc(id);};actions.append(button);};
  if(npc.role==='quest'){
    const progress=world.questProgress();
    if(world.quest.state==='new'){
      paragraph('Ta muốn ghi chép về các Pokémon quanh thị trấn. Cháu đã có một người bạn đồng hành, vậy hãy giúp ta thực hiện chuyến khảo sát đầu tiên nhé.');
      paragraph('Sau khi nhận nhiệm vụ: đánh bại 2 Pokémon hoang dã và có ít nhất 2 Pokémon trong đội. Sau đó quay lại gặp ta.');
      paragraph('Phần thưởng: 100 xu, 10 Pokéball và 50 EXP cho Pokémon đang đồng hành.');
      action('Nhận nhiệm vụ',()=>world.acceptQuest(id));
    }else if(world.quest.state==='active'){
      if(progress.ready){paragraph('Làm tốt lắm! Những ghi chép và người bạn mới của cháu là một khởi đầu đáng quý. Đây là phần thưởng cho chuyến khảo sát.');action('Nhận phần thưởng',()=>world.claimQuest(id));}
      else{
        paragraph(`Tiến độ: đánh bại ${progress.wins}/2 Pokémon sau khi nhận nhiệm vụ; đội có ${world.team.length}/2 Pokémon cần thiết.`);
        paragraph('Ra vùng cỏ, chọn mục tiêu bằng Tab rồi dùng chiêu. Khi Pokémon đã xỉu và nằm trên đất, gán Pokéball vào ô nhanh rồi dùng lên Pokémon. Delia có thể hồi phục đội cho cháu, Mark bán thêm Pokéball.');
        action('Đi tới vùng hoang dã',()=>{closeNpc();navigateQuestWild();},false,false);
      }
    }else{paragraph('Cảm ơn cháu đã hoàn thành chuyến khảo sát. Hãy tiếp tục khám phá và bổ sung những người bạn mới vào đội!');paragraph('Nhiệm vụ mở đầu đã hoàn thành. Phần cốt truyện tiếp theo sẽ được bổ sung trong bản sau.');}
  }else if(npc.role==='heal'){
    paragraph(npc.id==='delia'?'Chào con! Để mẹ chăm sóc các Pokémon nhé.':'Chào bạn! Cả đội sẽ được hồi đầy HP và sẵn sàng dùng chiêu trở lại.');
    const needs=world.needsRecovery();
    action(needs?'Hồi phục toàn bộ đội — miễn phí':'Cả đội đã khỏe mạnh',()=>world.healAt(id),!needs);
  }else{
    paragraph('Chào mừng đến cửa hàng! Một Pokéball có giá 5 xu. Cháu có thể kiếm thêm xu bằng cách chiến thắng Pokémon hoang dã.');
    paragraph(`Ví: ${world.coins} xu · Hành trang: ${world.balls} Pokéball`);
    action('Mua 1 Pokéball — 5 xu',()=>world.buyBalls(1,id),world.coins<5||world.balls>=9999);
    action('Mua 5 Pokéball — 25 xu',()=>world.buyBalls(5,id),world.coins<25||world.balls>9994);
  }
  if(!$('npcDialog').open)$('npcDialog').showModal();return true;
}
function navigateNpc(id){
  closeMobileMenu();closeNpc();if($('dex').open)closeDex();
  const npc=world.resolveNpcInteraction(id);if(!npc){const closed=world.npcs.find(n=>n.id===id);if(closed&&!world.npcAvailable(closed))world.message(closed.name+' nghỉ đến 08:00.');return false;}id=npc.id;
  world.cancelTarget();
  if(world.canTalk(id))return talkToResident(id);
  const path=world.findPathFrom(world.player,npc.x,npc.y,npc.z,50000,(x,y)=>world.canTalkFrom(id,{x,y,z:npc.z}));
  if(path.length){world.path=path;pendingTalk=id;world.message('Đang đi tới '+npc.name+'. WASD để hủy tự đi.');}
  else{pendingTalk=null;world.message('Chưa tìm được đường tới '+npc.name+'.');}
  renderUI();
  return path.length>0;
}
function finishTownNavigation(){
  if(pendingTalk){const npc=world.npcs.find(n=>n.id===pendingTalk);if(npc&&!world.npcAvailable(npc)){pendingTalk=null;world.path=[];world.message(npc.name+' đã nghỉ. Quay lại từ 08:00.');return;}}
  if(pendingTalk&&!world.path.length){const id=pendingTalk;pendingTalk=null;if(world.canTalk(id))talkToResident(id);else world.message('Đường đi bị cản. Hãy thử dẫn đường lại.');}
}
function guideQuest(stage){
  const point=stage.npc||stage.point;
  cancelServiceNavigation();pendingTalk=null;pendingPc=null;pendingMapAction=null;world.path=[];
  $('questTracker').open=false;
  if(stage.wild){closeMobileMenu();navigateQuestWild();return;}
  if(stage.npc&&point.z===world.player.z&&!world.gymBattle&&!world.travelState()&&navigateNpc(stage.npc.id))return;
  if(point)openWorldMap({x:point.x,y:point.y,z:point.z,name:storyName(stage.npc?.name||'Rương nhiệm vụ')});
}
function renderQuestDetail(entry,stage){
  const point=stage.npc||stage.point,button=entry.querySelector('.questNavigate');
  entry.querySelector('.questProgress').textContent=storyName(stage.text);
  entry.querySelector('.questLocation').textContent=point?BBTKGameClock.floorLabel(point.z)+(stage.npc&&!world.npcAvailable(stage.npc)?' · Nghỉ đến 08:00':''):'';
  button.hidden=!point&&!stage.wild;
  button.textContent=stage.wild?'Ra vùng hoang dã':stage.npc&&point.z===world.player.z?'Đến '+stage.npc.name:'Xem vị trí';
  button.onclick=button.hidden?null:()=>guideQuest(stage);
}
function renderJourney(){
  const all=BBTKCampaign.objectives(world),quests=all.filter(quest=>quest.status==='active');
  refreshQuestMarkers(all);
  const pinned=quests.find(quest=>quest.key===world.storyState().trackedQuest);
  const current=pinned||quests[0];
  const tracker=$('questTracker');
  if(tracker.dataset.quest!==current?.key){tracker.open=false;tracker.dataset.quest=current?.key||'';}
  tracker.hidden=!current;
  if(current){
    tracker.querySelector('.questEntryTitle').textContent=storyName(current.short||current.title);
    renderQuestDetail(tracker,current);
  }
  if(mobileMenuOpen&&currentPanel==='journey'){
    const list=$('questList'),keys=quests.map(quest=>quest.key).join(',');
    $('questEmpty').hidden=quests.length>0;
    if(list.dataset.keys!==keys){
      list.dataset.keys=keys;
      list.replaceChildren(...quests.map(quest=>{
        const entry=document.createElement('details');
        entry.className='questEntry';entry.dataset.quest=quest.key;
        entry.innerHTML='<summary><span class="questEntryTitle"></span><small class="questEntryStatus"></small></summary><div class="questDetails"><p class="questProgress"></p><p class="questLocation"></p><button class="questNavigate" hidden></button> <button class="questTrack" hidden></button></div>';
        entry.addEventListener('toggle',()=>{if(entry.open)renderJourney();});
        return entry;
      }));
    }
    for(const [index,quest]of quests.entries()){
      const entry=list.children[index],summary=entry.querySelector('summary'),tracked=quest===current;
      entry.querySelector('.questEntryTitle').textContent=storyName(quest.title);
      entry.querySelector('.questEntryStatus').textContent=tracked?'Đang theo dõi':'Đang làm';
      if(tracked)summary.setAttribute('aria-current','true');
      else summary.removeAttribute('aria-current');
      // Populate collapsed rows too: opening a details element fires an
      // asynchronous toggle event. Never show an empty detail until the next refresh.
      {
        renderQuestDetail(entry,quest);
        const button=entry.querySelector('.questTrack');
        button.hidden=false;
        button.textContent=pinned===quest?'Theo dõi tự động':'Theo dõi nhiệm vụ này';
        button.onclick=()=>{
          const state=world.storyState();
          if(state.trackedQuest===quest.key)delete state.trackedQuest;
          else state.trackedQuest=quest.key;
          save();
          renderJourney();
        };
      }
    }
  }
  const npc=world.nearestNpc();$('interactPrompt').hidden=!npc;$('interactPrompt').textContent=npc?(innerWidth<=900?'Nói chuyện với ':'E · Nói chuyện với ')+npc.name:'';
}
let renderedNpcHits=[],renderedNpcWorld=null;
function resetNpcHits(){renderedNpcHits=[];renderedNpcWorld=world;}
function pickRenderedNpc(px,py){if(renderedNpcWorld!==world)return null;const contains=r=>px>=r.x&&px<=r.x+r.w&&py>=r.y&&py<=r.y+r.h;return renderedNpcHits.slice().reverse().find(h=>h.npc.z===world.player.z&&world.npcAvailable(h.npc)&&(contains(h.body)||contains(h.label)))?.npc||null;}
function drawTownNpcs(depth,floor=world.player.z,muted=false){
  for(const npc of world.npcs){
    if(!world.npcAvailable(npc)||npc.z!==floor||Math.max(Math.abs(npc.x-world.player.x),Math.abs(npc.y-world.player.y))>24)continue;
    const smooth=motion.sample('npc:'+npc.id,npc,world.clock),[x,y]=screen(smooth.x,smooth.y,npc.z),image=spriteImages['npc:'+npc.id];
    depth.push({y:smooth.y*32+31,x:smooth.x,order:100,draw:()=>{
      // Source outfits have four directions; only turn stationary NPCs if their original sheet exists.
      const dx=world.player.x-npc.x,dy=world.player.y-npc.y,near=!muted&&world.distance(world.player,npc)<=2&&world.lineOfSight(world.player,npc);const dir=near&&!smooth.moving?(Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy<0?0:2)):(npc.dir??2);
      const nativeOutfitAction=world.npcOutfitAction(npc),look=nativeOutfitAction?.look||npc.look;
      const drawn=look&&drawNativeCreature(look,x,y,{...npc,dir,nativeOutfitAction},smooth.moving);if(!drawn&&image){ctx.drawImage(image,x+32-npc.w,y+32-npc.h,npc.w,npc.h);lightingActor(npc.look,x,y,npc);}
      if(muted)return;
      ctx.font='9px "Segoe UI"';const labelWidth=ctx.measureText(storyName(npc.name)).width+6,nw=npc.w||32,nh=npc.h||32;renderedNpcHits.push({npc,body:{x:x+32-nw,y:y+32-nh,w:nw,h:nh},label:{x:x+16-labelWidth/2,y:y-23,w:labelWidth,h:14}});ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#06101c';ctx.strokeText(storyName(npc.name),x+16,y-12);ctx.fillStyle='#a6dced';ctx.fillText(storyName(npc.name),x+16,y-12);
    }});
  }
}
$('closeNpc').onclick=closeNpc;$('npcDialog').addEventListener('cancel',e=>{e.preventDefault();closeNpc();});
$('healNavigate').onclick=()=>navigateNpc('delia');$('shopNavigate').onclick=()=>navigateNpc('mark');

// Only the known, registered quest givers, not every Lua script that
// happens to write storage (shops/outfits also do that). Rebuild on the
// normal UI refresh, never evaluate quest logic once per draw command.
let questMarkersWorld=null,questMarkers=[];
function refreshQuestMarkers(rows=BBTKCampaign.objectives(world)){
 const givers=new Map();
 for(const q of rows){
  if(q.status!=='new'&&!q.givers)continue;
  for(const npc of q.givers||[q.giver||q.npc])if(npc&&npc.id)givers.set(npc.id,npc);
 }
 // References follow real NPC movement without duplicating quest records.
 questMarkersWorld=world;questMarkers=[...givers.values()];return questMarkers;
}
function availableQuestMarkers(){return questMarkersWorld===world?questMarkers:refreshQuestMarkers();}
function drawQuestMarker(g,x,y,size=16){
 g.font='bold '+size+'px "Segoe UI",sans-serif';g.textAlign='center';g.textBaseline='middle';
 g.lineWidth=Math.max(2,size/5);g.strokeStyle='#292321';g.fillStyle='#ffe064';g.lineJoin='round';
 g.strokeText('!',x,y);g.fillText('!',x,y);
}
// Only the big overview projects quest locations across floors. In the
// actual scene a ! belongs to its visible NPC on the current floor.
function visibleQuestMarkerPoints(){
 const p=world.player,points=[];
 for(const npc of availableQuestMarkers()){
  if(!world.npcAvailable(npc)||npc.z!==p.z||Math.max(Math.abs(npc.x-p.x),Math.abs(npc.y-p.y))>24)continue;
  const pos=motion.sample('npc:'+npc.id,npc,world.clock),[x,y]=screen(pos.x,pos.y,p.z),px=x+16,py=y-28;
  if(px>=8&&py>=8&&px<=width/zoom-8&&py<=height/zoom-8)points.push({npc,x:px,y:py});
 }return points;
}
function drawQuestMarkers(){const points=visibleQuestMarkerPoints();if(!points.length)return;ctx.save();for(const p of points)drawQuestMarker(ctx,p.x,p.y);ctx.restore();}
