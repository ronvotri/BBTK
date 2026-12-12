/* Explicit candidate installer. Not in production build order.
   Load after ordinary game UI, only in a disposable test harness. */
(function(root){
 'use strict';
 let installed=false;
 const messages={QUEST_ACCEPTED:'Đã nhận nhiệm vụ.',COLLECTION_READY:'Đã ghi nhận đủ vật phẩm. Chưa trừ đồ.',QUEST_CLAIMED:'Đã nhận thưởng.',
  COLLECTION_REQUIRED:'Chưa đủ vật phẩm.',BAG_FULL:'Túi đầy. Chưa trừ vật phẩm hoặc nhận thưởng.',REWARD_LIMIT:'Phần thưởng vượt giới hạn.',
  BOUND_ITEM_REVIEW:'Vật phẩm có dấu sở hữu cần kiểm tra.',BAG_INITIALIZATION_REQUIRED:'Cần hoàn tất khởi tạo túi.',
  START_NPC_REQUIRED:'Hãy đến đúng NPC giao nhiệm vụ.',RETURN_NPC_REQUIRED:'Hãy đến đúng NPC trả nhiệm vụ.'};
 const msg=r=>messages[r?.code]||(r?.ok?'Đã cập nhật nhiệm vụ.':'Chưa đủ điều kiện. Không thay đổi phần thưởng.');
 function install(){
  if(installed)return false;
  if(!root.BBTKCustomQuestWorld||!root.BBTKCampaign||typeof openNpc!=='function'||typeof renderQuestDetail!=='function')throw Error('Load candidate after normal game UI');
  installed=true;
  const api=root.BBTKCustomQuestWorld,originalObjectives=root.BBTKCampaign.objectives,originalOpen=openNpc,originalDetail=renderQuestDetail;
  const paragraph=(parent,text,tag='p')=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n;};
  const button=(parent,label,fn,disabled=false)=>{const n=document.createElement('button');n.type='button';n.textContent=label;n.disabled=disabled;n.onclick=fn;parent.append(n);return n;};
  const relevant=(w,id)=>api.views(w).filter(q=>['new','locked'].includes(q.status)&&q.startNpcId===id||q.status==='active'&&(q.startNpcId===id||q.returnNpcId===id));
  root.BBTKCampaign.objectives=function(w){return originalObjectives.call(this,w).concat(api.views(w));};
  function perform(owner,row,action,id,refresh){
   if(world!==owner||!api.views(owner).some(q=>q.key===row.key))return false;
   const r=action==='accept'?api.accept(owner,row.key,id):action==='claim'?api.claim(owner,row.key,id):api.advanceCollection(owner,row.key);
   owner.message(msg(r));if(r.ok)save();if(refresh)refresh(msg(r));renderUI();return r.ok;
  }
  function paint(owner,id,notice=''){
   if(world!==owner||!$('npcDialog').open||activeNpc!==id)return;
   const rows=relevant(owner,id),text=$('npcText'),actions=$('npcActions');
   text.replaceChildren();actions.replaceChildren();
   if(notice)paragraph(text,notice);
   for(const row of rows){
    const card=document.createElement('section');card.className='questOffer';
    paragraph(card,row.title,'h3');
    paragraph(card,['new','locked'].includes(row.status)?row.dialogue.offer:row.readyToClaim?row.dialogue.complete:row.dialogue.progress);
    paragraph(card,row.text);
    if(['new','locked'].includes(row.status)){
     paragraph(card,'Cấp Pokémon yêu cầu: '+row.minimumPartnerLevel);
     paragraph(card,'Thưởng: '+row.reward.trainerXp.toLocaleString('vi-VN')+' EXP huấn luyện viên · '+row.reward.coins.toLocaleString('vi-VN')+' xu'+row.reward.items.map(r=>' · '+r.name+' × '+r.count).join(''));
    }
    const buttons=document.createElement('div');buttons.className='dialogueChoices';card.append(buttons);
    const refresh=n=>paint(owner,id,n);
    if(row.startNpcId===id&&['new','locked'].includes(row.status))
     button(buttons,'Nhận nhiệm vụ',()=>perform(owner,row,'accept',id,refresh),!row.canAccept);
    if(row.status==='active'&&row.objective?.type==='collect')
     button(buttons,'Kiểm tra vật phẩm',()=>perform(owner,row,'collect',id,refresh),!row.canAdvanceCollection);
    if(row.returnNpcId===id&&row.readyToClaim)
     button(buttons,'Nhận phần thưởng',()=>perform(owner,row,'claim',id,refresh),!row.canClaim);
    text.append(card);
   }
   if(!rows.length)paragraph(text,'Không còn nhiệm vụ thử nghiệm tại NPC này.');
   button(actions,'Hội thoại / dịch vụ gốc',()=>{if(world===owner&&owner.canTalk(id)){closeNpc();originalOpen(id);}});
   button(actions,'Đóng',closeNpc);
  }
  openNpc=function(id){
   const owner=world,npc=owner.npcs.find(n=>n.id===id);
   if(!npc||!owner.canTalk(id)||!relevant(owner,id).length)return originalOpen(id);
   closeOwnedWindows();closeMobileMenu();owner.cancelTarget();owner.path=[];pendingTalk=null;keys.clear();resetTouch();activeNpc=id;paused=true;
   $('npcName').textContent=npc.name;$('npcRole').textContent='Nhiệm vụ thử nghiệm · '+npc.name;
   if(npc.src)$('npcPortrait').src=npc.src;else $('npcPortrait').removeAttribute('src');
   if(!$('npcDialog').open)$('npcDialog').showModal();
   paint(owner,id);syncOverlayPause();return true;
  };
  renderQuestDetail=function(entry,stage){
   const b=entry.querySelector('.questNavigate');
   if(b.dataset.customQuestDisabled==='true'){b.disabled=false;delete b.dataset.customQuestDisabled;}
   originalDetail(entry,stage);
   if(!stage.custom)return;
   if(stage.objective?.type==='collect'&&stage.status==='active'){
    b.hidden=false;b.disabled=!stage.canAdvanceCollection;b.dataset.customQuestDisabled='true';b.textContent='Kiểm tra vật phẩm';
    const owner=world;b.onclick=()=>perform(owner,stage,'collect',null);
   }else if(stage.objective?.type==='boss'&&stage.canStartBoss&&root.BBTKCustomQuestBoss){
    const owner=world;
    b.hidden=false;b.textContent='Bắt đầu thử thách';
    b.onclick=async()=>{
     if(world!==owner||!root.BBTKCustomQuestBoss.canStart(owner,stage.key))return;
     b.disabled=true;b.dataset.customQuestDisabled='true';
     const next=await root.BBTKCustomQuestBoss.begin(owner,stage.key);
     if(!next){if(world===owner)renderUI();return;}
     if(world!==owner){root.BBTKCustomQuestBoss.abandon(owner,next);return;}
     closeOwnedWindows();closeMobileMenu();$('questTracker').open=false;
     world=next;practiceResetControls();renderUI();
    };
   }else if(stage.point&&!stage.npc){
    const owner=world;b.textContent='Xem vùng nhiệm vụ';
    b.onclick=()=>{if(world!==owner)return;$('questTracker').open=false;openWorldMap({...stage.point});};
   }
  };
  return true;
 }
 root.BBTKCustomQuestUI=Object.freeze({install});
})(typeof globalThis!=='undefined'?globalThis:this);
