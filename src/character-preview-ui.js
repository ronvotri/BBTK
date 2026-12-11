/* Per-profile native wardrobe preview; no profile/save mutation or borrowed active colors. */
function characterAvatar(profile){
 const canvas=document.createElement('canvas');canvas.width=64;canvas.height=76;canvas.className='characterAvatar';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Nhân vật '+characterName(profile.save));canvas.dataset.previewReady='false';
 const fallback=world.resolveTrainerSex(profile.save.story)===1?159:160,look=Number(profile.save.story?.outfit)||fallback,ids=BBTKAppearance.colors(profile.save.story?.appearance);
 async function paint(id){try{let cell,m;const appearance=D.npcActions?.entries[id]||D.appearance?.entries[id],native=D.nativeWorld?.outfits[id],entry=appearance||native;
  if(entry){m=entry.meta;const kind=appearance?'appearance':'outfits';await Promise.all(entry.sheets.slice(0,appearance?2:1).map((_,layer)=>worldNativeSheet(kind,id,entry,layer).decode()));cell=appearance?appearanceCell(id,0,2,ids):worldNativeCell('outfits',id,entry,BBTKNativeWorld.rect(m,0,2));}
  else{m=D.content?.outfits[id];if(!m)throw Error('Missing outfit');const im=nativeImage('outfits',id);await im.decode();cell=document.createElement('canvas');cell.width=m.w;cell.height=m.h;cell.getContext('2d').drawImage(im,0,2*m.h,m.w,m.h,0,0,m.w,m.h);}
  if(!cell)throw Error('Missing preview cell');if(!canvas.isConnected)return;const b=D.pokemonSizes?.nativeBounds[id]?.[2]||[0,0,m.w,m.h],scale=Math.min(2,52/(b[2]-b[0]),64/(b[3]-b[1])),g=canvas.getContext('2d');g.clearRect(0,0,64,76);g.imageSmoothingEnabled=false;g.fillStyle='rgba(25,55,38,.15)';g.beginPath();g.ellipse(32,69,16,4,0,0,Math.PI*2);g.fill();g.drawImage(cell,32-(b[0]+b[2])*scale/2,68-b[3]*scale,m.w*scale,m.h*scale);canvas.dataset.sourceLook=id;canvas.dataset.previewReady='true';
 }catch{if(id!==fallback)return paint(fallback);canvas.dataset.previewFailed='true';}}
 paint(look);return canvas;
}
