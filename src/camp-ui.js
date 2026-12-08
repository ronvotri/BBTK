/* Camp menu is intentionally transient: a rest action, not a permanent
 * placed map object or a free healing/respawn/quest mechanic.
 */
const campDialog=document.createElement('dialog');campDialog.id='campDialog';campDialog.setAttribute('aria-labelledby','campTitle');
campDialog.innerHTML='<header><h2 id="campTitle">Dựng lều</h2><button type="button" id="closeCamp" aria-label="Đóng">✕</button></header><svg viewBox="0 0 64 42" aria-hidden="true" class="campIcon"><path d="M6 35 32 5 58 35Z" fill="#ad8455" stroke="#f4d9a3" stroke-width="2"/><path d="M32 5 32 35 19 35Z" fill="#523c34"/><path d="M3 36h58" stroke="#d7dca8" stroke-width="2"/></svg><p id="campTime"></p><p id="campStatus" role="status"></p><div id="campOptions"><button data-camp-rest="2" type="button">Nghỉ 2 giờ</button><button data-camp-rest="4" type="button">Nghỉ 4 giờ</button><button data-camp-rest="6" type="button">Nghỉ 6 giờ</button><button data-camp-rest="morning" type="button">Ngủ đến 08:00</button></div><small>Chỉ trôi thời gian trong lịch. Không hồi HP, chiêu thức hay tạo thêm Pokémon.</small>';
document.body.append(campDialog);
let campGeneration=0,campOwner=null;
function closeCamp(){campGeneration++;campOwner=null;if(campDialog.open)campDialog.close();syncOverlayPause();}
async function openCamp(){
 if(campDialog.open)return true;closeOwnedWindows();campOwner=world;const token=++campGeneration;
 const now=world.gameCalendar();$('campTime').textContent=BBTKCalendarDates.label(now.day)+' · '+BBTKGameClock.formatMinute(now.minute);
 $('campStatus').textContent='Đang kiểm tra chỗ dựng lều…';for(const b of $('campOptions').children)b.disabled=true;
 campDialog.showModal();syncOverlayPause();
 let result;try{result=await BBTKLivingWorld.prepareCamp(campOwner);}catch{result='Không kiểm tra được chỗ dựng lều. Hãy thử lại.';}
 if(!campDialog.open||campGeneration!==token||campOwner!==world)return false;
 $('campStatus').textContent=result||'Đã dựng lều. Bạn muốn nghỉ bao lâu?';
 for(const b of $('campOptions').children)b.disabled=!!result;
 if(!result)$('campOptions').firstElementChild.focus({preventScroll:true});return !result;
}
for(const b of $('campOptions').children)b.onclick=()=>{
 if(campOwner!==world||!campDialog.open)return;
 const reason=BBTKLivingWorld.campReason(world),option=b.dataset.campRest==='morning'?'morning':Number(b.dataset.campRest);
 if(reason||!world.restAtCamp(option)){$('campStatus').textContent=reason||'Chưa thể nghỉ ở đây.';return;}
 const now=world.gameCalendar();world.message('Đã thu lều · '+BBTKCalendarDates.label(now.day)+' · '+BBTKGameClock.formatMinute(now.minute));
 closeCamp();miniAt=0;save();renderUI();
};
// The rest options are a two-column grid, not a vertical list.
function campPadDirection(dx,dy){
 const buttons=[...$('campOptions').querySelectorAll('button:not(:disabled)')],active=document.activeElement;
 if(!buttons.length)return false;
 if(active===$('closeCamp')){if(dy>0||dx){padMenuFocus(buttons[0]);return true;}return true;}
 const i=buttons.indexOf(active);if(i<0)return false;
 if(dy<0&&i<2){padMenuFocus($('closeCamp'));return true;}
 if(dy){const next=i+dy*2;if(next>=0&&next<buttons.length)padMenuFocus(buttons[next]);return true;}
 if(dx){const next=i+dx;if(next>=0&&next<buttons.length&&Math.floor(next/2)===Math.floor(i/2))padMenuFocus(buttons[next]);return true;}
 return true;
}
$('closeCamp').onclick=closeCamp;campDialog.addEventListener('cancel',e=>{e.preventDefault();closeCamp();});
