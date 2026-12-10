let currentPanel='settings';
function openMenu(panel='settings'){
 if(panel==='pokemon'){openPokemonInfo();return;}
 if(panel==='bag'){openBag();return;}
 if(panel!=='journey'&&panel!=='settings')panel='settings';
 const resetScroll=currentPanel!==panel||!mobileMenuOpen;currentPanel=panel;for(const section of document.querySelectorAll('[data-panel]'))section.hidden=section.dataset.panel!==panel;
 $('menuTitle').textContent={pokemon:'Pokémon đồng hành',bag:'Túi đồ',journey:'Nhiệm vụ',settings:'Cài đặt & bản lưu'}[panel];
 if(!mobileMenuOpen)toggleMobileMenu();
 if(resetScroll)document.querySelector('[data-panel="'+panel+'"]').scrollTop=0;
 if(panel==='journey')renderJourney();
}
$('menuButton').onclick=()=>mobileMenuOpen&&currentPanel==='settings'?closeMobileMenu():openMenu('settings');
$('menuButton').setAttribute('aria-label','Mở cài đặt');
$('closeMenu').onclick=closeMobileMenu;
function renderCompactHUD(){
 const member=world.team[world.active],species=world.form(),passive=world.passiveStats();
 $('allyPortrait').src=portrait(species);$('allyName').textContent=species.name;$('allyHP').style.width=member.hp+'%';const copy=world.dittoCopyInfo?.();$('allyStatus').textContent=`Cấp ${member.level} · HP ${Math.ceil(member.hp)}%`+(copy?' · '+copy.percent+'% · '+Math.ceil(copy.minutes/60)+'h game':'');
 $('targetHUD').hidden=!world.target||(!world.target.alive&&!world.isCatchable(world.target));
 $('bagInfo').textContent=`${world.balls} Pokéball · ${world.coins} xu`;
 updateStablePanel('activeSummary',world.activeMoves().map((m,i)=>`<div class="abilityRow ${m.lvl>member.level?'locked':''}"><b>${i+1}. ${escape(m.move)}</b><span>Cấp ${m.lvl} · ${m.cd||12}s</span></div>`).join(''));
 const passiveMoves=world.combatProfile().passive,labels={charge:'Cơ chế cũ: +3% sức mạnh',ward:'Cơ chế cũ: giảm 5% sát thương',pressure:'Cơ chế cũ: làm chậm ngắn'};
 const enabled=passiveMoves.filter(m=>world.ownedSourcePassiveRule?.(species,m)).length;
 updateStablePanel('passiveSummary',`<p class="passiveBudget">${passiveMoves.length} chiêu bị động · ${enabled} đã phục dựng tự thi triển.</p>`+passiveMoves.map(m=>`<div class="abilityRow ${m.lvl>member.level?'locked':''}"><b>${escape(m.move)}</b><span>${m.lvl>member.level?'Mở ở cấp '+m.lvl:world.ownedSourcePassiveRule?.(species,m)?'Tự thi triển theo source':labels[m.effect]||'Chưa phục dựng kích hoạt'}</span></div>`).join('')+(passive.damage||passive.guard||passive.pressure?`<p class="muted">Hiệu lực cũ tạm giữ: +${Math.round(passive.damage*100)}% sức mạnh · ${Math.round(passive.guard*100)}% chống chịu.</p>`:'')+(!passiveMoves.length?'<p>Chưa có chiêu bị động trong dạng này.</p>':''));
}
let offlineRegistration=null;
$('offlineButton').onclick=async()=>{
 if(!('serviceWorker' in navigator)||location.protocol==='file:'){$('offlineStatus').textContent='Bản ZIP mở bằng file đã chứa toàn bộ dữ liệu. Trên website, nút này lưu game vào bộ nhớ trình duyệt.';return;}
 try{
  $('offlineStatus').textContent='Đang tải dữ liệu offline…';
  offlineRegistration=await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;
  $('offlineStatus').textContent='Đã sẵn sàng chơi offline trên trình duyệt này. Hãy xuất save dự phòng trước khi dọn dữ liệu trình duyệt.';
 }catch{$('offlineStatus').textContent='Chưa tải offline được. Kiểm tra kết nối và thử lại.';}
};

/* Read-only diagnostics from the last active gameplay frames; no network,
 * quality switch, frame cap, save fields or runtime behaviour changes. */
const perfDetails=document.createElement('details');perfDetails.id='gameplayPerformance';perfDetails.innerHTML='<summary>Chẩn đoán hiệu năng</summary><p class="muted">Số liệu gần nhất khi đang chơi, không tính lúc mở menu. Thời gian gửi lệnh Canvas không phải thời gian GPU.</p><pre id="gameplayPerformanceData" style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:11px"></pre><button type="button" id="gameplayPerformanceRefresh">Xem lại số liệu</button>';
document.querySelector('[data-panel="settings"]').append(perfDetails);
function renderGameplayPerformance(){const s=gameplayPerformanceSnapshot();$('gameplayPerformanceData').textContent=JSON.stringify(s,null,2);}
perfDetails.addEventListener('toggle',()=>{if(perfDetails.open)renderGameplayPerformance();});$('gameplayPerformanceRefresh').onclick=renderGameplayPerformance;
