/* Read-only calendar browser. Date, season and weekday derive from the
 * shared persisted day index. Browsing is not time travel.
 */
const calendarDialog=document.createElement('dialog');
calendarDialog.id='calendarDialog';calendarDialog.setAttribute('aria-labelledby','calendarTitle');
calendarDialog.innerHTML='<header class="calendarHeader"><div><h2 id="calendarTitle">Lịch thế giới</h2><p id="calendarToday"></p></div><button id="closeCalendar" type="button" aria-label="Đóng lịch">✕</button></header><div class="calendarBody"><nav class="calendarMonthNav" aria-label="Mùa"><button id="calendarPrevious" type="button" aria-label="Mùa trước">‹</button><strong id="calendarMonth"></strong><button id="calendarNext" type="button" aria-label="Mùa sau">›</button><button id="calendarGoToday" type="button">Hôm nay</button></nav><div class="calendarWeek" aria-hidden="true"></div><div id="calendarDays" aria-label="Các ngày trong mùa"></div><section class="calendarDetail" aria-live="polite"><strong id="calendarSelectedDate"></strong><div id="calendarEvents"></div></section><p class="calendarHelp">D-pad: chọn ngày · L/R: đổi mùa · Xác nhận: xem sự kiện · Quay lại: đóng</p></div>';
document.body.append(calendarDialog);
const calendarOpenButton=document.createElement('button');calendarOpenButton.id='calendarOpenButton';calendarOpenButton.type='button';calendarOpenButton.textContent='Lịch thế giới';$('worldCalendarStatus').after(calendarOpenButton);
let calendarSelected=1,calendarTodayIndex=1;
for(const title of ['T2','T3','T4','T5','T6','T7','CN']){const n=document.createElement('span');n.textContent=title;calendarDialog.querySelector('.calendarWeek').append(n);}
function calendarRender(focusDay=false){
 const C=BBTKCalendarDates,d=C.date(calendarSelected),today=world.gameCalendar();
 calendarTodayIndex=today.day;
 $('calendarToday').textContent=C.label(today.day)+' · '+BBTKGameClock.formatMinute(today.minute);
 calendarDialog.dataset.season=String(d.season);
 $('calendarMonth').textContent='Mùa '+C.seasons[d.season]+' · Năm '+d.year;
 $('calendarPrevious').disabled=C.shiftMonth(calendarSelected,-1)===null;
 $('calendarNext').disabled=C.shiftMonth(calendarSelected,1)===null;
 const grid=$('calendarDays');grid.replaceChildren();
 for(let day=1;day<=C.DAYS;day++){
  const index=C.indexOf(d.year,d.month,day),b=document.createElement('button');
  b.type='button';b.id='calendarDay'+day;b.dataset.calendarDay=String(day);b.disabled=index===null;b.textContent=String(day);
  // Thirty-day months need a weekday offset: do not reset weeks at season/year boundaries.
  if(day===1)b.style.gridColumnStart=String(C.date(index).weekday+1);
  if(index!==null){
   const events=C.eventsFor(index),current=index===today.day;
   b.setAttribute('aria-label',C.label(index)+(current?' · Hôm nay':'')+(events.length?' · '+events.length+' sự kiện':''));
   b.setAttribute('aria-pressed',String(index===calendarSelected));
   if(current)b.setAttribute('aria-current','date');
   if(events.length){const dot=document.createElement('span');dot.className='calendarEventDot';dot.setAttribute('aria-hidden','true');b.append(dot);}
   b.onclick=()=>{calendarSelected=index;calendarRender(true);};
  }
  grid.append(b);
 }
 $('calendarSelectedDate').textContent=C.label(calendarSelected);
 const events=$('calendarEvents');events.replaceChildren();
 const list=C.eventsFor(calendarSelected);
 if(!list.length){const p=document.createElement('p');p.className='muted';p.textContent='Chưa có sự kiện được công bố cho ngày này.';events.append(p);}
 for(const e of list){const row=document.createElement('p');row.textContent=e.title;events.append(row);}
 if(focusDay)$('calendarDay'+d.day)?.focus({preventScroll:true});
}
function calendarChangeMonth(delta,focusDay=false){
 const next=BBTKCalendarDates.shiftMonth(calendarSelected,delta);if(next===null)return false;
 calendarSelected=next;calendarRender(focusDay);return true;
}
function calendarPadDirection(dx,dy){
 const active=document.activeElement;
 if(!calendarDialog.open||!active?.dataset.calendarDay)return false;
 const day=Number(active.dataset.calendarDay),next=day+(dy?dy*7:dx);
 if(next>=1&&next<=BBTKCalendarDates.DAYS){
  const b=$('calendarDay'+next);if(padIsFocusable(b,calendarDialog)){padMenuFocus(b);return true;}
 }
 if(dy<0){padMenuFocus($('calendarGoToday'));return true;}
 // Stay on the calendar grid at the bottom/outer edge instead of leaking
 // into gameplay controls or opening another panel.
 return true;
}
function closeCalendar(){if(calendarDialog.open)calendarDialog.close();syncOverlayPause();}
function openCalendar(){
 if(calendarDialog.open)return true;
 closeOwnedWindows();calendarSelected=world.gameCalendar().day;
 calendarRender();calendarDialog.showModal();syncOverlayPause();
 $('calendarDay'+BBTKCalendarDates.date(calendarSelected).day)?.focus({preventScroll:true});return true;
}
$('closeCalendar').onclick=closeCalendar;
calendarDialog.addEventListener('cancel',e=>{e.preventDefault();closeCalendar();});
$('calendarPrevious').onclick=()=>calendarChangeMonth(-1);
$('calendarNext').onclick=()=>calendarChangeMonth(1);
$('calendarGoToday').onclick=()=>{calendarSelected=world.gameCalendar().day;calendarRender(true);};
calendarOpenButton.onclick=openCalendar;
