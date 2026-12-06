/* Dialogue portraits use the same native masks as the actual map NPC, not the
 * untinted legacy PNG. Standing frame0, direction2/south is the existing portrait pose. */
const npcPortraitCache=new Map();let npcPortraitToken=0,npcPortraitState=null;
function npcPortraitSource(npc){
 const look=world.npcOutfitAction?.(npc)?.look||npc.look,appearance=D.npcActions?.entries[look]||D.appearance?.entries[look],native=D.nativeWorld?.outfits[look];
 const policy=D.nativeWorld?.policy?.npcs[npc.name]?.look,ids=BBTKAppearance.colors(Object.fromEntries(BBTKAppearance.parts.map(p=>[p,Number(policy?.[p])||0])));
 if(npc.markUniform)ids[1]=npc.markUniform;
 return {look,appearance,native,ids,key:[npc.id,look,...ids].join(':')};
}
async function renderNpcPortrait(npc){
 const image=$('npcPortrait'),source=npcPortraitSource(npc),requestWorld=world;
 if(npcPortraitState?.world===world&&npcPortraitState.key===source.key)return;
 const token=++npcPortraitToken;npcPortraitState={world,key:source.key};image.src=npc.src;image.alt=npc.name;image.dataset.sourceLook=String(source.look);image.dataset.nativePortrait='loading';
 const current=()=>npcPortraitToken===token&&world===requestWorld&&activeNpc===npc.id&&$('npcDialog').open;
 if(!source.appearance&&source.look===npc.look||source.appearance&&!source.ids.some(Boolean)&&source.look===npc.look){if(current())image.dataset.nativePortrait='original';return;}
 try{
  const cacheKey=[source.look,...source.ids].join(':');let url=npcPortraitCache.get(cacheKey);
  if(!url){
   let cell;
   if(source.appearance){await Promise.all(source.appearance.sheets.slice(0,2).map((_,layer)=>worldNativeSheet('appearance',source.look,source.appearance,layer).decode()));cell=appearanceCell(source.look,0,2,source.ids);}
   else if(source.native){await worldNativeSheet('outfits',source.look,source.native,0).decode();cell=worldNativeCell('outfits',source.look,source.native,BBTKNativeWorld.rect(source.native.meta,0,2));}
   if(!cell)throw Error('No native portrait cell');url=cell.toDataURL();npcPortraitCache.set(cacheKey,url);while(npcPortraitCache.size>64)npcPortraitCache.delete(npcPortraitCache.keys().next().value);
  }
  if(current()){image.src=url;image.dataset.nativePortrait='ready';}
 }catch{if(current())image.dataset.nativePortrait='fallback';}
}
const npcPortraitOpen=openNpc;openNpc=function(id){const ok=npcPortraitOpen(id);if(ok&&$('npcDialog').open){npcPortraitState=null;const npc=world.npcs.find(n=>n.id===activeNpc);if(npc)renderNpcPortrait(npc);}return ok;};
const npcPortraitUI=renderUI;renderUI=function(){npcPortraitUI();if($('npcDialog').open){const npc=world.npcs.find(n=>n.id===activeNpc);if(npc)renderNpcPortrait(npc);}};
$('npcDialog').addEventListener('close',()=>{if(!$('npcDialog').open){npcPortraitToken++;npcPortraitState=null;}});
