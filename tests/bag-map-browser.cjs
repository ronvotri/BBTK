const {chromium}=require('./gameplay-browser.cjs'),assert=require('assert'),path=require('path'),fs=require('fs'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href);await page.waitForFunction(()=>document.body.dataset.ready==='true');
  assert.equal(await page.locator('#quickItems .quickItem').count(),6);
  await page.locator('.quickItem').first().tap();assert(await page.evaluate(()=>paused&&$('itemPicker').open));
  await page.locator('.pickerItem').filter({hasText:'Potion'}).first().tap();assert(await page.evaluate(()=>!paused&&world.itemsState().quickSlots[0]===2274));
  await page.evaluate(()=>{world.safe=()=>false;world.team[0].hp=40;renderUI();});await page.locator('.quickItem').first().tap();assert(await page.evaluate(()=>world.team[0].hp===60&&world.itemCount(2274)===2));
  await page.reload();await page.waitForFunction(()=>document.body.dataset.ready==='true');assert(await page.evaluate(()=>world.itemsState().quickSlots[0]===2274&&world.itemCount(2274)===2));
  await page.locator('#bagButton').tap();await page.waitForFunction(()=>$('bagGrid').childElementCount>=2);
  assert(await page.locator('.bagItem[data-item="2274"] img').isVisible());await page.locator('.bagItem[data-item="2274"]').tap();assert((await page.locator('#bagDetail').textContent()).includes('Số lượng: 2'));
  fs.mkdirSync(path.resolve(__dirname,'../test-results'),{recursive:true});await page.screenshot({path:path.resolve(__dirname,'../test-results/v008-pokebag-mobile.png')});
  await page.locator('#closeBag').tap();await page.locator('#menuButton').tap();await page.locator('#fullscreenButton').tap();await page.waitForFunction(()=>!!document.fullscreenElement||document.getElementById('fullscreenStatus').textContent.includes('chưa cho'));assert(await page.evaluate(()=>!!document.fullscreenElement||$('fullscreenStatus').textContent.includes('chưa cho')));if(await page.evaluate(()=>!!document.fullscreenElement)){await page.locator('#fullscreenButton').tap();await page.waitForFunction(()=>!document.fullscreenElement);}
  await page.locator('#closeMenu').tap();await page.locator('#miniMapButton').tap();assert(await page.evaluate(()=>paused&&$('worldMap').open));
  await page.waitForFunction(()=>$('mapStatus').textContent.includes('Vị trí của bạn'),{},{timeout:60000});assert(await page.evaluate(()=>$('fullMap').width===$('mapViewport').clientWidth&&mapBitmaps.size===1));
  const beforeZoom=await page.evaluate(()=>mapScale);await page.locator('#mapZoomIn').tap();assert(await page.evaluate(()=>mapScale)>beforeZoom);await page.screenshot({path:path.resolve(__dirname,'../test-results/v008-full-map.png')});
  await page.locator('#mapFloor').selectOption('6');await page.waitForFunction(()=>$('mapStatus').textContent.startsWith('Lầu 1'),{},{timeout:60000});const markerAt=()=>page.evaluate(()=>{const g=$('fullMap').getContext('2d'),arc=g.arc,calls=[];g.arc=function(...v){if(this.fillStyle==='#7df7f0')calls.push(v);return arc.apply(this,v);};try{paintOverview();}finally{g.arc=arc;}return{calls,playerFloor:$('fullMap').dataset.playerFloor,viewFloor:$('fullMap').dataset.viewFloor};});assert.equal((await markerAt()).calls.length,1,'Player marker on actual upper-floor map');await page.locator('#mapFloor').selectOption('8');await page.waitForFunction(()=>$('mapStatus').textContent.startsWith('Hầm 1'),{},{timeout:60000});assert.equal((await markerAt()).calls.length,1,'Player marker on actual basement map');
  const allFloors=await page.evaluate(()=>{const before=JSON.stringify(world.storyState().exploredMap),original=new Map(mapBitmaps),selected=$('mapFloor').value,base=mapBitmaps.get(Number(selected)),g=$('fullMap').getContext('2d'),arc=g.arc;let markers=0;try{for(let z=0;z<16;z++){mapBitmaps.set(z,base);$('mapFloor').value=String(z);let calls=0;g.arc=function(...v){if(this.fillStyle==='#7df7f0')calls++;return arc.apply(this,v);};fitOverview();if(calls!==1)throw Error('Missing/duplicate player marker on viewed floor '+z);const x=mapOffsetX+(world.player.x-base.worldBounds.x)*mapScale,y=mapOffsetY+(world.player.y-base.worldBounds.y)*mapScale,pixel=g.getImageData(Math.round(x),Math.round(y),1,1).data;if(pixel[0]!==125||pixel[1]!==247||pixel[2]!==240)throw Error('Player marker hidden by map labels/fog');markers++;}}finally{g.arc=arc;mapBitmaps.clear();for(const [k,v]of original)mapBitmaps.set(k,v);$('mapFloor').value=selected;fitOverview();}if(before!==JSON.stringify(world.storyState().exploredMap))throw Error('Cross-floor marker revealed terrain');return markers;});assert.equal(allFloors,16,'All floor render states tested with shared bitmap fixture; upper/basement terrain built separately');
  await page.locator('#mapCenter').tap();await page.waitForFunction(()=>Number($('mapFloor').value)===world.player.z&&$('fullMap').dataset.viewFloor===String(world.player.z)&&!$('mapStatus').dataset.loading);await page.locator('#closeMap').tap();assert(await page.evaluate(()=>!paused));
  // Map opening defaults to the surface even when standing deep underground;
  // the actual-floor center action is explicit and reopening resets the view.
  const prior=await page.evaluate(async()=>{const before={player:{...world.player},pet:{...world.pet}};paused=true;await D.world.around(1273,964,9);Object.assign(world.player,{x:1273,y:964,z:9});world.placePet();openWorldMap();return before;});
  await page.waitForFunction(()=>$('mapFloor').value==='7'&&$('fullMap').dataset.viewFloor==='7'&&$('fullMap').dataset.playerFloor==='9'&&!$('mapStatus').dataset.loading,{},{timeout:60000});
  assert(await page.evaluate(()=>$('mapStatus').textContent.includes('Hầm 2')));
  await page.locator('#mapCenter').tap();await page.waitForFunction(()=>$('mapFloor').value==='9'&&$('fullMap').dataset.viewFloor==='9'&&!$('mapStatus').dataset.loading,{},{timeout:60000});
  await page.locator('#closeMap').tap();await page.locator('#miniMapButton').tap();
  await page.waitForFunction(()=>$('mapFloor').value==='7'&&$('fullMap').dataset.viewFloor==='7'&&!$('mapStatus').dataset.loading,{},{timeout:60000});
  await page.locator('#closeMap').tap();
  await page.evaluate(async before=>{Object.assign(world.player,before.player);Object.assign(world.pet,before.pet);await D.world.around(world.player.x,world.player.y,world.player.z);},prior);
  assert(await page.evaluate(()=>{const calls=[],ellipse=ctx.ellipse;ctx.ellipse=function(...args){calls.push(args);return ellipse.apply(this,args);};try{const position={...world.pet};drawCreature(position,world.form(),'',100,'#fff',false,'shadow-test',true);drawCreature({...position,fainted:true},world.form(),'',0,'#fff',false,'shadow-test',true);}finally{ctx.ellipse=ellipse;}return calls.length===1;}),'Only living Pokemon cast shadows; fainted Pokemon keep no gray shadow');
  assert(await page.evaluate(()=>getComputedStyle($('miniMap')).borderRadius==='50%'));
  // Uniform terrain isolates raster gaps from actual tile artwork, at a fractional camera offset.
  const seam=await page.evaluate(()=>{
   paused=true;const im=document.createElement('canvas');im.width=im.height=32;const g=im.getContext('2d');g.fillStyle='#47b367';g.fillRect(0,0,32,32);const at=atlases.push(im)-1;D.images.__seam={atlas:at,x:0,y:0,w:32,h:32,dx:0,dy:0,ground:true};
   D.tiles={};for(let y=world.player.y-30;y<=world.player.y+30;y++)for(let x=world.player.x-30;x<=world.player.x+30;x++)D.tiles[BBTKCore.key(x,y,world.player.z)]={walk:true,art:['__seam']};
   world.wild=[];world.npcs=[];world.summoned=false;world.cancelTarget();
   // Test the seam at a deliberately fractional point in the combat zoom-out.
   updateWorldCamera();combatBlend=1;cameraReleaseAt=world.clock;world.clock+=660;const enabled=lightingEnabled,mode=$('lightPreviewAmbient').value;lightingEnabled=false;lightingRelease();motion.sample=()=>({...world.player,x:world.player.x+.347,y:world.player.y+.193,moving:true});draw();
   let gaps=0;for(let x=5;x<canvas.width-5;x++){const p=ctx.getImageData(x,Math.floor(canvas.height*.35),1,1).data;if(p[0]!==71||p[1]!==179||p[2]!==103)gaps++;}const sample=Array.from(ctx.getImageData(10,Math.floor(canvas.height*.35),1,1).data);
   // Official lighting intentionally changes RGB. Retain the strict unlit seam
   // assertion and independently require a uniform, correctly multiplied lit row.
   lightingEnabled=true;$('lightPreviewAmbient').value='75';draw();const ambient=BBTKLighting.previewAmbient('75',world.player.z,world.gameClockMs(),true),expected=[71,179,103].map(v=>Math.round(v*ambient/255));let litGaps=0;for(let x=5;x<canvas.width-5;x++){const p=ctx.getImageData(x,Math.floor(canvas.height*.35),1,1).data;if(expected.some((v,i)=>Math.abs(p[i]-v)>1))litGaps++;}lightingEnabled=enabled;$('lightPreviewAmbient').value=mode;lightingRelease();
   const transition=zoom/baseZoom;
   world.clock+=440;draw();
   return {transition,settled:zoom/baseZoom,gaps,litGaps,tilePixels:32*zoom,sample,floor:world.player.z};
  });assert.equal(seam.gaps,0,'Fractional camera left terrain seams');assert.equal(seam.litGaps,0,'Lighting left terrain seams or wrong uniform ambient');assert(seam.transition>1&&seam.transition<1.1);assert.equal(seam.settled,1);assert(Number.isInteger(seam.tilePixels));assert.deepEqual(errors,[]);
  console.log('PASS mobile Pokébag/picker/quick-use persistence, fullscreen or supported fallback, full-map floors/zoom/center/pause and seam-free fractional camera:',JSON.stringify(seam));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
