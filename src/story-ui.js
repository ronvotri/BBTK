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
 if(!npc.script||['direction.lua','default.lua'].includes(npc.script)){history.textContent=npc.dialogue?.filter(t=>typeof t==='string'&&t.trim()).join('\n\n')||'NPC này chưa có hội thoại gốc được hỗ trợ.';$('npcActions').replaceChildren();return;}
 try{originalSession=new BBTKStory.Session(world,npc);}catch(error){history.textContent='Chưa mở được hội thoại gốc cho nhân vật này.';console.warn(npc.script,error.message);return;}
 const source=BBTKStory.npcDialogueSource(world,npc)||'',ronny=npc.script==='ronny.lua',shirye=npc.script==='champion booster.lua';
 // Original Ly Ly greeting unlocks the storage-gated ferry destination.
 if(npc.script==='ly ly.lua'||npc.script==='roa.lua'){
  const session=originalSession,owner=world;
  const valid=()=>world===owner&&originalSession===session&&activeNpc===npc.id&&history.isConnected;
  const greet=await session.say('hi');
  if(!valid())return;
  history.textContent=greet.messages.join('\n');
  if(!greet.ok)return;
  if(npc.script==='ly ly.lua'){
   if(world.storageValue(99998)>=1){
    const hint=document.createElement('p');hint.textContent='Đã mở tuyến Soul Town. Gặp Reed ở bến thuyền để đi với giá 200 xu.';
    history.append(hint);save();
   }
   return;
  }
  $('npcRole').textContent='Bến thuyền · 200 xu mỗi chuyến';
  let busy=false;
  for(const [,key,gate,id] of source.matchAll(/\['([^']+)'\]\s*=\s*\{pos\s*=\s*\{[^}]+\},\s*(itemid|storage)\s*=\s*(\d+)/g)){
   const b=document.createElement('button'),label=key.replace(/\b[a-z]/g,c=>c.toUpperCase());
   b.type='button';b.dataset.ferry=key;
   const unlocked=()=>gate==='storage'?world.storageValue(Number(id))>=1:world.itemCount(Number(id))>0;
   const need=gate==='storage'?'Gặp Violet trước':'Cần '+(D.itemCatalog[id]?.name||D.content.itemMetadata[id]?.name||id);
   b.textContent=label+' · '+(unlocked()?'200 xu':need);
   b.onclick=async()=>{
    if(busy||!valid())return;
    if(!unlocked()){history.textContent=need;return;}
    if(world.distance(world.player,npc)>2){history.textContent='Đến gần người lái đò hơn để lên thuyền.';return;}
    if(world.coins<200){history.textContent='Bạn cần 200 xu để đi thuyền.';return;}
    busy=true;
    const reply=await session.say(key);
    busy=false;
    if(world!==owner)return;
    if(reply.ok&&session.pendingTravel){
     motion.clear();save();if(valid())closeNpc();renderUI();world.message('Đã đến '+label+' · −200 xu.');
    }else if(valid())history.textContent=reply.messages.join('\n');
   };
   choices.append(b);
  }
  return;
 }
 if(npc.script==='time maker.lua'){
  const owner=world,session=originalSession;
  const valid=()=>owner===world&&session===originalSession&&history.isConnected&&activeNpc===npc.id;
  const levels=[...source.matchAll(/getPlayerSkillLevel\(cid,\s*6\)\s*>=\s*(\d+)/g)].map(m=>Number(m[1]));
  const rewards=[...source.matchAll(/type\s*=\s*'([^']+)',\s*itemid\s*=\s*(\d+),\s*count\s*=\s*(\d+)/g)];
  const points=()=>Math.max(0,Number(world.storageValue(60010))||0);
  const fmt=n=>n.toLocaleString('vi-VN');
  let busy=false;
  function choice(key,label,run,disabled=false){
   const b=document.createElement('button');b.type='button';b.dataset.arenaService=key;
   b.textContent=label;b.disabled=disabled;
   b.onclick=()=>{if(valid()&&!busy)run();};choices.append(b);return b;
  }
  async function command(...words){
   busy=true;
   try{
    for(const word of words){
     if(!valid())return;
     const reply=await session.say(word);
     if(!valid())return;
     history.textContent=reply.messages.join('\n');
     if(!reply.ok){choices.replaceChildren();return;}
    }
    if(words.length>1){save();renderUI();}
    if(valid())menu();
   }finally{busy=false;}
  }
  function menu(){
   choices.replaceChildren();
   const level=world.storyState().coliseumLevel||0,rank=Math.max(0,Number(world.storageValue(50014))||0);
   $('npcRole').textContent='Đấu trường thời gian · Cấp '+level+' · '+fmt(points())+' điểm';
   if(rewards[rank]&&levels[rank]){
    const [,title,id,count]=rewards[rank];
    const label=count+' × '+(Number(id)===2157?'TD':D.itemCatalog[id].name);
    choice('reward','Cấp '+levels[rank]+' · '+title+' · '+label,()=>command('help','yes'),level<levels[rank]);
   }
   choice('exchange','Đổi điểm · 5.000 điểm / kim cương',()=>{
    choices.replaceChildren();
    const max=Math.min(Math.floor(points()/5000),999999-world.itemCount(2145));
    if(max<1||!world.canReceiveBagStack(2145)){
     history.textContent=points()<5000?'Bạn cần ít nhất 5.000 điểm.':'Túi không còn chỗ cho kim cương.';menu();return;
    }
    const input=document.createElement('input');input.id='arenaQuantity';input.type='number';input.readOnly=true;input.min='1';input.max=String(max);input.value='1';
    input.setAttribute('aria-label','Số kim cương');choices.append(input);
    const quote=()=>{
     const n=input.valueAsNumber;
     history.textContent=Number.isInteger(n)&&n>=1&&n<=max?'Đổi '+fmt(n*5000)+' điểm lấy '+fmt(n)+' kim cương.':'Nhập số nguyên từ 1 đến '+fmt(max)+'.';
    };
    input.oninput=quote;quote();
    choice('confirm','Xác nhận đổi',()=>{
     const n=input.valueAsNumber;
     if(Number.isInteger(n)&&n>=1&&n<=max&&n*5000<=points()&&world.itemCount(2145)+n<=999999&&world.canReceiveBagStack(2145))command('change',String(n));
     else quote();
    });
    choice('back','Quay lại',()=>{history.textContent='Chọn dịch vụ đấu trường.';menu();});input.focus();
   });
   if(rank){
    const shown=typeof world.storageValue(60011)==='string';
    choice('title',shown?'Ẩn danh hiệu':'Hiện danh hiệu',()=>command(shown?'hide':'show','yes'));
   }
   choice('info','Thể lệ đấu trường',()=>command('tell more'));
   choice('leave','Tạm biệt',closeNpc);
  }
  await command('hi');return;
 }
 if(['saffari.lua','color ball.lua'].includes(npc.script)){
  const owner=world,session=originalSession,safari=npc.script==='saffari.lua';
  const valid=()=>world===owner&&originalSession===session&&activeNpc===npc.id&&history.isConnected;
  let busy=false;
  const say=async word=>{
   if(busy||!valid())return false;
   busy=true;
   try{
    const reply=await session.say(word);
    if(reply.ok&&world===owner&&session.pendingTravel){
     motion.clear();save();if(valid())closeNpc();renderUI();return false;
    }
    if(!valid())return false;
    history.textContent=reply.messages.join('\n');
    if(reply.ok&&word!=='hi'&&word!=='saffari'){save();renderUI();}
    return reply.ok;
   }finally{busy=false;}
  };
  function button(label,action){
   const b=document.createElement('button');b.type='button';b.textContent=label;
   b.onclick=()=>{if(!busy&&valid())action();};choices.append(b);return b;
  }
  if(!await say('hi'))return;
  if(safari){
   $('npcRole').textContent='Khu Safari';
   if(!await say('saffari'))return;
   history.textContent+=' Hãy gọi Pokémon đi cùng trước khi vào.';
   button('Vào Safari · 500 xu · 30 Safari Ball',async()=>{
    if(!world.summoned){history.textContent='Hãy gọi Pokémon đi cùng trước khi vào Safari.';return;}
    if(world.coins<500){history.textContent='Bạn cần 500 xu để vào Safari.';return;}
    if(!world.canReceiveBagStack(2644)||world.itemCount(2644)>999969){
     history.textContent='Cần đủ chỗ trong túi cho 30 Safari Ball.';return;
    }
    await say('yes');
   });
   button('Để lần sau',closeNpc);
   return;
  }
  $('npcRole').textContent='Đổi kiểu Pokéball';
  // Keep the original style keys and prices. Lua remains the transaction authority.
  const currentBall=()=>{
   const m=world.team[world.active];
   return m.ballStyle||D.content.ballRules[m.caughtBall||2147]?.ball||2222;
  };
  function showStyles(){
   choices.replaceChildren();
   for(const [,key,id,cost] of source.matchAll(/\['([a-z]+)'\]\s*=\s*\{id\s*=\s*(\d+),\s*cost\s*=\s*(\d+)/g)){
    const name=key==='saffari'?'Safari':key[0].toUpperCase()+key.slice(1);
    const price=Number(cost).toLocaleString('vi-VN')+' xu';
    const b=button(name+' · '+price,()=>{
     const member=world.team[world.active];
     history.textContent='Đổi bóng của '+world.form().name+' sang '+name+' Ball với giá '+price+'?';
     choices.replaceChildren();
     button('Quay lại',()=>{history.textContent='Chọn kiểu Pokéball.';showStyles();}).focus();
     button('Xác nhận · '+price,async()=>{
      if(world.team[world.active]!==member||currentBall()===Number(id))return;
      if(await say(key))showStyles();
     });
    });
    b.dataset.ballStyle=key;
    const icon=new Image(26,26);icon.alt='';icon.src=D.content.images[id].src;
    icon.style.verticalAlign='middle';b.prepend(icon);
    if(currentBall()===Number(id)){b.disabled=true;b.append(' · Đang dùng');}
   }
   choices.querySelector('button:enabled')?.focus();
  }
  showStyles();return;
 }
 const words=ronny?['offer','mega ball','sex','pokemon','yes','no','bye']:shirye?['tell more','yes','no','bye']:npc.script==='hugh.lua'?[]:npc.script==='lock ball.lua'?['lock','bye']:['help','yes','no','bye',...Array.from(source.matchAll(/msgcontains\(\s*(?:msg|string\.lower\(\s*msg\s*\))\s*,\s*['"]([^'"]+)['"]/g),m=>m[1])];
 let refreshOffers=()=>{};
 const send=async text=>{
  for(const button of $('npcActions').querySelectorAll('button'))button.disabled=true;
  const result=await originalSession.say(text);if(!result.ok)console.warn('NPC '+npc.script+': '+result.error);
  const speech=document.createElement('p');speech.textContent=result.messages.join('\n\n')||'Nhân vật đang chờ câu trả lời khác.';history.replaceChildren(speech);
for(const button of $('npcActions').querySelectorAll('button'))button.disabled=false;refreshOffers();save();renderUI();
  if(world.gymBattle){closeNpc();world.message('Trận đấu bắt đầu. Hãy chọn chiêu hoặc đổi Pokémon trong menu.');}
 };
 for(const word of [...new Set(words)].filter(w=>w!=='hi').slice(0,18)){const button=document.createElement('button');button.type='button';button.textContent={'buy coin':'Mua Casino Coin','sell coin':'Bán Casino Coin',prize:'Đổi phần thưởng',porygon:'Porygon',eevee:'Eevee',lock:'Khóa Pokéball',change:npc.script==='suny.lua'?'Đổi biệt danh':'Đổi',help:'Hỏi nhiệm vụ',offer:'Hỏi cửa hàng',yes:'Đồng ý',no:'Từ chối',bye:'Tạm biệt',battle:'Thách đấu','mega ball':'Mua Mega Ball · 1 kim cương/quả',sex:'Đổi giới tính · 5 kim cương',pokemon:ronny?'Thuê Pokémon (chưa mở)':'Pokémon','tell more':shirye?'Nâng cấp Champion · 800.000 xu':'Tìm hiểu thêm'}[word]||word;button.onclick=()=>send(word);choices.append(button);}

 const options=new Set(Array.from(source.matchAll(/\[(['"])([^'"\n]{2,40})\1\]\s*=/g),m=>m[2]).filter(w=>!['m1','m2','Max','cost','name'].includes(w)));
 for(const match of source.matchAll(/name\s*=\s*\{([^}]+)\}/g)){const alias=[...match[1].matchAll(/(['"])(.*?)\1/g)][0]?.[2];if(alias)options.add(alias);}
 if(npc.script==='videl.lua')for(let i=1;i<=Math.min(10,world.form().moves.length);i++)options.add('move '+i);
 if(npc.script==='hugh.lua'){
  const row=document.createElement('div');row.className='npcParameter npcLootTrade';const select=document.createElement('select');select.setAttribute('aria-label','Nguyên liệu bán cho Hugh');for(const offer of D.sourceNpcRewards.hughOffers){const option=document.createElement('option');option.value=offer.id;option.textContent=(D.itemCatalog[offer.id]?.name||offer.alias)+' · '+offer.price+' xu';select.append(option);}
  const quantity=document.createElement('input');quantity.type='number';quantity.min='1';quantity.max='999999';quantity.value='1';quantity.setAttribute('aria-label','Số lượng bán cho Hugh');const button=document.createElement('button');button.textContent='Bán';const all=document.createElement('button');all.textContent='Bán hết';all.setAttribute('aria-label','Bán tất cả loại này');all.title='Bán tất cả loại nguyên liệu đang chọn';const preview=document.createElement('div');preview.className='npcOfferPreview';
  const offer=()=>D.sourceNpcRewards.hughOffers.find(o=>o.id===Number(select.value)),paint=()=>{const o=offer(),item=D.itemCatalog[o.id];preview.innerHTML=itemIcon(item)+'<span>'+escape(item.name)+' · Có '+world.itemCount(o.id)+'</span>';};select.onchange=paint;paint();button.onclick=async()=>{const n=Number(quantity.value),o=offer();if(!Number.isSafeInteger(n)||n<1||n>999999)return;await send('sell '+n+' '+o.alias);paint();};all.onclick=async()=>{await send('sell all '+offer().alias);paint();};row.append(select,quantity,button,all);choices.append(row,preview);
 }
 if(npc.script==='rikando.lua'){
  // Keep all source offers, but remove successfully purchased types from stock.
  const offers=[...source.matchAll(/\[(\d+)\]\s*=\s*\{cost\s*=\s*5,\s*name\s*=\s*\{([^}]+)\}/g)].map(m=>({id:Number(m[1]),alias:[...m[2].matchAll(/['"]([^'"]+)['"]/g)][0]?.[1]})).filter(o=>o.alias&&world.isRikandoBag(o.id));
  const row=document.createElement('div');row.className='npcParameter';
  const select=document.createElement('select');select.setAttribute('aria-label','Chọn dịch vụ hoặc vật phẩm');
  const choose=document.createElement('button');choose.textContent='Chọn';
  const preview=document.createElement('div');preview.className='npcOfferPreview';
  const paint=()=>{const offer=offers.find(o=>o.alias===select.value&&!world.rikandoBagPurchased(o.id)),item=D.itemCatalog[offer?.id];preview.replaceChildren();if(item){const icon=document.createElement('span');icon.innerHTML=itemIcon(item);const text=document.createElement('span');text.textContent=item.name+' · 5 kim cương · '+item.capacity+' ô';preview.append(icon,text);}else preview.textContent='Đã mua hết các mẫu túi hiện có.';};
  refreshOffers=()=>{const previous=select.value,stock=offers.filter(o=>!world.rikandoBagPurchased(o.id));select.replaceChildren();for(const offer of stock){const option=document.createElement('option');option.value=offer.alias;option.textContent=D.itemCatalog[offer.id]?.name||offer.alias;select.append(option);}if(stock.some(o=>o.alias===previous))select.value=previous;select.disabled=choose.disabled=!stock.length;paint();};
  choose.onclick=()=>{if(select.value&&!choose.disabled)return send('buy '+select.value);};select.onchange=paint;row.append(select,choose);choices.append(row,preview);refreshOffers();
 }
 if(options.size&&!ronny&&!shirye&&!['hugh.lua','rikando.lua'].includes(npc.script)){const row=document.createElement('div');row.className='npcParameter';const select=document.createElement('select');select.setAttribute('aria-label','Chọn dịch vụ hoặc vật phẩm');for(const value of options){if(npc.script==='bill.lua'&&value==='leaf')continue;const o=document.createElement('option');o.value=value;o.textContent=value;if(npc.script==='bill.lua'){o.textContent=TYPE[value]||value;o.disabled=!D.sourceProBox.order.some(row=>row.type===value);if(o.disabled)o.textContent+=' · Chưa có Pokémon phù hợp';}select.append(o);}const choose=document.createElement('button');choose.textContent='Chọn';choose.onclick=()=>send(select.value);row.append(select,choose);choices.append(row);}
 if(!shirye&&npc.script!=='hugh.lua'&&/isNumber|tonumber\(msg\)/.test(source)){const row=document.createElement('div');row.className='npcParameter';const input=document.createElement('input');input.type='number';input.min='1';input.max=ronny?'100':npc.script==='lock ball.lua'?'30':npc.script==='casino.lua'?'999999':'99';input.value='1';input.setAttribute('aria-label',npc.script==='lock ball.lua'?'Số ngày khóa':'Số lượng');const submit=document.createElement('button');submit.textContent=npc.script==='lock ball.lua'?'Xác nhận thời hạn':'Gửi số lượng';submit.onclick=()=>{const n=Number(input.value);if(Number.isInteger(n)&&n>=1&&n<=Number(input.max))send(String(n));};row.append(input,submit);choices.append(row);}
 if(['suny.lua','videl.lua'].includes(npc.script)){const row=document.createElement('div');row.className='npcParameter';const input=document.createElement('input');input.maxLength=20;input.minLength=4;input.placeholder='Biệt danh mới';input.setAttribute('aria-label','Biệt danh');const submit=document.createElement('button');submit.textContent='Xác nhận tên';submit.onclick=()=>{const name=input.value.trim();if(name.length>=4&&name.length<=20)send(name);};row.append(input,submit);choices.append(row);}
 if(rootFossilServiceAvailable(npc)){
  const section=document.createElement('section');section.className='questOffer';section.dataset.fossilService='true';
  const heading=document.createElement('h3');heading.textContent='Phục nguyên hóa thạch';
  const note=document.createElement('p');note.textContent='Đổi 1 hóa thạch lấy Pokémon Lv.5, miễn phí và nhận ngay. Nếu có dạng Shiny hợp lệ, tỷ lệ Shiny là '+Math.round(BBTKFossils.chance*100)+'%. Đội đầy sẽ gửi vào PokéBox.';
  const buttons=document.createElement('div');buttons.className='dialogueChoices';
  const receipt=document.createElement('p');receipt.setAttribute('role','status');receipt.className='fossilReceipt';
  section.append(heading,note,buttons,receipt);$('npcActions').append(section);
  const offers=world.fossilRestoreOptions(npc.id),controls=new Map();
  for(const offer of offers){
   const button=document.createElement('button');button.type='button';button.dataset.fossilId=String(offer.id);
   button.onclick=()=>{
    if(activeNpc!==npc.id||!$('npcDialog').open||button.disabled)return;
    button.disabled=true;
    const ok=world.restoreFossil(npc.id,offer.id);receipt.textContent=world.events.at(-1)||'';
    if(ok)save();refreshOffers();renderUI();
   };
   controls.set(offer.id,button);buttons.append(button);
  }
  const previousRefresh=refreshOffers;
  refreshOffers=()=>{
   previousRefresh();
   for(const offer of world.fossilRestoreOptions(npc.id)){
    const button=controls.get(offer.id);if(!button)continue;
    const name=D.itemCatalog[offer.id]?.name||offer.key;
    button.textContent=name+' · Có '+offer.stock+(offer.shinyChance?' · Shiny '+Math.round(offer.shinyChance*100)+'%':' · Normal');
    button.disabled=!offer.available||offer.stock<1||!world.canTalk(npc.id);
   }
  };
  refreshOffers();
 }
 await send('hi');
}
function rootFossilServiceAvailable(npc){return !!(globalThis.BBTKFossils?.isEltie(npc)&&world.fossilRestoreOptions?.(npc.id).length);}
