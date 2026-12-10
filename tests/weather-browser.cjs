'use strict';
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!$('characterDialog')?.open);
 const report=await p.evaluate(()=>{
  const check=(v,m)=>{if(!v)throw Error(m);},W=BBTKWeather,map=D.world,oldTile=map.tileAt,oldCalendar=world.gameCalendar,oldTerrain=world.terrainAt,oldClock=world.clock,oldPosition={...world.player},oldPaused=paused;
  const saveBefore=JSON.stringify(world.save()),results=[];
  // Isolate weather rendering from unrelated terrain fixtures. All production
  // draw, lighting and UI hooks remain in use; only calendar/exposure input is forced.
  paused=true;
  let roof=false;map.tileAt=(x,y,z)=>z===7?oldTile.call(map,x,y,z)||{walk:true,art:[]}:z===6&&(roof===true||(roof==='player'&&x===world.player.x&&y===world.player.y))?{}:null;
  const cx=Math.floor(world.player.x/32),cy=Math.floor(world.player.y/32),entries=[];
  for(let y=cy-1;y<=cy+1;y++)for(let x=cx-1;x<=cx+1;x++)for(let z=0;z<=7;z++){const k=x+','+y+','+z;entries.push([k,Object.hasOwn(map.pack.chunks,k),map.pack.chunks[k],map.loaded.has(k),map.loaded.get(k)]);if(!map.pack.chunks[k])map.pack.chunks[k]='weather-fixture';if(!map.loaded.has(k))map.loaded.set(k,new Map());}
  const set=(kind,profile='temperate')=>{let slot=0;while(W.forecast(slot,profile)!==kind)slot++;const minute=slot%4*360+60;world.gameCalendar=()=>({day:Math.floor(slot/4)+1,minute,dayMs:minute*2500,phase:'day'});world.terrainAt=()=>profile==='snow'?['snow']:[];};
  try{
   world.player.z=7;
   for(const [kind,profile]of [['clear','temperate'],['cloudy','temperate'],['rain','temperate'],['storm','temperate'],['fog','temperate'],['snow','snow']]){
    set(kind,profile);world.clock+=300;weatherBegin();drawWeather();const s=BBTKWeatherView.stats();check(s.kind===kind&&s.exposed,'weather '+kind);check($('weatherBadge').textContent===W.icons[kind]&&!$('weatherBadge').hidden,'badge '+kind);check($('dayPhaseBadge').textContent.length>0,'time icon '+kind);check(s.particles<=128,'particle cap');if(kind==='rain'||kind==='storm'||kind==='snow')check(s.particles>0,'no particles '+kind);results.push(s);
   }
   set('rain');roof='player';world.clock+=300;weatherBegin();drawWeather();check(!BBTKWeatherView.stats().exposed&&BBTKWeatherView.stats().particles>0,'visible outdoor rain remains under a local roof');check(BBTKAudioScenes.mix(world,'day').gain===.3,'covered rain attenuation');check(!W.exposedTile(world,world.player.x,world.player.y),'covered player stays dry');
   roof=true;world.clock+=300;weatherBegin();drawWeather();check(!BBTKWeatherView.stats().active&&!BBTKWeatherView.stats().exposed&&!$('weatherBadge').hidden,'fully covered viewport has no particles but status remains available');roof=false;world.player.z=8;weatherBegin();drawWeather();check(!BBTKWeatherView.stats().active,'cave stop');world.player.z=7;
   const at=(kind,slotOfDay)=>{let slot=slotOfDay;while(W.forecast(slot)!==kind)slot+=4;const minute=slotOfDay*360+60;world.gameCalendar=()=>({day:Math.floor(slot/4)+1,minute,dayMs:minute*2500});};
   const oldSafe=world.safe;world.safe=()=>false;
   try{at('storm',2);weatherBegin();openWeatherInfo();check($('weatherInfoDialog').open&&!$('worldMap').open&&paused,'weather dialog independent of map');check($('weatherInfoTable').querySelector('[data-type=electric][data-component=total]').dataset.value==='15','storm electric +15 shown');closeWeatherInfo();
    at('fog',0);weatherBegin();openWeatherInfo();check($('weatherInfoTable').querySelector('[data-type=ghost][data-component=total]').dataset.value==='25','fog/night ghost cap shown');check($('weatherInfoNow').textContent.includes('Ban đêm'),'night label shown');closeWeatherInfo();
    roof=true;weatherBegin();openWeatherInfo();check($('weatherInfoTable').hidden&&!$('weatherInfoNeutral').hidden,'covered status neutral');closeWeatherInfo();roof=false;
   }finally{world.safe=oldSafe;paused=true;}
   weatherBegin();$('weatherToggle').click();drawWeather();check(!BBTKWeatherView.stats().enabled&&!BBTKWeatherView.stats().active,'toggle off');check(localStorage.getItem('bbtk-weather-visuals-v1')==='off','preference');$('weatherToggle').click();check(BBTKWeatherView.stats().enabled,'toggle on');
  }finally{map.tileAt=oldTile;world.gameCalendar=oldCalendar;world.terrainAt=oldTerrain;world.clock=oldClock;Object.assign(world.player,oldPosition);paused=oldPaused;for(const [k,exists,value,had,entry]of entries){if(exists)map.pack.chunks[k]=value;else delete map.pack.chunks[k];if(had)map.loaded.set(k,entry);else map.loaded.delete(k);}}
  check(JSON.stringify(world.save())===saveBefore,'Weather changed save');return results;
 });
 for(const [w,h]of [[390,844],[640,640],[320,320],[844,390],[1737,864]]){
  await p.setViewportSize({width:w,height:h});await p.waitForTimeout(250);
  const ok=await p.evaluate(()=>{const b=$('weatherInfoButton'),m=$('miniMapButton'),r=b.getBoundingClientRect(),s=m.getBoundingClientRect(),at=(x,y)=>document.elementFromPoint(x,y);return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&b.contains(at(r.x+r.width/2,r.y+r.height/2))&&m.contains(at(s.x+s.width/2,s.y+s.height/2))&&(r.bottom<=s.top+.5||r.top>=s.bottom-.5||r.right<=s.left+.5||r.left>=s.right-.5);});assert(ok,'Both status and map remain independently hittable '+w+'x'+h);
  await p.locator('#weatherInfoButton').tap();assert(await p.locator('#weatherInfoDialog').isVisible());const small=await p.locator('#weatherInfoDialog').boundingBox();const sizing=await p.evaluate(()=>{const el=$('weatherInfoDialog'),css=getComputedStyle(el);return {innerHeight,visibleHeight:visualViewport?.height,maxHeight:css.maxHeight,minHeight:css.minHeight,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight,overflowY:css.overflowY};});assert(small.width<=252&&small.height<=h*.45+2&&small.x>=0&&small.y>=0&&small.x+small.width<=w+1&&small.y+small.height<=h+1,'Compact weather box '+JSON.stringify({small,sizing,viewport:[w,h]}));assert.equal(sizing.minHeight,'0px','Generic game dialog minimum must not inflate weather');assert(['auto','scroll'].includes(sizing.overflowY),'Long weather details can scroll');assert(!(await p.locator('#worldMap').isVisible()));await p.locator('#closeWeatherInfo').tap();assert(!(await p.locator('#weatherInfoDialog').isVisible()));
 }
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(250);await p.locator('#weatherInfoButton').tap();await p.setViewportSize({width:320,height:320});await p.waitForTimeout(250);const rotated=await p.locator('#weatherInfoDialog').boundingBox();assert(rotated.height<=146&&rotated.x>=0&&rotated.y>=0&&rotated.x+rotated.width<=321&&rotated.y+rotated.height<=321,'Open dialog reflows after resize '+JSON.stringify(rotated));await p.setViewportSize({width:390,height:844});await p.waitForTimeout(250);await p.screenshot({path:'test-results/weather-info-dialog.png'});await p.locator('#closeWeatherInfo').tap();
 await p.screenshot({path:'test-results/weather-hud.png'});assert.deepEqual(errors,[]);fs.writeFileSync('test-results/weather-browser.json',JSON.stringify({report,physicalDevice:false},null,2));console.log('PASS actual weather renderer, 6 profiles/states, mobile particle cap, roof/cave suppression, HUD, device preference and unchanged save1',JSON.stringify(report));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
