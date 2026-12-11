/* Shared merchant view. Source Lua sessions remain authoritative for stock,
 * price and mutations; no generic Mark stock for unrelated NPCs. */
const npcCommerceScripts=new Set(['casino.lua','hugh.lua','rikando.lua']);
const npcCommercePrizes=Object.freeze([{key:'porygon',price:45000},{key:'eevee',price:30000}]);
const npcCommerceBeforeOpen=openNpc,npcCommerceBeforeShop=openShop,npcCommerceBeforeRender=renderShop,npcCommerceBeforeHud=renderCompactHUD;
const npcCommerceReward=document.createElement('button');
npcCommerceReward.id='shopReward';npcCommerceReward.type='button';npcCommerceReward.textContent='Đổi thưởng';npcCommerceReward.hidden=true;
$('shopDialog').querySelector('.serviceTabs').append(npcCommerceReward);
let npcCommerceBusy=false;
function npcCommerceNpc(id=shopNpcId){const n=world.npcs.find(n=>n.id===id);return n&&npcCommerceScripts.has(n.script)&&D.originalScripts?.[n.script]?n:null;}
function npcCommerceAllowed(n){return !!n&&world.canTalk(n.id)&&!world.gymBattle&&!world.travelling&&!world.travelState?.();}
const npcCommerceNum=n=>Number(n).toLocaleString('vi-VN');
function npcCommerceRows(n){
 if(n.script==='casino.lua'){
  if(shopSide==='reward')return npcCommercePrizes.filter(r=>world.catalog[r.key]).map(r=>({...r,name:world.catalog[r.key].name,species:world.catalog[r.key],unit:'Casino Coin',owned:null}));
  return [{key:65002,item:D.itemCatalog[65002],name:'Casino Coin',price:1,unit:'Dollar',owned:world.itemCount(65002)}];
 }
 if(n.script==='hugh.lua')return (D.sourceNpcRewards?.hughOffers||[]).filter(o=>world.itemCount(o.id)>0&&D.itemCatalog[o.id]).map(o=>({...o,key:o.id,item:D.itemCatalog[o.id],name:D.itemCatalog[o.id].name,unit:'Dollar',owned:world.itemCount(o.id)}));
 const offers=[...D.originalScripts[n.script].matchAll(/\[(\d+)\]\s*=\s*\{cost\s*=\s*5,\s*name\s*=\s*\{([^}]+)\}/g)];
 return offers.map(m=>({key:Number(m[1]),id:Number(m[1]),alias:[...m[2].matchAll(/['"]([^'"]+)['"]/g)][0]?.[1]})).filter(o=>o.alias&&D.itemCatalog[o.id]&&world.isRikandoBag(o.id)&&!world.rikandoBagPurchased(o.id)).map(o=>({...o,item:D.itemCatalog[o.id],name:D.itemCatalog[o.id].name,price:5,unit:'Kim cương',owned:world.itemCount(o.id)}));
}
function npcCommerceMax(n,r){
 if(!r||!npcCommerceAllowed(n)||npcCommerceBusy)return 0;
 const free=Math.floor((BBTKCurrency.limit-world.walletMinor())/100);
 if(n.script==='casino.lua'){
  if(shopSide==='reward')return world.itemCount(65002)>=r.price?1:0;
  if(shopSide==='buy')return world.canReceiveBagStack(65002)?Math.max(0,Math.min(999999-world.itemCount(65002),world.coins)):0;
  return Math.max(0,Math.min(world.itemCount(65002),free));
 }
 if(n.script==='hugh.lua')return Math.max(0,Math.min(r.owned,Math.floor(free/r.price)));
 return world.itemCount(2145)>=r.price&&world.canReceiveBagStack(r.id,{allowUpgrade:true})?1:0;
}
function npcCommerceArt(r){return r.species?'<img src="'+escape(portrait(r.species))+'" alt="">':r.item?itemIcon(r.item):'';}
function npcCommerceSwitch(side){if(npcCommerceBusy)return;shopSide=side;shopItemId=null;shopQuantity=1;$('shopReceipt').textContent='';renderShop();}
npcCommerceReward.onclick=()=>npcCommerceSwitch('reward');
async function npcCommerceTrade(n,r,count){
 if(npcCommerceBusy||!npcCommerceAllowed(n)||!Number.isSafeInteger(count)||count<1||count>npcCommerceMax(n,r))return;
 const requestWorld=world,side=shopSide,dialog=$('shopDialog');npcCommerceBusy=true;
 if($('shopConfirm'))$('shopConfirm').disabled=true;
 let result,changed=false;
 try{
  const session=new BBTKStory.Session(requestWorld,n),before={coin:requestWorld.itemCount(65002),money:requestWorld.walletMinor(),diamond:requestWorld.itemCount(2145),stock:requestWorld.itemCount(r.id??r.key),gifts:requestWorld.team.length+requestWorld.storyState().box.length};
  const commands=n.script==='casino.lua'?(side==='reward'?['hi','prize',r.key]:['hi',side==='buy'?'buy coin':'sell coin',String(count)]):n.script==='hugh.lua'?['hi','sell '+count+' '+r.alias]:['hi','buy '+r.alias,'yes'];
  for(const command of commands){if(world!==requestWorld||!dialog.open||shopNpcId!==n.id||!npcCommerceAllowed(n))throw Error('Phiên giao dịch đã đóng.');result=await session.say(command);if(!result.ok)break;}
  changed=n.script==='casino.lua'?(side==='reward'?requestWorld.itemCount(65002)===before.coin-r.price&&requestWorld.team.length+requestWorld.storyState().box.length===before.gifts+1:side==='buy'?requestWorld.itemCount(65002)===before.coin+count&&requestWorld.walletMinor()===before.money-count*100:requestWorld.itemCount(65002)===before.coin-count&&requestWorld.walletMinor()===before.money+count*100):n.script==='hugh.lua'?requestWorld.itemCount(r.id)===before.stock-count&&requestWorld.walletMinor()===before.money+count*r.price*100:requestWorld.itemCount(r.id)===before.stock+1&&requestWorld.itemCount(2145)===before.diamond-r.price;
  if(changed&&world===requestWorld)save();
  if(world===requestWorld&&dialog.open&&shopNpcId===n.id)$('shopReceipt').textContent=changed?'Giao dịch thành công · '+r.name:(result?.messages?.join(' ')||'Chưa thể giao dịch.');
 }catch(error){if(world===requestWorld&&dialog.open&&shopNpcId===n.id)$('shopReceipt').textContent='Chưa thể giao dịch: '+error.message;}
 finally{npcCommerceBusy=false;if(world===requestWorld&&dialog.open&&shopNpcId===n.id){shopQuantity=1;renderShop();renderUI();}}
}
function npcCommerceRender(n){
 const dialog=$('shopDialog'),casino=n.script==='casino.lua',hugh=n.script==='hugh.lua',reward=casino&&shopSide==='reward';
 dialog.dataset.npcCommerce=n.script;arrangeCommerceLayout();dialog.classList.remove('pokemonBuyer');
 $('shopTitle').textContent=n.name+' · '+(casino?'Casino':hugh?'Thu mua':'Túi trang bị');dialog.setAttribute('aria-label','Cửa hàng '+n.name);
 $('shopWallet').textContent=casino?world.walletDisplay()+' · '+npcCommerceNum(world.itemCount(65002))+' Coin':hugh?world.walletDisplay():npcCommerceNum(world.itemCount(2145))+' kim cương';
 $('shopBuy').hidden=hugh;$('shopSell').hidden=!casino&&!hugh;npcCommerceReward.hidden=!casino;
 $('shopBuy').textContent=casino?'Mua Coin':'Mua túi';$('shopSell').textContent=casino?'Bán Coin':'Bán đồ';
 for(const [b,s]of [[$('shopBuy'),'buy'],[$('shopSell'),'sell'],[npcCommerceReward,'reward']])b.setAttribute('aria-pressed',String(shopSide===s));
 $('shopCategory').hidden=true;$('shopPokemonSort').hidden=true;$('shopEligibleLabel').hidden=true;$('shopBoxPager').hidden=true;$('shopCategories').hidden=true;$('shopCategories').replaceChildren();
 $('shopSearch').placeholder=reward?'Tìm Pokémon…':'Tìm vật phẩm…';
 const rows=npcCommerceRows(n).filter(r=>commerceMatches(r.name+' '+r.key));$('shopCount').textContent=rows.length+(reward?' Pokémon':' mặt hàng');
 if(!rows.some(r=>r.key===shopItemId))shopItemId=rows[0]?.key??null;
 const grid=$('shopGrid'),detail=$('shopDetail'),scroll=grid.scrollTop;grid.replaceChildren();detail.replaceChildren();
 for(const r of rows){const b=document.createElement('button');b.type='button';b.className='shopItem'+(r.key===shopItemId?' selected':'');b.dataset.item=String(r.key);b.innerHTML=npcCommerceArt(r)+'<span><b>'+escape(r.name)+'</b><small>'+npcCommerceNum(r.price)+' '+r.unit+(r.owned!==null?' · Có '+npcCommerceNum(r.owned):' · Lv.5')+'</small></span>';b.onclick=()=>{if(!npcCommerceBusy){shopItemId=r.key;shopQuantity=1;renderShop();}};grid.append(b);}
 grid.scrollTop=scroll;
 const r=rows.find(row=>row.key===shopItemId);if(!r){detail.textContent=hugh?'Bạn chưa có nguyên liệu phù hợp để bán.':'Không có mặt hàng phù hợp.';return;}
 const max=npcCommerceMax(n,r),single=reward||n.script==='rikando.lua';shopQuantity=single?1:Math.max(1,Math.min(shopQuantity,max||1));
 detail.innerHTML='<div class="shopInfoScroll"><div class="shopItemHero">'+npcCommerceArt(r)+'<h3>'+escape(r.name)+'</h3></div><p>Giá: <b>'+npcCommerceNum(r.price)+' '+r.unit+'</b></p>'+(reward?'<p>Pokémon Lv.5 · Đội đầy sẽ nhận trong PC.</p>':n.script==='rikando.lua'?'<p>Dung lượng: '+r.item.capacity+' ô.</p>':'<p>Đang có: '+npcCommerceNum(r.owned)+'</p>')+'</div><div class="shopTradeControls">'+(single?'':'<label for="shopQuantity">Số lượng</label><div class="quantityRow"><button id="shopMinus" aria-label="Giảm số lượng">−</button><input id="shopQuantity" type="number" readonly inputmode="none" aria-haspopup="dialog" aria-controls="quantityKeypad" min="1" max="'+Math.max(1,max)+'" value="'+shopQuantity+'"><button id="shopPlus" aria-label="Tăng số lượng">+</button><button id="shopMax">'+(hugh?'Bán hết':'Tối đa')+'</button></div>')+'<p id="shopTotal"></p><button id="shopConfirm">'+(reward?'Đổi Pokémon':shopSide==='sell'?'Bán':'Mua')+'</button></div>';
 const update=()=>{$('shopTotal').textContent=max?'Tổng: '+npcCommerceNum(shopQuantity*r.price)+' '+r.unit:'Không đủ số dư, chỗ trống hoặc điều kiện giao dịch.';$('shopConfirm').disabled=npcCommerceBusy||shopQuantity<1||shopQuantity>max||!Number.isSafeInteger(shopQuantity);};
 if(!single){$('shopQuantity').oninput=()=>{shopQuantity=Number($('shopQuantity').value);update();};$('shopMinus').onclick=()=>{shopQuantity=Math.max(1,shopQuantity-1);renderShop();};$('shopPlus').onclick=()=>{shopQuantity=Math.min(max||1,shopQuantity+1);renderShop();};$('shopMax').onclick=()=>{shopQuantity=max||1;renderShop();};}
 $('shopConfirm').onclick=()=>npcCommerceTrade(n,r,shopQuantity);update();
}
renderShop=function(){const n=npcCommerceNpc();if(n)return npcCommerceRender(n);delete $('shopDialog').dataset.npcCommerce;npcCommerceReward.hidden=true;$('shopBuy').hidden=false;$('shopSell').hidden=false;return npcCommerceBeforeRender();};
openShop=function(id='mark'){
 const n=npcCommerceNpc(id);if(!n)return npcCommerceBeforeShop(id);
 if(npcCommerceBusy||!npcCommerceAllowed(n)){world.message('Hãy đến gần '+n.name+' để giao dịch.');return false;}
 closeOwnedWindows();closeNpc();if(world.autoAttack)world.setAutoAttack(false);world.cancelTarget();world.path=[];pendingTalk=null;pendingMapAction=null;keys.clear();resetTouch();
 shopNpcId=id;shopSide=n.script==='hugh.lua'?'sell':'buy';shopItemId=null;shopQuantity=1;shopBoxPage=0;$('shopSearch').value='';$('shopCategory').value='all';$('shopReceipt').textContent='';renderShop();$('shopDialog').showModal();syncOverlayPause();return true;
};
openNpc=function(id){return npcCommerceNpc(id)?openShop(id):npcCommerceBeforeOpen(id);};
const npcCommerceOldBuy=$('shopBuy').onclick,npcCommerceOldSell=$('shopSell').onclick;
$('shopBuy').onclick=()=>npcCommerceNpc()?npcCommerceSwitch('buy'):npcCommerceOldBuy();
$('shopSell').onclick=()=>npcCommerceNpc()?npcCommerceSwitch('sell'):npcCommerceOldSell();
renderCompactHUD=function(){npcCommerceBeforeHud();const n=world.nearestNpc();if(n&&npcCommerceNpc(n.id)&&armedBallSlot===null){$('touchShop').hidden=false;$('touchShop').textContent='▣ Cửa hàng';$('touchTalk').hidden=true;$('touchQuest').hidden=true;}};
