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
    const keys=i?['rattata','mew']:['pikachu','bulbasaur'];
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
  a((await h.locator('#other').innerText()).includes('Chưa có active skill dùng được'));
  a(!(await h.locator('#other').innerText()).includes('local-private'));
  for(const p of pages)a(await button(p,'start').isDisabled());
  await button(h,'approve').click();await g.locator('#other h3').filter({hasText:'Đã xác nhận'}).waitFor();
  a(await button(g,'start').isDisabled());await button(g,'approve').click();
  for(const p of pages)await status(p,'locked','idle');
  await button(h,'start').click();await status(h,'locked','waiting');a.equal(await g.locator('#status').getAttribute('data-phase'),'idle');
  await button(g,'start').click();for(const p of pages)await status(p,'locked','active');
  await button(g,'reset').click();await status(h,'closed');await status(g,'idle');
  for(const p of pages){
   await button(p,'exit').click();a.equal(await p.locator('[data-bbtk-lan-preview]').count(),0);
   a(await p.evaluate(()=>JSON.stringify(world.save())===liveBefore&&JSON.stringify(fixture.save())===fixtureBefore));
  }
  a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});
  const report={mobilePortrait:true,desktop:true,actualRosterSelection:true,manualOfferAnswer:true,unsupportedSkillWarning:true,independentApprovals:true,independentStart:true,leaveCleanup:true,unchangedSave:true};
  fs.writeFileSync('test-results/lan-lobby-ui.json',JSON.stringify(report,null,2)+'\n');console.log('PASS LAN_LOBBY_UI '+JSON.stringify(report));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
