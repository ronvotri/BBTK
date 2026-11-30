const {chromium}=require('playwright');
const path=require('path'),fs=require('fs'),assert=require('assert'),{pathToFileURL}=require('url');
const OUT=path.resolve(__dirname,'../dist'),REPORTS=path.resolve(__dirname,'../test-results');fs.mkdirSync(REPORTS,{recursive:true});
(async()=>{
 const browser=await chromium.launch({...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{}),headless:true,args:['--disable-background-networking','--disable-component-update']});
 const records=[];
 try{
  for(const [name,width,height,mobile]of [['phone-portrait',390,844,true],['phone-landscape',844,390,true],['tablet',768,1024,true],['desktop',1280,900,false]]){
   if(process.argv[2]&&name!==process.argv[2])continue;
   const context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,acceptDownloads:true});
   await context.route(/^https?:\/\//,route=>route.abort());
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(pathToFileURL(path.join(OUT,'index.html')).href);await page.waitForFunction(()=>document.body.dataset.ready==='true',{timeout:30000});
   const layout=await page.evaluate(()=>({width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,stage:document.getElementById('stage').getBoundingClientRect().toJSON(),coarse:matchMedia('(pointer:coarse)').matches}));
   assert.equal(layout.width,width);assert(!layout.overflow,'Horizontal overflow '+name);
   if(mobile){
    assert.equal(Math.round(layout.stage.width),width);assert(layout.coarse);assert(await page.locator('#movePad').isVisible());
    for(const id of ['movePad','autoAttackButton','touchQuest']){const r=await page.locator('#'+id).boundingBox();assert(r.x>=0&&r.y>=0&&r.x+r.width<=width+1&&r.y+r.height<=height+1,id+' outside viewport '+name);if(id!=='movePad')assert(r.height>=44);}
    const initialSteps=await page.evaluate(()=>world.steps);
    await page.locator('#touchQuest').tap();assert(await page.locator('#npcDialog').isVisible());const nr=await page.locator('#npcDialog').boundingBox();assert(nr.y>=0&&nr.y+nr.height<=height+1);await page.locator('#closeNpc').tap();await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>world.steps),initialSteps,'Closing dialogue caused a ghost map tap');
    const cdp=await context.newCDPSession(page),pad=await page.locator('#movePad').boundingBox(),x=pad.x+pad.width/2+28,y=pad.y+pad.height/2;
    await page.evaluate(()=>{window.__pointerTrail=[];for(const type of ['pointerdown','pointerup','pointercancel'])document.addEventListener(type,e=>window.__pointerTrail.push({type,id:e.pointerId,kind:e.pointerType,target:e.target.id,button:e.target.closest('button')?.className}),true);});
    const steps=await page.evaluate(()=>world.steps);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x,y}]});await page.waitForTimeout(750);
    if(await page.evaluate(()=>world.steps)<=steps)console.log(name,await page.evaluate(({x,y})=>({paused,touch:{...touchState},player:{...world.player},hit:document.elementFromPoint(x,y)?.outerHTML,trail:window.__pointerTrail}),{x,y}));
    assert(await page.evaluate(()=>world.steps)>steps,'Touch movement did not advance '+name);
    await page.evaluate(()=>{window.__castTaps=0;const original=world.cast.bind(world);world.cast=index=>{window.__castTaps++;return original(index);};});
    const skill=await page.locator('#skills .skill').first().boundingBox(),second={id:2,x:skill.x+skill.width/2,y:skill.y+skill.height/2};
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x,y},second]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[second]});
    await page.waitForTimeout(150);
    if(await page.evaluate(()=>window.__castTaps)!==1){await page.screenshot({path:path.join(REPORTS,'touch-failure.png')});console.log(await page.evaluate(()=>window.__pointerTrail));}
    assert.equal(await page.evaluate(()=>window.__castTaps),1,'Skill tap was lost while joystick held');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});assert(await page.evaluate(()=>touchState.dx===0&&touchState.dy===0&&touchState.pointerId===null));
    await page.locator('#menuButton').tap();assert(await page.evaluate(()=>mobileMenuOpen&&paused));const clock=await page.evaluate(()=>world.clock);await page.waitForTimeout(120);assert.equal(await page.evaluate(()=>world.clock),clock);
    if(name==='phone-portrait'){
     await page.locator('[data-tab="settings"]').tap();
     const downloadPromise=page.waitForEvent('download');await page.locator('#mobileSave').tap();const download=await downloadPromise;assert(download.suggestedFilename().endsWith('.json'));
     const imported=await page.evaluate(()=>({...world.save(),coins:37}));await page.locator('#saveFile').setInputFiles({name:'save.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(imported))});await page.waitForFunction(()=>world.coins===37);
    }else await page.locator('#drawerShade').tap({position:{x:3,y:3}});
    await page.locator('#dexButton').tap();assert(await page.locator('#dex').isVisible());await page.locator('#dexSearch').fill('25');assert((await page.locator('#dexDetail').textContent()).includes('Chưa mở'));await page.evaluate(()=>{world.damage({name:'pikachu',hp:1,maxHp:1,alive:true,x:world.player.x,y:world.player.y,z:world.player.z},999);dexList();});assert((await page.locator('#dexDetail').textContent()).includes('Pikachu'));
    const dr=await page.locator('#dex').boundingBox();assert(dr.x>=0&&dr.y>=0&&dr.x+dr.width<=width+1&&dr.y+dr.height<=height+1);
    await page.screenshot({path:path.join(REPORTS,name+'-pokedex.png')});await page.locator('#closeDex').tap();
    if(name==='phone-portrait'){
     await page.setViewportSize({width:844,height:390});await page.waitForTimeout(100);assert(await page.locator('#movePad').isVisible());assert(await page.evaluate(()=>!mobileMenuOpen&&touchState.dx===0));await page.setViewportSize({width,height});
    }
   }else{assert(!await page.locator('#movePad').isVisible());assert(await page.locator('#menuButton').isVisible());assert(!await page.locator('#sidePanel').isVisible());await page.locator('#menuButton').click();assert(await page.evaluate(()=>paused));await page.locator('#closeMenu').click();}
   await page.screenshot({path:path.join(REPORTS,name+'.png')});assert.equal(errors.length,0,errors.join('\n'));records.push({name,width,height,mobile,passed:true});await context.close();
  }
 }finally{await browser.close();}
 fs.writeFileSync(path.join(REPORTS,'mobile-browser-tests.json'),JSON.stringify(records,null,2));console.log(JSON.stringify(records));
})().catch(error=>{console.error(error);process.exitCode=1;});
