/* Real two-context WebRTC match negotiation. No simulation or production UI. */
'use strict';
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http');
(async()=>{
 assert(!fs.readFileSync('dist/index.html','utf8').includes('BBTKLANV2'),'Internal LAN v2 must stay out of production');
 const server=http.createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>LAN v2 negotiation test</title>');});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const scripts=['lan-session','lan-battle-contract','lan-battle-session'].map(n=>fs.readFileSync('src/'+n+'.js','utf8'));
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
  const contexts=await Promise.all([browser.newContext(),browser.newContext()]),pages=await Promise.all(contexts.map(c=>c.newPage())),errors=[],external=[];
  for(let i=0;i<pages.length;i++){
   const p=pages[i];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(origin+'/'))external.push(r.url());});
   await p.goto(origin);for(const content of scripts)await p.addScriptTag({content});
   await p.evaluate(async({i,runtime})=>{
    const catalog={pikachu:{},'shiny pikachu':{shiny:true}},profile=()=>({active:[{index:0}],passive:[{index:1}]});
    const rules=await BBTKLANBattle.fingerprint({runtime:new TextEncoder().encode(runtime),arena:new TextEncoder().encode('test arena')});
    const contract=BBTKLANBattle.createContract({rules,catalog,profile});
    localStorage.setItem('lan-save-sentinel','unchanged');globalThis.events=[];
    const local=contract.project(i?'Khách':'Chủ phòng',i?[{key:'shiny pikachu',level:60,shinyPower:30}]:[{key:'pikachu',level:50}]);
    globalThis.session=new BBTKLANV2.BattleSession({rules,catalog,profile,local,onEvent:e=>events.push(e)});
   },{i,runtime:scripts.join('\n')});
  }
  const offer=await pages[0].evaluate(()=>session.createOffer());assert(offer.startsWith('BBTKLAN2:'));
  const answer=await pages[1].evaluate(code=>session.acceptOffer(code),offer);await pages[0].evaluate(code=>session.acceptAnswer(code),answer);
  for(const p of pages)await p.waitForFunction(()=>session.state==='lobby');
  const plans=await Promise.all(pages.map(p=>p.evaluate(()=>session.plan)));assert.deepEqual(plans[0],plans[1]);assert.equal(plans[0].guest.team[0].shinyPower,30);
  for(const p of pages){
   const info=await p.evaluate(()=>({servers:session.pc.getConfiguration().iceServers,candidates:session.pc.localDescription.sdp.split(/\r?\n/).filter(l=>l.startsWith('a=candidate:')),ready:session.localReady,match:session.match}));
   assert.deepEqual(info.servers,[]);assert(info.candidates.length&&info.candidates.every(l=>/ typ host(?: |$)/.test(l)));assert.equal(info.ready,false);assert.equal(info.match,null);
  }
  await pages[0].evaluate(()=>session.approve(session.plan.digest));await pages[1].waitForFunction(()=>session.remoteReady);
  assert.equal(await pages[1].evaluate(()=>session.localReady),false);assert.equal(await pages[0].evaluate(()=>session.match),null);
  await pages[1].evaluate(()=>session.approve(session.plan.digest));for(const p of pages)await p.waitForFunction(()=>session.state==='locked');
  const matches=await Promise.all(pages.map(p=>p.evaluate(()=>session.match)));assert.deepEqual(matches[0],matches[1]);assert.equal(matches[0].guest.team[0].hp,100);
  for(const p of pages){assert.equal(await p.evaluate(()=>events.filter(e=>e.type==='locked').length),1);assert.equal(await p.evaluate(()=>localStorage.getItem('lan-save-sentinel')),'unchanged');}
  await pages[1].evaluate(()=>session.close());await pages[0].waitForFunction(()=>session.closed);
  for(const p of pages){assert.equal(await p.evaluate(()=>session.match),null);assert.equal(await p.evaluate(()=>session.remote),null);assert.equal(await p.evaluate(()=>session.timers.size),0);}
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('PASS actual two-context WebRTC v2: direct host ICE, exact proposal equality, two explicit approvals, identical isolated match, cancellation and unchanged storage');
 }finally{try{if(browser)await browser.close();}finally{await new Promise(r=>server.close(r));}}
})().catch(e=>{console.error(e);process.exitCode=1;});
