const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{window.BBTK_NATIVE_CONTAINER='android';window.BBTKNativeHost={safeAreaInsets:()=>JSON.stringify({top:28,left:0,right:0,bottom:0}),updateStatus:()=>JSON.stringify({build:15,latestBuild:15,phase:'current',enabled:true,auto:true,ready:false}),update(){},isFullscreen:()=>true};});
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 const rects=()=>p.evaluate(()=>{const r=e=>{const q=e.getBoundingClientRect();return {x:q.x,y:q.y,w:q.width,h:q.height,right:q.right,bottom:q.bottom};},id=i=>r($(i)),rows=s=>[...document.querySelectorAll(s)].map(r);return{portrait:document.body.classList.contains('touch-portrait-v2'),landscape:document.body.classList.contains('touch-landscape-v2'),square:document.body.classList.contains('square-ui'),stage:id('stage'),portraitBox:id('allyHUD'),party:id('partyButton'),minimap:id('miniMapButton'),menus:rows('#hudShortcuts button:not([hidden])').filter(x=>x.w>0),menu:id('menuButton'),quick:rows('#quickItems .quickItem'),skills:rows('#skills .skill'),other:id('otherButton'),auto:id('autoAttackButton'),context:id('contextActions'),joy:id('movePad'),opacity:getComputedStyle($('movePad')).opacity};});
 const overlaps=(a,c)=>a.x<c.right-.5&&a.right>c.x+.5&&a.y<c.bottom-.5&&a.bottom>c.y+.5;
 const bounds=(a,w,h)=>assert(a.x>=-1&&a.y>=-1&&a.right<=w+1&&a.bottom<=h+1,JSON.stringify(a));
 const report=[];
 for(const [w,h]of [[320,740],[390,844],[430,932],[768,1024]]){await p.setViewportSize({width:w,height:h});const r=await rects();assert(r.portrait&&!r.landscape&&!r.square);assert(Math.abs(r.stage.y)<1&&Math.abs(r.stage.h-h)<1,'Canvas must cover entire viewport');assert(r.minimap.y>=28&&r.portraitBox.y>=28,'HUD must honor cutout');let prior=r.minimap;assert.equal(r.menus.length,5);assert(!overlaps(r.portraitBox,r.minimap)&&!overlaps(r.party,r.minimap),'Portrait or party overlaps minimap');for(const m of [...r.menus,r.menu]){assert(!overlaps(m,r.portraitBox)&&!overlaps(m,r.party),'Portrait or party overlaps menu');assert(m.y>=prior.bottom+3,'Menu must be vertical');assert(Math.abs((m.x+m.w/2)-(r.minimap.x+r.minimap.w/2))<2,'Menu column center');prior=m;bounds(m,w,h);}
 assert.equal(r.quick.length,6);assert.equal(r.skills.length,6);for(const row of [r.quick,r.skills]){for(let i=0;i<row.length;i++){bounds(row[i],w,h);assert(Math.abs(row[i].y-row[0].y)<1);if(i)assert(row[i].x>=row[i-1].right);assert(!overlaps(row[i],r.joy));}}
 assert(r.quick[0].bottom<=r.skills[0].y&&r.skills[0].bottom<=r.other.y&&r.other.y-r.skills[0].bottom<=8&&Math.abs(r.auto.y-r.other.y)<1&&r.other.right<r.auto.x,'Other and Auto must hug the combat row');bounds(r.other,w,h);bounds(r.auto,w,h);assert(!overlaps(r.auto,r.joy)&&!overlaps(r.other,r.joy));if(r.context.h)assert(r.context.bottom<=r.quick[0].y);assert(r.opacity==='0');
 if(w===390)await p.screenshot({path:'test-results/touch-v2-portrait.png'});report.push({w,h,portrait:true});}
 // Verify simultaneous target/cast, toast, tracked quest and loot in one
 // rendered stack. Temporarily expose only the HUD nodes in the test page.
 for(const [w,h]of [[320,740],[390,844],[430,932],[768,1024]]){
  await p.setViewportSize({width:w,height:h});
  await p.waitForFunction(()=>{const a=document.querySelector('.allyCluster').getBoundingClientRect(),s=$('portraitHudStack').getBoundingClientRect();return Math.abs(s.top-a.bottom-5)<=2;});
  const layout=await p.evaluate(()=>{
   const target=$('targetHUD'),toast=$('mobileToast'),quest=$('questTracker'),loot=$('lootFeed'),body=$('target');
   const before={targetHidden:target.hidden,toastHidden:toast.hidden,questHidden:quest.hidden,questOpen:quest.open,html:body.innerHTML,toast:toast.textContent};
   const line=document.createElement('div');line.className='lootLine';line.textContent='Đã nhặt vật phẩm';
   try{
    target.hidden=false;body.innerHTML='<div>Caterpie · 100% HP</div><div class="hp"><i style="width:100%"></i></div><div class="targetCastStatus">Đang chờ thi triển · Scratch</div>';
    toast.hidden=false;toast.textContent='Không tìm được lối đi tới ô đó.';quest.hidden=false;quest.open=false;loot.append(line);
    const rect=e=>{const q=e.getBoundingClientRect();return {x:q.x,y:q.y,w:q.width,h:q.height,right:q.right,bottom:q.bottom};};
    const cast=getComputedStyle(body.querySelector('.targetCastStatus'));
    return {party:rect($('partyButton')),stack:rect($('portraitHudStack')),target:rect(target),toast:rect(toast),quest:rect(quest),loot:rect(loot),dock:rect($('dock')),menu:rect($('miniMapButton')),color:cast.color,background:cast.backgroundColor,font:cast.fontWeight};
   }finally{target.hidden=before.targetHidden;toast.hidden=before.toastHidden;quest.hidden=before.questHidden;quest.open=before.questOpen;body.innerHTML=before.html;toast.textContent=before.toast;line.remove();}
  });
  assert(layout.stack.y>=layout.party.bottom+4&&layout.stack.right<=layout.menu.x-2,'Left stack avoids party and minimap');
  const rows=[layout.target,layout.toast,layout.quest,layout.loot];for(let i=0;i<rows.length;i++){assert(rows[i].h>0,'HUD fixture visible');bounds(rows[i],w,h);if(i)assert(rows[i].y>=rows[i-1].bottom+4,'Left HUD rows overlap');}
  assert(layout.loot.bottom<=layout.dock.y-3,'Left stack must stay above combat dock');
  assert.equal(layout.color,'rgb(105, 65, 11)');assert.equal(layout.background,'rgb(255, 241, 205)');assert(+layout.font>=600,'Queued cast must be readable');
  report.push({w,h,leftHud:true,readableCast:true});
 }
 await p.setViewportSize({width:390,height:844});
 const cutout=async(left,right)=>{await p.evaluate(({left,right})=>window.dispatchEvent(new CustomEvent('bbtk-native-safe-area',{detail:{top:28,left:0,right:0,bottom:0,viewportWidth:390,topCutouts:[{left,right,top:0,bottom:28}]}})),{left,right});};
 await cutout(175,215);await p.waitForFunction(()=>$('allyHUD').getBoundingClientRect().top<=4&&$('miniMapButton').getBoundingClientRect().top<=4);
 await cutout(18,54);await p.waitForFunction(()=>$('allyHUD').getBoundingClientRect().top>=28&&$('miniMapButton').getBoundingClientRect().top<=4);
 await p.evaluate(()=>window.dispatchEvent(new CustomEvent('bbtk-native-safe-area',{detail:{top:28,left:0,right:0,bottom:0,viewportWidth:999,topCutouts:[{left:175,right:215,top:0,bottom:28}]}})));
 await p.waitForFunction(()=>$('allyHUD').getBoundingClientRect().top>=28&&$('miniMapButton').getBoundingClientRect().top>=28);
 report.push({centerCutout:true,cornerCutout:true,unknownGeometryFallback:true});

 await p.evaluate(()=>window.dispatchEvent(new CustomEvent('bbtk-native-safe-area',{detail:{top:0,left:24,right:24,bottom:0}})));
 for(const [w,h]of [[844,390],[960,432],[1180,540],[640,300]]){await p.setViewportSize({width:w,height:h});const r=await rects();assert(r.landscape&&!r.portrait&&!r.square);assert.equal(r.opacity,'0');for(const row of [r.quick,r.skills]){assert.equal(row.length,6);for(const a of row){bounds(a,w,h);assert(!overlaps(a,r.joy));}}bounds(r.auto,w,h);bounds(r.other,w,h);assert(r.auto.bottom<=r.other.y&&Math.abs(r.auto.x-r.other.x)<1);if(w>=844)assert(r.skills[0].w>=50,'Landscape combat buttons should be larger');assert(r.other.right<=w-24+1&&r.joy.x>=24);report.push({w,h,landscape:true});}
 await p.setViewportSize({width:844,height:390});const session=await p.context().newCDPSession(p);
 await p.evaluate(()=>{closeOwnedWindows();world.wild=[];world.path=[];world.cancelTarget();world.nextBasic=Infinity;world._sourceMonsters=true;window.__mapTapCalls=0;window.__realMapTap=handleMapTap;handleMapTap=(...args)=>{window.__mapTapCalls++;return __realMapTap(...args);};resetTouch();});
 const dragStart={id:81,x:220,y:215};await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[dragStart]});assert.equal((await rects()).opacity,'0','No stick until movement');await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...dragStart,x:dragStart.x+30}]});
 await p.waitForFunction(()=>touchState.dx===1&&$('movePad').classList.contains('stick-floating')&&getComputedStyle($('movePad')).opacity==='1');
 await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForFunction(()=>touchState.pointerId===null&&touchState.dx===0&&getComputedStyle($('movePad')).opacity==='0');assert.equal(await p.evaluate(()=>__mapTapCalls),0,'Drag must not generate map tap');
 await p.touchscreen.tap(220,215);assert.equal(await p.evaluate(()=>__mapTapCalls),1,'Short tap still selects/moves on map');
 const r=await rects();await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:82,x:r.joy.x+r.joy.w/2+28,y:r.joy.y+r.joy.h/2}]});await p.waitForFunction(()=>touchState.dx===1&&getComputedStyle($('movePad')).opacity==='1');await p.screenshot({path:'test-results/touch-v2-landscape-active.png'});await session.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await p.waitForFunction(()=>touchState.pointerId===null&&getComputedStyle($('movePad')).opacity==='0');await p.screenshot({path:'test-results/touch-v2-landscape-idle.png'});
 await p.evaluate(()=>window.dispatchEvent(new CustomEvent('bbtk-native-safe-area',{detail:{top:0,left:0,right:0,bottom:0}})));await p.setViewportSize({width:640,height:640});const square=await rects();assert(square.square&&!square.portrait&&!square.landscape);assert(Math.abs(square.skills[0].w-52.8)<.3);assert.equal(square.opacity,'0');
 // Same hidden/floating behavior on portrait and square, while leaving ordinary taps intact.
 for(const [w,h]of [[390,844],[640,640]]){
  await p.setViewportSize({width:w,height:h});await p.evaluate(()=>{resetTouch();world.wild=[];world.path=[];world.cancelTarget();});
  const g=await rects();assert.equal(g.opacity,'0');
  const point=await p.evaluate(()=>{const r=canvas.getBoundingClientRect();for(let y=r.top+r.height*.45;y<r.bottom-130;y+=20)for(let x=r.left+r.width*.23;x<r.left+r.width*.40;x+=10)if(document.elementFromPoint(x,y)===canvas&&document.elementFromPoint(x+30,y)===canvas)return {x:Math.round(x),y:Math.round(y)};throw Error('No unoccluded left map region');});const start={id:83,...point};
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]});
  await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...start,x:start.x+30}]});
  await p.waitForFunction(()=>touchState.dx===1&&$('movePad').classList.contains('stick-floating')&&getComputedStyle($('movePad')).opacity==='1');
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.waitForFunction(()=>touchState.pointerId===null&&touchState.dx===0&&getComputedStyle($('movePad')).opacity==='0');
  report.push({w,h,hiddenFloatingStick:true});
 }
 // Reproduce the native emulator's missing coarse pointer, not just a mobile Chrome context.
 const mousePage=await b.newPage({viewport:{width:412,height:732},hasTouch:false,isMobile:false});
 const mouseErrors=[];mousePage.on('pageerror',e=>mouseErrors.push(e.message));
 const gameUrl=pathToFileURL(path.resolve('dist/index.html')).href;
 try{
  await mousePage.goto(gameUrl);await mousePage.waitForFunction(()=>document.body.dataset.ready==='true');
  assert.equal(await mousePage.evaluate(()=>matchMedia('(pointer:coarse)').matches),false);
  assert.equal(await mousePage.evaluate(()=>document.body.classList.contains('touch-layout')),false,'Ordinary desktop must not become touch UI');
  await mousePage.addInitScript(()=>{window.BBTK_NATIVE_CONTAINER='android';window.BBTKNativeHost={safeAreaInsets:()=>JSON.stringify({top:0,left:0,right:0,bottom:0}),updateStatus:()=>JSON.stringify({build:18,latestBuild:18,phase:'current',enabled:true,auto:true,ready:false}),update(){},isFullscreen:()=>true};});
  await mousePage.reload();await mousePage.waitForFunction(()=>document.body.dataset.ready==='true');
  const nativeReport=[];
  for(const [w,h,mode] of [[412,732,'portrait'],[732,412,'landscape'],[1180,540,'landscape'],[640,640,'square'],[412,732,'portrait']]){
   await mousePage.setViewportSize({width:w,height:h});
   await mousePage.waitForFunction(({w,h,mode})=>{
    const v=visualViewport,r=$('stage').getBoundingClientRect(),c=document.body.classList;
    return Math.abs(v.width-w)<2&&Math.abs(v.height-h)<2&&c.contains('touch-layout')&&c.contains('square-ui')===(mode==='square')&&c.contains('touch-portrait-v2')===(mode==='portrait')&&c.contains('touch-landscape-v2')===(mode==='landscape')&&Math.abs(r.top-v.offsetTop)<2&&Math.abs(r.left-v.offsetLeft)<2&&Math.abs(r.width-v.width)<2&&Math.abs(r.height-v.height)<2&&getComputedStyle($('movePad')).opacity==='0';
   },{w,h,mode});
   assert.equal(await mousePage.evaluate(()=>matchMedia('(pointer:coarse)').matches),false,'Regression must exercise non-coarse Android');
   nativeReport.push({w,h,mode});
  }
  report.push({nativeNonCoarse:nativeReport,desktopUnchanged:true});
  assert.deepEqual(mouseErrors,[]);
 }finally{await mousePage.close();}
 assert.deepEqual(errors,[]);fs.writeFileSync('test-results/touch-layout-browser.json',JSON.stringify({report,floatingDrag:true,ordinaryTap:true,cutoutSimulation:true,squarePreserved:true,physicalPhone:false},null,2));console.log('PASS portrait vertical menu and combat rows, native cutout simulation, bigger landscape buttons, floating joystick drag and tap isolation, square profile unchanged');
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
