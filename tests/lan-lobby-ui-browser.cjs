/* Actual installed game, two independent Chromium contexts, user-driven LAN lobby. */
'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{pack}=require('../tools/pack-lan-preview.cjs');
(async()=>{
 a(!fs.readFileSync('dist/index.html','utf8').includes('BBTKLANLobbyUI'),'Preview UI must remain absent from production');
 const {bundle}=pack(),b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try{
  const contexts=await Promise.all([b.newContext({viewport:{width:390,height:844}}),b.newContext({viewport:{width:1024,height:720}})]),pages=await Promise.all(contexts.map(c=>c.newPage())),errors=[];
  for(let i=0;i<2;i++){
   const p=pages[i];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
   await p.addScriptTag({content:bundle});
   await p.evaluate(i=>{
    paused=true;world.tick=()=>{};globalThis.liveBefore=JSON.stringify(world.save());
    globalThis.padFixture={axes:[0,0,0,0],buttons:[],connected:true};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>padFixture.connected?[{index:0,id:'LAN QA standard',mapping:'standard',connected:true,axes:padFixture.axes,buttons:Array.from({length:17},(_,j)=>({pressed:padFixture.buttons.includes(j),value:padFixture.buttons.includes(j)?1:0}))}]:[]});
    const priorPoll=pollGamepad;globalThis.singlePadPolls=0;globalThis.sentinelPoll=(...args)=>{singlePadPolls++;return priorPoll(...args);};pollGamepad=sentinelPoll;
    const keys=i?['rattata','ditto']:['pikachu','bulbasaur'];
    globalThis.fixture=new BBTKCore.World(D,{team:keys.map(key=>({key,level:100,hp:67,nickname:'local-private'})),active:0});
    globalThis.fixtureBefore=JSON.stringify(fixture.save());
    globalThis.preview=BBTKLANLobbyUI.mount({world:fixture,arena:{rows:['.....','.....','.....','.....','.....'],host:{x:1,y:2},guest:{x:2,y:2}}});
   },i);
   const box=await p.locator('[data-bbtk-lan-preview] dialog').boundingBox(),viewport=p.viewportSize();
   a(box&&box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width+1&&box.y+box.height<=viewport.height+1);
   await p.locator('#playerName').fill(i?'Khách':'Chủ phòng');
   a.equal(await p.locator('#choices input:checked').count(),2);
  }
  const [h,g]=pages,button=(p,id)=>p.locator('[data-bbtk-lan-preview] #'+id),status=(p,state,phase)=>p.waitForFunction(({state,phase})=>{const s=document.querySelector('[data-bbtk-lan-preview]')?.shadowRoot.getElementById('status');return s?.dataset.state===state&&(!phase||s.dataset.phase===phase);},{state,phase});
  await h.getByTestId('slot-1').uncheck();await h.getByTestId('slot-0').uncheck();await button(h,'host').click();
  await h.locator('#notice').filter({hasText:'Hãy chọn từ 1 đến 6 Pokémon'}).waitFor();
  await h.getByTestId('slot-0').check();await button(h,'host').click();
  await h.waitForFunction(()=>document.querySelector('[data-bbtk-lan-preview]').shadowRoot.getElementById('codeOut').value.startsWith('BBTKLAN5:'));
  const offer=await h.locator('#codeOut').inputValue();await g.locator('#offerIn').fill(offer);await button(g,'join').click();
  await g.waitForFunction(()=>document.querySelector('[data-bbtk-lan-preview]').shadowRoot.getElementById('codeOut').value.startsWith('BBTKLAN5:'));
  await h.locator('#answerIn').fill(await g.locator('#codeOut').inputValue());await button(h,'connect').click();
  for(const p of pages)await status(p,'lobby');
  a.equal(await h.locator('#own .member').count(),1);a.equal(await h.locator('#other .member').count(),2);
  a.equal(await g.locator('#other .member').count(),1);
  const dittoRow=h.locator('#other .member').filter({hasText:'Ditto'});
  a.equal(await dittoRow.count(),1);
  await dittoRow.locator('details summary').first().click();
  a((await dittoRow.innerText()).includes('Transform · Có thể dùng'));
  a(!(await h.locator('#other').innerText()).includes('local-private'));
  for(const p of pages)a(await button(p,'start').isDisabled());
  await button(h,'approve').click();await g.locator('#other h3').filter({hasText:'Đã xác nhận'}).waitFor();
  a(await button(g,'start').isDisabled());await button(g,'approve').click();
  for(const p of pages)await status(p,'locked','idle');
  await button(h,'start').click();await status(h,'locked','waiting');a.equal(await g.locator('#status').getAttribute('data-phase'),'idle');
  await button(g,'start').click();for(const p of pages)await status(p,'locked','active');
  // Use the real arena panel and session instead of direct engine calls.
  for(const p of pages){
   await p.locator('#arenaPanel').waitFor({state:'visible'});
   a.equal(await p.locator('#arenaPanel [data-skill]').count(),6);
   a.equal(await p.locator('#arenaPanel [data-role]').count(),2);
   a.equal(await p.locator('#arenaPanel [data-side=own] progress').getAttribute('value'),'100');
   const board=await p.locator('#arenaPanel .lan-arena-board').boundingBox(),viewport=p.viewportSize();
   a(board&&board.x>=0&&board.x+board.width<=viewport.width+1);
  }
  const ownActor=h.locator('#arenaPanel [data-local=true]'),remoteActor=g.locator('#arenaPanel [data-local=false]');
  a.equal(await ownActor.getAttribute('data-x'),'1');a.equal(await remoteActor.getAttribute('data-x'),'1');
  await h.waitForFunction(()=>{const a=document.querySelector('[data-bbtk-lan-preview]').shadowRoot.querySelector('[data-local=true]');return a.dataset.spriteVariant==='normal'&&a.dataset.spriteFrame!==''&&!a.querySelector('canvas').hidden;});
  await h.waitForFunction(()=>{const a=document.querySelector('[data-bbtk-lan-preview]').shadowRoot.querySelector('[data-local=true]');return a.dataset.pose==='Idle'&&Number(a.dataset.spriteFrame)>0;});
  a.equal(await ownActor.getAttribute('data-facing'),'2');
  await h.locator('#arenaPanel [data-dx="-1"][data-dy="0"]').scrollIntoViewIfNeeded();
  const left=h.locator('#arenaPanel [data-dx="-1"][data-dy="0"]');
  const leftBox=await left.boundingBox();await h.mouse.move(leftBox.x+leftBox.width/2,leftBox.y+leftBox.height/2);await h.mouse.down();
  await h.waitForFunction(()=>document.querySelector('[data-bbtk-lan-preview]').shadowRoot.querySelector('[data-local=true]').dataset.x==='0');
  a.equal(await ownActor.getAttribute('data-facing'),'6');
  await h.mouse.up();await g.waitForFunction(()=>document.querySelector('[data-bbtk-lan-preview]').shadowRoot.querySelector('[data-local=false]').dataset.x==='0');
  // Standard Gamepad API sample drives the real UI without reaching the
  // installed single-player poll. Neutral gate before accepting stick/edge.
  await h.bringToFront();
  await h.evaluate(()=>{padFixture.axes=[0,0,0,0];padFixture.buttons=[];window.dispatchEvent(new Event('focus'));});
  await h.waitForFunction(()=>!document.hidden&&document.querySelector('[data-bbtk-lan-preview]').shadowRoot.querySelector('.lan-pad-state').dataset.armed==='true');
  await h.evaluate(()=>{padFixture.axes=[0,-1,0,0];});
  try{await h.waitForFunction(()=>Number(document.querySelector('[data-bbtk-lan-preview]').shadowRoot.querySelector('[data-local=true]').dataset.y)<2);}
  catch(e){console.error('LAN_PAD_MOVE_DIAGNOSTIC',await h.evaluate(()=>{const s=document.querySelector('[data-bbtk-lan-preview]').shadowRoot,a=s.querySelector('[data-local=true]'),p=s.querySelector('.lan-pad-state');return {hidden:document.hidden,focus:document.hasFocus(),status:s.getElementById('status').textContent,position:{x:a.dataset.x,y:a.dataset.y},pad:{...p.dataset},axes:padFixture.axes};}));throw e;}
  await h.evaluate(()=>{padFixture.axes=[0,0,0,0];});
  await g.waitForFunction(()=>Number(document.querySelector('[data-bbtk-lan-preview]').shadowRoot.querySelector('[data-local=false]').dataset.y)<2);
  await g.bringToFront();
  await g.evaluate(()=>{padFixture.axes=[0,0,0,0];padFixture.buttons=[];window.dispatchEvent(new Event('focus'));});
  await g.waitForFunction(()=>!document.hidden&&document.querySelector('[data-bbtk-lan-preview]').shadowRoot.querySelector('.lan-pad-state').dataset.armed==='true');
  await g.evaluate(()=>{const b=padConfig().bindings;padFixture.buttons=[b.modifier,b.skill1];});
  // A switch is a real synchronized command, not a DOM-only selection.
  await g.waitForFunction(()=>document.querySelector('[data-bbtk-lan-preview]').shadowRoot.querySelector('[data-local=true]').dataset.key==='ditto');
  await g.evaluate(()=>{padFixture.buttons=[];});
  for(const p of pages)a.equal(await p.evaluate(()=>singlePadPolls),0);
  await h.waitForFunction(()=>document.querySelector('[data-bbtk-lan-preview]').shadowRoot.querySelector('[data-local=false]').dataset.key==='ditto');
  await g.waitForFunction(()=>document.querySelector('[data-bbtk-lan-preview]').shadowRoot.querySelector('[data-local=true]').dataset.key==='ditto');
  const transform=g.locator('#arenaPanel [data-skill="0"]');await transform.filter({hasText:'Transform'}).waitFor();
  await g.waitForFunction(()=>!document.querySelector('[data-bbtk-lan-preview]').shadowRoot.querySelector('#arenaPanel [data-skill="0"]').disabled);
  await transform.click();
  await g.waitForFunction(()=>document.querySelector('[data-bbtk-lan-preview]').shadowRoot.querySelector('[data-local=true]').dataset.key==='pikachu');
  await h.waitForFunction(()=>document.querySelector('[data-bbtk-lan-preview]').shadowRoot.querySelector('[data-local=false]').dataset.key==='pikachu');
  a(!(await g.locator('#arenaPanel [data-skill="0"]').innerText()).includes('Transform'));
  await button(g,'reset').click();await status(h,'closed');await status(g,'idle');
  for(const p of pages){
   await button(p,'exit').click();a.equal(await p.locator('[data-bbtk-lan-preview]').count(),0);
   a(await p.evaluate(()=>pollGamepad===sentinelPoll));
   a(await p.evaluate(()=>JSON.stringify(world.save())===liveBefore&&JSON.stringify(fixture.save())===fixtureBefore));
  }
  a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});
  const report={mobilePortrait:true,desktop:true,actualRosterSelection:true,manualOfferAnswer:true,transformRosterSkill:true,independentApprovals:true,independentStart:true,arenaFramePositions:true,arenaSixSkills:true,arenaMove:true,arenaSwitch:true,animatedInstalledSheet:true,confirmedDirection:true,gamepadMove:true,gamepadPartyChord:true,singlePlayerPadIsolation:true,gamepadPollRestored:true,transformCopiedSlots:true,leaveCleanup:true,unchangedSave:true};
  fs.writeFileSync('test-results/lan-lobby-ui.json',JSON.stringify(report,null,2)+'\n');console.log('PASS LAN_LOBBY_UI '+JSON.stringify(report));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
