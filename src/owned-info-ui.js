/* Walking preview uses real frames and a UI clock while gameplay stays paused. */
const ownedWalkFrames=new Map();let infoWalkRaf=0,infoWalkState=null;
function ownedWalkingPortrait(species,age){
 if(species.shinyFallbackKey)return shinyFallbackWalkPortrait(species,age);
 let im,meta,frame,sx,sy,scale,dx,dy,key;
 const look=species.shinyPmdKey?null:species.sourceLook,entry=look&&(D.appearance?.entries[look]||D.nativeWorld?.outfits[look]),native=look&&D.content?.outfits[look];
 if(entry&&entry.meta.frames>1){meta=entry.meta;frame=1+Math.floor(age/125)%(meta.frames-1);im=worldNativeSheet('info-outfit',look,entry,0);const cell=BBTKNativeWorld.rect(meta,frame,2);sx=cell.sx;sy=cell.sy;scale=Math.min(1.8,58/meta.w,58/meta.h);dx=32-meta.w*scale/2;dy=62-meta.h*scale;key='native:'+look+':'+frame;}
 else if(native&&native.n>1){meta=native;frame=1+Math.floor(age/125)%(meta.n-1);im=nativeImage('outfits',look);sx=frame*meta.w;sy=2*meta.h;scale=Math.min(1.8,58/meta.w,58/meta.h);dx=32-meta.w*scale/2;dy=62-meta.h*scale;key='native:'+look+':'+frame;}
 else if(!look&&D.pkmsvvSprites?.[species.id]?.Walk){meta=D.pkmsvvSprites[species.id].Walk;frame=BBTKMotion.frameAt(meta,age,true);im=pmdCreatureTexture(species,'Walk');sx=frame*meta.w;sy=0;scale=Math.min(1.8,54/Math.max(meta.ay,24));dx=32-meta.ax*scale;dy=57-meta.ay*scale;key=(species.shinyPmdKey?'shiny-pmd:':'pmd:')+species.id+':'+frame;}
 else return null;
 if(!im?.complete||!im.naturalWidth)return null;
 if(ownedWalkFrames.has(key))return {url:ownedWalkFrames.get(key),frame,key};
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(im,sx,sy,meta.w,meta.h,dx,dy,meta.w*scale,meta.h*scale);const url=c.toDataURL();ownedWalkFrames.set(key,url);while(ownedWalkFrames.size>48)ownedWalkFrames.delete(ownedWalkFrames.keys().next().value);return {url,frame,key};
}
function stopInfoWalkPreview(){if(infoWalkRaf)cancelAnimationFrame(infoWalkRaf);infoWalkRaf=0;infoWalkState=null;ownedWalkFrames.clear();}
function paintInfoWalkPreview(now){
 const member=world.team[inspectedMember];if(!member||member.hp<=0)return;
 if(!infoWalkState||infoWalkState.world!==world||infoWalkState.index!==inspectedMember||infoWalkState.key!==member.key)infoWalkState={world,index:inspectedMember,key:member.key,born:now};
 const visual=ownedWalkingPortrait(world.catalog[member.key],now-infoWalkState.born);if(visual){if($('infoPortrait').src!==visual.url)$('infoPortrait').src=visual.url;if($('infoPortrait').dataset.walkFrame!==String(visual.frame))$('infoPortrait').dataset.walkFrame=String(visual.frame);}
}
function tickInfoWalkPreview(now){infoWalkRaf=0;if(!$('pokemonInfo').open||document.hidden){stopInfoWalkPreview();return;}paintInfoWalkPreview(now);infoWalkRaf=requestAnimationFrame(tickInfoWalkPreview);}
function ensureInfoWalkPreview(){if(world.team[inspectedMember]?.hp<=0){stopInfoWalkPreview();return;}paintInfoWalkPreview(performance.now());if(!infoWalkRaf)infoWalkRaf=requestAnimationFrame(tickInfoWalkPreview);}
function ownedSkillIcon(move,species){return move.icon?image(move.icon):species.shinyPmdKey?portrait(species):species.portrait?image(species.portrait):portrait(species);}
function renderOwnedSkillRows(member,species,profile){
 const container=$('infoMoves');container.replaceChildren();container.dataset.combatSpecies=species.key;const copied=member.key!==species.key&&!!world.dittoCopyInfo?.();
 for(const [title,moves,active]of [['Chiêu kích hoạt',profile.active,true],['Bị động',profile.passive,false]]){const heading=document.createElement('h3');heading.textContent=title;container.append(heading);for(const move of moves){const row=document.createElement('p');row.className='infoMoveRow';row.dataset.moveName=move.move;row.dataset.moveKind=active?'active':'passive';row.classList.toggle('locked',member.level<move.lvl);const icon=document.createElement('img');icon.className='infoMoveIcon';icon.src=ownedSkillIcon(move,species);icon.alt='';icon.draggable=false;icon.dataset.sourceIcon=move.icon||'species';const text=document.createElement('span');text.className='infoMoveText';const name=document.createElement('strong');name.textContent=copied?move.move:member.moveNames?.[move.index+1]||move.move;const detail=document.createElement('small');detail.textContent='Cấp '+move.lvl+(active?' · '+(world.shinyPower?.(member)?Number((world.sourceCooldownMs(move.cd,member)/1000).toFixed(2)):move.cd)+'s':'')+(member.level<move.lvl?' · Chưa mở':!active?(world.ownedSourcePassiveRule?.(species,move)?' · Tự kích hoạt theo source':move.effect?' · Cơ chế cũ, chờ phục dựng':' · Chờ phục dựng kích hoạt'):'');text.append(name,detail);row.append(icon,text);container.append(row);}}
}
const infoBeforeWalking=renderPokemonInfo;renderPokemonInfo=function(){infoBeforeWalking();const member=world.team[inspectedMember],species=world.catalog[member.key],combat=inspectedCombat(member);renderOwnedSkillRows(member,combat.species,combat.profile);if(BBTKOwnership.unique(member)!==null)$('infoSummary').textContent+=' · Không thể bán';$('infoPortrait').alt=species.name;delete $('infoPortrait').dataset.walkFrame;ensureInfoWalkPreview();};
$('pokemonInfo').addEventListener('close',()=>{if(!$('pokemonInfo').open)stopInfoWalkPreview();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopInfoWalkPreview();else if($('pokemonInfo').open)ensureInfoWalkPreview();});
