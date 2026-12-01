let armedBallSlot=null;
function closeBag(){if($('bagDialog').open)$('bagDialog').close();syncOverlayPause();}
function openBag(){
 closeMobileMenu();if($('dex').open)closeDex();if($('worldMap').open)closeWorldMap();if($('npcDialog').open)closeNpc();armedBallSlot=null;
 $('bagDialog').showModal();bagSignature='';syncOverlayPause();renderBagWidgets();
}
$('bagButton').onclick=openBag;$('closeBag').onclick=closeBag;$('bagDialog').addEventListener('cancel',e=>{e.preventDefault();closeBag();});
const menuWithoutBag=openMenu;openMenu=function(panel='pokemon'){closeBag();menuWithoutBag(panel);};
$('journalButton').onclick=()=>openMenu('journey');$('settingsButton').onclick=()=>openMenu('settings');
$('allyHUD').onclick=()=>openMenu('pokemon');$('allyHUD').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openMenu('pokemon');}};
const icons={bagButton:'M6 8h12v12H6z M9 8V5h6v3 M6 13h12 M10 13v3h4v-3',dexButton:'M4 5h7v15H4z M13 5h7v15h-7 M7 9h1 M16 9h1 M7 13h1 M16 13h1',journalButton:'M8 5h12v15H8z M4 8l2 2 4-5 M11 10h6 M11 14h6 M11 17h4',settingsButton:'M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.1 2.1 M16.3 16.3l2.1 2.1 M5.6 18.4l2.1-2.1 M16.3 7.7l2.1-2.1 M16 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0'};
for(const [id,d]of Object.entries(icons))$(id).innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
function armBall(slot){
 if(D.itemCatalog[world.itemsState().quickSlots[slot]]?.kind!=='ball'||world.itemCount(world.itemsState().quickSlots[slot])<1){armedBallSlot=null;world.message('Ô bóng đã hết loại bóng này.');renderUI();return;}
 if(world.autoAttack)world.setAutoAttack(false);armedBallSlot=slot;world.cancelTarget();world.message('Chạm Pokémon đã xỉu để ném Pokéball.');renderUI();
}
$('cancelBall').onclick=()=>{armedBallSlot=null;renderUI();};
$('autoAttackButton').onclick=()=>{armedBallSlot=null;if(!world.autoAttack&&(world.safe(world.player)||world.gymBattle||!world.summoned)){world.message('Gọi Pokémon và ra khỏi khu an toàn để tự đánh.');return;}world.setAutoAttack(!world.autoAttack);renderUI();};
$('summonButton').onclick=()=>{if(world.autoAttack)world.setAutoAttack(false);world.toggleSummon();motion.entries.delete('pet');renderUI();};
const contextualNpc=openNpc;openNpc=function(id){if(world.autoAttack)world.setAutoAttack(false);armedBallSlot=null;return contextualNpc(id);};
const cleanHUD=renderCompactHUD;renderCompactHUD=function(){
 cleanHUD();$('autoAttackButton').setAttribute('aria-pressed',String(!!world.autoAttack));$('autoAttackButton').title=world.autoAttack?'Tắt tự đánh':'Bật tự đánh';
 $('cancelBall').hidden=armedBallSlot===null;$('autoAttackButton').hidden=armedBallSlot!==null;canvas.classList.toggle('aiming',armedBallSlot!==null);if(armedBallSlot!==null)$('touchTalk').hidden=true;
 quickButtons.forEach((b,i)=>b.classList.toggle('armed',i===armedBallSlot));$('summonButton').textContent=world.summoned?'Thu Pokémon về':'Gọi Pokémon ra';
};
function drawCaptureEffects(){
 for(const e of world.captureEffects||[]){
  if(e.z!==world.player.z)continue;const age=world.clock-e.born,[x,y]=screen(e.x,e.y,e.z),[sx,sy]=screen(e.from.x,e.from.y,e.from.z);
  if(age<300){const t=age/300,ball=spriteImages['ball:'+(e.ballId||2147)]||(D.content?nativeImage('images',e.ballId):null);if(ball){ctx.drawImage(ball,sx+16+(x-sx)*t-6,sy+16+(y-sy)*t-Math.sin(t*Math.PI)*24-6,12,12);continue;}ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(sx+16+(x-sx)*t,sy+16+(y-sy)*t-Math.sin(t*Math.PI)*24,4,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e65753';ctx.beginPath();ctx.arc(sx+16+(x-sx)*t,sy+16+(y-sy)*t-Math.sin(t*Math.PI)*24,4,Math.PI,Math.PI*2);ctx.fill();continue;}
  if(D.content&&[2644,12645,12646].includes(e.ballId)&&age<4000){const rule=D.content.ballRules[e.ballId],id=e.success?rule.oncatch:rule.onfail,meta=D.content.effects[id],im=nativeImage('effects',id);if(meta&&im?.complete&&im.naturalWidth){const frame=Math.min(meta.frames-1,Math.floor((age-300)/3700*meta.frames));ctx.drawImage(im,frame*meta.w,0,meta.w,meta.h,x+32-meta.w,y+32-meta.h,meta.w,meta.h);}continue;}
  const prefix=({2642:'great',2645:'super',2146:'ultra'})[e.ballId]||'',name=age>=4000?(e.success?'successTrainer':'failureTrainer'):prefix?(prefix+(e.success?'Success':'Failure')):(e.success?'success':'failure'),meta=D.catchEffects[name],im=spriteImages['capture:'+name];if(!meta||!im)continue;
  const t=age>=4000?(age-4000)/600:(age-300)/3700,frame=Math.min(meta.frames-1,Math.floor(t*meta.frames));
  const [px,py]=age>=4000?[sx,sy]:[x,y];ctx.drawImage(im,frame*meta.w,0,meta.w,meta.h,px+32-meta.w,py+32-meta.h,meta.w,meta.h);
 }
}
