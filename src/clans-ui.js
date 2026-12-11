/* Explicit clan choices and earned progress; no free wardrobe entitlement. */
const clanDialog=document.createElement('dialog');clanDialog.id='clanDialog';clanDialog.setAttribute('aria-labelledby','clanHeading');clanDialog.innerHTML='<header><h2 id="clanHeading">Clan nguyên tố</h2><button id="clanClose" aria-label="Đóng">×</button></header><div class="clanBody"><nav id="clanChoices" aria-label="Chọn clan"></nav><section class="clanMain"><div id="clanDetail"></div><div id="clanActions"></div></section></div>';document.body.append(clanDialog);
const clanTypeNames={water:'Nước',ice:'Băng',grass:'Cỏ',bug:'Bọ',rock:'Đá',ground:'Đất',electric:'Điện',psychic:'Siêu linh',flying:'Bay',dragon:'Rồng',poison:'Độc',ghost:'Ma',fighting:'Giác đấu',normal:'Thường',fire:'Lửa'};let selectedClanId=null,clanConfirmId=null;
function closeClan(){clanDialog.close();clanConfirmId=null;syncOverlayPause();}
function clanAvatar(save){const canvas=characterAvatar({save});let attempts=0;function fit(){if(!canvas.isConnected||!clanDialog.open)return;if(canvas.dataset.previewReady!=='true'){if(++attempts<120)requestAnimationFrame(fit);return;}const g=canvas.getContext('2d'),pixels=g.getImageData(0,0,64,76).data;let left=64,top=76,right=0,bottom=0;for(let y=0;y<76;y++)for(let x=0;x<64;x++)if(pixels[(y*64+x)*4+3]>=200){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1);}if(right>left&&bottom>top){const original=document.createElement('canvas');original.width=64;original.height=76;original.getContext('2d').drawImage(canvas,0,0);const w=right-left,h=bottom-top,scale=Math.max(1,Math.min(3,Math.floor(Math.min(52/w,62/h))));g.clearRect(0,0,64,76);g.imageSmoothingEnabled=false;g.fillStyle='rgba(25,55,38,.15)';g.beginPath();g.ellipse(32,69,16,4,0,0,Math.PI*2);g.fill();g.drawImage(original,left,top,w,h,32-w*scale/2,68-h*scale,w*scale,h*scale);}canvas.dataset.clanFitReady='true';}requestAnimationFrame(fit);return canvas;}
function clanText(parent,text,tag='p'){const p=document.createElement(tag);p.textContent=text;parent.append(p);return p;}
function clanAction(text,fn,disabled=false){const b=document.createElement('button');b.textContent=text;b.disabled=disabled;b.onclick=fn;$('clanActions').append(b);return b;}
function clanMutate(fn){if(!fn())world.message('Chưa đủ điều kiện thực hiện bước này.');save();renderClan();renderUI();}
// The guide only opens Pokédex; its existing fog/standing-sprite map rules
// remain authoritative. Do not silently auto-travel to a quest target.
function openClanGuideDex(key){
 const s=world.catalog[key];if(!s||!world.dexUnlocked(key))return;
 closeClan();openDex();$('dexCaptureFilter').value='all';$('dexFound').setAttribute('aria-pressed','false');$('dexType').value='';$('dexSearch').value=String(s.id);dexList();chooseDexEntry(key);
}
function renderClanGuide(parent,group){
 if(!group)return;
 const details=document.createElement('details');details.className='clanGuide';details.dataset.guideKind=group.kind;details.dataset.guideId=String(group.id);
 const heading=document.createElement('summary');heading.textContent=group.kind==='loot'?'Tìm nguyên liệu · '+group.rows.length+' loài đã phát hiện':group.kind==='hunt'?'Quái phù hợp · '+group.rows.length+' loài đã phát hiện':'Tìm Pokémon cần bắt';
 details.append(heading);
 const note=document.createElement('small');note.className='clanGuideNote';
 note.textContent=group.kind==='hunt'?'Chỉ gồm loài có spawn đạt cấp '+group.minimum+' trở lên. Cùng loài có thể có điểm cấp thấp hơn; kiểm tra cấp tại điểm spawn trước khi săn.':group.kind==='loot'?'Có trong bảng rơi đồ đang dùng của game; không bảo đảm rơi mỗi lần hạ.':'Bắt mới theo đúng nhiệm vụ, không tính Pokémon có sẵn.';
 details.append(note);
 if(!group.rows.length)clanText(details,group.hidden?'Hãy phát hiện Pokémon phù hợp để mở hướng dẫn trong Pokédex.':'Chưa có điểm spawn phù hợp được xác minh.');
 const list=document.createElement('div');list.className='clanGuideRows';let visible=6;
 function render(){
  list.replaceChildren();
  for(const r of group.rows.slice(0,visible)){
   const b=document.createElement('button');b.type='button';b.dataset.guideSpecies=r.key;
   const text=document.createElement('b');text.textContent=r.name;
   const sub=document.createElement('small');sub.textContent=r.explored+'/'+r.sites+' điểm đã khám phá'+(r.levels?' · Lv.'+r.levels[0]+(r.levels[1]!==r.levels[0]?'–'+r.levels[1]:''):'');
   b.append(text,sub);b.title='Xem '+r.name+' trong Pokédex';b.onclick=()=>openClanGuideDex(r.key);list.append(b);
  }
  if(visible<group.rows.length){const more=document.createElement('button');more.type='button';more.className='clanGuideMore';more.textContent='Xem thêm ('+(group.rows.length-visible)+')';more.onclick=()=>{const from=visible;visible+=12;render();list.querySelectorAll('[data-guide-species]')[from]?.focus();};list.append(more);}
 }
 render();details.append(list);
 if(group.hidden){const p=document.createElement('small');p.className='clanGuideNote';p.textContent='Còn '+group.hidden+' loài chưa phát hiện.';details.append(p);}
 parent.append(details);
}
function renderClan(){
 const info=world.clanInfo(),catalog=world.clanCatalog();if(!catalog.some(c=>c.id===selectedClanId))selectedClanId=info.clan?.id||catalog[0]?.id;
 const choices=$('clanChoices');choices.replaceChildren();for(const c of catalog){const b=document.createElement('button');b.dataset.clan=c.id;b.textContent=c.name;b.setAttribute('aria-pressed',String(c.id===selectedClanId));b.onclick=()=>{selectedClanId=c.id;clanConfirmId=null;renderClan();};choices.append(b);}
 const c=catalog.find(c=>c.id===selectedClanId),detail=$('clanDetail');detail.replaceChildren();delete detail.dataset.phase;$('clanActions').replaceChildren();if(!c)return;
 clanText(detail,c.name+' · '+c.types.map(t=>clanTypeNames[t]).join(' / '),'h3');
 const previews=document.createElement('div');previews.className='clanPreviews';for(const [label,id]of [['Rank 1',c.outfits.rank1],['Rank 5',c.outfits.rank5]]){const entry=world.wardrobeEntries().find(e=>e.id===id);if(!entry)continue;const sex=world.storyState().sex,look=Number(sex)===1?entry.male:entry.female,card=document.createElement('div');card.append(clanAvatar({story:{outfit:look,appearance:world.storyState().appearance,character:{name:c.name}}}));clanText(card,label,'small');previews.append(card);}detail.append(previews);
 if(!info.state){
  clanText(detail,'Gia nhập một clan từ cấp80 của Pokémon đồng hành. Clan mở lộ trình thu thập, bắt Pokémon, đi săn và thử thách để lên rank1–5, nhận hai bộ trang phục gốc.');clanText(detail,'Bạn chọn một clan duy nhất. Lộ trình này không tự thay đổi sát thương hoặc phòng thủ.');
  const eligible=info.level>=D.clanQuests.joinMinimumLevel&&world.clanActionAllowed()&&!c.tasks.some(t=>world.clanTaskAvailability(c,t).length);
  clanText(detail,'Pokémon đang đồng hành: cấp '+info.level+' / cần '+D.clanQuests.joinMinimumLevel+'.');
  if(clanConfirmId===c.id){clanText(detail,'Xác nhận gia nhập '+c.name+'? Lựa chọn được lưu theo nhân vật.');clanAction('Xác nhận gia nhập',()=>clanMutate(()=>world.joinClan(c.id,true)),!eligible);clanAction('Quay lại',()=>{clanConfirmId=null;renderClan();});}
  else clanAction('Gia nhập '+c.name,()=>{clanConfirmId=c.id;renderClan();},!eligible);return;
 }
 if(info.clan.id!==c.id){clanText(detail,'Bạn đang thuộc '+info.clan.name+'. Có thể xem trang phục các clan khác, không đổi clan đang tham gia.');return;}
 clanText(detail,'Rank '+info.state.rank+'/5','h3');if(!info.valid){clanText(detail,'Dữ liệu nhiệm vụ không hợp lệ. Không trừ vật phẩm hoặc tự cấp trang phục.');return;}
 if(info.complete){clanText(detail,'Đã hoàn thành lộ trình. Trang phục rank5 đã mở trong Trang phục, không tự thay đồ đang mặc.');return;}
 const t=info.task,q=info.quest,ready=world.clanActionAllowed();clanText(detail,'Lần thăng hạng tiếp theo cần Pokémon đồng hành cấp '+t.minimumLevel+'.');
 if(!q){clanText(detail,'Nhận nhiệm vụ rồi thực hiện lần lượt. Đồ đã nộp và tiến độ được lưu khi thoát game.');clanAction('Nhận nhiệm vụ rank'+(info.state.rank+1),()=>clanMutate(()=>world.beginClanTask()),!ready||info.level<t.minimumLevel);return;}
 detail.dataset.phase=q.phase;
 const guide=world.clanGuide();
 if(q.phase==='collect'){
  clanText(detail,'Bước1 · Thu thập','h4');for(const f of t.fees){const item=D.itemCatalog[f.id],row=document.createElement('div');row.className='clanFee';const im=document.createElement('img');im.src=item.src;im.alt='';row.append(im);clanText(row,item.name+' · '+world.itemCount(f.id).toLocaleString('vi-VN')+' / '+f.count.toLocaleString('vi-VN'),'span');detail.append(row);if(world.itemCount(f.id)<f.count)renderClanGuide(detail,guide.groups.find(g=>g.id===f.id));}clanAction('Nộp vật phẩm',()=>clanMutate(()=>world.advanceClanTask()),!ready||!t.fees.every(f=>world.itemCount(f.id)>=f.count));
 }else if(q.phase==='capture'){
  clanText(detail,'Bước2 · Bắt mới '+world.catalog[t.capture].name,'h4');clanText(detail,'Đánh xỉu rồi tự ném bóng. Pokémon đã sở hữu trước bước này không thay thế lần bắt mới; đội đầy sẽ gửi vào PC.');if(t.huntWith)clanText(detail,'Sau đó tiến hóa thành '+world.catalog[t.huntWith].name+' để đi săn.');renderClanGuide(detail,guide.groups[0]);
 }else if(q.phase==='hunt'){
  clanText(detail,'Bước3 · Dùng '+world.catalog[t.huntWith||t.capture].name+' để đi săn','h4');clanText(detail,'Chỉ tính quái hoang dã từ cấp '+t.minimumWildLevel+'. Có thể dùng một Pokémon khác cùng loài trong đội. Mỗi KO chỉ cộng một mục; Gym, đấu trường và đấu tập không tính.');for(const h of t.hunts){clanText(detail,clanTypeNames[h.type]+' · '+Math.min(h.count,Number(q.counts[h.type])||0)+' / '+h.count);const group=guide.groups.find(g=>g.id===h.type);if(group?.remaining>0)renderClanGuide(detail,group);}clanAction('Hoàn tất cuộc săn',()=>clanMutate(()=>world.advanceClanTask()),!ready||!t.hunts.every(h=>(q.counts[h.type]||0)>=h.count));
 }else if(q.phase==='trial'){
  clanText(detail,'Bước4 · Vượt hai đội khác nhau','h4');clanText(detail,'Mỗi thử thách có20 phút, đội đối thủ cấp '+t.trialLevel+'. Dùng bản sao đội đã hồi phục; đồ, HP và tiền thật được giữ nguyên. Chỉ chiến thắng thử thách từ bảng này được ghi vào clan.');
  for(const opponent of world.practiceOpponents()){const done=q.trials.includes(opponent.name);clanAction((done?'✓ ':'')+opponent.name,async()=>{for(const b of $('clanActions').children)b.disabled=true;const original=world,next=await original.createClanTrial(opponent.name);if(next&&world===original){save();closeClan();world=next;practiceResetControls();renderUI();}else renderClan();},!ready||done);}
 }else if(q.phase==='claim'){clanText(detail,'Đã hoàn tất các bước. Nhận thăng hạng một lần.');clanAction('Lên rank'+(info.state.rank+1),()=>clanMutate(()=>world.advanceClanTask()),!ready);}
}
function openClan(){if($('trainerDialog').open)$('trainerDialog').close();closeMobileMenu();selectedClanId=world.clanState()?.id||selectedClanId;renderClan();if(!clanDialog.open)clanDialog.showModal();syncOverlayPause();}
$('clanClose').onclick=closeClan;clanDialog.addEventListener('cancel',e=>{e.preventDefault();closeClan();});
const clanTrainer=openTrainer;openTrainer=function(){clanTrainer();const i=world.clanInfo(),b=document.createElement('button');b.id='clanButton';b.textContent=i.clan?i.clan.name+' · Rank '+i.state.rank+'/5':'Clan nguyên tố';b.onclick=openClan;$('trainerSummary').append(b);};
const clanQuestDetail=renderQuestDetail;renderQuestDetail=function(entry,stage){clanQuestDetail(entry,stage);if(stage.key==='clan'){const b=entry.querySelector('.questNavigate');b.hidden=false;b.textContent='Mở nhiệm vụ clan';b.onclick=openClan;}};
