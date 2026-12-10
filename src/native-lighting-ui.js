/* Official Canvas 2D lighting. Source color/radius from DAT; ambient
 * follows the shared simulation clock at every influence setting. Dawn/dusk are offline design. */
let lightingEnabled=true,lightingFrame=null,lightingBuffer=null,lightingFlashComposed=false,lightingUnavailable=false;
const lightingBubbles=new Map(),lightingWallMasks=new Map();
// Retain one completed source frame. Still composite the game canvas each draw.
let lightingPreviousFrame=null,lightingPreviousAmbient=null,lightingPreviousRoomKey=null;
const lightingStats={rebuilds:0,reuses:0,bubbleDraws:0};
let lightingStatusSample=null,lightingStatusCave=null,lightingStatusMode=null,lightingOwner=null;
function lightingLoadPreferences(){
 if(lightingOwner===world)return;lightingOwner=world;const pref=BBTKLighting.preferences(world.story?.lightingSettings);
 // Read-only normalization: rendering, world switches and practice sessions
 // must never modify the real save. Explicit settings changes persist rev2.
 lightingEnabled=pref.enabled;lightingUnavailable=false;$('lightPreviewAmbient').value=pref.ambient;lightingRelease();
}
function lightingSavePreferences(){world.storyState().lightingSettings={enabled:lightingEnabled,ambient:$('lightPreviewAmbient').value,revision:2};save();}

function lightingSync(){
 lightingLoadPreferences();
 $('lightPreviewToggle').setAttribute('aria-pressed',String(lightingEnabled));
 $('lightPreviewToggle').textContent=lightingEnabled?'Tắt ánh sáng':'Bật ánh sáng';
 $('lightPreviewAmbient').disabled=!lightingEnabled;
 lightingClockStatus();
}
function lightingClockStatus(){
 const node=$('lightClockStatus'),mode=$('lightPreviewAmbient').value;
 node.hidden=!lightingEnabled;
 if(!lightingEnabled){lightingStatusSample=null;lightingStatusCave=null;lightingStatusMode=null;return;}
 const sample=world.gameCalendar(),cave=world.player.z>=8;
 if(sample.minute===lightingStatusSample&&cave===lightingStatusCave&&mode===lightingStatusMode)return;
 lightingStatusSample=sample.minute;lightingStatusCave=cave;lightingStatusMode=mode;
 const hour=String(Math.floor(sample.minute/60)).padStart(2,'0'),minute=String(sample.minute%60).padStart(2,'0');
 const label={day:'Ban ngày',night:'Ban đêm',sunrise:'Bình minh',sunset:'Hoàng hôn'}[sample.phase];
 const text=hour+':'+minute+' · '+label+(world.player.z>=8?' · Hang động: ánh sáng nền cục bộ':'')+' · Ảnh hưởng '+Math.round(BBTKLighting.lightingInfluence(mode)*100)+'%';
 if(node.textContent!==text)node.textContent=text;
}
function lightingRelease(){
 lightingFrame=null;lightingPreviousFrame=null;lightingPreviousAmbient=null;lightingPreviousRoomKey=null;
 if(lightingBuffer){lightingBuffer.width=lightingBuffer.height=0;lightingBuffer=null;}
 for(const bubble of lightingBubbles.values()){bubble.width=bubble.height=0;}lightingBubbles.clear();for(const mask of lightingWallMasks.values()){mask.width=mask.height=0;}lightingWallMasks.clear();
}
$('lightPreviewToggle').onclick=()=>{lightingEnabled=!lightingEnabled;if(lightingEnabled)lightingUnavailable=false;if(!lightingEnabled)lightingRelease();lightingSavePreferences();lightingSync();};
$('lightPreviewAmbient').onchange=()=>{lightingSavePreferences();lightingClockStatus();};
lightingSync();
function lightingBegin(){
 if(lightingOwner!==world)lightingSync();
 if(lightingEnabled)lightingClockStatus();
 lightingFlashComposed=false;
 // Flash gameplay is independent of the optional DAT-light preview.
 const flashOnly=world.player.z>=8&&world.flashLight();
 lightingFrame=!lightingUnavailable&&(lightingEnabled||flashOnly)&&width>0&&height>0?new BBTKLighting.Frame(width,height,zoom,world.player.z):null;
 if(!lightingFrame&&lightingBuffer)lightingRelease();
}
function lightingRaw(kind,id){
 if(kind==='item')return BBTKLighting.item(D,id);
 if(kind==='itemCID')return BBTKLighting.lookup(D,'items',id);
 if(kind==='outfit')return BBTKLighting.outfit(D,id);
 if(kind==='magic')return BBTKLighting.magic(D,id);
 if(kind==='projectile')return BBTKLighting.projectile(D,id);
 return null;
}
function lightingAt(kind,id,x,y,z){
 if(!lightingEnabled||!lightingFrame||z!==lightingFrame.floor)return false;
 return lightingFrame.add(lightingRaw(kind,id),x,y,z,kind);
}
// Rendering counters only, never part of save or combat scheduling.
const effectRenderStats={checked:0,culled:0};
function renderEffectVisible(kind,id,x,y,z,w,h,dx=0,dy=0){
 effectRenderStats.checked++;
 const raw=lightingEnabled&&lightingFrame&&z===lightingFrame.floor?lightingRaw(kind,id):null;
 const visible=BBTKLighting.effectVisible(width,height,zoom,x,y,w,h,dx,dy,raw);
 if(!visible)effectRenderStats.culled++;
 return visible;
}
function lightingActor(look,x,y,actor,originalKey){
 if(!lightingEnabled||!lightingFrame||!actor||actor.fainted)return;
 if(actor===world.pet&&world.flashLight())return; // dynamic override, not duplicate outfit light
 const match=typeof originalKey==='string'&&originalKey.match(/^1:(\d+):\d+:\d+$/);
 const sourceLook=look||match?.[1];
 if(sourceLook)lightingAt('outfit',sourceLook,x,y,actor.z);
}
// Hook the final native outfit renderer, including actual NPCs and clones.
// The draw succeeds only once; failed native art never produces a ghost light.
const lightingNativeCreature=drawNativeCreature;
drawNativeCreature=function(look,x,y,actor,moving){
 const drawn=lightingNativeCreature(look,x,y,actor,moving);
 if(drawn)lightingActor(look,x,y,actor);
 return drawn;
};
function lightingPetFlash(){
 const raw=world.flashLight();
 if(!lightingFrame||!raw)return false;
 const pet=world.pet,pos=motion.sample('pet',pet,world.clock),[x,y]=screen(pos.x,pos.y,pet.z);
 return lightingFrame.add(raw,x,y,pet.z,'flash');
}
function lightingBubble(p){
 const key=[p.radiusTiles,...p.rgb].join(':');
 if(lightingBubbles.has(key)){const c=lightingBubbles.get(key);lightingBubbles.delete(key);lightingBubbles.set(key,c);return c;}
 const c=document.createElement('canvas');c.width=c.height=64;
 const g=c.getContext('2d');if(!g)throw Error('Light texture unavailable');
 const rgb=p.rgb.map(v=>Math.round(v*p.brightness));
 const gradient=g.createRadialGradient(32,32,0,32,32,32);
 for(let i=0;i<=10;i++){const t=i/10;gradient.addColorStop(t,'rgba('+rgb.join(',')+','+BBTKLighting.falloff(t)+')');}
 g.fillStyle=gradient;g.fillRect(0,0,64,64);
 lightingBubbles.set(key,c);
 if(lightingBubbles.size>24){const oldest=lightingBubbles.keys().next().value,discard=lightingBubbles.get(oldest);discard.width=discard.height=0;lightingBubbles.delete(oldest);}
 return c;
}
// Color only actual opaque/semitransparent pixels of the original sprite.
// Transparent corners do not brighten outside paths or roofs. Bounded cache.
function lightingWallMask(key){
 if(lightingWallMasks.has(key)){const mask=lightingWallMasks.get(key);lightingWallMasks.delete(key);lightingWallMasks.set(key,mask);return mask;}
 const m=D.images[key],im=artSprite(key);if(!m||!im||im.complete===false||im.naturalWidth===0||m.w>128||m.h>128)return null;
 const c=document.createElement('canvas');c.width=m.w;c.height=m.h;const g=c.getContext('2d');if(!g)return null;
 g.imageSmoothingEnabled=false;g.drawImage(im,0,0,m.w,m.h);g.globalCompositeOperation='source-in';g.fillStyle='rgb(225,225,225)';g.fillRect(0,0,m.w,m.h);
 lightingWallMasks.set(key,c);if(lightingWallMasks.size>48){const oldest=lightingWallMasks.keys().next().value,discard=lightingWallMasks.get(oldest);lightingWallMasks.delete(oldest);discard.width=discard.height=0;}
 return c;
}
function lightingRoomWalls(g,room,frame){
 let ready=true;g.globalCompositeOperation='lighten';g.imageSmoothingEnabled=false;
 for(const [x,y,key]of room.wallArt||[]){
  const m=D.images[key];if(!m)continue;
  const [sx,sy]=tileScreen(x,y,frame.floor),z=frame.zoom;
  // Exact art renderer anchor and rounded output bounds.
  const left=(sx+32-m.w-m.dx)*z,top=(sy+32-m.h-m.dy)*z,dx=Math.round(left),dy=Math.round(top),w=Math.round(left+m.w*z)-dx,h=Math.round(top+m.h*z)-dy;
  if(dx+w<=0||dy+h<=0||dx>=frame.width||dy>=frame.height)continue;
  const mask=lightingWallMask(key);if(!mask){ready=false;continue;}
  g.drawImage(mask,dx,dy,w,h);
 }
 return ready;
}
function lightingFinish(){
 const frame=lightingFrame;lightingFrame=null;
 if(!frame)return 0;
 const hasFlash=frame.sources.some(s=>s.kind==='flash');
 if(!lightingEnabled&&!hasFlash){lightingRelease();return 0;}
 try{
  const [w,h]=BBTKLighting.bufferSize(frame.width,frame.height);if(!w||!h)return 0;
  if(!lightingBuffer){lightingBuffer=document.createElement('canvas');lightingPreviousFrame=null;}
  if(lightingBuffer.width!==w||lightingBuffer.height!==h){lightingBuffer.width=w;lightingBuffer.height=h;lightingPreviousFrame=null;}
  const mode=$('lightPreviewAmbient').value,baseAmbient=BBTKLighting.previewAmbient(mode,frame.floor,world.gameClockMs(),lightingEnabled);
  const ambient=BBTKWeather.ambient(baseAmbient,weatherFrame,BBTKLighting.lightingInfluence(mode),lightingEnabled&&weatherVisuals);
  const room=lightingEnabled&&ambient<225?BBTKLivingWorld.roomRects(world,viewPlayer,frame.zoom):null;
  const roomKey=room?.key||null;
  if(lightingPreviousRoomKey===roomKey&&BBTKLighting.sameScene(lightingPreviousFrame,frame,lightingPreviousAmbient,ambient)){
   lightingStats.reuses++;
  }else{
   const g=lightingBuffer.getContext('2d',{alpha:false});if(!g)throw Error('Light buffer unavailable');
   g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.fillStyle='rgb('+[ambient,ambient,ambient].join(',')+')';g.fillRect(0,0,w,h);
   g.setTransform(w/frame.width,0,0,h/frame.height,0,0);
   let wallsReady=true;if(room){g.fillStyle='rgb(225,225,225)';for(const [x,y,span]of room.runs){const [sx,sy]=tileScreen(x,y,frame.floor);g.fillRect(sx*frame.zoom,sy*frame.zoom,span*32*frame.zoom,32*frame.zoom);}wallsReady=lightingRoomWalls(g,room,frame);}
   g.globalCompositeOperation='lighter';g.imageSmoothingEnabled=true;
   for(const source of frame.sources)g.drawImage(lightingBubble(source.profile),source.cx-source.r,source.cy-source.r,source.r*2,source.r*2);
   lightingPreviousFrame=frame;lightingPreviousAmbient=ambient;lightingPreviousRoomKey=wallsReady?roomKey:null;
   if(!wallsReady)lightingPreviousFrame=null;
   lightingStats.rebuilds++;lightingStats.bubbleDraws+=frame.sources.length;
  }
  ctx.save();
  try{ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='multiply';ctx.imageSmoothingEnabled=true;ctx.drawImage(lightingBuffer,0,0,frame.width,frame.height);}
  finally{ctx.restore();}
  lightingFlashComposed=hasFlash;
  return frame.sources.length;
 }catch(error){lightingEnabled=false;lightingUnavailable=true;lightingRelease();lightingSync();$('lightPreviewHint').textContent='Trình duyệt không hỗ trợ lớp ánh sáng này. Đã trở về đồ họa thường.';return 0;}
}
