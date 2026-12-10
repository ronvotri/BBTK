'use strict';
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!$('characterDialog').open);
 const keys=await p.evaluate(()=>{world.tick=()=>{};world.wild=[];world.active=0;world.summoned=true;return ['metapod','butterfree','paras',D.shinyRules.covered.find(r=>r.key==='paras').shiny];});
 const animations=[];
 for(const key of keys){
  await p.evaluate(key=>{closeOwnedWindows();world.team[0].key=key;world.team[0].hp=100;world.placePet();renderUI();openPokemonInfo(0);},key);
  await p.waitForFunction(()=>!!$('infoPortrait').dataset.walkKey,null,{timeout:15000});
  const start=await p.evaluate(()=>$('infoPortrait').dataset.walkKey);
  await p.waitForFunction(start=>$('infoPortrait').dataset.walkKey!==start,start,{timeout:15000});
  const view=await p.evaluate(()=>({walk:$('infoPortrait').dataset.walkKey,detailNotFace:$('infoPortrait').src!==portrait(world.catalog[world.team[0].key]),radius:getComputedStyle($('infoPortrait')).borderRadius,face:$('allyPortrait').src===portrait(world.form()),body:pcCard(world.team[0],0).querySelector('img').src===pokemonBodySprite(world.catalog[world.team[0].key])}));assert(view.detailNotFace&&view.radius==='8px','Full body and rounded detail frame');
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
 await p.evaluate(()=>{world.recordDexCapture('paras');world.storyState().defeated={...world.storyState().defeated,oddish:true,metapod:true,butterfree:true};openDex();$('dexSearch').value='';dexList();});
 assert.equal(await p.locator('#dexList [data-dexid="46"] .dexCaughtBall').count(),1);
 assert.equal(await p.locator('#dexList [data-dexid="43"] .dexCaughtBall').count(),0);
 assert.equal(await p.locator('#dexList [data-dexid="46"] img.portrait').evaluate(el=>getComputedStyle(el).borderRadius),'8px');
 await p.locator('#dexList [data-dexid="46"]').tap();await p.waitForFunction(()=>!!$('dexDetail').querySelector('.dexWalkSprite')?.dataset.walkKey);
 const dexFrame=await p.locator('.dexWalkSprite').getAttribute('data-walk-key');await p.waitForFunction(k=>$('dexDetail').querySelector('.dexWalkSprite')?.dataset.walkKey!==k,dexFrame);
 assert.equal(await p.locator('#dexDetail .dexCaughtBall').count(),1);for(const key of ['metapod','butterfree']){await p.evaluate(key=>chooseDexEntry(key),key);await p.waitForFunction(()=>!!$('dexDetail').querySelector('.dexWalkSprite')?.dataset.walkKey,null,{timeout:15000});const frame=await p.locator('.dexWalkSprite').getAttribute('data-walk-key');await p.waitForFunction(k=>$('dexDetail').querySelector('.dexWalkSprite')?.dataset.walkKey!==k,frame,{timeout:15000});assert(await p.evaluate(()=>{const im=$('dexDetail').querySelector('.dexWalkSprite');return im.src!==portrait(world.catalog[selectedDex])&&getComputedStyle(im).borderRadius==='8px';}));}await p.locator('#closeDex').tap();await p.waitForFunction(()=>!dexWalkRaf);
 await p.setViewportSize({width:844,height:390});await p.evaluate(()=>openPokemonInfo(0));const scroll=await p.evaluate(()=>{const r=$('infoMoves'),l=$('infoLeftPane');const before=l.scrollTop;r.scrollTop=r.scrollHeight;return {right:r.scrollTop>0,rightHeight:r.clientHeight,leftUnchanged:l.scrollTop===before};});assert(scroll.right&&scroll.rightHeight>100&&scroll.leftUnchanged,JSON.stringify(scroll));await p.locator('#closePokemonInfo').tap();
 // Real Gamepad API events on square and landscape; do not set scrollTop to
 // simulate scrolling. Hold each direction and verify reversibility.
 await p.setViewportSize({width:360,height:360});await p.evaluate(()=>{window.qaPads=[{id:'Xbox Wireless Controller',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array(17).fill(0)}];Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>qaPads});world.team[0].key='butterfree';world.team[0].level=30;world.team[0].hp=100;world.summoned=true;world.placePet();openPokemonInfo(0);});
 async function neutral(){await p.evaluate(()=>{qaPads[0].buttons.fill(0);qaPads[0].axes.fill(0);window.qaRelease=performance.now();});await p.waitForFunction(()=>padState.last>qaRelease&&!padState.blocked&&!padState.previous.some(Boolean));}
 async function press(i,ms=90){await neutral();await p.evaluate(i=>qaPads[0].buttons[i]=1,i);await p.waitForFunction(i=>padState.previous[i],i);await p.waitForTimeout(ms);await neutral();}
 await neutral();await p.waitForFunction(()=>padState.menuScope===$('pokemonInfo'));assert.equal(await p.evaluate(()=>document.activeElement.id),'infoLeftPane');
 const squareBefore=await p.evaluate(()=>$('pokemonInfo').scrollTop);await press(13,900);const squareDown=await p.evaluate(()=>$('pokemonInfo').scrollTop);assert(squareDown>squareBefore+30,'D-pad scroll down from info pane');await press(12,1700);assert(await p.evaluate(()=>$('pokemonInfo').scrollTop<=1),'D-pad can return all the way to hero');
 await press(13,900);const pointerBefore=await p.evaluate(()=>$('pokemonInfo').scrollTop);assert(pointerBefore>30);await p.evaluate(()=>{const r=$('pokemonInfo').getBoundingClientRect();padState.cursor={x:r.left+r.width/2,y:r.top+r.height/2};qaPads[0].axes[3]=-1;});await p.waitForFunction(()=>$('pokemonInfo').scrollTop===0,null,{timeout:10000});await neutral();assert(await p.evaluate(()=>padState.menuPointer),'Right stick can scroll back without activating a button');
 await p.screenshot({path:'test-results/build28-owner-square-scroll-top.png'});
 // Build29: browsing another creature must not inherit scroll, move focus
 // to a stale pager, summon a reserve, or mutate the game clock/cooldown.
 await p.evaluate(()=>{world.givePokemon('charizard',30);});assert.equal(await p.evaluate(()=>world.team.length),2);
 await press(13,900);assert(await p.evaluate(()=>$('pokemonInfo').scrollTop>30));
 await press(7);assert.deepEqual(await p.evaluate(()=>({index:inspectedMember,active:world.active,scroll:$('pokemonInfo').scrollTop,focus:document.activeElement.id})),{index:1,active:0,scroll:0,focus:'infoLeftPane'});
 await press(6);assert.deepEqual(await p.evaluate(()=>({index:inspectedMember,scroll:$('pokemonInfo').scrollTop,focus:document.activeElement.id})),{index:0,scroll:0,focus:'infoLeftPane'});
 // A reserve summon attempted while the simulation is paused at a swap
 // cooldown is rejected with a small inline explanation, not a fake update.
 await p.evaluate(()=>{world.swapUntil=world.clock+1000;openPokemonInfo(1);});
 await p.locator('#infoSummon').tap();
 assert.equal(await p.evaluate(()=>world.active),0);
 assert(await p.locator('#pokemonInfo').isVisible());
 assert((await p.locator('#infoActionStatus').textContent()).includes('thời gian chờ đổi'));
 await p.evaluate(()=>{world.swapUntil=0;openPokemonInfo(0);});assert(!(await p.locator('#infoActionStatus').isVisible()));
 await p.locator('#closePokemonInfo').tap();await neutral();
 await p.setViewportSize({width:844,height:390});await p.evaluate(()=>openPokemonInfo(0));await neutral();await p.waitForFunction(()=>padState.menuScope===$('pokemonInfo'));await press(15);assert.equal(await p.evaluate(()=>document.activeElement.id),'infoMoves');const leftBefore=await p.evaluate(()=>$('infoLeftPane').scrollTop);await press(13,700);assert(await p.evaluate(()=>$('infoMoves').scrollTop>0),'Right skills pane scrolls by controller');await press(12,1700);assert(await p.evaluate(()=>$('infoMoves').scrollTop<=1),'Right skills pane returns to top');assert.equal(await p.evaluate(()=>$('infoLeftPane').scrollTop),leftBefore);
 // Re-enter the info dialog after the long upward hold, which may legitimately focus the header at the scroll boundary.
 await p.locator('#closePokemonInfo').tap();await neutral();await p.evaluate(()=>openPokemonInfo(0));await neutral();await press(15);assert.equal(await p.evaluate(()=>document.activeElement.id),'infoMoves');
 await press(13,700);assert(await p.evaluate(()=>$('infoMoves').scrollTop>0));await press(7);
 assert.deepEqual(await p.evaluate(()=>({index:inspectedMember,active:world.active,left:$('infoLeftPane').scrollTop,right:$('infoMoves').scrollTop,focus:document.activeElement.id})),{index:1,active:0,left:0,right:0,focus:'infoLeftPane'});
 await press(6);assert.equal(await p.evaluate(()=>inspectedMember),0);
 await p.locator('#closePokemonInfo').tap();await neutral();
 await p.evaluate(()=>{world.team[0].key='metapod';world.team[0].level=world.evolutionOptions(0).find(r=>r.level).level;world.addItem(13097,1);world.summoned=false;openPokemonInfo(0);});assert.equal(await p.locator('#infoEvolution button').count(),0);assert(await p.locator('#infoSummon').isVisible());await p.evaluate(()=>{world.summoned=true;world.placePet();renderPokemonInfo();});assert(await p.locator('#infoEvolution button').first().isVisible());await p.locator('#closePokemonInfo').tap();
 assert.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/build28-owner-polish.json',JSON.stringify({animations,leash,icons:icons.map(({src,...x})=>x),squareControllerScroll:{down:squareDown,returnedToTop:true,rightStickReturnedToTop:true},landscapeIndependentScroll:true,browseResetsBothPanes:true,swapCooldownInlineFeedback:true,summonedEvolutionUI:true,physicalDevice:false},null,2));console.log('PASS owner polish: actual Normal/Shiny Walk, HUD/PC parity, viewport leash, new distinct tool icons and hamburger settings');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
