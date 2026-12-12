/* Real WebRTC, independent browser contexts, reviewed combat fixture. */
'use strict';
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http');
(async()=>{
 assert(!fs.readFileSync('dist/index.html','utf8').includes('BBTKLANV5'),'Internal combat stays out of production');
 const server=http.createServer((q,r)=>{r.setHeader('Content-Type','text/html');r.end('<!doctype html><title>LAN v5 combat test</title>');});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const scripts=['core','combat','content','balance','source-traits','lan-session','lan-battle-contract','lan-battle-session','lan-duel-movement','lan-duel-session','lan-live-session','lan-direct-combat','lan-combat-session'].map(n=>fs.readFileSync('src/'+n+'.js','utf8'));
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
  const contexts=await Promise.all([browser.newContext(),browser.newContext()]),pages=await Promise.all(contexts.map(c=>c.newPage())),errors=[],external=[];
  for(let i=0;i<2;i++){
   const p=pages[i];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(origin+'/'))external.push(r.url());});
   await p.goto(origin);for(const content of scripts)await p.addScriptTag({content});
   await p.evaluate(async({i,runtime})=>{
    const move=(name,type,distance,cd=1)=>({move:name,lvl:1,type,distance,cd,target:true,originalRule:{sourcePower:[10],mechanics:[]}});
    const catalog={fighter:{id:25,key:'fighter',name:'Fighter',type1:'normal',type2:'none',atk:500,spatk:500,def:40,spdef:40,hp:100,moves:[move('Quick Attack','normal',1),move('Hypnosis','psychic',4)]}};
    const profile=BBTKCombat.profile,arena={rows:['.....','.....','.....','.....','.....'],host:{x:1,y:2},guest:{x:2,y:2}},enc=new TextEncoder();
    const rules=await BBTKLANBattle.fingerprint({runtime:enc.encode(runtime),arena:enc.encode(JSON.stringify(arena))});
    const contract=BBTKLANBattle.createContract({rules,catalog,profile}),local=contract.project(i?'Khách':'Chủ phòng',Array.from({length:i?2:1},()=>({key:'fighter',level:100})));
    globalThis.slots=Object.fromEntries(profile(catalog.fighter).active.map((m,n)=>[m.move,n]));
    localStorage.setItem('lan-save-sentinel','unchanged');globalThis.frames={};globalThis.events=[];
    globalThis.session=new BBTKLANV5.CombatSession({rules,catalog,profile,local,arena,stallMs:5000,onEvent:e=>{events.push(e);if(e.frame)frames[e.frame.tick]=e.frame;}});
   },{i,runtime:scripts.join('\n')});
  }
  const [host,guest]=pages,offer=await host.evaluate(()=>session.createOffer());assert(offer.startsWith('BBTKLAN5:'));
  const answer=await guest.evaluate(code=>session.acceptOffer(code),offer);await host.evaluate(code=>session.acceptAnswer(code),answer);
  for(const p of pages)await p.waitForFunction(()=>session.state==='lobby');
  for(const p of pages)await p.evaluate(()=>session.approve(session.plan.digest));
  for(const p of pages)await p.waitForFunction(()=>session.state==='locked');
  await Promise.all(pages.map(p=>p.evaluate(()=>session.activateMovement())));
  for(const p of pages)await p.waitForFunction(()=>session.view()?.tick>=2);
  assert(await guest.evaluate(()=>session.cast(slots.Hypnosis)));
  await host.waitForFunction(()=>session.view()?.host.team[0].statuses.sleep);
  await host.waitForFunction(()=>session.view()&&!session.view().host.team[0].statuses.sleep);
  async function hit(){
   await host.waitForFunction(()=>session.view()&&!session.commands.host&&session.view().clockMs>=session.view().host.castAt&&session.view().clockMs>=session.view().host.swapAt&&session.view().clockMs>=Object.values(session.view().host.team[0].recharge).reduce((n,v)=>Math.max(n,v),0));
   const hp=await host.evaluate(()=>session.view().guest.hp);assert(await host.evaluate(()=>session.cast(slots['Quick Attack'])));
   await guest.waitForFunction(hp=>session.view()?.guest.hp<hp,hp);
  }
  await hit();await hit();await guest.waitForFunction(()=>session.view()?.guest.hp===0);
  assert(await guest.evaluate(()=>session.switchMember(1)));await host.waitForFunction(()=>session.view()?.guest.slot===1);
  await hit();await hit();for(const p of pages)await p.waitForFunction(()=>session.movementState==='finished');
  const final=await host.evaluate(()=>session.view());assert.equal(final.outcome,'host');assert.deepEqual(await guest.evaluate(()=>session.view()),final);
  assert.deepEqual(await host.evaluate(()=>Object.values(frames)),await guest.evaluate(()=>Object.values(frames)));
  assert.equal(await guest.evaluate(()=>events.filter(e=>e.type==='combat-awaiting-confirmation').length),1);
  for(const p of pages){assert.equal(await p.evaluate(()=>session.timers.size),0);assert.equal(await p.evaluate(()=>events.filter(e=>e.type==='combat-finished').length),1);assert.equal(await p.evaluate(()=>localStorage.getItem('lan-save-sentinel')),'unchanged');}
  await guest.evaluate(()=>session.close());await host.waitForFunction(()=>session.closed);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('PASS real two-context LAN v5 cast, sleep, damage, KO, switch, final winner/ACK and identical combat history without save writes');
 }finally{try{if(browser)await browser.close();}finally{await new Promise(r=>server.close(r));}}
})().catch(e=>{console.error(e);process.exitCode=1;});
