/* Real map, built production game and source action registrations. */
const {chromium}=require('playwright'),path=require('path'),assert=require('assert'),fs=require('fs'),{pathToFileURL}=require('url');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href);await page.waitForFunction(()=>document.body.dataset.ready==='true');
 const rows=await page.evaluate(async()=>{
  const check=(v,m)=>{if(!v)throw Error(m);},pos=p=>[p.x,p.y,p.z],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),rows=[];
  const mapPoints=uid=>Object.entries(D.content.mapItems).filter(([,items])=>items.some(i=>i.uid===uid));
  async function approach(w,uid){
   const points=mapPoints(uid);
   for(const [k]of points){const [x,y,z]=k.split(',').map(Number);await D.world.around(x,y,z);const ref=w.mapActionAt(x,y,z);if(ref?.item.uid!==uid||!ref.binding.value.startsWith('quest/'))continue;
    const p=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]].map(([dx,dy])=>({x:x+dx,y:y+dy,z})).find(p=>w.canWalk(p.x,p.y,p.z)&&!w.occupiedNpc(p.x,p.y,p.z));
    if(p){Object.assign(w.player,p);w.placePet();return ref;}
   }throw Error('No reachable source chest '+uid);
  }
  for(const q of [{uid:55000,level:36,xp:30000,items:[[2146,10],[2160,50]]},{uid:55001,level:41,xp:40000,items:[[2645,30],[2160,50]]},{uid:55003,level:31,xp:20000,items:[[2160,30]]}]){
   // The current OTBM export has no placed Venom UID. Keep the actual-map
   // test strict for any present UID; never fabricate a chest/coordinate.
   // Logic tests still exercise Venom rewards, concurrency and reload.
   if(q.uid===55003&&!mapPoints(q.uid).length){check(D.content.actions.some(a=>a.uniqueid.includes(q.uid)&&a.value==='quest/venom.lua'),'Venom source action registration');rows.push({uid:q.uid,script:'quest/venom.lua',status:'BLOCKED_MISSING_MAP_UID',reward:false,reload:false});continue;}
   await D.world.around(...D.start);let w=new BBTKCore.World(D);const home={x:w.player.x,y:w.player.y,z:w.player.z},s=w.storyState(),xp=s.trainerXp,counts=q.items.map(([id])=>w.itemCount(id));s.home=home;
   const ref=await approach(w,q.uid);w.team[0].level=q.level-1;const origin=pos(w.player);
   check(!await w.useMapAction(ref)&&same(pos(w.player),origin)&&w.storageValue(q.uid)<=0,'level gate '+q.uid);
   w.team[0].level=q.level;s.home={x:home.x,y:home.y,z:-1};check(!await w.useMapAction(ref)&&same(pos(w.player),origin)&&s.trainerXp===xp,'invalid home '+q.uid);s.home=home;
   check(await w.useMapAction(ref),'claim '+q.uid);check(same(pos(w.player),pos(home))&&w.distance(w.player,w.pet)<=1,'return '+q.uid);check(w.storageValue(q.uid)===1&&s.trainerXp===xp+q.xp,'reward '+q.uid);
   q.items.forEach(([id,n],i)=>check(w.itemCount(id)===counts[i]+n,'item '+id));
   const saved=JSON.parse(JSON.stringify(w.save()));check(saved.version===1,'schema1');w=new BBTKCore.World(D,saved);const duplicate=await approach(w,q.uid);check(!await w.useMapAction(duplicate)&&w.storyState().trainerXp===xp+q.xp,'duplicate '+q.uid);q.items.forEach(([id,n],i)=>check(w.itemCount(id)===counts[i]+n,'duplicate item '+id));rows.push({uid:q.uid,script:ref.binding.value,chest:[ref.x,ref.y,ref.z],home:pos(home),reward:true,reload:true});
  }
  await D.world.around(...D.start);const ski=new BBTKCore.World(D);const ref=await approach(ski,55002);check(await ski.useMapAction(ref)&&ski.storageValue(55002)===1,'Ice ski unlock');check(!await ski.useMapAction(ref),'Ice duplicate');check(new BBTKCore.World(D,JSON.parse(JSON.stringify(ski.save()))).storageValue(55002)===1,'Ice storage reload');rows.push({uid:55002,script:ref.binding.value,chest:[ref.x,ref.y,ref.z],unlock:true,reload:true});return rows;
 });assert.deepEqual(errors,[]);fs.mkdirSync(path.resolve(__dirname,'../test-results'),{recursive:true});fs.writeFileSync(path.resolve(__dirname,'../test-results/quest-return-audit.json'),JSON.stringify(rows,null,2));const missing=rows.filter(r=>r.status==='BLOCKED_MISSING_MAP_UID');assert(rows.some(r=>r.uid===55000&&r.reward&&r.reload));assert(rows.some(r=>r.uid===55001&&r.reward&&r.reload));assert(rows.some(r=>r.uid===55002&&r.unlock&&r.reload));if(missing.length)console.warn('SOURCE COVERAGE BLOCKED: Venom 55003 is registered but has no placed map UID. No real-map claim or release certification.');console.log('PASS available real map chest actions and schema1 reload (see blocked rows): '+JSON.stringify(rows));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
