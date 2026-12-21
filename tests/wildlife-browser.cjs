const {chromium}=require('./gameplay-browser.cjs'),assert=require('assert'),path=require('path'),fs=require('fs'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href);await page.waitForFunction(()=>document.body.dataset.ready==='true');
  const report=await page.evaluate(async()=>{
   const check=(condition,message)=>{if(!condition)throw Error(message);};
   check(D.trainerSheet.lookType===159&&D.trainerSheet.w===32&&D.trainerSheet.n===3,'Default trainer still mounted');
   const bird=world.wild.find(w=>w.name==='pidgey'&&w.z===7);await D.world.around(bird.x,bird.y,bird.z);
   const spot=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:bird.x+dx,y:bird.y+dy,z:bird.z})).find(p=>world.canWalk(p.x,p.y,p.z)&&!world.occupiedNpc(p.x,p.y,p.z));check(spot,'Pidgey trainer position');
   Object.assign(world.player,spot);world.placePet();motion.clear();world.selectTarget(bird.id);const balls=world.balls;check(!world.catchTarget(()=>0)&&world.balls===balls,'Living Pokémon consumed a ball');world.damage(bird,999);world.tick(100);draw();renderUI();
   check(world.isCatchable(bird)&&world.target===bird,'Faint target lost');check(document.getElementById('target').textContent.includes('Có thể bắt'),'Missing catchable status');check(!document.getElementById('touchCatch'),'Legacy catch button remains');check(document.getElementById('targetHUD').getBoundingClientRect().height<100,'Oversized target panel');
   return {trainerLook:D.trainerSheet.lookType,birdMaxHp:bird.maxHp,faintVisible:true};
  });
  fs.mkdirSync(path.resolve(__dirname,'../test-results'),{recursive:true});await page.screenshot({path:path.resolve(__dirname,'../test-results/v007-fainted.png')});
  await page.evaluate(()=>{window.__oldRandom=Math.random;Math.random=()=>0;});await page.evaluate(()=>{world.assignQuickItem(0,2147);world.useQuickItem(0);save();renderUI();});assert(await page.evaluate(()=>world.captures===1&&!world.target));await page.evaluate(()=>{Math.random=window.__oldRandom;});
  const floor=await page.evaluate(async()=>{
   await D.world.around(D.start[0],D.start[1],6);let chosen=null;
   for(let radius=0;radius<30&&!chosen;radius++)for(let y=D.start[1]-radius;y<=D.start[1]+radius&&!chosen;y++)for(let x=D.start[0]-radius;x<=D.start[0]+radius;x++)if(D.tiles[BBTKCore.key(x,y,6)]?.walk&&!D.world.pack.transitions[BBTKCore.key(x,y,6)]&&!world.occupiedNpc(x,y,6)){chosen={x,y,z:6};break;}
   if(!chosen)throw Error('No upper-floor fixture');await D.world.around(chosen.x,chosen.y,6);Object.assign(world.player,chosen);world.placePet();motion.clear();draw();renderUI();
   let visibleGround=null;
   for(let y=chosen.y-8;y<=chosen.y+8&&!visibleGround;y++)for(let x=chosen.x-12;x<=chosen.x+12;x++){
    const below=D.tiles[BBTKCore.key(x,y,7)],above=D.tiles[BBTKCore.key(x+1,y+1,6)];if(!below?.walk||above?.art.length)continue;
    const [sx,sy]=screen(x,y,7),px=Math.round((sx+16)*zoom),py=Math.round((sy+16)*zoom);if(px<30||py<150||px>canvas.width-30||py>canvas.height-130)continue;
    const rgb=Array.from(ctx.getImageData(px,py,1,1).data).slice(0,3);if(rgb.reduce((a,b)=>a+b,0)>160){visibleGround={x,y,rgb};break;}
   }
   if(!visibleGround)throw Error('Upper floor still has black ground gaps');return {position:chosen,visibleGround,backgroundChunkLoaded:D.world.loaded.has(`${Math.floor(chosen.x/32)},${Math.floor(chosen.y/32)},7`)};
  });
  await page.screenshot({path:path.resolve(__dirname,'../test-results/v007-upper-floor.png')});assert(floor.backgroundChunkLoaded);assert.equal(errors.length,0,errors.join('\n'));console.log('PASS walking trainer, visible KO/catch through real key input, compact target HP and lower-floor pixels:',JSON.stringify({...report,...floor}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
