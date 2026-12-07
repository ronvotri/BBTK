/* One cached palette sample per genuine Shiny outfit; inexpensive ground aura. */
const shinyAuraColors=new Map();
let shinyPaletteSampleAt=-1;
function shinyAuraColor(species){
 const look=species.sourceLook;if(shinyAuraColors.has(look))return shinyAuraColors.get(look);
 const m=D.content?.outfits?.[look],im=look&&nativeImage('outfits',look);
 // Do not sample more than one palette in a rendered game-clock step.
 if(!m||!im?.complete||!im.naturalWidth||shinyPaletteSampleAt===world.clock)return null;
 shinyPaletteSampleAt=world.clock;
 const c=document.createElement('canvas');c.width=16;c.height=16;
 const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;
 g.drawImage(im,0,Math.min(2,Math.floor(im.naturalHeight/m.h)-1)*m.h,m.w,m.h,0,0,16,16);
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
 const color=shinyAuraColor(species);if(!color)return;
 const geom=creatureSizeGeometry(position,species,id),r=Math.max(10,Math.min(34,(geom?.width||32)*.53)),cy=y+29,cx=x+16,phase=world.clock*.002+(position.id||0)*.7;
 ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;
 ctx.globalAlpha=.14;ctx.beginPath();ctx.ellipse(cx,cy,r+3,Math.max(4,r*.32)+2,0,0,Math.PI*2);ctx.fill();
 ctx.globalAlpha=.68;ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(cx,cy,r,Math.max(4,r*.32),0,0,Math.PI*2);ctx.stroke();
 for(let i=0;i<3;i++){const a=phase+i*Math.PI*2/3,px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r*.34-4;ctx.globalAlpha=.5+.25*Math.sin(a);ctx.fillRect(Math.round(px),Math.round(py),2,2);}
 ctx.restore();
}
