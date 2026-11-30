let pickerSlot=0,selectedBagItem=2147,bagSignature='';
function itemIcon(item){return item.src?`<img src="${item.src}" alt="">`:'<span class="itemFallback">◆</span>';}
function closeItemPicker(){$('itemPicker').close();syncOverlayPause();}
function openItemPicker(slot){
 pickerSlot=slot;closeBag();closeMobileMenu();if($('dex').open)closeDex();if($('npcDialog').open)closeNpc();
 $('pickerItems').replaceChildren();for(const item of world.bagEntries().filter(i=>['ball','potion'].includes(i.kind)&&i.count>0)){
  const button=document.createElement('button');button.className='pickerItem';button.innerHTML=itemIcon(item)+`<span>${escape(item.name)}<small>× ${item.count}</small></span>`;button.onclick=()=>{world.assignQuickItem(slot,item.id);save();closeItemPicker();renderBagWidgets();};$('pickerItems').append(button);
 }
 if(!$('pickerItems').childElementCount)$('pickerItems').textContent='Chưa có vật phẩm dùng nhanh. Mua potion hoặc Pokéball ở Mark.';
 $('itemPicker').showModal();syncOverlayPause();
}
$('closeItemPicker').onclick=closeItemPicker;$('itemPicker').addEventListener('cancel',e=>{e.preventDefault();closeItemPicker();});
$('clearQuickItem').onclick=()=>{world.assignQuickItem(pickerSlot,null);save();closeItemPicker();renderBagWidgets();};
const quickButtons=[];
for(let slot=0;slot<5;slot++){
 const b=document.createElement('button');b.className='quickItem';b.dataset.slot=slot;b.setAttribute('aria-label','Ô vật phẩm '+(slot+1));b.innerHTML='<span class="quickIcon">+</span><small class="quickCount"></small><span class="quickCooldown" hidden></span>';
 let timer=null,held=false;b.addEventListener('pointerdown',()=>{held=false;timer=setTimeout(()=>{held=true;openItemPicker(slot);},550);});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>clearTimeout(timer));
 b.addEventListener('contextmenu',e=>{e.preventDefault();openItemPicker(slot);});b.onclick=()=>{if(held){held=false;return;}if(paused)return;const id=world.itemsState().quickSlots[slot];if(!id)openItemPicker(slot);else if(D.itemCatalog[id]?.kind==='ball'){armBall(slot);}else{armedBallSlot=null;world.useQuickItem(slot);save();renderUI();}};$('quickItems').append(b);quickButtons.push(b);
}
function renderBagDetail(){
 const item=world.bagEntries().find(i=>i.id===selectedBagItem),box=$('bagDetail');box.replaceChildren();if(!item)return;
 const head=document.createElement('div');head.className='itemDetailHead';head.innerHTML=itemIcon(item)+`<div><b>${escape(item.name)}</b><p>Số lượng: ${item.count}</p></div>`;box.append(head);
 const text=document.createElement('p');text.textContent=item.kind==='potion'?`Hồi ${item.heal}% HP cho Pokémon đang ra sân. Hồi dùng 8 giây, không dùng trong gym.`:item.kind==='ball'?'Dùng lên Pokémon hoang dã đã xỉu. Mỗi Pokémon có một lần thử bắt.':'Nguyên liệu hoặc vật phẩm nhiệm vụ. Giữ trong Pokébag để dùng khi trò chuyện với NPC.';box.append(text);
 if(['ball','potion'].includes(item.kind)){
  const use=document.createElement('button');use.textContent='Dùng '+item.name;use.disabled=item.count<1;use.onclick=()=>{world.useBagItem(item.id);save();closeBag();renderUI();};if(item.kind!=='ball')box.append(use);
  const slots=document.createElement('div');slots.className='assignSlots';for(let i=0;i<5;i++){const button=document.createElement('button');button.textContent='Gán ô '+(i+1);button.disabled=item.count<1;button.onclick=()=>{world.assignQuickItem(i,item.id);save();renderBagWidgets();};slots.append(button);}box.append(slots);
 }
}
$('bagFilter').onchange=()=>{bagSignature='';renderBagWidgets();};
function renderBagWidgets(){
 if(world.initializeBag())save();const state=world.itemsState();
 quickButtons.forEach((b,i)=>{const id=state.quickSlots[i],item=D.itemCatalog[id],icon=b.querySelector('.quickIcon');if(b.dataset.item!==String(id)){icon.innerHTML=item?itemIcon(item):'+';b.dataset.item=String(id);}const count=id?world.itemCount(id):0;b.querySelector('.quickCount').textContent=id?count:'';b.classList.toggle('depleted',!!id&&!count);b.title=item?item.name+' · giữ để đổi':'Gán vật phẩm';const cd=item?.kind==='potion'?Math.max(0,world.potionReadyAt-world.clock):0,overlay=b.querySelector('.quickCooldown');overlay.hidden=cd<=0;overlay.textContent=Math.ceil(cd/1000);});
 if(!$('bagDialog').open)return;
 const entries=world.bagEntries(),sig=JSON.stringify(entries.map(i=>[i.id,i.count]))+JSON.stringify(state.quickSlots)+$('bagFilter').value;if(sig===bagSignature)return;bagSignature=sig;
 $('bagGrid').replaceChildren();for(const item of entries.filter(i=>$('bagFilter').value==='all'||($('bagFilter').value==='usable'?i.kind!=='material':i.kind==='material'))){const b=document.createElement('button');b.className='bagItem';b.dataset.item=item.id;b.setAttribute('aria-label',item.name+' × '+item.count);b.innerHTML=itemIcon(item)+`<strong>${item.count}</strong><small>${escape(item.name)}</small>`;b.onclick=()=>{selectedBagItem=item.id;renderBagDetail();};$('bagGrid').append(b);}renderBagDetail();
}
const bagHUD=renderCompactHUD;renderCompactHUD=function(){bagHUD();renderBagWidgets();};
const supplyOpenNpc=openNpc;openNpc=function(id){const ok=supplyOpenNpc(id),npc=world.npcs.find(n=>n.id===id);if(ok&&npc?.role==='shop'){const b=document.createElement('button');b.textContent='Mua Potion — 5 xu';b.disabled=world.coins<5;b.onclick=()=>{world.buySupply(2274,1,id);save();renderUI();openNpc(id);};$('npcActions').append(b);}return ok;};
