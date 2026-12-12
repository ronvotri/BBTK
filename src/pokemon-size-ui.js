/* Source DAT/SPR sprite footprint is the visual reference; Dex metres are informational. */
const lengthBodySpecies=new Set([23,24,95,130,147,148]);
function pokemonBodyAxis(species){return lengthBodySpecies.has(species?.id)?'length':'height';}
function originalBodyLook(species){
 if(!species)return null;
 if(species.shinyPmdKey)species=world.catalog[species.dexBase]||species;
 return species.sourceLook||D.content?.monsterDefinitions?.[species.key]?.look?.type||D.content?.monsterDefinitions?.[species.dexBase]?.look?.type||String(species.outfit?.[0]||'').match(/^1:(\d+):/)?.[1]||null;
}
function creatureSizeGeometry(position,species,id='player'){
 const data=D.pokemonSizes;if(!data)return null;
 const travel=id==='player'&&world.travelState(),member=id==='pet'||travel?world.team[world.active]:position,form=travel?(travel.mode==='bike'?null:world.form()):species;
 const factor=form?world.pokemonSize(member):1,dir=position.dir??2,referenceLook=travel&&form?world.trainerOutfit():originalBodyLook(form),reference=data.nativeBounds[referenceLook]?.[dir];
 const look=form?.shinyPmdKey&&!travel&&id!=='player'?null:(world.sourceVisualOutfit?.(position)||form?.sourceLook||(id==='player'?world.trainerOutfit?.():null)),native=look&&D.content?.outfits[look];
 if(form?.shinyFallbackKey&&!look&&!travel){const g=shinyFallbackGeometry(position,form,referenceLook,reference,factor);if(g)return g;}
 let natural=data.trainerPixels,opaqueHeight=null,opaqueWidth=null,originX=16,originY=30;
 if(native){const b=data.nativeBounds[look]?.[dir];if(b){natural=b[3]-b[1];opaqueHeight=natural;opaqueWidth=b[2]-b[0];originX=32-native.w+(b[0]+b[2])/2;originY=32-native.h+b[3];}else natural=native.h;}
 else if(form){const rows=data.species[form.id]?.idleBounds;if(rows){const facing=position.facing8??[4,2,0,6][dir],b=rows[Math.min(facing,rows.length-1)];natural=b[3]-b[1];opaqueWidth=b[2]-b[0];const meta=D.pkmsvvSprites?.[form.id]?.Idle;if(meta)originY=30-meta.ay+b[3];}else natural=D.pkmsvvSprites?.[form.id]?.Idle?.ay||32;}
 // Keep the source proportions of temporary native poses, rather than normalizing them away.
 if(native&&form&&!travel&&reference)natural=reference[3]-reference[1];
 const referenceHeight=form?(reference?reference[3]-reference[1]:natural):data.trainerPixels,height=referenceHeight*factor,scale=height/Math.max(1,natural);
 return{width:(opaqueWidth||32)*scale,height:opaqueHeight?opaqueHeight*scale:height,scale,originX,originY,factor,look,referenceLook,referenceHeight,measurement:'native-sprite'};
}
function creatureShadowGeometry(position,species,id,smooth){
 if(position.fainted||id==='player'&&world.travelState()?.mode==='fly')return null;
 const [sx,sy]=screen(smooth.x,smooth.y,position.z),radius=Math.max(2,(creatureSizeGeometry(position,species,id)?.width||32)*.4);
 return{x:sx+16,y:sy+28,rx:radius,ry:Math.max(1,radius*4/13),alpha:.25};
}

function applyCreatureSize(position,species,id,x,y){const g=creatureSizeGeometry(position,species,id);if(g){ctx.translate(x+16,y+32);ctx.scale(g.scale,g.scale);ctx.translate(-x-g.originX,-y-g.originY);}return g;}
function creatureNameY(position,species,id,y){const g=creatureSizeGeometry(position,species,id);return position.fainted&&!g?.look&&!g?.fallback?y+22-(g?.width||32)/2-9:y+32-(g?.height||32)-9;}
const infoBeforeSize=renderPokemonInfo;renderPokemonInfo=function(){infoBeforeSize();$('infoStats').querySelector('h3').textContent=world.shinyPower?.(world.team[inspectedMember])?'Chỉ số theo kích thước, Nature và Shiny':'Chỉ số theo kích thước và Nature';const m=world.team[inspectedMember],s=world.catalog[m.key],info=world.pokemonSizeInfo(m,s);let line=$('infoSize');if(!line){line=document.createElement('p');line.id='infoSize';$('infoTypes').after(line);}const pct=n=>(Math.round(n*1000)/10)+'%';line.textContent=(info.heightMeters?(pokemonBodyAxis(s)==='length'?'Dài ':'Cao ')+info.heightMeters.toFixed(2)+' m · ':'')+'Kích thước '+pct(info.factor)+' · HP '+pct(info.hp)+' · Tốc độ '+pct(info.speed);line.title='100% là mức chuẩn; kích thước và HP 90–110%, tốc độ thay đổi ngược lại và nhân hệ số Nature. Số đo theo Pokédex. Kích thước không đổi khi tải lại hoặc tiến hóa; số đo cơ sở đổi theo loài. Hình trên bản đồ dùng kích thước sprite gốc của server, rồi nhân hệ số 90–110%.';};

const dexBeforeSize=dexDetail;dexDetail=function(key){dexBeforeSize(key);const species=world.catalog[key],size=D.pokemonSizes?.species[species?.id];if(size&&world.dexUnlocked(key)){const p=document.createElement('p');p.className='dexDimensions';p.textContent='Pokédex: '+size.heightMeters.toFixed(1)+' m · '+size.weightKg+' kg';$('dexDetail').querySelector('h2')?.after(p);}};
