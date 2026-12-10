let pickerSlot=0,selectedBagItem=2147,bagSignature='';
 // Do not infer fresh character status from missing fields in imported save1.
 let freshBagWorld=null;
 try{if(saved===null&&localStorage.getItem(STORAGE)===null)freshBagWorld=world;}catch{}
// Authentic offline Pokemon item sprites from PokeAPI/sprites (30x30 transparent PNG).
// Master Rod is a BBTK tier; uses the official generic Fishing Rod sprite.
const fieldToolDisplayIcons=Object.freeze({"2120":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAB4AAAAeBAMAAADJHrORAAAAA3NCSVQFBQUYJt5DAAAAElBMVEX///8xMTFjSgiUeynexXO9pVJStHamAAAAAXRSTlMAQObYZgAAAINJREFUeNrFjtERgzAIhqsTBNB3iw7QUDOAMoGX/XcpUfRyDmC/F+7LT4DXX2gAoFYUkeoBo+WCVxxJjWVwb0mRGefo/l73BNUbaAyljHM4vq/frRRSd5FkC/o0Hd5J5myw5xT6zMY5v/s0qeRb8PGL3W8M53m+54IUarWGW0cL5s/wA7OWENo2a6kbAAAAAElFTkSuQmCC","13088":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAB4AAAAeCAMAAAAM7l6QAAAAA3NCSVQFBQUYJt5DAAAAQlBMVEX///8xMTGEWiFCQkJCQkIxMTGEWiFSWlpSWlprSiFrSiE6QkI6QkJaa3MAc7X////OWjrF3ubF3uZzQhCctb3v3gAUxxnPAAAAEnRSTlMA////AAAA/wD/AP8A/wD//wC6cQDuAAAAsklEQVR42tXQ0Q6CMAwF0N1ikdKBiPr/v2o7WNIlzmdtFsbljPuw9AcDGi7cVy7e5xF0nXrMSO5fmM2Haeq1uwtp/qycDkf9lCMb2pqjr1EbV11Kbrk6iNyjsunpqiqkgSu6G8tLCUGPDbbADBURxbo2jNsG/9nqYfVjy9hs4C+cUVo4MGN/bE+U5P1kHi/ljt3Vg7uYp9ZdT86QxWN1r4w3NCOwZcCjP6pHtiknfP+NeQPyzAUQmdNsNAAAAABJRU5ErkJggg==","13089":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAB4AAAAeCAMAAAAM7l6QAAAAA3NCSVQFBQUYJt5DAAAAY1BMVEX///9aUlIxMTFSUlJCQkJCQkJSUlIptTExMTFSWlpSWloptTHW1tY6QkKEjJTW1taEjJRCczE6QkJaa3MAc7XOWjr////F3uZzjCmctb3OWjrF3uZaUlKctb1CczE6jDExYylWiPXSAAAAH3RSTlMA/////wAA/wD/AAD///8AAP8A/wD//////wAAAAAAsnhyygAAAMZJREFUeNrNz+sOgyAMBWA8w1Gd3cTpLs7L3v8pVyQOXMZ/T2gIfGkoav/JcNA5pRSyTNIhdYQpyjTTCbpIqnddlgkWz1Hxuf7HRLT4ucJ622y7nV9ibwOvXi/OzFc5/PLiWoOtseIxE6C8GzZsLTeb0XDrvMOyqdgisKtO4r8Anuc3o2ljvj+6p2NFE8DMUyscu6gLUQMYyB4x9UDvXQA2g3Bweg39SMEz8YjFR1Jfnpyr4OTecuxdDeCICeuIwSMWkqg95QOGswiLVv/7xgAAAABJRU5ErkJggg==","13090":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAB4AAAAeCAMAAAAM7l6QAAAAA3NCSVQFBQUYJt5DAAAARVBMVEX///8xMTFaUlJSUlJCQkJCQkJSUlLv3gAAc7UxMTEAc7U6QkI6QkLOvQCclABzhIRaa3P////OWjrF3uactb2clADOvQCgVc4iAAAAF3RSTlMA/////wAA//8AAP8A//////////8AAJ82dpIAAACiSURBVHjazc7bEoMgDATQrNXaEAVrL///qV2HhpFa3t2ZPIQDCXL6oMOlH7SlW430psoVt35osyqM3mB62FzbPtHx15nsBj+bpMrBQ9PNFja/7I6U6DWW/82Rj5MdMDuiLaMl1OiqCltiNITgurujoi/AzIS81/v63c71DMfsGCsDXwAbUfOjW5+Q4jPdOXtWnz93kOIsFKXLG1Z6OFUOOXM+Qq4FtE1iGUgAAAAASUVORK5CYII=","13091":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAB4AAAAeBAMAAADJHrORAAAAJ1BMVEUxMTExMTE6QkJKY71SUlJzc3N7lP+cOiGctb293ubFWjrv3jH///97WjXPAAAAAXRSTlMAQObYZgAAAJlJREFUGNOtkLENwlAQQ5838BeJRIA1oA+IDVggTRago4OGBZCgDRVKF4kBKQJRjhbcWXr2nQy/KzlYqQve5GNAEABBAASoDHmYpxGQjHZflfk4IaPnuLKLQJoZ1QOQkNGqGiyANu8TAhmK07r6vLNo0O267xuM2tYUh3vfYHR5mOzcTGr3fHFE26m1LAEhGZIgK+N8ikP+Qy9vhxQXgL5RLAAAAABJRU5ErkJggg=="});
function fieldToolDisplayIcon(id){return fieldToolDisplayIcons[Number(id)]||null;}
function itemIcon(item){const src=fieldToolDisplayIcon(item.id)||item.src;return src?`<img src="${src}" alt="">`:'<span class="itemFallback">◆</span>';}
function closeItemPicker(){$('itemPicker').close();syncOverlayPause();}
function openItemPicker(slot){
 pickerSlot=slot;armedBallSlot=null;closeBag();closeMobileMenu();if($('dex').open)closeDex();if($('npcDialog').open)closeNpc();
 $('pickerItems').replaceChildren();for(const item of world.bagEntries().filter(i=>world.quickItemAllowed(i.id)&&i.count>0)){
  const button=document.createElement('button');button.className='pickerItem';button.innerHTML=itemIcon(item)+`<span>${escape(item.name)}<small>× ${item.count}</small></span>`;button.onclick=()=>{world.assignQuickItem(slot,item.id);save();closeItemPicker();renderBagWidgets();};$('pickerItems').append(button);
 }
 if(!$('pickerItems').childElementCount)$('pickerItems').textContent='Chưa có vật phẩm dùng nhanh. Mua potion hoặc Pokéball ở Mark.';
 $('itemPicker').showModal();syncOverlayPause();
}
$('closeItemPicker').onclick=closeItemPicker;$('itemPicker').addEventListener('cancel',e=>{e.preventDefault();closeItemPicker();});
$('clearQuickItem').onclick=()=>{world.assignQuickItem(pickerSlot,null);save();closeItemPicker();renderBagWidgets();};
// The same field action from bag, Other menu, touch/keyboard and controller.
 // Rod activation starts auto-water/reaction flow, or reels the active cast.
 function useQuickFieldTool(id,options={}){
  if(!world.isQuickTool(id)||world.itemCount(id)<1||world.gymBattle||world.travelState?.()||world.travelling)return false;
  if(world.fishingSession){if(Number(id)===world.fishingSession.rod)return world.reelFishing();world.cancelFishing('Đã đổi công cụ.');}
  disarmOtherOrder();armedBallSlot=null;world.fishingRod=null;world.placingFurniture=null;
  if(Number(id)===2120){armOtherOrder('rope');return true;}
  return world.startFishing(Number(id),options);
 }
 function activateQuickSlot(slot){if(paused)return;const id=world.itemsState().quickSlots[slot];if(!id)openItemPicker(slot);else if(D.itemCatalog[id]?.kind==='ball')armBall(slot);else{if(world.isQuickTool(id))useQuickFieldTool(id);else world.useQuickItem(slot);save();renderUI();}}
const quickButtons=[];
for(let slot=0;slot<BBTKCore.QUICK_SLOTS;slot++){
 const b=document.createElement('button');b.className='quickItem';b.dataset.slot=slot;b.setAttribute('aria-label','Ô vật phẩm '+(slot+1));b.innerHTML='<span class="quickIcon">+</span><small class="quickCount"></small><span class="quickCooldown" hidden></span>';
 let timer=null,held=false;b.addEventListener('pointerdown',()=>{held=false;timer=setTimeout(()=>{held=true;openItemPicker(slot);},550);});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>clearTimeout(timer));
 b.addEventListener('contextmenu',e=>{e.preventDefault();openItemPicker(slot);});b.onclick=()=>{if(held){held=false;return;}activateQuickSlot(slot);};$('quickItems').append(b);quickButtons.push(b);
}
function renderBagDetail(){
 const item=world.bagEntries().find(i=>i.id===selectedBagItem),box=$('bagDetail');box.replaceChildren();if(!item){box.innerHTML='<div class="bagEmptyDetail"><span>◇</span><p>Chọn một vật phẩm trong túi</p></div>';return;}
 const head=document.createElement('div');head.className='itemDetailHead';head.innerHTML=itemIcon(item)+`<div><small class="itemKind">${item.kind==='ball'?'POKÉBALL':item.kind==='potion'?'HỒI PHỤC':item.kind==='bag'?'TÚI TRANG BỊ':world.isQuickTool(item.id)?'CÔNG CỤ':'NGUYÊN LIỆU'}</small><b>${escape(item.name)}</b><p>Số lượng: ${item.count}</p></div>`;box.append(head);
 const text=document.createElement('p');text.className='itemDescription';text.textContent=item.kind==='potion'?`Hồi ${item.heal}% HP cho Pokémon đang ra sân. Hồi dùng 8 giây; không dùng trong gym.`:item.kind==='ball'?'Dùng lên Pokémon hoang dã đã xỉu. Mỗi Pokémon có một lần thử bắt.':'Nguyên liệu hoặc vật phẩm nhiệm vụ. Giữ lại để giao cho NPC khi cần.';box.append(text);
 if(item.legacyClientItem)text.textContent=item.placeholder?'Ô trang bị trống của client gốc. Giữ nguyên số lượng khi nhập save.':'Vật phẩm từ client gốc. Các thao tác Pokédex, bản đồ, huy hiệu và lệnh Pokémon đã có trên giao diện; vật phẩm này được giữ nguyên để tương thích save.';
 const bound=world.boundBall?.(item.id);if(bound){const note=document.createElement('p');note.className='itemDescription';note.dataset.boundBall='true';note.textContent=bound.count+' quả có dấu sở hữu · Pokémon bắt bằng những quả này không thể bán.';box.append(note);}
 if(world.quickItemAllowed(item.id)){
  if(item.kind==='potion'){const use=document.createElement('button');use.className='useBagItem';use.textContent='Dùng '+item.name;use.disabled=item.count<1;use.onclick=()=>{world.useBagItem(item.id);save();closeBag();renderUI();};box.append(use);}
  const caption=document.createElement('p');caption.className='bagAssignCaption';caption.textContent='Đưa vào ô dùng nhanh';box.append(caption);
  const slots=document.createElement('div');slots.className='assignSlots';for(let i=0;i<BBTKCore.QUICK_SLOTS;i++){const button=document.createElement('button');button.textContent=i+1;button.setAttribute('aria-label','Gán ô '+(i+1));button.classList.toggle('assigned',world.itemsState().quickSlots[i]===item.id);button.disabled=item.count<1;button.onclick=()=>{world.assignQuickItem(i,item.id);save();bagSignature='';renderBagWidgets();};slots.append(button);}box.append(slots);
 }
 box.scrollTop=0;
}
$('bagFilter').onchange=()=>{bagSignature='';renderBagWidgets();};
for(const button of document.querySelectorAll('[data-bag-filter]'))button.onclick=()=>{$('bagFilter').value=button.dataset.bagFilter;bagSignature='';renderBagWidgets();};
function renderBagWidgets(){
 const starterGranted=freshBagWorld===world&&world.grantStarterBag();
 if(freshBagWorld===world)freshBagWorld=null;
 if(world.initializeBag()||starterGranted)save();const state=world.itemsState(),bag=world.bagEquipment();$('bagCurrency').innerHTML='<span aria-hidden="true">◉</span> '+world.coins.toLocaleString('vi-VN')+' xu';
 quickButtons.forEach((b,i)=>{const id=state.quickSlots[i],item=D.itemCatalog[id],icon=b.querySelector('.quickIcon');if(b.dataset.item!==String(id)){icon.innerHTML=item?itemIcon(item):'+';b.dataset.item=String(id);}const count=id?world.itemCount(id):0;b.querySelector('.quickCount').textContent=id?count:'';b.classList.toggle('depleted',!!id&&!count);b.title=item?item.name+' · giữ để đổi':'Gán vật phẩm';const cd=item?.kind==='potion'?Math.max(0,world.potionReadyAt-world.clock):0,overlay=b.querySelector('.quickCooldown');overlay.hidden=cd<=0;overlay.textContent=Math.ceil(cd/1000);});
 if(!$('bagDialog').open)return;
 const space=world.bagCapacityState();$('bagInfo').textContent=(bag?.kind==='bag'?bag.name:'Hành trang')+' · '+space.used+'/'+space.capacity+' ô'+(space.overflow?' · vượt '+space.overflow+' ô':space.free===0?' · Đầy':'');$('bagInfo').title=space.overflow?'Đồ vượt sức chứa vẫn được giữ. Hãy gửi kho, bán đồ hoặc nâng cấp túi.':space.free===0?world.bagFullMessage():'';
 const filter=$('bagFilter').value,entries=world.bagEntries().filter(i=>world.isInventoryGridItem(i.id)&&i.count>0&&(filter==='all'||i.kind===filter||filter==='potion'&&['revive','medicine'].includes(i.kind)));if(!entries.some(i=>i.id===selectedBagItem))selectedBagItem=entries[0]?.id??null;
 const sig=JSON.stringify(entries.map(i=>[i.id,i.count]))+JSON.stringify(state.quickSlots)+filter+selectedBagItem+':'+space.capacity+':'+space.used;if(sig===bagSignature)return;bagSignature=sig;
 for(const button of document.querySelectorAll('[data-bag-filter]'))button.setAttribute('aria-pressed',String(button.dataset.bagFilter===filter));
 $('bagGrid').replaceChildren();for(const item of entries){const b=document.createElement('button');b.className='bagItem';b.classList.toggle('selected',item.id===selectedBagItem);b.dataset.item=item.id;b.title=item.name;b.setAttribute('aria-label',item.name+' × '+item.count);b.innerHTML=itemIcon(item)+`<strong>${item.count}</strong>`;b.onclick=()=>{selectedBagItem=item.id;bagSignature='';renderBagWidgets();};$('bagGrid').append(b);}
 for(let i=0;i<(filter==='all'?space.free:0);i++){const empty=document.createElement('span');empty.className='emptyBagSlot';empty.setAttribute('aria-hidden','true');$('bagGrid').append(empty);}renderBagDetail();
}
const bagHUD=renderCompactHUD;renderCompactHUD=function(){bagHUD();renderBagWidgets();};
const supplyOpenNpc=openNpc;openNpc=function(id){const ok=supplyOpenNpc(id),npc=world.npcs.find(n=>n.id===id);if(ok&&npc?.role==='shop'){const b=document.createElement('button');b.textContent='Mua Potion — 5 xu';b.disabled=world.coins<5;b.onclick=()=>{world.buySupply(2274,1,id);save();renderUI();openNpc(id);};$('npcActions').append(b);}return ok;};
