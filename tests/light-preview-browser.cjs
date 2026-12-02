const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href);
  await page.waitForFunction(()=>document.body.dataset.ready==='true');
  const result=await page.evaluate(()=>{
   const check=(v,m)=>{if(!v)throw Error(m);};
   check(!lightingEnabled&&lightingBuffer===null,'default off, no buffer');
   $('lightPreviewToggle').click();check(lightingEnabled,'settings enable');$('lightPreviewAmbient').value='25';
   const key=Object.keys(D.world.pack.images).find(k=>BBTKLighting.profile(BBTKLighting.item(D,k)));
   check(key,'original mapped DAT light art');
   const raw=BBTKLighting.item(D,key),profile=BBTKLighting.profile(raw);
   // Fixture only: real source image and metadata inserted into a rendered tile
   // to guarantee deterministic coverage without altering the map or save.
   const player=world.player,oldTile=world.tileAt,oldFinish=lightingFinish;
   const tile=oldTile.call(world,player.x,player.y,player.z);check(tile,'loaded player tile');
   let observed=[];
   try{
    world.tileAt=function(x,y,z){const t=oldTile.call(this,x,y,z);return x===player.x&&y===player.y&&z===player.z&&t?{...t,art:[...t.art,key]}:t;};
    lightingFinish=function(){observed=lightingFrame?.sources.slice()||[];return oldFinish();};
    draw();
    const [sx,sy]=tileScreen(player.x,player.y,player.z);
    check(observed.some(s=>Math.abs(s.cx-(sx+16)*zoom)<1&&Math.abs(s.cy-(sy+16)*zoom)<1&&s.profile.rgb.join(',')===profile.rgb.join(',')),'actual map draw hook');
    check(lightingEnabled,'preview compositor did not fall back');
   }finally{world.tileAt=oldTile;lightingFinish=oldFinish;}
   // Deterministic pixel sample uses an original nonzero light, placed at center.
   ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.restore();
   lightingBegin();
   const x=width/(2*zoom)-16,y=height/(2*zoom)-16;
   check(lightingAt('item',key,x,y,player.z),'source inserted');
   check(!lightingAt('item',key,x,y,player.z+1),'floor isolation');
   check(lightingFinish()===1,'one light composed');
   const pixel=Array.from(ctx.getImageData(Math.floor(width/2),Math.floor(height/2),1,1).data);
   check(Math.max(...pixel.slice(0,3))>64,'original colored light increases preview ambient');
   lightingBegin();check(lightingFrame.sources.length===0,'no stale source');
   lightingFinish();check(lightingBubbles.size<=24,'bubble cache bound');
   const dimensions=[lightingBuffer.width,lightingBuffer.height];
   check(dimensions.every(n=>n<=512),'buffer bound');
   $('lightPreviewToggle').click();check(!lightingEnabled&&lightingBuffer===null&&!lightingBubbles.size,'off releases buffers');
   draw();check(world.save().version===1,'save schema unchanged');
   return {source:key,raw,profile,dimensions,pixel,mapSources:observed.length};
  });
  for(const [width,height] of [[844,390],[1280,900]]){
   await page.setViewportSize({width,height});
   const sizes=await page.evaluate(()=>{resize();$('lightPreviewToggle').click();draw();const sizes=lightingBuffer?[lightingBuffer.width,lightingBuffer.height]:[];$('lightPreviewToggle').click();return sizes;});
   assert.equal(sizes.length,2);assert(sizes.every(n=>n>0&&n<=512));
  }
  assert.deepEqual(errors,[]);
  fs.mkdirSync(path.resolve(__dirname,'../test-results'),{recursive:true});
  fs.writeFileSync(path.resolve(__dirname,'../test-results/native-light-preview.json'),JSON.stringify(result,null,2));
  console.log('PASS opt-in native light compositor, real map hook, source pixel, floor isolation, release, portrait/landscape/desktop bounds',JSON.stringify(result));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
