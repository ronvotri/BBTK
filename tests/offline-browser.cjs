const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert'),{chromium}=require('playwright');
(async()=>{
 const dir=path.resolve(__dirname,'../dist');
 const server=http.createServer((req,res)=>{
  const file=path.resolve(dir,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(file!==dir&&!file.startsWith(dir+path.sep)){res.writeHead(403);res.end();return;}
  const target=file===dir?path.join(dir,'index.html'):file;
  if(!fs.existsSync(target)||!fs.statSync(target).isFile()){res.writeHead(404);res.end();return;}
  res.setHeader('Content-Type',target.endsWith('.js')?'text/javascript':target.endsWith('.html')?'text/html; charset=utf-8':'text/plain');fs.createReadStream(target).pipe(res);
 });await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});const context=await browser.newContext(),page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/');await page.waitForFunction(()=>document.body.dataset.ready==='true');
  await page.locator('#menuButton').click();await page.locator('[data-tab=settings]').click();await page.locator('#offlineButton').click();await page.waitForFunction(()=>document.getElementById('offlineStatus').textContent.startsWith('Đã sẵn sàng'),null,{timeout:30000});
  await page.evaluate(()=>{world.coins=37;save();});await context.setOffline(true);await page.reload();await page.waitForFunction(()=>document.body.dataset.ready==='true');assert.equal(await page.evaluate(()=>world.coins),37);assert.equal(await page.locator('#skills .skill').count(),6);assert.equal(errors.length,0,errors.join('\n'));
  console.log('PASS website cache installation, full reload with network disabled, full world/skills and preserved save');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
