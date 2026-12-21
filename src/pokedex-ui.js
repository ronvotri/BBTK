/* Mobile list/detail navigation; locked entries retain defeat-based discovery. */
let dexShowDetail=false,dexWalkRaf=0,dexWalkStarted=0,dexWalkLast=-Infinity;
function dexCaughtIcon(species){if(!world.dexHasCaptured(species.key))return null;const icon=document.createElement('img');icon.className='dexCaughtBall';icon.src=D.itemCatalog[2147].src;icon.alt='Đã thu phục';icon.title='Đã thu phục';return icon;}
function stopDexWalk(){if(dexWalkRaf)cancelAnimationFrame(dexWalkRaf);dexWalkRaf=0;}
function startDexWalk(){stopDexWalk();dexWalkStarted=performance.now();dexWalkLast=-Infinity;const update=now=>{dexWalkRaf=0;const im=$('dexDetail').querySelector('.dexWalkSprite'),s=world.catalog[selectedDex];if(!$('dex').open||!im||!s)return;if(!document.hidden&&im.getClientRects().length&&now-dexWalkLast>=60){dexWalkLast=now;const frame=ownedWalkingPortrait(s,now-dexWalkStarted);if(frame){if(im.getAttribute('src')!==frame.url)im.src=frame.url;im.dataset.walkKey=frame.key;im.dataset.walkFrame=String(frame.frame);}}dexWalkRaf=requestAnimationFrame(update);};dexWalkRaf=requestAnimationFrame(update);}
$('dex').addEventListener('close',()=>{stopDexWalk();ownedWalkFrames.clear();});
function syncDexLayout(){ $('dex').classList.toggle('dexDetailMode',dexShowDetail); }
// A read-only detail pane is itself a controller scroll target, even when
// the final evolution/field sections contain no interactive buttons.
$('dexDetail').tabIndex=0;$('dexDetail').setAttribute('aria-label','Chi tiết Pokédex');
function chooseDexEntry(key){dexShowDetail=true;dexDetail(key);syncDexLayout();}
function dexNavigate(delta){const ids=[...$('dexList').children].map(b=>Number(b.dataset.dexid));if(!ids.length)return;const current=world.catalog[selectedDex]?.id,i=ids.indexOf(current),next=ids[(Math.max(i,0)+delta+ids.length)%ids.length],species=D.species.find(s=>s.id===next);if(species)chooseDexEntry(species.key);}
const renderDexBeforeMobile=dexList;dexList=function(){renderDexBeforeMobile();if(!$('dexList').children.length){stopDexWalk();dexShowDetail=false;}for(const button of $('dexList').children){const species=D.species.find(s=>s.id===Number(button.dataset.dexid));button.onclick=()=>chooseDexEntry(species.key);button.setAttribute('aria-pressed',String(species.key===selectedDex));button.dataset.captureState=world.dexHasCaptured(species.key)?'caught':world.dexUnlocked(species.key)?'discovered':'unknown';if(world.dexUnlocked(species.key)){collectionTheme(button,species);const icon=dexCaughtIcon(species),label=button.querySelector('span');if(icon&&label){const name=document.createElement('span');name.className='dexSpeciesName';name.textContent=species.name;name.append(icon);label.replaceChildren(document.createTextNode('#'+String(species.id).padStart(3,'0')),document.createElement('br'),name);}}}syncDexLayout();};
// Read-only species eligibility from the same runtime path as a real throw.
// Level 1 is only a valid sentinel to resolve the source rate; never display a
// level-1 probability or imply a natural spawn exists on the current map.
function dexCatchInfo(key){
 const plan=world.sourceCatchPlan?.({name:key,level:1},world.data.itemCatalog?.[2147]);
 if(!plan)return {status:'unknown',text:'Chưa có dữ liệu bắt.'};
 if(plan.blocked){
  const fossil=globalThis.BBTKFossils?.source(key);
  if(fossil){const item=world.data.itemCatalog[fossil.id]?.name||'hóa thạch tương ứng',base=world.catalog[fossil.key]?.name||fossil.key;
   return {status:'blocked',text:'Pokémon hóa thạch không thể bắt bằng Ball. '+(fossil.key===key?'Mang '+item+' đến Eltie trên lầu phòng lab Oak để phục nguyên.':'Phục nguyên '+base+' tại Eltie rồi tiến hóa ở cấp 40.')};
  }
  return {status:'blocked',text:plan.blocked};
 }
 return {status:'eligible',rate:plan.rate,text:key==='ditto'?'Ditto có thể ngụy trang trong khu Safari khi đã mua vé. Hạ Pokémon để lộ nguyên hình rồi dùng Safari Ball.':'Được phép bắt khi gặp ngoài tự nhiên.'};
}
function renderDexHabitat(key){
 const habitat=world.dexHabitat(key),section=document.createElement('section');section.className='dexHabitat';section.dataset.habitat=habitat.kind;
 const h=document.createElement('h3');h.textContent='Nơi xuất hiện';section.append(h);
 const line=document.createElement('p');
 if(habitat.kind==='fossil')line.textContent='Không thu phục trực tiếp bằng Ball; xem hướng dẫn phục nguyên ở trên.';
 else if(habitat.kind==='safari')line.textContent='Safari · Ditto có thể ngụy trang. Không có điểm spawn cố định để đánh dấu cá thể đang ngụy trang.';
 else if(habitat.kind==='unplaced')line.textContent='Chưa có điểm xuất hiện tự nhiên được xác minh trong bản đồ hiện tại. Có thể cần nhận thưởng, tiến hóa hoặc cách khác.';
 else if(habitat.kind==='wild')line.textContent=habitat.explored+'/'+habitat.total+' vị trí đã khám phá'+(habitat.levels?' · Cấp '+habitat.levels[0]+(habitat.levels[1]!==habitat.levels[0]?'–'+habitat.levels[1]:''):'')+'.';
 else return section;
 section.append(line);
 if(habitat.kind==='wild'){
  const note=document.createElement('small');note.textContent=habitat.explored?'Bản đồ hiện sprite đứng ở các điểm spawn đã khám phá của loài này. Điều kiện vào khu, thời tiết và hồi sinh vẫn áp dụng.':'Khám phá thêm bản đồ để hiện vị trí. Không tiết lộ tọa độ ngoài vùng đã mở.';section.append(note);
  const list=document.createElement('div');list.className='dexHabitatSites';let visible=6;
  const render=()=>{list.replaceChildren();for(const site of habitat.sites.slice(0,visible)){
   const b=document.createElement('button');b.type='button';b.dataset.habitatPoint=[site.x,site.y,site.z].join(',');
   const label=document.createElement('b');label.textContent=BBTKGameClock.floorLabel(site.z)+' · '+site.x+', '+site.y;
   const detail=document.createElement('small');detail.textContent=site.levels?'Cấp '+site.levels[0]+(site.levels[1]!==site.levels[0]?'–'+site.levels[1]:''):'Chưa rõ cấp';
   b.append(label,detail);b.onclick=()=>{const point=world.dexHabitatPoint(key,site);if(point)openWorldMap(point,key);};list.append(b);
  }if(visible<habitat.sites.length){const more=document.createElement('button');more.type='button';more.className='dexHabitatMore';more.textContent='Xem thêm ('+(habitat.sites.length-visible)+')';more.onclick=()=>{visible+=12;render();list.querySelectorAll('[data-habitat-point]')[visible-12]?.focus();};list.append(more);}};
  render();section.append(list);
 }
 return section;
}
function renderDexCatchInfo(key){
 const info=dexCatchInfo(key),section=document.createElement('section');
 section.className='dexCatchInfo';section.dataset.status=info.status;
 const heading=document.createElement('h3');heading.textContent='Thu phục';
 const status=document.createElement('p');status.textContent=info.text;
 section.append(heading,status);
 if(info.status==='eligible'){
  const rate=document.createElement('p');rate.className='dexCatchRate';rate.textContent='Catch Rate: '+info.rate+'/255';
  const note=document.createElement('small');note.textContent='Đây là chỉ số gốc, không phải phần trăm. Xác suất thực tế phụ thuộc loại Ball, cấp Pokémon và điều kiện bắt.';
  section.append(rate,note);
 }
 return section;
}
function appendDexDefense(host,species){
 // PC talkactions/scripts/pokedex.lua, in source order.
 const groups=new Map();
 for(const type of 'normal fighting flying poison ground rock bug ghost steel fire water grass electric psychic ice dragon dark'.split(' ')){
  const factor=BBTKBalance.effectiveness(type,species);
  if(!groups.has(factor))groups.set(factor,[]);
  groups.get(factor).push(type);
 }
 const heading=document.createElement('h3');
 heading.textContent='Sát thương nhận theo hệ';host.append(heading);
 for(const [factor,types] of [...groups].sort(([a],[b])=>b-a)){
  const row=document.createElement('div');row.className='dexDefense';
  const label=document.createElement('strong');label.textContent='×'+String(factor).replace('.',',');row.append(label);
  for(const type of types){
   const tag=document.createElement('span');tag.className='speciesType';tag.dataset.type=type;
   tag.textContent=TYPE[type]||type;applyType(tag,{type1:type});row.append(tag);
  }
  host.append(row);
 }
}
dexDetail=function(key){
 stopDexWalk();selectedDex=key;const s=world.catalog[key],host=$('dexDetail');host.replaceChildren();host.scrollTop=0;collectionTheme(host,world.dexUnlocked(key)?s:null);const nav=document.createElement('nav');nav.className='dexDetailNav';const back=document.createElement('button');back.type='button';back.textContent='‹ Danh sách';back.className='dexBack';back.onclick=()=>{dexShowDetail=false;syncDexLayout();};const previous=document.createElement('button'),next=document.createElement('button');previous.type=next.type='button';previous.textContent='‹';next.textContent='›';previous.setAttribute('aria-label','Pokémon trước');next.setAttribute('aria-label','Pokémon sau');previous.onclick=()=>dexNavigate(-1);next.onclick=()=>dexNavigate(1);nav.append(back,previous,next);host.append(nav);
 for(const button of $('dexList').children)button.setAttribute('aria-pressed',String(Number(button.dataset.dexid)===s.id));
 if(!world.dexUnlocked(key)){const h=document.createElement('h2');h.textContent='#'+String(s.id).padStart(3,'0')+' · Chưa mở';const p=document.createElement('p');p.textContent='Hạ Pokémon này để mở dữ liệu Pokédex.';host.append(h,p);return;}
 const size=D.pokemonSizes.species[s.id],hero=document.createElement('section');hero.className='dexHero';hero.innerHTML='<img class="dexWalkSprite" src="'+(pokemonBodySprite(s)||portrait(s))+'" alt="'+escape(s.name)+'"><div><small>#'+String(s.id).padStart(3,'0')+'</small><h2>'+escape(s.name)+'</h2><p>'+[s.type1,s.type2].filter(t=>t&&t!=='none').map(t=>escape(TYPE[t]||t)).join(' / ')+'</p><p class="dexDimensions">'+(size?(pokemonBodyAxis(s)==='length'?'Dài ':'Cao ')+size.heightMeters+' m · '+size.weightKg+' kg':'')+'</p></div>';host.append(hero);
 renderSpeciesTypes(hero.querySelector('p'),s);
 const caught=dexCaughtIcon(s);if(caught)hero.querySelector('h2').append(caught);startDexWalk();
 const description=document.createElement('p');description.className='dexDescription';description.textContent=s.dex?.info||'';host.append(description,renderDexCatchInfo(key),renderDexHabitat(key));const h=document.createElement('h3');h.textContent='Chỉ số cơ bản';const stats=document.createElement('div');stats.className='statGrid dexStatGrid';for(const [label,value]of [['HP',s.hp],['ATK',s.atk],['DEF',s.def],['SP.ATK',s.spatk],['SP.DEF',s.spdef],['SPEED',size?.baseSpeed||s.speed]]){const cell=document.createElement('span');cell.textContent=label;const number=document.createElement('b');number.textContent=value;cell.append(number);stats.append(cell);}description.after(h,stats);paintStatBars(host);
 const shortcuts=document.createElement('div');
 shortcuts.className='dexShortcuts';
 function jump(label,target){
  const button=document.createElement('button');
  button.type='button';button.textContent=label;
  button.onclick=()=>{host.scrollTop+=target.getBoundingClientRect().top-host.getBoundingClientRect().top-shortcuts.offsetHeight-12;};
  shortcuts.append(button);
 }
 jump('Chỉ số',h);
 jump('Thu phục',host.querySelector('.dexCatchInfo'));
 jump('Nơi ở',host.querySelector('.dexHabitat'));
 hero.after(shortcuts);
 appendDexDefense(host,s);
 const profile=BBTKCombat.profile(s);for(const [title,moves,passive]of [['Chiêu chủ động',profile.active,false],['Bị động',profile.passive,true]]){if(!moves.length)continue;const heading=document.createElement('h3');heading.textContent=title;if(!host.querySelector('.dexMoveList'))jump('Chiêu',heading);const list=document.createElement('div');list.className='dexMoveList';for(const move of moves){const button=document.createElement('button');button.type='button';button.innerHTML='<img src="'+ownedSkillIcon(move,s)+'" alt=""><span><b>'+escape(move.move)+'</b><small>Cấp '+move.lvl+(passive?'':' · '+move.cd+'s')+'</small></span>';button.onclick=()=>showSkillInfo(move,passive,s);list.append(button);}host.append(heading,list);}
 if(s.dex?.hm){const heading=document.createElement('h3');heading.textContent='Khả năng di chuyển';const p=document.createElement('p');p.textContent=s.dex.hm.split(/\r?\n/).join(' · ');host.append(heading,p);}if(s.dex?.evolve){const heading=document.createElement('h3');heading.textContent='Tiến hóa';const p=document.createElement('p');p.className='dexEvolution';p.textContent=s.dex.evolve;host.append(heading,p);}syncDexLayout();
};
const openDexBeforeMobile=openDex;openDex=function(){dexShowDetail=false;openDexBeforeMobile();syncDexLayout();
 const selected=$('dexList').querySelector('[aria-pressed=true]');
 if(selected&&selected.offsetHeight)selected.scrollIntoView({block:'nearest'});};$('dexButton').onclick=openDex;
$('closeDex').textContent='✕';$('closeDex').setAttribute('aria-label','Đóng Pokédex');$('dexSearch').setAttribute('aria-label','Tìm tên hoặc số Pokédex');$('dexType').setAttribute('aria-label','Lọc hệ Pokémon');

$('dexSearch').oninput=dexList;$('dexType').onchange=dexList;$('dexCaptureFilter').onchange=()=>{dexShowDetail=false;dexList();$('dexList').scrollTop=0;};
