/* CI-only generated fixture. NOT an operator-approved native map review.
   Uses actual tracked exported asset bytes to exercise the local build.
   All generated files, profile and server are disposable. Never publish. */
'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{gunzipSync}=require('node:zlib'),{spawnSync}=require('node:child_process');
const {chromium}=require('playwright'),{serverFor}=require('../tools/serve-quest-test.cjs');
const root=path.resolve(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n)),sha=b=>createHash('sha256').update(b).digest('hex');
function unpack(name){
 const manifest=JSON.parse(read('assets/'+name+'-parts.json'));
 const bytes=gunzipSync(Buffer.from(manifest.parts.map(p=>read('assets/'+name+'-parts/'+p).toString()).join(''),'base64'));
 assert.equal(sha(bytes),manifest.sha256);
 return bytes;
}
function currentFile(name){const p=path.join(root,name);return fs.existsSync(p)?sha(fs.readFileSync(p)):null;}
function directoryEntries(name){
 const p=path.join(root,name);
 if(!fs.existsSync(p))return null;
 // Hash contents too, so an existing audit file overwritten with the same
 // filename is not mistaken for untouched production output.
 function walk(dir){
  const entries={};
  for(const entry of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
   const file=path.join(dir,entry.name);
   entries[entry.name]=entry.isDirectory()?walk(file):entry.isFile()?sha(fs.readFileSync(file)):'NONREGULAR';
  }
  return entries;
 }
 return walk(p);
}
async function main(){
 const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'bbtk-quest-web-ci-'));
 let server,browser;
 try{
  const worldBytes=unpack('world'),dataBytes=unpack('data'),itemBytes=read('assets/items.json');
  const world=JSON.parse(worldBytes),data=JSON.parse(dataBytes.toString().trim().replace(/^const GAME_DATA=/,'').replace(/;$/,''));
  const cert=JSON.parse(read('assets/map-import-lineage.json'));
  assert.equal(cert.policy,'studio-world-v3');assert.equal(cert.worldSha256,sha(worldBytes));
  const score=n=>Math.abs(n.x-data.start[0])+Math.abs(n.y-data.start[1])+100*Math.abs(n.z-data.start[2]);
  const npc=world.npcs.filter(n=>n.name==='Mark').sort((a,b)=>score(a)-score(b))[0];
  assert(npc&&typeof npc.id==='string','Need actual exported Mark placement');
  const anchor={npcName:npc.name,position:[npc.x,npc.y,npc.z]},key='bbtk.custom.ci-fixture';
  const q={key,title:'QUEST TEST CI FIXTURE',referenceId:null,minimumPartnerLevel:1,prerequisites:[],repeatPolicy:'once',
   start:anchor,turnIn:anchor,dialogue:{offer:'CI-only fixture',progress:'CI fixture stock',complete:'CI fixture reward'},
   objectives:[{key:'collect-1',type:'collect',itemId:2147,count:1}],reward:{trainerXp:0,coins:1,items:[]}};
  // Synthetic review identity is explicit, and exists only in this runner.
  // This is not a substitute for saved OTBM/spawn review by the editor.
  const review=sha('CI_ONLY_SYNTHETIC_REVIEW:'+JSON.stringify(q));
  const source={map:{name:'poke.otbm',sha256:cert.candidateSource.map},sidecars:{spawn:{name:'spawn.xml',sha256:cert.candidateSource.spawn}}};
  if(cert.candidateSource.house)source.sidecars.house={name:'houses.xml',sha256:cert.candidateSource.house};
  const schema='bbtk-quest-candidate-envelope-v1';
  const payload={schema,status:'TEST_ONLY',readyToActivate:false,worldSha256:sha(worldBytes),baseDataSha256:sha(dataBytes),baseItemsSha256:sha(itemBytes),
   source,reviewSha256:review,draftSha256:sha('CI_ONLY_DRAFT:'+JSON.stringify(q)),catalogueSha256:sha('CI_ONLY_CATALOGUE:'+sha(dataBytes)+sha(itemBytes)),
   runtime:{schema:'bbtk-custom-quests-runtime-v1',activation:'REVIEWED_CANDIDATE',quests:[q]},
   bindings:[{key,anchors:{start:{id:npc.id,...anchor},turnIn:{id:npc.id,...anchor}},objectives:[{key:'collect-1',type:'collect'}]}],
   pending:['TEST_BUILD_ADMISSION','CI_SYNTHETIC_FIXTURE_NOT_OWNER_REVIEW']};
  const payloadJson=JSON.stringify(payload),payloadSha256=sha(payloadJson),file=path.join(scratch,'ci-fixture.json');
  fs.writeFileSync(file,JSON.stringify({schema,payloadJson,payloadSha256}));
  const before={data:currentFile('assets/data.js'),dist:directoryEntries('dist'),audit:directoryEntries('test-results')};
  const build=spawnSync(process.execPath,['--max-old-space-size=6144','tools/build.mjs','--quest-test','--quest-package',file,'--expected-quest-sha',payloadSha256,'--quest-scratch',scratch],
   {cwd:root,encoding:'utf8',maxBuffer:24*1024*1024,timeout:12*60*1000});
  if(build.status!==0){console.error(build.stdout?.slice(-8000),build.stderr?.slice(-8000));throw build.error||Error('Quest test build failed '+build.status);}
  const match=build.stdout.split('\n').find(s=>s.startsWith('QUEST_TEST_LOCAL '));assert(match,'Missing local build receipt');
  const out=JSON.parse(match.slice('QUEST_TEST_LOCAL '.length)).directory;
  assert.deepEqual({data:currentFile('assets/data.js'),dist:directoryEntries('dist'),audit:directoryEntries('test-results')},before,'Normal build outputs changed');
  for(const name of ['service-room-audit.json','camp-source-tent.png','camp-source-tent.json',
   'owned-passive-source-audit.json','shiny-selected-native-variants.json','shiny-native-source-audit.json',
   'shiny-unresolved-source-evidence.json','shiny-pmd-runtime-audit.json'])
    assert(fs.statSync(path.join(out,'audit',name)).size>0,'Missing isolated build audit: '+name);
  const local=serverFor(out);server=local.server;
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+local.record.route+'index.html';
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error('BROWSER_PAGE_ERROR',e.message);});
  page.on('console',m=>{if(m.type()==='error')console.error('BROWSER_CONSOLE_ERROR',m.text().slice(0,2000));});
  async function waitReady(){
   try{await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:180000});}
   catch(e){console.error('QUEST_TEST_STARTUP',await page.evaluate(()=>({loading:document.getElementById('loading')?.textContent,error:document.body.dataset.error,ready:document.body.dataset.ready})).catch(()=>null));throw e;}
  }
  const stableSentinel='{"ciSentinel":"do not load or change this save"}';
  await page.addInitScript(value=>{if(localStorage.getItem('pokebbtk-standalone-v001')===null)localStorage.setItem('pokebbtk-standalone-v001',value);},stableSentinel);
  await page.goto(url,{timeout:120000});
  await waitReady();
  const result=await page.evaluate(async ({key,anchor,storageKey,stableSentinel,payloadSha256})=>{
   const check=(v,m)=>{if(!v)throw Error(m);};
   check(document.body.dataset.questTest===payloadSha256,'Test package attached');
   check(STORAGE===storageKey&&localStorage.getItem('pokebbtk-standalone-v001')===stableSentinel,'Stable save isolated');
   check($('updateButton').disabled&&$('loadButton').disabled,'Update/import disabled');
   check(!navigator.serviceWorker.controller&&(await navigator.serviceWorker.getRegistrations()).length===0,'No service worker');
   check(BBTKCustomQuestWorld.inspect(world,key).status==='new','Runtime admitted to actual World');
   for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
   paused=true;
   // This fixture positions a disposable character for UI interaction.
   // It deliberately does not claim actual walking/route QA.
   const npc=world.npcs.find(n=>n.name===anchor.npcName&&[n.x,n.y,n.z].every((v,i)=>v===anchor.position[i]));
   check(npc,'Exact runtime NPC');
   await D.world.around(...anchor.position);
   let spot=null;
   for(let dy=-2;dy<=2&&!spot;dy++)for(let dx=-2;dx<=2&&!spot;dx++){
    const p={x:npc.x+dx,y:npc.y+dy,z:npc.z};
    if((dx||dy)&&world.canWalk(p.x,p.y,p.z)&&world.canTalkFrom(npc.id,p))spot=p;
   }
   check(spot,'NPC talk approach in fixture');Object.assign(world.player,spot);world.placePet();motion.clear();
   world.balls=Math.max(1,world.balls);world.coins=Math.min(world.coins,999998);
   check(openNpc(npc.id),'Open custom NPC dialogue');
   const button=label=>Array.from($('npcDialog').querySelectorAll('button')).find(b=>b.textContent===label&&!b.disabled);
   check(button('Nhận nhiệm vụ'),'Accept action');button('Nhận nhiệm vụ').click();
   check(BBTKCustomQuestWorld.inspect(world,key).status==='active','Accepted');
   check(button('Kiểm tra vật phẩm'),'Collect action');button('Kiểm tra vật phẩm').click();
   const coins=world.coins,balls=world.balls;
   check(button('Nhận phần thưởng'),'Claim action');button('Nhận phần thưởng').click();
   check(world.coins===coins+1&&world.balls===balls-1,'Exact atomic fixture reward');
   check(BBTKCustomQuestWorld.inspect(world,key).status==='claimed','Claim recorded');
   check(!button('Nhận phần thưởng'),'Cannot repeat claim');
   save();
   const stored=JSON.parse(localStorage.getItem(storageKey));
   check(stored.story.customQuests.entries[key].status==='claimed','Separate test save persisted');
   check(localStorage.getItem('pokebbtk-standalone-v001')===stableSentinel,'Stable save untouched');
   return {coins:stored.coins,balls:stored.balls};
  },{key,anchor,storageKey:local.record.storageKey,stableSentinel,payloadSha256});
  await page.reload({timeout:120000});
  await waitReady();
  const reloaded=await page.evaluate(({key,stableSentinel})=>({status:BBTKCustomQuestWorld.inspect(world,key).status,coins:world.coins,balls:world.balls,stable:localStorage.getItem('pokebbtk-standalone-v001')===stableSentinel}),{key,stableSentinel});
  assert.deepEqual(reloaded,{status:'claimed',...result,stable:true});
  assert.deepEqual(errors,[]);
  console.log('PASS actual exported-world Quest Test browser smoke (CI fixture, not owner map/quest or route QA)');
 }finally{
  if(browser)await browser.close();
  if(server)await new Promise(resolve=>server.close(resolve));
  fs.rmSync(scratch,{recursive:true,force:true});
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
