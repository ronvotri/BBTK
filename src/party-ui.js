let inspectedMember=0;
function closeParty(){if($('partyDialog').open)$('partyDialog').close();syncOverlayPause();}
function closePokemonInfo(){if($('pokemonInfo').open)$('pokemonInfo').close();syncOverlayPause();}
function closeOwnedWindows(){if($('weatherInfoDialog')?.open)closeWeatherInfo();if($('campDialog')?.open)closeCamp();if($('calendarDialog')?.open)closeCalendar();closeBag();closeParty();closePokemonInfo();closeMobileMenu();if($('dex').open)closeDex();if($('npcDialog').open)closeNpc();if($('worldMap').open)closeWorldMap();if($('itemPicker').open)closeItemPicker();armedBallSlot=null;}
function setPokemonInfoActionStatus(text=''){const status=$('infoActionStatus');status.textContent=text;status.hidden=!text;}
function resetPokemonInfoScroll(){for(const id of ['pokemonInfo','infoLeftPane','infoMoves'])$(id).scrollTop=0;}
function browsePokemonInfo(delta){
 if(world.team.length<2)return false;
 inspectedMember=(inspectedMember+delta+world.team.length)%world.team.length;
 renderPokemonInfo();resetPokemonInfoScroll();return true;
}
function summonMember(index){
 if(index!==world.active&&!world.choose(index)){
  const cooldown=(world.swapUntil||0)>world.clock;
  const message=cooldown?'Chưa hết thời gian chờ đổi. Quay lại bản đồ một chút rồi thử lại.':'Chưa thể gọi Pokémon lúc này.';
  if(cooldown)world.message(message);
  renderUI();if($('pokemonInfo').open)setPokemonInfoActionStatus(message);return false;
 }
 if(!world.summoned)world.toggleSummon();motion.entries.delete('pet');save();closeParty();closePokemonInfo();renderUI();return true;
}
function openParty(){
 closeOwnedWindows();$('partyList').replaceChildren();const columns=world.team.length>1?2:1;$('partyList').style.gridTemplateColumns=`repeat(${columns},max-content)`;
 world.team.forEach((member,i)=>{const s=world.catalog[member.key],button=document.createElement('button');button.className='partyMember';button.dataset.member=i;button.classList.toggle('activeMember',i===world.active&&world.summoned);button.title=s.name;button.setAttribute('aria-label',s.name+' · HP '+Math.ceil(member.hp)+'%');button.style.setProperty('--hp-angle',Math.max(0,member.hp)*3.6+'deg');button.innerHTML=`<img src="${portrait(s)}" alt=""><small class="partyLevel">Lv.${member.level}</small><small class="partyHp">${Math.ceil(member.hp)}%</small>`;button.onclick=()=>summonMember(i);$('partyList').append(button);});
 $('partyDialog').showModal();positionPartyDialog();syncOverlayPause();
}
// All inspection layers share the same live copied combat profile; ownership and portrait stay Ditto.
function inspectedCombat(member){const copied=member===world.team[world.active]?world.dittoCopyInfo?.():null,species=copied?world.catalog[copied.key]:world.catalog[member.key];return {copied,species,profile:copied?world.combatProfile():BBTKCombat.profile(species)};}
function renderPokemonInfo(){
 $('infoEvolution').replaceChildren();setPokemonInfoActionStatus();
 const member=world.team[inspectedMember],s=world.catalog[member.key],profile=inspectedCombat(member).profile,shinyFactor=1+(world.shinyPower?.(member)||0)/100,nature=BBTKNature.info(member),nf=k=>BBTKNature.multiplier(member,k);$('infoPortrait').src=portrait(s);$('infoName').textContent=pokemonDisplayName(s);
 $('infoSummary').textContent='Cấp '+member.level;
 const gauges=document.createElement('div');
 gauges.id='infoGauges';
 for(const [label,value] of [['HP',Math.ceil(member.hp)+'%'],['EXP',member.xp+'/'+member.level*20]]){
  const gauge=document.createElement('span');
  gauge.textContent=label+' '+value;
  gauges.append(gauge);
 }
 $('infoGauges')?.remove();
 $('infoSummary').after(gauges);
 renderSpeciesTypes($('infoTypes'),s);
 const summary=gauges;
 summary.style.setProperty('--health',Math.min(100,Math.max(0,member.hp))+'%');
 summary.style.setProperty('--experience',Math.min(100,Math.max(0,100*member.xp/(member.level*20)))+'%');
 summary.dataset.health=member.hp<=20?'low':member.hp<=50?'mid':'good';
 $('infoStats').innerHTML='<h3>Chỉ số cơ bản của loài</h3><div class="statGrid">'+[['HP',Math.round(s.hp*shinyFactor*(world.data.pokemonSizes?world.pokemonSize(member):1))],['ATK',Math.round(s.atk*shinyFactor*nf('atk'))],['DEF',Math.round(s.def*shinyFactor*nf('def'))],['SP.ATK',Math.round(s.spatk*shinyFactor*nf('spatk'))],['SP.DEF',Math.round(s.spdef*shinyFactor*nf('spdef'))],['SPEED',Math.round((world.data.pokemonSizes?world.pokemonSizeInfo(member,s).baseSpeed:s.speed)*(world.data.pokemonSizes?world.pokemonSizeInfo(member,s).speed:nf('speed')))]].map(([k,v])=>`<span>${k}<b>${v}</b></span>`).join('')+'</div>';
 paintStatBars($('infoStats'));
 const natureLine=document.createElement('p');natureLine.id='infoNature';const labels={atk:'ATK',def:'DEF',spatk:'SP.ATK',spdef:'SP.DEF',speed:'SPD'};natureLine.textContent='Nature: '+nature.name+' · '+nature.vi+(nature.up?' · +10% '+labels[nature.up]+' / −10% '+labels[nature.down]:' · Trung tính');natureLine.dataset.nature=nature.id;$('infoStats').prepend(natureLine);if(world.data.natureIdleVersion===1){const habitLine=document.createElement('p');habitLine.id='infoNatureHabit';habitLine.textContent='Lúc rảnh: '+BBTKNature.habit(member).description;habitLine.dataset.habit=BBTKNature.habit(member).kind;natureLine.after(habitLine);}
 const shinyPower=world.shinyPower?.(member)||0,traits=BBTKSourceTraits.clean(member.sourceTraits);if(shinyPower){const title=document.createElement('h3');title.textContent='Phẩm chất Shiny · '+shinyPower+'% / 30%'+(shinyPower===30?' · MAX':'');const bar=document.createElement('progress');bar.max=30;bar.value=shinyPower;bar.setAttribute('aria-label','Phẩm chất Shiny');bar.style.width='100%';const detail=document.createElement('p');detail.textContent=BBTKDitto.isDitto(world,member)?'Phẩm chất khi sao chép: '+(70+shinyPower)+'% · Hồi chiêu nguyên bản.':'HP, ATK, DEF, SP.ATK, SP.DEF +'+shinyPower+'% · Hồi chiêu −'+shinyPower+'%';$('infoStats').append(title,bar,detail);}else if(traits){const bonus=document.createElement('div');bonus.className='statGrid';for(const [key,label]of [['bonus_atk','ATK'],['bonus_def','DEF'],['bonus_hp','HP'],['bonus_cd','Hồi chiêu']]){const cell=document.createElement('span');cell.textContent=label;const value=document.createElement('b');value.textContent='+'+traits[key]+'%';cell.append(value);bonus.append(cell);}const title=document.createElement('h3');title.textContent='Đặc tính riêng';$('infoStats').append(title,bonus);}
 const copy=inspectedMember===world.active&&world.dittoCopyInfo();if(copy){const form=world.catalog[copy.key],section=document.createElement('section');section.id='dittoCopyInfo';const h=document.createElement('h3');h.textContent='Transform: '+form.name+' · '+copy.percent+'%';const time=document.createElement('p');time.textContent='Còn '+Math.floor(copy.minutes/60)+' giờ '+copy.minutes%60+' phút trong game · Hồi chiêu nguyên bản';const stats=document.createElement('div');stats.className='statGrid';for(const [k,label] of [['hp','HP'],['atk','ATK'],['def','DEF'],['spatk','SP.ATK'],['spdef','SP.DEF']]){const cell=document.createElement('span');cell.textContent=label;const v=document.createElement('b');v.textContent=Math.round(world.dittoCombatStat(k,form[k])*nf(k));cell.append(v);stats.append(cell);}section.append(h,time,stats);$('infoStats').append(section);}
 $('infoMoves').innerHTML='<h3>Chiêu kích hoạt</h3>'+profile.active.map(m=>`<p>${escape(member.moveNames?.[m.index+1]||m.move)} <small>· Cấp ${m.lvl} · ${m.cd}s${member.level<m.lvl?' · Chưa mở':''}</small></p>`).join('')+'<h3>Bị động</h3>'+profile.passive.map(m=>`<p>${escape(member.moveNames?.[m.index+1]||m.move)} <small>· Cấp ${m.lvl}${member.level<m.lvl?' · Chưa mở':''}</small></p>`).join('');
 $('infoPrevious').disabled=$('infoNext').disabled=world.team.length<2;$('infoSummon').hidden=false;
 $('infoSummon').textContent=inspectedMember===world.active&&world.summoned?'Đang đồng hành':'Gọi Pokémon này';$('infoSummon').disabled=inspectedMember===world.active&&world.summoned;
}
function openPokemonInfo(index=world.active){if(!world.team[index])return;closeOwnedWindows();inspectedMember=index;renderPokemonInfo();$('pokemonInfo').showModal();resetPokemonInfoScroll();syncOverlayPause();}
function facingOwnPokemon(){
 if(!world.summoned||world.distance(world.player,world.pet)>2||world.distance(world.player,world.pet)===0||!world.lineOfSight(world.player,world.pet))return false;
 const vectors=[[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]],v=vectors[world.player.facing8??[4,2,0,6][world.player.dir]],dx=world.pet.x-world.player.x,dy=world.pet.y-world.player.y;
 return (v[0]*dx+v[1]*dy)/(Math.hypot(...v)*Math.hypot(dx,dy))>.8;
}
$('partyButton').onclick=openParty;$('closeParty').onclick=closeParty;$('closePokemonInfo').onclick=closePokemonInfo;
$('infoPrevious').onclick=()=>browsePokemonInfo(-1);$('infoNext').onclick=()=>browsePokemonInfo(1);$('infoSummon').onclick=()=>summonMember(inspectedMember);
for(const [id,close]of [['partyDialog',closeParty],['pokemonInfo',closePokemonInfo]])$(id).addEventListener('cancel',e=>{e.preventDefault();close();});
$('allyHUD').onclick=()=>openPokemonInfo();$('allyHUD').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openPokemonInfo();}};
$('inspectPet').onclick=()=>openPokemonInfo();
const collectionHUD=renderCompactHUD;renderCompactHUD=function(){collectionHUD();const facing=facingOwnPokemon();$('inspectPet').hidden=!facing||armedBallSlot!==null;if(facing)$('touchTalk').hidden=true;};
const menuBeforeParty=openMenu;openMenu=function(panel='settings'){closeParty();closePokemonInfo();menuBeforeParty(panel);};
const bagBeforeParty=openBag;openBag=function(){closeParty();closePokemonInfo();bagBeforeParty();};$('bagButton').onclick=openBag;

$('partyDialog').addEventListener('click',e=>{if(e.target!==$('partyDialog'))return;const r=$('partyDialog').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeParty();});

/* Follow the actual quick-party button, including wrapped text, safe insets
 * and the square/letterboxed viewport. No fixed portrait-height guess. */
function positionPartyDialog(){
 const d=$('partyDialog');if(!d.open)return;
 const b=$('partyButton').getBoundingClientRect(),s=$('stage').getBoundingClientRect();
 const y=Math.max(s.top+4,b.top),x=Math.max(s.left+4,Math.min(b.right+6,s.right-d.offsetWidth-8));
 d.style.top=y+'px';d.style.left=x+'px';d.style.maxHeight=Math.max(48,s.bottom-y-8)+'px';
}
window.addEventListener('resize',positionPartyDialog);
