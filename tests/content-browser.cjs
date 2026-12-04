const {chromium}=require('./gameplay-browser.cjs'),path=require('path'),assert=require('assert'),{pathToFileURL}=require('url');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href);await page.waitForFunction(()=>document.body.dataset.ready==='true');
 // Real input regression on both viewport orientations: tap/keyboard 7,
 // long-press/menu selection and the map click must preserve the exact lock.
 const prepareLock=()=>page.evaluate(async()=>{
  paused=true;world.team[0].key='pikachu';world.team[0].level=50;world.summoned=true;world.setAutoAttack(false);
  await D.world.around(1011,995,7);Object.assign(world.player,{x:1011,y:995,z:7});world.placePet();world.wild=[];world._sourceMonsters=true;world.petOrder=null;
  const base={...world.player},clear=[];
  for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const p={x:base.x+dx,y:base.y+dy,z:7};if((dx||dy)&&world.canWalk(p.x,p.y,p.z)&&!world.safe(p)&&!world.occupiedNpc(p.x,p.y,p.z)&&!world.fieldTarget(p.x,p.y,p.z)&&world.lineOfSight(base,p))clear.push(p);}
  let pair=null;for(const p of clear){for(const q of clear){if(p.x===q.x&&p.y===q.y)continue;if(world.distance(world.pet,p)>3||world.distance(world.pet,q)>3)continue;if(world.findPathFrom(world.pet,q.x,q.y,q.z,4000,(x,y)=>x===q.x&&y===q.y).length){pair=[p,q];break;}}if(pair)break;}
  if(!pair)throw Error('No valid Other test tiles');const [p,q]=pair,t=world.spawnLocal('rattata',25,p,{peaceful:true});if(!t)throw Error('Cannot spawn target');
  Object.assign(t,{hp:1000,maxHp:1000,wanderAt:Infinity,stepAt:Infinity,nextSkillAt:Infinity,attackAt:0});
  world.nextBasic=world.nextPetStep=Infinity;world.selectTarget(t.id);world._otherQATarget=t;world._otherQAPoint=q;world._otherAutoBefore=world.autoAttack;skillSignature='';teamSignature='';paused=false;motion.clear();renderUI();draw();
 });
 const assertLock=()=>page.evaluate(()=>world.target===world._otherQATarget);
 const touchPoint=()=>page.evaluate(()=>{const p=world._otherQAPoint,[x,y]=screen(p.x,p.y,p.z),r=canvas.getBoundingClientRect();return {x:r.left+(x+16)*zoom*r.width/canvas.width,y:r.top+(y+16)*zoom*r.height/canvas.height};});
 for(const [width,height] of [[844,390],[390,844]]){
  await page.setViewportSize({width,height});await prepareLock();
  await page.locator('#otherButton').tap();assert(await assertLock(),'tap lost target');assert.equal(await page.locator('#otherButton').getAttribute('aria-pressed'),'true');
  await page.locator('#otherButton').tap();assert(await assertLock(),'disarm lost target');
  await page.keyboard.press('F7');assert(await assertLock(),'keyboard Other lost target');assert.equal(await page.locator('#otherButton').getAttribute('aria-pressed'),'true');
  await page.keyboard.press('F7');assert(await assertLock());
  await page.locator('#otherButton').dispatchEvent('pointerdown',{pointerId:1,pointerType:'touch'});await page.waitForTimeout(650);await page.locator('#otherButton').dispatchEvent('pointerup',{pointerId:1,pointerType:'touch'});
  assert(await page.locator('#fieldDialog').isVisible());assert(await assertLock(),'long press lost target');
  await page.locator('#fieldCommands button').filter({hasText:'Ra lệnh đến điểm'}).tap();assert(await assertLock(),'menu lost target');
  assert.equal(await page.locator('#otherButton').getAttribute('aria-pressed'),'true');
  const point=await touchPoint();await page.touchscreen.tap(point.x,point.y);
  assert(await page.evaluate(()=>world.target===world._otherQATarget&&!!world.petOrder),'map order lost target');
  await page.evaluate(()=>{world.cancelTarget();world._otherQATarget=null;world._otherQAPoint=null;});
 }
 console.log('PASS Other preserves target on actual touch/keyboard/menu/map orders in portrait and landscape');
 await page.setViewportSize({width:844,height:390});
 await page.evaluate(()=>{world.team[0].key='charizard';world.team[0].level=80;world.addItem(13088,1);world.addItem(805,1);world.addItem(2120,1);world.petOrder=null;skillSignature='';teamSignature='';renderUI();});
 await page.locator('#otherButton').dispatchEvent('pointerdown',{pointerId:1,pointerType:'touch'});await page.waitForTimeout(650);await page.locator('#otherButton').dispatchEvent('pointerup',{pointerId:1,pointerType:'touch'});assert(await page.locator('#fieldDialog').isVisible());assert((await page.locator('#fieldCommands').textContent()).includes('Bay'));assert(await page.evaluate(()=>{const r=$('fieldDialog').getBoundingClientRect();return paused&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;}),'Field menu clipped');await page.screenshot({path:path.resolve(__dirname,'../test-results/v0100-field-commands.png')});
 await page.locator('#fieldCommands button').filter({hasText:'Bay'}).first().tap();assert(await page.evaluate(()=>world.travelState()?.mode==='fly'&&!world.summoned));assert(await page.evaluate(()=>world.endTravel()));
 await page.evaluate(async()=>{world.team[0].key='elder charizard';teamSignature='';renderUI();const im=nativeImage('outfits',world.form().sourceLook);if(!im.complete)await new Promise(resolve=>{im.onload=resolve;im.onerror=resolve;});teamSignature='';renderUI();openPokemonInfo(0);});assert((await page.locator('#infoName').textContent()).includes('Elder Charizard'));await page.screenshot({path:path.resolve(__dirname,'../test-results/v0100-native-form.png')});await page.locator('#closePokemonInfo').tap();
 await page.evaluate(async()=>{const previous={...world.player};world.nativeEffect(125,world.pet,2000);const im=nativeImage('effects',125);if(!im.complete)await new Promise(resolve=>{im.onload=resolve;im.onerror=resolve;});draw();if(!world.nativeEffects.some(e=>e.id===125))throw Error('Missing Thunder Shock FX');Object.assign(world.player,previous);});
 for(const [width,height]of [[390,844],[844,390]]){await page.setViewportSize({width,height});await page.waitForFunction(()=>{const s=document.documentElement.style,v=visualViewport;return Math.abs(parseFloat(s.getPropertyValue('--ui-width'))-(v?.width||innerWidth))<1&&Math.abs(parseFloat(s.getPropertyValue('--ui-height'))-(v?.height||innerHeight))<1;});await page.evaluate(()=>openFieldCommands());assert(await page.evaluate(()=>{const r=$('fieldDialog').getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;}));await page.locator('#closeField').tap();}
 await page.evaluate(async()=>{
  const npc=world.npcs.find(n=>n.id==='campaign-agatha');
  await D.world.around(npc.x,npc.y,npc.z);
  const point=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>({x:npc.x+dx,y:npc.y+dy,z:npc.z})).find(p=>world.canWalk(p.x,p.y,p.z)&&!world.occupiedNpc(p.x,p.y,p.z));
  if(!point)throw Error('No walkable Agatha approach');
  Object.assign(world.player,point);world.placePet();
  Object.assign(world.storyState().storage,{50008:1,50009:99});
  world.summoned=false;
  openNpc(npc.id);
 });
 const agathaBattle=page.getByRole('button',{name:'Thanh tẩy Dark Abra'});
 await agathaBattle.tap();
 assert(await page.locator('#npcDialog').isVisible());
 assert(await page.evaluate(()=>!world.gymBattle));
 await page.evaluate(()=>{world.summoned=true;world.placePet();});
 await agathaBattle.tap();
 assert(await page.evaluate(()=>world.gymBattle?.team.length===1));
 await page.evaluate(()=>{
  world.damage(world.target,999);world.tick(1);
  world.addItem(2361,999999);openNpc('campaign-agatha');
 });
 const agathaReward=page.getByRole('button',{name:'Nhận thưởng',exact:true});
 await agathaReward.tap();
 assert(await page.evaluate(()=>world.storageValue(50008)===2));
 await page.evaluate(()=>world.removeItem(2361,1));
 await agathaReward.tap();
 assert(await page.evaluate(()=>world.storageValue(50008)===3&&world.itemCount(2361)===999999));
 assert.equal(await agathaReward.count(),0);
 await page.locator('#closeNpc').tap();
 console.log('PASS Agatha touch dialogue, one remaining opponent and retryable one-time reward');
 assert.deepEqual(errors,[]);console.log('PASS touch Other long-press, unclipped field menu, native Fly/dismount, converted native portrait and original skill-effect image loading');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
