/* Pending native rewards remain reachable through the actual source leader. */
const originalGymDialogue=showOriginalDialogue;
showOriginalDialogue=async function(npc){
 const info=npc.script==='gym.lua'&&world.nativeGymInfo(npc.name);
 if(!info?.pending)return originalGymDialogue(npc);
 $('npcRole').textContent='Hội quán · '+npc.name;$('npcText').replaceChildren();$('npcActions').replaceChildren();
 const text=document.createElement('p');text.textContent='Bạn đã chiến thắng. Phần thưởng còn chờ: huy hiệu, '+info.coins+' xu và '+info.xp+' EXP huấn luyện viên.';$('npcText').append(text);
 const claim=document.createElement('button');claim.id='gymClaimReward';claim.textContent='Nhận phần thưởng';claim.onclick=()=>{const ok=world.claimGymReward(npc.id);save();renderUI();if(ok)showOriginalDialogue(npc);else text.textContent=world.events.at(-1)||'Đến gần Hội quán và thử lại.';};$('npcActions').append(claim);
};
