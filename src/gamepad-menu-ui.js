
/* Explicit in-game numeric entry: focusing the readonly field never invokes an IME.
 * Nested modal owns input until OK/Cancel; applying a quantity never trades. */
const quantityKeypad=document.createElement('dialog');
quantityKeypad.id='quantityKeypad';
quantityKeypad.setAttribute('aria-labelledby','quantityKeypadTitle');
quantityKeypad.innerHTML='<h2 id="quantityKeypadTitle">Số lượng</h2><output id="quantityKeypadValue" aria-live="polite"></output><p id="quantityKeypadRange"></p><div id="quantityKeypadGrid"></div><p id="quantityKeypadError" role="status"></p>';
document.body.append(quantityKeypad);
let quantityDraft=null,quantityReturnFocus=null,quantityFocusIndex=0;
const quantityActions=['1','2','3','4','5','6','7','8','9','clear','0','delete','cancel','max','ok'];
const quantityLabels={clear:'Xóa hết',delete:'⌫',cancel:'Hủy',max:'Tối đa',ok:'OK'};
for(const action of quantityActions){
 const button=document.createElement('button');button.type='button';button.dataset.quantityKey=action;
 button.textContent=quantityLabels[action]||action;if(action==='delete')button.setAttribute('aria-label','Xóa chữ số cuối');
 button.onclick=()=>quantityKeyAction(action);$('quantityKeypadGrid').append(button);
}
function isQuantityField(el){return !!el?.matches?.('#shopQuantity,#depotQuantity,#arenaQuantity');}
function quantityBounds(el){const min=Number(el.min||1),max=Number(el.max||999999);return {min,max:Math.max(min,max)};}
function renderQuantityDraft(){
 const d=quantityDraft;if(!d)return;
 $('quantityKeypadValue').textContent=d.value||'0';
 const {min,max}=quantityBounds(d.field);$('quantityKeypadRange').textContent='Từ '+min.toLocaleString('vi-VN')+' đến '+max.toLocaleString('vi-VN');
 $('quantityKeypadError').textContent='';
}
function openQuantityKeypad(field){
 if(!isQuantityField(field)||!field.isConnected||!field.closest('dialog[open]')||quantityKeypad.open)return false;
 quantityReturnFocus=null;quantityFocusIndex=0;quantityDraft={field,world,scope:field.closest('dialog'),value:String(field.value||''),replace:true};
 renderQuantityDraft();quantityKeypad.showModal();
 $('quantityKeypadGrid').firstElementChild.focus({preventScroll:true});return true;
}
function closeQuantityKeypad(apply){
 const d=quantityDraft;if(!d)return;
 if(apply){
  if(d.world!==world||!d.field.isConnected||!d.scope.open){closeQuantityKeypad(false);return;}
  const {min,max}=quantityBounds(d.field),n=Number(d.value);
  if(!d.value||!Number.isSafeInteger(n)||n<min||n>max){$('quantityKeypadError').textContent='Số lượng không hợp lệ.';return;}
  d.field.value=String(n);d.field.dispatchEvent(new Event('input',{bubbles:true}));d.field.dispatchEvent(new Event('change',{bubbles:true}));
 }
 quantityDraft=null;quantityKeypad.close();
 const confirm=apply&&(d.field.id==='arenaQuantity'?d.scope.querySelector('[data-arena-service=confirm]'):$(d.field.id==='shopQuantity'?'shopConfirm':'depotConfirm'));
 const next=confirm&&!confirm.disabled?confirm:d.field;
 if(next.isConnected&&d.scope.open){quantityReturnFocus=next;next.focus({preventScroll:true});}
}
function quantityKeyAction(action){
 const d=quantityDraft;if(!d)return;
 if(action==='ok'){closeQuantityKeypad(true);return;}
 if(action==='cancel'){closeQuantityKeypad(false);return;}
 if(action==='max')d.value=String(quantityBounds(d.field).max);
 else if(action==='clear')d.value='';
 else if(action==='delete')d.value=d.value.slice(0,-1);
 else if(/^\d$/.test(action)){const next=(d.replace?'':d.value)+action;d.value=next.replace(/^0+(?=\d)/,'').slice(0,6);}
 d.replace=false;renderQuantityDraft();
}
quantityKeypad.addEventListener('cancel',e=>{e.preventDefault();closeQuantityKeypad(false);});
quantityKeypad.addEventListener('keydown',e=>{
 if(/^\d$/.test(e.key)||e.key==='Backspace'||e.key==='Delete'){
  e.preventDefault();e.stopPropagation();quantityKeyAction(e.key==='Backspace'?'delete':e.key==='Delete'?'clear':e.key);
 }
});
document.addEventListener('click',e=>{if(isQuantityField(e.target))openQuantityKeypad(e.target);});
document.addEventListener('keydown',e=>{if(isQuantityField(e.target)&&['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();if(!e.repeat)openQuantityKeypad(e.target);}},true);
function quantityPadDirection(dx,dy){
 const list=[...$('quantityKeypadGrid').children],at=quantityFocusIndex;
 const row=Math.floor(at/3),col=at%3;
 quantityFocusIndex=dy?((row+dy+5)%5)*3+col:row*3+(col+dx+3)%3;
 padMenuFocus(list[quantityFocusIndex]);
}
/* Menu navigation never synthesizes a double click or a held transaction.
 * Cards select; confirmation remains an explicit, separate button press. */
function padMenuKey(el){
 if(!el)return null;if(el.id)return '#'+CSS.escape(el.id);
 const anchor=el.parentElement?.closest('[id]');if(!anchor)return null;
 for(const name of ['data-item','data-member','data-menu-member','data-party','data-box','data-category','data-filter','data-bag-filter','data-dexid','data-tab','data-control-tab','data-control-category','data-pad-binding','data-pad-capture','data-pad-button','data-binding','data-direction','data-quick-member','data-quantity-key','data-shiny-quality-index']){
  if(el.hasAttribute(name))return '#'+CSS.escape(anchor.id)+' ['+name+'="'+CSS.escape(el.getAttribute(name))+'"]';
 }
 // Rows without IDs (including quest summaries) can be rebuilt on refresh.
 const parts=[];for(let n=el;n&&n!==anchor;n=n.parentElement)parts.unshift(n.tagName.toLowerCase()+':nth-child('+(Array.prototype.indexOf.call(n.parentElement.children,n)+1)+')');
 return '#'+CSS.escape(anchor.id)+' > '+parts.join(' > ');
}
// Right stick can read long descriptions even when they contain no buttons.
function padScrollAtEdge(scope,ry,dt){
 const rect=scope.getBoundingClientRect(),cursor=padState.cursor;
 cursor.x=Math.max(rect.left+2,Math.min(rect.right-2,cursor.x));
 cursor.y=Math.max(rect.top+2,Math.min(rect.bottom-2,cursor.y));
 for(let el=document.elementFromPoint(cursor.x,cursor.y);el&&scope.contains(el);el=el.parentElement){
  if(el.scrollHeight<=el.clientHeight||!['auto','scroll'].includes(getComputedStyle(el).overflowY))continue;
  const edge=el.getBoundingClientRect();
  if(ry>0?cursor.y>=edge.bottom-26:cursor.y<=edge.top+26){
   const before=el.scrollTop;el.scrollTop+=ry*dt*.4;
   if(el.scrollTop!==before)return;
  }
 }
}
function padMenuFocus(el){
 if(!padIsFocusable(el))return false;
 if(quantityKeypad.open&&el.closest('#quantityKeypadGrid'))quantityFocusIndex=[...$('quantityKeypadGrid').children].indexOf(el);
 if(padState.menuFocused!==el){padState.menuFocused?.classList.remove('padMenuFocus');padState.menuFocused=el;el.classList.add('padMenuFocus');}
 if(el.tabIndex<0)el.tabIndex=0;
 el.focus({preventScroll:true});if(!el.matches('#infoLeftPane,#infoMoves,#dexDetail'))el.scrollIntoView({block:'nearest',inline:'nearest'});
 padState.menuKey=padMenuKey(el);padState.menuPointer=false;padCursor.hidden=true;return true;
}
function padMenuDefault(scope){
 if(scope.id==='npcDialog'&&scope.querySelector('#npcActions button:enabled'))return scope.querySelector('#npcActions button:enabled');
 const quest=scope.id==='shopDialog'&&scope.querySelector('#shopDetail [data-field-quest]:enabled');
 if(quest&&padIsFocusable(quest,scope))return quest;
 // Resume a nested view only at its original action. A fresh visit starts at the default pane.
 const resumed=document.activeElement;
 if(resumed.matches('.infoMoveRow,.dexMoveList button,input[type=search],#dexSearch')&&resumed.classList.contains('padMenuFocus')&&padIsFocusable(resumed,scope))return resumed;
 if(scope===quantityKeypad)return $('quantityKeypadGrid').children[quantityFocusIndex]||$('quantityKeypadGrid').firstElementChild;
 if(quantityReturnFocus&&scope.contains(quantityReturnFocus)){const el=quantityReturnFocus;quantityReturnFocus=null;if(padIsFocusable(el,scope))return el;}
 if(scope.id==='sidePanel'){const controls=$('keybindButton');return currentPanel==='settings'&&padIsFocusable(controls,scope)?controls:padButtons(scope).find(el=>!el.closest('.menuHead'))||$('closeMenu');}
 if(scope.id==='pokemonInfo')return $('infoLeftPane');
 if(scope.id==='dex')return dexShowDetail&&padIsFocusable($('dexDetail'),scope)?$('dexDetail'):scope.querySelector('#dexList [aria-pressed=true]')||padButtons(scope)[0];
 if(scope.id==='keybindDialog')return scope.querySelector('#controlTabs [aria-selected=true]')||padButtons(scope)[0];
 if(scope.id==='calendarDialog')return scope.querySelector('[data-calendar-day][aria-pressed=true]')||padButtons(scope)[0];
 if(scope.id==='campDialog')return scope.querySelector('#campOptions button:not(:disabled)')||$('closeCamp');
 return padButtons(scope).find(el=>el.matches('#bagGrid .selected,#shopGrid .selected,#depotGrid [aria-pressed=true],#depotVaultGrid [aria-pressed=true],#pcParty .selected'))||padButtons(scope).find(el=>!el.closest('.modalhead')&&el.type!=='search')||padButtons(scope)[0];
}
function padMenuActivate(el){
 if(!el||el.disabled)return;const key=padMenuKey(el),qualityScope=el.closest('#coliseumDialog');el.click();
 // Shiny service explicitly chooses the next safe action (confirm, retry, back).
 // Preserve that focus instead of blindly restoring the source control.
 if(qualityScope?.open&&padIsFocusable(document.activeElement,qualityScope)){padMenuFocus(document.activeElement);return;}
 if(key){const next=document.querySelector(key);if(padIsFocusable(next))padMenuFocus(next);}
}
function padMenuCycle(nodes,delta){
 const list=[...nodes].filter(el=>!el.disabled&&!el.closest('[hidden]')&&el.getClientRects().length);if(!list.length)return;
 const at=list.findIndex(el=>el.getAttribute('aria-pressed')==='true'||el.getAttribute('aria-selected')==='true'||el.classList.contains('selected'));
 padMenuActivate(list[(at+delta+list.length)%list.length]);
}
function padMenuShoulder(scope,direction,trigger){
 if(scope.id==='calendarDialog'&&!trigger){calendarChangeMonth(direction,true);return true;}
 if(trigger&&scope.id==='pokemonInfo'){if(browsePokemonInfo(direction))padMenuFocus($('infoLeftPane'));return true;}
 // Settings and Journal no longer have tabs. Shoulders must never activate
 // arbitrary update, save, external link or quest controls. D-pad moves focus.
 if(scope.id==='sidePanel')return true;
 if(scope.id==='keybindDialog'){padMenuCycle(scope.querySelectorAll(trigger?'#controlCategories button':'#controlTabs button'),direction);return true;}
 if(scope.id==='shopDialog'){
  if(trigger&&!world.isPokemonBuyer(shopNpcId))padMenuCycle(scope.querySelectorAll('#shopCategories button'),direction);
  else if(trigger&&world.isPokemonBuyer(shopNpcId)&&shopSide==='sell')padMenuActivate($(direction<0?'shopBoxPrev':'shopBoxNext'));
  else padMenuCycle(scope.querySelectorAll('.serviceTabs button:not([hidden])'),direction);
  padMenuFocus(scope.querySelector('#shopGrid .selected')||padMenuDefault(scope));return true;
 }
 if(scope.id==='depotDialog'){
  padMenuActivate($(direction<0?'depotDeposit':'depotWithdraw'));padMenuFocus($(direction<0?'depotGrid':'depotVaultGrid').querySelector('button')||$(direction<0?'depotDeposit':'depotWithdraw'));return true;
 }
 if(scope.id==='pcDialog'){
  if(trigger)padMenuActivate($(direction<0?'pcPrev':'pcNext'));
  padMenuFocus($(direction<0?'pcParty':'pcGrid').querySelector('.selected,button')||padMenuDefault(scope));return true;
 }
 const tabs=scope.querySelectorAll('[role=tab],[data-bag-filter],.dexTabs button');if(tabs.length){padMenuCycle(tabs,direction);return true;}return false;
}
/* Pokémon information is mostly read-only content. Moving focus between its
 * few buttons cannot reliably scroll that content, especially behind a sticky
 * header. Scroll the actual pane and keep an explicit, reversible focus path. */
function padPokemonInfoPane(){
 const dialog=$('pokemonInfo');
 if(!document.body.classList.contains('landscape-layout'))return dialog;
 return document.activeElement?.closest('#infoMoves')?$('infoMoves'):$('infoLeftPane');
}
function padPokemonInfoDirection(dx,dy){
 const dialog=$('pokemonInfo'),left=$('infoLeftPane'),right=$('infoMoves'),header=dialog.querySelector('.modalhead');
 const landscape=document.body.classList.contains('landscape-layout'),current=document.activeElement,headerButtons=padButtons(header),inHeader=header.contains(current);
 if(dy){
  const pane=padPokemonInfoPane(),before=pane.scrollTop,step=Math.max(38,Math.round(pane.clientHeight*.24));
  // Include skill rows and previous/next controls in the reading order.
  const actions=padButtons(pane).filter(el=>!header.contains(el)&&el!==left&&el!==right);
  const at=actions.indexOf(current),bounds=pane.getBoundingClientRect();
  const top=Math.max(bounds.top,header.getBoundingClientRect().bottom);
  const target=at>=0?actions[at+dy]:(dy>0?actions:[...actions].reverse()).find(el=>{
   const r=el.getBoundingClientRect();return dy>0?r.top>=top-1:r.bottom<=bounds.bottom+1;
  });
  if(target){
   const r=target.getBoundingClientRect();
   if(r.bottom<=bounds.bottom+step&&r.top>=top-step){
    padMenuFocus(target);
    const offset=target.getBoundingClientRect().top-top;
    if(offset<0)pane.scrollTop+=offset;
    return;
   }
  }
  if(at>=0&&dy>0&&before>=pane.scrollHeight-pane.clientHeight-1)return;
  if(at>=0)padMenuFocus(pane===right?right:left);
  if(dy<0&&before<=1){pane.scrollTop=0;if(!inHeader)padMenuFocus(headerButtons[0]||$('closePokemonInfo'));return;}
  if(inHeader||!left.contains(current)&&!right.contains(current)){padMenuFocus(pane===right?right:left);}
  pane.scrollTop=Math.max(0,Math.min(pane.scrollHeight-pane.clientHeight,before+dy*step));return;
 }
 if(!dx)return;
 if(inHeader&&headerButtons.length){const at=headerButtons.indexOf(current);padMenuFocus(headerButtons[(at+dx+headerButtons.length)%headerButtons.length]);return;}
 if(landscape){
  if(dx>0&&current!==right&&!right.contains(current)){padMenuFocus(right);return;}
  if(dx<0&&(current===right||right.contains(current))){padMenuFocus(left);return;}
 }
 padMenuFocus(headerButtons[0]||$('closePokemonInfo'));
}
function padPokemonInfoPointerScroll(x,y,ry,dt){
 const dialog=$('pokemonInfo');if(!dialog.open||Math.abs(ry)<.5)return;
 const landscape=document.body.classList.contains('landscape-layout'),panes=landscape?[$('infoLeftPane'),$('infoMoves')]:[dialog],header=dialog.querySelector('.modalhead').getBoundingClientRect();
 for(const pane of panes){const r=pane.getBoundingClientRect(),top=landscape?r.top:Math.max(r.top,header.bottom),bottom=r.bottom,edge=Math.min(40,Math.max(18,(bottom-top)*.15));
  if(x<r.left||x>r.right)continue;
  if((ry<0&&y<=top+edge)||(ry>0&&y>=bottom-edge))pane.scrollTop+=ry*Math.max(1,dt)*.32;
 }
}
/* Keep list selection separate from reading a long Pokédex article. Use
 * bounded scrolling in the article, not wraparound through the last skill
 * button. Nearby actionable rows remain focusable and confirmable. */
function padDexDirection(scope,dx,dy){
 const pane=$('dexDetail'),list=$('dexList'),current=document.activeElement;
 if(!padIsFocusable(pane,scope))return false;
 if(!pane.contains(current)){
  if(dx>0&&list.contains(current)&&current===list.querySelector('button:last-child')){padMenuFocus(pane);return true;}
  return false;
 }
 const buttons=padButtons(pane).filter(el=>!dy||!el.closest('.dexShortcuts')||pane.scrollTop<=1||current.closest('.dexShortcuts')),at=buttons.indexOf(current),rect=pane.getBoundingClientRect();
 if(dy){
  const before=pane.scrollTop,max=Math.max(0,pane.scrollHeight-pane.clientHeight),step=Math.max(36,Math.round(pane.clientHeight*.28));
  // At the bottom, never cycle back to the top or a different Pokémon.
  if(dy>0&&before>=max-1&&(at<0||at===buttons.length-1)){pane.scrollTop=max;return true;}
  const ordered=dy>0?buttons:[...buttons].reverse();
  const next=at>=0?buttons[at+dy]:ordered.find(el=>{const r=el.getBoundingClientRect();return dy>0?r.top>=rect.top-1&&r.bottom>rect.top+1:r.bottom<=rect.bottom+1&&r.top<rect.bottom-1;});
  if(next){
   const r=next.getBoundingClientRect(),near=dy>0?r.bottom<=rect.bottom+step&&r.bottom>rect.top:r.top>=rect.top-step&&r.top<rect.bottom;
   if(near){padMenuFocus(next);return true;}
  }
  if(dy<0&&before<=1){pane.scrollTop=0;padMenuFocus($('closeDex'));return true;}
  padMenuFocus(pane);pane.scrollTop=Math.max(0,Math.min(max,before+dy*step));return true;
 }
 if(dx){
  // From the pane itself, Left returns to the selected row when the
  // list is visible. Right selects a visible control without scrolling
  // away from the current reading position.
  if(current===pane){
   const row=list.querySelector('[aria-pressed=true]')||list.querySelector('button');
   if(dx<0&&padIsFocusable(row,scope)){padMenuFocus(row);return true;}
   const visible=buttons.filter(el=>{const r=el.getBoundingClientRect();return r.bottom>rect.top&&r.top<rect.bottom;});
   if(visible.length)padMenuFocus(dx>0?visible[0]:visible.at(-1));
   return true;
  }
  const r=current.getBoundingClientRect(),cx=r.x+r.width/2,cy=r.y+r.height/2;
  const next=buttons.filter(el=>el!==current).map(el=>{const q=el.getBoundingClientRect(),vx=q.x+q.width/2-cx,vy=q.y+q.height/2-cy;return {el,forward:vx*dx,score:Math.hypot(vx,vy)+Math.abs(vy)*2};}).filter(v=>v.forward>2).sort((a,b)=>a.score-b.score)[0];
  if(next)padMenuFocus(next.el);else padMenuFocus(pane);
  return true;
 }
 return false;
}
function padMenuConfirm(scope){
 if(scope===quantityKeypad){const key=$('quantityKeypadGrid').children[quantityFocusIndex];if(key)quantityKeyAction(key.dataset.quantityKey);return;}
 const el=padIsFocusable(document.activeElement,scope)?document.activeElement:padMenuDefault(scope);if(!el)return;
 if(el.matches('input[type=search],input[type=text],input:not([type])')&&!el.readOnly){openPadText(el);return;}
 if(el.matches('.dexShortcuts button')){el.click();padMenuFocus($('dexDetail'));return;}
 if(el.matches('#shopGrid .shopItem')){padMenuActivate(el);padMenuFocus($('shopQuantity')||$('shopPokemonConfirm')||$('shopConfirm')||padMenuDefault(scope));return;}
 if(el.matches('#dexList button')){padMenuActivate(el);padMenuFocus($('dexDetail'));return;}
 if(scope.id==='dex'&&el.matches('.dexBack')){el.click();padMenuFocus($('dexList').querySelector('[aria-pressed=true]'));return;}
 if(scope.id==='dex'&&el.id==='dexDetail')return;
 if(el.matches('#bagGrid .bagItem')){padMenuActivate(el);padMenuFocus(padButtons($('bagDetail'))[0]||document.querySelector('#bagGrid .selected'));return;}
 if(el.matches('#depotGrid button,#depotVaultGrid button')){padMenuActivate(el);padMenuFocus($('depotQuantity'));return;}
 if(el.matches('#pcParty .pcMember,#pcGrid .pcMember')){padMenuActivate(el);padMenuFocus($(el.dataset.party!==undefined?'pcDeposit':'pcWithdraw'));return;}
 if(isQuantityField(el)){openQuantityKeypad(el);return;}
 if(el.tagName==='SELECT'){padChangeValue(el,1);return;}
 padMenuActivate(el);
}
function padNavigateModal(scope,dialog,down,edge,ax,ay,b,now){
 if(!scope)return;
 if(padState.menuScope!==scope){padState.menuScope=scope;padState.menuKey=null;padMenuFocus(padMenuDefault(scope));}
 const shop=scope.id==='shopDialog';
 if(!padState.menuPointer&&!padIsFocusable(document.activeElement,scope)){const saved=padState.menuKey&&scope.querySelector(padState.menuKey);padMenuFocus(padIsFocusable(saved,scope)?saved:padMenuDefault(scope));}
 if(edge(b.back)||edge(b.menu)){
  if(scope===quantityKeypad){closeQuantityKeypad(false);return;}
  if(shop&&$('shopPokemonCancel')&&!$('shopPokemonCancel').hidden){padMenuActivate($('shopPokemonCancel'));padMenuFocus($('shopPokemonConfirm'));}
  else if(scope.id==='dex'&&dexShowDetail){dexShowDetail=false;syncDexLayout();padMenuFocus(scope.querySelector('#dexList [aria-pressed=true]'));}
  else if(document.activeElement?.closest('#shopDetail,#bagDetail,.depotControls,.pcTransfers'))padMenuFocus(scope.querySelector('#bagGrid .selected,#shopGrid .selected,#depotGrid [aria-pressed=true],#depotVaultGrid [aria-pressed=true],#pcParty .selected')||padMenuDefault(scope));
  else padBack(dialog);return;
 }
 if(edge(b.other)){if(padState.menuPointer)padClick();else padMenuConfirm(scope);return;}
 if(edge(b.confirm)){padMenuConfirm(scope);return;}
 for(const [index,delta,trigger]of [[4,-1,false],[5,1,false],[6,-1,true],[7,1,true]])if(edge(index)&&padMenuShoulder(scope,delta,trigger))return;
 if(edge(b.click)&&padState.menuPointer){padClick();return;}
 let dx=down[15]?1:down[14]?-1:Math.abs(ax)>.6?Math.sign(ax):0,dy=down[13]?1:down[12]?-1:Math.abs(ay)>.6?Math.sign(ay):0;
 if(dx&&dy){if(Math.abs(ax)>Math.abs(ay))dy=0;else dx=0;}
 if(!dx&&!dy){padState.menuRepeat=null;return;}
 const repeat=padState.menuRepeat,key=dx+','+dy;if(repeat?.key===key&&now<repeat.next)return;
 padState.menuRepeat={key,next:now+(repeat?.key===key?140:360)};
 if(scope===quantityKeypad){quantityPadDirection(dx,dy);return;}
 if(dy&&scope.matches('#skillInfoDialog,#weatherInfoDialog,#npcDialog')){
  const body=scope.querySelector('#skillInfoBody,#weatherInfoBody,#npcText');
  const pane=body&&body.scrollHeight>body.clientHeight&&['auto','scroll'].includes(getComputedStyle(body).overflowY)?body:scope;
  const before=pane.scrollTop;
  if(!body||!padButtons(body).length){
   pane.scrollTop+=dy*Math.max(36,Math.round(pane.clientHeight*.35));
   if(Math.abs(pane.scrollTop-before)>1)return;
  }
 }
 if(scope.id==='pokemonInfo'){padPokemonInfoDirection(dx,dy);return;}
 if(scope.id==='dex'&&padDexDirection(scope,dx,dy))return;
 const current=document.activeElement;
 if(current?.type==='number'&&!isQuantityField(current)&&dx){const min=Number(current.min||0),max=current.max?Number(current.max):999999;current.value=Math.max(min,Math.min(max,Number(current.value||min)+dx*Number(current.step||1)));current.dispatchEvent(new Event('input',{bubbles:true}));current.dispatchEvent(new Event('change',{bubbles:true}));padMenuFocus(current);return;}
 padMenuDirection(scope,dx,dy);
}
