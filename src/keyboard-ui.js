/* Per-character save1 key configuration. Context actions always use the visible guarded buttons. */
const keyGroups={move:'Di chuyển',skill:'Chiêu thức',item:'Vật phẩm',context:'Nút ngữ cảnh',fly:'Khi bay',general:'Chức năng',windows:'Cửa sổ'};
const keyDefinitions=[
 ...[['up','Lên','KeyW'],['left','Trái','KeyA'],['down','Xuống','KeyS'],['right','Phải','KeyD']].map(([id,label,code])=>({id,group:'move',label,code})),
 ...Array.from({length:6},(_,i)=>({id:'skill'+i,group:'skill',label:'Chiêu '+(i+1),code:'F'+(i+1)})),
 ...Array.from({length:6},(_,i)=>({id:'item'+i,group:'item',label:'Ô vật phẩm '+(i+1),code:'Digit'+(i+1)})),
 {id:'other',group:'general',label:'Other',code:'F7'},
 {id:'autoAttack',group:'general',label:'Bật / tắt tự đánh',code:'Digit7'},
 ...Array.from({length:3},(_,i)=>({id:'context'+i,group:'context',label:'Nút ngữ cảnh '+(i+1),code:'F'+(i+8)})),
 ...[['flyUp','Bay lên','F1'],['flyDown','Bay xuống','F2'],['travelLand','Hạ cánh','F3']].map(([id,label,code])=>({id,group:'fly',label,code})),
 ...[['interact','Tương tác','KeyE'],['summon','Gọi / thu Pokémon','Space'],['dex','Pokédex','KeyP'],['target','Chuyển mục tiêu','Tab'],['ball','Chọn Pokéball','KeyC']].map(([id,label,code])=>({id,group:id==='dex'?'windows':'general',label,code}))
];
keyDefinitions.push(...[['bag','Túi vật phẩm','KeyB'],['party','Đội Pokémon','KeyT'],['map','Bản đồ','KeyM'],['calendar','Lịch','KeyL'],['trainer','Nhân vật','KeyH'],['journal','Nhiệm vụ','KeyJ'],['info','Thông tin Pokémon','KeyI']].map(([id,label,code])=>({id,label,code,group:'windows'})));
const defaultKeyBindings=Object.fromEntries(keyDefinitions.map(d=>[d.id,d.code]));
const pressedKeyMoves=new Map();let pendingKeyBinding=null;
function allowedKeyCode(code){return /^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|F(?:[1-9]|1[0-2])|Space|Enter|Tab|Backspace|Home|End|PageUp|PageDown)$/.test(code);}
function eventKeyCode(e){if(e.code)return e.code;const k=e.key;if(k===' ')return'Space';if(/^[a-z]$/i.test(k))return'Key'+k.toUpperCase();if(/^[0-9]$/.test(k))return'Digit'+k;return k;}
function keyLabel(code){return code.replace(/^Key|^Digit|^Numpad/,'').replace('ArrowUp','↑').replace('ArrowDown','↓').replace('ArrowLeft','←').replace('ArrowRight','→');}
function keyConflict(bindings){
 for(let i=0;i<keyDefinitions.length;i++)for(let j=0;j<i;j++){
  const a=keyDefinitions[i],b=keyDefinitions[j];if(bindings[a.id]!==bindings[b.id])continue;
  // Flight replaces the combat/item/context dock, so these groups may share a key.
  if((a.group==='fly'&&['skill','item','context'].includes(b.group))||(b.group==='fly'&&['skill','item','context'].includes(a.group)))continue;
  return b;
 }return null;
}
function gameKeyBindings(){const raw=world.storyState().keyBindings,next={...defaultKeyBindings};for(const d of keyDefinitions)if(allowedKeyCode(raw?.[d.id]||''))next[d.id]=raw[d.id];for(const d of keyDefinitions.filter(d=>(d.group==='windows'||d.id==='autoAttack')&&!allowedKeyCode(raw?.[d.id]||''))){if(keyDefinitions.some(other=>other.id!==d.id&&next[other.id]===next[d.id])){for(const code of ['KeyO','KeyU','KeyL','KeyN','KeyV','KeyK','KeyR','KeyG','KeyZ','KeyX','F11','F12'])if(!Object.values(next).includes(code)){next[d.id]=code;break;}}}return keyConflict(next)?{...defaultKeyBindings}:next;}
function visibleContextButtons(){
 const ids=armedBallSlot!==null?['throwBall','cancelBall']:['touchQuest','touchShop','touchPC','touchTalk','inspectPet','cycleTarget'];
 return ids.map($).filter(b=>b&&!b.hidden&&b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden');
}
function handleGameKeyboard(e){
 if(e.ctrlKey||e.altKey||e.metaKey)return false;const code=eventKeyCode(e),bindings=gameKeyBindings();
 if(world.fishingSession&&(code==='Space'||code==='Escape')){e.preventDefault();if(!e.repeat){if(code==='Space')world.reelFishing();else world.cancelFishing('Đã dừng câu.');save();renderUI();}return true;}
 const movement={up:'w',left:'a',down:'s',right:'d'},arrow={ArrowUp:'up',ArrowLeft:'left',ArrowDown:'down',ArrowRight:'right'};
 const move=arrow[code]||Object.keys(movement).find(id=>bindings[id]===code);
 if(move){e.preventDefault();pressedKeyMoves.set(code,movement[move]);keys.add(movement[move]);return true;}
 const mapped=keyDefinitions.filter(d=>bindings[d.id]===code);if(!mapped.length&&code!=='Space')return false;
 e.preventDefault();if(e.repeat)return true;
 // Map is read-only navigation, not a combat or field command. Keep its
 // configured keyboard shortcut available while mounted, flying or swimming.
 if(mapped.some(d=>d.id==='map')){openWorldMap();return true;}
 const travel=world.travelState()?.mode;
 if(travel==='fly'){
  const action=mapped.find(d=>d.group==='fly');if(action){const b=$(action.id);if(b&&!b.disabled)b.click();}return true;
 }
 if(travel)return true;
 const temporary=visibleContextButtons();
 if(code==='Space'&&temporary[0]&&['touchQuest','touchShop','touchPC','touchTalk'].includes(temporary[0].id)){if(!temporary[0].disabled)temporary[0].click();return true;}
 const action=mapped.find(d=>d.group!=='fly');if(!action)return true;
 if(action.group==='skill'){disarmOtherOrder();armedBallSlot=null;requestCombatSkill(Number(action.id.slice(5)));}
 else if(action.group==='item')activateQuickSlot(Number(action.id.slice(4)));
 else if(action.group==='context'){const b=temporary[Number(action.id.slice(7))];if(b&&!b.disabled)b.click();}
 else if(action.group==='windows')performGameShortcut(action.id);
 else if(action.id==='other')toggleOtherOrder();
 else if(action.id==='autoAttack'){if(!$('autoAttackButton').hidden&&!$('autoAttackButton').disabled)$('autoAttackButton').click();}
 else if(action.id==='interact')interactContext();
 else if(action.id==='summon')world.toggleSummon();
 else if(action.id==='dex')openDex();
 else if(action.id==='target')world.cycleTarget(e.shiftKey?-1:1);
 else if(action.id==='ball'){const slot=world.itemsState().quickSlots.findIndex(id=>D.itemCatalog[id]?.kind==='ball');if(slot>=0)armBall(slot);else world.message('Gán Pokéball vào ô vật phẩm trước khi bắt.');}
 renderUI();return true;
}
document.addEventListener('keyup',e=>{const code=eventKeyCode(e),move=pressedKeyMoves.get(code);pressedKeyMoves.delete(code);if(move&&![...pressedKeyMoves.values()].includes(move))keys.delete(move);});
window.addEventListener('blur',()=>pressedKeyMoves.clear());
document.addEventListener('visibilitychange',()=>{if(document.hidden){pressedKeyMoves.clear();keys.clear();}});
const keybindDialog=document.createElement('dialog');keybindDialog.id='keybindDialog';keybindDialog.setAttribute('aria-labelledby','keybindTitle');keybindDialog.innerHTML='<header><h2 id="keybindTitle">Cài đặt phím</h2><button id="closeKeybinds" aria-label="Đóng cài đặt phím">✕</button></header><p class="keybindHelp">Bấm một ô rồi nhấn phím muốn gán. Mũi tên vẫn dùng để di chuyển; Shift + phím chuyển mục tiêu để chọn ngược. Esc đóng hoặc hủy gán phím. Space dùng nói chuyện khi có nút tương tác.</p><div id="keybindRows"></div><footer><button id="resetKeybinds">Khôi phục mặc định</button><p id="keybindStatus" role="status"></p></footer>';document.body.append(keybindDialog);
function renderKeybinds(){const bindings=gameKeyBindings(),host=$('keybindRows');host.replaceChildren();for(const [group,label]of Object.entries(keyGroups)){const section=document.createElement('section'),h=document.createElement('h3');h.textContent=label;section.append(h);for(const d of keyDefinitions.filter(d=>d.group===group)){const row=document.createElement('div');row.className='keybindRow';const text=document.createElement('span');text.textContent=d.label;const button=document.createElement('button');button.type='button';button.dataset.binding=d.id;button.textContent=pendingKeyBinding===d.id?'Nhấn phím…':keyLabel(bindings[d.id]);button.setAttribute('aria-label',d.label+' · '+keyLabel(bindings[d.id]));button.onclick=()=>{pendingKeyBinding=d.id;$('keybindStatus').textContent='Nhấn phím cho '+d.label+'. Esc để hủy.';renderKeybinds();};row.append(text,button);section.append(row);}host.append(section);}}
function closeKeybinds(){pendingKeyBinding=null;keybindDialog.close();syncOverlayPause();}
function openKeybinds(){closeOwnedWindows();closeMobileMenu();pendingKeyBinding=null;renderKeybinds();$('keybindStatus').textContent='Thay đổi được lưu cùng nhân vật.';keybindDialog.showModal();syncOverlayPause();}
$('closeKeybinds').onclick=closeKeybinds;keybindDialog.addEventListener('cancel',e=>{e.preventDefault();closeKeybinds();});$('resetKeybinds').onclick=()=>{delete world.storyState().keyBindings;pendingKeyBinding=null;save();renderKeybinds();renderKeyboardHints();$('keybindStatus').textContent='Đã khôi phục phím mặc định.';};
document.addEventListener('keydown',e=>{
 if(!keybindDialog.open)return;
 if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(pendingKeyBinding){pendingKeyBinding=null;renderKeybinds();$('keybindStatus').textContent='Đã hủy gán phím.';}else closeKeybinds();return;}
 if(!pendingKeyBinding)return;e.preventDefault();e.stopImmediatePropagation();const code=eventKeyCode(e);if(e.repeat)return;
 if(e.ctrlKey||e.altKey||e.metaKey||!allowedKeyCode(code)){$('keybindStatus').textContent='Chọn một phím chữ, số, F1–F12 hoặc phím điều hướng.';return;}
 const next={...gameKeyBindings(),[pendingKeyBinding]:code},conflict=keyConflict(next);if(conflict){$('keybindStatus').textContent='Phím này đang dùng cho '+conflict.label+'. Đổi phím đó trước.';return;}
 world.storyState().keyBindings=next;pendingKeyBinding=null;pressedKeyMoves.clear();keys.clear();save();renderKeybinds();renderKeyboardHints();$('keybindStatus').textContent='Đã lưu phím.';
},true);
const syncBeforeKeybinds=syncOverlayPause;syncOverlayPause=function(){syncBeforeKeybinds();if(keybindDialog.open)paused=true;if(paused){pressedKeyMoves.clear();keys.clear();}};
const settings=document.querySelector('[data-panel="settings"]'),keyHeading=document.createElement('h3'),keyButton=document.createElement('button');keyHeading.textContent='BÀN PHÍM';keyButton.id='keybindButton';keyButton.textContent='Cài đặt phím';keyButton.onclick=openKeybinds;const anchor=settings.querySelector('h3');anchor.before(keyHeading,keyButton);
function renderKeyboardHints(){
 const bindings=gameKeyBindings(),hint=(b,id)=>{if(!b)return;b.setAttribute('aria-keyshortcuts',keyLabel(bindings[id]));b.dataset.keyHint=keyLabel(bindings[id]);};
 [...$('skills').children].forEach((b,i)=>{const key=b.querySelector('.key');if(key)key.textContent=keyLabel(bindings['skill'+i]);});quickButtons.forEach((b,i)=>hint(b,'item'+i));hint($('calendarOpenButton'),'calendar');hint($('otherButton'),'other');hint($('autoAttackButton'),'autoAttack');hint($('flyUp'),'flyUp');hint($('flyDown'),'flyDown');hint($('travelLand'),'travelLand');
 for(const b of $('contextActions').children){delete b.dataset.keyHint;b.removeAttribute('aria-keyshortcuts');}visibleContextButtons().slice(0,3).forEach((b,i)=>hint(b,'context'+i));
}
const hudBeforeKeyboard=renderCompactHUD;renderCompactHUD=function(){hudBeforeKeyboard();renderKeyboardHints();};
