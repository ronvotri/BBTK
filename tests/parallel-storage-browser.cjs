const {chromium}=require('./gameplay-browser.cjs'),path=require('path'),fs=require('fs'),assert=require('assert'),{pathToFileURL}=require('url');
const url=pathToFileURL(path.resolve('dist/index.html')).href;
// Resolve and scroll once before the gesture. Repeating locator.tap() also
// waits for layout stability between taps, outside the game's 350 ms window.
async function doubleTouch(page,selector){
 const cell=page.locator(selector);
 await cell.scrollIntoViewIfNeeded();
 const box=await cell.boundingBox();
 const point={x:box.x+box.width/2,y:box.y+box.height/2};
 await cell.evaluate(button=>{
  window.transferTaps=[];
  button.addEventListener('pointerup',event=>{
   if(event.isTrusted&&event.pointerType==='touch')window.transferTaps.push(performance.now());
  },{capture:true});
 });
 await page.touchscreen.tap(point.x,point.y);
 await page.touchscreen.tap(point.x,point.y);
 const taps=await page.evaluate(()=>window.transferTaps);
 assert.equal(taps.length,2,selector+' received both real touches');
 const elapsed=taps[1]-taps[0];
 console.log('Double touch',selector,elapsed,'ms');
 assert(elapsed>=0&&elapsed<350,'Double touch outside 350 ms window: '+elapsed);
}
async function fixture(page){await page.goto(url);await page.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);return page.evaluate(async()=>{
 paused=true;await BBTKWorld.prepare(D,WORLD_PACK_GZIP,{x:1023,y:1022,z:6});world=new BBTKCore.World(D,{version:1,player:{x:1023,y:1022,z:6},team:[{key:'pikachu',level:20,hp:90,gender:'male'},{key:'charizard',level:40,hp:80,gender:'female',unique:'Source ownership'}],balls:20,story:{storage:{},inventory:{2270:8},box:[{key:'charmander',level:5,hp:75,gender:'female'}],bagInitialized:true}});motion.clear();world.save();renderUI();syncOverlayPause();return true;
});}
async function pcApproach(page){await page.evaluate(()=>{closeDepot();const pc=D.services.pcs.find(p=>p.z===6&&p.x>1000&&p.x<1040&&p.y>1000);if(!pc)throw Error('Source PC missing');let p=null;for(let dy=-2;dy<=2&&!p;dy++)for(let dx=-2;dx<=2;dx++){const q={x:pc.x+dx,y:pc.y+dy,z:6};if(world.canWalk(q.x,q.y,q.z)&&!world.occupiedNpc(q.x,q.y,q.z)&&world.lineOfSight(q,pc)){p=q;break;}}if(!p)throw Error('No legal source PC approach');Object.assign(world.player,p);world.placePet();if(!openPC())throw Error('Source PC could not open');});}
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await fixture(page);await page.evaluate(()=>openDepot());assert(await page.locator('#depotGrid').isVisible());assert(await page.locator('#depotVaultGrid').isVisible());
 await page.locator('#depotGrid [data-item="2270"]').dblclick();assert.equal(await page.evaluate(()=>world.itemCount(2270)),0);assert.equal(await page.evaluate(()=>world.depotItemCount(2270)),8);
 await page.locator('#depotVaultGrid [data-item="2270"]').dragTo(page.locator('[data-transfer-side=bag]'));assert.equal(await page.evaluate(()=>world.itemCount(2270)),8);assert.equal(await page.evaluate(()=>world.depotItemCount(2270)),0);
 await pcApproach(page);const p=await page.locator('#pcParty').boundingBox(),b=await page.locator('#pcGrid').boundingBox();assert(p.x+p.width<=b.x,'Party and PC are simultaneous side-by-side panes');const panel=await page.locator('#pcDialog').boundingBox();assert(p.width>panel.width*.35&&b.width>panel.width*.35,'Both panes use the available desktop width');
 await page.locator('#pcParty [data-party="1"]').dblclick();assert.equal(await page.evaluate(()=>world.team.length),1);assert.equal(await page.evaluate(()=>world.storyState().box.length),2);
 await page.locator('#pcParty [data-party="0"]').dblclick();assert.equal(await page.evaluate(()=>world.team.length),1,'Never deposit last member');
 await page.locator('#pcGrid [data-box="1"]').dblclick();assert.equal(await page.evaluate(()=>world.team.length),2);assert.equal(await page.evaluate(()=>world.team[1].unique),'Source ownership');
 await page.locator('#pcGrid [data-box="0"]').dragTo(page.locator('#pcParty [data-party="1"]'));assert.equal(await page.evaluate(()=>world.team[1].key),'charmander');assert.equal(await page.evaluate(()=>world.storyState().box[0].key),'charizard');assert.equal(await page.evaluate(()=>world.storyState().box[0].unique),'Source ownership');
 await page.screenshot({path:'test-results/parallel-pc-desktop.png'});
 const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});mobile.on('pageerror',e=>errors.push(e.message));await fixture(mobile);await mobile.evaluate(()=>openDepot());
 await doubleTouch(mobile,'#depotGrid [data-item="2270"]');assert.equal(await mobile.evaluate(()=>world.depotItemCount(2270)),8,'Double touch transfers once');
 const source=await mobile.locator('#depotVaultGrid [data-item="2270"]').boundingBox(),dest=await mobile.locator('[data-transfer-side=bag]').boundingBox(),session=await mobile.context().newCDPSession(mobile),from={x:source.x+source.width/2,y:source.y+source.height/2},to={x:dest.x+dest.width/2,y:dest.y+dest.height-20};
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...from,id:0}]});await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:from.x-20,y:from.y,id:0}]});await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...to,id:0}]});await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.equal(await mobile.evaluate(()=>world.itemCount(2270)),8,'Real CDP touch drag returns whole stack');assert.equal(await mobile.evaluate(()=>document.querySelectorAll('.transferGhost').length),0);
 await pcApproach(mobile);await doubleTouch(mobile,'#pcParty [data-party="1"]');assert.equal(await mobile.evaluate(()=>world.team.length),1,'Pokemon double touch deposits exactly once');
 const pa=await mobile.locator('#pcParty').boundingBox(),pb=await mobile.locator('#pcGrid').boundingBox();assert(pa.x+pa.width<=pb.x);const dialog=await mobile.locator('#pcDialog').boundingBox();assert(dialog.x>=0&&dialog.y>=0&&dialog.x+dialog.width<=391&&dialog.y+dialog.height<=845);await mobile.screenshot({path:'test-results/parallel-pc-portrait.png'});
 // A pointer token cannot transfer an object replaced after drag started.
 assert.equal(await mobile.evaluate(()=>{const payload=transferPayload('pokemon','box',0);world.storyState().box[0]={...world.storyState().box[0]};return executeInventoryTransfer(payload);}),false);
 await mobile.evaluate(()=>{save();closePC();});await mobile.reload();await mobile.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);assert.equal(await mobile.evaluate(()=>world.team.length),1);assert.equal(await mobile.evaluate(()=>world.storyState().box.length),2);assert.equal(await mobile.evaluate(()=>world.itemCount(2270)),8);assert.deepEqual(errors,[]);
 console.log('PASS parallel bag/vault and party/PC, desktop double click/native drag, actual CDP touch drag/double tap, guarded swaps/last member, source ownership, stale drag rejection, portrait bounds and save1 reload. Approaches are fixtures; physical phone untested.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
