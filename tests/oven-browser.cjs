const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BBTK_BROWSER||undefined});
 try{
  const p=await b.newPage({viewport:{width:360,height:360}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('dist/index.html')).href);
  await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!$('characterDialog').open);
  const results=await p.evaluate(async()=>{
   // Only the placement and inventory are fixtures. Use shipped movement registrations and action dispatch.
   const source=D.content.scripts['movements/scripts/dough.lua'];
   if(!source.includes('moveitem.itemid == 2693')||!source.includes('doTransformItem(moveitem.uid, 2689)'))throw Error('Oven source changed');
   const {x,y,z}=world.player,k=[x+1,y,z].join(','),items=D.content.mapItems;
   const result=[],ref=()=>world.mapActionAt(x+1,y,z);
   items[k]=[{sid:1460}];result.push(!ref());
   items[k]=[{sid:1786}];const stale=ref();items[k]=[{sid:1788}];
   result.push(!await world.useMapAction(stale),!await world.useMapAction(ref()));
   for(const id of [2693,2689])D.itemCatalog[id]={id,name:D.content.itemMetadata[id].name,kind:'material'};
   world.addItem(2693,4);
   const allowed=world.canReceiveBagStack;world.canReceiveBagStack=()=>false;
   result.push(!await world.useMapAction(ref()),world.itemCount(2693)===4);
   world.canReceiveBagStack=allowed;
   for(const sid of [1786,1788,1790,1792]){
    items[k]=[{sid}];result.push(await navigateMapAction(ref()));
   }
   return [result,world.itemCount(2693),world.itemCount(2689),world.save().version];
  });
  assert.deepEqual(results,[Array(9).fill(true),0,4,1]);
  assert.deepEqual(errors,[]);console.log('PASS source oven fixtures, stale target, missing dough, capacity and v1');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
