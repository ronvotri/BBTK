const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert'),{createHash}=require('crypto'),{chromium}=require('playwright');
(async()=>{
 const dir=path.resolve(__dirname,'../dist');
 const server=http.createServer((req,res)=>{
  const file=path.resolve(dir,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(file!==dir&&!file.startsWith(dir+path.sep)){res.writeHead(403);res.end();return;}
  const target=file===dir?path.join(dir,'index.html'):file;
  if(!fs.existsSync(target)||!fs.statSync(target).isFile()){res.writeHead(404);res.end();return;}
  res.setHeader('Content-Type',target.endsWith('.js')?'text/javascript':target.endsWith('.html')?'text/html; charset=utf-8':target.endsWith('.webp')?'image/webp':'text/plain');fs.createReadStream(target).pipe(res);
 });await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});const context=await browser.newContext(),page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const splashName=fs.readdirSync(dir).find(n=>/^loading\.[a-f0-9]+\.webp$/.test(n)),bytes=fs.readFileSync(path.join(dir,splashName));
  assert.equal(bytes.length,303902);assert.equal(createHash('sha256').update(bytes).digest('hex'),'02f896d18ca28c0a7a61223b15942c5ca721fe3299759ed66700ae4854c2bd2f');
  const base='http://127.0.0.1:'+server.address().port+'/';
  const dataPattern=/\/data\.[a-f0-9]+\.js$/;
  // Block the heavy data request, not the art: assert a real first-load screen.
  let release;const gate=new Promise(resolve=>release=resolve);
  await page.route(dataPattern,async route=>{await gate;await route.continue();});
  try{
   await page.goto(base,{waitUntil:'commit'});
   await page.waitForFunction(()=>{const img=document.querySelector('#loading img');return img?.complete&&img.naturalWidth===1440&&img.naturalHeight===810;},null,{timeout:30000});
   assert.equal(await page.locator('link[rel=preload][as=image]').getAttribute('href'),splashName);
   assert.equal(await page.locator('#loading img').getAttribute('src'),splashName);
   for(const [width,height] of [[1280,720],[390,844],[844,390]]){
    await page.setViewportSize({width,height});const screen=await page.evaluate(()=>{
     const l=document.getElementById('loading'),img=l.querySelector('img'),r=l.getBoundingClientRect(),ir=img.getBoundingClientRect(),css=getComputedStyle(img);
     return {ready:document.body.dataset.ready||'',x:r.x,y:r.y,w:r.width,h:r.height,iw:ir.width,ih:ir.height,fit:css.objectFit,nw:img.naturalWidth,nh:img.naturalHeight,progress:l.querySelectorAll('progress,[role=progressbar]').length,front:document.elementFromPoint(innerWidth/2,innerHeight/2)===img};
    });
    assert.deepEqual(screen,{ready:'',x:0,y:0,w:width,h:height,iw:width,ih:height,fit:'contain',nw:1440,nh:810,progress:0,front:true});
    fs.mkdirSync(path.resolve(__dirname,'../test-results'),{recursive:true});await page.screenshot({path:path.resolve(__dirname,'../test-results/loading-'+width+'x'+height+'.png'),timeout:15000});
   }
  }finally{release();}
  await page.waitForFunction(()=>document.body.dataset.ready==='true');await page.unroute(dataPattern);
  assert.equal(await page.locator('#loading').count(),0);
  await page.setViewportSize({width:1280,height:720});
  console.log('PASS first-load owner artwork, preload, full viewport, contain portrait/landscape, no baked or UI progress bar, removal after ready');
  await page.locator('#menuButton').click();await page.locator('[data-tab=settings]').click();await page.locator('#offlineButton').click();await page.waitForFunction(()=>document.getElementById('offlineStatus').textContent.startsWith('Đã sẵn sàng'),null,{timeout:30000});
  assert(await page.evaluate(async name=>{const response=await caches.match('./'+name);return !!response&&response.ok&&(await response.arrayBuffer()).byteLength===303902;},splashName),'Loading artwork missing from offline cache');
  await page.evaluate(()=>{world.coins=37;save();});await context.setOffline(true);await page.reload();await page.waitForFunction(()=>document.body.dataset.ready==='true');assert.equal(await page.evaluate(()=>world.coins),37);assert.equal(await page.locator('#skills .skill').count(),6);assert.equal(errors.length,0,errors.join('\n'));assert.equal(await page.locator('#loading').count(),0);
  // Missing art must not prevent the game from loading; retain legible fallback.
  const fallbackContext=await browser.newContext({viewport:{width:390,height:844}}),fallback=await fallbackContext.newPage();
  let fallbackRelease;const fallbackGate=new Promise(resolve=>fallbackRelease=resolve);
  await fallback.route('**/'+splashName,route=>route.abort());await fallback.route(dataPattern,async route=>{await fallbackGate;await route.continue();});
  try{await fallback.goto(base,{waitUntil:'commit'});await fallback.waitForFunction(()=>document.querySelector('#loading img')?.hidden===true);assert(await fallback.locator('#loading .loading-fallback').isVisible());}finally{fallbackRelease();}
  await fallback.waitForFunction(()=>document.body.dataset.ready==='true');assert.equal(await fallback.locator('#loading').count(),0);await fallbackContext.close();
  console.log('PASS website cache installation, full reload with network disabled, full world/skills and preserved save');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
