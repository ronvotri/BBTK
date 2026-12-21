/* Lazy native images avoid decoding hundreds of unused sheets at startup. */
const nativeImages=new Map();
const magicSheets=new BBTKNativeWorld.Cache(32,32*1024*1024),magicFrames=new BBTKNativeWorld.Cache(384,12*1024*1024);
magicFrames.onDelete=c=>{c.width=c.height=0;};
const magicWarm=new Set(),magicQueue=new Map(),magicPriority=new Set(),magicStats={sheetLoads:0,frameCrops:0,frameHits:0,sheetDraws:0};
let magicIdle=false,magicLarge=null;
function magicSheet(id){
 const key=String(id),m=D.content?.effects?.[key];if(!m?.src)return null;
 const old=magicSheets.get(key)||(magicLarge?.key===key?magicLarge.im:null);if(old)return old;
 const im=new Image(),bytes=m.w*m.h*m.frames*4;magicStats.sheetLoads++;
 if(bytes>magicSheets.maxBytes){magicLarge={key,im};}else magicSheets.set(key,im,bytes);
 im.onload=()=>{if(magicWarm.delete(key))queueMagicWarm(key,m);};
 im.onerror=()=>{if(magicSheets.entries.get(key)?.value===im)magicSheets.delete(key);if(magicLarge?.im===im)magicLarge=null;magicWarm.delete(key);};
 im.src=m.src;return im;
}
function scheduleMagicCrop(){
 if(magicIdle||!magicQueue.size)return;magicIdle=true;
 const run=()=>{
  magicIdle=false;const key=(magicPriority.size?magicPriority:magicQueue).keys().next().value;if(key===undefined)return;
  const job=magicQueue.get(key);magicQueue.delete(key);magicPriority.delete(key);
  const {id,frame}=job,m=D.content?.effects?.[id];
  if(m&&!magicFrames.entries.has(key)){
   // Do not reload an evicted off-screen sheet just to prewarm it.
   const im=magicSheets.get(id)||(magicLarge?.key===id?magicLarge.im:null);
   if(im?.complete&&im.naturalWidth){
    const c=document.createElement('canvas');c.width=m.w;c.height=m.h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
    g.drawImage(im,frame*m.w,0,m.w,m.h,0,0,m.w,m.h);
    if(magicFrames.set(key,c,m.w*m.h*4))magicStats.frameCrops++;
   }
  }
  scheduleMagicCrop();
 };
 if(typeof requestIdleCallback==='function')requestIdleCallback(run,{timeout:350});else setTimeout(run,32);
}
function queueMagicFrame(id,frame,urgent=false){
 id=String(id);const key=id+':'+frame;if(magicFrames.entries.has(key))return;
 if(magicQueue.has(key)){if(urgent)magicPriority.add(key);return;}
 if(magicQueue.size>=128){if(!urgent)return;const first=magicQueue.keys().next().value;magicQueue.delete(first);magicPriority.delete(first);}
 // Keep urgent membership separate: repeated area draws must not copy
 // or reorder the whole pending queue on every render.
 magicQueue.set(key,{id,frame});if(urgent)magicPriority.add(key);
 scheduleMagicCrop();
}
function queueMagicWarm(id,m){for(let frame=0;frame<m.frames;frame++)queueMagicFrame(id,frame);}
function warmMagicEffect(id){
 const key=String(id),m=D.content?.effects?.[key];if(!m)return;
 const im=magicSheet(key);if(im?.complete&&im.naturalWidth)queueMagicWarm(key,m);
 else{if(magicWarm.size>=32)magicWarm.delete(magicWarm.values().next().value);magicWarm.add(key);}
}
function drawMagicFrame(id,frame,x,y){
 const m=D.content?.effects?.[id];if(!m)return false;
 const cell=magicFrames.get(String(id)+':'+frame);
 if(cell){magicStats.frameHits++;ctx.drawImage(cell,x+32-m.w,y+32-m.h,m.w,m.h);return true;}
 const im=nativeImage('effects',id);if(!im?.complete||!im.naturalWidth)return false;
 magicStats.sheetDraws++;ctx.drawImage(im,frame*m.w,0,m.w,m.h,x+32-m.w,y+32-m.h,m.w,m.h);queueMagicFrame(id,frame,true);return true;
}
function nativeImage(kind,id){
 if(kind==='effects')return magicSheet(id);
 const key=kind+':'+id;
 if(nativeImages.has(key)){const im=nativeImages.get(key);nativeImages.delete(key);nativeImages.set(key,im);return im;}
 const meta=D.content?.[kind]?.[id];if(!meta?.src)return null;
 const im=new Image();im.onload=()=>{if(kind!=='effects'){teamSignature='';bagSignature='';}};
 im.onerror=()=>{if(nativeImages.get(key)===im)nativeImages.delete(key);};
 nativeImages.set(key,im);im.src=meta.src;
 if(nativeImages.size>96)nativeImages.delete(nativeImages.keys().next().value);
 return im;
}
function drawNativeArt(id,x,y){const meta=D.content?.images[id],im=nativeImage('images',id);if(!meta||!im?.complete||!im.naturalWidth)return;drawPixelArt(im,Math.round((x+32-meta.w-meta.dx)*zoom),Math.round((y+32-meta.h-meta.dy)*zoom),Math.round((x+32-meta.dx)*zoom)-Math.round((x+32-meta.w-meta.dx)*zoom),Math.round((y+32-meta.dy)*zoom)-Math.round((y+32-meta.h-meta.dy)*zoom));return true;}
function drawNativeCreature(look,x,y,position,moving){const m=D.content?.outfits[look],im=nativeImage('outfits',look);if(!m||!im?.complete||!im.naturalWidth)return false;const frame=moving&&m.n>1?1+Math.floor(world.clock/125)%(m.n-1):0;ctx.drawImage(im,frame*m.w,(position.dir??2)*m.h,m.w,m.h,x+32-m.w,y+32-m.h,m.w,m.h);return true;}
const basePortrait=portrait;function legacyPokemonImage(species){if(species.shinyPmdKey)return shinyPmdArt(species)?.portrait||'';if(species.shinyFallbackKey)return shinyFallbackArt(species)?.portrait||'';if(!species.sourceLook)return basePortrait(species);const meta=D.content.outfits[species.sourceLook],im=nativeImage('outfits',species.sourceLook);if(!meta||!im?.complete||!im.naturalWidth)return basePortrait({...species,sourceLook:null});const key='native-portrait:'+species.key;if(portraitCache[key])return portraitCache[key];const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.imageSmoothingEnabled=false;const size=Math.min(58/meta.w,58/meta.h);g.drawImage(im,0,2*meta.h,meta.w,meta.h,32-meta.w*size/2,64-meta.h*size,meta.w*size,meta.h*size);return portraitCache[key]=c.toDataURL();}
// One exact variant lookup for UI faces and storage bodies; no dex-ID-only cache.
function ordinaryPmdUiArt(species){
 if(!species)return null;
 const form=species.shinyPmdKey?shinyPmdArt(species):(!species.shiny?D.content?.shinyPmd?.byBase?.[species.key]:null);
 return form?.id===species.id?form:null;
}
portrait=function(species){const art=ordinaryPmdUiArt(species);if(art)return (species.shinyPmdKey?art.portrait:art.normalPortrait)||'';return legacyPokemonImage(species);};
function pokemonBodySprite(species){const art=ordinaryPmdUiArt(species);if(art)return (species.shinyPmdKey?art.shinyBody:art.normalBody)?.src||'';return legacyPokemonImage(species);}
function drawMagicTimeline(e){
 const m=D.content?.effects?.[e.id];if(!m||e.z!==world.player.z||e.born>world.clock||e.until<=world.clock)return;
 const [x,y]=screen(e.x,e.y,e.z);if(!renderEffectVisible('magic',e.id,x,y,e.z,m.w,m.h))return;
 const frame=Math.min(m.frames-1,Math.max(0,Math.floor((world.clock-e.born)/(e.until-e.born)*m.frames)));
 if(drawMagicFrame(e.id,frame,x,y))lightingAt('magic',e.id,x,y,e.z);
}
// Source vines are large nine-frame animations. If a cold sheet is still
// decoding, keep a small presentation-only queue instead of silently losing
// the entire spell during its 675ms simulation lifetime. No combat delay.
const vineFX=id=>Number(id)>=79&&Number(id)<=82;
const vineVisuals=new Map();let vineSeen=new WeakSet(),vineWorld=null,vineFloor=null,vineClock=-1;
function drawVineEffects(){
 const now=world.clock,floor=world.player.z;
 if(vineWorld!==world||vineFloor!==floor||now<vineClock){
  vineVisuals.clear();vineSeen=new WeakSet();vineWorld=world;vineFloor=floor;
 }
 vineClock=now;
 for(const e of world.nativeEffects||[]){
  if(!vineFX(e.id)||vineSeen.has(e)||e.z!==floor||e.born>now||e.until<=now||!world.nativeEffectCasterValid(e)||world.isCaptureEffect(e.id))continue;
  vineSeen.add(e);if(vineVisuals.size>=8)vineVisuals.delete(vineVisuals.keys().next().value);
  const im=magicSheet(e.id),ready=im?.complete&&im.naturalWidth>0;
  vineVisuals.set(e,{start:ready?e.born:null,visual:ready?e:null});
 }
 for(const [e,entry] of vineVisuals){
  if(!world.nativeEffectCasterValid(e)||e.z!==floor){vineVisuals.delete(e);continue;}
  if(entry.start===null){
   if(now-e.born>1500){vineVisuals.delete(e);continue;}
   const im=magicSheet(e.id);if(!im?.complete||!im.naturalWidth)continue;
   entry.start=now;entry.visual={...e,born:now,until:now+(e.until-e.born)};
  }
  if(now>=entry.visual.until){vineVisuals.delete(e);continue;}
  drawMagicTimeline(entry.visual);
 }
}
const fieldEffects=drawCaptureEffects;drawCaptureEffects=function(){fieldEffects();
 for(const e of world.ballVisuals||[])drawMagicTimeline(e);
 for(const e of world.nativeEffects||[]){if(vineFX(e.id)||e.z!==world.player.z||e.born>world.clock||e.until<=world.clock||!world.nativeEffectCasterValid(e)||world.isCaptureEffect(e.id))continue;drawMagicTimeline(e);}
 drawVineEffects();
};
function closeFieldCommands(){if($('fieldDialog').open)$('fieldDialog').close();syncOverlayPause();}
function hmCooldownLabel(ms){const seconds=Math.ceil(Math.max(0,Number(ms)||0)/1000);return seconds?' · Hồi '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):'';}
function appendTownTeleportCommands(add){if(!world.hasHM('Teleport'))return;for(const id of D.sourceMovements.teleport.townIds){const town=D.sourcePlaces.towns.find(t=>t.id===id);if(town)add('Dịch chuyển · '+town.name+hmCooldownLabel(world.storyState().townTeleportCooldown),()=>world.teleportToTown(id),world.canTownTeleport(id));}}
function openFieldCommands(townOnly=false){closeOwnedWindows();const dialog=$('fieldDialog'),box=$('fieldCommands'),title=townOnly?'Teleport · Chọn thành phố':'Lệnh Pokémon';dialog.querySelector('h2').textContent=title;dialog.setAttribute('aria-label',title);box.replaceChildren();const add=(text,run,enabled=true)=>{const b=document.createElement('button');b.textContent=text;b.disabled=!enabled;b.onclick=async()=>{closeFieldCommands();await run();save();motion.clear();renderUI();};box.append(b);};
 if(townOnly){appendTownTeleportCommands(add);dialog.showModal();syncOverlayPause();return true;}
 const camp=document.createElement('button');camp.id='fieldCampButton';camp.type='button';camp.textContent='Dựng lều · nghỉ qua thời gian';camp.onclick=()=>{closeFieldCommands();openCamp();};box.append(camp);
 add('Ra lệnh đến điểm / cắt cây / phá đá / đào / rung cây',()=>armOtherOrder());
 if(world.travelState())add('Xuống Pokémon / xuống xe',()=>world.endTravel());else{for(const [mode,name]of [['ride','Cưỡi Pokémon'],['fly','Bay'],['surf','Lướt sóng']])if(D.content.mounts[mode]?.[world.form().key])add(name,()=>world.beginTravel(mode));if(world.itemCount(805)+world.itemCount(803)>0)add('Xe đạp',()=>world.toggleBike());}
 if(world.travelState()?.mode==='fly'){add('Bay lên một tầng',()=>world.changeAltitude(-1));add('Hạ xuống một tầng',()=>world.changeAltitude(1));}
 const terrain=world.terrainAt(world.player.x,world.player.y,world.player.z);if(terrain.includes('water')||terrain.includes('underwater'))add(terrain.includes('water')?'Lặn xuống':'Nổi lên',()=>world.dive(terrain.includes('water')?1:-1),world.storageValue(50013)>=4);
 if(Number(world.storageValue(60003))>0)add('Rời Safari',()=>world.leaveSafari());
 if(world.storyState().arena?.active)add('Rời đấu trường',()=>world.leaveColiseum());
 if(world.nearestPc()&&world.form().key==='porygon')add('Vào không gian ảo',()=>world.enterDigitalRealm());if(world.storyState().digitalRealmOrigin)add('Rời không gian ảo',()=>world.leaveDigitalRealm());
 add('Trang phục mặc định',()=>{world.storyState().outfit=null;return true;});for(const outfit of D.content.clothes||[])if(world.storageValue(outfit.id)>0)add(outfit.name,()=>{world.storyState().outfit=world.storyState().sex===1?outfit.male:outfit.female;return true;});
 if(world.hasHM('Flash'))add(world.flashLight()?'Tắt Flash':'Dùng Flash',()=>world.toggleFlash(),world.canUseFlash());
 if(world.hasHM('Blink')){const cd=world.storyState().blinkCooldown||0;add('Blink đến điểm chọn'+hmCooldownLabel(cd),()=>armOtherOrder('blink'),cd<=0);}
 appendTownTeleportCommands(add);
 for(const entry of world.bagEntries().filter(i=>i.kind==='rod'&&i.count>0)){add('Câu bằng '+entry.name,()=>useQuickFieldTool(entry.id));if(world.itemCount(65001)>0)add('Câu không mồi · '+entry.name,()=>useQuickFieldTool(entry.id,{bait:false}));}
 if(world.itemCount(2120)>0)add('Dùng dây thừng',()=>useQuickFieldTool(2120));
 // direction.lua t1–t4: display compass directions to match native direction IDs.
 if(world.summoned&&!world.travelState()){
  const actor=world.pet,member=world.team[world.active],owner=world;
  const ready=()=>owner===world&&world.pet===actor&&world.summoned&&world.team[world.active]===member&&member.hp>0&&!world.travelState()&&!world.fieldOrderDenied();
  for(const [dir,label] of ['Bắc ↑','Đông →','Nam ↓','Tây ←'].entries()){
   add('Quay Pokémon về '+label,async()=>{
    await new Promise(resolve=>setTimeout(resolve,100));
    if(!ready())return;
    actor.dir=dir;actor.facing8=[4,2,0,6][dir];
   },ready());
  }
 }
 $('fieldDialog').showModal();syncOverlayPause();
}
$('closeField').onclick=closeFieldCommands;$('fieldDialog').addEventListener('cancel',e=>{e.preventDefault();closeFieldCommands();});
let otherHold=null,otherHeld=false;$('otherButton').addEventListener('pointerdown',()=>{otherHeld=false;otherHold=setTimeout(()=>{otherHeld=true;openFieldCommands();},550);});for(const event of ['pointerup','pointercancel','lostpointercapture'])$('otherButton').addEventListener(event,()=>clearTimeout(otherHold));$('otherButton').addEventListener('contextmenu',e=>{e.preventDefault();openFieldCommands();});const otherClick=$('otherButton').onclick;$('otherButton').onclick=()=>{if(otherHeld){otherHeld=false;return;}otherClick();};$('otherButton').title='Other · Chạm để ra lệnh, chọn bản thân để Teleport, giữ để chọn khả năng';
function executeOther(x,y){const p={x,y,z:world.player.z};
 // Self Order is the town picker, including the R3 auto-Blink route.
 // A pending rope action and existing riding/flying exit keep their semantics.
 if(world.distance(world.player,p)===0&&!world.ropeArmed&&!world.travelState()&&world.summoned&&world.team[world.active]?.hp>0&&world.hasHM('Teleport')){world.blinkArmed=false;return openFieldCommands(true);}
 if(world.blinkArmed){world.blinkArmed=false;return world.blink?.(p);}
 if(world.ropeArmed){world.ropeArmed=false;return world.useRope?.(p);}
 const f=world.furnitureAt(x,y,p.z);if(f)return world.pickFurniture(f);
 if(world.distance(world.player,p)===0){if(world.travelState())return world.endTravel();return world.beginTravel(D.content.mounts.fly[world.form().key]?'fly':'ride');}
 if(world.summoned&&world.distance(world.pet,p)===0){if(world.hasHM('Flash'))return world.toggleFlash();return false;}
 const wild=world.wild.find(w=>w.alive&&world.distance(w,p)===0);if(wild){if(['ditto','mew'].includes(world.species().key)){world.selectTarget(wild.id);return world.cast(0);}return world.controlMind?.(wild)||false;}
 return world.orderPet(x,y);
}
let pendingMapAction=null;
function navigateMapAction(ref){if(world.distance(world.player,ref)<=1){
 const result=world.useMapAction(ref);
 if(ref.binding.value==='dough.lua')return result.then(ok=>{if(ok)save();renderUI();return ok;});
 return result;
}const route=world.findPathFrom(world.player,ref.x,ref.y,ref.z,16000,(x,y)=>world.distance({x,y,z:ref.z},ref)<=1);if(route.length){world.path=route;pendingMapAction=ref;pendingTalk=null;pendingPc=null;return true;}world.message('Không tìm được lối đến đồ vật.');return false;}
const compactContent=renderCompactHUD;renderCompactHUD=function(){compactContent();if(!world.storyState().sourceStarterV013){world.story.sourceStarterV013=true;if(world.itemCount(13097)<1)world.addItem(13097,1); // Rope now earned at Mark; never remove existing owned rope.
save();}if(pendingMapAction&&!world.path.length&&!paused){const ref=pendingMapAction;pendingMapAction=null;world.useMapAction(ref).then(()=>{save();motion.clear();renderUI();});}if(world.gymBattle&&$('npcDialog').open)closeNpc();};
const cleanOwned=closeOwnedWindows;closeOwnedWindows=function(){closeFieldCommands();cleanOwned();};
const detailContent=renderBagDetail;renderBagDetail=function(){detailContent();const item=world.bagEntries().find(i=>i.id===selectedBagItem);if(!item)return;const labels={evolution:'Tiến hóa Pokémon phù hợp khi đủ cấp hoặc đủ đá.',revive:'Hồi sinh Pokémon đã xỉu về đầy HP. Không dùng trong gym.',medicine:'Chữa các trạng thái bất lợi.',candy:'Tăng một cấp cho Pokémon, tối đa cấp 100.',rod:'Tự tìm nước trong 5 ô. Chờ cá cắn câu rồi giật cần; không mồi chỉ gặp Magikarp. Có thể gắn vào ô dùng nhanh.',rope:'Chọn điểm dây thừng ở cửa hang. Có thể gắn vào ô dùng nhanh.',bike:'Lên hoặc xuống xe đạp trên đất.',boost:'Dùng tại máy Boost sau nghiên cứu Eltie. Tối đa +50.',box:'Mở hộp để nhận một Pokémon theo hệ của hộp.'};const description=$('bagDetail').querySelector('.itemDescription');if(labels[item.kind])description.textContent=labels[item.kind];if(item.kind==='bag')description.textContent='Trang bị '+item.capacity+' ô: dùng một túi trong hành trang. Thay túi sẽ mất túi cũ; vật phẩm đang có được giữ nguyên.';
 if(['revive','medicine','candy','rod','bike','box','bag','rope','furniture','package'].includes(item.kind)){const row=document.createElement('div');row.className='itemTargetRow';const select=document.createElement('select');select.setAttribute('aria-label','Pokémon nhận vật phẩm');world.team.forEach((m,i)=>{const o=document.createElement('option');o.value=i;o.textContent=world.catalog[m.key].name+' · Cấp '+m.level+' · HP '+Math.ceil(m.hp)+'%';select.append(o);});select.value=world.active;if(['revive','medicine','candy'].includes(item.kind))row.append(select);const b=document.createElement('button');b.textContent=item.kind==='bag'?'Trang bị túi':'Dùng '+item.name;if(item.kind==='bag'&&world.storyState().equippedBag===item.id){b.textContent='Đang trang bị';b.disabled=true;}b.onclick=()=>{const ok=world.isQuickTool(item.id)?useQuickFieldTool(item.id):world.useBagItem(item.id,Number(select.value));save();if(ok){closeBag();motion.clear();skillSignature='';teamSignature='';}else{bagSignature='';renderBagWidgets();}renderUI();};row.append(b);$('bagDetail').append(row);}
};
const originalInfo=renderPokemonInfo;renderPokemonInfo=function(){originalInfo();const m=world.team[inspectedMember];if(m.boost)$('infoSummary').textContent+=' · Boost +'+m.boost;if(m.nickname)$('infoName').textContent=m.nickname+' · '+pokemonDisplayName(world.catalog[m.key]);const canEvolve=inspectedMember===world.active&&world.summoned&&m.hp>0,ready=canEvolve?world.readyEvolutions(inspectedMember):[];$('infoSummon').hidden=ready.length>0;for(const rule of ready){const button=document.createElement('button');button.className='evolvePokemon';button.textContent='Tiến hóa → '+world.catalog[rule.target].name;button.onclick=()=>{const member=world.team[inspectedMember],index=world.team.indexOf(m);if(member!==m||index<0)return;const id=rule.trigger||rule.items[0]?.[0];if(world.evolveMember(id,index)){save();motion.clear();skillSignature='';teamSignature='';renderPokemonInfo();resetPokemonInfoScroll();renderUI();}};$('infoEvolution').append(button);}};
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeFieldCommands();});

const beforeCampaignNpc=openNpc;
function openCampaignNpc(npc,feedback=''){
 const {id}=npc;
 const offer=world.campaignOffer(id);
 if(!offer)return false;
 closeOwnedWindows();world.setAutoAttack(false);world.cancelTarget();world.path=[];activeNpc=id;
 $('npcName').textContent=npc.name;$('npcPortrait').src=npc.src;$('npcRole').textContent='Hành trình';
 const text=$('npcText'),actions=$('npcActions'),paragraph=document.createElement('p');
 paragraph.textContent=offer.text;text.replaceChildren(paragraph);actions.replaceChildren();
 if(feedback){
  const status=document.createElement('p');status.setAttribute('role','status');status.textContent=feedback;text.append(status);
 }
 if(offer.action){
  const button=document.createElement('button');
  button.textContent=offer.label;
  button.onclick=()=>{
   const ok=world.campaignAction(id,offer.action);
   const feedback=!ok||['athena-reward','lorelei-reward'].includes(offer.action)?world.events.at(-1):'';
   if(ok)save();
   renderUI();
   if(world.gymBattle)closeNpc();
   else openCampaignNpc(npc,feedback);
  };
  actions.append(button);
 }
 $('npcDialog').showModal();syncOverlayPause();return true;
}
openNpc=function(id){
 const npc=world.npcs.find(n=>n.id===id);
 return npc?.role==='campaign'?openCampaignNpc(npc):beforeCampaignNpc(id);
};
const questBeforeCampaign=npcHasQuest;npcHasQuest=function(npc){if(npc?.role==='campaign')return !!world.campaignOffer(npc.id)?.action;return questBeforeCampaign(npc);};

const contentDraw=draw;draw=function(){contentDraw();if(world.player.z>=8&&!lightingFlashComposed){ctx.save();ctx.setTransform(1,0,0,1,0,0);const x=width/2,y=height/2,r=Math.min(width,height)*.65,g=ctx.createRadialGradient(x,y,Math.min(60,r*.5),x,y,r);g.addColorStop(0,'rgba(5,10,20,0)');g.addColorStop(1,'rgba(5,10,20,.36)');ctx.fillStyle=g;ctx.fillRect(0,0,width,height);ctx.restore();}};
const statusLabels={sleep:'Ngủ',freeze:'Đóng băng',poison:'Độc',burn:'Bỏng',paralyze:'Tê liệt',root:'Trói',silence:'Câm lặng',confusion:'Rối loạn',fear:'Hoảng sợ',seed:'Hạt hút máu',exposed:'Giảm giáp',weaken:'Giảm công',blind:'Giảm chính xác'};const statusHud=renderCompactHUD;renderCompactHUD=function(){statusHud();const member=world.team[world.active],statuses=Object.keys(member.statuses||{}).filter(k=>member.statuses[k]?.remaining>0);if(statuses.length)$('allyStatus').textContent+=' · '+statuses.map(k=>statusLabels[k]||k).join(', ');};
