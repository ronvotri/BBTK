/* Source Coliseum status and explicit personal-session entry/exit. */
const coliseumDialog=document.createElement('dialog');coliseumDialog.id='coliseumDialog';coliseumDialog.setAttribute('aria-labelledby','coliseumHeading');coliseumDialog.innerHTML='<header><h2 id="coliseumHeading">Đấu trường thời gian</h2><button id="coliseumClose" aria-label="Đóng">×</button></header><p id="coliseumSummary"></p><div id="coliseumDetails"></div><div id="coliseumActions"></div>';document.body.append(coliseumDialog);
const coliseumClock=ms=>{const seconds=Math.ceil(Math.max(0,ms)/1000);return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');};
function closeColiseum(){coliseumDialog.close();syncOverlayPause();}
function focusColiseumControl(el){if(!el?.isConnected||el.disabled||el.hidden)return;if(typeof padMenuFocus==='function'&&document.body.classList.contains('gamepad-active')&&padMenuFocus(el))return;el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'});}
function openColiseum(){if($('trainerDialog').open)$('trainerDialog').close();closeMobileMenu();const a=world.coliseumInfo();$('coliseumHeading').textContent='Đấu trường thời gian';$('coliseumSummary').hidden=false;$('coliseumSummary').textContent=a.active?'Đợt '+a.round+'/'+a.rounds+' · Còn '+coliseumClock(a.remainingMs)+' · '+a.remainingEnemies+' Pokémon.':'Thử thách 15 đợt trong 25 phút. Cần Pokémon cấp 30 khỏe mạnh, đang đồng hành.';
 const details=$('coliseumDetails');details.replaceChildren();for(const text of ['Thành tích: cấp '+a.skill+' · '+a.points.toLocaleString('vi-VN')+' điểm.','Thời gian chỉ chạy khi bạn đang chơi. Lưu game để tiếp tục lượt đang dở.','Không bắt Pokémon trong đấu trường. Điểm được tính theo cấp từng Pokémon bị hạ.']){const p=document.createElement('p');p.textContent=text;details.append(p);}
 const actions=$('coliseumActions');actions.replaceChildren();const b=document.createElement('button');b.id='coliseumJoin';b.textContent=a.pendingReturn?'Thử trở về lại':a.active?'Rời trận, giữ điểm':'Tham gia đấu trường';b.disabled=world._coliseumEntryPending||world._coliseumReturning;b.onclick=async()=>{b.disabled=true;const ok=a.pendingReturn?await world.returnFromColiseum():a.active?await world.leaveColiseum():await world.enterColiseum();save();if(ok)closeColiseum();else openColiseum();renderUI();};actions.append(b);
 if(!a.active&&!a.pendingReturn&&globalThis.BBTKShinyUpgrade&&world.data.itemCatalog?.[BBTKShinyUpgrade.ID]?.bbtkShinyCrystal){const q=document.createElement('button');q.id='shinyQualityOpen';q.type='button';q.textContent='Nâng phẩm chất Shiny';q.onclick=openShinyQuality;actions.append(q);}
 details.scrollTop=0;if(!coliseumDialog.open)coliseumDialog.showModal();syncOverlayPause();}
function openShinyQuality(){
 if(!coliseumDialog.open||!globalThis.BBTKShinyUpgrade||!world.data.itemCatalog?.[BBTKShinyUpgrade.ID]?.bbtkShinyCrystal||world.coliseumInfo().active||world.coliseumInfo().pendingReturn)return false;
 $('coliseumHeading').textContent='Nâng phẩm chất Shiny';$('coliseumSummary').hidden=true;const details=$('coliseumDetails'),actions=$('coliseumActions');details.replaceChildren();actions.replaceChildren();
 const back=document.createElement('button');back.id='shinyQualityBack';back.type='button';back.textContent='Quay lại đấu trường';back.onclick=()=>{openColiseum();focusColiseumControl($('shinyQualityOpen'));};actions.append(back);
 renderShinyQualityService(details);details.scrollTop=0;syncOverlayPause();const exchange=$('shinyCrystalExchange');focusColiseumControl(exchange&&!exchange.disabled?exchange:back);return true;
}
$('coliseumClose').onclick=closeColiseum;coliseumDialog.addEventListener('cancel',e=>{e.preventDefault();const cancel=$('shinyUpgradeCancel');if(cancel&&!cancel.hidden){cancel.click();return;}const back=$('shinyQualityBack');if(back){back.click();return;}closeColiseum();});
const coliseumTrainer=openTrainer;openTrainer=function(){coliseumTrainer();const b=document.createElement('button');b.id='coliseumButton';b.textContent='Đấu trường thời gian';b.onclick=openColiseum;$('trainerSummary').append(b);};
const coliseumHUD=document.createElement('button');coliseumHUD.id='coliseumHUD';coliseumHUD.hidden=true;coliseumHUD.onclick=openColiseum;document.body.append(coliseumHUD);
const coliseumUI=renderUI;renderUI=function(){coliseumUI();const a=world.coliseumInfo();coliseumHUD.hidden=!a.source||!a.active||paused;if(!coliseumHUD.hidden){const anchor=(!$('questTracker').hidden?$('questTracker'):$('allyHUD')).getBoundingClientRect();coliseumHUD.style.left=Math.max(8,anchor.left)+'px';coliseumHUD.style.top=(anchor.bottom+4)+'px';coliseumHUD.textContent='ĐT '+a.round+'/'+a.rounds+' · '+coliseumClock(a.remainingMs)+' · '+a.remainingEnemies+' quái';}};

// Keep the service in the existing offline Coliseum menu, outside active sessions.
// No new NPC, placement, or online requirement. Team selection is explicit.
function renderShinyQualityService(host){
 if(!globalThis.BBTKShinyUpgrade||!world.data.itemCatalog[BBTKShinyUpgrade.ID]?.bbtkShinyCrystal)return;
 const U=BBTKShinyUpgrade,owner=world,section=document.createElement('section');section.className='questOffer';section.id='shinyQualityService';
 const note=document.createElement('p');note.textContent='Đổi 1 kim cương lấy 1 Tinh Thạch Shiny. Mỗi lần thử tăng 1 điểm %, thất bại không tụt phẩm chất. Tối đa 30%. Chỉ chọn Pokémon đang trong đội.';
 const balance=document.createElement('p'),receipt=document.createElement('p');receipt.setAttribute('role','status');
 const exchange=document.createElement('button');exchange.id='shinyCrystalExchange';exchange.type='button';exchange.textContent='Đổi 1 kim cương';
 const rows=document.createElement('div');rows.className='dialogueChoices';section.append(note,balance,exchange,rows,receipt);host.append(section);
 const confirm=document.createElement('button');confirm.id='shinyUpgradeConfirm';confirm.type='button';confirm.hidden=true;
 const cancel=document.createElement('button');cancel.id='shinyUpgradeCancel';cancel.type='button';cancel.textContent='Hủy';cancel.hidden=true;section.append(confirm,cancel);
 let selected=null;
 const valid=()=>world===owner&&coliseumDialog.open&&section.isConnected;
 function repaint(){
  const reason=owner.shinyQualityReason(),stock=owner.itemCount(U.ID),diamonds=owner.itemCount(U.DIAMOND);
  balance.textContent='Kim cương: '+diamonds+' · Tinh Thạch Shiny: '+stock;
  exchange.disabled=!!reason||diamonds<1||stock>=999999;
  rows.replaceChildren();const offers=owner.shinyQualityOffers();
  if(!offers.length){const p=document.createElement('p');p.textContent='Đưa Pokémon Shiny muốn nâng vào đội.';rows.append(p);}
  for(const offer of offers){
   const button=document.createElement('button');button.type='button';button.dataset.shinyQualityIndex=offer.index;button.textContent=offer.name+' · '+offer.power+'%'+(offer.chance?' → '+(offer.power+1)+'% · '+offer.chance+'% thành công':' · MAX');
   button.disabled=!!reason||!offer.chance||stock<1;button.onclick=()=>{if(!valid())return;selected=offer;confirm.hidden=cancel.hidden=false;confirm.textContent='Xác nhận nâng '+offer.name+' · '+offer.chance+'% · 1 tinh thạch';confirm.disabled=false;receipt.textContent='';focusColiseumControl(confirm);};rows.append(button);
  }
  if(reason)receipt.textContent=reason;
 }
 function reset(){selected=null;confirm.hidden=cancel.hidden=true;confirm.disabled=false;}
 function restoreQualityFocus(member){const offer=owner.shinyQualityOffers().find(o=>o.member===member);const row=offer&&rows.querySelector('[data-shiny-quality-index="'+offer.index+'"]');const next=row&&!row.disabled?row:!exchange.disabled?exchange:document.getElementById('shinyQualityBack');focusColiseumControl(next);}
 exchange.onclick=()=>{if(!valid()||exchange.disabled)return;exchange.disabled=true;reset();const ok=owner.exchangeShinyCrystal();receipt.textContent=owner.events.at(-1);if(ok)save();repaint();renderUI();const next=!exchange.disabled?exchange:rows.querySelector('button:not(:disabled)')||$('shinyQualityBack');focusColiseumControl(next);};
 cancel.onclick=()=>{if(!valid())return;const member=selected?.member;reset();receipt.textContent='';restoreQualityFocus(member);};
 confirm.onclick=()=>{if(!valid()||confirm.disabled||!selected)return;confirm.disabled=true;const offer=selected;reset();const result=owner.upgradeShinyQuality(offer.member,offer.power);receipt.textContent=result.message;if(result.accepted)save();repaint();renderUI();restoreQualityFocus(offer.member);};
 repaint();
}
