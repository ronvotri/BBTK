let pickerSlot=0,selectedBagItem=2147,bagSignature='';
 // Do not infer fresh character status from missing fields in imported save1.
 let freshBagWorld=null;
 try{if(saved===null&&localStorage.getItem(STORAGE)===null)freshBagWorld=world;}catch{}
// All five owner-supplied tool sprites normalized to 32x32 transparent PNG with nearest-neighbor.
const fieldToolDisplayIcons=Object.freeze({"2120":"data:image/png;base64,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","13088":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABpUlEQVR42u2Vv04CQRDGv93Q0Bg6oxgGaMXE2J5PABWW0NJI6xMYfIyLpY2JFgqViY3XosaQWJGbRLHWArpbCzgEXI77h4aEaS6Zm5n95rczd8Da1rYKRkSKiNQyaku/gTVjKORfunefjUoudhK+CTCzMC0HNUP+PYnJA+MmIYMmzJKIKiQRJomZhQlSpV2JrZQDE6SYWSyFAJG+ODOLZsdB7wuR5kJGwcfMovUC9D7Dr6kI070urrgHbG9ImJYDN2dS0Lw6iTgmmZlFC6SKhSEJE8ODa4YE4OA1dQQ0r7TNiKjd/yJRkHjuZ8e+g6SNzZQD09JTkHF/M4T6Ofjm/B7tQSb4DHh1794rMwvdHRORSufz2E/a45ynQRbv3a6WQCIoYtu28Vg9RBmYEumKHvnUO4B0Po9FQ+ibABGpa2NnKq5svUEnYnYDvAQEmoH+2SUuPjoAgHbldOFmYEQh1DdCl0BE6qHbU+btncpk9e91vnoxpxqVEP+NeQXnFfLyH5dyqlo/CSfCT9KiGCLSChBhaMwOnteQzVvhwAL8iFnb2lbSvgGNaPKvEJGyhAAAAABJRU5ErkJggg==","13089":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABoUlEQVR42u2WP08CQRDF3xIKlQYpjApmzNrYwtlhIZR2QicfwVK/gNHOUIGVtlaa0ICVMRbYiR2x8sImCpVAhVqNDSDgwf2Rg4ZXbS6zM7/M3L05YKaZpixhFkBE3DkrpcS4ATxmxTtFtYjWBzMR9RYkIt7Mh3liEEaF3IDw2AlWSonPgzqklO6Owyw5EXEsFnNvHFYSExGXy2UmovGDWE1IRHxylumCTBzANQi7iYwgOqMxG5EwMyA7EFJKAICu6whKiTmtieoOoN3GUSzcGDqp10lnjBK1n/H8eQDBtET9sIlA2o9VNFFbuP+/DxARVyoV5KKhkSNaffg9X2Sz+Cr57S+jwREQEeeiob6Yvcc3w04QEa9sSIjdBgCg9fINn76Ed71iGG+5A63Ta1xFPgAAz/vHI92y9qqjmmlAFBbh05cBeOxv0sE2ExEX9Spf5u/YqlF1d8f6Go/lU+z9pKxCxI/CnEoknXmElZ1gJUcqkRwK4YHLUkqJYukJLIBtbesPtNfsshNTGuYRwbZRje19cJJn8J5wCuHGD+pMM01FP/zo5XUylzeqAAAAAElFTkSuQmCC","13090":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABjklEQVR42u1VsUrDUBQ9L3R3taRwbbZ2TDcrYj9BdGpH/QO/QHAV/ADND2jp0m5qBkEXSTfd0kSodRJcxCnXoT7Q0CQvaaIgOVMCLznnnXveeUCJEn8MkbSAiFg++74v8hagJZFL0pbZ+iGmcITJiIhfXfCviIgiISIWB6PiRcQREBGvdzq5iaik/eArE6wbBgBwEcFMdCHsxDJuiDQiwrslIukEpq6b6ZiKtK7kLUJkGY2qCJUSq+SRl+/BlOEEgN39PQDAy+wNGF0sDGwlbSijdiJFDKwnOI+A1d/C3bWNtaaJanUlWxVLYmm7ynwleb1hYnhmw3twEGTJQNKO477TDQP1holO8wRAAKu/ianrLfyXUA1aGlFy3TwPAQANt7YtliogImJmZqfbVioeObqkotJURQ3aNYx7GwCAQbuW2JTSJd0wMLb9yPWa6mzfj85x/LE6D1r3UPl4Tl0X3kTEilAewc3kmU+Hl6m7n4j4/kpwb2ebM4mQ78tcPFHXuFARkdeVm/Volyjxv/EJVm3tJwCcbFwAAAAASUVORK5CYII=","13091":"data:image/png;base64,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"});
function fieldToolDisplayIcon(id){return fieldToolDisplayIcons[Number(id)]||null;}
function itemIcon(item){const src=fieldToolDisplayIcon(item.id)||item.src;return src?`<img src="${src}" alt="">`:'<span class="itemFallback">'+menuEmblem(Number(item.id)===65001?'bait':'box')+'</span>';}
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
let sourceLookItems;
function sourceLookItem(id){
 if(!sourceLookItems){
  const lua=world.data.content?.scripts?.['creaturescripts/scripts/look.lua'];
  if(!lua)return;
  sourceLookItems=new Map();
  for(const [,key,cost,description] of lua.matchAll(/\[(\d+)\] = \{cost = (\d+)(?:, des = "([^"]+)")?\}/g)){
   sourceLookItems.set(Number(key),{cost:Number(cost),description});
  }
 }
 return sourceLookItems.get(id);
}
function renderBagDetail(){
 const item=world.bagEntries().find(i=>i.id===selectedBagItem),box=$('bagDetail');box.replaceChildren();if(!item){box.innerHTML='<div class="bagEmptyDetail"><span>◇</span><p>Chọn một vật phẩm trong túi</p></div>';return;}
 const head=document.createElement('div');head.className='itemDetailHead';head.innerHTML=itemIcon(item)+`<div><small class="itemKind">${item.kind==='ball'?'POKÉBALL':item.kind==='potion'?'HỒI PHỤC':item.kind==='bag'?'TÚI TRANG BỊ':world.isQuickTool(item.id)?'CÔNG CỤ':'NGUYÊN LIỆU'}</small><b>${escape(item.name)}</b><p>Số lượng: ${item.count}</p></div>`;box.append(head);
 const look=sourceLookItem(item.id);
 if(look){
  const price=document.createElement('small');price.className='itemLookPrice';
  price.textContent='Giá tham khảo · '+(look.cost*item.count).toLocaleString('vi-VN')+' xu';
  head.lastElementChild.append(price);
 }
 const text=document.createElement('p');text.className='itemDescription';text.textContent=item.kind==='potion'?`Hồi ${item.heal}% HP cho Pokémon đang ra sân. Hồi dùng 8 giây; không dùng trong gym.`:item.kind==='ball'?'Dùng lên Pokémon hoang dã đã xỉu. Mỗi Pokémon có một lần thử bắt.':'Nguyên liệu hoặc vật phẩm nhiệm vụ. Giữ lại để giao cho NPC khi cần.';if(look?.description)text.textContent=look.description.replace('đặt biệt','đặc biệt');box.append(text);
 if(item.legacyClientItem)text.textContent=item.placeholder?'Ô trang bị trống của client gốc. Giữ nguyên số lượng khi nhập save.':'Vật phẩm từ client gốc. Các thao tác Pokédex, bản đồ, huy hiệu và lệnh Pokémon đã có trên giao diện; vật phẩm này được giữ nguyên để tương thích save.';
 const bound=world.boundBall?.(item.id);if(bound){const note=document.createElement('p');note.className='itemDescription';note.dataset.boundBall='true';note.textContent=bound.count+' quả có dấu sở hữu · Pokémon bắt bằng những quả này không thể bán.';box.append(note);}
 const worth=world.sourceMoneyWorth(item.id);
 if(worth){
  const total=worth*item.count,major=Math.floor(total/100),minor=total%100;
  head.querySelector('.itemKind').textContent='TIỀN GỐC';
  text.textContent='Giá trị: '+major.toLocaleString('vi-VN')+' dollars'+(minor?' · '+minor+' cents':'')+'. Đổi vào ví để mua bán; phần lẻ được giữ chính xác.';
  const use=document.createElement('button');use.type='button';use.id='redeemSourceMoney';use.className='useBagItem';use.textContent='Đổi vào ví';use.disabled=world.walletMinor()+worth>99999999;use.onclick=()=>{if(world.redeemSourceMoney(item.id)){save();bagSignature='';renderBagWidgets();renderUI();}};box.append(use);
 }
 if(item.id===65002){head.querySelector('.itemKind').textContent='CASINO';text.textContent='Xu riêng của Casino, mua và bán theo luật NPC Casino. Không phải TD.';}
 if(item.id===65003){
  head.querySelector('.itemKind').textContent='TIỀN CŨ';
  text.textContent='Bản cũ dùng chung ID 2157 cho TD và Casino Coin. Chọn đúng loại tiền ban đầu; không tự quy đổi hoặc nhân số lượng.';
  const row=document.createElement('div');row.className='itemTargetRow';const count=document.createElement('input');count.type='number';count.min='1';count.max=String(item.count);count.step='1';count.value=String(item.count);count.setAttribute('aria-label','Số lượng tiền cũ cần phân loại');row.append(count);box.append(row);
  for(const [kind,label] of [['td','Xác nhận là TD'],['casino','Xác nhận là Casino Coin']]){const b=document.createElement('button');b.type='button';b.dataset.classifyCash=kind;b.textContent=label;b.onclick=()=>{const n=Number(count.value);if(world.classifyLegacyCash(kind,n)){save();bagSignature='';renderBagWidgets();renderUI();}else world.message('Không thể phân loại số lượng này; tiền cũ vẫn được giữ.');};box.append(b);}
 }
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
 if(world.initializeBag()||starterGranted)save();const state=world.itemsState(),bag=world.bagEquipment();$('bagCurrency').textContent=world.walletDisplay();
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
