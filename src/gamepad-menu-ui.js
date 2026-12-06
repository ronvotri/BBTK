/* Menu navigation never synthesizes a double click or a held transaction.
 * Cards select; confirmation remains an explicit, separate button press. */
function padMenuKey(el){
 if(!el)return null;if(el.id)return '#'+el.id;
 const parent=el.parentElement?.id;if(!parent)return null;
 for(const key of ['item','member','party','box','category','filter','bagFilter','dexid'])if(el.dataset[key]!==undefined)return '#'+parent+' [data-'+key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())+'="'+el.dataset[key]+'"]';
 return null;
}
function padMenuFocus(el){
 document.querySelectorAll('.padMenuFocus').forEach(n=>n.classList.remove('padMenuFocus'));
 if(!el)return;el.classList.add('padMenuFocus');el.focus({preventScroll:true});el.scrollIntoView({block:'nearest',inline:'nearest'});padState.menuKey=padMenuKey(el);padState.menuPointer=false;padCursor.hidden=true;
}
function padMenuDefault(scope){
 return padButtons(scope).find(el=>el.matches('#bagGrid .selected,#shopGrid .selected,#depotGrid [aria-pressed=true],#depotVaultGrid [aria-pressed=true],#pcParty .selected'))||padButtons(scope).find(el=>!el.closest('.modalhead')&&el.type!=='search')||padButtons(scope)[0];
}
function padMenuActivate(el){
 if(!el||el.disabled)return;const key=padMenuKey(el);el.click();
 if(key){const next=document.querySelector(key);if(next&&!next.disabled&&next.getClientRects().length)padMenuFocus(next);}
}
function padMenuCycle(nodes,delta){
 const list=[...nodes].filter(el=>!el.disabled&&!el.closest('[hidden]')&&el.getClientRects().length);if(!list.length)return;
 const at=list.findIndex(el=>el.getAttribute('aria-pressed')==='true'||el.classList.contains('selected'));
 padMenuActivate(list[(at+delta+list.length)%list.length]);
}
function padMenuShoulder(scope,direction,trigger){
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
 const el=padButtons(scope).includes(document.activeElement)?document.activeElement:padMenuDefault(scope);if(!el)return;
 if(el.matches('#shopGrid .shopItem')){padMenuActivate(el);padMenuFocus($('shopQuantity')||$('shopPokemonConfirm')||padMenuDefault(scope));return;}
 if(el.matches('#dexList button')){padMenuActivate(el);padMenuFocus($('dexDetail').querySelector('button'));return;}
 if(el.matches('#bagGrid .bagItem')){padMenuActivate(el);padMenuFocus(padButtons($('bagDetail'))[0]||document.querySelector('#bagGrid .selected'));return;}
 if(el.matches('#depotGrid button,#depotVaultGrid button')){padMenuActivate(el);padMenuFocus($('depotQuantity'));return;}
 if(el.matches('#pcParty .pcMember,#pcGrid .pcMember')){padMenuActivate(el);padMenuFocus($(el.dataset.party!==undefined?'pcDeposit':'pcWithdraw'));return;}
 if(el.type==='number'&&['shopDialog','depotDialog'].includes(scope.id)){padMenuFocus($(scope.id==='shopDialog'?'shopConfirm':'depotConfirm'));return;}
 if(el.tagName==='SELECT'){
  const opts=[...el.options].filter(o=>!o.disabled),i=opts.indexOf(el.selectedOptions[0]);if(opts.length){el.value=opts[(i+1)%opts.length].value;el.dispatchEvent(new Event('change',{bubbles:true}));}return;
 }
 padMenuActivate(el);
}
function padNavigateModal(scope,dialog,down,edge,ax,ay,b,now){
 if(!scope)return;
 if(padState.menuScope!==scope){padState.menuScope=scope;padState.menuKey=null;padMenuFocus(padMenuDefault(scope));}
 if(!scope.querySelector('.padMenuHelp')){const help=document.createElement('p');help.className='padMenuHelp';scope.append(help);}
 const shop=scope.id==='shopDialog',storage=['pcDialog','depotDialog'].includes(scope.id),name=k=>padButtonName(b[k]);
 const helpText='Cần / D-pad: chọn · '+name('confirm')+': xác nhận · '+name('back')+': về'+(shop?'\n'+padButtonName(4)+'/'+padButtonName(5)+': '+(world.isPokemonBuyer(shopNpcId)?'đội / PC':'mua / bán')+' · '+padButtonName(6)+'/'+padButtonName(7)+': '+(world.isPokemonBuyer(shopNpcId)?'trang PC':'loại hàng'):storage?'\n'+padButtonName(4)+'/'+padButtonName(5)+': túi / kho · ←/→: số lượng':'');
 const help=scope.querySelector('.padMenuHelp');if(help.textContent!==helpText)help.textContent=helpText;
 if(!padButtons(scope).includes(document.activeElement))padMenuFocus((padState.menuKey&&scope.querySelector(padState.menuKey))||padMenuDefault(scope));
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
 padMenuDirection(scope,dx,dy);padMenuFocus(document.activeElement);
}
