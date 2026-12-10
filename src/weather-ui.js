/* Lightweight screen-space weather, clipped conservatively to exposed map
 * tiles. Simulation clock drives both the forecast and visual movement. */
const weatherPreferenceKey='bbtk-weather-visuals-v1';
let weatherVisuals=true;try{weatherVisuals=localStorage.getItem(weatherPreferenceKey)!=='off';}catch{}
let weatherFrame=null,weatherText='',weatherMask={world:null,tick:-1,cells:new Map()};
const weatherReduced=matchMedia('(prefers-reduced-motion: reduce)');
const weatherStats={frames:0,particles:0,roofChecks:0,active:false,kind:'clear'};
const weatherSeeds=Array.from({length:120},(_,i)=>[BBTKWeather.hash(i+701)/4294967296,BBTKWeather.hash(i+1701)/4294967296,BBTKWeather.hash(i+2701)/4294967296]);
// Separate weather/time and map buttons, no nested interactive elements.
const miniMapCluster=document.createElement('div');miniMapCluster.id='miniMapCluster';
const originalMapButton=$('miniMapButton');originalMapButton.before(miniMapCluster);miniMapCluster.append(originalMapButton);
const weatherInfoButton=document.createElement('button');weatherInfoButton.id='weatherInfoButton';weatherInfoButton.type='button';weatherInfoButton.setAttribute('aria-haspopup','dialog');
const weatherBadge=document.createElement('span');weatherBadge.id='weatherBadge';weatherBadge.setAttribute('aria-hidden','true');
const dayPhaseBadge=document.createElement('span');dayPhaseBadge.id='dayPhaseBadge';dayPhaseBadge.setAttribute('aria-hidden','true');
weatherInfoButton.append(weatherBadge,dayPhaseBadge,$('miniFloor'));miniMapCluster.append(weatherInfoButton);
const weatherInfoDialog=document.createElement('dialog');weatherInfoDialog.id='weatherInfoDialog';weatherInfoDialog.setAttribute('aria-labelledby','weatherInfoTitle');
weatherInfoDialog.innerHTML='<header class="weatherInfoHead"><h2 id="weatherInfoTitle">Thời tiết</h2><button type="button" id="closeWeatherInfo" aria-label="Đóng thông tin thời tiết">×</button></header><p id="weatherInfoNow"></p><div id="weatherInfoTable"></div><p id="weatherInfoNeutral" hidden></p>';
document.body.append(weatherInfoDialog);
const mapWeatherStatus=document.createElement('button');mapWeatherStatus.type='button';mapWeatherStatus.id='mapWeatherStatus';mapWeatherStatus.setAttribute('aria-haspopup','dialog');mapWeatherStatus.setAttribute('aria-label','Xem tăng giảm sát thương theo thời tiết và giờ');$('worldMap').append(mapWeatherStatus);
const weatherTypeNames=Object.freeze({grass:'Cỏ',fire:'Lửa',water:'Nước',electric:'Điện',ghost:'Ma',dark:'Bóng tối',ice:'Băng',flying:'Bay',psychic:'Siêu linh',ground:'Đất',steel:'Thép',bug:'Bọ'});
const weatherPhaseNames=Object.freeze({day:'Ban ngày',night:'Ban đêm',sunrise:'Bình minh',sunset:'Hoàng hôn'});
const weatherPhaseIcons=Object.freeze({day:'☀',night:'☾',sunrise:'🌅',sunset:'🌇'});
const weatherPercent=n=>{const v=Math.round(n*100);return v===0?'0%':(v>0?'+':'−')+Math.abs(v)+'%';};
function weatherRows(s,context){
 if(!context.active)return [];
 return BBTKWeather.battleTypes.map(type=>({type,label:weatherTypeNames[type]||type,...BBTKWeather.damageBreakdown(s,type)})).filter(r=>[r.weather,r.time,r.total].some(v=>Math.round(v*100)!==0));
}
function weatherName(s){return s.previous!==s.type&&s.mix<1?BBTKWeather.labels[s.previous]+' → '+BBTKWeather.labels[s.type]:BBTKWeather.labels[s.type];}
function renderWeatherInfo(s=BBTKWeather.resolve(world)){
 const context=BBTKWeather.combatContext(world,s),rows=weatherRows(s,context).filter(r=>Math.round(r.total*100)!==0),phase=BBTKWeather.phaseAt(s.minute);
 $('weatherInfoNow').textContent=BBTKWeather.icons[s.type]+' '+weatherName(s)+' · '+weatherPhaseIcons[phase]+' '+weatherPhaseNames[phase]+' · '+BBTKGameClock.formatMinute(s.minute);
 const body=$('weatherInfoTable');body.replaceChildren();
 for(const [positive,label]of [[true,'Tăng'],[false,'Giảm']]){
  const list=rows.filter(r=>positive?r.total>0:r.total<0);if(!list.length)continue;
  const line=document.createElement('div');line.className='weatherChange '+(positive?'weatherBuff':'weatherNerf');
  const title=document.createElement('b');title.textContent=label;line.append(title);
  for(const r of list){const cell=document.createElement('span');cell.dataset.type=r.type;cell.dataset.component='total';cell.dataset.value=String(Math.round(r.total*100));cell.textContent=r.label+' '+weatherPercent(r.total);line.append(cell);}
  body.append(line);
 }
 const neutral=$('weatherInfoNeutral');neutral.textContent='Bình thường';
 body.hidden=!rows.length;neutral.hidden=!!rows.length;
}
function closeWeatherInfo(){if(weatherInfoDialog.open)weatherInfoDialog.close();syncOverlayPause();if($('worldMap').open)mapWeatherStatus.focus({preventScroll:true});}
function sizeWeatherInfo(){const h=Math.min(window.innerHeight,window.visualViewport?.height||window.innerHeight);weatherInfoDialog.style.setProperty('--weather-info-max-height',Math.floor(h*.45)+'px');}
function openWeatherInfo(fromMap=false){if(weatherInfoDialog.open)return;if(fromMap!==true||!$('worldMap').open)closeOwnedWindows();sizeWeatherInfo();renderWeatherInfo();weatherInfoDialog.showModal();syncOverlayPause();$('closeWeatherInfo').focus({preventScroll:true});}
window.addEventListener('resize',()=>{if(weatherInfoDialog.open)sizeWeatherInfo();});
window.visualViewport?.addEventListener('resize',()=>{if(weatherInfoDialog.open)sizeWeatherInfo();});
weatherInfoButton.onclick=()=>openWeatherInfo();mapWeatherStatus.onclick=()=>openWeatherInfo(true);$('closeWeatherInfo').onclick=closeWeatherInfo;
weatherInfoDialog.addEventListener('cancel',e=>{e.preventDefault();closeWeatherInfo();});
let weatherHudSignature='';
const weatherStatus=document.createElement('p');weatherStatus.id='weatherStatus';weatherStatus.className='muted';
const weatherCombatStatus=document.createElement('p');weatherCombatStatus.id='weatherCombatStatus';weatherCombatStatus.className='muted';
const weatherToggle=document.createElement('button');weatherToggle.id='weatherToggle';weatherToggle.type='button';
const weatherSetting=document.createElement('div');weatherSetting.className='settingsField';weatherSetting.append(weatherStatus,weatherCombatStatus,weatherToggle);
$('settingsLight').append(weatherSetting);
function syncWeatherToggle(){weatherToggle.setAttribute('aria-pressed',String(weatherVisuals));weatherToggle.textContent=weatherVisuals?'Tắt hiệu ứng thời tiết':'Bật hiệu ứng thời tiết';}
weatherToggle.onclick=()=>{weatherVisuals=!weatherVisuals;try{localStorage.setItem(weatherPreferenceKey,weatherVisuals?'on':'off');}catch{}syncWeatherToggle();};
syncWeatherToggle();
function renderMapWeather(s=BBTKWeather.resolve(world)){const phase=BBTKWeather.phaseAt(s.minute),text=BBTKWeather.icons[s.type]+' '+BBTKWeather.labels[s.type]+' · '+weatherPhaseIcons[phase]+' '+BBTKGameClock.formatMinute(s.minute);if(mapWeatherStatus.textContent!==text)mapWeatherStatus.textContent=text;}
function weatherBegin(){
 weatherFrame=BBTKWeather.resolve(world);
 const s=weatherFrame,phase=BBTKWeather.phaseAt(s.minute),context=BBTKWeather.combatContext(world,s),text=weatherName(s)+' · '+weatherPhaseNames[phase]+' · '+context.reason;if($('worldMap').open)renderMapWeather(s);
 const icon=BBTKWeather.icons[s.mix<.5?s.previous:s.type];if(weatherBadge.textContent!==icon)weatherBadge.textContent=icon;
 if(weatherText!==text){weatherText=text;dayPhaseBadge.textContent=weatherPhaseIcons[phase];weatherInfoButton.title=text;weatherInfoButton.setAttribute('aria-label','Xem thời tiết và thời điểm: '+text);weatherStatus.textContent=text;}
 weatherBadge.hidden=false;dayPhaseBadge.hidden=false;
 const sig=[Math.floor(s.minute),s.day,s.type,s.previous,s.profile,context.active,context.reason].join('|');
 if(sig!==weatherHudSignature){weatherHudSignature=sig;const changes=weatherRows(s,context).filter(r=>Math.round(r.total*100)!==0).map(r=>r.label+' '+weatherPercent(r.total));weatherCombatStatus.textContent='Sát thương môi trường: '+(changes.join(' · ')||'Bình thường');if(weatherInfoDialog.open)renderWeatherInfo(s);}
 weatherStats.kind=s.type;weatherStats.active=false;weatherStats.particles=0;
}
function weatherTileOpen(sx,sy){
 const x=Math.floor((sx/zoom-centerX)/32+viewPlayer.x),y=Math.floor((sy/zoom-centerY)/32+viewPlayer.y),key=x+','+y;
 const tick=Math.floor(world.clock/250),p=world.player,position=p.x+','+p.y+','+p.z,loaded=world.data.world?.loaded?.size;
 if(weatherMask.world!==world||weatherMask.tick!==tick||weatherMask.position!==position||weatherMask.loaded!==loaded)weatherMask={world,tick,position,loaded,cells:new Map()};
 const cells=weatherMask.cells;
 if(cells.has(key))return cells.get(key);
 const open=BBTKWeather.exposedTile(world,x,y,p.z);weatherStats.roofChecks++;if(cells.size<512)cells.set(key,open);return open;
}
function drawWeather(){
 const s=weatherFrame;if(!weatherVisuals||!(s?.exposed||s?.covered)||!width||!height)return;
 // A known roof shelters the player, not the visible uncovered terrain.
 // Only rain persists through this transition; fog/snow retain prior rules.
 const a=s.amounts,rain=a.rain+a.storm,snow=s.exposed?a.snow:0,fog=s.exposed?a.fog:0;
 if(rain+snow+fog<.001)return;
 weatherStats.active=s.exposed;weatherStats.frames++;
 const mobile=document.body.classList.contains('touch-layout')||document.body.classList.contains('square-ui'),reduced=weatherReduced.matches;
 const limit=reduced?24:mobile?64:120,seconds=reduced?0:world.clock/1000;
 ctx.save();try{
  ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';
  // A gentle veil only when the player is outside; particles require open
  // loaded ground at both endpoints. No fullscreen white lightning flash.
  if(fog>.001){ctx.globalAlpha=fog*.12;ctx.fillStyle='#d8e5e8';ctx.fillRect(0,0,width,height);}
  if(rain>.001){
   const n=Math.min(limit,Math.ceil(limit*(.55*rain+.45*a.storm)));
   ctx.globalAlpha=Math.min(.65,rain*.42+a.storm*.16);ctx.strokeStyle='#c6dff1';ctx.lineWidth=1.25;ctx.beginPath();
   for(let i=0;i<n;i++){
    const [u,v,k]=weatherSeeds[i],speed=270+k*140,x=((u*width-seconds*(65+k*30))%width+width)%width,y=(v*height+seconds*speed)%height,len=(10+12*k)*(1+a.storm*.3),dx=len*.28;
    if(!weatherTileOpen(x,y)||!weatherTileOpen(x-dx,y+len))continue;
    ctx.moveTo(x,y);ctx.lineTo(x-dx,y+len);weatherStats.particles++;
   }ctx.stroke();
  }
  if(snow>.001){
   const n=Math.min(limit,Math.ceil(limit*.75*snow));
   ctx.globalAlpha=.78*snow;ctx.fillStyle='#f5fbff';ctx.beginPath();
   for(let i=0;i<n;i++){
    const [u,v,k]=weatherSeeds[i],x=(u*width+Math.sin(seconds*.8+k*8)*16+width)%width,y=(v*height+seconds*(18+k*28))%height;
    if(!weatherTileOpen(x,y))continue;ctx.moveTo(x+1.4,y);ctx.arc(x,y,.7+k*1.4,0,Math.PI*2);weatherStats.particles++;
   }ctx.fill();
  }
  // Occasional, low-alpha local lightning glyph. Not a strobe or damage event.
  const stormAge=seconds%17,boltX=width*(.2+weatherSeeds[BBTKWeather.hash(Math.floor(seconds/17))%120][0]*.6),boltY=height*.12;
  if(!reduced&&a.storm>.5&&stormAge<.55&&weatherTileOpen(boltX,boltY)&&weatherTileOpen(boltX-8,boltY+35)){
   ctx.globalAlpha=.32*a.storm*Math.sin(Math.PI*stormAge/.55);ctx.strokeStyle='#e0ebff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(boltX,boltY);ctx.lineTo(boltX-9,boltY+15);ctx.lineTo(boltX+2,boltY+15);ctx.lineTo(boltX-8,boltY+35);ctx.stroke();
  }
 }finally{ctx.restore();}
 weatherStats.active=weatherStats.active||weatherStats.particles>0;
}
globalThis.BBTKWeatherView=Object.freeze({stats:()=>({...weatherStats,enabled:weatherVisuals,exposed:!!weatherFrame?.exposed,profile:weatherFrame?.profile||'temperate'}),sample:()=>weatherFrame?{...weatherFrame,amounts:{...weatherFrame.amounts}}:null});
