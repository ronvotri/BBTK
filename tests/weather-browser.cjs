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
    set(kind,profile);world.clock+=300;weatherBegin();drawWeather();const s=BBTKWeatherView.stats();check(s.kind===kind&&s.exposed,'weather '+kind);check($('weatherBadge').textContent===W.icons[kind]&&!$('weatherBadge').hidden,'badge '+kind);check(s.particles<=128,'particle cap');if(kind==='rain'||kind==='storm'||kind==='snow')check(s.particles>0,'no particles '+kind);results.push(s);
   }
   set('rain');roof='player';world.clock+=300;weatherBegin();drawWeather();check(!BBTKWeatherView.stats().exposed&&BBTKWeatherView.stats().particles>0,'visible outdoor rain remains under a local roof');check(BBTKAudioScenes.mix(world,'day').gain===.3,'covered rain attenuation');check(!W.exposedTile(world,world.player.x,world.player.y),'covered player stays dry');
   roof=true;world.clock+=300;weatherBegin();drawWeather();check(!BBTKWeatherView.stats().active&&!BBTKWeatherView.stats().exposed&&$('weatherBadge').hidden,'fully covered viewport has no particles');roof=false;world.player.z=8;weatherBegin();drawWeather();check(!BBTKWeatherView.stats().active,'cave stop');world.player.z=7;
   weatherBegin();$('weatherToggle').click();drawWeather();check(!BBTKWeatherView.stats().enabled&&!BBTKWeatherView.stats().active,'toggle off');check(localStorage.getItem('bbtk-weather-visuals-v1')==='off','preference');$('weatherToggle').click();check(BBTKWeatherView.stats().enabled,'toggle on');
  }finally{map.tileAt=oldTile;world.gameCalendar=oldCalendar;world.terrainAt=oldTerrain;world.clock=oldClock;Object.assign(world.player,oldPosition);paused=oldPaused;for(const [k,exists,value,had,entry]of entries){if(exists)map.pack.chunks[k]=value;else delete map.pack.chunks[k];if(had)map.loaded.set(k,entry);else map.loaded.delete(k);}}
  check(JSON.stringify(world.save())===saveBefore,'Weather changed save');return results;
 });
 for(const [w,h]of [[390,844],[640,640],[1737,864]]){await p.setViewportSize({width:w,height:h});const ok=await p.evaluate(()=>{const b=$('weatherBadge'),m=$('miniMapButton'),r=b.getBoundingClientRect(),s=m.getBoundingClientRect();return b.hidden||r.left>=s.left&&r.top>=s.top&&r.right<=s.right&&r.bottom<=s.bottom;});assert(ok);}
 await p.screenshot({path:'test-results/weather-hud.png'});assert.deepEqual(errors,[]);fs.writeFileSync('test-results/weather-browser.json',JSON.stringify({report,physicalDevice:false},null,2));console.log('PASS actual weather renderer, 6 profiles/states, mobile particle cap, roof/cave suppression, HUD, device preference and unchanged save1',JSON.stringify(report));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
