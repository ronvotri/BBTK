let currentPanel='pokemon';
function openMenu(panel='pokemon'){
 currentPanel=panel;for(const section of document.querySelectorAll('[data-panel]'))section.hidden=section.dataset.panel!==panel;
 for(const tab of document.querySelectorAll('[data-tab]'))tab.setAttribute('aria-pressed',String(tab.dataset.tab===panel));
 $('menuTitle').textContent={pokemon:'Pokémon đồng hành',bag:'Túi đồ',journey:'Nhiệm vụ',settings:'Cài đặt & bản lưu'}[panel];
 if(!mobileMenuOpen)toggleMobileMenu();
 if(panel==='journey')renderJourney();
}
$('menuButton').onclick=()=>mobileMenuOpen?closeMobileMenu():openMenu();
$('closeMenu').onclick=closeMobileMenu;
for(const tab of document.querySelectorAll('[data-tab]'))tab.onclick=()=>openMenu(tab.dataset.tab);
function renderCompactHUD(){
 const member=world.team[world.active],species=world.form(),passive=world.passiveStats();
 $('allyPortrait').src=portrait(species);$('allyName').textContent=species.name;$('allyHP').style.width=member.hp+'%';$('allyStatus').textContent=`Cấp ${member.level} · HP ${Math.ceil(member.hp)}%`;
 $('targetHUD').hidden=!world.target||(!world.target.alive&&!world.isCatchable(world.target));
 $('bagInfo').textContent=`${world.balls} Pokéball · ${world.coins} xu`;
 updateStablePanel('activeSummary',world.activeMoves().map((m,i)=>`<div class="abilityRow ${m.lvl>member.level?'locked':''}"><b>${i+1}. ${escape(m.move)}</b><span>Cấp ${m.lvl} · ${m.cd||12}s</span></div>`).join(''));
 const labels={charge:'Tích lực: +3% sức mạnh',ward:'Bảo hộ: giảm 5% sát thương',pressure:'Áp lực: làm chậm ngắn, hồi nội bộ 8s'};
 updateStablePanel('passiveSummary',`<p class="passiveBudget">Tổng cộng: +${Math.round(passive.damage*100)}% sức mạnh · ${Math.round(passive.guard*100)}% chống chịu. Chỉ Pokémon đang ra sân có hiệu lực.</p>`+world.combatProfile().passive.map(m=>`<div class="abilityRow ${m.lvl>member.level?'locked':''}"><b>${escape(m.move)}</b><span>${m.lvl>member.level?'Mở ở cấp '+m.lvl:labels[m.effect]}</span></div>`).join('')+(!world.combatProfile().passive.length?'<p>Chưa có đặc tính bị động trong dạng này.</p>':'<p class="muted">Tối đa +12% sức mạnh, 15% chống chịu; bị động không tự tung thêm chiêu.</p>'));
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
