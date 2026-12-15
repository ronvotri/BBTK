const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{chromium}=require('./gameplay-browser.cjs');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href);
  await page.waitForFunction(()=>document.body.dataset.ready==='true');
  const pixels=await page.evaluate(()=>{
   const check=(v,m)=>{if(!v)throw Error(m);};
   check(shaderPreviewRenderer===null&&$('shaderPreviewCanvas').hidden,'no startup GPU preview');
   const output=document.createElement('canvas'),r=new BBTKShaders.Renderer(output,D.nativeShaders);
   const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
   const pixel=(x=0)=>{const data=new Uint8Array(4);r.gl.readPixels(x,0,1,1,r.gl.RGBA,r.gl.UNSIGNED_BYTE,data);return Array.from(data);};
   const eq=(actual,expected)=>actual.every((v,i)=>Math.abs(v-expected[i])<=2);
   try{
    check(r.programs.size===4,'all four original shader pairs compiled and linked');
    const base=make(2,1),g=base.getContext('2d');g.fillStyle='rgb(20,40,60)';g.fillRect(0,0,2,1);
    const effect=make(2,2),e=effect.getContext('2d');e.fillStyle='rgb(128,64,32)';e.fillRect(0,0,2,2);
    r.setSource(base,'map',2,1);r.setEffect(effect);r.render('map_default');
    const normal=pixel();check(eq(normal,[20,40,60,255]),'default map pixel '+normal);
    r.render('map_rainbow',1);const rainbow=pixel();check(eq(rainbow,[148,104,92,255]),'original additive formula '+rainbow);
    const outfit=make(4,1),o=outfit.getContext('2d');o.fillStyle='rgb(100,100,100)';o.fillRect(0,0,2,1);o.fillStyle='rgb(255,0,0)';o.fillRect(2,0,1,1);
    r.setSource(outfit,'outfit',2,1);
    const colors=[1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1];
    r.render('outfit_default',0,colors);const tinted=pixel(),untinted=pixel(1);
    check(eq(tinted,[0,100,100,255])&&eq(untinted,[100,100,100,255]),'original outfit color mask '+tinted+' '+untinted);
    r.render('outfit_rainbow',1);const masked=pixel(),unmasked=pixel(1);
    check(eq(masked,[50,25,13,255])&&eq(unmasked,[100,100,100,255]),'original Rainbow mask '+masked+' '+unmasked);
    // Four source mask channels in a single row: head, body, legs, feet.
    const all=make(8,1),a=all.getContext('2d');
    a.fillStyle='rgb(100,100,100)';a.fillRect(0,0,4,1);
    for(const [i,color] of ['#ffff00','#ff0000','#00ff00','#0000ff'].entries()){a.fillStyle=color;a.fillRect(4+i,0,1,1);}
    const ids=[1,80,100,132],actualColors=BBTKShaders.outfitColorMatrix(ids,BBTKAppearance.color);
    r.setSource(all,'outfit',4,1);r.render('outfit_default',0,actualColors);
    const palettePixels=ids.map((id,i)=>{const p=pixel(i),expected=[...BBTKAppearance.color(id).map(v=>Math.round(v*100/255)),255];check(eq(p,expected),'palette channel '+i+': '+p);return p;});
    return {programs:[...r.programs.keys()],normal,rainbow,tinted,untinted,masked,unmasked,palettePixels};
   }finally{r.dispose();}
  });
  // Advanced UI is retired. Expose its legacy diagnostic container ONLY
  // in this test to retain the actual map/outfit GPU regression coverage.
  assert(await page.evaluate(()=>!$('settingsAdvanced')&&$('settingsRetiredDiagnostics').hidden&&$('settingsRetiredDiagnostics').inert));
  await page.evaluate(()=>{const retired=$('settingsRetiredDiagnostics');retired.hidden=false;retired.inert=false;openMenu('settings');$('shaderPreviewDetails').open=true;});
  await page.waitForFunction(()=>shaderPreviewRenderer!==null&&shaderPreviewKind==='map'&&!$('shaderPreviewCanvas').hidden);
  const map=await page.evaluate(()=>{const r=shaderPreviewRenderer,p=new Uint8Array(r.canvas.width*r.canvas.height*4);r.gl.readPixels(0,0,r.canvas.width,r.canvas.height,r.gl.RGBA,r.gl.UNSIGNED_BYTE,p);return {dimensions:[r.canvas.width,r.canvas.height],nonempty:p.some((v,i)=>i%4===3&&v>0),status:$('shaderPreviewStatus').textContent};});
  assert.deepEqual(map.dimensions,[160,112]);assert(map.nonempty);
  await page.evaluate(()=>{$('shaderPreviewKind').value='outfit';$('shaderPreviewKind').dispatchEvent(new Event('change'));});
  await page.waitForFunction(()=>shaderPreviewRenderer!==null&&shaderPreviewKind==='outfit'&&!$('shaderPreviewCanvas').hidden);
  const outfit=await page.evaluate(()=>{const r=shaderPreviewRenderer,p=new Uint8Array(r.canvas.width*r.canvas.height*4);r.gl.readPixels(0,0,r.canvas.width,r.canvas.height,r.gl.RGBA,r.gl.UNSIGNED_BYTE,p);$('shaderPreviewTime').value='2';$('shaderPreviewTime').dispatchEvent(new Event('input'));return {dimensions:[r.canvas.width,r.canvas.height],nonempty:p.some((v,i)=>i%4===3&&v>0),status:$('shaderPreviewStatus').textContent,save:world.save().version,paletteMatches:JSON.stringify(shaderPreviewColors)===JSON.stringify(BBTKShaders.outfitColorMatrix(D.appearance?.entries[String(world.trainerOutfit())]?.meta.layers===2?world.outfitColors():[0,0,0,0],BBTKAppearance.color))};});
  assert(outfit.nonempty);assert.equal(outfit.save,1);assert(outfit.paletteMatches);
  await page.evaluate(()=>{$('shaderPreviewDetails').open=false;});await page.waitForFunction(()=>shaderPreviewRenderer===null&&$('shaderPreviewCanvas').hidden);
  await page.setViewportSize({width:844,height:390});await page.evaluate(()=>{resize();openMenu('settings');$('shaderPreviewDetails').open=true;});
  await page.waitForFunction(()=>shaderPreviewRenderer!==null&&!$('shaderPreviewCanvas').hidden);
  await page.evaluate(()=>$('closeMenu').click());
  await page.waitForFunction(()=>shaderPreviewRenderer===null&&$('shaderPreviewCanvas').hidden&&!$('shaderPreviewDetails').open);
  await page.evaluate(()=>openMenu('settings'));
  assert(await page.evaluate(()=>shaderPreviewRenderer===null&&!$('shaderPreviewDetails').open),'reopen does not allocate GPU');
  await page.evaluate(()=>$('shaderPreviewDetails').open=true);
  await page.waitForFunction(()=>shaderPreviewRenderer!==null&&!$('shaderPreviewCanvas').hidden);
  await page.evaluate(()=>openMenu('journey'));
  await page.waitForFunction(()=>shaderPreviewRenderer===null&&$('shaderPreviewCanvas').hidden);
  await page.evaluate(()=>{const retired=$('settingsRetiredDiagnostics');retired.hidden=true;retired.inert=true;});
  assert.deepEqual(errors,[]);
  fs.mkdirSync(path.resolve(__dirname,'../test-results'),{recursive:true});
  fs.writeFileSync(path.resolve(__dirname,'../test-results/native-shader-preview.json'),JSON.stringify({pixels,map,outfit},null,2));
  console.log('PASS 4 original GLSL shader pairs, exact pixel formulas, original Rainbow PNG and real map/outfit preview, close/rotation/save1',JSON.stringify({pixels,map,outfit}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
