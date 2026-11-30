const mapColorCache=new Map(),mapScratch=document.createElement('canvas');mapScratch.width=mapScratch.height=4;
const mapScratchCtx=mapScratch.getContext('2d',{willReadFrequently:true}),mapBitmaps=new Map();let miniAt=0,mapScale=1,mapBuildToken=0,mapBounds=null;
function mapColor(arts,walk=true){
 const artKey=arts.find(k=>D.images[k]?.ground)||arts[0];if(!artKey)return [30,43,55];if(mapColorCache.has(artKey))return mapColorCache.get(artKey);
 const m=D.images[artKey];if(!m||m.src)return walk?[94,128,76]:[77,87,98];
 mapScratchCtx.clearRect(0,0,4,4);mapScratchCtx.drawImage(atlases[m.atlas],m.x,m.y,m.w,m.h,0,0,4,4);const pixels=mapScratchCtx.getImageData(0,0,4,4).data;let r=0,g=0,b=0,n=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>100){r+=pixels[i];g+=pixels[i+1];b+=pixels[i+2];n++;}const color=n?[Math.round(r/n),Math.round(g/n),Math.round(b/n)]:[45,58,67];mapColorCache.set(artKey,color);return color;
}
function renderMiniMap(){
 if(performance.now()<miniAt)return;miniAt=performance.now()+700;const c=$('miniMap'),g=c.getContext('2d'),p=world.player,step=2.5,radius=22;g.fillStyle='#142334';g.fillRect(0,0,c.width,c.height);
 for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){const tile=D.tiles[BBTKCore.key(p.x+dx,p.y+dy,p.z)];if(!tile)continue;g.fillStyle='rgb('+mapColor(tile.art,tile.walk).join(',')+')';g.fillRect(56+dx*step,56+dy*step,step+.25,step+.25);}
 for(const npc of world.npcs)if(npc.z===p.z&&Math.max(Math.abs(npc.x-p.x),Math.abs(npc.y-p.y))<=radius){g.fillStyle='#f4d194';g.fillRect(55+(npc.x-p.x)*step,55+(npc.y-p.y)*step,3,3);}
 g.fillStyle='#8bf2ef';g.beginPath();g.moveTo(56,50);g.lineTo(52,60);g.lineTo(60,60);g.closePath();g.fill();$('miniFloor').textContent='Tầng '+p.z;
}
function closeWorldMap(){$('worldMap').close();mapBuildToken++;syncOverlayPause();}
async function buildOverview(floor){
 if(mapBitmaps.has(floor))return mapBitmaps.get(floor);
 const token=++mapBuildToken,pack=D.world.pack,keys=Object.keys(pack.chunks),xs=keys.map(k=>Number(k.split(',')[0])),ys=keys.map(k=>Number(k.split(',')[1]));
 mapBounds={x:Math.min(...xs)*32,y:Math.min(...ys)*32,w:(Math.max(...xs)-Math.min(...xs)+1)*32,h:(Math.max(...ys)-Math.min(...ys)+1)*32};
 const base=document.createElement('canvas');base.width=mapBounds.w;base.height=mapBounds.h;const g=base.getContext('2d'),data=g.createImageData(base.width,base.height),pixels=data.data;for(let i=0;i<pixels.length;i+=4){pixels[i]=20;pixels[i+1]=35;pixels[i+2]=48;pixels[i+3]=255;}
 const selected=keys.filter(k=>Number(k.split(',')[2])===floor),colors=new Map();
 for(let begin=0;begin<selected.length;begin+=16){
  if(token!==mapBuildToken||!$('worldMap').open)return null;
  const group=selected.slice(begin,begin+16),rows=await Promise.all(group.map(k=>BBTKWorld.unzip(pack.chunks[k])));
  rows.forEach((cells,j)=>{const [cx,cy]=group[j].split(',').map(Number);for(let i=0;i<cells.length;i+=2){const index=cells[i+1];if(!colors.has(index)){const [arts,flags]=pack.palette[index];colors.set(index,mapColor(arts,!!(flags&1)));}const color=colors.get(index),x=cx*32+cells[i]%32-mapBounds.x,y=cy*32+Math.floor(cells[i]/32)-mapBounds.y,at=(y*base.width+x)*4;pixels[at]=color[0];pixels[at+1]=color[1];pixels[at+2]=color[2];}});
  $('mapStatus').textContent='Đang vẽ bản đồ · '+Math.min(100,Math.round((begin+group.length)/Math.max(1,selected.length)*100))+'%';await new Promise(requestAnimationFrame);
 }
 g.putImageData(data,0,0);mapBitmaps.set(floor,base);while(mapBitmaps.size>2)mapBitmaps.delete(mapBitmaps.keys().next().value);return base;
}
function paintOverview(center=false){
 const floor=Number($('mapFloor').value),base=mapBitmaps.get(floor);if(!base)return;
 const c=$('fullMap');c.width=base.width;c.height=base.height;c.style.width=base.width*mapScale+'px';c.style.height=base.height*mapScale+'px';const g=c.getContext('2d');g.drawImage(base,0,0);
 const dot=(x,y,color,r=3)=>{g.fillStyle=color;g.beginPath();g.arc(x-mapBounds.x,y-mapBounds.y,r/mapScale,0,Math.PI*2);g.fill();};for(const npc of world.npcs)if(npc.z===floor)dot(npc.x,npc.y,'#f4d194',2);if(world.player.z===floor)dot(world.player.x,world.player.y,'#7df7f0',4);
 $('mapStatus').textContent='Tầng '+floor+' · '+(world.player.z===floor?'Vị trí của bạn: '+world.player.x+', '+world.player.y:'Bạn đang ở tầng '+world.player.z);
 if(center&&world.player.z===floor){const box=$('mapViewport');box.scrollLeft=(world.player.x-mapBounds.x)*mapScale-box.clientWidth/2;box.scrollTop=(world.player.y-mapBounds.y)*mapScale-box.clientHeight/2;}
}
async function showMapFloor(center=true){const base=await buildOverview(Number($('mapFloor').value));if(base&&$('worldMap').open){if(center)mapScale=Math.max(.35,Math.min(1,$('mapViewport').clientWidth/base.width));paintOverview(center);}}
function openWorldMap(){closeMobileMenu();if($('dex').open)closeDex();if($('npcDialog').open)closeNpc();$('mapFloor').value=String(world.player.z);$('worldMap').showModal();syncOverlayPause();showMapFloor();}
for(let z=0;z<16;z++){const option=document.createElement('option');option.value=z;option.textContent='Tầng '+z;$('mapFloor').append(option);}
$('miniMapButton').onclick=openWorldMap;$('closeMap').onclick=closeWorldMap;$('worldMap').addEventListener('cancel',e=>{e.preventDefault();closeWorldMap();});$('mapFloor').onchange=()=>showMapFloor();
$('mapZoomIn').onclick=()=>{mapScale=Math.min(4,mapScale*1.5);paintOverview(true);};$('mapZoomOut').onclick=()=>{mapScale=Math.max(.25,mapScale/1.5);paintOverview(true);};$('mapCenter').onclick=()=>{$('mapFloor').value=String(world.player.z);showMapFloor();};
const mapHUD=renderCompactHUD;renderCompactHUD=function(){mapHUD();renderMiniMap();};
