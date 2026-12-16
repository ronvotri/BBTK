/* Standard Gamepad API layout: positional buttons, family-specific labels.
 * Never synthesize keyboard state or repeat casts/items while a button is held. */
const padNames={xbox:['A','B','X','Y','LB','RB','LT','RT','View','Menu','L3','R3'],switch:['B','A','Y','X','L','R','ZL','ZR','−','+','L3','R3'],ps:['×','○','□','△','L1','R1','L2','R2','Share','Options','L3','R3']};
const defaultPadBindings=Object.freeze({...Object.fromEntries(Array.from({length:6},(_,i)=>['skill'+i,i])),...Object.fromEntries(Array.from({length:6},(_,i)=>['shortcut'+i,i])),modifier:6,itemModifier:7,click:7,map:8,menu:9,summon:10,other:11,context0:12,context1:13,targetPrev:14,targetNext:15,flyUp:0,flyDown:1,land:2,confirm:0,back:1});
const padActionLabels={...Object.fromEntries(Array.from({length:6},(_,i)=>['skill'+i,'Chiêu / vật phẩm '+(i+1)])),...Object.fromEntries(['Túi vật phẩm','Thông tin Pokémon','Pokédex','Lịch','Nhân vật','Nhiệm vụ'].map((label,i)=>['shortcut'+i,label])),modifier:'Giữ: phím tắt',itemModifier:'Giữ: vật phẩm',click:'Bấm con trỏ',map:'Mở bản đồ',menu:'Mở menu',summon:'Gọi / thu · giữ để chọn nhanh',other:'Blink / Other · chọn bản thân: Teleport',context0:'Đánh thường / Ném Ball',context1:'Dừng / Bỏ đích / Hủy Ball',targetPrev:'Chọn mục tiêu trước',targetNext:'Chọn mục tiêu sau',flyUp:'Bay lên',flyDown:'Bay xuống',land:'Hạ cánh / Xuống Pokémon',confirm:'Xác nhận',back:'Quay lại'};
function padButtonName(i,family=padState.family){return [...padNames[family],'↑','↓','←','→'][i]||'?';}
function padBindingConflict(b){const groups=[Object.keys(defaultPadBindings).filter(k=>!['flyUp','flyDown','land','confirm','back','click'].includes(k)&&!k.startsWith('shortcut')),['flyUp','flyDown','land','itemModifier','map','menu','other','summon','modifier'],['confirm','back','click','menu']];if(Object.keys(defaultPadBindings).some(k=>!Number.isInteger(b[k])||b[k]<0||b[k]>15))return 'Chọn một nút hợp lệ.';for(const g of groups){const used=new Map();for(const k of g){if(used.has(b[k]))return padActionLabels[k]+' trùng nút với '+padActionLabels[used.get(b[k])]+'.';used.set(b[k],k);}}if(new Set(Array.from({length:6},(_,i)=>b['shortcut'+i])).size!==6||Array.from({length:6},(_,i)=>b['shortcut'+i]).some(i=>[b.modifier,b.itemModifier,b.menu,b.map,b.other,b.summon].includes(i)))return 'Sáu phím tắt cần nút riêng, không trùng cò hoặc chức năng chính.';if(b.click!==b.itemModifier)return 'Bấm con trỏ dùng chạm nhanh cùng cò vật phẩm.';if(['confirm','back','click','menu'].some(k=>b[k]>=12))return 'D-pad được giữ để điều hướng trong menu.';return '';}
function padBindings(){const raw=world.storyState().gamepad?.bindings,b={...defaultPadBindings,...raw};return padBindingConflict(b)?{...defaultPadBindings}:b;}
const padState={index:null,id:'',family:'xbox',previous:[],move:{dx:0,dy:0},cursor:{x:0,y:0},blocked:true,world:null,layer:false,last:0,focus:true,dialog:null};
function padConfig(){const c=world.storyState().gamepad||{};return{enabled:c.enabled!==false,family:['xbox','switch','ps'].includes(c.family)?c.family:'auto',profile:BBTKPadInput.profiles.includes(c.profile)?c.profile:'auto',deadzone:Number.isFinite(c.deadzone)?Math.max(.15,Math.min(.4,c.deadzone)):.22,bindings:padBindings()};}
function detectPadFamily(id){return /switch|nintendo|joy.con|pro controller/i.test(id)?'switch':/playstation|dualsense|dualshock|sony|wireless controller.*054c|054c/i.test(id)?'ps':'xbox';}
function padFamily(id){const c=padConfig();return c.family!=='auto'?c.family:detectPadFamily(id);}
function gamepadMovement(){return !paused&&!padState.blocked?padState.move:{dx:0,dy:0};}
const padCursor=document.createElement('div');padCursor.id='gamepadCursor';padCursor.hidden=true;padCursor.setAttribute('aria-hidden','true');padCursor.innerHTML='<svg viewBox="0 0 24 24"><path d="M3 2v18l5-5 4 7 4-2-4-7h8Z"/></svg>';document.body.append(padCursor);
const padPanel=document.createElement('section');padPanel.id='gamepadSettings';padPanel.innerHTML='<p id="gamepadStatus" role="status"></p>';document.querySelector('[data-panel="settings"]').append(padPanel);
function padStatus(text){const n=$('gamepadStatus');if(n.textContent!==text)n.textContent=text;}
function renderGamepadSettings(){}
const padFocusableSelector='button,input:not([type=hidden]),select,textarea,summary,a[href],[contenteditable=true],[tabindex],[role=button],[role=tab]';
function padIsFocusable(el,scope=null){
 if(!el?.isConnected||scope&&!scope.contains(el)||!el.matches(padFocusableSelector)||el.matches(':disabled,[aria-disabled=true]')||el.closest('[hidden],[inert]')||el.hasAttribute('tabindex')&&el.tabIndex<0)return false;
 const closed=el.closest('details:not([open])');if(closed&&el!==closed.querySelector(':scope > summary')&&!closed.querySelector(':scope > summary')?.contains(el))return false;
 return !!el.getClientRects().length&&getComputedStyle(el).visibility==='visible';
}
function padButtons(scope){return [...scope.querySelectorAll(padFocusableSelector)].filter(el=>padIsFocusable(el,scope));}
function padBack(dialog){if(dialog){const event=new Event('cancel',{cancelable:true});if(dialog.dispatchEvent(event)){dialog.close();syncOverlayPause();}}else closeMobileMenu();}
// Vertical navigation always traverses the complete visible control order.
 // Horizontal navigation retains spatial movement and value adjustment.
function padChangeValue(el,delta){
 const key=padMenuKey(el);
 if(el.tagName==='SELECT'){
  const opts=[...el.options].filter(o=>!o.disabled),i=opts.indexOf(el.selectedOptions[0]);if(!opts.length)return false;
  el.value=opts[(i+delta+opts.length)%opts.length].value;
 }else if(el.type==='range'){el.value=Number(el.value)+delta*Number(el.step||1);el.dispatchEvent(new Event('input',{bubbles:true}));}
 else return false;
 el.dispatchEvent(new Event('change',{bubbles:true}));
 const replacement=key?document.querySelector(key):el;if(padIsFocusable(replacement))padMenuFocus(replacement);return true;
}
function padMenuDirection(scope,dx,dy){
 if(scope.id==='calendarDialog'&&calendarPadDirection(dx,dy))return;
 if(scope.id==='campDialog'&&campPadDirection(dx,dy))return;
 const list=padButtons(scope);if(!list.length)return;const current=list.includes(document.activeElement)?document.activeElement:null;
 if(current&&dx&&!dy&&padChangeValue(current,dx))return;
 let next=list[0];if(current){
  // Horizontal traversal also reaches the last, partially filled row.
  const grid=current.closest('#padKeys,#dexList,#partyList,#bagGrid,#shopGrid,#pcParty,#pcGrid,#depotGrid,#depotVaultGrid');
  if(grid){
   const cells=list.filter(el=>grid.contains(el)),i=cells.indexOf(current);
   if(dx&&cells[i+dx])return padMenuFocus(cells[i+dx]);
   if(dy){
    const r=current.getBoundingClientRect();
    const target=cells.map(el=>({el,r:el.getBoundingClientRect()}))
     .filter(c=>(c.r.top-r.top)*dy>2)
     .sort((a,b)=>Math.abs(a.r.top-r.top)-Math.abs(b.r.top-r.top)||Math.abs(a.r.left-r.left)-Math.abs(b.r.left-r.left))[0];
    if(target)return padMenuFocus(target.el);
    const boundary=dy>0?cells.at(-1):cells[0];
    return padMenuFocus(list[(list.indexOf(boundary)+dy+list.length)%list.length]);
   }
  }
  const index=list.indexOf(current);if(dy){next=list[(index+dy+list.length)%list.length];}
  else{const a=current.getBoundingClientRect(),x=a.x+a.width/2,y=a.y+a.height/2;
   const candidates=list.filter(b=>b!==current).map(b=>{const r=b.getBoundingClientRect(),vx=r.x+r.width/2-x,vy=r.y+r.height/2-y;return{b,forward:vx*dx,score:Math.hypot(vx,vy)+Math.abs(vy)*2};}).filter(c=>c.forward>2).sort((a,b)=>a.score-b.score);
   next=candidates[0]?.b||list[(index+dx+list.length)%list.length];}
 }padMenuFocus(next);
}
function padClick(other=false){const {x,y}=padState.cursor,hit=document.elementFromPoint(x,y);if(!hit)return;if(hit===canvas){if(!paused){if(other&&!otherArmed){if(armedBallSlot!==null)return;armOtherOrder(world.summoned&&world.hasHM('Blink')&&!world.travelState()?'blink':undefined);}handleMapTap(x,y);}return;}const button=hit.closest(padFocusableSelector);if(button&&!button.disabled&&!button.closest('[hidden]')){button.focus();button.click();}}
// A controller Ball chord selects only. D-pad confirms a particular KO.
// Non-ball quick items keep their existing one-shot behavior.
function activatePadQuickSlot(slot){
 if(paused||world.travelState())return;
 const id=world.itemsState().quickSlots[slot];
 if(D.itemCatalog[id]?.kind!=='ball')return activateQuickSlot(slot);
 disarmOtherOrder();world.holdManualCombat();if(armedBallSlot!==slot)armBall(slot);
 if(armedBallSlot===slot){if(!captureTargets().includes(world.target))cycleCaptureTarget(1);renderUI();return true;}
}
function handlePadBattleDirection(b,edge){
 const direction=edge(b.targetPrev)?-1:edge(b.targetNext)?1:0,up=edge(b.context0),down=edge(b.context1);if(!direction&&!up&&!down)return false;
 if(world.fishingSession&&(up||down)){if(down)world.cancelFishing('Đã dừng câu.');else world.reelFishing();save();renderUI();return true;}
 if(armedBallSlot!==null){if(direction)cycleCaptureTarget(direction);else if(down){armedBallSlot=null;world.cancelTarget();}else if(up){if(captureTargets().includes(world.target))throwArmedBall(world.target);else{cycleCaptureTarget(1);world.message('Chọn Pokémon đã xỉu rồi nhấn lên để ném.');}}renderUI();return true;}
 if(direction){disarmOtherOrder();world.cycleTarget(direction);renderUI();return true;}
 if(down&&world.stopOrClearManualAttack()){renderUI();return true;}
 if(up&&world.target?.alive){disarmOtherOrder();if(world.startManualAttack())world.message('Đánh thường · '+world.catalog[world.target.name].name);renderUI();return true;}
 const context=visibleContextButtons(),button=context[up?0:1];if(button&&!button.disabled)button.click();return true;
}
function padReset(){padState.move={dx:0,dy:0};padState.blocked=true;padState.previous=[];padState.last=0;padState.layer='skills';padState.triggerPress=null;padState.partyHold=null;if(document.getElementById('padQuickParty')?.open)closePadQuickParty(false);if(typeof setPadLayer==='function')setPadLayer('skills');padState.priorAx=padState.priorAy=0;padState.stickIndex=-1;padCursor.hidden=true;}
window.addEventListener('blur',()=>{padState.focus=false;padReset();});window.addEventListener('focus',()=>{padState.focus=true;padReset();});document.addEventListener('visibilitychange',()=>{padState.focus=!document.hidden;padReset();});window.addEventListener('pointerdown',()=>{if(!document.hidden)padState.focus=true;});window.addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index===padState.index){padState.index=null;padReset();document.body.classList.remove('gamepad-active');renderKeyboardHints();}});
function pollGamepad(now){
 const dt=padState.last?Math.min(40,Math.max(0,now-padState.last)):16;padState.last=now;let pads=[];try{pads=typeof navigator.getGamepads==='function'?[...navigator.getGamepads()]:[];}catch{}
 const c=padConfig(),sample=c.enabled&&BBTKPadInput.pickSample(pads,padState.index,c.profile,c.deadzone),pad=sample?.pad;
 if(!pad){if(padState.index!==null){padState.index=null;padReset();document.body.classList.remove('gamepad-active');renderKeyboardHints();}padStatus(c.enabled?'Kết nối tay cầm, bấm một nút rồi thả để bắt đầu.':'Đã tắt tay cầm.');return;}
 const fresh=padState.index!==pad.index||padState.id!==pad.id||padState.world!==world;
 if(fresh){padReset();padState.index=pad.index;padState.id=pad.id;padState.family=padFamily(pad.id);padState.world=world;padState.cursor={x:innerWidth/2,y:innerHeight/2};renderGamepadSettings();}
 const bindings=c.bindings,input=sample.input;
 const down=input.buttons,edge=i=>down[i]&&!padState.previous[i];
 const [ax,ay,rx,ry]=input.axes,neutral=!down.some(Boolean)&&Math.hypot(ax,ay)<=c.deadzone&&Math.hypot(rx,ry)<=c.deadzone;
 if(typeof renderPadLiveInput==='function')renderPadLiveInput(down);
 const dialog=document.activeElement?.closest('dialog[open]')||($('quantityKeypad')?.open?$('quantityKeypad'):[...document.querySelectorAll('dialog[open]')].at(-1)||null),modal=dialog||mobileMenuOpen;
 if(padState.dialog!==modal){padState.dialog=modal;padState.blocked=true;padState.move={dx:0,dy:0};padState.triggerPress=null;padState.menuPointer=false;padState.menuRepeat=null;padState.menuScope=null;const scope=dialog||(mobileMenuOpen?$('sidePanel'):null);if(scope){padState.menuScope=scope;padState.menuKey=null;padMenuFocus(padMenuDefault(scope));}}
 if(document.hidden||!padState.focus){padReset();return;}
 const cursorHost=dialog||document.body;if(padCursor.parentElement!==cursorHost)cursorHost.append(padCursor);
 padState.layer=down[bindings.modifier]?'shortcuts':down[bindings.itemModifier]?'items':'skills';if(typeof setPadLayer==='function')setPadLayer(modal?'skills':padState.layer);document.body.classList.add('gamepad-active');padCursor.hidden=!!modal&&!padState.menuPointer;
 if(Math.hypot(rx,ry)>c.deadzone){padState.menuPointer=true;padCursor.hidden=false;const scale=dt*.65;padState.cursor.x+=rx*scale;padState.cursor.y+=ry*scale;if(!padState.blocked&&dialog?.id==='pokemonInfo'){const r=dialog.getBoundingClientRect();padState.cursor.x=Math.max(r.left+2,Math.min(r.right-2,padState.cursor.x));padState.cursor.y=Math.max(r.top+2,Math.min(r.bottom-2,padState.cursor.y));padPokemonInfoPointerScroll(padState.cursor.x,padState.cursor.y,ry,dt);}
  else if(!padState.blocked&&modal&&Math.abs(ry)>.5){
   padScrollAtEdge(dialog||$('sidePanel'),ry,dt);
  }
 }
 padState.cursor.x=Math.max(2,Math.min(innerWidth-2,padState.cursor.x));padState.cursor.y=Math.max(2,Math.min(innerHeight-2,padState.cursor.y));const cursorTransform='translate('+(padState.cursor.x-3)+'px,'+(padState.cursor.y-2)+'px)';if(padCursor.style.transform!==cursorTransform)padCursor.style.transform=cursorTransform;
 padStatus(padState.family.toUpperCase()+' · '+(padState.blocked?'Thả cần và nút để tiếp tục.':padState.layer==='shortcuts'?'Phím tắt':padState.layer==='items'?'Vật phẩm1–6':'Chiêu1–6'));
 if(typeof handleOpenPadParty==='function'&&handleOpenPadParty(down,edge,ax,ay,bindings)){padState.previous=down;return;}
 if(padState.blocked){padState.previous=down;if(neutral)padState.blocked=false;return;}
 padState.move={dx:0,dy:0};
 if(typeof capturePadBinding==='function'&&capturePadBinding(down,padState.previous)){padState.move={dx:0,dy:0};padState.previous=down;return;}
 if(modal||paused){padNavigateModal(dialog||$('sidePanel'),dialog,down,edge,ax,ay,bindings,now);}
 else{
  const stick=BBTKMotion.stickDirection(ax*100,ay*100,100*c.deadzone/.22,padState.stickIndex??-1);padState.stickIndex=stick.index;padState.move=Math.hypot(ax,ay)>c.deadzone?{dx:stick.dx,dy:stick.dy,ax,ay}:{dx:0,dy:0};
  if(edge(bindings.itemModifier)&&bindings.click===bindings.itemModifier)padState.triggerPress={at:now,used:false,world};
  const trigger=padState.triggerPress;if(trigger&&down.some((pressed,i)=>pressed&&i!==bindings.itemModifier))trigger.used=true;
  if(trigger&&!down[bindings.itemModifier]&&padState.previous[bindings.itemModifier]){padState.triggerPress=null;if(!trigger.used&&trigger.world===world&&now-trigger.at<240)padClick();}
  if(typeof handlePadPartyHold==='function'&&handlePadPartyHold(now,down,edge,ax,ay,bindings)){padState.previous=down;return;}
  if(edge(bindings.menu))toggleMobileMenu();else if(edge(bindings.map))openWorldMap();else if(bindings.click!==bindings.itemModifier&&edge(bindings.click))padClick();else if(edge(bindings.other)){if(down[bindings.modifier])openFieldCommands();else padClick(true);}
  else if(down[bindings.modifier]){for(let i=0;i<6;i++)if(edge(bindings['shortcut'+i]))performGameShortcut(controllerShortcuts[i][0]);}
  else if(world.travelState()){const mode=world.travelState().mode;if(mode==='fly'){if(edge(bindings.flyUp))$('flyUp').click();else if(edge(bindings.flyDown))$('flyDown').click();else if(edge(bindings.land))$('travelLand').click();}else if(edge(bindings.land))$('travelLand').click();}
  else if(!handlePadBattleDirection(bindings,edge)){for(let i=0;i<6;i++)if(edge(bindings['skill'+i])){if(down[bindings.itemModifier]){if(trigger)trigger.used=true;activatePadQuickSlot(i);}else{disarmOtherOrder();armedBallSlot=null;requestCombatSkill(i);}}}

 }
 padState.priorAx=ax;padState.priorAy=ay;padState.previous=down;
}
const keyboardBeforeGamepad=renderKeyboardHints;renderKeyboardHints=function(){keyboardBeforeGamepad();if(padState.index===null||!document.body.classList.contains('gamepad-active'))return;const b=padBindings(),n=k=>padButtonName(b[k]),hint=(el,text)=>{if(el)el.dataset.keyHint=text;};[...$('skills').children].forEach((el,i)=>{const k=el.querySelector('.key');if(k)k.textContent=n('skill'+i);});quickButtons.forEach((el,i)=>hint(el,n('itemModifier')+'+'+n('skill'+i)));hint($('otherButton'),n('other'));hint($('flyUp'),n('flyUp'));hint($('flyDown'),n('flyDown'));hint($('travelLand'),n('land'));visibleContextButtons().slice(0,2).forEach((el,i)=>hint(el,n('context'+i)));};
renderGamepadSettings();
