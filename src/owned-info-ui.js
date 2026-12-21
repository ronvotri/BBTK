/* Owned detail dialog displays real animated full-body Walk. HUD/party/Dex faces and PC body thumbnails remain unchanged. */
const ownedWalkFrames=new Map();
function ownedWalkingPortrait(species,age){
 if(species.shinyFallbackKey)return shinyFallbackWalkPortrait(species,age);
 let im,meta,frame,sx,sy,scale,dx,dy,key;
 const look=species.shinyPmdKey?null:species.sourceLook,entry=look&&(D.appearance?.entries[look]||D.nativeWorld?.outfits[look]),native=look&&D.content?.outfits[look];
 if(entry&&entry.meta.frames>1){meta=entry.meta;frame=meta.frames>2?1+Math.floor(age/125)%(meta.frames-1):Math.floor(age/125)%meta.frames;im=worldNativeSheet('info-outfit',look,entry,0);const cell=BBTKNativeWorld.rect(meta,frame,2);sx=cell.sx;sy=cell.sy;scale=Math.min(1.8,58/meta.w,58/meta.h);dx=32-meta.w*scale/2;dy=62-meta.h*scale;key='native:'+look+':'+frame;}
 else if(native&&native.n>1){meta=native;frame=meta.n>2?1+Math.floor(age/125)%(meta.n-1):Math.floor(age/125)%meta.n;im=nativeImage('outfits',look);sx=frame*meta.w;sy=2*meta.h;scale=Math.min(1.8,58/meta.w,58/meta.h);dx=32-meta.w*scale/2;dy=62-meta.h*scale;key='native:'+look+':'+frame;}
 else if(D.pkmsvvSprites?.[species.id]?.Walk){meta=D.pkmsvvSprites[species.id].Walk;frame=BBTKMotion.frameAt(meta,age,true);im=pmdCreatureTexture(species,'Walk');sx=frame*meta.w;sy=0;scale=Math.min(1.8,54/Math.max(meta.ay,24));dx=32-meta.ax*scale;dy=57-meta.ay*scale;key=(species.shinyPmdKey?'shiny-pmd:':'pmd:')+species.id+':'+frame;}
 else return null;
 if(!im?.complete||!im.naturalWidth)return null;
 if(ownedWalkFrames.has(key))return {url:ownedWalkFrames.get(key),frame,key};
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(im,sx,sy,meta.w,meta.h,dx,dy,meta.w*scale,meta.h*scale);const url=c.toDataURL();ownedWalkFrames.set(key,url);while(ownedWalkFrames.size>48)ownedWalkFrames.delete(ownedWalkFrames.keys().next().value);return {url,frame,key};
}
function ownedSkillIcon(move,species){return move.icon?image(move.icon):portrait(species);}
function renderOwnedSkillRows(member,species,profile){
 const container=$('infoMoves');container.replaceChildren();container.dataset.combatSpecies=species.key;const copied=member.key!==species.key&&!!world.dittoCopyInfo?.();
 for(const [title,moves,active]of [['Chiêu kích hoạt',profile.active,true],['Bị động',profile.passive,false]]){const heading=document.createElement('h3');heading.textContent=title;container.append(heading);for(const move of moves){const row=document.createElement('p');row.className='infoMoveRow';row.dataset.moveName=move.move;row.dataset.moveKind=active?'active':'passive';row.classList.toggle('locked',member.level<move.lvl);const icon=document.createElement('img');icon.className='infoMoveIcon';icon.src=ownedSkillIcon(move,species);icon.alt='';icon.draggable=false;icon.dataset.sourceIcon=move.icon||'species';const text=document.createElement('span');text.className='infoMoveText';const name=document.createElement('strong');name.textContent=copied?move.move:member.moveNames?.[move.index+1]||move.move;const detail=document.createElement('small');detail.textContent='Cấp '+move.lvl+(active?' · '+(world.shinyPower?.(member)?Number((world.sourceCooldownMs(move.cd,member)/1000).toFixed(2)):move.cd)+'s':'')+(member.level<move.lvl?' · Chưa mở':!active?(world.ownedSourcePassiveRule?.(species,move)?' · Tự kích hoạt theo source':move.effect?' · Cơ chế cũ, chờ phục dựng':' · Chờ phục dựng kích hoạt'):'');if(active&&member===world.team[world.active]&&world.summoned&&world.form().key===species.key&&member.level>=move.lvl){
   const left=(world.cooldowns[move.index]||0)-world.clock;
   detail.textContent+=left>0?' · Còn '+Math.ceil(left/1000)+'s':' · Sẵn sàng';
  }
  text.append(name,detail);row.append(icon,text);container.append(row);}}
}
let ownedWalkRaf=0,ownedWalkStarted=0,ownedWalkLast=-Infinity;
function stopOwnedWalk(){if(ownedWalkRaf)cancelAnimationFrame(ownedWalkRaf);ownedWalkRaf=0;ownedWalkFrames.clear();}
function updateOwnedWalk(now){
 ownedWalkRaf=0;if(!$('pokemonInfo').open)return;
 if(!document.hidden&&now-ownedWalkLast>=60){
  ownedWalkLast=now;const member=world.team[inspectedMember],species=member&&world.catalog[member.key],img=$('infoPortrait');
  if(species){const frame=ownedWalkingPortrait(species,now-ownedWalkStarted);if(frame){if(img.getAttribute('src')!==frame.url)img.src=frame.url;img.dataset.walkFrame=String(frame.frame);img.dataset.walkKey=frame.key;}}
 }
 ownedWalkRaf=requestAnimationFrame(updateOwnedWalk);
}
const infoBeforeWalking=renderPokemonInfo;renderPokemonInfo=function(){
 infoBeforeWalking();const member=world.team[inspectedMember],species=world.catalog[member.key],combat=inspectedCombat(member);
 renderOwnedSkillRows(member,combat.species,combat.profile);if(BBTKOwnership.unique(member)!==null)$('infoSummary').textContent+=' · Không thể bán';
 stopOwnedWalk();const img=$('infoPortrait');img.alt=species.name;img.src=pokemonBodySprite(species)||portrait(species);delete img.dataset.walkFrame;delete img.dataset.walkKey;
 ownedWalkStarted=performance.now();ownedWalkLast=-Infinity;ownedWalkRaf=requestAnimationFrame(updateOwnedWalk);
};
$('pokemonInfo').addEventListener('close',()=>{if(!$('pokemonInfo').open)stopOwnedWalk();});
