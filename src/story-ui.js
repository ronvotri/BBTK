let originalSession=null;
const basicOpenNpc=openNpc;
openNpc=function(id){
 const npc=world.npcs.find(n=>n.id===id);if(!npc||!world.canTalk(id))return false;
 if(npc.script==='heal.lua'&&npc.role==='original')npc.role='heal';
 const ok=basicOpenNpc(id);if(!ok)return false;
 if(npc.role==='original'){showOriginalDialogue(npc);return true;}

 return true;
};
async function showOriginalDialogue(npc){
 $('npcRole').textContent='Hành trình BBTK · '+npc.name;
 $('npcText').replaceChildren();$('npcActions').replaceChildren();
 const history=document.createElement('div');history.id='originalConversation';$('npcText').append(history);

 const choices=document.createElement('div');choices.className='dialogueChoices';$('npcActions').append(choices);
 if(!npc.script||['direction.lua','default.lua'].includes(npc.script)){history.textContent='Pokémon đang ở bên người huấn luyện của mình.';$('npcActions').replaceChildren();return;}
 try{originalSession=new BBTKStory.Session(world,npc);}catch(error){history.textContent='Chưa mở được hội thoại gốc cho nhân vật này.';console.warn(npc.script,error.message);return;}
 const source=D.originalScripts[npc.script]||'',ronny=npc.script==='ronny.lua',shirye=npc.script==='champion booster.lua';
 const words=ronny?['offer','mega ball','sex','pokemon','yes','no','bye']:shirye?['tell more','yes','no','bye']:npc.script==='hugh.lua'?[]:npc.script==='lock ball.lua'?['lock','bye']:['help','yes','no','bye',...Array.from(source.matchAll(/msgcontains\(\s*(?:msg|string\.lower\(\s*msg\s*\))\s*,\s*['"]([^'"]+)['"]/g),m=>m[1])];
 const send=async text=>{
  for(const button of $('npcActions').querySelectorAll('button'))button.disabled=true;
  const result=await originalSession.say(text);if(!result.ok)console.warn('NPC '+npc.script+': '+result.error);
  const speech=document.createElement('p');speech.textContent=result.messages.join('\n\n')||'Nhân vật đang chờ câu trả lời khác.';history.replaceChildren(speech);
for(const button of $('npcActions').querySelectorAll('button'))button.disabled=false;save();renderUI();
  if(world.gymBattle){closeNpc();world.message('Trận đấu bắt đầu. Hãy chọn chiêu hoặc đổi Pokémon trong menu.');}
 };
 for(const word of [...new Set(words)].filter(w=>w!=='hi').slice(0,18)){const button=document.createElement('button');button.type='button';button.textContent={'buy coin':'Mua Casino Coin','sell coin':'Bán Casino Coin',prize:'Đổi phần thưởng',porygon:'Porygon',dratini:'Dratini',lock:'Khóa Pokéball',change:npc.script==='suny.lua'?'Đổi biệt danh':'Đổi',help:'Hỏi nhiệm vụ',offer:'Hỏi cửa hàng',yes:'Đồng ý',no:'Từ chối',bye:'Tạm biệt',battle:'Thách đấu','mega ball':'Mua Mega Ball · 1 kim cương/quả',sex:'Đổi giới tính · 5 kim cương',pokemon:ronny?'Thuê Pokémon (chưa mở)':'Pokémon','tell more':shirye?'Nâng cấp Champion · 800.000 xu':'Tìm hiểu thêm'}[word]||word;button.onclick=()=>send(word);choices.append(button);}

 const options=new Set(Array.from(source.matchAll(/\[(['"])([^'"\n]{2,40})\1\]\s*=/g),m=>m[2]).filter(w=>!['m1','m2','Max','cost','name'].includes(w)));
 for(const match of source.matchAll(/name\s*=\s*\{([^}]+)\}/g)){const alias=[...match[1].matchAll(/(['"])(.*?)\1/g)][0]?.[2];if(alias)options.add(alias);}
 if(npc.script==='videl.lua')for(let i=1;i<=Math.min(10,world.form().moves.length);i++)options.add('move '+i);
 if(npc.script==='hugh.lua'){
  const row=document.createElement('div');row.className='npcParameter npcLootTrade';const select=document.createElement('select');select.setAttribute('aria-label','Nguyên liệu bán cho Hugh');for(const offer of D.sourceNpcRewards.hughOffers){const option=document.createElement('option');option.value=offer.id;option.textContent=(D.itemCatalog[offer.id]?.name||offer.alias)+' · '+offer.price+' xu';select.append(option);}
  const quantity=document.createElement('input');quantity.type='number';quantity.min='1';quantity.max='999999';quantity.value='1';quantity.setAttribute('aria-label','Số lượng bán cho Hugh');const button=document.createElement('button');button.textContent='Bán';const all=document.createElement('button');all.textContent='Bán hết';all.setAttribute('aria-label','Bán tất cả loại này');all.title='Bán tất cả loại nguyên liệu đang chọn';const preview=document.createElement('div');preview.className='npcOfferPreview';
  const offer=()=>D.sourceNpcRewards.hughOffers.find(o=>o.id===Number(select.value)),paint=()=>{const o=offer(),item=D.itemCatalog[o.id];preview.innerHTML=itemIcon(item)+'<span>'+escape(item.name)+' · Có '+world.itemCount(o.id)+'</span>';};select.onchange=paint;paint();button.onclick=async()=>{const n=Number(quantity.value),o=offer();if(!Number.isSafeInteger(n)||n<1||n>999999)return;await send('sell '+n+' '+o.alias);paint();};all.onclick=async()=>{await send('sell all '+offer().alias);paint();};row.append(select,quantity,button,all);choices.append(row,preview);
 }
 if(options.size&&!ronny&&!shirye&&npc.script!=='hugh.lua'){const row=document.createElement('div');row.className='npcParameter';const select=document.createElement('select');select.setAttribute('aria-label','Chọn dịch vụ hoặc vật phẩm');for(const value of options){if(npc.script==='bill.lua'&&value==='leaf')continue;const o=document.createElement('option');o.value=value;o.textContent=value;if(npc.script==='bill.lua'){o.textContent=TYPE[value]||value;o.disabled=!D.sourceProBox.order.some(row=>row.type===value);if(o.disabled)o.textContent+=' · Chưa có Pokémon phù hợp';}select.append(o);}const choose=document.createElement('button');choose.textContent='Chọn';choose.onclick=()=>send(npc.script==='rikando.lua'?'buy '+select.value:select.value);row.append(select,choose);choices.append(row);if(npc.script==='rikando.lua'){const preview=document.createElement('div');preview.className='npcOfferPreview';const offers=new Map([...source.matchAll(/\[(\d+)\]\s*=\s*\{cost\s*=\s*5,\s*name\s*=\s*\{([^}]+)\}/g)].map(m=>[[...m[2].matchAll(/['"]([^'"]+)['"]/g)][0]?.[1],Number(m[1])]));const paint=()=>{const item=D.itemCatalog[offers.get(select.value)];preview.replaceChildren();if(item){const icon=document.createElement('span');icon.innerHTML=itemIcon(item);const text=document.createElement('span');text.textContent=item.name+' · 5 kim cương · '+item.capacity+' ô';preview.append(icon,text);}};select.onchange=paint;paint();choices.append(preview);}}
 if(!shirye&&npc.script!=='hugh.lua'&&/isNumber|tonumber\(msg\)/.test(source)){const row=document.createElement('div');row.className='npcParameter';const input=document.createElement('input');input.type='number';input.min='1';input.max=ronny?'100':npc.script==='lock ball.lua'?'30':npc.script==='casino.lua'?'999999':'99';input.value='1';input.setAttribute('aria-label',npc.script==='lock ball.lua'?'Số ngày khóa':'Số lượng');const submit=document.createElement('button');submit.textContent=npc.script==='lock ball.lua'?'Xác nhận thời hạn':'Gửi số lượng';submit.onclick=()=>{const n=Number(input.value);if(Number.isInteger(n)&&n>=1&&n<=Number(input.max))send(String(n));};row.append(input,submit);choices.append(row);}
 if(['suny.lua','videl.lua'].includes(npc.script)){const row=document.createElement('div');row.className='npcParameter';const input=document.createElement('input');input.maxLength=20;input.minLength=4;input.placeholder='Biệt danh mới';input.setAttribute('aria-label','Biệt danh');const submit=document.createElement('button');submit.textContent='Xác nhận tên';submit.onclick=()=>{const name=input.value.trim();if(name.length>=4&&name.length<=20)send(name);};row.append(input,submit);choices.append(row);}
 await send('hi');
}
const compactHUD=renderCompactHUD;
renderCompactHUD=function(){
 compactHUD();
 $('bagInfo').textContent=`${world.balls} Pokéball · ${world.coins} xu`;
 if(mobileMenuOpen&&currentPanel==='journey'){
  const state=$('originalProgress')||document.createElement('p');state.id='originalProgress';state.className='storyProgress';state.textContent=D.content?'Tiếp tục nghiên cứu cùng Eltie và Shiko, thử sức với các thủ lĩnh và khám phá những vùng đất mới.':'Tiến trình gốc: '+(D.originalQuests||[]).flatMap(q=>q.missions.map(m=>m.name+' ['+world.storageValue(Number(m.storageid))+']')).join(' · ');$('worldJournal').append(state);
  if(D.content)$('originalMissing')?.remove();else{const missing=$('originalMissing')||document.createElement('p');missing.id='originalMissing';missing.className='muted';missing.textContent='Các thử thách mở theo tiến trình nhiệm vụ.';$('worldJournal').append(missing);}
 }
};
