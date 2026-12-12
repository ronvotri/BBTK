/* CI-only generated fixture. NOT an operator-approved native map review.
   Uses actual tracked exported asset bytes to exercise the local build.
   All generated files, profile and server are disposable. Never publish. */
'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{gunzipSync}=require('node:zlib'),{spawnSync}=require('node:child_process');
const {chromium}=require('playwright'),{serverFor}=require('../tools/serve-zone-test.cjs');
const root=path.resolve(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n)),sha=b=>createHash('sha256').update(b).digest('hex');
function unpack(name){
 const manifest=JSON.parse(read('assets/'+name+'-parts.json'));
 const bytes=gunzipSync(Buffer.from(manifest.parts.map(p=>read('assets/'+name+'-parts/'+p).toString()).join(''),'base64'));
 assert.equal(sha(bytes),manifest.sha256);
 return bytes;
}
function currentFile(name){const p=path.join(root,name);return fs.existsSync(p)?sha(fs.readFileSync(p)):null;}
function directoryEntries(name){
 const p=path.join(root,name);
 if(!fs.existsSync(p))return null;
 // Hash contents too, so an existing audit file overwritten with the same
 // filename is not mistaken for untouched production output.
 function walk(dir){
  const entries={};
  for(const entry of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
   const file=path.join(dir,entry.name);
   entries[entry.name]=entry.isDirectory()?walk(file):entry.isFile()?sha(fs.readFileSync(file)):'NONREGULAR';
  }
  return entries;
 }
 return walk(p);
}
// Choose a CI-only rectangle of existing ordinary exported terrain near
// the known flight fixture. No claim that this is a reviewed owner arena.
// Independent admission also checks every tile and all selected floors.
function fixtureArena(pack,content){
 const forbidden=new Set(['water','fishingWater','air','underwater','rope']);
 const badGround=new Set(Object.entries(content.terrain||{}).filter(([kind])=>forbidden.has(kind)).flatMap(([,ids])=>ids));
 const ordinary=palette=>{
  const [art,flags]=pack.palette[palette];
  if(!(flags&1)||(flags&6))return false;
  const clients=art.map(a=>a.startsWith('native:')?content.images[a.split(':')[1]]?.clientId:a.startsWith('0:')?Number(a.split(':')[1]):undefined).filter(Number.isFinite);
  // Conservative fixture selection: no bridge exception or special terrain.
  const cid=clients.filter(c=>content.itemTraits?.[c]?.ground).at(-1)??clients[0];
  return Number.isInteger(cid)&&!badGround.has(cid)&&!clients.some(c=>badGround.has(c));
 };
 const candidates=Object.keys(pack.chunks).map(k=>k.split(',').map(Number)).filter(([x,y,z])=>z===7&&x>=29&&x<=34&&y>=29&&y<=34).sort((a,b)=>Math.abs(a[0]-32)+Math.abs(a[1]-31)-Math.abs(b[0]-32)-Math.abs(b[1]-31));
 const occupied=new Set([...(pack.npcs||[]),...(pack.spawns||[])].filter(p=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.z===7).map(p=>[p.x,p.y,p.z].join(',')));
 for(const [cx,cy,z]of candidates){
  const pairs=JSON.parse(gunzipSync(Buffer.from(pack.chunks[[cx,cy,z].join(',')],'base64'))),tiles=new Map();
  for(let i=0;i<pairs.length;i+=2)tiles.set(pairs[i],pairs[i+1]);
  for(let y=1;y<=25;y++)for(let x=1;x<=25;x++){
   let clear=true;
   for(let dy=0;dy<7&&clear;dy++)for(let dx=0;dx<7;dx++){
    const f=tiles.get((y+dy)*32+x+dx),k=[cx*32+x+dx,cy*32+y+dy,z].join(',');
    if(f===undefined||!ordinary(f)||pack.studioWorld.blocked[k]===0||pack.transitions?.[k]||pack.studioWorld.stairs?.[k]||occupied.has(k)){clear=false;break;}
   }
   if(clear)return {key:'bbtk.zone.ci-arena',rect:[cx*32+x,cy*32+y,cx*32+x+6,cy*32+y+6],floors:[z]};
  }
 }
 throw Error('CI needs a 7x7 ordinary exported walk-flag area for Arena');
}
async function main(){
 const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'bbtk-zone-web-ci-'));
 let server,browser;
 try{
  const worldBytes=unpack('world'),pack=JSON.parse(worldBytes),cert=JSON.parse(read('assets/map-import-lineage.json'));
  assert.equal(cert.policy,'studio-world-v3');assert.equal(cert.worldSha256,sha(worldBytes));
  // Synthetic zone on an actual exported outdoor-map neighborhood; not a saved OTBM review.
  const zone={key:'bbtk.zone.ci-fixture',rect:[1000,1000,1023,1045],floors:[7]},arena=fixtureArena(pack,JSON.parse(gunzipSync(Buffer.from(read('assets/content.json.gz.b64').toString(),'base64'))));
  const [ax,ay,bx,by]=arena.rect;
  arena.brushRuns=[];for(let y=ay;y<=by;y++){if(y===ay+1)arena.brushRuns.push([7,y,ax,ax],[7,y,ax+2,bx]);else arena.brushRuns.push([7,y,ax,bx]);}
  zone.brushRuns=[[7,1000,1000,1000],[7,1045,1023,1023]];
  const source={map:{name:'poke.otbm',sha256:cert.candidateSource.map},sidecars:{spawn:{name:'spawn.xml',sha256:cert.candidateSource.spawn}}};
  if(cert.candidateSource.house)source.sidecars.house={name:'houses.xml',sha256:cert.candidateSource.house};
  const schema='bbtk-zone-candidate-envelope-v1',payload={schema,status:'TEST_ONLY',readyToActivate:false,worldSha256:sha(worldBytes),
   librarySha256:sha('CI_ONLY_SYNTHETIC_ZONE:'+JSON.stringify([zone,arena])),source,runtime:{schema:'bbtk-zone-runtime-v3',activation:'REVIEWED_CANDIDATE',zones:[zone],arenas:[arena]},
   excludedArenaKeys:[],pending:['TEST_BUILD_ADMISSION','CI_SYNTHETIC_FIXTURE_NOT_OWNER_REVIEW']};
  const payloadJson=JSON.stringify(payload),payloadSha256=sha(payloadJson),file=path.join(scratch,'ci-fixture.json');
  fs.writeFileSync(file,JSON.stringify({schema,payloadJson,payloadSha256}));
  const before={data:currentFile('assets/data.js'),dist:directoryEntries('dist'),audit:directoryEntries('test-results')};
  const build=spawnSync(process.execPath,['--max-old-space-size=6144','tools/build.mjs','--zone-test','--zone-package',file,'--expected-zone-sha',payloadSha256,'--zone-scratch',scratch],
   {cwd:root,encoding:'utf8',maxBuffer:24*1024*1024,timeout:12*60*1000});
  if(build.status!==0){console.error(build.stdout?.slice(-8000),build.stderr?.slice(-8000));throw build.error||Error('Zone test build failed '+build.status);}
  const match=build.stdout.split('\n').find(s=>s.startsWith('ZONE_TEST_LOCAL '));assert(match,'Missing local Zone Test receipt');
  const out=JSON.parse(match.slice('ZONE_TEST_LOCAL '.length)).directory;
  assert.deepEqual({data:currentFile('assets/data.js'),dist:directoryEntries('dist'),audit:directoryEntries('test-results')},before,'Normal build outputs changed');
  const local=serverFor(out);server=local.server;
  assert.equal(local.record.excludedArenaCount,0);assert.equal(local.record.zones[0].key,zone.key);assert.equal(local.record.arenas[0].key,arena.key);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error('BROWSER_PAGE_ERROR',e.message);});
  const sentinels={'pokebbtk-standalone-v001':'{"ciSentinel":"stable save"}','pokebbtk-standalone-v001-characters-v1':'{"ciSentinel":"stable registry"}'};
  await page.addInitScript(values=>{for(const [key,value]of Object.entries(values))if(localStorage.getItem(key)===null)localStorage.setItem(key,value);},sentinels);
  const url='http://127.0.0.1:'+server.address().port+local.record.route+'index.html';
  await page.goto(url,{timeout:120000});
  const ready=async()=>{
   try{await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:180000});}
   catch(e){console.error('ZONE_TEST_STARTUP',await page.evaluate(()=>({loading:document.getElementById('loading')?.textContent,ready:document.body.dataset.ready})).catch(()=>null));throw e;}
  };
  await ready();
  // Enter the real active character instead of programmatically dismissing
  // the startup modal. This also initializes its separate character registry.
  await page.locator('#characterList .characterCard[data-active="true"]').click();
  await page.waitForFunction(()=>!$('characterDialog').open&&!paused);
  const sites=await page.evaluate(async ({zone,payloadSha256,storageKey,sentinels})=>{
   const check=(v,m)=>{if(!v)throw Error(m);};
   check(document.body.dataset.zoneTest===payloadSha256,'Zone Test bootstrap attached');
   check(STORAGE===storageKey&&CHARACTER_STORAGE===storageKey+'-characters-v1','Separate save and registry');
   check(Object.entries(sentinels).every(([k,v])=>localStorage.getItem(k)===v),'Stable data isolated');
   check($('updateButton').disabled&&$('loadButton').disabled,'Update/import disabled');
   check(!navigator.serviceWorker.controller&&(await navigator.serviceWorker.getRegistrations()).length===0,'No service worker');
   check(!paused&&!$('characterDialog').open,'Entered the active test character');
   world.tick=()=>{};
   // Capture actual calls and results, not the transient last toast.
   const originalLand=world.landFlight,originalMessage=world.message;
   window.zoneFlightQA={started:0,completed:0,result:null,messages:[]};
   world.message=function(text){zoneFlightQA.messages.push(String(text));return originalMessage.call(this,text);};
   world.landFlight=async function(...args){zoneFlightQA.started++;try{const ok=await originalLand.apply(this,args);zoneFlightQA.result=ok;return ok;}finally{zoneFlightQA.completed++;}};
   const [x1,y1,x2,y2]=zone.rect;
   await D.world.around(1023,1022,5);
   const valid=(x,y)=>{
    const b=world._landTile(x,y,7);
    return b?.walk&&!b.solid&&!b.sourceBlocked&&world.canWalk(x,y,7)&&!world.terrainAt(x,y,7).some(t=>['water','air','underwater'].includes(t))&&!world._landTile(x,y,6)&&!world._landTile(x,y,5)&&!world.occupiedNpc(x,y,7)&&!world.wild.some(w=>w.alive&&w.x===x&&w.y===y&&w.z===7)&&!world.manualSpecial(x,y,7);
   };
   let inside=null,outside=null,gap=null;
   const painted=(x,y)=>zone.brushRuns.some(([z,ry,a,b])=>z===7&&ry===y&&x>=a&&x<=b);
   for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2+20;x++){
    if(inside&&outside&&gap)break;if(!valid(x,y))continue;
    const pos={x,y,z:7};if(x<=x2&&painted(x,y)&&!inside)inside=pos;if(x<=x2&&!painted(x,y)&&!gap)gap=pos;if(x>x2&&!outside)outside=pos;
   }
   check(inside&&outside&&gap,'Real legal flight columns required in painted zone, gap and outside');
   check(BBTKZoneRuntime.noLandingAt(D,inside.x,inside.y,7)===zone.key,'Exact floor rule installed');
   check(BBTKZoneRuntime.noLandingAt(D,inside.x,inside.y,6)===null,'Other floor independent');
   check(BBTKZoneRuntime.noLandingAt(D,outside.x,outside.y,7)===null,'Outside unaffected');
   check(BBTKZoneRuntime.noLandingAt(D,gap.x,gap.y,7)===null,'Unpainted gap remains unrestricted');
   return {inside,outside,gap};
  },{zone,payloadSha256,storageKey:local.record.storageKey,sentinels});
  const prepare=spot=>page.evaluate(async spot=>{
   await D.world.around(spot.x,spot.y,spot.z);
   world.storyState().travel=null;world.storyState().underwater=false;world.storyState().storage[60008]=-1;world.storyState().storage[60004]=-1;
   world.active=0;Object.assign(world.team[0],{key:'dragonite',level:70,hp:100});world.summoned=true;world.petOrder=null;
   Object.assign(world.player,spot);world.placePet();if(!world.beginTravel('fly'))throw Error(world.events.at(-1));
   if(!await world.changeAltitude(-1))throw Error('Fixture ascent failed');
   motion.clear();keys.clear();syncOverlayPause();renderUI();draw();
   // No gameplay click: explicitly direct keyboard input away from any
   // focused settings/character form left behind by the dialog.
   document.body.tabIndex=-1;document.body.focus();
   if(paused||$('travelLand').disabled||$('travelControls').hidden)throw Error('Flight HUD not ready');
  },spot);
  const state=()=>page.evaluate(()=>({pos:[world.player.x,world.player.y,world.player.z],travel:JSON.stringify(world.travelState()),summoned:world.summoned,team:JSON.stringify(world.team),path:JSON.stringify(world.path)}));
  async function landing(input,expected){
   const count=await page.evaluate(()=>zoneFlightQA.completed);
   await page.evaluate(()=>{zoneFlightQA.messages=[];zoneFlightQA.result=null;});
   if(input==='keyboard')await page.keyboard.press('F3');else await page.locator('#travelLand').tap();
   try{
    await page.waitForFunction(n=>zoneFlightQA.completed===n+1&&!altitudeBusy&&!world.travelling,count,{timeout:15000});
    const actual=await page.evaluate(()=>({...zoneFlightQA,messages:zoneFlightQA.messages.slice()}));
    assert.equal(actual.result,expected,input+' actual landing result '+JSON.stringify(actual));
    if(!expected)assert(actual.messages.some(m=>m.includes('không cho hạ cánh')),'Expected exact No Landing denial '+JSON.stringify(actual));
   }catch(e){console.error('ZONE_LANDING_FAILURE',JSON.stringify(await page.evaluate(()=>({qa:zoneFlightQA,events:world.events,player:world.player,travel:world.travelState(),paused,altitudeBusy,travelling:world.travelling,focus:document.activeElement?.tagName,focusId:document.activeElement?.id,openDialogs:[...document.querySelectorAll('dialog[open]')].map(d=>d.id),landDisabled:$('travelLand').disabled,zone:BBTKZoneRuntime.noLandingAt(D,world.player.x,world.player.y,7),key:gameKeyBindings().travelLand})),null,2));throw e;}
  }
  await prepare(sites.inside);const blocked=await state();
  await landing('keyboard',false);
  assert.deepEqual(await state(),blocked,'Keyboard denied landing preserves mount, altitude and team');
  await landing('touch',false);
  assert.deepEqual(await state(),blocked,'Touch denied landing is atomic');
  await prepare(sites.gap);
  await landing('keyboard',true);
  assert.deepEqual((await state()).pos,[sites.gap.x,sites.gap.y,7]);
  await prepare(sites.outside);
  await landing('keyboard',true);
  await page.waitForFunction(()=>!world.travelState()&&!world.travelling&&!altitudeBusy);
  assert.deepEqual((await state()).pos,[sites.outside.x,sites.outside.y,7]);
  // Arena setup is a disposable CI teleport, never a route-validation claim.
  // Open the real trainer dialog, choose the actual Arena practice button,
  // select the existing Gym roster, and leave through the real HUD action.
  const arenaEntry=await page.evaluate(async arena=>{
   const [x1,y1,x2,y2]=arena.rect,z=arena.floors[0],entry={x:x1+3,y:y1+3,z};
   await D.world.around(entry.x,entry.y,z);
   if(BBTKArenaZones.arenaAt(D,entry.x,entry.y,z)!==arena.key)throw Error('Arena not attached');
   if(BBTKArenaZones.arenaAt(D,entry.x,entry.y,z-1)!==null)throw Error('Arena wrong-floor activation');
   world.storyState().travel=null;world.storyState().underwater=false;world.gymBattle=null;world.summoned=true;
   world.cancelTarget();world.pendingCast=null;world.path=[];
   Object.assign(world.player,entry);world.placePet();motion.clear();keys.clear();
   const receipt=await BBTKArenaZones.preparePracticeRoom(world,arena.key);
   if(!receipt)throw Error('Synthetic Arena did not pass real terrain admission: '+JSON.stringify({arena,entry,tile:world.tileAt(entry.x,entry.y,z),terrain:world.terrainAt(entry.x,entry.y,z),npc:world.occupiedNpc(entry.x,entry.y,z),special:world.manualSpecial(entry.x,entry.y,z)}));
   world.team[world.active].hp=41;save();
   window.arenaOriginalQA=world;window.arenaSaveQA=JSON.stringify(world.save());
   // Observe the real asynchronous constructor before the first frame runs.
   // The original gameplay loop may legitimately damage the copied roster
   // by the time Playwright resumes after the click.
   const create=world.createPracticeWorld;
   window.arenaCreationQA=null;
   world.createPracticeWorld=async function(...args){
    const p=await create.apply(this,args);
    if(p){
     arenaCreationQA={copyHP:p.team[p.active].hp,originalHP:this.team[this.active].hp,snapshot:JSON.stringify(p._practice.snapshot),sameMember:p.team[p.active]===this.team[this.active]};
     p.tick=()=>{};
    }
    return p;
   };
   openTrainer();
   return entry;
  },arena);
  await page.locator('#arenaPracticeButton').click();
  await page.locator('#practiceOpponents button[data-opponent="Brock"]').click();
  await page.waitForFunction(()=>world._practice?.arenaKey!=null&&world.gymBattle?.name==='Brock',null,{timeout:30000});
  const arenaProof=await page.evaluate(({arena,entry})=>{
   // Keep the authored test deterministic; real practice World exists and
   // real UI controls were used. This is containment/exit, not combat balance.
   world.tick=()=>{};
   const check=(v,m)=>{if(!v)throw Error(m);};
   check(world!==arenaOriginalQA&&world._practice.original===arenaOriginalQA,'Separate Arena World');
   check(world._practice.arenaKey===arena.key,'Exact Arena session key');
   check(world.player.x===entry.x&&world.player.y===entry.y&&world.player.z===entry.z,'Exact room entry');
   check(arenaCreationQA&&arenaCreationQA.copyHP===100&&arenaCreationQA.originalHP===41&&!arenaCreationQA.sameMember&&arenaCreationQA.snapshot===arenaSaveQA,'Healed copy only: '+JSON.stringify({creation:arenaCreationQA&&{copyHP:arenaCreationQA.copyHP,originalHP:arenaCreationQA.originalHP,sameMember:arenaCreationQA.sameMember,sameSnapshot:arenaCreationQA.snapshot===arenaSaveQA},actualHP:world.team[world.active].hp,originalHP:arenaOriginalQA.team[arenaOriginalQA.active].hp}));
   check(arenaOriginalQA.team[arenaOriginalQA.active].hp===41,'Original HP unchanged after entry');
   check(!world.canWalk(arena.rect[0]-1,entry.y,entry.z)&&!world.canWalk(entry.x,entry.y,entry.z-1),'Arena bounds and floor');
   const gap=[arena.rect[0]+1,arena.rect[1]+1,entry.z];check(!world.canWalk(...gap)&&BBTKArenaZones.allowsTile(world,...gap)===false,'Arena unpainted hole remains outside session');
   const enemies=world.wild.filter(w=>w.gym&&w.alive);
   check(enemies.length>0&&enemies.every(w=>BBTKArenaZones.allowsTile(world,w.x,w.y,w.z)===true),'Actual Gym enemy inside connected Arena');
   check(JSON.stringify(world.save())===arenaSaveQA,'Practice autosave returns original progress');
   return {enemy:enemies[0].name,position:[enemies[0].x,enemies[0].y,enemies[0].z]};
  },{arena,entry:arenaEntry});
  await page.locator('#practiceHUD').click();
  await page.waitForFunction(()=>world===arenaOriginalQA&&!world._practice);
  await page.evaluate(()=>{
   if(JSON.stringify(world.save())!==arenaSaveQA)throw Error('Original progression changed on Arena exit');
   if(world.team[world.active].hp!==41)throw Error('Original health changed');
  });
  console.log('PASS explicit authored Arena practice UI on exported world '+JSON.stringify({arena,entry:arenaEntry,...arenaProof,ownerMapReviewed:false,physicalDevice:false}));
  const saved=await page.evaluate(({storageKey,sentinels})=>{
   save();const data=JSON.parse(localStorage.getItem(storageKey));
   if(!Object.entries(sentinels).every(([k,v])=>localStorage.getItem(k)===v))throw Error('Stable data changed');
   if(!localStorage.getItem(storageKey+'-characters-v1'))throw Error('Test registry missing');
   return {player:data.player,version:data.version};
  },{storageKey:local.record.storageKey,sentinels});
  await page.reload({timeout:120000});await ready();
  const reload=await page.evaluate(({site,key,sentinels,storageKey})=>({pos:[world.player.x,world.player.y,world.player.z],zone:BBTKZoneRuntime.noLandingAt(D,site.x,site.y,7),stable:Object.entries(sentinels).every(([k,v])=>localStorage.getItem(k)===v),version:JSON.parse(localStorage.getItem(storageKey)).version}),{site:sites.inside,key:zone.key,sentinels,storageKey:local.record.storageKey});
  assert.deepEqual(reload,{pos:[arenaEntry.x,arenaEntry.y,arenaEntry.z],zone:zone.key,stable:true,version:saved.version});
  assert.deepEqual(errors,[]);
  console.log('PASS Zone Test exported-world browser smoke '+JSON.stringify({sites,blockedInput:['keyboard F3','touch'],normalLanding:true,unpaintedGapLanding:true,arenaHoleBlocked:true,saveIsolation:true,ownerMapReviewed:false,physicalDevice:false}));
 }finally{
  if(browser)await browser.close();
  if(server)await new Promise(resolve=>server.close(resolve));
  fs.rmSync(scratch,{recursive:true,force:true});
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
