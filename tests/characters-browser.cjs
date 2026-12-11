const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try{
  const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message);});
  await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);await page.waitForFunction(()=>document.body.dataset.ready==='true');
  await page.waitForFunction(()=>document.querySelector('.characterAvatar')?.dataset.previewReady==='true');
  assert(await page.locator('.characterAvatar').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0)),'Startup renders real trainer pixels');
  assert(await page.locator('#characterDialog').evaluate(e=>e.open));assert.equal(await page.evaluate(()=>paused),true);
  assert.equal(await page.evaluate(()=>world.storyState().sex),1,'New default uses male avatar 159');
 assert.deepEqual(await page.evaluate(()=>[world.resolveTrainerSex({sex:0,outfit:159}),world.resolveTrainerSex({sex:1,outfit:160}),world.resolveTrainerSex({outfit:160}),world.resolveTrainerSex({sex:0}),world.resolveTrainerSex({sex:1,trainerGenderVersion:1,outfit:160})]),[1,0,0,0,1],'Source wardrobe migration and explicit current identity');
 const clock=await page.evaluate(()=>world.clock);await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>world.clock),clock,'Startup selection pauses combat');
  await page.keyboard.press('Escape');assert(await page.locator('#characterDialog').evaluate(e=>e.open));
  const input=await page.evaluate(()=>{const s=world.save();s.story.character={name:'Test Navigator',level:60};s.story.sex=1;s.story.outfit=163;s.story.appearance={head:20,body:94,legs:30,feet:40};s.team=[{key:'dragonite',level:70,xp:0,hp:100,gender:'male'}];s.story.exploredMap={'70,70,7':'ff'.repeat(32)};s.coins=456;return JSON.stringify(s);});
  await page.locator('#saveFile').setInputFiles({name:'navigator.json',mimeType:'application/json',buffer:Buffer.from(input)});
  await page.waitForFunction(()=>document.querySelectorAll('.characterCard').length===2);
  await page.waitForFunction(()=>[...document.querySelectorAll('.characterAvatar')].every(c=>c.dataset.previewReady==='true'));
  const previews=await page.locator('.characterAvatar').evaluateAll(cs=>cs.map(c=>Number(c.dataset.sourceLook)));assert.deepEqual(previews,[159,163],'Each card uses its own saved outfit');
  assert.deepEqual(await page.evaluate(()=>world.outfitColors()),[20,94,30,40],'Preview leaves active appearance unchanged');
  assert((await page.locator('#characterList').innerText()).includes('Test Navigator'));assert((await page.locator('#characterList').innerText()).includes('Nam ♂ · Cấp 60'));
  await page.locator('.characterCard[data-active=true]').tap();assert.equal(await page.evaluate(()=>paused),false);
  assert.equal(await page.evaluate(()=>world.team[0].key),'dragonite');assert.equal(await page.evaluate(()=>world.isMapExplored(1120,1120,7)),true);
  assert.equal(await page.evaluate(()=>world.beginTravel('fly')),true);await page.evaluate(()=>{world.endTravel();save();openCharacters();});
  const activeId=await page.evaluate(()=>characterRegistry.active);
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>{const css=getComputedStyle(document.documentElement),v=visualViewport;return Math.abs(parseFloat(css.getPropertyValue('--ui-width'))-v.width)<1&&Math.abs(parseFloat(css.getPropertyValue('--ui-height'))-v.height)<1;});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const bounds=await page.locator('#characterDialog').boundingBox();assert(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=391&&bounds.y+bounds.height<=845);
  fs.mkdirSync('test-results',{recursive:true});await page.screenshot({path:'test-results/characters-portrait.png'});
  await Promise.all([page.waitForNavigation({waitUntil:'load'}),page.locator('.characterCard[data-character=legacy]').tap()]);await page.waitForFunction(()=>document.body.dataset.ready==='true');assert.equal(await page.evaluate(()=>world.team[0].key),'pikachu');
  assert.equal(await page.evaluate(()=>world.isMapExplored(1120,1120,7)),false,'Full map never leaks into legacy character');assert.notEqual(await page.evaluate(()=>world.coins),456);
  assert.equal(await page.locator('.characterCard').count(),2);await page.locator('.characterCard[data-active=true]').tap();
  // Registry storage failure must leave both the active save and profile archive intact.
  // Snapshot, fail and compare in one turn. The live five-second autosave
  // may legitimately run between separate evaluate calls after entering play.
  for(const fault of ['registry','activeSave']){
   const result=await page.evaluate(fault=>{const before=[localStorage.getItem(STORAGE),localStorage.getItem(CHARACTER_STORAGE)],memory=JSON.stringify(characterRegistry),set=Storage.prototype.setItem,key=fault==='registry'?CHARACTER_STORAGE:STORAGE;let failed=false,rejected=false;Storage.prototype.setItem=function(k,v){if(k===key&&!failed){failed=true;throw new DOMException('Quota exceeded','QuotaExceededError');}return set.call(this,k,v);};try{archiveImportedCharacter(world.save());}catch{rejected=true;}finally{Storage.prototype.setItem=set;}return {before,after:[localStorage.getItem(STORAGE),localStorage.getItem(CHARACTER_STORAGE)],memoryBefore:memory,memoryAfter:JSON.stringify(characterRegistry),rejected,failed};},fault);
   assert(result.rejected&&result.failed,fault+' quota injection reached the actual write');assert.deepEqual(result.after,result.before,fault+' preserves both stored keys');assert.equal(result.memoryAfter,result.memoryBefore,fault+' preserves registry identity/content');
  }
  await page.evaluate(()=>openCharacters());await Promise.all([page.waitForNavigation({waitUntil:'load'}),page.locator('[data-character="'+activeId+'"]').tap()]);await page.waitForFunction(()=>document.body.dataset.ready==='true');assert.equal(await page.evaluate(()=>world.team[0].key),'dragonite');
  await page.locator('.characterCard[data-active=true]').tap();assert.equal(await page.evaluate(()=>world.coins),456);assert.equal(await page.evaluate(()=>world.isMapExplored(1120,1120,7)),true);assert.equal(await page.evaluate(()=>world.save().version),1);
  const fresh=await context.newPage();await fresh.goto(pathToFileURL(path.resolve('dist/index.html')).href);await fresh.waitForFunction(()=>document.body.dataset.ready==='true');assert.equal(await fresh.locator('.characterCard').count(),2);
  const isolated=await browser.newContext(),other=await isolated.newPage();await other.goto(pathToFileURL(path.resolve('dist/index.html')).href);await other.waitForFunction(()=>document.body.dataset.ready==='true');assert.equal(await other.locator('.characterCard').count(),1);assert(!(await other.locator('#characterList').innerText()).includes('Test Navigator'));
  assert.deepEqual(errors,[]);await isolated.close();await context.close();
  console.log('PASS startup pause/Escape, touch selection, save1 import preserving legacy profile, names/sex/level, Fly, independent map/inventory, reload, isolated browser and quota rollback. No private owner save bundled.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
