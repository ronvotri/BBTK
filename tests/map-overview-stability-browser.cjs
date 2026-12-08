'use strict';
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true');
 await p.evaluate(()=>{world.tick=()=>{};openWorldMap();});
 await p.waitForFunction(()=>mapBitmaps.has(world.player.z)&&$('fullMap').dataset.viewFloor===String(world.player.z)&&!$('mapStatus').dataset.loading,null,{timeout:60000});
 const floors=await p.evaluate(()=>({home:world.player.z,other:Number(Object.keys(D.world.pack.chunks).map(k=>k.split(',')[2]).find(z=>Number(z)!==world.player.z))}));
 assert.notEqual(floors.home,floors.other);
 const race=await p.evaluate(async({home,other})=>{
  const original=BBTKWorld.unzip,before={...mapOverviewStats},status=$('mapStatus'),checks=[];
  let release,entered=0,held;
  try{
   const gate=new Promise(r=>{release=r;});
   BBTKWorld.unzip=async x=>{entered++;await gate;return original(x);};
   $('mapFloor').value=String(other);held=showMapFloor();
   if(!entered||!status.dataset.loading)throw Error('Expected pending original chunk decode');
   $('mapFloor').value=String(home);await showMapFloor();
   const witness=status.textContent,view=$('fullMap').dataset.viewFloor;
   release();await held;
   if(status.textContent!==witness||view!==String(home)||$('fullMap').dataset.viewFloor!==view||status.dataset.loading||mapBitmaps.has(other))throw Error('Stale floor overwrote cached view');
   checks.push('cache hit cancels pending original floor');
  }finally{release?.();BBTKWorld.unzip=original;if(held)await held;}
  return {checks,cancelled:mapOverviewStats.cancelled-before.cancelled,released:mapOverviewStats.released-before.released};
 },floors);
 assert(race.cancelled>=1&&race.released>=1);
 const failure=await p.evaluate(async({home,other})=>{
  const original=BBTKWorld.unzip,errorsBefore=mapOverviewStats.errors;try{
   BBTKWorld.unzip=()=>Promise.reject(Error('Injected corrupt overview chunk'));
   $('mapFloor').value=String(other);await showMapFloor();
   if($('mapStatus').dataset.loading||!$('mapStatus').textContent.includes('thử lại')||mapBitmaps.has(other))throw Error('Failed floor did not recover');
  }finally{BBTKWorld.unzip=original;}
  await showMapFloor();
  if($('fullMap').dataset.viewFloor!==String(other)||!mapBitmaps.has(other)||$('mapStatus').dataset.loading)throw Error('Real floor retry failed');
  return mapOverviewStats.errors-errorsBefore;
 },floors);
 assert.equal(failure,1);
 const render=await p.evaluate(()=>{
  const c=$('fullMap'),g=c.getContext('2d'),before=mapOverviewStats.canvasResizes;
  paintOverview();const a=g.getImageData(0,0,c.width,c.height).data.slice();paintOverview();const b=g.getImageData(0,0,c.width,c.height).data;
  if(a.length!==b.length||a.some((v,i)=>v!==b[i]))throw Error('Reused surface pixel difference');
  return {resizes:mapOverviewStats.canvasResizes-before,cache:mapBitmaps.size};
 });
 assert.equal(render.resizes,0);assert(render.cache<=2);
 const closed=await p.evaluate(async({home,other})=>{
  const third=Number(Object.keys(D.world.pack.chunks).map(k=>k.split(',')[2]).find(z=>Number(z)!==home&&Number(z)!==other));
  if(!Number.isInteger(third))throw Error('Missing third source floor');
  const original=BBTKWorld.unzip,before=mapOverviewStats.cancelled;let release,held;
  try{
   const gate=new Promise(r=>{release=r;});BBTKWorld.unzip=async x=>{await gate;return original(x);};
   $('mapFloor').value=String(third);held=showMapFloor();closeWorldMap();release();await held;
   if($('worldMap').open||$('mapStatus').dataset.loading||mapBitmaps.has(third))throw Error('Closed map received stale result');
  }finally{release?.();BBTKWorld.unzip=original;if(held)await held;}
  openWorldMap();await showMapFloor();return {cancelled:mapOverviewStats.cancelled-before,ready:!$('mapStatus').dataset.loading,cache:mapBitmaps.size};
 },floors);
 assert(closed.cancelled>=1&&closed.ready&&closed.cache<=2);
 await p.screenshot({path:'test-results/map-overview-stability.png'});
 await p.locator('#closeMap').click();assert.deepEqual(errors,[]);
 fs.writeFileSync('test-results/map-overview-stability.json',JSON.stringify({race,failure,render,closed,errors},null,2));
 console.log('PASS real map floor cancellation/cache hit, cancelled canvas release, corrupt chunk recovery/retry, pixel-exact surface reuse, close/reopen '+JSON.stringify({race,failure,render,closed}));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
