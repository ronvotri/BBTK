const {chromium}=require('./gameplay-browser.cjs');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');

(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  for(const mode of ['desktop','mobile','controller']){
   const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:mode==='mobile',isMobile:mode==='mobile'});
   await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);
   await page.waitForFunction(()=>document.body.dataset.ready==='true');
   const point=await page.evaluate(async mode=>{
    for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
    paused=true;
    const originalKey='1421,672,5';
    const originalItem=D.content.mapItems[originalKey]?.find(item=>item.sid===1434&&item.nativeAttributes?.[6]);
    const testOriginal=mode==='desktop'&&originalItem&&D.mapImport.worldSha256==='21ed0a95298f307153fd61f23a2cacf2a375b24a60e696ec5f61cf408f799c71';
    const [x,y,z]=testOriginal?[1421,672,5]:[world.player.x+1,world.player.y,world.player.z];
    await D.world.around(x,y,z);
    const neighbor=[[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dy])=>world.canWalk(x+dx,y+dy,z));
    if(!neighbor)throw Error('No legitimate sign approach');
    Object.assign(world.player,{x:x+neighbor[0],y:y+neighbor[1],z});
    world.wild=[];world._sourceMonsters=true;
    if(testOriginal&&world.mapActionAt(x,y,z)?.item.sid!==1434)throw Error('Original sign missing');
    if(!testOriginal){
     const bytes=new TextEncoder().encode('ĐẢO HÓA THẠCH!!!\nCẩn thận, Pokémon rất mạnh.');
     const hex=Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('');
     D.content.mapItems[x+','+y+','+z]=[{sid:1429,nativeAttributes:{6:hex,7:'64657363'}}];
    }
    motion.clear();paused=false;draw();
    const [sx,sy]=screen(x,y,z),rect=canvas.getBoundingClientRect();
    return {testOriginal,x:rect.left+(sx+16)*zoom*rect.width/canvas.width,y:rect.top+(sy+16)*zoom*rect.height/canvas.height};
   },mode);
   if(mode==='mobile')await page.touchscreen.tap(point.x,point.y);
   else if(mode==='desktop')await page.mouse.click(point.x,point.y);
   else await page.evaluate(point=>{Object.assign(padState.cursor,point);padClick(true)},point);
   const value=point.testOriginal?'DAO HOA THACH !!!':'ĐẢO HÓA THẠCH!!!';
   await page.waitForFunction(value=>world.events.at(-1)?.startsWith('[Biển báo]\n'+value+'\n'),value);
   assert.equal(await page.locator('#mobileToast').evaluate(el=>getComputedStyle(el).whiteSpace),'pre-wrap');
   await page.close();
  }
  console.log('PASS original sign desktop, Unicode authored-sign fixture via touch and controller cursor');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
