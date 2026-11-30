let mobileMenuOpen=false;
const TOUCH_DIRECTIONS=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
const touchState={dx:0,dy:0,pointerId:null};
function touchMovement(){return paused?{dx:0,dy:0}:touchState;}
function resetTouch(){touchState.dx=touchState.dy=0;touchState.pointerId=null;$('moveKnob').style.transform='translate(0px,0px)';}
function syncOverlayPause(){paused=$('dex').open||$('npcDialog').open||$('itemPicker').open||$('worldMap').open||mobileMenuOpen;keys.clear();resetTouch();}
function closeMobileMenu(){mobileMenuOpen=false;document.body.classList.remove('menu-open');$('menuButton').setAttribute('aria-expanded','false');syncOverlayPause();}
function toggleMobileMenu(){mobileMenuOpen=!mobileMenuOpen;document.body.classList.toggle('menu-open',mobileMenuOpen);$('menuButton').setAttribute('aria-expanded',String(mobileMenuOpen));syncOverlayPause();}
function updateJoystick(clientX,clientY){
  const rect=$('movePad').getBoundingClientRect(),dx=clientX-(rect.left+rect.width/2),dy=clientY-(rect.top+rect.height/2),distance=Math.hypot(dx,dy),radius=rect.width*.28;
  if(distance<12){touchState.dx=touchState.dy=0;}else{const direction=TOUCH_DIRECTIONS[(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8];touchState.dx=direction[0];touchState.dy=direction[1];world.path=[];pendingTalk=null;}
  const scale=distance?Math.min(radius,distance)/distance:0;$('moveKnob').style.transform=`translate(${dx*scale}px,${dy*scale}px)`;
}
$('movePad').addEventListener('pointerdown',e=>{
  if(paused||touchState.pointerId!==null)return;e.preventDefault();touchState.pointerId=e.pointerId;
  try{$('movePad').setPointerCapture(e.pointerId);}catch{}
  updateJoystick(e.clientX,e.clientY);
});
$('movePad').addEventListener('pointermove',e=>{if(e.pointerId===touchState.pointerId){e.preventDefault();updateJoystick(e.clientX,e.clientY);}});
for(const name of ['pointerup','pointercancel','lostpointercapture'])$('movePad').addEventListener(name,e=>{if(e.pointerId===touchState.pointerId)resetTouch();});
window.addEventListener('blur',resetTouch);document.addEventListener('visibilitychange',()=>{if(document.hidden)resetTouch();});
$('menuButton').onclick=toggleMobileMenu;$('drawerShade').onclick=closeMobileMenu;
$('touchTarget').onclick=()=>{if(paused)return;world.selectNearest();renderUI();};
$('touchSummon').onclick=()=>{if(paused)return;world.toggleSummon();motion.entries.delete('pet');renderUI();};
$('touchCatch').onclick=()=>{if(paused)return;world.catchTarget();renderUI();};
$('touchTalk').onclick=()=>{if(paused)return;const npc=world.nearestNpc();if(npc)openNpc(npc.id);};
$('mobileSave').onclick=()=>{closeMobileMenu();save(true);renderUI();};
$('mobileLoad').onclick=()=>{closeMobileMenu();$('loadButton').click();};
$('mobileCancel').onclick=()=>{world.cancelTarget();world.path=[];pendingTalk=null;closeMobileMenu();renderUI();};
let toastSignature='',toastUntil=0;
function renderTouchControls(){
  $('touchTalk').disabled=!world.nearestNpc();$('touchSummon').textContent=world.summoned?'Thu về':'Gọi ra';
  $('touchCatch').disabled=!world.isCatchable(world.target)&&!(!world.target&&world.nearestFainted());
  const mobile=innerWidth<=900;$('dexButton').textContent=mobile?'Pokédex':'Pokédex · P';
  if(mobile){$('dockTitle').textContent=`${world.form().name.toUpperCase()} · CẤP ${world.team[world.active].level} · ${world.summoned?'CHẠM CHIÊU ĐỂ DÙNG':'GỌI POKÉMON ĐỂ CHIẾN ĐẤU'}`;}
  const latest=world.events.at(-1)||'';
  if(latest!==toastSignature){toastSignature=latest;toastUntil=performance.now()+3000;$('mobileToast').textContent=latest.startsWith('Tab chọn đích:')?'Giữ cần để di chuyển. Chọn đích rồi chạm chiêu để tấn công.':latest;}
  $('mobileToast').hidden=performance.now()>toastUntil;
}
const mobileMedia=window.matchMedia('(max-width:900px)');
mobileMedia.addEventListener('change',()=>{resetTouch();closeMobileMenu();resize();});
// Browsers often synthesize click only for the primary touch. Convert a short
// secondary-finger tap to click too, while suppressing its later ghost click.
const tapCandidates=new Map(),recentTouchClicks=new WeakMap();let blockGhostClickUntil=0;
document.addEventListener('pointerdown',event=>{
  blockGhostClickUntil=0;
  if(event.pointerType!=='touch')return;const button=event.target.closest('button');
  if(button&&!button.disabled)tapCandidates.set(event.pointerId,{button,x:event.clientX,y:event.clientY});
},true);
document.addEventListener('pointerup',event=>{
  const tap=tapCandidates.get(event.pointerId);if(!tap)return;tapCandidates.delete(event.pointerId);
  recentTouchClicks.set(tap.button,performance.now());blockGhostClickUntil=performance.now()+700;const rect=tap.button.getBoundingClientRect();
  if(!tap.button.disabled&&Math.hypot(event.clientX-tap.x,event.clientY-tap.y)<=12&&event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom){
    event.preventDefault();tap.button.click();
  }
},true);
document.addEventListener('pointercancel',event=>{const tap=tapCandidates.get(event.pointerId);if(tap)recentTouchClicks.set(tap.button,performance.now());tapCandidates.delete(event.pointerId);},true);
document.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(event.isTrusted&&(performance.now()<blockGhostClickUntil||(button&&performance.now()-(recentTouchClicks.get(button)??-Infinity)<700))){event.preventDefault();event.stopImmediatePropagation();blockGhostClickUntil=0;}
},true);
