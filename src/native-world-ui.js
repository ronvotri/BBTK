/* Decode visible original sheets only; keep frame crops isolated to prevent atlas seams. */
const nativeWorldSheets=new BBTKNativeWorld.Cache(64,16*1024*1024),nativeWorldCells=new BBTKNativeWorld.Cache(192,8*1024*1024),nativeWorldFailures=new Set();
nativeWorldSheets.onDelete=im=>{im.onload=im.onerror=null;im.src='';};
nativeWorldCells.onDelete=c=>{c.width=c.height=0;};
function worldNativeSheet(kind,id,entry,layer){
 const key=kind+':'+id+':'+layer,cached=nativeWorldSheets.get(key);if(cached)return cached;if(nativeWorldFailures.has(key))return null;
 const im=new Image(),m=entry.meta;nativeWorldSheets.set(key,im,m.sheet[0]*m.sheet[1]*4);
 im.onerror=()=>{nativeWorldSheets.delete(key);nativeWorldFailures.add(key);if(nativeWorldFailures.size>64)nativeWorldFailures.delete(nativeWorldFailures.values().next().value);};im.src=entry.sheets[layer];return im;
}
function worldNativeCell(kind,id,entry,cell){
 const key=[kind,id,cell.frame,cell.x,cell.y,cell.z].join(':'),cached=nativeWorldCells.get(key);if(cached)return cached;
 // Outfits retain the source base layer. Color masks are never drawn as visible artwork.
 const layers=kind==='outfits'?1:entry.sheets.length,images=[];
 for(let i=0;i<layers;i++){const im=worldNativeSheet(kind,id,entry,i);if(!im?.complete||!im.naturalWidth)return null;images.push(im);}
 const c=document.createElement('canvas');c.width=cell.w;c.height=cell.h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 for(const im of images)g.drawImage(im,cell.sx,cell.sy,cell.w,cell.h,0,0,cell.w,cell.h);
 nativeWorldCells.set(key,c,cell.w*cell.h*4);return c;
}
function drawAnimatedWorldArt(key,x,y,tileX=0,tileY=0,tileZ=world.player.z){
 const d=BBTKNativeWorld.art(D,key,world.clock,tileX,tileY,tileZ);if(!d)return false;
 const im=worldNativeCell('items',d.id,d.entry,d.cell);if(!im)return false;
 const original=key.startsWith('native:')?D.content?.images[d.serverId]:D.images[key],m=d.entry.meta,[dx,dy]=m.displacement;
 ctx.save();ctx.setTransform(1,0,0,1,0,0);const left=(x+32-m.w-dx)*zoom,top=(y+32-m.h-dy)*zoom,a=Math.round(left),b=Math.round(top),w=Math.round(left+m.w*zoom)-a,h=Math.round(top+m.h*zoom)-b;
 ctx.drawImage(im,a,b,w+(original?.ground?1:0),h+(original?.ground?1:0));ctx.restore();return true;
}
const previousNativeCreature=drawNativeCreature;
drawNativeCreature=function(look,x,y,position,moving){
 const entry=D.nativeWorld?.outfits[look];let im,m,frame;
 if(entry){m=entry.meta;frame=BBTKNativeWorld.creatureFrame(D,look,m.frames,position,moving,world.clock);im=worldNativeCell('outfits',look,entry,BBTKNativeWorld.rect(m,frame,position.dir??2));if(!im)return previousNativeCreature(look,x,y,position,moving);}
 else{m=D.content?.outfits[look];if(!m)return false;im=nativeImage('outfits',look);if(!im?.complete||!im.naturalWidth)return false;frame=BBTKNativeWorld.creatureFrame(D,look,m.n,position,moving,world.clock);}
 // Preserve the established actor anchor; item displacement is applied separately above.
 if(entry)ctx.drawImage(im,x+32-m.w,y+32-m.h,m.w,m.h);
 else ctx.drawImage(im,frame*m.w,(position.dir??2)*m.h,m.w,m.h,x+32-m.w,y+32-m.h,m.w,m.h);
 return true;
};
function drawSourceProjectiles(){
 for(const e of world._sourceProjectiles||[]){
  if(world.clock<e.born||world.clock>=e.until||e.to.z!==world.player.z||!world.timedMoveValid(e.context))continue;
  const entry=D.nativeWorld?.projectiles[e.id];if(!entry)continue;
  const t=(world.clock-e.born)/(e.until-e.born),[x,y]=screen(e.from.x+(e.to.x-e.from.x)*t,e.from.y+(e.to.y-e.from.y)*t,e.from.z),m=entry.meta,[dx,dy]=m.displacement;
  if(!renderEffectVisible('projectile',e.id,x,y,e.from.z,m.w,m.h,dx,dy))continue;
  const [px,py]=BBTKProjectiles.pattern(e.from,e.to),cell=BBTKNativeWorld.rect(m,0,px,py),im=worldNativeCell('projectiles',String(e.id),entry,cell);if(!im)continue;
  ctx.drawImage(im,x+32-m.w-dx,y+32-m.h-dy,m.w,m.h);lightingAt('projectile',e.id,x,y,e.from.z);
 }
}
const nativeProjectilesAfterEffects=drawCaptureEffects;drawCaptureEffects=function(){nativeProjectilesAfterEffects();drawSourceProjectiles();};
