let mobileMenuOpen=false;
const touchState={dx:0,dy:0,ax:0,ay:0,index:-1,pointerId:null};
let joystickPress=null,shortJoystickTap=null;
function joystickGeometry(){
 const r=$('movePad').getBoundingClientRect();
 return {x:r.left+r.width/2,y:r.top+r.height/2,radius:r.width*.28,width:r.width,height:r.height};
}
function touchMovement(){
 if(paused){shortJoystickTap=null;return {dx:0,dy:0};}
 if(joystickPress&&joystickPress.world!==world)resetTouch();
 if(joystickPress){joystickPress.polled=true;shortJoystickTap=null;return touchState;}
 // A complete directional touch between two animation frames otherwise
 // disappears. Consume at most one ready step; never defer it into the next
 // movement interval, onto another floor or through a modal.
 const tap=shortJoystickTap;shortJoystickTap=null;
 if(tap&&tap.world===world&&tap.floor===world.player.z&&performance.now()<=tap.until&&!keys.size&&!world.path.length&&!world.travelling&&world.clock>=walkAt)return tap.direction;
 return touchState;
}
function resetTouch(){
 const id=touchState.pointerId,capture=joystickPress?.captureTarget||$('movePad');
 joystickPress=null;shortJoystickTap=null;
 const pad=$('movePad');pad.classList.remove('stick-active','stick-floating');pad.style.removeProperty('left');pad.style.removeProperty('top');pad.style.removeProperty('bottom');
 touchState.dx=touchState.dy=touchState.ax=touchState.ay=0;touchState.index=-1;touchState.pointerId=null;$('moveKnob').style.transform='translate(0px,0px)';
 // Clear ownership first, so lostpointercapture cannot reset a new press.
 try{if(id!==null&&capture.hasPointerCapture(id))capture.releasePointerCapture(id);}catch{}
}
function finishJoystick(event,allowShortTap){
 if(event.pointerId!==touchState.pointerId)return;
 const press=joystickPress,dir={dx:touchState.dx,dy:touchState.dy,ax:touchState.ax,ay:touchState.ay};
 const tap=allowShortTap&&press&&!press.polled&&press.world===world&&press.floor===world.player.z&&!paused&&!world.travelling&&!keys.size&&!world.path.length&&(dir.dx||dir.dy)&&world.clock>=walkAt&&performance.now()-press.at<=180?{world,floor:world.player.z,direction:dir,until:performance.now()+120}:null;
 resetTouch();shortJoystickTap=tap;
}
function syncOverlayPause(){paused=!!$('weatherInfoDialog')?.open||!!$('campDialog')?.open||!!$('calendarDialog')?.open||!!$('clanDialog')?.open||!!$('practiceDialog')?.open||!!$('coliseumDialog')?.open||!!$('skillInfoDialog')?.open||!!$('bagEquipDialog')?.open||!!$('depotDialog')?.open||!!$('characterDialog')?.open||!!$('trainerDialog')?.open||!!$('wardrobeDialog')?.open||!!$('fieldDialog')?.open||$('dex').open||$('npcDialog').open||$('itemPicker').open||$('worldMap').open||$('bagDialog').open||$('partyDialog').open||$('pokemonInfo').open||$('shopDialog').open||$('pcDialog').open||mobileMenuOpen;keys.clear();resetTouch();}
function closeMobileMenu(){mobileMenuOpen=false;document.body.classList.remove('menu-open');$('menuButton').setAttribute('aria-expanded','false');syncOverlayPause();}
function toggleMobileMenu(){mobileMenuOpen=!mobileMenuOpen;document.body.classList.toggle('menu-open',mobileMenuOpen);$('menuButton').setAttribute('aria-expanded',String(mobileMenuOpen));syncOverlayPause();}
function updateJoystick(clientX,clientY){
  const g=joystickPress?.geometry;if(!g)return;
  const dx=clientX-g.x,dy=clientY-g.y,distance=Math.hypot(dx,dy),radius=g.radius;
  Object.assign(touchState,BBTKMotion.stickDirection(dx,dy,radius,touchState.index));
  if(touchState.dx||touchState.dy){world.path=[];pendingTalk=null;pendingPc=null;pendingMapAction=null;}
  const scale=distance&&touchState.index>=0?Math.min(radius,distance)/distance:0;$('moveKnob').style.transform=`translate(${dx*scale}px,${dy*scale}px)`;
}
function beginJoystick(e,geometry,captureTarget){
  if(paused||touchState.pointerId!==null||e.pointerType==='mouse'&&e.button!==0)return false;
  e.preventDefault();shortJoystickTap=null;touchState.pointerId=e.pointerId;
  joystickPress={world,floor:world.player.z,at:performance.now(),geometry,polled:false,captureTarget};
  $('movePad').classList.add('stick-active');
  try{captureTarget.setPointerCapture(e.pointerId);}catch{}
  updateJoystick(e.clientX,e.clientY);return true;
}
// Every touch layout: the lower-left movement area stays usable without
// a visible control. Elsewhere on the left, a drag anchors a floating stick;
// an ordinary map tap still selects or walks exactly as before.
function floatingJoystickEligible(e){
 if(e.pointerType!=='touch'||!document.body.classList.contains('touch-layout')||paused||touchState.pointerId!==null)return false;
 const r=canvas.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<r.left+r.width*.46;
}
function startFloatingJoystick(e,start){
 if(!start?.floatStick||start.actor||start.mode!=='select'||start.world!==world||start.floor!==world.player.z||!floatingJoystickEligible({pointerType:'touch',clientX:start.x}))return false;
 const pad=$('movePad'),r=canvas.getBoundingClientRect(),g=joystickGeometry();
 if(!g.width||!g.height)return false;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 pad.classList.add('stick-floating');
 pad.style.left=clamp(start.x-r.left-g.width/2,0,Math.max(0,r.width-g.width))+'px';
 pad.style.top=clamp(start.y-r.top-g.height/2,0,Math.max(0,r.height-g.height))+'px';pad.style.bottom='auto';
 const ok=beginJoystick(e,{...g,x:start.x,y:start.y},canvas);
 if(!ok){pad.classList.remove('stick-floating');pad.style.removeProperty('left');pad.style.removeProperty('top');pad.style.removeProperty('bottom');}
 return ok;
}
$('movePad').addEventListener('pointerdown',e=>beginJoystick(e,joystickGeometry(),$('movePad')));
$('movePad').addEventListener('pointermove',e=>{if(e.pointerId===touchState.pointerId){e.preventDefault();updateJoystick(e.clientX,e.clientY);}});
// Document release fallback also covers failed capture and release outside pad.
document.addEventListener('pointerup',e=>finishJoystick(e,true),true);
document.addEventListener('pointercancel',e=>finishJoystick(e,false),true);
$('movePad').addEventListener('lostpointercapture',e=>finishJoystick(e,false));
canvas.addEventListener('lostpointercapture',e=>{if(joystickPress?.captureTarget===canvas)finishJoystick(e,false);});
window.addEventListener('blur',resetTouch);document.addEventListener('visibilitychange',()=>{if(document.hidden)resetTouch();});
window.addEventListener('resize',()=>{
 const old=joystickPress?.geometry,next=joystickGeometry();
 if(old&&(Math.hypot(old.x-next.x,old.y-next.y)>8||Math.abs(old.width-next.width)>2||Math.abs(old.height-next.height)>2))resetTouch();
 shortJoystickTap=null;mapTouchStarts.clear();
});
$('menuButton').onclick=toggleMobileMenu;$('drawerShade').onclick=closeMobileMenu;
$('touchTalk').onclick=()=>{if(paused)return;const npc=world.nearestNpc();if(npc)talkToResident(npc.id);};
$('mobileSave').onclick=()=>{closeMobileMenu();save(true);renderUI();};
$('mobileLoad').onclick=()=>{closeMobileMenu();$('loadButton').click();};
$('mobileCancel').onclick=()=>{world.cancelTarget();world.path=[];pendingTalk=null;pendingPc=null;closeMobileMenu();renderUI();};
let toastSignature='',toastUntil=0;
function renderTouchControls(){
  const npc=world.nearestNpc();$('touchTalk').hidden=!npc;$('touchTalk').textContent=npc?'💬 '+npc.name:'';
  const mobile=innerWidth<=900;
  if(mobile){$('dockTitle').textContent=`${world.form().name.toUpperCase()} · CẤP ${world.team[world.active].level} · ${world.summoned?'CHẠM CHIÊU ĐỂ DÙNG':'GỌI POKÉMON ĐỂ CHIẾN ĐẤU'}`;}
  const latest=world.events.at(-1)||'';
  if(latest!==toastSignature){toastSignature=latest;toastUntil=performance.now()+(latest.startsWith('Bảng thông báo · ')?Math.min(20000,Math.max(7000,latest.length*70)):3000);$('mobileToast').textContent=latest.startsWith('Tab chọn đích:')?'Giữ cần để di chuyển. Chọn đích rồi chạm chiêu để tấn công.':latest;}
  $('mobileToast').hidden=performance.now()>toastUntil;
}
const mobileMedia=window.matchMedia('(max-width:900px)');
mobileMedia.addEventListener('change',()=>{resetTouch();closeMobileMenu();resize();});
// Browsers often synthesize click only for the primary touch. Convert a short
// secondary-finger tap to click too, while suppressing its later ghost click.
const tapCandidates=new Map();let touchGhosts=[],realMousePress=null;
function rememberTouchGhost(event){
 const now=performance.now();touchGhosts=touchGhosts.filter(g=>now-g.at<700);
 touchGhosts.push({x:event.clientX,y:event.clientY,at:now,id:event.pointerId});
 if(touchGhosts.length>8)touchGhosts.shift();
}
function forgetTouchInputs(){tapCandidates.clear();touchGhosts=[];realMousePress=null;}
window.addEventListener('blur',forgetTouchInputs);
document.addEventListener('visibilitychange',()=>{if(document.hidden)forgetTouchInputs();});
window.addEventListener('resize',()=>tapCandidates.clear());
document.addEventListener('pointerdown',event=>{
 if(event.pointerType!=='touch'){
  // A real mouse/pen press at the same point is not a touch ghost.
  realMousePress={x:event.clientX,y:event.clientY,at:performance.now()};
  return;
 }
 realMousePress=null;
 const button=event.target.closest?.('button');
 if(button&&!button.disabled)tapCandidates.set(event.pointerId,{button,x:event.clientX,y:event.clientY,world,paused,dragged:false});
},true);
document.addEventListener('pointermove',event=>{
 const tap=tapCandidates.get(event.pointerId);
 if(tap&&Math.hypot(event.clientX-tap.x,event.clientY-tap.y)>12)tap.dragged=true;
},true);
document.addEventListener('pointerup',event=>{
 const tap=tapCandidates.get(event.pointerId);if(!tap)return;tapCandidates.delete(event.pointerId);
 rememberTouchGhost(event);
 const rect=tap.button.getBoundingClientRect();
 if(tap.world===world&&tap.paused===paused&&tap.button.isConnected&&!tap.button.disabled&&!tap.dragged&&Math.hypot(event.clientX-tap.x,event.clientY-tap.y)<=12&&event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom&&document.elementFromPoint(event.clientX,event.clientY)?.closest('button')===tap.button){
  event.preventDefault();tap.button.click();
 }
},true);
for(const type of ['pointercancel','lostpointercapture'])document.addEventListener(type,event=>{if(tapCandidates.has(event.pointerId)){rememberTouchGhost(event);tapCandidates.delete(event.pointerId);}},true);
document.addEventListener('click',event=>{
 if(!event.isTrusted||event.detail===0)return; // programmatic/keyboard activation
 const now=performance.now(),distance=g=>Math.hypot(event.clientX-g.x,event.clientY-g.y);
 touchGhosts=touchGhosts.filter(g=>now-g.at<700);
 const fromTouch=event.pointerType==='touch'||event.sourceCapabilities?.firesTouchEvents===true;
 const realMouse=!fromTouch&&realMousePress&&now-realMousePress.at<1500&&distance(realMousePress)<=16;
 if(realMouse){realMousePress=null;return;}
 // Match the actual released contact, including a click retargeted onto the
 // map when a dialog closes. Never block an unrelated click for 700ms.
 const i=touchGhosts.findIndex(g=>distance(g)<=16&&(event.pointerType!=='touch'||!event.pointerId||event.pointerId===g.id));
 if(i>=0){touchGhosts.splice(i,1);event.preventDefault();event.stopImmediatePropagation();}
},true);
