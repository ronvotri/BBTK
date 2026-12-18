// Public names and portrait slots are presentation only. Lua, badges, saves and route IDs use the source keys.
const portraitRoster=[
 ['Professor Oak','Professor Alex'],['Nurse Joy','Nurse Lily'],['Delia Ketchum','Grace'],['Melanie','Nurse Hazel'],
 ['Mark','Finn'],['Mark92','Finn'],['Mark96','Finn'],['Mark101','Finn'],
 ['Mark88','Finn'],['Mark83','Finn'],['Mark78','Finn'],['Heather','Ivy'],
 ['Shirye','Rowan'],['Snowy Rose','Pearl'],['Rye','Dean'],['Suny','Skye'],
 ['Ly Ly','Violet'],['Mite','Felix'],['Mina','Ruby'],['D­¬ng','Owen'],
 ['Ronny','Miles'],['Hugh','Walter'],['Straight Flush','Sterling'],['Flint','Graham'],
 ['Brock','Cole'],['Roa','Reed'],['Bill','Julian'],['Erika','Olive'],
 ['Shiko Erye','Chase'],['Craven','Warren'],['Koga','Silas'],['Lt. Surge','Captain Grant'],
 ['Helix','Blake'],['Videl','Claire'],['Rikando','Nolan'],['Miyano','Jade'],
 ['Eltie','Evan'],['Lance','Ryder'],['Bruno','Hank'],['Agatha','Mabel'],
 ['Lorelei','Winter'],['Captain Jimmy','Captain Arthur'],['Athena','Scarlett'],['Nicholas','Elliot'],
 ['Aaron','Austin'],['Giant','Cliff'],['Anthony','Jasper'],['Kiyo','Flynn'],
 ['Chuck Norris','Hunter']
];
const faceIndex=new Map(portraitRoster.map(([key],i)=>[key,i]));
const displayNames=new Map([...portraitRoster,['Oak','Alex'],['Joy','Lily'],['Delia','Grace'],['Misty','Brooke'],['Mysty','Brooke'],['Sabrina','Evelyn'],['Blaine','Fletcher'],['Giovanni','Victor'],['Surge','Grant'],['Jimmy','Arthur'],['Shiko','Chase'],['Nurse Chansey','Assistant Chansey'],['Nurse Blissey','Assistant Blissey']]);
const namePattern=new RegExp('\\b('+[...displayNames.keys()].sort((a,b)=>b.length-a.length).map(k=>k.replaceAll('.','\\.')).join('|')+")\\b(?! Fossil)",'g');
function storyName(value){
 return String(value).replace(/(Shirye|Helix|Delia)'s ([A-Za-z.]+)/g,(_,owner,pet)=>pet+' của '+displayNames.get(owner)).replace(/Giáo sư (?:Professor )?Oak/gi,'Giáo sư Alex').replace(/Y tá (?:Nurse )?Joy/gi,'Y tá Lily').replace(namePattern,k=>displayNames.get(k));
}
function faceSlot(npc){
 return faceIndex.get(npc.name+(npc.markUniform||''))??faceIndex.get(npc.name);
}
const dialogue=$('npcDialog'),face=document.createElement('div');
face.id='npcFace';face.setAttribute('role','img');$('npcPortrait').after(face);
let faceId=null,faceReaction='';
function updateDialogueFace(){
 if(!dialogue.open)return;
 const npc=world.npcs.find(n=>n.id===activeNpc);
 if(!npc)return;
 const index=faceSlot(npc);
 if(faceId!==npc.id){faceId=npc.id;faceReaction='';$('npcText').scrollTop=0;$('npcActions').scrollTop=0;}
 face.hidden=index===undefined;
 $('npcPortrait').hidden=!face.hidden;
 const name=storyName(npc.name);
 if($('npcName').textContent!==name)$('npcName').textContent=name;
 if(face.hidden)return;
 const speech=$('npcText').innerText;
 const mood=faceReaction||(/không đủ|chưa đủ|rất tiếc|thất bại|xin lỗi|thiếu nguyên liệu|không thể|hết chỗ/i.test(speech)?'sad':
  /cảm ơn|chúc mừng|đã chiến thắng|tuyệt vời|đã hoàn thành|làm tốt lắm/i.test(speech)?'happy':
  npc.script==='heal.lua'||npc.role==='heal'?(world.needsRecovery()?'sad':'happy'):
  npc.role==='quest'&&(world.quest.state==='claimed'||world.questProgress().ready)?'happy':'neutral');
 const col={neutral:0,happy:1,sad:2}[mood];
 face.dataset.mood=mood;
 face.style.backgroundSize=index>=48?'300% 100%':'300% 400%';
 face.setAttribute('aria-label',name+' · '+['Bình thường','Vui','Buồn'][col]);
 face.style.backgroundImage='url("'+dialogueSheets[Math.floor(index/4)]+'")';
 face.style.backgroundPosition=col*50+'% '+(index%4)*100/3+'%';
}
dialogue.addEventListener('close',()=>{if(!dialogue.open){faceId=null;faceReaction='';}});
$('npcActions').addEventListener('focusin',e=>{
 const button=e.target.closest('button:not(:disabled)');if(!button)return;
 faceReaction=/từ chối|để sau|để lần sau|tạm biệt|không đồng ý/i.test(button.textContent)?'sad':
 /nhận nhiệm vụ|đồng ý|nhận thưởng|nhận phần thưởng|hồi phục/i.test(button.textContent)?'happy':'';
 updateDialogueFace();
});
$('npcActions').addEventListener('focusout',()=>{
 faceReaction='';queueMicrotask(updateDialogueFace);
},true);
// Translate authored UI only, never editable names, script keys or player data.
function renameStoryText(node){
 if(node.nodeType===3){
  const next=storyName(node.data);if(next!==node.data)node.data=next;
 }else if(node.nodeType===1&&!node.matches('input,textarea,script,style,[contenteditable]')){
  for(const child of node.childNodes)renameStoryText(child);
 }
}
const storyObserver=new MutationObserver(records=>{
 let refresh=false;
 for(const r of records){
  if(dialogue.contains(r.target))refresh=true;
  if(r.type==='characterData')renameStoryText(r.target);
  for(const node of r.addedNodes)renameStoryText(node);
 }
 if(refresh)updateDialogueFace();
});
for(const id of ['npcDialog','questList','questTracker','shopTitle','shopReceipt','shopCount','practiceOpponents','practiceStatus','mobileToast','events','interactPrompt','touchTalk','shopDetail','mapInfo','notice','shopDialogLabel','questSummary','mapTitle','dexDetail']){
 const node=$(id);if(!node)continue;
 renameStoryText(node);
 storyObserver.observe(node,{subtree:true,childList:true,characterData:true,attributeFilter:['open']});
}
// Player entry point. Retain direct shop calls for scripted restocks and explicit service navigation.
function talkToResident(id){
 const npc=world.npcs.find(n=>n.id===id);
 if(!npc||!world.canTalk(id))return false;
 const custom=npcCommerceNpc(id),buyer=world.isPokemonBuyer(id),wardrobe=['clothes.lua','clothes vip.lua'].includes(npc.script);
 if(!custom&&!buyer&&!wardrobe&&npc.role!=='shop'&&npc.name!=='Mark')return openNpc(id);
 closeOwnedWindows();world.setAutoAttack(false);world.cancelTarget();world.path=[];pendingTalk=null;keys.clear();resetTouch();
 activeNpc=id;
 const quests=!wardrobe&&!custom&&!buyer&&world.marketAt(id)&&world.fieldToolQuests(id).length;
 $('npcName').textContent=storyName(npc.name);
 $('npcRole').textContent=wardrobe?'Trang phục':buyer?'Thu mua Pokémon':quests?'Cửa hàng · Nhiệm vụ':'Giao dịch';
 $('npcText').textContent=wardrobe?'Bạn muốn thử trang phục nào hôm nay?':quests?'Bạn cần mua đồ hay muốn nhận nhiệm vụ để có thêm dụng cụ đi đường?':buyer?'Bạn có thể xem giá trước khi quyết định bán Pokémon.':'Chào bạn! Hôm nay mình có thể giúp gì?';
 const actions=$('npcActions');actions.replaceChildren();
 function choice(key,label,fn){
  const b=document.createElement('button');b.type='button';b.dataset.service=key;b.textContent=label;
  b.onclick=()=>{if(activeNpc===id&&world.canTalk(id)){closeNpc();fn();}};actions.append(b);
 }
 if(wardrobe)choice('outfit','Thử trang phục',openWardrobe);
 else{
  choice('shop',buyer?'Xem giá Pokémon':npcCommerceSellOnly.has(npc.script)?'Bán nguyên liệu':'Vào cửa hàng',()=>openShop(id));
  if(quests)choice('quests','Nhiệm vụ công cụ',()=>{if(openShop(id)){showToolQuestPanel();$('shopDetail').scrollTop=0;}});
 }
 choice('leave','Để lần sau',()=>{});
 dialogue.showModal();actions.firstElementChild.focus({preventScroll:true});syncOverlayPause();npcPortraitState=null;renderNpcPortrait(npc);updateDialogueFace();return true;
}
