'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 const seed=await p.evaluate(()=>{
  world.tick=()=>{};world.team[world.active].level=100;const ok=world.joinClan('naturia',true)&&world.beginClanTask();if(!ok)throw Error('Cannot start actual Clan task');
  const t=world.clanInfo().task,loot=D.world.pack.loot,fee=t.fees.find(f=>D.spawns.some(s=>s.sourceName&&loot[s.name]?.some(d=>Number(d.id)===f.id&&Number(d.chance)>0)&&!D.itemCatalog[f.id]?.unresolvedSourceLoot));if(!fee)throw Error('No real source fee');
  const spawn=D.spawns.find(s=>s.sourceName&&loot[s.name]?.some(d=>Number(d.id)===fee.id&&Number(d.chance)>0));
  // Deliberately synthetic discovery fixture; actual source drop table and placement.
  world.storyState().defeated={[spawn.name]:true};world.storyState().counts={};world.storyState().dexCaptured={};openClan();
  const before=JSON.stringify(world.save()),g=world.clanGuide(),group=g.groups.find(g=>g.id===fee.id);
  if(!group?.rows.some(r=>r.key===spawn.name))throw Error('Real fee source omitted');
  return {fee:fee.id,key:spawn.name,id:world.catalog[spawn.name].id,before};
 });
 const fee=p.locator('.clanGuide[data-guide-kind="loot"][data-guide-id="'+seed.fee+'"]');a(await fee.count());
 await fee.locator('summary').tap();const source=fee.locator('[data-guide-species="'+seed.key+'"]');a(await source.isVisible());
 a(await fee.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'portrait guide fits');
 await source.tap();a(await p.locator('#dex').isVisible());a.equal(await p.locator('#clanDialog').evaluate(e=>e.open),false);a.equal(await p.locator('#dexSearch').inputValue(),String(seed.id));a.equal(await p.evaluate(()=>selectedDex),seed.key);
 a.equal(await p.evaluate(()=>JSON.stringify(world.save())),seed.before,'guide does not pay fees or change save');
 await p.locator('#closeDex').tap();await p.evaluate(()=>{for(const f of world.clanInfo().task.fees)world.addItem(f.id,f.count);openClan();});
 await p.getByRole('button',{name:'Nộp vật phẩm',exact:true}).tap();a.equal(await p.evaluate(()=>world.clanInfo().quest.phase),'capture');
 a(await p.locator('.clanGuide[data-guide-kind="capture"]').count());
 const hunt=await p.evaluate(()=>{
  // Fixture for the hunt phase; do not represent it as a real catch.
  const i=world.clanInfo(),q=i.quest,t=i.task;q.captured=true;q.phase='hunt';
  world.storyState().defeated=Object.fromEntries(D.species.map(s=>[s.key,true]));
  renderClan();
  const g=world.clanGuide(),valid=g.groups.every(group=>group.rows.length>0&&group.rows.every(r=>{const s=world.catalog[r.key];return [s.type1,s.type2].includes(group.id)&&D.spawns.some(p=>p.name===r.key&&p.sourceName&&world.sourceWildRange(p)?.[1]>=group.minimum);}));
  return {valid,groups:g.groups.map(g=>({id:g.id,rows:g.rows.length,minimum:g.minimum})),save:JSON.stringify(world.save())};
 });
 a(hunt.valid);a.equal(hunt.groups.length,2);a.equal(await p.locator('.clanGuide[data-guide-kind="hunt"]').count(),2);
 const section=p.locator('.clanGuide[data-guide-kind="hunt"]').first();await section.locator('summary').tap();a(await section.locator('[data-guide-species]').first().isVisible());
 for(const viewport of [{width:568,height:320},{width:844,height:390},{width:390,height:844}]){
  await p.setViewportSize(viewport);a(await p.locator('#clanDetail').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'no horizontal overflow '+viewport.width);
 }
 a.equal(await p.evaluate(()=>JSON.stringify(world.save())),hunt.save,'opening guide does not award hunt credit');
 fs.mkdirSync('test-results',{recursive:true});await p.screenshot({path:'test-results/clan-guide-portrait.png'});
 fs.writeFileSync('test-results/clan-guide-browser.json',JSON.stringify({fee:seed.fee,species:seed.key,hunts:hunt.groups,fixture:'synthetic discovery and phase; actual canonical spawn and loot, real fee transaction and Pokédex UI',physicalDevice:false},null,2));a.deepEqual(errors,[]);
 console.log('PASS Clan fee and hunt source guide, real Pokédex link, phase guards, three viewport bounds and unchanged quest/save');
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
