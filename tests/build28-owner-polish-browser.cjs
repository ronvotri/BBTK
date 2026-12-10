'use strict';
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!$('characterDialog').open);
 const keys=await p.evaluate(()=>{world.tick=()=>{};world.wild=[];world.active=0;world.summoned=true;return ['paras',D.shinyRules.covered.find(r=>r.key==='paras').shiny];});
 const animations=[];
 for(const key of keys){
  await p.evaluate(key=>{closeOwnedWindows();world.team[0].key=key;world.team[0].hp=100;world.placePet();renderUI();openPokemonInfo(0);},key);
  await p.waitForFunction(()=>!!$('infoPortrait').dataset.walkKey,null,{timeout:15000});
  const start=await p.evaluate(()=>$('infoPortrait').dataset.walkKey);
  await p.waitForFunction(start=>$('infoPortrait').dataset.walkKey!==start,start,{timeout:15000});
  const view=await p.evaluate(()=>({walk:$('infoPortrait').dataset.walkKey,face:$('allyPortrait').src===portrait(world.form()),body:pcCard(world.team[0],0).querySelector('img').src===pokemonBodySprite(world.catalog[world.team[0].key])}));
  assert(view.face&&view.body,'HUD faces and PC bodies must not change');animations.push({key,...view});
  await p.locator('#closePokemonInfo').tap();
  await p.waitForFunction(()=>!$('pokemonInfo').open&&!ownedWalkRaf);
 }
 const leash=await p.evaluate(()=>{
  const player={...world.player},pet=world.pet,member=world.team[0];member.hp=43;world.cooldowns={0:123456};
  const far={x:player.x+8,y:player.y,z:player.z};const limited=!world.companionWithinPresence(far);Object.assign(pet,far);
  const pulled=world.enforceCompanionPresence();
  return {limited,pulled,actor:world.pet===pet,near:world.distance(world.player,pet)<=1,hp:member.hp,cd:world.cooldowns[0]};
 });
 assert.deepEqual(leash,{limited:true,pulled:true,actor:true,near:true,hp:43,cd:123456});
 const icons=await p.evaluate(async()=>{const result=[];for(const id of [2120,13088,13089,13090,13091]){const item=D.itemCatalog[id],holder=document.createElement('div');holder.innerHTML=itemIcon(item);const im=holder.querySelector('img');await im.decode();result.push({id,new:im.src!==item.src,width:im.naturalWidth,height:im.naturalHeight,src:im.src});}return result;});
 assert(icons.every(x=>x.new&&x.width===32&&x.height===x.width&&x.src.startsWith('data:image/png;base64,')));assert.equal(new Set(icons.map(x=>x.src)).size,5);
 const expectedHashes={"2120":"80fe23da8bc53db53e649802b7b71cc6cbe6d9032cb2b63972b4034d12a425e9","13088":"16c6e6844538625d61c511c13876405786290156a1e41ab7a4adde7ab074f1d6","13089":"49dda86d75134206615a5586b257bf64c7f1c20d2e1f3147db60140ea3d22585","13090":"a8d8ea48c0c60fb5b1ab187e6c8536eb07842753e413deaedfb818142d8e1e02","13091":"922c2883088bbd1da9e7c6482b7cbcfaece43e9196c4803557ed8cd80ab0f0b5"};for(const x of icons){if(expectedHashes[x.id])assert.equal(require('node:crypto').createHash('sha256').update(Buffer.from(x.src.split(',')[1],'base64')).digest('hex'),expectedHashes[x.id],'Owner sprite bytes '+x.id);}
 assert(!(await p.locator('#settingsButton').isVisible()));await p.locator('#menuButton').tap();assert(await p.locator('[data-panel=settings]').isVisible());assert.equal(await p.locator('#menuTabs').count(),0);assert(!(await p.locator('[data-panel=journey]').isVisible()));await p.locator('#closeMenu').tap();await p.locator('#journalButton').tap();assert(await p.locator('[data-panel=journey]').isVisible());assert(!(await p.locator('[data-panel=settings]').isVisible()));assert(!(await p.locator('[data-panel=pokemon]').isVisible()));await p.locator('#closeMenu').tap();await p.locator('#trainerButton').tap();assert.equal(await p.locator('#trainerRope').count(),0);await p.locator('#closeTrainer').tap();
 await p.evaluate(()=>{world.recordDexCapture('paras');world.storyState().defeated={...world.storyState().defeated,oddish:true};openDex();$('dexSearch').value='';dexList();});
 assert.equal(await p.locator('#dexList [data-dexid="46"] .dexCaughtBall').count(),1);
 assert.equal(await p.locator('#dexList [data-dexid="43"] .dexCaughtBall').count(),0);
 assert.equal(await p.locator('#dexList [data-dexid="46"] img.portrait').evaluate(el=>getComputedStyle(el).borderRadius),'8px');
 await p.locator('#dexList [data-dexid="46"]').tap();await p.waitForFunction(()=>!!$('dexDetail').querySelector('.dexWalkSprite')?.dataset.walkKey);
 const dexFrame=await p.locator('.dexWalkSprite').getAttribute('data-walk-key');await p.waitForFunction(k=>$('dexDetail').querySelector('.dexWalkSprite')?.dataset.walkKey!==k,dexFrame);
 assert.equal(await p.locator('#dexDetail .dexCaughtBall').count(),1);await p.locator('#closeDex').tap();await p.waitForFunction(()=>!dexWalkRaf);
 await p.setViewportSize({width:844,height:390});await p.evaluate(()=>openPokemonInfo(0));const scroll=await p.evaluate(()=>{const r=$('infoMoves'),l=$('infoLeftPane');const before=l.scrollTop;r.scrollTop=r.scrollHeight;return {right:r.scrollTop>0,rightHeight:r.clientHeight,leftUnchanged:l.scrollTop===before};});assert(scroll.right&&scroll.rightHeight>100&&scroll.leftUnchanged,JSON.stringify(scroll));await p.locator('#closePokemonInfo').tap();
 assert.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/build28-owner-polish.json',JSON.stringify({animations,leash,icons:icons.map(({src,...x})=>x),physicalDevice:false},null,2));console.log('PASS owner polish: actual Normal/Shiny Walk, HUD/PC parity, viewport leash, new distinct tool icons and hamburger settings');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
