/* Shared touch, keyboard and controller field-tool UI. */
const fishingPanel=document.createElement('section');fishingPanel.id='fishingPanel';fishingPanel.hidden=true;fishingPanel.setAttribute('aria-label','Câu cá');fishingPanel.style.cssText='position:fixed;top:17%;left:50%;transform:translateX(-50%);z-index:45;width:min(260px,70vw);padding:8px 10px;border:1px solid #879b74;border-radius:12px;background:#fffff5ef;color:#36412e;text-align:center;box-shadow:0 2px 8px #0003';fishingPanel.innerHTML='<strong id="fishingStatus" role="status"></strong><p id="fishingBait" style="margin:4px;font-size:12px"></p><div style="display:flex;gap:6px"><button id="fishingReel" style="flex:1;min-height:40px">Giật cần</button><button id="fishingCancel" style="min-height:40px">Hủy</button></div>';document.body.append(fishingPanel);
$('fishingReel').onclick=()=>{world.reelFishing();save();renderUI();};$('fishingCancel').onclick=()=>{world.cancelFishing('Đã dừng câu.');save();renderUI();};
let fishingRenderSignature='';
function renderFishingPanel(){
 const s=world.fishingSession,state=world.fishingState(),visible=!!s&&!paused&&!document.hidden;
 fishingPanel.hidden=!visible;if(!visible){fishingRenderSignature='';return;}
 const text=state==='bite'?'! Cá cắn câu — giật cần!':'Đang chờ cá cắn câu…',detail=(s.bait?'Có mồi':'Không mồi · Magikarp')+' · Space / ↑',signature=text+detail;
 if(signature===fishingRenderSignature)return;fishingRenderSignature=signature;
 $('fishingStatus').textContent=text;$('fishingBait').textContent=detail;$('fishingReel').style.background=state==='bite'?'#d9efaf':'';
}
const fishingRenderUI=renderUI;renderUI=function(){fishingRenderUI();renderFishingPanel();};
function showToolQuestPanel(){
 const detail=$('shopDetail');detail.replaceChildren();
 const title=document.createElement('h3');title.textContent='Nhiệm vụ công cụ';detail.append(title);
 for(const q of world.fieldToolQuests(shopNpcId)){
  const card=document.createElement('section');card.className='questOffer';const h=document.createElement('b');h.textContent=q.title;
  const p=document.createElement('p');p.textContent=q.status==='done'?'Đã có '+D.itemCatalog[q.reward].name:q.goal+' '+q.progress+'/'+q.count+' · Thưởng '+D.itemCatalog[q.reward].name;
  const b=document.createElement('button');b.type='button';b.dataset.fieldQuest=q.key;b.textContent=q.status==='done'?'Đã hoàn thành':!q.available?'Cần loại cần câu trước':q.status==='new'?'Nhận nhiệm vụ':q.ready?'Nhận thưởng / nâng cấp':'Đang thực hiện';b.disabled=q.status==='done'||!q.available||q.status==='active'&&!q.ready;
  b.onclick=()=>{world.fieldToolQuestAction(shopNpcId,q.key);save();renderUI();showToolQuestPanel();};card.append(h,p,b);detail.append(card);
 }
}
const toolQuestShop=renderShop;renderShop=function(){
 toolQuestShop();const market=world.marketAt(shopNpcId);if(!market||world.isPokemonBuyer(shopNpcId))return;
 $('shopTitle').textContent='Mark · '+market.name;
 if(world.fieldToolQuests(shopNpcId).length){const b=document.createElement('button');b.type='button';b.id='fieldToolQuests';b.textContent='Nhiệm vụ công cụ';b.onclick=showToolQuestPanel;$('shopCategories').append(b);}
};
