/* Real two-context WebRTC with autonomous host timer and guest replay. */
'use strict';
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http');
(async()=>{
 assert(!fs.readFileSync('dist/index.html','utf8').includes('BBTKLANV4'),'Unfinished LAN remains out of production');
 const server=http.createServer((q,r)=>{r.setHeader('Content-Type','text/html');r.end('<!doctype html><title>LAN live clock test</title>');});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const scripts=['lan-session','lan-battle-contract','lan-battle-session','lan-duel-movement','lan-duel-session','lan-live-session'].map(n=>fs.readFileSync('src/'+n+'.js','utf8'));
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
    localStorage.setItem('lan-save-sentinel','unchanged');globalThis.frames={};
    globalThis.session=new BBTKLANV4.LiveDuelSession({rules,catalog,profile,local,arena,pokemonSizes,stallMs:5000,onEvent:e=>{if(e.frame)frames[e.frame.tick]=e.frame;}});
   },{i,runtime:scripts.join('\n')});
  }
  const [host,guest]=pages,offer=await host.evaluate(()=>session.createOffer());assert(offer.startsWith('BBTKLAN4:'));
  const answer=await guest.evaluate(code=>session.acceptOffer(code),offer);await host.evaluate(code=>session.acceptAnswer(code),answer);
  for(const p of pages)await p.waitForFunction(()=>session.state==='lobby');
  for(const p of pages)await p.evaluate(()=>session.approve(session.plan.digest));
  for(const p of pages)await p.waitForFunction(()=>session.state==='locked');
  await Promise.all(pages.map(p=>p.evaluate(()=>session.activateMovement())));
  for(const p of pages)await p.waitForFunction(()=>session.view()?.tick>=5);
  assert(await host.evaluate(()=>session.move(0,-1)));assert(await guest.evaluate(()=>session.move(0,1)));
  await guest.waitForFunction(()=>session.view()?.host.y===1&&session.view()?.guest.y===3&&!session.outstanding);
  await guest.waitForFunction(()=>session.view()?.clockMs>=session.view()?.guest.nextAt);
  assert(await guest.evaluate(()=>session.switchMember(1)));
  await guest.waitForFunction(()=>session.view()?.guest.member==='guest:1'&&!session.outstanding);
  const sample=await guest.evaluate(()=>session.view());await host.waitForFunction(t=>session.frameAck>=t,sample.tick);
  assert.deepEqual(await host.evaluate(t=>frames[t],sample.tick),sample);
  const all=await guest.evaluate(t=>Object.values(frames).filter(f=>f.tick<=t),sample.tick);
  assert.equal(all.length,sample.tick+1);assert(all.every((f,i)=>f.tick===i&&f.clockMs===i*50));
  assert.deepEqual(await host.evaluate(t=>Object.values(frames).filter(f=>f.tick<=t),sample.tick),all);
  await guest.evaluate(()=>session.close());await host.waitForFunction(()=>session.closed);
  for(const p of pages){assert.equal(await p.evaluate(()=>session.view()),null);assert.equal(await p.evaluate(()=>session.timers.size),0);assert.equal(await p.evaluate(()=>localStorage.getItem('lan-save-sentinel')),'unchanged');}
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('PASS real two-context autonomous LAN v4 ticks, both movement inputs, switch, verified frame history, frame ACK and shutdown');
 }finally{try{if(browser)await browser.close();}finally{await new Promise(r=>server.close(r));}}
})().catch(e=>{console.error(e);process.exitCode=1;});
