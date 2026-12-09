'use strict';
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[],remote=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/i.test(r.url()))remote.push(r.url());});
 await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);await page.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 const inventory=await page.evaluate(async()=>{
  const rows=D.shinyRules.covered.filter(r=>r.id<=151),counts={};let decoded=0,portraits=0;
  if(rows.length!==151||!D.shinyRules.kantoComplete)throw Error('Incomplete Kanto Shiny catalog');
  for(const r of rows){
   counts[r.artSource]=(counts[r.artSource]||0)+1;
   const form=world.catalog[r.shiny];if(!form?.shiny||form.dexBase!==r.key)throw Error('Wrong form '+r.key);
   if(r.artSource==='spritecollab'){
    const a=shinyFallbackArt(form);if(!a||portrait(form)!==a.portrait||form.sourceLook!==null)throw Error('Wrong Shiny portrait '+r.key);
    const p=new Image();p.src=a.portrait;await p.decode();if(p.naturalWidth!==40||p.naturalHeight!==40)throw Error('Portrait '+r.key);portraits++;p.removeAttribute('src');
    for(const m of Object.values(a.animations)){const im=new Image();im.src=m.src;await im.decode();if(im.naturalWidth!==m.w*m.n||im.naturalHeight!==m.h*8)throw Error('Bad Shiny sheet '+r.key);decoded++;im.removeAttribute('src');}
   }else{const m=D.content.outfits[r.look],im=new Image();im.src=m.src;await im.decode();if(im.naturalWidth!==m.w*m.n||im.naturalHeight!==m.h*4)throw Error('Bad original Shiny sheet '+r.key);decoded++;im.removeAttribute('src');}
  }
  return {counts,decoded,portraits};
 });
 assert.deepEqual(inventory.counts,{'spritecollab':49,'archive-alternate':44,'archive-named':58});assert.equal(inventory.decoded,298);assert.equal(inventory.portraits,49);
 const rendering=await page.evaluate(async()=>{
  const s=world.catalog['shiny pikachu'],a=shinyFallbackArt(s),loaded={};
  for(const name of ['Idle','Walk','Attack','Hurt']){const im=shinyFallbackImage(s,name);await im.decode();loaded[name]=im;}
  const actor={...world.player,dir:2,facing8:0,alive:true,sizeScale:1},calls=[],old=ctx.drawImage;
  ctx.drawImage=function(im,...args){if(Object.values(loaded).includes(im))calls.push({name:Object.keys(loaded).find(n=>loaded[n]===im),args});return old.call(this,im,...args);};
  try{
   for(let d=0;d<8;d++){actor.facing8=d;const pose=shinyFallbackPose(s,actor,true,world.clock);if(!drawShinyFallbackCreature(s,100,100,actor,true))throw Error('Missing draw direction '+d);const call=calls.at(-1);if(call.name!=='Walk'||call.args[1]!==d*pose.meta.h||call.args[4]!==116-pose.anchor[0]||call.args[5]!==130-pose.anchor[1])throw Error('Wrong frame/offset '+d);}
   actor.facing8=0;actor.actionUntil=world.clock+1000;actor.actionBorn=world.clock;actor.actionMove={distance:4};drawShinyFallbackCreature(s,100,100,actor,false);if(calls.at(-1).name!=='Attack')throw Error('Attack sheet');
   actor.actionUntil=0;actor.hurtUntil=world.clock+1000;actor.hurtBorn=world.clock;drawShinyFallbackCreature(s,100,100,actor,false);if(calls.at(-1).name!=='Hurt')throw Error('Hurt sheet');
   actor.hurtUntil=0;actor.fainted=true;drawShinyFallbackCreature(s,100,100,actor,false);if(calls.at(-1).name!=='Hurt'||calls.at(-1).args[0]!==a.animations.Hurt.w*(a.animations.Hurt.n-1))throw Error('Fainted frame');
   actor.fainted=false;const before=calls.length;drawCreature(actor,s,s.name,100,'#d9b13e',false,'shiny-browser-fixture');if(calls.length<=before)throw Error('Map renderer did not draw external Shiny art');
  }finally{ctx.drawImage=old;}
  const geometry=creatureSizeGeometry(actor,s,'shiny-browser-fixture');if(!geometry?.fallback||geometry.width<=0||geometry.height<=0||!Number.isFinite(geometry.scale))throw Error('Shiny geometry');
  const walking=ownedWalkingPortrait(s,0);if(!walking?.key.startsWith('shiny-pmd:pikachu:')||!walking.url.startsWith('data:image/png'))throw Error('Shiny walking preview');
  let palette=shinyAuraColor(s);if(!palette){const time=world.clock;world.clock+=1;palette=shinyAuraColor(s);world.clock=time;}if(!palette?.startsWith('rgb('))throw Error('Shiny aura');
  return {directions:8,actions:['Idle','Walk','Attack','Hurt'],map:true,walking:true,palette,geometry:geometry.measurement};
 });
 await page.screenshot({path:'test-results/shiny-runtime-browser.png'});
 // Exercise the actual placed Eltie service in the built mobile UI.
 const fossilFixture=await page.evaluate(async()=>{
  const npc=world.npcs.find(n=>n.script==='eltie.lua'&&n.name==='Eltie');if(!npc)throw Error('Missing restored Eltie');
  await D.world.around(npc.x,npc.y,npc.z);
  const calendar=world.gameCalendar.bind(world);world.gameCalendar=()=>({...calendar(),minute:720});
  const spot=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:npc.x+dx,y:npc.y+dy,z:npc.z})).find(p=>world.canWalk(p.x,p.y,p.z)&&!world.occupiedNpc(p.x,p.y,p.z)&&world.canTalkFrom(npc.id,p));
  if(!spot)throw Error('No legal Eltie approach');
  Object.assign(world.player,spot);world.path=[];world.placePet();world.shinyRandom=()=>.05;world.addItem(2135,1);
  const initial={coins:world.coins,team:world.team.length,stock:world.itemCount(2135),quest:world.storageValue(50005)};
  if(!openNpc(npc.id))throw Error('Unable to open Eltie');
  return initial;
 });
 await page.waitForFunction(()=>document.querySelector('[data-fossil-id="2135"]')?.disabled===false&&document.querySelector('#originalConversation p'));
 assert.equal(await page.locator('[data-fossil-service] button').count(),3);assert.match(await page.locator('[data-fossil-id="2135"]').textContent(),/Shiny 5%/);
 assert(await page.locator('[data-fossil-id="2140"]').isDisabled());
 await page.locator('[data-fossil-id="2135"]').tap();
 const recovered=await page.evaluate(()=>({coins:world.coins,team:world.team.length,stock:world.itemCount(2135),quest:world.storageValue(50005),key:world.team.at(-1).key,level:world.team.at(-1).level,dex:world.dexUnlocked('omanyte'),message:document.querySelector('.fossilReceipt').textContent,original:!!document.querySelector('#originalConversation p')}));
 assert.equal(recovered.coins,fossilFixture.coins);assert.equal(recovered.team,fossilFixture.team+1);assert.equal(recovered.stock,fossilFixture.stock-1);assert.equal(recovered.quest,fossilFixture.quest);assert.equal(recovered.key,'omanyte');assert.equal(recovered.level,5);assert(recovered.dex&&recovered.original&&recovered.message.includes('Omanyte'));
 assert(await page.locator('[data-fossil-id="2135"]').isDisabled());
 assert(await page.evaluate(()=>{const saved=new BBTKCore.World(D,JSON.parse(JSON.stringify(world.save())));return saved.dexUnlocked('omanyte')&&saved.team.some(m=>m.key==='omanyte')&&saved.itemCount(2135)===0;}));
 await page.screenshot({path:'test-results/fossil-eltie-browser.png'});
 console.log('PASS real Eltie service, original dialogue retained, touch conversion, dex and save1',JSON.stringify(recovered));
 // Candidate quality service has its own view within the existing paused Coliseum dialog.
 await page.evaluate(()=>{closeNpc();world.cancelTarget();world.pendingCast=null;world.givePokemon(D.shinyRules.byBase.pikachu,5);const m=world.team.at(-1);m.shinyPower=29;world.addItem(2145,1);world.shinyRandom=()=>0;openColiseum();});
 await page.locator('#shinyQualityOpen').tap();assert(await page.evaluate(()=>paused&&$('coliseumDialog').open&&!$('coliseumJoin')&&$('coliseumHeading').textContent==='Nâng phẩm chất Shiny'));
 await page.locator('#shinyCrystalExchange').tap();
 assert.equal(await page.evaluate(()=>world.itemCount(BBTKShinyUpgrade.ID)),1);
 const quality=page.locator('[data-shiny-quality-index]').filter({hasText:'29%'});assert.equal(await quality.count(),1);
 await quality.tap();assert(await page.locator('#shinyUpgradeConfirm').isVisible());assert.match(await page.locator('#shinyUpgradeConfirm').textContent(),/5%/);
 // Touch's compatibility click can clear DOM focus after the synthetic pointerup.
 // Assert focus via actual gamepad edges in the independent controller fixture below.
 await page.locator('#shinyUpgradeCancel').tap();assert(await page.locator('#shinyUpgradeConfirm').isHidden());assert.equal(await page.evaluate(()=>world.itemCount(BBTKShinyUpgrade.ID)),1);
 await quality.tap();await page.evaluate(()=>{world.shinyRandom=()=>.05;});await page.locator('#shinyUpgradeConfirm').tap();assert(await page.evaluate(()=>world.shinyPower(world.team.at(-1))===29&&world.itemCount(BBTKShinyUpgrade.ID)===0),'Failed roll consumes one crystal without reducing power');
 await page.evaluate(()=>{world.addItem(2145,1);world.shinyRandom=()=>0;});await page.locator('#shinyQualityBack').tap();assert(await page.locator('#coliseumJoin').isVisible());await page.locator('#shinyQualityOpen').tap();await page.locator('#shinyCrystalExchange').tap();await quality.tap();
 await page.locator('#shinyUpgradeConfirm').tap();
 assert(await page.evaluate(()=>world.shinyPower(world.team.at(-1))===30&&world.itemCount(BBTKShinyUpgrade.ID)===0));
 assert(await page.locator('[data-shiny-quality-index]').filter({hasText:'MAX'}).isDisabled());
 assert(await page.evaluate(()=>{const loaded=new BBTKCore.World(D,JSON.parse(JSON.stringify(world.save())));return loaded.shinyPower(loaded.team.at(-1))===30&&loaded.itemCount(BBTKShinyUpgrade.ID)===0;}));
 await page.screenshot({path:'test-results/shiny-quality-coliseum.png'});
 await page.locator('#shinyQualityBack').tap();assert(await page.locator('#coliseumJoin').isVisible());assert(await page.locator('#shinyQualityOpen').isVisible());await page.locator('#coliseumClose').tap();
 console.log('PASS Shiny quality actual touch exchange and explicit confirmation, MAX at 30%');
 assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
 // Independent square-handheld gamepad fixture exercises the real poll/edge path.
 const pad=await browser.newPage({viewport:{width:360,height:360}}),padErrors=[];pad.on('pageerror',e=>padErrors.push(e.message));
 await pad.addInitScript(()=>{window.qaPads=[{id:'Xbox Wireless Controller',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array(17).fill(0)}];Object.defineProperty(navigator,'getGamepads',{value:()=>qaPads});});
 await pad.goto(pathToFileURL(path.resolve('dist/index.html')).href);await pad.waitForFunction(()=>document.body.dataset.ready==='true'&&!padState.blocked&&!document.querySelector('#characterDialog')?.open);
 async function neutral(){await pad.evaluate(()=>{qaPads[0].buttons.fill(0);window.releaseAt=performance.now();});await pad.waitForFunction(()=>padState.last>releaseAt&&!padState.blocked&&!padState.previous.some(Boolean));}
 async function press(i,hold=60){await neutral();await pad.evaluate(i=>qaPads[0].buttons[i]=1,i);await pad.waitForFunction(i=>padState.previous[i],i);await pad.waitForTimeout(hold);await neutral();}
 const focused=()=>pad.evaluate(()=>document.activeElement.id||document.activeElement.dataset.shinyQualityIndex||'');
 await pad.evaluate(()=>{closeOwnedWindows();world.wild=[];world.cancelTarget();world.givePokemon(D.shinyRules.byBase.pikachu,5);world.team.at(-1).shinyPower=29;world.addItem(BBTKShinyUpgrade.DIAMOND,2);world.shinyRandom=()=>0;openColiseum();});await neutral();
 await pad.evaluate(()=>padMenuFocus($('shinyQualityOpen')));await press(0);assert.equal(await focused(),'shinyCrystalExchange');
 await press(0);assert.equal(await pad.evaluate(()=>world.itemCount(BBTKShinyUpgrade.ID)),1);
 // Use the actual directional traversal rather than invoking an upgrade handler.
 await press(13);assert(await pad.evaluate(()=>document.activeElement.hasAttribute('data-shiny-quality-index')));
 await press(0,350);assert.equal(await focused(),'shinyUpgradeConfirm');assert.equal(await pad.evaluate(()=>world.itemCount(BBTKShinyUpgrade.ID)),1,'Held select must not confirm');
 await press(1);assert(await pad.evaluate(()=>document.activeElement.hasAttribute('data-shiny-quality-index')));assert.equal(await pad.evaluate(()=>world.itemCount(BBTKShinyUpgrade.ID)),1,'Controller cancel must not spend');
 await press(0);assert.equal(await focused(),'shinyUpgradeConfirm');await press(0,350);assert.equal(await pad.evaluate(()=>world.shinyPower(world.team.at(-1))),30);assert.equal(await pad.evaluate(()=>world.itemCount(BBTKShinyUpgrade.ID)),0);assert.equal(await focused(),'shinyCrystalExchange');
 await press(1);assert.equal(await focused(),'shinyQualityOpen');assert(await pad.locator('#coliseumJoin').isVisible());await press(1);assert(await pad.locator('#coliseumDialog').isHidden());
 assert.deepEqual(padErrors,[]);await pad.close();console.log('PASS actual simulated controller edges: focus, held confirm guard, cancel, MAX and Back at square resolution');
 console.log('SHINY_BROWSER_RUNTIME '+JSON.stringify({inventory,rendering,remoteRequests:remote.length,physicalHandheld:false}));
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
