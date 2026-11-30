let currentPanel='pokemon',journalSignature='';
function openMenu(panel='pokemon'){
 currentPanel=panel;for(const section of document.querySelectorAll('[data-panel]'))section.hidden=section.dataset.panel!==panel;
 for(const tab of document.querySelectorAll('[data-tab]'))tab.setAttribute('aria-pressed',String(tab.dataset.tab===panel));
 $('menuTitle').textContent={pokemon:'Pokémon đồng hành',bag:'Túi đồ',journey:'Hành trình',settings:'Cài đặt & bản lưu'}[panel];
 if(!mobileMenuOpen)toggleMobileMenu();
}
$('menuButton').onclick=()=>mobileMenuOpen?closeMobileMenu():openMenu();
$('closeMenu').onclick=closeMobileMenu;
for(const tab of document.querySelectorAll('[data-tab]'))tab.onclick=()=>openMenu(tab.dataset.tab);
$('questTracker').onclick=()=>openMenu('journey');
function renderCompactHUD(){
 const member=world.team[world.active],species=world.form(),passive=world.passiveStats();
 $('allyPortrait').src=portrait(species);$('allyName').textContent=species.name;$('allyHP').style.width=member.hp+'%';$('allyStatus').textContent=`Cấp ${member.level} · HP ${Math.ceil(member.hp)}%`;
 $('targetHUD').hidden=!world.target||(!world.target.alive&&!world.isCatchable(world.target));
 $('bagInfo').textContent=`${world.balls} Pokéball · ${world.coins} xu`;
 const p=world.questProgress();$('questTracker').textContent=world.quest.state==='new'?'Hành trình · Gặp Giáo sư Oak':world.quest.state==='claimed'?'Hành trình · Khám phá thế giới':`Khảo sát · ${p.wins}/2 trận · ${Math.min(2,world.team.length)}/2 Pokémon`;
 $('activeSummary').innerHTML=world.activeMoves().map((m,i)=>`<div class="abilityRow ${m.lvl>member.level?'locked':''}"><b>${i+1}. ${escape(m.move)}</b><span>Cấp ${m.lvl} · ${m.cd||12}s</span></div>`).join('');
 const labels={charge:'Tích lực: +3% sức mạnh',ward:'Bảo hộ: giảm 5% sát thương',pressure:'Áp lực: làm chậm ngắn, hồi nội bộ 8s'};
 $('passiveSummary').innerHTML=`<p class="passiveBudget">Tổng cộng: +${Math.round(passive.damage*100)}% sức mạnh · ${Math.round(passive.guard*100)}% chống chịu. Chỉ Pokémon đang ra sân có hiệu lực.</p>`+world.combatProfile().passive.map(m=>`<div class="abilityRow ${m.lvl>member.level?'locked':''}"><b>${escape(m.move)}</b><span>${m.lvl>member.level?'Mở ở cấp '+m.lvl:labels[m.effect]}</span></div>`).join('')+(!world.combatProfile().passive.length?'<p>Chưa có đặc tính bị động trong dạng này.</p>':'<p class="muted">Tối đa +12% sức mạnh, 15% chống chịu; bị động không tự tung thêm chiêu.</p>');
 const journalKey=world.player.z+':'+JSON.stringify(world.storyState().storage);
 if(D.world&&journalSignature!==journalKey){journalSignature=journalKey;const r=D.world.pack.report;$('worldJournal').innerHTML=`<p>${r.tiles.toLocaleString('vi-VN')} ô bản đồ · 16 tầng · ${r.npc_placements} vị trí NPC.</p><p>Đang ở tầng ${world.player.z}. Cầu thang/cổng đã chuyển tự động khi đi qua.</p>`+(D.originalQuests||[]).map(q=>`<details><summary>${escape(q.name)}</summary>${q.missions.map(m=>`<p><b>${escape(m.name)}</b><br>${m.states.map(s=>escape(s.description)).join('<br>')}</p>`).join('')}</details>`).join('');}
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
