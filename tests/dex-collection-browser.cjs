'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const reports=[],errors=[];
 for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390}]){
  const p=await browser.newPage({viewport,hasTouch:true,isMobile:true});
  p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
  if(reports.length===0){
   const owned=await p.evaluate(()=>{
    const fresh=new BBTKCore.World(D),seed=fresh.save();
    const starter={captured:fresh.dexHasCaptured(fresh.team[0].key),unlocked:fresh.dexUnlocked(fresh.team[0].key),count:fresh.dexCollectionSummary().captured,catches:fresh.captures};
    seed.team=[{key:'bulbasaur',level:50,hp:100}];seed.story.dexCaptured={};seed.story.box=[];seed.seen=['mew'];
    const alternate=new BBTKCore.World(D,seed);
    alternate.addItem(13097,1);const ok=alternate.evolveMember(13097,0),newKey=alternate.team[0].key;
    const evolved={ok,newKey,old:alternate.dexHasCaptured('bulbasaur'),next:alternate.dexHasCaptured(newKey),unlocked:alternate.dexUnlocked(newKey),unrelated:alternate.dexHasCaptured('mew'),starter:alternate.dexHasCaptured('pikachu')};
    const restored=new BBTKCore.World(D,alternate.save());
    return {starter,evolved,reload:restored.dexHasCaptured('bulbasaur')&&restored.dexHasCaptured(newKey)};
   });
   a.deepEqual(owned.starter,{captured:true,unlocked:true,count:1,catches:0});
   a.deepEqual(owned.evolved,{ok:true,newKey:'ivysaur',old:true,next:true,unlocked:true,unrelated:false,starter:false});a(owned.reload);
  }
  // Freeze autonomous simulation for exact full-save read-only assertions.
  // Dialog transitions can otherwise allow a RAF tick, advancing gameClockPhaseMs.
  await p.evaluate(()=>{world.tick=()=>{};const s=world.storyState();s.defeated={bulbasaur:true,dragonite:true};s.counts={};s.dexCaptured={};world.recordDexCapture('pikachu');world.recordDexCapture('pikachu');world.recordDexCapture('mew');openDex();});
  const baseline=await p.evaluate(()=>JSON.stringify(world.save()));
  a.equal(await p.locator('#dexList button').count(),151);a.equal(await p.locator('#dexCount').textContent(),'Mở 4/151 · Bắt 2/151');
  await p.locator('#dexCaptureFilter').selectOption('caught');a.equal(await p.locator('#dexList button').count(),2);
  a.deepEqual(await p.locator('#dexList button').evaluateAll(bs=>bs.map(b=>Number(b.dataset.dexid))),[25,151]);a.equal(await p.locator('#dexList .dexCaughtBall').count(),2);
  await p.locator('#dexSearch').fill('#025');a.equal(await p.locator('#dexList button').count(),1);
  await p.locator('#dexSearch').fill('bulbasaur');a.equal(await p.locator('#dexList button').count(),0);a.equal(await p.evaluate(()=>selectedDex),null);if(viewport.height>viewport.width)a(await p.locator('#dexEmpty').isVisible(),'visible mobile empty result');else a.match(await p.locator('#dexDetail').textContent(),/Không có Pokémon phù hợp/);
  await p.locator('#dexSearch').fill('');a.equal(await p.locator('#dexEmpty').getAttribute('hidden'),'');
  await p.locator('#dexCaptureFilter').selectOption('uncaught');a.equal(await p.locator('#dexList button').count(),149);a.equal(await p.locator('#dexList .dexCaughtBall').count(),0);
  await p.locator('#dexFound').tap();a.deepEqual(await p.locator('#dexList button').evaluateAll(bs=>bs.map(b=>Number(b.dataset.dexid))),[1,149]);
  await p.locator('#dexType').selectOption('grass');a.equal(await p.locator('#dexList button').count(),1);
  await p.locator('#dexType').selectOption('');await p.locator('#dexFound').tap();await p.locator('#dexCaptureFilter').selectOption('all');
  // Actual menu controller value-change path (no physical pad certification).
  await p.evaluate(()=>{const el=$('dexCaptureFilter');if(!padMenuFocus(el))throw Error('filter not controller focusable');padMenuConfirm($('dex'));});
  a.equal(await p.locator('#dexCaptureFilter').inputValue(),'caught');a.equal(await p.locator('#dexList button').count(),2);
  await p.locator('#dexCaptureFilter').selectOption('all');
  const geometry=await p.evaluate(()=>{const d=$('dex').getBoundingClientRect(),l=$('dexList').getBoundingClientRect(),controls=[...$('dex').querySelectorAll('.filters button,.filters input,.filters select')].map(e=>e.getBoundingClientRect());return {height:l.height,inside:controls.every(r=>r.left>=d.left-1&&r.right<=d.right+1&&r.width>0),scroll:$('dexList').scrollWidth<=$('dexList').clientWidth+1};});
  a(geometry.inside&&geometry.scroll,'filters and list fit modal');if(viewport.height>viewport.width)a(geometry.height>=216,'portrait still fits two complete rows');
  a.equal(await p.evaluate(()=>JSON.stringify(world.save())),baseline,'filtering has no save changes');
  await p.locator('#closeDex').tap();await p.evaluate(()=>openTrainer());a.match(await p.locator('#trainerSummary').textContent(),/Bộ sưu tập: 2\/151 loài đã thu phục/);
  a.equal(await p.evaluate(()=>JSON.stringify(world.save())),baseline,'trainer read-only stats');
  reports.push({viewport,geometry});await p.close();
 }
 a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/dex-collection-browser.json',JSON.stringify({reports,fixture:'synthetic capture and defeat ledger',physicalPhone:false},null,2));console.log('PASS collection filters, counts, combined search/type/discovery, empty results and controller focus at three viewports');
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
