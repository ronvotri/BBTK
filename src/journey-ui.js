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
  const npc=world.npcs.find(n=>n.id===id);if(!npc)return false;
  world.cancelTarget();
  if(world.canTalk(id))return openNpc(id);
  const path=world.findPathFrom(world.player,npc.x,npc.y,npc.z,50000,(x,y)=>Math.max(Math.abs(x-npc.x),Math.abs(y-npc.y))<=1&&world.lineOfSight({x,y,z:npc.z},npc));
  if(path.length){world.path=path;pendingTalk=id;world.message('Đang đi tới '+npc.name+'. WASD để hủy tự đi.');}
  else{pendingTalk=null;world.message('Chưa tìm được đường tới '+npc.name+'.');}
  renderUI();
  return path.length>0;
}
function finishTownNavigation(){
  if(pendingTalk&&!world.path.length){const id=pendingTalk;pendingTalk=null;if(world.canTalk(id))openNpc(id);else world.message('Đường đi bị cản. Hãy thử dẫn đường lại.');}
}
function renderJourney(){
  const progress=world.questProgress(),state=world.quest.state;
  if(mobileMenuOpen&&currentPanel==='journey'){
    const oak=world.npcs.find(n=>n.id==='oak');
    const stage=state==='claimed'?BBTKCampaign.nextObjective(world):{
      title:'Chuyến khảo sát đầu tiên',
      text:state==='new'?'Gặp Giáo sư Oak trong phòng thí nghiệm để nhận nhiệm vụ.'
       :progress.ready?'Quay lại Giáo sư Oak để nhận thưởng.'
       :`Đánh bại Pokémon hoang dã ${progress.wins}/2 · Pokémon trong đội ${Math.min(2,world.team.length)}/2.`,
      npc:state==='new'||progress.ready?oak:null,
      wild:state==='active'&&!progress.ready
    };
    const point=stage?.npc||stage?.point,button=$('questNavigate');
    $('questTitle').textContent=stage?.title||'Đã hoàn thành cốt truyện';
    $('questProgress').textContent=stage?.text||'Bạn có thể tiếp tục khám phá và trò chuyện với các NPC.';
    $('questLocation').textContent=point?BBTKGameClock.floorLabel(point.z):'';
    button.hidden=!point&&!stage?.wild;
    button.textContent=stage?.wild?'Ra vùng hoang dã':stage?.npc&&point.z===world.player.z?'Đến '+stage.npc.name:'Xem vị trí';
    button.onclick=()=>{
      if(!stage)return;
      cancelServiceNavigation();pendingTalk=null;pendingPc=null;pendingMapAction=null;world.path=[];
      if(stage.wild){closeMobileMenu();navigateQuestWild();return;}
      if(stage.npc&&point.z===world.player.z&&!world.gymBattle&&!world.travelState()&&navigateNpc(stage.npc.id))return;
      if(point)openWorldMap({x:point.x,y:point.y,z:point.z,name:stage.npc?.name||'Rương nhiệm vụ'});
    };
  }
  const npc=world.nearestNpc();$('interactPrompt').hidden=!npc;$('interactPrompt').textContent=npc?(innerWidth<=900?'Nói chuyện với ':'E · Nói chuyện với ')+npc.name:'';
}
function drawTownNpcs(depth,floor=world.player.z,muted=false){
  for(const npc of world.npcs){
    if(npc.z!==floor||Math.max(Math.abs(npc.x-world.player.x),Math.abs(npc.y-world.player.y))>24)continue;
    const smooth=motion.sample('npc:'+npc.id,npc,world.clock),[x,y]=screen(smooth.x,smooth.y,npc.z),image=spriteImages['npc:'+npc.id];
    depth.push({y:smooth.y*32+31,x:smooth.x,order:100,draw:()=>{
      // Source outfits have four directions; only turn stationary NPCs if their original sheet exists.
      const dx=world.player.x-npc.x,dy=world.player.y-npc.y,near=!muted&&world.distance(world.player,npc)<=2&&world.lineOfSight(world.player,npc);const dir=near&&!smooth.moving?(Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy<0?0:2)):(npc.dir??2);
      const nativeOutfitAction=world.npcOutfitAction(npc),look=nativeOutfitAction?.look||npc.look;
      const drawn=look&&drawNativeCreature(look,x,y,{...npc,dir,nativeOutfitAction},smooth.moving);if(!drawn&&image){ctx.drawImage(image,x+32-npc.w,y+32-npc.h,npc.w,npc.h);lightingActor(npc.look,x,y,npc);}
      if(muted)return;
      if(typeof npcHasQuest==='function'&&npcHasQuest(npc)){ctx.font='bold 16px "Segoe UI"';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#34322a';ctx.strokeText('!',x+16,y-28);ctx.fillStyle='#f5d869';ctx.fillText('!',x+16,y-28);}
      ctx.font='9px "Segoe UI"';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#06101c';ctx.strokeText(npc.name,x+16,y-12);ctx.fillStyle='#a6dced';ctx.fillText(npc.name,x+16,y-12);
    }});
  }
}
$('closeNpc').onclick=closeNpc;$('npcDialog').addEventListener('cancel',e=>{e.preventDefault();closeNpc();});
$('healNavigate').onclick=()=>navigateNpc('delia');$('shopNavigate').onclick=()=>navigateNpc('mark');
