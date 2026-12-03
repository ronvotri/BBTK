/* Scale opaque actor art around its feet; never stretch axes or alter collision. */
function creatureSizeGeometry(position,species,id='player'){
 const data=D.pokemonSizes;if(!data)return null;
 const travel=id==='player'&&world.travelState(),member=id==='pet'||travel?world.team[world.active]:position,form=travel?(travel.mode==='bike'?null:world.form()):species;
 const size=form&&(data.species[form.id]||data.extraSpecies?.[form.id]),factor=form?world.pokemonSize(member):1;
 const look=world.sourceVisualOutfit?.(position)||form?.sourceLook||(id==='player'?world.trainerOutfit?.():null),native=look&&D.content?.outfits[look];
 let natural=data.trainerPixels,opaqueHeight=null,opaqueWidth=null,originX=16,originY=30;
 if(native){const b=data.nativeBounds[look]?.[position.dir??2];if(b){natural=b[3]-b[1];opaqueHeight=natural;opaqueWidth=b[2]-b[0];originX=32-native.w+(b[0]+b[2])/2;originY=32-native.h+b[3];}else natural=native.h;}
 else if(form){const rows=size?.idleBounds;if(rows){const dir=position.facing8??[4,2,0,6][position.dir??2],b=rows[Math.min(dir,rows.length-1)];natural=b[3]-b[1];opaqueWidth=b[2]-b[0];const meta=D.pkmsvvSprites?.[form.id]?.Idle;if(meta)originY=30-meta.ay+b[3];}else natural=D.pkmsvvSprites?.[form.id]?.Idle?.ay||32;}
 if(native&&form&&!travel){const baseLook=form.sourceLook||D.content?.monsterDefinitions?.[form.key]?.look?.type,base=data.nativeBounds[baseLook];if(base){const b=base[position.dir??2];natural=b[3]-b[1];}}
 const meters=size?size.heightMeters*factor+(travel?.mode!=='bike'&&travel?.outfit?.toString()? .6:0):data.trainerMeters;
 const height=data.trainerPixels*meters/data.trainerMeters,scale=height/Math.max(1,natural);
 return{width:(opaqueWidth||32)*scale,height:opaqueHeight?opaqueHeight*scale:height,scale,originX,originY,meters,factor,look};
}
function applyCreatureSize(position,species,id,x,y){const g=creatureSizeGeometry(position,species,id);if(g){ctx.translate(x+16,y+32);ctx.scale(g.scale,g.scale);ctx.translate(-x-g.originX,-y-g.originY);}return g;}
function creatureNameY(position,species,id,y){const g=creatureSizeGeometry(position,species,id);return position.fainted&&!g?.look?y+22-(g?.width||32)/2-9:y+32-(g?.height||32)-9;}
const infoBeforeSize=renderPokemonInfo;renderPokemonInfo=function(){infoBeforeSize();$('infoStats').querySelector('h3').textContent='Chỉ số theo kích thước';const m=world.team[inspectedMember],s=world.catalog[m.key],info=world.pokemonSizeInfo(m,s);let line=$('infoSize');if(!line){line=document.createElement('p');line.id='infoSize';$('infoTypes').after(line);}const pct=Math.round((info.factor-1)*1000)/10,signed=n=>(n>0?'+':'')+n+'%';line.textContent=(info.heightMeters?info.heightMeters.toFixed(2)+' m · ':'')+'Kích thước '+signed(pct)+' · HP '+signed(pct)+' · Tốc độ '+signed(-pct);line.title='Tỉ lệ so với Pokédex. Nhân vật cao1,7 m. Kích thước không đổi khi tải lại hoặc tiến hóa; chiều cao cơ sở đổi theo loài.';};

const dexBeforeSize=dexDetail;dexDetail=function(key){dexBeforeSize(key);const species=world.catalog[key],size=D.pokemonSizes?.species[species?.id];if(size&&world.dexUnlocked(key)){const p=document.createElement('p');p.className='dexDimensions';p.textContent='Pokédex: '+size.heightMeters.toFixed(1)+' m · '+size.weightKg+' kg';$('dexDetail').querySelector('h2')?.after(p);}};
