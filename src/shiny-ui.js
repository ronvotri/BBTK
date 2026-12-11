/* Dedicated external Shiny art uses original eight-direction sheets.
 * Never pass fallback forms through the ordinary-species PMD cache. */
const shinyFallbackImages=new Map();
let shinyFallbackDecodedBudget=0;
function shinyFallbackArt(species){return species?.shinyFallbackKey?D.content?.shinyFallback?.byBase?.[species.shinyFallbackKey]:null;}
function shinyPmdArt(species){return species?.shinyPmdKey?D.content?.shinyPmd?.byBase?.[species.shinyPmdKey]:null;}
function shinyPmdImage(species,name){return shinySheetImage(shinyPmdArt(species),name,'pmd');}
function shinyFallbackImage(species,name){return shinySheetImage(shinyFallbackArt(species),name,'archive-fallback');}
function shinySheetImage(item,name,variant){
 const meta=item?.animations?.[name];if(!meta)return null;
 const key=variant+':'+item.key+':'+name;
 if(shinyFallbackImages.has(key)){const record=shinyFallbackImages.get(key);shinyFallbackImages.delete(key);shinyFallbackImages.set(key,record);return record.im;}
 const im=new Image(),bytes=meta.w*meta.n*meta.h*meta.r*4,record={im,bytes};
 shinyFallbackImages.set(key,record);shinyFallbackDecodedBudget+=bytes;
 im.onerror=()=>{if(shinyFallbackImages.get(key)===record){shinyFallbackImages.delete(key);shinyFallbackDecodedBudget-=bytes;}};
 im.src=meta.src;
 while(shinyFallbackImages.size>32||shinyFallbackDecodedBudget>24*1024*1024&&shinyFallbackImages.size>1){
  const [old,r]=shinyFallbackImages.entries().next().value;if(old===key)break;shinyFallbackImages.delete(old);shinyFallbackDecodedBudget-=r.bytes;r.im.onerror=null;
 }
 return im;
}
function shinyFallbackRow(position){return ((Number(position.facing8??[4,2,0,6][position.dir??2])||0)%8+8)%8;}
function shinyFallbackPose(species,position,moving,clock){
 const item=shinyFallbackArt(species);if(!item)return null;
 const visual=BBTKMotion.actorAnimation(position,moving,clock),name=visual.name==='Shoot'?'Attack':visual.name;
 const meta=item.animations[name]||item.animations.Idle,row=shinyFallbackRow(position);
 const frame=position.fainted?meta.n-1:BBTKMotion.frameAt(meta,visual.age,visual.loop);
 return {name:meta===item.animations[name]?name:'Idle',meta,row,frame,anchor:meta.anchors[row][frame],bounds:meta.bounds[row][frame]};
}
function drawShinyFallbackCreature(species,x,y,position,moving){
 let p=shinyFallbackPose(species,position,moving,world.clock);if(!p)return false;
 let im=shinyFallbackImage(species,p.name);
 if((!im?.complete||!im.naturalWidth)&&p.name!=='Idle'){
  const meta=shinyFallbackArt(species).animations.Idle,row=p.row,frame=0;
  p={name:'Idle',meta,row,frame,anchor:meta.anchors[row][frame],bounds:meta.bounds[row][frame]};im=shinyFallbackImage(species,'Idle');
 }
 if(!im?.complete||!im.naturalWidth)return false;
 const {meta,row,frame,anchor}=p;
 ctx.save();if(position.fainted)ctx.globalAlpha*=.86;
 ctx.drawImage(im,frame*meta.w,row*meta.h,meta.w,meta.h,x+16-anchor[0],y+30-anchor[1],meta.w,meta.h);ctx.restore();return true;
}
function shinyFallbackGeometry(position,species,referenceLook,reference,factor){
 const item=shinyFallbackArt(species),meta=item?.animations.Idle;if(!meta)return null;
 const row=shinyFallbackRow(position),b=meta.bounds[row][0],a=meta.anchors[row][0],height=b[3]-b[1],width=b[2]-b[0],referenceHeight=reference?reference[3]-reference[1]:height,scale=referenceHeight*factor/Math.max(1,height);
 return {width:width*scale,height:height*scale,scale,originX:16+(b[0]+b[2])/2-a[0],originY:30+b[3]-a[1],factor,look:null,fallback:true,referenceLook,referenceHeight,measurement:'shiny-original-frame-offsets'};
}
function shinyFallbackWalkPortrait(species,age){
 const item=shinyFallbackArt(species);if(!item)return null;
 const meta=item.animations.Walk,row=0,frame=BBTKMotion.frameAt(meta,age,true),im=shinyFallbackImage(species,'Walk');
 if(!im?.complete||!im.naturalWidth)return null;
 const key='shiny-pmd:'+item.key+':'+frame;if(ownedWalkFrames.has(key))return {url:ownedWalkFrames.get(key),frame,key};
 const b=item.animations.Idle.bounds[0][0],idleAnchor=item.animations.Idle.anchors[0][0],anchor=meta.anchors[row][frame],scale=Math.min(1.8,54/(b[3]-b[1]),58/(b[2]-b[0]));
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 g.drawImage(im,frame*meta.w,row*meta.h,meta.w,meta.h,32-((b[0]+b[2])/2-idleAnchor[0]+anchor[0])*scale,60-(b[3]-idleAnchor[1]+anchor[1])*scale,meta.w*scale,meta.h*scale);
 const url=c.toDataURL();ownedWalkFrames.set(key,url);while(ownedWalkFrames.size>48)ownedWalkFrames.delete(ownedWalkFrames.keys().next().value);return {url,frame,key};
}
/* One cached palette sample per genuine Shiny outfit. Variant keys remain unchanged; only display names and visual aura change. */
function pokemonDisplayName(species){return species?.shiny?(world.catalog[species.dexBase]?.name||String(species.name).replace(/^Shiny[ _-]+/i,'')):species?.name||'';}
const shinyAuraColors=new Map();
let shinyPaletteSampleAt=-1;
function shinyAuraColor(species){
 const current=shinyPmdArt(species),external=current||shinyFallbackArt(species),look=external?(current?'pmd:':'fallback:')+external.key:species.sourceLook;if(shinyAuraColors.has(look))return shinyAuraColors.get(look);
 const m=external?external.animations.Idle:D.content?.outfits?.[look],im=current?shinyPmdImage(species,'Idle'):external?shinyFallbackImage(species,'Idle'):look&&nativeImage('outfits',look);
 // Do not sample more than one palette in a rendered game-clock step.
 if(!m||!im?.complete||!im.naturalWidth||shinyPaletteSampleAt===world.clock)return null;
 shinyPaletteSampleAt=world.clock;
 const c=document.createElement('canvas');c.width=16;c.height=16;
 const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;
 g.drawImage(im,0,external?0:Math.min(2,Math.floor(im.naturalHeight/m.h)-1)*m.h,m.w,m.h,0,0,16,16);
 const pixels=g.getImageData(0,0,16,16).data,buckets=new Map();let neutral=[180,180,180],neutralWeight=-1;
 for(let i=0;i<pixels.length;i+=4){const [r,bg,b,a]=pixels.subarray(i,i+4);if(a<180)continue;const lo=Math.min(r,bg,b),hi=Math.max(r,bg,b),chroma=hi-lo;
  if(hi>neutralWeight){neutralWeight=hi;neutral=[r,bg,b];}
  if(chroma<20||hi<35)continue;
  const k=[r,bg,b].map(v=>v>>5).join(','),v=buckets.get(k)||{score:0,colors:[0,0,0],count:0};
  v.score+=chroma;v.colors[0]+=r;v.colors[1]+=bg;v.colors[2]+=b;v.count++;buckets.set(k,v);
 }
 const best=[...buckets.values()].sort((a,b)=>b.score-a.score)[0];
 let color=best?best.colors.map(v=>Math.round(v/best.count)):neutral;
 // Preserve hue; lift dark colors for visibility on a dark map.
 color=color.map(v=>Math.round(v*.76+55));
 const css='rgb('+color.join(',')+')';shinyAuraColors.set(look,css);return css;
}
function drawShinyAura(position,species,id,x,y){
 const color=shinyAuraColor(species)||'#ffe7a3',geom=creatureSizeGeometry(position,species,id);
 const rx=Math.max(9,Math.min(44,(geom?.width||32)*.52+4)),height=Math.max(15,Math.min(90,geom?.height||32)),cx=x+16,cy=y+30-height*.55;
 const seed=String(id).split('').reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,0),phase=world.clock*.0018+(seed%31)*.23;
 ctx.save();
 // Four small points around the actual body. No ellipse, ground ring,
 // blur, shader, per-frame palette read or heavy particle system.
 for(let i=0;i<4;i++){const a=phase*.62+i*Math.PI/2,px=Math.round(cx+Math.cos(a)*rx),py=Math.round(cy+Math.sin(a)*height*.42),pulse=(Math.sin(phase*2.3+i*2.17)+1)/2;if(pulse<.28)continue;const r=pulse>.75?3:2;ctx.globalAlpha=.35+pulse*.5;ctx.fillStyle=i%2?color:'#fff6c9';ctx.beginPath();ctx.moveTo(px,py-r);ctx.lineTo(px+1,py-1);ctx.lineTo(px+r,py);ctx.lineTo(px+1,py+1);ctx.lineTo(px,py+r);ctx.lineTo(px-1,py+1);ctx.lineTo(px-r,py);ctx.lineTo(px-1,py-1);ctx.closePath();ctx.fill();}
 ctx.restore();
}
