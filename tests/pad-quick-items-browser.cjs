const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('./gameplay-browser.cjs');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{window.qaPads=[];Object.defineProperty(navigator,'getGamepads',{value:()=>qaPads});});await p.goto(process.env.BBTK_TEST_URL||pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true');
 async function neutral(){await p.evaluate(()=>{qaPads[0].buttons.fill(0);window.releasedAt=performance.now();});await p.waitForFunction(()=>padState.last>releasedAt&&!padState.blocked&&!padState.previous.some(Boolean));}
 async function connect(id,mapping){await p.evaluate(({id,mapping})=>{qaPads=[{id,index:0,connected:true,mapping,axes:[0,0,0,0],buttons:Array(17).fill(0)}];},{id,mapping});await p.waitForFunction(id=>padState.id===id&&!padState.blocked,id);}
 async function button(i){await neutral();await p.evaluate(i=>qaPads[0].buttons[i]=1,i);await p.waitForFunction(i=>padState.previous[i],i);await neutral();}
 async function chord(slot,hold=80,modifier=7){await neutral();await p.evaluate(m=>qaPads[0].buttons[m]=1,modifier);await p.waitForFunction(m=>padState.previous[m],modifier);await p.evaluate(i=>qaPads[0].buttons[i]=1,slot);await p.waitForFunction(i=>padState.previous[i],slot);await p.waitForTimeout(hold);await neutral();}
 await connect('Xbox Wireless Controller','standard');await p.evaluate(()=>{closeOwnedWindows();paused=false;window.items=[];window.casts=[];window.shortcuts=[];window.realQuick=activateQuickSlot;window.realCast=requestCombatSkill;window.realShortcut=performGameShortcut;activateQuickSlot=i=>items.push(i);requestCombatSkill=i=>casts.push(i);performGameShortcut=id=>shortcuts.push(id);for(let i=0;i<6;i++)world.itemsState().quickSlots[i]=2274;});
 const families=[];for(const [id,mapping]of [['Xbox Wireless Controller','standard'],['Nintendo Switch Pro Controller','standard'],['Sony DualSense 054c','standard'],['Android Chrome raw fixture','']]){
  await connect(id,mapping);await p.evaluate(()=>{items=[];casts=[];shortcuts=[];});for(let i=0;i<6;i++)await chord(i);assert.deepEqual(await p.evaluate(()=>items),[0,1,2,3,4,5],id+' six items includes both shoulder buttons');assert.deepEqual(await p.evaluate(()=>casts),[],id+' item chord cannot cast');
  for(let i=0;i<6;i++)await chord(i,50,6);assert.deepEqual(await p.evaluate(()=>shortcuts),['bag','party','dex','map','trainer','journal'],id+' L2 layer');assert.equal(await p.evaluate(()=>items.length),6,'L2 never uses items');
  await button(4);await button(5);assert.deepEqual(await p.evaluate(()=>casts),[4,5],'L1/R1 remain skills outside trigger layers');families.push(id);
 }

 const analogCases=[
  {id:'Xbox shallow trigger values',mapping:'standard',rest:[0,0,0,0]},
  {id:'Android six axes bipolar',mapping:'',rest:[0,0,-1,0,0,-1],triggerAxes:[2,5]},
  {id:'Android eight axes bipolar',mapping:'',rest:[0,0,-1,0,0,-1,0,0],triggerAxes:[2,5]},
  {id:'Android25 six axes bipolar',mapping:'',rest:[0,0,0,-1,-1,0],triggerAxes:[3,4]},
  {id:'Android25 eight axes bipolar',mapping:'',rest:[0,0,0,-1,-1,0,0,0],triggerAxes:[3,4]}
 ];
 for(const device of analogCases){
  await p.evaluate(device=>{qaPads=[{id:device.id,index:0,connected:true,mapping:device.mapping,axes:device.rest.slice(),buttons:Array(17).fill(0)}];items=[];casts=[];shortcuts=[];},device);
  await p.waitForFunction(id=>padState.id===id&&!padState.blocked,device.id);
  const release=async()=>{await p.evaluate(rest=>{qaPads[0].axes=rest.slice();qaPads[0].buttons.fill(0);window.releasedAt=performance.now();},device.rest);await p.waitForFunction(()=>padState.last>releasedAt&&!padState.blocked&&!padState.previous.some(Boolean));};
  for(const modifier of [7,6])for(let slot=0;slot<6;slot++){
   await release();await p.evaluate(({device,modifier})=>{if(device.triggerAxes)qaPads[0].axes[device.triggerAxes[modifier-6]]=-.6;else qaPads[0].buttons[modifier]={pressed:false,value:.2};},{device,modifier});await p.waitForFunction(m=>padState.previous[m],modifier);
   await p.evaluate(slot=>qaPads[0].buttons[slot]=1,slot);await p.waitForFunction(slot=>padState.previous[slot],slot);await release();
  }
  assert.deepEqual(await p.evaluate(()=>items),[0,1,2,3,4,5],device.id+' partial R2 uses six items');assert.deepEqual(await p.evaluate(()=>shortcuts),['bag','party','dex','map','trainer','journal'],device.id+' partial L2 uses six shortcuts');assert.deepEqual(await p.evaluate(()=>casts),[],device.id+' never leaks a normal skill');
 }
 await connect('Xbox Wireless Controller','standard');
 await p.evaluate(async()=>{activateQuickSlot=realQuick;requestCombatSkill=realCast;performGameShortcut=realShortcut;await D.world.around(1011,995,7);world.wild=[];world._sourceMonsters=true;world.tick=()=>{};Object.assign(world.player,{x:1011,y:995,z:7});world.placePet();motion.clear();world.balls=20;world.team[0].level=100;world.team[0].hp=100;window.ballSpots=[];for(let y=993;y<=997;y++)for(let x=1009;x<=1013;x++)if(world.canWalk(x,y,7)&&!world.safe({x,y,z:7})&&!world.occupiedNpc(x,y,7)&&(x!==1011||y!==995)&&world.lineOfSight(world.player,{x,y,z:7}))ballSpots.push({x,y,z:7});if(ballSpots.length<2)throw Error('Missing legal source capture spots');window.savedRandom=Math.random;Math.random=()=>0;for(let i=0;i<6;i++)world.itemsState().quickSlots[i]=2147;world.path=[];draw();});
 // Each trigger+slot edge is one explicit manual throw. Holding the trigger,
 // holding the slot, releasing, and later neutral frames must never repeat it.
 for(let i=0;i<6;i++){
  const before=await p.evaluate(()=>{world.wild=[];armedBallSlot=null;const a=world.spawnLocal('pidgey',5,ballSpots[0]),c=world.spawnLocal('caterpie',5,ballSpots[1]);world.damage(a,999);world.damage(c,999);world.selectTarget(c.id);window.expectedCapture=c;window.unselectedCapture=a;renderUI();draw();return{balls:world.itemCount(2147),effects:world.captureEffects.length};});
  await chord(i,350);await p.waitForFunction(n=>world.captureEffects.length===n+1,before.effects);assert.equal(await p.evaluate(()=>world.itemCount(2147)),before.balls-1,'Exactly one ball per slot edge '+i);assert(await p.evaluate(()=>unselectedCapture.fainted),'Selected KO is used before another available KO');assert.equal(await p.evaluate(()=>armedBallSlot),i,'Ball slot stays selected for the next manual throw');await p.waitForTimeout(80);assert.equal(await p.evaluate(()=>world.captureEffects.length),before.effects+1,'No idle/release repeat');
 }
 // Already-armed same slot must throw, rather than toggle/cancel aiming.
 const again=await p.evaluate(()=>{world.wild=[];const w=world.spawnLocal('pidgey',5,ballSpots[0]);world.damage(w,999);world.selectTarget(w.id);return world.itemCount(2147);});await chord(5);assert.equal(await p.evaluate(()=>world.itemCount(2147)),again-1);
 const alive=await p.evaluate(()=>{world.wild=[];const w=world.spawnLocal('pidgey',5,ballSpots[0]);world.selectTarget(w.id);return world.itemCount(2147);});await chord(0);assert.equal(await p.evaluate(()=>world.itemCount(2147)),alive,'Living target never spends a ball');assert(await p.evaluate(()=>world.wild[0].alive));
 // Touch still selects a ball without issuing a throw, even with a KO present.
 await p.evaluate(()=>{world.damage(world.wild[0],999);armedBallSlot=null;renderUI();});const touchBefore=await p.evaluate(()=>world.itemCount(2147));await p.locator('.quickItem[data-slot="0"]').click();assert.equal(await p.evaluate(()=>world.itemCount(2147)),touchBefore);assert.equal(await p.evaluate(()=>armedBallSlot),0);
 await p.evaluate(()=>{Math.random=savedRandom;});assert.deepEqual(errors,[]);const result={families,sixItems:true,sixShortcuts:true,shallowAnalogLayouts:analogCases.map(d=>d.id),shouldersRemainSlots5And6:true,manualBallChords:7,heldNoRepeat:true,selectedKOFirst:true,livingNoConsumption:true,touchSelectionUnchanged:true,physicalController:false,errors};fs.writeFileSync('test-results/pad-quick-items-browser.json',JSON.stringify(result,null,2));console.log('PASS six trigger item/shortcut slots, shoulder skills, explicit KO-only one-shot controller ball throws and unchanged touch aiming',JSON.stringify(result));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
