'use strict';
const {chromium}=require('./gameplay-browser.cjs'),fs=require('fs'),path=require('path'),assert=require('assert/strict'),{pathToFileURL}=require('url');
const fixture=process.env.BBTK_STUDIO_FIXTURE?JSON.parse(fs.readFileSync(process.env.BBTK_STUDIO_FIXTURE,'utf8')):null;
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);await page.waitForFunction(()=>document.body.dataset.ready==='true');
  const result=await page.evaluate(async fixture=>{
   paused=true;const check=(v,n)=>{if(!v)throw Error(n);},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),pack=D.world.pack,b=pack.studioWorld;
   if(D.mapImport.policy!=='studio-world-v3'){check(!b,'Legacy maps cannot acquire authored terrain without a certificate');return{legacy:true};}
   if(b?.settlements){
    const {towns,houses}=b.settlements;
    for(const t of towns){
     const live=D.sourcePlaces.towns.find(v=>v.id===t.id);
     check(live&&same(live.pos,t.pos)&&(!t.authored||live.name===t.name),'Town anchor or name mismatch '+t.id);
    }
    check(same(D.sourcePlaces.houses,houses),'House profiles differ');
    for(const h of houses)for(const key of h.tiles){
     check(D.houseAt(...key.split(',').map(Number))?.id===h.id,'House missing at '+key);
    }
   }
   check(b&&same(D.content.mapItems,b.mapItems),'All map actions use the authored map');
   check(same(D.sourceRules.tiles,b.blocked),'No stale source collision coordinates');
   for(const [k,r]of Object.entries(b.stairs))check(same(D.fieldActions.stairs[k],r),'Missing native ladder '+k);
   check(same(D.services.pcs,b.pcs),'PC placements are entirely authored');
   check(same(D.depotPlaces.depots,b.depots),'Depot placements are entirely authored');
   check(same(D.mapChestSource.containers,b.containers),'Chest placements are entirely authored');
   const base={policy:D.mapImport.policy,sourceActions:Object.keys(b.mapItems).length,sourceStairs:Object.keys(b.stairs).length,pcs:b.pcs.length,depots:b.depots.length,physicalDevice:false};
   if(!fixture)return base;
   check(fixture.disposable===true,'Only disposable fixture scenarios');for(const d of document.querySelectorAll('dialog[open]'))d.close();
   await D.world.around(...fixture.entry);world=new BBTKCore.World(D);world.team[0].level=60;world.team[0].hp=100;
   Object.assign(world.player,{x:fixture.entry[0],y:fixture.entry[1],z:fixture.entry[2]});world.placePet();motion.clear();
   world.storyState().home={x:fixture.entry[0],y:fixture.entry[1],z:fixture.entry[2]};
   const pos=()=>[world.player.x,world.player.y,world.player.z];
   const advance=()=>{let n=world.player.stepDuration||BBTKCore.STEP_MS;while(n>0){const dt=Math.min(250,n);world.tick(dt);n-=dt;}};
   window.__studioWalk=async(p,radius=0)=>{
    const goal=(x,y)=>Math.max(Math.abs(x-p[0]),Math.abs(y-p[1]))<=radius&&world.lineOfSight({x,y,z:p[2]},{x:p[0],y:p[1],z:p[2]},true);
    const route=world.findPathFrom(world.player,p[0],p[1],p[2],5000,goal);check(goal(world.player.x,world.player.y)||route.length,'Room route exists '+p);
    world.path=[];advance();
    for(const [x,y]of route){check(world.move(x-world.player.x,y-world.player.y),'Actual walking through new room');while(world.travelling)await new Promise(r=>setTimeout(r,0));advance();await D.world.around(world.player.x,world.player.y,world.player.z);}
    motion.clear();draw();renderUI();return route.length;
   };
   window.__studioUp=async()=>{const [x,y,z]=fixture.entry,ref=world.mapActionAt(x,y,z);check(ref?.binding.value==='ladder stair.lua','Native untagged ladder indexed');check(await world.useMapAction(ref),'Other climbs actual new ladder');check(same(pos(),fixture.arrival),'Native Lua ladder destination');};
   await window.__studioUp();
   check(!world.canWalk(fixture.entry[0]-3,fixture.entry[1]-1,fixture.entry[2]-1),'New wall collision');
   await window.__studioWalk(fixture.stair);check(same(pos(),fixture.entry),'Walk onto new automatic stair returns downstairs');
   await window.__studioUp();await window.__studioWalk(fixture.pc,2);check(world.canUsePc(),'New PC has real proximity and LOS');
   openPC();check($('pcDialog').open,'New room PC UI opens');
   window.__studioProof={...base,fixture:true,manualUp:true,automaticDown:true,wallBlocks:true,pc:true};return window.__studioProof;
  },fixture);
  if(fixture){
   for(const viewport of [{width:360,height:360},{width:390,height:844},{width:844,height:390}]){
    await page.setViewportSize(viewport);const box=await page.locator('#pcDialog').boundingBox();assert(box&&box.x>=-1&&box.y>=-1&&box.x+box.width<=viewport.width+1&&box.y+box.height<=viewport.height+1,'New-room PC fits '+JSON.stringify(viewport));
   }
   Object.assign(result,await page.evaluate(async f=>{
    const check=(v,n)=>{if(!v)throw Error(n);},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),pos=()=>[world.player.x,world.player.y,world.player.z];
    closePC();await window.__studioWalk(f.depot,2);check(world.canUseDepot(),'New depot location recognized');world.addItem(2270,2);const count=world.itemCount(2270);openDepot();check($('depotDialog').open,'New depot UI opens');check(world.depotTransfer('deposit',2270,1),'Actual source-backed depot deposit');check(world.itemCount(2270)===count-1&&world.depotItemCount(2270)===1,'Depot transfer conserves items');closeDepot();
    await window.__studioWalk(f.portal);check(same(pos(),f.entry),'Walking into explicit native teleport reaches declared destination');await window.__studioUp();
    await window.__studioWalk(f.chest,1);const ref=world.mapActionAt(...f.chest);check(ref?.item.uid===f.uid,'Moved UID is at its new tile');check(world.mapActionAt(...f.previousQuest)?.item.uid!==f.uid,'Old UID position does not retain its reward');
    const xp=world.storyState().trainerXp,coins=world.itemCount(2160);check(await world.useMapAction(ref),'Original quest reward works at new position');check(world.storageValue(f.uid)===1&&world.storyState().trainerXp===xp+30000&&world.itemCount(2160)===coins+50,'Exact original one-time reward');
    const saved=JSON.parse(JSON.stringify(world.save()));world=new BBTKCore.World(D,saved);check(world.storageValue(f.uid)===1,'Moved quest reward survives save1 reload');
    await D.world.around(...f.entry);Object.assign(world.player,{x:f.entry[0],y:f.entry[1],z:f.entry[2]});world.placePet();await window.__studioUp();await window.__studioWalk(f.chest,1);check(!await world.useMapAction(world.mapActionAt(...f.chest)),'No duplicate reward after reload');check(world.storyState().trainerXp===xp+30000&&world.itemCount(2160)===coins+50,'No duplicated XP/items');
    motion.clear();draw();renderUI();return{depot:true,explicitTeleport:true,movedUid:f.uid,oneTimeReward:true,save1:true,viewports:3};
   },fixture));
   await page.screenshot({path:path.resolve('test-results/studio-world-fixture.png')});
  }
  assert.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/studio-world-browser.json',JSON.stringify({...result,pageErrors:0},null,2));console.log('PASS map-authored terrain/services/actions '+JSON.stringify(result));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
