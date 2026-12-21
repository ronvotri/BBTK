'use strict';
const $=id=>document.getElementById(id),D=GAME_DATA,TYPE={normal:'Thường',fire:'Lửa',water:'Nước',grass:'Cỏ',electric:'Điện',ice:'Băng',fighting:'Giác đấu',poison:'Độc',ground:'Đất',flying:'Bay',psychic:'Siêu linh',bug:'Bọ',rock:'Đá',ghost:'Ma',dragon:'Rồng',steel:'Thép',dark:'Bóng tối'};
const COLOR={fire:'#df7a55',water:'#68a4de',grass:'#77b85d',electric:'#e6c85b',psychic:'#ce83af',ice:'#87ced9',poison:'#a581ce',ground:'#baa06e',rock:'#a79c74',flying:'#90aee1',bug:'#9eaf58',ghost:'#9581b8',dragon:'#9f8ae3'};
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STORAGE='pokebbtk-standalone-v001';let saved=null;
try{saved=JSON.parse(localStorage.getItem(STORAGE)||'null');}catch{}
let world=new BBTKCore.World(D,saved),atlases=[],portraitCache={},keys=new Set(),paused=false,last=0,walkAt=0,uiAt=0,saveAt=0,selectedDex='pikachu';
let walkWorld=null,walkFloor=null,walkRetry=false,walkIntent='',pathBlockedAt=null;
const spriteImages={},motion=new BBTKMotion.Motion();let viewPlayer={...world.player},trainerImage=null;
const pmdUsage=new Map(),pmdStats={released:0,failures:0};
 // The startup preload and the lazy renderer share one usage registry.
 // A stale image callback may not delete or refresh a newer replacement.
 function releasePmdImage(key,expected=spriteImages[key]){
  if(spriteImages[key]!==expected)return false;
  pmdUsage.delete(key);if(!expected)return false;
  delete spriteImages[key];expected.onload=expected.onerror=null;expected.removeAttribute('src');
  pmdStats.released++;return true;
 }
function pmdImage(id,name){const key=id+':'+name;const meta=D.pkmsvvSprites?.[id]?.[name];if(!meta)return null;pmdUsage.set(key,performance.now());if(spriteImages[key])return spriteImages[key];const im=new Image();spriteImages[key]=im;im.onload=()=>{if(spriteImages[key]!==im)return;teamSignature='';if(document.body.dataset.ready==='true'){if($('dex').open){for(const node of $('dexList').querySelectorAll('[data-dexid="'+id+'"] img.portrait'))node.src=portrait(D.species.find(s=>s.id===Number(id)));}if($('partyDialog').open)for(const button of $('partyList').children){const member=world.team[Number(button.dataset.member)];if(member&&world.catalog[member.key].id===Number(id))button.querySelector('img').src=portrait(world.catalog[member.key]);}}};im.onerror=()=>{if(spriteImages[key]===im){pmdStats.failures++;releasePmdImage(key,im);}};im.src=meta.src;return im;}
let spritePruneAt=0;
function pruneSprites(now=performance.now()){
 if(now<spritePruneAt)return;spritePruneAt=now+10000;
 const ids=new Set(world.team.map(m=>world.catalog[m.key].id));
 // Retain the previous nearby-species policy, including fainted catchable
 // creatures and the displayed transformed form of the current companion.
 if(world.summoned)ids.add(world.form().id);
 for(const w of world.wild)if((w.alive||world.isCatchable(w))&&world.distance(world.player,w)<24)ids.add(world.catalog[w.name].id);
 for(const [key,lastUsed]of pmdUsage){
  if(!spriteImages[key]){pmdUsage.delete(key);continue;}
  if(!ids.has(Number(key.split(':')[0]))&&now-lastUsed>60000)releasePmdImage(key);
 }
}
const canvas=$('map'),ctx=canvas.getContext('2d');let width=0,height=0,zoom=2,centerX=0,centerY=0;
function image(key){
  if(!key)return '';
  if(portraitCache[key])return portraitCache[key];
  const m=D.images[key];if(!m)return '';
  const c=document.createElement('canvas');c.width=m.w;c.height=m.h;c.getContext('2d').drawImage(atlases[m.atlas],m.x,m.y,m.w,m.h,0,0,m.w,m.h);
  return portraitCache[key]=c.toDataURL('image/png');
}
// Isolate atlas rectangles before scaling: GPU sampling must not read adjacent sprites.
// Match native sheet/cell cache policy: hot atlas crops remain resident,
 // and decoded RGBA cost is bounded independently of entry count.
const artCrops=new BBTKNativeWorld.Cache(384,8*1024*1024);
artCrops.onDelete=c=>{c.width=c.height=0;};
function artSprite(key){const meta=D.images[key];if(!meta)return null;if(meta.src)return spriteImages['art:'+key];let c=artCrops.get(key);if(c)return c;const source=atlases[meta.atlas];if(!source)return null;c=document.createElement('canvas');c.width=meta.w;c.height=meta.h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(source,meta.x,meta.y,meta.w,meta.h,0,0,meta.w,meta.h);artCrops.set(key,c,meta.w*meta.h*4);return c;}
// Do not decode/crop atlas art outside the actual canvas. Multi-floor clinics
// otherwise cycle more than384 distinct crops through the same bounded LRU
// every frame. Offscreen emitters still participate in lighting below.
function atlasArtOutside(m,x,y){return (x+32-m.dx)*zoom<-2||(y+32-m.dy)*zoom<-2||(x+32-m.w-m.dx)*zoom>width+2||(y+32-m.h-m.dy)*zoom>height+2;}
// Ground artwork already uses integer canvas-pixel destinations. Share the
// identity transform for this ground-only pass; mixed depth/actors retain
// their own transform and the exact original ordering and lighting calls.
let pixelArtBatch=false;
function withPixelArtBatch(run){
 if(pixelArtBatch)return run();
 ctx.save();pixelArtBatch=true;
 try{ctx.setTransform(1,0,0,1,0,0);return run();}finally{pixelArtBatch=false;ctx.restore();}
}
function drawPixelArt(im,x,y,w,h){
 if(pixelArtBatch){ctx.drawImage(im,x,y,w,h);return;}
 ctx.save();try{ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(im,x,y,w,h);}finally{ctx.restore();}
}
function art(key,x,y,tileX=0,tileY=0,tileZ=world.player.z){if(drawAnimatedWorldArt(key,x,y,tileX,tileY,tileZ)){lightingAt('item',key,x,y,tileZ);return true;}if(key?.startsWith('native:')){const drawn=drawNativeArt(key.split(':')[1],x,y);if(drawn)lightingAt('item',key,x,y,tileZ);return drawn;}const m=D.images[key];if(!m)return;if(atlasArtOutside(m,x,y)){lightingAt('item',key,x,y,tileZ);return true;}const im=artSprite(key);if(!im)return;const left=(x+32-m.w-m.dx)*zoom,top=(y+32-m.h-m.dy)*zoom,dx=Math.round(left),dy=Math.round(top),w=Math.round(left+m.w*zoom)-dx,h=Math.round(top+m.h*zoom)-dy;drawPixelArt(im,dx,dy,w+(m.ground?1:0),h+(m.ground?1:0));lightingAt('item',key,x,y,tileZ);return true;}
function tileScreen(x,y,z=world.player.z){const offset=z-world.player.z;return [(x+offset-viewPlayer.x)*32+centerX,(y+offset-viewPlayer.y)*32+centerY];}
function screen(x,y,z=world.player.z){const offset=z-world.player.z;return [Math.round(((x+offset-viewPlayer.x)*32+centerX)*zoom)/zoom,Math.round(((y+offset-viewPlayer.y)*32+centerY)*zoom)/zoom];}
function portrait(species){
  const key='pmd:'+species.id;if(portraitCache[key])return portraitCache[key];
  const meta=D.pkmsvvSprites?.[species.id]?.Idle,im=pmdImage(species.id,'Idle');
  if(!meta||!im?.complete||!im.naturalWidth)return image(species.portrait);
  const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  const scale=Math.min(1.8,54/Math.max(meta.ay,24));g.drawImage(im,0,0,meta.w,meta.h,32-meta.ax*scale,57-meta.ay*scale,meta.w*scale,meta.h*scale);
  return portraitCache[key]=c.toDataURL('image/png');
}
// Hit regions are read-only geometry from the same last-drawn frame, not
// logical destination tiles. Never change sprite scale or collision geometry.
let renderedWildHits=[],renderedWildActors=new Set(),renderedWildWorld=null;
function rememberWildHit(actor,species,id,x,y,nameY,label){
 if(!id.startsWith('wild:')||actor.z!==world.player.z)return;
 const g=creatureSizeGeometry(actor,species,id);
 const rotated=actor.fainted&&!g?.look&&!g?.fallback,w=Math.max(24,rotated?(g?.height||32):(g?.width||32)),h=Math.max(24,rotated?(g?.width||32):(g?.height||32));
 const bottom=rotated?y+22+h/2:y+32,cx=x+16;
 ctx.font='9px "Segoe UI"';const nameWidth=Math.max(32,Math.min(120,ctx.measureText(actor.fainted?'Đã xỉu':label).width+14));
 const body={left:cx-w/2,right:cx+w/2,top:bottom-h,bottom},name={left:cx-nameWidth/2,right:cx+nameWidth/2,top:nameY-9,bottom:nameY+6};
 if(body.right<0||body.left>width/zoom||body.bottom<0||body.top>height/zoom)return;
 renderedWildHits.push({actor,body,name,cx,cy:y+16});renderedWildActors.add(actor);
}
function canPickWild(w){return !!(w&&w.z===world.player.z&&world.wild.includes(w)&&(w.alive||world.isCatchable(w))&&world.distance(world.player,w)<=12&&!world.safe(w));}
function pickRenderedWild(px,py,padding=0){
 if(renderedWildWorld!==world)return null;
 const contains=(r,n=0)=>px>=r.left-n&&px<=r.right+n&&py>=r.top-n&&py<=r.bottom+n;
 const hits=renderedWildHits.filter(h=>canPickWild(h.actor)).map((h,i)=>({h,i,rank:contains(h.body)?0:contains(h.name)?1:padding&&contains(h.body,padding)?2:99,distance:Math.hypot(px-h.cx,py-h.cy)})).filter(x=>x.rank<99);
 hits.sort((a,b)=>a.rank-b.rank||a.distance-b.distance||b.i-a.i);
 return hits[0]?.h.actor||null;
}
// Normal and current Shiny use exactly the same frame selection and draw path.
function pmdCreatureTexture(species,name){return species.shinyPmdKey?shinyPmdImage(species,name):pmdImage(species.id,name);}
function drawPmdCreature(species,x,y,position,moving,nativeLook=null,key=null){
 const animations=D.pkmsvvSprites?.[species.id];if(!animations)return false;
    let visual=BBTKMotion.actorAnimation(position,moving,world.clock);
    if(!animations[visual.name])visual={name:'Idle',age:world.clock,loop:true};
    let meta=animations[visual.name],im=pmdCreatureTexture(species,visual.name);
    if((!im?.complete||!im.naturalWidth)&&visual.name!=='Idle'&&animations.Idle){
      visual={name:'Idle',age:world.clock,loop:true};meta=animations.Idle;im=pmdCreatureTexture(species,'Idle');
    }
    const frame=position.fainted?0:BBTKMotion.frameAt(meta,visual.age,visual.loop);
    const direction=position.facing8??[4,2,0,6][position.dir??2],row=Math.min(direction,meta.r-1);
    const scale=1;
    if(im?.complete&&im.naturalWidth){lightingActor(nativeLook,x,y,position,key);if(position.fainted){ctx.save();ctx.globalAlpha=.86;ctx.translate(x+16,y+22);ctx.rotate(Math.PI/2);ctx.drawImage(im,frame*meta.w,row*meta.h,meta.w,meta.h,-meta.w*scale/2,-meta.h*scale/2,meta.w*scale,meta.h*scale);ctx.restore();}else ctx.drawImage(im,frame*meta.w,row*meta.h,meta.w,meta.h,x+16-meta.ax*scale,y+30-meta.ay*scale,meta.w*scale,meta.h*scale);return true;}
 return false;
}
function drawCreature(position,species,label,hp,color,selected=false,id='player',muted=false){
  const smooth=position.fainted?position:id==='player'?viewPlayer:motion.sample(id,position,world.clock);
  const [x,y]=screen(smooth.x,smooth.y,position.z),key=species?.outfit?.[position.dir??2];
  if(species||id==='player'){const shadow=creatureShadowGeometry(position,species,id,smooth);if(shadow){ctx.fillStyle='rgba(6,16,28,'+shadow.alpha+')';ctx.beginPath();ctx.ellipse(shadow.x,shadow.y,shadow.rx,shadow.ry,0,0,Math.PI*2);ctx.fill();}}
  if(selected){const catching=armedBallSlot!==null&&world.isCatchable(position);ctx.save();ctx.strokeStyle=catching?'rgba(255,214,70,.95)':'rgba(230,115,125,.55)';ctx.fillStyle=catching?'rgba(255,214,70,.14)':'rgba(245,135,145,.06)';ctx.lineWidth=catching?2:1;ctx.beginPath();ctx.ellipse(x+16,y+28,17,6,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();}
  ctx.save();
  // Cosmetic only, on the actual companion sprite. Keep nameplate,
  // shadow, selection hitbox, tile, lighting logic and native pose intact.
  const naturePose=id==='pet'&&!muted?world.natureIdlePose?.(smooth.moving):null;
  if(naturePose&&(naturePose.dx||naturePose.dy))ctx.translate(naturePose.dx,naturePose.dy);
  applyCreatureSize(position,species,id,x,y);
  const animations=species&&D.pkmsvvSprites?.[species.id];
  const nativeLook=species?.shinyPmdKey?null:(world.sourceVisualOutfit?.(position)||species?.sourceLook||(id==='player'?world.trainerOutfit?.():null));
  if(nativeLook&&drawNativeCreature(nativeLook,x,y,position,smooth.moving)){}else if(species?.shinyFallbackKey){drawShinyFallbackCreature(species,x,y,position,smooth.moving);}else if(animations){
    drawPmdCreature(species,x,y,position,smooth.moving,nativeLook,key);
  }else if(key){if(art(key,x,y))lightingActor(nativeLook,x,y,position,key);}else if(species?.portrait){if(art(species.portrait,x,y))lightingActor(nativeLook,x,y,position,key);}else if(trainerImage){
    const meta=D.trainerSheet,frame=smooth.moving&&meta.n>1?1+Math.floor(world.clock/125)%(meta.n-1):0;
    ctx.drawImage(trainerImage,frame*meta.w,(position.dir??2)*meta.h,meta.w,meta.h,x+32-meta.w,y+32-meta.h,meta.w,meta.h);lightingActor(nativeLook,x,y,position);
  }else{if(art(D.trainer[position.dir??2],x,y))lightingActor(nativeLook,x,y,position,D.trainer[position.dir??2]);}
  ctx.restore();
  if(species?.shiny&&!muted&&!position.fainted)drawShinyAura(position,species,id,x,y);
  if(muted)return;
  const nameY=creatureNameY(position,species,id,y);
  rememberWildHit(position,species,id,x,y,nameY,label);
  ctx.font='9px "Segoe UI"';ctx.textAlign='center';ctx.lineWidth=2;ctx.strokeStyle='#06101c';ctx.strokeText(position.fainted?'Đã xỉu':label,x+16,nameY);ctx.fillStyle=position.fainted?'#f1d395':color;ctx.fillText(position.fainted?'Đã xỉu':label,x+16,nameY);if(position.fainted)return;
  ctx.fillStyle='#172536';ctx.fillRect(x,nameY+3,32,3);ctx.fillStyle=color;ctx.fillRect(x,nameY+3,32*Math.max(0,hp)/100,3);
}
// Rendering and hit testing share one camera. Combat must not shrink the pet leash or target acquisition.
const cameraInMs=440,cameraHoldMs=2000,cameraOutMs=1100;
let baseZoom=2,combatBlend=0,cameraOwner=null,cameraTick=0,cameraReleaseAt=null;
function wildCombat(){
 const w=world,t=w.target;
 if(w.gymBattle||w._practice||w.story?.arena?.active||w.travelState?.()||w.safe(w.player))return false;
 const wild=a=>a?.alive&&a.z===w.player.z&&!a.gym&&!a.arena&&!a.campaign&&!a.sourceColiseum;
 if(w.summoned&&wild(t)&&!w.manualTargetHeld?.()&&w.distance(w.player,t)<=12&&!w.safe(t))return true;
 return w.wild.some(a=>a.attackAt>0&&wild(a)&&w.isRetaliationTarget(a)&&!w.safe(a));
}
function updateWorldCamera(){
 const now=world.clock;
 if(cameraOwner!==world||now<cameraTick){
  cameraOwner=world;combatBlend=0;cameraTick=now;cameraReleaseAt=null;
 }
 // Freeze the current framing through short gaps between enemies.
 if(wildCombat()){
  cameraReleaseAt=null;
  combatBlend=Math.min(1,combatBlend+(now-cameraTick)/cameraInMs);
 }else{
  cameraReleaseAt??=now+cameraHoldMs;
  const elapsed=Math.max(0,now-Math.max(cameraTick,cameraReleaseAt));
  combatBlend=Math.max(0,combatBlend-elapsed/cameraOutMs);
 }
 cameraTick=now;
 const ease=combatBlend*combatBlend*(3-2*combatBlend);
 zoom=baseZoom*(1+.1*ease);
 centerX=width/zoom/2-16;centerY=height/zoom/2-35;
}
function resize(){const r=canvas.getBoundingClientRect();width=Math.floor(r.width);height=Math.floor(r.height);if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;baseZoom=(matchMedia('(pointer:coarse)').matches||width<=900)?(width<520||innerHeight<520?1.25:1.5):2;updateWorldCamera();ctx.imageSmoothingEnabled=false;}
function companionViewportContains(actor){
 if(actor.z!==world.player.z)return false;
 if(!width||!height||!zoom)return true;
 const x=(actor.x-world.player.x)*32+(width/baseZoom/2-16),y=(actor.y-world.player.y)*32+(height/baseZoom/2-35);
 return x>=0&&y>=0&&x+32<=width/baseZoom&&y+32<=height/baseZoom;
}
function farmViewportContains(actor){if(!width||!height)return true;const center=viewPlayer.z===world.player.z&&world.distance(viewPlayer,world.player)<=1?viewPlayer:world.player;const x=(actor.x-center.x)*32+(width/baseZoom/2-16),y=(actor.y-center.y)*32+(height/baseZoom/2-35);return x>=0&&y>=0&&x+32<=width/baseZoom&&y+32<=height/baseZoom;}
// Manual candidate acquisition must work immediately after a spawn, a
// character import or a viewport change, before a new render has completed.
// Prefer the real drawn body when available; an intersecting current tile
// supplies a bounded fallback. Direct sprite taps still use last-drawn hits.
function manualViewportContains(actor){
 if(actor.z!==world.player.z)return false;
 if(renderedWildWorld===world&&renderedWildActors.has(actor))return true;
 if(!width||!height)return false;
 const center=viewPlayer.z===world.player.z&&world.distance(viewPlayer,world.player)<=1?viewPlayer:world.player;
 const x=(actor.x-center.x)*32+(width/baseZoom/2-16),y=(actor.y-center.y)*32+(height/baseZoom/2-35);
 return x<width/baseZoom&&x+32>0&&y<height/baseZoom&&y+32>0;
}
function draw(){
  updateWorldCamera();
  weatherBegin();
  lightingBegin();
  renderedWildHits=[];renderedWildActors.clear();renderedWildWorld=world;resetNpcHits();
  world.farmViewportContains=farmViewportContains;
  world.manualViewportContains=manualViewportContains;
  viewPlayer=motion.sample('player',world.player,world.clock);
  // One shared pixel phase for the whole world, including animated water and
  // overhanging sprites. Do not accumulate independent fractional camera offsets.
  viewPlayer={...viewPlayer,x:Math.round(viewPlayer.x*32*zoom)/(32*zoom),y:Math.round(viewPlayer.y*32*zoom)/(32*zoom)};
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#08111c';ctx.fillRect(0,0,width,height);ctx.scale(zoom,zoom);ctx.imageSmoothingEnabled=false;
  const p=world.player,rx=Math.ceil(width/zoom/64)+3,ry=Math.ceil(height/zoom/64)+4;
  const floors=BBTKWorld.visibleFloors(p.z);
  const drawFloor=(floor,muted=false)=>{
    const offset=floor-p.z,depth=[];
    withPixelArtBatch(()=>{for(let y=p.y-offset-ry;y<=p.y-offset+ry;y++)for(let x=p.x-offset-rx;x<=p.x-offset+rx;x++){
      const tile=world.tileAt(x,y,floor);if(!tile)continue;const [sx,sy]=tileScreen(x,y,floor);
      tile.art.forEach((key,index)=>{if(!D.images[key]&&!key.startsWith('native:'))return;if(D.images[key]?.ground||key.startsWith('native:')&&D.content?.images[key.split(':')[1]]?.ground)art(key,sx,sy,x,y,floor);else depth.push({y:y*32+31,x,order:index,pixelArt:true,draw:()=>art(key,sx,sy,x,y,floor)});});
    }});
    const addCreature=(actor,species,label,hp,color,selected,id)=>{const pos=actor.fainted?actor:id==='player'?viewPlayer:motion.sample(id,actor,world.clock);depth.push({y:pos.y*32+31,x:pos.x,order:100,draw:()=>drawCreature(actor,species,label,hp,color,selected,id,muted)});};
    for(const c of world.wild)if((c.alive||world.isCatchable(c))&&c.z===floor&&Math.abs(c.x+offset-p.x)<=rx+6&&Math.abs(c.y+offset-p.y)<=ry+6)addCreature(c,world.wildSpecies?.(c)||world.catalog[c.name],(world.wildSpecies?.(c)||world.catalog[c.name]).name,world.hpPercent(c),c.shinyKey?'#d9b13e':'#d58b80',!muted&&world.target===c,'wild:'+c.id);
    if(!muted){if(world.summoned)addCreature(world.pet,world.form(),world.form().name,world.team[world.active].hp,'#84c3a0',false,'pet');addCreature(p,null,'Bạn',p.hp,'#b3d7f3',false,'player');}
    drawTownNpcs(depth,floor,muted);drawCampTent(depth,floor,muted);depth.sort((a,b)=>a.y-b.y||a.x-b.x||a.order-b.order);
    // Keep the exact sorted draw order. Only adjacent pixel-art commands
    // share the transform; restore it before every actor/label/shader.
    for(let i=0;i<depth.length;){
      if(!depth[i].pixelArt){depth[i++].draw();continue;}
      withPixelArtBatch(()=>{while(i<depth.length&&depth[i].pixelArt)depth[i++].draw();});
    }
  };
  for(const floor of floors)if(floor!==p.z)drawFloor(floor,true);
  if(floors.length>1){ctx.fillStyle='rgba(125,132,143,.22)';ctx.fillRect(0,0,width/zoom,height/zoom);}
  drawFloor(p.z);
  lightingPetFlash();
  for(const e of world.effects||[]){if(e.z!==p.z)continue;if(e.nativeId!==undefined&&!world.isCaptureEffect(e.nativeId)){const native=nativeImage('effects',e.nativeId);if(native?.complete&&native.naturalWidth)continue;}const [x,y]=screen(e.x,e.y),[sx,sy]=screen(e.from.x,e.from.y),progress=(world.clock-e.born)/(e.until-e.born);ctx.strokeStyle=COLOR[e.type]||'#cddbeb';ctx.globalAlpha=1-progress;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(sx+16,sy+14);ctx.lineTo(x+16,y+14);ctx.stroke();ctx.beginPath();ctx.arc(x+16,y+16,5+progress*18,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}
  drawCaptureEffects();
  lightingFinish();
  drawWeather();
  drawQuestMarkers();
  drawCaptureReactions();
  for(const popup of world.popups||[]){if(popup.z!==p.z)continue;const [x,y]=screen(popup.x,popup.y),t=(world.clock-popup.born)/(popup.until-popup.born);ctx.globalAlpha=1-t;ctx.font='bold 13px "Segoe UI"';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#06101c';ctx.strokeText(popup.text,x+16,y-15-t*23);ctx.fillStyle=popup.color;ctx.fillText(popup.text,x+16,y-15-t*23);ctx.globalAlpha=1;}
}
// Manual input feedback only. Do not buffer or auto-repeat attacks, and
// never report a queued approach as a rejected cast.
let skillPressNotice=null;
function requestCombatSkill(slot){
 const move=world.activeMoves()[slot],member=world.team[world.active],before=world.events.at(-1),count=world.events.length;
 if(world.requestCooldownBasic?.(slot)){world.message(move.move+' đang hồi · đánh thường.');return true;}
 const result=world.cast(slot);
 if(result||!move||(world.pendingCast?.index===move.index&&world.pendingCast?.targetId===world.target?.id))return result;
 const left=world.cooldownLeft(slot);
 let reason=!world.summoned?'Hãy gọi Pokémon ra trước.':member.hp<=0?'Pokémon đã xỉu.':member.level<move.lvl?'Cần cấp '+move.lvl+'.':left>0?'Đang hồi chiêu: '+Math.ceil(left/1000)+'s.':(world.swapUntil||0)>world.clock?'Đang đổi Pokémon.':world.statusBlocked?.(world.pet)?'Pokémon đang bị khống chế.':(world.castReadyAt||0)>world.clock?'Đang thi triển chiêu trước.':null;
 // Preserve precise messages from the existing cast pipeline.
 if(reason&&world.events.at(-1)===before&&world.events.length===count){
  const message=move.move+' · '+reason;
  if(skillPressNotice?.world!==world||skillPressNotice.message!==message||performance.now()-skillPressNotice.at>700){skillPressNotice={world,message,at:performance.now()};world.message(message);}
 }
 return result;
}
function makeSkills(){
  const species=world.form(),member=world.team[world.active];$('skills').innerHTML='';
  const moves=world.activeMoves();
  // Warm only the current companion and its unlocked active effects.
  if(species.shinyPmdKey){for(const name of Object.keys(D.pkmsvvSprites?.[species.id]||{}))shinyPmdImage(species,name);}else if(species.shinyFallbackKey){for(const name of ['Idle','Walk','Attack','Hurt'])shinyFallbackImage(species,name);}else for(const name of ['Idle','Walk','Attack','Shoot','Hurt'])pmdImage(species.id,name);
  if(species.sourceLook)nativeImage('outfits',species.sourceLook);
  for(const move of moves)if(member.level>=move.lvl)for(const fx of world.moveEffectIds?.(move)||[])warmMagicEffect(fx);
  for(const fx of new Set(world.team.map(m=>world.ballVisualId?.(m)).filter(id=>id!==undefined)))warmMagicEffect(fx);
  for(let i=0;i<Math.min(BBTKCore.ACTIVE_SLOTS,moves.length);i++){
    const move=moves[i],b=document.createElement('button');b.className='skill';b.style.borderBottomColor=COLOR[move.type]||'#8799ac';b.disabled=member.level<move.lvl;b.setAttribute('aria-label',move.move);b.title=`${move.move}\nCấp ${move.lvl} · Hồi ${move.cd||0}s · Tầm ${world.combatMoveRange(move)} ô`+(BBTKCombat.manualOnly(move)?'\nChỉ thi triển thủ công · Tự mất HP':'');
    b.innerHTML=`<span class="key">${i+1}</span>${move.icon?`<img src="${image(move.icon)}" alt="">`:'<span style="font-size:22px">↻</span>'}<small>${escape(move.move)}</small><span class="cd" id="cd${i}" hidden></span><span class="skillQueued" hidden aria-hidden="true">CHỜ</span>`;
    b.onclick=()=>{armedBallSlot=null;disarmOtherOrder();requestCombatSkill(i);renderUI();};$('skills').append(b);
  }
  $('dockTitle').textContent=`${pokemonDisplayName(species).toUpperCase()} · CẤP ${member.level} · ${world.summoned?'F1–F6 / BẤM ĐỂ DÙNG CHIÊU':'SPACE ĐỂ GỌI POKÉMON'}`;
}
// These three generated panels have a single owner. Avoid replacing identical
// markup (including its descendants) on every 100ms UI refresh.
const stablePanelHTML=new WeakMap();
function updateStablePanel(id,html){const node=$(id);if(stablePanelHTML.get(node)===html)return false;node.innerHTML=html;stablePanelHTML.set(node,html);return true;}
let skillSignature='',teamSignature='';
function renderUI(){
  world.manualViewportContains=manualViewportContains;
  const member=world.team[world.active],species=world.form(),sig=species.key+':'+member.level+':'+world.summoned;
  if(sig!==skillSignature){skillSignature=sig;makeSkills();}
  const activeMoves=world.activeMoves();
  for(let i=0;i<BBTKCore.ACTIVE_SLOTS;i++){const cd=$('cd'+i);if(cd){const left=world.cooldownLeft(i);cd.hidden=left<=0;cd.style.display=left>0?'flex':'none';cd.textContent=Math.ceil(left/1000);const button=cd.parentElement,move=activeMoves[i],queued=!!(world.target?.alive&&world.pendingCast&&world.pendingCast.index===move?.index&&world.pendingCast.targetId===world.target.id);button.classList.toggle('pending',queued);button.querySelector('.skillQueued').hidden=!queued;button.setAttribute('aria-label',move.move+(queued?' · Đang chờ tiếp cận':left>0?' · Hồi '+Math.ceil(left/1000)+' giây':''));}}
  const teamSig=JSON.stringify(world.team)+world.active;
  if(teamSig!==teamSignature){teamSignature=teamSig;$('team').innerHTML='';world.team.forEach((t,i)=>{const s=world.catalog[t.key],b=document.createElement('button');b.className='member'+(i===world.active?' active':'');b.dataset.menuMember=i;b.innerHTML=`<img class="portrait" src="${portrait(s)}" alt=""><div style="flex:1">${escape(s.name)}<small style="display:block;color:#9db5c8">Cấp ${t.level} · HP ${Math.round(t.hp)}%</small><div class="hp"><i style="width:${t.hp}%"></i></div></div>`;b.onclick=()=>{world.choose(i);motion.entries.delete('pet');renderUI();};$('team').append(b);});}
  $('playerInfo').textContent=`HP ${Math.round(world.player.hp)}% · ${world.balls} Pokéball · ${world.coins} xu`;
  $('coords').textContent=`BBTK · ${world.player.x}, ${world.player.y} · Tầng ${world.player.z}${world.tile()?.safe?' · Khu an toàn':''}`;
  const t=world.target;let targetHTML=t&&(t.alive||world.isCatchable(t))?`<span style="color:#91afc9;font-size:11px">MỤC TIÊU</span><div style="margin-top:6px">${escape((world.wildSpecies?.(t)||world.catalog[t.name]).name)} · ${world.isCatchable(t)?'Đã xỉu · dùng Pokéball':world.hpPercent(t)+'% HP'}</div><div class="hp"><i style="width:${world.hpPercent(t)}%;background:#cf8878"></i></div>`:'<span style="color:#9ab0c6">Tab hoặc bấm vào Pokémon hoang dã để chọn mục tiêu.</span>';
  const pending=world.pendingCast,waiting=t?.alive&&pending?.targetId===t.id&&activeMoves.find(m=>m.index===pending.index);
  if(waiting)targetHTML+='<div class="targetCastStatus">'+escape((world.statusBlocked?.(world.pet)?'Đang bị khống chế':world._blockedCast===pending?'Đang tìm lối đi':'Đang chờ thi triển')+' · '+waiting.move)+'</div>';
  updateStablePanel('target',targetHTML);
  renderJourney();
  renderTouchControls();
  renderCompactHUD();
  if(renderedWildWorld===world)globalThis.BBTKAudioPilot?.observeShiny(world,renderedWildActors);
}
function save(download=false){
  if(characterReloadPending)return;
  const state=world.save(),value=JSON.stringify(state);let stored=false;
  try{persistCharacterSave(state);localStorage.setItem(STORAGE,value);stored=true;}catch{}
  if(download&&window.BBTK_NATIVE_CONTAINER==='android'&&window.BBTKNativeHost?.exportSave){BBTKNativeHost.exportSave(value);world.message('Chọn nơi lưu bản sao JSON trên Android.');}
  else if(download){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([value],{type:'application/json'}));a.download='PokeBBTK-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);world.message('Đã xuất bản lưu PokeBBTK-save.json.');}
  else if(!stored)world.message('Trình duyệt không cho lưu tự động. Dùng nút Lưu game để xuất file.');
}
function dexList(){
  const query=$('dexSearch').value.toLowerCase().trim(),type=$('dexType').value,captureFilter=$('dexCaptureFilter').value;
  const found=D.species.filter(s=>($('dexFound').getAttribute('aria-pressed')!=='true'||world.dexUnlocked(s.key))&&(captureFilter==='all'||(captureFilter==='caught'?world.dexHasCaptured(s.key):!world.dexHasCaptured(s.key)))&&(!type||(world.dexUnlocked(s.key)&&(s.type1===type||s.type2===type)))&&(!query||(world.dexUnlocked(s.key)&&(s.key.toLowerCase().includes(query)||s.name.toLowerCase().includes(query)))||(/^(?:#)?\d{1,3}$/.test(query)&&s.id===Number(query.replace('#','')))));
  const summary=world.dexCollectionSummary();$('dexCount').textContent=`Mở ${summary.discovered}/${summary.total} · Bắt ${summary.captured}/${summary.total}`;$('dexCount').setAttribute('aria-label',`Đã phát hiện ${summary.discovered} loài; đã thu phục ${summary.captured} loài trên ${summary.total}`);$('dexList').innerHTML='';
  for(const s of found){const b=document.createElement('button');b.dataset.dexid=s.id;b.innerHTML=world.dexUnlocked(s.key)?`<img class="portrait" src="${portrait(s)}" alt=""><span>#${String(s.id).padStart(3,'0')}<br>${escape(s.name)}</span>`:`<span class="lockedPortrait">?</span><span>#${String(s.id).padStart(3,'0')}<br>Chưa mở</span>`;b.onclick=()=>dexDetail(s.key);$('dexList').append(b);}
  $('dexEmpty').hidden=found.length!==0;
  if(found.length)dexDetail(found.some(s=>s.key===selectedDex)?selectedDex:found[0].key);else {selectedDex=null;$('dexDetail').textContent='Không có Pokémon phù hợp. Hãy đổi bộ lọc.';}
}
function dexDetail(key){
  selectedDex=key;const s=world.catalog[key],dex=s.dex;if(!world.dexUnlocked(key)){$('dexDetail').innerHTML='<h2>#'+String(s.id).padStart(3,'0')+' · Chưa mở</h2><p>Hạ Pokémon này để mở dữ liệu Pokédex.</p>';return;}
  $('dexDetail').innerHTML=`<img src="${portrait(s)}" alt=""><h2>#${String(s.id).padStart(3,'0')} ${escape(s.name)}</h2><span style="color:#8acbd9">${escape(TYPE[s.type1]||s.type1)}${s.type2!=='none'?' / '+escape(TYPE[s.type2]||s.type2):''}</span><h4>CHỈ SỐ CƠ BẢN</h4><table><tr><th>HP</th><th>ATK</th><th>DEF</th><th>SP.ATK</th><th>SP.DEF</th><th>SPEED</th></tr><tr>${[s.hp,s.atk,s.def,s.spatk,s.spdef,s.speed].map(n=>`<td>${n}</td>`).join('')}</tr></table><h4>ĐẶC ĐIỂM</h4><p>${escape(dex.info)}</p><h4>TIẾN HÓA</h4><p>${escape(dex.evolve).replace(/\n/g,'<br>')}</p><h4>CHIÊU THỨC</h4>${s.key==='ditto'?'<p>Transform: biến hình theo mục tiêu. Bản thử nhận bộ chiêu của loài đã biến thành.</p>':`<table><tr><th>Chiêu</th><th>Cấp</th><th>Hồi</th><th>Hệ</th></tr>${[...BBTKCombat.profile(s).active,...BBTKCombat.profile(s).passive].map(m=>`<tr><td>${escape(m.move)}${m.passive?' · Bị động':''}</td><td>${m.lvl}</td><td>${m.passive?'—':m.cd+'s'}</td><td>${escape(TYPE[m.type]||m.type)}</td></tr>`).join('')}</table>`}<h4>KỸ NĂNG NGOÀI TRẬN</h4><p>${escape(dex.hm).replace(/\n/g,' · ')}</p>`;
}
function openDex(){closeParty();closePokemonInfo();closeBag();closeMobileMenu();if($('npcDialog').open)closeNpc();keys.clear();paused=true;resetTouch();dexList();$('dex').showModal();}
function closeDex(){$('dex').close();syncOverlayPause();}
// Bounded, local-only gameplay measurements. Frame intervals measure delivery
// cadence, draw duration is synchronous JS/Canvas submission time, not GPU time.
const gameplayFrameSamples=new Float64Array(180*5);let gameplayFrameIndex=0,gameplayFrameCount=0,gameplayWasActive=false;
function recordGameplayFrame(interval,drawMs,active,inputMs=0,logicMs=0,uiMs=0){
 if(active&&gameplayWasActive&&interval>0&&interval<1000&&Number.isFinite(drawMs)){
  const at=gameplayFrameIndex*5;gameplayFrameSamples[at]=interval;gameplayFrameSamples[at+1]=drawMs;gameplayFrameSamples[at+2]=inputMs;gameplayFrameSamples[at+3]=logicMs;gameplayFrameSamples[at+4]=uiMs;
  gameplayFrameIndex=(gameplayFrameIndex+1)%180;gameplayFrameCount=Math.min(180,gameplayFrameCount+1);
 }
 gameplayWasActive=active;
}
function gameplayPerformanceSnapshot(){
 const intervals=[],draws=[],inputs=[],logic=[],ui=[];for(let i=0;i<gameplayFrameCount;i++){const at=i*5;intervals.push(gameplayFrameSamples[at]);draws.push(gameplayFrameSamples[at+1]);inputs.push(gameplayFrameSamples[at+2]);logic.push(gameplayFrameSamples[at+3]);ui.push(gameplayFrameSamples[at+4]);}
 const p95=a=>a.length?Math.round(a.sort((x,y)=>x-y)[Math.ceil(a.length*.95)-1]*10)/10:null;
 return {samples:intervals.length,fps:intervals.length?Math.round(1000*intervals.length/intervals.reduce((a,b)=>a+b,0)):null,frameP95Ms:p95(intervals),drawSubmitP95Ms:p95(draws),inputP95Ms:p95(inputs),logicAndSaveP95Ms:p95(logic),uiRefreshP95Ms:p95(ui.filter(v=>v>0)),viewport:[innerWidth,innerHeight],canvas:[width,height],dpr:devicePixelRatio,zoom,lighting:typeof lightingEnabled==='boolean'?lightingEnabled:null,platform:window.BBTK_NATIVE_CONTAINER||'web',browser:navigator.userAgent,webView:(()=>{try{return window.BBTK_NATIVE_CONTAINER==='android'&&window.BBTKNativeHost?.rendererInfo?JSON.parse(BBTKNativeHost.rendererInfo()):null;}catch{return null;}})()};
}
function frame(now){
  const interval=last?now-last:0;
  const frameStart=performance.now();pollGamepad(now);const inputDone=performance.now();
  const dt=last?Math.min(100,now-last):16;last=now;
  if(!paused){
    world.companionViewportContains=companionViewportContains;
    if(world.enforceCompanionPresence())motion.entries.delete('pet');
    world.tick(dt);
    const clock=world.clock;
    if(walkWorld!==world||walkFloor!==world.player.z){walkWorld=world;walkFloor=world.player.z;walkAt=clock;walkRetry=false;walkIntent='';pathBlockedAt=null;}
    let dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),dy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0),ax=dx,ay=dy;
    // Always poll touch once so a pending short tap cannot be delayed while
    // a keyboard direction takes priority.
    const touch=touchMovement();
    if(!dx&&!dy){dx=touch.dx;dy=touch.dy;ax=touch.ax??dx;ay=touch.ay??dy;}
    if(!dx&&!dy){const pad=gamepadMovement();dx=pad.dx;dy=pad.dy;ax=pad.ax??dx;ay=pad.ay??dy;}
    const manual=!!(dx||dy),intent=manual?dx+','+dy:'';
    if(manual){cancelServiceNavigation();world.path=[];pendingTalk=null;pendingPc=null;pendingMapAction=null;pathBlockedAt=null;}
    if(!manual&&!world.path.length){if(walkRetry||clock>=walkAt){walkAt=clock;walkRetry=false;walkIntent='';}world._manualAssist=null;}
    else if(!world.travelling&&(clock>=walkAt||(walkRetry&&manual&&intent!==walkIntent))){
      const p=world.player,ox=p.x,oy=p.y,oz=p.z,destination=manual?null:world.path[0];
      if(destination){dx=Math.sign(destination[0]-ox);dy=Math.sign(destination[1]-oy);world._manualAssist=null;}
      const lag=!walkRetry?Math.max(0,Math.min(30,clock-walkAt)):0;
      motion.sample('player',p,clock);
      const ok=manual?world.moveWithIntent(dx,dy,ax,ay):world.move(dx,dy),moved=p.x!==ox||p.y!==oy||p.z!==oz;
      if(moved){
        motion.beginStep('player',p,clock,lag);
        walkAt=clock-lag+(p.stepDuration||BBTKCore.STEP_MS);walkRetry=false;pathBlockedAt=null;
        if(destination&&world.path[0]===destination&&p.x===destination[0]&&p.y===destination[1])world.path.shift();
      }else if(ok&&world.travelling){walkAt=clock+BBTKCore.STEP_MS;walkRetry=false;pathBlockedAt=null;}
      else{
        const special=world.manualSpecial(ox+dx,oy+dy,oz);
        walkAt=clock+(special?180:60);walkRetry=true;
        if(destination){
          if(pathBlockedAt===null)pathBlockedAt=clock;
          if(clock-pathBlockedAt>=1000){world.path=[];pendingTalk=null;pendingPc=null;pendingMapAction=null;world.message('Đường đang bị chắn. Hãy chọn lại đường đi.');pathBlockedAt=null;}
        }
      }
      walkIntent=intent;
    }
    if(world.enforceCompanionPresence())motion.entries.delete('pet');
    finishTownNavigation();finishPcNavigation();
    if(now>saveAt){saveAt=now+5000;save();}
  }
  pruneSprites();const drawStart=performance.now();draw();const drawDone=performance.now();let uiMs=0;if(now>uiAt){uiAt=now+100;renderUI();uiMs=performance.now()-drawDone;}recordGameplayFrame(interval,drawDone-drawStart,!paused&&!document.hidden,inputDone-frameStart,drawStart-inputDone,uiMs);requestAnimationFrame(frame);
}
document.addEventListener('keydown',e=>{
  if($('keybindDialog')?.open)return;
  if((e.target.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))&&e.key!=='Escape')return;
  if(paused&&/^F[0-9]+$/.test(e.key))e.preventDefault();
  if(paused){if(e.key==='Escape'){e.preventDefault();const dialog=[...document.querySelectorAll('dialog[open]')].at(-1);if(dialog){const cancel=new Event('cancel',{cancelable:true});if(dialog.dispatchEvent(cancel)){dialog.close();syncOverlayPause();}}else closeMobileMenu();}return;}
  handleGameKeyboard(e);
});
window.addEventListener('blur',()=>keys.clear());window.addEventListener('beforeunload',()=>save());window.addEventListener('resize',resize);
function handleMapTap(clientX,clientY,touch=false,pressedActor=null){
  if(paused)return;cancelServiceNavigation();
  const r=canvas.getBoundingClientRect(),px=(clientX-r.left)*canvas.width/r.width/zoom,py=(clientY-r.top)*canvas.height/r.height/zoom;
  const x=Math.floor((px-centerX)/32+viewPlayer.x),y=Math.floor((py-centerY)/32+viewPlayer.y);
  const exact=pickRenderedWild(px,py),near=()=>pickRenderedWild(px,py,touch?9:4);
  const selectWild=target=>{if(!canPickWild(target))return false;if(world.selectTarget(target.id)){world.path=[];pendingTalk=null;pendingPc=null;pendingDepot=null;pendingMapAction=null;renderUI();return true;}return false;};
  if(otherArmed){executeOther(x,y);disarmOtherOrder();save();renderUI();return;}
  if(world.placingFurniture){world.placeFurniture(world.placingFurniture,{x,y,z:world.player.z});save();renderUI();return;}
  if(world.ropeArmed){world.ropeArmed=false;world.useRope({x,y,z:world.player.z});renderUI();return;}
  if(world.fishingSession){world.cancelFishing('Đã dừng câu.');save();renderUI();return;}
  if(world.fishingRod){world.fishingRod=null;return;}
  if(armedBallSlot!==null){const at=w=>canPickWild(w)&&w.x===x&&w.y===y,target=exact||world.wild.find(w=>at(w)&&world.isCatchable(w))||world.wild.find(w=>at(w)&&w.alive)||near();throwArmedBall(target||null);return;}
  if(pressedActor){selectWild(pressedActor);return;}
  if(exact&&selectWild(exact))return;
  const action=world.mapActionAt(x,y);if(action&&action.binding.value!=='computer.lua'){navigateMapAction(action);return;}
  if(world.useStairAt(x,y)){return;}
  if(world.summoned&&x===world.pet.x&&y===world.pet.y){openPokemonInfo();return;}
  pendingTalk=null;pendingPc=null;pendingDepot=null;const depot=world.depotAt(x,y,world.player.z);if(depot){navigateDepot(depot);return;}const pc=world.pcAt(x,y,world.player.z);if(pc){navigatePC(pc);return;}const npc=world.npcs.find(n=>n.x===x&&n.y===y&&n.z===world.player.z)||pickRenderedNpc(px,py);if(npc){navigateNpc(npc.id);return;}
  const target=world.wild.find(w=>w.x===x&&w.y===y&&canPickWild(w));
  if(selectWild(target||near()))return;
  const sign=world.mapSignAt?.(x,y,world.player.z);if(sign){navigateMapSign(sign);return;}
  world.path=world.findPath(x,y);if(!world.path.length)world.message('Không tìm được lối đi tới ô đó.');renderUI();
}
// Secondary touches (while the joystick finger is down) often never emit a
// native click. Commit a short canvas tap on pointerup and suppress its ghost.
const mapTouchStarts=new Map();let lastMapTouch=null;
function mapTapMode(){return otherArmed?'other':world.placingFurniture?'furniture:'+world.placingFurniture:world.ropeArmed?'rope':world.fishingRod?'fish:'+world.fishingRod:armedBallSlot!==null?'ball:'+armedBallSlot:'select';}
canvas.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch'||paused)return;
 const mode=mapTapMode(),r=canvas.getBoundingClientRect();
 const px=(e.clientX-r.left)*canvas.width/r.width/zoom,py=(e.clientY-r.top)*canvas.height/r.height/zoom;
 // The actor may walk to another tile between finger-down and finger-up.
 // Freeze a precise selection only, never a speculative padded hit or a ball throw.
 const actor=mode==='select'?pickRenderedWild(px,py):null;
 mapTouchStarts.set(e.pointerId,{x:e.clientX,y:e.clientY,at:performance.now(),world,floor:world.player.z,mode,actor,dragged:false,floatStick:floatingJoystickEligible(e)});
});
canvas.addEventListener('pointermove',e=>{
 const s=mapTouchStarts.get(e.pointerId);
 if(touchState.pointerId===e.pointerId&&joystickPress?.captureTarget===canvas){e.preventDefault();updateJoystick(e.clientX,e.clientY);return;}
 if(s&&Math.hypot(e.clientX-s.x,e.clientY-s.y)>12){s.dragged=true;if(s.floatStick&&!paused)startFloatingJoystick(e,s);}
});
for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>mapTouchStarts.delete(e.pointerId));
window.addEventListener('blur',()=>mapTouchStarts.clear());
canvas.addEventListener('pointerup',e=>{
 const start=mapTouchStarts.get(e.pointerId);mapTouchStarts.delete(e.pointerId);if(!start)return;
 // Suppress the synthetic click even when a drag or outdated tap is rejected.
 e.preventDefault();lastMapTouch={x:e.clientX,y:e.clientY,at:performance.now()};
 if(paused||start.world!==world||start.floor!==world.player.z||start.mode!==mapTapMode()||start.dragged||performance.now()-start.at>700||Math.hypot(e.clientX-start.x,e.clientY-start.y)>12)return;
 handleMapTap(e.clientX,e.clientY,true,start.actor);
});
canvas.addEventListener('click',e=>{
 const touch=e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents;
 if(lastMapTouch&&touch&&performance.now()-lastMapTouch.at<700&&Math.hypot(e.clientX-lastMapTouch.x,e.clientY-lastMapTouch.y)<=12){lastMapTouch=null;return;}
 handleMapTap(e.clientX,e.clientY,!!touch);
});
$('dexButton').onclick=openDex;$('closeDex').onclick=closeDex;$('dex').addEventListener('cancel',e=>{e.preventDefault();closeDex();});
$('dexSearch').oninput=dexList;$('dexType').onchange=dexList;
$('saveButton').onclick=()=>{save(true);renderUI();};$('loadButton').onclick=()=>$('saveFile').click();
$('saveFile').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{const value=JSON.parse(await file.text());if(value.version!==1||!Array.isArray(value.team))throw Error('invalid');armedBallSlot=null;cancelServiceNavigation();closeServiceWindows();closeNpc();pendingTalk=null;pendingPc=null;paused=true;keys.clear();resetTouch();await BBTKWorld.prepare(D,WORLD_PACK_GZIP,value.player);const imported=new BBTKCore.World(D,value);archiveImportedCharacter(imported.save());world=imported;motion.clear();skillSignature='';teamSignature='';save();renderUI();world.message('Đã nạp bản lưu.');if($('characterDialog')?.open)renderCharacters();}catch{world.message('File lưu không hợp lệ hoặc không đủ chỗ lưu.');if($('characterDialog')?.open)characterStatus('Không nạp được nhân vật. Kiểm tra file JSON và dung lượng lưu của trình duyệt.');}finally{syncOverlayPause();}e.target.value='';
};
$('helpButton').onclick=()=>{world.message('Bấm E cạnh NPC. Oak giao nhiệm vụ, Delia hồi phục, Mark bán Pokéball. Mở Nhiệm vụ để xem bước cốt truyện tiếp theo.');renderUI();};
function navigateQuestWild(){
  pendingTalk=null;
  const choices=world.wild.filter(w=>w.alive&&w.z===world.player.z&&!D.tiles[BBTKCore.key(w.x,w.y,w.z)]?.safe).sort((a,b)=>world.distance(world.player,a)-world.distance(world.player,b)).slice(0,12);
  let best=null;
  for(const target of choices){
    const path=world.findPathFrom(world.player,target.x,target.y,world.player.z,16000,(x,y)=>Math.max(Math.abs(x-target.x),Math.abs(y-target.y))<=1);
    if(path.length&&(!best||path.length<best.path.length))best={target,path};
  }
  if(best){world.path=best.path;world.selectTarget(best.target.id);world.message('Đang đi tới vùng có '+world.catalog[best.target.name].name+'. WASD để dừng tự đi.');}
  else world.message('Không tìm được đường tới Pokémon gần đây.');renderUI();
}
const sheetPromises=[];
for(const [id,item]of Object.entries(D.itemCatalog||{}))if(item.kind==='ball')sheetPromises.push(new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{spriteImages['ball:'+id]=im;resolve();};im.onerror=reject;im.src=item.src;}));
for(const [key,meta]of Object.entries(D.catchEffects||{}))sheetPromises.push(new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{spriteImages['capture:'+key]=im;resolve();};im.onerror=reject;im.src=meta.src;}));
for(const [key,meta]of Object.entries(D.images))if(meta.src)sheetPromises.push(new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{spriteImages['art:'+key]=im;resolve();};im.onerror=reject;im.src=meta.src;}));
for(const npc of D.npcs||[])sheetPromises.push(new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{spriteImages['npc:'+npc.id]=im;resolve();};im.onerror=reject;im.src=npc.src;}));
if(D.trainerSheet)sheetPromises.push(new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{trainerImage=im;resolve();};im.onerror=reject;im.src=D.trainerSheet.src;}));
for(const [dex,animations] of Object.entries(D.pkmsvvSprites||{}))if(world.team.some(member=>world.catalog[member.key].id===Number(dex)&&!world.catalog[member.key].shinyFallbackKey&&!world.catalog[member.key].shinyPmdKey))for(const [name,meta]of Object.entries(animations))sheetPromises.push(new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{const key=dex+':'+name;spriteImages[key]=im;pmdUsage.set(key,performance.now());resolve();};im.onerror=reject;im.src=meta.src;}));
Promise.all([Promise.all(sheetPromises),Promise.all(D.atlases.map(src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src;})))]).then(([,images])=>{
  atlases=images;for(const [key,label]of Object.entries(TYPE)){const o=document.createElement('option');o.value=key;o.textContent=label;$('dexType').append(o);}
  resize();renderUI();draw();$('loading').remove();document.body.dataset.ready='true';initializeDepot();initializeBagEquipment();initializeCharacters();
  if(location.hash==='#dex')openDex();
  /* QA_START */
  if(location.hash==='#qa'){
    try{
      if(!canvas.width||!$('skills').children.length)throw Error('canvas/skills');
      document.dispatchEvent(new KeyboardEvent('keydown',{key:'p'}));if(!$('dex').open)throw Error('dex keyboard');
      $('dexSearch').value='25';$('dexSearch').dispatchEvent(new Event('input'));if(!$('dexDetail').textContent.includes('Chưa mở')||$('dexList').children.length!==1)throw Error('dex search');
      $('dexSearch').value='132';$('dexSearch').dispatchEvent(new Event('input'));if(!$('dexDetail').textContent.includes('Chưa mở'))throw Error('ditto dex');
      closeDex();const before=world.summoned;document.dispatchEvent(new KeyboardEvent('keydown',{key:' '}));if(world.summoned===before)throw Error('summon keyboard');world.toggleSummon();
      const savedState=JSON.stringify(world.save());save();if(localStorage.getItem(STORAGE)!==savedState)throw Error('local save');
      document.body.dataset.qa='passed';
    }catch(error){document.body.dataset.qa='failed';document.body.dataset.qaError=error.message;}
  }
  if(location.hash==='#qa-combat'){
    try{
      // Private headless fixture: follow a real map route, then use the real
      // DOM keyboard handler. No network or user browser profile is involved.
      world=new BBTKCore.World(D);motion.clear();
      const choices=world.wild.filter(w=>w.z===world.player.z&&world.canWalk(w.x,w.y,w.z)&&!world.safe(w)).sort((a,b)=>world.distance(world.player,a)-world.distance(world.player,b)).slice(0,15);
      let encounter=null;
      for(const target of choices){const path=world.findPathFrom(world.player,target.x,target.y,world.player.z,16000,(x,y)=>Math.max(Math.abs(x-target.x),Math.abs(y-target.y))<=2&&!world.safe({x,y,z:world.player.z})&&world.lineOfSight({x,y,z:world.player.z},target));if(path.length){encounter={target,path};break;}}
      if(!encounter)throw Error('No reachable real-map encounter');
      for(const [x,y]of encounter.path){if(!world.move(x-world.player.x,y-world.player.y))throw Error('Real map route blocked');world.tick(145);}
      world.selectTarget(encounter.target.id);
      document.dispatchEvent(new KeyboardEvent('keydown',{key:'F2'}));
      for(let i=0;i<40&&!world.cooldowns[1];i++)world.tick(100);
      if(!world.cooldowns[1]||encounter.target.hp>=100)throw Error('Real map skill failed');
      const hp=world.team[world.active].hp;
      for(let i=0;i<35;i++)world.tick(100);
      if(world.team[world.active].hp>=hp)throw Error('Real map retaliation failed');
      document.body.dataset.combatQa='passed';document.body.dataset.combatRoute=String(encounter.path.length);
      motion.clear();skillSignature='';teamSignature='';renderUI();
    }catch(error){document.body.dataset.combatQa='failed';document.body.dataset.qaError=error.message;}
  }
  if(location.hash==='#qa-town'){
    try{
      world=new BBTKCore.World(D);motion.clear();skillSignature='';teamSignature='';renderUI();
      const press=key=>document.dispatchEvent(new KeyboardEvent('keydown',{key}));
      const clickAction=label=>{const button=[...$('npcActions').children].find(b=>b.textContent.includes(label));if(!button||button.disabled)throw Error('Missing enabled action '+label);button.click();};
      press('e');if(!$('npcDialog').open)throw Error('NPC keyboard interaction');clickAction('Nhận nhiệm vụ');if(world.quest.state!=='active')throw Error('Quest acceptance');press('Escape');
      const townRoute=id=>{
        navigateNpc(id);let steps=0;
        while(world.path.length&&steps<1000){const [x,y]=world.path.shift();if(!world.move(x-world.player.x,y-world.player.y))throw Error('Town route blocked');world.tick(145);steps++;}
        finishTownNavigation();if(activeNpc!==id||!$('npcDialog').open)throw Error('Town dialogue did not open '+id);
      };
      const excluded=new Set();
      const encounter=()=>{
        const candidates=world.wild.filter(w=>w.alive&&!excluded.has(w.id)&&w.z===world.player.z&&world.canWalk(w.x,w.y,w.z)&&!world.safe(w)).sort((a,b)=>world.distance(world.player,a)-world.distance(world.player,b)).slice(0,20);
        for(const target of candidates){
          const path=world.findPathFrom(world.player,target.x,target.y,target.z,16000,(x,y)=>world.distance({x,y,z:target.z},target)<=2&&!world.safe({x,y,z:target.z})&&world.lineOfSight({x,y,z:target.z},target));
          if(!path.length)continue;
          for(const [x,y]of path){if(!world.move(x-world.player.x,y-world.player.y))throw Error('Encounter route blocked');world.tick(145);}
          world.selectTarget(target.id);excluded.add(target.id);return target;
        }
        throw Error('No reachable encounter');
      };
      for(let battle=0;battle<2;battle++){
        const target=encounter(),wins=world.wins;
        for(let i=0;i<500&&target.alive;i++){
          if(!world.pendingCast){const index=world.activeMoves().findIndex((m,i)=>!BBTKCombat.manualOnly(m)&&m.lvl<=world.team[world.active].level&&world.cooldownLeft(i)<=0);if(index>=0)world.cast(index);}
          world.tick(100);
        }
        if(target.alive||world.wins!==wins+1)throw Error('Quest battle incomplete');
        townRoute('delia');world.team[world.active].hp=Math.min(90,world.team[world.active].hp);openNpc('delia');clickAction('Hồi phục');if(world.team.some(t=>t.hp<100))throw Error('Full-team heal');press('Escape');
      }
      const capture=encounter();world.cancelTarget();world.selectTarget(capture.id);
      const savedRandom=Math.random;try{Math.random=()=>0;world.catchTarget();}finally{Math.random=savedRandom;}
      if(world.team.length!==2||!world.questProgress().ready)throw Error('Capture/quest progress');
      townRoute('mark');const coinsBefore=world.coins,ballsBefore=world.balls;clickAction('Mua 1');if(world.coins!==coinsBefore-5||world.balls!==ballsBefore+1)throw Error('Shop price');press('Escape');
      townRoute('oak');const rewardCoins=world.coins;clickAction('Nhận phần thưởng');if(world.quest.state!=='claimed'||world.coins!==rewardCoins+100||world.claimQuest())throw Error('Reward once');
      const state=world.save();closeNpc();world=new BBTKCore.World(D,state);if(world.quest.state!=='claimed'||world.coins!==state.coins)throw Error('Quest save reload');save();renderUI();openNpc('oak');
      document.body.dataset.townQa='passed';document.body.dataset.questState=world.quest.state;document.body.dataset.questWins=String(world.wins);document.body.dataset.questTeam=String(world.team.length);
    }catch(error){document.body.dataset.townQa='failed';document.body.dataset.qaError=error.message;}
  }
  /* QA_END */
  requestAnimationFrame(frame);
}).catch(()=>{$('loading').textContent='Không nạp được hình ảnh. Hãy mở lại file game.';document.body.dataset.error='assets';});
