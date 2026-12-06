/* Menu navigation never synthesizes a double click or a held transaction.
 * Cards select; confirmation remains an explicit, separate button press. */
function padMenuKey(el){
 if(!el)return null;if(el.id)return '#'+CSS.escape(el.id);
 const anchor=el.parentElement?.closest('[id]');if(!anchor)return null;
 for(const name of ['data-item','data-member','data-menu-member','data-party','data-box','data-category','data-filter','data-bag-filter','data-dexid','data-tab','data-control-tab','data-control-category','data-pad-binding','data-pad-capture','data-pad-button','data-binding','data-direction','data-quick-member']){
  if(el.hasAttribute(name))return '#'+CSS.escape(anchor.id)+' ['+name+'="'+CSS.escape(el.getAttribute(name))+'"]';
 }
 // Rows without IDs (including quest summaries) can be rebuilt on refresh.
 const parts=[];for(let n=el;n&&n!==anchor;n=n.parentElement)parts.unshift(n.tagName.toLowerCase()+':nth-child('+(Array.prototype.indexOf.call(n.parentElement.children,n)+1)+')');
 return '#'+CSS.escape(anchor.id)+' > '+parts.join(' > ');
}
function padMenuFocus(el){
 if(!padIsFocusable(el))return false;
 if(padState.menuFocused!==el){padState.menuFocused?.classList.remove('padMenuFocus');padState.menuFocused=el;el.classList.add('padMenuFocus');}
 if(el.tabIndex<0)el.tabIndex=0;
 el.focus({preventScroll:true});el.scrollIntoView({block:'nearest',inline:'nearest'});
 padState.menuKey=padMenuKey(el);padState.menuPointer=false;padCursor.hidden=true;return true;
}
function padMenuDefault(scope){
 if(scope.id==='sidePanel')return scope.querySelector('#menuTabs [aria-pressed=true]')||padButtons(scope)[0];
 if(scope.id==='keybindDialog')return scope.querySelector('#controlTabs [aria-selected=true]')||padButtons(scope)[0];
 return padButtons(scope).find(el=>el.matches('#bagGrid .selected,#shopGrid .selected,#depotGrid [aria-pressed=true],#depotVaultGrid [aria-pressed=true],#pcParty .selected'))||padButtons(scope).find(el=>!el.closest('.modalhead')&&el.type!=='search')||padButtons(scope)[0];
}
function padMenuActivate(el){
 if(!el||el.disabled)return;const key=padMenuKey(el);el.click();
 if(key){const next=document.querySelector(key);if(padIsFocusable(next))padMenuFocus(next);}
}
function padMenuCycle(nodes,delta){
 const list=[...nodes].filter(el=>!el.disabled&&!el.closest('[hidden]')&&el.getClientRects().length);if(!list.length)return;
 const at=list.findIndex(el=>el.getAttribute('aria-pressed')==='true'||el.getAttribute('aria-selected')==='true'||el.classList.contains('selected'));
 padMenuActivate(list[(at+delta+list.length)%list.length]);
}
function padMenuShoulder(scope,direction,trigger){
 if(trigger&&scope.id==='pokemonInfo'){if(world.team.length>1)padMenuActivate($(direction<0?'infoPrevious':'infoNext'));return true;}
 if(scope.id==='sidePanel'){padMenuCycle(scope.querySelectorAll('#menuTabs button'),direction);return true;}
 if(scope.id==='keybindDialog'){padMenuCycle(scope.querySelectorAll(trigger?'#controlCategories button':'#controlTabs button'),direction);return true;}
 if(scope.id==='shopDialog'){
  if(trigger&&!world.isPokemonBuyer(shopNpcId))padMenuCycle(scope.querySelectorAll('#shopCategories button'),direction);
  else if(trigger&&world.isPokemonBuyer(shopNpcId)&&shopSide==='sell')padMenuActivate($(direction<0?'shopBoxPrev':'shopBoxNext'));
  else padMenuCycle([$('shopBuy'),$('shopSell')],direction);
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
function padMenuConfirm(scope){
 const el=padIsFocusable(document.activeElement,scope)?document.activeElement:padMenuDefault(scope);if(!el)return;
 if(el.matches('#shopGrid .shopItem')){padMenuActivate(el);padMenuFocus($('shopQuantity')||$('shopPokemonConfirm')||padMenuDefault(scope));return;}
 if(el.matches('#dexList button')){padMenuActivate(el);padMenuFocus($('dexDetail').querySelector('button'));return;}
 if(el.matches('#bagGrid .bagItem')){padMenuActivate(el);padMenuFocus(padButtons($('bagDetail'))[0]||document.querySelector('#bagGrid .selected'));return;}
 if(el.matches('#depotGrid button,#depotVaultGrid button')){padMenuActivate(el);padMenuFocus($('depotQuantity'));return;}
 if(el.matches('#pcParty .pcMember,#pcGrid .pcMember')){padMenuActivate(el);padMenuFocus($(el.dataset.party!==undefined?'pcDeposit':'pcWithdraw'));return;}
 if(el.type==='number'&&['shopDialog','depotDialog'].includes(scope.id)){padMenuFocus($(scope.id==='shopDialog'?'shopConfirm':'depotConfirm'));return;}
 if(el.tagName==='SELECT'){padChangeValue(el,1);return;}
 padMenuActivate(el);
}
function padNavigateModal(scope,dialog,down,edge,ax,ay,b,now){
 if(!scope)return;
 if(padState.menuScope!==scope){padState.menuScope=scope;padState.menuKey=null;padMenuFocus(padMenuDefault(scope));}
 const shop=scope.id==='shopDialog';
 if(!padState.menuPointer&&!padIsFocusable(document.activeElement,scope)){const saved=padState.menuKey&&scope.querySelector(padState.menuKey);padMenuFocus(padIsFocusable(saved,scope)?saved:padMenuDefault(scope));}
 if(edge(b.back)||edge(b.menu)){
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
 const current=document.activeElement;
 if(current?.type==='number'&&dx){const min=Number(current.min||0),max=current.max?Number(current.max):999999;current.value=Math.max(min,Math.min(max,Number(current.value||min)+dx*Number(current.step||1)));current.dispatchEvent(new Event('input',{bubbles:true}));current.dispatchEvent(new Event('change',{bubbles:true}));padMenuFocus(current);return;}
 padMenuDirection(scope,dx,dy);
}
