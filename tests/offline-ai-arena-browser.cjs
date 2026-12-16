/* Real built catalog, no transport, shared arena and combat engine. */
'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{pack}=require('../tools/pack-lan-preview.cjs');
(async()=>{
 const {bundle}=pack(),browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}}),errors=[],network=[];
  p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);
  await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
  await p.addScriptTag({content:bundle});p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  const report=await p.evaluate(async()=>{
   paused=true;world.tick=()=>{};const before=JSON.stringify(world.save());
   // Start outside normal skill range so the AI must move before attacking.
   const arena={rows:Array(5).fill('.'.repeat(21)),host:{x:1,y:2},guest:{x:19,y:2}};
   const fixture=new BBTKCore.World(D,{team:[{key:'rattata',level:100,hp:67}],active:0}),saved=JSON.stringify(fixture.save());
   globalThis.RTCPeerConnection=class{constructor(){throw Error('offline-duel-created-peer');}};
   const opponent={name:'Huấn luyện viên AI',team:[{key:'ditto',level:100},{key:'pikachu',level:100}]};
   const events=[];const duel=await BBTKOfflineDuel.create({world:fixture,name:'Player',arena,opponent,manualClock:true,onEvent:e=>events.push(e)});
   const check=(ok,n)=>{if(!ok)throw Error(n);};
   check(duel.view().phase==='idle'&&duel.view().mode==='ai','Explicit offline lobby');
   check(!duel.move(1,0)&&!duel.step(),'No action before approval/start');
   await duel.approve(duel.view().digest);duel.start();
   check(duel.step()&&duel.view().frame.guest.slot===0,'AI retains its usable Transform user');
   let moved=false,cast=false,transformed=false;
   for(let i=0;i<1000&&!duel.view().terminal;i++){
    duel.step();const v=duel.view(),r=events.at(-1)?.results||[];
    moved||=v.frame.guest.x!==arena.guest.x||v.frame.guest.y!==arena.guest.y;
    cast||=r.some(x=>x.role==='guest'&&x.type==='cast'&&x.accepted);transformed||=r.some(x=>x.role==='guest'&&x.transform?.key==='rattata');
    if(cast&&moved&&v.frame.host.hp<100)break;
   }
   check(moved&&cast&&transformed&&duel.view().frame.host.hp<100,'AI moves, transforms and casts copied skill');
   const frame=duel.view().frame;check(frame.guest.team[1].hp===100,'No AI stat mutation');
   duel.close();check(!duel.step()&&!duel.cast(0)&&duel.view().closed,'No commands after close');
   check(JSON.stringify(world.save())===before&&JSON.stringify(fixture.save())===saved,'Save isolation');
   // The same real AI must switch instead of repeatedly walking toward
   // an opponent that Transform is forbidden to copy.
   const dittoWorld=new BBTKCore.World(D,{team:[{key:'ditto',level:100,hp:67}],active:0}),dittoSave=JSON.stringify(dittoWorld.save());
   const mirror=await BBTKOfflineDuel.create({world:dittoWorld,name:'Ditto Player',arena:{...arena,guest:{x:2,y:2}},opponent,manualClock:true});
   await mirror.approve(mirror.view().digest);mirror.start();
   check(mirror.step()&&mirror.view().frame.guest.slot===1,'AI switches when both active Pokémon are Ditto');
   mirror.close();check(JSON.stringify(dittoWorld.save())===dittoSave,'Mirror matchup save isolation');
   globalThis.fixture=fixture;globalThis.fixtureBefore=saved;globalThis.liveBefore=before;
   globalThis.preview=BBTKLANLobbyUI.mount({world:fixture,arena:{...arena,guest:{x:2,y:2}},opponent});
   return {aiTransform:true,dittoMirrorSwap:true,aiMove:true,aiCast:true,actualDamage:true,explicitStart:true,saveIsolation:true,noPeer:true};
  });
  await p.locator('#ai').click();await p.locator('#status[data-mode=ai][data-state=lobby]').waitFor();
  await p.locator('#approve').click();await p.locator('#status[data-state=locked]').waitFor();await p.locator('#start').click();
  await p.locator('#arenaPanel').waitFor({state:'visible'});await p.waitForFunction(()=>document.querySelector('[data-bbtk-lan-preview]').shadowRoot.querySelector('[data-local=false]').dataset.key==='rattata');
  await p.locator('#exit').click();a.equal(await p.locator('[data-bbtk-lan-preview]').count(),0);
  a(await p.evaluate(()=>JSON.stringify(world.save())===liveBefore&&JSON.stringify(fixture.save())===fixtureBefore));
  a.deepEqual(errors,[]);a.deepEqual(network,[]);console.log('PASS OFFLINE_AI_ARENA '+JSON.stringify({...report,sharedUi:true,noHttp:true,cleanup:true}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
