/* Desktop drag/drop and touch pointer drag share the real guarded transactions. */
let inventoryDrag=null,inventoryGhost=null,lastInventoryTap=null,touchDoubleBlockedUntil=0;
function clearInventoryDrag(){inventoryDrag=null;inventoryGhost?.remove();inventoryGhost=null;document.querySelectorAll('.transferDropReady').forEach(e=>e.classList.remove('transferDropReady'));}
function transferPayload(kind,side,index){return kind==='pokemon'?{kind,side,index,member:(side==='party'?world.team:world.storyState().box)[index],world}:{kind,side,index,count:side==='bag'?world.itemCount(index):world.depotItemCount(index),world};}
function transferStillValid(p){return p.world===world&&(p.kind==='pokemon'?(p.side==='party'?world.team:world.storyState().box)[p.index]===p.member:p.count===(p.side==='bag'?world.itemCount(p.index):world.depotItemCount(p.index)));}
function executeInventoryTransfer(p,destination=null){
 if(!p||!transferStillValid(p))return false;
 let ok=false;if(p.kind==='pokemon'){
  if(!$('pcDialog').open)return false;
  const to=destination?.side||(p.side==='party'?'box':'party');if(to===p.side)return false;
  const swap=Number.isInteger(destination?.index),party=p.side==='party'?p.index:destination?.index,box=p.side==='box'?p.index:destination?.index;
  ok=world.pcTransfer(swap?'swap':p.side==='party'?'deposit':'withdraw',party,box);$('pcReceipt').textContent=world.events.at(-1);
  if(ok){save();motion.clear();skillSignature='';teamSignature='';renderPC();renderUI();}
 }else{
  if(!$('depotDialog').open||destination?.side===p.side)return false;
  ok=world.depotTransfer(p.side==='bag'?'deposit':'withdraw',p.index,p.count);$('depotReceipt').textContent=world.events.at(-1);if(ok){save();renderDepot();renderUI();}
 }
 return ok;
}
function inventoryDestination(node,p){const zone=node?.closest('[data-transfer-drop]');if(!zone||zone.dataset.transferKind!==p.kind||zone.dataset.transferSide===p.side)return null;const cell=node.closest('[data-transfer-index]');return {side:zone.dataset.transferSide,...(cell&&p.kind==='pokemon'?{index:Number(cell.dataset.transferIndex)}:{})};}
function bindTransferCell(button,kind,side,index){
 button.draggable=true;button.classList.add('transferCell');button.dataset.transferIndex=index;
 const single=button.onclick;button.onclick=e=>{if(performance.now()<(button._suppressTransferClick||0))return;single?.(e);};
 button.ondblclick=e=>{e.preventDefault();if(performance.now()<touchDoubleBlockedUntil)return;clearInventoryDrag();executeInventoryTransfer(transferPayload(kind,side,index));};
 button.ondragstart=e=>{clearInventoryDrag();inventoryDrag=transferPayload(kind,side,index);e.dataTransfer.setData('application/x-bbtk-transfer','local');e.dataTransfer.effectAllowed='move';};button.ondragend=clearInventoryDrag;
 let pointer=null;
 button.onpointerdown=e=>{if(e.pointerType==='mouse'||e.button!==0)return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY,payload:transferPayload(kind,side,index),dragging:false};button.setPointerCapture(e.pointerId);};
 button.onpointermove=e=>{if(!pointer||e.pointerId!==pointer.id)return;if(!pointer.dragging&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>10){pointer.dragging=true;inventoryDrag=pointer.payload;inventoryGhost=button.cloneNode(true);inventoryGhost.removeAttribute('id');inventoryGhost.classList.add('transferGhost');inventoryGhost.style.width=Math.min(140,button.getBoundingClientRect().width)+'px';button.closest('dialog').append(inventoryGhost);document.querySelectorAll('[data-transfer-drop]').forEach(zone=>{if(zone.dataset.transferKind===kind&&zone.dataset.transferSide!==side)zone.classList.add('transferDropReady');});}if(pointer.dragging){e.preventDefault();inventoryGhost.style.left=e.clientX+10+'px';inventoryGhost.style.top=e.clientY+10+'px';}};
 button.onpointerup=e=>{if(!pointer||e.pointerId!==pointer.id)return;const current=pointer;pointer=null;try{button.releasePointerCapture(e.pointerId);}catch{}if(current.dragging){button._suppressTransferClick=performance.now()+700;const dest=inventoryDestination(document.elementFromPoint(e.clientX,e.clientY),current.payload);clearInventoryDrag();lastInventoryTap=null;if(dest)executeInventoryTransfer(current.payload,dest);return;}const now=performance.now();if(lastInventoryTap?.button===button&&now-lastInventoryTap.at<350){lastInventoryTap=null;touchDoubleBlockedUntil=now+700;button._suppressTransferClick=now+700;executeInventoryTransfer(current.payload);}else lastInventoryTap={button,at:now};};
 button.onpointercancel=e=>{if(!pointer||e.pointerId!==pointer.id)return;pointer=null;lastInventoryTap=null;clearInventoryDrag();};
}
function initializeTransferUI(){
 for(const zone of document.querySelectorAll('[data-transfer-drop]')){zone.ondragover=e=>{if(inventoryDrag&&inventoryDestination(e.target,inventoryDrag)){e.preventDefault();e.dataTransfer.dropEffect='move';zone.classList.add('transferDropReady');}};zone.ondragleave=()=>zone.classList.remove('transferDropReady');zone.ondrop=e=>{e.preventDefault();const p=inventoryDrag,dest=p&&inventoryDestination(e.target,p);clearInventoryDrag();if(dest)executeInventoryTransfer(p,dest);};}
 for(const dialog of [$('pcDialog'),$('depotDialog')])dialog.addEventListener('close',()=>{lastInventoryTap=null;clearInventoryDrag();});
}
