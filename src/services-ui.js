let shopBoxPage=0;
let shopNpcId='mark',shopSide='buy',shopItemId=null,shopQuantity=1,pcPartyIndex=0,pcBoxIndex=0,pcPage=0,pendingPc=null;
function closeShop(){if($('shopDialog').open)$('shopDialog').close();syncOverlayPause();}
function closePC(){if($('pcDialog').open)$('pcDialog').close();syncOverlayPause();}
function closeServiceWindows(){closeShop();closePC();pendingPc=null;}
const ownedBeforeServices=closeOwnedWindows;closeOwnedWindows=function(){closeServiceWindows();ownedBeforeServices();};
const menuBeforeServices=openMenu;openMenu=function(panel='pokemon'){closeServiceWindows();menuBeforeServices(panel);};
const bagBeforeServices=openBag;openBag=function(){closeServiceWindows();bagBeforeServices();};$('bagButton').onclick=openBag;
const dexBeforeServices=openDex;openDex=function(){closeServiceWindows();dexBeforeServices();};$('dexButton').onclick=openDex;
function npcHasQuest(npc){
 if(!npc||npc.role==='shop'||world.isPokemonBuyer(npc.id)||npc.role==='heal'||npc.script==='heal.lua')return false;
 if(npc.role==='quest')return world.quest.state!=='claimed';
 if(npc.script==='eltie.lua')return Number(world.storageValue(50005))<5;
 if(npc.script==='shiko.lua')return Number(world.storageValue(50010))<8;
 return /setPlayerStorageValue|doPlayerSetStorageValue/.test(D.originalScripts?.[npc.script]||'');
}
function openOakQuest(){
 $('npcRole').textContent='Nhiệm vụ';$('npcText').replaceChildren();$('npcActions').replaceChildren();const progress=world.questProgress(),card=document.createElement('section');card.className='questOffer';
 card.innerHTML='<h3>Chuyến khảo sát đầu tiên</h3><p>Ghi nhận Pokémon hoang dã quanh thị trấn.</p><ul><li>Hạ Pokémon: <b>'+progress.wins+'/2</b></li><li>Pokémon trong đội: <b>'+Math.min(2,world.team.length)+'/2</b></li></ul><p class="questReward">Thưởng: 100 xu · 10 Pokéball · 50 EXP</p>';$('npcText').append(card);
 const b=document.createElement('button');b.textContent=world.quest.state==='new'?'Nhận nhiệm vụ':world.quest.state==='claimed'?'Đã hoàn thành':progress.ready?'Nhận phần thưởng':'Đang thực hiện';b.disabled=world.quest.state!=='new'&&!progress.ready;
 b.onclick=()=>{if(world.quest.state==='new')world.acceptQuest('oak');else world.claimQuest('oak');save();openOakQuest();renderUI();};$('npcActions').append(b);
}
const npcBeforeServices=openNpc;openNpc=function(id){
 const npc=world.npcs.find(n=>n.id===id);if(!npc||!world.canTalk(id))return false;
 if(world.isPokemonBuyer(npc.id)||npc.role==='shop'||npc.name==='Mark'||world.isPokemonBuyer(npc.id))return openShop(id);
 closeServiceWindows();const result=npcBeforeServices(id);if(result&&npc.role==='quest')openOakQuest();else if(result&&npcHasQuest(npc))$('npcRole').textContent='Nhiệm vụ · '+npc.name;return result;
};
function interactContext(){const pc=world.nearestPc();if(pc)return openPC();const npc=world.nearestNpc();if(npc)return talkToResident(npc.id);world.message('Đến gần NPC hoặc máy PC để tương tác.');}
$('touchQuest').onclick=()=>{const npc=world.nearestNpc();if(npc&&!paused)talkToResident(npc.id);};$('touchShop').onclick=()=>{const npc=world.nearestNpc();if(npc&&!paused)talkToResident(npc.id);};$('touchPC').onclick=()=>{if(!paused)openPC();};
const shopCategory=item=>item.kind==='ball'?'ball':item.kind==='bag'?'bag':item.kind==='material'?'material':['potion','medicine','revive'].includes(item.kind)?'recovery':['rod','rope','bike'].includes(item.kind)?'gear':'other';
function shopEntries(unfiltered=false){
 const category=$('shopCategory').value;
 return Object.keys(D.services.shop[shopSide]).map(id=>({...D.itemCatalog[id],id:Number(id),price:world.shopPrice(shopSide,id,shopNpcId),owned:world.itemCount(id)}))
  .filter(item=>item.name&&item.price!==null&&(shopSide!=='sell'||item.owned>0)&&(unfiltered||((category==='all'||shopCategory(item)===category)&&commerceMatches(item.name+' '+item.id))))
  .sort((a,b)=>['ball','recovery','bag','gear','material','other'].indexOf(shopCategory(a))-['ball','recovery','bag','gear','material','other'].indexOf(shopCategory(b))||a.price-b.price||a.id-b.id);
}
function renderShop(){
 const pokemon=world.isPokemonBuyer(shopNpcId);
 $('shopTitle').textContent=pokemon?'Heather · Thu mua Pokémon':'Mark · Vật phẩm tầng dưới';
 $('shopDialog').setAttribute('aria-label',pokemon?'Heather thu mua Pokémon':'Cửa hàng Mark');
 $('shopBuy').textContent=pokemon?'Đội Pokémon':'Mua đồ';
 $('shopSell').textContent=pokemon?'Pokémon trong PC':'Bán đồ';
 $('shopCategory').hidden=pokemon||shopSide!=='buy';
 $('shopBoxPager').hidden=true;
 if(pokemon){renderPokemonShop();return;}
 const entries=shopEntries();if(!entries.some(i=>i.id===shopItemId))shopItemId=entries[0]?.id??null;$('shopWallet').textContent=world.walletDisplay();$('shopBuy').setAttribute('aria-pressed',String(shopSide==='buy'));$('shopSell').setAttribute('aria-pressed',String(shopSide==='sell'));
 $('shopGrid').replaceChildren();for(const item of entries){const b=document.createElement('button');b.className='shopItem'+(item.id===shopItemId?' selected':'');b.dataset.item=item.id;b.innerHTML=itemIcon(item)+`<span><b>${escape(item.name)}</b><small>${item.price} xu / món · Có ${item.owned}</small></span>`;b.onclick=()=>{shopItemId=item.id;shopQuantity=1;renderShop();};$('shopGrid').append(b);}
 const item=entries.find(i=>i.id===shopItemId),detail=$('shopDetail');detail.replaceChildren();if(!item){detail.textContent=shopSide==='sell'?'Trong túi chưa có nguyên liệu Mark thu mua.':'Chưa có hàng trong nhóm này.';return;}
 const description=item.kind==='potion'?'Hồi '+item.heal+'% HP cho Pokémon đang ra sân. Hồi dùng 8 giây.':item.kind==='ball'?'Bóng cấp '+item.ballRate+' · Dùng lên Pokémon hoang dã đã xỉu.':item.kind==='bag'?'Túi trang bị · '+item.capacity+' ô hiển thị.':shopSide==='sell'?'Nguyên liệu trong túi có thể bán cho Mark.':'';
 const bagBlocked=shopSide==='buy'&&!world.canReceiveBagStack(item.id,{allowUpgrade:world.markBagSinglePurchase(item.id)});
 const max=bagBlocked?0:shopSide==='buy'?Math.max(0,Math.min(world.markBagSinglePurchase(item.id)?1:99,Math.floor(world.coins/item.price),(item.id===2147?9999:999999)-item.owned)):Math.min(item.owned,Math.floor((999999-world.coins)/item.price));shopQuantity=Math.max(1,Math.min(shopQuantity,max||1));
 detail.innerHTML=`<div class="shopInfoScroll"><div class="shopItemHero">${itemIcon(item)}<h3>${escape(item.name)}</h3></div><p class="shopDescription">${escape(description)}</p><p>${shopSide==='buy'?'Giá mua':'Giá bán'}: <b>${item.price} xu / món</b></p><p>Trong túi: ${item.owned}</p></div><div class="shopTradeControls"><label for="shopQuantity">Số lượng</label><div class="quantityRow"><button id="shopMinus" aria-label="Giảm số lượng">−</button><input id="shopQuantity" type="number" readonly inputmode="none" aria-haspopup="dialog" aria-controls="quantityKeypad" min="1" max="${Math.max(1,max)}" step="1" value="${shopQuantity}"><button id="shopPlus" aria-label="Tăng số lượng">+</button><button id="shopMax">Tối đa</button></div><p id="shopTotal"></p><button id="shopConfirm">${shopSide==='buy'?'Mua':'Bán'} vật phẩm</button></div>`;
 const update=()=>{const valid=Number.isSafeInteger(shopQuantity)&&shopQuantity>=1&&shopQuantity<=max;$('shopTotal').textContent=bagBlocked?world.bagFullMessage():'Tổng: '+(Number.isFinite(shopQuantity)?item.price*shopQuantity:0).toLocaleString('vi-VN')+' xu';$('shopConfirm').disabled=!valid;};update();
 $('shopQuantity').oninput=()=>{shopQuantity=Number($('shopQuantity').value);update();};$('shopMinus').onclick=()=>{shopQuantity=Math.max(1,shopQuantity-1);renderShop();};$('shopPlus').onclick=()=>{shopQuantity=Math.min(max||1,shopQuantity+1);renderShop();};$('shopMax').onclick=()=>{shopQuantity=max||1;renderShop();};
 $('shopConfirm').onclick=()=>{const ok=world.shopTrade(shopSide,item.id,shopQuantity,shopNpcId);$('shopReceipt').textContent=world.events.at(-1);if(ok){save();shopQuantity=1;renderShop();renderUI();}};
}
function openShop(id='mark'){if(world.travelState()&&world.isPokemonBuyer(id)&&world.canTalk(id)&&world.canStartServiceRoute()){if(!world.endTravel())return false;motion.clear();save();}if(!world.canShop(id)&&!world.canPokemonShop(id)){world.message('Hãy đến gần quầy giao dịch.');return false;}closeOwnedWindows();if(world.autoAttack)world.setAutoAttack(false);world.cancelTarget();world.path=[];shopNpcId=id;shopSide='buy';shopItemId=null;shopQuantity=1;shopBoxPage=0;$('shopCategory').value='all';$('shopSearch').value='';$('shopPokemonSort').value='original';$('shopEligible').checked=false;$('shopReceipt').textContent='';renderShop();$('shopDialog').showModal();syncOverlayPause();return true;}
$('shopBuy').onclick=()=>{shopSide='buy';shopItemId=null;shopQuantity=1;shopBoxPage=0;$('shopCategory').value='all';renderShop();};$('shopSell').onclick=()=>{shopSide='sell';shopItemId=null;shopQuantity=1;shopBoxPage=0;$('shopCategory').value='all';renderShop();};$('closeShop').onclick=closeShop;
function pcCard(member,index,party=false){const s=world.catalog[member?.key],b=document.createElement('button');b.className='pcMember'+((party?pcPartyIndex:pcBoxIndex)===index?' selected':'');b.dataset[party?'party':'box']=index;if(!s){b.textContent='Dữ liệu chưa hỗ trợ';b.disabled=true;return b;}b.innerHTML=`<img src="${pokemonBodySprite(s)}" alt=""><b>${escape(s.name)}</b><small>Cấp ${member.level} · HP ${Math.ceil(member.hp)}%</small>`;b.onclick=()=>{if(party)pcPartyIndex=index;else pcBoxIndex=index;for(const cell of $('pcDialog').querySelectorAll('.pcMember'))cell.classList.toggle('selected',cell.dataset.party!==undefined?Number(cell.dataset.party)===pcPartyIndex:Number(cell.dataset.box)===pcBoxIndex);};bindTransferCell(b,'pokemon',party?'party':'box',index);return b;}
function renderPC(){
 const box=world.storyState().box;pcPartyIndex=Math.max(0,Math.min(pcPartyIndex,world.team.length-1));pcBoxIndex=Math.max(0,Math.min(pcBoxIndex,box.length-1));pcPage=Math.max(0,Math.min(pcPage,Math.max(0,Math.ceil(box.length/30)-1)));
 $('pcSummary').textContent='Đội '+world.team.length+'/6 · Kho '+box.length+' Pokémon';$('pcParty').replaceChildren(...world.team.map((m,i)=>pcCard(m,i,true)));$('pcGrid').replaceChildren();for(let i=pcPage*30;i<Math.min(box.length,(pcPage+1)*30);i++)$('pcGrid').append(pcCard(box[i],i));if(!box.length)$('pcGrid').innerHTML='<p>Pokémon bắt khi đội đủ 6 con sẽ tự chuyển về đây.</p>';
 $('pcPage').textContent=(pcPage+1)+' / '+Math.max(1,Math.ceil(box.length/30));$('pcPrev').disabled=pcPage===0;$('pcNext').disabled=(pcPage+1)*30>=box.length;$('pcDeposit').disabled=world.team.length<=1;$('pcWithdraw').disabled=!box.length||world.team.length>=6;$('pcSwap').disabled=!box.length;
}
function openPC(){if(!world.canUsePc()){world.message('Hãy đến gần máy tính PC Pokémon.');return false;}closeOwnedWindows();if(world.autoAttack)world.setAutoAttack(false);world.cancelTarget();world.path=[];pcPartyIndex=world.active;pcBoxIndex=0;pcPage=0;$('pcReceipt').textContent='';renderPC();$('pcDialog').showModal();syncOverlayPause();return true;}
for(const [id,mode]of [['pcDeposit','deposit'],['pcWithdraw','withdraw'],['pcSwap','swap']])$(id).onclick=()=>{const ok=world.pcTransfer(mode,pcPartyIndex,pcBoxIndex);$('pcReceipt').textContent=world.events.at(-1);if(ok){save();motion.clear();skillSignature='';teamSignature='';renderPC();renderUI();}};
$('pcPrev').onclick=()=>{pcPage--;pcBoxIndex=pcPage*30;renderPC();};$('pcNext').onclick=()=>{pcPage++;pcBoxIndex=pcPage*30;renderPC();};$('closePC').onclick=closePC;
for(const [id,close]of [['shopDialog',closeShop],['pcDialog',closePC]])$(id).addEventListener('cancel',e=>{e.preventDefault();close();});
function navigatePC(pc){if(world.canUsePc()){openPC();return;}const route=world.findPathFrom(world.player,pc.x,pc.y,pc.z,16000,(x,y)=>world.distance({x,y,z:pc.z},pc)<=2&&world.lineOfSight({x,y,z:pc.z},pc));if(route.length){world.path=route;pendingPc=pc.id;pendingTalk=null;}else world.message('Đến máy tính trên lầu tại nhà hoặc phòng lab Oak để dùng PC.');}
function finishPcNavigation(){if(pendingPc&&!world.path.length){pendingPc=null;if(world.canUsePc())openPC();}}
const drawBeforeServices=draw;draw=function(){drawBeforeServices();for(const pc of D.services.pcs)if(pc.z===world.player.z&&world.distance(world.player,pc)<13){const [x,y]=screen(pc.x,pc.y,pc.z);ctx.font='bold 9px "Segoe UI"';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#f5f5f0';ctx.strokeText('PC',x+16,y-4);ctx.fillStyle='#343c42';ctx.fillText('PC',x+16,y-4);}};
let lootSignature='';const hudBeforeServices=renderCompactHUD;renderCompactHUD=function(){
 hudBeforeServices();const npc=world.nearestNpc(),enabled=armedBallSlot===null,shop=npc&&(npc.role==='shop'||npc.name==='Mark'||world.isPokemonBuyer(npc.id)),quest=npcHasQuest(npc);$('touchQuest').hidden=!enabled||!quest;$('touchShop').hidden=!enabled||!shop;$('touchShop').textContent=npc&&world.isPokemonBuyer(npc.id)?'Bán Pokémon':'▣ Cửa hàng';$('touchPC').hidden=!enabled||!world.canUsePc();if(quest||shop||npc?.role==='quest')$('touchTalk').hidden=true;
 const live=(world.lootToasts||[]).filter(e=>(e.startAt||0)<=world.clock&&e.until>world.clock).slice(-1),sig=JSON.stringify(live);if(live.length)$('mobileToast').hidden=true;if(sig!==lootSignature){lootSignature=sig;$('lootFeed').replaceChildren();for(const e of live){const item=D.itemCatalog[e.id]||{name:'Vật phẩm '+e.id},line=document.createElement('div');line.className='lootLine';line.title=e.reason+(e.protectedOverflow?' · Giữ đồ vượt sức chứa':'')+' '+e.count+' '+item.name;line.setAttribute('aria-label',line.title);line.innerHTML=itemIcon(item)+'<span><b>+'+e.count+' '+escape(item.name)+'</b></span>'+(e.protectedOverflow?'<small>Đầy túi</small>':'');$('lootFeed').append(line);}}
};
let viewportFrame=0;function updateServiceViewport(){
 const v=window.visualViewport,w=v?.width||innerWidth,h=v?.height||innerHeight,s=document.documentElement.style;s.setProperty('--ui-width',w+'px');s.setProperty('--ui-height',h+'px');s.setProperty('--ui-left',(v?.offsetLeft||0)+'px');s.setProperty('--ui-top',(v?.offsetTop||0)+'px');
 // Android WebView may report a fine/unknown primary pointer (emulator or attached input).
 // The packaged Android platform is authoritative for its touch HUD; Web/PC retain their existing media rule.
 document.body.classList.toggle('touch-layout',window.BBTK_NATIVE_CONTAINER==='android'||matchMedia('(pointer:coarse)').matches);document.body.classList.toggle('landscape-layout',w>h);document.body.classList.toggle('square-ui',w<=900&&h>=260&&w/h>=.8&&w/h<=1.25);document.body.classList.toggle('narrow-ui',w<600);document.body.classList.toggle('tiny-ui',w<370);document.body.classList.toggle('short-ui',h<330);
 const touch=document.body.classList.contains('touch-layout'),square=document.body.classList.contains('square-ui'),portrait=touch&&!square&&h>w,landscape=touch&&!square&&w>h;
 if(document.body.classList.contains('touch-portrait-v2')!==portrait||document.body.classList.contains('touch-landscape-v2')!==landscape)resetTouch();
 document.body.classList.toggle('touch-portrait-v2',portrait);document.body.classList.toggle('touch-landscape-v2',landscape);resize();viewportFrame=0;
}
function scheduleServiceViewport(){if(!viewportFrame)viewportFrame=requestAnimationFrame(updateServiceViewport);}window.addEventListener('resize',scheduleServiceViewport);window.visualViewport?.addEventListener('resize',scheduleServiceViewport);window.visualViewport?.addEventListener('scroll',scheduleServiceViewport);updateServiceViewport();

$('shopBoxPrev').onclick=()=>{shopBoxPage--;shopItemId=null;renderShop();};
$('shopBoxNext').onclick=()=>{shopBoxPage++;shopItemId=null;renderShop();};
$('shopCategory').onchange=()=>{shopItemId=null;shopQuantity=1;renderShop();};
let serviceNavigation=null,serviceNavigationGeneration=0;
function cancelServiceNavigation(){serviceNavigationGeneration++;if(serviceNavigation){serviceNavigation=null;world.path=[];pendingTalk=null;}}
function advanceServiceNavigation(){
 const nav=serviceNavigation;if(!nav||paused||world.travelling||world.path.length)return;
 if(nav.world!==world){serviceNavigation=null;return;}
 const npc=world.npcs.find(n=>n.id===nav.plan.npcId);if(npc&&world.npcAvailable&&!world.npcAvailable(npc)){cancelServiceNavigation();world.message(npc.name+' đã nghỉ. Quay lại từ 08:00.');return;}
 if(nav.destination){if(world.player.x!==nav.destination[0]||world.player.y!==nav.destination[1]||world.player.z!==nav.destination[2]){cancelServiceNavigation();world.message('Đường dẫn dịch vụ bị cản. Chọn dẫn đường lại trên bản đồ.');return;}nav.destination=null;}
 const points=[];while(nav.index<nav.plan.steps.length){const s=nav.plan.steps[nav.index++];if(s.z!==world.player.z){cancelServiceNavigation();return;}points.push([s.x,s.y]);if(s.destination){nav.destination=s.destination;break;}}
 world.path=points;if(!nav.destination){pendingTalk=nav.plan.npcId;serviceNavigation=null;if(!points.length)finishTownNavigation();}
}
async function navigateNearestService(kind){
 cancelServiceNavigation();const token=serviceNavigationGeneration,current=world,mapToken=mapBuildToken;world.path=[];pendingTalk=null;if(!world.canStartServiceRoute()){ $('mapStatus').textContent='Hãy bay sát đất, lên bờ và kết thúc trận đấu trước khi dẫn đường.';return;}
 $('healNavigate').disabled=$('shopNavigate').disabled=true;$('mapStatus').textContent='Đang tìm đường đến dịch vụ gần nhất…';
 try{const plan=await world.planNearestService(kind,{cancelled:()=>token!==serviceNavigationGeneration||world!==current||mapToken!==mapBuildToken||!$('worldMap').open});if(token!==serviceNavigationGeneration||world!==current||!$('worldMap').open)return;if(!plan){$('mapStatus').textContent='Chưa tìm được dịch vụ có đường đi an toàn trong vùng tìm kiếm.';return;}if(world.travelState()){if(!world.canStartServiceRoute()||!world.endTravel()){$('mapStatus').textContent='Không thể xuống Pokémon an toàn tại đây.';return;}motion.clear();save();}closeWorldMap();world.setAutoAttack(false);serviceNavigation={world,plan,index:0,destination:null};advanceServiceNavigation();world.message('Đang đi tới '+world.npcs.find(n=>n.id===plan.npcId).name+' gần nhất · điều khiển để hủy.');renderUI();}
 catch{if(token===serviceNavigationGeneration&&$('worldMap').open)$('mapStatus').textContent='Chưa đọc được đường dẫn dịch vụ. Hãy thử lại.';}
 finally{if(token===serviceNavigationGeneration)$('healNavigate').disabled=$('shopNavigate').disabled=false;}
}
$('healNavigate').onclick=()=>navigateNearestService('heal');$('shopNavigate').onclick=()=>navigateNearestService('shop');
const serviceRouteHUD=renderCompactHUD;renderCompactHUD=function(){serviceRouteHUD();advanceServiceNavigation();};
