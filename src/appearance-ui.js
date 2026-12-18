// A fixed shuffle of outfit palettes. No save fields or gameplay RNG.
const parallelUniforms=new Map([
 ['Eltie',[47,66,31,95]],['Lance',[113,113,31,95]],['Bruno',[96,96,114,114]],
 ['Agatha',[70,71,31,95]],['Lorelei',[86,48,106,105]],['Captain Jimmy',[125,106,114,95]],
 ['Athena',[92,73,31,114]],['Nicholas',[101,62,115,114]],['Aaron',[89,68,126,95]],
 ['Giant',[116,59,114,95]],['Anthony',[79,60,116,95]],['Kiyo',[103,64,122,95]],
 ['Chuck Norris',[115,40,116,114]]
]);
function npcUniform(npc,ids){
 const colors=parallelUniforms.get(npc.name);
 if(colors&&[159,160,171].includes(npc.look))return [...colors];
 if(npc.markUniform)ids[1]=npc.markUniform;
 return ids;
}
/* Source base/mask compositing, using the existing bounded native caches. */
function appearanceCell(look,frame,dir,ids){
 const entry=(D.npcActions?.entries[look]||D.appearance?.entries[look]);if(!entry)return null;
 const m=entry.meta,cell=BBTKNativeWorld.rect(m,frame,dir),key=['appearance',look,cell.frame,cell.x,ids.join(',')].join(':');
 const cached=nativeWorldCells.get(key);if(cached)return cached;
 const base=worldNativeSheet('appearance',look,entry,0),mask=entry.sheets[1]?worldNativeSheet('appearance',look,entry,1):null;
 if(!base?.complete||!base.naturalWidth||entry.sheets[1]&&(!mask?.complete||!mask.naturalWidth))return null;
 const c=document.createElement('canvas');c.width=m.w;c.height=m.h;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;g.drawImage(base,cell.sx,cell.sy,m.w,m.h,0,0,m.w,m.h);
 if(mask&&ids.some(Boolean)){const original=g.getImageData(0,0,m.w,m.h);g.clearRect(0,0,m.w,m.h);g.drawImage(mask,cell.sx,cell.sy,m.w,m.h,0,0,m.w,m.h);const channels=g.getImageData(0,0,m.w,m.h);BBTKAppearance.tint(original.data,channels.data,ids);g.putImageData(original,0,0);}
 nativeWorldCells.set(key,c,m.w*m.h*4);return c;
}
const appearancePreviousCreature=drawNativeCreature;
drawNativeCreature=function(look,x,y,position,moving){
 const entry=(D.npcActions?.entries[look]||D.appearance?.entries[look]);if(!entry)return appearancePreviousCreature(look,x,y,position,moving);
 let ids=[0,0,0,0];
 if(position===world.player){ids=world.outfitColors();if(world.travelState()?.mode==='bike')ids=ids.map(()=>ids[0]);}
 else{const policy=D.nativeWorld?.policy?.npcs[position.name]?.look;if(policy)ids=BBTKAppearance.colors(Object.fromEntries(BBTKAppearance.parts.map(p=>[p,Number(policy[p])||0])));}
 if(position!==world.player)ids=npcUniform(position,ids);
 const m=entry.meta,frame=BBTKNativeWorld.creatureFrame(D,look,m.frames,position,moving,world.clock),cell=appearanceCell(look,frame,position.dir??2,ids);
 if(!cell)return appearancePreviousCreature(look,x,y,position,moving);ctx.drawImage(cell,x+32-m.w,y+32-m.h,m.w,m.h);return true;
};
const appearanceEditor=document.createElement('section');appearanceEditor.id='appearanceEditor';appearanceEditor.innerHTML='<canvas id="appearancePreview" width="96" height="96" aria-label="Màu trang phục đang mặc"></canvas><div class="appearanceControls"><div id="appearanceParts" role="group" aria-label="Lớp màu trang phục"></div><div id="appearancePalette" role="group" aria-label="Bảng màu trang phục"></div><button id="appearanceReset">Màu gốc</button><p id="appearanceHint" role="status"></p></div>';
$('wardrobeGrid').before(appearanceEditor);
const appearanceChoices=document.createElement('details'),appearanceChoiceLabel=document.createElement('summary');appearanceChoices.id='appearanceChoices';appearanceChoiceLabel.textContent='Bảng màu';$('appearancePalette').before(appearanceChoices);appearanceChoices.append(appearanceChoiceLabel,$('appearancePalette'));
let appearancePart='head',appearancePreviewToken=0;
const appearanceLabels={head:'Tóc / đầu',body:'Áo',legs:'Quần',feet:'Giày'};
for(const part of BBTKAppearance.parts){const b=document.createElement('button');b.textContent=appearanceLabels[part];b.dataset.part=part;b.onclick=()=>{appearancePart=part;appearanceChoices.open=true;renderAppearanceEditor();};$('appearanceParts').append(b);}
for(let id=0;id<133;id++){const b=document.createElement('button');b.dataset.color=id;b.setAttribute('aria-label','Màu '+(id+1));b.title='Màu '+(id+1);b.style.backgroundColor='rgb('+BBTKAppearance.color(id).join(',')+')';b.onclick=()=>{if(world.setOutfitColor(appearancePart,id)){save();renderAppearanceEditor();}};$('appearancePalette').append(b);}
function renderAppearanceEditor(){
 const ids=world.outfitColors(),look=world.trainerOutfit(),entry=(D.npcActions?.entries[look]||D.appearance?.entries[look]),token=++appearancePreviewToken;
 for(const b of $('appearanceParts').children)b.setAttribute('aria-pressed',String(b.dataset.part===appearancePart));
 for(const b of $('appearancePalette').children){b.disabled=!!world.travelState()||!!world.gymBattle||entry?.meta.layers<2;b.setAttribute('aria-pressed',String(Number(b.dataset.color)===ids[BBTKAppearance.parts.indexOf(appearancePart)]));}
 $('appearanceHint').textContent=entry?.meta.layers>1?'Màu được lưu cho nhân vật.':'Mẫu này không có lớp đổi màu trong sprite gốc.';
 $('appearanceReset').disabled=!!world.travelState()||!!world.gymBattle;
 const preview=$('appearancePreview'),g=preview.getContext('2d');g.clearRect(0,0,96,96);g.imageSmoothingEnabled=false;
 if(!entry)return;
 const paint=()=>{if(token!==appearancePreviewToken)return;const cell=appearanceCell(look,0,2,ids);if(!cell)return;const scale=Math.min(2,80/cell.width,80/cell.height);g.clearRect(0,0,96,96);g.drawImage(cell,48-cell.width*scale/2,90-cell.height*scale,cell.width*scale,cell.height*scale);};
 paint();for(let i=0;i<entry.sheets.length;i++){const im=worldNativeSheet('appearance',look,entry,i);if(im&&!im.complete)im.addEventListener('load',paint,{once:true});}
}
$('appearanceReset').onclick=()=>{if(world.travelState()||world.gymBattle)return;for(const p of BBTKAppearance.parts)world.setOutfitColor(p,0);save();renderAppearanceEditor();};
const appearancePreviousWardrobe=renderWardrobe;renderWardrobe=function(){appearancePreviousWardrobe();renderAppearanceEditor();};
