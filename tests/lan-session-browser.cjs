/* Real RTCPeerConnection + RTCDataChannel, no mocked ICE/data channel. */
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http');
(async()=>{
 assert(!fs.readFileSync('dist/index.html','utf8').includes('BBTKLAN'),'Unfinished LAN match is not exposed by the production build');
 const server=http.createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>LAN transport test</title>');});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
  const contexts=await Promise.all([browser.newContext(),browser.newContext()]),pages=await Promise.all(contexts.map(c=>c.newPage())),errors=[],external=[];
  for(const p of pages){p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(origin+'/'))external.push(r.url());});await p.goto(origin);await p.addScriptTag({content:fs.readFileSync('src/lan-session.js','utf8')});await p.evaluate(()=>{
   localStorage.setItem('lan-save-sentinel','unchanged');globalThis.events=[];
   globalThis.session=new BBTKLAN.Session({rules:'a'.repeat(64),catalog:{pikachu:{},dragonite:{}},local:{name:'Thử LAN',team:[{key:'dragonite',level:70,boost:50,sizeScale:1,gender:'male'}]},onEvent:e=>events.push(e)});
  });}
  const offer=await pages[0].evaluate(()=>session.createOffer());assert(offer.startsWith('BBTKLAN1:'));const answer=await pages[1].evaluate(code=>session.acceptOffer(code),offer);await pages[0].evaluate(code=>session.acceptAnswer(code),answer);
  for(const p of pages)await p.waitForFunction(()=>session.state==='lobby');
  for(const p of pages){const state=await p.evaluate(()=>({role:session.role,remote:session.remote,servers:session.pc.getConfiguration().iceServers,candidates:session.pc.localDescription.sdp.split(/\r?\n/).filter(l=>l.startsWith('a=candidate:'))}));assert.equal(state.remote.name,'Thử LAN');assert.equal(state.remote.team[0].key,'dragonite');assert.deepEqual(state.servers,[]);assert(state.candidates.length);assert(state.candidates.every(l=>/ typ host(?: |$)/.test(l)));}
  await pages[0].evaluate(()=>session.ready(true));await pages[1].waitForFunction(()=>session.remoteReady);assert.equal(await pages[0].evaluate(()=>session.remoteReady),false,'One player cannot make the other ready');await pages[1].evaluate(()=>session.ready(true));await pages[0].waitForFunction(()=>session.remoteReady);await pages[1].evaluate(()=>session.ready(false));await pages[0].waitForFunction(()=>!session.remoteReady);
  // Test that the old pairing deadline is cancelled after handshake, without
  // spending thirty real seconds in every browser suite.
  assert.equal(await pages[0].evaluate(()=>session.timers.has(session.pairingTimer)),false);
  await pages[1].evaluate(()=>session.close());await pages[0].waitForFunction(()=>session.closed);for(const p of pages){assert.equal(await p.evaluate(()=>session.remote),null);assert.equal(await p.evaluate(()=>session.timers.size),0);assert.equal(await p.evaluate(()=>localStorage.getItem('lan-save-sentinel')),'unchanged');}
  assert.deepEqual(errors,[]);assert.deepEqual(external,[],'No signaling/STUN/TURN HTTP endpoint or external script');
  console.log('PASS real two-context WebRTC direct host offer/answer, minimal roster, explicit two-sided readiness/unready, clean peer close and no save writes/external HTTP');
 }finally{try{if(browser)await browser.close();}finally{await new Promise(resolve=>server.close(resolve));}}
})().catch(e=>{console.error(e);process.exitCode=1;});
