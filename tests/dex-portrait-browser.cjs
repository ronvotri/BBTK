/* Regression: portrait Dex must fill its content area, not the old horizontal strip. */
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try{
  const errors=[],results=[];fs.mkdirSync('test-results',{recursive:true});
  for(const viewport of [{width:320,height:568},{width:390,height:844},{width:430,height:932}]){
   const p=await browser.newPage({viewport,hasTouch:true,isMobile:true});
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);
   await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
   // Explicit synthetic defeat flags; no private or production character save.
   await p.evaluate(()=>{for(const key of ['dragonite','pikachu','oddish','snorlax'])world.storyState().defeated={...(world.storyState().defeated||{}),[key]:true};openDex();});
   const list=p.locator('#dexList'),detail=p.locator('#dexDetail');
   assert.equal(await list.locator('button').count(),151);
   const metrics=await list.evaluate(e=>{
    const r=e.getBoundingClientRect(),body=document.querySelector('#dexBody').getBoundingClientRect(),cards=[...e.children],rects=cards.slice(0,6).map(x=>{const b=x.getBoundingClientRect();return {x:b.x,y:b.y,right:b.right,bottom:b.bottom,width:b.width,height:b.height};});
    return {height:e.clientHeight,width:e.clientWidth,scrollWidth:e.scrollWidth,scrollHeight:e.scrollHeight,bodyHeight:body.height,top:r.top,bottom:r.bottom,left:r.left,right:r.right,cols:getComputedStyle(e).gridTemplateColumns,rects};
   });
   assert(metrics.height>=216,'At least two complete rows fit on portrait '+viewport.width);
   assert(metrics.height>=metrics.bodyHeight-3,'List uses the available body height');
   assert(metrics.scrollHeight>metrics.height,'Full Dex scrolls vertically');
   assert(metrics.scrollWidth<=metrics.width+1,'No horizontal overflow');
   const a=metrics.rects;assert.equal(a.length,6);
   assert(Math.abs(a[0].y-a[2].y)<1&&a[3].y>=a[0].bottom,'Three columns and distinct rows');
   assert(a[0].right<=a[1].x+1&&a[1].right<=a[2].x+1&&a[2].right<=metrics.right+1,'No overlapping or clipped cards');
   assert(a[5].bottom<=metrics.bottom+1,'Two full rows visible');
   assert(!(await detail.isVisible()));
   if(viewport.width===390){
    const session=await p.context().newCDPSession(p),x=Math.round(metrics.left+metrics.width/2),y=Math.round(metrics.top+Math.min(metrics.height-24,330));
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    for(let i=1;i<=6;i++){await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*30}]});await p.waitForTimeout(35);}
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await p.waitForFunction(()=>document.querySelector('#dexList').scrollTop>10);
    await session.detach();
   }
   await list.evaluate(e=>e.scrollTop=e.scrollHeight);
   await p.waitForFunction(()=>{const e=document.querySelector('#dexList'),last=e.lastElementChild.getBoundingClientRect(),r=e.getBoundingClientRect();return last.bottom<=r.bottom+1&&last.top>=r.top-1;});
   await list.locator('[data-dexid="151"]').tap();
   assert(await detail.isVisible());assert((await detail.textContent()).includes('Chưa mở'));assert.equal(await detail.locator('.dexCatchInfo').count(),0,'Locked Dex must not reveal capture information');
   await p.locator('.dexBack').tap();assert(await list.isVisible());
   await list.evaluate(e=>e.scrollTop=0);
   await p.screenshot({path:'test-results/dex-portrait-'+viewport.width+'.png'});
   await p.locator('#dexSearch').fill('149');assert.equal(await list.locator('button').count(),1);
   await list.locator('[data-dexid="149"]').tap();
   assert(await detail.isVisible());assert((await detail.textContent()).includes('Dragonite'));
   assert.equal(await detail.locator('.dexCatchInfo').getAttribute('data-status'),'eligible');assert.equal(await detail.locator('.dexCatchRate').textContent(),'Catch Rate: 45/255');assert.match(await detail.locator('.dexCatchInfo').textContent(),/không phải phần trăm/);
   assert(await detail.evaluate(e=>e.scrollHeight>e.clientHeight&&e.scrollWidth<=e.clientWidth+1),'Detail scroll stays accessible');
   await p.locator('.dexBack').tap();assert(await list.isVisible());
   await p.locator('#dexSearch').fill('');
   // Verify the actual runtime/packed-source policy, not a duplicate rate table.
   const catchAudit=await p.evaluate(()=>{
    const before=JSON.stringify(world.save()),rows=D.species.filter(s=>s.id>=1&&s.id<=151).map(s=>({id:s.id,...dexCatchInfo(s.key)}));
    return {rows,unchanged:JSON.stringify(world.save())===before};
   });
   assert.equal(catchAudit.rows.length,151);assert(catchAudit.unchanged,'Dex preview must not alter save');
   assert.equal(catchAudit.rows.filter(r=>r.status==='eligible').length,146);
   assert.deepEqual(catchAudit.rows.filter(r=>r.status==='blocked').map(r=>r.id).sort((a,b)=>a-b),[138,139,140,141,142]);
   for(const id of [144,145,146,150,151]){const row=catchAudit.rows.find(r=>r.id===id);assert.equal(row.status,'eligible');assert.equal(row.rate,3);}
   assert.equal(catchAudit.rows.find(r=>r.id===83).rate,45);
   await p.evaluate(()=>{const defeated=world.storyState().defeated;for(const id of [151,140,83])defeated[D.species.find(s=>s.id===id).key]=true;dexList();});
   for(const [id,status,rate]of [[151,'eligible',3],[140,'blocked',null],[83,'eligible',45]]){
    await p.locator('#dexSearch').fill(String(id));
    await list.locator('[data-dexid="'+id+'"]').tap();
    const info=detail.locator('.dexCatchInfo');assert.equal(await info.getAttribute('data-status'),status);
    if(rate===null){assert.equal(await info.locator('.dexCatchRate').count(),0);const source=await info.textContent();assert.match(source,/hóa thạch/i);assert.match(source,/Eltie/);assert.match(source,/phục nguyên/i);}
    else assert.equal(await info.locator('.dexCatchRate').textContent(),'Catch Rate: '+rate+'/255');
    assert(await detail.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'Catch info must not overflow horizontally');
    if(id===151&&viewport.width===390){await info.scrollIntoViewIfNeeded();await p.screenshot({path:'test-results/dex-catch-legend-390.png'});}
    await p.locator('.dexBack').tap();
   }
   await p.locator('#dexSearch').fill('');
   await p.locator('#dexFound').tap();
   assert.equal(await p.locator('#dexFound').getAttribute('aria-pressed'),'true');
   assert((await list.locator('button').count())>=4&&(await list.locator('button').count())<151);
   assert.equal(await list.locator('.lockedPortrait').count(),0);
   await p.locator('#dexFound').tap();assert.equal(await list.locator('button').count(),151);
   await p.setViewportSize({width:844,height:390});
   assert(await list.isVisible());assert(await detail.isVisible());
   await p.setViewportSize(viewport);assert(await list.isVisible());assert(!(await detail.isVisible()));
   await p.locator('#closeDex').tap();assert(!(await p.locator('#dex').isVisible()));
   results.push({viewport,listHeight:metrics.height,listWidth:metrics.width,bodyHeight:metrics.bodyHeight,columns:metrics.cols,verticalScroll:true,noHorizontalOverflow:true});
   await p.close();
  }
  assert.deepEqual(errors,[]);
  const report={results,touchSwipe:'CDP on 390x844',physicalPhone:false,fixture:'Synthetic defeated flags; genuine built UI, not a route test.'};
  fs.writeFileSync('test-results/dex-portrait-regression.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
