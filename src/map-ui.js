const mapColorCache=new Map(),mapScratch=document.createElement('canvas');mapScratch.width=mapScratch.height=4;
const mapScratchCtx=mapScratch.getContext('2d',{willReadFrequently:true}),mapBitmaps=new Map();let miniAt=0,mapScale=1,mapBuildToken=0,mapBounds=null;
const mapOverviewStats={started:0,cacheHits:0,cancelled:0,completed:0,errors:0,released:0,canvasResizes:0};
function mapColor(arts,walk=true){
 const artKey=arts.find(k=>D.images[k]?.ground)||arts[0];if(!artKey)return [30,43,55];if(mapColorCache.has(artKey))return mapColorCache.get(artKey);
 const m=D.images[artKey];if(!m||m.src)return walk?[94,128,76]:[77,87,98];
 mapScratchCtx.clearRect(0,0,4,4);mapScratchCtx.drawImage(atlases[m.atlas],m.x,m.y,m.w,m.h,0,0,4,4);const pixels=mapScratchCtx.getImageData(0,0,4,4).data;let r=0,g=0,b=0,n=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>100){r+=pixels[i];g+=pixels[i+1];b+=pixels[i+2];n++;}const color=n?[Math.round(r/n),Math.round(g/n),Math.round(b/n)]:[45,58,67];mapColorCache.set(artKey,color);return color;
}
function renderMiniMap(){
 world.revealMap();
 if(performance.now()<miniAt)return;miniAt=performance.now()+700;const c=$('miniMap'),g=c.getContext('2d'),p=world.player,step=2.5,radius=22;g.fillStyle='#142334';g.fillRect(0,0,c.width,c.height);
 for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){const tile=D.world.tileAt(p.x+dx,p.y+dy,p.z);if(!tile||!world.isMapExplored(p.x+dx,p.y+dy,p.z))continue;g.fillStyle='rgb('+mapColor(tile.art,tile.walk).join(',')+')';g.fillRect(56+dx*step,56+dy*step,step+.25,step+.25);}
 for(const npc of world.npcs)if(world.npcAvailable(npc)&&npc.z===p.z&&world.isMapExplored(npc.x,npc.y,npc.z)&&Math.max(Math.abs(npc.x-p.x),Math.abs(npc.y-p.y))<=radius){g.fillStyle='#f4d194';g.fillRect(55+(npc.x-p.x)*step,55+(npc.y-p.y)*step,3,3);}
 g.save();for(const npc of availableQuestMarkers())if(world.npcAvailable(npc)&&npc.z===p.z&&Math.max(Math.abs(npc.x-p.x),Math.abs(npc.y-p.y))<=radius)drawQuestMarker(g,56+(npc.x-p.x)*step,56+(npc.y-p.y)*step-5,12);g.restore();
 g.fillStyle='#8bf2ef';g.beginPath();g.moveTo(56,50);g.lineTo(52,60);g.lineTo(60,60);g.closePath();g.fill();const calendar=world.gameCalendar(),clockText=BBTKGameClock.text(world);$('miniFloor').textContent=clockText;$('miniFloor').title='Ngày '+calendar.day+' · '+BBTKCalendarDates.label(calendar.day)+' · '+clockText;const label=$('worldCalendarStatus');if(label){const text='Ngày '+calendar.day+' · '+clockText+' · '+BBTKCalendarDates.shortLabel(calendar.day);if(label.textContent!==text)label.textContent=text;}
}
let mapOffsetX=0,mapOffsetY=0,questMapPoint=null;const mapScene=document.createElement('canvas'),mapFog=document.createElement('canvas');
// A single selected species gets a static standing-sprite overlay. One decoded
// frame is shared by every visible spawn; no per-spawn images or animation loop.
let mapHabitatOverlay=null;
const mapLegend=$('worldMap').querySelector('.mapLegend'),defaultMapLegend=mapLegend.textContent;
function clearMapHabitat(){
 const old=mapHabitatOverlay;mapHabitatOverlay=null;
 if(old?.image){old.image.onload=old.image.onerror=null;old.image.removeAttribute('src');}
 if(old?.sprite){old.sprite.width=old.sprite.height=0;}
 const d=$('fullMap').dataset;delete d.habitatSpecies;delete d.habitatSpriteState;delete d.habitatMarkerCount;
 mapLegend.textContent=defaultMapLegend;
}
function habitatStandingSources(species){
 const candidates=[],look=species.sourceLook;
 const native=look&&D.nativeWorld?.outfits?.[look];
 if(native?.sheets?.[0]&&native.meta){
  const cell=BBTKNativeWorld.rect(native.meta,0,2);
  candidates.push({src:native.sheets[0],x:cell.sx,y:cell.sy,w:cell.w,h:cell.h,kind:'native-idle'});
 }
 const legacy=look&&D.content?.outfits?.[look];
 if(legacy?.src)candidates.push({src:legacy.src,x:0,y:2*legacy.h,w:legacy.w,h:legacy.h,kind:'legacy-idle'});
 const pmd=D.pkmsvvSprites?.[species.id]?.Idle;
 if(pmd?.src)candidates.push({src:pmd.src,x:0,y:0,w:pmd.w,h:pmd.h,kind:'pmd-idle'});
 const body=ordinaryPmdUiArt(species)?.normalBody?.src;
 if(body)candidates.push({src:body,x:0,y:0,kind:'normal-body'});
 return candidates;
}
function cropHabitatStanding(image,source){
 const w=source.w??image.naturalWidth,h=source.h??image.naturalHeight;
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>512||h>512||source.x<0||source.y<0||source.x+w>image.naturalWidth||source.y+h>image.naturalHeight)return null;
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;g.drawImage(image,source.x,source.y,w,h,0,0,w,h);
 const data=g.getImageData(0,0,w,h).data;let left=w,top=h,right=-1,bottom=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]){
  left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
 }
 if(right<left||bottom<top)return null;
 const out=document.createElement('canvas');out.width=right-left+1;out.height=bottom-top+1;
 const ctx=out.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(c,left,top,out.width,out.height,0,0,out.width,out.height);
 c.width=c.height=0;return out;
}
function beginMapHabitat(key){
 clearMapHabitat();
 const base=world.dexBaseKey(key),species=world.catalog[base],h=world.dexHabitat(key);
 if(!species||h.kind!=='wild'||!h.sites.length)return;
 const overlay={world,key:base,name:species.name,sites:h.sites,sprite:null,image:null,state:'loading',sourceKind:null};
 mapHabitatOverlay=overlay;
 const d=$('fullMap').dataset;d.habitatSpecies=base;d.habitatSpriteState='loading';d.habitatMarkerCount='0';
 mapLegend.textContent='Xanh: Bạn · Vàng: NPC · Sprite '+species.name+': điểm spawn đã khám phá (không phải vị trí quái đang sống).';
 const sources=habitatStandingSources(species),active=()=>mapHabitatOverlay===overlay&&world===overlay.world&&$('worldMap').open;
 const refresh=()=>{if(active()&&$('fullMap').dataset.viewFloor===$('mapFloor').value&&!$('mapStatus').dataset.loading)paintOverview();};
 function next(i){
  if(!active())return;
  if(i>=sources.length){overlay.state='unavailable';d.habitatSpriteState=overlay.state;refresh();return;}
  const source=sources[i],im=new Image();overlay.image=im;
  const done=()=>{im.onload=im.onerror=null;if(overlay.image===im)overlay.image=null;};
  im.onload=()=>{
   done();if(!active())return;
   let sprite=null;try{sprite=cropHabitatStanding(im,source);}catch{}
   if(!sprite){next(i+1);return;}
   overlay.sprite=sprite;overlay.sourceKind=source.kind;overlay.state='ready';d.habitatSpriteState='ready';refresh();
  };
  im.onerror=()=>{done();if(active())next(i+1);};
  im.src=source.src;
 }
 next(0);
}
function paintMapHabitat(g,floor){
 const overlay=mapHabitatOverlay,c=$('fullMap');
 if(!overlay||overlay.world!==world||!$('worldMap').open)return 0;
 const sites=overlay.sites.filter(p=>p.z===floor),im=overlay.sprite;let drawn=0;
 if(im?.width&&im?.height){
  const size=Math.max(12,Math.min(38,Math.round(10+mapScale*6))),scale=size/Math.max(im.width,im.height);
  const w=Math.max(1,Math.round(im.width*scale)),h=Math.max(1,Math.round(im.height*scale));
  // Selected tile is painted last; dense areas can be inspected by zooming in.
  const chosen=questMapPoint?.z===floor?questMapPoint:null,selected=p=>chosen&&p.x===chosen.x&&p.y===chosen.y;
  const draw=p=>{
   const x=mapOffsetX+(p.x+.5-mapBounds.x)*mapScale,y=mapOffsetY+(p.y+.5-mapBounds.y)*mapScale;
   const left=Math.round(x-w/2),top=Math.round(y-h);
   if(left+w<=0||left>=c.width||top+h<=0||top>=c.height)return;
   g.drawImage(im,left,top,w,h);drawn++;
  };
  g.save();g.globalAlpha=1;g.imageSmoothingEnabled=false;
  for(const p of sites)if(!selected(p))draw(p);
  if(chosen){const p=sites.find(selected);if(p)draw(p);}
  g.restore();
 }
 c.dataset.habitatMarkerCount=String(drawn);
 return sites.length;
}
function closeWorldMap(){
 clearMapHabitat();$('worldMap').close();questMapPoint=null;document.body.classList.remove('map-open');mapBuildToken++;
 delete $('mapStatus').dataset.loading;mapPointers.clear();mapPinch=0;syncOverlayPause();
}
function releaseOverview(base){if(base){base.width=base.height=0;mapOverviewStats.released++;}}
function rememberOverview(floor,base){
 mapBitmaps.delete(floor);mapBitmaps.set(floor,base);
 while(mapBitmaps.size>2){const key=mapBitmaps.keys().next().value,old=mapBitmaps.get(key);mapBitmaps.delete(key);if(![...mapBitmaps.values()].includes(old))releaseOverview(old);}
 return base;
}
function currentOverviewRequest(token,floor){return token===mapBuildToken&&$('worldMap').open&&Number($('mapFloor').value)===floor;}
async function buildOverview(floor){
 // Every requested view invalidates previous work, including a cache hit.
 const token=++mapBuildToken,status=$('mapStatus'),valid=()=>currentOverviewRequest(token,floor);
 if(mapBitmaps.has(floor)){mapOverviewStats.cacheHits++;return rememberOverview(floor,mapBitmaps.get(floor));}
 mapOverviewStats.started++;status.dataset.loading='true';status.textContent='Đang vẽ bản đồ · 0%';
 // Do not display old floor pixels under the new floor selector.
 const visible=$('fullMap');visible.getContext('2d').clearRect(0,0,visible.width,visible.height);
 delete visible.dataset.viewFloor;
 let base=null,retained=false;
 try{
  if(!valid())return null;
  const pack=D.world.pack,selected=Object.keys(pack.chunks).filter(k=>Number(k.split(',')[2])===floor);
  base=document.createElement('canvas');
  if(!selected.length){
   base.width=base.height=128;base.worldBounds={x:world.player.x-64,y:world.player.y-64,w:128,h:128};base.backgroundColor='#142334';base.emptyFloor=true;
  }else{
   const xs=selected.map(k=>Number(k.split(',')[0])),ys=selected.map(k=>Number(k.split(',')[1]));
   const bounds={x:Math.min(...xs)*32,y:Math.min(...ys)*32,w:(Math.max(...xs)-Math.min(...xs)+1)*32,h:(Math.max(...ys)-Math.min(...ys)+1)*32};
   base.width=bounds.w;base.height=bounds.h;base.worldBounds=bounds;
   const g=base.getContext('2d'),data=g.createImageData(base.width,base.height),pixels=data.data,colors=new Map(),colorCounts=new Map();
   for(let begin=0;begin<selected.length;begin+=16){
    if(!valid())return null;
    const group=selected.slice(begin,begin+16),rows=await Promise.all(group.map(k=>BBTKWorld.unzip(pack.chunks[k])));
    if(!valid())return null;
    rows.forEach((cells,j)=>{const [cx,cy]=group[j].split(',').map(Number);for(let i=0;i<cells.length;i+=2){const index=cells[i+1];if(!colors.has(index)){const [arts,flags]=pack.palette[index];colors.set(index,mapColor(arts,!!(flags&1)));}const color=colors.get(index),colorKey=color.join(',');colorCounts.set(colorKey,(colorCounts.get(colorKey)||0)+1);const x=cx*32+cells[i]%32-bounds.x,y=cy*32+Math.floor(cells[i]/32)-bounds.y,at=(y*base.width+x)*4;pixels[at]=color[0];pixels[at+1]=color[1];pixels[at+2]=color[2];pixels[at+3]=255;}});
    status.textContent='Đang vẽ bản đồ · '+Math.min(100,Math.round((begin+group.length)/selected.length*100))+'%';await new Promise(requestAnimationFrame);
   }
   // The final RAF is also a cancellation boundary. Never cache stale output.
   if(!valid())return null;
   g.putImageData(data,0,0);base.backgroundColor=floor===7&&colorCounts.size?'rgb('+[...colorCounts.entries()].sort((a,b)=>b[1]-a[1])[0][0]+')':'#142330';
  }
  if(!valid())return null;
  rememberOverview(floor,base);retained=true;mapOverviewStats.completed++;return base;
 }catch(error){
  if(valid()){mapOverviewStats.errors++;delete status.dataset.loading;status.textContent='Không đọc được tầng này. Chọn lại tầng để thử lại.';}
  return null;
 }finally{
  if(!retained){if(!valid())mapOverviewStats.cancelled++;releaseOverview(base);}
 }
}
function fitOverview(){const base=mapBitmaps.get(Number($('mapFloor').value));if(!base)return;const box=$('mapViewport'),b=base.worldBounds,left=Math.min(b.x,world.player.x-8),top=Math.min(b.y,world.player.y-8),w=Math.max(b.x+base.width,world.player.x+8)-left,h=Math.max(b.y+base.height,world.player.y+8)-top;mapScale=Math.min(box.clientWidth/w,box.clientHeight/h)*.94;mapOffsetX=(box.clientWidth-w*mapScale)/2+(b.x-left)*mapScale;mapOffsetY=(box.clientHeight-h*mapScale)/2+(b.y-top)*mapScale;paintOverview();}
function paintMapPlaceNames(g,floor){
 const c=$('fullMap'),cr=c.getBoundingClientRect(),obstacles=[...$('worldMap').querySelectorAll('button,select,#mapWeatherStatus')].map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height).map(r=>({x:r.left-cr.left,y:r.top-cr.top,w:r.width,h:r.height}));
 const overlap=(a,b)=>a.x<b.x+b.w+4&&a.x+a.w+4>b.x&&a.y<b.y+b.h+4&&a.y+a.h+4>b.y;
 const placed=[];g.save();g.font='600 13px "Segoe UI"';g.textAlign='center';g.textBaseline='middle';g.globalAlpha=.70;
 for(const place of world.discoveredMapPlaces(floor)){const p={...place,text:storyName(place.text)};const x=mapOffsetX+(p.x-mapBounds.x)*mapScale,y=mapOffsetY+(p.y-mapBounds.y)*mapScale,isTown=p.kind!=='service',w=isTown?Math.ceil(g.measureText(p.text).width)+4:18,h=18;if(x<0||x>c.width||y<0||y>c.height)continue;let box=null;for(const dy of (isTown?[-24,12,-44]:[-9,13,-31])){const candidate={x:Math.round(x-w/2),y:Math.round(y+dy),w,h};if(candidate.x<4||candidate.y<4||candidate.x+w>c.width-4||candidate.y+h>c.height-4||obstacles.some(r=>overlap(candidate,r))||placed.some(r=>overlap(candidate,r)))continue;box=candidate;break;}if(!box)continue;
  if(isTown){g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=3;g.lineJoin='round';g.strokeText(p.text,box.x+w/2,box.y+h/2);g.fillStyle='#254638';g.fillText(p.text,box.x+w/2,box.y+h/2);}
  else {const cx=box.x+w/2,cy=box.y+h/2;g.beginPath();if(p.icon==='heal'){g.moveTo(cx-5,cy);g.lineTo(cx+5,cy);g.moveTo(cx,cy-5);g.lineTo(cx,cy+5);}else{g.rect(cx-6,cy-3,12,9);g.moveTo(cx-3,cy-3);g.lineTo(cx-3,cy-6);g.lineTo(cx+3,cy-6);g.lineTo(cx+3,cy-3);g.moveTo(cx-6,cy);g.lineTo(cx+6,cy);g.moveTo(cx,cy-1);g.lineTo(cx,cy+2);}g.lineJoin='round';g.lineCap='round';g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=4.5;g.stroke();g.strokeStyle=p.icon==='heal'?'#b54d65':'#386467';g.lineWidth=1.8;g.stroke();}
  placed.push({...box,id:p.id,text:p.text,kind:p.kind,icon:p.icon||null});if(placed.length>=24)break;
 }

 g.restore();return placed;
}
function paintOverview(){
 const floor=Number($('mapFloor').value),base=mapBitmaps.get(floor);if(!base)return;mapBounds=base.worldBounds;
 const c=$('fullMap'),box=$('mapViewport');const resize=target=>{if(target.width!==box.clientWidth||target.height!==box.clientHeight){target.width=box.clientWidth;target.height=box.clientHeight;mapOverviewStats.canvasResizes++;}};resize(c);resize(mapScene);resize(mapFog);const scene=mapScene.getContext('2d');scene.globalCompositeOperation='source-over';scene.imageSmoothingEnabled=false;scene.fillStyle=base.backgroundColor;scene.fillRect(0,0,c.width,c.height);scene.drawImage(base,mapOffsetX,mapOffsetY,base.width*mapScale,base.height*mapScale);const mask=mapFog.getContext('2d');mask.clearRect(0,0,mapFog.width,mapFog.height);mask.fillStyle='#fff';for(const area of world.exploredMapChunks(floor)){for(let row=0;row<16;row++)for(let col=0;col<16;col++){const i=row*16+col;if(!(area.bits[i>>3]&(1<<(i%8))))continue;const x=mapOffsetX+(area.x+col-mapBounds.x)*mapScale,y=mapOffsetY+(area.y+row-mapBounds.y)*mapScale;mask.fillRect(Math.floor(x),Math.floor(y),Math.ceil(x+mapScale)-Math.floor(x),Math.ceil(y+mapScale)-Math.floor(y));}}scene.globalCompositeOperation='destination-in';scene.drawImage(mapFog,0,0);scene.globalCompositeOperation='source-over';const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.clearRect(0,0,c.width,c.height);g.globalAlpha=.60;g.drawImage(mapScene,0,0);g.globalAlpha=1;delete $('mapStatus').dataset.loading;
 const dot=(x,y,color,r=3)=>{g.fillStyle=color;g.strokeStyle='#162d3c';g.lineWidth=1.5;g.beginPath();g.arc(mapOffsetX+(x-mapBounds.x)*mapScale,mapOffsetY+(y-mapBounds.y)*mapScale,r,0,Math.PI*2);g.fill();g.stroke();};
 for(const npc of world.npcs)if(world.npcAvailable(npc)&&npc.z===floor&&world.isMapExplored(npc.x,npc.y,npc.z))dot(npc.x,npc.y,'#f4d194',2.5);
 paintMapPlaceNames(g,floor);
 // Quest givers are intentionally visible through map fog and all floors.
 g.save();for(const npc of availableQuestMarkers()){const x=mapOffsetX+(npc.x+.5-mapBounds.x)*mapScale,y=mapOffsetY+(npc.y+.5-mapBounds.y)*mapScale;if(x>=8&&y>=8&&x<=c.width-8&&y<=c.height-8)drawQuestMarker(g,x,y,16);}g.restore();
 const objective=questMapPoint?.z===floor?questMapPoint:null;
 const habitat=mapHabitatOverlay?.world===world?mapHabitatOverlay:null;
 if(objective&&!habitat)dot(objective.x+.5,objective.y+.5,'#ffd06c',6);
 dot(world.player.x,world.player.y,'#7df7f0',5);
 const habitatSites=habitat?paintMapHabitat(g,floor):0;
 c.dataset.playerFloor=world.player.z;c.dataset.viewFloor=floor;
 $('mapStatus').textContent=BBTKGameClock.floorLabel(floor)+' · '+(habitat?'Nơi xuất hiện · '+habitat.name+' · '+habitatSites+' điểm đã khám phá'+(objective?' · '+objective.x+', '+objective.y:'')+(habitat.state==='loading'?' · Đang tải sprite':habitat.state==='unavailable'?' · Chưa có sprite đứng':''):objective?objective.name+' · '+objective.x+', '+objective.y:'Vị trí của bạn: '+world.player.x+', '+world.player.y+' · '+BBTKGameClock.floorLabel(world.player.z));
}
function focusPlayer(base,zoomOut=false){if(zoomOut)mapScale=Math.max(1.5,Math.min(6,$('mapViewport').clientWidth/320));mapOffsetX=$('mapViewport').clientWidth/2-(world.player.x-base.worldBounds.x)*mapScale;mapOffsetY=$('mapViewport').clientHeight/2-(world.player.y-base.worldBounds.y)*mapScale;paintOverview();}
async function showMapFloor(){
 const floor=Number($('mapFloor').value),pending=buildOverview(floor),token=mapBuildToken,base=await pending;
 if(!base||!currentOverviewRequest(token,floor))return;
 if(questMapPoint?.z===floor){
  const view=$('mapViewport');mapScale=Math.max(1.5,Math.min(6,view.clientWidth/320));
  mapOffsetX=view.clientWidth/2-(questMapPoint.x+.5-base.worldBounds.x)*mapScale;
  mapOffsetY=view.clientHeight/2-(questMapPoint.y+.5-base.worldBounds.y)*mapScale;
  paintOverview();
 }else if(floor===world.player.z)focusPlayer(base,true);
 else fitOverview();
}
function zoomOverview(factor,x=$('fullMap').width/2,y=$('fullMap').height/2){const next=Math.max(.05,Math.min(8,mapScale*factor)),ratio=next/mapScale;mapOffsetX=x+(mapOffsetX-x)*ratio;mapOffsetY=y+(mapOffsetY-y)*ratio;mapScale=next;paintOverview();}
function openWorldMap(point=null,habitatKey=null){if(typeof habitatKey==='string'){point=world.dexHabitatPoint(habitatKey,point);if(!point)return false;}clearMapHabitat();world.revealMap();closeBag();closeMobileMenu();if($('dex').open)closeDex();if($('npcDialog').open)closeNpc();armedBallSlot=null;questMapPoint=point;$('mapFloor').value=String(point?.z??(world.storyState().underwater?world.player.z:7));document.body.classList.add('map-open');$('worldMap').showModal();if(typeof habitatKey==='string')beginMapHabitat(habitatKey);syncOverlayPause();if(typeof renderMapWeather==='function')renderMapWeather();showMapFloor();}
for(let z=0;z<16;z++){const option=document.createElement('option');option.value=z;option.textContent=BBTKGameClock.floorLabel(z);$('mapFloor').append(option);}
$('worldMap').addEventListener('close',()=>{if(!$('worldMap').open)clearMapHabitat();});$('miniMapButton').onclick=()=>openWorldMap();$('closeMap').onclick=closeWorldMap;$('worldMap').addEventListener('cancel',e=>{e.preventDefault();closeWorldMap();});$('mapFloor').onchange=()=>showMapFloor();
$('mapZoomIn').onclick=()=>zoomOverview(1.5);$('mapZoomOut').onclick=()=>zoomOverview(1/1.5);$('mapFit').onclick=fitOverview;
$('mapCenter').onclick=async()=>{const floor=world.player.z;$('mapFloor').value=String(floor);const pending=buildOverview(floor),token=mapBuildToken,base=await pending;if(!base||!currentOverviewRequest(token,floor))return;focusPlayer(base,true);};
const mapPointers=new Map();let mapPinch=0;
$('fullMap').addEventListener('pointerdown',e=>{e.preventDefault();$('fullMap').setPointerCapture(e.pointerId);mapPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});mapPinch=0;});
$('fullMap').addEventListener('pointermove',e=>{const prev=mapPointers.get(e.pointerId);if(!prev)return;mapPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(mapPointers.size===1){mapOffsetX+=e.clientX-prev.x;mapOffsetY+=e.clientY-prev.y;paintOverview();}else{const [a,b]=[...mapPointers.values()],distance=Math.hypot(a.x-b.x,a.y-b.y),r=$('fullMap').getBoundingClientRect();if(mapPinch)zoomOverview(distance/mapPinch,(a.x+b.x)/2-r.x,(a.y+b.y)/2-r.y);mapPinch=distance;}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('fullMap').addEventListener(event,e=>{mapPointers.delete(e.pointerId);mapPinch=0;});
$('fullMap').addEventListener('wheel',e=>{e.preventDefault();const r=$('fullMap').getBoundingClientRect();zoomOverview(e.deltaY<0?1.15:1/1.15,e.clientX-r.x,e.clientY-r.y);},{passive:false});
window.addEventListener('resize',()=>{if($('worldMap').open){const base=mapBitmaps.get(Number($('mapFloor').value));if(base&&Number($('mapFloor').value)===world.player.z)focusPlayer(base);else fitOverview();}});
// Day remains visible in Settings even when optional lighting is disabled.
const worldCalendarStatus=document.createElement('p');worldCalendarStatus.id='worldCalendarStatus';worldCalendarStatus.className='muted';worldCalendarStatus.textContent='Ngày '+world.gameCalendar().day+' · '+BBTKGameClock.text(world)+' · '+BBTKCalendarDates.shortLabel(world.gameCalendar().day);document.querySelector('[data-panel="settings"]').prepend(worldCalendarStatus);
const mapHUD=renderCompactHUD;renderCompactHUD=function(){mapHUD();renderMiniMap();};
