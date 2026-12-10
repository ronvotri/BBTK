'use strict';
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[],remote=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/i.test(r.url()))remote.push(r.url());});
 await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);await page.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 const inventory=await page.evaluate(async()=>{
  const rows=D.shinyRules.covered.filter(r=>r.id<=151);let decoded=0,portraits=0,drawPairs=0,animatedActions=0;const distinct=new Set();
  const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
  assert(rows.length===151&&D.shinyRules.kantoComplete,'Incomplete Kanto Shiny');
  for(const r of rows){
   const form=world.catalog[r.shiny],normal=world.catalog[r.key],art=shinyPmdArt(form);
   assert(r.artSource==='spritecollab-pmd'&&r.look===null&&form.shiny&&form.sourceLook===null&&form.shinyPmdKey===r.key&&!form.shinyFallbackKey&&art.id===r.id,'Wrong Shiny identity '+r.key);
   assert(portrait(form)===art.portrait&&portrait(normal)===art.normalPortrait,'Wrong Normal/Shiny face portrait '+r.key);
   assert(pokemonBodySprite(form)===art.shinyBody.src&&pokemonBodySprite(normal)===art.normalBody.src,'Wrong PC body '+r.key);
   const nFace=new Image();nFace.src=art.normalPortrait;await nFace.decode();assert(nFace.naturalWidth===40&&nFace.naturalHeight===40,'Normal face dimensions '+r.key);nFace.removeAttribute('src');
   for(const [species,body]of [[normal,art.normalBody],[form,art.shinyBody]]){
    const im=new Image();im.src=body.src;await im.decode();assert(im.naturalWidth===body.w&&im.naturalHeight===body.h,'Body dimensions '+species.key);
    const m={key:species.key,level:5,hp:100},card=pcCard(m,0);assert(card.querySelector('img').src===body.src,'Actual PC card body '+species.key);im.removeAttribute('src');
   }
   const p=new Image();p.src=art.portrait;await p.decode();assert(p.naturalWidth===40&&p.naturalHeight===40,'Portrait dimensions '+r.key);portraits++;p.removeAttribute('src');
   const anim=D.pkmsvvSprites[r.id];assert(Object.keys(art.animations).sort().join(',')===Object.keys(anim).sort().join(','),'Missing action '+r.key);
   for(const [name,m]of Object.entries(anim)){
    const s=art.animations[name];assert(['w','h','n','r','ax','ay'].every(k=>s[k]===m[k])&&JSON.stringify(s.d)===JSON.stringify(m.d),'Frame layout '+r.key+'/'+name);
    const normalImage=pmdImage(r.id,name),shinyImage=shinyPmdImage(form,name);
    assert(normalImage!==shinyImage&&shinyImage.src===s.src&&normalImage.src===m.src,'Normal/Shiny cache collision '+r.key+'/'+name);
    await Promise.all([normalImage.decode(),shinyImage.decode()]);assert(shinyImage.naturalWidth===m.w*m.n&&shinyImage.naturalHeight===m.h*m.r,'Shiny sheet '+r.key+'/'+name);decoded++;
    if(name==='Idle')for(const [sheet,body]of [[normalImage,art.normalBody],[shinyImage,art.shinyBody]]){
     const im=new Image();im.src=body.src;await im.decode();const [x,y]=body.bounds;
     const c=document.createElement('canvas');c.width=body.w;c.height=body.h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(sheet,x,y,body.w,body.h,0,0,body.w,body.h);const actual=g.getImageData(0,0,body.w,body.h).data;g.clearRect(0,0,body.w,body.h);g.drawImage(im,0,0);const thumb=g.getImageData(0,0,body.w,body.h).data;assert(actual.every((v,i)=>v===thumb[i]),'PC body pixel mismatch '+r.key);im.removeAttribute('src');
    }
    const savedClock=world.clock,clock=10000,total=m.d.reduce((x,y)=>x+y,0),samples=[[0,m.d[0]/.12],[m.n-1,(total-m.d.at(-1)/2)/.06]],calls=[],old=ctx.drawImage;
    ctx.drawImage=function(im,...args){if(im===normalImage||im===shinyImage)calls.push({variant:im===normalImage?'normal':'shiny',args,transform:[this.getTransform().a,this.getTransform().b,this.getTransform().c,this.getTransform().d,this.getTransform().e,this.getTransform().f],alpha:this.globalAlpha});return old.call(this,im,...args);};
    try{
     for(let d=0;d<m.r;d++)for(const [expectedFrame,age] of samples){
      const actor={...world.player,dir:2,facing8:d,fainted:false,actionUntil:0,hurtUntil:0,actionBorn:0,hurtBorn:0};
      world.clock=name==='Idle'||name==='Walk'?age:clock;
      if(name==='Attack'||name==='Shoot'){actor.actionBorn=clock-age;actor.actionUntil=clock+1000;actor.actionMove={distance:name==='Shoot'?4:1};}
      if(name==='Hurt'){actor.hurtBorn=clock-age;actor.hurtUntil=clock+1000;}
      const moving=name==='Walk',before=calls.length;
      assert(drawPmdCreature(normal,80,80,actor,moving)&&drawPmdCreature(form,80,80,actor,moving),'Draw failure '+r.key+'/'+name);
      assert(calls.length===before+2,'Wrong texture used '+r.key+'/'+name);const [n,sh]=calls.slice(-2);
      assert(n.variant==='normal'&&sh.variant==='shiny'&&JSON.stringify(n.args)===JSON.stringify(sh.args)&&JSON.stringify(n.transform)===JSON.stringify(sh.transform)&&n.alpha===sh.alpha,'Different normal/Shiny draw '+r.key+'/'+name);
      assert(n.args[1]===d*m.h,'Wrong direction '+r.key+'/'+name);assert(n.args[0]===expectedFrame*m.w,'Wrong animation frame '+r.key+'/'+name+' expected '+expectedFrame+' got '+n.args[0]/m.w);
      distinct.add(r.key+':'+name+':'+d+':'+n.args[0]);drawPairs++;
     }
     if(name==='Hurt'){const actor={...world.player,facing8:0,fainted:true,actionUntil:0,hurtUntil:0};const before=calls.length;drawPmdCreature(normal,80,80,actor,false);drawPmdCreature(form,80,80,actor,false);assert(calls.length===before+2&&JSON.stringify(calls.at(-2).args)===JSON.stringify(calls.at(-1).args)&&JSON.stringify(calls.at(-2).transform)===JSON.stringify(calls.at(-1).transform),'Different faint frame '+r.key);}
    }finally{ctx.drawImage=old;world.clock=savedClock;}
    if(m.n>1)animatedActions++;
    // Test each species lazily rather than retaining the whole decoded dex.
    releasePmdImage(r.id+':'+name,normalImage);
   }
   const actor={...world.player,dir:2,facing8:0,sizeScale:1,actionUntil:0,hurtUntil:0,fainted:false};
   const ns=creatureSizeGeometry(actor,normal,'shiny-size-probe'),ss=creatureSizeGeometry(actor,form,'shiny-size-probe');
   if(!ns.look)for(const k of ['width','height','scale','originX','originY','factor','referenceLook','referenceHeight'])assert(ns[k]===ss[k],'Different normal geometry '+r.key+'/'+k);
  }
  return {species:rows.length,archiveRuntime:0,decoded,portraits,drawPairs,animatedActions,distinctDrawFrames:distinct.size};
 });
 assert.equal(inventory.species,151);assert.equal(inventory.archiveRuntime,0);assert.equal(inventory.portraits,151);assert.equal(inventory.decoded,755,'Every currently packed Kanto animation must decode');assert(inventory.drawPairs>6000&&inventory.animatedActions>0);
 const rendering=await page.evaluate(async()=>{
  const results=[];
  for(const key of ['oddish','clefairy','clefable','pikachu','charizard','ditto','mewtwo']){
   const s=world.catalog['shiny '+key],n=world.catalog[key],art=shinyPmdArt(s);
   const images={};for(const name of Object.keys(art.animations)){const im=shinyPmdImage(s,name);await im.decode();images[name]=im;}
   const actor={...world.player,dir:2,facing8:0,alive:true,sizeScale:1,actionUntil:0,hurtUntil:0,fainted:false};
   const old=ctx.drawImage,oldOutfit=world.sourceVisualOutfit,calls=[];
   const archive=D.content.shinyLookEvidence?.byBase[key]||D.content.shinyAlternateEvidence?.byBase[key];
   ctx.drawImage=function(im,...args){if(Object.values(images).includes(im))calls.push({name:Object.keys(images).find(k=>images[k]===im),args});return old.call(this,im,...args);};
   try{
    // Even a legacy stored/native look must not override ordinary Shiny.
    if(archive)world.sourceVisualOutfit=()=>archive;
    drawCreature(actor,s,s.name,100,'#d9b13e',false,'shiny-pmd-fixture:'+key,true);
    if(!calls.some(c=>c.name==='Idle'))throw Error('Actual map renderer did not use new Shiny '+key);
   }finally{ctx.drawImage=old;world.sourceVisualOutfit=oldOutfit;}
   const normalWalk=await pmdImage(n.id,'Walk').decode().then(()=>ownedWalkingPortrait(n,0));
   const walk=ownedWalkingPortrait(s,0);if(!walk?.key.startsWith('shiny-pmd:')||walk.frame!==normalWalk?.frame||walk.url===normalWalk?.url)throw Error('Walking preview '+key);
   let palette=shinyAuraColor(s);if(!palette){const t=world.clock;world.clock+=1;palette=shinyAuraColor(s);world.clock=t;}if(!palette?.startsWith('rgb('))throw Error('Shiny aura '+key);
   results.push({key,map:true,walking:true,palette});
  }
  return {species:results,normalDrawPath:true};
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
