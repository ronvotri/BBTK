/* Actual built game, real direct WebRTC, detached owned roster/lobby bridge. */
'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{pack}=require('../tools/pack-lan-preview.cjs');
(async()=>{
 const entry=fs.readFileSync('dist/index.html','utf8');a(!entry.includes('BBTKLANLobby')&&!entry.includes('BBTKLANPreviewIdentity'),'Internal preview must remain out of production');
 const {identity,bundle,sha256}=pack(),b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try{
  const contexts=await Promise.all([b.newContext(),b.newContext()]),pages=await Promise.all(contexts.map(c=>c.newPage())),errors=[];
  const arena={rows:['.....','.....','.....','.....','.....'],host:{x:1,y:2},guest:{x:2,y:2}};
  for(let i=0;i<2;i++){
   const p=pages[i];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
   await p.addScriptTag({content:bundle});
   await p.evaluate(async({i,arena})=>{
    paused=true;world.tick=()=>{};globalThis.liveBefore=JSON.stringify(world.save());globalThis.events=[];
    const keys=i?['snorlax','rattata']:['pikachu','bulbasaur'];
    const fixture=new BBTKCore.World(D,{team:keys.map(key=>({key,level:100,hp:67,nickname:'local-private',xp:123,caughtBall:2147,boost:0})),active:1});
    globalThis.fixtureBefore=JSON.stringify(fixture.save());globalThis.fixture=fixture;
    globalThis.lobby=await BBTKLANLobby.create({world:fixture,name:i?'Khách':'Chủ phòng',slots:[1,0],arena,onEvent:e=>events.push(e.type)});
    const first=lobby.view(),member=first.local.team[0];
    if(member.key!==keys[1]||first.local.active!==0||first.local.team.length!==2||JSON.stringify(first.local).includes('local-private'))throw Error('Roster allowlist and slot order');
    // Returned views and subsequent live source edits cannot mutate the
    // locked copy prepared for the room.
    first.local.team[0].key='mew';const previous=fixture.team[1].level;fixture.team[1].level=1;
    if(lobby.view().local.team[0].key!==keys[1]||lobby.view().local.team[0].level!==previous)throw Error('Detached roster');
    fixture.team[1].level=previous;
    globalThis.other=await BBTKLANLobby.create({world:fixture,name:'Wrong arena',arena:{...arena,guest:{x:3,y:2}}});
    if(other.view().rules===lobby.view().rules)throw Error('Arena identity mismatch');
   },{i,arena});
  }
  const [host,guest]=pages,initial=await Promise.all(pages.map(p=>p.evaluate(()=>lobby.view())));
  a.equal(initial[0].rules,initial[1].rules);a(initial.every(v=>v.localKit.length===2&&v.state==='idle'&&!v.remote));
  const offer=await host.evaluate(()=>lobby.createOffer());a(offer.startsWith('BBTKLAN5:'));
  a(await guest.evaluate(async code=>{try{await other.acceptOffer(code);return false;}catch(e){return e.code==='incompatible-rules'&&other.view().state==='idle';}finally{other.close();}},offer));
  const answer=await guest.evaluate(code=>lobby.acceptOffer(code),offer);await host.evaluate(code=>lobby.acceptAnswer(code),answer);
  for(const p of pages)await p.waitForFunction(()=>lobby.view().state==='lobby');
  const ready=await Promise.all(pages.map(p=>p.evaluate(()=>lobby.view())));a.equal(ready[0].digest,ready[1].digest);a.deepEqual(ready[0].remote,ready[1].local);a.deepEqual(ready[1].remoteKit,ready[0].localKit);
  a(await host.evaluate(()=>{try{lobby.approve('0'.repeat(64));return false;}catch(e){return e.code==='invalid-local-approval';}}));
  await host.evaluate(()=>lobby.approve(lobby.view().digest));await guest.waitForFunction(()=>lobby.view().remoteReady);
  a.equal(await guest.evaluate(()=>lobby.view().localReady),false);a.equal(await host.evaluate(()=>lobby.view().state),'lobby');
  await guest.evaluate(()=>lobby.approve(lobby.view().digest));for(const p of pages)await p.waitForFunction(()=>lobby.view().state==='locked');
  for(const p of pages){const v=await p.evaluate(()=>lobby.view());a.equal(v.phase,'idle');a.equal(v.frame,null);}
  await host.evaluate(()=>lobby.start());a.equal(await host.evaluate(()=>lobby.view().phase),'waiting');a.equal(await guest.evaluate(()=>lobby.view().phase),'idle');
  await guest.evaluate(()=>lobby.start());for(const p of pages)await p.waitForFunction(()=>lobby.view().frame?.tick>=2);
  const switched=await host.evaluate(()=>lobby.switchMember(1));a(switched);await guest.waitForFunction(()=>lobby.view().frame?.host.slot===1);
  // Both installed games use the same locally captured roster and battle
  // rules, even while their single-player worlds remain paused/untouched.
  for(const p of pages){const v=await p.evaluate(()=>lobby.view());a.equal(v.phase,'active');a.equal(v.frame.host.team.length,2);a.equal(v.frame.guest.team.length,2);a.equal(v.frame.host.hp,100);}
  await guest.evaluate(()=>lobby.close());await host.waitForFunction(()=>lobby.view().closed);
  for(const p of pages){a(await p.evaluate(()=>JSON.stringify(world.save())===liveBefore&&JSON.stringify(fixture.save())===fixtureBefore));a.equal(await p.evaluate(()=>lobby.view().frame),null);}
  a.deepEqual(errors,[]);
  fs.mkdirSync('test-results',{recursive:true});const report={payloadFiles:identity.payload.length,lanModules:identity.modules.length,bundleSha256:sha256,rules:initial[0].rules,actualInstalledRoster:true,wrongArenaRejected:true,explicitTwoApprovals:true,explicitTwoStarts:true,actualSwitch:true,unchangedSave:true};
  fs.writeFileSync('test-results/lan-installed-lobby.json',JSON.stringify(report,null,2)+'\n');console.log('PASS LAN_INSTALLED_LOBBY '+JSON.stringify(report));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
