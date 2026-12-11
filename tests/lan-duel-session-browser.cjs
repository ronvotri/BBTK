/* Actual WebRTC transport, fixture arena, manual host steps. */
'use strict';
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http');
(async()=>{
 assert(!fs.readFileSync('dist/index.html','utf8').includes('BBTKLANV3'),'Unfinished duel transport stays out of production');
 const server=http.createServer((q,r)=>{r.setHeader('Content-Type','text/html');r.end('<!doctype html><title>LAN movement test</title>');});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const scripts=['lan-session','lan-battle-contract','lan-battle-session','lan-duel-movement','lan-duel-session'].map(n=>fs.readFileSync('src/'+n+'.js','utf8'));
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
  const contexts=await Promise.all([browser.newContext(),browser.newContext()]),pages=await Promise.all(contexts.map(c=>c.newPage())),errors=[],external=[];
  for(let i=0;i<2;i++){
   const p=pages[i];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(origin+'/'))external.push(r.url());});
   await p.goto(origin);for(const content of scripts)await p.addScriptTag({content});
   await p.evaluate(async({i,runtime})=>{
    const catalog={pikachu:{id:25},raichu:{id:26}},profile=()=>({active:[{index:0}],passive:[]}),pokemonSizes={species:{25:{baseSpeed:90},26:{baseSpeed:110}}};
    const arena={rows:['.....','.....','.....','.....','.....'],host:{x:1,y:2},guest:{x:3,y:2}},enc=new TextEncoder();
    const rules=await BBTKLANBattle.fingerprint({runtime:enc.encode(runtime),arena:enc.encode(JSON.stringify(arena))});
    const contract=BBTKLANBattle.createContract({rules,catalog,profile}),local=contract.project(i?'Khách':'Chủ phòng',[{key:'pikachu',level:50},{key:'raichu',level:60}]);
    localStorage.setItem('lan-save-sentinel','unchanged');globalThis.events=[];
    globalThis.session=new BBTKLANV3.DuelSession({rules,catalog,profile,local,arena,pokemonSizes,onEvent:e=>events.push(e)});
   },{i,runtime:scripts.join('\n')});
  }
  const [host,guest]=pages,offer=await host.evaluate(()=>session.createOffer());assert(offer.startsWith('BBTKLAN3:'));
  const answer=await guest.evaluate(code=>session.acceptOffer(code),offer);await host.evaluate(code=>session.acceptAnswer(code),answer);
  for(const p of pages)await p.waitForFunction(()=>session.state==='lobby');
  for(const p of pages)await p.evaluate(()=>session.approve(session.plan.digest));
  for(const p of pages)await p.waitForFunction(()=>session.state==='locked');
  await host.evaluate(()=>session.activateMovement());await guest.waitForFunction(()=>session.remoteSetup!==null);
  assert.equal(await host.evaluate(()=>session.movementState),'waiting');await guest.evaluate(()=>session.activateMovement());
  for(const p of pages)await p.waitForFunction(()=>session.movementState==='active');
  const sameFrame=async()=>{const h=await host.evaluate(()=>session.view());await guest.waitForFunction(t=>session.view()?.tick===t,h.tick);assert.deepEqual(await guest.evaluate(()=>session.view()),h);return h;};
  await sameFrame();
  await host.evaluate(()=>session.move(1,0));await guest.evaluate(()=>session.move(-1,0));await host.waitForFunction(()=>session.commands.guest!==null);
  await host.evaluate(()=>session.step());let v=await sameFrame();assert.equal(v.host.x,1);assert.equal(v.guest.x,3);
  await host.evaluate(()=>session.move(0,-1));await guest.evaluate(()=>session.move(0,1));await host.waitForFunction(()=>session.commands.guest!==null);
  await host.evaluate(()=>session.step());v=await sameFrame();assert.equal(v.host.y,1);assert.equal(v.guest.y,3);
  await host.evaluate(()=>{while(session.view().clockMs<session.view().guest.nextAt)session.step();});await sameFrame();
  await guest.evaluate(()=>session.switchMember(1));await host.waitForFunction(()=>session.commands.guest!==null);
  await host.evaluate(()=>session.step());v=await sameFrame();assert.equal(v.guest.member,'guest:1');
  assert.equal(await guest.evaluate(()=>session.outstanding),null);
  await guest.evaluate(()=>session.close());await host.waitForFunction(()=>session.closed);
  for(const p of pages){assert.equal(await p.evaluate(()=>session.view()),null);assert.equal(await p.evaluate(()=>session.timers.size),0);assert.equal(await p.evaluate(()=>localStorage.getItem('lan-save-sentinel')),'unchanged');}
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('PASS real two-context LAN v3 movement, collision, switch, authoritative state replay and close; no save writes');
 }finally{try{if(browser)await browser.close();}finally{await new Promise(r=>server.close(r));}}
})().catch(e=>{console.error(e);process.exitCode=1;});
