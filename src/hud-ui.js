let armedBallSlot=null;
function closeBag(){if($('bagDialog').open)$('bagDialog').close();syncOverlayPause();}
function openBag(){
 closeMobileMenu();if($('dex').open)closeDex();if($('worldMap').open)closeWorldMap();if($('npcDialog').open)closeNpc();armedBallSlot=null;
 $('bagDialog').showModal();bagSignature='';syncOverlayPause();renderBagWidgets();
}
$('bagButton').onclick=openBag;$('closeBag').onclick=closeBag;$('bagDialog').addEventListener('cancel',e=>{e.preventDefault();closeBag();});
const menuWithoutBag=openMenu;openMenu=function(panel='settings'){closeBag();menuWithoutBag(panel);};
$('journalButton').onclick=()=>openMenu('journey');$('settingsButton').onclick=()=>openMenu('settings');
$('allyHUD').onclick=()=>openMenu('pokemon');$('allyHUD').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openMenu('pokemon');}};
const icons={trainerButton:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M4 21v-3c0-5 16-5 16 0v3',bagButton:'M6 8h12v12H6z M9 8V5h6v3 M6 13h12 M10 13v3h4v-3',dexButton:'M4 5h7v15H4z M13 5h7v15h-7 M7 9h1 M16 9h1 M7 13h1 M16 13h1',journalButton:'M6 4h12v16H6z M9 12l2 2 4-5',settingsButton:'M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.1 2.1 M16.3 16.3l2.1 2.1 M5.6 18.4l2.1-2.1 M16.3 7.7l2.1-2.1 M16 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0'};
for(const [id,d]of Object.entries(icons))$(id).innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
function armedBallItem(){
 if(armedBallSlot===null)return null;const id=world.itemsState().quickSlots[armedBallSlot],item=D.itemCatalog[id];
 if(item?.kind!=='ball'||world.itemCount(id)<1){armedBallSlot=null;return null;}return item;
}
function captureTargets(){if(world.safe(world.player))return [];return world.wild.filter(w=>world.isCatchable(w)&&world.distance(world.player,w)<=5&&world.lineOfSight(world.player,w)&&!world.safe(w)&&(!world.farmViewportContains||world.farmViewportContains(w))).sort((a,b)=>world.distance(world.player,a)-world.distance(world.player,b)||a.id-b.id);}
function captureButtonTarget(){const list=captureTargets();return list.includes(world.target)?world.target:list[0]||null;}
function cycleCaptureTarget(direction=1){const list=captureTargets();if(!list.length){world.cancelTarget();return false;}const index=list.indexOf(world.target),step=direction<0?-1:1,next=index<0?(step<0?list.length-1:0):(index+step+list.length)%list.length;return world.selectTarget(list[next].id);}
function armBall(slot){
 if(D.itemCatalog[world.itemsState().quickSlots[slot]]?.kind!=='ball'||world.itemCount(world.itemsState().quickSlots[slot])<1){armedBallSlot=null;world.message('Ô bóng đã hết loại bóng này.');renderUI();return;}
 if(armedBallSlot===slot){armedBallSlot=null;renderUI();return;}
 world.cancelFishing?.('Đã dừng câu để ném bóng.');world.fishingRod=null;world.placingFurniture=null;world.holdManualCombat?.();armedBallSlot=slot;world.pendingCast=null;
 if(!world.isCatchable(world.target))world.cancelTarget();world.message('Chạm Pokémon đã xỉu hoặc nhấn Ném bóng. Loại bóng này giữ hoạt động đến khi hủy, đổi hoặc hết.');renderUI();
}
function throwArmedBall(target=captureButtonTarget()){
 const item=armedBallItem();if(!item){renderUI();return false;}
 if(target?.alive){world.message('Pokémon còn tỉnh. Hãy đánh xỉu trước khi ném bóng.');renderUI();return false;}
 if(!world.isCatchable(target)){world.message('Chưa có Pokémon đã xỉu ở gần để ném bóng.');renderUI();return false;}
 if(!world.selectTarget(target.id)){world.message('Pokémon không còn ở tầng hiện tại.');renderUI();return false;}const before=world.itemCount(item.id),result=world.useQuickItem(armedBallSlot);if(world.itemCount(item.id)<1)armedBallSlot=null;
 if(world.itemCount(item.id)<before)save();renderUI();return result;
}
$('throwBall').onclick=()=>throwArmedBall();
$('cancelBall').onclick=()=>{armedBallSlot=null;renderUI();};
$('autoAttackButton').onclick=()=>{armedBallSlot=null;if(!world.autoAttack&&(world.safe(world.player)||world.gymBattle||!world.summoned)){world.message('Gọi Pokémon và ra khỏi khu an toàn để tự đánh.');return;}world.setAutoAttack(!world.autoAttack);renderUI();};
$('summonButton').onclick=()=>{if(world.autoAttack)world.setAutoAttack(false);world.toggleSummon();motion.entries.delete('pet');renderUI();};
const contextualNpc=openNpc;openNpc=function(id){if(world.autoAttack)world.setAutoAttack(false);armedBallSlot=null;return contextualNpc(id);};
const cleanHUD=renderCompactHUD;renderCompactHUD=function(){
 cleanHUD();armedBallItem();$('autoAttackButton').setAttribute('aria-pressed',String(!!world.autoAttack));$('autoAttackButton').title=world.autoAttack?'Tắt tự đánh':'Bật tự đánh';
 $('cancelBall').hidden=armedBallSlot===null;$('throwBall').hidden=armedBallSlot===null;$('throwBall').disabled=armedBallSlot===null||world.safe(world.player)||!captureButtonTarget();$('autoAttackButton').hidden=armedBallSlot!==null;canvas.classList.toggle('aiming',armedBallSlot!==null);if(armedBallSlot!==null)$('touchTalk').hidden=true;
 quickButtons.forEach((b,i)=>{b.classList.toggle('armed',i===armedBallSlot);b.setAttribute('aria-pressed',String(i===armedBallSlot));});$('summonButton').textContent=world.summoned?'Thu Pokémon về':'Gọi Pokémon ra';
};
function drawCaptureEffects(){
 for(const e of world.captureEffects||[]){
  if(e.z!==world.player.z)continue;const age=world.clock-e.born;if(world.clock>=e.born+BBTKCaptureFeedback.result)continue;const [x,y]=screen(e.x,e.y,e.z),[sx,sy]=screen(e.from.x,e.from.y,e.from.z);
  if(age<BBTKCaptureFeedback.flight){const t=age/BBTKCaptureFeedback.flight,ball=spriteImages['ball:'+(e.ballId||2147)]||(D.content?nativeImage('images',e.ballId):null);if(ball){ctx.drawImage(ball,sx+16+(x-sx)*t-6,sy+16+(y-sy)*t-Math.sin(t*Math.PI)*24-6,12,12);continue;}ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(sx+16+(x-sx)*t,sy+16+(y-sy)*t-Math.sin(t*Math.PI)*24,4,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e65753';ctx.beginPath();ctx.arc(sx+16+(x-sx)*t,sy+16+(y-sy)*t-Math.sin(t*Math.PI)*24,4,Math.PI,Math.PI*2);ctx.fill();continue;}
  if(D.content&&[2644,12645,12646].includes(e.ballId)&&age<BBTKCaptureFeedback.result){const rule=D.content.ballRules[e.ballId],id=e.success?rule.oncatch:rule.onfail,meta=D.content.effects[id],im=nativeImage('effects',id);if(meta&&im?.complete&&im.naturalWidth){const frame=Math.min(meta.frames-1,Math.floor((age-300)/3700*meta.frames));ctx.drawImage(im,frame*meta.w,0,meta.w,meta.h,x+32-meta.w,y+32-meta.h,meta.w,meta.h);lightingAt('magic',id,x,y,e.z);}continue;}
  const prefix=({2642:'great',2645:'super',2146:'ultra'})[e.ballId]||'',name=prefix?(prefix+(e.success?'Success':'Failure')):(e.success?'success':'failure'),meta=D.catchEffects[name],im=spriteImages['capture:'+name];if(!meta||!im)continue;
  const t=(age-BBTKCaptureFeedback.flight)/(BBTKCaptureFeedback.result-BBTKCaptureFeedback.flight),frame=Math.min(meta.frames-1,Math.floor(t*meta.frames));
  ctx.drawImage(im,frame*meta.w,0,meta.w,meta.h,x+32-meta.w,y+32-meta.h,meta.w,meta.h);lightingAt('magic',meta.serverId,x,y,e.z);
 }
}

// Result marker follows the summoned Pokémon's interpolated position and
// actual sprite height. It is drawn above weather/lighting, not at the thrower's old tile.
function drawCaptureReactions(){
 if(document.hidden)return;
 const effects=(world.captureEffects||[]).filter(e=>BBTKCaptureFeedback.visible(world,e));if(!effects.length)return;
 const actor=BBTKCaptureFeedback.actor(world),pet=actor===world.pet,id=pet?'pet':'player',species=pet?world.form():null,smooth=pet?motion.sample('pet',actor,world.clock):viewPlayer;
 const [x,y]=screen(smooth.x,smooth.y,actor.z),head=creatureNameY(actor,species,id,y)-15;
 ctx.save();ctx.imageSmoothingEnabled=false;
 for(let i=0;i<effects.length;i++){
  const e=effects[i],cx=x+16+(i-(effects.length-1)/2)*25,cy=head;
  if(cx+12<0||cx-12>width/zoom||cy+10<0||cy-10>height/zoom)continue;
  const key=e.success?'successTrainer':'failureTrainer',meta=D.catchEffects[key],im=spriteImages['capture:'+key];
  if(!meta||!im?.complete||!im.naturalWidth)continue;
  const t=Math.max(0,(world.clock-(e.born+BBTKCaptureFeedback.result))/BBTKCaptureFeedback.reaction),frame=Math.min(meta.frames-3,2+Math.floor(t*(meta.frames-4))); // Original symbol-bearing frames; reveal sound and visible symbol coincide.
  // Original 195/196 bubble sheets, transparent below the top-aligned 32px
  // bubble; use the actual rendered actor head, never draw a new icon.
  ctx.drawImage(im,frame*meta.w,0,meta.w,meta.h,cx-meta.w/2,cy-20,meta.w,meta.h);
  BBTKCaptureFeedback.reveal(world,e,()=>{try{globalThis.BBTKAudioPilot?.captureResult(world,e,actor);}catch{}});
 }
 ctx.restore();
}
