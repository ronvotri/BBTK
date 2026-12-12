'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 for(const n of ['lan-battle-contract','lan-duel-movement','lan-direct-combat'])await p.addScriptTag({content:fs.readFileSync('src/'+n+'.js','utf8')});
 const result=await p.evaluate(async()=>{
  const check=(ok,msg)=>{if(!ok)throw Error(msg);},N=BBTKNature,catalog=world.catalog,profile=BBTKCombat.profile,api=BBTKLANDirectCombat;
  check(D.natureRules===1&&N.ids.length===25,'Nature installed');
  const m=world.team[world.active],prior=m.nature;m.nature='adamant';openPokemonInfo(world.active);check(document.querySelector('#infoNature')?.textContent.includes('Adamant')&&document.querySelector('#infoNature')?.textContent.includes('+10% ATK'),'Nature UI');document.querySelector('#pokemonInfo').close();m.nature=prior;
  const rules='a'.repeat(64),room='b'.repeat(32),c=BBTKLANBattle.createContract({rules,catalog,profile}),pick=nature=>c.project('Host',[{key:'pikachu',level:100,nature}]),g=c.project('Guest',[{key:'rattata',level:100,nature:'hardy'}]),h=pick('hardy'),adam=pick('adamant'),mod=pick('modest');
  const move=profile(catalog.pikachu).active.find(m=>m.move==='Quick Attack');check(move,'Physical move installed');
  const neutral=api.directAmount(h.team[0],g.team[0],catalog,move),physical=api.directAmount(adam.team[0],g.team[0],catalog,move),special=api.directAmount(mod.team[0],g.team[0],catalog,move);check(physical>=neutral&&neutral>=special&&physical>special,'Physical Nature arithmetic (allow rounded ties)');
  const beam=profile(catalog.pikachu).active.find(m=>m.move==='Thunder Shock')||profile(catalog.pikachu).active.find(m=>BBTKCombat.norm(m.move)==='thundershock');check(beam,'Special move installed');
  const n2=api.directAmount(h.team[0],g.team[0],catalog,beam),m2=api.directAmount(mod.team[0],g.team[0],catalog,beam),a2=api.directAmount(adam.team[0],g.team[0],catalog,beam);check(m2>=n2&&n2>=a2&&m2>a2,'Special Nature arithmetic (allow rounded ties)');
  check((await c.propose(room,h,g)).digest!==(await c.propose(room,adam,g)).digest,'Nature included in LAN digest');
  const size=D.pokemonSizes,fast=pick('timid').team[0],slow=pick('brave').team[0],speed=(q)=>BBTKLANDuelMovement.baseStepMs(q,catalog[q.key],size);
  check(speed(fast)<speed(h.team[0])&&speed(h.team[0])<speed(slow),'LAN movement nature');
  return {profiles:25,ui:true,physical:{neutral,adamant:physical,modest:special},special:{neutral:n2,modest:m2,adamant:a2},lanDigest:true,speed:true};
 });a.deepEqual(errors,[]);console.log('PASS NATURE_BROWSER '+JSON.stringify(result));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
