let originalSession=null;
const basicOpenNpc=openNpc;
openNpc=function(id){
 const npc=world.npcs.find(n=>n.id===id);if(!npc||!world.canTalk(id))return false;
 if(npc.script==='heal.lua'&&npc.role==='original')npc.role='heal';
 const ok=basicOpenNpc(id);if(!ok)return false;
 if(npc.role==='original'){showOriginalDialogue(npc);return true;}
 if(npc.script){const button=document.createElement('button');button.textContent='Trò chuyện theo cốt truyện gốc';button.onclick=()=>showOriginalDialogue(npc);$('npcActions').append(button);}
 return true;
};
async function showOriginalDialogue(npc){
 $('npcRole').textContent='Hành trình BBTK · '+npc.name;
 $('npcText').replaceChildren();$('npcActions').replaceChildren();
 const history=document.createElement('div');history.id='originalConversation';$('npcText').append(history);
 const form=document.createElement('form');form.id='dialogueForm';form.innerHTML='<label for="dialogueInput">Nói với nhân vật</label><div class="dialogueInputRow"><input id="dialogueInput" maxlength="200" autocomplete="off" placeholder="help, offer, battle…"><button type="submit">Gửi</button></div>';
 const choices=document.createElement('div');choices.className='dialogueChoices';$('npcActions').append(choices,form);
 if(!npc.script){history.textContent='Pokémon đang ở bên người huấn luyện của mình.';$('npcActions').replaceChildren();return;}
 try{originalSession=new BBTKStory.Session(world,npc);}catch(error){history.textContent='Chưa mở được hội thoại gốc cho nhân vật này.';console.warn(npc.script,error.message);return;}
 const source=D.originalScripts[npc.script]||'',words=['help','offer','yes','no','bye',...Array.from(source.matchAll(/msgcontains\(msg,\s*['"]([^'"]+)['"]/g),m=>m[1])];
 const send=async text=>{
  for(const button of $('npcActions').querySelectorAll('button'))button.disabled=true;
  const result=await originalSession.say(text);if(!result.ok)console.warn('NPC '+npc.script+': '+result.error);
  const speech=document.createElement('p');speech.textContent=result.messages.join('\n\n')||'Nhân vật đang chờ câu trả lời khác.';history.replaceChildren(speech);
  $('dialogueInput').value='';for(const button of $('npcActions').querySelectorAll('button'))button.disabled=false;save();renderUI();
  if(world.gymBattle){closeNpc();world.message('Trận đấu bắt đầu. Hãy chọn chiêu hoặc đổi Pokémon trong menu.');}
 };
 for(const word of [...new Set(words)].filter(w=>w!=='hi').slice(0,12)){const button=document.createElement('button');button.type='button';button.textContent={help:'Hỏi nhiệm vụ',offer:'Hỏi cửa hàng',yes:'Đồng ý',no:'Từ chối',bye:'Tạm biệt',battle:'Thách đấu'}[word]||word;button.onclick=()=>send(word);choices.append(button);}
 form.onsubmit=e=>{e.preventDefault();const text=$('dialogueInput').value.trim();if(text)send(text);};
 await send('hi');
}
const compactHUD=renderCompactHUD;
renderCompactHUD=function(){
 compactHUD();
 const items=Object.entries(world.storyState().inventory).filter(([,count])=>count>0);
 $('bagInfo').textContent=`${world.balls} Pokéball · ${world.coins} xu`+(items.length?'\n'+items.map(([id,count])=>(D.world.pack.itemNames[id]||'Vật phẩm '+id)+' × '+count).join('\n'):'');
 if(mobileMenuOpen&&currentPanel==='journey'){
  const state=$('originalProgress')||document.createElement('p');state.id='originalProgress';state.className='storyProgress';state.textContent='Tiến trình gốc: '+(D.originalQuests||[]).flatMap(q=>q.missions.map(m=>m.name+' ['+world.storageValue(Number(m.storageid))+']')).join(' · ');$('worldJournal').append(state);
  const missing=$('originalMissing')||document.createElement('p');missing.id='originalMissing';missing.className='muted';missing.textContent='Bộ gốc chưa có NPC/script cho Elite Four và Athena. Các mục đó được giữ làm tham chiếu, chưa phải nhiệm vụ chơi được.';$('worldJournal').append(missing);
 }
};
